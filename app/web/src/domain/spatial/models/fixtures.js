// 공간 비품 · 구획 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

const R3=n=>Math.round(n*1e3)/1e3,R5=n=>Math.round(n*1e5)/1e5,PI=Math.PI;
const rnd=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
/** 부품 묶음을 통째로 옮긴다 */
const move=(parts,dx,dy,dz)=>parts.map(p=>({...p,position:[R5(p.position[0]+dx),R5(p.position[1]+dy),R5(p.position[2]+dz)]}));

// ── 식물 ──
const half=h=>[...h,...h.slice(0,-1).reverse().map(([u,v])=>[-u,v])];
const OVATE=half([[.2,0],[.64,.08],[.93,.27],[1,.48],[.86,.72],[.5,.9],[.16,.98],[0,1]]),LANCE=half([[.3,0],[.8,.14],[1,.4],[.82,.7],[.42,.9],[0,1]]);
const TONES=[-.22,0,.12,-.1,0];
/** 끝이 뾰족한 납작한 잎 — 잎 모양(shape)을 얇게 밀어 낸 것이라 구로 만든 잎보다 훨씬 가볍다. (x, y, z) 는 잎자루가 붙은 곳, dir 방위(도), tilt 처지는 각(도, 음수면 선다), roll 잎맥을 축으로 비튼 각(도) */
function blade(x,y,z,length,width,dir,tilt=25,{shape=OVATE,roll=0,thick=.005,tone}={}){
  const a=dir*PI/180,t=tilt*PI/180,r=roll*PI/180,rotate=aim(dir,tilt);
  if(roll)rotate[2]=R5(Math.atan2(Math.sin(r)*Math.cos(a)-Math.cos(r)*Math.sin(a)*Math.sin(t),Math.cos(r)*Math.cos(a)+Math.sin(r)*Math.sin(a)*Math.sin(t)));
  return {shape:'extrude',position:[R3(x+Math.sin(a)*Math.cos(t)*length/2),R3(y-Math.sin(t)*length/2),R3(z+Math.cos(a)*Math.cos(t)*length/2)],size:[R3(width),thick,R3(length)],
    profile:shape.map(([u,v])=>[R3(u*width/2),R3((v-.5)*length)]),axis:'y',depth:thick,material:'leaf',rotate,...(tone?{tone}:{})};
}
/** 잎끝이 한계(limit: {r} 가운데에서의 거리 · {x, z} 좌우 · 앞뒤)를 넘지 않는 잎 길이 */
function clip(x,z,dir,tilt,length,{r,x:X,z:Z}){
  const a=dir*PI/180,c=Math.cos(tilt*PI/180),hx=Math.sin(a)*c,hz=Math.cos(a)*c,q=hx*hx+hz*hz,b=x*hx+z*hz;let L=length;
  if(r&&q>1e-6)L=Math.min(L,(-b+Math.sqrt(Math.max(0,b*b-q*(x*x+z*z-r*r))))/q);
  if(X&&Math.abs(hx)>1e-6)L=Math.min(L,(X-x*Math.sign(hx))/Math.abs(hx));
  if(Z&&Math.abs(hz)>1e-6)L=Math.min(L,(Z-z*Math.sign(hz))/Math.abs(hz));
  return Math.max(.05,L);
}
/** 잎자루 자리(spots)마다 방위를 137.5° 씩 돌려 가며 낸 잎 — 처음 잎은 tilt[0] 만큼 처지고 끝으로 갈수록 tilt[1] 로 선다 */
function leaves(spots,{len=.26,wid=.14,seed=1,turn=0,tilt=[40,-55],shrink=.3,shape=OVATE,limit={r:.34},twist=18,curve=1.4}={}){
  const rand=rnd(seed),n=spots.length;
  return spots.map(([x,y,z],i)=>{const k=n>1?i/(n-1):0,dir=turn+i*137.5+(rand()-.5)*24,lean=tilt[0]+(tilt[1]-tilt[0])*k**curve+(rand()-.5)*10;
    const L=clip(x,z,dir,lean,len*(1-shrink*k)*(.9+rand()*.2),limit),W=Math.min(L*.64,wid*(1-shrink*k)*(.9+rand()*.2));
    return blade(R3(x),R3(y),R3(z),R3(L),R3(W),R3(dir),R3(lean),{shape,roll:R3((rand()-.5)*2*twist),tone:TONES[Math.floor(rand()*TONES.length)]});});
}
/** 꺾은선 pts 위의 t(0~1) 지점 */
const along=(pts,t)=>{const seg=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1],p[2]-pts[i][2]));let d=t*seg.reduce((a,b)=>a+b,0);
  for(let i=0;i<seg.length;i++){if(d<=seg[i]||i===seg.length-1){const k=Math.min(1,d/seg[i]);return pts[i].map((n,j)=>n+(pts[i+1][j]-n)*k);}d-=seg[i];}};
