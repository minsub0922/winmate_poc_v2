import { faceRotation, frontVector } from "./natural-layout.js";
const ROOM_USES = { laundry: /세탁|빨래|리넨|린넨|하우스키핑|다용도실|laundry|linen|housekeeping/i, garment: /드레스룸|의류\s*(?:관리|보관)|락커|탈의|wardrobe|locker/i, plant: /기계실|열원|설비실|실외기|공조실|기계\s*설비|plant\s*room|mechanical/i, kitchen: /주방|키친|조리실|조리대|탕비|급식실|kitchen|pantry/i, cold: /냉장|냉동|저온|식재료\s*보관|cold\s*(?:store|storage)/i, print: /출력실|복사실|인쇄실|문서\s*출력|print\s*room/i, entry: /입구|현관|접수|카운터|프런트|안내|체크인|로비|entrance|counter|lobby/i, stage: /시네마|상영관|영화관|강당|공연|무대|연회장|컨벤션|cinema|auditorium|stage/i };
const PROFILE_USES = { laundry: "laundry", garment: "garment", mechanical: "plant", kitchen: "kitchen", homekitchen: "kitchen", coldstore: "cold", print: "print", reception: "entry", theatre: "stage" };
export function dssRoomUses(room) {
  const profile = PROFILE_USES[room.spaceProfile];
  const text = [room.name, room.customPurpose, room.purpose, ...(room.includedSpaces || []).map((s) => s.name)].filter(Boolean).join(" ");
  const uses = new Set(Object.entries(ROOM_USES).filter(([, pattern]) => pattern.test(text)).map(([use]) => use));
  if (profile) uses.add(profile);
  return uses;
}
export function dssRoomTraits(room) {
  const name = String(room.name || "");
  const combined = /^(?:객실|로비|주방|레스토랑|관리실)\s*[·/]/.test(name);
  if (!combined && (/세탁실|세탁소|빨래방|다용도실|리넨실|\blaundry\b/i.test(name) || /^(?:세탁|리넨|린넨|하우스키핑)(?:[·\s/]|$)/i.test(name))) return { kind: "utility", spaceProfile: "laundry" };
  if (/^(?:주방|키친|조리실|탕비실|kitchen\b|pantry\b)/i.test(name)) return { kind: "kitchen", spaceProfile: "kitchen" };
  if (/^(?:기계실|열원실|실외기실|공조실|mechanical\b)/i.test(name)) return { kind: "utility", spaceProfile: "mechanical" };
  if (/교실|강의실|모둠실|수업실|\bclassroom\b/i.test(name)) return { kind: "classroom" };
  return {};
}
function family(asset, cats) {
  const kind = asset?.kind;
  const text = [asset?.name, asset?.category, asset?.cat].filter(Boolean).join(" ");
  const is = (...keys) => keys.some((key) => cats.includes(key));
  if (kind === "washer" || is("wash", "dry", "laundry_b2b")) return "laundry";
  if (kind === "airdresser" || is("airdresser", "shoe")) return "garment";
  if (kind === "outdoor" || is("sac_ctr", "sac_ehs", "sac_cold") && !kind) {
    return /칠러|chiller|보일러|급탕|히트펌프 배관/i.test(text) || is("sac_ctr", "sac_ehs") ? "plant" : "outdoorUnit";
  }
  if (kind === "fridge" || is("ref_home", "ref_bi", "ref_comm", "kimchi")) {
    if (/미니바|mini.?bar/i.test(text)) return "minibar";
    if (/와인셀러|wine\s*cooler/i.test(text)) return "wine";
    return /저온|저장고|업소용|상업용|쇼케이스/i.test(text) || is("ref_comm") ? "cold" : "kitchen";
  }
  if (["dishwasher", "induction", "hood", "oven"].includes(kind) || is("dish", "range", "oven", "mw", "hood")) return "kitchen";
  if (is("htv") || /호텔\s*TV|hotel\s*tv/i.test(text)) return "guestTV";
  if (is("iwb") || /전자칠판|Flip\s*Pro/i.test(text)) return "teaching";
  if (is("g_cinema") || /시네마\s*LED|\bOnyx\b/i.test(text)) return "cinema";
  if (is("lcd_out", "led_out") || kind === "display" && /실외|옥외/i.test(text)) return "outdoorDisplay";
  if (kind === "kiosk" || is("g_kiosk")) return "kiosk";
  if (kind === "printer" || is("mfp", "dmfp")) return "printer";
  if (["laptop", "monitor", "desktop", "tablet", "phone"].includes(kind) || is("nb", "mon", "desk", "tab", "phone", "cb")) return "work";
  if (kind === "display" || is("lcd_std", "lcd_win", "vwall", "led_in", "btv", "epaper", "spatial", "tv")) return "display";
  return null;
}
export function dssRoomFit(room, asset, cats = [], uses = dssRoomUses(room)) {
  const kind = room.kind;
  const inKind = (...kinds) => kinds.includes(kind);
  switch (family(asset, cats)) {
    case "laundry":
      return uses.has("laundry") ? 100 : -1;
    case "garment":
      return uses.has("garment") ? 100 : uses.has("laundry") ? 85 : inKind("bedroom", "retail") ? 55 : -1;
    case "plant":
      return uses.has("plant") ? 100 : kind === "outdoor" ? 75 : -1;
    case "outdoorUnit":
      return kind === "outdoor" ? 100 : uses.has("plant") ? 85 : -1;
    case "outdoorDisplay":
      return kind === "outdoor" || /외벽|외부|옥외|드라이브스루|\bDT\b/i.test(room.name) ? 100 : -1;
    case "cold":
      return uses.has("cold") ? 100 : kind === "kitchen" || uses.has("kitchen") ? 70 : kind === "retail" || room.foodServiceSite ? 55 : -1;
    case "kitchen":
      return uses.has("kitchen") || kind === "kitchen" ? 100 : room.foodServiceSite || /모델하우스|키친\s*쇼룸/.test(room.name) ? 65 : -1;
    case "minibar":
      return kind === "bedroom" ? 100 : inKind("lounge", "dining", "kitchen") ? 60 : -1;
    case "wine":
      return /바\b|와인|wine/i.test(room.name) && inKind("dining", "lounge", "retail") ? 100 : inKind("kitchen", "dining", "lounge", "retail") ? 65 : -1;
    case "guestTV":
      return kind === "bedroom" ? 100 : kind === "lounge" ? 70 : -1;
    case "teaching":
      return inKind("meeting", "classroom") ? 100 : inKind("study", "office", "theatre") ? 65 : -1;
    case "cinema":
      return kind === "theatre" || uses.has("stage") ? 100 : -1;
    case "kiosk":
      return uses.has("entry") || kind === "reception" ? 100 : inKind("retail", "dining", "lounge", "theatre", "medical") ? 70 : -1;
    case "printer":
      return uses.has("print") ? 100 : inKind("office", "study", "classroom", "meeting") ? 75 : inKind("retail", "warehouse", "utility") ? 35 : -1;
    case "work":
      return inKind("office", "study", "classroom", "meeting") ? 80 : inKind("reception", "retail", "medical", "warehouse") ? 55 : 0;
    case "display":
      return inKind("reception", "retail", "dining", "theatre") ? 80 : inKind("classroom", "meeting", "lounge", "fitness", "medical") ? 55 : 0;
    default:
      return 0;
  }
}
export function repairDssRooms(rooms, { assetOf = () => null, catsOf = () => [], productIds, limit = Infinity } = {}) {
  const result = rooms.map((room) => ({ ...room, products: [] }));
  const uses = rooms.map(dssRoomUses);
  const assigned = /* @__PURE__ */ new Set();
  for (const id of productIds || new Set(rooms.flatMap((room) => room.products || []))) {
    const asset = assetOf(id), cats = catsOf(id);
    const scores = rooms.map((room, i) => dssRoomFit(room, asset, cats, uses[i]));
    const wanted = rooms.map((room, i) => (room.products || []).includes(id) ? i : -1).filter((i) => i >= 0);
    const retained = wanted.filter((i) => (scores[i] >= 0 || rooms[i].manualProducts?.includes(id)) && result[i].products.length < limit);
    const best = scores.reduce((current, score, i) => score > 0 && result[i].products.length < limit && (current < 0 || score > scores[current] || score === scores[current] && result[i].products.length < result[current].products.length) ? i : current, -1);
    for (const i of retained.length ? retained : best >= 0 ? [best] : []) {
      result[i].products.push(id);
      assigned.add(id);
    }
  }
  for (const [i, room] of result.entries()) {
    const originalOrder = new Map((rooms[i].products || []).map((id, index) => [id, index]));
    room.products.sort((a, b) => (originalOrder.get(a) ?? originalOrder.size) - (originalOrder.get(b) ?? originalOrder.size));
  }
  return { rooms: result, assigned };
}
const FRONT_CLEARANCE = { washer: 0.85, dishwasher: 0.85, fridge: 0.8, airdresser: 0.75, outdoor: 0.7, floorac: 0.55, printer: 0.65, kiosk: 0.9, oven: 0.65, water: 0.5 };
const DESKS = ["desk", "reception", "conference", "table", "counter"];
const PREP_TOPS = ["counter", "island", "sink", "reception"];
const DEVICES = ["tablet", "phone", "laptop", "monitor", "desktop", "watch", "earbuds", "headset", "headphone", "microphone", "turntable", "mixer", "amplifier"];
const CEILING = ["cassette", "cassette360", "light"];
const WALL = ["display", "hood", "wallac", "sensor"];
function role(asset) {
  if (asset.placementSurface === "floor") return "floor";
  if (CEILING.includes(asset.kind)) return "ceiling";
  if (asset.kind === "sensor" && /스마트태그|smarttag/i.test(asset.name)) return "surface";
  if (WALL.includes(asset.kind) && asset.placementSurface !== "surface") return "wall";
  if (asset.placementSurface === "surface" || DEVICES.includes(asset.kind) || ["induction", "oven", "water", "kiosk"].includes(asset.kind) || asset.kind === "printer" && asset.size[1] < 0.55) return "surface";
  return "floor";
}
export function dssProductOrder(a, b) {
  const priority = (asset) => asset.kind === "hood" ? 5 : asset.kind === "induction" ? 0 : ["washer", "dishwasher", "fridge", "outdoor"].includes(asset.kind) ? 1 : role(asset) === "wall" ? 2 : role(asset) === "surface" ? 4 : 3;
  return priority(a) - priority(b) || b.size[0] * b.size[2] - a.size[0] * a.size[2] || a.id.localeCompare(b.id);
}
const overlaps = (a, b) => a.x < b.x + b.w - 0.01 && a.x + a.w > b.x + 0.01 && a.z < b.z + b.d - 0.01 && a.z + a.d > b.z + 0.01 && a.y < b.y + b.h - 0.02 && a.y + a.h > b.y + 0.02;
export function dssAccessArea(object, asset, box) {
  const length = asset?.productId && FRONT_CLEARANCE[asset.kind];
  if (!length || !box || object.mount === "wall" || object.mount === "ceiling") return null;
  const f = frontVector(object, asset);
  if (Math.abs(f.x) > Math.abs(f.z)) return { x: f.x > 0 ? box.x + box.w : box.x - length, z: box.z, w: length, d: box.d, y: 0, h: 1.1 };
  return { x: box.x, z: f.z > 0 ? box.z + box.d : box.z - length, w: box.w, d: length, y: 0, h: 1.1 };
}
export function preservesDssAccess(object, room, objects, assets, bounds, accessAreas) {
  if (assets[object.assetId]?.kind === "rug") return true;
  const box = bounds(object, assets);
  const area = dssAccessArea(object, assets[object.assetId], box);
  if (area && (area.x < room.x - 0.01 || area.z < room.z - 0.01 || area.x + area.w > room.x + room.width + 0.01 || area.z + area.d > room.z + room.depth + 0.01)) return false;
  for (const other of objects) {
    if (other.id === object.id || other.roomId !== room.id || assets[other.assetId]?.kind === "rug") continue;
    const otherBox = bounds(other, assets);
    const reserved = accessAreas ? accessAreas.get(other.id) : dssAccessArea(other, assets[other.assetId], otherBox);
    if (reserved && overlaps(box, reserved)) return false;
    if (area && other.id !== object.supportId && overlaps(area, otherBox)) return false;
  }
  return true;
}
function* wallPositions(room, asset, base, bounds, assets, inset, preferred) {
  const center = { x: room.x + room.width / 2, z: room.z + room.depth / 2 };
  const sides = [{ axis: "x", start: room.x, span: room.width, edge: room.z, sign: 1 }, { axis: "z", start: room.z, span: room.depth, edge: room.x + room.width, sign: -1 }, { axis: "z", start: room.z, span: room.depth, edge: room.x, sign: 1 }, { axis: "x", start: room.x, span: room.width, edge: room.z + room.depth, sign: -1 }];
  if (preferred) sides.sort((a, b) => Math.abs(preferred[a.axis === "x" ? "z" : "x"] - a.edge) - Math.abs(preferred[b.axis === "x" ? "z" : "x"] - b.edge));
  for (const side of sides) {
    const cross = side.axis === "x" ? "z" : "x";
    const rotation = faceRotation({ ...center, [cross]: side.edge }, center, asset);
    const { w, d } = bounds({ ...base, rotation }, assets);
    const half = (side.axis === "x" ? w : d) / 2, depth = (side.axis === "x" ? d : w) / 2;
    const min = side.start + half + 0.14, max = side.start + side.span - half - 0.14;
    if (min > max) continue;
    const wanted = Math.min(max, Math.max(min, preferred?.[side.axis] ?? side.start + side.span * 0.5));
    const along = /* @__PURE__ */ new Set([wanted, min, max]);
    for (let p = min; p < max; p += 0.2) along.add(p);
    for (const coordinate of [...along].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))) {
      yield { ...base, [side.axis]: coordinate, [cross]: side.edge + side.sign * (depth + inset), rotation };
    }
  }
}
function* surfacePositions(room, asset, base, objects, assets, bounds) {
  const prep = ["induction", "oven", "water"].includes(asset.kind);
  const kinds = prep ? PREP_TOPS : asset.kind === "kiosk" ? ["reception", "counter", "island"] : DESKS;
  const supports = objects.filter((o) => kinds.includes(assets[o.assetId].kind)).sort((a, b) => kinds.indexOf(assets[a.assetId].kind) - kinds.indexOf(assets[b.assetId].kind));
  for (const support of supports) {
    const host = assets[support.assetId];
    const elevation = support.elevation + (host.supportSurfaceHeight ?? host.size[1]) + 0.025;
    if (elevation > 1.3 || elevation + asset.size[1] > room.height - 0.12) continue;
    const chair = objects.find((o) => o.facing?.activity === "work" && o.facing.targetId === support.id);
    const toward = asset.kind === "kiosk" ? { x: room.x + room.width * 0.5, z: room.z + room.depth } : chair;
    const rotation = toward ? faceRotation(support, toward, asset) : support.rotation;
    const top = bounds(support, assets);
    const footprint = bounds({ ...base, rotation }, assets);
    const freeX = (top.w - footprint.w) / 2 - 0.035, freeZ = (top.d - footprint.d) / 2 - 0.035;
    if (freeX < 0 || freeZ < 0) continue;
    const f = frontVector({ rotation }, asset);
    const offset = asset.kind === "monitor" ? -0.16 : asset.kind === "laptop" ? 0.13 : 0;
    const clamp = (distance, max) => Math.max(-max, Math.min(max, distance));
    const dx = clamp(f.x * offset, freeX), dz = clamp(f.z * offset, freeZ);
    const sideX = Math.abs(f.z) * freeX, sideZ = Math.abs(f.x) * freeZ;
    const slots = asset.kind === "desktop" ? [[sideX, sideZ], [-sideX, -sideZ], [dx, dz]] : [[dx, dz], [dx - sideX, dz - sideZ], [dx + sideX, dz + sideZ], [-freeX, -freeZ], [freeX, -freeZ], [-freeX, freeZ], [freeX, freeZ]];
    for (const [x, z] of slots) yield { ...base, x: support.x + clamp(x, freeX), z: support.z + clamp(z, freeZ), rotation, elevation, supportId: support.id, mount: "surface" };
  }
}
export function placeDssProduct(room, asset, base, objects, assets, { bounds, fits }) {
  const accessAreas = new Map(objects.map((o) => [o.id, dssAccessArea(o, assets[o.assetId], bounds(o, assets))]));
  const valid = (candidate) => candidate.elevation >= 0 && candidate.elevation + asset.size[1] <= room.height - 0.08 && fits(candidate, room, objects, assets) && preservesDssAccess(candidate, room, objects, assets, bounds, accessAreas);
  const mount = role(asset);
  if (mount === "ceiling") {
    const elevation2 = room.height - asset.size[1] - 0.12;
    for (const [x, z] of [[0.5, 0.45], [0.25, 0.45], [0.75, 0.45], [0.5, 0.22], [0.5, 0.7], [0.25, 0.22], [0.75, 0.22], [0.25, 0.7], [0.75, 0.7]]) {
      const candidate = { ...base, x: room.x + room.width * x, z: room.z + room.depth * z, elevation: elevation2, mount };
      if (valid(candidate)) return [candidate];
    }
    return [];
  }
  if (mount === "surface") {
    for (const candidate of surfacePositions(room, asset, base, objects, assets, bounds)) if (valid(candidate)) return [candidate];
    const supportId = ["induction", "oven", "water"].includes(asset.kind) ? "furniture:counter" : asset.kind === "kiosk" ? "furniture:reception" : "furniture:desk";
    const supportAsset = assets[supportId];
    if (!supportAsset) return [];
    const stand = { ...base, assetId: supportId, id: base.id + "-stand", mount: "floor" };
    for (const support of wallPositions(room, supportAsset, stand, bounds, assets, 0.16)) {
      if (!fits(support, room, objects, assets) || !preservesDssAccess(support, room, objects, assets, bounds, accessAreas)) continue;
      for (const candidate of surfacePositions(room, asset, base, [support], assets, bounds)) if (valid(candidate)) return [support, candidate];
    }
    return [];
  }
  const kind = asset.kind;
  const find = (...kinds) => objects.find((o) => kinds.includes(assets[o.assetId].kind));
  const target = kind === "hood" ? find("induction") : kind === "dishwasher" ? find("sink") : kind === "washer" ? find("washer") : kind === "display" && room.kind === "bedroom" ? find("bed") : kind === "display" && ["theatre", "classroom"].includes(room.kind) ? find("stage") : null;
  const preferred = kind === "display" && room.kind === "bedroom" && target ? { x: target.x, z: target.z <= room.z + room.depth / 2 ? room.z + room.depth : room.z } : kind === "kiosk" ? { x: room.x + room.width * 0.72, z: room.z + room.depth } : target;
  const elevation = mount === "wall" ? Math.min(kind === "wallac" ? 2.2 : kind === "hood" ? 1.65 : kind === "display" ? 1.2 : 1.45, room.height - asset.size[1] - 0.15) : 0;
  const inset = ["outdoor", "floorac"].includes(kind) ? 0.32 : kind === "purifier" ? 0.28 : 0.15;
  for (const candidate of wallPositions(room, asset, { ...base, mount, elevation }, bounds, assets, inset, preferred)) {
    if (kind === "hood" && target && Math.hypot(candidate.x - target.x, candidate.z - target.z) > 1.2) continue;
    if (valid(candidate)) return [candidate];
  }
  return [];
}
