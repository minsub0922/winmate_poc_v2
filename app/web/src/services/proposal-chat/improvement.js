import { L, deckOrder } from "../catalog.js";
import { reqText } from "../search.js";
import { withRequirementSummary } from "../requirement-summary.js";
import { compositionRequirementContext } from "../../domain/proposals/compose-input.js";
import { requirementSources, requirementSourceKey, sourceDigest } from "../../domain/proposals/requirement-summary.js";
import { messageText } from "../../domain/proposals/chat.js";
import { isFixedContentLayout } from "../../domain/slides/context-policy.js";
import { scenarioStoryboard } from "../../domain/templates/scenario_storyboard.js";
import { SC } from "../../domain/templates/scenarios.js";
import { TOCS, loadTocContent } from "../../domain/templates/toc_templates.js";
import { partToc } from "../../domain/templates/fixed_content.js";
import { partVertical, templateFor, templateParts, composedItems, submitStagedComposition } from "../layout-compose.js";
import { shownSamples } from "./samples.js";
import { requestImprovementPlan } from "./api.js";
const isToc = (f) => /^L_(?:VS_TOC$|TOC_INDEX)/.test(f);
const editable = (x, part) => L[x.f] && x.status !== "error" && !isToc(x.f) && !/^(?:L_VS_DIV_|L_TOC_DIV)/.test(x.f) && !isFixedContentLayout(x, part);
const targetMeta = ({ id, title, kind, selected, order, turn }) => ({ id, title, kind, selected, order, turn });
const invalidPlan = () => new Error("선택한 파트와 레이아웃에 개선 방향을 적용하지 못했어요. 바꿀 범위를 다시 알려 주세요.");
export function improvementTargets(p) {
  const out = [];
  const seenSamples = /* @__PURE__ */ new Set();
  const msgs = p.chat.msgs;
  for (let turn = msgs.length - 1; turn >= 0 && out.length < 8; turn--) {
    const { id, role, card } = msgs[turn];
    if (role !== "assistant" || !card) continue;
    if (card.type === "deck") {
      const board = card.snapshot || p;
      if (board.parts?.some((s) => s.layouts?.some((x) => L[x.f] && !x.composeFailure))) {
        out.push({ id, kind: "deck", title: board.title || "생성한 제안서", turn, order: 0, board });
      }
    } else if (["samples", "recommend"].includes(card.type)) {
      const saved = card.round ? msgs.find((m) => m.id === card.round)?.card?.snapshot?.chat : p.chat;
      const samples = card.type === "recommend" ? (card.samples || []).slice(0, 2) : shownSamples({ chat: saved }, card.sampleSet).map((x) => x.id);
      samples.forEach((sid, index) => {
        if (!SC[sid] || out.length >= 8 || seenSamples.has(sid)) return;
        seenSamples.add(sid);
        const board = scenarioStoryboard(sid);
        if (board?.parts.some((part) => part.layouts.length)) {
          out.push({ id: id + ":" + sid, kind: "sample", title: SC[sid].title, turn, order: index + 1, selected: card.type === "samples" && (card.sampleSet || saved?.samples)?.pick === sid, board });
        }
      });
    }
  }
  return out;
}
export const improvementTargetSummaries = (p) => improvementTargets(p).map(targetMeta);
export function improvementSource(p) {
  const selected = ["products", "solutions", "services", "subscriptions", "cases"].map((key) => p.ctx[key] || []);
  const structure = p.parts.map((s) => [s.id, s.name, s.type, s.deck, partToc(s), s.goal, s.layouts.map((x) => [x.uid, x.f, x.ov?.t])]);
  const spaces = p.spacePlan?.spaces?.map((s) => [s.id, s.name, s.kind, s.products || []]);
  return sourceDigest([p.id, requirementSourceKey(p), p.title, p.customer, p.ind, selected, structure, spaces]);
}
function layoutChoices(part) {
  const candidates = TOCS[partToc(part)]?.sheets || [];
  return [...new Set(candidates.map((x) => x.f))].filter((f) => L[f]).map((id) => ({ id, name: L[id].name || id }));
}
function describeTarget(target) {
  const pages = new Map(deckOrder(target.board).map(({ x }, i) => [x.uid, i + 1]));
  return { ...targetMeta(target), parts: target.board.parts.map((part) => ({ id: part.id, name: part.name, toc: partToc(part), deck: !!part.deck, layout_choices: layoutChoices(part), layouts: part.layouts.filter((x) => L[x.f]).map((x) => ({ id: x.uid, page: pages.get(x.uid), name: L[x.f].name || x.f, locked: !editable(x, part), text: Object.values(x.ov?.t || {}).map((v) => typeof v === "string" ? v : v?.html || "").join(" ").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 260) })) })) };
}
function replacementPart(p, key) {
  const vertical = partVertical(p);
  const tid = templateFor(p, key);
  return templateParts(p, tid, vertical)?.parts.find((s) => partToc(s) === key && !s.deck) || null;
}
function draftFor(p, target, changes) {
  const sample = target.kind === "sample";
  const drafts = new Map(target.board.parts.map((part) => [part.id, { part, layouts: part.layouts.map((x) => ({ x, write: sample, direction: "" })), direction: "", all: sample }]));
  const structural = changes.some((c) => c.operation !== "rewrite");
  for (const change of changes) {
    const row = drafts.get(change.part);
    if (!row || row.part.deck && change.operation !== "rewrite") throw invalidPlan();
    if (!change.layout && change.operation === "remove") {
      drafts.delete(change.part);
      continue;
    }
    if (!change.layout && change.operation === "replace") {
      if ([...drafts.values()].some((x) => partToc(x.part) === change.replacement)) throw invalidPlan();
      const replacement = replacementPart(p, change.replacement);
      if (!replacement?.exemplar?.length) throw invalidPlan();
      const { exemplar, ...part } = replacement;
      drafts.set(change.part, { part: { ...part, id: change.part }, all: true, direction: change.direction, layouts: exemplar.map((x, i) => ({ x: { ...x, uid: change.part + "-replacement-" + i }, write: true, direction: "" })) });
      continue;
    }
    if (!change.layout && change.operation === "rewrite") {
      row.direction = change.direction;
      for (const slot2 of row.layouts) if (editable(slot2.x, row.part)) slot2.write = true;
      if (!row.layouts.some((slot2) => slot2.write && editable(slot2.x, row.part))) throw invalidPlan();
      continue;
    }
    const index = row.layouts.findIndex((slot2) => slot2.x.uid === change.layout);
    if (index < 0 || !editable(row.layouts[index].x, row.part)) throw invalidPlan();
    if (change.operation === "remove") {
      row.layouts.splice(index, 1);
      continue;
    }
    const slot = row.layouts[index];
    if (change.operation === "replace") {
      if (!layoutChoices(row.part).some((x) => x.id === change.replacement)) throw invalidPlan();
      slot.x = { uid: slot.x.uid, f: change.replacement };
      slot.replaced = true;
    }
    slot.write = true;
    slot.direction = change.direction;
  }
  const rows = [...drafts.values()];
  if (!rows.some((row) => !row.part.deck && row.layouts.length)) throw invalidPlan();
  if (structural && !sample) {
    for (const row of rows) for (const slot of row.layouts) if (isToc(slot.x.f)) slot.write = true;
    if (!rows.some((r) => !r.part.deck && r.layouts.some((s) => s.write && editable(s.x, r.part)))) {
      const former = target.board.parts.findIndex((s) => s.id === changes[0].part);
      const anchor = rows.filter((r) => !r.part.deck && !["case", "spec"].includes(r.part.type) && r.layouts.some((s) => editable(s.x, r.part))).sort((a, b) => Math.abs(target.board.parts.indexOf(a.part) - former) - Math.abs(target.board.parts.indexOf(b.part) - former))[0];
      if (anchor) {
        anchor.direction = "빠진 내용에 고객의 필수 요구가 있으면 이 파트의 기존 레이아웃에 간결하게 이어서 답합니다.";
        anchor.layouts.find((s) => editable(s.x, anchor.part)).write = true;
      }
    }
  }
  return rows;
}
function describeDraft(row, sample, roles) {
  const counts = /* @__PURE__ */ new Map();
  const exemplar = [], edits = [], scoped = [];
  let indexes = 0;
  for (const slot of row.layouts) {
    const { x } = slot;
    if (!L[x.f] || x.composeFailure) continue;
    const occurrence = counts.get(x.f) || 0;
    counts.set(x.f, occurrence + 1);
    const preserve = isFixedContentLayout(x, row.part);
    const ov = preserve ? x.ov : { bg: x.ov?.bg, ...!sample && !row.all ? { t: x.ov?.t } : {} };
    const role = x.role || roles.get(x.uid) || L[x.f].name || "";
    exemplar.push({ f: x.f, role, ov });
    if (slot.write) edits.push({ uid: x.uid, f: x.f, occurrence: isToc(x.f) ? indexes : occurrence, replaced: !!slot.replaced });
    if (slot.direction) scoped.push({ f: x.f, occurrence, direction: slot.direction });
    if (isToc(x.f)) indexes++;
  }
  return { exemplar, edits, direction: { part: row.direction, layouts: scoped } };
}
function referenceSummary(p, target) {
  const previous = target.board.chat?.plan?.reference || target.kind === "deck" && p.chat.plan?.reference;
  if (previous) return previous;
  const earlier = p.chat.msgs.slice(0, target.turn).findLast((m) => m.role === "user" && messageText(m));
  const situation = target.kind === "sample" && SC[target.board.scenario]?.situation;
  const text = [earlier && messageText(earlier), situation && "참고 시나리오 · " + situation].filter(Boolean).join(" / ");
  const overview = { text: (text || target.title).slice(0, 240), kind: "inference", refs: [] };
  return { source_key: "chat-result-" + sourceDigest(overview), overview, sections: {}, sources: [] };
}
export async function startImprovement(p, feedback, signal) {
  await loadTocContent();
  signal?.throwIfAborted();
  const targets = improvementTargets(p);
  if (!targets.length) return { clarification: "먼저 개선할 제안서나 샘플을 보여 주세요." };
  const part_choices = Object.entries(TOCS).filter(([key]) => templateFor(p, key)).map(([id, part]) => ({ id, name: part.name }));
  const plan = await requestImprovementPlan({ feedback, targets: targets.map(describeTarget), part_choices, context: reqText(p).slice(0, 3200) }, signal);
  if (plan.clarification) return plan;
  const target = targets.find((t) => t.id === plan.target);
  const sample = target.kind === "sample";
  const summarized = requirementSources(p).length && !compositionRequirementContext(p) ? await withRequirementSummary(p, { signal }) : p;
  signal?.throwIfAborted();
  if (improvementSource(summarized) !== improvementSource(p)) throw new Error("제안서가 바뀌었어요. 최신 내용을 기준으로 다시 요청해 주세요.");
  const saved = compositionRequirementContext(summarized);
  const reference = saved ? null : referenceSummary(p, target);
  const layoutPlan = { tpl: sample ? "" : target.board.layoutPlan?.tpl || "", vertical: partVertical(p) || "" };
  const rows = draftFor(p, target, plan.changes);
  const board = { ...p, parts: rows.map((row) => ({ ...row.part, layouts: row.layouts.map((s) => s.x) })), layoutPlan };
  const roles = new Map((sample ? SC[target.board.scenario]?.flow || [] : []).flatMap((g) => g.slides).map((x, index) => [target.board.scenario + "-l" + index, x.role]));
  const prepared = new Map(rows.map((row) => [row.part.id, describeDraft(row, sample, roles)]));
  const todo = board.parts.filter((s) => prepared.get(s.id).edits.length);
  if (!todo.length) throw invalidPlan();
  const getSpec = (s) => prepared.get(s.id);
  const directions = Object.fromEntries(todo.map((s) => [s.id, getSpec(s).direction]));
  const { snap } = await submitStagedComposition(board, saved || reference, todo, (s) => getSpec(s).exemplar, { improvement: { feedback, directions } });
  const job = { id: snap.id, source: improvementSource(p), target: target.id, layoutPlan, reference, rows: rows.map(({ part, layouts, all }) => ({ id: part.id, all, retained: layouts.map(({ x }) => x.uid), edits: prepared.get(part.id).edits, ...!target.board.parts.includes(part) ? { replacement: { ...part, layouts: [] } } : {} })) };
  return { job, snap };
}
export function applyImprovement(p, job, result) {
  const target = improvementTargets(p).find((t) => t.id === job.target);
  if (!target || !result?.parts) throw invalidPlan();
  const originals = new Map(target.board.parts.map((s) => [s.id, s]));
  const parts = job.rows.map((row) => {
    const original = originals.get(row.id);
    if (!original) throw invalidPlan();
    const part = row.replacement || original;
    const previous = row.retained.map((uid) => original.layouts.find((x) => x.uid === uid)).filter(Boolean);
    if (!row.edits.length) return { ...part, layouts: previous };
    const raw = result.parts.find((s) => s.id === row.id)?.layouts;
    if (!raw || result.failed?.includes(row.id)) throw invalidPlan();
    if (row.all) {
      if (raw.some((x) => x.status === "error") || !raw.length && (row.replacement || part.deck)) throw invalidPlan();
      const layouts = composedItems(p, raw, original.layouts);
      if (layouts.length !== raw.length) throw invalidPlan();
      return { ...part, layouts };
    }
    const updates = new Map(row.edits.map((edit) => {
      const found = raw.filter((x) => isToc(edit.f) ? isToc(x.f) : x.f === edit.f)[edit.occurrence];
      const before = previous.find((x) => x.uid === edit.uid);
      if (!found || !before || found.status === "error") throw invalidPlan();
      const [item] = composedItems(p, [found], [before]);
      if (!item) throw invalidPlan();
      if (edit.replaced || isToc(item.f)) return [edit.uid, item];
      const ov = { ...before.ov, t: { ...before.ov?.t, ...item.ov.t } };
      return [edit.uid, { ...before, ...item, ov }];
    }));
    return { ...part, layouts: previous.map((x) => updates.get(x.uid) || x) };
  });
  if (!parts.some((s) => !s.deck && s.layouts.length)) throw invalidPlan();
  return parts;
}
