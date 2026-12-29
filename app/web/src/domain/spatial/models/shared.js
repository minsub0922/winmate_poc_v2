// 여러 묶음이 함께 쓰는 물건 — 자동차 · 반려동물 · 의료 장비 · 상판 소품. 부품을 돌려주는 함수(car · dog · cat · monitorArm …)는 다른 묶음의 모형도 가져다 쓴다.
import {box,cyl,ball,lathe,soft,tube,ext,slab,disc,leg,castor,wheel,handle,fronts,pillow,leaf,surface} from '../furniture-kit.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,FIX='공간 구획 · 비품',MED='수납 · 진열 · 운반',DECO='패브릭 · 생활 장식',DESK='책 · 문구 · 데스크 소품';

// ── 자동차 — 앞이 +Z, 길이는 z ──
const SHAPE={
 sedan:{body:[[-2.12,.26],[-2.25,.4],[-2.25,.72],[-2.16,.93],[-1.5,1.0],[1.02,.95],[1.92,.79],[2.19,.66],[2.25,.46],[2.2,.27],[2.05,.22],[-2.0,.22]],cabin:[[-1.72,.97],[-1.02,1.4],[-.35,1.46],[.3,1.42],[1.16,.94]],roof:[[-1.0,1.402],[-.35,1.464],[.28,1.424]],w:1.8,axle:1.36,r:.335,belt:.95},
 suv:{body:[[-2.1,.34],[-2.22,.5],[-2.24,1.0],[-2.16,1.07],[1.08,1.05],[1.98,.95],[2.21,.8],[2.25,.52],[2.18,.34],[2.02,.29],[-1.98,.29]],cabin:[[-2.16,1.05],[-1.86,1.6],[-1.2,1.67],[.3,1.65],[1.16,1.04]],roof:[[-1.84,1.602],[-1.2,1.674],[.28,1.654]],w:1.86,axle:1.38,r:.37,belt:1.05},
};
/** 자동차 한 대 — kind sedan · suv, color 차체 색, lift 바닥에서 띄운 높이(정비 리프트), light 전조등을 켠다 */
export function car({kind='sedan',color='#c9d2d8',lift=0,light=false}={}){
 const s=SHAPE[kind],up=p=>p.map(([z,y])=>[z,R(y+lift)]),half=s.w/2,out=[];
 out.push(ext('x',up(s.body),s.w,color,{finish:'gloss',bevel:.05}),ext('x',up(s.cabin),R(s.w-.3),'#26313a',{finish:'gloss',bevel:.04}));
 // 지붕 — 유리 위에 얹힌 얇은 차체색 판
 const roof=up(s.roof),lower=[...roof].reverse().map(([z,y])=>[z,R(y-.03)]);out.push(ext('x',[...roof.map(([z,y])=>[z,R(y+.012)]),...lower],R(s.w-.36),color,{finish:'gloss'}));
 // 기둥 — 앞 유리 · 가운데 · 뒤
 const c=up(s.cabin),pillar=(a,b,x)=>tube([[x,a[1],a[0]],[x,b[1],b[0]]],.026,color,{finish:'gloss'});
 for(const x of [-(half-.16),half-.16]){out.push(pillar(c[0],c[1],x),pillar(c.at(-1),c.at(-2),x),pillar([-.28,s.belt+lift],[-.3,roof[1][1]-.02],x));}
 for(const x of [-1,1]){
  for(const z of [-s.axle,s.axle])out.push(cyl(x*(half-.1),R(s.r+.05+lift),z,R(s.r+.045),.215,'#15191c',{rotate:[0,0,Math.PI/2],finish:'matte'}),cyl(x*(half-.075),R(s.r+lift),z,s.r,.2,'#24282b',{rotate:[0,0,Math.PI/2],finish:'rubber'}),cyl(x*(half+.028),R(s.r+lift),z,R(s.r*.62),.012,'#c3cacd',{rotate:[0,0,Math.PI/2],finish:'steel'}),cyl(x*(half+.036),R(s.r+lift),z,R(s.r*.2),.012,'#5b6468',{rotate:[0,0,Math.PI/2]}));
  // 문 틈 · 손잡이 · 거울 · 옆 치마
  for(const z of [-.92,-.28,.78])out.push(box(x*(half+.001),R(s.belt*.62+lift+.02),z,.006,R(s.belt*.56),.012,'#3a4247',{finish:'matte'}));
  for(const z of [-.74,-.1])out.push(box(x*(half+.008),R(s.belt-.16+lift),z,.016,.024,.15,'#dfe4e6',{finish:'chrome'}));
  out.push(box(x*(half+.05),R(s.belt+.07+lift),.82,.15,.1,.08,color,{finish:'gloss',cornerRadius:.03}),box(x*(half-.02),R(.3+lift+(kind==='suv'?.06:0)),0,.05,.07,2.0,'#2b3236',{finish:'matte'}));
  // 전조등 · 후미등
  out.push(box(x*(half-.27),R((kind==='suv'?.82:.68)+lift),2.17,.36,.1,.1,light?'#fff6d8':'#eef3f5',{finish:light?'glow':'gloss',cornerRadius:.03}),box(x*(half-.24),R((kind==='suv'?.9:.78)+lift),-2.215,.34,.09,.06,'#b3362f',{finish:'gloss',cornerRadius:.02}));
 }
 out.push(box(0,R((kind==='suv'?.66:.5)+lift),2.21,.98,.2,.07,'#1d2327',{finish:'satin',cornerRadius:.03}),box(0,R((kind==='suv'?.66:.5)+lift),2.249,.42,.075,.008,'#eef1ee',{finish:'satin'}),box(0,R((kind==='suv'?.62:.56)+lift),-2.258,.42,.09,.008,'#eef1ee',{finish:'satin'}));
 return out;
}
/** 개 — 앞이 +Z. lie 면 엎드린다 */
export function dog({coat='#c89a63',ear='#8a6238',lie=false,x=0,y=0,z=0,k=1}={}){
 const P=(px,py,pz)=>[R(x+px*k),R(y+py*k),R(z+pz*k)],b=(px,py,pz,rx,ry,rz,m,o)=>ball(...P(px,py,pz),R(rx*k),R(ry*k),R(rz*k),m,{finish:'fabric',...o}),h=lie?.12:.34;
 return [b(0,h,-.05,.115,.115,.24,coat),b(0,h+.05,.13,.1,.12,.12,coat),b(0,h+.2,.25,.085,.085,.09,coat),b(0,h+.17,.34,.045,.04,.06,'#e9d3b3'),b(0,h+.185,.4,.017,.014,.014,'#2b2320'),...[-1,1].flatMap(s=>[b(s*.075,h+.22,.22,.025,.07,.045,ear),b(s*.033,h+.225,.325,.011,.012,.009,'#1f1a18'),
  ...(lie?[b(s*.075,.04,.27,.035,.035,.1,coat),b(s*.11,.05,-.16,.05,.05,.1,coat)]:[b(s*.07,h/2,.13,.03,h/2,.035,coat),b(s*.07,h/2,-.2,.034,h/2,.04,coat)])]),b(0,h+.1,-.31,.022,.09,.03,ear,{rotate:[-.7,0,0]})];
}
/** 고양이 — 앉은 자세, 앞이 +Z */
export function cat({coat='#9aa0a3',x=0,y=0,z=0,k=1}={}){
 const b=(px,py,pz,rx,ry,rz,m,o)=>ball(R(x+px*k),R(y+py*k),R(z+pz*k),R(rx*k),R(ry*k),R(rz*k),m,{finish:'fabric',...o});
 return [b(0,.12,-.02,.085,.12,.11,coat),b(0,.27,.04,.068,.062,.066,coat),b(0,.25,.1,.03,.022,.02,'#eceae5'),...[-1,1].flatMap(s=>[b(s*.042,.335,.03,.02,.035,.014,coat),b(s*.027,.28,.099,.01,.012,.006,'#3f5a3a'),b(s*.045,.035,.09,.026,.03,.05,'#eceae5')]),b(.1,.04,-.06,.026,.026,.12,coat,{rotate:[0,.6,0]})];
}
/** 환자 감시 장치 화면 — 파형 세 줄. 가운데 (x, y, z), 앞이 +Z */
export const vitals=(x,y,z,w=.4,h=.28)=>[box(x,y,z,w,h,.05,'#2d353a',{finish:'satin',cornerRadius:.012}),box(x,y,R(z+.0265),R(w-.03),R(h-.03),.002,'#0f1a20',{finish:'gloss'}),
 ...[['#57d07a',.27],['#e6c84a',.02],['#58b6e6',-.23]].flatMap(([m,t],i)=>[-.34,-.2,-.06,.08].map((u,k)=>box(R(x+u*w),R(y+t*h+(k%2?.03:0)*h),R(z+.0285),R(w*.12),R(h*(k===1&&i===0?.16:.035)),.002,m,{finish:'glow'}))),
 ...[['#57d07a',.27],['#e6c84a',.02],['#58b6e6',-.23]].map(([m,t])=>box(R(x+w*.34),R(y+t*h),R(z+.0285),R(w*.16),R(h*.13),.002,m,{finish:'glow'}))];
