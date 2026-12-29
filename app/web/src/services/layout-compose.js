// 레이아웃 구성 — Storyboard '레이아웃 구성' 버블의 일.
//   1) 구성 생성: 관리자 추천 구성(기본 제안 · 상세 제안)마다 연결한 DSS 로 공간별 제안 · 솔루션 제안 · 구독 상품 제안 · 서비스만 넣고 뺀다(모델은 업종만 고른다).
//   2) 구성 선택 → Storyboard에 목차 버블부터 놓는다(레이아웃은 비운 채).
//   3) 서버 작업(compose · step auto): orchestrator가 덱 전체를 먼저 계획해 목차마다 내용 · 제품 · 솔루션을 나누고,
//      목차별로 병렬로 레이아웃을 구성 · 채운다. 목차 하나가 끝날 때마다 이벤트로 받아 그 버블만 채운다.
// p.layoutPlan = { v:1, tpl, vertical, at, jobId, status:'running'|'done'|'error', error?, thesis?, parts:{[partId]: 'queued'|'running'|'done'|'error'}, notes:{[partId]: message} }
// 목차는 agent = { source:'template', tpl, vertical, toc, ti } 로 출처 구성을 기억한다(실패한 목차에 구성의 장을 그대로 넣을 때 쓴다).
import { update, getProposal, uid, allProposals, onProposalChange } from '../repositories/proposals.js';
import { trackJob, registerJobHandler, getJobRecord, isTerminal, cancelJob, hideJob, adoptJob } from '../repositories/jobs.js';
import { accountSyncReady, flushAccountSync } from "../repositories/account-sync.js";
import { submitPocJob, planForFresh, requestErrorText, modelFailed, MODEL_FAILED_TEXT } from './poc-client.js';
import { L, P, S, storyParts } from './catalog.js';
import { isNativeSpatial, spatialProposalOverrides } from "../domain/spatial/proposal-context.js";
import { spatialRowSlots } from "../domain/templates/spatial-layouts.js";
import { reqText, inferIndustry } from './search.js';
import { askJson, aiErrorText } from "./ai.js";
import { proposalVertical, waitForProposalIndustry } from "./industry-inference.js";
import { storyboardPayload } from './poc-workflows.js';
import { withRequirementSummary } from "./requirement-summary.js";
import { hydrateAttachmentSources, cachedAttachmentSource } from "./attachment-sources.js";
import { supplementDssProducts, supplementStoryboardCases } from "./match-extract.js";
import { savedRequirementSummary, requirementSourceKey } from '../domain/proposals/requirement-summary.js';
import { draftRefreshSource, keepEditedSheet, mergeRefreshedSheets } from "../domain/proposals/dss-refresh.js";
import { compositionRequirementContext, compositionProposal } from "../domain/proposals/compose-input.js";
import { jobForPart, composeJobIds as jobIds, settleComposePlan as settlePlan, composePartText, composePhaseText } from "../domain/proposals/compose-progress.js";
import { completedComposePartStatus, pendingComposeImageSlots } from "../domain/slides/layout-review.js";
import { isFixedContentLayout } from "../domain/slides/context-policy.js";
import { TOC_TEMPLATES, TOCS, loadTocContent, ensureTocScenario, tocVerticals, tocUaSheets } from "../domain/templates/toc_templates.js";
import { attachTocSectionImages, isSectionDivider, isTocPhotoLayout, rotateSectionCover, sectionCoverRotation, sectionDividerImage } from "../domain/templates/section_covers.js";
import './layout-presets.js'; // 관리자가 바꾼 운영 값(끄기 · 순서 · 기본 구성 · 글)을 템플릿에 덮는다
import { partLabel, tplOf, dssVariant, partKey, SPEC_KEY } from "../domain/templates/part_catalog.js";
import { solutionSheets, syncSolutionPart } from './solution-sets.js';
import { dssLacking } from './dss.js';
import { partLook } from '../domain/templates/part_colors.js';
import { storyboardOf, ovOf } from '../domain/templates/scenario_storyboard.js';
import { toast } from '../components/common.jsx';
import { CROSS, parseCross, crossKey, crossCluster, leadVertical } from "../domain/templates/cross_vertical.js";
import * as crossService from './cross-vertical.js';
import * as spacePlanService from './space-plan.js';
import { trendSheetsFor, evidenceFromSlots, researchRecord, isTrendLayout } from './market-research.js';
import { boardPictures, regenerateLayoutImage } from "./layout-context.js";
import { spaceUses } from './space-uses.js';
import { isScenarioSheet } from '../domain/templates/scenario_plan.js';

export const PURPOSE = 'layout-auto';
const DSS_REFRESH = "layout-dss-refresh";

// ---------------------------------------------------------------- 요약 상태 (버블 아래 구성 추천 카드 · 버블 로딩)
/** 지금 요구사항으로 요약을 만드는 중 */
export const summaryPending = (p) => { const s = p && p.requirementSummary; return !!s && s.status === 'pending' && s.sourceKey === requirementSourceKey(p); };
/** 완성된 요약이 있다(요구사항이 그 뒤에 바뀌었어도 — 다시 요약은 선택) · 만드는 중이면 아직 */
export const summaryDone = (p) => !!savedRequirementSummary(p);

// ---------------------------------------------------------------- 구성(목차 템플릿)
// 구성은 관리자 「레이아웃 구성 관리」의 추천 구성(켜 둔 것 — 지금은 기본 제안 · 상세 제안)을 그대로 쓴다(사용자 지시 2026-11-16).
//   '구성 생성하기' = 그 구성마다 지금 연결한 DSS 로 제품 제안 · 솔루션 제안 · 서비스 제안(갈래: 케어 · 구독)만 넣고 뺀 구성(part_catalog.js dssVariant).
//   나머지 파트 · 순서는 관리자 구성 그대로다. 모델은 구성을 고르지 않고, 덱을 조립할 업종(버티컬)만 고른다(공간 구성에서 정한 업종이 있으면 모델 없이 그 업종).
/** 제품만 있고 솔루션이 없는 제안 — 연결된 제품이 하나 이상이고 연결된 솔루션이 없다 */
export const productOnly = (p) => (p.ctx.products || []).some((id) => P[id]) && !(p.ctx.solutions || []).some((id) => S[id]);
/** 이 요구사항에 더해질 add-on 목차까지 넣은 목차 키 — DSS 로 정한 구성(변형)은 DSS 가 정한 그대로 */
export function tocsFor(t, p) {
  return t.tocs;
}
/** 카드에 그릴 목차 흐름 [{ type, name }] — 이름은 관리자 목록 이름 */
// look: 관리자가 직접 만든 파트의 색 · 아이콘, 아니면 파트 색(part_colors.js — 버블마다 다른 색이 흐름 앞에서 뒤로 흐른다)
/** 단계 이름의 앞 번호를 뗀다(「목차 · 03 고객 니즈」 → 「고객 니즈」) */
const stageLabel = (name) => String(name || '').replace(/^(목차 · )?\d{2}\s+/, '');
export const flowOf = (t, p, short) => tocsFor(t, p).map((k) => ({ key: k, type: TOCS[k].type, name: partLabel(k, short), look: partLook(k, TOCS[k].look) }));
const enabledTemplates = () => TOC_TEMPLATES.filter((t) => !t.base && !t.off);
/** 관리자가 켜 둔 크로스 버티컬 구성 — 지금은 기본 제안 (CV) 하나(사용자 지시 2026-12-08: "먼저 기본 제안만 제공") */
export const crossTemplates = () => enabledTemplates().filter((t) => t.cross);
export function allTemplates(p) {
  if (!p) return enabledTemplates();
  const cross = routedCross(p) ? crossTemplates() : [];
  return cross.length ? cross : enabledTemplates().filter((t) => !t.cross);
}
/** 구성 생성하기 — 관리자 구성마다 지금 연결한 DSS 에 맞춰 DSS 파트를 뺀 구성(관리자 순서 그대로).
 *  크로스 버티컬로 판정한 제안서에는 크로스 버티컬 구성만 보인다(켜 둔 것이 없으면 보통 구성) */
export function generatedTemplates(p) {
  const lack = dssLacking(p);
  return allTemplates(p).map((t) => dssVariant(t, lack)).filter(Boolean);
}

