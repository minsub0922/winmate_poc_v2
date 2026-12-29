import { isNativeSpatial, isStandardSpatial } from "../spatial/proposal-context.js";
import { standardBuildingId } from "../spatial/birdseye-sheet.js";
export const DSS_FIELDS = { product: "products", solution: "solutions", subscription: "subscriptions", case: "cases" };
const kinds = Object.keys(DSS_FIELDS);
const ids = (values) => [...new Set((values || []).map(String))].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byKind = (fn) => Object.fromEntries(kinds.map((kind) => [kind, fn(kind)]));
const difference = (a, b) => a.filter((id) => !b.includes(id));
export function dssLayoutSource(p) {
  const items = byKind((kind) => ids(p.ctx?.[DSS_FIELDS[kind]]));
  return { items, spaces: (p.spacePlan?.spaces || []).map(({ id, name, kind, products }) => ({ id: String(id), name, kind, products: (products || []).map(String).filter((id2) => items.product.includes(id2)) })) };
}
export function dssLayoutChanges(before, after) {
  const oldSpaces = new Map(before.spaces.map((space) => [space.id, ids(space.products)]));
  const newSpaces = new Map(after.spaces.map((space) => [space.id, ids(space.products)]));
  return { removed: byKind((kind) => difference(before.items[kind], after.items[kind])), added: byKind((kind) => difference(after.items[kind], before.items[kind])), spaces: [.../* @__PURE__ */ new Set([...oldSpaces.keys(), ...newSpaces.keys()])].filter((id) => !same(oldSpaces.get(id) || [], newSpaces.get(id) || [])) };
}
export const hasDssLayoutChanges = (changes) => !!(changes.spaces.length || kinds.some((kind) => changes.added[kind].length || changes.removed[kind].length));
const boundIds = (bind, kind) => {
  const many = bind?.[DSS_FIELDS[kind] || "spaces"];
  const ref = typeof bind?.ref === "string" && bind.ref.startsWith(kind + ":") ? bind.ref.slice(kind.length + 1) : null;
  return [bind?.[kind], ref, ...Array.isArray(many) ? many : []].filter((id) => id != null).map(String);
};
export const dssSpaceAffected = (changes, bind) => boundIds(bind, "space").some((id) => changes.spaces.includes(id));
export function dssImageAffected(changes, bind, image) {
  return dssSpaceAffected(changes, bind) || kinds.some((kind) => [...boundIds(bind, kind), ...boundIds(image, kind)].some((id) => changes.removed[kind]?.includes(id)));
}
const aggregateKinds = { dss: kinds, products: ["product"], spec: ["product"], bom: ["product", "subscription"], cost: ["product", "subscription"], solution: ["solution"], subscription: ["subscription"] };
function layoutChanges(delta, part, sheet, kind, baseline) {
  if (kind === "solution") return delta;
  const composition = sheet.composition || sheet.agent || {};
  const evidence = Object.values(sheet.ev || {}).flatMap((entry) => entry?.src || []);
  const bindings = [composition.bind, ...Object.values(composition.img || {}), ...Object.values(sheet.ov?.img || {}), { products: sheet.productIds }, ...sheet.quality?.productCards || []];
  const aggregate = /^L_VS_DSS_/.test(sheet.f) ? kinds : /^L_(?:VS_DIV|TOC_INDEX)/.test(sheet.f) ? [] : aggregateKinds[part.type] || [];
  const references = byKind((kind2) => [...bindings.flatMap((bind) => boundIds(bind, kind2)), ...evidence.filter((src) => src?.k === kind2 && src.ref != null).map((src) => String(src.ref))]);
  const spaces = delta.spaces.filter((id) => kind === "spatial" || bindings.some((bind) => dssSpaceAffected({ spaces: [id] }, bind)));
  const baselineSpaces = new Map(baseline.spaces.map((space) => [space.id, space.products]));
  const removed = byKind((kind2) => delta.removed[kind2].filter((id) => references[kind2].includes(id) || aggregate.includes(kind2) && !references[kind2].length || kind2 === "product" && spaces.some((spaceId) => baselineSpaces.get(spaceId)?.includes(id))));
  return { removed, added: byKind((kind2) => removed[kind2].length || aggregate.includes(kind2) && composition.bind?.[kind2] == null && (kind2 !== "product" || !boundIds(composition.bind, "space").length) ? delta.added[kind2] : []), spaces };
}
export function spatialDssLayout(sheet) {
  return (isNativeSpatial(sheet.f) || isStandardSpatial(sheet.f) || Object.values(sheet.ov?.img || {}).some((image) => image?.birdseye)) && (sheet.spatialSelection?.version !== 1 || sheet.spatialSelection.source === "storyboard") && (sheet.ov?.spatial || !standardBuildingId(sheet.ov));
}
export const hasSpatialDssImpact = (p) => p.parts.some((part) => part.layouts.some((sheet) => sheet.dssImpact?.kind === "spatial"));
export function layoutDssImpact(before, after, part, sheet, kind = "layout") {
  const baseline = sheet.dssImpact?.baseline || before;
  const changes = layoutChanges(dssLayoutChanges(baseline, after), part, sheet, kind, baseline);
  return hasDssLayoutChanges(changes) ? { kind, baseline, ...changes } : null;
}
