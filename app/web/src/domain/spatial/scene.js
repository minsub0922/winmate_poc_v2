import {sameProduct} from './tile-forms.js';
import { STYLES } from './geometry.js';
import {withObject} from './catalog.js';
import { contextFurniture } from './furniture-catalog.js';
import { detailSupportError,placeDetailAsset } from './detail-placement.js';
import {roomGridColumns,templateDimensions,TEMPLATE_ROOM,currentTemplateId} from './template-composition.js';
import { placeClassroomTeacher, populateScenePeople } from "./people-layout.js";
import {SPACE_EQUIPMENT_VERSION,equipmentSupports} from './space-equipment.js';
import { spaceFurniturePlan, purposeFurniturePlan, purposeSeatCount, characterFurniture, essentialCharacterFurniture, dressSpace, prioritizeRoomFixtures, hasPurposeFurniture } from "./space-dressing.js";
import { detachedPersonAsset, peopleObjectError, objectBlocksPeople, partsBounds, spatialServingsError } from "./people-placement-geometry.js";
import {createComposer,isStaged,productPool,STAGED_COMPOSITION} from './space-compose.js';
import {composeSpace,SEATING_PLAN} from './space-plans.js';
import {PACK_OUTDOORS} from './plans/packs.js';
import {keyCast} from './space-cast.js';
import {WALL} from './room-shell.js';
import {productFamily} from './product-families.js';
import {addUsage} from './product-usage.js';
import {heldBy} from './object-state.js';
import {spaceCharacter,characterPlan,characterExtras,characterSwap,characterCapacity,dressCharacter} from './space-characters.js';
import { dssProductOrder, placeDssProduct, preservesDssAccess } from "./dss-placement.js";
import { interiorOptions, ROOM_DESIGN_VERSION } from "./interior-agent.js";
import { clearsDesignAisle, furnitureOptions, planFurniture, reachesDesignFixtures } from "./furniture-agent.js";
import { fitDefaultFurniture, furniturePlanningLibrary } from "./default-furniture-scale.js";
import { NATURAL_LAYOUT_VERSION, CLEARANCE, bindNaturalRelations, orientNaturalRelations, inspectNaturalLayout, reflowNaturalSeating, frontVector, faceRotation, facingTarget, spatialMoveGroup } from "./natural-layout.js";
export { inspectNaturalLayout, NATURAL_LAYOUT_VERSION } from './natural-layout.js';

export const SCENE_VERSION = 1;
export const round = n => Math.round(n*10000)/10000+0; // +0: no signed zero in saved scenes
export function fingerprint(value) {
  const canonical = v => Array.isArray(v) ? v.map(canonical) : v && typeof v==='object'
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])) : v;
  let h=2166136261;
  for (const c of JSON.stringify(canonical(value))) h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
export function roomKind(name) {
    const rules = [["office", /대표실|대표이사실|사장실|회장실|임원실|이사실|부사장실|전무실|상무실|본부장실|실장실|팀장실|부장실|센터장실|소장실|국장실|지점장실|집무실/], ["dining", /홀 테이블|레스토랑|식당/], ["kitchen", /주방|키친|냉장|다이닝|식품관/], ["fitness", /피트니스|체력|재활|스파/], ["bedroom", /객실|침실|기숙사|생활관/], ["medical", /병실|호실|간호|진료/], ["warehouse", /생산|물류|창고|출하|작업장|검사|클린룸/], ["utility", /기계실|열원|설비|실외기|천장|세탁|드레스|케어 존/], ["meeting", /회의|협업|미팅|상담실/], ["classroom", /강의|교실|모둠|수업실|학원|학교|가정 학습|\bclassroom\b/i], ["study", /스터디|집중실|도서관|전산실|출력/], ["theatre", /강당|공연|무대|빅보드|관중석|몰입|체험관|스튜디오/], ["office", /업무|본사|운영|관리실|관제|컨트롤|기록실|데스크|행정|영업점 창구/], ["outdoor", /외벽|광장|거리|야외|공원|하천|등하교|골프장|탐방로|외부/], ["reception", /입구|게이트|카운터|접수|리셉션|매표|로비|현관|개통/], ["retail", /매장|쇼룸|VMD|모델하우스|기념품/], ["lounge", /홀 테이블|라운지|거실|휴게|대기|대합실|컨코스|카페|식당/]];
  return rules.find(([,re])=>re.test(name))?.[0] || 'lounge';
}

export function inferProducts(text, products) {
  const patterns=[['qm55c',/QM|사이니지|메뉴보드|디스플레이/],['oh55a',/실외용|실외.*사이니지/],['led_outdoor',/실외 LED|빅보드|리본보드/],
    ['led_indoor',/LED|미디어 칼럼/],['thewall',/The Wall|더 월/],['vm55b',/비디오월/],['kiosk',/키오스크/],
    ['flip',/Flip|전자칠판|플립/],['hoteltv',/호텔 TV|호텔TV/],['smartmonitor',/모니터|PC|관리 화면/],['tabs11',/갤럭시 탭|태블릿|탭|단말/],
    ['xcover7',/XCover|러기드|엑스커버/],['galaxyA',/키즈|전용폰|스마트폰/],['book',/노트북|갤럭시 북/],['smarttag',/태그|센서/],
    ['wf1way',/무풍|1Way/],['wf4way',/4Way/],['ac360',/360|시스템에어컨/],['dvms2',/실외기|DVM/],['dvmchiller',/칠러|열원/],
    ['erv',/환기|전열/],['purifier',/공기청정/],['bi_fridge',/냉장|냉동|콜드체인/],['bi_induction',/인덕션|전기레인지/],
    ['bi_dish',/식기세척/],['laundry',/세탁|건조/],['airdresser',/에어드레서/],['harman',/JBL|하만|오디오|스피커/]];
  const ids=patterns.filter(([,re])=>re.test(text)).map(([id])=>id);
  if (/프린터|복합기|출력/.test(text)) { const p=products.find(a=>a.kind==='printer');if(p)ids.push(p.productId); }
  return [...new Set(ids)];
}

// Furniture plans are designed in normalized room coordinates; products keep their real size.
const PLANS = {
  dining:[...[[.26,.3],[.7,.3],[.26,.7],[.7,.7]].flatMap(([x,z])=>[['roundtable',x,z],['chair',x-.1,z,90],['chair',x+.1,z,-90],['chair',x,z-.12,180],['chair',x,z+.12]]),['plant',.88,.12],['plant',.1,.88]],
  meeting:[['rug',.5,.52],['table',.5,.5],['chair',.3,.35,180],['chair',.5,.35,180],['chair',.7,.35,180],['chair',.3,.66],['chair',.5,.66],['chair',.7,.66],['plant',.1,.14],['cabinet',.86,.17]],
  office:[['desk',.27,.3],['desk',.52,.3],['desk',.27,.66,180],['desk',.52,.66,180],['taskchair',.27,.44],['taskchair',.52,.44],['taskchair',.27,.52,180],['taskchair',.52,.52,180],['shelf',.86,.18],['plant',.87,.8]],
  lounge:[['rug',.49,.52],['sofa',.48,.29],['sofa',.24,.55,90],['roundtable',.49,.52],['chair',.75,.58,-90],['plant',.88,.16],['plant',.85,.8],['shelf',.26,.1]],
  kitchen:[['island',.51,.53],['counter',.48,.11],['sink',.14,.36,90],['chair',.35,.77],['chair',.6,.77],['plant',.88,.78]],
  bedroom:[['rug',.45,.57],['bed',.43,.4],['roundtable',.21,.29],['desk',.79,.66,90],['chair',.65,.66,-90],['cabinet',.79,.14],['plant',.12,.8]],
  medical:[['hospitalbed',.25,.34],['hospitalbed',.63,.34],['cabinet',.87,.15],['chair',.22,.76],['chair',.65,.76],['plant',.88,.82]],
  classroom:[['stage',.5,.14],...[[.24,.42],[.5,.42],[.76,.42],[.24,.72],[.5,.72],[.76,.72]].flatMap(([x,z])=>[['desk',x,z],['chair',x,z+.13]]),['shelf',.88,.15]],
  study:[...[[.23,.27],[.55,.27],[.23,.63],[.55,.63]].flatMap(([x,z])=>[['desk',x,z],['taskchair',x,z+.13]]),['shelf',.88,.3,90],['plant',.87,.82]],
  retail:[['shelf',.18,.18],['shelf',.52,.18],['island',.45,.5],['counter',.8,.66,90],['plant',.1,.8],['plant',.88,.15]],
  warehouse:[...[[.2,.25],[.53,.25],[.2,.6],[.53,.6]].map(([x,z])=>['rack',x,z]),['desk',.85,.78,90],['taskchair',.73,.78,-90]],
  utility:[['cabinet',.15,.18],['cabinet',.44,.18],['rack',.78,.5,90],['bench',.25,.68]],
  theatre:[['stage',.5,.18],...[.43,.64,.83].flatMap(z=>[.2,.4,.6,.8].map(x=>['chair',x,z])),['plant',.1,.13]],
  outdoor:[['bench',.22,.3],['bench',.7,.68,180],['plant',.12,.77],['plant',.85,.15],['bollard',.45,.88],['bollard',.6,.88]],
  fitness:[['treadmill',.24,.35],['treadmill',.53,.35],['bench',.45,.8],['cabinet',.84,.18],['plant',.88,.8]],
  reception:[['reception',.52,.29],['taskchair',.52,.14,180],['sofa',.19,.68,90],['roundtable',.42,.69],['plant',.12,.14],['plant',.85,.79]],
};
function seatingPlan(room,capacity){
  if(['office','study','classroom'].includes(room.kind)){
    const modern=room.layoutCompositionVersion>=3,fitCols=Math.max(1,Math.floor((room.width-1.8)/1.85)+1),cols=room.layoutReference?Math.min(fitCols,Math.max(1,Math.floor((room.layoutReference.width-1.5)/1.85))):modern?fitCols:Math.max(1,Math.floor((room.width-1.5)/1.85)),rows=Math.ceil(capacity/cols),span=rows*CLEARANCE.workRowPitch;
    if(span>room.depth-1.1)throw new Error(`${room.name}: ${capacity}석을 배치하기에는 공간이 작아요. 면적을 늘려 주세요.`);
    const out=[],start=room.layoutReference||modern?(room.width-((Math.min(cols,capacity)-1)*1.85+1.5))/2:.9;
    for(let i=0;i<capacity;i++){const x=(start+(i%cols)*1.85+.75)/room.width,z=(.55+Math.floor(i/cols)*CLEARANCE.workRowPitch+.375)/room.depth;
      out.push(['desk',x,z],['taskchair',x,z+.785/room.depth,180]);}
    return [...out,['plant',.91,room.layoutReference?.83:.12],['plant',room.layoutReference?.12:.9,.83]];
  }
  if(room.kind==='meeting'){
    const large=capacity>8,sides=Math.ceil((capacity-2)/2),length=large?4.4:2.8,out=[['rug',.5,.5],[large?'conference':'table',.5,.5],['plant',.12,.15],['cabinet',.86,.16]];
    if(capacity>14)throw new Error('회의 공간은 최대 14석까지 지원해요. 추가 미팅룸을 사용해 주세요.');
    let seats=0;for(let side=0;side<2;side++)for(let i=0;i<sides&&seats<capacity-2;i++,seats++)out.push(['chair',.5+((i-(sides-1)/2)*.65)/room.width,.5+(side?1:-1)*.94/room.depth,side?180:0]);
    if(capacity>=2){out.push(['chair',.5-(length/2+.5)/room.width,.5,270],['chair',.5+(length/2+.5)/room.width,.5,90]);}
    return out;
  }
  return PLANS[room.kind]||PLANS.lounge;
}

