// 공간 조감도 장면 → 건물의 층 기록. 건물 모듈(src/building)은 미리 구운 층 기록만 그린다.
// 건물 데이터를 굽는 스크립트(app/scripts/build_building_bake.mjs · vertical_standard/bake_std.mjs)와
// 내 공간 조감도를 층으로 쓰는 앱이 같은 규칙(floorBaker)을 쓴다. 앱의 '묶음(pack)'은 스스로 완결된다(자산 표 · 레시피 · 자세 · 층 기록) —
// 건물 기록 안에 함께 저장돼 원본 조감도를 지우거나 고쳐도 건물은 그대로이고, HTML 추출 파일에도 들어간다.
//   pack = { assets:[{id,n,s,r|p,pid?,bc?,f?,gt,c}], recipes:{키:레시피}, poses:{자세:[부위]}, tpl:{id,ind,name,lay:'my',style,w,d,rooms,objs,ppl} }
//   assets.f  켜진 화면 — 1 낱장 화면(TV · 사이니지 · 키오스크) · 2 여러 장을 이어 한 면을 이루는 화면(비디오월 · LED)
//   tpl.rooms [id, 이름, 종류, x, z, 가로, 세로, 실외(1 잔디 · 2 포장), 목적, 벽 색, 바닥 색, 징두리 색, 징두리 높이] — 뒤의 넷은 공간별 인테리어(space-interiors.js), 예전 기록에는 없다
//   tpl.objs  [묶음 안 자산 순번, x, z, 높이, 회전, 공간 번호, 천장 설치, (손에 든 기기만) 앞뒤 기울기, 좌우 기울기]
//   tpl.ppl   [x, 바닥 y, z, 키, 폭, 상의, 하의, 피부, 머리, 앉음, (자세로 연출한 사람만) 자세, 기준 x, 기준 y, 기준 z, 회전, 배율]
//   poses[자세] = [[모양(0 상자 · 1 공 · 2 원통), 위치 3, 크기 3, 회전 3, 색(0 상의 · 1 하의 · 2 피부 · 3 머리 · 4 신발)], …] — 팔다리까지 있는 줄인 몸(building/data.js)
import {pavedGround,STYLES} from '../spatial/geometry.js';
import {interiorOf} from '../spatial/space-interiors.js';
import {peopleRenderGroups,partsBounds} from '../spatial/people-placement-geometry.js';
import {stateParts} from '../spatial/object-state.js';
import {productFamily} from '../spatial/product-families.js';

const r3=n=>Math.round(n*1000)/1000,rad=n=>n*Math.PI/180;
// 인테리어 색 — 3D 화면과 같이 공간 스타일의 벽 · 바닥 색 쪽으로 조금 당긴다(render-materials.js STYLE_PULL). 건물 화면은 무늬 없이 색만 쓴다
const PULL=.22,rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),pull=(hex,toward)=>'#'+rgb(hex).map((n,i)=>Math.round(n+(rgb(toward)[i]-n)*PULL).toString(16).padStart(2,'0')).join('');
const WALLS=new Set(['videowall','led','ledwall','outled','cinema']); // 이어 붙여 한 면으로 쓰는 화면
const SHAPES=['box','sphere','cylinder'],SHOES=new Set(['#303937','#d4e1df']);
const TORSO=5,LIMBS=new Set([.063,.051,.048,.037]); // people-figures.js: 앞 다섯은 몸통 · 골반 · 목 · 머리 · 머리카락, 팔다리 마디는 이 네 굵기

// 한 자세의 줄인 몸 — 몸통 · 머리와 팔다리 마디만 남긴다. 옷 · 소품은 빼고 색은 사람마다 입힌다.
function skeleton(own,actor){
  const slots=[own[0],own[1],own[2],own[4]].map(p=>p.material);
  return own.filter((p,i)=>i<TORSO||p.shape==='cylinder'&&LIMBS.has(p.size[0])||p.shape==='box'&&SHOES.has(p.material))
    .map((p,i)=>[SHAPES.indexOf(p.shape),...p.position.map((n,k)=>r3(n-actor.anchor[k])),...p.size.map(r3),...(p.rotate||[0,0,0]).map(r3),i===3?2:i===4?3:SHOES.has(p.material)?4:Math.max(0,slots.indexOf(p.material))]);
}

