// 제조 · 물류 · 건설 · 농업 · 중공업 현장의 장비 (plans/industry.js) — 로봇 셀 · 차체 라인 · 식품 라인 · 무균 충전기 · 배양기 · 분류기 · 비계 · 온실 · 선체 블록 · 천장 크레인
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,slab,disc,castor,handle,fronts,leaf,surface} from '../furniture-kit.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,PI=Math.PI,FIX='공간 구획 · 비품',CART='수납 · 진열 · 운반',DESK='책상 · 테이블',PROP='책 · 문구 · 데스크 소품',RUG='러그 · 바닥 매트';
const INOX='#c8d0d3',DARK='#2f373c',FRAME='#6c777c',YELLOW='#e3b62f',ORANGE='#e8762c',P={finish:'paint'},S={finish:'steel'},FACE=[PI/2,0,0],SIDE=[0,0,PI/2];
/** 각진 막대 — 모서리를 굴리지 않은 값싼 상자 */
const bar=(x,y,z,w,h,d,material=FRAME,o={})=>({shape:'cylinder',position:[R(x),R(y),R(z)],size:[R(w/2),R(h),R(d/2)],sides:4,material,...o});
/** 곧은 봉 */
const rod=(a,b,r,material=INOX,o={})=>tube([a.map(R),b.map(R)],r,material,o);
/** 부품 묶음을 옮긴다 */
const move=(parts,dx=0,dy=0,dz=0)=>parts.flat().map(p=>({...p,position:[R(p.position[0]+dx),R(p.position[1]+dy),R(p.position[2]+dz)]}));
/** 정해 둔 순서로 되풀이하는 값 */
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
/** 두 원을 감싸는 옆모습 — 로봇 팔처럼 양 끝이 둥근 링크 */
function link([au,av],ra,[bu,bv],rb,n=7){
 const d=Math.hypot(bu-au,bv-av),a=Math.atan2(bv-av,bu-au),t=Math.acos((ra-rb)/d),out=[];
 for(let i=0;i<=n;i++){const q=a+t+(2*PI-2*t)*i/n;out.push([R(au+Math.cos(q)*ra),R(av+Math.sin(q)*ra)]);}
 for(let i=0;i<=n;i++){const q=a-t+2*t*i/n;out.push([R(bu+Math.cos(q)*rb),R(bv+Math.sin(q)*rb)]);}
 return out;
}
/** 구멍이 뚫린 판 — ext 와 같되 holes(같은 좌표의 다각형들)를 뚫는다 */
const extH=(axis,profile,holes,depth,material,o={})=>{const u=profile.map(p=>p[0]),v=profile.map(p=>p[1]),cu=(Math.min(...u)+Math.max(...u))/2,cv=(Math.min(...v)+Math.max(...v))/2;
 return {...ext(axis,profile,depth,material,o),holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))};};
/** 벨트 컨베이어 — 길이 w · 폭 d · 벨트 윗면 y. 다리 사이가 비어 있다 */
function conveyor(w,d,y,{belt='#39434a',frame=INOX,legs=3,rail=.05}={}){
 return [ext('z',roundRect(w-.03,.08,.04,0,y-.04),d-.09,belt,{at:0,finish:'rubber'}),...[-1,1].map(s=>bar(0,y-.035+rail/2,s*(d/2-.02),w,.11+rail,.04,frame,S)),
  ...Array.from({length:legs},(_,i)=>-w/2+.18+(w-.36)*i/(legs-1)).flatMap(x=>[...[-1,1].map(s=>bar(x,(y-.08)/2,s*(d/2-.05),.045,y-.08,.045,frame,S)),bar(x,.22,0,.035,.035,d-.12,frame,S)])];
}
/** 신호등 기둥 — 빨강 · 노랑 · 초록 */
const beacon=(x,y,z,k=1)=>[cyl(x,R(y+.05*k),z,.014,.1*k,INOX),...['#5fae62','#e3b62f','#d4483b'].map((m,i)=>cyl(x,R(y+(.13+i*.075)*k),z,.04*k,.07*k,m,{finish:'glow'}))];
/** 조작 화면이 달린 상자 — 앞이 +Z */
const panelBox=(x,y,z,w,h,d,body='#dfe4e5')=>[box(x,y,z,w,h,d,body,{...P,cornerRadius:.012}),box(x,R(y+h*.14),R(z+d/2+.003),R(w*.74),R(h*.48),.006,'#123a52',{finish:'gloss'}),box(R(x-w*.12),R(y+h*.22),R(z+d/2+.007),R(w*.34),R(h*.06),.003,'#7fd0c0',{finish:'glow'}),box(R(x+w*.06),R(y+h*.08),R(z+d/2+.007),R(w*.5),R(h*.05),.003,'#8fc3e6',{finish:'glow'}),
 ...['#5fae62','#e3b62f','#d4483b'].map((m,i)=>cyl(R(x-w*.22+i*w*.22),R(y-h*.3),R(z+d/2+.006),R(Math.min(.028,w*.07)),.02,m,{rotate:FACE,finish:'gloss'}))];

// ── 로봇 자동화 셀 ──
/** 로봇이 쥐고 있는 부품 — 플랜지가 달린 알루미늄 하우징. 가운데 밑면이 (x, y, z) */
const housing=(x,y,z,k=1,m='#cfd6d9')=>[cyl(x,R(y+.03*k),z,.2*k,.06*k,m,S),cyl(x,R(y+.13*k),z,.145*k,.16*k,m,{finish:'chrome'}),cyl(x,R(y+.216*k),z,.085*k,.014*k,'#39434a'),...[0,1,2,3].map(i=>{const a=i/4*PI*2+PI/4;return cyl(R(x+Math.cos(a)*.168*k),R(y+.068*k),R(z+Math.sin(a)*.168*k),.022*k,.03*k,'#4f5a60');})];
/** 여섯 축 로봇 팔 — 바닥에 볼트로 세운 받침, 앞(+Z)으로 뻗어 하우징을 내려 쥔다 */
const robotArm=()=>[box(0,.012,0,.78,.024,.78,'#4a555b',P),lathe(0,0,0,[[0,.024],[.33,.024],[.33,.07],[.27,.14],[.24,.34],[.29,.37],[.29,.44],[0,.44]],DARK,P),
 ext('x',[[-.3,.44],[.27,.44],[.39,.7],[.4,.86],[.3,1.0],[.08,.98],[-.08,.8],[-.3,.72]],.46,ORANGE,{...P,bevel:.02}),cyl(0,.84,.2,.2,.56,DARK,{rotate:SIDE,finish:'satin'}),cyl(0,.84,.2,.13,.6,'#5b666c',{rotate:SIDE,...S}),cyl(-.02,.84,-.2,.11,.26,DARK,{rotate:SIDE}),
 ext('x',link([.2,.84],.17,[-.1,1.82],.15),.2,ORANGE,{...P,bevel:.02}),cyl(0,1.82,-.1,.17,.44,DARK,{rotate:SIDE,finish:'satin'}),cyl(0,1.82,-.1,.11,.48,'#5b666c',{rotate:SIDE,...S}),
 ext('x',link([-.12,1.88],.16,[1.0,1.72],.085),.22,ORANGE,{...P,bevel:.02}),...[-.09,.09].map(x=>cyl(x,1.9,-.36,.06,.24,DARK,{rotate:FACE,finish:'satin'})),
 cyl(0,1.72,1.03,.1,.26,DARK,{rotate:SIDE,finish:'satin'}),cyl(0,1.56,1.03,.07,.2,'#8d989d',S),box(0,1.44,1.03,.44,.06,.16,DARK,{finish:'satin',cornerRadius:.012}),...[-1,1].flatMap(s=>[bar(s*.2,1.3,1.03,.035,.26,.1,'#9aa5aa',S),bar(s*.165,1.19,1.03,.04,.05,.09,DARK)]),
 ...housing(0,1.13,1.03,.86),tube([[.13,.42,-.3],[.2,.9,-.26],[.2,1.5,-.24],[.17,2.06,-.16],[.15,2.0,.5],[.12,1.86,.98]],.026,'#22282c',{finish:'rubber',bend:.2})];
/** 안전 펜스 한 칸 — 노란 기둥 사이의 철망. w 폭 */
const cellFence=(w=1.3,h=1.5)=>[...[-1,1].flatMap(s=>[bar(s*(w/2-.025),h/2,0,.05,h,.05,YELLOW,P),bar(s*(w/2-.055),.008,0,.11,.016,.13,YELLOW,P)]),...[.16,h-.05].map(y=>bar(0,y,0,w-.08,.035,.03,DARK,P)),
 ...Array.from({length:Math.round((w-.1)/.17)-1},(_,i)=>bar(-w/2+.05+(w-.1)/Math.round((w-.1)/.17)*(i+1),(h+.11)/2,0,.008,h-.21,.008,'#59646a')),...Array.from({length:Math.round((h-.21)/.17)-1},(_,i)=>bar(0,.16+(h-.21)/Math.round((h-.21)/.17)*(i+1),0,w-.1,.008,.008,'#59646a'))];
/** 로봇과 그 앞의 벨트 한 도막 — 로봇은 벨트 뒤에 서서 지나가는 하우징 하나를 집어 올린다. 양옆으로 partBelt 를 잇는다 */
const robotStation=()=>[...move(robotArm(),0,0,-1.0),...move(conveyor(.9,.62,.82,{legs:2}),0,0,.03)];
/** 부품 벨트 — 하우징 셋이 줄지어 지나간다 */
const partBelt=(lamp)=>[...conveyor(1.4,.62,.82,{legs:2}),...[-.46,.02,.5].flatMap(x=>housing(x,.822,0,.88)),...(lamp?beacon(.62,.9,-.27,.9):[])];
/** 셀 바닥 — 노란 띠를 두른 위험 구역 */
const cellFloor=(w=4.2,d=2.95)=>[box(0,.003,0,w,.006,d,'#7f8b92',{finish:'matte'}),...[-1,1].flatMap(s=>[box(0,.0075,s*(d/2-.05),w,.003,.1,YELLOW,{finish:'matte'}),box(s*(w/2-.05),.0075,0,.1,.003,d-.2,YELLOW,{finish:'matte'})])];
/** 로봇 조작반 — 비상 정지와 티칭 화면을 단 스탠드 */
const robotConsole=()=>[box(0,.012,0,.46,.024,.36,FRAME,P),bar(0,.5,-.04,.12,.96,.12,FRAME,P),box(0,.55,-.04,.34,.5,.2,'#dfe4e5',{...P,cornerRadius:.012}),box(0,1.12,.02,.52,.36,.07,DARK,{finish:'satin',rotate:[-.5,0,0],cornerRadius:.015}),box(-.05,1.135,.052,.34,.25,.01,'#17506e',{finish:'glow',rotate:[-.5,0,0]}),box(-.11,1.155,.066,.14,.05,.006,'#9fe0cf',{finish:'glow',rotate:[-.5,0,0]}),cyl(.19,1.16,.06,.035,.03,'#d4483b',{rotate:[PI/2-.5,0,0],finish:'gloss'}),cyl(.19,1.07,.105,.022,.02,'#5fae62',{rotate:[PI/2-.5,0,0],finish:'gloss'})];

// ── 완성차 조립 라인 — 문을 달기 전의 차체가 걸이에 매달려 지나간다. 앞이 +Z ──
const BODY_SIDE=[[-1.9,.2],[-1.68,.16],...arc(-1.28,.12,.37,178,2,9),[-.86,.0],[.88,.0],...arc(1.27,.12,.37,178,2,9),[1.68,.18],[1.94,.22],[2.03,.42],[1.99,.66],[1.72,.76],[1.02,.88],[.34,1.36],[.05,1.44],[-.5,1.48],[-1.2,1.44],[-1.66,1.3],[-1.93,.92],[-2.02,.62],[-1.99,.3]];
const DOOR_FRONT=[[.8,.36],[.9,.84],[.33,1.29],[.04,1.36],[-.3,1.38],[-.3,.12],[.74,.12]],DOOR_REAR=[[-.42,.12],[-.42,1.38],[-1.12,1.34],[-1.2,1.2],[-1.13,.94],[-1.0,.6],[-.84,.46],[-.8,.12]],GLASS_QUARTER=[[-1.3,1.3],[-1.58,1.2],[-1.74,.98],[-1.3,.98]];
/** 도장을 마친 차체 — 문 · 앞유리 · 바퀴가 아직 없다. 좌석과 계기판은 들어갔다 */
function carShell(color){
 const G={finish:'gloss'},out=[...[-1,1].map(s=>extH('x',BODY_SIDE,[DOOR_FRONT,DOOR_REAR,GLASS_QUARTER],.07,color,{...G,at:s*.85})),
  ext('x',[[-1.2,1.44],[-.5,1.48],[.05,1.44],[.05,1.41],[-.5,1.45],[-1.2,1.41]],1.66,color,G),ext('x',[[1.0,.86],[1.72,.75],[1.98,.65],[1.97,.62],[1.72,.71],[1.0,.82]],1.66,color,{...G,crease:20}),ext('x',[[-1.93,.92],[-2.02,.62],[-1.99,.3],[-1.93,.3],[-1.96,.62],[-1.87,.92]],1.66,color,G),
  box(0,.44,1.98,1.64,.42,.1,color,{...G,cornerRadius:.04}),box(0,.4,2.034,.9,.2,.012,'#1d2327',{finish:'satin',cornerRadius:.03}),...[-1,1].map(s=>box(s*.62,.56,2.02,.34,.13,.05,'#f2f5f4',{finish:'gloss',cornerRadius:.03})),
  box(0,.07,-.1,1.62,.06,3.5,'#7e898e',P),box(0,.8,.98,1.6,.16,.12,'#3b454b',{finish:'matte'}),box(0,.76,.76,1.5,.2,.34,'#2f383d',{finish:'satin',cornerRadius:.05})];
 for(const s of [-1,1]){out.push(soft(s*.4,.42,.16,.5,.2,.5,'#4a5359',{radius:.05,finish:'leather'}),soft(s*.4,.78,-.1,.48,.6,.16,'#4a5359',{radius:.06,finish:'leather',rotate:[-.18,0,0]}),soft(s*.4,1.14,-.17,.26,.16,.1,'#3d464b',{radius:.04,finish:'leather'}));
  for(const z of [-1.28,1.27])out.push(ext('x',arc(z,.1,.34,0,180,10),.3,'#20272b',{at:s*.62,finish:'matte'}),cyl(s*.79,.12,z,.15,.03,'#c3cbce',{rotate:SIDE,finish:'chrome'}),cyl(s*.81,.12,z,.055,.05,'#6d787d',{rotate:SIDE,...S}));}
 out.push(soft(0,.42,-.78,1.4,.2,.5,'#4a5359',{radius:.05,finish:'leather'}),soft(0,.76,-1.06,1.4,.56,.16,'#4a5359',{radius:.06,finish:'leather',rotate:[-.22,0,0]}),tube(arc(.4,.92,.16,0,340,10).map(([x,y])=>[x,y,.56]),.016,'#20272b',{closed:true,finish:'rubber'}));
 return out;
}
/** 차체 걸이 — 양옆으로 내려온 팔이 문턱을 받친다 */
const carHanger=()=>[...[-1.02,1.0].flatMap(z=>[tube([[-.8,.04,z],[-1.04,.04,z],[-1.04,1.66,z],[1.04,1.66,z],[1.04,.04,z],[.8,.04,z]],.04,YELLOW,{...P,bend:.18})]),bar(0,1.74,0,.12,.1,2.5,YELLOW,P),...[-.8,.8].map(z=>bar(0,1.85,z,.1,.12,.22,DARK,P))];
const carOnHanger=()=>[...move(carShell('#3a6ea5'),0,.09),...carHanger()];
/** 벽의 문틀에서 나오는 다음 차체의 앞머리 — 뒤(−Z)가 벽에 닿는다 */
function carNose(color='#d7dcde'){
 const G={finish:'gloss'},cut=.78,keep=p=>p.position[2]>cut,side=[[cut,.0],[.88,.0],...arc(1.27,.12,.37,178,2,9),[1.68,.18],[1.94,.22],[2.03,.42],[1.99,.66],[1.72,.76],[1.02,.88],[cut,1.06]];
 return move([...[-1,1].map(s=>ext('x',side,.07,color,{...G,at:s*.85})),...carShell(color).filter(p=>keep(p)&&p.shape!=='extrude'),ext('x',[[1.0,.86],[1.72,.75],[1.98,.65],[1.97,.62],[1.72,.71],[1.0,.82]],1.66,color,{...G,crease:20}),box(0,.07,1.35,1.62,.06,1.1,'#7e898e',P),
  tube([[-.8,-.05,1.0],[-1.04,-.05,1.0],[-1.04,1.57,1.0],[1.04,1.57,1.0],[1.04,-.05,1.0],[.8,-.05,1.0]],.04,YELLOW,{...P,bend:.18}),bar(0,1.65,1.16,.12,.1,.76,YELLOW,P),bar(0,1.76,1.2,.1,.12,.22,DARK,P)],0,.09,-1.41);
}
/** 도장 부스에서 나오는 문틀 — 왼쪽 벽에 건다 */
const linePortal=()=>[box(0,1.09,0,2.5,2.18,.05,'#8d989d',P),box(0,1.02,.028,2.2,2.04,.006,'#1d262b',{finish:'matte'}),...Array.from({length:12},(_,i)=>bar(-1.0+i*.182,1.2,.036,.165,1.68,.008,i%2?'#6fa3b8':'#86b5c6',{finish:'satin'})),...[-1,1].map(s=>bar(s*1.17,1.09,.03,.1,2.1,.02,YELLOW,P)),bar(0,2.12,.03,2.44,.1,.02,YELLOW,P)];
/** 머리 위 이송 레일 — 천장에 단 노란 빔 */
const overheadRail=(w=6.7)=>[bar(0,.165,0,w,.05,.22,YELLOW,P),bar(0,.095,0,w,.1,.05,YELLOW,P),bar(0,.025,0,w,.05,.2,YELLOW,P),...Array.from({length:9},(_,i)=>bar(-w/2+.4+i*(w-.8)/8,.095,.06,.03,.1,.07,DARK))];
/** 문짝 걸이대 — 차체와 같은 색의 문 세 장. 안쪽 내장판이 앞(+X)을 본다 */
const doorRack=(color='#3a6ea5')=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.6,sz*.38,{r:.045}))),box(0,.13,0,1.36,.05,.96,FRAME,P),...[-1,1].map(s=>tube([[-.62,.15,s*.44],[-.62,1.42,s*.44],[.62,1.42,s*.44],[.62,.15,s*.44]],.028,YELLOW,{...P,bend:.1})),
 ...[-.42,-.02,.38].flatMap(x=>[{...extH('x',[[-.36,.24],[.3,.24],[.35,.78],[.14,1.2],[-.34,1.28],[-.4,.72]],[[[-.29,.84],[.26,.84],[.09,1.13],[-.27,1.2]]],.06,color,{at:x,finish:'gloss'})},ext('x',[[-.33,.29],[.27,.29],[.31,.76],[-.36,.74]],.02,'#3a4349',{at:R(x+.038),finish:'satin'}),box(R(x+.062),.58,-.04,.04,.06,.4,'#59646a',{finish:'satin',cornerRadius:.015}),box(R(x+.055),.68,-.26,.02,.03,.1,'#cbd2d5',{finish:'chrome'})])];