function furniturePlan(room,capacity){
  if(room.layoutCompositionVersion>=4){const plan=spaceFurniturePlan(room,capacity);if(plan)return plan;}
  if(room.equipmentPolicyVersion===SPACE_EQUIPMENT_VERSION){
    if(room.spaceProfile==='digitalclass'&&!capacity){
      const adjusted=room.layoutCompositionVersion>=3,last=adjusted?Math.min(room.depth*.67,room.depth-2.3):room.depth*.67,first=adjusted?Math.min(room.depth*.49,last-.95):room.depth*.49;
      return [['stage-teaching',.5,.14],...[first,last].flatMap((z,row)=>[.24,.5,.76].flatMap(x=>[['desk-student',x,z/room.depth,row?0:180],['chair',x,(z+(row?1:-1)*.755)/room.depth,row?180:0]])),['shelf',.88,.15]];
    }
    if(room.spaceProfile==='clinic')return [['table-exam',.3,.35],['taskchair',.3,.35-.82/room.depth],['medical-visitor',.3,.35+.82/room.depth,180],['hospitalbed',.73,.37],['cabinet-medical',.87,.8]];
    if(['production','laboratory'].includes(room.spaceProfile))return [...[[.24,.24],[.67,.24],[.24,.62],[.67,.62]].flatMap(([x,z])=>[['table-workbench',x,z],['industrial-chair',x,z+.85/room.depth,180]]),['cabinet',.87,.88]];
    if(room.spaceProfile==='kids')return [['mat-kids',.5,.52],['table-kids-round',.32,.35],['kids-chair',.32,.35+.75/room.depth,180],['kids-chair',.32,.35-.75/room.depth],['shelf-kids',.83,.17],['locker-children',.84,.74]];
    if(['mechanical','laundry','garment'].includes(room.spaceProfile))return [['cabinet',.13,.14],['bench',.2,.73]];
  }
  if(capacity)return seatingPlan(room,capacity);
  const w=room.width,d=room.depth,at=(kind,x,z,rotation=0)=>[kind,x/w,z/d,rotation];
  if(room.kind==='lounge'){
    const x=w*.49,z=d*.52;
    return [at('rug',x,z),at('coffeetable',x,z),at('sofa',x+.2,z-1.215),at('sofa',x-1.49,z+.18,270),at('chair',x+1.26,z+.1,90),
      ['plant',.88,.16],['plant',.85,.8],['shelf',.26,.1]];
  }
  if(room.kind==='reception'){
    const x=w*.52,z=d*.29,sx=w*.19,sz=d*.68;
    return [at('reception',x,z),at('taskchair',x,z-.81),at('sofa',sx,sz,270),at('coffeetable',sx+1.46,sz),['plant',.12,.14],['plant',.85,.79]];
  }
  if(room.kind==='dining')return [...[[.26,.3],[.7,.3],[.26,.7],[.7,.7]].flatMap(([nx,nz])=>{
    const x=nx*w,z=nz*d,gap=.425+.26+CLEARANCE.diningGap;
    return [at('roundtable',x,z),at('chair',x-gap,z,270),at('chair',x+gap,z,90),at('chair',x,z-gap),at('chair',x,z+gap,180)];
  }),['plant',.88,.12],['plant',.1,.88]];
  if(room.kind==='kitchen')return [['island',.51,.53],['counter',.48,.11],['sink',.14,.36,270],
    at('stool',w*.51-.6,d*.53+.55+.21+.13,180),at('stool',w*.51+.6,d*.53+.55+.21+.13,180),['plant',.88,.78]];
  if(room.kind==='bedroom')return PLANS.bedroom.map(p=>p[0]==='chair'?at('taskchair',w*.79-.785,d*.66,270):p);
  if(room.kind==='warehouse')return PLANS.warehouse.map(p=>p[0]==='taskchair'?at('taskchair',w*.85-.785,d*.78,270):p);
  if(room.kind==='medical')return [['hospitalbed',.25,.34],['hospitalbed',.63,.34],['cabinet',.87,.15],
    at('chair',w*.25,d*.34+1.075+.26+.18,180),at('chair',w*.63,d*.34+1.075+.26+.18,180),['plant',.88,.82]];
  if(room.kind==='classroom'){
    const last=room.layoutReference?Math.min(d*.72,d-2.245):d*.72,first=room.layoutReference?last-CLEARANCE.workRowPitch:d*.42;
    return [['stage',.5,.14],...[first,last].flatMap(z=>[.24,.5,.76].flatMap(x=>[
      at('desk',x*w,z),at('chair',x*w,z+.755,180)])),['shelf',.88,.15]];
  }
  if(room.kind==='theatre')return PLANS.theatre.map(p=>p[0]==='chair'?[...p.slice(0,3),180]:p);
  return PLANS[room.kind]||PLANS.lounge;
}
const aabb = (o, assets) => {
  const a=assets[o.assetId];
 if(!a)return null;
  const person = detachedPersonAsset(o, a);
  if (person) {
    const { min: [x, y, z], max: [right, top, bottom] } = partsBounds(person.parts, o);
    return { x, y, z, w: right - x, h: top - y, d: bottom - z };
  }
  const t=(o.rotation||0)*Math.PI/180, [w,h,d]=a.size;
  const ew=Math.abs(w*Math.cos(t))+Math.abs(d*Math.sin(t)),ed=Math.abs(d*Math.cos(t))+Math.abs(w*Math.sin(t));
  return {x:o.x-ew/2,z:o.z-ed/2,w:ew,d:ed,y:o.elevation||0,h};
};
const intersects = (a,b,pad=.06,tolerance=.02) => a.x < b.x+b.w+pad && a.x+a.w+pad>b.x && a.z<b.z+b.d+pad && a.z+a.d+pad>b.z
  && a.y < b.y+b.h-tolerance && a.y+a.h > b.y+tolerance;
