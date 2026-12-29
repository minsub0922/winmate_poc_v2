import { C, IMAGE_DB, L, P, S, SUB } from "../../services/catalog.js";
import { mediaOf, mediaSourcesForPicture } from "../../services/media.js";
import { ecatUrl } from "../../services/products.js";
import { isGeneratedPicture, pictureId, samePicture } from "../../services/picture-identity.js";
import { textMode } from "../templates/layout_slot_modes.js";
import { productSlots } from "../templates/solution_products.js";
import { SOLUTION_SETS } from "../templates/solution_layouts.js";
import { legacySrc } from "../templates/legacy_img.js";
import { TOC_SLOTS } from "../templates/toc_layout_meta.js";
import SPACE_DB from "../../../../data/vertical_space_product.json" with { type: "json" };
let imageIndex;
function registeredImages(src, pid) {
  if (!imageIndex) {
    const byId = /* @__PURE__ */ new Map();
    const byPicture = /* @__PURE__ */ new Map();
    for (const image of IMAGE_DB) {
      byId.set(image.pid, image);
      for (const key of /* @__PURE__ */ new Set([pictureId(image.src), pictureId(legacySrc(image.src))])) {
        const images = byPicture.get(key) || [];
        images.push(image);
        byPicture.set(key, images);
      }
    }
    imageIndex = { byId, byPicture };
  }
  return src ? imageIndex.byPicture.get(pictureId(legacySrc(src))) || [] : [imageIndex.byId.get(pid)].filter(Boolean);
}
const normalize = (value) => String(value || "").normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
const tables = { product: P, solution: S, case: C, subscription: SUB };
const itemEvidence = (k, ref) => tables[k]?.[ref] ? [{ k, ref: String(ref) }] : [];
const itemKinds = Object.keys(tables);
const spaceRows = new Map(SPACE_DB.verticals.flatMap((v) => v.spaces.map((row) => [row.id, row])));
const storedSources = (record) => Array.isArray(record) ? record : record?.src || [];
function mentioned(source, text) {
  const item = tables[source.k]?.[source.ref];
  const words = text.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  const model = normalize(item?.model);
  if (model && /[a-z]/.test(model) && /\d/.test(model) && words.includes(model)) return true;
  return [item?.name, item?.short, item?.cust, item?.title].map(normalize).some((name) => name.length >= 4 && text.includes(name));
}
function legacyTextEvidence(sheet, slot, text) {
  const matches = [];
  for (const [key, record] of Object.entries(sheet.ev || {})) {
    if (!/^t\d+(?:-\d+)+$/.test(key) || !key.slice(1).split("-").includes(String(slot))) continue;
    for (const source of storedSources(record)) {
      if (mentioned(source, text) || text.length >= 8 && normalize(source.sub).includes(text)) {
        matches.push(source);
      }
    }
  }
  return matches;
}
function vpImageSlot(f, slot) {
  if (f === "L_VS_NEEDS_1") return [5, 7, 8, 9, 10, 11].includes(slot) ? 0 : -1;
  if (/^L_VS_CORE_[123]$/.test(f)) {
    if ([4, 5, 6, 9].includes(slot)) return 0;
    if ([11, 12, 13, 16].includes(slot)) return 1;
  }
  const rows = f === "L_VS_NEEDS" ? 3 : f === "L_VS_NEEDS_2" ? 2 : 0;
  for (let row = 0; row < rows; row++) {
    if ([8, 10, 11, 12].some((i) => slot === i + 7 * row)) return row;
  }
  return -1;
}
function namedBindingEvidence(composition, sheet, text) {
  const bind = composition?.bind || {};
  const refs = itemKinds.flatMap((k) => [bind[k], bind[k + "s"], composition?.focus?.[k + "s"]].flat().filter(Boolean).map((id) => k + ":" + id));
  for (const source of sheet.quality?.sources || []) if (typeof source === "string") refs.push(source);
  return [...new Set(refs)].flatMap((ref) => itemEvidence(...ref.split(":"))).filter((source) => mentioned(source, text));
}
function boundTextEvidence(sheet, slot, composition, text, originalText) {
  const bind = composition?.bind;
  const cards = sheet.quality?.productCards || [];
  const card = cards.find((row) => row.slots?.some((i) => String(i) === String(slot)));
  if (card) return itemEvidence("product", card.product);
  const index = vpImageSlot(sheet.f, slot);
  if (index >= 0) {
    const row = composition?.img?.[index];
    const evidence = ["product", "solution"].flatMap((k) => itemEvidence(k, row?.[k]));
    if (evidence.length) return evidence;
  }
  const mode = textMode(sheet.f, slot);
  if (bind?.[mode] && Object.hasOwn(tables, mode)) return itemEvidence(mode, bind[mode]);
  if (sheet.f?.startsWith("L_TOC_CVPROP")) {
    const schema = TOC_SLOTS[sheet.f];
    const name = Object.keys(schema?.t || {}).find((name2) => /^pn\d+_\d+$/.test(name2) && schema.t[name2] === slot);
    const image = sheet.ov?.img?.[schema?.img?.[name?.slice(1)]];
    if (image?.products?.length === 1) return itemEvidence("product", image.products[0]);
  }
  const setKey = sheet.solutionKey?.split(":")[0];
  if (setKey && setKey !== "divider") {
    const ids = sheet.productIds || [];
    const n = ids.findIndex((_, i) => Object.values(productSlots(ids.length, i)).includes(slot));
    if (n >= 0) return itemEvidence("product", ids[n]);
    const set = SOLUTION_SETS.find((row) => row.key === setKey);
    if (set?.source && text === normalize(originalText)) return [{ k: "web", url: set.source, title: set.name }];
  }
  return namedBindingEvidence(composition, sheet, text);
}
function textEvidence(sheet, selection, composition, originalText) {
  const { key } = selection;
  const slot = Number(key.slice(1));
  const value = sheet.ov?.t?.[slot];
  const text = normalize(selection.text ?? (typeof value === "string" ? value : ""));
  if (!text && (typeof value === "string" || typeof selection.text === "string")) return [];
  const direct = sheet.ev?.[key] ?? sheet.ev?.[slot];
  const bindings = direct?.edited ? [] : (sheet.source_bindings || []).filter((binding) => binding.slots?.some((i) => String(i) === String(slot))).map((binding) => binding.source);
  const exact = [...storedSources(direct), ...bindings].filter(hasSource);
  if (exact.length) return exact;
  if (!text) return [];
  if (L[sheet.f]?.my) return [];
  if (direct?.edited) return namedBindingEvidence(composition, sheet, text);
  const group = legacyTextEvidence(sheet, slot, text).filter(hasSource);
  return group.length ? group : boundTextEvidence(sheet, slot, composition, text, originalText);
}
function generatedEvidence(image, meta, refs) {
  const exact = refs.filter(hasSource);
  if (exact.length || image?.selectedBy === "user") return exact;
  const space = spaceRows.get(meta?.space);
  if (space?.evidence?.length) return space.evidence.map((url) => ({ k: "web", url, title: space.name }));
  return ["product", "solution", "case"].flatMap((k) => itemEvidence(k, meta?.[k]));
}
function imageEvidence(sheet, selection, index, meta) {
  const image = sheet.ov?.img?.[index];
  if (image?.hidden || image?.imageType === "SPATIAL_PLAN" || meta?.type === "SPATIAL_PLAN") return [];
  const stored = storedSources(sheet.ev?.[selection.key]);
  const src = legacySrc(selection.src || image?.src);
  if (!src) return [];
  const currentImage = !image?.src || !selection.src || samePicture(legacySrc(image.src), src);
  const bindings = (sheet.source_bindings || []).filter((binding) => String(binding.image) === index).map((binding) => binding.source);
  const refs = currentImage ? [...image?.sourceRefs || [], ...stored, ...bindings] : [];
  if (currentImage && image?.selectedBy !== "user") refs.push(...meta?.sourceRefs || []);
  if (isGeneratedPicture(currentImage && image?.src && image || src)) return generatedEvidence(image, currentImage ? meta : null, refs);
  const images = registeredImages(src);
  for (const record of images) {
    if (record.source) refs.push({ k: "image", url: record.source, title: record.desc, thumbnail: record.src });
  }
  for (const record of mediaSourcesForPicture(src)) {
    refs.push({ k: "image", url: record.page, title: record.desc || record.note, thumbnail: record.src });
  }
  if (!refs.some((e) => e?.url)) {
    const id = pictureId(src);
    const owners = Object.values(P).filter((p) => [p.th, p.representativeImage, ...p.gal || []].some((url) => url && pictureId(legacySrc(url)) === id) || images.some((im) => im.pid === p.img));
    const owner = owners.find((p) => p.id === meta?.product || image?.products?.includes(p.id)) || (owners.length === 1 || owners.every((p) => p.url && p.url === owners[0]?.url) ? owners[0] : null);
    if (owner) refs.push({ k: "product", ref: owner.id, thumbnail: src });
    else if (currentImage && image?.imageType === "PRODUCT" && image.products?.includes(image.pid)) {
      refs.push(...itemEvidence("product", image.pid));
    }
  }
  return refs;
}
function hasSource(source) {
  if (source?.k === "product" && P[source.ref]) {
    const p = P[source.ref];
    if (p.d != null) return true;
  }
  return !!source && sourceDocuments(source).length > 0;
}
export function elementEvidence(sheet, selection, originalText) {
  if (!/^[ti]\d+$/.test(selection?.key || "")) return [];
  const composition = sheet.composition || sheet.agent;
  const index = selection.key.startsWith("i") ? selection.key.slice(1) : selection.key;
  const refs = selection.type === "image" || selection.key.startsWith("i") ? imageEvidence(sheet, selection, index, composition?.img?.[index]) : textEvidence(sheet, selection, composition, originalText);
  return refs.filter(hasSource);
}
function documentLink(url, entry) {
  if (typeof url !== "string" || !/^(https?:\/\/|\/(?!\/))/i.test(url)) return null;
  let parsed;
  try {
    parsed = new URL(url, window.location.origin);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(parsed.protocol)) return null;
  const catalog = parsed.hostname === "samsung.aiibook.net" && /^\d+$/.test(parsed.searchParams.get("Dir") || "") ? parsed.searchParams.get("Dir") : null;
  const pdf = /\.pdf$/i.test(parsed.pathname) || String(entry.ftype || "").toLowerCase() === "pdf";
  const page = Number(entry.page || catalog && parsed.searchParams.get("start") || new URLSearchParams(parsed.hash.slice(1)).get("page"));
  const document = !!catalog || pdf;
  const start = Number.isSafeInteger(page) && page > 0 ? page : 1;
  if (pdf) {
    const params = new URLSearchParams(parsed.hash.slice(1));
    params.set("page", String(start));
    parsed.hash = params.toString();
  }
  const thumb = catalog ? `https://samsung.aiibook.net/b2b/catImage/${catalog}/${String(start).padStart(3, "0")}.jpg` : entry.thumbnail;
  return { href: catalog ? ecatUrl(catalog, start) : parsed.href, title: entry.title || parsed.hostname, thumb, tag: entry.tag, document, catalog, pdf, ...document ? { page: start } : {} };
}
export function sourceDocuments(entry, detail) {
  const { k = "web", ref } = entry;
  const rows = [];
  const add = (url, data) => {
    const source = documentLink(url, data);
    if (source) rows.push(source);
  };
  if (k === "product" && P[ref]) {
    const p = P[ref];
    const data = { title: p.name, tag: "product:" + ref, thumbnail: entry.thumbnail };
    if (entry.url && (entry.url !== p.url || entry.page)) add(entry.url, { ...data, ...entry, title: entry.title || p.name });
    add(p.url || detail?.url, data);
    if (p.cdir && p.cpage) add(ecatUrl(p.cdir, p.cpage), data);
    for (const catalog of detail?.ecat || []) {
      if (catalog.dir && catalog.p) add(ecatUrl(catalog.dir, catalog.p), { ...data, title: catalog.t, thumbnail: void 0 });
    }
    for (const catalog of detail?.cprod || []) {
      for (const page of catalog.pages || []) if (catalog.dir && page) {
        add(ecatUrl(catalog.dir, page), { ...data, title: catalog.t, thumbnail: void 0 });
      }
    }
  } else if (k === "solution" && S[ref]) {
    const solution = S[ref];
    add(entry.url || solution.url || Object.values(P).find((p) => p.dssSame === ref && p.url)?.url || mediaOf("solution", ref)?.pages?.[0], { ...entry, title: solution.name, tag: "solution:" + ref });
  } else if (k === "case" && C[ref]) {
    add(entry.url || C[ref].url, { ...entry, title: C[ref].title, tag: "case:" + ref });
  } else if (k === "subscription" && SUB[ref]) {
    const row = SUB[ref];
    add(entry.url || row.url, { ...entry, title: row.name });
  } else if (k === "image") {
    if (entry.url) add(entry.url, entry);
    else for (const image of registeredImages(null, ref)) add(image.source, { ...entry, thumbnail: image.src });
  } else if (entry.by !== "user" && (k === "web" || k === "file" || Object.hasOwn(tables, k))) add(entry.url, entry);
  return rows;
}