/** 휠이 끼워진 타이어 — 가운데 (x, y, z), 휠이 앞(+Z)을 본다 */
const tyre=(x,y,z,r=.3,w=.2)=>[cyl(x,y,z,r,w,'#262b2e',{rotate:FACE,finish:'rubber'}),cyl(x,y,R(z+w/2+.003),R(r*.68),.012,'#cbd2d5',{rotate:FACE,finish:'chrome'}),...[0,1,2,3,4].map(i=>{const a=i/5*PI*2+.3;return cyl(R(x+Math.cos(a)*r*.42),R(y+Math.sin(a)*r*.42),R(z+w/2+.011),R(r*.13),.008,'#4a555b',{rotate:FACE,sides:8});}),cyl(x,y,R(z+w/2+.014),R(r*.16),.016,'#59646a',{rotate:FACE,sides:12})];
/** 타이어 공급대 — 휠을 끼운 타이어가 두 단에 세 개씩 서 있다 */
const tyreRack=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[bar(sx*.98,.72,sz*.2,.05,1.32,.05,YELLOW,P),...castor(sx*.98,sz*.2,{r:.035})])),...[.13,.77].flatMap(y=>[-1,1].map(s=>rod([-.98,y,s*.13],[.98,y,s*.13],.024,FRAME,P))),bar(0,1.36,-.2,2.0,.05,.05,YELLOW,P),...[-1,1].map(s=>bar(s*.98,1.36,0,.05,.05,.42,YELLOW,P)),...[.41,1.05].flatMap(y=>[-.62,0,.62].flatMap(x=>tyre(x,y,0,.29,.22)))];
/** 라인 바닥 — 사람이 서는 판과 노란 경계선 */
const lineFloor=(w=6.5,d=3.0)=>[box(0,.003,0,w,.006,d,'#8c979c',{finish:'matte'}),...[-1,1].map(s=>box(0,.0075,s*(d/2-.06),w,.003,.1,YELLOW,{finish:'matte'})),...Array.from({length:12},(_,i)=>box(-w/2+(i+.5)*w/12,.0072,0,.018,.0024,d-.3,'#6f7a80',{finish:'matte'}))];

// ── 식품 가공 라인 ──
/** 도시락 한 판 — 밥과 반찬 다섯 칸 */
const mealTray=(x,y,z,k=1)=>[bar(x,R(y+.02),z,.34*k,.04,.26*k,'#26292c',{finish:'satin'}),ball(R(x-.085*k),R(y+.038),R(z+.045*k),.075*k,.032,.07*k,'#fbfaf4',{finish:'matte',segments:[10,6]}),
 ...[['#e0912f',.075,.07,.062,.042],['#6fa04a',.075,-.02,.062,.036],['#c8452f',-.12,-.075,.04,.04],['#f0cf57',-.03,-.075,.04,.04],['#8a5230',.09,-.09,.062,.032]].map(([m,dx,dz,w,d])=>ball(R(x+dx*k),R(y+.038),R(z+dz*k),R(w*k),.024,R(d*k),m,{finish:'matte',segments:[8,5]}))];
/** 도시락 라인 — 흰 벨트 위로 도시락이 줄지어 지나간다 */
const mealLine=(w=3.6)=>[...conveyor(w,.62,.86,{belt:'#eef1f0',legs:4}),...Array.from({length:8},(_,i)=>mealTray(R(-w/2+.28+i*(w-.5)/7.4),.862,0)).flat()];
/** 용기 실링기 — 벨트가 지나가는 스테인리스 함과 위에 걸린 필름 롤 */
const traySealer=()=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.48,.3,sz*.36,.07,.6,.07,INOX,S))),box(0,.68,0,1.1,.26,.86,INOX,{...S,cornerRadius:.012}),...[-1,1].map(s=>box(0,1.06,s*.37,1.1,.52,.12,INOX,{...S,cornerRadius:.012})),box(0,1.4,0,1.1,.2,.86,INOX,{...S,cornerRadius:.015}),box(0,.83,0,1.12,.02,.56,'#eef1f0',{finish:'rubber'}),box(0,1.22,0,.9,.16,.6,'#5d686d',P),
 ...mealTray(-.38,.842,0,.9),...[-1,1].map(s=>bar(s*.34,1.62,0,.05,.26,.12,FRAME,P)),cyl(0,1.68,0,.13,.6,'#bfe0ea',{rotate:SIDE,finish:'gloss'}),cyl(0,1.68,0,.05,.74,DARK,{rotate:SIDE}),...panelBox(.24,1.06,.45,.38,.36,.05),...beacon(-.46,1.5,.3,.95)];
/** 재료 작업대 — 밥 · 나물 · 김치 · 지단이 담긴 통 */
const foodBins=()=>[surface(slab(0,.88,0,1.7,.03,.66,INOX,S)),bar(0,.24,0,1.5,.03,.5,INOX,S),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.8,.43,sz*.28,.045,.86,.045,INOX,S))),
 ...['#fbfaf4','#7aa64d','#c8452f','#f0cf57'].flatMap((m,i)=>{const x=R(-.62+i*.413);return [box(x,.97,0,.38,.15,.52,'#d6dcde',{...S,cornerRadius:.02}),soft(x,1.05,0,.33,.1,.46,m,{radius:.045,crown:.05,finish:'matte'})];}),...[-.4,.4].map(x=>box(x,.32,0,.5,.14,.38,'#e9ecea',{finish:'satin',cornerRadius:.02}))];
/** 완성 도시락 대차 — 다섯 단에 도시락이 꽂힌 스테인리스 선반 */
const mealTrolley=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[bar(sx*.4,.86,sz*.28,.035,1.56,.035,INOX,S),...castor(sx*.4,sz*.28,{r:.045})])),...[.2,.5,.8,1.1,1.4].flatMap(y=>[box(0,y,0,.82,.02,.6,INOX,S),...[-.19,.19].flatMap(x=>[bar(x,R(y+.035),.06,.34,.045,.42,'#26292c',{finish:'satin'}),...[['#fbfaf4',-.08,.17],['#e0912f',.07,.19],['#6fa04a',.07,.08],['#c8452f',-.08,.03]].map(([m,dx,dz])=>bar(R(x+dx),R(y+.062),R(.06+dz-.04),.13,.014,.09,m,{finish:'matte'}))])]),...[-1,1].map(s=>bar(s*.4,1.63,0,.035,.035,.6,INOX,S)),bar(0,1.63,-.28,.8,.035,.035,INOX,S)];
/** 회전식 조리 솥 — 김이 오르는 국 · 소스 */
const steamKettle=(m='#c9702f')=>[...[-1,1].map(s=>box(s*.56,.45,0,.16,.9,.4,INOX,{...S,cornerRadius:.02})),lathe(0,.3,0,[[0,0],[.2,.02],[.38,.16],[.45,.4],[.45,.66],[.48,.68],[.48,.71],[.42,.71],[.42,.6],[0,.6]],INOX,S),disc(0,.93,0,.415,.02,m,{finish:'gloss'}),cyl(0,.68,0,.03,1.14,'#8d989d',{rotate:SIDE,...S}),tube([[0,.93,0],[0,1.35,0],[-.56,1.35,0],[-.56,.88,0]],.022,'#8d989d',{...S,bend:.08}),cyl(.66,.72,0,.11,.02,'#39434a',{rotate:SIDE}),cyl(0,.16,0,.05,.32,'#8d989d',S)];

// ── 무균 충전실 ──
/** 주사약 바이알 — 갈색 유리병과 파란 뚜껑 */
const vial=(x,y,z,m='#d9a24e')=>[cyl(R(x),R(y+.052),R(z),.036,.104,m,{finish:'gloss',sides:12}),cyl(R(x),R(y+.118),R(z),.029,.03,'#3f77b5',{finish:'satin',sides:10})];
/** 바이알 충전기 — 유리 격리함 안의 회전판과 벨트, 앞 유리의 장갑 구멍 둘. 앞이 +Z */
function vialFiller(){
 const w=3.4,d=1.1,top=.9,out=[box(0,.46,0,w,.8,d,'#dfe5e7',{...P,cornerRadius:.02}),box(0,.04,0,w-.1,.08,d-.12,'#59646a',P),...fronts(0,.46,d/2+.006,w-.12,.66,{cols:4,kind:'door',material:'#e9eef0',finish:'paint'}),slab(0,top-.02,0,w,.04,d,INOX,{...S,r:.01}),
  box(0,1.42,-d/2+.03,w,1.0,.06,'#edf2f4',P),...[-1,1].map(s=>box(s*(w/2-.03),1.42,-.3,.05,1.0,.5,'#dfe5e7',P)),box(0,2.0,-.18,w,.18,.74,'#e3e9eb',{...P,cornerRadius:.015}),box(0,1.905,-.16,w-.3,.012,.5,'#f4fbff',{finish:'glow'}),...[-1,-.34,.34,1].map(s=>bar(s*(w/2-.03),1.4,d/2-.04,.045,1.0,.045,INOX,S)),bar(0,1.9,d/2-.04,w,.05,.05,INOX,S),bar(0,1.3,d/2-.04,w,.035,.035,INOX,S)];
 for(const [x,pw]of [[-1.12,1.06],[0,.62],[1.12,1.06]])out.push(box(x,1.6,d/2-.04,pw,.54,.008,'window'));
 // 벨트 두 줄과 회전판 — 바이알이 줄지어 선다
 out.push(box(-.95,.935,-.08,1.3,.04,.14,'#4a555b',{finish:'rubber'}),box(1.0,.935,-.08,1.2,.04,.14,'#4a555b',{finish:'rubber'}),cyl(.05,.94,-.05,.34,.06,'#cfd6d9',{finish:'chrome'}),cyl(.05,.98,-.05,.2,.05,'#8d989d',S));
 for(let i=0;i<9;i++)out.push(...vial(-1.54+i*.135,.956,-.08));for(let i=0;i<8;i++)out.push(...vial(.5+i*.14,.956,-.08));for(let i=0;i<9;i++){const a=i/9*PI*2;out.push(...vial(.05+Math.cos(a)*.275,.97,-.05+Math.sin(a)*.275));}
 // 주입 바늘 묶음
 out.push(box(.05,1.62,-.3,.5,.24,.3,INOX,{...S,cornerRadius:.02}),...[-.12,0,.12].map(x=>cyl(.05+x,1.36,-.1,.012,.3,'#8d989d',S)),bar(.05,1.5,-.1,.36,.05,.08,INOX,S));
 // 장갑 구멍
 for(const x of [-1.24,-.86,.66,1.04])out.push(tube(arc(x,1.12,.13,0,342,11).map(([a,b])=>[a,b,d/2-.02]),.02,DARK,{closed:true,finish:'rubber',bend:0}),lathe(x,1.12,d/2-.1,[[0,-.18],[.05,-.17],[.07,-.06],[.115,.05],[0,.05]],'#4f8fb8',{rotate:FACE,finish:'rubber'}));
 out.push(...beacon(-w/2+.12,2.09,-.3,.8));return out;
}
/** 바이알 집적 테이블 — 주사약 병이 빼곡한 회전 원판 */
const vialTable=()=>[cyl(0,.02,0,.32,.04,'#8d989d',S),cyl(0,.44,0,.13,.84,INOX,S),lathe(0,0,0,[[0,.84],[.6,.84],[.62,.86],[.62,.95],[.6,.95],[.595,.885],[0,.885]],INOX,S),
 ...[[.5,20],[.36,14],[.22,8],[.08,3]].flatMap(([r,n])=>Array.from({length:n},(_,i)=>{const a=(i+.5*(n%3))/n*PI*2,x=R(Math.cos(a)*r),z=R(Math.sin(a)*r);return [cyl(x,.94,z,.042,.11,'#d9a24e',{finish:'gloss',sides:12}),cyl(x,1.012,z,.034,.036,'#3f77b5',{finish:'satin',sides:10})];}).flat())];
/** 바이알 검사 라인 — 두 줄로 흐르는 약병이 마개를 씌우는 둥근 함을 지나 검사등 아래로 나온다 */
const vialLine=(w=3.0)=>{const y=.9,out=[...conveyor(w,.46,y,{belt:'#4a555b',legs:3})];for(let i=0;i<17;i++){const x=R(-w/2+.14+i*(w-.28)/16);if(Math.abs(x+.35)<.34)continue;for(const z of [-.075,.075])out.push(cyl(x,R(y+.062),z,.046,.12,'#d9a24e',{finish:'gloss',sides:12}),cyl(x,R(y+.14),z,.036,.04,x<-.35?'#eef3f4':'#3f77b5',{finish:'satin',sides:10}));}
 out.push(cyl(-.35,1.1,0,.32,.42,'#e3e9eb',{...P}),lathe(-.35,1.31,0,[[0,0],[.32,0],[.3,.1],[.18,.2],[0,.23]].reverse(),'#91bec7',{finish:'glass'}),cyl(-.35,1.4,0,.05,.2,INOX,S),box(-.35,1.1,.325,.22,.18,.02,'#17506e',{finish:'glow'}),...beacon(-.35,1.54,-.1,.7),...[-1,1].map(s=>bar(1.02+s*.3,1.28,-.2,.03,.7,.03,INOX,S)),box(1.02,1.64,-.02,.7,.05,.4,INOX,{...S,cornerRadius:.01}),box(1.02,1.612,-.02,.62,.01,.32,'#f4fbff',{finish:'glow'}),box(1.02,1.2,-.215,.62,.42,.012,'#26323a',{finish:'matte'}));return out;};
/** 완제품 트레이 카트 — 바이알 상자를 실은 스테인리스 선반 */
const vialCart=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[bar(sx*.4,.58,sz*.24,.03,.98,.03,INOX,S),...castor(sx*.4,sz*.24,{r:.04})])),...[.2,.6,1.0].map(y=>slab(0,y,0,.86,.025,.54,INOX,S)),...[.6,1.0].flatMap(y=>[-.2,.2].flatMap(x=>[box(x,R(y+.035),0,.36,.05,.42,'#e9eef0',{finish:'satin',cornerRadius:.008}),...[-.1,0,.1].flatMap(dx=>[-.13,0,.13].map(dz=>cyl(R(x+dx),R(y+.1),dz,.034,.1,'#3f77b5',{finish:'satin'})))])),box(0,.3,0,.7,.16,.4,'#cbd6da',{finish:'satin',cornerRadius:.015})];

// ── 바이오 배양실 ──
const gauge=(x,y,z,r=.07)=>[cyl(x,y,z,r,.04,DARK,{rotate:FACE}),cyl(x,y,R(z+.0215),R(r*.84),.004,'#fbfaf4',{rotate:FACE}),bar(R(x+r*.2),R(y+r*.18),R(z+.026),.01,R(r*.8),.004,'#d4483b',{rotate:[0,0,-.7]})];
/** 스테인리스 배양기 — 교반 모터, 둥근 점검창으로 보이는 배양액, 압력계와 배관. r 몸통 반지름 · h 몸통 높이 */
function bioreactor(r=.46,h=1.1){
 const y0=.56,y1=R(y0+h),out=[lathe(0,0,0,[[0,y0-.16],[r*.5,y0-.13],[r*.86,y0-.06],[r,y0],[r,y1],[r*.86,y1+.06],[r*.5,y1+.13],[0,y1+.16]],INOX,{finish:'chrome'}),...[y0+.05,y1-.06].map(y=>lathe(0,y,0,[[r-.01,-.025],[r+.03,-.025],[r+.03,.025],[r-.01,.025]],'#8d989d',S)),lathe(0,R(y0+h*.44),0,[[r-.01,-h*.26],[r+.035,-h*.25],[r+.035,h*.25],[r-.01,h*.26]],'#dbe1e3',S)];
 for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4,x=R(Math.cos(a)*r*.86),z=R(Math.sin(a)*r*.86);out.push(rod([x,R(y0+.08),z],[x,.02,z],.032,'#9aa5aa',S),cyl(x,.012,z,.07,.024,'#9aa5aa',S));}
 out.push(cyl(0,R(y1+.2),0,.13,.1,'#8d989d',S),cyl(0,R(y1+.38),0,.11,.28,'#3f77b5',P),cyl(0,R(y1+.54),0,.085,.05,DARK),...[[.24,.12],[-.22,.16],[.08,-.26]].flatMap(([x,z])=>[cyl(R(x*r*2),R(y1+.17),R(z*r*2),.04,.16,'#9aa5aa',S),cyl(R(x*r*2),R(y1+.25),R(z*r*2),.065,.025,'#8d989d',S)]),
  cyl(0,R(y0+h*.62),R(r+.03),.13,.05,'#8d989d',{rotate:FACE,...S}),cyl(0,R(y0+h*.62),R(r+.056),.1,.01,'#ef8a5a',{rotate:FACE,finish:'glow'}),...gauge(R(r*.62),R(y0+h*.8),R(r*.82+.05)),rod([R(r*.62),R(y0+h*.8),R(r*.5)],[R(r*.62),R(y0+h*.8),R(r*.82+.03)],.014,'#9aa5aa',S),
  tube([[0,R(y0-.14),0],[0,.22,0],[0,.22,R(r+.16)]],.035,'#9aa5aa',{...S,bend:.08}),cyl(0,.22,R(r+.05),.06,.1,'#d4483b',{rotate:FACE,...P}),tube([[R(-.44*r),R(y1+.22),R(.32*r)],[R(-.44*r),R(y1+.5),R(.32*r)],[R(-r-.1),R(y1+.5),R(.32*r)],[R(-r-.1),.3,R(.32*r)],[R(-r*.5),.3,R(.32*r)]],.024,'#9aa5aa',{...S,bend:.09}));
 return out;
}
/** 무균 작업대 — 불 켠 안쪽에 배양 접시와 플라스크가 놓이고 앞 유리창을 반쯤 올렸다. 앞이 +Z */
const cleanBench=()=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.62,.38,sz*.3,.05,.76,.05,'#9aa5aa',S))),box(0,.8,0,1.36,.1,.78,'#eef1f2',{...P,cornerRadius:.01}),surface(slab(0,.862,.02,1.24,.02,.7,INOX,S)),box(0,1.3,-.36,1.36,.88,.06,'#eef1f2',P),...[-1,1].map(s=>ext('x',[[-.36,.85],[.36,.85],[.36,.92],[.2,1.74],[-.36,1.74]],.05,'#eef1f2',{at:s*.655,...P})),box(0,1.9,-.06,1.36,.36,.66,'#e4e9eb',{...P,cornerRadius:.015}),box(0,1.9,.274,1.2,.16,.006,'#3f77b5',{finish:'satin'}),box(.42,1.9,.279,.22,.09,.004,'#9fe0cf',{finish:'glow'}),
 box(0,1.715,-.08,1.24,.012,.5,'#f4fbff',{finish:'glow'}),box(0,1.52,.2,1.24,.42,.01,'window',{rotate:[-.19,0,0]}),bar(0,1.31,.25,1.24,.03,.03,INOX,S),...[-.4,-.22].map(x=>cyl(x,.89,.1,.075,.02,'#e8717f',{finish:'gloss'})),cyl(-.31,.89,-.08,.075,.02,'#f0b455',{finish:'gloss'}),...['#e8717f','#a7c957'].flatMap((m,i)=>{const x=R(.24+i*.2);return [lathe(x,.873,-.06,[[0,0],[.068,0],[.07,.012],[.045,.075],[0,.075]],m,{finish:'gloss'}),lathe(x,.948,-.06,[[.045,0],[.022,.05],[.02,.1],[.026,.104],[0,.104]],'#eaf2f3',{finish:'gloss'})];})];
