// 먹고 놀고 치르는 곳의 장비와 가구 — 드라이브스루 · 특화 식당 · 식품 제조 · 무인 매장 · 놀이 매장 · 예식과 장례 · 주유와 세차 (plans/pastime.js)
//   한 줄로 늘어선 같은 색 물건은 부품 하나(line)로 이어 만든다 — 가득 차 보여도 가볍다.
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,castor,surface} from '../furniture-kit.js';
import {car} from './shared.js';
import {thing} from './thing.js';
import {OBJECTS as LANDMARKS} from './landmarks.js';
const PI=Math.PI,HALF=PI/2,R=n=>Math.round(n*1e4)/1e4,FIX='공간 구획 · 비품',CARRY='수납 · 진열 · 운반',TABLE='책상 · 테이블',SEAT='의자 · 좌석',SOFA='소파 · 라운지',DECO='패브릭 · 생활 장식',FOOD='음식 · 조리 소품',RUG='러그 · 바닥 매트',GYM='운동 · 재활 기구';
const DARK='#3b454a',RED='#cf4436',YELLOW='#f0b93a';

// ── 작은 도구 ──
const rect=(cx,cy,w,h)=>[[R(cx-w/2),R(cy-h/2)],[R(cx+w/2),R(cy-h/2)],[R(cx+w/2),R(cy+h/2)],[R(cx-w/2),R(cy+h/2)]];
/** 각진 판 — 앞을 보는 판(plate) · 눕힌 판(flat) · 옆을 보는 판(side). (x, y, z) 가운데, 크기는 가로 · 높이 · 깊이 */
const plate=(x,y,z,w,h,d,m='body',o={})=>ext('z',rect(x,y,w,h),d,m,{at:z,...o});
const flat=(x,y,z,w,h,d,m='body',o={})=>ext('y',rect(x,z,w,d),h,m,{at:y,...o});
const side=(x,y,z,w,h,d,m='body',o={})=>ext('x',rect(z,y,d,h),w,m,{at:x,...o});
/** 구멍 난 판 — holes 는 가구 좌표의 다각형들 */
const pierced=(axis,outer,holes,depth,m,o={})=>{const mid=i=>{const v=outer.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2;},cu=mid(0),cv=mid(1);return ext(axis,outer,depth,m,{...o,holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))});};
/** 다른 묶음에 있는 물건의 부품 — 벽이나 간판에 붙여 쓴다 */
const partsOf=id=>LANDMARKS.find(o=>o.id==='furniture:'+id).parts;
const many=(n,make)=>Array.from({length:n},(_,i)=>make(i)).flat();
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
/** 같은 색 물건 한 줄 — 앞모습(outline: 왼쪽 아래에서 위를 돌아 오른쪽 아래까지)을 xs 자리마다 세우고 밑의 가는 띠로 잇는다 */
const line=(xs,y,z,outline,depth,m,{k=1,...o}={})=>{const pts=xs.flatMap(x=>outline.map(([u,v])=>[R(x+u*k),R(y+Math.max(.002,v*k))]));return ext('z',[...pts,[pts.at(-1)[0],y],[pts[0][0],y]],depth,m,{at:z,...o});};
/** 점들을 지나는 매끈한 닫힌 곡선 */
const smooth=(pts,n=4)=>pts.flatMap((b,i)=>{const a=pts.at(i-1),c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];return Array.from({length:n},(_,k)=>{const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);return [R(f(0)),R(f(1))];});});
/** 부품 묶음을 (x, y, z)로 옮기고 y 축으로 deg 도 돌린다(+Z 가 +X 쪽으로), k 배로 키운다 — 굴려 놓은 부품도 함께 돈다 */
function put(parts,x=0,y=0,z=0,deg=0,k=1){
 const a=deg*PI/180,c=Math.cos(a),s=Math.sin(a);
 return parts.flat().map(p=>{
  const [px,py,pz]=p.position,out={...p,position:[R((px*c+pz*s)*k+x),R(py*k+y),R((-px*s+pz*c)*k+z)]};
  if(k!==1){if(p.shape==='lathe')out.profile=p.profile.map(([u,v])=>[R(u*k),R(v*k)]);else out.size=p.size.map(n=>R(n*k));for(const key of ['radius','depth','cornerRadius','crown','bevel','bend'])if(p[key])out[key]=R(p[key]*k);if(p.path)out.path=p.path.map(q=>q.map(n=>R(n*k)));if(p.shape==='extrude'){out.profile=p.profile.map(q=>q.map(n=>R(n*k)));if(p.holes)out.holes=p.holes.map(h=>h.map(q=>q.map(n=>R(n*k))));}}
  if(!deg)return out;
  const [rx=0,ry=0,rz=0]=p.rotate||[],[cx,sx,cy,sy,cz,sz]=[Math.cos(rx),Math.sin(rx),Math.cos(ry),Math.sin(ry),Math.cos(rz),Math.sin(rz)];
  const m=[[cy*cz,-cy*sz,sy],[cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy],[sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy]],n=[0,1,2].map(j=>[c*m[0][j]+s*m[2][j],m[1][j],-s*m[0][j]+c*m[2][j]]),q=(i,j)=>n[j][i],flatY=Math.abs(q(0,2))>.99999;
  out.rotate=[R(flatY?Math.atan2(q(2,1),q(1,1)):Math.atan2(-q(1,2),q(2,2))),R(Math.asin(Math.max(-1,Math.min(1,q(0,2))))),R(flatY?0:Math.atan2(-q(0,1),q(0,0)))];return out;});
}
/** 스스로 밝은 얇은 판 — 창밖 풍경과 불 켠 그림에 겹쳐 쓴다(앞의 것일수록 z 가 크다) */
const paint=(pts,z,m,o={})=>ext('z',pts.map(p=>p.map(R)),.002,m,{at:R(z-.001),finish:'glow',...o});
const blot=(x,y,rx,ry,z,m,o={})=>paint(oval(rx,ry,x,y,18),z,m,o);
/** 글자 없는 그림 표지 — (x, y) 가운데 · s 크기 · z 앞면 */
const move=(pts,x,y,s,deg=0)=>{const a=deg*PI/180,c=Math.cos(a),q=Math.sin(a);return pts.map(([u,v])=>[x+(u*c-v*q)*s,y+(u*q+v*c)*s]);};
const ARROW=[[0,.5],[.42,.06],[.16,.06],[.16,-.5],[-.16,-.5],[-.16,.06],[-.42,.06]],CAR=[[-.5,-.16],[-.5,.02],[-.36,.06],[-.22,.24],[.16,.24],[.34,.06],[.5,.0],[.5,-.16]],DROP=smooth([[0,.5],[.16,.18],[.28,-.08],[.24,-.3],[0,-.46],[-.24,-.3],[-.28,-.08],[-.16,.18]],3),BAG=[[-.34,-.46],[-.38,.14],[-.2,.14],[-.2,.3],[-.13,.42],[0,.47],[.13,.42],[.2,.3],[.2,.14],[.12,.14],[.12,.28],[.07,.36],[0,.38],[-.07,.36],[-.12,.28],[-.12,.14],[.38,.14],[.34,-.46]];
const SCOOT=[[-.44,.3],[-.1,.3],[-.1,-.02],[.18,-.06],[.28,.34],[.2,.4],[.22,.46],[.38,.46],[.36,.3],[.46,-.16],[.34,-.2],[.2,-.22],[-.2,-.22],[-.46,-.12]];

// ── 드라이브스루 ──
/** 픽업 창구가 난 매장 앞벽 — 창은 왼쪽(x −1.1), 오른쪽 넓은 면에 화면을 단다(앞면 z .1) */
const driveWall=()=>[pierced('z',rect(0,1.37,4.4,2.74),[rect(-1.1,1.69,1.72,1.42)],.2,'#ece4d5',{finish:'satin'}),plate(0,.36,.106,4.4,.72,.02,'#6b5148',{finish:'matte'}),plate(0,2.59,.02,4.4,.34,.27,RED,{finish:'gloss'}),plate(0,2.435,.012,4.4,.04,.27,YELLOW,{finish:'gloss'}),
 pierced('z',rect(-1.1,1.69,1.8,1.5),[rect(-1.1,1.69,1.64,1.34)],.25,DARK,{finish:'paint'}),slab(-1.1,.985,.18,1.9,.045,.46,'silver',{r:.02}),plate(-1.66,1.69,.0,.52,1.34,.016,'glass'),plate(-1.4,1.69,.0,.03,1.34,.03,'silver'),
 // 창턱에 내놓은 봉투와 음료
 ...paperSack(-.62,1.008,.24,.24,.32,.15),...paperCup(-.4,1.008,.24),...paperCup(-.29,1.008,.29),plate(1.0,2.345,.118,2.1,.03,.02,'#fff3d2',{finish:'glow'}),...put(partsOf('sign-burger'),.27,1.24,.1)];
/** 접어 여민 갈색 종이봉투 — 가운데에 붉은 표시 */
const paperSack=(x,y,z,w=.24,h=.32,d=.14,mark=RED)=>[ext('z',[[-w*.46,0],[w*.46,0],[w*.5,h*.8],[w*.44,h],[-w*.44,h],[-w*.5,h*.8]].map(([u,v])=>[R(x+u),R(y+v)]),d,'#c99f6a',{at:z,bevel:.004,finish:'card'}),plate(x,R(y+h*.93),z,R(w*.9),R(h*.1),R(d+.012),'#b48a58',{finish:'card'}),plate(x,R(y+h*.42),R(z+d/2+.003),R(w*.46),R(h*.34),.004,mark,{finish:'matte'})];
/** 뚜껑을 덮은 음료 컵 */
const paperCup=(x,y,z,m='#f7f3ea',k=1)=>[cyl(x,R(y+.075*k),z,R(.034*k),R(.15*k),m,{top:1.25,sides:16,finish:'satin'}),cyl(x,R(y+.157*k),z,R(.045*k),R(.016*k),'#5a4a42',{sides:16}),cyl(R(x+.01),R(y+.21*k),z,R(.005*k),R(.1*k),RED,{sides:6})];
/** 감자튀김 상자 — 붉은 종이 상자 위로 솟은 노란 튀김 */
const fries=(x,y,z,k=1)=>[ext('z',[[-.05,0],[.05,0],[.075,.12],[.0,.1],[-.075,.12]].map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.05*k),'#d9402f',{at:z,finish:'gloss'}),...[-.045,-.02,.005,.03,.05].map((u,i)=>plate(R(x+u*k),R(y+(.15+i%2*.025)*k),R(z-.004*(i%2)),R(.018*k),R(.13*k),R(.018*k),i%2?'#f4c64a':'#eab23a',{finish:'satin',rotate:[0,0,-u*3]}))];
/** 포장지에 싼 햄버거 */
const wrapped=(x,y,z,m,k=1)=>[ball(x,R(y+.045*k),z,R(.075*k),R(.05*k),R(.075*k),m,{finish:'satin',segments:[14,10]}),box(x,R(y+.1*k),z,R(.05*k),R(.012*k),R(.05*k),m,{tone:-.15,rotate:[0,.6,0]})];
/** 매장 안쪽의 포장대 — 햄버거가 미끄러져 내려오는 선반, 감자튀김 상자, 음료 기계 */
const burgerLine=()=>{const X=[-1.85,-1.62,-1.39,-1.16,-.93];return [box(0,.44,0,4.2,.88,.6,'#c9d0d3',{finish:'steel',cornerRadius:.01}),...[-1.4,-.7,0,.7,1.4].map(x=>plate(x,.46,.303,.012,.74,.006,'#8d989d')),flat(0,.895,0,4.24,.03,.64,'#dfe4e6',{finish:'steel'}),plate(0,1.6,-.29,4.2,1.36,.03,'#f3ece0',{finish:'gloss'}),plate(0,2.2,-.265,4.2,.16,.03,RED,{finish:'gloss'}),
 // 햄버거 선반 — 뒤로 갈수록 높다
 ...[0,1].flatMap(r=>[box(-1.39,R(1.1+r*.36),-.02,1.3,.02,.52,'silver',{rotate:[.2,0,0]}),...X.flatMap((x,i)=>[-.14,.1].flatMap((z,j)=>wrapped(x,R(1.115+r*.36-z*.2),z,cycle(['#f2c14a','#f7f1e4','#d9593f','#f7f1e4'],i+j+r),1.15)))]),...[-2.06,-.72].map(x=>side(x,1.24,-.02,.02,.7,.5,'silver')),plate(-1.39,1.83,.06,1.3,.06,.2,'#ffcf8a',{finish:'glow'}),
 // 튀김 받이와 상자
 box(.12,.97,-.02,.9,.12,.44,'#aeb8bc',{finish:'steel',cornerRadius:.01}),ball(.12,1.02,-.05,.4,.1,.18,'#efbd45',{finish:'fabric'}),...[-.2,0,.2,.4].flatMap((x,i)=>fries(R(x+.02),.915,.24,1.35+i%2*.1)),
 // 음료 기계
 box(1.35,1.32,-.06,1.0,.8,.38,'#c9473a',{finish:'gloss',cornerRadius:.02}),plate(1.35,1.52,.134,.9,.22,.01,'#ffffff',{finish:'glow'}),...many(4,i=>{const x=R(1.0+i*.235);return [plate(x,1.52,.142,.14,.16,.006,cycle(['#7a4a2c','#f0892f','#5fb37a','#e9ecee'],i),{finish:'gloss'}),cyl(x,1.36,.13,.016,.08,'#23282c',{sides:10})];}),flat(1.35,.94,.12,1.0,.05,.34,'#8d989d',{finish:'steel'}),...[1.0,1.235].flatMap(x=>paperCup(x,.965,.14,'#f7f3ea',1.2)),...many(3,i=>[cyl(R(1.95),R(.95+i*.05),-.05,.05,.1,'#f7f3ea',{top:1.25,sides:16})])];};
/** 차에서 보는 주문판 — 두 기둥 사이의 판에 화면을 단다(앞면 z .05). 머리에 차 그림과 화살표 */
const driveBoard=()=>[flat(0,.03,0,1.66,.06,.46,DARK,{finish:'paint'}),...[-1,1].map(s=>plate(s*.74,1.2,0,.1,2.3,.14,DARK,{finish:'paint'})),plate(0,1.42,0,1.4,1.62,.08,'#2b3338',{finish:'satin'}),plate(0,.45,0,1.38,.32,.06,'#ece4d5',{finish:'satin'}),
 box(0,2.42,.02,1.66,.34,.24,RED,{finish:'gloss',cornerRadius:.03}),ext('z',move(CAR,-.3,2.43,.46),.012,'#fff8ea',{at:.146,finish:'glow'}),...[-.43,-.17].map(x=>cyl(x,2.355,.15,.05,.012,'#fff8ea',{rotate:[HALF,0,0],finish:'glow',sides:16})),ext('z',move(ARROW,.42,2.42,.24,-90),.012,'#ffd76a',{at:.146,finish:'glow'})];
/** 주문 마이크 기둥 — 둥근 스피커와 불 켜진 단추, 작은 비막이 지붕 */
const intercom=()=>[flat(0,.02,0,.34,.04,.34,DARK,{finish:'paint'}),plate(0,.6,0,.16,1.14,.12,DARK,{finish:'paint'}),box(0,1.12,.02,.34,.5,.2,'#ece4d5',{finish:'satin',cornerRadius:.03}),cyl(0,1.22,.126,.1,.012,'#2b3338',{rotate:[HALF,0,0],finish:'matte',sides:20}),...[.03,.06].map(r=>({...cyl(0,1.22,.133,r,.004,'#8d989d',{rotate:[HALF,0,0],sides:16}),})),cyl(0,1.0,.126,.036,.014,'#5fd08a',{rotate:[HALF,0,0],finish:'glow',sides:16}),box(0,1.41,.08,.42,.03,.36,RED,{finish:'gloss',rotate:[.18,0,0]})];
/** 차로 바닥 — 노란 가장자리와 흰 화살표. x 방향으로 지나간다 */
const driveLane=()=>[flat(0,.003,0,6.6,.006,2.5,'#878d8f',{finish:'matte'}),...[-1,1].map(s=>flat(0,.0068,R(s*1.16),6.6,.003,.09,'#f0c04a',{finish:'matte'})),...[-2.55,2.78].map(x=>ext('y',[[.5,0],[.08,.36],[.08,.13],[-.42,.13],[-.42,-.13],[.08,-.13],[.08,-.36]].map(([u,v])=>[R(x+u*.95),R(v*1.15)]),.003,'#f7f4ea',{at:.0075,finish:'matte'}))];
/** 높이 제한 틀 — 차로 위에 사슬로 매단 줄무늬 막대 */
const clearance=()=>[...[-1.24,1.24].flatMap(x=>[flat(x,.015,0,.26,.03,.26,DARK,{finish:'paint'}),plate(x,1.3,0,.09,2.6,.09,YELLOW,{finish:'paint'})]),plate(0,2.56,0,2.56,.12,.1,YELLOW,{finish:'paint'}),...[-.8,.8].map(x=>cyl(x,2.38,0,.008,.26,'silver',{sides:6})),...many(8,i=>[plate(R(-.98+i*.28),2.2,0,.28,.13,.06,i%2?'#24292c':YELLOW,{finish:'satin'})])];

// ── 픽업 · 배달 ──
/** 주문 찾는 선반 — 불 켠 열두 칸에 봉투 · 피자 상자 · 음료. 머리판에 배달 오토바이와 봉투 그림 */
const pickupRack=()=>{const W=2.6,xs=[-.945,-.315,.315,.945],ys=[.34,.86,1.38],out=[box(0,.12,0,W,.24,.44,'#5a4a42',{finish:'matte',cornerRadius:.008}),...[-1.275,-.63,0,.63,1.275].map(x=>side(x,1.04,0,.03,1.62,.44,'wood',{finish:'wood'})),plate(0,1.04,-.21,W-.04,1.6,.02,'#f8f1e2',{finish:'satin'}),...[.245,.765,1.285].map(y=>flat(0,y,0,W-.02,.03,.43,'wood',{finish:'wood'})),
  box(0,2.0,.0,W,.42,.46,'#2f8f86',{finish:'satin',cornerRadius:.02}),...[1.79,1.27,.75].map(y=>plate(0,y,.17,W-.1,.012,.03,'#fff3d2',{finish:'glow'})),
  ext('z',move(SCOOT,-.62,2.0,.36),.012,'#fff8ea',{at:.236,finish:'glow'}),...[-.76,-.49].map(x=>cyl(x,1.905,.24,.045,.012,'#fff8ea',{rotate:[HALF,0,0],finish:'glow',sides:16})),ext('z',move(BAG,.62,2.0,.32),.012,'#fff8ea',{at:.236,finish:'glow'}),plate(0,2.0,.236,.02,.24,.012,'#fff8ea',{finish:'glow'})];
 const item=[c=>[...paperSack(c[0]-.08,c[1],.04,.26,.36,.17),...paperCup(c[0]+.16,c[1],.06,'#f7f3ea',1.25)],c=>[...many(3,i=>[box(c[0],R(c[1]+.03+i*.06),.02,.38,.05,.36,i%2?'#f7f1e4':'#efe4cd',{finish:'card',cornerRadius:.004})]),plate(c[0],R(c[1]+.18),.05,.2,.004,.2,'#d9593f')],c=>[...paperSack(c[0]-.12,c[1],.03,.22,.3,.15,'#2f8f86'),...paperSack(c[0]+.12,c[1],.06,.22,.34,.15,'#2f8f86')],c=>[box(c[0],R(c[1]+.05),.04,.3,.1,.2,'#cfae7c',{finish:'card'}),...[-.08,.08].flatMap(u=>paperCup(R(c[0]+u),R(c[1]+.06),.05,'#f7f3ea',1.3))]];
 [[0,2],[1,0],[3,0],[0,1],[2,1],[3,2],[0,0],[1,2],[2,2],[1,1]].forEach(([c,r],i)=>{const y=R(ys[r]-.08);out.push(...item[(i+c)%4]([xs[c],y]));});
 for(const [i,y]of ys.entries())for(const [c,x]of xs.entries())out.push(plate(R(x-.2),R(y-.095),.222,.1,.05,.01,(c+i)%4===3?'#cdd4d6':'#5fd08a',{finish:'glow'}));return out;};
/** 바닥에 붙인 둥근 자리 표시 — 배달 기사 · 포장 손님이 서는 곳 */
const floorMark=(m,icon,wheels)=>[ext('y',oval(.72,.72,0,0,40),.006,m,{at:.003,finish:'matte'}),pierced('y',oval(.67,.67,0,0,40),[oval(.63,.63,0,0,40)],.003,'#fff8ea',{at:.0075,finish:'matte'}),ext('y',move(icon,0,-.06,.82).map(([u,v])=>[u,-v]),.003,'#fff8ea',{at:.0075,finish:'matte'}),...(wheels?[[-.3,-.24],[.28,-.24]].map(([u,v])=>ext('y',oval(.1,.1,u,-v+.06,18),.004,'#fff8ea',{at:.008,finish:'matte'})):[])];
/** 배달 가방과 헬멧 — 네모난 보온 가방 위에 헬멧을 얹었다 */
const riderBag=()=>[box(0,.25,0,.5,.5,.46,'#e07a2f',{finish:'fabric',cornerRadius:.035}),box(0,.5,.0,.52,.08,.48,'#c9641f',{finish:'fabric',cornerRadius:.03}),plate(0,.3,.234,.5,.05,.006,'#eef1ee',{finish:'glow'}),side(.253,.3,0,.006,.05,.46,'#eef1ee',{finish:'glow'}),ext('z',move(SCOOT,0,.15,.22),.006,'#fff4e2',{at:.235}),...[-.14,.14].map(x=>tube([[x,.46,-.22],[x,.36,-.3],[x,.12,-.24]],.018,'#3a3f43',{bend:.05,finish:'fabric'})),
 // 헬멧 — 둥근 겉껍데기, 앞을 두른 짙은 보안면, 턱
 lathe(0,.54,-.01,[[0,0],[.12,0],[.15,.05],[.162,.13],[.15,.22],[.11,.285],[.05,.31],[0,.315]],'#f2c23a',{finish:'gloss'}),box(0,.69,.095,.25,.115,.14,'#1d2a33',{finish:'gloss',cornerRadius:.055}),box(0,.585,.1,.2,.07,.13,'#f2c23a',{finish:'gloss',cornerRadius:.03})];
/** 창틀 — 겉테와 세로 살. 폭 w · 높이 h, 바닥이 y=0 */
const casement=(w,h,cols,m='#46525a',{d=.09,t=.05}={})=>[plate(0,R(h/2),.004,w,h,.008,m),...[-1,1].map(s=>plate(R(s*(w-t)/2),R(h/2),R(d/2+.004),t,h,d,m,{finish:'paint'})),...[t/2,h-t/2].map(y=>plate(0,R(y),R(d/2+.004),R(w-t*2-.002),t,d,m,{finish:'paint'})),...many(cols-1,i=>[plate(R(-w/2+w*(i+1)/cols),R(h/2),R(d*.72),.034,R(h-t*2),R(d*.5),m,{finish:'paint'})])];
/** 가게 앞에 선 배달 오토바이가 보이는 창 — 짐받이에 보온 상자 */
const scooterWindow=()=>{const z=.012,wheelAt=(x,y,r)=>[cyl(x,y,.036,r,.03,'#23282c',{rotate:[HALF,0,0],sides:24}),cyl(x,y,.038,R(r*.55),.032,'#c9d0d3',{rotate:[HALF,0,0],finish:'steel',sides:20})],P=(pts,d,m,at=.04)=>ext('z',pts.map(p=>p.map(R)),d,m,{at,finish:'gloss',bevel:.005});
 return [...casement(2.7,1.8,2),paint(rect(0,1.2,2.6,1.1),z,'#bfdcea'),paint([[-1.3,.7],[-1.3,1.3],[-.95,1.3],[-.95,1.55],[-.5,1.55],[-.5,1.15],[-.1,1.15],[-.1,1.42],[.4,1.42],[.4,1.05],[.8,1.05],[.8,1.6],[1.3,1.6],[1.3,.7]],R(z+.002),'#9fb7c4'),...[[-.72,1.38],[-.72,1.18],[.15,1.27],[.15,1.08],[1.05,1.42],[1.05,1.2],[1.05,.98]].map(([x,y])=>paint(rect(x,y,.3,.09),R(z+.0035),'#dcecf3')),
  paint(rect(0,.4,2.6,.7),R(z+.004),'#c6c9c6'),paint(rect(0,.7,2.6,.12),R(z+.005),'#8f979b'),paint(rect(0,.1,2.6,.1),R(z+.005),'#f0c04a'),blot(1.02,.98,.2,.24,R(z+.006),'#6f9a5e'),paint(rect(1.02,.75,.05,.3),R(z+.006),'#7a5c43'),blot(.0,.17,.85,.05,R(z+.006),'#a7aba9'),
  ...wheelAt(-.62,.36,.2),...wheelAt(.66,.36,.2),P([[-.62,.36],[-.5,.62],[-.05,.66],[.02,.4],[.3,.34],[.42,.4],[.5,.98],[.42,1.04],[.5,1.12],[.62,1.02],[.64,.72],[.78,.6],[.74,.5],[.56,.56],[.46,.27],[-.1,.25],[-.32,.27],[-.5,.38]],.05,'#d9473a'),P([[-.6,.63],[-.05,.67],[.0,.75],[-.3,.78],[-.6,.72]],.06,'#2b3035',.045),P(rect(-.62,1.02,.56,.54),.07,'#2f8f86',.05),P(rect(-.62,1.27,.6,.06),.075,'#257169',.05),plate(-.62,1.0,.088,.56,.05,.004,'#f4f2ea',{finish:'glow'}),tube([[.5,1.06,.05],[.36,1.16,.06],[.3,1.15,.06]],.016,'#2b3035'),ball(.62,.93,.07,.05,.06,.03,'#fff6d8',{finish:'glow'})];};

// ── 주유소 ──
/** 주유소 지붕 — 뒤쪽 한 줄만 남기고 잘라 냈다. 두 기둥 위의 흰 지붕과 색 띠, 물방울 표지 */
const gasCanopy=()=>{const W=4.7;return [flat(0,.17,0,W,.32,1.25,'#f3f4f1',{finish:'paint'}),flat(0,.332,0,W-.2,.006,1.05,'#dfe3e1',{finish:'matte'}),plate(0,.2,.64,W+.02,.24,.05,'#2f6fb0',{finish:'gloss'}),plate(0,.045,.64,W+.02,.05,.055,YELLOW,{finish:'gloss'}),side(W/2+.012,.2,.01,.05,.24,1.3,'#2f6fb0',{finish:'gloss'}),side(W/2+.012,.045,.01,.055,.05,1.3,YELLOW,{finish:'gloss'}),
 cyl(1.9,.21,.68,.26,.05,'#f7f8f5',{rotate:[HALF,0,0],finish:'gloss'}),ext('z',move(DROP,1.9,.21,.4),.014,RED,{at:.712,finish:'glow'}),...[-1.4,0,1.4].map(x=>flat(x,.002,.1,.5,.02,.3,'#fff8e0',{finish:'glow'}))];};
