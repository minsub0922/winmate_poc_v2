import { requestJson } from "../api/client.js";
import { sessionSnapshot } from "../api/session.js";
import { accountSyncStatus } from "../repositories/account-sync.js";
const TRACKED_IMAGE = /^\/(?:img\/generated-space\/[a-f0-9]{64}\.jpg|api\/account-data\/blobs\/(?:ai-image-[a-f0-9]{32}|ai-pool-[a-f0-9]{64})|img\/managed-assets\/[a-f0-9]{64})$/;
export function trackExportImages(proposal) {
  const images = /* @__PURE__ */ new Map();
  const exportId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const owner = accountSyncStatus().account;
  return { capture(src, alt, slide) {
    if (!src || /^(data|blob):/i.test(src)) return;
    const url = new URL(src, document.baseURI);
    if (url.origin !== location.origin || !TRACKED_IMAGE.test(url.pathname)) return;
    const value = [...Object.values(slide.ov?.img || {}), slide.ov?.bg].find((image) => image?.src && "/" + image.src.replace(/^\//, "") === url.pathname);
    images.set(url.pathname, { src: url.pathname, name: (value?.name || alt || "").slice(0, 150), image_type: value?.imageType || "" });
  }, async commit() {
    if (!images.size || sessionSnapshot().guest || owner !== accountSyncStatus().account) return;
    const body = JSON.stringify({ export_id: exportId, proposal, images: [...images.values()] });
    const headers = { "Content-Type": "application/json", ...owner ? { "X-WinMate-User": owner } : {} };
    const save = () => requestJson("/api/image-assets/pptx-uses", { method: "POST", headers, body, keepalive: body.length < 2e4 });
    try {
      await save();
    } catch (error) {
      if (!error.status || error.status >= 500) await save();
    }
  } };
}
export async function exportDeck(slides, options) {
  const { exportPptx } = await import("../domain/slides/export-pptx.js");
  return exportPptx(slides, options);
}