/** 업종(버티컬) 기본값 — 공간 구성에서 정한 업종 → 이전에 고른 업종 → 업종 그룹의 첫 버티컬 */
export function defaultVertical(p) {
  const verts = tocVerticals();
  const has = (id) => !!id && verts.some((v) => v.id === id);
  const selected = planVertical(p);
  if (selected) return selected;
  if (has(p.layoutPlan && p.layoutPlan.vertical)) return p.layoutPlan.vertical;
  const summary = compositionRequirementContext(p, cachedAttachmentSource);
  const g = p.ind || inferIndustry(summary ? compositionProposal(p, summary).req.free[0].t : reqText(p));
  const hit = g && verts.find((v) => v.g === g);
  return hit ? hit.id : (verts[0] && verts[0].id) || null;
}
const planVertical = (p) => {
  const id = proposalVertical(p);
 const verts = tocVerticals();
  return verts.find((v) => v.id === id)?.id || (id ? verts.find((v) => v.g === p.ind)?.id : null) || null;
};
const GEN_V = 2; // p.layoutRec 의 판 — 이전 판(추천 구성 3개를 모델이 고르던 때)의 기록은 쓰지 않는다
const CROSS_SCOPE_V = 1;
const GEN_WAIT = 1500; // 모델 없이 바로 만들 때도 처음 한 번은 잠깐 shimmer
// 구성 생성은 스스로 돌지 않는다 — 사용자가 '구성 생성하기'를 누르고 매칭을 마쳤다고 확인한 뒤에만(components/layout-compose.jsx).
// 만든 결과는 제안서에 남긴다(p.layoutRec = { v: 2, key, vertical, at }) — 구성 자체는 DSS 로 늘 다시 계산하므로(매칭을 바꾸면 카드도 바로 바뀐다)
// 남기는 것은 업종뿐이다. key(요구사항 · 업종 그룹 · 공간 구성 업종)가 바뀌면 stale — 이전 업종으로 보여 주며 다시 생성할지는 사용자가 정한다.
const genCache = new Map(); // pid → { key, vertical } — 이 탭에서 만든 결과(저장 전 · 저장 실패 대비)
const genKey = (p) => JSON.stringify([requirementSourceKey(p), p.ind || "", planVertical(p) || ""]);
const savedGenerationKey = (key) => String(key || "").replace(/,"presets:\d+"\]$/, "]");
export const generationKey = genKey;
/** 구성을 생성한 적이 있으면 { vertical, cross, stale } | null (cross: 크로스 버티컬로 판정한 버티컬 조합 — 아니면 null · stale: 요구사항 · 업종이 그 뒤에 바뀜) */
export function savedGeneration(p) {
  if (!p) return null;
  const key = genKey(p);
  const mem = genCache.get(p.id);
 const lr = p.layoutRec;
  const kept = lr && lr.v === GEN_V && lr.vertical ? lr : null;
  const saved = mem?.key === key ? mem : kept && savedGenerationKey(kept.key) === key ? kept : mem || kept;
  if (!saved) return null;
  const outdatedCross = !!saved.cross && saved.crossScopeVersion !== CROSS_SCOPE_V;
  return { vertical: saved.vertical, cross: outdatedCross ? null : validCross(saved.cross), stale: outdatedCross || savedGenerationKey(saved.key) !== key };
}
/** 버티컬 조합으로 쓸 수 있는 목록인가 — 업종 목록에 있는 서로 다른 버티컬 2–4곳 */
function validCross(list) {
  if (!Array.isArray(list)) return null;
  const groups = new Map(tocVerticals().map((v) => [v.id, crossCluster(v.g)?.id]));
  const clusters = list.map((id) => groups.get(id));
  return list.length >= CROSS.min && list.length <= CROSS.max && clusters.every(Boolean) && new Set(clusters).size === list.length ? list : null;
}
const manualVertical = (p) => p?.industrySelection?.id || !p?.spacePlan?.auto && p?.spacePlan?.vertical?.id;
const routedCross = (p, gen = savedGeneration(p)) => !manualVertical(p) && !gen?.stale ? gen?.cross || null : null;
export function basicTemplate(p) {
  const cv = tplOf("basiccv");
  return routedCross(p) && cv && !cv.off ? cv : tplOf("basic");
}
/** 이 제안서의 버티컬 조합(크로스 버티컬) — 구성을 고를 때 쓴 조합 → 생성할 때 판정한 조합. 크로스 버티컬이 아니면 null */
export function chosenCross(p, gen = savedGeneration(p)) {
  crossService.adoptCrossSite(p);
  return validCross(p?.layoutPlan?.cross) || routedCross(p, gen);
}
/** 구성의 덱을 조립할 업종 키 — 크로스 버티컬이면 조합 키('rt_mall-ht_large-md_tertiary'), 아니면 버티컬 id */
export function deckVertical(p, gen = savedGeneration(p)) {
    const cross = routedCross(p, gen);
  if (cross) crossService.adoptCrossSite(p);
  return cross ? crossKey(cross) : chosenVertical(p, gen);
}
export const clearGeneration = (pid) => genCache.delete(pid);
async function inferCross(p, vertical, signal) {
  if (manualVertical(p) || !crossTemplates().length || !crossService.crossCandidate(p)) return null;
  const prompt = `고객 요구사항에서 이번 구축 범위에 들어가는 여러 업종의 시설을 찾아 주세요.
${crossService.CROSS_RULES}
업종 목록 (id | 업종):
${tocVerticals().map((v) => v.id + " | " + v.full).join("\n")}
DATA 블록은 검토할 자료입니다.
<<<DATA
${crossService.crossSource(p)}
DATA>>>
JSON만 답하세요: ${crossService.CROSS_ANSWER}`;
  const r = await askJson(prompt, { feature: "storyboard", stream: false, signal, responseSchema: { type: "OBJECT", properties: { vertical: { type: "STRING" }, cross: crossService.CROSS_SCHEMA }, required: ["vertical", "cross"] }, validate: (d) => Array.isArray(d?.cross) });
  return r.ok ? crossService.crossFromAnswer(p, r.data, vertical) : null;
}
const shown = new Set(); // 이 탭에서 구성을 한 번 보여 준 제안서 — 다시 생성할 때는 기다리지 않는다
/** 구성을 생성한다(업종을 정해 남긴다). { ok, vertical } | { ok:false, err, detail } */
export async function generateCompositions(p, { signal, immediate = false } = {}) {
  await loadTocContent();
  if (!enabledTemplates().length) return { ok: false, err: "no_compositions" };
  const sourceKey = requirementSourceKey(p);
  const wait = immediate || shown.has(p.id) ? 0 : GEN_WAIT;
  await hydrateAttachmentSources(p);
  const industry = waitForProposalIndustry(p, { signal, retry: true });
  const [r] = await Promise.all([industry, wait && new Promise((ok) => setTimeout(ok, wait))]);
  if (!r.ok) return r;
  const matched = getProposal(p.id);
  if (!matched || requirementSourceKey(matched) !== sourceKey) return { ok: false, err: "context_changed" };
  await supplementDssProducts(p.id, { signal });
  if (getProposal(p.id)?.matchExtract?.status === "done") supplementStoryboardCases(p.id, { sourceKey, signal });
  shown.add(p.id);
  const now = getProposal(p.id);
  if (!now || requirementSourceKey(now) !== sourceKey) return { ok: false, err: "context_changed" };
  const key = genKey(now), lead = planVertical(now) || defaultVertical(now);
  const cross = await inferCross(now, lead, signal);
  if (signal?.aborted) return { ok: false, err: "aborted" };
  const current = getProposal(p.id);
  if (!current || genKey(current) !== key || manualVertical(current) !== manualVertical(now)) return { ok: false, err: "context_changed" };
  const vertical = cross?.[0] || lead;
  const rec = { v: GEN_V, key, vertical, ...cross ? { cross, crossScopeVersion: CROSS_SCOPE_V } : {}, at: Date.now() };
  genCache.set(p.id, rec);
  update(p.id, (d) => {
    d.layoutRec = rec;
  }, { touch: false });
  if (cross) await crossService.ensureCrossSite(p.id, cross);
  return { ok: true, vertical, ...cross ? { cross } : {} };
}
const inflight = new Map(); // pid → { promise, ctrl } — 같은 생성을 두 번 부르지 않게
/** 구성을 생성한다(이미 만드는 중이면 그 결과를 같이 기다린다) */
export function ensureGeneration(pid, { immediate = false } = {}) {
  const p = getProposal(pid);
  if (!p) return Promise.resolve({ ok: false, err: 'not_found' });
  const cur = inflight.get(pid);
  if (cur) return cur.promise;
  const ctrl = new AbortController();
  const promise = generateCompositions(p, { signal: ctrl.signal, immediate }).catch((e) => ({ ok: false, err: e && e.name === "AbortError" ? "aborted" : "request_failed", detail: String(e && e.message || e) })).finally(() => {
    const c = inflight.get(pid);
    if (c && c.ctrl === ctrl) inflight.delete(pid);
  });
  inflight.set(pid, { promise, ctrl });
  return promise;
}
/** 지금 구성을 생성하는 중 */
export const generating = (pid) => inflight.has(pid);
/** 만들고 있는 생성(없으면 null) — 화면을 다시 열었을 때 새로 부르지 않고 이어서 기다린다 */
export const pendingGeneration = (pid) => { const cur = inflight.get(pid); return cur ? cur.promise : null; };
/** 상세 · 시작할 때 쓸 업종 — 공간 구성에서 정한 업종 → 생성할 때 고른 업종 → 기본값 */
export function chosenVertical(p, gen = savedGeneration(p)) {
  const verts = tocVerticals();
  const has = (id) => !!id && verts.some((v) => v.id === id);
  const sp = planVertical(p);
  if (sp) return sp;
  if (gen && has(gen.vertical)) return gen.vertical;
  return defaultVertical(p);
}
export const generationErrorText = (r) => r?.err === "no_compositions" ? "사용 중인 레이아웃 구성이 없어요." : r && /^summary_|^industry_|context_changed/.test(r.err || "") && r.detail ? r.detail : aiErrorText(r && r.err);

// ---------------------------------------------------------------- 구성 → Storyboard 목차
const EXEMPLAR = new Map(); // pid → Map(partId → [{ f, ov }]) — 이 탭에서 놓은 구성의 장(배경 테마 · 실패 시 그대로 넣기)
const slim = (v) => (typeof v === 'string' && v.length > 600 ? undefined : v);
const slimMap = (m) => Object.fromEntries(Object.entries(m || {}).map(([k, v]) => [k, slim(v)]).filter(([, v]) => v !== undefined));

/** 구성(tid) × 업종(vid)의 덱을 이 제안서의 목차로 — { s, parts:[{ ...part, exemplar:[{f, role, ov}] }] } */
export function templateParts(p, tid, vid) {
  const T0 = tplOf(tid);
  const s = ensureTocScenario(tid, vid); // 관리자 구성의 파트·순서를 그대로 사용한다. 원문 키워드로 파트를 추가하지 않는다.
  if (!s) return null;
  const T = tplOf(s.toc || tid) || T0;
  const sb = storyboardOf(s, { pid: () => uid('s'), kid: () => uid('k'), lid: () => uid('l') });
  const body = s.flow.filter((g) => !g.deck);
  const keys = T && T.tocs.length === body.length ? T.tocs : null;
  const short = (tocVerticals().find((v) => v.id === leadVertical(vid)) || {}).short || null;
  const rotation = sectionCoverRotation(p.id);
  let ti = -1;
  const parts = sb.parts.map((part, i) => {
    const g = s.flow[i];
    const exemplar = part.layouts.map((x, k) => ({ f: x.f, role: g.slides[k]?.role || "", ov: rotateSectionCover(x.ov, rotation) }));
    if (part.deck) return { ...part, exemplar, agent: { source: "template", tpl: tid, vertical: vid, toc: null, ti: -1 } };
    ti += 1;
    const key = keys ? keys[ti] : null;
    const solutionPhoto = key === "sol" ? sectionDividerImage(exemplar.find((x) => isSectionDivider(x.f))?.ov) : null;
    return { ...part, name: key && TOCS[key] ? partLabel(key, short) : stageLabel(part.name), type: key && TOCS[key] ? TOCS[key].type : part.type, goal: key && TOCS[key] && TOCS[key].goal || part.goal || "", layouts: [], done: true, exemplar: key === "sol" ? solutionSheets(p, null, vid) : exemplar, agent: { source: "template", tpl: tid, vertical: vid, toc: key, ti, ...solutionPhoto ? { solutionPhoto: solutionPhoto.src } : {} } };
  });
  const covers = parts.filter((part) => !part.deck).map((part) => sectionDividerImage(part.exemplar.find((x) => isSectionDivider(x.f))?.ov));
  for (const part of parts.filter((part2) => part2.deck)) {
    for (const collection of [part.exemplar, part.layouts]) {
      for (const slide of collection) if (isTocPhotoLayout(slide.f)) slide.ov = attachTocSectionImages(slide.ov, covers);
    }
  }
  return { s, parts };
}
export function compositionExemplars(p) {
  const cached = EXEMPLAR.get(p.id);
  let fresh;
  return (part) => {
    if (cached?.has(part.id)) return cached.get(part.id);
    const a = part.agent || {};
    if (a.source !== "template") return (part.layouts || []).map((x) => ({ f: x.f, role: "", ov: x.ov || {} }));
    fresh ??= templateParts(p, a.tpl, a.vertical)?.parts || [];
    const body = fresh.filter((x) => !x.deck);
    const hit = part.deck ? fresh.find((x) => x.deck) : a.toc ? templateChapter(body, a.toc) : body[a.ti];
    const exemplar = hit?.exemplar || [];
    if (a.toc === "eod") return exemplar.filter((sheet) => sheet.f === "L_VS_END");
    return a.externalEod ? exemplar.filter((sheet) => sheet.f !== "L_VS_END") : exemplar;
  };
}
function templateChapter(parts, key) {
  return parts.find((part) => part.agent?.toc === key) || (key === "eod" ? parts.find((part) => part.agent?.toc === "why") : null);
}

