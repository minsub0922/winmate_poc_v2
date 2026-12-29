import { mainVariant } from "./template-composition.js";
import { dssRoomTraits } from "./dss-placement.js";
import { SPACE_EQUIPMENT_VERSION, SPACE_PROFILES } from "./space-equipment.js";
import { SPACE_CHARACTER_VERSION, spaceCharacter } from "./space-characters.js";
const nameKey = (value) => String(value || "").toLowerCase().replace(/[\s·/,.()\-_]+/g, "");
const indexes = /* @__PURE__ */ new WeakMap();
const executiveOffice = /^(?:대표(?:이사)?실|사장실|회장실|임원실|실장실|CEO\s*(?:실|office))$/i;
function catalogRooms(library) {
  if (!indexes.has(library)) {
    const entries = /* @__PURE__ */ new Map();
    for (const template of library.templates || []) {
      if (template.scope !== "single" || template.variant !== mainVariant(library) || template.id.startsWith("case-")) continue;
      const room = template.rooms[0];
      if (!room?.spaceProfile) continue;
      const key = `${template.industry}|${nameKey(room.name)}`;
      if (!entries.has(key)) entries.set(key, []);
      entries.get(key).push(room);
    }
    indexes.set(library, entries);
  }
  return indexes.get(library);
}
const namedProfiles = [["computerlab", /전산실|컴퓨터실|컴퓨터\s*실습|PC\s*(?:방|좌석|실)|computer\s*lab/i], ["library", /도서관|자료\s*열람실|\blibrary\b/i], ["focus", /1\s*인\s*(?:집중|독서)|집중실|개인\s*집중/], ["homestudy", /가정\s*학습|홈\s*스터디/], ["digitalclass", /미래교실|모둠실|디지털\s*교실/], ["nursing", /간호\s*(?:스테이션|데스크)|케어\s*스테이션/], ["ward", /병실|입원실|입원\s*병동|처치실/], ["clinic", /외래\s*진료|진료실|시술\s*공간|수술실|검진실/], ["laboratory", /연구실|실험실|검사\s*실험/], ["production", /생산\s*라인|클린룸|조립\s*라인/], ["coldstore", /냉장\s*[·/및]?\s*냉동\s*보관|냉동\s*창고|냉장\s*진열|저온\s*보관/], ["warehouse", /출하장|물류\s*창고|피킹|수장고/], ["laundry", /코인\s*세탁|세탁실|빨래방|리넨실|하우스키핑/], ["garment", /피팅룸|분장실|라커룸|락커룸|겉옷\s*케어/], ["mechanical", /기계실|열원\s*설비|급탕\s*설비|실외기실|통신\s*국사/], ["administration", /출력\s*(?:실|코너|거점)|인쇄실|교무실|행정실/], ["operations", /관제실|통합\s*관제|상황실|부조정실|방재실/], ["dorm", /기숙사|생활관/], ["homebedroom", /침실\s*[·/].*(?:공부방|알파룸|드레스룸)/], ["bedroom", /객실\s*(?:침실)?$|투숙객\s*객실|원룸/], ["bedroom", /\bguest\s*room\b/i], ["entry", /^(?:공용\s*)?현관(?:\s|[·/]|$)/], ["selfservice", /무인\s*(?:결제|체크인|점포|발권|운영)|셀프\s*(?:계산|체크인)|ATM\s*존/i], ["waiting", /대기실|대기열|대합실|환승통로|입국장|창구\s*대기/], ["kids", /키즈\s*(?:존|실내)|놀이존|어린이\s*놀이/], ["living", /^(?:객실\s*)?거실(?:\s|[·/]|$)|스위트\s*[·/].*라운지/], ["immersive", /몰입\s*체험|미디어\s*아트\s*체험/], ["billboard", /건물\s*외벽|랜드마크\s*외벽|파사드|외벽\s*대형\s*전광판/], ["outdoorinfo", /거리\s*미디어폴|옥외\s*안내/], ["field", /야외\s*작업장|현장\s*유지보수|하천\s*[·/].*재난/]];
function serviceProfile({ name, customPurpose, note }, customer) {
  if (/서비스\s*센터.*(?:대기|라운지)/u.test(name)) return "waiting";
  if (/서비스\s*센터.*상담/u.test(name)) return "consultation";
  if (/서비스\s*센터.*(?:접수|안내)/u.test(name)) return "reception";
  const automotive = /자동차|오토모티브|모터스|차량\s*(?:정비|점검|수리)/u.test([name, customer, customPurpose, note].join(" "));
  if (/정비소|카\s*센터|(?:자동차|차량)\s*(?:정비|점검|수리)/u.test(name) || automotive && /정비\s*(?:공장|작업장)/u.test(name)) return "automotive-service";
  if (!/서비스\s*센터\s*$/u.test(name)) return void 0;
  return automotive ? "automotive-service" : "reception";
}
export function roomPurpose(room, industry, library, { customer, sourceProfile } = {}) {
  const key = nameKey(room.name);
  const catalog = library && catalogRooms(library).get(`${industry}|${key}`);
  const source = catalog?.find((r) => r.spaceId === (room.sourceSpaceId || room.id) || r.key === (room.sourceSpaceId || room.id)) || (catalog?.length === 1 || catalog?.every((r) => r.spaceProfile === catalog[0].spaceProfile) ? catalog?.[0] : catalog?.find((r) => r.kind === room.kind));
  const traits = dssRoomTraits(room);
  const named = namedProfiles.find(([, pattern]) => pattern.test(room.name))?.[0] || traits.spaceProfile;
  const inferredProfile = [room.spaceProfile, serviceProfile(room, customer), sourceProfile, source?.spaceProfile, named].find((p) => Object.hasOwn(SPACE_PROFILES, p) && (!room.kindEdited || SPACE_PROFILES[p].kind === room.kind));
  const profile = !room.kindEdited && (inferredProfile === "consultation" || !inferredProfile) && executiveOffice.test(String(room.name).trim()) ? "office" : inferredProfile;
  const kind = profile ? SPACE_PROFILES[profile].kind : room.kindEdited ? room.kind : traits.kind || room.kind;
  const character = spaceCharacter({ name: room.name, kind, spaceProfile: profile, layoutCompositionVersion: SPACE_CHARACTER_VERSION }, industry);
  const capacity = source?.spaceProfile === profile ? source?.capacity : SPACE_PROFILES[profile]?.capacity;
  return { kind, ...profile ? { spaceProfile: profile, equipmentPolicyVersion: SPACE_EQUIPMENT_VERSION } : {}, ...profile || character ? { layoutCompositionVersion: SPACE_CHARACTER_VERSION } : {}, ...capacity && (room.capacity == null || room.capacity === "") ? { capacity } : {} };
}
