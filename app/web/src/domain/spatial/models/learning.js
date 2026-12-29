// 배우고 기도하고 자라는 곳의 물건 — 대학 실습실 · 특별교실 · 학원 · 유치원 · 교회 부속 공간 · 사찰 · 성당 (plans/learning.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,castor,fronts,surface} from '../furniture-kit.js';
import {thing} from './thing.js';
const TABLE='책상 · 테이블',SEAT='의자 · 좌석',FIX='공간 구획 · 비품',STORE='수납 · 진열 · 운반',COOK='음식 · 조리 소품',DECO='패브릭 · 생활 장식';
const FLAT={placement:{mode:'floor-overlay'}},TOPS=['desk','table','counter','roundtable','conference'];
const PI=Math.PI,R=n=>Math.round(n*1e4)/1e4,FRONT=[PI/2,0,0],SIDE=[0,0,PI/2]; // 원통의 축을 앞뒤 · 좌우로 눕히는 rotate
const WHITE='#f1efe8',STEEL='#c3cacd',DARK='#2e3438',GOLD='#c7a45a';
/** 각진 막대 — 모서리를 굴리지 않은 가벼운 상자(가는 틀 · 살 · 작은 것). 가운데 (x, y, z), 크기 w × h × d */
const bar=(x,y,z,w,h,d,material='metal',o={})=>({shape:'cylinder',position:[R(x),R(y),R(z)],size:[R(w/2),R(h),R(d/2)],sides:4,material,...o});
const rect=(w,h,cx=0,cy=0)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]].map(p=>p.map(R));
/** 구멍이 뚫린 판 — ext 와 같되 holes(같은 좌표의 다각형들)를 뚫는다 */
const extH=(axis,profile,holes,depth,material,o={})=>{const mid=i=>{const l=profile.map(p=>p[i]);return (Math.min(...l)+Math.max(...l))/2;},cu=mid(0),cv=mid(1);return {...ext(axis,profile,depth,material,o),holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))};};
/** 세워 붙인 얇은 판 — 그림 · 문양. (x, y) 가운데, z 는 판의 앞면 */
const plate=(x,y,z,w,h,material,o={})=>bar(x,y,R(z-.002),w,h,.004,material,{finish:'matte',...o});
/** 앞을 보는 원판 */
const dot=(x,y,z,r,material,o={})=>cyl(R(x),R(y),R(z),r,.006,material,{rotate:FRONT,finish:'matte',...o});
/** 통째로 dy 만큼 올리거나 내린다 */
const shift=(parts,dy)=>parts.flat().map(q=>({...q,position:[q.position[0],R(q.position[1]+dy),q.position[2]]}));

// ── 메이커스페이스 ──
/** 필라멘트 실패 — 축이 x */
const spool=(x,y,z,color,r=.095)=>[cyl(x,y,z,R(r*.8),.05,color,{rotate:SIDE,finish:'satin'}),...[-.028,.028].map(d=>cyl(R(x+d),y,z,r,.005,'#59636a',{rotate:SIDE,finish:'satin'}))];
/** 책상형 3D 프린터 — 두 기둥 사이를 오르내리는 가로대와 노즐, 위에 얹은 실패. made 는 출력 중인 물건 */
const printer3d=(x,y,z,{gantry=.26,color='#e2702f',made=[]})=>[box(x,R(y+.035),z,.42,.07,.42,DARK,{finish:'satin',cornerRadius:.012}),bar(x,R(y+.086),R(z+.02),.3,.012,.3,'#59636a',{finish:'satin'}),
 ...[-1,1].map(s=>bar(R(x+s*.195),R(y+.29),R(z-.11),.028,.44,.04,'silver')),bar(x,R(y+.515),R(z-.11),.42,.028,.04,'silver'),bar(x,R(y+gantry+.1),R(z-.075),.4,.026,.026,'silver'),
 box(R(x+.03),R(y+gantry+.1),R(z-.03),.075,.085,.07,color,{finish:'satin',cornerRadius:.01}),cyl(R(x+.03),R(y+gantry+.045),R(z-.03),.006,.03,'#e9c46a',{top:2.4,sides:8}),bar(R(x+.1),R(y+.04),R(z+.212),.1,.045,.006,'#9fd6ee',{finish:'glow'}),
 cyl(x,R(y+.56),R(z-.11),.008,.12,'silver',{rotate:SIDE}),...spool(x,R(y+.565),R(z-.11),color,.09),...made];
const vase=(x,y,z,k,color)=>lathe(x,y,z,[[0,0],[.05*k,0],[.078*k,.05*k],[.06*k,.13*k],[.035*k,.17*k],[.05*k,.21*k],[.044*k,.21*k],[.03*k,.17*k],[0,.16*k]].map(p=>p.map(R)),color,{finish:'satin'});
/** 톱니바퀴 — 축이 z(앞을 본다) 또는 y(눕는다) */
const gear=(x,y,z,r,t,color,axis='y')=>{const n=10,p=[];for(let i=0;i<n;i++)for(const [a,k]of [[-.3,.82],[-.2,1],[.2,1],[.3,.82]]){const w=(i+a)/n*PI*2;p.push([R(Math.cos(w)*r*k+(axis==='y'?x:x)),R(Math.sin(w)*r*k+(axis==='y'?z:y))]);}return ext(axis,p,t,color,{at:axis==='y'?y:z,holes:[oval(r*.24,r*.24,0,0,12)],finish:'satin'});};
/** 조각배 — 시험 출력의 단골 */
const tug=(x,y,z,color)=>[ext('y',[[-.07,-.035],[.05,-.035],[.09,0],[.05,.035],[-.07,.035]].map(([a,b])=>[R(x+a),R(z+b)]),.04,color,{at:R(y+.02),finish:'satin'}),bar(R(x-.02),R(y+.07),z,.06,.06,.05,color,{finish:'satin'}),cyl(R(x-.045),R(y+.12),z,.013,.05,color,{sides:10,finish:'satin'})];
const DELTA=[[0,-.2],[-.175,.1],[.175,.1]];
const makerPrinters=()=>[slab(0,.8,0,2.3,.045,.72,'wood',{r:.012}),...[-1.08,1.08].flatMap(x=>[-.3,.3].map(z=>bar(x,.389,z,.055,.778,.055,'#4a555c',{finish:'paint'}))),bar(0,.22,0,2.2,.025,.6,'#4a555c',{finish:'paint'}),bar(0,.74,-.31,2.14,.07,.03,'#4a555c',{finish:'paint'}),
 ...printer3d(-.78,.823,.02,{color:'#e2702f',gantry:.2,made:[...tug(-.78,.915,.03,'#e2702f')]}),
 // 가운데 — 세 기둥의 델타형. 유리판 위에 꽃병을 쌓는다(위 테는 뚫려 있어 속이 보인다)
 cyl(0,.863,0,.26,.08,DARK,{sides:6,finish:'satin'}),cyl(0,.911,.02,.15,.014,'#8fb4c0',{finish:'gloss'}),...DELTA.flatMap(([x,z])=>[tube([[x,.9,z],[x,1.52,z]],.017,'silver'),bar(x,1.36,R(z*.93),.055,.08,.055,'#e0a63f',{finish:'satin'}),tube([[R(x*.9),1.34,R(z*.9)],[R(x*.2),1.2,R(z*.2+.01)]],.006,'#59636a')]),
 extH('y',arc(0,0,.26,-30,330,6).slice(0,6).map(([a,b])=>[a,b]),[arc(0,0,.2,-30,330,6).slice(0,6)],.04,DARK,{at:1.53,finish:'satin'}),cyl(0,1.19,.01,.05,.024,'#e0a63f',{finish:'satin'}),cyl(0,1.163,.01,.006,.03,'#e9c46a',{top:2.4,sides:8}),vase(0,.918,.01,1.05,'#3f8f8a'),
 ...printer3d(.78,.823,.02,{color:'#4f8fc4',gantry:.17,made:[gear(.78,.935,.03,.11,.05,'#4f8fc4')]}),
 // 아래 선반 — 실패와 다 뽑은 물건
 ...['#c9573f','#e0a63f','#7fb069','#4f8fc4','#f1ece0','#8e7cc3'].flatMap((c,i)=>spool(R(-.94+i*.09),.329,.12,c)),box(.62,.31,.06,.62,.15,.36,'#d9c39a',{finish:'matte'}),vase(.42,.386,.08,.9,'#e0a63f'),gear(.66,.42,.08,.09,.06,'#c9573f'),...tug(.86,.386,.1,'#7fb069')];
/** 공구 판 — 구멍 판에 건 톱 · 망치 · 렌치 · 드라이버 · 드릴 · 클램프, 아래는 부품 통 */
const driver=(x,y,color)=>[cyl(x,R(y-.05),.05,.015,.1,color,{sides:10,finish:'satin'}),cyl(x,R(y-.17),.05,.005,.15,'silver',{sides:8})];
const wrench=(x,y,h)=>[bar(x,R(y-h/2),.036,.02,h,.008,'silver'),extH('z',arc(x,y,.028,-60,240,10),[],.01,'silver',{at:.036}),cyl(x,R(y-h),.036,.02,.01,'silver',{rotate:FRONT,sides:12})];
const hammer=(x,y,wood='#c99a5e')=>[tube([[x,R(y-.3),.05],[x,y,.05]],.013,wood,{finish:'wood'}),bar(x,R(y+.01),.05,.13,.034,.034,'#59636a',{finish:'steel'}),cyl(R(x-.078),R(y+.01),.05,.022,.03,'#59636a',{rotate:SIDE,finish:'steel'})];
const makerTools=()=>[box(0,.58,.012,2.3,1.16,.024,'#e6d6b8',{finish:'matte'}),...[-.77,0,.77].map(x=>bar(x,.58,.0255,.006,1.12,.003,'#c9b48e',{finish:'matte'})),...[.02,1.14].map(y=>bar(0,y,.026,2.3,.04,.02,'#b9905c',{finish:'wood'})),
 // 손톱 — 칼날과 손잡이
 ext('z',[[-1.02,.93],[-.6,.99],[-.6,.87],[-1.02,.885]],.006,'silver',{at:.04}),extH('z',[[-.6,1.0],[-.47,1.02],[-.43,.93],[-.5,.84],[-.6,.86]],[oval(.035,.045,-.53,.93,14)],.022,'#c9573f',{at:.04,finish:'satin'}),
 ...hammer(-.95,.72),...hammer(-.76,.72,'#8a5f3a'),...[.3,.26,.22,.18,.15].flatMap((h,i)=>wrench(R(-.28+i*.075),1.0,h)),...['#c9573f','#e0a63f','#4f8fc4','#7fb069','#c9573f','#4f8fc4'].flatMap((c,i)=>driver(R(.22+i*.07),1.0,c)),
 // 펜치 · 전동 드릴 · 주황 클램프 · 줄자
 ...[-1,1].map(s=>tube([[R(-.52+s*.012),.7,.04],[R(-.52+s*.035),.6,.04],[R(-.52+s*.028),.48,.04]],.011,'#3f6f9c',{finish:'rubber',bend:.03})),bar(-.52,.725,.04,.05,.07,.016,'#59636a',{finish:'steel'}),
 box(-.12,.7,.07,.2,.085,.075,'#e0a63f',{finish:'satin',cornerRadius:.02}),cyl(.005,.7,.07,.022,.07,DARK,{rotate:SIDE,finish:'satin'}),bar(-.17,.6,.07,.05,.14,.05,DARK,{finish:'rubber'}),box(-.165,.52,.07,.11,.055,.08,DARK,{finish:'satin'}),
 ...[.72,.9].flatMap(x=>[bar(x,.74,.05,.018,.5,.018,'silver'),bar(R(x+.05),.95,.05,.11,.03,.026,'#e2702f',{finish:'paint'}),bar(R(x+.05),.62,.05,.11,.03,.026,'#e2702f',{finish:'paint'}),cyl(R(x+.09),.57,.05,.014,.1,'#e2702f',{sides:10,finish:'satin'})]),cyl(.36,.6,.05,.055,.045,'#e0a63f',{rotate:FRONT,finish:'satin'}),cyl(.36,.6,.075,.03,.004,DARK,{rotate:FRONT}),
 // 부품 통 여덟 칸
 bar(0,.13,.09,2.1,.02,.15,'#b9905c',{finish:'wood'}),...['#4f8fc4','#c9573f','#4f8fc4','#e0a63f','#c9573f','#4f8fc4','#e0a63f','#c9573f'].map((c,i)=>ext('x',[[.025,.141],[.15,.141],[.165,.22],[.025,.29]],.22,c,{at:R(-.91+i*.26),finish:'satin'}))];
/** 레이저 가공기 — 주황 투명 덮개 아래 벌집판과 잘라 낸 합판, 뒤로 나가는 배기관 */
const makerLaser=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.55,sz*.32,{r:.04}))),box(0,.42,0,1.26,.64,.8,'#dfe5e6',{finish:'paint',cornerRadius:.02}),...fronts(-.2,.4,.403,.78,.5,{cols:2,material:'#dfe5e6',finish:'paint',back:'#59636a'}),bar(0,.77,0,1.3,.06,.84,'#3f6f8f',{finish:'paint'}),
 ...[[0,-.4,1.3,.04],[0,.4,1.3,.04]].map(([x,z,w,d])=>bar(x,.84,z,w,.08,d,'#3f6f8f',{finish:'paint'})),...[-.63,.43].map(x=>bar(x,.84,0,.04,.08,.76,'#3f6f8f',{finish:'paint'})),bar(-.1,.806,0,1.02,.012,.74,'#3a4348',{finish:'grille'}),bar(-.18,.82,.02,.62,.012,.44,'#dcc195',{finish:'wood'}),
 gear(-.32,.829,.05,.12,.005,'#8a6238'),gear(-.05,.829,-.05,.085,.005,'#8a6238'),bar(-.1,.856,-.12,1.02,.02,.03,'silver'),box(.12,.868,-.12,.07,.05,.07,DARK,{finish:'satin'}),ball(.12,.835,-.09,.012,.012,.012,'#ff5a3c',{finish:'glow'}),
 box(-.1,1.215,-.244,1.06,.014,.74,'#e2702f',{finish:'glass',rotate:[-1.13,0,0]}),...[-.63,.43].map(x=>box(x,1.215,-.244,.022,.03,.76,'#3f6f8f',{finish:'paint',rotate:[-1.13,0,0]})),box(-.1,1.545,-.09,1.08,.03,.03,'#3f6f8f',{finish:'paint'}),
 box(.54,.89,0,.2,.03,.78,'#3f6f8f',{finish:'paint'}),bar(.54,.907,.18,.14,.006,.12,'#9fd6ee',{finish:'glow'}),cyl(.54,.915,.33,.03,.02,'#c9573f',{finish:'satin'}),tube([[.3,.5,-.38],[.3,.5,-.46],[.3,1.28,-.46]],.05,'#aab3b7',{bend:.08,finish:'satin'})];
/** 큰 공작대 — 바이스와 서랍, 위에는 클램프로 물린 나무 상자와 전동 드릴 */
const makerBench=()=>[surface(slab(0,.86,0,1.9,.06,.9,'#d3ad78',{r:.012,finish:'wood'})),...[-.85,.85].flatMap(x=>[-.36,.36].map(z=>bar(x,.415,z,.09,.83,.09,'#b98a55',{finish:'wood'}))),bar(0,.18,0,1.7,.03,.7,'#b98a55',{finish:'wood'}),...[-.36,.36].map(z=>bar(0,.77,z,1.62,.1,.03,'#b98a55',{finish:'wood'})),box(.42,.62,0,.72,.28,.6,'#4a7f8f',{finish:'paint'}),...fronts(.42,.62,.302,.7,.26,{rows:2,cols:2,kind:'drawer',material:'#558c9c',finish:'paint'}),
 // 바이스
 box(-.72,.945,.32,.16,.11,.12,'#3f6f8f',{finish:'paint',cornerRadius:.02}),box(-.72,.965,.42,.18,.09,.05,'#3f6f8f',{finish:'paint',cornerRadius:.01}),cyl(-.72,.93,.49,.014,.1,'silver',{rotate:FRONT}),cyl(-.72,.93,.535,.008,.18,'silver',{rotate:SIDE}),
 // 짜 맞추는 나무 상자
 ...[[-.13,0,.02,.3],[.33,0,.02,.3]].map(([x,,w,h])=>bar(x,R(.89+h/2),-.1,w,h,.36,'#e3cfa4',{finish:'wood'})),bar(.1,.905,-.1,.44,.02,.36,'#e3cfa4',{finish:'wood'}),bar(.1,1.04,-.1,.44,.018,.34,'#d6b988',{finish:'wood'}),bar(.1,1.04,-.272,.44,.3,.012,'#caa66f',{finish:'wood'}),
 bar(.1,1.12,.115,.62,.022,.022,'silver'),...[-.185,.385].map(x=>bar(x,1.12,.1,.026,.12,.05,'#e2702f',{finish:'paint'})),cyl(.46,1.12,.1,.016,.12,'#e2702f',{rotate:SIDE,finish:'satin'}),
 // 전동 드릴 · 목공 풀 · 자투리
 box(-.42,1.06,-.16,.19,.075,.07,'#e0a63f',{finish:'satin',cornerRadius:.02}),cyl(-.3,1.06,-.16,.02,.07,DARK,{rotate:SIDE,finish:'satin'}),bar(-.46,.99,-.16,.045,.1,.045,DARK,{finish:'rubber'}),box(-.455,.92,-.16,.11,.055,.08,DARK,{finish:'satin'}),
 cyl(.62,.96,-.2,.03,.14,'#f1ece0',{finish:'satin'}),cyl(.62,1.05,-.2,.012,.04,'#c9573f',{finish:'satin',top:.5}),bar(.66,.9,.2,.3,.02,.07,'#e3cfa4',{finish:'wood',rotate:[0,.4,0]}),bar(-.3,.9,.22,.26,.02,.05,'#caa66f',{finish:'wood',rotate:[0,-.3,0]})];

// ── 간호 실습실 ──
const SKIN='#e2b896',JOINT='#8d979b';
/** 실습용 마네킹 — 누운 사람 모형. 가슴 덮개를 열어 속 장기가 보이고 관절에 이음매가 있다. 머리가 −Z */
const manikin=()=>[ball(0,.105,-.7,.078,.088,.1,SKIN,{finish:'satin'}),ball(0,.196,-.695,.012,.016,.02,SKIN,{finish:'satin'}),...[-1,1].map(s=>bar(s*.03,.186,-.725,.024,.004,.006,'#5b4638')),ball(0,.178,-.65,.016,.006,.01,'#6a3f38',{finish:'matte'}),
 cyl(0,.09,-.6,.045,.1,JOINT,{rotate:FRONT,finish:'satin'}),soft(0,.1,-.36,.38,.19,.46,SKIN,{radius:.07,crown:.012,finish:'satin'}),
 slab(0,.2,-.38,.27,.01,.34,'#8f4a42',{r:.05,finish:'satin'}),...[-1,1].map(s=>ball(s*.066,.205,-.42,.055,.024,.1,'#e7a3a0',{finish:'satin'})),ball(.016,.218,-.41,.034,.024,.042,'#c2342c',{finish:'gloss'}),ball(-.03,.206,-.28,.07,.02,.04,'#a8493c',{finish:'satin'}),ball(.055,.205,-.26,.045,.018,.045,'#e0b45f',{finish:'satin'}),
 soft(0,.088,-.035,.34,.17,.24,'#3f6f9c',{radius:.06,finish:'fabric'}),
 ...[-1,1].flatMap(s=>[ball(s*.225,.1,-.54,.055,.055,.055,JOINT,{finish:'satin'}),tube([[s*.23,.1,-.53],[s*.285,.075,-.29]],.042,SKIN,{finish:'satin'}),ball(s*.285,.07,-.28,.042,.042,.042,JOINT,{finish:'satin'}),tube([[s*.285,.07,-.27],[s*.27,.06,-.03]],.035,SKIN,{finish:'satin'}),ball(s*.266,.055,.03,.038,.022,.06,SKIN,{finish:'satin'}),
  tube([[s*.09,.09,.08],[s*.1,.08,.4]],.064,SKIN,{finish:'satin'}),ball(s*.1,.078,.42,.058,.058,.058,JOINT,{finish:'satin'}),tube([[s*.1,.075,.43],[s*.1,.06,.72]],.048,SKIN,{finish:'satin'}),soft(s*.1,.1,.77,.08,.2,.085,SKIN,{radius:.035,finish:'satin'})]),
 ...[['#57b06a',-.12,-.53],['#e0c03a',.12,-.53],['#c9573f',.13,-.23]].map(([m,x,z])=>cyl(x,.197,z,.016,.012,m,{sides:10}))];
/** 채혈 · 주사 실습대 — 받침에 올린 팔 모형 셋과 주사기 · 솜 */
const armModel=(x,z,skin=SKIN)=>[slab(x,.756,z,.24,.018,.5,'#5f9fc4',{r:.03,finish:'leather'}),tube([[x,.81,R(z-.2)],[R(x+.005),.806,R(z+.07)]],.042,skin,{finish:'satin'}),cyl(x,.812,R(z-.2),.047,.02,JOINT,{rotate:FRONT,finish:'satin'}),ball(R(x+.005),.8,R(z+.13),.038,.022,.055,skin,{finish:'satin'}),...[-.026,-.009,.009,.026].map(d=>tube([[R(x+.005+d),.8,R(z+.16)],[R(x+.005+d*1.3),.79,R(z+.22)]],.0085,skin,{radial:6,finish:'satin'})),tube([[R(x+.03),.8,R(z+.1)],[R(x+.075),.79,R(z+.15)]],.01,skin,{radial:6,finish:'satin'}),
 cyl(x,.81,R(z-.1),.0455,.022,'#c9573f',{rotate:FRONT,finish:'rubber'})];
const armTable=()=>[surface(slab(0,.735,0,1.7,.026,.68,'#f2f4f2',{r:.02,finish:'satin'})),...[-.78,.78].flatMap(x=>[tube([[x,0,-.27],[x,.72,-.27]],.018,'silver'),tube([[x,0,.27],[x,.72,.27]],.018,'silver'),tube([[x,.12,-.27],[x,.12,.27]],.013,'silver')]),bar(0,.69,-.27,1.54,.05,.02,'silver'),
 ...armModel(-.56,.02),...armModel(-.08,.02,'#c98f68'),...armModel(.4,.02),
 // 스테인리스 쟁반의 주사기 · 솜, 노란 폐기함
 slab(.68,.755,.08,.2,.014,.36,'silver',{r:.02}),...[-.05,0,.05].flatMap(d=>[cyl(R(.68+d),.775,.1,.011,.1,'#dfeaf0',{rotate:FRONT,sides:10,finish:'gloss'}),cyl(R(.68+d),.775,.03,.004,.05,'silver',{rotate:FRONT,sides:6}),cyl(R(.68+d),.775,.165,.014,.012,'#4f8fc4',{rotate:FRONT,sides:10})]),...[[.65,-.04],[.71,-.05]].map(([x,z])=>ball(x,.78,z,.022,.018,.022,'#ffffff',{finish:'matte'})),
 box(.68,.83,-.22,.15,.16,.12,'#e6c23a',{finish:'satin',cornerRadius:.015}),box(.68,.915,-.22,.155,.02,.125,'#c9473a',{finish:'satin'})];