const jobPart = (part, exemplar, choices) => ({ id: part.id, type: part.type || "free", name: part.name || "", toc: part.agent && part.agent.toc || null, goal: part.goal || "", items: (part.items || []).slice(0, 8), src: part.agent?.src || null, deck: !!part.deck, layout_candidates: (choices || TOCS[part.agent?.toc]?.sheets || []).map((x) => x.f), exemplar: (exemplar || []).map(({ f, role, ov }) => {
  const context = { ...Number.isInteger(ov?.tocOffset) ? { tocOffset: ov.tocOffset } : {}, ...ov?.sectionCover ? { sectionCover: ov.sectionCover } : {} };
  const cover = isSectionDivider(f) && ov?.sectionCover && sectionDividerImage(ov);
  return { f, role: role || "", t: slimMap(ov?.t), img: slimMap(cover ? { ...ov.img, 0: cover } : ov?.img), ...ov?.bg ? { bg: ov.bg } : {}, ...Object.keys(context).length ? { ov: context } : {} };
}) });
async function autoJobBody(p, summary, todo, exemplarOf, { vertical, previous, spaces = p, uses, retry, improvement }) {
  const tid = p.layoutPlan?.tpl || "", tpl = tplOf(tid);
  const v = tocVerticals().find((x) => x.id === vertical);
  const proposal = compositionProposal(storyboardPayload(p), summary);
  for (const part of proposal.parts) {
    const divider = p.parts.find((x) => x.id === part.id)?.layouts?.find((x) => isSectionDivider(x.f));
    const cover = sectionDividerImage(divider?.ov);
    if (cover?.src || cover?.intentional) part.section_image = cover;
  }
  const selectsMi = (s) => s.agent?.source === "template" && s.agent?.toc === "ua" && (tpl?.custom || !tpl?.ua);
  let miChoices = [];
  if (todo.some(selectsMi) && vertical) {
    await loadTocContent();
    miChoices = tocUaSheets(leadVertical(vertical), { allProjectTypes: true });
  }
  const body = { kind: "compose", step: "auto", proposal, requirement_context: summary, orchestration_from: previous || null, template: { id: tid, name: tpl?.name || "", desc: tpl?.desc || "", vertical, vertical_name: v?.full || "", ...p.layoutPlan?.cross ? { cross: p.layoutPlan.cross } : {} }, parts: todo.map((s) => {
    const exemplar = exemplarOf(s);
    if (miChoices.length && selectsMi(s)) {
      if (retry) {
        const saved = s.layouts.map((x) => ({ f: x.f, role: miChoices.find((m) => m.f === x.f)?.label || "", ov: x.ov }));
        return jobPart(s, saved);
      }
      return jobPart(s, exemplar.filter((x) => isSectionDivider(x.f)), miChoices);
    }
    return jobPart(s, exemplar);
  }), space_plan: spacePlanInput(spaces, uses), used_layouts: [], used_pictures: boardPictures(retry ? { ...p, parts: p.parts.map((s) => s.id === retry.partId ? { ...s, layouts: s.layouts.filter((x) => x.uid !== retry.uid) } : s) } : p, retry ? [] : todo.map((s) => s.id)).filter((src) => !/^(data|blob):/.test(src) && src.length <= 600).slice(0, 800), ...retry ? { layout_retry: retry.selection } : {}, ...improvement ? { improvement } : {} };
  if (p.layoutPlan?.vertical && body.parts.some((s) => s.exemplar.some((x) => isTrendLayout(x.f)))) {
    const sheets = trendSheetsFor(p.layoutPlan.vertical);
    if (sheets.length) body.market = { sheets };
  }
  if (vertical && body.parts.some((s) => [...s.exemplar.map((x) => x.f), ...s.layout_candidates || []].some((f) => f.startsWith("L_TOC_MI")))) {
    await loadTocContent();
    const alt = tocUaSheets(vertical).find((x) => x.f === "L_TOC_MI11K");
    if (alt) body.mi = { alts: { [alt.f]: { f: alt.f, ...alt.ov } } };
  }
  return body;
}
export async function submitStagedComposition(p, summary, todo, exemplarOf, { improvement, prepareSpaces = false } = {}) {
  const plan = await planForFresh("storyboard");
  if (!plan.job) throw new Error(plan.note);
  const vertical = p.layoutPlan?.vertical || "";
  const scenario = todo.some((s) => exemplarOf(s).some((x) => isScenarioSheet(x.f)));
  const rooms = prepareSpaces && (scenario || todo.some((s) => isSpacePart(s, exemplarOf(s)))) ? await spacePlanService.ensureComposeSpaces(p.id, vertical, p, { persist: false }) : null;
  const spacePlan = rooms?.plan === "made" ? rooms.spacePlan : null;
  const spaces = spacePlan ? { ...p, spacePlan } : p;
  const uses = scenario ? spaceUses(spaces, await spacePlanService.loadSpaceData().catch(() => null)) : null;
  const body = await autoJobBody(p, summary, todo, exemplarOf, { vertical, spaces, uses, improvement });
  return { snap: await submitPocJob(body), spacePlan };
}
/** 공간별 제안을 짜는 목차인가 — 공간별 제안 목차(space) 또는 견본에 조감도 · 공간별 제품 · Map 장이 있는 목차 */
export const isSpacePart = (part, exemplar) => !!part && (part.agent && part.agent.toc === "space" || (exemplar || []).some((x) => /^(?:L_VS_(BIRD_|SPACE|MAP_)|L_SPATIAL_(?:2D|3D)$)/.test(x && x.f || "")));
const isSpaceProductSheet = (x) => /^L_VS_SPACE(?:_P\d)?$/.test(x.f);
const spaceLayoutRole = (x) => x.f.replace(/^(L_VS_MAP_)\d+$/, "$1");
const missingSpaceProductSheets = (part) => part?.agent?.toc === "space" && part.agent.source === "template" && part.layouts?.some((x) => /^L_VS_BIRD_S\d+$/.test(x.f) && x.birdseye) && !part.layouts.some(isSpaceProductSheet);
// uses: 공간마다 쓰는 솔루션 · 서비스(고객/공간 시나리오 장을 짤 때만 — space-uses.js). 없으면 서버가 솔루션의 함께 쓰는 제품으로 정한다
function spacePlanInput(p, uses = null) {
  const sp = p.spacePlan;
  if (!sp || !Array.isArray(sp.spaces) || !sp.spaces.length) return null;
  const linked = new Set(p.ctx.products || []);
  const be = sp.birdseye && sp.birdseye.status === 'done' && sp.birdseye.image ? { image: sp.birdseye.image } : null;
  return { vertical: sp.vertical ? { id: sp.vertical.id, name: sp.vertical.name } : null,
    spaces: sp.spaces.map((s) => ({ id: s.id, name: s.name, kind: s.kind || '', products: (s.products || []).filter((id) => linked.has(id)), ...(uses ? { uses: (uses.get(s.id) || []).slice(0, 16) } : {}) })), birdseye: be };
}
const planOf = (d) => { d.layoutPlan = d.layoutPlan && typeof d.layoutPlan === 'object' ? { ...d.layoutPlan, parts: { ...(d.layoutPlan.parts || {}) }, notes: { ...(d.layoutPlan.notes || {}) } } : { v: 1, parts: {}, notes: {} }; return d.layoutPlan; };
const agentOf = (d) => { d.agent = d.agent && typeof d.agent === 'object' ? d.agent : {}; d.agent.jobs = { ...(d.agent.jobs || {}) }; return d.agent; };
const submissions = /* @__PURE__ */ new Map();
const layoutSubmissions = /* @__PURE__ */ new Map();
const refreshSubmissions = /* @__PURE__ */ new Set();
const pendingSubmissions = (pid) => [...submissions.get(pid) || []];
const ownsPart = (p, jobId, id) => !!p?.layoutPlan?.parts?.[id] && jobForPart(p, id) === jobId;
const ownsJob = (p, jobId) => Object.keys(p?.layoutPlan?.parts || {}).some((id) => ownsPart(p, jobId, id));
const activeJobs = (p) => jobIds(p).map(getJobRecord).filter((r) => r && !isTerminal(r.status));
function isPartRequest(p, jobId, rec) {
  const plan = p?.layoutPlan;
  const job = plan?.jobs?.[jobId];
  if (job?.requestScope) return ["parts", "spatial-repair"].includes(job.requestScope);
  const ids = job?.partIds || (plan?.jobId === jobId ? plan?.requestedPartIds : null) || Object.keys(plan?.parts || {}).filter((id) => ownsPart(p, jobId, id));
  const requested = ids.length ? ids : rec?.meta?.partIds;
  return requested?.length === 1 && p.parts.some((part) => part.id === requested[0] && !part.deck);
}
function failureScope(p, rec = getJobRecord(p?.layoutPlan?.jobId)) {
  if (isPartRequest(p, rec?.id || p?.layoutPlan?.jobId, rec)) return "parts";
  if (rec?.error?.scope) return rec.error.scope;
  if (/compose:auto[_:]plan/.test(rec?.error?.step || "")) return "orchestration";
  if ((p?.layoutPlan?.jobs?.[rec?.id]?.phase || p?.layoutPlan?.phase) === "layouts" || (rec?.events || []).some((e) => e.type === "part" && e.id)) return "parts";
  return "orchestration";
}
export const layoutPlanFailed = (p) => p?.layoutPlan?.status === "error" && !isPartRequest(p, p.layoutPlan.jobId, getJobRecord(p.layoutPlan.jobId)) && (p.layoutPlan.failureScope || failureScope(p)) === "orchestration";

