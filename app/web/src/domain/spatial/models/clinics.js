// 클리닉과 돌봄의 장비 · 가구 — 치과 · 건강검진 · 산후조리원 · 동물병원 · 약국 · 주야간보호 (plans/clinics.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,handle,fronts,pillow,surface} from '../furniture-kit.js';
import {dog,cat,bassinet} from './shared.js';
import {thing} from './thing.js';
const PI=Math.PI,R=n=>Math.round(n*1e4)/1e4,MED='수납 · 진열 · 운반',BED='침대 · 휴식 가구',FIX='공간 구획 · 비품',DESK='책상 · 테이블',SEAT='의자 · 좌석',DECO='패브릭 · 생활 장식',GYM='운동 · 재활 기구',MAT='러그 · 바닥 매트',SMALL='책 · 문구 · 데스크 소품';
// 여러 모형이 함께 쓰는 색 — 의료 장비의 흰 껍데기와 옅은 회색 받침
const SHELL='#f3f5f4',PALE='#d7dedf',DARK='#2f3b42';

// ── 이 파일에서 쓰는 작은 도구 ──
/** 각진 막대 — 모서리를 굴리지 않은 값싼 상자(약 상자 · 창살 · 눈금). 가운데 (x, y, z), 크기 w × h × d */
const bar=(x,y,z,w,h,d,material='metal',o={})=>({shape:'cylinder',position:[R(x),R(y),R(z)],size:[R(w/2),R(h),R(d/2)],sides:4,material,...o});
/** 부품 묶음을 y 축으로 돌려 옮긴다 — 개를 진료대에 가로로 눕히거나 기울여 앉힐 때. 돌려 둔 부품의 rotate 도 함께 돌린다 */
function spin(parts,deg,dx=0,dy=0,dz=0){
 const a=deg*PI/180,c=Math.cos(a),s=Math.sin(a);
 return parts.map(p=>{const [x,y,z]=p.position,[rx,ry,rz]=p.rotate||[0,0,0],[cx,sx,cy,sy,cz,sz]=[Math.cos(rx),Math.sin(rx),Math.cos(ry),Math.sin(ry),Math.cos(rz),Math.sin(rz)];
  // XYZ 오일러 행렬 앞에 y 회전을 곱하고 다시 각으로 푼다
  const m=[[cy*cz,-cy*sz,sy],[cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy],[sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy]],row=(u,v,k,q)=>u.map((n,i)=>k*n+q*v[i]),A=row(m[0],m[2],c,s),B=m[1],C=row(m[2],m[0],c,-s);
  const y1=Math.asin(Math.max(-1,Math.min(1,A[2]))),x1=Math.atan2(-B[2],C[2]),z1=Math.atan2(-A[1],A[0]);
  return {...p,position:[R(x*c+z*s+dx),R(y+dy),R(-x*s+z*c+dz)],rotate:[R(x1),R(y1),R(z1)]};});
}
const shift=(parts,dx,dy,dz)=>parts.map(p=>({...p,position:[R(p.position[0]+dx),R(p.position[1]+dy),R(p.position[2]+dz)]}));
/** 여러 마리를 한 모형에 넣을 때 — 공의 분할을 줄여 가볍게 */
const lite=parts=>parts.map(p=>p.shape==='sphere'?{...p,segments:[10,8]}:p);

// ── 치과 ──
/** 어금니 옆모습 — 씹는 면의 두 봉우리와 두 갈래 뿌리. 폭 w · 높이 h, 가운데 (x, y) */
const TOOTH=[[-.46,.2],[-.45,.36],[-.35,.48],[-.2,.5],[-.05,.43],[.05,.43],[.2,.5],[.35,.48],[.45,.36],[.46,.2],[.41,.02],[.37,-.18],[.33,-.38],[.25,-.5],[.17,-.42],[.13,-.22],[.07,-.09],[0,-.05],[-.07,-.09],[-.13,-.22],[-.17,-.42],[-.25,-.5],[-.33,-.38],[-.37,-.18],[-.41,.02]];
const toothOutline=(x,y,w,h,flip=1)=>TOOTH.map(([u,v])=>[R(x+u*w),R(y+v*h*flip)]);
/** 말굽 모양 치열 — 폭 w · 깊이 d · 살 두께 t, 앞니가 +Z. fill 이면 안을 채운 석고 받침 */
const horseshoe=(x,z,w,d,t,fill)=>{const out=arc(0,0,1,-12,192,14).map(([u,v])=>[R(x+u*w/2),R(z-d/2+v*d)]);return fill?out:[...out,...arc(0,0,1,192,-12,14).map(([u,v])=>[R(x+u*(w/2-t)),R(z-d/2+v*(d-t))])];};
/** 석고 치아 모형 하나 — 받침과 치열. (x, y, z) 는 놓인 면의 가운데 */
const cast=(x,y,z,w=.13,tone='#efe6d2',teeth='#fbf8ee')=>[ext('y',horseshoe(x,z,w,w*.82,0,true),.034,tone,{at:R(y+.017),finish:'matte'}),ext('y',horseshoe(x,z+.004,w*.92,w*.76,w*.2),.024,teeth,{at:R(y+.045),finish:'satin'})];
/** 치열이 드러난 턱 모형 — 잇몸과 이 열두 개. lift 는 놓인 높이, up 이 -1 이면 위턱(이가 아래로) */
const jaw=(x,y,z,w,up=1)=>[ext('y',horseshoe(x,z,w,w*.86,w*.24),R(w*.16),'#e39a98',{at:R(y+w*.08*up),finish:'gloss'}),...Array.from({length:12},(_,i)=>{const a=(-4+i*(188/11))*PI/180,k=i<3||i>8?1.18:.9;return soft(R(x+Math.cos(a)*w*.385),R(y+w*(.16+.07)*up),R(z-w*.43+Math.sin(a)*w*.745),R(w*.115*k),R(w*.17),R(w*.115*k),'#fbfaf3',{radius:R(w*.035),round:2,finish:'gloss',rotate:[0,R(PI/2-a),0]});})];

/** 치과 유니트 — 눕힌 진료 의자, 타구대와 무영등 기둥(−X), 핸드피스가 걸린 기구대(+X). 머리가 −Z */
const dentalUnit=()=>{const C='#3f9fa6',L={finish:'leather',crown:.012,radius:.035},HX=[.48,.55,.62,.69,.76];return [
 // 받침 · 승강부 · 의자 껍데기
 slab(0,.03,.14,.5,.06,1.02,PALE,{r:.16,finish:'satin'}),soft(0,.25,.14,.28,.42,.54,SHELL,{radius:.08,finish:'gloss'}),soft(0,.5,.27,.44,.12,1.18,SHELL,{radius:.055,finish:'gloss'}),soft(0,.525,-.36,.46,.08,.62,SHELL,{radius:.035,finish:'gloss'}),
 // 방석 — 종아리 · 허벅지 · 등 · 머리
 soft(0,.6,.74,.42,.085,.5,C,L),surface(soft(0,.6,.24,.5,.085,.48,C,L)),soft(0,.6,-.28,.54,.085,.52,C,L),soft(0,.61,-.73,.3,.07,.27,C,L),tube([[-.07,.53,-.5],[-.07,.55,-.8]],.012,'silver',{finish:'chrome'}),tube([[.07,.53,-.5],[.07,.55,-.8]],.012,'silver',{finish:'chrome'}),
 tube([[-.22,.5,.12],[-.36,.52,.1],[-.36,.72,.04]],.016,'silver'),soft(-.36,.75,-.02,.085,.05,.36,C,{radius:.02,finish:'leather'}),
 // 타구대 — 흰 몸통 · 도기 볼 · 물 나오는 관 · 컵
 box(-.42,.2,.12,.3,.1,.16,PALE,{finish:'satin',cornerRadius:.03}),soft(-.68,.43,.06,.3,.86,.44,SHELL,{radius:.07,finish:'gloss'}),lathe(-.67,.86,.14,[[0,0],[.06,0],[.12,.03],[.15,.09],[.155,.11],[.142,.11],[.13,.075],[.07,.03],[0,.03]],'#a8d8de',{finish:'ceramic'}),tube([[-.76,.86,.02],[-.76,1.06,.02],[-.72,1.09,.07],[-.7,1.05,.12]],.009,'silver',{finish:'chrome'}),cyl(-.62,.9,-.07,.03,.08,'#f7f4ea'),
 ...[0,1].map(i=>tube([[-.53,.74,R(-.02+i*.07)],[-.47,.8,R(-.02+i*.07)],[-.44,.62,R(.0+i*.07)],[-.53,.36,R(.02+i*.07)]],.009,'#aebcc1')),
 // 무영등 — 기둥에서 뻗은 팔 끝의 등
 cyl(-.78,1.4,-.1,.022,1.1,SHELL,{finish:'gloss'}),tube([[-.78,1.93,-.1],[-.4,1.97,-.16],[-.06,1.74,-.22]],.018,SHELL,{finish:'gloss',bend:.08}),soft(-.02,1.66,-.22,.42,.08,.21,SHELL,{radius:.038,finish:'gloss',rotate:[.5,0,0]}),...[-.13,0,.13].map(x=>cyl(R(x-.02),1.622,-.24,.046,.012,'light',{rotate:[.5,0,0]})),...[-1,1].map(s=>tube([[R(s*.19-.02),1.66,-.22],[R(s*.27-.02),1.65,-.21],[R(s*.27-.02),1.56,-.16]],.013,DARK)),
 // 기구대 — 상판 · 소독 트레이의 기구 · 줄지어 걸린 핸드피스와 호스
 disc(.62,.02,.28,.2,.04,PALE,{finish:'satin'}),cyl(.62,.5,.28,.032,.92,SHELL,{finish:'gloss'}),slab(.62,.965,.18,.46,.04,.42,SHELL,{r:.06,finish:'gloss'}),slab(.62,.99,.1,.36,.012,.22,'silver',{r:.02}),slab(.62,.998,.1,.3,.004,.17,'#bfe0e4',{r:.01,finish:'matte'}),...[.53,.58,.63].map((x,i)=>bar(x,1.004,.1,.009,.008,.15,i===1?'#5b6a72':'silver')),lathe(.72,1.0,.12,[[0,0],[.028,0],[.034,.03],[.028,.03],[0,.008]],'silver'),
 box(.62,.95,.41,.42,.06,.05,PALE,{finish:'satin',cornerRadius:.015}),...HX.flatMap((x,i)=>[cyl(x,.985,.437,.013,.13,i%2?'#8f9ca3':'silver',{finish:'chrome',rotate:[-.2,0,0]}),cyl(x,1.06,.422,.007,.05,DARK,{rotate:[-.2,0,0]}),tube([[x,.92,.45],[R(x+(i-2)*.012),.62,.52],[.62,.46,.32]],.007,i%2?'#8fc3c9':'#aebcc1',{bend:.1})]),
 disc(.38,.025,-.72,.1,.05,DARK,{finish:'rubber'})];};
/** 치아 그림 액자 — 이의 속(에나멜 · 상아질 · 신경)과 잇몸 */
const toothPoster=()=>[box(0,.5,.012,.8,1.0,.024,'wood'),box(0,.5,.0255,.73,.93,.004,'#e6f1f1',{finish:'matte'}),ext('z',roundRect(.73,.2,.02,0,.34),.004,'#eba6a0',{at:.029,finish:'matte'}),ext('z',toothOutline(0,.5,.5,.66),.006,'#ffffff',{at:.033,finish:'satin'}),ext('z',toothOutline(0,.49,.36,.52),.004,'#f3dfb4',{at:.037,finish:'matte'}),ext('z',toothOutline(0,.46,.17,.36),.004,'#d8605a',{at:.041,finish:'matte'}),...[-.24,-.08,.08,.24].map((x,i)=>cyl(x,.1,.029,.04,.004,['#8fc7c9','#f0c27a','#e39a98','#a9c79a'][i],{rotate:[PI/2,0,0]}))];
/** 벽에 다는 치아 표지 — 둥근 판 위의 큰 어금니 */
const toothSign=()=>[cyl(0,.42,.016,.42,.032,'#8fc9cb',{rotate:[PI/2,0,0],finish:'satin'}),ext('z',toothOutline(0,.4,.46,.56),.03,'#ffffff',{at:.05,bevel:.008,finish:'gloss'})];
/** 파노라마 사진 판독대 — 어두운 필름에 위아래 치열이 비친다 */
const panoFilm=()=>{const row=(y,flip,n)=>Array.from({length:n},(_,i)=>{const u=(i-(n-1)/2)/((n-1)/2),k=Math.abs(u)>.55?1.15:.8;return ext('z',toothOutline(R(u*.46),R(y-flip*u*u*.05),R(.075*k),R(.15*(Math.abs(u)>.55?.9:1.05)),flip),.003,'#e8eef0',{at:.047,finish:'glow'});});
 return [box(0,.34,.02,1.36,.68,.04,'#e3e8e8',{finish:'satin',cornerRadius:.012}),box(0,.34,.0415,1.26,.58,.004,'#1d272d',{finish:'gloss'}),ext('z',[...oval(.56,.2,0,.34,28)],.002,'#4a5961',{at:.0445,finish:'matte'}),...row(.425,-1,11),...row(.26,1,11)];};
/** 치과 상담용 모형 — 받침 위의 벌린 턱과 임플란트를 심은 큰 이 */
const toothModel=()=>[slab(0,.011,0,.62,.022,.3,'wood',{r:.03}),...jaw(-.16,.022,.04,.22),...spin(jaw(0,0,0,.22,-1),0).map(p=>({...p,position:[R(p.position[0]-.16),R(p.position[1]+.215),R(p.position[2]+.0)]})),tube([[-.16,.03,-.1],[-.16,.12,-.14],[-.16,.2,-.12]],.01,'silver'),
 ext('z',roundRect(.2,.09,.02,.17,.067),.12,'#e39a98',{finish:'gloss',bevel:.012}),soft(.17,.2,0,.15,.13,.13,'#fbfaf3',{radius:.045,finish:'gloss'}),...[[-.035,-.03],[.035,-.03],[-.035,.03],[.035,.03]].map(([x,z])=>ball(R(.17+x),.265,z,.034,.018,.03,'#fbfaf3',{finish:'gloss',segments:[10,6]})),cyl(.17,.135,0,.022,.05,'silver',{finish:'chrome'})];
