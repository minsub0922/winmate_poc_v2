// 의자 · 좌석 — 실물처럼 다시 지은 모형(미터 · 바닥 가운데가 원점 · 앞이 +Z). 도구는 furniture-kit.js
//   앉는 사람은 가구가 차지하는 상자의 가운데(x = z = 0)에 앉는다 — 좌판 윗면 위, x ±0.21 · z -0.16 ~ +0.25 안에는 아무것도 두지 않고
//   등받이 앞면은 z -0.16 보다 뒤, 팔걸이 안쪽은 x ±0.225 보다 바깥에 둔다(작게 줄인 사람이 앉는 유아 의자만 등받이가 예전 자리 -0.12 에 있다).
//   모형은 카탈로그의 크기에 맞춰 늘여 그려진다 — 크기를 그대로 맞추고 앞뒤 끝을 ±깊이/2 에 둔다(가운데가 어긋나면 사람이 밀려 앉는다).
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,oval,slab,disc,leg,legs4,castor,wheel,starBase,handle,fronts,pillow,books,leaf,aim,surface} from '../furniture-kit.js';

// ── 이 파일의 부품 ──
const PI=Math.PI,R=n=>Math.round(n*1e4)/1e4;
/** 꺾인 선의 모서리를 굽힘 반경 r 로 둥글린 선(옆모습 · 평면 모양). closed 면 닫힌 다각형의 모든 모서리를 둥글린다 */
const fillet=(pts,r=.04,steps=4,closed=false)=>{
  const n=pts.length,out=[];
  const corner=(a,p,b,rr)=>{const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),t=Math.min(rr,la/2,lb/2),p0=[p[0]+(a[0]-p[0])/la*t,p[1]+(a[1]-p[1])/la*t],p2=[p[0]+(b[0]-p[0])/lb*t,p[1]+(b[1]-p[1])/lb*t];
    for(let k=0;k<=steps;k++){const u=k/steps,q=1-u;out.push([R(q*q*p0[0]+2*q*u*p[0]+u*u*p2[0]),R(q*q*p0[1]+2*q*u*p[1]+u*u*p2[1])]);}};
  if(!closed)out.push(pts[0]);
  for(let i=closed?0:1;i<(closed?n:n-1);i++)corner(pts[(i-1+n)%n],pts[i],pts[(i+1)%n],Array.isArray(r)?r[i]:r);
  if(!closed)out.push(pts[n-1]);
  return out;};
/** 가운데 선을 폭 w 로 부풀린 띠 모양 다각형 — 굽은 합판 · 띠강 · 성형 껍데기의 옆모습. w 는 숫자나 점마다의 배열 */
const ribbon=(line,w)=>{const n=line.length,a=[],b=[];
  for(let i=0;i<n;i++){const p=line[Math.max(0,i-1)],q=line[Math.min(n-1,i+1)],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,h=(Array.isArray(w)?w[i]:w)/2;
    a.push([R(line[i][0]-dy/l*h),R(line[i][1]+dx/l*h)]);b.push([R(line[i][0]+dy/l*h),R(line[i][1]-dx/l*h)]);}
  return [...a,...b.reverse()];};
/** 가운데가 뒤로 들어간 굽은 판(등판). (x, y, z) 는 양 끝 앞면의 가운데, sag 는 가운데가 들어간 깊이 */
const curved=(x,y,z,w,h,t,sag,material='wood',o={})=>({shape:'curvedPanel',position:[x,y,z],size:[w,h,t],curve:-sag,material,...o});
/** 별 받침 — 다리 arms 개(첫 다리가 앞 +Z)와 끝마다 바퀴. radius 는 바퀴 굴대까지의 반지름 */
const star=(radius,{arms=5,hub=.1,material='black',finish='satin',wheel=.026,turn=0,t=.016}={})=>{
  const out=[cyl(0,hub,0,.034,.06,material,{finish})];
  for(let i=0;i<arms;i++){const a=(i/arms*2+turn/180)*PI,x=R(Math.sin(a)*radius),z=R(Math.cos(a)*radius);
    out.push(tube([[0,hub,0],[R(x*.96),wheel*2+.012,R(z*.96)]],t,material,{finish}),...castor(x,z,{r:wheel}));}
  return out;};
/** 닫힌 다각형을 매끈한 곡선으로(점 사이를 k 칸으로 나눈다) — 안장 좌판 같은 자유로운 평면 모양 */
const smooth=(p,k=4)=>{const n=p.length,out=[];
  for(let i=0;i<n;i++){const a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n];
    for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;out.push([0,1].map(m=>R(.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t2+(3*b[m]-a[m]-3*c[m]+d[m])*t3))));}}
  return out;};
/** 볼록 다각형을 d 만큼 안으로 들인 다각형 */
const inset=(p,d)=>{const n=p.length;let area=0;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1];}
  const s=area>0?1:-1,lines=p.map((a,i)=>{const b=p[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return {x:a[0]-s*dy/l*d,y:a[1]+s*dx/l*d,dx,dy};});
  return lines.map((L,i)=>{const P=lines[(i-1+n)%n],u=((L.x-P.x)*L.dy-(L.y-P.y)*L.dx)/(P.dx*L.dy-P.dy*L.dx);return [R(P.x+P.dx*u),R(P.y+P.dy*u)];});};
/** 띠강을 굽혀 만든 닫힌 고리 틀 — 옆모습 [z, y] 의 바깥 꼭짓점 corners · 띠 폭 w · 바깥 모서리 반경 r 을 x 로 t 만큼 민다 */
const loop=(x,corners,w,r,t,material,o={})=>{const outer=fillet(corners,r,5,true),inner=fillet(inset(corners,w),Math.max(.005,r-w),5,true),mid=i=>{const v=outer.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2;},cu=mid(0),cv=mid(1);
  return ext('x',outer,t,material,{at:x,...o,holes:[inner.map(([u,v])=>[R(u-cu),R(v-cv)])]});};
/** 평면이 활처럼 굽은 띠 [x, z] — 감싸는 등받이. 폭 w · 두께 t · 가운데가 들어간 깊이 sag, z 는 앞면의 가운데 */
const bow=(w,t,sag,z=0,n=10)=>{const rad=(w*w/4+sag*sag)/(2*sag),half=Math.asin(w/2/rad)*180/PI;return [...arc(0,z+rad,rad,270-half,270+half,n),...arc(0,z+rad,rad+t,270+half,270-half,n)];};
/** 평면이 U 자인 등 · 팔걸이 한 몸(터브 체어) [x, z] — 뒤는 반원(바깥 반지름 ro · 두께 t), 양 팔은 앞으로 front 까지 곧게 뻗고 끝이 둥글다 */
const tub=(ro,t,front,n=14)=>{const ri=ro-t,c=ro-t/2;return [...arc(0,0,ro,0,-180,n),...arc(-c,front,t/2,180,0,6),...arc(0,0,ri,180,360,n),...arc(c,front,t/2,180,0,6)];};
/** 평면이 렌즈 꼴인 등쿠션 [x, z] — 앞면은 살짝 오목(sag), 뒷면은 둥근 통에 맞게 볼록하다. z 는 앞면의 양 끝, 두께는 끝 t0 · 가운데 t1 */
const lens=(w,sag,t0,t1,z=0,n=10)=>{const h=w/2,rf=(h*h+sag*sag)/(2*sag),sr=t1-t0+sag,rr=(h*h+sr*sr)/(2*sr),af=Math.asin(h/rf)*180/PI,ar=Math.asin(h/rr)*180/PI;
  return [...arc(0,z-sag+rf,rf,270-af,270+af,6),...arc(0,z-sag-t1+rr,rr,270+ar,270-ar,n)];};
