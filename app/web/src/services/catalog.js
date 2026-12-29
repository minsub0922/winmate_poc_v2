import { sanitizeLayoutMarkup } from "../domain/slides/edited-layout.js";
import { projectSlideSchema, readSlideDocument } from "../schema/slideSchema.js";
import { getBootstrap } from '../api/bootstrap.js';
const { catalog: CATALOG, images: IMAGES, products: PDB, subscriptions: SUBS_DB } = getBootstrap();
import { RETIRED_R4 } from '../domain/templates/retired.js';
import { RETIRED_EXTRA } from '../domain/templates/retired_extra.js';
import { REMOVED_LAYOUTS } from '../domain/templates/removed_layouts.js';
import LAYOUT_CLEANUP from '../domain/templates/layout_cleanup_manifest.json' with { type: 'json' };
import { COVERS } from '../domain/templates/covers.js';
import { PHOTO_META } from "../domain/templates/photo_layout_meta.js";
import { STD_META } from "../domain/templates/std_layout_meta.js";
import { VSTD_META } from "../domain/templates/vertical_std_layout_meta.js";
import VP_HISTORY from "../domain/templates/vp_history.json" with { type: "json" };
import { isLegacyVpDetail } from "../domain/templates/vp_people.js";
import { TOC_META } from "../domain/templates/toc_layout_meta.js";
import { SUBS_META } from "../domain/templates/subs_layout_meta.js";
import { SPATIAL_META, SPATIAL_HTML } from '../domain/templates/spatial-layouts.js';
import { SOLUTION_META, SOLUTION_HTML } from '../domain/templates/solution_layouts.js';
import { isSolutionScenario } from "../domain/templates/removed_solution_scenarios.js";
import { ACCOUNT_META, ACCOUNT_HTML } from '../domain/templates/account_layouts.js';
import PROPOSAL_PHOTOS from '../domain/templates/proposal_photo_assets.json' with {type:'json'};
import ACCOUNT_PHOTOS from '../domain/templates/account_photo_assets.json' with {type:'json'};
import { repairLayoutHtml, repairLayoutUnmarked } from '../domain/templates/layout_repairs.js';
import { markSamsungLogos, restoreSamsungText } from "../domain/templates/layout_logos.js";
import { slotModes, markSlotModes } from '../domain/templates/layout_slot_modes.js';
import VARIANT_DATA from '../domain/templates/layout_variants.json' with {type:'json'};
import { fillHoles } from '../domain/templates/layout_variants.js';
import { markChart } from '../domain/slides/charts.js';
import { applyProposalFont } from "../domain/slides/proposal-fonts.js";
import { PART_NAMES } from "../domain/templates/part_labels.js";
import PART_MEMBERSHIP from "../domain/templates/part_membership.json" with { type: "json" };
import { offSet } from '../api/resource-switches.js';
import { configureLayoutLibrary, layoutLibrary, onLayoutLibrary, layoutLibraryEntry, layoutDeleted, registerLibraryGroups, applyLibraryHtml } from "../domain/templates/layout_library.js";
configureLayoutLibrary(getBootstrap().layout_library);

