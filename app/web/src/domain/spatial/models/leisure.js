// 쉬고 즐기는 곳의 장비와 가구 — 리조트 호텔 · 캠핑과 스키 · 놀이공원 · 아쿠아리움과 과학관 · 박물관 뒤편 · 전시장 (plans/leisure.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,castor,handle,fronts,leaf,aim,surface} from '../furniture-kit.js';
import {thing} from './thing.js';
import {car} from './shared.js';
const R=n=>Math.round(n*1e4)/1e4,PI=Math.PI,HALF=PI/2,FIX='공간 구획 · 비품',STORE='수납 · 진열 · 운반',TABLE='책상 · 테이블',SEAT='의자 · 좌석',BED='침대 · 휴식 가구',DECO='패브릭 · 생활 장식',MAT='러그 · 바닥 매트';

// ── 이 파일에서 쓰는 작은 도구 ──
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
const rect=(cx,cy,w,h)=>[[R(cx-w/2),R(cy-h/2)],[R(cx+w/2),R(cy-h/2)],[R(cx+w/2),R(cy+h/2)],[R(cx-w/2),R(cy+h/2)]];
/** 각진 얇은 판 — 앞을 보는 판(plate) · 눕힌 판(flat) · 옆을 보는 판(side) */
const plate=(x,y,z,w,h,d,m='body',o={})=>ext('z',rect(x,y,w,h),d,m,{at:z,...o});
const flat=(x,y,z,w,h,d,m='body',o={})=>ext('y',rect(x,z,w,d),h,m,{at:y,...o});
const side=(x,y,z,w,h,d,m='body',o={})=>ext('x',rect(z,y,d,h),w,m,{at:x,...o});
/** 구멍 난 판 — holes 는 가구 좌표의 다각형들 */
const pierced=(axis,outer,holes,depth,m,o={})=>{const u=outer.map(p=>p[0]),v=outer.map(p=>p[1]),cu=(Math.min(...u)+Math.max(...u))/2,cv=(Math.min(...v)+Math.max(...v))/2;return ext(axis,outer,depth,m,{...o,holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))});};
/** 부품 묶음을 옮기고 y 축으로 deg 도 돌린다(+Z 가 +X 쪽으로) — 이미 기울어진 부품도 함께 돈다 */
function place(parts,x=0,y=0,z=0,deg=0){
 if(!deg)return parts.flat().map(p=>({...p,position:[R(p.position[0]+x),R(p.position[1]+y),R(p.position[2]+z)]}));
 const a=deg*PI/180,c=Math.cos(a),s=Math.sin(a);
 return parts.flat().map(p=>{const [px,py,pz]=p.position,[rx=0,ry=0,rz=0]=p.rotate||[],[cx,sx,cy,sy,cz,sz]=[Math.cos(rx),Math.sin(rx),Math.cos(ry),Math.sin(ry),Math.cos(rz),Math.sin(rz)];
  const m=[[cy*cz,-cy*sz,sy],[cx*sz+sx*sy*cz,cx*cz-sx*sy*sz,-sx*cy],[sx*sz-cx*sy*cz,sx*cz+cx*sy*sz,cx*cy]],q=(i,j)=>[c*m[0][j]+s*m[2][j],m[1][j],-s*m[0][j]+c*m[2][j]][i],up=Math.abs(q(0,2))>.99999;
  return {...p,position:[R(px*c+pz*s+x),R(py+y),R(-px*s+pz*c+z)],rotate:[R(up?Math.atan2(q(2,1),q(1,1)):Math.atan2(-q(1,2),q(2,2))),R(Math.asin(Math.max(-1,Math.min(1,q(0,2))))),R(up?0:Math.atan2(-q(0,1),q(0,0)))]};});
}
/** 닫힌 부드러운 곡선 — 점과 점 사이를 k 번 나눈다 */
const smooth=(pts,k=6)=>pts.flatMap((p1,i)=>{const n=pts.length,p0=pts[(i-1+n)%n],p2=pts[(i+1)%n],p3=pts[(i+2)%n];return Array.from({length:k},(_,j)=>{const t=j/k;return [0,1].map(a=>R(.5*(2*p1[a]+(p2[a]-p0[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t*t+(3*p1[a]-p0[a]-3*p2[a]+p3[a])*t*t*t)));});});
/** 닫힌 윤곽을 d 만큼 바깥으로(음수면 안으로) */
const grow=(pts,d)=>{const n=pts.length,turn=pts.reduce((s,[x,y],i)=>{const [u,v]=pts[(i+1)%n];return s+x*v-u*y;},0)>0?1:-1;return pts.map((p,i)=>{const a=pts[(i-1+n)%n],b=pts[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [R(p[0]+turn*dy/l*d),R(p[1]-turn*dx/l*d)];});};
const shift=(pts,dx,dy)=>pts.map(([x,y])=>[R(x+dx),R(y+dy)]);
/** 앞을 보는 납작한 타원 — 창에 비친 풍경 · 사람 그림자 */
const oval1=(x,y,a,b,z,m,o={})=>ext('z',oval(a,b,x,y,18),.002,m,{at:z,finish:'glow',...o});
/** 가는 테 — 눕힌 원 */
const hoop=(x,y,z,r,t,m,o={})=>tube(oval(r,r,x,z,24).map(([a,b])=>[a,y,b]),t,m,{closed:true,finish:'steel',radial:6,...o});
/** 굵은 고리 — 튜브 · 구명환. 기본은 눕힌 것 */
const ring=(x,y,z,r,t,m,o={})=>({shape:'torus',position:[x,y,z],size:[r,r,t*5],material:m,rotate:[HALF,0,0],...o});

// ── 야외 수영장 ──
// 물은 바닥과 같은 높이다 — 뒤와 왼쪽 가장자리에 안쪽 벽을 띠로 그려 깊이가 보이게 한다
const POOL=smooth([[-2.2,-.1],[-1.75,-1.1],[-.55,-1.28],[.65,-1.0],[1.7,-1.2],[2.3,-.35],[2.2,.8],[1.25,1.3],[.05,1.05],[-1.05,1.28],[-2.0,.8]],5);
const pool=()=>{const water=shift(grow(POOL,-.05),.045,.055),wave=(x,z,l,a)=>tube(Array.from({length:7},(_,i)=>[R(x+(i/6-.5)*l),.0135,R(z+Math.sin(i*1.15+x)*.035+(i/6-.5)*a)]),.0045,'#e3f7f7',{finish:'satin',radial:5,bend:.04});
 return [pierced('y',grow(POOL,.24),[POOL],.012,'#f1ebdd',{at:.006,finish:'stone'}),pierced('y',grow(POOL,.035),[grow(POOL,-.004)],.004,'#cfc4ae',{at:.0125}),ext('y',POOL,.008,'#a9dcdf',{at:.004,finish:'gloss'}),ext('y',water,.0105,'#37a9c3',{at:.00525,finish:'gloss'}),ext('y',shift(grow(POOL,-.42),.05,.06),.0112,'#2a93b4',{at:.0056,finish:'gloss'}),ext('y',smooth([[.35,-.35],[1.2,-.5],[1.75,.0],[1.55,.5],[.8,.6],[.2,.2]],5),.0118,'#2182a6',{at:.0059,finish:'gloss'}),
  ...place([cyl(0,.027,0,.25,.03,'#d3ad78',{finish:'wood'}),hoop(0,.04,0,.25,.007,'#b98f60',{finish:'wood'}),...[[-.08,-.05,.06],[.09,-.08,.05],[.03,.11,.07]].map(([x,z,q])=>cyl(x,.044,z,q,.006,'#fbf8ef')),...[[-.08,-.05,.036,'#e8a950'],[.09,-.08,.028,'#d9473a'],[.01,.1,.03,'#f0c95a'],[.06,.13,.026,'#7fb069']].map(([x,z,q,m])=>cyl(x,.048,z,q,.004,m))],1.5,0,-.42),
  ...[[-1.5,-.55,.6,.1],[-.7,-.8,.5,-.06],[.2,-.5,.7,.08],[1.3,-.62,.55,-.1],[1.85,.2,.5,.12],[.9,.35,.6,-.05],[-.2,.45,.7,.1],[-1.2,.3,.55,-.08],[-1.6,.75,.4,.05],[.6,.85,.5,.07],[1.6,.8,.45,-.06]].map(a=>wave(...a))];};
/** 물가의 손잡이 사다리 — 물 쪽이 +Z */
const poolLadder=()=>[...[-1,1].map(s=>tube([[s*.25,0,-.3],[s*.25,.72,-.3],[s*.25,.84,-.12],[s*.25,.6,.12],[s*.25,.02,.22]],.021,'silver',{finish:'chrome',bend:.1})),...[-1,1].map(s=>cyl(s*.25,.008,-.3,.05,.016,'silver',{finish:'steel'})),...[.06,.26].map(y=>box(0,y,R(.235-y*.2),.46,.03,.09,'#f4f7f7',{finish:'satin',cornerRadius:.01}))];
/** 선베드 하나 — 머리가 −Z. 등받이는 몸이 기대는 각도 */
const lounger=(x,towel)=>[...[-1,1].flatMap(s=>[side(R(x+s*.31),.27,0,.045,.06,1.86,'#c9a273',{finish:'wood'}),...[-.72,0,.8].map(z=>side(R(x+s*.31),.125,z,.05,.25,.06,'#c9a273',{finish:'wood'}))]),...[-.85,.9].map(z=>plate(x,.27,z,.6,.05,.05,'#c9a273',{finish:'wood'})),flat(x,.29,.34,.57,.02,1.14,'#b98f60',{finish:'wood'}),
 surface(soft(x,.345,.34,.56,.09,1.16,'#fbf8ef',{radius:.035,crown:.008,finish:'fabric'})),soft(x,.745,-.475,.56,.98,.09,'#fbf8ef',{radius:.035,crown:.008,finish:'fabric',rotate:[-.5236,0,0]}),box(x,.69,-.53,.5,.9,.025,'#b98f60',{finish:'wood',rotate:[-.5236,0,0]}),...[-1,1].map(s=>tube([[x+s*.24,.3,-.86],[x+s*.24,.72,-.62]],.014,'#b98f60',{finish:'wood'})),
 ...(towel?[soft(x,.4,.42,.5,.022,.94,towel,{radius:.01,finish:'fabric'}),...[.1,.42,.74].map(z=>flat(x,.413,z,.505,.004,.07,'#fbf8ef',{finish:'fabric'}))]:[soft(x,1.08,-.62,.36,.17,.08,'#4db3b8',{radius:.035,finish:'fabric',rotate:[-.5236,0,0]})])];
/** 파라솔 — 기둥 받침과 여덟 살 우산. (x, z) 기둥 자리 */
const parasol=(x,z,r,y,m,edge)=>[disc(x,.035,z,.26,.07,'#d9d5ca',{finish:'stone'}),cyl(x,R(y/2+.1),z,.024,R(y+.2),'#c9a273',{finish:'wood'}),{shape:'cylinder',position:[x,R(y+.16),z],size:[r,.36,r],material:m,finish:'fabric',top:.05,sides:8},{shape:'cylinder',position:[x,R(y-.06),z],size:[R(r+.004),.085,R(r+.004)],material:edge,finish:'fabric',sides:8},{shape:'cylinder',position:[x,R(y+.37),z],size:[R(r*.2),.1,R(r*.2)],material:edge,finish:'fabric',top:.1,sides:8},ball(x,R(y+.44),z,.035,.045,.035,'#c9a273',{finish:'wood'}),
 ...Array.from({length:8},(_,i)=>{const a=i/8*PI*2+PI/8;return tube([[R(x+Math.sin(a)*r*1.075),R(y-.012),R(z+Math.cos(a)*r*1.075)],[R(x+Math.sin(a)*.06),R(y+.345),R(z+Math.cos(a)*.06)]],.009,edge,{finish:'fabric',radial:5});})];
/** 코코넛 음료 */
const coconut=(x,y,z)=>[ball(x,R(y+.06),z,.062,.06,.062,'#8a6238',{finish:'fabric'}),cyl(x,R(y+.108),z,.044,.012,'#fbf6ea'),tube([[x+.01,R(y+.1),z],[x+.045,R(y+.22),z+.01]],.005,'#d9473a'),{shape:'cylinder',position:[x-.03,R(y+.18),z],size:[.05,.025,.05],material:'#e39bb3',finish:'fabric',top:.05,sides:8},cyl(x-.03,R(y+.13),z,.003,.1,'#c9a273')];
const sunbeds=()=>[...lounger(-.62,'#4db3b8'),...lounger(.62),...parasol(-.05,-.72,.98,2.12,'#fbf8ef','#4db3b8'),disc(0,.4,.02,.24,.025,'#f1ebdd',{finish:'stone'}),cyl(0,.2,.02,.022,.39,'#c9a273',{finish:'wood'}),disc(0,.012,.02,.15,.024,'#c9a273',{finish:'wood'}),...coconut(-.08,.414,.04),...coconut(.1,.414,-.05)];
/** 안전요원 의자 — 높은 흰 사다리 의자 · 빨간 방석과 우산 · 구명환 */
const guardChair=()=>[...[-1,1].flatMap(s=>[leg(s*.29,.24,1.36,'#fbfaf5',{r:.032,foot:1,lean:[s*.12,.22],finish:'paint'}),leg(s*.29,-.24,1.36,'#fbfaf5',{r:.032,foot:1,lean:[s*.12,-.2],finish:'paint'}),tube([[s*.31,1.62,-.27],[s*.31,1.62,.22],[s*.31,1.36,.22]],.024,'#fbfaf5',{finish:'paint',bend:.05}),tube([[s*.29,1.36,-.25],[s*.29,2.0,-.31]],.026,'#fbfaf5',{finish:'paint'}),tube([[s*.385,.4,.42],[s*.385,.4,-.4]],.02,'#fbfaf5',{finish:'paint'})]),
 ...[.24,.5].map(y=>box(0,y,R(.24+.22*(1.36-y)/1.36),R(.58+.24*(1.36-y)/1.36),.045,.05,'#fbfaf5',{finish:'paint',cornerRadius:.008})),box(0,.8,.38,.74,.035,.26,'#fbfaf5',{finish:'paint',cornerRadius:.008}),box(0,1.33,0,.66,.05,.56,'#fbfaf5',{finish:'paint',cornerRadius:.01}),surface(soft(0,1.385,.01,.54,.06,.48,'#f2e9d2',{radius:.025,crown:.008,finish:'fabric'})),...[1.62,1.84].map(y=>box(0,y,R(-.26-(y-1.36)*.09),.6,.11,.024,'#f2b735',{finish:'paint',cornerRadius:.008})),
 tube([[0,1.34,-.31],[0,2.1,-.44],[0,2.8,-.66]],.02,'#fbfaf5',{finish:'paint'}),{shape:'cylinder',position:[0,2.79,-.66],size:[.56,.24,.56],material:'#d9473a',finish:'fabric',top:.05,sides:8},{shape:'cylinder',position:[0,2.645,-.66],size:[.563,.055,.563],material:'#fbfaf5',finish:'fabric',sides:8},ball(0,2.92,-.66,.03,.035,.03,'#fbfaf5'),
 ring(.41,.98,0,.24,.032,'#f0803c',{rotate:[0,HALF,0],finish:'satin'}),...[0,1,2,3].map(i=>{const a=i/4*PI*2+PI/4;return box(.41,R(.98+Math.cos(a)*.192),R(Math.sin(a)*.192),.075,.1,.1,'#fbfaf5',{cornerRadius:.03,rotate:[a,0,0]});})];
/** 야자수 — 마디진 줄기와 아홉 갈래 잎. 뿌리는 바닥의 모래 원에 묻힌다 */
const frondHalf=(l,w0,w1,teeth)=>{const a=[],b=[];for(let i=0;i<teeth;i++){const t=i/teeth,u=(i+.82)/teeth,w=n=>w0+(w1-w0)*Math.sin(Math.min(1,n)*HALF);a.push([R(w(t)*.34+.012),R(l*(t-.5))],[R(w(u)),R(l*(u-.5)+l*.05)]);b.push([R(-w(t)*.34-.012),R(l*(t-.5))],[R(-w(u)),R(l*(u-.5)+l*.05)]);}return [...a,[.01,R(l*.56)],[-.01,R(l*.56)],...b.reverse()];};
const frond=(x,y,z,yaw,up,down,k=1)=>{const at=(px,py,pz,l,tilt,prof,m)=>{const a=yaw*PI/180,t=tilt*PI/180,d=[Math.sin(a)*Math.cos(t),-Math.sin(t),Math.cos(a)*Math.cos(t)];return [{...ext('y',prof,.012,m,{finish:'leaf'}),position:[R(px+d[0]*l/2),R(py+d[1]*l/2),R(pz+d[2]*l/2)],rotate:aim(yaw,tilt)},d.map((n,i)=>R([px,py,pz][i]+n*l))];};
 const l1=.52*k,l2=.72*k,[p1,mid]=at(x,y,z,l1,-up,frondHalf(l1,.04,.17*k,5),'#5f9a4a'),[p2]=at(...mid,l2,down,frondHalf(l2,.17*k,.03,7),'#4f8a42');return [p1,p2];};
const palm=()=>{const n=7,out=[disc(0,.006,0,.62,.012,'#e3d3ae',{finish:'matte',edge:.004})];let x=-.16;for(let i=0;i<n;i++){const h=.34,r=.088-i*.0045;out.push(cyl(R(x),R(h/2+.01+i*h*.985),0,R(r),h,i%2?'#a98a62':'#b3956c',{top:1.12,finish:'wood',rotate:[0,0,-.11]}));x+=.038;}
 const cx=R(x+.0),cy=2.36;out.push(ball(cx,cy,0,.1,.09,.1,'#7f9a4f',{finish:'leaf'}),...[[.09,-.05],[-.07,.08],[.05,.1]].map(([a,b])=>ball(R(cx+a),R(cy-.09),b,.062,.068,.062,'#8a6238',{finish:'satin'})));
 for(let i=0;i<9;i++)out.push(...frond(cx,R(cy+.04),0,i*40+(i%2)*9,24+(i%3)*9,30+(i%3)*12,.98+(i%2)*.1));return out;};
/** 홍학 튜브 — 물에 뜬 분홍 고리와 굽은 목 */
const flamingo=()=>[ring(0,.1,0,.4,.105,'#f28fa6',{finish:'gloss'}),tube([[0,.12,.3],[0,.42,.42],[0,.66,.3],[0,.72,.42],[0,.64,.52]],.052,'#f28fa6',{finish:'gloss',bend:.14}),ball(0,.68,.5,.07,.065,.08,'#f28fa6',{finish:'gloss'}),{shape:'cylinder',position:[0,.6,.585],size:[.034,.13,.034],material:'#2b2f33',top:1.5,rotate:[.55,0,0]},...[-1,1].map(s=>ball(s*.055,.705,.53,.016,.018,.012,'#23282c',{finish:'gloss'})),...[-1,1].map(s=>ball(s*.36,.2,-.06,.06,.1,.17,'#f7b3c2',{finish:'gloss'})),ball(0,.25,-.38,.09,.12,.05,'#f7b3c2',{finish:'gloss'})];
/** 수건과 음료 자리의 뒷판 — 나무 살 벽과 줄무늬 차양은 따로 단다 */
const poolWall=()=>[...Array.from({length:10},(_,i)=>plate(R(-.86+i*.191),1.12,.03,.165,2.24,.03,i%2?'#d9bb8e':'#cfae7f',{finish:'wood'})),...[.3,1.95].map(y=>plate(0,y,.008,1.88,.07,.014,'#a98252',{finish:'wood'})),box(0,2.26,.035,1.94,.05,.07,'#a98252',{finish:'wood'})];
const awning=(w,d,a,b)=>{const n=Math.round(w/.26),out=[tube([[-w/2,.02,.03],[w/2,.02,.03]],.016,'silver')];for(let i=0;i<n;i++){const x=R(-w/2+(i+.5)*w/n),m=i%2?a:b;out.push(ext('x',[[.02,.42],[d,.12],[d,.105],[.02,.4]],R(w/n-.002),m,{at:x,finish:'fabric'}),ext('z',[[R(x-w/n/2+.001),.115],[R(x+w/n/2-.001),.115],[R(x+w/n/2-.001),.04],[R(x+w/n*.2),.005],[R(x-w/n*.2),.005],[R(x-w/n/2+.001),.04]],.008,m,{at:R(d-.002),finish:'fabric'}));}return out;};

// ── 카지노 ──
const FELT='#1f7a50',CHERRYWOOD='#4a2e24',GOLD='#c9a35a',CHIP=['#e6b84a','#3f6fae','#c9473a','#f4f1e6','#6f4fa0'];
/** 둥근 띠의 한 조각(룰렛 칸) — 눕힌 판 */
const wedge=(cx,cz,r1,r2,a,b,y,h,m,o={})=>ext('y',[...arc(cx,cz,r2,a,b,2),...arc(cx,cz,r1,b,a,2)],h,m,{at:y,...o});
const chips=(x,y,z,n,m)=>[cyl(x,R(y+n*.006),z,.022,R(n*.012),m,{finish:'satin'}),cyl(x,R(y+n*.012+.0015),z,.013,.003,'#fbf8ef')];
/** 게임 테이블의 몸 — 깔개 천, 둘레의 가죽 팔걸이, 돌려 깎은 다리. out 은 평면 윤곽 */
const gameTable=(out,legs,y=.84)=>[ext('y',grow(out,-.16),.15,CHERRYWOOD,{at:R(y-.115),finish:'wood',bevel:.012}),ext('y',out,.045,CHERRYWOOD,{at:R(y-.024),finish:'wood',bevel:.01}),surface(ext('y',grow(out,-.07),.006,FELT,{at:R(y+.001),finish:'fabric'})),tube(grow(out,-.035).map(([a,b])=>[a,R(y+.012),b]),.042,'#6b2f2c',{closed:true,finish:'leather',bend:.05,radial:8}),
 ...legs.map(([x,z])=>lathe(x,0,z,[[0,0],[.26,0],[.27,.03],[.21,.07],[.1,.11],[.075,.17],[.11,.27],[.14,.38],[.1,.5],[.13,.58],[.2,R(y-.19)],[0,R(y-.19)]],CHERRYWOOD,{finish:'wood'}))];
/** 룰렛 — 왼쪽의 바퀴와 붉고 검은 칸, 쌓아 둔 칩. 딜러는 뒤(−Z), 손님은 앞 */
const roulette=()=>{const y=.844,wx=-.92,out=[...gameTable(roundRect(2.7,1.3,.3),[[-.8,0],[.8,0]])];
 out.push(lathe(wx,y,0,[[0,0],[.4,0],[.45,.05],[.46,.12],[.43,.135],[.39,.1],[.33,.07],[0,.065]],'#7a4a2c',{finish:'gloss'}),hoop(wx,R(y+.13),0,.452,.011,GOLD),hoop(wx,R(y+.094),0,.335,.008,GOLD));
 for(let i=0;i<25;i++)out.push(wedge(wx,0,.21,.315,i*14.4+.6,i*14.4+13.8,R(y+.079),.012,i===0?'#2f9a55':i%2?'#c2352d':'#1c1f23',{finish:'gloss'}));
 out.push(lathe(wx,R(y+.07),0,[[0,0],[.205,0],[.2,.018],[.12,.04],[.05,.075],[.028,.1],[.03,.13],[.05,.14],[.028,.165],[0,.17]],GOLD,{finish:'steel'}),...[0,1,2,3].map(i=>{const a=i*HALF+.4;return tube([[wx,R(y+.19),0],[R(wx+Math.sin(a)*.1),R(y+.17),R(Math.cos(a)*.1)]],.008,GOLD,{finish:'steel'});}),ball(R(wx+.24),R(y+.1),.12,.017,.017,.017,'#ffffff',{finish:'gloss'}));
 out.push(flat(.4,R(y+.0055),.05,1.5,.002,.74,'#f4f1e6'));for(let c=0;c<12;c++)for(let r=0;r<3;r++)out.push(flat(R(-.265+c*.121),R(y+.0075),R(-.245+r*.121),.111,.003,.111,(c+r)%2?'#c2352d':'#1c1f23',{finish:'fabric'}));
 for(let i=0;i<3;i++)out.push(flat(R(-.082+i*.484),R(y+.0075),.137,.474,.003,.085,FELT,{finish:'fabric'}));for(let i=0;i<6;i++)out.push(flat(R(-.204+i*.242),R(y+.0075),.27,.232,.003,.15,i===2?'#c2352d':i===3?'#1c1f23':FELT,{finish:'fabric'}));
 for(const [x,z,n,k]of [[.1,-.13,4,0],[.46,.0,6,1],[.7,-.24,3,2],[-.08,.12,5,3],[.95,.14,4,4],[.29,.27,7,2]])out.push(...chips(x,R(y+.009),z,n,CHIP[k]));for(let i=0;i<7;i++)out.push(cyl(R(.05+i*.09),R(y+.034),-.43,.03,.06,CHIP[i%5],{finish:'satin'}));
 return out;};
/** 카드 테이블 — 곧은 쪽이 딜러(−Z), 둥근 쪽에 다섯 자리 */
const cardTable=()=>{const y=.86,out=[...gameTable([[-1.0,-.42],[1.0,-.42],...arc(0,-.3,1.0,0,180,22)],[[-.42,-.02],[.42,-.02]],y)],card=(x,z,a,m)=>place([flat(0,0,0,.066,.003,.094,'#ffffff'),flat(-.012,.002,-.018,.018,.001,.022,m),flat(.012,.002,.018,.018,.001,.022,m)],x,R(y+.0075),z,a);
 for(const [i,a]of [158,124,90,56,22].entries()){const c=Math.cos(a*PI/180),s=Math.sin(a*PI/180),x=R(c*.72),z=R(-.3+s*.72);out.push(pierced('y',oval(.082,.082,x,z,20),[oval(.072,.072,x,z,20)],.003,'#f4f1e6',{at:R(y+.0055)}));if(i%2===0)out.push(...chips(x,R(y+.005),z,4+i,CHIP[i]),...card(R(c*.5-.035),R(-.3+s*.5),90-a,'#c2352d'),...card(R(c*.5+.04),R(-.3+s*.5+.01),84-a,'#1c1f23'));}
 out.push(...card(-.07,-.16,0,'#c2352d'),...card(.02,-.16,0,'#1c1f23'),box(0,R(y+.02),-.31,.62,.034,.1,'#1c1f23',{finish:'satin'}),...Array.from({length:9},(_,i)=>cyl(R(-.26+i*.065),R(y+.032),-.31,.026,.05,CHIP[i%5],{finish:'satin',rotate:[HALF,0,0]})),box(.62,R(y+.045),-.24,.13,.08,.24,'#1c1f23',{finish:'gloss',cornerRadius:.01}),box(.62,R(y+.05),-.11,.07,.05,.02,'#ffffff'));
 for(const a of [138,90,42]){const x=R(Math.cos(a*PI/180)*1.24),z=R(-.3+Math.sin(a*PI/180)*1.24);out.push(disc(x,.015,z,.2,.03,'silver',{finish:'chrome'}),cyl(x,.36,z,.024,.68,'silver',{finish:'chrome'}),disc(x,.735,z,.19,.09,'#6b2f2c',{finish:'leather',edge:.03}),hoop(x,.3,z,.15,.01,'silver',{finish:'chrome'}));}return out;};
/** 카드 무늬 — 하트 · 스페이드 · 다이아몬드 · 클로버. 앞면이 z */
const suit={heart:(x,y,s,z,m,o={},f=1)=>ext('z',Array.from({length:26},(_,i)=>{const t=i/26*PI*2;return [R(x+16*Math.sin(t)**3/34*s),R(y+f*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2.5)/34*s)];}),.008,m,{at:z,finish:'glow',...o}),
 stem:(x,y,s,z,m)=>ext('z',[[R(x-.045*s),R(y-.02*s)],[R(x+.045*s),R(y-.02*s)],[R(x+.07*s),R(y-.36*s)],[R(x+.17*s),R(y-.48*s)],[R(x-.17*s),R(y-.48*s)],[R(x-.07*s),R(y-.36*s)]],.008,m,{at:z,finish:'glow'}),
 spade:(x,y,s,z,m)=>[suit.heart(x,R(y+.06*s),s*.96,z,m,{},-1),suit.stem(x,y,s,z,m)],club:(x,y,s,z,m)=>[...[[0,.24],[-.22,-.06],[.22,-.06]].map(([a,b],i)=>ext('z',oval(R(.2*s),R(.2*s),R(x+a*s),R(y+b*s),18),.008,m,{at:R(z+i*.0006),finish:'glow'})),suit.stem(x,y,s,R(z+.002),m)],
 diamond:(x,y,s,z,m)=>[ext('z',[[x,R(y+.5*s)],[R(x+.12*s),R(y+.2*s)],[R(x+.34*s),y],[R(x+.12*s),R(y-.2*s)],[x,R(y-.5*s)],[R(x-.12*s),R(y-.2*s)],[R(x-.34*s),y],[R(x-.12*s),R(y+.2*s)]],.008,m,{at:z,finish:'glow'})]};
const suitSign=()=>['spade','heart','club','diamond'].flatMap((k,i)=>{const x=R(-1.05+i*.7),m=i%2?'#f0503f':'#fff3cf';return [cyl(x,.3,.02,.3,.04,'#3a2028',{rotate:[HALF,0,0],finish:'satin'}),ring(x,.3,.042,.3,.012,GOLD,{rotate:[0,0,0],finish:'glow'}),...[suit[k](x,.3,.36,.046,m)].flat()];});
const star=(x,y,r,z,m,o={},k=.45)=>ext('z',Array.from({length:10},(_,i)=>{const a=i/10*PI*2,q=i%2?r*k:r;return [R(x+Math.sin(a)*q),R(y+Math.cos(a)*q)];}),o.t??.01,m,{at:z,finish:'glow',...o,t:undefined});
/** 슬롯머신 세 대 — 돌아가는 그림 세 칸, 빛나는 머리 간판, 붉은 공이 달린 손잡이 */
const slots=()=>[['#e2473c','#ffd76a'],['#7a4fc4','#7fe0e6'],['#e39a2c','#ff7a66']].flatMap(([m,n],i)=>{const x=R(-.68+i*.68),D='#22252d',sym=[(a,b)=>[...[[-.022,-.014],[.022,-.02]].map(([p,q])=>ball(R(a+p),R(b+q),.142,.021,.021,.008,'#d9352c',{finish:'gloss',segments:[8,6]})),tube([[a-.02,b,.143],[a+.01,R(b+.036),.143],[a+.022,b,.143]],.004,'#4f8a42',{radial:4,bend:.01})],(a,b)=>[star(a,b,.042,.142,'#f0b23a',{t:.006})],(a,b)=>[suit.diamond(a,b,.085,.142,'#3f8fd0')[0]]];
 return place([box(x,.44,-.05,.6,.76,.48,D,{finish:'satin',cornerRadius:.02}),plate(x,.44,.193,.48,.5,.006,m,{finish:'glow'}),star(x,.44,.17,.198,n,{t:.004}),ext('x',[[-.29,.82],[-.29,1.66],[.1,1.66],[.13,1.04],[.12,.82]],.6,D,{at:x,finish:'satin',bevel:.012}),ext('x',[[.05,.8],[.31,.78],[.32,.85],[.1,.98]],.6,D,{at:x,finish:'satin',bevel:.008}),
  ...[-.2,-.1,0].map((d,k)=>box(R(x+d),.915,.232,.075,.02,.05,cycle(['#fbf3dc',n,m],k),{finish:'glow',rotate:[.52,0,0]})),box(R(x+.17),.915,.232,.12,.024,.07,'#e2473c',{finish:'glow',rotate:[.52,0,0]}),
  plate(x,1.34,.128,.54,.44,.012,m,{finish:'glow'}),plate(x,1.34,.135,.49,.38,.006,'#15181d'),...[-1,0,1].flatMap(c=>[plate(R(x+c*.158),1.34,.139,.146,.35,.003,'#fdf8ea',{finish:'satin'}),...[-1,0,1].flatMap(r=>sym[((c+r+i+4)%3)](R(x+c*.158),R(1.34+r*.112)))]),plate(x,1.34,.146,.49,.006,.002,'#e2473c',{finish:'glow'}),
  ext('z',[...arc(x,1.62,.27,0,180,14).map(([a,b])=>[a,R(1.62+(b-1.62)*.8)]),[R(x-.27),1.6],[R(x+.27),1.6]],.12,m,{at:.02,finish:'glow',bevel:.01}),star(x,1.735,.09,.086,n,{t:.012}),tube(arc(x,1.62,.285,4,176,12).map(([a,b])=>[a,R(1.62+(b-1.62)*.8),.085]),.014,n,{finish:'glow',radial:6}),
  cyl(R(x+.315),1.12,.0,.03,.03,'silver',{rotate:[0,0,HALF],finish:'chrome'}),tube([[R(x+.325),1.12,0],[R(x+.325),1.42,.04]],.011,'silver',{finish:'chrome'}),ball(R(x+.325),1.45,.043,.036,.036,.036,'#d9352c',{finish:'gloss'})],0,-.06);});
/** 금빛 마름모 무늬의 붉은 깔개 */
const casinoRug=()=>{const W=3.7,D=2.7,out=[flat(0,.003,0,W,.006,D,GOLD,{finish:'rug'}),flat(0,.0035,0,W-.1,.0065,D-.1,'#7f2f35',{finish:'rug'}),pierced('y',rect(0,0,W-.34,D-.34),[rect(0,0,W-.4,D-.4)],.0072,GOLD,{at:.0038,finish:'rug'})],dia=(x,z,s,m,y)=>ext('y',[[x,R(z-s)],[R(x+s*.62),z],[x,R(z+s)],[R(x-s*.62),z]],.0074,m,{at:y,finish:'rug'});for(let c=0;c<5;c++)for(let r=0;r<3;r++)out.push(dia(R(-1.36+c*.68),R(-.8+r*.8),.27,'#9a4442',.0039),dia(R(-1.36+c*.68),R(-.8+r*.8),.1,GOLD,.0042));return out;};

// ── 호텔 현관 ──
const BRONZE='#7a5b3a';
/** 호텔 앞벽 한 쪽 — 불 켠 로비가 비치는 창(window) 또는 화면을 다는 돌벽 */
const porchSide=window=>{const W=1.94,out=[plate(0,2.88,.12,W,.1,.24,'#c3b498',{finish:'stone'}),plate(0,.07,.19,W,.14,.03,'#a8977b',{finish:'stone'})];
 if(!window)return [...out,plate(0,1.42,.09,W,2.84,.18,'#d8cbb4',{finish:'stone'}),...[-.84,.84].map(x=>plate(x,1.45,.182,.05,2.4,.006,GOLD,{finish:'steel'}))];
 return [...out,pierced('z',rect(0,1.42,W,2.84),[rect(0,1.3,1.5,2.0)],.18,'#d8cbb4',{at:.09,finish:'stone'}),plate(0,1.3,.02,1.56,2.06,.02,'#ffe0a8',{finish:'glow'}),plate(0,.44,.032,1.5,.3,.004,'#d9b27c',{finish:'glow'}),plate(.25,.72,.036,.74,.5,.006,'#8f6440',{finish:'glow'}),plate(.25,.98,.038,.82,.05,.006,'#fbf0da',{finish:'glow'}),oval1(.27,1.12,.12,.15,.04,'#344c6d'),oval1(.27,1.34,.075,.085,.042,'#c98f6b'),oval1(.27,1.385,.08,.06,.044,'#3a302b'),plate(-.42,.55,.036,.42,.2,.006,'#5f7f74',{finish:'glow'}),plate(-.55,.72,.037,.12,.2,.006,'#5f7f74',{finish:'glow'}),
  ...[-.36,0,.36].flatMap(d=>[plate(d,2.05,.034,.008,.42,.002,'#8f6440'),oval1(d,1.82,.075,.075,.036,'#fffbe6')]),pierced('z',rect(0,1.3,1.56,2.06),[rect(-.375,1.3,.69,1.92),rect(.375,1.3,.69,1.92)],.05,BRONZE,{at:.18,finish:'steel'}),plate(0,1.3,.17,1.46,1.96,.008,'window')];};
/** 회전문 채 — 돌기둥 사이의 유리 원통과 날개 넷, 위에는 별 다섯을 세운 지붕 */
const porchGate=()=>[...[-1,1].map(s=>box(s*1.2,1.44,.24,.46,2.88,.48,'#cfc0a6',{finish:'stone',cornerRadius:.01})),...[-1,1].flatMap(s=>[box(s*1.17,1.62,.53,.13,.42,.1,'#fff3cf',{finish:'glow',cornerRadius:.03}),...[1.4,1.84].map(y=>box(s*1.17,y,.535,.16,.035,.13,BRONZE,{finish:'steel',cornerRadius:.01}))]),plate(0,1.2,.03,1.94,2.4,.03,'#ffe0a8',{finish:'glow'}),plate(0,2.66,.24,1.94,.44,.46,'#cfc0a6',{finish:'stone'}),...place(revolving(.78),0,0,.68),...place(porchRoof(),0,2.46,.3)];
const revolving=(r=.92)=>{const H=2.2,out=[disc(0,.012,0,R(r+.05),.024,BRONZE,{finish:'steel',edge:.004}),lathe(0,.03,0,[[r,0],[r,H-.05]],'#cfe3e6',{finish:'glass'}),lathe(0,R(H-.02),0,[[0,0],[R(r+.05),0],[R(r+.07),.03],[R(r+.07),.2],[R(r+.02),.24],[0,.25]],BRONZE,{finish:'steel'}),cyl(0,H/2,0,.035,H,BRONZE,{finish:'steel'})];
 for(const a of [22,112,202,292])out.push(...place([plate(R(r*.52),1.1,0,R(r*.86),2.02,.012,'window'),pierced('z',rect(R(r*.52),1.1,R(r*.94),2.12),[rect(R(r*.52),1.16,R(r*.82),1.84)],.035,BRONZE,{at:0,finish:'steel'}),tube([[R(r*.8),.95,.05],[R(r*.8),1.35,.05]],.013,GOLD,{finish:'steel'})],0,.02,0,a));
 out.push(...[45,135,225,315].map(d=>{const a=d*PI/180;return cyl(R(Math.sin(a)*r),H/2,R(Math.cos(a)*r),.026,H,BRONZE,{finish:'steel'});}));return out;};
/** 현관 지붕 — 앞턱에 금빛 별 다섯 */
const porchRoof=()=>[slab(0,.12,.6,2.84,.24,1.2,'#5b4a3e',{r:.03,finish:'satin'}),pierced('y',rect(0,.6,2.86,1.22),[rect(0,.58,2.74,1.12)],.03,GOLD,{at:.24,finish:'steel'}),plate(0,.05,1.206,2.76,.03,.012,'#fff3cf',{finish:'glow'}),...[-.84,-.42,0,.42,.84].map(x=>star(x,.41,.17,1.14,'#ffd76a',{t:.05})),box(0,.255,1.14,2.1,.03,.07,GOLD,{finish:'steel'})];
/** 레드 카펫과 양옆 벨벳 줄 기둥은 따로 — 깔개만 */
const redCarpet=(w,d)=>[flat(0,.004,0,w,.008,d,GOLD,{finish:'rug'}),flat(0,.0045,0,R(w-.1),.009,R(d-.004),'#a8322f',{finish:'rug'})];
/** 차를 대는 길 — 어두운 포장, 승하차 자리의 노란 테와 화살표 */
const porchLane=()=>{const W=6.7,D=3.14,arrow=(x,z)=>ext('y',[[x+.62,z],[x+.2,z-.26],[x+.2,z-.09],[x-.5,z-.09],[x-.5,z+.09],[x+.2,z+.09],[x+.2,z+.26]],.0085,'#f4f1e6',{at:.0045});
 return [flat(0,.003,0,W,.006,D,'#8b9093',{finish:'matte'}),flat(0,.0035,R(-D/2+.05),W,.0068,.1,'#efe9da',{finish:'stone'}),pierced('y',rect(0,-.32,5.1,2.24),[rect(0,-.32,4.98,2.12)],.0078,'#f0c04a',{at:.0042}),arrow(2.35,1.22),arrow(-.4,1.22)];};
const planterBall=()=>[lathe(0,0,0,[[0,0],[.17,0],[.24,.42],[.27,.44],[.27,.5],[.22,.5],[.2,.44],[0,.42]],'#4a4640',{finish:'satin'}),cyl(0,.6,0,.03,.34,'#7a5a3a',{finish:'wood'}),ball(0,.98,0,.32,.32,.32,'#4f8248',{finish:'leaf'}),...Array.from({length:11},(_,i)=>{const a=i*2.4,b=.35+(i%4)*.28;return ball(R(Math.sin(a)*Math.cos(b)*.24),R(.98+Math.sin(b)*.24),R(Math.cos(a)*Math.cos(b)*.24),.12,.12,.12,i%2?'#5b9152':'#467a41',{finish:'leaf',segments:[8,6]});})];

// ── 스파 ──
const candle=(x,y,z,h,r=.032,m='#fbf3e0')=>[cyl(x,R(y+h/2),z,r,h,m,{finish:'satin'}),{shape:'sphere',position:[x,R(y+h+.028),z],size:[.011,.028,.011],material:'#ffb648',finish:'glow',segments:[8,6]}];
const PETAL=['#e2566a','#f3a3b0','#fbf3ee','#d9435a','#f7c1c9'];
/** 꽃잎을 띄운 욕조 — 긴 쪽이 z. 발치(−Z)에 바닥에서 올라온 수전, 가운데에 초와 찻잔을 올린 나무 받침 */
const spaBath=()=>{const o={size:[.6,1,1]},out=[lathe(0,0,0,[[0,0],[.56,0],[.62,.03],[.72,.25],[.8,.5],[.86,.585],[.87,.6],[.85,.612],[.82,.6],[.74,.5],[.62,.2],[0,.12]],'#fbfaf6',{...o,finish:'gloss'}),ext('y',oval(.435,.73,0,0,32),.012,'#a7dcd6',{at:.48,finish:'gloss'})];
 for(let i=0;i<22;i++){const a=i*2.4,q=Math.sqrt((i+.5)/22);out.push({shape:'sphere',position:[R(Math.sin(a)*q*.37),.492,R(Math.cos(a)*q*.66)],size:[.038,.007,.03],material:cycle(PETAL,i),finish:'satin',rotate:[0,R(a),0],segments:[8,5]});}
 out.push(box(0,.63,.3,1.12,.022,.2,'#a57a4c',{finish:'wood',cornerRadius:.006}),...candle(-.2,.641,.3,.07),...candle(-.1,.641,.26,.045,.026,'#e9c7a0'),cyl(.16,.665,.3,.036,.046,'#dfe9e4',{finish:'ceramic'}),cyl(.16,.682,.3,.03,.014,'#b9843f'),...Array.from({length:5},(_,i)=>{const a=i/5*PI*2;return ball(R(.31+Math.sin(a)*.026),.652,R(.3+Math.cos(a)*.026),.022,.008,.022,'#ffffff');}),ball(.31,.66,.3,.012,.008,.012,'#f2c23e'));
 out.push(tube([[.0,0,-1.02],[.0,.92,-1.02],[.0,1.02,-.94],[.0,.94,-.78]],.018,GOLD,{finish:'chrome',bend:.12}),cyl(0,.012,-1.02,.06,.024,GOLD,{finish:'steel'}),...[-1,1].map(s=>cyl(R(s*.07),.84,-1.02,.02,.05,GOLD,{finish:'steel',rotate:[0,0,HALF]})),soft(-.44,.6,-.35,.16,.05,.42,'#fbfaf6',{radius:.02,finish:'fabric'}),soft(-.515,.43,-.35,.035,.34,.42,'#fbfaf6',{radius:.015,finish:'fabric'}));return out;};
/** 관리 침대 — 머리가 −Z, 얼굴 받침 고리와 발치 선반의 말아 둔 수건 */
const spaBed=()=>{const W='#7d5b40',out=[box(0,.31,.12,.72,.52,1.62,W,{finish:'wood',cornerRadius:.01}),plate(0,.33,.934,.62,.4,.006,'#3f2d22'),flat(0,.33,.86,.62,.02,.14,W,{finish:'wood'}),flat(0,.03,.12,.64,.06,1.54,'#3f2d22'),...[.21,.41].flatMap((y,r)=>[-.22,-.07,.08,.23].map((x,i)=>cyl(x,R(y+.055),.86,.062,.2,(i+r)%2?'#fbf8ef':'#cfe0d6',{finish:'fabric',rotate:[HALF,0,0]}))),
 flat(0,.595,.1,.8,.05,1.9,W,{finish:'wood'}),surface(soft(0,.69,.12,.8,.14,1.88,'#fbf6ea',{radius:.05,crown:.01,finish:'fabric'})),soft(0,.768,.72,.812,.02,.52,'#a9c6b8',{radius:.008,finish:'fabric'}),ring(0,.735,-.99,.165,.085,'#fbf6ea',{finish:'fabric'}),tube([[-.1,.62,-.82],[-.1,.66,-.98]],.014,'silver'),tube([[.1,.62,-.82],[.1,.66,-.98]],.014,'silver')];return out;};
/** 누운 사람 위에 덮은 큰 수건 — 침대 위에 올린다. 머리 쪽이 −Z */
const spaCover=()=>place([ext('x',[[-.56,.01],[-.56,.26],[-.42,.31],[-.2,.32],[.0,.37],[.2,.35],[.36,.36],[.44,.41],[.53,.39],[.57,.22],[.58,.01]],.64,'#fbf8ef',{finish:'fabric',bevel:.05}),ext('x',[[-.6,.012],[-.6,.26],[-.52,.318],[-.42,.325],[-.42,.012]],.66,'#a9c6b8',{finish:'fabric',bevel:.05})],0,-.01);
/** 돌 접시 위의 초와 조약돌 */
const spaCandles=()=>[slab(0,.012,0,.62,.024,.34,'#5b5f5c',{r:.05,finish:'stone'}),...candle(-.2,.024,0,.22,.045),...candle(-.07,.024,-.06,.14,.045,'#f0dcc0'),...candle(-.06,.024,.08,.08,.038),...candle(.24,.024,.05,.1,.036,'#f0dcc0'),...[[.1,.045,.0,.07,.03,.05],[.1,.085,.0,.052,.022,.038],[.1,.117,.0,.036,.016,.027]].map(([x,y,z,a,b,c],i)=>ball(x,y,z,a,b,c,i%2?'#8d918c':'#6d726f',{finish:'satin'}))];
/** 대나무 화단 — 마디진 줄기 아홉 */
const bamboo=()=>{const out=[box(0,.16,0,1.7,.32,.32,'#4e4a44',{finish:'satin',cornerRadius:.015}),flat(0,.322,0,1.6,.01,.24,'#e9e4d6',{finish:'stone'})];for(let i=0;i<9;i++){const x=R(-.72+i*.18),z=R(((i*5)%3-1)*.06),h=1.35+((i*7)%4)*.14,m=i%2?'#7fa557':'#8fb263',lean=((i*3)%5-2)*.012;out.push(cyl(x,R(.32+h/2),z,.021,h,m,{finish:'satin',rotate:[0,0,lean]}));for(let k=1;k<5;k++)out.push(cyl(R(x-lean*(k*h/5-h/2)),R(.32+k*h/5),z,.025,.012,'#dcdfa8',{finish:'satin'}));for(let k=0;k<4;k++)out.push(leaf(R(x-lean*h/4),R(.32+h*(.6+k*.12)),z,.27,.05,k*95+i*40,k*14-6,k%2?'#6f9a4c':'#5b8a45'));}return out;};
/** 벽 고리에 건 목욕 가운 두 벌과 슬리퍼 */
const robes=()=>[plate(0,1.5,.012,1.0,.09,.022,'#a57a4c',{finish:'wood'}),...[-.27,.27].flatMap((x,i)=>{const m=i?'#e9dcc6':'#fbf8ef',n=i?'#d8c6a8':'#e6e2d6';return [tube([[x,1.5,.02],[x,1.5,.07],[x,1.53,.075]],.008,GOLD,{finish:'steel'}),ext('z',[[R(x-.07),1.47],[R(x+.07),1.47],[R(x+.19),1.36],[R(x+.27),.78],[R(x+.19),.76],[R(x+.17),.98],[R(x+.19),.36],[R(x-.19),.36],[R(x-.17),.98],[R(x-.19),.76],[R(x-.27),.78],[R(x-.19),1.36]],.1,m,{at:.085,finish:'fabric',bevel:.025}),plate(x,.98,.14,.36,.055,.012,n,{finish:'fabric'}),tube([[R(x-.06),1.45,.135],[x,1.12,.146],[R(x+.06),1.45,.135]],.016,n,{finish:'fabric'}),...[-1,1].map(s=>soft(R(x+s*.055),.045,.16,.085,.09,.24,m,{radius:.03,crown:.01,finish:'fabric'}))];})];
/** 흰 자갈길과 디딤돌 */
const pebbles=(w,d)=>[ext('y',roundRect(w,d,.12),.006,'#ece8dc',{at:.003,finish:'stone'}),...Array.from({length:Math.round(d/.55)},(_,i)=>ext('y',smooth(oval(.24,.19,(i%2?.07:-.07),-d/2+.34+i*.55,7),3),.014,'#8f938d',{at:.007,finish:'stone'}))];
/** 다과대 — 물과 차를 올리는 낮은 장 */
const teaBar=()=>[box(0,.06,-.02,1.14,.12,.46,'#2f2a26'),box(0,.47,0,1.2,.7,.54,'#8a6548',{finish:'wood',cornerRadius:.008}),...fronts(0,.47,.272,1.16,.66,{cols:3,rows:1,material:'#94704f',finish:'wood',handles:'none'}),surface(slab(0,.84,0,1.26,.04,.58,'#e6e1d6',{r:.015,finish:'stone'}))];

// ── 비즈니스 센터 ──
/** 세계 시각 — 도시마다 다른 시각을 가리키는 벽시계 넷 */
const worldClocks=()=>[plate(0,.36,.014,2.9,.72,.028,'#5b4636',{finish:'wood'}),...[[10,10],[2,50],[7,25],[17,40]].flatMap(([h,m],i)=>{const x=R(-1.05+i*.7),y=.42,hand=(deg,l,t,z)=>{const a=deg*PI/180;return {...plate(0,0,z,t,l,.006,'#23282c'),position:[R(x+Math.sin(a)*l*.42),R(y+Math.cos(a)*l*.42),z],rotate:[0,0,R(-a)]};};
 return [cyl(x,y,.04,.235,.03,GOLD,{rotate:[HALF,0,0],finish:'steel'}),cyl(x,y,.05,.212,.028,'#fdfbf4',{rotate:[HALF,0,0],finish:'satin'}),...Array.from({length:12},(_,k)=>{const a=k*PI/6;return {...plate(0,0,.066,k%3?.008:.016,k%3?.024:.036,.003,'#3a3f44'),position:[R(x+Math.sin(a)*.18),R(y+Math.cos(a)*.18),.066],rotate:[0,0,R(-a)]};}),hand((h%12+m/60)*30,.12,.02,.07),hand(m*6,.175,.013,.074),cyl(x,y,.078,.014,.01,'#c9473a',{rotate:[HALF,0,0]}),plate(x,.095,.031,.3,.05,.004,'#f6ead2',{finish:'glow'})];})];
/** 칸막이 책상 — 앉는 쪽이 +Z. 따뜻한 갓등 */
const bizDesk=()=>[...[-1,1].map(s=>box(s*.64,.6,0,.035,1.2,.72,'#7d5b40',{finish:'wood',cornerRadius:.012})),plate(0,.72,-.345,1.25,.96,.03,'#7d5b40',{finish:'wood'}),plate(0,.99,-.325,1.2,.36,.012,'#b9a98f',{finish:'fabric'}),surface(slab(0,.745,.0,1.25,.03,.66,'#e9dfcc',{r:.006,finish:'satin'})),box(.4,.63,.08,.4,.18,.46,'#6b4d36',{finish:'wood'}),handle(.4,.63,.315,.12),
 cyl(-.5,.77,-.2,.055,.018,GOLD,{finish:'steel'}),cyl(-.5,.88,-.2,.009,.22,GOLD,{finish:'steel'}),lathe(-.5,.95,-.2,[[.105,0],[.06,.14],[.055,.14]],'#ffe9bd',{finish:'glow'}),lathe(-.5,.95,-.2,[[0,.138],[.06,.14]],'#ffe9bd',{finish:'glow'})];

// ── 캡슐 객실 ──
/** 캡슐 두 칸 × 두 층 — 위층은 지붕을 걷어 안이 보인다. 앞(+Z)이 드나드는 구멍, 머리가 −Z. shade 는 칸마다 내린 발의 길이(0–1) */
const CAP={w:1.06,h:1.03,d:2.1};
const capsules=shade=>{const {w,h,d}=CAP,shell='#f1efe8',inner='#dcc7a4',out=[box(0,.03,0,R(w*2+.02),.06,R(d-.06),'#4a4f52')],W=R(w*2),low=.46;
 for(const x of [-w,0,w])out.push(side(R(x),R(.06+(h+low)/2),0,.045,R(h+low),d,shell,{finish:'satin'}),flat(R(x),R(.06+h+low+.008),-.02,.055,.016,R(d-.06),'#c9a273',{finish:'wood'}));for(const x of [-w,0])out.push(side(R(x+.026),R(.09+h+low/2),0,.006,R(low-.04),R(d-.08),inner,{finish:'wood'}));
 out.push(plate(0,R(.06+h),R(-d/2+.02),W,R(h*2),.03,shell,{finish:'satin'}),plate(0,R(.06+h*1.5),R(-d/2+.04),R(W-.06),R(h-.1),.006,inner,{finish:'wood'}),flat(0,R(.06+h),0,W,.05,d,shell,{finish:'satin'}),flat(0,.075,0,W,.03,d,shell,{finish:'satin'}));
 for(const [i,[c,r]]of [[0,0],[1,0],[0,1],[1,1]].entries()){const x=R((c-.5)*w),y=R(.085+r*(h+.0)),cut=shade[i],cy=R(y+h/2-.02);
  out.push(pierced('z',rect(x,cy,R(w-.012),R(h-.02)),[roundRect(.86,.78,.16,x,R(cy+.02))],.05,shell,{at:R(d/2-.02),finish:'satin'}),ext('z',roundRect(.92,.84,.18,x,R(cy+.02)),.012,'#c9a273',{at:R(d/2+.004),finish:'wood',holes:[roundRect(.86,.78,.16)]}),
   (r?surface:p=>p)(soft(x,R(y+.07),-.02,.94,.12,1.96,'#fbf8ef',{radius:.035,round:2,finish:'fabric'})),soft(x,R(y+.175),-.76,.58,.1,.34,'#ffffff',{radius:.045,round:2,finish:'fabric'}),plate(x,R(y+.72),R(-d/2+.055),.8,.05,.02,'#ffe9bd',{finish:'glow'}),side(R(x+(r?-.485:-.49)),R(y+.32),-.5,.02,.16,.26,'#3a4348',{finish:'satin'}),side(R(x+(r?-.474:-.479)),R(y+.33),-.5,.004,.09,.2,'#8fd0e0',{finish:'glow'}));
  if(cut<1&&!(r&&i===2))out.push(soft(x,R(y+.15),.42,.9,.08,.98,cycle(['#5f8a9d','#8a9a7d','#5f8a9d','#b0785a'],i),{radius:.035,round:2,finish:'fabric'}));
  if(cut>0)out.push(plate(x,R(cy+.02+.39-.39*cut),R(d/2-.05),.88,R(.78*cut),.012,'#cdb58a',{finish:'fabric'}),tube([[R(x-.44),R(cy+.41),R(d/2-.045)],[R(x+.44),R(cy+.41),R(d/2-.045)]],.018,'#a98252',{finish:'wood'}));
  out.push(box(R(x+.485),R(cy-.32),R(d/2+.012),.05,.08,.01,cut===1?'#d9573f':'#5fb37a',{finish:'glow'}));}
 return out;};
/** 위층 캡슐로 오르는 사다리 — 앞이 +Z */
const capsuleLadder=()=>[...[-1,1].map(s=>tube([[s*.2,0,.05],[s*.2,1.62,.0],[s*.2,1.74,-.05]],.018,'#3a4348',{finish:'paint',bend:.05})),...[.26,.54,.82,1.1,1.38].map(y=>box(0,y,R(.05-y*.031),.4,.03,.065,'#c9a273',{finish:'wood',cornerRadius:.008}))];
/** 번호 라커와 신발 칸 */
const capsuleLockers=()=>{const out=[box(0,.93,0,1.5,1.86,.44,'#e6e3da',{finish:'satin'}),box(0,.04,.0,1.44,.08,.4,'#3a4348')];for(let c=0;c<4;c++)for(let r=0;r<3;r++){const x=R(-.555+c*.37),y=R(.86+r*.36);out.push(box(x,y,.225,.35,.34,.018,cycle(['#8fa9b5','#e9e4d6','#c9a273','#e9e4d6','#8fa9b5'],c+r*2),{finish:'satin',cornerRadius:.006}),box(R(x+.12),y,.238,.03,.06,.012,'#3a4348'),box(R(x-.11),R(y+.11),.236,.07,.035,.003,'#fdfbf4',{finish:'glow'}));}
 out.push(plate(0,.4,.224,1.42,.5,.004,'#4a4f52'),flat(0,.4,.12,1.44,.02,.2,'#e6e3da'));for(const [r,y]of [.16,.41].entries())for(let i=0;i<4;i++){const x=R(-.54+i*.36),m=cycle(['#fbf8ef','#5b6f7d','#fbf8ef','#a5604a'],i+r);out.push(...[-1,1].map(s=>ball(R(x+s*.055),R(y+.035),.17,.043,.035,.1,m,{finish:'fabric',segments:[10,7]})));}return out;};

// ── 창밖 · 그림 속 풍경 — 스스로 밝은 얇은 판을 겹친다(z 가 클수록 앞) ──
const paint=(pts,z,m,o={})=>ext('z',pts.map(p=>p.map(R)),.0015,m,{at:R(z-.00075),finish:'glow',...o});
const ridge=(x0,x1,base,top,z,m,n=20)=>paint([[x1,base],[x0,base],...Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return [x,top(x)];})],z,m);
const cloud=(x,y,s,z,m='#fbfdfd')=>[paint(oval(s,s*.28,x,y,16),z,m),paint(oval(s*.45,s*.3,x-s*.3,y+s*.16,14),R(z+.0004),m),paint(oval(s*.52,s*.36,x+s*.22,y+s*.2,14),R(z+.0004),m)];
/** 침엽수 그림자 하나 — (x, y) 밑동 가운데, h 키 */
const fir=(x,y,h,z,m)=>[paint(rect(x,y+h*.06,h*.06,h*.14),z,'#6b4f38'),paint([[x-h*.24,y+h*.1],[x+h*.24,y+h*.1],[x+h*.1,y+h*.4],[x+h*.18,y+h*.4],[x+h*.06,y+h*.68],[x+h*.12,y+h*.68],[x,y+h],[x-h*.12,y+h*.68],[x-h*.06,y+h*.68],[x-h*.18,y+h*.4],[x-h*.1,y+h*.4]],R(z+.0005),m)];
/** 창틀 — 칸을 나눈 테. xs 는 세로 살의 자리 */
const mullions=(w,h,y0,xs,z,m,t=.05,o={})=>pierced('z',rect(0,y0+h/2,w,h),xs.slice(1).map((x,i)=>{const a=xs[i]+t/2,b=x-t/2;return rect((a+b)/2,y0+h/2,b-a,h-t*2);}),.06,m,{at:z,finish:'paint',...o});