/** 파노라마 촬영기 — 기둥에서 나온 팔 아래로 관구와 수광부가 머리 양옆에 온다. 환자는 앞(+Z)에 서서 기둥을 본다 */
const panoXray=()=>[slab(0,.02,-.46,.62,.04,.36,PALE,{r:.06,finish:'satin'}),box(0,1.17,-.5,.27,2.28,.2,SHELL,{finish:'gloss',cornerRadius:.045}),box(0,1.2,-.395,.13,1.7,.012,'#c3ccd0',{finish:'satin'}),
 // 오르내리는 몸체 · 앞으로 뻗은 팔 · 도는 머리(머리 위로 넉넉히 떠서 환자의 얼굴을 가리지 않는다)
 box(0,1.86,-.36,.34,.5,.12,SHELL,{finish:'gloss',cornerRadius:.04}),box(0,1.7,-.296,.2,.012,.004,'#58b6e6',{finish:'glow'}),soft(0,2.24,-.05,.24,.13,.86,SHELL,{radius:.055,finish:'gloss'}),cyl(0,2.15,.17,.13,.06,'#4f8fa8',{finish:'satin'}),soft(0,2.08,.17,1.04,.09,.2,SHELL,{radius:.04,finish:'gloss'}),
 // 관구(왼쪽) · 수광부(오른쪽)
 soft(-.43,1.7,.17,.2,.74,.3,SHELL,{radius:.05,finish:'gloss'}),box(-.327,1.6,.17,.012,.34,.14,'#4f8fa8',{finish:'satin'}),soft(.45,1.7,.17,.12,.74,.26,SHELL,{radius:.045,finish:'gloss'}),box(.386,1.6,.17,.012,.42,.1,DARK,{finish:'gloss'}),
 // 턱 받침 · 관자놀이 지지대 · 손잡이
 box(0,1.36,-.2,.09,.06,.3,PALE,{finish:'satin',cornerRadius:.015}),soft(0,1.42,-.05,.13,.05,.08,'#4f8fa8',{radius:.02,finish:'rubber'}),...[-1,1].flatMap(s=>[tube([[R(s*.05),1.4,-.13],[R(s*.13),1.5,-.1],[R(s*.12),1.64,.06]],.008,'silver'),tube([[R(s*.05),1.3,-.34],[R(s*.17),1.24,-.3],[R(s*.17),.98,-.3],[R(s*.05),.94,-.36]],.016,DARK,{bend:.05,finish:'rubber'})]),
 box(.19,1.5,-.42,.12,.2,.03,DARK,{finish:'gloss',cornerRadius:.008}),box(.19,1.53,-.402,.09,.09,.004,'#8fd0e6',{finish:'glow'})];
/** 치근단 촬영 의자 — 머리 받침이 있는 의자 옆에 관구가 달린 접이식 팔 */
const xrayChair=()=>[disc(.06,.025,.08,.27,.05,PALE,{finish:'satin'}),cyl(.06,.24,.08,.05,.4,'silver'),surface(soft(.06,.47,.1,.52,.1,.5,'#4f8fa8',{radius:.035,crown:.012,finish:'leather'})),soft(.06,.84,-.17,.46,.62,.09,'#4f8fa8',{radius:.035,finish:'leather',rotate:[-.14,0,0]}),soft(.06,1.27,-.24,.26,.18,.08,'#4f8fa8',{radius:.03,finish:'leather'}),...[-1,1].map(s=>soft(R(.06+s*.29),.67,.08,.06,.05,.34,DARK,{radius:.02,finish:'rubber'})),...[-1,1].map(s=>tube([[R(.06+s*.24),.46,.12],[R(.06+s*.29),.5,.12],[R(.06+s*.29),.65,.12]],.012,'silver')),
 cyl(-.52,.03,-.3,.16,.06,PALE,{finish:'satin'}),cyl(-.52,.88,-.3,.026,1.7,SHELL,{finish:'gloss'}),box(-.52,1.28,-.27,.14,.24,.08,SHELL,{finish:'gloss',cornerRadius:.02}),box(-.52,1.31,-.228,.09,.08,.004,'#8fd0e6',{finish:'glow'}),
 tube([[-.52,1.68,-.3],[-.5,1.74,.06],[-.36,1.5,.2]],.02,SHELL,{finish:'gloss',bend:.05}),cyl(-.34,1.42,.2,.075,.2,SHELL,{finish:'gloss',rotate:[0,0,PI/2]}),cyl(-.2,1.42,.2,.038,.14,'#4f8fa8',{finish:'satin',rotate:[0,0,PI/2]}),cyl(-.128,1.42,.2,.044,.012,DARK,{rotate:[0,0,PI/2]})];
/** 촬영 자리 바닥 판 — 가운데 발 자리와 노란 테두리 */
const scanMat=(w,d,feet)=>[slab(0,.004,0,w,.008,d,'#c9d3d6',{r:.05,finish:'rubber',bevel:0}),...[-1,1].flatMap(s=>[bar(s*(w/2-.035),.0085,0,.03,.002,R(d-.12),'#e3c04f',{finish:'matte'}),bar(0,.0085,s*(d/2-.035),R(w-.12),.002,.03,'#e3c04f',{finish:'matte'})]),...feet.flatMap(([x,z])=>[-1,1].map(s=>({...ext('y',oval(.045,.125,R(x+s*.095),z,14),.002,'#4f8fa8',{at:.009,finish:'matte'})})))];
/** 기공 작업대 — 앉아서 석고 모형을 다듬는 책상. 분진 흡입구 · 확대등 · 핸드피스 · 교합기 */
const dentalBench=()=>[surface(slab(0,.765,0,1.5,.03,.7,'#e6d3b3',{r:.02,finish:'wood'})),...[-1,1].map(s=>box(s*.71,.375,-.02,.04,.75,.62,SHELL,{finish:'satin'})),box(0,.5,-.32,1.38,.46,.02,PALE,{finish:'satin'}),box(.5,.39,-.03,.36,.66,.56,SHELL,{finish:'satin'}),...fronts(.5,.39,.262,.35,.62,{rows:4,kind:'drawer',material:'#8fb9bd',finish:'satin'}),
 // 뒤쪽 선반 — 색 트레이에 담긴 석고 모형
 box(0,1.13,-.28,1.5,.02,.16,SHELL,{finish:'satin'}),...[-1,1].map(s=>box(s*.74,.96,-.28,.02,.36,.16,SHELL,{finish:'satin'})),...[-.58,-.29,0,.29,.58].flatMap((x,i)=>[slab(x,1.15,-.28,.2,.02,.15,['#e3a63f','#5f9fc4','#d9694a','#7fb069','#5f9fc4'][i],{r:.02}),...cast(x,1.16,-.28,.13)]),
 // 작업 자리 — 나무 받침에 얹은 모형, 흡입 상자와 투명 가림, 핸드피스
 ext('x',[[.12,.78],[.4,.78],[.4,.795],[.12,.82]],.12,'#b98f5f',{at:-.3,finish:'wood'}),...cast(-.3,.815,.24,.14),box(-.3,.85,-.06,.4,.14,.16,PALE,{finish:'satin',cornerRadius:.015}),box(-.3,.85,.022,.3,.07,.006,DARK,{finish:'matte'}),box(-.3,1.02,.07,.4,.2,.008,'glass',{rotate:[-.35,0,0]}),
 cyl(.02,.79,-.1,.05,.02,DARK),tube([[.02,.79,-.1],[.06,1.06,-.12],[-.1,1.3,.02],[-.24,1.24,.08]],.011,DARK,{bend:.06}),cyl(-.27,1.21,.1,.09,.035,SHELL,{finish:'gloss',rotate:[.2,0,.15]}),cyl(-.275,1.19,.103,.07,.008,'light',{rotate:[.2,0,.15]}),
 box(.17,.84,-.1,.14,.12,.18,'#4f8fa8',{finish:'satin',cornerRadius:.015}),box(.17,.86,-.008,.08,.03,.004,'#8fe0b0',{finish:'glow'}),tube([[.17,.81,-.01],[.2,.79,.1],[.08,.79,.18],[.04,.8,.24]],.007,'#5b6a72'),cyl(.02,.803,.29,.013,.12,'silver',{finish:'chrome',rotate:[PI/2,0,.35]}),
 // 교합기 — 위아래 석고 모형을 문 경첩
 slab(.45,.79,.06,.16,.02,.18,'silver',{r:.02}),...cast(.45,.8,.08,.13),box(.45,.9,-.02,.03,.2,.03,'silver'),slab(.45,.985,.05,.14,.02,.18,'silver',{r:.02}),...cast(.45,.918,.08,.13)];
/** 지르코니아 밀링기 — 창 안에서 흰 원판이 깎인다 */
const dentalMill=()=>[box(0,.36,0,.76,.7,.7,'#4a575f',{finish:'satin',cornerRadius:.02}),box(0,.03,.0,.7,.06,.62,DARK),...fronts(0,.36,.352,.7,.6,{cols:2,material:'#5b6a73',finish:'satin'}),box(0,1.12,-.33,.8,.82,.04,SHELL,{finish:'gloss'}),...[-1,1].map(s=>box(s*.38,1.12,0,.04,.82,.7,SHELL,{finish:'gloss'})),box(0,.74,0,.8,.06,.72,SHELL,{finish:'gloss',cornerRadius:.02}),box(0,1.5,0,.8,.08,.72,SHELL,{finish:'gloss',cornerRadius:.025}),box(0,1.12,-.3,.7,.7,.01,'#22303a',{finish:'satin'}),
 // 안 — 원판을 문 고리와 깎인 이, 위에서 내려온 날
 box(0,.79,0,.7,.04,.62,'#33424a',{finish:'satin'}),cyl(-.08,.95,.08,.25,.05,'#7d8a90',{rotate:[.32,0,0],finish:'steel'}),cyl(-.08,.957,.08,.21,.052,'#fbfaf3',{rotate:[.32,0,0],finish:'satin'}),...[[-.1,-.07],[.03,-.1],[.1,.02],[-.02,.05],[-.12,.08]].map(([x,z])=>soft(R(x-.08),R(1.0-z*.31),R(.08+z),.06,.05,.055,'#ead7b0',{radius:.02,finish:'gloss'})),tube([[-.3,.81,.08],[-.34,.95,.08]],.018,'silver'),cyl(-.05,1.3,.02,.05,.3,'silver'),cyl(-.05,1.11,.02,.012,.1,'silver',{finish:'chrome'}),box(0,1.45,.02,.62,.012,.5,'light'),
 box(-.08,1.12,.352,.56,.66,.012,'glass'),...[[-.08,1.46],[-.08,.78]].map(([x,y])=>box(x,y,.352,.6,.03,.02,'#c3ccd0',{finish:'steel'})),handle(.17,1.12,.36,.3,{vertical:true}),box(.29,1.12,.352,.14,.7,.02,SHELL,{finish:'gloss'}),box(.29,1.27,.364,.1,.16,.004,'#7fc4e0',{finish:'glow'}),cyl(.29,1.08,.366,.02,.01,'#57d07a',{rotate:[PI/2,0,0],finish:'glow'}),cyl(.29,1.0,.366,.02,.01,'#d9573f',{rotate:[PI/2,0,0]})];
/** 석고 모형 보관 선반 — 환자별 치아 모형이 줄지어 있다 */
const castShelf=()=>[...[-1,1].map(s=>box(s*.59,.85,0,.02,1.7,.32,SHELL,{finish:'satin'})),box(0,.85,-.152,1.16,1.66,.012,'#e3ddcf',{finish:'matte'}),...[.06,.46,.8,1.14,1.48].map(y=>box(0,y,.0,1.16,.022,.31,SHELL,{finish:'satin'})),box(0,.03,.0,1.12,.05,.26,DARK),box(0,1.69,0,1.2,.022,.32,SHELL,{finish:'satin'}),
 ...[.471,.811,1.151,1.491].flatMap((y,r)=>[-.45,-.225,0,.225,.45].flatMap((x,i)=>(r+i)%6===5?[slab(x,R(y+.045),.03,.17,.09,.2,'#5f9fc4',{r:.015})]:cast(x,y,.05,.18,['#efe6d2','#e9cf9a','#f3efe4','#e3b7a3'][(i+r*2)%4]))),
 ...[-.42,-.14,.14,.42].map((x,i)=>box(x,.17,.02,.25,.19,.26,['#e3a63f','#5f9fc4','#d9694a','#7fb069'][i],{finish:'satin',cornerRadius:.015}))];
/** 진료실 벽 작업대 — 싱크 · 손 세정 · 장갑 상자 · 소독병 */
const clinicCounter=()=>[box(0,.05,-.03,1.74,.1,.48,DARK),box(0,.48,-.01,1.8,.76,.54,SHELL,{finish:'satin'}),...fronts(-.45,.48,.262,.88,.74,{cols:2,material:SHELL,finish:'satin'}),...fronts(.45,.48,.262,.88,.74,{rows:3,kind:'drawer',material:'#c9dcdc',finish:'satin'}),surface(slab(0,.88,0,1.84,.04,.6,'#f7f7f3',{r:.012,finish:'ceramic'})),box(0,.98,-.29,1.84,.16,.02,'#e6eeee',{finish:'ceramic'}),
 slab(-.62,.901,.02,.44,.006,.34,'#aebbc0',{r:.06,finish:'steel'}),slab(-.62,.9025,.02,.38,.006,.28,'#7d8a90',{r:.05,finish:'steel'}),tube([[-.62,.9,-.2],[-.62,1.16,-.2],[-.62,1.18,-.08],[-.62,1.1,-.04]],.013,'silver',{finish:'chrome',bend:.06}),tube([[-.56,.92,-.2],[-.48,.95,-.18]],.009,'silver',{finish:'chrome'}),
 cyl(-.32,.98,-.18,.034,.16,'#dff0ee',{finish:'gloss'}),cyl(-.32,1.08,-.18,.012,.05,'#4f8fa8'),...['#8fb9d6','#c9a7c9','#a9c79a'].flatMap((m,i)=>[box(.7,R(.945+i*.09),-.2,.26,.084,.13,m,{finish:'card'}),box(.7,R(.945+i*.09),-.134,.1,.03,.004,'#f7f4ea')]),
 ...[.62,.76].flatMap((x,i)=>[cyl(x,.965,.06,.045,.13,'glass'),cyl(x,.945,.06,.038,.075,['#ffffff','#efe3cf'][i],{finish:'matte'}),cyl(x,1.04,.06,.047,.018,'silver')])];
/** 바닥에 세운 큰 어금니 장식 — 네 봉우리와 네 갈래 뿌리 */
const giantTooth=()=>[...[-1,1].flatMap(a=>[-1,1].map(b=>leg(a*.17,b*.14,.5,'#f4ecdc',{r:.13,foot:.42,lean:[a*.03,b*.03],finish:'gloss'}))),soft(0,.62,0,.7,.44,.6,'#fdfcf7',{radius:.15,belly:.03,finish:'gloss'}),...[-1,1].flatMap(a=>[-1,1].map(b=>ball(a*.17,.83,b*.14,.17,.09,.145,'#fdfcf7',{finish:'gloss'})))];
/** 석고 작업대 — 갓 뜬 석고 모형, 고무 그릇의 석고, 붓과 스패출러 */
const castTable=()=>[surface(slab(0,.86,0,1.7,.04,.82,'#dfe3e1',{r:.015,finish:'stone'})),...[-1,1].flatMap(sx=>[-1,1].map(sz=>bar(sx*.78,.42,sz*.34,.05,.84,.05,'silver'))),box(0,.2,0,1.58,.03,.7,PALE,{finish:'steel'}),...[-.5,-.05].map((x,i)=>box(x,.33,0,.38,.23,.5,i?'#d9b98f':'#f0ede3',{finish:'card'})),cyl(.5,.35,.02,.17,.27,'#f7f7f4',{finish:'satin'}),cyl(.5,.49,.02,.175,.02,'#5f9fc4'),
 ...[-.68,-.39,-.1].flatMap((x,i)=>[...cast(x,.88,.21,.25,['#efe6d2','#e9cf9a','#e3b7a3'][i]),...cast(x,.88,-.16,.25,['#e9cf9a','#f3efe4','#efe6d2'][i])]),
 lathe(.24,.88,.14,[[0,0],[.06,0],[.1,.05],[.115,.09],[.105,.09],[.09,.055],[0,.055]],'#5fa58f',{finish:'rubber'}),cyl(.24,.945,.14,.088,.012,'#fbfaf3',{finish:'matte'}),bar(.3,.99,.16,.012,.012,.2,'silver',{rotate:[.5,.6,0]}),
 slab(.6,.89,.12,.34,.02,.26,'#e3a63f',{r:.02}),...cast(.53,.9,.13,.14),...cast(.69,.9,.13,.14,'#f3efe4'),slab(.6,.89,-.2,.34,.02,.26,'#5f9fc4',{r:.02}),...cast(.53,.9,-.19,.14,'#e3b7a3'),...cast(.69,.9,-.19,.14),cyl(.24,.94,-.2,.04,.12,'#8a959a'),...[-.02,.0,.02].map((x,i)=>cyl(R(.24+x),1.03,R(-.2+x*.5),.005,.12,['#b98f5f','silver','#c9573f'][i],{rotate:[0,0,R(-x*8)]}))];

