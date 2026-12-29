// 공간 템플릿 개선 (사용자 2026-12-23) — 단차 없는 바닥 · 의미 있는 거리 · 제품군마다 사용 연출 · 손에 든 기기
//   node app/tests/spatial-product-usage.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createScene,validateScene,addAsset,addedObject,moveObject,canPlace,inspectNaturalLayout} from '../web/src/domain/spatial/scene.js';
import {PRODUCT_USAGE,USAGE_SITUATIONS,representative,templatePopularity,usageAssets,usageScene} from '../web/src/domain/spatial/product-usage.js';
import {PRODUCT_FAMILIES,productFamily} from '../web/src/domain/spatial/product-families.js';
import {peopleInScene} from '../web/src/domain/spatial/people-placement-geometry.js';
import {inspectSpacing} from '../web/src/domain/spatial/space-spacing.js';
import {roomShell,WALL,SLAB} from '../web/src/domain/spatial/room-shell.js';
import {pictured,pictureArea,pictureOverlap} from '../web/src/domain/spatial/picture-plane.js';
import {applySpatialEdit,spatialMoveGroup} from '../web/src/domain/spatial/edit.js';
import {heldBy,pickedId} from '../web/src/domain/spatial/object-state.js';
import {copyObject} from '../web/src/domain/spatial/object-ops.js';
import {addStudioSelection} from '../web/src/domain/spatial/studio-selection.js';
import {studioFormFromScene,createSceneFromForm} from '../web/src/domain/spatial/studio-form.js';
import {embedSpatial} from '../web/src/domain/spatial/slide-binding.js';

const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url)));
const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),valid=(s,what)=>assert.deepEqual(validateScene(s,library).errors,[],what);