// ── 글램핑 ──
const CANVAS='#f1e6cd',ROPE='#a5895f',POLE='#a97f52';
/** 천막 출입구 — 양쪽으로 걷어 묶은 천 사이로 숲과 호수가 보인다 */
const tentDoor=()=>{const W=2.7,H=2.3,out=[plate(0,H/2,.012,W,H,.02,'#bfe0ea',{finish:'glow'}),paint(rect(0,1.75,W-.1,.9),.024,'#d6ecf0'),paint(oval(.2,.2,.62,1.78,20),.0255,'#fdf3cf'),...cloud(-.5,1.86,.24,.026),ridge(-1.3,1.3,.7,x=>1.22+Math.sin(x*2.1+.6)*.24+Math.sin(x*5)*.05,.027,'#9cc0bd'),ridge(-1.3,1.3,.6,x=>1.0+Math.sin(x*3.2+2)*.14,.0285,'#7fae94'),paint(rect(0,.72,W-.1,.34),.03,'#7fc0d3'),paint(rect(.2,.74,.9,.012),.0312,'#dff2f5'),paint(rect(-.35,.66,.5,.012),.0312,'#dff2f5'),ridge(-1.3,1.3,.0,x=>.56+Math.sin(x*2.6)*.04,.032,'#8fb56e'),paint([[-.3,.03],[.42,.03],[.2,.56],[.06,.56]],.0335,'#dcc79c')];
 for(const [x,y,h,m]of [[-.86,.5,1.15,'#4f7f52'],[-.6,.48,.8,'#5d9060'],[.95,.5,1.25,'#47764c'],[.68,.47,.75,'#5d9060'],[-1.08,.4,.95,'#426f47']])out.push(...fir(x,y,h,.035+(1-h)*.002,m));
 for(const s of [-1,1])out.push(ext('z',[[s*1.36,2.3],[s*.12,2.3],[s*.5,1.75],[s*.92,1.12],[s*1.02,.95],[s*1.0,.78],[s*.92,.4],[s*.86,.02],[s*1.36,.02]].map(p=>p.map(R)),.05,CANVAS,{at:.09,finish:'fabric',bevel:.014}),...[.18,.5,.82].map(t=>tube([[R(s*(.42+t*.62)),2.24,.125],[R(s*(.76+t*.4)),1.5,.13],[R(s*(1.0+t*.22)),.98,.13]],.007,'#d9c8a4',{finish:'fabric',radial:5})),tube([[R(s*.88),1.0,.13],[R(s*1.06),.95,.15],[R(s*1.33),.99,.12]],.026,ROPE,{finish:'fabric'}),ball(R(s*1.0),.95,.155,.04,.045,.035,ROPE,{finish:'fabric'}),tube([[R(s*1.0),.93,.155],[R(s*.98),.72,.15]],.011,ROPE,{finish:'fabric'}));
 out.push(cyl(0,2.3,.1,.055,2.74,POLE,{rotate:[0,0,HALF],finish:'wood'}),...[-1.33,1.33].map(x=>cyl(x,1.15,.1,.042,2.3,POLE,{finish:'wood'})),...[-1.1,-.4,.3,1.0].map(x=>cyl(x,2.3,.1,.062,.07,ROPE,{rotate:[0,0,HALF],finish:'fabric'})));return out;};
