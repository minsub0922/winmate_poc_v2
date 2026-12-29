import React, { useLayoutEffect, useRef } from "react";
import { hasPlaceholder } from "./placeholders.js";
const blankPixel = /^data:image\/gif;base64,R0lGODlhAQAB|(?:^|\/)blank\.png(?:[?#]|$)/i;
export function hasLayoutImage(el) {
  const picture = el.matches("img") ? el : el.querySelector("img");
  const src = picture?.getAttribute("data-fill") || picture?.getAttribute("src");
  return !!src?.trim() && !blankPixel.test(src);
}
export function isVisibleOmission(el, slot) {
  if (!slot || !el?.getClientRects().length || el.matches('[data-tb]:is([data-fix="fixed"],[data-fix="section"])')) return false;
  if (getComputedStyle(el).visibility !== "visible" || el.closest(".birdseye-live-on [data-spatial-readonly]")) return false;
  if (!slot.checkContent) return true;
  if (slot.key.startsWith("i")) return !hasLayoutImage(el);
  return !el.textContent.trim() || hasPlaceholder(el.textContent.trim());
}
export function LayoutOmissionBorders({ host, slots }) {
  const layer = useRef(null);
  useLayoutEffect(() => {
    const source = host.current, overlay = layer.current;
    if (!source || !overlay) return;
    let frame;
    const draw = () => {
      const bounds = overlay.getBoundingClientRect();
      const scale = source.getBoundingClientRect().width / 1280;
      const borders = document.createDocumentFragment();
      for (const slot of slots) {
        const { key } = slot;
        const image = key.startsWith("i"), id = key.slice(1);
        const legacyImage = image && /^t\d+$/.test(id);
        const attribute = image && !legacyImage ? "data-img" : "data-tb";
        const el = source.querySelector(`[${attribute}="${CSS.escape(legacyImage ? id.slice(1) : id)}"]`);
        if (!isVisibleOmission(el, slot)) continue;
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        const line = (parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2 || 18) * scale;
        const border = document.createElement("span");
        border.dataset.omittedSlot = key;
        Object.assign(border.style, { left: box.left - bounds.left + "px", top: box.top - bounds.top + "px", width: (box.width || line) + "px", height: (box.height || line) + "px" });
        borders.append(border);
      }
      overlay.replaceChildren(borders);
    };
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const mutations = new MutationObserver(refresh);
    mutations.observe(source, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["style", "class", "hidden", "src", "data-fill"] });
    const resize = new ResizeObserver(refresh);
    resize.observe(overlay);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize.disconnect();
    };
  }, [host, slots]);
  return <div ref={layer} className="layout-omission-layer" aria-hidden="true" />;
}
