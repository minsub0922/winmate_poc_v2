// 행사 · 운동 · 시설물 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';
import {MODELS as STRUCTURES} from './structures.js';

// ── 이 파일에서 쓰는 작은 도구 ──
const PI=Math.PI,R=n=>Math.round(n*1e5)/1e5;
/** 각진 막대 — 모서리를 굴리지 않은 값싼 상자(가는 틀 · 살 · 받침). 가운데 (x, y, z), 크기 w × h × d */
const bar=(x,y,z,w,h,d,material='metal',o={})=>({shape:'cylinder',position:[x,y,z],size:[R(w/2),h,R(d/2)],sides:4,material,...o});
/** 네모 옆모습 — ext 에 넘기는 사각형 [u, v] */
const rect=(w,h,cx=0,cy=0)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]];
/** 구멍이 뚫린 판 — ext 와 같되 holes(같은 좌표의 다각형들)를 뚫는다. 창틀 · 액자 · 테두리 */
const extH=(axis,profile,holes,depth,material,o={})=>{const u=profile.map(p=>p[0]),v=profile.map(p=>p[1]),cu=(Math.min(...u)+Math.max(...u))/2,cv=(Math.min(...v)+Math.max(...v))/2;
  return {...ext(axis,profile,depth,material,o),holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))};};
/** 고리 — 가운데 (x, y, z) · 반지름 r 의 원을 굵기 t 의 관으로 두른다. axis 는 고리가 도는 축(x: 세운 바퀴 · y: 눕힌 테 · z: 정면을 보는 테) */
const ring=(x,y,z,r,t,axis='y',material='metal',{n=20,...o}={})=>tube(Array.from({length:n},(_,i)=>{const a=i/n*PI*2,c=R(Math.cos(a)*r),s=R(Math.sin(a)*r);return axis==='x'?[x,y+c,z+s]:axis==='z'?[x+c,y+s,z]:[x+c,y,z+s];}),t,material,{closed:true,bend:0,radial:6,...o});
/** 축이 d 방향을 보도록 눕히는 rotate 값 — 원통 · 회전체의 축(+y)을 d 로 */
const along=([dx,dy,dz])=>{const l=Math.hypot(dx,dy,dz)||1;return [R(Math.atan2(dz/l,dy/l)),0,R(-Math.asin(Math.max(-1,Math.min(1,dx/l))))];};
/** 화단 한 포기 — 잎 여덟 장이 사방으로 솟아 퍼지고, 가는 꽃대 끝에 작은 꽃 셋. (x, z) 는 포기 자리, y 는 흙 높이 */
const clump=(x,y,z,bloom,pale,turn=0)=>[
  ...[[0,-58,.2,.075],[47,-34,.21,.07],[92,-50,.18,.07],[138,-22,.2,.066],[183,-60,.19,.075],[228,-38,.21,.07],[272,-18,.19,.066],[318,-48,.2,.072]].map(([dir,tilt,length,width],i)=>leaf(x,y,z,length,width,dir+turn,tilt,'leaf',i%3===1?{tone:-.2}:i%3===2?{tone:.14}:{})),
  ...[[.03,.01,.27,bloom,.034],[-.07,.06,.22,bloom,.028],[.08,-.07,.2,pale,.026]].flatMap(([dx,dz,h,colour,r],i)=>[cyl(R(x+dx),R(y+h/2),R(z+dz),.004,h,'#5f8a52',{finish:'matte',sides:6}),
    ball(R(x+dx),R(y+h+r*.4),R(z+dz),r,R(r*.62),r,colour,{finish:'matte',segments:[10,6],...(i===1?{tone:.15}:{})})])];
/** 잎 뭉치 — 살짝 납작한 공 */
const blob=(x,y,z,r,tone=0,flat=.84,material='leaf')=>ball(x,y,z,r,R(r*flat),r,material,tone?{tone}:{});

/** 값싼 문 · 서랍 앞판 — fronts 와 같되 모서리를 굴리지 않는다. face 1 은 +Z, -1 은 -Z 를 보는 면에 붙인다 */
function panels(x,y,z,w,h,{cols=1,rows=1,gap=.004,t=.016,material='body',kind='door',face=1,tone,finish}={}){
  const out=[box(x,y,R(z-face*(t/2+.002)),R(w-.004),R(h-.004),.004,'#2b3134',{finish:'matte'})],cw=(w-gap*(cols+1))/cols,ch=(h-gap*(rows+1))/rows,more={...(tone?{tone}:{}),...(finish?{finish}:{})};
  for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){const cx=R(x-w/2+gap+cw/2+c*(cw+gap)),cy=R(y-h/2+gap+ch/2+r*(ch+gap));out.push(box(cx,cy,z,R(cw),R(ch),t,material,more));
    out.push(kind==='drawer'?handle(cx,R(cy+ch*.2),R(z+face*t/2),R(Math.min(.16,cw*.4)),{out:face*.02}):handle(R(cx+(cols>1?(c%2?-1:1):1)*(cw/2-.035)),cy,R(z+face*t/2),R(Math.min(.16,ch*.35)),{vertical:true,out:face*.02}));}
  return out;
}
/** 병 — 바닥 가운데 (x, y, z) · 높이 h · 몸통 반지름 r */
const bottle=(x,y,z,h,r,material,o={})=>lathe(x,y,z,[[0,0],[r*.94,0],[r,.008],[r,h*.56],[r*.82,h*.66],[r*.4,h*.78],[r*.36,h*.95],[r*.46,h*.96],[r*.46,h],[0,h]],material,{finish:'gloss',...o});
/** 유리잔과 담긴 음료 */
const tumbler=(x,y,z,h,r,drink,o={})=>[lathe(x,y,z,[[0,0],[r*.82,0],[r,h],[r*.9,h],[r*.74,.012],[0,.012]],'glass',o),cyl(x,R(y+.012+h*.3),z,R(r*.74),R(h*.6),drink,{finish:'gloss',...o})];
/** 주름 잡힌 천 — 평면에서 물결치는 띠를 세로로 민다. x0~x1 · 가운데 z · amp 주름 깊이 · pitch 주름 간격 · y0~y1 */
function drape(x0,x1,z,amp,pitch,y0,y1,material='fabric',o={}){
  const n=Math.max(8,Math.round((x1-x0)/pitch*10)),near=[],far=[];
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,w=Math.sin((x-x0)/pitch*PI*2)*amp;near.push([R(x),R(z+w+.007)]);far.push([R(x),R(z+w-.007)]);}
  return ext('y',[...near,...far.reverse()],R(y1-y0),material,{at:R((y0+y1)/2),crease:55,...o});
}
/** 축소 모형의 아파트 한 동 — 몸통 · 지붕 · 창 띠 셋 */
const tower=(x,z,h)=>{const M={objectType:'model'};return [bar(x,R(.84+h/2),z,.2,h,.16,'#f3efe6',{finish:'matte',...M}),box(x,R(.848+h),z,.21,.016,.17,'#8a9aa5',M),
  ...[.26,.52,.78].map(t=>bar(x,R(.84+h*t),z,.203,R(h*.13),.163,'#8a9aa5',{finish:'gloss',...M}))];};
/** 피아노 검은 건반 36개 — 흰 건반 52개(폭 23.6mm) 사이, 둘 · 셋씩 */
const blackKeys=()=>Array.from({length:51},(_,i)=>i).filter(i=>'ACDFG'.includes('ABCDEFG'[i%7])).map(i=>bar(R(-.6136+(i+1)*.0236),.758,-.135,.0115,.012,.09,'#1b1918',{finish:'satin'}));

/** 액자 작품 — 가벽 앞면(z .086)에 건다. 가운데 (cx, cy) · 크기 w × h · 그림 바탕색 · 색면들 [dx, dy, w, h, 색] */
const artwork=(cx,cy,w,h,ground,blocks)=>{const A={objectType:'artwork'};return [extH('z',rect(w,h,cx,cy),[rect(w-.07,h-.07,cx,cy)],.029,'wood',{at:.1005,tone:-.3,...A}),
  box(cx,cy,.0905,R(w-.07),R(h-.07),.007,'#f4f1e8',{finish:'matte',...A}),box(cx,cy,.0955,R(w-.2),R(h-.2),.003,ground,{finish:'matte',...A}),
  ...blocks.map(([dx,dy,bw,bh,color])=>box(R(cx+dx),R(cy+dy),.0975,bw,bh,.002,color,{finish:'matte',...A}))];};
/** 손잡이 바퀴가 달린 밸브 — 세로 관 (x, y) 에서 앞(+Z)으로 나온다 */
const valve=(x,y,color)=>[ball(x,y,0,.068,.068,.068,'#6c777c',{finish:'paint'}),tube([[x,y,0],[x,y,.085]],.024,'#6c777c',{finish:'paint'}),tube([[x,y,.085],[x,y,.12]],.008,'silver'),
  ring(x,y,.115,.082,.009,'z',color,{n:16,finish:'paint'}),tube([[R(x-.08),y,.115],[R(x+.08),y,.115]],.006,color,{finish:'paint'}),tube([[x,R(y-.08),.115],[x,R(y+.08),.115]],.006,color,{finish:'paint'})];
/** 압력계 — 굵은 관 위 앞쪽에 선 둥근 계기 */
const gauge=(x,y,z)=>[tube([[x,R(y-.085),R(z-.04)],[x,R(y-.04),R(z-.012)]],.008,'#c7a45a',{finish:'steel'}),cyl(x,y,z,.055,.03,'#2c3336',{rotate:[PI/2,0,0]}),cyl(x,y,R(z+.0155),.046,.003,'#f7f4ec',{rotate:[PI/2,0,0]}),
  bar(R(x+.008),R(y+.01),R(z+.018),.006,.042,.002,'#c9573f',{rotate:[0,0,-.7]})];
