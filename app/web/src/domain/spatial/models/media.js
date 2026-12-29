// 방송 · 촬영 · 녹음 · e스포츠 · 이동 매체의 장비와 무대 (plans/media.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,castor,surface,wheel} from '../furniture-kit.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,PI=Math.PI,HALF=PI/2,FIX='공간 구획 · 비품',STORE='수납 · 진열 · 운반',DESK='책상 · 테이블',SEAT='의자 · 좌석',BENCH='벤치 · 연결 좌석',DECO='패브릭 · 생활 장식',TOOL='책 · 문구 · 데스크 소품',RUG='러그 · 바닥 매트';
const DARK='#2f383e',INK='#1c2327',STEEL='#c9d0d3',YELLOW='#e8b62c';
const TOP={placement:{mode:'surface',supports:['desk','reception','counter','conference','table','roundtable','cabinet','island','coffeetable']}};

// ── 이 파일에서 쓰는 작은 도구 ──
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
const rect=(cx,cy,w,h)=>[[R(cx-w/2),R(cy-h/2)],[R(cx+w/2),R(cy-h/2)],[R(cx+w/2),R(cy+h/2)],[R(cx-w/2),R(cy+h/2)]];
/** 각진 판(삼각형 12개) — 앞을 보는 판 · 눕힌 판 · 옆을 보는 판. 넓고 평평한 것에 쓴다 */
const plate=(x,y,z,w,h,d,m='body',o={})=>ext('z',rect(x,y,w,h),d,m,{at:z,...o});
const flat=(x,y,z,w,h,d,m='body',o={})=>ext('y',rect(x,z,w,d),h,m,{at:y,...o});
const side=(x,y,z,w,h,d,m='body',o={})=>ext('x',rect(z,y,d,h),w,m,{at:x,...o});
/** 얇은 색면 — 그림 · 표지 · 화면 속 그림. 앞면이 z */
const paint=(pts,z,m,o={})=>ext('z',pts.map(p=>p.map(R)),.0016,m,{at:R(z-.0008),finish:'matte',...o});
const blot=(x,y,rx,ry,z,m,o={})=>paint(oval(rx,ry,x,y,o.n||14),z,m,{...o,n:undefined});
const dot=(x,y,z,r,m,o={})=>cyl(x,y,z,r,.006,m,{rotate:[HALF,0,0],sides:14,...o});
/** 구멍 난 판 — holes 는 가구 좌표의 다각형들 */
const pierced=(axis,outer,holes,depth,m,o={})=>{const u=outer.map(p=>p[0]),v=outer.map(p=>p[1]),cu=(Math.min(...u)+Math.max(...u))/2,cv=(Math.min(...v)+Math.max(...v))/2;return ext(axis,outer,depth,m,{...o,holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))});};
const matrix=([x=0,y=0,z=0]=[])=>{const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);return [[c*e,-c*f,d],[a*f+b*d*e,a*e-b*d*f,-b*c],[b*f-a*d*e,b*e+a*d*f,a*c]];};
const angles=m=>{const y=Math.asin(Math.max(-1,Math.min(1,m[0][2])));return Math.abs(m[0][2])>.99999?[Math.atan2(m[2][1],m[1][1]),y,0]:[Math.atan2(-m[1][2],m[2][2]),y,Math.atan2(-m[0][1],m[0][0])];};
/** 부품 묶음을 by(라디안 [x, y, z])만큼 돌리고 (x, y, z)로 옮긴다 — 이미 돌려 놓은 부품도 함께 돈다 */
const pose=(parts,x=0,y=0,z=0,by=null)=>{
 if(!by)return parts.flat().map(p=>({...p,position:[R(p.position[0]+x),R(p.position[1]+y),R(p.position[2]+z)]}));
 const M=matrix(by),go=v=>M.map(row=>row.reduce((n,k,i)=>n+k*v[i],0));
 return parts.flat().map(p=>{const B=matrix(p.rotate),C=M.map(row=>[0,1,2].map(j=>row.reduce((n,k,i)=>n+k*B[i][j],0))),[px,py,pz]=go(p.position);return {...p,position:[R(px+x),R(py+y),R(pz+z)],rotate:angles(C).map(n=>Math.round(n*1e5)/1e5+0)};});
};
const spin=(parts,deg,x=0,y=0,z=0)=>pose(parts,x,y,z,[0,deg*PI/180,0]);
/** 일곱 토막 숫자 — (x, y) 가운데 · h 높이 */
const digit=(n,x,y,z,h,m)=>{const w=h*.52,t=h*.13,S={a:[0,.5,1,0],b:[.5,.25,0,1],c:[.5,-.25,0,1],d:[0,-.5,1,0],e:[-.5,-.25,0,1],f:[-.5,.25,0,1],g:[0,0,1,0]};
 return [...['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'][n]].map(k=>{const [u,v,p]=S[k];return paint(rect(x+u*(w-t),y+v*(h-t),p?w-t*1.2:t,p?t:h/2-t*.7),z,m,{finish:'glow'});});};
const digits=(list,x,y,z,h,m)=>list.flatMap((n,i)=>digit(n,R(x+(i-(list.length-1)/2)*h*.74),y,z,h,m));
const arrowUp=(x,y,s,z,m,deg=0)=>{const a=deg*PI/180,c=Math.cos(a),q=Math.sin(a);return paint([[0,.5],[.5,-.36],[0,-.14],[-.5,-.36]].map(([u,v])=>[x+(u*c-v*q)*s,y+(u*q+v*c)*s]),z,m,{finish:'glow'});};

// ── 승강기 — 앞과 오른쪽을 잘라 낸 칸(폭 3.0 · 깊이 2.4). 벽 · 잘린 벽 · 문턱 · 바닥이 따로 있어 사람이 안에 설 수 있다 ──
const liftPanel=(xs,w,h=2.28)=>[plate(0,h/2,.015,w,h,.03,'#87929a',{finish:'steel'}),...xs.map(([x,pw,m='#d6dbdc',finish='steel'])=>box(x,1.24,.038,pw,1.98,.018,m,{finish,cornerRadius:.004})),plate(0,.12,.038,w,.19,.02,'#5d686e',{finish:'steel'}),plate(0,h+.004,.024,w,.012,.052,'#f6f7f4')];
const liftBack=()=>[...liftPanel([[-1.0,.96],[0,.98,'#dfe9ec','chrome'],[1.0,.96]],3.0),tube([[-1.38,.9,.04],[-1.38,.9,.11],[1.38,.9,.11],[1.38,.9,.04]],.021,'#e1e6e8',{finish:'chrome',bend:.04}),...[-.7,.7].map(x=>tube([[x,.9,.04],[x,.9,.11]],.011,'#e1e6e8',{finish:'chrome'}))];
/** 옆벽 — 층 표시와 둥근 버튼 두 줄이 있는 조작반 */
const liftSide=()=>{const x=-.62,out=[...liftPanel([[-1.04,.32],[.06,.82],[.84,.7]],2.4),tube([[-.24,.9,.04],[-.24,.9,.11],[1.1,.9,.11],[1.1,.9,.04]],.021,'#e1e6e8',{finish:'chrome',bend:.04}),
  box(x,1.25,.05,.44,1.7,.03,'#aab4b9',{finish:'steel',cornerRadius:.012}),box(x,1.86,.067,.34,.3,.008,'#12181b',{finish:'gloss',cornerRadius:.01}),...digits([1,2],R(x+.055),1.86,.0735,.16,'#ffb43a'),arrowUp(R(x-.105),1.86,.1,.0735,'#ffb43a')];
 for(let r=0;r<6;r++)for(let c=0;c<2;c++){const bx=R(x-.08+c*.16),by=R(1.58-r*.115),on=r===1&&c===1||r===4&&c===0;out.push(cyl(bx,by,.069,.041,.012,'#eef1f1',{rotate:[HALF,0,0],finish:'steel',sides:18}),cyl(bx,by,.076,.03,.006,on?'#ffb43a':'#ffffff',{rotate:[HALF,0,0],finish:'glow',sides:16}));}
 out.push(...[-.08,.08].map((d,i)=>cyl(R(x+d),.86,.069,.045,.012,i?'#d9473a':'#5fae7a',{rotate:[HALF,0,0],finish:'gloss',sides:18})),...[0,1,2,3].map(i=>plate(x,R(.68-i*.028),.0665,.24,.01,.003,'#5d686e')));return out;};
/** 오른쪽 벽을 비스듬히 잘라 낸 단면 — 앞이 +Z */
const cutWall=(line,t,m,o={})=>[ext('x',line,t,m,{finish:'steel',...o}),ext('x',[...line.slice(1,-1),...line.slice(1,-1).reverse().map(([z,y])=>[z,R(y+.014)])],R(t+.012),'#f6f7f4')];
const liftCut=()=>cutWall([[-1.2,0],[-1.2,2.28],[-.3,.4],[1.2,.4],[1.2,0]],.07,'#aeb8bd');
/** 앞쪽 문턱 — 반쯤 열린 문짝과 문틀의 잘린 밑동 */
const liftFront=()=>[flat(0,.006,0,3.12,.012,.14,'#7d888e',{finish:'steel'}),...[-.03,.03].map(z=>flat(0,.0135,z,2.7,.003,.014,'#3a4348')),...[-1,1].flatMap(s=>[plate(R(s*1.5),.2,0,.12,.4,.16,'#aeb8bd',{finish:'steel'}),plate(R(s*1.12),.2,-.03,.64,.4,.04,'#d6dbdc',{finish:'steel'}),plate(R(s*1.03),.2,.03,.64,.4,.04,'#d6dbdc',{finish:'steel'}),plate(R(s*1.5),.406,0,.13,.012,.17,'#f6f7f4'),plate(R(s*1.12),.406,-.03,.64,.012,.05,'#f6f7f4'),plate(R(s*1.03),.406,.03,.64,.012,.05,'#f6f7f4')])];
const liftFloor=()=>[flat(0,.003,0,2.92,.006,2.44,'#59646a',{finish:'stone'}),flat(0,.0065,0,2.62,.003,2.14,'#d8cfbd',{finish:'stone'}),ext('y',[[0,-.62],[.62,0],[0,.62],[-.62,0]],.003,'#a8957a',{at:.0085,finish:'stone'}),ext('y',[[0,-.42],[.42,0],[0,.42],[-.42,0]],.003,'#e9e2d3',{at:.0105,finish:'stone'})];
/** 옆 승강기 — 닫힌 문과 층 표시, 부름 버튼 */
const liftDoor=()=>[plate(0,1.15,.02,1.95,2.3,.04,'#8a7f72',{finish:'stone'}),pierced('z',rect(-.12,1.1,1.5,2.2),[rect(-.12,1.04,1.24,2.08)],.05,STEEL,{at:.055,finish:'steel'}),...[-1,1].map(s=>plate(R(-.12+s*.312),1.04,.05,.615,2.08,.03,'#b9c3c8',{finish:'steel'})),plate(-.12,1.04,.067,.008,2.08,.004,INK),...[-1,1].flatMap(s=>[.55,1.5].map(y=>plate(R(-.12+s*.312),y,.0665,.5,.006,.003,'#8b979d'))),
 box(-.12,2.25,.06,.62,.17,.05,'#12181b',{finish:'gloss',cornerRadius:.01}),...digits([0,7],R(.0),2.25,.0868,.11,'#ffb43a'),arrowUp(-.27,2.25,.09,.0868,'#5fd08a',180),box(.78,1.12,.05,.13,.34,.03,STEEL,{finish:'steel',cornerRadius:.01}),dot(.78,1.2,.068,.036,'#ffb43a',{finish:'glow'}),dot(.78,1.05,.068,.036,'#ffffff',{finish:'glow'}),flat(-.12,.004,.13,1.24,.008,.1,'#7d888e',{finish:'steel'})];

// ── 시내버스 — 가까운 쪽 옆판과 지붕을 잘라 낸 차체(길이 6.4 · 안쪽 폭 2.2). 앞이 왼쪽(−X)이다 ──
/** 창밖 거리 — 하늘 · 건물 · 가로수. x0~x1 사이, z 는 앞면 */
const street=(x0,x1,y0,y1,z)=>{const W=x1-x0,H=y1-y0,out=[plate(R((x0+x1)/2),R((y0+y1)/2),z,W,H,.004,'#cfe6f2',{finish:'glow'})];let x=x0,i=0;
 while(x<x1-.1){const w=Math.min(x1-x,[.46,.34,.58,.4][i%4]),h=H*[.62,.44,.72,.52][i%4];out.push(paint(rect(R(x+w/2),R(y0+h/2),R(w-.03),R(h)),R(z+.004),cycle(['#e6d6bd','#b9c9d3','#dcc3b2','#c9d3c6'],i),{finish:'glow'}));for(let k=0;k<2;k++)out.push(paint(rect(R(x+w/2),R(y0+h*(.5+k*.26)),R(w*.62),R(H*.07)),R(z+.0055),'#8fb0c2',{finish:'glow'}));x=R(x+w);i++;}
 out.push(plate(R((x0+x1)/2),R(y0+H*.06),R(z+.006),W,R(H*.12),.002,'#aab3b5',{finish:'glow'}));for(let t=x0+.3;t<x1-.1;t+=.95)out.push(blot(R(t),R(y0+H*.36),.15,R(H*.26),R(z+.008),'#7fae7a',{finish:'glow'}),paint(rect(R(t),R(y0+H*.1),.03,R(H*.2)),R(z+.0075),'#7a6048'));return out;};
const BUS=6.4,BUS_WIN=[[-.92,1.34],[1.62,1.26],[2.74,.76]],BUS_DOOR=[-2.42,.38];
/** 버스 안쪽 벽의 한 토막 — 차체 좌표 x0~x1(앞이 −X). 앞문 쪽(-3.2~-.2)과 뒤쪽(-.2~3.2) 둘로 나눠 짓는다 */
const busSide=(x0,x1)=>{const W=x1-x0,mid=R((x0+x1)/2),inside=x=>x>x0&&x<x1,win=BUS_WIN.filter(([x])=>inside(x)),door=BUS_DOOR.filter(inside),holes=[...win.map(([x,w])=>roundRect(w,.86,.09,x,1.4,3)),...door.map(x=>roundRect(1.08,1.94,.06,x,1.0,3))];
 const out=[...street(Math.max(x0,-3.12),Math.min(x1,3.12),.06,1.95,.006),pierced('z',rect(mid,1.15,W,2.3),holes,.05,'#e9ecea',{at:.05,finish:'satin'}),...win.map(([x,w])=>pierced('z',roundRect(R(w+.07),.93,.12,x,1.4,3),[roundRect(w,.86,.09,x,1.4,3)],.014,INK,{at:.08}))];
 for(const x of door)for(const s of [-1,1])out.push(pierced('z',rect(R(x+s*.27),1.0,.53,1.92),[roundRect(.41,1.64,.05,R(x+s*.27),1.06,3)],.03,'#2f383e',{at:.055}),tube([[R(x+s*.06),.62,.07],[R(x+s*.06),.62,.12],[R(x+s*.06),1.36,.12],[R(x+s*.06),1.36,.07]],.014,YELLOW,{finish:'gloss',bend:.03}));
 // 아랫단 · 창 위 광고 띠 · 하차 벨 · 잘린 윗면
 for(const [x,w]of [[-1.03,1.62],[2.06,2.24]])if(inside(x))out.push(plate(x,.42,.079,w,.72,.008,'#c3cbcd',{finish:'satin'}));if(inside(-3.08))out.push(plate(-3.08,1.1,.079,.2,2.0,.008,'#c3cbcd'));
 [['#e2574c','#ffffff',-1.36],['#2f77b5','#f6c453',-.6],['#f6c453','#c9473a',1.28],['#5fae8a','#ffffff',2.06],['#7a5aa8','#f3d9e6',2.8]].forEach(([m,q,x])=>{if(inside(x))out.push(plate(x,2.05,.081,.72,.22,.006,m,{finish:'glow'}),paint(rect(R(x+.13),2.08,.3,.045),.0855,q,{finish:'glow'}),paint(rect(R(x+.08),2.01,.2,.03),.0855,q,{finish:'glow'}),blot(R(x-.22),2.05,.07,.07,.0855,q,{finish:'glow'}));});
 for(const x of [-.225,2.28])if(inside(x-.02)||inside(x))out.push(box(R(x-(x<0?.03:0)),1.62,.1,.05,.09,.03,'#d9473a',{finish:'gloss',cornerRadius:.012}));out.push(plate(mid,2.306,.05,W,.012,.07,'#f6f7f4'));return pose(out,-mid);};
/** 앞 유리와 계기대 — 안쪽에서 본 버스 앞면(폭 2.2) */
const busFront=()=>{const g=roundRect(1.92,1.04,.1,0,1.42,4),out=[plate(0,1.42,.012,2.1,1.16,.008,'#cfe6f2',{finish:'glow'}),paint([[-1.04,.9],[1.04,.9],[1.04,1.32],[-1.04,1.32]],.0205,'#a9b6a2',{finish:'glow'}),paint([[-.62,.9],[.62,.9],[.1,1.34],[-.1,1.34]],.022,'#6f7a80',{finish:'glow'}),...[0,1,2].map(i=>paint([[-.022+i*.004,.94+i*.13],[.022-i*.004,.94+i*.13],[.017-i*.004,1.0+i*.13],[-.017+i*.004,1.0+i*.13]],.0235,'#f6f1dc',{finish:'glow'})),
  ...[[-.86,.3,.44,'#dcc3b2'],[-.52,.26,.3,'#b9c9d3'],[.5,.24,.34,'#e6d6bd'],[.82,.34,.5,'#b9c9d3']].map(([x,w,h,m])=>paint(rect(x,R(1.32+h/2),w,h),.0215,m,{finish:'glow'})),...[-.32,.34].map(x=>blot(x,1.42,.09,.13,.0225,'#7fae7a',{finish:'glow'})),
  pierced('z',rect(0,1.15,2.14,2.3),[g],.05,'#e9ecea',{at:.05,finish:'satin'}),pierced('z',roundRect(2.0,1.12,.13,0,1.42,4),[g],.014,INK,{at:.08}),box(0,2.13,.09,1.3,.2,.06,INK,{finish:'gloss',cornerRadius:.01}),...digits([2,7,0],0,2.13,.122,.12,'#ffb43a'),plate(0,2.306,.05,2.14,.012,.07,'#f6f7f4'),
  // 계기대
  ext('x',[[.06,0],[.06,.86],[.3,.82],[.4,.66],[.34,0]],2.1,'#3f4a50',{finish:'satin'}),tube([[-.5,.92,.05],[-.1,1.5,.08]],.012,INK),tube([[.35,.92,.05],[.75,1.5,.08]],.012,INK)];return out;};
/** 가까운 쪽 옆판의 잘린 밑동 — 바깥이 +Z. 바퀴 · 전조등 · 흰 띠 */
const busCut=()=>{const C='#2f62a8',hub=[-1.42,1.72],arch=x=>arc(x,.33,.4,195,-15,12),line=[[-3.2,.2],...hub.flatMap(arch),[3.2,.2],[3.2,.78],[-3.2,.78]];
 return [ext('z',line,.06,C,{at:0,finish:'gloss'}),plate(0,.7,.032,6.36,.05,.004,'#f4f5f1',{finish:'gloss'}),plate(0,.788,0,BUS,.016,.1,'#f6f7f4'),...[-2.52,.15,2.62].map(x=>plate(x,.27,.032,x>2?1.1:x>0?2.3:1.3,.1,.004,'#274f88')),
  ...hub.flatMap(x=>[ext('z',[...arc(x,.33,.395,195,-15,12)],.05,'#15191c',{at:-.02}),cyl(x,.33,.0,.33,.16,'#23282b',{rotate:[HALF,0,0],finish:'rubber'}),cyl(x,.33,.082,.18,.012,'#c3cacd',{rotate:[HALF,0,0],finish:'steel',sides:24}),cyl(x,.33,.09,.06,.012,'#5b6468',{rotate:[HALF,0,0],sides:14}),...Array.from({length:6},(_,i)=>dot(R(x+Math.cos(i*PI/3)*.11),R(.33+Math.sin(i*PI/3)*.11),.09,.016,'#5b6468'))]),
  box(-3.06,.5,.032,.2,.15,.03,'#fff6d8',{finish:'glow',cornerRadius:.03}),box(3.1,.5,.032,.1,.2,.03,'#c9473a',{finish:'gloss',cornerRadius:.02}),...[-.6,.6].map(x=>plate(x,.52,.033,.1,.05,.006,'#f0a53a',{finish:'glow'}))];};
