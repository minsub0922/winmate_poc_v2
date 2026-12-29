#!/usr/bin/env node
// Bake the building bird's-eye floors (app/web/src/building/bake.b64) from the spatial library.
// One floor = one spatial scene placed by the same composer (createScene) and reduced by the same rule
// the app uses for a person's own spaces (domain/building/floor-bake.js). Best-scenario floors keep their
// published room lists; every taxonomy vertical adds the floors of its building
// (app/data/spatial/vertical-layouts.json → building.floors), so all of its spaces appear.
// Rooms come in one size: floors that only differed in size are baked once (building/data.js floorId).
// Output: {v:4, src, styles, ind, recipes, poses, assets, tpl} → gzip → base64 (format: building/data.js).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {createScene} from '../web/src/domain/spatial/scene.js';
import {STYLES} from '../web/src/domain/spatial/geometry.js';
import {TEMPLATE_VARIANT as SIZE,templateDimensions} from '../web/src/domain/spatial/template-composition.js';
import {floorBaker} from '../web/src/domain/building/floor-bake.js';
import {floorId} from '../web/src/building/data.js';
import {verticalTitle} from '../web/src/domain/spatial/template-catalog.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const args=process.argv.slice(2),flag=name=>args.includes(name),option=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:null;};
const libraryPath=option('--library')||path.join(root,'app/data/spatial/library.json');
const bakePath=path.join(root,'app/web/src/building/bake.b64');
const library=JSON.parse(fs.readFileSync(libraryPath,'utf8'));
const layouts=JSON.parse(fs.readFileSync(path.join(root,'app/data/spatial/vertical-layouts.json'),'utf8'));
const decode=text=>JSON.parse(zlib.gunzipSync(Buffer.from(text.trim(),'base64')).toString('utf8'));
// The published bake lists the best-scenario compositions (industry floors, coworking and mixed MX floors).
const previous=decode(fs.readFileSync(option('--compositions')||bakePath,'utf8'));
const templates=new Map(library.templates.map(t=>[t.id,t]));
const compositions=[...new Map(previous.tpl.filter(t=>t.lay!=='vt').map(t=>[floorId(t.id),{...t,id:floorId(t.id),v:SIZE}])).values()];

function singleSpec(key){
  const id=templates.has(`${key}-${SIZE}`)?`${key}-${SIZE}`:`cowork-${key}-${SIZE}`;
  const template=templates.get(id);if(!template)throw new Error('Missing single-space template for '+key);
  return structuredClone(template.rooms[0]);
}
// Rebuild one published best-scenario floor from its stored room list and layout kind.
function scenarioScene(entry){
  const family=entry.id.startsWith('cowork-')?'cowork':entry.ind.toLowerCase(),base=templates.get(`${family}-full-${SIZE}`);
  const keys=entry.rooms.map(r=>r[0]);
  if(entry.lay==='full')return createScene({templateId:base.id,storey:true},library);
  if(['five','f4','b4','m4','bar'].includes(entry.lay))return createScene({templateId:base.id,roomKeys:keys,storey:true},library);
  // Seventh-space and mixed floors: the full template with its rooms replaced by single-space rooms.
  const familyOf=key=>key.startsWith('cowork-')?'cowork':key.split('-')[0];
  const overview=key=>templates.get(`${familyOf(key)}-full-${SIZE}`)?.rooms.find(r=>r.key===key);
  const rooms=keys.map(key=>structuredClone(overview(key))||singleSpec(key));
  const host=entry.lay==='mx'?templates.get(`${familyOf(keys[0])}-full-${SIZE}`):base;
  // A mixed (MX) floor is composed in the industry of its first room; its facade stays MX.
  const custom={...structuredClone(host),id:'bake-'+entry.id,industry:host.industry,style:entry.style,rooms,...templateDimensions(rooms.length)};
  return createScene({templateId:custom.id,storey:true},{...library,templates:[...library.templates,custom]});
}
// A vertical building floor: the vertical's single-space rooms (repeats get their own keys).
function verticalScene(vertical,floor){
  const seen=new Map(),rooms=floor.rooms.map(spaceId=>{
    const room=structuredClone(templates.get(`v-${spaceId}-${SIZE}`).rooms[0]),n=(seen.get(spaceId)||0)+1;seen.set(spaceId,n);
    if(n>1)room.key=`${spaceId}-${n}`;return room;
  });
  const host=templates.get(`v-${vertical.id}-${vertical.zones[0].key}-${SIZE}`);
  const custom={...structuredClone(host),id:`bake-${vertical.id}-${floor.key}`,name:`${layoutOf(vertical.id).label} · ${floor.name}`,scope:'full',rooms,...templateDimensions(rooms.length)};
  return createScene({templateId:custom.id,storey:true},{...library,templates:[...library.templates,custom]});
}
const layoutOf=id=>layouts.verticals.find(v=>v.id===id);

const baker=floorBaker(library);