/** 가스통 거치대 — 사슬로 묶은 산소 · 이산화탄소 · 질소 용기 */
const gasCylinders=()=>[box(0,.02,0,1.0,.04,.4,FRAME,P),bar(0,.95,-.17,1.0,.06,.04,FRAME,P),...[-1,1].map(s=>bar(s*.47,.55,-.17,.05,1.1,.04,FRAME,P)),...['#4f9a5c','#8a9499','#3f77b5'].flatMap((m,i)=>{const x=R(-.31+i*.31);return [lathe(x,.04,0,[[0,0],[.115,0],[.125,.03],[.125,1.18],[.09,1.28],[.04,1.32],[.04,1.38],[0,1.38]],m,{finish:'satin'}),cyl(x,1.45,0,.055,.05,'#c7a45a',S),...(i===1?[cyl(x,1.46,.07,.05,.03,'#fbfaf4',{rotate:FACE}),cyl(x,1.46,.05,.058,.02,DARK,{rotate:FACE})]:[])];}),rod([-.46,.9,.12],[.46,.9,.12],.012,'#c8d0d3',S)];
/** 탁상 배양기 — 분홍 배양액이 든 유리 용기와 제어기 */
const benchReactor=()=>[box(-.17,.17,-.02,.26,.34,.3,'#eef2f3',{finish:'satin',cornerRadius:.02}),box(-.17,.22,.132,.2,.14,.006,'#17506e',{finish:'glow'}),box(-.2,.24,.137,.1,.03,.003,'#9fe0cf',{finish:'glow'}),cyl(.16,.015,0,.14,.03,'#8d989d',S),cyl(.16,.13,0,.112,.2,'#e8717f',{finish:'gloss'}),cyl(.16,.27,0,.114,.08,'#eaf2f3',{finish:'gloss'}),cyl(.16,.325,0,.13,.035,INOX,S),cyl(.16,.42,0,.045,.16,DARK),...[[.07,.07],[-.07,.05],[.02,-.08]].map(([x,z])=>cyl(R(.16+x),.38,z,.013,.09,INOX,S)),tube([[.09,.42,.05],[.06,.5,.05],[-.12,.48,0],[-.17,.34,0]],.009,'#e8717f',{bend:.05}),tube([[.23,.42,.07],[.3,.46,.09],[.3,.1,.1]],.008,'#eaf2f3',{bend:.05})];
/** 배양 플라스크 줄 — 분홍 · 노랑 · 연두 배지 */
const flaskRow=()=>['#e8717f','#f0b455','#e8717f','#a7c957','#f0b455'].flatMap((m,i)=>{const x=R(-.32+i*.16),z=i%2?-.05:.05;return [lathe(x,0,z,[[0,0],[.068,0],[.07,.012],[.045,.075],[0,.075]],m,{finish:'gloss'}),lathe(x,.075,z,[[.045,0],[.022,.05],[.02,.1],[.026,.104],[0,.104]],'#eaf2f3',{finish:'gloss'}),cyl(x,.19,z,.022,.03,i%2?'#3f77b5':'#f4f6f5',{finish:'satin'})];});

// ── 방진복 탈의실 ──
/** 걸어 둔 방진복 한 벌 — 두건 · 몸통 · 소매 · 바지. 앞이 +Z */
const suit=(x,m)=>{const F={finish:'fabric',round:2};return [tube([[x,1.92,0],[x,1.8,0]],.008,'#8d989d'),ball(x,1.68,0,.1,.13,.09,m,{finish:'fabric',segments:[12,8]}),ball(x,1.67,.05,.062,.075,.045,'#41505a',{finish:'matte',segments:[10,7]}),soft(x,1.26,0,.34,.62,.13,m,{radius:.06,...F}),...[-1,1].flatMap(s=>[soft(R(x+s*.2),1.22,.01,.105,.64,.11,m,{radius:.05,rotate:[0,0,s*.1],...F}),soft(R(x+s*.085),.66,0,.15,.66,.12,m,{radius:.05,...F})]),bar(x,1.24,.067,.016,.6,.008,'#6f9db8')];};
/** 방진복 걸이 — 흰 옷과 하늘색 옷 다섯 벌, 아래에 흰 장화 */
const suitRail=()=>[...[-1,1].flatMap(s=>[bar(s*1.03,1.0,0,.05,1.96,.05,INOX,S),bar(s*1.03,.03,0,.06,.06,.56,INOX,S)]),bar(0,1.93,0,2.1,.05,.05,INOX,S),bar(0,.12,0,2.04,.04,.4,INOX,S),...['#f4f7f8','#a9cde3','#f4f7f8','#a9cde3','#f4f7f8'].flatMap((m,i)=>suit(R(-.8+i*.4),m)),...[-.8,-.4,0,.4,.8].flatMap(x=>[-.07,.07].map(d=>soft(R(x+d),.235,.03,.1,.19,.24,'#eef2f3',{radius:.04,round:2,finish:'rubber'})))];
/** 에어 샤워 — 벽의 노즐에서 바람이 나오는 부스. 보는 쪽 벽과 지붕은 걷어 냈다. 사람은 안에 두 팔을 벌리고 선다 */
const airShower=()=>[box(-.66,1.14,0,.08,2.28,1.14,'#e4eaed',{...P,cornerRadius:.01}),box(0,1.14,-.53,1.24,2.28,.08,'#e4eaed',{...P,cornerRadius:.01}),box(.12,1.05,-.484,.72,1.7,.012,'#a9c6d4',{finish:'gloss'}),bar(.44,1.05,-.47,.03,.4,.03,INOX,S),
 ...[-.36,-.12,.12,.36].flatMap(z=>[.5,.86,1.22,1.58,1.94].flatMap(y=>[cyl(-.612,y,z,.05,.02,'#8d989d',{rotate:SIDE,...S,sides:14}),cyl(-.6,y,z,.026,.024,DARK,{rotate:SIDE,sides:10})])),...[.5,.86,1.22,1.58].flatMap(y=>[cyl(-.42,y,-.482,.05,.02,'#8d989d',{rotate:FACE,...S,sides:14}),cyl(-.42,y,-.47,.026,.024,DARK,{rotate:FACE,sides:10})]),
 bar(.66,1.14,.53,.08,2.28,.08,'#c6d0d4',P),bar(.66,1.14,-.53,.08,2.28,.08,'#c6d0d4',P),bar(-.66,1.14,.55,.082,2.28,.06,'#c6d0d4',P),box(0,2.13,-.46,1.2,.24,.06,'#2f78ad',{finish:'satin',cornerRadius:.02}),box(-.24,2.13,-.427,.4,.09,.006,'#f4f8fa',{finish:'glow'}),cyl(.32,2.13,-.425,.05,.02,'#5fae62',{rotate:FACE,finish:'glow'}),cyl(.46,2.13,-.425,.05,.02,'#d4483b',{rotate:FACE,finish:'glow'}),bar(.66,2.32,0,.06,.06,1.12,'#c6d0d4',P),bar(0,2.32,-.53,1.3,.06,.06,'#c6d0d4',P),bar(0,2.32,.55,1.38,.05,.05,'#c6d0d4',P),
 box(.03,.006,.02,1.26,.012,1.0,'#7f8b92',{...S}),...[-.3,-.1,.1,.3].map(z=>bar(.03,.014,z,1.2,.004,.05,'#59646a'))];
/** 넘어가는 벤치 — 이쪽에는 평상화, 저쪽에는 흰 장화 */
const gownBench=(w=2.3)=>[surface(slab(0,.44,0,w,.04,.46,INOX,{...S,r:.02})),box(0,.22,0,w-.08,.4,.04,'#cfd8dc',P),...[-1,-.33,.33,1].map(s=>box(s*(w/2-.06),.21,0,.04,.42,.42,'#cfd8dc',P)),...[-.78,0,.78].flatMap(x=>[-.07,.07].map(d=>soft(R(x+d),.12,.32,.1,.24,.24,'#f4f7f8',{radius:.04,round:2,finish:'rubber'}))),...[-.4,.42].flatMap(x=>[-.07,.07].map(d=>soft(R(x+d),.05,-.34,.09,.1,.26,'#3a4349',{radius:.035,round:2,finish:'leather'})))];
/** 청정 구역 바닥 — 벤치 너머부터 색이 다르다 */
const cleanZone=(w=6.5,d=2.9)=>[box(0,.003,0,w,.006,d,'#b5d3e4',{finish:'satin'}),box(0,.0075,d/2-.05,w,.003,.1,'#2f78ad',{finish:'matte'})];

// ── 설비 보전실 ──
/** 양구 렌치 옆모습 — 길이 l */
const wrench=(x,y,z,l,m='#dfe5e7')=>ext('z',[[-.03,-l/2+.05],[-.045,-l/2+.02],[-.02,-l/2],[-.012,-l/2+.03],[.012,-l/2+.03],[.02,-l/2],[.045,-l/2+.02],[.03,-l/2+.05],[.013,-l/2+.09],[.013,l/2-.08],...arc(0,l/2-.04,.036,-60,240,8),[-.013,l/2-.08],[-.013,-l/2+.09]].map(([a,b])=>[R(x+a),R(y+b)]),.014,m,{at:z,finish:'chrome'});
/** 공구 벽 — 크기순으로 건 렌치, 망치, 드라이버, 톱, 수평대 */
const toolWall=()=>[box(0,.64,.015,2.7,1.28,.03,'#2f5d86',{...P,cornerRadius:.01}),...[.02,1.26].map(y=>bar(0,y,.03,2.7,.03,.03,'#dfe5e7',S)),
 ...[.5,.46,.42,.38,.34,.3,.26].map((l,i)=>wrench(R(-1.2+i*.115),R(1.12-l/2),.05,l)),
 ...[0,1,2].flatMap(i=>{const x=R(-.28+i*.17);return [cyl(x,.84,.055,.014,.4,'#b98a55',{sides:8}),box(x,1.06,.06,.13,.055,.055,i===1?'#3a4349':'#8d989d',{finish:i===1?'rubber':'steel'})];}),
 ...['#d4483b','#e3b62f','#d4483b','#5fae62','#e3b62f','#3f77b5'].flatMap((m,i)=>{const x=R(.3+i*.1);return [cyl(x,1.05,.055,.022,.14,m,{sides:8,finish:'gloss'}),cyl(x,.88,.055,.007,.2,'#dfe5e7',S)];}),
 ext('z',[[-1.2,.3],[-.7,.2],[-.7,.27],[-1.2,.42]],.01,'#dfe5e7',{at:.05,finish:'chrome'}),box(-.62,.27,.055,.16,.17,.035,'#b98a55',{cornerRadius:.03}),box(-.05,.3,.055,.8,.07,.035,'#e3b62f',{finish:'satin'}),box(-.05,.3,.074,.1,.04,.006,'#a7d957',{finish:'glow'}),
 ...[[1.0,'#26292c'],[1.18,'#e3b62f']].map(([x,m])=>lathe(x,.98,.055,[[.04,-.012],[.085,-.012],[.085,.012],[.04,.012]],m,{rotate:FACE,finish:'satin'})),box(.62,.36,.075,.1,.2,.07,'#2f8f9a',{finish:'satin',cornerRadius:.025}),box(.66,.5,.075,.2,.11,.08,'#2f8f9a',{finish:'satin',cornerRadius:.03}),cyl(.79,.5,.075,.02,.07,'#59646a',{rotate:SIDE}),box(.62,.24,.08,.11,.06,.09,'#3a4349',{finish:'satin'}),
 ...[.88,1.02,1.16].flatMap((x,i)=>[bar(x,.36,.05,.018,.34,.014,cycle(['#d4483b','#3f77b5','#d4483b'],i)),bar(R(x+.045),.36,.05,.018,.34,.014,cycle(['#d4483b','#3f77b5','#d4483b'],i)),box(R(x+.022),.56,.05,.05,.1,.02,'#8d989d',S)])];
/** 바이스 작업대 — 파란 바이스와 뚜껑을 연 전동기, 꺼내 놓은 회전자 */
function motorBench(){
 const y=.88,out=[surface(slab(0,.85,0,2.3,.06,.82,'#7a8c84',{r:.01,finish:'satin'})),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*1.08,.41,sz*.34,.07,.82,.07,'#3f6f94',P))),bar(0,.2,0,2.1,.04,.66,'#3f6f94',P),box(.66,.62,.02,.66,.36,.74,'#3f6f94',P),...[.54,.71].map(h=>box(.66,h,.395,.6,.15,.02,'#5a88ab',P)),...[.56,.73].map(h=>handle(.66,h,.405,.16))];
 // 바이스
 out.push(cyl(-.86,y+.02,.16,.1,.04,'#2f6fa8',P),box(-.86,y+.12,.12,.16,.16,.2,'#2f6fa8',P),box(-.86,y+.17,.02,.2,.1,.05,'#59646a',S),box(-.86,y+.17,.27,.2,.1,.05,'#59646a',S),box(-.86,y+.12,.27,.14,.14,.06,'#2f6fa8',P),rod([-.86,y+.1,.3],[-.86,y+.1,.44],.018,'#c8d0d3',S),rod([-.96,y+.1,.43],[-.76,y+.1,.43],.01,'#c8d0d3',S),cyl(-.86,y+.17,.145,.04,.24,'#c8d0d3',{rotate:FACE,...S}));
 // 전동기 몸통(반쯤 열림) · 구리 권선 · 회전자
 out.push(lathe(.02,y+.23,-.1,[[.16,-.24],[.23,-.24],[.23,.24],[.16,.24]],'#4f7f5f',{rotate:SIDE,...P}),lathe(.02,y+.23,-.1,[[.1,-.2],[.17,-.2],[.17,.2],[.1,.2]],'#c07a3e',{rotate:SIDE,finish:'steel'}),...Array.from({length:10},(_,i)=>{const a=i/10*PI*2;return bar(.02,R(y+.23+Math.sin(a)*.238),R(-.1+Math.cos(a)*.238),.44,.02,.03,'#436e52',{rotate:[-a,0,0]});}),box(.02,y+.02,-.1,.36,.05,.34,'#436e52',P),box(.02,y+.49,-.1,.14,.08,.14,'#436e52',P),
  cyl(-.28,y+.115,.2,.115,.3,'#8d989d',{rotate:SIDE,...S}),...[-.45,-.11].map(x=>cyl(x,y+.115,.2,.1,.05,'#c07a3e',{rotate:SIDE,finish:'steel'})),cyl(-.28,y+.115,.2,.028,.66,'#dfe5e7',{rotate:SIDE,finish:'chrome'}),lathe(.42,y+.05,.24,[[.05,-.03],[.09,-.03],[.09,.03],[.05,.03]],'#c8d0d3',{finish:'chrome'}));
 return out;
}
/** 수리를 기다리는 전동 펌프 — 팔레트 위의 파란 전동기와 펌프 머리 */
const pumpPallet=()=>[...[-.42,0,.42].map(x=>bar(x,.05,0,.1,.1,.8,'#c9a26a',{finish:'wood'})),...[-.3,0,.3].map(z=>bar(0,.115,z,1.1,.03,.2,'#c9a26a',{finish:'wood'})),box(-.02,.17,0,1.0,.08,.46,FRAME,P),cyl(-.2,.46,0,.22,.5,'#3a6ea5',{rotate:SIDE,...P}),...Array.from({length:8},(_,i)=>{const a=(i-1.2)/8*PI*1.5;return bar(-.2,R(.46+Math.sin(a)*.228),R(Math.cos(a)*.228),.46,.02,.03,'#2f5d8c',{rotate:[-a,0,0]});}),cyl(-.47,.46,0,.2,.05,DARK,{rotate:SIDE}),box(-.2,.72,0,.18,.1,.16,'#2f5d8c',{...P,cornerRadius:.015}),cyl(.12,.46,0,.05,.2,'#c8d0d3',{rotate:SIDE,finish:'chrome'}),cyl(.32,.46,0,.2,.2,'#6d8f7a',{rotate:SIDE,...P}),cyl(.48,.46,0,.09,.14,'#6d8f7a',{rotate:SIDE,...P}),cyl(.565,.46,0,.14,.04,'#59646a',{rotate:SIDE,...S}),cyl(.32,.74,0,.08,.2,'#6d8f7a',P),cyl(.32,.85,0,.13,.04,'#59646a',S)];
/** 문형 호이스트 — 노란 보에 걸린 체인이 감속기를 들어 올렸다 */
const gantryHoist=()=>[...[-1,1].flatMap(s=>[rod([s*1.06,.1,-.5],[s*1.06,2.36,-.06],.04,YELLOW,P),rod([s*1.06,.1,.5],[s*1.06,2.36,.06],.04,YELLOW,P),bar(s*1.06,.1,0,.08,.08,1.16,YELLOW,P),bar(s*1.06,.9,0,.05,.05,.7,YELLOW,P),...[-.5,.5].flatMap(z=>castor(s*1.06,z,{r:.045}))]),bar(0,2.46,0,2.5,.16,.12,YELLOW,P),
 box(.05,2.28,0,.26,.2,.2,'#3f77b5',{...P,cornerRadius:.03}),cyl(.05,2.28,.13,.12,.08,'#8d989d',{rotate:FACE,...S}),rod([.05,2.2,0],[.05,1.62,0],.014,'#59646a',S),rod([.2,2.2,.1],[.2,1.35,.1],.01,'#8d989d',S),lathe(.05,1.56,0,[[.03,-.02],[.055,-.02],[.055,.02],[.03,.02]],DARK,{rotate:FACE}),...[-1,1].map(s=>rod([.05,1.54,0],[.05+s*.24,1.2,0],.012,'#d9893a')),
 box(.05,.95,0,.6,.5,.46,'#6d8f7a',{...P,cornerRadius:.05}),cyl(-.32,.98,0,.14,.16,'#59646a',{rotate:SIDE,...S}),cyl(-.45,.98,0,.045,.2,'#dfe5e7',{rotate:SIDE,finish:'chrome'}),cyl(.05,.95,.25,.17,.05,'#8d989d',{rotate:FACE,...S}),...[0,1,2,3,4,5].map(i=>{const a=i/6*PI*2;return cyl(R(.05+Math.cos(a)*.13),R(.95+Math.sin(a)*.13),.282,.02,.016,DARK,{rotate:FACE,sides:6});}),box(.05,.67,0,.7,.05,.5,'#59646a',P)];
/** 부품 상자 벽 — 색색의 작은 통에 볼트 · 베어링이 담겼다 */
const partsBins=()=>[box(0,.85,-.12,1.3,1.7,.05,'#59646a',P),...[-1,1].map(s=>bar(s*.63,.85,0,.05,1.7,.28,'#59646a',P)),bar(0,.06,0,1.24,.12,.28,'#59646a',P),...[0,1,2,3,4].flatMap(j=>Array.from({length:j<2?3:4},(_,i)=>{const n=j<2?3:4,w=1.18/n,x=R(-.59+w*(i+.5)),y=R(.22+j*.31),m=j<2?cycle(['#2f6fa8','#2f6fa8','#d4483b'],i):cycle(['#e3b62f','#2f6fa8','#d4483b','#e3b62f'],i+j);return [ext('x',[[-.09,y],[.15,y],[.18,R(y+.13)],[-.09,R(y+.22)]],R(w-.03),m,{at:x,finish:'satin'}),bar(x,R(y+.155),.03,R(w-.07),.02,.16,cycle(['#8d989d','#b98a55','#59646a'],i+j),S)];}).flat())];