// 사진 중심 버전이 내용을 빠짐없이 담아, 라이브러리에서 뺀 텍스트 레이아웃 (텍스트 f → 대체한 사진 중심 f).
// 고르기 · 검색 · 추천 · 개수에서는 빠지고, 이미 만든 제안서 · 샘플 버티컬 시나리오 · 히스토리 예시에 들어 있는 장은 그대로 그립니다.
// 검색 · 추천 점수는 계속 매겨, 이 장과 잘 맞는 내용이면 대체한 사진 버전이 그 점수를 물려받습니다 (search.js).
// 아예 삭제한 레이아웃(removed_layouts.js) — 대체 장이 없다. 그 장을 사진 버전으로 삼던 예전 글 레이아웃도 함께 삭제된 것으로 본다.
const REMOVED_SET = new Set(REMOVED_LAYOUTS);
const RETIRED_ALL = { ...RETIRED_R4, ...RETIRED_EXTRA }; // retired_extra.js — 4차 생성분 밖에서 더한 것
for (const [f, to] of Object.entries(RETIRED_ALL)) if (REMOVED_SET.has(to)) REMOVED_SET.add(f);
export const REMOVED_LAYOUT_SET = REMOVED_SET;
export const RETIRED = Object.fromEntries(Object.entries(RETIRED_ALL).filter(([f]) => !REMOVED_SET.has(f)));
// Detailed proposal verticals include specialties with no corresponding broad catalog industry.
const industryCodes = new Set(CATALOG.industries.map(industry => industry.code));
const solutionLayouts = SOLUTION_META.map(layout => {
  if (!layout.inds) return layout;
  const inds = layout.inds.filter(code => industryCodes.has(code));
  return {...layout, inds, ind: inds[0] || null};
});
export const ALL_LAYOUTS = [...CATALOG.layouts, ...PHOTO_META, ...STD_META, ...VSTD_META, ...SPATIAL_META, ...solutionLayouts, ...ACCOUNT_META, ...TOC_META, ...SUBS_META];
for (const layout of ALL_LAYOUTS) {
  if (layout.f === "L_C01") Object.assign(layout, { name: "표지 A · 대표 이미지", pf: 800 / 1280 });
  if (layout.f === "L_C02") layout.name = "표지 B · 와이드 이미지";
}
for (const layout of ALL_LAYOUTS) if (layout.f === "L_VS_BIRD_S3") {
  layout.name = "공간 조감도 · 공간 범례";
  layout.when = "표준 제안서 조감도 · DSS 공간 수에 맞춘 범례 · 좌우/중앙 배치";
}
for (const l of ALL_LAYOUTS) if (RETIRED[l.f]) l.retired = RETIRED[l.f];
for (const l of ALL_LAYOUTS) if (REMOVED_SET.has(l.f) || isSolutionScenario(l.f)) {
  l.removed = true;
  l.retired = "removed";
}
// Library cleanup is not the old proposal migration: saved sheets keep their
// original ids, HTML and overrides, and are never dropped from a stored deck.
for (const l of ALL_LAYOUTS) if (LAYOUT_CLEANUP.removed[l.f] && !LAYOUT_CLEANUP.protected[l.f]) {
  l.removed = true; l.retired = LAYOUT_CLEANUP.removed[l.f].replacement || 'removed';
  if (LAYOUT_CLEANUP.removed[l.f].replacement) l.mergedInto = LAYOUT_CLEANUP.removed[l.f].replacement;
}
// 칸 구분 요약 — 'fixed' 전부 고정 · 'data' 고정 + 데이터 교체만 · 'mostly' AI 칸 적음 · 'ai' AI 작성 위주 (layout_slot_modes.js)
for (const l of ALL_LAYOUTS) { const m = slotModes(l.f); if (m) l.fx = m.lock; }
// 같은 레이아웃 · 다른 내용 (layout_variants.json · app/scripts/layout_variants.mjs) — 구조가 같고 내용만 다른 장은 대표 장 하나만 라이브러리에 둔다.
// 나머지 장은 그 레이아웃의 내용 후보(주로 업종판): 고르기 · 검색 · 개수에서 빠지고(l.variantOf), 대표 장의 틀에 자기 내용을 끼워 그린다.
// 이미 만든 제안서 · 시나리오에 들어 있는 후보 장 id는 그대로 쓰인다. 대표 장: l.variants(후보 목록) · l.inds(후보 업종) · 묶음 이름.
export const VARIANTS = VARIANT_DATA.groups;
export const CANON_OF = {}; // 후보 장 f → 대표 장 f (대표 장 자신도)
for (const [c, g] of Object.entries(VARIANTS)) for (const [f] of g.members) CANON_OF[f] = c;
{
  const byF = Object.fromEntries(ALL_LAYOUTS.map((l) => [l.f, l]));
  for (const [c, g] of Object.entries(VARIANTS)) {
    for (const [f, key, label] of g.members) {
      const l = byF[f];
      if (!l) continue;
      l.vkey = key;
      l.vlabel = label;
      if (f !== c) l.variantOf = c;
    }
    const lc = byF[c];
    if (!lc) continue;
    lc.variants = g.members.map(([f, key, label]) => ({ f, key, label }));
    if (g.name) {
      lc.ownName = lc.name;
      lc.name = g.name;
    }
    if (g.when) {
      lc.ownWhen = lc.when;
      lc.when = g.when;
    }
  }
}
export const LAYOUTS = ALL_LAYOUTS.filter((l) => !l.retired && !l.variantOf);
export const L = Object.fromEntries(ALL_LAYOUTS.map((l) => [l.f, l]));
const MERGED_LAYOUTS = ALL_LAYOUTS.filter((l) => l.mergedInto && L[l.mergedInto]);
/** the library layout a sheet belongs to — itself, or the representative of its content candidates */
export const libraryOf = (f) => LAYOUT_CLEANUP.removed[f]?.replacement || CANON_OF[f] || f;
/** a layout's candidate for an industry (or the given sheet when there is none) — what goes into a deck for that industry */
export function variantFor(f, ind) {
  const g = VARIANTS[CANON_OF[f]];
  if (!g || !ind) return f;
  const m = g.members.find(([id, k]) => k === ind && !L[id]?.removed && !layoutDeleted(id));
  return m ? m[0] : f;
}
/** industries a layout serves — its own, or every candidate's of a merged layout */
export const indsOf = (l) => (l && (l.inds || (l.ind ? [l.ind] : []))) || [];
// 업종별 기본 표지(covers.js L_IND_*)도 장으로 그릴 수 있게 — 목록 · 검색에는 넣지 않고 L에만 (예전 히스토리에 들어 있을 수 있음)
for (const f of Object.keys(COVERS)) if (!L[f]) L[f] = { f, code: f.slice(2), name: '표지 · 업종 기본', when: '업종 사진 위에 제안서 제목 · 고객사 · 날짜', g: '', p: 'cover', p2: null, ind: f.slice(6) && f.slice(6) !== '_' ? f.slice(6) : null, sol: null, c: 'CM', req: [], ik: [], ih: [], phs: [], prods: [], sols: [] };
registerLibraryGroups(CANON_OF);
for (const l of Object.values(L)) if (l.p === "cover" && /^표지/.test(l.name || "")) l.cover = true;
let customPartMembership = {};
let customPartLabels = {};
export const layoutPartLabels = (f) => [...new Set((L[f]?.parts || []).map((key) => PART_NAMES[key] || customPartLabels[key]).filter(Boolean))];
export function applyLayoutPartPresets(presets) {
  customPartMembership = {};
  customPartLabels = {};
  for (const [key, part] of Object.entries(presets?.parts || {})) {
    customPartLabels[key] = part.name;
    const sheets = new Set((part.sheets || []).map((sheet) => typeof sheet === "string" ? sheet : sheet.f).filter(Boolean));
    for (let n = 1; n <= 6; n++) sheets.add(`L_VS_DIV_R${n}`);
    for (const f of sheets) (customPartMembership[f] ||= []).push([key, part.type]);
  }
  refreshLibrary();
}
/** 이 장을 쓰는 파트(meta.parts) — 관리자 전체 파트의 흐름에 든 장(part_membership.json)과 관리자가 더한 파트 */
function assignLayoutParts(meta) {
  const cv = LAYOUT_CLEANUP.protected[meta.f]?.includes("part:spacecv");
  const staticKeys = [...PART_MEMBERSHIP[meta.f] || [], ...cv ? ["spacecv"] : [], ...meta.f.startsWith("L_SSET_") ? ["sol"] : []];
  const custom = customPartMembership[meta.f] || [];
  const keys = [...staticKeys, ...custom.map(([key]) => key)];
  if (keys.length) meta.parts = keys;
  else delete meta.parts;
  // 목차 유형(p)은 레이아웃 자료의 것을 그대로 쓴다 — 유형이 없는 장만 관리자 파트의 유형을 따른다
  if (!meta.p && custom.length) meta.p = custom[0][1];
}
const LIBRARY_BASE = Object.fromEntries(Object.entries(L).map(([f, m]) => [f, { ...m }]));
function refreshLibrary() {
  const imports = layoutLibrary().imports || {};
  for (let i = ALL_LAYOUTS.length - 1; i >= 0; i--) {
    const meta = ALL_LAYOUTS[i];
    if (meta.imported && !Object.hasOwn(imports, meta.f)) {
      ALL_LAYOUTS.splice(i, 1);
      delete L[meta.f];
      delete LIBRARY_BASE[meta.f];
    }
  }
  for (const [f, entry] of Object.entries(imports)) {
    const base = { ...entry.meta, cover: entry.meta.p === "cover" };
    if (!Object.hasOwn(L, f)) {
      L[f] = { ...base };
      ALL_LAYOUTS.push(L[f]);
    }
    LIBRARY_BASE[f] = base;
  }
  for (const [f, base] of Object.entries(LIBRARY_BASE)) {
    const m = L[f], item = layoutLibraryEntry(f);
    if (!m) continue;
    for (const key of ["name", "when", "g", "p", "p2", "retired", "removed", "txt", "fx", "inds"]) {
      if (Object.hasOwn(base, key)) m[key] = base[key];
      else delete m[key];
    }
    const { p: _legacyPart, ...edits } = item.meta || {};
    Object.assign(m, edits);
    assignLayoutParts(m);
    if (layoutDeleted(f)) {
      m.removed = true;
      m.retired = "removed";
    }
    if (item.t) m.txt = [base.txt || "", ...Object.values(item.t)].join(" ");
    const modes = slotModes(f);
    if (modes) m.fx = modes.lock;
  }
  for (const [f, group] of Object.entries(VARIANTS)) {
    const m = L[f], variants = LIBRARY_BASE[f]?.variants;
    if (!m || !variants) continue;
    m.variants = variants.filter((v) => L[v.f] && !L[v.f].removed);
    if (group.by === "ind") m.inds = m.variants.map((v) => v.key).filter((key) => key !== "_");
  }
  for (const l of MERGED_LAYOUTS) if (!layoutDeleted(l.f)) {
    const representative = L[l.mergedInto];
    representative.inds = [.../* @__PURE__ */ new Set([...indsOf(representative), ...indsOf(l)])];
  }
  LAYOUTS.splice(0, LAYOUTS.length, ...ALL_LAYOUTS.filter(m => !m.retired && !m.variantOf));
}
applyLayoutPartPresets(getBootstrap().layout_presets);
onLayoutLibrary(() => { REPAIRED.clear(); UNMARKED.clear(); refreshLibrary(); });