/** 침상 옆 감시 장치 — 바퀴 달린 기둥에 화면과 주입 펌프 */
const monitorStand=()=>[...[0,1,2,3,4].flatMap(i=>{const a=i/5*Math.PI*2+.3,x=R(Math.sin(a)*.26),z=R(Math.cos(a)*.26);return [tube([[0,.09,0],[x,.07,z]],.014,'silver'),...castor(x,z,{r:.024})];}),cyl(0,.75,0,.018,1.34,'silver'),...vitals(0,1.46,.03),box(0,1.1,.07,.13,.2,.12,'#e8ecec',{finish:'satin',cornerRadius:.015}),box(0,1.12,.132,.09,.06,.003,'#7fc4e0',{finish:'glow'}),box(0,.87,.07,.13,.2,.12,'#e8ecec',{finish:'satin',cornerRadius:.015}),box(0,.89,.132,.09,.06,.003,'#7fc4e0',{finish:'glow'}),tube([[.06,1.05,.12],[.2,.8,.16],[.24,.6,.05],[.05,.55,0]],.006,'#d6dde0',{finish:'gloss'})];
/** 신생아 바구니 침대 — 투명한 통 안의 아기 */
export const bassinet=(x=0,z=0,blanket='#f2c9cf')=>[slab(x,.62,z,.46,.03,.78,'#e9e3d6'),...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[tube([[x+sx*.19,.6,z+sz*.34],[x+sx*.19,.07,z+sz*.34]],.013,'silver'),...castor(x+sx*.19,z+sz*.34,{r:.022})])),slab(x,.28,z,.42,.02,.7,'#e9e3d6'),
 soft(x,.665,z,.4,.05,.7,'linen',{radius:.02}),...[-1,1].map(s=>box(x+s*.222,.76,z,.008,.24,.74,'glass')),...[-1,1].map(s=>box(x,.76,z+s*.37,.44,.24,.008,'glass')),soft(x,.735,R(z+.06),.2,.11,.42,blanket,{radius:.05,crown:.02}),ball(x,.755,R(z-.21),.062,.058,.066,'#e6bfa2',{finish:'satin'}),ball(x,.782,R(z-.235),.055,.035,.05,'#4a3a30',{finish:'fabric'})];

