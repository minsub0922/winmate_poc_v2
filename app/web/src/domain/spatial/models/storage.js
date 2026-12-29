// 수납장 · 선반 · 사물함 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

// ── 이 파일에서만 쓰는 도구 ──
const HALF=Math.PI/2,R=n=>Math.round(n*1e4)/1e4;
const DARK='#3d4447',GAP='#2b3134',CLEAR='#dfe9ea'; // 걸레받이 · 문 사이 틈 · 맑은 유리
const STEEL_BLUE='#4a6480',BEAM='#cf8642',DECK='#c8ab84',OLIVE='#7a8068',OLIVE2='#8d9279',BREAD='#c68a4a',CRUST='#a9712f'; // 랙 기둥 · 가로보 · 합판, 관물대, 빵 — 공간 색을 따르지 않는 것들
const KIDS=['#d98b73','#e9c46a','#7fb3a8','#6d9dc5','#f1e9d2','#c97b84'],BOOKS2=['#5e7e89','#a97a60','#84926b','#9a8297','#c2a15e','#d9d2c2','#6b4a3a','#31506b'];

// 작은 것 여럿을 한 부품으로 — 문 스무 짝, 책 서른 권도 몇 부품이면 된다
/** 각진 작은 상자(삼각형 12개) — 통풍구 · 이름표 · 띠처럼 모서리 굴림이 보이지 않는 작은 것에 쓴다 */
const bx=(x,y,z,w,h,d,material='body',o={})=>ext('z',[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],d,material,{at:R(z),...o});
/** 빗살 다각형 — 낱개 [u0, u1, 끝] 들이 base 밑의 얇은 띠로 이어진다. 띠는 선반 · 몸통 속에 숨겨, 여러 개가 한 부품으로 보인다 */
function comb(items,base,strip=.003){
  const list=[...items].sort((a,b)=>a[0]-b[0]),out=[[list[0][0],base-strip],[list.at(-1)[1],base-strip]];
  for(let i=list.length-1;i>=0;i--){const [a,b,end]=list[i];out.push([b,end],[a,end]);if(i)out.push([a,base],[list[i-1][1],base]);}
  return out.map(p=>p.map(R));
}
/** 앞면에 가로로 나란한 같은 것(문 · 투입구 · 통풍 슬릿 · 이름표) — xs 가운데들, w 폭, y 가운데 높이, h 높이, z0 몸통 속에 숨는 곳(문 사이 틈보다 뒤), z1 앞면 */
const across=(xs,w,y,h,z0,z1,material,o={})=>ext('y',comb(xs.map(x=>[x-w/2,x+w/2,z1]),z0),h,material,{at:R(y),...o});
/** 위아래로 늘어선 같은 것(랙 장비 · 통풍 슬릿 · 경첩) — items [y0, y1, 앞면 z], x 가운데, w 폭, z0 는 몸통 속에 숨는 뒤쪽 */
const stacked=(items,x,w,z0,material,o={})=>ext('x',comb(items,z0).map(([u,v])=>[v,u]),w,material,{at:R(x),...o});
/** 선반 위에 나란히 선 같은 색의 것들 — items [x0, x1, 높이], y 는 선반 윗면(잇는 띠는 그 2mm 아래 선반 속), z 는 가운데, d 는 깊이 */
const standing=(items,y,z,d,material,o={})=>ext('z',comb(items.map(([a,b,h])=>[a,b,y+h]),y-.002),d,material,{at:R(z),...o});
/** 같은 상품 n 개를 한 줄로 — x0~x1 을 고르게 나눈다. band 를 주면 앞에 띠 상표를 두른다 */
function facing(x0,x1,y,z,n,h,d,material,{gap=.012,band,finish='satin',tone}={}){
  const w=(x1-x0-gap*(n-1))/n,items=Array.from({length:n},(_,i)=>[x0+i*(w+gap),x0+i*(w+gap)+w,h]),more=tone?{tone}:{};
  return [standing(items,y,z,d,material,{finish,...more}),...(band?[ext('z',comb(items.map(([a,b])=>[a+.004,b-.004,y+h*.72]),y+h*.34,.0005),.004,band,{at:R(z+d/2),finish:'matte'})]:[])];
}
/** 꽂힌 책 한 줄 — books() 가 꽂은 책들을 색마다 한 부품으로 묶는다(높이는 책마다, 깊이는 색마다 다르다) */
function bookRow(x0,x1,y,z,o={}){
  const groups=new Map();for(const b of books(x0,x1,y,z,o)){if(!groups.has(b.material))groups.set(b.material,[]);groups.get(b.material).push(b);}
  return [...groups].map(([color,list])=>standing(list.map(b=>[b.position[0]-b.size[0]/2,b.position[0]+b.size[0]/2,b.size[1]]),y,list[0].position[2],list[0].size[2],color,{finish:'matte',objectType:'book'}));
}

// 몸통 · 문
/** 열린 수납장 몸통 — 옆판 · 윗판 · 뒤판 · 밑판 · 걸레받이와 선반. levels 는 선반 윗면 높이들(밑판 윗면은 plinth + t) */
function openCase(w,h,d,{t=.02,top=t,plinth=.07,levels=[],material='wood',tone,back=material,backTone=tone,inset=.012,kick=DARK}={}){
  const m=tone?{tone}:{},iw=R(w-2*t),side=R(h-top),out=[...[-1,1].map(s=>box(R(s*(w-t)/2),R(side/2),0,t,side,d,material,m)),box(0,R(h-top/2),0,w,top,d,material,m),
    box(0,R(side/2),R(-d/2+.004),iw,side,.008,back,backTone?{tone:backTone}:{}),box(0,R(plinth+t/2),.004,iw,t,R(d-.008),material,m),box(0,R(plinth/2),R(d/2-.035),iw,plinth,.016,kick)];
  for(const y of levels)out.push(box(0,R(y-t/2),R(.004-inset/2),iw,t,R(d-.008-inset),material,m));
  return out;
}
/** 문 · 서랍 앞판 격자(가벼운 판) — fronts() 와 같은 틈 · 두께로, 몸통 앞면(z - t/2)에 바로 붙는다. 칸마다 each(cx, cy, cw, ch, c, r) 가 돌려준 손잡이 · 이름표를 붙인다 */
function panels(x,y,z,w,h,{cols=1,rows=1,gap=.004,t=.018,material='body',tone,finish,back=GAP}={},each){
  const out=[bx(x,y,z-t/2+.001,w-.004,h-.004,.004,back,{finish:'matte'})],cw=(w-gap*(cols+1))/cols,ch=(h-gap*(rows+1))/rows,more={...(tone?{tone}:{}),...(finish?{finish}:{})};
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const cx=R(x-w/2+gap+cw/2+c*(cw+gap)),cy=R(y-h/2+gap+ch/2+r*(ch+gap));out.push(box(cx,cy,z,R(cw),R(ch),t,material,more));if(each)out.push(...each(cx,cy,cw,ch,c,r));}
  return out;
}
/** 유리문 — 구멍 뚫린 문틀 한 장과 유리. (x, y) 는 가운데, z 는 문틀 가운데 */
const glassDoor=(x,y,z,w,h,{frame=.04,t=.02,material='wood',glass='glass',tone,finish}={})=>[
  ext('z',[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],t,material,{at:z,holes:[[[-w/2+frame,-h/2+frame],[w/2-frame,-h/2+frame],[w/2-frame,h/2-frame],[-w/2+frame,h/2-frame]].map(p=>p.map(R))],...(tone?{tone}:{}),...(finish?{finish}:{})}),
  box(x,y,z,R(w-frame*2+.006),R(h-frame*2+.006),.005,glass,glass==='glass'?{}:{finish:'glass'})];

