// 대화형 제안서 — 요약 카드에 보여 줄 「활용할 수 있는 샘플 버티컬 시나리오」 2개.
//   1) 후보: 요약 · 업종 · 연결한 제품 · 솔루션으로 샘플 버티컬 시나리오 문서를 검색한다(키워드 + BM25/TF-IDF — 템플릿 라이브러리 검색과 같은 문서 · 같은 검색).
//      같은 업종의 시나리오를 앞에 둔다.
//   2) 고르기: 서버 작업 catalog.rank(kind 'scenarios') — Decision 모델이 있으면 Decision, 없으면 LLM. 후보가 2개 이하면 고를 것이 없어 그대로 보여 준다.
// 결과는 제안서에 남긴다(p.chat.samples) — 요구사항이 바뀌면(key) 다시 찾는다.
import { requestCompletion } from '../../api/client.js';
import { getProposal, update } from '../../repositories/proposals.js';
import { P, S, IND } from '../catalog.js';
import { SC } from '../../domain/templates/scenarios.js';
import { catalogDocuments } from '../catalog-search.js';
import { keywordSearch, retrieveDocuments } from '../keyword-search.js';
import { savedRequirementSummary, requirementSourceKey } from '../../domain/proposals/requirement-summary.js';
import { tocVerticals } from '../../domain/templates/toc_templates.js';
import { chosenVertical } from '../layout-compose.js';
import { dssOf } from '../dss.js';
import { chatErrorText } from './api.js';

export const SAMPLE_COUNT = 2;
const POOL = 10;

/** 이 제안서의 업종 — { code(업종 묶음), name, vertical(버티컬 id), verticalName } */
export function industryOf(p) {
  const verts = tocVerticals();
  const vid = verts.length ? chosenVertical(p) : null;
  const v = vid ? verts.find((x) => x.id === vid) : null;
  const code = (p.ind && IND[p.ind] && p.ind) || (v && IND[v.g] ? v.g : null);
  return { code, name: p.indName || (code ? IND[code].name : ''), vertical: v ? v.id : null, verticalName: v ? v.nm : '' };
}

/** 검색 · 순위에 쓰는 말 — 요약(개요 · 핵심 요구 · 목표)과 업종 · 연결한 제품 · 솔루션 */
export function sampleQuery(p) {
  const result = savedRequirementSummary(p), d = dssOf(p), ind = industryOf(p);
  const lines = result ? [result.summary.overview.text, ...result.summary.requirements.map((x) => x.text), ...result.summary.goals.map((x) => x.text)] : [];
  return {
    text: [...lines.slice(0, 8), ind.verticalName, ind.name].filter(Boolean).join(' ').slice(0, 1800),
    names: [...d.products.map((id) => P[id].name + ' ' + (P[id].cat || '')), ...[...d.solutions, ...d.services].map((id) => S[id].name)].slice(0, 12),
    ind,
  };
}