/** 줄기 하나와 그 둘레에 나선으로 돌려 난 잎 — from 은 잎이 나기 시작하는 높이(줄기 길이의 비율) */
const stalk=(pts,r,{n=10,from=.3,stem='#6a5139',...o}={})=>[tube(pts,r,stem,{finish:'matte',bend:.3}),...leaves(Array.from({length:n},(_,i)=>along(pts,from+(1-from)*(n>1?i/(n-1):0))),o)];
/** 한 자리에서 사방으로 뻗는 긴 잎 다발 — 바깥 잎은 늘어지고 속잎은 선다 */
const rosette=(x,y,z,{n=12,rise=.05,...o}={})=>leaves(Array.from({length:n},(_,i)=>[x,y+rise*(n>1?i/(n-1):0),z]),{len:.36,wid:.06,tilt:[52,-74],shrink:.2,shape:LANCE,curve:1,twist:8,...o});

// ── 수납 · 카운터 ──
const DARK='#2b3134',PLINTH='#3d4447',PINE='#c8a877';
/** 문 · 서랍 앞판 — fronts() 처럼 틈을 두고 붙이되 모서리를 굴리지 않아 가볍다. z 는 앞판이 붙는 몸통 면, face 는 그 면이 보는 쪽(1 앞 · -1 뒤). 하부장이라 문 손잡이는 문 위쪽에 단다 */
function panels(x,y,z,w,h,{cols=1,rows=1,gap=.004,t=.018,material='body',kind='door',handles='bar',face=1,tone,finish}={}){
  const zc=R3(z+face*(.002+t/2)),out=[box(x,y,z,R3(w-.004),R3(h-.004),.004,DARK,{finish:'matte'})],cw=(w-gap*(cols+1))/cols,ch=(h-gap*(rows+1))/rows,more={...(tone?{tone}:{}),...(finish?{finish}:{})};
  for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
    const cx=R3(x-w/2+gap+cw/2+c*(cw+gap)),cy=R3(y-h/2+gap+ch/2+r*(ch+gap)),zf=R3(zc+face*t/2);out.push(box(cx,cy,zc,R3(cw),R3(ch),t,material,more));
    if(handles!=='bar')continue;
    if(kind==='drawer')out.push(handle(cx,R3(cy+ch/2-.045),zf,R3(Math.min(.16,cw*.4)),{out:face*.022}));
    else{const length=Math.min(.16,ch*.3);out.push(handle(R3(cx+(cols>1&&c%2?-1:1)*(cw/2-.035)),R3(cy+ch/2-.05-length/2),zf,R3(length),{vertical:true,out:face*.022}));}
  }
  return out;
}

// ── 칸막이 · 보드 ──
/** 주름 잡힌 천 한 폭 — 평면의 두 점 a, b([x, z]) 사이에 y0~y1 높이로 드리운다(가림막). 물결 모양 띠를 위로 밀어 낸 것 */
function drape(a,b,y0,y1,material='linen',{inset=.02,t=.005,folds=6,wave=.009}={}){
  const dx=b[0]-a[0],dz=b[1]-a[1],W=Math.hypot(dx,dz)-inset*2,n=folds*8,line=Array.from({length:n+1},(_,i)=>[R3(-W/2+W*i/n),Math.sin(i/n*folds*2*PI)*wave]);
  return ext('y',[...line.map(([x,z])=>[x,R5(z+t/2)]),...line.slice().reverse().map(([x,z])=>[x,R5(z-t/2)])],R3(y1-y0),material,{position:[R3((a[0]+b[0])/2),R3((y0+y1)/2),R3((a[1]+b[1])/2)],rotate:[0,R5(Math.atan2(-dz,dx)),0]});
}
/** 테 — 굴대가 x 쪽인 둥근 관(바퀴의 타이어 · 손잡이 테) */
const hoop=(x,y,z,r,thick,material,{n=16,...o}={})=>tube(arc(0,0,r,0,360,n).slice(0,-1).map(([a,b])=>[x,R3(y+b),R3(z+a)]),thick,material,{closed:true,bend:r,...o});