/** 뒤쪽 끝의 잘린 밑동 — 후미등과 범퍼 */
const busTail=(C='#2f62a8',band='#f4f5f1')=>[...[-.86,.86].map(x=>box(x,.17,-.02,.3,.34,.1,'#23282b',{finish:'rubber',cornerRadius:.04})),plate(0,.49,0,2.42,.58,.06,C,{finish:'gloss'}),plate(0,.788,0,2.44,.016,.1,'#f6f7f4'),plate(0,.7,.032,2.4,.05,.004,band,{finish:'gloss'}),box(0,.25,.03,2.44,.16,.1,DARK,{finish:'satin',cornerRadius:.03}),...[-.95,.95].map(x=>box(x,.52,.034,.16,.2,.02,'#c9473a',{finish:'gloss',cornerRadius:.02})),plate(0,.5,.034,.5,.12,.006,'#eef1ee')];
const busSeat=n=>{const xs=n===2?[-.225,.225]:[0],w=n===2?.9:.45;return [...xs.flatMap((x,i)=>{const pad=soft(x,.44,.06,.42,.09,.42,'#2f7a8c',{radius:.035,crown:.012,finish:'fabric'});return [i?pad:surface(pad),...pose([soft(0,.3,0,.42,.6,.08,'#2f7a8c',{radius:.035,crown:.008,finish:'fabric'}),soft(0,.545,.015,.34,.13,.075,'#e0953c',{radius:.03,finish:'fabric'}),box(0,.3,-.05,.44,.62,.02,'#c9d1d4',{finish:'satin',cornerRadius:.05})],x,.44,-.17,[-.13,0,0])];}),
  box(0,.37,.05,w,.04,.42,'#8b979d',{finish:'paint',cornerRadius:.01}),...(n===2?[-.3,.3]:[0]).map(x=>box(x,.18,.03,.06,.35,.3,'#59646a',{finish:'paint',cornerRadius:.01})),tube([[R(-w/2+.07),1.0,-.28],[R(-w/2+.07),1.09,-.3],[R(w/2-.07),1.09,-.3],[R(w/2-.07),1.0,-.28]],.013,YELLOW,{finish:'gloss',bend:.04})];};
/** 통로의 봉과 손잡이 — 길이 w */
const busRail=(w,n)=>{const out=[tube([[R(-w/2),0,0],[R(-w/2),2.06,0],[R(w/2),2.06,0],[R(w/2),0,0]],.019,YELLOW,{finish:'gloss',bend:.12})];for(let i=0;i<n;i++){const x=R((i-(n-1)/2)*w*.8/Math.max(1,n-1));out.push(box(x,1.95,0,.03,.2,.012,'#39444a',{finish:'satin'}),tube([[R(x-.055),1.7,0],[R(x-.012),1.85,0],[R(x+.012),1.85,0],[R(x+.055),1.7,0]],.011,'#f4f4f0',{closed:true,bend:.02,finish:'gloss'}));}return out;};
/** 천장에서 내려온 화면 틀 — 두 봉 사이 */
const busScreen=()=>[...[-.7,.7].map(x=>tube([[x,0,-.03],[x,2.24,-.03]],.02,YELLOW,{finish:'gloss'})),tube([[-.7,2.2,-.03],[.7,2.2,-.03]],.02,YELLOW,{finish:'gloss'}),box(0,1.72,-.02,1.32,.8,.04,DARK,{finish:'satin',cornerRadius:.02}),...[-.7,.7].map(x=>box(x,.01,-.03,.1,.02,.1,'#59646a',{finish:'paint'}))];
/** 운전석 — 큰 운전대와 요금 단말기 */
const busDriver=()=>[surface(soft(0,.47,.02,.5,.1,.46,'#2b3a48',{radius:.04,crown:.012,finish:'leather'})),...pose([soft(0,.34,0,.48,.7,.1,'#2b3a48',{radius:.045,crown:.01,finish:'leather'}),soft(0,.76,0,.3,.16,.09,'#2b3a48',{radius:.04,finish:'leather'})],0,.46,-.23,[-.12,0,0]),cyl(0,.22,.0,.09,.42,'#59646a',{finish:'paint'}),box(0,.025,.0,.46,.05,.46,'#3f4a50',{finish:'paint'}),
 ...pose([tube(Array.from({length:18},(_,i)=>[R(Math.cos(i/18*PI*2)*.23),0,R(Math.sin(i/18*PI*2)*.23)]),.017,INK,{closed:true,finish:'rubber',bend:.05}),cyl(0,-.01,0,.055,.03,INK,{finish:'satin'}),...[0,120,240].map(a=>tube([[0,0,0],[R(Math.sin(a*PI/180)*.22),0,R(Math.cos(a*PI/180)*.22)]],.011,INK))],0,.96,.5,[.42,0,0]),tube([[0,.94,.5],[0,.55,.66]],.028,INK),box(0,.28,.7,.14,.56,.1,'#3f4a50',{finish:'paint'})];
const busFloor=()=>[flat(0,.004,0,BUS,.008,2.24,'#8a949a',{finish:'rubber'}),flat(.45,.0085,.2,5.2,.002,.72,'#a3adb2',{finish:'rubber'}),...BUS_DOOR.map(x=>flat(x,.0085,-.9,1.08,.003,.09,YELLOW))];
/** 차로 — 흰 점선과 가장자리 선(6.6 × 3.0) */
const busLane=()=>[...Array.from({length:4},(_,i)=>flat(R(-2.6+i*1.75),.003,-1.36,.95,.006,.1,'#f2f2ee',{finish:'matte'})),...[1.1,1.24].map(z=>flat(0,.003,z,6.6,.006,.07,'#e3b23c',{finish:'matte'}))];

/** 지붕을 걷어 낸 택시 — 코가 −Z, 뒤가 +Z(앞좌석 머리 받침에 단 화면이 뒷좌석을 본다). 운전석은 −X 쪽 */
const taxiCut=()=>{const C='#d9822b',G={finish:'gloss'},SEAT_C='#3d4247',out=[],W=1.66,hubs=[-1.28,1.24],arch=z=>arc(z,.31,.375,200,-20,10);
 const body=[[-2.0,.2],...hubs.flatMap(arch),[2.0,.2],[2.05,.36],[2.05,.72],[1.98,.88],[1.3,.93],[-.95,.9],[-1.75,.78],[-2.0,.64],[-2.05,.44]];
 for(const s of [-1,1])out.push(ext('x',body,.07,C,{at:R(s*(W/2-.035)),bevel:.012,...G}),...hubs.flatMap(z=>[...wheel(R(s*(W/2-.1)),.31,z,.31,{width:.19}),cyl(R(s*(W/2-.004)),.31,z,.19,.012,'#c3cacd',{rotate:[0,0,HALF],finish:'steel',sides:20})]),
  // 문 틈 · 손잡이 · 바둑판 띠
  ...[-.86,.14,.98].map(z=>side(R(s*(W/2+.0015)),.58,z,.004,.56,.012,'#8a5016')),...[-.02,.84].map(z=>box(R(s*(W/2+.008)),.76,z,.016,.028,.15,'#e6eaeb',{finish:'chrome'})),...Array.from({length:14},(_,i)=>side(R(s*(W/2+.0025)),R(.6+(i%2)*.045),R(-.78+i*.12),.004,.045,.12,i%2?INK:'#f4f4ee')));
 out.push(ext('x',[[-2.0,.3],[-2.05,.44],[-2.0,.64],[-1.75,.78],[-.95,.9],[-.82,.9],[-.82,.3]],W-.14,C,G),ext('x',[[1.32,.3],[1.32,.93],[1.98,.88],[2.05,.72],[2.05,.36],[2.0,.3]],W-.14,C,G),flat(0,.075,.25,W-.14,.05,2.2,'#2b3034',{finish:'rubber'}));
 // 앞뒤 등 · 범퍼 · 번호판
 out.push(...[-1,1].flatMap(s=>[box(R(s*.6),.74,2.03,.34,.13,.07,'#c9473a',{finish:'gloss',cornerRadius:.03}),box(R(s*.58),.62,-2.0,.36,.12,.09,'#fff6d8',{finish:'glow',cornerRadius:.03})]),box(0,.36,2.03,1.5,.16,.09,'#3a4147',{finish:'satin',cornerRadius:.03}),box(0,.34,-2.0,1.5,.16,.12,'#3a4147',{finish:'satin',cornerRadius:.03}),plate(0,.56,2.056,.46,.12,.01,'#f3c53a'));
 // 앞 유리와 지붕 틀 — 지붕 판만 걷었다. 가운데 켜진 택시 표시등
 const a=[.72,.9,-.92],b=[.6,1.4,-.28],c=[.6,1.4,.78],d=[.72,.92,1.36];for(const s of [-1,1]){const at=p=>[s*p[0],p[1],p[2]];out.push(tube([at(a),at(b),at(c),at(d)],.03,C,{...G,bend:.12}),tube([[s*.745,.9,.16],[s*.61,1.4,.18]],.022,INK));}
 out.push(tube([[-.6,1.4,-.28],[.6,1.4,-.28]],.03,C,G),tube([[-.6,1.4,.78],[.6,1.4,.78]],.03,C,G),ext('x',[[-.93,.9],[-.29,1.4],[-.275,1.39],[-.915,.89]],1.3,'#dfeef2',{finish:'glass'}),box(0,1.445,-.28,.3,.03,.16,INK),box(0,1.515,-.28,.42,.12,.15,'#ffd65a',{finish:'glow',cornerRadius:.035}),...[-.1,0,.1].map((x,i)=>plate(x,R(1.5+(i%2)*.03),-.203,.1,.03,.004,INK)));
 // 계기대와 운전대
 out.push(ext('x',[[-.9,.45],[-.9,.86],[-.62,.84],[-.56,.74],[-.62,.45]],1.5,'#2b3034',{finish:'satin'}),...pose([tube(Array.from({length:16},(_,i)=>[R(Math.cos(i/16*PI*2)*.18),0,R(Math.sin(i/16*PI*2)*.18)]),.015,'#15191c',{closed:true,finish:'rubber',bend:.04}),box(0,0,0,.34,.02,.06,'#15191c')],-.36,.92,-.62,[-1.05,0,0]),box(.05,.9,-.7,.2,.1,.02,'#12181b',{finish:'gloss',rotate:[.3,0,0]}),plate(.05,.905,-.686,.13,.04,.004,'#5fd08a',{finish:'glow',rotate:[.3,0,0]}));
 // 좌석 — 앞 두 자리와 뒷자리
 for(const x of [-.36,.36])out.push(soft(x,.43,-.3,.5,.16,.5,SEAT_C,{radius:.05,crown:.01,finish:'leather'}),...pose([soft(0,.3,0,.5,.62,.13,SEAT_C,{radius:.05,finish:'leather'}),soft(0,.72,.0,.28,.18,.11,SEAT_C,{radius:.045,finish:'leather'}),...[-.06,.06].map(q=>cyl(q,.62,0,.008,.1,'silver'))],x,.44,-.02,[.12,0,0]));
 out.push(surface(soft(0,.44,.9,1.4,.14,.5,SEAT_C,{radius:.05,crown:.01,finish:'leather'})),...pose([soft(0,.3,0,1.4,.62,.13,SEAT_C,{radius:.05,finish:'leather'}),...[-.36,.36].map(x=>soft(x,.68,0,.28,.15,.1,SEAT_C,{radius:.045,finish:'leather'}))],0,.44,1.19,[.14,0,0]),box(.36,1.01,.135,.36,.24,.018,INK,{finish:'satin',cornerRadius:.012}));
 return out;};

// ── 콘텐츠 제작 — 스토리보드와 펜 화면, 광고 주인공 여우 ──
const FOX='#e8843c',CREAM='#fbf1dc';
/** 여우 얼굴 — (x, y) 가운데 · k 크기 · z 앞면 */
const foxFace=(x,y,k,z)=>{const P=(pts,d,m)=>paint(pts.map(([u,v])=>[x+u*k,y+v*k]),R(z+d),m);return [P([[-.46,.1],[-.42,.56],[-.12,.32]],0,FOX),P([[.46,.1],[.42,.56],[.12,.32]],0,FOX),blot(x,y,.46*k,.38*k,R(z+.0016),FOX,{n:18}),P([[-.42,-.04],[0,-.44],[.42,-.04],[.14,.0],[0,-.1],[-.14,.0]],.0032,CREAM),...[-1,1].map(s=>blot(R(x+s*.17*k),R(y+.06*k),.05*k,.07*k,R(z+.0048),INK,{n:10})),blot(x,R(y-.2*k),.055*k,.04*k,R(z+.0048),INK,{n:10})];};
/** 스토리보드 한 칸의 그림 — 폭 .66 · 높이 .3 */
const SHOTS=[
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#f8dca8'),blot(R(x+.12),R(y+.02),.085,.085,R(z+.0016),'#e8743b'),paint([[x-.33,y-.15],[x+.33,y-.15],[x+.33,y-.03],[x+.05,y-.08],[x-.16,y+.0],[x-.33,y-.06]],R(z+.0032),'#6f9a7f')],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#a9d5e2'),...foxFace(R(x-.04),R(y-.0),.27,R(z+.0016))],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#d9e8cf'),blot(R(x-.12),R(y+.05),.05,.055,R(z+.0032),FOX),paint([[x-.2,y-.12],[x-.04,y-.12],[x-.07,y+.02],[x-.17,y+.02]],R(z+.0016),'#c9573f'),blot(R(x+.13),R(y+.03),.05,.055,R(z+.0032),'#f0c9a5'),paint([[x+.05,y-.12],[x+.21,y-.12],[x+.18,y],[x+.08,y]],R(z+.0016),'#2f6fa5')],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#33476f'),blot(R(x-.2),R(y+.07),.035,.035,R(z+.0016),'#f7efcf'),...[[-.27,.1],[-.13,.16],[.02,.12],[.15,.21],[.28,.13]].map(([u,h],i)=>paint(rect(R(x+u),R(y-.15+h/2),.12,h),R(z+.0016),i%2?'#7f95c4':'#5a73a8'))],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#f3d3c9'),paint([[x-.05,y-.12],[x+.05,y-.12],[x+.05,y+.02],[x+.02,y+.06],[x+.02,y+.12],[x-.02,y+.12],[x-.02,y+.06],[x-.05,y+.02]],R(z+.0032),'#2f8a9a'),...[[-.17,.03,.045],[.16,.06,.035],[-.12,-.07,.03],[.19,-.05,.05]].map(([u,v,q])=>blot(R(x+u),R(y+v),q,q,R(z+.0016),'#ffffff'))],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#cfe3ef'),paint(rect(x,R(y-.12),.66,.06),R(z+.0016),'#8d979c'),paint([[x-.2,y-.08],[x+.2,y-.08],[x+.2,y-.02],[x+.1,y-.0],[x+.05,y+.06],[x-.09,y+.06],[x-.14,y],[x-.2,y-.02]],R(z+.0032),'#d9b13c'),...[-.11,.11].map(u=>blot(R(x+u),R(y-.085),.035,.035,R(z+.0048),INK))],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#f6c453'),paint(Array.from({length:20},(_,i)=>{const a=i/20*PI*2,q=i%2?.07:.135;return [x+Math.cos(a)*q*1.5,y+Math.sin(a)*q];}),R(z+.0016),'#e2574c'),blot(x,y,.05,.04,R(z+.0032),'#ffffff')],
 (x,y,z)=>[paint(rect(x,y,.66,.3),z,'#e6d3e6'),paint(rect(x,y,.13,.25),R(z+.0016),INK),paint(rect(x,R(y+.01),.11,.2),R(z+.0032),'#ffffff'),paint([[x,y-.035],[x+.04,y+.02],[x+.025,y+.045],[x,y+.03],[x-.025,y+.045],[x-.04,y+.02]],R(z+.0048),'#e2574c')],
];
const storyboard=()=>{const W=3.5,H=1.56,out=[box(0,H/2,.015,W,H,.03,'wood',{finish:'wood'}),plate(0,H/2,.031,W-.08,H-.08,.004,'#cdb48c',{finish:'matte'})];
 [0,1,2,3,4,5,6,7,1,4,0,6].forEach((k,i)=>{const x=R(-1.26+(i%4)*.84),y=R(1.27-Math.floor(i/4)*.49);out.push(plate(x,R(y-.025),.0345,.74,.42,.003,'#fbfaf5',{finish:'matte'}),...SHOTS[k](x,R(y+.015),.0378),paint(rect(R(x-.08),R(y-.175),.46,.022),.0376,'#59646a'),paint(rect(R(x-.16),R(y-.21),.3,.016),.0376,'#aab3b7'));
  if(i%4<3)out.push(paint([[x+.385,y+.03],[x+.455,y],[x+.385,y-.03]],.036,'#c9473a'));});
 for(const [x,y,m,a]of [[-.02,1.44,'#f3a7b5',-.08],[1.62,.9,'#a9d8e6',.06]])out.push(plate(x,y,.041,.13,.13,.003,m,{finish:'matte',rotate:[0,0,a]}));return out;};
/** 비스듬히 세운 펜 화면 — 그리는 사람이 +Z 에 앉는다 */
const penDisplay=()=>[...pose([box(0,0,0,.66,.42,.02,INK,{finish:'satin',cornerRadius:.012}),plate(0,0,.011,.62,.38,.002,'#f7f8f6',{finish:'glow'}),paint(rect(-.29,0,.035,.38),.0136,'#3a454b'),...['#e2574c','#f6c453','#5fae7a','#3f8fd0','#8e6cc4'].map((m,i)=>blot(-.29,R(.14-i*.07),.011,.011,.0152,m,{n:8})),blot(.03,-.12,.12,.14,.0128,FOX),blot(.03,-.13,.07,.11,.0144,CREAM),...foxFace(.03,.05,.24,.0152),paint(rect(.24,.1,.07,.12),.0136,'#dfe6e8'),paint(rect(.24,-.06,.07,.12),.0136,'#dfe6e8')],0,.13,0,[-1.18,0,0]),...[-.2,.2].map(x=>tube([[x,.2,-.17],[x,.01,-.19]],.011,DARK)),box(0,.006,-.19,.5,.012,.05,DARK,{finish:'satin'})];
/** 광고 주인공 — 손을 흔드는 여우 */
const foxFigure=()=>{const F={finish:'satin'};return [disc(0,.02,0,.34,.04,'#eef0ee',{finish:'satin'}),...[-1,1].flatMap(s=>[ball(s*.11,.13,.02,.09,.1,.11,FOX,F),ball(s*.11,.075,.09,.085,.045,.12,CREAM,F)]),ball(0,.42,0,.2,.27,.18,FOX,F),ball(0,.39,.08,.14,.21,.12,CREAM,F),ball(-.24,.44,.02,.06,.17,.06,FOX,{...F,rotate:[0,0,-.5]}),ball(.27,.64,.02,.06,.17,.06,FOX,{...F,rotate:[0,0,-2.5]}),ball(.36,.78,.03,.065,.065,.06,CREAM,F),
 ball(0,.86,0,.27,.235,.22,FOX,F),ball(0,.79,.13,.17,.12,.13,CREAM,F),ball(0,.82,.262,.035,.028,.02,INK,{finish:'gloss'}),...[-1,1].flatMap(s=>[ball(s*.105,.9,.198,.032,.045,.02,INK,{finish:'gloss'}),{shape:'cylinder',position:[R(s*.17),1.09,0],size:[.09,.22,.05],material:FOX,top:.05,sides:12,...F,rotate:[0,0,R(-s*.2)]}]),ball(-.2,.3,-.2,.1,.26,.1,FOX,{...F,rotate:[-.7,0,.5]}),ball(-.3,.48,-.32,.075,.1,.075,CREAM,F),box(0,.625,.0,.31,.06,.27,'#2f6fa5',{finish:'fabric',cornerRadius:.028}),box(.09,.52,.17,.07,.18,.02,'#2f6fa5',{finish:'fabric',rotate:[-.2,0,.15]})];};

