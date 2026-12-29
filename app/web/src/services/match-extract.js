// 원문 매칭 — 고객 요구사항을 저장하면 요약과 나란히, 원문에 글로 적힌 제품 · 솔루션 · 공간을 찾아 매칭에 바로 넣는다.
//   1) 추출   원문(자유형식 · 첨부 · 제작자 의견)에서 언급을 뽑는다 — 긴 원문은 조각으로 나눠 묻는다(모델).
//   2) 연결   모델명이 그대로면 바로, 아니면 키워드 검색으로 찾은 비슷한 후보 중에서 고른다(모델). 비슷한 것이 없으면 연결하지 않는다.
//   3) 적용   제품 · 솔루션 → p.ctx, 공간과 공간-제품 관계 → p.spacePlan(공간 구성을 한 것과 같은 모양). 규칙은 domain/proposals/match-extract.js.
// 진행 중인 동안 매칭 카드는 shimmer + '매칭 추론 중'만 보인다(match-area.jsx). 이 탭에서 돌고, 요구사항이 그사이 바뀌면 결과를 버린다.
// 보드를 여는 것만으로는 시작하지 않는다 — 요구사항 저장(requirements.jsx) 또는 '다시 시도'에서만.
import { useSyncExternalStore } from 'react';
import { askJson, aiErrorText } from './ai.js';
import { getProposal, update, segRefs } from '../repositories/proposals.js';
import { ACTIVE_PRODUCTS, SOLUTIONS, IND, P, S, refInfo } from "./catalog.js";
import { getBootstrap } from '../api/bootstrap.js';
import { withDeadline } from "../api/deadline.js";
import { currentRequirementSummary, requirementSources, requirementSourceKey } from "../domain/proposals/requirement-summary.js";
import { hydrateAttachmentSources, cachedAttachmentSource } from './attachment-sources.js';
import { withRequirementSummary } from "./requirement-summary.js";
import { industryCandidates, proposalVertical, waitForProposalIndustry } from "./industry-inference.js";
import { loadSpaceData } from './space-plan.js';
import { spacePool, groupLabel, productCats } from "../domain/proposals/space-plan.js";
import { roomKind } from '../domain/spatial/scene.js';
import { notify } from './notifications.js';
import { dssOf } from "./dss.js";
import { inferIndustry, recommendContext } from "./search.js";
import { applyDssFamilyMatches, planDssFamilyMatches } from "../domain/proposals/dss-family-match.js";
import { catalogDssEvidence, matchingEvidence } from "../domain/proposals/dss-evidence.js";
import { checkDssProductSelection, dssProductCandidates, dssProductPrompt, DSS_PRODUCT_SCHEMA, needsDssProducts } from "../domain/proposals/dss-product-supplement.js";
import { extractText, chunkText, checkMentions, cleanMentions, mentionCount, catalogIndex, deckDssInventory, planResolve, pickBatches, findModelCodes, withCodes, checkPicks, cleanPicks, resolveResult, planVertical, applyExtract, addedText, applyDssCases, dssCaseSlots, MENTION_SCHEMA, mentionPrompt, PICK_SCHEMA, pickPrompt, EXTRACT_VERSION } from "../domain/proposals/match-extract.js";
const STAGE_TIMEOUT = 12e4;
const STALE_AFTER = 150000;   // 저장된 'pending'이 이만큼 지났는데 이 탭에서 돌고 있지 않으면 중단된 것으로 본다
const PARALLEL = 2;           // 조각을 동시에 묻는 수
const SUPPLEMENT_TIMEOUT = 45e3;
const SUPPLEMENT_INDUSTRY_WAIT = 8e3;
const writable = (p) => !!p && !getBootstrap().user?.guest && p._share?.canEdit !== false;