// ── 조리 실습실 ──
const pan=(x,y,z,r,food,dir=1)=>[lathe(x,y,z,[[0,0],[r*.8,0],[r,.045],[r*.95,.045],[r*.76,.01],[0,.01]].map(p=>p.map(R)),DARK,{finish:'satin'}),cyl(x,R(y+.018),z,R(r*.76),.012,food,{finish:'matte'}),tube([[R(x+dir*r*.9),R(y+.035),z],[R(x+dir*(r+.17)),R(y+.06),z]],.011,DARK,{finish:'rubber'})];
const veg=(x,y,z)=>[slab(x,R(y+.012),z,.4,.024,.26,'#c99a5e',{r:.02,finish:'wood'}),ball(R(x-.12),R(y+.06),R(z-.05),.038,.036,.038,'#c9473a',{finish:'gloss'}),ball(R(x-.05),R(y+.055),R(z-.07),.034,.032,.034,'#e0913f',{finish:'satin'}),ball(R(x-.1),R(y+.055),R(z+.045),.05,.034,.034,'#6f9a4f',{finish:'satin'}),...[0,1,2,3].map(i=>cyl(R(x+.02+i*.026),R(y+.034),R(z+.05),.018,.018,'#e8c65a',{rotate:SIDE,sides:12})),bar(R(x+.1),R(y+.03),R(z-.04),.2,.004,.032,'silver'),bar(R(x+.225),R(y+.032),R(z-.04),.09,.018,.024,DARK)];
/** 조리 실습대 — 싱크 · 도마 · 2구 화구가 한 줄에 있는 학생용 작업대. 앞(+Z)에 선다 */
const cookStation=()=>{const top=extH('y',rect(1.6,.75),[roundRect(.36,.38,.04,-.54,.02)],.03,'silver',{at:.885,bevel:.003});return [surface(top),...[-.76,.76].flatMap(x=>[-.33,.33].map(z=>cyl(x,.435,z,.02,.87,'silver',{sides:12}))),bar(0,.2,0,1.5,.022,.66,'silver'),bar(0,.62,-.33,1.5,.5,.02,'#dfe5e6',{finish:'paint'}),...[-.77,.77].map(x=>bar(x,.62,0,.02,.5,.64,'#dfe5e6',{finish:'paint'})),
 // 싱크와 수전
 bar(-.54,.79,.02,.35,.16,.37,STEEL,{finish:'steel'}),bar(-.54,.872,.02,.32,.006,.34,'#8b979c',{finish:'satin'}),tube([[-.54,.9,-.24],[-.54,1.2,-.24],[-.54,1.22,-.08],[-.54,1.13,-.05]],.013,'silver',{finish:'chrome',bend:.07}),bar(-.46,.93,-.24,.1,.014,.014,'silver',{finish:'chrome'}),
 // 도마와 채소, 화구와 팬
 ...veg(-.02,.9,.06),slab(.54,.905,.0,.44,.012,.56,'#20262a',{r:.02,finish:'gloss'}),...[-.14,.14].map(z=>extH('y',arc(.54,z,.1,0,345,16),[arc(.54,z,.092,0,345,16)],.002,'#c9573f',{at:.913,finish:'glow'})),...pan(.54,.914,-.14,.12,'#d99a4a',-1),cyl(.54,.98,.14,.11,.13,'silver'),cyl(.54,1.052,.14,.113,.014,'silver',{finish:'chrome'}),ball(.54,1.075,.14,.016,.014,.016,DARK),
 // 앞 걸이의 행주 · 국자, 아래 선반의 냄비와 볼
 tube([[-.3,.8,.375],[-.3,.8,.41],[.3,.8,.41],[.3,.8,.375]],.008,'silver',{bend:.02,finish:'chrome'}),box(.1,.7,.415,.2,.24,.016,'#e9e4d6',{finish:'fabric'}),bar(.1,.62,.424,.2,.02,.002,'#c9573f',{finish:'fabric'}),...[-.2,-.12].map(x=>tube([[x,.8,.41],[x,.62,.41]],.006,'silver')),ball(-.2,.61,.415,.03,.02,.03,'silver'),
 cyl(-.42,.3,.0,.14,.18,'silver'),cyl(-.42,.398,.0,.144,.014,'silver',{finish:'chrome'}),...[.22,.255,.29].map((y,i)=>cyl(.1,y,.04,R(.13-i*.004),.03,i%2?'#dfe5e6':'silver',{top:1.12})),cyl(.52,.29,-.02,.12,.15,'#c9573f',{finish:'gloss'}),cyl(.52,.372,-.02,.124,.014,'#b34a35',{finish:'gloss'})];};
/** 시연대 — 강사가 뒤에 서고 학생이 앞에서 본다. 왼쪽 절반은 화구 자리 — 위에 후드를 거는 틀과 국자 걸이가 있다 */
const cookDemo=()=>[bar(0,.05,0,2.1,.1,.62,'#3d4447',{finish:'matte'}),box(0,.485,.0,2.2,.77,.7,'#f1efe8',{finish:'satin',cornerRadius:.01}),...[-.73,0,.73].map(x=>bar(x,.485,.3515,.7,.72,.004,'wood')),surface(slab(0,.885,0,2.3,.032,.82,'#d9d5ca',{r:.012,finish:'stone'})),
 ...veg(.62,.901,.14),...[['#e8dfcf',.3,-.22,.075],['#c9e0c0',.47,-.24,.062],['#e3a45f',.63,-.22,.066],['#c9473a',.79,-.24,.058]].flatMap(([m,x,z,r])=>[lathe(x,.901,z,[[0,0],[r*.55,0],[r,.05],[r*.93,.05],[r*.5,.008],[0,.008]].map(p=>p.map(R)),WHITE,{finish:'ceramic'}),ball(x,.935,z,R(r*.8),.016,R(r*.8),m,{finish:'matte'})]),
 ...[-1.1,.02].flatMap(x=>[bar(x,1.485,-.37,.04,1.17,.04,'silver'),bar(x,.907,-.37,.1,.012,.07,'silver')]),bar(-.54,2.06,-.37,1.16,.04,.04,'silver')];

// ── 어학실습실 ──
/** 어학 부스 — 앞과 양옆을 막은 흡음 칸막이 책상, 헤드셋 걸이와 음성 조절기 */
const languageBooth=()=>[surface(slab(0,.725,.03,1.12,.03,.68,'#efe9dc',{r:.012,finish:'satin'})),box(0,.64,-.365,1.2,1.28,.05,'#5f8f9c',{finish:'fabric',cornerRadius:.015}),
 ...[-1,1].flatMap(s=>[ext('x',[[-.34,.02],[.3,.02],[.3,.86],[.16,1.24],[-.34,1.28]],.045,'#6f9fab',{at:s*.58,finish:'fabric',bevel:.012})]),bar(0,1.292,-.365,1.2,.02,.054,'#d3ad78',{finish:'wood'}),
 box(-.4,.775,-.2,.2,.07,.14,DARK,{finish:'satin',cornerRadius:.012}),cyl(-.44,.815,-.2,.022,.016,'#e0a63f',{finish:'satin'}),bar(-.36,.812,-.2,.05,.004,.05,'#7fd08a',{finish:'glow'}),
 // 걸어 둔 헤드셋
 bar(-.545,1.06,-.02,.03,.02,.02,'silver'),tube(arc(-.02,1.0,.085,-10,190,10).map(([z,y])=>[-.53,y,z]),.011,DARK,{bend:0,finish:'satin'}),...[-1,1].map(s=>cyl(-.52,.985,R(-.02+s*.084),.036,.03,'#c9573f',{rotate:SIDE,finish:'satin'}))];
/** 세계 지도 — 대륙마다 색을 달리한 벽 지도, 위에는 작은 깃발 줄 */
const LAND=[['#d9a45f',[[-.95,.42],[-.75,.5],[-.5,.5],[-.35,.42],[-.42,.3],[-.5,.2],[-.55,.1],[-.5,-.05],[-.6,.0],[-.68,.08],[-.78,.2],[-.85,.32]]],['#7fa86a',[[-.55,-.05],[-.42,-.04],[-.3,-.14],[-.34,-.28],[-.42,-.42],[-.47,-.5],[-.5,-.4],[-.53,-.25],[-.58,-.14]]],['#e6e3da',[[-.32,.52],[-.15,.53],[-.2,.42],[-.28,.4]]],
 ['#cf7f5f',[[-.1,.12],[.05,.15],[.18,.1],[.26,-.02],[.18,-.12],[.14,-.28],[.06,-.38],[0,-.3],[-.02,-.12],[-.12,-.04],[-.15,.05]]],['#8e7cb0',[[-.1,.2],[-.12,.3],[-.02,.36],[.02,.46],[.14,.5],[.2,.4],[.2,.25],[.1,.2],[.04,.23],[0,.18]]],['#5f9f8f',[[.21,.24],[.21,.42],[.3,.52],[.55,.54],[.85,.5],[.95,.44],[.82,.36],[.75,.24],[.65,.12],[.6,.02],[.54,.1],[.46,0],[.4,.1],[.3,.08],[.24,.16]]],['#c98fa0',[[.66,-.18],[.78,-.14],[.9,-.2],[.92,-.32],[.8,-.38],[.68,-.34]]]];
const FLAGS=[['#c9473a','#f1efe8','#3f6f9c'],['#4f8a5a','#f1efe8','#c9473a'],['#2e3438','#c9473a','#e0b53f'],['#3f6f9c','#f1efe8','#c9473a'],['#e0913f','#f1efe8','#4f8a5a'],['#3f6f9c','#e0b53f','#c9473a'],['#f1efe8','#c9473a','#f1efe8']];
const worldMap=()=>[box(0,.66,.015,2.3,1.32,.03,'#b9905c',{finish:'wood',cornerRadius:.01}),plate(0,.66,.034,2.2,1.22,'#c3dbe6'),...[-.55,0,.55].map(x=>plate(x,.66,.0352,.006,1.22,'#aecbd9')),...[.33,.66,.99].map(y=>plate(0,y,.0352,2.2,.006,'#aecbd9')),
 ...LAND.map(([m,p])=>ext('z',p.map(([x,y])=>[R(x*1.06),R(y*1.06+.66)]),.008,m,{at:.039,finish:'matte'})),...[[-.62,.95],[.1,.98],[.74,.9],[.1,.55],[-.42,.45],[.8,.36]].map(([x,y])=>ball(x,y,.05,.016,.016,.016,'#c9473a',{finish:'gloss',segments:[10,8]})),
 tube([[-1.15,1.66,.02],[-.4,1.56,.02],[.4,1.56,.02],[1.15,1.66,.02]],.005,DARK,{bend:.3}),...FLAGS.flatMap((f,i)=>{const x=-.93+i*.31,y=1.575-.055+Math.abs(i-3)*.017;return f.map((m,k)=>plate(R(x+(k-1)*.07),R(y-.05),.026,.07,.14,m,{finish:'fabric'}));})];
/** 손에 드는 것과 같은 규칙으로 머리에 쓰는 개인 헤드셋 — 마이크가 달렸다 */
const headset=()=>[tube(arc(0,.062,.104,0,180,12).map(([x,y])=>[x,y,0]),.011,DARK,{bend:0,finish:'satin'}),...[-1,1].map(s=>cyl(s*.1,.05,0,.04,.034,'#c9573f',{rotate:SIDE,finish:'satin'})),tube([[-.112,.045,.02],[-.1,.018,.09],[-.03,.012,.125]],.006,DARK,{bend:.03}),ball(-.025,.012,.127,.012,.012,.012,DARK,{finish:'rubber',segments:[8,6]})];

// ── 음악 연습실 ──
const BLACK='#24211f';
/** 그랜드 피아노의 평면 — 왼쪽(저음)은 곧고 오른쪽(고음)은 안으로 휜다. grow 는 바깥으로 넓히는 거리 */
const grand=(g=0)=>[[-.74-g,.52+g],[.74+g,.52+g],[.74+g,.14],[.71+g,-.02],[.62+g*.9,-.17-g*.4],[.48+g*.7,-.3-g*.7],[.34+g*.7,-.42-g*.7],[.25+g*.8,-.56-g*.5],[.2+g*.8,-.7-g*.5],[.1+g*.7,-.84-g*.8],[-.06,-.94-g],[-.28,-.98-g],[-.5,-.94-g],[-.66-g*.7,-.84-g*.7],[-.74-g,-.68]].map(p=>p.map(R));
const pianoGrand=()=>{const lid=.62,cx=Math.cos(lid),sx=Math.sin(lid),G={finish:'gloss'};return [
 extH('y',grand(),[grand(-.035).map(([x,z])=>[x,Math.min(z,.3)])],.3,BLACK,{at:.8,...G}),ext('y',grand(-.03),.04,BLACK,{at:.67,...G}),ext('y',grand(-.05).map(([x,z])=>[x,Math.min(z,.28)]),.02,'#cda65a',{at:.86,finish:'steel'}),
 // 현과 버팀대
 ...[-.6,-.5,-.4,-.3,-.2,-.1,0,.1,.2].map((x,i)=>bar(x,.876,R(-.3+i*.022),.01,.006,R(1.05-i*.075),'#e6dcc0',{finish:'steel'})),...[[-.45,-.32,1.1],[-.1,-.24,.95],[.3,-.05,.56]].map(([x,z,l])=>bar(x,.89,z,.035,.022,l,'#b98f45',{finish:'steel'})),
 // 건반 상자
 box(0,.735,.63,1.5,.09,.28,BLACK,{...G,cornerRadius:.01}),...[-.71,.71].map(x=>box(x,.83,.63,.08,.13,.28,BLACK,{...G,cornerRadius:.02})),bar(0,.79,.675,1.33,.022,.16,'#f7f4ec',{finish:'gloss'}),...Array.from({length:35},(_,i)=>i).filter(i=>![2,6].includes(i%7)).map(i=>bar(R(-.62+i*.0365),.806,.635,.016,.014,.095,'#1b1918',{finish:'satin'})),bar(0,.86,.525,1.4,.12,.02,BLACK,G),
 // 악보대와 악보
 box(0,1.05,.36,.72,.24,.016,BLACK,{...G,rotate:[-.28,0,0]}),...[-.115,.115].map(x=>box(x,1.06,.373,.21,.26,.004,'#f6f2e6',{finish:'matte',rotate:[-.28,0,0]})),...[-.115,.115].flatMap(x=>[0,1,2,3].map(k=>box(x,R(1.0+k*.045),R(.392-k*.013),.16,.008,.002,'#59636a',{finish:'matte',rotate:[-.28,0,0]}))),
 // 뚜껑 — 왼쪽 경첩에서 들어 올리고 받침대로 받친다
 {...ext('y',grand(.012).map(([x,z])=>[x,Math.min(z,.3)]),.022,BLACK,{at:0,...G}),position:[R(-.752+.752*cx),R(.965+.752*sx),R((.3-.992)/2)],rotate:[0,0,lid]},tube([[.68,.95,-.02],[.3,R(.965+1.05*sx-.02),-.05]],.011,BLACK,G),
 // 다리 셋과 페달
 ...[[-.62,.46],[.62,.46],[-.3,-.72]].flatMap(([x,z])=>[leg(x,z,.6,BLACK,{r:.055,foot:.62,y0:.06,finish:'gloss'}),cyl(x,.03,z,.03,.06,GOLD,{finish:'steel'})]),bar(0,.36,.36,.2,.6,.03,BLACK,G),box(0,.09,.4,.26,.07,.12,BLACK,G),...[-.06,0,.06].map(x=>bar(x,.075,.49,.024,.012,.1,GOLD,{finish:'steel'}))];};
const pianoStool=()=>[surface(soft(0,.44,0,.62,.08,.34,'#3a2f2c',{radius:.025,crown:.008,quilt:{face:'top',a:4,b:2,depth:.006},finish:'leather'})),box(0,.38,0,.56,.05,.29,BLACK,{finish:'gloss'}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.24,sz*.12,.36,BLACK,{r:.022,foot:.7,finish:'gloss'})))];
/** 보면대 — 악보 두 쪽. 앞(+Z)에서 본다 */
const musicStand=()=>[...[0,1,2].map(i=>{const a=i/3*PI*2+PI,x=R(Math.sin(a)*.22),z=R(Math.cos(a)*.22);return tube([[0,.16,0],[x,.012,z]],.009,DARK);}),tube([[0,.05,0],[0,1.02,0]],.011,DARK),box(0,1.14,-.02,.5,.34,.012,DARK,{finish:'satin',rotate:[-.42,0,0]}),bar(0,.985,.075,.5,.014,.05,DARK,{finish:'satin'}),
 ...[-.115,.115].flatMap(x=>[box(x,1.15,-.008,.21,.29,.003,'#f6f2e6',{finish:'matte',rotate:[-.42,0,0]}),...[0,1,2,3].map(k=>box(x,R(1.06+k*.058),R(.036-k*.026),.16,.01,.002,'#59636a',{finish:'matte',rotate:[-.42,0,0]}))])];
/** 받침에 세운 첼로 */
const cello=()=>{const W='#a5602f',body=[[0,.2],[.1,.205],[.19,.25],[.22,.34],[.19,.43],[.135,.49],[.125,.56],[.155,.64],[.165,.72],[.12,.8],[.04,.835],[0,.84]],out=[...body,...body.slice(1,-1).reverse().map(([x,y])=>[-x,y])];return [
 ext('z',out,.1,W,{at:0,bevel:.018,finish:'gloss'}),bar(0,.86,.045,.035,.62,.03,'#2c2320',{finish:'satin',rotate:[-.03,0,0]}),bar(0,1.2,.0,.045,.1,.04,W,{finish:'gloss'}),ball(0,1.265,-.01,.03,.035,.035,W,{finish:'gloss'}),...[-1,1].flatMap(s=>[1.19,1.225].map(y=>cyl(s*.04,y,0,.007,.05,'#2c2320',{rotate:SIDE,sides:8}))),
 bar(0,.44,.075,.1,.07,.012,'#e3c08a',{finish:'wood'}),bar(0,.31,.062,.045,.15,.014,'#2c2320',{finish:'satin'}),...[-.012,-.004,.004,.012].map(x=>tube([[x,.36,.075],[x,.475,.086],[x,1.17,.058]],.0018,'#e6e6e0',{radial:4,bend:0})),...[-1,1].map(s=>bar(s*.075,.47,.0525,.012,.11,.003,'#2c2320',{rotate:[0,0,s*.16]})),cyl(0,.1,0,.006,.2,'silver',{sides:8}),
 // 받침
 ...[-1,1].map(s=>tube([[s*.21,.012,.14],[s*.21,.3,-.03],[s*.21,.012,-.2]],.011,DARK,{bend:.05})),tube([[-.21,.2,-.075],[.21,.2,-.075]],.011,DARK),tube([[0,.2,-.075],[0,.92,-.085]],.011,DARK),...[-1,1].map(s=>tube([[0,.92,-.085],[s*.05,.92,.03]],.009,DARK))];};

// ── 미술 실기실 ──
const LEAN=.17,at3=(u,v,n)=>[u,R(.78+v*Math.cos(LEAN)+n*Math.sin(LEAN)),R(.08-v*Math.sin(LEAN)+n*Math.cos(LEAN))],lay=(u,v,w,h,m,k=1,o={})=>{const [x,y,z]=at3(u,v,.018+k*.0016);return box(x,y,z,w,h,.0014,m,{finish:'matte',rotate:[-LEAN,0,0],...o});},blot=(u,v,rx,ry,m,k=1)=>{const [x,y,z]=at3(u,v,.018+k*.0016);return {shape:'sphere',position:[R(x),y,z],size:[rx,ry,.0016],material:m,finish:'matte',rotate:[-LEAN,0,0],segments:[20,8]};};
const ART={
 // 연필 소묘 — 석고상
 bust:[lay(0,.42,.56,.72,'#f4f1e8',0),lay(0,.13,.12,.05,'#b9b6ae',1),blot(0,.27,.17,.075,'#cfccc4',1),lay(0,.24,.34,.07,'#cfccc4',1),blot(.08,.26,.085,.06,'#aeaba3',2),lay(0,.37,.085,.12,'#c3c0b8',2),blot(0,.52,.088,.125,'#dedbd3',3),blot(.045,.51,.045,.105,'#bdbab2',4),...[[-.07,.6,.05],[-.025,.645,.05],[.03,.645,.05],[.075,.6,.05],[-.085,.55,.032],[.085,.55,.032]].map(([u,v,r])=>blot(u,v,r,r,'#8f8d86',5)),...[-1,1].map(s=>blot(s*.032,.535,.014,.007,'#59636a',5)),blot(0,.455,.022,.006,'#8a8780',5)],
 // 유화 — 병과 과일
 still:[lay(0,.42,.56,.72,'#e8d9b8',0),lay(0,.22,.56,.3,'#8a5f4a',1),lay(-.12,.46,.09,.3,'#3f6f5a',2),lay(-.12,.65,.035,.1,'#3f6f5a',2),blot(.06,.31,.075,.07,'#c9473a',3),blot(.17,.29,.06,.055,'#e0a63f',3),blot(-.02,.28,.055,.05,'#7fa04f',4)],
 // 풍경 — 언덕과 하늘
 land:[lay(0,.42,.56,.72,'#a9cde0',0),blot(.12,.62,.06,.06,'#f3d98a',1),blot(-.1,.3,.2,.12,'#6f9a6a',1),lay(0,.17,.56,.2,'#8fb36a',2),lay(.05,.17,.06,.2,'#e3cfa0',3)],
};
/** 이젤 — A 자 나무 다리와 작업 중인 캔버스. 앞(+Z)에 서서 그린다 */
const easel=art=>[...[-1,1].map(s=>tube([[s*.33,.01,.2],[s*.05,1.72,-.1]],.017,'#b98a55',{finish:'wood',radial:6})),tube([[0,1.6,-.1],[0,.01,-.5]],.017,'#b98a55',{finish:'wood',radial:6}),bar(0,.35,.142,.54,.05,.022,'#b98a55',{finish:'wood'}),bar(0,.765,.1,.66,.03,.09,'#b98a55',{finish:'wood'}),bar(0,1.56,-.055,.12,.05,.05,'#b98a55',{finish:'wood'}),
 box(...at3(0,.42,0),.6,.76,.03,'#efe9da',{finish:'fabric',rotate:[-LEAN,0,0]}),...ART[art],...[['#c9573f',-.26],['#4f8fc4',-.22],['#e0a63f',.24]].map(([m,x])=>cyl(x,.79,.13,.008,.09,m,{rotate:SIDE,sides:8}))];