// 1. 바닥 — 판 한 겹이다(사용자 2026-12-24: 「바닥 한겹만 다시 만들어」). 두께 있는 판 하나가 지도 전체를 받치고, 공간마다 다른 것은 윗면의 바닥재뿐이다.
//    받침판을 겹치지 않고, 문턱 · 앞쪽과 오른쪽의 턱이 없다. 바닥에서 올라오는 껍데기는 벽(뒤 · 왼쪽)뿐이고, 벽 아랫단(징두리 · 걸레받이)은 벽면에 붙은 얇은 판이다
for(const [id,scene]of Object.entries(scenes)){
  const {slabs,floors,walls,trims}=roomShell(scene,assets),on=(x0,x1,z0,z1)=>slabs.some(s=>x0>=s.x-s.w/2-1e-6&&x1<=s.x+s.w/2+1e-6&&z0>=s.z-s.d/2-1e-6&&z1<=s.z+s.d/2+1e-6);
  assert(slabs.length>=1&&slabs.length<=3&&SLAB>=.1&&SLAB<=.2,id+' one layer of slab');
  for(const slab of slabs)assert(slab.h===SLAB&&Math.abs(slab.y+SLAB/2)<1e-9,id+' every piece of the slab is one layer with a visible edge, its top at the floor level');
  for(const [i,a]of slabs.entries())for(const b of slabs.slice(i+1))assert(a.x+a.w/2<=b.x-b.w/2+1e-6||b.x+b.w/2<=a.x-a.w/2+1e-6||a.z+a.d/2<=b.z-b.d/2+1e-6||b.z+b.d/2<=a.z-a.d/2+1e-6,id+' slab pieces meet, they do not overlap');
  for(const room of scene.rooms)assert(on(room.x,room.x+room.width,room.z,room.z+room.depth),id+' '+room.name+' stands on the slab');
  if(scene.rooms.length===1||scene.rooms.length%3===0&&scene.rooms.length>3)assert.equal(slabs.length,1,id+' a full map is one piece');
  assert(floors.every(f=>f.y>=0&&f.y<=.005&&!('h' in f)&&Array.isArray(f.surface)),id+' floor finishes lie flush on the slab');
  assert.equal(floors.filter(f=>f.roomId).length,scene.rooms.length);for(const f of floors)assert(on(f.x-f.w/2,f.x+f.w/2,f.z-f.d/2,f.z+f.d/2),id+' floor finishes lie on the slab');
  for(const w of walls){assert(Math.abs(w.y-w.h/2)<1e-9,'walls stand on the floor');assert(w.h>=WALL.inner,id+' nothing low rises from the floor: '+w.h);assert(['back','left'].includes(w.side));
    assert(on(w.x-w.w/2,w.x+w.w/2,w.z-w.d/2,w.z+w.d/2),id+' walls stand on the slab');}
  assert(walls.every(w=>!scene.rooms.find(r=>r.id===w.roomId).outdoor),'outdoor ground has no walls');
  for(const t of trims)assert(Math.min(t.w,t.d)<=.02&&t.y-t.h/2>=-1e-9,id+' a wall trim is a thin panel on the wall face, not a step');
}
// 게시 포인터 — 지금 화면은 최신 버전(sourceHash2)을, 배포 전에 열어 둔 화면은 그 코드가 그릴 수 있는 버전(sourceHash)을 받는다
{
  const pointer=JSON.parse(fs.readFileSync(new URL('../web/public/assets/spatial-current.json',import.meta.url))),version=name=>new URL('../data/spatial/versions/'+name+'.json',import.meta.url);
  assert.equal(pointer.sourceHash2,library.sourceHash,'the page of today reads the newest library');
  assert(fs.existsSync(version(pointer.sourceHash)),'the revision kept for pages opened before the deployment is still served');
  if(pointer.sourceHash!==pointer.sourceHash2)assert(!/"shape":"(soft|tube|extrude)"/.test(fs.readFileSync(version(pointer.sourceHash),'utf8')),'an old page never receives shapes it cannot draw');
  assert(/sourceHash2\|\|current\?\.sourceHash/.test(fs.readFileSync(new URL('../web/src/services/spatial.js',import.meta.url),'utf8')),'the client prefers sourceHash2');
}
// 무대 · 단상도 바닥에 깔린 표시다 — 칸처럼 올라온 단을 만들지 않는다
for(const id of ['stage-floor','stage-floor-wide','zone-floor'])assert(assets['furniture:'+id].size[1]<=.02,id+' is flush with the floor');
for(const [id,scene]of Object.entries(scenes))assert(!scene.objects.some(o=>['furniture:stage','furniture:platform'].includes(o.assetId)),id+' has no raised podium');
// 천장 제품은 천장 선(벽 윗선)에 — 뒷벽(자리가 없으면 왼쪽 벽) 맨 위에 붙어 있고, 벽 위로 솟거나 방 가운데 떠 있지 않다
{
  let hung=0;
  for(const [id,scene]of Object.entries(scenes)){
    const shell=roomShell(scene,assets);
    for(const o of scene.objects.filter(o=>o.mount==='ceiling'&&assets[o.assetId].productId)){
      const room=scene.rooms.find(r=>r.id===o.roomId),a=assets[o.assetId],top=o.elevation+a.size[1],wall=shell.walls.find(w=>w.roomId===room.id&&w.side===(Math.abs((o.rotation||0)-270)<1?'left':'back'));if(!wall||!room.layoutCompositionVersion)continue;hung++;
      assert(top<=wall.h+1e-6&&top>=WALL.height-.03,id+' '+a.name+' hangs at the ceiling line: top '+top+' wall '+wall.h);
      const turned=Math.abs((o.rotation||0)-270)<1;assert(turned?o.x-room.x-a.size[2]/2<.12:o.z-room.z-a.size[2]/2<.12,id+' '+a.name+' hangs at the top of the back or left wall, not in mid-air');
    }
  }
  assert(hung>100,'ceiling products checked: '+hung);
  // 그림에서 화면을 가리지 않는다 — 겹침은 비친 모양 그대로 잰다(picture-plane.js)
  const square=pictured({x0:0,x1:1,y0:0,y1:1,z0:0,z1:0});assert(Math.abs(pictureArea(square)-1)<1e-9&&Math.abs(pictureOverlap(square,pictured({x0:.5,x1:1.5,y0:0,y1:1,z0:0,z1:0}))-.5)<1e-9&&pictureOverlap(square,pictured({x0:2,x1:3,y0:0,y1:1,z0:0,z1:0}))===0,'picture overlap is an area');
  const box=o=>{const [w,h,d]=assets[o.assetId].size,side=Math.abs((o.rotation||0)%180-90)<1;return {x0:o.x-(side?d:w)/2,x1:o.x+(side?d:w)/2,z0:o.z-(side?w:d)/2,z1:o.z+(side?w:d)/2,y0:o.elevation||0,y1:(o.elevation||0)+h};},screens=new Set(['tv','signage','board','videowall','led','ledwall']);
  for(const [id,scene]of Object.entries(scenes))for(const o of scene.objects.filter(o=>o.mount==='ceiling'&&assets[o.assetId].productId&&scene.rooms.find(r=>r.id===o.roomId).layoutCompositionVersion===6))for(const s of scene.objects)if(s.roomId===o.roomId&&s.mount==='wall'&&!s.supportId&&screens.has(productFamily(assets[s.assetId])))
    assert(pictureOverlap(pictured(box(o)),pictured(box(s)))<.05,id+' '+assets[o.assetId].name+' leaves '+assets[s.assetId].name+' uncovered');
}
console.log(`PASS ${Object.keys(scenes).length} maps stand on one slab with a flat top; only back and left walls rise from it`);