export const objectBounds = aabb;
export const canPlace = (o, room, objects, assets, options = {}) => {
  const { preserveAisle = true, respectManualPlacement = false } = typeof options === "boolean" ? { preserveAisle: options } : options;
  const b=aabb(o,assets);
 if(!b)return false;
  const manual = respectManualPlacement && o.manualPlacement === true, staged = isStaged(room), edge = manual ? -0.01 : staged ? 4e-3 : 0.12;
  if(o.mount==='held')return !!objects.find(host=>host.id===o.supportId)?.people?.some(p=>p.uses?.includes(o.id));
  if(b.x<room.x+edge||b.z<room.z+edge||b.x+b.w>room.x+room.width-edge||b.z+b.d>room.z+room.depth-edge)return false;
  if (!manual && b.y < 2 && b.z + b.d > room.z + room.depth - 1.15 && b.x < room.x + room.width / 2 + 0.66 && b.x + b.w > room.x + room.width / 2 - 0.66) return false;
  if (!manual && objects.some((other) => {
    if (other.id === o.id || other.id === o.supportId || other.supportId === o.id || other.roomId !== room.id || other.mount === "held" || assets[other.assetId]?.kind === "rug") return false;
    if (respectManualPlacement && other.manualPlacement === true) return false;
    const small = assets[o.assetId]?.placement?.mode === "surface" || assets[other.assetId]?.placement?.mode === "surface";
    const together = staged && o.zone && o.zone === other.zone;
    return intersects(b, aabb(other, assets), together ? -4e-3 : small ? 0.012 : 0.06, small ? 1e-3 : 0.02);
  })) return false;
  if (assets[o.assetId]?.kind !== "rug" && (peopleObjectError(o, room, objects, assets, { respectManualPlacement }) || !manual && objectBlocksPeople(o, objects, assets, { respectManualPlacement }))) return false;
  // Preserve the chair's pull-out/approach aisle when adding cabinets, plants or products.
  if(preserveAisle&&b.y<.95&&assets[o.assetId]?.kind!=='rug')for(const chair of objects){
    if(chair.id===o.id||chair.roomId!==room.id||chair.elevation>.05||staged&&(chair.zone===o.zone||chair.facing?.activity!=='work'))continue;
    const kind=assets[chair.assetId]?.kind;if(kind!=='taskchair'&&!(kind==='chair'&&(room.kind==='classroom'||chair.facing?.activity==='work')))continue;
    const cb=aabb(chair,assets),front=frontVector(chair,assets[chair.assetId]),back={x:-front.x,z:-front.z},length=CLEARANCE.chairBack;
    const zone=Math.abs(back.x)>.5?{x:back.x>0?cb.x+cb.w:cb.x-length,z:cb.z+.05,w:length,d:cb.d-.1,y:0,h:.9}
      :{x:cb.x+.05,z:back.z>0?cb.z+cb.d:cb.z-length,w:cb.w-.1,d:length,y:0,h:.9};
    if(intersects(b,zone,0))return false;
  }
  return true;
};
function naturalPlacement(scene, assets) {
  bindNaturalRelations(scene,assets);
  orientNaturalRelations(scene, assets, (o) => !o.manualPlacement && canPlace(o, scene.rooms.find((r) => r.id === o.roomId), scene.objects, assets));
}
function fitsRoomDesign(object, room, objects, assets) {
  return canPlace(object, room, objects, assets) && (!room.roomDesign || clearsDesignAisle(room, room.roomDesign.layout, aabb(object, assets)));
}
function placeFurniturePlan(scene, room, assets, { plan, required }, { authored = true, fits = canPlace } = {}) {
  for (const [i, entry] of plan.entries()) {
    const [kind] = entry, assetId = "furniture:" + kind;
    const spots = Array.isArray(entry[1]) ? entry[1] : [entry.slice(1)];
    let placed = false;
    for (const [x, z, rotation = 0] of spots) {
      const o = { id: `${room.id}-f${i}`, assetId, roomId: room.id, x: round(room.x + room.width * x), z: round(room.z + room.depth * z), elevation: 0, rotation };
      const preferred = authored ? contextFurniture(kind, room, scene.industry, assets) : assetId;
      if (preferred !== assetId && fits({ ...o, assetId: preferred }, room, scene.objects, assets)) o.assetId = preferred;
      if (kind !== "rug" && !fits(o, room, scene.objects, assets)) continue;
      scene.objects.push(o);
      if (room.equipmentPolicyVersion === SPACE_EQUIPMENT_VERSION) bindNaturalRelations(scene, assets);
      placed = true;
      break;
    }
    if (!placed && (i < required || authored && room.layoutCompositionVersion >= 4 && !room.character && essentialCharacterFurniture(kind))) throw new Error(`${room.name}: ${withObject(assets[assetId].name)} 배치할 공간이 부족합니다.`);
  }
}
function placeTemplateEquipment(scene, room, spec, assets, { dss, classroom, fits = canPlace }) {
  if (spec.equipmentPolicyVersion === SPACE_EQUIPMENT_VERSION && spec.equipment) {
    for (const [i, equipment] of spec.equipment.entries()) {
      const asset = assets["product:" + equipment.productId];
      if (!asset?.physical) throw new Error("필수 제품을 찾을 수 없습니다: " + equipment.productId);
      const supports = equipmentSupports(equipment.quantity, scene, room, assets);
      for (let n = 0; n < (supports?.length ?? equipment.quantity); n++) placeProduct(scene, room, asset, assets, i + n, { supportId: supports?.[n]?.id, reason: equipment.reason, teachingBoard: classroom, fits });
    }
  } else if (!dss) {
    const ids = [...new Set(spec.productIds || [])];
    for (const [i, pid] of ids.entries()) {
      const asset = assets["product:" + pid];
      if (asset?.physical) placeProduct(scene, room, asset, assets, i, { teachingBoard: classroom, fits });
    }
  }
}
function tryDesignedRoom(scene, room, spec, assets, dss) {
  const preferred = spec.roomDesign;
  if (preferred?.layout === "source") return false;
  const layouts = interiorOptions(room).sort((a, b) => Number(b.id === preferred?.layout) - Number(a.id === preferred?.layout));
  for (const { id: layout } of layouts) {
    const kits = furnitureOptions(room, layout, assets, room.capacity).sort((a, b) => Number(layout === preferred?.layout && b.id === preferred?.kit) - Number(layout === preferred?.layout && a.id === preferred?.kit));
    for (const { id: kit } of kits) {
      const draft = { ...room, roomDesign: { layout, kit } };
      const trial = { ...scene, rooms: [draft], objects: [] };
      const { entries, required } = planFurniture(draft, layout, kit, room.capacity);
      placeFurniturePlan(trial, draft, assets, { plan: entries, required: 0 }, { authored: false, fits: fitsRoomDesign });
      if (required.some(([id, count]) => trial.objects.filter((o) => o.assetId === id).length < count)) continue;
      naturalPlacement(trial, assets);
      if (trial.objects.some((o) => !clearsDesignAisle(draft, layout, aabb(o, assets)))) continue;
      try {
        placeTemplateEquipment(trial, draft, spec, assets, { dss, fits: fitsRoomDesign });
      } catch (error) {
        if (!(error instanceof Error) || !error.message.startsWith(draft.name + ":")) throw error;
        continue;
      }
      if (!reachesDesignFixtures(draft, trial.objects, required, (o) => aabb(o, assets))) continue;
      room.roomDesign = draft.roomDesign;
      scene.objects.push(...trial.objects);
      return true;
    }
  }
  return false;
}
export function classroomBoardObject(room, id) {
  return { id, assetId: "furniture:whiteboard-plain", roomId: room.id, x: round(room.x + room.width * 0.5), z: round(room.z + 0.35), elevation: 0, rotation: 0, stationRole: "teaching-board" };
}
function placeClassroomCore(scene, room, library, assets) {
  const center = room.x + room.width * 0.5;
  const board = classroomBoardObject(room, room.id + "-teaching-board");
  const lectern = { id: room.id + "-lectern", assetId: "furniture:lectern-wood", roomId: room.id, x: round(center - Math.min(room.width * 0.24, 1.15)), z: round(room.z + 1.35), elevation: 0, rotation: 0, stationRole: "teacher" };
  for (const object of [board, lectern]) {
    if (!canPlace(object, room, scene.objects, assets)) throw new Error(`${room.name}: 칠판과 교탁을 배치할 공간이 필요해요.`);
    scene.objects.push(object);
  }
  placeClassroomTeacher(scene, room, lectern, library, assets);
}
function placeClassroomSeats(scene, room, capacity, assets) {
  const first = Math.min(1.95, room.depth - 2.25), columns = Math.max(1, Math.floor((room.width - 1.5) / 1.85));
  const count = capacity ? Math.min(capacity, columns) : 3;
  const groupRoom = !capacity && room.spaceProfile === "digitalclass";
  const groupBack = Math.min(room.depth * 0.67, room.depth - 2.2);
  const rows = capacity ? Array.from({ length: Math.ceil(capacity / columns) }, (_, i) => first + i * CLEARANCE.workRowPitch) : groupRoom ? [Math.min(room.depth * 0.49, groupBack - 0.75), groupBack] : [.../* @__PURE__ */ new Set([first, Math.min(first + CLEARANCE.workRowPitch, room.depth - 2.2)])];
  const xs = capacity ? Array.from({ length: count }, (_, i) => room.width * 0.5 + (i - (count - 1) / 2) * 1.85) : [0.24, 0.5, 0.76].map((x) => x * room.width);
  let placed = 0;
  for (const z of rows) for (const x of xs) {
    if (capacity && placed === capacity) return;
    const opposite = groupRoom && z === rows[0];
    const base = { roomId: room.id, x: round(room.x + x), elevation: 0 };
    const desk = { ...base, id: `${room.id}-student-desk-${placed}`, assetId: "furniture:desk-student", z: round(room.z + z), rotation: opposite ? 180 : 0 };
    const chair = { ...base, id: `${room.id}-student-chair-${placed}`, assetId: "furniture:school-chair", z: round(room.z + z + (opposite ? -0.785 : 0.785)), rotation: opposite ? 0 : 180, facing: { activity: "work", targetId: desk.id, automatic: true, moveWithTarget: true } };
    if (!canPlace(desk, room, scene.objects, assets) || !canPlace(chair, room, [...scene.objects, desk], assets)) continue;
    scene.objects.push(desk, chair);
    placed++;
  }
  if (placed < (capacity || 1)) throw new Error(`${room.name}: 칠판·교탁과 출입 동선을 확보하면 ${placed}석이 들어가요. 면적을 늘려 주세요.`);
}
export function mountTeachingDisplay(objects, room, asset, assets, reason) {
  if (asset.kind !== "display" || asset.placementSurface || !/전자칠판|\bFlip\s*Pro\b/i.test(asset.name)) return false;
  const board = objects.find((o) => o.roomId === room.id && o.stationRole === "teaching-board" && assets[o.assetId].kind === "whiteboard");
  if (!board) return false;
  const display = { ...board, assetId: asset.id, mount: "wall", z: round(room.z + 0.15 + asset.size[2] / 2), elevation: round(Math.min(1.2, room.height - asset.size[1] - 0.15)), ...reason ? { placementReason: reason } : {} };
  if (display.elevation < 0 || !canPlace(display, room, objects, assets)) return false;
  Object.assign(board, display);
  return true;
}

