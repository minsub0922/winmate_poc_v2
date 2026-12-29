// 이동 · 기반시설의 장비와 가구 — 공항 · 기내 · 열차 · 선박 · 항만 · 도로 · 발전 · 수도 · 변전 (plans/travel.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,castor,wheel,handle,surface} from '../furniture-kit.js';
import {car} from './shared.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,HALF=Math.PI/2,FIX='공간 구획 · 비품',CARRY='수납 · 진열 · 운반',DESK='책상 · 테이블';
const PALE='#e6eaeb',DARK='#3b454a',RUBBER='#262b2e',NAVY='#2b4a68',GOLD='#c9a35a',YELLOW='#e3b23c';

// ── 이 파일에서 쓰는 작은 도구 ──
const rect=(cx,cy,w,h)=>[[R(cx-w/2),R(cy-h/2)],[R(cx+w/2),R(cy-h/2)],[R(cx+w/2),R(cy+h/2)],[R(cx-w/2),R(cy+h/2)]];
/** 각진 판(삼각형 12개) — 앞을 보는 판 · 눕힌 판 · 옆을 보는 판. 넓고 평평한 것에 쓴다 */
const plate=(x,y,z,w,h,d,m='body',o={})=>ext('z',rect(x,y,w,h),d,m,{at:z,...o});
const flat=(x,y,z,w,h,d,m='body',o={})=>ext('y',rect(x,z,w,d),h,m,{at:y,...o});
const side=(x,y,z,w,h,d,m='body',o={})=>ext('x',rect(z,y,d,h),w,m,{at:x,...o});
/** 구멍 난 판 — holes 는 가구 좌표의 다각형들 */
const pierced=(axis,outer,holes,depth,m,o={})=>{const u=outer.map(p=>p[0]),v=outer.map(p=>p[1]),cu=(Math.min(...u)+Math.max(...u))/2,cv=(Math.min(...v)+Math.max(...v))/2;return ext(axis,outer,depth,m,{...o,holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))});};
/** 부품 묶음을 (x, y, z)로 옮기고 y 축으로 deg 도 돌린다(+Z 가 +X 쪽으로) — 굴림 · 기울임이 있는 부품도 함께 돈다 */
function place(parts,x=0,y=0,z=0,deg=0){
 if(!deg)return parts.map(p=>({...p,position:[R(p.position[0]+x),R(p.position[1]+y),R(p.position[2]+z)]}));
 const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return parts.map(p=>{const [px,py,pz]=p.position,[rx=0,ry=0,rz=0]=p.rotate||[],[cx,sx,cy,sy,cz,sz]=[Math.cos(rx),Math.sin(rx),Math.cos(ry),Math.sin(ry),Math.cos(rz),Math.sin(rz)];
  // 돌림 행렬(XYZ 순서)에 y 축 회전을 앞에서 곱하고 다시 각으로 푼다
  const m=[[cy*cz,-cy*sz,sy],[cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy],[sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy]],n=[0,1,2].map(j=>[c*m[0][j]+s*m[2][j],m[1][j],-s*m[0][j]+c*m[2][j]]),q=(i,j)=>n[j][i];
  const by=Math.asin(Math.max(-1,Math.min(1,q(0,2)))),flatY=Math.abs(q(0,2))>.99999;
  return {...p,position:[R(px*c+pz*s+x),R(py+y),R(-px*s+pz*c+z)],rotate:[R(flatY?Math.atan2(q(2,1),q(1,1)):Math.atan2(-q(1,2),q(2,2))),R(by),R(flatY?0:Math.atan2(-q(0,1),q(0,0)))]};});
}
/** 여행 가방 — 모서리가 둥근 단단한 몸통과 지퍼 띠, 손잡이. (x, z) 가운데 · y 바닥. pull 은 뽑아 올린 손잡이의 길이 */
const bag=(x,y,z,w,h,d,color,{pull=0,wheels=true}={})=>{const L={objectType:'luggage'},b=R(y+(wheels?.045:0)),top=R(b+h),zb=R(z-d/2+.035);
 return [ext('z',roundRect(w,h,.05,x,R(b+h/2),3),d,color,{at:z,bevel:.022,finish:'satin',...L}),ext('z',roundRect(R(w+.006),R(h+.006),.052,x,R(b+h/2),3),.014,'#2c3336',{at:z,...L}),
  ...[-1,1].map(s=>plate(R(x+s*w*.2),R(b+h/2),R(z+d/2+.001),.012,R(h*.72),.004,'#22282c',L)),
  tube(pull?[[R(x-.07),R(top-.02),zb],[R(x-.07),R(top+pull),zb],[R(x+.07),R(top+pull),zb],[R(x+.07),R(top-.02),zb]]:[[R(x-.06),R(top-.004),z],[R(x-.045),R(top+.028),z],[R(x+.045),R(top+.028),z],[R(x+.06),R(top-.004),z]],pull?.008:.009,pull?'silver':'#2c3336',{bend:.015,...L}),
  ...(wheels?[-1,1].flatMap(a=>[-1,1].map(c=>cyl(R(x+a*(w/2-.05)),R(y+.024),R(z+c*(d/2-.05)),.024,.02,'#22282c',{rotate:[0,0,HALF],sides:10,...L}))):[])];};
/** 손가방 — 푹신한 몸통과 끈 */
const holdall=(x,y,z,w,h,d,color)=>[soft(x,R(y+h/2),z,w,h,d,color,{radius:R(h*.4),objectType:'luggage'}),tube([[R(x-w*.24),R(y+h*.86),z],[R(x-w*.16),R(y+h*1.34),z],[R(x+w*.16),R(y+h*1.34),z],[R(x+w*.24),R(y+h*.86),z]],.009,'#4a4038',{bend:.04,finish:'leather',objectType:'luggage'})];
/** 글자 없는 그림 표지 — 비행기 · 가방 · 사람 · 화살표. (x, y) 가운데 · s 크기 · z 앞면 */
const PLANE=[[0,.5],[.035,.46],[.052,.38],[.052,.15],[.47,-.1],[.47,-.18],[.052,-.05],[.04,-.31],[.17,-.4],[.17,-.46],[0,-.415]],planeShape=[...PLANE,...PLANE.slice(1,-1).reverse().map(([a,b])=>[-a,b])];
const turned=(pts,x,y,s,deg=0)=>{const a=deg*Math.PI/180,c=Math.cos(a),q=Math.sin(a);return pts.map(([u,v])=>[R(x+(u*c-v*q)*s),R(y+(u*q+v*c)*s)]);};
const icon={
 plane:(x,y,s,z,m,deg=-45)=>[ext('z',turned(planeShape,x,y,s,deg),.004,m,{at:z,finish:'glow'})],
 bag:(x,y,s,z,m)=>[ext('z',roundRect(R(s*.72),R(s*.62),R(s*.09),x,R(y-s*.08),3),.004,m,{at:z,finish:'glow'}),pierced('z',roundRect(R(s*.36),R(s*.26),R(s*.07),x,R(y+s*.28),3),[rect(x,R(y+s*.24),R(s*.2),R(s*.16))],.004,m,{at:z,finish:'glow'})],
 person:(x,y,s,z,m)=>[ext('z',oval(R(s*.17),R(s*.17),x,R(y+s*.27),14),.004,m,{at:z,finish:'glow'}),ext('z',[...arc(x,R(y-s*.18),R(s*.34),0,180,8),[R(x-s*.34),R(y-s*.44)],[R(x+s*.34),R(y-s*.44)]],.004,m,{at:z,finish:'glow'})],
 arrow:(x,y,s,z,m,deg=0)=>[ext('z',turned([[0,.5],[.42,.06],[.16,.06],[.16,-.5],[-.16,-.5],[-.16,.06],[-.42,.06]],x,y,s,deg),.004,m,{at:z,finish:'glow'})],
 passport:(x,y,s,z,m)=>[pierced('z',roundRect(R(s*.62),R(s*.86),R(s*.08),x,y,3),[oval(R(s*.17),R(s*.17),x,R(y+s*.1),12),rect(x,R(y-s*.24),R(s*.34),R(s*.07))],.004,m,{at:z,finish:'glow'})],
 cross:(x,y,s,z,m)=>[ext('z',turned([[-.12,.5],[.12,.5],[.12,.12],[.5,.12],[.5,-.12],[.12,-.12],[.12,-.5],[-.12,-.5],[-.12,-.12],[-.5,-.12],[-.5,.12],[-.12,.12]],x,y,s,45),.004,m,{at:z,finish:'glow'})],
};

// ── 창밖 풍경 — 스스로 밝은 얇은 판을 겹친다(앞면이 z, 앞의 것일수록 z 가 크다) ──
const paint=(pts,z,m,o={})=>ext('z',pts.map(p=>p.map(R)),.0015,m,{at:R(z-.00075),finish:'glow',...o});
const blot=(x,y,rx,ry,z,m,o={})=>paint(oval(rx,ry,x,y,18),z,m,o);
const ridge=(x0,x1,base,top,z,m,n=22)=>paint([[x1,base],[x0,base],...Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return [x,top(x)];})],z,m);
const cloud=(x,y,s,z,m='#f7fafb')=>[blot(x,y,s,s*.3,z,m),blot(x-s*.3,y+s*.16,s*.42,s*.26,R(z+.0004),m),blot(x+s*.24,y+s*.2,s*.5,s*.32,R(z+.0004),m)];
/** 옆에서 본 여객기 — (x, y) 동체 가운데 · L 길이 · dir 1 이면 코가 오른쪽 · tilt 는 코를 드는 각 · tail 꼬리 색 */
function jet(x,y,L,z,{dir=1,tilt=0,tail='#2f6f9c',gear=true,belly='#c5ced4'}={}){
 const a=tilt*Math.PI/180,at=([u,v])=>[x+dir*(u*Math.cos(a)-v*Math.sin(a))*L,y+(u*Math.sin(a)+v*Math.cos(a))*L],p=(pts,k,m)=>paint(pts.map(at),R(z+k*.0005),m),win=Array.from({length:17},(_,i)=>i).filter(i=>i!==8);
 return [p([[-.3,.04],[-.455,.2],[-.52,.2],[-.475,.03]],0,tail),p([[-.36,.034],[-.5,.075],[-.535,.075],[-.47,.022]],3,'#9fabb3'),
  p([[.5,-.01],[.492,.012],[.468,.032],[.43,.049],[.39,.055],[-.32,.055],[-.5,.045],[-.505,.034],[-.46,.02],[-.26,-.045],[-.2,-.055],[.38,-.055],[.45,-.045],[.488,-.027]],1,'#f6f8f9'),
  p([[.488,-.027],[.45,-.045],[.38,-.055],[-.2,-.055],[-.26,-.045],[-.34,-.018],[.494,-.018]],2,belly),p([[.462,.03],[.438,.045],[.418,.045],[.424,.026],[.455,.02]],3,'#2f4452'),
  ...win.map(i=>p([[.37-i*.04,.014],[.352-i*.04,.014],[.352-i*.04,.03],[.37-i*.04,.03]],3,'#5a7282')),p([[-.02,-.008],[-.02,.034],[-.042,.034],[-.042,-.008]],3,'#b4bfc5'),
  p([[.1,-.03],[-.07,-.036],[-.24,-.125],[-.2,-.128]],5,'#aab5bc'),p([[.09,-.062],[.1,-.078],[.09,-.096],[.02,-.096],[.0,-.08],[.02,-.062]],4,tail),p([[.1,-.066],[.104,-.079],[.1,-.092],[.084,-.092],[.084,-.066]],5,'#4a565d'),
  ...(gear?[[.36,-.02],[-.06,0],[-.1,0]].flatMap(([u],i)=>[p([[u-.004,-.05],[u+.004,-.05],[u+.004,-.115],[u-.004,-.115]],3,'#6b777e'),blot(...at([u,-.12]),L*.014,L*.014,R(z+.0022),'#2b3236')]).slice(0,6):[])];
}
/** 위에서 본 여객기 — 관제탑에서 내려다본 주기장의 비행기 */
const parked=(x,y,s,z,deg,squash=.6)=>[paint(turned(planeShape,0,0,s,deg).map(([u,v])=>[x+u,y+v*squash]),z,'#f6f8f9')];
/** 창틀 — 겉테 · 세로 살(cols) · 아래 가로대. 폭 w · 높이 h, 바닥이 y=0, 앞면은 z=d */
const frame=(w,h,cols,{d=.09,m='#46525a',t=.05,rail=0,sill=.06}={})=>[plate(0,R(h/2),.004,w,h,.008,m),...[-1,1].map(s=>plate(R(s*(w-t)/2),R(h/2),R(d/2+.004),t,h,d,m,{finish:'paint'})),plate(0,R(h-t/2),R(d/2+.004),R(w-t*2-.002),t,d,m,{finish:'paint'}),plate(0,R(sill/2),R(d/2+.012),R(w-t*2-.002),sill,R(d+.016),m,{finish:'paint'}),
 ...Array.from({length:cols-1},(_,i)=>plate(R(-w/2+w*(i+1)/cols),R(h/2),R(d*.7),.036,R(h-t),R(d*.55),m,{finish:'paint'})),...(rail?[plate(0,rail,R(d*.7),R(w-t*2),.03,R(d*.5),m,{finish:'paint'})]:[])];

// ── 공항 터미널 ──
/** 안내 데스크 몸통 — 직원 쪽(−Z)이 열린 책상, 앞판에 밝은 띠. w 폭 */
const deskBody=(x,w,{front=NAVY,h=1.06}={})=>[plate(x,R(h/2+.02),.33,w,R(h-.1),.04,front,{finish:'satin'}),plate(x,.05,.31,R(w-.04),.1,.05,'#22282c'),plate(x,R(h*.7),.352,R(w-.06),.022,.006,'#cfe9f6',{finish:'glow'}),...[-1,1].map(s=>plate(R(x+s*(w/2-.015)),R(h/2),-.01,.03,R(h-.04),.62,PALE,{finish:'satin'})),
 surface(slab(x,R(h-.018),0,R(w+.02),.036,.74,'#eceae4',{r:.02,finish:'satin'})),plate(x,.42,-.02,R(w-.07),.5,.5,'#c9d0d3',{finish:'satin'})];
/** 체크인 카운터 한 칸 — 데스크와 가방을 다는 저울 벨트. 가방은 앞에서 올려 뒤의 벨트로 넘긴다 */
const checkin=(color='#b5533f',h=.6)=>[...deskBody(-.41,1.12),...icon.plane(-.41,.42,.3,.354,'#f4f7f8',-45),
 // 저울 벨트 — 스테인리스 옆판 사이의 검은 고무 벨트, 앞은 무게 표시창
 ...[-1,1].map(s=>plate(R(.555+s*.33),.19,-.02,.04,.38,1.02,'silver')),flat(.555,.29,-.02,.62,.04,1.0,RUBBER,{finish:'rubber'}),plate(.555,.14,.47,.62,.27,.03,'#c3cacd',{finish:'paint'}),...[-.4,-.2,0,.2].map(z=>flat(.555,.312,z,.6,.003,.012,'#454c50')),
 plate(.9,.62,.36,.03,1.2,.05,'silver'),box(.9,1.14,.36,.2,.13,.05,DARK,{finish:'satin',cornerRadius:.012}),plate(.9,1.14,.387,.15,.07,.003,'#79d692',{finish:'glow'}),
 ...bag(.555,.31,-.06,.44,h,.27,color,{wheels:false}),plate(.62,R(.18+h),.079,.05,.2,.004,'#f4f1e6')];
/** 카운터 뒤를 지나 벽 속으로 들어가는 수하물 벨트 — 왼쪽 끝은 고무 발이 달린 구멍. 길이 L */
const baggageBelt=()=>{const L=5.5;return [...[-1,1].map(s=>plate(0,.24,R(s*.36),L,.48,.04,'silver')),flat(0,.43,0,R(L-.02),.04,.68,RUBBER,{finish:'rubber'}),...Array.from({length:13},(_,i)=>flat(R(-L/2+.3+i*.41),.452,0,.012,.003,.66,'#454c50')),
 ...[-2.2,-.75,.75,2.2].map(x=>plate(x,.06,0,.08,.12,.6,DARK)),
 // 벽 구멍 — 노랑 · 검정 테두리와 늘어뜨린 고무 발
 plate(R(-L/2+.13),.86,-.01,.26,.82,.8,'#cdd4d6',{finish:'paint'}),plate(R(-L/2+.262),.84,-.01,.006,.66,.62,'#15191b'),...Array.from({length:6},(_,i)=>plate(R(-L/2+.27),.86,R(-.25+i*.1),.008,.62,.088,'#30373b',{finish:'rubber'})),plate(R(-L/2+.275),1.2,-.01,.01,.06,.7,YELLOW),
 ...place([...bag(0,0,0,.42,.62,.26,'#4f6a7d',{wheels:false})],-1.5,.452,0,90),...bag(.35,.452,.02,.4,.52,.26,'#7b8f5e',{wheels:false}),...place([...bag(0,0,0,.46,.66,.28,'#3b4a63',{wheels:false})],1.75,.452,0,70),...holdall(2.45,.452,0,.46,.26,.26,'#a8734f')];};
/** 손짐을 비추는 X선 검색기 — 롤러 받이 · 고무 발이 달린 굴 · 나오는 롤러. 바구니의 노트북과 배낭 */
const xray=()=>{const roller=(x0,x1,n)=>Array.from({length:n},(_,i)=>cyl(R(x0+(x1-x0)*i/(n-1)),.655,0,.026,.66,'silver',{rotate:[HALF,0,0],sides:12})),table=(x0,x1)=>[...[-1,1].map(s=>plate(R((x0+x1)/2),.64,R(s*.36),R(x1-x0),.1,.04,'silver')),...[x0+.12,x1-.12].flatMap(x=>[-1,1].map(s=>cyl(R(x),.3,R(s*.33),.02,.6,DARK,{sides:10}))),...roller(x0+.08,x1-.06,8)];
 const tray=(x,z=0)=>[ext('y',roundRect(.42,.52,.05,x,z,3),.02,'#8fa3ab',{at:.694}),pierced('y',roundRect(.44,.54,.06,x,z,3),[roundRect(.4,.5,.045,x,z,3)],.09,'#8fa3ab',{at:.735})];
 return [...table(-1.68,-.63),...table(.63,1.68),
  // 굴 — 몸통 위아래와 뒤, 양쪽 입구의 틀과 고무 발
  box(0,.33,0,1.26,.6,.9,'#d7dddf',{finish:'paint',cornerRadius:.02}),box(0,1.24,0,1.26,.3,.9,'#d7dddf',{finish:'paint',cornerRadius:.03}),plate(0,.86,-.42,1.24,.5,.05,'#c3cbce'),plate(0,.86,.42,1.24,.5,.05,'#c3cbce',{finish:'paint'}),plate(0,.86,.447,1.1,.34,.004,'#2f5f86',{finish:'satin'}),
  ...[-1,1].flatMap(s=>[...Array.from({length:7},(_,i)=>plate(R(s*.6),.85,R(-.33+i*.11),.012,.46,.1,'#23292c',{finish:'rubber'})),plate(R(s*.632),1.1,0,.006,.05,.86,YELLOW)]),
  plate(0,.03,0,1.1,.06,.7,DARK),...[[-.36,'#55c07a'],[-.24,'#e6c84a'],[-.12,'#c9453a']].flatMap(([x,m])=>[ball(x,1.24,.452,.026,.026,.016,m,{finish:'glow'})]),plate(.26,1.24,.452,.46,.14,.004,'#2b3438'),plate(.26,1.24,.455,.4,.09,.002,'#6fc3dd',{finish:'glow'}),cyl(.5,1.45,-.3,.03,.12,'#e08a3c',{finish:'glow'}),
  ...tray(-1.34),box(-1.34,.72,-.06,.3,.02,.22,'#aab4ba',{finish:'steel'}),soft(-1.34,.735,.16,.22,.07,.1,'#5a4a42',{radius:.03}),...tray(.98),...holdall(.98,.71,0,.3,.2,.36,'#5f7d94'),...bag(1.42,.682,.0,.2,.38,.5,'#c9803f',{wheels:false})];};
