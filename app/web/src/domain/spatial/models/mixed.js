// 여러 분야에 하나씩 있는 공간(plans/mixed.js)의 물건 — 치과 접수 · 검진 접수와 탈의실 · 신생아 세탁실 · 정비 대기실 · 승무원 브리핑실 · 영업지점 · 출력 매장
import {box,cyl,ball,lathe,soft,tube,ext,arc,slab,leg,castor} from '../furniture-kit.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,PI=Math.PI,FIX='공간 구획 · 비품',STORE='수납 · 진열 · 운반',DECO='패브릭 · 생활 장식';
const lift=(parts,dy)=>parts.map(p=>({...p,position:[p.position[0],R(p.position[1]+dy),p.position[2]]}));
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
const frame=(w,h,t,edge,face,o={})=>[box(0,R(h/2),R(t/2),w,h,t,edge,{finish:o.edge||'steel'}),box(0,R(h/2),R(t+.001),R(w-.07),R(h-.07),.004,face,{finish:o.finish||'matte'})];
/** 어금니 윤곽 — 가운데 (0, 0), 폭 약 1 */
const molar=k=>[[-.44,.32],[-.36,.47],[-.18,.5],[0,.43],[.18,.5],[.36,.47],[.44,.32],[.42,.08],[.33,-.12],[.28,-.4],[.2,-.52],[.12,-.46],[.06,-.2],[0,-.14],[-.06,-.2],[-.12,-.46],[-.2,-.52],[-.28,-.4],[-.33,-.12],[-.42,.08]].map(([x,y])=>[R(x*k),R(y*k)]);
const toothSign=()=>[ext('z',molar(.92).map(([x,y])=>[x,R(y+.5)]),.07,'#ffffff',{at:.05,finish:'glow',bevel:.02}),ext('z',molar(1.02).map(([x,y])=>[x,R(y+.5)]),.02,'#6fbfc4',{at:.011,finish:'satin'}),ext('z',[[.12,.72],[.2,.78],[.27,.66],[.22,.62]],.006,'#cfeef0',{at:.09})];
/** 받침에 올린 큰 어금니 모형 */
const toothModel=()=>[box(0,.35,0,.5,.7,.5,'#f1f3f1',{finish:'satin'}),box(0,.02,0,.42,.04,.42,'#59656c'),ext('z',molar(.52).map(([x,y])=>[x,R(y+.99)]),.24,'#fbfaf4',{finish:'ceramic',bevel:.06}),...[-.1,.1].flatMap(x=>[-.05,.06].map(z=>ball(x,1.235,z,.075,.04,.06,'#fbfaf4',{finish:'ceramic'}))),box(0,.52,.252,.3,.12,.004,'#6fbfc4')];
/** 검진복과 슬리퍼가 칸마다 놓인 선반 */
const gownShelf=()=>{const out=[...[-1,0,1].map(s=>box(s*.66,.95,.2,.03,1.9,.4,'wood',{finish:'wood'})),box(0,.95,.01,1.34,1.9,.02,'#f1efe8')];for(const [r,y]of [.06,.42,.8,1.18,1.56].entries()){out.push(slab(0,y,.2,1.32,.025,.38,'wood',{finish:'wood',r:.004}));for(const s of [-1,1])if(r===0)for(const d of [-.16,.02,.2])out.push(soft(R(s*.33+d-.03),y+.045,.24,.09,.06,.25,'#5f9ea8',{radius:.025,finish:'fabric'}));else for(let i=0;i<3;i++)out.push(soft(R(s*.33),R(y+.05+i*.075),.21,.44,.07,.28,cycle(['#8fc4cc','#a9d3d8','#8fc4cc'],i+r),{radius:.02,finish:'fabric'}));}
 out.push(box(0,1.885,.2,1.36,.03,.41,'wood',{finish:'wood'}));return out;};