/** 천막 지붕 자락 — 벽 위에서 안쪽으로 기울어 오르는 천과 서까래, 물결 모양 드림, 알전구 줄. 길이 L */
const tentEave=L=>{const n=Math.round(L/.68),w=L/n,out=[];
 for(let i=0;i<n;i++){const x=R(-L/2+(i+.5)*w),m=i%2?'#d9a47c':CANVAS;out.push(ext('x',[[0,.04],[.01,.02],[.5,.17],[.49,.19]],R(w-.002),m,{at:x,finish:'fabric'}),ext('z',[[R(x-w/2+.004),.06],...arc(x,.06,w/2-.004,180,360,8).map(([a,b])=>[a,R(.06+(b-.06)*.62)]),[R(x+w/2-.004),.06]],.014,m,{at:.03,finish:'fabric'}));}
 out.push(cyl(0,.19,.5,.04,L,POLE,{rotate:[0,0,HALF],finish:'wood'}));for(let i=0;i<=n;i+=2){const x=R(-L/2+i*w+(i?i===n?-.05:0:.05));out.push(tube([[x,.045,.02],[x,.21,.5]],.026,POLE,{finish:'wood'}));}
 const m=Math.round(L/1.35),v=L/m;for(let i=0;i<m;i++){const a=-L/2+i*v,pt=t=>[R(a+t*v),R(-.02-Math.sin(t*PI)*.2),.075];out.push(tube([0,.2,.4,.6,.8,1].map(pt),.005,'#4a4038',{radial:5}),...[.12,.31,.5,.69,.88].map(t=>{const [x,y,z]=pt(t);return ball(x,R(y-.035),z,.026,.034,.026,'#ffe09a',{finish:'glow',segments:[8,6]});}));}
 return place(out,0,.29,0);};
/** 천막 가운데 기둥 — 밧줄 매듭과 걸어 둔 등불 */
const lantern=(x,y,z,k=1,m='#2f3338')=>[cyl(x,R(y+.02*k),z,R(.075*k),R(.04*k),m,{finish:'paint'}),cyl(x,R(y+.12*k),z,R(.056*k),R(.16*k),'#ffd98a',{finish:'glow'}),...[0,1,2,3].map(i=>{const a=i*HALF+PI/4;return cyl(R(x+Math.sin(a)*.066*k),R(y+.12*k),R(z+Math.cos(a)*.066*k),R(.006*k),R(.17*k),m);}),lathe(x,R(y+.2*k),z,[[R(.08*k),0],[R(.076*k),R(.02*k)],[R(.03*k),R(.07*k)],[0,R(.075*k)]],m,{finish:'paint'}),tube([[R(x-.06*k),R(y+.21*k),z],[R(x-.05*k),R(y+.33*k),z],[R(x+.05*k),R(y+.33*k),z],[R(x+.06*k),R(y+.21*k),z]],R(.006*k),m,{bend:.03})];
const tentPole=()=>[cyl(0,.03,0,.13,.06,POLE,{finish:'wood'}),cyl(0,1.5,0,.05,2.95,POLE,{finish:'wood'}),...[.5,2.05,2.1,2.15].map(y=>cyl(0,y,0,.062,.045,ROPE,{finish:'fabric'})),tube([[.04,2.02,0],[.24,2.06,.0],[.24,1.98,0]],.011,'#2f3338'),...lantern(.24,1.64,0,1.0)];
/** 통나무 틀 침대 — 두툼한 담요와 무늬 쿠션. 머리가 −Z */
const glampBed=()=>{const log='#b08a5c',out=[...[-1,1].flatMap(s=>[cyl(s*.92,.5,-1.0,.055,1.0,log,{finish:'wood'}),cyl(s*.92,.3,1.02,.055,.6,log,{finish:'wood'}),box(s*.92,.27,0,.09,.14,1.95,log,{finish:'wood',cornerRadius:.03})]),...[.3,.62,.88].map(y=>cyl(0,y,-1.0,.042,1.84,log,{rotate:[0,0,HALF],finish:'wood'})),cyl(0,.36,1.02,.042,1.84,log,{rotate:[0,0,HALF],finish:'wood'}),
 surface(soft(0,.45,0,1.74,.26,1.96,'#fdfaf2',{radius:.06,round:2,finish:'fabric'})),soft(0,.585,.3,1.8,.07,1.36,'#e9ddc6',{radius:.03,round:2,finish:'fabric'}),soft(0,.625,.62,1.82,.05,.62,'#b5553f',{radius:.02,round:2,finish:'fabric'}),...[-.7,-.42,-.14,.14,.42,.7].map(x=>ext('y',[[x,.42],[x+.1,.62],[x,.82],[x-.1,.62]].map(p=>p.map(R)),.006,'#f2dfb8',{at:.651,finish:'fabric'})),...[.36,.88].map(z=>flat(0,.651,z,1.8,.005,.03,'#f2dfb8',{finish:'fabric'}))];
 out.push(...[-.44,.44].map(x=>soft(x,.66,-.74,.72,.15,.4,'#fdfaf2',{radius:.065,round:2,finish:'fabric'})));return out;};
/** 연통을 세운 장작 난로와 장작 */
const woodStove=()=>[slab(0,.012,0,.95,.024,.62,'#6d726f',{r:.02,finish:'stone'}),...[-1,1].flatMap(s=>[-1,1].map(q=>cyl(R(-.14+s*.2),.12,R(q*.13),.018,.2,'#2f3338'))),box(-.14,.42,0,.54,.42,.4,'#33383c',{finish:'satin',cornerRadius:.03}),flat(-.14,.645,0,.6,.03,.46,'#2a2f33',{finish:'satin'}),box(-.14,.42,.205,.36,.28,.02,'#22262a',{finish:'satin',cornerRadius:.02}),plate(-.14,.42,.218,.29,.21,.004,'#ff9d3f',{finish:'glow'}),...[[-.22,.13,.09],[-.13,.17,.075],[-.05,.11,.07]].map(([x,h,w])=>paint([[x-w/2,.33],[x+w/2,.33],[x+.01,.33+h]],.2215,'#ffe08a')),handle(.07,.42,.215,.1,{vertical:true}),
 cyl(-.14,1.38,-.08,.052,1.44,'#33383c',{finish:'paint'}),cyl(-.14,1.2,-.08,.06,.03,'#4a5055'),tube([[-.14,2.06,-.08],[-.14,2.2,-.08],[-.14,2.26,-.2]],.052,'#33383c',{finish:'paint',bend:.08}),cyl(-.24,.7,.05,.07,.09,'#c9473a',{finish:'gloss'}),...[[.3,.075,0],[.4,.075,0],[.35,.155,0]].map(([x,y,z],i)=>cyl(x,y,z,.048,.38,i%2?'#a97f52':'#8f6a45',{rotate:[HALF,0,0],finish:'wood'})),...[[.3,.075],[.4,.075],[.35,.155]].map(([x,y])=>cyl(x,y,.192,.036,.004,'#e3c79a',{rotate:[HALF,0,0]}))];
/** 무늬 짜 넣은 깔개 */
const kilim=(w,d,a='#c0674a',b='#f2dfb8',c='#3f6f78')=>{const out=[flat(0,.004,0,w,.008,d,b,{finish:'rug'}),flat(0,.0042,0,R(w-.12),.0086,d,a,{finish:'rug'})],bands=[-.38,0,.38];for(const [k,t]of bands.entries()){const x=R(t*w*.72);out.push(flat(x,.0046,0,.34,.0088,R(d-.02),k===1?c:b,{finish:'rug'}));const n=Math.round(d/.36);for(let i=0;i<n;i++){const z=R(-d/2+(i+.5)*d/n);out.push(ext('y',[[x,R(z-.15)],[R(x+.13),z],[x,R(z+.15)],[R(x-.13),z]],.009,k===1?b:a,{at:.005,finish:'rug'}),ext('y',[[x,R(z-.06)],[R(x+.05),z],[x,R(z+.06)],[R(x-.05),z]],.0094,k===1?a:c,{at:.0052,finish:'rug'}));}}
 for(const s of [-1,1])for(let i=0;i<Math.round(d/.12);i++)out.push(flat(R(s*(w/2+.03)),.002,R(-d/2+.06+i*.12),.06,.004,.03,b,{finish:'rug'}));return out;};
/** 바닥에 둔 등불 셋 */
const lanternSet=()=>[...lantern(-.18,0,0,1.35),...lantern(.12,0,.1,.95,'#b08d4a'),...lantern(.16,0,-.18,1.1)];