/** 검색 바구니 더미 — 바퀴 달린 받침에 회색 바구니가 포개져 있다 */
const trayStack=()=>[...[-1,1].flatMap(a=>[-1,1].flatMap(c=>castor(R(a*.2),R(c*.26),{r:.035}))),slab(0,.1,0,.52,.03,.62,DARK,{finish:'paint'}),...Array.from({length:9},(_,i)=>pierced('y',roundRect(.46,.56,.06,R((i%3-1)*.006),R((i%2)*.008),3),i===8?[roundRect(.42,.52,.045,0,0,3)]:[],i===8?.09:.05,i%2?'#93a6ae':'#8397a0',{at:R(.145+i*.062+(i===8?.02:0))})),ext('y',roundRect(.42,.52,.045,0,0,3),.01,'#7d9099',{at:.638})];
/** 문형 금속 탐지기 — 두 기둥과 머리보, 초록 통과 표시 */
const arch=()=>[...[-1,1].flatMap(s=>[box(R(s*.46),1.06,0,.1,2.12,.5,'#e3e8e9',{finish:'satin',cornerRadius:.025}),plate(R(s*.46),1.12,.252,.05,1.7,.004,'#aebbc1'),plate(R(s*.46),1.12,.2545,.018,1.62,.002,'#66cf8d',{finish:'glow'})]),box(0,2.04,0,.84,.2,.46,'#d3dadc',{finish:'satin',cornerRadius:.025}),plate(0,2.05,.232,.5,.1,.004,'#1f2a30'),...icon.arrow(-.12,2.05,.07,.2345,'#66cf8d',180),plate(.09,2.05,.2345,.2,.03,.002,'#66cf8d',{finish:'glow'}),
 flat(0,.006,0,.82,.012,.6,'#5f7686',{finish:'rubber'}),...[-.11,.11].map(x=>ext('y',oval(.045,.11,x,.02,14),.003,'#dfe7ea',{at:.0135}))];
/** 자동출입국심사대 세 줄 — 줄마다 여권 판독대와 얼굴 카메라 기둥(초록 화살표 · 붉은 엑스), 닫힌 유리문. 가운데 줄만 열려 있다 */
const egate=()=>[...[-1.5,-.5,.5,1.5].flatMap(x=>[box(x,.5,-.04,.2,1.0,1.7,'#e1e7e9',{finish:'satin',cornerRadius:.03}),flat(x,1.006,-.04,.17,.018,1.62,'#23292d',{finish:'gloss'}),plate(x,.52,.814,.13,.78,.008,NAVY,{finish:'satin'}),side(x,1.26,-.34,.012,.48,.96,'window',{finish:'glass'}),flat(x,1.505,-.34,.022,.02,.98,'silver')]),
 ...[-.5,.5,1.5].flatMap((x,i)=>{const open=i<2,lamp=open?'#5fd48a':'#ee6a5b';return [box(x,1.42,.42,.24,.84,.07,'#2b3438',{finish:'satin',cornerRadius:.02}),plate(x,1.33,.457,.19,.34,.004,'#bfe4f3',{finish:'glow'}),...icon.person(x,1.32,.26,.4605,'#2f6f9c'),ball(x,1.56,.458,.016,.016,.01,'#e8eef0'),plate(x,1.71,.457,.2,.2,.004,'#15201f'),...(open?icon.arrow(x,1.71,.16,.4605,lamp,0):icon.cross(x,1.71,.14,.4605,lamp)),
  box(x,1.05,.66,.19,.05,.26,'#2b3438',{finish:'gloss',rotate:[.4,0,0]}),box(x,1.078,.67,.12,.006,.17,open?'#7fd0ee':'#e58a7d',{finish:'glow',rotate:[.4,0,0]})];}),
 ...[-1,0,1].flatMap(c=>c?[-1,1].flatMap(k=>[plate(R(c+k*.2),.86,-.12,.36,1.0,.016,'#7fb6cf',{finish:'glass'}),plate(R(c+k*.024),.86,-.12,.02,1.0,.026,'silver')]):[-1,1].flatMap(k=>[side(R(c+k*.37),.86,-.3,.016,1.0,.36,'#7fb6cf',{finish:'glass'}),side(R(c+k*.37),.86,-.48,.026,1.0,.02,'silver')]))];
/** 심사대 앞 바닥의 대기선과 발자국 */
const waitLine=()=>[flat(0,.004,.16,3.3,.008,.09,YELLOW,{finish:'matte'}),...[-1,0,1].flatMap(c=>[-1,1].map(k=>ext('y',oval(.05,.13,R(c+k*.1),-.12,14),.006,'#5f7f98',{at:.003,finish:'matte'})))];
/** 벨트형 대기줄 — 받침 원판 위의 기둥 넷 사이에 남색 띠 두 줄 */
const beltLine=()=>[...[-1.15,1.15].flatMap(x=>[-.5,.5].flatMap(z=>[disc(x,.012,z,.16,.024,DARK,{finish:'paint'}),cyl(x,.49,z,.026,.94,'silver',{sides:14}),cyl(x,.95,z,.036,.07,DARK,{sides:14})])),...[-.5,.5].map(z=>plate(0,.94,z,2.24,.05,.006,'#2f5f96',{finish:'satin'})),side(-1.15,.94,0,.006,.05,.94,'#2f5f96',{finish:'satin'})];
/** 포개 세운 빈 수하물 카트 */
const cartRow=()=>[0,1,2].flatMap(i=>{const z=R(.34-i*.3);return [tube([[-.27,.17,R(z-.42)],[-.27,.17,R(z+.42)],[.27,.17,R(z+.42)],[.27,.17,R(z-.42)]],.013,'silver',{bend:.08}),...[-1,1].flatMap(k=>[...wheel(R(k*.24),.075,R(z-.36),.075,{width:.03}),tube([[R(k*.25),.17,R(z-.38)],[R(k*.25),1.0,R(z-.5)]],.013,'silver')]),cyl(0,.05,R(z+.36),.05,.04,'#22282c',{rotate:[0,0,HALF],sides:12}),cyl(0,1.0,R(z-.5),.018,.5,'#2f6f9c',{rotate:[0,0,HALF],sides:12,finish:'rubber'}),flat(0,.18,z,.5,.012,.7,'#cdd4d6',{finish:'paint'}),
 pierced('z',rect(0,.78,.5,.2),[rect(-.12,.78,.2,.15),rect(.12,.78,.2,.15)],.012,'silver',{at:R(z-.36)}),plate(0,.32,R(z+.42),.46,.18,.012,'#e3b23c',{finish:'satin'})];});
/** 탑승교 입구 — 열린 유리문 너머로 비행기 문까지 이어지는 통로 */
const jetway=()=>{const z=.012,W=1.96,q=(a,b,c,d,k,m)=>paint([a,b,c,d],R(z+k*.001),m);
 return [plate(0,1.12,.004,W,2.24,.008,'#5a666d'),q([-.9,.04],[.9,.04],[.36,.62],[-.36,.62],1,'#5f7288'),q([-.9,.04],[-.36,.62],[-.36,1.66],[-.9,2.1],2,'#d9dfe1'),q([.9,.04],[.9,2.1],[.36,1.66],[.36,.62],3,'#c9d1d4'),q([-.9,2.1],[-.36,1.66],[.36,1.66],[.9,2.1],4,'#eef1f1'),q([-.36,.62],[.36,.62],[.36,1.66],[-.36,1.66],5,'#aebac1'),
  ...[[-.78,.24],[-.6,.46]].map(([x],i)=>paint([[x,1.0-i*.02],[x+.13,1.02-i*.02],[x+.13,1.5-i*.04],[x,1.56-i*.05]],R(z+.0065),'#a9d3ea')),...[[.65,0],[.47,1]].map(([x,i])=>paint([[x,1.02-i*.02],[x+.13,1.0-i*.02],[x+.13,1.56-i*.05],[x,1.5-i*.04]],R(z+.0065),'#a9d3ea')),
  q([-.2,2.0],[.2,2.0],[.1,1.72],[-.1,1.72],7,'#fffbe8'),paint(roundRect(.46,.86,.12,0,1.06,4),R(z+.0085),'#f4f7f8'),paint(roundRect(.36,.72,.1,0,1.05,4),R(z+.0095),'#41525d'),q([-.36,.62],[.36,.62],[.36,.68],[-.36,.68],10,YELLOW),
  // 문틀과 옆으로 연 유리문
  ...[-1,1].map(s=>plate(R(s*(W/2+.03)),1.15,.05,.09,2.3,.1,DARK,{finish:'paint'})),box(0,2.24,.06,R(W-.04),.18,.12,'#24415c',{finish:'satin',cornerRadius:.015}),...icon.plane(-.7,2.24,.14,.1225,'#f4f7f8',-45),...icon.arrow(-.45,2.24,.11,.1225,'#f4f7f8',0),
  ...[-1,1].flatMap(s=>[plate(R(s*.74),1.09,.075,.44,2.1,.014,'window',{finish:'glass'}),plate(R(s*.53),1.09,.075,.03,2.1,.024,'silver'),handle(R(s*.56),1.05,.084,.4,{vertical:true})]),plate(0,.012,.06,W,.024,.12,'silver')];};
/** 주기장이 보이는 통창 — 탑승교가 붙은 여객기와 짐차. 폭 5 */
const apron=()=>{const W=5,H=2.2,z=.014;return [...frame(W,H,4,{rail:.42}),plate(0,1.55,.0095,4.9,1.2,.003,'#a9d4ef',{finish:'glow'}),plate(0,1.13,.0115,4.898,.34,.001,'#cde5f1',{finish:'glow'}),...cloud(-1.5,1.86,.36,z),...cloud(1.35,1.98,.28,z),
 ridge(-2.45,2.45,.96,x=>1.06+.05*Math.sin(x*2.3)+.035*Math.sin(x*5.1+1),z,'#8fb0a2'),plate(0,.52,z,4.9,.94,.0015,'#b9c1c5',{finish:'glow'}),plate(0,.94,R(z+.001),4.9,.05,.0015,'#9ec08c',{finish:'glow'}),
 paint([[-2.4,.3],[2.4,.3],[2.4,.335],[-2.4,.335]],R(z+.0012),'#e8cf62'),paint([[.3,.06],[.42,.06],[-.2,.8],[-.26,.8]],R(z+.0012),'#e8ecee'),
 // 관제탑 · 격납고 실루엣
 paint([[1.98,1.0],[2.06,1.0],[2.05,1.36],[2.1,1.4],[2.09,1.5],[1.95,1.5],[1.94,1.4],[1.99,1.36]],R(z+.0008),'#7d909b'),blot(-.1,.41,1.75,.09,R(z+.002),'#8f999e'),
 ...jet(.1,.84,3.9,R(z+.003),{dir:-1,tail:'#d0573f'}),
 // 탑승교 — 왼쪽 터미널에서 앞문으로
 paint([[-2.44,1.0],[-1.42,.86],[-1.42,.6],[-2.44,.64]],R(z+.008),'#dfe4e6'),paint([[-2.44,.92],[-1.5,.8],[-1.5,.72],[-2.44,.79]],R(z+.0086),'#5f7a8a'),paint(rect(-1.44,.73,.16,.36),R(z+.009),'#8d9aa1'),paint(rect(-1.62,.42,.05,.36),R(z+.0076),'#7f8c93'),
 // 짐차와 수레
 paint(roundRect(.34,.15,.03,1.0,.3,3),R(z+.009),YELLOW),paint(rect(.92,.39,.1,.08),R(z+.0095),'#4a565d'),...[1.36,1.72].flatMap(x=>[paint(rect(x,.3,.28,.12),R(z+.009),'#5f7d94'),paint(rect(x,.385,.24,.05),R(z+.0092),'#b5533f')]),...[.9,1.1,1.28,1.44,1.64,1.8].map(x=>blot(x,.21,.028,.028,R(z+.0097),'#2b3236'))];};
/** 수하물 수취대 — 겹쳐 도는 검은 판이 고리로 돌고, 가운데 기둥에 가방 그림 표지. 가방 여덟 */
const carousel=()=>{const A=1.42,Ro=1.06,Ri=.36,ring=(r,cx=0)=>[...arc(R(A),0,r,-90,90,12),...arc(R(-A),0,r,90,270,12)],mid=(Ro+Ri)/2,y=.44;
 // 고리 둘레를 따라 t(0~1) 자리의 점과 방향
 const straight=2*A,turn=Math.PI*mid,total=2*(straight+turn),at=t=>{let s=((t%1)+1)%1*total;if(s<straight)return [-A+s,mid,0];s-=straight;if(s<turn){const a=Math.PI/2-s/mid;return [A+Math.cos(a)*mid,Math.sin(a)*mid,90-a*180/Math.PI];}s-=turn;if(s<straight)return [A-s,-mid,180];s-=straight;const a=-Math.PI/2-s/mid;return [-A+Math.cos(a)*mid,Math.sin(a)*mid,90-a*180/Math.PI];};
 const seam=Array.from({length:44},(_,i)=>{const [x,z,d]=at(i/44);return {...flat(0,0,0,.014,.004,R(Ro-Ri-.06),'#4a5257'),position:[R(x),R(y+.012),R(z)],rotate:[0,R((d+12)*Math.PI/180),0]};});
 const put=(t,parts)=>{const [x,z,d]=at(t);return place(parts,x,R(y+.014),z,d);},lay=(w,h,d,c)=>bag(0,0,0,w,h,d,c,{wheels:false});
 return [pierced('y',ring(Ro),[ring(Ro-.05)],.36,'silver',{at:.23,crease:20}),pierced('y',ring(R(Ro+.03)),[ring(R(Ro-.02))],.07,'#33393d',{at:.43,crease:20,finish:'rubber'}),ext('y',ring(R(Ro-.052)),.05,'#22272a',{at:.025}),pierced('y',ring(R(Ro-.05)),[ring(Ri)],.02,RUBBER,{at:y,crease:20,finish:'rubber'}),...seam,
  ext('y',ring(Ri),.14,'#c8cfd2',{at:.51,crease:20,finish:'steel',bevel:.02}),
  // 표지 기둥
  cyl(0,1.02,0,.05,.9,'silver'),box(0,1.74,0,1.0,.62,.12,'#24415c',{finish:'satin',cornerRadius:.03}),...[1,-1].flatMap(s=>[plate(-.24,1.74,R(s*.0625),.42,.46,.004,YELLOW,{finish:'glow'}),...icon.bag(-.24,1.72,.36,R(s*.066),'#23333f'),...icon.arrow(.24,1.74,.34,R(s*.0635),'#f4f7f8',180)]),
  ...put(.06,lay(.6,.44,.28,'#b5533f')),...put(.19,lay(.46,.62,.27,'#4f6a7d')),...put(.31,holdall(0,0,0,.56,.28,.3,'#6d7f5f')),...put(.42,lay(.62,.42,.27,'#3b4a63')),...put(.56,lay(.44,.6,.27,'#c9983f')),...put(.7,lay(.58,.42,.26,'#7b8f5e')),...put(.82,lay(.44,.56,.26,'#8a5f73')),...put(.94,lay(.48,.36,.24,'#2f7f86'))];};
/** 끌고 온 작은 여행 가방 하나 — 손잡이를 뽑아 세웠다 */
const cabinCase=color=>bag(0,0,0,.38,.55,.24,color,{pull:.4});
/** 공항 표지판 — 짙은 띠에 노란 비행기 칸, 그림 표지와 화살표 */
const sign=list=>[box(0,.2,0,2.1,.4,.06,'#24415c',{finish:'satin',cornerRadius:.02}),plate(-.82,.2,.032,.34,.32,.004,YELLOW,{finish:'glow'}),...icon.plane(-.82,.2,.27,.0355,'#23333f',-45),...list.flatMap((k,i)=>k==='down'?icon.arrow(R(-.36+i*.4),.2,.24,.0325,'#f4f7f8',180):icon[k](R(-.36+i*.4),.2,.28,.0325,'#f4f7f8'))];

// ── 면세점 ──
/** 병 하나 — 여덟모 몸통 · 목 · 뚜껑 */
const bottle=(x,y,z,r,h,glass,cap=GOLD,label)=>[cyl(x,R(y+h*.33),z,r,R(h*.66),glass,{sides:10,finish:'gloss'}),cyl(x,R(y+h*.76),z,R(r*.42),R(h*.2),glass,{sides:8,finish:'gloss'}),cyl(x,R(y+h*.92),z,R(r*.5),R(h*.14),cap,{sides:8,finish:'steel'}),...(label?[cyl(x,R(y+h*.3),z,R(r*1.03),R(h*.26),label,{sides:10})]:[])];
/** 향수병 — 두꺼운 유리 속 빛깔 물, 금빛 뚜껑 */
const perfume=(x,y,z,w,h,d,juice,cap=GOLD,round=false)=>round?[cyl(x,R(y+h*.3),z,R(w/2),R(h*.6),juice,{sides:14,finish:'gloss'}),cyl(x,R(y+h*.72),z,R(w*.26),R(h*.26),cap,{sides:12,finish:'steel'})]:[box(x,R(y+h*.31),z,w,R(h*.62),d,juice,{finish:'gloss',cornerRadius:R(w*.12)}),box(x,R(y+h*.76),z,R(w*.44),R(h*.28),R(d*.7),cap,{finish:'steel',cornerRadius:.006})];
const giftBox=(x,y,z,w,h,d,m,ribbon='#d9b75f')=>[box(x,R(y+h/2),z,w,h,d,m,{finish:'satin',cornerRadius:.006}),plate(x,R(y+h/2),z,R(w*.14),R(h+.004),R(d+.004),ribbon)];
/** 불 밝힌 벽 진열장 — 얕은 선반 세 단, 층마다 뒤가 밝다. fill(층, 윗면 y, 앞쪽 z) 이 물건을 놓는다(위에서 내려다봐도 윗단에 가리지 않게 앞끝에 세운다) */
const litShelf=(w,fill,{side='#4a3d35',back='#fbeecb',top='#c9a35a'}={})=>[plate(0,1.12,-.15,w,2.24,.03,side,{finish:'wood'}),...[-1,1].map(s=>plate(R(s*(w/2-.02)),1.12,-.02,.04,2.24,.24,side,{finish:'wood'})),plate(0,2.17,-.05,R(w-.08),.14,.17,side,{finish:'wood'}),plate(0,2.17,.038,R(w-.1),.1,.006,top,{finish:'glow'}),
 plate(0,.24,0,R(w-.08),.48,.3,side,{finish:'wood'}),...[-1,1].map(s=>plate(R(s*w*.24),.25,.154,R(w*.44),.4,.008,'#5b4b41',{finish:'wood'})),flat(0,.49,.0,R(w-.08),.02,.31,'#e9dfc9',{finish:'gloss'}),
 ...[.5,1.03,1.55].flatMap((y,i)=>[plate(0,R(y+.24),-.132,R(w-.08),.46,.004,back,{finish:'glow'}),...(i?[flat(0,R(y-.012),-.03,R(w-.08),.024,.2,'#e9dfc9',{finish:'gloss'}),plate(0,R(y-.012),.073,R(w-.08),.024,.005,GOLD,{finish:'steel'})]:[]),...fill(i,y,i?.0:.08)])];
