export const DEFAULT_PROPOSAL_FONT = "samsung-ss-mixed";
export const SAMSUNG_BODY = "Samsung SS Body KR";
const SAMSUNG_HEAD = "Samsung SS Head KR";
const HEAD_ROLES = /* @__PURE__ */ new Set(["title", "heading", "subheading", "cover", "display"]);
export const PROPOSAL_FONTS = [[DEFAULT_PROPOSAL_FONT, "Samsung SS (Head + Body)"], [SAMSUNG_BODY, SAMSUNG_BODY], [SAMSUNG_HEAD, SAMSUNG_HEAD], ["Noto Sans KR", "Noto Sans KR"], ["Malgun Gothic", "맑은 고딕"], ["SamsungOne", "SamsungOne (사내 PC)"]];
export function applyProposalFont(html) {
  if (/^\s*<[^>]+\bdata-keep-font\b/.test(html)) return html;
  // 사내 글꼴이 없는 PC 에서는 장이 원래 쓰던 글꼴(제목 · 숫자의 Manrope 포함) 그대로 보인다
  const chosen = `var(--proposal-text-font, var(--proposal-font, ${SAMSUNG_BODY}))`;
  const family = `${chosen}, Noto Sans KR`;
  const familyIn = (css) => /\bfont-family\s*:\s*([^;]+)/i.exec(css)?.[1].trim() || /\bfont\s*:[^;]*?(?:px|em|%)(?:\/[\d.]+)?\s+([^;]+)/i.exec(css)?.[1].trim();
  const sheetFamily = familyIn(/^\s*<[^>]*?\sstyle=(["'])(.*?)\1/s.exec(html)?.[2] || "") || "Noto Sans KR"; // 제목에 글꼴이 따로 없으면 장의 글꼴
  return html.replace(/<[a-z][\w:-]*(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, (tag) => {
    const style = /\sstyle=(["'])(.*?)\1/s.exec(tag);
    const css = style?.[2] || "";
    const role = /\sdata-type-role=["']([^"']+)["']/.exec(tag)?.[1];
    const heading = role ? HEAD_ROLES.has(role) : /^<h[1-6]\b/i.test(tag) || /\sdata-tb=/.test(tag) && Number(/(?:^|;)\s*font-size:\s*(\d+(?:\.\d+)?)px/i.exec(css)?.[1]) >= 24;
    const own = familyIn(css) || sheetFamily;
    let updated = css.replace(/(\bfont(?:-family)?\s*:\s*[^;]*?)('Noto Sans KR'|"Noto Sans KR"|&quot;Noto Sans KR&quot;|Noto Sans KR)/gi, (_, declaration) => declaration + family);
    if (heading) updated += `;--proposal-text-font: var(--proposal-font, ${SAMSUNG_HEAD});font-family: ${chosen}, ${own}`;
    if (updated === css) return tag;
    return style ? tag.replace(style[0], ` style=${style[1]}${updated}${style[1]}`) : tag.replace(/>$/, ` style="${updated}">`);
  });
}
let installed;
/** 이 PC 에 사내 글꼴이 있는가 — 같은 글자를 두 가지 대체 글꼴로 재어 폭이 같으면 있는 것이다 */
export function proposalFontInstalled() {
  if (installed != null || typeof document === "undefined") return !!installed;
  const context = document.createElement("canvas").getContext("2d");
  const width = (fallback) => { context.font = `40px "${SAMSUNG_BODY}", ${fallback}`; return context.measureText("삼성 Winmate 0123").width; };
  installed = !!context && width("monospace") === width("serif");
  return installed;
}
/** 내보내기에서 처음 골라 둘 글꼴 — 사내 글꼴이 없는 PC 에서는 받은 파일이 다른 글꼴로 바뀌어 열리므로 Noto Sans KR */
export const initialProposalFont = () => proposalFontInstalled() ? DEFAULT_PROPOSAL_FONT : "Noto Sans KR";
export function isSamsungSSFont(family) {
  return family === SAMSUNG_BODY || family === SAMSUNG_HEAD;
}
export function proposalBodyFont(font) {
  return font === DEFAULT_PROPOSAL_FONT ? SAMSUNG_BODY : font;
}
export function exportFontStyle(family, weight = 400, bold = weight >= 600) {
  if (!isSamsungSSFont(family)) return { fontFace: family, bold };
  const style = bold ? "Bold" : weight <= 300 ? "Light" : family === SAMSUNG_HEAD && weight === 500 ? "Medium" : "Regular";
  return { fontFace: family + " " + style, bold: false };
}