// ---------- 진행 상태 (이 탭) ----------
const running = new Map(); // 제안서 id → { key, ctrl, promise }
const subs = new Set();
const emit = () => { for (const f of subs) f(); };
export const subscribeExtract = (fn) => { subs.add(fn); return () => subs.delete(fn); };
/** 이 제안서의 원문 매칭이 지금 돌고 있는가 */
export const extractBusy = (pid) => running.has(pid);
export const useExtractBusy = (pid) => useSyncExternalStore(subscribeExtract, () => extractBusy(pid));
export function stopMatchExtract(pid) {
  const entry = running.get(pid);
  if (!entry) return;
  running.delete(pid);
  entry.ctrl.abort();
  emit();
}
/**
 * 매칭 카드 아래에 보일 안내 — 실패했거나 중단된 원문 매칭(지금 요구사항 기준)과 그 이유. 없으면 null.
 * 카드가 이 글 옆에 '다시 시도'를 둔다. → { text }
 */
export function extractNotice(p) {
  const st = p && p.matchExtract;
  if (!st || running.has(p.id) || st.sourceKey !== requirementSourceKey(p)) return null;
  if (st.status === 'error') return { text: '원문에서 제품 · 솔루션 · 공간을 찾지 못했어요' + (st.error ? ' · ' + st.error : '') };
  if (st.status === 'pending' && Date.now() - (st.at || 0) > STALE_AFTER) return { text: '원문에서 제품 · 솔루션 · 공간을 찾다가 중단됐어요.' };
  return null;
}