const liquor=()=>litShelf(1.9,(i,y,z)=>i===0?[-.76,-.5,-.24,.24,.5,.76].flatMap((x,k)=>giftBox(x,y,z,.2,[.3,.26,.34][k%3],.13,['#7a2f33','#2f4a3f','#33456b','#c9983f','#3a3436','#7a2f33'][k],k>2?'#efe6d2':undefined)).concat(bottle(0,y,z,.062,.36,'#b3702e',GOLD,'#efe6d2')):
 [-.8,-.57,-.34,-.115,.115,.34,.57,.8].flatMap((x,k)=>{const j=(k+i*3)%5;return bottle(x,y,z,[.058,.052,.062,.048,.055][j],[.34,.38,.31,.39,.35][j],['#c07a30','#4a7355','#d29a48','#8a3a3f','#a5673a'][j],['#2c3336',GOLD,'#7a2f33'][k%3],(k+i)%2?'#efe6d2':undefined);}));
/** 화장품 진열장 — 크림 통 · 스킨케어 상자 · 립스틱이 층층이 */
const cosmetic=()=>litShelf(1.9,(i,y,z)=>i===0?[-.74,-.44,-.14,.16,.46,.76].flatMap((x,k)=>giftBox(x,y,z,.22,[.2,.28,.24][k%3],.14,['#e9c6cc','#bcd6dd','#efe3c9','#d9c3de','#e9c6cc','#c9dfc9'][k],['#c9677a','#f4f1e6'][k%2])):
 [-.78,-.52,-.26,0,.26,.52,.78].flatMap((x,k)=>{const m=['#e9a9b4','#a9cfe0','#f0d9a6','#cdb3dc','#b5d6bd'][(k+i*2)%5];return (k+i)%2?[cyl(x,R(y+.065),z,.062,.13,m,{sides:14,finish:'gloss'}),cyl(x,R(y+.15),z,.064,.04,'#f7f4ee',{sides:14,finish:'satin'})]:[box(x,R(y+.12),z,.11,.24,.07,m,{finish:'gloss',cornerRadius:.012}),cyl(x,R(y+.28),z,.026,.08,GOLD,{sides:10,finish:'steel'})];}),{side:'#efe9e0',back:'#fdf1ee',top:'#e9b7c0'});
/** 향수 섬 — 흰 받침 위 세 단에 향수병과 선물 상자, 가운데 불 밝힌 기둥 */
const perfumeIsland=()=>[box(0,.38,0,1.5,.7,1.0,'#f3efe8',{finish:'satin',cornerRadius:.03}),plate(0,.03,0,1.36,.06,.86,'#3a3436'),plate(0,.62,.503,1.4,.03,.006,GOLD,{finish:'steel'}),slab(0,.745,0,1.56,.03,1.06,'#fbf8f1',{r:.03,finish:'gloss'}),box(0,.85,0,1.0,.18,.56,'#f3efe8',{finish:'satin',cornerRadius:.015}),slab(0,.95,0,1.04,.02,.6,'#fbf8f1',{r:.02,finish:'gloss'}),
 box(0,1.27,0,.42,.62,.2,'#3a3436',{finish:'satin',cornerRadius:.015}),...[1,-1].map(s=>plate(0,1.28,R(s*.102),.36,.52,.004,'#f2c9cf',{finish:'glow'})),...perfume(0,1.1,.13,.16,.3,.07,'#e9a9b4'),
 ...[[-.62,'#e9b7c0',0],[-.38,'#f0cf8a',1],[-.12,'#b9d7ea',0],[.14,'#d9b6e0',1],[.4,'#f3c49b',0],[.63,'#bfe0cc',1]].flatMap(([x,m,k])=>perfume(x,.76,.4,k?.13:.12,.2,.07,m,k?'#e9e4da':GOLD,!!k)),
 ...[[-.38,'#e0a1ad',1],[-.14,'#efd9a0',0],[.14,'#a9cfe6',1],[.38,'#dca9c9',0]].flatMap(([x,m,k])=>perfume(x,.96,.22,.12,.22,.07,m,GOLD,!!k)),...giftBox(-.62,.76,-.1,.2,.16,.2,'#c9677a','#f4ecdc'),...giftBox(.63,.76,-.08,.22,.13,.2,'#7fa8b8','#f4ecdc'),...giftBox(.63,.892,-.08,.15,.1,.14,'#e9dfc9','#c9677a')];
/** 선물 상자를 탑처럼 쌓은 둥근 탁자 — 홍삼 · 초콜릿 */
const giftTower=()=>{const row=(y,n,w,z,ms)=>Array.from({length:n},(_,i)=>giftBox(R((i-(n-1)/2)*(w+.03)),y,z,w,.15,.2,ms[i%ms.length],ms===RED?'#e6c878':'#f4ecdc')).flat(),RED=['#a5343a','#8f2c33'],CHO=['#5a3f33','#c9983f'];
 return [ext('y',oval(.6,.5,0,0,28),.7,'#f3ece0',{at:.35,finish:'fabric'}),ext('y',oval(.64,.54,0,0,28),.03,'#fbf8f1',{at:.715,finish:'gloss'}),...row(.73,3,.3,.16,RED),...row(.88,2,.3,.14,RED),...row(1.03,1,.3,.12,RED),...row(.73,3,.26,-.2,CHO),...row(.88,2,.26,-.2,CHO)];};

// ── 항공사 · 운항 ──
/** 노을 진 활주로가 보이는 라운지 창 — 막 떠오르는 여객기. 폭 4.6 */
const runway=()=>{const W=4.6,H=2.1,z=.014;return [...frame(W,H,3,{m:'#5b4a3e',d:.1,t:.06,sill:.1}),plate(0,1.6,.0095,4.5,.94,.003,'#8fabd0',{finish:'glow'}),plate(0,1.36,.0115,4.498,.46,.001,'#efc4a4',{finish:'glow'}),plate(0,1.13,.0125,4.497,.2,.001,'#f8dfae',{finish:'glow'}),blot(-1.05,1.16,.17,.17,z,'#fff4cf'),...cloud(1.25,1.78,.34,z,'#f7dccb'),...cloud(-1.55,1.62,.26,z,'#f3d3c4'),
 ridge(-2.25,2.25,.96,x=>1.05+.07*Math.sin(x*1.9+.6)+.03*Math.sin(x*4.7),R(z+.001),'#8a86a6'),plate(0,.56,R(z+.001),4.498,.9,.0015,'#8ea277',{finish:'glow'}),paint([[-2.25,.2],[2.25,.34],[2.25,.6],[-2.25,.5]],R(z+.003),'#6d747b'),
 ...Array.from({length:9},(_,i)=>paint(rect(R(-2+i*.5),R(.36+i*.0133),.24,.022),R(z+.004),'#f1f3f2')),...Array.from({length:10},(_,i)=>blot(R(-2.1+i*.465),R(.525+i*.0105),.018,.018,R(z+.004),'#fff1b8')),
 ...jet(.35,1.36,2.3,R(z+.004),{tilt:13,tail:'#2f5f96'}),...jet(-1.45,.82,1.25,R(z+.0025),{dir:1,tail:'#c9823f'})];};
/** 관제탑의 기운 창 — 위가 바깥으로 누운 유리 너머로 활주로와 주기장이 내려다보인다. 아래는 창턱과 벽. W 폭, k 는 풍경의 자리(유리에 비쳐 흐려지므로 풍경은 짙게 칠한다) */
function towerWindow(W,k){const z=.012,in2=R(W-.02),half=in2/2,slope=[[.5,.97],[.52,.97],[.1,2.3],[.08,2.3]],at=(u,v)=>[R(u),R(v)],inside=pts=>pts.map(([u,v])=>[Math.max(-half,Math.min(half,u)),v]),plane=(x,y,s,deg,q)=>[...parked(R(x+.05),R(y-.03),s,R(z+.0046),deg,q).map(p=>({...p,material:'#7d868b'})),...parked(x,y,s,R(z+.0052),deg,q)];
 return [plate(0,1.63,.004,in2,1.4,.008,'#7fbdec',{finish:'glow'}),plate(0,1.88,R(z+.0002),R(in2-.002),.26,.001,'#c3e2f4',{finish:'glow'}),...cloud(R(-half*.45),2.14,.34,R(z+.001),'#ffffff'),...(W>4?cloud(R(half*.5),2.1,.42,R(z+.001),'#ffffff'):[]),
  ridge(-half,half,1.72,x=>1.82+.06*Math.sin((x+k)*1.7)+.03*Math.sin((x+k)*4.3),R(z+.0015),'#6f9c8b'),plate(0,1.34,R(z+.002),R(in2-.002),.82,.0015,'#86b45c',{finish:'glow'}),
  // 활주로 — 비스듬한 띠와 가운데 점선, 유도로, 주기장
  paint(inside([at(-half,1.42),at(half,1.58),at(half,1.72),at(-half,1.6)]),R(z+.003),'#4f585f'),...Array.from({length:Math.round(in2/.5)},(_,i)=>{const x=-half+.25+i*.5,y=1.51+(x+half)/in2*.14;return paint(rect(R(x),R(y),.24,.022),R(z+.0036),'#ffffff');}),
  paint(inside([at(-half,.97),at(half,.97),at(half,1.26),at(-half,1.18)]),R(z+.0028),'#98a2a8'),paint([at(-half*.3,1.16),at(-half*.3+.18,1.16),at(half*.1+.12,1.62),at(half*.1,1.62)],R(z+.0026),'#69737a'),
  ...(W>4?[...plane(-2.3,1.12,.74,62),...plane(-1.05,1.1,.74,62),...plane(.7,1.13,.74,62),...plane(2.3,1.66,.6,-78,.5),paint([[1.7,1.0],[3.2,1.0],[3.2,1.24],[2.75,1.32],[1.7,1.24]],R(z+.0044),'#e9eef0'),paint(rect(2.45,1.12,1.3,.08),R(z+.005),'#4f86ab')]:[...plane(-.75,1.1,.7,-40),...plane(.55,1.12,.7,-40)]),
  // 창턱과 아래 벽, 기운 유리와 살, 머리보, 양 끝 마구리
  side(0,.45,.49,W,.9,.02,'#c9d1d4',{finish:'satin'}),flat(0,.935,.265,W,.07,.53,'#dfe4e5',{finish:'satin'}),ext('x',slope,W,'window',{finish:'glass'}),...Array.from({length:Math.round(W/1.1)+1},(_,i)=>ext('x',[[.475,.97],[.53,.97],[.11,2.3],[.055,2.3]],.06,'#4a565d',{at:R(-W/2+.03+i*(W-.06)/Math.round(W/1.1)),finish:'paint'})),plate(0,2.35,.075,W,.1,.15,'#4a565d',{finish:'paint'}),...[-1,1].map(q=>ext('x',[[.02,.0],[.48,.0],[.48,.97],[.09,2.3],[.02,2.3]],.012,'#d3dadd',{at:R(q*(W/2-.006)),finish:'satin'}))];}
/** 기울인 면에 붙인 그림 — 앞(+Z)을 보게 지은 얇은 부품들을 뒤로 a 라디안 눕혀 (x, y, z)에 붙인다 */
const lean=(parts,a,x,y,z)=>parts.map(q=>{const [px,py,pz]=q.position,c=Math.cos(a),n=Math.sin(a);return {...q,rotate:[-a,0,0],position:[R(px+x),R(py*c+pz*n+y),R(-py*n+pz*c+z)]};});
/** 둥근 레이더 화면 — 반지름 r, 동심원 둘과 훑는 빛, 표적 셋 */
const radar=r=>{const o=(k,z,m,h=.002)=>pierced('z',oval(R(r*k),R(r*k),0,0,24),[oval(R(r*k-.006),R(r*k-.006),0,0,24)],h,m,{at:z,finish:'glow'});return [ext('z',oval(R(r*1.1),R(r*1.1),0,0,26),.012,'#1b2b26',{at:.002,finish:'satin'}),ext('z',oval(r,r,0,0,26),.004,'#1f6248',{at:.009,finish:'glow'}),o(.7,.012,'#74e6ab'),o(.38,.012,'#74e6ab'),paint([[0,0],[R(r*.62),R(r*.72)],[R(r*.9),R(r*.3)]],.014,'#5fd99a'),...[[-.45,.28],[.28,-.5],[-.22,-.62]].map(([x,y])=>blot(R(r*x),R(r*y),R(r*.07),R(r*.07),.0155,'#f6e47c'))];};
/** 관제사 콘솔 — 왼쪽 기운 면에 둥근 레이더와 색색의 비행 진행 띠, 오른쪽은 화면 자리. 뒤에 무전기 */
const towerDesk=()=>{const A=1.099,at=t=>[R(.745+.255*t),R(.2-.5*t)],[cy,cz]=at(.5);return [surface(slab(0,.725,.02,1.72,.03,.74,'#46535c',{r:.03,finish:'satin'})),...[-1,1].map(k=>side(R(k*.83),.355,0,.04,.71,.62,'#59666e',{finish:'satin'})),plate(0,.42,-.28,1.62,.55,.03,'#59666e',{finish:'satin'}),
 ext('x',[[-.36,.742],[.22,.742],[.2,.756],[-.3,1.01],[-.36,1.01]],.98,'#5a6973',{at:-.35,finish:'satin'}),...lean(radar(.2),A,-.58,cy,cz),
 ...lean([plate(0,0,.004,.4,.46,.008,'#2b3438'),...[-.1,.1].flatMap((x,k)=>['#f4f1e6','#9fd0ea','#f2c86a','#f4f1e6','#e58a7d','#9fd0ea','#f4f1e6'].map((m,i)=>plate(x,R(.19-i*.062),.012,.175,.044,.01,m,i%2===k?{}:{tone:-.06})))],A,-.1,cy,cz),
 box(.24,.775,-.24,.18,.07,.14,'#2b3438',{finish:'satin',cornerRadius:.01}),plate(.24,.79,-.168,.12,.03,.004,'#f0a53a',{finish:'glow'}),tube([[.24,.8,-.24],[.25,.96,-.2],[.22,1.04,-.08]],.008,'black'),ball(.22,1.04,-.07,.022,.022,.03,'#22282c')];};

// ── 기내 ──
/** 이코노미 세 자리 — 앞이 +Z. 등받이 뒤에는 화면 · 접이식 탁자 · 책자 주머니 */
const cabinSeats=()=>[...[-.5,0,.5].flatMap((x,i)=>{const pad=soft(x,.41,.08,.44,.12,.48,'#3f5f86',{radius:.04,crown:.012,round:2,finish:'fabric'});return [i===1?surface(pad):pad,
  ...lean([soft(0,.32,-.05,.44,.64,.1,'#3f5f86',{radius:.045,round:2,finish:'fabric'}),soft(0,.65,-.035,.3,.18,.09,'#4f719a',{radius:.04,round:2,finish:'fabric'}),plate(0,.66,.014,.26,.15,.01,'#f4f3ee',{finish:'fabric'}),
   ext('z',roundRect(.44,.74,.03,0,.37,3),.03,'#d5dadc',{at:-.115,finish:'satin'}),plate(0,.57,-.135,.33,.22,.012,'#1d2529'),plate(0,.57,-.143,.29,.18,.006,['#5fb0dc','#e9a35f','#6fc39a'][i],{finish:'glow'}),plate(0,.31,-.141,.38,.2,.024,'#f1f2f0',{finish:'satin'}),plate(0,.425,-.14,.05,.025,.026,DARK),plate(.05,.16,-.142,.14,.12,.01,'#f1c25a'),plate(0,.08,-.146,.36,.13,.034,'#53626c')],.12,x,.45,-.13)];}),
 ...[-.75,-.25,.25,.75].flatMap(x=>[box(x,.6,.06,.05,.045,.4,'#cfd5d7',{finish:'satin',cornerRadius:.008}),plate(x,.48,-.1,.035,.24,.05,'#aeb8bc')]),...[-.52,.52].flatMap(x=>[tube([[x,.36,.2],[x,.02,.26]],.018,'silver'),tube([[x,.36,-.12],[x,.02,-.2]],.018,'silver'),flat(x,.01,.03,.05,.02,.56,'silver')]),plate(0,.33,.06,1.44,.05,.42,'#8b979c')];
/** 기체 옆벽 — 둥근 창이 줄지은 흰 판과 머리 위 짐칸. 폭 6.74 */
const cabinWall=()=>{const W=6.74,n=11,pitch=.6,xs=Array.from({length:n},(_,i)=>R((i-(n-1)/2)*pitch)),yw=1.1;return [plate(0,.7,.012,W,1.4,.012,'#6fb1e2',{finish:'glow'}),...[[-2.55,.98,.4],[-1.0,1.08,.44],[1.2,.98,.4],[2.6,1.1,.36]].flatMap(([x,y,k])=>cloud(x,y,k,.0205)),paint([[-.35,.9],[1.15,.95],[.72,1.07],[-.1,1.02]],.022,'#d5dce0'),paint([[1.0,.96],[1.16,.95],[1.1,1.2],[1.03,1.2]],.0225,'#d0573f'),
  pierced('z',rect(0,.82,W,1.64),xs.map(x=>oval(.135,.2,x,yw,18)),.05,'#eef0ee',{at:.055,finish:'satin'}),...xs.map(x=>pierced('z',oval(.175,.24,x,yw,20),[oval(.136,.201,x,yw,18)],.014,'#c3cdd1',{at:.086,finish:'satin'})),...[1,4,8].map(i=>plate(xs[i],R(yw+.12),.052,.26,.16,.01,'#f8f8f4')),
  plate(0,.32,.09,W,.62,.02,'#cfd6d8',{finish:'satin'}),plate(0,.64,.092,W,.02,.026,'#aab5ba'),
  // 짐칸 — 앞이 둥근 긴 함, 칸마다 이음과 손잡이, 아래에 비치는 불빛
  ext('x',[[.02,1.92],[.3,1.9],[.36,1.98],[.36,2.16],[.3,2.27],[.02,2.32]],W,'#f3f4f1',{finish:'satin',crease:30}),plate(0,1.64,.05,W,.6,.04,'#e6eae9',{finish:'satin'}),...Array.from({length:6},(_,i)=>side(R(-2.55+i*1.02),2.09,.334,.014,.36,.064,'#8b979c')),...Array.from({length:7},(_,i)=>plate(R(-3.06+i*1.02),2.02,.365,.2,.04,.014,'#5f6d75',{finish:'satin'})),flat(0,1.894,.2,R(W-.04),.012,.12,'#fff4cf',{finish:'glow'})];};
/** 통로를 오가는 음료 카트 — 좁고 긴 알루미늄 함 위에 주전자 · 컵 · 주스 */
const cabinTrolley=()=>[box(0,.5,0,.31,.8,.8,'#c6ced1',{finish:'steel',cornerRadius:.015}),plate(0,.5,.404,.27,.7,.01,'#2f5f86',{finish:'satin'}),plate(0,.78,.412,.12,.03,.014,'#eef1f1'),...[-1,1].map(k=>side(R(k*.157),.52,0,.006,.62,.7,'#b3bdc1',{finish:'steel'})),slab(0,.93,0,.33,.05,.84,'#dfe4e5',{r:.03,finish:'satin'}),...[-1,1].flatMap(a=>[-1,1].flatMap(c=>castor(R(a*.11),R(c*.33),{r:.04}))),
 cyl(-.06,1.05,.24,.05,.2,'#c7ced1',{finish:'steel',sides:16}),cyl(-.06,1.165,.24,.03,.03,'#2b3236'),...[['#e88f3a',.07,.26],['#c9473a',.07,.12]].map(([m,x,z])=>box(x,1.05,z,.09,.2,.09,m,{finish:'satin',cornerRadius:.008})),...[0,1,2].map(i=>cyl(.06,R(.985+i*.03),-.08,.034,.06,'#f7f8f6',{sides:14})),...[-.02,-.16].map(z=>cyl(-.08,1.0,z,.032,.09,'#e9f1f3',{sides:14,finish:'gloss'})),ext('y',roundRect(.27,.24,.02,0,-.3,3),.012,'#e9e4da',{at:.962}),...[[-.06,-.3],[.06,-.3]].map(([x,z])=>box(x,.99,z,.08,.04,.14,'#d9a65a',{finish:'satin',cornerRadius:.01}))];
