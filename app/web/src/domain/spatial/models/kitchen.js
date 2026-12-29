// 주방 · 매장 집기 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

const R=n=>Math.round(n*1e5)/1e5;
const rect=(w,d,cx=0,cy=0)=>[[cx-w/2,cy-d/2],[cx+w/2,cy-d/2],[cx+w/2,cy+d/2],[cx-w/2,cy+d/2]].map(p=>p.map(R));
/** 각진 덩어리 — 평면 사각형을 위로 밀어 낸 것. 모서리가 곧아 옆의 것과 틈 없이 붙고, 상자(box)보다 훨씬 가볍다 */
const blk=(x,y,z,w,h,d,material='wood',o={})=>ext('y',rect(w,d,x,z),h,material,{at:y,bevel:Math.min(.003,w/4,h/4,d/4),...o});
/** 앞을 보는 판 — 문짝 · 서랍 앞판 · 유리. z 는 판의 가운데 */
const pane=(x,y,z,w,h,t,material='wood',o={})=>ext('z',rect(w,h,x,y),t,material,{at:z,bevel:R(Math.min(.003,t/3)),...o});

// ── 붙박이 주방 — 작업대 · 싱크 · 아일랜드 · 상부장이 한 벌로 읽히게 같은 걸레받이 · 문짝 · 손잡이 · 상판을 쓴다 ──
const KICK='#3d4447',PULL={material:'black',finish:'satin'}; // 손잡이는 검은 봉 — 밝은 나무 · 짙은 나무 어느 스타일에서도 문짝이 읽힌다
/** 문짝 · 서랍 앞판 — 몸통 앞면 z0 에 4mm 틈으로 붙인다. rows 가 2 이상이면 서랍(가로 손잡이), 문 손잡이는 열리는 쪽의 위(하부장) · 아래(상부장) */
function cabinetFronts(x,y,z0,w,h,cols,{rows=1,low=false,drawer=rows>1,sides,material='wood'}={}){
  const gap=.004,t=.018,cw=(w-gap*cols)/cols,ch=(h-gap*rows)/rows,z=z0+.002+t/2,out=[pane(x,y,z0,w-.004,h-.004,.004,'#2b3134',{finish:'matte',bevel:0})];
  for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
    const cx=R(x-w/2+gap/2+cw/2+c*(cw+gap)),cy=R(y-h/2+gap/2+ch/2+r*(ch+gap));out.push(pane(cx,cy,z,cw,ch,t,material));
    if(drawer)out.push(handle(cx,R(cy+ch/2-.045),z+t/2,Math.min(.18,cw*.4),PULL));
    else{const side=sides?sides[c]:cols===1?1:c%2?-1:1;out.push(handle(R(cx+side*(cw/2-.04)),R(low?cy-ch/2+.11:cy+ch/2-.11),z+t/2,.14,{vertical:true,...PULL}));}
  }
  return out;
}
/** 하부장 한 칸 — 폭 w, 깊이 0.65, 상판 윗면 0.9. 끝이 평평해 냉장고 · 식기세척기 · 옆 칸과 나란히 붙는다 */
function kitchenBase(w,cols,{sides,hole}={}){
  const top=ext('y',rect(w,.65),.03,'stone',{at:.885,bevel:.003,...(hole?{holes:[hole]}:{})});
  return [blk(0,.05,-.04,w,.1,.56,KICK,{finish:'matte'}),
    ...(hole?[blk(0,.41,-.017,w-.04,.62,.578,'wood'),...[-1,1].map(s=>blk(s*(w/2-.009),.485,-.025,.018,.77,.6,'wood')),blk(0,.485,-.316,w-.036,.77,.018,'wood')]:[blk(0,.485,-.025,w,.77,.6,'wood')]),
    surface(top),...cabinetFronts(0,.485,.275,w,.77,cols,{sides})];
}
const SINK=[-.17,.035]; // 싱크볼 가운데

// ── 업소용 스테인리스 — 판 · 다리 · 선반은 모두 헤어라인 스틸(silver), 수전 · 찬기 덮개처럼 반짝이는 것만 크롬 ──
const DARK='#2e3438',CHROME={finish:'chrome'};
/** 스테인리스 둥근 다리와 높이 조절 발 — 윗면이 top */
const steelLeg=(x,z,top,r=.021)=>[cyl(x,R((top+.035)/2),z,r,R(top-.035),'silver',{sides:12}),cyl(x,.0175,z,R(r*.72),.035,DARK,{sides:12})];
/** 솥 · 냄비 — 뚜껑을 덮었거나(lid) 속이 보인다. fill 은 담긴 음식의 색 */
function pot(x,y,z,r,h,{lid=true,fill,tag}={}){
  const more=tag?{objectType:tag}:{},grip=s=>tube([[x+s*r*.98,y+h*.82,z-.045],[x+s*(r+.045),y+h*.82,z-.045],[x+s*(r+.045),y+h*.82,z+.045],[x+s*r*.98,y+h*.82,z+.045]],.007,'silver',{bend:.02,...more});
  const body=lid?lathe(x,y,z,[[0,0],[r*.93,0],[r,r*.07],[r,h],[r*1.04,h+.004],[r*1.04,h+.012],[r*.5,h+.03],[0,h+.034]],'silver',{...more})
    :lathe(x,y,z,[[0,0],[r*.93,0],[r,r*.07],[r,h],[r*.95,h],[r*.94,h*.5],[0,h*.5]],'silver',{...more});
  return [body,grip(-1),grip(1),...(lid?[cyl(x,R(y+h+.044),z,.02,.022,DARK,{sides:12,...more})]:fill?[cyl(x,R(y+h*.78),z,R(r*.945),.012,fill,{finish:'satin',...more})]:[])];
}
const FOOD={objectType:'food'};
/** 담긴 음식 — 가운데가 살짝 솟은 덩어리 */
const heap=(x,y,z,w,h,d,color,o={})=>soft(x,y,z,w,h,d,color,{radius:Math.min(.01,h/2),crown:.012,round:1,finish:'matte',...FOOD,...o});
/** 접시 — 굽과 전이 있는 둥근 그릇 */
const plate=(x,y,z,r=.125,o={})=>lathe(x,y,z,[[0,0],[r*.56,0],[r,.014],[r,.018],[r*.56,.006],[0,.006]],'#f4f1ea',{finish:'ceramic',...o});
/** 뷔페 보온 찬기 — 다리 틀 · 물통 · 둥근 덮개(open 이면 뒤로 젖혀 음식이 보인다) · 연료 통 */
function chafer(x,z,{open=false,food='#c9853f'}={}){
  const y=.82,dome=(from,to,ro,ri)=>{const at=(a,rz,ry)=>[R(z+Math.cos(a*Math.PI/180)*rz),R(y+.14+Math.sin(a*Math.PI/180)*ry)],n=8,outer=Array.from({length:n+1},(_,i)=>at(from+(to-from)*i/n,ro,ro*.76));
    return ext('x',ri?[...outer,...Array.from({length:n+1},(_,i)=>at(to-(to-from)*i/n,ri,ri*.76))]:outer,.46,'silver',{at:x,...CHROME,bevel:.004,...FOOD});};
  return [...[-1,1].map(s=>tube([[x+s*.2,y,z-.16],[x+s*.2,y+.078,z-.16],[x+s*.2,y+.078,z+.16],[x+s*.2,y,z+.16]],.008,'silver',{...CHROME,bend:.03,...FOOD})),
    ext('y',roundRect(.5,.36,.03,x,z),.07,'silver',{at:y+.105,...FOOD}),...[-.11,.11].map(dx=>cyl(x+dx,y+.03,z,.03,.06,'#4a4f52',{sides:12,...FOOD})),
    ...(open?[dome(62,196,.17,.158),heap(x,y+.143,z,.45,.03,.31,food)]
      :[dome(0,180,.17),tube([[x-.07,y+.262,z],[x-.07,y+.285,z],[x+.07,y+.285,z],[x+.07,y+.262,z]],.008,'black',{bend:.015,finish:'satin',...FOOD})])];
}
const PANS=[-1.1,-.55,0,.55,1.1];
/** 주름 잡힌 테이블 스커트의 평면 모양 — 둘레를 따라 얕은 주름이 져서 천으로 읽힌다 */
function pleated(w,d,amp=.007,pitch=.11){
  const out=[],corners=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
  corners.forEach(([x0,z0],k)=>{const [x1,z1]=corners[(k+1)%4],L=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.round(L/pitch))*2,nx=-(z1-z0)/L,nz=(x1-x0)/L;
    for(let i=0;i<n;i++){const t=i/n,a=i%2?amp:0;out.push([R(x0+(x1-x0)*t+nx*a),R(z0+(z1-z0)*t+nz*a)]);}});
  return out;
}