/** 서버 작업 제출 — ids: 구성할 목차 id(없으면 레이아웃이 빈 구성 목차 전부 + 표지). {ok, id} | {ok:false, message} */
function submitAuto(pid, ids, requestScope) {
  const p = getProposal(pid), waits = /* @__PURE__ */ new Set();
  const wanted = [...new Set(ids)].filter((id) => {
    const pending = pendingSubmissions(pid).find((s) => s.ids.includes(id));
    if (pending) {
      waits.add(pending.promise);
      return false;
    }
    const current = getJobRecord(jobForPart(p, id));
    if (current && !isTerminal(current.status) && ["queued", "running"].includes(p?.layoutPlan?.parts?.[id])) {
      waits.add(Promise.resolve({ ok: true, id: current.id, reused: true }));
      return false;
    }
    return true;
  });
  if (wanted.length) {
    const entry = { ids: wanted };
    const pending = submissions.get(pid) || /* @__PURE__ */ new Set();
    pending.add(entry);
    submissions.set(pid, pending);
    entry.promise = Promise.resolve().then(() => runSubmitAuto(pid, wanted, requestScope)).catch((error) => ({ ok: false, message: requestErrorText(error) })).then((result) => result.ok ? result : { ...result, partIds: wanted }).finally(() => {
      pending.delete(entry);
      if (!pending.size) submissions.delete(pid);
    });
    update(pid, (d) => {
      const x = planOf(d);
      x.partJobs = { ...x.partJobs || {} };
      for (const id of wanted) {
        x.partJobs[id] = null;
        x.parts[id] = "queued";
        delete x.notes[id];
      }
      x.status = "running";
    }, { touch: false });
    waits.add(entry.promise);
  }
  return Promise.all([...waits]).then((results) => results.find((r) => !r.ok) || results.at(-1) || { ok: false, message: "레이아웃을 구성할 목차가 없어요." });
}
async function runSubmitAuto(pid, ids, requestScope, retry = null) {
  let p = getProposal(pid);
  if (!p) return { ok: false, message: "제안서를 찾지 못했어요." };
  try {
    if (!savedRequirementSummary(p)) p = await withRequirementSummary(p);
  } catch (error) {
    const latest = getProposal(pid);
    if (!savedRequirementSummary(latest)) return { ok: false, message: requestErrorText(error) };
    p = latest;
  }
  await hydrateAttachmentSources(p);
  const summary = compositionRequirementContext(p, cachedAttachmentSource);
  if (!summary) return { ok: false, message: "고객 요구사항 요약을 완료한 뒤 다시 시도해 주세요." };
  const lp = p.layoutPlan || {};
  const vertical = lp.vertical || p.spacePlan?.vertical?.id || proposalVertical(p) || defaultVertical(p) || "";
  const tpl = tplOf(lp.tpl);
  const selected = p.parts.filter((part) => ids.includes(part.id));
  const solutionParts = retry ? [] : selected.filter((part) => partKey(part) === "sol");
  if (solutionParts.length) {
    update(pid, (draft) => {
      if (draft.layoutPlan?.at !== lp.at) return;
      for (const entry of solutionParts) {
        const part = draft.parts.find((item) => item.id === entry.id);
        if (!part) continue;
        part.agent = { ...part.agent, solutionSets: true };
        syncSolutionPart(draft, part, uid);
      }
      settlePlan(draft);
    });
    p = getProposal(pid);
    if (p?.layoutPlan?.at !== lp.at) return { ok: false, message: "구성이 변경됐어요 · 다시 시도해 주세요." };
    if (selected.length === solutionParts.length) return { ok: true };
  }
  const todo = selected.filter((part) => !solutionParts.includes(part));
  if (!todo.length) return { ok: false, message: "레이아웃을 구성할 목차가 없어요." };
  const cv = todo.find((s) => partKey(s) === "spacecv");
  if (cv) {
    const cross = validCross(lp.cross) || validCross(parseCross(cv.agent?.vertical));
    const built = cross && await crossService.buildCrossPart(pid, cv.agent?.tpl || lp.tpl, cross);
    const latest = getProposal(pid);
    if (!built || latest?.layoutPlan?.at !== lp.at || !latest?.parts.some((part) => part.id === cv.id)) {
      return { ok: false, message: "버티컬별 제안을 조립하지 못했어요 · 잠시 뒤 다시 시도해 주세요." };
    }
    const ex = EXEMPLAR.get(pid) || /* @__PURE__ */ new Map();
    ex.set(cv.id, built.sheets);
    EXEMPLAR.set(pid, ex);
    update(pid, (d) => {
      d.layoutPlan.cvPlacement = built.plan.placement;
    }, { touch: false });
  }
  const exemplarOf = compositionExemplars(p);
  const scenario = todo.some((s) => exemplarOf(s).some((x) => isScenarioSheet(x && x.f)));
  const needsSpaces = scenario || todo.some((s) => isSpacePart(s, exemplarOf(s)));
  const rooms = needsSpaces ? await spacePlanService.ensureComposeSpaces(pid, vertical, p) : null;
  const spatialProposal = rooms?.plan === "made" ? { ...p, spacePlan: rooms.spacePlan } : p;
  const uses = scenario ? spaceUses(spatialProposal, await spacePlanService.loadSpaceData().catch(() => null)) : null;
  const plan = await planForFresh("storyboard");
  if (!plan.job) return { ok: false, message: plan.note };
  const body = await autoJobBody(p, summary, todo, exemplarOf, { vertical, previous: retry && (retry.previous || jobForPart(p, retry.partId)) || lp.jobId, spaces: spatialProposal, uses, retry });
  try {
    const snap = await submitPocJob(body);
    if (retry) {
      let attached = false;
      update(pid, (d) => {
        if (d.layoutPlan?.at !== lp.at || !d.parts.find((s) => s.id === retry.partId)?.layouts.some((x2) => x2.uid === retry.uid && x2.composeFailure)) return;
        const x = planOf(d);
        x.layoutJobs = { ...x.layoutJobs || {}, [retry.uid]: { id: snap.id, partId: retry.partId } };
        agentOf(d).jobs[snap.id] = { purpose: PURPOSE, at: Date.now() };
        attached = true;
      });
      if (!attached) return { ok: false, message: "다시 구성할 레이아웃을 찾지 못했어요." };
      trackJob(snap, { purpose: PURPOSE, owner: { type: "proposal", id: pid }, title: "레이아웃 다시 구성", meta: { layoutUid: retry.uid, partIds: ids, vertical } });
      void flushAccountSync("proposals");
      return { ok: true, id: snap.id };
    }
    update(pid, (d) => {
      const x = planOf(d);
      x.jobId = snap.id;
      x.status = "running";
      x.error = "";
      x.phase = "planning";
      delete x.failureScope;
      x.requestedPartIds = todo.map((s) => s.id);
      x.partJobs = { ...x.partJobs || {} };
      for (const id of Object.keys(x.parts)) if (!Object.hasOwn(x.partJobs, id)) x.partJobs[id] = lp.jobId || snap.id;
      x.jobs = { ...x.jobs || {}, [snap.id]: { partIds: todo.map((s) => s.id), requestScope, status: "running", phase: "planning" } };
      for (const s of todo) {
        x.partJobs[s.id] = snap.id;
        x.parts[s.id] = "queued";
        delete x.notes[s.id];
      }
      agentOf(d).jobs[snap.id] = { purpose: PURPOSE, at: Date.now() };
    });
    trackJob(snap, { purpose: PURPOSE, owner: { type: "proposal", id: pid }, title: "레이아웃 자동 구성" + (tpl ? " · " + tpl.name : ""), meta: { partIds: todo.map((s) => s.id), vertical } });
    void flushAccountSync("proposals");
    return { ok: true, id: snap.id };
  } catch (e) {
    return { ok: false, message: requestErrorText(e) };
  }
}
function markFailed(pid, ids, message, scope = "orchestration", jobId = null) {
  update(pid, (d) => {
    const x = planOf(d);
    for (const id of ids) if ((!jobId || ownsPart(d, jobId, id)) && x.parts[id] !== "done" && x.parts[id] !== "empty") {
      x.parts[id] = "error";
      x.notes[id] = message;
    }
    if (jobId && x.jobs?.[jobId]) x.jobs = { ...x.jobs, [jobId]: { ...x.jobs[jobId], status: "error" } };
    settlePlan(d);
    if (x.status === "error") {
      x.error = message;
      x.failureScope = scope;
    }
    if (scope === "orchestration") x.requestedPartIds = [...ids];
  }, { touch: false });
}

/**
 * 구성을 고름 → Storyboard에 목차를 놓고(지금 있는 목차는 바꿈) 목차별 레이아웃 자동 구성을 시작한다.
 * { ok, started } — 목차는 놓였지만 서버 작업을 시작하지 못하면 started:false 와 message.
 */