/** 벽에 붙인 종이 한 장 — draws 는 종이 가운데에서 잰 그림 조각: ['d', x, y, r, 색] 동그라미 · ['b', x, y, w, h, 색, 기울기] 띠 · ['p', [[x, y] …], 색] 다각형 */
const paper=(x,y,w,h,draws,{ground='#f7f3e8',z=.004}={})=>[bar(x,y,z,w,h,.004,ground,{finish:'matte'}),...draws.map((d,i)=>{const q=R(z+.0026+i*.0007),f={finish:'matte'};return d[0]==='d'?cyl(R(x+d[1]),R(y+d[2]),q,d[3],.0014,d[4],{rotate:FRONT,sides:18,...f}):d[0]==='b'?bar(R(x+d[1]),R(y+d[2]),q,d[3],d[4],.0014,d[5],{...f,...(d[6]?{rotate:[0,0,d[6]]}:{})}):ext('z',d[1].map(([a,b])=>[R(x+a),R(y+b)]),.0014,d[2],{at:q,...f});})];
/** 벽에 붙인 실기 과제 — 크로키 · 색 견본 · 구성 */
const croquis=(lean,m='#59636a')=>[['d',lean*.3,.17,.032,m],['b',lean*.15,.06,.05,.17,m,-lean],['b',-.035,-.12,.03,.22,m,.12],['b',.05,-.12,.03,.22,m,-.2],['b',.1,.09,.16,.022,m,.5]];
const artWall=()=>shift([...paper(-.92,.62,.42,.56,croquis(.12)),...paper(-.42,.6,.42,.56,croquis(-.2,'#8a6a5a')),...paper(.1,.63,.46,.46,[['b',-.1,.1,.2,.2,'#c9473a'],['b',.1,.1,.2,.2,'#e0a63f'],['b',-.1,-.1,.2,.2,'#4f8fc4'],['b',.1,-.1,.2,.2,'#6f9a4f'],['d',0,0,.12,'#f1efe8']]),...paper(.62,.62,.42,.56,[['p',[[-.15,-.2],[.15,-.2],[.15,-.02],[-.15,-.02]],'#8a5f4a'],['d',-.05,.03,.07,'#c9473a'],['d',.07,.02,.055,'#e0a63f'],['b',-.1,.14,.05,.22,'#3f6f5a']]),
 ...paper(1.08,.6,.34,.5,Array.from({length:12},(_,i)=>['b',R(-.09+(i%3)*.09),R(.17-Math.floor(i/3)*.11),.075,.09,['#c9473a','#e0913f','#e0c65a','#6f9a4f','#5f9f8f','#4f8fc4','#5f6fb0','#8e7cb0','#c98fa0','#8a5f4a','#59636a','#c9c6bf'][i]])),
 ...paper(-.66,.16,.4,.28,[['d',.05,.02,.08,'#d9c39a'],['d',-.08,-.02,.06,'#8fa8b0']]),...paper(.1,.15,.4,.28,[['b',0,-.06,.34,.1,'#8fb36a'],['d',.1,.05,.05,'#e0a63f']]),...paper(.62,.16,.4,.28,[['d',-.09,.01,.07,'#c98f68'],['d',.07,.03,.05,'#6f9a4f'],['b',0,-.09,.34,.05,'#d9c39a']])],-.01);
/** 석고 흉상과 나무 회전대 */
const bustStand=()=>{const P='#f3f1ea',M={finish:'matte'};return [...[0,1,2].map(i=>{const a=i/3*PI*2+.5;return tube([[R(Math.sin(a)*.24),.0035,R(Math.cos(a)*.24)],[R(Math.sin(a)*.1),.92,R(Math.cos(a)*.1)]],.019,'#a87b4d',{finish:'wood',radial:6});}),cyl(0,.4,0,.13,.02,'#a87b4d',{finish:'wood'}),disc(0,.935,0,.23,.035,'#a87b4d'),
 lathe(0,.952,0,[[0,0],[.115,0],[.115,.03],[.085,.05],[.08,.09],[.1,.11],[0,.12]],P,M),ext('z',[[-.21,1.2],[-.225,1.27],[-.17,1.325],[-.06,1.35],[.06,1.35],[.17,1.325],[.225,1.27],[.21,1.2],[.09,1.06],[-.09,1.06]],.18,P,{at:0,bevel:.05,...M}),cyl(0,1.4,-.005,.055,.14,P,M),
 ball(0,1.53,.01,.083,.108,.095,P,M),ball(0,1.462,.05,.045,.03,.045,P,M),box(0,1.525,.102,.022,.06,.03,P,{...M,cornerRadius:.008,rotate:[-.2,0,0]}),...[-1,1].flatMap(s=>[ball(s*.034,1.545,.088,.016,.008,.012,'#d9d5ca',M),ball(s*.086,1.52,.0,.012,.028,.018,P,M)]),bar(0,1.487,.096,.034,.006,.01,'#d9d5ca'),
 ...[[0,1.625,.03,.07],[.055,1.61,.02,.05],[-.055,1.61,.02,.05],[.075,1.57,-.03,.05],[-.075,1.57,-.03,.05],[0,1.6,-.055,.075],[.045,1.52,-.08,.055],[-.045,1.52,-.08,.055],[0,1.47,-.075,.05],[.03,1.645,-.02,.05],[-.03,1.645,-.02,.05]].map(([x,y,z,r])=>ball(x,y,z,r,R(r*.8),r,P,{...M,segments:[12,8]}))];};
/** 재료 선반 — 붓통 · 물감 통 · 말아 둔 종이 · 기대 놓은 캔버스 */
const artShelf=()=>[...[-.79,0,.79].map(x=>bar(x,.4,0,.025,.8,.38,'wood',{tone:.1})),...[.05,.42,.8].map(y=>bar(0,y,0,1.62,.025,.4,'wood',{tone:.1})),bar(0,.43,-.185,1.6,.78,.012,'wood',{tone:-.1}),
 ...['#c9473a','#e0a63f','#4f8fc4','#6f9a4f','#8e7cb0','#f1efe8'].flatMap((m,i)=>[cyl(R(-.66+i*.115),.505,.04,.048,.14,m,{finish:'satin'}),cyl(R(-.66+i*.115),.582,.04,.05,.014,'#59636a',{finish:'satin'})]),...[0,1,2].map(i=>cyl(R(.2+i*.09),.475,.02,.04,.34,'#efe6d2',{rotate:FRONT,finish:'matte'})),...[.24,.33].map(x=>cyl(x,.548,.02,.04,.34,'#e3d8c0',{rotate:FRONT,finish:'matte'})),
 ...[['#c98f68',-.6],['#8fa8b0',-.36],['#d9c39a',-.12]].map(([m,x])=>box(x,.16,.02,.2,.18,.28,m,{finish:'matte'})),...[.16,.26,.36,.46,.56,.66].map((x,i)=>bar(x,.22,.03,.02,.32,.3,['#c9473a','#efe6d2','#4f8fc4','#6f9a4f','#efe6d2','#e0a63f'][i],{finish:'matte'})),
 // 상판 위 — 붓통 셋, 물감 튜브, 팔레트
 ...[[-.62,'#8fa8b0'],[-.46,'#c98f68'],[-.3,'#59636a']].flatMap(([x,m],k)=>[cyl(x,.875,-.02,.045,.12,m,{finish:'ceramic'}),...[[-.02,-.01,.1],[.015,.012,-.08],[.002,-.02,.02],[.024,-.012,.14]].map(([dx,dz,t],i)=>tube([[R(x+dx),.9,R(-.02+dz)],[R(x+dx+t*.4),R(1.1+((i+k)%3)*.03),R(-.02+dz*2)]],.006,i%2?'#d9b27a':'#c9573f',{radial:5}))]),
 ext('y',oval(.17,.12,.08,.03,20),.012,'#d9b27a',{at:.819,finish:'wood'}),...[['#c9473a',0,0],['#e0a63f',.07,-.04],['#4f8fc4',.13,.02],['#f1efe8',.06,.07],['#6f9a4f',.17,.06]].map(([m,x,z])=>ball(x,.828,z,.022,.008,.018,m,{finish:'gloss',segments:[10,6]})),...[[.42,'#c9473a'],[.5,'#4f8fc4'],[.58,'#e0a63f'],[.66,'#6f9a4f']].map(([x,m])=>box(x,.83,.04,.035,.03,.14,m,{finish:'satin',cornerRadius:.01}))];

// ── 강의 촬영 ──
/** 촬영 조명 — 삼각대에 올린 네모난 확산 상자. 앞(+Z) 아래로 비춘다 */
const softbox=()=>[...[0,1,2].map(i=>{const a=i/3*PI*2+PI/3;return tube([[0,.62,0],[R(Math.sin(a)*.4),.012,R(Math.cos(a)*.4)]],.011,DARK);}),cyl(0,.62,0,.026,.06,DARK),tube([[0,.3,0],[0,1.86,0]],.014,DARK),cyl(0,1.86,0,.03,.07,DARK),box(0,1.9,-.06,.11,.12,.2,DARK,{finish:'satin'}),
 cyl(0,1.84,.18,.36,.32,'#23282c',{sides:4,top:.28,rotate:[-1.134,0,0],finish:'fabric'}),box(0,1.77,.332,.7,.7,.014,'#fff7e2',{finish:'glow',rotate:[.436,0,0]})];
/** 크로마키 배경 — 초록 천을 건 틀과 바닥에 이어 깐 초록 매트 */
const chromaWall=()=>[...[-1.48,1.48].flatMap(x=>[tube([[x,.012,-.1],[x,.012,.14]],.014,DARK),tube([[x,0,-.06],[x,2.3,-.06]],.018,DARK)]),tube([[-1.52,2.28,-.06],[1.52,2.28,-.06]],.02,DARK),ext('y',Array.from({length:33},(_,i)=>[R(-1.42+i*.08875),R(-.03+Math.sin(i*.9)*.008)]).concat(Array.from({length:33},(_,i)=>[R(1.42-i*.08875),R(-.045+Math.sin((32-i)*.9)*.008)])),2.26,'#5cb865',{at:1.145,finish:'matte',crease:60}),...[-1.2,-.6,0,.6,1.2].map(x=>bar(x,2.285,-.045,.04,.05,.05,'#59636a'))];
const chromaFloor=()=>[slab(0,.003,0,2.84,.006,1.7,'#5cb865',{r:.02,finish:'matte'})];
/** 흡음 스펀지 — 골 방향을 엇갈린 열두 조각 */
const foamTile=(x,y,m,turn)=>{const n=4,s=.3,z0=.012,pts=[[-s/2,z0]];for(let i=0;i<n;i++)pts.push([R(-s/2+(i+.5)*s/n),.058],[R(-s/2+(i+1)*s/n),z0]);const prof=[[-s/2,0],...pts,[s/2,0]];
 return turn?ext('y',prof.map(([a,b])=>[R(x+a),b]).reverse(),.296,m,{at:y,finish:'matte',crease:10}):ext('x',prof.map(([a,b])=>[b,R(y+a)]),.296,m,{at:x,finish:'matte',crease:10});};
const soundFoam=()=>Array.from({length:12},(_,i)=>{const c=i%4,r=Math.floor(i/4);return foamTile(R(-.45+c*.3),R(.15+r*.3),(c+r)%3===0?'#6f8f9c':'#59636a',(c+r)%2);});

// ── 취업상담 · AI 면접 ──
/** 면접 부스 — 뒤와 왼쪽은 흡음벽, 앞은 유리. 안쪽 선반의 화면을 보고 앉는다. 화면은 mountOn 으로 얹는다(선반 윗면 0.75). 앞(+Z)이 드나드는 쪽 */
const interviewBooth=()=>[box(0,1.08,-.86,1.86,2.16,.08,'#39535f',{finish:'fabric'}),box(.89,1.08,-.03,.08,2.16,1.58,'#456370',{finish:'fabric'}),...[-.62,0,.62].map(x=>bar(x,1.3,-.8175,.58,1.5,.006,'#4d6c79',{finish:'fabric'})),
 ...[[-.89,-.8],[-.89,.74],[.89,.74]].map(([x,z])=>bar(x,1.08,z,.05,2.16,.05,DARK,{finish:'paint'})),bar(-.89,2.13,-.03,.05,.06,1.58,DARK,{finish:'paint'}),bar(0,2.13,.74,1.8,.06,.05,DARK,{finish:'paint'}),bar(-.89,.04,-.03,.05,.08,1.5,DARK,{finish:'paint'}),bar(-.89,1.09,-.03,.012,2.0,1.5,'glass'),
 // 화면 선반 · 둥근 조명 · 카메라
 bar(0,.735,-.6,1.5,.03,.44,'#d3ad78',{finish:'wood'}),bar(0,.6,-.79,1.3,.24,.05,'#d3ad78',{finish:'wood'}),tube(arc(0,1.62,.2,0,342,18).map(([x,y])=>[x,y,-.7]),.02,'#fff8e4',{closed:true,bend:0,finish:'glow'}),cyl(0,1.62,-.74,.012,.1,DARK,{rotate:FRONT}),box(0,1.62,-.7,.07,.07,.06,DARK,{finish:'satin'}),cyl(0,1.62,-.665,.024,.012,'#16232b',{rotate:FRONT,finish:'gloss'}),
 // 의자
 cyl(0,.012,.2,.24,.02,DARK),cyl(0,.24,.2,.025,.44,'silver'),surface(soft(0,.475,.2,.46,.07,.44,'#c98f5a',{radius:.03,crown:.01,finish:'leather'})),soft(0,.74,.42,.44,.34,.05,'#c98f5a',{radius:.025,finish:'leather',rotate:[.1,0,0]}),tube([[0,.46,.36],[0,.6,.45]],.018,'silver')];
/** 채용 공고판 — 코르크판에 꽂은 종이들 */
const jobBoard=()=>[box(0,.5,.014,1.9,1.0,.028,'#b9905c',{finish:'wood',cornerRadius:.008}),bar(0,.5,.029,1.82,.92,.004,'#cda97a',{finish:'card'}),...[[-.68,.62,.34,.5,'#3f6f9c'],[-.27,.66,.36,.44,'#c9573f'],[.16,.62,.34,.5,'#4f8a5a'],[.6,.66,.42,.42,'#e0a63f'],[-.72,.16,.28,.24,'#e0a63f'],[-.3,.2,.4,.28,'#3f6f9c'],[.18,.18,.36,.26,'#8e7cb0'],[.64,.2,.36,.3,'#c9573f']].flatMap(([x,y,w,h,m])=>[...paper(x,y,w,h,[['b',0,R(h*.36),R(w-.06),R(h*.2),m],...[.1,-.02,-.14,-.26].map((k,i)=>['b',i===3?R(-w*.14):0,R(h*k),i===3?R(w*.5):R(w*.76),.014,'#8b979c'])],{z:.033}),ball(x,R(y+h/2-.012),.045,.012,.012,.012,'#c9473a',{finish:'gloss',segments:[8,6]})])];

/** 면접 정장 대여 걸이 — 앞을 보게 건 재킷 넷과 구두 */
const suitRack=()=>[...[-.86,.86].flatMap(x=>[tube([[x,.03,0],[x,1.62,0]],.016,'#59636a'),tube([[x,.02,-.22],[x,.02,.22]],.016,'#59636a')]),tube([[-.86,1.6,0],[.86,1.6,0]],.016,'#59636a'),slab(0,.2,0,1.7,.022,.4,'#d3ad78',{r:.02,finish:'wood'}),
 ...[['#2b3a52','#a5402f'],['#33383d','#3f6f9c'],['#5b6670','#2b3a52'],['#22262b','#8e7cb0']].flatMap(([m,tie],i)=>{const x=R(-.6+i*.4),F={finish:'fabric'};return [tube([[x,1.6,0],[x,1.55,.02]],.006,'silver'),tube([[R(x-.15),1.46,.02],[x,1.54,.02],[R(x+.15),1.46,.02]],.009,'#b9905c',{finish:'wood'}),bar(x,1.3,.035,.13,.36,.03,'#f6f4ee',F),ext('z',[[x-.02,1.46],[x+.02,1.46],[x+.03,1.2],[x,1.14],[x-.03,1.2]].map(q=>q.map(R)),.006,tie,{at:.055,...F}),
  ...[-1,1].map(s=>ext('z',[[x+s*.012,.86],[x+s*.17,.85],[x+s*.165,1.2],[x+s*.18,1.42],[x+s*.09,1.505],[x+s*.05,1.5],[x+s*.012,1.16]].map(q=>q.map(R)),.075,m,{at:.045,bevel:.014,...F})),...[-1,1].map(s=>tube([[R(x+s*.165),1.42,.04],[R(x+s*.185),1.14,.055],[R(x+s*.175),.92,.06]],.04,m,{...F,bend:.08})),cyl(x,1.06,.087,.009,.006,'#c7a45a',{rotate:FRONT,sides:8})];}),
 ...[-.5,-.05,.45].flatMap(x=>[-1,1].map(s=>soft(R(x+s*.055),.245,.03,.085,.07,.26,'#1f2326',{radius:.03,finish:'leather',round:2})))];

// ── 과학실 ──
const flask=(x,y,z,k,liquid)=>[lathe(x,y,z,[[0,0],[.05*k,0],[.054*k,.012*k],[.018*k,.085*k],[.016*k,.13*k],[.021*k,.134*k],[.012*k,.134*k],[.012*k,.085*k],[0,.08*k]].map(p=>p.map(R)),'#cfe3ea',{finish:'glass'}),cyl(x,R(y+.022*k),z,R(.044*k),R(.036*k),liquid,{top:.72,finish:'gloss'})];
const beaker=(x,y,z,k,liquid)=>[lathe(x,y,z,[[0,0],[.034*k,0],[.034*k,.09*k],[.03*k,.09*k],[.03*k,.006],[0,.006]].map(p=>p.map(R)),'#cfe3ea',{finish:'glass'}),cyl(x,R(y+.03*k),z,R(.029*k),R(.05*k),liquid,{finish:'gloss'})];
/** 현미경 — 앞(+Z)에서 들여다본다 */
const microscope=(x,y,z)=>[box(x,R(y+.015),z,.13,.03,.19,DARK,{finish:'satin'}),box(x,R(y+.13),R(z-.07),.05,.22,.045,WHITE,{finish:'satin'}),box(x,R(y+.115),R(z+.005),.12,.014,.12,DARK,{finish:'satin'}),cyl(x,R(y+.22),R(z+.005),.026,.12,WHITE,{finish:'satin',rotate:[-.4,0,0]}),cyl(x,R(y+.3),R(z+.045),.018,.07,DARK,{rotate:[-.4,0,0]}),cyl(x,R(y+.15),R(z-.012),.014,.05,'silver',{rotate:[-.4,0,0]}),...[-1,1].map(s=>cyl(R(x+s*.035),R(y+.09),R(z-.07),.022,.02,DARK,{rotate:SIDE,sides:14}))];
/** 과학 실험대 — 가운데 개수대, 삼발이와 플라스크 · 시험관 · 현미경. 양쪽에서 쓴다 */
const scienceBench=()=>{const T=.82;return [surface(extH('y',rect(1.9,.84),[rect(.34,.3,0,0)],.04,'#39444a',{at:R(T-.02),bevel:.004,finish:'satin'})),bar(0,.05,0,1.72,.1,.6,'#3d4447',{finish:'matte'}),bar(0,.44,0,1.8,.68,.68,'#e6ebe9',{finish:'satin'}),...[1,-1].flatMap(s=>[-.6,0,.6].map(x=>bar(x,.44,s*.3435,.58,.62,.006,'#8fb7a9',{finish:'satin'}))),...[1,-1].flatMap(s=>[-.4,.2,.8].map(x=>bar(x,.62,s*.352,.014,.12,.014,'silver'))),
 bar(0,.72,0,.33,.12,.29,'#cfd6d8',{finish:'satin'}),tube([[0,T,-.2],[0,R(T+.28),-.2],[0,R(T+.3),-.06],[0,R(T+.22),-.04]],.012,'silver',{finish:'chrome',bend:.05}),...[-1,1].map(s=>bar(s*.05,R(T+.05),-.2,.05,.016,.016,'#3f8fc4',{finish:'satin'})),
 // 삼발이 위에서 끓는 플라스크와 알코올램프
 tube(arc(-.55,.02,.075,0,340,14).map(([x,z])=>[x,R(T+.19),z]),.006,DARK,{closed:true,bend:0}),...[0,1,2].map(i=>{const a=i/3*PI*2;return tube([[R(-.55+Math.cos(a)*.075),R(T+.19),R(.02+Math.sin(a)*.075)],[R(-.55+Math.cos(a)*.1),T,R(.02+Math.sin(a)*.1)]],.005,DARK);}),...flask(-.55,R(T+.196),.02,1.15,'#3f8fd0'),lathe(-.55,T,.02,[[0,0],[.045,0],[.05,.03],[.02,.06],[0,.06]],'#8fb4e0',{finish:'glass'}),ball(-.55,R(T+.105),.02,.016,.036,.016,'#ff9a3c',{finish:'glow'}),
 // 시험관대 · 비커 · 현미경 · 페트리 접시
 bar(-.28,R(T+.085),.2,.24,.012,.06,'#c99a5e',{finish:'wood'}),bar(-.28,R(T+.01),.2,.24,.02,.07,'#c99a5e',{finish:'wood'}),...[-.115,.115].map(d=>bar(R(-.28+d),R(T+.05),.2,.012,.08,.05,'#c99a5e',{finish:'wood'})),...['#c9473a','#e0c03a','#4f9a62','#4f8fc4','#8e7cb0'].map((m,i)=>cyl(R(-.365+i*.0425),R(T+.075),.2,.012,.12,m,{sides:10,finish:'gloss'})),
 ...microscope(.52,T,.12),...beaker(.3,T,.24,1.1,'#7fc48a'),...beaker(.72,T,-.2,1.25,'#e0a63f'),...flask(.36,T,-.24,1,'#c9473a')];};