// ── 건강검진 · 건강관리 ──
/** 측정 자리 깔개 — 기기를 올려 두고 사람이 그 위에 선다 */
const measureMat=()=>[slab(0,.004,0,.98,.008,1.02,'#cfd9dc',{r:.06,finish:'rubber',bevel:0}),...[-1,1].flatMap(s=>[bar(s*.455,.0085,0,.02,.002,.9,'#4f8fa8',{finish:'matte'}),bar(0,.0085,s*.475,.86,.002,.02,'#4f8fa8',{finish:'matte'})])];
/** 발 자리 표시 — 검사판을 보고 서는 바닥 선 */
const footMark=()=>[slab(0,.003,0,.56,.006,.46,'#f0d98f',{r:.05,finish:'matte',bevel:0}),...[-1,1].map(s=>({...ext('y',oval(.05,.125,s*.11,.03,14),.002,'#4f8fa8',{at:.0075,finish:'matte'})})),bar(0,.0075,-.19,.5,.002,.03,'#d9573f',{finish:'matte'})];
/** 신장체중계 — 발판에 서면 머리 판이 내려온다. 사람은 기둥을 등지고 앞(+Z)을 본다 */
const heightScale=()=>[slab(0,.035,.06,.48,.07,.52,'#e3e8e8',{r:.05,finish:'satin'}),slab(0,.072,.09,.4,.008,.4,'#5b6a73',{r:.03,finish:'rubber'}),...[-1,1].map(s=>ext('y',oval(.045,.12,s*.09,.09,14),.002,'#c3ccd0',{at:.077,finish:'matte'})),box(0,1.08,-.235,.17,2.12,.09,SHELL,{finish:'gloss',cornerRadius:.02}),box(-.045,1.12,-.188,.04,1.9,.004,'#4f8fa8',{finish:'satin'}),...Array.from({length:12},(_,i)=>bar(.03,R(.42+i*.13),-.188,i%2?.05:.08,.008,.004,DARK)),
 box(0,1.9,-.18,.13,.1,.07,'#4f8fa8',{finish:'satin',cornerRadius:.015}),soft(0,1.855,-.01,.2,.035,.32,'#4f8fa8',{radius:.015,finish:'satin'}),
 tube([[.08,1.2,-.24],[.27,1.24,-.22],[.34,1.3,-.18]],.016,'silver'),box(.36,1.36,-.16,.26,.18,.05,SHELL,{finish:'gloss',cornerRadius:.015,rotate:[-.3,0,0]}),...[.03,-.03].map((y,i)=>box(.36,R(1.365+y),R(-.128+y*.3),.19,.035,.004,i?'#57d07a':'#58b6e6',{finish:'glow',rotate:[-.3,0,0]})),
 tube([[-.08,1.08,-.24],[-.28,1.08,-.24],[-.34,1.06,-.2]],.016,'silver'),box(-.38,1.06,-.17,.2,.14,.16,SHELL,{finish:'gloss',cornerRadius:.015}),box(-.38,1.0,-.085,.1,.09,.006,'#ffffff',{finish:'matte'})];
/** 자동 혈압계 자리 — 앉아서(+Z 를 보고) 오른팔을 통에 넣는다. 의자와 탁자가 한 벌 */
const bpStation=()=>[cyl(0,.03,0,.2,.06,PALE,{finish:'satin'}),cyl(0,.24,0,.03,.38,'silver'),surface(soft(0,.455,0,.4,.08,.4,'#4f8fa8',{radius:.04,crown:.012,finish:'leather'})),
 slab(0,.7,.56,.8,.03,.5,'#f4f5f2',{r:.03,finish:'satin'}),...[-1,1].map(s=>box(s*.37,.345,.6,.03,.68,.36,PALE,{finish:'satin'})),box(0,.44,.77,.7,.5,.018,PALE,{finish:'satin'}),
 // 기기 — 팔을 넣는 통, 결과 화면, 멈춤 단추
 soft(.17,.9,.62,.36,.36,.32,SHELL,{radius:.06,finish:'gloss'}),cyl(.22,.835,.44,.112,.1,'#4f8fa8',{finish:'satin',rotate:[PI/2,0,0]}),cyl(.22,.835,.386,.082,.012,'#22303a',{finish:'matte',rotate:[PI/2,0,0]}),soft(.22,.745,.4,.17,.05,.2,'#4f8fa8',{radius:.02,finish:'rubber'}),
 box(.17,1.12,.54,.32,.17,.05,DARK,{finish:'gloss',cornerRadius:.012,rotate:[.45,0,0]}),...[['#ef6b5e',.045],['#57d07a',0],['#58b6e6',-.045]].map(([m,y])=>box(.17,R(1.13+y*.9),R(.512+y*.44),.2,.026,.006,m,{finish:'glow',rotate:[.45,0,0]})),cyl(.04,.9,.455,.024,.02,'#d9573f',{rotate:[PI/2,0,0]}),
 box(-.22,.765,.58,.2,.1,.18,SHELL,{finish:'satin',cornerRadius:.015}),bar(-.22,.8,.485,.12,.002,.05,'#ffffff')];
/** 체성분 분석기 — 발판에 서서 양쪽 손잡이를 쥐고 기둥의 화면을 본다(사람은 −Z 를 본다) */
const bodyScan=()=>[slab(0,.045,.02,.5,.09,.54,SHELL,{r:.06,finish:'gloss'}),...[-1,1].flatMap(s=>[slab(s*.1,.092,-.04,.12,.008,.14,'silver',{r:.03,finish:'chrome'}),slab(s*.1,.092,.13,.12,.008,.1,'silver',{r:.03,finish:'chrome'})]),slab(0,.03,-.33,.4,.06,.2,PALE,{r:.06,finish:'satin'}),
 ext('x',[[-.4,.05],[-.27,.05],[-.25,.6],[-.29,1.16],[-.38,1.16]],.17,SHELL,{finish:'gloss',bevel:.02}),box(0,.62,-.247,.06,.8,.006,'#3fa6a0',{finish:'satin',rotate:[.04,0,0]}),box(0,1.24,-.3,.4,.26,.05,DARK,{finish:'gloss',cornerRadius:.02,rotate:[-.5,0,0]}),box(0,1.248,-.273,.34,.2,.004,'#dff0f2',{finish:'glow',rotate:[-.5,0,0]}),...[[-.1,.05,.1,'#3fa6a0'],[-.07,.01,.16,'#e3a63f'],[-.09,-.035,.12,'#5f9fc4']].map(([x,y,w,m])=>box(x,R(1.248+y*.88),R(-.27-y*.48),w,.022,.004,m,{finish:'glow',rotate:[-.5,0,0]})),
 ...[-1,1].flatMap(s=>[tube([[s*.07,.98,-.31],[s*.22,1.02,-.28],[s*.285,.99,-.13]],.02,SHELL,{finish:'gloss',bend:.06}),cyl(s*.285,.965,-.07,.023,.15,'#e3b23c',{rotate:[PI/2,0,0],finish:'satin'}),cyl(s*.285,.965,-.07,.0245,.07,'silver',{rotate:[PI/2,0,0],finish:'chrome'})])];
/** 악력 측정대 — 받침대 위 악력계 둘과 결과 화면 */
const gripStand=()=>[slab(0,.03,0,.5,.06,.42,PALE,{r:.06,finish:'satin'}),box(0,.45,-.06,.16,.82,.14,SHELL,{finish:'gloss',cornerRadius:.03}),slab(0,.88,.02,.56,.04,.4,'#f4f5f2',{r:.04,finish:'satin'}),box(0,1.14,-.13,.4,.28,.05,DARK,{finish:'gloss',cornerRadius:.02,rotate:[-.2,0,0]}),box(0,1.14,-.103,.34,.22,.004,'#dff0f2',{finish:'glow',rotate:[-.2,0,0]}),...[-.1,-.03,.04,.11].map((x,i)=>box(x,R(1.09+i*.014),-.098,.045,R(.06+i*.028),.004,i===3?'#e3673f':'#5f9fc4',{finish:'glow',rotate:[-.2,0,0]})),
 ...[-1,1].flatMap(s=>[tube([[s*.15-.05,.92,.06],[s*.15-.06,.99,.06],[s*.15-.05,1.05,.06],[s*.15+.05,1.05,.06],[s*.15+.06,.99,.06],[s*.15+.05,.92,.06]].map(p=>p.map(R)),.014,s>0?'#e3673f':'#3f6f9f',{finish:'satin',closed:true,bend:.03}),tube([[R(s*.15-.05),.975,.06],[R(s*.15+.05),.975,.06]],.012,'silver',{finish:'chrome'}),cyl(R(s*.15),1.02,.06,.035,.03,SHELL,{rotate:[PI/2,0,0],finish:'gloss'})])];
const HEART=[[0,-.42],[-.2,-.24],[-.42,.0],[-.46,.2],[-.36,.36],[-.2,.4],[-.06,.32],[0,.22],[.06,.32],[.2,.4],[.36,.36],[.46,.2],[.42,.0],[.2,-.24]];
const LUNG=[[.05,.3],[.12,.42],[.24,.34],[.37,.08],[.43,-.22],[.4,-.42],[.26,-.4],[.08,-.26],[.05,-.05]];
/** 검사실 문 세 짝 — 문 옆의 둥근 표지(눈 · 심장 · 폐)가 무슨 검사인지 알려 준다 */
const examDoors=()=>{const mark=(list,x,k)=>ext('z',list.map(([u,v])=>[R(x+u*k),R(1.62+v*k)]),.012,'#ffffff',{at:.112,finish:'satin'}),X=[-1.45,0,1.45];
 return [box(0,1.12,.02,4.36,2.24,.04,'#efe9dd',{finish:'satin'}),...X.flatMap((x,i)=>[box(R(x-.2),1.03,.05,.94,2.06,.03,'wood',{tone:.1}),box(R(x-.2),1.01,.069,.86,2.0,.02,'#fbfaf5',{finish:'satin'}),box(R(x-.42),1.3,.081,.1,1.0,.006,'#b9d3d6',{finish:'gloss'}),handle(R(x+.15),1.02,.079,.24,{vertical:true}),cyl(R(x+.5),1.62,.075,.2,.07,['#3f7fae','#d9695a','#4f9a86'][i],{rotate:[PI/2,0,0],finish:'satin'}),box(R(x+.5),1.24,.05,.2,.07,.02,i===1?'#d9695a':'#57b57a',{finish:'glow'})]),
  // 눈 · 심장 · 폐
  ext('z',[...arc(-.95,1.53,.18,30,150,8),...arc(-.95,1.71,.18,210,330,8)],.012,'#ffffff',{at:.112,finish:'satin'}),cyl(-.95,1.62,.122,.045,.012,'#2f5f86',{rotate:[PI/2,0,0]}),mark(HEART,.5,.26),...[-1,1].map(s=>mark(s>0?LUNG:LUNG.map(([u,v])=>[-u,v]),1.95,.3)),box(1.95,1.72,.112,.022,.14,.012,'#ffffff',{finish:'satin'})];};
/** 건강 표지 세 장 — 맥박이 지나는 심장 · 사과 · 아령 */
const healthPlates=()=>{const plate=(x,m)=>cyl(x,.24,.014,.24,.028,m,{rotate:[PI/2,0,0],finish:'satin'}),W={at:.036,finish:'satin'},white='#ffffff';
 return [plate(-.56,'#d9695a'),ext('z',HEART.map(([u,v])=>[R(-.56+u*.3),R(.24+v*.3)]),.016,white,W),tube([[-.7,.245,.047],[-.61,.245,.047],[-.585,.3,.047],[-.55,.185,.047],[-.525,.245,.047],[-.42,.245,.047]],.007,'#d9695a',{bend:.004}),
  plate(0,'#6fa05a'),ext('z',[...arc(-.055,.225,.085,60,250,8),[0,.13],...arc(.055,.225,.085,-70,120,8),[0,.285]],.016,white,W),ext('z',oval(.04,.018,.045,.34,12),.016,white,W),tube([[0,.29,.04],[.012,.345,.04]],.007,white),
  plate(.56,'#4f8fc4'),bar(.56,.24,.036,.2,.03,.016,white),...[-1,1].flatMap(s=>[box(.56+s*.085,.24,.036,.034,.15,.016,white),box(.56+s*.125,.24,.036,.028,.1,.016,white)])];};
/** 장기 모형 — 가슴과 배가 열린 상반신 */
const torsoModel=()=>[slab(0,.015,0,.3,.03,.22,'wood',{r:.03}),soft(0,.1,0,.2,.16,.13,'#e3bfa0',{radius:.05,finish:'satin'}),soft(0,.3,-.02,.3,.36,.15,'#e3bfa0',{radius:.065,finish:'satin'}),...[-1,1].map(s=>ball(s*.155,.42,-.02,.055,.06,.06,'#e3bfa0',{finish:'satin'})),cyl(0,.52,-.02,.04,.1,'#e3bfa0',{finish:'satin'}),ball(0,.62,-.01,.07,.09,.08,'#e3bfa0',{finish:'satin'}),
 soft(0,.29,.045,.23,.34,.05,'#9c3f3a',{radius:.03,finish:'gloss'}),...[-1,1].map(s=>ball(s*.062,.385,.075,.045,.075,.03,'#e59a94',{finish:'gloss'})),ball(.012,.36,.1,.03,.038,.026,'#c93f3a',{finish:'gloss'}),ball(-.045,.275,.08,.06,.03,.03,'#7f3a2f',{finish:'gloss'}),ball(.055,.265,.08,.04,.032,.028,'#e0a08a',{finish:'gloss'}),
 tube([[-.07,.22,.085],[.07,.215,.085],[.07,.185,.085],[-.06,.18,.085],[-.06,.152,.085],[.06,.148,.085]],.016,'#e8b09a',{finish:'gloss',bend:.02})];

