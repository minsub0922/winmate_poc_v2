// 소파 · 벤치 · 침대 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

// ── 이 파일의 부품 ──
const R=n=>Math.round(n*1e4)/1e4;
/** x0~x1 을 n 칸으로 나눠 틈(gap)을 두고 놓는다 — make(가운데 x, 폭, 순번) */
const row=(n,x0,x1,gap,make)=>{const w=(x1-x0-gap*(n-1))/n;return Array.from({length:n},(_,i)=>make(R(x0+w/2+i*(w+gap)),R(w),i));};
/** 뒤로 기댄 등쿠션 — 앞면의 아래 모서리가 (y0, z0) 에 온다. lean 은 뒤로 눕는 각(rad) */
const backPad=(x,y0,z0,w,h,t,lean,material='fabric',o={})=>{const s=Math.sin(lean),c=Math.cos(lean);return soft(x,R(y0+h/2*c-t/2*s),R(z0-h/2*s-t/2*c),w,h,t,material,{radius:.06,...o,rotate:[-lean,0,0]});};
/** 구멍이 뚫린 옆모습 — ext 와 같고 holes 도 같은 좌표로 준다 */
const pierced=(axis,profile,holes,depth,material,o={})=>{const mid=i=>{const v=profile.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2;},cu=mid(0),cv=mid(1);return ext(axis,profile,depth,material,{...o,holes:holes.map(h=>h.map(([u,v])=>[R(u-cu),R(v-cv)]))});};
/** 골이 진 누빔의 옆모습 — s0~s1 을 n 골로 나눈 점들 [s, f]. 골 사이 솔기가 d 만큼 들어간다(앞면 · 윗면이 f). flat 이 클수록 골의 배가 평평하다 */
const SEAM=[0,.03,.09,.2,.35,.5,.65,.8,.91,.97,1];
const scallop=(s0,s1,n,f,d=.02,flat=2)=>{const out=[],cw=(s1-s0)/n;for(let i=0;i<n;i++)for(const u of i?SEAM.slice(1):SEAM)out.push([R(s0+(i+u)*cw),R(f-d+d*Math.pow(Math.max(0,1-Math.abs(2*u-1)**flat),1/flat))]);return out;};
/** 담요 — 매트리스 윗면(y)에 z0~z1 을 덮고 양옆과 발치로 drop 만큼 늘어진다. 윗면이 사람이 눕는 면이다(아래 침상은 lie:false) */
const blanket=(w,y,z0,z1,material,{t=.026,drop=.1,crown=0,foot=true,lie=true,...o}={})=>{const zc=R((z0+z1)/2),d=R(z1-z0),yd=R(y+t-.006-drop/2),top=soft(0,R(y+t/2),zc,w,t,d,material,{radius:R(t*.45),...(crown?{crown}:{}),...o});
  return [lie?surface(top):top,...[-1,1].map(s=>box(s*R(w/2-.009),yd,zc,.014,drop,R(d-.03),material,o)),...(foot?[box(0,yd,R(z1-.009),R(w-.03),drop,.014,material,o)]:[])];};
/** 연결 의자의 다리 — 빔 아래 기둥과 앞뒤로 뻗은 발(옆모습 [z, y] 를 x 로 민다) */
const beamLeg=(x,reach,top,material='metal',finish='paint')=>ext('x',[[-reach,0],[-reach,.028],[-.07,.075],[-.04,top],[.04,top],[.07,.075],[reach,.028],[reach,0]],.05,material,{at:x,bevel:.006,finish});
// 연결 의자의 좌판 · 등판 옆모습 [z, y] — 타공 강판(waiting-beam), 쿠션을 받치는 성형 판(waiting-arm-beam)
const PAN=[[-.25,.456],[-.2,.447],[-.05,.442],[.12,.445],[.24,.452],[.285,.44],[.3,.415],[.284,.412],[.268,.424],[.235,.434],[.12,.427],[-.05,.424],[-.2,.429],[-.25,.438]];
const PAN_BACK=[[-.24,.5],[-.232,.6],[-.248,.72],[-.282,.82],[-.3,.82],[-.266,.72],[-.25,.6],[-.258,.5]];
const SHELL=[[-.29,.458],[-.1,.45],[.15,.452],[.29,.455],[.325,.43],[.31,.418],[.28,.437],[.15,.434],[-.1,.432],[-.29,.44]];
const SHELL_BACK=[[-.258,.52],[-.3014,.88],[-.3194,.88],[-.276,.52]];
// 공원 벤치의 주물 옆틀 [z, y] — 앞다리 · 팔걸이 · 뒤로 기운 등 기둥이 한 몸, 팔걸이 아래는 뚫려 있다
const PARK_END=[[.245,0],[.29,0],[.29,.61],[.275,.672],[.25,.685],[-.2245,.685],[-.25,.85],[-.29,.85],[-.24,.44],[-.29,0],[-.245,0],[-.19,.38],[.245,.38]];
const PARK_GAP=[[-.185,.43],[.245,.43],[.245,.64],[-.2175,.64]];
// 예배당 장의자의 마구리 [z, y]
const PEW_END=[[-.29,0],[.29,0],[.29,.62],[.27,.675],[.225,.7],[.06,.7],[-.03,.725],[-.1,.79],[-.14,.87],[-.165,.94],[-.29,.94]];
const PEW='#8a6648',IRON='#39423f',STEEL='#4d5b63',BUNK='#5f6d73',PAINT={finish:'paint'};