// ── 오토캠핑장 ──
const TENT=['#e2913e','#f3e3c0'];
/** 거실형 텐트 — 둥근 터널, 앞(+Z)이 열려 침낭과 등불이 보인다 */
const campTent=()=>{const half=1.18,H=1.62,vault=(r,h,n=22)=>arc(0,0,1,0,180,n).map(([a,b])=>[R(a*r),R(Math.pow(b,.82)*h)]),shell=(z,d,m,k=1)=>ext('z',[...vault(half*k,H*k),...vault(half*k-.03,H*k-.03).reverse()],d,m,{at:z,finish:'fabric'}),out=[];
 out.push(shell(-.62,.62,TENT[0]),shell(0,.62,TENT[1]),shell(.62,.62,TENT[0]),ext('z',vault(half-.01,H-.01),.03,'#b8702c',{at:-.92,finish:'fabric'}),flat(0,.006,0,2.3,.012,1.86,'#5b6b62',{finish:'fabric'}));for(const z of [-.93,-.31,.31,.93])out.push(tube(vault(half+.008,H+.008,16).map(([a,b])=>[a,b,z]),.014,'#3a4348',{radial:6}));
 for(const [x,m,n]of [[-.52,'#3f77b5','#9cc3df'],[.18,'#5b8a5a','#c3d9a8']])out.push(soft(x,.09,-.02,.58,.14,1.6,m,{radius:.06,round:2,finish:'fabric'}),soft(x,.165,-.6,.44,.09,.28,'#f6efdf',{radius:.04,round:2,finish:'fabric'}),flat(x,.163,.05,.03,.004,1.2,n));out.push(...lantern(.78,.012,.45,1.1,'#c9473a'));
 for(const s of [-1,1])out.push(ext('z',[[s*1.17,.03],[s*1.12,.62],[s*.94,1.12],[s*.62,1.45],[s*.72,1.1],[s*.94,.62],[s*.9,.03]].map(p=>p.map(R)),.04,TENT[1],{at:.94,finish:'fabric'}),tube([[s*1.1,.75,.93],[R(s*1.36),0,1.2]],.006,'#fbf3dc',{radial:5}),tube([[s*1.1,.75,-.93],[R(s*1.36),0,-1.12]],.006,'#fbf3dc',{radial:5}),cyl(R(s*1.36),.03,1.2,.012,.06,'#c9473a'),cyl(R(s*1.36),.03,-1.12,.012,.06,'#c9473a'));
 out.push(cyl(0,1.56,.97,.05,1.0,TENT[1],{rotate:[0,0,HALF],finish:'fabric'}));return out;};
/** 다리 달린 화로 — 장작과 불꽃 */
const flame=(x,y,z,h,r,m)=>lathe(x,y,z,[[0,0],[r*.8,h*.08],[r,h*.25],[r*.7,h*.55],[r*.28,h*.82],[0,h]].map(p=>p.map(R)),m,{finish:'glow'});
const firePit=()=>[...[0,1,2].map(i=>{const a=i/3*PI*2+.4;return tube([[R(Math.sin(a)*.17),.24,R(Math.cos(a)*.17)],[R(Math.sin(a)*.27),0,R(Math.cos(a)*.27)]],.013,'#3a4045');}),lathe(0,.2,0,[[0,0],[.18,.01],[.31,.12],[.33,.15],[.3,.15],[.17,.05],[0,.04]],'#4a4f54',{finish:'satin'}),disc(0,.29,0,.22,.03,'#d9572f',{finish:'glow'}),...[0,55,118].map((d,i)=>{const a=d*PI/180;return cyl(0,R(.345+i*.035),0,.036,.46,i%2?'#7a5638':'#8f6a45',{finish:'wood',rotate:[HALF,0,0].map((n,k)=>k===2?R(a):n)});}),flame(0,.36,0,.44,.13,'#ff8a2e'),flame(-.07,.36,.06,.3,.085,'#ffb23f'),flame(.08,.36,.03,.33,.08,'#ffc65a'),flame(.01,.37,.05,.26,.06,'#fff0b0')];
/** 접이식 캠핑 의자 */
const campChair=m=>{const F='#3a4348';return place([...[-1,1].flatMap(s=>[tube([[s*.26,.0,.24],[s*.26,.42,-.2]],.013,F),tube([[s*.26,.0,-.24],[s*.26,.42,.22]],.013,F),tube([[s*.26,.4,-.2],[s*.27,.92,-.3]],.013,F),box(s*.28,.6,-.01,.055,.025,.44,'#8a6a45',{finish:'wood',cornerRadius:.01}),tube([[s*.28,.42,.21],[s*.28,.59,.2]],.011,F)]),surface(soft(0,.42,.0,.5,.045,.44,m,{radius:.02,round:2,finish:'fabric'})),soft(0,.68,-.255,.52,.48,.035,m,{radius:.016,round:2,finish:'fabric',rotate:[-.18,0,0]}),flat(0,.445,.12,.46,.004,.03,'#fbf3dc',{finish:'fabric'})],0,.01);};
/** 버너와 냄비, 컵을 올린 접이식 탁자와 아래의 아이스박스 */
const campKitchen=()=>place([...Array.from({length:7},(_,i)=>flat(0,.69,R(-.27+i*.09),1.3,.022,.082,'#c9a273',{finish:'wood'})),...[-1,1].flatMap(s=>[tube([[s*.55,.68,-.26],[s*.48,0,.26]],.013,'#3a4348'),tube([[s*.55,.68,.26],[s*.48,0,-.26]],.013,'#3a4348')]),box(-.34,.745,0,.42,.08,.3,'#4a5358',{finish:'satin',cornerRadius:.012}),...[-.44,-.24].map(x=>cyl(x,.79,0,.06,.012,'#2a2f33')),lathe(-.24,.797,0,[[0,0],[.105,0],[.115,.02],[.115,.11],[.122,.115]],'silver',{finish:'chrome'}),cyl(-.24,.9,0,.108,.008,'#d9572f',{finish:'satin'}),...[[-.27,.02],[-.2,-.03],[-.23,.05]].map(([x,z])=>ball(x,.906,z,.026,.012,.02,'#f6e3b4')),lathe(-.44,.797,0,[[0,0],[.07,0],[.078,.04],[.06,.11],[.03,.13],[0,.135]],'#3f77b5',{finish:'gloss'}),tube([[-.5,.9,0],[-.44,1.0,0],[-.38,.9,0]],.008,'#2a2f33',{bend:.05}),
 ...[[.02,.1,'#c9473a'],[.14,-.06,'#fbf8ef'],[.3,.14,'#3f77b5']].map(([x,z,m])=>cyl(x,.745,z,.038,.085,m,{finish:'gloss'})),cyl(.42,.705,-.02,.13,.012,'#fbf8ef',{finish:'ceramic'}),...[[.38,-.05,'#d9473a'],[.45,-.01,'#7fb069'],[.41,.04,'#e8a950']].map(([x,z,m])=>ball(x,.73,z,.032,.026,.032,m,{segments:[8,6]})),
 box(-.05,.17,.0,.56,.3,.34,'#d9573f',{finish:'satin',cornerRadius:.025}),box(-.05,.345,.0,.58,.05,.36,'#fbf8ef',{finish:'satin',cornerRadius:.015}),tube([[-.27,.36,.0],[-.27,.42,.0],[.17,.42,.0],[.17,.36,.0]],.012,'#fbf8ef',{bend:.03})],0,.008);
/** 전나무 — 바닥 높이로 심은 */
const pine=(h=2.9,m=['#3f6b45','#4a7a4d','#558657','#5f9160'])=>[disc(0,.005,0,.42,.01,'#a08a63',{finish:'matte',edge:.003}),cyl(0,.3,0,.075,.6,'#7a5a3a',{finish:'wood',top:.8}),...[[.4,.85,.6],[.95,.8,.5],[1.45,.75,.38],[1.95,.95,.26]].map(([y,t,r],i)=>({shape:'cylinder',position:[0,R((y+t/2)*h/2.9),0],size:[r,R(t*h/2.9),r],material:m[i],finish:'leaf',top:.04,sides:9}))];

// ── 스키 대여소 ──
const SKI=['#d9473a','#3f77b5','#f0b23a','#4f9a7a','#8e5fc4','#22272d','#ef7f3c','#5fb3cf'];
/** 세워 건 스키 한 짝 — (x, z) 아래, h 길이. 앞코가 위에서 앞으로 휜다 */
const skiPair=(x,z,h,m,n)=>[-.045,.045].flatMap(d=>[ext('x',[[0,0],[.012,0],[.012,h*.9],[.03,h*.96],[.06,h],[.052,h],[.018,h*.965],[0,h*.9]].map(([a,b])=>[R(z+a),R(.12+b)]),.075,m,{at:R(x+d),finish:'gloss'}),plate(R(x+d),R(.12+h*.74),R(z+.0135),.076,R(h*.12),.003,n,{finish:'gloss'}),plate(R(x+d),R(.12+h*.42),R(z+.035),.06,.13,.045,'#2b3036',{finish:'satin'}),plate(R(x+d),R(.12+h*.27),R(z+.03),.055,.08,.036,n,{finish:'satin'})]);
const skiRack=()=>{const out=[plate(0,1.05,.015,2.5,2.1,.03,'#c9a679',{finish:'wood'}),...[1.32,.72].map(y=>box(0,y,.07,2.44,.09,.08,'#8a6442',{finish:'wood'})),box(0,.06,.16,2.5,.12,.32,'#8a6442',{finish:'wood'})];for(let i=0;i<8;i++)out.push(...skiPair(R(-1.05+i*.3),.12,1.5+(i%3)*.13,SKI[i],SKI[(i+3)%8]));return out;};
/** 스노보드 거치대 */
const boardRack=()=>{const out=[box(0,.07,0,1.9,.14,.5,'#8a6442',{finish:'wood'}),box(0,.9,-.18,1.9,.09,.07,'#8a6442',{finish:'wood'}),...[-.9,.9].map(x=>box(x,.5,-.18,.07,.9,.07,'#8a6442',{finish:'wood'}))];for(let i=0;i<5;i++){const x=R(-.7+i*.35),h=1.5+(i%2)*.08,m=['#e2573f','#2f6f9f','#f2c23e','#2b2f36','#7fc3b0'][i],n=['#fbf3dc','#f2c23e','#2f6f9f','#ef7f3c','#fbf8ef'][i],body=roundRect(.27,h,.13,0,0,6);out.push(...place([ext('z',body,.022,m,{finish:'gloss'}),ext('z',roundRect(.2,R(h*.4),.08,0,0,4),.004,n,{at:.0125,finish:'gloss'}),...[-.26,.26].flatMap(y=>[box(0,y,.03,.2,.1,.03,'#2b3036',{finish:'satin',cornerRadius:.012}),tube([[-.09,y,.04],[-.07,y+.02,.12],[.07,y+.02,.12],[.09,y,.04]],.014,'#3a4348',{bend:.04})]),star(0,R(h*.33),.07,.0145,n,{t:.004,finish:'gloss'})].map(p=>p),x,R(.14+h/2),-.02).map(p=>p));}return out;};
/** 스키 부츠 한 켤레 */
const skiBoot=(x,y,z,m,n)=>[...[-.062,.062].map(d=>ext('x',[[-.11,0],[.15,0],[.165,.04],[.14,.085],[.045,.115],[.02,.285],[-.09,.3],[-.115,.12]].map(([a,b])=>[R(z+a),R(y+b)]),.098,m,{at:R(x+d),finish:'gloss'})),ext('x',[[.085,.09],[.05,.12],[.034,.215],[.045,.22],[.062,.125],[.095,.1]].map(([a,b])=>[R(z+a),R(y+b)]),.225,n,{at:x}),flat(x,R(y+.296),R(z-.035),.2,.014,.09,'#2b3036')];
const bootShelf=()=>{const out=[...[-1,1].map(s=>side(s*.98,.92,.19,.035,1.84,.38,'#8a6442',{finish:'wood'})),plate(0,.92,.01,1.96,1.84,.02,'#d9bd92',{finish:'wood'}),...[.06,.52,.98,1.44].map(y=>flat(0,y,.19,1.94,.03,.36,'#8a6442',{finish:'wood'})),box(0,1.83,.19,2.0,.035,.4,'#8a6442',{finish:'wood'})];for(let r=0;r<4;r++)for(let i=0;i<5;i++)out.push(...skiBoot(R(-.76+i*.38),R(.075+r*.46),.19,['#e9ecee','#2b3036','#d9473a','#3f77b5','#e9ecee'][(i+r)%5],['#d9473a','#f0b23a','#fbf8ef','#fbf8ef','#3f77b5'][(i+r)%5]));return out;};
/** 헬멧과 고글을 건 벽 선반 */
const helmetWall=()=>{const out=[plate(0,.42,.012,1.6,.84,.024,'#d9bd92',{finish:'wood'}),...[.05,.47].map(y=>flat(0,y,.13,1.6,.028,.26,'#8a6442',{finish:'wood'}))];for(let r=0;r<2;r++)for(let i=0;i<4;i++){const x=R(-.58+i*.386),y=R(.065+r*.42),m=SKI[(i*3+r*2)%8];out.push({shape:'sphere',position:[x,R(y+.1),.13],size:[.115,.125,.13],material:m,finish:'gloss',segments:[14,9]},box(x,R(y+.085),.245,.17,.07,.03,'#2b3036',{finish:'gloss',cornerRadius:.02}),box(x,R(y+.087),.262,.145,.045,.004,cycle(['#ffb648','#7fd0e6','#f28fa6'],i+r),{finish:'glow'}));}return out;};
/** 눈 덮인 슬로프가 보이는 창 — 리프트와 스키어 */
const slopeWindow=()=>{const W=3.4,H=1.6,out=[plate(0,H/2,.012,W,H,.02,'#a9d3ea',{finish:'glow'}),paint(rect(0,1.3,W-.1,.5),.024,'#c9e4f1'),...cloud(-.9,1.32,.24,.026),...cloud(1.1,1.4,.18,.026),ridge(-1.65,1.65,.4,x=>.98+Math.sin(x*2.2+1)*.2+Math.sin(x*5.3)*.06,.027,'#dfeaf2'),ridge(-1.65,1.65,.4,x=>.86+Math.sin(x*2.2+1.35)*.17,.0285,'#b7cedd'),ext('z',[[-1.65,.04],[1.65,.04],[1.65,1.12],[1.1,.98],[.2,.62],[-.8,.42],[-1.65,.34]],.0015,'#fbfdfe',{at:.0305,finish:'glow'}),ext('z',[[-1.65,.04],[.7,.04],[-.2,.3],[-1.0,.34],[-1.65,.26]],.0015,'#e6eff5',{at:.032,finish:'glow'})];
 for(const [x,y,h]of [[-1.42,.32,.5],[-1.15,.3,.36],[1.42,.98,.42],[1.2,.9,.3],[-.35,.46,.3],[.62,.72,.28]])out.push(...fir(x,y,h,.034,'#4f7f6a'),paint([[x-h*.1,y+h*.72],[x+h*.1,y+h*.72],[x,y+h]],.0356,'#fbfdfe'));
 out.push(paint([[-1.65,.98],[-1.65,1.0],[1.65,1.46],[1.65,1.44]],.036,'#4a5a66'));for(const x of [-1.2,-.35,.5,1.32]){const y=1.23+x*.14;out.push(paint(rect(x,y-.09,.012,.18),.037,'#4a5a66'),paint(rect(x,y-.2,.16,.05),.0375,'#d9473a'),paint(oval(.024,.028,x-.035,y-.13,10),.038,'#2b3036'),paint(rect(x-.035,y-.165,.045,.05),.0378,'#f0b23a'));}
 for(const [x,y,s,m]of [[.15,.36,1,'#d9473a'],[-.7,.2,1.25,'#3f77b5'],[.95,.55,.8,'#f0b23a']])out.push(paint([[x-.14*s,y-.02*s],[x+.16*s,y-.1*s],[x+.17*s,y-.075*s],[x-.13*s,y+.005*s]],.0395,'#2b3036'),paint([[x-.03*s,y],[x+.05*s,y-.02*s],[x+.07*s,y+.13*s],[x-.02*s,y+.15*s]],.04,m),paint(oval(.032*s,.036*s,x+.04*s,y+.18*s,12),.0405,'#e2bea3'),paint([[x-.1*s,y+.16*s],[x-.085*s,y+.165*s],[x-.18*s,y-.0*s],[x-.195*s,y-.005*s]],.0408,'#5b6670'));
 out.push(mullions(W,H,0,[-W/2+.03,-.57,.57,W/2-.03],.045,'#8a6442',.07,{finish:'wood'}),box(0,-.0,.09,W+.1,.05,.18,'#8a6442',{finish:'wood'}));return place(out,0,.025,0);};
/** 대여 접수대 — 상판의 바이스에 물린 스키와 정비 공구 */
const skiCounter=()=>[box(0,.46,0,2.3,.92,.66,'#a97f52',{finish:'wood',cornerRadius:.01}),...Array.from({length:9},(_,i)=>plate(R(-1.0+i*.25),.47,.335,.225,.82,.012,i%2?'#b98f60':'#c39a6a',{finish:'wood'})),surface(slab(0,.94,0,2.4,.045,.76,'#7a5638',{r:.015,finish:'wood'})),...[-.55,.05].flatMap(x=>[box(x,1.02,-.12,.1,.12,.14,'#4a5358',{finish:'satin',cornerRadius:.01}),box(x,1.1,-.12,.05,.05,.17,'#c9473a')]),
 ext('z',[[-1.02,1.13],[.44,1.13],[.52,1.15],[.6,1.2],[.61,1.19],[.53,1.125],[.44,1.108],[-1.02,1.108]],.085,'#3f77b5',{at:-.12,finish:'gloss'}),box(-.34,1.165,-.12,.17,.07,.07,'#2b3036',{cornerRadius:.012}),box(-.12,1.155,-.12,.09,.05,.066,'#f0b23a',{cornerRadius:.01}),cyl(-.86,1.0,.16,.03,.08,'#d9473a',{finish:'gloss'}),box(.3,.975,.14,.24,.03,.05,'#c9473a',{cornerRadius:.01}),cyl(.14,.978,.14,.012,.14,'silver',{rotate:[0,0,HALF]})];

// ── 퍼레이드 ──
/** 퍼레이드 차의 바닥 — 물결 치마와 알전구를 두른 납작한 차. 연기자는 이 위에 선다 */
const floatBase=()=>{const W=4.0,D=1.7,H=.74,P='#e88aa8',Q='#fbf3e0',out=[ext('y',roundRect(W-.24,D-.24,.28),.14,'#3a3044',{at:.07,finish:'satin'}),ext('y',roundRect(W-.1,D-.1,.3),.5,'#7f6bc4',{at:.39,finish:'satin'}),slab(0,H-.05,0,W,.1,D,Q,{r:.34,finish:'satin',bevel:.02}),ext('y',roundRect(W-.24,D-.24,.26),.006,'#f3c0cf',{at:H+.001,finish:'satin'})];
 const swag=(u,i)=>[[-.2,.64],[.2,.64],...arc(0,.64,.2,0,-180,8).map(([a,b])=>[a,R(.64+(b-.64)*1.15)])].map(([a,b])=>[R(u+a),b]),n=8;for(let i=0;i<n;i++){const u=R(-1.4+i*.4);out.push(ext('z',swag(u),.02,i%2?'#ffd76a':P,{at:R(D/2-.035),finish:'satin'}),star(u,.27,.07,R(D/2-.04),i%2?'#fbf3e0':'#ffd76a',{t:.014}));}
 for(let i=0;i<3;i++){const u=R(-.4+i*.4);out.push(ext('x',swag(u),.02,i%2?'#ffd76a':P,{at:R(W/2-.035),finish:'satin'}));}
 for(let i=0;i<13;i++)out.push(ball(R(-1.62+i*.27),R(H-.05),R(D/2+.008),.034,.034,.028,'#fff1b8',{finish:'glow',segments:[8,6]}));for(let i=0;i<5;i++)out.push(ball(R(W/2+.008),R(H-.05),R(-.54+i*.27),.028,.034,.034,'#fff1b8',{finish:'glow',segments:[8,6]}));return out;};
/** 뾰족탑 성 — 탑 넷과 아치 문 */
const castle=()=>{const S1='#fbf3e8',S2='#f3d9e2',ROOF='#5a6fd0',ROOF2='#8e5fc4',tower=(x,z,r,h,k,m,q)=>[cyl(x,R(h/2),z,r,h,m,{finish:'satin'}),cyl(x,R(h+.03),z,R(r*1.18),.06,'#ffd76a',{finish:'satin'}),...Array.from({length:7},(_,i)=>{const a=i/7*PI*2+.3;return box(R(x+Math.sin(a)*r*1.06),R(h+.1),R(z+Math.cos(a)*r*1.06),R(r*.42),.09,R(r*.3),m,{rotate:[0,a,0]});}),{shape:'cylinder',position:[x,R(h+.1+k/2),z],size:[R(r*1.02),k,R(r*1.02)],material:q,finish:'satin',top:.03},cyl(x,R(h+k+.18),z,.008,.2,'#ffd76a'),ext('z',[[x+.008,R(h+k+.28)],[x+.17,R(h+k+.23)],[x+.008,R(h+k+.17)]].map(p=>p.map(R)),.01,'#e2574c',{at:z}),ext('z',[...arc(x,R(h*.7),R(r*.28),0,180,6),[R(x-r*.28),R(h*.7-r*.5)],[R(x+r*.28),R(h*.7-r*.5)]],.012,'#ffd98a',{at:R(z+r*.985),finish:'glow'})];
 return [plate(0,.4,.02,1.16,.8,.3,S2,{finish:'satin'}),...[-.4,-.13,.13,.4].map(x=>box(x,.85,.02,.16,.11,.3,S2,{finish:'satin'})),ext('z',[...arc(0,.34,.17,0,180,10),[-.17,0],[.17,0]],.03,'#8a5a3a',{at:.175,finish:'wood'}),ext('z',[...arc(0,.34,.21,0,180,10),[-.21,0],[-.17,0],...arc(0,.34,.17,180,0,10),[.17,0],[.21,0]],.05,'#ffd76a',{at:.18,finish:'satin'}),...tower(0,-.28,.27,1.15,.56,S1,ROOF),...tower(-.66,.08,.2,.86,.44,S1,ROOF2),...tower(.66,.08,.2,.86,.44,S1,ROOF2)];};
/** 회전목마의 유니콘 — 옆을 보고 선다(머리가 +X) */
const unicorn=()=>{const W='#fdfaf5',M='#f28fb1',g={finish:'gloss'};return [cyl(0,.62,0,.022,1.24,'#ffd76a',{finish:'chrome'}),disc(0,.02,0,.2,.04,'#ffd76a',{finish:'satin'}),ball(0,1.26,0,.045,.05,.045,'#ffd76a',{finish:'gloss'}),ball(0,.68,0,.36,.18,.15,W,g),ball(.26,.76,0,.16,.19,.13,W,g),tube([[.28,.78,0],[.42,1.0,0],[.5,1.1,0]],.09,W,g),ball(.58,1.12,0,.15,.085,.075,W,{...g,rotate:[0,0,-.35]}),{shape:'cylinder',position:[.6,1.3,0],size:[.026,.24,.026],material:'#ffd76a',finish:'gloss',top:.05,rotate:[0,0,-.4]},...[-1,1].flatMap(s=>[ball(.52,1.21,s*.045,.022,.05,.018,W,g),ball(.64,1.15,s*.066,.016,.018,.01,'#2b2f36',g)]),...[[.36,1.1],[.28,.98],[.2,.88],[.44,1.2]].map(([x,y])=>ball(x,y,0,.075,.085,.045,M,{finish:'satin'})),ball(-.38,.72,0,.12,.07,.06,M,{finish:'satin',rotate:[0,0,.6]}),ball(-.46,.6,0,.05,.13,.05,M,{finish:'satin',rotate:[0,0,-.2]}),
 ...[[.2,.08,.34,.42],[.26,-.08,.42,.46],[-.2,.08,-.34,.36],[-.24,-.08,-.12,.32]].map(([x,z,fx,fy])=>tube([[x,.62,z],[R((x+fx)/2+.03),.47,z],[fx,fy,z]],.042,W,{...g,bend:.08})),ext('z',[[-.1,.87],[.1,.87],[.14,.7],[-.14,.7]],.34,'#5a6fd0',{at:0,finish:'satin'}),box(-.01,.885,0,.2,.03,.24,'#ffd76a',{cornerRadius:.012})];};