/** 표지 sheets (표지 A–E · 업종 기본 표지 — not 목차 · 간지). They open the deck and live only in the PPT 레이아웃 panel. */
export const isCoverSheet = (f) => !!L[f]?.cover || L[f]?.my && L[f].p === "cover" && /^표지/.test(L[f].name || "");
/** The deck's page order — 표지 sheets first, then every other sheet in part order: [{ x: layout, s: part }].
 *  The PPT 레이아웃 panel, page numbers, the detail's 이전 / 다음 and PPTX export all follow it. */
export function deckOrder(p) {
  const cov = [], rest = [];
  for (const s of p.parts) for (const x of s.layouts) if (L[x.f]) (isCoverSheet(x.f) ? cov : rest).push({ x, s });
  return cov.concat(rest);
}
/** A part that holds only 표지 sheets is not a Storyboard bubble (safety net — normalizeCovers moves them to the deck part). */
export const isCoverOnlyPart = (s) => !!s && (s.layouts || []).length > 0 && s.layouts.every((x) => isCoverSheet(x.f));
/** the parts drawn as Storyboard bubbles — never the deck part (s.deck) that holds the 표지 */
export const storyParts = (p) => p.parts.filter((s) => !s.deck && !isCoverOnlyPart(s));
/** 표지 lives only in the PPT 레이아웃 panel — in data, every 표지 sheet sits in one hidden part { deck: true, name: '표지' }
 *  kept first in p.parts (so the detail editor · viewer · PPTX keep working on it as on any part), and no other part holds one.
 *  Runs after every change (store.js update) and, with migrate, on load for saved history: then a part that is itself a 표지
 *  part (type 'cover', or a name with 표지 — e.g. a history case's ‘표지’) goes as a whole, its 목차 · 간지 into the deck part too.
 *  A part left empty because its only sheets were 표지 is removed; the deck part is removed when it holds nothing. */