export function createScene(config, library) {
    const scene = createSceneLayout(config, furniturePlanningLibrary(library));
  applyDefaultObjectScale(scene, library);
  return scene;
}
export function applyDefaultObjectScale(scene, library) {
  if (!library.defaultFurnitureScale) return;
  fitDefaultFurniture(scene, library, { canPlace, objectBounds, inspectNaturalLayout });
  const { errors } = validateScene(scene, library);
  if (errors.length) throw new Error(errors[0]);
  scene.contentHash = sceneHash(scene);
}
function createSceneLayout(config, library) {
  const templates = library.templates, assets = Object.fromEntries(library.assets.map((a) => [a.id, a]));
  const template = templates.find((t) => t.id === config.templateId) || templates.find((t) => t.id === currentTemplateId(config.templateId)) || templates.find((t) => t.industry === config.industry && t.scope === (config.scope || "full"));
  if (!template) throw new Error("선택한 업종·공간 템플릿을 찾지 못했습니다.");
  const scale = template.compositionVersion >= STAGED_COMPOSITION ? 1 : { compact: 0.85, standard: 1, spacious: 1.25 }[config.variant || template.variant || "standard"];
  const latest = library.peopleLayoutVersion >= 3 ? STAGED_COMPOSITION : STAGED_COMPOSITION - 1;
  let specs = template.rooms;
  if (config.roomKeys?.length) {
    specs = specs.filter((r) => config.roomKeys.includes(r.key) || r.includedSpaces?.some((s) => config.roomKeys.includes(s.key)));
    if (!specs.length) throw new Error("선택한 공간이 템플릿에 없습니다.");
  }
  const cols = template.compositionVersion ? roomGridColumns(specs.length) : specs.length === 1 ? 1 : Math.min(3, specs.length), rows = Math.ceil(specs.length / cols), gap = 1.8;
  const baseSize = template.compositionVersion && !template.custom && config.roomKeys?.length ? templateDimensions(specs.length, template.roomReference) : template;
  const fixedGaps = template.compositionVersion >= 3 && !template.custom;
  const width = Number(config.width ?? baseSize.width ?? cols * 9) * scale + (fixedGaps ? (cols - 1) * 0.22 * (1 - scale) : 0), depth = Number(config.depth ?? baseSize.depth ?? rows * 7.6 + (rows - 1) * gap) * scale + (fixedGaps ? (rows - 1) * gap * (1 - scale) : 0);
  if (!Number.isFinite(width) || !Number.isFinite(depth) || width < 4 || depth < 4 || width > 150 || depth > 150) throw new Error("가로·세로는 4~150m로 입력해 주세요.");
  const cellWidth = (width - (cols - 1) * 0.22) / cols, cellDepth = (depth - (rows - 1) * gap) / rows;
  if (!template.custom && (cellWidth < 4 || cellDepth < 4)) throw new Error("선택한 공간 수에 비해 면적이 작습니다. 공간당 가로·세로 4m 이상이 필요해요.");
  const scene = { version: SCENE_VERSION, engine: "winmate-spatial-1", assetVersion: library.version, assetRevision: library.sourceHash || null, title: String(config.title || template.name).slice(0, 150), industry: template.industry, templateId: template.id, style: STYLES[config.style] ? config.style : template.style || "warm", width: round(width), depth: round(depth), height: 3.1, scope: specs.length === 1 ? "single" : "full", rooms: [], objects: [], source: template.source || null, provenance: { kind: config.provenance?.kind || "template", ...config.provenance, ...config.roomEssentials && !template.custom && specs.some((spec) => spec.kind === "classroom") ? { classroomFixtures: true } : {}, ...config.roomEssentials && !template.custom && specs.some(hasPurposeFurniture) ? { purposeFurniture: true } : {} }, notes: ["개념 배치 · 실측 도면 아님", "치수가 없는 제품은 카탈로그 유형에 따른 추정 형상"], camera: { azimuth: 40, elevation: 48, zoom: 1 }, revision: 1 };
  const dss = config.productPlacement === "dss";
  const designed = library.roomDesignVersion === ROOM_DESIGN_VERSION && (!template.custom || config.roomDesignVersion === ROOM_DESIGN_VERSION);
  if (designed) scene.roomDesignVersion = ROOM_DESIGN_VERSION;
  for (const [index, spec] of specs.entries()) {
    const setting = config.roomSettings?.find((s) => s.roomId === spec.key);
    const rw = template.custom ? spec.geometry.width * scale : cellWidth, rd = template.custom ? spec.geometry.depth * scale : cellDepth;
    const room = { id: spec.key, name: spec.name, kind: spec.kind || roomKind(spec.name), purpose: spec.purpose || "", x: round(template.custom ? spec.geometry.x * scale : index % cols * (cellWidth + 0.22)), z: round(template.custom ? spec.geometry.z * scale : Math.floor(index / cols) * (cellDepth + gap)), width: round(rw), depth: round(rd), height: 3.1, ...template.roomReference?.referenceWidth && !template.custom && config.width == null && config.depth == null ? { layoutReference: { width: template.roomReference.referenceWidth * scale, depth: template.roomReference.referenceDepth * scale } } : {}, ...spec.includedSpaces ? { includedSpaces: structuredClone(spec.includedSpaces) } : {}, ...spec.equipmentPolicyVersion ? { equipmentPolicyVersion: spec.equipmentPolicyVersion, spaceProfile: spec.spaceProfile } : {}, ...template.compositionVersion >= 3 || spec.layoutCompositionVersion >= 3 ? { layoutCompositionVersion: Math.min(latest, template.compositionVersion || spec.layoutCompositionVersion) } : {}, floor: spec.floor || "1F", outdoor: spec.kind === "outdoor", sourceNumber: spec.sourceNumber || String(index + 1) };
    if (spec.sourceTemplateId) room.sourceTemplateId = spec.sourceTemplateId;
    if (spec.templateCandidates?.length) room.templateCandidates = [...spec.templateCandidates];
    if (designed && spec.designUse) room.designUse = spec.designUse;
    const character = spec.character || spaceCharacter(room, scene.industry);
    if (character) room.character = character;
    if (isStaged(room) && (OPEN_AIR.has(character) || PACK_OUTDOORS.has(character) || character === "rooftop-plant" && /옥상/.test(room.name) && !/기계실/.test(room.name))) room.outdoor = true;
    if (isStaged(room)) {
      composeStagedRoom(scene, room, spec, { capacity: setting?.capacity ?? null, placements: config.placements || [], misses: config.misses, storey: config.storey }, assets);
      continue;
    }
    const explicit = setting?.capacity ?? spec.capacity ?? characterCapacity(room);
    const purposePlan = config.roomEssentials && purposeFurniturePlan(room, { explicitCapacity: explicit });
    const purposeCapacity = purposePlan ? purposeSeatCount(room) : void 0;
    const capacity = explicit ?? purposeCapacity ?? (["office", "study"].includes(room.kind) ? Math.min(12, Math.max(4, Math.floor((room.layoutReference ? room.layoutReference.width * room.layoutReference.depth : rw * rd) / 11))) : room.kind === "meeting" ? 8 : 0);
    if (!Number.isInteger(capacity) || capacity < 0 || capacity > 60) throw new Error("좌석 수는 공간별 1~60석으로 입력해 주세요.");
    room.capacity = capacity;
    scene.rooms.push(room);
    const classroom = config.roomEssentials && room.kind === "classroom";
    if (classroom) {
      placeClassroomCore(scene, room, library, assets);
      placeClassroomSeats(scene, room, capacity, assets);
    }
    if (designed && !classroom && tryDesignedRoom(scene, room, spec, assets, dss)) continue;
    const ownPlan = characterPlan(room);
    let plan = classroom ? [["shelf", 0.88, 0.15]] : purposePlan || ownPlan || furniturePlan(room, capacity);
    if (room.equipmentPolicyVersion === SPACE_EQUIPMENT_VERSION) {
      const office = ["office", "study"].includes(room.kind), learning = ["library", "study", "focus", "homestudy"].includes(room.spaceProfile);
      plan = plan.map(([kind, x, z, rotation = 0]) => [kind === "desk" ? learning ? "desk-reading" : room.kind === "classroom" ? "desk-student" : office ? "desk-office" : kind : kind === "taskchair" && office ? learning ? "library-chair" : "office-mesh" : kind === "shelf" && learning ? "shelf-library" : kind === "stage" && room.kind === "classroom" ? "stage-teaching" : kind, x, z, rotation]);
      if (learning) plan.push(["shelf-library", 0.2, 0.9], ["shelf-library", 0.8, 0.9]);
      if (room.spaceProfile === "library") plan.push(["shelf-library", 0.88, 0.42, 90]);
      if (room.spaceProfile === "ward" && spec.includedSpaces?.some((s) => s.spaceProfile === "nursing")) plan.push(["desk-office", 0.84, 0.62], ["office-mesh", 0.84, 0.62 + 0.805 / rd, 180]);
    }
    if (room.layoutCompositionVersion >= 4) plan = plan.map(([kind, ...position]) => [characterFurniture(kind, room), ...position]);
    if (room.character) {
      const seat = ([kind]) => ["chair", "taskchair", "sofa", "stool"].includes(assets["furniture:" + kind]?.kind), tablesFirst = (list) => [...list.filter((entry) => !seat(entry)), ...list.filter(seat)];
      const base = plan.map(([kind, ...position]) => [characterSwap(kind, room), ...position]).filter(([kind]) => kind);
      plan = [...ownPlan && !purposePlan ? tablesFirst(base) : base, ...tablesFirst(characterExtras(room))];
    }
    const fixtures = config.roomEssentials && (template.custom || purposePlan) ? prioritizeRoomFixtures(room, plan, assets) : { plan, required: 0 };
    placeFurniturePlan(scene, room, assets, fixtures);
    if (explicit && ["office", "study", "classroom", "meeting"].includes(room.kind)) {
      const seats = scene.objects.filter((o) => o.roomId === room.id && ["chair", "taskchair"].includes(assets[o.assetId].kind)).length;
      if (seats < capacity) throw new Error(`${room.name}: 출입 동선 때문에 ${seats}석만 들어가요. 면적을 늘려 주세요.`);
    }
    naturalPlacement(scene, assets);
    placeTemplateEquipment(scene, room, spec, assets, { dss, classroom });
  }
  const placements = [...config.placements || [], ...config.furniture || []];
  if (dss) placements.sort((a, b) => {
    const first = assets["product:" + a.productId], second = assets["product:" + b.productId];
    return first && second ? dssProductOrder(first, second) : 0;
  });
  for (const p of placements) {
    const asset = assets["product:" + p.productId] || assets[p.assetId], room = scene.rooms.find((r) => r.id === p.roomId);
    if (!asset?.physical || !room) throw new Error("제품 또는 공간 참조가 올바르지 않습니다.");
    const existing = scene.objects.filter((o) => o.roomId === room.id && sameProduct(o.assetId, asset.id)).length; // 타일형 제품은 어느 형태로 놓였든 그 제품이다
    const asked = p.quantity ?? 1;
    if (!Number.isInteger(asked) || asked < 1 || asked > 30) throw new Error("제품 수량은 1~30개여야 합니다.");
    const quantity = asset.tile ? 1 : asked; // 타일형 사이니지는 오브젝트 하나가 이어 붙인 한 면이다 — 수량만큼 면을 늘어놓지 않는다
    if (p.placementMode !== "auto" && p.x != null && p.z != null) {
      if (asked !== 1) throw new Error("정확한 좌표를 지정할 때는 제품별 수량을 1개로 나눠 입력해 주세요.");
      const old = scene.objects.find((o2) => sameProduct(o2.assetId, asset.id) && o2.roomId === room.id);
      if (old) scene.objects = scene.objects.filter((o2) => o2.id !== old.id);
      const o = { id: old?.id || `user-${scene.objects.length}`, roomId: room.id, assetId: asset.id, x: round(room.x + Number(p.x)), z: round(room.z + Number(p.z)), elevation: Number(p.elevation || 0), rotation: Number(p.rotation || 0), mount: "specified" };
      if (!canPlace(o, room, scene.objects, assets)) throw new Error(`${asset.name}: 가구·제품 또는 출입문과 겹칩니다.`);
      scene.objects.push(o);
    } else if (dss && asset.productId) {
      const local = scene.objects.filter((o) => o.roomId === room.id);
      for (let i = existing; i < quantity; i++) {
        if (mountTeachingDisplay(local, room, asset, assets)) continue;
        const base = { id: `${room.id}-p${scene.objects.length}-${asset.productId}`, assetId: asset.id, roomId: room.id, rotation: 0, elevation: 0 };
        const placed = placeDssProduct(room, asset, base, local, assets, { bounds: aabb, fits: fitsRoomDesign });
        if (!placed.length) {
          if (!config.onProductUnplaced) throw new Error(`${room.name}: ${asset.name}의 설치 위치와 사용 공간을 확보할 수 없어요.`);
          config.onProductUnplaced(p, quantity - i);
          break;
        }
        for (const object of placed) {
          const saved = { ...object, x: round(object.x), z: round(object.z), elevation: round(object.elevation) };
          scene.objects.push(saved);
          local.push(saved);
        }
      }
    } else for (let i = existing; i < quantity; i++) placeProduct(scene, room, { ...asset, productId: asset.productId || asset.kind }, assets, scene.objects.length, { teachingBoard: config.roomEssentials && room.kind === "classroom", fits: fitsRoomDesign });
  }
  const fitsDressing = dss ? (o, r, objects, items) => fitsRoomDesign(o, r, objects, items) && preservesDssAccess(o, r, objects, items, aabb) : fitsRoomDesign;
  for (const room of scene.rooms) if (room.layoutCompositionVersion >= 4 && !isStaged(room)) dressSpace(scene, room, assets, fitsDressing, { optionalProps: template.custom });
  for (const room of scene.rooms) if (room.character && !isStaged(room)) dressCharacter(scene, room, assets, fitsDressing);
  naturalPlacement(scene, assets);
  if (config.populatePeople !== false) populateScenePeople(scene, library, config);
  scene.layoutPolicy = { version: NATURAL_LAYOUT_VERSION, frontAxis: "+Z", workRowPitch: CLEARANCE.workRowPitch, chairBackClearance: CLEARANCE.chairBack };
  scene.contentHash = sceneHash(scene);
  const errors = validateScene(scene, library).errors;
  if (errors.length) throw new Error(errors[0]);
  return scene;
}

