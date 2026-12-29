import { loadBg } from "./packs.js";
// 큰 칸에 새로 넣는 사진의 최소 크기. 이미 놓인 사진은 작아도 늘 그대로 그린다 — 우리 사진 자료에는 칸보다 작은 것이 많다
// (3,754장 가운데 640×720 칸을 다 채우는 것은 347장). 그래서 칸의 절반 크기까지 받고, 크기를 모르는 사진은 거르지 않는다.
const LARGE_IMAGE_AREA = 1280 * 720 / 4;
const ENOUGH = .5;
export const BACKGROUND_SIZE = { w: 1280, h: 720 };
export const LOW_IMAGE_RESOLUTION = "이 칸에 넣기에는 이미지 해상도가 낮아요.";
export function minimumPhotoSize(slot) {
  if (!slot || ["icon", "logo", "plan", "aerial"].includes(slot.kind) || !(slot.w * slot.h >= LARGE_IMAGE_AREA)) return null;
  return { w: Math.ceil(slot.w * ENOUGH), h: Math.ceil(slot.h * ENOUGH) };
}
export function imageMeetsResolution(image, slot) {
  const minimum = minimumPhotoSize(slot);
  if (!minimum) return true;
  if (!image) return false; // 읽지 못한 사진
  const { w, h } = image.value || image.generatedValue || image;
  return !w || !h || w >= minimum.w && h >= minimum.h;
}
export function layoutImageSize(element) {
  const size = (node, axis) => {
    const style = node.style[axis];
    if (style?.endsWith("px")) return parseFloat(style);
    const rendered = axis === "width" ? node.offsetWidth : node.offsetHeight;
    if (rendered) return rendered;
    if (style?.endsWith("%") && node.parentElement) return parseFloat(style) / 100 * size(node.parentElement, axis);
    return Number(node.getAttribute(axis)) || 0;
  };
  return { w: size(element, "width"), h: size(element, "height") };
}
export async function measurePhoto(src) {
  if (!src) return null;
  const url = await loadBg(src);
  if (!url) return null;
  const image = new Image();
  image.src = /^(?:img|lib|assets)\//.test(url) ? "/" + url : url;
  try {
    await image.decode();
    return { w: image.naturalWidth, h: image.naturalHeight };
  } catch {
    return null;
  }
}