/** 배냇저고리와 손싸개, 담요를 넌 건조대 */
const babyLine=()=>{const C=['#f3d9de','#d6e7ee','#f7f1dc','#dcead6','#ffffff'],out=[...[-1,1].flatMap(s=>[tube([[s*.95,.02,-.28],[s*.95,1.35,0],[s*.95,.02,.28]],.016,'#e6e8e6',{finish:'paint',bend:.03}),tube([[s*.95,.5,-.18],[s*.95,.5,.18]],.011,'#e6e8e6')]),...[-.12,.12].map(z=>tube([[-.95,1.28,z],[.95,1.28,z]],.007,'#cfd4d3')),tube([[-.95,1.34,0],[.95,1.34,0]],.014,'#e6e8e6')];
 // 옷은 실물보다 조금 크게 — 위에서 본 그림에서도 배냇저고리로 읽히게
 for(let i=0;i<4;i++){const x=R(-.7+i*.47),z=i%2?.12:-.12,m=cycle(C,i),k=1.6;out.push(ext('z',[[-.1,0],[-.17,-.08],[-.115,-.13],[-.085,-.1],[-.085,-.32],[.085,-.32],[.085,-.1],[.115,-.13],[.17,-.08],[.1,0],[.04,-.03],[-.04,-.03]].map(([a,b])=>[R(a*k+x),R(b*k+1.28)]),.022,m,{at:z,finish:'fabric'}),...[-.16,-.26].map(y=>ball(x,R(1.28+y*k),z+.014,.013,.013,.006,'#c9a27a')));for(const d of [-.1,.1])out.push(box(R(x+d),1.295,z,.014,.045,.024,'#e0a63f'));}
 for(const [i,x]of [-.46,.02,.5].entries())out.push(box(x,1.02,0,.24,.62,.012,['#f7f1dc','#d6e7ee','#f3d9de'][i],{finish:'fabric'}));return out;};
/** 유리 너머의 정비장 — 리프트에 들린 차와 정비사 */
const workshopWindow=()=>{const W=4.6,out=[box(0,1.06,.02,W,2.12,.04,'#39434a',{finish:'satin'}),box(0,1.08,.045,W-.14,1.96,.006,'#d6dbd8',{finish:'glow'}),box(0,.34,.047,W-.14,.48,.004,'#9aa19f',{finish:'glow'}),...[-1.75,1.75].map(x=>box(x,1.72,.05,.7,.1,.004,'#ffffff',{finish:'glow'}))];
 // 이주식 리프트
 for(const x of [-1.15,1.15])out.push(box(x,1.0,.053,.13,1.75,.006,'#c9473a',{finish:'satin'}),box(R(x*.72),.82,.056,.62,.06,.006,'#8b979c'));
 // 들린 차 — 옆모습
 out.push(ext('z',[[-1.02,.9],[-1.04,1.1],[-.92,1.2],[-.55,1.26],[-.3,1.52],[.38,1.52],[.66,1.27],[.98,1.2],[1.04,1.06],[1.02,.9]],.01,'#3f77b5',{at:.062,finish:'gloss'}),ext('z',[[-.45,1.27],[-.25,1.46],[.0,1.46],[.0,1.27]],.004,'#cfe6f2',{at:.07}),ext('z',[[.06,1.27],[.06,1.46],[.34,1.46],[.54,1.27]],.004,'#cfe6f2',{at:.07}),...[-.62,.62].flatMap(x=>[cyl(x,.9,.068,.17,.008,'#23282c',{rotate:[PI/2,0,0]}),cyl(x,.9,.073,.09,.006,'#c9d0d3',{rotate:[PI/2,0,0]})]),box(-1.0,1.08,.069,.08,.06,.004,'#fff4d6',{finish:'glow'}),box(1.0,1.08,.069,.06,.07,.004,'#d9473a'));
 // 아래에서 올려다보는 정비사
 out.push(box(.18,.42,.07,.2,.46,.01,'#e0a63f',{finish:'fabric'}),box(.12,.2,.07,.08,.2,.01,'#3a4a58'),box(.24,.2,.07,.08,.2,.01,'#3a4a58'),ball(.18,.73,.074,.075,.085,.02,'#d8ad8d'),ball(.18,.79,.072,.085,.05,.02,'#c9473a'),box(.02,.66,.076,.08,.28,.01,'#e0a63f',{finish:'fabric',rotate:[0,0,.35]}));
 // 공구장
 out.push(box(-1.95,.62,.06,.42,.62,.01,'#c9473a'),...[.42,.56,.7,.84].map(y=>box(-1.95,y,.067,.36,.02,.004,'#e9ecee')),box(1.95,.95,.06,.42,.8,.01,'#7f8b90'),...[0,1,2,3].map(i=>box(R(1.82+i*.09),R(1.05-(i%2)*.1),.067,.022,.3,.004,'#e9ecee')));
 for(const x of [-W/2+.035,-.8,.8,W/2-.035])out.push(box(x,1.06,.09,.06,2.12,.05,'#39434a',{finish:'satin'}));return out;};