const floors=[],mismatches=[];
for(const entry of compositions){
  const {objs,ppl,rooms,w,d,...meta}=entry;
  const baked=baker.scene(scenarioScene(entry),meta);
  if(flag('--check')){
    const before=JSON.stringify(entry.objs.map(o=>[previous.assets[o[0]].id,...o.slice(1)])),after=JSON.stringify(baked.objs.map(o=>[baker.assets[o[0]].id,...o.slice(1)]));
    const diff=[before!==after&&'objs',JSON.stringify(entry.ppl)!==JSON.stringify(baked.ppl)&&'ppl',JSON.stringify(entry.rooms)!==JSON.stringify(baked.rooms)&&'rooms',(entry.w!==baked.w||entry.d!==baked.d)&&'size'].filter(Boolean);
    if(diff.length)mismatches.push(entry.id+':'+diff.join('+'));
    if(diff.length&&flag('--verbose')&&mismatches.length===1){const a=JSON.parse(before),b=JSON.parse(after);const i=a.findIndex((x,k)=>JSON.stringify(x)!==JSON.stringify(b[k]));console.log(entry.id,'obj',i,JSON.stringify(a[i]),JSON.stringify(b[i]));const j=entry.ppl.findIndex((x,k)=>JSON.stringify(x)!==JSON.stringify(baked.ppl[k]));console.log('ppl',j,JSON.stringify(entry.ppl[j]),JSON.stringify(baked.ppl[j]));}
  }
  floors.push(baked);
}
const verticalFloors=[];
// 2026-12-28 에 더한 버티컬 · 공간(space-additions.json)은 건물 층 구성이 없다 — 공간 템플릿과 구역 지도로만 쓴다
const built=(library.verticals||[]).filter(vertical=>layoutOf(vertical.id)?.building);
if(!flag('--scenario-only'))for(const vertical of built){
  const layout=layoutOf(vertical.id);
  for(const floor of layout.building.floors){
    verticalFloors.push(baker.scene(verticalScene(vertical,floor),{id:`vt-${vertical.id}-${floor.key}`,ind:vertical.group,name:floor.name,lay:'vt',v:SIZE,vt:vertical.id,vl:layout.label,...(layout.sign?{sign:layout.sign}:{})}));
  }
}
if(flag('--check')){console.log(JSON.stringify({checked:compositions.length,mismatches}));if(mismatches.length&&!flag('--write'))process.exit(1);}

const groups=Object.entries(layouts.groups).map(([code,g])=>({code,name:g.name}));
const ind=[...library.industries.filter(i=>!groups.some(g=>g.code===i.code)),...groups,{code:'MX',name:'복합 · 근린생활'}];
const styles=Object.fromEntries(Object.entries(STYLES).map(([k,s])=>[k,{name:s.name,floor:s.floor,wood:s.wood,fabric:s.fabric,cushion:s.cushion,wall:s.wall,accent:s.accent}]));
const {assets,recipes,poses}=baker;
const data={v:4,src:`winmate-spatial-1 · library ${library.sourceHash} · geometry v${library.geometryVersion}`,styles,ind,recipes,poses,assets,tpl:[...floors,...verticalFloors]};
const json=JSON.stringify(data),packed=zlib.gzipSync(Buffer.from(json),{level:9}).toString('base64');
// Building templates per vertical: its floors stacked from the ground up with the vertical's facade.
const presets=built.map(vertical=>{
  const layout=layoutOf(vertical.id),fv=layout.building.fv;
  return {id:'vt-'+vertical.id,ind:vertical.group,fv,title:verticalTitle({label:layout.label,sizeSegment:vertical.sizeSegment}),vertical:vertical.id,floors:layout.building.stack.map(key=>({tpl:`vt-${vertical.id}-${key}`,fv}))};
});
const presetSource=['// 생성 파일 — app/scripts/build_building_bake.mjs가 app/data/spatial/vertical-layouts.json으로 만든다. 직접 고치지 않는다.',
  '// 버티컬 건물 템플릿: 업종 → 버티컬(규모) → 공간. 층 = bake의 vt-* 층(그 버티컬 공간 조합), 아래층부터. 모든 공간이 한 번 이상 들어간다.',
  'export const VERTICAL_PRESETS = [',...presets.map(p=>'  '+JSON.stringify(p)+','),'];',''].join('\n');
if(flag('--write')||!flag('--check')){
  fs.writeFileSync(bakePath+'.'+process.pid+'.tmp',packed+'\n');fs.renameSync(bakePath+'.'+process.pid+'.tmp',bakePath);
  fs.writeFileSync(path.join(root,'app/web/src/building/presets-verticals.js'),presetSource);
}
console.log(JSON.stringify({presets:presets.length,floors:data.tpl.length,scenario:floors.length,vertical:verticalFloors.length,assets:assets.length,poses:Object.keys(poses).length,recipes:Object.keys(recipes).length,jsonBytes:json.length,base64Bytes:packed.length,src:data.src}));