// ── 보도국 ──
/** 세계 시각 — 다섯 시계와 아래 붉은 속보 띠 */
const newsClocks=()=>{const W=4.3,out=[box(0,.31,.02,W,.62,.04,'#24323f',{finish:'satin',cornerRadius:.01}),plate(0,.045,.0425,W-.04,.075,.005,'#c9302c',{finish:'glow'}),...[[-1.72,.66],[-.86,.7],[.0,.6],[.84,.74],[1.68,.62]].map(([x,w])=>paint(rect(x,.045,w,.022),.0468,'#ffffff',{finish:'glow'}))];
 [[10,8],[2,24],[4,49],[8,14],[11,36]].forEach(([h,m],i)=>{const x=R(-1.7+i*.85),y=.375,a=m/60*PI*2,b=(h%12+m/60)/12*PI*2,hand=(t,l,w,z)=>{const [c,s]=[Math.sin(t),Math.cos(t)];return paint([[x-s*w-c*.02,y+c*w-s*.02],[x+s*w-c*.02,y-c*w-s*.02],[x+c*l+s*w*.5,y+s*l-c*w*.5],[x+c*l-s*w*.5,y+s*l+c*w*.5]],z,INK);};
  out.push(cyl(x,y,.05,.205,.03,STEEL,{rotate:[HALF,0,0],finish:'steel'}),cyl(x,y,.0665,.182,.006,'#fbfcfb',{rotate:[HALF,0,0],finish:'satin'}),...Array.from({length:12},(_,k)=>{const t=k*PI/6,q=k%3?.158:.15,l=k%3?.018:.036,c=Math.sin(t),s=Math.cos(t);return paint([[x+c*(q-l/2)-s*.005,y+s*(q-l/2)+c*.005],[x+c*(q-l/2)+s*.005,y+s*(q-l/2)-c*.005],[x+c*(q+l/2)+s*.005,y+s*(q+l/2)-c*.005],[x+c*(q+l/2)-s*.005,y+s*(q+l/2)+c*.005]],.0712,'#59646a');}),hand(b,.092,.0095,.0728),hand(a,.142,.0065,.0744),dot(x,y,.074,.013,'#c9302c'),paint(rect(x,.115,.36,.045),.0416,'#e9eef0',{finish:'glow'}));});return out;};
/** 둥근 데스크 — 안쪽 기둥을 두고 빙 둘러앉는다(지름 2.1) */
const newsHub=()=>{const ring=(a,b,h,y,m,o={})=>ext('y',oval(a,a,0,0,40),h,m,{at:y,holes:[oval(b,b,0,0,32)],...o});return [surface(ring(1.05,.4,.035,.7375,'#f2f3f0',{finish:'satin',bevel:.008})),ring(1.052,1.03,.02,.715,'#c9302c',{finish:'gloss'}),ring(.74,.66,.72,.36,'#33424e',{finish:'satin'}),ring(.7415,.72,.05,.62,'#c9302c',{finish:'glow'}),cyl(0,.5,0,.4,1.0,'#33424e',{finish:'satin'}),disc(0,1.01,0,.42,.03,'#24323f',{finish:'satin'}),
 ...[45,165,285].flatMap(d=>{const a=d*PI/180;return [box(R(Math.sin(a)*.86),.36,R(Math.cos(a)*.86),.05,.7,.3,'#59646a',{finish:'paint',rotate:[0,R(a),0]})];}),tube([[0,1.0,0],[0,1.32,0]],.02,STEEL),cyl(0,1.4,0,.075,.18,'#e2574c',{finish:'glow'}),disc(0,1.5,0,.085,.02,INK)];};
/** 막대에 건 신문 — 벽에 붙는다 */
const newsRack=()=>{const out=[...[-.66,.66].map(x=>box(x,.7,.06,.05,1.4,.12,'wood',{finish:'wood'})),box(0,1.38,.04,1.37,.05,.08,'wood',{finish:'wood'}),box(0,.05,.04,1.37,.05,.08,'wood',{finish:'wood'})];
 for(let i=0;i<4;i++){const y=R(1.3-i*.27),z=R(.13+i*.045),h=.4;out.push(tube([[-.72,y,z],[.72,y,z]],.014,'wood',{finish:'wood'}),...pose([plate(0,-h/2,.0,1.08,h,.012,'#efece2',{finish:'matte'}),paint(rect(0,-.05,.96,.05),.0078,'#3a4348'),paint(rect(-.27,-.2,.4,.18),.0078,cycle(['#8fa9b8','#b9a58a','#93a98f','#a99bb0'],i)),...[0,1,2,3,4].map(k=>paint(rect(.24,R(-.13-k*.05),.44,.02),.0078,'#9aa1a3')),paint(rect(-.27,-.33,.4,.018),.0078,'#9aa1a3')],0,y,z,[.16,0,0]));}return out;};
/** 끈으로 묶은 신문 더미 */
const newsBundles=()=>[[-.36,0,0,.3,0],[.12,.03,0,.36,8],[-.12,.0,.36,.2,-12]].flatMap(([x,z,y,h,a])=>spin([...Array.from({length:Math.round(h/.04)},(_,i)=>flat(R((i%3-1)*.004),R(.02+i*.04),R((i%2)*.005),.42,.036,.31,i%2?'#e6e2d6':'#f3f0e6',{finish:'matte'})),flat(-.02,R(h+.001),-.07,.34,.003,.05,'#3a4348'),flat(-.1,R(h+.001),.05,.17,.003,.14,'#8fa9b8'),...[0,1,2].map(k=>flat(.1,R(h+.001),R(.0+k*.045),.16,.003,.018,'#9aa1a3')),box(0,R(h/2+.004),0,.014,R(h+.006),.325,'#c9302c'),box(0,R(h/2+.004),0,.434,R(h+.006),.014,'#c9302c')],a,x,y,z));
/** 취재용 마이크 세 개 — 색 상자가 끼워져 있다 */
const newsMics=()=>[slab(0,.012,0,.44,.024,.16,DARK,{finish:'satin',r:.02}),...['#2f6fb5','#e8a13a','#c9302c'].flatMap((m,i)=>{const x=R(-.14+i*.14);return [cyl(x,.13,0,.015,.22,INK,{finish:'satin',sides:14}),box(x,.215,0,.075,.07,.075,m,{finish:'gloss',cornerRadius:.006}),box(x,.215,.0385,.04,.03,.002,'#ffffff'),ball(x,.29,0,.032,.036,.032,'#59646a',{finish:'steel',segments:[12,9]})];})];

// ── 편집실 ──
/** 편집 콘솔 — 가운데 비스듬한 판에 색색 클립이 놓인 타임라인, 양옆은 스피커 자리. 화면은 뒤 선반(윗면)에 올린다 */
const editConsole=()=>{const W=2.9,wing=.5,cw=W-wing*2,out=[...[-1,1].flatMap(s=>[box(R(s*(W/2-wing/2)),.47,0,wing,.94,.95,'#3a4349',{finish:'satin',cornerRadius:.012}),slab(R(s*(W/2-wing/2)),.952,0,R(wing+.01),.024,.97,'wood',{finish:'wood',r:.012})]),
  surface(flat(0,.952,-.375,cw,.024,.22,'wood',{finish:'wood'})),plate(0,.5,-.47,cw,.96,.02,'#3a4349'),flat(0,.75,.19,cw,.03,.57,'#4a545a',{finish:'satin'}),flat(0,.752,.473,cw,.034,.02,'wood',{finish:'wood'}),ext('x',[[-.27,.94],[-.485,.94],[-.485,.72],[-.05,.72],[-.05,.765]],cw,'#2b3338')];
 // 비스듬한 판 위의 타임라인 — 눈금 · 다섯 줄의 클립 · 재생 막대
 const L=1.8,T=[],row=(y,h,m,list)=>list.forEach(([a,b],i)=>T.push(paint(rect(R(-L/2+(a+b)/2*L),y,R((b-a)*L-.008),h),.006,Array.isArray(m)?cycle(m,i):m,{finish:'glow'})));
 T.push(plate(0,0,.0,L+.04,.264,.008,'#12181c',{finish:'gloss'}));for(let i=0;i<=18;i++)T.push(paint(rect(R(-L/2+i*L/18),R(.121-(i%3?.0:.003)),.004,i%3?.01:.018),.006,'#8b979d',{finish:'glow'}));
 row(.085,.036,['#b57fe0','#e07fb5'],[[.12,.24],[.34,.52],[.7,.82]]);row(.042,.042,['#4f9fe0','#6fb4ea'],[[0,.13],[.13,.31],[.31,.47],[.47,.66],[.66,.79],[.79,1]]);row(-.003,.034,'#5fc48a',[[0,.31],[.31,.66],[.68,1]]);row(-.044,.034,'#e6b84a',[[.05,.42],[.5,.9]]);row(-.085,.034,'#58c4c0',[[.0,.2],[.28,.6],[.66,.96]]);
 T.push(paint(rect(.17,0,.007,.25),.0076,'#ff5a4a',{finish:'glow'}),paint([[.14,.128],[.2,.128],[.17,.1]],.0092,'#ff5a4a',{finish:'glow'}));out.push(...pose(T,0,.862,-.157,[-(HALF-.67),0,0]));
 // 색 키 자판 · 조그 휠 · 색 보정 공
 out.push(box(-.42,.774,.24,.5,.02,.18,'#dfe3e4',{finish:'satin',cornerRadius:.006}));for(let r=0;r<4;r++)for(let c=0;c<9;c++)out.push(flat(R(-.632+c*.053),.787,R(.176+r*.043),.045,.008,.035,cycle(['#f4f5f3','#e2574c','#f4f5f3','#4f9fe0','#5fc48a','#f6c453','#f4f5f3','#b57fe0'],r*3+c*5+(c>4?1:0))));
 out.push(disc(.12,.783,.24,.085,.036,'#c9d0d3',{finish:'steel'}),disc(.12,.803,.24,.06,.01,INK,{finish:'satin'}),ball(.155,.808,.24,.012,.006,.012,'#8b979d'),...[.42,.6,.78].flatMap((x,i)=>[cyl(x,.774,.24,.07,.018,DARK,{finish:'satin',sides:20}),ball(x,.79,.24,.045,.036,.045,['#e2574c','#5fc48a','#4f9fe0'][i],{finish:'gloss',segments:[14,10]})]));return out;};
/** 벽 흡음판 — 천 판과 나무 확산판 */
const acousticWall=()=>{const out=[],C=['#5f7f95','#8fa9b5','#d9a35a'];for(const [i,x]of [-1.2,-.4,1.2].entries())out.push(soft(x,.55,.05,.76,1.08,.09,C[i],{radius:.03,finish:'fabric'}));out.push(plate(.4,.545,.015,.76,1.09,.03,'wood',{finish:'wood',tone:-.3}));for(let c=0;c<6;c++)for(let r=0;r<7;r++){const d=R(.03+((c*5+r*3)%4)*.022);out.push(plate(R(.088+c*.125),R(.092+r*.153),R(.03+d/2),.117,.145,d,'wood',{finish:'wood',tone:R(((c+r*2)%3-1)*.12)}));}return out;};
/** 벽을 가로지르는 필름 — 다섯 장면 */
const filmStrip=()=>{const W=3.3,out=[plate(0,.24,.012,W,.48,.024,'#1c2023',{finish:'satin'})];for(let i=0;i<22;i++)for(const y of [.035,.445])out.push(plate(R(-1.575+i*.15),y,.0245,.07,.036,.002,'#f4f1e8'));[0,3,1,5,6].forEach((k,i)=>out.push(...pose(SHOTS[k](0,0,.0016).map(p=>p),R(-1.31+i*.655),.24,.0245)));return out;};

// ── 중계차 — 가까운 쪽 옆판과 지붕을 잘라 낸 트럭. 앞(운전대)이 왼쪽(−X)이다 ──
const VAN='#eef1f2',FLAME='#d9502f';
/** 안쪽 벽 — 양 끝의 장비 랙과 가운데 화면 벽 자리 */
const vanWall=()=>{const W=4.86,out=[plate(0,1.15,.02,W,2.3,.04,'#566169',{finish:'satin'}),plate(0,1.36,.05,3.82,1.5,.03,'#1f262a',{finish:'satin'}),plate(0,2.21,.06,4.7,.045,.04,'#fff3cf',{finish:'glow'}),plate(0,2.306,.03,W,.012,.07,'#f6f7f4'),plate(0,.34,.05,3.82,.34,.03,'#3a444a',{finish:'steel'})];
 for(let i=0;i<14;i++)out.push(dot(R(-1.62+i*.25),R(.4-(i%2)*.1),.067,.026,cycle(['#c9d0d3','#d9b94c','#c9d0d3','#5f9fd0'],i),{sides:10}));
 for(const x of [-2.17,2.17]){out.push(box(x,1.1,.09,.46,2.08,.12,'#22292e',{finish:'satin',cornerRadius:.01}));for(let r=0;r<9;r++){const y=R(.24+r*.215);out.push(plate(x,y,.153,.4,.17,.008,r%3===1?'#3d474d':'#313a40',{finish:'steel'}));if(r%3===1)out.push(...[0,1,2].map(k=>paint(rect(R(x-.1+k*.1),y,.07,.09),.1592,cycle(['#5fd08a','#58c4c0','#f6c453'],r+k),{finish:'glow'})));else out.push(...[0,1,2,3].map(k=>paint(rect(R(x-.14+k*.06),y,.028,.028),.1592,cycle(['#5fd08a','#ffb43a','#5fd08a','#e2574c'],r*2+k),{finish:'glow'})));}}return out;};
/** 위성 안테나 접시 — 가운데가 (0, 0, 0), 위를 본다 */
const dish=r=>[lathe(0,0,0,[[0,-.012],[r*.45,.012],[r*.8,.075],[r,.15],[r,.165],[r*.8,.09],[r*.45,.026],[0,.004]],'#f4f6f6',{finish:'satin'}),...[0,120,240].map(a=>tube([[R(Math.sin(a*PI/180)*r*.86),.1,R(Math.cos(a*PI/180)*r*.86)],[0,.46,0]],.009,STEEL)),cyl(0,.45,0,.035,.09,DARK),cyl(0,-.03,0,.09,.06,DARK)];
/** 운전대 — 지붕에 위성 안테나 */
const vanCab=()=>{const D=2.2,G={finish:'gloss'},line=[[.76,.32],...arc(-.18,.36,.44,-5,185,12).map(([x,y])=>[x,y]),[-.78,.32],[-.8,1.02],[-.7,1.16],[-.4,2.12],[.76,2.12]],F=D/2;
 return [ext('z',line,D,VAN,{...G,bevel:.03}),ext('z',[[-.715,1.2],[-.435,2.06],[-.415,2.05],[-.695,1.19]],1.92,'#26313a',G),paint([[-.56,1.24],[-.32,1.98],[.2,1.98],[.2,1.24]],R(F+.0025),'#26313a',G),plate(.3,1.1,F,.012,1.5,.008,'#9aa5aa'),box(.12,1.08,R(F+.008),.15,.03,.016,DARK,{finish:'satin'}),
  ...[[.92,.09,FLAME],[.8,.05,'#f0a53a']].map(([y,h,m])=>plate(.1,y,R(F+.002),1.36,h,.006,m,G)),box(-.77,.62,.0,.08,.16,1.9,DARK,{finish:'satin',cornerRadius:.02}),...[-.78,.78].map(z=>box(-.79,.82,z,.06,.14,.34,'#fff6d8',{finish:'glow',cornerRadius:.03})),box(-.78,.42,0,.12,.18,2.2,DARK,{finish:'satin',cornerRadius:.03}),
  ...[-1,1].flatMap(s=>[...wheel(-.18,.36,s*.98,.36,{axis:'z',width:.24}),tube([[-.52,1.5,s*F],[-.6,1.55,s*(F+.14)]],.014,DARK),box(-.6,1.52,s*(F+.16),.05,.3,.14,DARK,{finish:'satin',cornerRadius:.02})]),
  plate(.755,1.2,0,.02,1.7,2.1,'#dfe4e5'),cyl(.16,2.2,0,.17,.16,DARK,{finish:'paint'}),...pose(dish(.52),.16,2.44,.02,[.62,0,-.5])];};
const vanCut=()=>{const W=4.86,hub=[.92,1.72],arch=x=>arc(x,.33,.39,195,-15,10);return [ext('z',[[-W/2,.2],...hub.flatMap(arch),[W/2,.2],[W/2,.78],[-W/2,.78]],.06,VAN,{at:0,finish:'gloss'}),plate(0,.788,0,W,.016,.1,'#f6f7f4'),plate(-.0,.7,.032,W-.02,.06,.004,FLAME,{finish:'gloss'}),paint([[-W/2+.01,.56],[W/2-.01,.66],[W/2-.01,.6],[-W/2+.01,.48]],.0335,'#f0a53a',{finish:'gloss'}),...[-1.9,-1.2,-.5].flatMap(x=>[plate(x,.38,.032,.6,.24,.004,'#dfe4e5'),box(R(x+.2),.38,.04,.08,.03,.012,DARK)]),
  ...hub.flatMap(x=>[ext('z',arc(x,.33,.385,195,-15,10),.05,'#15191c',{at:-.02}),cyl(x,.33,0,.33,.16,'#23282b',{rotate:[HALF,0,0],finish:'rubber'}),cyl(x,.33,.082,.18,.012,'#c3cacd',{rotate:[HALF,0,0],finish:'steel',sides:20}),cyl(x,.33,.09,.06,.012,'#5b6468',{rotate:[HALF,0,0],sides:12})]),box(W/2-.1,.5,.032,.08,.18,.03,'#c9473a',{finish:'gloss',cornerRadius:.02})];};
/** 제작 데스크 — 화면 전환 버튼과 손잡이, 음향 페이더, 인터컴 */
const vanDesk=()=>{const W=3.5,D=.64,y=.756,out=[surface(slab(0,.73,0,W,.035,D,'#59646b',{r:.03,finish:'satin'})),...[-1.68,-.02,1.68].map(x=>box(x,.36,-.05,.05,.72,.5,'#3a444a',{finish:'paint'})),plate(0,.42,-.28,W-.1,.5,.02,'#3a444a',{finish:'paint'}),box(-.72,y,.04,1.36,.03,.42,INK,{finish:'satin',cornerRadius:.008}),box(.55,y,.04,.98,.03,.42,'#2b3338',{finish:'satin',cornerRadius:.008})];
 for(let r=0;r<3;r++)for(let c=0;c<11;c++)out.push(flat(R(-1.31+c*.088),R(y+.018),R(-.09+r*.105),.066,.008,.072,r===0&&c===2?'#ff4d3d':r===1&&c===4?'#5fe08a':c>7?'#ffc45a':r===2?'#7fb7e6':'#e9eef0',{finish:'glow'}));
 out.push(tube([[-.24,y+.01,.12],[-.24,y+.13,.06],[-.12,y+.13,.06],[-.12,y+.01,.12]],.011,STEEL,{bend:.02,finish:'chrome'}),flat(-.18,y+.018,.02,.16,.006,.3,'#59646a'));
 for(let c=0;c<9;c++){const x=R(.14+c*.1);out.push(flat(x,R(y+.017),.1,.012,.004,.2,'#0f1417'),flat(x,R(y+.024),R(.06+((c*5)%4)*.035),.05,.014,.034,c===4?'#e2574c':'#e9eef0'),cyl(x,R(y+.024),-.09,.02,.02,cycle(['#58c4c0','#f6c453','#c9d0d3'],c),{sides:12}));}
 return out;};