/** 지붕을 받치는 기둥 */
const gasPost=()=>[box(0,1.28,0,.26,2.56,.26,'#eef0ee',{finish:'paint',cornerRadius:.02}),box(0,.5,0,.28,.9,.28,'#2f6fb0',{finish:'gloss',cornerRadius:.02}),box(0,.98,0,.285,.05,.285,YELLOW,{finish:'gloss'})];
/** 노란 노즐을 뽑아 쓰는 주유기 — 앞뒤에 표시창, 앞에 남은 노즐 둘. 호스는 왼쪽 뒤 바닥까지 이어져 차의 노즐과 만난다 */
const gasPump=()=>[flat(0,.02,0,.98,.04,.52,DARK,{finish:'paint'}),box(0,.62,0,.9,1.16,.46,'#eef0ee',{finish:'gloss',cornerRadius:.03}),box(0,1.42,0,.92,.44,.48,'#2f6fb0',{finish:'gloss',cornerRadius:.03}),box(0,1.72,0,.98,.17,.52,'#f7f8f5',{finish:'gloss',cornerRadius:.04}),plate(0,1.72,.262,.72,.09,.006,YELLOW,{finish:'glow'}),
  ...[1,-1].flatMap(s=>[plate(0,1.42,R(s*.243),.6,.3,.006,'#1d2a33',{finish:'gloss'}),...[.08,0,-.08].map((d,i)=>plate(-.06,R(1.42+d),R(s*.248),.36,.045,.004,cycle(['#8fe0b0','#bfe4f3','#8fe0b0'],i),{finish:'glow'})),plate(0,.95,R(s*.233),.5,.26,.006,'#dfe3e1',{finish:'satin'})]),
  // 남은 노즐 — 초록 경유 · 빨강 고급
  ...[0,.27].flatMap((x,i)=>[box(x,.76,.27,.09,.2,.09,i?RED:'#3f9a5f',{finish:'gloss',cornerRadius:.02}),tube([[x,.86,.3],[x,.92,.34],[x,.9,.4]],.016,'silver'),tube([[R(x+.02),.68,.29],[R(x+.05),.3,.4],[R(x+.1),.24,.36],[R(x+.13),.6,.25]],.017,'#23282c',{bend:.1,finish:'rubber'})]),
  tube([[-.44,1.3,0],[-.6,1.34,-.03],[-.66,.8,-.12],[-.7,.12,-.3],[-.71,.05,-.672],[-.73,.05,-.96]],.026,'#23282c',{bend:.2,finish:'rubber'})];
/** 주유 중인 승용차 — 왼쪽 뒤(+X) 주유구에 노란 노즐이 꽂혀 있고 호스가 바닥으로 늘어진다 */
const gasCar=()=>[...car({kind:'sedan',color:'#e3e7e6'}),side(.912,.84,-1.22,.02,.2,.2,'#c9d0d1',{finish:'gloss'}),...put([cyl(0,.01,-.02,.02,.16,'silver',{rotate:[HALF,0,0],sides:10}),box(0,0,.16,.08,.09,.24,YELLOW,{finish:'gloss',cornerRadius:.025}),box(0,-.11,.2,.06,.18,.07,YELLOW,{finish:'gloss',cornerRadius:.022})],.93,.86,-1.42,90),tube([[1.2,.85,-1.42],[1.3,.8,-1.44],[1.31,.3,-1.52],[1.31,.06,-1.62]],.026,'#23282c',{bend:.12,finish:'rubber'})];
/** 주유 요금 탑 — 위에 물방울 표지, 가운데 화면 자리(앞면 z .13), 아래 유종 색 세 줄 */
const gasTotem=()=>[flat(0,.02,0,1.62,.04,.5,DARK,{finish:'paint'}),box(0,1.53,0,1.5,3.02,.22,'#eef0ee',{finish:'paint',cornerRadius:.03}),box(0,2.77,.02,1.54,.56,.24,'#2f6fb0',{finish:'gloss',cornerRadius:.04}),cyl(0,2.77,.142,.22,.02,'#f7f8f5',{rotate:[HALF,0,0],finish:'glow'}),ext('z',move(DROP,0,2.77,.32),.012,RED,{at:.158,finish:'glow'}),
 ...[[1.08,YELLOW],[.78,'#3f9a5f'],[.48,RED]].flatMap(([y,m])=>[plate(-.44,y,.114,.42,.22,.012,m,{finish:'gloss'}),plate(.24,y,.114,.78,.22,.012,'#22292d',{finish:'gloss'}),...[-.02,.16,.34,.5].map(x=>plate(x,y,.122,.1,.13,.004,'#ffd76a',{finish:'glow'}))])];
/** 주유 자리 바닥 — 차선 두 줄과 화살표, 가운데 주유기 자리(빗금) */
const gasLane=()=>[...[-3.05,-.48,1.3,3.12].map(x=>flat(x,.004,0,.08,.006,5.0,'#f7f4ea',{finish:'matte'})),flat(.5,.003,-.35,1.0,.004,4.3,'#d9c06a',{finish:'matte'}),...many(9,i=>[ext('y',[[.03,-.3],[.97,-.78],[.97,-.56],[.03,-.08]].map(([u,v])=>[u,R(v-1.75+i*.47)]),.003,'#f6efd8',{at:.0065,finish:'matte'})]),ext('y',move([[0,-.5],[.36,-.06],[.13,-.06],[.13,.46],[-.13,.46],[-.13,-.06],[-.36,-.06]],2.21,.9,1.1,180),.004,'#f7f4ea',{at:.004,finish:'matte'})];

// ── 셀프 세차장 ──
/** 거품 한 무더기 — 납작한 공 셋 */
const suds=(x,y,z,k=1)=>[[0,0,0,1],[.62,.02,.18,.72],[-.55,.0,.26,.66],[.12,.01,-.52,.62]].map(([u,v,w,s])=>ball(R(x+u*.2*k),R(y+v*k),R(z+w*.2*k),R(.15*s*k),R(.085*s*k),R(.15*s*k),'#ffffff',{finish:'satin',segments:[12,8]}));
/** 거품을 덮어쓴 승용차 — 지붕 · 보닛 · 문에 흰 거품, 옆으로 흘러내린다 */
const foamCar=()=>[...car({kind:'sedan',color:'#b5443a'}),...[[-.36,1.48,-.6,1.8],[.28,1.49,-.42,1.8],[0,1.49,.04,1.8],[0,.98,1.35,1.9],[.55,.95,1.5,1.6],[-.55,.96,1.35,1.7],[.05,.87,1.9,1.4],[0,1.03,-1.82,1.8]].flatMap(([x,y,z,k])=>suds(x,y,z,k)),
 ...[-1,1].flatMap(s=>[[.94,-1.0,.9],[.9,-.35,1.05],[.78,.35,.95],[.84,1.0,.8],[.6,-.7,.7],[.55,.75,.6]].flatMap(([y,z,k])=>[ball(R(s*.9),y,z,R(.05*k),R(.17*k),R(.17*k),'#ffffff',{finish:'satin',segments:[10,8]}),ball(R(s*.9),R(y-.17*k),R(z+.08*k),R(.035*k),R(.12*k),R(.06*k),'#ffffff',{finish:'satin',segments:[8,6]})])),...[[-.5,.62],[0,.6],[.5,.63]].map(([x,y])=>ball(x,y,2.26,.17,.13,.04,'#ffffff',{finish:'satin',segments:[10,8]}))];
/** 세차 칸 뒷벽 — 물결 무늬 판, 거품 솔과 고압 분사기 걸이, 위에서 돌아 나오는 호스 팔. 가운데는 화면 자리(앞면 z .1) */
const washBay=()=>{const W=5.6,wave=(y,m,a)=>ext('z',[...many(29,i=>{const x=-W/2+.12+i*(W-.24)/28;return [[R(x),R(y+Math.sin(x*3.1)*a)]];}),...many(29,i=>{const x=W/2-.12-i*(W-.24)/28;return [[R(x),R(y-.2+Math.sin(x*3.1)*a)]];})],.012,m,{at:.05,finish:'gloss'});
 return [...[-1,1].map(s=>box(R(s*(W/2-.06)),1.25,0,.12,2.5,.16,'#2f6fb0',{finish:'paint',cornerRadius:.02})),plate(0,1.18,0,R(W-.24),2.2,.08,'#eaf2f5',{finish:'gloss'}),wave(.95,'#8fc7e0',.07),wave(.62,'#4f9fcf',.07),wave(.3,'#2f7fb8',.05),box(0,2.42,.03,W,.26,.2,'#2f6fb0',{finish:'paint',cornerRadius:.02}),plate(0,2.42,.136,1.1,.1,.006,'#fff8e0',{finish:'glow'}),
  // 분사기 걸이와 솔 걸이
  ...[[-1.95,'#d9473a',0],[1.95,YELLOW,1]].flatMap(([x,m,brush])=>[box(x,1.28,.09,.34,.5,.1,m,{finish:'gloss',cornerRadius:.03}),plate(x,1.4,.143,.2,.1,.006,'#fff8e0',{finish:'glow'}),...(brush?[tube([[x,1.02,.2],[x,.5,.24],[x,.34,.26]],.018,'silver'),box(x,.26,.27,.34,.16,.12,'#3f9ac0',{finish:'fabric',cornerRadius:.03})]:[tube([[x,1.1,.17],[x,1.18,.26],[x,.42,.3]],.016,'#23282c'),tube([[x,1.1,.2],[R(x+.3),.4,.3],[R(x+.12),.16,.34],[R(x-.2),.3,.2],[R(x-.12),1.02,.15]],.02,'#23282c',{bend:.16,finish:'rubber'})])]),
  // 거품 방울 표지
  ...[[-.95,1.86,.13],[-.68,1.98,.08],[.95,1.9,.12],[.7,2.0,.07],[1.2,2.02,.06]].map(([x,y,r])=>cyl(x,y,.05,r,.014,'#bfe0ee',{rotate:[HALF,0,0],finish:'gloss',sides:20}))];};
/** 머리 위 호스 팔 — 벽에서 뻗어 나와 고압 호스를 늘어뜨린다 */
const washBoom=()=>[tube([[0,.04,-.7],[0,.1,-.6],[0,.12,.62]],.028,'silver',{bend:.05}),tube([[0,.1,.62],[0,-.35,.68],[.05,-1.15,.62]],.02,'#23282c',{bend:.2,finish:'rubber'}),box(0,.02,-.72,.16,.24,.06,'#2f6fb0',{finish:'paint',cornerRadius:.015})];
/** 요금 조작 기둥 — 색 단추와 카드 자리 */
const washPost=()=>[flat(0,.02,0,.42,.04,.36,DARK,{finish:'paint'}),box(0,.76,0,.36,1.46,.24,'#eef0ee',{finish:'gloss',cornerRadius:.04}),box(0,1.36,.01,.38,.3,.26,'#2f6fb0',{finish:'gloss',cornerRadius:.04}),plate(0,1.36,.142,.26,.18,.006,'#bfe4f3',{finish:'glow'}),...[['#d9473a',-.09,1.06],['#5fb37a',.09,1.06],[YELLOW,-.09,.88],['#8e7cc3',.09,.88]].map(([m,x,y])=>cyl(x,y,.126,.05,.02,m,{rotate:[HALF,0,0],finish:'glow',sides:16})),plate(0,.66,.124,.16,.05,.01,'#23282c')];
/** 진공청소기 기둥 — 굵은 주름 호스가 걸린 셀프 세차장 청소기 */
const washVacuum=()=>[flat(0,.02,0,.62,.04,.56,DARK,{finish:'paint'}),cyl(0,.62,0,.24,1.16,YELLOW,{finish:'gloss'}),cyl(0,1.24,0,.245,.1,'#eef0ee',{finish:'gloss'}),lathe(0,1.29,0,[[0,0],[.24,0],[.2,.12],[.08,.18],[0,.18]],YELLOW,{finish:'gloss'}),plate(0,.82,.245,.22,.3,.03,'#eef0ee',{finish:'satin'}),plate(0,.88,.262,.14,.09,.006,'#bfe4f3',{finish:'glow'}),tube([[.2,1.1,.06],[.44,1.3,.1],[.5,.7,.16],[.4,.2,.24],[.1,.12,.36],[-.24,.16,.32],[-.3,.7,.2],[-.24,.98,.1]],.045,'#3a4348',{bend:.2,finish:'rubber'}),tube([[-.24,.98,.1],[-.26,1.2,.12]],.03,'#2f6fb0',{finish:'satin'})];
/** 물과 거품이 흐른 바닥 — 배수 홈과 물웅덩이 */
const washFloor=()=>[flat(0,.003,0,5.4,.006,3.5,'#a9b7bc',{finish:'gloss'}),...[-1,1].map(s=>flat(0,.0068,R(s*1.7),5.4,.003,.07,'#f7f4ea',{finish:'matte'})),flat(0,.0068,.0,5.2,.004,.14,'#4a5358',{finish:'matte'}),...[[-1.9,1.05,.42,.2],[-1.3,1.3,.3,.13],[1.5,1.1,.5,.2],[2.1,.85,.26,.14],[.2,1.35,.36,.14],[2.35,-.2,.2,.3]].map(([x,z,a,b])=>ext('y',oval(a,b,x,z,20),.004,'#f8fbfb',{at:.0075,finish:'satin'}))];
/** 거품 양동이와 스펀지 */
const washBucket=()=>[lathe(0,0,0,[[0,0],[.13,0],[.165,.3],[.175,.3],[.17,.32],[.15,.32],[.12,.03],[0,.03]],'#f0b93a',{finish:'gloss'}),...suds(0,.31,0,.72),box(.24,.05,.12,.2,.1,.13,'#f2d25a',{finish:'fabric',cornerRadius:.03,rotate:[0,.5,0]}),tube([[-.165,.3,0],[-.1,.45,0],[.1,.45,0],[.165,.3,0]],.007,'silver',{bend:.08})];

// ── 스시 · 오마카세 ──
const WOODY='#c9a271',HINOKI='#e6c99a',INK='#26303f';
/** 초밥 한 줄 — 흰 밥 위의 회 n 점. (x, y, z) 가운데 */
const sushiRow=(x,y,z,n,seed=0,k=1)=>[line(many(n,i=>[R(x+(i-(n-1)/2)*.092*k)]),y,z,[[-.03,0],[-.026,.034],[.026,.034],[.03,0]],R(.105*k),'#fbf8f0',{k,finish:'fabric'}),...many(n,i=>[ext('x',[[-.06,.034],[-.055,.052],[.055,.052],[.06,.034]].map(([u,v])=>[R(z+u*k),R(y+v*k)]),R(.066*k),cycle(NETA,i+seed),{at:R(x+(i-(n-1)/2)*.092*k),finish:'gloss'})])];
const NETA=['#ee8a52','#c8394a','#f3dcd2','#f1c04c','#e8a08f','#b8304a'];
/** 검은 접시에 올린 초밥 — n 점 */
const sushiPlate=(x,y,z,n=4,seed=0)=>[slab(x,R(y+.012),z,.46,.022,.2,'#22262a',{r:.02,finish:'gloss'}),...sushiRow(x,R(y+.023),z,n,seed,1.05)];
/** 스시 바 — 손님 쪽(+Z) 상판 1.04, 요리사 쪽 높은 턱에 횟감 유리장과 초밥 배. 앞에는 네 사람의 접시와 찻잔 */
const sushiCounter=()=>{const W=4.5;return [plate(0,.5,.1,W-.1,.96,.5,'#7a5a40',{finish:'wood'}),plate(0,.06,.14,W-.16,.12,.5,'#2b2623',{finish:'matte'}),...many(23,i=>[plate(R(-2.09+i*.19),.54,.365,.05,.82,.03,WOODY,{finish:'wood'})]),surface(flat(0,1.02,.22,W,.045,.56,HINOKI,{finish:'wood'})),box(0,1.12,-.24,W,.2,.4,'#6b4d36',{finish:'wood',cornerRadius:.006}),flat(0,1.235,-.24,W+.02,.035,.44,HINOKI,{finish:'wood'}),
 // 횟감 유리장 — 얼음 위의 연어 · 참치 · 도미 · 계란 · 새우
 box(-1.05,1.285,-.24,2.0,.07,.34,'#dfe8ec',{finish:'steel',cornerRadius:.01}),flat(-1.05,1.326,-.24,1.94,.02,.29,'#f6fbfd',{finish:'satin'}),...['#ee8a52','#c8394a','#f6e4dc','#f1c04c','#e8866c','#b8304a','#f3dcd2'].flatMap((c,i)=>{const x=R(-1.86+i*.27);return [soft(x,1.372,-.24,.2,.08,.22,c,{radius:.022,finish:'gloss',round:2}),...(i===0||i===4?[-.055,0,.055].map(u=>box(R(x+u),1.4135,-.24,.012,.006,.2,'#fbe6d6')):[])];}),
 ...[-1,1].map(s=>side(R(-1.05+s*.99),1.45,-.24,.014,.26,.34,'#bcd6de',{finish:'glass'})),plate(-1.05,1.45,-.405,1.98,.26,.01,'#bcd6de',{finish:'glass'}),...[-.41,-.07].map(z=>tube([[-2.04,1.585,z],[-.06,1.585,z]],.009,'silver',{finish:'chrome'})),
 // 초밥 배
 ext('z',[[-.5,.06],[-.38,-.0],[.38,.0],[.5,.09],[.47,.12],[.34,.06],[-.34,.05],[-.46,.1]].map(([u,v])=>[R(1.15+u),R(1.256+v)]),.3,'#a8713f',{at:-.24,finish:'wood'}),flat(1.15,1.31,-.24,.74,.012,.27,HINOKI,{finish:'wood'}),...[0,1].flatMap(r=>sushiRow(1.15,1.316,R(-.31+r*.135),7,r*2+1,1.02)),
 // 자리마다 접시 · 찻잔 · 간장 종지
 ...[-1.65,-.55,.55,1.65].flatMap((x,i)=>[...sushiPlate(x,1.043,.2,4,i),cyl(R(x+.33),1.1,.2,.036,.115,cycle(['#5f7f78','#8a5a44'],i),{finish:'ceramic',sides:16}),cyl(R(x-.32),1.055,.22,.045,.022,'#f3efe4',{finish:'ceramic',sides:16}),cyl(R(x-.32),1.0675,.22,.036,.004,'#3a2018',{sides:16}),box(R(x+.02),1.05,.36,.24,.01,.014,'#8a5a44')])];};
/** 등받이가 낮은 나무 바 의자 — 앉는 높이 0.72 */
const sushiStool=()=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>tube([[sx*.15,.68,sz*.14],[sx*.19,0,sz*.18]],.017,'#5b4433',{finish:'wood'}))),...[-1,1].map(s=>tube([[s*.18,.24,-.17],[s*.18,.24,.17]],.011,'#5b4433',{finish:'wood'})),tube([[-.18,.24,.17],[.18,.24,.17]],.013,'#5b4433',{finish:'wood'}),surface(soft(0,.7,0,.41,.05,.4,'#d9c3a0',{radius:.022,crown:.006,finish:'leather'})),...[-1,1].map(s=>tube([[s*.17,.68,-.17],[s*.18,.95,-.22]],.013,'#5b4433',{finish:'wood'})),box(0,.93,-.22,.42,.11,.022,WOODY,{finish:'wood',cornerRadius:.01,rotate:[-.16,0,0]})];
/** 주방으로 드는 문의 노렌 — 짙은 남색 천 세 폭에 흰 물결과 물고기 */
const noren=()=>{const cloth=(x,i)=>ext('z',[[-.29,1.86],[.29,1.86],[.285,.98+i%2*.02],[-.285,.98]].map(([u,v])=>[R(x+u),v]),.02,i===1?'#2f4670':'#27395c',{at:.11,finish:'fabric'});
 return [...[-1,1].map(s=>plate(s*.98,1.05,.05,.1,2.1,.12,'#5b4433',{finish:'wood'})),plate(0,2.07,.05,2.06,.12,.13,'#5b4433',{finish:'wood'}),plate(0,1.0,.006,1.86,2.0,.01,'#ffe2b0',{finish:'glow'}),...[.35,.62].map(y=>plate(0,y,.016,1.5,.03,.01,'#c99a62')),plate(-.4,.86,.018,.5,.42,.01,'#d9b07a'),plate(.42,.8,.018,.46,.3,.01,'#b98a58'),tube([[-.96,1.88,.11],[.96,1.88,.11]],.014,WOODY,{finish:'wood'}),...[-.61,0,.61].map(cloth),
  // 물고기와 물결 — 가운데 폭의 흰 무늬
  ext('z',smooth([[-.2,1.46],[-.08,1.56],[.08,1.55],[.17,1.47],[.25,1.55],[.25,1.38],[.17,1.45],[.08,1.38],[-.08,1.37]],3),.006,'#f7f3e8',{at:.124,finish:'fabric'}),cyl(-.11,1.475,.129,.014,.004,'#27395c',{rotate:[HALF,0,0],sides:10}),...[-.61,.61].flatMap(x=>[0,1].map(k=>({shape:'torus',position:[x,R(1.46-k*.0),.121],size:[R(.17-k*.07),R(.17-k*.07),.012],material:'#f7f3e8'}))),...[-.61,0,.61].map(x=>plate(x,1.1,.122,.5,.018,.004,'#f7f3e8'))];};
/** 벽에 걸린 종이 초롱 — 붉은 몸통에 검은 테 */
const lantern=(m='#c8392f')=>[plate(0,.62,.01,.09,.2,.02,'#5b4433',{finish:'wood'}),tube([[0,.66,.02],[0,.7,.1],[0,.68,.2]],.012,'#2b2623'),lathe(0,.05,.2,[[0,0],[.08,0],[.12,.05],[.155,.16],[.16,.27],[.155,.38],[.12,.49],[.08,.54],[0,.54]],m,{finish:'glow'}),...[.045,.6].map(y=>cyl(0,y,.2,.085,.035,'#23262a',{sides:20})),...[.14,.23,.32,.41,.5].map((y,i)=>({shape:'torus',position:[0,R(y),.2],size:[[.147,.164,.166,.16,.138][i],[.147,.164,.166,.16,.138][i],.006],material:'#8f2620',rotate:[HALF,0,0]}))];
/** 술병 선반 — 벽에 걸린 두 단 나무 선반에 사케 병과 도자기 */
const sakeShelf=()=>{const bottle=(x,y,m,cap,k=1)=>[lathe(x,y,.15,[[0,0],[.045*k,0],[.047*k,.02*k],[.047*k,.2*k],[.02*k,.27*k],[.016*k,.35*k],[0,.35*k]],m,{finish:'gloss'}),cyl(x,R(y+.355*k),.15,.018*k,.03,cap,{sides:12}),plate(x,R(y+.11*k),R(.15+.0475*k),R(.06*k),R(.1*k),.003,'#f6efdf')];
 return [...[0,.5].flatMap(y=>[slab(0,R(y+.015),.13,1.78,.03,.26,WOODY,{r:.006,finish:'wood'})]),...[-1,1].map(s=>side(s*.84,.42,.13,.025,.84,.24,WOODY,{finish:'wood'})),...[-.7,-.55,-.4,-.25].flatMap((x,i)=>bottle(x,.03,cycle(['#5a7f4f','#6b4a32','#e9eee6','#39556f'],i),cycle(['#c9a35a','#c8392f'],i),1.05)),...[.0,.17,.34].flatMap((x,i)=>bottle(x,.53,cycle(['#6b4a32','#5a7f4f','#e9eee6'],i),'#c9a35a',.95)),...[[-.6,.53,'#8a5a44'],[-.33,.53,'#5f7f78'],[.6,.53,'#3f5472']].flatMap(([x,y,m])=>[lathe(x,y,.14,[[0,0],[.05,0],[.1,.07],[.11,.1],[.1,.1],[.05,.03],[0,.03]],m,{finish:'ceramic'}),lathe(x,R(y+.035),.14,[[0,0],[.05,0],[.1,.07],[.11,.1],[.1,.1],[.05,.03],[0,.03]],m,{finish:'ceramic',tone:.2})]),...many(4,i=>[cyl(R(.1+i*.17),.09,.13,.05,.12,cycle(['#5f7f78','#8a5a44','#f3efe4','#3f5472'],i),{finish:'ceramic',top:1.1,sides:18})]),lathe(.7,.03,.13,[[0,0],[.07,0],[.1,.1],[.09,.2],[.04,.26],[.05,.3],[0,.3]],'#8a5a44',{finish:'ceramic'})];};
/** 먹으로 찍은 큰 물고기 그림 — 나무 액자 */
const fishPrint=()=>{const at=([u,v])=>[R(u*1.0),R(.47+v*1.0)];return [plate(0,.47,.02,2.1,.94,.04,'#5b4433',{finish:'wood'}),plate(0,.47,.042,1.96,.8,.006,'#f6eedb',{finish:'matte'}),ext('z',smooth([[-.72,.0],[-.5,.17],[-.1,.235],[.28,.13],[.5,.045],[.74,.22],[.68,0],[.74,-.2],[.5,-.045],[.28,-.13],[-.1,-.2],[-.5,-.15]],4).map(at),.006,INK,{at:.048,finish:'matte'}),ext('z',[[-.2,.21],[-.02,.33],[.16,.3],[.2,.15]].map(at),.005,INK,{at:.0475}),ext('z',[[-.14,-.18],[-.02,-.29],[.1,-.27],[.12,-.15]].map(at),.005,INK,{at:.0475}),cyl(-.54,.51,.053,.03,.006,'#f6eedb',{rotate:[HALF,0,0],sides:16}),ext('z',[[-.42,.16],[-.38,.0],[-.42,-.14],[-.405,-.14],[-.36,.0],[-.405,.17]].map(at),.004,'#f6eedb',{at:.053}),...[-.2,.0,.2].flatMap(x=>[.06,-.05].map(v=>ext('z',arc(R(x),R(.47+v),.07,100,260,6).concat(arc(R(x),R(.47+v),.055,260,100,6)),.004,'#8d949c',{at:.053}))),box(.82,.2,.047,.09,.09,.004,'#c8392f')];};

// ── 숯불구이 ──
/** 초록 술병 */
const soju=(x,y,z)=>[lathe(x,y,z,[[0,0],[.032,0],[.034,.02],[.034,.13],[.014,.18],[.013,.225],[0,.225]],'#3f9a5a',{finish:'gloss'}),cyl(x,R(y+.23),z,.0145,.018,'#c9d0d3',{sides:12}),plate(x,R(y+.08),R(z+.0345),.045,.06,.003,'#f4f6ee')];
/** 반찬 종지 */
const banchan=(x,y,z,m,r=.062)=>[lathe(x,y,z,[[0,0],[r*.6,0],[r,.03],[r,.034],[r*.86,.034],[r*.5,.012],[0,.012]],'#f7f4ec',{finish:'ceramic'}),ball(x,R(y+.026),z,R(r*.78),.022,R(r*.78),m,{finish:'fabric',segments:[10,6]})];
/** 숯불구이 식탁 — 가운데 둥근 화로에 고기가 익고, 둘레에 반찬과 쌈 · 술병 */
const bbqTable=()=>{const y=.755,meat=(x,z,a,m,w=.17)=>box(x,R(y+.034),z,w,.016,.055,m,{finish:'gloss',cornerRadius:.007,rotate:[0,a,0]});return [surface(slab(0,.735,0,1.35,.036,.85,'#a87c52',{r:.05,finish:'wood'})),slab(0,.712,0,1.37,.02,.87,'silver',{r:.055}),box(0,.42,0,.5,.58,.5,'#aeb8bc',{finish:'steel',cornerRadius:.02}),box(0,.07,0,.62,.14,.56,'#4a5257',{finish:'paint',cornerRadius:.02}),...[-1,1].map(s=>plate(s*.52,.36,0,.05,.7,.4,'#4a5257',{finish:'paint'})),
 // 화로 — 스테인리스 테, 벌건 숯, 석쇠와 고기
 lathe(0,R(y-.004),0,[[.17,0],[.25,0],[.25,.02],[.235,.03],[.19,.03],[.17,.012]],'silver',{finish:'chrome'}),cyl(0,R(y+.002),0,.18,.01,'#e8562a',{finish:'glow'}),...many(7,i=>{const a=i*.9,q=.04+i%3*.05;return [ball(R(Math.cos(a)*q),R(y+.008),R(Math.sin(a)*q),.03,.014,.026,i%2?'#ffb35a':'#5a2a1f',{finish:i%2?'glow':'matte',segments:[8,6]})];}),...[-.12,-.06,0,.06,.12].map(u=>box(u,R(y+.022),0,.008,.006,R(2*Math.sqrt(.18*.18-u*u)),'#c9d0d3')),
 meat(-.05,-.1,.2,'#c98a6a'),meat(.07,-.045,-.1,'#e0a08c'),meat(-.07,.01,.15,'#b9775a'),meat(.06,.06,.05,'#d99a84'),meat(-.03,.115,-.2,'#c98a6a',.14),
 // 생고기 접시 · 쌈 소쿠리
 slab(-.45,R(y+.01),.22,.3,.018,.2,'#23282c',{r:.03,finish:'gloss'}),...[-.06,0,.06].map((u,i)=>box(R(-.45),R(y+.026+i*.004),R(.22+u),.24,.018,.055,i%2?'#e8a093':'#d9776f',{finish:'gloss',cornerRadius:.007})),lathe(.47,y,-.24,[[0,0],[.1,0],[.15,.06],[.155,.07],[.14,.07],[.09,.015],[0,.015]],'#c9a271',{finish:'wood'}),...many(6,i=>[ball(R(.47+Math.cos(i*1.05)*.06),R(y+.075+i%2*.02),R(-.24+Math.sin(i*1.05)*.06),.075,.03,.06,i%2?'#7fb35a':'#5f9a48',{finish:'leaf',rotate:[.3,i,0],segments:[10,6]})]),
 ...banchan(-.5,y,-.08,'#c9402f',.07),...banchan(-.34,y,-.25,'#e6d9a0'),...banchan(-.52,y,-.27,'#5f9a48'),...banchan(.38,y,.02,'#a8552f',.05),...banchan(.32,y,.27,'#c9402f',.07),...banchan(.5,y,.26,'#f3efe0',.06),...soju(.56,y,.06),...soju(.17,y,-.33),...[[.4,.13],[-.12,.33],[.06,-.34]].map(([x,z])=>cyl(x,R(y+.035),z,.026,.07,'#dfe9ec',{finish:'gloss',sides:14})),tube([[-.2,R(y+.03),.3],[.02,R(y+.03),.25]],.008,'silver'),tube([[-.2,R(y+.03),.27],[.02,R(y+.03),.245]],.008,'silver')];};
