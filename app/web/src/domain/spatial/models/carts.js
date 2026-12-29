// 카트 · 진열대 · 운반 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

// ── 이 파일에서만 쓰는 부품 ──
const PI=Math.PI,R=n=>Math.round(n*1e4)/1e4;
const rnd=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
/** 스테인리스 — 관 · 난간은 STEEL(헤어라인 — 다른 집기의 강관과 같은 silver. 더 밝으면 흰 칠로 보인다), 넓은 판은 INOX(반광)로 칠한다. WIRE 는 철망의 살(짙은 강선), BRASS 는 황동 관, DARK 는 검은 고무 · 분체 도장 */
const STEEL='silver',INOX='#cdd3d6',WIRE='#636e75',BRASS='#e2c783',DARK='#2e3438';
const BOOKS=['#7d4b3e','#3f5f7a','#b9a06a','#5d7a5a','#8a8f98','#c9c2b2','#a2584a','#2f4353'];
/** 값싼 각진 상자 — 위아래 모서리만 살짝 깎는다(택배 상자 · 상품 · 판재). (x, y, z) 는 가운데 */
const crate=(x,y,z,w,h,d,material='cardboard',o={})=>ext('y',[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h,material,{at:y,bevel:.003,...o});
/** 회전 바퀴 — 바퀴와 포크. dir 은 굴러가는 방향('x' | 'z'), trail 은 굴대가 물러난 거리. 맨 위가 y = 2r + 0.02 */
const swivel=(x,z,{r=.04,dir='x',trail=0,material='#33393c',fork=STEEL}={})=>{
  const w=Math.max(.022,r*.56),H=2*r+.02,prof=[[-r*.55,H],[r*.55,H],[r*.55,H-.012],[trail+r*.3,r*1.05],[trail+r*.18,r*.78],[trail-r*.18,r*.78],[trail-r*.3,r*1.05],[-r*.55,H-.012]];
  return dir==='x'
    ?[cyl(R(x+trail),r,z,r,w,material,{rotate:[PI/2,0,0],finish:'rubber'}),ext('z',prof.map(([u,v])=>[R(x+u),R(v)]),R(w+.012),fork,{at:z,finish:'steel'})]
    :[cyl(x,r,R(z+trail),r,w,material,{rotate:[0,0,PI/2],finish:'rubber'}),ext('x',prof.map(([u,v])=>[R(z+u),R(v)]),R(w+.012),fork,{at:x,finish:'steel'})];
};
/** 병 — 몸통 · 어깨 · 목을 한 번에 돌려 만든다. (x, y, z) 는 바닥 가운데 */
const bottle=(x,y,z,r,h,material,o={})=>lathe(x,y,z,[[r,0],[r,h*.55],[r*.4,h*.76],[r*.4,h],[0,h]],material,{finish:'gloss',...o});
/** 분무기 — 병과 방아쇠 머리. (x, y, z) 는 바닥 가운데, 키는 0.244 × s */
const spray=(x,y,z,material,s=1,o={})=>[lathe(x,y,z,[[.036,0],[.04,.02],[.04,.12],[.014,.17],[.014,.2],[0,.2]].map(p=>p.map(n=>R(n*s))),material,{finish:'gloss',...o}),box(x,R(y+.222*s),R(z+.014*s),R(.026*s),R(.044*s),R(.07*s),'#ecebe6',{finish:'satin',...o})];
/** 테이프로 봉한 택배 상자 — (x, y0, z) 는 바닥 가운데. 테이프는 윗면을 지나 양 옆면으로 조금 내려온다(along: 테이프가 달리는 방향, tape:false 면 테이프 없이) */
function carton(x,y0,z,w,h,d,{tone=0,along='z',yaw=0,type='carton',tape='#dccfa9',color='#b9996c'}={}){
  const more={...(type?{objectType:type}:{}),...(yaw?{rotate:[0,yaw,0]}:{})},t=.002,drop=Math.min(.07,h*.3),top=y0+h,half=(along==='z'?d:w)/2,body=crate(x,R(y0+h/2),z,w,h,d,color,{finish:'card',tone,...more});
  if(!tape)return [body];
  const wrap=[[-half-t,top-drop],[-half-t,top+t],[half+t,top+t],[half+t,top-drop],[half,top-drop],[half,top],[-half,top],[-half,top-drop]];
  return [body,along==='z'?ext('x',wrap.map(([u,v])=>[R(z+u),R(v)]),.05,tape,{at:x,finish:'satin',...more}):ext('z',wrap.map(([u,v])=>[R(x+u),R(v)]),.05,tape,{at:z,finish:'satin',...more})];
}
/** 기운 선반에 꽂힌 책 — (zb, yb) 는 선반 윗면과 뒤턱이 만나는 곳, a 는 선반 앞이 들린 각. lean 이면 마지막 한 권이 옆으로 기댄다 */
function slopedBooks(x0,x1,zb,yb,a,seed,{height=.2,depth=.155,thick=.036,lean=0}={}){
  const out=[],r=rnd(seed),c=Math.cos(a),s=Math.sin(a),at=(x,w,h,d,up,rotate)=>crate(R(x),R(yb+d/2*s+up*c),R(zb+d/2*c-up*s),R(w),R(h),R(d),BOOKS[Math.floor(r()*BOOKS.length)],{rotate,finish:'matte'});
  let x=x0;
  while(x<x1-.02){const w=Math.min(x1-x,thick*(.65+r()*.75)),h=height*(.8+r()*.2),d=depth*(.84+r()*.16);out.push(at(x+w/2,w-.003,h,d,h/2,[-a,0,0]));x+=w;}
  if(lean){const w=.034,h=height*.94,d=depth*.92,f=Math.abs(lean),dir=Math.sign(lean),pivot=x+dir*h*Math.sin(f); // 책등 위쪽이 앞 책에 기댄다
    out.push(at(pivot+dir*(w/2*Math.cos(f)-h/2*Math.sin(f)),w,h,d,w/2*Math.sin(f)+h/2*Math.cos(f),[-a,0,dir*f]));}
  return out;
}

/** 철망 한 면 — 한 평면 위의 네 귀퉁이(가구 좌표 [x, y, z], a → b → c → d 로 한 바퀴)를 잇는 격자 한 장. 구멍을 낸 한 부품이라 살을 하나씩 세우는 것보다 훨씬 가볍다.
 *  a→b 쪽으로 nu 칸, a→d 쪽으로 nv 칸. 면이 보는 쪽에 가까운 축으로 밀어 내고 남는 기울기만 돌린다 — 세운 면은 a→b 를 +z(또는 +x), a→d 를 위로, 눕힌 면은 a→b 를 +x, a→d 를 +z 로 준다. wire 살의 굵기 · t 두께 */
function wireMesh([a,b,c,d],nu,nv,{wire=.008,t=.006,material=WIRE,...o}={}){
  const sub=(p,q)=>p.map((n,i)=>n-q[i]),dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],unit=p=>{const l=Math.hypot(...p);return p.map(n=>n/l);},neg=p=>p.map(n=>-n);
  const eu=unit(sub(b,a)),en=unit(cross(eu,sub(d,a))),ev=cross(en,eu),k=[1,2].reduce((m,i)=>Math.abs(en[i])>Math.abs(en[m])?i:m,0);
  const flat=[a,b,c,d].map(p=>[dot(sub(p,a),eu),dot(sub(p,a),ev)]),mix=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],at=(s,v)=>mix(mix(flat[0],flat[1],s),mix(flat[3],flat[2],s),v),len=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
  const hu=wire/(len(flat[0],flat[1])+len(flat[3],flat[2])),hv=wire/(len(flat[0],flat[3])+len(flat[1],flat[2])),us=flat.map(p=>p[0]),vs=flat.map(p=>p[1]),cu=(Math.min(...us)+Math.max(...us))/2,cv=(Math.min(...vs)+Math.max(...vs))/2,holes=[];
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const s0=i/nu+hu,s1=(i+1)/nu-hu,v0=j/nv+hv,v1=(j+1)/nv-hv;holes.push([at(s0,v0),at(s1,v0),at(s1,v1),at(s0,v1)].map(([u,v])=>[R(u-cu),R(v-cv)]));}
  // 밀어 낸 판의 축(열)이 가구 좌표에서 향하는 쪽 — x 로 밀면 (−n, v, u), y 로 밀면 (u, −n, v), z 로 밀면 (u, v, n)
  const [c1,c2,c3]=k===0?[neg(en),ev,eu]:k===1?[eu,neg(en),ev]:[eu,ev,en],rotate=[Math.atan2(-c3[1],c3[2]),Math.asin(Math.max(-1,Math.min(1,c3[0]))),Math.atan2(-c2[0],c1[0])].map(n=>R(n)||0);
  return {...ext('xyz'[k],flat,t,material,{finish:'steel',bevel:0,holes,...o}),position:a.map((n,i)=>n+eu[i]*cu+ev[i]*cv),...(rotate.some(Boolean)?{rotate}:{})};
}

/** 목재 팔레트 — w(x) × d(z) × 0.12. 밑널 3 · 받침목 9 · 가로대 3 · 윗널 5 */
function pallet(x,y0,z,w,d,color='#c8a877'){
  const o={finish:'wood'},xs=[-(w/2-.05),0,w/2-.05],zs=[-(d/2-.05),0,d/2-.05];
  return [...zs.map(dz=>crate(x,R(y0+.01),R(z+dz),w,.02,.1,color,{...o,tone:-.1})),
    ...xs.flatMap(dx=>zs.map(dz=>crate(R(x+dx),R(y0+.05),R(z+dz),.1,.06,.1,color,{...o,tone:-.2}))),
    ...xs.map(dx=>crate(R(x+dx),R(y0+.09),z,.1,.02,d,color,{...o,tone:-.06})),
    ...Array.from({length:5},(_,i)=>crate(x,R(y0+.11),R(z-(d/2-.05)+i*(d-.1)/4),w,.02,.1,color,o))];
}

