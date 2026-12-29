import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createScene,moveObject,validateScene,focusScene} from '../web/src/domain/spatial/scene.js';
import {studioDocumentFromTemplate,createSceneFromForm} from '../web/src/domain/spatial/studio-form.js';
import {applySpatialEdit} from '../web/src/domain/spatial/edit.js';
import {populateScenePeople} from '../web/src/domain/spatial/people-layout.js';
import {peopleInScene,peopleSource,peopleObjectError,peopleRenderGroups,partsBounds} from '../web/src/domain/spatial/people-placement-geometry.js';
import {planSvg} from '../web/src/domain/spatial/plan-svg.js';
import {embedSpatial,addNativePlan} from '../web/src/domain/spatial/slide-binding.js';
const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url))),assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
let total=0,occupied=0,empty=0;
const coverage=[];
for(const template of library.templates){
 const scene=scenes[template.id],generated=createScene({templateId:template.id},library),people=peopleInScene(scene,assets);
 assert.deepEqual(generated,scene,template.id+' deterministic population');
 // 사람을 세워도 가구 · 제품은 그대로다 — 손에 든 기기만 받침에서 사람 손으로 옮겨 가고(빈 받침은 치운다), 개인 소지품이 더해진다
 const unpopulated=createScene({templateId:template.id,populatePeople:false},library),before=new Map(unpopulated.objects.map(o=>[o.id,o]));
 for(const {people:_,...o} of scene.objects.filter(o=>!o.carried)){const was=before.get(o.id);assert(was,template.id+' '+o.id);if(o.mount==='held')assert.equal(o.assetId,was.assetId);else assert.deepEqual(o,was,template.id+' original furniture and products unchanged');before.delete(o.id);}
 for(const o of before.values())assert(!o.assetId.startsWith('product:')&&!scene.objects.some(x=>x.supportId===o.id),template.id+' only an empty stand may leave: '+o.assetId);
 assert.deepEqual(validateScene(scene,library).errors,[],template.id);
 const again=structuredClone(scene);populateScenePeople(again,library);assert.deepEqual(again,scene,template.id+' idempotent');
 for(const room of scene.rooms){
  const roomPeople=people.filter(p=>p.roomId===room.id);if(roomPeople.length)occupied++;else empty++;
  if(library.peopleLayoutVersion>=2)assert(roomPeople.length>0,template.id+' '+room.name+' must contain a suitable occupant');
  else if(room.kind==='utility'||/冷蔵|냉장|냉동|보관|실외기|열원|기계실|천장|겉옷|랜드마크 외벽|건물 외벽|거리 미디어폴/.test(room.name))assert.equal(roomPeople.length,0,room.name+' legacy occupancy');
  for(const object of scene.objects.filter(o=>o.roomId===room.id&&o.people?.length))assert.equal(peopleObjectError(object,room,scene.objects,assets),null,template.id+' people clearance');
 }
 for(const p of people){assert(peopleSource(p,assets));assert(p.scale>=.6&&p.scale<=1.12);if(p.mode==='seat')assert.equal(peopleSource(p,assets).actor.pose,'sit');}
 assert.equal((planSvg(scene,library,{width:640,height:410}).match(/data-person-role=/g)||[]).length,people.length,template.id+' SVG includes each real occupant');
 total+=people.length;coverage.push({id:template.id,industry:template.industry,people:people.length});
}
assert(occupied>empty,'populate most suitable rooms');assert.equal(empty,0,'latest templates populate every room');
for(const i of library.industries)assert(coverage.some(t=>t.industry===i.code&&t.people>0),i.name+' coverage');
const education=scenes['ed-full-compact'],medical=scenes['md-full-compact'];
for(const room of education.rooms.filter(r=>r.kind==='classroom')){const p=peopleInScene(education,assets).filter(p=>p.roomId===room.id);assert(p.some(p=>['teacher','lecturer'].includes(p.roleId)));assert(p.filter(p=>['student','child','pupil'].includes(p.roleId)).length>=2);} // 강의실은 학생, 초중고 교실은 아이들
for(const room of medical.rooms.filter(r=>/병실|진료실/.test(r.name))){const p=peopleInScene(medical,assets).filter(p=>p.roomId===room.id);assert(p.some(p=>/진료실/.test(room.name)?p.roleId==='doctor':['doctor','nurse'].includes(p.roleId)));assert(p.some(p=>p.roleId==='patient'));}
{const fb=scenes['fb-full-compact'];assert(fb.objects.some(o=>o.people?.some(p=>/eat/.test(p.act)&&fb.objects.some(f=>f.supportId===p.targetId&&f.assetId.startsWith('furniture:food-')))),'people who eat have actual dishes in front of them');}
// 저장된 옛 조감도의 식사 연출(버전 1 사람)도 그대로 그린다
{const older=JSON.parse(fs.readFileSync(new URL('../data/spatial/versions/eb1c417c.json',import.meta.url))),past=createScene({templateId:'fb-full-standard'},older),pastAssets=Object.fromEntries(older.assets.map(a=>[a.id,a]));assert(peopleInScene(past,pastAssets).some(p=>p.meal));assert.deepEqual(validateScene(past,older).errors,[]);}
const office=createScene({templateId:'cowork-cowork-work-compact',roomSettings:[{roomId:'cowork-work',capacity:1}]},library),chair=office.objects.find(o=>o.people?.length&&assets[o.assetId].kind==='taskchair'),desk=office.objects.find(o=>o.id===chair?.facing?.targetId);
assert(chair&&desk);let rotated=null;for(let x=1;x<6&&!rotated;x+=.25)for(let z=1.5;z<4.5&&!rotated;z+=.25)try{rotated=moveObject(office,desk.id,{x,z,rotation:desk.rotation+90},library);}catch{}
assert(rotated,'the desk set fits somewhere else');
assert.deepEqual(rotated.objects.find(o=>o.id===chair.id).people,chair.people,'desk movement and rotation carry the same occupant recipe');assert.deepEqual(validateScene(rotated,library).errors,[]);
const removed=applySpatialEdit(rotated,{operations:[{type:'remove',objectId:desk.id}]},library),left=removed.objects.find(o=>o.id===chair.id).people||[],ids=new Set(removed.objects.map(o=>o.id));
assert(left.every(p=>[...(p.uses||[]),p.targetId].filter(Boolean).every(id=>ids.has(id))),'a deleted desk leaves no reference to it behind');assert.deepEqual(validateScene(removed,library).errors,[]);
const template=library.templates.find(t=>t.id==='ed-full-compact'),document=studioDocumentFromTemplate(template,library),regenerated=createSceneFromForm(document.form,library);
assert(peopleInScene(regenerated,assets).some(p=>p.roleId==='teacher'));assert(peopleInScene(regenerated,assets).some(p=>p.roleId==='student'));
const old={...library};delete old.peopleLayoutVersion;assert.equal(peopleInScene(createScene({templateId:'ed-full-compact'},old),assets).length,0,'archived libraries retain their original unoccupied layout');
const invalid=structuredClone(office);invalid.objects.find(o=>o.id===chair.id).people[0].offset[0]=100;assert(validateScene(invalid,library).errors.length,'out-of-room occupants rejected');
const out=new URL('./output/'+(process.env.SPATIAL_PEOPLE_LAYOUT_OUTPUT||'spatial-people-layout')+'/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const require=createRequire(new URL('../web/package.json',import.meta.url)),Pptx=require('pptxgenjs'),Zip=require('jszip'),pptx=new Pptx();pptx.layout='LAYOUT_WIDE';
const classroom=focusScene(education,education.rooms.find(r=>r.kind==='classroom').id),binding=embedSpatial(classroom,library);
assert.equal((planSvg(binding.scene,binding.library).match(/data-person-role=/g)||[]).length,peopleInScene(classroom,assets).length,'portable binding retains frozen actor recipes');
const slide=pptx.addSlide();addNativePlan(slide,binding,{x:64,y:160,w:820,h:490},pptx.ShapeType);const ppt=await pptx.write({outputType:'nodebuffer'});fs.writeFileSync(new URL('people-template-2d.pptx',out),ppt);
const zip=await Zip.loadAsync(ppt),xml=await zip.file('ppt/slides/slide1.xml').async('string');assert(/occupant-0-(teacher|lecturer)/.test(xml));assert(xml.includes('occupant-0-student'));assert((xml.match(/<a:custGeom>/g)||[]).length>100,'actual editable person polygons exported');
fs.writeFileSync(new URL('layout-unit-report.json',out),JSON.stringify({ok:true,sourceHash:library.sourceHash,templates:coverage.length,populatedTemplates:coverage.filter(t=>t.people).length,people:total,occupiedRooms:occupied,emptyRooms:empty,nativePptPersonShapes:(xml.match(/<a:custGeom>/g)||[]).length,checkedAt:new Date().toISOString()},null,2));
console.log(`PASS ${coverage.length} templates / ${total} people in ${occupied} rooms; ${empty} empty rooms, all industries, furniture/products preserved, body/door clearances, actual SVG, linked edits, regeneration and frozen revisions`);