/** 불판 위로 내려오는 배기관 — 왼쪽 벽에서 나온 굵은 관에서 두 자리로 내려온다. dx 는 두 자리의 간격 */
const bbqExhaust=()=>{const y=1.08,L=5.75,drop=x=>[cyl(x,.72,0,.062,.72,'#c3cbce',{finish:'steel'}),cyl(x,.36,0,.05,.36,'#dfe4e6',{finish:'chrome'}),lathe(x,0,0,[[.0,.03],[.17,0],[.18,.01],[.12,.09],[.055,.18],[0,.18]],'#dfe4e6',{finish:'chrome'}),cyl(x,.98,0,.085,.06,'#8d989d',{finish:'steel'}),tube([[R(x+.075),.42,0],[R(x+.13),.36,.03]],.01,'#23282c')];
 return [cyl(0,y,0,.115,L,'#c3cbce',{rotate:[0,0,HALF],finish:'steel'}),...many(12,i=>[{shape:'torus',position:[R(-L/2+.3+i*.47),y,0],size:[.121,.121,.02],material:'#a3adb1',rotate:[0,HALF,0]}]),cyl(R(-L/2+.03),y,0,.15,.06,'#8d989d',{rotate:[0,0,HALF],finish:'steel'}),...drop(-1.4),...drop(1.75)];};
/** 동그란 통 의자 — 뚜껑 겸 방석. 앉는 높이 0.46 */
const bbqStool=()=>[cyl(0,.2,0,.165,.4,'#c3cbce',{finish:'steel'}),cyl(0,.02,0,.175,.04,'#3a4043',{finish:'rubber'}),{shape:'torus',position:[0,.3,0],size:[.171,.171,.02],material:'#9aa5aa',rotate:[HALF,0,0]},surface(disc(0,.43,0,.185,.07,'#c8492f',{edge:.03,finish:'leather'}))];
/** 고기 부위 그림 — 돼지 옆모습을 부위마다 다른 색으로 나눴다 */
const meatChart=()=>{const Y=.52,P=pts=>pts.map(([u,v])=>[R(u),R(Y+v)]),body=[[-.6,.02],[-.52,.2],[-.3,.27],[.1,.28],[.42,.25],[.56,.12],[.6,-.02],[.52,-.14],[.46,-.18],[.44,-.36],[.32,-.36],[.3,-.2],[-.18,-.22],[-.2,-.36],[-.32,-.36],[-.36,-.18],[-.52,-.14]];
 return [plate(0,Y,.02,1.7,1.04,.035,'#5b4433',{finish:'wood'}),plate(0,Y,.039,1.58,.92,.006,'#f6ecd6',{finish:'matte'}),ext('z',P(smooth(body,3)),.006,'#e58f86',{at:.045,finish:'satin'}),ext('z',P([[-.5,.17],[-.56,.32],[-.4,.25]]),.006,'#c96a62',{at:.049}),ext('z',P(smooth([[-.62,.04],[-.7,.03],[-.71,-.07],[-.6,-.08]],3)),.008,'#c96a62',{at:.047}),cyl(-.5,Y+.08,.052,.016,.004,'#23282c',{rotate:[HALF,0,0],sides:10}),tube([[.59,Y+.06,.05],[.66,Y+.13,.05],[.7,Y+.06,.05]],.01,'#c96a62',{bend:.04}),
  ext('z',P([[-.12,-.21],[-.12,-.02],[.26,-.02],[.27,-.2]]),.005,'#c9402f',{at:.05}),ext('z',P([[-.12,.02],[-.12,.265],[.24,.27],[.26,.02]]),.005,'#f3b9a8',{at:.05}),ext('z',P([[.3,.26],[.42,.24],[.55,.11],[.58,-.02],[.51,-.13],[.3,-.16]]),.005,'#d9776f',{at:.05}),ext('z',P([[-.35,-.17],[-.34,.25],[-.16,.265],[-.16,-.2]]),.005,'#efc25a',{at:.05}),...[[-.68,.36],[-.3,.38],[.06,.38],[.45,.37]].map(([x,v],i)=>plate(R(x+.1),R(Y+v),.045,.2,.035,.004,cycle(['#c96a62','#efc25a','#c9402f','#d9776f'],i)))];};

// ── 비어홀 ──
const COPPER='#c4703c';
/** 큰 맥주잔 — 손잡이와 거품 */
const mug=(x,y,z,k=1,turn=0,m='#e8a92f')=>{const c=Math.cos(turn),s=Math.sin(turn);return [cyl(x,R(y+.08*k),z,R(.05*k),R(.15*k),m,{finish:'gloss',sides:14}),ball(x,R(y+.165*k),z,R(.056*k),R(.03*k),R(.056*k),'#fffaf0',{finish:'fabric',segments:[12,8]}),cyl(x,R(y+.008*k),z,R(.054*k),R(.016*k),'#dfe9ec',{finish:'gloss',sides:14}),tube([[R(x+c*.05*k),R(y+.13*k),R(z-s*.05*k)],[R(x+c*.095*k),R(y+.125*k),R(z-s*.095*k)],[R(x+c*.095*k),R(y+.05*k),R(z-s*.095*k)],[R(x+c*.05*k),R(y+.04*k),R(z-s*.05*k)]],R(.009*k),'#dfe9ec',{bend:.02,finish:'gloss'})];};
/** 구리 양조 탱크 둘 — 원뿔 바닥과 둥근 지붕, 맨홀과 압력계, 이어진 관 */
const beerTanks=()=>[-.56,.56].flatMap(x=>[...[0,1,2,3].map(i=>{const a=PI/4+i*HALF;return tube([[R(x+Math.cos(a)*.3),.62,R(Math.sin(a)*.3)],[R(x+Math.cos(a)*.34),0,R(Math.sin(a)*.34)]],.022,'silver');}),lathe(x,.28,0,[[0,0],[.05,0],[.09,.05],[.44,.36],[.46,.42],[.46,1.36],[.44,1.42],[.3,1.62],[.1,1.7],[0,1.71]],COPPER,{finish:'steel'}),...[.72,1.16,1.62].map(y=>({shape:'torus',position:[x,y,0],size:[.468,.468,.03],material:'#a8622f',rotate:[HALF,0,0]})),cyl(x,1.18,.45,.15,.05,'#dfa06a',{rotate:[HALF,0,0],finish:'chrome'}),cyl(x,1.18,.48,.03,.05,'silver',{rotate:[HALF,0,0],finish:'chrome',sides:12}),cyl(R(x+.26),1.54,.36,.055,.03,'#f7f5ee',{rotate:[HALF,0,0],finish:'gloss',sides:18}),box(R(x+.265),1.545,.377,.05,.008,.004,'#c9402f',{rotate:[0,0,.7]}),cyl(x,2.06,0,.05,.16,'#a8622f',{finish:'chrome',sides:16})]).concat([tube([[-.56,2.12,0],[-.56,2.24,0],[.56,2.24,0],[.56,2.12,0]],.03,'silver',{bend:.08}),tube([[-.56,.3,0],[-.56,.14,.1],[-.1,.12,.2],[.56,.14,.1],[.56,.3,0]],.025,'silver',{bend:.08})]);
/** 맥주 바 — 여덟 개의 탭이 달린 관, 거품 오른 잔. 직원은 −Z 쪽에 선다. 윗면 1.08 */
const beerBar=()=>{const W=2.9;return [plate(0,.52,.0,W-.1,1.0,.56,'#6b4a35',{finish:'wood'}),plate(0,.06,.02,W-.16,.12,.58,'#2b2623',{finish:'matte'}),...many(9,i=>[plate(R(-1.24+i*.31),.56,.29,.26,.78,.02,'#8a6246',{finish:'wood'})]),tube([[-1.4,.2,.42],[1.4,.2,.42]],.02,'#c9a35a',{finish:'chrome'}),...[-1.2,0,1.2].map(x=>tube([[x,.2,.28],[x,.2,.42]],.014,'#c9a35a',{finish:'chrome'})),surface(slab(0,1.06,.03,W,.045,.76,'#a8774d',{r:.03,finish:'wood'})),
 // 탭 — 두 다리 위의 가로 관
 flat(-.25,1.09,-.08,1.7,.02,.26,'#8d989d',{finish:'steel'}),...[-1.0,.5].map(x=>cyl(x,1.3,-.1,.04,.42,'#c9a35a',{finish:'chrome'})),cyl(-.25,1.5,-.1,.055,1.72,'#c9a35a',{rotate:[0,0,HALF],finish:'chrome'}),...many(8,i=>{const x=R(-.95+i*.2);return [cyl(x,1.45,-.02,.014,.1,'silver',{rotate:[HALF,0,0],sides:10}),cyl(x,1.4,.03,.012,.08,'silver',{sides:10}),cyl(x,1.62,-.04,.02,.18,cycle(['#c9402f','#2f5f8f','#e8b23a','#3f7a4f','#23282c','#f2ece0','#8e4a7f','#d9803f'],i),{top:1.4,sides:12,finish:'gloss'})];}),
 ...mug(-.55,1.1,-.03,1.15,.4),...mug(.02,1.1,-.02,1.15,.6),...mug(.85,1.083,.12,1.3,.4),...mug(1.05,1.083,.2,1.3,.2),...mug(1.02,1.083,.0,1.3,.9),...many(4,i=>[cyl(R(-1.3+i%2*.11),1.155,R(.22-(i>>1)*.12),.042,.14,'#dfe9ec',{finish:'gloss',sides:14})])];};
/** 긴 나무 식탁 — 큰 맥주잔과 프레첼, 소시지와 감자튀김 */
const beerTable=()=>{const y=.77;return [surface(slab(0,.745,0,2.2,.05,.82,'#b08355',{r:.03,finish:'wood'})),...[-.27,0,.27].map(z=>flat(0,.7708,z,2.18,.002,.006,'#7a5638')),...[-.8,.8].flatMap(x=>[...[-1,1].map(s=>tube([[x,.71,s*.06],[x,.0155,s*.32]],.032,'#7a5638',{finish:'wood'})),tube([[x,.34,-.18],[x,.34,.18]],.022,'#7a5638',{finish:'wood'})]),plate(0,.36,0,1.6,.07,.04,'#7a5638',{finish:'wood'}),
 ...mug(-.78,y,.2,1.45,.4),...mug(-.32,y,.24,1.45,1.0),...mug(.34,y,-.24,1.45,2.6),...mug(.76,y,.18,1.45,.2),...mug(-.62,y,-.22,1.45,2.4),
 // 프레첼 · 소시지 판
 slab(.0,R(y+.01),.0,.52,.02,.3,'#8a6246',{r:.03,finish:'wood'}),...[-.15,-.05,.05].map((z,i)=>tube([[-.2,R(y+.045),R(z*.8)],[-.02,R(y+.052),R(z*.8+.015)],[.14,R(y+.045),R(z*.8)]],.024,cycle(['#a8522f','#b9623a','#94452a'],i),{bend:.1,finish:'gloss'})),ball(.2,R(y+.04),-.02,.05,.022,.05,'#e8c24a',{finish:'gloss'}),tube([[.52,R(y+.03),.08],[.62,R(y+.03),.16],[.72,R(y+.03),.02],[.62,R(y+.035),-.08],[.5,R(y+.03),-.02],[.6,R(y+.05),.1],[.7,R(y+.03),.1]],.022,'#a8662f',{bend:.05,finish:'gloss'}),lathe(-.02,y,.29,[[0,0],[.06,0],[.09,.06],[.08,.06],[.05,.01],[0,.01]],'#f3efe4',{finish:'ceramic'}),...many(6,i=>[box(R(-.05+i*.014),R(y+.08),R(.29+(i%3-1)*.02),.016,.09,.016,'#efbd45',{rotate:[(i%3-1)*.4,0,(i-2.5)*.12]})])];};
/** 벽에 거는 맥주잔 간판 — 거품이 흘러넘치는 잔 */
const beerSign=()=>[cyl(0,.55,.02,.55,.04,'#3a2f28',{rotate:[HALF,0,0],finish:'satin',sides:40}),{shape:'torus',position:[0,.55,.04],size:[.535,.535,.06],material:'#c9a35a'},ext('z',[[-.24,.24],[.2,.24],[.22,.72],[-.26,.72]],.05,'#f0b02f',{at:.075,finish:'glow'}),...[-.13,0,.11].map(x=>plate(x,.46,.103,.035,.36,.006,'#ffd76a',{finish:'glow'})),...[[-.22,.76,.09],[-.08,.81,.11],[.08,.79,.1],[.19,.75,.08],[-.27,.66,.05]].map(([x,y,r])=>ball(x,y,.09,r,R(r*.85),.04,'#fffaf0',{finish:'glow'})),tube([[.21,.64,.08],[.38,.62,.08],[.38,.36,.08],[.2,.34,.08]],.028,'#fffaf0',{bend:.08,finish:'glow'})];

// ── 네일숍 ──
const POLISH=['#c9303f','#e2576b','#ee8fa5','#f6c3cd','#f2a07a','#e8703f','#f0c25a','#8fc49a','#4f9f94','#6fa8d6','#3f6fae','#8e7cc3','#5a3f7a','#a8627f','#3a3035','#f4efe8'];
/** 매니큐어 테이블 — 앞(+Z)이 손님, 뒤가 관리사. 손 받침 수건, 보랏빛 램프, 매니큐어 줄 */
const nailTable=()=>[surface(slab(0,.745,0,1.25,.03,.52,'#fdf8f5',{r:.05,finish:'gloss'})),slab(0,.722,0,1.22,.014,.49,'#d9a9a0',{r:.045,finish:'satin'}),...[-1,1].flatMap(s=>[plate(s*.47,.38,-.02,.26,.66,.42,'#f0d3cd',{finish:'satin'}),plate(s*.47,.03,-.02,.22,.06,.38,'#a8857c'),...[.17,.38,.59].map(y=>plate(s*.47,y,-.236,.235,.19,.012,'#f9e6e1',{finish:'satin'}))]),
 soft(-.02,.785,.06,.34,.05,.22,'#fbf3ee',{radius:.024,crown:.008,finish:'fabric'}),soft(-.02,.83,.0,.24,.06,.1,'#e8a9b2',{radius:.028,finish:'leather'}),
 // 램프 — 벌어진 틈으로 보랏빛
 box(.38,.82,.0,.26,.12,.24,'#fdfaf8',{finish:'gloss',cornerRadius:.05}),box(.38,.795,.1,.2,.055,.06,'#8a5cf0',{finish:'glow',cornerRadius:.015}),flat(.38,.763,.03,.24,.008,.24,'#e6e2ea'),
 // 매니큐어 두 줄과 받침
 box(-.42,.775,-.09,.32,.03,.16,'#fdfaf8',{finish:'gloss',cornerRadius:.008}),...many(10,i=>{const x=R(-.54+(i%5)*.06),z=R(-.125+(i>4?.07:0));return [cyl(x,.82,z,.021,.055,cycle(POLISH,i),{finish:'gloss',sides:10}),cyl(x,.87,z,.011,.05,'#2f2b2d',{sides:8})];}),
 // 스탠드 조명
 cyl(-.56,.765,.14,.05,.014,'#d9a9a0',{sides:16}),tube([[-.56,.77,.14],[-.56,1.16,.1],[-.2,1.24,.04]],.01,'#d9a9a0',{bend:.08,finish:'chrome'}),box(-.12,1.235,.03,.34,.03,.06,'#fff7ec',{finish:'glow',cornerRadius:.012})];
/** 매니큐어 벽 — 단마다 색이 이어지는 병 */
const polishWall=()=>{const W=1.9,out=[plate(0,1.05,.01,W,2.1,.02,'#fbf1ee',{finish:'satin'}),...[-1,1].map(s=>side(s*(W/2-.012),1.05,.1,.024,2.1,.2,'#f0d3cd',{finish:'satin'})),plate(0,.2,.12,W-.05,.4,.22,'#f0d3cd',{finish:'satin'}),...[-.46,0,.46].map(x=>plate(x,.2,.236,.44,.34,.012,'#f9e6e1',{finish:'satin'})),plate(0,2.04,.11,W,.12,.2,'#d9a9a0',{finish:'satin'})];
 for(let r=0;r<6;r++){const y=R(.46+r*.26);out.push(flat(0,y,.12,W-.05,.014,.17,'#ffffff',{finish:'gloss'}),plate(0,R(y+.21),.02,W-.06,.012,.01,'#fff3e6',{finish:'glow'}));
  for(let g=0;g<4;g++){const xs=many(4,i=>[R(-.83+(g*4+i)*.1105)]);const c=cycle(POLISH,g*2+r*5+(r%2));out.push(line(xs,R(y+.007),.13,[[-.03,0],[-.03,.09],[.03,.09],[.03,0]],.05,c,{finish:'gloss'}),line(xs,R(y+.095),.13,[[-.013,0],[-.013,.07],[.013,.07],[.013,0]],.024,r%2?'#2f2b2d':'#c9a566',{finish:'satin'}));}}
 return out;};
/** 손톱을 칠한 큰 손 모양 벽 간판 */
const handSign=()=>{const skinC='#f3c9b4',finger=(x,y,w,h,a,m)=>{const c=Math.cos(a),s=Math.sin(a),at=(u,v)=>[R(x-s*v+c*u),R(y+c*v+s*u)];return [ext('z',[...arc(0,h-w/2,w/2,0,180,8).map(([u,v])=>at(u,v)),at(-w/2,-.1),at(w/2,-.1)],.05,skinC,{at:.05,bevel:.008,finish:'satin'}),ext('z',[...arc(0,h-w*.42,w*.36,0,180,8).map(([u,v])=>at(u,v)),at(-w*.36,h-w*1.1),...arc(0,h-w*1.1,w*.36,180,360,6).map(([u,v])=>at(u,v)),at(w*.36,h-w*1.1)],.02,m,{at:.083,finish:'gloss'})];};
 return [ext('z',oval(.62,.62,0,.66,40),.03,'#d9707f',{at:.012,finish:'satin'}),ext('z',smooth([[-.22,.08],[-.24,.36],[-.27,.56],[-.1,.66],[.12,.64],[.26,.52],[.24,.32],[.2,.08]],3),.05,skinC,{at:.05,bevel:.008,finish:'satin'}),...finger(-.2,.58,.115,.36,.2,'#c9303f'),...finger(-.065,.62,.12,.45,.06,'#f0c25a'),...finger(.075,.61,.12,.43,-.07,'#4f9f94'),...finger(.2,.54,.105,.34,-.22,'#8e7cc3'),...finger(-.27,.34,.12,.3,.85,'#e2576b'),plate(0,.1,.082,.46,.05,.012,'#fbf3ee',{finish:'satin'})];};
/** 발 관리 의자 — 등받이가 높은 안락의자 앞에 거품 이는 족욕 통. 앉는 높이 0.52 */
const pedicure=()=>[box(0,.16,-.22,.74,.3,.72,'#e9d6cf',{finish:'satin',cornerRadius:.03}),surface(soft(0,.44,-.18,.54,.16,.62,'#d98a94',{radius:.05,crown:.012,finish:'leather'})),soft(0,.88,-.52,.6,.82,.18,'#d98a94',{radius:.07,finish:'leather',rotate:[-.16,0,0],quilt:{face:'front',a:3,b:3,depth:.012}}),soft(0,1.24,-.56,.36,.16,.12,'#f3dcd6',{radius:.05,finish:'leather',rotate:[-.16,0,0]}),...[-1,1].map(s=>soft(s*.36,.56,-.2,.14,.2,.66,'#c97784',{radius:.05,finish:'leather'})),
 // 족욕 통
 pierced('y',roundRect(.64,.66,.13,0,.53,5),[roundRect(.54,.56,.1,0,.53,5)],.34,'#fdfaf8',{at:.17,finish:'gloss'}),ext('y',roundRect(.62,.64,.12,0,.53,5),.03,'#fdfaf8',{at:.015}),ext('y',roundRect(.55,.57,.1,0,.53,5),.01,'#9fd3e0',{at:.24,finish:'gloss'}),...[[-.17,.72],[.18,.36],[.0,.76],[.19,.7],[-.2,.4]].map(([x,z])=>ball(x,.25,z,.055,.03,.055,'#ffffff',{finish:'satin',segments:[8,6]})),tube([[.25,.34,.3],[.25,.46,.3],[.15,.44,.36]],.014,'silver',{bend:.04,finish:'chrome'})];

// ── 무인 아이스크림 ──
const ICE=['#ee6f8a','#7fc8d9','#f2b84b','#8a5a44','#8fc97a','#f6f0e2','#d9473a','#8e7cc3'];
/** 아이스크림 냉동 진열장 — 위에서 들여다보는 통에 막대 · 콘 · 컵이 칸칸이 담겼다 */
const iceChest=()=>{const W=1.7,D=.82,y=.74,out=[pierced('y',roundRect(W,D,.07,0,0,5),[roundRect(W-.14,D-.14,.04,0,0,4)],.8,'#fbfcfb',{at:.46,finish:'gloss'}),flat(0,.05,0,W-.12,.1,D-.12,'#4a5358'),flat(0,.6,0,W-.15,.06,D-.15,'#cfdde2'),pierced('y',roundRect(W+.02,D+.02,.08,0,0,5),[roundRect(W-.12,D-.12,.04,0,0,4)],.045,'#c3cbce',{at:.875,finish:'steel'}),
  // 앞면의 색 물결과 가격표
  ext('z',[[-W/2+.05,.12],[W/2-.05,.12],[W/2-.05,.42],[W*.3,.5],[W*.1,.4],[-W*.12,.5],[-W*.32,.4],[-W/2+.05,.48]].map(q=>q.map(R)),.012,'#f3a5b8',{at:D/2+.004,finish:'gloss'}),ext('z',[[-W/2+.05,.12],[W/2-.05,.12],[W/2-.05,.28],[W*.32,.34],[W*.1,.24],[-W*.12,.34],[-W*.32,.24],[-W/2+.05,.32]].map(q=>q.map(R)),.012,'#7fc8d9',{at:D/2+.011,finish:'gloss'}),...many(6,i=>[plate(R(-.64+i*.256),.72,D/2+.006,.15,.1,.012,i%2?'#ffffff':'#fff3b8',{finish:'card'})]),
  ...[-.42,.0,.42].map(x=>plate(x,.72,0,.012,.24,D-.16,'#aeb8bc'))];
 // 네 칸 — 막대 봉지 두 칸, 콘 한 칸, 컵 한 칸
 for(const [c,x0]of [-.62,-.21,.21,.62].entries()){
  if(c===1)for(let i=0;i<8;i++){const x=R(x0-.12+(i%4)*.08),z=R(-.17+(i>3?.32:0)+(i%2)*.03),m=cycle(ICE,i*3);out.push(cyl(x,R(y-.02),z,.016,.17,'#d9a760',{top:2.4,sides:10,finish:'satin'}),ball(x,R(y+.085),z,.05,.045,.05,m,{finish:'satin',segments:[10,7]}));}
  else if(c===2)for(let i=0;i<9;i++){const x=R(x0-.11+(i%3)*.11),z=R(-.21+Math.floor(i/3)*.2),m=cycle(ICE,i*2+1);out.push(cyl(x,R(y-.02),z,.044,.1,m,{top:1.15,sides:14,finish:'gloss'}),cyl(x,R(y+.036),z,.052,.014,'#ffffff',{sides:14,finish:'gloss'}));}
  else for(let i=0;i<10;i++){const x=R(x0+(i%2?.09:-.09)),z=R(-.27+Math.floor(i/2)*.135),m=cycle(ICE,i*3+c);out.push(flat(x,R(y-.03+(i%3)*.02),z,.17,.05,.115,m,{finish:'gloss',bevel:.01}),flat(x,R(y-.003+(i%3)*.02),z,.1,.004,.05,'#ffffff',{finish:'gloss'}));}}
 // 한쪽으로 밀어 둔 유리 덮개
 for(const z of [-.36,.36])out.push(tube([[-.8,.905,z],[.8,.905,z]],.01,'silver'));out.push(flat(-.42,.915,0,.72,.01,.7,'#dff0f5',{finish:'glass'}),plate(-.07,.925,0,.03,.03,.7,'#5aa9c4',{finish:'satin'}));return out;};
/** 벽에 거는 큰 아이스크림 콘 — 세 덩이와 체리 */
const coneSign=()=>[ext('z',[[-.34,.82],[.34,.82],[.03,.0],[-.03,.0]],.12,'#e0a860',{at:.08,bevel:.02,finish:'satin'}),...[-.2,-.07,.06,.19].flatMap((u,i)=>[tube([[R(u),.8,.146],[R(u*.2+.05),R(.12+i*.03),.146]],.008,'#b87d3c'),tube([[R(-u),.8,.146],[R(-u*.2-.05),R(.12+i*.03),.146]],.008,'#b87d3c')]),box(0,.83,.09,.74,.09,.16,'#cf9450',{finish:'satin',cornerRadius:.03}),
 ball(-.17,1.03,.1,.25,.23,.12,'#f3a5b8',{finish:'satin'}),ball(.18,1.04,.1,.25,.23,.12,'#bfe3c4',{finish:'satin'}),ball(0,1.3,.1,.26,.24,.12,'#fbf3e0',{finish:'satin'}),ball(.02,1.56,.1,.07,.07,.06,'#c9303f',{finish:'gloss'}),tube([[.02,1.61,.1],[.08,1.7,.1]],.008,'#5f7a3a'),...[[-.26,1.08,'#fffaf0'],[-.1,1.12,'#c9303f'],[.12,1.1,'#8a5a44'],[.28,1.0,'#8a5a44'],[-.08,1.38,'#7fc8d9'],[.1,1.33,'#f2b84b'],[.02,1.46,'#ee6f8a']].map(([x,y,m])=>box(x,y,.215,.05,.02,.02,m,{rotate:[0,0,x*4]}))];
