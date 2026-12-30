#!/usr/bin/env node
// Rebuild the complete spatial library from local catalog data. Byte-stable output.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECIPES, FURNITURE, GEOMETRY_VERSION } from '../web/src/domain/spatial/geometry.js';
import { PEOPLE_SCENES,PEOPLE_CATEGORIES } from '../web/src/domain/spatial/people-scenes.js';
import {PEOPLE_LAYOUT_VERSION} from '../web/src/domain/spatial/people-placement-geometry.js';
import {actorAssets} from '../web/src/domain/spatial/people-acts.js';
import {usageAssets,usageScene,PRODUCT_USAGE} from '../web/src/domain/spatial/product-usage.js';
import {objectBounds,canPlace} from '../web/src/domain/spatial/scene.js';
import { prepareSpatialAppearance } from './spatial_appearance.mjs';
import { spatialRecipeTransform } from '../web/src/domain/spatial/part-geometry.js';
import {measureAsset} from '../web/src/domain/spatial/asset-measure.js';
import { createScene, roomKind, inferProducts, fingerprint, sceneHash } from '../web/src/domain/spatial/scene.js';
import {TEMPLATE_COMPOSITION_VERSION,TEMPLATE_ROOM,TEMPLATE_VARIANT,templateDimensions,sixRoomOverview,evenRoomSubset} from '../web/src/domain/spatial/template-composition.js';
import {equipSpace,SPACE_EQUIPMENT_VERSION} from '../web/src/domain/spatial/space-equipment.js';
import { buildSpatialTemplateCatalog } from '../web/src/domain/spatial/template-catalog.js';
import { buildVerticalTemplates } from './spatial_verticals.mjs';
import { PHOTO_META } from '../web/src/domain/templates/photo_layouts.js';
import { STD_META } from '../web/src/domain/templates/std_layouts.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),dir=path.join(root,'app/data/spatial');
// WINMATE_SPATIAL_OUT: write a trial build (library · scenes · examples · version · current marker) to another folder
// and leave the published data untouched. Inputs still come from app/data/spatial.
const out=process.env.WINMATE_SPATIAL_OUT?path.resolve(process.env.WINMATE_SPATIAL_OUT):dir;if(out!==dir)fs.mkdirSync(out,{recursive:true});
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const catalog=JSON.parse(fs.readFileSync(path.join(root,'app/data/catalog.json'),'utf8'));
const products=read('product-objects.json'),sources=read('industry-sources.json'),verticalLayouts=read('vertical-layouts.json'),additions=read('space-additions.json'),metadata=read('space-metadata.json');
const taxonomy=JSON.parse(fs.readFileSync(path.join(root,'app/data/vertical_space_product.json'),'utf8')),verticalSolutions=JSON.parse(fs.readFileSync(path.join(root,'app/data/vertical_space_solution.json'),'utf8'));
const appearance=await prepareSpatialAppearance(products.assets,root);
const actors=actorAssets();
const assets=[...products.assets.map(a=>({...a,frontAxis:[0,0,1]})),...FURNITURE,...PEOPLE_SCENES];
// Trigonometric recipes (rug fringes, people poses) can differ in the last floating-point bit
// between CPU/V8 builds. Values that match the published library within 1e-9 keep the published
// numbers, so frozen geometry, asset fingerprints and thumbnails do not drift across machines.
const previousLibrary=fs.existsSync(path.join(dir,'library.json'))?JSON.parse(fs.readFileSync(path.join(dir,'library.json'),'utf8')):null;
const steady=(fresh,old)=>{
  if(typeof fresh==='number'&&typeof old==='number')return Math.abs(fresh-old)<=1e-9*Math.max(1,Math.abs(old))?old:fresh;
  if(Array.isArray(fresh)&&Array.isArray(old)&&fresh.length===old.length)return fresh.map((v,i)=>steady(v,old[i]));
  if(fresh&&old&&typeof fresh==='object'&&typeof old==='object'&&!Array.isArray(fresh)&&!Array.isArray(old)){const keys=Object.keys(fresh);return keys.length===Object.keys(old).length&&keys.every(k=>k in old)?Object.fromEntries(keys.map(k=>[k,steady(fresh[k],old[k])])):fresh;}
  return fresh;
};
if(previousLibrary){
  for(const [key,parts] of Object.entries(RECIPES))if(previousLibrary.recipes?.[key])RECIPES[key]=steady(parts,previousLibrary.recipes[key]);
  const prior=new Map(previousLibrary.assets.map(a=>[a.id,a]));
  for(const asset of assets){const old=prior.get(asset.id);if(old?.parts&&asset.parts)asset.parts=steady(asset.parts,old.parts);}
}
const transforms=new Map();
for(const asset of assets){
  const key=asset.recipe||asset.kind,parts=RECIPES[key]||asset.parts;
  if(!parts?.length)throw new Error('Missing geometry recipe '+key+' for '+asset.id);
  if(!transforms.has(key))transforms.set(key,spatialRecipeTransform(parts));
  measureAsset(asset,parts,transforms.get(key));
  const thumbnailKey=[GEOMETRY_VERSION,key,asset.size,asset.appearance,asset.geometryTransform,parts];
  if(asset.previewCamera)thumbnailKey.push(asset.previewCamera);
  asset.thumbnail='/assets/spatial-objects/object-'+fingerprint(thumbnailKey)+'.webp';
}
const templates=[];
const styleFor=code=>['MD'].includes(code)?'clinical':['MF','AD','PB'].includes(code)?'industrial':['HT','FN','RT','VN'].includes(code)?'premium':code==='OF'?'modern':'warm';
const industries=catalog.industries.map(i=>({code:i.code,name:i.name}));
for(const ind of industries){
  const source=sources.find(s=>s.code===ind.code);
  if(!source)throw new Error('Missing source '+ind.code);
  const rooms=source.rooms.map(r=>equipSpace({...r,kind:roomKind(r.name),productIds:inferProducts(r.productsText,products.assets)},ind.code));
  // Keep every original space traceable within the six-room overview.
  const definitions=[{key:ind.code.toLowerCase()+'-full',name:ind.name+' · 전체 맵',scope:'full',rooms:sixRoomOverview(rooms,ind.code)},
    ...rooms.map(r=>({key:r.key,name:r.name,scope:'single',rooms:[r]}))];
  for(const def of definitions)for(const variant of [TEMPLATE_VARIANT]){
    templates.push({id:`${def.key}-${variant}`,name:def.name,industry:ind.code,scope:def.scope,variant,rooms:def.rooms,
      ...templateDimensions(def.rooms.length),compositionVersion:TEMPLATE_COMPOSITION_VERSION,roomReference:TEMPLATE_ROOM,style:styleFor(ind.code),source:{layoutId:source.source,type:'reference-reconstruction',note:'원본 장표의 공간·제품 구성 기반 · 사진의 실측 좌표는 제공되지 않음'}});
  }
}
const officeRooms=[
  {key:'cowork-lobby',name:'입구 / 로비',kind:'reception',productIds:['thewall','qm55c','kiosk'],purpose:'방문 안내 · 체크인'},
  {key:'cowork-work',name:'업무 공간',kind:'office',productIds:['smartmonitor','book','ac360'],purpose:'개인 업무 · 집중'},
  {key:'cowork-meet',name:'미팅룸',kind:'meeting',productIds:['flip','wf1way','tabs11'],purpose:'협업 · 화상 회의'},
  {key:'cowork-cafe',name:'라운지 / 카페',kind:'lounge',productIds:['purifier','airdresser','qm55c'],purpose:'휴식 · 입주사 교류'},
  {key:'cowork-project',name:'프로젝트 룸',kind:'meeting',capacity:4,productIds:['flip','book','wf1way'],purpose:'프로젝트 협업 · 팀 작업'},
  {key:'cowork-admin',name:'관리자 공간',kind:'office',productIds:['smartmonitor','tabs11','dvms2'],purpose:'기기·지점 운영 관리'},
].map(r=>equipSpace(r,'OF'));
for(const variant of [TEMPLATE_VARIANT])for(const rooms of [officeRooms,...officeRooms.map(r=>[r])])templates.push({
  id:`cowork-${rooms.length>1?'full':rooms[0].key}-${variant}`,name:rooms.length>1?'공유오피스 · 공간별 맞춤 제안':rooms[0].name,industry:'OF',scope:rooms.length>1?'full':'single',variant,rooms,
  ...templateDimensions(rooms.length),compositionVersion:TEMPLATE_COMPOSITION_VERSION,roomReference:TEMPLATE_ROOM,style:'modern',source:{layoutId:'L_SOL_03',scenarioId:'bs22',type:'reference-reconstruction',note:'공유오피스 Lite 공간 지도와 공간별 제품 장표 기반 · 개념 재구성'},
});

