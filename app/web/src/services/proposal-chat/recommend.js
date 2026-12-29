// 대화형 제안서 — DSS 추천 질문(「호텔 로비에는 어떤 제품이 좋아?」)에 답한다.
//   1) 업종: 질문의 말에서 읽고(inferIndustry — 낱말 세기), 없으면 이 제안서에서 이미 정한 업종(요구사항을 받은 뒤에만), 그것도 없으면 업종 없이 찾는다.
//   2) 맞는 샘플 버티컬 시나리오를 먼저 찾는다 — 요약 답의 샘플 찾기와 같은 검색(키워드 + BM25/TF-IDF, 같은 업종을 앞에) · 같은 순위 작업(catalog.rank). 최대 2개.
//   3) 후보: 그 샘플 사례가 실제로 쓴 제품 · 솔루션 · 서비스 · 구독(+ 질문에 태그한 것). 두 사례가 함께 쓴 것을 앞에 둔다.
//   4) 고르기: 서버 작업 chat.recommend — 후보 안에서만 고른다(Decision 모델이 있으면 Decision 이 후보마다 맞는 정도를 매기고, 없으면 LLM).
//      고른 항목마다 이 질문에 맞는 이유 한 구절은 어느 쪽이든 LLM 이 쓴다(자료에 없는 수치는 서버가 받지 않는다).
// 결과는 제안서를 바꾸지 않는다(알려 주기만 한다) — 답 카드가 자기 내용을 들고 있다: { picks: [{ ref, why }], samples: [샘플 id] }.
import { P, S, SUB, IND, ACTIVE_PRODUCTS, SOLUTIONS, SUBSCRIPTIONS, refInfo, TYPE_LABEL } from '../catalog.js';
import { SC, SCENARIOS } from '../../domain/templates/scenarios.js';
import { inferIndustry } from '../search.js';
import { savedRequirementSummary } from '../../domain/proposals/requirement-summary.js';
import { isServiceSolution } from '../dss.js';
import { SAMPLE_COUNT } from '../../domain/proposals/chat.js';
import { scenarioPool, rankScenarios, industryOf } from './samples.js';
import { requestRecommend } from './api.js';
import { chatLogic } from './logic.js';

export const RECOMMEND_COUNT = 5;   // 기본값 — 실제로는 관리자 「채팅 로직 관리」의 「고르는 수」(chatLogic().recommendCount)
const MAX_CANDIDATES = 30;
const KIND_NAME = { product: '제품', solution: '솔루션', service: '서비스', subscription: '구독' };

const usable = (ref) => {
  const [type, id] = String(ref).split(':');
  if (type === 'product') return ACTIVE_PRODUCTS.some((x) => x.id === id);
  if (type === 'solution') return SOLUTIONS.some((x) => x.id === id);
  if (type === 'subscription') return SUBSCRIPTIONS.some((x) => x.id === id);
  return false;
};
const kindOf = (ref) => { const [type, id] = String(ref).split(':'); return type === 'solution' && isServiceSolution(id) ? '서비스' : TYPE_LABEL[type] || ''; };

/**
 * 질문의 업종 — { code, name }. 질문에 적힌 업종(한 줄 질문이라 낱말 하나로도 본다) → 없으면 이 제안서에서 이미 정한 업종 → 그것도 없으면 빈 값.
 * 새 제안서의 기본 업종(기본 버티컬)은 사용자가 정한 것이 아니다 — 요구사항을 받은 뒤(요약이 있거나 업종을 골랐을 때)에만 쓴다.
 * (그러지 않으면 「병원 대기실」을 물어도 기본 업종의 사례가 후보가 된다.)
 */
export function askedIndustry(text, p) {
  const settled = p && (p.ind || savedRequirementSummary(p)) ? industryOf(p).code : null;
  const code = inferIndustry(text, 1) || settled;
  return { code: code && IND[code] ? code : null, name: code && IND[code] ? IND[code].name : '' };
}

/** 샘플 사례가 쓴 것 → 후보 [{ ref, name, kind, line, used_in: [사례 번호] }] — 여러 사례가 함께 쓴 것, 그다음 앞 사례의 것 순서. tagged: 질문에 태그한 것(맨 앞) */
export function recommendCandidates(sampleIds, tagged = [], kind = '') {
  const used = new Map();
  const add = (ref, n) => { if (!usable(ref) || !refInfo(ref) || (kind && !tagged.includes(ref) && kindOf(ref) !== KIND_NAME[kind])) return; if (!used.has(ref)) used.set(ref, []); if (n && !used.get(ref).includes(n)) used.get(ref).push(n); };
  for (const ref of tagged) add(ref, 0);
  sampleIds.forEach((id, i) => {
    const s = SC[id];
    if (!s) return;
    for (const pid of s.products || []) if (P[pid]) add('product:' + pid, i + 1);
    for (const sid of s.solutions || []) if (S[sid]) add('solution:' + sid, i + 1);
    for (const sub of s.subs || []) if (SUB[sub]) add('subscription:' + sub, i + 1);
  });
  const rank = (ref) => (tagged.includes(ref) ? 0 : 3 - Math.min(2, used.get(ref).length));
  return [...used.keys()].sort((a, b) => rank(a) - rank(b)).slice(0, MAX_CANDIDATES).map((ref) => {
    const info = refInfo(ref);
    return { ref, name: info.label, kind: kindOf(ref), line: String(info.sub || '').slice(0, 140), used_in: used.get(ref) };
  });
}

/**
 * 추천을 만든다 — text: 질문(태그는 이름으로), tagged: 질문에 태그한 ref, p: 지금 제안서(업종 · 요약을 참고),
 * query: 앞 대화를 이어 풀어 쓴 요청(「그럼 솔루션은?」 → 「호텔 로비에 맞는 솔루션」), kind: 물은 종류(product · solution · service · subscription).
 * → { picks: [{ ref, why }], samples: [샘플 id](최대 2), reply, industry } — 맞는 사례나 후보가 없으면 picks · samples 가 빈 채로 온다(reply '').
 */
export async function recommendDss(text, { tagged = [], p = null, query = '', kind = '', session, signal } = {}) {
  text = String(query || '').trim() || text;
  const ind = askedIndustry(text, p);
  const names = tagged.map((ref) => (refInfo(ref) || {}).label).filter(Boolean);
  const q = { text: [text, ind.name].filter(Boolean).join(' ').slice(0, 1800), names, ind: { code: ind.code, name: ind.name, verticalName: '' } };
  const pool = scenarioPool(q).filter((d) => SCENARIOS.includes(SC[d.id]));
  let samples = [];
  if (pool.length > SAMPLE_COUNT) samples = (await rankScenarios(q, pool, signal)).map((x) => x.id);
  else samples = pool.map((d) => d.id);
  let candidates = recommendCandidates(samples, tagged, KIND_NAME[kind] ? kind : '');
  if (!candidates.length && kind) candidates = recommendCandidates(samples, tagged);
  if (!candidates.length) return { picks: [], samples, reply: '', industry: ind };
  const summary = p ? savedRequirementSummary(p) : null;
  const answer = await requestRecommend({ request: text.slice(0, 600), industry: ind.name, context: summary ? String(summary.summary.overview.text || '').slice(0, 600) : '',
    scenarios: samples.map((id) => ({ title: SC[id].title, summary: String(SC[id].short || SC[id].situation || '').slice(0, 300) })), candidates, count: chatLogic().recommendCount, ...(session ? { session } : {}) }, signal);
  return { picks: answer.picks, samples, reply: answer.reply, industry: ind };
}