// ── 산후조리원 · 모성보호 ──
/** 누운 아기 — 머리가 −Z. (x, y, z) 는 놓인 면의 가운데, suit 옷 색 */
const baby=(x,y,z,suit='#bfd9e6',k=1)=>{const P=(a,b,c)=>[R(x+a*k),R(y+b*k),R(z+c*k)],S='#e6bfa2',b=(a,h,c,rx,ry,rz,m,o={})=>ball(...P(a,h,c),R(rx*k),R(ry*k),R(rz*k),m,{finish:'satin',segments:[12,8],...o});
 return [soft(...P(0,.06,.02),R(.16*k),R(.11*k),R(.2*k),suit,{radius:R(.045*k),finish:'fabric'}),soft(...P(0,.055,.13),R(.17*k),R(.1*k),R(.11*k),'#fbfaf5',{radius:R(.045*k),finish:'fabric'}),b(0,.075,-.15,.068,.065,.07,S),b(0,.1,-.175,.06,.045,.052,'#4a3a30',{finish:'fabric'}),
  ...[-1,1].flatMap(s=>[tube([P(s*.08,.08,-.05),P(s*.15,.09,-.03),P(s*.16,.1,-.1)],R(.022*k),suit,{finish:'fabric'}),b(s*.163,.1,-.115,.024,.024,.026,S),tube([P(s*.05,.06,.17),P(s*.12,.12,.22),P(s*.08,.07,.29)],R(.027*k),S,{finish:'satin'})])];};
/** 수유 의자 — 팔걸이가 넓은 높은 등받이 의자와 무릎에 얹는 말굽 수유 쿠션 */
const nursingChair=()=>[surface(soft(0,.42,.02,.56,.14,.6,'fabric',{radius:.05,crown:.015})),soft(0,.76,-.29,.6,.74,.16,'fabric',{radius:.07,crown:0,rotate:[-.16,0,0]}),soft(0,1.05,-.3,.44,.2,.12,'fabric',{radius:.055,tone:.18,rotate:[-.16,0,0]}),box(0,.3,-.02,.6,.12,.62,'fabric',{tone:-.12,cornerRadius:.03}),...[-1,1].flatMap(s=>[soft(s*.37,.45,.0,.14,.34,.66,'fabric',{radius:.05,tone:-.06}),slab(s*.37,.635,.0,.13,.025,.52,'wood',{r:.04})]),...legs4(.72,.66,.24,'wood',{inset:.07,splay:.03,r:.024}),
 tube([[-.3,.72,-.02],[-.28,.72,.2],[-.15,.72,.33],[0,.72,.36],[.15,.72,.33],[.28,.72,.2],[.3,.72,-.02]],.072,'#f0d3a8',{finish:'fabric',bend:.12,radial:12}),...[-.2,0,.2].map(x=>ball(x,.785,R(.33-Math.abs(x)*.35),.018,.012,.018,'#d9896a',{finish:'fabric',segments:[8,6]}))];
/** 기저귀 교환대 — 테두리를 세운 폭신한 판 위의 아기, 아래 선반의 기저귀와 수건 */
const changingTable=(child=true)=>[...[-1,1].map(s=>box(s*.49,.43,0,.03,.86,.58,'wood')),box(0,.43,-.28,.95,.84,.015,'wood',{tone:.2}),box(0,.12,0,.95,.02,.56,'wood'),box(0,.5,0,.95,.02,.56,'wood'),...fronts(0,.68,.28,.94,.3,{cols:2,kind:'drawer',material:'#f7f3ea',finish:'satin'}),slab(0,.86,0,1.04,.03,.64,'wood',{r:.03}),...[-1,1].map(s=>box(s*.505,.92,0,.025,.1,.62,'wood')),box(0,.92,-.31,1.0,.1,.025,'wood'),
 surface(soft(.06,.9,.0,.66,.06,.5,'#cfe3ea',{radius:.028,crown:.006,finish:'leather'})),...(child?spin(baby(0,0,0,'#f0d9a0',1.05),90,.02,.932,.02):[soft(.12,.945,.02,.32,.03,.3,'#ffffff',{radius:.013,finish:'fabric'})]),...[0,1].map(i=>soft(-.39,R(.9+i*.05),.1,.18,.048,.22,i?'#ffffff':'#e8f0f2',{radius:.018,finish:'fabric'})),box(-.4,.93,-.16,.16,.1,.12,'#8fc3d6',{finish:'satin',cornerRadius:.02}),box(-.4,.985,-.16,.07,.02,.04,'#ffffff',{finish:'matte'}),cyl(.45,.94,-.22,.028,.13,'#f3c7cf',{finish:'gloss'}),cyl(.45,1.015,-.22,.014,.025,'#ffffff'),
 ...[-.3,0,.3].flatMap((x,i)=>[soft(x,.2,.04,.26,.14,.4,['#ffffff','#e9dcc4','#dfe9ee'][i],{radius:.03,finish:'fabric'}),soft(x,.575,.04,.24,.12,.38,['#f3d3d0','#ffffff','#d9e6cf'][i],{radius:.03,finish:'fabric'})])];
/** 수유 자리 가림판 — 위를 둥글린 천 판과 달 모양 창 */
const nursingPanel=()=>[ext('z',[[-.75,.1],[.75,.1],[.75,1.2],...arc(.3,1.2,.45,0,90,8),...arc(-.3,1.2,.45,90,180,8)],.06,'fabric',{bevel:.018,finish:'fabric'}),ext('z',[...arc(.24,1.3,.14,53,307,12),...arc(.305,1.3,.113,280,80,10)],.07,'#f7ead0',{finish:'satin'}),...[[-.3,1.38,.022],[-.12,1.24,.016],[.02,1.45,.018]].flatMap(([x,y,q])=>[cyl(x,y,0,q,.07,'#f7ead0',{rotate:[PI/2,0,0]})]),box(0,.09,0,1.46,.06,.07,'wood'),...[-1,1].map(s=>slab(s*.55,.03,0,.07,.06,.42,'wood',{r:.03}))];
/** 신생아실 유리창 — 방 폭을 막은 낮은 벽 위의 넓은 창과 오른쪽 유리문. 앞(+Z)이 복도 */
const nurseryWindow=()=>[...[[-1.14,4.28],[2.665,1.23]].flatMap(([x,w])=>[box(x,.3,0,w,.6,.1,'#f3e6d8',{finish:'satin',cornerRadius:.01}),slab(x,.61,0,w+.02,.03,.17,'wood',{r:.01})]),...[-3.26,1.0,2.05,3.26].map(x=>box(x,1.05,0,.08,2.1,.11,'wood')),...[-1.84,-.42].map(x=>box(x,1.34,0,.045,1.42,.06,'wood')),box(0,2.1,0,6.6,.1,.12,'wood'),...[[-2.53,1.32],[-1.13,1.34],[.29,1.34],[2.66,1.1]].map(([x,w])=>box(x,1.34,0,w,1.4,.012,'window')),
 // 유리문 — 틀 · 손잡이
 box(1.525,1.04,0,.84,1.8,.012,'window'),...[-1,1].map(s=>box(1.525+s*.445,1.03,0,.07,2.02,.05,'#fbf6ec',{finish:'satin'})),...[.07,2.0].map(y=>box(1.525,y,0,.84,.1,.05,'#fbf6ec',{finish:'satin'})),handle(1.17,1.02,.025,.34,{vertical:true,out:.04,r:.011}),cyl(1.525,1.36,.01,.12,.008,'#efcdc8',{rotate:[PI/2,0,0],finish:'satin'}),ext('z',HEART.map(([u,v])=>[R(1.525+u*.13),R(1.36+v*.13)]),.006,'#ffffff',{at:.019,finish:'satin'}),
 ...[-3.13,-3.055,-2.98,.72,.795,.87,3.03,3.105].map((x,i)=>soft(x,1.34,-.09,.085,1.38,.05,i%2?'#f3d9d3':'#efcdc8',{radius:.024,finish:'fabric'})),tube([[-3.2,2.03,-.09],[.95,2.03,-.09]],.012,'silver'),
 // 낮은 벽의 구름과 별, 손 잡는 봉
 ...[-2.65,-1.65,-.6,.4].flatMap((x,i)=>i%2?[cyl(x,.32,.052,.06,.008,'#f0c98a',{rotate:[PI/2,0,0]})]:[ball(x,.3,.052,.16,.065,.006,'#ffffff',{finish:'matte'}),ball(R(x-.06),.35,.053,.075,.06,.006,'#ffffff',{finish:'matte'}),ball(R(x+.06),.36,.053,.085,.07,.006,'#ffffff',{finish:'matte'})]),tube([[-3.1,.86,.06],[-3.1,.86,.12],[.8,.86,.12],[.8,.86,.06]],.016,'silver',{finish:'chrome',bend:.03})];
/** 산모 침대 — 등판을 세운 전동 침대. 몸을 기대고 다리를 뻗는다(머리 −Z) */
const motherBed=()=>[box(0,.24,0,1.12,.16,2.0,'wood',{cornerRadius:.02}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>box(sx*.48,.08,sz*.88,.08,.16,.08,'wood',{tone:-.15}))),box(0,.62,-1.06,1.26,1.16,.07,'wood',{cornerRadius:.03}),soft(0,.83,-1.01,1.14,.66,.07,'fabric',{radius:.03}),surface(soft(0,.44,.27,1.08,.24,1.5,'linen',{radius:.06,crown:.0})),soft(0,.84,-.82,1.04,.86,.2,'linen',{radius:.06,rotate:[-.52,0,0]}),soft(0,1.1,-.8,.62,.36,.13,'#f3d9d3',{radius:.055,finish:'fabric',rotate:[-.52,0,0]}),
 tube([[-.57,.4,-.35],[-.57,.72,-.35],[-.57,.72,.3],[-.57,.4,.3]],.016,'silver',{bend:.07}),tube([[-.57,.56,-.35],[-.57,.56,.3]],.01,'silver'),box(.59,.42,-.3,.03,.13,.07,DARK,{finish:'satin',cornerRadius:.01})];
/** 덮은 이불 — 누운 사람의 다리 위를 봉긋하게 덮는다. 앞(+Z)이 발치, 접힌 윗단이 −Z */
const quilt=(w,l,h,m,edge,check)=>{const top=[[-l/2,h*.88],[-l/2+.12,h*.9],[0,h*.94],[l/2-.24,h],[l/2-.07,h*.92],[l/2,h*.45]],side=(list,g=0)=>[[-l/2-g,0],...list.map(([z,y])=>[z+(z>0?g:-g)*.6,y+g]),[l/2+g*.6,0]].map(p=>p.map(R));
 return [ext('x',side(top),w,m,{bevel:.035,finish:'fabric'}),soft(0,R(h*.9+.004),R(-l/2+.1),w+.01,.05,.24,edge,{radius:.022,finish:'fabric'}),...(check?[-.32,0,.32].map(x=>ext('x',side(top,.004),.05,check,{at:x,finish:'fabric'})):[])];};
/** 비어 있는 신생아 침대 — 접어 둔 싸개 */
const emptyBassinet=()=>[...bassinet().slice(0,-3),soft(0,.71,.16,.24,.04,.2,'#f2c9cf',{radius:.016,finish:'fabric'}),soft(0,.7,-.2,.2,.03,.14,'#ffffff',{radius:.014,finish:'fabric'})];
/** 신생아 목욕 시연대 — 물이 담긴 아기 욕조 속 아기 인형, 수건 · 로션 · 갈아입힐 옷 */
const bathTable=()=>[surface(slab(0,.83,0,1.7,.035,.76,'wood',{r:.03})),...legs4(1.7,.76,.82,'wood',{inset:.07,r:.026}),box(0,.76,0,1.5,.07,.56,'wood',{tone:-.1}),
 // 욕조 — 바깥 껍질과 물, 등받이에 기댄 인형
 ext('y',oval(.4,.27,-.34,0,28),.05,'#8fc3dc',{at:.875,finish:'gloss'}),{...ext('y',oval(.43,.3,-.34,0,32),.16,'#a9d6e8',{at:.965,finish:'gloss'}),holes:[oval(.385,.255,0,0,28)]},ext('y',oval(.38,.25,-.34,0,28),.01,'#d6eef4',{at:.985,finish:'gloss'}),...spin(baby(0,0,0,'#e6bfa2',1.15),90,-.3,.94,0),ball(-.58,1.01,.12,.035,.028,.03,'#f0c23f',{finish:'gloss',segments:[10,8]}),ball(-.605,1.04,.125,.02,.02,.02,'#f0c23f',{finish:'gloss',segments:[8,6]}),
 // 수건 · 병 · 옷
 soft(.28,.865,.12,.36,.035,.34,'#fbf3e2',{radius:.014,finish:'fabric'}),soft(.28,.9,.12,.32,.03,.28,'#f3d3d0',{radius:.013,finish:'fabric'}),...[[.18,'#f7f4ea',.17],[.29,'#cfe3c9',.15],[.39,'#f3c7cf',.13]].flatMap(([x,m,h])=>[cyl(x,R(.848+h/2),-.22,.034,h,m,{finish:'gloss'}),cyl(x,R(.86+h),-.22,.016,.03,'#ffffff')]),
 soft(.66,.86,.1,.22,.03,.3,'#bfd9e6',{radius:.012,finish:'fabric'}),...[-1,1].map(s=>soft(R(.66+s*.13),.86,.02,.09,.028,.1,'#bfd9e6',{radius:.012,finish:'fabric'})),box(.66,.9,-.24,.2,.1,.14,'#e9dcc4',{finish:'card'})];
/** 아기 돌보기 그림 액자 — 목욕통의 아기 · 젖병 · 기저귀 찬 아기 */
const carePoster=()=>{const at=z=>({at:z,finish:'matte'}),face=(x,y,q)=>[cyl(x,y,.036,q,.006,'#e9c3a6',{rotate:[PI/2,0,0],finish:'matte'}),ball(x,R(y+q*.74),.038,R(q*.72),R(q*.34),.005,'#4a3a30',{finish:'matte',segments:[10,8]}),...[-1,1].map(s=>ball(R(x+s*q*.36),R(y+q*.05),.04,.009,.011,.003,'#2b2320',{segments:[6,5]}))];
 return [box(0,.42,.012,1.36,.84,.024,'wood'),box(0,.42,.0255,1.28,.76,.004,'#fbf3e2',{finish:'matte'}),...['#cfe3ea','#f3d9d3','#dfe6c6'].map((m,i)=>box(R((i-1)*.42),.42,.029,.39,.68,.003,m,{finish:'matte'})),
  // 목욕통 · 물 · 아기
  ...face(-.42,.5,.075),ext('z',[[-.57,.44],[-.27,.44],[-.3,.26],[-.54,.26]],.008,'#5fa3c4',at(.044)),ext('z',[...arc(-.5,.62,.022,0,360,10)],.004,'#ffffff',at(.036)),ext('z',[...arc(-.33,.66,.03,0,360,10)],.004,'#ffffff',at(.036)),
  // 젖병
  ext('z',roundRect(.13,.3,.03,0,.35),.008,'#ffffff',at(.036)),ext('z',roundRect(.11,.17,.02,0,.3),.006,'#f3e2b8',at(.042)),ext('z',roundRect(.14,.05,.01,0,.53),.008,'#d9695a',at(.038)),ext('z',[[-.035,.555],[.035,.555],[.022,.62],[0,.645],[-.022,.62]],.008,'#e9b48f',at(.036)),
  // 기저귀 찬 아기
  ...face(.42,.6,.08),soft(.42,.43,.036,.17,.18,.01,'#e9c3a6',{radius:.004,finish:'matte'}),ext('z',[[.32,.4],[.52,.4],[.48,.27],[.36,.27]],.008,'#ffffff',at(.044))];};