/** 원판 — 축이 x 인 고무 원판(가운데가 들어간 옆모습) */
const weightPlate=(x,y,z,r,t,material,o={})=>lathe(x,y,z,[[.024,-t*.28],[r*.5,-t*.28],[r*.58,-t/2],[r-.012,-t/2],[r,-t/2+.012],[r,t/2-.012],[r-.012,t/2],[r*.58,t/2],[r*.5,t*.28],[.024,t*.28]].map(([a,b])=>[R(a),R(b)]),material,{rotate:[0,0,PI/2],finish:'rubber',...o});
/** 바벨 — 축이 x. 봉 가운데 높이 y · 자리 z · 전체 길이 · shoulder 는 굵은 끝이 시작하는 자리 · plates [[x, 반지름, 두께] …] */
function barbell(y,z,length,shoulder,plates){
  const T={objectType:'barbell'},last=plates.at(-1);
  return [tube([[-shoulder,y,z],[shoulder,y,z]],.0125,'silver',{finish:'chrome',...T}),
    ...[-1,1].flatMap(s=>[tube([[s*shoulder,y,z],[s*length/2,y,z]],.024,'silver',{finish:'steel',radial:12,...T}),cyl(R(s*(shoulder+.008)),y,z,.04,.016,'silver',{rotate:[0,0,PI/2],finish:'steel',...T}),
      ...plates.map(([x,r,t],i)=>weightPlate(s*x,y,z,r,t,i?'#3b464c':'#262c30',T)),cyl(R(s*(last[0]+last[2]/2+.018)),y,z,.034,.03,'silver',{rotate:[0,0,PI/2],finish:'steel',...T})])];
}
/** 육각 아령 — (x, y, z) 는 놓인 면 위의 가운데 점, r 은 머리의 면까지 거리. axis 'z' 는 손잡이가 앞뒤(tilt 만큼 앞으로 기운 받침을 따라), 'x' 는 좌우 */
function dumbbell(x,y,z,r,{tilt=0,axis='z',head='#22282c',grip='silver',gripFinish='chrome',gripR=.014}={}){
  const T={objectType:'dumbbell'},t=R(.045+r*.3),half=R(.048+t/2),flat=axis==='x';
  const at=flat?k=>[R(x+k),R(y+r),z]:k=>[x,R(y+Math.cos(tilt)*r-Math.sin(tilt)*k),R(z+Math.sin(tilt)*r+Math.cos(tilt)*k)];
  return [tube([at(-half),at(half)],gripR,grip,{finish:gripFinish,...T}),...[-1,1].map(k=>({shape:'cylinder',position:at(k*half),size:[r,t,r],sides:6,material:head,finish:'rubber',rotate:flat?[0,0,R(PI/2)]:[R(PI/2+tilt),R(PI/6),0],...T}))];
}
/** 2단 덤벨 랙의 한 단 — 앞으로 기운 받침(고무 깔개 · 앞턱)과 그 위의 아령 넷. (ye, ze) 는 받침 밑면의 가운데 */
const RACK_TILT=.1767;
function dumbbellTier(ye,ze,sizes){
  const c=Math.cos(RACK_TILT),sn=Math.sin(RACK_TILT),at=(n,u)=>[R(ye+n*c-u*sn),R(ze+n*sn+u*c)],rotate=[RACK_TILT,0,0],tray=at(.01,0),mat=at(.022,0),lip=at(.0325,.129),top=at(.024,0);
  return [box(0,tray[0],tray[1],1.55,.02,.27,'#3b474e',{rotate,finish:'paint'}),box(0,mat[0],mat[1],1.5,.004,.25,'black',{rotate,finish:'rubber'}),bar(0,lip[0],lip[1],1.55,.025,.012,'#3b474e',{rotate,finish:'paint'}),
    ...[-.54,-.18,.18,.54].flatMap((x,i)=>dumbbell(x,top[0],top[1],sizes[i],{tilt:RACK_TILT}))];
}
/** 매끈한 공 — 회전체로 지은 구(큰 공 · 짐볼) */
const orb=(x,y,z,r,material,o={})=>lathe(x,y,z,arc(0,0,r,-90,90,20),material,o);
/** 가로대에 걸친 천 — 가로대 (y, z) 위로 넘겨 앞(front) · 뒤(back)로 늘어뜨린다. x0~x1 은 폭 */
const hung=(x0,x1,y,z,front,back,material,o={})=>ext('x',[[z-.014,y-back],...arc(z,y,.014,180,0,6),[z+.014,y-front],[z+.008,y-front],...arc(z,y,.008,0,180,6),[z-.008,y-back]].map(([a,b])=>[R(a),R(b)]),R(x1-x0),material,{at:R((x0+x1)/2),finish:'fabric',crease:50,...o});
/** 여행 가방 — 골이 진 단단한 몸통 · 지퍼 띠 · 끌 손잡이 · 바퀴 넷. (cx, cz) 가운데 · w × h × d */
function suitcase(cx,cz,w,h,d,color){
  const L={objectType:'luggage'},top=R(.05+h),zb=R(cz-d/2+.04);
  return [soft(cx,R(.05+h/2),cz,w,h,d,color,{radius:.045,quilt:{face:'front',a:5,b:0,depth:.006},finish:'satin',...L}),ext('z',roundRect(w+.004,h+.004,.047,cx,R(.05+h/2)),.012,'#2c3336',{at:cz,...L}),
    tube([[R(cx-.065),R(top-.01),zb],[R(cx-.065),R(top+.088),zb],[R(cx+.065),R(top+.088),zb],[R(cx+.065),R(top-.01),zb]],.007,'silver',{bend:.014,finish:'chrome',...L}),
    tube([[R(cx-.05),R(top+.088),zb],[R(cx+.05),R(top+.088),zb]],.012,'#2c3336',{finish:'rubber',...L}),
    ...[-1,1].flatMap(a=>[-1,1].flatMap(b=>castor(R(cx+a*(w/2-.05)),R(cz+b*(d/2-.045)),{r:.022}).map(q=>({...q,...L}))))];
}

// ── 자전거(거치대에 세운 것) — 앞바퀴가 +Z. x 는 자전거가 선 자리, frame 은 차체 색 ──
function bicycle(x,frame){
  const B={objectType:'bicycle'},P={finish:'gloss',...B},Sx={finish:'steel',...B},at=(y,z,dx=0)=>[R(x+dx),y,z];
  const seat=at(.78,-.2),headTop=at(.86,.345),headLow=at(.72,.39),crank=at(.28,-.05);
  return [
    ...[-.52,.52].flatMap(z=>[ring(x,.34,z,.323,.017,'x','black',{finish:'rubber',...B}),ring(x,.34,z,.298,.008,'x','silver',{n:16,...Sx}),
      cyl(x,.34,z,.02,.1,'silver',{rotate:[0,0,PI/2],...Sx}),
      ...[.5,PI/2+.5].map(a=>tube([[x,R(.34-Math.sin(a)*.296),R(z-Math.cos(a)*.296)],[x,R(.34+Math.sin(a)*.296),R(z+Math.cos(a)*.296)]],.004,'silver',{radial:5,...Sx}))]),
    tube([seat,headTop,headLow,crank],.017,frame,{closed:true,bend:.02,...P}),
    ...[-1,1].map(s=>tube([seat,at(.34,-.52,s*.052),crank],.011,frame,{bend:.02,...P})),
    tube([at(.34,.52,-.05),at(.69,.4,-.05),at(.69,.4,.05),at(.34,.52,.05)],.012,frame,{bend:.03,...P}),
    tube([at(.75,-.191),at(.868,-.226)],.013,'silver',Sx),soft(x,.888,-.235,.14,.046,.26,'black',{radius:.02,finish:'leather',...B}),
    tube([headTop,at(.925,.324),at(.95,.36)],.014,'silver',{bend:.02,...Sx}),tube([at(.95,.36,-.21),at(.95,.36,.21)],.012,'black',{finish:'rubber',...B}),
    cyl(R(x-.045),.28,-.05,.085,.006,'silver',{rotate:[0,0,PI/2],...Sx}),tube([at(.18,.087,-.08),at(.38,-.187,.08)],.009,'silver',Sx),
    bar(R(x-.125),.18,.087,.09,.02,.07,'black',B),bar(R(x+.125),.38,-.187,.09,.02,.07,'black',B)];
}
// ── 기울인 판(A형 바리케이드) — 다리 바깥면에 얹힌 판과 사선 띠. side 1 은 앞(+Z), -1 은 뒤 ──
const LEAN=.3,LEG_Y=.4469;
function barricadeBoard(side,height,tall,material,stripes){
  const ay=Math.cos(LEAN),az=-side*Math.sin(LEAN),ny=Math.sin(LEAN),nz=side*Math.cos(LEAN),s=(height-LEG_Y)/ay,y0=LEG_Y+s*ay,z0=side*.15+s*az,rotate=[-side*LEAN,0,0];
  const out=[box(0,R(y0+ny*.036),R(z0+nz*.036),1.5,tall,.022,material,{rotate,finish:'satin'})];
  if(stripes){const cy=R(y0+ny*.049),cz=R(z0+nz*.049),h=tall/2-.002;
    for(let k=0;k<5;k++){const x=-.655+k*.27;out.push(ext('z',[[x,cy-h],[x+.13,cy-h],[x+.13+side*.1,cy+h],[x+side*.1,cy+h]].map(([a,b])=>[R(side>0?a:a+.1),b]),.004,'#e2702f',{at:cz,rotate,finish:'satin'}));}}
  return out;
}