/** 장면 여러 개를 한 자산 표로 굽는다. scene(장면, 층 정보) → 층 기록 */
export function floorBaker(library){
  const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),index=new Map(),table=[],recipes={},poses={};
  const add=(id,make)=>{if(!index.has(id)){index.set(id,table.length);table.push(make());}return index.get(id);};
  const reference=assetId=>add(assetId,()=>{
    const asset=assets[assetId];if(!asset)throw new Error('등록되지 않은 자산입니다: '+assetId);
    const key=asset.recipe||asset.kind,entry={id:asset.id,n:asset.name,s:asset.size};
    if(library.recipes[key]){entry.r=key;recipes[key]=library.recipes[key];}else entry.p=asset.parts;
    if(asset.productId)entry.pid=asset.productId;
    if(asset.productId&&asset.appearance?.bodyColor)entry.bc=asset.appearance.bodyColor;
    const face=asset.productId&&(WALLS.has(productFamily(asset))?2:asset.appearance?.displayFaces?.length||asset.kind==='kiosk'?1:0);if(face)entry.f=face;
    entry.gt=asset.geometryTransform;entry.c=asset.category;return entry;
  });
  // 펼친 노트북의 화면처럼 상태로 더해지는 모양은 제품과 같은 자리의 다른 자산이다(미터 좌표, 제품 수에는 안 들어간다)
  const opened=object=>{const parts=stateParts(object,assets[object.assetId]);return parts.length?add(object.assetId+'#'+object.state,()=>({id:object.assetId+'#'+object.state,n:assets[object.assetId].name,s:[1,1,1],p:parts})):null;};
  const person=(group,owner)=>{
    const {person:who,actor}=group,b=partsBounds(group.body,owner),body=group.body.filter(part=>part.component==='person');
    const record=[r3((b.min[0]+b.max[0])/2),r3(b.min[1]),r3((b.min[2]+b.max[2])/2),r3(b.max[1]-b.min[1]),r3(Math.max(b.max[0]-b.min[0],b.max[2]-b.min[2])),
      body[0].material,body[1].material,body[2].material,body[4].material,who.mode==='seat'?1:0];
    if(who.version!==2)return record;
    // 자세 하나에 몸 하나 — 소매 길이(팔뚝이 옷 색인지 살 색인지)만 갈라 둔다
    const own=assets[who.sourceAssetId].parts.filter(p=>p.actorId===actor.id&&p.component==='person'),sleeve=own.some(p=>p.shape==='cylinder'&&p.size[0]===.037&&p.material===own[0].material);
    const key=who.sourceAssetId.replace(/^people:act-/,'')+(sleeve?'+':'');poses[key]||=skeleton(own,actor);
    const turn=rad(owner.rotation||0),[x,y,z]=who.offset;
    return [...record,key,r3(owner.x+x*Math.cos(turn)-z*Math.sin(turn)),r3((owner.elevation||0)+y),r3(owner.z+x*Math.sin(turn)+z*Math.cos(turn)),r3((owner.rotation||0)+who.rotation),r3(who.scale)];
  };
  return {assets:table,recipes,poses,scene(scene,meta){
    const roomIndex=new Map(scene.rooms.map((room,i)=>[room.id,i]));
    const rooms=scene.rooms.map(room=>{const interior=interiorOf(room,pavedGround(room)),style=STYLES[room.style]||STYLES[scene.style]||STYLES.warm;
      return [room.id,room.name,room.kind,room.x,room.z,room.width,room.depth,room.outdoor?pavedGround(room)?2:1:0,room.purpose||'',interior.wall?pull(interior.wall[1],style.wall):'',pull(interior.floor[1],style.floor),interior.dado?pull(interior.dado[1],style.wall):'',interior.dado?interior.dado[2]:0];});
    const objs=[],ppl=[];
    for(const object of scene.objects){
      const at=[r3(object.x),r3(object.z),r3(object.elevation||0),r3(object.rotation||0),roomIndex.get(object.roomId)??-1,object.mount==='ceiling'?1:0,...(object.tilt||object.roll?[r3(object.tilt||0),r3(object.roll||0)]:[])];
      objs.push([reference(object.assetId),...at]);
      const open=opened(object);if(open!==null)objs.push([open,...at]);
      for(const group of peopleRenderGroups(object,scene,assets))ppl.push(person(group,object));
    }
    return {...meta,style:scene.style,w:scene.width,d:scene.depth,rooms,objs,ppl};
  }};
}

export function bakeSceneFloor(scene,library,{id,name}={}){
  if(typeof id!=='string'||!id)throw new Error('층 기록 id가 필요합니다.');
  const baker=floorBaker(library),tpl=baker.scene(scene,{id,ind:scene.industry,name:name||scene.title,lay:'my'});
  return {assets:baker.assets,recipes:baker.recipes,poses:baker.poses,tpl};
}