/** 인체 골격 모형 — 받침 기둥에 걸려 있다 */
const skeleton=()=>{const B='#ece3cd',M={finish:'satin'},bone=(a,b,r=.014)=>[tube([a,b],r,B,{...M,radial:7}),ball(...a,r*1.6,r*1.5,r*1.6,B,{...M,segments:[8,6]}),ball(...b,r*1.6,r*1.5,r*1.6,B,{...M,segments:[8,6]})];return [
 ...[0,1,2,3].flatMap(i=>{const a=i/4*PI*2+PI/4,x=R(Math.sin(a)*.24),z=R(Math.cos(a)*.24-.06);return [tube([[0,.08,-.06],[x,.055,z]],.012,DARK),cyl(x,.022,z,.022,.02,DARK,{rotate:SIDE,sides:12})];}),tube([[0,.06,-.1],[0,1.79,-.1],[0,1.79,0]],.011,'silver',{bend:.05}),
 ball(0,1.665,.0,.08,.092,.098,B,M),ball(0,1.6,.045,.052,.04,.05,B,M),...[-1,1].map(s=>ball(s*.032,1.66,.084,.02,.022,.016,DARK,{finish:'matte',segments:[10,8]})),ball(0,1.628,.094,.01,.014,.008,DARK,{finish:'matte',segments:[8,6]}),bar(0,1.588,.09,.05,.012,.012,WHITE),
 ...Array.from({length:12},(_,i)=>cyl(0,R(1.05+i*.044),-.035,.021,.03,B,{...M,sides:10})),...[1.42,1.37,1.32,1.27,1.22,1.17].map((y,i)=>tube(oval(R(.115+Math.sin((i+1)/7*PI)*.035),R(.085+Math.sin((i+1)/7*PI)*.02),0,.02,16).map(([x,z])=>[x,R(y-(z-.02)*.35),z]),.0085,B,{...M,closed:true,bend:0,radial:5})),bar(0,1.31,.105,.03,.2,.014,B,{...M,rotate:[.12,0,0]}),
 ...bone([-.17,1.45,0],[0,1.44,.05],.011),...bone([.17,1.45,0],[0,1.44,.05],.011),...[-1,1].flatMap(s=>[...bone([s*.18,1.44,0],[s*.215,1.14,.01],.014),...bone([s*.215,1.13,.01],[s*.225,.87,.04],.012),ball(s*.228,.8,.05,.022,.055,.014,B,{...M,segments:[8,6]}),...bone([s*.08,.98,0],[s*.095,.54,.01],.018),...bone([s*.095,.52,.01],[s*.09,.14,-.01],.015),box(s*.09,.105,.04,.055,.04,.17,B,{...M,cornerRadius:.016})]),
 extH('z',[[-.13,1.05],[-.05,1.0],[.05,1.0],[.13,1.05],[.1,.95],[.03,.91],[-.03,.91],[-.1,.95]],[oval(.022,.02,-.052,.965,10),oval(.022,.02,.052,.965,10)],.07,B,{at:-.01,bevel:.014,...M})];};

// ── 로봇 교실 ──
/** 로봇 경기 매트 — 검은 주행선과 색 구역 */
const robotMat=()=>{const at=y=>({at:y,finish:'matte'});return [slab(0,.002,0,2.6,.004,1.8,'#3a4a57',{r:.02,finish:'matte'}),slab(0,.0048,0,2.48,.0016,1.68,'#f3f1ea',{r:.02,bevel:0,finish:'matte'}),
 extH('y',roundRect(1.96,1.16,.36,.1,.06),[roundRect(1.88,1.08,.32,.1,.06)],.0012,'#22282c',at(.0062)),ext('y',rect(.04,.5,.1,-.23),.0012,'#22282c',at(.0063)),...[[-1.0,-.6,.34,'#c9473a'],[1.0,.62,.3,'#4f8fc4'],[.1,.08,.26,'#e0a63f'],[1.0,-.6,.26,'#6f9a4f']].map(([x,z,s,m])=>ext('y',rect(s,s,x,z),.0014,m,at(.0064))),...[-.5,-.4,-.3].map((x,i)=>ext('y',rect(.05,.2,x,.64),.0014,i%2?'#f3f1ea':'#22282c',at(.0072)))];};
/** 바퀴 로봇 — 두 눈 센서와 집게. 앞이 +Z */
const rover=(k=1,shell='#f1efe8',trim='#e2702f')=>{const s=n=>R(n*k);return [box(0,s(.12),0,s(.26),s(.09),s(.3),DARK,{finish:'satin',cornerRadius:s(.02)}),box(0,s(.2),s(-.02),s(.22),s(.09),s(.22),shell,{finish:'satin',cornerRadius:s(.03)}),...[-1,1].flatMap(d=>[cyl(s(d*.16),s(.1),s(-.05),s(.1),s(.045),'#23282c',{rotate:SIDE,finish:'rubber'}),cyl(s(d*.185),s(.1),s(-.05),s(.055),s(.012),trim,{rotate:SIDE,finish:'satin'}),cyl(s(d*.05),s(.3),s(.075),s(.036),s(.05),trim,{rotate:FRONT,finish:'satin'}),cyl(s(d*.05),s(.3),s(.102),s(.024),s(.006),'#16232b',{rotate:FRONT,finish:'gloss'}),
  tube([[s(d*.05),s(.09),s(.15)],[s(d*.09),s(.09),s(.23)],[s(d*.055),s(.09),s(.3)]],s(.014),trim,{bend:s(.03),finish:'satin'})]),box(0,s(.3),s(.04),s(.2),s(.085),s(.06),shell,{finish:'satin',cornerRadius:s(.02)}),cyl(0,s(.03),s(.12),s(.03),s(.03),'silver',{rotate:SIDE}),bar(0,s(.2495),s(-.05),s(.12),s(.008),s(.1),'#4f9a62',{finish:'satin'}),tube([[s(.08),s(.24),s(-.1)],[s(.08),s(.42),s(-.1)]],s(.005),DARK),ball(s(.08),s(.43),s(-.1),s(.016),s(.016),s(.016),'#c9473a',{finish:'glow',segments:[8,6]})];};
/** 책상 위 로봇 만들기 — 부품 상자와 조립 중인 로봇 */
const robotKit=()=>[bar(-.12,.006,0,.36,.012,.3,'#4f8fc4',{finish:'satin'}),...[[-.295,0,.012,.3],[.055,0,.012,.3]].map(([x,z,w,d])=>bar(x,.03,z,w,.06,d,'#4f8fc4',{finish:'satin'})),...[-.144,.144].map(z=>bar(-.12,.03,z,.362,.06,.012,'#4f8fc4',{finish:'satin'})),bar(-.12,.03,0,.008,.05,.28,'#4f8fc4'),
 ...[['#c9473a',-.24,-.08,.07,.04],['#e0a63f',-.2,.02,.05,.08],['#6f9a4f',-.25,.09,.08,.03],['#f1efe8',-.06,-.09,.09,.03],['#59636a',-.03,.0,.04,.09],['#e2702f',-.08,.08,.05,.05]].map(([m,x,z,w,d])=>bar(x,.03,z,w,.036,d,m,{finish:'satin'})),gear(-.17,.055,-.04,.035,.014,'#e0a63f'),gear(.0,.055,.08,.03,.014,'#8d979b'),
 ...rover(.62).map(q=>({...q,position:[R(q.position[0]+.2),q.position[1],R(q.position[2]-.02)]}))];
/** 책상용 로봇 팔 */
const robotArm=()=>{const O='#e2702f';return [cyl(0,.025,0,.11,.05,DARK,{finish:'satin'}),cyl(0,.075,0,.075,.05,WHITE,{finish:'satin'}),cyl(0,.14,0,.05,.13,O,{rotate:SIDE,finish:'satin'}),tube([[0,.14,0],[0,.38,-.08]],.028,WHITE,{finish:'satin'}),cyl(0,.39,-.085,.042,.1,O,{rotate:SIDE,finish:'satin'}),tube([[0,.39,-.085],[0,.33,.16]],.022,WHITE,{finish:'satin'}),cyl(0,.325,.17,.03,.08,O,{rotate:SIDE,finish:'satin'}),tube([[0,.32,.17],[0,.23,.19]],.016,DARK),...[-1,1].map(s=>tube([[0,.23,.19],[s*.04,.2,.19],[s*.022,.14,.19]],.009,DARK,{bend:.015})),bar(0,.12,.19,.045,.045,.045,'#4f8fc4',{finish:'satin'})];};

// ── 운전 시뮬레이터 ──
/** 운전 시뮬레이터 — 뒤를 잘라 낸 노란 차 앞부분. 앞(+Z)의 화면을 보고 앉는다 */
const drivingCockpit=()=>{const Y='#e9bd3b',B='#2b3136',P={finish:'gloss'};const side=[[-.5,.2],[1.12,.2],[1.12,.62],[1.0,.74],[.72,.84],[-.42,.8],[-.5,.72]];return [
 bar(0,.09,.3,1.24,.06,1.7,B,{finish:'paint'}),...[-.5,.95].flatMap(z=>[-.5,.5].map(x=>cyl(x,.03,z,.05,.06,'#59636a'))),bar(0,.13,.0,1.16,.02,1.0,'#59636a',{finish:'rubber'}),
 // 옆판 · 보닛 · 범퍼 · 바퀴 덮개
 ...[-1,1].flatMap(s=>[ext('x',side,.07,Y,{at:s*.66,bevel:.02,...P}),bar(s*.698,.6,-.06,.006,.02,.66,'#b98f22',{finish:'satin'}),bar(s*.7,.68,.14,.014,.03,.14,B,{finish:'satin'}),bar(s*.698,.45,.32,.006,.5,.012,'#b98f22',{finish:'satin'}),cyl(s*.62,.3,1.02,.27,.12,'#1f2427',{rotate:SIDE,finish:'rubber'}),cyl(s*.688,.3,1.02,.16,.014,'#c3cacd',{rotate:SIDE,finish:'steel'}),box(s*.78,.98,.52,.16,.1,.07,Y,{...P,cornerRadius:.03})]),
 ext('x',[[.62,.78],[.72,.86],[1.05,.8],[1.3,.68],[1.38,.52],[1.34,.3],[1.28,.24],[.62,.24]],1.26,Y,{at:0,bevel:.03,...P}),...[-1,1].map(s=>box(s*.45,.6,1.335,.24,.12,.06,'#f3f6f7',{...P,cornerRadius:.03})),bar(0,.4,1.375,.7,.12,.02,B),
 // 앞 유리 틀
 ...[-1,1].map(s=>tube([[s*.62,.84,.66],[s*.56,1.42,.2],[s*.56,1.46,-.1]],.024,Y,{...P,bend:.08})),tube([[-.56,1.42,.2],[.56,1.42,.2]],.022,Y,P),box(0,1.13,.43,1.14,.012,.74,'#bcd4de',{finish:'glass',rotate:[.9,0,0]}),
 // 계기판과 운전대
 ext('x',[[.34,.62],[.42,.88],[.52,.93],[.66,.9],[.66,.6]],1.2,B,{at:0,bevel:.02,finish:'satin'}),box(0,.93,.45,.34,.09,.05,DARK,{finish:'satin',cornerRadius:.02,rotate:[-.3,0,0]}),...[-.08,.08].map(x=>cyl(x,.935,.42,.034,.004,'#9fd6ee',{rotate:[PI/2-.3,0,0],finish:'glow'})),box(.36,.86,.375,.24,.13,.012,'#5fb0d8',{finish:'glow',rotate:[-.34,0,0]}),
 tube(arc(0,0,.18,0,340,18).map(([x,y])=>[x,R(.965+y*.92),R(.33-y*.36)]),.016,DARK,{closed:true,bend:0,finish:'leather'}),bar(0,.965,.335,.33,.035,.02,DARK,{rotate:[-.37,0,0]}),cyl(0,.965,.335,.05,.03,DARK,{rotate:[PI/2-.37,0,0]}),tube([[0,.96,.34],[0,.88,.5]],.026,DARK),
 // 좌석 · 변속기
 box(0,.27,-.06,.46,.18,.44,DARK,{finish:'satin'}),surface(soft(0,.44,-.05,.5,.13,.5,'#4a555c',{radius:.05,crown:.012,finish:'leather'})),soft(0,.83,-.3,.48,.72,.13,'#4a555c',{radius:.055,finish:'leather',rotate:[-.16,0,0]}),...[-1,1].map(s=>soft(s*.22,.74,-.23,.08,.46,.12,'#39434a',{radius:.035,finish:'leather',rotate:[-.16,0,0]})),soft(0,1.3,-.38,.26,.18,.1,'#4a555c',{radius:.04,finish:'leather',rotate:[-.16,0,0]}),
 box(.38,.36,.1,.16,.34,.5,B,{finish:'satin',cornerRadius:.03}),tube([[.38,.52,.14],[.38,.7,.12]],.012,'silver'),ball(.38,.72,.12,.03,.034,.03,DARK,{finish:'leather'})];};

// ── 돌봄교실 ──
/** 바닥에 앉아 쓰는 낮은 상 — 색종이 · 크레용 · 가위 · 만들던 것. 네 변에 방석을 두고 앉는다 */
const craftTable=()=>[slab(0,.31,0,1.6,.028,.8,'#e6cfa3',{r:.09,finish:'wood'}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.68,sz*.3,.296,'#c9a26b',{r:.026,foot:.75,finish:'wood'}))),
 ...[['#7fb0d8',-.52,-.16,.2],['#f1c95f',-.42,-.1,-.3],['#e58f86',.5,-.17,.5],['#8fc28a',.02,.2,.15]].map(([m,x,z,t],i)=>box(x,R(.3265+i*.0012),z,.22,.002,.16,m,{finish:'matte',rotate:[0,t,0]})),box(-.1,.327,-.18,.3,.002,.21,'#fbf8ee',{finish:'matte',rotate:[0,.1,0]}),...[['#e0a63f',-.15,-.2,.035],['#c9573f',-.06,-.16,.028],['#5f9a5a',-.1,-.12,.022]].map(([m,x,z,r])=>cyl(x,.3295,z,r,.002,m,{sides:14,finish:'matte'})),
 // 크레용 상자와 흩어진 크레용
 bar(.22,.337,-.2,.2,.022,.1,'#f1ece0',{finish:'matte'}),...['#c9473a','#e0913f','#e0c65a','#6f9a4f','#4f8fc4','#8e7cb0'].map((m,i)=>cyl(R(.145+i*.03),.352,-.2,.009,.08,m,{rotate:FRONT,sides:8,finish:'satin'})),...[['#c9473a',.36,.1,.6],['#4f8fc4',.3,.17,-.5],['#6f9a4f',-.3,.18,1.2]].map(([m,x,z,t])=>bar(x,.333,z,.012,.012,.08,m,{rotate:[0,t,0],finish:'satin'})),
 // 만들던 종이 집과 찰흙
 bar(.56,.375,.1,.12,.1,.1,'#f1ece0',{finish:'matte'}),ext('z',[[.49,.425],[.63,.425],[.56,.49]],.11,'#c9573f',{at:.1,finish:'matte'}),ball(-.6,.345,.14,.035,.024,.035,'#8fc28a',{finish:'satin'}),ball(-.54,.342,.19,.024,.02,.024,'#e58f86',{finish:'satin'})];
/** 바닥 방석 — 밟고 앉는 얇은 깔개로 다룬다 */
const seatPad=(m,trim)=>[soft(0,.028,0,.5,.056,.5,m,{radius:.026,crown:.008,finish:'fabric'}),...(trim?[ball(0,.058,0,.014,.004,.014,trim,{segments:[10,6]})]:[])];
/** 가방 걸이 — 나무 판의 걸이마다 걸린 책가방과 실내화 주머니 */
const bagRack=()=>shift([slab(0,.78,.012,1.9,.18,.024,'#e6cfa3',{r:.01,finish:'wood'}),bar(0,.78,.012,1.9,.18,.024,'#e6cfa3',{finish:'wood'}),...['#4f8fc4','#e58f86','#6f9a4f','#e0a63f','#8e7cb0'].flatMap((m,i)=>{const x=R(-.74+i*.37);return [tube([[x,.8,.02],[x,.8,.07],[x,.83,.09]],.008,'silver',{bend:.02}),dot(R(x),.84,.028,.022,['#e0a63f','#4f8fc4','#e58f86','#6f9a4f','#c9573f'][i],{sides:14}),
 tube([[x,.8,.08],[R(x-.03),.74,.1],[x,.7,.11]],.008,DARK,{bend:.03}),soft(x,.5,.13,.28,.4,.17,m,{radius:.06,belly:.01,finish:'fabric'}),soft(x,.41,.222,.22,.17,.05,m,{radius:.024,finish:'fabric',tone:-.18}),bar(x,.6,.217,.2,.012,.006,'#f1ece0'),bar(R(x+.06),.44,.249,.04,.03,.004,'#f1ece0'),...[-1,1].map(s=>bar(R(x+s*.146),.46,.12,.016,.14,.05,DARK,{finish:'fabric'})),
 ...(i%2?[]:[tube([[R(x+.13),.8,.06],[R(x+.15),.36,.07]],.004,'#f1ece0',{radial:5}),soft(R(x+.15),.22,.08,.17,.26,.08,['#f1c95f','#8fc28a','#e58f86'][i/2],{radius:.03,finish:'fabric'})])];})],-.09);

// ── 보건실 ──
/** 보건실 침대 — 흰 철제 틀. used 면 이불이 누운 사람 다리 위로 봉긋하다 */
const infirmaryBed=used=>[...[-.96,.96].flatMap(z=>[tube([[-.46,.02,z],[-.46,z<0?.86:.68,z],[.46,z<0?.86:.68,z],[.46,.02,z]],.018,'#f3f5f4',{bend:.09,finish:'paint'}),tube([[-.46,z<0?.66:.54,z],[.46,z<0?.66:.54,z]],.012,'#f3f5f4',{finish:'paint'}),...[-.23,0,.23].map(x=>tube([[x,.36,z],[x,z<0?.85:.67,z]],.008,'#f3f5f4',{finish:'paint'})),...[-.46,.46].map(x=>cyl(x,.012,z,.024,.024,DARK,{sides:12}))]),bar(0,.33,0,.9,.05,1.9,'#dfe5e6',{finish:'paint'}),
 surface(soft(0,.43,0,.9,.15,1.88,'linen',{radius:.05,crown:.01})),soft(0,.545,-.73,.56,.11,.34,'linen',{radius:.05,crown:.02}),
 ...(used?[soft(0,.62,.42,.72,.26,.9,'#a9cbe0',{radius:.09,crown:.03,finish:'fabric'}),soft(0,.7,.72,.42,.16,.26,'#a9cbe0',{radius:.075,crown:.02,finish:'fabric'}),soft(0,.535,.42,.94,.06,.94,'#a9cbe0',{radius:.028,finish:'fabric'}),soft(0,.66,-.02,.7,.05,.14,'linen',{radius:.022})]:[soft(0,.525,.3,.94,.05,1.1,'#a9cbe0',{radius:.022,finish:'fabric'}),soft(0,.555,-.2,.94,.036,.16,'linen',{radius:.016}),...[.0,.3,.6].map(z=>bar(0,.5515,z,.92,.002,.05,'#dbe8ef',{finish:'fabric'}))])];
/** 신장 체중계 — 눈금 기둥과 내려오는 머리판, 발판과 표시 창 */
const heightScale=()=>[slab(0,.03,.04,.42,.06,.44,'#e8ecec',{r:.03,finish:'satin'}),slab(0,.063,.06,.36,.006,.34,'#59636a',{r:.02,finish:'rubber'}),...[-.075,.075].map(x=>ext('y',oval(.045,.11,x,.07,16),.002,'#8fc4d6',{at:.067,finish:'matte'})),bar(0,1.05,-.16,.1,2.0,.04,'#e8ecec',{finish:'satin'}),bar(0,1.05,-.138,.06,1.9,.004,'#ffffff',{finish:'matte'}),...Array.from({length:18},(_,i)=>bar(i%2?-.012:-.004,R(.2+i*.1),-.1355,i%2?.026:.044,.008,.002,i%5?'#59636a':'#c9473a')),
 box(0,1.48,-.02,.2,.03,.3,'#5f9fc4',{finish:'satin',cornerRadius:.012}),box(0,1.48,-.16,.14,.1,.07,'#5f9fc4',{finish:'satin',cornerRadius:.015}),box(0,2.0,-.13,.2,.13,.06,DARK,{finish:'satin',cornerRadius:.015}),bar(0,2.0,-.098,.15,.075,.004,'#9fe0b0',{finish:'glow'})];
/** 시력 검사표 — 뚫린 고리와 작은 그림 */
const eyeChart=()=>{const ring=(x,y,r,open)=>tube(arc(x,y,r,open+26,open+334,14).map(([a,b])=>[a,b,.042]),R(r*.2),DARK,{bend:0,radial:6,finish:'matte'});return [box(0,.52,.017,.56,1.04,.034,'#e8ecec',{finish:'satin',cornerRadius:.012}),bar(0,.52,.036,.5,.98,.004,'#fffdf4',{finish:'glow'}),ring(-.12,.86,.075,0),ring(.12,.86,.075,90),ring(-.15,.64,.05,180),ring(0,.64,.05,270),ring(.15,.64,.05,0),...[-.17,-.057,.057,.17].map((x,i)=>ring(x,.47,.034,[90,0,270,180][i])),...[-.18,-.09,0,.09,.18].map((x,i)=>ring(x,.34,.023,[0,180,90,270,0][i])),
 ...[['#c9473a',-.17],['#4f8fc4',-.057],['#6f9a4f',.057],['#e0a63f',.17]].map(([m,x])=>dot(x,.19,.043,.034,m,{sides:16})),bar(0,.08,.041,.4,.01,.003,'#c9473a')];};

// ── 급식 · 대량 조리 ──
/** 회전식 국솥 — 둥근 솥을 두 기둥에 걸고 손잡이 바퀴로 기울인다. 긴 주걱이 꽂혀 있다. 앞(+Z)에서 젓는다 */
const soupKettle=(soup,bits)=>[...[-1,1].flatMap(s=>[box(s*.62,.45,-.02,.2,.9,.46,'silver',{cornerRadius:.012}),bar(s*.62,.03,-.02,.24,.06,.52,'#59636a')]),bar(0,.06,-.22,1.1,.06,.06,'silver'),
 lathe(0,.36,0,[[0,0],[.2,.02],[.36,.12],[.45,.3],[.47,.52],[.49,.54],[.49,.57],[.445,.57],[.43,.32],[0,.3]],'silver'),cyl(0,.81,0,.437,.012,soup,{finish:'gloss'}),...bits.map(([m,x,z,r])=>ball(x,.822,z,r,R(r*.45),r,m,{finish:'satin',segments:[8,6]})),ext('y',[[-.09,.44],[.09,.44],[.05,.56],[-.05,.56]],.05,'silver',{at:.895}),
 cyl(-.75,.62,-.02,.15,.03,'#59636a',{rotate:SIDE}),tube(arc(0,.62,.15,0,345,16).map(([z,y])=>[-.79,y,R(z-.02)]),.012,'#c9473a',{closed:true,bend:0,finish:'satin'}),...[0,1,2].map(i=>{const a=i/3*PI*2;return tube([[-.79,.62,-.02],[-.79,R(.62+Math.sin(a)*.15),R(-.02+Math.cos(a)*.15)]],.008,'#c9473a');}),bar(.62,.72,.214,.14,.1,.006,DARK,{finish:'satin'}),...[['#7fd08a',-.035],['#c9473a',.035]].map(([m,d])=>cyl(R(.62+d),.72,.22,.014,.008,m,{rotate:FRONT,sides:10,finish:'glow'})),
 cyl(0,.24,0,.3,.16,'#59636a',{finish:'steel'}),tube([[.1,.72,-.06],[.0,1.16,.52]],.015,'#caa06a',{finish:'wood'}),box(.115,.75,-.09,.11,.16,.02,'#caa06a',{finish:'wood',rotate:[-.8,0,0]})];
