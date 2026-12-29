// 샘플 버티컬 시나리오 활용(대화형) — 샘플의 목차 · 장 · 사진은 그대로 쓰되, 결과는 이 제안서의 것이어야 한다:
// 샘플 고객에게만 맞는 것(이름 · 표지의 제목 · 덱 이름 · 규모와 수량 · 일정)은 한 장도 남기지 않는다(사용자 지시 2026-11-26).
// (템플릿 라이브러리의 「활용하기」는 샘플을 그대로 복사한다 — 여기서는 이 제안서의 요구사항 · 고객사 · 제품을 지킨 채 샘플의 목차와 장을 들인다.)
//   1) 제품   샘플의 제품은 다 쓴다. 사용자의 제품과 품목이 겹치는 샘플 제품만 사용자의 제품으로 바꾼다(domain/proposals/sample-merge.js) —
//             그 제품의 이름 · 모델 코드 · 사양 줄 · 제품 컷도 장에서 함께 바꾼다(모델 없음). 솔루션 · 사례는 샘플 것에 사용자가 연결한 것을 더한다.
//   2) 이름   샘플 고객의 이름(회사 · 브랜드 · 현장 — scenario_names.json)을 모든 장에서 이 제안서의 고객 이름으로 바꾼다(조사도 맞춘다 · 모델 없음).
//             업종 표준 제안서처럼 고객 자리에 업종 이름이 든 샘플은 고객을 가리키는 곳만.
//   3) 덱     표지의 제목 · 날짜 · 고객, 바닥글과 목차의 덱 이름은 이 제안서의 것으로. 자리표시(고객사 로고)는 숨긴다(모델 없음).
//   4) 수치   내용이 고정인 장(Why Samsung · 사례 …)을 뺀 모든 장에서 숫자가 든 칸을 서버(chat.sample_patch · facts)가 본다 — 샘플 고객의 규모 · 수량 ·
//             일정이면 요구사항의 값으로 바꾸고, 요구사항에 없는 값은 지어내지 않고 걷어 낸다(자리표시 규칙과 같다 — domain/slides/placeholders.js).
//   5) 뺄 장  요구사항이 분명히 제외한 대상(「드라이브스루 매장은 없습니다」)만을 위한 장은 뺀다 — 후보(chat.sample_plan — Decision 모델 또는 LLM)를
//             한 번 더 확인하고(chat.sample_patch · check), 그 대상의 낱말은 다른 장의 칸에서도 걷어 낸다. 표지의 한 줄은 요구사항으로 다시 쓴다(full · must).
// 장의 레이아웃 · 사진 · 나머지 칸은 샘플 그대로이고, 모든 장은 완료 상태로 들어온다(origin 'sample' — context-policy.js markLayoutChanges 가 다시 쓰지 않는다).
import { getProposal, update, uid } from '../../repositories/proposals.js';
import { P, S, SUB, L, isCoverSheet, layoutHtml, deckOrder } from "../catalog.js";
import { FILL_CUSTOMER } from '../../domain/templates/scenario_fills.js';
import SCENARIO_NAMES from '../../domain/templates/scenario_names.json' with { type: 'json' };
import { storyboardOf } from '../../domain/templates/scenario_storyboard.js';
import { SOLUTION_SETS, solutionId } from "../../domain/templates/solution_layouts.js";
import { applyOverrides, readImageSlots, sanitizeInline } from '../../domain/slides/Slide.jsx';
import { isFixedContentLayout, contextPending, LAYOUT_CONTEXT_VERSION } from '../../domain/slides/context-policy.js';
import { imageProducts } from '../images.js';
import { productImages } from '../image-library.js';
import { mediaPhotos } from "../media.js";
import { dssOf, dssRefs, productKinds } from "../dss.js";
import { knownImage } from "../image-identity.js";
import { currentRequirementSummary, SUMMARY_SECTIONS } from "../../domain/proposals/requirement-summary.js";
import { retrieveSourceChunks } from "../../domain/proposals/source-context.js";
import { mergeSampleProducts, unionIds, replacer, replaceIn, mentionsProduct, adaptedTitle, customerAliases, renamer, deckFooter, coverPlan, hasFigure, isBigFigure, settleUnknown, statedScale, maskUnstatedScale } from "../../domain/proposals/sample-merge.js";
import MI from '../../domain/templates/mi_sets.json' with { type: 'json' };
import { VP_CORE, VP_CORE_SLOTS, VP_REMOVED_TEXT, pickVpPeople, vpNeedQuote, vpPersonOf } from "../../domain/templates/vp_people.js";
import { requestSamplePlan, requestSamplePatch } from './api.js';
import { layoutTextBudgets } from '../layout-context.js';
import { visibleRequirementSources } from "../attachment-sources.js";
import { industryOf } from './samples.js';