/** 갤리 — 카트 칸과 서랍, 커피 메이커가 짜여 들어간 기내 조리대. 앞이 +Z */
const galley=()=>{const S={finish:'steel'},lid='#d9dfe0';return [box(0,.98,-.02,2.0,1.96,.56,'#c3cbce',{finish:'steel',cornerRadius:.02}),plate(0,.045,.24,1.9,.09,.06,'#2b3236'),
 // 아래 — 카트 다섯 칸
 ...[-.78,-.39,0,.39,.78].flatMap((x,i)=>[plate(x,.52,.268,.35,.82,.016,i===2?'#2f5f86':lid,S),plate(x,.83,.28,.14,.035,.014,DARK),plate(x,.16,.28,.1,.03,.012,'#c9453a')]),slab(0,.99,.05,2.0,.03,.6,'#eef1f1',{r:.02,finish:'steel'}),
 // 가운데 — 움푹 들어간 조리대의 커피 메이커 · 주전자 · 컵
 plate(0,1.22,.262,1.9,.4,.004,'#5b676e',{finish:'satin'}),...[-.62,-.24].flatMap(x=>[box(x,1.2,.2,.26,.34,.16,DARK,{finish:'satin',cornerRadius:.012}),plate(x,1.3,.284,.18,.06,.006,'#79c8ea',{finish:'glow'}),cyl(x,1.1,.3,.06,.13,'#6b4a34',{sides:14,finish:'gloss'})]),...[.1,.2,.3].map(x=>cyl(x,1.06,.29,.035,.1,'#f7f8f6',{sides:12})),box(.66,1.09,.27,.34,.16,.12,'#e9a35f',{finish:'satin',cornerRadius:.02}),
 // 위 — 빗장이 달린 수납 칸
 ...[-.74,-.25,.25,.74].flatMap((x,i)=>[plate(x,1.68,.268,.46,.42,.016,lid,S),plate(x,1.52,.28,.09,.03,.014,'#c9453a')]),plate(0,1.95,.24,1.96,.03,.1,'#fff4cf',{finish:'glow'})];};

// ── 열차 ──
/** 차창 밖 들판 — 하늘 · 산 · 논밭 · 마을과 전신주. w 폭, 바닥 y0 ~ 꼭대기 y1 */
const fields=(w,y0,y1,z)=>{const h=y1-y0,Y=t=>R(y0+h*t),half=w/2;return [plate(0,Y(.75),z,w,R(h*.5),.0015,'#9ccdee',{finish:'glow'}),plate(0,Y(.58),R(z+.0004),w,R(h*.16),.0015,'#d3e9f2',{finish:'glow'}),...cloud(R(-half*.55),Y(.86),.34,R(z+.001)),...cloud(R(half*.42),Y(.9),.42,R(z+.001)),
 ridge(-half,half,Y(.42),x=>Y(.6+.1*Math.sin(x*1.35+.4)+.04*Math.sin(x*3.1)),R(z+.0012),'#7fa58f'),plate(0,Y(.26),R(z+.002),w,R(h*.52),.0015,'#a9c676',{finish:'glow'}),
 ...[[-.95,'#dcc765'],[-.3,'#8fb562'],[.32,'#e0cf78'],[.86,'#93b867']].map(([u,m])=>paint([[R(half*(u-.3)),Y(.02)],[R(half*(u+.16)),Y(.02)],[R(half*(u*.93+.1)),Y(.4)],[R(half*(u*.93-.13)),Y(.4)]].map(([a,b])=>[Math.max(-half,Math.min(half,a)),b]),R(z+.0026),m)),
 ...[[-.62,'#c9573f'],[-.52,'#5f7d94'],[.1,'#c9573f'],[.62,'#b5714f'],[.71,'#5f7d94']].flatMap(([u,m])=>[paint(rect(R(half*u),Y(.42),.2,R(h*.1)),R(z+.0032),'#f3ede0'),paint([[R(half*u-.13),Y(.47)],[R(half*u+.13),Y(.47)],[R(half*u+.05),Y(.55)],[R(half*u-.05),Y(.55)]],R(z+.0038),m)]),...[-.8,-.18,.42,.92].map(u=>blot(R(half*u),Y(.42),.12,R(h*.09),R(z+.0034),'#5f8f5a'))];};
/** 열차 옆벽 — 넓은 창 셋과 짐 선반. 폭 6.74 */
const trainWall=()=>{const W=6.74,xs=[-2.2,0,2.2],yw=1.2,ww=1.86,wh=.86;return [...fields(6.6,.5,1.72,.012),pierced('z',rect(0,1.17,W,2.34),xs.map(x=>roundRect(ww,wh,.12,x,yw,4)),.05,'#ece7dc',{at:.055,finish:'satin'}),...xs.map(x=>pierced('z',roundRect(R(ww+.1),R(wh+.1),.16,x,yw,4),[roundRect(ww,wh,.12,x,yw,4)],.02,'#59666e',{at:.09,finish:'satin'})),plate(2.2,R(yw+.33),.05,1.84,.2,.012,'#d9c9a5',{finish:'fabric'}),
 plate(0,.34,.09,W,.68,.02,'#c9b391',{finish:'wood'}),plate(0,.69,.094,W,.022,.028,'#8b979c',{finish:'steel'}),plate(0,.08,.106,W,.1,.02,'#59666e',{finish:'grille'}),...[-3.24,-1.1,1.1,3.24].map(x=>plate(x,1.4,.1,.12,1.4,.03,'#e1dacb',{finish:'satin'})),
 // 짐 선반 — 받침대 위의 유리 판과 앞 난간, 가방들
 ...[-3.24,-1.1,1.1,3.24].map(x=>ext('x',[[.08,1.86],[.4,1.93],[.4,1.955],[.08,1.955]],.03,'silver',{at:x})),flat(0,1.965,.25,6.6,.012,.3,'window',{finish:'glass'}),tube([[-3.3,2.0,.42],[3.3,2.0,.42]],.014,'silver'),tube([[-3.3,2.0,.12],[3.3,2.0,.12]],.01,'silver'),
 ...holdall(-2.35,1.972,.25,.52,.24,.24,'#a8734f'),...bag(-1.55,1.972,.25,.5,.24,.26,'#4f6a7d',{wheels:false}),...holdall(.45,1.972,.25,.46,.22,.24,'#6d7f5f'),...bag(2.5,1.972,.25,.54,.26,.27,'#b5533f',{wheels:false}),plate(0,2.3,.1,W,.06,.06,'#fff4cf',{finish:'glow'})];};
/** 열차 두 자리 좌석 — 넓은 머리 받침과 나무 팔걸이, 모서리 손잡이. 앞이 +Z */
const trainSeats=()=>[...[-.25,.25].flatMap((x,i)=>{const pad=soft(x,.42,.06,.47,.13,.5,'#3f7a6d',{radius:.045,crown:.014,round:2,finish:'fabric'});return [i?pad:surface(pad),...lean([soft(0,.32,-.06,.47,.66,.13,'#3f7a6d',{radius:.05,round:2,finish:'fabric'}),soft(0,.66,-.04,.42,.2,.12,'#4f8f80',{radius:.05,round:2,finish:'fabric'}),plate(0,.68,.026,.34,.15,.01,'#f4f1e6',{finish:'fabric'})],.14,x,.46,-.13)];}),
 ...lean([box(0,.36,-.145,.98,.76,.04,'#d9cdb6',{finish:'satin',cornerRadius:.02}),plate(0,.3,-.17,.6,.2,.02,'#8b979c',{finish:'satin'}),...[-1,1].map(k=>tube([[k*.5,.66,-.14],[k*.55,.72,-.1],[k*.55,.6,-.1]],.013,'silver'))],.14,0,.46,-.13),
 ...[-.52,0,.52].flatMap(x=>[box(x,.63,.05,.055,.04,.44,'wood',{cornerRadius:.014}),plate(x,.5,-.12,.04,.24,.06,'#8b979c')]),box(0,.2,.02,.5,.3,.36,'#59666e',{finish:'paint',cornerRadius:.03}),flat(0,.012,.02,.62,.024,.46,DARK,{finish:'paint'})];
/** 마주 앉은 좌석 사이의 창가 탁자 — 도시락 · 커피 · 귤 */
const trainTable=()=>[surface(slab(0,.7,0,.46,.03,.96,'#e9e0cc',{r:.05,finish:'satin'})),plate(0,.35,-.1,.06,.68,.06,'silver'),flat(0,.012,-.1,.3,.024,.42,DARK,{finish:'paint'}),plate(0,.67,0,.4,.03,.84,'#8b979c'),
 ...[[-.08,-.3,'#8a5f3f'],[.12,-.2,'#8a5f3f']].flatMap(([x,z,m])=>[cyl(x,.77,z,.035,.11,'#f7f8f6',{sides:14}),cyl(x,.83,z,.037,.014,m,{sides:14})]),...[[.08,-.38],[.03,-.42],[.1,-.44]].map(([x,z])=>ball(x,.745,z,.03,.027,.03,'#e88f3a',{finish:'satin'}))];
/** 객실 끝 자동문 — 큰 유리와 문 위의 노선 표시등. 폭 1.2 */
const trainDoor=()=>[plate(0,1.13,.02,1.36,2.26,.04,'#d9cdb6',{finish:'satin'}),plate(0,1.0,.05,1.0,2.0,.03,'#8b979c',{finish:'steel'}),plate(0,1.16,.068,.72,1.4,.008,'#9fc3d3',{finish:'gloss'}),plate(0,1.16,.0735,.02,1.4,.004,'#8b979c'),handle(.42,1.05,.066,.34,{vertical:true}),plate(0,2.14,.05,1.1,.18,.05,'#1d2529'),...[-.38,-.13,.12,.37].map((x,i)=>plate(x,2.14,.0765,.2,.05,.004,i===1?'#5fd48a':'#f0a53a',{finish:'glow'})),ball(0,1.5,.076,.014,.014,.008,'#e05a4a',{finish:'glow'})];
/** 앞쪽을 낮게 잘라 낸 차체 — 은빛 옆판과 푸른 띠, 잘린 두께. 폭 6.74 */
const trainCut=()=>[plate(0,.28,0,6.74,.5,.1,'#c9d1d4',{finish:'steel'}),plate(0,.36,.0515,6.74,.14,.003,'#2f5f96',{finish:'satin'}),plate(0,.26,.0515,6.74,.03,.003,'#e3b23c',{finish:'satin'}),plate(0,.54,0,6.74,.02,.11,'#f3f4f1'),plate(0,.06,.01,6.6,.12,.07,DARK),...[-2.6,-.4,1.8].map(x=>plate(x,.28,.052,.012,.48,.003,'#8b979c'))];
/** 선로 — 자갈 위의 침목과 레일 두 줄(바닥과 같은 높이). 길이 L(x) */
const track=L=>[flat(0,.003,0,L,.006,1.3,'#b3aca0',{finish:'stone'}),...Array.from({length:Math.round(L/.45)},(_,i)=>flat(R(-L/2+.225+i*.45),.0085,0,.2,.005,1.12,'#8b7a66',{finish:'matte'})),...[-.36,.36].flatMap(z=>[flat(0,.014,z,L,.007,.09,'#7c868b',{finish:'steel'}),flat(0,.0185,z,L,.004,.045,'#d5dbdd',{finish:'steel'})])];
/** 문 옆 짐칸 — 세 층 선반에 여행 가방 */
const trainRack=()=>[...[-1,1].flatMap(a=>[-1,1].map(c=>tube([[a*.42,.0,c*.26],[a*.42,1.5,c*.26]],.018,'silver'))),...[.08,.78].map(y=>flat(0,y,0,.84,.03,.54,'#8b979c',{finish:'steel'})),tube([[-.42,1.5,.26],[.42,1.5,.26]],.014,'silver'),tube([[-.42,1.5,-.26],[.42,1.5,-.26]],.014,'silver'),...bag(-.2,.095,0,.38,.58,.26,'#c9983f',{wheels:false}),...bag(.21,.095,.02,.36,.5,.25,'#3b4a63',{wheels:false}),...bag(-.12,.795,0,.5,.4,.27,'#8a5f73',{wheels:false}),...holdall(.27,.795,.02,.26,.2,.3,'#5f7d94')];
/** 정비고에 들어온 전동차 앞머리 — 검은 앞유리와 전조등, 연결기. 지붕에는 냉방기와 접은 집전기. 앞이 +Z */
const trainFront=()=>{const shell=(w,k=0)=>[[-w,.46],[w,.46],[w,2.28],...arc(R(w-.42),2.28,.42,0,72,5).slice(1),...arc(R(-w+.42),2.28,.42,108,180,5).slice(0,-1),[-w,2.28]].map(([a,b])=>[R(a),R(b-k)]),X=1.252;return [ext('z',shell(1.25),3.2,'#cfd7da',{at:-.12,finish:'steel',crease:30}),ext('z',shell(1.22,.02),.2,'#e9edee',{at:1.57,finish:'gloss',bevel:.05,crease:30}),
 // 앞얼굴
 ext('z',roundRect(2.14,.98,.16,0,1.86,5),.02,'#12191d',{at:1.675,finish:'gloss'}),plate(0,1.0,1.676,2.2,.44,.016,'#2f6f9c',{finish:'gloss'}),plate(0,1.25,1.677,2.2,.04,.016,YELLOW,{finish:'gloss'}),plate(0,1.42,1.688,.62,1.2,.012,'#20282c',{finish:'gloss'}),plate(0,1.86,1.696,.5,.72,.006,'#34444d',{finish:'gloss'}),
 ...[-.68,.68].map(x=>plate(x,2.24,1.689,.52,.12,.008,'#f0a53a',{finish:'glow'})),...[-.86,.86].flatMap(x=>[cyl(x,1.02,1.69,.1,.03,'#dfe5e7',{rotate:[HALF,0,0],sides:20}),cyl(x,1.02,1.708,.075,.01,'#fff6d8',{rotate:[HALF,0,0],sides:20,finish:'glow'}),cyl(R(x*.72),1.02,1.7,.05,.02,'#c9453a',{rotate:[HALF,0,0],sides:16,finish:'glow'})]),
 ...[-.62,.62].map(x=>tube([[x,1.4,1.7],[R(x*.55),1.98,1.7]],.012,'black')),plate(0,.33,1.5,2.0,.34,.14,DARK,{finish:'satin'}),box(0,.52,1.78,.3,.2,.34,'#59666e',{finish:'paint',cornerRadius:.03}),cyl(0,.52,1.98,.11,.08,'#3b454a',{rotate:[HALF,0,0],sides:18}),...[-.5,.5].map(x=>tube([[x,.6,1.64],[x,.42,1.8],[R(x*.8),.4,1.62]],.02,'black')),
 // 옆 — 문과 창, 띠
 ...[-1,1].flatMap(k=>[side(R(k*X),1.12,-.12,.008,.16,3.18,'#2f6f9c',{finish:'gloss'}),side(R(k*X),1.38,.72,.012,1.72,1.02,'#aebbc1',{finish:'steel'}),...[-.25,.25].map(d=>side(R(k*(X+.006)),1.62,R(.72+d),.008,.74,.36,'#22303a',{finish:'gloss'})),side(R(k*(X+.007)),1.38,.72,.008,1.7,.02,'#59666e'),...[-.4,-1.22].map(z=>side(R(k*(X+.002)),1.66,z,.012,.7,.62,'#22303a',{finish:'gloss'}))]),
 // 대차와 바퀴
 ...[-.95,.75].flatMap(z=>[...[-1,1].flatMap(k=>[cyl(R(k*.62),.4,R(z-.34),.36,.1,'#7c868b',{rotate:[0,0,HALF],finish:'steel'}),cyl(R(k*.62),.4,R(z+.34),.36,.1,'#7c868b',{rotate:[0,0,HALF],finish:'steel'}),box(R(k*1.0),.42,z,.16,.22,1.1,'#4a565d',{finish:'paint',cornerRadius:.03})])]),
 // 지붕
 ...[-1.05,.35].map(z=>box(0,2.76,z,1.3,.16,.82,'#dfe5e7',{finish:'paint',cornerRadius:.03})),...[-1.05,.35].flatMap(z=>[-.32,.32].map(x=>cyl(x,2.845,z,.2,.02,'#8b979c',{finish:'grille',sides:20}))),tube([[-.4,2.74,-.52],[-.4,2.86,-.2],[-.4,2.9,-.56]],.016,'#8a4a3f'),tube([[.4,2.74,-.52],[.4,2.86,-.2],[.4,2.9,-.56]],.016,'#8a4a3f'),tube([[-.7,2.91,-.56],[.7,2.91,-.56]],.02,'#4a565d')];};
/** 점검 피트 — 레일 사이가 아래로 파인 자리. 노랑 · 검정 테두리와 옆벽의 등(바닥과 같은 높이) */
const pit=()=>[flat(0,.003,0,3.1,.006,5.5,'#c3c8c6',{finish:'matte'}),flat(0,.0075,0,1.0,.005,5.5,'#3b4449',{finish:'matte'}),flat(-.4,.0105,0,.2,.004,5.48,'#717c82',{finish:'matte'}),...[-2.3,-1.5,-.7,.1,.9,1.7,2.4].map(z=>flat(-.4,.0135,z,.09,.003,.34,'#fff3c4',{finish:'glow'})),...[-1,1].flatMap(k=>[flat(R(k*.565),.0095,0,.13,.007,5.5,YELLOW,{finish:'matte'}),...Array.from({length:14},(_,i)=>flat(R(k*.565),.0135,R(-2.6+i*.4),.13,.002,.13,'#2b3236',{finish:'matte'})),flat(R(k*.7),.011,0,.1,.01,5.5,'#8b979c',{finish:'steel'}),flat(R(k*.7),.0175,0,.05,.005,5.5,'#dfe5e7',{finish:'steel'})])];
/** 빼 놓은 열차 대차 — 바퀴 넷과 굵은 용수철, 전동기. 굴대가 x */
const bogie=()=>[...[-.68,.68].flatMap(z=>[...[-1,1].flatMap(k=>[cyl(R(k*.56),.42,z,.42,.09,'#aab4b8',{rotate:[0,0,HALF],finish:'steel'}),cyl(R(k*.612),.42,z,.3,.02,'#7c868b',{rotate:[0,0,HALF],finish:'steel'}),cyl(R(k*.5),.42,z,.46,.03,'#c3ccd0',{rotate:[0,0,HALF],finish:'steel'}),box(R(k*.76),.44,z,.2,.26,.3,'#4a565d',{finish:'paint',cornerRadius:.04}),...[0,1,2,3].map(i=>cyl(R(k*.76),R(.6+i*.045),z,.09,.026,YELLOW,{sides:16,finish:'satin'}))]),cyl(0,.42,z,.075,1.2,'#8b979c',{rotate:[0,0,HALF],finish:'steel'}),cyl(0,.5,R(z*.52),.19,.56,'#2f5f86',{rotate:[0,0,HALF],finish:'paint'})]),
 ...[-1,1].map(k=>ext('x',[[-1.12,.78],[-.5,.78],[-.36,.62],[.36,.62],[.5,.78],[1.12,.78],[1.12,.9],[-1.12,.9]],.18,'#59666e',{at:R(k*.76),finish:'paint',bevel:.015})),box(0,.76,0,1.4,.22,.42,'#59666e',{finish:'paint',cornerRadius:.03}),...[-1,1].flatMap(k=>[cyl(R(k*.5),.94,0,.2,.14,'#22282c',{finish:'rubber'}),cyl(R(k*.5),1.02,0,.16,.03,'#aab4b8',{finish:'steel'})])];