export const MODELS={
 // 도서 반납 운반 카트 0.85 × 0.95 × 0.4
 'cart-library':(()=>{const a=.21,c=Math.cos(a),s=Math.sin(a),t=.018,L=.33,lip=.06,zf=.17,zb=zf-L*c,
   shelf=yf=>{const yb=yf-L*s;return ext('x',[[zf,yf],[zf+t*s,yf-t*c],[zb-t*c+t*s,yb-t*s-t*c],[zb-t*c-lip*s,yb-t*s+lip*c],[zb-lip*s,yb+lip*c],[zb,yb]].map(p=>p.map(R)),.81,'wood',{at:0,bevel:.002});},
   end=x=>ext('x',[[-.2,.1],[.2,.1],...arc(.15,.9,.05,0,90),...arc(-.15,.9,.05,90,180)],.02,'wood',{at:x,bevel:.003,holes:[roundRect(.13,.034,.017,0,.36)],tone:-.06});
  return [end(-.415),end(.415),box(0,.111,0,.81,.022,.37,'wood',{tone:-.1}),
   ...[.215,.475,.735].map(shelf),
   ...slopedBooks(-.4,.14,zb,.735-L*s,a,7,{lean:.3}),...slopedBooks(-.06,.4,zb,.475-L*s,a,19,{height:.19}),...slopedBooks(-.4,-.05,zb,.215-L*s,a,31,{height:.185,thick:.042}),
   crate(.22,R(.215-L*s+.11*s+.02*c),R(zb+.11*c-.02*s),.25,.04,.18,'#3f5f7a',{rotate:[-a,0,0],finish:'matte'}),crate(.235,R(.215-L*s+.105*s+.055*c),R(zb+.105*c-.055*s),.21,.03,.16,'#b9a06a',{rotate:[-a,0,0],finish:'matte'}),
   ...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.33,sz*.135,{r:.04,trail:-.01})))];})(),
 // 호텔 서비스 트롤리 0.8 × 0.9 × 0.45
 'cart-service':[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(.01+sx*.325,sz*.178,{r:.04,trail:-.01}))),
  ...[.165,.47,.775].flatMap(y=>[slab(.01,y-.009,0,.78,.018,.45,'wood',{r:.035}),ext('y',roundRect(.78,.45,.035,.01,0),.032,'wood',{at:y+.016,holes:[roundRect(.756,.426,.024)],tone:-.18,bevel:.003})]),
  ...[-1,1].map(sz=>tube([[.372,.1,sz*.197],[.372,.812,sz*.197]],.011,STEEL,{finish:'steel'})),
  tube([[-.352,.1,-.197],[-.352,.79,-.197],[-.388,.888,-.197],[-.388,.888,.197],[-.352,.79,.197],[-.352,.1,.197]],.011,STEEL,{finish:'steel',bend:.035}),
  ...[-1,1].map(sz=>ball(.372,.816,sz*.197,.014,.014,.014,STEEL,{finish:'steel'}))],
 // 의료 소모품 운반 카트 0.65 × 0.9 × 0.45
 'cart-medical':[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(.03+sx*.235,sz*.16,{r:.04,trail:-.01}))),
  box(.03,.115,0,.59,.03,.44,'#8d979c',{finish:'rubber'}),box(.03,.465,-.012,.585,.67,.416,'body'),
  ...[[.731,.11],[.617,.11],[.463,.19],[.254,.22]].flatMap(([y,h])=>[box(.03,y,.205,.565,h,.018,'#c5d8e2',{finish:'satin'}),tube([[-.07,y+h/2-.03,.214],[-.07,y+h/2-.03,.232],[.13,y+h/2-.03,.232],[.13,y+h/2-.03,.214]],.005,STEEL,{finish:'steel',bend:.008})]),
  box(.03,.809,-.003,.59,.018,.446,INOX,{finish:'paint'}),
  tube([[.312,.818,.19],[.312,.89,.19],[.312,.89,-.21],[-.252,.89,-.21],[-.252,.89,.19],[-.252,.818,.19]],.008,STEEL,{finish:'steel',bend:.03}),
  tube([[-.262,.72,-.15],[-.313,.72,-.15],[-.313,.72,.15],[-.262,.72,.15]],.012,STEEL,{finish:'steel',bend:.03})],
 // 청소 물품 정리 카트 0.95 × 1.05 × 0.5
 'cart-cleaning':[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.4,sz*.19,{r:.045,trail:-.012}))),
  box(0,.13,0,.95,.04,.5,'#5d676d',{finish:'satin'}),
  ...[-.155,.46].map(x=>box(x,.465,0,.03,.63,.46,'#7f898e',{finish:'satin'})),box(.1525,.46,0,.585,.025,.46,'#7f898e',{finish:'satin'}),
  box(.152,.79,0,.645,.02,.5,'#7f898e',{finish:'satin'}),ext('y',roundRect(.645,.5,.02,.152,0,3),.04,'#7f898e',{at:.82,holes:[roundRect(.62,.475,.012,0,0,3)],finish:'satin'}),
  // 비닐 자루와 손잡이 틀
  tube([[-.19,.93,-.215],[-.458,.93,-.215],[-.458,.93,.215],[-.19,.93,.215]],.012,STEEL,{finish:'steel',bend:.045}),...[-1,1].map(sz=>tube([[-.19,.15,sz*.215],[-.19,.93,sz*.215]],.012,STEEL,{finish:'steel'})),
  ext('y',roundRect(.235,.4,.05,-.324,0,4),.77,'#e0b33c',{at:.555,holes:[roundRect(.215,.38,.042,0,0,4)],finish:'satin'}),box(-.324,.86,0,.21,.02,.37,'#2f3437',{finish:'matte'}),
  // 위 칸 — 분무기 · 걸레, 가운데 칸 — 양동이 · 휴지, 아래 칸 — 세제 통 · 상자
  ...spray(0,.8,-.1,'#5b88ad'),...spray(.11,.8,-.12,'#83a98f'),
  soft(.33,.835,.05,.2,.07,.26,'#e7d9a0',{radius:.02,round:2}),soft(.33,.89,.05,.19,.04,.25,'#8fb3c6',{radius:.016,round:2}),
  lathe(.02,.4725,.02,[[.105,0],[.13,.24],[.122,.24],[.099,.014],[0,.014]],'#4f7ea3',{finish:'satin'}),
  ...[[.27,-.09],[.39,-.09],[.27,.07],[.39,.07]].map(([x,z])=>cyl(x,.5275,z,.055,.11,'#f3f1ea',{finish:'matte'})),...[[.33,-.09],[.33,.07]].map(([x,z])=>cyl(x,.6375,z,.055,.11,'#f3f1ea',{finish:'matte'})),
  soft(.0,.275,-.02,.2,.25,.3,'#e9e7df',{radius:.03,round:2,finish:'satin'}),cyl(.05,.415,-.1,.022,.03,'#c9573f'),
  crate(.3,.26,0,.26,.22,.36,'cardboard')],
 // 상품이 진열된 매장 선반 1.2 × 1.8 × 0.38
 'retail-shelf-filled':(()=>{const M={objectType:'merchandise'},C={objectType:'folded-clothes'},
   stack=(x,y,cols,w=.3)=>cols.map((m,i)=>soft(R(x+(i%2?.008:-.006)),R(y+.0225+i*.046),R(.012+(i%3-1)*.006),R(w-i*.005),.045,.27,m,{radius:.017,round:2,...C})),
   lidded=(x,y,w,h,d,m)=>[box(x,R(y+h/2),.01,w,h,d,m,{finish:'matte',...M}),box(x,R(y+h+.015),.01,R(w+.012),.034,R(d+.012),m,{finish:'matte',tone:-.14,...M})],
   tin=(x,y,z,r,h,m)=>[cyl(x,R(y+h/2),z,r,h,m,{finish:'satin',...M}),cyl(x,R(y+h+.008),z,R(r+.003),.02,m,{finish:'satin',tone:-.2,...M})];
  return [box(-.59,.9,0,.02,1.8,.38,'wood'),box(.59,.9,0,.02,1.8,.38,'wood'),box(0,1.789,0,1.16,.022,.38,'wood'),box(0,.889,-.183,1.16,1.778,.012,'wood',{tone:-.1}),box(0,.035,-.02,1.16,.07,.32,'#3d4447'),
   ...[.091,.511,.931,1.351].map(y=>box(0,y-.011,.003,1.16,.022,.366,'wood')),
   // 아래 칸 — 뚜껑 있는 수납 상자
   ...lidded(-.37,.091,.3,.2,.28,'#b69c78'),...lidded(-.03,.091,.26,.25,.27,'#759399'),...lidded(.34,.091,.31,.16,.28,'#a791a1'),box(.31,.333,.01,.2,.1,.2,'#d8cfbd',{finish:'matte',...M}),
   // 둘째 칸 — 개어 둔 옷
   ...stack(-.37,.511,['#9c7f86','linen','#7c969a','#9c7f86']),...stack(0,.511,['#7c969a','#b5a07e','linen']),...stack(.37,.511,['#b5a07e','linen','#9c7f86','#7c969a','linen']),
   // 셋째 칸 — 구두 상자 · 보관 통 · 상자
   ...[['#d8cfbd',0],['#759399',.012],['#b69c78',-.008]].map(([m,dx],i)=>box(R(-.37+dx),R(.931+.055+i*.11),.02,.31,.11,.21,m,{finish:'matte',...M})),
   ...tin(-.08,.931,.03,.05,.2,'#a791a1'),...tin(.04,.931,-.02,.045,.15,'#d8cfbd'),...tin(.15,.931,.04,.055,.25,'#759399'),...lidded(.39,.931,.26,.22,.27,'#b69c78'),
   // 맨 위 칸 — 개어 둔 옷
   ...stack(-.37,1.351,['linen','#b5a07e','#7c969a']),...stack(0,1.351,['#9c7f86','linen','#b5a07e','#7c969a']),...stack(.37,1.351,['#7c969a','#9c7f86','linen'])];})(),
 // 식재료가 담긴 보관 선반 1.2 × 1.8 × 0.38
 'food-stock-shelf':(()=>{const F={objectType:'food'},
   bin=(x,y,m,o,fill,fruit,r,at=[[-.155,.035],[-.05,-.04],[.055,.04],[.155,-.03]])=>[ext('y',roundRect(.48,.3,.012,x,0,2),.15,m,{at:R(y+.075),holes:[roundRect(.456,.276,.006,0,0,2)],...o}),
     crate(x,R(y+.06),0,.45,.1,.27,fill,{finish:'matte'}),...at.map(([dx,dz],i)=>ball(R(x+dx),R(y+.11+r*.5+(i%2)*.012),dz,R(r*(1+(i%3)*.05)),R(r*.92),r,fruit,{finish:'satin',...F}))],
   wood={finish:'wood',tone:.1},poly={finish:'satin'},
   tin=(x,z,m)=>[cyl(x,1.49,z,.075,.2,m,{finish:'satin'}),cyl(x,1.593,z,.077,.01,INOX,{finish:'paint'})];
  return [...[-1,1].flatMap(sx=>[-1,1].map(sz=>cyl(sx*.585,.9,sz*.175,.0125,1.8,STEEL,{finish:'steel'}))),
   ...[.16,.57,.98,1.39,1.795].map(y=>box(0,y-.015,0,1.2,.03,.38,INOX,{finish:'paint'})),
   ...bin(-.3,.16,'#c8a877',wood,'#8f6f47','#b9925f',.052),soft(.3,.225,0,.5,.13,.3,'#d8cdb4',{radius:.055,crown:.012,...F}),soft(.27,.345,.01,.46,.12,.28,'#cfc3a6',{radius:.05,crown:.012,rotate:[0,.08,0],...F}),
   ...bin(-.3,.57,'#7f9fb3',poly,'#9c4634','#c8553d',.05),...bin(.3,.57,'#7f9fb3',poly,'#b96f2e','#e08a3c',.052),
   ...bin(-.3,.98,'#c8a877',wood,'#6f8a55','#9dbb7a',.075,[[-.14,.01],[.0,-.02],[.145,.015]]),...bin(.3,.98,'#c8a877',wood,'#b89f3c','#e3c64f',.047),
   ...carton(-.41,1.39,0,.3,.22,.3),...carton(-.1,1.39,.01,.27,.17,.28,{tone:.1,yaw:.06}),...tin(.15,-.04,'#c9573f'),...tin(.32,.05,'#d7a84f'),...tin(.48,-.05,'#72915a')];})(),
 // 상자가 적재된 운반 팔레트 0.93 × 0.92 × 0.7
 'carton-pallet':[...pallet(0,0,0,.93,.7),...carton(-.2,.12,-.03,.5,.44,.56,{along:'x'}),...carton(.27,.12,.02,.38,.44,.6,{tone:.1}),
  ...carton(-.14,.56,0,.46,.355,.42,{tone:-.08,yaw:.1,along:'x'}),...carton(.28,.56,.06,.3,.2,.34,{tone:.16,yaw:-.18})],
 // 여행 가방을 실은 호텔 러기지 카트 1.05 × 1.79 × 0.62
 'luggage-cart':[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.4,sz*.22,{r:.075,trail:-.02,material:'#5b6165'}))),
  slab(0,.186,0,1.05,.032,.62,'#2c3033',{r:.06,finish:'rubber'}),slab(0,.208,0,1,.02,.56,'#7a3f3a',{r:.045,finish:'fabric'}),
  ...[-1,1].map(sz=>tube([[-.49,.2,sz*.27],[-.49,1.774,sz*.27],[.49,1.774,sz*.27],[.49,.2,sz*.27]],.016,BRASS,{finish:'steel',bend:.2})),
  ...[-1,1].map(sx=>tube([[sx*.3,1.774,-.27],[sx*.3,1.774,.27]],.012,BRASS,{finish:'steel'})),tube([[-.3,1.774,0],[.3,1.774,0]],.012,BRASS,{finish:'steel'}),
  soft(-.2,.498,-.02,.5,.56,.3,'#4f6a7d',{radius:.045,finish:'satin',objectType:'luggage'}),...[-.33,-.07].map(x=>box(x,.498,-.02,.03,.564,.304,'#3b5262',{finish:'matte'})),
  soft(-.2,.888,-.02,.48,.22,.27,'#6d7f5f',{radius:.105,objectType:'luggage'}),tube([[-.3,.975,-.02],[-.27,1.03,-.02],[-.13,1.03,-.02],[-.1,.975,-.02]],.008,'#4b5a41',{bend:.03,finish:'matte'}),
  soft(.29,.418,.02,.34,.4,.24,'#a8734f',{radius:.03,finish:'leather',objectType:'luggage'}),...[.2,.38].map(x=>box(x,.418,.02,.022,.404,.244,'#7d5236',{finish:'leather'})),
  tube([[.24,.612,.02],[.24,.648,.02],[.34,.648,.02],[.34,.612,.02]],.007,'#6e4a30',{bend:.015,finish:'leather'})],
 // 가방을 실은 공항 수하물 카트 0.62 × 1.04 × 0.95
 'baggage-trolley':[tube([[-.295,.186,-.36],[.295,.186,-.36],[.295,.186,.46],[-.295,.186,.46]],.014,STEEL,{finish:'steel',closed:true,bend:.14}),
  slab(0,.186,.05,.57,.012,.8,INOX,{r:.13,finish:'paint'}),
  ...[-1,1].flatMap(sx=>[...wheel(sx*.235,.08,-.3,.08,{width:.036,axis:'x',hub:STEEL}),box(sx*.195,.128,-.3,.016,.1,.05,'metal')]),tube([[-.235,.08,-.3],[.235,.08,-.3]],.009,'metal'),
  ...swivel(0,.36,{r:.08,dir:'z',trail:-.02}),
  tube([[-.27,.186,-.345],[-.27,1.021,-.455],[.27,1.021,-.455],[.27,.186,-.345]],.014,STEEL,{finish:'steel',bend:.05}),cyl(0,1.021,-.455,.019,.44,'#2f6f8f',{rotate:[0,0,PI/2],finish:'rubber'}),
  tube([[-.2,.2,.45],[-.2,.3,.462],[.2,.3,.462],[.2,.2,.45]],.01,STEEL,{finish:'steel',bend:.04}),
  // 손가방 바구니 — 손잡이 기둥 사이에 낀 등판과 그 앞으로 나온 철망(앞 · 옆 · 바닥)
  ...(()=>{const up=y=>-.345-.11*(y-.186)/.835,yb=.705,yt=.875,zf=-.2,x=.258,zb=up(yb),zt=up(yt); // up: 기둥의 가운데 선
   return [box(0,.79,up(.79),.54,.2,.008,INOX,{finish:'paint',rotate:[-.131,0,0]}),
    tube([[-x,yt,zt],[x,yt,zt],[x,yt,zf],[-x,yt,zf]],.008,STEEL,{finish:'steel',closed:true,bend:.02}),tube([[-x,yb,zb],[x,yb,zb],[x,yb,zf],[-x,yb,zf]],.006,STEEL,{finish:'steel',closed:true,bend:.015}),
    wireMesh([[-x,yb,zf],[x,yb,zf],[x,yt,zf],[-x,yt,zf]],7,2),wireMesh([[-x,yb,zb],[x,yb,zb],[x,yb,zf],[-x,yb,zf]],7,3),
    ...[-1,1].map(sx=>wireMesh([[sx*x,yb,zb],[sx*x,yb,zf],[sx*x,yt,zf],[sx*x,yt,zt]],3,2))];})(),
  // 큰 여행 가방과 그 위의 손가방
  soft(0,.482,.1,.46,.58,.28,'#55708a',{radius:.04,finish:'satin',objectType:'luggage'}),box(0,.482,.1,.466,.586,.014,'#3e556b',{finish:'matte'}),
  soft(0,.872,.1,.4,.2,.26,'#b98a5a',{radius:.075,finish:'leather',objectType:'luggage'}),tube([[-.09,.955,.1],[-.06,1,.1],[.06,1,.1],[.09,.955,.1]],.007,'#7d5a36',{bend:.03,finish:'leather'})],
 // 병이 진열된 바 선반 1.8 × 1.975 × 0.34 — 몸통은 짙은 호두색(더 짙으면 그늘에서 검은 판이 된다), 문과 선반은 그보다 한 단계 밝다
 'bottle-shelf':(()=>{const D={objectType:'drink'},dark='#584740',mid='#665046',lite='#7a5e50',W={finish:'wood'},
   kinds=[[.036,.3,'#3f5d45'],[.042,.24,'#a8734f'],[.034,.28,'#c7a45a'],[.04,.22,'#55708a'],[.038,.26,'#8a4f4a'],[.036,.29,'#5f8a52'],[.044,.21,'#d9c7a0'],[.035,.27,'#7fa3b5']],
   row=(y,xs,shift,max=.31)=>xs.map((x,i)=>{const [r,h,m]=kinds[(i*3+shift)%kinds.length];return bottle(x,y,i%2?.05:.015,r,Math.min(h,max),m,D);}),xs=[-.77,-.55,-.33,-.11,.11,.33,.55,.77];
  return [box(0,.95,-.155,1.74,1.9,.03,dark,W),box(-.885,.95,0,.03,1.9,.34,dark,W),box(.885,.95,0,.03,1.9,.34,dark,W),
   box(0,.04,-.01,1.74,.08,.26,'#231d1c'),box(0,.485,-.005,1.74,.81,.29,mid,W),
   ...[-.6525,-.2175,.2175,.6525].flatMap((x,i)=>[box(x,.485,.149,.427,.8,.018,lite,W),cyl(x+(i%2?-.17:.17),.6,.164,.012,.014,BRASS,{rotate:[PI/2,0,0],finish:'steel'})]),
   box(0,.9125,.015,1.74,.045,.31,'#2a2423',{finish:'gloss'}),...[1.315,1.695].map(y=>box(0,y-.0125,.005,1.74,.025,.29,lite,W)),
   ...row(.935,[-.77,-.6,-.43,-.26,-.09],0),...[.2,.31,.42,.53,.64].flatMap(x=>[-.03,.07].map(z=>cyl(x,.98,z,.03,.09,'#d6e3e8',{top:1.15,finish:'gloss'}))),
   ...row(1.315,xs,1),...row(1.695,xs,2,.28)];})(),
 // 식판을 쌓아 둔 퇴식 선반 0.88 × 1.55 × 0.52
 'tray-return':(()=>{const tray=(y,i,dx=0,yaw=0)=>slab(dx,R(y+.011+i*.022),i%2?.006:-.004,.5,.022,.36,i%2?'#b8956a':'#c9a878',{r:.035,finish:'satin',...(yaw?{rotate:[0,yaw,0]}:{})}),W={finish:'ceramic'};
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.385,sz*.228,{r:.04}))),
   ...[-1,1].map(sx=>tube([[sx*.42,.113,-.245],[sx*.42,1.536,-.245],[sx*.42,1.536,.245],[sx*.42,.113,.245]],.014,STEEL,{finish:'steel',bend:.05})),
   ...[-1,1].map(sz=>tube([[-.42,.113,sz*.245],[.42,.113,sz*.245]],.013,STEEL,{finish:'steel'})),
   ...[.3,.65,1,1.35].map(y=>box(0,y-.0125,0,.86,.025,.52,INOX,{finish:'paint'})),
   ...[0,1,2,3].map(i=>tray(.3,i,-.12,i===3?.05:0)),cyl(.27,.345,.05,.04,.09,'#f4f1e8',W),cyl(.27,.42,.05,.04,.06,'#f4f1e8',W),
   ...[0,1].map(i=>tray(.65,i,.1)),lathe(.02,.694,.04,[[.03,0],[.075,.05],[.07,.05],[.028,.008],[0,.008]],'#f4f1e8',W),disc(.24,.704,-.03,.09,.02,'#f4f1e8',W),cyl(-.3,.7,-.08,.036,.1,'#dfe6e8',W),
   ...[0,1].map(i=>tray(1,i,-.1,i?-.04:0)),...[[-.2,.02,.13],[-.08,-.05,.085],[.04,.06,.085]].map(([x,z,h])=>cyl(x,R(1.044+h/2),z,.038,h,'#f4f1e8',W)),disc(.3,1.012,0,.085,.024,'#f4f1e8',W),
   ...[0,1,2].map(i=>tray(1.35,i,0,i===2?.06:0))];})(),
 // 상품이 가득한 양면 진열대 1.8 × 1.645 × 0.9
 'gondola-shelf':(()=>{const M={objectType:'merchandise'},white='#e6e1d6',
   deck=y=>ext('x',[[-.45,y-.034],[-.45,y],[.45,y],[.45,y-.034],[.442,y-.034],[.442,y-.022],[-.442,y-.022],[-.442,y-.034]],1.74,white,{at:0,finish:'satin'}),
   pack=(y,list)=>{let x=-.84;return list.flatMap(([w,h,m])=>{const n=w>.27?3:2,each=(w-.012)/n,row=Array.from({length:n},(_,i)=>crate(R(x+.006+each*(i+.5)),R(y+h/2),0,R(each-.006),h,.8,m,{finish:'satin',...M}));x+=w;return row;});},
   bottles=(y,h,cols)=>[-1,1].flatMap(sz=>cols.map((m,i)=>bottle(R(-.72+i*.24),y,sz*.27,.04,h,m,{finish:'satin',...M})));
  return [box(0,.03,0,1.76,.06,.84,'#8f9698'),box(0,.09,0,1.8,.06,.9,white,{finish:'satin'}),box(0,.86,0,1.76,1.48,.03,white,{finish:'satin'}),
   ...[-1,1].map(sx=>box(sx*.885,.86,0,.03,1.48,.07,'#c4c9c8',{finish:'paint'})),box(0,1.6225,0,1.8,.045,.5,white,{finish:'satin'}),
   ...[.3125,.6725,1.0325,1.3925].map(deck),
   ...pack(.3125,[[.26,.2,'#c9573f'],[.3,.24,'#e9d9a8'],[.24,.18,'#55708a'],[.3,.25,'#e0a63f'],[.28,.2,'#6f9a5d'],[.3,.23,'#d98a8a']]),
   ...bottles(.6725,.23,['#e0a63f','#55708a','#6f9a5d','#8a5f8f','#c9573f','#e0a63f','#55708a']),
   ...pack(1.0325,[[.3,.23,'#6f9a5d'],[.24,.19,'#d98a8a'],[.3,.25,'#e9d9a8'],[.26,.2,'#55708a'],[.3,.24,'#c9573f'],[.28,.21,'#e0a63f']]),
   ...bottles(1.3925,.19,['#6f9a5d','#8a5f8f','#c9573f','#e0a63f','#55708a','#6f9a5d','#8a5f8f'])];})(),
 // 과일과 채소가 쌓인 청과 진열대 1.8 × 0.98 × 0.9
 'produce-stand':(()=>{const F={objectType:'food'},a=Math.atan2(.28,.9),c=Math.cos(a),s=Math.sin(a),mid=.692,
   put=(t,up)=>[R(mid-t*s+up*c),R(t*c+up*s)], // 기운 윗면 위의 점 — t 는 앞으로 내려간 거리, up 은 면에서 뜬 높이 → [y, z]
   tray=(x,t,fill)=>{const [y,z]=put(t,.05),[yb,zb]=put(t,.04);return [ext('y',roundRect(.56,.4,.012,x,z,2),.1,'wood',{at:y,holes:[roundRect(.53,.37,.006,0,0,2)],rotate:[a,0,0]}),crate(x,yb,zb,.53,.06,.37,fill,{rotate:[a,0,0],finish:'matte'})];},
   heap=(x,t,m,r,spots,o={})=>spots.map(([dx,dt],i)=>{const [y,z]=put(t+dt,.07+r*.55+(i%2)*.008);return ball(R(x+dx),y,z,R(r*(o.long||1)),R(r*(o.flat||.94)),r,m,{finish:'satin',...(i%3===2?{tone:-.1}:{}),...F});}),
   six=[[-.17,-.09],[0,-.085],[.17,-.09],[-.17,.085],[0,.09],[.17,.085]],four=[[-.13,-.08],[.13,-.085],[-.125,.09],[.135,.085]],five=[[-.16,-.09],[.02,-.1],[.175,-.075],[-.09,.085],[.1,.09]];
  return [box(0,.03,0,1.74,.06,.84,'#3d4447'),ext('x',[[-.45,.06],[.45,.06],[.45,mid-.45*Math.tan(a)],[-.45,mid+.45*Math.tan(a)]].map(p=>p.map(R)),1.8,'#b99a6e',{at:0,finish:'wood',bevel:.004}),
   ...[-.6,0,.6].flatMap((x,i)=>[...tray(x,-.21,['#8e3f2f','#a8792c','#5d7a3e'][i]),...tray(x,.21,['#b06a3a','#66803f','#a89433'][i])]),
   ...heap(-.6,-.21,'#c9573f',.072,six),...heap(-.6,.21,'#e58a4f',.072,six),
   ...heap(0,-.21,'#e0a63f',.078,four,{long:1.35}),...heap(0,.21,'#8fae5a',.07,six),
   ...heap(.6,-.21,'#7a9a4e',.088,five,{flat:.86}),...heap(.6,.21,'#d9c04f',.062,six,{long:1.25})];})(),
 // 상품이 담긴 쇼핑 카트 0.56 × 0.998 × 0.948 — 철망 바구니의 뒷모서리가 뒤로 기운 손잡이 기둥에 붙어 있다(뒷면은 기둥 사이의 문)
 'shopping-cart':(()=>{const M={objectType:'merchandise'},S={finish:'steel'},
   post=y=>[.22+.035*(y-.13)/.845,y,-.39-.062*(y-.13)/.845], // 손잡이 기둥 위의 점
   L=([x,y,z])=>[-x,y,z],B0=post(.52),B1=post(.9),F0=[.205,.6,.46],F1=[.215,.87,.465], // 바구니 귀퉁이(오른쪽) — 뒤 아래 · 뒤 위 · 앞 아래 · 앞 위
   gate=y=>post(y)[2]+.008; // 뒷문 안쪽에 붙는 유아 좌석 판의 가운데
  return [...[-1,1].flatMap(sx=>[...swivel(sx*.22,-.38,{r:.05,dir:'z',trail:-.012}),...swivel(sx*.17,.37,{r:.05,dir:'z',trail:-.012})]),
   tube([[-.255,.975,-.452],[-.22,.13,-.39],[-.17,.13,.385],[.17,.13,.385],[.22,.13,-.39],[.255,.975,-.452]],.011,STEEL,{...S,bend:.06}),
   cyl(0,.98,-.455,.018,.556,'#c9573f',{rotate:[0,0,PI/2],finish:'satin'}),
   // 철망 바구니 — 위아래 테와 앞 모서리 살, 그 사이를 메운 격자(옆 · 앞 · 뒷문 · 바닥)
   tube([L(B1),B1,F1,L(F1)],.009,STEEL,{...S,closed:true,bend:.02}),tube([L(B0),B0,F0,L(F0)],.007,STEEL,{...S,closed:true,bend:.015}),
   ...[F0,L(F0)].map((p,i)=>tube([p,i?L(F1):F1],.006,STEEL,S)),
   wireMesh([B0,F0,F1,B1],13,3),wireMesh([L(B0),L(F0),L(F1),L(B1)],13,3),
   wireMesh([L(F0),F0,F1,L(F1)],6,3),wireMesh([L(B0),B0,B1,L(B1)],7,3),wireMesh([L(B0),B0,F0,L(F0)],6,13),
   box(0,.8,gate(.8),.34,.12,.012,'#c9573f',{finish:'satin',rotate:[-.0735,0,0]}),
   crate(-.1,.69,.16,.2,.24,.13,'#e0a63f',{finish:'satin',rotate:[0,.25,0],...M}),crate(.11,.645,-.12,.18,.2,.22,'#55708a',{finish:'satin',rotate:[0,-.15,0],...M}),
   bottle(.1,.58,.29,.04,.3,'#6f9a5d',M),ball(-.11,.6,-.17,.065,.06,.065,'#c9573f',{finish:'satin',...M}),ball(-.02,.605,-.05,.06,.055,.06,'#e58a4f',{finish:'satin',...M}),
   soft(-.13,.638,.33,.14,.1,.2,'#e9d9a8',{radius:.03,round:2,...M})];})(),
 // 엽서와 인형이 걸린 기념품 진열대 0.6 × 1.85 × 0.6
 'souvenir-stand':(()=>{const M={objectType:'merchandise'},at=(deg,r)=>[R(Math.sin(deg*PI/180)*r),R(Math.cos(deg*PI/180)*r)],
   card=(y,deg,m)=>{const [x,z]=at(deg,.212);return crate(x,R(y+.0755),z,.105,.15,.012,m,{rotate:aim(deg,-12),finish:'matte',...M});},
   doll=(y,deg,m)=>{const [x,z]=at(deg,.2);return [ball(x,R(y+.05),z,.046,.05,.042,m,{finish:'fabric',...M}),ball(x,R(y+.12),z,.035,.033,.035,m,{finish:'fabric',...M})];},
   mug=(y,deg,m)=>{const [x,z]=at(deg,.2),[hx,hz]=at(deg+90,.2);return [cyl(x,R(y+.045),z,.036,.09,m,{finish:'ceramic',...M}),crate(R(x+hx*.22),R(y+.045),R(z+hz*.22),.022,.05,.012,m,{rotate:[0,deg*PI/180,0],finish:'ceramic',...M})];};
  return [lathe(0,0,0,[[0,0],[.285,0],[.3,.015],[.3,.035],[.26,.055],[.06,.07],[.03,.1],[0,.1]],'#56636b',{finish:'paint'}),cyl(0,.9,0,.02,1.68,STEEL,{finish:'steel'}),ball(0,1.785,0,.065,.065,.065,'#e0a63f',{finish:'satin'}),
   ...[.5,.9,1.3].map(y=>disc(0,y,0,.27,.016,'#e6e1d6',{finish:'satin'})),
   ...[30,150,270].flatMap((d,i)=>mug(.508,d,['#f1ece0','#7fa8c9','#d98a8a'][i])),...[90,210,330].flatMap((d,i)=>doll(.508,d,['#e0a63f','#d98a8a','#7fa8c9'][i])),
   ...[30,150,270].flatMap((d,i)=>doll(.908,d,['#d98a8a','#7fa8c9','#e0a63f'][i])),...[90,210,330].map((d,i)=>card(.908,d,['#55708a','#6f9a5d','#c9573f'][i])),
   ...[0,60,120,180,240,300].map((d,i)=>card(1.308,d,['#c9573f','#55708a','#e9d9a8','#6f9a5d','#e0a63f','#8a5f8f'][i])),
   tube(arc(0,0,.238,0,360,16).slice(0,-1).map(([x,z])=>[x,1.37,z]),.004,STEEL,{finish:'steel',closed:true,bend:.05})];})(),
 // 컵라면과 과자가 진열된 스낵 선반 1.03 × 1.5 × 0.38
 'snack-shelf':(()=>{const M={objectType:'merchandise'},white='#e6e1d6',
   deck=y=>ext('x',[[-.172,y],[.188,y],[.188,y-.036],[.181,y-.036],[.181,y-.02],[-.172,y-.02]],.994,white,{at:0,finish:'satin'}),
   cup=(x,y,z,m,r=.046,h=.115)=>[cyl(x,R(y+h/2),z,r,h,m,{top:1.28,finish:'satin',...M}),cyl(x,R(y+h+.003),z,R(r*1.31),.006,'#f7f4ec',{finish:'matte',...M})],
   bag=(x,y,m)=>soft(x,R(y+.108),.03,.17,.07,.22,m,{radius:.033,crown:.014,round:2,rotate:[1.35,0,0],finish:'satin',...M});
  return [box(-.506,.75,0,.018,1.5,.38,white,{finish:'satin'}),box(.506,.75,0,.018,1.5,.38,white,{finish:'satin'}),box(0,.75,-.181,.994,1.5,.018,white,{finish:'satin'}),box(0,1.491,.009,.994,.018,.362,white,{finish:'satin'}),box(0,.05,-.01,.994,.1,.33,'#8f9698'),
   ...[.133,.492,.852,1.212].map(deck),
   // 맨 아래 — 음료, 둘째 — 컵라면, 셋째 — 과자 봉지, 넷째 — 사발면과 과자 상자
   ...[-.41,-.32,-.23,-.14,-.05].map((x,i)=>bottle(x,.133,.06,.034,.23,['#6f9a5d','#e0a63f','#55708a','#c9573f','#e9e4d6'][i],{finish:'satin',...M})),...[.08,.165,.25,.335,.42].map((x,i)=>cyl(x,.193,.07,.032,.12,['#c9573f','#55708a','#e0a63f','#6f9a5d','#c9573f'][i],{finish:'gloss',...M})),
   ...[-.38,-.19,0,.19,.38].flatMap((x,i)=>cup(x,.492,.05,['#e0a63f','#f3efe6','#c9573f','#e0a63f','#c9573f'][i])),
   ...[-.38,-.19,0,.19,.38].map((x,i)=>bag(x,.852,['#6f9a5d','#55708a','#e0a63f','#c9573f','#8a5f8f'][i])),
   ...[-.37,-.2,-.03].flatMap((x,i)=>cup(x,1.212,.04,['#c9573f','#e0a63f','#f3efe6'][i],.058,.075)),...[.16,.29,.42].map((x,i)=>crate(x,1.312,.04,.11,.2,.06,['#55708a','#e0a63f','#6f9a5d'][i],{finish:'satin',rotate:[-.12,0,0],...M}))];})(),
 // 수술 기구 트레이 스탠드 0.66 × 1.045 × 0.52
 'instrument-stand':(()=>{const I={objectType:'instrument'},S={finish:'steel'},tool=(x,z,len,yaw)=>crate(x,.9905,z,.014,.007,len,STEEL,{...S,rotate:[0,yaw,0],bevel:.002,...I});
  // 받침 관과 기둥은 한 단계 짙은 강철 — 밝은 바닥 위에서 가는 관이 묻히지 않게
  return [tube([[-.24,.081,.235],[.2,.081,.235],[.2,.081,-.12],[-.24,.081,-.12]],.014,STEEL,{...S,tone:-.2,bend:.06}),
   ...[[-.235,.235],[.19,.235],[.19,-.12],[-.235,-.12]].flatMap(([x,z])=>swivel(x,z,{r:.025,dir:'z'})),
   cyl(.2,.41,-.12,.02,.66,STEEL,{...S,tone:-.2}),cyl(.2,.85,-.12,.013,.23,STEEL,{...S,tone:-.2}),cyl(.2,.745,-.12,.027,.036,'#2e3438'),ball(.236,.745,-.12,.014,.014,.014,'#2e3438'),box(.2,.961,-.12,.12,.01,.12,STEEL,S),
   slab(0,.972,-.04,.66,.014,.44,INOX,{r:.04,finish:'paint'}),ext('y',roundRect(.66,.44,.04,0,-.04),.022,INOX,{at:.99,holes:[roundRect(.64,.42,.032)],finish:'paint'}),
   slab(0,.983,-.04,.6,.008,.38,'#bfdcd6',{r:.02,finish:'fabric'}),
   ...[[-.23,-.03,.17,.05],[-.17,-.02,.19,-.04],[-.11,-.03,.16,.03],[-.05,-.02,.18,-.06],[.01,-.03,.15,.02]].map(t=>tool(...t)),
   lathe(.19,.987,.03,[[.03,0],[.056,.058],[.051,.058],[.027,.006],[0,.006]],STEEL,{...S,...I}),soft(.17,.997,-.16,.14,.02,.1,'#f7f4ec',{radius:.008,round:2,...I})];})(),
 // 미용 도구 트롤리 0.42 × 0.965 × 0.36
 'salon-trolley':(()=>{const T={objectType:'tool'},dark='#2e3438',
   tray=y=>[slab(0,R(y-.005),0,.42,.01,.36,dark,{r:.03,finish:'satin'}),ext('y',roundRect(.42,.36,.03),.05,dark,{at:R(y+.025),holes:[roundRect(.402,.342,.022)],finish:'satin'})];
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.17,sz*.14,{r:.03,trail:-.006}))),
   ...[-1,1].flatMap(sx=>[-1,1].map(sz=>tube([[sx*.186,.08,sz*.156],[sx*.186,.85,sz*.156]],.009,dark,{finish:'paint'}))),
   ...tray(.2),...tray(.5),...tray(.8),
   // 위 — 분무기 · 약제 병 · 빗, 가운데 — 수건, 아래 — 롤과 드라이어
   lathe(-.1,.8,.02,[[.032,0],[.036,.015],[.036,.085],[.013,.118],[.013,.135],[0,.135]],'#7fa8c9',{finish:'gloss',...T}),box(-.1,.95,.034,.024,.03,.065,'#f1ece0',{finish:'satin',...T}),
   bottle(.08,.8,-.06,.03,.13,'#d98a8a',T),crate(.06,.807,.09,.17,.012,.032,'#f1ece0',{finish:'satin',rotate:[0,.2,0],...T}),
   soft(-.02,.535,0,.27,.07,.2,'#f7f4ec',{radius:.025,round:2,...T}),soft(-.01,.595,.005,.25,.05,.19,'#e8d3cb',{radius:.02,round:2,...T}),
   ...[[-.13,-.08,'#d98a8a'],[-.06,-.09,'#c9a878'],[-.14,0,'#c9a878'],[-.07,.0,'#d98a8a'],[-.12,.08,'#7fa8c9']].map(([x,z,m])=>cyl(x,.24,z,.028,.08,m,{finish:'matte',...T})),
   cyl(.09,.238,.06,.036,.13,'#d98a8a',{rotate:[0,0,PI/2],finish:'satin',...T}),cyl(.005,.238,.06,.027,.04,dark,{rotate:[0,0,PI/2],...T}),crate(.12,.222,-.02,.034,.034,.13,dark,{finish:'satin',...T})];})(),
 // 말아 둔 수건이 쌓인 선반 0.92 × 1.715 × 0.4
 'towel-shelf':(()=>{const W='#f7f4ec',G='#c9e0dc',B='#e9d7c0',
   roll=(x,y,m,r=.07)=>lathe(x,R(y+r),-.15,[[r,0],[r,.3],[R(r-.016),.316],[0,.316]],m,{rotate:[PI/2,0,0],finish:'fabric',objectType:'towel'}),
   tier=(y,low,high)=>{const x0=-(low.length-1)*.075;return [...low.map((m,i)=>roll(R(x0+i*.15),y,m)),...high.map(([i,m])=>roll(R(x0+i*.15+.075),y+.118,m))];};
  return [box(-.44,.8425,-.005,.02,1.685,.37,'wood'),box(.44,.8425,-.005,.02,1.685,.37,'wood'),slab(0,1.7,0,.92,.03,.4,'wood',{r:.008}),box(0,.8425,-.183,.86,1.685,.012,'wood',{tone:-.1}),box(0,.045,-.02,.86,.09,.31,'#3d4447'),
   ...[.115,.515,.915,1.315].map(y=>box(0,y-.011,-.004,.86,.022,.36,'wood')),
   ...tier(.115,[W,G,W,B,W],[[0,W],[2,G]]),...tier(.515,[G,B,W,W],[[0,W],[1,G],[2,W]]),...tier(.915,[B,W,G,W,B],[[1,W],[2,B],[3,W]]),...tier(1.315,[W,W,G,B],[[0,B],[2,W]])];})(),
 // 공이 담긴 보관 카트 0.8 × 0.85 × 0.58
 'ball-cart':(()=>{const frame='#6c777c',P={finish:'paint'},loop=(y,r=.012)=>tube([[-.385,y,-.275],[.385,y,-.275],[.385,y,.275],[-.385,y,.275]],r,frame,{...P,closed:true,bend:.035}),
   // 공 — 농구공(O)은 이음 줄 두 바퀴, 배구공(V)은 한 바퀴. 공마다 다르게 돌려 놓는다
   seam=(x,y,z,turn,tilt,m)=>{const c=Math.cos(turn),s=Math.sin(turn),ct=Math.cos(tilt),st=Math.sin(tilt);
     return tube(Array.from({length:24},(_,i)=>{const t=i*PI/12,u=Math.cos(t)*.1212,v=Math.sin(t)*.1212;return [x+u*c+v*st*s,y+v*ct,z-u*s+v*st*c];}),.0035,m,{closed:true,bend:0,radial:6,finish:'rubber',objectType:'ball'});},
   ballAt=(x,y,z,m,turn=0)=>[ball(x,y,z,.12,.12,.12,m,{finish:'rubber',objectType:'ball'}),...(m===O?[seam(x,y,z,turn,.35,'#3b2a22'),seam(x,y,z,turn+PI/2,-.5,'#3b2a22')]:[seam(x,y,z,turn,.6,'#c9c2b0')])],O='#e2702f',V='#f1ece0';
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.36,sz*.255,{r:.04}))),
   ...[-1,1].flatMap(sx=>[-1,1].map(sz=>tube([[sx*.385,.1,sz*.275],[sx*.385,.838,sz*.275]],.012,frame,P))),
   loop(.3),loop(.57,.008),loop(.838),box(0,.297,0,.76,.01,.54,'#8d979c',P),
   ...ballAt(-.25,.422,-.13,O,.4),...ballAt(0,.422,-.135,V,1.1),...ballAt(.25,.422,-.13,O,2),...ballAt(-.24,.422,.135,V,.2),...ballAt(.01,.422,.13,O,1.3),...ballAt(.255,.422,.135,O,.7),
   ...ballAt(-.125,.578,0,O,2.6),...ballAt(.13,.578,0,V,1.8)];})(),
 // 그림을 건 수장고 보관 랙 2 × 2.19 × 0.9
 'painting-rack':(()=>{const A={objectType:'artwork'},steel='#6c777c',P={finish:'paint'},rect=(w,h,cx=0,cy=0)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]],
   // 액자 — 테(가운데가 뚫린 틀)와 그 안을 채운 그림. 그림은 테보다 2 mm 앞에 둔다(구멍을 모르는 건물 화면에서도 그림이 보이게). side 는 걸린 면(앞 1 · 뒤 -1), band · dot 은 그림 속의 띠와 원
   work=(x,y,z,w,h,frame,paint,{side=1,b=.035,band,dot}={})=>[ext('z',rect(w,h,x,y),.03,frame,{at:R(z+side*.02),holes:[rect(w-2*b,h-2*b)],finish:'wood',bevel:.003,...A}),crate(x,y,R(z+side*.031),R(w-2*b+.006),R(h-2*b+.006),.012,paint,{finish:'matte',...A}),
     ...(band?[crate(x,R(y-(h-2*b)*.3),R(z+side*.0325),R(w-2*b+.004),R((h-2*b)*.4),.012,band,{finish:'matte',...A})]:[]),
     ...(dot?[cyl(R(x+w*.12),R(y+h*.1),R(z+side*.0335),R(Math.min(w,h)*.17),.012,dot,{rotate:[PI/2,0,0],finish:'matte',...A})]:[])],
   panel=(xc,z)=>[tube([[xc-.76,.054,z],[xc-.76,2.126,z],[xc+.76,2.126,z],[xc+.76,.054,z]],.014,steel,{...P,closed:true,bend:.03}),box(xc,1.09,z,1.5,2.05,.006,'grille'),
     tube([[xc+.772,.95,z],[xc+.812,.95,z],[xc+.812,1.25,z],[xc+.772,1.25,z]],.008,STEEL,{finish:'steel',bend:.02})],
   dark='#5a4238',gold='#b8975a',black='#2e2a28',pale='#c9b08a';
  return [...[-1,1].flatMap(sx=>[...[-1,1].map(sz=>crate(sx*.975,1.095,sz*.425,.05,2.19,.05,steel,P)),crate(sx*.975,.02,0,.05,.04,.8,steel,P),crate(sx*.975,2.16,0,.05,.06,.8,steel,P)]),
   ...[-1,1].map(sz=>crate(0,2.16,sz*.425,1.9,.06,.05,steel,P)),...[-.3,0,.3].flatMap(z=>[crate(0,.02,z,1.9,.04,.05,'#59636a',P),crate(0,2.165,z,1.9,.05,.04,'#59636a',P)]),
   ...panel(-.16,-.3),...panel(.16,0),...panel(-.16,.3),
   // 앞 판
   ...work(-.52,1.45,.3,.62,.74,dark,'#7f9d86',{band:'#5c7f63'}),...work(.2,1.5,.3,.52,.52,gold,'#e3c58a',{dot:'#c9573f'}),...work(-.42,.62,.3,.74,.5,black,'#8fa3b8',{band:'#55708a'}),...work(.3,.58,.3,.42,.44,pale,'#d9cdb4',{dot:'#55708a'}),
   // 가운데 판(끌려 나온 판)
   ...work(-.18,1.42,0,.6,.72,gold,'#c9573f'),...work(.6,1.46,0,.5,.56,dark,'#e3c58a',{band:'#6f9a5d'}),...work(-.12,.6,0,.7,.48,pale,'#e0a63f'),...work(.64,.6,0,.4,.5,black,'#d9cdb4',{dot:'#8a5f8f'}),
   // 뒤 판 — 앞뒤로 건다
   ...work(-.5,1.42,-.3,.6,.7,dark,'#55708a'),...work(.22,1.36,-.3,.5,.5,black,'#c9573f'),...work(-.42,.6,-.3,.7,.5,gold,'#6f9a5d'),
   ...work(-.5,1.4,-.3,.66,.6,pale,'#b8a3c4',{side:-1,band:'#8a5f8f'}),...work(.2,1.3,-.3,.46,.62,dark,'#e3c58a',{side:-1,dot:'#d9772f'}),...work(-.14,.56,-.3,.8,.5,black,'#8fb3c6',{side:-1,band:'#d9cdb4'})];})(),
 // 작품 운송용 나무 상자 더미 1.43 × 1.3 × 0.814
 'art-crate-stack':(()=>{const ply='#c6a877',bat='#a8875c',W={finish:'wood'},rect=(w,h,cx=0,cy=0)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]],
   // 합판 몸통에 면마다 테두리 각재를 두른 운송 상자 — w · d 는 각재까지 넣은 바깥 치수
   chest=(x,y0,z,w,h,d,{b=.09,t=.018,mid=0}={})=>[crate(x,R(y0+h/2),z,R(w-2*t),h,R(d-2*t),ply,W),
     ...[-1,1].map(s=>ext('z',rect(w,h,x,y0+h/2),t,bat,{at:R(z+s*(d/2-t/2)),holes:[rect(w-2*b,h-2*b)],...W})),
     ...[-1,1].map(s=>ext('x',rect(d-2*t,h,z,y0+h/2),t,bat,{at:R(x+s*(w/2-t/2)),holes:[rect(d-2*t-2*b,h-2*b)],...W})),
     ...Array.from({length:mid},(_,i)=>crate(R(x-w/2+(i+1)*w/(mid+1)),R(y0+h/2),R(z+d/2-t/2),b,R(h-2*b),t,bat,W))];
  return [...[-.47,.44].map(x=>crate(x,.03,0,.11,.06,.76,bat,{...W,tone:-.15})),...chest(-.015,.06,0,1.4,.74,.8,{mid:1}),
   box(.33,.46,.3835,.3,.19,.003,'#f1ece0',{finish:'matte'}),
   ...chest(-.265,.8,-.05,.8,.5,.6,{b:.07}),
   crate(.465,.95,.1,.5,.3,.4,'#cfb284',W),...[-.13,.13].map(dx=>crate(.465+dx,.95,.1,.022,.306,.406,'#3d4447',{finish:'matte'}))];})(),
 // 상자가 지나가는 롤러 컨베이어 2.4 × 1.145 × 0.65
 'roller-conveyor':(()=>{const frame='#6c777c',P={finish:'paint'},
   stand=x=>ext('x',[[-.325,0],[-.265,0],[-.275,.03],[-.275,.24],[.275,.24],[.275,.03],[.265,0],[.325,0],[.325,.02],[.315,.03],[.315,.66],[.275,.66],[.275,.28],[-.275,.28],[-.275,.66],[-.315,.66],[-.315,.03],[-.325,.02]],.05,frame,{at:x,...P});
  return [stand(-1),stand(0),stand(1),...[-1,1].map(sz=>box(0,.7,sz*.3,2.4,.08,.04,frame,P)),
   ...Array.from({length:23},(_,i)=>cyl(R(-1.1+i*.1),.715,0,.03,.56,STEEL,{rotate:[PI/2,0,0],finish:'steel'})),
   ...carton(-.7,.745,0,.42,.32,.36,{yaw:.05}),...carton(.02,.745,.01,.36,.24,.3,{tone:.1,yaw:-.1,along:'x'}),...carton(.74,.745,0,.44,.398,.38,{tone:-.06})];})(),
 // 택배 상자를 실은 롤 케이지 0.8 × 1.66 × 0.72 — 강관 틀 세 면에 철망을 메웠다(앞은 트이고 묶는 띠 둘)
 'roll-cage':(()=>{const S={finish:'steel'},y0=.18,y1=1.642,
   side=sx=>[tube([[sx*.388,.18,-.34],[sx*.388,1.648,-.34],[sx*.388,1.648,.34],[sx*.388,.18,.34]],.012,STEEL,{...S,bend:.05}),
     wireMesh([[sx*.388,y0,-.334],[sx*.388,y0,.334],[sx*.388,y1,.334],[sx*.388,y1,-.334]],7,9)];
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.33,sz*.29,{r:.06,dir:'z',trail:-.012}))),box(0,.16,0,.8,.04,.72,'#6c777c',{finish:'paint'}),
   ...side(-1),...side(1),
   tube([[-.36,.18,-.348],[-.36,1.648,-.348],[.36,1.648,-.348],[.36,.18,-.348]],.012,STEEL,{...S,bend:.05}),wireMesh([[-.354,y0,-.348],[.354,y0,-.348],[.354,y1,-.348],[-.354,y1,-.348]],7,9),
   ...[.72,1.2].map(y=>box(0,y,.34,.776,.03,.004,'#2e3438',{finish:'matte'})),
   ...carton(-.185,.18,0,.37,.42,.56),...carton(.195,.18,0,.36,.22,.5,{tone:.1}),...carton(.195,.4,0,.36,.2,.46,{tone:-.06,along:'x'}),
   ...carton(0,.6,-.02,.7,.36,.52,{tone:.05,along:'x'}),...carton(-.16,.96,0,.4,.3,.44,{tone:-.04}),...carton(.21,.96,.02,.3,.22,.36,{tone:.14,yaw:.15})];})(),
 // 수동 핸드 팔레트 트럭 0.56 × 1.2 × 1.438
 'pallet-jack':(()=>{const body='#e2702f',P={finish:'paint'},dark='#2e3438',
   fork=x=>ext('x',[[-.47,.04],[.63,.04],[.7,.05],[.719,.062],[.719,.07],[.69,.085],[-.47,.085]],.16,body,{at:x,bevel:.006,...P});
  return [fork(-.2),fork(.2),...[-.2,.2].map(x=>cyl(x,.04,.6,.04,.075,'#33393c',{rotate:[0,0,PI/2],finish:'rubber'})),
   box(0,.12,-.5,.56,.16,.1,body,P),box(0,.27,-.535,.22,.2,.13,body,P),cyl(0,.4,-.55,.038,.2,STEEL,{finish:'steel'}),box(0,.5,-.56,.1,.05,.09,dark,P),
   ...[-1,1].flatMap(sx=>wheel(sx*.075,.09,-.6,.09,{width:.055,axis:'x',hub:body})),box(0,.13,-.6,.05,.12,.05,dark,P),
   tube([[0,.5,-.575],[0,1.06,-.682]],.017,dark,P),tube([[-.13,1.04,-.678],[-.13,1.186,-.706],[.13,1.186,-.706],[.13,1.04,-.678]],.013,dark,{...P,closed:true,bend:.05})];})(),
 // 공구함이 올려진 정비 카트 0.84 × 1.11 × 0.54
 'tool-cart':(()=>{const T={objectType:'tool'},red='#c9573f',P={finish:'paint'},dark='#2e3438',box2='#3f4d55';
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(.015+sx*.31,sz*.2,{r:.06,trail:-.012}))),
   box(.015,.5,-.012,.77,.72,.476,red,P),
   ...[[.79,.09],[.69,.09],[.575,.12],[.44,.13],[.27,.19]].flatMap(([y,h])=>[crate(.015,y,.232,.74,R(h-.008),.016,red,{...P,tone:.07}),crate(.015,R(y+h/2-.022),.243,.71,.018,.012,INOX,{finish:'steel'})]),
   box(0,.875,0,.84,.03,.54,dark,{finish:'rubber'}),tube([[-.368,.78,-.17],[-.406,.78,-.17],[-.406,.78,.17],[-.368,.78,.17]],.011,STEEL,{finish:'steel',bend:.025}),
   // 공구함과 손공구
   box(-.15,.965,-.02,.4,.15,.22,box2,{...P,...T}),box(-.15,1.06,-.02,.41,.04,.23,box2,{...P,tone:.12,...T}),...[-.26,-.04].map(x=>crate(x,1.03,.094,.03,.045,.008,STEEL,{finish:'steel',...T})),
   tube([[-.22,1.08,-.02],[-.21,1.1,-.02],[-.09,1.1,-.02],[-.08,1.08,-.02]],.008,dark,{bend:.012,...T}),
   crate(.2,.897,.11,.24,.012,.028,STEEL,{finish:'steel',rotate:[0,.3,0],...T}),crate(.27,.896,.02,.17,.01,.022,STEEL,{finish:'steel',rotate:[0,-.5,0],...T}),
   crate(.24,.906,-.09,.26,.03,.05,'#e0a63f',{finish:'satin',rotate:[0,-.12,0],...T}),
   cyl(.13,.903,-.19,.013,.09,red,{rotate:[0,0,PI/2],finish:'satin',...T}),cyl(.22,.9,-.19,.004,.1,STEEL,{rotate:[0,0,PI/2],finish:'steel',...T})];})(),
 // 케이블이 감긴 목재 드럼 0.7 × 0.9 × 0.9 — 원판은 가로로 댄 널 다섯 장(결이 널을 따라 곧게 흐르고 널 사이에 홈이 진다), 케이블은 두 원판 사이를 꽉 채워 감겼다
 'cable-drum':(()=>{const lay=[0,0,PI/2],iron='#6c777c',r=.45,deg=y=>Math.asin(Math.max(-1,Math.min(1,y/r)))*180/PI,
   board=(x,i)=>{const a0=deg(-r+i*.18),a1=deg(-r+(i+1)*.18),n=Math.max(4,Math.ceil((a1-a0)/6));
     return ext('x',[...arc(0,r,r,a0,a1,n),...arc(0,r,r,180-a1,180-a0,n)].filter((p,k,all)=>{const q=all[(k||all.length)-1];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-4;}),.045,'#b99a6e',{at:x,finish:'wood',bevel:.004,tone:[0,-.07,.05,-.04,.07][i]});},
   flange=x=>[0,1,2,3,4].map(i=>board(x,i)),h0=-.2385,pitch=.0477,
   coil=[[.305,h0],...Array.from({length:10},(_,i)=>[[.33,h0+(i+.5)*pitch],[.305,h0+(i+1)*pitch]]).flat()];
  return [...flange(-.26),...flange(.26),lathe(0,.45,0,coil,DARK,{rotate:lay,finish:'rubber'}),
   cyl(0,.45,0,.04,.62,iron,{rotate:lay,finish:'paint'}),...[-1,1].map(sx=>cyl(sx*.288,.45,0,.09,.012,iron,{rotate:lay,finish:'paint'})),
   ...[0,1,2,3,4,5].map(i=>cyl(0,R(.45+Math.sin(i*PI/3+.3)*.2),R(Math.cos(i*PI/3+.3)*.2),.009,.592,STEEL,{rotate:lay,finish:'steel'})),
   tube([[.14,.72,.2],[.15,.55,.34],[.16,.3,.37],[.17,.1,.355]],.014,DARK,{bend:.12,finish:'rubber'}),
   ext('x',[[.08,0],[.27,0],[.27,.069]],.7,'#b08d5e',{at:0,finish:'wood'}),ext('x',[[-.08,0],[-.27,.069],[-.27,0]],.7,'#b08d5e',{at:0,finish:'wood'})];})(),
 // 하우스키핑 카트 1.055 × 1.19 × 0.5
 'housekeeping-cart':(()=>{const body='#8b979c',deck='#a9b4b8',P={finish:'satin'},S={finish:'steel'},
   fold=(x,y,i,m,h=.062)=>soft(R(x+(i%2?.004:-.003)),R(y+h/2+i*(h+.002)),i%2?.004:-.004,.205,h,.38,m,{radius:.022,round:2,finish:'fabric'}),
   pile=(x,y,cols)=>cols.map((m,i)=>fold(x,y,i,m));
  return [...[[-.41,-.18],[-.41,.18],[.45,-.18],[.45,.18]].flatMap(([x,z])=>swivel(x,z,{r:.06,trail:-.012})),
   box(.0275,.16,0,1,.04,.5,body,P),box(-.2325,.5725,0,.03,.785,.5,body,P),box(.5125,.5725,0,.03,.785,.5,body,P),box(.14,.5,0,.715,.03,.5,deck,P),box(.14,.98,0,.775,.03,.5,deck,P),
   ext('y',roundRect(.775,.5,.02,.14,0,3),.04,body,{at:1.015,holes:[roundRect(.751,.476,.012,0,0,3)],...P}),
   // 접은 수건과 리넨
   ...pile(-.1,.18,['#f7f4ec','#dbe5e4','#f7f4ec']),...pile(.14,.18,['#dbe5e4','#f7f4ec','#f7f4ec']),...pile(.38,.18,['#f7f4ec','#f7f4ec','#dbe5e4']),
   ...pile(-.1,.515,['#a8bcc0','#f7f4ec']),...pile(.14,.515,['#f7f4ec','#efe9dc']),...pile(.38,.515,['#efe9dc','#a8bcc0']),
   // 위 — 세제 병 · 휴지 상자 · 두루마리
   ...[-.09,.03,.15].flatMap((x,i)=>spray(x,.995,-.12,['#5f8a52','#55708a','#e0a63f'][i],.8)),box(.35,1.055,-.02,.24,.12,.28,'#efe9dc',{finish:'matte'}),
   ...[-.05,.07].map(x=>cyl(x,1.05,.12,.055,.11,'#f7f4ec',{finish:'matte'})),
   // 리넨 자루와 손잡이 틀
   soft(-.37,.58,0,.215,.8,.42,'#d8c7a4',{radius:.06,belly:.014,finish:'fabric'}),soft(-.37,.985,0,.17,.07,.33,'#f7f4ec',{radius:.03,crown:.02,round:2,finish:'fabric'}),
   tube([[-.513,.985,-.215],[-.248,.985,-.215],[-.248,.985,.215],[-.513,.985,.215]],.013,STEEL,{...S,closed:true,bend:.04}),...[-1,1].map(sz=>tube([[-.455,.18,sz*.215],[-.455,.985,sz*.215]],.012,STEEL,S))];})(),
 // 서빙 트롤리 0.84 × 1.19 × 0.46
 'service-trolley':(()=>{const B={finish:'steel'},W={finish:'ceramic'},
   glass=(x,z)=>lathe(x,.857,z,[[.032,0],[.006,.008],[.005,.075],[.03,.1],[.036,.15],[.032,.15],[.026,.103],[0,.085]],'glass');
  return [...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>swivel(sx*.375,sz*.185,{r:.035,fork:BRASS,trail:-.006}))),
   ...[-1,1].flatMap(sx=>[-1,1].map(sz=>tube([[sx*.385,.09,sz*.195],[sx*.385,.905,sz*.195]],.011,BRASS,B))),
   slab(0,.285,0,.84,.024,.46,'wood',{r:.05}),slab(0,.845,0,.84,.024,.46,'wood',{r:.05}),
   tube([[-.4,.905,-.21],[.4,.905,-.21],[.4,.905,.21],[-.4,.905,.21]],.007,BRASS,{...B,closed:true,bend:.045}),
   // 위 — 와인 버킷 · 접시 · 잔
   lathe(-.22,.857,0,[[.07,0],[.095,.17],[.1,.18],[.092,.18],[.068,.012],[0,.012]],STEEL,B),bottle(-.21,.875,0,.036,.32,'#3f5d45',{rotate:[0,0,-.16]}),
   lathe(.1,.857,-.04,[[.06,0],[.125,.012],[.075,.013],[.125,.025],[.075,.026],[.125,.038],[.075,.039],[.125,.051],[.118,.053],[.07,.045],[0,.045]],'#f7f4ec',W),
   glass(.29,.1),glass(.36,.02),
   // 아래 — 냅킨과 덮개 접시
   ...[0,1,2].map(i=>soft(-.15+(i%2?.005:-.004),R(.311+i*.028),i%2?-.004:.005,.34,.026,.3,'#f7f4ec',{radius:.011,round:2,finish:'fabric'})),
   lathe(.22,.297,0,[[.13,0],[.13,.015],[.118,.07],[.085,.11],[.04,.128],[.012,.132],[.014,.15],[0,.156]],STEEL,B),disc(.22,.301,0,.145,.008,STEEL,B)];})(),
 // 상자가 채워진 경량 물류 선반 1.5 × 1.982 × 0.58
 'rack-boxes':(()=>{const post='#5f6d73',beam='#8b979c',P={finish:'paint'},N={type:''},
   angle=(sx,sz)=>ext('y',[[0,0],[.04,0],[.04,.004],[.004,.004],[.004,.04],[0,.04]].map(([u,v])=>[R(sx*(.75-u)),R(sz*(.29-v))]),1.9,post,{at:.95,...P}),
   level=y=>[crate(0,R(y-.009),0,1.46,.018,.54,'#c9b48f',{finish:'wood'}),...[-1,1].map(sz=>crate(0,R(y-.025),sz*.278,1.492,.05,.016,beam,P)),...[-1,1].map(sx=>crate(sx*.738,R(y-.025),0,.016,.05,.54,beam,P))];
  return [...[-1,1].flatMap(sx=>[-1,1].map(sz=>angle(sx,sz))),...[.138,.638,1.138,1.638].flatMap(level),
   ...carton(-.5,.138,0,.42,.3,.42,N),...carton(-.04,.138,.02,.36,.24,.4,{tone:.08,tape:false,...N}),...carton(-.06,.378,0,.3,.14,.3,{tone:-.05,yaw:.1,...N}),...carton(.44,.138,0,.44,.34,.42,{tone:-.06,...N}),
   ...carton(-.52,.638,0,.36,.34,.4,{tone:.06,...N}),...carton(-.1,.638,0,.4,.3,.42,N),...carton(.36,.638,0,.42,.2,.4,{tone:.1,tape:false,...N}),...carton(.36,.838,0,.38,.16,.36,{tone:-.04,along:'x',...N}),
   ...carton(-.47,1.138,0,.46,.24,.42,{tone:-.05,along:'x',...N}),...carton(0,1.138,0,.38,.34,.4,{tone:.07,...N}),...carton(.45,1.138,0,.4,.3,.42,N),
   ...carton(-.5,1.638,0,.4,.3,.4,{tone:.05,...N}),...carton(-.06,1.638,.01,.36,.24,.4,{yaw:-.06,...N}),...carton(.4,1.638,0,.42,.342,.42,{tone:-.06,...N})];})(),
 // 적재된 파렛트 랙 2.42 × 2.479 × 1
 'rack-pallet-loaded':(()=>{const blue='#2f5f86',orange='#d9772f',P={finish:'paint'},N={type:''},
   skid=(x,y)=>ext('z',[[-.49,0],[-.39,0],[-.39,.098],[-.05,.098],[-.05,0],[.05,0],[.05,.098],[.39,.098],[.39,0],[.49,0],[.49,.12],[-.49,.12]].map(([u,v])=>[R(x+u),R(y+v)]),.9,'#c8a877',{at:0,finish:'wood'}),
   four=(x,y,h,tones,o={})=>[[-.23,-.21],[.23,-.21],[-.23,.21],[.23,.21]].flatMap(([dx,dz],i)=>carton(R(x+dx),y,dz,.44,h,.4,{tone:tones[i],...o,...N})),
   brace=sx=>[...[.25,1.3,2.2].map(y=>crate(sx*1.17,y,0,.03,.03,.84,blue,P)),crate(sx*1.17,.775,0,.025,.025,1.34,blue,{...P,rotate:[-Math.atan2(1.05,.84),0,0]}),crate(sx*1.17,1.75,0,.025,.025,1.23,blue,{...P,rotate:[Math.atan2(.9,.84),0,0]})];
  return [...[-1,1].flatMap(sx=>[...[-1,1].map(sz=>crate(sx*1.17,1.15,sz*.46,.08,2.3,.08,blue,P)),...brace(sx)]),
   ...[.92,1.8].flatMap(y=>[-1,1].map(sz=>crate(0,y,sz*.44,2.26,.1,.05,orange,P))),
   ...[0,.97,1.85].flatMap(y=>[skid(-.57,y),skid(.57,y)]),
   // 바닥 단
   ...four(-.57,.12,.27,[0,.08,-.06,.04],{tape:false}),...carton(-.57,.39,0,.5,.24,.44,{tone:.1,...N}),...four(.57,.12,.4,[.06,-.05,0,.1]),
   // 가운데 단
   ...carton(-.57,1.09,-.21,.92,.3,.4,{tone:-.04,along:'x',tape:false,...N}),...carton(-.57,1.09,.21,.92,.3,.4,{tone:.06,along:'x',...N}),...carton(-.72,1.39,-.2,.5,.2,.4,{tone:.1,...N}),...carton(-.36,1.39,-.19,.36,.16,.36,{tone:-.08,yaw:.08,...N}),
   ...four(.57,1.09,.27,[.08,0,.04,-.06],{tape:false}),...carton(.57,1.36,0,.5,.24,.44,{tone:-.02,...N}),
   // 맨 윗단
   ...four(-.57,1.97,.27,[-.05,.06,.1,0],{tape:false}),...carton(-.57,2.24,0,.5,.237,.44,{tone:.04,...N}),...four(.57,1.97,.3,[.05,-.06,0,.09])];})(),
};
// 숫자 정리 — 계산으로 나온 좌표 · 크기 · 옆모습을 0.1 mm 로 맞춘다
const tidy=v=>typeof v==='number'?R(v):Array.isArray(v)?v.map(tidy):v;
for(const parts of Object.values(MODELS))for(const part of parts)for(const key of Object.keys(part))part[key]=tidy(part[key]);