export const MODELS={
 // 실내 수목 0.7 × 1.5 × 0.7
 'plant':[lathe(0,0,0,[[0,0],[.15,0],[.17,.02],[.21,.34],[.225,.36],[.2,.36],[.19,.33],[0,.33]],'pot'),cyl(0,.335,0,.19,.01,'#4a3a2c',{finish:'matte'}),
  ...stalk([[0,.33,0],[.02,.7,.02],[-.02,1.05,-.01],[0,1.295,0]],.016,{n:17,from:.16,len:.32,wid:.18,seed:7,tilt:[30,-62],limit:{r:.352}}),
  ...stalk([[.06,.33,.03],[.16,.68,.09],[.19,1.14,.13]],.012,{n:13,from:.2,len:.3,wid:.17,seed:21,turn:40,tilt:[30,-58],limit:{r:.352}}),
  ...stalk([[-.05,.33,-.05],[-.14,.68,-.13],[-.16,1.22,-.19]],.012,{n:14,from:.18,len:.3,wid:.17,seed:33,turn:200,tilt:[30,-58],limit:{r:.352}}),
  ...stalk([[-.02,.33,.07],[-.06,.62,.17],[-.09,.95,.21]],.011,{n:9,from:.25,len:.28,wid:.16,seed:52,turn:300,tilt:[30,-55],limit:{r:.352}})],
 // 대형 로비 화분 0.65 × 1.7 × 0.65
 'planter-tall':[lathe(0,0,0,[[0,0],[.15,0],[.165,.015],[.215,.66],[.225,.68],[.2,.68],[.192,.65],[0,.65]],'pot'),cyl(0,.655,0,.19,.01,'#4a3a2c',{finish:'matte'}),
  tube([[0,.65,-.02],[.01,1.0,-.03],[-.01,1.345,-.02]],.02,'#7b6a53',{finish:'matte',bend:.3}),...rosette(-.01,1.325,-.02,{n:18,len:.4,seed:5,limit:{r:.323}}),
  tube([[.06,.65,.05],[.1,.9,.08],[.13,1.1,.1]],.018,'#7b6a53',{finish:'matte',bend:.3}),...rosette(.13,1.08,.1,{n:16,len:.36,seed:11,turn:60,limit:{r:.323}}),
  tube([[-.07,.65,.04],[-.11,.8,.06],[-.14,.9,.08]],.017,'#7b6a53',{finish:'matte',bend:.3}),...rosette(-.14,.88,.08,{n:14,len:.34,seed:17,turn:150,limit:{r:.323}})],
 // 식재형 공간 구획 화분 1.2 × 1.1 × 0.4
 'planter-divider':[box(0,.03,0,1.12,.06,.32,'#33393c'),box(0,.28,0,1.18,.44,.38,'wood',{tone:-.3}),...[.133,.28,.427].map(y=>box(0,y,0,1.2,.141,.4,'wood')),
  slab(0,.515,0,1.2,.03,.4,'wood',{r:.008,tone:-.08,holes:[roundRect(1.1,.3,.01)]}),box(0,.5,0,1.11,.02,.31,'#4a3a2c',{finish:'matte'}),
  ...[-.46,-.23,0,.23,.46].flatMap((x,i)=>leaves(Array.from({length:8},(_,j)=>[x+Math.sin(j*2.4)*.05,.5,Math.cos(j*2.4)*.05]),{len:.47,wid:.085,seed:40+i*7,turn:i*50,tilt:[-64,-88],shrink:-.16,shape:LANCE,limit:{x:.585,z:.185},curve:1,twist:30}))],
 // 라운지 플로어 램프 0.5 × 1.65 × 0.5
 'floorlamp':[lathe(0,0,0,[[0,0],[.175,0],[.18,.006],[.18,.016],[.16,.026],[.03,.032],[.016,.05],[0,.05]],'metal'),cyl(0,.83,0,.011,1.58,'metal'),
  lathe(0,0,0,[[.25,1.3],[.215,1.62],[.211,1.62],[.246,1.3],[.25,1.3]],'linen'),lathe(0,0,0,[[.209,1.617],[.244,1.303]],'light'),
  ...[0,1,2].map(i=>tube([[0,1.6,0],[R3(Math.sin(i*2.094)*.212),1.612,R3(Math.cos(i*2.094)*.212)]],.003,'metal')),
  cyl(0,1.4,0,.02,.07,'metal'),ball(0,1.48,0,.045,.06,.045,'light'),ball(0,1.635,0,.015,.015,.015,'metal')],
 // 펜던트 조명 0.5 × 0.65 × 0.5
 'pendant':[cyl(0,.64,0,.05,.02,'body'),cyl(0,.44,0,.004,.38,'black'),cyl(0,.225,0,.028,.06,'metal'),
  lathe(0,0,0,[[0,.012],[.238,.012],[.238,0],[.25,0],...arc(0,0,.25,6,82,7).map(([r,y])=>[r,y*.8]),[0,.2]],'body',{finish:'matte'}),cyl(0,.007,0,.236,.012,'light')],
 // 분리수거함 0.3 × 0.55 × 0.3
 'wastebin':[cyl(0,.012,0,.138,.024,'black'),lathe(0,0,0,[[0,.02],[.133,.02],[.135,.03],[.135,.5],[0,.5]],'silver'),
  lathe(0,0,0,[[0,.5],[.15,.5],[.15,.522],[.13,.54],[.06,.55],[0,.55]],'black'),box(0,.03,.139,.07,.012,.03,'black')],
 // 차단 볼라드 0.2 × 0.85 × 0.2
 'bollard':[lathe(0,0,0,[[0,0],[.1,0],[.1,.012],[.085,.016],[.076,.03],[.076,.77],[0,.77]],'metal'),cyl(0,.66,0,.078,.07,'#e9e6dc',{finish:'gloss'}),
  lathe(0,0,0,[[0,.77],[.076,.77],[.074,.8],[.058,.832],[.03,.847],[0,.85]],'body')],
 // 벨트형 대기열 차단봉 0.35 × 1 × 0.35
 'queue-post':[lathe(0,0,0,[[0,0],[.17,0],[.175,.006],[.175,.016],[.16,.03],[.05,.05],[.032,.07],[0,.07]],'metal'),cyl(0,.48,0,.025,.84,'silver'),
  cyl(0,.945,0,.036,.09,'black'),lathe(0,0,0,[[0,.99],[.036,.99],[.03,.998],[0,1]],'black'),box(0,.945,.035,.014,.05,.006,'#2e4a66')],
 // 서비스 카운터 2.4 × 1.05 × 0.75
 'counter':[box(0,.05,.01,2.3,.1,.56,PLINTH),...[-.79,.79].map(x=>box(x,.545,.01,.78,.89,.68,'wood',{tone:-.06})),box(0,.545,.16,.8,.89,.38,'wood',{tone:-.06}),
  box(0,.11,-.18,.8,.02,.3,'wood',{tone:-.06}),box(0,.56,-.18,.8,.018,.3,'wood',{tone:-.06}),
  ...panels(0,.545,.35,2.36,.88,{cols:4,handles:'none',material:'wood'}),
  ...panels(-.79,.545,-.33,.78,.88,{cols:2,face:-1}),...panels(.79,.545,-.33,.78,.88,{rows:3,kind:'drawer',face:-1}),
  box(0,1,.01,2.3,.02,.64,DARK),slab(0,1.03,0,2.4,.04,.75,'stone',{r:.008,bevel:.004})],
 // 키친 아일랜드 2.5 × 0.9 × 1.1
 'island':[box(0,.05,0,2.34,.1,.92,PLINTH),box(0,.47,0,2.44,.74,1,'wood',{tone:-.06}),
  ...panels(-.82,.47,.5,.8,.73,{rows:3,kind:'drawer'}),...panels(0,.47,.5,.84,.73,{cols:2}),...panels(.82,.47,.5,.8,.73,{rows:3,kind:'drawer'}),
  ...panels(0,.47,-.5,2.44,.73,{cols:3,handles:'none',material:'wood',face:-1}),
  box(0,.85,0,2.36,.02,.96,DARK),slab(0,.88,0,2.5,.04,1.1,'stone',{r:.012,bevel:.005})],
 // 리셉션 데스크 2.8 × 1.1 × 0.8
 'reception':[box(0,.04,.31,2.66,.08,.06,PLINTH),box(0,.555,.33,2.72,.95,.08,'wood',{tone:-.06}),...panels(0,.555,.37,2.72,.94,{cols:5,handles:'none',material:'wood'}),
  box(0,.62,.391,1.628,.03,.006,'silver'),...[-1.38,1.38].map(x=>box(x,.515,0,.04,1.03,.78,'wood')),
  ...[-.99,.99].flatMap(x=>[box(x,.04,-.0275,.68,.08,.575,PLINTH),box(x,.555,-.0275,.74,.95,.635,'wood',{tone:-.06})]),
  ...panels(-.99,.555,-.345,.74,.94,{cols:2,face:-1}),...panels(.99,.555,-.345,.74,.94,{rows:4,kind:'drawer',face:-1}),
  box(0,.72,-.0275,1.24,.025,.635,'wood'),box(0,1.035,0,2.7,.01,.74,DARK),slab(0,1.07,0,2.8,.06,.8,'stone',{r:.01,bevel:.005})],
 // 싱크 수납장 1.6 × 0.9 × 0.65
 'sink':[box(0,.05,-.01,1.5,.1,.5,PLINTH),...[-.775,.775].map(x=>box(x,.407,-.0125,.018,.614,.585,'wood',{tone:-.06})),box(0,.407,-.296,1.532,.614,.018,'wood',{tone:-.06}),box(0,.109,-.0125,1.532,.018,.55,'wood',{tone:-.06}),
  ...panels(0,.407,.28,1.568,.606,{cols:4}),
  box(-.2,.575,-.02,.7,.01,.36,'silver'),...[-.205,.165].map(z=>box(-.2,.645,z,.72,.15,.01,'silver')),...[-.555,.155].map(x=>box(x,.645,-.02,.01,.15,.36,'silver')),cyl(-.2,.582,-.02,.022,.004,'metal'),
  surface(slab(0,.7365,0,1.6,.045,.65,'stone',{r:.008,bevel:.004,holes:[roundRect(.7,.36,.05,-.2,-.02)]})),
  tube([[-.2,.76,-.262],[-.2,.888,-.262],[-.2,.888,-.1],[-.2,.85,-.1]],.012,'silver',{finish:'chrome',bend:.045}),cyl(-.2,.768,-.262,.022,.018,'silver',{finish:'chrome'}),box(-.166,.79,-.262,.06,.01,.014,'silver',{finish:'chrome'})],
 // 비전동 강연대 0.65 × 1.1 × 0.5
 'lectern-wood':[box(0,.02,0,.46,.04,.34,PLINTH),box(0,.548,.18,.5,1.016,.02,'wood'),...[-.241,.241].map(x=>ext('x',[[-.19,.04],[.17,.04],[.17,1.053],[-.19,.956]],.018,'wood',{at:x})),
  box(0,.05,-.01,.464,.02,.36,'wood',{tone:-.06}),box(0,.6,-.01,.464,.018,.36,'wood',{tone:-.06}),
  ext('x',[[-.25,.937],[.245,1.07],[.245,1.1],[-.25,.967]],.65,'wood',{bevel:.004}),ext('x',[[-.25,.967],[-.235,.971],[-.235,.989],[-.25,.985]],.5,'wood',{tone:-.1})],
 // 3구 분리수거 가구 1.05 × 0.82 × 0.4
 'waste-sort':[box(0,.03,-.01,.99,.06,.3,PLINTH),box(0,.42,-.0125,1.05,.72,.355,'body'),...panels(0,.42,.165,1.05,.71,{cols:3,material:'wood'}),
  slab(0,.79,-.004,1.05,.02,.392,'body',{r:.008,holes:[-.35,0,.35].map(x=>oval(.085,.085,x,.004,20))}),
  ...[-.35,0,.35].flatMap((x,i)=>[cyl(x,.7815,0,.0845,.005,'#15191b',{finish:'matte'}),lathe(x,0,0,[[.083,.8],[.106,.8],[.106,.812],[.099,.82],[.09,.82],[.083,.812],[.083,.8]],['#5b7f95','#c2a352','#6f8f6a'][i])])],
 // 공연 · 강의 단상 4 × 0.35 × 1.8
 'stage':[box(0,.01,-.059,3.92,.02,1.602,DARK),box(0,.17,-.059,3.96,.3,1.642,'wood',{tone:-.22}),...[-1.5,-.5,.5,1.5].map(x=>slab(x,.335,-.059,.996,.03,1.682,'wood',{r:.004})),
  box(0,.335,.781,4,.026,.006,'silver'),box(0,.019,.8,3.88,.038,.2,'metal',{cornerRadius:.012})],
 // 교실용 낮은 발표 단상 1.8 × 0.12 × 0.75
 'stage-teaching':[box(0,.045,0,1.74,.09,.69,'wood',{tone:-.3}),slab(0,.105,0,1.8,.03,.75,'wood',{r:.006}),box(0,.106,.3745,1.796,.026,.005,'silver')],
 // 전시용 독립 좌대 0.65 × 0.9 × 0.65
 'display-plinth':[box(0,.02,0,.6,.04,.6,PLINTH),box(0,.46,0,.65,.84,.65,'body',{finish:'matte'}),box(0,.882,0,.63,.006,.63,DARK),slab(0,.8925,0,.65,.015,.65,'body',{r:.004,finish:'matte'})],
 // 상품 단차 진열대 1.2 × 0.8 × 0.8
 'display-tier':[box(-.3015,.02,0,.557,.04,.76,PLINTH),box(-.3015,.2145,0,.597,.349,.8,'wood'),box(-.3015,.3915,0,.577,.005,.78,DARK),slab(-.3015,.4065,0,.597,.025,.8,'wood',{r:.004,tone:.1}),
  box(.3015,.02,0,.557,.04,.76,PLINTH),box(.3015,.405,0,.597,.73,.8,'wood'),box(.3015,.7725,0,.577,.005,.78,DARK),slab(.3015,.7875,0,.597,.025,.8,'wood',{r:.004,tone:.1})],
 // 물류용 목재 팔레트 1.1 × 0.15 × 1.1
 'pallet-wood':[...[-.5,0,.5].map((x,i)=>box(x,.011,0,.1,.022,1.1,PINE,{finish:'wood',tone:[-.06,.03,-.02][i]})),
  ...[-.5,0,.5].flatMap((x,i)=>[-.5,0,.5].map((z,j)=>box(x,.061,z,.1,.078,z?.1:.145,PINE,{finish:'wood',tone:[-.1,-.04,-.12][(i+j)%3]}))),
  ...[-.5,0,.5].map((z,i)=>box(0,.111,z,1.1,.022,.1,PINE,{finish:'wood',tone:[.02,-.05,0][i]})),
  ...[0,-.08,.05,-.03,.07,-.06,.02].map((tone,i)=>box(R3(-.49+i*.98/6),.136,0,.12,.028,1.1,PINE,{finish:'wood',...(tone?{tone}:{})}))],
 // 이동식 파티션 1.5 × 1.4 × 0.4
 'partition':[tube([[-.738,.148,0],[.738,.148,0],[.738,1.388,0],[-.738,1.388,0]],.012,'silver',{closed:true,bend:.03}),soft(0,.768,0,1.452,1.216,.034,'fabric',{radius:.012}),
  ...[-.6,.6].flatMap(x=>[box(x,.079,0,.05,.022,.4,'metal'),cyl(x,.113,0,.011,.046,'metal'),...castor(x,-.17),...castor(x,.17)])],
 // 낮은 업무 파티션 1.2 × 1.2 × 0.35
 'partition-low':[soft(0,.67,0,1.172,1.03,.03,'fabric',{radius:.01}),box(0,1.192,0,1.2,.016,.036,'silver'),box(0,.148,0,1.172,.016,.036,'silver'),...[-.593,.593].map(x=>box(x,.662,0,.014,1.044,.036,'silver')),
  ...[-.495,.495].flatMap(x=>[ext('x',[[-.175,0],[.175,0],[.175,.012],[.03,.05],[-.03,.05],[-.175,.012]],.05,'metal',{at:x}),box(x,.095,0,.03,.09,.02,'metal')])],
 // 높은 흡음 칸막이 1.2 × 1.8 × 0.4
 'partition-acoustic':[...[-.48,-.24,0,.24,.48].map(x=>soft(x,.965,0,.24,1.67,.046,'fabric',{radius:.018})),
  ...[-.47,.47].map(x=>ext('x',[[-.2,0],[.2,0],[.2,.025],[.045,.17],[-.045,.17],[-.2,.025]],.05,'wood',{at:x,bevel:.004}))],
 // 병상 가림 스크린 1.8 × 1.7 × 0.45
 'partition-care':(()=>{const P=[[-.888,.2],[-.3,-.2],[.3,.2],[.888,-.2]];
  return [...P.flatMap(([x,z])=>[cyl(x,.879,z,.011,1.622,'silver',{finish:'chrome'}),...castor(x,z)]),
   ...[0,1,2].flatMap(i=>[tube([[P[i][0],1.689,P[i][1]],[P[i+1][0],1.689,P[i+1][1]]],.011,'silver',{finish:'chrome'}),tube([[P[i][0],.3,P[i][1]],[P[i+1][0],.3,P[i+1][1]]],.009,'silver',{finish:'chrome'}),drape(P[i],P[i+1],.309,1.678)])];})(),
 // 매장 구획 프레임 1.5 × 1.8 × 0.4
 'partition-retail':[slab(0,.025,0,1.5,.05,.4,'wood',{r:.015,tone:-.1}),...[-.705,.705].flatMap(x=>[box(x,.894,0,.07,1.692,.06,'wood'),box(x,.07,0,.086,.04,.08,'metal')]),box(0,1.77,0,1.5,.06,.07,'wood'),
  ...[-1,1].map(s=>box(s*.585,1.655,0,.26,.036,.036,'wood',{rotate:[0,0,-s*PI/4]}))],
 // 이동식 비전원 보드 1.6 × 1.8 × 0.4
 'whiteboard':[...[-.778,.778].flatMap(x=>[box(x,.083,0,.04,.03,.4,'silver'),...castor(x,-.17),...castor(x,.17),tube([[x,.098,0],[x,1.24,0]],.016,'silver'),cyl(x<0?x+.002:x-.002,1.2,0,.024,.06,'black',{rotate:[0,0,PI/2]})]),
  tube([[-.778,.32,0],[.778,.32,0]],.012,'silver'),
  box(0,1.2,0,1.5,1.2,.022,'silver'),...[-1,1].map(s=>box(0,1.2,s*.012,1.452,1.152,.004,'body',{finish:'gloss'})),
  box(0,.612,.042,1.2,.012,.066,'silver'),box(0,.622,.074,1.2,.014,.004,'silver'),
  ...[['#2f3a44',-.34],['#3f5f7a',-.2],['#a2584a',-.06]].map(([c,x])=>cyl(x,.626,.04,.008,.12,c,{rotate:[0,0,PI/2]})),box(.3,.632,.04,.11,.028,.045,'#3a4046',{cornerRadius:.008})],
 // 비전원 수업용 보드 1.6 × 1.7 × 0.4
 'whiteboard-plain':[...[-.62,.62].flatMap(x=>[ext('x',[[-.2,0],[.2,0],[.2,.03],[.04,.07],[-.04,.07],[-.2,.03]],.05,'wood',{at:x,bevel:.004}),box(x,.86,-.03,.045,1.6,.03,'wood')]),
  box(0,.3,-.03,1.2,.045,.022,'wood'),box(0,1.09,0,1.6,1.22,.03,'wood'),box(0,1.09,.016,1.54,1.16,.004,'body',{finish:'gloss'}),
  box(0,.5,.048,1.5,.018,.066,'wood'),...[['#2f3a44',-.5],['#3f5f7a',-.36]].map(([c,x])=>cyl(x,.517,.048,.008,.12,c,{rotate:[0,0,PI/2]})),box(.45,.523,.048,.11,.028,.045,'#3a4046',{cornerRadius:.008})],
 // 대기열 고정 난간 1.5 × 0.95 × 0.2 — 한 단계 짙은 강철(밝은 바닥 위에서 묻히지 않게)
 'queue-rail':[tube([[-.7,.008,0],[-.7,.925,0],[.7,.925,0],[.7,.008,0]],.025,'silver',{bend:.1,radial:14,tone:-.25}),tube([[-.7,.42,0],[.7,.42,0]],.016,'silver',{tone:-.25}),
  ...[-.7,.7].flatMap(x=>[slab(x,.005,0,.1,.01,.2,'silver',{r:.03,tone:-.25}),cyl(x,.02,0,.04,.02,'silver',{tone:-.25})])],
 // 의류 매장 행거 1.2 × 1.6 × 0.5
 'rail-clothes':[...[-.52,.52].flatMap(x=>[tube([[x,.082,-.236],[x,.082,.236]],.014,'metal'),...castor(x,-.22),...castor(x,.22),tube([[x,.09,0],[x,1.585,0]],.014,'metal')]),
  tube([[-.6,1.585,0],[.6,1.585,0]],.015,'metal'),box(0,.107,0,1.04,.022,.34,'wood'),
  ...[-.33,-.21,-.02,.14,.3].flatMap(x=>[tube([[x,1.585,0],[x,1.5,0]],.004,'silver'),tube([[x,1.452,-.19],[x,1.5,0],[x,1.452,.19]],.007,'wood',{bend:.03}),tube([[x,1.452,-.19],[x,1.452,.19]],.005,'wood')])],
 // 수동 코트 행거 0.55 × 1.7 × 0.55
 'stand-coat':[lathe(0,0,0,[[0,0],[.268,0],[.275,.008],[.275,.02],[.25,.034],[.06,.05],[.034,.075],[0,.075]],'metal'),leg(0,0,1.6,'wood',{r:.017,foot:1.25,y0:.06}),ball(0,1.675,0,.027,.027,.027,'wood'),
  ...[0,1,2,3,4,5,6,7].flatMap(i=>{const a=i*PI/4,c=Math.sin(a),s=Math.cos(a),y=i%2?1.3:1.5;
   return [tube([[0,y,0],[R3(c*.1),y+.02,R3(s*.1)],[R3(c*.215),y+.1,R3(s*.215)]],.011,'wood',{bend:.08}),ball(R3(c*.215),y+.1,R3(s*.215),.017,.017,.017,'wood')];})],
 // 수액용 수동 거치대 0.5 × 1.8 × 0.5 — 굵은 봉(ø 3.2 · 2.4 cm)과 고리(ø 1.4 cm)를 한 단계 짙은 강철로, 바퀴는 검게(r 3 cm): 방 크기로 줄어도 밝은 바닥에 묻히지 않는다
 'stand-iv':(()=>{const D={tone:-.25},hub=.09,legs=[0,1,2,3,4].map(i=>{const a=i*PI*.4+PI/5;return [R3(Math.sin(a)*.245),R3(Math.cos(a)*.245)];});
  return move([cyl(0,hub,0,.034,.06,'silver',D),...legs.flatMap(([x,z])=>[tube([[0,hub,0],[R3(x*.96),.07,R3(z*.96)]],.016,'silver',D),...castor(x,z,{r:.03})]),
   cyl(0,.6,0,.016,1,'silver',D),cyl(0,1.11,0,.023,.05,'black'),cyl(.034,1.11,0,.009,.034,'black',{rotate:[0,0,PI/2]}),
   cyl(0,1.44,0,.012,.62,'silver',D),cyl(0,1.75,0,.017,.03,'silver',D),
   ...[0,1,2,3].map(i=>{const a=i*PI/2,c=Math.sin(a),s=Math.cos(a);return tube([[0,1.75,0],[R3(c*.13),1.75,R3(s*.13)],[R3(c*.185),1.789,R3(s*.185)]],.007,'silver',{bend:.04,...D});})],0,0,.0234);})(),
 // 디스플레이 이동식 스탠드 0.85 × 0.9 × 0.58
 'displaystand':[...[-.39,.39].flatMap(x=>[box(x,.083,0,.07,.03,.58,'metal',{cornerRadius:.01}),...castor(x,-.25),...castor(x,.25)]),box(0,.082,0,.72,.026,.14,'metal'),
  ...[-.255,.255].map(x=>box(x,.497,0,.045,.806,.05,'silver')),box(0,.7925,.03,.764,.125,.012,'metal'),box(0,.45,.105,.56,.016,.24,'metal')],
 // 러닝머신 0.85 × 1.45 × 1.8
 'treadmill':[...[-.375,.375].flatMap(x=>[box(x,.11,.0025,.1,.16,1.795,'metal',{cornerRadius:.015}),box(x,.192,.12,.04,.004,1.3,'black',{finish:'rubber'}),cyl(x,.015,-.8,.03,.03,'black',{finish:'rubber'}),cyl(x,.015,.8,.03,.03,'black',{finish:'rubber'})]),
  box(0,.12,.13,.66,.12,1.36,'#262b2e'),ext('x',roundRect(1.37,.06,.03,.13,.19),.62,'black',{finish:'rubber'}),box(0,.118,.86,.66,.136,.078,'metal'),
  ext('x',[[-.9,.03],[-.56,.03],[-.56,.2],[-.6,.27],[-.82,.3],[-.9,.26]],.84,'metal',{bevel:.02}),
  ...[-.365,.365].flatMap(x=>[tube([[x,.2,-.78],[x,1.3,-.7]],.026,'metal',{radial:14}),tube([[x,1,-.722],[x,1.1,-.63],[x,1.1,-.06]],.02,'black',{bend:.07,finish:'rubber',radial:12})]),
  ext('x',[[-.855,1.29],[-.54,1.275],[-.535,1.33],[-.79,1.45],[-.855,1.45]],.76,'black',{bevel:.012}),
  box(0,1.4011,-.6838,.42,.004,.19,'screen',{rotate:[.44,0,0]}),box(0,1.3458,-.5663,.5,.004,.035,'#3a4248',{rotate:[.44,0,0]}),cyl(.2,1.3503,-.5641,.013,.008,'#b5443c',{rotate:[.44,0,0]})],
 // 수동 휠체어 0.68 × 0.95 × 1
 'wheelchair-manual':[...[-1,1].flatMap(s=>{const x=s*.255,w=s*.314;return [
   hoop(w,.295,-.19,.281,.014,'black',{finish:'rubber'}),hoop(s*.329,.295,-.19,.274,.006,'silver',{n:12,finish:'chrome'}),cyl(w,.295,-.19,.03,.05,'silver',{rotate:[0,0,PI/2]}),cyl(s*.285,.295,-.19,.012,.08,'metal',{rotate:[0,0,PI/2]}),
   ...[0,1,2,3].map(k=>cyl(w,.295,-.19,.0035,.55,'silver',{rotate:[R5(k*PI/4+.2),0,0],sides:6})),
   tube([[x,.932,-.47],[x,.932,-.375],[x,.295,-.345],[x,.295,.265]],.0115,'silver',{finish:'chrome',bend:.05}),tube([[x,.47,-.35],[x,.47,.2],[x,.24,.29],[x,.105,.43],[s*.19,.105,.43]],.0115,'silver',{finish:'chrome',bend:.05}),
   tube([[x,.47,-.3],[x,.66,-.3],[x,.66,.1],[x,.47,.14]],.01,'silver',{finish:'chrome',bend:.05}),soft(s*.262,.678,-.1,.05,.028,.36,'black',{radius:.012,finish:'rubber'}),box(s*.262,.565,-.1,.006,.17,.36,'black'),
   cyl(x,.932,-.47,.017,.06,'black',{rotate:[PI/2,0,0],finish:'rubber'}),
   ...wheel(x,.065,.33,.065,{width:.028}),tube([[x+s*.021,.065,.33],[x+s*.021,.16,.303],[x,.27,.29]],.008,'metal',{bend:.04}),tube([[x-s*.021,.065,.33],[x-s*.021,.16,.303],[x,.27,.29]],.008,'metal',{bend:.04}),
   box(s*.125,.1,.445,.15,.012,.11,'black',{cornerRadius:.006})];}),
  tube([[-.255,.3,-.08],[.255,.46,-.08]],.01,'silver',{finish:'chrome'}),tube([[.255,.3,-.06],[-.255,.46,-.06]],.01,'silver',{finish:'chrome'}),
  surface(soft(0,.482,-.08,.5,.05,.53,'fabric',{radius:.018,crown:.004,finish:'leather'})),soft(0,.72,-.3615,.52,.4,.033,'fabric',{radius:.012,finish:'leather'})],
 // 수동 평판 운반차 0.65 × 0.9 × 1
 'cart-flatbed':[...[[-.255,-.4],[.255,-.4],[-.255,.4],[.255,.4]].flatMap(([x,z])=>[...wheel(x,.05,z,.05,{width:.032}),box(x,.109,z,.07,.012,.09,'metal'),box(x-.02,.078,z,.005,.06,.04,'metal'),box(x+.02,.078,z,.005,.06,.04,'metal')]),
  box(0,.137,0,.65,.045,1,'#55616a',{finish:'paint',cornerRadius:.02}),box(0,.1615,0,.59,.004,.94,'black',{finish:'rubber'}),
  tube([[-.275,.15,-.44],[-.275,.886,-.47],[.275,.886,-.47],[.275,.15,-.44]],.014,'silver',{finish:'chrome',bend:.07}),cyl(0,.886,-.47,.018,.32,'black',{rotate:[0,0,PI/2],finish:'rubber'}),
  ...[-.275,.275].map(x=>box(x,.19,-.441,.045,.07,.045,'metal'))],
 // 의류 전시용 마네킹 0.5 × 1.7 × 0.5
 'retail-mannequin':[disc(0,.006,0,.25,.012,'glass'),cyl(0,.43,-.085,.007,.84,'silver'),
  ...[-1,1].flatMap(s=>[soft(s*.07,.04,.03,.08,.055,.23,'body',{radius:.025,finish:'matte'}),leg(s*.075,0,.42,'body',{r:.052,foot:.72,y0:.06,lean:[-s*.005,0],finish:'matte'}),leg(s*.085,0,.4,'body',{r:.074,foot:.72,y0:.46,lean:[-s*.01,0],finish:'matte'}),
   ball(s*.178,1.378,0,.043,.043,.043,'body',{finish:'matte'}),tube([[s*.185,1.375,0],[s*.21,1.1,0],[s*.205,.86,.03]],.035,'body',{bend:.15,finish:'matte',radial:16}),ball(s*.205,.815,.034,.03,.06,.04,'body',{finish:'matte'})]),
  ball(0,.88,0,.16,.1,.105,'body',{finish:'matte'}),
  lathe(0,0,0,[[0,.86],[.13,.86],[.15,.9],[.135,.98],[.12,1.06],[.135,1.15],[.165,1.26],[.18,1.33],[.175,1.38],[.13,1.42],[.06,1.445],[0,1.45]],'body',{size:[1,1,.62],finish:'matte'}),
  cyl(0,1.47,0,.04,.08,'body',{finish:'matte'}),ball(0,1.6,.01,.075,.1,.088,'body',{finish:'matte'})],
};