export function normalizeCovers(d, migrate = false) {
  if (!d || !Array.isArray(d.parts) || !d.parts.length) return false;
  const decks = d.parts.filter((s) => s.deck);
  let changed = decks.length > 1 || (decks.length === 1 && (d.parts[0] !== decks[0] || !(decks[0].layouts || []).length));
  const sheets = decks.flatMap((s) => s.layouts || []);
  const rest = [];
  for (const s of d.parts) {
    if (s.deck) continue;
    const lay = s.layouts || [];
    if (migrate && (s.type === 'cover' || /표지/.test(s.name || ''))) { sheets.push(...lay); changed = true; continue; }
    const cov = lay.filter((x) => isCoverSheet(x.f));
    if (cov.length) {
      sheets.push(...cov); s.layouts = lay.filter((x) => !isCoverSheet(x.f)); changed = true;
      if (!s.layouts.length) continue; // it held only 표지
    }
    rest.push(s);
  }
  if (!changed) return false;
  if (sheets.length) {
    const deck = decks[0] || { id: 'deck' + Math.random().toString(36).slice(2, 9), type: 'cover', name: '표지', items: ['표지'], form: 'list', text: '', layouts: [] };
    Object.assign(deck, { deck: true, done: true, name: '표지' });
    deck.layouts = [...sheets.filter((x) => isCoverSheet(x.f)), ...sheets.filter((x) => !isCoverSheet(x.f))];
    d.parts = [deck, ...rest];
  } else d.parts = rest;
  return true;
}
// 표지 · 목차 · 간지는 원본 장표에 이미 사진 버전이 있어, 텍스트 버전과 같은 맥락으로 잇습니다 (사진 f → 텍스트 f)
const CATALOG_TWINS = { L_C02: ['L_C03'], L_C08: ['L_C03'], L_C10: ['L_C04'], L_C11: ['L_C05'], L_C06: ['L_C05'] };
for (const l of CATALOG.layouts) if (CATALOG_TWINS[l.f] && !l.pv) l.pv = CATALOG_TWINS[l.f];
// 같은 맥락: 텍스트 레이아웃 f → 사진 중심 버전들, 사진 중심 f → 텍스트 버전들
export const PHOTO_OF = {};
for (const m of LAYOUTS) for (const f of m.pv || []) (PHOTO_OF[f] = PHOTO_OF[f] || []).push(m.f);
for (const f of Object.keys(RETIRED)) { const a = PHOTO_OF[f] || []; PHOTO_OF[f] = [RETIRED[f], ...a.filter((x) => x !== RETIRED[f])]; } // 대체한 사진 버전을 맨 앞에
export function twinsOf(l) {
  if (!l) return { photo: [], text: [] };
  return { photo: (PHOTO_OF[l.f] || []).map((f) => L[f]).filter(Boolean), text: (l.pv || []).map((f) => L[f]).filter((x) => x && !x.retired) };
}
export const isPhotoFirst = (l) => !!l && (l.c === 'PH' || (l.pf || 0) >= 0.3);
export const INDUSTRIES = CATALOG.industries;
export const IND = Object.fromEntries(INDUSTRIES.map((i) => [i.code, i]));
// 제품 = 큐레이션 40개(catalog.json — 레이아웃 · 시나리오 · 예시가 쓰는 id) + 제품 DB(products_db.json — samsung.com/business 전 제품 카드 · e-카탈로그 전용 제품).
// 큐레이션 항목 중 사이트 카드와 모델코드가 같은 것은 그 카드의 옵션 · 상세 · 사진을 함께 쓰고(카드는 목록에 따로 넣지 않음),
// 모든 제품에 탐색기 분류(fam 제품군 · sc 사이트 분류)가 붙는다. cur = 큐레이션 항목.
for (const p of CATALOG.products) Object.assign(p, PDB.curated[p.id] || {}, { cur: true });
export const PRODUCTS = [...CATALOG.products, ...PDB.products];
const P0 = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
// 판매 종료 제품(p.deprecated — DSS DB 업데이트가 공식 소스 재검토로 확정)은 기존 제안서 · 샘플 시나리오를 그리려고 P · PRODUCTS에 남기고,
// 새로 고르는 목록(탐색기 · @태그 · 추천 · 교체)은 ACTIVE_PRODUCTS만 쓴다. 내보내기 확인은 domain/products/deprecation.js.
// 같은 제품의 사이트 행이 생겨 대체된 카탈로그 행(p.supersededBy)도 id 는 유지하되 새 선택 목록에서는 뺀다(판매 종료 아님).
// 관리자가 끈 제품(api/resource-switches.js)도 판매 종료처럼 새 선택 목록에서만 뺀다.
// DSS 종류 — 제품 DB 행마다 dssKind(proddb/build/dss/classify.py: 수집한 뒤 LLM 이 판정 — device 제품 · solution · service · subscription).
// samsung.com/business 제품 목록에 섞인 솔루션 · 서비스 · 구독은 제품으로 고르지 않는다: 새로 고르는 제품 목록(ACTIVE_PRODUCTS)은 제품만이고,
// 나머지는 솔루션 카탈로그 모양(ROW_SOLUTIONS)으로 솔루션 · 서비스 폴더 · @태그 · 매칭 추출에 들어간다. 앱 솔루션의 판매 단위인 행(dssSame,
// 예: MagicINFO™ → magicinfo)은 따로 보이지 않고 그 솔루션으로 잇는다. 행은 P · PRODUCTS 에 남아 지난 제안서를 그린다.
export const dssKindOf = (p) => (p && p.dssKind) || 'device';
export const ACTIVE_PRODUCTS = PRODUCTS.filter((p) => !p.deprecated && !p.supersededBy && !offSet('product').has(p.id) && dssKindOf(p) === 'device');
// 지운 제품의 흔적 — 판매 종료로 확인된 뒤 관리자가 삭제를 확정한 제품(proddb/build/dss/deletions.py → products_db.json removed).
// 행은 P · PRODUCTS 에 없다. 저장된 제안서가 그 id 를 아직 갖고 있으면 대체 제품으로 잇고(domain/products/removed.js),
// 장의 글 · 사진에 남아 있으면 내보낼 때 확인받는다(domain/products/deprecation.js). { id, name, model, models, photos, replacedBy, at, reason }
export const REMOVED_PRODUCTS = PDB.removed || [];
export const REMOVED = Object.fromEntries(REMOVED_PRODUCTS.map((t) => [t.id, t]));
export const PRODUCT_DB = { generated: PDB.generated, source: PDB.source, counts: PDB.counts, famOrder: PDB.famOrder, catOrder: PDB.catOrder };
// 관리자가 끈 솔루션 · 사례는 목록 · 검색 · 추천에서 빠지고, S · C(id 로 찾기)에는 남아 저장된 제안서를 그린다.
const DSS_LABEL_OF = { solution: '솔루션', service: '서비스', subscription: '구독' };
const rowSolution = (p) => ({ id: p.id, name: p.name, cat: p.dssKind === 'solution' ? p.sc || '솔루션' : '서비스', kw: p.kw || [], desc: '', with: [], ind: p.ind || [],
  row: true, dssKind: p.dssKind, dssLabel: DSS_LABEL_OF[p.dssKind], fam: p.fam, sc: p.sc, url: p.url, deprecated: p.deprecated });