/** 검색 말 q({ text, names, ind: { code, name, verticalName } })에 맞는 샘플 후보 — 검색 점수에 같은 업종 가산. [{ id, fields, score }] 좋은 순서 */
export function scenarioPool(q) {
  const docs = catalogDocuments('scenarios');
  const full = [q.text, ...q.names].join(' ');
  if (!full.trim()) return [];
  const retrieved = retrieveDocuments(full, docs);
  const floor = (retrieved[0] ? retrieved[0].score : 0) * 0.18;
  const keywords = keywordSearch([q.ind.verticalName, q.ind.name, ...q.names].join(' '), docs) || [];
  const top = Math.max(1, ...keywords.map((r) => r.score));
  const score = new Map();
  for (const r of retrieved) if (r.score >= floor) score.set(r.id, r.score * 0.7);
  for (const r of keywords) score.set(r.id, (score.get(r.id) || 0) + 0.3 * r.score / top);
  const byId = new Map(docs.map((d) => [d.id, d]));
  return [...score.entries()].filter(([id]) => SC[id])
    .map(([id, s]) => ({ id, fields: byId.get(id).fields, score: s + (q.ind.code && SC[id].ind === q.ind.code ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, POOL);
}
/** 이 제안서의 요구사항으로 찾은 후보 */
export function sampleCandidates(p) {
  const q = sampleQuery(p);
  return { q, pool: scenarioPool(q) };
}

/** 후보 가운데 SAMPLE_COUNT 개를 고른다(서버 작업 catalog.rank) — [{ id, reason }] */
export async function rankScenarios(q, pool, signal) {
  const candidates = pool.map((d) => ({ id: d.id, fields: d.fields.map((f) => [f.k, f.items.join(' ').slice(0, 500)]) }));
  const body = { kind: 'scenarios', query: [q.text, q.names.length ? '제안할 제품 · 솔루션: ' + q.names.join(', ') : ''].filter(Boolean).join('\n').slice(0, 2000),
    filters: q.ind.name ? { industry: q.ind.name } : {}, candidates, count: SAMPLE_COUNT };
  const result = await requestCompletion(body, { endpoint: '/api/catalog/rank', signal });
  const order = result && result.mode === 'real' && result.data && result.data.order;
  const ids = new Set(pool.map((d) => d.id));
  if (!Array.isArray(order) || order.length !== SAMPLE_COUNT || new Set(order.map((x) => x && x.id)).size !== SAMPLE_COUNT
    || order.some((x) => !ids.has(x.id) || typeof x.reason !== 'string' || !x.reason.trim())) {
    throw Object.assign(new Error('활용할 샘플 사례를 고르지 못했어요.'), { code: 'invalid_output' });
  }
  return order.map((x) => ({ id: x.id, reason: x.reason.trim().slice(0, 80) }));
}

const SCORE_REASON = /^관련도\s*[\d.]+\s*\/\s*3/;
const running = new Map(); // pid → key
/** 지금 요구사항으로 샘플 사례를 찾는다(같은 요구사항으로 이미 찾았으면 그대로). force: 다시 찾기 */
export async function findSamples(pid, { force = false, signal } = {}) {
  let p = getProposal(pid);
  if (!p || !p.chat) return null;
  const key = requirementSourceKey(p);
  const saved = p.chat.samples;
  if (!force && saved && saved.key === key && saved.status === 'done') return saved;
  if (running.get(pid) === key) return saved || null;
  running.set(pid, key);
  const mark = (value) => update(pid, (d) => { if (d.chat && requirementSourceKey(d) === key) d.chat.samples = { key, ...value }; }, { touch: false });
  mark({ status: 'pending', items: [] });
  try {
    const { q, pool } = sampleCandidates(p);
    const plain = (id) => (SC[id].ind === q.ind.code && q.ind.name ? q.ind.name + ' 업종의 사례' : '요구사항과 가까운 사례');
    let items;
    if (pool.length <= SAMPLE_COUNT) items = pool.map((d) => ({ id: d.id, reason: plain(d.id) }));
    // Decision 분기의 근거는 점수 표기(「관련도 2.0/3 · 확신 64%」)다 — 카드에는 점수 대신 어떤 사례인지를 적는다(순서는 그대로)
    else items = (await rankScenarios(q, pool, signal)).map((x) => (SCORE_REASON.test(x.reason) ? { ...x, reason: plain(x.id) } : x));
    mark({ status: 'done', items });
  } catch (error) {
    if (!(signal && signal.aborted)) mark({ status: 'error', items: [], error: chatErrorText(error) });
  } finally { if (running.get(pid) === key) running.delete(pid); }
  p = getProposal(pid);
  return (p && p.chat && p.chat.samples) || null;
}
/** 보여 줄 샘플 사례(지금 요구사항으로 찾은 것만) — [{ id, reason, s }] */
export function shownSamples(p) {
  const saved = p && p.chat && p.chat.samples;
  if (!saved || saved.status !== 'done') return [];
  return (saved.items || []).filter((x) => SC[x.id]).slice(0, SAMPLE_COUNT).map((x) => ({ ...x, s: SC[x.id] }));
}
