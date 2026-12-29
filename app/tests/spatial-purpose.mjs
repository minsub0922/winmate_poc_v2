import assert from 'node:assert/strict';
import {FURNITURE_MODELS,RESIZED_MODELS} from '../web/src/domain/spatial/models/index.js';
import fs from 'node:fs';
import {createScene,validateScene,inspectNaturalLayout} from '../web/src/domain/spatial/scene.js';
import {createSceneFromForm,studioDocumentFromTemplate} from '../web/src/domain/spatial/studio-form.js';
import {TEMPLATE_ROOM} from '../web/src/domain/spatial/template-composition.js';
import {WORK_MONITOR,STUDENT_TABLET} from '../web/src/domain/spatial/space-equipment.js';
import {PACK_PLANS} from '../web/src/domain/spatial/plans/packs.js';
const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url)));
const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),coverage=[],own=new Set(Object.keys(PACK_PLANS)); // 2026-12-28 에 더한 공간은 제 설계를 따른다 — 작업대에는 모니터가 없고, 발전소 제어대에는 셋이 있고, 로봇 수업은 모둠마다 태블릿 하나다
for(const template of library.templates){
 const scene=createScene({templateId:template.id},library);
 assert.deepEqual(scene,scenes[template.id],template.id+' deterministic generation');
 assert.deepEqual(validateScene(scene,library).errors,[],template.id);
 assert.deepEqual(inspectNaturalLayout(scene,library).issues,[],template.id+' approach and facing');
 for(const room of scene.rooms){
  const objects=scene.objects.filter(o=>o.roomId===room.id),desks=objects.filter(o=>assets[o.assetId].kind==='desk'&&!['furniture:av-console','furniture:desk-reading','furniture:table-workbench','furniture:table-packing'].includes(o.assetId)),products=objects.filter(o=>assets[o.assetId].productId);
  if(!own.has(room.character)&&['office','operations','administration','bank','nursing','computerlab','laboratory'].includes(room.spaceProfile)){
   const monitors=products.filter(o=>o.assetId==='product:'+WORK_MONITOR);
   for(const desk of desks){const n=monitors.filter(o=>o.supportId===desk.id).length;assert(room.character==='dealing-room'?n>=1&&n<=2:n===1,template.id+' one monitor per workstation (two on a dealing desk): '+n);}
   assert.equal(new Set(monitors.map(o=>o.supportId)).size,room.character==='dealing-room'?desks.length:monitors.length,template.id+' distinct supports');
  }
  if(!own.has(room.character)&&['classroom','digitalclass','homestudy'].includes(room.spaceProfile)){
   const tablets=products.filter(o=>o.assetId==='product:'+STUDENT_TABLET),seats=objects.filter(o=>['chair','taskchair'].includes(assets[o.assetId].kind)&&!o.people?.some(p=>p.roleId==='teacher'));
   assert.equal(tablets.length,seats.length,template.id+' one learning tablet per pupil');
   assert(products.some(o=>o.assetId==='product:purifier'));
   if(room.kind==='classroom')assert.equal(products.filter(o=>assets[o.assetId].kind==='display').length,1,'one shared teaching screen');
  }
  if(room.spaceProfile==='operations')assert(products.some(o=>o.assetId==='product:qm65c'),'operations shared dashboard');
  if(room.kind!=='utility')assert(!products.some(o=>['outdoorac','chiller'].includes(assets[o.assetId].kind)),'plant equipment belongs in a facility zone');
  for(const o of products)assert(o.placementReason,template.id+' product has a purpose');
 }
}
// Best-scenario industries keep their six-room overview; taxonomy-only groups are covered by their vertical maps.
for(const industry of library.industries.filter(i=>library.templates.some(t=>t.id===i.code.toLowerCase()+'-full-compact'))){
 const template=library.templates.find(t=>t.id===industry.code.toLowerCase()+'-full-compact'),scene=scenes[template.id];assert.equal(scene.rooms.length,6);
 assert(scene.rooms.every(r=>r.width===TEMPLATE_ROOM.width&&r.depth===TEMPLATE_ROOM.depth));
 coverage.push({industry:industry.code,rooms:scene.rooms.map(r=>({name:r.name,profile:r.spaceProfile,size:[r.width,r.depth],products:scene.objects.filter(o=>o.roomId===r.id&&assets[o.assetId].productId).map(o=>({id:o.assetId,name:assets[o.assetId].name,reason:o.placementReason,support:o.supportId}))}))});
 const document=studioDocumentFromTemplate(template,library),regenerated=createSceneFromForm(document.form,library);
 assert.deepEqual(validateScene(regenerated,library).errors,[],industry.code+' structured form round trip');
 assert.deepEqual(inspectNaturalLayout(regenerated,library).issues,[],industry.code+' regenerated circulation');
 for(const room of scene.rooms)assert.deepEqual(regenerated.objects.filter(o=>o.roomId===room.id&&assets[o.assetId].productId).map(o=>o.assetId).sort(),scene.objects.filter(o=>o.roomId===room.id&&assets[o.assetId].productId).map(o=>o.assetId).sort(),industry.code+' product quantities survive regeneration');
}
const frozen=JSON.parse(fs.readFileSync(new URL('../data/spatial/versions/cd6d88bb.json',import.meta.url)));
assert(frozen.templates.find(t=>t.id==='fb-full-standard').roomReference.width===9.45,'previous revision remains immutable');
// 가구 · 사람의 치수는 그대로다. 제품 치수는 카탈로그가 고쳐지면 따라 바뀐다(sg_g000183347 …)
// 실물처럼 다시 지은 가구(models/*.js) 가운데 부품에서 크기를 재는 것은 2cm 안에서 달라질 수 있다
for(const a of frozen.assets.filter(a=>assets[a.id]&&!a.productId&&!RESIZED_MODELS.has(a.id.slice(10)))){if(FURNITURE_MODELS[a.id.slice(10)])assert(assets[a.id].size.every((n,i)=>Math.abs(n-a.size[i])<=.0205),a.id+' keeps its physical size within 2 cm');else assert.deepEqual(assets[a.id].size,a.size,a.id+' physical object size retained');}
const out=new URL('./output/'+(process.env.SPATIAL_PURPOSE_OUTPUT||'spatial-purpose')+'/',import.meta.url);fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(new URL('coverage.json',out),JSON.stringify({ok:true,sourceHash:library.sourceHash,templates:library.templates.length,standardSize:[TEMPLATE_ROOM.width,TEMPLATE_ROOM.depth],coverage},null,2));
for(const template of library.templates.filter(t=>t.vertical&&t.scope==='full')){
 const scene=scenes[template.id],document=studioDocumentFromTemplate(template,library),regenerated=createSceneFromForm(document.form,library);
 assert.deepEqual(validateScene(regenerated,library).errors,[],template.id+' vertical form round trip');
 for(const room of scene.rooms)assert.deepEqual(regenerated.objects.filter(o=>o.roomId===room.id&&assets[o.assetId].productId).map(o=>o.assetId).sort(),scene.objects.filter(o=>o.roomId===room.id&&assets[o.assetId].productId).map(o=>o.assetId).sort(),template.id+' vertical product quantities survive regeneration');
}
console.log(`PASS ${library.templates.length} purpose-based templates, workstation screens, school tablets, natural placement, frozen dimensions, ${coverage.length} industry and ${library.verticals.reduce((n,v)=>n+v.zones.length,0)} vertical-zone form round trips`);