// ── 근로자 휴게실 ──
/** 안마 의자 — 두툼한 옆판과 종아리 받침이 있다. 앞이 +Z */
const massageChair=(m='#6b4a3a')=>{const L={finish:'leather'};return [box(0,.07,-.08,.6,.14,.9,DARK,{finish:'satin',cornerRadius:.03}),surface(soft(0,.41,.02,.5,.15,.56,m,{radius:.06,crown:.012,...L})),soft(0,.86,-.32,.52,.86,.2,m,{radius:.08,rotate:[-.3,0,0],quilt:{face:'front',a:1,b:4,depth:.014},...L}),soft(0,1.2,-.42,.4,.2,.15,'#e8dccb',{radius:.07,rotate:[-.3,0,0],...L}),
 ...[-1,1].flatMap(s=>[ext('x',[[-.52,.14],[.34,.14],[.44,.34],[.42,.6],[.2,.66],[-.24,.66],[-.5,.95],[-.66,.9],[-.62,.4]],.17,m,{at:s*.35,bevel:.045,crease:55,...L}),ext('x',[[-.3,.665],[.2,.665],[.36,.62],[.36,.605],[.2,.65],[-.3,.65]],.1,'#c9b08a',{at:s*.35,...L}),soft(s*.24,.25,.44,.09,.34,.26,m,{radius:.04,round:2,...L})]),soft(0,.24,.36,.42,.32,.12,m,{radius:.04,tone:-.35,...L}),box(.35,.76,.26,.08,.1,.16,'#1d2327',{finish:'gloss',cornerRadius:.02,rotate:[-.5,0,0]})];};
/** 음료 자판기 — 불 켠 진열창에 캔과 병이 줄지어 있다 */
const drinksVendor=()=>[box(0,.94,0,1.0,1.8,.76,'#c23f38',{finish:'gloss',cornerRadius:.03}),box(0,.03,0,.92,.06,.7,DARK),box(-.13,1.22,.383,.66,1.02,.012,'#eaf5fa',{finish:'glow'}),...[.86,1.12,1.38].map(y=>box(-.13,R(y-.02),.4,.66,.018,.05,'#c8d0d3',S)),...[.86,1.12,1.38].flatMap((y,j)=>Array.from({length:7},(_,i)=>{const m=cycle(['#d4483b','#3f77b5','#5fae62','#e8a33a','#7a5bb0','#f4f6f5','#2f8f9a'],i+j*3),x=R(-.41+i*.094),tall=j===2;return [cyl(x,R(y+(tall?.08:.06)),.415,.034,tall?.16:.12,m,{finish:'gloss',sides:12}),...(tall?[cyl(x,R(y+.18),.415,.015,.04,'#f4f6f5',{sides:8})]:[])];}).flat()),...[.76,1.02,1.28].map(y=>box(-.13,R(y+.045),.395,.64,.03,.012,'#8fc3e6',{finish:'glow'})),
 box(.34,1.3,.386,.2,.5,.02,'#2f373c',{finish:'satin',cornerRadius:.015}),box(.34,1.42,.398,.14,.12,.006,'#7fd0c0',{finish:'glow'}),cyl(.34,1.24,.4,.03,.014,'#c8d0d3',{rotate:FACE,...S}),box(.34,1.14,.398,.1,.03,.01,'#0f1518'),box(-.13,.44,.386,.66,.26,.02,'#1d2327',{finish:'satin',cornerRadius:.02}),box(0,1.79,.386,.9,.09,.012,'#f4f6f5',{finish:'glow'})];

// ── 안전체험장 ──
/** 추락 체험 틀 — 안전대에 매달리는 문형 틀. 사람은 엉덩이 띠에 걸터앉은 자세로 떠 있다 */
const fallFrame=()=>[...[-1,1].flatMap(sx=>[...[-1,1].map(sz=>rod([sx*1.0,.03,sz*.72],[sx*.92,2.72,sz*.12],.045,'#2f6fa8',P)),bar(sx*1.0,.04,0,.1,.08,1.6,'#2f6fa8',P),bar(sx*.965,1.1,0,.05,.05,.96,'#2f6fa8',P)]),bar(0,2.78,0,2.1,.14,.16,'#2f6fa8',P),...Array.from({length:7},(_,i)=>bar(R(-.84+i*.28),2.78,.083,.1,.142,.004,'#f4f6f5')),
 box(0,.035,0,1.7,.07,1.3,'#d9a92c',{finish:'leather',cornerRadius:.02}),box(0,.073,0,1.5,.006,.1,DARK,{finish:'matte'}),box(0,2.58,0,.2,.26,.16,'#d4483b',{finish:'gloss',cornerRadius:.04}),rod([0,2.46,0],[0,1.86,-.14],.014,'#dfe5e7',S),box(0,1.84,-.14,.1,.08,.04,'#8d989d',S),
 ...[-1,1].flatMap(s=>[tube([[0,1.82,-.17],[s*.12,1.68,-.17],[s*.13,1.66,-.02],[s*.13,1.62,.17],[s*.12,1.2,.18],[s*.17,1.03,.1]],.02,'#ef7a2a',{finish:'fabric',bend:.05}),tube([[s*.05,1.02,.05],[s*.2,1.0,.05],[s*.22,1.1,-.12]],.02,'#ef7a2a',{finish:'fabric',bend:.05})]),box(0,1.4,.19,.28,.04,.02,'#ef7a2a',{finish:'fabric'}),surface(box(0,.96,.02,.34,.03,.16,'#ef7a2a',{finish:'fabric'}))];
/** 심폐소생 실습대 — 매트 위 상반신 마네킹과 자동 심장충격기. 뒤쪽(−Z)에 쪼그려 앉아 가슴을 누른다 */
const cprMat=()=>[soft(0,.09,.06,1.9,.18,.8,'#3f77b5',{radius:.03,finish:'leather'}),bar(0,.182,.06,.012,.004,.78,'#2c5a8c'),soft(-.1,.3,-.13,.62,.24,.38,'#dfe5e7',{radius:.09,crown:.03,finish:'fabric'}),box(-.1,.436,-.13,.012,.006,.28,'#8d989d'),ball(-.1,.44,-.13,.045,.012,.045,'#d4483b',{finish:'satin'}),cyl(.27,.31,-.13,.055,.12,'#d9a98a',{rotate:SIDE}),ball(.4,.32,-.13,.12,.1,.09,'#d9a98a',{finish:'satin'}),ball(.44,.33,-.13,.1,.085,.086,'#4a3a30',{finish:'matte'}),ball(.36,.42,-.13,.022,.02,.018,'#d9a98a'),
 soft(-.14,.26,.12,.5,.12,.12,'#dfe5e7',{radius:.05,round:2,finish:'fabric'}),box(-.68,.25,.16,.3,.14,.26,'#e8762c',{finish:'gloss',cornerRadius:.03}),box(-.68,.322,.16,.2,.006,.16,'#f4f6f5'),box(-.68,.326,.16,.09,.004,.03,'#d4483b'),box(-.68,.326,.16,.03,.004,.09,'#d4483b'),tube([[-.54,.28,.14],[-.42,.4,.08],[-.28,.44,-.02]],.007,DARK,{bend:.05}),box(-.24,.432,-.04,.1,.006,.08,'#f4f6f5',{finish:'satin'})];
/** 소화기 줄 — 받침에 세운 빨간 소화기 셋 */
const extinguishers=()=>[box(0,.02,0,1.05,.04,.36,FRAME,P),bar(0,.5,-.15,1.05,.9,.03,'#d4483b',P),box(0,.82,-.13,.9,.2,.012,'#f4f6f5',{finish:'satin'}),...[-.32,0,.32].flatMap(x=>[lathe(x,.04,0,[[0,0],[.085,0],[.09,.02],[.09,.38],[.06,.45],[.03,.47],[.03,.5],[0,.5]],'#d4332b',{finish:'gloss'}),box(x,.56,.01,.05,.07,.12,DARK,{finish:'satin',cornerRadius:.01}),tube([[x+.03,.52,.02],[x+.12,.46,.05],[x+.11,.18,.07]],.012,DARK,{bend:.06,finish:'rubber'}),box(x,.24,.091,.09,.12,.004,'#f4f6f5')])];
/** 안전모 하나 — 탁자 · 락커 위에 벗어 둔 것 */
const helmet=(m='#f0b23a')=>[ball(0,.0,0,.13,.15,.145,m,{finish:'gloss'}),box(0,.012,.13,.2,.018,.1,m,{finish:'gloss',cornerRadius:.008}),bar(0,.135,0,.03,.03,.2,m,{finish:'gloss'})].map(p=>p.shape==='sphere'?{...p,shape:'lathe',size:[1,1,1.1],profile:[[.135,0],[.13,.05],[.11,.1],[.07,.138],[0,.15]]}:p);

// ── 자동 분류장 ──
/** 상자 하나 — 테이프와 송장이 붙었다. 바닥 가운데가 (x, y, z), yaw 라디안 */
const parcel=(x,y,z,w,h,d,m='#c99f6a',yaw=0)=>{const c=Math.cos(yaw),n=Math.sin(yaw),at=(dx,dz)=>[R(x+dx*c+dz*n),R(z-dx*n+dz*c)],[lx,lz]=at(w*.2,0);return [bar(x,R(y+h/2),z,w,h,d,m,{finish:'card',rotate:[0,yaw,0]}),bar(x,R(y+h+.002),z,.05,.004,R(d*.99),'#ece0c0',{rotate:[0,yaw,0]}),bar(lx,R(y+h+.003),lz,R(w*.32),.004,R(d*.4),'#f7f5ee',{rotate:[0,yaw,0]})];};
/** 비닐 택배 봉투 — 납작하고 모서리가 둥근 주머니 */
const mailer=(x,y,z,w,d,m,yaw=0)=>[soft(x,R(y+.035),z,w,.07,d,m,{radius:.034,crown:.022,round:2,finish:'satin',rotate:[0,yaw,0]}),bar(x,R(y+.094),z,R(w*.44),.004,R(d*.36),'#f7f5ee',{rotate:[0,yaw,0]})];
/** 순환 분류기 — 트랙을 도는 받침 위의 택배가 행선지 슈트로 떨어진다. 슈트는 앞(+Z)에 다섯 줄. 스캔 문틀은 뒤쪽 트랙 위에 있다 */
function sorterLoop(){
 const W=5.6,D=2.3,y=.98,cz=-.42,T=.62,ro=D/2,ri=ro-T,outer=roundRect(W,D,ro,0,cz,10),inner=roundRect(W-2*T,D-2*T,ri,0,cz,10),ringOf=(h,at,m,o={})=>extH('y',outer,[inner],h,m,{at,...o});
 const out=[ringOf(.2,y-.13,'#d9dfe1',P),ringOf(.03,y-.015,'#2f373c',{finish:'rubber'}),extH('y',roundRect(W+.06,D+.06,ro+.03,0,cz,10),[roundRect(W-.02,D-.02,ro-.01,0,cz,10)],.09,'#e3b62f',{at:y+.02,...P}),extH('y',roundRect(W-2*T+.02,D-2*T+.02,ri+.01,0,cz,10),[roundRect(W-2*T-.06,D-2*T-.06,ri-.03,0,cz,10)],.09,'#e3b62f',{at:y+.02,...P})];
 // 트랙을 따라 자리 하나 — s 는 0~1, 돌아가는 방향의 각도와 함께
 const straight=W-D,half=PI*(ro-T/2),loop=2*(straight+half),spot=u=>{let q=((u%1)+1)%1*loop;if(q<straight)return [-straight/2+q,cz+ro-T/2,0];q-=straight;if(q<half){const a=q/half*PI;return [straight/2+Math.sin(a)*(ro-T/2),cz+Math.cos(a)*(ro-T/2),a];}q-=half;if(q<straight)return [straight/2-q,cz-ro+T/2,PI];q-=straight;const a=q/half*PI;return [-straight/2-Math.sin(a)*(ro-T/2),cz-Math.cos(a)*(ro-T/2),PI+a];};
 for(let i=0;i<20;i++){const [x,z,a]=spot(i/20);out.push(bar(x,y+.012,z,.46,.02,.52,'#5b666c',{finish:'satin',rotate:[0,a,0]}));}
 [[0,'b'],[1,'m'],[3,'b'],[4,'s'],[6,'b'],[7,'m'],[8,'b'],[10,'b'],[12,'s'],[13,'b'],[15,'m'],[16,'b'],[18,'b'],[19,'m']].forEach(([i,k],n)=>{const [x,z,a]=spot(i/20),yaw=a+(n%3-1)*.22;out.push(...(k==='m'?mailer(x,y+.02,z,.34,.4,cycle(['#e58aa5','#8fb7d9','#f2f2ee','#9bc18a'],n),yaw):k==='s'?parcel(x,y+.02,z,.24,.16,.3,'#d6b181',yaw):parcel(x,y+.02,z,.34,.26,.4,cycle(['#c99f6a','#bf9360','#d6b181'],n),yaw)));});
 for(const x of [-1.9,0,1.9])for(const z of [cz-ro+T/2,cz+ro-T/2])out.push(bar(x,.42,z,.09,.84,.4,FRAME,P));for(const s of [-1,1])out.push(bar(s*(W/2-T/2),.42,cz,.4,.84,.09,FRAME,P));
 // 슈트 다섯 — 색 표지와 미끄러지는 상자
 const z0=cz+ro,colors=['#d4483b','#3f77b5','#5fae62','#e8a33a','#7a5bb0'];
 for(const [i,x]of [-1.9,-.95,0,.95,1.9].entries()){out.push(ext('x',[[z0,.98],[z0+.12,.96],[z0+.85,.55],[z0+.95,.55],[z0+.95,.5],[z0+.83,.5],[z0,.9]],.7,'#a9b4b9',{at:x,finish:'satin'}),...[-1,1].map(s=>ext('x',[[z0,1.12],[z0+.14,1.1],[z0+.87,.69],[z0+.95,.69],[z0+.95,.5],[z0+.83,.5],[z0,.9]],.03,cycle(colors,i),{at:R(x+s*.35),...P})),bar(x,.25,R(z0+.88),.6,.5,.05,FRAME,P),
  bar(x,1.42,R(z0-.02),.04,.66,.04,FRAME,P),box(x,1.72,R(z0),.4,.22,.03,cycle(colors,i),{finish:'gloss',cornerRadius:.02}));
  const py=.72,pz=R(z0+.55);if(i===0||i===3)out.push(box(x,R(py+.13),pz,.36,.24,.4,'#c99f6a',{finish:'card',rotate:[.51,0,0]}),box(x,R(py+.13),pz,.05,.246,.406,'#ece0c0',{rotate:[.51,0,0]}));else if(i===2)out.push(soft(x,R(py+.075),pz,.32,.08,.38,'#8fb7d9',{radius:.036,crown:.02,round:2,finish:'satin',rotate:[.51,0,0]}));}
 // 스캔 문틀 — 뒤쪽 트랙을 가로지른다
 const zs=cz-ro+T/2;out.push(...[-1,1].map(s=>bar(1.0,.9,R(zs+s*.4),.12,1.8,.08,'#2f78ad',P)),box(1.0,1.86,zs,.34,.16,.9,'#2f78ad',{finish:'satin',cornerRadius:.03}),box(1.0,1.775,zs,.2,.012,.6,'#d9f2ff',{finish:'glow'}),bar(1.0,1.0,R(zs+.32),.02,.02,.02,DARK));
 return out;
}
/** 행선지 포대 대차 — 파란 포대에 분류된 택배가 쌓였다 */
const parcelBag=(m='#3f77b5')=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[...castor(sx*.3,sz*.3,{r:.04}),bar(sx*.33,.5,sz*.33,.03,.8,.03,FRAME,P)])),bar(0,.12,0,.7,.04,.7,FRAME,P),ext('y',roundRect(.64,.64,.05),.66,m,{at:.46,finish:'fabric'}),extH('y',roundRect(.7,.7,.05),[roundRect(.58,.58,.04)],.05,FRAME,{at:.88,...P}),...parcel(-.12,.76,-.1,.32,.22,.3,'#c99f6a',.3),...parcel(.14,.76,.12,.26,.18,.28,'#d6b181',-.3),...mailer(.12,.8,-.16,.28,.24,'#e58aa5',.5)];

// ── 포장 · 검수대 ──
/** 포장 작업대 — 열린 상자, 저울, 테이프, 완충재 롤과 접은 상자를 꽂은 윗선반. 앞이 +Z */
function packBench(){
 const y=.88,out=[surface(slab(0,.86,0,1.9,.04,.85,'#d9b98a',{r:.01,finish:'wood'})),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.88,.42,sz*.36,.06,.84,.06,'#3f6f94',P))),bar(0,.2,0,1.8,.04,.7,'#3f6f94',P),...[-1,1].map(s=>bar(s*.9,1.35,-.38,.05,1.0,.05,'#3f6f94',P)),box(0,1.78,-.25,1.9,.03,.4,'#3f6f94',P),bar(0,1.45,-.4,1.8,.04,.04,'#3f6f94',P)];
 // 윗선반 — 접은 골판지와 완충재 롤
 for(let i=0;i<7;i++)out.push(bar(-.78+i*.1,2.0,-.25,.03,.42-(i%3)*.05,.36,cycle(['#c99f6a','#d6b181','#bf9360'],i),{finish:'card',rotate:[0,0,(i%2?.06:-.04)]}));out.push(cyl(.45,1.99,-.25,.19,.6,'#e3eef2',{rotate:SIDE,finish:'gloss'}),cyl(.45,1.99,-.25,.05,.62,'#b98a55',{rotate:SIDE}));
 // 열린 상자와 담긴 물건
 const bx=-.2;out.push(...[-1,1].map(s=>bar(bx+s*.22,y+.14,.05,.014,.28,.36,'#c99f6a',{finish:'card'})),...[-1,1].map(s=>bar(bx,y+.14,.05+s*.18,.44,.28,.014,'#d6b181',{finish:'card'})),bar(bx,y+.01,.05,.43,.014,.35,'#bf9360'),...[-1,1].map(s=>bar(bx+s*.29,y+.33,.05,.16,.012,.36,'#d6b181',{finish:'card',rotate:[0,0,s*.6]})),bar(bx,y+.33,.3,.42,.012,.16,'#c99f6a',{finish:'card',rotate:[.6,0,0]}),box(bx-.08,y+.18,.02,.18,.2,.2,'#3f77b5',{finish:'gloss'}),box(bx+.12,y+.16,.06,.14,.16,.22,'#e58aa5',{finish:'satin'}),...[[-.1,.16],[.14,-.08],[.04,.18]].map(([x,z])=>ball(bx+x,y+.24,z,.07,.045,.06,'#f4f6f5',{finish:'matte',segments:[8,6]})));
 // 저울 · 테이프 커터
 out.push(box(-.73,y+.04,.08,.36,.07,.36,'#dfe4e5',{finish:'satin',cornerRadius:.012}),box(-.73,y+.085,.06,.32,.02,.3,INOX,S),box(-.73,y+.05,.265,.18,.05,.02,'#17506e',{finish:'glow'}),...parcel(-.73,y+.096,.05,.24,.16,.22,'#d6b181',.1),box(.28,y+.035,.26,.12,.06,.24,DARK,{finish:'satin',cornerRadius:.01}),lathe(.28,y+.11,.24,[[.035,-.03],[.075,-.03],[.075,.03],[.035,.03]],'#d9a24e',{rotate:SIDE,finish:'gloss'}));
 return out;
}
/** 골판지 꽂이 — 크기별로 세워 둔 접은 상자 */
const cartonRack=()=>[...[-1,1].map(s=>bar(s*.86,.75,0,.05,1.5,.66,'#3f6f94',P)),...[.1,.8,1.48].map(y=>bar(0,y,0,1.72,.04,.66,'#3f6f94',P)),...[.12,.82].flatMap((y,j)=>Array.from({length:13},(_,i)=>bar(R(-.76+i*.127),R(y+.28-(i%4)*.02),.02,.035,R(.54-(i%4)*.04),.6,cycle(['#c99f6a','#d6b181','#bf9360','#cba873'],i+j),{finish:'card',rotate:[0,0,(i%3-1)*.03]}))).flat(),...parcel(-.4,1.5,0,.5,.3,.4,'#c99f6a',.1),...parcel(.3,1.5,.02,.4,.24,.36,'#d6b181',-.1),cyl(.72,1.6,0,.1,.2,'#e3eef2',{finish:'gloss'})];
/** 컨베이어 위의 포장을 마친 상자 줄 — 비전 검사 문틀을 지난다 */
const packLine=(w=4.2)=>[...conveyor(w,.6,.72,{legs:4,frame:'#3f6f94'}),...[-1.75,-1.1,-.4,.95,1.6].flatMap((x,i)=>parcel(x,.722,0,[.42,.34,.46,.4,.36][i],[.3,.22,.34,.26,.3][i],[.4,.34,.42,.38,.34][i],cycle(['#c99f6a','#d6b181','#bf9360'],i),(i%3-1)*.08)),...[-1,1].map(s=>bar(.3,.75,s*.36,.1,1.5,.07,'#dfe4e5',P)),box(.3,1.54,0,.3,.14,.82,'#dfe4e5',{...P,cornerRadius:.02}),box(.3,1.465,0,.2,.012,.5,'#d9f2ff',{finish:'glow'}),...beacon(.3,1.6,.3,.8),box(.3,1.12,.4,.24,.18,.03,DARK,{finish:'satin',cornerRadius:.01}),box(.3,1.12,.417,.2,.14,.004,'#5fae62',{finish:'glow'})];