/** 유축기와 젖병 — 탁자 위 소품 */
const breastPump=()=>[soft(-.06,.05,0,.15,.1,.14,'#f3e4e0',{radius:.03,finish:'gloss'}),box(-.06,.07,.071,.07,.03,.004,'#8fc3d6',{finish:'glow'}),...[.07,.15].flatMap(x=>[cyl(x,.05,.0,.026,.1,'#fbf6ea',{finish:'gloss'}),cyl(x,.108,0,.022,.018,'#e3b56a'),lathe(x,.112,0,[[0,0],[.012,0],[.036,.045],[.03,.045],[0,.012]],'#dfeef0',{finish:'gloss'})]),tube([[-.02,.09,0],[.03,.17,.0],[.07,.15,0]],.004,'#cfd9dc'),cyl(-.18,.045,.03,.024,.09,'#cfe3ea',{finish:'gloss'}),ball(-.18,.1,.03,.016,.018,.016,'#e9a59a',{finish:'gloss',segments:[8,6]})];
/** 아기 인형과 속싸개 — 실습 방석 */
const dollMat=()=>[soft(0,.03,0,.62,.06,.78,'#f3e2c0',{radius:.028,crown:.008,finish:'fabric'}),soft(0,.068,.02,.4,.016,.5,'#f7f3ea',{radius:.007,finish:'fabric'}),...baby(0,.075,.02,'#f0b9bd',1.15),soft(-.24,.075,.26,.12,.03,.16,'#ffffff',{radius:.012,finish:'fabric'}),cyl(.24,.12,.27,.026,.11,'#cfe3ea',{finish:'gloss'}),ball(.24,.185,.27,.018,.016,.018,'#e9a59a',{finish:'gloss',segments:[8,6]})];
/** 족욕 의자 — 기댄 안락의자 앞의 편백 족욕통 */
const footbathChair=()=>{const Z=-.36;return [surface(soft(0,.42,Z+.03,.6,.14,.6,'fabric',{radius:.05,crown:.015})),soft(0,.76,Z-.27,.62,.72,.16,'fabric',{radius:.07,rotate:[-.2,0,0]}),soft(0,1.02,Z-.27,.4,.16,.1,'#fbf6ea',{radius:.045,finish:'fabric',rotate:[-.2,0,0]}),box(0,.28,Z,.62,.16,.6,'fabric',{tone:-.12,cornerRadius:.03}),...[-1,1].map(s=>soft(s*.38,.42,Z+.02,.14,.36,.66,'fabric',{radius:.05,tone:-.06})),...legs4(.74,.6,.21,'wood',{inset:.07,r:.024}).map(p=>({...p,position:[p.position[0],p.position[1],R(p.position[2]+Z)]})),
 {...ext('y',oval(.27,.25,0,.25,28),.3,'#d3a871',{at:.15,finish:'wood'}),holes:[oval(.235,.215,0,0,28)]},ext('y',oval(.24,.22,0,.25,24),.03,'#c39660',{at:.03,finish:'wood'}),ext('y',oval(.234,.214,0,.25,24),.01,'#bfe3e2',{at:.22,finish:'gloss'}),...[.07,.24].map(y=>tube(oval(.272,.252,0,.25,24).map(([x,z])=>[x,y,z]),.009,'#8a6a45',{closed:true,bend:0,radial:6})),...[[-.1,.2],[.12,.33],[.02,.4]].map(([x,z],i)=>ball(x,.227,z,.022,.006,.018,['#e59aa0','#f3d3c9','#e59aa0'][i],{segments:[8,5]}))];};

// ── 동물병원 · 펫 ──
/** 푸들 — 가위로 둥글게 다듬은 털 뭉치. 앞이 +Z, 발이 y */
const poodle=(y,coat='#e3bd92',k=1)=>{const G={finish:'fabric',segments:[12,9]},b=(px,py,pz,a,c,e,m=coat,o={})=>ball(R(px*k),R(y+py*k),R(pz*k),R(a*k),R(c*k),R(e*k),m,{...G,...o});
 return [b(0,.35,-.05,.115,.11,.19),b(0,.37,.12,.145,.14,.13),b(0,.49,.18,.07,.1,.07),b(0,.585,.23,.066,.062,.075),b(0,.565,.31,.03,.028,.055),b(0,.578,.362,.014,.012,.012,'#2b2320'),b(0,.66,.21,.082,.07,.08),...[-1,1].flatMap(s=>[b(s*.09,.555,.2,.036,.08,.046),b(s*.034,.6,.293,.01,.011,.008,'#1f1a18'),b(s*.075,.33,-.18,.065,.08,.08),
  ...[.13,-.2].flatMap(z=>[cyl(R(s*.075*k),R(y+.15*k),R(z*k),R(.02*k),R(.24*k),coat,{finish:'fabric'}),b(s*.075,.06,z,.048,.06,.05)])]),cyl(0,R(y+.43*k),R(-.25*k),R(.012*k),R(.12*k),coat,{finish:'fabric',rotate:[-.5,0,0]}),b(0,.52,-.29,.048,.048,.048)];};
/** 동물 진료대 — 스테인리스 상판에 누운 개와 청진기 */
const vetTable=()=>[slab(0,.03,0,.7,.06,.46,PALE,{r:.08,finish:'satin'}),box(0,.42,0,.26,.74,.2,SHELL,{finish:'satin',cornerRadius:.03}),box(0,.8,0,.9,.05,.4,'silver'),surface(slab(0,.85,0,1.34,.045,.66,'silver',{r:.05,finish:'steel'})),slab(0,.876,0,1.18,.01,.52,'#3f4b52',{r:.04,finish:'rubber'}),...spin(dog({lie:true,coat:'#d3a169',ear:'#7f5733',k:1.12}),90,-.04,.882,0),
 tube([[.1,1.01,.19],[.28,.89,.24],[.42,.89,.14],[.5,.89,.2]],.007,DARK),cyl(.52,.895,.2,.028,.02,'silver',{finish:'chrome'}),cyl(-.52,.93,-.18,.035,.1,'#dff0ee',{finish:'gloss'})];
/** 개 엑스레이 판독대 — 등뼈 · 갈비뼈 · 다리뼈가 비치는 필름 */
const petFilm=()=>{const B='#dfe6e8',G={finish:'glow',radial:6,bend:.04},t=(p,q)=>tube(p.map(([x,y])=>[x,y,.047]),q,B,G);
 return [box(0,.33,.02,1.12,.66,.04,'#e3e8e8',{finish:'satin',cornerRadius:.012}),box(0,.33,.0415,1.02,.56,.004,'#1d272d',{finish:'gloss'}),ball(-.02,.35,.0445,.27,.12,.002,'#4a5961',{finish:'matte'}),ball(.33,.44,.0445,.11,.075,.002,'#4a5961',{finish:'matte'}),
  t([[-.3,.4],[-.05,.43],[.16,.41],[.27,.46]],.013),ball(.33,.46,.047,.055,.042,.003,B,{finish:'glow'}),ball(.395,.435,.047,.04,.02,.003,B,{finish:'glow'}),...[-.02,.03,.08,.13].map((x,i)=>t([[x,.42],[R(x-.03),.33],[R(x-.005),R(.25+i*.008)]],.0055)),t([[-.3,.4],[-.36,.44],[-.4,.52]],.007),
  t([[-.26,.39],[-.31,.27],[-.26,.19],[-.28,.09]],.009),t([[-.21,.38],[-.22,.27],[-.17,.18],[-.18,.09]],.009),t([[.17,.36],[.14,.24],[.18,.16],[.17,.08]],.009),t([[.22,.37],[.23,.25],[.27,.17],[.26,.09]],.009)];};
/** 넥칼라 — 엎드린 개(크기 k)의 목에 두른 깔때기. 개와 함께 돌린다 */
const collar=k=>[lathe(0,R(.3*k),R(.15*k),[[R(.085*k),0],[R(.22*k),R(.2*k)],[R(.21*k),R(.2*k)],[R(.077*k),0]],'#f3f8f9',{finish:'gloss',rotate:[PI/2-.2,0,0]})];
/** 입원장 — 스테인리스 여섯 칸, 넥칼라를 한 개와 고양이가 쉰다 */
const animalCage=()=>{const W=2.16,D=.68,X=[-.71,0,.71],Y=[.2,.99],H=.74;
 return [box(0,.1,-.02,W-.06,.08,D-.1,DARK),...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.98,sz*.24,{r:.028}))),box(0,.95,-D/2+.012,W-.02,1.6,.02,'#eef3f4',{finish:'satin'}),...[-1.07,-.355,.355,1.07].map(x=>box(x,.95,0,.03,1.62,D,'silver')),...[.165,.955,1.745].map(y=>box(0,y,0,W,.03,D,'silver')),
  // 칸마다 창살문 · 걸쇠 · 담요
  ...Y.flatMap((y,r)=>X.flatMap((x,c)=>[...[-.24,-.08,.08].map(k=>bar(x+k,y+H/2-.01,D/2-.01,.011,H-.03,.011,'silver')),bar(x,y+H*.72,D/2-.004,.66,.014,.012,'silver'),bar(x+.285,y+H*.45,D/2-.004,.05,.16,.02,DARK),box(x,R(y-.005),.04,.6,.03,.54,['#8fb9c9','#e3c9a3','#c9a7b4','#b9c9a3','#8fb9c9','#e3c9a3'][r*3+c],{finish:'fabric',cornerRadius:.012})])),
  // 환자들
  ...spin([...lite(dog({lie:true,coat:'#efe6d6',ear:'#c9b699',k:.95})),...collar(.95)],38,-.74,1.0,-.02),...spin(lite(cat({coat:'#c98f55',k:1.5})),12,0,1.0,.1),...spin(lite(dog({lie:true,coat:'#a9713f',ear:'#4a3524',k:1})),-52,.04,.21,.04),...spin(lite(cat({coat:'#c9cfd1',k:1.45})),20,.71,.21,.1),
  // 문에 건 수액과 기록판
  tube([[.98,1.74,D/2+.03],[.98,1.86,D/2+.03],[.88,1.86,D/2+.03]],.007,'silver'),soft(.88,1.72,D/2+.03,.1,.2,.035,'#e3eef0',{radius:.016,finish:'gloss'}),box(-.71,1.62,D/2+.004,.16,.1,.006,'#f7f4ea',{finish:'matte'})];};
/** 큰 개 입원장 — 넓은 칸 넷, 넥칼라를 한 개와 담요에 엎드린 개 */
const largeCage=()=>{const W=2.0,D=.8,X=[-.49,.49],Y=[.2,1.03],H=.78;
 return [box(0,.1,-.02,W-.06,.08,D-.1,DARK),...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.9,sz*.3,{r:.028}))),box(0,.99,-D/2+.012,W-.02,1.68,.02,'#eef3f4',{finish:'satin'}),...[-.985,0,.985].map(x=>box(x,.99,0,.03,1.7,D,'silver')),...[.165,.995,1.825].map(y=>box(0,y,0,W,.03,D,'silver')),
  ...Y.flatMap((y,r)=>X.flatMap((x,c)=>[...[-.36,-.18,0,.18].map(k=>bar(x+k,y+H/2-.01,D/2-.01,.011,H-.03,.011,'silver')),bar(x,y+H*.74,D/2-.004,.93,.014,.012,'silver'),bar(x+.42,y+H*.45,D/2-.004,.05,.16,.02,DARK),box(x,R(y-.005),.04,.88,.03,.66,['#e3c9a3','#8fb9c9','#b9c9a3','#c9a7b4'][r*2+c],{finish:'fabric',cornerRadius:.012})])),
  ...spin([...lite(dog({lie:true,coat:'#dcae72',ear:'#a9743f',k:1.15})),...collar(1.15)],30,-.52,1.03,-.02),...spin(lite(dog({lie:true,coat:'#f1ece2',ear:'#5b5148',k:1.15})),-58,.5,.215,.04),...spin(lite(dog({lie:true,coat:'#8a6240',ear:'#3a2a1f',k:1.1})),-36,.45,1.035,-.02),
  tube([[-.96,1.8,D/2+.03],[-.96,1.95,D/2+.03],[-.84,1.95,D/2+.03]],.007,'silver'),soft(-.84,1.8,D/2+.03,.11,.22,.035,'#e3eef0',{radius:.016,finish:'gloss'}),...X.map(x=>box(x,R(1.72),D/2+.004,.18,.11,.006,'#f7f4ea',{finish:'matte'})),lathe(-.2,.21,.26,[[0,0],[.075,0],[.09,.06],[.075,.06],[.06,.015],[0,.015]],'#4f8fa8',{finish:'gloss'})];};
/** 회복 방석 — 넥칼라를 하고 앞다리에 붕대를 감은 개가 엎드려 있다 */
const dogRecovery=()=>[soft(0,.07,0,1.12,.14,.82,'#7fa9bd',{radius:.06,finish:'fabric'}),soft(0,.15,.02,.92,.07,.62,'#e9f0f0',{radius:.03,crown:.01,finish:'fabric'}),...[-1,1].map(s=>soft(s*.5,.17,0,.13,.16,.8,'#7fa9bd',{radius:.06,finish:'fabric'})),soft(0,.17,-.35,1.0,.16,.13,'#7fa9bd',{radius:.06,finish:'fabric'}),
 ...spin([...lite(dog({lie:true,coat:'#d9a566',ear:'#8f5f35',k:1.25})),...collar(1.25),cyl(.094,.06,.33,.05,.1,'#ffffff',{rotate:[PI/2,0,0],finish:'fabric'})],68,-.08,.185,0),soft(-.3,.22,-.02,.34,.04,.46,'#e3a78f',{radius:.018,finish:'fabric'}),lathe(.36,.0,.52,[[0,0],[.09,0],[.105,.07],[.09,.07],[.075,.015],[0,.015]],'#4f8fa8',{finish:'gloss'})];