// ---------- 자료 ----------
let indexCache = null;
const catalog = () => (indexCache ||= catalogIndex({ products: ACTIVE_PRODUCTS, solutions: SOLUTIONS }));
const tagLabel = (ref) => { const info = refInfo(ref); return info ? info.label : ''; };
function dssFamilyPlan(p) {
  const sources = requirementSources(p, cachedAttachmentSource, tagLabel);
  const original = sources.filter((source) => source.kind === "customer" || source.kind === "attachment");
  const explicit = findModelCodes(matchingEvidence(original.map((source) => source.text).join("\n"), p.chat?.deck), catalog());
  const tags = [...taggedMap(p).values()].filter((ref) => ref.startsWith("product:")).map((ref) => ref.slice("product:".length));
  return planDssFamilyMatches(p, { products: ACTIVE_PRODUCTS, solutions: SOLUTIONS, text: original.filter((source) => source.kind === "attachment" || source.id === "form-details").map((source) => source.text), explicitProductIds: [...tags, ...explicit.filter((code) => code.how !== "near").map((code) => code.id)] });
}
function syncDssFamilyMatches(pid) {
  const p = getProposal(pid);
  if (!writable(p)) return;
  const plan = dssFamilyPlan(p);
  if (plan.selected.length || plan.blocked.size) update(pid, (d) => {
    applyDssFamilyMatches(d, plan);
  }, { touch: false });
}
export async function resumeDssFamilyMatches(p) {
  if (!writable(p)) return;
  syncDssFamilyMatches(p.id);
  if ((p.req?.files || []).some((file) => cachedAttachmentSource(file).length < (file.extractedChars || 1))) {
    await hydrateAttachmentSources(p);
    syncDssFamilyMatches(p.id);
  }
  const current = getProposal(p.id);
  const match = current?.matchExtract;
  if (match?.v === EXTRACT_VERSION && match.status === "done" && match.sourceKey === requirementSourceKey(current)) {
    if (current.stage === "match" && !current.parts.length) await supplementDssProducts(p.id);
    supplementStoryboardCases(p.id, { sourceKey: match.sourceKey });
  }
}
/** 원문의 @태그: 이름(띄어쓰기 없이 · 소문자) → ref */
function taggedMap(p) {
  const out = new Map(), r = p.req || {}, f = r.form || {};
  const refs = [...segRefs(r.free), ...segRefs(f.noteSegs), ...(f.keymen || []).flatMap((k) => (k.reqs || []).flatMap((x) => (Array.isArray(x) ? segRefs(x) : [])))];
  for (const ref of refs) { const label = tagLabel(ref); if (label) out.set(label.toLowerCase().replace(/\s+/g, ''), ref); }
  return out;
}
async function askBatches(items, signal, ask) {
  const replies = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length && !signal.aborted) {
      const i = next++;
      replies[i] = await ask(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, items.length) }, worker));
  return { answers: replies.filter((r) => r?.ok).map((r) => r.data), error: replies.find((r) => r && !r.ok)?.err };
}
const supplementing = /* @__PURE__ */ new Map();
function supplementContext(p) {
  if (!writable(p)) return null;
  const dss = dssOf(p);
  if (!needsDssProducts(dss, S)) return null;
  const ids = [...dss.solutions, ...dss.services].sort();
  const sourceKey = requirementSourceKey(p);
  const matchedVertical = p.matchExtract?.sourceKey === sourceKey ? p.matchExtract.vertical : null;
  const verticalId = proposalVertical(p) || matchedVertical;
  const key = JSON.stringify([sourceKey, verticalId || p.indName || p.ind || "", ids]);
  if (p.matchExtract?.productSupplement === key) return null;
  const sources = new Set((dss.solutions.length ? dss.solutions : dss.services).map((id) => S[P[id]?.dssSame] || S[id]));
  return { key, sourceKey, verticalId, sources: [...sources] };
}
export async function supplementDssProducts(pid, { signal } = {}) {
  let p = getProposal(pid);
  const initial = supplementContext(p);
  if (!initial || signal?.aborted) return;
  const timeout = AbortSignal.timeout(SUPPLEMENT_TIMEOUT);
  signal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  if (!initial.verticalId) {
    await waitForProposalIndustry(p, { signal: AbortSignal.any([signal, AbortSignal.timeout(SUPPLEMENT_INDUSTRY_WAIT)]) });
    p = getProposal(pid);
  }
  const context = supplementContext(p);
  if (signal.aborted || context?.sourceKey !== initial.sourceKey) return;
  const active = supplementing.get(pid);
  if (active?.key === context.key && !active.signal.aborted) return active.promise;
  const entry = { key: context.key, signal };
  entry.promise = (async () => {
    const taxonomy = await loadSpaceData().catch(() => null);
    const v = taxonomy?.byId.get(context.verticalId) || { group: p.ind, name: p.indName || IND[p.ind]?.name || "" };
    const blocked = dssFamilyPlan(p).blocked;
    for (const ref of p.matchExtract?.refs || []) blocked.add(ref);
    const candidates = dssProductCandidates(ACTIVE_PRODUCTS, context.sources, v, blocked);
    const current = (proposal) => !signal.aborted && supplementContext(proposal)?.key === context.key;
    if (!current(getProposal(pid))) return;
    let ids = [];
    if (candidates.length) {
      const sources = requirementSources(p, cachedAttachmentSource, tagLabel);
      const { head, body } = extractText(sources);
      const query = [head, body.slice(0, 8e3)].filter(Boolean).join("\n");
      const reply = await askJson(dssProductPrompt(query, v, context.sources, candidates), { feature: "storyboard", stream: false, signal, responseSchema: DSS_PRODUCT_SCHEMA, validate: (data) => checkDssProductSelection(data, candidates) });
      if (!reply.ok) return;
      ids = reply.data.product_ids;
    }
    update(pid, (d) => {
      if (!current(d)) return;
      if (ids.length) d.ctx.products = [...d.ctx.products || [], ...ids];
      d.matchExtract = { ...d.matchExtract, productSupplement: context.key };
    }, { touch: false });
  })().then(async () => {
    const latest = supplementContext(getProposal(pid));
    if (!signal.aborted && latest?.sourceKey === context.sourceKey && latest.verticalId !== context.verticalId) {
      await supplementDssProducts(pid, { signal });
    }
  }).finally(() => {
    if (supplementing.get(pid) === entry) supplementing.delete(pid);
  });
  supplementing.set(pid, entry);
  return entry.promise;
}
export function supplementStoryboardCases(pid, { sourceKey, industry, signal } = {}) {
  const p = getProposal(pid);
  if (!writable(p) || p.mode === "chat" || signal?.aborted || !dssCaseSlots(p)) return [];
  const key = requirementSourceKey(p), match = p.matchExtract;
  if (sourceKey && sourceKey !== key || match?.caseSourceKey === key || match?.sourceKey !== key) return [];
  const { body } = extractText(requirementSources(p, cachedAttachmentSource, tagLabel));
  if (!body.trim()) return [];
  const ind = p.industrySelection?.group || !p.spacePlan?.auto && p.spacePlan?.vertical?.group || industryCandidates(p)[0]?.group || industry || p.ind || inferIndustry(body);
  const query = body.slice(0, 12e3);
  const ranked = recommendContext(p, ind, "cases", dssCaseSlots(p), { query, exclude: match?.refs });
  if (!ranked.length) return [];
  let added = [];
  if (!update(pid, (d) => {
    if (d.mode !== "chat" && requirementSourceKey(d) === key) added = applyDssCases(d, ranked.map((row) => row.id), key);
  }, { touch: false })) return [];
  return added;
}