// ── 물류 로봇 구역 ──
/** 선반을 떠받쳐 나르는 납작한 로봇 — 앞이 +Z. 가운데 (x, z) */
const amr=(x=0,z=0,m='#e8762c')=>[slab(x,.17,z,.72,.2,.96,m,{r:.12,bevel:.02,finish:'gloss'}),slab(x,.075,z,.68,.07,.9,DARK,{r:.12,finish:'satin'}),cyl(x,.29,z,.25,.05,'#4a555b',{...S}),cyl(x,.32,z,.2,.02,'#2f373c'),box(x,.17,R(z+.482),.46,.05,.012,'#9fe8ff',{finish:'glow'}),box(x,.2,R(z-.482),.3,.04,.012,'#ff8f7a',{finish:'glow'}),...[-1,1].flatMap(s=>[cyl(R(x+s*.3),.07,z,.07,.06,'#22282c',{rotate:SIDE,finish:'rubber'}),cyl(R(x+s*.31),.17,R(z+.42),.035,.05,'#1d2327',{finish:'gloss'})])];
/** 이동 선반 — 네 면에서 꺼내는 다섯 단에 색색의 상자가 꽂혔다. 밑에 로봇이 들어간다 */
const podShelf=(x=0,z=0,seed=0)=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(R(x+sx*.46),1.08,R(z+sz*.46),.045,2.16,.045,'#dfe4e5',P))),...[.4,.76,1.12,1.48,1.84].flatMap((y,j)=>[bar(x,y,z,.96,.03,.96,'#dfe4e5',P),...[-.3,0,.3].flatMap((d,i)=>[bar(R(x+d),R(y+.13),R(z+.32),.27,.22,.3,cycle(['#3f77b5','#d9b98a','#5b8f6a','#d9b98a','#e3b62f'],i+j*2+seed),{finish:'satin'}),bar(R(x+.32),R(y+.13),R(z-.08+d*.6),.3,.22,.17,cycle(['#d9b98a','#3f77b5','#e58a5a','#5b8f6a'],i+j+seed),{finish:'satin'})])]),...[-1,1].flatMap(t=>[bar(R(x+t*.46),2.14,z,.045,.045,.96,'#dfe4e5',P),bar(x,2.14,R(z+t*.46),.96,.045,.045,'#dfe4e5',P)]),...[-.24,.24].map((d,i)=>bar(R(x+d),1.93,R(z-.24),.44,.16,.4,cycle(['#d9b98a','#e3b62f','#5b8f6a'],i+seed),{finish:'satin'}))];
const amrWithPod=(m,seed)=>[...amr(0,0,m),...podShelf(0,0,seed)];
/** 로봇 구역 바닥 — 격자 길과 위치 표식, 사람이 들어가지 않는 노란 경계 */
const amrFloor=(w=6.4,d=3.9)=>{const out=[box(0,.003,0,w,.006,d,'#dfe3e2',{finish:'satin'}),...[-1,1].flatMap(s=>[box(0,.0075,s*(d/2-.05),w,.003,.1,YELLOW,{finish:'matte'}),box(s*(w/2-.05),.0075,0,.1,.003,d-.2,YELLOW,{finish:'matte'})])];
 const nx=5,nz=3;for(let i=0;i<nx;i++)out.push(box(R((i-(nx-1)/2)*1.25),.0072,0,.05,.0024,d-.3,'#3f77b5',{finish:'matte'}));for(let j=0;j<nz;j++)out.push(box(0,.0066,R((j-1)*1.25),w-.3,.0024,.05,'#3f77b5',{finish:'matte'}));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push(box(R((i-(nx-1)/2)*1.25),.0085,R((j-1)*1.25),.22,.003,.22,'#26292c',{finish:'matte'}),box(R((i-(nx-1)/2)*1.25),.0102,R((j-1)*1.25),.09,.003,.09,'#f4f6f5',{finish:'matte'}));return out;};
/** 충전기에 꽂힌 로봇 — 벽 쪽 충전 기둥 */
const amrCharger=()=>[box(0,.42,-.62,.5,.84,.22,'#dfe4e5',{...P,cornerRadius:.03}),box(0,.66,-.505,.3,.14,.006,'#5fd08a',{finish:'glow'}),box(0,.18,-.5,.24,.12,.06,DARK),...amr(0,.02,'#e8762c')];
/** 집품 자리 — 불빛 선반(지시등)에 담을 상자가 놓인 스테이션 */
const pickStation=()=>[surface(slab(0,.8,0,1.7,.04,.6,INOX,{...S,r:.01})),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.8,.39,sz*.24,.05,.78,.05,'#3f6f94',P))),...[-.55,0,.55].flatMap((x,i)=>[box(x,.93,.0,.46,.22,.42,cycle(['#3f77b5','#5b8f6a','#3f77b5'],i),{finish:'satin',cornerRadius:.02}),box(x,1.035,0,.4,.02,.36,'#26323a',{finish:'matte'}),...(i===1?parcel(x,.98,0,.22,.12,.2,'#d6b181',.2):mailer(x,.98,.02,.24,.2,cycle(['#e58aa5','#8fb7d9'],i),.3))]),...[-1,1].map(s=>bar(s*.82,1.3,-.26,.04,1.0,.04,'#3f6f94',P)),box(0,1.8,-.26,1.7,.1,.06,'#3f6f94',P),...[-.55,0,.55].map((x,i)=>box(x,1.8,-.226,.16,.06,.008,i===1?'#5fd08a':'#59646a',{finish:i===1?'glow':'satin'}))];

// ── 현장사무소 ──
/** 벽에 붙인 설계 도면 — 청사진 두 장과 흰 도면 */
const drawingWall=()=>{const sheet=(x,y,w,h,blue)=>{const line=blue?'#cfe2f2':'#5b7d9c',L=(dx,dy,a,b,z=.012)=>bar(R(x+dx*w),R(y+dy*h),z,R(a*w),R(b*h),.003,line,{finish:'matte'});return [box(x,y,.006,w,h,.01,blue?'#2c5a94':'#f8f8f3',{finish:'matte',cornerRadius:.003}),L(0,.42,.9,.012),L(0,-.42,.9,.012),L(-.45,0,.01,.84),L(.45,0,.01,.84),L(-.1,.2,.5,.014),L(-.1,-.22,.5,.014),L(-.35,-.01,.012,.43),L(.15,-.01,.012,.43),L(-.1,.0,.5,.01),L(-.18,.1,.01,.2),L(-.02,-.11,.01,.22),L(.31,.22,.16,.012),L(.31,.12,.16,.012),L(.31,.02,.16,.012),L(.31,-.3,.22,.16)];};return [box(0,.6,-.004,2.9,1.2,.012,'#b9a27e',{finish:'wood'}),...sheet(-.94,.62,.86,1.0,true),...sheet(0,.62,.86,1.0,false),...sheet(.94,.62,.86,1.0,true),...[-1.28,-.6,-.34,.34,.6,1.28].map((x,i)=>cyl(x,1.1,.02,.016,.012,cycle(['#d4483b','#e3b62f'],i),{rotate:FACE,sides:10}))].map(p=>({...p,position:[p.position[0],p.position[1],R(p.position[2]+.01)]}));};
/** 공사 중인 건물 모형 — 기둥과 바닥판만 선 골조 옆에 노란 타워 크레인 */
function siteModel(){
 const y=.78,out=[slab(0,.755,0,1.6,.05,.95,'#d8c7a6',{r:.01,finish:'wood'}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.72,.365,sz*.4,.06,.73,.06,FRAME,P))),bar(0,.3,0,1.44,.04,.8,FRAME,P),box(0,y+.008,0,1.5,.016,.86,'#a9b089',{finish:'matte'}),box(.02,y+.02,.33,1.46,.01,.14,'#8b9094',{finish:'matte'})];
 for(let f=0;f<5;f++){const h=y+.02+f*.125,w=f<4?.66:.42,x=f<4?-.28:-.4;out.push(bar(x,R(h+.115),-.08,w,.022,.46,'#d9dcd8',{finish:'matte'}));for(const dx of f<4?[-.29,0,.29]:[-.17,.17])for(const dz of [-.18,.18])out.push(bar(R(x+dx),R(h+.052),R(-.08+dz),.03,.105,.03,'#b9beba',{finish:'matte'}));}
 out.push(...[[-.5,.0],[-.12,.0],[-.31,-.0]].map(([x],i)=>bar(x,y+.75,-.08+(i-1)*.12,.012,.1,.012,'#b5653a')),bar(-.28,y+.2,.165,.66,.3,.008,'#5f9f6e',{finish:'fabric'}));
 // 타워 크레인
 const cx=.42,cz=-.12,Y={...P};out.push(box(cx,y+.03,cz,.16,.04,.16,'#b9beba'),...[-1,1].flatMap(a=>[-1,1].map(b=>bar(cx+a*.028,y+.5,cz+b*.028,.012,.94,.012,YELLOW,Y))),...Array.from({length:7},(_,i)=>bar(cx,y+.1+i*.13,cz,.066,.01,.066,YELLOW,Y)),bar(cx-.2,y+.99,cz,1.0,.03,.03,YELLOW,Y),bar(cx-.2,y+1.03,cz,.9,.01,.01,YELLOW,Y),bar(cx,y+1.08,cz,.03,.2,.03,YELLOW,Y),rod([cx,y+1.17,cz],[cx-.6,y+1.01,cz],.004,DARK),rod([cx,y+1.17,cz],[cx+.26,y+1.01,cz],.004,DARK),box(cx+.24,y+.95,cz,.1,.08,.07,'#8d989d'),box(cx-.05,y+.95,cz+.03,.06,.06,.06,'#f4f6f5'),rod([cx-.42,y+.98,cz],[cx-.42,y+.76,cz],.004,DARK),bar(cx-.42,y+.74,cz,.1,.03,.04,'#c9702f'));
 // 자재와 트럭
 out.push(box(.5,y+.05,.17,.16,.05,.07,YELLOW,{finish:'satin'}),box(.6,y+.045,.17,.05,.055,.07,'#f4f6f5',{finish:'satin'}),box(.16,y+.04,.2,.12,.04,.08,'#b98a55'),box(.62,y+.05,-.3,.14,.07,.1,'#5b8fb8',{finish:'satin'}));
 return out;
}
/** 공사 현장이 내다보이는 창 — 골조와 타워 크레인 */
const siteWindow=()=>{const w=1.7,h=1.0,F={finish:'matte'},Z=.03;return [box(0,h/2,.012,w,h,.024,'#cfe3ee',{finish:'gloss'}),ext('z',[[-w/2,.03],[w/2,.03],[w/2,.24],[.2,.2],[-.4,.26],[-w/2,.2]],.004,'#c9b795',{at:Z,...F}),...[0,1,2,3].flatMap(k=>[bar(-.38,R(.3+k*.13),Z+.003,.5,.022,.004,'#8d989d',F),...(k<3?[-.6,-.38,-.16].map(x=>bar(x,R(.365+k*.13),Z+.003,.022,.12,.004,'#a7b0b3',F)):[])]),
 bar(.3,.52,Z+.004,.03,.72,.004,'#d99a22',F),bar(.12,.86,Z+.005,.98,.03,.004,'#d99a22',F),bar(.5,.8,Z+.006,.1,.09,.004,'#59646a',F),rod([.3,.95,Z+.004],[-.34,.87,Z+.004],.005,'#59646a'),rod([-.2,.85,Z+.004],[-.2,.66,Z+.004],.005,'#59646a'),bar(-.2,.65,Z+.004,.14,.035,.004,'#b0523a',F),
 ...[[0,h-.02,w+.06,.06],[0,.02,w+.06,.06]].map(([x,y,a,b])=>bar(x,y,.03,a,b,.06,'#f2f4f2',P)),...[-w/2,0,w/2].map(x=>bar(x,h/2,.03,.05,h,.06,'#f2f4f2',P)),box(0,-.02,.05,w+.12,.03,.1,'#dfe5e2',P)].map(p=>({...p,position:[p.position[0],R(p.position[1]+.035),p.position[2]]}));};
/** 도면 통 — 둘둘 만 도면이 꽂힌 바구니 */
const drawingRolls=()=>[lathe(0,0,0,[[0,0],[.17,0],[.2,.4],[.185,.4],[.16,.02],[0,.02]],'#59646a',P),...[[-.06,.04,.72,.1],[.05,.06,.8,-.08],[.02,-.07,.66,.04],[-.08,-.05,.76,-.12],[.09,-.03,.7,.14]].map(([x,z,h,t],i)=>cyl(R(x+t*.2),R(h/2+.03),z,.035,h,i%2?'#e9edf0':'#6f97c4',{rotate:[0,0,-t],finish:'matte',sides:14}))];

// ── 시공 현장 ──
const RUST='#8d5236',CONC='#c4c6c1',PLANK='#c9a26a';
/** 비계를 두른 골조 — 기둥 · 바닥판과 삐져나온 철근, 앞쪽에 발판 · 난간 · 사다리가 있는 비계, 옆은 초록 보호망. 앞이 +Z */
function scaffold(){
 const out=[],bz=-.62,xs=[-2.1,-.7,.7,2.1];
 // 골조
 for(const x of [-1.85,0,1.85])out.push(bar(x,.68,bz,.3,1.36,.3,CONC,{finish:'matte'}),bar(x,1.98,bz,.3,.9,.3,CONC,{finish:'matte'}),...[-1,1].flatMap(a=>[-1,1].map(b=>bar(R(x+a*.1),2.66,R(bz+b*.1),.022,.5,.022,RUST))));
 out.push(box(0,1.45,bz,4.3,.18,.86,'#cfd1cc',{finish:'matte'}),bar(-.92,.68,bz-.02,1.55,1.3,.12,'#b9a58c',{finish:'matte'}));
 // 비계 기둥 · 가로대 · 발판
 for(const x of xs)for(const z of [.12,.92])out.push(cyl(x,1.45,z,.026,2.9,INOX,{...S,sides:8}),bar(x,.015,z,.13,.03,.13,FRAME));
 for(const z of [.12,.92])for(const y of [.25,1.4,2.55])out.push(rod([-2.12,y,z],[2.12,y,z],.02,INOX,S));for(const y of [1.86,2.2])out.push(rod([-2.12,y,.92],[2.12,y,.92],.02,'#e8762c',P));for(const x of [-2.1,2.1])for(const y of [1.4,1.95,2.55])out.push(rod([x,y,.12],[x,y,.92],.02,INOX,S));
 for(const z of [.27,.52,.77])out.push(bar(0,1.445,z,4.2,.04,.23,PLANK,{finish:'wood'}));out.push(bar(0,1.53,.93,4.2,.15,.02,YELLOW,P),...Array.from({length:10},(_,i)=>bar(-1.95+i*.43,1.53,.943,.1,.15,.004,DARK)));
 for(const [a,b]of [[-2.1,-.7],[.7,2.1]])out.push(rod([a,.25,.95],[b,1.4,.95],.017,INOX,S));out.push(rod([-.7,1.4,.95],[.7,.25,.95],.017,INOX,S));
 // 사다리 · 보호망
 out.push(...[-.16,.16].map(d=>rod([.0+d,.02,1.18],[.0+d,1.62,.97],.018,'#e8762c',P)),...Array.from({length:6},(_,i)=>rod([-.16,R(.25+i*.24),R(1.15-i*.031)],[.16,R(.25+i*.24),R(1.15-i*.031)],.012,'#e8762c',P)),box(2.14,1.55,.52,.012,2.6,.84,'#4f9f6a',{finish:'glass'}),...[-1.4].map(x=>box(x,2.0,.1,1.36,1.0,.012,'#4f9f6a',{finish:'glass'})));
 return out;
}
/** 받침에 걸친 기둥 철근망 — 굵은 주철근에 띠철근을 촘촘히 감았다 */
const rebarCage=()=>{const h=.2,y=.82;return [...[-.9,.9].flatMap(x=>[rod([x,.008,-.34],[x,.6,-.1],.022,YELLOW,P),rod([x,.008,.34],[x,.6,.1],.022,YELLOW,P),bar(x,.6,0,.07,.05,.62,YELLOW,P)]),...[-h,0,h].flatMap(a=>[-h,0,h].filter(b=>a||b).map(b=>rod([-1.35,R(y+a),b],[1.35,R(y+a),b],.014,RUST,{finish:'matte'}))),...Array.from({length:12},(_,i)=>{const x=R(-1.15+i*.21);return tube([[x,y-h-.02,-h-.02],[x,y+h+.02,-h-.02],[x,y+h+.02,h+.02],[x,y-h-.02,h+.02]],.01,'#a5654a',{closed:true,finish:'matte',bend:.02});})];};
/** 바닥에 묶어 둔 철근 다발 */
const rebarBundle=()=>[...[-.9,.9].map(x=>bar(x,.04,0,.1,.08,.8,PLANK,{finish:'wood'})),...[-.24,.02,.27].flatMap((z,k)=>[[0,0],[.05,0],[-.05,0],[.025,.045],[-.025,.045]].map(([d,u],i)=>rod([-1.15+((i+k)%3)*.05,R(.1+u),R(z+d)],[1.1+((i*2+k)%3)*.05,R(.1+u),R(z+d)],.018,cycle([RUST,'#a5654a'],i+k),{finish:'matte'}))),...[-.7,.7].flatMap(x=>[-.24,.02,.27].map(z=>box(x,.115,z,.03,.13,.17,'#59646a')))];
/** 크레인 훅에 걸린 H 형강 다발 — 줄은 그림 밖의 크레인으로 이어진다 */
const craneLoad=()=>{const beam=(y,z)=>[bar(0,y+.075,z,2.3,.02,.15,'#b0523a',P),bar(0,y,z,2.3,.14,.018,'#b0523a',P),bar(0,y-.075,z,2.3,.02,.15,'#b0523a',P)];return [...beam(.085,-.1),...beam(.085,.1),...beam(.27,0),...[-1,1].flatMap(s=>[-1,1].map(t=>rod([0,1.02,0],[s*.72,.0+.36,t*.1],.012,'#e3b62f',{finish:'satin'}))),...[-.72,.72].map(x=>bar(x,.18,0,.04,.38,.4,'#e3b62f',{finish:'satin'})),
 tube([[0,1.22,0],[0,1.14,0],[.07,1.08,0],[.05,1.0,0],[-.03,1.0,0],[-.05,1.05,0]],.026,'#59646a',{...S,bend:.03}),box(0,1.38,0,.26,.32,.14,YELLOW,{...P,cornerRadius:.04}),cyl(0,1.4,.075,.1,.02,DARK,{rotate:FACE}),...[-.06,.06].map(x=>rod([x,1.5,0],[x,1.72,0],.01,DARK))];};