export async function applyTemplate(pid, tid, vid) {
  await loadTocContent();
  if (tplOf(tid)?.off) return { ok: false, message: "관리자가 이 구성을 껐어요." };
  const p = getProposal(pid);
  if (!p) return { ok: false, message: '제안서를 찾지 못했어요.' };
  const cross = tplOf(tid)?.cross ? routedCross(p) : null;
  if (tplOf(tid)?.cross && !cross) return { ok: false, message: "이 구성은 여러 업종의 시설을 함께 다루는 제안에만 쓸 수 있어요." };
  vid = cross ? crossKey(cross) : leadVertical(vid);
  const made = templateParts(p, tid, vid);
  if (!made) return { ok: false, message: '이 업종의 구성을 불러오지 못했어요.' };
  await Promise.all(activeJobs(p).map(async (prev) => {
    try {
      await cancelJob(prev.id);
    } catch (e) {
    }
    hideJob(prev.id);
  }));
  const ex = new Map(made.parts.map((x) => [x.id, x.exemplar]));
  EXEMPLAR.set(pid, ex);
  const parts = made.parts.map(({ exemplar, ...part }) => part);
  const T = tplOf(made.s.toc || tid) || tplOf(tid);
  update(pid, (d) => {
    d.parts = parts; d.stage = 'story';
    // 이름을 아직 짓지 않은 제안서는 표지 · 바닥글에 '새 제안서'가 찍히지 않게 고객사 + 구성 이름으로 짓는다(위 이름 칸에서 언제든 바꿀 수 있다)
    if (!String(d.title || '').trim() || d.title === '새 제안서') d.title = [String(d.customer || '').trim(), T ? T.deck + '서' : ''].filter(Boolean).join(' · ') || '새 제안서';
    d.layoutPlan = { v: 1, tpl: tid, vertical: leadVertical(vid), ...(cross ? { cross } : {}), at: Date.now(), jobId: null, status: 'running', error: '', thesis: '', parts: Object.fromEntries(parts.map((s) => [s.id, 'queued'])), notes: {} };
  });
  const r = await submitAuto(pid, parts.map((s) => s.id), "orchestration");
  if (!r.ok) {
    markFailed(pid, parts.map((s) => s.id), r.message);
    return { ok: true, started: false, message: r.message };
  }
  return { ok: true, started: true, id: r.id };
}
const ownsEod = (part) => partKey(part) === "eod" || partKey(part) === "why" && !part.agent.externalEod;
const closingPart = (part) => ownsEod(part) || partKey(part) === SPEC_KEY;
export const hasEod = (p) => p.parts.some(ownsEod);
export const canRefreshDraft = (p) => !!tplOf(p.layoutPlan?.tpl) && p.parts.some((part) => !part.deck && part.layouts.length);
export async function refreshDraftMatching(pid) {
  let p = getProposal(pid);
  if (!p || !canRefreshDraft(p) || layoutBusy(p)) return { ok: false, message: "갱신할 수 있는 초안이 없어요." };
  refreshSubmissions.add(pid);
  try {
    await loadTocContent();
    p = getProposal(pid);
    const old = tplOf(p?.layoutPlan?.tpl);
    if (!old) throw new Error("선택한 레이아웃 구성을 찾지 못했어요.");
    if (!savedRequirementSummary(p)) p = await withRequirementSummary(p);
    await hydrateAttachmentSources(p);
    p = getProposal(pid);
    if (tplOf(p?.layoutPlan?.tpl) !== old) throw new Error("구성이 바뀌었어요. 다시 시도해 주세요.");
    const source = draftRefreshSource(p);
    const summary = compositionRequirementContext(p, cachedAttachmentSource);
    const base = tplOf(old.dss?.base) || old;
    const choice = dssVariant(base, dssLacking(p));
    const cross = chosenCross(p);
    const vertical = p.layoutPlan.vertical || partVertical(p);
    const made = choice && templateParts(p, choice.id, cross ? crossKey(cross) : vertical);
    if (!summary || !made) throw new Error("최신 매칭에 맞는 레이아웃 구성을 준비하지 못했어요.");
    const lookup = new Map(p.parts.filter((part) => part.deck || partKey(part)).map((part) => [part.deck ? "cover" : partKey(part), part]));
    const exemplars = /* @__PURE__ */ new Map();
    const planned = [];
    const retain = [];
    for (const { exemplar, ...part } of made.parts) {
      const key = part.deck ? "cover" : partKey(part);
      const previous = lookup.get(key);
      if (!previous && old.tocs.includes(key) && key !== "eod") continue;
      if (key === "eod" && !previous && lookup.get("why")?.layouts.some((sheet) => sheet.f === "L_VS_END")) continue;
      const entry = previous ? { ...previous, agent: part.agent, layouts: [], ...[SPEC_KEY, "eod"].includes(key) ? { name: part.name } : {} } : { ...part, layouts: [] };
      if (key === "sol") entry.agent = { ...entry.agent, solutionSets: true };
      else if (previous?.layouts.length && ["why", "eod"].includes(key)) retain.push(entry.id);
      exemplars.set(entry.id, exemplar);
      planned.push(entry);
    }
    const byId = new Map(planned.map((part) => [part.id, part]));
    const parts = p.parts.flatMap((part) => {
      const entry = byId.get(part.id);
      if (entry) return [entry];
      if (base.tocs.includes(partKey(part)) && !part.layouts.some(keepEditedSheet)) return [];
      retain.push(part.id);
      return [{ ...part, layouts: [] }];
    });
    const existing = new Set(parts.map((part) => part.id));
    for (let i = planned.length - 1; i >= 0; i--) {
      const part = planned[i];
      if (existing.has(part.id)) continue;
      const next = parts.findIndex((entry) => entry.id === planned[i + 1]?.id);
      parts.splice(part.deck ? 0 : placeAt(parts, part, next < 0 ? null : next), 0, part);
    }
    const todo = parts.filter((part) => !retain.includes(part.id) && !part.agent?.solutionSets);
    const cv = todo.find((part) => partKey(part) === "spacecv");
    const crossDraft = cv && cross ? await crossService.buildCrossPart(pid, choice.id, cross) : null;
    if (cv) {
      if (!crossDraft) throw new Error("버티컬별 제안을 준비하지 못했어요.");
      exemplars.set(cv.id, crossDraft.sheets);
    }
    const layoutPlan = { tpl: choice.id, vertical, ...cross ? { cross } : {} };
    if (!todo.length) throw new Error("갱신할 레이아웃을 찾지 못했어요.");
    const { snap, spacePlan } = await submitStagedComposition({ ...p, parts, layoutPlan }, summary, todo, (part) => exemplars.get(part.id), { prepareSpaces: !cross });
    const draft = { id: snap.id, source, layoutPlan, parts, retain, partIds: todo.map((part) => part.id), ...spacePlan ? { spacePlan } : {}, ...crossDraft ? { cvPlacement: crossDraft.plan.placement } : {} };
    let staged = false;
    update(pid, (current) => {
      if (draftRefreshSource(current) !== source) return;
      current.layoutPlan.dssRefresh = draft;
      staged = true;
    }, { touch: false });
    if (!staged) {
      if (!isTerminal(snap.status)) await cancelJob(snap.id).catch(() => {
      });
      throw new Error("작성 중인 초안이나 매칭이 바뀌었어요. 다시 갱신해 주세요.");
    }
    trackJob(snap, refreshJobOptions(pid));
    void flushAccountSync("proposals");
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error.message || "초안 갱신을 시작하지 못했어요." };
  } finally {
    refreshSubmissions.delete(pid);
  }
}
const refreshJobOptions = (id) => ({ purpose: DSS_REFRESH, owner: { type: "proposal", id }, title: "최신 매칭으로 초안 갱신" });
/** 실패한(또는 비어 있는) 목차만 다시 구성 */
export async function retryParts(pid, ids, { partOnly = false } = {}) {
  await loadTocContent();
  const p = getProposal(pid);
  if (!p) return { ok: false, message: '제안서를 찾지 못했어요.' };
  if (!partOnly && layoutPlanFailed(p)) return retryLayoutPlan(pid);
  const want = (ids && ids.length ? ids : p.parts.filter((s) => !s.deck && !(s.layouts || []).length && s.agent && s.agent.source === 'template').map((s) => s.id));
  const scope = want.length === 1 && missingSpaceProductSheets(p.parts.find((s) => s.id === want[0])) ? "spatial-repair" : "parts";
  const r = await submitAuto(pid, want, scope);
  if (!r.ok) markFailed(pid, r.partIds || want, r.message, "parts");
  return r;
}
export const layoutRetryRunning = (p, uid2) => !!p.layoutPlan?.layoutJobs?.[uid2];
export function retryComposedLayout(pid, partId, uid2) {
  const p = getProposal(pid);
  const layout = p?.parts.find((s) => s.id === partId)?.layouts.find((x) => x.uid === uid2);
  const selection = layout?.composeFailure;
  if (!selection) return Promise.resolve({ ok: false, message: "다시 구성할 레이아웃을 찾지 못했어요." });
  if (layoutRetryRunning(p, uid2)) return Promise.resolve({ ok: true });
  if (layoutSubmissions.has(uid2)) return layoutSubmissions.get(uid2);
  const promise = loadTocContent().then(() => runSubmitAuto(pid, [partId], "layout", { partId, uid: uid2, selection, previous: layout.composeRetryFrom })).catch((error) => ({ ok: false, message: requestErrorText(error) })).finally(() => layoutSubmissions.delete(uid2));
  layoutSubmissions.set(uid2, promise);
  return promise;
}
export const pendingComposeImages = pendingComposeImageSlots;
const imageRepairs = /* @__PURE__ */ new Map();
export function retryComposedImages(pid, partId, uid2) {
  const address = JSON.stringify([pid, partId, uid2]);
  const running = imageRepairs.get(address);
  if (running) return running;
  const p = getProposal(pid), part = p?.parts.find((row) => row.id === partId), layout = part?.layouts.find((row) => row.uid === uid2);
  if (!layout || layout.composeFailure) return Promise.resolve({ ok: false, message: "다시 생성할 이미지를 찾지 못했어요." });
  const keys = pendingComposeImages(layout);
  const promise = (async () => {
    const expectedText = JSON.stringify(layout.ov?.t || {});
    const sameLayout = (x) => x && x.f === layout.f && !x.composeFailure && x.adaptation?.key === layout.adaptation?.key && JSON.stringify(x.ov?.t || {}) === expectedText;
    let applied = 0;
    let failure;
    for (const key of keys) {
      const latest = getProposal(pid);
      const section = latest?.parts.find((row) => row.id === partId);
      const sheet = section?.layouts.find((row) => row.uid === uid2);
      if (!sameLayout(sheet)) break;
      if (!pendingComposeImages(sheet).includes(key)) continue;
      let result;
      try {
        result = await regenerateLayoutImage(latest, section, sheet, key);
      } catch (error) {
        failure ??= error;
        continue;
      }
      const image = result?.images?.[key];
      if (!image?.src || image.hidden) continue;
      update(pid, (draft) => {
        const current = draft.parts.find((row) => row.id === partId)?.layouts.find((row) => row.uid === uid2);
        if (!sameLayout(current) || !pendingComposeImages(current).includes(key)) return;
        current.ov.img[key] = image;
        delete current.ev?.["i" + key];
        const composition = current.composition ??= current.agent || {};
        (composition.img ??= {})[key] = result.metadata?.[key] || { why: "image_repaired" };
        applied += 1;
        if (pendingComposeImages(current).length || !current.composeRetry) return;
        delete current.composeRetry;
        delete current.composeRetryFrom;
        if (current.quality?.status !== "review" && !current.composition?.missingEvidence && current.adaptation?.missing?.every((text) => text === "레이아웃 채움이 완료되지 않았어요.")) {
          current.status = "done";
          Object.assign(current.adaptation, { phase: "ready", missing: [], needsReview: false });
          if (draft.layoutPlan) settlePlan(draft);
        }
      });
    }
    if (!applied) return { ok: false, message: failure ? requestErrorText(failure) : "이미지를 만들지 못했어요. 다시 시도해 주세요." };
    await flushAccountSync("proposals");
    return { ok: true };
  })().catch((error) => ({ ok: false, message: requestErrorText(error) })).finally(() => imageRepairs.delete(address));
  imageRepairs.set(address, promise);
  return promise;
}
export async function recoverEmptySpatialPart(p) {
  if (p.layoutPlan?.status === "running" || p.spacePlan?.birdseye?.products !== 0 || !spacePlanService.needsComposeSpacePlan(p)) return;
  const part = p.parts.find((s) => missingSpaceProductSheets(s) && (p.layoutPlan?.parts?.[s.id] === "done" || p.layoutPlan?.parts?.[s.id] === "error" && p.layoutPlan.notes?.[s.id] === aiErrorText("context_changed")));
  if (part) await retryParts(p.id, [part.id], { partOnly: true });
}
export async function retryLayoutPlan(pid) {
  await loadTocContent();
  const p = getProposal(pid);
  if (!p) return { ok: false, message: "제안서를 찾지 못했어요." };
  const lp = p.layoutPlan || {};
  const recorded = lp.requestedPartIds?.length ? lp.requestedPartIds : getJobRecord(lp.jobId)?.meta?.partIds;
  const wanted = new Set(recorded?.length ? recorded : Object.keys(lp.parts || {}));
  const ids = p.parts.filter((s) => wanted.has(s.id) && (recorded?.length || !["done", "empty"].includes(lp.parts?.[s.id]))).map((s) => s.id);
  const r = await submitAuto(pid, ids, "orchestration");
  if (!r.ok) markFailed(pid, ids, r.message);
  return r;
}