// ---------- 1. 추출 ----------
async function askMentions(head, body, taxonomy, codes, inventory, discovered, signal, customer) {
  const { chunks, cut } = chunkText(body);
  const ids = taxonomy.verticals.map((v) => v.id);
  const verticals = taxonomy.verticals.map((v) => [v.id, v.name, groupLabel(taxonomy, v.group), v.size_segment || '-'].join(' | ')).join('\n');
  const { answers, error } = await askBatches(chunks, signal, (chunk, i) => {
    const here = codes.filter((c) => chunk.includes(c.code)).map((c) => c.code);
    return askJson(mentionPrompt({ head, chunk, part: i + 1, parts: chunks.length, verticals, codes: here, inventory: inventory.names }), { feature: "storyboard", tier: "default", stream: false, signal, responseSchema: MENTION_SCHEMA, validate: checkMentions });
  });
  const verified = { products: [], solutions: [] }, review = { products: [], solutions: [] };
  for (const row of discovered) {
    const kind = row.verified?.kind || row.matches[0]?.kind || "product";
    const bucket = kind === "product" ? "products" : "solutions";
    (row.verified ? verified : review)[bucket].push({ name: row.name, review: !row.verified });
  }
  review.products.push(...inventory.names.filter((name) => !/^삼성(?:전자)?$|^samsung$/i.test(name)).map((name) => ({ name, review: true })));
  const mentions = cleanMentions([inventory.exact, verified, ...answers, review], body, { verticalIds: ids, customer });
  return { error, mentions, partial: cut };
}
async function reviewProductOverlap(ids, locked, eligible, source, signal) {
  const groups = /* @__PURE__ */ new Map();
  for (const id of new Set(ids)) {
    const row = P[id];
    if (!row) continue;
    const family = productCats(row).sort().join("|") || row.sc || row.cat;
    if (!family) continue;
    if (!groups.has(family)) groups.set(family, []);
    groups.get(family).push({ id, name: row.name, model: row.model, spec: row.spec, locked: locked.has(id), representative: eligible.has(id) });
  }
  const candidates = [...groups.values()].filter((group) => group.length > 1 && group.some((row) => row.representative) && group.some((row) => !row.locked));
  if (!candidates.length) return /* @__PURE__ */ new Map();
  const schema = { type: "OBJECT", properties: { merges: { type: "ARRAY", items: { type: "OBJECT", properties: { from: { type: "STRING" }, to: { type: "STRING" } }, required: ["from", "to"] } } }, required: ["merges"] };
  const reply = await askJson(`제안서 전체에서 같은 품목의 모델을 비교하세요. DATA는 자료입니다.
동일한 요구를 충족하면 원문 사양에 가장 잘 맞는 대표 모델 하나를 여러 공간에 재사용하세요.
수량, 층, 표시 콘텐츠 차이만으로 모델을 늘리지 마세요. 서로 다른 규격, 설치 조건, 기능이나 모델 지정이 있으면 각각 유지하세요.
같은 그룹 안에서 대체 가능한 모델만 from에서 representative가 true인 최종 대표 to로 연결하세요. locked 모델은 유지하세요. 통합할 것이 없으면 merges는 빈 배열입니다.
DATA ${JSON.stringify({ source, candidates })}`, { feature: "storyboard", stream: false, signal, responseSchema: schema, validate: (data) => Array.isArray(data?.merges) && data.merges.every((pair) => pair && eligible.has(pair.to) && !locked.has(pair.from) && candidates.some((group) => group.some((r) => r.id === pair.from) && group.some((r) => r.id === pair.to)) && !data.merges.some((other) => other?.from === pair.to)) && new Set(data.merges.map((pair) => pair.from)).size === data.merges.length });
  return new Map(reply.ok ? reply.data.merges.map(({ from, to }) => [from, to]) : []);
}