// ── 선박 ──
/** 바다 — 하늘 · 수평선 · 물결. 가운데 높이 hy 가 수평선 */
const sea=(w,y0,hy,y1,z)=>[plate(0,R((hy+y1)/2),z,w,R(y1-hy),.0015,'#9fcfee',{finish:'glow'}),plate(0,R(hy+.09),R(z+.0004),w,.18,.0015,'#d9ecf4',{finish:'glow'}),...cloud(R(-w*.3),R(hy+(y1-hy)*.62),.36,R(z+.001)),...cloud(R(w*.26),R(hy+(y1-hy)*.7),.42,R(z+.001)),plate(0,R((y0+hy)/2),R(z+.0014),w,R(hy-y0),.0015,'#2f7fa6',{finish:'glow'}),plate(0,R(hy-.045),R(z+.0018),w,.09,.0015,'#5fa5c4',{finish:'glow'}),
 ...Array.from({length:Math.round(w*3)},(_,i)=>{const u=(i*.618)%1,v=(i*.377)%1;return paint(rect(R(-w/2+.15+u*(w-.3)),R(y0+.03+v*(hy-y0-.12)),R(.14+.2*(1-v)),.011),R(z+.0024),'#bfe0ea');})];
/** 조타실 앞 창 — 굵은 흰 틀 너머로 컨테이너를 실은 뱃머리와 바다. 위에는 둥근 계기 셋. 폭 5.7 */
const shipWindow=()=>{const W=5.7,z=.012,row=(y,h,w,n,k)=>Array.from({length:n},(_,i)=>paint(rect(R((i-(n-1)/2)*w/n),R(y+h/2),R(w/n-.02),R(h-.012)),R(z+.006+k*.001),['#c9573f','#3f6f9c','#d9a23f','#5f8f6a','#8a4f4a','#7fa3b5'][(i*2+k*3)%6]));
 return [...sea(5.6,.86,1.62,2.05,z),paint([[-1.95,.86],[1.95,.86],[.5,1.6],[0,1.74],[-.5,1.6]],R(z+.004),'#e9ecec'),paint([[-1.85,.86],[1.85,.86],[.46,1.58],[0,1.7],[-.46,1.58]],R(z+.0048),'#8f4b3c'),...row(.9,.21,3.1,7,1),...row(1.12,.16,2.35,7,2),...row(1.29,.12,1.75,7,3),...row(1.42,.09,1.3,7,4),paint(rect(0,1.76,.035,.44),R(z+.0115),'#f1f3f2'),paint(rect(0,1.86,.3,.025),R(z+.0115),'#f1f3f2'),
  pierced('z',rect(0,1.18,W,2.36),Array.from({length:6},(_,i)=>roundRect(.8,1.06,.12,R((i-2.5)*.94),1.42,4)),.1,'#eef1f0',{at:.09,finish:'satin'}),...Array.from({length:6},(_,i)=>pierced('z',roundRect(.88,1.14,.15,R((i-2.5)*.94),1.42,4),[roundRect(.8,1.06,.12,R((i-2.5)*.94),1.42,4)],.03,'#59666e',{at:.15,finish:'paint'})),...[1,3,4].map(i=>tube([[R((i-2.5)*.94-.2),1.93,.168],[R((i-2.5)*.94+.12),1.3,.168]],.011,'#22282c')),
  plate(0,.42,.15,W,.05,.03,'#b9c4c8'),...[-1.0,0,1.0].flatMap((x,i)=>[cyl(x,2.16,.155,.13,.05,GOLD,{rotate:[HALF,0,0],sides:24,finish:'steel'}),cyl(x,2.16,.183,.11,.01,'#f7f6ef',{rotate:[HALF,0,0],sides:24}),paint(turned([[-.05,-.2],[.05,-.2],[0,.85]],x,2.16,.1,[40,-20,95][i]),.1905,'#c9453a')])];};
/** 조타실 옆 창 — 등대가 선 해안과 지나가는 배. 폭 3.4 */
const shipSide=()=>{const W=3.4,z=.012;return [...sea(3.3,.86,1.55,2.05,z),ridge(-1.65,-.2,1.53,x=>1.56+.18*Math.max(0,Math.sin((x+1.65)*2.1)),R(z+.003),'#6f9a7a',14),paint([[-.62,1.62],[-.5,1.62],[-.52,1.92],[-.6,1.92]],R(z+.004),'#f6f4ee'),paint(rect(-.56,1.74,.1,.05),R(z+.0046),'#c9453a'),paint(rect(-.56,1.95,.07,.06),R(z+.0046),'#f2c84b'),paint([[-.61,1.98],[-.51,1.98],[-.56,2.03]],R(z+.0046),'#c9453a'),
  paint([[.42,1.5],[1.5,1.5],[1.38,1.38],[.52,1.38]],R(z+.004),'#3b4a63'),...[0,1,2,3].map(i=>paint(rect(R(.72+i*.17),1.55,.15,.1),R(z+.0044),['#c9573f','#d9a23f','#5f8f6a','#3f6f9c'][i])),paint(rect(1.38,1.6,.12,.2),R(z+.0044),'#f4f5f3'),
  pierced('z',rect(0,1.18,W,2.36),[-1.1,0,1.1].map(x=>roundRect(.92,1.06,.12,x,1.42,4)),.1,'#eef1f0',{at:.09,finish:'satin'}),...[-1.1,0,1.1].map(x=>pierced('z',roundRect(1.0,1.14,.15,x,1.42,4),[roundRect(.92,1.06,.12,x,1.42,4)],.03,'#59666e',{at:.15,finish:'paint'})),plate(0,.42,.15,W,.05,.03,'#b9c4c8')];};
/** 조타대 — 살이 여덟인 나무 타륜과 나침반이 있는 기둥 콘솔. 앞이 +Z(키를 잡는 사람 쪽) */
const helm=()=>{const cy=1.04,z=.27,r=.36;return [flat(0,.012,-.02,.8,.024,.6,'#4a565d',{finish:'paint'}),box(0,.5,-.06,.56,.98,.4,'#dfe5e6',{finish:'satin',cornerRadius:.04}),ext('x',[[-.26,.98],[.14,.98],[.12,1.06],[-.26,1.2]],.62,'#3b4a55',{at:0,finish:'satin',bevel:.012}),...lean([cyl(0,0,.012,.1,.03,GOLD,{rotate:[HALF,0,0],sides:22,finish:'steel'}),cyl(0,0,.03,.085,.008,'#f7f6ef',{rotate:[HALF,0,0],sides:22}),paint(turned([[-.12,0],[0,.8],[.12,0]],0,0,.09,30),.036,'#c9453a')],1.2,-.17,1.145,-.08),...[.05,.13,.21].map((x,i)=>ball(x,1.12,.02,.016,.012,.016,['#5fd48a','#f0a53a','#e05a4a'][i],{finish:'glow'})),
 // 타륜
 cyl(0,cy,.16,.035,.2,'silver',{rotate:[HALF,0,0]}),tube(Array.from({length:24},(_,i)=>[R(Math.cos(i/12*Math.PI)*r),R(cy+Math.sin(i/12*Math.PI)*r),z]),.026,'#8a5a36',{closed:true,bend:0,finish:'wood'}),cyl(0,cy,z,.075,.06,GOLD,{rotate:[HALF,0,0],sides:20,finish:'steel'}),...Array.from({length:8},(_,i)=>{const a=(i+.5)/4*Math.PI,c=Math.cos(a),n=Math.sin(a);return tube([[R(c*.06),R(cy+n*.06),z],[R(c*(r+.13)),R(cy+n*(r+.13)),z]],.018,'#a06c42',{finish:'wood'});})];};
/** 조타실 콘솔 — 레이더 둘과 엔진 조절 손잡이, 붉은 수화기. 오른쪽은 화면 자리. 앞이 +Z */
const shipConsole=()=>{const A=.95,cy=1.0,cz=-.02;return [box(0,.44,-.04,1.7,.86,.62,'#d3dadc',{finish:'satin',cornerRadius:.03}),plate(0,.05,.2,1.6,.1,.2,'#3b454a'),surface(slab(0,.885,0,1.74,.03,.74,'#4a5963',{r:.03,finish:'satin'})),ext('x',[[-.34,.9],[.24,.9],[.22,.915],[-.24,1.13],[-.34,1.13]],1.0,'#5d6d78',{at:-.36,finish:'satin'}),...lean(radar(.17),1.13,-.62,1.03,0),...lean(radar(.17),1.13,-.18,1.03,0),
 ...[-.08,.02].map((x,i)=>tube([[R(x+.12),.9,.24],[R(x+.12),1.06,R(.2+i*.1)]],.012,'silver')),...[-.08,.02].map((x,i)=>ball(R(x+.12),1.075,R(.2+i*.1),.028,.028,.028,i?'#c9453a':'#22282c',{finish:'satin'})),box(.78,.93,.2,.1,.05,.24,'#c9453a',{finish:'satin',cornerRadius:.02}),...[0,1,2,3,4].map(i=>ball(R(.3+i*.09),.905,.3,.014,.01,.014,['#5fd48a','#5fd48a','#f0a53a','#e05a4a','#5fd48a'][i],{finish:'glow'})),...[-.5,0,.5].map(x=>plate(x,.5,.272,.46,.56,.006,'#c3ccd0',{finish:'satin'}))];};
/** 해도 탁자 — 바다와 뭍, 항로가 그려진 해도와 컴퍼스 · 자 */
const chartTable=()=>[box(0,.43,0,1.5,.86,.86,'#8a6446',{finish:'wood',cornerRadius:.015}),...[.2,.42,.64].flatMap(y=>[plate(0,y,.434,1.4,.19,.012,'#9b7350',{finish:'wood'}),...[-.4,.4].map(x=>plate(x,y,.444,.16,.02,.014,GOLD,{finish:'steel'}))]),surface(slab(0,.875,0,1.56,.03,.94,'#6f4f38',{r:.02,finish:'wood'})),flat(0,.8925,0,1.3,.004,.8,'#f3efe2',{finish:'matte'}),flat(0,.8955,0,1.22,.003,.72,'#bcdcea',{finish:'matte'}),
 ...[[[-.61,-.36],[-.2,-.36],[-.28,-.2],[-.42,-.08],[-.38,.06],[-.61,.12]],[[.61,.36],[.18,.36],[.26,.24],[.42,.2],[.46,.06],[.61,.02]],[[.05,-.2],[.14,-.24],[.2,-.17],[.12,-.12]]].map(p=>ext('y',p,.003,'#e9d9a6',{at:.898,finish:'matte'})),...[[-.3,.2],[-.12,.12],[.06,.05],[.24,-.05],[.42,-.12]].map(([x,z],i)=>flat(x,.8985,z,.12,.003,.012,'#c9453a',{rotate:[0,.38,0]})),
 ext('y',Array.from({length:16},(_,i)=>{const a=i/8*Math.PI,q=i%4===0?.12:i%2?.035:.07;return [R(-.02+Math.sin(a)*q),R(.24+Math.cos(a)*q)];}),.003,'#3f6f9c',{at:.8995}),tube([[.3,.905,.2],[.36,.99,.12],[.42,.905,.16]],.007,GOLD,{finish:'steel'}),flat(-.35,.902,-.27,.36,.008,.04,'#d9b75f',{finish:'gloss',rotate:[0,.25,0]})];
/** 구명환 — 주황 · 흰색 고리와 둘러맨 줄 */
const lifebuoy=()=>{const r=.27,seg=(a,b)=>arc(0,.36,r,a,b,7).map(([x,y])=>[x,y,.06]);return [...[0,1,2,3].flatMap(i=>[tube(seg(i*90+22,i*90+68),.075,'#e2672f',{bend:.02,radial:12,finish:'satin'}),tube(seg(i*90-22,i*90+22),.077,'#f6f4ee',{bend:.02,radial:12,finish:'satin'})]),tube(Array.from({length:20},(_,i)=>[R(Math.cos(i/10*Math.PI)*(r+.095)),R(.36+Math.sin(i/10*Math.PI)*(r+.095)),.06]),.008,'#e9dfc4',{closed:true,bend:0,radial:6}),plate(0,.36,.006,.1,.1,.012,DARK)];};
/** 자기 나침반대 — 황동 덮개와 붉고 푸른 쇠공 */
const binnacle=()=>[lathe(0,0,0,[[0,0],[.2,0],[.2,.04],[.13,.1],[.12,.72],[.17,.8],[.17,.86],[0,.86]],'#8a5a36',{finish:'wood'}),lathe(0,.86,0,[[.16,0],[.19,.02],[.18,.12],[.1,.22],[0,.25]],GOLD,{finish:'steel'}),plate(0,.96,.165,.14,.08,.03,'#dff0f5',{finish:'gloss'}),...[[-1,'#c9453a'],[1,'#3f8f5f']].flatMap(([k,m])=>[tube([[k*.12,.84,0],[k*.27,.84,0]],.02,GOLD,{finish:'steel'}),ball(R(k*.3),.86,0,.085,.085,.085,m,{finish:'gloss'})])];
// ── 항만 ──
/** 컨테이너 하나 — 골이 진 옆판과 네 기둥, 오른쪽(+X) 끝에 빗장 넷이 달린 문. L 길이 · h 높이 · w 폭, y0 바닥 */
const container=(L,h,w,color,y0=0)=>{const n=Math.round((L-.16)/.19),p=(L-.16)/n,edge=k=>Array.from({length:n},(_,i)=>{const x=-L/2+.08+i*p;return [[x,k*(w/2-.02)],[R(x+p*.38),k*(w/2-.02)],[R(x+p*.5),k*(w/2-.055)],[R(x+p*.88),k*(w/2-.055)]];}).flat().concat([[L/2-.08,k*(w/2-.02)]]),dark={tone:-.22},cy=R(y0+h/2),C={finish:'paint'};
 return [ext('y',[...edge(1),...edge(-1).reverse()].map(q=>q.map(R)),R(h-.12),color,{at:cy,crease:15,...C}),flat(0,R(y0+h-.055),0,R(L-.1),.05,R(w-.08),color,{tone:.12,...C}),...[-.3,-.1,.1,.3].map(u=>flat(R(L*u),R(y0+h-.026),0,.05,.012,R(w-.16),color,C)),
  ...[-1,1].flatMap(k=>[plate(0,R(y0+h-.045),R(k*(w/2-.03)),R(L-.12),.09,.06,color,{...dark,...C}),plate(0,R(y0+.06),R(k*(w/2-.03)),R(L-.12),.12,.06,color,{...dark,...C}),...[-1,1].map(q=>plate(R(q*(L/2-.045)),cy,R(k*(w/2-.045)),.09,R(h-.02),.09,color,{...dark,...C})),...[-1,1].flatMap(q=>[.05,h-.05].map(y=>plate(R(q*(L/2-.05)),R(y0+y),R(k*(w/2-.05)),.108,.1,.108,'#5c666b')))]),
  ...[-1,1].map(k=>side(R(L/2-.035),cy,R(k*(w/4-.02)),.03,R(h-.2),R(w/2-.075),color,C)),...[-.4,-.13,.13,.4].map(u=>cyl(R(L/2-.005),cy,R(u*w*.86),.014,R(h-.16),'#c3ccd0',{sides:8,finish:'steel'})),...[-.27,.27].map(u=>side(R(L/2+.002),R(y0+h*.42),R(u*w*.86),.014,.03,.26,'#c3ccd0')),side(R(L/2-.016),R(y0+h*.78),R(w*.23),.006,.2,.26,'#f1f3f2')];};
const stack=(a,b)=>[...container(3.2,1.42,1.34,a,0),...container(3.2,1.42,1.34,b,1.43)];
/** 컨테이너를 앞에서 집어 올린 리치 스태커 — 노란 차체와 긴 붐, 큰 바퀴. 앞이 +Z */
const reachStacker=()=>{const Y='#e0a62f',a=Math.atan2(.98,3.15),c=Math.cos(a),n=Math.sin(a),beam=(z0,z1,t,off=0)=>{const P=q=>[-1.85+q*c,1.78+q*n+off],[A,B]=[P(z0),P(z1)];return [[A[0]+n*t,A[1]-c*t],[B[0]+n*t,B[1]-c*t],[B[0]-n*t,B[1]+c*t],[A[0]-n*t,A[1]+c*t]].map(q=>q.map(R));},tyre=(x,z,r,w)=>[cyl(x,r,z,r,w,'#262b2e',{rotate:[0,0,HALF],finish:'rubber'}),cyl(x,r,z,R(r*.52),R(w+.012),Y,{rotate:[0,0,HALF],finish:'paint',sides:20}),cyl(x,r,z,R(r*.2),R(w+.03),'#59666e',{rotate:[0,0,HALF],sides:14})];
 return [...[-1,1].flatMap(k=>[...tyre(R(k*.62),.5,.46,.24),...tyre(R(k*.89),.5,.46,.24),...tyre(R(k*.66),-1.3,.42,.26)]),box(0,.74,-.35,.96,.4,2.5,'#4a565d',{finish:'paint',cornerRadius:.03}),box(0,1.06,-1.2,1.24,.46,1.15,Y,{finish:'paint',cornerRadius:.04}),ext('x',[[-2.2,.42],[-1.72,.42],[-1.72,1.42],[-2.02,1.42],[-2.2,1.16]],1.3,Y,{at:0,finish:'paint',bevel:.03}),plate(0,1.0,-2.203,.9,.4,.01,'#2b3236',{finish:'grille'}),...[-.5,.5].map(x=>plate(x,.6,-2.204,.16,.1,.012,'#c9453a',{finish:'gloss'})),
  box(0,.82,.5,1.3,.2,.5,Y,{finish:'paint',cornerRadius:.03}),
  // 운전실 — 옆으로 비켜 앉은 유리 상자
  box(.4,1.02,-.2,.74,.2,.84,'#4a565d',{finish:'paint',cornerRadius:.02}),box(.4,1.5,-.2,.68,.76,.78,'#2c3f4a',{finish:'gloss',cornerRadius:.03}),slab(.4,1.92,-.2,.78,.07,.9,Y,{r:.05,finish:'paint'}),...[-1,1].flatMap(k=>[-1,1].map(q=>plate(R(.4+k*.34),1.5,R(-.2+q*.39),.05,.8,.05,Y,{finish:'paint'}))),cyl(.4,1.99,-.5,.05,.08,'#f0a53a',{finish:'glow',sides:14}),
  // 붐 — 뒤에서 앞으로 뻗은 굵은 들보와 그 속에서 나온 가는 들보, 밀어 올리는 실린더
  ext('x',beam(0,2.6,.2),.42,Y,{at:-.24,finish:'paint',bevel:.015}),ext('x',beam(2.5,3.42,.14),.3,'#59666e',{at:-.24,finish:'paint'}),...[-1,1].map(k=>ext('x',[[-2.05,1.3],[-1.55,1.3],[-1.75,1.86],[-1.95,1.86]],.06,'#4a565d',{at:R(-.24+k*.25),finish:'paint'})),...[-1,1].flatMap(k=>[tube([[R(-.24+k*.27),.92,.34],[R(-.24+k*.27),1.62,.06]],.075,'#4a565d',{finish:'paint'}),tube([[R(-.24+k*.27),1.6,.07],[R(-.24+k*.27),2.24,-.18]],.045,'silver',{finish:'chrome'})]),
  // 집게 — 붐 끝에 매달려 컨테이너 윗모서리 넷을 문다
  cyl(-.24,2.62,1.42,.17,.24,'#4a565d',{finish:'paint',sides:20}),box(0,2.44,1.42,1.7,.16,.42,Y,{finish:'paint',cornerRadius:.02}),box(0,2.44,1.42,2.86,.12,.24,'#59666e',{finish:'paint',cornerRadius:.015}),...[-1,1].map(k=>box(R(k*1.38),2.4,1.42,.14,.16,1.26,Y,{finish:'paint',cornerRadius:.015})),
  ...container(2.94,1.34,1.3,'#2f6a97',.98).map(q=>({...q,position:[q.position[0],q.position[1],R(q.position[2]+1.42)]}))];};
