import { fetchResource } from "../../api/client.js";
const assetPattern = /(?:blob:|\/api\/account-data\/blobs\/)[^"'\s<>)]+|data:image\/[\w.+-]+;base64,[\w+/=]+/gi;
const referencePattern = /wm-sheet-image:\d+\b/g;
function parse(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  return template;
}
export function sanitizeLayoutMarkup(html) {
  if (typeof html !== "string" || typeof document === "undefined") return "";
  const template = parse(html);
  template.content.querySelectorAll("script,iframe,object,embed,link,base,form,meta,style,template,foreignObject,animate,animateMotion,animateTransform,set").forEach((el) => el.remove());
  for (const el of template.content.querySelectorAll("*")) {
    for (const { name, value } of [...el.attributes]) {
      const url = value.replace(/[\u0000-\u0020]/g, "");
      if (/^on/i.test(name) || ["srcdoc", "contenteditable", "srcset", "action", "formaction", "ping"].includes(name) || ["src", "href", "xlink:href", "poster"].includes(name) && /^(?:(?:javascript|vbscript):|data:(?!image\/))/i.test(url)) el.removeAttribute(name);
    }
  }
  return template.innerHTML;
}
const attributes = (root) => [root, ...root.querySelectorAll("*")].flatMap((el) => [...el.attributes]);
export function appendLayoutForeground(root, el) {
  const front = Math.max(0, ...[...root.children].map((sibling) => Number(getComputedStyle(sibling).zIndex) || 0));
  el.style.zIndex = String(front + 1);
  el.setAttribute("data-layout-foreground", "");
  root.appendChild(el);
}
export async function storeEditedLayout(html, previous, storeImage, resolveImage) {
  const template = parse(sanitizeLayoutMarkup(html));
  const root = template.content.firstElementChild;
  if (!root) throw new Error("수정한 레이아웃을 읽지 못했어요.");
  const urls = new Set(attributes(root).flatMap((attr) => (attr.value.match(assetPattern) || []).filter((url) => !url.startsWith("data:") || url.length > 1024)));
  const oldImages = new Map(Object.values(previous || {}).map((src) => [resolveImage(src), src]));
  const entries = await Promise.all([...urls].map(async (url, i) => {
    let src = oldImages.get(url);
    if (!src) {
      const response = await fetchResource(url);
      if (!response.ok) throw new Error("레이아웃의 이미지를 읽지 못했어요.");
      const blob = await response.blob();
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      src = await storeImage(data);
    }
    return { url, ref: "wm-sheet-image:" + i, src };
  }));
  const byUrl = new Map(entries.map(({ url, ref }) => [url, ref]));
  for (const attr of attributes(root)) {
    const next = attr.value.replace(assetPattern, (url) => byUrl.get(url) || url);
    if (next !== attr.value) attr.value = next;
  }
  return { html: template.innerHTML, images: Object.fromEntries(entries.map(({ ref, src }) => [ref, src])) };
}
export function restoreEditedLayoutImages(root, images, resolveImage) {
  if (!images || !Object.keys(images).length) return;
  for (const attr of attributes(root)) {
    if (!attr.value.includes("wm-sheet-image:")) continue;
    attr.value = attr.value.replace(referencePattern, (ref) => {
      const src = Object.hasOwn(images, ref) && typeof images[ref] === "string" ? resolveImage(images[ref]) : "";
      if (/^data:image\/[\w.+-]+;base64,[\w+/=]+$/i.test(src || "")) return src;
      return /^(?:blob:|\/api\/account-data\/blobs\/)[\w.:/%?=&-]+$/i.test(src || "") ? src : "";
    });
  }
}