export const MODELS={
 // 라운지 소파 2.1 × 0.82 × 0.88
 'sofa':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>cyl(sx*.95,.065,sz*.36,.015,.13,'black',{finish:'paint'}))),
  soft(0,.225,.055,1.78,.19,.71,'fabric',{radius:.035}),soft(0,.475,-.37,1.78,.69,.14,'fabric',{radius:.05}),
  ...[-1,1].map(s=>soft(s*.966,.41,0,.168,.56,.88,'fabric',{radius:.05})),
  ...[-1,1].map(s=>surface(soft(s*.44,.385,.07,.87,.13,.64,'fabric',{radius:.05,crown:.02}))),
  ...[-1,1].map(s=>backPad(s*.44,.44,-.165,.86,.36,.15,.17,'fabric',{crown:.015}))],
 // 라운지 1인 소파 0.85 × 0.86 × 0.85
 'sofa-single':[...[[-.34,-.33],[.34,-.33],[-.34,.33],[.34,.33]].map(([x,z])=>leg(x,z,.12,'wood',{r:.022,foot:.6,tone:-.3,lean:[Math.sign(x)*.015,Math.sign(z)*.015]})),
  soft(0,.24,0,.846,.24,.83,'fabric',{radius:.05}),soft(0,.61,-.375,.846,.5,.1,'fabric',{radius:.05}),
  ...[-1,1].map(s=>soft(s*.345,.44,.03,.16,.4,.78,'fabric',{radius:.075})),
  surface(soft(0,.43,.065,.52,.16,.61,'fabric',{radius:.055,crown:.024})),backPad(0,.5,-.215,.5,.34,.1,.2,'fabric',{radius:.05,crown:.02})],
 // 호텔 3인 소파 2.3 × 0.88 × 0.9
 'sofa-three':[box(0,.045,0,2.14,.09,.76,'wood',{tone:-.4}),soft(0,.24,-.005,1.93,.3,.87,'fabric',{radius:.04}),
  ...[-1,1].map(s=>soft(s*1.058,.42,0,.184,.66,.9,'fabric',{radius:.085})),
  ...row(3,-.96,.96,.008,(x,w)=>surface(soft(x,.4425,.058,w,.115,.656,'fabric',{radius:.045,crown:.022}))),
  ext('y',[...scallop(-.965,.965,9,-.255,.025),[.965,-.425],[-.965,-.425]],.49,'fabric',{at:.63,bevel:.02,rotate:[-.1,0,0]})],
 // 모듈형 라운지 소파 1.65 × 0.79 × 0.84
 'sofa-modular':[...[-1,1].flatMap(s=>[
   ...[[.07,-.36],[.07,.35],[.755,-.36],[.755,.35]].map(([x,z])=>cyl(s*x,.045,z,.02,.09,'black',{finish:'satin'})),
   soft(s*.4125,.21,0,.82,.24,.84,'fabric',{radius:.04}),soft(s*.4125,.56,-.375,.82,.46,.09,'fabric',{radius:.04}),
   surface(soft(s*.4125,.39,.055,.8,.13,.61,'fabric',{radius:.05,crown:.022})),
   backPad(s*.4125,.445,-.22,.78,.33,.11,.15,'fabric',{radius:.05,crown:.018})])],
 // 하이백 집중 소파 1.8 × 1.35 × 0.88 — 앉는 높이 0.46(발이 바닥에 닿는다). 등판과 옆 날개는 그대로 높고, 낮아진 좌판만큼 등쿠션이 아래로 길다
 'sofa-highback':[...[-1,1].flatMap(sx=>[-.27,.34].map(z=>cyl(sx*.73,.0705,z,.016,.141,'black',{finish:'paint'}))),
  soft(0,.22,.035,1.6,.16,.77,'fabric',{radius:.04}),soft(0,.745,-.395,1.6,1.21,.09,'fabric',{radius:.04}),
  ...[-1,1].map(s=>ext('x',[[-.44,.14],[.44,.14],[.44,.95],[.39,1],[.1,1],[-.3,1.35],[-.44,1.35]],.1,'fabric',{at:s*.85,bevel:.042})),
  ...[-1,1].map(s=>surface(soft(s*.4,.37,.06,.79,.14,.64,'fabric',{radius:.055,crown:.02}))),
  ...[-1,1].map(s=>backPad(s*.4,.41,-.24,.78,.66,.12,.1,'fabric',{crown:.015}))],
 // 주거용 카우치 소파 2.4 × 0.84 × 1.5
 'sofa-chaise':[...[[-1.12,-.68],[1.12,-.68],[-1.12,.18],[1.12,.18],[.42,.68],[.93,.68]].map(([x,z])=>leg(x,z,.1,'wood',{r:.024,foot:.65,tone:-.3})),
  soft(0,.22,-.17,2.04,.24,.82,'fabric',{radius:.04}),soft(.6715,.22,.49,.673,.24,.52,'fabric',{radius:.04}),
  soft(0,.47,-.665,2.04,.74,.17,'fabric',{radius:.05}),
  ...[-1,1].map(s=>soft(s*1.104,.41,-.25,.192,.62,1,'fabric',{radius:.07})),
  ...row(3,-1.004,1.004,.008,(x,w,i)=>surface(soft(x,.41,i<2?-.09:.16,w,.14,i<2?.66:1.16,'fabric',{radius:.05,crown:.02}))),
  ...row(3,-1.004,1.004,.012,(x,w)=>backPad(x,.45,-.41,w,.36,.17,.17,'fabric',{crown:.015})),
  pillow(.84,.62,-.28,.32,.32,'cushion',{h:.11,rotate:[-1.2,-.4,0]}),
  soft(.672,.492,.6,.6,.022,.24,'cushion',{radius:.01}),soft(.672,.511,.6,.58,.02,.2,'cushion',{radius:.009,tone:.12})],
 // 카페 부스 소파 1.8 × 1.2 × 0.64 — 앉는 높이 0.46(발이 바닥에 닿는다). 받침 상자를 낮추고 등쿠션을 그만큼 아래로 늘였다
 'sofa-booth':[box(0,.05,0,1.74,.1,.54,'#2f3437',{finish:'matte'}),box(0,.205,.02,1.76,.21,.6,'wood'),box(0,.65,-.3,1.76,1.1,.04,'wood'),
  ...[-1,1].map(s=>ext('x',[[-.32,.1],[.32,.1],[.32,.47],[.28,.5],[-.1,.5],[-.16,.56],[-.18,1.2],[-.32,1.2]],.022,'wood',{at:s*.889,bevel:.004})),
  ...row(3,-.876,.876,.006,(x,w)=>surface(soft(x,.375,.05,w,.13,.48,'fabric',{radius:.04,crown:.02}))),
  ext('y',[...scallop(-.876,.876,10,-.18,.02),[.876,-.28],[-.876,-.28]],.84,'fabric',{at:.75,bevel:.02})],
 // 케어 라운지 소파 1.65 × 0.98 × 0.8
 'sofa-care':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.75,sz*.33,.12,'wood',{r:.026,foot:.75}))),
  soft(0,.24,.045,1.4,.24,.67,'fabric',{radius:.03,finish:'leather'}),soft(0,.55,-.345,1.4,.86,.11,'fabric',{radius:.04,finish:'leather'}),
  ...[-1,1].flatMap(s=>[soft(s*.759,.4,0,.132,.56,.8,'fabric',{radius:.04,finish:'leather'}),slab(s*.759,.705,.005,.14,.05,.79,'wood',{r:.03,bevel:.01})]),
  ...row(2,-.688,.688,.008,(x,w)=>surface(soft(x,.4275,.05,w,.135,.6,'fabric',{radius:.03,crown:.012,finish:'leather'}))),
  ...row(2,-.688,.688,.008,(x,w)=>backPad(x,.47,-.215,w,.46,.1,.14,'fabric',{radius:.035,finish:'leather'}))],
 // 벤치 1.8 × 0.45 × 0.45
 'bench':[surface(slab(0,.4275,0,1.8,.045,.45,'wood',{r:.02,bevel:.008})),
  ...[-1,1].map(s=>tube([[s*.72,.012,-.18],[s*.72,.393,-.18],[s*.72,.393,.18],[s*.72,.012,.18]],.012,'black',{closed:true,bend:.035,finish:'paint'})),
  box(0,.385,0,1.42,.03,.04,'black',{finish:'paint'})],
 // 공공 대기용 연결 의자 1.8 × 0.82 × 0.6
 'waiting-beam':[box(0,.33,0,1.76,.055,.08,'metal'),...[-1,1].map(s=>box(s*.89,.33,0,.02,.06,.085,'black')),...[-1,1].map(s=>beamLeg(s*.66,.26,.305)),
  ...[-.5875,0,.5875].flatMap(x=>[surface(ext('x',PAN,.55,'grille',{at:x})),ext('x',PAN_BACK,.55,'grille',{at:x}),
   box(x,.392,0,.4,.07,.07,'metal'),tube([[x,.335,-.04],[x,.36,-.23],[x,.66,-.272]],.013,'metal',{bend:.06})])],
 // 병원 팔걸이 연결 대기석 1.9 × 0.88 × 0.65
 'waiting-arm-beam':[box(0,.34,0,1.84,.055,.08,'metal'),...[-1,1].map(s=>beamLeg(s*.66,.28,.315)),
  ...[-.59,0,.59].flatMap(x=>[ext('x',SHELL,.555,'body',{at:x}),surface(soft(x,.466,0,.5,.036,.52,'fabric',{radius:.016,crown:.008})),
   ext('x',SHELL_BACK,.555,'body',{at:x}),backPad(x,.55,-.226,.49,.29,.035,.12,'fabric',{radius:.016}),
   box(x,.4,0,.38,.07,.07,'metal'),tube([[x,.345,-.04],[x,.38,-.25],[x,.7,-.3115]],.013,'metal',{bend:.06})]),
  ...[-1,1].flatMap(s=>[tube([[s*.92,.36,-.18],[s*.92,.69,-.23],[s*.92,.69,.26],[s*.92,.36,.2]],.013,'silver',{closed:true,bend:.05,finish:'chrome'}),
   soft(s*.92,.71,.015,.06,.022,.42,'black',{radius:.01,finish:'rubber'})])],
 // 공원 등받이 벤치 1.8 × 0.85 × 0.58
 'park-bench':[...[-1,1].map(s=>pierced('x',PARK_END,[PARK_GAP],.05,IRON,{at:s*.87,bevel:.006,finish:'paint'})),
  ...[.2425,.145,.0475,-.05,-.1475].map(z=>surface(box(0,.4515,z,1.8,.043,.085,'wood'))),
  ...[[.56,-.1927],[.68,-.2113],[.8,-.2299]].map(([y,z])=>box(0,y,z,1.8,.095,.025,'wood',{rotate:[-.1536,0,0]})),
  box(0,.42,.045,.04,.02,.47,IRON,PAINT)],
 // 탈의실 벤치 1.5 × 0.43 × 0.42
 'gym-bench':[...[-.1475,0,.1475].map(z=>surface(slab(0,.414,z,1.5,.032,.125,'wood',{r:.012,bevel:.006}))),
  ...[-1,1].flatMap(s=>[box(s*.6,.012,0,.05,.024,.38,'metal'),box(s*.6,.2,0,.05,.36,.05,'metal'),box(s*.6,.385,0,.05,.026,.4,'metal')]),
  box(0,.36,0,1.15,.03,.04,'metal')],
 // 버스 정류장 쉘터와 벤치 3.4 × 2.48 × 1.51
 'bus-shelter':[...[[-1.55,-.52],[1.55,-.52],[-1.55,.53],[1.55,.53]].map(([x,z])=>box(x,1.2,z,.08,2.4,.08,STEEL,PAINT)),
  ...[-.72,.72].map(z=>box(0,2.44,z,3.4,.08,.07,STEEL,PAINT)),...[-1.665,1.665].map(x=>box(x,2.44,0,.07,.08,1.37,STEEL,PAINT)),
  box(0,2.45,0,3.27,.02,1.38,'glass'),...[-1.55,-.55,.55,1.55].map(x=>box(x,2.42,0,Math.abs(x)>1?.08:.05,.04,1.37,STEEL,PAINT)),box(0,2.39,-.4,2.6,.02,.05,'light'),
  ...[.43,2.17].map(y=>box(0,y,-.52,3.02,.05,.05,STEEL,PAINT)),...[-.503,.503].map(x=>box(x,1.3,-.52,.03,1.69,.04,STEEL,PAINT)),
  ...[[-1.014,.992],[0,.976],[1.014,.992]].map(([x,w])=>box(x,1.3,-.52,w,1.69,.012,'glass')),
  ...[.43,2.17].map(y=>box(1.55,y,.005,.05,.05,.97,STEEL,PAINT)),box(1.55,1.3,.005,.012,1.69,.97,'glass'),
  box(-1.25,1.55,-.49,.52,.92,.03,STEEL,PAINT),box(-1.25,1.55,-.473,.46,.86,.006,'#e9e4d6',{finish:'matte'}),box(-1.25,1.9,-.469,.46,.12,.004,'#2f6f8f',{finish:'matte'}),
  ...[1.3,1.45,1.6].map(y=>box(-1.25,y,-.469,.36,.03,.004,'#9aa5a8',{finish:'matte'})),
  ...[-.065,.08,.225].map(z=>surface(slab(0,.4625,z,2.4,.035,.13,'wood',{r:.012,bevel:.006}))),
  ...[-1.05,0,1.05].flatMap(x=>[box(x,.435,.08,.06,.02,.4,STEEL,PAINT),box(x,.215,.08,.06,.42,.06,STEEL,PAINT),box(x,.01,.08,.1,.02,.3,STEEL,PAINT)])],
 // 등받이가 있는 예배당 장의자 2.21 × 0.94 × 0.58
 'pew-bench':[...[-1,1].map(s=>ext('x',PEW_END,.045,PEW,{at:s*1.0825,bevel:.006,finish:'wood'})),
  ext('x',[[-.2,.39],[.265,.39],[.29,.4],[.29,.42],[.265,.432],[-.2,.432]],2.12,PEW,{finish:'wood'}),
  ...row(3,-1.05,1.05,.006,(x,w)=>surface(soft(x,.4585,.06,w,.053,.4,'#8f5a52',{radius:.02,finish:'fabric'}))),
  box(0,.66,-.2255,2.12,.55,.035,PEW,{rotate:[-.13,0,0],finish:'wood'}),box(0,.925,-.262,2.12,.03,.07,PEW,{finish:'wood',tone:-.1}),
  box(0,.195,.03,.04,.39,.42,PEW,{finish:'wood'}),
  box(0,.56,-.264,2,.014,.052,'#7a5a40',{finish:'wood'}),box(0,.61,-.284,2,.085,.012,'#7a5a40',{finish:'wood'}),
  ...[[-.82,'#5b3a34'],[-.66,'#2f4353'],[-.1,'#5b3a34'],[.35,'#3f4a3c'],[.78,'#2f4353']].map(([x,c])=>box(x,.655,-.262,.14,.18,.03,c,{finish:'matte'}))],
 // 등받이 없는 쿠션 벤치 1.6 × 0.44 × 0.5
 'bench-upholstered':[surface(soft(0,.37,0,1.6,.13,.5,'fabric',{radius:.04,crown:.012})),box(0,.29,0,1.52,.035,.44,'wood',{tone:-.1}),
  ...[-.68,.68].flatMap(x=>[-.17,.17].map(z=>leg(x,z,.275,'wood',{r:.022,foot:.65,lean:[Math.sign(x)*.02,Math.sign(z)*.02],tone:-.1})))],
 // 호텔 더블 베드 1.65 × 0.95 × 2.1
 'bed':[...[[-.74,-.93],[.74,-.93],[-.74,.95],[.74,.95]].map(([x,z])=>leg(x,z,.14,'wood',{r:.028,foot:.6,tone:-.15,lean:[Math.sign(x)*.012,Math.sign(z)*.012]})),
  box(0,.21,.045,1.65,.14,2.01,'wood',{cornerRadius:.02}),
  ext('x',[...scallop(.25,.95,4,-.95,.02,2.5).map(([y,z])=>[z,y]),[-1.05,.95],[-1.05,.25]],1.65,'fabric',{bevel:.02}),
  soft(0,.385,.05,1.58,.23,1.96,'linen',{radius:.06}),
  ...blanket(1.63,.497,-.3,1.045,'cushion',{t:.05,drop:.14,crown:.014,tone:.3}),soft(0,.522,-.4,1.62,.046,.22,'linen',{radius:.022,crown:.006}),
  ...[-.4,.4].map(x=>pillow(x,.555,-.72,.68,.42,'linen',{h:.11})),
  soft(0,.566,.82,1.5,.026,.36,'fabric',{radius:.011,crown:.006})],
 // 의료용 베드 1.05 × 1.1 × 2.15
 'hospitalbed':[...[[-.4,-.82],[.4,-.82],[-.4,.82],[.4,.82]].flatMap(([x,z])=>[cyl(x,.0625,z,.0625,.04,'#4b5357',{rotate:[0,0,Math.PI/2],finish:'rubber'}),cyl(x,.0625,z,.03,.046,'silver',{rotate:[0,0,Math.PI/2],finish:'steel'}),cyl(x,.16,z,.02,.08,'silver',{finish:'steel'})]),
  ...[-.4,.4].map(x=>box(x,.215,0,.06,.05,1.74,'metal')),...[-.5,.5].flatMap(z=>[box(0,.215,z,.74,.046,.1,'metal'),box(0,.32,z,.2,.17,.12,'silver',{finish:'steel'})]),box(0,.43,0,1,.05,2.06,'metal'),
  surface(soft(0,.5313,.275,.9,.1525,1.31,'linen',{radius:.04})),soft(0,.5775,-.659,.9,.1525,.57,'linen',{radius:.04,rotate:[.18,0,0]}),
  soft(0,.62,.72,.86,.025,.34,'#b9d0d6',{radius:.01,finish:'fabric'}),
  ext('z',roundRect(1.05,.66,.07,0,.77),.05,'body',{at:-1.05,bevel:.012}),box(0,.84,-1.0235,.8,.32,.003,'wood'),
  ext('z',roundRect(1.05,.45,.07,0,.665),.05,'body',{at:1.05,bevel:.012}),box(0,.68,1.0765,.8,.26,.003,'wood'),
  ...[-1,1].flatMap(s=>[pierced('x',roundRect(.72,.4,.09,-.52,.64),[roundRect(.24,.12,.055,-.69,.69),roundRect(.24,.12,.055,-.35,.69)],.025,'body',{at:s*.5125,bevel:.008}),
   pierced('x',roundRect(.6,.34,.09,.33,.61),[roundRect(.19,.1,.045,.19,.65),roundRect(.19,.1,.045,.47,.65)],.025,'body',{at:s*.5125,bevel:.008})])],
 // 기숙사 싱글 침대 1 × 0.9 × 2.05
 'bed-single':[...[-1,1].flatMap(s=>[box(s*.4775,.45,-1.0025,.045,.9,.045,'wood'),box(s*.4775,.21,1.0025,.045,.42,.045,'wood'),box(s*.4775,.3,0,.024,.16,1.96,'wood')]),
  box(0,.61,-1.0025,.91,.46,.022,'wood',{tone:.06}),box(0,.87,-1.0025,.91,.05,.035,'wood'),box(0,.3,1.0025,.91,.16,.022,'wood'),box(0,.33,0,.93,.02,1.96,'wood',{tone:-.1}),
  soft(0,.415,0,.92,.15,1.94,'linen',{radius:.05}),
  ...blanket(.96,.489,-.295,.985,'cushion',{t:.034,crown:.012,tone:.3}),soft(0,.504,-.36,.94,.03,.14,'linen',{radius:.013}),
  pillow(0,.535,-.73,.6,.4,'linen',{h:.095})],
 // 호텔 트윈용 싱글 베드 1.1 × 1 × 2.05
 'bed-twin':[...[[-.47,-.9],[.47,-.9],[-.47,.93],[.47,.93]].map(([x,z])=>box(x,.03,z,.07,.06,.07,'#3d4447')),box(0,.17,.02,1.08,.22,2.01,'wood',{cornerRadius:.02}),
  box(0,.5,-1.005,1.1,1,.04,'wood',{tone:-.05}),ext('y',[...scallop(-.5,.5,3,-.938,.014,3),[.5,-.99],[-.5,-.99]],.6,'fabric',{at:.66,bevel:.014}),
  soft(0,.405,.03,1.04,.25,1.92,'linen',{radius:.07}),
  surface(soft(0,.553,.36,1.07,.05,1.3,'linen',{radius:.025,crown:.016,belly:.008})),soft(0,.553,-.36,1.07,.046,.16,'linen',{radius:.022,crown:.006}),
  pillow(0,.585,-.7,.7,.42,'linen',{h:.11}),soft(0,.596,.78,1.08,.03,.36,'fabric',{radius:.013,crown:.008})],
 // 호텔 킹 베드 1.9 × 1.05 × 2.15
 'bed-king':[box(0,.17,.04,1.86,.22,2.05,'wood',{cornerRadius:.02}),...[[-.85,-.9],[.85,-.9],[-.85,.98],[.85,.98]].map(([x,z])=>box(x,.03,z,.07,.06,.07,'#3d4447')),
  ext('y',[...scallop(-.95,.95,6,-.985,.018,3),[.95,-1.075],[-.95,-1.075]],.9,'fabric',{at:.6,bevel:.02}),
  soft(0,.41,.05,1.8,.26,2.0,'linen',{radius:.07}),
  surface(soft(0,.555,.36,1.84,.07,1.42,'linen',{radius:.035,crown:.02,belly:.01})),soft(0,.575,-.33,1.84,.06,.2,'linen',{radius:.03,crown:.008}),
  ...[-.45,.45].map(x=>pillow(x,.6,-.72,.72,.44,'linen',{h:.12})),
  soft(0,.585,.82,1.854,.04,.42,'fabric',{radius:.02,crown:.014})],
 // 생활관 이층 침대 1.05 × 1.8 × 2.1
 'bed-bunk':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>box(sx*.4925,.9,sz*1.0125,.065,1.8,.075,'wood'))),
  ...[-1,1].flatMap(sz=>[.64,.8,1.62,1.75].map(y=>box(0,y,sz*1.02,.92,.07,.022,'wood',{tone:.05}))),
  ...[.3,1.3].flatMap(y=>[...[-1,1].map(s=>box(s*.5,y+.08,0,.025,.16,1.95,'wood')),...[-1,1].map(s=>box(0,y+.08,s*1.02,.92,.16,.022,'wood')),
   box(0,y+.07,0,.98,.02,1.94,'wood',{tone:-.1}),soft(0,y+.15,0,.93,.14,1.93,'linen',{radius:.04})]),
  soft(0,.534,.3,.95,.028,1.3,'cushion',{radius:.012,tone:.3}),surface(soft(0,1.534,.3,.95,.028,1.3,'cushion',{radius:.012,tone:.3})),
  ...[.565,1.565].map(y=>pillow(0,y,-.74,.56,.36,'linen',{h:.09})),
  box(.5,1.66,-.27,.022,.09,1.4,'wood'),box(.5,1.56,.412,.026,.2,.04,'wood'),
  box(.5,.7275,.5,.03,1.455,.045,'wood'),...[.68,.9,1.12].map(y=>box(.5,y,.74,.02,.032,.47,'wood'))],
 // 요양용 수동 침상 1.05 × 1.05 × 2.12
 'bed-care':[...[[-.43,-.9],[.43,-.9],[-.43,.9],[.43,.9]].flatMap(([x,z])=>[...castor(x,z,{r:.04}),cyl(x,.225,z,.018,.27,'silver',{finish:'steel'})]),
  box(0,.385,0,1.02,.05,2.04,'metal'),
  pierced('z',roundRect(1.05,.73,.06,0,.685),[roundRect(.3,.05,.025,0,.95)],.04,'wood',{at:-1.04,bevel:.008}),
  pierced('z',roundRect(1.05,.4,.06,0,.6),[roundRect(.3,.05,.025,0,.72)],.04,'wood',{at:1.04,bevel:.008}),
  soft(0,.495,0,.95,.17,1.98,'linen',{radius:.045}),
  ...blanket(.99,.578,-.36,.998,'cushion',{t:.027,crown:.012,tone:.3}),soft(0,.592,-.44,.97,.03,.16,'linen',{radius:.013}),
  pillow(0,.63,-.74,.6,.38,'linen',{h:.1}),
  ...[-1,1].flatMap(s=>[tube([[s*.512,.385,-.78],[s*.512,.84,-.78],[s*.512,.84,.42],[s*.512,.385,.42]],.012,'silver',{bend:.06,finish:'chrome'}),tube([[s*.512,.7,-.78],[s*.512,.7,.42]],.01,'silver',{finish:'chrome'}),
   tube([[s*.22,.372,1],[s*.22,.372,1.058],[s*.22,.3,1.058],[s*.28,.3,1.058]],.009,'silver',{bend:.015,finish:'chrome'}),cyl(s*.3,.3,1.058,.013,.05,'black',{rotate:[0,0,Math.PI/2],finish:'rubber'})])],
 // 휴게용 데이베드 0.9 × 0.82 × 1.9
 'bed-day':[...[[-.39,-.86],[.39,-.86],[-.39,.88],[.39,.88]].map(([x,z])=>leg(x,z,.24,'wood',{r:.024,foot:.62,lean:[Math.sign(x)*.02,Math.sign(z)*.025]})),
  box(0,.275,.02,.88,.07,1.84,'wood',{cornerRadius:.015}),soft(0,.562,-.885,.9,.51,.09,'fabric',{radius:.04,rotate:[-.1,0,0]}),
  surface(ext('x',[...scallop(-.81,.935,6,.48,.012,4),[.935,.31],[-.81,.31]],.86,'fabric',{bevel:.03})),
  pillow(0,.52,-.61,.58,.36,'linen',{h:.09}),soft(0,.492,.72,.8,.024,.3,'cushion',{radius:.01,crown:.005})],
 // 수술대 1.285 × 0.95 × 2
 'operating-table':[ext('y',roundRect(.7,1,.12),.09,'#6c777c',{at:.045,bevel:.012,finish:'paint'}),ext('y',roundRect(.46,.62,.08),.04,'#5d686d',{at:.11,bevel:.008,finish:'paint'}),
  box(0,.33,0,.26,.4,.3,'#aeb9bd',{cornerRadius:.04,finish:'steel'}),box(0,.66,0,.2,.27,.24,'silver',{cornerRadius:.03,finish:'steel'}),
  box(0,.815,.16,.56,.05,1.68,'#aeb9bd',{finish:'steel'}),box(0,.815,-.84,.36,.05,.32,'#aeb9bd',{finish:'steel'}),...[-1,1].map(s=>box(s*.286,.815,0,.012,.028,1.7,'silver',{finish:'chrome'})),
  ...[[-.84,.4,.3],[-.4,.56,.52],[.07,.56,.38],[.6375,.56,.715]].map(([z,w,d])=>soft(0,.885,z,w,.09,d,'#3f5b63',{radius:.03,finish:'leather'})),
  surface(soft(0,.94,.3,.62,.02,1.1,'#c9e0dc',{radius:.008,finish:'fabric'})),...[-1,1].map(s=>box(s*.309,.895,.3,.006,.09,1.08,'#c9e0dc',{finish:'fabric'})),
  ...[-1,1].flatMap(s=>[soft(s*.438,.895,-.42,.4,.045,.13,'#3f5b63',{radius:.02,finish:'leather',rotate:[0,s*.35,0]}),box(s*.3,.85,-.38,.05,.04,.08,'silver',{finish:'steel'})]),
  tube([[.1,.1,.35],[.4,.06,.35]],.012,'silver',{finish:'chrome'}),box(.43,.055,.35,.09,.015,.07,'#30383b',{finish:'rubber'})],
 // 수건이 놓인 마사지·치료 베드 0.74 × 0.8 × 1.9
 'massage-bed':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.3,sz*.8,.6,'wood',{r:.024,foot:1,sides:4}))),
  ...[-1,1].flatMap(s=>[box(0,.56,s*.8,.56,.07,.03,'wood'),box(s*.3,.56,0,.03,.07,1.57,'wood')]),slab(0,.3,0,.62,.022,1.62,'wood',{r:.03}),
  box(0,.6,0,.72,.02,1.88,'wood',{tone:-.1}),soft(0,.655,0,.74,.09,1.9,'#e9e4d6',{radius:.035,finish:'leather'}),
  surface(soft(0,.7075,-.05,.66,.015,1,'#c9e0dc',{radius:.006,finish:'fabric',objectType:'towel'})),
  cyl(0,.755,-.875,.055,.36,'#c9e0dc',{rotate:[0,0,Math.PI/2],finish:'fabric',objectType:'towel'}),cyl(0,.755,-.762,.055,.36,'#f7f4ec',{rotate:[0,0,Math.PI/2],finish:'fabric',objectType:'towel'}),
  soft(0,.7175,.78,.36,.035,.26,'#f7f4ec',{radius:.015,finish:'fabric'})],
 // 철제 이층 침대 0.985 × 1.9 × 2.045
 'bed-bunk-steel':[...[-1,1].map(s=>tube([[-.47,0,s],[-.47,1.8775,s],[.47,1.8775,s],[.47,0,s]],.0225,BUNK,{bend:.09,finish:'paint'})),
  ...[-1,1].flatMap(s=>[.66,1.66].map(y=>tube([[-.47,y,s],[.47,y,s]],.014,BUNK,PAINT))),
  ...[.36,1.36].flatMap(y=>[...[-1,1].map(s=>box(s*.4625,y,0,.03,.06,1.96,BUNK,PAINT)),...[-1,1].map(s=>box(0,y,s*.985,.9,.06,.03,BUNK,PAINT)),
   box(0,y+.024,0,.9,.012,1.94,'#56636a',{finish:'paint'}),soft(0,y+.1,0,.89,.14,1.93,'linen',{radius:.035}),
   soft(0,y+.18,-.44,.89,.022,.1,'linen',{radius:.009}),pillow(0,y+.212,-.78,.5,.3,'linen',{h:.085})]),
  ...blanket(.91,.529,-.4,.962,'#8fa089',{t:.024,drop:.08,finish:'fabric',lie:false}),...blanket(.91,1.529,-.4,.962,'#7d8f76',{t:.024,drop:.08,finish:'fabric'}),
  tube([[.47,1.39,-.78],[.47,1.76,-.78],[.47,1.76,.42],[.47,1.39,.42]],.013,BUNK,{bend:.06,finish:'paint'}),tube([[.47,1.6,-.78],[.47,1.6,.42]],.011,BUNK,PAINT),
  tube([[.47,0,.6],[.47,1.39,.6]],.013,BUNK,PAINT),...[.62,.9,1.18].map(y=>tube([[.47,y,.6],[.47,y,.98]],.011,BUNK,PAINT))],
};