/** 큰 배기 후드 — 벽에 걸어 솥 줄을 덮는다 */
const canopyHood=()=>[ext('x',[[-.5,0],[.5,0],[.5,.14],[.1,.46],[-.5,.46]],3.7,'silver',{at:0,bevel:.004}),bar(0,.012,0,3.56,.012,.86,'#59636a',{finish:'steel'}),...[-1.4,-.47,.47,1.4].map(x=>box(x,.3,.302,.8,.012,.4,'#8d979b',{finish:'grille',rotate:[.675,0,0]})),box(-.9,.5,-.25,.46,.08,.46,'silver'),box(.9,.5,-.25,.46,.08,.46,'silver'),...[-1.2,0,1.2].map(x=>bar(x,.004,.3,.5,.008,.08,'#fff7e2',{finish:'glow'}))];
/** 바트 운반대 — 음식이 담긴 판을 층층이 꽂은 바퀴 달린 틀 */
const panTrolley=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[bar(sx*.33,.86,sz*.26,.028,1.48,.028,'silver'),...castor(sx*.33,sz*.26,{r:.045})])),...[.12,1.59].map(y=>bar(0,y,0,.69,.02,.55,'silver')),...[['#c9843f',.34],['#6f9a4f',.55],['#e8dfcf',.76],['#b5563f',.97],['#e0b45f',1.18],['#7f9f5a',1.39]].flatMap(([m,y])=>[bar(0,y,0,.6,.055,.5,'silver'),bar(0,R(y+.029),.0,.55,.006,.45,m,{finish:'matte'}),...[-1,1].map(s=>bar(s*.315,R(y-.03),0,.02,.012,.5,'silver'))])];
/** 취반기 — 밥솥 칸 셋을 쌓은 철제 장. 맨 위 칸은 열려 밥이 보인다 */
const riceCabinet=()=>[box(0,.79,-.02,.86,1.46,.72,'silver',{cornerRadius:.01}),...[-.36,.36].flatMap(x=>[-.28,.24].map(z=>cyl(x,.03,z,.024,.06,DARK,{sides:12}))),...[.3,.74].flatMap(y=>[box(0,y,.35,.78,.38,.03,'#dfe5e6',{finish:'steel',cornerRadius:.008}),tube([[-.24,R(y+.11),.366],[-.24,R(y+.11),.405],[.24,R(y+.11),.405],[.24,R(y+.11),.366]],.01,'silver',{finish:'chrome',bend:.02}),bar(0,R(y-.06),.367,.34,.12,.004,'#39444a',{finish:'gloss'})]),bar(0,1.2,.342,.78,.4,.006,'#39444a',{finish:'matte'}),
 bar(0,1.1,.46,.62,.18,.5,'silver'),bar(0,1.195,.46,.57,.012,.45,'#fbf8ee',{finish:'matte'}),...[[-.18,.35],[-.02,.5],[.15,.38],[.08,.6],[-.12,.58]].map(([x,z])=>ball(x,1.2,z,.09,.02,.07,'#fbf8ee',{finish:'matte',segments:[10,6]})),tube([[-.2,1.15,.71],[-.2,1.15,.75],[.2,1.15,.75],[.2,1.15,.71]],.01,DARK,{bend:.02}),bar(0,1.47,.345,.5,.07,.006,DARK,{finish:'satin'}),...[-.16,0,.16].map(x=>cyl(x,1.47,.352,.014,.008,'#7fd08a',{rotate:FRONT,sides:10,finish:'glow'}))];

/** 급식 배식차 — 겹쳐 쌓은 스테인리스 식판과 국 · 밥 통 */
const lunchCart=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[bar(sx*.52,.5,sz*.26,.03,.78,.03,'silver'),...castor(sx*.52,sz*.26,{r:.05})])),slab(0,.88,0,1.12,.024,.6,'silver',{r:.02}),bar(0,.28,0,1.04,.02,.54,'silver'),tube([[-.56,.86,-.24],[-.66,.98,-.24],[-.66,.98,.24],[-.56,.86,.24]],.012,'silver',{finish:'chrome',bend:.05}),
 // 식판 두 더미 — 맨 위 한 장은 칸이 보인다
 ...[[-.31,.24],[.08,.16]].flatMap(([x,h])=>[...Array.from({length:Math.round(h/.04)},(_,i)=>slab(x,R(.905+i*.04),0,R(.36+(i%2)*.008),.03,.27,'#d5dbdd',{r:.03,finish:'steel'})),...[[-.09,.06,.13,.1],[.09,.06,.13,.1],[-.115,-.07,.09,.09],[0,-.07,.09,.09],[.115,-.07,.09,.09]].map(([dx,dz,w,d])=>slab(R(x+dx),R(.905+h-.0235),R(-dz),w,.002,d,'#9aa5aa',{r:.025,finish:'steel'}))]),
 cyl(.4,.97,-.1,.11,.16,'silver'),cyl(.4,1.056,-.1,.114,.012,'silver',{finish:'chrome'}),ball(.4,1.075,-.1,.016,.014,.016,DARK),...[0,1,2,3,4].map(i=>tube([[R(.36+i*.02),.9,.17],[R(.33+i*.035),1.06,.19]],.005,'silver',{radial:5})),cyl(.4,.935,.17,.05,.09,'#dfe5e6',{finish:'satin'}),
 ...[-.25,.25].flatMap(x=>[cyl(x,.4,0,.19,.22,'silver'),cyl(x,.516,0,.195,.012,'silver',{finish:'chrome'})])];

// ── 교회 부속 공간 ──
/** 예배당이 내다보이는 방음 창 — 줄지은 장의자와 강단, 십자가 */
const sanctuaryWindow=()=>{const G={finish:'matte'},lit={finish:'glow'};return [box(0,.75,.02,3.3,1.5,.04,'#4a4038',{finish:'satin'}),bar(0,.77,.043,3.14,1.34,.006,'#f3e3c2',lit),ext('z',[[-1.57,.1],[1.57,.1],[1.0,.7],[-1.0,.7]],.002,'#dcbf94',{at:.047,...lit}),ext('z',[[-.2,.1],[.2,.1],[.11,.7],[-.11,.7]],.002,'#b5493f',{at:.0485,...G}),
 // 강단 · 강대상 · 밝은 앞벽의 십자가 · 옆 창
 bar(0,.735,.0482,1.7,.09,.002,'#a87b4d',G),bar(-.34,.85,.05,.2,.17,.004,'#7d5636',G),bar(.3,.83,.05,.34,.1,.004,'#fdfcf6',G),bar(0,1.15,.0482,.7,.56,.002,'#fffaf0',lit),bar(0,1.14,.051,.07,.5,.006,'#6b4426',G),bar(0,1.25,.051,.32,.07,.006,'#6b4426',G),...[-1.32,-.98,.98,1.32].map((x,i)=>ext('z',[[x-.12,.84],[x+.12,.84],[x+.12,1.22],...arc(x,1.22,.12,0,180,8).slice(1)].map(q=>q.map(R)),.002,['#6fa8cc','#e0b35a','#6fa8cc','#e0b35a'][i],{at:.0482,...lit})),
 // 장의자 줄과 앉은 사람들의 뒷모습 — 뒤로 갈수록 작다
 ...[[.62,.62,.05,.53],[.525,.74,.062,.6],[.41,.9,.078,.69],[.27,1.06,.098,.8]].flatMap(([y,w,h,x],k)=>[-1,1].flatMap(s=>[...[-.34,-.12,.12,.34].filter((_,i)=>(i+k+(s>0?1:0))%3).map((d,i)=>cyl(R(s*x+d*w),R(y+h*.5+.026+k*.006),R(.0495+k*.0016),R(.024+k*.0065),.0014,['#3a302b','#6b4a33','#2c2623','#8a7a6a'][(i+k)%4],{rotate:FRONT,sides:14,...G})),bar(s*x,y,R(.0505+k*.0016),w,h,.002,k%2?'#7a4f2e':'#8a5b36',G)])),
 ...[[0,.045,3.3,.09],[0,1.455,3.3,.09]].map(([x,y,w,h])=>bar(x,y,.066,w,h,.05,'#6b5442',{finish:'wood'})),...[-1.61,-.54,.54,1.61].map(x=>bar(x,.75,.066,Math.abs(x)>1?.08:.045,1.42,.05,'#6b5442',{finish:'wood'})),...[-1.35,-.3,.8].map(x=>ext('z',[[x,.12],[x+.1,.12],[x+.45,1.4],[x+.35,1.4]].map(q=>q.map(R)),.001,'#ffffff',{at:.0935,finish:'glass'}))];};
/** 벽 십자가 — 나무 */
const wallCross=()=>[box(0,.55,.03,.11,1.1,.06,'#8a5f3a',{finish:'wood',cornerRadius:.008}),box(0,.76,.03,.66,.11,.058,'#8a5f3a',{finish:'wood',cornerRadius:.008})];
/** 드럼 세트 — 앉는 쪽이 +Z, 큰북의 앞면이 −Z */
const drum=(x,y,z,r,h,m,{tilt=0,head='#f4f1e8'}={})=>[cyl(x,y,z,r,h,m,{finish:'gloss',...(tilt?{rotate:[tilt,0,0]}:{})}),...[-1,1].map(s=>cyl(x,R(y+s*(h/2)*Math.cos(tilt)),R(z+s*(h/2)*Math.sin(tilt)),R(r+.008),.016,'silver',{finish:'chrome',...(tilt?{rotate:[tilt,0,0]}:{})})),cyl(x,R(y+(h/2+.009)*Math.cos(tilt)),R(z+(h/2+.009)*Math.sin(tilt)),R(r-.008),.004,head,{finish:'satin',...(tilt?{rotate:[tilt,0,0]}:{})})];
const cymbal=(x,y,z,r,t=.2)=>[lathe(x,y,z,[[0,.024],[.03,.02],[.05,.008],[r,0],[r,-.004],[.05,.002],[0,.014]].map(p=>p.map(R)),'#d8ad4a',{finish:'steel',rotate:[t,0,0]}),tube([[x,.02,z],[x,R(y+.03),z]],.01,'silver'),...[0,1,2].map(i=>{const a=i/3*PI*2+.4;return tube([[x,.3,z],[R(x+Math.sin(a)*.22),.012,R(z+Math.cos(a)*.22)]],.009,'silver');})];
const drumKit=()=>{const M='#b23b34';return [cyl(0,.32,-.32,.3,.42,M,{rotate:FRONT,finish:'gloss'}),...[-.535,-.105].map(z=>cyl(0,.32,z,.312,.022,'silver',{rotate:FRONT,finish:'chrome'})),cyl(0,.32,-.548,.294,.004,'#f4f1e8',{rotate:FRONT,finish:'satin'}),cyl(0,.32,-.551,.12,.002,M,{rotate:FRONT}),...[-1,1].map(s=>tube([[s*.22,.2,-.42],[s*.36,.012,-.5]],.01,'silver')),
 ...drum(-.2,.74,-.24,.155,.2,M,{tilt:.35}),...drum(.2,.74,-.24,.17,.22,M,{tilt:.35}),tube([[0,.6,-.28],[0,.78,-.28]],.016,'silver'),tube([[-.2,.7,-.28],[.2,.7,-.28]],.012,'silver'),...drum(.55,.38,.12,.2,.38,M),...[0,1,2].map(i=>{const a=i/3*PI*2;return tube([[R(.55+Math.sin(a)*.215),.45,R(.12+Math.cos(a)*.215)],[R(.55+Math.sin(a)*.225),.01,R(.12+Math.cos(a)*.225)]],.008,'silver');}),
 ...drum(-.34,.6,.14,.175,.13,'#d9dee0'),...[0,1,2].map(i=>{const a=i/3*PI*2+.5;return tube([[-.34,.3,.14],[R(-.34+Math.sin(a)*.2),.012,R(.14+Math.cos(a)*.2)]],.008,'silver');}),tube([[-.34,.28,.14],[-.34,.54,.14]],.011,'silver'),
 ...cymbal(-.66,.86,.08,.17,.02),...cymbal(-.66,.9,.08,.17,.02).slice(0,1),...cymbal(-.6,1.22,-.42,.22,.24),...cymbal(.66,1.16,-.34,.25,.24)];};
const drumThrone=()=>[surface(lathe(0,.42,0,[[0,0],[.15,0],[.18,.02],[.185,.05],[.165,.08],[.1,.095],[0,.1]],DARK,{finish:'leather'})),tube([[0,.1,0],[0,.43,0]],.016,'silver'),...[0,1,2].map(i=>{const a=i/3*PI*2;return tube([[0,.24,0],[R(Math.sin(a)*.2),.012,R(Math.cos(a)*.2)]],.011,'silver');})];
/** 무대용 건반 — X 자 받침 */
const stageKeys=()=>[...[-.3,.3].flatMap(x=>[tube([[x,.02,-.2],[x,.7,.16]],.014,DARK),tube([[x,.02,.2],[x,.7,-.16]],.014,DARK)]),...[-.2,.2].map(z=>tube([[-.36,.015,z],[.36,.015,z]],.015,DARK)),surface(box(0,.735,0,1.34,.075,.34,'#2b3136',{finish:'satin',cornerRadius:.014})),bar(0,.776,.075,1.22,.012,.15,'#f7f4ec',{finish:'gloss'}),...Array.from({length:34},(_,i)=>i).filter(i=>![2,6].includes(i%7)).map(i=>bar(R(-.575+i*.0345),.786,.045,.016,.012,.088,'#1b1918')),bar(.0,.774,-.09,.22,.006,.09,'#9fd6ee',{finish:'glow'}),...[-.5,-.44,-.38,-.32,.3,.36,.42,.48].map(x=>cyl(x,.78,-.09,.013,.016,'#c3cacd',{sides:10})),
 tube([[-.2,.77,-.14],[-.2,1.0,-.2],[.2,1.0,-.2],[.2,.77,-.14]],.008,DARK),...[-.11,.11].map(x=>box(x,.93,-.17,.21,.27,.004,'#f6f2e6',{finish:'matte',rotate:[-.2,0,0]}))];
/** 마이크 스탠드 */
const micStand=()=>[cyl(0,.012,0,.15,.024,DARK),tube([[0,.02,0],[0,1.42,0]],.011,'silver'),tube([[0,1.4,-.12],[0,1.47,.14]],.009,DARK),cyl(0,1.485,.185,.016,.12,DARK,{rotate:[PI/2-.26,0,0],top:1.3}),ball(0,1.5,.25,.03,.03,.032,'#8d979b',{finish:'steel'})];
/** 기타 앰프와 받침에 세운 전기기타 */
const guitarAmp=()=>[box(-.24,.28,0,.6,.54,.3,DARK,{finish:'fabric',cornerRadius:.02}),bar(-.24,.23,.1515,.54,.4,.004,'#59636a',{finish:'grille'}),bar(-.24,.49,.152,.54,.07,.004,'#c9b48e'),...[-.42,-.34,-.26,-.18,-.1].map(x=>cyl(x,.49,.16,.013,.014,DARK,{rotate:FRONT,sides:10})),...[-.48,0].flatMap(x=>[-.1,.1].map(z=>cyl(x,.006,z,.02,.012,DARK,{sides:10}))),
 ext('z',[[.28,.2],[.42,.16],[.56,.2],[.58,.31],[.52,.38],[.55,.47],[.47,.45],[.43,.42],[.39,.45],[.31,.48],[.33,.39],[.27,.32]],.045,'#c9573f',{at:.03,bevel:.012,finish:'gloss'}),bar(.43,.3,.056,.12,.17,.006,'#f1ece0',{finish:'satin'}),bar(.43,.7,.045,.045,.56,.022,'#c99a5e',{finish:'wood'}),bar(.43,1.02,.04,.07,.13,.018,'#c99a5e',{finish:'wood'}),...[-1,1].map(s=>tube([[.43,.1,-.1],[R(.43+s*.14),.012,.12]],.01,DARK)),tube([[.43,.012,-.16],[.43,.62,-.02]],.01,DARK)];
/** 북카페 책 진열대 — 표지가 보이게 세운 책과 화분 */
const BOOKS=['#c9573f','#3f6f9c','#e0a63f','#5f8a6a','#8e7cb0','#d9c39a','#7a4a3a','#4f9aa8'];
const bookDisplay=()=>[box(0,.38,-.02,1.9,.76,.4,'wood',{cornerRadius:.01}),bar(0,.03,-.01,1.82,.06,.36,'#3d4447'),...fronts(0,.4,.183,1.84,.66,{cols:4,material:'wood',tone:.12}),bar(0,1.42,-.2,1.9,1.32,.03,'wood',{tone:-.12}),...[-.94,.94].map(x=>bar(x,1.42,-.1,.03,1.32,.22,'wood')),...[.77,1.2,1.63,2.07].map(y=>bar(0,y,-.1,1.86,.026,.23,'wood')),...[1.24,1.67].map(y=>bar(0,y,.0,1.84,.03,.012,'wood',{tone:-.2})),
 ...[.785,1.215,1.645].flatMap((y,k)=>[-.78,-.52,-.26,0,.26,.52,.78].filter((_,i)=>!(k===0&&i>4||k===2&&i===3)).flatMap((x,i)=>{const h=.27+((i+k)%3)*.02,m=BOOKS[(i*3+k*5)%8];return [bar(x,R(y+h/2),-.07,.185,h,.024,m,{finish:'satin',rotate:[-.16,0,0]}),bar(x,R(y+h*.62),R(-.0555-h*.02),.12,.03,.004,'#f4efe2',{finish:'matte',rotate:[-.16,0,0]})];})),
 cyl(.62,.84,-.03,.06,.11,'#e9e4d6',{top:1.2,finish:'ceramic'}),...[[0,.12],[72,.13],[144,.11],[216,.13],[288,.12]].map(([d,l])=>{const a=d*PI/180;return tube([[.62,.89,-.03],[R(.62+Math.sin(a)*.07),R(.89+l),R(-.03+Math.cos(a)*.07)],[R(.62+Math.sin(a)*.13),R(.88+l*.8),R(-.03+Math.cos(a)*.1)]],.013,'#6f9a5f',{bend:.04,radial:5,finish:'leaf'});})];

// ── 어린이집 · 유치원 ──
/** 유아 신발장 — 칸마다 색 표식과 작은 신발 한 켤레 */
const shoeLocker=()=>{const W=2.2,H=1.02,cols=7,rows=3,cw=W/cols,ch=(H-.1)/rows;return [bar(0,.04,0,R(W-.06),.08,.28,'#59636a'),bar(0,R(H/2+.04),-.16,W,R(H-.08),.016,'#efe3c8',{finish:'wood'}),...Array.from({length:cols+1},(_,i)=>bar(R(-W/2+i*cw+(i?i===cols?-.009:0:.009)),R(H/2+.04),0,.018,R(H-.08),.34,'#e6cfa3',{finish:'wood'})),...Array.from({length:rows+1},(_,i)=>bar(0,R(.09+i*ch),0,W,.018,.34,'#e6cfa3',{finish:'wood'})),
 ...Array.from({length:cols*rows},(_,i)=>i).filter(i=>![4,9,17].includes(i)).flatMap(i=>{const c=i%cols,r=Math.floor(i/cols),x=R(-W/2+(c+.5)*cw),y=R(.099+r*ch),m=['#e58f86','#4f8fc4','#f1c95f','#8fc28a','#c987a8','#f1ece0','#e0913f'][(i*3+r)%7];return [-1,1].map(s=>({...soft(R(x+s*.045),R(y+.03),.03,.066,.06,.17,m,{radius:.028,finish:'fabric',round:2})}));}),
 ...Array.from({length:cols},(_,c)=>[0,1,2].map(r=>dot(R(-W/2+(c+.5)*cw+.1),R(.09+(r+1)*ch-.045),.172,.026,['#e58f86','#4f8fc4','#f1c95f','#8fc28a','#c987a8','#e0913f','#8e7cb0'][(c+r*2)%7],{sides:c%2?14:5}))).flat()];};
/** 유아 벤치 — 신발을 신고 벗을 때 앉는다 */
const kidsBench=()=>[surface(slab(0,.262,0,1.3,.036,.32,'#f1c95f',{r:.05,finish:'satin'})),...[-.5,.5].map(x=>ext('x',[[-.13,0],[.13,0],[.1,.246],[-.1,.246]],.05,'#e6cfa3',{at:x,finish:'wood',bevel:.008})),bar(0,.15,0,.95,.05,.03,'#e6cfa3',{finish:'wood'})];
/** 등하원 현관문 — 색 문틀의 유리 두 짝, 구름 · 꽃 · 해 그림 */
const kinderDoor=()=>{const F='#f0b95f';return [bar(0,1.08,-.02,2.0,2.1,.03,'#cfe6f0',{finish:'glow'}),bar(0,.2,-.004,1.9,.36,.006,'#a9cf94',{finish:'glow'}),...[-1.03,1.03].map(x=>box(x,1.08,.0,.12,2.16,.12,F,{finish:'satin',cornerRadius:.02})),box(0,2.2,0,2.3,.16,.13,F,{finish:'satin',cornerRadius:.03}),...[-.5,.5].flatMap(x=>[extH('z',rect(.94,2.06,x,1.06),[rect(.76,1.62,x,1.16)],.05,'#f6f2e6',{at:.02,finish:'satin'}),bar(x,1.16,.02,.76,1.62,.008,'glass')]),...[-.09,.09].map(x=>tube([[x,.9,.045],[x,.9,.085],[x,1.3,.085],[x,1.3,.045]],.012,'#4f8fc4',{bend:.02,finish:'satin'})),
 // 유리에 붙인 그림
 ...[[-.62,1.62,.09],[-.5,1.66,.12],[-.36,1.62,.085]].map(([x,y,r])=>dot(x,y,.05,r,'#ffffff')),dot(.55,1.66,.05,.12,'#f6c95a'),...Array.from({length:8},(_,i)=>{const a=i/8*PI*2;return bar(R(.55+Math.cos(a)*.17),R(1.66+Math.sin(a)*.17),.05,.06,.02,.004,'#f6c95a',{rotate:[0,0,a]});}),
 ...[[-.72,.72,'#e58f86'],[-.46,.62,'#8e7cb0'],[.34,.66,'#e58f86'],[.68,.6,'#f1c95f']].flatMap(([x,y,m])=>[bar(x,R(y-.12),.05,.014,.22,.004,'#6f9a4f'),...[0,1,2,3,4].map(i=>{const a=i/5*PI*2+.3;return dot(R(x+Math.cos(a)*.045),R(y+Math.sin(a)*.045),.052,.032,m,{sides:12});}),dot(x,y,.056,.024,'#fff3c4',{sides:12})]),
 ...[-.8,-.4,0,.4,.8].map((x,i)=>dot(x,2.2,.067,.045,['#e58f86','#4f8fc4','#ffffff','#8fc28a','#c987a8'][i]))];};
