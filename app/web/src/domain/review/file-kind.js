export const ACCEPT = ".pptx,.ppt,.pdf,.docx,.txt,.md,.json";
export function fileKind(name) {
  const ext = String(name || '').toLowerCase().split('.').pop();
  if (ext === "pptx" || ext === "ppt") return "pptx";
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx') return 'docx';
  if (ext === "txt" || ext === "md" || ext === "json") return "txt";
  if (ext === "doc" || ext === "key" || ext === "hwp") return "legacy";
  return 'other';
}
export const KIND_LABEL = { pptx: 'PowerPoint', pdf: 'PDF', docx: 'Word', txt: '텍스트' };
export const layoutDocumentKind = (name) => /\.(?:pptx|potx|ppsx|pptm)$/i.test(name || "") ? "pptx" : /\.pdf$/i.test(name || "") ? "pdf" : "";

export function isFooter(b) {
  if (!b || !b.text) return false;
  if (b.ph && /sldNum|ftr|dt/.test(b.ph)) return true;
  return b.y > 0.88 && b.h < 0.1 && b.chars < 90;
}
