// 공간의 껍데기 — 바닥판 · 바닥재 · 벽 · 벽 아랫단. 3D 화면(render-three.js)이 이 목록을 그대로 그린다.
//   바닥은 판 한 겹이다: 두께 SLAB 의 판이 공간들이 놓인 자리를 받치고(여러 공간의 지도에서 빈 칸은 깔지 않는다), 공간마다 다른 것은 그 윗면에 깐 바닥재뿐이다.
//   받침판을 겹치거나 문턱 · 앞쪽과 오른쪽의 낮은 턱처럼 바닥에서 올라온 단은 없다. 올라오는 것은 벽(뒤 · 왼쪽)뿐이다.
//   벽과 바닥의 마감은 공간 성격마다 다르다(space-interiors.js).
import {pavedGround} from './geometry.js';
import {interiorOf,interiorId,INTERIORS} from './space-interiors.js';

export const WALL={height:2.4,inner:1.15,thickness:.1};
/** 바닥판 두께(m) — 윗면이 y = 0 */
export const SLAB=.14;
const DADO=.008,BASE={height:.09,depth:.01},RAIL={height:.035,depth:.016};
/**
 * @returns
 *   slabs  [{x,y,z,w,h,d}] 바닥판 조각들(가운데 좌표의 상자) — 한 높이로 맞닿아 한 겹을 이룬다. 공간이 한 줄이거나 칸이 다 찼으면 한 조각이다
 *   floors [{roomId,x,z,w,d,y,surface:[바닥재, 색]}] 윗면에 깐 바닥재(가운데 좌표의 평면)
 *   walls  [{roomId,side,x,y,z,w,h,d,surface:[마감, 색]}] 벽(가운데 좌표의 상자) — 뒷벽은 포인트 벽(accent)이 있으면 그 마감
 *   trims  [{roomId,side,part:'dado'|'rail'|'base',x,y,z,w,h,d,surface}] 벽 안쪽 면에 붙는 아랫단 · 띠 · 걸레받이
 */