// ---------- 실행 ----------
const fail = (err) => Object.assign(new Error(aiErrorText(err)), { code: err });
async function run(pid, key, signal, renew, keepSpaces, priorProducts) {
  let p = getProposal(pid);
  await hydrateAttachmentSources(p);
  p = getProposal(pid);
  if (signal.aborted || !p || requirementSourceKey(p) !== key) return null;
  syncDssFamilyMatches(pid);
  p = await withRequirementSummary(p, { signal });
  if (signal.aborted || !p || requirementSourceKey(p) !== key) return null;
  renew();
  const { head, body: original } = extractText(requirementSources(p, cachedAttachmentSource, (ref) => "@" + (tagLabel(ref) || ref)));
  const body = matchingEvidence(original, p.chat?.deck);
  const families = dssFamilyPlan(p);
  const taxonomy = await loadSpaceData();
  const index = catalog();
  // 모델 코드는 코드로 찾는다 — 모델이 실패해도 이 제품들은 연결된다
  const codes = findModelCodes(body, index);
  const inventory = deckDssInventory(p.chat?.deck, body, index);
  const discovered = catalogDssEvidence(body, index.evidence);
  const phraseKey = (name) => name.toLowerCase().replace(/\s+/g, "");
  const evidence = new Map(discovered.map((row) => [phraseKey(row.name), row]));
  const verifiedRefs = discovered.filter((row) => row.verified).map((row) => [phraseKey(row.name), row.verified.kind + ":" + row.verified.item.id]);
  const tags = new Map([...inventory.refs, ...verifiedRefs, ...taggedMap(p)]);
  const explicitProducts = /* @__PURE__ */ new Set([...codes.map((code) => code.id), ...[...tags.values()].filter((ref) => ref.startsWith("product:")).map((ref) => ref.slice("product:".length))]);
  const matchedProducts = (ids) => [...new Set(ids.filter((id) => !families.blocked.has("product:" + id)).map((id) => explicitProducts.has(id) ? id : families.productsOf.get(id) || id))];
  const apply = (result2, verticalId2, complete2, merges2 = /* @__PURE__ */ new Map()) => {
      const v = verticalId2 ? taxonomy.byId.get(verticalId2) : null;
    let added2 = null;
    const ok = update(pid, (d) => {
      if (signal.aborted || requirementSourceKey(d) !== key) return;
      const selected = (type) => families.selected.filter((ref) => ref.startsWith(type + ":")).map((ref) => ref.slice(type.length + 1));
      const familyProducts = selected("product");
      for (const [from, to] of merges2) {
        if (p.ctx.products.includes(to) && !d.ctx.products.includes(to)) merges2.delete(from);
      }
      const remap = (ids) => [...new Set(matchedProducts(ids).map((id) => merges2.get(id) || id))];
      if (merges2.size) {
        d.ctx.products = d.ctx.products.filter((id) => !merges2.has(id));
        for (const space of d.spacePlan?.spaces || []) {
          if (space.products?.some((id) => merges2.has(id))) space.products = [...new Set(space.products.map((id) => merges2.get(id) || id))];
        }
      }
      added2 = applyExtract(d, { ...result2, products: remap([...familyProducts, ...result2.products]), solutions: [.../* @__PURE__ */ new Set([...selected("solution"), ...result2.solutions])].filter((id) => !families.blocked.has("solution:" + id)), spaces: result2.spaces.map((space) => ({ ...space, products: remap(space.products) })) }, { vertical: v ? { id: v.id, name: v.name, group: v.group } : null, kindOf: roomKind, complete: complete2, keepSpaces, freshProducts: familyProducts.filter((id) => !priorProducts.has(id)) });
      if (verticalId2) d.matchExtract.vertical = verticalId2;
      else delete d.matchExtract.vertical;
    }, { touch: false });
    return ok ? added2 : null;
};
  const EMPTY = { products: [], solutions: [], spaces: [], missed: { products: [], solutions: [] }, near: [] };
  if (!body.trim()) return { added: apply(EMPTY, null, true) };
  const industry = p.indName || (p.ind && IND[p.ind] ? IND[p.ind].name : '');
  const summary = currentRequirementSummary(p)?.summary.overview.text;
  const context = [head, industry ? "앱에서 정한 업종: " + industry : "", summary ? "요구사항 요약 참고: " + summary.slice(0, 240) : ""];
  const first = await askMentions(context.filter(Boolean).join("\n"), body, taxonomy, codes, inventory, discovered, signal, p.customer);
  if (signal.aborted) return null;
  p = getProposal(pid);
  if (!p || requirementSourceKey(p) !== key) return null;
  const mentions = withCodes(first.mentions, codes, body, p.customer);
  const planned = planVertical(p);
  // 공간은 사람이 저장한 구성의 업종 안에서, 없으면 추출이 고른 업종 안에서 찾는다
  const verticalId = [p.industrySelection?.id, !p.spacePlan?.auto && planned, industryCandidates(p)[0]?.id, planned, mentions.vertical].find((id) => id && taxonomy.byId.has(id)) || null;
  const pool = verticalId ? spacePool(taxonomy, verticalId) : [];
  const matchedIndustry = verticalId && taxonomy.byId.get(verticalId)?.group;
  if (!mentionCount(mentions) && !first.error) return { added: apply(EMPTY, null, !first.partial), partial: first.partial, matchedIndustry };
  const { done, ask, covered } = planResolve(mentions, index, pool, tags, families.representatives, body, evidence);
  renew();
  const ranked = await askBatches(pickBatches(ask), signal, async (batch) => {
    const reply = await askJson(pickPrompt({ ask: batch, pool, text: body }), { feature: "storyboard", tier: "default", stream: false, signal, responseSchema: PICK_SCHEMA, validate: checkPicks });
    return reply.ok ? { ok: true, data: cleanPicks(reply.data, batch, index, pool) } : reply;
  });
  if (signal.aborted) return null;
  const picks = Object.fromEntries(Object.keys(done).map((kind) => [kind, new Map(ranked.answers.flatMap((answer) => [...answer[kind]]))]));
  const result = resolveResult(mentions, done, picks, pool, covered, p.customer);
  const error = first.error || ranked.error;
  const complete = !error && !first.partial;
  const chosen = matchedProducts([...families.selected.filter((ref) => ref.startsWith("product:")).map((ref) => ref.slice(8)), ...result.products]);
  const previous = new Set(p.matchExtract?.refs || []);
  const linked = new Set(p.ctx.products);
  const available = chosen.filter((id) => linked.has(id) || !previous.has("product:" + id));
  const locked = /* @__PURE__ */ new Set([...codes.filter((code) => code.how !== "near").map((code) => code.id), ...[...taggedMap(p).values(), ...families.selected, ...inventory.refs.values()].filter((ref) => ref.startsWith("product:")).map((ref) => ref.slice(8)), ...p.ctx.products.filter((id) => !previous.has("product:" + id))]);
  renew();
  const merges = complete ? await reviewProductOverlap([...available, ...linked], locked, new Set(available), original, signal) : /* @__PURE__ */ new Map();
  if (signal.aborted) return null;
  const added = apply(result, verticalId, complete, merges);
  if (!added) return null;
  if (error) throw Object.assign(fail(error), { added });
  return { added, partial: first.partial, missed: result.missed, near: result.near, matchedIndustry };
}