/** 세계 노선도 — 대륙과 항로 */
const routeMap=()=>{const out=[...frame(2.4,1.25,.03,'#b9c0c4','#cfe2ee')],land=[[[-1.02,.98],[-.72,1.06],[-.45,.95],[-.5,.78],[-.66,.72],[-.72,.58],[-.86,.7]],[[-.58,.56],[-.42,.5],[-.4,.34],[-.52,.14],[-.6,.34]],[[-.14,1.02],[.08,1.05],[.12,.9],[-.02,.8],[-.16,.86]],[[-.12,.72],[.12,.74],[.22,.6],[.1,.28],[.0,.24],[-.04,.46],[-.16,.56]],[[.14,1.06],[.62,1.1],[.98,1.0],[.92,.84],[.74,.76],[.66,.6],[.5,.68],[.42,.54],[.28,.74],[.16,.8]],[[.72,.38],[.98,.4],[1.0,.22],[.8,.18]]];
 for(const [i,p]of land.entries())out.push(ext('z',p,.008,cycle(['#9cc4a4','#a9cfa0','#9cc4a4'],i),{at:.037}));const hub=[.78,.86];for(const [x,y]of [[-.62,.88],[-.02,.94],[.06,.6],[.5,.62],[.86,.3],[-.48,.4]])out.push(tube([[hub[0],hub[1],.043],[R((hub[0]+x)/2),R((hub[1]+y)/2+.14),.046],[x,y,.043]],.006,'#d9573f',{bend:.2}),ball(x,y,.045,.02,.02,.012,'#d9573f'));
 out.push(ball(hub[0],hub[1],.047,.032,.032,.016,'#2b3f6b'));return out;};
