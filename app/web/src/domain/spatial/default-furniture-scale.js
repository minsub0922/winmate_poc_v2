import { clearsDesignAisle, reachesDesignFixtures } from "./furniture-agent.js";
import { preservesDssAccess } from "./dss-placement.js";
export const DEFAULT_FURNITURE_SCALE = 1.2;
const round = (n) => Math.round(n * 1e4) / 1e4;
const furnishings = /* @__PURE__ */ new Set(["bed", "bench", "cabinet", "chair", "coffeetable", "conference", "counter", "desk", "hospitalbed", "island", "partition", "rack", "reception", "roundtable", "shelf", "sofa", "stage", "stool", "table", "taskchair"]);
export function defaultFurnitureVariants(asset) {
  if (!asset.physical || asset.productId || asset.placement || !furnishings.has(asset.kind)) return [asset];
  const compactId = asset.id + ":compact-fit";
  const [width, height, depth] = asset.size;
  const larger = { ...asset, size: [round(width * DEFAULT_FURNITURE_SCALE), height, round(depth * DEFAULT_FURNITURE_SCALE)], compactId };
  const compact = { ...asset, id: compactId, catalogVisible: false, defaultSizeId: asset.id };
  return [larger, compact];
}
const baseLibraries = /* @__PURE__ */ new WeakMap();
export function furniturePlanningLibrary(library) {
  if (!library.defaultFurnitureScale) return library;
  if (!baseLibraries.has(library)) {
    const compact = new Map(library.assets.filter((asset) => asset.defaultSizeId).map((asset) => [asset.defaultSizeId, asset]));
    const assets = library.assets.map((asset) => compact.has(asset.id) ? { ...asset, size: compact.get(asset.id).size } : asset);
    baseLibraries.set(library, { ...library, assets, defaultFurnitureScale: void 0 });
  }
  return baseLibraries.get(library);
}
function offsets(room, box) {
  const margin = 0.121;
  const fitBetween = (start, length, lower, span) => Math.max(lower + margin - start, Math.min(0, lower + span - margin - start - length));
  const x = fitBetween(box.x, box.w, room.x, room.width), z = fitBetween(box.z, box.d, room.z, room.depth);
  return [[0, 0], [x, z], ...[0.12, 0.24].flatMap((n) => [[x + n, z], [x - n, z], [x, z + n], [x, z - n]])].filter(([dx, dz]) => Math.hypot(dx, dz) <= 0.36);
}
export function fitDefaultFurniture(scene, library, { canPlace, objectBounds, inspectNaturalLayout }) {
  if (!library.defaultFurnitureScale) return;
  const assets = Object.fromEntries(library.assets.map((asset) => [asset.id, asset]));
  for (const object of scene.objects) {
    const compactId = assets[object.assetId].compactId;
    if (compactId && !object.manualPlacement) object.assetId = compactId;
  }
  const original = inspectNaturalLayout(scene, library);
  const initialIssues = new Set(original.issues.map(({ objectId, code }) => objectId + "/" + code));
  const before = /* @__PURE__ */ new Map(), access = /* @__PURE__ */ new Map();
  for (const room of scene.rooms) {
    const objects = scene.objects.filter((object) => object.roomId === room.id);
    const saved = structuredClone(objects);
    before.set(room.id, saved);
    const required = [...new Set(objects.filter((object) => furnishings.has(assets[object.assetId].kind)).map((object) => assets[object.assetId].defaultSizeId || object.assetId))];
    const reaches = (group) => {
      const sizes = [...new Set(group.filter((object) => required.includes(assets[object.assetId].defaultSizeId || object.assetId)).map((object) => object.assetId))].map((id) => [id, 1]);
      return reachesDesignFixtures(room, group, sizes, (object) => objectBounds(object, assets));
    };
    const fits = (object, neighbours) => canPlace(object, room, neighbours, assets, { preserveAisle: false }) && (!room.roomDesign || clearsDesignAisle(room, room.roomDesign.layout, objectBounds(object, assets))) && preservesDssAccess(object, room, neighbours, assets, objectBounds);
    for (const object of objects) {
      const expanded = assets[object.assetId].defaultSizeId;
      if (!expanded || object.manualPlacement) continue;
      const candidate = { ...object, assetId: expanded };
      const group = [object];
      for (const member of group) {
        group.push(...objects.filter((item) => item.supportId === member.id && !group.includes(item)));
      }
      const neighbours = objects.filter((item) => !group.includes(item));
      const fixed = group.some((item) => item.manualPlacement || item.mount === "specified");
      const shifts = fixed ? [[0, 0]] : offsets(room, objectBounds(candidate, assets));
      for (const [dx, dz] of shifts) {
        const moved = [candidate, ...group.slice(1)].map((item) => dx || dz ? { ...item, x: round(item.x + dx), z: round(item.z + dz) } : item);
        if (moved.some((item) => !fits(item, [...neighbours, ...moved.filter((other) => other.supportId !== item.id)]))) continue;
        moved.forEach((item, i) => Object.assign(group[i], item));
        break;
      }
    }
    if (room.roomDesign && reaches(saved) && !reaches(objects)) access.set(room.id, true);
  }
  for (const { roomId, objectId, code } of inspectNaturalLayout(scene, library).issues) {
    if (!initialIssues.has(objectId + "/" + code)) access.set(roomId, true);
  }
  for (const object of scene.objects) {
    if (access.has(object.roomId)) Object.assign(object, before.get(object.roomId).find((item) => item.id === object.id));
  }
}