const CHUNK = 8;        // 한 번에 고쳐 쓰는 칸 수(약한 모델의 한도 — app/api/poc/prompt_budget.py 와 같은 기준)
const PARALLEL = 4;     // 함께 보내는 요청 수(LLM 대기열의 동시 실행 수)
const LOGO = /^(?:고객사\s*로고|CUSTOMER\s*LOGO|LOGO)$/i;
const PAGE_MARK = /^CONFIDENTIAL\s*·\s*\d+$/i;
const DEFAULT_FOOTER = '업종 · AI 제안'; // 업종 덱 레이아웃의 바닥글 견본 글(샘플이 채우지 않고 둔 자리)
const STRUCTURAL_LAYOUT = /^L_(?:TOC_INDEX|VS_DIV_)/;
export { productKinds };
export function sampleDssReview(p, s) {
  const current = dssOf(p);
  const sample = dssOf({ ctx: { products: s.products, solutions: s.solutions, subscriptions: s.subs } });
  const combined = Object.fromEntries(Object.keys(current).map((key) => [key, unionIds(current[key], sample[key])]));
  return { current, sample, refs: dssRefs(combined) };
}
export function selectedSampleDss({ current, sample, refs }, unused, addedRefs = []) {
  const selection = new Set([...refs, ...addedRefs].filter((ref) => !unused.includes(ref)));
  const ids = (type) => [...selection].filter((ref) => ref.startsWith(type + ":")).map((ref) => ref.slice(type.length + 1));
  const ctx = { products: ids("product"), solutions: ids("solution"), subscriptions: ids("subscription") };
  const replacementProducts = ctx.products.filter((id) => current.products.includes(id) || !sample.products.includes(id));
  const omitted = new Set(dssRefs(sample).filter((ref) => !selection.has(ref)));
  const removedProducts = sample.products.filter((id) => omitted.has("product:" + id));
  const { swaps } = mergeSampleProducts(removedProducts, replacementProducts, productKinds);
  for (const { from } of swaps) omitted.delete("product:" + from);
  const added = replacementProducts.filter((id) => !sample.products.includes(id) && !swaps.some((swap) => swap.to === id));
  return { ctx, refs: dssRefs(dssOf({ ctx })), swaps, added, omitted };
}

/** 이 샘플이 자기 고객을 부르는 이름들 — { from(고객 이름), aliases(긴 것부터), generic(고객 자리에 업종 이름이 든 샘플) } */
export function sampleNames(s) {
  const from = FILL_CUSTOMER[s.id] || '';
  const generic = !!s.std || s.req === 'subs';
  return { from, generic, aliases: !from ? [] : generic ? [from] : customerAliases(from, (SCENARIO_NAMES.names || {})[s.id] || []) };
}

/** 장을 그려 글을 읽는다 — { root, cells: [{ i, el, text, fs }] }(글이 있는 칸 · 그린 순서) */
function drawn(x) {
  const host = document.createElement('div');
  host.innerHTML = layoutHtml(x.f);
  const root = host.firstElementChild;
  if (!root) return null;
  applyOverrides(root, x.ov);
  const cells = [...root.querySelectorAll('[data-tb]')].map((el) => ({ i: Number(el.getAttribute('data-tb')), el, text: el.textContent.replace(/\s+/g, ' ').trim(),
    fs: parseFloat((el.getAttribute('style') || '').match(/font-size:\s*([\d.]+)px/)?.[1] || '0') })).filter((c) => c.text);
  return { root, cells };
}
const put = (x, i, value) => { x.ov = x.ov || { t: {}, img: {} }; x.ov.t = x.ov.t || {}; x.ov.t[i] = value; };
const plainOf = (value) => (value && typeof value === 'object' ? String(value.html || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '') : String(value ?? '')).replace(/\s+/g, ' ').trim();