/** 영업 목표 현황판 — 막대와 스티커 */
const salesChart=()=>{const out=frame(1.8,1.15,.03,'#b9c0c4','#fbfcfb'),C=['#2f77b5','#e0a63f','#4f9a6a','#c9573f','#8e7cc3','#2f9a9a'];out.push(box(0,1.02,.034,1.6,.09,.002,'#2f5f8f'));for(let i=0;i<6;i++){const h=[.42,.58,.34,.66,.5,.62][i],x=R(-.66+i*.265);out.push(box(x,R(.16+h/2),.035,.15,h,.004,C[i]),box(x,R(.16+.72),.034,.15,.012,.002,'#c3cbd0'),...(h>.55?[ball(x,R(.2+h+.05),.04,.03,.03,.008,'#f6c453')]:[]));}out.push(box(0,.15,.034,1.6,.01,.002,'#5b6b75'));return out;};
/** 상품 안내서를 꽂은 스탠드 */
const brochureRack=()=>{const out=[slab(0,.012,.02,.62,.024,.4,'#59656c',{finish:'paint'}),tube([[-.26,.02,-.1],[-.26,1.5,-.16]],.014,'silver'),tube([[.26,.02,-.1],[.26,1.5,-.16]],.014,'silver')],C=['#2f77b5','#e0a63f','#c9573f','#4f9a6a','#f1efe8','#8e7cc3'];for(let r=0;r<4;r++){const y=R(.28+r*.33);out.push(box(0,R(y-.02),R(-.05-r*.012),.6,.02,.12,'#aeb8bd',{finish:'steel'}),box(0,R(y+.05),R(.01-r*.012),.6,.09,.008,'glass'));for(let c=0;c<3;c++)out.push(box(R(-.19+c*.19),R(y+.13),R(-.045-r*.012),.15,.25,.02,cycle(C,r*2+c),{rotate:[-.14,0,0]}),box(R(-.19+c*.19),R(y+.18),R(-.03-r*.012),.1,.05,.004,'#ffffff',{rotate:[-.14,0,0]}));}return out;};
/** 용지 크기 그림과 흑백 · 컬러 점, 값 줄을 적은 요금판 */
const printPrices=()=>{const out=frame(1.75,1.12,.03,'#2f3d49','#e9f0f4');out.push(box(0,1.0,.034,1.6,.12,.002,'#2f7fb5'),box(-.5,1.0,.036,.4,.035,.002,'#ffffff'));
 for(let r=0;r<4;r++){const y=R(.82-r*.205),k=[.17,.14,.115,.09][r];out.push(box(-.6,y,.036,R(k*.74+.012),R(k+.012),.003,'#9fb0ba'),box(-.6,y,.039,R(k*.74),k,.003,'#ffffff'),cyl(-.3,y,.037,.034,.004,'#333c42',{rotate:[PI/2,0,0]}),box(-.12,y,.036,.18,.03,.002,'#7f8f99'));
  for(const [i,c]of ['#22a3d8','#e2467f','#f3c83c'].entries())out.push(cyl(R(.18+i*.05),R(y+(i===1?.018:-.012)),R(.037+i*.002),.03,.004,c,{rotate:[PI/2,0,0]}));out.push(box(.5,y,.036,.3,.03,.002,'#7f8f99'));if(r<3)out.push(box(0,R(y-.102),.035,1.56,.004,.001,'#c6d2d9'));}return out;};
/** 재단기 · 제본기 · 스테이플러와 갓 묶은 책을 올린 마무리 작업대 */
const finishingBench=()=>{const T=.9,out=[slab(0,R(T-.02),0,1.9,.04,.78,'#f2f4f4',{finish:'satin',r:.01}),...[-.9,.9].flatMap(x=>[-.32,.32].map(z=>box(x,.43,z,.05,.86,.05,'#59656c',{finish:'paint'}))),box(0,.24,0,1.8,.03,.68,'#cfd6d9',{finish:'paint'})];
 for(let i=0;i<6;i++){const x=R(-.72+i*.29);for(let k=0;k<2;k++)out.push(box(x,R(.31+k*.11),0,.23,.1,.32,'#fbfbf8'),box(x,R(.31+k*.11),.162,.23,.045,.004,cycle(['#2f7fb5','#e0913f','#4f9a6a'],i+k)));}
 // 재단기 — 초록 눈금판과 긴 칼날 손잡이
 out.push(box(-.5,T+.015,.02,.62,.03,.5,'#2f7a5c',{finish:'matte'}),...[-.22,-.08,.06,.2].map(x=>box(R(-.5+x),T+.031,.02,.004,.002,.46,'#bfe0d0')),box(-.5,T+.033,.05,.2,.004,.28,'#ffffff'),box(-.17,T+.05,.02,.045,.035,.56,'#c9d0d3',{finish:'steel'}),tube([[-.17,T+.07,.24],[-.17,T+.3,-.02]],.017,'#333c42',{finish:'rubber'}));
 // 제본기 · 스테이플러 · 제본한 책
 out.push(box(.25,T+.07,-.1,.4,.14,.26,'#e9ecee',{finish:'satin'}),box(.25,T+.145,-.02,.36,.02,.06,'#59656c'),tube([[.44,T+.12,-.1],[.44,T+.3,-.02]],.014,'#59656c'),box(.2,T+.03,.24,.05,.05,.19,'#c9473a',{finish:'gloss',rotate:[0,.4,0]}));
 for(const [i,c]of ['#2f5f8f','#e0a63f','#4f9a6a'].entries())out.push(box(R(.68+(i%2)*.02),R(T+.02+i*.035),.12,.22,.03,.3,c),box(R(.565+(i%2)*.02),R(T+.02+i*.035),.12,.014,.036,.3,'#23282c'));return out;};
