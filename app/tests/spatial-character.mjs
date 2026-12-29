import fs from 'node:fs';
import assert from 'node:assert/strict';
import {FURNITURE_MODELS,RESIZED_MODELS} from '../web/src/domain/spatial/models/index.js';
import {createScene,validateScene,inspectNaturalLayout,addAsset,moveObject,planAnchors} from '../web/src/domain/spatial/scene.js';
import {embedSpatial,addNativePlan} from '../web/src/domain/spatial/slide-binding.js';
import {studioDocumentFromTemplate,createSceneFromForm} from '../web/src/domain/spatial/studio-form.js';
import {detailSupportError} from '../web/src/domain/spatial/detail-placement.js';
import {spatialAssetMatches,spatialObjectThumbnail} from '../web/src/domain/spatial/catalog.js';
import {planSvg} from '../web/src/domain/spatial/plan-svg.js';
import {SPACE_ASSETS} from '../web/src/domain/spatial/space-objects.js';
import {TEMPLATE_ROOM} from '../web/src/domain/spatial/template-composition.js';
import {PACK_PLANS} from '../web/src/domain/spatial/plans/packs.js';
const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url))),assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
const before=JSON.parse(fs.readFileSync(new URL('../data/spatial/versions/3d1fa809.json',import.meta.url)));
let rooms=0;const coverage=[];
function checkCharacter(scene){
 for(const room of scene.rooms){
  const ids=scene.objects.filter(o=>o.roomId===room.id).map(o=>o.assetId),has=id=>ids.includes('furniture:'+id);
  // 공간마다 그 공간의 물건이 있다 — 옷을 다루는 곳에는 옷 · 라커, 주방에는 음식, 냉장 보관에는 식재료, 운동하는 곳에는 기구
  const any=(...list)=>list.some(has);
  // 2026-12-28 에 더한 공간은 제 설계를 따른다(음식도 운동 기구도 제 것이다) — 그 공간임을 말해 주는 물건은 spatial-space-characters.mjs 가 본다
  if(PACK_PLANS[room.character]){assert(scene.objects.some(o=>o.roomId===room.id&&o.people?.length),room.name+' retains occupants');continue;}
  if(room.spaceProfile==='garment')assert(any('coat-rack-loaded','rail-coats','rail-clothes-loaded','wardrobe-clothes','locker-changing','stand-coat'),room.name+' clothes or lockers');
  if(room.spaceProfile==='laundry')assert(any('laundry-basket-filled','towels-folded','towel-shelf'),room.name+' laundry');
  if(room.spaceProfile==='kitchen')assert(any('food-prep-board','food-produce-basket','bread-display','dough-board'),room.name+' actual food and preparation');
  if(room.spaceProfile==='coldstore')assert(any('food-stock-shelf','fresh-case','glass-case-drinks')&&!has('food-plated-meal'),'cold storage holds ingredients, no cooking');
  if(room.kind==='fitness'){
   if(/재활|치료/.test(room.name))assert(has('bars-flat')&&has('rehab-light-weights')&&!any('gym-power-rack','gym-bench-press'),'rehabilitation differs from heavy lifting');
   else assert(['treadmill','spin-bike','gym-dumbbell-rack','gym-bench-press','gym-power-rack','mat-yoga'].filter(has).length>=1,room.name+' training equipment');
  }
  assert(scene.objects.some(o=>o.roomId===room.id&&o.people?.length),room.name+' retains occupants');
 }
}
for(const template of library.templates){
 const scene=createScene({templateId:template.id},library);assert.deepEqual(scene,scenes[template.id],template.id+' deterministic');assert.deepEqual(validateScene(scene,library).errors,[],template.id);assert.deepEqual(inspectNaturalLayout(scene,library).issues,[],template.id+' clearance');checkCharacter(scene);rooms+=scene.rooms.length;
 for(const object of scene.objects.filter(o=>o.autoDressing))assert.equal(detailSupportError(object,scene,assets),null,'dressing is supported at the true surface height');
}
// Best-scenario overviews per industry, then every taxonomy vertical zone map (form → regenerated scene).
for(const template of library.templates.filter(t=>t.vertical&&t.scope==='full')){
 const rebuilt=createSceneFromForm(studioDocumentFromTemplate(template,library).form,library);
 assert.deepEqual(validateScene(rebuilt,library).errors,[],template.id);assert.deepEqual(inspectNaturalLayout(rebuilt,library).issues,[],template.id);checkCharacter(rebuilt);
}
for(const industry of library.industries.filter(i=>library.templates.some(t=>t.id===i.code.toLowerCase()+'-full-compact'))){
 const template=library.templates.find(t=>t.id===industry.code.toLowerCase()+'-full-compact'),scene=scenes[template.id],document=studioDocumentFromTemplate(template,library),rebuilt=createSceneFromForm(document.form,library);
 assert.deepEqual(validateScene(rebuilt,library).errors,[]);assert.deepEqual(inspectNaturalLayout(rebuilt,library).issues,[]);checkCharacter(rebuilt);
 coverage.push({industry:industry.code,rooms:scene.rooms.map(r=>({id:r.id,name:r.name,size:[r.width,r.depth],objects:scene.objects.filter(o=>o.roomId===r.id&&(o.autoDressing||o.assetId.startsWith('furniture:'))).map(o=>({id:o.assetId,name:assets[o.assetId].name,supportId:o.supportId}))}))});
}
// 가구는 실물처럼 다시 지었다(2026-12-24, models/*.js). 크기를 적어 둔 가구의 치수는 그대로이고, 부품에서 크기를 재는 가구는 2cm 안에서만 달라진다. 사람과 다시 짓지 않은 가구는 형상까지 그대로다
const remodelled=id=>!!FURNITURE_MODELS[id.slice(10)],near=(a,b)=>a.every((n,i)=>Math.abs(n-b[i])<=.0205);
for(const asset of before.assets.filter(a=>assets[a.id]&&!a.productId&&!RESIZED_MODELS.has(a.id.slice(10)))){if(remodelled(asset.id)){assert(near(assets[asset.id].size,asset.size),asset.id+' keeps its physical size within 2 cm: '+assets[asset.id].size+' was '+asset.size);continue;}
 assert.deepEqual(assets[asset.id].size,asset.size,asset.id+' prior physical dimensions');assert.deepEqual(assets[asset.id].parts,asset.parts,asset.id+' prior geometry preserved');}
