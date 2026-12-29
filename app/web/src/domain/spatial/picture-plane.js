// 그림에서 두 물체가 얼마나 겹쳐 보이는가 — 기본 카메라(방위 40° · 높이 48°)의 보는 방향을 따라 뒷벽 면에 비친 모양으로 잰다.
//   상자 하나는 여섯 모난 볼록 다각형으로 비친다. 테두리 사각형으로 어림하면 왼쪽 벽을 따라 비스듬히 놓인 것들이 실제로는 떨어져 있어도 겹친 것으로 나온다.
const rad=deg=>deg*Math.PI/180;
export const SIGHT=[Math.tan(rad(40)),Math.tan(rad(48))/Math.cos(rad(40))];
/** 상자 {x0,x1,y0,y1,z0,z1} 가 비친 모양 — 반시계 방향의 볼록 다각형 [[가로, 세로], …] */
export function pictured(b){
 const points=[];for(const x of [b.x0,b.x1])for(const y of [b.y0,b.y1])for(const z of [b.z0,b.z1])points.push([x-SIGHT[0]*z,y-SIGHT[1]*z]);
 points.sort((p,q)=>p[0]-q[0]||p[1]-q[1]);
 const turn=(o,a,c)=>(a[0]-o[0])*(c[1]-o[1])-(a[1]-o[1])*(c[0]-o[0]),half=list=>{const out=[];for(const p of list){while(out.length>1&&turn(out.at(-2),out.at(-1),p)<=1e-12)out.pop();out.push(p);}out.pop();return out;};
 return [...half(points),...half([...points].reverse())];
}
export const pictureArea=p=>Math.abs(p.reduce((n,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return n+x*v-u*y;},0))/2;
/** 비친 두 모양이 겹치는 넓이(㎡) */
export function pictureOverlap(a,b){
 let out=a;
 for(let i=0;i<b.length&&out.length;i++){
  const p=b[i],q=b[(i+1)%b.length],side=v=>(q[0]-p[0])*(v[1]-p[1])-(q[1]-p[1])*(v[0]-p[0]),input=out;out=[];
  for(let k=0;k<input.length;k++){const s=input[k],e=input[(k+1)%input.length],ds=side(s),de=side(e);
   if(ds>=0)out.push(s);if(ds>=0!==de>=0){const t=ds/(ds-de);out.push([s[0]+(e[0]-s[0])*t,s[1]+(e[1]-s[1])*t]);}}
 }
 return out.length>2?pictureArea(out):0;
}
/** 보는 사람에게 얼마나 가까운가 — 큰 쪽이 앞에 있다 */
export const nearness=b=>(b.x0+b.x1)/2*Math.sin(rad(40))+(b.z0+b.z1)/2*Math.cos(rad(40));
