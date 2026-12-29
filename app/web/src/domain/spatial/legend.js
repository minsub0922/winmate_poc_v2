import { SPATIAL_HTML, spatialLegendGeometry, spatialRowSlots } from "../templates/spatial-layouts.js";
import { wrapLegendText } from "./legend-text.js";
const prototypes = /* @__PURE__ */ new WeakMap();
export function applySpatialLegend(root, rows, textOverrides = {}) {
  if (!root?.hasAttribute("data-spatial-template") || !Array.isArray(rows)) return;
  let base = prototypes.get(root);
  if (!base) {
    const card = root.querySelector('[data-spatial-card="0"]'), name = root.querySelector('[data-tb="3"]'), desc = root.querySelector('[data-tb="4"]');
    if (!card || !name || !desc) return;
    let last = root.querySelector('[data-spatial-card="5"]');
    if (!last) {
      const authored = root.ownerDocument.createElement("template");
      authored.innerHTML = SPATIAL_HTML["L_SPATIAL_" + root.getAttribute("data-spatial-template").toUpperCase()] || "";
      last = authored.content.querySelector('[data-spatial-card="5"]') || card;
    }
    const px = (el, prop) => parseFloat(el.style[prop]) || 0;
    base = { card: card.cloneNode(true), name: name.cloneNode(true), desc: desc.cloneNode(true), box: { x: px(card, "left"), y: px(card, "top"), w: px(card, "width"), h: px(last, "top") + px(last, "height") - px(card, "top") + 10 }, nameX: px(name, "left") - px(card, "left"), nameY: px(name, "top") - px(card, "top"), descX: px(desc, "left") - px(card, "left") };
    prototypes.set(root, base);
  }
  const geometry = spatialLegendGeometry(rows.length, base.box);
  const existing = [...root.querySelectorAll("[data-spatial-card]")];
  for (const card of existing) {
    const i = Number(card.getAttribute("data-spatial-card"));
    if (i < rows.length) continue;
    const { nameTb, descTb } = spatialRowSlots(i);
    root.querySelector(`[data-tb="${nameTb}"]`)?.remove();
    root.querySelector(`[data-tb="${descTb}"]`)?.remove();
    card.remove();
  }
  const ensure = (selector, prototype, attr, id) => {
    let el = root.querySelector(selector);
    if (!el) {
      el = prototype.cloneNode(true);
      el.setAttribute(attr, String(id));
      root.appendChild(el);
    }
    return el;
  };
  rows.forEach((row, i) => {
    const g = geometry[i];
    const card = ensure(`[data-spatial-card="${i}"]`, base.card, "data-spatial-card", i);
    const name = ensure(`[data-tb="${g.nameTb}"]`, base.name, "data-tb", g.nameTb);
    const desc = ensure(`[data-tb="${g.descTb}"]`, base.desc, "data-tb", g.descTb);
    Object.assign(card.style, { display: "block", left: g.x + "px", top: g.y + "px", width: g.w + "px", height: g.h + "px" });
    const number = card.querySelector("[data-spatial-number]");
    if (number) {
      number.setAttribute("data-spatial-number", String(i));
      number.textContent = String(row.number ?? i + 1).padStart(2, "0");
    }
    const place = (el, prototype, x, y, size, height) => Object.assign(el.style, { display: "block", left: g.x + x + "px", top: g.y + y + "px", width: Math.max(1, g.w - x) + "px", fontSize: Math.min(parseFloat(prototype.style.fontSize) || size, size) + "px", lineHeight: "1.35", minHeight: "0px", maxHeight: height + "px", overflow: "hidden", overflowWrap: "anywhere" });
    const nameY = base.nameY, descY = Math.max(nameY + 16, g.descY);
    place(name, base.name, base.nameX, nameY, g.nameSize, Math.min(descY - nameY, 22));
    place(desc, base.desc, base.descX, descY, g.descSize, Math.max(0, g.h - descY));
    desc.style.whiteSpace = "normal";
    if (!Object.hasOwn(textOverrides, String(g.nameTb))) name.textContent = row.name || row.room?.name || "";
    if (!Object.hasOwn(textOverrides, String(g.descTb))) desc.textContent = row.summary || "";
    wrapLegendText(name, { maxHeight: Math.min(descY - nameY, 22) });
    wrapLegendText(desc, { maxHeight: Math.max(0, g.h - descY) });
  });
  root.__spatialLegendGeometry = geometry;
  return geometry;
}
