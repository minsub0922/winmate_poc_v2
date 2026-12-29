// 의미론적 거리 검사 — 함께 쓰는 묶음(zone)이 아닌 것끼리 너무 붙어 있으면 알려 준다(구성 6 공간).
//   책상과 의자, 세탁기와 쓰는 사람처럼 같은 묶음은 붙어도 된다. 다른 묶음은 SPACING 만큼 떨어져야 한다.
import {isStaged,groundBox,planGap,standsOnFloor,wallSide,SPACING} from './space-compose.js';
import {bodyCore,partsBounds,peopleRenderGroups} from './people-placement-geometry.js';
export function inspectSpacing(scene,library){
 const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),issues=[];
 for(const room of scene.rooms.filter(isStaged)){
  const objects=scene.objects.filter(o=>o.roomId===room.id),things=[],people=[];
  for(const o of objects){const a=assets[o.assetId];
   if(standsOnFloor(o,a)&&a.assetGroup!=='people')things.push({o,name:a.name,zone:o.zone||'object:'+o.id,b:groundBox(o,a),side:wallSide(o,a,room)});
   for(const g of peopleRenderGroups(o,scene,assets)){const p=partsBounds(bodyCore(g.body),o);people.push({name:g.actor.role,owner:o.id,uses:g.person.uses||[],zone:g.person.zone||o.zone,b:{x0:p.min[0],x1:p.max[0],z0:p.min[2],z1:p.max[2]}});}}
  const add=(kind,a,b,need)=>{const gap=planGap(a.b,b.b);if(gap<need-.005)issues.push({code:'unrelated-too-close',kind,roomId:room.id,room:room.name,a:a.name+'('+a.zone+')',b:b.name+'('+b.zone+')',gap,need});};
  for(const [i,a]of things.entries())for(const b of things.slice(i+1))if(a.zone!==b.zone)add('object',a,b,a.side&&a.side===b.side?SPACING.wall:SPACING.object);
  for(const [i,a]of people.entries()){
   for(const b of things)if(a.zone!==b.zone&&a.owner!==b.o.id&&!a.uses.includes(b.o.id))add('person',a,b,SPACING.person);
   for(const b of people.slice(i+1))if(a.zone!==b.zone)add('people',a,b,SPACING.people);
  }
 }
 return issues;
}