// ── 진열장에 담긴 것 ──
/** 병 — 몸통 · 어깨 · 목 */
const bottle=(x,y,z,r,h,color,o={})=>lathe(x,y,z,[[r,0],[r,h*.6],[r*.42,h*.8],[r*.42,h],[0,h]],color,{finish:'gloss',...o});
const DRINK=['#5f8a52','#c9573f','#e0a63f','#55708a','#8d6474','#7fa8c9'];
/** 둥근 케이크 — 몸통 · 윗면 크림 · 열매 하나. cut 이면 한 조각을 떠낸 모양 */
function cake(x,y,z,r,h,color,cream,{cut=false,berry='#b83a3c'}={}){
  const wedge=(rr,hh,yy,c)=>ext('y',[[x,z],...arc(x,z,rr,35,325,14)],hh,c,{at:yy,finish:'matte',bevel:.002});
  return [cut?wedge(r,h,y+h/2,color):cyl(x,R(y+h/2),z,r,h,color,{sides:20,finish:'matte'}),cut?wedge(r+.002,.01,y+h+.005,cream):cyl(x,R(y+h+.005),z,r+.002,.01,cream,{sides:20,finish:'matte'}),
    ball(x-(cut?.03:0),R(y+h+.022),z,.016,.016,.016,berry,{finish:'gloss'})];
}
/** 산 모양 식빵 — 옆에서 본 봉우리 셋을 폭만큼 밀어 낸다. 선반 기울기 tilt 만큼 눕는다 */
const loaf=(x,y,z,color,tilt=0,o={})=>ext('x',[[z-.14,y],[z+.14,y],...[0,1,2].flatMap(k=>arc(z+.093-k*.093,y+.085,.047,10,170,5))],.13,color,{at:x,bevel:.02,finish:'matte',...(tilt?{rotate:[tilt,0,0]}:{}),...o});
const TILT=.165;
/** 기울인 빵 선반 한 단 — 앞턱이 있는 널과 그 위의 바구니 · 식빵 · 바게트(단마다 순서를 바꾼다) */
function breadShelf(y,turn){
  const top=z=>y+.051-(z+.25)*.1646,lean={rotate:[TILT,0,0]},bun=(x,z,c,up=0)=>ball(x,R(top(z)+.03+up),z,.056,.036,.048,c,{finish:'matte',...FOOD});
  return [ext('x',[[-.25,y+.051],[.236,y-.029],[.236,y+.01],[.25,y+.008],[.25,y-.051],[-.25,y+.029]],1.42,'wood',{bevel:.003}),
   ...[-.48,-.16,.16,.48].flatMap((x,j)=>{const kind=(j+turn)%3;
    if(kind===0)return [ext('y',roundRect(.27,.3,.045,x,.03),.075,'#b99a6e',{at:R(top(.03)+.038),holes:[roundRect(.24,.27,.034)],bevel:.004,finish:'matte',...lean,...FOOD}),
      ext('y',roundRect(.25,.28,.036,x,.03),.014,'#a3855c',{at:R(top(.03)+.008),bevel:0,finish:'matte',...lean,...FOOD}),bun(x-.05,-.02,'#c8935a',.022),bun(x+.05,.075,'#d7a86a',.02),bun(x-.03,.1,'#cf9c62',.02)];
    if(kind===1)return [loaf(x,R(top(.03)),.03,'#c48a50',TILT,FOOD)];
    return [...[-.05,.05].map(dx=>ball(x+dx,R(top(.02)+.03),.02,.032,.03,.17,'#d7a86a',{finish:'matte',...lean,...FOOD})),bun(x,.185,'#e0b878')];})];
}

// ── 옷 · 매장 집기 ──
const TEXTILE={finish:'fabric'},SKIN='#eee9df';
/** 접어 쌓은 옷 한 무더기 — colors 는 아래에서 위로. 장마다 조금씩 어긋나게 쌓인다 */
const foldedStack=(x,y,z,colors,{w=.32,d=.26,t=.05}={})=>colors.map((c,i)=>soft(R(x+(i%2?.006:-.004)),R(y+t/2+i*t),R(z+(i%2?-.005:.004)),R(w-i*.008),t,R(d-i*.006),c,{radius:R(t*.45),round:2,rotate:[0,(i-1)*.035,0],...TEXTILE}));
/** 옷걸이 — 봉(가운데 높이 rail)에 건 고리와 나무 어깨. 옷은 봉과 직각으로 걸린다 */
const hanger=(x,rail,half=.2)=>[tube([[x,rail-.075,0],[x,rail+.018,0]],.004,'silver'),
  ext('x',[[-half,rail-.14],[0,rail-.075],[half,rail-.14],[half,rail-.155],[0,rail-.095],[-half,rail-.155]],.012,'#b5976b',{at:x,finish:'wood'})];
const mirrored=side=>[...side,...side.slice().reverse().map(([z,y])=>[-z,y])];
/** 옷걸이에 걸린 윗옷 · 원피스 — 어깨가 흘러내리고 짧은 소매가 달린 옆모습. len 은 어깨에서 밑단까지, flare 는 밑단이 퍼지는 폭 */
function garment(x,rail,len,color,{half=.205,t=.07,flare=0}={}){
  const top=rail-.09,sh=rail-.145,hem=sh-len;
  return ext('x',mirrored([[.035,top],[half,sh],[half+.025,sh-.11],[half-.02,sh-.125],[half-.02,hem+.05],[half-.01+flare,hem]]),t,color,{at:x,bevel:Math.min(.024,t/2-.004),...TEXTILE});
}
/** 긴 소매 외투 — 소매가 몸판 옆으로 늘어지고 깃이 덧대인다. 봉에 건 것은 봉과 직각으로 걸리고, face:'z' 면 가운데 x 에서 앞(+Z)을 보게 걸린다(at 은 두께의 가운데).
 *  half 어깨 반폭 · sleeve 소매가 어깨 밖으로 벌어지는 폭 · arm 소매 길이 · neck 깃 반폭 */
function coat(x,rail,len,color,{half=.215,t=.1,sleeve=.075,arm=.66,neck=.07,face='x',at=0}={}){
  const top=rail-.088,sh=rail-.142,hem=sh-len,cuff=Math.min(.055,sleeve-.006),put=face==='z'?pts=>pts.map(([u,v])=>[R(x+u),v]):pts=>pts,where={at:face==='z'?at:x}; // cuff: 소맷부리 폭 — 좁은 소매에서도 몸판 선을 넘지 않게
  return [ext(face,put(mirrored([[.045,top],[half,sh],[half+sleeve,sh-arm],[half+sleeve-cuff,sh-arm-.02],[half-.012,sh-.22],[half,hem]])),t,color,{...where,bevel:.034,...TEXTILE}),
    ext(face,put([[-neck,top+.006],[neck,top+.006],[neck+.015,top-.1],[-neck-.015,top-.1]]),t+.014,color,{...where,bevel:.02,tone:-.22,...TEXTILE})];
}
/** 패딩 — 가로로 누빈 몸판과 통통한 소매 · 깃 */
function puffer(x,rail,len,color){
  const sh=rail-.142;
  return [soft(x,R(sh-len/2),0,.42,len,.12,color,{radius:.05,quilt:{face:'front',a:0,b:Math.round(len/.13),depth:.014},rotate:[0,Math.PI/2,0],...TEXTILE}),
    ...[-1,1].map(s=>tube([[x,sh-.04,s*.2],[x,sh-.6,s*.245]],.048,color,TEXTILE)),soft(x,R(sh+.02),0,.13,.1,.2,color,{radius:.045,round:2,tone:-.12,...TEXTILE})];
}
/** 이동식 행거 틀 — 양 기둥과 봉(가운데 높이 rail), 앞뒤로 뻗은 발과 바퀴 */
const railFrame=(half,rail,depth)=>[tube([[-half,.084,0],[-half,rail,0],[half,rail,0],[half,.084,0]],.016,'metal',{bend:.05}),tube([[-half,.34,0],[half,.34,0]],.011,'metal'),
  ...[-half,half].flatMap(x=>[tube([[x,.084,-depth/2],[x,.084,depth/2]],.016,'metal'),...castor(x,-depth/2+.05),...castor(x,depth/2-.05)])];