/** 등 고리의 윗부분 — (±rx, y0) 에서 올라가 (0, y0 + ry) 를 지나는 반타원의 점들. z 는 옆 z0 에서 꼭대기 z0 + dz 로 물러난다 */
const hoop=(rx,y0,ry,z0,dz,n=6)=>Array.from({length:n+1},(_,i)=>{const a=PI-i/n*PI;return [R(Math.cos(a)*rx),R(y0+Math.sin(a)*ry),R(z0+Math.sin(a)*dz)];});
/** 틀에 메운 등판 — 뒤로 기운 닫힌 관 틀과 그 윤곽을 채우는 판. w 는 틀 가운데 선의 폭, (yb, zb) · (yt, zt) 는 아래 · 위 가로대의 양 끝 가운데, r 은 관의 반지름,
 *  t 는 판 두께, inset 은 판을 틀 가운데 선에서 들이는 거리. 판은 가운데가 sag 만큼 뒤로 휘고(옆 기둥은 곧다), 두 가로대는 그 포물선 위의 점 n 개를 지나며 같이 휜다
 *  (관이 꺾이는 곳을 둥글리며 덜 휘는 만큼 lift 를 더 준다 — 가로대의 가운데 선과 판의 가장자리가 1mm 안에서 겹친다). 네 모서리의 굽힘은 w / 2(n + 1).
 *  판은 관 반지름보다 덜 들여 가장자리와 네 귀가 관 속에 묻힌다 — 굽은 모서리 밖으로 네모난 귀가 나오지 않고, 판이 틀 뒤로 불거지지도 않는다.
 *  parts 는 [관, 판], on(y, off) 는 틀 평면의 높이 y 에서 앞으로 off 만큼 나온 점 [y, z], apex 는 아래 가로대의 가운데 */
const framed=(w,yb,zb,yt,zt,r,frame,fill,{finish,sag=.009,t=.006,inset=r-.003,n=2}={})=>{
  const dy=yt-yb,dz=zt-zb,L=Math.hypot(dy,dz),a=Math.atan2(-dz,dy),sn=Math.sin(a),cs=Math.cos(a),h=w/2,hm=h-inset,step=w/(n+1),lift=sag*step*step/(4*hm*hm),rotate=[R(-a),0,0];
  const on=(y,off)=>[R(y+off*sn),R(zb+(y-yb)*dz/dy+off*cs)],[my,mz]=on((yb+yt)/2,t/2);
  const bar=(y,z,dir)=>Array.from({length:n},(_,i)=>{const x=dir*(h-(i+1)*step),b=sag*(1-x*x/(hm*hm))+lift;return [R(x),R(y-b*sn),R(z-b*cs)];});
  return {on,rotate,sag,width:R(2*hm),apex:on(yb,-sag),parts:[
    tube([[-h,yb,zb],...bar(yb,zb,-1),[h,yb,zb],[h,yt,zt],...bar(yt,zt,1),[-h,yt,zt]],r,frame,{closed:true,bend:R(step/2),...(finish?{finish}:{})}),
    curved(0,my,mz,R(2*hm),R(L-2*inset),t,sag,fill,{rotate})]};};
/** 메시 등판 — 강관 틀의 윤곽대로 메운 그물(가운데가 1cm 이하로 휜다) · 그물 앞의 허리 띠(높이 lumbar) · 등 기둥을 무는 받침쇠(아래 가로대 가운데) */
const meshBack=(w,yb,zb,yt,zt,r,frame,{lumbar=yb+.1,...o}={})=>{const f=framed(w,yb,zb,yt,zt,r,frame,'grille',o),[ly,lz]=f.on(lumbar,.013);
  return [...f.parts,curved(0,ly,lz,R(f.width+.008),.06,.012,f.sag,'black',{rotate:f.rotate}),box(0,...f.apex,.07,.044,.05,'black',{cornerRadius:.012})];};
// 색을 지켜야 하는 것 — 연회 의자의 금빛 틀 · 유아 의자의 노란 좌판 · 경기장 좌석의 파란 수지 · 고정 좌석의 짙은 주물 다리와 옆판 · 미용 · 게이밍 의자의 검은 가죽과 색 띠 · 디렉터 체어의 남색 천
const GOLD='#c9b684',KID='#d8a95e',STADIUM='#637f98',CAST='#3d4447',PANEL='#4d5b63',LEATHER='#2e3438',ACCENT='#c9573f',CANVAS='#2f4f6b';
// 곡목 의자의 굽은 틀에 주는 밝기 — 공간의 나무색을 따르되 그보다 뚜렷이 짙다
const BENT=-.55;

