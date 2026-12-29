import { SUMMARY_SECTIONS, currentRequirementSummary, requirementSources, savedRequirementSummary } from "./requirement-summary.js";
const kinds = { fact: "원문 사실", inference: "해석·제안", question: "확인 질문" };
export function compositionRequirementContext(proposal, fileText) {
  const result = savedRequirementSummary(proposal);
  if (!result) return null;
  const context = { source_key: result.source_key, overview: result.summary.overview, sections: Object.fromEntries(SUMMARY_SECTIONS.map(([key]) => [key, result.summary[key] || []])), sources: result.sources.filter((row) => row && typeof row === "object").map((row) => Object.fromEntries(["id", "label", "kind", "partial"].filter((key) => key in row).map((key) => [key, row[key]]))), coverage: result.coverage };
  const important = /\d[\d,.]*(?:\s*[억만천백십]\s*\d*)*\s*(?:진료과|명|곳|대|개|층|교대|주|개월|일|시간|%|원|㎡)|승인|시범\s*운영|파일럿|도입\s*조건/g;
  const conditions = requirementSources(proposal, fileText).filter((source) => ["customer", "attachment"].includes(source.kind)).flatMap((source) => [...new Set(source.text.split(/\r?\n|(?<=[.!?。])\s+/).flatMap((line) => {
    const quote = line.trim();
    const matches = [...quote.matchAll(important)];
    if (!matches.length) return [];
    if (quote.length <= 240) return [quote];
    return matches.map((match) => quote.slice(Math.max(0, match.index - 90), match.index + match[0].length + 80).trim().slice(0, 240));
  }))].map((quote) => ({ source_id: source.id, quote }))).slice(0, 60);
  if (conditions.length) context.source_conditions = conditions;
  if (!currentRequirementSummary(proposal)) context.stale = true;
  return context;
}
export function compositionProposal(proposal, context) {
  if (!context) throw Object.assign(new Error("고객 요구사항 요약을 완료한 뒤 다시 시도해 주세요."), { code: "summary_failed" });
  const lines = [`개요 [${kinds[context.overview.kind] || context.overview.kind}]: ${context.overview.text}`];
  for (const [key, label] of SUMMARY_SECTIONS) {
    for (const row of context.sections[key] || []) lines.push(`${label} [${kinds[row.kind] || row.kind}]: ${row.text}`);
  }
  const form = proposal.req?.form || {};
  return { ...proposal, req: { free: [{ t: lines.join("\n") }], files: [], form: { project: form.project || proposal.title || "", customer: form.customer || proposal.customer || "", target: form.target || "", note: "", keymen: [] } } };
}