/** 야드 바닥 — 노란 자리 선과 칸 */
const yardLines=()=>[...[-.8,.8].map(z=>flat(0,.004,z,6.6,.008,.08,YELLOW,{finish:'matte'})),...[-3.26,-1.1,1.1,3.26].map(x=>flat(x,.004,0,.08,.0078,1.52,YELLOW,{finish:'matte'}))];

// ── 고속도로 ──
const awning=(w,y,z,m='#c9473a')=>{const n=9;return Array.from({length:n},(_,i)=>ext('x',[[z-.32,R(y+.2)],[z+.3,R(y-.02)],[z+.3,R(y-.1)],[z+.29,R(y-.1)],[z+.285,R(y-.035)],[z-.32,R(y+.18)]],R(w/n),i%2?'#f6f1e6':m,{at:R(-w/2+w/n*(i+.5)),finish:'fabric'}));};
/** 간식 매대의 몸통 — 앞판의 둥근 그림, 상판, 뒤 기둥과 줄무늬 차양 */
const stall=(w,m,dot)=>[box(0,.44,0,w,.84,.7,'#f3ead8',{finish:'satin',cornerRadius:.02}),plate(0,.46,.354,R(w-.12),.56,.008,m,{finish:'satin'}),...[-.6,0,.6].flatMap(x=>[ext('z',oval(.19,.19,x,.46,20),.006,'#fbf3e0',{at:.361}),...dot(x,.46)]),surface(slab(0,.88,0,R(w+.06),.04,.8,'#d9dee0',{r:.03,finish:'steel'})),plate(0,.03,.0,R(w-.1),.06,.6,DARK),...[-1,1].map(k=>cyl(R(k*(w/2-.05)),1.5,-.34,.02,1.24,'silver',{sides:10})),...awning(R(w+.1),1.98,-.02,m)];
/** 호두과자 · 알감자 매대 — 유리 온장고에 수북한 호두과자, 둥근 철판의 감자, 종이컵 */
const stallCake=()=>[...stall(2.1,'#b9562f',(x,y)=>[ext('z',oval(.1,.1,x,y,16),.005,'#b9793f',{at:.3655}),ext('z',oval(.03,.075,x,y,12),.004,'#8f5a2c',{at:.369})]),box(-.55,.94,.08,.86,.08,.46,'#8b979c',{finish:'steel',cornerRadius:.01}),...[[-.55,.31],[-.55,-.15]].map(([x,z])=>plate(x,1.13,z,.86,.3,.01,'window',{finish:'glass'})),...[-.98,-.12].map(x=>side(x,1.13,.08,.01,.3,.46,'window',{finish:'glass'})),flat(-.55,1.285,-.02,.88,.014,.26,'#fff4cf',{finish:'glow'}),
 ...Array.from({length:26},(_,i)=>{const L=i<16?0:i<23?1:2,a=i*2.4,q=[.36,.24,.1][L]*Math.sqrt(((i*.618)%1)*.8+.2);return ball(R(-.55+Math.cos(a)*q),R(1.015+L*.05),R(.12+Math.sin(a)*q*.42),.045,.036,.04,i%3?'#b9793f':'#a4662f',{finish:'satin',segments:[10,6]});}),
 disc(.52,.93,.12,.3,.06,'#3b454a',{finish:'steel'}),disc(.52,.965,.12,.26,.012,'#59483a',{finish:'satin'}),...Array.from({length:15},(_,i)=>{const a=i*2.4,q=.2*Math.sqrt((i+.5)/15);return ball(R(.52+Math.cos(a)*q),.995,R(.12+Math.sin(a)*q),.045,.036,.038,i%4?'#e6bd62':'#d9a544',{finish:'satin',segments:[10,6]});}),
 ...[.86,.95].map((x,i)=>cyl(x,.965,R(-.12+i*.16),.045,.13,'#c9473a',{top:1.3,sides:16})),...[.86,.95].flatMap((x,i)=>[[-.02,0],[.022,.012]].map(([d,e])=>ball(R(x+d),1.045,R(-.12+i*.16+e),.032,.026,.03,'#b9793f',{finish:'satin',segments:[10,6]})))];
/** 꼬치 · 어묵 매대 — 소떡 꼬치와 핫바가 줄지은 쟁반, 김이 오르는 어묵 통 */
const stallSkewer=()=>[...stall(2.1,'#d9942f',(x,y)=>[plate(x,y,.3655,.018,.3,.004,'#a98058',{rotate:[0,0,-.6]}),...[-.07,0,.07].map((d,i)=>ext('z',oval(.045,.045,R(x+d*.56),R(y+d*.82),12),.005,i%2?'#f6efe0':'#c9473a',{at:.369}))]),
 box(-.5,.935,.1,1.0,.05,.5,'#c3ccd0',{finish:'steel',cornerRadius:.012}),
 // 소떡 — 떡과 소시지를 번갈아 꿴 꼬치 다섯, 핫바 다섯
 ...Array.from({length:5},(_,i)=>{const x=R(-.94+i*.1);return [tube([[x,.985,-.1],[x,.985,.38]],.006,'#d9c08f',{radial:5}),...[-.06,.02,.1,.18].map((z,k)=>cyl(x,.99,z,.034,.066,k%2?'#f6efe0':'#c4482f',{rotate:[HALF,0,0],sides:12,finish:'satin'}))];}).flat(),...Array.from({length:5},(_,i)=>{const x=R(-.42+i*.105);return [tube([[x,.985,.12],[x,.985,.38]],.006,'#d9c08f',{radial:5}),soft(x,.993,.04,.07,.06,.24,i%2?'#c98338':'#b8692f',{radius:.028,finish:'satin'})];}).flat(),
 // 어묵 통
 box(.6,1.0,.08,.72,.2,.5,'#b9c4c8',{finish:'steel',cornerRadius:.02}),flat(.6,1.082,.08,.64,.02,.42,'#c99a5e',{finish:'gloss'}),flat(.6,1.09,.08,.012,.03,.42,'#dfe5e7'),...Array.from({length:7},(_,i)=>{const x=R(.36+(i%4)*.13+(i>3?.06:0)),z=i>3?.2:-.02;return [tube([[x,1.08,z],[R(x+.03),1.34,R(z-.03)]],.006,'#d9c08f',{radial:5}),box(x,1.11,z,.06,.07,.024,'#e6c48a',{finish:'satin',cornerRadius:.006})];}).flat(),cyl(.98,.96,.3,.05,.12,'#c9473a',{sides:16})];
/** 주차장과 고속도로가 보이는 휴게소 창 — 버스 · 승용차 · 초록 표지판 · 산. 폭 3.8 */
const roadWindow=()=>{const W=3.8,H=1.75,z=.014,auto=(x,y,s,m,k)=>[paint([[x-.5*s,y],[x+.5*s,y],[x+.5*s,y+.15*s],[x+.3*s,y+.19*s],[x+.18*s,y+.31*s],[x-.2*s,y+.31*s],[x-.34*s,y+.19*s],[x-.5*s,y+.16*s]],R(z+.006+k),m),paint([[x+.24*s,y+.19*s],[x+.15*s,y+.28*s],[x-.17*s,y+.28*s],[x-.27*s,y+.19*s]],R(z+.0066+k),'#33444e'),...[-.3,.3].map(d=>blot(R(x+d*s),y,R(.08*s),R(.08*s),R(z+.007+k),'#22282c'))];
 return [...frame(W,H,3,{m:'#59483a',d:.09,t:.055,sill:.07}),plate(0,1.33,.0095,3.7,.76,.003,'#a5d3ee',{finish:'glow'}),...cloud(-1.1,1.5,.28,z),...cloud(.9,1.56,.3,z),ridge(-1.85,1.85,.9,x=>1.12+.14*Math.sin(x*2.1+.5)+.05*Math.sin(x*5.2),z,'#7fa98b'),ridge(-1.85,1.85,.86,x=>.98+.06*Math.sin(x*3.4),R(z+.001),'#9cc07f'),
  // 고속도로 — 난간과 점선, 초록 표지판
  plate(0,.83,R(z+.002),3.7,.2,.0015,'#7f888e',{finish:'glow'}),...Array.from({length:10},(_,i)=>paint(rect(R(-1.65+i*.37),.83,.2,.014),R(z+.003),'#f4f6f5')),plate(0,.735,R(z+.0032),3.7,.02,.0015,'#dfe5e7',{finish:'glow'}),paint(rect(.35,1.06,.025,.36),R(z+.0036),'#8b979c'),paint(rect(.35,1.24,.62,.24),R(z+.004),'#2f7f55'),paint(rect(.35,1.24,.5,.03),R(z+.0046),'#f4f6f5'),...icon.arrow(.35,1.31,.09,R(z+.006),'#f4f6f5'),
  ...auto(-1.1,.82,.4,'#c9473a',-.002),...auto(1.25,.8,.42,'#f0c04a',-.002),
  // 주차장 — 칸 선과 버스
  plate(0,.38,R(z+.0034),3.7,.68,.0015,'#b3babd',{finish:'glow'}),...[-1.6,-.95,-.3,.35,1.0,1.65].map(x=>paint([[x,.08],[x+.03,.08],[x+.12,.42],[x+.09,.42]],R(z+.0042),'#f4f6f5')),paint(roundRect(1.3,.46,.05,-.95,.42,3),R(z+.007),'#2f6a97'),paint(roundRect(1.18,.17,.03,-.95,.5,3),R(z+.0076),'#2b3a44'),paint(rect(-.95,.28,1.28,.05),R(z+.0076),'#f1c25a'),...[-1.35,-.55].map(x=>blot(x,.19,.07,.07,R(z+.008),'#22282c')),...auto(.55,.26,.72,'#eef1f0',.001),...auto(1.4,.22,.7,'#5f7d94',.0016)];};
/** 요금소 부스 앞벽 — 차 쪽으로 난 창과 받침대. 위는 유리, 반은 열려 있다 */
const tollFront=()=>[box(0,.5,.02,1.8,1.0,.24,'#eef1f0',{finish:'satin',cornerRadius:.02}),plate(0,.66,.143,1.8,.2,.006,'#2f6f9c',{finish:'satin'}),plate(0,.52,.143,1.8,.05,.006,YELLOW,{finish:'satin'}),surface(slab(0,1.015,-.02,1.84,.03,.42,'#c9d1d4',{r:.02,finish:'steel'})),...[-.88,.88].map(x=>plate(x,1.62,.1,.06,1.18,.06,'#8b979c',{finish:'paint'})),plate(0,2.2,.1,1.82,.06,.07,'#8b979c',{finish:'paint'}),plate(-.45,1.6,.1,.82,1.14,.012,'window',{finish:'glass'}),plate(-.03,1.6,.1,.03,1.14,.03,'#8b979c'),
 box(.62,1.1,.14,.2,.14,.12,DARK,{finish:'satin',cornerRadius:.012}),plate(.62,1.12,.202,.14,.06,.004,'#79d692',{finish:'glow'})];
const tollBack=()=>[plate(0,1.1,0,1.8,2.2,.06,'#eef1f0',{finish:'satin'}),plate(0,1.55,.033,1.3,.8,.006,'#9fc3d3',{finish:'gloss'}),pierced('z',rect(0,1.55,1.42,.92),[rect(0,1.55,1.3,.8)],.03,'#8b979c',{at:.034}),plate(0,.62,.032,1.8,.2,.005,'#2f6f9c')];
const tollSide=()=>[side(0,.5,0,.05,1.0,.92,'#eef1f0',{finish:'satin'}),side(0,1.6,0,.012,1.18,.88,'window',{finish:'glass'}),side(0,2.2,0,.05,.05,.92,'#8b979c')];
/** 요금소 차단기 — 노란 함에서 옆(+X)으로 뻗은 빨강 · 흰색 막대 */
const barrier=()=>[box(-1.3,.5,0,.34,1.0,.34,YELLOW,{finish:'paint',cornerRadius:.03}),plate(-1.3,.7,.172,.2,.12,.006,'#22282c'),plate(-1.3,.03,0,.42,.06,.42,DARK),cyl(-1.3,1.05,0,.07,.1,DARK,{sides:16}),cyl(-1.3,1.13,0,.05,.08,'#e05a4a',{finish:'glow',sides:14}),...Array.from({length:9},(_,i)=>box(R(-.98+i*.27),.92,.2,.27,.09,.04,i%2?'#f6f4ee':'#d0473a',{finish:'satin'})),...[-.3,.8].map(x=>ball(x,.92,.225,.022,.022,.012,'#ff8a6b',{finish:'glow'})),tube([[1.36,.9,.2],[1.36,.02,.2]],.014,'silver')];
/** 차로 위 표지 문틀 — 두 기둥 사이의 들보에 차로마다 초록 화살표 · 붉은 엑스. 화면은 앞면에 건다 */
const tollGantry=()=>[...[-3.1,3.1].flatMap(x=>[box(x,1.5,0,.18,3.0,.2,'#8b979c',{finish:'paint',cornerRadius:.02}),flat(x,.01,0,.34,.02,.34,DARK)]),box(0,2.93,0,6.38,.14,.22,'#8b979c',{finish:'paint',cornerRadius:.02}),box(0,1.93,-.02,6.02,.1,.12,'#8b979c',{finish:'paint',cornerRadius:.02}),...[-2.0,-.7,.7,2.0].map(x=>plate(x,2.43,-.05,.07,.9,.07,'#8b979c')),...[[-2.55,1],[2.55,0]].flatMap(([x,ok])=>[box(x,2.42,.02,.6,.6,.1,'#1b2327',{finish:'satin',cornerRadius:.03}),...(ok?icon.arrow(x,2.42,.42,.073,'#5fe08d',180):icon.cross(x,2.42,.38,.073,'#ff6b58'))])];
/** 차로 바닥 — 흰 구획선 · 하이패스 푸른 유도선 · 화살표, 요금소 섬의 빗금(모두 바닥 높이) */
const tollLane=()=>[...[-1.72,1.02].map(z=>flat(0,.004,z,6.6,.008,.09,'#f4f6f5',{finish:'matte'})),flat(0,.004,2.0,6.6,.0078,.1,'#2f7fc4',{finish:'matte'}),...[-1.9,1.2].map(x=>ext('y',turned([[0,.5],[.3,.12],[.09,.12],[.09,-.5],[-.09,-.5],[-.09,.12],[-.3,.12]],0,0,1.1,-90).map(([u,v])=>[R(u+x),R(v+1.52)]),.008,'#f4f6f5',{at:.004,finish:'matte'})),...[-2.95,-2.35,-1.75,1.0,1.6,2.2,2.8].map(x=>flat(x,.0042,-2.1,.12,.008,.62,YELLOW,{finish:'matte',rotate:[0,.6,0]}))];
/** 급속 충전기 — 흰 몸통에 화면과 초록 띠, 옆구리 걸이에 충전 손잡이와 늘어진 선 */
const charger=(plugged=false)=>[box(0,.94,0,.6,1.8,.4,'#f1f4f4',{finish:'satin',cornerRadius:.05}),plate(0,.03,0,.7,.06,.5,DARK),plate(0,1.28,.203,.48,.86,.008,'#1d272c',{finish:'gloss'}),plate(0,1.42,.209,.36,.34,.004,'#7fd6ee',{finish:'glow'}),...boltIcon(0,1.42,.2,.2125,'#f4fbff'),plate(0,1.12,.209,.3,.05,.004,'#5fe08d',{finish:'glow'}),...[-1,1].map(k=>plate(R(k*.285),.94,.204,.016,1.62,.006,'#5fe08d',{finish:'glow'})),plate(0,.42,.203,.44,.5,.006,'#2f8f66',{finish:'satin'}),
 box(.33,1.12,.05,.07,.2,.12,DARK,{finish:'satin',cornerRadius:.012}),...(plugged?[]:[box(.375,1.12,.12,.06,.22,.08,'#22282c',{finish:'rubber',cornerRadius:.015}),tube([[.375,1.02,.13],[.42,.5,.3],[.4,.12,.3],[.33,.3,.1],[.3,.7,.02]],.02,'#22282c',{bend:.16,finish:'rubber'})])];
const BOLT=[[.06,.5],[-.26,-.06],[-.02,-.06],[-.08,-.5],[.26,.1],[.02,.1]],boltIcon=(x,y,s,z,m)=>[ext('z',turned(BOLT,x,y,s),.004,m,{at:z,finish:'glow'})];
/** 충전 중인 전기차 — 뒤에 선 충전기에서 늘어진 선이 뒤쪽 충전구에 꽂혀 있다. 앞이 +Z */
const charging=(kind,color)=>{const x=kind==='suv'?.94:.91;return [...place(car({kind,color}),0,0,.34),...place(charger(true),.62,0,-2.24),tube([[1.0,1.12,-2.16],[1.14,1.0,-2.06],[1.2,.3,-1.86],[1.22,.16,-1.6],[1.2,.36,-1.34],[R(x+.12),.8,-1.2]],.024,'#22282c',{bend:.2,finish:'rubber'}),cyl(R(x+.06),.82,-1.18,.05,.14,'#22282c',{rotate:[0,0,HALF],sides:14,finish:'rubber'}),cyl(R(x-.005),.82,-1.18,.1,.014,'#5fe08d',{rotate:[0,0,HALF],sides:20,finish:'glow'})];};
/** 충전 자리 바닥 — 초록 칠과 흰 테두리, 번개와 자동차 그림 */
const evBay=()=>{const c='#f4f6f5',I=.0095,up=(pts,m=c)=>ext('y',pts.map(([a,b])=>[R(a),R(-b)]),.003,m,{at:I,finish:'matte'});return [flat(0,.003,0,2.5,.006,5.1,'#6fae8b',{finish:'matte'}),...[-1.2,1.2].map(x=>flat(x,.0075,0,.09,.004,5.1,c,{finish:'matte'})),flat(0,.0075,-2.5,2.3,.0038,.09,c,{finish:'matte'}),up(turned(BOLT,0,-1.75,1.0))];};

