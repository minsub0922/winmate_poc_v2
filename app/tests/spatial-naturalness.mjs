import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createScene,validateScene,moveObject,inspectNaturalLayout,repairNaturalLayout,focusScene} from '../web/src/domain/spatial/scene.js';
import {frontVector,faceRotation,facingTarget} from '../web/src/domain/spatial/natural-layout.js';
import {groundBox,planGap} from '../web/src/domain/spatial/space-compose.js';
const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url)));
const assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
let checked=0;
for(const [id,scene] of Object.entries(scenes)){
  const quality=inspectNaturalLayout(scene,library);checked+=quality.checked;
  assert.deepEqual(quality.issues,[],id+' natural layout');
  for(const chair of scene.objects.filter(o=>o.facing?.activity==='work'&&['chair','taskchair'].includes(assets[o.assetId].kind))){
    const desk=scene.objects.find(o=>o.id===chair.facing.targetId);assert(desk,id+' matched workstation');
    assert(planGap(groundBox(chair,assets[chair.assetId]),groundBox(desk,assets[desk.assetId]))<.45,id+' chair can reach desk');
  }
}
assert.equal(faceRotation({x:0,z:0},{x:1,z:0}),270);
assert.equal(faceRotation({x:0,z:0},{x:-1,z:0}),90);
assert.equal(faceRotation({x:0,z:0},{x:0,z:-1}),180);
assert(Math.abs(frontVector({rotation:90}).x+1)<1e-9);
const scene=scenes['cowork-full-compact'];
const broken=structuredClone(scene),brokenIds=[];
for(const object of broken.objects.filter(o=>['chair','taskchair','sofa'].includes(assets[o.assetId].kind))){object.rotation=(object.rotation+180)%360;delete object.facing;brokenIds.push(object.id);}
delete broken.layoutPolicy;
const before=inspectNaturalLayout(broken,library);assert(before.errors.length>=brokenIds.length,'independent detector catches reversed fronts');
const result=repairNaturalLayout(broken,library);assert(result.report.corrected>=brokenIds.length);assert.deepEqual(result.report.after.errors,[]);assert.deepEqual(validateScene(result.scene,library).errors,[]);
assert.deepEqual(result.scene.rooms,scene.rooms,'room boundaries remain unchanged');
assert.deepEqual(result.scene.objects.filter(o=>o.assetId.startsWith('product:')).map(o=>o.assetId).sort(),scene.objects.filter(o=>o.assetId.startsWith('product:')).map(o=>o.assetId).sort(),'Samsung identities preserved');
// 묶음으로 놓은 방(구성 6) — 책상을 옮기거나 돌리면 의자 · 앉은 사람 · 상판 위의 것이 그 모습 그대로 따라간다
{
  const placed=createScene({templateId:'cowork-cowork-work-compact',roomSettings:[{roomId:'cowork-work',capacity:1}]},library),desk=placed.objects.find(o=>assets[o.assetId].kind==='desk'),mine=placed.objects.filter(o=>o.supportId===desk.id||o.facing?.moveWithTarget&&o.facing.targetId===desk.id);
  assert(mine.some(o=>o.people?.length)&&mine.some(o=>o.supportId));let done=null;
  for(let x=1;x<6&&!done;x+=.25)for(let z=1.5;z<4.5&&!done;z+=.25)for(const rotation of [desk.rotation+90,desk.rotation+180])try{done=moveObject(placed,desk.id,{x,z,rotation},library,{includeFacing:true});break;}catch{}
  assert(done,'the desk set fits somewhere else');const at=done.objects.find(o=>o.id===desk.id),t=(at.rotation-desk.rotation)*Math.PI/180;
  for(const o of mine){const after=done.objects.find(x=>x.id===o.id),dx=o.x-desk.x,dz=o.z-desk.z;assert(Math.abs(after.x-(at.x+dx*Math.cos(t)-dz*Math.sin(t)))<.003&&Math.abs(after.z-(at.z+dx*Math.sin(t)+dz*Math.cos(t)))<.003,o.assetId+' keeps its place in the set');assert.deepEqual(after.people,o.people);}
  assert.deepEqual(inspectNaturalLayout(done,library).errors,[]);assert.deepEqual(validateScene(done,library).errors,[]);
}
// 아래는 줄로 늘어놓던 방(구성 5 까지) — 저장된 조감도에 남아 있어 그대로 지킨다
const older=JSON.parse(fs.readFileSync(new URL('../data/spatial/versions/eb1c417c.json',import.meta.url)));
const work=createScene({templateId:'cowork-cowork-work-standard',roomSettings:[{roomId:'cowork-work',capacity:1}]},older);
const desk=work.objects.find(o=>assets[o.assetId].kind==='desk'),chair=work.objects.find(o=>o.facing?.targetId===desk.id&&o.facing.activity==='work');assert(chair);
const moved=moveObject(work,desk.id,{x:5.25,z:4.5},older,{includeFacing:true}),turned=moveObject(moved,desk.id,{rotation:90},older,{includeFacing:true});
const child=turned.objects.find(o=>o.id===chair.id),surface=turned.objects.find(o=>o.id===desk.id);assert(Math.abs(child.x-(surface.x-.785))<.001);assert.equal(child.rotation,270);
assert.deepEqual(inspectNaturalLayout(turned,older).errors,[]);assert.deepEqual(validateScene(turned,older).errors,[]);
for(const screen of turned.objects.filter(o=>o.facing?.activity==='screen')){
  const target=facingTarget(screen,turned),v=frontVector(screen,assets[screen.assetId]);assert(v.x*(target.x-screen.x)+v.z*(target.z-screen.z)>0,'monitor faces seated user after desk rotation');
}
const deliberate=moveObject(work,chair.id,{rotation:0},older);assert(inspectNaturalLayout(deliberate,older).errors.some(e=>e.objectId===chair.id));
const crowded=createScene({templateId:'cowork-cowork-work-standard',roomSettings:[{roomId:'cowork-work',capacity:8}]},older);
for(const surface of crowded.objects.filter(o=>assets[o.assetId].kind==='desk'&&o.z>2)){
  const linked=crowded.objects.filter(o=>o.id===surface.id||o.supportId===surface.id||o.facing?.moveWithTarget&&o.facing.targetId===surface.id);
  for(const o of linked)o.z-=.6;
}
delete crowded.layoutPolicy;
assert(inspectNaturalLayout(crowded,older).warnings.some(i=>i.code==='chair-back-blocked'));
const spaced=repairNaturalLayout(crowded,older);assert.deepEqual(spaced.report.after.issues,[],'legacy row reflow reserves chair approach aisles');assert.equal(spaced.scene.objects.filter(o=>assets[o.assetId].kind==='taskchair').length,8);
for(const room of scene.rooms)assert.deepEqual(inspectNaturalLayout(focusScene(scene,room.id),library).errors,[]);
console.log(`PASS ${Object.keys(scenes).length} maps / ${checked} facing-and-spacing relationships; reversed chairs/sofas detected and repaired; desks, chairs and screens move together`);