/** 측량기 — 노란 삼각대 위의 토털 스테이션 */
const totalStation=()=>[...[0,1,2].map(i=>{const a=i/3*PI*2+.5;return rod([R(Math.cos(a)*.05),1.26,R(Math.sin(a)*.05)],[R(Math.cos(a)*.42),.006,R(Math.sin(a)*.42)],.022,YELLOW,P);}),cyl(0,1.28,0,.09,.03,DARK),cyl(0,1.32,0,.06,.05,'#59646a',S),...[-1,1].map(s=>box(s*.09,1.46,0,.04,.24,.1,'#f4f6f5',{finish:'satin',cornerRadius:.012})),box(0,1.35,0,.22,.05,.12,'#e8762c',{finish:'satin',cornerRadius:.012}),cyl(0,1.47,0,.055,.2,'#e8762c',{rotate:FACE,finish:'satin'}),cyl(0,1.47,.105,.04,.02,'#1d2327',{rotate:FACE,finish:'gloss'}),box(0,1.585,0,.2,.03,.05,DARK,{finish:'satin',cornerRadius:.01})];

// ── 출입 안전게이트 ──
/** 덤프트럭 — 흙을 실은 노란 적재함. 앞이 +Z */
function dumpTruck(){
 const body='#e2a02c',out=[bar(0,.66,-.2,.8,.18,3.9,DARK,P),box(0,.62,1.98,1.78,.34,.16,'#59646a',{...P,cornerRadius:.03}),ext('x',[[.86,.72],[2.04,.72],[2.06,1.28],[1.9,2.08],[1.0,2.14],[.86,2.0]],1.76,'#f1f2ee',{...P,bevel:.03}),
  ext('x',[[2.062,1.3],[2.075,1.3],[1.93,2.0],[1.917,2.0]],1.5,'#26313a',{finish:'gloss'}),...[-1,1].flatMap(s=>[ext('x',[[1.12,1.32],[1.9,1.32],[1.78,1.95],[1.12,1.98]],.012,'#26313a',{at:s*.884,finish:'gloss'}),bar(s*.889,1.18,1.46,.008,.02,.8,'#59646a'),box(s*.98,1.62,1.96,.1,.3,.1,DARK,{finish:'satin',cornerRadius:.02}),rod([s*.86,1.8,1.92],[s*.97,1.76,1.95],.014,DARK),box(s*.62,.78,2.058,.3,.14,.03,'#fff3cf',{finish:'glow',cornerRadius:.02})]),box(0,1.02,2.055,1.1,.24,.02,'#2f373c',{finish:'satin',cornerRadius:.02}),bar(0,.62,2.066,.5,.12,.01,'#e9ecea'),
  // 적재함과 흙
  extH('y',[[-.94,-2.12],[.94,-2.12],[.94,.72],[-.94,.72]],[[[-.86,-2.04],[.86,-2.04],[.86,.64],[-.86,.64]]],.78,body,{at:1.36,...P}),box(0,1.02,-.7,1.8,.12,2.8,body,P),...[-1,1].flatMap(s=>[...[-1.7,-1.0,-.3,.4].map(z=>bar(s*.955,1.36,z,.05,.76,.09,'#cf8f22',P)),bar(s*.95,1.74,-.7,.09,.06,2.9,'#cf8f22',P)]),ext('x',[[.72,1.7],[1.35,2.2],[1.35,2.26],[.72,1.78]],1.86,body,P),
  ext('x',[[-2.02,1.5],[-1.75,1.72],[-1.3,1.86],[-.85,1.96],[-.45,1.94],[-.05,1.82],[.35,1.68],[.62,1.5]],1.7,'#84654a',{finish:'matte',bevel:.16,crease:60}),...Array.from({length:16},(_,i)=>{const z=R(-1.75+((i*7)%16)*.145),x=R(-.62+((i*5)%11)*.124),k=.1+(i%4)*.03;return ball(x,R(1.9-Math.abs(z+.7)**2*.24-Math.abs(x)*.12),z,k*1.3,R(k*.7),k*1.2,cycle(['#8f7050','#765a3f','#84654a'],i),{finish:'matte',segments:[8,5]});})];
 for(const z of [1.42,-.72,-1.62])for(const s of [-1,1])out.push(cyl(s*.76,.42,z,.42,.3,'#24292c',{rotate:SIDE,finish:'rubber'}),cyl(s*.915,.42,z,.22,.02,'#cbd2d5',{rotate:SIDE,...S}),cyl(s*.925,.42,z,.08,.03,'#59646a',{rotate:SIDE}));
 out.push(cyl(.5,2.2,1.4,.07,.12,'#ef8a2a',{finish:'glow'}));return out;
}
/** 세륜장 바닥 — 물이 고인 강철 격자 */
const washFloor=(w=2.9,d=4.6)=>[slab(0,.003,0,w,.006,d,'#8fb0bf',{r:.3,finish:'gloss'}),box(0,.0072,0,w-.5,.003,d-.7,'#4d5a61',{finish:'satin'}),...Array.from({length:12},(_,i)=>box(0,.0095,R(-d/2+.55+i*(d-1.1)/11),w-.56,.002,.07,'#b9c4c9',{finish:'steel'}))];
/** 세륜기 옆 분사대 — 낮은 통에서 바퀴로 물줄기를 뿜는다. 물줄기는 앞(+X)으로 나간다 */
const washSide=()=>[box(-.06,.26,0,.16,.52,3.0,'#2f78ad',{...P,cornerRadius:.02}),bar(-.06,.56,0,.12,.05,3.0,YELLOW,P),...Array.from({length:7},(_,i)=>{const z=R(-1.26+i*.42);return [cyl(.03,.34,z,.03,.05,INOX,{rotate:SIDE,...S,sides:10}),{shape:'cylinder',position:[.16,.38,z],size:[.075,.24,.075],material:'#dff1f8',finish:'glass',top:.2,rotate:[0,0,PI/2+.25]}];}).flat()];
/** 전신 회전 게이트 — 파란 우리 안에서 세 날개가 돈다 */
const gateTurnstile=()=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.72,1.12,sz*.62,.07,2.24,.07,'#2f6fa8',P))),...[-1,1].flatMap(s=>[bar(s*.72,2.28,0,.09,.1,1.32,'#2f6fa8',P),bar(0,2.28,s*.62,1.52,.1,.09,'#2f6fa8',P)]),bar(.1,2.28,0,.1,.08,1.24,'#2f6fa8',P),box(.1,.012,0,1.2,.024,1.2,'#59646a',P),bar(.1,1.13,0,.08,2.2,.08,INOX,S),...[25,145,265].flatMap(a=>{const c=Math.cos(a*PI/180),n=Math.sin(a*PI/180);return [.35,.6,.85,1.1,1.35,1.6,1.85].map(y=>rod([.1,y,0],[.1+c*.54,y,n*.54],.018,INOX,S)).concat(rod([.1+c*.54,.35,n*.54],[.1+c*.54,1.85,n*.54],.018,INOX,S));}),
 ...[.4,.75,1.1,1.45,1.8].map(y=>bar(-.72,y,0,.03,.03,1.2,'#2f6fa8',P)),box(-.72,1.15,.66,.2,.36,.1,DARK,{finish:'satin',cornerRadius:.02}),box(-.72,1.22,.713,.13,.12,.006,'#7fd0c0',{finish:'glow'}),cyl(-.35,2.28,.665,.05,.02,'#5fae62',{rotate:FACE,finish:'glow'}),cyl(-.2,2.28,.665,.05,.02,'#d4483b',{rotate:FACE,finish:'gloss'})];
/** 보호구 착용 거울 — 왼쪽은 안전모 · 조끼 · 안전대를 갖춘 사람 그림, 오른쪽은 전신 거울 */
const ppeMirror=()=>[...[-1,1].map(s=>[bar(s*.82,1.05,0,.06,2.1,.06,FRAME,P),bar(s*.82,.03,0,.07,.06,.5,FRAME,P)]).flat(),box(0,1.98,.01,1.62,.24,.05,'#2f9a5c',{finish:'satin',cornerRadius:.015}),bar(-.6,1.98,.04,.05,.15,.008,'#f6f8f5'),bar(-.6,1.98,.04,.15,.05,.008,'#f6f8f5'),bar(.12,1.98,.04,1.0,.05,.006,'#f6f8f5'),
 box(-.4,1.05,0,.76,1.56,.04,'#f6f6f0',{finish:'satin'}),box(.4,1.05,0,.76,1.56,.04,'#59646a',P),box(.4,1.05,.024,.68,1.48,.008,'#cfe0e6',{finish:'chrome'}),ext('z',[[.12,.7],[.28,.7],[.7,1.5],[.7,1.7],[.62,1.7]],.003,'#edf6f9',{at:.03,finish:'gloss'}),
 // 사람 그림
 cyl(-.4,1.56,.026,.085,.01,'#d9a98a',{rotate:FACE}),ext('z',[[-.52,1.6],[-.28,1.6],[-.29,1.66],...arc(-.4,1.64,.1,10,170,8),[-.51,1.66]],.01,'#f0b23a',{at:.03,finish:'satin'}),ext('z',[[-.56,1.42],[-.24,1.42],[-.27,.98],[-.53,.98]],.01,'#ef7a2a',{at:.026,finish:'satin'}),...[1.12,1.26].map(y=>bar(-.4,y,.033,.29,.035,.004,'#f3f3d9')),...[-1,1].flatMap(s=>[ext('z',[[-.4+s*.17,1.42],[-.4+s*.23,1.38],[-.4+s*.26,.98],[-.4+s*.2,.98]],.01,'#3f5f86',{at:.026}),ext('z',[[-.4+s*.02,.97],[-.4+s*.13,.97],[-.4+s*.12,.46],[-.4+s*.04,.46]],.01,'#34454f',{at:.026}),bar(-.4+s*.085,.42,.028,.12,.07,.01,'#26292c'),rod([-.4+s*.1,1.4,.036],[-.4-s*.02,1.0,.036],.01,'#e3b62f')])];
/** 가설 울타리 한 칸 — 흰 골판에 파란 띠, 위에 경광등 */
const siteFence=(w=1.4)=>[box(0,1.08,0,w,2.04,.03,'#eef1ee',P),...Array.from({length:Math.round(w/.2)},(_,i)=>bar(-w/2+.1+i*.2,1.08,.02,.03,2.04,.02,'#d6dcd8',P)),box(0,1.72,.034,w,.34,.008,'#3f77b5',{finish:'satin'}),box(0,.36,.034,w,.1,.008,YELLOW,{finish:'satin'}),...[-1,1].map(s=>bar(s*(w/2-.03),1.08,-.03,.06,2.16,.06,FRAME,P)),...[-1,1].map(s=>rod([s*(w/2-.1),1.5,-.05],[s*(w/2-.1),.02,-.4],.02,FRAME,P)),cyl(0,2.15,0,.05,.1,'#ef5a3a',{finish:'glow'})];
/** 차량 출입문 틀 — 트러스 보와 기둥. 전광판은 보 앞면에 단다 */
const sitePortal=(w=3.4)=>[...[-1,1].flatMap(s=>[bar(s*(w/2-.1),1.5,0,.2,3.0,.2,'#2f6fa8',P),bar(s*(w/2-.1),.02,0,.36,.04,.36,FRAME,P),...Array.from({length:5},(_,i)=>bar(s*(w/2-.1),.25+i*.24,.102,.2,.12,.004,i%2?DARK:YELLOW))]),...[1.98,3.02].map(y=>bar(0,y,0,w-.3,.09,.16,'#2f6fa8',P)),...Array.from({length:6},(_,i)=>rod([-1.35+i*.45,2.0,0],[-1.12+i*.45,3.0,0],.022,'#2f6fa8',P)),bar(0,2.5,-.03,w-.4,.96,.05,'#39434a',P)];

// ── 온실 ──
/** 토마토 한 줄 — 배지 통에서 유인 줄을 타고 오른 덩굴에 붉은 송이가 달렸다. 길이 방향은 z, l 길이 */
function tomatoRow(l=3.3,seed=0){
 const n=Math.round(l/.66),out=[...[-1,1].map(k=>bar(0,.2,R(k*(l/2-.3)),.2,.4,.05,'#e9ecea',P)),box(0,.46,0,.3,.14,l,'#f4f6f5',{finish:'satin',cornerRadius:.03}),bar(0,.535,0,.2,.02,l-.04,'#6b5546',{finish:'matte'}),rod([0,2.2,-l/2],[0,2.2,l/2],.014,INOX,S),...[-1,1].map(s=>bar(0,1.36,R(s*(l/2-.02)),.04,1.7,.04,INOX,S)),rod([.2,.04,-l/2+.05],[.2,.04,l/2-.05],.04,'#e9ecea',P)];
 for(let i=0;i<n;i++){const z=R(-l/2+l/n*(i+.5)),q=(i+seed)%3;out.push(rod([0,.54,z],[0,2.2,z],.014,'#5f8f4a'));
  // 겹잎 — 줄기에서 양옆 · 앞뒤로 번갈아 처진다
  for(let k=0;k<11;k++){const y=.78+k*.137,dir=k*137+i*50+seed*30,tone=[-.18,.02,.16][(k+i)%3];out.push(leaf(0,R(y),z,R(.4-(k>8?.1:0)),.24,dir,22+(k%3)*12,'#4f8f45',{tone,finish:'leaf'}));}
  // 송이 — 아래는 붉게 익고 위는 아직 푸르다
  for(const [y,s]of [[.8,1],[1.18,1],[1.0,-1],[1.56,1]]){const m=y>1.5?(q?'#e8a03a':'#9bb84a'):y>1.1&&q===1?'#e8602f':'#d8332a',zz=R(z+((q+Math.round(y*5))%3-1)*.09);out.push(ball(R(s*.2),R(y),zz,.062,.058,.062,m,{finish:'gloss',segments:[10,7]}),ball(R(s*.21),R(y-.1),R(zz+.045),.06,.056,.06,m,{finish:'gloss',segments:[10,7]}));}}
 return out;
}
/** 유리 온실 벽 — 흰 살 사이의 유리 너머로 밭과 하늘이 비친다. w 폭 */
const glassWall=(w,cols)=>[box(0,1.19,.004,w,2.38,.008,'#cfe6ee',{finish:'gloss'}),ext('z',[[-w/2+.03,.36],[w/2-.03,.36],[w/2-.03,.78],[w*.3,.92],[w*.1,.8],[-w*.12,.96],[-w*.33,.82],[-w/2+.03,.9]],.003,'#a9cfa0',{at:.0105,finish:'matte'}),box(0,.18,.02,w,.36,.03,'#dfe5e2',P),...[.38,1.36,2.35].map(y=>bar(0,y,.03,w,.05,.05,'#f6f8f6',P)),...Array.from({length:cols+1},(_,i)=>bar(R(-w/2+.025+i*(w-.05)/cols),1.19,.03,.05,2.38,.05,'#f6f8f6',P))];
/** 온실 지붕 틀 — 박공 서까래와 마룻대. 유리는 걷어 냈다 */
const glassRoof=(w=6.7,d=5.4)=>{const h=.66,z=[-d/2+.03,-d/6,d/6,d/2-.03],W={...P};return [...z.flatMap(k=>[rod([-w/2+.03,.03,k],[0,h,k],.026,'#f6f8f6',W),rod([w/2-.03,.03,k],[0,h,k],.026,'#f6f8f6',W)]),rod([0,h,-d/2],[0,h,d/2],.03,'#f6f8f6',W),...[-1,1].flatMap(s=>[rod([s*(w/2-.03),.03,-d/2],[s*(w/2-.03),.03,d/2],.03,'#f6f8f6',W),rod([s*w/4,h/2+.015,-d/2],[s*w/4,h/2+.015,d/2],.018,'#f6f8f6',W)])];};
/** 온실 지붕을 받치는 가는 기둥 */
const glassPost=()=>[bar(0,1.195,0,.06,2.39,.06,'#f6f8f6',P),bar(0,.015,0,.16,.03,.16,'#dfe5e2',P)];
/** 수확 수레 — 토마토가 가득한 상자를 실었다 */
const harvestCart=(fruit='#d8392c')=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.34,sz*.5,{r:.06}))),bar(0,.17,0,.8,.05,1.24,FRAME,P),tube([[-.34,.18,-.58],[-.34,.98,-.66],[.34,.98,-.66],[.34,.18,-.58]],.02,FRAME,{...P,bend:.08}),...[-.29,.29].flatMap(z=>[[.31,'#3f77b5'],[.56,'#3f77b5']].flatMap(([y,m])=>[extH('y',roundRect(.7,.52,.03,0,z),[roundRect(.62,.44,.02,0,z)],.22,m,{at:y,finish:'satin'}),bar(0,R(y-.09),z,.62,.02,.44,m)])),...[-.29,.29].flatMap(z=>[-.2,0,.2].flatMap(x=>[-.13,.01,.14].map(q=>ball(R(x+(q>0?.05:0)),.64,R(z+q),.085,.075,.08,fruit,{finish:'gloss',segments:[10,7]}))))];

// ── 수직농장 ──
/** 분홍 재배등이 켜진 재배 선반 — 다섯 단에 상추가 줄지어 자란다. 앞이 +Z */
function farmRack(w=2.4){
 const out=[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*(w/2-.03),1.17,sz*.32,.05,2.34,.05,'#f1f4f3',P))),bar(0,1.17,-.335,w-.08,2.3,.012,'#f4a9d4',{finish:'glow'})];
 for(const [j,y]of [.22,.66,1.1,1.54,1.98].entries()){out.push(box(0,y,0,w-.06,.07,.64,'#fde9f4',{finish:'satin',cornerRadius:.01}),...[-.2,.2].map(z=>bar(0,R(y+.37),z,w-.08,.03,.06,'#ff6fc4',{finish:'glow'})));
  const n=6;for(let i=0;i<n;i++)for(const z of [.17,-.14])out.push(ball(R(-w/2+.23+i*(w-.46)/(n-1)),R(y+.095),z,.135,.09,.125,(i+j+(z>0?1:0))%4===0?'#8f4a6a':'#7fbf4f',{finish:'leaf',segments:[11,7],tone:((i+j)%3-1)*.12}));}
 return out;
}
/** 육묘 베드 — 재배등 아래 어린 싹이 줄지어 자라는 낮은 작업대 */
const seedlingBed=(w=2.1)=>[...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*(w/2-.05),.4,sz*.3,.05,.8,.05,'#f1f4f3',P))),box(0,.83,0,w,.08,.74,'#fde9f4',{finish:'satin',cornerRadius:.012}),...[-.52,.52].map(x=>bar(x,.875,0,.96,.02,.62,'#6b5a4c',{finish:'matte'})),...Array.from({length:10},(_,i)=>[-.2,0,.2].map((z,j)=>ball(R(-w/2+.15+i*(w-.3)/9),.915,z,.06,.05,.06,(i+j)%5?'#9ccf5f':'#7fbf4f',{finish:'leaf',segments:[7,5]}))).flat(),
 ...[-1,1].map(s=>bar(s*(w/2-.02),1.2,-.32,.04,.74,.04,'#f1f4f3',P)),...[-1,1].map(s=>bar(s*(w/2-.02),1.55,-.1,.04,.04,.48,'#f1f4f3',P)),...[-.14,.1].map(z=>bar(0,1.53,z,w-.06,.035,.07,'#ff6fc4',{finish:'glow'}))];