// ── 발전 · 상하수도 ──
/** 발전 계통 모자이크 판 — 보일러 · 터빈 · 발전기 · 변압기를 잇는 색 선과 표시등, 아래는 경보창. 폭 4.2 */
const mimic=()=>{const W=4.2,L=(pts,m,t=.026)=>pts.slice(1).map((b,i)=>{const a=pts[i],v=Math.abs(a[0]-b[0])<1e-6;return paint(rect((a[0]+b[0])/2,(a[1]+b[1])/2,v?t:Math.abs(a[0]-b[0])+t,v?Math.abs(a[1]-b[1])+t:t),.0765,m);}),lamp=(x,y,m)=>blot(x,y,.026,.026,.0795,m),ringed=(x,y,r,m)=>[blot(x,y,r,r,.0775,m),blot(x,y,R(r-.02),R(r-.02),.0785,'#f2f4f1')];
 return [box(0,.95,.03,W,1.9,.06,'#59666e',{finish:'satin',cornerRadius:.02}),plate(0,1.03,.064,R(W-.12),1.62,.012,'#e3e8e4',{finish:'satin'}),...Array.from({length:12},(_,i)=>plate(R(-1.75+i*.318),1.03,.0708,.004,1.62,.002,'#c3ccc8')),...Array.from({length:4},(_,i)=>plate(0,R(.5+i*.32),.0709,R(W-.12),.004,.002,'#c3ccc8')),
  // 보일러 — 증기(빨강) — 터빈 셋 — 발전기 — 변압기 — 송전선(노랑), 물(파랑) · 연료(초록)
  paint(roundRect(.42,.72,.05,-1.72,1.22,3),.0775,'#d9694a'),paint(roundRect(.34,.64,.04,-1.72,1.22,3),.0785,'#f4e3d3'),...[1.05,1.2,1.35].map(y=>paint(rect(-1.72,y,.24,.05),.0795,'#d9694a')),...L([[-1.5,1.5],[-1.1,1.5],[-1.1,1.3]],'#c9453a'),
  ...[[-1.08,.16],[-.66,.2],[-.2,.24]].map(([x,k])=>paint([[x-.14,1.22-k*.45],[x+.14,1.22-k],[x+.14,1.22+k],[x-.14,1.22+k*.45]],.0775,'#5f8fb5')),paint(rect(-.38,1.22,1.56,.03),.0785,'#3b4a55'),...ringed(.38,1.22,.18,'#2f8f66'),...boltIcon(.38,1.22,.2,.081,'#2f8f66'),...L([[.56,1.22],[.86,1.22]],YELLOW),...ringed(.96,1.22,.12,'#c98a2f'),...ringed(1.1,1.22,.12,'#c98a2f'),...L([[1.22,1.22],[1.5,1.22]],YELLOW),...L([[1.5,.72],[1.5,1.7]],YELLOW,.04),...[.82,1.22,1.6].flatMap(y=>L([[1.5,y],[1.9,y]],YELLOW)),
  ...L([[-.2,.98],[-.2,.7],[-1.72,.7],[-1.72,.86]],'#2f7fc4'),paint(roundRect(.4,.14,.03,-.2,.78,3),.0778,'#8fc3e0'),...L([[-1.98,1.0],[-1.98,.56],[-1.2,.56]],'#5f9f5a'),
  ...[[-1.3,1.5,'#5fe08d'],[-.42,.7,'#5fe08d'],[-1.1,.7,'#ffb14a'],[.72,1.22,'#5fe08d'],[1.7,1.6,'#ff6b58'],[1.7,1.22,'#5fe08d'],[1.7,.82,'#5fe08d'],[-1.4,.56,'#5fe08d']].map(([x,y,m])=>lamp(x,y,m)),
  // 숫자창과 경보창
  ...[[-.66,1.6],[-.2,1.6],[.38,1.6],[1.02,.86]].flatMap(([x,y])=>[paint(roundRect(.3,.12,.015,x,y,2),.0778,'#1d272c'),paint(rect(x-.03,y,.17,.04),.0788,'#6fe0a5')]),...Array.from({length:12},(_,i)=>plate(R(-1.75+i*.318),.31,.07,.28,.15,.02,['#f4f1e6','#f4f1e6','#ffb14a','#f4f1e6','#f4f1e6','#ff7a66','#f4f1e6','#f4f1e6','#9fd8b8','#f4f1e6','#f4f1e6','#ffb14a'][i],{finish:'glow'}))];};
/** 운전원 책상 — 등 쪽이 둥글게 휜 긴 콘솔. 뒤 기운 면에 누름 단추 · 계기 · 손잡이, 앞은 화면과 자판 자리. 폭 4.6, 앞(+Z)에 앉는다 */
const powerDesk=()=>{const W=4.6,bow=(z,k=1)=>Array.from({length:19},(_,i)=>{const u=-1+i/9;return [R(u*W/2*k),R(z-.42*(1-u*u))];}),at=u=>-.14-.42*(1-u*u),bank=(u,parts)=>{const x=u*W/2,yaw=Math.atan2(-.84*u,W/2)*180/Math.PI;return place(lean(parts,.95,0,.88,0),R(x),0,R(at(u)+.25),R(yaw));};
 return [ext('y',[[W/2,.44],...bow(-.14).reverse(),[-W/2,.44]],.66,'#c9d1d2',{at:.33,crease:20,finish:'satin'}),plate(0,.33,.445,R(W-.1),.6,.006,'#8b979c',{finish:'satin'}),...[-1.72,-.02,1.7].map(x=>plate(x,.34,.45,1.1,.62,.004,'#2b3236')),surface(ext('y',[[R(W/2+.03),.5],...bow(-.16,1.01).reverse(),[R(-W/2-.03),.5]],.035,'#4a565d',{at:.7225,crease:20,finish:'satin'})),
  ext('y',[...bow(-.02,.99),...bow(-.14,.99).reverse()],.27,'#b9c4c6',{at:.875,crease:20,finish:'satin'}),
  // 기운 조작면 — 자리마다 계기 둘과 단추 줄, 돌림 손잡이
  ...[-.8,-.4,0,.4,.8].flatMap((u,i)=>bank(u,[plate(0,0,.045,.86,.32,.03,'#dfe5e4',{finish:'satin'}),...[-.27,-.13].flatMap(x=>[cyl(x,.08,.064,.052,.012,'#f7f6ef',{rotate:[HALF,0,0],sides:16}),plate(x,.09,.072,.007,.05,.003,'#c9453a',{rotate:[0,0,i*.5-.8]})]),...[.02,.1,.18,.26].flatMap((x,k)=>[plate(x,.1,.066,.055,.055,.018,['#5fe08d','#ff7a66','#ffc45a','#5fe08d'][(k+i)%4],{finish:'glow'}),plate(x,.02,.066,.055,.055,.018,['#f4f1e6','#5fe08d','#f4f1e6','#ff7a66'][(k+i)%4],{finish:'glow'})]),...[-.24,-.08,.1,.24].map(x=>cyl(x,-.07,.07,.026,.03,DARK,{rotate:[HALF,0,0],sides:12}))]))];};
/** 냉각탑과 송전탑이 보이는 창. 폭 3 */
const plantWindow=()=>{const W=3,H=1.45,z=.014,tower=(x,s,k)=>[paint([[x-.3*s,.42],[x-.21*s,.42+.42*s],[x-.2*s,.42+.62*s],[x-.225*s,.42+.8*s],[x+.225*s,.42+.8*s],[x+.2*s,.42+.62*s],[x+.21*s,.42+.42*s],[x+.3*s,.42]],R(z+.004+k),'#cfd4d3'),paint([[x+.02*s,.42],[x+.02*s,.42+.8*s],[x+.225*s,.42+.8*s],[x+.2*s,.42+.62*s],[x+.21*s,.42+.42*s],[x+.3*s,.42]],R(z+.0044+k),'#a3adb0'),paint(rect(x,.42+.77*s,.45*s,.03*s),R(z+.005+k),'#d9694a'),...[[0,.88,.19],[.14,.98,.22],[.3,1.04,.22]].map(([a,b,q])=>blot(R(x+a*s),R(.42+b*s*.94),R(q*s),R(q*s*.45),R(z+.0036+k),'#f7fafb'))];
 return [...frame(W,H,3,{m:'#4a565d',t:.05}),plate(0,.92,.0095,2.9,.98,.003,'#6fb0de',{finish:'glow'}),ridge(-1.45,1.45,.4,x=>.52+.06*Math.sin(x*2.4),z,'#8fb39a'),plate(0,.25,R(z+.0016),2.9,.36,.0015,'#a5bf84',{finish:'glow'}),...tower(-.88,.84,0),...tower(-.2,.72,.0015),paint(rect(.52,.52,.62,.24),R(z+.004),'#b9c4c8'),paint(rect(.52,.6,.62,.04),R(z+.0046),'#2f6f9c'),paint(rect(.36,.82,.06,.42),R(z+.0042),'#d9dedd'),paint(rect(.36,.96,.062,.06),R(z+.0048),'#c9453a'),
  ...[1.12].flatMap(x=>[paint([[x-.17,.36],[x-.14,.36],[x-.01,1.12],[x-.03,1.12]],R(z+.004),'#5f6d75'),paint([[x+.17,.36],[x+.14,.36],[x+.01,1.12],[x+.03,1.12]],R(z+.004),'#5f6d75'),...[.62,.84,1.0].map((y,i)=>paint(rect(x,y,[.2,.42,.32][i],.02),R(z+.0044),'#5f6d75'))]),...[.84,1.0].map((y,i)=>paint([[.9+i*.04,y],[.9+i*.04,y+.008],[.2,y+.13],[.2,y+.122]],R(z+.0032),'#8b979c'))];};
/** 정수장 펌프 줄 — 전동기와 물린 펌프 셋이 굵은 푸른 관으로 뒤의 모관에 이어진다. 폭 5.6 */
const pumps=()=>{const B='#2f7fb0',xs=[-1.85,0,1.85],flange=(x,y,z,r,ax)=>cyl(x,y,z,r,.05,'#25648c',{...(ax==='z'?{rotate:[HALF,0,0]}:ax==='x'?{rotate:[0,0,HALF]}:{}),sides:20,finish:'paint'}),Hz=-.72,Hy=1.55;return [
  cyl(0,Hy,Hz,.2,5.6,B,{rotate:[0,0,HALF],finish:'paint'}),...[-2.78,-.93,.93,2.78].map(x=>flange(x,Hy,Hz,.27,'x')),...[-2.4,-.62,1.24,2.6].map(x=>[plate(x,.68,Hz,.1,1.36,.14,'#59666e',{finish:'paint'}),flat(x,.012,Hz,.3,.024,.34,'#59666e')]).flat(),
  ...xs.flatMap(x=>[
   // 전동기 — 냉각 지느러미가 둘린 몸통
   box(x,.09,.28,1.5,.16,.56,'#8b979c',{finish:'paint',cornerRadius:.02}),cyl(R(x+.38),.48,.28,.27,.62,'#3f8f73',{rotate:[0,0,HALF],finish:'paint'}),...[-.2,-.1,0,.1,.2].map(d=>cyl(R(x+.38+d),.48,.28,.295,.025,'#357a62',{rotate:[0,0,HALF],sides:22,finish:'paint'})),cyl(R(x+.71),.48,.28,.25,.05,'#2b3236',{rotate:[0,0,HALF],sides:22}),box(R(x+.38),.8,.28,.24,.12,.2,'#357a62',{finish:'paint',cornerRadius:.02}),box(R(x+.0),.46,.28,.18,.26,.26,YELLOW,{finish:'paint',cornerRadius:.03}),
   // 펌프 — 둥근 와류실과 위로 솟는 토출관, 밸브 바퀴와 압력계
   cyl(R(x-.36),.5,.28,.34,.34,B,{rotate:[0,0,HALF],finish:'paint'}),cyl(R(x-.36),.5,.28,.2,.46,'#25648c',{rotate:[0,0,HALF],finish:'paint',sides:22}),tube([[R(x-.36),.7,.28],[R(x-.36),Hy,.28],[R(x-.36),Hy,Hz]],.13,B,{bend:.26,finish:'paint',radial:16}),flange(R(x-.36),.92,.28,.19),flange(R(x-.36),1.2,.28,.19),flange(R(x-.36),Hy,-.34,.19,'z'),
   box(R(x-.36),1.06,.28,.3,.22,.24,'#25648c',{finish:'paint',cornerRadius:.03}),tube([[R(x-.36),1.06,.4],[R(x-.36),1.06,.56]],.022,'silver'),tube(Array.from({length:14},(_,i)=>[R(x-.36+Math.cos(i/7*Math.PI)*.15),R(1.06+Math.sin(i/7*Math.PI)*.15),.57]),.017,'#c9453a',{closed:true,bend:0,radial:6,finish:'paint'}),...[0,1].map(k=>plate(R(x-.36),1.06,.57,k?.02:.28,k?.28:.02,.016,'#c9453a',{finish:'paint'})),cyl(R(x-.12),1.38,.42,.075,.04,'#2b3236',{rotate:[HALF,0,0],sides:18}),cyl(R(x-.12),1.38,.443,.062,.006,'#f7f6ef',{rotate:[HALF,0,0],sides:18}),plate(R(x-.115),1.395,.449,.01,.05,.003,'#c9453a',{rotate:[0,0,-.6]}),tube([[R(x-.12),1.3,.42],[R(x-.12),1.24,.38],[R(x-.26),1.24,.3]],.011,'#c7a45a')])];};
/** 침전지가 내려다보이는 창 — 물이 찬 못 넷과 난간 길. 폭 3.4 */
const basinWindow=()=>{const W=3.4,H=1.4,z=.014;return [...frame(W,H,3,{m:'#59666e'}),plate(0,1.08,.0095,3.3,.6,.003,'#a9d5ee',{finish:'glow'}),...cloud(-.9,1.2,.26,z),ridge(-1.65,1.65,.8,x=>.92+.07*Math.sin(x*2.2)+.03*Math.sin(x*5),z,'#7fa98b'),plate(0,.45,R(z+.0015),3.3,.76,.0015,'#c9cfcc',{finish:'glow'}),
  ...[[-1.55,-.85],[-.75,-.05],[.05,.75],[.85,1.55]].flatMap(([a,b])=>[paint([[a*1.0,.12],[b*1.0,.12],[b*.84,.66],[a*.84,.66]],R(z+.003),'#8f9b9d'),paint([[a+.04,.16],[b-.04,.16],[b*.84-.03,.63],[a*.84+.03,.63]],R(z+.0036),'#4fa3cf'),...[.26,.38,.5].map((y,i)=>paint(rect(R((a+b)/2*(1-(y-.12)*.3)),y,.3,.012),R(z+.0042),'#a9dcef'))]),plate(0,.7,R(z+.005),3.3,.02,.0015,'#59666e',{finish:'glow'}),...Array.from({length:12},(_,i)=>paint(rect(R(-1.6+i*.29),.74,.014,.1),R(z+.0052),'#59666e')),plate(0,.79,R(z+.0054),3.3,.016,.0015,'#59666e',{finish:'glow'}),paint(rect(1.2,.92,.5,.24),R(z+.0046),'#e3e0d6'),paint(rect(1.2,1.05,.56,.04),R(z+.005),'#2f6f9c')];};
/** 태양광 모듈 줄 — 남쪽(+Z)으로 기운 두 단 여섯 칸. W 폭 */
const solar=(W,cols)=>{const A=.5,at=.98,c=W/cols;return [...lean([plate(0,0,.02,W,1.56,.03,'#c3ccd0',{finish:'steel'}),...Array.from({length:cols*2},(_,i)=>{const x=-W/2+c*(i%cols+.5),y=i<cols?-.39:.39;return [plate(R(x),y,.038,R(c-.035),.745,.008,'#1d3f73',{finish:'gloss'}),...[-1,0,1].map(k=>plate(R(x+k*c*.24),y,.0428,.007,.74,.002,'#8fb0d6')),...[-.19,.0,.19].map(k=>plate(R(x),R(y+k),.0428,R(c-.04),.006,.002,'#8fb0d6'))];}).flat()],Math.PI/2-A,0,at,0),
  ...Array.from({length:Math.max(2,Math.round(W/1.9))},(_,i)=>i).flatMap((i,_,all)=>{const x=R(-W/2+W*(i+.5)/all.length);return [tube([[x,0,-.46],[x,1.18,-.46]],.035,'silver'),tube([[x,0,.5],[x,.68,.5]],.035,'silver'),tube([[x,.2,-.46],[x,.66,.46]],.018,'silver')];}),...[-.46,.5].map(z=>tube([[R(-W/2+.1),R(z<0?1.19:.67),z],[R(W/2-.1),R(z<0?1.19:.67),z]],.024,'#8b979c'))];};
/** 접속반 · 인버터 — 비막이 지붕의 함 둘과 땅으로 들어가는 전선관 */
const inverter=()=>[...[-.42,.42].map(x=>tube([[x,0,-.1],[x,1.7,-.1]],.03,'silver')),flat(0,1.72,.0,1.16,.03,.5,'#c3ccd0',{finish:'steel'}),box(-.24,1.12,.03,.5,.74,.22,'#eef1f0',{finish:'satin',cornerRadius:.03}),plate(-.24,1.28,.143,.26,.14,.006,'#1d272c'),plate(-.24,1.28,.147,.2,.08,.004,'#6fe0a5',{finish:'glow'}),...[-.1,0,.1].map((d,i)=>ball(R(-.24+d),1.12,.142,.016,.016,.01,['#5fe08d','#5fe08d','#ffb14a'][i],{finish:'glow'})),box(.3,1.2,.02,.38,.54,.18,'#b9c4c8',{finish:'paint',cornerRadius:.02}),...boltTri(.3,1.24,.18,.112),...[-.34,-.2,.3].map((x,i)=>tube([[x,i===2?.94:.76,.03],[x,.02,.03]],.026,['#e07a34','#3b454a','#e07a34'][i],{finish:'satin'}))];
/** 전기 위험 표지 — 노란 세모 속 번개 */
const boltTri=(x,y,s,z)=>[ext('z',[[x-s*.56,y-s*.46],[x+s*.56,y-s*.46],[x,y+s*.54]].map(q=>q.map(R)),.004,'#f2c230',{at:z,finish:'satin'}),ext('z',turned(BOLT,x,R(y-s*.08),R(s*.56)),.003,'#22282c',{at:R(z+.0035)})];
/** 배전반 — 계기와 표시등, 차단기 손잡이, 계통 선. n 면 · 깊이 d · 칠 m · 계통 선 색 line */
const switchgear=(n=5,d=.96,m='#cfd3c8',door='#dde1d8',line='#c9453a')=>{const w=.78,f=R(d/2),W=R(n*w);return [plate(0,.05,0,R(W-.04),.1,R(d-.04),'#2b3236'),...Array.from({length:n},(_,i)=>i-(n-1)/2).flatMap((u,k)=>{const x=R(u*w);return [box(x,1.12,0,R(w-.008),2.04,d,m,{finish:'paint',cornerRadius:.008}),plate(x,1.78,R(f+.004),R(w-.09),.58,.012,door,{finish:'paint'}),plate(x,.98,R(f+.004),R(w-.09),.9,.012,door,{finish:'paint'}),plate(x,.32,R(f+.004),R(w-.09),.34,.012,'#aeb5ad',{finish:'grille'}),
  ...[-.17,.05].flatMap(e=>[plate(R(x+e),1.9,R(f+.017),.17,.17,.02,'#2b3236'),plate(R(x+e),1.9,R(f+.029),.14,.14,.004,'#f7f6ef'),plate(R(x+e+.02),1.895,R(f+.0325),.007,.08,.003,'#c9453a',{rotate:[0,0,R(-.7+k*.25)]})]),...[[.2,'#ff6b58'],[.28,'#5fe08d']].map(([e,c])=>ball(R(x+e),1.9,R(f+.014),.024,.024,.016,c,{finish:'glow',segments:[10,6]})),...[-.17,-.03,.11].map(e=>cyl(R(x+e),1.66,R(f+.018),.02,.02,DARK,{rotate:[HALF,0,0],sides:10})),
  plate(x,1.14,R(f+.0125),.3,.28,.005,'#22303a',{finish:'gloss'}),box(x,.86,R(f+.025),.1,.18,.04,k%2?'#c9453a':DARK,{finish:'satin',cornerRadius:.008}),handle(R(x+.29),1.0,R(f+.01),.26,{vertical:true}),...boltTri(R(x-.22),.72,.13,R(f+.0125)),plate(x,1.38,R(f+.012),.02,.18,.005,line)];}),plate(0,1.47,R(f+.0135),R(W-.2),.022,.005,line),flat(0,2.15,0,W,.02,R(d+.02),'#b9bfb4')];};