/** 만국기와 별 장식을 건 두 기둥 */
const bunting=()=>{const L=4.3,C=['#e2574c','#f6c453','#4f9ad0','#5fb37a','#e88aa8','#8e5fc4'],out=[-1,1].flatMap(s=>[disc(s*L/2,.03,0,.17,.06,'#4a5358',{finish:'paint'}),cyl(s*L/2,1.36,0,.03,2.66,'#fbf3e0',{finish:'paint'}),ball(s*L/2,2.75,0,.07,.07,.07,'#f6c453',{finish:'gloss'})]);
 for(const [y0,sag,z,k]of [[2.62,.34,0,0],[2.2,.3,.0,3]]){const at=t=>[R(-L/2+t*L),R(y0-Math.sin(t*PI)*sag),z],n=12;out.push(tube(Array.from({length:9},(_,i)=>at(i/8)),.008,'#fbf3e0',{radial:5}));for(let i=0;i<n;i++){const [x,y]=at((i+.5)/n);out.push(ext('z',[[R(x-.13),y],[R(x+.13),y],[x,R(y-.27)]],.008,C[(i+k)%6],{at:z,finish:'fabric'}));}}return out;};
/** 퍼레이드 길 — 색 띠와 흩어진 색종이 */
const paradeLane=()=>{const W=6.7,D=2.5,C=['#e2574c','#f6c453','#4f9ad0','#5fb37a','#e88aa8','#8e5fc4','#fbf8ef'],out=[flat(0,.003,0,W,.006,D,'#a9a6b0',{finish:'matte'}),...[-1,1].flatMap(s=>[flat(0,.0035,R(s*(D/2-.08)),W,.0068,.1,'#f6c453'),flat(0,.0035,R(s*(D/2-.2)),W,.0066,.05,'#e88aa8')])];for(let i=0;i<46;i++){const x=R(-3.2+((i*37)%64)/10),z=R(-.95+((i*23)%19)/10);out.push(ext('y',rect(x,z,.075,.045).map(([a,b])=>{const t=i*1.7,dx=a-x,dz=b-z;return [R(x+dx*Math.cos(t)-dz*Math.sin(t)),R(z+dx*Math.sin(t)+dz*Math.cos(t))];}),.009,C[i%7],{at:.0045}));}return out;};

// ── 전망대 ──
/** 높은 곳에서 내려다본 도시 — 하늘 · 산 · 강과 다리 아래로 건물 지붕이 가까울수록 크게 펼쳐진다 */
const skyline=(W,H,seed=1)=>{let s=seed*7919;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296),L=-W/2,out=[plate(0,H/2,.012,W,H,.02,'#8fc3e3',{finish:'glow'}),paint(rect(0,H*.8,W,H*.2),.0235,'#b9dcec'),paint(rect(0,H*.67,W,H*.14),.024,'#f6e3c8'),...cloud(-W*.28,H*.87,W*.07,.026),
  ridge(L,-L,H*.5,x=>H*(.67+Math.sin(x*1.3+seed)*.045+Math.sin(x*3.1)*.02),.027,'#a3bfcf'),ridge(L,-L,H*.48,x=>H*(.62+Math.sin(x*1.9+seed*2)*.03),.028,'#86a9b8')];
 // 강 건너 먼 도시 — 들쭉날쭉한 한 덩이, 강, 붉은 아치 다리
 const far=(y0,lo,hi,z,m)=>{const pts=[[-L,y0],[L,y0]];for(let x=L;x<-L-.001;){const w=W*(.012+rnd()*.022),e=Math.min(-L,x+w),h=y0+H*(lo+rnd()*(hi-lo));pts.push([x,h],[e,h]);x=e;}return paint(pts,z,m);};
 out.push(far(H*.55,.03,.13,.029,'#8ea7b6'),far(H*.55,.015,.07,.0296,'#b4c5cd'),paint(rect(0,H*.525,W,H*.07),.0302,'#6fb0cb'),paint(rect(-W*.1,H*.512,W*.5,H*.005),.0308,'#e3f3f6'),paint(rect(-W*.06,H*.535,W*.7,H*.014),.0312,'#f4f1e8'));
 for(let i=0;i<5;i++){const cx=-W*.33+i*W*.135;out.push(paint([...arc(cx,H*.535,W*.056,0,180,10),...arc(cx,H*.535,W*.045,180,0,10)],.0318,'#d9573f'));}
 // 이쪽 도시 — 앞면 · 옥상 · 층마다 난 창(빗살 한 조각)
 const C=['#e9e3d6','#c3cfd6','#a3b6c2','#dcc7a8','#8d9fae','#c08f74','#b7c5b2'],comb=(x,y,w,h,z,m,n)=>{const pts=[[x,y],[x,y+h]],g=h/n;for(let i=n-1;i>=0;i--){const t=y+g*i+g*.72;pts.push([x+w,t],[x+w,t-g*.42],[x+w*.07,t-g*.42],[x+w*.07,Math.max(y,t-g)]);}return paint(pts,z,m);};
 [[.33,.066,.17,.045,0],[.15,.086,.24,.07,5],[-.02,.112,.27,.1,5]].forEach(([y,w,h,t,n],r)=>{let i=0;for(let x=L;x<-L-W*.02;i++){const bw=Math.min(W*w*(.75+rnd()*.6),-L-x),bh=H*h*(.6+rnd()*.75),m=C[(i*3+r*2+Math.floor(rnd()*3))%7],z=R(.033+r*.004+(i%2)*.0012),d=H*t*(.7+rnd()*.5),y0=H*Math.max(.004,y);out.push(paint(rect(x+bw/2,y0+bh/2,bw,bh),z,m),paint([[x,y0+bh],[x+bw,y0+bh],[Math.min(-L,x+bw+d*.4),y0+bh+d],[Math.min(-L-.01,x+d*.4),y0+bh+d]],R(z+.0005),i%3?'#f1ede2':'#d3dadd'));if(n)out.push(comb(x+bw*.12,y0+bh*.06,bw*.76,bh*.82,R(z+.0009),['#5f7e90','#7a95a4','#6b7f8c'][i%3],n));x+=bw+W*(.004+rnd()*.012);}});
 const tx=W*.19,ty=H*.36;out.push(paint([[tx-W*.026,ty],[tx+W*.026,ty],[tx+W*.019,H*.8],[tx+W*.008,H*.9],[tx-W*.008,H*.9],[tx-W*.019,H*.8]],.0362,'#cfdfe8'),paint([[tx,ty],[tx+W*.026,ty],[tx+W*.019,H*.8],[tx+W*.008,H*.9],[tx,H*.9]],.0366,'#8fabbd'),paint(rect(tx,H*.93,W*.003,H*.07),.0364,'#6f8a9a'));return out;};
const skyWindow=(W,H,seed)=>{const n=Math.round(W/1.35),xs=Array.from({length:n+1},(_,i)=>R(-W/2+.03+i*(W-.06)/n));return [...skyline(W-.04,H,seed),mullions(W,H,0,xs,.05,'#4a5a66',.06),tube([[-W/2+.1,.98,.12],[W/2-.1,.98,.12]],.022,'silver',{finish:'chrome'}),...xs.map((x,i)=>tube([[R(x+(i?i===n?-.07:0:.07)),.98,.12],[R(x+(i?i===n?-.07:0:.07)),.98,.06]],.012,'silver'))];};
/** 바닥 유리 — 발아래로 내려다보이는 거리 */
const glassFloor=()=>{const W=2.5,D=1.7,out=[flat(0,.004,0,W,.008,D,'#5b6670',{finish:'steel'}),flat(0,.0045,0,R(W-.12),.0085,R(D-.12),'#8f989e')];const C=['#e6dfd0','#c96f55','#d9d4c6','#8fa3b0','#e0c9a0','#b8c4b4'];let k=0;
 for(const [x0,x1]of [[-1.17,-.54],[-.3,.38],[.62,1.17]])for(const [z0,z1]of [[-.77,-.14],[.1,.77]]){const g=ext('y',rect((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0),.009,'#9fb58a',{at:.0048});out.push(g);const nx=2,nz=2;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const w=(x1-x0)/nx*.76,d=(z1-z0)/nz*.74,cx=x0+(x1-x0)*(i+.5)/nx,cz=z0+(z1-z0)*(j+.5)/nz;k++;if(k%7===3){out.push(ext('y',oval(w*.4,d*.4,cx,cz,14),.0098,'#6f9a5a',{at:.0052}));continue;}out.push(ext('y',rect(cx-.035,cz-.03,w,d),.0094,'#6b757c',{at:.005}),ext('y',rect(cx,cz,w,d),.0102,C[k%6],{at:.0054}),ext('y',rect(cx+w*.12,cz-d*.1,w*.34,d*.3),.0108,'#7f8a90',{at:.0057}));}}
 for(const [x,z,w,d,m]of [[-.42,-.4,.05,.1,'#e2574c'],[-.42,.35,.05,.1,'#f6c453'],[.5,.1,.05,.1,'#fbf8ef'],[.0,-.02,.1,.05,'#4f9ad0'],[-.85,-.02,.1,.05,'#fbf8ef'],[.9,-.02,.1,.05,'#e2574c'],[.5,-.5,.05,.1,'#4f9ad0']])out.push(flat(x,.0058,z,w,.0112,d,m));
 out.push(flat(0,.0062,0,R(W-.12),.0118,.035,'#5b6670',{finish:'steel'}),...[-.42,.42].map(x=>flat(x,.0062,0,.035,.012,R(D-.12),'#5b6670',{finish:'steel'})));return out;};
/** 동전 망원경 — 눈을 대는 쪽이 +Z, 렌즈가 −Z(창 쪽) */
const coinScope=()=>{const B='#3f6f94';return [disc(0,.025,0,.23,.05,'#4a5358',{finish:'paint'}),cyl(0,.6,0,.05,1.12,B,{top:.8,finish:'paint'}),box(0,.98,.05,.17,.22,.14,'#c3cacd',{finish:'steel',cornerRadius:.02}),box(0,1.03,.123,.06,.012,.004,'#22282c'),cyl(.0,.94,.124,.022,.01,GOLD,{rotate:[HALF,0,0],finish:'steel'}),tube([[-.15,1.4,0],[-.15,1.16,0],[.15,1.16,0],[.15,1.4,0]],.024,B,{finish:'paint',bend:.05}),box(0,1.46,-.02,.26,.2,.3,B,{finish:'paint',cornerRadius:.07}),...[-.065,.065].flatMap(x=>[cyl(x,1.47,-.21,.058,.16,B,{rotate:[HALF,0,0],finish:'paint'}),cyl(x,1.47,-.295,.062,.03,'silver',{rotate:[HALF,0,0],finish:'chrome'}),cyl(x,1.47,-.312,.046,.004,'#20343f',{rotate:[HALF,0,0],finish:'gloss'}),cyl(x,1.5,.16,.026,.08,'#22282c',{rotate:[HALF,0,0],finish:'rubber'})]),...[-1,1].map(s=>tube([[s*.15,1.4,0],[s*.23,1.36,.05],[s*.23,1.32,.14]],.014,'silver',{finish:'chrome',bend:.04}))];};

// ── 탐방안내소 ──
/** 산 모형 탁자 — 등고선을 따라 한 겹씩 쌓은 산, 탐방로와 봉우리 표시 */
const reliefMap=()=>{const W=2.5,D=1.6,out=[box(0,.36,0,R(W-.14),.72,R(D-.14),'#8a6a48',{finish:'wood',cornerRadius:.01}),pierced('y',roundRect(W,D,.06),[roundRect(W-.14,D-.14,.03)],.12,'#a5825a',{at:.76,finish:'wood'}),flat(0,.745,0,R(W-.12),.03,R(D-.12),'#a9c58a',{finish:'matte'})],G=['#8fb56e','#7da65f','#6b9553','#8a8f5a','#a58f66','#b9a88a','#ece9e0'];
 const blob=(cx,cz,rx,rz,wob,n=11)=>smooth(Array.from({length:n},(_,i)=>{const a=i/n*PI*2,q=1+Math.sin(i*2.7+wob)*.12+Math.cos(i*1.9+wob*2)*.08;return [R(cx+Math.sin(a)*rx*q),R(cz+Math.cos(a)*rz*q)];}),3);
 for(let i=0;i<7;i++){const t=i/7;out.push(ext('y',blob(-.32+t*.1,-.12+t*.02,.8*(1-t*.88),.56*(1-t*.86),1),.075,G[i],{at:R(.795+i*.074),finish:'matte'}));}for(let i=0;i<4;i++){const t=i/4;out.push(ext('y',blob(.68,.06,.42*(1-t*.75),.44*(1-t*.75),4),.07,G[i+(i>2?1:0)],{at:R(.793+i*.069),finish:'matte'}));}
 out.push(ext('y',[[-1.17,.36],[-.7,.46],[-.2,.56],[.3,.5],[.75,.6],[1.17,.56],[1.17,.66],[.75,.7],[.3,.6],[-.2,.66],[-.7,.56],[-1.17,.46]],.012,'#5fa9c9',{at:.765,finish:'gloss'}));
 const trail=(pts,m)=>tube(pts,.011,m,{finish:'glow',radial:6,bend:.05});out.push(trail([[-.9,.775,.62],[-.75,.9,.3],[-.5,.97,.36],[-.42,1.08,.18],[-.2,1.16,.2],[-.24,1.26,.02],[-.27,1.33,-.05]],'#e2473c'),trail([[1.1,.775,.4],[.9,.86,.36],[.78,.95,.3],[.68,1.04,.16]],'#f6c453'));
 for(const [x,y,z,m]of [[-.25,1.33,-.1,'#e2473c'],[.68,1.05,.06,'#f6c453'],[-.42,1.1,.2,'#fbf8ef'],[-.9,.78,.62,'#4f9ad0']])out.push(cyl(x,R(y+.07),z,.005,.14,'#3a4045'),ball(x,R(y+.15),z,.028,.028,.028,m,{finish:'gloss'}));
 for(const [x,z,h]of [[-1.0,-.4,.14],[-.98,-.1,.12],[.2,-.5,.15],[.32,-.36,.12],[.18,.28,.12],[1.05,-.45,.14],[1.0,-.25,.11],[-.55,.62,.12],[.5,.66,.1]])out.push({shape:'cylinder',position:[x,R(.76+h/2),z],size:[R(h*.36),h,R(h*.36)],material:'#3f6b45',finish:'leaf',top:.05,sides:8});
 out.push(ext('x',[[.7,.8],[.84,.72],[.84,.66],[.7,.66]],1.3,'#4a5a4a',{at:0,finish:'satin'}),{...plate(0,0,0,1.16,.1,.004,'#fbf3dc',{finish:'glow'}),position:[0,.768,.777],rotate:[-1.05,0,0]});return out;};
/** 반달가슴곰 표본 — 바위와 풀 위에 선다. 앞이 +Z */
const moonBear=()=>{const F='#33302f',f={finish:'fabric'};return [ext('y',smooth([[-.75,-.35],[-.1,-.45],[.6,-.4],[.78,.05],[.6,.42],[-.1,.45],[-.7,.38],[-.82,0]],4),.05,'#8a9a6a',{at:.025,finish:'matte'}),ball(-.46,.13,.12,.24,.12,.2,'#9a958a',{finish:'stone'}),ball(.52,.1,-.12,.2,.09,.16,'#8a857a',{finish:'stone'}),...[[-.6,.25],[.3,.32],[.62,.2],[-.2,-.34],[.1,-.36]].flatMap(([x,z],i)=>[-.5,0,.5].map(t=>({shape:'cylinder',position:[R(x+t*.05),.13,z],size:[.014,.18,.014],material:'#6f9a4c',finish:'leaf',top:.1,rotate:[0,0,-t*.5]}))),
 ball(0,.66,-.06,.27,.38,.25,F,f),ball(0,.98,.0,.24,.24,.2,F,f),ball(0,1.27,.06,.185,.17,.165,F,f),ball(0,1.23,.2,.085,.07,.09,'#c9a57f',f),ball(0,1.255,.285,.03,.022,.02,'#1f1b1a',{finish:'gloss'}),...[-1,1].flatMap(s=>[ball(s*.15,1.41,.03,.065,.07,.03,F,f),ball(s*.07,1.32,.205,.016,.018,.012,'#1f1b1a',{finish:'gloss'}),ball(s*.17,.24,.02,.12,.22,.13,F,f),ball(s*.17,.075,.1,.1,.06,.15,F,f),ball(s*.29,.86,.1,.08,.21,.08,F,{...f,rotate:[-.5,0,s*.25]}),ball(s*.3,.68,.24,.07,.075,.09,F,f)]),
 ...[-1,1].map(s=>ext('z',[[0,.9],[s*.06,.93],[s*.13,1.01],[s*.17,1.1],[s*.13,1.09],[s*.07,1.01],[0,.965]].map(p=>p.map(R)),.02,'#fbf8ef',{at:.202,finish:'fabric',rotate:[-.12,0,0]}))];};
/** 통나무 안내대 — 지도와 안내서를 꽂은 칸 */
const logDesk=()=>{const out=[];for(let i=0;i<6;i++)out.push(cyl(0,R(.08+i*.155),.2,.08,2.2,i%2?'#a97f52':'#b88d5e',{rotate:[0,0,HALF],finish:'wood'}));for(const s of [-1,1])for(let i=0;i<6;i++)out.push(cyl(R(s*1.0),R(.08+i*.155+(i%2?0:.0)),-.06,.075,.62,i%2?'#b88d5e':'#a97f52',{rotate:[HALF,0,0],finish:'wood'}),cyl(R(s*1.101),R(.08+i*.155),.2,.064,.004,'#e3c79a',{rotate:[0,0,HALF]}));
 out.push(surface(slab(0,.99,.02,2.36,.05,.72,'#8a6442',{r:.03,finish:'wood'})),...[-.62,-.42,-.22].map((x,i)=>box(x,1.1,.2,.17,.2,.07,'#c9a273',{finish:'wood'})),...[-.62,-.42,-.22].map((x,i)=>({...plate(0,0,0,.13,.21,.02,['#4f8a5a','#d98a3f','#4f8fb0'][i],{finish:'card'}),position:[x,1.17,.2],rotate:[-.15,0,0]})));return out;};
/** 가을 산이 보이는 창 */
const parkWindow=()=>{const W=3.2,H=1.55,out=[plate(0,H/2,.012,W,H,.02,'#a9d6ea',{finish:'glow'}),paint(rect(0,1.12,W-.1,.4),.024,'#d3eaf0'),...cloud(-.9,1.3,.22,.026),...cloud(.9,1.36,.18,.026),ridge(-1.55,1.55,.4,x=>1.0+Math.sin(x*1.7+2)*.2+Math.sin(x*4.4)*.05,.027,'#a5bfc9'),paint([[-1.0,.5],[-.35,1.28],[-.2,1.22],[-.05,1.32],[.12,1.18],[.3,1.24],[.95,.5]],.0285,'#8f9a94'),paint([[-.35,1.28],[-.2,1.22],[-.05,1.32],[.12,1.18],[.05,1.08],[-.05,1.14],[-.18,1.06],[-.3,1.12]],.0295,'#c9cdc3'),ridge(-1.55,1.55,.2,x=>.72+Math.sin(x*2.3+.4)*.1,.031,'#7fa070'),ridge(-1.55,1.55,.1,x=>.5+Math.sin(x*3.1+1.4)*.08,.033,'#c98a4a')];
 for(let i=0;i<13;i++){const x=R(-1.45+i*.242),y=R(.3+Math.sin(i*2.1)*.07),m=['#d9693f','#e6a13c','#8fa552','#c9553a','#5f8a52'][i%5];out.push(paint(rect(x,y-.06,.02,.12),.0345,'#6b4f38'),paint(oval(.13,.15,x,y+.1,14),R(.035+(i%3)*.0006),m));}
 out.push(paint(rect(0,.1,W-.06,.2),.038,'#7f9a55'),mullions(W,H,0,[-W/2+.03,0,W/2-.03],.045,'#8a6442',.08,{finish:'wood'}),box(0,-.0,.09,W+.1,.05,.18,'#8a6442',{finish:'wood'}));return place(out,0,.025,0);};
/** 등산 스틱과 배낭, 모자를 건 벽 판 */
const hikeGear=()=>[plate(0,.75,.014,1.5,1.5,.028,'#d9bd92',{finish:'wood'}),box(0,1.36,.04,1.44,.05,.05,'#8a6442',{finish:'wood'}),...[-.62,-.54].flatMap((x,i)=>[tube([[x,.12,.06],[x+.02,1.24,.05]],.011,i?'#3f77b5':'#d9473a',{finish:'gloss'}),cyl(R(x+.02),1.25,.05,.02,.12,'#2b3036',{finish:'rubber'}),cyl(x,.16,.06,.04,.01,'#2b3036')]),
 soft(-.05,.84,.17,.4,.62,.24,'#d98a3f',{radius:.09,round:2,crown:.02,finish:'fabric'}),soft(-.05,.7,.3,.3,.28,.09,'#4a5a4a',{radius:.04,round:2,finish:'fabric'}),cyl(-.05,1.2,.16,.085,.44,'#4f8a7a',{rotate:[0,0,HALF],finish:'fabric'}),...[-1,1].map(s=>tube([[R(-.05+s*.21),.62,.2],[R(-.05+s*.25),.8,.22],[R(-.05+s*.2),.98,.2]],.014,'#2b3036')),tube([[-.05,1.14,.1],[-.05,1.34,.06]],.012,'#2b3036'),
 lathe(.45,1.08,.12,[[0,.02],[.2,0],[.21,.012],[.12,.03],[.105,.12],[.07,.145],[0,.15]],'#b8a06a',{finish:'fabric'}),flat(.45,.42,.13,.5,.025,.24,'#8a6442',{finish:'wood'}),...[-.075,.075].flatMap(d=>[ext('x',[[-.12,0],[.14,0],[.15,.05],[.1,.1],[.02,.12],[.0,.2],[-.11,.2]].map(([a,b])=>[R(.13+a),R(.433+b)]),.1,'#8a5a34',{at:R(.45+d),finish:'leather'}),flat(R(.45+d),.436,.14,.105,.022,.28,'#2b3036')]),cyl(.45,.86,.1,.035,.2,'#4f9ad0',{finish:'gloss'}),cyl(.45,.975,.1,.022,.03,'#2b3036')];

