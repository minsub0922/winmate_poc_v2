const contexts = /* @__PURE__ */ new WeakMap();
export function legendTextHeight(text, width, fontSize, document, weight = 400, family = "'Noto Sans KR',sans-serif") {
  let context = contexts.get(document);
  if (!context) {
    context = document.createElement("canvas").getContext("2d");
    contexts.set(document, context);
  }
  context.font = `${weight} ${fontSize}px ${family}`;
  const limit = Math.max(1, width - 2), words = String(text || "").trim().split(/\s+/).filter(Boolean);
  let lines = words.length ? 1 : 0, line = "";
  for (const word of words) {
    if (context.measureText(line ? line + " " + word : word).width <= limit) {
      line = line ? line + " " + word : word;
      continue;
    }
    if (line) {
      lines++;
      line = "";
    }
    for (const char of word) {
      if (line && context.measureText(line + char).width > limit) {
        lines++;
        line = char;
      } else line += char;
    }
  }
  return lines ? Math.ceil(lines * fontSize * 1.4) + 1 : 0;
}
export function wrapLegendText(el, { width, fontSize, maxHeight, family, weight } = {}) {
  if (!el) return 0;
  width ??= parseFloat(el.style.width) || 238;
  fontSize ??= parseFloat(el.style.fontSize) || 14;
  family ||= el.closest('[style*="font-family"]')?.style.fontFamily || "'Noto Sans KR',sans-serif";
  weight ||= parseInt(el.style.fontWeight) || 400;
  let height = legendTextHeight(el.textContent, width, fontSize, el.ownerDocument, weight, family);
  while (maxHeight > 0 && height > maxHeight && fontSize > 7) {
    fontSize -= 0.5;
    height = legendTextHeight(el.textContent, width, fontSize, el.ownerDocument, weight, family);
  }
  Object.assign(el.style, { whiteSpace: "normal", wordBreak: "keep-all", overflowWrap: "anywhere", textOverflow: "clip", overflow: "visible", height: "auto", minHeight: "0px", maxHeight: "none", lineHeight: "1.4", fontSize: fontSize + "px" });
  el.style.removeProperty("-webkit-line-clamp");
  return height;
}
/** 지금 크기로 한 줄에 다 들어가는가 — 들어가면 장이 정한 크기를 건드리지 않는다 */
const fitsOneLine = (el) => {
  const size = parseFloat(el.style.fontSize) || 14, family = el.style.fontFamily || el.closest('[style*="font-family"]')?.style.fontFamily || "'Noto Sans KR',sans-serif";
  return legendTextHeight(el.textContent, parseFloat(el.style.width) || 238, size, el.ownerDocument, parseInt(el.style.fontWeight) || 400, family) <= Math.ceil(size * 1.4) + 1;
};
export function wrapSideLegend(root, rows) {
  const names = rows.map((r) => root.querySelector(`[data-tb="${r.nameTb}"]`));
  rows.forEach((row, i) => {
    const name = names[i], desc = root.querySelector(`[data-tb="${row.descTb}"]`);
    if (!name || !desc) return;
    const y = parseFloat(name.style.top), dy = parseFloat(desc.style.top), next = names[i + 1];
    const sameColumn = next && Math.abs(parseFloat(next.style.left) - parseFloat(name.style.left)) < 1;
    const available = Math.max(12, (sameColumn ? parseFloat(next.style.top) - 3 : 648) - dy);
    if (!fitsOneLine(name)) wrapLegendText(name, { maxHeight: Math.max(14, dy - y), weight: 800 });
    if (!fitsOneLine(desc)) wrapLegendText(desc, { maxHeight: available });
  });
}