// 2. 의미 있는 거리 — 한 묶음(책상과 의자, 세탁기와 쓰는 사람)이 아니면 떨어져 있다
let zones=0;
for(const [id,scene]of Object.entries(scenes)){
  assert.deepEqual(inspectSpacing(scene,library),[],id+' unrelated groups keep their distance');
  zones+=new Set(scene.objects.map(o=>o.roomId+'·'+o.zone)).size;
}
{ // 검사가 정말 보는지 — 화분을 책상 묶음 옆에 붙이면 잡는다
  const scene=structuredClone(scenes['of-1-compact']||scenes['cowork-cowork-work-compact']),desk=scene.objects.find(o=>assets[o.assetId].kind==='desk'),room=scene.rooms.find(r=>r.id===desk.roomId),size=assets['furniture:plant'].size;
  scene.objects=scene.objects.filter(o=>o.id===desk.id);
  scene.objects.push({id:'near',assetId:'furniture:plant',roomId:room.id,x:desk.x+assets[desk.assetId].size[0]/2+size[0]/2+.05,z:desk.z,rotation:0,elevation:0,mount:'floor',zone:'other'});
  assert(inspectSpacing(scene,library).length,'an unrelated plant pressed against a desk is reported');
}
console.log(`PASS ${zones} groups in ${Object.keys(scenes).length} maps keep a readable distance from each other`);

