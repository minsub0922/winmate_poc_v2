import { fetchResource } from "../api/client.js";
const MAX_SIDE = 1600;
const MAX_IMAGE_BYTES = 32 * 1048576;
const cancelled = (signal) => {
  if (signal?.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
};
const dataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});
async function analysisImage(image, signal) {
  cancelled(signal);
  let blob = image.blob;
  if (!(blob instanceof Blob)) {
    const response = await fetchResource(image.src, { signal });
    if (!response.ok) throw new Error("검토할 쪽 이미지를 읽지 못했습니다.");
    blob = await response.blob();
  }
  if (!blob.type.startsWith("image/")) throw new Error("검토할 쪽 이미지 형식이 올바르지 않습니다.");
  cancelled(signal);
  const bitmap = await createImageBitmap(blob);
  try {
    if (Math.max(bitmap.width, bitmap.height) <= MAX_SIDE && blob.size <= 1048576) {
      return image.src?.startsWith("data:image/") ? image.src : await dataUrl(blob);
    }
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    try {
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const prepared = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.84));
      if (!prepared) throw new Error("이미지 분석 입력을 준비하지 못했습니다.");
      return await dataUrl(prepared);
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    bitmap.close();
    cancelled(signal);
  }
}
export async function reviewPixelImages(doc, visible, { signal, onStep } = {}) {
  if (doc.kind === "pptx" && doc.parsing?.provider !== "winmate") return [];
  if (doc.parsing?.provider === "winmate" && !doc.images?.length) return [];
  const legacy = new Map((doc.images || []).filter((image) => image.blob instanceof Blob || image.src?.startsWith("/assets/review-examples/")).map((image) => [image.n, image]));
  const pages = visible.flatMap((unit, index) => {
    const source = unit.pageImage?.src;
    const image = typeof source === "string" && /^data:image\/(?:png|jpeg|webp);base64,/.test(source) ? { src: source } : legacy.get(unit.n);
    return image ? [{ sheet: index + 1, image }] : [];
  });
  const completePdf = doc.kind === "pdf" && (doc.parsing?.provider === "pdfjs" || doc.parsing?.page_images_requested);
  if (completePdf && pages.length !== visible.length) {
    throw new Error("PDF의 모든 쪽에서 레이아웃 화면을 만들지 못했습니다. 원본 파일을 확인하고 다시 첨부하세요.");
  }
  const result = [];
  let bytes = 0;
  for (const [index, page] of pages.entries()) {
    cancelled(signal);
    onStep?.(index + 1, pages.length);
    const data_url = await analysisImage(page.image, signal);
    bytes += Math.ceil(data_url.split(",")[1].length * 3 / 4);
    if (bytes > MAX_IMAGE_BYTES) throw Object.assign(new Error("이미지 분석 입력은 총 32MB 이하로 나눠 주세요."), { code: "review_images_too_large" });
    result.push({ sheet: page.sheet, data_url });
  }
  return result;
}