export const MODELS={
 // 테라스 파라솔 캐노피 2.2 × 0.38 × 2.2
 'parasol-canopy':[cyl(0,.035,0,1.008,.07,'#e9dcc4',{sides:8,finish:'fabric'}),cyl(0,.165,0,1.016,.21,'#d08a5c',{sides:8,top:.3,finish:'fabric'}),
  cyl(0,.3,0,.37,.06,'#d08a5c',{sides:8,top:.08,finish:'fabric',tone:.1}),
  ...Array.from({length:8},(_,k)=>{const s=Math.sin(k*PI/4),c=Math.cos(k*PI/4);return tube([[R(s*.36),.262,R(c*.36)],[R(s*1.088),.064,R(c*1.088)]],.008,'#b9774c',{finish:'matte'});}),
  cyl(0,.342,0,.012,.03,'silver'),ball(0,.36,0,.02,.02,.02,'silver',{finish:'steel'})],
 // 가로수와 보호 덮개 1.56 × 2.98 × 1.24
 'street-tree':[extH('y',roundRect(1.1,1.1,.02),[oval(.21,.21,0,0,20)],.014,'#596266',{at:.007,finish:'paint'}),cyl(0,.006,0,.215,.012,'#4a3a2c',{finish:'matte'}),
  ...Array.from({length:8},(_,k)=>{const a=k*PI/4+PI/8;return bar(R(Math.sin(a)*.38),.0145,R(Math.cos(a)*.38),.014,.003,.24,'#2c3336',{rotate:[0,R(a),0]});}),
  // 나무는 바닥에 심은 가로수(tree-flush)와 같은 나무다 — 다른 것은 밑동의 보호 덮개뿐
  ...STRUCTURES['tree-flush'].slice(2)],
 // 자전거가 세워진 거치대 1.6 × 0.965 × 1.72
 'bike-rack':[tube([[-.75,0,.5],[-.75,.826,.5],[.75,.826,.5],[.75,0,.5]],.024,'silver',{bend:.12}),...[-.25,.25].flatMap(x=>[tube([[x,0,.5],[x,.826,.5]],.02,'silver'),cyl(x,.005,.5,.05,.01,'silver')]),
  ...[-.75,.75].map(x=>box(x,.008,.5,.1,.016,.4,'metal')),...bicycle(-.5,'#4f7f93'),...bicycle(.5,'#b5714f')],
 // 꽃이 핀 긴 화단 1.6 × 0.73 × 0.5
 'flower-planter':[...[-.6,.6].map(x=>bar(x,.015,0,.08,.03,.4,'#3d4447')),
  ext('x',[[-.235,.03],[.235,.03],[.235,.155],[.229,.16],[.235,.165],[.235,.285],[.229,.29],[.235,.295],[.235,.415],[.21,.415],[.21,.37],[-.21,.37],[-.21,.415],[-.235,.415],[-.235,.295],[-.229,.29],[-.235,.285],[-.235,.165],[-.229,.16],[-.235,.155]],1.51,'wood'),
  ...[-1,1].map(s=>ext('z',[[.755,.03],[.78,.03],[.78,.155],[.774,.16],[.78,.165],[.78,.285],[.774,.29],[.78,.295],[.78,.415],[.755,.415]].map(([x,y])=>[s*x,y]),.47,'wood')),
  ...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.772,.2225,sz*.222,.05,.385,.05,'wood',{tone:-.14}))),
  extH('y',roundRect(1.6,.5,.012),[rect(1.49,.39)],.025,'wood',{at:.4275,tone:.06}),box(0,.395,0,1.51,.05,.4,'#4a3a2c',{finish:'matte'}),
  ...[[-.6,'#d9697a','#f0d9e0',0],[-.3,'#e5b84f','#f5efd0',22],[0,'#c77fb5','#e9d7f0',8],[.3,'#e58a4f','#f5e0c8',30],[.6,'#d9697a','#f0d9e0',15]].flatMap(([x,bloom,pale,turn],i)=>clump(x,.42,i%2?.03:-.03,bloom,pale,turn))],
 // 수동 회전 입장 게이트 2.14 × 1.02 × 1.1
 'turnstile-gate':[...[-.95,0,.95].flatMap(x=>[box(x,.03,0,.2,.06,1.06,'#2f3a40',{finish:'matte'}),box(x,.53,0,.24,.94,1.1,'silver'),box(x,1.009,0,.2,.018,1.06,'black',{finish:'gloss'}),
    ...[-1,1].flatMap(s=>[box(x,.86,s*.5505,.13,.13,.003,'black',{finish:'gloss'}),box(x,.86,s*.5525,.05,.05,.002,'#62b884',{finish:'glow'})]),box(x,1.019,.3,.09,.003,.16,'#62b884',{finish:'glow'})]),
  ...[-.8,.15].flatMap(x=>[cyl(x,.82,0,.07,.08,'silver',{rotate:[0,0,PI/4],finish:'steel'}),cyl(R(x+.034),.786,0,.045,.02,'black',{rotate:[0,0,PI/4]}),
    ...[[.5,0,0],[.125,-.375,.306],[.125,-.375,-.306]].map(([dx,dy,dz])=>tube([[x,.82,0],[R(x+dx),R(.82+dy),dz]],.018,'silver',{finish:'chrome'}))])],
 // 매표 부스 2 × 2.33 × 1.7
 'ticket-booth':[box(0,.04,-.1,1.72,.08,1.32,'#3d4447',{finish:'matte'}),box(0,.54,-.1,1.8,.92,1.4,'#e3ded1',{finish:'paint'}),
  ...[-.44,.44].map(x=>box(x,.52,.602,.8,.66,.006,'#e3ded1',{finish:'paint',tone:-.08})),...[-.902,.902].map(x=>box(x,.52,-.1,.006,.66,1.2,'#e3ded1',{finish:'paint',tone:-.08})),
  ...[-.86,.86].flatMap(x=>[-.76,.56].map(z=>bar(x,1.6,z,.08,1.2,.08,'#e3ded1',{finish:'paint'}))),box(0,1.6,-.765,1.64,1.2,.07,'#e3ded1',{finish:'paint'}),...[-.865,.865].map(x=>box(x,1.6,-.1,.07,1.2,1.24,'#e3ded1',{finish:'paint'})),
  extH('z',rect(1.64,1.2,0,1.6),[rect(1.5,.95,0,1.55)],.07,'#e3ded1',{at:.565,finish:'paint'}),extH('z',rect(1.5,.95,0,1.55),[rect(1.42,.87,0,1.55)],.04,'silver',{at:.565,finish:'steel'}),
  ext('z',[[-.71,1.115],[-.15,1.115],[-.15,1.2],...arc(0,1.2,.15,180,0,6).slice(1,-1),[.15,1.2],[.15,1.115],[.71,1.115],[.71,1.985],[-.71,1.985]],.012,'#dfeaee',{at:.565,finish:'glass'}),
  box(0,1.004,-.12,1.6,.008,1.2,'wood',{tone:-.06}),slab(0,1.03,.68,1.5,.05,.28,'wood',{r:.02}),box(0,1.061,.62,.26,.012,.2,'silver'),
  ...[-.6,.6].map(x=>ext('x',[[.6,.78],[.6,1.005],[.8,1.005]],.025,'metal',{at:x})),
  box(0,2.215,-.02,1.9,.03,1.62,'#e3ded1',{finish:'paint',tone:-.1}),slab(0,2.28,0,2,.1,1.7,'#2f6f8f',{r:.04,finish:'paint'}),
  box(0,2.02,.62,1.2,.26,.04,'#f1ece0',{finish:'paint'}),box(0,2.02,.6415,.9,.05,.005,'#2f6f8f',{finish:'paint'}),
  box(0,1.06,-.8025,.74,1.94,.006,'#e3ded1',{finish:'paint',tone:-.07}),handle(.28,1.05,-.8055,.14,{vertical:true,out:-.022})],
 // 안전 콘 0.36 × 0.69 × 0.36
 'safety-cone':[slab(0,.016,0,.36,.032,.36,'#2f3a40',{r:.035,finish:'rubber'}),
  lathe(0,.03,0,[[0,0],[.155,0],[.158,.01],[.15,.022],[.132,.028],[.031,.642],[.028,.656],[.018,.66],[0,.66]],'#e2702f',{finish:'satin'}),
  lathe(0,.24,0,[[.098,0],[.1041,0],[.0942,.06],[.089,.06]],'#f2efe6',{finish:'gloss'}),lathe(0,.36,0,[[.079,0],[.0843,0],[.0662,.11],[.061,.11]],'#f2efe6',{finish:'gloss'})],
 // A형 안전 바리케이드 1.5 × 0.902 × 0.618
 'barricade-a':[...[-.68,.68].flatMap(x=>[...[-1,1].map(s=>box(x,LEG_Y,s*.15,.045,.92,.05,'#e2702f',{rotate:[-s*LEAN,0,0],finish:'satin'})),bar(x,.886,0,.055,.03,.07,'metal'),tube([[x,.3,-.195],[x,.3,.195]],.006,'metal')]),
  ...barricadeBoard(1,.776,.2,'#f2efe6',true),...barricadeBoard(1,.396,.12,'#e2702f',false),...barricadeBoard(-1,.776,.2,'#f2efe6',true)],
 // 발걸이가 있는 바 카운터 2.9 × 1.4 × 0.74
 'bar-counter':[box(0,.05,-.03,2.74,.1,.5,'#2b2624',{finish:'matte'}),box(0,.57,-.025,2.8,.94,.59,'wood',{tone:-.42}),
  ...[-1.1,-.55,0,.55,1.1].map(x=>box(x,.59,.273,.5,.74,.012,'wood',{tone:-.3})),box(0,1.015,.285,2.84,.05,.03,'wood',{tone:-.5}),
  surface(slab(0,1.07,0,2.9,.06,.74,'#2e2a28',{r:.03,bevel:.012,finish:'satin'})),
  tube([[-1.35,.2,.27],[-1.35,.2,.33],[1.35,.2,.33],[1.35,.2,.27]],.02,'#c7a45a',{finish:'steel',bend:.045}),...[-.675,0,.675].map(x=>tube([[x,.2,.27],[x,.2,.33]],.011,'#c7a45a',{finish:'steel'})),
  ...panels(0,.56,-.332,2.76,.84,{cols:6,material:'silver',face:-1}),
  bottle(-1,1.1,-.15,.26,.036,'#4f7a4a',{objectType:'drink'}),bottle(-.86,1.1,-.13,.3,.036,'#8a5a3c',{objectType:'drink'}),
  ...tumbler(.2,1.1,.02,.12,.035,'#c58a3a',{objectType:'drink'}),...tumbler(.5,1.1,-.03,.12,.035,'#c58a3a',{objectType:'drink'}),
  cyl(.9,1.105,.05,.07,.01,'#f7f4ec',{finish:'ceramic',objectType:'drink'}),lathe(.9,1.108,.05,[[0,0],[.026,0],[.044,.03],[.05,.072],[.045,.072],[.04,.032],[0,.012]],'#f7f4ec',{finish:'ceramic',objectType:'drink'}),cyl(.9,1.165,.05,.043,.004,'#5a3d2b',{finish:'gloss',objectType:'drink'})],
 // 계산대와 포장대 2.24 × 1.18 × 1.05
 'checkout-counter':[box(0,.04,-.165,2.12,.08,.55,'#2f3a40',{finish:'matte'}),box(0,.48,-.165,2.2,.8,.63,'#d9d4c8',{finish:'paint'}),
  ...[-.74,0,.74].map(x=>box(x,.47,.152,.7,.7,.006,'#d9d4c8',{finish:'paint',tone:-.08})),tube([[-1.02,.32,.15],[-1.02,.32,.188],[.38,.32,.188],[.38,.32,.15]],.012,'silver',{bend:.03}),
  surface(slab(0,.9,-.175,2.24,.04,.7,'#3f4d55',{r:.02,finish:'satin'})),
  box(-.33,.921,-.175,1.34,.003,.5,'#20262a',{finish:'rubber'}),...[-.435,.085].map(z=>box(-.33,.9215,z,1.36,.006,.018,'silver')),box(.5,.9205,-.175,.2,.003,.26,'#34444c',{finish:'gloss'}),
  box(.04,.938,-.175,.035,.03,.48,'#e2702f',{finish:'satin',objectType:'merchandise'}),
  box(-.7,1.003,-.155,.2,.16,.16,'#e0a63f',{finish:'matte',rotate:[0,.18,0],objectType:'merchandise'}),box(-.7,1.058,-.155,.202,.03,.162,'#f1e3b4',{finish:'matte',rotate:[0,.18,0],objectType:'merchandise'}),
  bottle(-.42,.9225,-.225,.2575,.036,'#5f8a52',{objectType:'merchandise'}),soft(-.15,.973,-.125,.22,.1,.16,'#c9573f',{radius:.022,finish:'satin',objectType:'merchandise'}),
  slab(.75,.6,.3375,.6,.04,.375,'#d9d4c8',{r:.03,finish:'paint'}),...[.47,1.03].map(x=>box(x,.29,.33,.03,.58,.34,'#d9d4c8',{finish:'paint'})),
  box(-.4,.47,-.481,1.3,.7,.004,'#2f3a40',{finish:'matte'}),bar(-.4,.5,-.484,1.3,.02,.004,'#d9d4c8'),...panels(.68,.5,-.492,.7,.72,{rows:3,kind:'drawer',material:'#d9d4c8',finish:'paint',face:-1})],
 // 단지 모형이 놓인 분양 모형 테이블 2.2 × 1.42 × 1.2
 'scale-model-table':[box(0,.03,0,2.08,.06,1.08,'#3d4447',{finish:'matte'}),box(0,.43,0,2.2,.74,1.2,'#e6e1d6',{finish:'paint'}),...[-.575,.575].map(z=>box(0,.825,z,2.2,.05,.05,'wood')),...[-1.075,1.075].map(x=>box(x,.825,0,.05,.05,1.1,'wood')),
  surface(box(0,.82,0,2.1,.04,1.1,'#9fb58a',{finish:'matte'})),box(0,.8415,.1,2.1,.003,.16,'#c9c4b8',{finish:'matte'}),box(-.3,.8418,0,.14,.0036,1.1,'#c9c4b8',{finish:'matte'}),
  cyl(.12,.8412,-.24,.17,.0024,'#86a373',{finish:'matte'}),
  ...[[-.75,-.3,.42],[-.75,.32,.34],[.05,-.32,.5],[.45,-.3,.44],[.85,-.28,.38],[.3,.35,.3],[.75,.36,.36]].flatMap(([x,z,h])=>tower(x,z,h)),
  box(-.02,.865,.4,.24,.05,.1,'#f3efe6',{finish:'matte',objectType:'model'}),box(.72,.86,-.06,.3,.04,.1,'#f3efe6',{finish:'matte',objectType:'model'}),
  ...[[-.4,.3,.05,0],[0,.02,.05,-.18],[.6,.05,.045,0],[-.9,0,.05,-.18],[.2,-.06,.04,0],[-.52,-.05,.04,0],[.98,.2,.04,-.18],[-.98,.44,.045,0]].map(([x,z,r,tone])=>({...blob(x,R(.84+r*.8),z,r,tone),segments:[10,7]})),
  ...[-.54,.54].map(z=>box(0,1.126,z,2.09,.572,.008,'#dfeaee',{finish:'glass'})),...[-1.04,1.04].map(x=>box(x,1.126,0,.008,.572,1.07,'#dfeaee',{finish:'glass'})),box(0,1.416,0,2.09,.008,1.09,'#dfeaee',{finish:'glass'}),
  ...[-1.04,1.04].flatMap(x=>[-.54,.54].map(z=>bar(x,1.125,z,.016,.57,.016,'silver')))],
 // 커튼을 친 피팅룸 부스 1.2 × 2.1 × 1.215
 'fitting-booth':[box(0,1.05,-.5875,1.12,2.1,.04,'#e9e4d6',{finish:'paint'}),...[-.58,.58].flatMap(x=>[box(x,1.05,0,.04,2.1,1.215,'#e9e4d6',{finish:'paint'}),bar(x,1.045,.601,.044,2.09,.018,'silver')]),
  box(0,2.07,.585,1.12,.06,.03,'#e9e4d6',{finish:'paint'}),tube([[-.56,2.02,.573],[.56,2.02,.573]],.012,'silver',{finish:'chrome'}),drape(-.52,-.12,.573,.027,.08,.16,2.03,'fabric'),
  extH('z',rect(.5,1.56,.3,1.15),[rect(.45,1.5,.3,1.15)],.02,'wood',{at:-.5575}),box(.3,1.15,-.5605,.45,1.5,.01,'#cfe0e6',{finish:'gloss'}),
  soft(-.3,.15,-.307,.4,.26,.4,'cushion',{radius:.05,crown:.01}),...[-.44,-.16].flatMap(x=>[-.447,-.167].map(z=>bar(x,.012,z,.04,.024,.04,'#3d4447'))),
  ...[-.2,.05].map(z=>tube([[.56,1.62,z],[.5,1.62,z],[.5,1.655,z]],.006,'silver',{finish:'chrome',bend:.015}))],
 // GX실 벽 거울 2.4 × 2.1 × 0.17
 'mirror-wall':[box(0,1.05,-.065,2.4,2.1,.04,'silver'),...[-.768,0,.768].map(x=>box(x,1.08,-.04,.764,1.96,.012,'#cfe0e6',{finish:'gloss'})),
  tube([[-1.15,.95,.065],[1.15,.95,.065]],.02,'wood',{radial:12}),...[-1.15,1.15].map(x=>ball(x,.95,.065,.02,.02,.02,'wood',{segments:[10,7]})),
  ...[-1.05,0,1.05].flatMap(x=>[cyl(x,.9,-.031,.03,.006,'silver',{rotate:[PI/2,0,0],finish:'chrome'}),tube([[x,.9,-.034],[x,.9,.065],[x,.932,.065]],.008,'silver',{finish:'chrome',bend:.02})])],
 // 업라이트 피아노와 의자 1.5 × 1.24 × 1.17
 'piano-upright':[...[-.735,.735].map(x=>ext('x',[[-.585,0],[-.225,0],[-.225,.6],[0,.6],[.005,.63],[.005,.755],[-.03,.785],[-.2,.785],[-.225,.81],[-.225,1.21],[-.585,1.21]],.03,'#2e2a28',{at:x,finish:'gloss'})),
  box(0,.605,-.57,1.44,1.21,.03,'#2e2a28',{finish:'gloss'}),slab(0,1.225,-.4,1.5,.03,.37,'#2e2a28',{r:.008,finish:'gloss'}),box(0,1,-.235,1.44,.42,.02,'#2e2a28',{finish:'gloss'}),
  box(0,.34,-.245,1.44,.52,.02,'#2e2a28',{finish:'gloss'}),box(0,.04,-.235,1.44,.08,.03,'#2e2a28',{finish:'gloss'}),box(0,.7,-.11,1.44,.06,.23,'#2e2a28',{finish:'gloss'}),
  box(0,.795,-.2,1.44,.1,.016,'#2e2a28',{finish:'gloss',rotate:[-.3,0,0]}),box(0,.741,-.105,1.2272,.022,.15,'#f7f4ec',{finish:'gloss'}),...[-.667,.667].map(x=>box(x,.745,-.105,.106,.03,.15,'#2e2a28',{finish:'gloss'})),
  ...blackKeys(),...[-.08,0,.08].map(x=>bar(x,.035,-.19,.03,.012,.1,'#c7a45a',{finish:'steel'})),...[-.715,.715].map(x=>leg(x,-.035,.6,'#2e2a28',{r:.03,foot:.72,finish:'gloss'})),
  box(0,1,-.213,.56,.22,.012,'#3d3230',{finish:'satin',rotate:[-.2,0,0]}),bar(0,.9,-.185,.56,.014,.04,'#2e2a28',{finish:'gloss'}),...[-.105,.105].map(x=>box(x,1.012,-.203,.2,.25,.004,'paper',{rotate:[-.2,0,0]})),
  soft(0,.457,.415,.7,.075,.34,'#3d3230',{radius:.022,crown:.008,finish:'leather'}),box(0,.4,.415,.62,.05,.27,'#2e2a28',{finish:'gloss'}),
  ...[-.28,.28].flatMap(x=>[.295,.535].map(z=>leg(x,z,.38,'#2e2a28',{r:.02,foot:.7,finish:'gloss'})))],
 // 방송 카메라 삼각대 소품 0.856 × 1.535 × 1.048
 'studio-camera':[cyl(0,.115,.019,.045,.04,'metal'),
  ...[[0,.479],[.398,-.211],[-.398,-.211]].flatMap(([x,z])=>{const at=t=>[R(x*(1-.9*t)),R(.15+.84*t),R(z+(.019-z)*.9*t)];return [tube([[0,.115,.019],[x,.115,z]],.016,'metal'),cyl(x,.125,z,.03,.05,'metal'),...castor(x,z,{r:.045}),
    tube([at(0),at(.56)],.011,'silver'),tube([at(.46),at(1)],.017,'#2e3438'),tube([at(.44),at(.5)],.022,'black')];}),
  cyl(0,1,.019,.065,.05,'metal'),box(0,1.07,.019,.12,.09,.15,'#3f4d55'),box(0,1.12,.019,.09,.012,.26,'metal'),
  tube([[-.06,1.07,0],[-.2,1.1,-.07],[-.2,1.03,-.52]],.011,'silver',{bend:.04}),tube([[-.2,1.05,-.395],[-.2,1.03,-.52]],.02,'black',{finish:'rubber'}),
  box(0,1.255,0,.26,.26,.5,'#2e3438',{cornerRadius:.02}),...[-.131,.131].map(x=>box(x,1.25,-.03,.004,.15,.3,'#3f4d55')),
  tube([[0,1.375,.2],[0,1.43,.2],[0,1.43,0],[0,1.375,0]],.012,'#2e3438',{bend:.03}),
  cyl(.02,1.39,-.1,.02,.02,'#2e3438'),box(.02,1.465,-.1,.2,.14,.06,'#3f4d55',{cornerRadius:.012}),box(.02,1.465,-.1315,.165,.105,.003,'#10161b',{finish:'gloss'}),
  lathe(0,1.255,.249,[[0,0],[.075,0],[.08,.012],[.08,.05],[.088,.056],[.088,.11],[.08,.116],[.08,.17],[.1,.2],[.1,.25],[.092,.25],[.088,.215],[0,.2]],'#3f4d55',{rotate:[PI/2,0,0]}),
  cyl(0,1.255,.452,.086,.006,'#16232b',{rotate:[PI/2,0,0],finish:'gloss'}),ball(0,1.396,.235,.013,.013,.013,'#d9483b',{finish:'glow',segments:[8,6]})],
 // 촬영 배경지 스탠드 3.1 × 2.43 × 1.35
 'backdrop-stand':[...[-1.3,1.3].flatMap(x=>[slab(x,.008,-.425,.5,.016,.5,'#3f4d55',{r:.04,finish:'paint'}),cyl(x,.05,-.425,.035,.07,'#3f4d55'),tube([[x,.016,-.425],[x,1.3,-.425]],.022,'#3f4d55',{finish:'paint'}),
    tube([[x,1.2,-.425],[x,2.4,-.425]],.016,'silver'),cyl(x,1.3,-.425,.03,.05,'black'),bar(x,2.375,-.447,.03,.04,.07,'black')]),
  tube([[-1.35,2.38,-.465],[1.35,2.38,-.465]],.018,'silver'),tube([[-1.2,2.38,-.465],[1.2,2.38,-.465]],.05,'#b9cfd6',{finish:'matte',radial:16}),
  ext('x',[[-.415,2.38],...arc(-.075,.346,.34,180,270,8),[.675,.006],[.675,.001],...arc(-.075,.346,.345,270,180,8),[-.42,2.38]],2.4,'#b9cfd6',{finish:'matte'}),
  ...[-1.08,1.08].map(x=>bar(x,.0068,.62,.14,.002,.045,'#2c3336'))],
 // 액자가 걸린 전시 가벽 2.4 × 2.2 × 0.229
 'exhibit-wall':[box(0,.04,-.0145,2.34,.08,.17,'#3d4447',{finish:'matte'}),box(0,1.14,-.0145,2.4,2.12,.201,'#f5f2ea',{finish:'matte'}),
  ...artwork(-.75,1.3,.6,.8,'#55708a',[[-.05,.04,.24,.28,'#e0a63f'],[0,-.21,.34,.04,'#d9dfe2']]),...artwork(0,1.35,.5,.6,'#c9573f',[[-.04,.03,.2,.21,'#f1ece0'],[.08,-.13,.06,.06,'#3d3230']]),
  ...artwork(.72,1.25,.66,.5,'#6f9a5d',[[-.05,.02,.26,.17,'#d9c04f'],[.15,-.08,.1,.05,'#f1ece0']]),
  ...[[-.75,.78],[0,.83],[.72,.73]].map(([x,y])=>box(x,y,.0875,.16,.07,.003,'#d8d3c6',{finish:'matte',objectType:'artwork'}))],
 // 유물이 놓인 전시 좌대와 유리 덮개 0.6 × 1.44 × 0.6
 'exhibit-pedestal':[box(0,.02,0,.54,.04,.54,'#3d4447',{finish:'matte'}),box(0,.47,0,.6,.86,.6,'#f5f2ea',{finish:'matte'}),surface(box(0,.91,0,.5,.02,.5,'#d9d4c8',{finish:'fabric'})),
  lathe(0,.92,0,[[0,0],[.055,0],[.06,.01],[.065,.05],[.09,.14],[.12,.23],[.13,.28],[.118,.32],[.07,.355],[.04,.37],[.038,.385],[.052,.395],[.045,.398],[.03,.385],[0,.38]],'#8fb0b8',{finish:'ceramic',objectType:'artwork'}),
  ...[-.257,.257].flatMap(k=>[box(0,1.167,k,.52,.534,.006,'#dfeaee',{finish:'glass'}),box(k,1.167,0,.006,.534,.508,'#dfeaee',{finish:'glass'})]),box(0,1.437,0,.52,.006,.52,'#dfeaee',{finish:'glass'}),
  box(0,.74,.301,.14,.05,.003,'silver')],
 // 밸브와 계기가 달린 배관 헤더 2 × 1.85 × 0.3
 'pipe-manifold':[...[-.8,.8].flatMap(x=>[box(x,.008,0,.12,.016,.3,'#596266',{finish:'paint'}),bar(x,.4,0,.06,.78,.06,'#596266',{finish:'paint'}),bar(x,.785,0,.1,.012,.2,'#596266',{finish:'paint'}),
    ring(x,.9,0,.118,.007,'x','silver',{n:16}),bar(x,1.115,0,.05,.215,.05,'#596266',{finish:'paint'}),ring(x,1.3,0,.087,.006,'x','silver',{n:16})]),
  tube([[-.975,.9,0],[.975,.9,0]],.11,'#7f9aa5',{finish:'paint',radial:20}),...[-.985,.985].map(x=>cyl(x,.9,0,.135,.03,'#6c777c',{rotate:[0,0,PI/2],finish:'paint'})),
  tube([[-.975,1.3,0],[.975,1.3,0]],.08,'#b5714f',{finish:'paint',radial:16}),...[-.985,.985].map(x=>cyl(x,1.3,0,.1,.03,'#6c777c',{rotate:[0,0,PI/2],finish:'paint'})),
  ...[[-.55,'#7f9aa5'],[0,'#b5714f'],[.55,'#7f9aa5']].flatMap(([x,color])=>[tube([[x,1.36,0],[x,1.8,0],[x,1.8,-.148]],.045,color,{finish:'paint',radial:14,bend:.09}),cyl(x,1.8,-.14,.07,.02,'#6c777c',{rotate:[PI/2,0,0],finish:'paint'}),...valve(x,1.52,'#c9573f')]),
  ...[-.35,.2,.62].flatMap(x=>gauge(x,1.075,.085))],
 // 다리가 달린 급탕 · 축열 탱크 1.112 × 2.03 × 1.126
 'water-tank':[...[.7,1.4].map(y=>lathe(0,y,-.007,[[.54,-.02],[.556,-.02],[.556,.02],[.54,.02]],'#8b979c',{finish:'paint'})),
  lathe(0,1.5,-.007,[[0,-1.32],[.2,-1.31],[.4,-1.27],[.52,-1.21],[.55,-1.15],[.55,.25],[.52,.33],[.4,.4],[.2,.435],[0,.44]],'#c9d2d5',{finish:'paint'}),
  ...[[0,.393],[.3464,-.207],[-.3464,-.207]].flatMap(([x,z])=>[cyl(x,.006,z,.06,.012,'#6c777c',{finish:'paint'}),tube([[x,.012,z],[x,.36,z]],.03,'#6c777c',{finish:'paint',radial:10})]),
  cyl(0,1.1,.532,.115,.03,'#aab4b8',{rotate:[PI/2,0,0],finish:'paint'}),cyl(0,1.1,.549,.095,.018,'#6c777c',{rotate:[PI/2,0,0],finish:'paint'}),cyl(0,1.1,.559,.02,.008,'silver',{rotate:[PI/2,0,0]}),
  box(0,.6,.5435,.16,.1,.006,'#f1ece0',{finish:'matte'}),
  tube([[.3,1.9,-.007],[.3,2.015,-.007]],.04,'#b5714f',{finish:'paint',radial:12}),cyl(.3,2.022,-.007,.06,.016,'#b5714f',{finish:'paint'}),cyl(0,1.96,-.007,.02,.05,'silver'),ball(0,1.99,-.007,.026,.02,.026,'#c9573f',{finish:'paint'}),
  ...[[-1,.5],[1,1.6]].flatMap(([s,y])=>{const dx=s*.6428,dz=.766;return [tube([[R(dx*.53),y,R(dz*.53-.007)],[R(dx*.61),y,R(dz*.61-.007)]],.035,'#aab4b8',{finish:'paint',radial:10}),cyl(R(dx*.615),y,R(dz*.615-.007),.055,.014,'#6c777c',{rotate:along([dx,0,dz]),finish:'paint'})];}),
  cyl(-.22,1.45,.506,.045,.02,'#2c3336',{rotate:[PI/2,0,0]}),cyl(-.22,1.45,.517,.038,.003,'#f7f4ec',{rotate:[PI/2,0,0]})],
 // 엘리베이터 문과 문틀 연출 3.2 × 2.4 × 0.141
 'elevator-doors':[box(0,1.2,-.0205,3.2,2.4,.101,'stone'),...[[-1.5,.2],[0,.4],[1.5,.2]].map(([x,w])=>bar(x,.05,.032,w,.1,.004,'#3d4447')),
  ...[-.8,.8].flatMap(x=>[ext('z',[[x-.6,0],[x-.52,0],[x-.52,2.08],[x+.52,2.08],[x+.52,0],[x+.6,0],[x+.6,2.16],[x-.6,2.16]],.051,'silver',{at:.0455,tone:-.22}),
    box(x,1.04,.0335,1.04,2.08,.005,'#2c3336',{finish:'matte'}),...[-1,1].map(k=>box(R(x+k*.2615),1.04,.047,.517,2.076,.016,'silver')),bar(x,.004,.062,1.04,.008,.014,'silver'),
    box(x,2.25,.04,.3,.1,.02,'#2e3438',{finish:'gloss'}),box(x,2.25,.051,.07,.035,.002,'#e6a23c',{finish:'glow'})]),
  box(0,1.15,.036,.1,.2,.012,'silver'),...[-.04,.04].map(dy=>cyl(0,R(1.15+dy),.044,.016,.004,'#f7f4ec',{rotate:[PI/2,0,0],finish:'glow'}))],
 // 바벨과 원판을 갖춘 파워 랙 1.95 × 2.206 × 1.315
 'gym-power-rack':[...[-.76,.76].flatMap(x=>[...[-.562,.498].map(z=>box(x,1.075,z,.055,2.15,.055,'#3b474e',{finish:'paint'})),box(x,.04,-.032,.08,.08,1.25,'#3b474e',{finish:'paint'}),
    ...[-.652,.588].map(z=>bar(x,.042,z,.084,.084,.012,'black')),box(x,2.12,-.032,.05,.055,1.005,'#3b474e',{finish:'paint'}),
    box(x,.8,-.032,.045,.045,1.1,'silver'),...[-.562,.498].map(z=>bar(x,.8,z,.075,.07,.075,'#2c3336')),
    ext('x',[[.47,1.15],[.47,1.31],[.458,1.31],[.458,1.222],[.44,1.222],[.44,1.255],[.428,1.255],[.428,1.2],[.47,1.15]],.07,'#2c3336',{at:x}),bar(x,2.168,.488,.03,.04,.045,'#2c3336')]),
  ...[-.562,.498].map(z=>box(0,2.12,z,1.465,.055,.055,'#3b474e',{finish:'paint'})),box(0,.04,-.562,1.44,.06,.06,'#3b474e',{finish:'paint'}),
  tube([[-.76,2.19,.488],[.76,2.19,.488]],.016,'black',{finish:'satin'}),...barbell(1.24,.468,1.95,.79,[[.82,.19,.054],[.893,.152,.04]])],
 // 아령이 놓인 2단 덤벨 랙 1.55 × 0.989 × 0.5
 'gym-dumbbell-rack':[...[-.68,.68].map(x=>extH('x',[[-.25,0],[.25,0],[.25,.33],[-.03,.38],[.05,.7707],[-.25,.8242]],[[[-.19,.06],[.19,.06],[.19,.285],[-.085,.335],[-.012,.705],[-.19,.737]]],.05,'#3b474e',{at:x,finish:'paint'})),
  tube([[-.68,.06,-.21],[.68,.06,-.21]],.02,'#3b474e',{finish:'paint'}),...dumbbellTier(.358,.093,[.08,.085,.09,.095]),...dumbbellTier(.7975,-.1,[.06,.065,.07,.075])],
 // 바벨 벤치프레스와 원판 1.9 × 1.32 × 1.505
 'gym-bench-press':[surface(soft(0,.487,.0275,.34,.1,1.45,'#3a474f',{radius:.035,crown:.004,finish:'leather'})),box(0,.428,.0275,.26,.03,1.36,'#2c3336'),
  box(0,.03,-.0365,.07,.06,1.003,'#3b474e',{finish:'paint'}),box(0,.03,.5,.5,.06,.07,'#3b474e',{finish:'paint'}),box(0,.03,-.573,1.24,.06,.07,'#3b474e',{finish:'paint'}),
  ...[-.45,.43].map(z=>box(0,.2375,z,.07,.355,.07,'#3b474e',{finish:'paint'})),...[-.245,.245].map(x=>bar(x,.032,.5,.014,.064,.074,'black')),
  ...[-.58,.58].flatMap(x=>[box(x,.575,-.573,.055,1.09,.055,'#3b474e',{finish:'paint'}),bar(R(x+Math.sign(x)*.045),.032,-.573,.014,.064,.074,'black'),
    ext('x',[[-.61,1.1],[-.536,1.1],[-.536,1.185],[-.55,1.185],[-.55,1.124],[-.596,1.124],[-.596,1.185],[-.61,1.185]],.06,'#2c3336',{at:x})]),
  ...barbell(1.14,-.573,1.9,.7,[[.78,.18,.054],[.855,.144,.04]])],
 // 운동용 바벨과 원판 1.85 × 0.36 × 0.36
 'gym-barbell':barbell(.18,0,1.85,.69,[[.755,.18,.054],[.83,.144,.04]]),
 // 보행 재활 평행봉 1.05 × 1.008 × 2
 'rehab-parallel-bars':[ext('x',[[-1,0],[1,0],[1,.025],[.93,.07],[-.93,.07],[-1,.025]],1.05,'#79938d',{finish:'satin',bevel:.006}),box(0,.0715,0,.74,.003,1.8,'#647d77',{finish:'rubber'}),
  ...[-.42,.42].flatMap(x=>[tube([[x,.98,-.95],[x,.98,.95]],.0275,'wood',{radial:12}),...[-.95,.95].map(z=>ball(x,.98,z,.0275,.0275,.0275,'wood',{segments:[12,8]})),
    ...[-.73,.73].flatMap(z=>[cyl(x,.076,z,.05,.012,'silver'),tube([[x,.07,z],[x,.62,z]],.022,'silver'),tube([[x,.55,z],[x,.95,z]],.016,'silver',{finish:'chrome'}),cyl(x,.62,z,.03,.05,'#3d4447'),bar(x,.946,z,.05,.016,.07,'silver')])])],
 // 재활용 가벼운 아령 정리대 1.05 × 0.645 × 0.45
 'rehab-light-weights':[surface(slab(0,.5,0,1.05,.036,.45,'wood',{r:.02})),...[-.43,.43].map(x=>tube([[x,.484,-.18],[x,.012,-.18],[x,.012,.18],[x,.484,.18]],.012,'metal',{bend:.04})),
  tube([[-.43,.2,-.18],[.43,.2,-.18]],.009,'metal'),
  // 가벼운 아령은 한 쌍씩 — 무게마다 색이 다르다
  ...[[-.32,.05,'#c98a8a'],[0,.055,'#7fa8c9'],[.32,.0635,'#8fb58a']].flatMap(([x,r,c])=>[-.09,.09].flatMap(z=>dumbbell(x,.518,z,r,{axis:'x',head:c,grip:c,gripFinish:'rubber',gripR:.016})))],
 // 보행 보조기 0.564 × 0.856 × 0.464
 'walker-frame':[...[-.26,.26].flatMap(x=>[tube([[x,.01,.21],[x,.84,.19],[x,.84,-.17],[x,.01,-.21]],.0125,'silver',{bend:.06}),tube([[x,.84,.12],[x,.84,-.1]],.0175,'#3f4d55',{finish:'rubber'}),
    tube([[x,.36,.2014],[x,.36,-.1929]],.008,'silver'),bar(x,.6,-.1814,.034,.05,.034,'#3f4d55'),cyl(x,.27,.2036,.017,.03,'#8b979c'),cyl(x,.27,-.1971,.017,.03,'#8b979c'),
    ...[-.21,.21].map(z=>lathe(x,0,z,[[0,0],[.022,0],[.022,.012],[.017,.04],[0,.04]],'black',{finish:'rubber'}))]),
  tube([[-.26,.6,-.1814],[.26,.6,-.1814]],.011,'silver'),tube([[-.26,.35,-.1933],[.26,.35,-.1933]],.009,'silver')],
 // 실내 스피닝 자전거 0.5 × 1.086 × 1.08
 'spin-bike':[...[-.5,.45].flatMap(z=>[box(0,.03,z,.44,.06,.08,'#2e3438',{finish:'paint'}),...[-.235,.235].map(x=>bar(x,.03,z,.03,.06,.086,'black'))]),
  ...[-.19,.19].map(x=>cyl(x,.035,.5,.035,.03,'black',{rotate:[0,0,PI/2],finish:'rubber'})),
  tube([[0,.05,-.5],[0,.4,-.46],[0,.335,-.2],[0,.29,-.03]],.028,'#3f4d55',{finish:'paint',bend:.06}),tube([[0,.335,-.2],[0,.8,-.31]],.028,'#3f4d55',{finish:'paint'}),
  tube([[0,.74,-.296],[0,.915,-.337]],.019,'silver',{finish:'chrome'}),bar(0,.908,-.345,.05,.018,.09,'#2e3438'),
  ext('y',[[-.05,-.48],[.05,-.48],[.08,-.45],[.08,-.4],[.03,-.3],[.022,-.235],[.012,-.22],[-.012,-.22],[-.022,-.235],[-.03,-.3],[-.08,-.4],[-.08,-.45]],.05,'black',{at:.94,bevel:.016,finish:'leather'}),
  tube([[0,.29,-.03],[0,.64,.09]],.028,'#3f4d55',{finish:'paint'}),tube([[0,.62,.08],[0,.88,.204]],.03,'#3f4d55',{finish:'paint'}),tube([[0,.84,.185],[0,1.02,.27]],.019,'silver',{finish:'chrome'}),
  tube([[0,1.02,.27],[0,1.052,.41]],.019,'#3f4d55',{finish:'paint'}),tube([[-.22,1.07,.52],[-.22,1.07,.41],[.22,1.07,.41],[.22,1.07,.52]],.016,'#2e3438',{bend:.04,finish:'rubber'}),
  ...[-.05,.05].map(x=>tube([[x*.4,.64,.1],[x,.56,.166],[x,.06,.45]],.014,'#3f4d55',{finish:'paint',bend:.03})),
  lathe(0,.35,.29,[[.03,-.012],[.2,-.012],[.215,-.02],[.25,-.02],[.25,.02],[.215,.02],[.2,.012],[.03,.012]],'#56636b',{rotate:[0,0,PI/2],finish:'steel'}),
  cyl(0,.35,.29,.2,.05,'#c9573f',{rotate:[0,0,PI/2],finish:'gloss'}),cyl(0,.35,.29,.03,.13,'silver',{rotate:[0,0,PI/2]}),
  ext('x',[...arc(-.03,.29,.1,100,280,8),...arc(.29,.35,.06,-80,100,6)],.012,'#2e3438',{at:-.078,finish:'satin'}),
  tube([[-.1,.29,-.03],[.1,.29,-.03]],.012,'silver'),tube([[-.1,.29,-.03],[-.1,.19,.05]],.011,'silver'),tube([[.1,.29,-.03],[.1,.39,-.11]],.011,'silver'),
  box(-.15,.19,.05,.09,.022,.1,'black',{finish:'rubber'}),box(.15,.39,-.11,.09,.022,.1,'black',{finish:'rubber'}),ball(0,.685,.1,.024,.024,.024,'#c9573f',{finish:'gloss'})],
 // 짐볼 0.64 × 0.66 × 0.64
 'gym-ball':[ring(0,.03,0,.1625,.03,'y','#56636b',{n:24,radial:8,finish:'rubber'}),orb(0,.34,0,.32,'#7fa8c9',{finish:'satin'}),
  cyl(.1298,.602,.1298,.013,.006,'#e9eef2',{rotate:along([.4056,.819,.4056])})],
 // 이동식 농구 골대 1.6 × 3.05 × 2.04
 'basketball-hoop':[soft(0,.2,-.52,1.1,.4,1,'#3f4d55',{radius:.07,finish:'satin'}),cyl(.3,.405,-.8,.05,.02,'#2e3438'),...[-.42,.42].map(x=>cyl(x,.07,-.06,.07,.05,'black',{rotate:[0,0,PI/2],finish:'rubber'})),
  box(0,1.5,-.32,.11,2.42,.11,'#2e3438',{rotate:[.16,0,0],finish:'paint'}),soft(0,.98,-.404,.2,1,.2,'#3f4d55',{radius:.05,rotate:[.16,0,0],finish:'leather'}),
  ...[-1,1].map(k=>tube([[k*.32,.38,-.9],[k*.04,1.6,-.305]],.018,'#2e3438',{finish:'paint'})),box(0,2.7,.1,.09,.09,.72,'#2e3438',{finish:'paint'}),tube([[0,2.25,-.2],[0,2.42,.46]],.02,'#2e3438',{finish:'paint'}),
  box(0,2.6,.48,1.6,.9,.04,'#f7f4ec',{finish:'gloss'}),extH('z',rect(1.6,.9,0,2.6),[rect(1.52,.82,0,2.6)],.004,'#3f4d55',{at:.502}),extH('z',rect(.5,.38,0,2.5),[rect(.42,.3,0,2.5)],.004,'#c9573f',{at:.502}),
  box(0,2.165,.48,1.604,.05,.06,'#3f4d55',{finish:'leather'}),
  ring(0,2.3,.78,.238,.012,'y','#e2702f',{n:24,radial:8,finish:'paint'}),box(0,2.29,.52,.14,.07,.05,'#e2702f',{finish:'paint'}),...[-1,1].map(k=>tube([[k*.12,2.3,.6],[k*.06,2.2,.505]],.006,'#e2702f',{finish:'paint'})),
  ...Array.from({length:20},(_,i)=>{const a=Math.floor(i/2)*PI/5,b=a+(i%2?1:-1)*PI/5;return tube([[R(Math.sin(a)*.236),2.29,R(.78+Math.cos(a)*.236)],[R(Math.sin(b)*.14),1.97,R(.78+Math.cos(b)*.14)]],.005,'#f7f4ec',{radial:5,finish:'matte'});}),
  ring(0,1.97,.78,.14,.005,'y','#f7f4ec',{n:12,finish:'matte'})],
 // 골프채가 꽂힌 골프백 0.45 × 1.24 × 0.416
 'golf-bag':(()=>{const C=Math.cos(.12),S=Math.sin(.12),at=(s,f,x=0)=>[x,R(.04+s*C-f*S),R(-.06+s*S+f*C)],rotate=[.12,0,0],T={objectType:'club'};return [
  slab(0,.02,-.005,.45,.04,.4,'#3f4d55',{r:.05,finish:'paint'}),
  lathe(0,.04,-.06,[[0,0],[.13,0],[.142,.012],[.144,.11],[.138,.12],[0,.12]],'#253848',{rotate,finish:'leather'}),lathe(0,.04,-.06,[[.1,.11],[.124,.11],[.134,.5],[.15,.77],[.1,.77]],'#2f4f6b',{rotate,finish:'fabric'}),
  lathe(0,.04,-.06,[[.1,.76],[.15,.76],[.156,.79],[.156,.9],[.15,.92],[.132,.92],[.128,.84],[0,.84]],'#253848',{rotate,finish:'leather'}),
  soft(...at(.44,.158),.18,.3,.05,'#e9e4d6',{radius:.022,rotate,finish:'fabric'}),soft(...at(.19,.15),.15,.11,.04,'#253848',{radius:.018,rotate,finish:'leather'}),
  soft(...at(.5,.02,.142),.045,.24,.13,'#253848',{radius:.02,rotate,finish:'leather'}),soft(...at(.28,.03,-.14),.04,.16,.11,'#e9e4d6',{radius:.018,rotate,finish:'fabric'}),
  tube([at(.74,.15),at(.7,.19),at(.6,.19),at(.56,.15)],.008,'#253848',{bend:.03,finish:'leather'}),
  tube([at(.8,-.15),at(.55,-.19),at(.3,-.147)],.011,'#253848',{bend:.2,finish:'leather'}),
  ...[[-.065,-.085,1.148],[.05,-.095,1.07]].flatMap(([x,f,s],i)=>[tube([at(.8,f,x),at(s,f,x)],.006,'silver',{finish:'chrome',...T}),{...ball(...at(s+.02,f-.01,x),.04,.028,.05,i?'#3d4447':'#2e3438',{finish:'gloss',...T}),rotate:[.12,i?-.3:.3,0]}]),
  ...[[-.005,-.01,1.11],[.075,-.03,1.02]].flatMap(([x,f,s])=>[tube([at(.8,f,x),at(s,f,x)],.006,'silver',{finish:'chrome',...T}),box(...at(s+.012,f+.012,x+.018),.055,.036,.016,'silver',{rotate:[.5,.5,0],...T})])];})(),
 // 어린이 미끄럼틀 0.8 × 1.525 × 2.243
 'kids-slide':(()=>{const top=[[-.261,1.1],[-.15,1.1],[-.08,1.085],[-.02,1.05],[.9,.31],[.98,.26],[1.05,.235],[1.121,.23]],band=(up,down)=>[...top.map(([z,y])=>[z,R(y+up)]),...top.slice().reverse().map(([z,y])=>[z,R(y-down)])];return [
  ...[-.375,.375].flatMap(x=>[extH('x',roundRect(.6,1.1,.04,-.561,.55),[oval(.15,.15,-.561,.62,20)],.05,'#e0a63f',{at:x,bevel:.008,finish:'satin'}),
    extH('x',[[-.861,1.1],[-.261,1.1],[-.261,1.4],...arc(-.386,1.4,.125,0,90,6).slice(1),...arc(-.736,1.4,.125,90,180,6)],[oval(.1,.1,-.561,1.31,16)],.05,'#6f9a5d',{at:x,bevel:.008,finish:'satin'}),
    ext('x',band(.13,.06),.05,'#e0a63f',{at:R(x*.325/.375),bevel:.008,finish:'satin',crease:50}),box(R(x*.325/.375),.09,1.06,.05,.18,.09,'#e0a63f',{finish:'satin'}),
    ext('x',[[-1.121,0],[-1.061,0],[-.861,1.04],[-.861,1.1],[-.885,1.1]],.04,'#e0a63f',{at:R(x*.33/.375),finish:'satin'})]),
  box(0,1.07,-.561,.7,.06,.6,'#e0a63f',{finish:'satin'}),box(0,.55,-.286,.7,1,.05,'#e0a63f',{finish:'satin'}),
  ...[.2,.42,.64,.86].map(y=>box(0,y,R(-1.06+.215*y),.62,.04,.2,'#7fa8c9',{finish:'satin'})),
  ext('x',band(0,.045),.6,'#c9573f',{finish:'gloss',crease:50})];})(),
 // 바닥에 세운 평행봉 0.924 × 0.982 × 2
 'bars-flat':[box(0,.003,0,.7,.006,1.9,'#8fb5a9',{finish:'rubber'}),
  ...[-.44,.44].flatMap(x=>[tube([[x,.96,-.99],[x,.96,.99]],.022,'silver',{radial:12}),...[-.99,.99].map(z=>ball(x,.96,z,.022,.022,.01,'silver',{segments:[12,8]})),
    ...[-.8,.8].flatMap(z=>[cyl(x,.006,z,.027,.012,'#6c777c'),tube([[x,0,z],[x,.6,z]],.022,'#8b979c',{finish:'paint'}),tube([[x,.55,z],[x,.945,z]],.017,'silver',{finish:'chrome'}),cyl(x,.6,z,.029,.045,'#3d4447')])])],
 // 골프공 바구니 거치대 0.46 × 0.89 × 0.342
 'golf-ball-basket':[...[-1,1].flatMap(a=>[-1,1].map(b=>tube([[a*.215,0,b*.155],[a*.185,.59,b*.13]],.011,'#59656c',{finish:'paint'}))),
  tube([[-.2,.2,-.142],[.2,.2,-.142],[.2,.2,.142],[-.2,.2,.142]],.007,'#59656c',{closed:true,bend:.02,finish:'paint'}),slab(0,.6,0,.46,.03,.342,'#59656c',{r:.03,finish:'paint'}),
  lathe(0,.615,0,[[0,0],[.125,0],[.135,.01],[.168,.225],[.158,.225],[.127,.014],[0,.014]],'grille',{tone:.35}),ring(0,.84,0,.165,.006,'y','silver',{n:20}),cyl(0,.815,0,.15,.02,'#e9ece8',{finish:'matte'}),
  ...[[0,0],[-.033,.03],[.006,-.064],[.047,.062],[-.089,-.016],[.085,-.054],[-.029,.106],[-.055,-.106],[.12,.043],[-.125,.051],[.06,-.129],[.045,.142],[-.135,-.078],[.158,-.035],[-.16,-.01],[.01,.16],[-.09,.12],[.11,-.11],[.1,.11],[-.005,-.16]]
    .map(([x,z])=>ball(R(x*.8),R(.862-(x*x+z*z)*.7),R(z*.8),.028,.028,.028,'#fbfaf4',{finish:'satin',segments:[10,7]}))],
 // 세워 둔 여행 가방 두 개 0.88 × 0.81 × 0.29
 'suitcase-pair':[...suitcase(-.22,-.015,.44,.66,.26,'#4f6a7d'),...suitcase(.26,.015,.36,.5,.26,'#b5714f')],
 // 대형 소프트 블록 더미 1.11 × 0.83 × 0.84
 'toy-blocks':[soft(-.265,.15,-.02,.4,.3,.3,'#c9573f',{radius:.035,finish:'leather'}),soft(.185,.15,.03,.4,.3,.3,'#7fa8c9',{radius:.035,finish:'leather'}),
  ext('z',[[-.215,.3],[-.115,.3],...arc(-.015,.3,.1,180,0,8).slice(1,-1),[.085,.3],[.185,.3],[.185,.6],[-.215,.6]],.3,'#e0a63f',{at:-.02,bevel:.025,finish:'leather',crease:50}),
  lathe(.405,.15,-.27,[[0,-.15],[.11,-.15],[.139,-.139],[.15,-.11],[.15,.11],[.139,.139],[.11,.15],[0,.15]],'#6f9a5d',{finish:'leather'}),orb(-.415,.14,.28,.14,'#d98a8a',{finish:'leather'}),
  ext('z',[[-.165,.6],[.135,.6],[-.015,.83]],.26,'#8a5f8f',{at:-.02,bevel:.025,finish:'leather'})],
 // 색색의 공이 든 볼풀 1.9 × 0.4 × 1.9
 'ball-pool':[...[-.85,.85].map(x=>soft(x,.2,0,.2,.4,1.9,'#7fa8c9',{radius:.085,finish:'leather'})),...[-.85,.85].map(z=>soft(0,.2,z,1.5,.4,.2,'#e0a63f',{radius:.085,finish:'leather'})),
  box(0,.08,0,1.52,.16,1.52,'#8f8b80',{finish:'matte'}),
  ...Array.from({length:36},(_,i)=>{const c=i%6,r=Math.floor(i/6),j=k=>((i*7+k*13)%11-5)/5*.03;
    return ball(R(-.625+c*.25+j(1)),R(.26+(c*2+r*3+i)%3*.015),R(-.625+r*.25+j(2)),.1,.1,.1,['#c9573f','#8a5f8f','#d98a8a','#6f9a5d','#7fa8c9','#e0a63f'][+'031425425031153204304152512340240513'[i]],{finish:'satin',segments:[14,10],objectType:'ball'});})],
 // 빨래가 걸린 접이식 건조대 1.36 × 0.978 × 0.552
 'drying-rack':[tube([[-.668,.959,-.24],[.668,.959,-.24],[.668,.959,.24],[-.668,.959,.24]],.009,'silver',{closed:true,bend:.03}),...[-.12,0,.12].map(z=>tube([[-.668,.959,z],[.668,.959,z]],.006,'silver')),
  ...[-.655,.655].flatMap(x=>[tube([[x,.012,-.262],[x,.959,.24]],.011,'silver'),tube([[x,.012,.262],[x,.959,-.24]],.011,'silver'),cyl(x,.4855,0,.014,.034,'#8b979c',{rotate:[0,0,PI/2]}),
    ...[-.262,.262].map(z=>ball(x,.014,z,.014,.014,.014,'#d9dcdd',{segments:[8,6]}))]),
  ...[-.194,.194].map(z=>tube([[-.655,.14,z],[.655,.14,z]],.007,'silver')),
  hung(-.55,-.15,.959,-.12,.34,.26,'#7fa8c9',{objectType:'laundry'}),hung(-.05,.45,.959,0,.42,.3,'#f1ece0',{objectType:'laundry'}),hung(-.28,.08,.959,.12,.3,.22,'#d98a8a',{objectType:'laundry'}),hung(.33,.57,.959,.24,.26,.2,'#e0c060',{objectType:'laundry'})],
 // 세탁물이 담긴 바구니 0.485 × 0.43 × 0.405
 'laundry-basket-filled':[extH('y',roundRect(.45,.401,.05),[roundRect(.41,.361,.034)],.41,'wood',{at:.215,finish:'fabric'}),ext('y',roundRect(.44,.39,.045),.02,'wood',{at:.01,finish:'fabric',tone:-.1}),
  ...[.1,.2,.3].map(y=>extH('y',roundRect(.454,.405,.052),[roundRect(.42,.37,.04)],.012,'wood',{at:y,finish:'fabric',tone:-.16})),tube(roundRect(.43,.381,.042).map(([x,z])=>[x,.415,z]),.015,'linen',{closed:true,bend:0}),
  ...[-1,1].map(k=>tube([[k*.225,.33,-.06],[k*.2365,.3,-.035],[k*.2365,.3,.035],[k*.225,.33,.06]],.006,'#8a6f55',{bend:.02,finish:'leather'})),
  soft(0,.155,0,.39,.27,.34,'linen',{radius:.05,objectType:'folded-clothes'}),soft(0,.315,0,.37,.05,.31,'#a8bcc0',{radius:.02,crown:.004,finish:'fabric',objectType:'folded-clothes'}),
  soft(-.08,.352,0,.19,.026,.27,'linen',{radius:.012,rotate:[0,.05,0],objectType:'folded-clothes'}),soft(-.08,.39,0,.2,.05,.28,'#ddd7c7',{radius:.02,crown:.006,finish:'fabric',rotate:[0,-.04,0],objectType:'folded-clothes'}),
  tube([[.1,.378,-.11],[.1,.378,.11]],.04,'linen',{radial:12,finish:'fabric',objectType:'folded-clothes'})],
};