// 올려 두는 것 · 걸어 두는 것
/** 테이프를 두른 골판지 상자 — y 는 바닥 */
const carton=(x,y,z,w,h,d,tone=0)=>[box(x,R(y+h/2),z,w,h,d,'cardboard',{objectType:'carton',...(tone?{tone}:{})}),
  ext('x',[[z-d/2-.001,y+h-.09],[z-d/2-.001,y+h+.001],[z+d/2+.001,y+h+.001],[z+d/2+.001,y+h-.09],[z+d/2,y+h-.09],[z+d/2,y+h],[z-d/2,y+h],[z-d/2,y+h-.09]],.05,'#dccfae',{at:x,finish:'matte',objectType:'carton'})];
/** 나무 팰릿 — 앞에서 보면 지게차 구멍 둘이 뚫린 판. y 는 바닥 */
const pallet=(x,y,z,w=1,d=1)=>ext('z',[[x-w/2,y],[x+w/2,y],[x+w/2,y+.14],[x-w/2,y+.14]],d,'#c2a47a',{at:z,finish:'wood',holes:[-1,1].map(s=>[[s*w*.25-w*.18,-.045],[s*w*.25+w*.18,-.045],[s*w*.25+w*.18,.04],[s*w*.25-w*.18,.04]].map(p=>p.map(R)))});
/** 천 수납함 — 앞에 이름표 틀 */
const bin=(x,y,z,w,h,d,material='fabric',o={})=>[soft(x,R(y+h/2),z,w,h,d,material,{radius:.022,...o}),bx(x,y+h*.62,z+d/2+.001,.08,.034,.003,'metal')];
/** 책 버팀 — ㄴ 자 철판. x 는 세운 면, dir 은 발이 뻗는 쪽 */
const bookend=(x,y,z,dir=1,material='metal')=>ext('z',[[x,y],[x+dir*.1,y],[x+dir*.1,y+.003],[x+dir*.004,y+.003],[x+dir*.004,y+.16],[x,y+.16]],.12,material,{at:z});
/** 잡지 진열 단 — 턱이 있는 받침과 뒤로 기운 등판, 표지가 보이게 세운 잡지들. (y, z) 는 받침 앞 아래 모서리, covers 는 [표지색, 사진색] */
function magazineTier(y,z,w,covers,lean=.245){
  const s=Math.sin(lean),c=Math.cos(lean),zb=z-.03,y0=y+.018,L=.352,pitch=w/covers.length,at=(along,out)=>[R(y0+along*c+out*s),R(zb-along*s+out*c)];
  const [by,bz]=at(L/2,-.005),out=[box(0,R(y+.009),R(z-.045),w,.018,.09,'wood'),box(0,R(y+.036),R(z-.006),w,.036,.012,'wood'),box(0,by,bz,w,L,.01,'wood',{tone:.12,rotate:[-lean,0,0]})];
  covers.forEach(([cover,photo],i)=>{const x=R(-w/2+pitch*(i+.5)),[my,mz]=at(.1425,.0045),[py,pz]=at(.17,.0095);
    out.push(box(x,my,mz,.21,.285,.007,cover,{rotate:[-lean,0,0],finish:'satin'}),bx(x,py,pz,.15,.12,.002,photo,{rotate:[-lean,0,0],finish:'satin'}));});
  return out;
}
/** 신발 한 짝 — 옆모습을 밀어 낸다(코가 +Z, y 는 바닥). boot 이면 목이 긴 군화 */
const SNEAKER=[[-.5,0],[.5,0],[.5,.22],[.42,.4],[.1,.56],[-.08,.95],[-.2,1],[-.46,1],[-.5,.6]],BOOT=[[-.5,0],[.5,0],[.5,.13],[.42,.23],[.14,.32],[.02,.5],[.02,1],[-.46,1],[-.5,.5]];
const shoe=(x,y,z,material,{len=.25,w=.085,h=.1,boot=false}={})=>ext('x',(boot?BOOT:SNEAKER).map(([u,v])=>[z+u*len,y+v*h]),w,material,{at:x,bevel:.012,finish:'matte'});
const pair=(x,y,z,material,o)=>[shoe(R(x-.048),y,z,material,o),shoe(R(x+.048),y,z,material,o)];
/** 어린이 가방 — 몸통 · 앞주머니 · 손잡이 고리. y 는 바닥 */
const backpack=(x,y,z,color)=>[soft(x,R(y+.14),z,.19,.28,.13,color,{radius:.05,finish:'fabric'}),soft(x,R(y+.09),R(z+.07),.14,.13,.04,color,{radius:.018,tone:-.18,finish:'fabric'}),tube([[x-.03,y+.265,z-.02],[x-.03,y+.31,z-.02],[x+.03,y+.31,z-.02],[x+.03,y+.265,z-.02]].map(p=>p.map(R)),.006,color,{bend:.02,tone:-.18})];
/** 빵 · 과자에 붙이는 표시 */
const food=part=>({...part,objectType:'food'});
/** 옷걸이에 걸린 윗옷 한 벌 — 봉(x 방향)에 직각으로 걸려 어깨선이 앞뒤(z)로 놓인다. (x, z) 는 옷걸이 자리, top 은 깃 높이, len 은 길이, yaw 는 비틀린 각 */
function garment(x,top,z,len,color,{w=.46,t=.07,yaw=0,sleeve=.56,finish='fabric'}={}){
  const h=w/2,half=[[.04,0],[h-.02,-.055],[h,-.12],[h+.015,-sleeve],[h-.045,-sleeve-.005],[h-.05,-len]],profile=[...half,...half.map(([u,v])=>[-u,v]).reverse()].map(([u,v])=>[z+u,top+v]);
  return ext('x',profile,t,color,{at:x,bevel:R(Math.min(.026,t/2-.004)),finish,objectType:'clothing',...(yaw?{rotate:[0,yaw,0]}:{})});
}
/** 옷걸이 고리 — 봉(높이 rail, 앞뒤 자리 z)에 걸려 깃(top)까지 내려온다 */
const hook=(x,rail,z,top)=>tube([[x,top-.012,z],[x,rail-.024,z],[x,rail-.012,z+.02],[x,rail+.012,z+.02],[x,rail+.021,z],[x,rail+.012,z-.019]].map(p=>p.map(R)),.0035,'silver',{finish:'steel',bend:.012,objectType:'clothing'});
/** 빈 나무 옷걸이 */
const hanger=(x,rail,z,yaw=0)=>[hook(x,rail,z,rail-.04),tube([[x,rail-.085,z-.2],[x,rail-.045,z],[x,rail-.085,z+.2]].map(p=>p.map(R)),.006,'wood',{closed:true,bend:.03,objectType:'clothing',...(yaw?{rotate:[0,yaw,0]}:{})})];