/** 손에 드는 마이크 — 소지품은 손에 쥔 쪽이 아래 */
const handMic=()=>[cyl(0,.075,0,.014,.15,'#23282c',{finish:'satin'}),ball(0,.172,0,.026,.03,.026,'#8b979c',{finish:'steel'}),cyl(0,.15,0,.018,.012,'#c9d0d3',{finish:'steel'})];
export const OBJECTS=[
 thing('held-microphone','손에 든 마이크','decor','사람 소지품','VN ED RG MB TP OF','모든 공간','마이크를 드는 자세의 사람이 손에 쥔다',handMic(),{catalogVisible:false,carried:true}),
 thing('car-sedan','승용차','decor',FIX,'RT SV PB FB HT RS MF AD','차량 전시장|충전소|주차장|드라이브스루|현관','전시 · 충전 · 주차 공간에 두는 특정 제조사 모델이 아닌 승용차',car({kind:'sedan',color:'#c3ccd2'})),
 thing('car-sedan-blue','파란 승용차','decor',FIX,'RT SV PB FB HT RS','차량 전시장|충전소|주차장|세차장','특정 제조사 모델이 아닌 짙은 파랑 승용차',car({kind:'sedan',color:'#3f6388'})),
 thing('car-suv','다목적 승용차 (SUV)','decor',FIX,'RT SV PB FB HT RS','차량 전시장|충전소|캠핑장|주차장','특정 제조사 모델이 아닌 높은 차체의 다목적 승용차',car({kind:'suv',color:'#e9ebe8'})),
 thing('car-suv-red','붉은 다목적 승용차','decor',FIX,'RT SV PB HT RS','차량 전시장|캠핑장|세차장','특정 제조사 모델이 아닌 붉은색 다목적 승용차',car({kind:'suv',color:'#a8443c'})),
 thing('dog-standing','서 있는 강아지','decor',DECO,'MD SV RS','동물병원|펫 호텔|마당|미용실','갈색 털의 중형견',dog()),
 thing('dog-lying','엎드린 강아지','decor',DECO,'MD SV RS','동물병원|펫 호텔|거실','엎드려 쉬는 흰 강아지',dog({coat:'#efe9dd',ear:'#cbbfa8',lie:true})),
 thing('cat-sitting','앉아 있는 고양이','decor',DECO,'MD SV RS','동물병원|펫 호텔|거실','회색 털의 고양이',cat()),
 thing('patient-monitor','환자 감시 장치','decor',MED,'MD','응급실|중환자실|수술실|분만실','심전도 · 산소포화도 파형이 보이는 화면과 주입 펌프를 단 이동 기둥',monitorStand()),
 thing('bassinet','신생아 바구니 침대','decor',MED,'MD','신생아실|산모실|분만실','투명한 통 안에 아기가 누운 이동식 침대',bassinet()),
 // 책상 · 카운터 소품
 thing('keyboard-mouse','키보드와 마우스','decor',DESK,'OF ED PB FN MD MF','사무실|관제실|컴퓨터실','모니터 앞에 놓는 키보드와 마우스',[box(-.06,.009,0,.34,.016,.12,'#e4e7e8',{finish:'satin',cornerRadius:.006}),...[-.032,-.006,.02].map(z=>box(-.06,.0185,z,.32,.004,.02,'#b9c0c4',{finish:'matte'})),soft(.17,.013,.01,.058,.026,.095,'#e4e7e8',{radius:.012,crown:.006,finish:'satin'})],{placement:{mode:'surface',supports:['desk','reception','counter','conference','table','cabinet'],surfaceGap:.002}}),
];
void lathe;void disc;void leg;void wheel;void handle;void fronts;void pillow;void leaf;void surface;