/** 유입 변압기 — 방열 지느러미와 위의 기름통, 갈색 애자 셋 */
const transformer=()=>{const G='#8fa39c',shed=(x,z,y0,n,r,m)=>[cyl(x,R(y0+n*.03),z,R(r*.5),R(n*.06+.06),m,{sides:14,finish:'gloss'}),...Array.from({length:n},(_,i)=>cyl(x,R(y0+.03+i*.06),z,R(r*(1-i*.05)),.022,m,{sides:18,finish:'gloss'})),cyl(x,R(y0+n*.06+.1),z,.022,.1,'silver',{sides:10})];return [
  ...[-.5,.5].flatMap(x=>[-.3,.3].map(z=>cyl(x,.08,z,.08,.06,'#2b3236',{rotate:[HALF,0,0],sides:16}))),box(0,.17,0,1.5,.1,.8,'#59666e',{finish:'paint',cornerRadius:.01}),box(0,.76,0,1.3,1.1,.66,G,{finish:'paint',cornerRadius:.03}),slab(0,1.33,0,1.4,.05,.76,'#7d918a',{r:.03,finish:'paint'}),...Array.from({length:11},(_,i)=>plate(R(-.56+i*.112),.74,.42,.03,.92,.2,'#9db0a9',{finish:'paint'})),...Array.from({length:6},(_,i)=>side(.74,.74,R(-.26+i*.104),.2,.92,.03,'#9db0a9',{finish:'paint'})),plate(0,1.18,.42,1.24,.04,.22,'#7d918a'),plate(0,.3,.42,1.24,.04,.22,'#7d918a'),
  cyl(-.1,1.86,-.24,.17,.9,G,{rotate:[0,0,HALF],finish:'paint'}),...[-.4,.2].map(x=>plate(x,1.52,-.24,.05,.36,.1,'#59666e')),cyl(-.56,1.86,-.24,.08,.02,'#f7f6ef',{rotate:[0,0,HALF],sides:16}),...[-.42,0,.42].flatMap(x=>shed(x,.14,1.36,6,.1,'#8a4a34')),...[-.14,.08,.3].flatMap(x=>shed(x,.32,1.36,2,.06,'#e9e4da')),box(-.66,.86,.2,.05,.4,.28,'#cfd3c8',{finish:'paint'}),...boltTri(0,.76,.3,.524)];};
/** 노란 안전 울타리 — 기둥 셋과 살, 전기 위험 표지. 폭 2.4 */
const fence=()=>[...[-1.18,0,1.18].flatMap(x=>[tube([[x,0,0],[x,1.12,0]],.026,YELLOW,{finish:'paint'}),flat(x,.008,0,.14,.016,.14,YELLOW,{finish:'paint'})]),...[.18,1.08].map(y=>tube([[-1.18,y,0],[1.18,y,0]],.022,YELLOW,{finish:'paint'})),...Array.from({length:17},(_,i)=>i===8?null:tube([[R(-1.05+i*.131),.18,0],[R(-1.05+i*.131),1.08,0]],.009,YELLOW,{finish:'paint',radial:6})).filter(Boolean),plate(-.59,.66,.03,.42,.42,.012,'#f4f1e6',{finish:'satin'}),...boltTri(-.59,.67,.3,.039)];
/** 절연 고무판 — 초록 바탕에 노란 테두리 */
const mat=()=>[flat(0,.005,0,3.9,.01,.86,YELLOW,{finish:'rubber'}),flat(0,.0115,0,3.76,.004,.72,'#4f7f68',{finish:'rubber'})];
/** 벽을 따라 가는 케이블 사다리 — 굵은 전선 다섯 가닥. 폭 6.4 */
const cableTray=()=>[...[-.15,.15].map(z=>plate(0,.1,z,6.4,.12,.02,'silver')),...Array.from({length:14},(_,i)=>flat(R(-3.05+i*.47),.06,0,.04,.02,.3,'silver')),...['#22282c','#c9453a','#e0a62f','#2f6a97','#22282c'].map((m,i)=>tube([[-3.18,.105,R(-.11+i*.055)],[3.18,.105,R(-.11+i*.055)]],.026,m,{finish:'rubber'}))];

export const OBJECTS=[
 thing('airport-checkin','체크인 카운터','reception',DESK,'PB','체크인 카운터|탑승 수속','가방을 다는 저울 벨트가 붙은 항공사 수속 카운터',checkin()),
 thing('airport-checkin-b','체크인 카운터 (다른 가방)','reception',DESK,'PB','체크인 카운터|탑승 수속','가방을 다는 저울 벨트가 붙은 항공사 수속 카운터',checkin('#c9983f',.52)),
 thing('airport-belt','카운터 뒤 수하물 벨트','decor',CARRY,'PB','체크인 카운터|수하물 처리','부친 가방이 벽 속으로 들어가는 수하물 벨트',baggageBelt()),
 thing('airport-xray','손짐 X선 검색기','decor',FIX,'PB','보안검색대|출입 통제','롤러 받이와 고무 발이 달린 굴로 손짐을 비추는 검색기',xray()),
 thing('airport-trays','검색 바구니 더미','decor',CARRY,'PB','보안검색대','소지품을 담는 회색 바구니를 쌓아 둔 받침',trayStack()),
 thing('airport-arch','문형 금속 탐지기','decor',FIX,'PB','보안검색대|출입 통제','한 사람씩 지나가는 문형 금속 탐지기',arch()),
 thing('airport-egate','자동출입국심사대','partition',FIX,'PB','자동출입국심사대|출입국','여권 판독대와 얼굴 카메라, 유리문이 있는 심사대 세 줄',egate()),
 thing('airport-waitline','심사대 앞 대기선','rug',FIX,'PB','자동출입국심사대|출입국','노란 대기선과 발자국 표시',waitLine()),
 thing('airport-beltline','벨트형 대기줄','partition',FIX,'PB RT','체크인 카운터|보안검색대|매표','기둥 넷 사이에 띠를 건 대기줄',beltLine()),
 thing('airport-carts','포개 세운 수하물 카트','decor',CARRY,'PB','수하물 수취장|체크인 카운터','여행객이 가져다 쓰는 빈 수하물 카트 세 대',cartRow()),
 thing('airport-jetway','탑승교 입구','decor',FIX,'PB','탑승 게이트','비행기 문까지 이어지는 통로가 보이는 탑승교 입구',jetway()),
 thing('airport-apron-window','주기장이 보이는 통창','decor',FIX,'PB','탑승 게이트|공항','탑승교가 붙은 여객기와 짐차가 보이는 통창',apron()),
 thing('airport-carousel','수하물 수취대','decor',FIX,'PB','수하물 수취장','겹쳐 도는 판 위로 여행 가방이 도는 수취대',carousel()),
 thing('suitcase-navy','남색 기내용 가방','decor',CARRY,'PB HT SV','공항|호텔|열차','손잡이를 뽑아 세운 작은 여행 가방',cabinCase('#3b4a63')),
 thing('suitcase-red','붉은 기내용 가방','decor',CARRY,'PB HT SV','공항|호텔|열차','손잡이를 뽑아 세운 작은 여행 가방',cabinCase('#b5533f')),
 thing('airport-sign-gate','공항 표지판 (탑승)','decor',FIX,'PB','공항','비행기와 사람 그림, 화살표가 있는 표지판',sign(['person','down'])),
 thing('airport-sign-passport','공항 표지판 (출입국심사)','decor',FIX,'PB','공항','비행기와 여권 · 사람 그림, 화살표가 있는 표지판',sign(['passport','person','down'])),
 thing('airport-sign-bag','공항 표지판 (수하물)','decor',FIX,'PB','공항','비행기와 가방 그림, 화살표가 있는 표지판',sign(['bag','down'])),
 thing('dutyfree-liquor','불 밝힌 양주 진열장','shelf',CARRY,'PB RT','면세점 매장','양주병과 선물 상자가 놓인 불 밝힌 벽 진열장',liquor()),
 thing('dutyfree-cosmetic','불 밝힌 화장품 진열장','shelf',CARRY,'PB RT','면세점 매장|화장품 매장','크림 통과 선물 상자가 놓인 불 밝힌 벽 진열장',cosmetic()),
 thing('dutyfree-perfume','향수 진열대','shelf',CARRY,'PB RT','면세점 매장|화장품 매장','향수병과 선물 상자를 단으로 올린 향수 섬',perfumeIsland()),
 thing('dutyfree-gifts','선물 상자를 쌓은 탁자','shelf',CARRY,'PB RT','면세점 매장|기념품점','홍삼과 초콜릿 선물 상자를 탑처럼 쌓은 탁자',giftTower()),
 thing('lounge-runway-window','노을 진 활주로가 보이는 창','decor',FIX,'PB','항공사 라운지','막 떠오르는 여객기와 활주로가 보이는 라운지 창',runway()),
 thing('tower-window','관제탑 기운 창','decor',FIX,'PB','관제탑','위가 바깥으로 누운 유리 너머로 활주로와 주기장이 내려다보이는 창',towerWindow(6.74,0)),
 thing('tower-window-side','관제탑 옆 창','decor',FIX,'PB','관제탑','모퉁이로 이어지는 관제탑의 기운 창',towerWindow(3.2,4)),
 thing('tower-console','관제사 콘솔','desk',DESK,'PB','관제탑','둥근 레이더와 비행 진행 띠, 무전기가 있는 관제 책상',towerDesk()),
 thing('cabin-seats','기내 세 자리 좌석','bench','벤치 · 연결 좌석','PB','기내 객실','등받이 뒤에 화면과 접이식 탁자가 달린 항공기 좌석',cabinSeats()),
 thing('cabin-wall','기체 옆벽과 짐칸','decor',FIX,'PB','기내 객실','둥근 창이 줄지은 옆벽과 머리 위 짐칸',cabinWall()),
 thing('cabin-trolley','기내 음료 카트','decor',CARRY,'PB','기내 객실','주전자와 주스, 컵을 올린 좁은 기내 카트',cabinTrolley()),
 thing('cabin-galley','기내 갤리','decor',FIX,'PB','기내 객실','카트 칸과 커피 메이커가 짜여 들어간 기내 조리대',galley()),
 thing('train-wall','열차 창과 짐 선반','decor',FIX,'PB','열차 객실','들판이 지나가는 넓은 창과 가방을 올린 짐 선반',trainWall()),
 thing('train-seats','열차 두 자리 좌석','bench','벤치 · 연결 좌석','PB','열차 객실','머리 받침이 넓은 열차 좌석',trainSeats()),
 thing('train-table','열차 창가 탁자','table',DESK,'PB','열차 객실','마주 앉은 좌석 사이에 놓는 창가 탁자',trainTable()),
 thing('train-door','객실 끝 자동문','decor',FIX,'PB','열차 객실','노선 표시등이 달린 객실 사이 자동문',trainDoor()),
 thing('train-cutwall','잘라 낸 열차 옆판','decor',FIX,'PB','열차 객실','안이 들여다보이게 낮게 잘라 낸 차체',trainCut()),
 thing('train-track','선로','rug',FIX,'PB','열차 객실|승강장|차량기지','자갈과 침목, 레일 두 줄',track(6.7)),
 thing('train-luggage','열차 짐칸','decor',CARRY,'PB','열차 객실','여행 가방을 넣은 출입문 옆 짐칸',trainRack()),
 thing('train-front','전동차 앞머리','decor',FIX,'PB','차량기지 정비고','검은 앞유리와 연결기가 보이는 전동차 앞머리',place(trainFront(),0,-.04)),
 thing('train-pit','점검 피트','rug',FIX,'PB','차량기지 정비고','레일 사이로 파인 점검 피트와 노랑 · 검정 테두리',pit()),
 thing('train-bogie','빼 놓은 열차 대차','decor',FIX,'PB','차량기지 정비고','바퀴 넷과 용수철, 전동기가 달린 열차 대차',place(bogie(),0,.04)),
 thing('ship-window','조타실 앞 창','decor',FIX,'PB','선박 조타실','컨테이너를 실은 뱃머리와 바다가 보이는 조타실 창',shipWindow()),
 thing('ship-window-side','조타실 옆 창','decor',FIX,'PB','선박 조타실','등대가 선 해안과 지나가는 배가 보이는 창',shipSide()),
 thing('ship-helm','타륜 조타대','decor',FIX,'PB','선박 조타실','나무 타륜과 나침반이 있는 조타대',helm()),
 thing('ship-console','조타실 콘솔','desk',DESK,'PB','선박 조타실','레이더 둘과 엔진 조절 손잡이가 있는 콘솔',shipConsole()),
 thing('ship-chart','해도 탁자','table',DESK,'PB','선박 조타실','항로가 그려진 해도와 컴퍼스를 펼친 탁자',chartTable()),
 thing('ship-lifebuoy','구명환','decor',FIX,'PB','선박 조타실|수영장','주황 · 흰색 구명환',place(lifebuoy(),0,.012)),
 thing('ship-binnacle','자기 나침반대','decor',FIX,'PB','선박 조타실','황동 덮개와 쇠공이 달린 나침반대',binnacle()),
 thing('port-stack-red','두 단 컨테이너 (빨강 · 파랑)','rack',CARRY,'PB MF','컨테이너 야드|물류 야드','골이 진 옆판과 빗장 문이 있는 컨테이너 두 단',stack('#2f6a97','#b5473a')),
 thing('port-stack-green','두 단 컨테이너 (초록 · 주황)','rack',CARRY,'PB MF','컨테이너 야드|물류 야드','골이 진 옆판과 빗장 문이 있는 컨테이너 두 단',stack('#d07a34','#3f7f5c')),
 thing('port-stacker','컨테이너를 든 리치 스태커','decor',CARRY,'PB MF','컨테이너 야드','긴 붐으로 컨테이너를 집어 올린 항만 하역 차량',reachStacker()),
 thing('port-lines','야드 자리 선','rug',FIX,'PB MF','컨테이너 야드','컨테이너를 놓는 노란 자리 선',yardLines()),
 thing('rest-stall-cake','호두과자 매대','counter',DESK,'PB FB','휴게소 간식 코너','유리 온장고의 호두과자와 철판 감자를 파는 매대',stallCake()),
 thing('rest-stall-skewer','꼬치 · 어묵 매대','counter',DESK,'PB FB','휴게소 간식 코너','소떡 꼬치와 핫바, 어묵 통이 있는 매대',stallSkewer()),
 thing('rest-road-window','고속도로가 보이는 창','decor',FIX,'PB','휴게소','주차장의 버스와 고속도로가 보이는 휴게소 창',roadWindow()),
 thing('toll-front','요금소 부스 앞벽','counter',FIX,'PB','요금소','차 쪽으로 창이 난 요금소 부스의 받침대',tollFront()),
 thing('toll-back','요금소 부스 뒷벽','partition',FIX,'PB','요금소','창이 있는 요금소 부스의 뒷벽',tollBack()),
 thing('toll-side','요금소 부스 옆벽','partition',FIX,'PB','요금소','위가 유리인 요금소 부스의 옆벽',tollSide()),
 thing('toll-barrier','요금소 차단기','partition',FIX,'PB SV','요금소|주차장','노란 함에서 뻗은 빨강 · 흰색 차단 막대',barrier()),
 thing('toll-gantry','차로 표지 문틀','decor',FIX,'PB','요금소','차로마다 화살표와 엑스 표시등이 달린 문틀',tollGantry()),
 thing('toll-lane','요금소 차로 표시','rug',FIX,'PB','요금소','구획선과 푸른 유도선, 화살표가 그려진 차로',tollLane()),
 thing('ev-charger','전기차 급속 충전기','decor',FIX,'PB SV RT','충전소|주차장','화면과 충전 손잡이가 달린 급속 충전기',charger()),
 thing('ev-suv-plugged','충전 중인 전기차 (SUV)','decor',FIX,'PB SV RT','충전소|주차장','충전기에 선이 꽂힌 흰 전기차',charging('suv','#e9ecea')),
 thing('ev-sedan-plugged','충전 중인 전기차 (승용)','decor',FIX,'PB SV RT','충전소|주차장','충전기에 선이 꽂힌 푸른 전기차',charging('sedan','#3f7f9c')),
 thing('ev-bay','전기차 충전 자리','rug',FIX,'PB SV RT','충전소|주차장','초록 바탕에 번개 그림이 그려진 충전 자리',evBay()),
 thing('power-mimic','발전 계통 모자이크 판','decor',FIX,'PB MF','발전소 중앙제어실','보일러 · 터빈 · 발전기를 색 선으로 이은 계통 판',mimic()),
 thing('power-desk','발전소 운전원 콘솔','desk',DESK,'PB MF','발전소 중앙제어실','누름 단추와 계기가 줄지은 휜 콘솔',powerDesk()),
 thing('power-tower-window','냉각탑이 보이는 창','decor',FIX,'PB','발전소 중앙제어실','김이 오르는 냉각탑과 송전탑이 보이는 창',plantWindow()),
 thing('water-pumps','정수장 펌프 세 대','decor',FIX,'PB MF','정수장 펌프동','전동기와 펌프 셋이 굵은 푸른 관으로 이어진 설비',pumps()),
 thing('water-panel','펌프 제어반','cabinet',FIX,'PB MF','정수장 펌프동|기계실','계기와 표시등이 달린 푸른 줄의 펌프 제어반',switchgear(2,.5,'#dfe6e7','#eef2f2','#2f7fb0')),
 thing('water-basin-window','침전지가 보이는 창','decor',FIX,'PB','정수장 펌프동','물이 찬 침전지가 내려다보이는 창',basinWindow()),
 thing('solar-row','태양광 모듈 줄','decor',FIX,'PB MF','태양광 발전소|옥상','남쪽으로 기울여 세운 태양광 모듈 열두 장',solar(6.2,6)),
 thing('solar-inverter','태양광 접속반','decor',FIX,'PB MF','태양광 발전소','발전량 표시창이 있는 인버터와 접속함',inverter()),
 thing('power-switchgear','배전반 다섯 면','cabinet',FIX,'PB MF','변전·전기실','계기와 차단기 손잡이가 달린 배전반',switchgear()),
 thing('power-transformer','변압기','decor',FIX,'PB MF','변전·전기실','방열 지느러미와 애자가 달린 변압기',transformer()),
 thing('power-fence','노란 안전 울타리','partition',FIX,'PB MF','변전·전기실|공장','전기 위험 표지가 붙은 노란 울타리',fence()),
 thing('power-mat','절연 고무판','rug',FIX,'PB MF','변전·전기실','배전반 앞에 까는 초록 고무판',mat()),
 thing('power-cable-tray','케이블 사다리','decor',FIX,'PB MF','변전·전기실|전산실','벽 위를 따라가는 케이블 사다리와 전선',place(cableTray(),0,-.04)),
];
