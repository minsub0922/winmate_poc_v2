import { baseAssetId, productIdOf } from "./tile-forms.js";
import { addAsset, classroomBoardObject, mountTeachingDisplay, sceneHash, validateScene, round } from "./scene.js";
import { packStudioRooms, studioFormFromScene, studioFormKey } from "./studio-form.js";
import { populateScenePeople } from "./people-layout.js";
import { searchRoomTemplates } from "./room-template-search.js";
export function roomTemplateChoices(scene, room, library, query = "", rankedIds = []) {
  if (!scene || !room || !library) return [];
  const products = scene.objects.filter((o) => o.roomId === room.id && o.assetId.startsWith("product:")).map((o) => productIdOf(o.assetId));
  const browse = !query.trim();
  const options = { industry: scene.industry, products, kind: browse ? room.kind : void 0 };
  const choices = searchRoomTemplates(library, browse ? [room.name, room.customPurpose] : [query], { ...options, browse });
  const preferred = browse ? [...rankedIds, ...Array.isArray(room.templateCandidates) ? room.templateCandidates : []] : rankedIds;
  if (!preferred.length) return choices;
  const catalog = new Map((browse ? choices : searchRoomTemplates(library, [], { ...options, browse: true })).map((row) => [row.template.id, row]));
  const top = [...new Set(preferred)].map((id) => catalog.get(id)).filter(Boolean);
  const pinned = new Set(top.map((row) => row.template.id));
  return [...top, ...choices.filter((row) => !pinned.has(row.template.id))];
}
const translate = (objects, dx, dz) => objects.map((o) => ({ ...structuredClone(o), x: round(o.x + dx), z: round(o.z + dz), ...o.facing?.point ? { facing: { ...o.facing, point: { x: round(o.facing.point.x + dx), z: round(o.facing.point.z + dz) } } } : {} }));
export function replaceRoomTemplate({ scene, form }, roomId, templateScene, library) {
  const old = scene?.rooms.find((r) => r.id === roomId);
  if (!old) throw new Error("변경할 공간을 찾지 못했습니다.");
  if (templateScene?.rooms?.length !== 1 || templateScene.assetRevision !== library.sourceHash) throw new Error("공간 템플릿과 오브젝트 버전을 확인해 주세요.");
  const invalid = validateScene(templateScene, library).errors;
  if (invalid.length) throw new Error(invalid[0]);
  const assets = Object.fromEntries(library.assets.map((a) => [a.id, a]));
  // 그 공간에 있던 제품 — 형태가 달라도 같은 제품이다(tile-forms.js). first 는 쓰던 형태의 자산
  const selected = /* @__PURE__ */ new Map();
  for (const o of scene.objects.filter((o2) => o2.roomId === roomId && o2.assetId.startsWith("product:"))) {
    const key = baseAssetId(o.assetId), row = selected.get(key) || { count: 0, first: o.assetId };
    row.count += 1;
    selected.set(key, row);
  }
  const source = templateScene.rooms[0], remaining = new Map([...selected].map(([key, row]) => [key, row.count])), designed = /* @__PURE__ */ new Set(), removed = /* @__PURE__ */ new Set();
  let local = structuredClone(templateScene);
  local.objects = local.objects.flatMap((o) => {
    if (!o.assetId.startsWith("product:")) return [o];
    const key = baseAssetId(o.assetId), n = remaining.get(key) || 0;
    // 타일형 제품은 오브젝트 하나가 이어 붙인 한 면이다 — 있던 제품이면 템플릿이 건 면(형태 · 면의 수)을 그대로 둔다
    if (assets[o.assetId]?.tile && selected.has(key)) {
      designed.add(key);
      return [o];
    }
    if (n) {
      remaining.set(key, n - 1);
      return [o];
    }
    removed.add(o.id);
    return o.stationRole === "teaching-board" ? [classroomBoardObject(source, o.id)] : [];
  });
  let pruning = true;
  while (pruning) {
    pruning = false;
    local.objects = local.objects.filter((o) => {
      if (removed.has(o.supportId)) {
        removed.add(o.id);
        pruning = true;
        return false;
      }
      return true;
    });
  }
  for (const o of local.objects) {
    if (removed.has(o.facing?.targetId)) delete o.facing;
    if (o.people) o.people = o.people.filter((p) => !removed.has(p.targetId));
  }
  for (const o of local.objects) if (o.stationRole !== "teacher") delete o.people;
  for (const [key, count] of remaining) {
    // 템플릿에 자리가 없던 것은 그 공간에서 다시 놓는다. 타일형 제품은 수량이 면의 수가 아니다 — 템플릿이 걸었으면 그것으로 끝, 아니면 쓰던 형태로 한 면
    const assetId = selected.get(key).first, times = assets[key]?.tile ? designed.has(key) ? 0 : 1 : count;
    for (let i = 0; i < times; i++) if (!mountTeachingDisplay(local.objects, source, assets[assetId], assets)) {
      // 쓰던 형태가 새 공간에 안 들어가면 그 제품의 들어가는 형태로(기본 형태부터) — 템플릿을 바꾸는 일이 형태 하나 때문에 막히지 않게
      try {
        local = addAsset(local, assetId, source.id, library);
      } catch (error) {
        if (assetId === key) throw error;
        local = addAsset(local, key, source.id, library);
      }
    }
  }
  populateScenePeople(local, library);
  const input = studioFormFromScene(scene), templateRoom = local.rooms[0];
  const changed = { ...templateRoom, id: old.id, name: old.name, x: old.x, z: old.z, sourceTemplateId: templateScene.templateId, ...old.sourceSpaceId ? { sourceSpaceId: old.sourceSpaceId } : {}, ...old.customPurpose ? { customPurpose: old.customPurpose } : {}, ...old.templateCandidates ? { templateCandidates: old.templateCandidates } : {}, ...old.cell ? { cell: old.cell } : {}, style: old.style || scene.style };
  const inputs = { ...input, title: form?.title ?? scene.title, rooms: input.rooms.map((r) => r.id === roomId ? { ...r, width: changed.width, depth: changed.depth } : r) };
  const packed = packStudioRooms(inputs.rooms);
  if (packed.width > 150 || packed.depth > 150) throw new Error("전체 공간이 150m를 넘습니다. 더 작은 템플릿을 골라 주세요.");
  const next = { ...structuredClone(scene), width: round(packed.width), depth: round(packed.depth), revision: (scene.revision || 0) + 1 };
  const used = new Set(scene.objects.filter((o) => o.roomId !== roomId).map((o) => o.id)), ids = /* @__PURE__ */ new Map();
  for (const [i, o] of local.objects.entries()) {
    let id = roomId + "-tpl-" + i;
    while (used.has(id)) id += "x";
    used.add(id);
    ids.set(o.id, id);
  }
  const replacements = local.objects.map((o) => ({ ...o, id: ids.get(o.id), roomId, ...o.supportId ? { supportId: ids.get(o.supportId) } : {}, ...o.facing?.targetId ? { facing: { ...o.facing, targetId: ids.get(o.facing.targetId) } } : {}, ...o.people ? { people: o.people.map((p) => ({ ...p, ...p.targetId ? { targetId: ids.get(p.targetId) } : {} })) } : {} }));
  next.rooms = scene.rooms.map((r, i) => ({ ...structuredClone(r.id === roomId ? changed : r), x: round(packed.rectangles[i].x), z: round(packed.rectangles[i].z) }));
  next.objects = next.rooms.flatMap((r) => {
    const before = r.id === roomId ? templateRoom : scene.rooms.find((s) => s.id === r.id);
    return translate(r.id === roomId ? replacements : scene.objects.filter((o) => o.roomId === r.id), r.x - before.x, r.z - before.z);
  });
  const output = { ...studioFormFromScene(next), title: inputs.title, templateId: null };
  next.formKey = studioFormKey(output);
  next.contentHash = sceneHash(next);
  const errors = validateScene(next, library).errors;
  if (errors.length) throw new Error(errors[0]);
  return { scene: next, form: output, relaid: [] };
}
