import {transformPeopleParts} from './people-scenes.js';

// Version 1 occupants reference the frozen people recipe, and belong to existing
// furniture. No second desk, chair or bed is introduced by automatic population.
// Population policy 2 fills every template room. Stored actor descriptors stay
// at version 1, so frozen scenes keep exactly their original transforms.
// Policy 3 (공간 구성 6) stages people by what they do: descriptor version 2 names the pose, the objects in use
// and may belong to a product (a person at the washer moves with the washer). See people-staging.js.
export const PEOPLE_LAYOUT_VERSION=3;
const normalized=new WeakMap(),mealCache=new WeakMap();
const mealTypes=new Set(['meal','ricebowl','lunchtray','pasta','salad','breakfast']);
const rad=n=>n*Math.PI/180;
const yaw=([x,y,z],angle)=>[x*Math.cos(angle)+z*Math.sin(angle),y,-x*Math.sin(angle)+z*Math.cos(angle)];
export function peopleSource(person,assets){
 const source=assets[person.sourceAssetId],actor=source?.actors?.find(a=>a.id===person.actorId);
 return source?.assetGroup==='people'&&actor?{source,actor}:null;
}
function actorParts(source,actor){
 let entries=normalized.get(source);if(!entries){entries=new Map();normalized.set(source,entries);}
 if(!entries.has(actor.id)){
  const parts=source.parts.filter(p=>p.actorId===actor.id).map(p=>({...p,position:p.position.map((n,i)=>n-actor.anchor[i])}));
  entries.set(actor.id,transformPeopleParts(parts,{angle:-actor.rotation,scale:1/actor.scale}));
 }
 return entries.get(actor.id);
}
function mealParts(source) {
  if (!source) return [];
  if (!mealCache.has(source)) {
    const parts = (source.parts || []).filter((p) => p.component === "tool" && mealTypes.has(p.objectType));
    if (!parts.length) {
      mealCache.set(source, []);
      return [];
    }
    const b = partsBounds(parts), center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
    mealCache.set(source, parts.map((p) => ({ ...p, position: p.position.map((n, i) => n - center[i]) })));
  }
 return mealCache.get(source);
}
// 집 안에서는 신발을 벗는다 — 쇼룸 · 모델하우스는 집을 본뜬 매장이라 신발을 신는다
const SHOE='#303937',SOCK='#e2dccf',HOME=/^(home-(?!unit)|studio-apt|dress-bedroom|dining-kitchen|kids-bedroom|sub-kitchen|fireplace-living|game-room|senior-hall|temple-stay|buddha-hall|nap-room|kinder-class)/;
const unshod=room=>(room?.layoutCompositionVersion||0)>=6&&HOME.test(room.character||'')&&!/쇼룸|모델하우스/.test(room.name||'');
export function servingRenderParts(owner, assets) {
  return (owner.servings || []).flatMap(({ sourceAssetId, offset, scale }) => transformPeopleParts(mealParts(assets[sourceAssetId]), { x: offset[0], y: offset[1], z: offset[2], scale }));
}
function servingError(serving, table, assets) {
  const offset = serving?.offset, scale = serving?.scale, source = assets[serving?.sourceAssetId];
  if (!Array.isArray(offset) || offset.length !== 3 || ![...offset, scale].every(Number.isFinite) || scale < 0.6 || scale > 1 || !source || !mealParts(source).length) return "식사 연출의 식기 참조가 올바르지 않습니다.";
  const { min, max } = partsBounds(mealParts(source)), half = max.map((n, i) => (n - min[i]) * scale / 2);
  if (Math.abs(offset[0]) + half[0] > table.size[0] / 2 - 0.025 || Math.abs(offset[2]) + half[2] > table.size[2] / 2 - 0.025 || Math.abs(offset[1] - (table.supportSurfaceHeight || table.size[1])) > 0.025) return "식기가 테이블 상판을 벗어납니다.";
  return null;
}
export function spatialServingsError(owner, assets) {
  if (owner.servings === void 0) return null;
  if (!Array.isArray(owner.servings) || owner.servings.length > 2e3) return "식사 연출의 식기 참조가 올바르지 않습니다.";
  for (const serving of owner.servings) {
    const error = servingError(serving, assets[owner.assetId], assets);
    if (error) return error;
  }
  return null;
}
export function peopleRenderGroups(owner,scene,assets){
 const socks=owner.people?.length&&unshod(scene.rooms?.find(r=>r.id===owner.roomId));
 return (Array.isArray(owner.people)?owner.people:[]).flatMap((person,index)=>{
  const resolved=peopleSource(person,assets);if(!resolved||!person.offset)return [];
  const {source,actor}=resolved;
  const body=transformPeopleParts(actorParts(source,actor),{x:person.offset[0],y:person.offset[1],z:person.offset[2],angle:-rad(person.rotation),scale:person.scale});
  let tableware=[];
  if(person.meal){
   const target=scene.objects.find(o=>o.id===person.targetId),food=assets[person.meal.sourceAssetId];
   if(target&&food){
    const v=yaw(person.meal.offset,-rad(target.rotation));v[0]+=target.x-owner.x;v[1]+=target.elevation-owner.elevation;v[2]+=target.z-owner.z;
    const local=yaw(v,rad(owner.rotation));
    tableware=transformPeopleParts(mealParts(food),{x:local[0],y:local[1],z:local[2],angle:-rad(target.rotation-owner.rotation),scale:person.meal.scale});
   }
  }
  const dressed=socks?body.map(p=>p.material===SHOE?{...p,material:SOCK}:p):body;
  return [{person,actor,index,body:dressed,tableware,parts:[...dressed,...tableware]}];
 });
}
function rotate([x,y,z],[rx=0,ry=0,rz=0]=[]){
 [x,y]=[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz)];
 [x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];
 return [x,y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];
}
export function partsBounds(parts,owner){
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const p of parts){
  const [w,h,d]=p.size;
  let lo=p.shape==='sphere'?[-w,-h,-d]:p.shape==='cylinder'?[-w,-h/2,-d]:p.shape==='torus'?[-w,-h,-d*.2]:[-w/2,-h/2,-d/2];
  let hi=lo.map(n=>-n);
  if(p.shape==='lathe'){const r=Math.max(...p.profile.map(p=>p[0])),ys=p.profile.map(p=>p[1]);lo=[-r*w,Math.min(...ys)*h,-r*d];hi=[r*w,Math.max(...ys)*h,r*d];}
  for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){
   let point=rotate([x,y,z],p.rotate).map((n,i)=>n+p.position[i]);
   if(owner){point=yaw(point,-rad(owner.rotation));point=point.map((n,i)=>n+[owner.x,owner.elevation,owner.z][i]);}
   point.forEach((n,i)=>{min[i]=Math.min(min[i],n);max[i]=Math.max(max[i],n);});
  }
 }
 return {min,max};
}
export const attachedPersonId = (ownerId, index) => "person:" + encodeURIComponent(ownerId) + ":" + index;
export function findAttachedPerson(scene, id) {
  if (typeof id !== "string" || !id.startsWith("person:")) return null;
  for (const owner of scene.objects) {
    const index = owner.people?.findIndex((_, i) => attachedPersonId(owner.id, i) === id);
    if (index >= 0) return { owner, index, person: owner.people[index] };
  }
  return null;
}
const detachedAssets = /* @__PURE__ */ new WeakMap();
export function detachedPersonAsset(object, source) {
  const spec = object.actor;
  if (!spec || source?.assetGroup !== "people" || !Number.isFinite(spec.scale) || spec.scale < 0.7 || spec.scale > 1.12) return null;
  const actor = source.actors?.find((a) => a.id === spec.id);
  if (!actor) return null;
  let cache = detachedAssets.get(source);
  if (!cache) {
    cache = /* @__PURE__ */ new Map();
    detachedAssets.set(source, cache);
  }
  const key = actor.id + ":" + spec.scale;
  if (!cache.has(key)) {
    const body = transformPeopleParts(actorParts(source, actor), { scale: spec.scale });
    const { min, max } = partsBounds(body);
    const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
    const size = max.map((value, i) => value - min[i]);
    const parts = body.map((p) => ({ ...p, position: p.position.map((value, i) => value - origin[i]) }));
    cache.set(key, { ...source, name: actor.role, kind: "person", recipe: null, parts, size, origin, geometryTransform: { scale: size.map((n) => 1 / n), offset: [0, 0, 0] }, actors: [actor], roles: [actor.role], composition: { ...source.composition, peopleCount: 1 } });
  }
  return cache.get(key);
}
export const spatialObjectAsset = (object, source) => detachedPersonAsset(object, source) || source;
export function detachedPersonPose(owner, person, asset) {
  const rotation = (owner.rotation + person.rotation) % 360;
  const offset = yaw(person.offset, -rad(owner.rotation)), origin = yaw(asset.origin, -rad(rotation));
  return { x: owner.x + offset[0] + origin[0], elevation: Math.max(0, owner.elevation + offset[1] + origin[1]), z: owner.z + offset[2] + origin[2], rotation: (rotation + 360) % 360 };
}
export function attachedPersonPoints(scene, assets, project) {
  return Object.fromEntries(scene.objects.flatMap((owner) => peopleRenderGroups(owner, scene, assets).map(({ index, body }) => {
    const { min, max } = partsBounds(body, owner);
    return [attachedPersonId(owner.id, index), project(min.map((n, i) => (n + max[i]) / 2))];
  })));
}
export function peopleBodyBounds(recipe, asset) {
  const byActor = /* @__PURE__ */ new Map();
  for (const part of asset.assetGroup === "people" ? recipe : []) {
    if (!part.actorId) continue;
    if (!byActor.has(part.actorId)) byActor.set(part.actorId, []);
    byActor.get(part.actorId).push(part);
  }
  const transform = asset.geometryTransform;
  return Array.from(byActor.values(), (parts) => {
    const { min, max } = partsBounds(parts);
    const toMetres = (point) => point.map((value, i) => (value + (transform?.offset[i] ?? 0)) * (transform?.scale[i] ?? 1) * asset.size[i]);
    return { min: toMetres(min), max: toMetres(max) };
  });
}
export function furnitureBounds(object, asset) {
  const person = detachedPersonAsset(object, asset);
  if (person) return partsBounds(person.parts, object);
 const t=rad(object.rotation),[w,h,d]=asset.size,ew=Math.abs(w*Math.cos(t))+Math.abs(d*Math.sin(t)),ed=Math.abs(d*Math.cos(t))+Math.abs(w*Math.sin(t));
 return {min:[object.x-ew/2,object.elevation,object.z-ed/2],max:[object.x+ew/2,object.elevation+h,object.z+ed/2]};
}
const overlap=(a,b,pad=.025)=>a.min.every((v,i)=>v<b.max[i]+(i===1?-.012:pad)&&a.max[i]>b.min[i]-(i===1?-.012:pad));
const seatKinds=new Set(['chair','taskchair','sofa','bench','stool']);
const bedKinds=new Set(['bed','hospitalbed','sofa']),rideKinds=new Set(['treadmill','fitness-equipment','bench']);
export const PERSON_MODES=['seat','stand','bed','ride','floor'];
const poseOf={seat:'sit',stand:'stand',bed:'lie',ride:'ride',floor:'floor'};
/** 몸통 · 다리만 — 제품이나 상판 위로 뻗은 팔은 빼고 겹침을 본다 */
export const bodyCore=parts=>{const core=parts.filter(p=>p.limb!=='arm');return core.length?core:parts;};
/** 다른 물건의 높이에 걸치는 부분만 모은 몸의 범위 — 숙인 머리나 모자가 낮은 작업대에 닿았다고 보지 않는다 */
export function bodyBands(parts,owner){
 const list=parts.map(p=>partsBounds([p],owner));
 return (y0,y1)=>{let out=null;for(const b of list){if(b.max[1]<=y0+.012||b.min[1]>=y1-.012)continue;if(!out)out={min:[...b.min],max:[...b.max]};else for(const i of [0,1,2]){out.min[i]=Math.min(out.min[i],b.min[i]);out.max[i]=Math.max(out.max[i],b.max[i]);}}return out;};
}
// 버전 2: 사람이 쓰는 제품(uses)과 그 받침, 앉거나 누운 가구 위의 물건은 함께 쓰는 것이라 손이 닿아도 된다 — 몸은 겹치지 않아야 한다
function relationOf(owner,person,other,objects){
 if(other.id===owner.id||other.mount==='held'||other.supportId===owner.id)return 'own';
 if(person.targetId&&other.supportId===person.targetId)return 'own'; // 앉은 사람 앞 상판에 차린 것
 if(person.uses?.includes(other.id)||owner.supportId===other.id)return 'use';
 if(person.uses?.some(id=>objects.find(o=>o.id===id)?.supportId===other.id))return 'use';
 if(person.zone&&person.zone===other.zone)return 'use'; // 같은 묶음 — 손은 닿아도 몸은 겹치지 않는다
 return null;
}
function stagedError(owner,person,host,source){
 if(!PERSON_MODES.includes(person.mode)||source.actor.pose!==poseOf[person.mode])return '사람 연출의 자세가 올바르지 않습니다.';
 if(person.mode==='seat'&&!seatKinds.has(host.kind)&&host.kind!=='bed')return '착석 연출에는 알맞은 의자가 필요합니다.';
 if(person.mode==='bed'&&!bedKinds.has(host.kind))return '누운 연출에는 침대가 필요합니다.';
 if(person.mode==='ride'&&!rideKinds.has(host.kind))return '운동 연출에는 운동 기구가 필요합니다.';
 if(person.uses!==undefined&&(!Array.isArray(person.uses)||person.uses.length>8||person.uses.some(id=>typeof id!=='string')))return '사람 연출의 사용 제품 참조가 올바르지 않습니다.';
 return null;
}
const targetKinds=new Set(['desk','table','roundtable','coffeetable','conference','reception','counter','island']);
function allowedTarget(owner,person,other,assets){
 return person.mode==='seat'&&owner.facing?.targetId===other.id&&person.targetId===other.id&&targetKinds.has(assets[other.assetId]?.kind);
}
export function peopleObjectError(owner, room, objects, assets, { checkOthers = true, respectManualPlacement = false } = {}) {
  const host = assets[owner.assetId];
 if(owner.people===undefined)return null;
  const scene = { objects };
  const manual = respectManualPlacement && owner.manualPlacement === true;
 const limit=owner.people?.some?.(p=>p.version===2)?6:4;
 if(!Array.isArray(owner.people)||owner.people.length>limit)return `가구별 사람 연출은 최대 ${limit}명입니다.`;
 for(const person of owner.people){
  const source=peopleSource(person,assets);
  if(person.version===2){
   if(!source||!Array.isArray(person.offset)||person.offset.length!==3||![...person.offset,person.rotation,person.scale].every(Number.isFinite)||person.scale<.6||person.scale>1.12||person.offset.some(n=>Math.abs(n)>4))return '사람 연출 참조·위치가 올바르지 않습니다.';
   const staged=stagedError(owner,person,host,source);if(staged)return staged;
   if([...(person.uses||[]),person.targetId].filter(Boolean).some(id=>!objects.some(o=>o.id===id&&o.roomId===owner.roomId)))return '사람 연출의 작업 대상을 찾지 못했습니다.';
   continue;
  }
  if(!source||person.version!==1||!['seat','stand','bed'].includes(person.mode)||!Array.isArray(person.offset)||person.offset.length!==3||![...person.offset,person.rotation,person.scale].every(Number.isFinite)||person.scale<.7||person.scale>1.12||person.offset.some(n=>Math.abs(n)>4))return '사람 연출 참조·위치가 올바르지 않습니다.';
  if(person.mode==='seat'&&(!seatKinds.has(host.kind)||source.actor.pose!=='sit'))return '착석 연출에는 알맞은 의자가 필요합니다.';
  if(person.mode==='seat'&&(Math.abs(person.offset[0])>host.size[0]/2-.12||Math.abs(person.offset[2])>host.size[2]/2-.1))return '사람을 의자 좌판 안에 배치해 주세요.';
  if(person.mode==='stand'&&source.actor.pose!=='stand')return '서 있는 연출의 자세가 올바르지 않습니다.';
  if(person.mode==='bed'&&(host.kind!=='hospitalbed'||source.source.id!=='people:doctor-bed-round'||source.actor.roleId!=='patient'))return '침상 연출에는 의료 침상이 필요합니다.';
  if(person.targetId&&!objects.some(o=>o.id===person.targetId&&o.roomId===owner.roomId))return '사람 연출의 작업 대상을 찾지 못했습니다.';
  if(person.meal&&(!person.targetId||!Array.isArray(person.meal.offset)||person.meal.offset.length!==3||![...person.meal.offset,person.meal.scale].every(Number.isFinite)||person.meal.scale<.6||person.meal.scale>1||!mealParts(assets[person.meal.sourceAssetId]||{parts:[]}).length))return '식사 연출의 식기 참조가 올바르지 않습니다.';
 }
 const groups=peopleRenderGroups(owner,scene,assets);
  for (const group of groups) {
    const b = partsBounds(group.body, owner);
    if (b.min[0] < room.x + 0.06 || b.max[0] > room.x + room.width - 0.06 || b.min[2] < room.z + 0.06 || b.max[2] > room.z + room.depth - 0.06 || b.min[1] < -5e-3 || b.max[1] > room.height - 0.04) return "사람 연출이 공간 경계를 벗어납니다.";
    if (!manual && b.max[2] > room.z + room.depth - 1.15 && b.min[0] < room.x + room.width / 2 + 0.66 && b.max[0] > room.x + room.width / 2 - 0.66) return "사람 연출이 출입 동선을 막습니다.";
    let manualMeal = false;
    if (group.tableware.length) {
      const target = objects.find((o) => o.id === group.person.targetId);
      manualMeal = respectManualPlacement && target.manualPlacement === true;
      const error = servingError(group.person.meal, assets[target.assetId], assets);
      if (error) return error;
    }
    if (!checkOthers || manual) continue;
    const staged = group.person.version === 2, core = staged ? partsBounds(bodyCore(group.body), owner) : b, bands = staged ? { core: bodyBands(bodyCore(group.body), owner), all: bodyBands(group.body, owner) } : null;
    const hits = (other, own, pad) => {
      const f = furnitureBounds(other, assets[other.assetId]), part = bands[own](f.min[1], f.max[1]);
      return !!part && overlap(part, f, pad);
    };
    for (const other of objects) {
      if (other.id === owner.id && staged && group.person.mode === "stand" && host.kind !== "rug" && hits(other, "core", -0.02)) return "사람 연출이 제품과 겹칩니다.";
      if (other.id === owner.id || other.roomId !== owner.roomId || assets[other.assetId]?.kind === "rug") continue;
      if (respectManualPlacement && other.manualPlacement === true) continue;
      if (staged) {
        const relation = relationOf(owner, group.person, other, objects);
        if (relation === "own") continue;
        const target = allowedTarget(owner, group.person, other, assets);
        if (!target && hits(other, relation === "use" ? "core" : "all", relation === "use" ? -0.02 : 0.025)) return `사람 연출이 ${assets[other.assetId].name}과 겹칩니다.`;
        for (const og of peopleRenderGroups(other, scene, assets)) {
          const near = group.person.zone && group.person.zone === og.person.zone;
          if (near ? overlap(core, partsBounds(bodyCore(og.body), other), 0.01) : overlap(b, partsBounds(og.body, other), 0.02)) return "사람 연출끼리 겹칩니다.";
        }
        continue;
      }
      if (!allowedTarget(owner, group.person, other, assets) && overlap(b, furnitureBounds(other, assets[other.assetId]))) return `사람 연출이 ${assets[other.assetId].name}과 겹칩니다.`;
      for (const og of peopleRenderGroups(other, scene, assets)) if (overlap(b, partsBounds(og.body, other), 0.04)) return "사람 연출끼리 겹칩니다.";
      if (!manualMeal && group.tableware.length && other.id !== group.person.targetId && overlap(partsBounds(group.tableware, owner), furnitureBounds(other, assets[other.assetId]), 0.01)) return "식기가 다른 오브젝트와 겹칩니다.";
    }
    for (const other of groups) if (other.index !== group.index && (staged ? overlap(core, partsBounds(bodyCore(other.body), owner), 0.01) : overlap(b, partsBounds(other.body, owner), 0.04))) return "가구에 앉은 사람 사이가 너무 좁습니다.";
  }
 return null;
}
// New products/furniture must also leave already seated or working people clear.
export function objectBlocksPeople(object, objects, assets, { respectManualPlacement = false } = {}) {
 const b=furnitureBounds(object,assets[object.assetId]);
  return objects.some((owner) => owner.id !== object.id && owner.roomId === object.roomId && owner.people?.length && !(respectManualPlacement && owner.manualPlacement === true) && peopleRenderGroups(owner, { objects }, assets).some((g) => {
    if (allowedTarget(owner, g.person, object, assets)) return false;
    if (g.person.version !== 2) return overlap(b, partsBounds(g.body, owner));
    const relation = relationOf(owner, g.person, object, objects);
    if (relation === "own") return false;
    const part = bodyBands(relation === "use" ? bodyCore(g.body) : g.body, owner)(b.min[1], b.max[1]);
    return !!part && overlap(b, part, relation === "use" ? -0.02 : 0.025);
  }));
}
export function clearMissingPeopleTargets(scene){
 const rooms=new Map(scene.objects.map(o=>[o.id,o.roomId]));
 for(const object of scene.objects)if(object.people){
  // 버전 2 의 사람은 자리에 남고, 없어졌거나 다른 공간으로 옮긴 제품과의 관계만 끊는다
  object.people=object.people.filter(p=>p.version===2||!p.targetId||rooms.has(p.targetId)).map(p=>{if(p.version!==2)return p;const here=id=>rooms.get(id)===object.roomId,next={...p};if(p.targetId&&!here(p.targetId))delete next.targetId;if(p.uses&&!p.uses.every(here))next.uses=p.uses.filter(here);return next;});
  if(!object.people.length)delete object.people;
 }
 // 사람이 사라지면 손에 들고 있던 기기도 함께 사라진다
 const held=scene.objects.filter(o=>o.mount==='held'&&!scene.objects.find(host=>host.id===o.supportId)?.people?.some(p=>p.uses?.includes(o.id)));
 if(held.length)scene.objects=scene.objects.filter(o=>!held.includes(o));
}
export function peopleInScene(scene,assets){
 return scene.objects.flatMap(owner=>(owner.people||[]).map(person=>({ownerId:owner.id,roomId:owner.roomId,...person,role:peopleSource(person,assets)?.actor.role,roleId:peopleSource(person,assets)?.actor.roleId})));
}