/** 칸의 글에서 낱말을 바꾼다(swap) — 글 마디만 바꿔 칸 안의 꾸밈(<b> · <br/>)은 그대로. 바뀐 칸 수 */
function swapWords(x, view, swap) {
  if (!swap) return 0;
  let changed = 0;
  for (const cell of view.cells) {
    if (swap(cell.text) === cell.text && swap(cell.el.textContent) === cell.el.textContent) continue;
    const walker = document.createTreeWalker(cell.el, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    // 이름이 꾸밈 사이에 나뉘어 있으면(「모닝브루<br/>가맹본부」) 글 마디마다는 찾지 못한다 — 칸의 글 전체를 바꿔 넣는다
    const before = cell.el.textContent;
    for (const node of nodes) node.textContent = swap(node.textContent);
    if (cell.el.textContent === before) cell.el.textContent = swap(cell.text);
    put(x, cell.i, cell.el.children.length ? { html: cell.el.innerHTML } : cell.el.textContent);
    cell.text = cell.el.textContent.replace(/\s+/g, ' ').trim();
    changed += 1;
  }
  // 그려지지 않는 칸(레이아웃에 자리가 없는 번호로 남은 글)과 출처 메모도 같은 말로 맞춘다 — 값이 장마다 다르게 남지 않게
  if (x.ov) {
    const shown = new Set(view.cells.map((c) => String(c.i)));
    for (const [i, v] of Object.entries(x.ov.t || {})) { if (shown.has(i)) continue; const next = replaceIn(v, swap); if (next !== v) { x.ov.t[i] = next; changed += 1; } }
    if (typeof x.ov.notes === 'string' && swap(x.ov.notes) !== x.ov.notes) { x.ov.notes = swap(x.ov.notes); changed += 1; }
  }
  return changed;
}
/** 칸의 값을 바꾼다 — 그려 둔 장(view)도 같은 값으로 맞춘다(뒤의 단계가 그 글을 읽는다) */
const setCell = (x, view, i, value) => {
  put(x, i, value);
  const cell = view.cells.find((c) => c.i === Number(i));
  if (!cell) return;
  if (value && typeof value === 'object') cell.el.innerHTML = sanitizeInline(String(value.html || '')); else cell.el.textContent = String(value ?? '');
  cell.text = plainOf(value);
};

/** 이 장에 그 제품이 나오는가 — 글의 모델 코드 · 이름, 또는 사진이 그 제품의 것 */
function productSlots(x, id) {
  return readImageSlots(x.f, x.ov).filter((slot) => {
    const current = { ...slot, ...((x.ov && x.ov.img && x.ov.img[slot.i]) || {}) };
    return !current.hidden && imageProducts(current).includes(id);
  });
}
const sheetText = (view) => view.cells.map((c) => c.text).join(' · ');
/** 제품의 대표 컷(제품 이미지 가운데 첫 제품 컷) */
function cutOf(id) {
  if (P[id] && "representativeImage" in P[id]) return P[id].representativeImage || "";
  const list = productImages([id]);
  const hit = list.find((im) => im.group === 'cut') || list[0];
  return hit ? hit.src : (P[id] && P[id].th) || '';
}

async function pool(tasks, n) {
  let at = 0;
  await Promise.all(Array.from({ length: Math.min(n, tasks.length) }, async () => { while (at < tasks.length) await tasks[at++](); }));
}

/**
 * 샘플 sid 를 이 제안서에 들일 계획 — 제안서는 바꾸지 않는다.
 * → { s, sb, parts, products, solutions, cases, swaps, added, renamed, patched: Map(uid → { reason, cells }), dropped, failed, total, title, branch, model }
 */
// onParts(parts): 들일 목차(버블 순서 — 표지 목차 제외) · onPartDone(id, sheets): 그 목차의 장을 다 맞췄다 — 대화 화면이 목차 버블로 진행을 보여 주고,
//   끝난 버블을 누르면 그 장을 바로 볼 수 있다(sheets: [{ uid, f, ov, n(쪽) }] — 안전망까지 건 끝난 내용. 제안서에는 모든 목차가 끝난 뒤 한 번에 놓인다)
export async function planSample(pid, s, { dss, direction = "", fromSample = false, signal, onStep, onParts, onPartDone }) {
  const p = getProposal(pid);
  if (!p) throw new Error("제안서를 찾지 못했어요.");
  const { ctx, swaps, added, omitted } = dss;
  const confirmed = dssOf({ ctx });
  const dssContext = { products: confirmed.products.map((id) => [P[id].name, P[id].model].filter(Boolean).join(" · ")), solutions: confirmed.solutions.map((id) => S[id].name), services: confirmed.services.map((id) => S[id].name), subscriptions: confirmed.subscriptions.map((id) => SUB[id].name) };
  const sb = storyboardOf(s, { pid: () => uid('s'), kid: () => uid('k'), lid: () => uid('l') });
  const names = sampleNames(s);
  const customer = String(p.customer || '').trim();
  const title = adaptedTitle({ current: p.title, customer, sampleTitle: s.title, sampleCustomer: names.from });
  // 고객 이름을 아직 모르면 샘플 고객의 이름 자리에 '고객사'를 쓴다 — 샘플 고객의 이름은 어떤 경우에도 남기지 않는다
  const rename = renamer(names.aliases, customer || '고객사', { generic: names.generic });
  const footer = deckFooter(customer, title);
  // 덱 이름이 든 칸: 「고객 · … 제안(서)」(목차는 뒤에 「· n개 장」) — 이름을 바꾼 뒤의 글로 찾는다
  const head = customer || names.from;
  const footerRe = head ? new RegExp('^' + head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*·\\s*[^·]{2,40}제안서?(\\s*·\\s*\\d+개 장)?$') : null;
  // 바뀐 제품: 이름 · 모델 코드 · 사양 줄을 새 제품의 것으로(모델에게 맡기지 않는다 — 같은 장의 다른 제품까지 새 제품으로 바꿔 쓰는 일이 있었다)
  const swapProducts = replacer(swaps.flatMap((w) => [[P[w.from].name, P[w.to].name], ...P[w.from].model && P[w.to].model && P[w.from].model.length >= 4 ? [[P[w.from].model, P[w.to].model]] : [], ...P[w.from].spec && P[w.to].spec && P[w.from].spec.length >= 6 ? [[P[w.from].spec, P[w.to].spec]] : []]));
  const terms = (ref) => {
    const [type, id] = ref.split(":");
    const item = { product: P, solution: S, subscription: SUB }[type][id];
    return [item.name, item.model, ...item.models || [], ...type === "subscription" ? [item.short] : []].filter(Boolean);
  };
  const keptTerms = new Set(dssRefs(confirmed).flatMap(terms));
  const excludedSets = SOLUTION_SETS.filter((set) => set.ids.some((id) => omitted.has("solution:" + id)) && !set.ids.some((id) => ctx.solutions.includes(id)));
  const removedTerms = [...omitted].flatMap(terms).concat(excludedSets.flatMap((set) => [set.name, set.name.replace(/^Samsung /, "")]));
  const removeDss = replacer(removedTerms.filter((term) => !keptTerms.has(term)).map((term) => [term, ""]));
  const omittedImages = [...omitted].flatMap((ref) => {
    const [type, id] = ref.split(":");
    if (type === "product") return productImages([id]);
    if (type === "solution") return mediaPhotos(type, id, S[id].name);
    return [];
  });
  const sheets = [];           // 서버가 볼 장 [{ x, part, view, mode, reason, cells: [i], must: Set }]
  let total = 0, renamed = 0;
  const dropped = [];
  for (const part of sb.parts) {
    part.items = part.items.filter((item) => !excludedSets.some((set) => item.startsWith(set.name + " · ")));
    part.layouts = part.layouts.filter((x) => {
      const removed = excludedSets.find((set) => x.f.startsWith(solutionId(set, "")));
      if (removed) {
        total += 1;
        dropped.push({ uid: x.uid, f: x.f, reason: removed.name + " 제외" });
      }
      return !removed;
    });
  }
  sb.parts = sb.parts.filter((part) => part.layouts.length);
  onStep && onStep('샘플의 장을 읽는 중');
  onParts && onParts(sb.parts.filter((part) => !part.deck));
  for (const part of sb.parts) for (const x of part.layouts) {
    total += 1;
    const view = drawn(x);
    if (!view) throw new Error("샘플 레이아웃을 읽지 못했어요. 다시 시도해 주세요.");
    let touched = 0;
    const must = /* @__PURE__ */ new Set();
    const cover = isCoverSheet(x.f);
    if (cover) {
      const plan = coverPlan(view.cells.map((c) => ({ i: c.i, text: c.text, fs: c.fs })), { aliases: names.aliases, customer, title });
      for (const [i, value] of Object.entries(plan.set)) {
        setCell(x, view, i, value);
        touched += 1;
      }
      if (plan.tagline != null) must.add(plan.tagline);
    }
    touched += swapWords(x, view, rename);
    if (/^L_VS_DIV_R[1-6]$/.test(x.f) && excludedSets.length) {
      for (const cell of view.cells) {
        if (!excludedSets.some((set) => set.name === cell.text)) continue;
        for (const i of [cell.i - 1, cell.i, cell.i + 1]) setCell(x, view, i, "");
        touched += 1;
      }
    }
    for (const cell of view.cells) {
      if (LOGO.test(cell.text)) {
        put(x, cell.i, "");
        cell.text = "";
        touched += 1;
        continue;
      }
      const m = footer && !cover && (cell.text === DEFAULT_FOOTER ? [cell.text, ""] : footerRe && footerRe.exec(cell.text));
      if (m && cell.text !== footer + (m[1] || "")) {
        setCell(x, view, cell.i, footer + (m[1] || ""));
        touched += 1;
      }
    }
    view.cells = view.cells.filter((c) => c.text);
    if (removeDss) {
      touched += swapWords(x, view, removeDss);
      view.cells = view.cells.filter((c) => c.text);
      for (const slot of readImageSlots(x.f, x.ov)) {
        const current = { ...slot, ...x.ov?.img?.[slot.i] };
        const meta = knownImage(current, omittedImages);
        if (!imageProducts(current).some((id) => omitted.has("product:" + id)) && !meta) continue;
        x.ov = x.ov || {};
        x.ov.img = x.ov.img || {};
        x.ov.img[slot.i] = { hidden: true, intentional: true };
        touched += 1;
      }
    }
    const swapped = swaps.filter((w) => mentionsProduct(sheetText(view), P[w.from]) || productSlots(x, w.from).length);
    if (swapped.length) {
      for (const w of swapped) {
        const src = cutOf(w.to);
        for (const slot of src ? productSlots(x, w.from) : []) {
          x.ov = x.ov || { t: {}, img: {} };
          x.ov.img = x.ov.img || {};
          const prev = x.ov.img[slot.i] || {};
          x.ov.img[slot.i] = { ...prev.keep || !prev.src ? { keep: true } : {}, ...prev.pos ? { pos: prev.pos } : {}, src, fit: prev.fit || "contain", name: P[w.to].name, products: [w.to] };
        }
      }
      touched += swapWords(x, view, swapProducts);
    }
    if (touched) renamed += 1;
    if (isFixedContentLayout(x, part) && !cover) continue;
    const structure = part.deck || part.agent?.toc === "pspec" || STRUCTURAL_LAYOUT.test(x.f);
    const scope = cover ? "full" : structure ? "facts" : "adapt";
    const vpOriginal = VP_CORE.test(x.f) ? Object.fromEntries(view.cells.map((c) => [c.i, c.text])) : null;
    sheets.push({ x, part, view, cover, must, scope, vpOriginal, swaps: swapped.map((w) => ({ from: P[w.from].name, to: P[w.to].name })) });
  }

  const summary = currentRequirementSummary(p)?.summary;
  const rows = summary ? [summary.overview, ...SUMMARY_SECTIONS.flatMap(([key]) => summary[key])] : [];
  const labels = { fact: "원문 사실", inference: "해석·제안", question: "확인 필요" };
  const summaryText = rows.map((row) => `[${labels[row.kind] || "요약"}] ${row.text}`).join("\n").slice(0, 1800);
  const originals = visibleRequirementSources(p);
  const sourceText = originals.map((source) => `${source.label}: ${source.text}`).join("\n");
  const instructions = direction ? "이번 샘플 제작 지시: " + direction.slice(0, 1200) : "";
  const sampleContext = fromSample ? ["선택한 샘플의 제안 범위 참고(고객 사실로 인용하지 않음)", s.situation, s.thesis].filter(Boolean).join("\n").slice(0, 900) : "";
  const requirementFor = (query, max = 6e3) => {
    const budget = Math.max(0, max - instructions.length - sampleContext.length - summaryText.length - 20);
    const relevant = sourceText.length > budget ? retrieveSourceChunks(originals, rows, query).originals.map((source) => `${source.label}: ${source.text}`).join("\n") : sourceText;
    const original = (relevant || sourceText).slice(0, budget);
    return [instructions, sampleContext, summaryText, original && "원문 근거\n" + original].filter(Boolean).join("\n");
  };
  const requirementText = requirementFor("", 4e3);
  const patched = /* @__PURE__ */ new Map();
  let branch = '', model = '';
  let sweep = () => {}; // 안전망(아래에서 요구사항이 있을 때 정한다)
  const finished = new Set();
  /** 이 목차의 장을 다 맞췄다 — 안전망까지 건 뒤에 알린다(그때부터 대화 화면에서 그 버블을 눌러 장을 볼 수 있다) */
  const partDone = async (part) => {
    if (finished.has(part.id)) return;
    finished.add(part.id);
    for (const it of sheets) if (it.part === part) sweep(it);
    const details = part.layouts.filter((x) => VP_CORE.test(x.f) && x.ov?.t);
    if (details.length) {
      const needs = part.layouts.find((x) => x.f === "L_VS_NEEDS" || x.f === "L_VS_NEEDS_2");
      const inputs = details.map((x) => {
        const t = x.ov.t;
        for (const i of VP_REMOVED_TEXT) delete t[i];
        t[2] = vpNeedQuote(x.f, needs?.ov?.t);
        const was = sheets.find((it) => it.x === x)?.vpOriginal;
        const skip = Object.keys(VP_CORE_SLOTS).filter((i) => x.ov.img?.[i]?.selectedBy === "user");
        return { f: x.f, t, img: x.ov.img, was, skip };
      });
      const used = [...sb.parts.flatMap((part2) => part2.layouts).filter((x) => !details.includes(x)).flatMap((x) => Object.values(x.ov?.img || {})), ...inputs.flatMap((x) => x.skip.map((i) => x.img[i]))].map((v) => v?.src).filter(vpPersonOf);
      const ind = industryOf(p);
      const picks = await pickVpPeople({ ind: p.ind || "", vertical: ind.vertical || "", sheets: inputs, used }, { signal });
      if (picks) details.forEach((x, i) => {
        x.ov.img = { ...x.ov.img, ...picks[i] };
      });
    }
    if (!onPartDone) return;
    const pages = Object.fromEntries(deckOrder({ parts: sb.parts }).map((z, i) => [z.x.uid, i + 1]));
    onPartDone(part.id, part.layouts.map((x) => ({ uid: x.uid, f: x.f, ov: JSON.parse(JSON.stringify(x.ov || { t: {}, img: {} })), n: pages[x.uid] })));
};
  if (!requirementText.trim()) throw new Error("샘플을 적용할 고객 요구사항을 읽지 못했어요.");
  if (sheets.length) {
    const ind = industryOf(p);
    const requirement = { text: requirementText, customer, industry: ind.verticalName || ind.name, title };
    const sample = { title: s.title, customer: names.from, names: names.generic ? [] : names.aliases, ...names.generic ? { generic: true } : {} };
    const excluded = /* @__PURE__ */ new Map();
    const askable = sheets.filter((it) => !it.cover && it.view.cells.length);
    if (askable.length) {
      onStep && onStep("요구사항에 맞지 않는 장을 찾는 중");
      try {
        const plan = await requestSamplePlan({ requirement: { text: requirementText.slice(0, 4e3), customer, industry: requirement.industry, products: confirmed.products.map((id) => P[id].name), solutions: [...dssContext.solutions, ...dssContext.services, ...dssContext.subscriptions] }, sample: { title: s.title, customer: names.from, situation: String(s.situation || "").slice(0, 800) }, sheets: askable.slice(0, 160).map((it) => ({ id: it.x.uid, part: it.part.name, text: sheetText(it.view).slice(0, 700) })), swaps: swaps.map((w) => ({ from: P[w.from].name, to: P[w.to].name })) }, signal);
        branch = plan.branch;
        model = plan.model;
        for (const u of plan.update) excluded.set(u.id, u.reason);
      } catch (error) {
        if (signal && signal.aborted) throw error;
      }
    }
    const order = (it) => it.view.cells.map((c) => ({ i: c.i, text: c.text, fs: c.fs }));
    const headlineOf = (it) => it.view.cells.reduce((a, b) => b.fs > a.fs ? b : a, it.view.cells[0]);
    const words = [];
    const deckText = sheets.map((it) => sheetText(it.view)).join("\n");
    if (excluded.size) {
      onStep && onStep("요구사항에 맞지 않는 장을 확인하는 중");
      await pool(sheets.filter((it) => excluded.has(it.x.uid) && it.part.layouts.length > 1).map((it) => async () => {
        const headline = headlineOf(it);
        try {
          const out = await requestSamplePatch({ requirement, sample, part: it.part.name, sheet: headline.text.slice(0, 100), scope: "full", check: true, reason: "요구사항이 제외한 대상만 다루는 장인지 확인한다 — 이 장의 글: " + sheetText(it.view).slice(0, 800), cells: [{ i: headline.i, text: headline.text.slice(0, 600), max: Math.max(40, [...headline.text].length) }] }, signal);
          for (const w of out.excludedWords) if (deckText.includes(w) && !words.includes(w)) words.push(w);
          if (out.drop) it.saidDrop = true;
        } catch (error) {
          if (signal && signal.aborted) throw error;
        }
      }), PARALLEL);
      for (const it of sheets) {
        it.drop = words.length > 0 && excluded.has(it.x.uid) && !it.cover && !!it.saidDrop;
        if (!it.drop) continue;
        if (it.part.layouts.length > 1) {
          it.part.layouts = it.part.layouts.filter((y) => y !== it.x);
          dropped.push({ uid: it.x.uid, f: it.x.f, reason: excluded.get(it.x.uid) || "" });
        } else it.drop = false;
      }
    }
    const ruledOut = words.slice(0, 8);
    const mentionsRuledOut = (text) => ruledOut.some((w) => text.includes(w));
    const stated = statedScale([sourceText, direction, title].join("\n"));
    sweep = (it) => {
      if (it.cover || it.drop || names.generic && it.scope !== "adapt") return;
      const rows2 = it.view.cells.map((c) => ({ i: c.i, text: maskUnstatedScale(c.text, stated), was: c.text })).filter((r) => r.text !== r.was);
      if (!rows2.length) return;
      for (const [i, text] of settleUnknown(rows2, it.view.cells.map((c) => ({ i: c.i, text: c.text, fs: c.fs })))) {
        setCell(it.x, it.view, i, text);
        it.swept = (it.swept || 0) + 1;
      }
    };
    const jobs = [];
    const partLeft = /* @__PURE__ */ new Map();
    const ask = (it, chunk, reason, budget) => async () => {
      const { x, view, scope } = it;
      const body = (cells) => ({ ...it.context, sample, scope, reason, swaps: it.swaps, ...ruledOut.length ? { excluded: ruledOut } : {}, cells: cells.map((c) => ({ i: c.i, text: c.text.slice(0, 600), max: Math.min(2e3, Math.max(budget.get(c.i) || 0, [...c.text].length)), ...it.must.has(c.i) ? { must: true } : {}, ...(scope === "adapt" || !names.generic) && isBigFigure(c.text, c.fs) ? { figure: true } : {} })) });
      const apply = (out) => {
        for (const [i, text] of settleUnknown(out.cells, order(it), { excluded: ruledOut })) {
          const value = removeDss ? removeDss(text) : text;
          if (it.must.has(i) && (!value.trim() || view.cells.find((c) => c.i === i)?.text === value)) {
            it.failures += 1;
            continue;
          }
          setCell(x, view, i, value);
          it.changes += 1;
        }
        if (out.unsettled.length) it.failures += 1;
      };
      try {
        apply(await requestSamplePatch(body(chunk), signal));
      } catch (error) {
        if (signal && signal.aborted) throw error;
        const halves = chunk.length > 1 ? [chunk.slice(0, Math.ceil(chunk.length / 2)), chunk.slice(Math.ceil(chunk.length / 2))] : [];
        if (!halves.length) it.failures += 1;
        for (const half of halves) {
          try {
            apply(await requestSamplePatch(body(half), signal));
          } catch (again) {
            if (signal && signal.aborted) throw again;
            it.failures += 1;
          }
        }
      }
      it.done += 1;
      onStep && onStep(`샘플의 내용을 이 제안서에 맞추는 중 ${sheets.reduce((a, y) => a + (y.done || 0), 0)}/${jobs.length}`);
      partLeft.set(it.part.id, partLeft.get(it.part.id) - 1);
      if (!partLeft.get(it.part.id) && !sheets.some((row) => row.part === it.part && row.failures)) await partDone(it.part);
    };
    const heard = (sourceText + " " + direction).replace(/[\s·,.:;“”"'‘’()\[\]~\-–—]/g, "");
    const miCells = (x) => !names.generic && /^L_TOC_MI/.test(x.f) && MI.cells && MI.cells[x.f] || null;
    for (const it of sheets) {
      const mi = !it.drop && miCells(it.x);
      if (!mi) continue;
      for (const c of it.view.cells) {
        if (!mi.c.includes(Number(c.i)) || !c.text) continue;
        if (!heard.includes(c.text.replace(/[\s·,.:;“”"'‘’()\[\]~\-–—]/g, ""))) {
          setCell(it.x, it.view, c.i, "");
          it.swept = (it.swept || 0) + 1;
        }
      }
      for (const c of it.view.cells) if (mi.a.includes(Number(c.i)) && c.text) it.must.add(c.i);
    }
    for (const it of sheets) {
      if (it.drop) continue;
      const { x, view } = it;
      const reason = it.cover ? "표지의 제목 아래 한 줄 — 제목을 되풀이하지 말고, 이 제안이 고객에게 주는 것을 사용자의 요구사항에 맞춰 한 문장으로 쓴다" : "";
      const adapt = it.scope === "adapt";
      const cells = view.cells.filter((c) => !(VP_CORE.test(x.f) && Number(c.i) === 2) && !PAGE_MARK.test(c.text) && (it.cover ? it.must.has(c.i) : adapt && c.text !== footer && !footerRe?.test(c.text) || !names.generic && (hasFigure(c.text) || isBigFigure(c.text, c.fs)) || mentionsRuledOut(c.text)));
      if (!cells.length) continue;
      const headline = headlineOf(it).text;
      const sheetContext = sheetText(view);
      const query = `${it.part.name} ${headline} ${sheetContext.slice(0, 360)}`;
      if (adapt) {
        const message = cells.find((c) => c.text.length >= 18 && /[가-힣]{2}|[A-Za-z]{3}/.test(c.text) && !mentionsRuledOut(c.text));
        if (message) it.must.add(message.i);
      }
      it.context = { requirement: { ...requirement, text: requirementFor(query), ...adapt ? dssContext : {} }, part: it.cover ? "표지" : it.part.name, sheet: headline.slice(0, 100), ...adapt ? { sheet_context: sheetContext.slice(0, 1100) } : {} };
      const budget = layoutTextBudgets(x.f, x.ov);
      it.done = 0;
      it.changes = 0;
      it.failures = 0;
      it.chunks = Math.ceil(cells.length / CHUNK);
      for (let k = 0; k < cells.length; k += CHUNK) jobs.push(ask(it, cells.slice(k, k + CHUNK), reason, budget));
      partLeft.set(it.part.id, (partLeft.get(it.part.id) || 0) + it.chunks);
      it.reason = it.cover ? "표지" : adapt ? "현재 요구사항 · DSS에 맞춘 본문" : "";
    }
    await Promise.all(sb.parts.filter((part) => !partLeft.get(part.id)).map(partDone));
    if (jobs.length) onStep && onStep(`샘플의 내용을 이 제안서에 맞추는 중 0/${jobs.length}`);
    await pool(jobs, PARALLEL);
    if (sheets.some((it) => it.failures)) throw new Error("샘플 내용을 고객 요구사항에 맞추지 못했어요. 샘플 활용을 다시 시도해 주세요.");
    for (const it of sheets) sweep(it);
    for (const it of sheets) {
      if (it.drop) continue;
      if (it.swept && !it.chunks) {
        patched.set(it.x.uid, { reason: "샘플 고객의 수치 · 일정", cells: it.swept });
        continue;
      }
      if (!it.chunks) continue;
      if (it.changes || it.swept) patched.set(it.x.uid, { reason: it.reason || "샘플 고객의 수치 · 일정", cells: it.changes + (it.swept || 0) });
    }
  }
  await Promise.all(sb.parts.map(partDone));
  return { s, sb, parts: sb.parts, swaps, added, cases: unionIds((s.cases || []).map(String), (p.ctx.cases || []).map(String)), renamed, patched, dropped, total: total - dropped.length, branch, model, title };
}

/** 계획을 제안서에 적용한다 — 목차와 장을 놓는다(모든 장은 완료 상태). → true | false(저장하지 못함) */
export function applySample(pid, plan, ctx) {
  const now = Date.now();
  const parts = plan.parts.map((part) => ({ ...part, layouts: part.layouts.map((x) => ({ ...x, status: 'done', adaptation: { version: LAYOUT_CONTEXT_VERSION, origin: 'sample', phase: 'ready', checkedAt: now } })) }));
  return update(pid, (d) => {
    d.parts = parts;
    d.stage = "story";
    d.scenario = plan.s.id;
    d.title = plan.title;
    if (plan.sb.bg) d.bg = plan.sb.bg;
    else delete d.bg;
    for (const key of ["authoringRevision", "coverRevision"]) {
      if (plan.sb[key]) d[key] = plan.sb[key];
      else delete d[key];
    }
    if (!d.ind && plan.sb.ind) d.ind = plan.sb.ind;
    Object.assign(d.ctx, ctx, { cases: plan.cases });
    delete d.layoutPlan;
    d.sampleUse = { scenario: plan.s.id, at: now, total: plan.total, renamed: plan.renamed, swaps: plan.swaps.map((w) => ({ from: w.from, to: w.to })), added: plan.added, updated: [], patched: [...plan.patched.entries()].map(([sheet, v]) => ({ uid: sheet, reason: String(v.reason).slice(0, 80), cells: v.cells })), dropped: plan.dropped.map((x) => ({ f: x.f, reason: String(x.reason || "").slice(0, 80) })), failed: [] };
  });
}

/** 활용한 샘플의 진행 — { total, changed(고친 장 수), pending · failed(예전 방식으로 다시 채우던 장 — 지금은 없다), dropped } */
export function sampleProgress(p) {
  const use = p && p.sampleUse;
  if (!use) return null;
  const ids = new Set((use.updated || []).map((u) => u.uid));
  let pending = 0; const failedIds = [];
  for (const part of p.parts || []) for (const x of part.layouts || []) {
    if (!ids.has(x.uid)) continue;
    if (contextPending(x)) pending += 1;
    else if (x.adaptation && x.adaptation.phase === 'error') failedIds.push(x.uid);
  }
  const patchedSheets = (use.patched || []).filter((u) => u.cells > 0).length;
  return { total: use.total || 0, target: ids.size, pending, failed: failedIds.length, failedIds, done: pending === 0, dropped: (use.dropped || []).length,
    changed: Math.min(use.total || 0, Math.max(use.renamed || 0, patchedSheets)) + ids.size - pending - failedIds.length };
}
// L: 레이아웃 메타(이름) — 뺀 장의 이름을 보여 줄 때 쓴다
export const sheetName = (f) => (L[f] && L[f].name) || f;