const vanFloor=()=>[flat(0,.004,0,4.9,.008,2.42,'#6b757b',{finish:'rubber'}),flat(0,.0085,.3,4.4,.002,.9,'#7f8a90',{finish:'rubber'})];
/** 장비 상자 — 은색 모서리와 걸쇠, 바퀴 */
const flightCase=(w,h,d,y)=>[box(0,R(y+h/2),0,w,h,d,'#23292d',{finish:'satin',cornerRadius:.008}),...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[plate(R(sx*(w/2-.008)),R(y+h/2),R(sz*(d/2-.008)),.03,R(h+.006),.03,STEEL,{finish:'steel'}),ball(R(sx*(w/2-.012)),R(y+h-.012),R(sz*(d/2-.012)),.03,.03,.03,STEEL,{finish:'steel',segments:[8,6]})])),...[0,R(h*.66),h].flatMap((v,i)=>[-1,1].map(sz=>plate(0,R(y+Math.min(h-.01,Math.max(.01,v))),R(sz*(d/2-.004)),R(w-.02),i===1?.03:.026,.016,STEEL,{finish:'steel'}))),...[-.28,.28].map(k=>box(R(k*w),R(y+h*.66),R(d/2+.004),.09,.07,.016,'#8b979d',{finish:'steel'})),tube([[-.07,R(y+h*.32),R(d/2)],[-.07,R(y+h*.32),R(d/2+.03)],[.07,R(y+h*.32),R(d/2+.03)],[.07,R(y+h*.32),R(d/2)]],.01,'#8b979d',{bend:.01})];
const flightCases=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>castor(sx*.34,sz*.22,{r:.045}))),...flightCase(.86,.52,.6,.1),...pose(flightCase(.74,.36,.52,0),-.04,.625,-.02,[0,.06,0])];

// ── 의상 · 소품 ──
const GOLD='#d9ad45',IVORY='#e9dfce';
/** 목 없는 인체 받침 위의 머리 */
const formHead=y=>[cyl(0,R(y-.1),0,.045,.1,IVORY,{finish:'satin'}),ball(0,y,0,.082,.108,.09,IVORY,{finish:'satin'})];
const formBase=()=>[disc(0,.012,0,.24,.024,DARK,{finish:'paint'}),cyl(0,.1,0,.018,.2,STEEL)];
const cloth=(profile,m,z=.74,o={})=>lathe(0,0,0,profile,m,{size:[1,1,z],finish:'fabric',...o});
/** 임금의 붉은 옷 — 금빛 둥근 무늬와 검은 관 */
const costumeKing=()=>{const C='#b8322f';return [...formBase(),cloth([[0,.09],[.36,.09],[.32,.5],[.235,.98],[.225,1.1],[.25,1.3],[.12,1.44],[0,1.45]],C),...[-1,1].flatMap(s=>[soft(s*.33,1.02,.02,.17,.7,.3,C,{radius:.05,finish:'fabric',rotate:[0,0,s*.2]}),box(s*.405,.7,.02,.15,.05,.3,GOLD,{finish:'fabric',rotate:[0,0,s*.2],cornerRadius:.01}),cyl(s*.23,1.27,.07,.07,.02,GOLD,{rotate:[HALF,0,s*.5],finish:'satin',sides:18})]),cyl(0,1.13,.17,.1,.02,GOLD,{rotate:[HALF,0,0],finish:'satin',sides:22}),cyl(0,1.13,.183,.06,.008,'#f0cf7a',{rotate:[HALF,0,0],finish:'satin',sides:18}),cloth([[.236,-.03],[.246,0],[.236,.03]],'#3a2c24',.76,{position:[0,.97,0],finish:'satin'}),...[-.12,0,.12].map(x=>box(x,.97,R(.187-Math.abs(x)*.18),.07,.05,.012,GOLD,{finish:'gloss'})),
 ...[-1,1].map(s=>box(s*.045,1.38,.095,.035,.17,.02,'#f7f3e8',{finish:'fabric',rotate:[-.35,0,s*.5]})),...formHead(1.6),cyl(0,1.685,0,.098,.09,INK,{finish:'fabric'}),ball(0,1.75,-.035,.085,.075,.07,INK,{finish:'fabric'}),...[-1,1].map(s=>ball(s*.055,1.8,-.09,.028,.085,.012,INK,{finish:'fabric',rotate:[0,0,-s*.35]}))];};
/** 한복 — 노란 저고리와 붉은 치마 */
const costumeHanbok=()=>[...formBase(),cloth([[0,.05],[.45,.05],[.44,.16],[.36,.62],[.22,1.04],[.17,1.16],[0,1.17]],'#c8435c',.86),cloth([[.452,.05],[.462,.09],[.452,.14]],'#f0cf7a',.86),cloth([[0,1.1],[.205,1.1],[.2,1.26],[.185,1.36],[.1,1.44],[0,1.45]],'#eecb5a',.72),
 ...[-1,1].flatMap(s=>[ext('z',[[s*.12,1.41],[s*.3,1.3],[s*.47,.98],[s*.42,.86],[s*.27,.9],[s*.17,1.12]],.15,'#eecb5a',{at:.01,finish:'fabric',bevel:.03}),box(s*.445,.925,.01,.07,.14,.155,'#c8435c',{finish:'fabric',rotate:[0,0,s*.42],cornerRadius:.01}),box(s*.05,1.335,.128,.04,.2,.014,'#fbf8ef',{finish:'fabric',rotate:[-.2,0,s*.42]})]),ext('z',[[.02,1.24],[.06,1.25],[.1,.78],[.04,.76]],.012,'#c8435c',{at:.158,finish:'fabric'}),ext('z',[[.0,1.25],[.04,1.24],[.03,.88],[-.03,.9]],.012,'#c8435c',{at:.17,finish:'fabric'}),box(.03,1.24,.16,.09,.05,.03,'#c8435c',{finish:'fabric',cornerRadius:.012}),
 ...formHead(1.6),ball(0,1.635,-.018,.092,.095,.092,INK,{finish:'fabric'}),ball(0,1.6,-.1,.055,.055,.045,INK,{finish:'fabric'}),tube([[-.13,1.6,-.11],[.13,1.6,-.11]],.01,GOLD,{finish:'gloss'})];
/** 기사 갑옷 — 깃을 꽂은 투구, 방패와 칼 */
const costumeArmour=()=>{const S={finish:'steel'},M='#cdd5d8';return [disc(0,.015,0,.34,.03,'wood',{finish:'wood',tone:-.3}),...[-1,1].flatMap(s=>[ball(s*.12,.08,.06,.07,.055,.13,M,S),cyl(s*.12,.32,0,.068,.42,M,{...S,top:1.12}),ball(s*.12,.54,.02,.08,.07,.085,'#e0e6e8',S),cyl(s*.12,.76,0,.088,.38,M,{...S,top:1.1}),ball(s*.29,1.36,0,.125,.1,.125,'#e0e6e8',S),cyl(s*.34,1.14,.02,.055,.34,M,{...S,rotate:[-.15,0,s*.12]}),cyl(s*.36,.9,.1,.05,.28,M,{...S,rotate:[-.7,0,0]}),ball(s*.36,.82,.21,.05,.05,.055,M,S)]),
 cloth([[0,.84],[.24,.84],[.25,.94],[.18,1.02],[.23,1.26],[.21,1.38],[.1,1.46],[0,1.46]],M,.78,S),plate(0,.92,.17,.2,.24,.012,'#b8322f',{finish:'fabric'}),plate(0,.92,.177,.04,.24,.004,GOLD,{finish:'satin'}),plate(0,1.2,.176,.014,.32,.01,'#f1f4f5',{finish:'steel'}),
 cyl(0,1.5,0,.09,.08,M,S),lathe(0,1.52,0,[[0,0],[.118,0],[.125,.1],[.118,.2],[.075,.27],[0,.29]],'#e0e6e8',S),box(0,1.62,.112,.16,.022,.03,INK),...[-.045,0,.045].map(x=>box(x,1.565,.117,.012,.05,.02,INK)),ball(0,1.86,-.05,.03,.09,.13,'#b8322f',{finish:'fabric'}),ball(0,1.8,-.15,.028,.1,.06,'#b8322f',{finish:'fabric'}),
 ...spin([ext('z',[[-.17,.24],[.17,.24],[.17,.0],[.1,-.19],[0,-.28],[-.1,-.19],[-.17,0]],.03,'#2f5f96',{at:0,finish:'gloss',bevel:.008}),plate(0,-.0,.0175,.05,.48,.004,GOLD,{finish:'satin'}),plate(0,.06,.0175,.32,.05,.004,GOLD,{finish:'satin'})],-24,-.38,.86,.28),plate(.38,.5,.26,.04,.9,.012,'#e6ecee',{finish:'chrome'}),box(.38,.94,.26,.2,.03,.03,GOLD,{finish:'steel'}),cyl(.38,1.02,.26,.016,.14,'#5a3a2a')];};
/** 공연 의상이 걸린 행거 — 옷마다 모양이 다르다 */
const costumeRail=()=>{const W=1.9,out=[...[-1,1].flatMap(s=>[tube([[s*(W/2-.05),.07,0],[s*(W/2-.05),1.72,0]],.016,STEEL),tube([[s*(W/2-.05),.07,-.26],[s*(W/2-.05),.07,.26]],.018,STEEL),...castor(s*(W/2-.05),-.24,{r:.032}),...castor(s*(W/2-.05),.24,{r:.032})]),tube([[-W/2+.05,1.72,0],[W/2-.05,1.72,0]],.016,STEEL,{finish:'chrome'}),tube([[-W/2+.05,.16,0],[W/2-.05,.16,0]],.014,STEEL)];
 const robe=(x,L,m,trim,{flare=.3,sleeve=.42,t=.075}={})=>{const y=1.6,q=[[0,y],[.09,y-.03],[.2,y-.1],[.24,y-.12],[.24+.05,y-.12-sleeve],[.17,y-.14-sleeve],[.17,y-.3],[flare,y-L],[-flare,y-L],[-.17,y-.3],[-.17,y-.14-sleeve],[-.29,y-.12-sleeve],[-.24,y-.12],[-.2,y-.1],[-.09,y-.03]];
  out.push(ext('x',q,t,m,{at:x,bevel:.018,finish:'fabric'}),ext('x',[[-flare+.004,y-L+.004],[flare-.004,y-L+.004],[flare-.02,y-L+.09],[-flare+.02,y-L+.09]],R(t+.006),trim,{at:x,finish:'fabric'}),ext('x',[[.03,y-.02],[.075,y-.05],[.05,y-.42],[.005,y-.42]],R(t+.006),trim,{at:x,finish:'fabric'}),tube([[x,1.735,0],[x,1.6,0]],.005,STEEL));};
 robe(-.76,1.24,'#7a3fa0','#d9ad45');robe(-.55,1.06,'#2f5f96','#f4f1e4');robe(-.34,1.3,'#b8322f','#d9ad45',{flare:.32,sleeve:.56});robe(-.13,.96,'#24323f','#d9ad45',{flare:.24});robe(.08,1.16,'#e7a0b4','#fbf3f0',{flare:.33,sleeve:.2});robe(.29,1.1,'#3f8a6a','#eecb5a');robe(.5,1.3,'#1f2226','#b8322f',{flare:.33});robe(.71,1.0,'#eee4cf','#8a6238',{sleeve:.5});return out;};
/** 소품 선반 — 모자와 왕관, 가면과 가발, 등과 전화기, 구두 */
const propShelf=()=>{const W=1.8,H=1.95,ys=[.1,.55,1.0,1.45],out=[...[-1,1].map(s=>box(s*(W/2-.015),H/2,0,.03,H,.42,'wood',{finish:'wood'})),plate(0,H/2,-.2,W-.03,H,.012,'#efe6d6',{finish:'matte'}),...[...ys,1.93].map(y=>flat(0,R(y-.012),0,W-.06,.024,.41,'wood',{finish:'wood'}))],q={finish:'satin'},P=(x,y,parts)=>out.push(...pose(parts,x,y,.03));
 // 맨 위 — 중산모 · 왕관 · 밀짚모자 · 마녀 모자
 P(-.66,ys[3],[disc(0,.01,0,.16,.014,INK,{finish:'fabric'}),cyl(0,.1,0,.095,.17,INK,{finish:'fabric'}),cyl(0,.035,0,.098,.035,'#b8322f')]);P(-.22,ys[3],[soft(0,.045,0,.3,.09,.26,'#8a2f4a',{radius:.04}),lathe(0,.09,0,[[.1,0],[.112,.1],[.104,.1],[.094,0]],GOLD,{finish:'steel'}),...[0,1,2,3,4,5].map(i=>{const a=i*PI/3;return ball(R(Math.sin(a)*.106),.21,R(Math.cos(a)*.106),.02,.03,.02,i%2?'#e2574c':GOLD,{finish:'gloss',segments:[8,6]});})]);
 P(.24,ys[3],[disc(0,.012,0,.17,.014,'#dcb978',{finish:'fabric'}),ball(0,.05,0,.1,.09,.1,'#dcb978',{finish:'fabric'}),cyl(0,.035,0,.104,.03,'#2f5f96')]);P(.66,ys[3],[disc(0,.01,0,.16,.014,'#3d2a55',{finish:'fabric'}),{...cyl(0,.2,0,.1,.38,'#3d2a55',{finish:'fabric'}),top:.08},cyl(0,.05,0,.1,.03,'#d9822b')]);
 // 가발 두 개와 가면 둘
 for(const [x,m,k]of [[-.66,'#e6c25a',1],[-.3,'#b0452f',0]])P(x,ys[2],[cyl(0,.05,0,.05,.1,IVORY,q),ball(0,.19,.01,.075,.1,.082,IVORY,q),ball(0,.235,-.02,.1,.095,.1,m,{finish:'fabric'}),...[-1,1].map(s=>ball(s*.085,k?.13:.16,-.01,.045,k?.13:.09,.06,m,{finish:'fabric'}))]);
 for(const [x,m,smile]of [[.14,'#f7f3ea',1],[.52,'#d9ad45',-1]])P(x,ys[2],[ball(0,.19,.0,.115,.15,.05,m,{finish:'gloss'}),...[-1,1].map(s=>ball(s*.042,.215,.044,.024,.014,.012,INK,{segments:[8,6]})),tube([[-.05,R(.12+smile*.015),.046],[0,R(.12-smile*.018),.052],[.05,R(.12+smile*.015),.046]],.009,'#b8322f',{bend:.03}),tube([[0,.05,-.02],[0,.01,-.06]],.01,DARK)]);
 // 등잔 · 붉은 전화기 · 지구본 자리의 금 트로피 · 책
 P(-.62,ys[1],[cyl(0,.02,0,.075,.04,DARK),cyl(0,.14,0,.06,.18,'#ffd98a',{finish:'glow'}),...[0,1,2,3].map(i=>{const a=i*HALF+.78;return cyl(R(Math.sin(a)*.068),.14,R(Math.cos(a)*.068),.007,.2,DARK);}),{...cyl(0,.27,0,.085,.07,DARK),top:.3},tube([[-.05,.3,0],[-.04,.37,0],[.04,.37,0],[.05,.3,0]],.007,DARK,{bend:.03})]);
 P(-.16,ys[1],[ext('x',[[-.1,0],[.12,0],[.06,.1],[-.06,.13],[-.1,.12]],.2,'#c9302c',{finish:'gloss',bevel:.012}),cyl(0,.075,.085,.05,.02,'#f4f1e8',{rotate:[-.95+HALF,0,0],sides:18}),soft(0,.165,-.02,.28,.05,.06,'#c9302c',{radius:.022,finish:'gloss'}),...[-.11,.11].map(x=>ball(x,.15,-.02,.035,.03,.04,'#c9302c',{finish:'gloss'}))]);P(.28,ys[1],[disc(0,.02,0,.06,.04,'#5a3a2a'),lathe(0,.04,0,[[.02,0],[.015,.06],[.05,.12],[.08,.24],[.07,.24],[0,.1]],GOLD,{finish:'steel'}),...[-1,1].map(s=>tube([[s*.065,.24,0],[s*.12,.22,0],[s*.11,.15,0],[s*.05,.14,0]],.008,GOLD,{finish:'steel',bend:.03}))]);P(.62,ys[1],[box(0,.03,0,.24,.05,.2,'#7a3a34',q),box(.01,.08,0,.22,.045,.19,'#2f5f56',q),box(-.01,.125,.0,.23,.045,.18,'#c9a35a',q)]);
 // 구두 — 장화 · 하이힐 · 갈색 단화
 for(const [x,m,h]of [[-.66,'#4a3428',.3],[-.2,'#b8322f',.1],[.24,'#24282c',.26],[.64,'#8a5a34',.1]])P(x,ys[0],[-.07,.07].flatMap(d=>[ext('x',[[-.09,0],[.14,0],[.15,.045],[.05,.09],[.03,h],[-.08,h],[-.09,.1]],.08,m,{at:d,finish:'leather',bevel:.014})]));return out;};
/** 재봉대 — 재봉틀과 실, 흘러내린 붉은 천 */
const sewingTable=()=>{const W=1.5,D=.68,y=.74,B='#f1f3f2';return [surface(slab(0,.725,0,W,.03,D,'wood',{r:.02,finish:'wood'})),...[-1,1].map(s=>box(s*(W/2-.05),.355,0,.04,.71,D-.12,DARK,{finish:'paint'})),box(0,.62,-.24,W-.14,.16,.02,DARK,{finish:'paint'}),
 box(-.08,R(y+.035),-.06,.46,.07,.2,B,{finish:'gloss',cornerRadius:.02}),box(.1,R(y+.2),-.08,.12,.28,.13,B,{finish:'gloss',cornerRadius:.025}),box(-.08,R(y+.31),-.08,.44,.1,.13,B,{finish:'gloss',cornerRadius:.035}),box(-.25,R(y+.22),-.08,.09,.16,.12,B,{finish:'gloss',cornerRadius:.02}),cyl(-.25,R(y+.11),-.07,.006,.09,STEEL),cyl(.175,R(y+.27),-.08,.055,.03,'#2f7a8c',{rotate:[0,0,HALF],finish:'gloss'}),plate(.1,R(y+.24),-.013,.07,.07,.004,'#2f7a8c'),cyl(-.02,R(y+.4),-.08,.022,.07,'#c8435c'),
 soft(-.42,R(y+.022),.05,.5,.035,.42,'#c8435c',{radius:.016,finish:'fabric'}),ext('x',[[.24,y+.03],[.36,y+.02],[.375,y-.42],[.35,y-.42],[.34,y],[.24,y+.005]],.4,'#c8435c',{at:-.42,finish:'fabric'}),box(-.42,R(y-.4),.366,.4,.05,.022,GOLD,{finish:'fabric'}),box(.5,R(y+.012),-.2,.34,.024,.12,'wood',{finish:'wood',tone:-.2}),...['#2f7a8c','#eecb5a','#7a3fa0','#3f8a6a','#e58a4f'].map((m,i)=>cyl(R(.37+i*.065),R(y+.06),-.2,.024,.075,m,{finish:'fabric',sides:14})),...[-1,1].map(s=>tube([[R(.52+s*.03),R(y+.008),.2],[R(.5-s*.02),R(y+.008),.02]],.006,STEEL,{finish:'chrome'})),...[-1,1].map(s=>tube(Array.from({length:8},(_,i)=>[R(.52+s*.035+Math.cos(i*PI/4)*.026),R(y+.008),R(.225+Math.sin(i*PI/4)*.03)]),.005,'#e2574c',{closed:true}))];};

/** 광고 포스터 석 장 — 여우와 휴대폰 · 음료 · 도시의 옥상 광고 */
const adPosters=()=>{const out=[],frame=(x,m)=>out.push(box(x,.47,.012,.66,.94,.024,INK,{finish:'satin',cornerRadius:.004}),plate(x,.47,.0255,.61,.89,.003,m,{finish:'satin'}),paint(rect(x,.14,.42,.05),.0288,'#ffffff'),paint(rect(x,.08,.28,.028),.0288,'#ffffff'));
 frame(-.78,'#7fc4cf');out.push(...foxFace(-.78,.55,.5,.0288),paint(rect(-.6,.36,.13,.24),.0368,INK),paint(rect(-.6,.36,.11,.2),.0384,'#f6c453'));
 frame(0,'#e8743b');out.push(paint(Array.from({length:24},(_,i)=>{const a=i/24*PI*2,q=i%2?.17:.27;return [Math.cos(a)*q,.56+Math.sin(a)*q];}),.0288,'#f6c453'),paint([[-.075,.33],[.075,.33],[.075,.6],[.03,.68],[.03,.8],[-.03,.8],[-.03,.68],[-.075,.6]],.0304,'#2f8a9a'),paint(rect(0,.47,.15,.13),.032,'#ffffff'));
 frame(.78,'#33476f');for(const [u,h,m]of [[-.22,.3,'#5a73a8'],[-.08,.44,'#7f95c4'],[.09,.26,'#5a73a8'],[.22,.36,'#7f95c4']])out.push(paint(rect(R(.78+u),R(.22+h/2),.13,h),.0288,m));out.push(blot(.94,.82,.05,.05,.0288,'#f7efcf'),paint(rect(.72,.76,.3,.17),.0304,'#e2574c'),paint(rect(.72,.76,.2,.03),.032,'#ffffff'));return out;};
