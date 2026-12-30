import { productIdOf } from "./tile-forms.js";
import { spatialRowSlots } from "../templates/spatial-layouts.js";
import { productGroupSummary } from "./product-groups.js";
import { standardBuildingId } from "./birdseye-sheet.js";
export const isNativeSpatial = (f) => /^L_SPATIAL_(2D|3D)$/.test(f || "");
export const isStandardSpatial = (f) => /^L_VS_BIRD_[SB]\d+$/.test(f || "");
function canRecoverBirdseye(x) {
  const image = x.ov?.img?.[0];
  return (isStandardSpatial(x.f) || x.f === "L_SPATIAL_3D") && !x.dssImpact && (!x.spatialSelection || x.spatialSelection.source === "storyboard") && !image?.src && !image?.intentional && image?.selectedBy !== "user" && x.ev?.i0?.by !== "user";
}
export function layoutBirdseyeHistory(p, x) {
  const linked = x.birdseye || x.spatialHistoryId || x.ov?.img?.[0]?.birdseye;
  if (linked) return linked;
  const birdseye = p.spacePlan?.birdseye;
  return canRecoverBirdseye(x) && !x.ov?.spatial?.scene && birdseye?.status === "done" ? birdseye.historyId || null : null;
}
export function spatialProposalRows(p, products = {}, scene) {
  const selected = p?.ctx?.products && new Set(p.ctx.products);
  const generated = scene?.provenance?.productPlacement === "dss" ? new Map(scene.rooms.map((room) => [room.sourceSpaceId || room.id, room.id])) : null;
  const placed = /* @__PURE__ */ new Map();
  if (generated) for (const object of scene.objects) {
    if (!object.assetId.startsWith("product:")) continue;
    if (!placed.has(object.roomId)) placed.set(object.roomId, /* @__PURE__ */ new Set());
    placed.get(object.roomId).add(productIdOf(object.assetId));
  }
  return (p?.spacePlan?.spaces || []).map((s, i) => {
    const ids = generated?.has(s.id) ? [...placed.get(generated.get(s.id)) || []] : (s.products || []).filter((id) => !selected || selected.has(id));
    return { id: s.id, name: s.name, number: i + 1, products: ids, summary: productGroupSummary(ids.map((id) => products[id] || {})) };
  });
}
export function spatialProposalOverrides(p, x, products = {}) {
  if (!isNativeSpatial(x?.f) && !isStandardSpatial(x?.f)) return x?.ov;
  if (!x.ov?.spatial && standardBuildingId(x.ov)) return x.ov;
  if (x.spatialSelection?.version === 1 && x.spatialSelection.source !== "storyboard") return x.ov;
  let ov = x.ov || {};
  if (isStandardSpatial(x.f) && canRecoverBirdseye(x)) {
    const saved = p.spacePlan?.birdseye;
    const image = ov.spatial?.image || (saved?.status === "done" ? saved.image : null);
    if (image) ov = { ...ov, img: { ...ov.img, 0: { src: image, fit: "contain", keep: true } } };
  }
  const savedSpaces = x.dssImpact?.kind === "spatial" && x.dssImpact.baseline.spaces;
  const rows = spatialProposalRows(savedSpaces ? { spacePlan: { spaces: savedSpaces } } : p, products, ov.spatial?.scene);
  if (!rows.length) return ov;
  const t = { ...ov.t };
  for (let i = 0; isNativeSpatial(x.f) && i < rows.length; i++) {
    const { nameTb } = spatialRowSlots(i);
    if (/^공간\s*\d+$/.test(String(t[nameTb] || "").trim())) delete t[nameTb];
  }
  return { ...ov, t, spatialRows: rows, ...ov.spatial ? { spatial: { ...ov.spatial, legendRows: rows } } : {} };
}