// Rooms people ask for by name that neither the best-scenario maps nor the taxonomy list (임원실 · 대표실 are taxonomy spaces).
const namedRooms=[{key:'of-director',name:'실장실',kind:'office',capacity:1,productIds:['smartmonitor','wf1way'],purpose:'부서 · 실 책임자 집무 · 보고'}].map(r=>equipSpace(r,'OF'));
for(const room of namedRooms)for(const variant of [TEMPLATE_VARIANT])templates.push({id:`${room.key}-${variant}`,name:room.name,industry:'OF',scope:'single',variant,rooms:[room],
  ...templateDimensions(1),compositionVersion:TEMPLATE_COMPOSITION_VERSION,roomReference:TEMPLATE_ROOM,style:'modern',source:{type:'named-space',note:'이름으로 찾는 공간 · 개념 구성'}});

// Every existing spatial/product layout has a traceable scene, never an anonymous image.
const metas=[...catalog.layouts,...PHOTO_META,...STD_META];
const cases=[];
const inferIndustry=meta=>{
  if(meta.ind)return meta.ind;
  const text=[meta.sample,meta.name,meta.hl].join(' ');
  const rules=[['ED',/대학교|중학교|캠퍼스/],['MD',/요양|병원/],['MF',/물류|콜드체인/],['FN',/은행|보험/],['HT',/호텔|리조트|비즈니스/],['VN',/시네마|컨벤션|영화관/],['AD',/미디어/],['PB',/구청|지자체/],['RS',/건설|리빙/],['ID',/키친/],['TP',/테마파크/],['RT',/리테일|백화점|패션|마트|복합몰|라이프/],['OF',/빌딩|사옥/]];
  return rules.find(([,re])=>re.test(text))?.[0]||'FB';
};
for(const meta of metas.filter(m=>['scenario','products','dss','specs'].includes(m.p)&&!/^L_SPATIAL_/.test(m.f))){
  const industry=inferIndustry(meta);
  const pool=templates.filter(t=>t.industry===industry&&t.scope==='single'&&!t.id.startsWith('case-'));
  if(!pool.length)continue;
  const text=[meta.name,meta.hl,...(meta.ih||[])].join(' ');
  const score=t=>t.rooms[0].name.split(/[ ·/]+/).filter(w=>w.length>1&&text.includes(w)).reduce((n,w)=>n+w.length,0);
  const chosen=[...pool].sort((a,b)=>score(b)-score(a))[0];
  const count=[['두 공간',2],['세 공간',3],['네 공간',4],['여섯 공간',6],['공간 3개',3]].find(([text])=>meta.name.includes(text))?.[1];
  const full=!!count||/공간 맵|공간 지도|전체 구성|전 층|일곱 공간|여섯 공간|층별|여러 공간|한 세대|세대 패키지/.test(meta.name);
  const base=full?templates.find(t=>t.industry===industry&&t.scope==='full'):chosen;
  const exact=/^L_SOL_/.test(meta.f)?officeRooms.find(r=>text.includes(r.name)||r.name.split(' / ').some(w=>w.length>2&&text.includes(w))):null;
  const rooms=exact?[structuredClone(exact)]:evenRoomSubset(base.rooms,count||base.rooms.length);
  const template={...base,id:'case-'+meta.f,name:meta.name,scope:rooms.length>1?'full':'single',variant:TEMPLATE_VARIANT,rooms,
    ...templateDimensions(rooms.length),source:{layoutId:meta.f,type:'reference-reconstruction',industryInferred:!meta.ind,note:'기존 공간·제품 장표의 명칭·제품 ID 기반 재구성 · 원본 사진과 동일한 실측 배치는 아님'}};
  templates.push(template);cases.push({id:template.id,layoutId:meta.f,name:meta.name,industry,scope:template.scope,productIds:rooms.flatMap(r=>r.productIds),sourceProductIds:meta.prods||[],omittedSourceProducts:(meta.prods||[]).filter(id=>!rooms.some(r=>r.productIds.includes(id))).map(productId=>({productId,reason:'공간 용도별 필수 기기 구성으로 재선정 · 원본 장표의 제품 참조는 보존'})),roomKeys:rooms.map(r=>r.key)});
}
const library={version:1,templateDefaults:{scope:'full',roomCount:6,variant:TEMPLATE_VARIANT,compositionVersion:TEMPLATE_COMPOSITION_VERSION},geometryVersion:GEOMETRY_VERSION,peopleLayoutVersion:PEOPLE_LAYOUT_VERSION,equipmentPolicyVersion:SPACE_EQUIPMENT_VERSION,license:'CC0-1.0',referenceImageLicense:'Manufacturer product imagery; original rights retained',renderer:'Three.js (MIT) · SVG',industries,recipes:RECIPES,assets,templates,cases};
// Taxonomy verticals (업종 → 버티컬 → 공간 → 제품군) follow the best-scenario and case templates,
// so the existing template IDs, case choices and default overview order stay unchanged.
assets.push(...actors);
const vertical=buildVerticalTemplates({taxonomy,solutions:verticalSolutions,layouts:verticalLayouts,additions,metadata,library,styleFor});
industries.push(...vertical.industries);templates.push(...vertical.templates);
library.verticals=vertical.verticals;library.productCategories=vertical.productCategories;
// 다른 이름과 설명 — 공간 설명 자료(space-metadata.json). 시작 팝업의 자동완성은 별칭을, 공간 템플릿 검색(room-template-search.js)은 별칭과 설명을 함께 읽는다
//   (응급의료센터 · ICU 로 쳐도, 「투석 받는 동안 볼 화면」이라고 써도 인공신장실을 찾는다). 화면에는 보이지 않는다
for(const template of templates){const room=template.rooms[0],meta=template.scope==='single'&&!template.id.startsWith('case-')&&metadata.spaces[room.spaceId||room.key];if(meta?.aliases)template.alsoKnownAs=meta.aliases;if(meta)template.described=[meta.purpose,...['activities','needs','features','keywords','users'].flatMap(k=>meta[k]||[]),meta.en].filter(Boolean).join(' · ');}
const scenes={},errors=[];
for(const template of templates){
  try{scenes[template.id]=createScene({templateId:template.id},library);}
  catch(error){errors.push({id:template.id,error:error.message});}
}
if(errors.length){console.error(JSON.stringify(errors.slice(0,25),null,2));throw new Error(`${errors.length} spatial scenes failed validation`);}
// 제품 사용 연출(product-usage.js) — 놓는 순간 진짜 제품 · 가구 · 사람으로 풀리므로 모양은 갖지 않는다. 카드에 쓸 크기와 그림 이름만 적는다.
const usages=usageAssets(assets,templates),assetById=Object.fromEntries(assets.map(a=>[a.id,a]));
for(const asset of usages){
  const scene=usageScene(asset,library,{canPlace});if(!scene)throw new Error('사용 연출을 배치하지 못했습니다: '+asset.id);
  const boxes=scene.objects.map(o=>objectBounds(o,assetById)),span=(lo,size)=>Math.max(...boxes.map(b=>b[lo]+b[size]))-Math.min(...boxes.map(b=>b[lo]));
  asset.size=[span('x','w'),span('y','h'),span('z','d')].map(n=>Math.round(n*1000)/1000);
  asset.thumbnail='/assets/spatial-objects/object-'+fingerprint([GEOMETRY_VERSION,scene.camera,scene.objects.map(({id,roomId,zone,...o})=>o),scene.objects.map(o=>assetById[o.assetId].thumbnail||'')])+'.webp';
}
if(usages.length!==PRODUCT_USAGE.length)throw new Error('제품이 없는 사용 연출이 있습니다.');
// 사람 연출 목록의 맨 앞에 둔다 — 제품을 쓰는 모습을 먼저 고르게
assets.splice(assets.findIndex(a=>a.assetGroup==='people'&&!a.actorLibrary),0,...usages);
library.templateCatalog=buildSpatialTemplateCatalog(library,scenes);
library.counts={industries:industries.length,products:products.assets.filter(a=>!a.formOf).length,furniture:FURNITURE.filter(a=>a.catalogVisible!==false).length,furnitureCategories:[...new Set(FURNITURE.filter(a=>a.catalogVisible!==false).map(a=>a.category))],templates:templates.length,cases:cases.length,
  distinctTemplates:library.templateCatalog.length,
  people:PEOPLE_SCENES.length+usages.length,peopleCategories:[...PEOPLE_CATEGORIES,...new Set(usages.map(a=>a.category))],usages:usages.length,
  single:templates.filter(t=>t.scope==='single').length,full:templates.filter(t=>t.scope==='full').length,
  verticals:vertical.verticals.length,verticalSpaces:vertical.verticals.reduce((n,v)=>n+v.spaces.length,0),verticalTemplates:vertical.templates.length,
  measured:products.assets.filter(a=>!a.formOf&&a.dimensionSource==='catalog-spec').length,logical:products.assets.filter(a=>!a.physical).length};