/** 바닥을 지나는 중계 케이블 */
const cableRun=()=>[tube([[-1.2,.014,-.7],[-1.1,.014,-.15],[-.4,.014,-.05],[-.1,.014,.4],[.5,.014,.3],[1.15,.014,.6]],.013,INK,{bend:.25,finish:'rubber',radial:6}),tube([[-.95,.014,-.7],[-.9,.014,-.3],[-.2,.014,-.25],[.2,.014,.15],[.8,.014,.1],[1.2,.014,.45]],.01,'#d9502f',{bend:.25,finish:'rubber',radial:6})];
/** 슬레이트 */
const clapper=()=>pose([box(0,.12,0,.34,.24,.016,'#22282c',{finish:'satin',cornerRadius:.004}),...[[0,.17,.3],[-.07,.115,.15],[.09,.115,.1],[0,.06,.3]].map(([x,y,w])=>paint(rect(x,y,w,.012),.0095,'#f4f1e8')),box(0,.262,.001,.34,.036,.02,'#22282c',{finish:'satin'}),...[-.12,-.02,.08].map(x=>paint([[x-.025,.246],[x+.015,.246],[x+.04,.278],[x,.278]],.0125,'#f4f1e8')),...pose([box(.17,0,0,.34,.036,.02,'#22282c',{finish:'satin'}),...[.05,.15,.25].map(x=>paint([[x-.025,-.016],[x+.015,-.016],[x+.04,.016],[x,.016]],.0115,'#f4f1e8'))],-.17,.285,.001,[0,0,.34])],0,.002,0,[-.5,0,0]);

// ── 버추얼 프로덕션 — 가운데 대형 LED 의 풍경(screen-content.js 의 movie)을 양옆으로 굽혀 잇는 날개와 촬영 크레인, 야영 세트 ──
const mixHex=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const skyAt=t=>t<.42?mixHex('#2b4a8c','#e98a5b',t/.42):t<.6?mixHex('#e98a5b','#f8d28a',(t-.42)/.18):'#f8d28a';
const RIDGES=[[.62,.2,'#8c6f9c',3],[.7,.16,'#5b4b7d',11],[.8,.12,'#2f2d52',29]];
/** 산줄기의 높이(위에서 잰 비율) — 그림과 같은 난수라 LED 가장자리에서 능선이 그대로 이어진다 */
const ridgeAt=(k,end)=>{let [b,a,,q]=RIDGES[k],v;for(let x=0;x<=(end?12:0);x++){q=(Math.imul(q,1664525)+1013904223)>>>0;v=b-a*(.3+q/4294967296*.7)*(x%2?.4:1);}return v;};
/** 날개 하나 — s=-1 왼쪽 · 1 오른쪽. 평평한 판 다섯 장을 꺾어 굽힌다(안쪽이 화면, 바깥쪽이 뼈대). LED 와 닿는 변이 원점 */
const ledWing=s=>{const H=1.826,E=.35,n=5,r=1.36,dt=84/n*PI/180,w=2*r*Math.tan(dt/2)-.004,out=[],wave=[[0,.03,-.04,.02,.05,-.02],[0,-.035,.03,-.02,.03,.0],[0,.02,-.02,.03,-.01,.02]],edge=[0,1,2].map(k=>ridgeAt(k,s>0));
 for(let i=0;i<n;i++){const t=(i+.5)*dt,parts=[plate(0,H/2,-.03,w,H,.056,'#22292e',{finish:'satin'})],Y=v=>R(H*(1-v));
  for(let b=0;b<10;b++)parts.push(plate(0,Y((b+.5)*.055),.001,w,H*.055+.001,.004,skyAt((b+.5)*.055),{finish:'glow'}));parts.push(plate(0,Y(.61),.001,w,H*.12,.004,'#f8d28a',{finish:'glow'}));
  RIDGES.forEach(([b,,m],k)=>{const a=edge[k]+wave[k][i],c=edge[k]+wave[k][i+1],mid=(a+c)/2+(k%2?.035:-.03)*(i%2?1:-1),L=s<0?c:a,Q=s<0?a:c;parts.push(paint([[-w/2,Y(.88)],[w/2,Y(.88)],[w/2,Y(Q)],[0,Y(mid)],[-w/2,Y(L)]],R(.0046+k*.0016),m,{finish:'glow'}));});
  parts.push(paint(rect(0,Y(.93),w,H*.14),.0094,'#1d1c38',{finish:'glow'}),plate(0,-.17,-.03,R(w*.96),.02,.04,DARK),...[-1,1].map(q=>plate(R(q*w*.42),-.185,-.03,.03,.33,.03,'#59646a',{finish:'steel'})),plate(0,R(H*.33),-.066,R(w*.9),.05,.02,'#59646a'),plate(0,R(H*.7),-.066,R(w*.9),.05,.02,'#59646a'));
  out.push(...pose(parts,s*r*Math.sin(t),E,r-r*Math.cos(t),[0,-s*t,0]));}
 return out;};
/** 촬영 크레인 — +Z 끝의 카메라가 세트 쪽으로 몸을 틀어 내려다본다 */
const cameraCrane=()=>{const M={finish:'paint'},A=[0,1.02,-.95],P=[0,1.28,-.1],C=[0,1.98,1.78],out=[];
 for(const d of [30,150,270]){const a=d*PI/180,x=R(Math.sin(a)*.44),z=R(Math.cos(a)*.44-.1);out.push(tube([[0,.62,-.1],[x,.1,z]],.022,DARK,M),tube([[0,.14,-.1],[x,.1,z]],.016,STEEL),...wheel(x,.065,z,.065,{width:.05}));}
 out.push(cyl(0,.86,-.1,.05,.6,DARK,M),cyl(0,1.18,-.1,.085,.1,STEEL),box(0,1.27,-.1,.16,.12,.18,DARK,{finish:'satin',cornerRadius:.02}),tube([A,P,C],.038,'#c9302c',{finish:'gloss',bend:.02}),tube([[0,1.13,-.95],[0,1.4,-.1],[0,2.06,1.7]],.012,STEEL),...[[-.55,1.142,1.265],[.5,1.53,1.63],[1.05,1.735,1.82]].map(([z,a,b])=>tube([[0,a,z],[0,b,z]],.009,STEEL)));
 out.push(...[-.11,.11].map(x=>cyl(x,1.02,-.95,.15,.07,INK,{rotate:[0,0,HALF],finish:'satin'})),...[-.2,.2].map(x=>cyl(x,1.02,-.95,.11,.05,'#59646a',{rotate:[0,0,HALF],finish:'satin'})),tube([[-.24,1.02,-.95],[.24,1.02,-.95]],.016,STEEL),tube([[-.3,1.1,-1.12],[0,1.04,-.98],[.3,1.1,-1.12]],.014,DARK,{bend:.05}));
 out.push(tube([C,[0,1.72,1.82]],.024,DARK),...spin([...pose([box(0,0,0,.2,.2,.38,INK,{finish:'satin',cornerRadius:.02}),box(0,.13,-.02,.05,.05,.22,DARK),cyl(0,0,.25,.075,.16,DARK,{rotate:[HALF,0,0],finish:'satin'}),cyl(0,0,.334,.062,.008,'#5f8fb0',{rotate:[HALF,0,0],finish:'gloss'}),box(0,.01,.35,.24,.2,.02,INK),box(.125,.02,-.05,.05,.12,.16,DARK),ball(0,.12,.12,.014,.014,.014,'#ff4d3d',{finish:'glow',segments:[8,6]})],0,0,0,[.3,0,0])],42,0,1.62,1.82));return out;};
/** 야영 세트 — 통나무 의자, 모닥불, 천막, 바위 */
const campLog=()=>[surface(cyl(0,.26,0,.17,1.35,'#8a6242',{rotate:[0,0,HALF],finish:'wood'})),...[-.677,.677].map(x=>cyl(x,.26,0,.15,.012,'#d9b98a',{rotate:[0,0,HALF],finish:'wood'})),...[-.45,.45].map(x=>box(x,.06,0,.12,.12,.36,'#6b4a34',{finish:'wood',cornerRadius:.02}))];
const campFire=()=>[...Array.from({length:9},(_,i)=>{const a=i/9*PI*2;return ball(R(Math.cos(a)*.3),.055,R(Math.sin(a)*.3),.085,.06,.07,i%2?'#8d9499':'#a5abad',{finish:'matte',segments:[10,7]});}),...[0,60,120].map(d=>spin([tube([[-.22,.05,0],[.2,.12,0]],.032,'#5a3f2e',{finish:'wood'})],d)).flat(),{...cyl(0,.24,0,.13,.36,'#ff9a3c',{finish:'glow'}),top:.05,sides:9},{...cyl(.05,.2,.05,.08,.24,'#ffd257',{finish:'glow'}),top:.05,sides:9},{...cyl(-.06,.17,.02,.07,.2,'#ff7a3a',{finish:'glow'}),top:.05,sides:9}];
const campTent=()=>{const W=1.5,D=1.25,H=1.18,C='#e9c98a';return [...[-1,1].map(s=>ext('z',[[0,H],[s*.02,H],[s*W/2,.01],[s*(W/2-.035),.01]],D,C,{at:0,finish:'fabric'})),ext('z',[[-W/2+.05,.01],[0,H-.02],[W/2-.05,.01]],.02,'#c98a4a',{at:-D/2+.02,finish:'fabric'}),ext('z',[[-.02,H-.05],[-W/2+.06,.01],[-.42,.01],[-.1,.7]],.02,'#dcae68',{at:D/2-.02,finish:'fabric'}),ext('z',[[.02,H-.05],[W/2-.06,.01],[.42,.01],[.1,.7]],.02,'#dcae68',{at:D/2-.02,finish:'fabric'}),flat(0,.012,0,W-.1,.02,D-.06,'#6f5a40'),tube([[0,H,-D/2-.05],[0,H,D/2+.05]],.018,'#6b4a34'),...[-1,1].flatMap(s=>[-1,1].map(q=>tube([[0,H,q*D/2],[s*.86,.02,q*(D/2+.12)]],.005,'#f4efe0')))];};
const setGround=()=>[ext('y',Array.from({length:28},(_,i)=>{const a=i/28*PI*2,q=1+(((i*7)%5)-2)*.022;return [R(Math.cos(a)*1.95*q),R(Math.sin(a)*.92*q)];}),.006,'#9aa56e',{at:.003,finish:'matte'}),...[[-1.1,.3,.62,.3],[.95,-.25,.7,.34],[.1,.42,.6,.24]].map(([x,z,a,b])=>ext('y',oval(a,b,x,z,18),.002,'#a7b17a',{at:.0075,finish:'matte'}))];
const setRock=()=>[ball(0,.26,0,.42,.26,.3,'#8b8f92',{finish:'matte',segments:[9,6]}),ball(.36,.165,.12,.24,.16,.2,'#9da2a4',{finish:'matte',segments:[8,6]}),ball(-.3,.13,.18,.2,.13,.16,'#7d8285',{finish:'matte',segments:[8,6]}),...[[-.5,.1],[.52,-.06],[-.08,.32]].flatMap(([x,z])=>[-1,0,1].map(k=>({...cyl(R(x+k*.035),.12,z,.014,.24,'#8a9a5a',{finish:'leaf',rotate:[0,0,-k*.28]}),top:.1,sides:6})))];

// ── 라디오 · 녹음 ──
/** 마이크 하나 — (0, y, 0) 에서 뻗은 팔 끝. 색 스펀지 */
const boomMic=(deg,m,{from=.0,reach=.76,y=.76}={})=>spin([cyl(0,R(y+.02),from,.035,.04,DARK),tube([[0,y,from],[0,R(y+.46),R(from+.12)],[0,R(y+.5),R(reach-.16)],[0,R(y+.4),R(reach-.02)]],.011,STEEL,{bend:.05}),...pose([cyl(0,0,0,.042,.2,INK,{rotate:[HALF,0,0],finish:'satin',sides:18}),ball(0,0,.12,.072,.072,.078,m,{finish:'matte'}),cyl(0,0,-.03,.062,.035,DARK,{rotate:[HALF,0,0],sides:18})],0,R(y+.38),reach,[.25,0,0])],deg);
/** 생방송 원탁 — 마이크 셋과 원고대, 붉은 표시등 */
const radioTable=()=>{const y=.76;return [surface(disc(0,.74,0,1.0,.04,'wood',{finish:'wood',edge:.012})),cyl(0,.71,0,.96,.03,'#2b3338',{finish:'satin'}),cyl(0,.36,0,.3,.68,'#2b3338',{finish:'satin'}),disc(0,.02,0,.46,.04,DARK,{finish:'paint'}),disc(0,R(y+.012),0,.2,.024,INK,{finish:'satin'}),cyl(0,R(y+.1),0,.045,.15,'#ff4d3d',{finish:'glow'}),disc(0,R(y+.18),0,.05,.012,INK),
 ...boomMic(180,'#f0b23a',{from:.12}),...boomMic(90,'#e2574c',{from:.12}),...boomMic(270,'#3f8fd0',{from:.12}),...[[-.0,-.62,0],[.62,.16,75]].flatMap(([x,z,a])=>spin([flat(0,R(y+.004),0,.3,.006,.21,'#fbfaf5',{finish:'matte'}),...[0,1,2,3].map(k=>flat(0,R(y+.008),R(-.065+k*.042),.22,.001,.012,'#9aa1a3'))],a,x,0,z))];};
/** 유리 너머 조정실 — 헤드폰을 쓴 기술감독과 켜진 방송 표시등 */
const radioWindow=()=>{const W=2.7,out=[plate(0,.68,.012,W-.1,1.2,.012,'#7f97a8',{finish:'satin'}),paint(rect(0,.34,W-.1,.5),.0205,'#59707f'),pierced('z',rect(0,.68,W,1.36),[rect(0,.68,W-.16,1.2)],.09,'wood',{at:.05,finish:'wood'}),plate(0,.07,.1,W+.06,.04,.14,'wood',{finish:'wood',tone:-.1})];
 // 기술감독 · 콘솔 · 미터
 out.push(ball(-.12,.62,.034,.21,.24,.03,'#2f6f7f',{finish:'fabric'}),ball(-.12,.93,.036,.105,.125,.032,'#d8ad8d',{finish:'satin'}),ball(-.12,.985,.034,.112,.09,.032,'#3a302b',{finish:'fabric'}),tube([[-.235,.93,.05],[-.215,1.06,.05],[-.12,1.1,.05],[-.025,1.06,.05],[-.005,.93,.05]],.014,INK,{bend:.06}),...[-1,1].map(q=>ball(R(-.12+q*.115),.93,.052,.03,.045,.02,'#e2574c',{finish:'satin'})),
  ext('z',[[-1.2,.1],[1.2,.1],[1.08,.4],[-1.08,.4]],.03,'#2b3338',{at:.05}),...Array.from({length:12},(_,i)=>paint(rect(R(-.93+i*.17),.25,.02,.2),.0668,'#59646a')),...Array.from({length:12},(_,i)=>paint(rect(R(-.93+i*.17),R(.2+((i*5)%4)*.04),.06,.035),.0684,i===4?'#e2574c':'#e9eef0')),...[-1,1].flatMap(q=>[plate(R(q*.92),.86,.04,.5,.34,.03,INK),...[0,1,2,3,4].map(k=>paint(rect(R(q*.92-.17+k*.085),R(.74+(.06+((k*3)%4)*.05)/2),.05,R(.06+((k*3)%4)*.05)),.0568,k%2?'#f6c453':'#5fd08a',{finish:'glow'}))]));
 out.push(ext('z',[[-1.18,1.24],[-.98,1.24],[-1.12,.42],[-1.2,.42]],.004,'#eaf2f5',{at:.09,finish:'glass'}),box(0,1.55,.06,.78,.26,.12,'#7a1f1c',{finish:'satin',cornerRadius:.02}),box(0,1.55,.121,.7,.19,.008,'#ff4636',{finish:'glow',cornerRadius:.012}),paint(roundRect(.06,.1,.03,0,1.57),.1275,'#ffffff',{finish:'glow'}),paint(rect(0,1.49,.012,.05),.1275,'#ffffff',{finish:'glow'}),paint(rect(0,1.468,.07,.012),.1275,'#ffffff',{finish:'glow'}),...[-1,1].flatMap(q=>[.12,.19].map(d=>paint([...arc(0,1.56,d,q>0?-38:142,q>0?38:218,6),...arc(0,1.56,d+.016,q>0?-38:142,q>0?38:218,6).reverse()],.1275,'#ffffff',{finish:'glow'}))));return out;};
/** 음반장과 턴테이블 */
const radioRecords=()=>{const W=1.7,D=.4,H=.86,C=['#b8322f','#2f5f96','#e6b84a','#3f8a6a','#e9e2d0','#24282c','#8e6cc4','#e58a4f'],out=[...[-1,0,1].map(s=>box(s*(W/2-.015),H/2,0,.03,H,D,'wood',{finish:'wood'})),...[.05,.45,H-.015].map(y=>flat(0,y,0,W,.03,D,'wood',{finish:'wood'})),plate(0,H/2,-.19,W-.04,H-.04,.012,'wood',{tone:-.25,finish:'wood'})];let q=5;
 for(const y of [.065,.465])for(const x0 of [-.82,.03])for(let x=x0,i=0;x<x0+.76&&i<13;i++){q=(Math.imul(q,1664525)+1013904223)>>>0;const w=.04+q/4294967296*.035,h=.32;out.push(plate(R(x+w/2),R(y+h/2),.0,R(w-.004),h,.32,C[(q>>>9)%C.length],{finish:'card'}));x+=w;}
 out.push(box(.42,R(H+.04),0,.5,.08,.36,'#2b3338',{finish:'satin',cornerRadius:.015}),disc(.37,R(H+.088),0,.155,.016,INK,{finish:'gloss'}),disc(.37,R(H+.097),0,.05,.004,'#e2574c'),tube([[.6,R(H+.12),-.12],[.6,R(H+.12),.02],[.49,R(H+.105),.09]],.008,STEEL,{finish:'chrome',bend:.03}),cyl(.6,R(H+.1),-.12,.028,.04,STEEL),...[[-.66,'#2f5f96'],[-.24,'#e6b84a']].flatMap(([x,m],i)=>pose([plate(0,.155,0,.31,.31,.008,m,{finish:'card'}),blot(0,.17,.09,.09,.0058,i?'#c9473a':'#f4efe0'),blot(0,.17,.04,.04,.0074,i?'#f4efe0':'#e2574c')],x,R(H+.001),-.06,[-.2,0,0])));return out;};
/** 쐐기 스펀지를 엇갈려 붙인 방음벽 — 폭 2.3 */
const boothFoam=(C=['#4a4f57','#7a3a44'])=>{const n=5,m=4,w=.46,h=.48,out=[plate(0,.99,.012,2.36,1.98,.024,'#2b3035',{finish:'matte'})];for(let c=0;c<n;c++)for(let r=0;r<m;r++){const x=R((c-(n-1)/2)*w),y=R(.25+r*h),up=(c+r)%2,k=5,pitch=.45/k,line=[];for(let i=0;i<k;i++)line.push([-.225+i*pitch,0],[-.225+(i+.5)*pitch,.05]);line.push([.225,0]);
  out.push(up?ext('x',[...line.map(([u,d])=>[R(d+.03),R(y+u)]),[.024,R(y+.225)],[.024,R(y-.225)]],.44,C[(c+r*2)%3?0:1],{at:x,finish:'matte'}):ext('y',[...line.map(([u,d])=>[R(x+u),R(d+.03)]),[R(x+.225),.024],[R(x-.225),.024]],.46,C[(c+r*2)%3?0:1],{at:y,finish:'matte'}));}return out;};
