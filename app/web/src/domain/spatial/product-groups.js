import { standardRowSlots } from "./standard-legend.js";
import { spatialRowSlots } from "../templates/spatial-layouts.js";
/** 「액세서리 › 필터」처럼 갈래까지 적힌 분류는 사이트의 묶음 이름으로 보인다 */
const nested = (category) => category.includes(" › ");
const key = (value) => String(value || "").normalize("NFC").replace(/\s+/g, "").toLowerCase();
export function productGroupName(product = {}) {
  const category = product.cat || product.category || "", site = product.sc || "";
  return (nested(category) && site ? site : category || site || product.fam || product.family || "").trim();
}
const unique = (values) => {
  const seen = /* @__PURE__ */ new Set();
  return values.filter((value) => {
    const k = key(value);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};
export const productGroupSummary = (products) => unique(products.map(productGroupName)).join(" · ");
const indexes = /* @__PURE__ */ new WeakMap();
export function normalizeProductSummary(value, products = {}) {
  if (typeof value !== "string" || !value.trim()) return value;
  let index = indexes.get(products);
  if (!index) {
    index = /* @__PURE__ */ new Map();
    for (const [id, product] of Object.entries(products)) {
      const group = productGroupName(product);
      if (!group) continue;
      for (const term of [id, product.name, product.model, ...Array.isArray(product.models) ? product.models : []]) if (typeof term === "string" && term && !index.has(key(term))) index.set(key(term), group);
    }
    indexes.set(products, index);
  }
  if (index.has(key(value))) return index.get(key(value));
  return unique(value.split(/\s*[·\n]\s*/).flatMap((part) => {
    const direct = index.get(key(part));
    if (direct) return [direct];
    const matches = (part.match(/[A-Za-z0-9][A-Za-z0-9_./+-]*/g) || []).map((term) => index.get(key(term))).filter(Boolean);
    return matches.length ? matches : [part.trim()];
  })).join(" · ");
}
export function spatialProductRows(rows, binding, products = {}) {
  const assets = new Map((binding?.library?.assets || []).map((a) => [a.id, a]));
  const byProduct = new Map([...assets.values()].filter((a) => a.productId).map((a) => [a.productId, a]));
  return rows.map((row) => {
    const room = binding?.scene?.rooms.find((r) => r.id === row.id || r.sourceSpaceId === row.id) || binding?.scene?.rooms.find((r) => r.name === row.name);
    const ids = Array.isArray(row.products) ? row.products : room ? binding.scene.objects.filter((o) => o.roomId === room.id && assets.get(o.assetId)?.productId) : null;
    if (!ids) return { ...row, summary: normalizeProductSummary(row.summary || "", products) };
    const labels = ids.map((value) => {
      const asset = typeof value === "object" ? assets.get(value.assetId) : byProduct.get(value);
      const id = typeof value === "string" ? value : asset?.productId;
      return products[id] || asset || {};
    });
    return { ...row, summary: productGroupSummary(labels) };
  });
}
export function birdseyeProductOverrides(info, ov, products) {
  // 지금 장면에서 만든 줄(spatialRows)만 제품군 이름으로 바꾼다 — 장에 적어 둔 글은 그대로 둔다
  if (!info || !ov || !Array.isArray(ov.spatialRows)) return ov;
  const rows = Array.isArray(ov.spatialRows) ? spatialProductRows(ov.spatialRows, ov.spatial, products) : null;
  const t = { ...ov.t }, count = rows?.length ?? (info.kind === "vstd" ? info.n : 6);
  for (let i = 0; i < count; i++) {
    const desc = info.kind === "spatial" ? spatialRowSlots(i).descTb : rows ? standardRowSlots(i).descTb : 5 + 2 * i;
    if (typeof t[desc] === "string") t[desc] = normalizeProductSummary(t[desc], products);
  }
  return { ...ov, t, ...rows ? { spatialRows: rows, ...ov.spatial ? { spatial: { ...ov.spatial, legendRows: rows } } : {} } : {} };
}