/** 벽의 색 물방울 무늬 */
const dotWall=()=>[[-1.1,.3,.16,0],[-.62,.72,.22,1],[-.05,.28,.14,2],[.42,.74,.18,4],[.95,.36,.24,0],[-1.2,.95,.1,2],[1.3,.88,.12,1],[-.3,1.02,.09,4]].map(([x,y,r,i])=>cyl(x,y,.008,r,.012,cycle(ICE,i),{rotate:[HALF,0,0],finish:'satin',sides:28}));

// ── 셀프 사진관 ──
/** 촬영 배경 커튼 — 주름진 분홍 천과 위 조명 띠 */
const pleats=(x0,x1,z,amp,pitch,y0,y1,m,o={})=>{const n=Math.max(6,Math.round((x1-x0)/pitch*8)),near=[],far=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,w=Math.sin((x-x0)/pitch*PI*2)*amp;near.push([R(x),R(z+w+.008)]);far.push([R(x),R(z+w-.008)]);}return ext('y',[...near,...far.reverse()],R(y1-y0),m,{at:R((y0+y1)/2),crease:55,...o});};
const selfieBack=()=>[plate(0,1.12,-.05,2.3,2.24,.05,'#f7f2f4',{finish:'satin'}),pleats(-1.08,1.08,.02,.022,.16,.03,2.02,'#ee9fb6',{finish:'fabric'}),tube([[-1.12,2.05,.03],[1.12,2.05,.03]],.016,'silver'),plate(0,2.17,.0,2.3,.14,.12,'#8a5cc9',{finish:'satin'}),plate(0,2.17,.063,2.1,.05,.006,'#fff3e6',{finish:'glow'})];
/** 촬영 부스 옆벽 — 안쪽은 분홍, 걷어 묶은 커튼 */
const selfieSide=()=>[plate(0,1.12,0,1.5,2.24,.07,'#8a5cc9',{finish:'satin'}),plate(0,1.12,.037,1.42,2.16,.006,'#f6d3dd',{finish:'satin'})];
/** 촬영기 — 화면 위에 렌즈, 양옆에 조명판. 앞(+Z)이 찍히는 쪽 */
const selfieCam=()=>[flat(0,.02,0,.62,.04,.44,DARK,{finish:'paint'}),box(0,.6,0,.44,1.14,.26,'#fbfafc',{finish:'gloss',cornerRadius:.05}),plate(0,.72,-.134,.34,.7,.01,'#8a5cc9',{finish:'gloss'}),...[.92,.76,.6,.44].map((y,i)=>plate(0,y,-.141,.2,.13,.006,cycle(['#f6d3dd','#bfe0ee','#f9e3a8','#cfe6c4'],i),{finish:'gloss'})),box(0,1.22,.06,.52,.36,.06,'#23282c',{finish:'gloss',cornerRadius:.02,rotate:[-.12,0,0]}),plate(0,1.225,.094,.46,.29,.006,'#f6b9cb',{finish:'glow',rotate:[-.12,0,0]}),cyl(0,1.47,.06,.065,.1,'#23282c',{rotate:[HALF,0,0],finish:'gloss'}),cyl(0,1.47,.115,.042,.012,'#7fb7d9',{rotate:[HALF,0,0],finish:'gloss'}),...[-1,1].flatMap(s=>[tube([[s*.2,1.1,0],[s*.44,1.2,.02],[s*.46,1.4,.04]],.014,'silver',{bend:.06}),box(s*.46,1.5,.05,.24,.34,.05,'#fbfafc',{finish:'satin',cornerRadius:.02,rotate:[0,-s*.35,0]}),box(s*.455,1.5,.078,.2,.3,.01,'#fff6e2',{finish:'glow',cornerRadius:.004,rotate:[0,-s*.35,0]})])];
/** 네 컷 사진 한 줄 — 칸마다 바탕색과 두 사람 */
const strip=(x,y,z,k,seed)=>[plate(x,y,z,R(.17*k),R(.6*k),.008,cycle(['#ffffff','#23282c','#f6b9cb','#ffffff','#bfe0ee'],seed),{finish:'gloss'}),...many(4,i=>{const cy=R(y+(.22-i*.135)*k),duo=[[-.058,-.055],[-.054,-.02],[-.044,-.008],[-.05,.012],[-.03,.032],[-.01,.012],[-.016,-.008],[0,-.018],[.016,-.006],[.01,.014],[.03,.036],[.05,.014],[.044,-.006],[.054,-.018],[.058,-.055]];return [plate(x,cy,R(z+.006),R(.14*k),R(.118*k),.004,cycle(['#f2c55c','#8fc9d9','#ee8fa5','#a9d08e','#b9a3dc'],i+seed*2),{finish:'satin'}),ext('z',duo.map(([u,v])=>[R(x+u*k),R(cy+v*k)]),.004,cycle(['#8a3f3a','#2f4a6e','#5a4436','#3a3230'],i+seed),{at:R(z+.0105)})];})];
/** 붙여 둔 네 컷 사진 벽 */
const stripWall=()=>[plate(0,.62,.012,1.9,1.24,.024,'#fdf6f8',{finish:'satin'}),plate(0,1.2,.03,1.9,.06,.03,'#8a5cc9',{finish:'satin'}),...[[-.78,.6,1.35,0],[-.5,.66,1.35,1],[-.22,.58,1.35,2],[.06,.64,1.35,3],[.34,.6,1.35,4],[.62,.66,1.35,5],[.84,.56,1.2,1]].flatMap(([x,y,k,s])=>strip(x,y,.03,k,s)),...[[-.36,1.08,'#ee6f8a'],[.48,1.1,'#ee6f8a'],[-.9,1.05,'#f2c55c']].map(([x,y,m])=>ext('z',[...arc(x-.028,y,.03,20,180,6),[x,y-.075],...arc(x+.028,y,.03,0,160,6)].map(q=>q.map(R)),.008,m,{at:.034,finish:'gloss'}))];
/** 머리띠와 안경을 고르는 소품 선반 */
const propRack=()=>{const band=(x,y,m,ear)=>[tube([[x-.075,y-.1,.09],[x-.07,y+.0,.09],[x,y+.05,.09],[x+.07,y+.0,.09],[x+.075,y-.1,.09]],.01,m,{bend:.05,finish:'fabric'}),...[-1,1].map(s=>ear==='long'?ball(R(x+s*.04),R(y+.13),.09,.026,.095,.018,m,{finish:'fabric',segments:[10,8],rotate:[0,0,-s*.14]}):ball(R(x+s*.055),R(y+.07),.09,.042,.042,.022,m,{finish:'fabric',segments:[10,8]}))],shades=(x,y,m)=>[...[-1,1].map(s=>cyl(R(x+s*.052),y,.09,.045,.014,m,{rotate:[HALF,0,0],finish:'gloss',sides:18})),plate(x,R(y+.012),.09,.05,.012,.012,m)];
 return [plate(0,.86,.01,1.3,1.72,.02,'#f7f2f4',{finish:'satin'}),...[-1,1].map(s=>side(s*.65,.86,.17,.03,1.72,.36,'wood',{finish:'wood'})),...[.02,.4].map(y=>flat(0,R(y+.02),.18,1.28,.03,.36,'wood',{finish:'wood'})),...[1.55,1.18,.86].map(y=>tube([[-.62,R(y-.02),.05],[.62,R(y-.02),.05]],.008,'silver')),
  ...band(-.44,1.45,'#fbf3ee','long'),...band(-.15,1.45,'#8a5a44'),...band(.15,1.45,'#f3a5b8','long'),...band(.44,1.45,'#3a3230'),...shades(-.44,1.1,'#c9303f'),...shades(-.15,1.1,'#23282c'),...shades(.15,1.1,'#f2b84b'),...shades(.44,1.1,'#3f6fae'),
  // 모자 · 꽃 화환 · 가발 · 곰 인형
  lathe(-.42,.66,.2,[[0,.16],[.09,.16],[.1,.02],[.18,.01],[.18,0],[0,0]].reverse(),'#23282c',{finish:'fabric'}),{shape:'torus',position:[-.05,.72,.12],size:[.13,.13,.1],material:'#e88f9c'},...many(6,i=>[ball(R(-.05+Math.cos(i*1.05)*.105),R(.72+Math.sin(i*1.05)*.105),.15,.032,.032,.02,cycle(['#f2c55c','#ee6f8a','#fbf3e0'],i),{segments:[8,6]})]),ball(.4,.58,.18,.13,.13,.12,'#e8703f',{finish:'fabric'}),ball(.4,.52,.24,.09,.1,.09,'#f7e6c4',{finish:'satin'}),
  ball(-.4,.16,.2,.12,.12,.1,'#c89a63',{finish:'fabric'}),ball(-.4,.32,.21,.095,.085,.08,'#c89a63',{finish:'fabric'}),...[-1,1].map(s=>ball(-.4+s*.07,.4,.2,.035,.035,.02,'#c89a63',{finish:'fabric',segments:[8,6]})),box(.02,.16,.19,.34,.22,.24,'#f2b84b',{finish:'satin',cornerRadius:.02}),box(.42,.13,.19,.28,.16,.24,'#7fc8d9',{finish:'satin',cornerRadius:.02})];};
/** 커튼을 친 사진 부스 — 왼쪽은 견본 사진과 인화구, 오른쪽은 무릎까지 내린 커튼 안의 의자 */
const photoCabin=()=>{const W=1.95,D=.95;return [flat(0,.03,0,W,.06,D,'#3a3f4a',{finish:'paint'}),box(-.52,1.06,0,.9,2.0,D,'#e85f7f',{finish:'gloss',cornerRadius:.05}),plate(.45,1.08,-.43,1.04,2.0,.06,'#e85f7f',{finish:'gloss'}),side(W/2-.03,1.08,0,.06,2.0,D-.02,'#e85f7f',{finish:'gloss'}),box(0,2.12,0,W+.02,.2,D+.02,'#8a5cc9',{finish:'gloss',cornerRadius:.04}),plate(0,2.12,D/2+.014,W-.2,.11,.01,'#fff3e6',{finish:'glow'}),
  tube([[-.05,1.95,D/2-.05],[W/2-.05,1.95,D/2-.05]],.014,'silver'),pleats(.02,W/2-.1,D/2-.06,.03,.13,.62,1.95,'#5a3f9a',{finish:'fabric'}),cyl(.45,.27,-.02,.15,.42,'silver',{finish:'chrome'}),disc(.45,.5,-.02,.18,.06,'#23282c',{edge:.02,finish:'leather'}),
  ...strip(-.75,1.42,D/2+.006,1.35,0),...strip(-.5,1.42,D/2+.006,1.35,2),...strip(-.25,1.42,D/2+.006,1.35,4),plate(-.52,.82,D/2+.006,.5,.16,.014,'#23282c',{finish:'gloss'}),plate(-.52,.82,D/2+.016,.36,.05,.006,'#fff3e6',{finish:'glow'}),plate(-.52,.55,D/2+.02,.22,.2,.05,'#fbf3ee',{finish:'satin'}),
  cyl(-.52,1.93,D/2+.012,.1,.03,'#fbf3ee',{rotate:[HALF,0,0],finish:'gloss'}),cyl(-.52,1.93,D/2+.03,.06,.02,'#26313a',{rotate:[HALF,0,0],finish:'gloss'})];};

// ── 공유창고 ──
const ROLL='#e8833a';
/** 말아 올리는 문 — 가로 골. 가운데 x, 폭 w, 높이 h, 앞면 z */
const rollDoor=(x,w,h,z,m=ROLL)=>[plate(x,R(h/2+.03),z,w,h,.03,m,{finish:'paint'}),...many(9,i=>[plate(x,R(.14+i*(h-.1)/9),R(z+.0165),R(w-.02),.016,.006,'#c9692a',{finish:'paint'})]),box(R(x+w/2-.13),1.0,R(z+.03),.1,.05,.05,'silver',{finish:'chrome',cornerRadius:.01})];
/** 창고 세 칸 — open 이면 가운데 문이 올라가 짐이 보인다 */
const storageRow=open=>{const W=3.3,D=.95,H=2.3,cells=open?[[-1.0675,.965,0],[.5325,2.035,1]]:[[-1.0675,.965,0],[0,.965,0],[1.0675,.965,0]],out=[plate(0,H/2,-D/2+.02,W,H,.04,'#e9ecec',{finish:'paint'}),flat(0,H-.03,0,W,.06,D,'#dfe4e4',{finish:'paint'}),...(open?[-1.6,-.535,1.6]:[-1.6,-.535,.535,1.6]).map(x=>plate(x,H/2,0,.1,H,D,'#dfe4e4',{finish:'paint'})),plate(0,2.13,D/2-.03,W,.3,.08,'#4a565d',{finish:'paint'})];
 for(const [x,w,up]of cells){const e=R(x+w/2+.05);out.push(plate(x,2.13,D/2+.014,.3,.17,.012,'#fbf6ea',{finish:'satin'}),plate(R(x-.09),2.13,D/2+.021,.06,.1,.004,ROLL),plate(R(x+.05),2.13,D/2+.021,.13,.05,.004,'#4a565d'),box(e,1.15,D/2+.012,.09,.17,.03,'#23282c',{finish:'satin',cornerRadius:.01}),plate(e,1.19,D/2+.029,.05,.04,.004,up?'#5fd08a':'#e2574c',{finish:'glow'}));if(!up)out.push(...rollDoor(x,w,1.95,D/2-.06));}
 if(open){const carton=(x,y,z,a,b,c,i)=>[box(x,R(y+b/2),z,a,b,c,i%2?'#c9a06a':'#b98d58',{finish:'card',cornerRadius:.004}),plate(x,R(y+b/2),R(z+c/2+.003),.06,b,.004,'#e8d9b8')],ring=(x,y,z,r)=>({shape:'torus',position:[x,y,z],size:[r,r,.05],material:'#23282c'});
  out.push(cyl(.545,1.93,D/2-.1,.09,2.07,ROLL,{rotate:[0,0,HALF],finish:'paint'}),flat(.545,.01,0,2.07,.02,D-.08,'#c3c7c6'),plate(.545,1.0,-D/2+.045,2.05,1.96,.01,'#f6f4ec',{finish:'glow'}),
   // 상자 더미 · 수납함 · 여행 가방 · 자전거 · 겨울 이불 · 스키
   ...carton(-.24,.02,-.05,.46,.34,.44,0),...carton(-.24,.37,-.07,.44,.28,.4,1),...carton(-.22,.66,-.08,.38,.24,.36,0),...carton(.24,.02,-.12,.4,.28,.4,1),box(.24,.44,-.12,.38,.28,.36,'#7fb7c9',{finish:'satin',cornerRadius:.02}),box(.24,.66,-.12,.36,.14,.32,'#f2ece0',{finish:'fabric',cornerRadius:.05}),box(.6,.33,.2,.38,.56,.22,'#3f6fae',{finish:'gloss',cornerRadius:.05}),...[.52,.68].map(x=>plate(x,.33,.314,.02,.44,.006,'#2f5488')),tube([[.5,.6,.2],[.5,.78,.2],[.7,.78,.2],[.7,.6,.2]],.01,'silver'),
   ring(.72,.34,-.22,.3),ring(1.34,.34,-.22,.3),...[[[.72,.34],[.92,.68],[1.24,.7],[1.34,.34]],[[.92,.68],[1.03,.34],[1.24,.7]],[[.72,.34],[1.03,.34]],[[1.24,.7],[1.2,.86],[1.08,.88]]].map(q=>tube(q.map(([u,v])=>[u,v,-.22]),.018,'#d9473a',{finish:'gloss',bend:.02})),box(.9,.74,-.22,.2,.05,.1,'#23282c',{finish:'leather',cornerRadius:.02}),...[1.4,1.47].map((x,i)=>box(x,.95,R(-.02+i*.05),.05,1.8,.03,i?'#d9473a':'#f2b84b',{finish:'gloss',cornerRadius:.012})));}
 return out;};
/** 짐을 실은 손수레 — 바퀴 달린 판에 이삿짐 상자 셋과 화분 */
const movingCart=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.24,sz*.4,{r:.05}))),slab(0,.14,0,.62,.04,1.0,'#3f6fae',{finish:'paint'}),tube([[-.27,.15,-.48],[-.27,1.0,-.52],[.27,1.0,-.52],[.27,.15,-.48]],.018,'silver',{bend:.08}),...[[0,.33,-.18,.54,.34,.5],[-.04,.64,-.2,.46,.28,.44],[.02,.29,.3,.44,.26,.34]].flatMap(([x,y,z,a,b,c],i)=>[box(x,y,z,a,b,c,i%2?'#c9a06a':'#b98d58',{finish:'card',cornerRadius:.004}),flat(x,R(y+b/2+.002),z,.06,.004,c,'#e8d9b8'),plate(x,y,R(z+c/2+.003),.16,.1,.004,'#f6efdf')]),lathe(.02,.42,.3,[[0,0],[.07,0],[.09,.13],[.08,.13],[0,.1]],'#e9e3d6',{finish:'ceramic'}),...many(5,i=>[ball(R(.02+Math.cos(i*1.26)*.07),R(.64+i%2*.05),R(.3+Math.sin(i*1.26)*.07),.05,.09,.05,'leaf',{segments:[8,6]})])];

// ── 노래연습장 ──
/** 누빈 룸 소파 — 앉는 높이 0.46 */
const karaokeSofa=()=>[box(0,.12,0,2.3,.24,.78,'#2b2430',{finish:'satin',cornerRadius:.02}),...[-.76,0,.76].map(x=>surface(soft(x,.35,.06,.745,.22,.66,'#7a3f66',{radius:.05,crown:.01,finish:'leather'}))),...[-.76,0,.76].map(x=>soft(x,.68,-.29,.745,.54,.2,'#8a4a74',{radius:.05,finish:'leather',rotate:[-.1,0,0],quilt:{face:'front',a:3,b:2,depth:.014}})),plate(0,.05,.392,2.26,.03,.01,'#e05fb0',{finish:'glow'})];
/** 노래방 기계장 — 숫자 창이 켜진 반주기, 마이크 둘, 탬버린 걸이 */
const karaokeRack=()=>[box(0,.31,0,1.9,.58,.46,'#2b2430',{finish:'satin',cornerRadius:.02}),plate(0,.02,0,1.8,.04,.4,'#e05fb0',{finish:'glow'}),...[-.63,0,.63].map(x=>plate(x,.31,.236,.58,.44,.014,'#3a3142',{finish:'gloss'})),plate(0,.38,.246,.44,.16,.006,'#15101a',{finish:'gloss'}),...many(4,i=>[plate(R(-.13+i*.088),.38,.25,.055,.1,.004,'#ff6a4a',{finish:'glow'})]),...many(6,i=>[cyl(R(-.17+i*.068),.24,.25,.018,.012,cycle(['#5fd08a','#f2b84b','#7fc8d9'],i),{rotate:[HALF,0,0],finish:'glow',sides:12})]),...[-.63,.63].map(x=>cyl(x,.31,.248,.16,.012,'#15101a',{rotate:[HALF,0,0],sides:24})),...[-.63,.63].map(x=>({shape:'torus',position:[x,.31,.255],size:[.165,.165,.04],material:'#8d7f99'})),
 // 마이크 받침과 탬버린
 box(-.4,.63,.05,.3,.06,.16,'#15101a',{finish:'gloss',cornerRadius:.015}),...[-.47,-.33].flatMap((x,i)=>[cyl(x,.74,.05,.017,.2,i?'#d9473a':'#3f8fd0',{finish:'gloss',sides:12}),ball(x,.86,.05,.032,.038,.032,'#c9d0d3',{finish:'steel'})]),...tambourine(.42,.64,.02,.13,'#d9473a'),...tambourine(.68,.63,.08,.12,'#f2b84b')];
/** 탬버린 — 눕혀 놓은 둥근 테와 징글 */
const tambourine=(x,y,z,r=.13,m='#d9473a')=>[pierced('y',oval(r,r,x,z,24),[oval(R(r*.86),R(r*.86),x,z,24)],.045,m,{at:R(y+.0225),finish:'gloss'}),...many(6,i=>[cyl(R(x+Math.cos(i*1.05)*r),R(y+.0225),R(z+Math.sin(i*1.05)*r),R(r*.17),.016,'#e6d49a',{finish:'chrome',sides:10})])];
/** 룸 가운데 탁자 — 테두리에 불이 들어온 검은 상판, 리모컨과 음료 · 과자 · 탬버린 */
const karaokeTable=()=>{const y=.45;return [surface(slab(0,.43,0,1.5,.04,.7,'#23202a',{r:.06,finish:'gloss'})),slab(0,.402,0,1.52,.016,.72,'#e05fb0',{r:.065,finish:'glow'}),box(0,.21,0,.9,.36,.4,'#2b2430',{finish:'satin',cornerRadius:.03}),box(0,.02,0,1.0,.04,.5,'#3a3142',{finish:'satin',cornerRadius:.015}),
 box(-.12,y+.018,.12,.3,.036,.2,'#3a3142',{finish:'gloss',cornerRadius:.015}),flat(-.12,y+.038,.09,.24,.004,.1,'#7fc8d9',{finish:'glow'}),...many(8,i=>[flat(R(-.21+(i%4)*.06),y+.038,R(.165+(i>3?.03:0)),.04,.004,.018,'#e6e0ea')]),...tambourine(.38,y,.08,.13),...[[-.5,-.15,'#d9803f'],[-.36,-.22,'#c9303f'],[.12,-.2,'#f2c55c'],[.55,-.18,'#d9803f']].flatMap(([x,z,m])=>[cyl(x,R(y+.07),z,.035,.14,m,{finish:'gloss',sides:14}),cyl(x,R(y+.145),z,.036,.012,'#f7f3ea',{sides:14}),cyl(R(x+.01),R(y+.18),z,.005,.09,'#f7f3ea',{sides:6})]),lathe(-.52,y,.16,[[0,0],[.08,0],[.12,.05],[.11,.05],[.07,.012],[0,.012]],'#f3efe4',{finish:'ceramic'}),...many(6,i=>[ball(R(-.52+Math.cos(i)*.05),R(y+.045),R(.16+Math.sin(i)*.05),.03,.02,.03,'#efbd45',{segments:[6,5]})])];};
/** 미러볼과 색 조명 — 벽 받침에서 나온 팔에 매달린다 */
const mirrorBall=()=>{const r=.26,out=[plate(0,.62,.02,.2,.14,.04,'#2b2430',{finish:'satin'}),tube([[0,.62,.03],[0,.66,.2],[0,.64,.72]],.022,'silver',{bend:.1}),cyl(0,.57,.72,.008,.16,'silver',{sides:8}),ball(0,.26,.72,r,r,r,'#dfe6ee',{finish:'chrome'})];
 for(const [k,phi]of [-.9,-.55,-.2,.15,.5,.85].entries())for(let i=0;i<14;i++){const a=(i+(k%2)*.5)/14*PI*2,c=Math.cos(phi)*r;if(Math.cos(a)<-.35)continue;out.push({...plate(0,0,0,.072,.058,.014,cycle(['#ffffff','#bfe0ff','#f6c9e6','#ffffff','#fff0b8'],i*3+k),{finish:'gloss',rotate:[-phi*Math.cos(a),a,0]}),position:[R(Math.sin(a)*c),R(.26+Math.sin(phi)*r),R(.72+Math.cos(a)*c)]});}
 for(const [x,m]of [[-.3,'#e05fb0'],[.3,'#5fb8f0']])out.push(tube([[0,.65,.4],[x,.63,.4]],.014,'silver'),box(x,.52,.42,.13,.18,.15,'#23202a',{finish:'satin',cornerRadius:.03,rotate:[.5,0,0]}),box(x,.45,.47,.09,.03,.09,m,{finish:'glow',rotate:[.5,0,0]}));return out;};
/** 미러볼이 바닥에 뿌린 색 빛 점들 */
const lightSpots=()=>[[-1.6,-1.0,.2,0],[-.9,-.6,.16,1],[-1.9,.2,.18,2],[-1.1,.7,.22,3],[-.2,-1.1,.17,4],[.5,-.7,.2,0],[1.3,-1.0,.16,2],[1.8,-.3,.2,1],[.9,.2,.15,3],[1.6,.7,.21,4],[.3,1.0,.18,1],[-.4,.3,.14,2],[-1.7,1.15,.15,4],[1.0,1.15,.15,0],[2.1,1.2,.16,3]].map(([x,z,r,i])=>ext('y',oval(R(r*1.15),R(r*.9),x,z,22),.004,cycle(['#f3a5cf','#a9d3f7','#f7df8f','#b9e6bf','#cdb5f0'],i),{at:.003,finish:'glow'}));
/** 음표와 마이크 네온 */
const musicNeon=()=>[ext('z',oval(.16,.12,-.42,.18,20),.03,'#ff6fb5',{at:.04,finish:'glow'}),tube([[-.28,.2,.04],[-.28,.72,.04],[.12,.82,.04],[.12,.3,.04]],.022,'#ff6fb5',{bend:.03,finish:'glow'}),ext('z',oval(.16,.12,-.02,.28,20),.03,'#ff6fb5',{at:.04,finish:'glow'}),tube([[-.28,.6,.04],[.12,.7,.04]],.022,'#ff6fb5',{finish:'glow'}),
 ball(.62,.68,.05,.13,.15,.05,'#6fd0ff',{finish:'glow'}),tube([[.6,.52,.04],[.5,.1,.04]],.04,'#6fd0ff',{finish:'glow'}),plate(0,.02,.012,.1,.04,.02,'#3a3142')];