const boothSide=()=>cutWall([[-1.15,0],[-1.15,2.2],[-.35,.42],[1.15,.42],[1.15,0]],.09,'wood',{finish:'wood'});
const boothFront=()=>[plate(-.62,.21,0,1.42,.42,.09,'wood',{finish:'wood'}),plate(-.62,.427,0,1.43,.014,.102,'#f6f7f4'),flat(.6,.006,0,.94,.012,.12,'#59646a',{finish:'steel'}),...spin([plate(.44,.21,0,.88,.42,.07,'#6f5a48',{finish:'wood'}),plate(.44,.427,0,.89,.014,.082,'#f6f7f4')],-68,.13,0,.0)];
/** 큰 콘덴서 마이크 — 충격 흡수 고리와 둥근 팝 필터 */
const studioMic=()=>[...[0,120,240].map(d=>{const a=d*PI/180;return tube([[0,.2,0],[R(Math.sin(a)*.3),.015,R(Math.cos(a)*.3)]],.012,DARK);}),cyl(0,.82,0,.013,1.28,STEEL),cyl(0,.75,0,.022,.12,DARK),tube([[0,1.46,-.16],[0,1.46,.3]],.012,STEEL),cyl(0,1.44,0,.03,.06,DARK),box(0,1.46,-.2,.07,.07,.1,DARK),
 cyl(0,1.57,.3,.045,.17,'#c9cfd2',{finish:'steel'}),cyl(0,1.69,.3,.047,.1,'#8b979d',{finish:'steel'}),ball(0,1.74,.3,.047,.035,.047,'#8b979d',{finish:'steel'}),cyl(0,1.63,.3,.049,.014,GOLD,{finish:'steel'}),tube(Array.from({length:14},(_,i)=>[R(Math.cos(i/14*PI*2)*.095),1.6,R(.3+Math.sin(i/14*PI*2)*.095)]),.007,INK,{closed:true}),...[45,135,225,315].map(d=>{const a=d*PI/180;return tube([[R(Math.cos(a)*.095),1.6,R(.3+Math.sin(a)*.095)],[R(Math.cos(a)*.045),1.52,R(.3+Math.sin(a)*.045)]],.004,INK);}),
 tube([[0,1.42,.1],[.12,1.4,.3],[.12,1.5,.5],[.0,1.6,.52]],.007,INK,{bend:.08}),tube(Array.from({length:16},(_,i)=>[R(Math.cos(i/16*PI*2)*.105),R(1.66+Math.sin(i/16*PI*2)*.105),.52]),.009,INK,{closed:true}),cyl(0,1.66,.52,.1,.004,'#3a434a',{rotate:[HALF,0,0],finish:'glass'})];
/** 대형 음향 콘솔 — 채널 띠마다 손잡이와 페이더, 뒤쪽 미터 다리(윗면에 화면을 올린다) */
const mixConsole=()=>{const W=2.3,out=[...[-1,1].map(s=>ext('x',[[-.46,0],[.4,0],[.47,.7],[.47,.8],[-.2,.98],[-.46,.98]],.05,'wood',{at:s*(W/2-.025),finish:'wood'})),ext('x',[[-.44,.04],[-.12,.04],[-.06,.6],[.42,.66],[.42,.76],[-.2,.9],[-.44,.9]],W-.1,'#363f45',{finish:'satin'}),box(0,.94,-.33,W-.1,.1,.24,'#2b3338',{finish:'satin',cornerRadius:.012}),surface(flat(0,.995,-.33,W-.12,.012,.23,'#3a444a',{finish:'satin'}))],T=[plate(0,0,0,W-.14,.6,.008,'#20272b',{finish:'satin'})];
 for(let c=0;c<14;c++){const x=R(-1.01+c*.155);T.push(paint(rect(x,-.13,.012,.22),.0058,'#0b0f11'),plate(x,R(-.2+((c*7)%5)*.035),.012,.055,.034,.016,c%5===2?'#e2574c':'#eef1f0'),...[.1,.17,.24].map((y,k)=>cyl(x,y,.012,.02,.018,cycle(['#58c4c0','#e6b84a','#c9d0d3'],k+(c>>2)),{rotate:[HALF,0,0],sides:8})),paint(rect(x,.03,.04,.02),.0058,c%3?'#5fd08a':'#ffb43a',{finish:'glow'}));}
 out.push(...pose(T,0,.853,.115,[-(HALF-.22),0,0]));for(let c=0;c<14;c++)out.push(paint(rect(R(-1.01+c*.155),R(.925+((c*3)%4)*.008),.05,R(.03+((c*3)%4)*.012)),-.2065,c%4===3?'#ffb43a':'#5fd08a',{finish:'glow'}));return out;};

// ── 포토 스튜디오 ──
const PAPER='#eba79a';
/** 배경 종이 — 천장 높이의 두 기둥에 건 두루마리가 바닥까지 굽어 내려온다. 바닥에 깔린 종이는 따로(photo-paper-floor) */
const photoSweep=()=>[...[-1.52,1.52].flatMap(x=>[cyl(x,1.18,0,.024,2.36,INK,{finish:'satin'}),disc(x,.015,0,.07,.03,INK,{finish:'rubber'}),box(x,2.2,.05,.05,.12,.14,DARK,{finish:'satin'})]),tube([[-1.52,2.2,.1],[1.52,2.2,.1]],.018,STEEL),cyl(0,2.2,.1,.075,2.78,PAPER,{rotate:[0,0,HALF],finish:'matte'}),...[-1.395,1.395].map(x=>cyl(x,2.2,.1,.05,.02,'#b98d5f',{rotate:[0,0,HALF]})),
 ext('x',[[.172,2.2],...arc(.68,.52,.508,180,268,10),[.69,.004],[.69,.012],...arc(.68,.52,.5,268,180,10),[.18,2.2]],2.72,PAPER,{finish:'matte'}),...Array.from({length:9},(_,i)=>ball(1.47,R(2.1-i*.09),.17,.012,.02,.012,'#f4f4f0',{finish:'gloss',segments:[6,5]}))];
const photoFloor=()=>[flat(0,.003,0,2.72,.006,1.9,PAPER,{finish:'matte'}),...[-1,1].map(s=>flat(R(s*1.24),.0075,.9,.34,.003,.07,'#8b979d',{finish:'matte',rotate:[0,s*.7,0]}))];
/** 벽에 건 색색의 배경 종이 다섯 두루마리 */
const photoRolls=()=>{const W=2.3,out=[...[-1,1].map(s=>box(s*(W/2-.03),.68,.05,.05,1.36,.1,INK,{finish:'satin'}))];['#f2c14e','#e2574c','#5fae9a','#4f7fb8','#f4f1ea'].forEach((m,i)=>{const y=R(1.24-i*.25),L=[.17,.1,.2,.12,.16][i];out.push(cyl(0,y,.15,.062,W-.16,m,{rotate:[0,0,HALF],finish:'matte'}),plate(0,R(y-L/2),.21,W-.18,L,.006,m,{finish:'matte'}),...[-1,1].map(s=>cyl(R(s*(W/2-.07)),y,.15,.03,.06,STEEL,{rotate:[0,0,HALF]})));});
 for(let i=0;i<9;i++)out.push(ball(R(W/2-.09),R(1.12-i*.12),.225,.012,.03,.012,'#f4f4f0',{finish:'gloss',segments:[6,5]}));return out;};
/** 우산 조명 */
const photoUmbrella=()=>{const c=[0,1.86,.02];return [...[30,150,270].map(d=>{const a=d*PI/180;return tube([[0,.62,0],[R(Math.sin(a)*.44),.008,R(Math.cos(a)*.44)]],.013,DARK);}),cyl(0,1.0,0,.015,1.7,DARK),box(c[0],c[1],-.1,.13,.15,.26,INK,{finish:'satin',cornerRadius:.02}),cyl(0,1.86,.05,.062,.05,'#fff6d8',{rotate:[HALF,0,0],finish:'glow'}),...pose([lathe(0,0,0,[[0,.16],[.2,.135],[.38,.065],[.5,-.05],[.505,-.044],[.385,.075],[.2,.146],[0,.171]],'#fbfaf3',{finish:'glow'}),...Array.from({length:8},(_,i)=>{const a=i*PI/4;return tube([[0,.15,0],[R(Math.cos(a)*.28),.1,R(Math.sin(a)*.28)],[R(Math.cos(a)*.495),-.05,R(Math.sin(a)*.495)]],.005,'#aab3b7',{bend:.1,radial:5});}),cyl(0,-.14,0,.007,.62,STEEL)],0,1.9,.34,[HALF-.12,0,0])];};
/** 삼각대에 올린 사진기 — 큰 렌즈와 뷰파인더 */
const photoCamera=()=>[...[0,120,240].map(d=>{const a=d*PI/180;return tube([[0,1.2,0],[R(Math.sin(a)*.2),.62,R(Math.cos(a)*.2)],[R(Math.sin(a)*.4),.005,R(Math.cos(a)*.4)]],.015,DARK);}),cyl(0,1.24,0,.035,.12,INK),box(0,1.32,0,.12,.03,.1,DARK),box(0,1.415,0,.2,.15,.1,INK,{finish:'satin',cornerRadius:.02}),box(-.085,1.415,.02,.05,.15,.13,INK,{finish:'rubber',cornerRadius:.02}),box(.0,1.515,.0,.09,.07,.09,INK,{finish:'satin',cornerRadius:.015}),box(0,1.575,-.005,.08,.05,.08,DARK,{finish:'satin',cornerRadius:.01}),
 cyl(.015,1.41,.13,.062,.18,INK,{rotate:[HALF,0,0],finish:'satin'}),cyl(.015,1.41,.24,.07,.07,DARK,{rotate:[HALF,0,0],finish:'satin'}),cyl(.015,1.41,.2,.0715,.012,'#c9302c',{rotate:[HALF,0,0]}),cyl(.015,1.41,.277,.056,.006,'#5f8fb0',{rotate:[HALF,0,0],finish:'gloss'}),box(.02,1.42,-.053,.12,.08,.006,'#9fcbe0',{finish:'glow'})];
/** 사진을 바로 보는 이동 작업대 */
const photoCart=()=>[...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[box(sx*.47,.5,sz*.25,.035,.82,.035,INK,{finish:'paint'}),...castor(sx*.47,sz*.25,{r:.045})])),surface(slab(0,.915,0,1.04,.03,.6,'#59646b',{r:.03,finish:'satin'})),slab(0,.3,0,.98,.025,.54,'#59646b',{r:.02,finish:'satin'}),box(-.2,.42,0,.42,.21,.34,INK,{finish:'satin',cornerRadius:.03}),tube([[-.27,.53,0],[-.27,.57,0],[-.13,.57,0],[-.13,.53,0]],.01,STEEL,{bend:.02}),box(.24,.38,.02,.3,.13,.3,'#8b979d',{finish:'satin',cornerRadius:.02}),cyl(.2,.49,.02,.055,.09,INK,{finish:'satin'}),cyl(.32,.475,-.02,.045,.06,INK,{finish:'satin'})];

// ── 크리에이터 스튜디오 ──
/** 촬영 배경 벽 — 네온 도형과 소품 선반 */
const creatorWall=()=>{const W=3.0,H=1.75,N={finish:'glow'},out=[plate(0,H/2,.015,W,H,.03,'#3a4660',{finish:'matte'}),...[-1,1].map(s=>plate(R(s*(W/2+.012)),H/2,.03,.03,H,.05,s<0?'#ff6fb5':'#5fd3f0',N)),plate(0,H+.012,.03,W+.05,.03,.05,'#b58cf5',N)];
 for(let c=0;c<14;c++)for(let r=0;r<3;r++)out.push(dot(R(-1.36+c*.21),R(.2+r*.19),.031,.012,'#2c364d',{sides:8}));
 for(const [x,y,w]of [[-.98,1.0,.9],[.98,1.0,.9],[-.98,.5,.9],[.98,.5,.9]])out.push(flat(x,y,.16,w,.03,.28,'wood',{finish:'wood'}),plate(x,R(y-.02),.302,w,.012,.006,'#fff1c4',N));
 // 네온 — 번개 · 심장 · 물결
 out.push(tube([[.16,1.6,.05],[-.12,1.24,.05],[.06,1.24,.05],[-.12,.86,.05],[.3,1.34,.05],[.1,1.34,.05],[.16,1.6,.05]],.018,'#ffe25a',N),tube(Array.from({length:22},(_,i)=>{const t=i/22*PI*2;return [R(-1.02+.13*Math.pow(Math.sin(t),3)*1.1),R(1.42+(.13*Math.cos(t)-.05*Math.cos(2*t)-.02*Math.cos(3*t)-.01*Math.cos(4*t))),.05];}),.014,'#ff6fb5',{...N,closed:true}),tube(Array.from({length:13},(_,i)=>[R(.62+i*.06),R(1.42+Math.sin(i*PI/3)*.07),.05]),.014,'#5fd3f0',N));
 // 선반 소품 — 화분 · 사진기 · 로봇 · 별 상 · 책 · 조종기
 const P=(x,y,q)=>out.push(...pose(q,x,y+.015,.16));
 P(-1.28,1.0,[cyl(0,.06,0,.055,.12,'#f4efe4'),...[0,1,2,3,4].map(i=>ball(R(Math.sin(i*1.26)*.06),.17,R(Math.cos(i*1.26)*.05),.05,.07,.04,'leaf',{segments:[8,6]}))]);P(-.98,1.0,[box(0,.075,0,.2,.13,.09,INK,{cornerRadius:.015}),cyl(0,.075,.07,.045,.06,DARK,{rotate:[HALF,0,0]}),box(0,.15,0,.07,.03,.06,DARK)]);P(-.68,1.0,[cyl(0,.03,0,.05,.06,'#e6b84a'),ball(0,.12,0,.05,.07,.05,'#e2574c',{finish:'gloss'}),ball(0,.2,0,.045,.04,.045,'#f4d9b8')]);
 P(.72,1.0,[box(0,.1,0,.14,.13,.1,'#5fd3f0',{finish:'gloss',cornerRadius:.02}),box(0,.21,0,.11,.09,.09,'#eef2f3',{finish:'gloss',cornerRadius:.02}),...[-.025,.025].map(q=>dot(q,.215,.048,.014,INK)),...[-1,1].map(q=>box(q*.09,.1,0,.03,.1,.04,'#eef2f3',{cornerRadius:.01})),box(0,.02,0,.12,.04,.09,DARK)]);P(1.04,1.0,[box(0,.02,0,.12,.04,.09,INK),ext('z',Array.from({length:10},(_,i)=>{const a=HALF+i*PI/5,q=i%2?.042:.1;return [R(Math.cos(a)*q),R(.15+Math.sin(a)*q)];}),.03,GOLD,{at:0,finish:'steel'})]);P(1.3,1.0,[box(0,.06,0,.12,.12,.12,'#b58cf5',{finish:'gloss',cornerRadius:.01})]);
 for(const [i,x]of [-1.34,-1.28,-1.23,-1.17].entries())P(x,.5,[plate(0,.11,0,.045,.22,.16,cycle(['#e2574c','#f6c453','#5fae9a','#eef2f3'],i),{finish:'card'})]);P(-.82,.5,[soft(0,.06,0,.2,.09,.12,'#eef2f3',{radius:.035,finish:'gloss'}),...[-.05,.05].map(q=>cyl(q,.115,0,.02,.02,INK)),...[-1,1].map(q=>soft(q*.09,.035,.03,.06,.07,.1,'#eef2f3',{radius:.025,finish:'gloss'}))]);P(.75,.5,[soft(0,.1,0,.22,.2,.15,'#ffd257',{radius:.08,finish:'fabric'}),...[-1,1].map(q=>ball(q*.07,.21,0,.03,.045,.025,'#ffd257',{finish:'fabric'})),...[-.035,.035].map(q=>ball(q,.13,.078,.012,.016,.008,INK))]);P(1.18,.5,[cyl(0,.07,0,.065,.14,'#5fae9a',{finish:'ceramic'}),...[-1,0,1].map(q=>ball(q*.05,.2,0,.035,.09,.03,'leaf',{segments:[8,6],rotate:[0,0,-q*.4]}))]);return out;};
/** 방송 책상 — 마이크 팔과 색 조명 띠, 단축 버튼 */
const creatorDesk=()=>{const W=1.8,D=.75,y=.75;return [surface(slab(0,.735,0,W,.03,D,'#f1f1ee',{r:.03,finish:'satin'})),...[-1,1].map(s=>ext('x',[[-.3,.72],[.3,.72],[.33,0],[.27,0],[.22,.6],[-.22,.6],[-.27,0],[-.33,0]],.045,DARK,{at:s*(W/2-.09),finish:'paint'})),plate(0,.52,-.3,W-.2,.36,.02,'#3a4660',{finish:'satin'}),plate(0,.71,-.375,W-.06,.02,.012,'#ff6fb5',{finish:'glow'}),plate(0,.35,-.313,W-.2,.018,.008,'#5fd3f0',{finish:'glow'}),
 box(-.02,R(y+.003),.14,.78,.006,.3,'#2b3142',{finish:'rubber'}),box(-.1,R(y+.016),.13,.42,.022,.13,INK,{finish:'satin',cornerRadius:.006}),...Array.from({length:9},(_,i)=>flat(R(-.28+i*.045),R(y+.029),.13,.036,.004,.1,['#ff6fb5','#e88ae0','#b58cf5','#8fa5f5','#5fd3f0'][Math.floor(i/2)],{finish:'glow'})),soft(.25,R(y+.022),.14,.06,.032,.1,'#eef2f3',{radius:.014,finish:'gloss'}),
 box(.62,R(y+.025),.16,.2,.05,.14,INK,{finish:'satin',cornerRadius:.012}),...[0,1,2,3,4,5].map(i=>flat(R(.565+(i%3)*.055),R(y+.052),R(.13+Math.floor(i/3)*.06),.042,.006,.046,cycle(['#ff6fb5','#ffe25a','#5fd3f0','#8fe08a','#b58cf5','#ff8a5b'],i),{finish:'glow'})),
 cyl(-.8,R(y+.05),-.26,.03,.1,INK),tube([[-.8,R(y+.08),-.26],[-.76,R(y+.58),-.2],[-.36,R(y+.52),.0]],.012,INK,{bend:.03}),tube([[-.36,R(y+.52),.0],[-.3,R(y+.42),.04]],.01,INK),...pose([cyl(0,0,0,.04,.2,INK,{finish:'satin'}),ball(0,.12,0,.055,.065,.055,'#ff6fb5',{finish:'matte'}),cyl(0,-.03,0,.048,.03,STEEL)],-.24,R(y+.4),.08,[1.15,0,-.2])];};
/** 휴대폰을 끼우는 링 조명 — 휴대폰 자리는 비어 있다(가운데 높이 1.36) */
const creatorRing=()=>[...[0,120,240].map(d=>{const a=d*PI/180;return tube([[0,.6,0],[R(Math.sin(a)*.36),.007,R(Math.cos(a)*.36)]],.013,INK);}),cyl(0,.72,0,.015,1.2,INK),{shape:'torus',position:[0,1.46,0],size:[.3,.3,.09],material:'#fff3d2',finish:'glow'},tube(Array.from({length:20},(_,i)=>[R(Math.cos(i/20*PI*2)*.295),R(1.46+Math.sin(i/20*PI*2)*.295),-.022]),.014,'#eef0ee',{closed:true}),tube([[0,1.17,-.02],[0,1.36,-.03]],.011,INK),box(0,1.36,-.02,.03,.13,.02,INK),...[-1,1].map(s=>box(s*.045,1.36,-.012,.012,.05,.03,INK))];

// ── e스포츠 — 붉은 팀(불꽃)과 푸른 팀(늑대) ──
const RED='#d23b34',BLUE='#2f6fd0';
/** 팀 문장 — (x, y) 가운데 · k 크기. team 'red' 불꽃 · 'blue' 늑대 */
const emblem=(team,x,y,k,z,m='#ffffff',o={finish:'glow'})=>{const P=(pts,d=0,c=m)=>paint(pts.map(([u,v])=>[x+u*k,y+v*k]),R(z+d),c,o);
 return team==='red'?[P([[0,.52],[.1,.26],[.2,.34],[.3,.08],[.36,.14],[.34,-.18],[.2,-.42],[0,-.5],[-.2,-.42],[-.34,-.18],[-.3,.1],[-.2,.02],[-.16,.3]]),P([[.02,.18],[.12,-.04],[.17,-.02],[.15,-.24],[0,-.36],[-.15,-.24],[-.14,-.06],[-.06,-.1]],.0016,RED)]
  :[P([[-.42,.46],[-.2,.3],[0,.36],[.2,.3],[.42,.46],[.4,.02],[.24,-.2],[.1,-.46],[0,-.5],[-.1,-.46],[-.24,-.2],[-.4,.02]]),P([[-.26,.06],[-.08,-.04],[-.12,-.1],[-.24,-.04]],.0016,BLUE),P([[.26,.06],[.08,-.04],[.12,-.1],[.24,-.04]],.0016,BLUE),P([[0,-.24],[.06,-.32],[0,-.42],[-.06,-.32]],.0016,BLUE)];};