// ── 보존과학실 ──
/** 이젤에 올린 복원 중인 초상화 — 왼쪽은 누렇게 어두워진 광택, 오른쪽은 닦아 낸 제 색 */
const restoreEasel=()=>{const tilt=-.14,w=1.24,h=1.42,cy=1.36,on=(parts)=>parts.map(p=>{const [x,y,z]=p.position,c=Math.cos(tilt),s=Math.sin(tilt),dy=y;return {...p,position:[x,R(cy+dy*c-z*s),R(.05+dy*s+z*c)],rotate:[tilt,0,p.rotate?.[2]||0]};});
 const fig=(dx,k)=>[['bg',rect(0,0,w,h),k?'#5f7f8a':'#6b5738'],['body',[[-.42,-h/2],[.46,-h/2],[.4,-.36],[.2,-.2],[-.18,-.2],[-.38,-.36]],k?'#c9553f':'#7a4a2c'],['collar',[[-.16,-.2],[.18,-.2],[.05,-.42]],k?'#fbf3e0':'#b39a68'],['hairb',oval(.29,.34,.0,.2,24),k?'#5b3a28':'#3f2d1c'],['neck',[[-.08,-.24],[.1,-.24],[.09,-.02],[-.07,-.02]],k?'#e6b898':'#a5793f'],['face',oval(.2,.26,.0,.13,24),k?'#f0c9a8':'#b3884a'],['scarf',[...arc(0,.24,.3,12,168,14),...arc(0,.2,.235,160,20,12)],k?'#3f77b5':'#4f5538'],['eyes',rect(-.075,.15,.07,.018),k?'#3a2c24':'#3a2a18'],['eyer',rect(.075,.15,.07,.018),k?'#3a2c24':'#3a2a18'],['nose',[[-.012,.12],[.03,.03],[-.02,.03]],k?'#d9a585':'#96703a'],['lip',oval(.05,.017,.005,-.02,12),k?'#c9473a':'#7a4a2c']];
 const cut=.06,clip=(pts,right)=>{const line=y=>cut+y*.22,inside=([x,y])=>right?x>=line(y):x<=line(y),out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],A=inside(a),B=inside(b);if(A)out.push(a);if(A!==B){const da=a[0]-line(a[1]),db=b[0]-line(b[1]),t=da/(da-db);out.push([R(a[0]+(b[0]-a[0])*t),R(a[1]+(b[1]-a[1])*t)]);}}return out;};
 const art=[0,1].flatMap(k=>fig(0,k).map(([,pts,m],i)=>{const q=clip(pts,!!k);return q.length>2?ext('z',q,.002,m,{at:R(.032+i*.0011),finish:k?'satin':'gloss'}):null;}).filter(Boolean));
 return [...on([plate(0,0,.012,R(w+.02),R(h+.02),.03,'#e3d3b0',{finish:'fabric'}),...art,box(0,R(-h/2-.045),.045,1.3,.05,.13,'#8a6442',{finish:'wood',cornerRadius:.008}),box(0,R(h/2+.03),.02,.16,.08,.08,'#8a6442',{finish:'wood',cornerRadius:.008}),box(0,0,-.035,.09,2.3,.05,'#a97f52',{finish:'wood'})]),...[-1,1].flatMap(s=>[tube([[s*.42,.03,.42],[s*.42,.03,-.36]],.03,'#a97f52',{finish:'wood'}),tube([[s*.42,.05,.12],[s*.1,1.9,-.06]],.024,'#a97f52',{finish:'wood'}),...castor(s*.42,.38,{r:.03}),...castor(s*.42,-.32,{r:.03})]),tube([[-.42,.06,-.3],[.42,.06,-.3]],.022,'#a97f52',{finish:'wood'}),tube([[0,.08,-.34],[0,1.55,-.1]],.022,'#a97f52',{finish:'wood'})];};
/** 확대경 달린 조명 팔 — 바닥 받침에서 앞(+Z)으로 뻗는다 */
const lampArm=()=>[...[0,1,2,3,4].flatMap(i=>{const a=i/5*PI*2,x=R(Math.sin(a)*.24),z=R(Math.cos(a)*.24);return [tube([[0,.09,0],[x,.06,z]],.015,'#e6eaeb'),...castor(x,z,{r:.022})];}),cyl(0,.62,0,.022,1.06,'#e6eaeb',{finish:'paint'}),tube([[0,1.14,0],[0,1.78,-.22]],.018,'#e6eaeb',{finish:'paint'}),tube([[0,1.78,-.22],[0,1.72,.5]],.018,'#e6eaeb',{finish:'paint'}),...[[0,1.14,0],[0,1.78,-.22],[0,1.72,.5]].map(([x,y,z])=>ball(x,y,z,.034,.034,.034,'#8f9aa0',{finish:'satin'})),{...ring(0,1.62,.62,.17,.02,'#e6eaeb',{finish:'paint'}),rotate:[1.05,0,0]},cyl(0,1.62,.62,.135,.012,'#dff3f5',{rotate:[-.52,0,0],finish:'glow'})];
/** 국소 배기 팔 — 벽에서 나와 굽은 흰 관과 투명 갓. 벽 쪽이 −Z */
const fumeArm=()=>{const pts=[[0,.62,.05],[0,.62,.4],[0,.86,.78],[0,.6,1.12],[0,.24,1.2]];return [box(0,.62,.03,.26,.26,.06,'#c3cacd',{finish:'steel',cornerRadius:.01}),tube(pts,.07,'#eef1f1',{finish:'satin',bend:.2}),...[[0,.62,.2],[0,.62,.34],[0,.86,.74],[0,.77,.9]].map(([x,y,z],i)=>({...cyl(x,y,z,.078,.03,'#8f9aa0',{finish:'satin'}),rotate:[HALF,0,0]})),lathe(0,.0,1.2,[[.21,0],[.2,.03],[.1,.2],[.075,.26]],'#d9e6e8',{finish:'gloss'}),ring(0,.012,1.2,.21,.012,'#8f9aa0')];};
/** 보존 작업대 — 실체 현미경, 조각을 맞추는 청자, 번호표를 단 파편 */
const restoreBench=()=>{const C='#8fb39a',out=[...[-1,1].flatMap(s=>[-1,1].map(q=>side(R(s*1.06),.42,R(q*.36),.05,.84,.05,'#c3cacd',{finish:'paint'}))),flat(0,.3,0,2.1,.03,.7,'#d9dfe0',{finish:'satin'}),surface(slab(0,.86,0,2.24,.045,.86,'#f1f3f1',{r:.015,finish:'satin'})),box(-.75,.62,-.02,.5,.42,.62,'#e3e7e7',{finish:'satin',cornerRadius:.01}),...[.5,.64,.78].map(y=>handle(-.75,y,.295,.14))];
 // 청자 — 어깨가 넓은 병, 한쪽은 아직 조각이 비어 있다
 out.push(lathe(.12,.884,-.02,[[0,0],[.075,0],[.09,.02],[.075,.09],[.09,.18],[.15,.3],[.165,.37],[.14,.44],[.07,.49],[.045,.52],[.055,.56],[.06,.565]],C,{finish:'ceramic'}),...[[.24,.12,.06],[.21,.2,.07],[.0,.31,.13],[.2,.33,.1]].map(([x,y,z],i)=>({...ball(R(.12+(x-.12)),R(.884+y),z,.035,.045,.01,'#ece4d0',{finish:'matte',segments:[7,5]}),rotate:[0,R(Math.atan2(x-.12,z+.02)),0]})),cyl(.12,.878,-.02,.13,.012,'#5b6670',{finish:'rubber'}));
 out.push(flat(.66,.892,.1,.62,.018,.42,'#5b6670',{finish:'fabric'}),...[[.44,-.02,.07,.05,.2],[.6,.0,.05,.07,1.1],[.76,-.03,.06,.045,.5],[.88,.03,.05,.06,2],[.48,.15,.05,.06,.8],[.64,.18,.07,.045,1.7],[.82,.17,.06,.06,.1]].flatMap(([x,z,a,b,t])=>[ext('y',[[-a,-b*.6],[a*.3,-b],[a,b*.1],[a*.2,b],[-a*.8,b*.5]].map(([u,v])=>[R(x+u*Math.cos(t)-v*Math.sin(t)),R(z+u*Math.sin(t)+v*Math.cos(t))]),.014,C,{at:.908,finish:'ceramic'}),flat(R(x+.02),.903,R(z+.085),.045,.003,.02,'#fbf8ef')]));
 // 실체 현미경 — 붐 스탠드
 out.push(box(-.5,.9,-.24,.22,.035,.2,'#e6eaeb',{finish:'paint',cornerRadius:.012}),cyl(-.5,1.13,-.24,.018,.46,'silver',{finish:'chrome'}),tube([[-.62,1.32,-.24],[-.08,1.32,-.2]],.014,'silver',{finish:'chrome'}),box(-.12,1.3,-.14,.1,.16,.14,'#f4f6f5',{finish:'paint',cornerRadius:.025}),...[-.025,.025].map(d=>({...cyl(R(-.12+d),1.42,-.06,.019,.13,'#22282c',{finish:'rubber'}),rotate:[.75,0,0]})),cyl(-.12,1.19,-.14,.035,.09,'#22282c',{finish:'satin'}),hoop(-.12,1.145,-.14,.045,.009,'#fff6d8',{finish:'glow'}));
 out.push(...[[-.95,-.25,'#d9b24a'],[-.86,-.28,'#8a5a3a'],[-.9,-.14,'#dfe9ea']].flatMap(([x,z,m])=>[cyl(x,.94,z,.034,.11,m,{finish:'gloss'}),cyl(x,1.005,z,.022,.02,'#2b3036')]));return out;};
/** 안료 병 선반 */
const pigmentShelf=()=>{const out=[...[-1,1].map(s=>side(R(s*.81),.94,.16,.03,1.88,.32,'#e3e7e7',{finish:'satin'})),plate(0,.94,.008,1.6,1.88,.014,'#eef1f0',{finish:'satin'}),box(0,.05,.16,1.6,.1,.3,'#8f9aa0')],C=['#b3322c','#d9693f','#e6a13c','#f2d36a','#8fa552','#4f8a5a','#3f8f8a','#3f77b5','#2f4f8f','#6f4fa0','#b0608a','#8a5a3a','#3a2f28','#e9e4d6'];
 for(const [r,y]of [.1,.52,.88,1.22,1.55].entries()){if(r)out.push(flat(0,R(y-.012),.16,1.58,.022,.3,'#d9dfe0',{finish:'satin'}));if(r===0){for(let i=0;i<4;i++)out.push(box(R(-.58+i*.39),R(y+.16),.16,.35,.3,.26,i%2?'#c9b48c':'#d9c8a4',{finish:'card'}),plate(R(-.58+i*.39),R(y+.17),.292,.16,.07,.002,'#fbf8ef'));continue;}
  for(let i=0;i<9;i++){const x=R(-.68+i*.17);out.push(cyl(x,R(y+.085),.18,.054,.17,cycle(C,i+(r-1)*9),{finish:'gloss'}),cyl(x,R(y+.185),.18,.05,.03,'#3a4045',{finish:'satin'}));}}return out;};

// ── 아쿠아리움 ──
/** 옆에서 본 물고기 — (x, y) 가운데 · L 길이 · dir 1 이면 머리가 오른쪽 · 앞면 z. m 몸 · n 배와 줄무늬 */
const fish=(x,y,L,z,m,n,dir=1)=>{const p=pts=>pts.map(([a,b])=>[R(x+dir*a*L),R(y+b*L)]);return [ext('z',p([[.5,.0],[.34,.13],[.05,.2],[-.22,.1],[-.34,.04],[-.52,.2],[-.46,0],[-.52,-.2],[-.34,-.04],[-.22,-.1],[.05,-.2],[.34,-.13]]),.02,m,{at:z,finish:'gloss'}),ext('z',p([[.12,.19],[.02,.2],[-.02,-.19],[.08,-.195]]),.004,n,{at:R(z+.012),finish:'gloss'}),ext('z',p(oval(.03,.03,.34,.04,8)),.004,'#1c2430',{at:R(z+.012)})];};
/** 상어 — 등은 짙고 배는 희다 */
const shark=(x,y,L,z,dir=1,m='#5d7587')=>{const p=pts=>pts.map(([a,b])=>[R(x+dir*a*L),R(y+b*L)]);return [ext('z',p([[.5,.01],[.44,.05],[.28,.095],[.1,.115],[.05,.23],[.0,.225],[-.06,.1],[-.24,.055],[-.3,.09],[-.32,.05],[-.4,.035],[-.5,.17],[-.53,.165],[-.46,.02],[-.51,-.08],[-.48,-.085],[-.4,-.0],[-.24,-.03],[-.27,-.075],[-.23,-.07],[-.17,-.045],[.05,-.075],[.02,-.17],[.07,-.17],[.17,-.08],[.36,-.065],[.46,-.03]]),.05,m,{at:z,finish:'satin',bevel:.012}),ext('z',p([[.47,-.01],[.36,.0],[.1,-.01],[-.2,-.005],[-.38,.012],[-.24,-.028],[-.16,-.042],[.05,-.07],[.18,-.075],[.36,-.06],[.45,-.028]]),.004,'#e6eef0',{at:R(z+.0265),finish:'satin'}),ext('z',p(oval(.011,.012,.39,.03,8)),.004,'#12181d',{at:R(z+.028)}),...[.27,.245,.22].map(a=>ext('z',p([[a,.045],[a-.008,.045],[a-.014,-.03],[a-.006,-.03]]),.003,'#435665',{at:R(z+.0275)}))];};
/** 가오리 — 위에서 본 날개와 꼬리 */
const ray=(x,y,L,z,deg=0,m='#4f6470')=>{const a=deg*PI/180,p=pts=>pts.map(([u,v])=>[R(x+(u*Math.cos(a)-v*Math.sin(a))*L),R(y+(u*Math.sin(a)+v*Math.cos(a))*L)]);return [ext('z',p([[.0,.3],[.08,.27],[.22,.16],[.5,-.06],[.46,-.09],[.2,-.08],[.06,-.2],[.012,-.62],[-.012,-.62],[-.06,-.2],[-.2,-.08],[-.46,-.09],[-.5,-.06],[-.22,.16],[-.08,.27]]),.03,m,{at:z,finish:'satin',bevel:.008}),...[[-.05,.17],[.05,.17]].map(([u,v])=>ext('z',p(oval(.016,.02,u,v,8)),.004,'#12181d',{at:R(z+.017)})),...[[.16,.02],[-.17,.03],[.03,.03],[-.04,-.08],[.27,-.03]].map(([u,v])=>ext('z',p(oval(.022,.018,u,v,8)),.003,'#c3d3d8',{at:R(z+.017)}))];};
/** 산호 — 부채꼴 가지와 둥근 뭉치 */
const coral=(x,y,s,z,m)=>[[0,1],[-.5,.72],[.5,.76],[-.95,.42],[.95,.45]].map(([a,h],i)=>tube([[x,y,z],[R(x+a*s*.35),R(y+h*s*.45),R(z+(i%2)*.02)],[R(x+a*s*.62),R(y+h*s),R(z+.01)]],R(s*.075),m,{finish:'satin',bend:R(s*.3),radial:7}));
const kelp=(x,y,h,z,m,k=0)=>ext('z',[...Array.from({length:9},(_,i)=>[R(x-.03+Math.sin(i*.9+k)*.045),R(y+h*i/8)]),...Array.from({length:9},(_,i)=>[R(x+.035-(8-i<1?.03:0)+Math.sin((8-i)*.9+k)*.045),R(y+h*(8-i)/8)])],.014,m,{at:z,finish:'satin'});
/** 벽 가득한 수조 — 상어와 가오리, 물고기 떼, 산호. 위에서 빛이 비친다 */
const bigTank=()=>{const W=6.5,H=2.34,out=[box(0,H/2,.02,W,H,.04,'#173a52',{finish:'matte'}),...[['#0f4f7d',.0,.62],['#1668a0',.6,.6],['#2585bd',1.18,.6],['#4aa9d3',1.74,.52]].map(([m,y,h],i)=>paint(rect(0,y+h/2+.02,W-.14,h),R(.043+i*.0004),m))];
 for(const [x,w,t]of [[-2.5,.34,-.5],[-1.2,.5,-.35],[.3,.42,-.55],[1.7,.55,-.4],[2.6,.3,-.45]])out.push(paint([[x,2.24],[x+w,2.24],[x+w+t*.9+.25,.5],[x+t*.9-.12,.5]],.046,'#5fb8dc'));
 out.push(ridge(-W/2+.08,W/2-.08,.06,x=>.34+Math.sin(x*1.7)*.09+Math.sin(x*4.1)*.03,.05,'#d9c59a'),ridge(-W/2+.08,W/2-.08,.06,x=>.2+Math.sin(x*2.3+1)*.05,.056,'#c3ab7c'));
 out.push(...shark(-1.15,1.52,1.75,.12,1),...shark(1.9,.98,1.15,.1,-1,'#6d8596'),...ray(.75,1.62,1.05,.11,24),...ray(-2.35,.98,.72,.1,-35,'#5d6f66'));
 for(let i=0;i<13;i++){const x=R(1.75+Math.sin(i*2.4)*.55+(i%4)*.09),y=R(1.86+Math.cos(i*1.9)*.17);out.push(ext('z',[[.075,0],[.02,.026],[-.045,.008],[-.08,.03],[-.08,-.03],[-.045,-.008],[.02,-.026]].map(([a,b])=>[R(x-a),R(y+b)]),.012,i%3?'#f6d36a':'#ffe9a8',{at:R(.075+(i%3)*.008),finish:'glow'}));}
 out.push(...fish(-.1,.86,.3,.13,'#f0803c','#fbf8ef',1),...fish(.42,.66,.22,.14,'#3f6fd0','#f6d36a',-1),...fish(-1.75,.62,.26,.13,'#f6c453','#2b3036',1),...fish(2.8,1.5,.24,.12,'#e2574c','#fbf8ef',-1));
 out.push(...coral(-2.7,.26,.42,.12,'#e2697f'),...coral(1.15,.24,.36,.13,'#f0a04a'),...coral(2.75,.2,.34,.12,'#b070c9'),kelp(-3.0,.2,1.0,.09,'#4f8f5a'),kelp(-2.05,.2,.7,.1,'#5fa06a',1),kelp(2.35,.2,.85,.09,'#4f8f5a',2),kelp(3.0,.2,1.15,.1,'#5fa06a',.6),kelp(.1,.2,.55,.1,'#4f8f5a',1.4),...[[-1.4,.3,.24,.14],[-.55,.24,.32,.17],[1.75,.25,.3,.15]].map(([x,y,a,b],i)=>ball(x,y,.09,a,b,.06,i%2?'#7f8a8f':'#6b7f7a',{finish:'stone'})));
 out.push(pierced('z',rect(0,H/2,W,H),[roundRect(W-.2,H-.2,.12,0,H/2)],.06,'#2b3f4d',{at:.17,finish:'satin'}),...[-1.06,1.06].map(x=>plate(x,H/2,.176,.045,H-.2,.03,'#3f5866',{finish:'satin'})));return out;};
/** 해파리 수조 — 어두운 물에 빛나는 해파리 */
const jellyTank=()=>{const W=2.6,H=2.0,out=[box(0,H/2,.02,W,H,.04,'#14223f',{finish:'matte'}),paint(rect(0,H/2,W-.12,H-.12),.043,'#22356b'),paint(oval(.95,.72,.1,1.05,26),.0436,'#2f4a92'),paint(oval(.55,.4,.05,1.1,24),.0442,'#4464b8')];
 for(const [x,y,s,m,n]of [[-.62,1.32,.34,'#f3a3d3','#fbe0f2'],[.42,1.42,.42,'#9fb8ff','#e3ebff'],[-.1,.82,.28,'#ffc6a0','#fff0e3'],[.86,.78,.3,'#d3a3f3','#f3e3ff'],[-.92,.66,.2,'#9fe0ff','#e6f8ff']])out.push(ext('z',[...arc(x,y,s*.5,0,180,12).map(([a,b])=>[a,R(y+(b-y)*1.1)]),[R(x-s*.36),R(y-s*.1)],[R(x-s*.18),R(y-.02*s)],[x,R(y-s*.1)],[R(x+s*.18),R(y-.02*s)],[R(x+s*.36),R(y-s*.1)]],.05,m,{at:.08,finish:'glow',bevel:.012}),paint(arc(x,y+s*.08,s*.28,20,160,8).concat(arc(x,y+s*.08,s*.2,160,20,8)),.107,n),...[-.3,-.1,.1,.3].map((t,k)=>tube(Array.from({length:6},(_,i)=>[R(x+t*s+Math.sin(i*1.3+k)*s*.07),R(y-s*.05-i*s*.24*(k%2?1.15:.9)),.08]),R(s*.024),k%2?n:m,{finish:'glow',radial:5,bend:.03})));
 out.push(pierced('z',rect(0,H/2,W,H),[roundRect(W-.18,H-.18,.3,0,H/2)],.06,'#2b3f4d',{at:.13,finish:'satin'}));return out;};
/** 손으로 만져 보는 얕은 물통 — 불가사리와 조개. 아이 허리 높이 */
const touchPool=()=>[ext('y',oval(.92,.6,0,0,28),.46,'#3f7f9a',{at:.23,finish:'satin'}),...[.12,.34].map((y,i)=>ext('y',oval(.93,.61,0,0,28),.035,i?'#f6d36a':'#5fa9c4',{at:y,finish:'satin'})),pierced('y',oval(.98,.66,0,0,28),[oval(.84,.52,0,0,26)],.07,'#e9e3d3',{at:.49,finish:'satin',bevel:.012}),ext('y',oval(.85,.53,0,0,26),.012,'#7fd0de',{at:.462,finish:'gloss'}),
 ...[[-.45,.1,.13,'#f0803c'],[.4,-.18,.11,'#e2574c'],[.1,.22,.1,'#c987d0']].map(([x,z,r,m])=>ext('y',Array.from({length:10},(_,i)=>{const a=i/10*PI*2+x,q=i%2?r*.42:r;return [R(x+Math.sin(a)*q),R(z+Math.cos(a)*q)];}),.03,m,{at:.478,finish:'satin'})),...[[-.12,-.2,.11],[.62,.12,.09],[-.66,-.14,.08],[.24,-.02,.06]].map(([x,z,r],i)=>ball(x,.475,z,r,R(r*.5),R(r*.8),i%2?'#8f9a94':'#a9a089',{finish:'stone'}))];

// ── 천체투영관 ──
const SEVEN=[[0,0],[.42,.1],[.72,.02],[1.02,-.08],[1.08,-.42],[1.52,-.46],[1.6,-.1]],ORION=[[0,.0],[.5,.08],[.36,-.5],[.24,-.54],[.12,-.58],[.02,-1.08],[.56,-1.02]],CASS=[[0,0],[.26,-.26],[.5,.02],[.78,-.22],[1.0,.12]];
/** 별자리 — 잇는 선과 별. links 는 점 번호의 쌍 */
const constellation=(pts,links,x,y,k,z,m='#ffe9a8')=>{const at=pts.map(([a,b])=>[R(x+a*k),R(y+b*k),z]);return [...links.map(([i,j])=>tube([at[i],at[j]],.006,'#8fb0f0',{finish:'glow',radial:5})),...at.map(([a,b],i)=>star(a,b,i%3?.045:.062,R(z+.006),m,{t:.006},.4))];};
/** 돔 안쪽의 밤하늘 — 위가 둥근 벽 판. 별은 어두운 판에 낸 구멍으로 비친다 */
const nightDome=(W,H,seed,extra)=>{const shape=[[W/2,0],...Array.from({length:19},(_,i)=>{const a=i/18*PI;return [R(Math.cos(a)*W/2),R(H*.42+Math.pow(Math.sin(a),.62)*H*.58)];}),[-W/2,0]],holes=[];let s=seed;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;holes.length<54&&i<400;i++){const x=(rnd()-.5)*(W-.4),y=.3+rnd()*(H-.55),q=.011+rnd()*.016;if(y>H*.42+Math.pow(Math.max(0,1-(2*x/W)**2),.31)*H*.58-.16||holes.some(h=>Math.hypot(h[0][0]-x,h[0][1]-y)<.12))continue;holes.push([[R(x),R(y+q*1.5)],[R(x+q),R(y)],[R(x),R(y-q*1.5)],[R(x-q),R(y)]]);}
 return [ext('z',shape,.02,'#3f4a5f',{at:.01,finish:'satin'}),ext('z',grow(shape,-.03).map(([a,b])=>[a,Math.max(.02,b)]),.002,'#fdf6d8',{at:.0215,finish:'glow'}),pierced('z',grow(shape,-.05).map(([a,b])=>[a,R(Math.max(.05,b))]),holes,.0015,'#16224a',{at:.0235}),...extra];};