// ── 만화카페 ──
/** 만화책 한 줄 — 색 책등 */
const comics=(x0,x1,y,z,h=.2,seed=0)=>{const n=Math.round((x1-x0)/.075),w=(x1-x0)/n;return cycleGroups(n,5).map((ids,g)=>line(ids.map(i=>R(x0+w*(i+.5))),y,z,[[-w*.44,0],[-w*.44,h],[w*.44,h],[w*.44,0]].map(q=>q.map(R)),.16,cycle(['#d9473a','#f2b84b','#3f6fae','#4f9f94','#f6f0e2','#e8703f','#8e7cc3'],g+seed),{finish:'satin'}));};
/** 0…n−1 을 색 k 가지로 나눠 준다 */
const cycleGroups=(n,k)=>Array.from({length:Math.min(k,n)},(_,g)=>Array.from({length:n},(_,i)=>i).filter(i=>(i*3+Math.floor(i/4))%k===g)).filter(l=>l.length);
/** 표지가 보이게 세운 만화책 */
const cover=(x,y,z,m,a='#fff3dc',k=1)=>[plate(x,R(y+.13*k),z,R(.19*k),R(.26*k),.018,m,{finish:'satin',rotate:[-.14,0,0]}),cyl(x,R(y+.15*k),R(z+.014),R(.055*k),.006,a,{rotate:[HALF-.14,0,0],sides:16}),plate(x,R(y+.045*k),R(z+.026),R(.14*k),R(.03*k),.004,a,{rotate:[-.14,0,0]})];
/** 만화책 벽장 — 책등 세 단과 표지 한 단 */
const comicShelf=()=>{const W=1.6,out=[...[-1,1].map(s=>side(s*(W/2-.012),1.05,.15,.026,2.1,.3,'wood',{finish:'wood'})),plate(0,1.05,.01,W-.03,2.1,.02,'wood',{finish:'wood',tone:.12}),plate(0,.05,.15,W-.05,.1,.28,'wood',{finish:'wood',tone:-.25}),plate(0,2.09,.15,W,.03,.3,'wood',{finish:'wood'})];[.1,.44,.78,1.12,1.46,1.8].forEach((y,r)=>{out.push(flat(0,y,.15,W-.05,.02,.28,'wood',{finish:'wood'}));if(r===3)[-.6,-.36,-.12,.12,.36,.6].forEach((x,i)=>out.push(...cover(x,y+.012,.2,cycle(['#e2574c','#3f8fd0','#f2b84b','#7a4fae','#4fae86','#23282c'],i))));else out.push(...comics(-W/2+.05,W/2-.05-(r%2?.22:0),R(y+.01),.14,.235,r),...(r%2?[plate(R(W/2-.15),R(y+.07),.14,.17,.11,.2,cycle(['#f6f0e2','#d9473a'],r),{finish:'satin'})]:[]));});return out;};
/** 만화 장면 벽 그림 — 칸으로 나눈 그림에 말풍선과 터지는 별 */
const comicPanels=()=>{const star=(x,y,r,n,m,z)=>ext('z',many(n*2,i=>{const a=i/(n*2)*PI*2,q=i%2?r*.58:r*(1+(i%4?.12:-.05));return [[R(x+Math.cos(a)*q),R(y+Math.sin(a)*q*.85)]];}),.006,m,{at:z,finish:'satin'}),bubble=(x,y,a,b,z,tail)=>[ext('z',oval(a,b,x,y,24),.006,'#ffffff',{at:z,finish:'satin'}),ext('z',[[x-.03,y-b*.7],[x+.05,y-b*.75],[x+tail,y-b*1.75]].map(q=>q.map(R)),.006,'#ffffff',{at:z}),...[-1,0,1].map(k=>plate(x,R(y+k*b*.34),R(z+.004),R(a*(1.15-Math.abs(k)*.35)),R(b*.13),.003,'#2b2f33'))];
 return [plate(0,.6,.015,1.75,1.2,.03,'#23282c',{finish:'satin'}),plate(-.44,.83,.034,.8,.64,.008,'#f2c55c',{finish:'satin'}),plate(.42,.83,.034,.82,.64,.008,'#5fb0d9',{finish:'satin'}),plate(-.24,.255,.034,1.2,.41,.008,'#ee7f7a',{finish:'satin'}),plate(.62,.255,.034,.44,.41,.008,'#f6f0e2',{finish:'satin'}),
  // 놀란 얼굴
  ext('z',oval(.15,.18,-.58,.74,20),.008,'#f3cfae',{at:.042}),ext('z',[...arc(-.58,.8,.18,-10,190,10),[-.72,.72],[-.66,.82],[-.6,.76],[-.54,.83],[-.47,.76],[-.44,.72]].map(q=>q.map(R)),.008,'#23282c',{at:.047}),...[-.055,.055].flatMap(u=>[ext('z',oval(.034,.045,R(-.58+u),.72,14),.004,'#ffffff',{at:.049}),ext('z',oval(.013,.018,R(-.58+u),.72,10),.004,'#23282c',{at:.052})]),ext('z',oval(.03,.04,-.58,.625,12),.004,'#a8443c',{at:.049}),...bubble(-.24,1.0,.17,.1,.046,-.1),
  // 터지는 별 · 달리는 선 · 말풍선
  star(.42,.84,.3,11,'#fff3b8',.042),star(.42,.84,.19,11,'#ee6f5a',.05),plate(.42,.84,.058,.05,.17,.004,'#ffffff',{rotate:[0,0,-.12]}),cyl(.435,.725,.058,.024,.004,'#ffffff',{rotate:[HALF,0,0],sides:14}),...many(7,i=>[plate(R(-.62+(i%2)*.05),R(.1+i*.052),.041,R(.36-(i%3)*.08),.012,.003,'#ffffff')]),ext('z',smooth([[-.05,.12],[.0,.3],[.12,.4],[.26,.36],[.3,.22],[.2,.1]],3).map(q=>q.map(R)),.006,'#2f5fb0',{at:.042,finish:'satin'}),ball(.14,.35,.044,.06,.065,.012,'#f3cfae',{segments:[12,8]}),...bubble(.63,.28,.16,.11,.046,.07)];};
/** 두 층 굴방 — 아래 두 칸은 동굴처럼 들어가 앉고, 위 다락에는 사다리로 오른다 */
const comicNook=()=>{const W=3.3,D=1.2,Y=1.12,cave=x=>[...arc(x,.52,.62,0,180,14),[x-.62,.03],[x+.62,.03]];return [pierced('z',rect(0,Y/2+.02,W,Y+.04),[cave(-.83),cave(.83)],.05,'wood',{at:D/2-.025,finish:'wood',tone:.15}),...[-1,1].map(s=>side(s*(W/2-.025),1.05,0,.05,2.1,D,'wood',{finish:'wood',tone:.15})),side(0,Y/2,0,.05,Y,D-.06,'wood',{finish:'wood'}),plate(0,1.05,-D/2+.02,W-.1,2.1,.04,'#e9d9bd',{finish:'satin'}),surface(flat(0,Y,-.0,W-.1,.06,D-.05,'wood',{finish:'wood'})),flat(0,.012,0,W-.12,.024,D-.06,'#c9b08a',{finish:'fabric'}),
 // 아래 굴 — 방석과 쿠션, 전구
 ...[-.83,.83].flatMap((x,i)=>[soft(x,.075,-.05,1.4,.1,.95,i?'#8fb0a2':'#d9a35f',{radius:.045,crown:.008,finish:'fabric'}),soft(R(x-.4),.3,-.42,.42,.34,.16,i?'#e0a06a':'#7a9ab5',{radius:.07,finish:'fabric',rotate:[-.3,.3,0]}),soft(R(x+.3),.28,-.44,.36,.32,.16,'#f3e6cf',{radius:.07,finish:'fabric',rotate:[-.3,-.2,0]}),ball(x,.98,-.2,.05,.05,.05,'#ffe2a0',{finish:'glow'})]),
 // 위 다락 — 요와 베개, 앞 난간, 만화책 선반
 ...[-.83,.83].flatMap((x,i)=>[soft(x,R(Y+.075),.02,1.46,.09,1.02,i?'#d9a35f':'#8fb0a2',{radius:.04,crown:.008,finish:'fabric'}),soft(R(x-.36),R(Y+.24),-.36,.44,.32,.16,i?'#7a9ab5':'#e0a06a',{radius:.07,finish:'fabric',rotate:[-.3,.2,0]}),soft(R(x+.22),R(Y+.23),-.38,.38,.3,.16,'#f3e6cf',{radius:.07,finish:'fabric',rotate:[-.3,-.2,0]})]),...[-1.6,-.25,.25,1.6].map(x=>cyl(x,R(Y+.19),R(D/2-.06),.018,.34,'wood',{sides:10})),...[[-1.6,-.25],[.25,1.6]].map(([a,b])=>tube([[a,R(Y+.36),R(D/2-.06)],[b,R(Y+.36),R(D/2-.06)]],.02,'wood',{finish:'wood'})),flat(0,1.8,-D/2+.13,W-.14,.025,.2,'wood',{finish:'wood'}),...comics(-1.5,-.2,1.815,-D/2+.13,.2,1),...comics(.1,1.4,1.815,-D/2+.13,.2,3),
 // 사다리
 ...[-.19,.19].map(x=>tube([[x,.0,R(D/2+.3)],[x,R(Y+.42),R(D/2-.02)]],.022,'wood',{finish:'wood'})),...many(4,i=>[tube([[-.19,R(.24+i*.27),R(D/2+.3-(.24+i*.27)*.208)],[.19,R(.24+i*.27),R(D/2+.3-(.24+i*.27)*.208)]],.016,'wood',{finish:'wood'})])];};
/** 보드게임을 펼친 낮은 탁자 — 왼쪽에 게임판, 오른쪽은 비어 있다 */
const gameTable=()=>{const y=.335,q=(x,z,m)=>flat(R(x-.2),y+.018,z,.052,.004,.052,m),C=['#d9473a','#f2b84b','#3f8fd0','#4fae86'];return [surface(slab(0,.32,0,1.4,.03,1.0,'wood',{r:.08,finish:'wood'})),...[-1,1].flatMap(a=>[-1,1].map(b=>tube([[a*.58,.31,b*.38],[a*.62,.004,b*.42]],.02,'wood',{finish:'wood'}))),box(-.2,y+.008,0,.56,.016,.56,'#f3e6cf',{finish:'card',cornerRadius:.006}),
 ...many(9,i=>[q(R(-.24+i*.06),-.24,cycle(C,i)),q(R(-.24+i*.06),.24,cycle(C,i+3))]),...many(7,i=>[q(-.24,R(-.18+i*.06),cycle(C,i+1)),q(.24,R(-.18+i*.06),cycle(C,i+2))]),ext('y',oval(.11,.11,-.2,0,20),.004,'#e2574c',{at:y+.018}),...[[-.3,-.1,C[0]],[-.08,.06,C[2]],[-.24,.14,C[3]],[-.12,-.13,C[1]]].map(([x,z,m])=>cyl(x,y+.055,z,.026,.08,m,{top:.4,sides:12,finish:'gloss'})),...[[-.2,.0,.2],[-.13,-.02,.7]].map(([x,z,a])=>box(x,y+.04,z,.045,.045,.045,'#fffaf0',{finish:'gloss',cornerRadius:.008,rotate:[0,a,0]})),...[[-.58,.1],[-.57,.02],[.2,.36]].map(([x,z],i)=>box(x,y+.012,z,.09,.02,.13,cycle([C[2],C[0],'#7a4fae'],i),{finish:'satin',cornerRadius:.004,rotate:[0,i*.3,0]})),cyl(.12,y+.05,-.36,.035,.1,'#f7f3ea',{sides:14}),cyl(-.55,y+.05,-.36,.035,.1,'#d9803f',{sides:14})];};
/** 자루 의자 — 푹 꺼진 가운데. 앉는 높이 0.36 */
const beanBag=()=>[lathe(0,0,0,[[0,0],[.3,0],[.42,.08],[.45,.2],[.4,.32],[.28,.37],[0,.34]],'#d98f4f',{finish:'fabric'}),surface(ball(0,.24,.06,.3,.12,.28,'#d98f4f',{finish:'fabric'})),soft(0,.5,-.27,.62,.52,.3,'#cf8544',{radius:.13,finish:'fabric',rotate:[-.35,0,0]})];

// ── 소분 · 포장 ──
/** 도시락 한 판 — 채운 단계(step 0 빈 판 … 5 다 찬 판), 길이가 z 방향 */
const lunch=(x,y,z,step,sealed)=>{const f=[['#fbf8f0',-.05,-.075,.15,.13],['#a8623a',.075,-.085,.075,.11],['#efc04a',-.075,.075,.1,.12],['#5f9a48',.02,.075,.07,.12],['#cf4436',.09,.07,.055,.12]];return [ext('y',roundRect(.27,.36,.03,x,z,3),.045,'#2b2f33',{at:R(y+.0225),finish:'satin'}),...f.slice(0,step).map(([m,u,v,w,d])=>flat(R(x+u),R(y+.048),R(z+v),w,.018,d,m,{finish:'fabric',bevel:.006})),...(sealed?[flat(x,R(y+.062),z,.262,.004,.35,'#eaf6fa',{finish:'gloss'}),flat(x,R(y+.066),z,.12,.003,.1,sealed,{finish:'satin'})]:[])];};
/** 도시락 소분 컨베이어 — 왼쪽에서 칸마다 반찬을 채우고 오른쪽 밀봉기를 지나 뚜껑 필름을 붙인다 */
const mealLine=()=>{const L=5.2,y=.905,at=[[-2.35,0],[-1.95,1],[-1.55,1],[-1.15,2],[-.75,3],[-.35,4],[.05,5],[.45,5]];return [...[-1,1].map(s=>plate(0,.82,s*.27,L,.14,.03,'silver')),flat(0,.88,0,L-.04,.03,.5,'#4f93a8',{finish:'rubber'}),...[-1,1].map(s=>tube([[-L/2+.05,.98,s*.29],[1.0,.98,s*.29]],.012,'silver')),...[-2.4,-.9,.55,2.4].flatMap(x=>[-1,1].flatMap(s=>[tube([[x,.76,s*.25],[x,.03,s*.25]],.022,'silver'),cyl(x,.015,s*.25,.035,.03,'#4a5257',{sides:12})])),...[-2.4,-.9,.55,2.4].map(x=>tube([[x,.24,-.25],[x,.24,.25]],.014,'silver')),cyl(-L/2+.03,.86,0,.05,.5,'#4a5257',{rotate:[HALF,0,0],sides:16}),cyl(L/2-.03,.86,0,.05,.5,'#4a5257',{rotate:[HALF,0,0],sides:16}),
 ...at.flatMap(([x,s])=>lunch(x,y-.01,0,s)),...lunch(1.98,y-.01,0,5,'#d9473a'),...lunch(2.38,y-.01,0,5,'#d9473a'),
 // 밀봉기 — 들여다보는 창, 필름 두루마리, 조작판
 box(1.23,.42,0,.96,.68,.78,'#dfe4e6',{finish:'steel',cornerRadius:.02}),...[-1,1].map(s=>plate(1.23,1.13,s*.36,.96,.46,.06,'#dfe4e6',{finish:'steel'})),box(1.23,1.46,0,.98,.24,.8,'#dfe4e6',{finish:'steel',cornerRadius:.02}),plate(1.23,1.14,.394,.62,.3,.006,'#2b3f4a',{finish:'gloss'}),plate(1.23,1.14,.398,.5,.05,.004,'#ffb35a',{finish:'glow'}),...[-1,1].map(s=>plate(1.23,1.68,s*.3,.2,.3,.03,'silver')),cyl(1.23,1.75,0,.13,.56,'#eef7fa',{rotate:[HALF,0,0],finish:'gloss'}),cyl(1.23,1.75,0,.035,.66,'#4a5257',{rotate:[HALF,0,0],sides:12}),box(1.6,1.47,.42,.22,.18,.04,'#3b454a',{finish:'satin',cornerRadius:.01}),plate(1.57,1.48,.442,.1,.09,.004,'#8fe0b0',{finish:'glow'}),cyl(1.66,1.5,.444,.02,.01,'#d9473a',{rotate:[HALF,0,0],sides:12}),cyl(.9,1.64,-.25,.03,.14,'#5fd08a',{finish:'glow',sides:12})];};
/** 반찬 통을 실은 스테인리스 손수레 — 밥 · 고기 · 계란말이 · 김치 */
const mealTubs=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[...castor(sx*.5,sz*.24,{r:.04}),tube([[sx*.5,.08,sz*.24],[sx*.5,.84,sz*.24]],.016,'silver')])),...[.24,.84].map(y=>flat(0,y,0,1.12,.025,.58,'#cfd6d9',{finish:'steel'})),...[[-.27,-.14,'#fbf8f0'],[.27,-.14,'#a8623a'],[-.27,.14,'#efc04a'],[.27,.14,'#cf4436']].flatMap(([x,z,m])=>[pierced('y',roundRect(.5,.26,.03,x,z,3),[roundRect(.46,.22,.02,x,z,3)],.14,'silver',{at:.92}),ball(x,.94,z,.225,.05,.105,m,{finish:'fabric'})]),...[-.27,.27].map(x=>pierced('y',roundRect(.46,.5,.03,x,0,3),[roundRect(.42,.46,.02,x,0,3)],.2,'#e9ecee',{at:.355,finish:'satin'})),tube([[-.56,.84,-.2],[-.66,.95,-.2],[-.66,.95,.2],[-.56,.84,.2]],.014,'silver',{bend:.05})];
/** 다 된 도시락을 담은 푸른 상자 더미 — 바퀴 받침 */
const mealCrates=()=>{const crate=(x,y)=>[pierced('y',roundRect(.6,.42,.03,x,0,3),[roundRect(.55,.37,.02,x,0,3)],.24,'#3f7fb5',{at:R(y+.12),finish:'satin'}),flat(x,R(y+.02),0,.56,.03,.38,'#356f9f'),...[-1,1].map(s=>plate(x,R(y+.17),R(s*.212),.18,.05,.006,'#22405a'))];return [-.31,.31].flatMap((x,c)=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(R(x+sx*.22),sz*.14,{r:.035}))),flat(x,.1,0,.58,.03,.4,DARK,{finish:'paint'}),...many(c?3:4,i=>crate(x,R(.115+i*.245))),...[-.14,.14].flatMap(u=>lunch(R(x+u),R(.115+(c?3:4)*.245-.12),0,5,'#d9473a'))]);};

// ── 로스팅 ──
const BRASSY='#c9a35a',BEAN='#5a3524',GREENBEAN='#a9b07a';
/** 커피 로스터 — 앞의 둥근 냉각판에서 볶은 원두를 젓는다. 위 깔때기의 생두, 옆의 원뿔 집진통, 벽으로 가는 연통 */
const coffeeRoaster=()=>[...[-.42,.42].flatMap(x=>[-.42,.3].map(z=>tube([[x,.72,z],[R(x*1.12),0,R(z*1.1)]],.04,'#23282c',{finish:'paint'}))),box(0,.7,-.06,.98,.14,.95,'#23282c',{finish:'paint',cornerRadius:.02}),
 // 드럼과 앞판
 cyl(0,1.18,-.1,.44,.8,'#8f2f2a',{rotate:[HALF,0,0],finish:'gloss'}),...[-.42,.0].map(z=>cyl(0,1.18,z,.45,.035,BRASSY,{rotate:[HALF,0,0],finish:'chrome'})),cyl(0,1.18,.33,.47,.07,'#23282c',{rotate:[HALF,0,0],finish:'satin'}),cyl(0,1.18,.37,.17,.03,BRASSY,{rotate:[HALF,0,0],finish:'chrome'}),cyl(0,1.18,.388,.13,.012,'#3a2a20',{rotate:[HALF,0,0],finish:'gloss'}),cyl(-.02,1.14,.396,.09,.004,'#8a5a34',{rotate:[HALF,0,0],finish:'satin'}),...[[-.3,1.4],[.3,1.4]].map(([x,y])=>cyl(x,y,.375,.06,.03,'#f7f5ee',{rotate:[HALF,0,0],finish:'gloss',sides:20})),...[[-.3,1.4],[.3,1.4]].map(([x,y])=>box(x,R(y+.015),.393,.008,.05,.004,'#c9402f',{rotate:[0,0,-.6]})),tube([[.34,1.0,.38],[.48,.92,.42],[.48,.8,.42]],.016,BRASSY,{finish:'chrome'}),ball(.48,.78,.42,.03,.03,.03,'#23282c'),box(0,.92,.44,.3,.1,.2,'#23282c',{finish:'satin',rotate:[.35,0,0]}),
 // 냉각판 — 볶은 원두와 젓는 팔
 cyl(0,.38,.92,.09,.7,'#23282c',{finish:'paint'}),disc(0,.03,.92,.26,.06,'#23282c',{finish:'paint'}),lathe(0,.72,.92,[[0,0],[.5,0],[.55,.03],[.55,.17],[.53,.17],[.52,.05],[0,.05]],BRASSY,{finish:'steel'}),cyl(0,.79,.92,.515,.03,BEAN,{finish:'fabric'}),...many(16,i=>{const a=i*2.4,q=.12+(i%5)*.085;return [ball(R(Math.cos(a)*q),.806,R(.92+Math.sin(a)*q),.05,.014,.04,i%3?'#6b4230':'#46281a',{segments:[8,5]})];}),cyl(0,.87,.92,.05,.16,BRASSY,{finish:'chrome',sides:18}),...[0,1,2].map(i=>{const a=i*PI*2/3+.4;return tube([[0,.92,.92],[R(Math.cos(a)*.3),.9,R(.92+Math.sin(a)*.3)],[R(Math.cos(a)*.44),.83,R(.92+Math.sin(a)*.44)]],.017,'silver',{finish:'chrome'});}),
 // 생두 깔때기
 lathe(0,1.6,-.12,[[.07,0],[.09,.02],[.09,.12],[.3,.42],[.31,.46],[.29,.46],[.07,.14]],'#dfe4e6',{finish:'steel'}),cyl(0,2.0,-.12,.27,.03,GREENBEAN,{finish:'fabric'}),
 // 집진통과 연통
 lathe(-.88,.55,-.25,[[0,0],[.1,0],[.12,.08],[.27,.55],[.27,1.1],[.22,1.18],[0,1.2]],'#c3cbce',{finish:'steel'}),cyl(-.88,.3,-.25,.14,.5,'#23282c',{finish:'paint'}),tube([[-.2,1.52,-.3],[-.2,1.68,-.3],[-.62,1.68,-.25],[-.7,1.6,-.25]],.065,'#c3cbce',{bend:.12,finish:'steel'}),tube([[-.88,1.72,-.25],[-.88,2.2,-.25],[-.88,2.2,-.62]],.075,'#c3cbce',{bend:.14,finish:'steel'}),
 // 조작반
 box(.72,1.15,-.05,.34,.5,.2,'#eef0ee',{finish:'satin',cornerRadius:.02}),tube([[.72,.9,-.05],[.72,.02,-.05]],.035,'#23282c',{finish:'paint'}),plate(.72,1.24,.054,.26,.18,.006,'#7fd0ee',{finish:'glow'}),...[['#5fd08a',-.08],['#f2b84b',0],['#d9473a',.08]].map(([m,u])=>cyl(R(.72+u),1.03,.056,.022,.014,m,{rotate:[HALF,0,0],finish:'glow',sides:12}))];
/** 생두 자루 — 입을 말아 연 자루 둘과 눕혀 쌓은 자루 둘 */
const beanSacks=()=>{const J='#c4a272',open=(x,z,k)=>[lathe(x,0,z,[[0,0],[.2*k,0],[.26*k,.06*k],[.27*k,.34*k],[.245*k,.5*k],[.28*k,.54*k],[.285*k,.58*k],[.255*k,.6*k],[.21*k,.52*k]],J,{finish:'fabric'}),ball(x,R(.5*k),z,R(.22*k),R(.07*k),R(.22*k),GREENBEAN,{finish:'fabric'}),ext('z',smooth([[0,.18],[.07,.02],[.05,-.14],[0,-.18],[-.05,-.14],[-.07,.02]],3).map(([u,v])=>[R(x+u*k),R(.27*k+v*k*.7)]),.012,'#5f7a4a',{at:R(z+.268*k),finish:'matte'})],lying=(x,y,z,a)=>[soft(x,R(y+.14),z,.72,.28,.46,J,{radius:.12,crown:.03,belly:.02,finish:'fabric',rotate:[0,a,0]}),...[-1,1].map(s=>soft(R(x+s*.36*Math.cos(a)),R(y+.15),R(z-s*.36*Math.sin(a)),.08,.1,.16,J,{radius:.04,finish:'fabric',rotate:[0,a,0],tone:-.12}))];
 return [...open(-.52,.28,1.05),...open(.08,.36,1.0),...lying(-.2,0,-.36,.06),...lying(.5,0,-.3,-.12),...lying(.12,.27,-.34,.02),cyl(.17,.56,.3,.05,.09,'silver',{finish:'steel',rotate:[.5,0,.5],sides:16})];};
/** 볶은 원두 통이 놓인 벽 선반 — 볶음 정도마다 색이 다르다 */
const beanShelf=()=>[plate(0,.8,.01,2.1,1.6,.02,'wood',{finish:'wood',tone:.1}),...[.02,.42,.82,1.22].map(y=>flat(0,R(y+.015),.13,2.1,.03,.24,'wood',{finish:'wood'})),...[-1,1].map(s=>side(s*1.04,.8,.13,.025,1.6,.24,'wood',{finish:'wood'})),...many(3,r=>many(7,i=>{const x=R(-.87+i*.29),y=R(.05+r*.4+.0),m=cycle(['#a9b07a','#b98d58','#8a5a34','#6b4230','#5a3524','#46281a','#33211a'],i+r*2);return [cyl(x,R(y+.115),.13,.105,.21,m,{finish:'fabric',sides:20}),cyl(x,R(y+.225),.13,.108,.02,'#e6eef0',{finish:'gloss',sides:20}),cyl(x,R(y+.25),.13,.1,.03,BRASSY,{finish:'steel',sides:20}),plate(x,R(y+.11),.238,.1,.07,.006,'#f6efdf',{finish:'card'})];})),...many(5,i=>[ext('z',[[-.08,0],[.08,0],[.085,.24],[-.085,.24]].map(([u,v])=>[R(-.72+i*.3+u),R(1.25+v)]),.09,cycle(['#2b2f33','#c99f6a','#2f5f5a'],i),{at:.13,finish:'card'}),plate(R(-.72+i*.3),1.36,.178,.1,.09,.004,'#f6efdf')])];
/** 커핑 테이블 — 잔 두 줄과 숟가락, 주전자, 원두 견본 접시 */
const cuppingTable=()=>{const y=.94;return [surface(slab(0,.92,0,1.7,.04,.82,'wood',{r:.03,finish:'wood'})),...[-1,1].flatMap(a=>[-1,1].map(b=>tube([[a*.76,.9,b*.33],[a*.76,0,b*.33]],.02,'#23282c',{finish:'paint'}))),tube([[-.76,.2,-.33],[.76,.2,-.33]],.014,'#23282c'),...[-1,1].map(a=>tube([[a*.76,.2,-.33],[a*.76,.2,.33]],.014,'#23282c')),
 ...many(10,i=>{const x=R(-.6+(i%5)*.25),z=i>4?.2:-.03;return [lathe(x,y,z,[[0,0],[.045,0],[.065,.075],[.058,.075],[.04,.01],[0,.01]],'#fbf8f0',{finish:'ceramic'}),cyl(x,R(y+.062),z,.056,.006,i%3?'#4a2a1a':'#6b3f26',{finish:'gloss',sides:18})];}),...many(5,i=>[slab(R(-.6+i*.25),R(y+.008),-.26,.17,.014,.13,'#f6efdf',{r:.02}),ball(R(-.6+i*.25),R(y+.022),-.26,.055,.016,.042,cycle(['#a9b07a','#8a5a34','#6b4230','#5a3524','#33211a'],i),{finish:'fabric',segments:[10,6]})]),
 // 목이 긴 주전자
 lathe(.68,y,.12,[[0,0],[.085,0],[.09,.02],[.07,.15],[.05,.165],[0,.17]],'silver',{finish:'chrome'}),tube([[.61,y+.04,.12],[.5,y+.08,.12],[.5,y+.17,.12],[.45,y+.19,.12]],.011,'silver',{bend:.04,finish:'chrome'}),tube([[.74,y+.14,.12],[.83,y+.15,.12],[.82,y+.04,.12]],.012,'#23282c',{bend:.04}),cyl(.68,y+.18,.12,.012,.03,'#23282c',{sides:10})];};

// ── 공유주방 ──
/** 칸을 나누는 낮은 벽 — 흰 타일에 스테인리스 테. 길이는 x 방향 */
const stallWall=()=>[plate(0,.78,0,1.86,1.56,.07,'#eef1ef',{finish:'gloss'}),...many(5,i=>[plate(0,R(.26+i*.26),.0365,1.86,.006,.003,'#cfd6d4')]),plate(0,1.575,0,1.9,.05,.1,'silver'),...[-1,1].map(s=>plate(s*.93,.79,0,.04,1.58,.1,'silver'))];
/** 가게마다 색과 그림이 다른 배달 창구 — 앞판의 큰 그림, 위에는 포장 봉투와 주문표 걸이. 요리사는 −Z 쪽 */
const DISH={
 chicken:(x,y,z)=>[ext('z',smooth([[-.16,.02],[-.1,.15],[.04,.2],[.17,.12],[.18,-.02],[.08,-.13],[-.02,-.14],[-.09,-.1]],3).map(([u,v])=>[R(x+u),R(y+v)]),.03,'#d98a3a',{at:z,bevel:.006,finish:'satin'}),tube([[x-.08,y-.09,z],[x-.2,y-.2,z]],.026,'#fbf6ea'),...[[-.235,-.2],[-.2,-.235]].map(([u,v])=>ball(R(x+u),R(y+v),z,.034,.034,.018,'#fbf6ea',{segments:[10,6]})),...[[.02,.06],[.1,.02],[-.03,.0]].map(([u,v])=>ball(R(x+u),R(y+v),R(z+.016),.018,.012,.006,'#f2c07a',{segments:[8,5]}))],
 pizza:(x,y,z)=>[ext('z',[[-.21,.14],[.21,.14],[0,-.23]].map(([u,v])=>[R(x+u),R(y+v)]),.02,'#f6c64f',{at:z,finish:'satin'}),ext('z',roundRect(.48,.09,.04,x,R(y+.17),4),.032,'#c9823c',{at:z,finish:'satin'}),...[[-.09,.07],[.09,.06],[.0,-.05]].map(([u,v])=>cyl(R(x+u),R(y+v),R(z+.012),.042,.012,'#c9402f',{rotate:[HALF,0,0],sides:18})),...[[-.01,.09],[.05,-.02],[-.05,.0]].map(([u,v])=>plate(R(x+u),R(y+v),R(z+.012),.04,.016,.008,'#5f9a48'))],
 noodle:(x,y,z)=>[ext('z',[...arc(x,y+.02,.22,180,360,14),[x+.22,y+.02],[x-.22,y+.02]].map(q=>q.map(R)),.03,'#d9473a',{at:z,bevel:.004,finish:'gloss'}),plate(x,R(y+.035),z,.5,.04,.034,'#fbf6ea',{finish:'satin'}),...[-.12,-.05,.02,.09].map((u,i)=>tube([[x+u,y+.05,z],[x+u+.02,y+.12+i%2*.03,z],[x+u+.07,y+.05,z]],.012,'#f6dc9a',{bend:.04})),tube([[x+.02,y+.06,z+.01],[x+.17,y+.24,z+.01]],.011,'#8a5a3a'),tube([[x+.07,y+.06,z+.01],[x+.22,y+.22,z+.01]],.011,'#8a5a3a')]};