/** 갓 수확한 상추 상자 */
const lettuceCrate=()=>[extH('y',roundRect(.6,.42,.03),[roundRect(.54,.36,.02)],.16,'#f7f9f8',{at:.08,finish:'satin'}),bar(0,.015,0,.54,.03,.36,'#f7f9f8'),...[-.18,0,.18].flatMap((x,i)=>[-.09,.09].map((z,j)=>ball(x,.15,z,.1,.085,.095,(i+j)%3===1?'#8f4a6a':'#7fbf4f',{finish:'leaf',segments:[9,6],tone:((i+j)%2?.1:-.08)})))];
/** 양액 탱크 — 파란 통과 펌프, 배관 */
const nutrientTank=()=>[...[-.42,.42].flatMap((x,i)=>[cyl(x,.51,0,.34,1.02,i?'#4f9f8a':'#3f77b5',{finish:'satin'}),cyl(x,1.04,0,.2,.05,DARK),...[.3,.7].map(y=>lathe(x,y,0,[[.34,-.015],[.352,-.015],[.352,.015],[.34,.015]],'#dfe5e7'))]),box(0,.14,.5,.34,.24,.26,'#e8762c',{...P,cornerRadius:.03}),cyl(0,.32,.5,.07,.14,DARK),tube([[-.42,.14,.34],[-.42,.14,.5],[-.17,.14,.5]],.028,'#e9ecea',{bend:.05}),tube([[.42,.14,.34],[.42,.14,.5],[.17,.14,.5]],.028,'#e9ecea',{bend:.05}),tube([[0,.38,.5],[0,1.5,.5],[0,1.5,-.3]],.028,'#e9ecea',{bend:.08}),...gauge(0,1.15,.55,.06)];

// ── 농산물 선별 · 포장장 ──
/** 과일 상자 — 귤이 소복한 노란 플라스틱 상자. (x, y, z) 는 바닥 가운데 */
const fruitCrate=(x,y,z,m='#e3a52f',fruit='#ef8a22',heap=true)=>[extH('y',roundRect(.56,.4,.03,x,z),[roundRect(.5,.34,.02,x,z)],.24,m,{at:R(y+.12),finish:'satin'}),bar(x,R(y+.015),z,.5,.03,.34,m),...[-1,1].map(s=>bar(R(x+s*.1),R(y+.13),R(z+.201),.12,.05,.004,'#b9832a')),...(heap?[-.17,-.01,.16].flatMap(dx=>[-.1,.05].map(dz=>ball(R(x+dx+(dz>0?.02:0)),R(y+.235),R(z+dz),.082,.072,.08,fruit,{finish:'gloss',segments:[10,7]}))):[])];
/** 귤 선별기 — 한 줄로 구르던 귤이 카메라 함을 지나 크기별 칸으로 갈라져 상자에 담긴다. 왼쪽에서 오른쪽으로 흐른다 */
function fruitSorter(){
 const y=.9,out=[...conveyor(2.6,.7,y,{belt:'#3f8f6a',legs:3})].map(p=>({...p,position:[R(p.position[0]-1.0),p.position[1],p.position[2]]})),F=(x,z,h=y,k=0)=>ball(R(x),R(h+.062),R(z),.07,.066,.07,k?'#f2a531':'#ef8a22',{finish:'gloss',segments:[10,7]});
 for(let i=0;i<13;i++)for(const [j,z]of [-.2,0,.2].entries())if((i*3+j*5)%7&&(i<4||i>7))out.push(F(-2.2+i*.19+(j%2)*.08,z,y,(i+j)%3===0));
 // 카메라 함
 out.push(...[-1,1].map(s=>bar(-1.0,1.18,s*.38,.62,.6,.05,'#e9edee',P)),box(-1.0,1.5,0,.66,.3,.84,'#e9edee',{...P,cornerRadius:.03}),box(-1.0,1.52,.424,.4,.16,.008,'#17506e',{finish:'glow'}),box(-1.08,1.54,.43,.16,.04,.004,'#ffb45a',{finish:'glow'}),bar(-1.0,1.34,0,.5,.012,.5,'#f4fbff',{finish:'glow'}),...beacon(-1.22,1.64,-.2,.8));
 // 갈라지는 칸 셋과 그 끝의 상자
 out.push(box(1.15,.84,0,1.7,.1,1.0,INOX,{...S,cornerRadius:.01}),...[-.5,-.17,.17,.5].map(z=>bar(1.15,.96,z,1.7,.14,.03,cycle(['#e3b62f','#3f8f6a','#e3b62f'],Math.round(z*3)),P)),...[-1,1].flatMap(s=>[.45,1.85].map(x=>bar(x,.4,s*.4,.05,.8,.05,INOX,S))));
 for(const [j,z]of [-.33,0,.33].entries())for(let i=0;i<6;i++)if((i+j)%4)out.push(F(.44+i*.27,z+((i%2)*.05-.02),.885,j===1));
 return out;
}
/** 팔레트에 쌓은 과일 상자 */
const cratePallet=(fruit='#ef8a22')=>[...[-.42,0,.42].map(x=>bar(x,.05,0,.1,.1,.96,PLANK,{finish:'wood'})),...[-.36,0,.36].map(z=>bar(0,.115,z,1.2,.03,.2,PLANK,{finish:'wood'})),...[-.29,.29].flatMap(x=>[-.21,.21].flatMap(z=>[...fruitCrate(x,.13,z,'#e3a52f',fruit,false),...fruitCrate(x,.38,z,'#e3a52f',fruit,!(x>0&&z<0)),...(x>0&&z<0?fruitCrate(x,.63,z,'#e3a52f',fruit):[])]))];
/** 과일 선물 상자 더미 — 귤 그림이 찍힌 흰 상자 */
const fruitBoxes=()=>[...[-.42,0,.42].map(x=>bar(x,.05,0,.1,.1,.86,PLANK,{finish:'wood'})),bar(0,.115,0,1.16,.03,.86,PLANK,{finish:'wood'}),...[0,1,2].flatMap(k=>[-.28,.28].flatMap((x,a)=>[-.21,.21].filter((_,b)=>k<2||a===0).map(z=>[box(x,R(.24+k*.225),z,.54,.22,.4,'#f6f1e4',{finish:'card'}),bar(x,R(.352+k*.225),z,.05,.004,.4,'#ef8a22'),...(z>0?[cyl(x,R(.24+k*.225),R(z+.202),.06,.004,'#ef8a22',{rotate:FACE}),bar(x,R(.31+k*.225),R(z+.203),.05,.02,.004,'#5b8f4a')]:[]),...(x>0||k===2?[cyl(R(x+.272),R(.24+k*.225),z,.06,.004,'#ef8a22',{rotate:SIDE})]:[])]).flat()))];

// ── 선체 블록 작업장 ──
/** 용접 불꽃 — 흰 빛과 사방으로 튀는 불티 */
const weldFire=(x,y,z)=>[ball(x,y,z,.11,.11,.11,'#fffbe8',{finish:'glow',segments:[12,8]}),ball(x,y,z,.2,.2,.2,'#bfe6ff',{finish:'glass',segments:[14,10]}),...Array.from({length:26},(_,i)=>{const a=i*2.4,r=.14+((i*37)%19)/19*.42,k=i%3?.018:.028;return ball(R(x+Math.cos(a)*r),R(y+.02+((i*53)%23)/23*.3-r*.5),R(z+.04+Math.abs(Math.sin(a))*r*.6),k,k,k,i%2?'#ffb347':'#ffe08a',{finish:'glow',segments:[6,4]});})];
/** 선체 앞 블록 — 뱃머리가 왼쪽(−X)을 보고, 오른쪽 잘린 면으로 갑판과 늑골이 보인다. 아래는 붉은 방오 도장, 위는 회청색 */
function hullBlock(){
 const out=[],N=17,y0=.34,y1=2.86,dy=(y1-y0)/N,aft=2.2,beam=t=>.62+.62*Math.min(1,t*1.9)**.7+.1*t,tip=t=>t<.3?-1.75-.25*Math.sin(t/.3*PI):-1.75-.75*((t-.3)/.7)**1.25;
 for(let k=0;k<N;k++){const t=(k+.5)/N,B=beam(t),T=tip(t),x0=.35,n=9,half=[];
  for(let i=0;i<=n;i++){const u=i/n,x=x0+(T-x0)*u;half.push([R(x),R(B*(1-u**2.1)**.75)]);}
  const outline=[[aft,B],[x0,B],...half.slice(1),...half.slice(0,-1).reverse().map(([x,z])=>[x,-z]),[aft,-B]];
  out.push(ext('y',outline,R(dy+.002),t<.4?'#a8402f':t<.44?'#eef0ec':'#71879a',{at:R(y0+dy*(k+.5)),finish:'satin',crease:50}));}
 // 구상 선수
 out.push(ball(-1.86,.86,0,.62,.36,.36,'#a8402f',{finish:'satin',segments:[18,12]}));
 // 잘린 면 — 갑판과 늑골
 const X=aft+.004;out.push(ext('x',[[-1.18,1.0],[-1.0,.5],[-.6,.42],[.6,.42],[1.0,.5],[1.18,1.0],[1.24,1.6],[1.27,2.78],[-1.27,2.78],[-1.24,1.6]],.02,'#27333b',{at:X,finish:'matte'}));
 for(const y of [.98,1.62,2.24])out.push(bar(X+.03,y,0,.05,.05,2.4,'#a9b4b8',P));for(const z of [-.8,-.4,0,.4,.8])out.push(bar(X+.03,1.62,z,.05,2.3,.05,'#8d989d',P));for(const s of [-1,1])for(const y of [1.28,1.92,2.52])out.push(bar(X+.02,y,s*1.12,.04,.5,.14,'#8d989d',P));
 // 갑판 난간과 받침목
 out.push(...[-1,1].flatMap(s=>[rod([-1.5,3.02,s*.72],[2.1,3.02,s*1.2],.016,YELLOW,P),...[-1.4,-.5,.4,1.3,2.1].map(x=>{const z=s*(.72+(x+1.5)/3.6*.48);return rod([x,2.86,z],[x,3.02,z],.014,YELLOW,P);})]),...[-1.0,.2,1.4].flatMap(x=>[bar(x,.09,0,.36,.18,1.0,'#8b9094',{finish:'matte'}),bar(x,.27,0,.3,.18,.8,PLANK,{finish:'wood'})]));
 out.push(...weldFire(.95,1.06,1.2));return out;
}
/** 용접기 — 바퀴 달린 붉은 전원 장치와 감긴 케이블, 가스통 */
const welderSet=()=>[...[-1,1].flatMap(s=>[...castor(s*.2,.24,{r:.04}),cyl(s*.27,.11,-.2,.11,.05,'#262b2e',{rotate:SIDE,finish:'rubber'})]),box(0,.15,0,.5,.05,.72,FRAME,P),box(0,.46,.12,.42,.56,.46,'#c23f38',{...P,cornerRadius:.03}),box(0,.56,.353,.32,.2,.01,DARK,{finish:'satin'}),cyl(-.07,.56,.362,.035,.02,'#dfe5e7',{rotate:FACE}),box(.08,.58,.36,.1,.06,.006,'#ffb45a',{finish:'glow'}),lathe(0,0,-.24,[[0,.17],[.1,.17],[.11,.2],[.11,1.05],[.07,1.14],[.035,1.17],[.035,1.26],[0,1.26]],'#4f8f9a',{finish:'satin'}),cyl(0,1.28,-.24,.05,.05,'#c7a45a',S),...[0,1,2].map(i=>lathe(0,.77+i*.03,.12,[[.13,-.014],[.158,-.014],[.158,.014],[.13,.014]],DARK,{finish:'rubber'})),tube([[.15,.8,.15],[.36,.6,.3],[.46,.03,.5],[.3,.03,.72]],.016,DARK,{finish:'rubber',bend:.1})];
/** 선박 프로펠러 — 받침에 눕힌 청동 날개 다섯 */
const propeller=()=>{const blade=i=>{const a=i/5*PI*2+.3,c=Math.cos(a),n=Math.sin(a),r=.52;return {shape:'sphere',position:[R(c*r),R(1.0+n*r),.0],size:[.44,.27,.03],material:'#c48a3a',finish:'chrome',segments:[18,10],rotate:[.42*Math.cos(a),.42*Math.sin(a),a]};};
 return [bar(0,.06,0,1.1,.12,.7,PLANK,{finish:'wood'}),...[-1,1].map(s=>rod([s*.42,.12,-.18],[s*.05,.96,-.18],.04,FRAME,P)),bar(0,.2,-.18,.9,.08,.1,FRAME,P),cyl(0,1.0,-.18,.06,.3,FRAME,{rotate:FACE,...S}),cyl(0,1.0,0,.17,.34,'#b67c30',{rotate:FACE,finish:'chrome'}),lathe(0,1.0,.17,[[0,.2],[.06,.17],[.13,.07],[.17,0],[0,0]].reverse(),'#c48a3a',{rotate:FACE,finish:'chrome'}),...[0,1,2,3,4].map(blade)];};
// ── 제철 설비 현장 ──
/** 감아 놓은 강판 코일 — 세 개 위에 두 개. 감은 면이 앞(+Z)을 본다 */
const steelCoil=(x,y,z,r=.52,w=.9)=>[lathe(x,y,z,[[r*.42,-w/2],[r,-w/2],[r,w/2],[r*.42,w/2]],'#b4bec3',{rotate:FACE,finish:'steel'}),...[.62,.8].map(k=>lathe(x,y,R(z+w/2+.001),[[r*k-.012,-.002],[r*k,-.002],[r*k,.004],[r*k-.012,.004]],'#7d888d',{rotate:FACE})),cyl(x,y,z,R(r*.41),R(w-.1),'#39434a',{rotate:FACE,finish:'matte'}),...[.22,-.22].map(d=>lathe(x,y,R(z+d),[[r+.002,-.03],[r+.008,-.03],[r+.008,.03],[r+.002,.03]],'#3f77b5',{rotate:FACE,finish:'satin'}))];
const steelCoils=()=>[...[-1.06,0,1.06].flatMap(x=>steelCoil(x,.58,0)),...[-.53,.53].flatMap(x=>steelCoil(x,1.48,0)),...[-1.56,-.53,.53,1.56].map(x=>bar(x,.06,0,.2,.12,.8,PLANK,{finish:'wood'})),...[-1.06,0,1.06].map(x=>box(x+.3,.32,.462,.16,.12,.006,'#f7f5ee'))];
/** 천장 크레인 보 — 노란 상자 보와 권상기 */
const craneBeam=(w=6.6)=>[box(0,.17,0,w,.34,.36,YELLOW,{...P,cornerRadius:.01}),...Array.from({length:9},(_,i)=>bar(R(-w/2+.36+i*(w-.72)/8),.17,.182,.1,.33,.004,DARK)),...[-1,1].map(s=>box(s*(w/2-.12),.17,0,.24,.3,.9,'#cfa12a',P))];
/** 크레인 기둥 — 앞뒤로 벌어진 다리 */
const craneLeg=()=>[rod([0,.03,-.62],[0,2.68,-.16],.075,'#2f6fa8',P),rod([0,.03,.62],[0,2.68,.16],.075,'#2f6fa8',P),bar(0,.05,0,.2,.1,1.5,'#2f6fa8',P),bar(0,1.2,0,.09,.09,.86,'#2f6fa8',P),bar(0,2.68,0,.24,.1,.9,'#2f6fa8',P)];
/** 쇳물을 담은 래들 — 크레인 훅에 걸려 있고 주둥이로 붉은 쇳물이 보인다 */
const ladle=()=>[lathe(0,0,0,[[0,0],[.5,0],[.52,.04],[.62,.96],[.66,.98],[.66,1.06],[.56,1.06],[.54,.86],[0,.86]],'#5b5551',{finish:'matte'}),disc(0,.93,0,.555,.05,'#ff7a1f',{finish:'glow'}),...[[.1,.12,.2],[-.2,-.1,.16],[.18,-.2,.12]].map(([x,z,r])=>cyl(x,.957,z,r,.004,'#ffc04a',{finish:'glow'})),...[.24,.62].map(y=>lathe(0,y,0,[[.53+y*.1,-.04],[.575+y*.1,-.04],[.575+y*.1,.04],[.53+y*.1,.04]],'#6f6863',P)),ext('x',[[.6,.98],[.86,1.06],[.86,1.1],[.6,1.1]],.26,'#6f6863',P),...[-1,1].flatMap(s=>[cyl(s*.68,.66,0,.08,.16,'#8d989d',{rotate:SIDE,...S}),bar(s*.76,1.16,0,.07,1.06,.12,'#8d989d',S)]),bar(0,1.7,0,1.66,.13,.2,YELLOW,P),box(0,1.9,0,.34,.28,.3,YELLOW,{...P,cornerRadius:.03}),...[-.1,.1].map(x=>rod([x,2.0,0],[x,2.12,0],.014,DARK))];
/** 붉게 달아오른 강판이 지나가는 롤러 테이블 */
const hotSlab=(w=3.4)=>[...[-1,1].map(s=>bar(0,.36,s*.52,w,.3,.1,'#5b666c',P)),...Array.from({length:11},(_,i)=>cyl(R(-w/2+.17+i*(w-.34)/10),.46,0,.085,.96,'#8d989d',{rotate:FACE,...S})),...[-1.4,-.47,.47,1.4].flatMap(x=>[-1,1].map(s=>bar(x,.11,s*.52,.16,.22,.12,'#4a555b',P))),box(.1,.6,0,w-.7,.11,.72,'#ff6a1a',{finish:'glow',cornerRadius:.02}),box(.1,.659,0,w-.9,.004,.5,'#ffb23a',{finish:'glow'})];