/** 넥칼라를 한 개 — 바닥에 엎드려 있다 */
const coneDog=()=>[...lite(dog({lie:true,coat:'#efe6d6',ear:'#8a6238',k:1.15})),...collar(1.15)];
/** 동물 체중계 — 바닥에 놓인 넓은 발판에 올라선 개와 눈금 화면 */
const dogScale=()=>[slab(0,.03,0,1.0,.06,.62,'silver',{r:.05,finish:'steel'}),slab(0,.063,0,.92,.01,.54,DARK,{r:.04,finish:'rubber'}),cyl(-.42,.5,-.24,.016,.88,'silver'),box(-.42,.98,-.22,.26,.17,.05,SHELL,{finish:'gloss',cornerRadius:.015,rotate:[-.35,0,0]}),box(-.42,.985,-.193,.2,.1,.004,'#57d07a',{finish:'glow',rotate:[-.35,0,0]}),...spin(lite(dog({coat:'#f1ece2',ear:'#5b5148',k:1.05})),90,.04,.07,0)];
/** 미용 테이블 — 올가미 걸이 아래 선 푸들 */
const groomTable=()=>[slab(0,.03,0,.78,.05,.5,DARK,{r:.06,finish:'satin'}),ext('x',[[-.16,.05],[.16,.05],[.1,.72],[-.1,.72]],.24,'#5b6a73',{finish:'satin',bevel:.01}),slab(0,.76,0,1.06,.05,.58,'silver',{r:.05,finish:'steel'}),surface(slab(0,.79,0,1.02,.014,.54,DARK,{r:.04,finish:'rubber'})),
 tube([[-.48,.76,-.2],[-.48,1.78,-.2],[-.08,1.78,-.1]],.014,'silver',{finish:'chrome',bend:.05}),tube([[-.08,1.78,-.1],[.02,1.52,-.01]],.006,'#d9573f'),tube(Array.from({length:14},(_,i)=>{const a=i/14*PI*2;return [R(.18+Math.cos(a)*.0-.01),R(1.32+Math.cos(a)*.1),R(Math.sin(a)*.1)];}),.007,'#d9573f',{closed:true,bend:0,radial:6}),tube([[.02,1.52,-.01],[.17,1.42,0]],.006,'#d9573f'),
 ...spin(poodle(.8),90),...[[-.36,.16,'#d9896a'],[-.44,.12,'#8fb9c9']].map(([x,z,m])=>cyl(x,.86,z,.026,.12,m,{finish:'gloss'}))];
/** 애견 목욕조 — 거품을 뒤집어쓴 개, 물막이 벽과 샤워기 */
const dogBath=()=>{const rim=roundRect(1.34,.7,.12),hole=roundRect(1.22,.58,.09);return [...[-1,1].flatMap(sx=>[-1,1].map(sz=>cyl(sx*.52,.29,sz*.23,.024,.58,'silver'))),box(0,.16,0,1.02,.02,.46,'silver'),box(-.25,.27,0,.3,.2,.34,'#e9dcc4',{finish:'card'}),box(.2,.25,0,.36,.16,.36,'#8fb9c9',{finish:'satin',cornerRadius:.02}),
 slab(0,.6,0,1.28,.04,.64,'silver',{r:.11,finish:'steel'}),{...ext('y',rim,.42,SHELL,{at:.83,finish:'gloss'}),holes:[hole]},ext('y',hole,.012,'#cfe8ee',{at:.8,finish:'gloss'}),box(0,1.28,-.34,1.34,.5,.03,'#dcebee',{finish:'gloss'}),cyl(.42,1.18,-.3,.045,.05,'silver',{finish:'chrome',rotate:[PI/2,0,0]}),tube([[.42,1.18,-.28],[.42,1.1,-.2],[.56,1.05,-.1]],.013,'silver',{finish:'chrome'}),tube([[.42,1.22,-.3],[.44,1.5,-.3],[.6,1.45,-.24],[.62,1.12,-.18]],.01,'#aebcc1',{bend:.08}),
 ...[[-.5,'#f0c98a'],[-.4,'#a9c79a']].map(([x,m])=>cyl(x,1.57,-.27,.034,.14,m,{finish:'gloss'})),box(-.45,1.49,-.266,.3,.02,.12,'silver'),
 ...spin(dog({coat:'#a9713f',ear:'#6b4526',k:1.05}),90,-.08,.7,.02),...[[-.2,1.17,.02,.11],[-.05,1.19,.0,.1],[.05,1.15,.08,.075],[-.28,1.1,.07,.075],[.14,1.42,.02,.06],[-.1,1.08,.13,.07]].map(([x,y,z,q])=>ball(x,y,z,q,R(q*.62),R(q*.85),'#ffffff',{finish:'matte',segments:[12,8]})),...[[-.45,.1],[-.3,-.16],[.2,.18],[.4,.02],[.02,-.18],[.45,-.18],[-.12,.2]].map(([x,z],i)=>ball(x,.81,z,R(.07+i%3*.02),.035,.07,'#ffffff',{finish:'matte',segments:[10,7]}))];};
/** 펫 호텔 객실 — 지붕을 얹은 집 모양 방 세 칸, 유리문 안의 방석과 개 */
const petSuites=()=>{const C=['#e9b48f','#a9cbbd','#a9bfd9'],D=.86;return [-1.06,0,1.06].flatMap((x,i)=>[box(x,.04,0,1.0,.08,D,'wood'),box(x,.515,-D/2+.015,.96,.88,.03,C[i],{finish:'satin',tone:.35}),...[-1,1].map(s=>box(R(x+s*.482),.52,0,.03,.9,D-.006,'#fbf6ec',{finish:'satin'})),
  ext('z',[[x-.5,.96],[x+.5,.96],[x,1.42]],.03,'#fbf6ec',{at:-D/2+.03}),{...ext('z',[[x-.5,.08],[x+.5,.08],[x+.5,.96],[x,1.42],[x-.5,.96]],.035,C[i],{at:D/2-.02,finish:'satin'}),holes:[[[-.4,-.61],[.4,-.61],[.4,.12],[.24,.27],[-.24,.27],[-.4,.12]]]},
  ...[-1,1].map(s=>({...ext('z',[[-.6,-.018],[.6,-.018],[.6,.018],[-.6,.018]],D+.06,C[i],{finish:'satin',tone:-.12}),position:[R(x+s*.26),1.2,0],size:[1.2*.6,.036,D+.06],profile:[[-.355,-.018],[.355,-.018],[.355,.018],[-.355,.018]],rotate:[0,0,R(-s*.745)]})),
  box(x,.21,D/2-.03,.78,.24,.01,'window'),box(x,.335,D/2-.03,.8,.02,.02,'#fbf6ec',{finish:'satin'}),soft(x,.12,.06,.74,.09,.56,'#f7efe0',{radius:.04,crown:.01,finish:'fabric'}),
  ...spin(lite(i===0?dog({lie:true,coat:'#efe6d6',ear:'#c9b699',k:.9}):i===1?dog({lie:true,coat:'#a9713f',ear:'#5f3f26',k:.9}):cat({coat:'#9aa0a3',k:1.25})),[35,-25,-10][i],x,.16,.06),lathe(R(x-.3),.085,D/2-.13,[[0,0],[.06,0],[.07,.05],[.058,.05],[.05,.012],[0,.012]],['#4f8fa8','#d9695a','#e3a63f'][i],{finish:'gloss'})]);};
/** 놀이 터널 — 색을 이어 붙인 둥근 통로 */
const dogTunnel=()=>['#e3a63f','#4f8fa8','#d9695a','#7fb069'].map((m,i)=>({...ext('x',oval(.33,.33,0,.344,28),.36,m,{at:R(-.54+i*.36),finish:'satin',bevel:.01}),holes:[oval(.285,.285,0,0,28)]})).concat([-.72,-.18,.18,.72].map(x=>tube(oval(.33,.33,0,.344,24).map(([z,y])=>[x,y,z]),.014,'#fbf6ec',{closed:true,bend:0,radial:6})),[-1,1].map(s=>slab(0,.012,s*.28,1.4,.024,.1,'#fbf6ec',{r:.02})));
/** 놀이터 울타리 — 뼈다귀 모양 창을 낸 낮은 나무 판 */
const BONE=[[-.42,.12],[-.5,.26],[-.4,.36],[-.27,.3],[-.22,.12],[.22,.12],[.27,.3],[.4,.36],[.5,.26],[.42,.12],[.5,-.02],[.4,-.14],[.27,-.08],[.22,.02],[-.22,.02],[-.27,-.08],[-.4,-.14],[-.5,-.02]].map(([x,y])=>[x,R(y-.08)]);
const petFence=()=>[box(0,.34,0,1.3,.5,.03,'#fbf6ec',{finish:'satin'}),box(0,.61,0,1.36,.04,.05,'wood'),...[-1,1].flatMap(s=>[box(s*.65,.32,0,.05,.64,.05,'wood'),slab(s*.65,.012,0,.1,.024,.34,'wood',{r:.02})]),ext('z',BONE.map(([x,y])=>[R(x*.7),R(.35+y*.7)]),.036,'#e9b48f',{finish:'satin'})];
/** 반려동물 용품 선반 — 사료 포대 · 캔 · 장난감 · 목줄 */
const petShelf=()=>{const bag=(x,y,w,h,m,e)=>[soft(x,R(y+h/2),.02,w,h,.17,m,{radius:.03,finish:'satin'}),box(x,R(y+h-.015),.02,R(w*.94),.03,.05,m,{tone:-.25,finish:'satin'}),ext('z',BONE.map(([u,v])=>[R(x+u*w*.7),R(y+h*.48+v*w*.7)]),.006,e,{at:.109,finish:'satin'})];
 return [...[-1,1].map(s=>box(s*.68,.86,0,.03,1.72,.38,'wood')),box(0,.86,-.18,1.34,1.7,.012,'wood',{tone:.25}),...[.08,.62,1.08,1.46].map(y=>box(0,y,0,1.34,.025,.37,'wood')),box(0,1.71,0,1.4,.025,.39,'wood'),
  ...[[-.48,'#c9573f','#fbf6ec'],[-.16,'#4f8fa8','#fbf6ec'],[.16,'#e3a63f','#7a4a2a'],[.48,'#6f9a5a','#fbf6ec']].flatMap(([x,m,e])=>bag(x,.093,.28,.42,m,e)),...[[-.5,'#e9dcc4','#c9573f'],[-.25,'#8fb9c9','#fbf6ec'],[0,'#d9a7b4','#fbf6ec']].flatMap(([x,m,e])=>bag(x,.633,.21,.32,m,e)),
  ...[.24,.36,.48,.6].map((x,i)=>cyl(x,.7,.04,.05,.13,['#c9573f','#e3a63f','#6f9a5a','#4f8fa8'][i],{finish:'gloss'})),...[.3,.42,.54].map((x,i)=>cyl(x,.83,.04,.05,.13,['#4f8fa8','#c9573f','#e3a63f'][i],{finish:'gloss'})),
  ...[-.52,-.36,-.2].map((x,i)=>ball(x,1.155,.04,.062,.062,.062,['#e3673f','#7fb069','#f0c23f'][i],{finish:'rubber'})),ext('z',BONE.map(([u,v])=>[R(.06+u*.26),R(1.16+v*.26)]),.05,'#f3ead6',{finish:'satin'}),...[.3,.52].map((x,i)=>lathe(x,1.093,.03,[[0,0],[.085,0],[.1,.07],[.085,.07],[.07,.015],[0,.015]],['#8fb9c9','#d9695a'][i],{finish:'gloss'})),
  ...[-.45,-.15,.15,.45].map((x,i)=>soft(x,1.545,.02,.22,.14,.24,['#d9a7b4','#8fb9c9','#e3c9a3','#a9cbbd'][i],{radius:.045,finish:'fabric'}))];};
/** 이동장 — 앞창 안의 고양이 */
const petCarrier=()=>[box(0,.185,-.02,.36,.37,.5,'#d9dfe0',{finish:'satin',cornerRadius:.05}),box(0,.19,.235,.29,.27,.012,'#26313a',{finish:'matte'}),ball(0,.17,.235,.075,.07,.03,'#c98f55',{finish:'fabric'}),...[-1,1].flatMap(s=>[ball(s*.045,.235,.235,.02,.03,.016,'#c98f55',{finish:'fabric'}),ball(s*.028,.18,.263,.011,.013,.006,'#6fa05a',{finish:'gloss'})]),...[-.1,-.05,0,.05,.1].map(x=>bar(x,.19,.272,.006,.26,.006,'silver')),box(0,.19,-.02,.37,.05,.51,'#4f8fa8',{finish:'satin',cornerRadius:.02}),tube([[0,.37,-.12],[0,.43,-.1],[0,.43,.06],[0,.37,.08]],.014,'#4f8fa8')];
/** 동물병원 표지판 — 십자 안의 발바닥 */
const pawSign=()=>[ext('z',[[-.24,.96],[.24,.96],[.24,.72],[.48,.72],[.48,.24],[.24,.24],[.24,0],[-.24,0],[-.24,.24],[-.48,.24],[-.48,.72],[-.24,.72]],.05,'#2f8f96',{at:.025,bevel:.01,finish:'satin'}),...shift([ext('z',[...arc(0,.33,.17,200,340,8),...arc(.09,.4,.09,-20,80,4),...arc(0,.42,.1,60,120,4),...arc(-.09,.4,.09,100,200,4)],.03,'#ffffff',{at:.05,bevel:.008,finish:'gloss'}),...[[-.21,.5,.055,.075],[-.08,.62,.058,.08],[.08,.62,.058,.08],[.21,.5,.055,.075]].map(([x,y,a,b])=>ext('z',oval(a,b,x,y,18),.03,'#ffffff',{at:.05,bevel:.008,finish:'gloss'}))],0,.045,.015)];

// ── 약국 ──
const CROSS=(x,y,q)=>[[-.17,.5],[.17,.5],[.17,.17],[.5,.17],[.5,-.17],[.17,-.17],[.17,-.5],[-.17,-.5],[-.17,-.17],[-.5,-.17],[-.5,.17],[-.17,.17]].map(([u,v])=>[R(x+u*q),R(y+v*q)]);
const TINT=['#d9695a','#4f8fc4','#e3a63f','#5f9f6f','#8f7fc4','#d98aa3','#3fa6a0'];
/** 약 상자 한 줄 — 흰 상자마다 다른 색 띠. x0~x1 사이를 채운다, z 는 상자 앞면 */
function pills(x0,x1,y,z,seed,{h=.17,d=.13,gap=.018,wide=1}={}){const out=[];let x=x0,k=seed;while(x<x1-.06){const w=[.15,.1,.19,.12,.16][k%5]*wide,q=Math.min(w,x1-x),t=h*[1,.82,.92,.74][k%4],m=TINT[(k*3+seed)%7];out.push(bar(x+q/2,y+t/2,z-d/2,q,t,d,k%6===4?m:'#f7f6f1',{finish:'satin'}),bar(x+q/2,y+t*(k%2?.3:.68),z-.002,q*.98,t*.24,.01,k%6===4?'#f7f6f1':m,{finish:'satin'}));x+=q+gap;k++;}return out;}
/** 약병 한 줄 — 흰 뚜껑의 색 병 */
const bottles=(x0,n,step,y,z,seed,q=.04,h=.15)=>Array.from({length:n},(_,i)=>{const m=['#c98a3f','#5f9f6f','#f3efe2','#d9695a','#4f8fc4'][(i+seed)%5],x=R(x0+i*step);return [cyl(x,R(y+h*.4),z,q,R(h*.8),m,{finish:'gloss'}),cyl(x,R(y+h*.88),z,R(q*.72),R(h*.18),(i+seed)%5===2?'#5f9f6f':'#ffffff')];}).flat();
/** 약장 — 초록 십자 머리판 아래 약 상자가 빼곡한 선반과 아래 서랍 */
const medicineWall=()=>[box(0,.42,0,2.5,.8,.4,SHELL,{finish:'satin'}),box(0,.03,.0,2.44,.06,.34,DARK),...fronts(0,.44,.2,2.46,.74,{cols:5,rows:2,kind:'drawer',material:'#e6efe9',finish:'satin',handles:'knob'}),slab(0,.835,.01,2.54,.03,.44,'wood',{r:.01}),box(0,1.44,-.19,2.5,1.2,.02,'#dfe9e3',{finish:'satin'}),...[-1.24,0,1.24].map(x=>box(x,1.44,-.03,.025,1.2,.32,SHELL,{finish:'satin'})),...[1.23,1.62].map(y=>box(0,y,-.03,2.46,.02,.32,SHELL,{finish:'satin'})),
 ...[.852,1.242,1.632].flatMap((y,r)=>[...pills(-1.2,-.03,y,.1,r*3+1,{h:.3,wide:1.35}),...pills(.04,1.21,y,.1,r*3+4,{h:.3,wide:1.35})]),box(0,2.17,0,2.54,.28,.38,'#3f9a63',{finish:'satin',cornerRadius:.012}),ext('z',CROSS(-.95,2.17,.21),.02,'#ffffff',{at:.2,finish:'satin'}),ext('z',CROSS(.95,2.17,.21),.02,'#ffffff',{at:.2,finish:'satin'})];