/** 바닥에 붙인 색 발자국 — 현관에서 교실로 이어진다 */
const footSteps=()=>['#e58f86','#f1c95f','#8fc28a','#7fb0d8','#c987a8','#f0a45f','#8fc28a','#e58f86'].flatMap((m,i)=>{const x=R(-1.26+i*.36),z=i%2?.12:-.12;return [[.05,.085,.052],[-.085,.045,.04]].map(([d,a,b])=>ext('y',oval(a,b,R(x+d),z,18),.003,m,{at:.0015,finish:'matte',bevel:0}));});
/** 아이 그림 줄 — 집게로 매단 그림들 */
const kidsArt=()=>shift([tube([[-1.45,.46,.02],[-.5,.4,.02],[.5,.4,.02],[1.45,.46,.02]],.005,'#b9905c',{bend:.3}),...[
 [-1.18,[['b',0,-.09,.3,.07,'#8fc28a'],['d',.08,.07,.035,'#f1c95f'],['b',-.06,-.02,.1,.1,'#e58f86'],['p',[[-.13,.03],[.01,.03],[-.06,.1]],'#c9573f']]],
 [-.71,[['b',0,-.06,.012,.13,'#6f9a4f'],...[0,1,2,3,4].map(i=>['d',R(Math.cos(i*1.257)*.045),R(.05+Math.sin(i*1.257)*.045),.03,'#c987a8']),['d',0,.05,.026,'#f1c95f']]],
 [-.24,[['b',0,-.02,.32,.19,'#bfe0ee'],['p',[[-.1,0],[.04,.06],[.04,-.07]],'#e0913f'],['p',[[.03,0],[.1,.05],[.1,-.05]],'#e0913f'],['d',-.05,.012,.01,DARK]]],
 [.24,[...['#c9473a','#e0a63f','#8fc28a','#4f8fc4'].map((m,i)=>['d',0,-.1,R(.17-i*.03),m]),['d',0,-.1,.05,'#f7f3e8'],['b',0,-.12,.32,.05,'#f7f3e8']]],
 [.71,[['d',-.07,.05,.035,'#e6bfa2'],['b',-.07,-.04,.05,.1,'#4f8fc4'],['d',.06,.03,.03,'#e6bfa2'],['b',.06,-.045,.045,.08,'#e58f86'],['b',0,-.105,.3,.025,'#8fc28a']]],
 [1.18,[['d',0,-.01,.075,'#d9b08a'],...[-1,1].map(s=>['d',s*.055,.075,.03,'#d9b08a']),...[-1,1].map(s=>['d',s*.026,.005,.009,DARK]),['d',0,-.025,.013,'#7a4a3a']]]].flatMap(([x,d],i)=>{const y=R(.225-Math.abs(Math.abs(i-2.5)-2)*.004);return [...paper(x,y,.38,.28,d,{z:.022}),bar(x,R(y+.155),.032,.02,.05,.014,['#c9573f','#4f8fc4','#f1c95f'][i%3])];})],.054);
/** 역할놀이 주방 — 아이 키에 맞춘 개수대 · 화구 · 오븐 */
const playKitchen=()=>{const M='#a9d3c8';return [box(0,.26,0,1.2,.52,.36,'#f3efe4',{finish:'satin',cornerRadius:.012}),slab(0,.535,.005,1.24,.03,.39,'#e6cfa3',{r:.02,finish:'wood'}),bar(0,.79,-.17,1.2,.5,.02,'#f3efe4',{finish:'satin'}),...[-.59,.59].map(x=>bar(x,.79,-.12,.02,.5,.12,'#e6cfa3',{finish:'wood'})),bar(0,1.05,-.1,1.24,.024,.18,'#e6cfa3',{finish:'wood'}),
 // 줄무늬 차양
 ...Array.from({length:8},(_,i)=>box(R(-.542+i*.155),1.13,.0,.155,.012,.26,i%2?'#fbf8ee':'#e58f86',{finish:'fabric',rotate:[.5,0,0]})),
 bar(-.37,.28,.183,.36,.4,.01,M,{finish:'satin'}),dot(-.37,.31,.19,.1,DARK,{finish:'gloss'}),bar(-.37,.45,.194,.26,.018,.02,'silver'),bar(.0,.28,.183,.34,.4,.01,'#f1c95f',{finish:'satin'}),bar(.37,.28,.183,.34,.4,.01,M,{finish:'satin'}),...[.13,.24].map(x=>cyl(x,.3,.2,.014,.02,'#c9573f',{rotate:FRONT,sides:10})),
 ...[-.47,-.27].map(x=>cyl(x,.555,.02,.075,.01,DARK,{sides:20,finish:'satin'})),cyl(-.47,.6,.02,.07,.08,'#c9573f',{finish:'gloss'}),cyl(-.47,.645,.02,.072,.01,'#e8a79a',{finish:'gloss'}),ball(-.47,.66,.02,.014,.012,.014,DARK,{segments:[8,6]}),lathe(.3,.535,.02,[[0,.004],[.1,.004],[.13,.03],[.14,.03],[.14,.018]],'silver'),tube([[.3,.55,-.12],[.3,.72,-.12],[.3,.73,-.04],[.3,.69,-.03]],.012,'silver',{bend:.04,finish:'chrome'}),
 ...[[-.3,'#4f8fc4'],[-.15,'#f1c95f'],[0,'#8fc28a']].map(([x,m])=>cyl(x,.72,-.15,.07,.014,m,{rotate:FRONT,sides:20,finish:'satin'})),ball(.02,.58,.06,.03,.028,.03,'#c9473a',{finish:'gloss',segments:[10,8]}),ball(.08,.575,.02,.026,.024,.026,'#e0913f',{finish:'satin',segments:[10,8]}),tube([[.03,.56,-.04],[.12,.57,-.06]],.012,'#f1c95f',{radial:6})];};
/** 색 조각 원형 깔개 — 둘러앉아 이야기를 듣는 자리 */
const storyRug=()=>[cyl(0,.003,0,1.24,.006,'#f3ecd8',{finish:'rug'}),...['#e8a79a','#f1d48a','#a9d3a0','#a3cbe0','#d3b3d9','#f0be8a','#b9d9c9','#e8c1cc'].map((m,i)=>ext('y',[[R(Math.cos((i+.5)*PI/4)*.42),R(Math.sin((i+.5)*PI/4)*.42)],...arc(0,0,1.17,i*45+2,i*45+43,6)],.0014,m,{at:.0068,finish:'rug',bevel:0})),cyl(0,.0068,0,.36,.0014,'#fbf8ee',{finish:'rug'}),...[0,1,2,3,4].map(i=>cyl(R(Math.cos(i*1.257)*.15),.0077,R(Math.sin(i*1.257)*.15),.085,.0006,'#f1c95f',{sides:18,finish:'rug'})),cyl(0,.0082,0,.08,.0004,'#e58f86',{sides:18,finish:'rug'})];
/** 낮잠 이불 — 얇은 요 · 베개 · 봉긋한 이불. sleeper 면 자는 아이의 머리가 함께 있다. 머리가 −Z */
const napMat=(m,spot,sleeper,hair='#3a302b')=>[surface(soft(0,.05,0,.74,.1,1.4,'#fbf6ea',{radius:.045,crown:.008,finish:'fabric'})),soft(0,.125,-.5,.42,.07,.26,'#ffffff',{radius:.033,crown:.012,finish:'linen'}),soft(0,.185,.22,.5,.21,.84,m,{radius:.085,crown:.025,finish:'fabric'}),soft(0,.235,.46,.34,.17,.24,m,{radius:.075,crown:.012,finish:'fabric'}),soft(0,.115,.24,.8,.05,.9,m,{radius:.024,finish:'fabric'}),soft(0,.24,-.19,.5,.036,.1,'#ffffff',{radius:.016,finish:'fabric'}),
 ...[[-.13,.05],[.1,.2],[-.06,.36],[.14,-.02],[.04,.5]].map(([x,z])=>ball(x,R(.272-Math.abs(z-.22)*.02),z,.034,.012,.034,spot,{finish:'fabric',segments:[10,6]})),...(sleeper?[ball(.01,.215,-.46,.076,.066,.088,'#e6bfa2',{finish:'satin',segments:[12,9]}),ball(.01,.232,-.492,.08,.062,.075,hair,{finish:'fabric',segments:[12,9]}),...[-1,1].map(s=>bar(R(.01+s*.027),.262,-.412,.02,.004,.006,'#6b4a3a',{rotate:[.9,0,0]})),tube([[-.18,.235,-.17],[-.23,.225,-.36]],.026,'#f1c95f',{finish:'fabric'}),ball(-.235,.225,-.385,.026,.022,.028,'#e6bfa2',{segments:[8,6]})]:[])];
/** 별 달 창 — 커튼을 친 낮잠방의 창 */
const sleepyWindow=()=>[box(0,.72,.0,1.9,1.4,.04,'#e6cfa3',{finish:'wood',cornerRadius:.012}),bar(0,.72,.022,1.74,1.24,.006,'#5f6fa0',{finish:'glow'}),cyl(.28,.9,.027,.17,.004,'#f9ecb8',{rotate:FRONT,finish:'glow'}),cyl(.35,.95,.03,.15,.004,'#5f6fa0',{rotate:FRONT,finish:'glow'}),...[[-.3,1.12,.035],[-.05,.62,.028],[-.42,.7,.024],[.1,1.18,.024],[.5,.5,.028]].map(([x,y,r])=>cyl(x,y,.028,r,.004,'#f9ecb8',{rotate:FRONT,sides:5,finish:'glow'})),bar(0,.72,.03,.04,1.24,.016,'#e6cfa3',{finish:'wood'}),
 tube([[-1.12,1.45,.09],[1.12,1.45,.09]],.016,'#b9905c',{finish:'wood'}),...[-1,1].map(s=>{const x0=s<0?-1.08:.52,n=22,near=[],far=[];for(let i=0;i<=n;i++){const x=x0+.56*i/n,z=.085+Math.sin(i*1.15)*.022;near.push([R(x),R(z+.006)]);far.push([R(x),R(z-.006)]);}return ext('y',[...near,...far.reverse()],1.43,'#a9b8d9',{at:.715,finish:'fabric',crease:60});})];
/** 유아 식판 — 밥 · 국 · 반찬 셋이 담긴 나눔 접시와 숟가락 */
const kidsTray=(m='#a9d3e0')=>[slab(0,.011,0,.3,.022,.21,m,{r:.03,finish:'satin'}),ball(-.075,.022,.045,.055,.026,.042,'#fbf8ee',{finish:'matte',segments:[12,8]}),cyl(.07,.026,.045,.046,.012,'#f3efe4',{finish:'satin'}),cyl(.07,.033,.045,.04,.004,'#d9953f',{finish:'gloss'}),...[[-.095,'#c9573f'],[0,'#7fa85a'],[.095,'#f0c04f']].map(([x,k])=>ball(x,.024,-.058,.032,.014,.026,k,{finish:'satin',segments:[10,6]})),tube([[.16,.012,-.07],[.16,.014,.07]],.006,'#f1c95f',{radial:6}),ball(.16,.014,.085,.015,.005,.02,'#f1c95f',{segments:[8,6]})];
/** 유아 식탁 의자 — 높은 다리와 앞 식판 */
const highChair=()=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.15,sz*.13,.52,'#d3ad78',{r:.019,foot:.8,lean:[sx*.07,sz*.09],finish:'wood'}))),surface(soft(0,.53,0,.36,.05,.34,'#f1c95f',{radius:.022,finish:'leather'})),soft(0,.76,-.17,.34,.42,.045,'#f1c95f',{radius:.022,finish:'leather',rotate:[-.1,0,0]}),...[-1,1].map(s=>tube([[s*.19,.54,-.15],[s*.19,.7,-.15],[s*.19,.7,.22]],.014,'#d3ad78',{bend:.05,finish:'wood'})),slab(0,.715,.3,.46,.022,.26,'#fbf8ee',{r:.06,finish:'satin'}),tube([[-.17,.24,.22],[.17,.24,.22]],.014,'#d3ad78',{finish:'wood'}),
 cyl(-.08,.732,.3,.07,.014,'#a9d3c8',{finish:'satin'}),ball(-.08,.742,.3,.045,.014,.045,'#f0c04f',{segments:[10,6]}),cyl(.12,.765,.32,.028,.075,'#e58f86',{finish:'satin'})];

// ── 놀이터 ──
/** 조합 놀이대 — 지붕 달린 망루와 미끄럼틀, 옆의 낮은 단은 계단과 암벽판. 미끄럼틀 가운데에 아이가 앉는다(surface) */
const playTower=()=>{const G='#5f9a78',Yl='#e6b84a',Rd='#cf6a4f',Bl='#5f9fc4',S={finish:'satin'},post=(x,z,h)=>cyl(x,R(h/2),z,.05,h,G,{sides:16,...S}),top=[[-.3,1.1],[-.22,1.1],[-.12,1.05],[.98,.3],[1.08,.25],[1.2,.23],[1.36,.23]],band=(u,d)=>[...top.map(([z,y])=>[z,R(y+u)]),...[...top].reverse().map(([z,y])=>[z,R(y-d)])];return [
 // 높은 망루
 ...[-1.1,-.1].flatMap(x=>[-1.3,-.3].map(z=>post(x,z,2.1))),bar(-.6,1.07,-.8,1.0,.06,1.0,'#b98a55',{finish:'wood'}),cyl(-.6,2.37,-.8,.72,.58,Rd,{sides:4,top:.02,...S}),bar(-.6,2.09,-.8,1.2,.05,1.2,'#a9503a',S),cyl(-.6,2.7,-.8,.012,.2,'silver',{sides:8}),ext('z',[[-.59,2.68],[-.59,2.8],[-.4,2.74]],.012,Yl,{at:-.8}),
 extH('x',rect(.9,.62,-.8,1.42),[oval(.16,.16,-.8,1.44,18)],.04,Yl,{at:-1.1,...S}),extH('z',rect(.9,.62,-.6,1.42),[oval(.13,.13,-.82,1.44,16),oval(.13,.13,-.38,1.44,16)],.04,Bl,{at:-1.3,...S}),...[-1.02,-.18].map(x=>bar(x,1.42,-.3,.1,.62,.04,Yl,S)),bar(-.6,.45,-1.3,.9,.7,.04,Yl,S),...[-.8,-.4].map((x,i)=>cyl(x,.48,-1.27,.14,.02,i?Rd:Bl,{rotate:FRONT,...S})),
 // 미끄럼틀 — 아이가 앉는 곳
 ext('x',band(0,.05),.5,Rd,{at:-.6,finish:'gloss',crease:50}),...[-.87,-.33].map(x=>ext('x',band(.16,.07),.045,Yl,{at:x,...S,crease:50})),...[-.87,-.33].map(x=>bar(x,.1,1.24,.06,.2,.1,Yl,S)),surface(bar(-.6,.62,.42,.3,.02,.2,Rd,{finish:'gloss'})),
 // 낮은 단 — 계단 · 난간 · 암벽판
 ...[.9].flatMap(x=>[-1.3,-.3].map(z=>post(x,z,1.45))),bar(.4,.67,-.8,1.0,.06,1.0,'#b98a55',{finish:'wood'}),...[.24,.46].map((y,i)=>bar(.4,y,R(.12-i*.2),.8,.05,.22,'#b98a55',{finish:'wood'})),...[.02,.78].map(x=>ext('x',[[-.3,.7],[-.3,.56],[.2,.02],[.32,.02]],.05,Bl,{at:x,...S})),...[.02,.78].map(x=>tube([[x,.72,-.3],[x,1.15,-.3],[x,.72,.24],[x,.03,.28]],.02,Yl,{bend:.12,...S})),
 extH('z',rect(.9,.5,.4,1.02),[roundRect(.5,.2,.09,.4,1.04)],.04,Yl,{at:-1.3,...S}),ext('x',[[-1.26,.03],[-.34,.03],[-.34,1.3],[-1.26,1.3]],.045,Bl,{at:.95,...S}),...[[-1.1,.3,Yl],[-.7,.24,Rd],[-.5,.52,Yl],[-.95,.62,'#f1ece0'],[-.62,.85,Rd],[-1.1,.98,Yl],[-.8,1.14,'#f1ece0']].map(([z,y,m])=>ball(.985,y,z,.03,.05,.06,m,{...S,segments:[8,6]}))];};
/** 그네 — A 자 기둥에 걸린 안장 둘. 왼쪽 안장에 앉는다 */
const swingSet=()=>{const G='#5f9a78',P={finish:'satin'},seat=(x,z)=>[...[-1,1].map(s=>tube([[R(x+s*.2),2.02,0],[R(x+s*.2),.46,z]],.008,'#8b979c',{radial:6}))];return [...[-1.25,1.25].flatMap(x=>[-.7,.7].map(z=>tube([[x,.012,z],[R(x*.94),2.06,0]],.038,G,P))),...[-1.25,1.25].map(x=>tube([[R(x*.98),.75,-.45],[R(x*.98),.75,.45]],.024,G,P)),tube([[-1.24,2.06,0],[1.24,2.06,0]],.042,'#e6b84a',P),...[-.52,.52].flatMap(x=>[-.2,.2].map(d=>cyl(R(x+d),2.03,0,.05,.05,DARK,{rotate:SIDE,sides:14}))),
 ...seat(-.52,0),surface(box(-.52,.44,0,.46,.036,.2,'#cf6a4f',{...P,cornerRadius:.012})),...seat(.52,.34),box(.52,.46,.36,.46,.036,.2,'#5f9fc4',{...P,cornerRadius:.012,rotate:[-.24,0,0]})];};
/** 맘스스테이션 — 뒷기둥에서 짧게 내민 살 지붕과 유리 등받이 아래 긴 의자. 화면은 mountOn 으로 등받이 오른쪽에 건다 */
const momsShelter=()=>{const W='#c79a66',F={finish:'wood'};return [...[-1.45,-.05,1.45].map(x=>bar(x,1.12,-.45,.09,2.24,.09,W,F)),...[-1.45,-.05,1.45].flatMap(x=>[bar(x,2.29,-.1,.06,.06,.74,W,F),tube([[x,1.95,-.42],[x,2.22,-.18]],.022,W,F)]),bar(0,2.34,-.42,3.2,.05,.08,W,F),bar(0,2.345,-.1,3.2,.02,.72,'#a9c9c0',{finish:'glass'}),
 ...[.06,2.0].map(y=>bar(0,y,-.45,2.82,.05,.05,'#59636a')),bar(0,1.04,-.45,2.82,1.9,.014,'glass'),bar(-1.45,1.04,-.12,.014,1.7,.62,'glass'),
 // 유리의 엄마와 아이 그림, 화면 틀
 dot(-1.08,1.52,-.435,.085,'#e58f86'),ext('z',[[-1.2,1.1],[-.96,1.1],[-1.02,1.42],[-1.14,1.42]],.005,'#e58f86',{at:-.437,finish:'matte'}),dot(-.8,1.3,-.435,.065,'#f1c95f'),ext('z',[[-.88,1.1],[-.72,1.1],[-.76,1.23],[-.84,1.23]],.005,'#f1c95f',{at:-.437,finish:'matte'}),tube([[-.98,1.24,-.43],[-.86,1.2,-.43]],.014,'#e58f86',{finish:'matte'}),bar(.7,1.5,-.42,1.36,.84,.03,'#39434a',{finish:'paint'}),
 // 긴 의자
 ...[-.12,0,.12].map(z=>bar(-.1,.44,R(-.1+z),2.3,.04,.1,W,F)),surface(bar(-.1,.45,-.1,2.28,.026,.3,W,F)),...[-1.0,.8].map(x=>bar(x,.21,-.1,.06,.42,.34,'#59636a',{finish:'paint'}))];};
/** 연필 울타리 */
const pencilFence=()=>[...[.24,.56].map(y=>bar(0,y,-.03,2.5,.05,.03,'#f3efe4',{finish:'satin'})),...['#e58f86','#f1c95f','#8fc28a','#7fb0d8','#c987a8','#f0a45f','#8fc28a','#e58f86','#7fb0d8'].flatMap((m,i)=>{const x=R(-1.12+i*.28);return [cyl(x,.37,.02,.058,.74,m,{sides:6,finish:'satin'}),cyl(x,.81,.02,.058,.14,'#ecd3a5',{sides:6,top:.28,finish:'matte'}),cyl(x,.9,.02,.017,.05,m,{sides:6,top:.05,finish:'satin'})];})];
/** 모래밭과 모래 놀이 도구 */
const sandPatch=()=>[ext('y',oval(1.1,.8,0,0,28).map(([x,z],i)=>[R(x*(1+Math.sin(i*2.3)*.03)),R(z*(1+Math.cos(i*1.7)*.035))]),.006,'#e6cf9f',{at:.003,finish:'matte',bevel:0}),ext('y',oval(.8,.55,.05,.02,24),.0014,'#dfc48e',{at:.0066,finish:'matte',bevel:0})];
const sandToys=()=>[cyl(0,.06,0,.13,.12,'#dfc48e',{top:.8,finish:'matte'}),...[0,1,2,3].map(i=>cyl(R(Math.cos(i*PI/2+.78)*.075),.14,R(Math.sin(i*PI/2+.78)*.075),.028,.045,'#dfc48e',{top:.7,finish:'matte'})),cyl(0,.17,0,.05,.1,'#dfc48e',{top:.7,finish:'matte'}),tube([[0,.2,0],[0,.33,0]],.005,'#b9905c'),ext('z',[[.004,.27],[.004,.33],[.08,.3]],.006,'#c9573f',{at:0}),
 lathe(.34,.0,.1,[[0,.004],[.07,.004],[.095,.16],[.105,.165],[.105,.175],[.088,.17],[.064,.014],[0,.014]],'#4f8fc4',{finish:'satin'}),tube([[.24,.165,.1],[.27,.25,.1],[.41,.25,.1],[.44,.165,.1]],.006,'#f1ece0',{bend:.05}),tube([[-.34,.016,.16],[-.18,.03,.04]],.011,'#f1c95f',{finish:'satin'}),slab(-.38,.012,.19,.1,.014,.13,'#f1c95f',{r:.03,finish:'satin'})];