// 3. 제품군마다 사용 연출 — 카탈로그의 모든 실물 제품이 연출이 있는 제품군에 든다. 제품이 바뀌어도 제품군으로 찾는다
const families=[...new Set(library.assets.filter(a=>a.productId&&a.physical&&a.catalogVisible!==false).map(productFamily))];
for(const family of families){assert(PRODUCT_FAMILIES[family],family+' is a known family');assert(PRODUCT_USAGE.some(u=>u.family===family),PRODUCT_FAMILIES[family].name+' has a usage staging');}
for(const [family,...expected]of [['phone','침대','소파','의자','서서'],['tablet','책상','소파','침대','의자','바닥','서서'],['laptop','책상','소파','침대','의자','서서'],['tv','소파','침대','의자','서서'],['earbuds','소파','의자','서서'],['remote','소파','침대','서서'],['signage','서서','의자']]){
  const situations=new Set(PRODUCT_USAGE.filter(u=>u.family===family).map(u=>u.situation));for(const s of expected)assert(situations.has(s)&&USAGE_SITUATIONS.includes(s),family+' · '+s);
}
for(const family of families)assert(PRODUCT_USAGE.filter(u=>u.family===family).length>=3,PRODUCT_FAMILIES[family].name+' has at least three stagings');
assert(families.filter(f=>new Set(PRODUCT_USAGE.filter(u=>u.family===f).map(u=>u.situation)).size>=2).length>=families.length-10,'most families are used in more than one situation');
assert(PRODUCT_USAGE.some(u=>u.family==='phone'&&u.cast.some(c=>c.pose==='lie-phone')),'someone lies on a bed with a phone');
const usages=library.assets.filter(a=>a.usage);assert.equal(usages.length,usageAssets(library.assets,library.templates).length);
const spare=createScene({templateId:'cowork-cowork-work-compact',width:9,depth:8},library);spare.objects=[];const roomId=spare.rooms[0].id;
for(const usage of usages){
  assert.equal(assets['product:'+usage.usage.productId]&&productFamily(assets['product:'+usage.usage.productId]),usage.usage.family);
  const placed=addAsset(spare,usage.id,roomId,library);valid(placed,usage.id);assert.deepEqual(inspectSpacing(placed,library),[],usage.id+' spacing');
  // 진짜 제품 · 가구 · 사람 오브젝트로 풀린다 — 사람은 그 제품군의 제품을 쓴다
  const people=placed.objects.flatMap(o=>(o.people||[]).map(p=>({...p,host:o})));assert(people.length>=1&&people.length===usage.composition.peopleCount,usage.id+' people');
  assert(placed.objects.some(o=>assets[o.assetId].productId&&productFamily(assets[o.assetId])===usage.usage.family),usage.id+' real product');
  const touches=p=>[...(p.uses||[]),p.host.id,p.targetId].map(id=>placed.objects.find(o=>o.id===id)).filter(Boolean).some(o=>assets[o.assetId].productId&&productFamily(assets[o.assetId])===usage.usage.family);
  assert(people.some(touches),usage.id+' someone uses it');assert(addedObject(placed),usage.id+' can be selected after adding');
  const picture=usageScene(usage,library,{canPlace});assert(picture.objects.length>=1);
}
// 같은 제품군이 이미 있는 공간에서는(그 앞에 서서 쓰는 연출이면) 그 제품을 쓰는 사람만 더한다
{
  const tv=addAsset(spare,'product:'+representative('tv',library.assets,templatePopularity(library.templates)).productId,roomId,library),usage=usages.find(a=>a.id==='people:use-tv-stand'),count=s=>s.objects.filter(o=>productFamily(assets[o.assetId])==='tv').length;
  const watched=addAsset(tv,usage.id,roomId,library);assert.equal(count(watched),count(tv),'no second TV');assert(peopleInScene(watched,assets).length>0);valid(watched);
}
// 제품이 바뀌면 같은 제품군의 다른 제품으로 연출한다
{
  const first=representative('phone',library.assets,templatePopularity(library.templates)),rest=library.assets.filter(a=>a.id!==first.id),next=representative('phone',rest,templatePopularity(library.templates));
  assert(next&&next.id!==first.id&&productFamily(next)==='phone');assert(usageAssets(rest,library.templates).filter(a=>a.usage.family==='phone').every(a=>a.usage.productId===next.productId));
}
// 넣고 · 옮기고 · 복제하고 · 지우고 · 입력으로 다시 만들어도 남는다
{
  const usage=usages.find(a=>a.id==='people:use-phone-bed-lie');assert(usage);const placed=addAsset(spare,usage.id,roomId,library),bed=placed.objects.find(o=>assets[o.assetId].kind==='bed');
  assert(bed.people.some(p=>p.act==='lie-phone'));const phone=placed.objects.find(o=>o.mount==='held');assert.equal(phone.supportId,bed.id);assert(phone.tilt||phone.roll);
  const moved=moveObject(placed,bed.id,{z:bed.z+.4},library),after=moved.objects.find(o=>o.id===phone.id);assert(Math.abs(after.x-phone.x)<.002&&Math.abs(after.z-phone.z-.4)<.002,'the phone stays in the hand');valid(moved);
  // 손에 든 제품을 끌면 든 사람이 함께 간다
  const dragged=moveObject(placed,phone.id,{x:phone.x,z:phone.z+.3},library);assert(Math.abs(dragged.objects.find(o=>o.id===bed.id).z-bed.z-.3)<.002);valid(dragged);
  assert(spatialMoveGroup(placed,phone.id).has(bed.id));assert.equal(heldBy(placed,phone.id).id,bed.id);assert.equal(pickedId(placed,phone.id),phone.id,'a real product stays selectable in the hand');
  const roomy=createScene({templateId:'cowork-cowork-work-compact',width:12,depth:9},library);roomy.objects=[];const one=addAsset(roomy,usage.id,roomId,library),host=one.objects.find(o=>assets[o.assetId].kind==='bed'),two=copyObject(one,host.id,roomId,library).scene;
  assert.equal(two.objects.filter(o=>o.mount==='held').length,2);for(const o of two.objects)for(const p of o.people||[])for(const id of p.uses||[])assert.equal(two.objects.find(x=>x.id===id)?.supportId,o.id,'each copy holds its own phone');valid(two);
  const gone=applySpatialEdit(placed,{operations:[{type:'remove',objectId:bed.id}]},library);assert(!gone.objects.some(o=>o.mount==='held'||o.people?.length),'removing the bed removes its person and phone');
  const form=studioFormFromScene(spare);form.rooms[0].width=9;form.rooms[0].depth=8;const chosen=addStudioSelection(form,spare,library,[usage.id],roomId);assert(chosen.form.rooms[0].furniture.some(f=>f.assetId===usage.id));
  const again=createSceneFromForm(chosen.form,library);assert(again.objects.some(o=>o.people?.some(p=>p.act==='lie-phone')),'regeneration keeps the chosen staging');valid(again);
}
// 이름 없는 소지품을 누르면 그 사람이 잡힌다
{
  const scene=scenes['cowork-full-compact'],prop=scene.objects.find(o=>o.carried&&o.mount==='held');assert.equal(pickedId(scene,prop.id),prop.supportId);
  assert(library.assets.filter(a=>a.id.startsWith('furniture:held-')).every(a=>a.catalogVisible===false),'personal props are not in the catalogue');
}
// 장표에 담을 때는 장면에 나오는 사람만 담는다
{
  const scene=scenes['cowork-full-compact'],binding=embedSpatial(scene,library),used=new Set(scene.objects.flatMap(o=>(o.people||[]).map(p=>p.sourceAssetId+'/'+p.actorId)));
  assert.equal(binding.library.assets.filter(a=>a.actorLibrary).flatMap(a=>a.actors.map(x=>a.id+'/'+x.id)).filter(id=>!used.has(id)).length,0);
  assert.equal(peopleInScene(binding.scene,Object.fromEntries(binding.library.assets.map(a=>[a.id,a]))).length,peopleInScene(scene,assets).length);
}
const families2=new Set(usages.map(u=>u.usage.family));
console.log(`PASS ${usages.length} usage stagings over ${families2.size} product families (every physical product of the catalogue) in ${new Set(usages.map(u=>u.usage.situation)).size} situations; added, moved, dragged by the hand, copied, removed and regenerated`);