const planet=(x,y,r,z,m,n)=>[paint(oval(r,r,x,y,22),z,m),paint(arc(x,y,r*.96,200,340,10).concat(arc(x,y+r*.35,r*1.02,320,220,8)),R(z+.0008),n)];
const saturn=(x,y,r)=>[paint(oval(r*1.8,r*.42,x,y,26).map(([a,b])=>[x+(a-x)*.94-(b-y)*.34,y+(a-x)*.34+(b-y)*.94]),.0252,'#f3e0b8'),paint(oval(r*1.42,r*.3,x,y,26).map(([a,b])=>[x+(a-x)*.94-(b-y)*.34,y+(a-x)*.34+(b-y)*.94]),.0256,'#16224a'),...planet(x,y,r,.026,'#e6b870','#c98f4a')];
const domeBack=()=>nightDome(5.7,2.86,5,[paint([[-2.68,.1],[2.68,.1],[2.68,.42],[2.0,.5],[1.3,.4],[.3,.52],[-.8,.4],[-1.7,.55],[-2.68,.42]],.0256,'#0c1430'),...constellation(CASS,[[0,1],[1,2],[2,3],[3,4]],-2.45,1.62,.66,.03)]);
const domeSide=()=>nightDome(5.4,2.36,17,[paint([[-2.55,.1],[2.55,.1],[2.55,.46],[1.6,.4],[.5,.56],[-.6,.42],[-1.7,.5],[-2.55,.38]],.0256,'#0c1430'),...constellation(SEVEN,[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]],-1.75,1.86,.85,.03),...constellation(ORION,[[0,1],[0,4],[1,2],[2,3],[3,4],[4,5],[2,6]],.95,1.88,.88,.03),paint([...arc(-1.6,.92,.24,60,300,16),...arc(-1.475,.92,.195,292,68,12)],.027,'#fff3c9'),...saturn(.25,1.18,.18)]);
/** 별 투영기 — 별구멍이 빛나는 공 두 개를 틀에 물린 검은 기계 */
const starBall=()=>{const B='#23272e',dots=(cx,cy,r,n,f)=>Array.from({length:n},(_,i)=>{const u=1-2*(i+.5)/n,t=i*2.4+f,q=Math.sqrt(1-u*u);return [R(cx+Math.cos(t)*q*r),R(cy+u*r),R(Math.sin(t)*q*r)];});
 return [disc(0,.03,0,.5,.06,'#3a4048',{finish:'satin'}),hoop(0,.066,0,.44,.012,'#7fb0ff',{finish:'glow'}),lathe(0,.06,0,[[0,0],[.26,0],[.2,.1],[.13,.4],[.16,.52],[0,.54]],B,{finish:'satin'}),...[-1,1].map(s=>tube([[0,.62,0],[s*.24,.66,0],[s*.3,.86,0],[s*.3,1.16,0]],.036,'#c3cacd',{finish:'chrome',bend:.1})),cyl(0,1.12,0,.16,.42,B,{rotate:[0,0,HALF],finish:'satin'}),...[-.12,0,.12].map(x=>hoop(0,0,0,.17,.01,GOLD)).map((p,i)=>({...p,position:[R(-.12+i*.12),1.12,0],rotate:[0,0,HALF]})),
  ...[-1,1].flatMap(s=>[ball(s*.44,1.12,0,.29,.29,.29,B,{finish:'gloss'}),...dots(R(s*.44),1.12,.286,16,s).filter(([x,,z])=>x*s>.2).map(([x,y,z],i)=>ball(x,y,z,.022,.022,.022,i%3?'#fff6d8':'#9fd0ff',{finish:'glow',segments:[8,6]}))])];};
/** 뒤로 젖힌 관람 의자 */
const domeSeat=()=>[side(0,.12,.02,.1,.24,.4,'#3a4048',{finish:'satin'}),flat(0,.02,.02,.42,.04,.52,'#3a4048',{finish:'satin'}),box(0,.26,.04,.56,.06,.56,'#2f3540',{finish:'satin',cornerRadius:.02}),surface(soft(0,.36,.08,.54,.16,.56,'#4a5f8f',{radius:.05,round:2,finish:'fabric'})),soft(0,.72,-.34,.54,.78,.14,'#4a5f8f',{radius:.05,round:2,finish:'fabric',rotate:[-.56,0,0]}),soft(0,1.0,-.475,.34,.2,.1,'#6f86b8',{radius:.04,round:2,finish:'fabric',rotate:[-.56,0,0]}),...[-1,1].flatMap(s=>[box(s*.32,.56,.04,.07,.05,.44,'#2f3540',{finish:'satin',cornerRadius:.02}),side(s*.32,.4,-.02,.05,.3,.08,'#2f3540',{finish:'satin'})])];
/** 자리를 두른 바닥의 별빛 고리 */
const domeRings=()=>[ext('y',oval(1.0,1.0,0,0,40),.005,'#2f3a66',{at:.0025,finish:'rug'}),...[1.0,1.06].map((r,i)=>pierced('y',oval(r+.03,r+.03,0,0,44),[oval(r,r,0,0,44)],.007,i?'#f3d98f':'#8fb0f0',{at:.004})),...Array.from({length:12},(_,i)=>{const a=i/12*PI*2;return ext('y',Array.from({length:8},(_,k)=>{const t=k/8*PI*2+a,q=k%2?.022:.06;return [R(Math.sin(a)*.8+Math.sin(t)*q),R(Math.cos(a)*.8+Math.cos(t)*q)];}),.007,'#ffe9a8',{at:.0045,finish:'glow'});})];

// ── 과학 체험 전시실 ──
/** 플라스마 볼 — 손을 대면 번개가 모이는 큰 유리공 */
const plasma=()=>{const cy=1.08,r=.4,out=[disc(0,.03,0,.38,.06,'#2f3540',{finish:'satin'}),lathe(0,.06,0,[[0,0],[.3,0],[.2,.12],[.15,.5],[.22,.6],[.27,.66],[.25,.68],[0,.68]],'#3f4a6b',{finish:'gloss'}),hoop(0,.7,0,.262,.016,'#ff8fe0',{finish:'glow'}),cyl(0,.86,0,.03,.3,'#23272e'),ball(0,cy,0,.095,.095,.095,'#ffd6f6',{finish:'glow'}),ball(0,cy,0,.13,.13,.13,'#c96fe0',{finish:'glass'})];
 for(let i=0;i<13;i++){const u=1-2*(i+.5)/13,t=i*2.4,q=Math.sqrt(1-u*u),d=[Math.cos(t)*q,u,Math.sin(t)*q],at=(k,j)=>[0,1,2].map(a=>R((a===1?cy:0)+d[a]*r*k+Math.sin(j*3.1+i*1.7+a*2)*.035));out.push(tube([at(.22,0),at(.42,1),at(.6,2),at(.78,3),[0,1,2].map(a=>R((a===1?cy:0)+d[a]*r*.97))],i%3?.0075:.012,i%2?'#ff9fee':'#b79fff',{finish:'glow',radial:5,bend:.01}));}
 out.push(ball(0,cy,0,r,r,r,'#8f7fe8',{finish:'glass',segments:[28,20]}));return out;};
/** 톱니바퀴 — 앞면이 z, n 이의 수. 가운데와 살 사이가 뚫려 있다 */
const gear=(x,y,r,n,z,m,phase=0,hub='#fbf8ef')=>{const out=[],pts=[];for(let i=0;i<n;i++){const a=(i+phase)/n*PI*2,s=PI/n;for(const [q,t]of [[r*.88,-.62],[r*1.04,-.34],[r*1.04,.34],[r*.88,.62]])pts.push([R(x+Math.sin(a+t*s)*q),R(y+Math.cos(a+t*s)*q)]);}
 const holes=r>.3?[0,1,2,3,4].map(i=>oval(r*.17,r*.17,x+Math.sin((i+phase)/5*PI*2)*r*.52,y+Math.cos((i+phase)/5*PI*2)*r*.52,12)):[];out.push(pierced('z',pts,holes,.07,m,{at:z,finish:'gloss',bevel:.006}),cyl(x,y,R(z+.045),R(r*.2),.04,hub,{rotate:[HALF,0,0],finish:'satin'}),cyl(x,y,R(z+.07),R(r*.09),.03,'#5b6670',{rotate:[HALF,0,0],finish:'steel'}));return out;};
const gearWall=()=>[box(0,.95,.03,3.0,1.9,.06,'#eef1ea',{finish:'satin',cornerRadius:.02}),plate(0,.95,.062,2.86,1.76,.004,'#cfe3ea',{finish:'satin'}),...gear(-.85,1.08,.5,16,.12,'#e2574c'),...gear(-.1,.72,.34,11,.12,'#f6c453',.3),...gear(.48,1.12,.38,12,.12,'#4f9ad0',.12),...gear(1.08,.68,.42,14,.12,'#5fb37a',.4),...gear(.04,1.48,.24,8,.12,'#8e7cc3',.2),...gear(1.08,1.42,.22,8,.12,'#ef7f3c',.5),tube([[-.85,1.08,.2],[-.6,1.36,.24]],.02,'silver',{finish:'chrome'}),cyl(-.6,1.36,.3,.034,.12,'#2b3036',{rotate:[HALF,0,0],finish:'rubber'})];
/** 물 탐구대 — 물길과 물레방아, 돌려 올리는 나선 펌프 */
const waterTable=()=>{const out=[...[-1,1].flatMap(s=>[-1,1].map(q=>cyl(R(s*.92),.22,R(q*.42),.05,.44,'#5b6670',{finish:'satin'}))),ext('y',roundRect(2.3,1.24,.3),.26,'#3f8fb0',{at:.5,finish:'gloss',bevel:.03}),pierced('y',roundRect(2.36,1.3,.32),[roundRect(2.14,1.08,.24)],.06,'#f6f3ea',{at:.64,finish:'satin',bevel:.012}),ext('y',roundRect(2.15,1.09,.24),.012,'#7fd3e6',{at:.6,finish:'gloss'})];
 out.push(ext('y',smooth([[-.95,-.3],[-.4,-.42],[.1,-.2],[.6,-.34],[1.0,-.2],[.95,-.02],[.55,-.1],[.1,.04],[-.4,-.16],[-.95,-.06]],4),.02,'#c3ecf3',{at:.612,finish:'gloss'}));
 const wheel=(x,z,r,m)=>[...[-1,1].map(s=>plate(x,R(.72+r*.6),R(z+s*.1),.05,R(.3+r),.03,'#c9a273',{finish:'wood'})),cyl(x,R(.7+r),z,.02,.24,'#5b6670',{rotate:[HALF,0,0]}),...[-.07,.07].map(d=>{const h=hoop(0,0,0,r,.014,m,{finish:'gloss'});return {...h,position:[x,R(.7+r),R(z+d)],rotate:[HALF,0,0]};}),...Array.from({length:8},(_,i)=>{const a=i/8*PI*2;return {...plate(0,0,0,.02,R(r*.5),.14,m,{finish:'gloss'}),position:[R(x+Math.sin(a)*r*.8),R(.7+r+Math.cos(a)*r*.8),z],rotate:[0,0,R(-a)]};})];
 out.push(...wheel(-.3,-.12,.26,'#e2574c'),...wheel(.42,.22,.19,'#f6c453'));const a0=[.98,.62,.36],a1=[.72,1.22,-.28];out.push(tube([a0,a1],.05,'#cfe8ee',{finish:'glass'}),tube(Array.from({length:33},(_,i)=>{const t=i/32,q=i*.85;return [0,1,2].map(k=>R(a0[k]+(a1[k]-a0[k])*t+[Math.cos(q),Math.sin(q)*.4,Math.sin(q)][k]*.045));}),.012,'#4f9ad0',{finish:'gloss',radial:5}),ball(...a1,.05,.05,.05,'#e2574c',{finish:'gloss'}),box(.62,1.1,-.34,.3,.03,.12,'#c9a273',{finish:'wood'}),tube([[.5,1.1,-.34],[.44,1.06,-.32],[.42,.64,-.3]],.022,'#8fdcec',{finish:'glow',bend:.05}));
 for(const [x,z,m]of [[-.8,.28,'#f6c453'],[-.55,.38,'#5fb37a'],[.0,.36,'#e88aa8']])out.push(ext('y',[[x-.1,z],[x-.04,z-.05],[x+.1,z-.04],[x+.13,z],[x+.1,z+.04],[x-.04,z+.05]].map(p=>p.map(R)),.05,m,{at:.63,finish:'gloss'}),ext('z',[[x,.66],[x,.8],[x+.09,.68]].map(p=>p.map(R)),.006,'#fbf8ef',{at:z}));return out;};
/** 태양계 모형 — 해 둘레로 굽은 팔에 달린 행성 */
const orrery=()=>{const out=[disc(0,.03,0,.42,.06,'#5b4636',{finish:'wood'}),lathe(0,.06,0,[[0,0],[.16,0],[.06,.08],[.05,.7],[.08,.76],[0,.78]],GOLD,{finish:'steel'}),ball(0,1.05,0,.21,.21,.21,'#ffc24a',{finish:'glow'}),cyl(0,.84,0,.03,.1,GOLD,{finish:'steel'})];
 for(const [i,[r,a,s,m]]of [[.36,40,.045,'#c9a58a'],[.5,150,.065,'#e8c98a'],[.64,265,.07,'#4f8fd0'],[.78,330,.055,'#d9653f'],[.96,95,.125,'#e0b285'],[1.12,205,.105,'#e9d6a3']].entries()){const t=a*PI/180,x=R(Math.sin(t)*r),z=R(Math.cos(t)*r),y=R(.72-i*.045);out.push(tube([[0,y,0],[x,y,z],[x,1.02,z]],.009,GOLD,{finish:'steel',bend:.05}),ball(x,1.05,z,s,s,s,m,{finish:'gloss'}));if(i===5)out.push({...ring(x,1.05,z,.19,.006,'#f3e6c4',{finish:'satin'}),rotate:[1.25,.2,0]});if(i===2)out.push(ball(R(x+.1),1.09,z,.022,.022,.022,'#e3e6e8'));}return out;};

// ── 전시장 ──
const ALU='#c3cbd0';
/** 사각 트러스 — 네 줄기와 지그재그 살. from 에서 to 까지 */
const truss=(from,to,t=.24,step=.42)=>{const d=[0,1,2].map(i=>to[i]-from[i]),L=Math.hypot(...d),along=d.map(v=>v/L),up=Math.abs(along[1])>.9,A=up?[1,0,0]:[0,1,0],B=Math.abs(along[2])>.9?[1,0,0]:[0,0,1],h=t/2,c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([p,q])=>[0,1,2].map(i=>(A[i]*p+B[i]*q)*h)),n=Math.max(1,Math.round(L/step)),out=c.map(o=>tube([from.map((v,i)=>R(v+o[i])),to.map((v,i)=>R(v+o[i]))],.016,ALU,{finish:'steel',radial:6}));
 for(let k=0;k<4;k++)out.push(tube(Array.from({length:n+1},(_,j)=>from.map((v,i)=>R(v+d[i]*j/n+c[(k+j%2)%4][i]))),.008,ALU,{finish:'steel',radial:5,bend:.01}));return out;};
const spot=(x,y,z,m='#fff3cf',tilt=.5)=>[box(x,R(y-.03),z,.05,.06,.05,'#2b3036'),{...cyl(x,R(y-.13),R(z+.03),.06,.18,'#2b3036',{finish:'satin'}),rotate:[-tilt,0,0]},{...cyl(x,R(y-.22),R(z+.075),.054,.01,m,{finish:'glow'}),rotate:[-tilt,0,0]}];
/** 조명 트러스 문 — 화면을 거는 부스 뒷틀. 윗줄에 조명 여섯 */
const boothTruss=()=>[...[-2.3,2.3].flatMap(x=>[flat(x,.012,.14,.44,.024,.36,'#8f9aa0',{finish:'steel'}),...truss([x,.02,.14],[x,2.62,.14])]),...truss([-2.42,2.74,.14],[2.42,2.74,.14]),...[-1.9,-1.14,-.38,.38,1.14,1.9].flatMap((x,i)=>spot(x,2.6,.2,i%2?'#bfe3ff':'#fff3cf')),plate(0,1.33,.05,4.3,2.5,.05,'#22324a',{finish:'satin'}),...[0,1,2].map(i=>paint([[-2.1+i*.2,.1],[-1.86+i*.2,.1],[-1.1+i*.2,2.5],[-1.34+i*.2,2.5]],.078+i*.0006,['#2f7fd0','#3fa9d9','#6fd0d9'][i]))];
/** 회전대 위의 로봇 팔 — 둥근 진열대에 빛 고리 */
const turntable=()=>{const O='#ef8a2e',D='#2f3840',lk=(a,b,r,m)=>tube([a,b],r,m,{finish:'gloss'});return [cyl(0,.03,0,.78,.06,'#2f3840',{finish:'satin'}),cyl(0,.32,0,.72,.52,'#f3f5f5',{finish:'gloss'}),hoop(0,.5,0,.725,.016,'#6fd0ff',{finish:'glow'}),hoop(0,.12,0,.725,.012,'#6fd0ff',{finish:'glow'}),disc(0,.6,0,.74,.05,'#dfe5e7',{finish:'steel'}),disc(0,.628,0,.5,.012,'#c3cbd0',{finish:'steel'}),
 cyl(0,.7,0,.24,.14,D,{finish:'satin'}),lathe(0,.76,0,[[0,0],[.2,0],[.18,.16],[.13,.24],[0,.25]],O,{finish:'gloss'}),cyl(0,1.02,0,.13,.28,D,{rotate:[HALF,0,0],finish:'satin'}),lk([0,1.02,0],[-.3,1.62,0],.085,O),cyl(-.3,1.62,0,.115,.26,D,{rotate:[HALF,0,0],finish:'satin'}),lk([-.3,1.62,0],[.34,1.76,0],.07,O),cyl(.36,1.765,0,.085,.2,D,{rotate:[HALF,0,0],finish:'satin'}),lk([.36,1.765,0],[.5,1.42,0],.05,O),cyl(.5,1.4,0,.06,.06,D,{finish:'satin'}),...[-1,1].map(s=>box(R(.5+s*.05),1.31,0,.025,.13,.05,'#aeb8bd',{finish:'steel'})),box(.5,1.215,0,.13,.1,.13,'#6fd0ff',{finish:'glow',cornerRadius:.012}),tube([[-.12,.86,.12],[-.3,1.2,.16],[-.36,1.6,.14]],.018,'#2b3036',{finish:'rubber',bend:.1})];};
/** 조립식 전시 부스 한 칸 — 알루미늄 기둥과 흰 벽, 이마판과 포스터 */
const shellBooth=()=>{const W=2.9,D=1.5,H=2.42,out=[];for(const x of [-W/2,0,W/2])out.push(cyl(x,H/2,R(-D/2),.022,H,ALU,{finish:'steel'}));for(const x of [-W/2,W/2])out.push(cyl(x,H/2,R(D/2),.022,H,ALU,{finish:'steel'}));
 out.push(plate(0,1.22,R(-D/2),W,2.36,.02,'#f7f8f6',{finish:'satin'}),...[-1,1].map(s=>side(R(s*W/2),1.22,-.3,.02,2.36,R(D-.6),'#f7f8f6',{finish:'satin'})),plate(0,2.26,R(D/2),W,.3,.03,'#2f7fd0',{finish:'satin'}),plate(-.85,2.26,R(D/2+.017),.7,.09,.004,'#ffffff',{finish:'glow'}),star(1.1,2.26,.09,R(D/2+.02),'#ffd76a',{t:.004}),flat(0,.004,0,W,.008,D,'#8fb8dd',{finish:'rug'}));
 for(const [x,m,n]of [[-.95,'#e2697f','#fbe3e6'],[0,'#3f8fb0','#dff0f5'],[.95,'#f0a83c','#fdf0d6']]){const z=R(-D/2+.014);out.push(plate(x,1.42,z,.72,1.02,.006,n,{finish:'satin'}),paint(oval(.2,.2,x,1.6,18),R(z+.006),m),paint(rect(x,1.24,.5,.05),R(z+.006),m),...[1.14,1.06].map(y=>paint(rect(x-.05,y,.4,.024),R(z+.006),'#8f9aa0')));}
 out.push(box(.5,.5,.12,1.1,1.0,.42,'#ffffff',{finish:'satin',cornerRadius:.015}),plate(.5,.52,.333,.9,.6,.006,'#3f8fb0',{finish:'satin'}),slab(.5,1.02,.12,1.18,.035,.5,'#c9d3d8',{finish:'satin'}),...[[.16,'#e2697f'],[.38,'#3f8fb0'],[.6,'#f0a83c']].map(([x,m])=>box(x,1.05,.12,.17,.03,.23,m,{finish:'card'})),box(.86,1.13,.1,.16,.18,.16,'#f0b23a',{cornerRadius:.03}),...spot(-.7,2.34,-.35),...spot(.7,2.34,-.35));return out;};
/** 등록대 — 명찰 인쇄기 두 대와 끈이 달린 명찰을 펼쳐 놓은 긴 접수대 */
const LAN=['#2f7fd0','#ef8a2e','#5fb37a'];
const regCounter=()=>{const W=3.6,out=[box(0,.5,0,R(W-.1),1.0,.62,'#f6f8f8',{finish:'satin',cornerRadius:.02}),ext('z',[[-1.7,.08],[1.7,.08],[1.7,.46],[.9,.6],[0,.4],[-.8,.62],[-1.7,.5]],.012,'#2f7fd0',{at:.316,finish:'satin'}),ext('z',[[-1.7,.08],[1.7,.08],[1.7,.3],[.8,.42],[-.1,.24],[-.9,.42],[-1.7,.34]],.014,'#6fc6e6',{at:.319,finish:'satin'}),surface(slab(0,1.02,0,W,.04,.76,'#e9edee',{r:.03,finish:'satin'}))];
 for(const x of [-1.25,1.25])out.push(box(x,1.14,-.12,.26,.2,.3,'#3a4550',{finish:'satin',cornerRadius:.025}),box(x,1.245,-.14,.2,.012,.2,'#2b333c'),flat(x,1.09,.09,.12,.006,.14,'#ffffff'),flat(x,1.0945,.06,.12,.003,.04,'#2f7fd0'),box(R(x+.09),1.2,.035,.03,.02,.006,'#5fd08a',{finish:'glow'}));
 for(let c=0;c<6;c++)for(let r=0;r<2;r++){const x=R(-.72+c*.2),z=R(-.02+r*.2),m=LAN[Math.floor(c/2)];out.push(flat(x,1.045,z,.1,.006,.13,'#ffffff'),flat(x,1.0495,R(z-.04),.1,.003,.035,m));if(r===0)out.push(tube([[R(x-.03),1.048,R(z-.07)],[R(x-.05),1.048,-.3],[R(x+.05),1.048,-.3],[R(x+.03),1.048,R(z-.07)]],.008,m,{finish:'fabric',radial:5,bend:.03}));}
 return out;};