// ---------------------------------------------------------------- 목차 추가 · 지우기 · 옮기기 (구성을 고른 뒤 Storyboard 에서)
// 목차는 관리자 「전체 파트」 목록의 파트만 넣는다(사용자 지시 2026-11-16) — 넣으면 그 파트를 담은 구성의 이 업종 장을 견본으로 그 파트만 자동 구성한다.
// 제품 스펙은 늘 맨 끝(관리자 규칙) — 다른 파트는 제품 스펙 앞으로 넣고 옮긴다.
/** 그 파트를 담은 구성 — 이 제안서의 구성에 있으면 그 구성, 없으면 켜 둔 관리자 구성 → 끈 구성 순서 */
export function templateFor(p, key) {
  if (key === "spacecv" && !chosenCross(p)) return null;
  const cur = p.layoutPlan && tplOf(p.layoutPlan.tpl);
  const list = [...TOC_TEMPLATES.filter((t) => !t.off), ...TOC_TEMPLATES.filter((t) => t.off)];
  const hit = cur && cur.tocs.includes(key) ? cur : list.find((t) => t.tocs.includes(key));
  if (!hit) return key === "eod" ? templateFor(p, "why") : null;
  // 서비스 제안은 갈래(케어 · 구독)가 지금 고른 DSS 를 따른다(2026-11-17) — 그 구성의 관리자 구성에서 지금 DSS 로 다시 고른 변형
  if (key === 'svc') { const base = hit.dss ? tplOf(hit.dss.base) : hit; const v = base && dssVariant(base, dssLacking(p)); if (v && v.tocs.includes('svc')) return v.id; }
  return hit.id;
}
/** 목차 추가 · 파트 장 보기에 쓸 업종 — 구성을 고를 때 쓴 업종 → 생성할 때 고른 업종 → 기본값 */
export function partVertical(p) {
  const cross = chosenCross(p);
  if (cross) return crossKey(cross); // 크로스 버티컬 — 조합 키(크로스 버티컬 구성이 아닌 구성은 대표 버티컬의 덱으로 조립된다)
  const v = p.layoutPlan && p.layoutPlan.vertical;
  return v && tocVerticals().some((x) => x.id === v) ? v : chosenVertical(p);
}
/** 파트 하나의 장(간지 포함) — 이 제안서 업종의 덱에서 그 파트의 장 [{ f, ov, role }] (콘텐츠가 먼저 로드돼 있어야 한다) */
export function partSheets(p, key) {
  if (key === "sol") return solutionSheets(p, p.parts.find((part) => partKey(part) === key), partVertical(p));
  const tid = templateFor(p, key);
 const vid = partVertical(p);
  const s = tid && vid ? ensureTocScenario(tid, vid) : null;
  const T = s && tplOf(s.toc || tid);
  if (!s || !T) return [];
  const chapter = key === "eod" && !T.tocs.includes("eod") ? "why" : key;
  const out = [];
 let k = 0;
 let ti = -1;
  const rotation = sectionCoverRotation(p.id);
  for (const g of s.flow) {
    if (!g.deck) ti += 1;
    const mine = !g.deck && T.tocs[ti] === chapter;
    for (const x of g.slides) {
      if (mine && (key !== "eod" || x.f === "L_VS_END")) {
        out.push({ f: x.f, ov: rotateSectionCover(ovOf(s.id, k, x.f), rotation), role: key === "eod" ? TOCS.eod.name : x.role || "" });
      }
      k += 1;
    }
  }
  return key === "why" && p.parts.some((part) => partKey(part) === "eod") ? out.filter((sheet) => sheet.f !== "L_VS_END") : out;
}
/** 이 목차를 끌어서 옮길 수 있는가 — 제품 스펙은 맨 끝에 고정 */
export const canMovePart = (part) => !closingPart(part);
/** at(d.parts 의 자리)에 key 파트를 넣을 자리 — 제품 스펙은 맨 끝, 다른 파트는 제품 스펙 앞까지 */
function placeAt(parts, part, at) {
  const key = partKey(part);
  if (key === SPEC_KEY) return parts.length;
  const end = parts.findIndex(closingPart);
  if (ownsEod(part)) {
    const appendix = parts.findIndex((entry) => partKey(entry) === SPEC_KEY);
    return appendix >= 0 ? appendix : parts.length;
  }
  const index = at == null ? parts.length : Math.max(0, Math.min(at, parts.length));
  return end >= 0 ? Math.min(index, end) : index;
}
/**
 * 목차 추가 — 관리자 파트(key) 하나를 at(p.parts 의 자리 · 없으면 끝)에 놓고 그 목차만 레이아웃을 자동 구성한다.
 * { ok, id, started } | { ok:false, message } — 목차는 놓였지만 서버 작업을 시작하지 못하면 started:false 와 message.
 */
export async function addCatalogPart(pid, key, at = null) {
  await loadTocContent();
  const p = getProposal(pid);
  if (!p) return { ok: false, message: '제안서를 찾지 못했어요.' };
  if (!TOCS[key]) return { ok: false, message: '목차를 찾지 못했어요.' };
  if (layoutBusy(p)) return { ok: false, message: '레이아웃을 구성하는 중이에요 · 끝난 뒤에 목차를 추가할 수 있어요.' };
  if (p.parts.some((s) => partKey(s) === key)) return { ok: false, message: '이미 있는 목차예요.' };
  if (key === "eod" && hasEod(p)) return { ok: false, message: "이미 EOD 레이아웃이 있어요." };
  const tid = templateFor(p, key);
 const vid = partVertical(p);
  const made = tid && vid ? templateParts(p, tid, vid) : null;
  const hit = made && templateChapter(made.parts, key);
  if (!hit) return { ok: false, message: '이 목차의 레이아웃을 불러오지 못했어요.' };
  const { exemplar, ...part } = hit;
  if (key === "eod") {
    Object.assign(part, { name: partLabel(key), type: TOCS.eod.type, goal: TOCS.eod.goal });
    part.agent = { ...part.agent, toc: "eod" };
  }
  if (key === "why" && hasEod(p)) part.agent = { ...part.agent, externalEod: true };
  const ex = EXEMPLAR.get(pid) || new Map();
  ex.set(part.id, key === "eod" ? exemplar.filter((sheet) => sheet.f === "L_VS_END") : part.agent.externalEod ? exemplar.filter((sheet) => sheet.f !== "L_VS_END") : exemplar);
 EXEMPLAR.set(pid, ex);
  update(pid, (d) => {
    d.parts.splice(placeAt(d.parts, part, at), 0, part);
    d.stage = "story";
    const x = planOf(d);
    x.parts[part.id] = "queued";
    delete x.notes[part.id];
    if (!x.vertical) x.vertical = leadVertical(vid);
    if (key === "spacecv") x.cross = parseCross(vid);
  });
  const r = await submitAuto(pid, [part.id], "parts");
  if (!r.ok) {
    markFailed(pid, [part.id], r.message, "parts");
    return { ok: true, id: part.id, started: false, message: r.message };
  }
  return { ok: true, id: part.id, started: true };
}
/** 목차 지우기 — 목차와 그 장을 Storyboard 에서 뺀다(자동 구성 상태도 함께) */
export function removePart(pid, partId) {
  update(pid, (d) => {
    d.parts = d.parts.filter((s) => s.id !== partId);
    if (d.layoutPlan && typeof d.layoutPlan === "object") {
      const x = planOf(d);
      delete x.parts[partId];
      delete x.notes[partId];
      for (const [uid2, job] of Object.entries(x.layoutJobs || {})) if (job.partId === partId) delete x.layoutJobs[uid2];
    }
  });
  const ex = EXEMPLAR.get(pid);
 if (ex) ex.delete(partId);
}
/** 목차 옮기기 — partId 목차를 beforeId 목차 앞으로(없으면 맨 끝). 제품 스펙은 맨 끝에 남고, 다른 목차는 제품 스펙 뒤로 가지 않는다 */
export function movePart(pid, partId, beforeId = null) {
  update(pid, (d) => {
    const i = d.parts.findIndex((s) => s.id === partId);
    if (i < 0) return;
    if (!canMovePart(d.parts[i])) return;
    const [part] = d.parts.splice(i, 1);
    const j = beforeId ? d.parts.findIndex((s) => s.id === beforeId) : -1;
    d.parts.splice(placeAt(d.parts, part, j < 0 ? null : j), 0, part);
  });
}
/** 목차 하나의 구성 상태 — 'queued' | 'running' | 'done' | 'empty'(넣을 장이 없어 비워 둠) | 'error' | null(자동 구성 대상 아님) */
export function partStatus(p, partId) {
  const st = p.layoutPlan && p.layoutPlan.parts && p.layoutPlan.parts[partId];
  if (!st) return null;
  const current = getJobRecord(jobForPart(p, partId));
  const pending = pendingSubmissions(p.id).some((s) => s.ids.includes(partId));
  const applying = current?.status === "done" && (!current.outcome || current.outcome === "handling");
  const layouts = p.parts.find((s) => s.id === partId)?.layouts || [];
  const completed = completedComposePartStatus(layouts);
  if ((st === "queued" || st === "running") && !pending && !applying && !(current && !isTerminal(current.status))) {
    if (current && current.status !== "done") return "error";
    return layouts.length ? completed : p.layoutPlan.status === "running" && p.layoutPlan.jobId == null ? st : "error";
  }
  return st === "done" || st === "review" ? completed : st;
}
export const partNote = (p, partId) => (p.layoutPlan && p.layoutPlan.notes && p.layoutPlan.notes[partId]) || '';
export const partLayoutProgress = (p, id, jobId = jobForPart(p, id)) => getJobRecord(jobId)?.composeProgress?.layoutSlots?.[id];
export function partComposeText(p, id, status) {
  const job = jobForPart(p, id);
  const progress = getJobRecord(job)?.composeProgress;
  return composePartText(progress, id, status, progress?.phase || p.layoutPlan?.jobs?.[job]?.phase);
}
export function layoutComposeText(p) {
  const plan = p.layoutPlan;
  const latest = getJobRecord(plan?.jobId);
  const active = latest && !isTerminal(latest.status) ? latest : activeJobs(p).at(-1);
  if (!active && submissions.has(p.id)) return composePhaseText();
  const job = active || latest;
  return composePhaseText(job?.composeProgress?.phase || plan?.jobs?.[job?.id || plan.jobId]?.phase || plan?.phase);
}
/** 자동 구성이 돌고 있다 */
export const layoutBusy = (p) => submissions.has(p.id) || refreshSubmissions.has(p.id) || !!p.layoutPlan?.dssRefresh || activeJobs(p).length > 0 || !!(p.layoutPlan && p.layoutPlan.status === "running" && p.layoutPlan.jobId == null);
/**
 * 자동 구성이 모두 끝났다 — 구성의 목차가 전부 채워졌거나(done) 일부러 비워 둠(empty). Storyboard는 이때 레이아웃 구성 버블을 치운다.
 * 실패한 목차가 하나라도 남아 있으면 false — 버블에서 다시 구성하거나 다른 구성으로 바꿀 수 있어야 한다.
 */