library.sourceHash=fingerprint([products.catalogSha256,sources,verticalLayouts,library.verticals,metas.map(m=>[m.f,m.prods,m.name]),RECIPES,assets,templates,library.templateCatalog,
  fs.readFileSync(path.join(root,'app/web/src/domain/spatial/scene.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/space-dressing.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/slide-binding.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/space-equipment.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/natural-layout.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/furniture-catalog.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/detail-objects.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/detail-placement.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/template-composition.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/people-layout.js'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/people-placement-geometry.js'),'utf8'),fs.readFileSync(path.join(root,'app/scripts/spatial_verticals.mjs'),'utf8'),fs.readFileSync(path.join(root,'app/web/src/domain/spatial/space-characters.js'),'utf8'),
  // 구성 6 의 배치 · 사람 연출
  ...['space-compose.js','space-plans.js','space-names.js','people-staging.js','people-poses.js','product-families.js','product-usage.js','object-state.js','tile-forms.js',...fs.readdirSync(path.join(root,'app/web/src/domain/spatial/plans')).filter(f=>f.endsWith('.js')).sort().map(f=>'plans/'+f)].map(f=>fs.readFileSync(path.join(root,'app/web/src/domain/spatial',f),'utf8'))]);
// 자산에 그대로 들어 있는 부품 목록은 레시피 표에 또 적지 않는다(읽는 쪽은 recipes[…]||asset.parts)
const recipeUsers=new Map();for(const a of assets){const key=a.recipe||a.kind;if(!recipeUsers.has(key))recipeUsers.set(key,[]);recipeUsers.get(key).push(a);}
library.recipes=Object.fromEntries(Object.entries(RECIPES).filter(([key,parts])=>{const users=recipeUsers.get(key),own=JSON.stringify(parts);return !users||!users.every(a=>a.parts&&JSON.stringify(a.parts)===own);}));
for(const scene of Object.values(scenes)){scene.assetRevision=library.sourceHash;scene.contentHash=sceneHash(scene);}
fs.writeFileSync(path.join(out,'library.json'),JSON.stringify(library)+'\n');
const versionDirectory=path.join(out,'versions');fs.mkdirSync(versionDirectory,{recursive:true});
const versionPath=path.join(versionDirectory,library.sourceHash+'.json');
const frozen=JSON.stringify(library)+'\n';
if(fs.existsSync(versionPath)&&fs.readFileSync(versionPath,'utf8')!==frozen)throw new Error('Immutable spatial asset revision collision');
if(!fs.existsSync(versionPath))fs.writeFileSync(versionPath,frozen);
fs.writeFileSync(path.join(out,'scenes.json'),JSON.stringify(scenes)+'\n');
const exampleIds=['cowork-full-compact','fb-full-compact','ht-hero-compact','rt-full-compact','ed-hero-compact','md-full-compact','fn-hero-compact','rs-full-compact','mf-full-compact','cowork-cowork-meet-compact'];
const examples=exampleIds.map((templateId,i)=>({id:`spatial-example-${i+1}`,title:['공유오피스 · 공간별 맞춤 제안','카페 · 고객 동선과 제품 배치','호텔 객실 · 프리미엄 스테이','리테일 · 브랜드 플래그십','캠퍼스 · 스마트 강의실','의료 · 요양 케어 환경','금융 · 디지털 창구','주거 · 세대 전체 가전 구성','제조 · 물류 운영 맵','공유오피스 · 협업 미팅룸'][i],view:i%2?'2d':'3d',scene:{...scenes[templateId],title:['공유오피스 · 공간별 맞춤 제안','카페 · 고객 동선과 제품 배치','호텔 객실 · 프리미엄 스테이','리테일 · 브랜드 플래그십','캠퍼스 · 스마트 강의실','의료 · 요양 케어 환경','금융 · 디지털 창구','주거 · 세대 전체 가전 구성','제조 · 물류 운영 맵','공유오피스 · 협업 미팅룸'][i]}}));
for(const e of examples){if(!e.scene.rooms)throw new Error('Missing example '+e.id);e.scene.contentHash=sceneHash(e.scene);}
fs.writeFileSync(path.join(out,'examples.json'),JSON.stringify(examples)+'\n');
const published=out===dir?path.join(root,'app/web/public/assets/spatial-current.json'):path.join(out,'spatial-current.json');
fs.mkdirSync(path.dirname(published),{recursive:true});
// 게시 포인터 — 지금 화면은 sourceHash2(최신 버전)를 읽는다. sourceHash 는 2026-12-24 이전에 열어 둔 화면이 읽는 값이라,
//   그 코드가 그릴 수 있는 마지막 버전(soft · tube · extrude 형상이 없는 버전)에 묶어 둔다. 새 형상을 예전 코드에 주면 「지원하지 않는 공간 부품 형상」으로 멈춘다.
const drawsWithOldCode=revision=>{try{return !/"shape":"(soft|tube|extrude)"/.test(fs.readFileSync(path.join(versionDirectory,revision+'.json'),'utf8'));}catch{return false;}};
let legacy=library.sourceHash;try{const was=JSON.parse(fs.readFileSync(published,'utf8')).sourceHash;if(/^[a-f0-9]{8}$/.test(was||'')&&drawsWithOldCode(was))legacy=was;}catch{}
fs.writeFileSync(published+'.'+process.pid+'.tmp',JSON.stringify({sourceHash:legacy,sourceHash2:library.sourceHash})+'\n');fs.renameSync(published+'.'+process.pid+'.tmp',published);
console.log(JSON.stringify({...library.counts,...appearance,sceneBytes:fs.statSync(path.join(dir,'scenes.json')).size,sourceHash:library.sourceHash}));
