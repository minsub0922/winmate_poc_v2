import { compositionRequirementContext } from "../../domain/proposals/compose-input.js";
import { segsText } from "../../domain/proposals/table-seg.js";
import { partKey, tplOf } from "../../domain/templates/part_catalog.js";
import { loadTocContent } from "../../domain/templates/toc_templates.js";
import { uid } from "../../repositories/proposals.js";
import { chosenVertical, composedItems, flowOf, generatedTemplates, submitStagedComposition, templateParts } from "../layout-compose.js";
import { withRequirementSummary } from "../requirement-summary.js";
import { syncSolutionPart } from "../solution-sets.js";
import { improvementSource } from "./improvement.js";
const baseId = (template) => template?.dss?.base || template?.id;
const currentTemplate = (p) => baseId(tplOf(p.layoutPlan?.tpl || p.chat.plan?.tpl));
export function alternateCompositions(p) {
  const current = currentTemplate(p);
  return generatedTemplates(p).filter((t) => baseId(t) !== current).map((t) => ({ id: baseId(t), name: t.name, parts: flowOf(t, p).map((part) => part.name) }));
}
const creation = /^(?:(?:아래|다음|위|기존|같은|동일한)\s*(?:고객\s*)?(?:요구사항|내용|조건)(?:을\s*바탕으로|을\s*기준으로|으로|에\s*맞춰)\s*)?(?:제안서|PPT)(?:를|을)?\s*(?:다시\s+|새로\s+)?(?:만들어|작성해|생성해|제작해)\s*(?:주세요|줘요?)[.:。：\s]*/i;
const rebuild = /^(?:(?:지금|방금|아까|같은|기존)\s*(?:내용|조건|요구사항|제안서|PPT)?(?:으로|을|를)?\s*)?(?:다시|새로)\s*(?:만들어|작성해|생성해|제작해)\s*(?:주세요|줘요?)[.!。\s]*$/i;
const comparable = (text) => text.trim().replace(creation, "").normalize("NFKC").replace(/\s+/g, " ").trim();
const textWithTags = (segs) => segsText(segs.map((s) => s.ref ? { t: "@{" + s.ref + "}" } : s));
export function reusesRequirements(p, text, segs) {
  if (!text) return false;
  if (rebuild.test(text)) return true;
  const saved = p.req.free || [];
  const tagged = segs.some((s) => s.ref);
  const content = comparable(tagged ? textWithTags(segs) : text);
  return !content || content === comparable(tagged ? textWithTags(saved) : segsText(saved));
}
export async function startRecomposition(p, selection, signal) {
  await loadTocContent();
  signal?.throwIfAborted();
  const source = improvementSource(p);
  const choices = generatedTemplates(p);
  const current = currentTemplate(p);
  const choice = selection ? choices.find((t) => baseId(t) === selection && selection !== current) : choices.find((t) => baseId(t) === current) || choices.find((t) => baseId(t) === "basic") || choices[0];
  if (!choice) throw new Error("선택할 수 있는 레이아웃 구성이 없어요.");
  const summary = compositionRequirementContext(p) || p.chat.plan?.reference || compositionRequirementContext(await withRequirementSummary(p, { signal }));
  signal?.throwIfAborted();
  const vertical = chosenVertical(p);
  const made = vertical && templateParts(p, choice.id, vertical);
  if (!summary || !made) throw new Error("요구사항과 선택한 레이아웃 구성을 준비하지 못했어요.");
  const layoutPlan = { tpl: choice.id, vertical };
  const exemplars = new Map(made.parts.map(({ id, exemplar }) => [id, exemplar]));
  const parts = made.parts.map(({ exemplar, ...part }) => partKey(part) === "sol" ? { ...part, agent: { ...part.agent, solutionSets: true } } : part);
  const todo = parts.filter((part) => !part.agent?.solutionSets);
  const { snap, spacePlan } = await submitStagedComposition({ ...p, parts, layoutPlan }, summary, todo, (part) => exemplars.get(part.id), { prepareSpaces: true });
  const backgrounds = Object.fromEntries(parts.map(({ id }) => [id, exemplars.get(id).map(({ f, ov }) => ({ f, ov: { bg: ov?.bg } }))]));
  return { snap, job: { id: snap.id, kind: "recompose", source, layoutPlan, parts, backgrounds, ...spacePlan ? { spacePlan } : {}, ...p.chat.plan?.reference === summary ? { reference: summary } : {} } };
}
export function applyRecomposition(p, job, result) {
  if (!result?.parts || result.failed?.length) throw new Error("선택한 레이아웃 구성을 완료하지 못했어요. 다시 시도해 주세요.");
  const plan = job.spacePlan ? { ...p, spacePlan: job.spacePlan } : p;
  const parts = job.parts.map((part) => {
    if (part.agent?.solutionSets) return { ...part };
    const output = result.parts.find((s) => s.id === part.id)?.layouts;
    if (!output || output.some((x) => x.status === "error") || part.deck && !output.length) {
      throw new Error("선택한 레이아웃 구성을 완료하지 못했어요. 다시 시도해 주세요.");
    }
    const layouts = composedItems(plan, output, job.backgrounds?.[part.id] || part.layouts);
    if (layouts.length !== output.length) throw new Error("선택한 레이아웃 구성을 완료하지 못했어요. 다시 시도해 주세요.");
    const goal = part.deck ? "" : result.plan?.parts?.find((s) => s.id === part.id)?.message;
    return { ...part, layouts, ...goal ? { goal: String(goal).slice(0, 200) } : {} };
  });
  const composed = { ...plan, parts, layoutPlan: job.layoutPlan };
  for (const part of parts.filter((part2) => part2.agent?.solutionSets)) syncSolutionPart(composed, part, uid);
  if (!parts.some((p2) => !p2.deck && p2.layouts.length)) throw new Error("구성된 본문 레이아웃이 없어요. 다시 시도해 주세요.");
  return parts;
}