/** 제품 DB 행 중 제품이 아닌 것(솔루션 · 서비스 · 구독) — 솔루션 카탈로그 모양. 서비스 · 구독은 cat '서비스'(서비스 폴더) */
export const ROW_SOLUTIONS_ALL = PRODUCTS.filter((p) => dssKindOf(p) !== 'device').map(rowSolution);
export const ROW_SOLUTIONS = ROW_SOLUTIONS_ALL.filter((s) => !s.deprecated && !P0[s.id].supersededBy && !P0[s.id].dssSame && !offSet("product").has(s.id));
export const SOLUTIONS = [...CATALOG.solutions, ...ROW_SOLUTIONS].filter((s) => !offSet('solution').has(s.id));
// 구독(subscription) — DSS 의 네 번째 종류(제품 · 솔루션 · 서비스와 따로). app/data/subscriptions.json(B2B 삼성 AI 구독 레지스트리)을 /api/bootstrap 이 함께 보낸다.
// 항목 유형: program · care · care-option · package · promotion · payment. basis 'inferred'(추론 결제안)는 '협의안'으로만, status 'expired'(끝난 혜택)는 새로 고르는 곳에서 뺀다.
export const SUBSCRIPTION_DB = SUBS_DB || { items: [], categories: [], verticals: {}, types: {} };
export const SUBSCRIPTIONS_ALL = SUBSCRIPTION_DB.items || [];
export const SUBSCRIPTIONS = SUBSCRIPTIONS_ALL.filter((x) => x.status !== 'expired');
export const SUB = Object.fromEntries(SUBSCRIPTIONS_ALL.map((x) => [x.id, x]));
/** 업종(버티컬 id) → 구독 구성 { pkg, match: direct | similar | derived | fallback, cats, space } */
export const subscriptionFor = (vid) => (SUBSCRIPTION_DB.verticals || {})[vid] || null;
export const CASES = CATALOG.cases.filter((c) => !offSet('case').has(String(c.id)));
export const IND_KW = CATALOG.indKw;
export const P = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const S = Object.fromEntries([...CATALOG.solutions, ...ROW_SOLUTIONS_ALL].map((s) => [s.id, s]));
export const canonicalSolutionId = (id) => S[P[id]?.dssSame]?.id || id;
export const serviceSourceRows = {};
for (const row of PRODUCTS) {
  if (row.dssKind === "service" && S[row.dssSame]?.cat === "서비스") {
    (serviceSourceRows[row.dssSame] ||= []).push(row);
  }
}
export const C = Object.fromEntries(CATALOG.cases.map((c) => [String(c.id), c]));