const exactPlacement=p=>p.placementMode!=='auto'&&p.x!=null&&p.z!=null;
// 구성 6 한 공간 — 넣을 제품을 모두 모은 뒤(템플릿의 필수 제품 + 요청한 수량) 의미 묶음 단위로 한 번에 배치한다.
const OPEN_AIR=new Set(['outdoor-stage','gate-plaza','bus-stop','plaza','park','sports-field','school-route','logistics-yard','work-yard','cafe-terrace','stadium-board','stadium-stand','river-site','remote-owner','park-ops','media-pole','shop-window']);
// 두 층 높이의 외벽 · 전광판이 서는 바깥 — 뒷줄에 있을 때만 높인다(앞줄이면 뒤 공간을 가린다). 건물의 한 층(storey)이면 위층 바닥판에 닿으므로 한 층 높이로 둔다
const TALL_OUTDOORS=new Set(['plaza','stadium-board','cell-site']);
function composeStagedRoom(scene,room,spec,{capacity,placements,misses,storey},assets){
  if(capacity!=null&&(!Number.isInteger(capacity)||capacity<0||capacity>60))throw new Error('좌석 수는 공간별 1~60석으로 입력해 주세요.');
  room.capacity=capacity||0;scene.rooms.push(room);
  if(!storey&&room.outdoor&&TALL_OUTDOORS.has(room.character)&&room.z<1)room.height=4.6;
  const wanted=(spec.equipmentPolicyVersion===SPACE_EQUIPMENT_VERSION&&spec.equipment?spec.equipment:[...new Set(spec.productIds||[])].filter(id=>assets['product:'+id]?.physical).map(productId=>({productId,quantity:1}))).map(e=>({...e}));
  for(const p of placements){
    if(p.roomId!==room.id||!p.productId||exactPlacement(p))continue;
    const quantity=p.quantity??1;if(!Number.isInteger(quantity)||quantity<1||quantity>30)throw new Error('제품 수량은 1~30개여야 합니다.');
    const same=wanted.find(e=>e.productId===p.productId);
    if(!same)wanted.push({productId:p.productId,quantity});else if(typeof same.quantity!=='string')same.quantity=Math.max(same.quantity??1,quantity);
  }
  // 설계는 기본 크기(TEMPLATE_ROOM)로 짜고, 더 넓은 방에서는 묶음 사이만 넓힌다 — 책상과 의자처럼 붙어 있어야 할 것은 그대로다
  const wide=!capacity&&(room.width>TEMPLATE_ROOM.width*1.08||room.depth>TEMPLATE_ROOM.depth*1.08),plan=wide?{...room,width:Math.min(room.width,TEMPLATE_ROOM.width),depth:Math.min(room.depth,TEMPLATE_ROOM.depth)}:room;
  const compose=character=>{const composer=createComposer({scene,room:plan,assets,pool:productPool(wanted,assets),capacity:capacity||0,hint:spec.capacity||0,misses,fits:o=>canPlace(o,plan,scene.objects,assets)});composeSpace(composer,{character});return composer;};
  let composer,character=room.character;
  try{composer=compose();}catch(error){
    // 정한 좌석 수가 그 공간 성격의 설계보다 많으면(대표실에 8석 …) 같은 용도의 기본 설계로 다시 짠다
    const other=SEATING_PLAN[room.kind];if(!error.shortSeats||!other||other===room.character)throw error;
    scene.objects=scene.objects.filter(o=>o.roomId!==room.id);composer=compose(other);character=other;
  }
  // 설계가 적어 둔 사람 가운데 그 공간의 핵심 인물만 세운다(space-cast.js)
  const hostOf=entry=>{const asset=assets[scene.objects.find(o=>o.id===entry.host)?.assetId];return asset?.productId?'*'+productFamily(asset):asset?.id.slice(10);};
  room.staging=keyCast(composer.staging,character,hostOf);
  clearAfterCast(scene,room,composer,assets);
  if(wide)spreadZones(scene,room,plan,room.staging,assets);
  // 손에 들릴 물건(라켓 · 연습 치마 …)은 그 사람을 세울 때 함께 놓는다(people-staging.js) — 사람 없이 지은 장면에 물건만 떠 있지 않게
  const tools=scene.objects.filter(o=>o.roomId===room.id&&o.mount==='held'&&o.carried);
  if(tools.length){for(const s of room.staging){const own=tools.filter(o=>s.uses?.includes(o.id));if(own.length)s.tools=own;}scene.objects=scene.objects.filter(o=>!tools.includes(o));}
}

/**
 * 핵심 인물만 남긴 뒤의 뒷정리 — 빠진 사람의 흔적을 함께 치운다.
 *   그 사람 앞에 차린 음식 · 컵, 그 사람이 깔고 앉은 러그 · 돗자리, 타고 있던 휠체어, 사람이 모두 빠진 자리의 먹던 것. 다른 가구는 그대로 둔다(빈 자리).
 */
