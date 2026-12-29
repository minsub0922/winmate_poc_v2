import { attr, parseLayout, textOf } from "./layout_cleanup.js";
import { isSamsungLogoSource, LOGO_SLOT, logoMarkup, SAMSUNG_BLUE, SAMSUNG_RATIO, samsungLogoSourceColor, updateLogo } from "../slides/samsung-lettermark.js";
const BRAND = /^(?:samsung(?: electronics)?|삼성(?:전자)?)$/i;
const PROPOSER_LOGO = /^제안사\s*로고$/;
const BRAND_WORD = /(?<![\p{L}\p{N}_@/.\-])samsung(?: electronics)?(?![\p{L}\p{N}_@/\-]|\.[\p{L}\p{N}])/giu;
const TEXT_CONTAINERS = /* @__PURE__ */ new Set(["div", "span", "p", "b", "strong", "i", "em", "small", "sup", "sub", "td", "th", "h1", "h2", "h3", "li"]);
const imageLabels = (node) => ["src", "data-fill", "alt", "data-hint"].map((key) => attr(node.attrs, key));
const isLogoImage = (node) => node.name === "img" && (isSamsungLogoSource(...imageLabels(node)) || attr(node.attrs, "data-kind") === "logo" && BRAND.test(attr(node.attrs, "data-hint") || attr(node.attrs, "alt") || ""));
const ancestor = (node, predicate) => {
  for (let parent = node; parent?.tag; parent = parent.parent) if (predicate(parent)) return parent;
  return null;
};
export function markSamsungLogos(html, { brandText = true } = {}) {
  if (!html || !/samsung|삼성|제안사\s*로고/i.test(html)) return html;
  const { nodes } = parseLayout(html);
  const used = new Set(nodes.map((n) => attr(n.attrs, "data-logo-slot")).filter(Boolean));
  const counts = /* @__PURE__ */ new Map(), edits = [], converted = /* @__PURE__ */ new Set();
  const nextId = (node) => {
    const slot = ancestor(node, (n) => n.tb != null);
    const prefix = node.img != null ? "i" + node.img + "-" : slot ? "t" + slot.tb + "-" : "s";
    let i = counts.get(prefix) || 0;
    while (used.has(prefix + i)) i++;
    counts.set(prefix, i + 1);
    used.add(prefix + i);
    return prefix + i;
  };
  for (const node of nodes) {
    if (ancestor(node, (n) => converted.has(n) || n.name === "svg" || attr(n.attrs, "data-logo-slot") != null || attr(n.attrs, "data-logo-legacy-text") != null)) continue;
    if (isLogoImage(node)) {
      const slot = ancestor(node, (n) => n.img != null);
      const target = slot || node;
      edits.push([target.start, target.end, logoImageMarkup(target, nextId(target), samsungLogoSourceColor(...imageLabels(node)))]);
      converted.add(target);
      continue;
    }
    if (!TEXT_CONTAINERS.has(node.name) || attr(node.attrs, "data-brand-text") != null) continue;
    const directText = html.slice(node.openEnd, node.closeStart);
    const text = textOf(html, node);
    const proposer = PROPOSER_LOGO.test(text);
    if ((proposer || brandText && BRAND.test(text)) && !node.children.length) {
      const id = nextId(node), color = proposer ? /rgba\(255,\s*255,\s*255|#fff/i.test(node.prop("color") || "") ? "#ffffff" : SAMSUNG_BLUE : "";
      const spacing = parseFloat(node.prop("letter-spacing")) || 0;
      const width = proposer ? "min(82px,100%)" : `min(${/삼성/.test(text) ? text === "삼성" ? 2.4 : 4.2 : 4.65 + 6 * spacing}em,100%)`;
      const legacy = node.tb != null ? ' data-logo-legacy-text="' + node.tb + '"' : "";
      const explicit = proposer ? ' data-proposer-logo=""' : "";
      let tag = node.tag.replace(/\sdata-(?:tb|img|kind|hint|fix|type-role)="[^"]*"/g, "").slice(0, -1) + legacy + explicit + ">";
      if (proposer && node.prop("border")?.includes("dashed")) tag = tag.replace(/border:\s*[^;"]*dashed[^;"]*/i, "border:none");
      edits.push([node.start, node.closeStart, tag + logoMarkup(id, { text: proposer ? "SAMSUNG" : text, width, color })]);
      converted.add(node);
      continue;
    }
    if (!brandText || !/samsung/i.test(directText)) continue;
    let start = node.openEnd;
    for (const child of [...node.children, { start: node.closeStart }]) {
      const original = html.slice(start, child.start);
      const marked = original.replace(BRAND_WORD, (text2) => logoMarkup(nextId(node), { text: text2 }));
      if (marked !== original) edits.push([start, child.start, marked]);
      start = child.end;
    }
  }
  edits.sort(([a], [b]) => b - a);
  for (const [start, end, value] of edits) html = html.slice(0, start) + value + html.slice(end);
  return html;
}
export function restoreSamsungText(html) {
  if (!html?.includes("data-logo-slot")) return html;
  const edits = [];
  for (const node of parseLayout(html).nodes) {
    const id = attr(node.attrs, "data-logo-slot") || "";
    if (!/^(?:t\d+-|s)\d+$/.test(id) || node.prop("display") === "block") continue;
    const text = textOf(html, node);
    if (!BRAND.test(text)) continue;
    const parent = node.parent;
    if (parent && attr(parent.attrs, "data-proposer-logo") != null) continue;
    const slot = parent && attr(parent.attrs, "data-logo-legacy-text");
    if (slot != null) edits.push([parent.start, parent.openEnd, parent.tag.replace(/data-logo-legacy-text=/, "data-tb=")]);
    edits.push([node.start, node.end, text]);
  }
  edits.sort(([a], [b]) => b - a);
  for (const [start, end, value] of edits) html = html.slice(0, start) + value + html.slice(end);
  return html;
}
function logoImageMarkup(node, id, color) {
  const tag = node.name === "img" ? "span" : node.name;
  const width = node.prop("width") || attr(node.attrs, "width") || "4.65em";
  const height = node.prop("height") || attr(node.attrs, "height");
  const maxWidth = /^\d+(?:\.\d+)?(?:px)?$/.test(height || "") ? `min(100%,${parseFloat(height) * SAMSUNG_RATIO}px)` : "100%";
  const size = /^\d+$/.test(width) ? width + "px" : width;
  const sizeY = /^\d+$/.test(height || "") ? height + "px" : height;
  const style = `${node.css};width:${size}${sizeY ? ";height:" + sizeY : ""};display:grid;place-items:center`.replace(/"/g, "&quot;");
  const frame = node.tag.replace(/^<img\b/i, "<span").replace(/\s(?:style|src|alt|width|height|data-fill|data-img|data-tb|data-kind|data-hint|data-pid|data-fix)=(?:"[^"]*"|'[^']*')/gi, "").replace(/\s*\/?>$/, ` style="${style}">`);
  return frame + logoMarkup(id, { width: maxWidth, block: true, color }) + `</${tag}>`;
}
export function replaceSamsungLogoImage(element, slotId, color) {
  const node = parseLayout(element.outerHTML).nodes[0];
  element.outerHTML = logoImageMarkup(node, "image-" + encodeURIComponent(slotId), color);
}
function logoTextValue(value) {
  return typeof value === "object" && value != null ? String(value.html || "").replace(/<[^>]*>/g, "").trim() : String(value ?? "").trim();
}
export function restoreLegacyLogoSlots(root, ov) {
  for (const node of root.querySelectorAll("[data-logo-legacy-text]")) {
    const id = node.getAttribute("data-logo-legacy-text");
    const value = ov?.t?.[id];
    const text = logoTextValue(value);
    if (!ov?.img?.["t" + id] && (value == null || BRAND.test(text) || PROPOSER_LOGO.test(text))) continue;
    node.removeAttribute("data-logo-legacy-text");
    node.setAttribute("data-tb", id);
    node.replaceChildren();
  }
}
export function markEditedLogoText(node) {
  if (!node.closest("[data-brand-wordmark]") || !/samsung|삼성|제안사\s*로고/i.test(node.textContent)) return;
  const original = node.outerHTML;
  const html = markSamsungLogos(original);
  if (html === original) return;
  const template = node.ownerDocument.createElement("template");
  template.innerHTML = html;
  const marked = template.content.firstElementChild;
  if (marked.hasAttribute("data-logo-legacy-text")) {
    node.setAttribute("data-logo-legacy-text", node.getAttribute("data-tb"));
    node.removeAttribute("data-tb");
    node.removeAttribute("data-fix");
  }
  node.replaceChildren(...marked.childNodes);
}
export function plainLogoText(node) {
  for (const logo of node.querySelectorAll(LOGO_SLOT)) logo.replaceWith(logo.textContent);
}
export function applyLogoOverrides(root, overrides) {
  for (const slot of root.querySelectorAll(LOGO_SLOT)) {
    const value = overrides?.[slot.getAttribute("data-logo-slot")];
    if (value) updateLogo(slot, value);
  }
}