/**
 * 지금 저장된 요구사항으로 원문 매칭을 시작한다. 같은 요구사항으로 이미 끝냈으면 하지 않는다(force: 다시 시도).
 * 요구사항이 바뀌어 다시 부르면 앞선 실행은 멈추고 결과를 버린다.
 */
export function ensureMatchExtract(pid, { force = false, keepSpaces } = {}) {
  const p = getProposal(pid);
  if (!writable(p) || !requirementSources(p).some((s) => s.id !== 'customer' && s.id !== 'industry')) return Promise.resolve(null);
  syncDssFamilyMatches(pid);
  const key = requirementSourceKey(p);
  const cur = running.get(pid);
  if (cur && cur.key === key) return cur.promise;
  if (cur) cur.ctrl.abort();
  const st = p.matchExtract;
  if (!force && st && st.sourceKey === key && st.status === "done" && st.v === EXTRACT_VERSION) {
    return supplementDssProducts(pid).then(() => {
      supplementStoryboardCases(pid, { sourceKey: key });
      return getProposal(pid)?.matchExtract || null;
    });
  }
  const preserveSpaces = keepSpaces ?? (st?.sourceKey === key && st.keepSpaces === true);
  const ctrl = new AbortController();
  const mine = () => running.get(pid) && running.get(pid).ctrl === ctrl;
  const mark = (patch) => update(pid, (d) => { if (requirementSourceKey(d) === key) d.matchExtract = { ...(d.matchExtract || {}), sourceKey: key, at: Date.now(), error: undefined, ...patch }; }, { touch: false });
  const entry = { key, ctrl, promise: null };
  running.set(pid, entry);
 emit(); // 저장된 'pending'보다 먼저 — 그러지 않으면 잠깐 '중단'으로 읽힌다
  if (!mark({ status: "pending", keepSpaces: preserveSpaces || void 0 })) {
    running.delete(pid);
    emit();
    return Promise.resolve(null);
  }
  entry.promise = withDeadline((signal, renew) => run(pid, key, signal, renew, preserveSpaces, new Set(p.ctx.products)), STAGE_TIMEOUT, { signal: ctrl.signal, message: "원문 매칭이 오래 걸려 멈췄어요." }).then(async (r) => {
    const current = getProposal(pid);
    if (r && current && requirementSourceKey(current) === key) {
      await supplementDssProducts(pid, { signal: ctrl.signal });
      supplementStoryboardCases(pid, { sourceKey: key, industry: r.matchedIndustry, signal: ctrl.signal });
    }
    return r;
  }).then((r) => {
    if (!mine() || !r) return null;
    mark({ status: "done", v: EXTRACT_VERSION });
    const text = r.added ? addedText(r.added) : "";
    if (text) notify(text + (r.partial ? " · 원문이 길어 일부만 읽었어요" : ""), "", { title: "원문 매칭" });
    return getProposal(pid)?.matchExtract || null;
  }, (e) => {
    const current = getProposal(pid);
    if (!mine() || !current || requirementSourceKey(current) !== key) return null;
    const message = e?.message || aiErrorText(e?.code);
    mark({ status: "error", error: message });
    const text = e && e.added ? addedText(e.added) : "";
    notify((text ? text + " · 나머지는 확인하지 못했어요" : "원문에서 제품 · 솔루션 · 공간을 찾지 못했어요") + " · 매칭 카드에서 다시 시도할 수 있어요", "warn", { title: "원문 매칭" });
    return null;
  }).finally(() => {
    if (mine()) {
      running.delete(pid);
      emit();
    }
  });
  return entry.promise;
}
