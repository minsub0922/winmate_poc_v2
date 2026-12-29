import { roomPurpose } from "./room-purpose.js";
import { SPACE_CHARACTER_VERSION, spaceCharacter } from "./space-characters.js";
import { hasPurposeFurniture } from "./space-dressing.js";
import { mainVariant, TEMPLATE_ROOM } from "./template-composition.js";
export const ROOM_DESIGN_VERSION = 1;
const facilities = [[/^(?:스마트\s*)?물류\s*센터(?:\s*[·/]\s*콜드체인)?$/, "v-mf_lo_s2", "fulfillment"], [/^(?:(?:공동|주거)\s*)?아파트$/, "v-rs_ap_s2", "family-kitchen"], [/^오피스텔$/, "v-rs_of_s2", "studio-kitchen"], [/^(?:(?:관광|비즈니스|대형)\s*)?호텔$/, "v-ht_m_s2", "guest-room"], [/^(?:백화점|복합\s*쇼핑몰|쇼핑몰)$/, "v-rt_mall_s3", "department-store"], [/^(?:상가|상업\s*시설)$/, "v-rt_mall_s3", "small-shop"], [/^(?:r\s*&\s*d|연구\s*개발)\s*(?:시설|센터|공간)?$/i, "v-ed_un_s5", "research-lab"], [/^(?:극장|영화관|시네마|멀티플렉스)$/, "v-vn_ci_s2", "cinema"]];
const sourceIndexes = /* @__PURE__ */ new WeakMap();
const normalizedName = (name) => name.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
const inferredProfile = (name) => {
  if (/저온\s*창고|피킹|출고장|물류\s*창고/.test(name)) return "warehouse";
  if (/^(?:일반\s*)?사무(?:실|\s*공간)?$/.test(name)) return "office";
  return void 0;
};
function authoredRoom(room, industry, library) {
  if (!sourceIndexes.has(library)) {
    sourceIndexes.set(library, library.templates.filter((t) => t.scope === "single" && t.variant === mainVariant(library) && !t.id.startsWith("case-")));
  }
  const entries = sourceIndexes.get(library);
  const name = normalizedName(room.name);
  const matches = entries.filter((t) => normalizedName(t.rooms[0].name) === name && (!room.kindEdited || t.rooms[0].kind === room.kind));
  return entries.find((t) => t.rooms[0].key === (room.sourceSpaceId || room.id) && (!room.kindEdited || t.rooms[0].kind === room.kind)) || matches.find((t) => t.industry === industry) || (matches.length === 1 ? matches[0] : void 0);
}
export function prepareInteriorRoom(room, industry, library, context) {
  const selected = room.templateCandidates?.length && room.sourceTemplateId && library.templates.find((t) => t.id === room.sourceTemplateId && t.scope === "single" && t.rooms.length === 1 && (!room.kindEdited || t.rooms[0].kind === room.kind));
  const facility = !selected && !room.kindEdited && facilities.find(([name]) => name.test(room.name.trim()));
  const authored = selected || (facility ? library.templates.find((t) => t.id === facility[1] + "-" + mainVariant(library)) : authoredRoom(room, industry, library));
  const source = authored?.rooms[0];
  const profile = facility && source ? source.spaceProfile : room.spaceProfile || !source && inferredProfile(room.name);
  const purpose = roomPurpose({ ...room, ...profile ? { spaceProfile: profile } : {} }, industry, library, { ...context, sourceProfile: source?.spaceProfile });
  const matchingSource = source && source.spaceProfile === purpose.spaceProfile;
  const composition = purpose.layoutCompositionVersion || matchingSource && authored.compositionVersion;
  const characterSource = matchingSource ? source : { ...room, ...purpose };
  const character = (room.spaceProfile === purpose.spaceProfile || !room.spaceProfile ? room.character : null) || composition && spaceCharacter({ ...characterSource, layoutCompositionVersion: SPACE_CHARACTER_VERSION }, characterSource === source ? authored.industry : industry);
  return { ...room, ...purpose, ...composition ? { layoutCompositionVersion: composition } : {}, ...matchingSource ? { sourceTemplateId: authored.id } : {}, ...character ? { character } : {}, ...facility && authored ? { designUse: facility[2], style: room.style || authored.style } : {} };
}
const layouts = { "cold-aisle": ["중앙 저온 작업 통로 양쪽에 길게 배치한 보관 랙", 5.5, 5.3], "cold-perimeter": ["한쪽에 긴 저온 보관 랙, 반대편 검수 작업대", 4.6, 4.6], "dispatch-cross": ["뒤쪽 피킹 랙에서 가로 포장 컨베이어, 출입구 양옆 출고 대기", 5.7, 5.5], "dispatch-side": ["한쪽 벽을 따라 포장·출고, 반대쪽 카트 대기", 4.6, 4.6], "fulfillment-split": ["한쪽 입고·보관 랙, 맞은편 피킹·검수, 가운데 운반 통로", 5.7, 5.5], "control-rows": ["공용 화면 쪽을 보는 모니터링 콘솔과 후면 통로", 5.8, 5.3], "control-banks": ["공용 화면을 보는 좌우 콘솔 그룹과 중앙 통로", 7.7, 5.3], "control-response": ["공용 화면 앞 상황 공유 공간을 비우고 뒤쪽에 좌우 관제 콘솔", 7.7, 6.6], "office-bench": ["마주 보는 공유 데스크와 외곽 진입 동선", 5.8, 5.3], "office-pods": ["좌우 두 업무 구역과 중앙 진입 동선", 7.7, 5.3], "family-island": ["ㄱ자 조리대와 싱크, 중앙 아일랜드의 주거 주방", 5.9, 5.4], "kitchenette": ["한쪽 벽 조리대와 맞은편 작은 식사 자리", 4.5, 4.5], "guest-suite": ["객실 침대와 수하물 거치, 측면 업무 공간", 5.4, 5.1], "retail-islands": ["중앙 상품 진열 섬과 외곽 순환 동선, 별도 결제", 5.7, 5.2], "retail-wall": ["벽면 상품 진열, 입구 근처 결제와 비워 둔 매장 중앙", 4.6, 4.6], "research-benches": ["서로 마주 보지 않는 실험 벤치 구역과 별도 분석 자리", 5.7, 5.3], "cinema-aisle": ["상영면을 향하는 좌우 좌석과 중앙 입장 통로", 5.6, 5.5] };
function arrangementIds(room) {
  switch (room.designUse) {
    case "fulfillment":
      return ["fulfillment-split", "dispatch-cross", "dispatch-side"];
    case "family-kitchen":
      return ["family-island", "kitchenette"];
    case "studio-kitchen":
      return ["kitchenette"];
    case "guest-room":
      return ["guest-suite"];
    case "department-store":
      return ["retail-islands", "retail-wall"];
    case "small-shop":
      return ["retail-wall"];
    case "research-lab":
      return ["research-benches"];
    case "cinema":
      return ["cinema-aisle"];
  }
  if (room.kind === "warehouse") {
    if (room.character === "cold-warehouse") return ["cold-aisle", "cold-perimeter"];
    if (room.character === "shipping-dock") return ["dispatch-cross", "dispatch-side"];
    if (room.spaceProfile === "laboratory") return ["research-benches"];
  }
  if (room.spaceProfile === "kitchen") {
    if (room.id === "rs_of_s2") return ["kitchenette"];
    if (room.id === "rs_ap_s2") return ["family-island"];
  }
  if (room.spaceProfile === "operations" && !hasPurposeFurniture(room) && ["control-room", "command-room", "plant-control", "sub-control"].includes(room.character)) {
    return /방재|통합|상황|지휘|MES/.test(room.name) ? ["control-response", "control-banks", "control-rows"] : ["control-rows", "control-banks"];
  }
  if (room.spaceProfile === "office" && (!room.character || ["back-office", "medical-office"].includes(room.character))) {
    return /본사|업무층|공유/.test(room.name) ? ["office-pods", "office-bench"] : ["office-bench", "office-pods"];
  }
  return [];
}
export function interiorOptions(room) {
  const width = room.width === "" || room.width == null ? TEMPLATE_ROOM.width : Number(room.width);
  const depth = room.depth === "" || room.depth == null ? TEMPLATE_ROOM.depth : Number(room.depth);
  return arrangementIds(room).flatMap((id) => {
    const [summary, minWidth, minDepth] = layouts[id];
    return width >= minWidth && depth >= minDepth ? [{ id, summary }] : [];
  });
}