const stallPass=(kind,color)=>[plate(0,.5,.1,1.86,.98,.3,color,{finish:'satin'}),plate(0,.05,.12,1.8,.1,.3,'#2b2f33'),cyl(0,.54,.262,.33,.02,'#fbf6ea',{rotate:[HALF,0,0],finish:'satin',sides:36}),...DISH[kind](0,.54,.285),surface(slab(0,1.01,.02,1.9,.04,.56,'#dfe4e6',{r:.015,finish:'steel'})),flat(0,.42,-.1,1.8,.03,.34,'silver'),...[-1,1].map(s=>plate(s*.89,.5,-.12,.04,.96,.3,'silver')),
 // 주문표 걸이
 ...[-.86,.86].map(x=>tube([[x,1.03,-.16],[x,1.42,-.16]],.012,'silver')),tube([[-.88,1.42,-.16],[.88,1.42,-.16]],.014,'silver'),...[-.6,-.38,-.16].map((x,i)=>plate(x,R(1.34-i%2*.02),-.143,.12,.17,.004,i===1?'#fff0b8':'#ffffff',{finish:'card'})),
 ...paperSack(.36,1.03,.03,.25,.33,.15,color),...paperSack(.66,1.03,.0,.25,.3,.15,color),...paperCup(.84,1.03,.14,'#f7f3ea',1.1)];

// ── VR · 아케이드 ──
/** 오락기 — 옆판의 굽은 윤곽, 불 켠 머리판과 놀이 화면, 조이스틱과 단추 */
const arcade=(m,glow,seed)=>{const P=[[-.4,0],[-.4,1.82],[.02,1.82],[.1,1.62],[-.06,1.5],[-.1,1.06],[.3,.92],[.36,.86],[.32,.78],[.28,.74],[.28,0]],scene=[['#22346e','#f2c55c','#ee6f8a'],['#3a1f5a','#5fd0c0','#f2b84b'],['#123f4a','#ff8a5a','#e6f0a0']][seed%3];
 return [...[-1,1].map(s=>ext('x',P,.04,m,{at:s*.35,finish:'gloss'})),plate(0,.45,.24,.66,.86,.03,'#23202a',{finish:'satin'}),plate(0,.92,-.38,.66,1.76,.03,'#23202a'),box(0,1.7,-.12,.66,.2,.4,'#23202a',{finish:'satin'}),plate(0,1.71,.09,.64,.19,.02,glow,{finish:'glow',rotate:[-.35,0,0]}),flat(0,1.0,.08,.66,.03,.46,'#2b2633',{finish:'gloss',rotate:[.33,0,0]}),
  // 화면 — 놀이 장면
  plate(0,1.3,-.09,.6,.46,.02,'#15101a',{finish:'gloss',rotate:[-.1,0,0]}),plate(0,1.3,-.076,.54,.4,.006,scene[0],{finish:'glow',rotate:[-.1,0,0]}),...[[-.16,.08,1],[.0,.12,2],[.16,.07,1],[-.08,-.0,2],[.1,-.02,1]].map(([x,y,k])=>plate(x,R(1.3+y),R(-.07-y*.1),.07,.05,.004,scene[k],{finish:'glow',rotate:[-.1,0,0]})),plate(.02,1.15,-.054,.1,.05,.004,'#ffffff',{finish:'glow',rotate:[-.1,0,0]}),
  cyl(-.18,1.08,.08,.01,.12,'silver',{sides:8}),ball(-.18,1.15,.08,.032,.032,.032,'#d9473a',{finish:'gloss',segments:[12,8]}),...[[.02,.06,'#f2b84b'],[.12,.03,'#5fd08a'],[.22,.05,'#3f8fd0'],[.07,.15,'#ee6f8a'],[.17,.14,'#f7f3ea']].map(([x,z,c])=>cyl(x,R(1.055-z*.33),z,.026,.02,c,{finish:'glow',sides:14})),plate(0,.4,.258,.24,.26,.012,'#3a3442',{finish:'gloss'}),...[-.05,.05].map(x=>plate(x,.44,.267,.03,.07,.006,'#ffb35a',{finish:'glow'}))];};
/** 인형 뽑기 — 유리 안의 인형 더미와 집게, 불 켠 머리판 */
const clawMachine=()=>{const C=['#f2b84b','#ee8fa5','#7fc8d9','#c89a63','#8fc97a','#b9a3dc','#f6f0e2'],plush=(x,y,z,m)=>[ball(x,y,z,.085,.08,.08,m,{finish:'fabric',segments:[10,7]}),ball(x,R(y+.1),R(z+.01),.066,.06,.06,m,{finish:'fabric',segments:[10,7]}),...[-1,1].map(s=>ball(R(x+s*.045),R(y+.155),z,.022,.022,.016,m,{finish:'fabric',segments:[6,5]}))];
 return [box(0,.4,0,.95,.8,.9,'#e85f8f',{finish:'gloss',cornerRadius:.03}),plate(0,.36,.455,.6,.3,.014,'#8f2f5a',{finish:'gloss'}),plate(-.2,.3,.465,.26,.22,.012,'#23202a',{finish:'gloss'}),box(.2,.72,.5,.42,.06,.16,'#fbf3ee',{finish:'gloss',cornerRadius:.015}),cyl(.12,.79,.51,.01,.1,'silver',{sides:8}),ball(.12,.85,.51,.03,.03,.03,'#23202a',{segments:[12,8]}),cyl(.3,.76,.51,.032,.03,'#5fd08a',{finish:'glow',sides:14}),
  ...[-1,1].flatMap(a=>[-1,1].map(b=>plate(a*.45,1.3,b*.43,.05,1.0,.05,'#fbf3ee',{finish:'gloss'}))),plate(0,1.3,-.42,.86,1.0,.02,'#f9d8e4',{finish:'satin'}),side(-.445,1.3,0,.012,1.0,.82,'#cfe6ee',{finish:'glass'}),box(0,1.9,0,.97,.24,.92,'#8e5cc9',{finish:'gloss',cornerRadius:.03}),plate(0,1.9,.465,.8,.13,.01,'#fff3b8',{finish:'glow'}),...many(5,i=>[cyl(R(-.3+i*.15),1.9,.474,.035,.01,cycle(['#ee6f8a','#5fb8f0','#f2b84b'],i),{rotate:[HALF,0,0],finish:'glow',sides:14})]),
  ...[[-.28,-.24],[0,-.28],[.28,-.22],[-.24,.04],[.05,.02],[.3,.08],[-.02,.26],[-.3,.28],[.26,.3]].flatMap(([x,z],i)=>plush(x,.9,z,cycle(C,i*2))),...[[-.12,-.1],[.16,-.1],[.1,.14]].flatMap(([x,z],i)=>plush(x,1.06,z,cycle(C,i*3+1))),
  tube([[0,1.78,.02],[0,1.5,.02]],.012,'silver'),cyl(0,1.48,.02,.05,.07,'silver',{finish:'chrome',sides:16}),...[0,1,2].map(i=>{const a=i*PI*2/3+.5;return tube([[0,1.45,.02],[R(Math.cos(a)*.1),1.38,R(.02+Math.sin(a)*.1)],[R(Math.cos(a)*.05),1.28,R(.02+Math.sin(a)*.05)]],.011,'silver',{finish:'chrome'});})];};
/** VR 자리 — 바닥의 빛나는 원과 발자국 */
const vrPad=()=>[ext('y',oval(.95,.95,0,0,40),.006,'#2f2a4a',{at:.003,finish:'matte'}),...[[.9,.84,'#6fd0ff'],[.6,.57,'#b98cff']].map(([a,b,m])=>pierced('y',oval(a,a,0,0,40),[oval(b,b,0,0,40)],.003,m,{at:.0075,finish:'glow'})),...[-.13,.13].map(x=>ext('y',oval(.055,.14,x,0,16),.003,'#f2f6ff',{at:.0075,finish:'glow'})),...[0,1,2,3].map(i=>{const a=i*HALF;return ext('y',[[-.06,.68],[.06,.68],[0,.78]].map(([u,v])=>[R(u*Math.cos(a)-v*Math.sin(a)),R(u*Math.sin(a)+v*Math.cos(a))]),.003,'#6fd0ff',{at:.0075,finish:'glow'});})];
/** VR 기둥 — 움직임을 읽는 센서와 헤드셋 걸이 */
const vrPole=()=>[flat(0,.02,0,.4,.04,.4,'#23202a',{finish:'paint'}),box(0,.98,0,.1,1.9,.1,'#2f2a4a',{finish:'gloss',cornerRadius:.02}),plate(0,.98,.052,.02,1.7,.004,'#6fd0ff',{finish:'glow'}),box(0,1.98,.06,.3,.1,.14,'#23202a',{finish:'gloss',cornerRadius:.03}),...[-.08,.08].map(x=>cyl(x,1.98,.135,.028,.012,'#b98cff',{rotate:[HALF,0,0],finish:'glow',sides:14}))];
/** 운전 게임 책상 — 앞 가장자리에 운전대, 아래에 발판. 위에 화면을 둔다. 앉는 사람이 +Z */
const raceDesk=()=>[surface(slab(0,.7,-.1,1.05,.04,.5,'#23202a',{r:.03,finish:'gloss'})),...[-1,1].map(s=>tube([[s*.46,.69,.06],[s*.46,.03,.2],[s*.46,.03,-.3],[s*.46,.69,-.28]],.022,'#d9473a',{bend:.05,finish:'paint'})),tube([[-.46,.3,-.29],[.46,.3,-.29]],.018,'#d9473a',{finish:'paint'}),box(0,.77,.12,.18,.12,.14,'#2f2a35',{finish:'satin',cornerRadius:.02}),tube([[0,.79,.17],[0,.83,.25]],.02,'silver'),{shape:'torus',position:[0,.86,.27],size:[.17,.17,.12],material:'#15101a',rotate:[.35,0,0]},box(0,.86,.27,.28,.035,.02,'#d9473a',{finish:'gloss',cornerRadius:.008,rotate:[.35,0,0]}),box(0,.05,-.02,.5,.04,.3,'#2f2a35',{finish:'paint',rotate:[.25,0,0]}),...[-.13,0,.13].map(x=>box(x,.13,-.06,.07,.13,.02,'silver',{finish:'chrome',rotate:[-.5,0,0]}))];
/** 버킷 시트 — 경주차 좌석. 앉는 높이 0.42 */
const raceSeat=()=>[...[-.22,.22].map(x=>tube([[x,.028,.3],[x,.028,-.34],[x,.2,-.3]],.022,'#d9473a',{finish:'paint',bend:.05})),...[-.24,.2].map(z=>tube([[-.22,.03,z],[.22,.03,z]],.018,'#d9473a',{finish:'paint'})),box(0,.24,-.02,.5,.18,.5,'#23202a',{finish:'satin',cornerRadius:.04}),surface(soft(0,.37,0,.42,.1,.48,'#2f2a35',{radius:.04,finish:'fabric'})),...[-1,1].map(s=>soft(s*.24,.4,-.02,.08,.18,.5,'#d9473a',{radius:.038,finish:'leather'})),soft(0,.8,-.27,.46,.76,.12,'#23202a',{radius:.05,finish:'fabric',rotate:[-.18,0,0]}),...[-1,1].map(s=>soft(s*.22,.82,-.22,.09,.56,.14,'#d9473a',{radius:.04,finish:'leather',rotate:[-.18,0,0]})),plate(0,.86,-.2,.14,.5,.01,'#f7f3ea',{rotate:[-.18,0,0]})];
/** 게임 패드 네온 */
const padNeon=()=>[tube(smooth([[-.5,.12],[-.56,.4],[-.4,.62],[-.15,.56],[.15,.56],[.4,.62],[.56,.4],[.5,.12],[.36,.08],[.2,.28],[-.2,.28],[-.36,.08]],3).map(([x,y])=>[x,y,.04]),.022,'#6fd0ff',{closed:true,finish:'glow',bend:.02}),plate(-.3,.44,.04,.16,.04,.03,'#ff6fb5',{finish:'glow'}),plate(-.3,.44,.04,.04,.16,.03,'#ff6fb5',{finish:'glow'}),...[[.3,.51,'#f2d25a'],[.3,.37,'#5fd08a'],[.23,.44,'#ff6fb5'],[.37,.44,'#b98cff']].map(([x,y,c])=>cyl(x,y,.04,.03,.03,c,{rotate:[HALF,0,0],finish:'glow',sides:14})),plate(0,.03,.012,.12,.04,.02,'#23202a'),ext('z',[[.86,.66],[.68,.34],[.8,.34],[.72,.04],[.96,.42],[.83,.42],[.96,.66]],.03,'#f2d25a',{at:.04,finish:'glow'})];

// ── 볼링 ──
/** 볼링 레인 셋 — 널결 · 화살표 · 파울 선, 사이의 거터. 핀 쪽이 −Z */
const LANES=[-1.32,0,1.32];
const bowlLanes=()=>[flat(0,.002,0,4.1,.004,3.9,'#3a3a44',{finish:'matte'}),...LANES.flatMap(x=>[flat(x,.005,0,1.06,.004,3.88,'#e0b980',{finish:'wood'}),...[-.42,-.3,-.18,-.06,.06,.18,.3,.42].map(u=>flat(R(x+u),.0075,0,.006,.001,3.88,'#b98d58')),...[[0,.5],[-.14,.64],[.14,.64],[-.28,.78],[.28,.78]].map(([u,z])=>ext('y',[[0,-.13],[.045,.06],[-.045,.06]].map(([a,b])=>[R(x+u+a),R(z+b)]),.002,'#7a3b24',{at:.0085})),flat(x,.0085,1.62,1.06,.002,.05,'#c9303f'),...many(5,i=>[ext('y',oval(.022,.022,R(x-.3+i*.15),1.3,10),.002,'#5b4433',{at:.0085})])]),...[-1.98,-.66,.66,1.98].map(x=>flat(x,.006,0,.13,.004,3.88,'#6f7f94',{finish:'gloss'}))];
/** 볼링 핀 한 개 */
const pin=(x,z)=>[lathe(x,.03,z,[[.028,0],[.06,.12],[.054,.18],[.026,.29],[.036,.36],[0,.41]],'#fdfcf8',{finish:'gloss'}),cyl(x,.33,z,.029,.03,'#c9303f',{sides:12,finish:'gloss'})];
/** 핀 자리 — 세 레인의 열 핀씩, 양옆 벽과 색 가림판. 위 벽에 화면을 건다 */
const bowlPins=()=>[plate(0,.5,-.36,4.1,1.0,.05,'#1f2030',{finish:'matte'}),...[-2.0,-.66,.66,2.0].map(x=>plate(x,.5,0,.1,1.0,.72,'#2f3048',{finish:'satin'})),box(0,.79,.31,4.12,.36,.12,'#3f3f8f',{finish:'gloss',cornerRadius:.01}),plate(0,.62,.376,4.1,.025,.01,'#6fd0ff',{finish:'glow'}),plate(0,.96,.376,4.1,.02,.01,'#ff6fb5',{finish:'glow'}),flat(0,.985,0,4.1,.03,.76,'#2a2b40',{finish:'satin'}),...LANES.flatMap((x,i)=>[flat(x,.012,0,1.06,.024,.66,'#caa06a',{finish:'wood'}),plate(x,.8,-.33,1.1,.1,.02,'#fff3d2',{finish:'glow'}),
  ext('z',move([[-.06,-.5],[-.13,-.22],[-.1,.08],[-.05,.2],[-.08,.34],[0,.48],[.08,.34],[.05,.2],[.1,.08],[.13,-.22],[.06,-.5]],x,.79,.3),.012,'#fdfcf8',{at:.376,finish:'glow'}),...[-1,1].map(s=>cyl(R(x+s*.24),.79,.378,.06,.012,cycle(['#f2b84b','#5fd0c0','#ff6fb5'],i),{rotate:[HALF,0,0],finish:'glow',sides:18})),
  ...pin(x,.2),...[-.1,.1].flatMap(u=>pin(R(x+u),.06)),...[-.2,0,.2].flatMap(u=>pin(R(x+u),-.08)),line([-.3,-.1,.1,.3].map(u=>R(x+u)),.03,-.22,[[-.028,0],[-.058,.11],[-.053,.17],[-.025,.27],[-.034,.34],[0,.4],[.034,.34],[.025,.27],[.053,.17],[.058,.11],[.028,0]],.09,'#fdfcf8',{finish:'gloss'})])];
const BOWLS=['#c9303f','#3f6fc9','#f2b84b','#2f8f7a','#7a4fae','#e8703f','#23282c','#ee6f8a'];
const bowl=(x,y,z,i,r=.108)=>ball(x,y,z,r,r,r,cycle(BOWLS,i),{finish:'gloss'});
/** 공 돌려받는 자리 — 두 줄 받침 위의 공, 가운데 덮개 */
const bowlReturn=()=>[box(0,.2,0,.5,.36,1.5,'#2f3048',{finish:'gloss',cornerRadius:.05}),box(0,.02,0,.44,.04,1.4,'#1f2030'),plate(0,.2,.752,.42,.2,.006,'#6fd0ff',{finish:'glow'}),...[-1,1].map(s=>tube([[s*.24,.43,-.66],[s*.24,.43,.66]],.016,'silver',{finish:'chrome'})),...[-.68,.68].map(z=>tube([[-.24,.43,z],[-.24,.3,z],[.24,.3,z],[.24,.43,z]],.014,'silver',{finish:'chrome'})),soft(0,.48,-.02,.5,.24,.42,'#3f3f8f',{radius:.1,finish:'gloss'}),...[[-.13,-.52],[.12,-.48],[-.12,-.3],[-.13,.32],[.12,.3],[.0,.54]].map(([x,z],i)=>bowl(x,.5,z,i)),cyl(0,.61,-.02,.04,.02,'#5fd08a',{finish:'glow',sides:14})];
/** 하우스볼 받침대 — 두 단에 색색의 공 */
const bowlRack=()=>[...[-.86,.86].map(x=>ext('x',[[-.24,0],[-.24,.96],[-.1,.96],[.24,.42],[.24,0]],.05,'#2f3048',{at:x,finish:'satin'})),...[[.62,-.1],[.3,.1]].flatMap(([y,z],r)=>[flat(0,R(y-.03),z,1.7,.03,.24,'#3f3f8f',{finish:'gloss'}),tube([[-.84,R(y+.07),R(z+.13)],[.84,R(y+.07),R(z+.13)]],.012,'silver',{finish:'chrome'}),...many(7,i=>[bowl(R(-.72+i*.24),R(y+.095),z,i*3+r)])]),plate(0,.84,-.21,1.68,.2,.02,'#3f3f8f',{finish:'gloss'})];

// ── 당구 ──
/** 포켓볼 당구대 — 초록 천, 여섯 주머니, 모인 색 공과 흰 공. 길이가 x 방향 */
const poolTable=()=>{const L=2.6,D=1.44,y=.82,balls=['#f2c02f','#2f5fb0','#d9402f','#5a3f9a','#e8703f','#2f7f4f','#8a2f3a','#23282c','#f2c02f','#2f5fb0'];return [flat(0,.72,0,L-.1,.16,D-.1,'#5b3a26',{finish:'wood'}),surface(flat(0,.79,0,L-.2,.05,D-.2,'#1f7f5c',{finish:'fabric'})),...[-1,1].flatMap(s=>[box(0,.81,R(s*(D/2-.07)),L-.02,.11,.14,'#7a4e33',{finish:'wood',cornerRadius:.02}),box(R(s*(L/2-.07)),.81,0,.14,.11,D-.02,'#7a4e33',{finish:'wood',cornerRadius:.02}),...[-.63,.63].map(x=>flat(x,.84,R(s*(D/2-.165)),1.08,.03,.05,'#2a9068',{finish:'fabric'})),flat(R(s*(L/2-.165)),.84,0,.05,.03,1.0,'#2a9068',{finish:'fabric'})]),
 ...[-1,0,1].flatMap(a=>[-1,1].map(b=>cyl(R(a*(L/2-.13)),.845,R(b*(D/2-(a?.13:.09))),.066,.05,'#15110f',{finish:'matte',sides:20}))),...[-.95,-.63,-.32,.32,.63,.95].flatMap(x=>[-1,1].map(s=>flat(x,.867,R(s*(D/2-.06)),.03,.004,.03,'#f7ead0'))),...[-1,1].flatMap(a=>[-1,1].flatMap(b=>[cyl(R(a*(L/2-.28)),.36,R(b*(D/2-.24)),.075,.6,'#5b3a26',{top:1.35,finish:'wood',sides:24}),cyl(R(a*(L/2-.28)),.03,R(b*(D/2-.24)),.095,.06,'#3a2618',{sides:24})])),
 // 공 — 오른쪽에 모인 열 개, 흩어진 셋과 흰 공
 ...[0,1,2,3].flatMap(r=>many(r+1,i=>[ball(R(.42+r*.062),R(y+.028),R((i-r/2)*.072),.034,.034,.034,balls[(r*(r+1)/2+i)%10],{finish:'gloss',segments:[14,10]})])),...[[-.35,.28,'#f2c02f'],[-.1,-.36,'#d9402f'],[.95,.38,'#2f5fb0'],[-.62,.0,'#fdfcf6']].map(([x,z,m])=>ball(x,R(y+.028),z,.036,.036,.036,m,{finish:'gloss',segments:[14,10]}))];};
/** 큐 걸이 — 큐 여덟 자루와 삼각틀, 초크 */
const cueRack=()=>[plate(0,.8,.02,1.2,1.6,.04,'#6b4630',{finish:'wood'}),...[.24,1.18].map(y=>box(0,y,.08,1.12,.07,.1,'#8a5f42',{finish:'wood',cornerRadius:.01})),...many(7,i=>{const x=R(-.45+i*.125);return [cyl(x,.84,.105,.009,1.32,'#e0b980',{sides:10,top:.6}),cyl(x,.42,.105,.015,.46,cycle(['#23282c','#8a2f3a','#2f4a6e'],i),{sides:10}),cyl(x,.62,.105,.0155,.03,'#f7f3ea',{sides:10})];}),tube([[.36,1.3,.1],[.54,1.3,.1],[.45,1.46,.1]],.012,'#23282c',{closed:true,bend:.02}),...[-.4,-.28].map(x=>box(x,1.24,.09,.05,.05,.05,'#3f8fd0',{cornerRadius:.004}))];
/** 점수판 — 색 구슬 두 줄과 숫자 창 */
const poolScore=()=>[plate(0,.36,.02,1.5,.72,.04,'#5b3a26',{finish:'wood'}),plate(0,.36,.042,1.38,.6,.006,'#1f5f48',{finish:'fabric'}),...[[.48,'#f7f3ea'],[.3,'#f2c02f']].flatMap(([y,m])=>[tube([[-.66,y,.07],[.2,y,.07]],.006,'silver'),...many(12,i=>[ball(R(-.6+i*.062+(i>7?.09:0)),y,.07,.028,.034,.028,m,{finish:'gloss',segments:[10,8]})])]),...[[.48,'#ff6a4a'],[.3,'#ffd76a']].flatMap(([y,c])=>[plate(.45,y,.05,.34,.14,.012,'#15110f',{finish:'gloss'}),...[-.07,.07].map(u=>plate(R(.45+u),y,.058,.08,.1,.004,c,{finish:'glow'}))]),plate(0,.13,.05,1.2,.05,.012,'#8a5f42',{finish:'wood'})];

// ── 파티룸 ──
const PARTY=['#ee6f8a','#f2b84b','#5fb8d9','#8fc97a','#b98cd9'];
/** 고깔모자 */
const cone=(x,y,z,m,k=1)=>[cyl(x,R(y+.1*k),z,R(.06*k),R(.2*k),m,{top:.05,sides:20,finish:'satin'}),ball(x,R(y+.21*k),z,R(.022*k),R(.022*k),R(.022*k),'#ffffff',{segments:[8,6]})];
/** 생일상 — 낮은 어린이 식탁 위의 두 단 케이크와 촛불, 과자 접시와 음료, 고깔모자 */
const partyTable=()=>{const y=.52;return [surface(slab(0,.5,0,2.3,.035,.9,'#fdf3e3',{r:.05,finish:'fabric'})),...[-1,1].map(s=>plate(0,.42,s*.447,2.24,.14,.012,'#f7c3cf',{finish:'fabric'})),...[-1,1].map(s=>side(s*1.147,.42,0,.012,.14,.84,'#f7c3cf',{finish:'fabric'})),...[-1,1].flatMap(a=>[-1,1].map(b=>cyl(a*1.02,.24,b*.34,.03,.48,'#f7f3ea',{sides:14}))),
 // 케이크
 disc(0,y+.01,0,.24,.02,'#ffffff',{finish:'gloss'}),cyl(0,y+.09,0,.2,.14,'#ee8fa5',{finish:'satin'}),cyl(0,y+.165,0,.205,.02,'#fffaf0',{finish:'satin'}),cyl(0,y+.235,0,.135,.13,'#fff3dc',{finish:'satin'}),cyl(0,y+.305,0,.14,.018,'#ee6f8a',{finish:'satin'}),...many(8,i=>[ball(R(Math.cos(i*PI/4)*.17),y+.185,R(Math.sin(i*PI/4)*.17),.024,.02,.024,i%2?'#d9303f':'#fffaf0',{segments:[8,6],finish:'gloss'})]),...many(5,i=>{const a=i*PI*2/5,x=R(Math.cos(a)*.08),z=R(Math.sin(a)*.08);return [cyl(x,y+.36,z,.009,.1,cycle(PARTY,i),{sides:8}),ball(x,y+.43,z,.013,.024,.013,'#ffb93a',{finish:'glow',segments:[8,6]})];}),
 ...[[-.82,.22],[-.4,-.24],[.42,.24],[.84,-.2],[-.86,-.22],[.88,.22]].flatMap(([x,z],i)=>[disc(x,y+.008,z,.12,.014,cycle(PARTY,i),{finish:'gloss'}),...many(4,k=>[ball(R(x+Math.cos(k*1.6)*.05),y+.035,R(z+Math.sin(k*1.6)*.05),.03,.022,.026,cycle(['#e8b25a','#8a5a3a','#ee8fa5','#f6e6a8'],k+i),{segments:[8,6]})])]),...[[-.62,.3,0],[-.2,-.32,1],[.62,-.3,2],[.22,.33,3]].flatMap(([x,z,i])=>[cyl(x,y+.055,z,.034,.1,cycle(PARTY,i),{top:1.2,sides:14,finish:'gloss'}),cyl(R(x+.01),y+.14,z,.005,.1,'#ffffff',{sides:6})]),...cone(-.62,y,-.05,'#5fb8d9'),...cone(.6,y,.02,'#f2b84b'),...cone(.98,y,.0,'#ee6f8a')];};