export function layoutComposed(p) {
  const lp = p.layoutPlan;
  if (!lp || !lp.tpl || !lp.parts || layoutBusy(p)) return false;
  const parts = storyParts(p).filter((s) => lp.parts[s.id]);
  return parts.length > 0 && parts.every((s) => ["done", "empty", "partial", "review"].includes(partStatus(p, s.id)));
}
/** 덱 계획(orchestrator)을 세우는 중 — 어느 목차도 아직 시작 전 */
export const planning = (p) => layoutBusy(p) && !Object.values((p.layoutPlan && p.layoutPlan.parts) || {}).some((s) => s === 'running' || s === 'done' || s === 'empty');
export async function stopLayoutAuto(pid) {
  const p = getProposal(pid);
  await Promise.all(activeJobs(p).map(async (r) => {
    try {
      await cancelJob(r.id);
    } catch (e) {
      toast(requestErrorText(e), "warn");
    }
  }));
}

// ---------------------------------------------------------------- 서버 작업 결과
function toItems(pid, partId, layouts) {
  return composedItems(getProposal(pid), layouts, (EXEMPLAR.get(pid) || /* @__PURE__ */ new Map()).get(partId));
}
export function composedItems(p, layouts, exemplar = []) {
  const ex = exemplar.slice();
  return (layouts || []).filter((x) => x && L[x.f]).map((x) => {
    if (x.status === "error" && x.layout_retry) {
      return { uid: uid("l"), f: x.f, status: "error", ov: x.ov || {}, composeFailure: x.layout_retry };
    }
    const base = spatialProposalOverrides(p, x, P) || {};
    const ov = { ...base, t: { ...base.t || {} }, img: { ...base.img || {} } };
    if (isNativeSpatial(x.f)) {
      delete ov.img[0];
      for (let n = 0; n < Math.max(6, ov.spatialRows?.length || 0); n++) {
        const { nameTb, descTb } = spatialRowSlots(n);
        delete ov.t[nameTb];
        delete ov.t[descTb];
      }
    }
    const i = ex.findIndex((e) => e.f === x.f);
    if (i >= 0) {
      const [e] = ex.splice(i, 1);
      if (!ov.bg && e.ov && e.ov.bg) ov.bg = e.ov.bg;
    }
    const research = researchRecord(x.research);
    let ev = null;
    try {
      ev = x.ev ? evidenceFromSlots(x.f, x.ev, research && research.why ? "시장조사 · " + research.why : "시장조사 근거") : null;
    } catch (e) {
      console.error(e);
    }
    if (x.source_bindings?.length) {
      ev ||= {};
      for (const binding of x.source_bindings) {
        const keys = (binding.slots || []).map((slot) => "t" + slot);
        if (binding.image != null) keys.push("i" + binding.image);
        for (const key of keys) {
          const record = ev[key] ??= { by: "rule", at: Date.now(), src: [] };
          record.src.push({ ...binding.source, by: "rule" });
        }
      }
    }
    const quality = x.quality ? structuredClone(x.quality) : null;
    const extra = { ...ev && Object.keys(ev).length ? { ev } : {}, ...research ? { research } : {}, ...quality ? { quality } : {}, ...x.agent ? { composition: structuredClone(x.agent) } : {}, ...Array.isArray(x.final?.remaining) ? { final: { remaining: structuredClone(x.final.remaining) } } : {} };
    const check = [...research && research.ok ? research.notes.filter((n) => /확인해 주세요|직접 써 주세요/.test(n)).map((n) => "시장 자료: " + n) : [], ...quality?.issues || []];
    if (x.agent?.missingEvidence?.layout === x.f) {
      check.push(...new Set(Object.values(x.agent.missingEvidence.slots || {}).map((slot) => slot?.reason).filter(Boolean)));
    }
    if (quality?.status === "review" && !check.length) check.push("최종 내용 검토가 필요해요.");
    if (check.length || x.status !== "done") return { uid: uid("l"), f: x.f, status: "partial", ov, ...extra, adaptation: { origin: "compose", phase: "review", missing: check.length ? check : ["레이아웃 채움이 완료되지 않았어요."], checkedAt: Date.now() } };
    return { uid: uid("l"), f: x.f, status: x.status === "done" ? "done" : "partial", ov, ...extra, ...x.status === "done" ? { adaptation: { origin: "compose", phase: "ready", checkedAt: Date.now() } } : {} };
  });
}
/** 목차 하나의 결과를 넣는다 — 그 작업이 지금 계획의 작업일 때만, 한 번만. 사람이 먼저 채운 목차는 건드리지 않는다. */
function applyPart(pid, jobId, partId, layouts, notes) {
  const p = getProposal(pid), lp = p?.layoutPlan, part = p?.parts.find(s => s.id === partId);
  if (!part || !ownsPart(p, jobId, partId) || ["done", "empty"].includes(lp.parts?.[partId])) return 0;
  const items = toItems(pid, partId, layouts);
  const emptyByDesign = Array.isArray(layouts) && !layouts.length; // 서버가 일부러 비운 목차(예: 연결한 사례가 없고 업종에 맞는 사례도 없음)
  let filled = 0;
  update(pid, (d) => {
    const lp2 = d.layoutPlan;
    if (!lp2 || !ownsPart(d, jobId, partId)) return;
    const part2 = d.parts.find((s) => s.id === partId);
    const x = planOf(d);
    if (!part2 || x.parts[partId] === "done" || x.parts[partId] === "empty") return;
    if (emptyByDesign && !(part2.layouts || []).length) {
      x.parts[partId] = "empty";
      x.notes[partId] = String(Array.isArray(notes) && notes[0] || "연결한 항목으로 채울 장이 없어 비워 두었어요.").slice(0, 200);
      return;
    }
    if (!items.some((item) => !item.composeFailure)) {
      x.parts[partId] = "error";
      x.notes[partId] = "이 목차에 넣을 레이아웃을 만들지 못했어요.";
      return;
    }
    if (x.jobs?.[jobId]?.requestScope === "spatial-repair" && missingSpaceProductSheets(part2)) {
      const products = items.filter(isSpaceProductSheet);
      if (!products.length) {
        x.parts[partId] = "error";
        x.notes[partId] = "공간별 제품 레이아웃을 만들지 못했어요.";
        return;
      }
      const after = new Set(items.slice(items.findLastIndex(isSpaceProductSheet) + 1).map(spaceLayoutRole));
      const next = part2.layouts.findIndex((item) => after.has(spaceLayoutRole(item)));
      const at = next < 0 ? part2.layouts.length : next;
      part2.layouts.splice(at, 0, ...products);
      filled = products.length;
    } else {
      if (!part2.deck && (part2.layouts || []).length) {
        x.parts[partId] = "done";
        return;
      }
      part2.layouts = items;
      filled = items.length;
    }
    x.parts[partId] = "done";
    delete x.notes[partId];
  });
  if (filled && typeof spacePlanService.mapBirdseyeLayouts === 'function') { try { spacePlanService.mapBirdseyeLayouts(pid); } catch (e) { console.error(e); } }
  return filled;
}
export const trimLayouts = (list) => (list || []).filter((x) => x && x.f).map((x) => ({ f: x.f, status: x.status, ov: { ...x.ov || {}, t: x.ov && x.ov.t || {}, img: x.ov && x.ov.img || {} }, ...x.ev ? { ev: x.ev } : {}, ...x.research ? { research: x.research } : {}, ...x.quality ? { quality: x.quality } : {}, ...x.agent ? { agent: x.agent } : {}, ...x.source_bindings ? { source_bindings: x.source_bindings } : {}, ...Array.isArray(x.final?.remaining) ? { final: { remaining: x.final.remaining } } : {}, ...x.layout_retry ? { layout_retry: x.layout_retry } : {} }));
async function finishDraftRefresh(rec, failed) {
  await accountSyncReady();
  const pid = rec.owner?.id;
  const p = getProposal(pid);
  const draft = p?.layoutPlan?.dssRefresh;
  if (draft?.id !== rec.id) return "superseded";
  const result = rec.result;
  const output = new Map(result?.parts?.map((part) => [part.id, part.layouts]));
  const invalid = failed || modelFailed(rec.llm) || result?.failed?.length || draft.parts.some((part) => {
    if (!draft.partIds.includes(part.id)) return false;
    const layouts = output.get(part.id);
    return !layouts || part.deck && !layouts.length || layouts.some((sheet) => !L[sheet.f] || sheet.status === "error");
  });
  let outcome = "superseded";
  update(pid, (current) => {
    if (current.layoutPlan?.dssRefresh?.id !== rec.id) return;
    delete current.layoutPlan.dssRefresh;
    if (draftRefreshSource(current) !== draft.source) return;
    if (invalid) {
      outcome = "failed";
      return;
    }
    const previous = new Map(current.parts.map((part) => [part.id, part]));
    if (draft.spacePlan) current.spacePlan = draft.spacePlan;
    current.parts = draft.parts.map((part) => {
      const prior = previous.get(part.id);
      if (draft.retain.includes(part.id) && prior) return prior;
      if (part.agent?.solutionSets) return { ...part, layouts: prior?.layouts || [] };
      const layouts = composedItems(current, output.get(part.id));
      return { ...part, layouts: mergeRefreshedSheets(prior?.layouts || [], layouts, (sheet) => isFixedContentLayout(sheet, part)) };
    });
    for (const part of current.parts.filter((part2) => part2.agent?.solutionSets)) syncSolutionPart(current, part, uid);
    current.layoutPlan = { ...draft.layoutPlan, v: 1, at: Date.now(), jobId: null, notes: {}, ...draft.cvPlacement ? { cvPlacement: draft.cvPlacement } : {}, ...result.plan?.contract_version ? { grounding: result.plan } : {}, parts: Object.fromEntries(current.parts.map((part) => [part.id, part.layouts.length ? "done" : "empty"])) };
    settlePlan(current);
    outcome = "applied";
  });
  await flushAccountSync("proposals");
  if (outcome === "applied") {
    EXEMPLAR.delete(pid);
    void spacePlanService.mapBirdseyeLayouts(pid).catch(console.error);
    toast("최신 매칭을 초안에 반영했어요.");
  } else if (outcome === "failed") toast("초안을 갱신하지 못했어요. 다시 시도해 주세요.", "warn");
  else toast("초안이나 매칭이 바뀌었어요. 다시 갱신해 주세요.", "warn");
  return outcome;
}
registerJobHandler(DSS_REFRESH, { trim: (result) => ({ parts: (result?.app_parts || []).map((part) => ({ id: part.id, layouts: trimLayouts(part.layouts) })), failed: result?.failed || [], plan: result?.plan || null }), onDone: (rec) => finishDraftRefresh(rec, false), onFail: (rec) => finishDraftRefresh(rec, true) });
async function finishLayoutRetry(rec) {
  const pid = rec.owner?.id, uid2 = rec.meta.layoutUid, partId = rec.meta.partIds[0];
  const p = getProposal(pid);
  if (!p) return "orphan";
  if (p.layoutPlan?.layoutJobs?.[uid2]?.id !== rec.id) return "superseded";
  const layouts = rec.result?.parts?.find((part) => part.id === partId)?.layouts;
  const items = rec.status === "done" && !modelFailed(rec.llm) && layouts?.length === 1 ? toItems(pid, partId, layouts) : [];
  const item = items.find((x) => !x.composeFailure);
  let applied = false;
  update(pid, (d) => {
    const x = planOf(d);
    if (x.layoutJobs?.[uid2]?.id !== rec.id) return;
    delete x.layoutJobs[uid2];
    const part = d.parts.find((s) => s.id === partId);
    const index = part?.layouts.findIndex((sheet) => sheet.uid === uid2 && sheet.composeFailure) ?? -1;
    const current = index >= 0 ? part.layouts[index] : null;
    if (item && current) {
      part.layouts[index] = { ...item, uid: uid2 };
      applied = true;
      settlePlan(d);
    }
    const a = agentOf(d);
    a.jobs[rec.id] = { ...a.jobs[rec.id], status: rec.status, applied, final: true };
  });
  if (!applied && rec.status !== "cancelled") {
    toast("레이아웃을 다시 구성하지 못했어요.", "warn");
  }
  await flushAccountSync("proposals");
  return applied ? "applied" : rec.status === "cancelled" ? "cancelled" : "failed";
}
registerJobHandler(PURPOSE, { trim: (res) => ({ parts: (res && res.app_parts || []).map((s) => ({ id: s.id || "", deck: !!s.deck, layouts: trimLayouts(s.layouts), notes: (s.notes || []).map(String).slice(0, 3) })), failed: (res && res.failed || []).map(String), thesis: String(res && res.thesis || "").slice(0, 300), validation: res?.validation || null, plan: res?.plan || null }), onEvent(rec, e) {
  if (rec.meta?.layoutUid) return;
  const pid = rec.owner && rec.owner.id;
  const p = getProposal(pid);
  if (!ownsJob(p, rec.id)) return;
  if (e.type === "plan" && e.plan) {
    const byId = new Map((e.plan.parts || []).map((x) => [x.id, x]));
    update(pid, (d) => {
      const x = planOf(d);
      const repair = x.jobs?.[rec.id]?.requestScope === "spatial-repair";
      if (x.jobs?.[rec.id]) x.jobs = { ...x.jobs, [rec.id]: { ...x.jobs[rec.id], phase: "layout_preparation" } };
      if (x.phase !== "layouts") x.phase = "layout_preparation";
      if (repair) return;
      x.thesis = String(e.plan.thesis || "").slice(0, 300);
      if (e.plan.contract_version) x.grounding = structuredClone(e.plan);
      for (const s of d.parts) {
        const pl = byId.get(s.id);
        if (ownsPart(d, rec.id, s.id) && pl && pl.message && !s.deck) s.goal = String(pl.message).slice(0, 200);
      }
    }, { touch: false });
    if (Array.isArray(e.plan.spaces) && e.plan.spaces.length && !p.layoutPlan.cross && typeof spacePlanService.adoptComposeSpaces === "function") {
      void spacePlanService.adoptComposeSpaces(pid, e.plan.spaces, rec.meta?.vertical || p.layoutPlan.vertical);
    }
  } else if (e.type === "part" && e.id) {
    if (!ownsPart(p, rec.id, e.id)) return;
    update(pid, (d) => {
      const x = planOf(d);
      x.phase = "layouts";
      if (x.jobs?.[rec.id]) x.jobs = { ...x.jobs, [rec.id]: { ...x.jobs[rec.id], phase: "layouts" } };
    }, { touch: false });
    if (e.status === "started") update(pid, (d) => {
      const x = planOf(d);
      if (x.parts[e.id] === "queued") x.parts[e.id] = "running";
    }, { touch: false });
    else if (e.status === "done") applyPart(pid, rec.id, e.id, e.layouts, e.notes);
    else if (e.status === "error") update(pid, (d) => {
      const x = planOf(d);
      if (x.parts[e.id] !== "done") {
        x.parts[e.id] = "error";
        x.notes[e.id] = String(e.message || "이 목차를 구성하지 못했어요.").slice(0, 200);
      }
    }, { touch: false });
  }
}, async onDone(rec) {
  await accountSyncReady();
  if (rec.meta?.layoutUid) return finishLayoutRetry(rec);
  const pid = rec.owner && rec.owner.id;
  const p = getProposal(pid);
  if (!p) return "orphan";
  const ids = (rec.meta && rec.meta.partIds || []).filter((id) => ownsPart(p, rec.id, id));
  if (!ownsJob(p, rec.id)) return "superseded";
  if (modelFailed(rec.llm)) {
    markFailed(pid, ids, MODEL_FAILED_TEXT, failureScope(p, rec), rec.id);
    toast("레이아웃 구성 — " + MODEL_FAILED_TEXT, "warn");
    return { outcome: "failed", note: MODEL_FAILED_TEXT };
  }
  const t = rec.result || {};
  if (t.plan?.spaces?.length && !p.layoutPlan.cross) await spacePlanService.adoptComposeSpaces(pid, t.plan.spaces, rec.meta?.vertical || p.layoutPlan.vertical);
  for (const s of t.parts || []) if (s.id) applyPart(pid, rec.id, s.id, s.layouts, s.notes);
  let nDone = 0, nFail = 0, nLay = 0, coverApplied = false;
  update(pid, (d) => {
    const x = planOf(d);
    for (const id of ids) {
      const part = d.parts.find((s) => s.id === id);
      if (x.parts[id] !== "done" && x.parts[id] !== "empty") {
        x.parts[id] = "error";
        if (!x.notes[id]) x.notes[id] = "이 목차를 구성하지 못했어요.";
      }
      if (part?.deck) {
        coverApplied ||= x.parts[id] === "done" && (part.layouts || []).some((sheet) => !sheet.composeFailure);
        continue;
      }
      if (part && x.parts[id] === "done") {
        nDone += 1;
        nLay += (part.layouts || []).filter((sheet) => !sheet.composeFailure).length;
      } else if (part && x.parts[id] !== "empty") {
        nFail += 1;
      }
    }
    x.jobs = { ...x.jobs || {}, [rec.id]: { ...x.jobs?.[rec.id] || {}, status: "done", validation: t.validation || null } };
    const repair = x.jobs[rec.id].requestScope === "spatial-repair";
    if (!repair && t.plan?.contract_version) x.grounding = structuredClone(t.plan);
    x.phase = "layouts";
    settlePlan(d);
    if (!repair && t.thesis) x.thesis = t.thesis;
    const a = agentOf(d);
    a.jobs[rec.id] = { ...a.jobs[rec.id] || { purpose: PURPOSE }, status: "done", applied: true, appliedAt: Date.now(), final: true, parts: nDone, layouts: nLay };
  });
  await flushAccountSync("proposals");
  const applied = nDone > 0 || coverApplied;
  if (!applied) toast("레이아웃을 구성하지 못했어요 · 목차에서 다시 시도할 수 있어요", "warn");
  else if (nDone && nFail) toast(`목차 ${nDone}개 · 레이아웃 ${nLay}장을 구성했어요 · ${nFail}개는 다시 시도할 수 있어요`, "warn");
  return { outcome: applied ? "applied" : "failed", note: `${nDone} parts · ${nLay} layouts` + (nFail ? ` · ${nFail} failed` : "") };
}, async onFail(rec) {
  if (rec.meta?.layoutUid) {
    await accountSyncReady();
    return finishLayoutRetry(rec);
  }
  const pid = rec.owner && rec.owner.id;
  const p = getProposal(pid);
  if (!p) return "orphan";
  update(pid, (d) => {
    const a = agentOf(d);
    a.jobs[rec.id] = { ...a.jobs[rec.id] || { purpose: PURPOSE }, status: rec.status, final: true };
  }, { touch: false });
  if (!ownsJob(p, rec.id)) return "superseded";
  const cancelled = rec.status === "cancelled";
  const why = cancelled ? "구성을 멈췄어요." : rec.error && rec.error.message || "서버 작업이 실패했어요.";
  const scope = failureScope(p, rec);
  markFailed(pid, rec.meta && rec.meta.partIds || [], why, scope, rec.id);
  toast(cancelled ? "레이아웃 구성을 멈췄어요 · 끝난 목차는 그대로 있어요" : "레이아웃 구성이 실패했어요 · " + why + (scope === "orchestration" ? "" : " 목차에서 다시 시도할 수 있어요"), cancelled ? void 0 : "warn");
  return cancelled ? "cancelled" : { outcome: "failed", note: why };
} });

