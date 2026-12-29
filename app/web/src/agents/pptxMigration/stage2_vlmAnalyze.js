import { PARTS } from "../../domain/proposals/parts.js";
import { fromPercent, inSlide } from "../../utils/coordinateConverter.js";
export function asDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
export async function cropOriginal(original, box) {
  if (!original || ![box.x, box.y, box.w, box.h].every(Number.isFinite)) return null;
  box = inSlide(box);
  if (box.w < 0.25 || box.h < 0.25) return null;
  const bitmap = await createImageBitmap(original);
  try {
    const { x, y, w, h } = fromPercent(box, bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    canvas.getContext("2d").drawImage(bitmap, x, y, w, h, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } finally {
    bitmap.close();
  }
}
export async function overlayImage(original) {
  const bitmap = await createImageBitmap(original);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  try {
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88)) || original;
  } finally {
    bitmap.close();
  }
}
async function drawMarks(original, elements) {
  const bitmap = await createImageBitmap(original);
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(1920, bitmap.width);
  canvas.height = Math.round(canvas.width * bitmap.height / bitmap.width);
  const g = canvas.getContext("2d");
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  g.font = "bold 16px sans-serif";
  for (const element of elements) {
    const { x, y, w, h } = fromPercent(element.box, canvas.width, canvas.height);
    g.strokeStyle = "#cf117b";
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.fillStyle = "#cf117b";
    g.fillRect(x, y, g.measureText(element.id).width + 8, 20);
    g.fillStyle = "#fff";
    g.fillText(element.id, x + 4, y + 16);
  }
  return canvas.toDataURL("image/png");
}
export async function stage2VlmAnalyze({ original, elements, request, debug }) {
  const decisions = Object.fromEntries(elements.map((element) => [element.id, { role: element.semanticRole, mode: element.type === "complex" && original ? "rasterized_fallback" : "editable" }]));
  const eligible = elements.filter((element) => element.box.w && element.box.h).slice(0, 120);
  if (original && (request || debug) && eligible.length) {
    const marked = await drawMarks(original, eligible);
    await debug?.("som", marked);
    if (request) {
      const result = await request({ task: "classify", images: [await asDataUrl(original), marked], elements: eligible, parts: Object.fromEntries(Object.entries(PARTS).map(([id, part]) => [id, part.label])) });
      if (result?.part && Object.hasOwn(PARTS, result.part)) decisions.$part = result.part;
      const byId = new Map(elements.map((element) => [element.id, element]));
      for (const item of result?.elements || []) {
        const element = decisions[item.id];
        if (!element) continue;
        if (["title", "subtitle", "body", "kpi_card", "footer", "logo", "background"].includes(item.role)) element.role = item.role;
        if (byId.get(item.id)?.type === "complex" && item.mode === "rasterized_fallback") element.mode = item.mode;
        if (byId.get(item.id)?.complexity === "vector" && item.mode === "editable") element.mode = item.mode;
      }
    }
  }
  return decisions;
}
