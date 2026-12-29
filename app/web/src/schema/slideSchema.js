import { DOM_SIZE, SLIDE_SIZE, inSlide, percentToDom, toPercent } from "../utils/coordinateConverter.js";
import { plainRuns, readRuns, writeRuns } from "../utils/richTextCodec.js";
export const TYPES = ["text", "image", "shape", "table"];
export const MODES = ["editable", "rasterized_fallback"];
const alignments = ["left", "center", "right", "justify", "start", "end"];
const boxKeys = ["x", "y", "w", "h"];
const object = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const runsValid = (runs) => Array.isArray(runs) && runs.every((run) => object(run) && typeof run.text === "string" && ["bold", "italic", "underline"].every((key) => run[key] == null || typeof run[key] === "boolean") && ["color", "fontFamily"].every((key) => run[key] == null || typeof run[key] === "string") && (run.fontSize == null || Number.isFinite(run.fontSize) && run.fontSize > 0) && (run.bullet == null || Number.isFinite(run.bullet)) && (run.baseline == null || ["super", "sub"].includes(run.baseline)));
export function validateSlideSchema(schema) {
  const { layout, content } = schema || {};
  if (schema?.version !== 1 || !object(layout) || !object(content) || !object(layout.background) || !Object.keys(SLIDE_SIZE).every((key) => layout[key] === SLIDE_SIZE[key]) || !Array.isArray(layout.elements)) {
    throw new TypeError("Invalid slide schema");
  }
  const ids = /* @__PURE__ */ new Set();
  for (const item of layout.elements) {
    if (!object(item) || typeof item.id !== "string" || !/^[a-z][\w-]*$/i.test(item.id) || ids.has(item.id) || !TYPES.includes(item.type) || !MODES.includes(item.sourceMode) || !boxKeys.every((key) => Number.isFinite(item[key]) && item[key] >= 0 && item[key] <= 100) || !Number.isInteger(item.zIndex) || !Number.isFinite(item.rotation) || typeof item.locked !== "boolean" || !object(item.style) || typeof item.semanticRole !== "string") throw new TypeError("Invalid slide element");
    ids.add(item.id);
    const value = Object.hasOwn(content, item.id) ? content[item.id] : null;
    if (item.type === "shape") continue;
    if (!object(value)) throw new TypeError("Missing slide content for " + item.id);
    const checkText = (text) => runsValid(text?.runs) && alignments.includes(text.align) && ["top", "middle", "bottom"].includes(text.valign);
    if (item.type === "text" && !checkText(value)) throw new TypeError("Invalid rich text");
    if (item.type === "image" && (typeof value.src !== "string" || typeof value.alt !== "string" || !["cover", "contain", "fill", "none", "scale-down"].includes(value.objectFit))) throw new TypeError("Invalid image");
    if (item.type === "table" && (!Array.isArray(value.rows) || !value.rows.every((row) => Array.isArray(row) && row.every(checkText)) || !Array.isArray(value.colWidths) || !value.colWidths.every((width) => Number.isFinite(width) && width >= 0) || !Array.isArray(value.cellStyles))) throw new TypeError("Invalid table");
  }
  return schema;
}
export function percentBox(node, root) {
  const slide = root.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  return inSlide(toPercent({ x: rect.left - slide.left, y: rect.top - slide.top, w: rect.width, h: rect.height }, slide.width || DOM_SIZE.width, slide.height || DOM_SIZE.height));
}
const roleOf = (node, type) => node.dataset.semanticRole || (node.dataset.typeRole === "cover" ? "title" : node.dataset.typeRole) || (type === "text" ? "body" : type);
function textOf(node) {
  const css = getComputedStyle(node);
  const align = css.textAlign || node.style.textAlign || node.dataset.schemaAlign;
  const valign = css.verticalAlign || node.style.verticalAlign || node.dataset.schemaValign;
  return { runs: readRuns(node), align: alignments.includes(align) ? align : "left", valign: ["middle", "bottom"].includes(valign) ? valign : "top", bullet: (node.querySelector("[data-slide-bullet]") || (node.previousElementSibling?.hasAttribute("data-slide-bullet") ? node.previousElementSibling : null))?.textContent || null };
}
export function tableOf(node, { computed = true } = {}) {
  const cellStyles = [];
  const rows = [...node.rows].map((row) => [...row.cells].map((cell) => {
    cellStyles.push({ rowSpan: cell.rowSpan, colSpan: cell.colSpan, css: cell.style.cssText });
    const paragraphs = [...cell.querySelectorAll("[data-tb]")];
    return { ...textOf(cell), runs: (paragraphs.length ? paragraphs : [cell]).flatMap((paragraph, i) => [...i ? [{ text: "\n", paragraphBreak: true }] : [], ...readRuns(paragraph, { computed })]) };
  }));
  const cols = [...node.querySelectorAll(":scope > colgroup > col")];
  const widths = (cols.length ? cols : [...node.rows[0]?.cells || []]).map((column) => column.getBoundingClientRect().width || parseFloat(column.style.width) || 0);
  const total = widths.reduce((sum, width) => sum + width, 0);
  return { rows, cellStyles, colWidths: widths.map((width) => total > 0 ? width * 100 / total : 0) };
}
export function captureSlideSchema(root, { annotated = false } = {}) {
  const shell = root.cloneNode(true);
  const content = /* @__PURE__ */ Object.create(null);
  const elements = [];
  const selector = "[data-tb],[data-img],table[data-migration-table],[data-sp],[data-logo-slot]";
  const nodes = [...root.querySelectorAll(selector)];
  const copies = [...shell.querySelectorAll(selector)];
  for (const [index, node] of nodes.entries()) {
    const copy = copies[index];
    if (!copy || node.closest("svg") && node.tagName !== "svg") continue;
    const imageSlot = node.hasAttribute("data-img");
    const type = node.matches("table[data-migration-table]") ? "table" : imageSlot ? "image" : node.hasAttribute("data-tb") && !node.querySelector("[data-logo-slot],img") ? "text" : "shape";
    if (type === "shape" && !node.matches("[data-logo-slot]") && node.querySelector(selector)) continue;
    if (type === "text" && node.closest("[data-img]")) continue;
    const id = "e" + index;
    const css = getComputedStyle(node);
    const stored = annotated ? node.dataset.schemaGeometry?.split(",").map(Number) : null;
    const rect = stored?.length === 6 ? Object.fromEntries(boxKeys.map((key, at) => [key, stored[at]])) : percentBox(node, root);
    const ownRotation = /(?:^|\s)rotate\((-?[\d.]+)deg\)/.exec(node.style.transform);
    const frameRotation = /(?:^|\s)rotate\((-?[\d.]+)deg\)/.exec(node.closest("[data-sp]")?.style.transform || "");
    const rotation = Number((ownRotation || frameRotation)?.[1] || 0) + (parseFloat(node.style.rotate) || 0);
    const sourceMode = node.closest('[data-source-mode="rasterized_fallback"]') ? "rasterized_fallback" : "editable";
    copy.dataset.schemaId = id;
    const explicitOrder = parseInt(node.style.zIndex, 10);
    const order = stored?.[4] ?? (Number.isInteger(explicitOrder) ? explicitOrder : index);
    copy.dataset.schemaGeometry = [...boxKeys.map((key) => rect[key]), order, stored?.[5] ?? rotation].join(",");
    const slot = node.getAttribute(type === "image" ? "data-img" : "data-tb");
    elements.push({ id, type, ...rect, zIndex: order, rotation: stored?.[5] ?? rotation, style: { css: node.style.cssText }, locked: css.pointerEvents === "none", semanticRole: roleOf(node, type), sourceMode, ...slot != null ? { slot: Number(slot) } : {} });
    if (type === "text") {
      content[id] = textOf(node);
      copy.dataset.schemaAlign = content[id].align;
      copy.dataset.schemaValign = content[id].valign;
      copy.replaceChildren();
    } else if (type === "image") {
      const image = node.matches("img") ? node : node.querySelector("img");
      const imageCopy = copy.matches("img") ? copy : copy.querySelector("img");
      content[id] = { src: image?.getAttribute("src") || "", objectFit: image?.style.objectFit || "cover", alt: image?.alt || "" };
      imageCopy?.removeAttribute("src");
      imageCopy?.removeAttribute("alt");
    } else if (type === "table") {
      content[id] = tableOf(node, { computed: !annotated });
      copy.dataset.schemaColumns = content[id].colWidths.join(",");
    }
  }
  shell.dataset.slideSchema = "1";
  return validateSlideSchema({ version: 1, layout: { ...SLIDE_SIZE, background: { color: root.style.backgroundColor, image: root.getAttribute("data-bg") || "" }, elements, blueprint: shell.outerHTML }, content });
}
function applyGeometry(node, element, baseline) {
  if (baseline.length !== 6 || !baseline.every(Number.isFinite)) return;
  const [x, y, w, h, zIndex, rotation] = baseline;
  const delta = percentToDom({ x: element.x - x, y: element.y - y, w: element.w - w, h: element.h - h });
  if (Math.abs(delta.x) > 0.05 || Math.abs(delta.y) > 0.05) {
    const transform = node.style.transform === "none" ? "" : node.style.transform;
    node.style.transform = `translate(${delta.x}px, ${delta.y}px) ${transform}`;
  }
  if (Math.abs(delta.w) > 0.05 || Math.abs(delta.h) > 0.05) {
    const size = percentToDom(element);
    node.style.boxSizing = "border-box";
    if (Math.abs(delta.w) > 0.05) node.style.width = size.w + "px";
    if (Math.abs(delta.h) > 0.05) node.style.height = size.h + "px";
  }
  if (element.zIndex !== zIndex) node.style.zIndex = String(element.zIndex);
  if (element.rotation !== rotation) node.style.rotate = (parseFloat(node.style.rotate) || 0) + element.rotation - rotation + "deg";
}
function applyTable(table, value) {
  const cols = [...table.querySelectorAll(":scope > colgroup > col")];
  const originalWidths = (table.dataset.schemaColumns || "").split(",").map(Number);
  if (value.colWidths.length === cols.length) for (const [i, col] of cols.entries()) {
    if (Math.abs(value.colWidths[i] - originalWidths[i]) > 0.01) col.style.width = value.colWidths[i] + "%";
  }
  let index = 0;
  for (const [r, row] of [...table.rows].entries()) for (const [c, cell] of [...row.cells].entries()) {
    const style = value.cellStyles[index++];
    if (style) {
      cell.style.cssText = style.css;
      if (cell.rowSpan !== style.rowSpan && Number.isInteger(style.rowSpan)) cell.rowSpan = style.rowSpan;
      if (cell.colSpan !== style.colSpan && Number.isInteger(style.colSpan)) cell.colSpan = style.colSpan;
    }
    const text = value.rows[r]?.[c];
    if (!text) continue;
    const slots = [...cell.querySelectorAll("[data-tb]")];
    if (!slots.length && !text.runs.length) continue;
    if (!slots.length) slots.push(cell);
    const paragraphs = [[]];
    for (const run of text.runs) {
      if (run.paragraphBreak && paragraphs.length < slots.length) paragraphs.push([]);
      else paragraphs.at(-1).push(run);
    }
    for (const [i, node] of slots.entries()) writeRuns(node, paragraphs[i] || []);
  }
  table.dataset.schemaColumns = value.colWidths.join(",");
}
export function projectSlideSchema(schema) {
  validateSlideSchema(schema);
  const host = document.createElement("template");
  host.innerHTML = schema.layout.blueprint;
  const root = host.content.firstElementChild;
  const targets = new Map([...root.querySelectorAll("[data-schema-id]")].map((node) => [node.dataset.schemaId, node]));
  if (root.style.backgroundColor !== schema.layout.background.color) root.style.backgroundColor = schema.layout.background.color || "";
  if ((root.getAttribute("data-bg") || "") !== schema.layout.background.image) {
    if (schema.layout.background.image) root.setAttribute("data-bg", schema.layout.background.image);
    else root.removeAttribute("data-bg");
  }
  for (const element of schema.layout.elements) {
    const node = targets.get(element.id);
    const value = schema.content[element.id];
    if (!node) continue;
    const baseline = (node.dataset.schemaGeometry || "").split(",").map(Number);
    node.dataset.schemaGeometry = [element.x, element.y, element.w, element.h, element.zIndex, element.rotation].map((number) => Math.round(number * 1e4) / 1e4).join(",");
    if (typeof element.style.css === "string") node.style.cssText = element.style.css;
    applyGeometry(node, element, baseline);
    if (element.type === "text") {
      if (value.align !== node.dataset.schemaAlign) node.style.textAlign = value.align;
      if (value.valign !== node.dataset.schemaValign) node.style.verticalAlign = value.valign;
      node.dataset.schemaAlign = value.align;
      node.dataset.schemaValign = value.valign;
      if (!node.closest("table[data-migration-table]")) writeRuns(node, value.runs);
    }
    if (element.type === "table") applyTable(node, value);
    if (element.type === "image") {
      const image = node.matches("img") ? node : node.querySelector("img");
      if (image) {
        if (value.src) image.setAttribute("src", value.src);
        image.alt = value.alt;
        image.style.objectFit = value.objectFit;
      }
    }
  }
  return root.outerHTML;
}
export function readSlideDocument(html) {
  if (!html.includes('data-slide-schema="1"')) return null;
  const host = document.createElement("template");
  host.innerHTML = html;
  if (!host.content.firstElementChild) return null;
  try {
    return captureSlideSchema(host.content.firstElementChild, { annotated: true });
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return null;
  }
}
export function schemaStats(schema) {
  const text = schema.layout.elements.filter((element) => element.type === "text").map((element) => plainRuns(schema.content[element.id].runs));
  const images = schema.layout.elements.filter((element) => element.type === "image");
  return { nT: text.length, nI: images.length, text: text.join(" "), pf: Math.min(1, images.reduce((sum, image) => sum + image.w * image.h / 1e4, 0)) };
}