/** 전신 마네킹 — 둥근 받침과 지지 봉, 몸은 무광 흰색. dress 면 원피스, 아니면 재킷과 바지 */
function mannequin(x,z,dress){
  const P={finish:'satin'},top=dress?'#c98a9a':'#4d7896';
  // 지지 봉 — 재킷은 밑이 막힌 몸판이 봉 끝에 얹히고, 원피스는 치마 속이 비어 있어 봉이 허리띠까지 올라가 받친다
  return [cyl(x,.01,z,.2,.02,'silver',{sides:28}),cyl(x,dress?.51:.44,z-.06,.011,dress?.98:.84,'silver',{sides:12}),cyl(x,1.455,z,.04,.1,SKIN,{sides:12,...P}),ball(x,1.6,z,.08,.11,.09,SKIN,P),
    ...[-1,1].flatMap(s=>[leg(x+s*.2,z,.5,dress?SKIN:top,{r:.048,foot:.72,lean:[s*.04,.02],y0:.88,...(dress?P:TEXTILE)}),ball(x+s*.2,1.372,z,.052,.05,.052,dress?SKIN:top,dress?P:TEXTILE),
      ball(x+s*.24,.845,z+.02,.03,.045,.034,SKIN,P)]),
    ...(dress?[...[-1,1].flatMap(s=>[leg(x+s*.06,z,.5,SKIN,{r:.05,foot:.62,y0:.07,...P}),soft(x+s*.06,.05,z+.03,.07,.06,.2,'#3a3336',{radius:.026,round:2})]),
      lathe(x,.5,z,[[.2,0],[.205,.015],[.16,.3],[.125,.48],[.12,.5]],top,{size:[1,1,.66],...TEXTILE}),
      lathe(x,.99,z,[[.12,0],[.13,.06],[.165,.22],[.185,.34],[.17,.4],[.05,.435],[0,.44]],top,{size:[1,1,.66],...TEXTILE}),cyl(x,.995,z,.125,.026,'#6f4a56',{size:[.128,.026,.087],sides:24,finish:'leather'})]
     :[...[-1,1].flatMap(s=>[leg(x+s*.075,z,.82,'#39434c',{r:.078,foot:.62,y0:.07,...TEXTILE}),soft(x+s*.075,.052,z+.035,.09,.064,.24,'#2b2f33',{radius:.028,round:2})]),
      lathe(x,.86,z,[[0,0],[.165,0],[.175,.08],[.165,.2],[.19,.4],[.215,.5],[.2,.545],[.06,.57],[0,.57]],top,{size:[1,1,.56],...TEXTILE}),
      ext('z',[[x-.055,1.4],[x+.055,1.4],[x,1.2]],.02,'#f2efe8',{at:z+.107,bevel:0,finish:'matte',rotate:[.1,0,0]})])];
}

// ── 장비 ──
const FACE=[Math.PI/2,0,0]; // 원기둥 · 회전체를 앞(+Z)으로 눕힌다
/** 냉각기 팬 하나 — 테두리 · 어두운 안쪽 · 날개 · 축 · 철망(고리 둘과 십자 살) */
function coolerFan(x,y,z,r=.19){
  const rotor=Array.from({length:40},(_,i)=>{const a=i/40*Math.PI*2,q=r*(.24+.52*Math.pow(Math.abs(Math.cos(2.5*a)),.6));return [R(x+Math.cos(a)*q),R(y+Math.sin(a)*q)];});
  const ring=(q,at)=>lathe(x,y,at,[[q-.004,0],[q+.004,0],[q+.004,.008],[q-.004,.008],[q-.004,0]],'#59656c',{rotate:FACE,finish:'paint'});
  return [lathe(x,y,z,[[r*.84,0],[r,0],[r,.022],[r*.84,.022]],'#cfd8da',{rotate:FACE,finish:'paint'}),cyl(x,y,z+.002,r*.84,.006,'#39444b',{rotate:FACE,sides:24,finish:'matte'}),
    ext('z',rotor,.008,'#dfe6e8',{at:z+.012,bevel:.002,finish:'paint'}),cyl(x,y,z+.016,r*.2,.016,'#8b979c',{rotate:FACE,sides:16}),
    ring(r*.92,z+.0255),ring(r*.5,z+.0255),pane(x,y,z+.0295,r*1.84,.007,.007,'#59656c',{bevel:0}),pane(x,y,z+.0295,.007,r*1.84,.006,'#59656c',{bevel:0})];
}
/** 심전도처럼 튀는 파형 한 줄 */
const trace=(x,y,z,color,flip=1)=>{const line=[[-.165,0],[-.09,0],[-.075,.028],[-.06,-.02],[-.045,0],[.04,0],[.055,.028],[.07,-.02],[.085,0],[.165,0]].map(([u,v])=>[x+u,y+v*flip]);
  return ext('z',[...line.map(([u,v])=>[u,v+.004]),...line.slice().reverse().map(([u,v])=>[u,v-.004])],.002,color,{at:z,bevel:0,finish:'glow'});};
const CUP='#f7f4ec',PAINT={finish:'paint'},CELL='#e6ebec',TRIM='#59656c',CART='#dfe6e8',TEAL='#8fa6aa';
const COOLER=[[-.2335,.03],[.19,.03],[.2,.045],[.2,.42],[.15,.48],[-.2335,.48]]; // 냉각기 옆모습 — 앞 위가 깎인 상자
const ESPRESSO=[[-.27,.02],[.2,.02],[.2,.07],[.07,.07],[.07,.25],[.14,.25],[.14,.36],[-.27,.36]]; // 에스프레소 머신 옆모습 — 뒤 몸통 · 추출구 처마 · 앞으로 나온 물받이
const ESPRESSO_SIDE=[[-.274,.016],[.204,.016],[.204,.074],[.074,.074],[.074,.246],[.144,.246],[.144,.364],[-.274,.364]]; // 양 옆판은 몸통보다 조금 크다

