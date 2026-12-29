import { cropOriginal } from "./stage2_vlmAnalyze.js";
import { storeImage, imgUrl } from "../../repositories/templates.js";
export function rasterControl(selection, root) {
  if (!selection || !root?.dataset.migrationOriginal) return null;
  const node = selection.closest('[data-source-mode="rasterized_fallback"],[data-source-box]') || selection.querySelector('[data-source-mode="rasterized_fallback"],[data-source-box]');
  if (!node) return null;
  const editable = node.querySelector(":scope > template[data-migration-editable]");
  if (editable) return { node, editable };
  if (!node.dataset.sourceBox) return null;
  try {
    return { node, box: JSON.parse(node.dataset.sourceBox) };
  } catch {
    return null;
  }
}
export async function toggleRaster(control, root, beforeChange) {
  const { node, editable, box } = control;
  if (editable) {
    beforeChange();
    if (editable.dataset.migrationEditable === "node") {
      const source = editable.content.firstElementChild.cloneNode(true);
      for (const property of ["left", "top", "right", "bottom", "width", "height", "translate", "zIndex"]) {
        source.style[property] = node.style[property];
      }
      node.replaceWith(source);
      return source;
    }
    node.replaceChildren(editable.content.cloneNode(true));
    node.removeAttribute("data-source-mode");
    node.removeAttribute("data-img");
    node.removeAttribute("data-kind");
    if (node.dataset.sourceTransform) node.style.transform = node.dataset.sourceTransform;
    return node;
  }
  const response = await fetch(root.dataset.migrationOriginal, { credentials: "same-origin" });
  if (!response.ok) throw new Error("원본 장표를 불러오지 못했어요.");
  const crop = await cropOriginal(await response.blob(), box);
  if (!crop) throw new Error("이 요소의 원본 영역을 읽지 못했어요.");
  const src = imgUrl(await storeImage(crop));
  if (!node.isConnected || !root.contains(node)) return null;
  beforeChange();
  const frame = document.createElement("div");
  frame.style.cssText = node.style.cssText;
  frame.style.overflow = "hidden";
  frame.dataset.sourceBox = node.dataset.sourceBox;
  frame.dataset.sourceMode = "rasterized_fallback";
  frame.dataset.kind = "photo";
  frame.dataset.img = String(Math.max(-1, ...[...root.querySelectorAll("[data-img]")].map((slot) => Number(slot.dataset.img))) + 1);
  const image = document.createElement("img");
  image.src = src;
  image.alt = node.textContent.trim().slice(0, 80) || node.querySelector("img")?.alt || "";
  image.style.cssText = "display:block;width:100%;height:100%;object-fit:fill";
  const template = document.createElement("template");
  template.dataset.migrationEditable = "node";
  template.content.append(node.cloneNode(true));
  frame.append(image, template);
  node.replaceWith(frame);
  return frame;
}
export function alignmentTargets(root, frame) {
  const area = root.getBoundingClientRect();
  const relative = (rect) => ({ x: rect.left - area.left, y: rect.top - area.top, w: rect.width, h: rect.height });
  const moving = relative(frame.getBoundingClientRect());
  const boxes = [{ x: 0, y: 0, w: area.width, h: area.height }];
  for (const node of root.querySelectorAll("[data-tb],[data-img],[data-sp]")) {
    if (node.contains(frame) || frame.contains(node)) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) boxes.push(relative(rect));
  }
  return { moving, boxes };
}
export function alignDrag({ moving, boxes }, dx, dy) {
  const nearest = (axis, size, delta) => {
    const offsets = [0, 0.5, 1].map((factor) => moving[axis] + factor * moving[size] + delta);
    let correction = 6;
    let line = null;
    for (const box of boxes) {
      for (const anchor of [box[axis], box[axis] + box[size] / 2, box[axis] + box[size]]) {
        for (const offset of offsets) {
          const diff = anchor - offset;
          if (Math.abs(diff) < Math.abs(correction)) {
            correction = diff;
            line = anchor;
          }
        }
      }
    }
    return { delta: delta + (line == null ? 0 : correction), line };
  };
  return { x: nearest("x", "w", dx), y: nearest("y", "h", dy) };
}