export function roomShell(scene,assets){
 const floors=[],walls=[],trims=[],T=WALL.thickness,seen=new Map();
 for(const r of scene.rooms){
  const id=interiorId(r,pavedGround(r)),nth=seen.get(id)||0;seen.set(id,nth+1);const interior=interiorOf(r,pavedGround(r),nth);
  floors.push({roomId:r.id,x:r.x+r.width/2,z:r.z+r.depth/2,w:r.width,d:r.depth,y:.002,surface:interior.floor});
  if(r.outdoor)continue;
  // 벽걸이 화면이 벽 위로 넘으면 그 방의 벽만 화면 높이까지 올린다(상영관)
  const mine=scene.objects.filter(o=>o.roomId===r.id&&assets[o.assetId]),hung=Math.max(WALL.height,...mine.filter(o=>o.mount==='wall'&&!o.supportId).map(o=>o.elevation+assets[o.assetId].size[1]+.08));
  // 높이 걸린 화면 바로 위에 단 천장 제품까지 벽이 받친다. 벽 위에 떠 있는 것(예전 구성의 천장 제품)은 그대로 둔다
  const H=Math.max(hung,...mine.filter(o=>o.mount==='ceiling'&&assets[o.assetId].productId&&o.elevation<=hung+.01).map(o=>o.elevation+assets[o.assetId].size[1]+.015));
  // 왼쪽에 다른 방이 붙어 있으면 그 사이 벽은 낮춰 옆방을 가리지 않는다. 그 벽에 건 것이 있으면 그 높이까지는 세운다(화면이 칸막이 위로 떠 보이지 않게)
  const beside=scene.rooms.some(o=>o!==r&&!o.outdoor&&Math.abs(o.x+o.width-r.x)<.6&&o.z<r.z+r.depth&&o.z+o.depth>r.z),onLeft=Math.max(0,...mine.filter(o=>o.mount==='wall'&&!o.supportId&&Math.abs((o.rotation||0)-270)<1).map(o=>o.elevation+assets[o.assetId].size[1]+.08));
  const h=beside?Math.min(H,Math.max(WALL.inner,onLeft)):H,wall=interior.wall||INTERIORS.plain.wall;
  walls.push({roomId:r.id,side:'back',x:r.x+r.width/2-T/2,y:H/2,z:r.z-T/2,w:r.width+T,h:H,d:T,surface:interior.accent||wall},{roomId:r.id,side:'left',x:r.x-T/2,y:h/2,z:r.z+r.depth/2,w:T,h,d:r.depth,surface:wall,...(beside?{partition:true}:{})});
  // 벽 안쪽 면의 아랫단 — 징두리와 그 위의 띠, 징두리가 없으면 걸레받이
  const strip=(part,side,height,depth,y,surface)=>trims.push(side==='back'?{roomId:r.id,side,part,x:r.x+r.width/2,y,z:r.z+depth/2,w:r.width,h:height,d:depth,surface}:{roomId:r.id,side,part,x:r.x+depth/2,y,z:r.z+r.depth/2,w:depth,h:height,d:r.depth,surface});
  for(const [side,top]of [['back',H],['left',h]]){
   if(interior.dado){const [finish,color,height]=interior.dado,dado=Math.min(height,top-.1);strip('dado',side,dado,DADO,dado/2,[finish,color]);strip('rail',side,RAIL.height,RAIL.depth,dado+RAIL.height/2-.004,['trim',color]);}
   else strip('base',side,BASE.height,BASE.depth,BASE.height/2,['trim',wall[1]]);
  }
 }
 // 바닥판 — 공간이 놓인 줄(뒤 · 왼쪽 벽의 밑까지)과 줄 사이 통로를 받친다. 다섯 공간을 여섯 칸에 놓은 지도의 빈 칸은 깔지 않는다
 const rows=[],edge=Math.min(0,...walls.map(w=>w.x-w.w/2)),back=Math.min(0,...walls.map(w=>w.z-w.d/2)),pieces=[];
 for(const r of [...scene.rooms].sort((a,b)=>a.z-b.z||a.x-b.x)){const row=rows.find(q=>Math.abs(q.z0-r.z)<.01);if(row){row.x0=Math.min(row.x0,r.x);row.x1=Math.max(row.x1,r.x+r.width);row.z1=Math.max(row.z1,r.z+r.depth);}else rows.push({x0:r.x,x1:r.x+r.width,z0:r.z,z1:r.z+r.depth});}
 // 한 줄뿐이거나 손으로 옮겨 줄이 어긋난 지도는 지도 전체를 한 판으로
 if(rows.length===1||rows.some((row,i)=>rows[i+1]&&row.z1>rows[i+1].z0+1e-6))pieces.push({x0:edge,x1:Math.max(scene.width,...rows.map(r=>r.x1)),z0:back,z1:Math.max(scene.depth,...rows.map(r=>r.z1))});
 else{
  const add=p=>{const up=pieces.at(-1);if(up&&Math.abs(up.x0-p.x0)<1e-6&&Math.abs(up.x1-p.x1)<1e-6&&Math.abs(up.z1-p.z0)<1e-6)up.z1=p.z1;else pieces.push(p);},start=x=>x<=.01?edge:x-T; // 폭이 같은 조각은 이어 붙인다
  rows.forEach((row,i)=>{const next=rows[i+1];add({x0:start(row.x0),x1:row.x1,z0:i?row.z0:back,z1:row.z1});if(next)add({x0:Math.min(start(row.x0),start(next.x0)),x1:Math.min(row.x1,next.x1),z0:row.z1,z1:next.z0});}); // 줄 사이 통로는 두 줄이 마주 보는 데까지
 }
 const slabs=pieces.map(p=>({x:(p.x0+p.x1)/2,y:-SLAB/2,z:(p.z0+p.z1)/2,w:p.x1-p.x0,h:SLAB,d:p.z1-p.z0}));
 // 공간 사이(통로 · 벽 밑)에는 통로 바닥재를 판 조각마다 깐다
 if(scene.rooms.length>1)for(const s of slabs)floors.unshift({roomId:null,x:s.x,z:s.z,w:s.w,d:s.d,y:.001,surface:INTERIORS.corridor.floor});
 return {slabs,floors,walls,trims};
}