export const OBJECTS=[
 thing('mf-robot-arm','여섯 축 산업용 로봇 팔','decor',FIX,'MF','로봇 자동화 셀|가공 라인|용접 라인','벨트 위 알루미늄 부품을 집어 올리는 주황색 다관절 로봇',robotStation()),
 thing('mf-part-belt','가공 부품 컨베이어','decor',CART,'MF','로봇 자동화 셀|가공 라인','알루미늄 하우징이 줄지어 지나가는 벨트',partBelt()),
 thing('mf-part-belt-end','가공 부품 컨베이어 (끝)','decor',CART,'MF','로봇 자동화 셀|가공 라인','신호등이 달린 부품 벨트의 끝 도막',partBelt(true)),
 thing('mf-cell-floor','로봇 셀 바닥 표시','rug',RUG,'MF','로봇 자동화 셀|위험 설비 구역','노란 띠를 두른 위험 구역 바닥',cellFloor()),
 thing('mf-cell-fence','로봇 안전 펜스','partition',FIX,'MF','로봇 자동화 셀|위험 설비 구역','노란 기둥 사이에 철망을 끼운 안전 펜스 한 칸',cellFence()),
 thing('mf-robot-console','로봇 조작 스탠드','decor',FIX,'MF','로봇 자동화 셀|자동화 설비','비상 정지 버튼과 조작 화면을 단 스탠드',robotConsole()),
 thing('mf-car-hanging','걸이에 매달린 차체','decor',FIX,'MF','완성차 조립 라인','문과 바퀴를 달기 전의 파란 차체와 노란 이송 걸이',carOnHanger()),
 thing('mf-car-nose','다음 차체의 앞머리','decor',FIX,'MF','완성차 조립 라인','벽의 문틀에서 나오는 은색 차체 앞부분',carNose()),
 thing('mf-line-portal','라인 입구 문틀','decor',FIX,'MF','완성차 조립 라인|도장 라인','차체가 드나드는 비닐 발이 달린 벽 문틀',linePortal()),
 thing('mf-overhead-rail','머리 위 이송 레일','decor',FIX,'MF','완성차 조립 라인|이송 설비','차체 걸이가 타고 가는 노란 천장 레일',overheadRail()),
 thing('mf-door-rack','차 문 공급대','decor',CART,'MF','완성차 조립 라인','차체와 같은 색의 문 네 장을 세운 바퀴 달린 걸이대',doorRack()),
 thing('mf-tyre-rack','타이어 공급대','decor',CART,'MF','완성차 조립 라인','휠을 끼운 타이어가 굴러 내려오는 두 단 선반',tyreRack()),
 thing('mf-line-floor','조립 라인 바닥 표시','rug',RUG,'MF','완성차 조립 라인|생산 라인','노란 경계선을 두른 라인 바닥 판',lineFloor()),
 thing('mf-meal-line','도시락 컨베이어','decor',CART,'MF FB','식품 가공 라인|급식 공장','밥과 반찬을 담은 도시락이 줄지어 지나가는 흰 벨트',mealLine()),
 thing('mf-tray-sealer','용기 실링기','decor',CART,'MF FB','식품 가공 라인|포장 라인','도시락 용기에 필름을 씌우는 스테인리스 포장기',traySealer()),
 thing('mf-food-bins','반찬 재료 작업대','counter',DESK,'MF FB','식품 가공 라인|급식 공장','밥 · 나물 · 김치 · 지단이 담긴 스테인리스 통',foodBins()),
 thing('mf-meal-trolley','도시락 운반 대차','decor',CART,'MF FB','식품 가공 라인|급식 공장','완성한 도시락을 다섯 단에 꽂은 스테인리스 대차',mealTrolley()),
 thing('mf-steam-kettle','회전식 조리 솥','decor',CART,'MF FB','식품 가공 라인|대량 조리장','소스를 끓이는 스테인리스 이중 솥',steamKettle()),
 thing('mf-vial-filler','바이알 무균 충전기','decor',FIX,'MF MD','무균 충전실|제약 생산','유리 격리함 안에서 주사약 병을 채우는 충전기와 장갑 구멍',vialFiller()),
 thing('mf-vial-table','바이알 집적 테이블','decor',FIX,'MF MD','무균 충전실|제약 생산','주사약 병이 빼곡히 모이는 회전 원판',vialTable()),
 thing('mf-vial-line','바이알 검사 라인','decor',CART,'MF MD','무균 충전실|제약 생산','마개를 씌운 주사약 병이 검사등 아래로 줄지어 나오는 벨트',vialLine()),
 thing('mf-vial-cart','바이알 트레이 카트','decor',CART,'MF MD','무균 충전실|제약 생산','파란 뚜껑의 약병 상자를 실은 스테인리스 카트',vialCart()),
 thing('mf-bioreactor','스테인리스 배양기','decor',FIX,'MF MD','바이오 배양실|발효실','교반 모터 · 점검창 · 압력계가 달린 배양 탱크',bioreactor()),
 thing('mf-bioreactor-small','소형 스테인리스 배양기','decor',FIX,'MF MD','바이오 배양실|발효실','종균을 키우는 작은 배양 탱크',bioreactor(.32,.78)),
 thing('mf-clean-bench','무균 작업대','decor',FIX,'MF MD','바이오 배양실|실험실','배양 접시와 플라스크가 놓인 불 켠 무균 작업대',cleanBench()),
 thing('mf-gas-cylinders','가스통 거치대','decor',FIX,'MF MD ED','바이오 배양실|실험실|용접장','사슬로 묶어 세운 산소 · 이산화탄소 · 질소 용기',gasCylinders()),
 thing('mf-bench-reactor','탁상 배양기','decor',PROP,'MF MD','바이오 배양실|실험실','분홍 배양액이 든 유리 용기와 제어기',benchReactor(),{placement:{mode:'surface',supports:['desk','counter','table','cabinet']}}),
 thing('mf-flask-row','배양 플라스크 다섯 개','decor',PROP,'MF MD','바이오 배양실|실험실','색색의 배지가 든 삼각 플라스크',flaskRow(),{placement:{mode:'surface',supports:['desk','counter','table','cabinet']}}),
 thing('mf-suit-rail','방진복 걸이','decor',CART,'MF MD','방진복 탈의실|클린룸 입구','두건이 달린 흰색 · 하늘색 방진복 다섯 벌과 흰 장화',suitRail()),
 thing('mf-air-shower','에어 샤워','fitness-equipment',FIX,'MF MD','방진복 탈의실|클린룸 입구','노즐 벽과 유리문이 달린 먼지 털이 부스',airShower()),
 thing('mf-gown-bench','탈의실 넘어가는 벤치','bench',FIX,'MF MD','방진복 탈의실|클린룸 입구','이쪽에는 평상화, 저쪽에는 장화를 둔 스테인리스 벤치',gownBench()),
 thing('mf-clean-zone','청정 구역 바닥 표시','rug',RUG,'MF MD','방진복 탈의실|클린룸 입구','벤치 너머 청정 구역의 하늘색 바닥',cleanZone()),
 thing('mf-tool-wall','공구 벽','decor',CART,'MF','설비 보전실|정비실','크기순 렌치와 망치 · 드라이버 · 톱을 건 파란 공구 판',toolWall()),
 thing('mf-motor-bench','바이스 작업대와 분해한 전동기','desk',DESK,'MF','설비 보전실|정비실','파란 바이스와 뚜껑을 연 전동기 · 회전자가 놓인 작업대',motorBench()),
 thing('mf-gantry-hoist','문형 체인 호이스트','decor',CART,'MF','설비 보전실|정비실','감속기를 체인으로 들어 올린 노란 문형 틀',gantryHoist()),
 thing('mf-pump-pallet','수리를 기다리는 전동 펌프','decor',CART,'MF','설비 보전실|정비실','팔레트에 올려 둔 파란 전동기와 펌프',pumpPallet()),
 thing('mf-parts-bins','부품 상자 벽','shelf',CART,'MF','설비 보전실|정비실|자재실','볼트와 베어링이 담긴 색색의 작은 통',partsBins()),
 thing('mf-massage-chair','안마 의자','sofa','소파 · 라운지','MF OF','근로자 휴게실|직원 휴게실','종아리 받침과 머리 쿠션이 있는 갈색 안마 의자',massageChair()),
 thing('mf-massage-chair-b','안마 의자 (회색)','sofa','소파 · 라운지','MF OF','근로자 휴게실|직원 휴게실','종아리 받침과 머리 쿠션이 있는 회색 안마 의자',massageChair('#4f5a61')),
 thing('mf-drinks-vendor','음료 자판기','decor',CART,'MF OF ED PB','근로자 휴게실|복도|대기 공간','불 켠 진열창에 캔과 병이 줄지은 빨간 자판기',drinksVendor()),
 thing('mf-fall-frame','추락 체험 틀','bench',FIX,'MF PB','안전체험장|안전 교육장','안전대와 추락 방지 장치를 매단 문형 체험 틀',fallFrame()),
 thing('mf-cpr-mat','심폐소생 실습 매트','decor',FIX,'MF PB MD ED','안전체험장|안전 교육장|응급처치 교육','상반신 마네킹과 자동 심장충격기를 놓은 매트',cprMat()),
 thing('mf-extinguishers','소화기 거치대','decor',FIX,'MF PB','안전체험장|안전 교육장','빨간 소화기 세 대를 세운 거치대',extinguishers()),
 thing('mf-helmet','벗어 둔 안전모','decor',PROP,'MF PB','근로자 휴게실|현장사무소|보전실','탁자에 벗어 둔 노란 안전모',helmet(),{placement:{mode:'surface',supports:['desk','counter','table','cabinet','roundtable','coffeetable','conference']}}),
 thing('mf-helmet-white','벗어 둔 흰 안전모','decor',PROP,'MF PB','현장사무소|보전실','책상에 벗어 둔 흰 안전모',helmet('#f4f5f2'),{placement:{mode:'surface',supports:['desk','counter','table','cabinet','roundtable','coffeetable','conference']}}),
 thing('mf-sorter-loop','순환 택배 분류기','decor',CART,'MF','자동 분류장|물류 터미널','트랙을 도는 택배가 다섯 행선지 슈트로 떨어지는 분류기',sorterLoop()),
 thing('mf-parcel-bag','행선지 포대 대차','decor',CART,'MF','자동 분류장|물류 터미널','분류한 택배가 쌓인 파란 포대',parcelBag()),
 thing('mf-parcel-bag-green','행선지 포대 대차 (초록)','decor',CART,'MF','자동 분류장|물류 터미널','분류한 택배가 쌓인 초록 포대',parcelBag('#5b8f6a')),
 thing('mf-pack-bench','선반 달린 포장 작업대','desk',DESK,'MF RT','포장 · 검수대|온라인 출고장','열린 상자 · 저울 · 테이프와 완충재 롤을 갖춘 작업대',packBench()),
 thing('mf-carton-rack','골판지 상자 꽂이','shelf',CART,'MF RT','포장 · 검수대|온라인 출고장','크기별로 세워 둔 접은 상자',cartonRack()),
 thing('mf-pack-line','포장 상자 검수 컨베이어','decor',CART,'MF RT','포장 · 검수대|온라인 출고장','포장을 마친 상자가 검사 문틀을 지나는 벨트',packLine()),
 thing('mf-amr','물류 로봇','decor',CART,'MF RT','물류 로봇 구역|자동화 창고','선반을 떠받쳐 나르는 납작한 주황 로봇',amr()),
 thing('mf-amr-pod','선반을 실은 물류 로봇','decor',CART,'MF RT','물류 로봇 구역|자동화 창고','색색의 상자가 꽂힌 이동 선반을 든 주황 로봇',amrWithPod('#e8762c',0)),
 thing('mf-amr-pod-b','선반을 실은 물류 로봇 (둘째)','decor',CART,'MF RT','물류 로봇 구역|자동화 창고','다른 상자가 꽂힌 이동 선반을 든 주황 로봇',amrWithPod('#e8762c',2)),
 thing('mf-pod-shelf','이동 선반','shelf',CART,'MF RT','물류 로봇 구역|자동화 창고','로봇이 나르는 다섯 단 선반',podShelf(0,0,1)),
 thing('mf-amr-floor','로봇 주행 바닥','rug',RUG,'MF RT','물류 로봇 구역|자동화 창고','격자 길과 위치 표식이 그려진 바닥',amrFloor()),
 thing('mf-amr-charger','충전 중인 물류 로봇','decor',CART,'MF RT','물류 로봇 구역|자동화 창고','충전 기둥에 꽂힌 주황 로봇',amrCharger()),
 thing('mf-pick-station','로봇 집품 작업대','table',DESK,'MF RT','물류 로봇 구역|자동화 창고','담을 상자와 지시등이 달린 작업대',pickStation()),
 thing('mf-drawing-wall','벽에 붙인 설계 도면','decor',FIX,'MF','현장사무소|설계실','청사진과 평면도 세 장을 붙인 판',drawingWall()),
 thing('mf-site-model','공사 중인 건물 모형','decor',DESK,'MF','현장사무소|설계실','골조만 선 건물과 타워 크레인 모형이 놓인 탁자',siteModel()),
 thing('mf-site-window','공사 현장이 보이는 창','decor',FIX,'MF','현장사무소','골조와 타워 크레인이 내다보이는 사무소 창',siteWindow()),
 thing('mf-drawing-rolls','말아 둔 도면 통','decor',PROP,'MF OF','현장사무소|설계실','둘둘 만 도면이 꽂힌 통',drawingRolls()),
 thing('mf-scaffold','비계를 두른 골조','decor',FIX,'MF','시공 현장|건축 현장','철근이 솟은 콘크리트 기둥과 발판 · 난간 · 사다리가 달린 비계',scaffold()),
 thing('mf-rebar-cage','받침에 걸친 기둥 철근망','decor',CART,'MF','시공 현장|철근 가공장','주철근에 띠철근을 감아 엮는 중인 철근망',rebarCage()),
 thing('mf-rebar-bundle','철근 다발','decor',CART,'MF','시공 현장|철근 가공장','각목 위에 묶어 둔 긴 철근',rebarBundle()),
 thing('mf-crane-load','크레인 훅에 걸린 형강','decor',FIX,'MF','시공 현장|자재 야적장','노란 훅 블록과 벨트에 매달린 붉은 H 형강 다발',craneLoad(),{hangs:true}),
 thing('mf-total-station','측량기','decor',FIX,'MF','시공 현장|측량','노란 삼각대에 세운 토털 스테이션',totalStation()),
 thing('mf-dump-truck','흙을 실은 덤프트럭','decor',FIX,'MF','출입 안전게이트|시공 현장','노란 적재함에 흙을 실은 흰 덤프트럭',dumpTruck()),
 thing('mf-wash-floor','세륜장 바닥','rug',RUG,'MF','출입 안전게이트|시공 현장','물이 고인 강철 격자 바닥',washFloor()),
 thing('mf-wash-side','세륜기 분사대','decor',FIX,'MF','출입 안전게이트|시공 현장','바퀴로 물줄기를 뿜는 낮은 분사대',washSide()),
 thing('mf-gate-turnstile','전신 회전 게이트','partition',FIX,'MF PB','출입 안전게이트|시공 현장 입구','파란 틀 안에서 세 날개가 도는 사람 키 높이의 출입 게이트',gateTurnstile()),
 thing('mf-ppe-mirror','보호구 착용 거울','decor',FIX,'MF PB','출입 안전게이트|현장 입구|안전 교육장','안전모와 조끼를 갖춘 사람 그림 옆의 전신 거울',ppeMirror()),
 thing('mf-site-fence','공사장 가설 울타리','partition',FIX,'MF','출입 안전게이트|시공 현장','파란 띠를 두른 흰 골판 울타리와 경광등',siteFence()),
 thing('mf-site-portal','공사 차량 출입문 틀','decor',FIX,'MF','출입 안전게이트|시공 현장','전광판을 다는 파란 트러스 문틀',sitePortal()),
 thing('mf-tomato-row','온실 토마토 재배 줄','plant',FIX,'MF','온실 재배동|스마트팜','유인 줄을 타고 오른 덩굴에 붉은 송이가 달린 수경 재배 줄',tomatoRow()),
 thing('mf-tomato-row-b','온실 토마토 재배 줄 (둘째)','plant',FIX,'MF','온실 재배동|스마트팜','조금 짧은 토마토 수경 재배 줄',tomatoRow(3.3,1)),
 thing('mf-glass-wall','유리 온실 뒷벽','decor',FIX,'MF','온실 재배동|스마트팜','흰 살 사이로 밭이 비치는 온실 유리 벽',glassWall(6.7,7)),
 thing('mf-glass-side','유리 온실 옆벽','decor',FIX,'MF','온실 재배동|스마트팜','흰 살 사이로 밭이 비치는 온실 유리 옆벽',glassWall(5.6,6)),
 thing('mf-glass-roof','유리 온실 지붕 틀','decor',FIX,'MF','온실 재배동|스마트팜','박공 서까래와 마룻대만 남긴 온실 지붕',glassRoof()),
 thing('mf-glass-post','온실 기둥','decor',FIX,'MF','온실 재배동|스마트팜','지붕 틀을 받치는 가는 흰 기둥',glassPost()),
 thing('mf-harvest-cart','토마토 수확 수레','decor',CART,'MF','온실 재배동|스마트팜','토마토가 가득한 파란 상자를 실은 수레',harvestCart()),
 thing('mf-farm-rack','수직농장 재배 선반','plant',FIX,'MF','수직농장|식물공장','분홍 재배등 아래 상추가 자라는 다섯 단 선반',farmRack()),
 thing('mf-seedling-bed','육묘 베드','plant',FIX,'MF','수직농장|식물공장|육묘장','분홍 재배등 아래 어린 싹이 줄지은 낮은 작업대',seedlingBed()),
 thing('mf-lettuce-crate','갓 수확한 상추 상자','decor',PROP,'MF','수직농장|식물공장','초록 · 자주 상추가 담긴 흰 상자',lettuceCrate(),{placement:{mode:'surface',supports:['desk','counter','table','cabinet']}}),
 thing('mf-nutrient-tank','양액 탱크','decor',FIX,'MF','수직농장|온실 재배동','배양액 통 두 개와 순환 펌프',nutrientTank()),
 thing('mf-fruit-sorter','과일 선별기','decor',CART,'MF','농산물 선별 · 포장장|산지유통센터','귤이 카메라 함을 지나 크기별 칸으로 갈라지는 선별 라인',fruitSorter()),
 thing('mf-crate-pallet','귤 상자 팔레트','decor',CART,'MF','농산물 선별 · 포장장|산지유통센터','귤이 소복한 노란 상자를 쌓은 팔레트',cratePallet()),
 thing('mf-fruit-boxes','포장한 과일 상자 더미','decor',CART,'MF','농산물 선별 · 포장장|산지유통센터','귤 그림이 찍힌 흰 상자를 쌓은 팔레트',fruitBoxes()),
 thing('mf-hull-block','선체 앞 블록','decor',FIX,'MF','선체 블록 작업장|조선소','뱃머리와 구상 선수, 잘린 면의 갑판 · 늑골이 보이는 선체 블록',hullBlock()),
 thing('mf-welder-set','용접기와 가스통','decor',CART,'MF','선체 블록 작업장|용접장','바퀴 달린 붉은 용접 전원과 가스통',welderSet()),
 thing('mf-propeller','선박 프로펠러','decor',FIX,'MF','선체 블록 작업장|조선소','받침에 세운 청동 다섯 날개 프로펠러',propeller()),
 thing('mf-steel-coils','강판 코일 더미','decor',CART,'MF','제철 설비 현장|철강 야적장','두루마리처럼 감아 피라미드로 쌓은 강판 코일',steelCoils()),
 thing('mf-crane-beam','천장 크레인 보','decor',FIX,'MF','제철 설비 현장|조선소','양 끝에 바퀴 상자가 달린 노란 크레인 보',craneBeam()),
 thing('mf-crane-leg','크레인 기둥','decor',FIX,'MF','제철 설비 현장|조선소','앞뒤로 벌어진 파란 크레인 다리',craneLeg()),
 thing('mf-ladle','쇳물 래들','decor',FIX,'MF','제철 설비 현장|제강 공장','크레인에 걸린 채 붉은 쇳물이 담긴 큰 국자통',ladle(),{hangs:true}),
 thing('mf-hot-slab','달아오른 강판 롤러 테이블','decor',CART,'MF','제철 설비 현장|열연 공장','붉게 달아오른 강판이 롤러 위를 지나가는 이송대',hotSlab()),
];