export const CANVAS = { MI: { name: "PPT · 01 MI (업종별)", url: "https://claude.ai/artifact/XnbECsMCvmCsHTsJtfeQUV" }, VP: { name: "PPT · 02 Value Props", url: "https://claude.ai/artifact/V6bPV1WJhKFyJeHEYjmnhv" }, SS: { name: "PPT · 03 공간별 가치 제공 시나리오", url: "https://claude.ai/artifact/7DyZ4i11yq9sjnBP2ztEtr" }, SP: { name: "PPT · 04 공간별 제품 소개", url: "https://claude.ai/artifact/9mD73MY9hcPFPAavohfA7B" }, CM: { name: "PPT · 공통 · 솔루션 전용 · 이미지 중심", url: "https://claude.ai/artifact/GFCVoigDttt2414bvFWDvv" }, EX: { name: "PPT · 05 보강 레이아웃", url: "https://claude.ai/artifact/MbhEa2JB7ELDFLbRceHHQ4" }, PH: { name: "PPT · 06 사진 중심 (WinMate에서 추가)", url: "" }, ST: { name: "PPT · 표준 제안서 · 호텔 AI 스테이", url: "https://claude.ai/artifact/KGqEnieEMcvGwVsoArQ1sy" }, ST_SOL: { name: "PPT · 표준 제안서 · 공유오피스 Lite (명세 복원 · WinMate에서 추가)", url: "" }, ST_VS: { name: "PPT · 표준 제안서 · 업종 공통 (44개 업종 · WinMate에서 추가)", url: "" }, TC: { name: "PPT · 목차 템플릿 시트 (WinMate에서 추가)", url: "" }, SU: { name: "PPT · B2B 삼성 AI 구독 시트 (WinMate에서 추가 · samsung.com 원문 기반)", url: "" }, MY: { name: "My 템플릿 (이 브라우저에 저장)", url: "" } };