// ---------------------------------------------------------------- 서버 작업 다시 찾기
// 자동 구성은 서버에서 돈다 — 화면을 떠나도, 새로 고쳐도 서버 작업은 계속된다. 이 브라우저가 그 작업을 따라가는 목록(localStorage)을
// 잃으면(저장 한도 · 다른 브라우저 · 지운 저장소) 제안서 기록(서버)의 작업 id로 다시 따라가 끝난 결과를 받는다 — 같은 구성을 다시 돌리지 않는다.
// 서버가 그 작업을 모르면(서버 재시작 전 작업) 실패로 바뀌어 '다시 구성'을 고를 수 있다.
export function followLayoutJob(p) {
  const lp = p && p.layoutPlan;
  if (!lp || p._share && !p._share.isOwner) return false;
  const tpl = tplOf(lp.tpl);
  let adopted = false;
  const refreshId = lp.dssRefresh?.id;
  if (refreshId && !refreshSubmissions.has(p.id)) {
    const previous = getJobRecord(refreshId);
    adopted = adoptJob(refreshId, refreshJobOptions(p.id)) !== previous;
  }
  for (const [uid2, { id, partId }] of Object.entries(lp.layoutJobs || {})) {
    if (!id || layoutSubmissions.has(uid2)) continue;
    const previous = getJobRecord(id);
    const current = adoptJob(id, { purpose: PURPOSE, owner: { type: "proposal", id: p.id }, title: "레이아웃 다시 구성", meta: { layoutUid: uid2, partIds: [partId], vertical: lp.vertical } }, { replayDone: true });
    adopted ||= current !== previous;
  }
  for (const id of lp.status === "running" ? jobIds(p) : []) {
    const partIds = Object.entries(lp.parts || {}).filter(([partId, st]) => jobForPart(p, partId) === id && (st === "queued" || st === "running") && !pendingSubmissions(p.id).some((s) => s.ids.includes(partId))).map(([k]) => k);
    if (!partIds.length) continue;
    const previous = getJobRecord(id);
    const current = adoptJob(id, { purpose: PURPOSE, owner: { type: "proposal", id: p.id }, title: "레이아웃 자동 구성" + (tpl ? " · " + tpl.name : ""), meta: { partIds } }, { replayDone: true });
    adopted ||= current !== previous;
  }
  return adopted;
}
onProposalChange((p) => { try { followLayoutJob(p); } catch (e) { console.error(e); } });
void accountSyncReady().then(() => { for (const p of allProposals()) { try { followLayoutJob(p); } catch (e) { console.error(e); } } });