function clearAfterCast(scene,room,composer,assets){
  const kept=room.staging,hosts=new Set(kept.map(s=>s.host)),zones=new Set(kept.map(s=>s.zone)),gone=new Set();
  for(const s of composer.served||[])if(!hosts.has(s.seat))gone.add(s.id);
  for(const s of composer.staging){
    if(kept.includes(s))continue;
    const host=scene.objects.find(o=>o.id===s.host),asset=host&&assets[host.assetId];
    if(s.t==='floor'&&asset?.kind==='rug'&&/^furniture:rug-/.test(asset.id)&&!hosts.has(host.id))gone.add(host.id);
    if(s.t==='seat'&&asset?.id==='furniture:wheelchair-manual'&&!hosts.has(host.id))gone.add(host.id); // 탄 사람 없는 휠체어가 바닥 한가운데 남지 않게
  }
  // 설계가 사람을 앉혔던 묶음에 아무도 남지 않았으면 상 위의 음식 · 잔도 치운다
  const staged=new Set(composer.staging.map(s=>s.zone));
  for(const o of scene.objects)if(o.roomId===room.id&&o.supportId&&staged.has(o.zone)&&!zones.has(o.zone)&&/^furniture:(food-|cup-|glass-)/.test(o.assetId))gone.add(o.id);
  if(!gone.size)return;
  for(let more=true;more;){more=false;for(const o of scene.objects)if(o.supportId&&gone.has(o.supportId)&&!gone.has(o.id)){gone.add(o.id);more=true;}}
  scene.objects=scene.objects.filter(o=>!gone.has(o.id));
}

/** 넓은 방 — 벽에 붙은 묶음은 그 벽에, 가운데 묶음은 비율대로 옮긴다 */
function spreadZones(scene,room,plan,staging,assets){
  const extraX=room.width-plan.width,extraZ=room.depth-plan.depth,mine=scene.objects.filter(o=>o.roomId===room.id),zones=new Map();
  for(const o of mine){const key=o.zone||o.id;if(!zones.has(key))zones.set(key,[]);zones.get(key).push(o);}
  const extent=new Map([...zones].map(([key,list])=>{const b=list.map(o=>aabb(o,assets));return [key,{x0:Math.min(...b.map(b=>b.x))-room.x,x1:Math.max(...b.map(b=>b.x+b.w))-room.x,z0:Math.min(...b.map(b=>b.z))-room.z,z1:Math.max(...b.map(b=>b.z+b.d))-room.z}];}));
  const slide=(lo,hi,size,extra,middle)=>round(lo<.25?0:hi>size-.25?extra:middle(lo,hi,size)*extra);
  const share=(lo,hi,size)=>(lo+hi)/2/size,half=()=>.5,none=()=>0;
  // 비율대로 벌리면 부딪히는 방이 있다(문은 앞쪽 가운데로 옮겨 간다) — 그러면 가운데 묶음을 문과 함께 절반만 옮기고, 그것도 안 되면 앞뒤로만 벌린다.
  // 통로 양쪽의 객석처럼 방을 가로지르는 묶음은 왼쪽 벽에 닿아 있어도 문을 따라 절반을 옮겨야 통로가 문 앞에 남는다
  const across=e=>e.x0<.25&&e.x1>plan.width*.55;
  const before=mine.map(o=>[o,o.x,o.z]);let shifts=new Map(),fits=false;
  for(const [mx,mz,centre]of [[share,share],[half,share],[half,none],[half,share,true],[half,none,true],[none,share],[none,none]]){
    shifts=new Map([...extent].map(([key,e])=>[key,{x:centre&&across(e)?round(extraX/2):slide(e.x0,e.x1,plan.width,extraX,mx),z:slide(e.z0,e.z1,plan.depth,extraZ,mz)}]));
    for(const [o,x,z]of before){const s=shifts.get(o.zone||o.id);o.x=round(x+s.x);o.z=round(z+s.z);}
    fits=!mine.some(o=>o.mount!=='surface'&&!canPlace(o,room,scene.objects,assets,false));if(fits)break;
  }
  if(!fits){ // 어느 쪽으로도 벌어지지 않으면 설계 그대로 두고, 옮겨 간 문을 막게 된 것(의자 · 화분 한둘)만 치운다
    for(const [o,x,z]of before){o.x=x;o.z=z;}
    const gone=new Set(mine.filter(o=>o.mount!=='surface'&&!canPlace(o,room,scene.objects,assets,false)).map(o=>o.id));
    for(let more=gone.size>0;more;){more=false;for(const o of mine)if(o.supportId&&gone.has(o.supportId)&&!gone.has(o.id)){gone.add(o.id);more=true;}}
    if(gone.size){scene.objects=scene.objects.filter(o=>!gone.has(o.id));room.staging=staging.filter(s=>!gone.has(s.host)&&!gone.has(s.seat));}
    return;
  }
  for(const s of staging)if(s.t==='at'||s.t==='floor'){const shift=shifts.get(s.zone);if(shift){s.x=round(s.x+shift.x);s.z=round(s.z+shift.z);}}
}

// Countertop, desktop and carried products sit on furniture. Large accessories
// such as solar modules or brackets keep their floor placement.
const SURFACE_KINDS=new Set(['tablet','phone','laptop','monitor','sensor','induction','kiosk','watch','earbuds','headset','water','oven','desktop']);
const surfaceKind=asset=>SURFACE_KINDS.has(asset.kind)||asset.kind==='accessory'&&Math.max(...asset.size)<=.4;
const SIDE_SLOT_KINDS=new Set(['tablet','phone','watch','earbuds','headset','accessory','water','oven','kiosk']);
function placeProduct(scene, room, asset, assets, index, { supportId, reason, autoSupport = true, near, fits = canPlace, teachingBoard = false } = {}) {
  if (teachingBoard && !supportId && mountTeachingDisplay(scene.objects, room, asset, assets, reason)) return;
  // 구성 6 공간에 나중에 더하는 제품도 제품군의 자리 규칙과 묶음 거리를 따른다
  if(isStaged(room)&&asset.id.startsWith('product:')&&!supportId){
    const composer=createComposer({scene,room,assets,pool:productPool([{productId:asset.productId,quantity:1,reason,form:asset.id}],assets),keep:true,fits:o=>canPlace(o,room,scene.objects,assets)});
    composer.rest();return;
  }
  // 손으로 더하는 가구도 다른 묶음과 거리를 둔다 — 수납 · 소파 · 화분은 벽을 따라, 상과 의자는 빈 바닥 가운데로
  if(isStaged(room)&&asset.id.startsWith('furniture:')&&asset.kind!=='rug'&&!supportId){
    const seat=['chair','taskchair','stool'].includes(asset.kind),middle=seat||['table','roundtable','coffeetable','conference','island','desk','reception','counter'].includes(asset.kind);
    const composer=createComposer({scene,room,assets,pool:[],keep:true,fits:o=>canPlace(o,room,scene.objects,assets)});
    composer.placeOnFloor({asset,family:asset.kind,left:1,placed:0,reason},{sides:middle?[]:undefined,own:seat?'add:seat':'add:'+scene.objects.length});return;
  }
  const [w,h,d]=asset.size;
  const auto = !near && !supportId && autoSupport && room.equipmentPolicyVersion === SPACE_EQUIPMENT_VERSION && ["monitor", "tablet"].includes(asset.kind) && w < 0.8;
  if(auto){
    // Prefer an empty desk; otherwise the first desk without the same device.
    const desks=scene.objects.filter(o=>o.roomId===room.id&&assets[o.assetId]?.kind==='desk');
    supportId=(desks.find(o=>!scene.objects.some(p=>p.supportId===o.id&&assets[p.assetId]?.productId))||desks.find(o=>!scene.objects.some(p=>p.supportId===o.id&&p.assetId===asset.id)))?.id;
  }
  while(scene.objects.some(o=>o.id===`${room.id}-p${index}-${asset.productId}`||o.id===`${room.id}-p${index}-${asset.productId}-stand`))index++;
  const base={id:`${room.id}-p${index}-${asset.productId}`,assetId:asset.id,roomId:room.id,rotation:0,elevation:0,...(reason?{placementReason:reason}:{})};
  const candidates=[];
  const ceiling=['cassette','cassette360','light'].includes(asset.kind);
  const wall=!asset.placementSurface&&['display','tablet','wallac','sensor','hood'].includes(asset.kind)&&(asset.kind!=='tablet'||w>.7);
  if(ceiling) {
    // 구성 6: 천장을 걷어 낸 그림이라 천장 선 = 벽 윗선. 뒷벽 맨 위부터 찾고, 자리가 없으면 방 안쪽으로. 예전 구성은 예전 자리 그대로(방 높이 바로 아래)
    const staged=isStaged(room),hang=staged?Math.min(room.height,WALL.height)-.015-h:room.height-h-.12;
    if(staged)for(const fx of [.5,.24,.76,.12,.88])candidates.push({...base,x:room.x+room.width*fx,z:room.z+d/2+.06,elevation:hang,mount:'ceiling'});
    for(const fx of [.5,.24,.76])for(const fz of [.45,.7,.2])candidates.push({...base,x:room.x+room.width*fx,z:room.z+room.depth*fz,elevation:hang,mount:'ceiling'});
  }else if(wall){
    // A range hood hangs above the cooking counter; screens and controls sit at eye level.
    for(const f of [.5,.23,.76])candidates.push({...base,x:room.x+room.width*f,z:room.z+d/2+.14,elevation:Math.min(asset.kind==='hood'?1.75:1.2,room.height-h-.15),mount:'wall'});
  }else if(asset.placementSurface==='surface'||asset.placementSurface!=='floor'&&surfaceKind(asset)){
    let supports=scene.objects.filter(o=>o.roomId===room.id&&(!supportId||o.id===supportId)&&['desk','counter','table','roundtable','conference','island','reception','bench','cabinet','stage'].includes(assets[o.assetId]?.kind));
    // A character room has waiting benches and tall storage: devices go to its desks, counters and tables first.
    if(room.character&&!supportId){const tops=supports.filter(o=>assets[o.assetId].kind!=='bench'&&assets[o.assetId].size[1]<=1.25);if(tops.length)supports=tops;}
    for(const support of supports){
      const s=assets[support.assetId],worker=scene.objects.find(o=>o.facing?.targetId===support.id&&o.facing.activity==='work');
      const rotation=worker?faceRotation(support,worker,asset):support.rotation||0,direction=frontVector({rotation},asset);
      if(w<s.size[0]&&d<s.size[2]){
        const offset=asset.kind==='monitor'?-Math.min(.19,(s.size[2]-d)/2-.025):asset.kind==='laptop'?Math.min(.16,(s.size[2]-d)/2-.025):0;
        // A desktop body stands at the side of the work surface, clear of the screen and keyboard.
        const side=asset.kind==='desktop'?Math.max(0,(s.size[0]-w)/2-.03):0;
        candidates.push({...base,x:support.x+direction.x*offset+direction.z*side,z:support.z+direction.z*offset-direction.x*side,rotation,elevation:(support.elevation||0)+(s.supportSurfaceHeight??s.size[1])+.025,supportId:support.id,mount:'surface'});
      }
    }
    // Small devices may share a wide top beside another product, only after every free centre.
    if(SIDE_SLOT_KINDS.has(asset.kind))for(const centre of candidates.filter(c=>c.mount==='surface')){
      const s=assets[scene.objects.find(o=>o.id===centre.supportId).assetId],direction=frontVector({rotation:centre.rotation},asset),lateral=(s.size[0]-w)/2-.04;
      if(lateral<Math.max(.15,w*.6))continue;
      for(const sign of [-1,1])candidates.push({...centre,x:centre.x+direction.z*lateral*sign,z:centre.z-direction.x*lateral*sign});
    }
  }
  if (near) candidates.sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z));
  if (supportId) {
    const chosen2 = candidates.find((o) => o.supportId === supportId && fits(o, room, scene.objects, assets));
    if (!chosen2 && auto) return placeProduct(scene, room, asset, assets, index, { reason, autoSupport: false, fits });
    if (!chosen2) throw new Error(`${room.name}: ${withObject(asset.name)} 해당 작업석에 놓을 수 없습니다.`);
    chosen2.x = round(chosen2.x);
    chosen2.z = round(chosen2.z);
    chosen2.elevation = round(chosen2.elevation);
    scene.objects.push(chosen2);
    return;
  }
  // Deterministic floor search keeps Samsung products clear of furniture and door swings.
  for(const fz of [.16,.4,.65,.82])for(const fx of [.85,.12,.63,.37,.5])candidates.push({...base,x:room.x+room.width*fx,z:room.z+room.depth*fz,mount:'floor'});
  let chosen = candidates.find((o) => (!ceiling || o.mount === "ceiling") && fits(o, room, scene.objects, assets));
  if (!chosen && !ceiling) {
    const left = room.x + w / 2 + 0.125, right = room.x + room.width - w / 2 - 0.125, front = room.z + d / 2 + 0.125, back = room.z + room.depth - d / 2 - 0.125;
    for (let z = back; z >= front && !chosen; z -= 0.4) for (let x = left; x <= right && !chosen; x += 0.4) {
      const candidate = { ...base, x: round(x), z: round(z), mount: "floor" };
      if (fits(candidate, room, scene.objects, assets)) {
        chosen = candidate;
        candidates.push(candidate);
      }
    }
  }
  if (chosen?.mount === "floor" && asset.placementSurface !== "floor" && (asset.placementSurface === "surface" || surfaceKind(asset) && asset.kind !== "sensor")) {
    const supportAsset = assets[w > 0.7 && asset.kind === "tablet" ? "furniture:displaystand" : "furniture:coffeetable"];
    const pair = candidates.filter((o) => o.mount === "floor").map((c) => {
      const support = { id: base.id + "-stand", assetId: supportAsset.id, roomId: room.id, x: c.x, z: c.z, elevation: 0, rotation: 0 };
      const child = { ...c, elevation: supportAsset.size[1] + 0.025, supportId: support.id, mount: "surface" };
      return { support, child };
    }).find(({ support, child }) => child.elevation + h <= room.height - 0.1 && fits(support, room, scene.objects, assets) && fits(child, room, scene.objects, assets));
    if (!pair) throw new Error(`${room.name}: ${asset.name}의 거치 가구를 놓을 공간이 부족해요. 면적을 늘려 주세요.`);
    scene.objects.push(pair.support);
    chosen = pair.child;
  }
  if(!chosen)throw new Error(`${room.name}: ${withObject(asset.name)} 놓을 여유 공간이 부족해요. 면적을 늘려 주세요.`);
  chosen.x=round(chosen.x);