export const MODELS={
 // 책장 · 진열장 1.25 × 1.8 × 0.38 — 수납함 · 책 · 화분을 올린 열린 책장
 'shelf':[...openCase(1.25,1.8,.38,{levels:[.43,.77,1.11,1.45]}),
  ...bin(-.4,.09,.02,.36,.25,.3,'cushion'),...bin(0,.09,.02,.36,.25,.3,'fabric'),...bin(.4,.09,.02,.36,.25,.3,'cushion'),
  ...bookRow(-.6,-.04,.43,.035,{depth:.24,height:.27,seed:3}),box(.002,.551,.035,.024,.25,.2,'#3f5f7a',{rotate:[0,0,.28],finish:'matte'}),
  lathe(.4,.43,.03,[[0,0],[.045,0],[.062,.1],[.066,.105],[.056,.105],[.05,.09],[0,.09]],'pot'),...[[20,.13,-52],[95,.12,-38],[160,.14,-58],[230,.12,-34],[300,.13,-46]].map(([dir,len,tilt],i)=>leaf(.4,.525,.03,len,.055,dir,tilt,'leaf',i%2?{tone:-.15}:{})),
  box(-.38,.84,.03,.32,.14,.27,'#d9d3c5',{finish:'matte'}),box(-.38,.918,.03,.33,.028,.28,'#c2bbab',{finish:'matte'}),...bookRow(.12,.6,.77,.035,{depth:.24,height:.25,seed:7}),
  ...bookRow(-.6,-.22,1.11,.035,{depth:.24,height:.26,seed:12}),standing([[.16,.245,.3],[.255,.34,.3],[.35,.435,.3]],1.11,.03,.25,'body',{tone:-.06,finish:'matte'}),
  ...bin(.36,1.45,.02,.36,.22,.3,'fabric')],
 // 수납장 1.2 × 1.8 × 0.55 — 두 짝 문의 키 큰 수납장
 'cabinet':[box(0,.04,-.0375,1.14,.08,.455,DARK),box(0,.929,-.0225,1.2,1.698,.505,'wood'),slab(0,1.789,-.011,1.2,.022,.528,'wood',{r:.006}),
  ...fronts(0,.929,.239,1.196,1.69,{cols:2,handles:'none'}),...[-1,1].map(s=>handle(s*.045,1.02,.248,.36,{vertical:true}))],
 // 물류 랙 2.2 × 2.4 × 1 — 기둥 넷 · 가로보 세 단 · 합판 선반에 상자를 올린 랙
 'rack':[...[-1,1].flatMap(sx=>[...[-1,1].flatMap(sz=>[box(sx*1.065,1.2,sz*.465,.07,2.4,.07,STEEL_BLUE,{finish:'paint'}),bx(sx*1.037,.004,sz*.445,.12,.008,.104,STEEL_BLUE,{finish:'paint'})]),
   tube([[sx*1.065,.14,-.43],[sx*1.065,.14,.43],[sx*1.065,1.2,-.43],[sx*1.065,1.2,.43],[sx*1.065,2.26,-.43],[sx*1.065,2.26,.43]],.014,STEEL_BLUE,{finish:'paint',bend:.02})]),
  ...[.24,1,1.76].flatMap(y=>[...[-1,1].map(sz=>box(0,R(y-.05),sz*.465,2.06,.1,.05,BEAM,{finish:'paint'})),box(0,R(y+.011),0,2.06,.022,.92,DECK,{finish:'wood'})]),
  ...carton(-.68,.262,0,.6,.42,.62),...carton(-.02,.262,-.02,.5,.36,.5,.1),...carton(-.02,.622,-.02,.36,.22,.36,-.08),...carton(.64,.262,.02,.56,.3,.7,-.05),
  ...carton(-.72,1.022,0,.46,.4,.5,.08),...carton(-.22,1.022,0,.46,.4,.5),box(.5,1.172,0,.58,.3,.4,'#5f7f97',{finish:'satin'}),box(.5,1.33,0,.6,.03,.42,'#526f85',{finish:'satin'}),
  ...carton(-.45,1.782,0,.7,.42,.6,-.04),...carton(.5,1.782,.05,.42,.3,.42,.1)],
 // 개인 락커 1.2 × 1.8 × 0.5 — 3열 2단 철제 락커(통풍 슬릿 · 손잡이 · 번호표)
 'locker':[box(0,.04,-.03,1.14,.08,.4,DARK),box(0,.94,-.012,1.2,1.72,.476,'metal'),bx(0,.94,.227,1.188,1.708,.004,GAP),
  ...[.5125,1.3675].flatMap(y=>[...[-.3967,0,.3967].map(x=>box(x,y,.234,.3907,.849,.016,'body',{finish:'paint'})),
   across([-.3967,0,.3967],.06,y+.38,.022,.22,.2445,'#e8e4d8'),...[0,1,2].map(k=>across([-.3967,0,.3967],.2,y+.325-k*.022,.008,.22,.2445,GAP)),
   across([-.2467,.15,.5467],.036,y,.11,.22,.245,'metal'),...[-.2467,.15,.5467].map(x=>cyl(x,y,.2455,.012,.009,'silver',{rotate:[HALF,0,0],finish:'chrome'}))])],
 // 도서관 개방형 서가 1.2 × 1.8 × 0.35 — 선반마다 이름표 틀, 책 버팀만 놓인 빈 서가
 'shelf-library':[...openCase(1.2,1.8,.35,{t:.025,top:.03,plinth:.1,levels:[.459,.793,1.127,1.461]}),
  ...[.125,.459,.793,1.127,1.461].map((y,i)=>bx(-.43,y-.0125,i?.1645:.1765,.17,.016,.003,'#ece8dc',{finish:'matte'})),
  bookend(-.2,.459,.03,-1),bookend(.26,.793,.03,1),bookend(-.02,1.127,.03,-1),bookend(.3,1.461,.03,1),
  // 책 버팀마다 책 몇 권이 기대어 있다 — 빈 버팀만 서 있으면 무엇인지 읽히지 않는다
  ...books(-.196,-.06,.459,.03,{depth:.2,height:.24,seed:5}),...books(.1,.256,.793,.03,{depth:.2,height:.24,seed:9}),...books(-.016,.14,1.127,.03,{depth:.2,height:.24,seed:13}),...books(.12,.296,1.461,.03,{depth:.2,height:.24,seed:21})],
 // 유아용 낮은 책장 1.05 × 0.85 × 0.32 — 아홉 칸에 그림책 · 수납함 · 블록을 넣은, 앞 모서리를 굴린 낮은 책장
 'shelf-kids':[...[-1,1].map(s=>box(s*.506,.416,-.005,.018,.832,.31,'wood',{tone:.1})),ext('y',[[.525,-.16],...arc(.495,.13,.03,0,90,4),...arc(-.495,.13,.03,90,180,4),[-.525,-.16]],.018,'wood',{at:.841,bevel:.004,tone:.1}),
  box(0,.416,-.156,.994,.832,.008,'wood',{tone:.22}),box(0,.059,-.001,.994,.018,.302,'wood',{tone:.1}),box(0,.025,.12,.994,.05,.016,DARK),
  ...[.3197,.5803].map(y=>box(0,y,-.003,.994,.018,.298,'wood',{tone:.1})),...[-.169,.169].map(x=>box(x,.45,-.004,.018,.764,.296,'wood',{tone:.1})),
  soft(-.3375,.168,.005,.28,.2,.26,'#d98b73',{radius:.03,finish:'fabric'}),soft(.3375,.168,.005,.28,.2,.26,'#7fb3a8',{radius:.03,finish:'fabric'}),
  box(-.07,.113,.03,.09,.09,.09,'#e9c46a'),box(.035,.113,.05,.09,.09,.09,'#6d9dc5'),box(-.02,.203,.04,.09,.09,.09,'#d98b73'),
  ...bookRow(-.49,-.2,.3287,.015,{depth:.22,height:.2,seed:5,colors:KIDS}),soft(0,.4287,.005,.28,.2,.26,'#e3b866',{radius:.03,finish:'fabric'}),...bookRow(.185,.4,.3287,.015,{depth:.22,height:.19,seed:9,colors:KIDS}),
  box(.44,.42,.015,.022,.19,.2,'#6d9dc5',{rotate:[0,0,.22],finish:'matte'}),
  ball(-.38,.664,.02,.075,.075,.075,'#d98b73'),box(-.25,.6243,.04,.07,.07,.07,'#7fb3a8'),...bookRow(-.15,.15,.5893,.015,{depth:.22,height:.2,seed:14,colors:KIDS}),soft(.3375,.6893,.005,.28,.2,.26,'#a3c08a',{radius:.03,finish:'fabric'})],
 // 잡지 진열 선반 0.85 × 1.25 × 0.32 — 표지가 보이게 세 단으로 세워 두는 잡지 진열대
 'shelf-magazine':[...[-1,1].map(s=>ext('x',[[-.16,0],[.16,0],[.16,.1],[.02,1.25],[-.16,1.25]],.018,'wood',{at:s*.416})),box(0,.625,-.156,.814,1.25,.008,'wood',{tone:.15}),box(0,1.241,-.068,.814,.018,.168,'wood'),box(0,.05,0,.814,.1,.3,'wood',{tone:-.12}),
  ...magazineTier(.1,.152,.814,[['#a8756a','#f0e6d2'],['#4f6472','#9db3bd'],['#c9b98f','#5a5750']]),...magazineTier(.475,.1063,.814,[['#7d8f7a','#e9e1c9'],['#e4ddd0','#a8756a'],['#8a8f98','#f3f0e8']]),
  ...magazineTier(.85,.0607,.814,[['#5f7890','#c9b98f'],['#a8756a','#f0e6d2'],['#c9c2b2','#7d8f7a']])],
 // 매장 상품 진열 선반 1.1 × 1.65 × 0.42 — 단마다 가격표 띠, 상자 · 병 상품을 줄지어 놓은 선반
 'shelf-retail':[...openCase(1.1,1.65,.42,{plinth:.08,levels:[.42,.72,1.02,1.32],backTone:.25}),...[.42,.72,1.02,1.32].map(y=>bx(0,y-.01,.1995,1.04,.016,.003,'#f1ece0',{finish:'matte'})),
  ...facing(-.5,0,.1,.05,3,.26,.24,'#b8956a',{band:'#f1ece0'}),...facing(.07,.5,.1,.07,2,.28,.2,'#5f7d8c',{band:'#e4ddd0'}),
  ...facing(-.5,-.02,.42,.09,4,.2,.16,'#e4ddd0',{band:'#b5533c'}),...[.13,.28,.43].flatMap(x=>[cyl(x,.495,.1,.055,.15,'#c98b5e',{finish:'gloss'}),cyl(x,.58,.1,.057,.02,DARK)]),
  ...facing(-.5,-.12,.72,.1,3,.24,.14,'#7c9a7e',{band:'#f1ece0'}),...facing(-.04,.5,.72,.11,5,.17,.12,'#d9b65c',{band:'#3b3a36'}),
  ...facing(-.5,-.08,1.02,.13,5,.22,.08,'#2f4858',{band:'#d9b65c'}),...facing(0,.5,1.02,.08,3,.2,.18,'#c9c2b2',{band:'#5d7a5a'}),
  ...facing(-.5,-.14,1.32,.07,2,.22,.2,'#a2584a',{band:'#f1ece0'}),...facing(-.06,.5,1.32,.1,4,.16,.14,'#f1ece0',{band:'#3f5f7a'})],
 // 비냉장 유리 진열장 1.2 × 1.1 × 0.5 — 유리문 두 짝 안에 도자기 · 트로피 · 상자를 둔 진열장
 'cabinet-showcase':[box(0,.035,-.02,1.14,.07,.42,DARK),box(0,.081,-.021,1.2,.022,.458,'wood'),...[-1,1].map(s=>box(s*.589,.585,-.021,.022,.986,.458,'wood')),box(0,.585,-.244,1.156,.986,.012,'wood',{tone:.3}),
  surface(slab(0,1.089,0,1.2,.022,.5,'wood',{r:.008})),box(0,.585,.197,.022,.986,.022,'wood'),box(0,.58,-.02,1.15,.008,.42,CLEAR,{finish:'glass'}),
  ...[-1,1].flatMap(s=>[...glassDoor(s*.3,.585,.22,.592,.98,{glass:CLEAR}),ball(s*.026,.6,.239,.011,.011,.011,'silver',{finish:'steel'})]),
  lathe(-.36,.092,-.03,[[0,0],[.055,0],[.095,.07],[.105,.15],[.085,.24],[.045,.3],[.05,.34],[.04,.34],[.035,.3],[0,.3]],'pot'),
  lathe(.17,.092,-.03,[[0,0],[.045,0],[.05,.01],[.14,.085],[.14,.095],[.125,.09],[.04,.025],[0,.025]],'#8fa3a8',{finish:'ceramic'}),
  box(.43,.152,-.02,.24,.12,.2,'cushion'),box(.43,.247,-.02,.19,.07,.16,'#2f4353',{finish:'matte'}),
  lathe(-.37,.584,-.03,[[0,0],[.05,0],[.05,.015],[.012,.03],[.012,.09],[.03,.1],[.07,.2],[.075,.26],[.065,.26],[.06,.21],[.02,.11],[0,.11]],'#b99a5b',{finish:'steel'}),
  lathe(-.15,.584,-.05,[[0,0],[.04,0],[.06,.05],[.05,.12],[.025,.16],[.03,.19],[.02,.19],[.018,.16],[0,.16]],'#8fa3a8',{finish:'ceramic'}),
  box(.17,.6015,-.02,.2,.035,.15,'#3f5f7a',{finish:'matte'}),box(.175,.634,-.02,.18,.03,.14,'#b9a06a',{finish:'matte'}),ball(.18,.686,-.02,.038,.038,.038,'#c9c2b2',{finish:'ceramic'}),
  box(.42,.69,-.209,.2,.22,.015,GAP,{rotate:[-.2,0,0]}),bx(.42,.692,-.1997,.15,.17,.004,'#e4ddd0',{rotate:[-.2,0,0],finish:'matte'})],
 // 비냉장 베이커리 진열장 1.4 × 1.2 × 0.55 — 나무 하부장 위 유리 진열부에 빵을 세 단으로 놓은 진열장
 'cabinet-bakery':[box(0,.04,-.015,1.34,.08,.47,DARK),box(0,.27,-.0025,1.4,.38,.545,'wood'),...[-1,1].map(s=>bx(s*.35,.27,.2715,.62,.3,.003,'wood',{tone:.14})),
  slab(0,.4725,0,1.4,.025,.55,'wood',{r:.006,tone:-.12}),box(0,.8275,-.265,1.4,.685,.02,'wood'),bx(0,.8275,-.253,1.36,.675,.004,'linen'),
  ...[-1,1].flatMap(s=>[box(s*.69,.8275,.265,.02,.685,.02,'metal'),box(s*.693,.8275,0,.006,.685,.51,CLEAR,{finish:'glass'})]),box(0,.8275,.268,1.36,.685,.006,CLEAR,{finish:'glass'}),
  surface(slab(0,1.185,0,1.4,.03,.55,'wood',{r:.008})),box(0,.714,-.06,1.38,.012,.38,CLEAR,{finish:'glass'}),box(0,.944,-.1,1.38,.012,.3,CLEAR,{finish:'glass'}),
  ...[-.36,.36].map(x=>box(x,.489,.03,.6,.008,.38,'body')),...[-.54,-.36,-.18].map(x=>food(soft(x,.543,.03,.15,.1,.3,BREAD,{radius:.04,crown:.016,finish:'matte'}))),
  ...[.2,.44].map((x,i)=>food(ball(x,.548,R(.07-i*.08),.105,.058,.105,CRUST,{finish:'matte'}))),food(soft(.53,.528,.15,.2,.07,.1,'#d6a86a',{radius:.035,finish:'matte'})),
  ...[-.36,.36].map(x=>box(x,.724,-.06,.6,.008,.3,'body')),...[-.14,-.06,.02].map(z=>food(cyl(-.36,.76,z,.032,.5,'#d6a86a',{rotate:[0,0,HALF],finish:'matte'}))),
  ...[.15,.29,.43,.57].map(x=>food(ball(x,.766,-.04,.058,.04,.058,'#bf8440',{finish:'matte'}))),
  ...[-.36,.36].map(x=>box(x,.954,-.1,.6,.008,.24,'body')),...[[-.5,'#8c3b3b'],[-.25,'#d9b65c']].flatMap(([x,top])=>[food(cyl(x,.978,-.1,.085,.04,'#dcc28e',{finish:'matte'})),food(cyl(x,1.002,-.1,.07,.01,top,{finish:'satin'}))]),
  ...[.18,.36,.54].map(x=>food(ball(x,.99,-.1,.072,.034,.046,'#c98f4e',{finish:'matte'})))],
 // 사무실 낮은 수납장 1.2 × 0.75 × 0.45 — 흰 문 세 짝, 상판을 보조 면으로 쓰는 낮은 수납장
 'cabinet-office-low':[box(0,.03,-.03,1.14,.06,.36,DARK),box(0,.395,-.0225,1.2,.67,.405,'wood'),surface(slab(0,.739,-.0125,1.2,.022,.425,'wood',{r:.006})),
  ...fronts(0,.395,.189,1.19,.655,{cols:3,material:'body'})],
 // 문서 보관 캐비닛 0.9 × 1.8 × 0.45 — 문마다 이름표 틀과 손잡이가 달린 2열 3단 문서장
 'cabinet-files':[box(0,.035,-.035,.84,.07,.37,DARK),box(0,.924,-.0225,.9,1.708,.405,'wood'),slab(0,1.789,-.0125,.9,.022,.425,'wood',{r:.006}),
  ...panels(0,.924,.189,.896,1.7,{cols:2,rows:3},(cx,cy,cw,ch,c)=>[handle(R(cx+(c?-1:1)*(cw/2-.035)),cy,.198,.14,{vertical:true}),bx(cx,R(cy+ch/2-.075),.1995,.11,.042,.003,'metal'),bx(cx,R(cy+ch/2-.075),.2,.094,.028,.004,'paper')])],
 // 의료 소모품 수납장 0.9 × 1.8 × 0.45 — 위는 유리문 안에 소모품, 아래는 서랍과 문이 달린 흰 수납장
 'cabinet-medical':[...[-1,1].flatMap(sx=>[-.2,.14].map(z=>cyl(sx*.41,.05,z,.018,.1,'silver',{finish:'steel'}))),box(0,.475,-.0225,.9,.75,.405,'#dfe5e6'),
  ...panels(0,.385,.189,.896,.566,{cols:2,tone:-.03},(cx,cy,cw,ch,c)=>[handle(R(cx+(c?-1:1)*(cw/2-.035)),R(cy+.12),.198,.12,{vertical:true})]),
  ...panels(0,.758,.189,.896,.176,{cols:2,tone:-.03},(cx,cy)=>[handle(cx,cy,.198,.12)]),
  ...[-1,1].map(s=>box(s*.44,1.314,-.023,.02,.928,.404,'#dfe5e6')),box(0,1.314,-.219,.86,.928,.012,'body'),slab(0,1.789,-.0125,.9,.022,.425,'#d5dcde',{r:.006}),
  ...[1.164,1.474].map(y=>box(0,y,-.03,.86,.012,.37,'body')),box(0,1.314,.1675,.02,.928,.023,'body'),
  ...[-1,1].flatMap(s=>[...glassDoor(s*.2245,1.314,.189,.445,.924,{material:'#cfd8db',glass:CLEAR,frame:.035}),handle(s*.03,1.25,.199,.12,{vertical:true,out:.021})]),
  ...facing(-.4,-.05,.85,.03,3,.12,.2,'#f4f3ee',{band:'#6d9dc5'}),...[.1,.22,.34].flatMap(x=>[cyl(x,.92,.03,.035,.14,'#8a5a3a',{finish:'gloss'}),cyl(x,1.005,.03,.02,.03,'#f1ece0')]),
  ...facing(-.4,0,1.17,.03,3,.16,.22,'#9fc2bd',{band:'#f1ece0'}),box(.24,1.21,.02,.26,.08,.2,'#f4f3ee',{finish:'matte'}),box(.24,1.285,.02,.24,.07,.18,'#e4ddd0',{finish:'matte'}),
  ...facing(-.4,-.1,1.48,.03,4,.1,.14,'#f4f3ee',{band:'#7c9a7e'}),...[.12,.26].flatMap(x=>[cyl(x,1.56,.03,.04,.16,'#f4f3ee',{finish:'gloss'}),cyl(x,1.655,.03,.022,.03,'#5f7d8c')])],
 // 병실 침상 옆 수납장 0.48 × 0.75 × 0.45 — 바퀴 달린 3단 서랍장, 옆에 수건 걸이
 'cabinet-bedside':[...[-.165,.165].flatMap(x=>[-.16,.13].flatMap(z=>castor(x,z,{r:.024}))),box(0,.396,-.0225,.43,.664,.405,'wood'),surface(slab(0,.739,0,.48,.022,.45,'wood',{r:.012})),
  ...panels(0,.396,.189,.426,.656,{rows:3},(cx,cy,cw,ch)=>[handle(cx,R(cy+ch*.2),.198,.12)]),
  tube([[.215,.6,-.12],[.234,.6,-.12],[.234,.6,.12],[.215,.6,.12]],.006,'silver',{finish:'chrome',bend:.01})],
 // 호텔 객실 수납 콘솔 1.5 × 0.8 × 0.45 — 가는 다리 위의 원목 콘솔(문 · 서랍 세 단 · 문, 황동 손잡이)
 'cabinet-hotel':[...[-1,1].flatMap(sx=>[[-.165,-1],[.13,1]].map(([z,sz])=>leg(sx*.67,z,.138,'wood',{r:.022,foot:.6,tone:-.35,lean:[sx*.012,sz*.012],y0:.002}))),box(0,.4575,-.0225,1.5,.635,.405,'wood'),
  surface(slab(0,.7875,0,1.5,.025,.45,'wood',{r:.01})),
  ...[-.5,.5].flatMap(x=>panels(x,.4575,.189,.498,.627,{material:'wood',tone:.1},(cx,cy,cw)=>[cyl(R(cx-Math.sign(x)*(cw/2-.04)),R(cy+.08),.207,.012,.018,'#c9a465',{rotate:[HALF,0,0],finish:'steel'})])),
  ...panels(0,.4575,.189,.498,.627,{rows:3,material:'wood',tone:.1},(cx,cy)=>[cyl(cx,cy,.207,.012,.018,'#c9a465',{rotate:[HALF,0,0],finish:'steel'})])],
 // 현관 신발장 1.2 × 1.8 × 0.35 — 작은 문이 3열 5단, 맨 아래 열린 칸에 신발을 둔 얕은 신발장
 'cabinet-shoes':[box(0,.03,-.02,1.16,.06,.29,DARK),box(0,.07,-.017,1.2,.02,.316,'wood'),...[-1,1].map(s=>box(s*.59,.205,-.017,.02,.25,.316,'wood')),box(0,.205,-.169,1.16,.25,.012,'wood',{tone:.15}),
  ...[-.2,.2].map(x=>box(x,.205,-.02,.018,.25,.3,'wood')),box(0,1.054,-.017,1.2,1.448,.316,'wood'),slab(0,1.789,-.0045,1.2,.022,.341,'wood',{r:.006}),bx(0,1.054,.143,1.192,1.44,.004,GAP),
  ...[0,1,2,3,4].flatMap(r=>{const y=R(.478+r*.288),xs=[-.3973,0,.3973];return [across(xs,.3933,y,.284,.139,.163,'body'),across(xs,.05,R(y+.1),.02,.139,.1645,'#d8c9a0'),...xs.map(x=>cyl(R(x+.145),y,.169,.012,.012,'silver',{rotate:[HALF,0,0],finish:'steel'}))];}),
  ...pair(-.48,.08,-.01,'#39434a'),...pair(-.31,.08,-.02,'#f1ece0'),...pair(-.08,.08,-.01,'#8a6a4c'),...pair(.31,.08,-.02,'#c9573f'),...pair(.48,.08,0,'#5f7d8c')],
 // 주방 비전동 수납장 1.2 × 0.9 × 0.6 — 돌 상판 아래 두 짝 문과 서랍 세 단
 'cabinet-kitchen':[box(0,.05,-.04,1.2,.1,.46,DARK),box(0,.485,-.023,1.2,.77,.554,'wood'),surface(slab(0,.885,0,1.2,.03,.6,'stone',{r:.008})),
  ...fronts(-.2,.485,.263,.796,.762,{cols:2}),...fronts(.4,.485,.263,.396,.762,{rows:3,kind:'drawer'})],
 // 오피스 개인 사물함 1.2 × 1.6 × 0.45 — 4열 4단 문마다 자물쇠 · 이름표 · 통풍 슬릿이 있는 사물함
 'locker-office':[box(0,.03,-.025,1.16,.06,.37,DARK),box(0,.819,-.017,1.2,1.518,.416,'wood'),slab(0,1.589,-.0055,1.2,.022,.439,'wood',{r:.006}),bx(0,.819,.193,1.192,1.51,.004,GAP),
  ...[0,1,2,3].flatMap(r=>{const y=R(.2528+r*.3775),xs=[-.447,-.149,.149,.447];return [across(xs,.294,y,.3735,.189,.213,'body'),across(xs.map(x=>x+.1),.032,y,.052,.189,.217,GAP),across(xs.map(x=>x-.03),.085,R(y+.125),.026,.189,.2145,'#cfd6d8'),...[.14,.158].map(dy=>across(xs,.13,R(y-dy),.007,.189,.2145,GAP)),
   ...xs.map(x=>cyl(R(x+.1),R(y-.008),.2205,.009,.009,'silver',{rotate:[HALF,0,0],finish:'chrome'}))];})],
 // 탈의실 세로 락커 1.2 × 1.8 × 0.5 — 긴 문 넷에 위아래 통풍 슬릿 · 번호표 · 손잡이
 'locker-changing':[box(0,.04,-.03,1.14,.08,.4,DARK),box(0,.929,-.0165,1.2,1.698,.467,'wood'),slab(0,1.789,-.007,1.2,.022,.486,'wood',{r:.006}),bx(0,.929,.218,1.192,1.69,.004,GAP),
  ...[-.447,-.149,.149,.447].flatMap(x=>[box(x,.929,.226,.294,1.686,.018,'body'),cyl(R(x+.1),1,.244,.012,.012,'silver',{rotate:[HALF,0,0],finish:'chrome'})]),
  ...[1.66,1.635,1.61,.22,.195,.17].map(y=>across([-.447,-.149,.149,.447],.16,y,.008,.211,.2375,GAP)),across([-.447,-.149,.149,.447],.05,1.712,.02,.211,.2375,'#bfc5c7'),
  across([-.347,-.049,.249,.547],.036,1,.11,.211,.238,'metal')],
 // 어린이 가방 사물함 1.1 × 0.95 × 0.35 — 열린 여덟 칸에 가방 · 실내화 · 도시락 가방을 넣은 낮은 사물함
 'locker-children':[...[-1,1].map(s=>box(s*.531,.466,-.005,.018,.932,.34,'wood',{tone:.1})),ext('y',[[.55,-.175],...arc(.52,.145,.03,0,90,4),...arc(-.52,.145,.03,90,180,4),[-.55,-.175]],.018,'wood',{at:.941,bevel:.004,tone:.1}),
  box(0,.466,-.171,1.044,.932,.008,'wood',{tone:.22}),box(0,.069,-.003,1.044,.018,.336,'wood',{tone:.1}),box(0,.03,.135,1.044,.06,.016,DARK),box(0,.505,-.005,1.044,.018,.332,'wood',{tone:.1}),
  ...[-.261,0,.261].map(x=>box(x,.505,-.006,.018,.854,.33,'wood',{tone:.1})),
  across([-.3893,-.1298,.1298,.3893],.07,.505,.012,.158,.163,'#e9c46a'),across([-.3893,-.1298,.1298,.3893],.07,.941,.012,.17,.177,'#7fb3a8'),
  ...backpack(-.3893,.514,-.02,'#d98b73'),...backpack(-.1298,.514,-.02,'#6d9dc5'),...backpack(.3893,.514,-.02,'#a3c08a'),
  ball(.1298,.56,0,.085,.05,.085,'#e9c46a',{finish:'fabric'}),cyl(.1298,.52,0,.11,.012,'#e9c46a',{finish:'fabric'}),
  shoe(-.4253,.078,.01,'#e9c46a',{len:.17,w:.06,h:.07}),shoe(-.3533,.078,.01,'#e9c46a',{len:.17,w:.06,h:.07}),shoe(.0938,.078,.01,'#c97b84',{len:.17,w:.06,h:.07}),shoe(.1658,.078,.01,'#c97b84',{len:.17,w:.06,h:.07}),
  soft(-.1298,.148,0,.17,.14,.12,'#6d9dc5',{radius:.03,finish:'fabric'}),tube([[-.17,.21,0],[-.17,.26,0],[-.09,.26,0],[-.09,.21,0]],.006,'#6d9dc5',{bend:.025,tone:-.2}),
  soft(.3893,.118,-.01,.2,.08,.24,'#f1e9d2',{radius:.025,finish:'fabric'}),soft(.3893,.193,-.01,.2,.07,.24,'#c97b84',{radius:.025,finish:'fabric'})],
 // 경량 물류 선반 1.5 × 1.8 × 0.6 — 앵글 기둥에 다섯 단, 상자와 부품함을 올린 조립식 선반
 'rack-light':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>box(sx*.73,.9,sz*.28,.04,1.8,.04,'#8794a0',{finish:'paint'}))),
  ...[.12,.52,.92,1.32,1.7].flatMap(y=>[box(0,R(y-.02),0,1.42,.04,.56,'#8794a0',{finish:'paint'}),box(0,R(y+.004),0,1.4,.008,.54,DECK,{finish:'wood'})]),
  ...carton(-.4,.128,0,.5,.3,.44),...carton(.2,.128,0,.44,.26,.4,.1),
  ...facing(-.62,.3,.528,0,3,.18,.42,'#5f7f97',{band:'#e9e6dc',gap:.03}),...carton(.5,.528,0,.3,.22,.34,-.06),
  ...carton(-.47,.928,0,.36,.26,.4,.08),...carton(-.08,.928,.02,.36,.26,.4),...carton(.42,.928,0,.46,.2,.42,-.06),...carton(.42,1.128,0,.26,.14,.26,.1),
  box(-.38,1.438,0,.44,.22,.4,'#8a8f98',{finish:'satin'}),box(-.38,1.563,0,.46,.03,.42,'#6f757e',{finish:'satin'}),cyl(.3,1.408,0,.08,.4,'#e4ddd0',{rotate:[HALF,0,0],finish:'matte'}),
  ...carton(-.2,1.708,0,.5,.09,.4,.05)],
 // 중량 보관 랙 2.4 × 2.6 × 1.1 — 기둥 틀과 가로보 두 단, 팰릿째 올린 상자 · 드럼 · 포장 화물
 'rack-warehouse':[...[-1,1].flatMap(sx=>[...[-1,1].flatMap(sz=>[box(sx*1.155,1.3,sz*.51,.09,2.6,.08,STEEL_BLUE,{finish:'paint'}),bx(sx*1.127,.005,sz*.487,.14,.01,.12,STEEL_BLUE,{finish:'paint'})]),
   tube([[sx*1.155,.15,-.47],[sx*1.155,.15,.47],[sx*1.155,.95,-.47],[sx*1.155,.95,.47],[sx*1.155,1.75,-.47],[sx*1.155,1.75,.47],[sx*1.155,2.5,-.47],[sx*1.155,2.5,.47]],.016,STEEL_BLUE,{finish:'paint',bend:.02})]),
  ...[1,1.9].flatMap(y=>[-1,1].map(sz=>box(0,R(y-.06),sz*.51,2.22,.12,.05,BEAM,{finish:'paint'}))),
  pallet(-.56,0,0),box(-.8,.34,0,.46,.4,.9,'cardboard',{objectType:'carton'}),box(-.32,.34,0,.46,.4,.9,'cardboard',{objectType:'carton',tone:.08}),box(-.56,.68,.02,.9,.28,.8,'cardboard',{objectType:'carton',tone:-.06}),
  pallet(.56,0,0),...[-1,1].flatMap(sx=>[-1,1].map(sz=>cyl(R(.56+sx*.235),.44,sz*.235,.21,.6,'#3f6a8a',{finish:'satin'}))),
  pallet(-.56,1,0),box(-.56,1.44,0,.96,.6,.96,'#dfe3e1',{finish:'gloss'}),bx(-.56,1.5,.482,.2,.14,.004,'paper'),
  pallet(.56,1,0),box(.56,1.31,0,.94,.34,.9,'cardboard',{objectType:'carton',tone:.05}),box(.33,1.63,0,.44,.3,.6,'cardboard',{objectType:'carton'}),box(.8,1.63,.05,.44,.3,.6,'cardboard',{objectType:'carton',tone:-.08}),
  pallet(-.56,1.9,0),box(-.8,2.22,0,.46,.36,.9,'cardboard',{objectType:'carton',tone:-.05}),box(-.32,2.22,0,.46,.36,.9,'cardboard',{objectType:'carton',tone:.06}),box(-.6,2.49,0,.4,.18,.4,'cardboard',{objectType:'carton'})],
 // 옷이 걸린 장롱 1.6 × 2 × 0.693 — 미닫이문을 한쪽으로 밀어 연 칸에 옷 다섯 벌 · 갠 옷 · 속서랍이 보이는 장롱
 'wardrobe-clothes':[box(0,.06,0,1.6,.12,.65,DARK),...[-1,1].map(s=>box(s*.789,1.06,.02125,.022,1.88,.6925,'wood')),box(0,1.989,.02125,1.556,.022,.6925,'wood'),box(0,.131,.02125,1.556,.022,.6925,'wood'),
  box(0,1.06,-.319,1.556,1.836,.012,'wood',{tone:.15}),box(0,1.06,-.01,.022,1.836,.606,'wood'),
  box(-.385,1.06,.353,.79,1.83,.02,'body'),bx(-.004,1.0515,.364,.022,1.805,.003,'silver',{finish:'steel'}),box(-.335,1.06,.328,.79,1.83,.02,'body',{tone:-.06}),bx(.046,1.0515,.339,.022,1.805,.003,'silver',{finish:'steel'}),
  bx(0,1.966,.34,1.556,.024,.05,'silver',{finish:'steel'}),bx(0,.1455,.34,1.556,.007,.05,'silver',{finish:'steel'}),
  cyl(.3945,1.76,-.02,.012,.767,'silver',{rotate:[0,0,HALF],finish:'chrome'}),box(.3945,.391,-.01,.767,.022,.6,'wood'),box(.3945,.261,.28,.76,.23,.018,'body'),handle(.3945,.3,.289,.16),
  ...[[.13,1,'#687e96',.07,.08],[.25,.78,'#b89a76',.07,-.06],[.38,.72,'#e4ddd0',.05,.05],[.5,.92,'#4a5560',.07,-.04],[.63,.74,'#a57f86',.05,.09]].flatMap(([x,len,color,t,yaw])=>[garment(x,1.71,-.02,len,color,{t,yaw}),hook(x,1.76,-.02,1.71)]),
  ...[[.2,'#9d8190'],[.56,'#839a8a']].flatMap(([x,color])=>[soft(x,.432,.02,.3,.06,.26,color,{radius:.02,finish:'fabric'}),soft(x,.487,.02,.29,.05,.25,'linen',{radius:.02}),soft(x,.537,.02,.3,.05,.26,color,{radius:.02,tone:.15,finish:'fabric'})].map(p=>({...p,objectType:'folded-clothes'})))],
 // 외투와 옷걸이가 있는 행거 1.508 × 1.787 × 0.62 — 바퀴 달린 크롬 행거에 외투 세 벌과 빈 옷걸이 둘
 'coat-rack-loaded':[tube([[-.738,.085,0],[-.738,1.765,0],[.738,1.765,0],[.738,.085,0]],.016,'silver',{finish:'chrome',bend:.07}),tube([[-.738,.085,0],[.738,.085,0]],.012,'silver',{finish:'chrome'}),
  ...[-.738,.738].flatMap(x=>[tube([[x,.085,-.31],[x,.085,.31]],.016,'silver',{finish:'chrome'}),...castor(x,-.27),...castor(x,.27)]),
  ...[[-.46,.95,'#5c7184',.25],[0,.75,'#a98570',-.15],[.46,.87,'#88998a',.2]].flatMap(([x,len,color,yaw])=>[garment(x,1.714,0,len,color,{w:.5,yaw}),hook(x,1.765,0,1.714)]),
  ...hanger(-.23,1.765,0,-.2),...hanger(.25,1.765,0,.12)],
 // 책이 꽂힌 도서관 서가 1.2 × 1.8 × 0.38 — 네 단에 높이와 색이 다른 책을 꽂은 서가
 'bookshelf-filled':[...openCase(1.2,1.8,.38,{t:.022,levels:[.51,.93,1.35]}),
  ...bookRow(-.575,.575,.092,.02,{depth:.26,height:.32,seed:21}),
  ...bookRow(-.575,.22,.51,.02,{depth:.26,height:.3,seed:8,colors:BOOKS2}),box(.262,.649,.02,.028,.28,.2,'#31506b',{rotate:[0,0,.26],finish:'matte',objectType:'book'}),...bookRow(.39,.575,.51,.02,{depth:.26,height:.27,seed:17,colors:BOOKS2}),
  ...bookRow(-.575,.575,.93,.02,{depth:.26,height:.29,seed:33}),
  ...bookRow(-.575,-.02,1.35,.02,{depth:.26,height:.3,seed:41,colors:BOOKS2}),box(.13,1.37,.02,.2,.04,.26,'#a97a60',{finish:'matte',objectType:'book'}),box(.125,1.407,.02,.18,.034,.24,'#d9d2c2',{finish:'matte',objectType:'book'}),box(.135,1.44,.025,.19,.032,.25,'#5e7e89',{finish:'matte',objectType:'book'}),
  ...bookRow(.3,.575,1.35,.02,{depth:.26,height:.28,seed:5,colors:BOOKS2})],
 // TV 아래 낮은 콘솔 1.8 × 0.45 × 0.437 — 양쪽 서랍 앞판과 가운데 열린 칸(AV 기기)이 있는 낮은 콘솔
 'tv-console':[box(0,.045,-.02,1.7,.09,.34,'#4b4f50'),box(0,.1,-.002,1.8,.02,.433,'wood'),surface(slab(0,.4375,0,1.8,.025,.437,'wood',{r:.008})),...[-1,1].map(s=>box(s*.889,.2675,-.002,.022,.315,.433,'wood')),
  box(0,.2675,-.2125,1.756,.315,.012,'wood',{tone:-.12}),...[-1,1].map(s=>box(s*.3,.2675,-.005,.022,.315,.4,'wood')),box(0,.26,-.01,.578,.016,.39,'wood'),
  ...[-1,1].flatMap(s=>[box(s*.5945,.2675,.2055,.561,.307,.018,'body'),bx(s*.5945,.4,.2155,.22,.012,.004,'#4b4f50')]),
  box(-.04,.14,.03,.42,.06,.3,'black'),cyl(.12,.14,.183,.016,.008,'silver',{rotate:[HALF,0,0],finish:'steel'}),box(.1,.288,.02,.26,.04,.2,'#e9e9e4'),box(-.14,.283,.03,.16,.03,.22,'#3f5f7a',{finish:'matte'})],
 // 신발이 놓인 현관장 1.3 × 2.18 × 0.406 — 아래 열린 칸에 신발 네 켤레, 위는 긴 나무 문 두 짝의 붙박이장
 'shoe-cabinet':[box(0,.02,-.0225,1.3,.04,.361,'wood'),...[-1,1].map(s=>box(s*.64,.24,-.0225,.02,.4,.361,'body')),box(0,.24,-.197,1.26,.4,.012,'body'),box(0,.24,-.03,.02,.4,.33,'body'),
  box(0,1.31,-.0225,1.3,1.74,.361,'body'),...panels(0,1.31,.167,1.296,1.732,{cols:2,material:'wood'},(cx,cy,cw,ch,c)=>[handle(R(cx+(c?-1:1)*(cw/2-.04)),1.2,.176,.5,{vertical:true,material:'black',finish:'paint'})]),
  ...pair(-.45,.04,-.01,'#c9573f'),...pair(-.17,.04,0,'#39434a'),...pair(.17,.04,-.02,'#f1ece0'),...pair(.45,.04,0,'#8a6a4c')],
 // 옷과 침구를 정리한 관물대 0.91 × 1.945 × 0.505 — 위 칸에 갠 침구, 봉에 전투복 세 벌, 옆 칸 문, 아래 전투화
 'locker-barracks':[...[-1,1].map(s=>box(s*.4425,.9725,0,.025,1.945,.505,OLIVE,{finish:'paint'})),box(0,.9725,-.2425,.86,1.945,.02,OLIVE,{finish:'paint'}),
  ...[1.9325,1.4875,.4275,.0675].map(y=>box(0,y,.01,.86,.025,.485,OLIVE2,{finish:'paint'})),box(0,.0275,.215,.86,.055,.02,'#5d6350',{finish:'paint'}),box(.14,.9575,.01,.02,1.035,.485,OLIVE,{finish:'paint'}),
  box(.29,.9575,.241,.272,1.027,.016,OLIVE2,{finish:'paint'}),stacked([1.38,1.355,1.33].map(y=>[y-.004,y+.004,.251]),.29,.15,.243,'#4f5544'),bx(.185,.95,.2505,.02,.09,.004,'#3d4233'),
  cyl(-.15,1.42,.01,.012,.56,'silver',{rotate:[0,0,HALF],finish:'steel'}),
  ...[[-.33,'#5b6249',.06],[-.2,'#6f7758',-.05],[-.07,'#5b6249',.04]].flatMap(([x,color,yaw])=>[garment(x,1.37,.01,.74,color,{w:.42,yaw}),hook(x,1.42,.01,1.37)]),
  soft(-.1,1.545,.02,.56,.09,.38,'#8fa089',{radius:.02,finish:'fabric'}),soft(-.1,1.63,.02,.56,.08,.38,'#e9e4d6',{radius:.02,finish:'fabric'}),soft(-.1,1.71,.02,.56,.08,.38,'#6f7758',{radius:.02,finish:'fabric'}),
  ...pair(-.24,.08,.03,'#2e3438',{boot:true,h:.2,len:.27,w:.09})],
 // 세대 우편함 1.4 × 1.5 × 0.31 — 4열 5단 문마다 투입구 · 이름표 · 자물쇠가 있는 우편함
 'mailbox-wall':[box(0,.04,-.02,1.34,.08,.25,DARK),box(0,.79,-.0115,1.4,1.42,.287,'#9aa5aa',{finish:'paint'}),bx(0,.79,.134,1.392,1.412,.004,GAP),
  ...[0,1,2,3,4].flatMap(r=>{const y=R(.2252+r*.2824),xs=[-.522,-.174,.174,.522];return [across(xs,.344,y,.2784,.13,.148,'#c9d1d4',{finish:'paint'}),across(xs,.2,R(y+.082),.018,.13,.1495,GAP),
   across(xs,.22,R(y+.099),.008,.13,.155,'#9aa5aa',{finish:'paint'}),across(xs.map(x=>x-.07),.11,R(y+.015),.036,.13,.1495,'#f1ece0'),across(xs.map(x=>x+.12),.022,R(y-.03),.022,.13,.152,'#59656c')];})],
 // 통신 장비 랙 0.62 × 2.1 × 0.887 — 유리문 안에 장비와 상태등이 줄지어 보이는 19인치 랙
 'server-rack':[box(0,.05,-.005,.6,.1,.85,'#22282d'),...[-1,1].map(s=>box(s*.3,1.1,-.0228,.02,2,.8415,'#39434a',{finish:'paint'})),box(0,2.088,-.0228,.58,.02,.8415,'#39434a',{finish:'paint'}),
  box(0,2.099,-.1,.42,.002,.42,'#59656c',{finish:'grille'}),box(0,1.089,-.4335,.58,1.978,.02,'#39434a',{finish:'paint'}),...[-1,1].map(s=>bx(s*.24,1.089,.372,.05,1.978,.004,'silver',{finish:'steel'})),
  stacked([[.14,.36],[.4,.49],[.5,.59],[.6,.69],[.72,.765],[.775,.82],[.895,.94],[1,1.18],[1.2,1.29],[1.3,1.39],[1.65,1.74],[1.76,1.805],[1.815,1.86]].map(([a,b])=>[a,b,.37]),0,.45,-.18,'#222a30'),
  stacked([[.84,.885],[1.5,1.63],[1.42,1.48],[1.9,2.04]].map(([a,b])=>[a,b,.37]),0,.45,-.18,'#59656c'),
  stacked([.445,.545,.645,.7425,.7975,1.09,1.245,1.345,1.695,1.7825,1.8375].map(y=>[y-.007,y+.007,.374]),-.17,.014,.36,'#6fd08a',{finish:'glow'}),
  stacked([.25,.445,.645,.7975,1.09,1.565,1.695].map(y=>[y-.007,y+.007,.374]),-.14,.014,.36,'#7fc4e8',{finish:'glow'}),
  stacked([[.2,.3],[.425,.465],[.525,.565],[.625,.665],[1.02,1.07],[1.11,1.16],[1.225,1.265],[1.325,1.365],[1.53,1.6],[1.675,1.715]].map(([a,b])=>[a,b,.373]),.08,.2,.36,'#8b979c'),
  ...glassDoor(0,1.1,.41,.6,1.98,{frame:.045,material:'#2b3238',glass:'#b9c7cc'}),handle(.25,1.1,.42,.16,{vertical:true,out:.018})],
 // 배선 덕트가 달린 장비 함체 2.5 × 2.18 × 0.625 — 문 닫힌 철제 함체 둘 위로 케이블이 놓인 덕트가 지나간다
 'cable-tray-cabinet':[...[-.635,.635].flatMap(x=>[box(x,.05,-.01,1.16,.1,.56,DARK),box(x,1,-.0255,1.2,1.8,.574,'#9ba6aa',{finish:'paint'}),bx(x,1,.2625,1.168,1.768,.004,GAP),box(x,1,.2705,1.16,1.76,.018,'#adb7ba',{finish:'paint'}),
   stacked([1.72,1.69,1.66,1.63,.34,.31,.28].map(y=>[y-.006,y+.006,.2835]),R(x-.2),.5,.275,'#6c777c'),stacked([.3,1,1.7].map(y=>[y-.045,y+.045,.287]),R(x-.555),.022,.275,'#6c777c'),
   handle(R(x+.47),1,.2795,.28,{vertical:true,material:'black',finish:'paint',r:.006,out:.027}),bx(x,1.42,.2805,.16,.06,.003,'silver',{finish:'steel'})]),
  ...[-1.05,-.35,.35,1.05].map(x=>box(x,2.005,-.02,.04,.21,.04,'#6c777c',{finish:'paint'})),box(0,2.115,-.02,2.496,.01,.378,'#6c777c',{finish:'paint'}),...[-1,1].map(s=>box(0,2.145,R(-.02+s*.195),2.5,.07,.012,'#6c777c',{finish:'paint'})),
  tube([[-1.24,2.138,-.16],[1.24,2.138,-.16]],.018,'#2e3438',{finish:'rubber'}),tube([[-1.24,2.138,-.1],[-.3,2.138,-.1],[.1,2.138,-.07],[1.24,2.138,-.07]],.018,'#c9573f',{finish:'rubber',bend:.2}),
  tube([[-1.24,2.138,-.03],[.56,2.138,-.03],[.635,2.08,-.03],[.635,1.9,-.03]],.018,'#55708a',{finish:'rubber',bend:.06}),tube([[1.24,2.138,.06],[-.56,2.138,.06],[-.635,2.08,.06],[-.635,1.9,.06]],.018,'#d9d5cb',{finish:'rubber',bend:.06}),
  cyl(.635,1.915,-.03,.03,.03,'#2e3438'),cyl(-.635,1.915,.06,.03,.03,'#2e3438')],
};