export const MODELS={
 // 주방 작업대 60cm 0.6 × 0.9 × 0.65
 'worktop-60':kitchenBase(.6,1),
 // 주방 작업대 90cm 0.9 × 0.9 × 0.65
 'worktop-90':kitchenBase(.9,2),
 // 주방 작업대 120cm 1.2 × 0.9 × 0.65
 'worktop-120':kitchenBase(1.2,2),
 // 주방 작업대 180cm 1.8 × 0.9 × 0.65
 'worktop-180':kitchenBase(1.8,3,{sides:[1,1,-1]}),
 // 싱크볼이 있는 주방 작업대 1.2 × 1.152 × 0.65
 'worktop-sink':[...kitchenBase(1.2,2,{hole:roundRect(.5,.36,.04,...SINK)}),
  ext('y',roundRect(.53,.39,.052,...SINK),.004,'silver',{at:.901,holes:[roundRect(.486,.346,.034)],tone:.1}),
  ext('y',roundRect(.51,.37,.045,...SINK),.168,'silver',{at:.813,holes:[roundRect(.486,.346,.034)],tone:-.06}),
  ext('y',roundRect(.5,.36,.04,...SINK),.006,'silver',{at:.734,tone:-.16}),cyl(SINK[0],.7385,SINK[1],.026,.004,'#3f4649'),
  cyl(SINK[0],.918,-.24,.024,.036,'silver',CHROME),tube([[SINK[0],.92,-.24],[SINK[0],1.14,-.24],[SINK[0],1.14,-.07],[SINK[0],1.075,-.07]],.011,'silver',{...CHROME,bend:.07}),
  tube([[SINK[0]+.016,.925,-.24],[SINK[0]+.075,.95,-.24]],.006,'silver',CHROME)],
 // 주방 상부장 1.2 × 0.6 × 0.357
 'wall-cabinet':[blk(0,.3,-.0235,1.2,.6,.31,'wood'),...cabinetFronts(0,.3,.1315,1.194,.6,2,{low:true})],
 // 짙은 석재 상판 아일랜드 2.3 × 0.91 × 1
 'island-stone':[blk(0,.05,0,2,.1,.72,KICK,{finish:'matte'}),blk(0,.485,-.01,2.1,.77,.82,'wood'),
  surface(slab(0,.89,0,2.3,.04,1,'#5d6364',{r:.012,finish:'satin'})),
  ...cabinetFronts(-.7875,.485,.4,.525,.77,1,{rows:3}),...cabinetFronts(0,.485,.4,1.05,.77,2),...cabinetFronts(.7875,.485,.4,.525,.77,1,{rows:3})],

 // 스테인리스 조리 작업대 1.8 × 0.9 × 0.75
 'prep-steel':[surface(blk(0,.88,0,1.8,.04,.75,'silver',{bevel:.004})),blk(0,.845,0,1.62,.03,.56,'silver',{tone:-.12}),
  ...[-.84,.84].flatMap(x=>[-.315,.315].flatMap(z=>steelLeg(x,z,.86))),blk(0,.24,0,1.7,.03,.65,'silver',{tone:-.05}),
  ...pot(-.47,.255,-.02,.15,.2),...pot(-.08,.255,.06,.12,.13,{lid:false}),
  ...[.3,.4].flatMap(y=>[blk(.48,y,0,.4,.09,.3,'#dcd6c6',{finish:'satin'}),blk(.48,y+.049,0,.42,.012,.32,'#8fa0a6',{finish:'satin'})])],
 // 업소용 스테인리스 싱크대 1.4 × 1.265 × 0.7
 'sink-steel':[surface(ext('y',rect(1.4,.7),.04,'silver',{at:.88,bevel:.004,holes:[-.33,.33].map(x=>roundRect(.504,.444,.04,x,.03))})),
  ...[-.33,.33].flatMap(x=>[ext('y',roundRect(.53,.47,.052,x,.03),.3,'silver',{at:.748,holes:[roundRect(.5,.44,.036)],tone:-.08}),
   ext('y',roundRect(.52,.46,.046,x,.03),.008,'silver',{at:.604,tone:-.2}),cyl(x,.61,.03,.03,.004,'#3f4649')]),
  blk(0,1.025,-.335,1.4,.25,.03,'silver'),...[-.66,.66].flatMap(x=>[-.31,.31].flatMap(z=>steelLeg(x,z,.86))),
  tube([[-.66,.22,.31],[-.66,.22,-.31],[.66,.22,-.31],[.66,.22,.31]],.012,'silver',{bend:.03}),
  tube([[-.33,.6,.03],[-.33,.42,.03],[.33,.42,.03],[.33,.6,.03]],.02,'#d6d8d4',{finish:'satin',bend:.05}),tube([[0,.42,.03],[0,.42,-.33]],.02,'#d6d8d4',{finish:'satin'}),
  cyl(0,.925,-.25,.026,.05,'silver',CHROME),tube([[0,.93,-.25],[0,1.25,-.25],[0,1.25,-.04],[0,1.19,-.04]],.013,'silver',{...CHROME,bend:.09}),
  ...[-1,1].map(s=>tube([[s*.018,.935,-.25],[s*.1,.955,-.25]],.007,'silver',CHROME))],
 // 솥을 올린 업소용 화구대 1.6 × 1.27 × 0.775
 'range-steel':[...[-.74,.74].flatMap(x=>[-.33,.27].flatMap(z=>steelLeg(x,z,.15,.026))),
  blk(0,.43,-.03,1.6,.56,.715,'silver'),blk(0,.775,-.0275,1.6,.13,.72,'silver',{tone:-.1}),surface(blk(0,.87,-.0275,1.6,.06,.72,'silver')),
  ...[-.4,.4].flatMap(x=>[pane(x,.42,.3295,.77,.5,.008,'silver',{tone:-.04}),tube([[x-.3,.62,.3335],[x-.3,.62,.3585],[x+.3,.62,.3585],[x+.3,.62,.3335]],.008,'silver',{bend:.012})]),
  ...[-.6,-.4,-.1,.1,.42,.62].map(x=>cyl(x,.775,.3465,.026,.028,DARK,{rotate:FACE,sides:12})),
  tube([[-.78,.835,.3755],[.78,.835,.3755]],.012,'silver'),...[-.7,0,.7].map(x=>blk(x,.835,.354,.02,.016,.045,'silver')),
  blk(0,1.077,-.3725,1.6,.354,.03,'silver'),blk(0,1.262,-.35,1.6,.016,.075,'silver'),
  ...[-.52,0,.52].flatMap(x=>[cyl(x,.902,0,.175,.006,DARK,{finish:'matte'}),ext('y',rect(.4,.4,x,0),.02,'#1f2427',{at:.916,holes:[rect(.36,.36)],finish:'matte',bevel:.002}),
   blk(x,.916,0,.36,.018,.02,'#1f2427',{finish:'matte'}),blk(x,.9155,0,.02,.015,.36,'#1f2427',{finish:'matte'})]),
  cyl(.52,.9135,0,.055,.017,'#3a3f42',{sides:12}),cyl(.52,.929,0,.035,.008,'#b08d57',{sides:12,finish:'satin'}),
  ...pot(-.52,.926,0,.19,.27),...pot(0,.926,0,.21,.15,{lid:false,fill:'#c98a4b'}),tube([[.06,1.05,.05],[.2,1.13,.2]],.007,'silver')],
 // 업소용 배기 후드 1.7 × 0.471 × 0.85 — 벽에 다는 것이라 원점이 밑면. 넓은 갓의 앞 턱 밑으로 들어간 자리에 배플 필터가 한 줄(칸막이 셋 · 기름받이), 갓과 위 몸통 사이에 그늘 틈, 맨 위에 덕트 이음
 'hood-steel':[blk(0,.006,0,1.5,.012,.68,'#7f8b8f',{finish:'matte'}),
  ext('x',[[-.425,.004],[.384,.004],[.4,.09],[.425,.09],[.425,.184],[-.425,.184]],1.66,'silver',{bevel:.004}),...[-1,1].map(s=>blk(s*.84,.094,0,.02,.18,.85,'silver')),
  ext('x',[[.386,.012],[.391,.012],[.406,.088],[.401,.088]],1.66,'grille',{tone:-.3}),...[-.415,0,.415].map(x=>ext('x',[[.389,.014],[.397,.014],[.4115,.086],[.4035,.086]],.018,'silver',{at:x})),
  blk(0,.014,.4,1.66,.016,.032,'silver',{tone:-.1}),
  blk(0,.192,-.1115,1.27,.02,.593,'#4a555b',{finish:'matte'}),ext('x',[[-.423,.2],[.2,.2],[.125,.385],[-.423,.385]],1.3,'silver',{tone:-.06,bevel:.004}),
  blk(0,.3935,-.24,.56,.017,.32,'silver',{tone:.04}),cyl(0,.4365,-.24,.13,.069,'silver',{sides:24,tone:-.08})],
 // 반찬 통과 식판 레일이 있는 배식대 3.04 × 1.57 × 1
 'serving-line':[blk(0,.05,0,2.96,.1,.62,KICK,{finish:'matte'}),blk(0,.48,0,3,.76,.7,'silver'),
  ...[-1,0,1].flatMap(x=>[.351,-.351].map(z=>pane(x,.48,z,.985,.7,.006,'silver',{tone:-.05}))),
  surface(ext('y',rect(3.04,.74),.04,'silver',{at:.88,bevel:.004,holes:PANS.map(x=>roundRect(.44,.36,.03,x,-.02))})),
  ...PANS.flatMap((x,i)=>[ext('y',roundRect(.47,.39,.042,x,-.02),.006,'silver',{at:.901,holes:[roundRect(.43,.35,.026)],tone:.12,...FOOD}),
   heap(x,.868,-.02,.45,.03,.37,['#e9e2c9','#c9573f','#7a9a4e','#b98250','#e0a63f'][i])]),
  ...[-1.1,0,.55].map(x=>tube([[x+.08,.9,.02],[x+.17,.97,.14]],.006,'silver',{...FOOD})),
  ...[-1.42,0,1.42].map(x=>cyl(x,1.225,.14,.014,.65,'silver',{sides:12})),tube([[-1.45,1.558,.14],[1.45,1.558,.14]],.012,'silver'),
  ext('x',[[.14,1.545],[.15,1.545],[.27,1.08],[.26,1.08]],2.86,'glass'),
  ...[.47,.545,.62].map(z=>tube([[-1.46,.8,z],[1.46,.8,z]],.012,'silver')),
  ...[-1.15,0,1.15].map(x=>ext('x',[[.35,.79],[.632,.79],[.632,.772],[.35,.6]],.014,'silver',{at:x,tone:-.08}))],
 // 음식이 차려진 뷔페 테이블 2.44 × 1.115 × 0.89
 'buffet-table':[ext('y',pleated(2.42,.87),.806,'linen',{at:.403}),surface(soft(0,.812,0,2.44,.016,.89,'linen',{radius:.008,round:2,tone:.05})),
  ...chafer(-.75,.05),...chafer(-.1,.05,{open:true}),
  lathe(.62,.82,.12,[[0,0],[.13,0],[.185,.075],[.195,.08],[.18,.08],[.125,.012],[0,.012]],'#b99a6e',{size:[1,1,.78],finish:'matte',...FOOD}),
  ...[[.55,.875,.1,'#c8935a'],[.68,.875,.15,'#d7a86a'],[.63,.885,.06,'#b98250'],[.72,.872,.07,'#d2a064']].map(([x,y,z,c])=>ball(x,y,z,.058,.036,.048,c,{finish:'matte',...FOOD})),
  lathe(.94,.82,-.2,[[0,0],[.07,0],[.13,.05],[.14,.055],[.125,.055],[.065,.012],[0,.012]],'#f4f1ea',{finish:'ceramic',...FOOD}),
  ...[[.9,.875,-.17,'#c9573f'],[.99,.875,-.19,'#e0a63f'],[.93,.878,-.25,'#7a9a4e'],[.95,.925,-.2,'#d98a4a']].map(([x,y,z,c])=>ball(x,y,z,.042,.04,.042,c,{finish:'satin',...FOOD})),
  cyl(.3,.865,-.22,.115,.09,'#f4f1ea',{finish:'ceramic',...FOOD}),plate(.3,.91,-.22,.125,FOOD),plate(-.42,.82,-.26,.13,FOOD)],

 // 케이크가 보이는 유리 진열장 1.42 × 1.225 × 0.6 — 유리 선반은 양 옆 유리와 뒷벽까지 닿고 받침쇠 넷에 얹힌다
 'cake-case':[blk(0,.04,0,1.36,.08,.52,KICK,{finish:'matte'}),blk(0,.24,0,1.4,.32,.58,'wood'),blk(0,.42,0,1.42,.04,.6,'stone'),
  blk(0,.825,-.289,1.4,.77,.018,'#e6e1d6',{finish:'satin'}),pane(.345,.825,-.299,.69,.74,.004,'#d8d2c5',{finish:'satin',bevel:0}),
  pane(0,.825,.293,1.4,.77,.01,'glass',{bevel:0}),...[-1,1].map(s=>blk(s*.703,.825,.004,.01,.77,.568,'glass',{bevel:0})),surface(blk(0,1.2175,0,1.42,.015,.6,'glass',{bevel:.002})),
  ...[-1,1].map(s=>blk(s*.703,.825,.292,.014,.77,.014,'silver')),blk(0,.82,-.045,1.396,.01,.47,'glass',{bevel:0}),blk(0,.82,.195,1.396,.014,.012,'silver'),blk(0,1.205,.26,1.3,.01,.02,'light'),
  ...[-1,1].flatMap(s=>[-.2,.12].map(z=>blk(s*.688,.81,z,.02,.01,.03,'silver'))),
  ...[-.55,-.33,-.11,.11,.33,.55].flatMap((x,i)=>{const c=['#c98a4b','#e7c98f','#b5653c','#f0e2c4','#8a4b34','#e2a5a0'][i];
   return i%2?[blk(x,.478,.06,.16,.075,.2,c,{finish:'matte'}),blk(x,.523,.06,.163,.016,.203,['#6b3f2c','#f6efe2','#fbf3e6'][(i-1)/2],{finish:'matte'})]
    :[ext('z',[[x-.07,.441],[x+.07,.441],...arc(x,.5,.07,0,180,7).map(([u,v])=>[u,R(.5+(v-.5)*.62)])],.2,c,{at:.06,bevel:.012,finish:'matte'})];}),
  ...[-.55,-.33,-.11,.11,.33,.55].flatMap((x,i)=>cake(x,.825,.03,.075,.075,['#e7c98f','#f0e2c4','#e2a5a0','#8a4b34','#f0e2c4','#e2a5a0'][i],['#fbf6ea','#f6d7d3','#fbf6ea','#5b3626','#f3e2b0','#fbf6ea'][i],{cut:i===1||i===4}))],
 // 음료가 채워진 유리문 진열장 1.21 × 2.06 × 0.655
 'glass-case-drinks':[blk(0,.06,-.0175,1.2,.12,.62,'#3f4a50',{finish:'satin'}),pane(0,.06,.2935,1.08,.07,.004,'grille',{bevel:0}),
  ...[-1,1].map(s=>blk(s*.5925,1.03,-.0175,.025,1.82,.62,'#e9eded',{finish:'satin'})),blk(0,1.03,-.3125,1.16,1.82,.03,'#eef2f2',{finish:'satin'}),
  blk(0,2,-.0175,1.21,.12,.62,'#e6ebec',{finish:'satin'}),pane(0,2,.2945,1.1,.08,.006,'light'),
  ...[.14,.58,1.02,1.46].map(y=>blk(0,y,-.03,1.158,.015,.56,'#d5dcde',{finish:'satin'})),
  ...[-1,1].flatMap(s=>[ext('z',rect(.592,1.8,s*.3,1.03),.02,'#3f4a50',{at:.3025,holes:[rect(.512,1.72)],finish:'satin',bevel:.003}),pane(s*.3,1.03,.3,.52,1.73,.006,'glass',{bevel:0}),
   handle(s*.036,1.03,.3125,.5,{vertical:true,out:.012}),blk(s*.574,1.03,.27,.012,1.7,.012,'light')]),
  ...[.1475,.5875,1.0275,1.4675].flatMap((y,row)=>Array.from({length:8},(_,i)=>bottle(R(-.49+i*.14),y,.12,.04,.26,DRINK[(Math.floor(i/2)+row*2)%DRINK.length])))],
 // 포장 식품이 놓인 오픈 진열대 1.8 × 1.83 × 0.821
 'fresh-case':[blk(0,.04,-.01,1.72,.08,.74,KICK,{finish:'matte'}),blk(0,.29,0,1.74,.42,.8,'#e6ebec',{finish:'satin'}),
  pane(0,.25,.403,1.74,.26,.006,'#6f9a5d',{finish:'satin'}),blk(0,.52,.395,1.74,.05,.03,'#59656c',{finish:'satin'}),
  ...[-1,1].map(s=>ext('x',[[-.41,0],[.41,0],[.41,.6],[.12,1.7],[.12,1.83],[-.41,1.83]],.03,'#e9eded',{at:s*.885,finish:'satin',bevel:.004})),
  blk(0,1.16,-.38,1.74,1.32,.05,'#eef2f2',{finish:'satin'}),blk(0,1.755,-.145,1.74,.15,.53,'#e6ebec',{finish:'satin'}),blk(0,1.672,.07,1.6,.014,.05,'light'),
  blk(0,.52,-.01,1.74,.04,.74,'#cfd8da',{finish:'satin'}),pane(0,.6,.376,1.74,.12,.008,'glass',{bevel:0}),
  ...[[.92,.22],[1.3,.13]].flatMap(([y,front])=>[blk(0,y-.0125,R((front-.355)/2),1.74,.025,R(front+.355),'#cfd8da',{finish:'satin'}),pane(0,y-.014,front+.004,1.74,.042,.006,'#f4f6f6',{finish:'satin'})]),
  ...[-.72,-.432,-.144,.144,.432,.72].flatMap((x,i)=>[blk(x,.556,.03,.25,.032,.5,'#f4f4f0',{finish:'satin'}),box(x,.588,.03,.21,.036,.45,['#b5483f','#d98a8a','#9c3b36','#e0a09a','#b5483f','#d98a8a'][i],{finish:'gloss'})]),
  ...Array.from({length:8},(_,i)=>box(R(-.76+i*.217),R(.92+(i%3?.045:.055)),-.07,.18,i%3?.09:.11,.34,['#7fa65c','#e6d3a8','#5f8a52','#e0a63f','#c9573f','#7fa65c','#e6d3a8','#5f8a52'][i],{finish:'satin'})),
  ...Array.from({length:8},(_,i)=>box(R(-.76+i*.217),R(1.3+(i%2?.04:.05)),-.13,.18,i%2?.08:.1,.26,['#5f8a52','#e0a63f','#c9573f','#7fa65c','#e6d3a8','#d98a8a','#5f8a52','#e0a63f'][i],{finish:'satin'}))],
 // 팝콘이 담긴 진열 케이스 0.62 × 0.76 × 0.47
 'popcorn-case':[box(0,.05,0,.6,.1,.45,'#b8403a',{cornerRadius:.012,finish:'gloss'}),blk(0,.106,0,.58,.012,.43,'silver'),
  ...[-1,1].flatMap(sx=>[-1,1].map(sz=>blk(sx*.29,.355,sz*.21,.02,.49,.02,'#c7a45a',{finish:'paint'}))),
  pane(0,.355,.213,.56,.49,.006,'glass',{bevel:0}),...[-1,1].map(s=>blk(s*.293,.355,0,.006,.49,.4,'glass',{bevel:0})),pane(0,.355,-.213,.56,.49,.006,'#f3ead2',{finish:'satin'}),
  box(0,.66,0,.62,.12,.47,'#b8403a',{cornerRadius:.015,finish:'gloss'}),box(0,.74,0,.4,.04,.3,'#e8b84a',{finish:'satin'}),
  soft(0,.175,0,.556,.13,.41,'#efdc9c',{radius:.012,crown:.05,round:2,finish:'matte'}),
  ...[-.21,-.105,0,.105,.21].flatMap((x,i)=>[-.135,-.045,.045,.135].map((z,j)=>{const dx=((i*7+j*3)%5-2)*.012,dz=((i*3+j*5)%5-2)*.01,px=x+dx,pz=z+dz;
   return soft(R(px),R(.238+.05*(1-(px/.27)**2)*(1-(pz/.2)**2)+((i+j)%3)*.006),R(pz),.085,.06,.08,(i+j)%3?'#f6ecc4':'#f0d98f',{radius:.03,round:1,finish:'matte',rotate:[R(i*.5),R(j*.9+i*.4),R(j*.3)]});})),
  cyl(0,.575,-.02,.008,.05,'silver'),lathe(0,.43,-.02,[[0,0],[.07,0],[.09,.03],[.09,.1],[.095,.105],[.03,.125],[0,.125]],'silver')],
 // 빵과 바구니가 진열된 베이커리 선반 1.48 × 1.52 × 0.6
 'bread-display':[...[-1,1].map(s=>blk(s*.725,.745,0,.03,1.49,.56,'wood')),blk(0,.76,-.265,1.42,1.46,.018,'wood',{tone:-.07}),slab(0,1.505,0,1.48,.03,.6,'wood',{r:.008}),
  blk(0,.03,-.02,1.42,.06,.5,KICK,{finish:'matte'}),blk(0,.16,-.01,1.42,.2,.52,'wood',{tone:-.04}),
  ...[-.355,.355].flatMap(x=>[pane(x,.16,.2545,.7,.18,.016,'wood'),handle(x,.2,.2625,.14,PULL)]),
  ...[.35,.75,1.15].flatMap((y,i)=>breadShelf(y,i))],

 // 행사 상품 진열 테이블 1.4 × 1.16 × 0.8
 'promo-table':[blk(0,.03,0,1.22,.06,.62,KICK,{finish:'matte'}),blk(0,.3875,0,1.3,.655,.7,'#e6e1d6',{finish:'satin'}),surface(slab(0,.73,0,1.4,.03,.8,'wood',{r:.012})),
  pane(0,.44,.353,.5,.32,.006,'#f7f4ec',{finish:'matte'}),ext('z',rect(.53,.35,0,.44),.012,'silver',{at:.354,holes:[rect(.488,.308)],bevel:.003}),pane(0,.535,.357,.42,.08,.002,'#c9573f',{finish:'matte',bevel:0}),
  ...[-.48,-.24,0,.24,.48].flatMap((x,i)=>[box(x,.86,-.15,.2,.23,.2,['#c9573f','#e0a63f','#55708a','#6f9a5d','#c9573f'][i],{finish:'satin'}),pane(x,.86,-.049,.13,.1,.002,'#f3eee2',{finish:'matte',bevel:0})]),
  ...[-.36,-.12,.12,.36].flatMap((x,i)=>[box(x,1.0675,-.15,.2,.185,.2,['#e0a63f','#c9573f','#6f9a5d','#55708a'][i],{finish:'satin'}),pane(x,1.0675,-.049,.13,.08,.002,'#f3eee2',{finish:'matte',bevel:0})]),
  ...[-.45,-.15,.15,.45].map((x,i)=>box(x,.8,.2,.22,.11,.24,['#efe6cf','#d98a8a','#7fa8c9','#efe6cf'][i],{finish:'satin',rotate:[0,[.05,-.03,.04,-.06][i],0]})),
  ...[-.3,.3].map(x=>ext('z',rect(.1,.07,x,.779),.003,'#f7f4ec',{at:.365,bevel:0,finish:'matte',rotate:[-.3,0,0]}))],
 // 접은 옷을 올린 진열 테이블 1.4 × 1.08 × 0.8
 'clothes-table':[surface(slab(0,.715,0,1.4,.03,.8,'wood',{r:.012})),
  ...[-.62,.62].flatMap(x=>[-.33,.33].map(z=>blk(x,.35,z,.032,.7,.032,'#3b454a',{finish:'paint'}))),
  ...[-.33,.33].map(z=>blk(0,.68,z,1.21,.04,.024,'#3b454a',{finish:'paint'})),...[-.62,.62].map(x=>blk(x,.68,0,.024,.04,.63,'#3b454a',{finish:'paint'})),
  slab(0,.2,0,1.24,.022,.66,'wood',{r:.004}),
  ...foldedStack(-.45,.73,-.18,['#55708a','#7fa8c9','#cfdce2']),...foldedStack(-.05,.73,-.18,['#efe6cf','#d8c7a4','#b8956a']),
  ...foldedStack(-.45,.73,.18,['#8d6474','#c98a9a','#efd9dd']),...foldedStack(-.05,.73,.18,['#6d7f5f','#9caa7c','#dfe4d0']),
  soft(.42,.845,-.08,.3,.23,.13,'#a8734f',{radius:.03,finish:'leather'}),
  ...[-.045,-.115].map(z=>tube([[.34,.95,z],[.355,1.07,z],[.485,1.07,z],[.5,.95,z]],.007,'#7a5c43',{bend:.05,finish:'leather'})),
  ...foldedStack(-.4,.211,0,['#d8c7a4','#e6dcc6'],{w:.42,d:.4,t:.06}),...foldedStack(.1,.211,0,['#cfdce2','#b9c9d2'],{w:.42,d:.4,t:.06})],
 // 옷이 걸린 매장 행거 1.25 × 1.551 × 0.5
 'rail-clothes-loaded':[...railFrame(.608,1.529,.5),
  ...[-.5,-.375,-.25,-.125,0,.125,.25,.375,.5].flatMap((x,i)=>[...hanger(x,1.529),garment(x,1.529,i===3||i===7?.84:.56+(i%3)*.02,['#55708a','#7fa8c9','#efe6cf','#c98a9a','#8d6474','#6d7f5f','#d5a94f','#cfdce2','#b87663'][i],i===3||i===7?{flare:.03}:{})])],
 // 겨울 외투가 걸린 행거 1.49 × 1.671 × 0.59
 'rail-coats':[...railFrame(.728,1.649,.59),
  ...[-.56,-.4,-.24,-.08,.08,.24,.4,.56].flatMap((x,i)=>{const c=['#39434c','#8a6a4c','#5b6249','#c6b28f','#4a5b78','#7a4b44','#2f3a40','#9a8f80'][i];
   return [...hanger(x,1.649,.21),...(i===1||i===4||i===6?puffer(x,1.649,.72,c):coat(x,1.649,i%2?.9:.95,c))];})],
 // 옷을 입힌 마네킹 두 개 1.221 × 1.71 × 0.48
 'mannequin-dressed':[...mannequin(-.34,0,false),...mannequin(.34,.08,true)],
 // 마감재 견본 벽 선반 1.5 × 1.9 × 0.32
 'sample-wall':[blk(0,.95,-.14,1.5,1.9,.04,'#e6e1d6',{finish:'matte'}),blk(0,.03,-.01,1.44,.06,.2,KICK,{finish:'matte'}),blk(0,.24,-.0025,1.5,.36,.235,'wood'),slab(0,.431,.005,1.5,.022,.25,'wood',{r:.004}),
  ...cabinetFronts(0,.24,.115,1.5,.36,3,{drawer:true}),
  ...[.55,.97,1.39].map(y=>ext('x',[[-.12,y],[.08,y],[.08,y+.03],[.092,y+.03],[.092,y-.02],[-.12,y-.02]],1.44,'wood',{bevel:.003})),
  ...[['wood',.3,['#efe6cf','#d8c7a4','#b8956a','#8a6a4c','#5a4238','#a9906f']],['ceramic',.24,['#5a4238','#cfd5d7','#a8bcc0','#6c7a80','#e9e4da','#c9b8a0']],['fabric',.29,['#e9e4da','#c9b8a0','#9a8f80','#4a5358','#efe6cf','#d8c7a4']]]
   .flatMap(([finish,h,colors],row)=>colors.map((c,i)=>ext('z',rect(.2,h,-.6+i*.24,[.55,.97,1.39][row]+h/2*.99),.016,c,{at:R(-.111+h*.07),bevel:.002,finish,rotate:[-.14,0,0]})))],
 // 외투가 걸린 스탠드 행거 0.58 × 1.775 × 0.4
 'coat-stand-worn':[lathe(0,0,0,[[0,0],[.19,0],[.2,.012],[.17,.03],[.04,.045],[.03,.06],[0,.06]],'#39464d',{finish:'paint'}),cyl(0,.89,0,.02,1.66,'wood',{sides:12}),
  ...[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>tube([[0,1.55,0],[dx*.1,1.58,dz*.1],[dx*.135,1.645,dz*.135]],.011,'wood',{bend:.05})),
  // 외투 두 벌 — 행거의 외투(coat)와 같은 모양을 고리에 걸리는 폭으로 좁혀 양쪽 고리에 건다
  ...coat(.16,1.69,.72,'#55708a',{face:'z',at:.03,half:.092,sleeve:.048,arm:.56,neck:.05,t:.14}),
  ...coat(-.15,1.68,.66,'#a57f66',{face:'z',at:-.04,half:.088,sleeve:.047,arm:.52,neck:.05,t:.13}),
  lathe(-.01,1.705,.01,[[0,0],[.13,0],[.135,.006],[.075,.012],[.07,.055],[.05,.07],[0,.07]],'#4a4440',{...TEXTILE,rotate:[.08,0,.1]})],
 // 음료 진열 선반 1.64 × 1.855 × 0.48
 'drinks-shelf':[blk(0,.05,-.03,1.6,.1,.36,KICK,{finish:'matte'}),blk(0,.5,-.015,1.6,.8,.41,'wood'),...cabinetFronts(0,.5,.19,1.6,.8,4),surface(blk(0,.92,0,1.64,.04,.48,'stone')),
  blk(0,1.37,-.228,1.6,.86,.02,'wood',{tone:-.3}),
  ...[1.3,1.65].flatMap(y=>[blk(0,y,-.095,1.6,.03,.25,'wood'),...[-.6,.6].map(x=>ext('x',[[-.218,y-.015],[.0,y-.015],[-.218,y-.14]],.012,DARK,{at:x,finish:'paint'}))]),
  ...[-.68,-.51,-.34,-.17,0,.17,.34,.51,.68].map((x,i)=>cyl(x,i%4===1?1.4:1.37,-.1,.03,i%4===1?.17:.11,i%3?'#f2eee3':'#b8703f',{top:1.3,sides:12,finish:'matte'})),
  ...[-.64,-.46,-.28,-.1,.08,.26,.44,.62].map((x,i)=>bottle(x,1.665,-.1,.032,.19,['#5f8a52','#a8734f','#c7a45a','#55708a'][i%4])),
  ...[-.55,-.35].flatMap(x=>[cyl(x,1.0,.02,.06,.12,'#4a3326',{sides:16,finish:'matte'}),cyl(x,1.03,.02,.07,.18,'glass',{sides:20}),cyl(x,1.13,.02,.072,.02,'silver',{sides:20})]),
  blk(.48,1.05,-.02,.17,.22,.24,'#2f3a40',{finish:'satin'}),blk(.48,.975,.13,.13,.012,.07,'#2f3a40',{finish:'satin'}),cyl(.48,1.185,-.04,.045,.05,'#4a3326',{top:1.5,sides:16,finish:'matte'}),cyl(.48,1.22,-.04,.05,.12,'glass',{top:1.5,sides:16})],
 // 색 뚜껑 분리수거함 1.07 × 0.852 × 0.372
 'sorting-bins':[-.36,0,.36].flatMap((x,i)=>{const c=['#3f78a0','#4e9462','#dba23e'][i],hole={at:.85,finish:'matte',bevel:0};
  return [blk(x,.02,0,.3,.04,.32,'#3a4145',{finish:'matte'}),soft(x,.378,0,.34,.676,.36,'#e6e9e7',{radius:.02,round:2,finish:'satin'}),soft(x,.784,0,.352,.128,.372,c,{radius:.028,round:2,finish:'satin'}),
   i===0?cyl(x,.85,0,.085,.004,'#20282c',{sides:24,finish:'matte'}):ext('y',i===1?roundRect(.25,.06,.025,x,0):roundRect(.17,.17,.025,x,0),.004,'#20282c',hole),
   pane(x,.47,.1815,.15,.15,.004,c,{finish:'satin'}),pane(x,.47,.184,.085,.085,.002,'#f4f6f5',{finish:'matte',bevel:0})];}),

 // 창이 있는 생산 장비 1.5 × 1.953 × 0.976
 'machine-cell':[blk(0,.06,0,1.44,.12,.89,TRIM,PAINT),blk(0,.36,0,1.5,.48,.95,CELL,PAINT),pane(-.225,.36,.4765,.96,.4,.003,CELL,{...PAINT,tone:-.07}),pane(.52,.3,.4765,.32,.22,.003,'grille',{bevel:0}),
  blk(.525,1.15,0,.45,1.1,.95,CELL,PAINT),blk(-.225,1.15,-.455,1.05,1.1,.04,CELL,PAINT),blk(-.73,1.15,0,.04,1.1,.87,CELL,PAINT),blk(-.205,1.68,0,1.01,.04,.87,CELL,PAINT),
  ext('z',rect(1.05,1.1,-.225,1.15),.04,CELL,{at:.455,holes:[roundRect(.8,.6,.03,.025,-.07)],...PAINT,bevel:.003}),
  ext('z',roundRect(.9,.7,.05,-.2,1.08),.012,'#4d6570',{at:.479,holes:[roundRect(.8,.6,.03)],...PAINT,bevel:.003}),pane(-.2,1.08,.458,.84,.64,.006,'glass',{bevel:0}),
  blk(-.2,.66,0,.62,.12,.5,'#8b979c',PAINT),blk(-.2,.75,0,.3,.06,.24,'silver'),blk(-.2,1.42,-.12,.22,.48,.22,TRIM,PAINT),cyl(-.2,1.11,-.12,.045,.14,'silver',{sides:16}),cyl(-.2,1.0,-.12,.012,.08,'silver',{sides:8}),
  blk(-.2,1.65,.38,.7,.02,.05,'light'),handle(-.695,1.08,.475,.36,{vertical:true}),
  blk(.52,1.14,.486,.28,.52,.022,'#4d5b63',PAINT),pane(.52,1.27,.4985,.21,.15,.003,'#8fc0da',{finish:'glow',bevel:0}),pane(.52,1.08,.4985,.2,.14,.003,'#39444b',{bevel:0,finish:'matte'}),
  cyl(.6,.94,.502,.02,.012,'#c9573f',{rotate:FACE,sides:14}),cyl(.45,.94,.5,.014,.008,'#6f9a5d',{rotate:FACE,sides:12}),
  cyl(-.35,1.74,-.2,.08,.08,'#cfd8da',{sides:20,...PAINT}),cyl(.6,1.725,-.3,.012,.05,'silver',{sides:10}),
  ...['#6f9a5d','#e0a63f','#c9573f'].map((c,i)=>cyl(.6,1.7825+i*.065,-.3,.034,.065,c,{sides:16,finish:'glow'})),cyl(.6,1.949,-.3,.036,.008,'#39444b',{sides:16})],
 // 부품 판이 지나가는 컨베이어 2.4 × 0.939 × 0.61
 'conveyor-parts':[...[-.29,.29].map(z=>blk(0,.885,z,2.4,.1,.03,'silver')),ext('z',roundRect(2.36,.07,.035,0,.865),.5,'#2e3438',{at:0,bevel:0,finish:'rubber'}),
  ...[-1.08,0,1.08].flatMap(x=>[...[-.255,.255].flatMap(z=>[blk(x,.4275,z,.045,.815,.045,'silver'),cyl(x,.01,z,.035,.02,DARK,{sides:12})]),blk(x,.3,0,.035,.035,.465,'silver')]),
  blk(0,.298,0,2.2,.03,.03,'silver'),
  blk(.96,.74,.17,.2,.15,.15,'#4d6570',{finish:'paint'}),cyl(.78,.74,.17,.06,.2,'#55708a',{rotate:[0,0,Math.PI/2],sides:16,finish:'paint'}),
  blk(-.7,.77,.262,.11,.13,.07,'#e0a63f',{finish:'paint'}),cyl(-.7,.79,.299,.02,.01,'#c9573f',{rotate:FACE,sides:12}),
  ...[-.92,-.31,.31,.92].flatMap((x,i)=>[surface(blk(x,.915,0,.4,.03,.38,'#cfd8da',{finish:'satin'})),blk(x,.934,0,.32,.008,.3,'#3f7d57',{finish:'satin'}),
   blk(x-.07+(i%2)*.03,.943,-.06,.08,.01,.08,'#26312d'),blk(x+.07,.9425,.07-(i%2)*.03,.05,.009,.045,'#26312d'),cyl(x+.09,.945,-.08,.014,.014,'#c7a45a',{sides:10}),blk(x-.08,.9435,.11,.1,.011,.022,'#e6e1d6')])],
 // 환자 감시 장비 카트 0.66 × 1.44 × 0.56
 'anesthesia-cart':[...[-.24,.24].flatMap(x=>[-.2,.2].flatMap(z=>castor(x,z,{r:.035}))),blk(0,.106,0,.62,.04,.52,TEAL,PAINT),
  blk(-.06,.52,.0125,.5,.79,.445,CART,PAINT),...cabinetFronts(-.06,.52,.235,.46,.7,1,{rows:3,material:'#c9d6d9'}),slab(0,.94,0,.66,.05,.56,TEAL,{r:.02,...PAINT}),
  blk(0,1.2025,-.215,.5,.475,.06,CART,PAINT),box(-.06,1.24,-.16,.44,.34,.05,'#2e3438',{cornerRadius:.012,finish:'satin'}),pane(-.06,1.24,-.1335,.39,.29,.003,'#153a44',{finish:'gloss',bevel:0}),
  trace(-.06,1.325,-.131,'#6fd08a'),trace(-.06,1.24,-.131,'#e0a63f',-1),trace(-.06,1.155,-.131,'#7fc4e8'),
  cyl(.23,1.04,.06,.048,.15,'#f3f0e6',{sides:16,finish:'matte'}),cyl(.23,1.065,.06,.055,.2,'glass',{sides:20}),cyl(.23,1.175,.06,.058,.02,TEAL,{sides:20,...PAINT}),
  ...[.04,.09].map(z=>tube([[.23,1.185,z],[.23,1.27,z+.04],[.3,1.2,z+.13],[.3,1.0,z+.15]],.013,'#cfd8da',{bend:.06,finish:'satin'})),
  ...[[-.085,'#6d8f6a'],[.04,'#7f93a8']].map(([z,c])=>lathe(.255,.126,z,[[.05,0],[.05,.5],[.022,.58],[.022,.63],[0,.63]],c,PAINT)),blk(.252,.5,-.0225,.106,.03,.235,TEAL,PAINT),
  tube([[-.315,.965,-.18],[-.315,.995,-.18],[-.315,.995,.2],[-.315,.965,.2]],.007,'silver',{bend:.02})],
 // 저온 창고 냉각기 1.5 × 0.48 × 0.467 — 벽 위쪽에 다는 것이라 원점이 밑면
 'unit-cooler':[blk(0,.015,-.02,1.46,.03,.4,'#cfd8da',PAINT),ext('x',COOLER,1.46,CELL,{...PAINT,bevel:.003}),...[-1,1].map(s=>ext('x',COOLER,.02,'#d5dcde',{at:s*.74,...PAINT,bevel:.003})),
  ...coolerFan(-.38,.2325,.2),...coolerFan(.38,.2325,.2),pane(0,.2325,.2015,.12,.18,.003,'grille',{bevel:0})],
 // 에스프레소 머신 0.62 × 0.44 × 0.54 — 카운터에 올려놓는 것이라 원점이 밑면
 'coffee-machine':[...[-.25,.25].flatMap(x=>[-.22,.15].map(z=>cyl(x,.01,z,.022,.02,DARK,{sides:10}))),
  ext('x',ESPRESSO,.56,'silver',{bevel:.004}),...[-1,1].map(s=>ext('x',ESPRESSO_SIDE,.03,'#2f3a40',{at:s*.295,bevel:.006,finish:'satin'})),blk(0,.074,.135,.54,.008,.12,'grille',{bevel:0}),
  ...[-.15,.15].flatMap(x=>[cyl(x,.235,.105,.036,.03,'silver',{sides:16}),cyl(x,.2,.105,.042,.04,'#20282c',{sides:16,finish:'satin'}),tube([[x,.2,.14],[x,.186,.266]],.012,'#20282c',{finish:'rubber'}),
   cyl(x,.108,.105,.026,.06,CUP,{top:1.25,sides:14,finish:'ceramic'})]),
  ...[-.25,.25].map(x=>tube([[x,.25,.1],[x,.225,.15],[x,.11,.165]],.006,'silver',{...CHROME,bend:.03})),
  ...[-.15,.15].map(x=>pane(x,.31,.1415,.1,.032,.003,'#20282c',{bevel:0,finish:'satin'})),cyl(0,.31,.143,.024,.006,'#f4f4f0',{rotate:FACE,sides:16}),
  tube([[-.25,.385,-.24],[.25,.385,-.24],[.25,.385,.1],[-.25,.385,.1]],.005,'silver',{closed:true,bend:.02}),...[[-.25,-.24],[.25,-.24],[.25,.1],[-.25,.1]].map(([x,z])=>cyl(x,.3725,z,.004,.025,'silver',{sides:8})),
  ...[-.18,-.06,.06,.18].map(x=>cyl(x,.3975,-.07,.034,.075,CUP,{top:.78,sides:14,finish:'ceramic'}))],
};
// 계산으로 나온 좌표의 소수 꼬리를 다듬는다
for(const parts of Object.values(MODELS))for(const p of parts){p.position=p.position.map(R);p.size=p.size.map(R);if(p.rotate)p.rotate=p.rotate.map(R);}