/** 세모 깃발 줄 — 늘어진 줄에 색색의 깃발. 폭 w */
const pennants=(w=4.4,sag=.34,n=15)=>{const at=t=>[R(-w/2+t*w),R(.72-sag*4*t*(1-t)),.03];return [tube(many(17,i=>[at(i/16)]),.007,'#fffaf0',{bend:.05}),...many(n,i=>{const [x,y]=at((i+.5)/n),slope=-(sag*4*(1-2*(i+.5)/n))/w;return [{...ext('z',[[-.105,0],[.105,0],[0,-.27]],.012,cycle(PARTY,i),{finish:'fabric'}),position:[x,R(y-.135),.035],rotate:[0,0,Math.atan(slope)]}];}),...[-1,1].map(s=>ball(R(s*w/2),.72,.03,.035,.035,.03,'#f2b84b',{finish:'gloss',segments:[10,8]}))];};
/** 리본을 묶은 선물 상자 더미 */
const gifts=()=>[[-.24,0,.02,.46,.34,.42,'#5fb8d9','#fffaf0'],[.24,0,.06,.36,.26,.36,'#ee6f8a','#f2b84b'],[-.2,.34,.0,.32,.24,.3,'#f2b84b','#ee6f8a'],[.26,.26,.05,.26,.2,.24,'#8fc97a','#fffaf0']].flatMap(([x,y,z,w,h,d,m,r])=>[box(x,R(y+h/2),z,w,h,d,m,{finish:'gloss',cornerRadius:.012}),box(x,R(y+h/2),z,.05,R(h+.008),R(d+.008),r,{finish:'satin',cornerRadius:.003}),box(x,R(y+h/2),z,R(w+.008),R(h+.006),.05,r,{finish:'satin',cornerRadius:.003}),...[-1,1].map(s=>ball(R(x+s*.055),R(y+h+.03),z,.06,.032,.035,r,{finish:'satin',rotate:[0,0,s*.4],segments:[10,7]}))]);

// ── 예식 ──
const PETAL=['#fbf3ee','#f6d3da','#f1b6c4','#fbf6ea','#e9a3b5'],GREENS='#7f9f6a';
/** 꽃 뭉치 — (x, y, z) 둘레 반지름 r 안에 n 송이, 사이로 잎 */
const blooms=(x,y,z,r,n,colors=PETAL,seed=1,k=1)=>{let s=seed*7919+13;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);return many(n,i=>{const a=i*2.4,q=Math.sqrt((i+.5)/n)*r,h=(1-q/r*q/r)*r*.7;return [i%5===4?ball(R(x+Math.cos(a)*q*1.1),R(y+h*.6),R(z+Math.sin(a)*q),R(.075*k),R(.03*k),R(.05*k),GREENS,{finish:'leaf',segments:[7,5],rotate:[rnd(),a,0]}):ball(R(x+Math.cos(a)*q),R(y+h),R(z+Math.sin(a)*q),R(.06*k*(.8+rnd()*.4)),R(.05*k),R(.06*k*(.8+rnd()*.4)),cycle(colors,i+seed),{finish:'fabric',segments:[8,6]})];});};
/** 꽃 아치 — 금빛 둥근 틀을 따라 희고 분홍인 꽃이 피어오른다 */
const flowerArch=()=>{const rad=1.2,cy=1.12,pts=arc(0,cy,rad,-22,202,16),out=[tube([[pts[0][0],0,0],...pts.map(([x,y])=>[x,y,0]),[pts.at(-1)[0],0,0]],.03,'#d9b56a',{bend:.1,finish:'chrome'}),...[-1,1].map(s=>disc(R(s*pts[0][0]),.02,0,.2,.04,'#d9b56a',{finish:'chrome'}))];
 for(const [i,[x,y]]of pts.entries()){const thick=[1.25,1.15,.95,.8,.6,.45,.4,.4,.45,.55,.7,.85,1.0,1.1,1.2,1.3,1.3][i],n=thick>.9?4:thick>.5?3:2;for(let k=0;k<n;k++){const a=i*1.7+k*2.1;out.push(ball(R(x+Math.cos(a)*.1*thick),R(y+Math.sin(a)*.1*thick),R(.05+((k+i)%3)*.05*thick),R(.12*thick),R(.1*thick),R(.1*thick),cycle(PETAL,i+k*2),{finish:'fabric',segments:[9,7]}));}out.push(ball(R(x+.09*thick),R(y-.07),-.04,R(.13*thick),.05,.07,GREENS,{finish:'leaf',segments:[7,5],rotate:[0,i,.5]}));}
 for(const s of [-1,1])out.push(...blooms(R(s*1.12),.1,.12,.3,9,PETAL,s+3,1.35));return out;};
/** 버진로드 옆 꽃 기둥 — 금빛 받침 위의 둥근 꽃다발 */
const aislePost=()=>[disc(0,.015,0,.15,.03,'#d9b56a',{finish:'chrome'}),cyl(0,.42,0,.016,.8,'#d9b56a',{finish:'chrome',sides:14}),lathe(0,.8,0,[[0,0],[.05,0],[.1,.09],[.08,.1],[0,.08]],'#d9b56a',{finish:'chrome'}),...blooms(0,.92,0,.2,13,PETAL,2,1.15),ball(0,.86,0,.15,.08,.15,GREENS,{finish:'leaf',segments:[10,6]})];
/** 버진로드 — 흰 길 위에 흩뿌린 꽃잎 */
const aisle=()=>[flat(0,.003,0,1.35,.006,4.6,'#fdfaf4',{finish:'satin'}),...[-1,1].map(s=>flat(R(s*.64),.0068,0,.035,.002,4.6,'#dcc489',{finish:'satin'})),...many(26,i=>{const z=R(-2.15+i*.17),x=R(((i*37)%17/17-.5)*1.05);return [ext('y',oval(.035,.022,x,z,8),.003,cycle(['#f1b6c4','#e9a3b5','#f6d3da'],i),{at:.0085,finish:'satin'})];})];
/** 리본을 묶은 하객 의자 — 앉는 높이 0.46 */
const weddingChair=()=>[...[-1,1].flatMap(a=>[-1,1].map(b=>cyl(a*.19,b>0?.22:.47,b*.19,.013,b>0?.44:.94,'#e6cf98',{finish:'satin',sides:10}))),surface(soft(0,.44,.0,.44,.06,.43,'#fdfaf4',{radius:.026,crown:.008,finish:'fabric'})),box(0,.9,-.19,.4,.05,.02,'#e6cf98',{finish:'satin',cornerRadius:.008}),box(0,.7,-.19,.42,.3,.03,'#fdfaf4',{finish:'fabric',cornerRadius:.012}),box(0,.66,-.215,.44,.1,.03,'#f1c3cd',{finish:'satin',cornerRadius:.012}),...[-1,1].map(s=>ball(s*.055,.66,-.24,.06,.04,.022,'#f1c3cd',{finish:'satin',segments:[8,6]})),...[-1,1].map(s=>box(s*.04,.5,-.24,.05,.24,.012,'#f1c3cd',{finish:'satin',rotate:[0,0,s*.14]}))];
/** 네 단 웨딩 케이크 — 천을 씌운 둥근 탁자 위 */
const weddingCake=()=>[lathe(0,0,0,[[0,0],[.44,0],[.42,.3],[.39,.72],[0,.72]],'#fdfaf4',{finish:'fabric'}),disc(0,.735,0,.4,.03,'#fdfaf4',{finish:'fabric'}),...[[.86,.26,.2],[1.06,.2,.18],[1.24,.145,.16],[1.4,.095,.14]].flatMap(([y,r,h],i)=>[cyl(0,y,0,r,h,'#fffdf8',{finish:'satin'}),{shape:'torus',position:[0,R(y-h/2+.012),0],size:[R(r*1.02),R(r*1.02),.03],material:'#e6cf98',rotate:[HALF,0,0]}]),...many(16,i=>{const t=i/15,a=t*5.2,r=.25-t*.15,y=.86+t*.56;return [ball(R(Math.cos(a)*r),R(y+.03),R(Math.sin(a)*r),.04,.034,.04,cycle(['#f1b6c4','#fbf3ee','#e9a3b5'],i),{finish:'fabric',segments:[8,6]})];}),...[-.028,.028].map((x,i)=>cyl(x,1.53,0,.02,.12,i?'#2b3038':'#ffffff',{top:.5,sides:12})),...[-.028,.028].map(x=>ball(x,1.61,0,.017,.02,.017,'#e2bea3',{segments:[8,6]})),...blooms(-.2,.76,.24,.11,6,PETAL,5,.9)];
/** 신부 소파 — 누빈 흰 등받이와 금빛 다리, 가운데 자리에는 앉은 신부의 드레스 자락이 바닥까지 펼쳐진다 */
const brideSofa=()=>[...[-1,1].flatMap(a=>[-1,1].map(b=>cyl(a*1.0,.08,b*.32-.16,.022,.16,'#d9b56a',{top:1.5,finish:'chrome',sides:12}))),box(0,.23,-.16,2.24,.16,.82,'#f3ece4',{finish:'fabric',cornerRadius:.04}),...[-.72,0,.72].map(x=>surface(soft(x,.4,-.1,.71,.2,.7,'#fbf6f0',{radius:.05,crown:.01,finish:'fabric'}))),
 ext('z',[[-1.14,.4],[-1.14,.86],...arc(-.86,.86,.28,180,90,5),...arc(0,.62,.72,115,65,8),...arc(.86,.86,.28,90,0,5),[1.14,.4]].map(q=>q.map(R)),.16,'#f6efe8',{at:-.5,bevel:.03,finish:'fabric'}),...[-1,1].map(s=>soft(s*1.08,.52,-.14,.16,.3,.76,'#f6efe8',{radius:.07,finish:'fabric'})),...many(9,i=>[ball(R(-.88+i*.22),R(.82+(i%2)*.12),-.415,.018,.018,.012,'#d9b56a',{finish:'chrome',segments:[8,6]})]),
 // 드레스 자락 — 허리에서 바닥으로 퍼지는 겹 치마와 앞으로 끌리는 자락
 lathe(0,.02,.32,[[0,0],[.82,0],[.8,.05],[.66,.24],[.48,.42],[.3,.56],[.2,.64],[0,.66]],'#fdfbf7',{finish:'fabric'}),lathe(0,.0,.42,[[0,0],[.94,0],[.93,.035],[.8,.13],[.6,.22],[0,.3]],'#f7f1ea',{finish:'fabric'}),...many(9,i=>{const a=(-70+i*17.5)*PI/180;return [tube([[R(Math.sin(a)*.3),.57,R(.32+Math.cos(a)*.3)],[R(Math.sin(a)*.6),.3,R(.34+Math.cos(a)*.6)],[R(Math.sin(a)*.86),.045,R(.4+Math.cos(a)*.86)]],.014,'#efe6dc',{bend:.2,finish:'fabric'})];}),...blooms(-.98,.52,-.12,.13,7,PETAL,4,.9)];
/** 꽃을 두른 대기실 배경 — 늘어뜨린 흰 천과 금빛 고리, 양 모서리의 꽃 */
const brideWall=()=>{const W=3.6;return [plate(0,1.14,.012,W,2.28,.02,'#f8efe9',{finish:'satin'}),...[-1,1].map(s=>pleats(s<0?-W/2+.04:.92,s<0?-.92:W/2-.04,.07,.03,.15,.02,2.24,'#fdfaf6',{finish:'fabric'})),{shape:'torus',position:[0,1.42,.05],size:[.86,.86,.12],material:'#d9b56a'},...many(26,i=>{const a=(200+i*7.2)*PI/180,q=.72+(i%3)*.06;return [ball(R(Math.cos(a)*q),R(1.42+Math.sin(a)*q),R(.09+i%2*.04),R(.075+i%4*.012),R(.065+i%3*.01),.05,i%6===5?GREENS:cycle(PETAL,i),{finish:'fabric',segments:[8,6]})];}),
 ...[-1,1].flatMap(s=>many(12,i=>{const t=i/11,x=s*(W/2-.12-t*.62),y=2.2-Math.pow(1-t,1.6)*.75;return [ball(R(x),R(y),R(.13+i%2*.03),.085,.075,.05,i%5===4?GREENS:cycle(PETAL,i+2),{finish:'fabric',segments:[8,6]})];}))];};
/** 큰 꽃 화병 — 흰 기둥 위에 부풀어 오른 꽃 */
const flowerColumn=()=>[box(0,.38,0,.34,.76,.34,'#fbf6f0',{finish:'satin',cornerRadius:.015}),lathe(0,.76,0,[[0,0],[.07,0],[.12,.12],[.1,.26],[.12,.3],[0,.28]],'#f3e6da',{finish:'ceramic'}),...blooms(0,1.12,0,.34,22,PETAL,7,1.5),...many(6,i=>{const a=i*1.05;return [ball(R(Math.cos(a)*.3),1.06,R(Math.sin(a)*.3),.13,.04,.07,GREENS,{finish:'leaf',segments:[8,5],rotate:[0,-a,-.5]})];})];
/** 드레스 행거 — 흰 드레스 셋과 턱시도 */
const gownRack=()=>{const gown=(x,k)=>[tube([[x-.12,1.6,0],[x,1.68,0],[x+.12,1.6,0]],.008,'#d9b56a'),lathe(x,.12,0,[[0,0],[.27*k,0],[.24*k,.3],[.13,.86],[.1,.98],[.12,1.2],[.1,1.42],[0,1.44]],'#fdfbf7',{finish:'fabric'}),box(x,1.08,0,.23,.03,.2,'#e6cf98',{finish:'satin',cornerRadius:.01})];return [...[-1,1].flatMap(s=>[tube([[s*.86,1.74,0],[s*.86,.06,0]],.018,'#d9b56a',{finish:'chrome'}),tube([[s*.86,.02,-.26],[s*.86,.02,.26]],.02,'#d9b56a',{finish:'chrome'})]),tube([[-.86,1.74,0],[.86,1.74,0]],.018,'#d9b56a',{finish:'chrome'}),tube([[-.86,.04,0],[.86,.04,0]],.014,'#d9b56a',{finish:'chrome'}),...gown(-.55,1),...gown(-.02,.95),tube([[.38,1.6,0],[.52,1.68,0],[.66,1.6,0]],.008,'#5b4433'),box(.52,1.22,0,.4,.74,.16,'#2b3038',{finish:'fabric',cornerRadius:.05}),ext('z',[[.42,1.56],[.62,1.56],[.52,1.2]],.01,'#ffffff',{at:.083}),box(.52,1.5,.092,.09,.035,.02,'#1a1d22',{cornerRadius:.01}),box(.52,.62,0,.3,.6,.12,'#2b3038',{finish:'fabric',cornerRadius:.04})];};

// ── 장례 ──
const MUM=['#fdfcf7','#f8f6ea','#ffffff','#f3efdc'];
/** 국화 한 줄 — 물결 따라 늘어선 흰 송이 */
const mums=(n,W,y,z,wave,r,seed)=>many(n,i=>{const t=i/(n-1),x=(t-.5)*W;return [ball(R(x),R(y+Math.sin(t*PI*2)*wave),R(z+(i%2)*.03),r,R(r*.82),r,cycle(MUM,i+seed),{finish:'fabric',segments:[9,6]})];});
/** 빈소 제단 — 검은 띠를 두른 영정과 흰 국화 단, 촛불. 앞은 향로와 제물을 둔 상 */
const altar=()=>{const W=3.6;return [plate(0,1.05,-.5,W,2.1,.05,'#e9e6df',{finish:'satin'}),...[-1,1].map(s=>plate(s*(W/2-.05),1.05,-.46,.1,2.1,.1,'#7a6a58',{finish:'wood'})),plate(0,2.07,-.46,W,.08,.1,'#7a6a58',{finish:'wood'}),
 // 단 — 초록 잎 바탕 위에 국화 네 줄
 box(0,.42,-.26,W-.2,.84,.42,'#5f7a55',{finish:'leaf',cornerRadius:.03}),box(0,.3,.02,W-.2,.58,.3,'#6b8560',{finish:'leaf',cornerRadius:.03}),...mums(15,W-.4,.89,-.26,.03,.125,0),...mums(16,W-.34,.72,.0,.03,.125,1),...mums(16,W-.34,.61,.14,.02,.12,2),...mums(15,W-.4,.36,.22,.03,.12,3),
 // 영정
 box(0,1.42,-.36,.66,.84,.06,'#23211f',{finish:'gloss',cornerRadius:.012}),plate(0,1.42,-.326,.54,.72,.008,'#c3cdd2',{finish:'satin'}),ext('z',[[-.2,1.08],[-.19,1.18],[-.1,1.26],[.1,1.26],[.19,1.18],[.2,1.08]],.006,'#4a5560',{at:-.319,finish:'satin'}),ext('z',[[-.045,1.27],[.045,1.27],[0,1.14]],.006,'#f4f2ec',{at:-.3155}),ext('z',oval(.085,.11,0,1.4,20),.006,'#d8b79c',{at:-.317,finish:'satin'}),ext('z',[...arc(0,1.41,.1,0,180,10),[-.09,1.4],[-.07,1.46],[.07,1.46],[.09,1.4]],.006,'#8f8c84',{at:-.315,finish:'satin'}),
 ...[-1,1].map(s=>box(s*.24,1.77,-.31,.36,.07,.03,'#15181b',{finish:'satin',rotate:[0,0,-s*.5],cornerRadius:.006})),...[-1,1].map(s=>box(s*.375,1.42,-.315,.05,.7,.02,'#15181b',{finish:'satin',cornerRadius:.006})),
 // 촛불
 ...[-1,1].flatMap(s=>[cyl(s*.62,1.08,-.26,.05,.26,'#c9a35a',{finish:'chrome',top:.6}),cyl(s*.62,1.3,-.26,.032,.2,'#fbf8f0',{sides:16}),ball(s*.62,1.44,-.26,.02,.042,.02,'#ffc861',{finish:'glow',segments:[10,8]})]),
 // 상 — 향로 · 과일 · 술잔
 slab(0,.4,.5,1.5,.03,.42,'#5b3a2a',{r:.02,finish:'wood'}),...[-1,1].flatMap(a=>[-1,1].map(b=>cyl(a*.68,.195,R(.5+b*.15),.02,.39,'#5b3a2a',{sides:10,finish:'wood'}))),lathe(0,.415,.5,[[0,0],[.06,0],[.085,.03],[.09,.09],[.075,.1],[0,.09]],'#c9a35a',{finish:'chrome'}),...[-.015,.015].map(x=>cyl(x,.58,.5,.004,.16,'#8a5a3a',{sides:6})),...[-.42,.42].flatMap((x,i)=>[disc(x,.425,.5,.1,.016,'#f4f1e8',{finish:'ceramic'}),...many(4,k=>[ball(R(x+(k<3?Math.cos(k*2.1)*.045:0)),k<3?.465:.525,R(.5+(k<3?Math.sin(k*2.1)*.045:0)),.042,.04,.042,i?'#d9853f':'#c9473a',{finish:'satin',segments:[10,8]})])]),...[-.2,.2].map(x=>cyl(x,.44,.56,.022,.045,'#f4f1e8',{sides:12}))];};
/** 근조 화환 — 세 발 받침에 흰 국화 두 단과 늘어뜨린 띠 */
const wreath=()=>[...[[-.26,.18],[.26,.18],[0,-.24]].map(([x,z])=>tube([[0,1.5,-.04],[x,.003,z]],.016,'#8a6a4c',{finish:'wood'})),cyl(0,1.42,.02,.33,.06,'#6b8560',{rotate:[HALF,0,0],finish:'leaf',sides:28}),cyl(0,.88,.06,.27,.06,'#6b8560',{rotate:[HALF,0,0],finish:'leaf',sides:28}),...many(12,i=>{const a=i/12*PI*2;return [ball(R(Math.cos(a)*.26),R(1.42+Math.sin(a)*.26),.08,.075,.075,.045,cycle(['#fdfcf7','#f8f6ea'],i),{finish:'fabric',segments:[9,6]})];}),...many(6,i=>{const a=i/6*PI*2;return [ball(R(Math.cos(a)*.12),R(1.42+Math.sin(a)*.12),.1,.07,.07,.045,i%2?'#f2e2a0':'#fdfcf7',{finish:'fabric',segments:[9,6]})];}),...many(9,i=>{const a=i/9*PI*2;return [ball(R(Math.cos(a)*.2),R(.88+Math.sin(a)*.2),.12,.07,.07,.045,cycle(['#fdfcf7','#f8f6ea'],i),{finish:'fabric',segments:[9,6]})];}),ball(0,.88,.13,.09,.09,.04,'#f2e2a0',{finish:'fabric',segments:[10,7]}),...[-1,1].flatMap(s=>[box(R(s*.19),.78,.19,.09,1.05,.008,'#fbfaf5',{finish:'satin',rotate:[-.06,0,s*.05],cornerRadius:.002}),...[.98,.82,.66].map(y=>box(R(s*(.19-(y-.78)*.05)),y,R(.199-(y-.78)*.06),.03,.09,.004,'#2b2f33',{finish:'matte'}))])];
/** 절하는 자리 — 테두리를 두른 돗자리 */
const bowMat=()=>[flat(0,.004,0,2.6,.008,1.6,'#d9c9a0',{finish:'fabric'}),...[-1,1].map(s=>flat(0,.0095,R(s*.76),2.6,.003,.08,'#4a5560',{finish:'fabric'})),...[-1,1].map(s=>flat(R(s*1.26),.0095,0,.08,.003,1.44,'#4a5560',{finish:'fabric'})),...many(7,i=>[flat(R(-1.05+i*.35),.0088,0,.008,.0015,1.42,'#c3b083')])];
/** 조문록과 부의함이 놓인 흰 천 탁자 */
const condolenceDesk=()=>[surface(slab(0,.74,0,1.3,.03,.55,'#fbfaf5',{r:.02,finish:'fabric'})),box(0,.37,0,1.28,.74,.53,'#f3f1ea',{finish:'fabric',cornerRadius:.01}),...[-.45,-.15,.15,.45].map(x=>plate(x,.36,.268,.006,.7,.004,'#dedacd')),box(.38,.88,-.04,.34,.25,.24,'#6b4a35',{finish:'wood',cornerRadius:.012}),plate(.38,1.008,-.04,.2,.006,.03,'#23211f'),plate(.38,.88,.083,.16,.13,.006,'#fbfaf5'),...[-.28,-.04].map((x,i)=>box(x,.768,.06,.23,.018,.3,'#fdfcf7',{finish:'matte',rotate:[0,0,i?-.05:.05],cornerRadius:.003})),...many(4,i=>[flat(-.28,.781,R(-.02+i*.05),.16,.002,.008,'#8f969c')]),tube([[.08,.775,.16],[.16,.79,.02]],.007,'#23211f')];
/** 접객실 상 — 흰 종이를 깐 낮은 상에 육개장 · 밥 · 편육 · 떡 · 술. 네 사람 자리 */
const mournTable=()=>{const y=.345,bowlAt=(x,z,r,m,h=.05)=>[cyl(x,R(y+h/2),z,R(r*.62),h,'#fbfaf5',{finish:'ceramic',top:1.6,sides:20}),cyl(x,R(y+h+.001),z,R(r*.86),.006,m,{finish:'satin',sides:20})];return [surface(slab(0,.33,0,1.6,.03,.85,'#fdfcf8',{r:.03,finish:'satin'})),slab(0,.305,0,1.58,.024,.83,'wood',{r:.03,finish:'wood'}),...[-1,1].flatMap(a=>[-1,1].map(b=>box(a*.68,.15,b*.32,.06,.3,.06,'wood',{finish:'wood',cornerRadius:.008}))),
 ...[[-.42,.27],[.42,.27],[-.42,-.27],[.42,-.27]].flatMap(([x,z])=>[...bowlAt(x,z,.1,'#c9402f',.07),...bowlAt(R(x-.21),z,.075,'#fdfbf4',.055),box(R(x+.16),y+.006,z,.02,.008,.2,'silver')]),...bowlAt(-.62,.0,.085,'#c9553a'),slab(-.2,y+.008,0,.3,.014,.18,'#fbfaf5',{r:.03}),...many(6,i=>[box(R(-.31+i*.045),y+.024,0,.05,.02,.13,'#e0b7a6',{finish:'satin',cornerRadius:.006,rotate:[0,0,.35]})]),slab(.2,y+.008,.0,.28,.014,.18,'#fbfaf5',{r:.03}),...many(6,i=>[box(R(.11+(i%3)*.085),y+.03,R(-.04+(i>2?.08:0)),.07,.035,.06,i%2?'#f6efe0':'#8f6a4f',{finish:'satin',cornerRadius:.012})]),...bowlAt(.62,.02,.08,'#7f9f5a'),...soju(.0,y,-.24),...soju(.09,y,.24),...many(3,i=>[cyl(R(-.08+i*.07),y+.04,-.36,.026,.075,'#dfe9ec',{sides:12,finish:'gloss'})])];};
/** 벗어 둔 검은 구두가 놓인 신발장 */
const mournShoes=()=>{const shoe=(x,y,z)=>[ext('x',smooth([[-.13,0],[.13,0],[.135,.03],[.06,.055],[.0,.085],[-.1,.09],[-.135,.05]],3).map(([a,b])=>[R(z+a),R(y+b)]),.085,'#202327',{at:x,bevel:.012,finish:'gloss'}),ext('y',oval(.03,.05,x,R(z-.06),14),.004,'#4a4038',{at:R(y+.0885)})];return [...[-1,1].map(s=>side(s*.79,.42,0,.03,.84,.34,'wood',{finish:'wood'})),...[.06,.32,.58,.83].map(y=>flat(0,y,0,1.58,.024,.34,'wood',{finish:'wood'})),plate(0,.44,-.165,1.56,.8,.012,'wood',{finish:'wood',tone:-.15}),...[.072,.332,.592].flatMap((y,r)=>[-.66,-.52,-.26,-.12,.14,.28,.54,.68].filter((_,i)=>!(r===1&&i>5)&&!(r===2&&i<2)).flatMap(x=>shoe(R(x-.02),y,.02)))];};
/** 봉안 벽 — 불 켠 유리 칸마다 유골함과 사진, 작은 꽃 */
const nicheWall=()=>{const W=3.2,C=5,RR=4,cw=(W-.16)/C,rh=.45,X=i=>R(-W/2+.08+(i+.5)*cw),out=[plate(0,1.0,-.15,W,2.0,.04,'#d8cfbf',{finish:'stone'}),box(0,.075,0,W,.15,.36,'#b9ac98',{finish:'stone',cornerRadius:.006}),box(0,1.99,0,W,.05,.36,'#f1ebde',{finish:'stone',cornerRadius:.006}),plate(0,1.945,.172,W,.022,.012,'#c9a35a',{finish:'chrome'}),plate(0,1.06,-.12,W-.1,1.8,.01,'#a5815c',{finish:'satin'}),...many(RR,r=>[plate(0,R(.16+(r+1)*rh-.035),-.105,W-.16,.02,.02,'#fff0cf',{finish:'glow'}),flat(0,R(.184+r*rh),.03,W-.2,.006,.25,'#8f6a48',{finish:'wood'})]),pierced('z',rect(0,1.06,W-.02,1.82),many(RR,r=>many(C,i=>[roundRect(R(cw-.05),R(rh-.05),.05,X(i),R(.16+(r+.5)*rh),3)])),.27,'#f1ebde',{at:.03,finish:'stone'}),pierced('z',rect(0,1.06,W-.06,1.8),many(RR,r=>many(C,i=>[rect(X(i),R(.16+(r+.5)*rh),R(cw-.02),R(rh-.02))])),.008,'#c9a35a',{at:.168,finish:'chrome'})];
 const FRAME=[[-.075,0],[-.075,.2],[.075,.2],[.075,0]],PAPER=[[-.058,.016],[-.058,.184],[.058,.184],[.058,.016]],BUST=[[-.045,.02],[-.042,.06],[-.018,.078],[-.026,.105],[-.022,.13],[0,.145],[.022,.13],[.026,.105],[.018,.078],[.042,.06],[.045,.02]];
 for(let r=0;r<RR;r++){const y=R(.185+r*rh),full=[0,1,2,3,4].filter(i=>(i*2+r*3)%9!==4),fx=full.map(i=>R(X(i)+.16));const f=R(y-.004);out.push(line(fx,f,.075,FRAME,.022,'#4a3a2e',{finish:'satin'}),line(fx,f,.0885,PAPER,.004,'#dfe6e8'),line(fx,f,.0925,BUST,.004,'#5a6b78'));
  // 둥근 유골함 — 몸통과 뚜껑, 칸마다 다른 유약. 몇 칸에는 작은 꽃다발
  for(const i of full){const c=cycle(['#fbfaf4','#a9c4b3','#fbfaf4','#c9a27c','#b9c6d3'],i+r*2),u=R(X(i)-.1);out.push(ball(u,R(y+.12),.02,.128,.118,.112,c,{finish:'ceramic',segments:[16,10]}),cyl(u,R(y+.245),.02,.072,.03,c,{finish:'ceramic',top:.7,sides:16}),ball(u,R(y+.272),.02,.022,.02,.022,c,{finish:'ceramic',segments:[8,6]}));if((i+r)%2)out.push(...[[-.03,0],[.035,.01],[0,.045]].map(([a,b],k)=>ball(R(X(i)+.16+a),R(y+.245+b),.05,.036,.032,.03,cycle(['#fdfcf7','#f1c3cd','#f2e2a0'],k+i+r),{finish:'fabric',segments:[7,5]})));}}
 return out;};
