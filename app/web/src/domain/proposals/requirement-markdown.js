import { applyExtractedForm, editableFreeSegments, FORM_FIELDS } from "./requirement-form.js";
import { uid } from "./id.js";
export function projectAttachmentBody(choices, records, { title = "", free = [], validRef, append = false } = {}) {
  const projected = { title, customer: "", req: { free: append ? [] : structuredClone(free), form: {}, files: records }, ctx: { products: [], solutions: [], cases: [] } };
  for (const choice of choices) applyExtractedForm(projected, choice, { overwrite: false, uid, validRef, mentionSegments: append ? free : void 0 });
  const segments = requirementRichSegments(projected.req);
  const form = projected.req.form;
  if (append && free.some((segment) => segment.ref || segment.t?.trim())) {
    const details = form.detailsSegs || (form.details ? [{ t: form.details }] : []);
    form.detailsSegs = [...structuredClone(free), ...details.length ? [{ t: "\n\n" }, ...details] : []];
    form.details = form.detailsSegs.map((segment) => segment.t ?? (segment.ref ? "@" + segment.ref : "")).join("");
  }
  return { segments, form, customer: projected.customer, title: projected.title };
}
export function stripAttachmentMetadata(value, files = []) {
  const normalize = (text) => text.replace(/\\([_\[\]().-])/g, "$1").replace(/\s+/g, " ").trim();
  const names = new Set(files.map((file) => normalize(file.name || "")).filter(Boolean));
  return String(value || "").split("\n").filter((line) => {
    const label = line.trim().replace(/^#{1,6}\s+/, "").replace(/^\[(?:필수|정보)\]\s*/, "").replace(/^(?:첨부\s*파일|첨부자료|파일명|원본\s*파일)\s*[:：]\s*/, "").replace(/^(?:\*\*|`)(.*?)(?:\*\*|`)$/, "$1");
    return !names.has(normalize(label)) && !names.has(normalize(label.replace(/[.]$/, "")));
  }).join("\n");
}
export function requirementEditorSegments(req) {
  let inSolutions = false;
  const segments = editableFreeSegments(req).flatMap((segment) => {
    if (!segment.t || segment.link) return inSolutions ? [] : [segment];
    const lines = segment.t.split(/(?<=\n)/).filter((line) => {
      const heading = line.trim().replace(/^#{1,6}\s+/, "");
      if (/^DSS\s*·\s*솔루션\s*·\s*서비스$/.test(heading)) {
        inSolutions = true;
        return false;
      }
      if (inSolutions && (FORM_FIELDS.some(([, label]) => heading === label) || ["제작자 의견", "사업 배경·상세 정보", "DSS · 제품·디바이스", "키맨"].includes(heading) || /^#{1,6}\s+/.test(line.trim()) || / 요구사항$/.test(heading))) inSolutions = false;
      return !inSolutions;
    });
    return lines.length ? [{ ...segment, t: lines.join("") }] : [];
  });
  return segments.map((segment) => segment.t && !segment.link ? { ...segment, t: stripAttachmentMetadata(segment.t, req.files) } : segment);
}
function restoreOriginalTables(segments, req) {
  if (req.freeMode === "free") return segments;
  const compact = (value) => value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, "");
  const tables = (req.files || []).flatMap((file) => [...(file.text || "").matchAll(/<table\b[\s\S]*?<\/table>/gi)].map((match) => ({ html: match[0], used: false, plain: compact(match[0].replace(/<br\s*\/?>/gi, "\n").replace(/<\/t[dh]\s*>/gi, " | ").replace(/<[^>]+>/g, "")) })));
  return segments.map((segment) => {
    if (!segment.t || segment.link || /<table\b/i.test(segment.t)) return segment;
    const text = segment.t.split(/\n(?:[ \t]*\n)+/).map((block) => {
      const probe = compact(block.replace(/^\s*\[(?:필수|정보|금지|조건)\]\s*/, ""));
      if (!block.includes("|") || probe.length < 15) return block;
      const original = tables.find((table) => table.plain.includes(probe));
      if (!original) return block;
      if (original.used) return "";
      original.used = true;
      return "\n\n" + original.html + "\n\n";
    }).join("\n\n");
    return { ...segment, t: text };
  });
}
export function requirementRichSegments(req) {
  const headings = /* @__PURE__ */ new Set([...FORM_FIELDS.map(([, label]) => label), "사업 배경·상세 정보", "DSS · 제품·디바이스", "제작자 의견", "키맨"]);
  return restoreOriginalTables(requirementEditorSegments(req), req).map((segment) => {
    if (!segment.t || segment.link) return segment;
    let text = segment.t;
    const label = text.endsWith("\n") ? text.slice(0, -1) : "";
    if (req.freeMode !== "free" && (headings.has(label) || /^[^\n]+ 요구사항$/.test(label))) text = "## " + label + "\n\n";
    return { ...segment, t: cleanRequirementMarkdown(text) };
  });
}
export const requirementMentionToken = (ref) => "" + ref + "";
export function cleanRequirementMarkdown(value) {
  return String(value || "").replace(/\[(필수|정보|제안\s*범위)\](?!\s*\(|\[)[ \t]*/g, "").replace(/\[(금지|조건|조건부|기존·참고|제외·미선택)\](?!\s*\(|\[)[ \t]*/g, "$1: ").replace(/^• /gm, "- ");
}
export function requirementMarkdown(req, refText = (ref) => ref, { inlineMentions = false } = {}) {
  const projected = req.freeMode !== "free";
  const headings = /* @__PURE__ */ new Set([...FORM_FIELDS.map(([, label]) => label), "사업 배경·상세 정보", "DSS · 제품·디바이스", "DSS · 솔루션·서비스", "제작자 의견", "키맨"]);
  const text = requirementEditorSegments(req).map((segment) => {
    if (segment.ref) return inlineMentions ? requirementMentionToken(segment.ref) : "@" + refText(segment.ref);
    if (segment.link) return segment.t || segment.link.title || segment.link.url || "";
    const value = segment.t || "";
    const label = value.endsWith("\n") ? value.slice(0, -1) : "";
    return projected && (headings.has(label) || /^[^\n]+ 요구사항$/.test(label)) ? "## " + label + "\n\n" : value;
  }).join("");
  return cleanRequirementMarkdown(text);
}