/** 용지 상자와 두루마리 용지를 채운 선반 */
const paperShelf=()=>{const out=[...[-1,1].map(s=>box(s*.72,.95,0,.03,1.9,.4,'#59656c',{finish:'paint'})),box(0,.95,-.19,1.42,1.9,.02,'#d6dcdf')];for(const [r,y]of [.05,.5,.95,1.4].entries()){out.push(slab(0,y,0,1.44,.025,.4,'#aeb8bd',{finish:'paint',r:.004}));if(r===3){for(let i=0;i<7;i++)out.push(cyl(R(-.58+i*.195),y+.07,0,.055,.36,cycle(['#ffffff','#f3d9a8','#bfe0ef','#ffffff'],i),{rotate:[PI/2,0,0]}),cyl(R(-.58+i*.195),y+.07,.182,.02,.004,'#7f6a4a',{rotate:[PI/2,0,0]}));continue;}
  for(let i=0;i<4;i++)for(let k=0;k<3;k++){if(r===1&&i===2&&k===2)continue;const x=R(-.52+i*.345);out.push(box(x,R(y+.075+k*.125),.01,.31,.115,.3,'#fbfbf8'),box(x,R(y+.075+k*.125),.162,.31,.05,.004,cycle(['#2f7fb5','#e0913f','#4f9a6a','#2f7fb5'],i+r)));}}return out;};
/** 검진 순서 — 몸무게 · 피 · 폐 · 심장 · 눈 · 이를 한 줄로 이은 벽 안내판 */
const courseBoard=()=>{const W=2.9,out=frame(W,.86,.03,'#8fb9c4','#f6fbfb'),P=[-1.17,-.7,-.23,.24,.71,1.18],y=.42;out.push(box(0,y,.034,2.4,.022,.002,'#7fb6c4'));for(const [i,x]of P.entries()){out.push(cyl(x,y,.036,.19,.004,'#7fb6c4',{rotate:[PI/2,0,0]}),cyl(x,y,.04,.168,.004,'#ffffff',{rotate:[PI/2,0,0]}));}
 const at={at:.045};
 out.push(box(P[0],y-.05,.044,.17,.05,.004,'#3f6f8a'),box(P[0],y+.05,.044,.02,.15,.004,'#3f6f8a'),box(P[0],y+.115,.045,.1,.05,.004,'#3f6f8a'));
 out.push(ext('z',[[0,.12],[.05,.03],[.066,-.03],[.05,-.075],[0,-.095],[-.05,-.075],[-.066,-.03],[-.05,.03]].map(([a,b])=>[R(a+P[1]),R(b+y)]),.004,'#d9473a',at));
 for(const s of [-1,1])out.push(ext('z',[[.014,.05],[.045,.075],[.085,.02],[.095,-.08],[.03,-.07]].map(([a,b])=>[R(s*a+P[2]),R(b+y)]),.004,'#5fa9c9',at));out.push(box(P[2],y+.07,.046,.016,.1,.004,'#5fa9c9'));
 out.push(ext('z',[[0,-.1],[.095,.005],[.1,.055],[.06,.09],[.02,.08],[0,.05],[-.02,.08],[-.06,.09],[-.1,.055],[-.095,.005]].map(([a,b])=>[R(a+P[3]),R(b+y)]),.004,'#e0607a',at));
 out.push(ext('z',[[-.11,0],[-.05,.055],[.05,.055],[.11,0],[.05,-.055],[-.05,-.055]].map(([a,b])=>[R(a+P[4]),R(b+y)]),.004,'#dfeef3',at),cyl(P[4],y,.049,.04,.004,'#2f5f8f',{rotate:[PI/2,0,0]}),cyl(P[4],y,.053,.018,.004,'#1d2830',{rotate:[PI/2,0,0]}));
 out.push(ext('z',molar(.2).map(([a,b])=>[R(a+P[5]),R(b+y)]),.004,'#e6d9b0',at));out.push(box(0,.765,.034,2.7,.07,.002,'#5f9ea8'));return out;};
