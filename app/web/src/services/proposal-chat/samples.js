// 대화형 제안서 — 요약 카드에 보여 줄 「활용할 수 있는 샘플 버티컬 시나리오」 2개.
//   1) 후보: 요약 · 업종 · 연결한 제품 · 솔루션으로 샘플 버티컬 시나리오 문서를 검색한다(키워드 + BM25/TF-IDF — 템플릿 라이브러리 검색과 같은 문서 · 같은 검색).
//      같은 업종의 시나리오를 앞에 둔다.
//   2) 고르기: 서버 작업 catalog.rank(kind 'scenarios') — Decision 모델이 있으면 Decision, 없으면 LLM. 후보가 2개 이하면 고를 것이 없어 그대로 보여 준다.
// 결과는 제안서에 남긴다(p.chat.samples) — 요구사항이 바뀌면(key) 다시 찾는다.
import { requestCompletion } from '../../api/client.js';
import { getProposal, update } from '../../repositories/proposals.js';
import { P, S, SUB, IND } from "../catalog.js";
import { SC } from '../../domain/templates/scenarios.js';
import { SAMPLE_COUNT } from "../../domain/proposals/chat.js";
import { catalogDocuments } from '../catalog-search.js';
import { keywordSearch, retrieveDocuments } from '../keyword-search.js';
import { savedRequirementSummary, requirementSourceKey, sourceDigest } from "../../domain/proposals/requirement-summary.js";
import { tocVerticals } from '../../domain/templates/toc_templates.js';
import { savedGeneration } from "../layout-compose.js";
import { proposalVertical } from "../industry-inference.js";
import { dssOf, dssRefs, productKinds } from "../dss.js";
import { chatErrorText } from './api.js';
const POOL = 10;
const SAMPLE_FIT_POOL = 8;
const RELATED_INDUSTRIES = [["FB", "RT", "SV"], ["TP", "VN"], ["RS", "ID"]];
const FIT_FIELD_LENGTHS = { 제목: 100, 요약: 160, 요구사항: 60, 솔루션: 160, 제품: 160, 상황: 160, "핵심 메시지": 160, "언제 쓰나": 120, 흐름: 320 };

/** 이 제안서의 업종 — { code(업종 묶음), name, vertical(버티컬 id), verticalName } */
export function industryOf(p) {
  const verts = tocVerticals();
  const gen = savedGeneration(p);
  const vid = proposalVertical(p) || !gen?.stale && gen?.vertical || p.layoutPlan?.vertical;
  const v = vid ? verts.find((x) => x.id === vid) : null;
  const code = (p.ind && IND[p.ind] && p.ind) || (v && IND[v.g] ? v.g : null);
  return { code, name: p.indName || (code ? IND[code].name : ''), vertical: v ? v.id : null, verticalName: v ? v.nm : '' };
}