// 4. 손으로 더하기 — 이미 있는 것은 치우지 않고, 자리가 있으면 다른 묶음과 거리를 둔다
{
  const scene=createScene({templateId:'of-full-compact'},library);let near=0,tried=0;
  for(const id of ['furniture:plant','furniture:sofa','furniture:bookshelf-filled','product:purifier','product:kiosk','product:qm55c','people:use-phone-chair','people:use-tablet-stand'])for(const room of scene.rooms){
    let next;try{next=addAsset(scene,id,room.id,library);}catch(error){assert.match(error.message,/부족/);continue;}
    tried++;const ids=new Set(next.objects.map(o=>o.id));assert(scene.objects.every(o=>ids.has(o.id)),id+' clears nothing away');if(inspectSpacing(next,library).length)near++;
  }
  assert(tried>=40,'most rooms still take one more thing: '+tried);assert(near<=tried*.1,'added things keep their distance: '+near+' of '+tried);
  console.log(`PASS ${tried} additions by hand clear nothing away and keep their distance`);
}

// 5. 의자 배치 — 템플릿마다 사람 · 가구가 자연스럽다(기존 검사)
for(const id of ['ht-hero-compact','ed-hero-compact','of-hero-compact'].filter(id=>scenes[id]))assert.deepEqual(inspectNaturalLayout(scenes[id],library).issues,[]);