/** 입은 검진복을 넣는 수거함 — 바퀴 달린 틀에 건 천 자루 */
const gownBin=()=>{const out=[...[-.26,.26].flatMap(x=>[-.21,.21].flatMap(z=>[tube([[x,.06,z],[x,.92,z]],.013,'silver'),...castor(x,z)])),...[-.21,.21].map(z=>tube([[-.26,.9,z],[.26,.9,z]],.013,'silver')),...[-.26,.26].map(x=>tube([[x,.9,-.21],[x,.9,.21]],.013,'silver')),soft(0,.5,0,.48,.74,.38,'#5f86a8',{radius:.05,finish:'fabric'}),soft(-.05,.89,.02,.36,.12,.28,'#a9d3d8',{radius:.05,finish:'fabric'}),soft(.14,.86,.17,.16,.3,.08,'#8fc4cc',{radius:.03,finish:'fabric'}),box(0,.55,.195,.2,.2,.006,'#ffffff')];return out;};
export const OBJECTS=[
 thing('print-price-board','출력 요금판','decor',FIX,'SV ED','출력 매장|출력 코너','용지 크기와 흑백 · 컬러 값을 적은 벽 요금판',printPrices()),
 thing('print-finishing-bench','제본 · 재단 작업대','table','책상 · 테이블','SV ED OF','출력 매장|출력 코너','재단기 · 제본기 · 스테이플러와 갓 묶은 책이 놓인 작업대. 아래 칸은 용지',finishingBench()),
 thing('print-paper-shelf','용지 선반','shelf',STORE,'SV ED OF','출력 매장|출력 코너|문서실','크기별 용지 묶음과 두루마리 용지를 채운 선반',paperShelf()),
 thing('checkup-course-board','검진 순서 안내판','decor',FIX,'MD','건강검진센터|검진 접수','몸무게 · 피 · 폐 · 심장 · 눈 · 이 그림을 한 줄로 이은 벽 안내판',courseBoard()),
 thing('gown-return-bin','검진복 수거함','decor',STORE,'MD','검진 탈의실|건강검진센터','입은 검진복을 넣는 바퀴 달린 천 자루',gownBin()),
 thing('tooth-sign','빛나는 치아 간판','decor',FIX,'MD','치과|접수|대기실','벽에서 은은히 빛나는 어금니 모양 간판',lift(toothSign(),.03)),
 thing('tooth-model','큰 어금니 모형','decor',FIX,'MD','치과|접수|대기실','받침에 올린 큰 어금니 모형',toothModel()),
 thing('gown-shelf','검진복과 슬리퍼 선반','shelf',STORE,'MD','검진 탈의실|건강검진센터','치수별로 갠 검진복과 슬리퍼가 놓인 나무 선반',gownShelf()),
 thing('baby-clothesline','배냇저고리를 넌 건조대','decor',DECO,'MD RS','신생아 세탁실|산후조리원','배냇저고리와 속싸개를 널어 둔 흰 건조대',lift(babyLine(),-.017)),
 thing('workshop-window','정비장이 보이는 유리창','decor',FIX,'RT SV','정비 대기실|서비스센터','유리 너머로 리프트에 들린 차와 정비사가 보이는 창',workshopWindow()),
 thing('route-map','세계 항로 지도','decor',FIX,'PB','승무원 브리핑실|운항|공항','대륙과 붉은 항로가 그려진 벽 지도',routeMap()),
 thing('sales-chart','영업 목표 현황판','decor',FIX,'FN OF','영업지점|사무실','막대와 별 스티커로 달성률을 적은 벽 현황판',salesChart()),
 thing('brochure-rack','상품 안내서 스탠드','decor',STORE,'FN PB RT','영업지점|상담실|창구','보험 · 금융 상품 안내서를 네 단으로 꽂은 스탠드',brochureRack()),
];
void lathe;void arc;void leg;void castor;