// ── 사찰 ──
const SEAT_GOLD='#d8ab45',G2={finish:'steel'};
/** 연꽃 받침 — 위아래로 벌어진 꽃잎 두 겹 */
const lotus=(x,y,z,r,m,n=12)=>[cyl(x,R(y+.05),z,R(r*.8),.1,m,G2),...Array.from({length:n},(_,i)=>{const a=i/n*PI*2;return [ball(R(x+Math.sin(a)*r*.84),R(y+.09),R(z+Math.cos(a)*r*.84),R(r*.2),.07,R(r*.14),m,{...G2,rotate:[.5*Math.cos(a),0,-.5*Math.sin(a)],segments:[8,6]}),...(i%2?[]:[ball(R(x+Math.sin(a+.26)*r*.9),R(y+.03),R(z+Math.cos(a+.26)*r*.9),R(r*.2),.05,R(r*.16),m,{...G2,tone:-.15,rotate:[-.5*Math.cos(a),0,.5*Math.sin(a)],segments:[8,6]})])];}).flat()];
/** 앉은 부처 — 결가부좌, 두 손을 무릎 앞에 모은다. (x, y, z) 는 연꽃 받침 윗면 */
const buddha=(x,y,z,k=1)=>{const p=(a,b,c)=>[R(x+a*k),R(y+b*k),R(z+c*k)],b=(a,u,c,rx,ry,rz,m=SEAT_GOLD,o={})=>ball(...p(a,u,c),R(rx*k),R(ry*k),R(rz*k),m,{...G2,...o});return [
 b(0,.07,.02,.34,.075,.2),...[-1,1].map(s=>b(s*.25,.085,.06,.12,.075,.13)),b(0,.32,-.03,.2,.27,.13),...[-1,1].map(s=>b(s*.17,.47,-.03,.09,.08,.09)),
 ...[-1,1].map(s=>tube([p(s*.215,.46,-.02),p(s*.255,.27,.03),p(s*.08,.15,.17)],R(.052*k),SEAT_GOLD,{...G2,bend:.08*k})),b(0,.145,.18,.085,.035,.05),ext('z',[p(-.14,.52,0),p(.02,.18,0),p(.18,.2,0),p(.05,.54,0)].map(q=>[q[0],q[1]]),R(.03*k),'#b9552f',{at:R(z+.095*k),bevel:.008,finish:'satin'}),
 cyl(...p(0,.58,-.01),R(.05*k),R(.08*k),SEAT_GOLD,G2),b(0,.7,.0,.092,.115,.095),b(0,.775,-.015,.096,.075,.092,'#33486b',{finish:'matte'}),b(0,.855,-.015,.045,.04,.045,'#33486b',{finish:'matte'}),b(0,.81,.06,.014,.014,.01,'#c9473a',{finish:'gloss',segments:[8,6]}),...[-1,1].flatMap(s=>[b(s*.095,.67,-.005,.014,.055,.024),b(s*.034,.7,.09,.02,.005,.006,'#3a2f1f',{finish:'matte',segments:[8,6]})]),b(0,.735,.093,.008,.008,.006,'#f6f4ee',{finish:'gloss',segments:[8,6]}),b(0,.648,.09,.024,.007,.008,'#a5452f',{finish:'satin',segments:[8,6]})];};
/** 후불탱 — 붉은 바탕의 큰 원광과 둘러선 불보살. 불단 뒤 벽에 건다 */
const templePainting=()=>[bar(0,.78,.02,2.7,1.56,.04,'#3f6a5a',{finish:'satin'}),bar(0,.78,.043,2.52,1.38,.006,'#a5402f',{finish:'matte'}),...[-1.31,1.31].map(x=>bar(x,.78,.047,.06,1.56,.012,SEAT_GOLD,G2)),...[.03,1.53].map(y=>bar(0,y,.047,2.7,.06,.012,SEAT_GOLD,G2)),cyl(0,1.0,.049,.46,.006,SEAT_GOLD,{rotate:FRONT,...G2}),cyl(0,1.0,.0525,.41,.004,'#3f6a5a',{rotate:FRONT,finish:'matte'}),cyl(0,1.0,.0555,.34,.004,'#d9824a',{rotate:FRONT,finish:'matte'}),
 ...[[-.66,.62],[-1.05,.74],[-.76,1.14],[-1.1,1.24],[.66,.62],[1.05,.74],[.76,1.14],[1.1,1.24]].flatMap(([x,y],i)=>[cyl(x,R(y+.09),.049,.115,.004,'#e6b95a',{rotate:FRONT,sides:18,finish:'matte'}),ext('z',[[x-.14,y-.2],[x+.14,y-.2],[x+.08,y+.04],[x-.08,y+.04]].map(q=>q.map(R)),.004,['#3f6f9c','#4f8a5a','#d9824a','#4f8a5a'][i%4],{at:.0525,finish:'matte'}),cyl(x,R(y+.09),.056,.062,.004,'#f0d3b0',{rotate:FRONT,sides:14,finish:'matte'})])];
/** 불단 — 연꽃 받침 위의 금빛 부처와 촛대 · 향로 · 공양물 */
const buddhaAltar=()=>{const Wd='#8c3f33',gold=SEAT_GOLD,fruit=(x,m)=>[lathe(x,.95,.26,[[0,0],[.06,0],[.03,.05],[.03,.07],[.12,.1],[.12,.112],[0,.1]],gold,G2),...[[-.055,0,0],[.055,0,0],[0,.02,.06],[0,.07,.01]].map(([dx,dy,dz])=>ball(R(x+dx),R(1.095+dy),R(.26+dz),.052,.048,.052,m,{finish:'satin',segments:[10,8]}))];return [
 // 단 — 금 테와 연꽃 판
 bar(0,.05,0,3.3,.1,.9,'#5a2a22',{finish:'satin'}),bar(0,.48,-.02,3.3,.78,.86,Wd,{finish:'satin'}),slab(0,.915,.02,3.44,.07,1.0,'#a5503f',{r:.02,finish:'satin'}),...[.872,.13].map(y=>bar(0,y,.418,3.3,.022,.012,gold,G2)),...[-1.3,-.65,0,.65,1.3].flatMap(x=>[bar(x,.5,.414,.56,.56,.008,'#6f2f27',{finish:'satin'}),...[45,135].map(d=>ball(x,.5,.42,.14,.045,.012,gold,{...G2,rotate:[0,0,d*PI/180],segments:[12,6]})),ball(x,.5,.428,.045,.045,.012,'#e79ab0',{finish:'satin',segments:[10,6]})]),
 // 연꽃 받침 위의 부처
 box(0,1.0,-.14,.96,.1,.6,'#a5503f',{finish:'satin',cornerRadius:.01}),...lotus(0,1.05,-.14,.44,gold,10),...buddha(0,1.17,-.14,1.1),
 // 촛대 · 향로 · 공양물 · 연꽃
 ...[-.74,.74].flatMap(x=>[lathe(x,.95,.12,[[0,0],[.075,0],[.05,.03],[.018,.06],[.018,.22],[.05,.25],[.05,.262],[0,.262]],gold,G2),cyl(x,1.3,.12,.025,.18,'#f6efe0',{finish:'satin',sides:12}),ball(x,1.42,.12,.014,.034,.014,'#ffb347',{finish:'glow',segments:[8,6]})]),lathe(0,.95,.36,[[0,0],[.05,0],[.07,.02],[.1,.07],[.095,.11],[.08,.11],[.08,.09],[0,.09]],gold,G2),...[-.02,0,.02].map(x=>tube([[x,1.04,.36],[R(x*1.5),1.22,.36]],.004,'#a5452f',{radial:5})),
 ...fruit(-.42,'#e0913f'),...fruit(.42,'#c9473a'),...fruit(-1.08,'#c9473a'),...fruit(1.08,'#e0913f'),...[-1.48,1.48].flatMap(x=>[lathe(x,.95,.05,[[0,0],[.06,0],[.09,.09],[.05,.2],[.06,.24],[0,.22]],'#dfe8e6',{finish:'ceramic'}),...[[0,.4,0],[-.09,.31,.04],[.09,.32,-.03]].map(([dx,h,dz],i)=>ball(R(x+dx),R(.95+h),R(.05+dz),.082,.06,.082,i%2?'#f1b6c4':'#e79ab0',{finish:'satin',segments:[10,7]})),ball(x,1.2,.05,.13,.022,.08,'#6f9a5f',{segments:[10,6]})])];};
/** 연등 줄 — 나무 보에 매단 연꽃 등 */
const lanternRow=(n,w)=>[box(0,.66,-.09,w,.09,.12,'#8a5f3a',{finish:'wood'}),...Array.from({length:n},(_,i)=>{const x=R((i-(n-1)/2)*(w-.4)/(n-1)),m=['#eba0b6','#f3cf73','#9fcf9a','#8fc0e0','#e8a06a'][i%5],y=.25+(i%2)*.06;return [tube([[x,R(y+.15),0],[x,.66,-.05]],.005,'#7a5c43',{radial:5}),cyl(x,R(y+.065),0,.14,.15,m,{sides:8,top:.7,finish:'glow'}),cyl(x,R(y-.065),0,.086,.12,m,{sides:8,top:1.63,finish:'glow',tone:-.08}),cyl(x,R(y-.14),0,.048,.04,'#6f9a5f',{sides:8,top:1.7,finish:'satin'}),...[0,1,2,3,4,5].map(k=>{const a=k/6*PI*2;return ball(R(x+Math.sin(a)*.155),R(y-.005),R(Math.cos(a)*.155),.05,.08,.024,m,{finish:'glow',tone:.3,rotate:[.35*Math.cos(a),a,0],segments:[8,6]});}),bar(x,R(y-.205),0,.014,.09,.014,'#c9473a',{finish:'fabric'})];}).flat()];
/** 목탁과 경전이 놓인 작은 서안 */
const sutraDesk=()=>[slab(0,.31,0,.72,.03,.4,'#7a4a33',{r:.02,finish:'wood'}),...[-.31,.31].map(x=>ext('x',[[-.17,0],[.17,0],[.15,.295],[-.15,.295]],.026,'#7a4a33',{at:x,finish:'wood'})),...[-.075,.075].map(x=>box(R(x-.12),.334,.03,.15,.012,.22,'#f4efe2',{finish:'matte',rotate:[0,0,x*.6]})),soft(.2,.34,-.02,.18,.035,.18,'#c9843f',{radius:.017,finish:'fabric'}),ball(.2,.41,-.02,.075,.066,.085,'#b5743f',{finish:'gloss'}),bar(.2,.392,.062,.09,.012,.02,'#3a2a1f'),tube([[.05,.34,.12],[.2,.352,.15]],.009,'#c99a5e',{finish:'wood'})];
/** 절 방석 */
const templePad=(m,line)=>[soft(0,.03,0,.62,.06,.9,m,{radius:.028,crown:.008,quilt:{face:'top',a:3,b:4,depth:.006},finish:'fabric'}),...[-1,1].map(s=>bar(s*.308,.03,0,.006,.02,.86,line,{finish:'fabric'}))];
/** 바닥에 편 이부자리 — 요 · 이불 · 베개. 머리가 −Z */
const bedding=(m,pillow)=>[surface(soft(0,.05,0,1.02,.1,2.0,'#f3efe4',{radius:.045,crown:.008,finish:'fabric'})),soft(0,.125,.34,1.12,.07,1.36,m,{radius:.033,crown:.012,quilt:{face:'top',a:3,b:4,depth:.008},finish:'fabric'}),soft(0,.17,-.27,1.12,.06,.26,'#fbf8ee',{radius:.028,finish:'fabric'}),soft(0,.155,-.76,.56,.11,.24,'#fbf8ee',{radius:.05,crown:.012,finish:'linen'}),...[-1,1].map(s=>box(s*.282,.155,-.76,.012,.09,.17,pillow,{finish:'fabric',cornerRadius:.02}))];
/** 한옥 창호문 — 창호지에 띠살 */
const hanokDoor=()=>{const W='#7d5437',P={finish:'wood'};return [bar(0,1.05,-.01,2.5,2.0,.02,'#fbf3df',{finish:'glow'}),...[-1.29,1.29].map(x=>bar(x,1.06,.0,.1,2.12,.1,W,P)),...[.04,2.08].map(y=>bar(0,y,0,2.68,.09,.11,W,P)),...[-.9375,-.3125,.3125,.9375].flatMap((x,i)=>[...[-.29,.29].map(d=>bar(R(x+d),1.06,.025,.045,1.96,.04,W,P)),...[.12,.42,2.0].map(y=>bar(x,y,.025,.6,.045,.04,W,P)),bar(x,.27,.012,.54,.26,.012,'#9a6d49',P),...[-.18,-.09,0,.09,.18].map(d=>bar(R(x+d),1.21,.018,.012,1.54,.014,W,P)),...[.66,.72,1.18,1.24,1.7,1.76].map(y=>bar(x,y,.02,.54,.012,.014,W,P)),...(i===1||i===2?[tube(arc(R(x+(i===1?.24:-.24)),1.02,.032,0,340,10).map(([a,b])=>[a,b,.052]),.006,'#4a4038',{closed:true,bend:0})]:[])])];};
/** 다탁 — 낮은 찻상 위의 다관 · 찻잔 · 다식 */
const teaTable=()=>[slab(0,.3,0,1.0,.034,.6,'#7a4a33',{r:.03,finish:'wood'}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.43,sz*.23,.283,'#7a4a33',{r:.026,foot:.8,finish:'wood'}))),slab(-.14,.325,0,.42,.016,.3,'#a87b4d',{r:.02,finish:'wood'}),
 lathe(-.22,.333,0,[[0,0],[.045,0],[.068,.03],[.066,.07],[.035,.095],[0,.1]],'#7f9f94',{finish:'ceramic'}),ball(-.22,.44,0,.014,.012,.014,'#7f9f94',{finish:'ceramic',segments:[8,6]}),tube([[-.16,.375,0],[-.12,.4,0],[-.105,.43,0]],.01,'#7f9f94',{finish:'ceramic'}),tube([[-.22,.375,-.062],[-.22,.4,-.12]],.01,'#7f9f94',{finish:'ceramic'}),
 ...[[.0,.09],[.0,-.09],[.3,.16],[.3,-.16]].flatMap(([x,z],i)=>[lathe(x,i<2?.333:.317,z,[[0,0],[.022,0],[.036,.04],[.033,.04],[.02,.006],[0,.006]],'#dfe8e0',{finish:'ceramic'}),cyl(x,i<2?.362:.346,z,.03,.004,'#c9a24f',{sides:14,finish:'gloss'})]),cyl(.2,.323,0,.085,.012,'#dfe8e0',{finish:'ceramic'}),...[['#e79ab0',.17,.02],['#f3cf73',.23,.02],['#9fbf7a',.2,-.035]].map(([m,x,z])=>cyl(x,.336,z,.024,.016,m,{sides:12,finish:'matte'}))];
/** 옷걸이 줄의 수련 조끼 — 회색 누빔에 고름을 맨다 */
const templeWear=()=>[box(0,.66,.02,1.5,.09,.04,'#7d5437',{finish:'wood',cornerRadius:.01}),...[-.48,0,.48].flatMap((x,i)=>{const m=['#9aa3a3','#8f9a94','#a3a59c'][i];return [tube([[x,.65,.04],[x,.63,.09]],.01,'#4a4038'),tube([[R(x-.16),.53,.1],[x,.61,.1],[R(x+.16),.53,.1]],.008,'#b9905c',{finish:'wood'}),
 ...[-1,1].map(s=>ext('z',[[x+s*.004,.02],[x+s*.2,.0],[x+s*.19,.4],[x+s*.2,.52],[x+s*.09,.595],[x+s*.055,.57],[x+s*.004,.4]].map(q=>q.map(R)),.075,m,{at:.1,bevel:.018,finish:'fabric'})),...[.08,.17,.26,.35].map(y=>bar(x,y,.1392,.37,.006,.003,'#7f8989',{finish:'fabric'})),...[-1,1].map(s=>tube([[R(x+s*.055),.57,.138],[x,.4,.143]],.011,'#e9e6dc',{finish:'fabric',radial:6})),...[-1,1].map(s=>bar(R(x+s*.03),.33,.145,.014,.13,.006,'#6f7a7a',{finish:'fabric',rotate:[0,0,s*.2]}))];})];

// ── 성당 ──
const GLASS=['#c23b3b','#2f6fb0','#e0b03f','#3f8f5f','#7a4fa0','#e07f3f','#4fa3c9'];
/** 스테인드글라스 창 — 뾰족 아치 안의 색유리 조각. motif 는 가운데 문양 */
const stainedWindow=motif=>{const w=.8,h=2.0,y1=1.52,A=(k,r)=>[...arc(w/2-k-r,y1,r,0,52,7),...arc(-w/2+k+r,y1,r,128,180,7)],shape=k=>[[-w/2+k,k],[w/2-k,k],...A(k,R(w-2*k-.06))].map(p=>p.map(R)),inner=shape(.07),top=Math.max(...inner.map(p=>p[1])),half=y=>{if(y<=y1)return w/2-.075;const r=w-.2,d=Math.asin(Math.min(1,(y-y1)/r));return Math.max(0,r*Math.cos(d)-(r-(w/2-.075)));},glow={finish:'glow'},out=[ext('z',shape(0),.08,'#d9d2c4',{at:.04,bevel:.012,finish:'stone'}),ext('z',inner,.006,'#23262b',{at:.0835,finish:'matte'})];
 for(let r=0;r<11;r++)for(let c=0;c<4;c++){const y0=.09+r*.165,yb=R(y0+.153),lim=Math.min(half(y0),half(Math.min(yb,top-.01))),x0=-w/2+.075+c*.1645,xb=x0+.1525,a=Math.max(x0,-lim),b=Math.min(xb,lim);if(b-a<.035||yb>top-.02)continue;const mid=r>=4&&r<=7&&(c===1||c===2);if(mid&&motif)continue;out.push(bar(R((a+b)/2),R((y0+yb)/2),.088,R(b-a),R(yb-y0),.004,GLASS[(r*3+c*5+(r>7?2:0))%7],glow));}
 if(motif){out.push(ext('z',oval(.158,.31,0,1.08,24),.004,'#2f5f9f',{at:.0885,...glow}));if(motif==='cross')out.push(bar(0,1.08,.092,.05,.46,.004,'#f3d98a',glow),bar(0,1.17,.0925,.2,.05,.004,'#f3d98a',glow));else out.push(ext('z',[[-.11,1.12],[-.02,1.1],[.02,1.22],[.06,1.1],[.12,1.14],[.05,1.02],[.0,.93],[-.05,1.02]],.004,'#f6f4ee',{at:.092,...glow}),dot(.115,1.155,.093,.024,'#f6f4ee',{...glow,sides:12}));}
 return out;};
/** 제대 — 흰 제대포 · 촛대 · 성작 · 미사 경본, 앞에는 금빛 십자 무늬와 꽃 */
const massAltar=()=>[box(0,.44,0,2.1,.84,.66,'#e6e0d3',{finish:'stone',cornerRadius:.012}),bar(0,.04,0,2.2,.08,.76,'#cfc8b9',{finish:'stone'}),slab(0,.895,0,2.4,.07,.84,'#efeade',{r:.015,finish:'stone'}),slab(0,.935,0,2.42,.01,.7,'#fdfcf6',{r:.008,finish:'fabric'}),...[-1,1].map(s=>bar(s*1.213,.72,0,.008,.44,.7,'#fdfcf6',{finish:'fabric'})),...[-1,1].map(s=>bar(s*1.219,.55,0,.004,.05,.7,SEAT_GOLD,{finish:'fabric'})),
 bar(0,.46,.334,.06,.46,.01,SEAT_GOLD,G2),bar(0,.53,.3345,.3,.06,.01,SEAT_GOLD,G2),...[-.72,.72].map(x=>ext('z',[[x-.16,.16],[x+.16,.16],...arc(x,.56,.16,0,180,10)].map(q=>q.map(R)),.008,'#d6cfc0',{at:.333,finish:'stone'})),
 ...[-.95,-.78,.78,.95].flatMap(x=>[lathe(x,.94,-.05,[[0,0],[.06,0],[.04,.02],[.014,.05],[.014,.12],[.034,.14],[.034,.15],[0,.15]],SEAT_GOLD,G2),cyl(x,1.18,-.05,.018,.2,'#fbf6ea',{finish:'satin'}),ball(x,1.305,-.05,.012,.03,.012,'#ffb347',{finish:'glow',segments:[8,6]})]),
 lathe(0,.94,.02,[[0,0],[.045,0],[.03,.012],[.01,.04],[.01,.08],[.04,.11],[.044,.17],[.038,.17],[0,.12]],SEAT_GOLD,G2),bar(-.36,1.0,.04,.34,.014,.24,'#8a5f3a',{finish:'wood',rotate:[.5,0,0]}),...[-.08,.08].map(d=>bar(R(-.36+d),1.012,.046,.155,.008,.22,'#fbf8ee',{finish:'matte',rotate:[.5,0,0]})),
 ...[-1.0,1.0].flatMap(x=>[cyl(x,.12,.5,.11,.24,'#cfc8b9',{top:1.15,finish:'ceramic'}),...[[0,.42,0],[-.12,.34,.05],[.12,.35,.03],[.04,.32,.13],[-.05,.38,-.09],[.09,.42,-.06]].map(([dx,h,dz],i)=>ball(R(x+dx),h,R(.5+dz),.085,.07,.085,['#fdfcf6','#f3cf73','#fdfcf6','#eab6c0','#6f9a5f','#fdfcf6'][i],{finish:'satin',segments:[10,7]}))])];
/** 십자고상 */
const crucifix=()=>{const B='#ecd9bf',M={finish:'satin'};return [box(0,.95,.03,.13,1.9,.06,'#5f3d28',{finish:'wood',cornerRadius:.008}),box(0,1.38,.03,1.06,.13,.058,'#5f3d28',{finish:'wood',cornerRadius:.008}),bar(0,1.74,.064,.2,.08,.01,'#f1e6cc',{finish:'matte'}),ball(0,1.5,.1,.055,.07,.06,B,M),ball(0,1.525,.09,.06,.055,.058,'#4a3426',{finish:'matte'}),soft(0,1.24,.09,.18,.34,.08,B,{radius:.035,...M}),soft(0,1.02,.09,.17,.14,.09,'#f6f4ee',{radius:.035,finish:'fabric'}),...[-1,1].flatMap(s=>[tube([[s*.08,1.36,.09],[s*.28,1.4,.08],[s*.46,1.42,.075]],.026,B,{...M,bend:.05}),tube([[s*.045,.96,.09],[s*.035,.7,.11],[s*.015,.46,.09]],.035,B,{...M,bend:.06})]),box(0,.44,.09,.08,.08,.07,B,{...M,cornerRadius:.02})];};
/** 성모상 — 흰 옷과 푸른 망토, 모은 두 손 */
const marian=()=>[cyl(0,.42,0,.2,.84,'#d9d2c4',{sides:8,finish:'stone'}),slab(0,.87,0,.44,.06,.44,'#e6e0d3',{r:.03,finish:'stone'}),lathe(0,.9,0,[[0,0],[.14,0],[.15,.04],[.115,.3],[.1,.46],[.115,.56],[.07,.64],[0,.66]],'#fbfaf5',{finish:'satin'}),ext('y',[...arc(0,-.01,.165,150,390,16),...arc(0,-.01,.135,390,150,16)].map(q=>q.map(R)),.56,'#6f9fc9',{at:1.2,finish:'satin',crease:60}),ball(0,1.49,-.02,.105,.1,.105,'#6f9fc9',{finish:'satin'}),ball(0,1.6,.015,.058,.07,.06,'#ecd0b5',{finish:'satin'}),ball(0,1.625,-.02,.082,.088,.075,'#6f9fc9',{finish:'satin'}),ball(0,1.38,.125,.022,.055,.03,'#ecd0b5',{finish:'satin',rotate:[.35,0,0]}),...[-1,1].map(s=>tube([[s*.11,1.44,.0],[s*.12,1.32,.07],[s*.015,1.36,.115]],.032,'#fbfaf5',{bend:.05,finish:'satin'})),tube(arc(0,1.76,.1,0,340,16).map(([x,z])=>[x,1.76,R(z-1.77)]),.007,SEAT_GOLD,{closed:true,bend:0,...G2})];