/** 검색 · 순위에 쓰는 말 — 요약(개요 · 핵심 요구 · 목표)과 업종 · 연결한 제품 · 솔루션 */
export function sampleQuery(p) {
  const result = savedRequirementSummary(p), d = dssOf(p), ind = industryOf(p);
  const lines = (items) => items.map((x) => x.text).join("\n");
  const summary = result?.summary;
  return { text: summary ? [summary.overview.text.slice(0, 250), lines(summary.requirements).slice(0, 600), lines(summary.goals).slice(0, 190)].filter(Boolean).join("\n") : "", constraints: summary ? lines(summary.constraints).slice(0, 500) : "", names: [...d.products.map((id) => P[id].name + " " + (P[id].cat || "")), ...[...d.solutions, ...d.services].map((id) => S[id].name), ...d.subscriptions.map((id) => SUB[id].name)].slice(0, 12), ind, dss: d };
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
  return { q, ...sampleCandidateGroups(q) };
}
function dssCoverageFor(request) {
  const wanted = [...new Set(request.products.map((id) => productKinds(id).sort().join("|")).filter(Boolean))];
  const refs = dssRefs({ ...request, products: [] });
  const count = wanted.length + refs.length;
  return (scenario) => {
    if (!count) return 0;
    const sample = dssOf({ ctx: { products: scenario.products, solutions: scenario.solutions, subscriptions: scenario.subs } });
    const available = new Set(sample.products.flatMap(productKinds)), offered = new Set(dssRefs(sample));
    const covered = wanted.filter((kinds) => kinds.split("|").some((kind) => available.has(kind))).length + refs.filter((ref) => offered.has(ref)).length;
    return covered / count;
  };
}
const samplePriority = (a, b) => b.industry - a.industry || b.dss - a.dss;
export function sampleCandidateGroups(q) {
  const docs = catalogDocuments("scenarios");
  const matches = new Map(retrieveDocuments(q.text, docs).map((doc) => [doc.id, doc.score]));
  const similar = RELATED_INDUSTRIES.find((group) => group.includes(q.ind.code)) || [];
  const coverage = dssCoverageFor(q.dss);
  const primary = [], fallback = [];
  for (const doc of docs) {
    const s = doc.item;
    const vertical = s.vs?.id || s.vertical;
    const sameIndustry = !!q.ind.code && s.ind === q.ind.code;
    const exactVertical = !!q.ind.vertical && vertical === q.ind.vertical;
    const direct = sameIndustry && (exactVertical || !vertical || !q.ind.vertical);
    const related = s.req === "std" && !s.subs?.length && (sameIndustry || similar.includes(s.ind));
    if (q.ind.code && !direct && !related) continue;
    const dss = coverage(s), score = matches.get(doc.id) || 0;
    const candidate = { ...doc, industry: exactVertical ? 2 : Number(sameIndustry), dss, score, fallback: !direct && !!q.ind.code };
    if (direct || !q.ind.code && (dss || score)) {
      primary.push(candidate);
    } else if (related) {
      fallback.push(candidate);
    }
  }
  const shortlist = (items, limit) => items.sort((a, b) => samplePriority(a, b) || b.score - a.score).slice(0, limit);
  const pool = shortlist(primary, SAMPLE_FIT_POOL - Math.min(SAMPLE_COUNT, fallback.length));
  return { pool, fallback: shortlist(fallback, SAMPLE_FIT_POOL - pool.length) };
}

/** 후보 가운데 SAMPLE_COUNT 개를 고른다(서버 작업 catalog.rank) — [{ id, reason }] */
export async function rankScenarios(q, pool, signal, { sampleFit = false } = {}) {
  if (!pool.length) return [];
  let priority = 0;
  const candidates = pool.map((d, i) => {
    const fields = (sampleFit ? d.fields.filter((f) => Object.hasOwn(FIT_FIELD_LENGTHS, f.k)) : d.fields).map((f) => [f.k, f.items.join(" ").slice(0, sampleFit ? FIT_FIELD_LENGTHS[f.k] : 500)]);
    if (sampleFit) {
      const s = d.item;
      const pages = s.flow.reduce((n, part) => n + part.slides.length, 0);
      const includesSubscription = s.req === "subs" || s.subs?.length > 0;
      fields.unshift(["구성 정보", [IND[s.ind]?.name, s.vs?.name, `${pages}장`, includesSubscription && "구독 상품 제안 포함"].filter(Boolean).join(" · ")]);
      const previous = pool[i - 1];
      if (previous && (previous.fallback !== d.fallback || samplePriority(previous, d))) priority++;
      return { id: d.id, fields, priority };
    }
    return { id: d.id, fields };
  });
  const count = sampleFit ? Math.min(SAMPLE_COUNT, pool.length) : 2;
  const query = [q.constraints && "제약 · 제외 조건: " + q.constraints, q.text, q.names.length && "제안할 DSS: " + q.names.join(", ")].filter(Boolean).join("\n").slice(0, 2e3);
  const body = { kind: "scenarios", query, filters: { ...q.ind.name && { industry: q.ind.name }, ...sampleFit && { sample_fit: true, ...q.ind.verticalName && { vertical: q.ind.verticalName } } }, candidates, count };
  const result = await requestCompletion(body, { endpoint: '/api/catalog/rank', signal });
  const order = result && result.mode === 'real' && result.data && result.data.order;
  const byId = new Map(pool.map((d) => [d.id, d]));
  if (!Array.isArray(order) || order.length > count || !sampleFit && order.length !== count || new Set(order.map((x) => x?.id)).size !== order.length || order.some((x) => !byId.has(x?.id) || typeof x.reason !== "string" || !x.reason.trim())) {
    throw Object.assign(new Error("활용할 샘플 사례를 고르지 못했어요."), { code: "invalid_output" });
  }
  const ranked = sampleFit ? [...order].sort((a, b) => {
    const first = byId.get(a.id), second = byId.get(b.id);
    return Number(first.fallback) - Number(second.fallback) || samplePriority(first, second);
  }) : order;
  return ranked.map((x) => ({ id: x.id, reason: x.reason.trim().slice(0, 80) }));
}