/** 봉안 벽 앞의 헌화대 — 돌 기둥 위의 흰 꽃과 향 */
const offeringStand=()=>[box(0,.03,0,.62,.06,.42,'#b9b2a6',{finish:'stone',cornerRadius:.01}),box(0,.44,0,.46,.78,.3,'#cfc9bd',{finish:'stone',cornerRadius:.015}),slab(0,.85,0,.7,.05,.44,'#dcd7cc',{r:.02,finish:'stone'}),lathe(-.18,.875,0,[[0,0],[.06,0],[.09,.08],[.07,.16],[.08,.19],[0,.18]],'#f3f1ea',{finish:'ceramic'}),...blooms(-.18,1.08,0,.13,11,['#fdfcf7','#f8f6ea','#f2e2a0'],3,1.05),lathe(.18,.875,.02,[[0,0],[.05,0],[.08,.03],[.08,.08],[.065,.085],[0,.07]],'#c9a35a',{finish:'chrome'}),...[-.012,.014].map(x=>cyl(R(.18+x),1.0,.02,.004,.14,'#8a5a3a',{sides:6}))];

export const OBJECTS=[
 // 드라이브스루 · 픽업
 thing('dt-wall','드라이브스루 픽업 창구 벽','decor',FIX,'FB','드라이브스루|패스트푸드 외부','차에서 음식을 받는 열린 창과 붉은 지붕 띠가 있는 매장 앞벽',driveWall()),
 thing('dt-burger-line','햄버거 포장대','decor',FOOD,'FB','드라이브스루|패스트푸드 주방','포장한 햄버거가 내려오는 선반과 감자튀김 상자, 음료 기계가 늘어선 안쪽 포장대',burgerLine()),
 thing('dt-board','차에서 보는 주문판','decor',FIX,'FB','드라이브스루|주문 존','머리에 차 그림을 단 두 기둥 주문판 — 판에 메뉴 화면을 건다',driveBoard()),
 thing('dt-intercom','주문 마이크 기둥','decor',FIX,'FB SV','드라이브스루|주문 존|주차장','둥근 스피커와 초록 단추가 달린 차량용 주문 기둥',intercom()),
 thing('dt-lane','드라이브스루 차로 표시','rug',RUG,'FB SV','드라이브스루|주차장','노란 가장자리와 화살표를 그린 차로 바닥',driveLane()),
 thing('dt-clearance','높이 제한 틀','partition',FIX,'FB SV PB','드라이브스루|주차장|세차장','줄무늬 막대를 사슬로 매단 차량 높이 제한 틀',clearance()),
 thing('pickup-rack','포장 주문 찾는 선반','shelf',CARRY,'FB SV','픽업·배달 대기 존|포장 카운터|공유주방','봉투와 피자 상자 · 음료가 놓인 불 켠 열두 칸과 배달 오토바이 그림 머리판',pickupRack()),
 thing('pickup-mark-rider','배달 기사 자리 표시','rug',RUG,'FB SV','픽업·배달 대기 존|공유주방','오토바이 그림을 넣은 둥근 바닥 표시',floorMark('#2f8f86',SCOOT,true)),
 thing('pickup-mark-guest','포장 손님 자리 표시','rug',RUG,'FB SV','픽업·배달 대기 존|포장 카운터','봉투 그림을 넣은 둥근 바닥 표시',floorMark('#e07a2f',BAG)),
 thing('rider-bag','배달 가방과 헬멧','decor',CARRY,'FB SV','픽업·배달 대기 존|공유주방','네모난 주황 보온 가방 위에 얹은 오토바이 헬멧',riderBag()),
 thing('scooter-window','배달 오토바이가 보이는 창','decor',FIX,'FB','픽업·배달 대기 존|매장','보온 상자를 실은 배달 오토바이가 가게 앞에 선 창',scooterWindow(),{hangs:true}),
 // 업태별 식당
 thing('sushi-counter','스시 바 카운터','counter',TABLE,'FB HT','스시·오마카세 바|일식당','횟감 유리장과 초밥 배를 올린 편백 카운터 — 자리마다 초밥 접시와 찻잔',sushiCounter()),
 thing('sushi-stool','나무 바 의자','stool',SEAT,'FB HT','스시·오마카세 바|일식당|바','낮은 등받이가 있는 나무 바 의자',sushiStool()),
 thing('sushi-noren','노렌을 친 주방 문','decor',FIX,'FB HT','스시·오마카세 바|일식당','물고기와 물결 무늬의 남색 천을 드리운 주방 문',noren()),
 thing('sushi-lantern','붉은 종이 초롱','decor',FIX,'FB HT','스시·오마카세 바|일식당|주점','벽 갈고리에 건 붉은 종이 초롱',lantern(),{hangs:true}),
 thing('sushi-sake-shelf','사케 병 선반','shelf',CARRY,'FB HT','스시·오마카세 바|일식당|바','사케 병과 도자기 그릇을 올린 두 단 벽 선반',sakeShelf()),
 thing('sushi-fish-print','먹으로 찍은 물고기 그림','decor',DECO,'FB HT','스시·오마카세 바|일식당','커다란 도미를 먹으로 찍은 액자',fishPrint()),
 thing('bbq-table','숯불구이 식탁','table',TABLE,'FB','숯불구이 홀|고깃집','벌건 숯 화로에서 고기가 익고 반찬 · 쌈 · 술병이 놓인 식탁',bbqTable()),
 thing('bbq-exhaust','불판 위 배기관','decor',FIX,'FB','숯불구이 홀|고깃집','벽에서 나온 굵은 관에서 두 불판 위로 내려오는 배기관',bbqExhaust(),{hangs:true}),
 thing('bbq-stool','동그란 통 의자','stool',SEAT,'FB','숯불구이 홀|고깃집|주점','스테인리스 통에 붉은 방석을 얹은 의자',bbqStool()),
 thing('bbq-meat-chart','고기 부위 그림','decor',DECO,'FB RT','숯불구이 홀|고깃집|정육점','돼지 옆모습을 부위마다 다른 색으로 나눈 벽 그림',meatChart()),
 thing('beer-tanks','구리 양조 탱크','decor',FIX,'FB','펍·비어홀|수제맥주|양조장','둥근 지붕의 구리 탱크 둘과 이어진 관',beerTanks()),
 thing('beer-bar','탭이 달린 맥주 바','counter',TABLE,'FB HT VN','펍·비어홀|수제맥주|바','색 손잡이 탭 여덟 개와 거품 오른 잔이 있는 바',beerBar()),
 thing('beer-table','맥주잔이 놓인 긴 식탁','table',TABLE,'FB VN','펍·비어홀|수제맥주','큰 맥주잔 다섯과 프레첼 · 소시지 판을 올린 나무 식탁',beerTable()),
 thing('beer-sign','맥주잔 간판','decor',FIX,'FB','펍·비어홀|수제맥주','거품이 넘치는 맥주잔을 그린 둥근 벽 간판',beerSign()),
 // 무인 매장
 thing('icecream-chest','아이스크림 냉동 진열장','decor',CARRY,'SV RT FB','무인 아이스크림점|편의점|마트','막대 · 콘 · 컵 아이스크림이 칸칸이 담긴 위로 여는 냉동 진열장',iceChest()),
 thing('icecream-sign','큰 아이스크림 콘 간판','decor',FIX,'SV RT FB','무인 아이스크림점|디저트 카페','세 덩이를 올린 와플콘 모양 벽 간판',coneSign(),{hangs:true}),
 thing('icecream-dots','색 물방울 벽 장식','decor',DECO,'SV RT ED','무인 아이스크림점|키즈카페','벽에 붙인 색색의 큰 물방울 무늬',dotWall(),{hangs:true}),
 thing('selfie-back','촬영 배경 커튼','partition',FIX,'SV RT TP','셀프 사진관|포토존','조명 띠 아래 주름진 분홍 커튼 배경',selfieBack()),
 thing('selfie-side','촬영 부스 옆벽','partition',FIX,'SV RT TP','셀프 사진관|포토존','안쪽이 분홍인 보라 칸막이 벽',selfieSide()),
 thing('selfie-cam','셀프 촬영기','decor',FIX,'SV RT TP','셀프 사진관|포토존','화면 위에 렌즈를 달고 양옆에 조명판을 세운 촬영기',selfieCam()),
 thing('selfie-strips','네 컷 사진 벽','decor',DECO,'SV RT TP','셀프 사진관|포토존','손님들의 네 컷 사진을 줄지어 붙인 벽판',stripWall()),
 thing('selfie-props','머리띠와 안경 소품 선반','shelf',CARRY,'SV TP','셀프 사진관|포토존','토끼 귀 머리띠 · 색안경 · 모자 · 가발이 걸린 소품 선반',propRack()),
 thing('selfie-cabin','커튼을 친 사진 부스','decor',FIX,'SV RT TP','셀프 사진관|쇼핑몰|극장 로비','견본 네 컷 사진과 무릎까지 내린 커튼이 있는 즉석 사진 부스',photoCabin()),
 thing('storage-units','문을 닫은 창고 세 칸','locker',CARRY,'SV RS MF','공유창고|세대 창고','주황 셔터를 내린 개인 창고 세 칸',storageRow(false)),
 thing('storage-units-open','한 칸을 연 창고 세 칸','locker',CARRY,'SV RS MF','공유창고|세대 창고','가운데 셔터를 올려 상자 · 여행 가방 · 스키가 보이는 창고 세 칸',storageRow(true)),
 thing('storage-cart','이삿짐을 실은 손수레','decor',CARRY,'SV RS MF','공유창고|이사|현관','종이 상자 셋과 화분을 실은 손수레',movingCart()),
 // 식품 제조 · 공유주방
 thing('meal-line','도시락 소분 컨베이어','decor',FIX,'FB MF','소분·포장 라인|식품 공장|센트럴키친','칸마다 반찬이 채워지는 도시락이 밀봉기를 지나 나오는 벨트 줄',mealLine()),
 thing('meal-tubs','반찬 통 손수레','decor',CARRY,'FB MF ED','소분·포장 라인|대량 조리장|급식실','밥 · 고기 · 계란 · 김치를 담은 통 넷을 실은 스테인리스 손수레',mealTubs()),
 thing('meal-crates','도시락을 담은 상자 더미','decor',CARRY,'FB MF','소분·포장 라인|식품 창고','밀봉한 도시락을 담아 쌓은 푸른 상자와 바퀴 받침',mealCrates()),
 thing('roast-machine','커피 로스터','decor',FIX,'FB','원두 로스팅 룸|로스터리 카페','붉은 드럼 앞 둥근 냉각판에서 볶은 원두를 젓는 로스팅 기계',coffeeRoaster()),
 thing('roast-sacks','생두 자루','decor',CARRY,'FB','원두 로스팅 룸|로스터리 카페|원두 창고','입을 말아 연 삼베 자루의 생두와 쌓아 둔 자루',beanSacks()),
 thing('roast-shelf','볶은 원두 선반','shelf',CARRY,'FB RT','원두 로스팅 룸|로스터리 카페','볶음 정도마다 색이 다른 원두 통과 포장 봉투 선반',beanShelf()),
 thing('roast-cupping','커핑 테이블','table',TABLE,'FB','원두 로스팅 룸|로스터리 카페','맛을 견줄 잔 두 줄과 원두 견본 접시, 주전자가 놓인 테이블',cuppingTable()),
 thing('ghost-wall','공유주방 칸막이벽','partition',FIX,'FB','공유주방 조리실','흰 타일에 스테인리스 테를 두른 칸막이벽',stallWall()),
 thing('ghost-pass-chicken','치킨집 배달 창구','counter',FIX,'FB','공유주방 조리실','닭다리 그림을 단 붉은 창구 — 포장 봉투와 주문표 걸이',stallPass('chicken','#c8492f')),
 thing('ghost-pass-pizza','피자집 배달 창구','counter',FIX,'FB','공유주방 조리실','피자 조각 그림을 단 초록 창구 — 포장 봉투와 주문표 걸이',stallPass('pizza','#3f8a5f')),
 thing('ghost-pass-noodle','국숫집 배달 창구','counter',FIX,'FB','공유주방 조리실','국수 그릇 그림을 단 푸른 창구 — 포장 봉투와 주문표 걸이',stallPass('noodle','#3f6f9f')),
 // 놀이 매장
 thing('karaoke-sofa','누빈 룸 소파','sofa',SOFA,'SV HT','노래연습장 룸|라운지','밑에 분홍 불빛이 도는 자줏빛 누빔 소파',karaokeSofa()),
 thing('karaoke-rack','노래방 기계장','decor',FIX,'SV HT','노래연습장 룸','숫자가 켜진 반주기와 마이크 둘, 탬버린을 올린 낮은 장',karaokeRack()),
 thing('karaoke-table','룸 가운데 탁자','coffeetable',TABLE,'SV HT','노래연습장 룸|라운지','테두리에 불이 들어온 탁자 — 곡 고르는 리모컨 · 음료 · 탬버린',karaokeTable()),
 thing('karaoke-ball','미러볼과 색 조명','decor',FIX,'SV HT VN','노래연습장 룸|클럽|공연장','벽 받침에서 나온 팔에 매단 미러볼과 색 조명 둘',mirrorBall(),{hangs:true}),
 thing('karaoke-spots','바닥에 뿌린 색 빛','rug',RUG,'SV HT VN','노래연습장 룸|클럽','미러볼이 바닥에 뿌린 색색의 빛 점',lightSpots()),
 thing('karaoke-neon','음표와 마이크 네온','decor',FIX,'SV HT VN','노래연습장 룸|공연장','분홍 음표와 푸른 마이크 모양 네온',musicNeon(),{hangs:true}),
 thing('comic-shelf','만화책 벽장','shelf',CARRY,'SV ED','만화·보드게임 카페|북카페|휴게실','색색 책등 사이로 표지 한 단이 보이는 만화책 책장',comicShelf()),
 thing('comic-panels','만화 장면 벽 그림','decor',DECO,'SV ED','만화·보드게임 카페|북카페|휴게실','칸을 나눈 만화 장면 — 놀란 얼굴과 말풍선, 터지는 별',comicPanels(),{hangs:true}),
 thing('comic-nook','두 층 만화 굴방','bed',FIX,'SV ED','만화·보드게임 카페|북카페|키즈 라운지','둥근 입구의 아래 굴 두 칸과 사다리로 오르는 다락 — 방석과 쿠션',comicNook()),
 thing('comic-game-table','보드게임을 펼친 낮은 탁자','coffeetable',TABLE,'SV ED RS','만화·보드게임 카페|거실|휴게실','색 칸 게임판과 말 · 주사위 · 카드가 놓인 좌식 탁자',gameTable()),
 thing('comic-beanbag','자루 의자','sofa',SEAT,'SV ED OF RS','만화·보드게임 카페|휴게실|거실','가운데가 푹 꺼진 귤색 자루 의자',beanBag()),
 thing('arcade-blue','푸른 오락기','decor',FIX,'SV TP VN','VR·아케이드 게임장|오락실|휴게실','불 켠 머리판과 놀이 화면, 조이스틱이 있는 푸른 오락기',arcade('#2f5fb0','#7fd0ff',0)),
 thing('arcade-red','붉은 오락기','decor',FIX,'SV TP VN','VR·아케이드 게임장|오락실|휴게실','불 켠 머리판과 놀이 화면, 조이스틱이 있는 붉은 오락기',arcade('#c9403f','#ffd76a',1)),
 thing('arcade-green','초록 오락기','decor',FIX,'SV TP VN','VR·아케이드 게임장|오락실|휴게실','불 켠 머리판과 놀이 화면, 조이스틱이 있는 초록 오락기',arcade('#2f8f6a','#ff9ac9',2)),
 thing('arcade-claw','인형 뽑기 기계','decor',FIX,'SV TP RT','VR·아케이드 게임장|오락실|쇼핑몰','유리 안 인형 더미 위로 집게가 내려온 뽑기 기계',clawMachine()),
 thing('arcade-vr-pad','VR 자리 표시','rug',RUG,'SV TP VN','VR·아케이드 게임장|체험존','빛나는 원과 발자국을 그린 VR 자리',vrPad()),
 thing('arcade-vr-pole','VR 센서 기둥','decor',FIX,'SV TP','VR·아케이드 게임장|체험존','움직임을 읽는 센서를 단 빛 기둥',vrPole()),
 thing('arcade-race-desk','운전 게임 책상','desk',TABLE,'SV TP','VR·아케이드 게임장|오락실','앞에 운전대와 발판을 단 게임 책상 — 위에 화면을 둔다',raceDesk()),
 thing('arcade-race-seat','경주차 좌석','chair',SEAT,'SV TP','VR·아케이드 게임장|오락실','붉은 옆 받침의 버킷 시트',raceSeat()),
 thing('arcade-neon','게임 패드 네온','decor',FIX,'SV TP','VR·아케이드 게임장|오락실|PC방','게임 패드와 번개 모양 네온',padNeon(),{hangs:true}),
 thing('bowl-lanes','볼링 레인 셋','rug',RUG,'SV SF','볼링장','화살표와 파울 선이 있는 나무 레인 셋과 거터',bowlLanes()),
 thing('bowl-pins','볼링 핀 자리','decor',FIX,'SV SF','볼링장','레인마다 열 핀이 선 자리와 핀 그림 가림판',bowlPins()),
 thing('bowl-return','볼링공 받침','decor',GYM,'SV SF','볼링장','굴린 공이 돌아와 줄지어 놓이는 받침',bowlReturn()),
 thing('bowl-rack','볼링공 받침대','shelf',GYM,'SV SF','볼링장','두 단에 색색의 볼링공을 올린 받침대',bowlRack()),
 thing('bill-table','포켓볼 당구대','decor',GYM,'SV HT OF','당구장|라운지|휴게실','초록 천 위에 색 공이 놓인 여섯 주머니 당구대',poolTable()),
 thing('bill-cues','큐 걸이','decor',GYM,'SV HT OF','당구장|라운지','큐 일곱 자루와 삼각틀 · 초크를 둔 나무 걸이',cueRack()),
 thing('bill-score','당구 점수판','decor',FIX,'SV','당구장','색 구슬 두 줄과 숫자 창이 있는 점수판',poolScore()),
 thing('party-table','생일상','table',TABLE,'SV RS FB','키즈카페 파티룸|파티룸|어린이집','촛불을 켠 두 단 케이크와 과자 · 고깔모자를 차린 낮은 식탁',partyTable()),
 thing('party-pennants','세모 깃발 줄','decor',DECO,'SV RS ED VN','키즈카페 파티룸|파티룸|행사장','늘어진 줄에 색색의 세모 깃발을 단 벽 장식',pennants(),{hangs:true}),
 thing('party-gifts','리본을 묶은 선물 상자','decor',DECO,'SV RS RT','키즈카페 파티룸|파티룸|행사장','색색 종이에 리본을 묶어 쌓은 선물 상자',gifts()),
 // 예식 · 장례
 thing('wed-arch','꽃 아치','decor',DECO,'SV HT VN','예식홀|야외 예식|포토존','금빛 둥근 틀을 따라 흰 꽃과 분홍 꽃이 핀 아치',flowerArch()),
 thing('wed-post','버진로드 꽃 기둥','decor',DECO,'SV HT VN','예식홀|연회장','금빛 받침 위에 둥근 꽃다발을 올린 기둥',aislePost()),
 thing('wed-aisle','버진로드','rug',RUG,'SV HT','예식홀|연회장','꽃잎을 흩뿌린 흰 길',aisle()),
 thing('wed-chair','리본을 묶은 하객 의자','chair',SEAT,'SV HT VN','예식홀|연회장|야외 예식','등받이에 분홍 리본을 묶은 흰 예식 의자',weddingChair()),
 thing('wed-cake','웨딩 케이크','decor',FOOD,'SV HT','예식홀|연회장','꽃을 감아 올린 네 단 케이크와 천을 씌운 탁자',weddingCake()),
 thing('wed-sofa','드레스 자락이 펼쳐진 신부 소파','sofa',SOFA,'SV HT','신부대기실|예식홀','누빈 흰 소파 가운데에서 드레스 자락이 바닥까지 펼쳐진 자리',brideSofa()),
 thing('wed-backdrop','꽃을 두른 대기실 배경','partition',FIX,'SV HT','신부대기실|포토존','늘어뜨린 흰 천과 금빛 고리에 꽃을 두른 배경 벽',brideWall()),
 thing('wed-flowers','큰 꽃 화병','decor',DECO,'SV HT','신부대기실|예식홀|로비','흰 기둥 위에 부풀어 오른 꽃 화병',flowerColumn()),
 thing('wed-gowns','드레스 행거','shelf',CARRY,'SV RT','신부대기실|드레스숍|분장실','흰 드레스 둘과 턱시도를 건 금빛 행거',gownRack()),
 thing('mourn-altar','빈소 제단','decor',FIX,'SV MD','장례식장 빈소','검은 띠를 두른 영정과 흰 국화 단, 향로를 둔 상',altar()),
 thing('mourn-wreath','근조 화환','decor',DECO,'SV MD','장례식장 빈소|장례식장 로비','흰 국화 두 단에 띠를 늘어뜨린 세 발 화환',wreath()),
 thing('mourn-mat','절하는 돗자리','rug',RUG,'SV RG','장례식장 빈소|법당','짙은 테두리를 두른 돗자리',bowMat()),
 thing('mourn-desk','조문록과 부의함 탁자','desk',TABLE,'SV MD','장례식장 빈소','흰 천 위에 조문록과 나무 부의함을 둔 탁자',condolenceDesk()),
 thing('mourn-table','접객실 상','coffeetable',TABLE,'SV','장례식장 접객실','흰 종이를 깐 낮은 상에 육개장 · 밥 · 편육 · 떡을 차린 네 사람 자리',mournTable()),
 thing('mourn-shoes','구두가 놓인 신발장','shelf',CARRY,'SV RS RG','장례식장 접객실|현관|법당','벗어 둔 검은 구두가 줄지은 낮은 신발장',mournShoes()),
 thing('urn-niches','봉안 벽','shelf',FIX,'SV RG','봉안당','금빛 줄을 두른 흰 돌 칸마다 불을 켜고 유골함과 사진 · 작은 꽃을 모신 벽',nicheWall()),
 thing('urn-offering','헌화대','decor',FIX,'SV RG','봉안당|추모 공간','돌 기둥 위에 흰 꽃과 향로를 둔 헌화대',offeringStand()),
 // 네일
 thing('nail-table','매니큐어 테이블','table',TABLE,'SV HT','네일숍|뷰티','손 받침 수건과 보랏빛 램프, 매니큐어 병이 놓인 관리 테이블',nailTable()),
 thing('nail-polish-wall','매니큐어 병 벽','shelf',CARRY,'SV RT','네일숍|뷰티|화장품 매장','단마다 색이 이어지는 매니큐어 병 진열 벽',polishWall()),
 thing('nail-hand-sign','손톱을 칠한 손 간판','decor',FIX,'SV','네일숍','손가락마다 다른 색을 칠한 큰 손 모양 벽 간판',handSign(),{hangs:true}),
 thing('nail-pedicure','발 관리 의자','sofa',SEAT,'SV HT','네일숍|스파','족욕 통이 붙은 등받이 높은 안락의자',pedicure()),
 // 주유 · 세차
 thing('gas-canopy','주유소 지붕','decor',FIX,'SV PB','주유소','색 띠와 물방울 표지를 두른 지붕 앞자락',gasCanopy(),{hangs:true}),
 thing('gas-post','주유소 기둥','decor',FIX,'SV PB','주유소','지붕을 받치는 흰 기둥과 푸른 아랫단',gasPost()),
 thing('gas-pump-out','노즐을 뽑은 주유기','decor',FIX,'SV PB','주유소','노란 노즐이 뽑혀 호스가 차까지 이어진 주유기',gasPump()),
 thing('gas-car','주유 중인 승용차','decor',FIX,'SV PB','주유소','왼쪽 뒤 주유구에 노란 노즐이 꽂힌 흰 승용차',gasCar()),
 thing('gas-totem','주유 요금 탑','decor',FIX,'SV PB','주유소','물방울 표지와 유종별 색 줄이 있는 키 큰 요금 안내 탑',gasTotem()),
 thing('gas-lane','주유 자리 바닥 표시','rug',RUG,'SV PB','주유소','차로 줄과 화살표, 주유기 자리 빗금',gasLane()),
 thing('wash-foam-car','거품을 덮어쓴 승용차','decor',FIX,'SV','셀프 세차장|세차장','지붕과 보닛에서 흰 거품이 흘러내리는 붉은 승용차',foamCar()),
 thing('wash-bay','세차 칸 뒷벽','decor',FIX,'SV','셀프 세차장|세차장','물결 무늬 판에 고압 분사기와 거품 솔이 걸린 세차 칸 벽',washBay()),
 thing('wash-boom','세차 호스 팔','decor',FIX,'SV','셀프 세차장|세차장','머리 위로 뻗어 고압 호스를 늘어뜨린 회전 팔',washBoom(),{hangs:true}),
 thing('wash-post','세차 요금 조작 기둥','decor',FIX,'SV','셀프 세차장|세차장','코스를 고르는 색 단추 넷과 결제 자리가 있는 기둥',washPost()),
 thing('wash-vacuum','셀프 세차장 진공청소기','decor',FIX,'SV','셀프 세차장|세차장','굵은 주름 호스를 두른 노란 실내 청소기 기둥',washVacuum()),
 thing('wash-floor','세차 칸 바닥','rug',RUG,'SV','셀프 세차장|세차장','배수 홈과 물웅덩이, 흘러내린 거품이 있는 세차 칸 바닥',washFloor()),
 thing('wash-bucket','거품 양동이와 스펀지','decor',FIX,'SV RS','셀프 세차장|주차장','거품이 넘치는 노란 양동이와 스펀지',washBucket()),
];