/** 벽에 건 도로 표지 — 글자 없이 모양과 색만 */
const roadSigns=()=>{const M={finish:'satin'},n=(k,r,cx,cy,t=0)=>Array.from({length:k},(_,i)=>{const a=(i+t)/k*PI*2;return [R(cx+Math.sin(a)*r),R(cy+Math.cos(a)*r)];});return [
 ext('z',n(3,.27,-.78,.46),.02,'#c9473a',{at:.02,...M}),ext('z',n(3,.19,-.78,.455),.004,'#f3e3a0',{at:.032,...M}),bar(-.78,.47,.036,.035,.14,.004,DARK,M),cyl(-.78,.37,.036,.02,.004,DARK,{rotate:FRONT,sides:12}),
 cyl(-.2,.49,.02,.25,.02,'#c9473a',{rotate:FRONT,...M}),cyl(-.2,.49,.032,.19,.004,'#f6f4ee',{rotate:FRONT,...M}),bar(-.2,.49,.036,.3,.05,.004,'#c9473a',{rotate:[0,0,-.78],...M}),
 cyl(.38,.49,.02,.25,.02,'#3f6fb0',{rotate:FRONT,...M}),ext('z',[[.35,.33],[.41,.33],[.41,.5],[.48,.5],[.38,.65],[.28,.5],[.35,.5]],.004,'#f6f4ee',{at:.032,...M}),
 ext('z',n(8,.26,.96,.49,.5),.02,'#c9473a',{at:.02,...M}),bar(.96,.49,.032,.32,.09,.004,'#f6f4ee',M),...[-.78,-.2,.38,.96].map(x=>bar(x,.12,.012,.04,.24,.016,'#8b979c'))];};

export const OBJECTS=[
 thing('maker-printers','3D 프린터 작업대','decor',STORE,'ED OF MF','메이커스페이스|창작 공방|시제품실','책상형 3D 프린터 석 대가 꽃병 · 톱니를 뽑고 있고 아래에 색색의 필라멘트가 놓인 작업대',makerPrinters()),
 thing('maker-tools','벽 공구 판','decor',STORE,'ED MF SV','메이커스페이스|공방|정비실','톱 · 망치 · 렌치 · 드라이버 · 전동 드릴과 부품 통을 건 공구 판',makerTools()),
 thing('maker-laser','레이저 가공기','decor',STORE,'ED MF','메이커스페이스|창작 공방','주황 투명 덮개를 연 합판 레이저 절단기',makerLaser()),
 thing('maker-bench','목공 공작대','table',TABLE,'ED MF','메이커스페이스|공방|기술실','바이스와 서랍이 달린 나무 공작대 — 클램프로 물린 상자와 전동 드릴',makerBench()),
 thing('nursing-manikin','간호 실습 마네킹','decor','운동 · 재활 기구','ED MD','간호 실습실|시뮬레이션실|보건 교육','가슴 덮개를 열어 장기가 보이는 전신 실습 모형. 침대나 탁자에 눕힌다',manikin(),{placement:{mode:'surface',supports:['hospitalbed','bed','table'],surfaceGap:.002}}),
 thing('nursing-arm-table','채혈 실습대','table',TABLE,'ED MD','간호 실습실|시뮬레이션실','팔 모형 셋과 주사기 쟁반이 놓인 채혈 · 주사 연습 탁자',armTable()),
 thing('culinary-station','조리 실습대','counter',COOK,'ED FB','조리 실습실|요리 교실|쿠킹 스튜디오','싱크 · 도마 · 2구 화구를 한 줄에 갖춘 스테인리스 실습대',cookStation()),
 thing('culinary-demo','조리 시연대','counter',COOK,'ED FB','조리 실습실|요리 교실|쿠킹 스튜디오','학생을 마주 보고 조리를 보여 주는 강사용 시연대 — 화구 위에 후드를 거는 틀이 있다',cookDemo()),
 thing('language-booth','어학 부스 책상','desk',TABLE,'ED','어학실습실|외국어 교실','흡음 칸막이와 헤드셋 걸이가 있는 1인 어학 부스',languageBooth()),
 thing('language-map','세계 지도','decor',FIX,'ED PB','어학실습실|외국어 교실|사회과 교실','대륙마다 색을 달리한 벽 지도와 작은 깃발 줄',worldMap()),
 thing('held-headphone','개인 헤드셋','decor','사람 소지품','ED','모든 공간','마이크가 달린 헤드셋 — 헤드폰을 쓰는 자세의 사람이 쓴다',headset(),{catalogVisible:false,carried:true}),
 thing('music-grand-piano','그랜드 피아노','desk',FIX,'ED VN HT','음악 연습실|연주홀|로비','뚜껑을 연 검은 그랜드 피아노',pianoGrand()),
 thing('music-piano-stool','피아노 의자','stool',SEAT,'ED VN RG','음악 연습실|연습실|예배실','가죽 방석의 피아노 의자',pianoStool()),
 thing('music-score-stand','보면대','decor',FIX,'ED VN RG','음악 연습실|찬양 연습실|합주실','악보를 펼친 검은 보면대',musicStand()),
 thing('music-cello','받침에 세운 첼로','decor',FIX,'ED VN','음악 연습실|합주실','받침에 세워 둔 첼로',cello()),
 thing('art-easel-bust','이젤 — 석고 소묘','decor',FIX,'ED VN','미술 실기실|화실','석고상을 그리는 중인 캔버스와 나무 이젤',easel('bust')),
 thing('art-easel-still','이젤 — 정물 유화','decor',FIX,'ED VN','미술 실기실|화실','정물을 그리는 중인 캔버스와 나무 이젤',easel('still')),
 thing('art-easel-land','이젤 — 풍경화','decor',FIX,'ED VN','미술 실기실|화실','풍경을 그리는 중인 캔버스와 나무 이젤',easel('land')),
 thing('art-plaster-bust','석고 흉상','decor',FIX,'ED VN','미술 실기실|화실','나무 회전대에 올린 소묘용 석고 흉상',bustStand()),
 thing('art-class-wall','벽에 붙인 실기 과제','decor',DECO,'ED VN','미술 실기실|화실','크로키 · 정물 · 색 견본을 붙인 벽',artWall()),
 thing('art-class-shelf','미술 재료 선반','shelf',STORE,'ED VN','미술 실기실|화실|창작실','붓통 · 물감 · 팔레트 · 말아 둔 종이가 있는 낮은 선반',artShelf()),
 thing('lecture-softbox','촬영 조명','decor',FIX,'ED MI RT','강의 촬영 스튜디오|촬영실|스튜디오','삼각대에 올린 네모난 확산 조명',softbox()),
 thing('lecture-chroma','크로마키 배경','partition',FIX,'ED MI','강의 촬영 스튜디오|촬영실','초록 천을 팽팽하게 건 합성용 배경 틀',chromaWall()),
 thing('lecture-chroma-floor','크로마키 바닥','rug','러그 · 바닥 매트','ED MI','강의 촬영 스튜디오|촬영실','배경에 이어 깐 초록 바닥',chromaFloor(),FLAT),
 thing('lecture-foam','흡음 스펀지','decor',FIX,'ED MI RG VN','강의 촬영 스튜디오|연습실|녹음실','골 방향을 엇갈려 붙인 벽 흡음재',soundFoam()),
 thing('career-booth','AI 면접 부스','chair',FIX,'ED OF PB','취업상담실|AI 면접실|면접장','흡음벽과 유리로 두른 1인 면접 칸 — 둥근 조명과 카메라 앞에 앉는다',interviewBooth()),
 thing('career-board','채용 공고판','decor',FIX,'ED PB OF','취업상담실|학생회관|일자리센터','공고문을 꽂은 코르크 게시판',jobBoard()),
 thing('career-suits','면접 정장 걸이','shelf',STORE,'ED PB','취업상담실|일자리센터|면접장','앞을 보게 건 재킷 넷과 구두 — 면접 정장 대여',suitRack()),
 thing('science-bench','과학 실험대','table',TABLE,'ED','과학실|실험실','개수대가 있는 실험대 — 끓는 플라스크 · 시험관 · 현미경',scienceBench()),
 thing('science-skeleton','인체 골격 모형','decor',FIX,'ED MD','과학실|보건 교육|해부 실습','받침 기둥에 걸린 전신 골격 모형',skeleton()),
 thing('robot-class-mat','로봇 경기 매트','rug','러그 · 바닥 매트','ED','로봇 교실|창의융합실','검은 주행선과 색 구역이 그려진 로봇 경기 매트',robotMat(),FLAT),
 thing('robot-class-rover','바퀴 로봇','decor',FIX,'ED','로봇 교실|창의융합실|메이커스페이스','센서 눈과 집게가 달린 교육용 바퀴 로봇',rover(1.25)),
 thing('robot-class-kit','로봇 조립 세트','decor',FIX,'ED','로봇 교실|창의융합실|메이커스페이스','부품 상자와 조립 중인 작은 로봇',robotKit(),{placement:{mode:'surface',supports:TOPS,surfaceGap:.002}}),
 thing('robot-class-arm','책상용 로봇 팔','decor',FIX,'ED MF','로봇 교실|창의융합실|메이커스페이스','집게로 블록을 쥔 교육용 로봇 팔',robotArm(),{placement:{mode:'surface',supports:TOPS,surfaceGap:.002}}),
 thing('driving-signs','도로 표지 모음','decor',FIX,'ED PB','시뮬레이터 실습실|운전 학원|안전 교육장','주의 · 금지 · 지시 표지를 건 벽 장식',roadSigns()),
 thing('driving-cockpit','운전 시뮬레이터','chair',FIX,'ED SV PB','시뮬레이터 실습실|운전 연습장|체험관','뒤를 잘라 낸 차 앞부분에 좌석 · 운전대 · 계기판을 갖춘 운전 연습 장치',drivingCockpit()),
 thing('kids-craft-table','만들기 낮은 상','coffeetable',TABLE,'ED PB RS','돌봄교실|유아실|어린이방','색종이 · 크레용 · 가위로 만들던 것이 놓인, 바닥에 앉아 쓰는 낮은 상',craftTable()),
 thing('kids-pad-green','바닥 방석 (연두)','rug','패브릭 · 생활 장식','ED RG RS','돌봄교실|유아실|좌식 공간','바닥에 앉을 때 까는 연두색 방석',seatPad('#a9c48f'),FLAT),
 thing('kids-pad-yellow','바닥 방석 (노랑)','rug','패브릭 · 생활 장식','ED RG RS','돌봄교실|유아실|좌식 공간','바닥에 앉을 때 까는 노란 방석',seatPad('#e6c36b'),FLAT),
 thing('school-bag-rack','책가방 걸이','decor',STORE,'ED','돌봄교실|교실|학원','걸이마다 책가방과 실내화 주머니가 걸린 벽 걸이',bagRack()),
 thing('school-bed','보건실 침대','bed','침대 · 휴식 가구','ED OF PB','보건실|양호실|휴양실','흰 철제 틀에 이불을 갠 간이침대',infirmaryBed(false)),
 thing('school-bed-used','이불을 덮은 보건실 침대','bed','침대 · 휴식 가구','ED OF PB','보건실|양호실|휴양실','누운 사람이 이불을 덮고 쉬는 간이침대',infirmaryBed(true)),
 thing('school-height-scale','신장 체중계','decor','운동 · 재활 기구','ED MD PB','보건실|건강검진|체력 측정','눈금 기둥과 머리판이 있는 키 · 몸무게 재는 기구',heightScale()),
 thing('school-eye-chart','시력 검사표','decor',FIX,'ED MD PB','보건실|건강검진|안과','뚫린 고리와 그림으로 된 벽걸이 시력 검사표',eyeChart()),
 thing('bulk-kettle','회전식 국솥 (국)','decor',COOK,'ED FB OF MD','급식 조리실|대량 조리장|구내식당 주방','손잡이 바퀴로 기울이는 대형 국솥과 긴 주걱',soupKettle('#c9682f',[['#f1ece0',-.18,.1,.05],['#6f9a4f',.1,.2,.04],['#f1ece0',.2,-.05,.045],['#6f9a4f',-.08,-.2,.04],['#e0a63f',.02,.02,.045],['#6f9a4f',-.28,-.1,.035]])),
 thing('bulk-kettle-cream','회전식 국솥 (크림 스튜)','decor',COOK,'ED FB OF MD','급식 조리실|대량 조리장|구내식당 주방','손잡이 바퀴로 기울이는 대형 국솥 — 크림 스튜가 끓는다',soupKettle('#efe0b8',[['#e0913f',-.18,.1,.05],['#6f9a4f',.1,.2,.04],['#e0913f',.2,-.05,.045],['#6f9a4f',-.08,-.2,.04],['#e0913f',.02,.02,.045],['#c9843f',-.28,-.1,.035]])),
 thing('bulk-hood','대형 배기 후드','decor',COOK,'ED FB OF MD','급식 조리실|대량 조리장','솥 줄 위를 덮는 벽걸이 스테인리스 배기 후드',canopyHood()),
 thing('bulk-pan-trolley','바트 운반대','rack',STORE,'ED FB OF MD','급식 조리실|대량 조리장|구내식당 주방','반찬이 담긴 판을 층층이 꽂은 바퀴 달린 틀',panTrolley()),
 thing('bulk-rice-cabinet','대형 취반기','decor',COOK,'ED FB OF MD','급식 조리실|대량 조리장|구내식당 주방','밥솥 칸을 세 층으로 쌓은 취반기',riceCabinet()),
 thing('school-lunch-cart','급식 배식차','decor',STORE,'ED OF MD','급식 조리실|교실 배식|구내식당 주방','겹쳐 쌓은 스테인리스 식판과 국통을 실은 배식차',lunchCart()),
 thing('church-sanctuary-window','예배당이 보이는 방음 창','decor',FIX,'RG','유아실|자모실|방송실','장의자와 강단 · 십자가가 내다보이는 넓은 유리창',sanctuaryWindow()),
 thing('church-wall-cross','벽 십자가','decor',DECO,'RG','예배당|교회 로비|찬양 연습실','나무로 만든 벽걸이 십자가',wallCross()),
 thing('praise-drums','드럼 세트','desk',FIX,'RG VN ED','찬양 연습실|합주실|공연장','큰북 · 작은북 · 톰 · 심벌을 갖춘 붉은 드럼 세트',drumKit()),
 thing('praise-drum-stool','드럼 의자','stool',SEAT,'RG VN ED','찬양 연습실|합주실|공연장','둥근 가죽 방석의 드럼 의자',drumThrone()),
 thing('praise-keyboard','무대용 건반','desk',FIX,'RG VN ED','찬양 연습실|합주실|공연장','X 자 받침에 올린 전자 건반과 악보',stageKeys()),
 thing('praise-mic-stand','둥근 받침 마이크 스탠드','decor',FIX,'RG VN ED MI','찬양 연습실|합주실|공연장|예배당','둥근 받침의 마이크 스탠드',micStand()),
 thing('praise-guitar-amp','기타 앰프와 전기기타','decor',FIX,'RG VN ED','찬양 연습실|합주실|공연장','앰프 옆 받침에 세워 둔 전기기타',guitarAmp()),
 thing('church-book-shelf','북카페 책 진열장','shelf',STORE,'RG PB RT ED','북카페|웰컴 로비|서점|도서관','표지가 보이게 책을 세운 진열장과 화분',bookDisplay()),
 thing('kinder-shoes','유아 신발장','cabinet',STORE,'ED PB','등하원 현관|어린이집|유치원|어린이도서관','칸마다 색 표식과 작은 신발이 놓인 유아 신발장',shoeLocker()),
 thing('kinder-bench','유아 벤치','bench','벤치 · 연결 좌석','ED PB','등하원 현관|어린이집|유치원|놀이방','신발을 신고 벗을 때 앉는 낮은 벤치',kidsBench()),
 thing('kinder-door','어린이집 현관문','decor',FIX,'ED','등하원 현관|어린이집|유치원','색 문틀의 유리문 — 구름 · 해 · 꽃 그림',kinderDoor()),
 thing('kinder-foot-steps','바닥 발자국 표시','rug','러그 · 바닥 매트','ED MD PB','등하원 현관|어린이집|유치원|소아과','줄 서는 길을 알려 주는 색색의 발자국',footSteps(),FLAT),
 thing('kinder-art-line','아이 그림 줄','decor',DECO,'ED MD PB','보육실|유치원|돌봄교실|소아과','집게로 매단 아이들 그림',kidsArt()),
 thing('kinder-play-kitchen','역할놀이 주방','decor',FIX,'ED PB RT','보육실|유치원|키즈존|장난감도서관','줄무늬 차양이 달린 유아용 소꿉 주방',playKitchen()),
 thing('kinder-story-rug','색 조각 원형 깔개','rug','러그 · 바닥 매트','ED PB','보육실|유치원|어린이도서관','둘러앉아 이야기를 듣는 색 조각 원형 깔개',storyRug(),FLAT),
 thing('kinder-nap','낮잠 이불 (하늘)','bed','침대 · 휴식 가구','ED','낮잠실|보육실','얇은 요와 하늘색 이불 — 아이가 덮고 눕는다',napMat('#a9cbe6','#f9ecb8',false)),
 thing('kinder-nap-yellow','낮잠 이불 — 자는 아이 (노랑)','decor','침대 · 휴식 가구','ED','낮잠실|보육실','노란 이불을 덮고 자는 아이',napMat('#f1d48a','#ffffff',true)),
 thing('kinder-nap-pink','낮잠 이불 — 자는 아이 (분홍)','decor','침대 · 휴식 가구','ED','낮잠실|보육실','분홍 이불을 덮고 자는 아이',napMat('#ecb9c3','#ffffff',true,'#5a4030')),
 thing('kinder-nap-green','낮잠 이불 — 자는 아이 (연두)','decor','침대 · 휴식 가구','ED','낮잠실|보육실','연두 이불을 덮고 자는 아이',napMat('#b3d6a9','#f9ecb8',true,'#2c2623')),
 thing('kinder-sleepy-window','별 달 그림 창과 커튼','decor',DECO,'ED','낮잠실|보육실','달과 별이 보이는 창에 커튼을 친 벽',sleepyWindow()),
 thing('kinder-tray','유아 식판','decor',COOK,'ED MD','급식 간식실|어린이집|유치원','밥 · 국 · 반찬 셋이 담긴 나눔 접시와 숟가락',kidsTray(),{placement:{mode:'surface',supports:['table','roundtable','desk','counter','coffeetable'],surfaceGap:.002}}),
 thing('kinder-high-chair','유아 식탁 의자','chair',SEAT,'ED FB RS','급식 간식실|어린이집|패밀리 레스토랑','앞 식판이 달린 높은 유아 의자',highChair()),
 thing('yard-play-tower','조합 놀이대','bench','운동 · 재활 기구','RS ED PB','놀이터|어린이공원|유치원 마당','지붕 달린 망루 · 미끄럼틀 · 계단 · 암벽판을 엮은 놀이대',playTower()),
 thing('yard-swing','그네','bench','운동 · 재활 기구','RS ED PB','놀이터|어린이공원|유치원 마당','안장 둘이 걸린 그네',swingSet()),
 thing('yard-moms-shelter','맘스스테이션 쉼터','bench',FIX,'RS PB ED','맘스스테이션|통학 차량 승하차장|놀이터','살 지붕과 유리 등받이 아래 긴 의자가 있는 통학 대기 쉼터',momsShelter()),
 thing('yard-pencil-fence','연필 울타리','partition',FIX,'ED PB','유치원 마당|놀이터|어린이공원','색연필 모양의 낮은 울타리',pencilFence()),
 thing('yard-sand','모래밭','rug','러그 · 바닥 매트','ED RS PB','유치원 마당|놀이터','바닥과 같은 높이의 모래 놀이 자리',sandPatch(),FLAT),
 thing('yard-sand-toys','모래성과 놀이 도구','decor',DECO,'ED RS PB','유치원 마당|놀이터','모래성 · 양동이 · 모종삽',sandToys()),
 thing('temple-altar','불단과 불상','decor',FIX,'RG','법당|사찰','연꽃 받침 위의 금빛 불상과 촛대 · 향로 · 공양물을 갖춘 불단',buddhaAltar()),
 thing('temple-painting','후불탱','decor',DECO,'RG','법당|사찰','불단 뒤에 거는 붉은 바탕의 불화',templePainting()),
 thing('temple-lanterns','연등 줄','decor',DECO,'RG','법당|사찰|템플스테이','나무 보에 매단 색색의 연등',lanternRow(6,2.9)),
 thing('temple-sutra-desk','경전과 목탁이 놓인 서안','coffeetable',TABLE,'RG','법당|사찰|템플스테이','펼친 경전과 목탁이 놓인 낮은 책상',sutraDesk()),
 thing('temple-pad','절 방석','rug','패브릭 · 생활 장식','RG','법당|사찰|템플스테이','절할 때 까는 두툼한 누빔 방석',templePad('#9a5a4a','#d8ab45'),FLAT),
 thing('temple-pad-grey','회색 좌복','rug','패브릭 · 생활 장식','RG','템플스테이|사찰|명상실','앉을 때 까는 회색 누빔 방석',templePad('#a9aca6','#7f8683'),FLAT),
 thing('temple-bedding','바닥에 편 이부자리','bed','침대 · 휴식 가구','RG HT RS','템플스테이|한옥 객실|온돌방','요 · 누빔 이불 · 베개를 편 온돌 잠자리',bedding('#9fb3ad','#c9573f')),
 thing('temple-hanok-door','한옥 창호문','decor',FIX,'RG HT RS','템플스테이|한옥 객실|온돌방','창호지에 띠살을 댄 네 짝 미닫이문',hanokDoor()),
 thing('temple-tea-table','다탁','coffeetable',TABLE,'RG HT RS','템플스테이|다실|온돌방','다관과 찻잔 · 다식이 놓인 낮은 찻상',teaTable()),
 thing('temple-wear','벽에 건 수련복','decor',DECO,'RG','템플스테이|사찰','옷걸이 줄에 건 회색 누빔 조끼',templeWear()),
 thing('cathedral-window-dove','스테인드글라스 창 (비둘기)','decor',DECO,'RG','성당|예배당','뾰족 아치 안에 비둘기를 새긴 색유리 창',stainedWindow('dove')),
 thing('cathedral-window-cross','스테인드글라스 창 (십자)','decor',DECO,'RG','성당|예배당','뾰족 아치 안에 십자를 새긴 색유리 창',stainedWindow('cross')),
 thing('cathedral-altar','제대','decor',FIX,'RG','성당|예배당','흰 제대포 위에 촛대 · 성작 · 경본을 올린 돌 제대와 꽃',massAltar()),
 thing('cathedral-crucifix','십자고상','decor',DECO,'RG','성당|예배당','벽에 거는 큰 십자고상',crucifix()),
 thing('cathedral-marian','성모상','decor',DECO,'RG','성당|예배당','푸른 망토를 두르고 두 손을 모은 성모상',marian()),
];
