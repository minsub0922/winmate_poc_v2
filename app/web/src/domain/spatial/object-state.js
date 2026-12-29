// 쓰는 중인 제품의 모습 — 같은 제품 자산에 상태(object.state)만 더한다. 치수 · 식별은 그대로다.
//   open : 노트북을 펼친 모습. 접힌 본체 위에 자판을 올리고 화면을 뒤로 젖혀 세운다(좌표는 미터, 바닥 가운데가 원점).
/** 손에 든 기기 · 개인 소지품은 그 사람(이 앉거나 선 가구)과 한 몸이다 — 옮기면 그쪽이 함께 움직인다 */
export function heldBy(scene,id){
 const object=scene.objects.find(o=>o.id===id);
 return object&&(object.mount==='held'||object.carried)&&scene.objects.find(o=>o.id===object.supportId)||object;
}
/** 화면에서 누른 것 — 제품은 손에 들었어도 그 제품이고, 이름 없는 개인 소지품은 그 사람이다 */
export const pickedId=(scene,id)=>scene.objects.find(o=>o.id===id)?.carried?heldBy(scene,id).id:id;
/** 누가 쓰고 있는 제품 — 화면이 켜져 있다(키오스크 · 태블릿 · 모니터). 아무도 쓰지 않는 제품의 화면은 꺼진 채로 둔다 */
export const inUse=scene=>new Set(scene.objects.flatMap(o=>(o.people||[]).flatMap(p=>[...(p.uses||[]),...(p.act?[o.id]:[])])));
export function stateParts(object,asset){
 if(object.state!=='open'||asset?.kind!=='laptop')return [];
 const [w,h,d]=asset.size,tilt=-.3,lid=d*.96,y=h+Math.cos(tilt)*lid/2,z=-d/2+Math.sin(tilt)*lid/2;
 return [{shape:'box',position:[0,h+.0006,.012],size:[w*.88,.0012,d*.5],material:'#2b3238',cornerRadius:0},{shape:'box',position:[0,h+.0006,d*.36],size:[w*.32,.0012,d*.2],material:'#c5ccd0',cornerRadius:0},
  {shape:'box',position:[0,y,z],size:[w,lid,.006],material:asset.appearance?.bodyColor||'#b3bcc1',rotate:[tilt,0,0],cornerRadius:.003},{shape:'box',position:[0,y+.001,z+.0036],size:[w*.95,lid*.9,.001],material:'screen',rotate:[tilt,0,0],cornerRadius:0}];
}