const blank=createScene({templateId:'cowork-cowork-work-compact',width:20,depth:20},library);blank.objects=[];
for(const definition of SPACE_ASSETS){
 const asset=assets[definition.id];assert(asset&&!asset.productId&&!asset.powered&&asset.dimensionSource==='designed');assert(asset.parts.every(p=>p.material!=='screen'));
 let scene=blank;if(asset.placement?.mode==='surface')scene=addAsset(blank,'furniture:counter',blank.rooms[0].id,library);
 const placed=addAsset(scene,asset.id,blank.rooms[0].id,library);assert.deepEqual(validateScene(placed,library).errors,[]);assert(!planSvg(placed,library).includes('NaN'));
 assert(fs.existsSync(new URL('../web/public'+spatialObjectThumbnail(asset),import.meta.url)),asset.name+' real object thumbnail');
}
assert(assets['furniture:wardrobe-clothes'].parts.some(p=>p.objectType==='clothing'),'garments are geometry');
assert(assets['furniture:gym-power-rack'].parts.some(p=>p.objectType==='barbell'),'barbell is geometry');
assert(assets['furniture:gym-dumbbell-rack'].parts.filter(p=>p.objectType==='dumbbell').length>=24,'multiple actual dumbbells');
assert(assets['furniture:food-stew-pot'].parts.some(p=>p.objectType==='food'),'food is geometry');
for(const [id,query]of [['wardrobe-clothes','옷장'],['gym-power-rack','렉'],['food-stew-pot','요리']])assert(spatialAssetMatches(assets['furniture:'+id],query),query+' search');
// 받침 위의 받침 — 아일랜드 위 인덕션, 인덕션 위 냄비는 아일랜드를 돌려도 함께 움직인다
const kitchen=addAsset(addAsset(addAsset(blank,'furniture:island',blank.rooms[0].id,library),'product:bi_induction',blank.rooms[0].id,library),'furniture:food-stew-pot',blank.rooms[0].id,library),island=kitchen.objects.find(o=>o.assetId==='furniture:island'),induction=kitchen.objects.find(o=>o.assetId==='product:bi_induction'),pot=kitchen.objects.find(o=>o.assetId==='furniture:food-stew-pot');assert.equal(induction.supportId,island.id);assert([induction.id,island.id].includes(pot.supportId));
const moved=moveObject(kitchen,island.id,{rotation:island.rotation+180},library);assert.deepEqual(validateScene(moved,library).errors,[]);assert.equal(moved.objects.find(o=>o.id===pot.id).supportId,pot.supportId,'food moves with hob and island');assert(Math.abs((moved.objects.find(o=>o.id===pot.id).x-island.x)+(pot.x-island.x))<.003);
// Independent physical dimensions catch the former double scaling of metre
// recipes, skipped rotated cylinders and filled rectangles over open racks.
for(const [id,predicate,width,depth]of [
 ['wardrobe-clothes',p=>p.shape==='box'&&p.size[0]===1.6&&p.size[1]===.12,1.6,.65],
 ['gym-power-rack',p=>p.objectType==='barbell'&&p.shape==='tube'&&p.size[0]>1.5,1.58,.025], // 바벨 봉은 굽은 관(tube) — 평면에는 길이 × 굵기로 그려진다
]){
 const scene=addAsset(blank,'furniture:'+id,blank.rooms[0].id,library),object=scene.objects[0],asset=assets[object.assetId],binding=embedSpatial(scene,library),calls=[];
 assert.equal(binding.nativePlanVersion,2);
 const slide={addShape:(type,options)=>calls.push({type,options}),addText:()=>{}},types={rect:'rect',ellipse:'ellipse',custGeom:'custGeom'};
 addNativePlan(slide,binding,{x:0,y:0,w:1280,h:820},types);
 const index=[...asset.parts].sort((a,b)=>a.position[1]-b.position[1]).findIndex(predicate),glyph=calls.find(c=>c.options.objectName===object.id+':part-'+index),scale=planAnchors(scene).scale/96;
 assert(glyph&&glyph.type==='custGeom','all actual part shapes are exported');assert(Math.abs(glyph.options.w-Math.max(.005,width*scale))<1e-6,'PPT part width is the physical metre width');assert(Math.abs(glyph.options.h-Math.max(.005,depth*scale))<1e-6,'PPT part depth is the physical metre depth');
 assert(!calls.some(c=>c.options.objectName===object.id),'open rack has no opaque AABB fill');
 const legacy={...binding};delete legacy.nativePlanVersion;calls.length=0;addNativePlan(slide,legacy,{x:0,y:0,w:1280,h:820},types);assert(calls.some(c=>c.options.objectName===object.id),'saved legacy bindings retain their projection');
}
const out=new URL('./output/spatial-character/',import.meta.url);fs.mkdirSync(out,{recursive:true});fs.writeFileSync(new URL('coverage.json',out),JSON.stringify({ok:true,sourceHash:library.sourceHash,templates:library.templates.length,rooms,newAssets:SPACE_ASSETS.length,standardRoom:[TEMPLATE_ROOM.width,TEMPLATE_ROOM.depth],coverage},null,2));
console.log(`PASS ${library.templates.length} furnished templates / ${rooms} occupied rooms; ${SPACE_ASSETS.length} real prop recipes, clothes, food, gym and rehab, true surfaces, regeneration and nested moves`);
