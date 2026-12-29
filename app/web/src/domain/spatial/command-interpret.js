import { spatialAssetName } from "./catalog.js";
const MOVE = /(?:옮겨(?:야(?:\s*(?:해|겠어))?)?|옮기기|옮기고\s*싶어|이동(?:해|시켜)?|움직여|움직이게\s*해|밀어|당겨)(?:\s*(?:줘(?:요)?|주세요|줄래|봐(?:요)?|요))?[.!?\s]*$/u;
const SMALL = /(?:^|\s)(?:아주\s+)?(?:조금|쪼금|살짝|약간|좀|미세하게)(?:만)?(?=\s|$)/gu;
const DIRECTION = /(?:^|\s)(왼(?:쪽)?|오른(?:쪽)?|앞(?:쪽)?|뒤(?:쪽)?|위(?:쪽)?|아래(?:쪽)?|좌측|우측)(?:으?로)?(?=\s|$)/gu;
const DIRECTIONS = { 왼: "left", 좌측: "left", 오른: "right", 우측: "right", 앞: "forward", 뒤: "back", 위: "back", 아래: "forward" };
const SUBJECT = /(?:을|를|은|는|이|가)$/u;
const PRONOUN = /^(?:이거|그거|이것|그것|선택한 (?:것|거|오브젝트|가구|제품))$/u;
const UNRESOLVED = { operations: [], explanation: "옮길 오브젝트를 특정할 수 없어 배치를 유지했어요." };
export function plannedRoomIds(scene, operations) {
  if (!scene) return [];
  const targets = /* @__PURE__ */ new Set();
  for (const { roomId, objectId } of operations) {
    targets.add(roomId);
    if (objectId) targets.add(scene.objects.find((object) => object.id === objectId)?.roomId);
  }
  return scene.rooms.filter((room) => targets.has(room.id)).map((room) => room.id);
}
export function promptRoomIds(scene, prompt, mentions, assets, { roomId, recentId, localPlan } = {}) {
  if (!scene) return [];
  const normalize = (value) => value.normalize("NFKC").toLowerCase();
  const words = normalize(prompt.replace(/@\[[^\]]+\]/gu, " "));
  const targets = new Set(mentions.filter((mention) => mention.kind === "room").map((mention) => mention.id));
  const taggedObjects = new Set(mentions.filter((mention) => mention.kind === "object").map((mention) => mention.id));
  for (const object of scene.objects) if (taggedObjects.has(object.id)) targets.add(object.roomId);
  const matches = scene.rooms.flatMap(({ id, name }) => normalize(name).split(/\s*[/·]\s*/u).map((name2) => ({ id, name: name2 }))).filter(({ name }) => name && words.includes(name));
  for (const room of matches) {
    const longerNames = matches.filter((match) => match.name !== room.name && match.name.includes(room.name));
    if (longerNames.reduce((text, match) => text.replaceAll(match.name, " "), words).includes(room.name)) targets.add(room.id);
  }
  if (targets.size) return [...targets];
  if (/(?:모든\s*공간|전체\s*(?:공간|배치)|공간\s*전체)/u.test(words)) return scene.rooms.map((room) => room.id);
  if (mentions.some((mention) => mention.kind === "space")) return [];
  const localTargets = plannedRoomIds(scene, localPlan?.operations || []);
  if (localTargets.length) return localTargets;
  const terms = new Set(words.match(/[\p{L}\p{N}-]+/gu)?.map((word) => word.replace(SUBJECT, "")));
  const namedRooms = /* @__PURE__ */ new Set(), similarRooms = /* @__PURE__ */ new Set();
  for (const object of scene.objects) {
    const asset = assets[object.assetId];
    if (!asset) continue;
    const name = normalize(spatialAssetName(asset)), noun = name.split(/\s+/u).at(-1);
    if ([name, asset.model].some((label) => label?.length >= 2 && words.includes(normalize(label)))) namedRooms.add(object.roomId);
    else if (noun.length >= 2 && terms.has(noun)) similarRooms.add(object.roomId);
  }
  const matchedRooms = namedRooms.size ? namedRooms : similarRooms;
  if (matchedRooms.size === 1) return [...matchedRooms];
  if (roomId) return [roomId];
  if (recentId) return plannedRoomIds(scene, [{ objectId: recentId }]);
  return scene.rooms.length === 1 ? [scene.rooms[0].id] : [];
}
export function spatialVectorDirection(vector, basis) {
  if (!vector || !basis) return void 0;
  const [x, z] = vector, right = x * basis.right[0] + z * basis.right[1], forward = x * basis.forward[0] + z * basis.forward[1];
  return Math.abs(right) >= Math.abs(forward) ? right > 0 ? "right" : "left" : forward > 0 ? "forward" : "back";
}
export function interpretSmallMove(prompt, mentions, scene, library, { selectedId, roomId, recentId, recentVector, basis } = {}) {
  if (!scene || mentions.length > 1 || mentions.some((m) => m.kind !== "object")) return null;
  const command = prompt.normalize("NFKC").trim(), verb = MOVE.exec(command);
  let subject = (verb ? command.slice(0, verb.index) : command.replace(/[.!?\s]+$/u, "")).trim();
  const tags = subject.match(/@\[[^\]]+\]/gu) || [];
  if (tags.length !== mentions.length) return null;
  subject = subject.replace(/@\[[^\]]+\](?:\s*(?:을|를|은|는|이|가)(?=\s|$))?/gu, " ").replace(/\s+/gu, " ").trim();
  if (![...subject.matchAll(SMALL)].length) return null;
  subject = subject.replace(SMALL, " ").trim();
  const directions = [...subject.matchAll(DIRECTION)];
  const continued = /(?:^|\s)더(?=\s|$)/u.test(subject);
  if (directions.length > 1 || !verb && !directions.length && !(continued && recentId)) return null;
  let direction = directions.length ? DIRECTIONS[directions[0][1].replace(/쪽$/u, "")] : verb?.[0].startsWith("당겨") ? "forward" : verb?.[0].startsWith("밀어") ? "back" : void 0;
  subject = subject.replace(DIRECTION, " ").replace(/(?:^|\s)더(?=\s|$)/gu, " ").replace(/\s+/gu, " ").trim();
  if (PRONOUN.test(subject)) subject = "";
  const tag = mentions[0];
  if (tag && subject) return null;
  const contextualId = selectedId || recentId;
  let object = scene.objects.find((o) => o.id === (tag?.id || contextualId));
  if (subject) {
    const assets = new Map(library.assets.map((asset) => [asset.id, asset]));
    const names = /* @__PURE__ */ new Set([subject, subject.replace(SUBJECT, "")]);
    const exact = [], similar = [];
    for (const placed of scene.objects) {
      const asset = assets.get(placed.assetId);
      if (!asset) continue;
      const name = spatialAssetName(asset);
      if (names.has(name) || names.has(asset.name) || names.has(asset.model)) exact.push(placed);
      else if ([...names].some((word) => word.length >= 2 && name.endsWith(" " + word))) similar.push(placed);
    }
    const matches = exact.length ? exact : similar;
    if (!matches.length) return null;
    const inRoom = matches.filter((o) => o.roomId === roomId);
    object = matches.length === 1 ? matches[0] : matches.find((o) => o.id === contextualId) || (inRoom.length === 1 ? inRoom[0] : null);
  } else if (!object && scene.objects.length === 1) {
    object = scene.objects[0];
  }
  if (!object) return UNRESOLVED;
  if (!direction && continued && object.id === recentId && recentVector && basis) {
    direction = spatialVectorDirection(recentVector, basis);
  }
  return { operations: [{ type: "move", objectId: object.id, amount: "slight", ...direction ? { direction } : {} }] };
}
export function revisesSpatialPlacement(previous, next) {
  if (previous.length !== next.length) return false;
  let changed = false;
  for (let i = 0; i < previous.length; i++) {
    const { patch: before, ...original } = previous[i], { patch: after, ...revised } = next[i];
    if (Object.keys(original).length !== Object.keys(revised).length || Object.entries(original).some(([k, v]) => v !== revised[k])) return false;
    if (before === after || before && after && Object.keys(before).length === Object.keys(after).length && Object.entries(before).every(([k, v]) => after[k] === v)) continue;
    if (original.type !== "add" || before || !Number.isFinite(after?.x) || !Number.isFinite(after?.z) || Object.keys(after).length !== 2) return false;
    changed = true;
  }
  return changed;
}