chosen.z=round(chosen.z);
chosen.elevation=round(chosen.elevation);
scene.objects.push(chosen);
}

export function sceneHash(scene) { const {contentHash,revision,...data}=scene;return fingerprint(data); }
export function validateScene(scene, library) {
  const errors=[],warnings=[],assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),ids=new Set();
  if(scene?.version!==SCENE_VERSION)return {errors:['지원하지 않는 장면 버전입니다.'],warnings};
  if(!Array.isArray(scene.rooms)||!scene.rooms.length||scene.rooms.length>30||!Array.isArray(scene.objects)||scene.objects.length>2000)return {errors:['공간·오브젝트 수가 올바르지 않습니다.'],warnings};
  if(!Number.isFinite(scene.width)||!Number.isFinite(scene.depth)||scene.width<4||scene.depth<4||scene.width>150||scene.depth>150)errors.push('전체 공간 치수가 올바르지 않습니다.');
  if(!STYLES[scene.style])errors.push('스타일이 올바르지 않습니다.');
  if(typeof scene.title!=='string'||!scene.title.trim()||scene.title.length>150)errors.push('제목은 1~150자로 입력해 주세요.');
  if(scene.camera?.position&&(!Array.isArray(scene.camera.position)||scene.camera.position.length!==3||!scene.camera.position.every(Number.isFinite)))errors.push('카메라 좌표가 올바르지 않습니다.');
  if(scene.camera?.target&&(!Array.isArray(scene.camera.target)||scene.camera.target.length!==3||!scene.camera.target.every(Number.isFinite)))errors.push('카메라 기준점이 올바르지 않습니다.');
  for(const room of scene.rooms){
    if(!room||typeof room.id!=='string'||typeof room.name!=='string'||room.name.length>150){errors.push('공간 이름·ID가 올바르지 않습니다.');continue;}
    if(ids.has(room.id))errors.push('공간 ID가 중복되었습니다.');ids.add(room.id);
    if(room.style!=null&&!STYLES[room.style])errors.push(`${room.name}: 공간 스타일이 올바르지 않습니다.`);
    if(![room.x,room.z,room.width,room.depth,room.height].every(Number.isFinite)||room.width<2||room.depth<2||room.height<2||room.height>20||room.x<0||room.z<0||room.x+room.width>scene.width+.01||room.z+room.depth>scene.depth+.01)errors.push(`${room.name}: 공간이 전체 맵 경계를 벗어납니다.`);
  }
  let estimated=0;
  for (const o of scene.objects) {
    if (!o || typeof o.id !== "string" || typeof o.assetId !== "string") {
      errors.push("오브젝트 ID가 올바르지 않습니다.");
      continue;
    }
    if (ids.has(o.id)) errors.push("오브젝트 ID가 중복되었습니다.");
    ids.add(o.id);
    const a = assets[o.assetId], r = scene.rooms.find((r2) => r2.id === o.roomId);
    if (!a || !r) {
      errors.push("등록되지 않은 오브젝트·공간 참조입니다.");
      continue;
    }
    if (!a.physical) errors.push("논리 서비스는 물리 오브젝트로 배치할 수 없습니다.");
    if (o.actor !== void 0 && (!detachedPersonAsset(o, a) || o.people !== void 0 || o.supportId)) {
      errors.push("분리한 사람의 참조가 올바르지 않습니다.");
      continue;
    }
    const servingError = spatialServingsError(o, assets);
    if (servingError) errors.push(servingError);
    if (![o.x, o.z, o.rotation, o.elevation].every(Number.isFinite) || o.elevation < 0) {
      errors.push(`${a.name}: 위치·높이가 올바르지 않습니다.`);
      continue;
    }
    const b = aabb(o, assets);
    if (b.y + b.h > r.height + 0.01) {
      errors.push(`${a.name}: 위치·높이가 올바르지 않습니다.`);
      continue;
    }
    if (b.x < r.x - 0.01 || b.z < r.z - 0.01 || b.x + b.w > r.x + r.width + 0.01 || b.z + b.d > r.z + r.depth + 0.01) errors.push(`${a.name}: 공간 경계를 벗어납니다.`);
    if (o.supportId && !scene.objects.some((s) => s.id === o.supportId && s.roomId === r.id)) errors.push("받침 가구를 찾지 못했습니다.");
    if (o.tilt != null && (!Number.isFinite(o.tilt) || o.mount !== "held") || o.roll != null && (!Number.isFinite(o.roll) || o.mount !== "held")) errors.push(`${a.name}: 기울기는 손에 든 기기에만 쓸 수 있습니다.`);
    const supportError = detailSupportError(o, scene, assets);
    if (supportError) errors.push(supportError);
    if (a.productId && a.dimensionSource !== "catalog-spec") estimated++;
    if (a.kind !== "rug") {
      if (o.manualPlacement === true) {
        const peopleError = peopleObjectError(o, r, scene.objects, assets, { respectManualPlacement: true });
        if (peopleError) errors.push(peopleError);
      } else if (!canPlace(o, r, scene.objects, assets, { preserveAisle: false, respectManualPlacement: true })) {
        errors.push(`${a.name}: 가구·제품 또는 출입문과 겹칩니다.`);
      }
    }
  }
  if(estimated)warnings.push(`추정 치수 제품 ${estimated}개 · 상세에서 근거를 확인하세요`);
  return {errors:[...new Set(errors)],warnings};
}
export function transformAttachedObject(child, from, to) {
  const turn = to.rotation - from.rotation, angle = turn * Math.PI / 180, x = child.x - from.x, z = child.z - from.z;
  child.x = round(to.x + x * Math.cos(angle) - z * Math.sin(angle));
  child.z = round(to.z + x * Math.sin(angle) + z * Math.cos(angle));
  child.rotation += turn;
  child.elevation = round(child.elevation + to.elevation - from.elevation);
}