// Image DB (catalog images published with the app)
const KINDNAME = { cut: '제품 컷', case: '설치 사례', life: '공식 연출', ui: '솔루션 화면', gen: '생성 이미지' };
export const IMAGE_DB = Object.entries(IMAGES.pids).filter(([pid]) => !offSet("image").has("app/" + pid)).map(([pid, v]) => ({ pid, src: v.file, group: v.src, groupName: KINDNAME[v.src] || v.src, model: v.model, desc: v.desc, w: v.w, h: v.h, kind: v.kind, source: v.page || v.orig, imageType: v.image_type || v.imageType })).concat([...PROPOSAL_PHOTOS, ...ACCOUNT_PHOTOS].map((v) => ({ pid: v.pid, src: v.src, group: "case", groupName: KINDNAME.case, model: v.model, desc: v.desc, w: v.w, h: v.h, source: v.page })));

export function refInfo(ref) {
  const [type, id] = String(ref).split(':');
  if (type === 'product') { const p = P[id]; return p && { type, id, label: p.name, sub: p.model + ' · ' + p.cat, short: p.model }; }
  if (type === 'solution') { const s = S[id]; return s && { type, id, label: s.name, sub: s.cat, short: s.name }; }
  if (type === 'case') { const c = C[id]; return c && { type, id, label: c.cust, sub: (c.sub || c.title).slice(0, 48), short: c.cust }; }
  if (type === 'subscription') { const x = SUB[id]; return x && { type, id, label: x.name, sub: [(SUBSCRIPTION_DB.types || {})[x.type] || '구독', x.basis === 'inferred' ? '협의안' : ''].filter(Boolean).join(' · '), short: x.short || x.name }; }
  return null;
}
export const TYPE_LABEL = { product: '제품', solution: '솔루션', case: '유관사례', subscription: '구독' };
let HTML = null, layoutLoading, covers;
function coverHtml() {
  return covers ||= { ...JSON.parse(globalThis.document?.getElementById("wm-covers")?.textContent || "{}"), ...COVERS };
}
async function readLayoutArchive(signal) {
  const el = document.getElementById("wm-layouts");
  const b64 = el ? el.textContent.trim() : await fetch(new URL("../../../data/layouts.b64", import.meta.url), { signal }).then((response) => {
    if (!response.ok) throw new Error("레이아웃 파일을 읽지 못했어요.");
    return response.text();
  });
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  if (typeof DecompressionStream === "undefined") throw new Error("이 브라우저는 압축 해제를 지원하지 않아요");
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).json();
}
export function loadLayoutHtml(signal) {
  return layoutLoading ||= Promise.all([readLayoutArchive(signal), import("../domain/templates/photo_layouts.js"), import("../domain/templates/std_layouts.js"), import("../domain/templates/layout_variant_pieces.json"), import("../domain/templates/vertical_std_layouts.js"), import("../domain/templates/toc_layouts.js"), import("../domain/templates/subs_layouts.js")]).then(([archive, { PHOTO_HTML }, { STD_HTML }, { default: variants }, { VSTD_HTML }, { TOC_HTML }, { SUBS_HTML }]) => {
    if (signal?.aborted) throw signal.reason;
    PIECES = variants.pieces;
    REPAIRED.clear();
    HTML = Object.assign(archive, COVERS, PHOTO_HTML, STD_HTML, VSTD_HTML, SPATIAL_HTML, SOLUTION_HTML, ACCOUNT_HTML, TOC_HTML, SUBS_HTML);
    return HTML;
  }).catch((error) => {
    layoutLoading = null;
    throw error;
  });
}
let PIECES = null;
// 기본 레이아웃 HTML은 처음 그릴 때 한 번 고친다(layout_repairs.js — 칸 크기 · 글자 역할 · 바닥글 · 각주 정리) — 앱 시작 때 950장을 한꺼번에 고치지 않게
const REPAIRED = new Map(), UNMARKED = new Map();
function layoutBrandMarkup(f, html) {
  const brandText = isCoverSheet(f) || LIBRARY_BASE[f]?.p === "closing" || L[f]?.p === "closing";
  if (!html) return html;
  if (!brandText) {
    const body = html.replace(/^(\s*<[^>]*?)\sdata-brand-wordmark=""/, "$1");
    return markSamsungLogos(restoreSamsungText(body), { brandText: false });
  }
  const marked = markSamsungLogos(html);
  return /^\s*<[^>]* data-brand-wordmark=/.test(marked) ? marked : marked.replace(/^(\s*<[^\s>]+)/, '$1 data-brand-wordmark=""');
}
function productSpecMarkup(f, html) {
  return /^L_TOC_PSPEC(?:_R\d+)?$/.test(f) && html ? html.replace(/^<div\b/, '<div data-product-spec=""') : html;
}
function repaired(f) {
  const source = HTML || coverHtml();
  let h = REPAIRED.get(f);
  if (h == null) {
    const c = CANON_OF[f];
    if (c && c !== f && PIECES && PIECES[f] && source[c]) {
      let u = UNMARKED.get(c);
      if (u == null) {
        u = repairLayoutUnmarked(c, source[c]);
        UNMARKED.set(c, u);
      }
      h = markSlotModes(f, fillHoles(u, PIECES[f]));
    } else h = repairLayoutHtml(f, source[f]);
    h = applyLibraryHtml(f, h);
    h = applyProposalFont(productSpecMarkup(f, layoutBrandMarkup(f, markChart(f, h))));
    REPAIRED.set(f, h);
  }
  return h;
}
// My 템플릿 (my/store.js) — the person's own layouts, kept in this browser: they join L (so a proposal, the detail popup,
// PPTX export … draw them like any layout) but not ALL_LAYOUTS / LAYOUTS (the library lists them under My only).
const EXTRA_HTML = {};
const EXTRA_SCHEMAS = /* @__PURE__ */ new Map();
export function registerLayout(meta, html) {
  EXTRA_SCHEMAS.delete(meta.f);
  if (!meta.my) assignLayoutParts(meta);
 L[meta.f] = meta;
  EXTRA_HTML[meta.f] = layoutBrandMarkup(meta.f, html);
}
export function unregisterLayout(f) {
  EXTRA_SCHEMAS.delete(f);
 if (EXTRA_HTML[f] != null) { delete EXTRA_HTML[f]; delete L[f]; }
}
const sanitizedEdits = /* @__PURE__ */ new WeakMap();
export function layoutHtml(f, ov) {
  const edit = ov?.editedLayout;
  if (typeof edit?.html === "string") {
    if (!sanitizedEdits.has(edit)) sanitizedEdits.set(edit, sanitizeLayoutMarkup(edit.html));
    const html = sanitizedEdits.get(edit);
    if (html) return html;
  }
  if (isLegacyVpDetail(f, ov)) {
    const key = "history:" + f;
    if (!REPAIRED.has(key)) {
      const html = repairLayoutUnmarked(f, VP_HISTORY[f]);
      REPAIRED.set(key, applyProposalFont(layoutBrandMarkup(f, html)));
    }
    return REPAIRED.get(key);
  }
  const imported = layoutLibrary().imports?.[f];
  if (imported) {
    if (!REPAIRED.has(f)) REPAIRED.set(f, productSpecMarkup(f, layoutBrandMarkup(f, applyLibraryHtml(f, imported.html))));
    return REPAIRED.get(f);
  }
  const source = HTML || coverHtml();
  return (source[f] || source[CANON_OF[f]]) && repaired(f) || applyProposalFont(EXTRA_HTML[f] || "");
}
export function layoutTemplate(f) {
  const html = EXTRA_HTML[f];
  if (!html?.includes('data-slide-schema="1"')) return null;
  if (!EXTRA_SCHEMAS.has(f)) EXTRA_SCHEMAS.set(f, readSlideDocument(html));
  return EXTRA_SCHEMAS.get(f);
}
export function renderLayout(f, template = layoutTemplate(f), ov) {
  if (ov?.editedLayout?.html) return layoutHtml(f, ov);
  return template ? productSpecMarkup(f, layoutBrandMarkup(f, projectSlideSchema(template))) : layoutHtml(f, ov);
}
// 고치기 전 원본 장 — 검사용(채운 값의 칸 번호가 원본 장의 칸인지: 바닥글 · 각주 · 작은 캡션 칸은 그릴 때 빠져도 값은 남아 있다)
export function layoutSourceHtml(f) {
  return (HTML || coverHtml())[f] || EXTRA_HTML[f] || "";
}