/** 선수석 — 세 사람이 나란히 앉는 책상. 관객 쪽(−Z) 앞판에 팀 문장과 빛 띠, 선수는 +Z 에 앉는다 */
const teamBooth=team=>{const W=2.7,D=.8,C=team==='red'?RED:BLUE,G={finish:'glow'},out=[surface(slab(0,.735,.0,W,.03,D,'#2b3038',{r:.02,finish:'satin'})),...[-1,1].map(s=>ext('x',[[-.4,0],[.24,0],[.36,.72],[.36,.76],[-.4,1.0]],.05,'#23272e',{at:R(s*(W/2+.0)),finish:'satin'})),...[-1,1].map(s=>side(R(s*(W/2+.027)),.86,-.36,.004,.24,.05,C,G)),box(0,.52,-.375,W-.04,.96,.05,'#1f232a',{finish:'satin',cornerRadius:.006}),plate(0,1.005,-.375,W-.04,.018,.056,C,G)];
 const F=[plate(0,.52,0,W-.1,.78,.006,C,{finish:'satin'}),paint([[-1.3,.13],[-.62,.13],[-.34,.91],[-1.3,.91]],.0046,team==='red'?'#a92a25':'#2257ab',{finish:'satin'}),paint([[1.3,.13],[.62,.13],[.34,.91],[1.3,.91]],.0046,team==='red'?'#a92a25':'#2257ab',{finish:'satin'}),...[-1,1].map(s=>paint([[s*.6,.13],[s*.64,.13],[s*.36,.91],[s*.32,.91]],.0062,'#ffffff',G)),...emblem(team,0,.53,.62,.0062)];
 out.push(...spin(F,180,0,0,-.403),...[-.9,0,.9].flatMap(x=>[box(x,.7535,.16,.62,.006,.36,'#14171c',{finish:'rubber'}),box(R(x-.08),.767,.15,.36,.02,.12,'#3a404a',{finish:'satin',cornerRadius:.005}),flat(R(x-.08),.779,.15,.32,.003,.09,C,G),soft(R(x+.2),.772,.16,.055,.03,.09,'#e9eef0',{radius:.012,finish:'gloss'})]));return out;};
/** 우승컵 — 빛나는 육각 받침 위 */
const teamTrophy=()=>[{...cyl(0,.05,0,.32,.1,'#1f232a',{finish:'satin'}),sides:6},{...cyl(0,.5,0,.24,.82,'#2b3038',{finish:'satin'}),sides:6},{...cyl(0,.93,0,.28,.05,'#1f232a',{finish:'satin'}),sides:6},{...cyl(0,.115,0,.3,.016,'#8fd0ff',{finish:'glow'}),sides:6},{...cyl(0,.962,0,.265,.014,'#fff1c4',{finish:'glow'}),sides:6},
 cyl(0,1.0,0,.12,.06,INK,{finish:'gloss'}),lathe(0,1.03,0,[[0,0],[.085,0],[.07,.03],[.028,.08],[.028,.15],[.06,.2],[.15,.32],[.185,.5],[.19,.62],[.178,.62],[.165,.5],[.12,.34],[0,.26]],GOLD,{finish:'steel'}),cyl(0,1.2,0,.045,.03,'#f0cf7a',{finish:'steel'}),lathe(0,1.62,0,[[.188,0],[.2,.014],[.188,.028]],'#f0cf7a',{finish:'steel'}),...[-1,1].map(s=>tube([[s*.17,1.58,0],[s*.3,1.6,0],[s*.31,1.42,0],[s*.13,1.33,0]],.016,GOLD,{finish:'steel',bend:.07})),ext('z',Array.from({length:10},(_,i)=>{const a=HALF+i*PI/5,q=i%2?.035:.085;return [R(Math.cos(a)*q),R(1.46+Math.sin(a)*q)];}),.02,'#fff1c4',{at:.185,finish:'gloss'})];
/** 무대 바닥 — 붉은 쪽과 푸른 쪽, 가운데 원 */
const arenaFloor=()=>{const G={finish:'glow'},L=(x,z,w,d,m)=>flat(x,.0085,z,w,.003,d,m,G),ring=(a,b,m,y)=>ext('y',oval(a,a,0,0,36),.003,m,{at:y,holes:[oval(b,b,0,0,30)],...G});return [flat(0,.003,0,6.5,.006,3.5,'#39404d',{finish:'satin'}),ext('y',[[-3.15,-1.65],[-.9,-1.65],[-1.5,1.65],[-3.15,1.65]],.002,'#5a3a42',{at:.0072,finish:'satin'}),ext('y',[[3.15,-1.65],[.9,-1.65],[1.5,1.65],[3.15,1.65]],.002,'#34476b',{at:.0072,finish:'satin'}),
 ...[-1,1].flatMap(s=>{const m=s<0?RED:BLUE;return [L(s*3.17,0,.04,3.34,m),L(R(s*2.0),-1.66,2.34,.04,m),L(R(s*2.28),1.66,1.8,.04,m),ext('y',[[s*.9,-1.66],[s*.94,-1.66],[s*1.4,1.66],[s*1.36,1.66]].map(([x,z])=>[R(x),z]),.003,m,{at:.0085,...G})];}),ring(.72,.68,'#f4f6fa',.0085),ring(.5,.47,'#8fd0ff',.0085)];};
/** 무대 위 조명 틀 */
const lightTruss=()=>{const W=6.3,out=[];for(const [y,z]of [[.1,-.12],[.1,.12],[.32,0]])out.push(tube([[-W/2,y,z],[W/2,y,z]],.018,'#8b979d',{finish:'steel',radial:6}));for(let i=0;i<14;i++){const x=R(-W/2+.225+i*.45),q=R(x+(i%2?-.2:.2));out.push(tube([[x,.1,.12],[q,.32,0]],.009,'#8b979d',{radial:5}),tube([[x,.1,-.12],[x,.1,.12]],.009,'#8b979d',{radial:5}));}
 for(const [i,x]of [-2.7,-1.75,-.8,.8,1.75,2.7].entries())out.push(tube([[x,.1,0],[x,-.02,0]],.014,INK),...pose([cyl(0,0,0,.085,.2,INK,{finish:'satin',sides:20}),cyl(0,-.105,0,.07,.012,['#ff7a6b','#fff1d8','#ff7a6b','#7fb7ff','#fff1d8','#7fb7ff'][i],{finish:'glow',sides:18})],x,-.12,.04,[-.5,0,x<0?-.25:.25]));return pose(out,0,.252);};
/** 세로 팀 깃발 */
const teamBanner=team=>{const C=team==='red'?RED:BLUE,W=1.05,H=1.75;return [tube([[-W/2-.05,H+.02,.02],[W/2+.05,H+.02,.02]],.016,STEEL),ext('z',[[-W/2,H],[-W/2,.2],[0,0],[W/2,.2],[W/2,H]],.014,C,{at:.02,finish:'fabric'}),paint([[-W/2+.05,H],[-W/2+.09,H],[-W/2+.09,.24],[0,.09],[W/2-.09,.24],[W/2-.09,H],[W/2-.05,H],[W/2-.05,.22],[0,.045],[-W/2+.05,.22]],.0285,'#ffffff'),...emblem(team,0,1.02,.78,.0285,'#ffffff',{finish:'satin'}),paint(rect(0,1.52,.5,.06),.0285,'#ffffff')];};
/** 연습 책상 — 빛 띠와 걸어 둔 헤드셋 */
const gamerDesk=()=>{const W=1.04,D=.72,y=.75;return [surface(slab(0,.735,0,W,.03,D,'#2b3038',{r:.02,finish:'satin'})),plate(0,.722,.362,W-.04,.016,.006,'#5fb0ff',{finish:'glow'}),...[-1,1].map(s=>ext('x',[[-.3,.72],[.28,.72],[.32,.04],[.32,0],[-.32,0],[-.32,.04],[.16,.08],[.12,.64],[-.3,.64]],.05,'#3a404a',{at:s*(W/2-.05),finish:'paint'})),plate(0,.56,-.32,W-.12,.3,.02,'#3a404a',{finish:'paint'}),box(.02,R(y+.003),.12,.74,.006,.36,'#14171c',{finish:'rubber'}),box(-.09,R(y+.016),.1,.36,.02,.12,'#3a404a',{finish:'satin',cornerRadius:.005}),flat(-.09,R(y+.028),.1,.32,.003,.09,'#5fb0ff',{finish:'glow'}),soft(.24,R(y+.021),.12,.055,.03,.09,'#e9eef0',{radius:.012,finish:'gloss'}),
 cyl(-.43,R(y+.12),-.14,.012,.24,STEEL),disc(-.43,R(y+.006),-.14,.055,.012,INK),tube([[-.5,R(y+.14),-.14],[-.5,R(y+.24),-.14],[-.43,R(y+.28),-.14],[-.36,R(y+.24),-.14],[-.36,R(y+.14),-.14]],.012,'#2f6fd0',{bend:.05}),...[-1,1].map(s=>ball(R(-.43+s*.075),R(y+.12),-.14,.022,.05,.042,INK,{finish:'satin'}))];};
/** 팀 색 게이밍 의자 */
const teamChair=team=>{const C=team==='red'?RED:BLUE,K='#23272e',L={finish:'leather'};return [...[0,1,2,3,4].flatMap(i=>{const a=i/5*PI*2+PI/5,x=R(Math.sin(a)*.29),z=R(Math.cos(a)*.29);return [tube([[0,.1,0],[x*.96,.064,z*.96]],.018,K,{finish:'satin'}),...castor(x,z)];}),cyl(0,.24,0,.03,.26,STEEL,{finish:'chrome'}),box(0,.385,0,.3,.04,.3,K,{finish:'satin'}),surface(soft(0,.445,.02,.52,.11,.5,K,{radius:.045,crown:.012,...L})),...[-1,1].map(s=>soft(s*.235,.465,.03,.08,.11,.46,C,{radius:.035,...L})),
 ...pose([soft(0,.4,0,.44,.82,.1,K,{radius:.045,...L}),...[-1,1].flatMap(s=>[soft(s*.215,.33,.015,.09,.5,.12,C,{radius:.035,...L}),soft(s*.225,.66,.01,.1,.26,.11,K,{radius:.035,...L})]),box(0,.38,.052,.1,.7,.006,C,L),soft(0,.7,.05,.26,.13,.08,C,{radius:.035,...L}),soft(0,.14,.055,.3,.15,.08,C,{radius:.035,...L})],0,.47,-.225,[-.12,0,0]),...[-1,1].flatMap(s=>[tube([[s*.24,.4,-.02],[s*.31,.42,-.02],[s*.31,.66,-.02]],.014,K,{bend:.03}),soft(s*.31,.68,.02,.08,.035,.26,K,{radius:.015,finish:'rubber'})])];};
/** 전략판 — 세 갈래 길과 두 진영, 자석 말 */
const strategyBoard=()=>{const W=2.0,H=1.3,out=[box(0,H/2,.015,W,H,.03,STEEL,{finish:'steel',cornerRadius:.006}),plate(0,H/2,.0315,W-.08,H-.08,.004,'#fbfcfb',{finish:'gloss'}),paint(rect(-.36,.65,1.1,1.08),.0352,'#6f9a62'),paint([[-.91,.62],[-.91,.74],[.19,.7],[.19,.58]].map(([x,y],i)=>[x,y+(i<2?.5:-.52)+(i<2?-.02:0)]),.0368,'#7fb3cf')];
 const road=(pts)=>out.push(tube(pts.map(([x,y])=>[x,y,.037]),.02,'#dccf9f',{bend:.08,radial:6}));road([[-.82,.2],[-.82,1.08],[.08,1.08]]);road([[-.8,.18],[.08,1.06]]);road([[-.8,.2],[.1,.2],[.1,1.06]]);
 for(const [x,y,m]of [[-.82,.2,BLUE],[.08,1.08,RED]])out.push(cyl(x,y,.045,.075,.016,m,{rotate:[HALF,0,0],finish:'gloss',sides:18}));for(const [x,y,m]of [[-.6,.42,BLUE],[-.45,.5,BLUE],[-.82,.72,BLUE],[-.3,.24,BLUE],[-.2,.62,BLUE],[-.1,.86,RED],[.1,.62,RED],[-.42,1.08,RED],[-.06,.7,RED],[-.3,.82,RED]])out.push(cyl(x,y,.047,.032,.02,m,{rotate:[HALF,0,0],finish:'gloss',sides:12}));
 for(const [a,b,c,d]of [[-.42,.52,-.2,.8],[-.28,.26,.02,.5]])out.push(tube([[a,b,.05],[c,d,.05]],.007,INK,{radial:5}),paint([[0,.05],[.035,-.02],[-.035,-.02]].map(([u,v])=>{const t=Math.atan2(c-a,d-b);return [c+u*Math.cos(t)+v*Math.sin(t),d-u*Math.sin(t)+v*Math.cos(t)];}),.056,INK));
 out.push(paint(rect(.62,1.12,.5,.05),.0352,INK));for(let i=0;i<6;i++)out.push(dot(.4,R(.98-i*.13),.0365,.022,i%2?RED:BLUE,{sides:10}),paint(rect(R(.64-(i%3)*.03),R(.98-i*.13),R(.36-(i%3)*.06),.024),.0352,'#8b979d'));return out;};
/** 유니폼 액자 석 점과 팀 문장 */
const teamWall=()=>{const out=[];for(const [i,x]of [-.72,0,.72].entries()){const m=i===1?'#f1f3f6':BLUE,t=i===1?BLUE:'#ffffff';out.push(box(x,.45,.015,.64,.9,.03,INK,{finish:'satin',cornerRadius:.004}),plate(x,.45,.0315,.58,.84,.004,'#e9edf2',{finish:'matte'}),ext('z',[[-.1,.3],[.1,.3],[.17,.27],[.27,.08],[.18,.03],[.145,.1],[.145,-.32],[-.145,-.32],[-.145,.1],[-.18,.03],[-.27,.08],[-.17,.27]].map(([u,v])=>[R(x+u),R(.45+v)]),.03,m,{at:.05,finish:'fabric',bevel:.008}),paint([[x-.05,.752],[x+.05,.752],[x,.68]],.0668,'#e9edf2'),...digits([[7],[1],[9]][i],x,.5,.0668,.2,t),paint(rect(x,.21,.28,.03),.0668,t));}return out;};
/** 창 너머 경기장 — 무대 화면과 빛줄기, 객석의 응원봉 */
const arenaWindow=()=>{const W=2.9,H=1.45,G={finish:'glow'},out=[plate(0,H/2,.012,W-.08,H-.08,.012,'#2a3350',{finish:'satin'}),...[[-1.1,-.75,RED],[-.55,-.3,'#e9a59b'],[.55,.3,'#a9c6f2'],[1.1,.75,BLUE]].map(([a,b,m])=>paint([[a-.03,1.4],[a+.03,1.4],[b+.2,.6],[b-.2,.6]],.0205,mixHex(m,'#2a3350',.55),G)),paint(rect(0,.98,1.1,.5),.0225,INK),paint(rect(0,.98,1.04,.44),.0245,'#5b7f6a',G),paint(rect(0,.84,1.04,.16),.0262,'#7a9a5a',G),blot(-.25,.92,.05,.07,.028,RED,G),blot(.22,.92,.05,.07,.028,BLUE,G),blot(.05,1.02,.04,.05,.028,'#f6c453',G),...[[-.82,RED],[.82,BLUE]].flatMap(([x,m])=>[paint(rect(x,.98,.4,.44),.0245,m,G),...emblem(m===RED?'red':'blue',x,.98,.3,.0262)]),paint([[-1.38,.62],[1.38,.62],[1.38,.5],[-1.38,.5]],.0262,'#454f70',G),...[-.55,.55].map(x=>paint(rect(x,.66,.44,.1),.028,x<0?RED:BLUE,G))];
 for(let r=0;r<3;r++)for(let i=0;i<13-r;i++){const x=R(-1.28+r*.1+i*(.21+r*.012)),y=R(.42-r*.14);if(x>1.29)continue;out.push(blot(x,y,.07+r*.012,.09,.03+r*.0032,['#39435f','#2b3450','#1d2438'][r],{n:9,...G}));if((i*5+r*3)%7===0)out.push(paint([[x+.03,y+.05],[x+.05,y+.05],[x+.085,y+.2],[x+.06,y+.2]],R(.0316+r*.0032),i%2?'#ff8f80':'#8fc0ff',G));}
 out.push(pierced('z',rect(0,H/2,W,H),[rect(0,H/2,W-.16,H-.16)],.08,'#2b3038',{at:.05,finish:'satin'}),plate(0,.06,.11,W+.04,.03,.16,'#2b3038',{finish:'satin'}));return out;};
/** 해설 책상 — 해설자는 +Z 에 앉고, 카메라 쪽(−Z) 앞판은 붉은 면과 푸른 면이 가운데 문장에서 만난다 */
const casterDesk=()=>{const W=3.2,y=.762,G={finish:'glow'},top=[[-1.6,.42],[-1.6,-.1],[-.95,-.42],[.95,-.42],[1.6,-.1],[1.6,.42]],out=[surface(ext('y',top,.035,'#2b3038',{at:.7425,finish:'satin',bevel:.008})),ext('y',[[-1.5,.3],[-1.5,-.06],[-.92,-.35],[.92,-.35],[1.5,-.06],[1.5,.3],[1.42,.3],[1.42,-.02],[.9,-.28],[-.9,-.28],[-1.42,-.02],[-1.42,.3]],.72,'#23272e',{at:.36,finish:'satin'})];
 const face=(w,m,extra=[])=>[plate(0,.4,0,w,.5,.008,m,{finish:'satin'}),plate(0,.66,.002,w,.018,.01,'#ffffff',G),plate(0,.14,.002,w,.018,.01,'#ffffff',G),...extra],slash=(w,m)=>Array.from({length:Math.round(w/.24)},(_,i)=>{const x=-w/2+.1+i*.24;return paint([[x-.05,.17],[x+.01,.17],[x+.09,.63],[x+.03,.63]],.0056,m,{finish:'satin'});});
 out.push(...spin(face(.88,RED,slash(.88,'#a92a25')),180,.46,0,-.356),...spin(face(.88,BLUE,slash(.88,'#2257ab')),180,-.46,0,-.356),...pose(face(.62,RED,slash(.62,'#a92a25')),1.212,0,-.21,[0,PI-.4636,0]),...pose(face(.62,BLUE,slash(.62,'#2257ab')),-1.212,0,-.21,[0,PI+.4636,0]),...spin([ext('z',oval(.27,.27,0,.4,6),.03,INK,{at:.01,finish:'satin'}),paint(Array.from({length:10},(_,i)=>{const a=HALF+i*PI/5,q=i%2?.075:.18;return [Math.cos(a)*q,.4+Math.sin(a)*q];}),.0265,'#f0cf7a',{finish:'glow'})],180,0,0,-.356));
 // 마이크 둘과 받침에 건 헤드셋 둘
 for(const x of [-.62,.62])out.push(disc(x,R(y+.012),.02,.06,.024,INK,{finish:'satin'}),tube([[x,R(y+.02),.02],[x,R(y+.24),.02],[x,R(y+.32),.14]],.009,INK,{bend:.05}),...pose([cyl(0,0,0,.024,.1,INK,{finish:'satin'}),ball(0,.07,0,.04,.05,.04,x<0?'#7fb7ff':'#ff8f80',{finish:'matte'})],x,R(y+.33),.17,[1.1,0,0]),flat(R(x-.02),R(y+.004),.24,.24,.004,.17,'#f4f4ef'));
 for(const [x,m]of [[-1.28,BLUE],[1.28,RED]])out.push(disc(x,R(y+.008),.08,.07,.016,INK),cyl(x,R(y+.14),.08,.011,.27,STEEL),tube([[R(x-.085),R(y+.16),.08],[R(x-.085),R(y+.27),.08],[x,R(y+.32),.08],[R(x+.085),R(y+.27),.08],[R(x+.085),R(y+.16),.08]],.014,m,{bend:.06}),...[-1,1].map(s=>ball(R(x+s*.09),R(y+.14),.08,.028,.06,.05,INK,{finish:'satin'})));return out;};