export function moveObject(scene, id, patch, library, { includeFacing = false, allowOverlap = false } = {}) {
  const grip=scene.objects.find(o=>o.id===id),holder=heldBy(scene,id);
  if (holder && holder !== grip) {
    const shift = {};
    for (const key of ["x", "z", "rotation"]) if (Number.isFinite(patch[key]) && patch[key] !== grip[key]) shift[key] = key === "rotation" ? holder[key] + patch[key] - grip[key] : round(holder[key] + patch[key] - grip[key]);
    return moveObject(scene, holder.id, shift, library, { includeFacing, allowOverlap });
  }
  const next=structuredClone(scene),object=next.objects.find(o=>o.id===id);
if(!object)throw new Error('오브젝트를 찾지 못했습니다.');
  const assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
  if (includeFacing) bindNaturalRelations(next, assets);
  const old={...object};
Object.assign(object,patch);
  const carried = spatialMoveGroup(next, id, { includeFacing });
  for (const member of next.objects.filter((o) => carried.has(o.id))) {
    if (allowOverlap) member.manualPlacement = true;
    if (member !== object) transformAttachedObject(member, old, object);
  }
  if (!object.manualPlacement && object.facing?.automatic && (!Object.hasOwn(patch, "rotation") || patch.rotation === old.rotation)) {
    const target = facingTarget(object, next);
    if (target) object.rotation = faceRotation(object, target, assets[object.assetId]);
  }
  for (const screen of next.objects.filter((o) => includeFacing && o.facing?.activity === "screen" && carried.has(o.facing.targetId) && !carried.has(o.id))) {
    const target = facingTarget(screen, next), candidate = { ...screen, rotation: faceRotation(screen, target, assets[screen.assetId]) };
    if (canPlace(candidate, next.rooms.find((r) => r.id === screen.roomId), next.objects, assets, { preserveAisle: false })) screen.rotation = candidate.rotation;
  }
  const check=validateScene(next,library);
if(check.errors.length)throw new Error(check.errors[0]);
  next.revision++;
next.contentHash=sceneHash(next);
return next;
}

export function addProduct(scene,productId,roomId,library) {
  const next=structuredClone(scene),assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),room=next.rooms.find(r=>r.id===roomId),asset=assets['product:'+productId];
  if(!room||!asset?.physical)throw new Error('배치할 물리 제품과 공간을 선택해 주세요.');
  placeProduct(next,room,asset,assets,next.objects.length);naturalPlacement(next,assets);next.revision++;next.contentHash=sceneHash(next);return next;
}

// 방금 더한 오브젝트 — 제품 사용 연출은 여러 오브젝트로 풀리므로 자산 ID로는 찾을 수 없다
const ADDED=new WeakMap();
export const addedObject=scene=>scene.objects.find(o=>o.id===ADDED.get(scene))||null;
export function addAsset(scene, assetId, roomId, library, options = {}) {
  const next=structuredClone(scene),assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),room=next.rooms.find(r=>r.id===roomId),asset=assets[assetId];
  if(!room||!asset?.physical)throw new Error('배치할 물리 오브젝트와 공간을 선택해 주세요.');
  const first = next.objects.length, before = new Set(next.objects.map((o) => o.id));
let added=null;
  const fits = options.allowOverlap ? (o, r, objects, items) => canPlace({ ...o, manualPlacement: true }, r, objects, items, { preserveAisle: false, respectManualPlacement: true }) : canPlace;
  if (asset.usage) added = addUsage(next, room, asset, library, assets, (o) => fits(o, room, next.objects, assets), () => !validateScene({ ...next, rooms: [room], objects: next.objects.filter((o) => o.roomId === room.id) }, library).errors.length);
  else if (asset.placement) placeDetailAsset(next, room, asset, assets, first, fits, options);
  else placeProduct(next, room, { ...asset, productId: asset.productId || asset.kind }, assets, first, { near: options.near, fits });
  if (options.allowOverlap) for (const o of next.objects.slice(first)) o.manualPlacement = true;
  naturalPlacement(next,assets);
  added||=next.objects.find(o=>!before.has(o.id)&&sameProduct(o.assetId,assetId)); // 벽이 좁으면 타일형 제품은 더 작은 형태로 놓인다
if(added)ADDED.set(next,added.id);
  const errors=validateScene(next,library).errors;
if(errors.length)throw new Error(errors[0]);
next.revision++;
next.contentHash=sceneHash(next);
return next;
}
export function repairNaturalLayout(scene, library, { reflow = true } = {}) {
  const next=structuredClone(scene),assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),before=inspectNaturalLayout(scene,library);
  const fits = (o, preserveAisle = false) => !o.manualPlacement && canPlace(o, next.rooms.find((r) => r.id === o.roomId), next.objects, assets, { preserveAisle });
  bindNaturalRelations(next,assets);
orientNaturalRelations(next,assets,o=>fits(o));
  if (reflow) {
    for (const room of next.rooms.filter((r) => ["office", "study"].includes(r.kind))) {
      if (next.objects.some((o) => o.roomId === room.id && o.manualPlacement)) continue;
      if (!inspectNaturalLayout(next, library).issues.some((i) => i.roomId === room.id && i.code === "chair-back-blocked")) continue;
      const candidate = structuredClone(next), desks = candidate.objects.filter((o) => o.roomId === room.id && assets[o.assetId]?.kind === "desk").sort((a, b) => a.z - b.z || a.x - b.x);
      const modern = room.layoutCompositionVersion >= 3, cols = Math.max(1, Math.floor((room.width - (modern ? 1.8 : 1.5)) / 1.85) + (modern ? 1 : 0));
      if (Math.ceil(desks.length / cols) * CLEARANCE.workRowPitch > room.depth - 1.1) continue;
      const start = modern ? (room.width - ((Math.min(cols, desks.length) - 1) * 1.85 + 1.5)) / 2 + 0.75 : 1.65;
      for (const [index, desk] of desks.entries()) {
        const dx = round(room.x + start + index % cols * 1.85 - desk.x), dz = round(room.z + 0.925 + Math.floor(index / cols) * CLEARANCE.workRowPitch - desk.z);
        const group = /* @__PURE__ */ new Set([desk.id]), queue = [desk.id];
        while (queue.length) {
          const id = queue.shift();
          for (const o of candidate.objects) if (!group.has(o.id) && (o.supportId === id || o.facing?.moveWithTarget && o.facing.targetId === id)) {
            group.add(o.id);
            queue.push(o.id);
          }
        }
        for (const o of candidate.objects.filter((o2) => group.has(o2.id))) {
          o.x = round(o.x + dx);
          o.z = round(o.z + dz);
        }
      }
      if (!validateScene(candidate, library).errors.length) next.objects = candidate.objects;
    }
    for (const table of next.objects) {
      if (assets[table.assetId]?.kind !== "roundtable" || !next.objects.some((o) => o.facing?.targetId === table.id && assets[o.assetId]?.kind === "sofa")) continue;
      const candidate = { ...table, assetId: "furniture:coffeetable" };
      if (!assets[candidate.assetId] || !fits(candidate)) continue;
      const delta = assets[candidate.assetId].size[1] - assets[table.assetId].size[1];
      table.assetId = candidate.assetId;
      for (const child of next.objects.filter((o) => o.supportId === table.id)) child.elevation = round(child.elevation + delta);
    }
    reflowNaturalSeating(next, assets, (o) => fits(o, true));
    orientNaturalRelations(next, assets, (o) => fits(o));
  }
  next.layoutPolicy={version:NATURAL_LAYOUT_VERSION,frontAxis:'+Z',workRowPitch:CLEARANCE.workRowPitch,chairBackClearance:CLEARANCE.chairBack};
  const errors=validateScene(next,library).errors;
if(errors.length)throw new Error(errors[0]);
  const changed=next.objects.filter(o=>{const old=scene.objects.find(x=>x.id===o.id);return old&&(o.assetId!==old.assetId||o.x!==old.x||o.z!==old.z||o.elevation!==old.elevation||o.rotation!==old.rotation);}).map(o=>o.id);
  next.revision++;
next.contentHash=sceneHash(next);
  return {scene:next,report:{changed,corrected:changed.length,before,after:inspectNaturalLayout(next,library)}};
}
export function focusScene(scene,roomId) {
  const room=scene.rooms.find(r=>r.id===roomId);if(!room)return scene;
  const next={...structuredClone(scene),title:scene.title+' · '+room.name,width:room.width,depth:room.depth,scope:'single',rooms:[{...room,x:0,z:0}],
    objects:scene.objects.filter(o=>o.roomId===room.id).map(o=>({...o,x:round(o.x-room.x),z:round(o.z-room.z),...(o.facing?.point?{facing:{...o.facing,point:{x:round(o.facing.point.x-room.x),z:round(o.facing.point.z-room.z)}}}:{})})),camera:{azimuth:40,elevation:48,zoom:1}};
  next.contentHash=sceneHash(next);return next;
}

export function planAnchors(scene,viewport={x:0,y:0,w:1280,h:820}) {
  const pad=48,k=Math.min((viewport.w-pad*2)/scene.width,(viewport.h-pad*2)/scene.depth);
  const ox=viewport.x+(viewport.w-scene.width*k)/2,oy=viewport.y+(viewport.h-scene.depth*k)/2;
  return {scale:k,origin:[ox,oy],rooms:Object.fromEntries(scene.rooms.map(r=>[r.id,{x:ox+(r.x+r.width/2)*k,y:oy+(r.z+r.depth/2)*k}])),
    objects:Object.fromEntries(scene.objects.map(o=>[o.id,{x:ox+o.x*k,y:oy+o.z*k}]))};
}