/** 복약 상담 카운터 — 초록 십자를 단 앞판과 비타민 진열창, 상판의 약봉투 · 약절구 */
const medicineCounter=()=>[box(-.68,.5,0,1.26,1.0,.62,SHELL,{finish:'satin'}),box(-.68,.5,.312,1.24,.96,.012,'#e6efe9',{finish:'satin'}),ext('z',CROSS(-.68,.56,.46),.03,'#3f9a63',{at:.33,finish:'gloss'}),box(.64,.09,0,1.32,.18,.62,SHELL,{finish:'satin'}),box(.64,.55,-.28,1.32,.92,.04,SHELL,{finish:'satin'}),box(1.285,.58,0,.03,.82,.6,SHELL,{finish:'satin'}),...[.19,.58].map(y=>box(.64,y,.02,1.28,.02,.54,'#f7f6f1',{finish:'satin'})),
 ...bottles(.1,8,.15,.2,.18,0,.05,.22),...pills(.05,1.24,.2,.02,2,{h:.26}),...bottles(.1,8,.15,.59,.18,2,.05,.22),...pills(.05,1.24,.59,.02,5,{h:.26}),box(.64,.6,.302,1.3,.8,.008,'window'),surface(slab(0,1.03,0,2.64,.04,.7,'wood',{r:.02})),
 // 상판 — 약봉투, 약절구, 처방 봉지, 투명 진열대
 ...[[-1.12,.12,.25],[-1.02,.08,-.2]].map(([x,z,t],i)=>box(x,R(1.056+i*.012),z,.17,.01,.24,i?'#e9f3ec':'#ffffff',{finish:'matte',rotate:[0,t,0]})),box(-1.12,1.062,.12,.1,.004,.05,'#3f9a63',{rotate:[0,.25,0]}),lathe(1.08,1.05,-.05,[[0,0],[.05,0],[.045,.02],[.08,.06],[.09,.12],[.078,.12],[.066,.065],[0,.05]],'#f7f4ea',{finish:'ceramic'}),tube([[1.07,1.11,-.05],[1.15,1.24,-.09]],.014,'#f7f4ea',{finish:'ceramic'}),
 box(.62,1.13,.18,.4,.16,.012,'glass',{rotate:[-.3,0,0]}),...pills(.45,.8,1.05,.17,3,{h:.1,d:.07}),cyl(.92,1.12,.2,.03,.14,'#dff0ee',{finish:'gloss'}),cyl(.92,1.21,.2,.012,.05,'#3f9a63')];
/** 일반약 매대 — 층마다 약 상자와 비타민 병, 머리판의 초록 십자 */
const otcGondola=()=>[box(0,.06,0,1.76,.12,.84,'#5b6a73',{finish:'satin'}),box(0,.78,0,1.72,1.36,.03,'#e6efe9',{finish:'satin'}),...[[.13,.41],[.52,.33],[.88,.29],[1.2,.25]].flatMap(([y,d])=>[box(0,y,0,1.74,.022,R(d*2),SHELL,{finish:'satin'}),...[-1,1].map(s=>box(0,R(y+.02),R(s*d),1.74,.045,.008,'#3f9a63',{finish:'satin'}))]),
 ...pills(-.85,.0,.142,.36,1,{h:.27,d:.2}),...bottles(.09,6,.145,.142,.27,1,.056,.27),...bottles(-.79,6,.145,.532,.22,3,.052,.24),...pills(.06,.86,.532,.28,4,{h:.23,d:.18}),...pills(-.85,.12,.892,.24,6,{h:.21,d:.16}),...bottles(.23,5,.145,.892,.17,0,.048,.22),...bottles(-.78,9,.195,1.212,.15,2,.05,.2),
 ...[[.142,.3],[.532,.24],[.892,.2],[1.212,.16]].flatMap(([y,z],i)=>[bar(-.42,R(y+.1),-z,.82,.2,.14,'#f7f6f1',{finish:'satin'}),bar(.44,R(y+.1),-z,.82,.2,.14,TINT[i],{finish:'satin'})]),box(0,1.5,0,1.76,.22,.06,'#3f9a63',{finish:'satin',cornerRadius:.012}),ext('z',CROSS(0,1.5,.16),.075,'#ffffff',{finish:'satin'})];
/** 초록 십자 표지등 */
const crossSign=()=>[ext('z',CROSS(0,.36,.72),.09,'#2f8a55',{at:.045,bevel:.01,finish:'satin'}),ext('z',CROSS(0,.36,.6),.012,'#4fd08a',{at:.094,finish:'glow'}),ext('z',CROSS(0,.36,.34),.008,'#e9fbf0',{at:.102,finish:'glow'})];

// ── 어르신 돌봄 ──
/** 종이꽃 한 송이 — 겹친 꽃잎과 노란 술 */
const paperFlower=(x,y,z,q,m)=>[...[0,1,2,3,4,5].map(i=>{const a=i/6*PI*2;return ball(x+Math.cos(a)*q*.55,y,z+Math.sin(a)*q*.55,q*.5,q*.2,q*.5,m,{finish:'matte',segments:[8,5]});}),ball(x,R(y+q*.12),z,q*.34,q*.24,q*.34,'#f0c23f',{finish:'matte',segments:[8,6]})].map(p=>({...p,position:p.position.map(R),size:p.size.map(R)}));
/** 공예 탁자 — 가운데에 색종이 · 종이꽃 · 크레용 · 풀. 앉는 가장자리는 비워 둔다 */
const craftTable=()=>[surface(slab(0,.745,0,2.0,.035,1.05,'wood',{r:.12})),...legs4(2.0,1.05,.73,'wood',{inset:.12,r:.032,foot:.8}),box(0,.69,0,1.7,.06,.76,'wood',{tone:-.1}),
 ...[['#e9b0b6',-.68,.04,.2],['#a9cbe3',-.52,-.09,-.3],['#f0d98f',-.42,.08,.5],['#b9d6a3',.7,-.05,.3],['#e9b0b6',.84,.08,-.2]].map(([m,x,z,t],i)=>box(x,R(.766+i*.003),z,.24,.004,.24,m,{finish:'matte',rotate:[0,t,0]})),
 lathe(.02,.763,0,[[0,0],[.17,0],[.22,.13],[.205,.13],[.155,.012],[0,.012]],'#d3a871',{finish:'wood'}),...paperFlower(-.09,.92,.03,.11,'#e2707a'),...paperFlower(.11,.93,-.05,.11,'#f0a64f'),...paperFlower(.04,.94,.12,.1,'#f7f0f2'),...paperFlower(-.02,.94,-.11,.09,'#c9a7d9'),...paperFlower(-.3,.79,-.14,.1,'#e59aa8'),...paperFlower(.36,.79,.15,.1,'#f0c23f'),
 box(.47,.79,-.1,.26,.05,.17,'#4f8fa8',{finish:'card'}),...['#d9573f','#e3a63f','#5f9f6f','#4f77b5','#8f6fb5'].map((m,i)=>bar(.38+i*.045,.83,-.1,.026,.04,.14,m,{finish:'satin'})),cyl(-.28,.825,.17,.035,.12,'#f7f4ea',{finish:'gloss'}),cyl(-.28,.9,.17,.016,.04,'#d9573f')];
/** 어르신 작품 게시판 — 대나무 족자 · 산수화 · 부채 그림과 어르신들 사진 */
const craftWall=()=>{const M=(z,o={})=>({at:z,finish:'matte',...o}),INK='#4a5350',scroll=(x,turn)=>[box(x,.62,.044,.32,.98,.006,'#efe6cf',{finish:'matte'}),...[1.12,.12].map(y=>tube([[x-.19,y,.052],[x+.19,y,.052]],.016,'#7a5a3f')),...[-.05,.05].map((d,i)=>bar(x+d*turn,.62+i*.04,.05,.022,R(.78-i*.14),.004,i?'#7f8a80':INK)),...[[.0,.92,.5],[.06,.8,-.4],[-.05,.7,.6],[.04,.5,-.5]].map(([dx,y,t])=>ball(R(x+dx*turn+t*.09),y,.052,.085,.017,.003,INK,{finish:'matte',rotate:[0,0,R(t)],segments:[10,6]})),box(R(x+.1*turn),.24,.05,.04,.04,.004,'#b8453a',{finish:'matte'})],
  photo=(x,y,m)=>[box(x,y,.044,.24,.28,.006,'#fbf6ea',{finish:'matte'}),box(x,R(y+.02),.049,.2,.2,.003,m,{finish:'matte'}),ball(x,R(y-.045),.052,.085,.05,.003,'#8a7f94',{finish:'matte',segments:[12,8]}),cyl(x,R(y+.035),.053,.042,.004,'#e2bea3',{rotate:[PI/2,0,0],finish:'matte'}),ball(x,R(y+.068),.056,.045,.026,.003,'#d9d7d0',{finish:'matte',segments:[12,8]})];
 return [box(0,.62,.015,2.4,1.24,.03,'wood'),box(0,.62,.034,2.3,1.14,.008,'#cdb592',{finish:'matte'}),...scroll(-.92,1),...scroll(-.5,-1),
  // 산수화 · 부채
  box(.18,.88,.046,.78,.5,.012,'wood',{tone:-.3}),box(.18,.88,.054,.7,.42,.004,'#efe6cf',{finish:'matte'}),ext('z',[[-.17,.7],[.02,.98],[.12,.86],[.26,1.02],[.4,.82],[.53,.7]],.004,'#8f9a96',M(.058)),ext('z',[[-.17,.67],[-.05,.82],[.1,.73],[.3,.85],[.53,.67]],.004,INK,M(.061)),cyl(.42,1.02,.058,.04,.004,'#c9695a',{rotate:[PI/2,0,0],finish:'matte'}),
  ext('z',[...arc(.18,.16,.36,20,160,12),...arc(.18,.16,.1,160,20,4)],.006,'#e6d3ac',M(.046)),...[-.17,-.04,.1,.2].map((d,i)=>cyl(R(.18+d),R(.42-Math.abs(d)*.3),.051,R(.024+i%2*.008),.003,'#b8453a',{rotate:[PI/2,0,0],finish:'matte'})),tube([[-.06,.3,.052],[.12,.38,.052],[.36,.36,.052]],.006,INK),
  ...photo(.76,.92,'#c9d6cf'),...photo(1.02,.92,'#d9cdb5'),...photo(.76,.36,'#d9cdb5'),...photo(1.02,.36,'#c3cfd9')];};
/** 휴식 리클라이너 — 등을 젖히고 발판을 편 의자. 다리를 뻗고 기댄다(머리 −Z) */
const careRecliner=()=>[box(0,.2,-.08,.62,.2,1.0,'fabric',{tone:-.2,cornerRadius:.03}),...[-1,1].flatMap(s=>[box(s*.26,.05,-.08,.06,.1,.8,DARK)]),surface(soft(0,.38,-.02,.58,.14,.62,'fabric',{radius:.05,crown:.0})),soft(0,.385,.55,.54,.12,.5,'fabric',{radius:.045,tone:.06}),tube([[-.2,.26,.3],[-.2,.31,.7]],.016,'silver'),tube([[.2,.26,.3],[.2,.31,.7]],.016,'silver'),
 soft(0,.78,-.55,.62,.86,.17,'fabric',{radius:.07,rotate:[-.52,0,0]}),soft(0,1.06,-.65,.46,.24,.13,'fabric',{radius:.055,tone:.18,rotate:[-.52,0,0]}),...[-1,1].map(s=>soft(s*.38,.42,-.1,.15,.44,.86,'fabric',{radius:.06,tone:-.06})),soft(.38,.66,-.02,.17,.03,.4,'#f3e2c0',{radius:.013,finish:'fabric'}),box(-.46,.5,.12,.02,.1,.05,DARK,{finish:'satin'})];
/** 낮은 침상 — 한쪽 난간과 체크 담요 */
const napBed=()=>[box(0,.2,0,.98,.18,1.92,'wood',{cornerRadius:.02}),...[-1,1].flatMap(sx=>[-1,1].map(sz=>box(sx*.43,.055,sz*.86,.08,.11,.08,'wood',{tone:-.15}))),box(0,.42,-.96,1.0,.56,.04,'wood',{cornerRadius:.02}),box(0,.33,.96,1.0,.36,.04,'wood',{cornerRadius:.02}),surface(soft(0,.36,0,.92,.15,1.86,'linen',{radius:.05,crown:.008})),pillow(0,.475,-.72,.56,.34,'#f3e2c0',{h:.09}),
 soft(0,.447,.66,.94,.03,.5,'#d9896a',{radius:.013,finish:'fabric'}),...[-.28,0,.28].map(x=>box(x,.464,.66,.05,.003,.5,'#f3d3b0',{finish:'matte'})),...[.5,.66,.82].map(z=>box(0,.4645,z,.92,.003,.04,'#f3d3b0',{finish:'matte'})),tube([[-.47,.3,-.5],[-.47,.62,-.5],[-.47,.62,.15],[-.47,.3,.15]],.016,'silver',{bend:.06}),tube([[-.47,.47,-.5],[-.47,.47,.15]],.01,'silver')];