export const MODELS={
 // 다이닝 체어 0.48 × 0.82 × 0.52 — 각재 다리 · 천 좌판 · 기둥 사이 등쿠션
 'chair':[...[-1,1].map(s=>ext('x',[[-.232,0],[-.184,.43],[-.228,.82],[-.256,.82],[-.226,.43],[-.26,0]],.032,'wood',{at:s*.205,bevel:.005})),
  ...[-1,1].map(s=>leg(s*.2,.212,.43,'wood',{r:.018,foot:.68,sides:4,lean:[s*.012,.022]})),
  box(0,.405,.012,.4,.05,.4,'wood',{tone:-.06}),
  surface(soft(0,.4445,.035,.48,.055,.45,'fabric',{radius:.024,crown:.012})),
  soft(0,.672,-.218,.38,.27,.04,'fabric',{radius:.018,rotate:[-.105,0,0]})],
 // 오피스 체어 0.58 × 0.95 × 0.58 — 천 좌판 · 살짝 굽은 천 등판과 검은 뒤판 · T자 팔걸이
 'taskchair':[...star(.264),cyl(0,.2,0,.03,.14,'black'),cyl(0,.3,0,.022,.2,'silver',{finish:'chrome'}),box(0,.413,-.01,.2,.035,.26,'black'),
  box(0,.44,.005,.46,.022,.45,'black',{cornerRadius:.01}),surface(soft(0,.461,.005,.5,.07,.49,'fabric',{radius:.032,crown:.012})),
  tube([[0,.41,-.1],[0,.41,-.272],[0,.64,-.268]],.018,'black',{bend:.06}),
  ext('y',bow(.41,.012,.02,-.2565),.36,'black',{at:.75,bevel:.004,rotate:[-.1,0,0]}),
  ext('y',bow(.44,.05,.022,-.2075),.4,'fabric',{at:.75,bevel:.02,rotate:[-.1,0,0]}),
  ...[-1,1].flatMap(s=>[tube([[s*.2,.43,-.03],[s*.2625,.43,-.03],[s*.2625,.65,-.03]],.013,'black',{bend:.04}),soft(s*.2625,.656,-.005,.055,.026,.24,'black',{radius:.012,finish:'rubber'})])],
 // 바 스툴 0.42 × 0.75 × 0.42 — 둥근 나무 좌판 · 벌어진 강관 다리 · 발걸이 틀
 'stool':[surface(disc(0,.7325,0,.17,.035,'wood',{edge:.012})),cyl(0,.709,0,.15,.014,'metal'),
  ...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.1,sz*.1,.714,'metal',{r:.011,foot:1,lean:[sx*.099,sz*.099],y0:.002}))),
  tube([[.157,.3,.157],[-.157,.3,.157],[-.157,.3,-.157],[.157,.3,-.157]],.009,'metal',{closed:true,bend:.03})],
 // 메시 사무용 의자 0.62 × 1.05 × 0.62 — 좌판 윗면 0.50 · 검은 강관 틀의 윤곽대로 메운 그물 등판과 허리 띠 · T자 팔걸이. 받침 다리 하나가 앞으로 향해 앞뒤 끝이 가운데에서 같은 거리다(1cm 안)
 'office-mesh':[...star(.284),cyl(0,.25,0,.024,.26,'silver',{finish:'chrome'}),cyl(0,.2,0,.032,.14,'black'),box(0,.386,-.01,.2,.035,.26,'black'),
  box(0,.413,0,.46,.022,.45,'black',{cornerRadius:.01}),surface(soft(0,.454,.005,.48,.07,.47,'fabric',{radius:.032,crown:.012})),
  tube([[0,.386,-.1],[0,.386,-.258],[0,.56,-.2526]],.02,'black',{bend:.07}),
  ...meshBack(.404,.561,-.2437,1.037,-.2957,.014,'black',{lumbar:.66}),
  ...[-1,1].flatMap(s=>[tube([[s*.215,.401,-.04],[s*.275,.401,-.04],[s*.275,.627,-.04]],.013,'black',{bend:.04}),soft(s*.275,.633,-.01,.06,.028,.25,'black',{radius:.013,finish:'rubber'})])],
 // 임원 하이백 의자 0.7 × 1.22 × 0.7 — 가죽 하이백 · 머리 받침 · 크롬 고리 팔걸이. 좌판 윗면은 0.50(발이 바닥에 닿는다) — 기둥을 줄이고, 전체 높이가 그대로이도록 등판을 그만큼 길게 지었다
 'executive-chair':[...star(.324,{material:'silver',finish:'chrome'}),cyl(0,.185,0,.032,.11,'black'),cyl(0,.285,0,.024,.13,'silver',{finish:'chrome'}),box(0,.351,-.01,.24,.04,.3,'black'),
  box(0,.379,.02,.5,.022,.5,'black',{cornerRadius:.01}),surface(soft(0,.431,.02,.56,.11,.54,'fabric',{radius:.05,crown:.015,finish:'leather',tone:-.12})),
  tube([[0,.351,-.12],[0,.351,-.3],[0,.62,-.303]],.02,'black',{bend:.07}),
  soft(0,.791,-.275,.52,.54,.09,'fabric',{radius:.045,finish:'leather',tone:-.12,rotate:[-.135,0,0],quilt:{face:'front',a:0,b:4,depth:.012}}),
  soft(0,1.135,-.294,.44,.17,.085,'fabric',{radius:.04,finish:'leather',tone:-.12,rotate:[-.17,0,0]}),
  ...[-1,1].flatMap(s=>[tube([[s*.24,.381,.17],[s*.315,.381,.17],[s*.315,.681,.15],[s*.315,.681,-.2],[s*.25,.681,-.27]],.013,'silver',{finish:'chrome',bend:.05}),
    soft(s*.315,.703,-.02,.07,.034,.3,'fabric',{radius:.015,finish:'leather',tone:-.12})])],
 // 회의실 슬레드 체어 0.5 × 0.86 × 0.54 — 한 줄로 굽힌 크롬 봉 · 얇은 천 좌판과 등판
 'meeting-sled':[tube([[-.238,.414,.21],[-.238,.011,.2665],[-.238,.011,-.2665],[-.238,.425,-.168],[-.238,.849,-.224],[.238,.849,-.224],[.238,.425,-.168],[.238,.011,-.2665],[.238,.011,.2665],[.238,.414,.21]],.011,'silver',{finish:'chrome',bend:.05}),
  box(0,.42,.03,.464,.012,.41,'black'),surface(soft(0,.4335,.035,.455,.033,.42,'fabric',{radius:.016,crown:.01})),
  soft(0,.69,-.2,.455,.29,.028,'fabric',{radius:.013,rotate:[-.13,0,0]})],
 // 방문객 캔틸레버 의자 0.56 × 0.9 × 0.57
 'visitor-cantilever':[...[-1,1].map(s=>tube([[s*.245,.887,-.27],[s*.245,.46,-.215],[s*.245,.44,.272],[s*.245,.014,.272],[s*.245,.014,-.272]],.013,'silver',{finish:'chrome',bend:.05})),
  tube([[-.245,.014,-.272],[.245,.014,-.272]],.013,'silver',{finish:'chrome'}),
  box(0,.43,.03,.46,.02,.46,'black'),surface(soft(0,.462,.03,.47,.06,.47,'fabric',{radius:.028,crown:.01})),
  soft(0,.71,-.25,.47,.34,.05,'fabric',{radius:.024,rotate:[-.13,0,0]}),
  ...[-1,1].flatMap(s=>[tube([[s*.245,.46,-.215],[s*.256,.66,-.185],[s*.256,.66,.2]],.012,'silver',{finish:'chrome',bend:.05}),soft(s*.256,.675,.03,.045,.02,.26,'black',{radius:.009,finish:'rubber'})])],
 // 교육장 적층 의자 0.48 × 0.83 × 0.52 — 크롬 관 네 다리 · 따로 떨어진 수지 좌판과 굽은 등판
 'training-stack':[...[-1,1].flatMap(s=>[
    tube([[s*.23,.003,-.25],[s*.23,.41,-.175],[s*.23,.76,-.208]],.01,'silver',{finish:'chrome',bend:.12}),
    tube([[s*.23,.003,.25],[s*.23,.413,.2],[s*.23,.413,-.172]],.01,'silver',{finish:'chrome',bend:.04})]),
  tube([[-.23,.413,.16],[.23,.413,.16]],.008,'silver',{finish:'chrome'}),
  surface(slab(0,.433,.025,.48,.02,.43,'body',{r:.05,bevel:.006})),
  curved(0,.7,-.176,.45,.26,.016,.02,'body',{rotate:[-.09,0,0]})],
 // 행사용 접이식 의자 0.46 × 0.8 × 0.5 — 앞다리가 좌판 뒤 모서리를 지나 등받이까지 올라가는 강관 틀 · 엇갈린 뒷다리 · 합판 좌판
 'folding-event':[tube([[-.221,.008,.242],[-.221,.44,-.186],[-.221,.789,-.2],[.221,.789,-.2],[.221,.44,-.186],[.221,.008,.242]],.011,'metal',{bend:.06}),
  ...[-1,1].map(s=>tube([[s*.199,.007,-.243],[s*.199,.405,.165]],.01,'metal')),
  tube([[-.199,.12,-.127],[.199,.12,-.127]],.007,'metal'),
  surface(slab(0,.42,.03,.416,.018,.39,'wood',{r:.04})),
  curved(0,.7,-.1754,.44,.15,.012,.015,'wood',{rotate:[-.04,0,0]})],
 // 작업대용 높은 의자 0.58 × 1.18 × 0.58 — 긴 가스 기둥 · 좌판(윗면 0.78) 45cm 아래의 둥근 발걸이(지름 0.48) · 긴 등 기둥 끝의 작은 등판(전체 높이는 그대로).
 //   넘어지지 않게 받침이 넓고 다리 하나가 앞으로 향해 앞뒤가 다르다 — 좌판과 등판을 기둥보다 0.025 앞에 지었다(가운데를 맞추면 좌판이 제자리)
 'drafting-chair':[...star(.289),cyl(0,.22,0,.03,.2,'black'),cyl(0,.48,0,.022,.4,'silver',{finish:'chrome'}),
  tube(arc(0,0,.232,0,360,20).slice(0,-1).map(([x,z])=>[x,.33,z]),.012,'silver',{finish:'chrome',closed:true,bend:.05}),
  tube([[-.226,.33,0],[.226,.33,0]],.008,'silver',{finish:'chrome'}),tube([[0,.33,-.226],[0,.33,.226]],.008,'silver',{finish:'chrome'}),cyl(0,.33,0,.034,.05,'black'),
  box(0,.684,.015,.2,.035,.26,'black'),box(0,.712,.025,.44,.022,.42,'black',{cornerRadius:.01}),
  surface(soft(0,.729,.025,.46,.08,.44,'fabric',{radius:.035,crown:.012})),
  tube([[0,.682,-.075],[0,.682,-.249],[0,1.005,-.237]],.018,'black',{bend:.06}),
  ext('y',bow(.37,.012,.016,-.225),.22,'black',{at:1.05,bevel:.004,rotate:[-.08,0,0]}),
  ext('y',bow(.4,.05,.018,-.176),.26,'fabric',{at:1.05,bevel:.02,rotate:[-.08,0,0]})],
 // 현장 작업용 의자 0.52 × 0.88 × 0.52 — 닦기 쉬운 우레탄 좌판 · 띠강에 단 작은 등판 · 벌어진 강관 다리와 발걸이 틀
 'industrial-chair':[...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.19,sz*.17,.417,'metal',{r:.0125,foot:1,lean:[sx*.0575,sz*.0775],y0:.003}))),
  box(0,.426,0,.4,.016,.36,'metal'),
  tube([[.2259,.16,.2183],[-.2259,.16,.2183],[-.2259,.16,-.2183],[.2259,.16,-.2183]],.008,'metal',{closed:true,bend:.03}),
  surface(soft(0,.4425,.012,.44,.045,.43,'body',{radius:.02,crown:.004,tone:-.1,finish:'matte'})),
  ext('x',ribbon(fillet([[-.1,.414],[-.235,.414],[-.226,.74]],.05),.008),.06,'metal',{at:0}),
  ext('y',bow(.38,.036,.016,-.193),.23,'body',{at:.762,bevel:.014,tone:-.1,finish:'matte',rotate:[-.1,0,0]})],
 // 카페 곡목 체어 0.48 × 0.84 × 0.52 — 뒷다리가 등 고리로 이어지는 굽은 나무 · 안쪽 고리 속의 가는 세로 살 넷 · 둥근 좌판 · 네 다리를 잇는 둥근 테.
 //   바닥과 같은 나무색이라 밝은 나무 바닥 위에서 사라지던 것 — 굽은 틀은 짙은 나무(BENT), 좌판은 한 단계 밝게 칠한다
 'cafe-bentwood':[surface(slab(0,.429,.015,.41,.024,.41,'wood',{r:.1,bevel:.008,tone:-.4})),
  tube([[.2015,.25,.2276],[-.2015,.25,.2276],[-.219,.25,-.2325],[.219,.25,-.2325]],.01,'wood',{closed:true,bend:.1,tone:BENT}),
  ...[-1,1].map(s=>leg(s*.15,.17,.417,'wood',{r:.016,foot:.75,lean:[s*.065,.08],y0:.003,tone:BENT})),
  tube([[-.225,.004,-.245],[-.172,.43,-.176],...hoop(.18,.715,.118,-.23,-.015),[.172,.43,-.176],[.225,.004,-.245]],.015,'wood',{bend:.16,tone:BENT}),
  tube([[-.115,.44,-.185],...hoop(.108,.6,.1,-.212,-.018),[.115,.44,-.185]],.011,'wood',{bend:.1,tone:BENT}),
  ...[-.0648,-.0216,.0216,.0648].map(x=>{const k=Math.sqrt(1-(x/.108)**2);return tube([[x,.434,-.183],[x,R(.6+.1*k),R(-.212-.018*k)]],.0055,'wood',{tone:BENT});})],
 // 카페 메탈 체어 0.45 × 0.82 × 0.5 — 가는 강관 틀 · X자 등받이 · 나무 좌판
 'cafe-metal':[tube([[-.214,.002,-.239],[-.214,.41,-.19],[-.214,.809,-.237],[.214,.809,-.237],[.214,.41,-.19],[.214,.002,-.239]],.011,'metal',{bend:.05}),
  tube([[-.205,.47,-.197],[.205,.77,-.232]],.008,'metal'),tube([[.205,.47,-.197],[-.205,.77,-.232]],.008,'metal'),
  ...[-1,1].map(s=>leg(s*.188,.185,.407,'metal',{r:.011,foot:1,lean:[s*.02,.052],y0:.002})),
  slab(0,.406,0,.4,.016,.4,'metal',{r:.05}),
  surface(slab(0,.422,.012,.45,.018,.42,'wood',{r:.06}))],
 // 레스토랑 패브릭 체어 0.53 × 0.9 × 0.57 — 두꺼운 쿠션 좌판 · 옆으로 감싸 내려오는 등받이 · 쿠션 밑 나무 받침틀에 꽂힌 가는 나무 다리(네 다리의 머리가 모두 받침틀 속에 든다)
 'dining-upholstered':[...[-1,1].flatMap(s=>[leg(s*.195,.23,.356,'wood',{r:.02,foot:.6,lean:[s*.03,.03],tone:-.2,y0:.002}),leg(s*.195,-.195,.355,'wood',{r:.02,foot:.6,lean:[s*.03,-.075],tone:-.2,y0:.003})]),
  box(0,.352,.029,.44,.03,.502,'wood',{tone:-.2,cornerRadius:.008}),
  surface(soft(0,.414,.0475,.47,.1,.475,'fabric',{radius:.04,crown:.014})),
  soft(0,.66,-.225,.53,.48,.08,'fabric',{radius:.04,rotate:[-.08,0,0]}),
  ...[-1,1].map(s=>ext('x',fillet([[-.22,.37],[.1,.37],[.13,.44],[.12,.58],[.04,.65],[-.22,.8]],.035,8,true),.039,'fabric',{at:s*.2455,bevel:.012,crease:20}))],
 // 다이닝 암체어 0.58 × 0.86 × 0.58 — 원목 틀 · 앞다리가 받치는 나무 팔걸이 · 낮은 천 등판
 'dining-arm':[...[-1,1].flatMap(s=>[leg(s*.253,.225,.618,'wood',{r:.019,foot:.68,lean:[s*.015,.03],y0:.002}),
    tube([[s*.255,.004,-.268],[s*.255,.44,-.216],[s*.255,.858,-.268]],.018,'wood',{bend:.2}),
    box(s*.2625,.632,-.01,.055,.024,.5,'wood',{cornerRadius:.01})]),
  box(0,.395,.005,.49,.05,.45,'wood',{tone:-.06}),
  surface(soft(0,.417,.037,.47,.06,.506,'fabric',{radius:.028,crown:.012})),
  soft(0,.715,-.238,.48,.23,.05,'fabric',{radius:.024,rotate:[-.12,0,0]})],
 // 호텔 연회 체어 0.49 × 0.94 × 0.54 — 금빛 각관 다리 · 두꺼운 좌판 · 위가 둥근 높고 좁은 등판
 'banquet-chair':[...[-1,1].flatMap(s=>[leg(s*.2,.21,.428,GOLD,{r:.0125,foot:.8,sides:4,lean:[s*.012,.048],y0:.002,finish:'paint'}),
    leg(s*.172,-.212,.618,GOLD,{r:.0125,foot:.8,sides:4,lean:[s*.03,-.046],y0:.002,finish:'paint'})]),
  box(0,.418,.008,.42,.026,.42,GOLD,{finish:'paint'}),
  surface(soft(0,.44,.02,.49,.09,.47,'cushion',{radius:.036,crown:.016})),
  ext('z',[[-.17,.55],...arc(0,0,1,180,0,28).map(([x,y])=>[R(x*.2),R(.78+y*.16)]),[.17,.55]],.06,'cushion',{at:-.217,bevel:.02,crease:20,rotate:[-.1,0,0]})],
 // 등받이 바 체어 0.46 × 1.08 × 0.46 — 각재 다리 · 나무 좌판 · 낮고 굽은 등받이 · 강관 발걸이
 'bar-backrest':[...[-1,1].map(s=>ext('x',[[-.2,0],[-.165,.78],[-.172,1.078],[-.2,1.078],[-.203,.78],[-.23,0]],.03,'wood',{at:s*.197,bevel:.004})),
  ...[-1,1].map(s=>leg(s*.187,.183,.774,'wood',{r:.018,foot:.7,sides:4,lean:[s*.014,.028],y0:.002})),
  box(0,.752,-.004,.376,.05,.37,'wood',{tone:-.06}),
  surface(slab(0,.796,.015,.46,.028,.43,'wood',{r:.05,bevel:.008})),
  curved(0,.99,-.167,.418,.15,.02,.015,'wood',{rotate:[-.03,0,0]}),
  tube([[-.197,.28,-.204],[-.197,.28,.2],[.197,.28,.2],[.197,.28,-.204]],.011,'metal',{bend:.02}),
  box(0,.42,-.198,.364,.03,.02,'wood')],
 // 페데스탈 바 스툴 0.45 × 0.78 × 0.45 — 나팔 모양 크롬 받침 · 둥근 발걸이 · 둥근 쿠션 좌판
 'bar-pedestal':[lathe(0,0,0,[[0,0],[.208,0],[.225,.008],[.213,.022],[.08,.045],[.04,.085],[.032,.13],[0,.13]],'silver',{finish:'chrome'}),
  cyl(0,.4,0,.026,.58,'silver',{finish:'chrome'}),
  tube(arc(0,0,.168,0,360,16).slice(0,-1).map(([x,z])=>[x,.3,z]),.011,'silver',{finish:'chrome',closed:true,bend:.05}),
  tube([[-.16,.3,0],[.16,.3,0]],.008,'silver',{finish:'chrome'}),tube([[0,.3,-.16],[0,.3,.16]],.008,'silver',{finish:'chrome'}),
  cyl(0,.695,0,.13,.02,'black'),
  surface(lathe(0,.74,0,[[0,-.04],[.193,-.04],[.2052,-.0376],[.2156,-.0306],[.2226,-.0202],[.225,-.008],[.2226,.0081],[.2156,.0217],[.2052,.0308],[.193,.034],[.15,.0372],[.1,.039],[.05,.0397],[0,.04]],'fabric'))],
 // 테라스 비스트로 체어 0.48 × 0.84 × 0.52 — 엇갈려 접히는 띠강 틀 · 나무 살 좌판 · 나무 등 살 두 줄
 'outdoor-bistro':[...[-1,1].flatMap(s=>[
    ext('x',ribbon(fillet([[.2525,.008],[-.178,.44],[-.2395,.839]],.08),.022),.006,'metal',{at:s*.237}),
    ext('x',ribbon([[-.2525,.008],[.175,.425]],.022),.006,'metal',{at:s*.229}),
    box(s*.219,.428,.03,.02,.012,.38,'metal')]),
  ...[-.135,-.069,-.003,.063,.129,.195].map(z=>surface(box(0,.442,z,.44,.016,.056,'wood'))),
  ...[[.66,-.2019],[.775,-.2196]].map(([y,z])=>box(0,y,z,.472,.06,.014,'wood',{rotate:[-.153,0,0]})),
  tube([[-.237,.43,-.168],[.237,.43,-.168]],.006,'metal'),tube([[-.229,.12,-.138],[.229,.12,-.138]],.006,'metal'),tube([[-.237,.15,.111],[.237,.15,.111]],.006,'metal')],
 // 학생용 교실 의자 0.44 × 0.78 × 0.47 — 굽힌 강관 틀 · 합판 좌판과 굽은 합판 등판
 'school-chair':[...[-1,1].flatMap(s=>[
    tube([[s*.205,.002,-.224],[s*.205,.39,-.174],[s*.205,.75,-.196]],.011,'metal',{bend:.12}),
    tube([[s*.205,.002,.224],[s*.205,.39,.18],[s*.205,.39,-.17]],.011,'metal',{bend:.04})]),
  surface(slab(0,.407,.015,.44,.018,.4,'wood',{r:.05})),
  curved(0,.68,-.168,.41,.19,.012,.015,'wood',{rotate:[-.06,0,0]})],
 // 유아용 낮은 의자 0.34 × 0.56 × 0.36 — 짧은 원목 다리 · 노란 좌판 · 손잡이 구멍이 난 둥근 등판
 'kids-chair':[...[-1,1].flatMap(s=>[
    tube([[s*.135,.001,-.166],[s*.135,.27,-.138],[s*.135,.559,-.166]],.012,'wood',{bend:.1}),
    leg(s*.125,.12,.266,'wood',{r:.014,foot:.75,lean:[s*.03,.045],y0:.002})]),
  box(0,.255,-.005,.25,.03,.25,'wood',{tone:-.06}),
  surface(slab(0,.283,.01,.34,.032,.34,KID,{r:.05,bevel:.008})),
  ext('z',roundRect(.3,.16,.05,0,.465),.016,KID,{at:-.136,bevel:.005,rotate:[-.09,0,0],holes:[roundRect(.1,.028,.014,0,.03)]})],
 // 도서관 열람 의자 0.48 × 0.84 × 0.52 — 원목 다리와 가로대 · 천 좌판 · 넓게 굽은 나무 등판
 'library-chair':[...[-1,1].flatMap(s=>[
    tube([[s*.2,.003,-.243],[s*.2,.42,-.178],[s*.2,.838,-.217]],.016,'wood',{bend:.2}),
    leg(s*.195,.2,.408,'wood',{r:.018,foot:.72,lean:[s*.012,.03],y0:.002}),
    tube([[s*.2,.2,-.21],[s*.202,.2,.212]],.01,'wood')]),
  tube([[-.2,.2,0],[.2,.2,0]],.01,'wood'),
  box(0,.4,.02,.42,.045,.42,'wood',{tone:-.06}),
  surface(soft(0,.413,.03,.48,.05,.46,'fabric',{radius:.022,crown:.01})),
  curved(0,.715,-.171,.43,.2,.016,.03,'wood',{rotate:[-.092,0,0]})],
 // 강의실 암체어 0.54 × 0.9 × 0.56 — 바닥에 고정한 강철 뒷기둥(5 × 8cm)과 3cm 발판 · 기둥에서 뻗어 좌판 옆을 받치는 삼각 받침쇠 · 기둥에서 팔걸이 가운데를 받치는 띠강 · 접이 좌판 · 합판 등판과 얇은 쿠션
 'lecture-chair':[...[-1,1].flatMap(s=>[
    box(s*.24,.015,-.075,.06,.03,.41,'metal'),
    box(s*.242,.402,-.18,.05,.796,.08,'metal'),
    ext('x',[[-.15,.432],[.08,.432],[.08,.416],[-.15,.29]],.016,'metal',{at:s*.2105}),
    ext('x',ribbon([[-.16,.49],[.025,.632]],.009),.03,'metal',{at:s*.248}),
    box(s*.248,.64,.01,.044,.03,.4,'wood',{cornerRadius:.01})]),
  tube([[-.2475,.415,-.165],[.2475,.415,-.165]],.018,'metal'),
  slab(0,.44,.046,.44,.02,.472,'wood',{r:.03}),
  surface(soft(0,.455,.045,.42,.03,.43,'fabric',{radius:.014,crown:.01})),
  curved(0,.71,-.2125,.465,.38,.014,.016,'wood',{rotate:[-.15,0,0]}),
  soft(0,.705,-.2008,.38,.3,.03,'fabric',{radius:.014,rotate:[-.15,0,0]})],
 // 진료실 방문객 의자 0.52 × 0.88 × 0.54 — 앞다리가 팔걸이로 이어지는 강관 틀 · 닦기 쉬운 비닐 좌판과 등판
 'medical-visitor':[...[-1,1].flatMap(s=>[
    tube([[s*.243,.002,.256],[s*.243,.64,.215],[s*.243,.64,-.213]],.012,'silver',{bend:.06}),
    tube([[s*.243,.002,-.256],[s*.243,.45,-.2],[s*.243,.879,-.251]],.012,'silver',{bend:.12}),
    soft(s*.2435,.656,.0,.033,.016,.26,'black',{radius:.007,finish:'rubber'})]),
  tube([[-.243,.41,.228],[.243,.41,.228]],.01,'silver'),tube([[-.243,.41,-.204],[.243,.41,-.204]],.01,'silver'),
  box(0,.428,.012,.46,.016,.45,'#3d4447'),
  surface(soft(0,.434,.015,.45,.05,.47,'body',{radius:.022,crown:.01,finish:'leather',tone:-.05})),
  soft(0,.69,-.21,.47,.3,.04,'body',{radius:.02,finish:'leather',tone:-.05,rotate:[-.12,0,0]})],
 // 요양용 하이백 암체어 0.64 × 1.12 × 0.66 — 일어서기 쉬운 좌판(윗면 0.50 · 다리를 줄였다) · 두꺼운 팔걸이와 나무 손받침 · 높은 등쿠션(전체 높이는 그대로)과 머리 쿠션
 'care-highback':[...[-1,1].flatMap(s=>[
    leg(s*.262,.275,.318,'wood',{r:.022,foot:.72,sides:4,lean:[s*.01,.022],y0:.002}),
    leg(s*.262,-.25,.316,'wood',{r:.022,foot:.72,sides:4,lean:[s*.01,-.062],y0:.004}),
    soft(s*.273,.513,.04,.094,.39,.58,'fabric',{radius:.04}),
    box(s*.2725,.717,.05,.07,.022,.5,'wood',{cornerRadius:.01})]),
  box(0,.348,.02,.5,.06,.56,'wood',{tone:-.06}),
  surface(soft(0,.418,.045,.448,.13,.5,'fabric',{radius:.045,crown:.018})),
  soft(0,.8006,-.2616,.47,.641,.08,'fabric',{radius:.04,rotate:[-.082,0,0]}),
  soft(0,1.04,-.2174,.36,.15,.05,'cushion',{radius:.024,rotate:[-.082,0,0]})],
 // 진찰용 회전 스툴 0.45 × 0.58 × 0.45 — 둥근 비닐 좌판 · 크롬 기둥과 높이 조절 레버 · 다섯 바퀴 받침
 'clinic-stool':[...star(.2,{material:'silver',finish:'chrome',wheel:.024,hub:.09}),cyl(0,.16,0,.028,.12,'black'),cyl(0,.325,0,.02,.31,'silver',{finish:'chrome'}),
  cyl(0,.485,0,.1,.03,'black'),tube([[0,.485,0],[.15,.485,0],[.19,.465,0]],.006,'silver',{finish:'chrome',bend:.02}),
  surface(lathe(0,.54,0,[[0,-.04],[.195,-.04],[.2065,-.0377],[.2162,-.0312],[.2227,-.0215],[.225,-.01],[.2227,.0064],[.2162,.0204],[.2065,.0298],[.195,.033],[.15,.0367],[.1,.039],[.05,.0397],[0,.04]],'body',{finish:'leather',tone:-.06}))],
 // 의료 작업용 등받이 스툴 0.46 × 0.82 × 0.46 — 앞이 좁은 안장 좌판 · 굽은 봉에 단 작은 등판 · 다섯 바퀴 받침
 'care-saddle':[...star(.206,{wheel:.024,hub:.09}),cyl(0,.15,0,.028,.1,'black'),cyl(0,.26,0,.02,.2,'silver',{finish:'chrome'}),
  box(0,.358,-.01,.16,.03,.2,'black'),
  surface(ext('y',smooth([[0,.215],[.075,.2],[.105,.13],[.125,.04],[.19,-.04],[.23,-.11],[.205,-.19],[.11,-.218],[0,-.22],[-.11,-.218],[-.205,-.19],[-.23,-.11],[-.19,-.04],[-.125,.04],[-.105,.13],[-.075,.2]],4),.066,'body',{at:.404,bevel:.024,finish:'leather',tone:-.06})),
  tube([[0,.37,-.1],[0,.37,-.216],[0,.63,-.209]],.014,'silver',{bend:.05}),
  ext('y',bow(.3,.034,.012,-.184),.21,'body',{at:.715,bevel:.014,finish:'leather',tone:-.06,rotate:[-.08,0,0]})],
 // 금융 상담 체어 0.52 × 0.9 × 0.54 — 크롬 띠강을 고리로 굽힌 슬레드 틀이 팔걸이가 된다 · 두꺼운 쿠션 좌판과 등판
 'bank-consult':[...[-1,1].flatMap(s=>[loop(s*.242,[[-.2745,0],[.2745,0],[.215,.655],[-.215,.655]],.026,.05,.01,'silver',{finish:'chrome'}),
    soft(s*.2435,.664,0,.033,.02,.3,'black',{radius:.009,finish:'rubber'})]),
  tube([[-.242,.385,.2262],[.242,.385,.2262]],.012,'silver',{finish:'chrome'}),tube([[-.242,.385,-.2262],[.242,.385,-.2262]],.012,'silver',{finish:'chrome'}),
  surface(soft(0,.418,0,.44,.1,.49,'fabric',{radius:.035,crown:.012})),
  ...[-1,1].map(s=>tube([[s*.15,.385,-.2262],[s*.15,.62,-.25]],.01,'silver',{finish:'chrome'})),
  soft(0,.7,-.2175,.44,.4,.065,'fabric',{radius:.032,rotate:[-.1,0,0]})],
 // 창구 직원용 의자 0.58 × 1.02 × 0.58 — 좌판 윗면 0.50 · 팔걸이 없이 은빛 틀의 윤곽대로 메운 그물 등판과 허리 띠 · 은빛 받침. 받침 다리 하나가 뒤로 향해 앞뒤가 달라, 좌판과 등판을 0.028 뒤에 지었다(가운데를 맞추면 제자리)
 'bank-teller':[...star(.2895,{material:'silver',finish:'steel',turn:180}),cyl(0,.2,0,.03,.14,'black'),cyl(0,.3,0,.022,.2,'silver',{finish:'chrome'}),box(0,.4,-.03,.2,.035,.26,'black'),
  box(0,.428,-.022,.46,.022,.45,'black',{cornerRadius:.01}),surface(soft(0,.454,-.022,.48,.07,.47,'fabric',{radius:.032,crown:.012})),
  tube([[0,.4,-.12],[0,.4,-.29],[0,.5591,-.2571]],.02,'black',{bend:.07}),
  ...meshBack(.36,.56,-.2481,1.008,-.2922,.013,'silver',{lumbar:.66})],
 // 피팅룸 보조 체어 0.47 × 0.78 × 0.49 — 도톰한 쿠션 좌판 · 6° 뒤로 기울고 가운데가 휜 낮은 등받이(위 모서리가 둥근 패드와 도톰한 테두리) · 벌어진 나무 다리
 'retail-fitting':[...[-1,1].flatMap(s=>[leg(s*.15,.17,.31,'wood',{r:.019,foot:.6,lean:[s*.05,.055],y0:.003}),leg(s*.15,-.13,.31,'wood',{r:.019,foot:.6,lean:[s*.05,-.06],y0:.003})]),
  box(0,.3,.02,.36,.03,.36,'wood',{tone:-.1}),
  surface(soft(0,.3535,.02,.45,.097,.45,'cushion',{radius:.048,crown:.012})),
  ...framed(.435,.36,-.1716,.764,-.2141,.016,'cushion','cushion',{sag:.015,t:.022,inset:.009,n:3}).parts],
 // 민원 상담 의자 0.48 × 0.84 × 0.52 — 앞이 흘러내리는 좌판과, 그 뒤 끝을 감싸며 올라가는 등판(가운데가 1.5cm 뒤로 휜다)의 얇은 수지 껍데기 · 벌어진 가는 강철 다리.
 //   좌판의 뒤 끝은 등판 두께 속에 묻힌다(뒤로 턱이 나오지 않는다). 밝은 바닥에서 읽히게 수지는 조금 어둡다
 'public-visitor':[...[-1,1].flatMap(s=>[leg(s*.16,.16,.428,'silver',{r:.01,foot:1,lean:[s*.07,.09],y0:.0025}),leg(s*.16,-.12,.428,'silver',{r:.01,foot:1,lean:[s*.07,-.13],y0:.003})]),
  box(0,.428,.02,.34,.016,.3,'metal'),
  surface(ext('x',ribbon(fillet([[-.1933,.442],[.19,.442],[.254,.41]],.06,5),.012),.44,'body',{at:0,bevel:.004,tone:-.22})),
  ext('y',bow(.44,.018,.015,-.2112),.4071,'body',{at:.6358,bevel:.004,rotate:[-.1,0,0],tone:-.22})],
 // 공연장 고정 좌석 0.55 × 1 × 0.66 — 바닥에 고정한 주물 다리 위 나무 팔걸이 · 두꺼운 좌판(윗면 0.46) · 머리 쿠션까지 이어진 등판과 나무 뒤판(전체 높이는 그대로 — 좌판과 팔걸이를 내린 만큼 등판이 길다)
 'auditorium-chair':[...[-1,1].flatMap(s=>[
    ext('x',[[-.2,0],[.2,0],[.2,.02],[.06,.05],[.045,.541],[.27,.601],[.27,.626],[-.24,.626],[-.24,.601],[-.045,.541],[-.06,.05],[-.2,.02]],.04,CAST,{at:s*.25,bevel:.005}),
    box(s*.2505,.641,.02,.049,.03,.52,'wood',{cornerRadius:.012})]),
  tube([[-.25,.341,0],[.25,.341,0]],.016,'metal'),
  box(0,.327,.045,.42,.02,.47,CAST),
  surface(soft(0,.385,.06,.44,.12,.54,'fabric',{radius:.05,crown:.016})),
  soft(0,.627,-.2477,.46,.3923,.08,'fabric',{radius:.038,rotate:[-.1,0,0]}),
  soft(0,.915,-.2666,.46,.17,.09,'fabric',{radius:.04,rotate:[-.1,0,0]}),
  box(0,.717,-.2977,.48,.5623,.012,'wood',{rotate:[-.1,0,0],cornerRadius:.006})],
 // 시네마 수동 리클라이너 0.88 × 1.08 × 0.95 — 컵 자리가 있는 넓은 팔걸이(윗면 0.64) · 깊은 쿠션 좌판(윗면 0.47) · 뒤로 기운 두꺼운 등판과 머리 쿠션(전체 높이는 그대로) · 접힌 발받침
 'cinema-recliner':[...[-1,1].flatMap(s=>[soft(s*.365,.32,.045,.15,.64,.86,'fabric',{radius:.06,finish:'leather'}),
    cyl(s*.365,.642,.36,.045,.01,'#8f9a9d'),cyl(s*.365,.6475,.36,.036,.004,'#1f2427')]),
  box(0,.145,-.04,.6,.27,.64,'fabric',{finish:'leather',tone:-.05}),
  soft(0,.145,.275,.57,.23,.05,'fabric',{radius:.022,finish:'leather',tone:-.05}),
  surface(soft(0,.351,.06,.58,.2,.64,'fabric',{radius:.07,crown:.02,finish:'leather'})),
  soft(0,.7467,-.352,.6,.6494,.16,'fabric',{radius:.07,finish:'leather',rotate:[-.172,0,0]}),
  soft(0,.997,-.2787,.42,.17,.07,'fabric',{radius:.033,finish:'leather',tone:.06,rotate:[-.172,0,0]})],
 // 경기장 독립 관람석 0.49 × 0.82 × 0.55 — 성형 수지 좌판과 손잡이 구멍이 난 등판 · 바닥에 고정한 강철 기둥
 'stadium-seat':[box(0,.006,-.01,.18,.012,.24,'metal'),box(0,.1975,-.01,.05,.375,.08,'metal'),box(0,.385,.03,.3,.02,.32,'metal'),
  ext('x',ribbon(fillet([[-.02,.385],[-.238,.385],[-.244,.6]],.04),.008),.07,'metal',{at:0}),
  surface(ext('y',roundRect(.49,.46,.075,0,.045,9),.05,STADIUM,{at:.412,bevel:.014})),
  ext('z',roundRect(.49,.37,.1,0,.634,10),.04,STADIUM,{at:-.226,bevel:.012,rotate:[-.16,0,0],holes:[roundRect(.17,.034,.017,0,.11)]})],
 // VIP 라운지 암체어 0.72 × 0.92 × 0.72 — 등과 팔걸이가 한 몸으로 감싸는 둥근 통 · 낮고 두꺼운 좌판 · 기대는 등쿠션 · 원판 회전 받침
 'vip-lounge-chair':[disc(0,.012,0,.3,.024,'silver',{edge:.008,finish:'steel'}),cyl(0,.13,0,.045,.22,'silver',{finish:'steel'}),
  disc(0,.276,0,.3,.1,'fabric',{edge:.02}),
  ext('y',tub(.36,.09,.2),.48,'fabric',{at:.46,bevel:.03}),
  surface(ext('y',[...arc(0,0,.262,180,360,14),...arc(.182,.275,.08,0,90,5),...arc(-.182,.275,.08,90,180,5)],.16,'fabric',{at:.408,bevel:.04})),
  ext('y',lens(.4,.012,.03,.095,-.2035),.45,'fabric',{at:.695,bevel:.03,rotate:[-.18,0,0]})],
 // 받침 기둥이 있는 미용 의자 0.63 × 1.1 × 0.72 — 크롬 원형 받침과 유압 기둥 · 발 펌프 · 검은 가죽 좌판과 등판 · 크롬 고리 팔걸이 · U자 발판
 'salon-chair':[lathe(0,0,-.05,[[0,0],[.28,0],[.3,.01],[.285,.024],[.12,.04],[.07,.07],[.06,.1],[0,.1]],'silver',{finish:'chrome'}),
  cyl(0,.17,-.05,.055,.16,'silver',{finish:'chrome'}),cyl(0,.325,-.05,.036,.19,'silver',{finish:'chrome'}),
  tube([[0,.12,-.05],[.16,.1,-.2],[.2,.085,-.24]],.009,'silver',{finish:'chrome',bend:.03}),box(.215,.08,-.255,.07,.012,.05,'#22272a',{rotate:[0,.75,0]}),
  box(0,.418,-.04,.3,.025,.3,'#22272a'),
  surface(soft(0,.4625,-.035,.5,.107,.5,LEATHER,{radius:.045,crown:.014,finish:'leather'})),
  soft(0,.815,-.29,.47,.56,.09,LEATHER,{radius:.045,finish:'leather',rotate:[-.1,0,0]}),
  ...[-1,1].flatMap(s=>[tube([[s*.24,.44,.1],[s*.29,.44,.1],[s*.29,.66,.12],[s*.29,.66,-.24],[s*.235,.66,-.275]],.013,'silver',{finish:'chrome',bend:.04}),
    soft(s*.29,.677,-.05,.05,.022,.26,LEATHER,{radius:.01,finish:'leather'})]),
  tube([[-.2,.42,.16],[-.2,.13,.348],[.2,.13,.348],[.2,.42,.16]],.012,'silver',{finish:'chrome',bend:.04})],
 // 접이식 디렉터 체어 0.52 × 1.09 × 0.44 — 앞뒤에서 X자로 엇갈리는 나무 다리(끝을 수평으로 잘라 바닥에 닿는다) · 나무 팔걸이와 발걸이 · 남색 천 좌판과 등판
 'director-chair':[...[-1,1].flatMap(s=>[
    box(s*.2475,.42,.195,.03,.84,.03,'wood'),box(s*.2475,.545,-.195,.03,1.09,.03,'wood'),
    box(s*.2475,.6055,0,.03,.035,.36,'wood'),
    box(s*.2465,.8525,0,.041,.025,.44,'wood',{cornerRadius:.01})]),
  ...[[.168,1],[.152,-1],[-.152,1],[-.168,-1]].map(([z,d])=>ext('z',[[d*.2406-.019,0],[d*.2406+.019,0],[-d*.2406+.019,.62],[-d*.2406-.019,.62]],.018,'wood',{at:z})),
  box(0,.3,.195,.465,.022,.04,'wood'),
  surface(box(0,.629,0,.475,.012,.36,CANVAS,{finish:'fabric'})),
  box(0,.97,-.174,.5,.2,.01,CANVAS,{finish:'fabric'})],
 // 머리 받침이 있는 게이밍 의자 0.66 × 1.35 × 0.57 — 옆이 솟은 버킷 좌판 · 어깨 날개가 있는 높은 등판 · 주황 색 띠와 머리 · 허리 쿠션
 'gaming-chair':[...star(.259),cyl(0,.2,0,.032,.14,'black'),cyl(0,.3,0,.024,.18,'silver',{finish:'chrome'}),box(0,.385,-.01,.22,.035,.28,'black'),
  surface(soft(0,.438,.02,.5,.1,.5,LEATHER,{radius:.04,crown:.012,finish:'leather'})),
  ...[-1,1].map(s=>soft(s*.24,.485,.03,.06,.09,.44,LEATHER,{radius:.028,finish:'leather'})),
  soft(0,.925,-.2393,.5,.86,.05,LEATHER,{radius:.025,finish:'leather',rotate:[-.05,0,0]}),
  ...[-1,1].map(s=>soft(s*.265,1.05,-.2256,.07,.42,.09,LEATHER,{radius:.03,finish:'leather',rotate:[-.05,0,0]})),
  ...[-1,1].map(s=>box(s*.2,.93,-.2135,.045,.74,.006,ACCENT,{rotate:[-.05,0,0]})),
  soft(0,1.22,-.1965,.26,.15,.065,ACCENT,{radius:.03,finish:'leather',rotate:[-.05,0,0]}),
  soft(0,.67,-.184,.3,.14,.035,ACCENT,{radius:.017,finish:'leather',rotate:[-.05,0,0]}),
  tube([[0,.39,-.1],[0,.39,-.25],[0,.6,-.262]],.02,'black',{bend:.06}),
  ...[-1,1].flatMap(s=>[tube([[s*.22,.42,.04],[s*.3,.42,.04],[s*.3,.652,.04]],.014,'black',{bend:.04}),soft(s*.3,.66,.045,.06,.03,.26,'#3f4d55',{radius:.012,finish:'rubber'})])],
 // 강당 고정 좌석 0.56 × 1.02 × 0.56 — 바닥에 고정한 옆판과 나무 팔걸이 · 두꺼운 천 좌판 · 뒤로 기운 등판과 나무 뒤판
 'hall-seat':[...[-1,1].flatMap(s=>[
    ext('x',[[-.215,0],[.17,0],[.205,.55],[.19,.622],[-.215,.622]],.036,PANEL,{at:s*.255,bevel:.004}),
    box(s*.255,.64,.01,.05,.036,.41,'wood',{cornerRadius:.012})]),
  tube([[-.255,.41,-.02],[.255,.41,-.02]],.014,'metal'),
  box(0,.392,.04,.44,.016,.44,CAST),
  surface(soft(0,.438,.04,.472,.1,.48,'fabric',{radius:.04,crown:.012})),
  soft(0,.745,-.2195,.472,.54,.06,'fabric',{radius:.03,rotate:[-.1,0,0]}),
  box(0,.745,-.2555,.48,.52,.012,'wood',{rotate:[-.1,0,0],cornerRadius:.006})],
};
