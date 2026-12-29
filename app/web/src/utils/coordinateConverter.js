export const EMU_PER_INCH = 914400;
export const SLIDE_SIZE = Object.freeze({ aspectRatio: "16:9", baseWidth: 1920, baseHeight: 1080 });
export const DOM_SIZE = Object.freeze({ width: 1280, height: 720 });
export const WIDE_INCHES = Object.freeze({ width: 40 / 3, height: 7.5 });
export const DOM_PX_PER_INCH = DOM_SIZE.width / WIDE_INCHES.width;
function mapBox(box, xScale, yScale) {
  return { x: box.x * xScale, y: box.y * yScale, w: box.w * xScale, h: box.h * yScale };
}
export function toPercent(box, width, height) {
  if (!(width > 0 && height > 0)) throw new RangeError("Invalid slide dimensions");
  return mapBox(box, 100 / width, 100 / height);
}
export function fromPercent(box, width, height) {
  return mapBox(box, width / 100, height / 100);
}
export const emuToPercent = (box, emuWidth, emuHeight) => toPercent(box, emuWidth, emuHeight);
export const percentToEmu = (box, emuWidth, emuHeight) => fromPercent(box, emuWidth, emuHeight);
export const percentToInches = (box) => fromPercent(box, WIDE_INCHES.width, WIDE_INCHES.height);
export const percentToDom = (box) => fromPercent(box, DOM_SIZE.width, DOM_SIZE.height);
export function inSlide({ x, y, w, h }) {
  const clamp = (value) => Math.min(100, Math.max(0, value));
  const left = clamp(x), top = clamp(y);
  return { x: left, y: top, w: Math.max(0, clamp(x + w) - left), h: Math.max(0, clamp(y + h) - top) };
}