/** 행사 배경 벽 — 겹친 물결과 알림 막대 */
const eventWall=()=>{const W=3.8,H=2.1,wave=(y0,a,k,z,m)=>paint([[W/2-.03,.03],[-W/2+.03,.03],...Array.from({length:25},(_,i)=>{const x=-W/2+.03+i*(W-.06)/24;return [x,y0+Math.sin(x*k+y0*3)*a];})],z,m);return [box(0,H/2,.02,W,H,.04,ALU,{finish:'steel'}),plate(0,H/2,.041,W-.06,H-.06,.004,'#22406e',{finish:'glow'}),wave(1.25,.2,1.5,.0455,'#2f6fb8'),wave(.92,.17,1.9,.0465,'#3fa0d6'),wave(.55,.12,2.3,.0475,'#7fd0e6'),paint(rect(-.75,1.72,1.7,.17),.0485,'#ffffff'),paint(rect(-.98,1.48,1.24,.08),.0485,'#bfe0f5'),...[[1.0,1.5,.34,'#ef8a2e'],[1.36,1.24,.2,'#ffd76a'],[.72,1.16,.14,'#fbf8ef']].map(([x,y,r,m],i)=>paint(oval(r,r,x,y,24),R(.0485+i*.0006),m)),...[-1.55,-1.15,-.75].map((x,i)=>paint(oval(.13,.13,x,.3,18),.0485,['#ffffff','#ffd76a','#ffffff'][i]))];};
/** 색색의 명찰 끈을 건 거치대 */
const lanyardRack=()=>{const out=[disc(0,.02,0,.28,.04,'#4a5358',{finish:'paint'}),cyl(0,.85,0,.02,1.66,'silver',{finish:'chrome'}),...[-1,1].map(s=>tube([[-.46,1.62,R(s*.0)],[.46,1.62,0]],.014,'silver',{finish:'chrome'})).slice(0,1)];for(let i=0;i<9;i++){const x=R(-.42+i*.105),m=LAN[Math.floor(i/3)],z=.015;out.push(tube([[R(x-.018),1.64,z],[R(x-.03),1.05,.03],[x,.98,.035],[R(x+.03),1.05,.03],[R(x+.018),1.64,z]],.011,m,{finish:'fabric',radial:5,bend:.02}),plate(x,.89,.035,.086,.13,.006,'#ffffff'),plate(x,.935,.039,.086,.035,.003,m));}return out;};
/** 전시장으로 들어가는 문 — 안쪽에 줄지은 부스와 매단 현수막이 보인다 */
const hallGate=()=>{const W=3.0,H=2.3,out=[plate(0,H/2,.012,W,H,.02,'#dfe9ef',{finish:'glow'}),paint([[-1.4,0],[1.4,0],[.42,1.0],[-.42,1.0]],.024,'#7f8fa3'),paint([[-1.4,2.2],[1.4,2.2],[.42,1.5],[-.42,1.5]],.0244,'#c3d0d9'),paint([[-.2,0],[.2,0],[.09,1.0],[-.09,1.0]],.0252,'#e2574c')];
 for(const s of [-1,1])for(const [k,[a,b,lo,hi,m]]of [[.98,1.42,.22,1.75,'#3f8fd0'],[.7,.98,.5,1.58,'#f0a83c'],[.52,.7,.72,1.46,'#5fb37a']].entries()){const z=R(.03-k*.0016);out.push(paint([[s*a,lo+.18+k*.03],[s*b,lo-.05],[s*b,hi],[s*a,hi-.1]],z,'#f7f8f6'),paint([[s*a,hi-.1],[s*b,hi],[s*b,hi-.24],[s*a,hi-.27]],R(z+.0006),m),paint([[s*(a+.05),lo+.5],[s*(b-.07),lo+.42],[s*(b-.07),hi-.4],[s*(a+.05),hi-.4]],R(z+.0006),k%2?'#e88aa8':'#8fc3e3'));}
 for(const [x,y,w,h,m]of [[-.5,1.72,.26,.42,'#2f7fd0'],[.0,1.78,.3,.44,'#ef8a2e'],[.5,1.72,.26,.42,'#5fb37a']])out.push(paint(rect(x,y,w,h),.034,m),paint(oval(w*.24,w*.24,x,y+.06,14),.0346,'#fbf8ef'),paint(rect(x,y-.11,w*.6,.03),.0346,'#fbf8ef'));
 for(const [x,y,h,m]of [[-.3,.5,.42,'#5b6f86'],[-.12,.62,.34,'#a5604a'],[.26,.56,.38,'#4f7f6a'],[.5,.3,.56,'#7a6a8a']])out.push(paint([[x-h*.13,y],[x+h*.13,y],[x+h*.15,y+h*.76],[x-h*.15,y+h*.76]],.036,m),paint(oval(h*.1,h*.12,x,y+h*.88,12),.0364,'#e2bea3'));
 out.push(pierced('z',rect(0,H/2,W,H),[rect(0,1.02,W-.24,1.94)],.09,'#3a4a5c',{at:.075,finish:'satin'}),plate(0,2.15,.122,1.5,.13,.006,'#ffffff',{finish:'glow'}),ext('z',[[1.0,2.15],[1.16,2.24],[1.16,2.18],[1.32,2.18],[1.32,2.12],[1.16,2.12],[1.16,2.06]],.006,'#ffd76a',{at:.122,finish:'glow'}));return out;};

export const OBJECTS=[
 // 야외 수영장
 thing('resort-pool','바닥 높이의 리조트 수영장','rug',MAT,'HT SF TP','야외 수영장|워터파크|키즈풀','돌 테두리를 두르고 물이 바닥과 같은 높이인 자유 곡선 수영장',pool()),
 thing('pool-ladder','수영장 손잡이 사다리','decor',FIX,'HT SF TP','야외 수영장|실내 수영장|워터파크','물가에 세운 스테인리스 손잡이와 발판',poolLadder()),
 thing('pool-sunbeds','파라솔을 편 선베드 두 개','bed',BED,'HT SF TP RS','야외 수영장|풀 테라스|해변','등받이를 세운 나무 선베드 두 개와 파라솔, 코코넛 음료가 놓인 작은 탁자',sunbeds()),
 thing('pool-guard-chair','수상 안전요원 의자','chair',SEAT,'HT SF TP','야외 수영장|실내 수영장|워터파크','구명환을 건 흰 사다리 의자와 붉은 우산',guardChair()),
 thing('pool-palm','야자수','plant',DECO,'HT TP RT SV','야외 수영장|리조트|테마파크','바닥 높이로 심은 야자수',palm()),
 thing('pool-flamingo','홍학 튜브','decor',DECO,'HT TP','야외 수영장|키즈풀|워터파크','물에 띄우는 분홍 홍학 모양 튜브',flamingo()),
 thing('pool-slat-wall','나무 살 뒷판','partition',FIX,'HT TP FB','야외 수영장|테라스|바','수건과 음료 자리를 가리는 나무 살 벽',poolWall()),
 thing('pool-awning','청록 줄무늬 차양','decor',DECO,'HT TP FB','야외 수영장|테라스|매점','청록과 흰 줄무늬 천 차양',awning(2.05,.62,'#4db3b8','#fbf8ef')),
 // 카지노
 thing('casino-roulette','룰렛 테이블','table',TABLE,'HT','카지노|게임장','돌아가는 바퀴와 붉고 검은 베팅 칸, 쌓인 칩이 놓인 룰렛 테이블',roulette()),
 thing('casino-card-table','카드 게임 테이블','table',TABLE,'HT','카지노|게임장','초록 천 위에 카드와 칩을 놓은 반달 모양 블랙잭 테이블',cardTable()),
 thing('casino-slots','슬롯머신 세 대','decor',FIX,'HT','카지노|게임장','그림 세 칸이 돌아가고 머리 간판이 빛나는 슬롯머신 세 대',slots()),
 thing('casino-suits','카드 무늬 네온 간판','decor',FIX,'HT','카지노|게임장','스페이드 · 하트 · 클로버 · 다이아몬드가 빛나는 벽 간판',suitSign()),
 thing('casino-rug','마름모 무늬의 붉은 깔개','rug',MAT,'HT','카지노|연회장|라운지','금빛 테두리와 마름모 무늬가 있는 붉은 깔개',casinoRug()),
 // 호텔 현관
 thing('porch-gate','별 다섯 지붕의 호텔 회전문','decor',FIX,'HT','현관|발렛|호텔 입구','돌기둥 사이에 청동 틀 회전문이 서고 지붕에 금빛 별 다섯을 세운 호텔 정문',porchGate()),
 thing('porch-window-wall','로비가 비치는 호텔 앞벽','decor',FIX,'HT','현관|발렛|호텔 입구','불 켠 로비와 안내대가 비치는 큰 창이 있는 돌벽',porchSide(true)),
 thing('porch-stone-wall','호텔 앞 돌벽','decor',FIX,'HT','현관|발렛|호텔 입구','화면을 다는 돌벽',porchSide(false)),
 thing('porch-carpet','레드 카펫','rug',MAT,'HT VN TP','현관|시상식|행사장 입구','금빛 테두리를 두른 붉은 깔개',redCarpet(1.6,.8)),
 thing('porch-lane','현관 앞 승하차 차로','rug',MAT,'HT','현관|발렛|호텔 입구','노란 테를 두른 승하차 자리와 진행 화살표가 그려진 차로',porchLane()),
 thing('porch-topiary','둥근 나무 화분','plant',DECO,'HT RT FB','현관|테라스|호텔 입구','공 모양으로 다듬은 나무가 심긴 화분',planterBall()),
 thing('porch-car','검은 의전 승용차','decor',FIX,'HT RT SV','현관|발렛|주차장','특정 제조사 모델이 아닌 검은색 대형 승용차',car({kind:'sedan',color:'#2a3037',light:true})),
 // 스파
 thing('spa-bath','꽃잎을 띄운 욕조','decor',FIX,'HT SF SV','스파|트리트먼트룸|스위트','꽃잎이 뜬 물과 초 · 찻잔을 올린 나무 받침, 금빛 수전이 있는 타원 욕조',spaBath()),
 thing('spa-bed','스파 관리 침대','bed',BED,'HT SF SV MD','스파|트리트먼트룸|산모 관리실','얼굴 받침과 말아 둔 수건이 든 선반이 있는 나무 관리 침대',spaBed()),
 thing('spa-cover','누운 손님을 덮는 큰 수건','decor',DECO,'HT SF SV MD','스파|트리트먼트룸','관리받는 손님의 몸을 덮는 흰 수건',spaCover()),
 thing('spa-candles','초와 조약돌','decor',DECO,'HT SF SV','스파|트리트먼트룸','돌 접시에 놓인 굵은 초와 쌓은 조약돌',spaCandles()),
 thing('spa-bamboo','대나무 화단','plant',DECO,'HT SF FB','스파|트리트먼트룸|로비','긴 화분에 심은 대나무 아홉 그루',bamboo()),
 thing('spa-robes','벽에 건 목욕 가운','decor',DECO,'HT SF','스파|트리트먼트룸|탈의실','벽 고리에 건 가운 두 벌과 그 아래 슬리퍼',robes()),
 thing('spa-pebbles','자갈길과 디딤돌','rug',MAT,'HT SF','스파|트리트먼트룸','흰 자갈 위에 디딤돌을 놓은 길',pebbles(.9,3.3)),
 thing('spa-tea-bar','스파 다과대','cabinet',STORE,'HT SF SV','스파|트리트먼트룸|라운지','차와 물을 올리는 돌 상판의 나무 장',teaBar()),
 // 비즈니스 센터
 thing('biz-world-clocks','세계 시각 벽시계','decor',FIX,'HT OF','비즈니스 센터|프런트|라운지','네 도시의 시각을 나란히 보여 주는 벽시계 판',worldClocks()),
 thing('biz-carrel','갓등이 있는 칸막이 책상','desk',TABLE,'HT OF','비즈니스 센터|라운지|열람실','나무 칸막이와 따뜻한 갓등이 있는 투숙객용 1인 책상',bizDesk()),
 // 캡슐 객실
 thing('capsule-pods','캡슐 침대 네 칸','bed',BED,'HT PB','캡슐 객실|수면실','둥근 구멍으로 드나드는 두 층 캡슐 침대 네 칸(위층은 지붕을 걷은 모습)',capsules([.0,1,0,.35])),
 thing('capsule-pods-b','캡슐 침대 네 칸 (발을 내린 칸)','bed',BED,'HT PB','캡슐 객실|수면실','발을 내려 자는 칸이 섞인 두 층 캡슐 침대 네 칸(위층은 지붕을 걷은 모습)',capsules([1,.4,0,0])),
 thing('capsule-ladder','캡슐 사다리','decor',FIX,'HT PB','캡슐 객실|수면실','위층 캡슐로 오르는 나무 발판 사다리',capsuleLadder()),
 thing('capsule-lockers','번호 라커와 슬리퍼 칸','locker',STORE,'HT PB SF','캡슐 객실|수면실|탈의실','색 문이 달린 라커와 슬리퍼를 넣는 아래 칸',capsuleLockers()),
 // 글램핑 · 오토캠핑
 thing('glamp-door','숲이 보이는 천막 출입구','decor',FIX,'HT','글램핑|캠핑장|텐트','양쪽으로 걷어 묶은 천 사이로 숲과 호수가 보이는 천막 출입구',tentDoor()),
 thing('glamp-eave','천막 지붕 자락 (뒤)','decor',FIX,'HT','글램핑|텐트','서까래 위로 기울어 오르는 천막 지붕 자락과 알전구 줄',tentEave(6.7)),
 thing('glamp-eave-side','천막 지붕 자락 (옆)','decor',FIX,'HT','글램핑|텐트','서까래 위로 기울어 오르는 천막 지붕 자락과 알전구 줄',tentEave(5.0)),
 thing('glamp-pole','천막 가운데 기둥','decor',FIX,'HT','글램핑|텐트','밧줄을 감고 등불을 건 천막 기둥',tentPole()),
 thing('glamp-bed','통나무 침대','bed',BED,'HT','글램핑|펜션|산장','통나무 틀에 두툼한 담요를 덮은 침대',glampBed()),
 thing('glamp-stove','장작 난로','decor',FIX,'HT RS','글램핑|펜션|산장','불이 타는 장작 난로와 연통, 쌓아 둔 장작',woodStove()),
 thing('glamp-rug','무늬를 짜 넣은 깔개','rug',MAT,'HT RS FB','글램핑|펜션|카페','마름모 무늬와 술이 있는 직조 깔개',kilim(2.7,1.7)),
 thing('glamp-lanterns','바닥에 둔 등불 셋','decor',DECO,'HT RS','글램핑|캠핑장|테라스','크기가 다른 캠핑 등불 세 개',lanternSet()),
 thing('camp-tent','문을 연 터널 텐트','decor',FIX,'HT','오토캠핑장|캠핑장','침낭과 등불이 보이게 앞을 연 주황색 터널 텐트',campTent()),
 thing('camp-fire','장작불을 피운 화로','decor',FIX,'HT','오토캠핑장|캠핑장|글램핑','다리 달린 화로에 장작과 불꽃',firePit()),
 thing('camp-chair','캠핑 의자 (카키)','chair',SEAT,'HT','오토캠핑장|캠핑장|글램핑','나무 팔걸이가 달린 접이식 캠핑 의자',campChair('#7f8a5f')),
 thing('camp-chair-rust','캠핑 의자 (벽돌색)','chair',SEAT,'HT','오토캠핑장|캠핑장|글램핑','나무 팔걸이가 달린 접이식 캠핑 의자',campChair('#b5553f')),
 thing('camp-kitchen','캠핑 취사 탁자','table',TABLE,'HT','오토캠핑장|캠핑장','버너와 냄비, 컵을 올린 접이식 탁자와 아이스박스',campKitchen(),{supportSurfaceHeight:.7}),
 thing('camp-pine','전나무','plant',DECO,'HT TP RS','오토캠핑장|캠핑장|공원','바닥 높이로 심은 전나무',pine()),
 // 스키 대여소
 thing('ski-rack','스키를 세워 건 거치대','rack',STORE,'HT','스키 대여소|스키장','색색의 스키 여덟 벌을 세워 건 나무 거치대',skiRack()),
 thing('ski-board-rack','스노보드 거치대','rack',STORE,'HT','스키 대여소|스키장','스노보드 다섯 장을 세워 둔 거치대',boardRack()),
 thing('ski-boot-shelf','스키 부츠 선반','shelf',STORE,'HT','스키 대여소|스키장','크기별로 놓인 스키 부츠 선반',bootShelf()),
 thing('ski-helmets','헬멧과 고글 선반','shelf',STORE,'HT','스키 대여소|스키장','헬멧에 고글을 씌워 올린 벽 선반',helmetWall()),
 thing('ski-window','슬로프가 보이는 창','decor',FIX,'HT','스키 대여소|스키장|휴게실','리프트와 스키어가 보이는 눈 덮인 슬로프 창',slopeWindow()),
 thing('ski-counter','스키 정비 접수대','counter',TABLE,'HT','스키 대여소|스키장','바이스에 물린 스키와 공구가 놓인 대여 접수대',skiCounter()),
 // 퍼레이드
 thing('parade-float','퍼레이드 차 바닥','decor',FIX,'TP','퍼레이드존|야외 공연|축제','물결 치마와 알전구를 두른 퍼레이드 차의 무대 바닥',floatBase()),
 thing('parade-castle','뾰족탑 성 장식','decor',FIX,'TP','퍼레이드존|야외 공연|포토존','탑 세 개와 아치 문이 있는 동화 속 성 장식',castle()),
 thing('parade-unicorn','회전목마 유니콘','decor',FIX,'TP','퍼레이드존|포토존|회전목마','금빛 기둥에 꽂힌 분홍 갈기의 유니콘 장식',unicorn()),
 thing('parade-bunting','만국기를 건 기둥','decor',DECO,'TP SV ED','퍼레이드존|야외 공연|운동장|축제','두 기둥 사이에 색색의 삼각기를 건 장식',bunting()),
 thing('parade-lane','색종이가 흩어진 퍼레이드 길','rug',MAT,'TP','퍼레이드존|축제','색 띠를 두르고 색종이가 흩어진 길',paradeLane()),
 // 전망대
 thing('sky-window','도시가 내려다보이는 통창','decor',FIX,'TP HT OF','전망대|스카이라운지|라운지','강과 다리, 건물 지붕이 발아래로 펼쳐진 높은 층의 통창',skyWindow(5.3,2.3,3)),
 thing('sky-window-b','도시가 내려다보이는 통창 (좁은 면)','decor',FIX,'TP HT OF','전망대|스카이라운지|라운지','강과 다리, 건물 지붕이 발아래로 펼쳐진 높은 층의 통창',skyWindow(3.0,2.3,11)),
 thing('sky-glass-floor','발아래가 보이는 바닥 유리','rug',MAT,'TP','전망대|스카이워크','발밑으로 거리와 지붕이 내려다보이는 바닥 유리',glassFloor()),
 thing('coin-scope','동전 망원경','decor',FIX,'TP HT','전망대|관광지|공원','동전을 넣고 두 눈으로 보는 전망대 망원경',coinScope()),
 // 탐방안내소
 thing('park-relief-map','산 모형 탁자','decor',FIX,'TP PB','탐방안내소|전시실|안내데스크','등고선을 따라 쌓은 산에 탐방로와 봉우리를 표시한 모형 탁자',reliefMap()),
 thing('park-moon-bear','반달가슴곰 표본','decor',FIX,'TP PB ED','탐방안내소|전시실|과학관','가슴에 흰 반달무늬가 있는 곰이 바위와 풀 사이에 선 표본',moonBear()),
 thing('park-log-desk','통나무 안내대','counter',TABLE,'TP HT PB','탐방안내소|산장|펜션','통나무를 쌓아 만든 안내대와 안내서 꽂이',logDesk()),
 thing('park-window','가을 산이 보이는 창','decor',FIX,'TP HT PB','탐방안내소|산장|휴게실','단풍 든 산과 봉우리가 보이는 나무 틀 창',parkWindow()),
 thing('park-hike-gear','등산 장비 벽 판','decor',DECO,'TP HT RT','탐방안내소|산장|아웃도어 매장','배낭과 스틱, 모자, 등산화를 건 벽 판',hikeGear()),
 // 보존과학실
 thing('restore-easel','복원 중인 초상화와 이젤','decor',FIX,'TP','보존과학실|수장고|전시실','반쪽만 닦아 내어 어두운 쪽과 밝은 쪽이 나뉜 초상화를 올린 복원 이젤',restoreEasel()),
 thing('restore-lamp','확대경 조명 팔','decor',FIX,'TP MF','보존과학실|실험실|작업실','둥근 확대경에 불을 켠 이동식 조명 팔',lampArm()),
 thing('restore-fume-arm','국소 배기 팔','decor',FIX,'TP MF ED','보존과학실|실험실|작업실','벽에서 뻗어 나와 약품 냄새를 빨아들이는 굽은 배기 관',fumeArm()),
 thing('restore-bench','유물 보존 작업대','table',TABLE,'TP','보존과학실|실험실','실체 현미경과 조각을 맞추는 청자, 번호를 단 파편이 놓인 작업대',restoreBench()),
 thing('restore-pigments','안료 병 선반','shelf',STORE,'TP ED','보존과학실|미술 실기실|작업실','색색의 안료 병과 자료 상자를 정리한 선반',pigmentShelf()),
 // 아쿠아리움
 thing('aqua-tank','벽 가득한 대형 수조','decor',FIX,'TP','수족관|아쿠아리움','상어와 가오리, 물고기 떼가 헤엄치고 산호와 해초가 자라는 벽면 수조',bigTank()),
 thing('aqua-jelly','해파리 수조','decor',FIX,'TP','수족관|아쿠아리움','어두운 물에 색색의 해파리가 빛나는 벽 수조',jellyTank()),
 thing('aqua-touch-pool','만져 보는 물통','decor',FIX,'TP ED','수족관|아쿠아리움|체험 전시실','불가사리와 조개를 손으로 만져 보는 얕은 물통',touchPool()),
 // 천체투영관
 thing('dome-sky-back','돔 밤하늘 (뒤)','decor',FIX,'TP ED','천체투영관|과학관','별과 별자리가 비친 위가 둥근 돔 안쪽 벽',domeBack()),
 thing('dome-sky-side','돔 밤하늘 (옆)','decor',FIX,'TP ED','천체투영관|과학관','북두칠성과 오리온, 초승달과 고리 행성이 비친 돔 안쪽 벽',domeSide()),
 thing('dome-projector','별 투영기','decor',FIX,'TP ED','천체투영관|과학관','별구멍이 빛나는 공 두 개를 틀에 물린 천체 투영기',starBall()),
 thing('dome-seat','뒤로 젖힌 돔 관람석','chair',SEAT,'TP ED','천체투영관|돔 영상관','누워서 천장을 보도록 뒤로 젖힌 관람 의자',domeSeat()),
 thing('dome-rings','별빛 고리 바닥 무늬','rug',MAT,'TP ED','천체투영관|과학관','투영기를 두른 별과 고리 모양 바닥 무늬',domeRings()),
 // 과학 체험 전시실
 thing('sci-plasma-ball','대형 플라스마 볼','decor',FIX,'TP ED','체험 전시실|과학관','손을 대면 번개가 모이는 보랏빛 유리공',plasma()),
 thing('sci-gear-wall','맞물린 톱니바퀴 벽','decor',FIX,'TP ED','체험 전시실|과학관|어린이실','손잡이를 돌리면 함께 도는 색색의 톱니바퀴 판',gearWall()),
 thing('sci-water-table','물 탐구대','decor',FIX,'TP ED','체험 전시실|과학관|어린이실','물길과 물레방아, 나선 펌프가 있는 물놀이 탐구대',waterTable()),
 thing('sci-orrery','태양계 모형','decor',FIX,'TP ED','체험 전시실|과학관|과학실','해 둘레를 도는 행성을 금빛 팔에 단 모형',orrery()),
 // 전시장
 thing('expo-truss','조명 트러스와 부스 뒷판','partition',FIX,'TP AD OF','전시 부스|행사장|무대','조명 여섯을 단 알루미늄 트러스와 화면을 거는 뒷판',boothTruss()),
 thing('expo-turntable','회전대 위의 로봇 팔','decor',FIX,'TP MF AD','전시 부스|행사장|전시실','빛 고리를 두른 둥근 회전 진열대에 올린 로봇 팔',turntable()),
 thing('expo-shell-booth','조립식 전시 부스','decor',FIX,'TP AD OF','전시 부스|박람회|행사장','알루미늄 기둥에 흰 벽을 끼우고 이마판을 단 조립 부스 한 칸',shellBooth()),
 thing('expo-reg-counter','참관 등록대','reception',TABLE,'TP AD OF','참관 등록|행사장|콘퍼런스','명찰 인쇄기와 끈 달린 명찰을 펼쳐 놓은 긴 접수대',regCounter()),
 thing('expo-event-wall','행사 배경 벽','decor',FIX,'TP AD OF','참관 등록|행사장|콘퍼런스|포토존','물결 무늬와 색 원을 그린 행사 배경 벽',eventWall()),
 thing('expo-lanyards','명찰 끈 거치대','decor',STORE,'TP AD OF','참관 등록|행사장|콘퍼런스','세 가지 색 명찰 끈을 건 거치대',lanyardRack()),
 thing('expo-hall-gate','전시장 입구','decor',FIX,'TP AD','참관 등록|행사장|전시장','줄지은 부스와 매단 현수막이 보이는 전시장 입구',hallGate()),
];