/** 어르신별 복약 달력 — 이름표 대신 얼굴 동그라미와 요일 주머니 */
const pillPockets=()=>[box(0,.48,.012,1.14,.96,.024,'wood'),box(0,.48,.027,1.06,.88,.006,'#f7f3e6',{finish:'fabric'}),...[0,1,2,3].flatMap(r=>[cyl(-.44,R(.8-r*.21),.034,.055,.01,['#e2a99a','#a9c3d9','#c9b6d9','#b9cfa6'][r],{rotate:[PI/2,0,0],finish:'matte'}),...[0,1,2,3,4].flatMap(c=>[box(R(-.24+c*.17),R(.785-r*.21),.044,.135,.13,.03,['#8fc3d6','#e9b0b6','#f0d98f','#b9d6a3','#c9bfe0'][c],{finish:'fabric',cornerRadius:.01}),bar(-.24+c*.17,.86-r*.21,.044,.07,.05,.012,'#ffffff')])])];
export const OBJECTS=[
 // 치과
 thing('dental-unit','치과 유니트 체어','hospitalbed',BED,'MD','치과 진료실|임플란트실|교정 진료실','눕힌 진료 의자에 무영등 · 타구대 · 핸드피스 기구대가 달린 치과 진료대',dentalUnit()),
 thing('dental-tooth-poster','치아 구조 그림 액자','decor',DECO,'MD ED','치과 진료실|치과 상담실|학교 보건실','이의 속과 잇몸을 크게 그린 벽걸이 액자',toothPoster()),
 thing('dental-tooth-sign','치아 표지판','decor',DECO,'MD','치과 상담실|치과 접수','큰 어금니를 올린 둥근 벽 표지',toothSign()),
 thing('dental-pano-film','파노라마 사진 판독대','decor',FIX,'MD','구강 영상촬영실|치과 상담실|치과 진료실','위아래 치열이 비치는 벽걸이 필름 판독대',panoFilm()),
 thing('dental-tooth-model','치아 · 임플란트 상담 모형','decor',SMALL,'MD','치과 상담실|치과 진료실','벌린 턱과 임플란트를 심은 큰 이를 올린 상담용 모형',toothModel(),{placement:{mode:'surface',supports:['desk','table','roundtable','counter','cabinet','reception','coffeetable'],surfaceGap:.002}}),
 thing('dental-pano-xray','파노라마 치아 촬영기','decor',FIX,'MD','구강 영상촬영실|치과 엑스레이실','머리 양옆으로 관구와 수광부가 도는 선 자세 파노라마 촬영기',panoXray()),
 thing('dental-xray-chair','치근단 촬영 의자','chair',SEAT,'MD','구강 영상촬영실|치과 엑스레이실','머리 받침 의자 옆에 치아 엑스레이 관구 팔이 달린 촬영 자리',xrayChair()),
 thing('dental-tooth-giant','큰 어금니 장식','decor',DECO,'MD','치과 상담실|치과 대기실|치과 접수','바닥에 세워 두는 흰 어금니 모양 장식물',giantTooth()),
 thing('dental-cast-table','석고 작업대','decor',DESK,'MD','기공실|치과 기공소','갓 뜬 석고 치아 모형과 석고 그릇이 놓인 서서 쓰는 작업대',castTable()),
 thing('dental-scan-mat','촬영 자리 바닥 판','rug',MAT,'MD','구강 영상촬영실|검사실|촬영실','발 자리를 표시한 촬영 · 측정용 바닥 판',scanMat(1.3,1.36,[[0,.17]])),
 thing('dental-bench','치과 기공 작업대','desk',DESK,'MD','기공실|치과 기공소|보철 제작실','석고 모형 · 교합기 · 핸드피스 · 확대등을 갖춘 앉아서 쓰는 기공 책상',dentalBench()),
 thing('dental-mill','치과 보철 밀링기','decor',MED,'MD','기공실|치과 기공소|디지털 보철실','창 안에서 지르코니아 원판을 깎는 보철 가공기',dentalMill()),
 thing('dental-cast-shelf','석고 치아 모형 선반','shelf',MED,'MD','기공실|치과 기공소|치과 상담실','환자별 석고 치아 모형과 색 보관함이 놓인 선반',castShelf()),
 thing('clinic-counter','진료실 벽 작업대','counter',MED,'MD PB','진료실|처치실|검사실|신생아실','싱크와 손 소독 · 장갑 · 위생 소모품을 둔 진료실 작업대',clinicCounter()),
 // 건강검진 · 건강관리
 thing('checkup-mat','측정 자리 깔개','rug',MAT,'MD PB RS','신체계측실|건강관리실|체력측정실','신장체중계 · 체성분 분석기를 올려 두는 깔개',measureMat()),
 thing('checkup-foot-mark','발 자리 표시','rug',MAT,'MD PB ED','신체계측실|안과 검사실|보건실','시력 검사판을 보고 서는 자리를 알려 주는 바닥 표시',footMark()),
 thing('checkup-height-scale','신장체중계','decor',GYM,'MD PB ED RS','신체계측실|보건실|건강증진실|건강관리실','발판에 서면 머리 판이 내려와 키와 몸무게를 재는 기기',heightScale()),
 thing('checkup-bp-station','자동 혈압계 자리','chair',GYM,'MD PB RS','신체계측실|건강관리실|건강증진실|대기실','의자에 앉아 통에 팔을 넣고 재는 자동 혈압계와 탁자',bpStation()),
 thing('checkup-body-scan','체성분 분석기','decor',GYM,'MD PB RS SV','신체계측실|건강증진실|웰니스센터|피트니스','발판에 서서 양쪽 손잡이를 쥐고 재는 체성분 분석기',bodyScan()),
 thing('checkup-grip-stand','악력 측정대','decor',GYM,'MD PB RS','건강증진실|체력측정실|웰니스센터','악력계 둘과 결과 화면을 올린 받침대',gripStand()),
 thing('checkup-exam-doors','검사실 문과 표지','decor',FIX,'MD','검진 대기 라운지|검사실 복도','눈 · 심장 · 폐 표지가 붙은 검사실 문 세 짝',examDoors()),
 thing('checkup-health-plates','건강 표지 세 장','decor',DECO,'MD PB RS SV','건강증진실|웰니스센터|건강관리실','맥박이 지나는 심장 · 사과 · 아령을 그린 둥근 벽 표지',healthPlates()),
 thing('checkup-torso-model','장기 모형','decor',SMALL,'MD ED PB','결과 상담실|진료실|과학실','가슴과 배가 열려 장기가 보이는 상반신 모형',torsoModel(),{placement:{mode:'surface',supports:['desk','table','roundtable','counter','cabinet','reception','coffeetable'],surfaceGap:.002}}),
 // 산후조리원 · 모성보호
 thing('baby-nursing-chair','수유 의자','chair',SEAT,'MD OF PB RT','수유실|모성보호실|산모실','말굽 모양 수유 쿠션을 걸친 높은 등받이 의자',nursingChair()),
 thing('baby-changing-table','기저귀 교환대','decor',MED,'MD OF PB RT','수유실|모성보호실|육아방|신생아실','아기가 누운 폭신한 교환 판 아래로 기저귀와 수건을 넣는 교환대',changingTable()),
 thing('baby-changing-table-empty','빈 기저귀 교환대','decor',MED,'MD OF PB RT','모성보호실|수유실|신생아실','폭신한 교환 판 아래로 기저귀와 수건을 넣는 교환대',changingTable(false)),
 thing('baby-nursing-panel','수유 자리 가림판','partition',FIX,'MD OF PB RT','수유실|모성보호실','달과 별 창을 낸 둥근 천 가림판',nursingPanel()),
 thing('baby-nursery-window','신생아실 유리창','partition',FIX,'MD','신생아실|신생아 면회 복도','방 폭을 막은 낮은 벽 위의 넓은 유리창과 유리문, 걷어 둔 커튼',nurseryWindow()),
 thing('baby-bassinet-blue','하늘색 싸개의 신생아 침대','decor',MED,'MD','신생아실|산모실','하늘색 싸개에 싸인 아기가 누운 이동식 침대',bassinet(0,0,'#b9d3ea')),
 thing('baby-bassinet-yellow','노란 싸개의 신생아 침대','decor',MED,'MD','신생아실|산모실','노란 싸개에 싸인 아기가 누운 이동식 침대',bassinet(0,0,'#f0dc9f')),
 thing('baby-bassinet-empty','비어 있는 신생아 침대','decor',MED,'MD','산모실|신생아실','싸개를 접어 둔 빈 이동식 신생아 침대',emptyBassinet()),
 thing('baby-bath-table','신생아 목욕 시연대','decor',DESK,'MD PB','모자 교육실|신생아실|육아 교실','물을 담은 아기 욕조와 목욕 인형 · 수건 · 로션을 차린 탁자',bathTable()),
 thing('baby-care-poster','아기 돌보기 그림 액자','decor',DECO,'MD PB','모자 교육실|육아 교실|수유실','목욕 · 수유 · 기저귀 갈기를 그린 벽걸이 액자',carePoster()),
 thing('baby-doll-mat','아기 인형 실습 방석','decor',DECO,'MD PB','모자 교육실|육아 교실','속싸개 위에 아기 인형을 눕힌 실습용 방석',dollMat()),
 thing('baby-breast-pump','유축기와 젖병','decor',SMALL,'MD OF PB','수유실|모성보호실|산모실','젖병 두 개를 연결한 유축기',breastPump(),{placement:{mode:'surface',supports:['desk','table','roundtable','counter','cabinet','coffeetable'],surfaceGap:.002}}),
 thing('mother-bed','산모 침대','bed',BED,'MD','산모실|산후조리원 객실','등판을 세워 기대앉는 난간 달린 전동 침대',motherBed()),
 thing('mother-quilt','산모 이불','decor',BED,'MD RS','산모실|산후조리원 객실','누운 사람의 다리 위를 덮는 이불',quilt(1.14,1.08,.24,'#eccfc8','#fbf6ee')),
 thing('mother-footbath-chair','족욕 의자','sofa',BED,'MD HT SV','산모 관리실|스파|릴랙스룸','편백 족욕통에 발을 담그고 기대앉는 안락의자',footbathChair()),
 // 동물병원 · 펫
 thing('vet-table','동물 진료대','decor',DESK,'MD','동물 진료실|동물병원 처치실','스테인리스 상판에 개가 엎드려 있는 동물 진료대',vetTable()),
 thing('vet-film','개 엑스레이 판독대','decor',FIX,'MD','동물 진료실|동물병원','개의 등뼈와 갈비뼈가 비치는 벽걸이 필름 판독대',petFilm()),
 thing('vet-cage','동물 입원장','decor',MED,'MD','동물 입원실|동물병원','넥칼라를 한 개와 고양이가 쉬는 스테인리스 여섯 칸 입원장',animalCage()),
 thing('vet-cage-large','큰 개 입원장','decor',MED,'MD','동물 입원실|동물병원','넥칼라를 한 개가 쉬는 넓은 네 칸 입원장',largeCage()),
 thing('vet-dog-recovery','회복 방석의 개','decor',DECO,'MD','동물 입원실|동물병원 처치실','넥칼라를 하고 다리에 붕대를 감은 개가 엎드린 회복 방석과 물그릇',dogRecovery()),
 thing('vet-dog-cone','넥칼라를 한 개','decor',DECO,'MD','동물병원 대기실|동물 진료실','넥칼라를 하고 엎드린 흰 개',coneDog()),
 thing('vet-dog-scale','동물 체중계','decor',GYM,'MD','동물병원 대기실|동물 진료실','넓은 발판에 개가 올라선 바닥형 체중계',dogScale()),
 thing('pet-groom-table','애견 미용 테이블','decor',DESK,'MD SV RT','펫 미용실|동물병원','걸이 줄 아래 푸들이 선 높이 조절 미용 테이블',groomTable()),
 thing('pet-dog-bath','애견 목욕조','decor',FIX,'MD SV RT','펫 미용실|펫 스파','거품을 묻힌 개가 들어 있는 서서 씻기는 목욕조',dogBath()),
 thing('pet-suites','펫 호텔 객실','decor',FIX,'MD SV RT','펫 호텔|동물병원 호텔','지붕 모양 방 세 칸에 방석과 개 · 고양이가 있는 반려동물 객실',petSuites()),
 thing('pet-dog-tunnel','강아지 놀이 터널','decor',GYM,'MD SV RS','펫 호텔·놀이방|반려견 놀이터','색을 이어 붙인 둥근 통과 놀이 터널',dogTunnel()),
 thing('pet-fence','놀이방 낮은 울타리','partition',FIX,'MD SV RS','펫 호텔·놀이방|반려견 놀이터','뼈다귀 무늬가 있는 낮은 울타리 한 칸',petFence()),
 thing('pet-shelf','반려동물 용품 선반','shelf',MED,'MD SV RT','동물병원 대기실|펫 숍|펫 미용실','사료 포대 · 캔 · 장난감 · 밥그릇이 놓인 선반',petShelf()),
 thing('pet-carrier','고양이가 든 이동장','decor',DECO,'MD SV RS','동물병원 대기실|펫 호텔','앞창 안으로 고양이가 보이는 이동장',petCarrier()),
 thing('pet-paw-sign','동물병원 표지판','decor',DECO,'MD','동물병원 접수|동물병원 대기실','십자 안에 흰 발바닥을 넣은 벽 표지',pawSign()),
 // 약국
 thing('pharm-medicine-wall','약장','shelf',MED,'MD RT PB','약국|복약 상담|조제실','초록 십자 머리판 아래 약 상자가 빼곡한 약국 벽장',medicineWall()),
 thing('pharm-counter','복약 상담 카운터','reception',FIX,'MD RT','약국|복약 상담','초록 십자 앞판과 비타민 진열창이 있는 약국 카운터',medicineCounter()),
 thing('pharm-otc-gondola','일반약 매대','shelf',MED,'MD RT','약국 매장|드럭스토어','약 상자와 비타민 병이 층층이 놓인 양면 진열대',otcGondola()),
 thing('pharm-cross-sign','초록 십자 표지등','decor',DECO,'MD RT PB','약국|보건실','벽에 다는 초록 십자 불빛 표지',crossSign()),
 // 어르신 돌봄
 thing('senior-craft-table','어르신 공예 탁자','table',DESK,'MD PB RS','어르신 프로그램실|문화강좌실|취미 교실','색종이와 종이꽃 · 크레용을 차린 모서리가 둥근 큰 탁자',craftTable()),
 thing('senior-craft-wall','어르신 작품 게시판','decor',DECO,'MD PB RS','어르신 프로그램실|복도|문화강좌실','대나무 족자 · 산수화 · 부채 그림과 사진을 붙인 게시판',craftWall()),
 thing('senior-recliner','휴식 리클라이너','bed',BED,'MD RS OF','어르신 휴식실|릴랙스룸|요양실','등을 젖히고 발판을 펴 다리를 뻗고 쉬는 안락의자',careRecliner()),
 thing('senior-nap-bed','낮은 휴식 침상','bed',BED,'MD RS','어르신 휴식실|낮잠실|요양실','한쪽 난간과 체크 담요가 있는 낮은 나무 침상',napBed()),
 thing('senior-quilt','어르신 체크 이불','decor',BED,'MD RS','어르신 휴식실|요양실','누운 사람의 몸 위를 덮는 체크무늬 이불',quilt(.96,1.2,.35,'#d9896a','#f7ead6','#f3d3b0')),
 thing('senior-pill-pockets','어르신별 복약 달력','decor',DECO,'MD RS','건강관리실|간호실','사람마다 요일 주머니에 약을 넣어 두는 벽걸이',pillPockets()),
];