const SCORE_REASON = /^관련도\s*[\d.]+\s*\/\s*3/;
const running = new Map(); // pid → key
export const samplesSearching = (pid) => running.has(pid);
/** 지금 요구사항으로 샘플 사례를 찾는다(같은 요구사항으로 이미 찾았으면 그대로). force: 다시 찾기 */
export async function findSamples(pid, { force = false, signal, prepare } = {}) {
  let p = getProposal(pid);
  if (!p || !p.chat) return null;
  const key = requirementSourceKey(p);
  const saved = p.chat.samples;
  if (!force && saved?.key === key && saved.status === "done" && saved.queryKey === sourceDigest(sampleQuery(p))) return saved;
  if (running.get(pid) === key) return saved || null;
  running.set(pid, key);
  const mark = (value) => update(pid, (d) => {
    if (!d.chat || requirementSourceKey(d) !== key || running.get(pid) !== key) return;
    const pending = d.chat.samples?.key === key && d.chat.samples.status === "pending";
    if (value.status === "pending" || pending) d.chat.samples = { key, ...value };
  }, { touch: false });
  mark({ status: 'pending', items: [] });
  try {
    if (prepare) await prepare();
    p = getProposal(pid);
    while (p?.chat && requirementSourceKey(p) === key && !signal?.aborted) {
      const q = sampleQuery(p);
      const queryKey = sourceDigest(q);
      let result;
      try {
        const { pool, fallback } = sampleCandidateGroups(q);
        const plain = (id) => SC[id].ind === q.ind.code && q.ind.name ? q.ind.name + " 업종의 사례" : "요구사항과 가까운 사례";
        const items = await rankScenarios(q, [...pool, ...fallback], signal, { sampleFit: true });
        result = { status: "done", queryKey, items: items.map((x) => SCORE_REASON.test(x.reason) ? { ...x, reason: plain(x.id) } : x) };
      } catch (error) {
        result = { status: "error", items: [], error: chatErrorText(error) };
      }
      p = getProposal(pid);
      if (!p?.chat || requirementSourceKey(p) !== key || signal?.aborted) break;
      if (sourceDigest(sampleQuery(p)) !== queryKey) continue;
      mark(result);
      break;
    }
  } finally {
    if (running.get(pid) === key) running.delete(pid);
  }
  p = getProposal(pid);
  return (p && p.chat && p.chat.samples) || null;
}
/** 보여 줄 샘플 사례(지금 요구사항으로 찾은 것만) — [{ id, reason, s }] */
export function shownSamples(p, saved = p?.chat?.samples) {
  if (!saved || saved.status !== 'done') return [];
  return (saved.items || []).filter((x) => SC[x.id]).slice(0, SAMPLE_COUNT).map((x) => ({ ...x, s: SC[x.id] }));
}