/** 팀 깔개 — 늑대 문장이 앞쪽에 크게 놓인다 */
const teamMat=()=>[ext('y',roundRect(5.9,3.1,.2),.006,'#33415a',{at:.003,finish:'rug'}),ext('y',roundRect(5.7,2.9,.15),.002,'#5f86c4',{at:.0072,finish:'rug'}),ext('y',roundRect(5.62,2.82,.13),.002,'#3b4b68',{at:.0092,finish:'rug'}),...pose(emblem('blue',0,0,1.05,0,'#6f97d6',{finish:'rug'}).map((q,i)=>i?{...q,material:'#3b4b68'}:q),0,.0112,.72,[-HALF,0,0])];
/** 넓은 깔개 — 방송실 바닥 */
const studioRug=()=>[ext('y',roundRect(3.9,3.3,.35),.006,'#55707c',{at:.003,finish:'rug'}),ext('y',roundRect(3.66,3.06,.28),.002,'#8fa9b2',{at:.0072,finish:'rug'}),ext('y',roundRect(3.58,2.98,.26),.002,'#64818d',{at:.0092,finish:'rug'})];

export const OBJECTS=[
 thing('lift-back','승강기 뒷벽과 손잡이','decor',FIX,'AD HT OF RS RT','엘리베이터 미디어|엘리베이터 홀','거울 판과 손잡이를 두른 승강기 칸의 뒷벽',liftBack()),
 thing('lift-side','승강기 조작반 벽','decor',FIX,'AD HT OF RS RT','엘리베이터 미디어|엘리베이터 홀','층 표시와 둥근 층 버튼이 있는 승강기 옆벽',liftSide()),
 thing('lift-cut','잘라 낸 승강기 옆벽','partition',FIX,'AD HT OF RS RT','엘리베이터 미디어','칸 안이 보이도록 비스듬히 잘라 낸 승강기 벽',liftCut()),
 thing('lift-front','승강기 문턱과 문짝 밑동','partition',FIX,'AD HT OF RS RT','엘리베이터 미디어','열린 문짝과 문틀을 낮게 잘라 낸 승강기 앞쪽',liftFront()),
 thing('lift-floor','승강기 바닥','rug',RUG,'AD HT OF RS RT','엘리베이터 미디어','마름모 무늬 돌을 깐 승강기 칸 바닥',liftFloor()),
 thing('lift-door','닫힌 승강기 문','decor',FIX,'AD HT OF RS RT','엘리베이터 미디어|엘리베이터 홀','층 표시와 부름 버튼이 켜진 승강기 문',liftDoor()),
 thing('bus-side','버스 안쪽 옆벽 (앞문 쪽)','decor',FIX,'AD PB','버스 · 택시 차내 미디어|버스','거리가 보이는 창과 앞문, 창 위 광고 띠가 있는 버스 안쪽 벽',busSide(-3.2,-.2)),
 thing('bus-side-rear','버스 안쪽 옆벽 (뒤쪽)','decor',FIX,'AD PB','버스 · 택시 차내 미디어|버스','거리가 보이는 창과 뒷문, 창 위 광고 띠가 있는 버스 안쪽 벽',busSide(-.2,3.2)),
 thing('bus-front','버스 앞 유리와 계기대','decor',FIX,'AD PB','버스 · 택시 차내 미디어|버스','도로가 보이는 앞 유리와 노선 번호 표시',busFront()),
 thing('bus-cut','잘라 낸 버스 옆판','partition',FIX,'AD PB','버스 · 택시 차내 미디어|버스','차 안이 보이도록 낮게 잘라 낸 버스 옆판과 바퀴',busCut()),
 thing('bus-tail','잘라 낸 버스 뒤판','partition',FIX,'AD PB','버스 · 택시 차내 미디어|버스','후미등과 범퍼가 남은 버스 뒤판의 밑동',busTail()),
 thing('bus-seat-two','버스 2인 좌석','bench',BENCH,'AD PB','버스 · 택시 차내 미디어|버스','등받이 손잡이가 달린 버스 두 자리 좌석',busSeat(2)),
 thing('bus-seat-one','버스 1인 좌석','chair',SEAT,'AD PB','버스 · 택시 차내 미디어|버스','등받이 손잡이가 달린 버스 한 자리 좌석',busSeat(1)),
 thing('bus-rail','버스 손잡이 봉','decor',FIX,'AD PB','버스 · 택시 차내 미디어|버스','노란 봉과 천장 손잡이',busRail(2.3,5)),
 thing('bus-screen','버스 화면 틀','decor',FIX,'AD PB','버스 · 택시 차내 미디어|버스','두 봉 사이에 차내 화면을 매다는 틀',busScreen()),
 thing('bus-driver','버스 운전석','chair',SEAT,'AD PB','버스 · 택시 차내 미디어|버스','큰 운전대가 달린 버스 운전석',busDriver()),
 thing('bus-lane','버스 옆 차로','rug',RUG,'AD PB','버스 · 택시 차내 미디어|거리','흰 점선과 노란 중앙선이 그려진 차로',busLane()),
 thing('taxi-cut','지붕을 걷어 낸 택시','sofa',FIX,'AD PB','버스 · 택시 차내 미디어|거리','뒷좌석 앞에 화면 자리가 있는, 안이 보이는 주황색 택시',taxiCut()),
 thing('bus-floor','버스 바닥','rug',RUG,'AD PB','버스 · 택시 차내 미디어|버스','노란 문턱 표시가 있는 버스 바닥재',busFloor()),
 thing('storyboard-wall','스토리보드 벽','decor',FIX,'AD MB OF','콘텐츠 제작실|기획실|제작 스튜디오','컷마다 그림과 설명을 붙이고 순서를 잇는 스토리보드 판',storyboard()),
 thing('pen-display','펜 화면','decor',TOOL,'AD MB ED','콘텐츠 제작실|디자인실','여우 캐릭터를 그리고 있는 비스듬한 펜 화면',penDisplay(),TOP),
 thing('fox-figure','여우 캐릭터 조형','decor',DECO,'AD MB RT TP','콘텐츠 제작실|팝업 매장|포토존','광고 주인공 여우의 조형물',foxFigure()),
 thing('news-clocks','세계 시각과 속보 띠','decor',FIX,'MB PB FN','보도국 뉴스룸|상황실','다섯 도시의 시계와 붉은 속보 띠',newsClocks()),
 thing('news-hub','보도국 둥근 데스크','roundtable',DESK,'MB PB','보도국 뉴스룸|상황실','붉은 테를 두르고 빙 둘러앉는 취재 배정 데스크',newsHub()),
 thing('news-rack','신문 걸이','decor',STORE,'MB PB ED','보도국 뉴스룸|도서관|라운지','막대에 끼운 신문을 층층이 건 벽 걸이',newsRack()),
 thing('news-bundles','묶은 신문 더미','decor',DECO,'MB PB','보도국 뉴스룸|편집국','붉은 끈으로 묶은 신문 더미',newsBundles()),
 thing('news-mics','취재 마이크','decor',TOOL,'MB PB VN','보도국 뉴스룸|기자실','색 상자를 끼운 취재 마이크 세 개',newsMics(),TOP),
 thing('edit-console','편집 콘솔','desk',DESK,'MB AD','편집실|색보정실','색색 클립이 놓인 타임라인 판과 조그 휠, 색 보정 공이 있는 편집 책상',editConsole()),
 thing('acoustic-wall','벽 흡음판과 확산판','decor',FIX,'MB ED RG AD','편집실|녹음실|방송실','천 흡음판과 나무 확산판',acousticWall()),
 thing('film-strip','필름 벽 장식','decor',DECO,'MB VN AD','편집실|영화관','다섯 장면이 담긴 필름 모양 벽 장식',filmStrip()),
 thing('van-wall','중계차 안쪽 벽','decor',FIX,'MB VN PB','중계차|이동 스튜디오','양 끝에 장비 랙이 있고 가운데 화면 벽을 다는 중계차 안쪽 벽',vanWall()),
 thing('van-cab','위성 안테나를 단 중계차 운전대','decor',FIX,'MB VN PB','중계차|현장 중계','지붕에 접시 안테나를 올린 중계차 앞부분',vanCab()),
 thing('van-cut','잘라 낸 중계차 옆판','partition',FIX,'MB VN PB','중계차|현장 중계','안이 보이도록 낮게 잘라 낸 중계차 옆판과 바퀴',vanCut()),
 thing('van-tail','잘라 낸 중계차 뒤판','partition',FIX,'MB VN PB','중계차|현장 중계','후미등과 범퍼가 남은 중계차 뒤판의 밑동',busTail(VAN,FLAME)),
 thing('van-floor','중계차 바닥','rug',RUG,'MB VN PB','중계차','짙은 고무 바닥',vanFloor()),
 thing('van-desk','중계 제작 데스크','desk',DESK,'MB VN','중계차|부조정실','화면 전환 버튼과 손잡이, 음향 페이더가 놓인 긴 제작 데스크',vanDesk()),
 thing('flight-cases','바퀴 달린 장비 상자','decor',STORE,'MB VN TP','중계차|무대 뒤|촬영장','은색 모서리를 두른 검은 장비 상자 두 개',flightCases()),
 thing('costume-king','임금의 붉은 옷','decor',DECO,'MB TP VN HT','의상·소품실|의상 체험','금빛 무늬의 붉은 임금 옷과 검은 관을 입힌 인체 받침',costumeKing()),
 thing('costume-hanbok','한복','decor',DECO,'MB TP VN HT','의상·소품실|의상 체험','노란 저고리와 붉은 치마를 입힌 인체 받침',costumeHanbok()),
 thing('costume-armour','기사 갑옷','decor',DECO,'MB TP VN','의상·소품실|전시실','깃을 꽂은 투구와 방패, 칼이 있는 갑옷',costumeArmour()),
 thing('costume-rail','공연 의상 행거','shelf',STORE,'MB TP VN','의상·소품실|분장실','금빛 단을 두른 색색의 공연 의상이 걸린 바퀴 행거',costumeRail()),
 thing('costume-props','모자 · 가면 · 구두 소품 선반','shelf',STORE,'MB TP VN','의상·소품실|분장실','모자와 왕관, 가발과 가면, 등과 전화기, 구두가 놓인 소품 선반',propShelf()),
 thing('sewing-table','재봉대','desk',DESK,'MB RT TP ID','의상·소품실|수선실','재봉틀과 실, 붉은 천이 놓인 재봉대',sewingTable()),
 thing('ad-posters','광고 포스터 석 장','decor',DECO,'AD MB RT','콘텐츠 제작실|기획실','여우 캐릭터와 음료, 옥상 광고판을 그린 광고 포스터',adPosters()),
 thing('ob-cable','바닥 중계 케이블','rug',RUG,'MB VN TP','중계차|현장 중계','카메라로 이어지는 검정 · 빨강 케이블',cableRun()),
 thing('film-clapper','슬레이트','decor',TOOL,'MB AD VN','편집실|촬영장','빗금 막대를 연 촬영 슬레이트',clapper(),TOP),
 thing('led-wing-left','굽은 LED 날개 (왼쪽)','decor',FIX,'MB VN TP','버추얼 프로덕션 스튜디오','가운데 대형 화면의 풍경을 왼쪽으로 굽혀 잇는 촬영용 화면 벽',ledWing(-1)),
 thing('led-wing-right','굽은 LED 날개 (오른쪽)','decor',FIX,'MB VN TP','버추얼 프로덕션 스튜디오','가운데 대형 화면의 풍경을 오른쪽으로 굽혀 잇는 촬영용 화면 벽',ledWing(1)),
 thing('camera-crane','촬영 크레인','decor',FIX,'MB VN AD','버추얼 프로덕션 스튜디오|촬영장','긴 팔 끝에 카메라를 달고 뒤에 무게추를 둔 촬영 크레인',cameraCrane()),
 thing('film-camp-log','통나무 의자','bench',BENCH,'MB TP HT PB','버추얼 프로덕션 스튜디오|캠핑장','굵은 통나무를 눕힌 의자',campLog()),
 thing('film-camp-fire','모닥불','decor',DECO,'MB TP HT PB','버추얼 프로덕션 스튜디오|캠핑장','돌을 두른 모닥불',campFire()),
 thing('film-camp-tent','작은 천막','decor',FIX,'MB TP HT PB','버추얼 프로덕션 스튜디오|캠핑장','앞자락을 젖힌 야영 천막',campTent()),
 thing('set-ground','촬영 세트 풀밭','rug',RUG,'MB TP','버추얼 프로덕션 스튜디오','야영지처럼 꾸민 풀밭 바닥',setGround()),
 thing('set-rock','바위와 풀','decor',DECO,'MB TP PB','버추얼 프로덕션 스튜디오|야외 세트','세트에 두는 바위와 풀 포기',setRock()),
 thing('radio-table','라디오 생방송 원탁','roundtable',DESK,'MB RG ED','라디오 부스|방송실','팔에 단 색색의 마이크 셋과 붉은 표시등이 있는 원탁',radioTable()),
 thing('radio-window','유리 너머 라디오 조정실','decor',FIX,'MB RG','라디오 부스|방송실','켜진 방송 표시등 아래 유리 너머로 기술감독이 보이는 창',radioWindow()),
 thing('radio-records','음반장과 턴테이블','shelf',STORE,'MB FB SV','라디오 부스|음악 감상실','음반이 꽂힌 낮은 장 위의 턴테이블',radioRecords()),
 thing('booth-foam','녹음 부스 방음벽','decor',FIX,'MB ED RG','녹음 · 더빙실|방송실','쐐기 스펀지를 엇갈려 붙인 방음벽',boothFoam()),
 thing('booth-side','잘라 낸 녹음 부스 옆벽','partition',FIX,'MB ED RG','녹음 · 더빙실','안이 보이도록 비스듬히 잘라 낸 녹음 부스 벽',boothSide()),
 thing('booth-front','잘라 낸 녹음 부스 앞벽과 문','partition',FIX,'MB ED RG','녹음 · 더빙실','두꺼운 방음문이 열린 녹음 부스 앞벽의 밑동',boothFront()),
 thing('studio-mic','팝 필터를 단 녹음 마이크','decor',FIX,'MB ED RG','녹음 · 더빙실|방송실','둥근 팝 필터와 충격 흡수 고리가 있는 큰 녹음 마이크',studioMic()),
 thing('mix-console','대형 음향 콘솔','desk',DESK,'MB VN RG','녹음 · 더빙실|음향 조정실','채널마다 손잡이와 페이더가 늘어선 대형 음향 콘솔',mixConsole()),
 thing('photo-sweep','굽어 내려오는 배경 종이','partition',FIX,'MB RT AD','포토 스튜디오|촬영실','두 기둥에 건 분홍 배경 종이가 바닥으로 굽어 내려온 촬영 배경',photoSweep()),
 thing('photo-paper-floor','바닥에 깐 배경 종이','rug',RUG,'MB RT AD','포토 스튜디오|촬영실','배경에서 이어져 바닥에 깔린 분홍 종이',photoFloor()),
 thing('photo-rolls','색 배경 종이 걸이','decor',STORE,'MB RT AD','포토 스튜디오|촬영실','다섯 가지 색의 배경 종이 두루마리를 건 벽 걸이',photoRolls()),
 thing('photo-umbrella','우산 조명','decor',FIX,'MB RT AD','포토 스튜디오|촬영실','흰 우산으로 빛을 퍼뜨리는 촬영 조명',photoUmbrella()),
 thing('photo-camera','삼각대에 올린 사진기','decor',FIX,'MB RT AD TP','포토 스튜디오|촬영실','큰 렌즈를 단 사진기와 삼각대',photoCamera()),
 thing('photo-cart','촬영 확인 작업대','desk',DESK,'MB RT AD','포토 스튜디오|촬영장','찍은 사진을 바로 보는 바퀴 달린 작업대와 렌즈 가방',photoCart()),
 thing('creator-wall','네온 배경 벽','decor',FIX,'MB RT OE','크리에이터 스튜디오|라이브 방송','번개 · 심장 · 물결 네온과 소품 선반이 있는 방송 배경 벽',creatorWall()),
 thing('creator-desk','방송 책상','desk',DESK,'MB RT OE','크리에이터 스튜디오|라이브 방송','마이크 팔과 색 조명 띠, 단축 버튼이 있는 방송 책상',creatorDesk()),
 thing('creator-ring','휴대폰을 끼우는 링 조명','decor',FIX,'MB RT OE','크리에이터 스튜디오|라이브 방송','가운데에 휴대폰을 끼우는 둥근 조명',creatorRing()),
 thing('esports-booth-red','붉은 팀 선수석','desk',DESK,'VN SV','e스포츠 경기 무대','불꽃 문장과 빛 띠를 두른 세 자리 선수석',teamBooth('red')),
 thing('esports-booth-blue','푸른 팀 선수석','desk',DESK,'VN SV','e스포츠 경기 무대','늑대 문장과 빛 띠를 두른 세 자리 선수석',teamBooth('blue')),
 thing('esports-trophy','e스포츠 우승컵','decor',FIX,'VN SV SF','e스포츠 경기 무대|선수 연습실','빛나는 육각 받침에 올린 금빛 우승컵',teamTrophy()),
 thing('esports-floor','e스포츠 무대 바닥','rug',RUG,'VN SV','e스포츠 경기 무대','붉은 쪽과 푸른 쪽으로 나뉘고 가운데 원이 빛나는 무대 바닥',arenaFloor()),
 thing('stage-truss','무대 조명 틀','decor',FIX,'VN TP MB ED','e스포츠 경기 무대|공연장','여섯 조명을 매단 무대 위 틀',lightTruss()),
 thing('esports-banner-red','붉은 팀 깃발','decor',DECO,'VN SV','e스포츠 경기 무대|중계·해설석','불꽃 문장의 세로 깃발',teamBanner('red')),
 thing('esports-banner-blue','푸른 팀 깃발','decor',DECO,'VN SV','e스포츠 경기 무대|선수 연습실','늑대 문장의 세로 깃발',teamBanner('blue')),
 thing('esports-desk','연습용 게이밍 책상','desk',DESK,'VN SV','선수 연습실|PC방','빛 띠와 헤드셋 거치대가 있는 한 사람 책상',gamerDesk()),
 thing('team-chair-blue','푸른 팀 게이밍 의자','taskchair',SEAT,'VN SV','선수 연습실|e스포츠 경기 무대','푸른 띠를 두른 게이밍 의자',teamChair('blue')),
 thing('team-chair-red','붉은 팀 게이밍 의자','taskchair',SEAT,'VN SV','e스포츠 경기 무대|중계·해설석','붉은 띠를 두른 게이밍 의자',teamChair('red')),
 thing('esports-strategy','전략판','decor',FIX,'VN SV','선수 연습실','세 갈래 길 지도에 두 팀의 말을 붙인 전략판',strategyBoard()),
 thing('esports-jerseys','유니폼 액자 석 점','decor',DECO,'VN SV SF','선수 연습실|스포츠 라운지','등번호가 보이는 팀 유니폼 액자',teamWall()),
 thing('arena-window','창 너머 e스포츠 경기장','decor',FIX,'VN SV','중계·해설석|스카이박스','무대 화면과 응원봉을 든 객석이 내려다보이는 창',arenaWindow()),
 thing('caster-desk','해설 책상','desk',DESK,'VN SV MB','중계·해설석','붉은 면과 푸른 면이 만나는 앞판, 마이크와 헤드셋이 놓인 해설 책상',casterDesk()),
 thing('esports-mat','팀 문장 깔개','rug',RUG,'VN SV','선수 연습실','늑대 문장이 크게 짜인 짙은 남색 깔개',teamMat()),
 thing('studio-rug','방송실 깔개','rug',RUG,'MB VN','라디오 부스|크리에이터 스튜디오','테두리를 두른 넓은 청회색 깔개',studioRug()),
];
