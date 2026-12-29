// 파는 곳의 가구와 상품 — 백화점 특화 매장 · 마트 전문 코너 · 자동차 전시장 · 가전 전문점 · 전문 매장 (plans/shops.js)
//   선반의 상품은 하나하나 모형으로 만들지 않고, 같은 색 물건 한 줄을 부품 하나(line · beads)로 만든다 — 가득 차 보여도 가볍다.
import {box,cyl,ball,lathe,soft,tube,ext,arc,roundRect,slab,disc,wheel,surface} from '../furniture-kit.js';
import {thing} from './thing.js';
import {car} from './shared.js';
const PI=Math.PI,R=n=>Math.round(n*1e4)/1e4,FIX='공간 구획 · 비품',SHELF='수납 · 진열 · 운반',TABLE='책상 · 테이블',SOFA='소파 · 라운지',DECO='패브릭 · 생활 장식';

// ── 작은 도구 ──
const rect=(w,h,cx=0,cy=0)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]];
/** 각진 덩어리 — 모서리가 곧고 상자보다 가볍다 */
const blk=(x,y,z,w,h,d,material='wood',o={})=>ext('y',rect(w,d,x,z),h,material,{at:y,bevel:R(Math.min(.003,w/4,h/4,d/4)),...o});
/** 앞을 보는 얇은 판 */
const pane=(x,y,z,w,h,t,material='wood',o={})=>ext('z',rect(w,h,x,y),t,material,{at:z,bevel:0,...o});
/** 옆을 보는 얇은 판 */
const side=(x,y,z,d,h,t,material='wood',o={})=>ext('x',rect(d,h,z,y),t,material,{at:x,bevel:0,...o});
/** 구멍이 뚫린 판 — holes 는 profile 과 같은 좌표의 다각형들 */
const holed=(axis,profile,holes,depth,material,o={})=>{const mid=i=>{const v=profile.map(p=>p[i]);return (Math.min(...v)+Math.max(...v))/2;},cu=mid(0),cv=mid(1);return {...ext(axis,profile,depth,material,o),holes:holes.map(h=>h.map(([a,b])=>[R(a-cu),R(b-cv)]))};};
/** 선반 위의 같은 색 물건 한 줄 — 앞모습(outline: 왼쪽 아래에서 위를 돌아 오른쪽 아래까지)들을 밑의 가는 띠로 이어 부품 하나로 만든다. xs 는 왼쪽부터 [x | [x, 배율]] */
const line=(xs,y,z,outline,depth,material,{k=1,...o}={})=>{const pts=xs.flatMap(e=>{const [x,s]=Array.isArray(e)?[e[0],e[1]*k]:[e,k];return outline.map(([u,v])=>[R(x+u*s),R(y+Math.max(.002,v*s))]);});return ext('z',[...pts,[pts.at(-1)[0],y],[pts[0][0],y]],depth,material,{at:z,bevel:0,...o});};
/** 점들을 지나는 매끈한 닫힌 곡선 — 신발 · 생선처럼 모난 데가 없는 것 */
const smooth=(pts,n=4)=>pts.flatMap((b,i)=>{const a=pts.at(i-1),c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];return Array.from({length:n},(_,k)=>{const t=k/n,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);return [R(f(0)),R(f(1))];});});
/** 같은 간격으로 놓인 x 자리들 — skip(i) 인 자리는 비운다 */
const steps=(from,step,n,skip=()=>false)=>Array.from({length:n},(_,i)=>i).filter(i=>!skip(i)).map(i=>R(from+i*step));
const GOLD='#c9a566',BRASS={finish:'steel'};
/** 빛나는 테두리 거울 — 앞이 +Z */
const litMirror=(x,y,z,r)=>[cyl(x,y,z,r,.022,'#fff4dc',{rotate:[PI/2,0,0],finish:'glow'}),cyl(x,y,R(z+.003),R(r*.86),.024,'#c3d7e0',{rotate:[PI/2,0,0],finish:'gloss'}),cyl(x,y,R(z-.014),R(r*1.03),.012,GOLD,{rotate:[PI/2,0,0],...BRASS})];

// ── 화장품 ──
const PUMP=[[-.028,0],[-.028,.1],[-.01,.11],[-.01,.133],[-.032,.133],[-.032,.15],[.012,.15],[.012,.133],[.01,.133],[.01,.11],[.028,.1],[.028,0]];
const JAR=[[-.036,0],[-.036,.05],[.036,.05],[.036,0]],LID=[[-.039,0],[-.039,.022],[.039,.022],[.039,0]];
const PERFUME=[[-.042,0],[-.042,.074],[-.012,.074],[-.012,.088],[.012,.088],[.012,.074],[.042,.074],[.042,0]],CAP=[[-.017,0],[-.017,.028],[.017,.028],[.017,0]];
const STICK=[[-.013,0],[-.013,.048],[.013,.048],[.013,0]],TIP=[[-.009,0],[-.009,.022],[.009,.04],[.009,0]];
/** 입술 — 화장품 코너의 표시. 앞이 +Z, 폭 w */
const lips=(x,y,z,w,t=.02)=>[ext('z',[[-.5,0],[-.3,.17],[-.1,.25],[0,.19],[.1,.25],[.3,.17],[.5,0],[.24,.05],[0,.02],[-.24,.05]].map(([u,v])=>[x+u*w,y+v*w]),t,'#c23b4b',{at:z,bevel:.004,finish:'gloss'}),
 ext('z',[[-.5,-.01],[-.24,.035],[0,.005],[.24,.035],[.5,-.01],[.32,-.17],[.13,-.25],[-.13,-.25],[-.32,-.17]].map(([u,v])=>[x+u*w,y+v*w]),R(t*1.4),'#d24c5b',{at:z,bevel:.006,finish:'gloss'})];
/** 립스틱 한 줄 — 금빛 몸통과 세 가지 붉은색 */
const lipsticks=(from,step,n,y,z,k,reds)=>[line(steps(from,step,n),y,z,STICK,.03*k/1.6,GOLD,{k,finish:'satin'}),...reds.map((m,i)=>line(steps(from,step,n,j=>j%reds.length!==i),R(y+.047*k),z,TIP,.022*k/1.6,m,{k,finish:'satin'}))];
/** 화장품 벽 진열장 — 불 켠 단 넷과 입술 표시 */
const cosmeticsWall=()=>[blk(0,.03,-.02,1.46,.06,.32,'#b9a59b',{finish:'matte'}),blk(0,.29,0,1.5,.46,.38,'#f6ede8',{finish:'satin'}),pane(0,.29,.1915,.004,.42,.004,'#b9a59b'),pane(0,.47,.194,1.46,.014,.012,GOLD,BRASS),
 ...[-1,1].map(s=>blk(s*.735,1.15,-.06,.03,1.26,.26,'#f6ede8',{finish:'satin'})),pane(0,1.15,-.183,1.44,1.26,.014,'#f3d9d5',{finish:'satin'}),
 ...[.82,1.12,1.42].flatMap(y=>[blk(0,y,-.06,1.44,.016,.25,'#fbf7f4',{finish:'gloss'}),pane(0,R(y-.013),.066,1.44,.014,.006,'#fff3da',{finish:'glow'})]),
 // 머리 위 등판과 입술
 blk(0,1.99,-.05,1.5,.42,.28,'#f6ede8',{finish:'satin'}),pane(0,1.99,.094,1.42,.35,.008,'#fff8f0',{finish:'glow'}),...lips(0,1.985,.108,.42),
 // 아래 선반부터: 크림 병, 펌프 병, 립스틱, 향수 — 사이를 띄워 하나하나 보이게
 line(steps(-.6,.2,7,i=>i%3!==0),.52,0,JAR,.1,'#e7a3a6',{k:1.9,finish:'satin'}),line(steps(-.6,.2,7,i=>i%3!==1),.52,0,JAR,.1,'#f8f4ec',{k:1.9,finish:'satin'}),line(steps(-.6,.2,7,i=>i%3!==2),.52,0,JAR,.1,'#a9cdb8',{k:1.9,finish:'satin'}),line(steps(-.6,.2,7),.615,0,LID,.105,GOLD,{k:1.9,finish:'satin'}),
 line(steps(-.63,.18,8,i=>i>2),.828,-.04,PUMP,.055,'#7fae8c',{k:1.7,finish:'gloss'}),line(steps(-.63,.18,8,i=>i<3||i>5),.828,-.04,PUMP,.055,'#f7f2e8',{k:1.7,finish:'gloss'}),line(steps(-.63,.18,8,i=>i<6),.828,-.04,PUMP,.055,'#d98b4e',{k:1.7,finish:'gloss'}),
 ...lipsticks(-.65,.1,14,1.128,-.02,2.4,['#b52f3f','#d9576b','#e58a86']),
 line(steps(-.6,.2,7,i=>i%3!==0),1.428,-.04,PERFUME,.07,'#e9a9ba',{k:1.7,finish:'gloss'}),line(steps(-.6,.2,7,i=>i%3!==1),1.428,-.04,PERFUME,.07,'#bba6d9',{k:1.7,finish:'gloss'}),line(steps(-.6,.2,7,i=>i%3!==2),1.428,-.04,PERFUME,.07,'#e8b75f',{k:1.7,finish:'gloss'}),line(steps(-.6,.2,7),1.576,-.04,CAP,.05,'#3a3230',{k:1.7,finish:'gloss'})];
/** 열어 둔 색조 팔레트 — 거울 달린 뚜껑과 색 네 칸 */
const palette=(x,y,z,turn=0,m=['#d98b86','#b9606a','#e8c2a4','#8a4a44'])=>[box(x,R(y+.009),z,.19,.016,.12,'#2f2b2d',{finish:'gloss',cornerRadius:.004,rotate:[0,turn,0]}),box(x,R(y+.06),R(z-.075),.19,.11,.012,'#2f2b2d',{finish:'gloss',cornerRadius:.004,rotate:[-.32,turn,0]}),...m.map((c,i)=>cyl(R(x+(i-1.5)*.043),R(y+.019),z,.018,.006,c,{sides:12,finish:'matte'}))];
/** 메이크업 바 — 앞(+Z)이 손님 자리. 상판 0.76, 빛나는 둥근 거울 둘과 테스터 */
const makeupBar=()=>[surface(slab(0,.745,0,2.2,.03,.72,'#fbf6f1',{r:.07,finish:'gloss'})),slab(0,.722,0,2.17,.014,.69,GOLD,{r:.06,...BRASS}),...[-1,1].flatMap(s=>[blk(s*.84,.385,-.03,.44,.66,.58,'#f0cfca',{finish:'satin'}),blk(s*.84,.03,-.03,.4,.06,.52,'#a78c84',{finish:'matte'}),...[.2,.4,.6].map(y=>pane(s*.84,y,.268,.41,.185,.014,'#f6dcd7',{finish:'satin'})),...[.26,.46,.66].map(y=>pane(s*.84,y,.279,.14,.012,.012,GOLD,BRASS))]),pane(0,.43,-.31,1.26,.56,.02,'#f0cfca',{finish:'satin'}),
 ...[-.62,.62].flatMap(x=>[disc(x,.772,-.2,.12,.022,GOLD,BRASS),cyl(x,.84,-.215,.014,.14,GOLD,{sides:12,...BRASS}),...litMirror(x,1.17,-.2,.28)]),
 // 립스틱 계단 진열
 ...[[.05,-.27],[.03,-.2],[.012,-.13]].flatMap(([h,z],i)=>[blk(0,R(.76+h),z,.6,R(h*2),.066,'#fdfaf6',{finish:'gloss'}),...lipsticks(-.26,.065,9,R(.76+h*2),z,1.7,[['#b52f3f','#c94a5a'],['#d9576b','#e58a86'],['#a83a52','#d2614f']][i])]),
 ...palette(-.3,.76,.12,.15),...palette(.28,.76,.1,-.1,['#c9a06a','#e8d3b0','#8c5a48','#d98b86']),
 cyl(.92,.83,0,.045,.14,'#f7ded9',{finish:'ceramic',sides:16}),...[[-.02,.01,'#e2a39a'],[.015,-.015,'#c98a6a'],[.02,.018,'#e8c8b8'],[-.012,-.02,'#b9606a']].flatMap(([dx,dz,m])=>[cyl(R(.92+dx),.95,dz,.005,.13,'#2f2b2d',{sides:6}),ball(R(.92+dx),1.03,dz,.017,.034,.017,m,{finish:'fabric',segments:[8,6]})]),
 ...[[-.93,.02,'#e9b8c4'],[-.98,.17,'#e8c583'],[-.83,.17,'#c9b6df']].flatMap(([x,z,m])=>[box(x,.805,z,.085,.09,.05,m,{finish:'gloss',cornerRadius:.008}),cyl(x,.868,z,.018,.036,'#3a3230',{sides:12,finish:'gloss'})])];

/** 향수 원형 진열대 — 가운데 큰 장식 향수병, 둘레에 작은 병들 */
const perfumeTable=()=>[cyl(0,.03,0,.36,.06,'#a78c84',{finish:'matte'}),cyl(0,.4,0,.42,.7,'#f0cfca',{finish:'satin'}),disc(0,.765,0,.5,.03,'#fbf6f1',{finish:'gloss'}),disc(0,.744,0,.485,.014,GOLD,BRASS),cyl(0,.83,0,.24,.1,'#fdfaf6',{finish:'gloss'}),
 box(0,1.05,0,.24,.3,.11,'#e9a9b8',{finish:'gloss',cornerRadius:.02}),pane(0,1.02,.057,.13,.1,.004,'#fbf6f1',{finish:'satin'}),cyl(0,1.215,0,.045,.03,GOLD,BRASS),box(0,1.285,0,.11,.11,.08,'#3a3230',{finish:'gloss',cornerRadius:.012}),
 ...Array.from({length:9},(_,i)=>{const a=i/9*PI*2+.2,x=R(Math.sin(a)*.38),z=R(Math.cos(a)*.38),m=['#e9b8c4','#e8c583','#c9b6df'][i%3];return [i%2?cyl(x,.835,z,.034,.11,m,{finish:'gloss',sides:16}):box(x,.83,z,.075,.1,.05,m,{finish:'gloss',cornerRadius:.008,rotate:[0,a,0]}),cyl(x,i%2?.905:.9,z,.016,.034,i%2?GOLD:'#3a3230',{finish:'gloss',sides:12})];}).flat()];

// ── 명품 ──
/** 손가방 하나 — type tote 큰 손잡이 · flap 덮개와 사슬 · bucket 둥근 자루 · box 네모 손가방. (x, y, z) 는 바닥 가운데, k 배율 */
const handbag=(x,y,z,color,type='tote',k=1,trim=GOLD)=>{const P=(u,v,w)=>[R(x+u*k),R(y+v*k),R(z+w*k)],T=(pts,r,m,o={})=>tube(pts.map(p=>P(...p)),R(r*k),m,o),leather={finish:'leather'};
 if(type==='flap')return [soft(...P(0,.1,0),R(.32*k),R(.2*k),R(.11*k),color,{radius:R(.022*k),...leather}),soft(...P(0,.145,.052),R(.322*k),R(.115*k),R(.02*k),color,{radius:R(.009*k),tone:-.16,...leather}),box(...P(0,.095,.068),R(.045*k),R(.03*k),R(.014*k),trim,{finish:'chrome'}),T([[-.14,.19,0],[-.12,.34,0],[0,.42,0],[.12,.34,0],[.14,.19,0]],.008,trim,{bend:.09,finish:'chrome'})];
 if(type==='bucket')return [lathe(...P(0,0,0),[[0,0],[.1*k,0],[.112*k,.03*k],[.1*k,.17*k],[.108*k,.225*k],[.09*k,.225*k],[.084*k,.18*k],[0,.17*k]],color,leather),T([[-.1,.2,0],[-.09,.36,0],[.09,.36,0],[.1,.2,0]],.009,color,{bend:.07,tone:-.2,...leather}),T([[-.1,.17,.03],[0,.165,.105],[.1,.17,.03]],.006,trim,{bend:.06,finish:'chrome'})];
 if(type==='box')return [ext('z',roundRect(.26,.2,.03,0,.1).map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.12*k),color,{at:z,bevel:R(.008*k),...leather}),box(...P(0,.115,.063),R(.262*k),R(.018*k),R(.008*k),trim,{finish:'chrome'}),box(...P(0,.11,.069),R(.034*k),R(.042*k),R(.01*k),trim,{finish:'chrome'}),T([[-.055,.198,0],[-.05,.255,0],[.05,.255,0],[.055,.198,0]],.01,color,{bend:.03,tone:-.2,...leather})];
 return [ext('z',[[-.14,0],[.14,0],[.185,.22],[-.185,.22]].map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.13*k),color,{at:z,bevel:R(.014*k),...leather}),box(...P(0,.2,.068),R(.36*k),R(.03*k),R(.006*k),color,{tone:-.25,...leather}),...[-.045,.045].map(w=>T([[-.085,.2,w],[-.075,.33,w],[.075,.33,w],[.085,.2,w]],.008,color,{bend:.06,tone:-.25,...leather})),box(...P(0,.165,.07),R(.03*k),R(.04*k),R(.012*k),trim,{finish:'chrome'})];};
/** 구두 한 짝 — 굽이 높은 여성화, 코가 +X. (x, y, z) 바닥 가운데 */
const heel=(x,y,z,color,k=1)=>[ext('z',[[.115,0],[.125,.022],[.08,.045],[.02,.06],[-.05,.1],[-.09,.145],[-.115,.14],[-.115,.1],[-.1,.085],[-.04,.05],[.02,.012],[.06,0]].map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.055*k),color,{at:z,bevel:R(.008*k),finish:'gloss'}),cyl(R(x-.103*k),R(y+.048*k),z,R(.007*k),R(.096*k),color,{sides:8,finish:'gloss'})];
const NICHE=[-.82,0,.82],BAGS=[['#a8433f','flap'],['#e6c79a','tote'],['#2f5f7a','box'],['#d08a4f','bucket'],['#2b2e33','flap'],['#c9566f','tote'],['#f1e9da','box'],['#4f7a5a','flap'],['#b5764a','bucket']];
/** 가방 벽장 — 불 켠 칸마다 가방 하나 */
const bagWall=()=>[blk(0,.11,0,2.52,.22,.36,'#8a6a50',{finish:'wood'}),blk(0,1.21,-.168,2.52,1.98,.024,'#8a6a50',{finish:'wood'}),blk(0,2.175,0,2.52,.05,.36,'#8a6a50',{finish:'wood'}),...[-1.245,-.415,.415,1.245].map(x=>blk(x,1.185,0,.03,1.93,.36,'#8a6a50',{finish:'wood'})),
 ...[.86,1.51].map(y=>blk(0,y,0,2.46,.024,.34,'#8a6a50',{finish:'wood'})),...NICHE.map(x=>pane(x,1.19,-.15,.79,1.9,.008,'#fbf0dc',{finish:'glow'})),
 ...[.23,.881,1.531].map(y=>pane(0,y,.182,2.52,.018,.01,GOLD,{finish:'chrome'})),...BAGS.flatMap(([m,t],i)=>handbag(NICHE[i%3],[1.523,.873,.222][Math.floor(i/3)],0,m,t,{flap:1.32,tote:1.3,box:1.6,bucket:1.35}[t]))];
/** 유리 진열장 — 금빛 틀, 안에 가방과 구두 */
const bagCase=()=>[blk(0,.025,0,1.24,.05,.5,'#3a322c',{finish:'matte'}),blk(0,.3,0,1.3,.5,.56,'#efe6d8',{finish:'stone'}),blk(0,.562,0,1.32,.024,.58,GOLD,{finish:'steel'}),blk(0,.58,0,1.27,.014,.53,'#6b2f38',{finish:'fabric'}),
 ...[-1,1].flatMap(sx=>[-1,1].map(sz=>blk(sx*.648,.92,sz*.278,.014,.7,.014,GOLD,{finish:'chrome'}))),pane(0,.92,-.283,1.28,.69,.006,'#cfe0e4',{finish:'glass'}),pane(0,.92,.283,1.28,.69,.005,'#f4fafb',{finish:'glass'}),holed('y',rect(1.32,.58),[rect(1.27,.53)],.018,GOLD,{at:1.279,finish:'chrome'}),
 blk(-.38,.627,-.04,.36,.08,.26,'#f3ead9',{finish:'satin'}),...handbag(-.38,.667,-.04,'#23262a','flap',1.05),blk(.08,.667,.02,.3,.16,.24,'#f3ead9',{finish:'satin'}),...handbag(.08,.747,.02,'#a83f4c','box',1.1),...heel(.44,.587,.06,'#b5283a',1.15),...heel(.44,.587,-.08,'#b5283a',1.15)];

/** 벨벳 줄 — 금빛 기둥 둘 사이에 늘어진 붉은 줄 */
const velvetRope=()=>[...[-.62,.62].flatMap(x=>[lathe(x,0,0,[[0,0],[.15,0],[.15,.02],[.05,.045],[.022,.06],[.022,.88],[.04,.9],[.046,.935],[.03,.97],[0,.98]],GOLD,{finish:'chrome'}),cyl(R(x*.955),.84,0,.018,.05,GOLD,{rotate:[0,0,PI/2],sides:12,finish:'chrome'})]),tube([[-.6,.84,0],[-.4,.64,0],[0,.55,0],[.4,.64,0],[.6,.84,0]],.02,'#a3303c',{bend:.3,finish:'fabric'})];

// ── 팝업스토어 ──
/** 아치 — 겹겹이 색이 다른 무대 아치. 가운데는 비어 있다 */
const archBand=(ro,ri,z,t,material,o={})=>ext('z',[[ro,0],...arc(0,1.35,ro,0,180,28),[-ro,0],[-ri,0],...arc(0,1.35,ri,180,0,28),[ri,0]],t,material,{at:z,bevel:.012,...o});
/** 팝업 무대 아치 — 가운데 판 앞에 화면을 건다. 테두리에 전구 */
const popupArch=()=>[archBand(1.7,1.46,-.07,.24,'#e2604a',{finish:'satin'}),archBand(1.46,1.23,0,.24,'#f0917c',{finish:'satin'}),archBand(1.23,1.0,.07,.24,'#f7c9bb',{finish:'satin'}),
 ext('z',[[1.01,.01],...arc(0,1.35,1.01,0,180,24),[-1.01,.01]],.05,'#fbeedd',{at:-.03,finish:'satin'}),...[-1.56,1.56].flatMap(x=>[.35,.75,1.15].map(y=>ball(R(x*1.013),y,.055,.045,.045,.03,'#fff3cf',{finish:'glow',segments:[10,8]}))),...[25,55,90,125,155].map(a=>{const t=a*PI/180;return ball(R(Math.cos(t)*1.58),R(1.35+Math.sin(t)*1.58),.055,.045,.045,.03,'#fff3cf',{finish:'glow',segments:[10,8]});})];
/** 운동화 옆모습 — 코가 +X, 길이 1(배율로 키운다). 갑피 · 밑창 · 옆 무늬 */
const SHOE={sole:[[-.5,.0],[.4,.0],[.49,.05],[.5,.1],[.44,.13],[.1,.12],[-.3,.17],[-.5,.17],[-.53,.1]],upper:[[-.5,.16],[-.3,.16],[.1,.11],[.44,.12],[.49,.16],[.45,.23],[.33,.28],[.2,.32],[.08,.42],[-.02,.52],[-.13,.53],[-.2,.45],[-.3,.42],[-.4,.47],[-.47,.55],[-.52,.53],[-.51,.36]],
 stripe:[[-.28,.17],[-.12,.15],[.02,.36],[-.06,.41]],toe:[[.2,.115],[.44,.12],[.49,.16],[.45,.23],[.36,.265],[.28,.2]]};
/** 운동화 한 짝 — 밑창 가운데 (x, y, z), 길이 k · 폭 w. fine 이면 곡선을 더 매끈하게(대형 조형물) */
const shoeSide=(x,y,z,k,w,{upper='#e2604a',sole='#f7f4ec',mark='#fbeedd',toe,flip=1,fine=0}={})=>{const at=list=>(fine?smooth(list,fine):list).map(([u,v])=>[R(x+u*k*flip),R(y+v*k)]);
 return [ext('z',at(SHOE.sole),R(w*1.08),sole,{at:z,bevel:R(Math.min(.03,k*.02)),finish:'satin'}),ext('z',at(SHOE.upper),w,upper,{at:z,bevel:R(Math.min(.06,k*.03)),finish:'fabric'}),ext('z',at(SHOE.stripe),R(w+.012*Math.min(1,k*2)),mark,{at:z,bevel:0,finish:'satin'}),...(toe?[ext('z',at(SHOE.toe),R(w+.008*Math.min(1,k*2)),toe,{at:z,bevel:0,finish:'satin'})]:[])];};
/** 사람 키만 한 운동화 — 앞(+Z)에서 옆모습이 보인다 */
const giantShoe=()=>[...shoeSide(0,.02,0,2.1,.72,{upper:'#2f6fb0',mark:'#f2b84b',toe:'#e2604a',fine:4}),
 // 발목 구멍 · 혀 · 끈
 ext('y',roundRect(.62,.42,.18,-.6,0),.03,'#1f2f45',{at:1.0,finish:'fabric'}),soft(-.02,.98,0,.34,.42,.4,'#f7f4ec',{radius:.09,finish:'fabric',rotate:[0,0,-.55]}),...[0,1,2,3].map(i=>tube([[R(.1+i*.12),R(.93-i*.075),-.33],[R(.13+i*.12),R(1.0-i*.08),0],[R(.1+i*.12),R(.93-i*.075),.33]],.028,'#f7f4ec',{bend:.12,finish:'fabric'}))];
const SNEAKERS=[{upper:'#2f6fb0',mark:'#f2b84b',toe:'#e2604a'},{upper:'#f4f1e8',mark:'#e2604a',toe:'#f4f1e8'},{upper:'#e2604a',mark:'#fbeedd',toe:'#c94a38'},{upper:'#3b444a',mark:'#7fd0c0',toe:'#2b3236'},{upper:'#4f9f94',mark:'#fbeedd',toe:'#3d857b'},{upper:'#f2b84b',mark:'#3b444a',toe:'#dfa238'}];
/** 신발 상자 — 뚜껑이 한 겹 */
const shoeBox=(x,y,z,color,o={})=>[blk(x,R(y+.052),z,.32,.104,.2,color,{finish:'card',...o}),blk(x,R(y+.118),z,.33,.03,.21,color,{finish:'card',tone:-.18,...o})];
/** 운동화 진열 테이블 — 운동화 넷과 신발 상자 */
const sneakerTable=()=>[surface(slab(0,.725,0,1.5,.03,.8,'wood',{r:.02})),...[-.68,.68].flatMap(x=>[-.33,.33].map(z=>blk(x,.355,z,.034,.71,.034,'#3b454a',{finish:'paint'}))),slab(0,.2,0,1.36,.022,.68,'wood',{r:.004}),
 ...[[-.47,.22,0],[.02,.24,2],[.5,.22,1]].flatMap(([x,z,i])=>shoeSide(x,.742,z,.34,.12,SNEAKERS[i])),blk(-.42,.81,-.18,.44,.14,.26,'#fdfaf6',{finish:'gloss'}),...shoeSide(-.42,.882,-.18,.36,.12,SNEAKERS[4]),
 ...shoeBox(.22,.74,-.18,'#e2604a'),...shoeBox(.22,.873,-.18,'#f4f1e8'),...shoeBox(.22,1.006,-.18,'#2f6fb0'),...shoeBox(.57,.74,-.18,'#f2b84b'),...shoeBox(.57,.873,-.18,'#e2604a'),...[-.45,-.1,.25].flatMap((x,i)=>[...shoeBox(x,.212,.05,['#f4f1e8','#2f6fb0','#e2604a'][i]),...shoeBox(x,.345,.05,['#e2604a','#f4f1e8','#f2b84b'][i])])];
/** 풍선 다발 — 바닥 추에 묶여 떠 있다 */
const balloons=(colors=['#e2604a','#f2b84b','#4f9f94','#f3d3cf','#2f6fb0','#fbeedd','#e88f9c'])=>[lathe(0,0,0,[[0,0],[.09,0],[.08,.06],[.03,.09],[0,.09]],GOLD,{finish:'satin'}),...[[0,1.92,0],[-.24,1.72,.08],[.24,1.76,.04],[-.1,1.62,-.2],[.13,1.56,.2],[-.32,1.42,-.12],[.33,1.44,-.16]].flatMap(([x,y,z],i)=>[ball(x,y,z,.15,.18,.15,colors[i%colors.length],{finish:'gloss',segments:[16,12]}),tube([[x,R(y-.18),z],[R(x*.35),R(.6+(y-1.4)*.3),R(z*.35)],[0,.08,0]],.003,'#d9d2c4',{bend:.3})])];

// ── 유아휴게실 ──
/** 누운 아기 — 머리가 −Z. (x, y, z) 는 등이 닿는 곳의 가운데 */
const baby=(x,y,z,suit='#f4d58a',k=1)=>{const b=(u,v,w,a,c,d,m,o={})=>ball(R(x+u*k),R(y+v*k),R(z+w*k),R(a*k),R(c*k),R(d*k),m,{finish:'fabric',segments:[14,10],...o});
 return [b(0,.062,-.21,.072,.066,.074,'#e6bfa2',{finish:'satin'}),b(0,.098,-.245,.055,.034,.05,'#5a4436'),b(0,.058,-.02,.082,.06,.13,suit),...[-1,1].flatMap(s=>[b(s*.105,.06,-.09,.03,.03,.075,suit,{rotate:[0,s*.75,0]}),b(s*.155,.066,-.15,.022,.02,.024,'#e6bfa2'),b(s*.06,.055,.15,.036,.036,.085,suit,{rotate:[0,s*.35,0]}),b(s*.09,.062,.245,.024,.03,.03,'#e6bfa2')])];};
/** 기저귀 교환대 — 난간 두른 매트에 아기가 누워 있고, 서랍 · 기저귀 · 물티슈. 사람은 앞(+Z)에 선다 */
const changingTable=()=>[blk(0,.03,-.01,1.14,.06,.56,'#a79a88',{finish:'matte'}),blk(0,.45,0,1.2,.78,.62,'#fbf7ee',{finish:'satin'}),...[-.395,0,.395].flatMap(x=>[.25,.62].map(y=>pane(x,y,.317,.385,.355,.016,x?'#fbf7ee':'#f2d3b4',{finish:'satin'}))),...[-.395,0,.395].flatMap(x=>[.3,.68].map(y=>cyl(x,y,.332,.017,.018,'wood',{rotate:[PI/2,0,0],sides:12}))),surface(slab(0,.852,0,1.24,.026,.66,'wood',{r:.03})),
 // 매트와 도톰한 양옆 난간
 soft(-.14,.885,0,.86,.05,.58,'#a9d6cb',{radius:.02,crown:.006,finish:'leather'}),...[-1,1].map(s=>soft(-.14,.935,s*.26,.86,.1,.09,'#8cc6b8',{radius:.04,finish:'leather'})),soft(-.54,.935,0,.09,.1,.5,'#8cc6b8',{radius:.04,finish:'leather'}),
 ...baby(-.14,.91,0,'#f4d58a',1.15).map(p=>({...p,position:[R(-.14+(p.position[2])),p.position[1],R(-(p.position[0]+.14))],...(p.rotate?{rotate:[0,R(p.rotate[1]+PI/2),0]}:{rotate:[0,PI/2,0]})})),
 // 기저귀 · 물티슈
 ...[0,1,2,3].map(i=>soft(.47,R(.888+i*.036),-.1,.22,.034,.2,i%2?'#f7f4ee':'#e9f1f3',{radius:.012,finish:'fabric'})),box(.47,.91,.17,.2,.09,.13,'#7fb7d1',{finish:'satin',cornerRadius:.015}),slab(.47,.957,.17,.1,.01,.06,'#fbf7ee',{r:.02}),
 // 모빌
 tube([[-.6,.86,-.27],[-.6,1.62,-.27],[-.5,1.72,-.2],[-.14,1.72,0]],.012,'#fbf7ee',{bend:.1,finish:'paint'}),cyl(-.14,1.695,0,.15,.012,'wood',{sides:20}),...[['#f2b84b',.12,0],['#e88f9c',0,.12],['#7fb7d1',-.12,0],['#8cc6b8',0,-.12]].flatMap(([m,dx,dz],i)=>[cyl(R(-.14+dx),1.62,dz,.002,.14,'#d9d2c4',{sides:6}),ball(R(-.14+dx),R(1.53-i%2*.03),dz,.042,.042,.042,m,{finish:'satin',segments:[12,8]})])];
const WING=[[-.62,0],[.5,0],[.5,1.0],...arc(0,1.0,.5,0,90,6),[-.62,1.5]];
/** 주름 잡힌 커튼 */
const drape=(x0,x1,z,amp,pitch,y0,y1,material,o={})=>{const n=Math.max(6,Math.round((x1-x0)/pitch*8)),near=[],far=[];for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,w=Math.sin((x-x0)/pitch*PI*2)*amp;near.push([R(x),R(z+w+.008)]);far.push([R(x),R(z+w-.008)]);}return ext('y',[...near,...far.reverse()],R(y1-y0),material,{at:R((y0+y1)/2),crease:55,...o});};
/** 수유 부스 — 둥근 칸막이 안의 안락의자. 커튼은 한쪽으로 걷혀 있다. 앞(+Z)이 열린 쪽 */
const nursingBooth=()=>[...[-1,1].map(s=>ext('x',WING,.05,'#f1c9b4',{at:s*.72,bevel:.01,finish:'fabric'})),pane(0,1.0,-.595,1.4,2.0,.05,'#f8ebdf',{finish:'fabric'}),
 // 뒷벽의 달과 별 — 아기 방의 표시
 cyl(-.02,1.72,-.566,.13,.012,'#f2c55c',{rotate:[PI/2,0,0],finish:'satin'}),cyl(.045,1.755,-.562,.11,.014,'#f8ebdf',{rotate:[PI/2,0,0],finish:'fabric'}),...[[-.32,1.82],[.3,1.62],[-.36,1.5]].map(([x,y])=>ball(x,y,-.565,.03,.03,.012,'#f2c55c',{finish:'satin',segments:[8,6]})),
 tube([[-.72,1.86,.46],[.72,1.86,.46]],.014,GOLD,BRASS),...[-1,1].map(s=>cyl(s*.72,.94,.46,.018,1.88,GOLD,{sides:12,...BRASS})),drape(-.7,-.42,.46,.035,.07,.05,1.85,'#e9a892',{finish:'fabric'}),
 // 안락의자
 soft(0,.24,-.06,.72,.3,.64,'#b9cdbb',{radius:.05,finish:'fabric'}),surface(soft(0,.42,-.03,.5,.13,.56,'#c9dac9',{radius:.05,crown:.012,finish:'fabric'})),...[-1,1].map(s=>soft(s*.31,.44,-.05,.13,.36,.62,'#b9cdbb',{radius:.055,finish:'fabric'})),soft(0,.74,-.36,.72,.66,.17,'#b9cdbb',{radius:.07,finish:'fabric',rotate:[-.14,0,0]})];
/** 유모차 — 담요를 덮은 아기가 앉아 있다. 앞(+Z)이 가는 쪽 */
const stroller=()=>[...[-1,1].flatMap(s=>[...wheel(s*.25,.14,-.3,.14,{width:.04,hub:'#dfe4e6'}),...wheel(s*.2,.095,.38,.095,{width:.036,hub:'#dfe4e6'}),tube([[s*.23,.95,-.52],[s*.24,.72,-.32],[s*.22,.42,.1],[s*.2,.12,.38]],.014,'#4a5257',{bend:.08,finish:'paint'}),tube([[s*.25,.15,-.3],[s*.23,.46,-.06]],.013,'#4a5257',{finish:'paint'})]),tube([[-.23,.95,-.52],[-.2,1.0,-.57],[.2,1.0,-.57],[.23,.95,-.52]],.017,'#8a6a4c',{bend:.05,finish:'leather'}),
 soft(0,.2,-.02,.38,.11,.42,'#5a6468',{radius:.03,finish:'fabric'}),soft(0,.48,.06,.38,.09,.5,'#6f8f9f',{radius:.04,finish:'fabric'}),soft(0,.68,-.2,.38,.46,.09,'#6f8f9f',{radius:.04,finish:'fabric',rotate:[-.45,0,0]}),soft(0,.44,.33,.34,.07,.2,'#6f8f9f',{radius:.03,finish:'fabric',rotate:[.5,0,0]}),
 // 차양 — 뒤로 젖힌 둥근 덮개
 ext('x',[...arc(-.24,.74,.34,72,186,10),...arc(-.24,.74,.315,186,72,10)],.46,'#e2a05a',{at:0,bevel:.003,finish:'fabric'}),...[-1,1].map(s=>ext('x',[[-.24,.74],...arc(-.24,.74,.325,72,186,10)],.012,'#d18f4b',{at:s*.224,bevel:0,finish:'fabric'})),
 ball(0,.82,-.12,.07,.068,.068,'#e6bfa2',{finish:'satin'}),ball(0,.862,-.145,.06,.038,.055,'#5a4436',{finish:'fabric'}),soft(0,.6,.06,.32,.16,.44,'#f7e3c4',{radius:.06,crown:.02,finish:'fabric'}),tube([[-.19,.66,.05],[-.17,.7,.2],[.17,.7,.2],[.19,.66,.05]],.014,'#4a5257',{bend:.06,finish:'paint'})];

// ── 픽업 ──
/** 종이 쇼핑백 — 바닥 가운데 (x, y, z) */
const paperBag=(x,y,z,w,h,d,color,trim='#f7f4ec')=>[ext('z',[[-w/2,0],[w/2,0],[w*.52,h],[-w*.52,h]].map(([u,v])=>[R(x+u),R(y+v)]),d,color,{at:z,bevel:.003,finish:'card'}),pane(x,R(y+h*.5),R(z+d/2+.003),R(w*.5),R(h*.32),.004,trim,{finish:'matte'}),...[-1,1].map(s=>tube([[R(x-w*.2),R(y+h-.01),R(z+s*d*.44)],[R(x-w*.16),R(y+h+.09),R(z+s*d*.36)],[R(x+w*.16),R(y+h+.09),R(z+s*d*.36)],[R(x+w*.2),R(y+h-.01),R(z+s*d*.44)]],.005,'#8a7a66',{bend:.04}))];
/** 택배 상자 — 테이프와 송장 */
const parcel=(x,y,z,w,h,d,tone=0)=>[blk(x,R(y+h/2),z,w,h,d,'#c39a66',{finish:'card',...(tone?{tone}:{})}),blk(x,R(y+h+.0015),z,R(w*.16),.003,R(d+.004),'#e8d9b8',{finish:'satin'}),pane(R(x+w*.2),R(y+h*.55),R(z+d/2+.002),R(w*.34),R(h*.42),.003,'#f7f4ec',{finish:'matte'})];
/** 무인 픽업 라커 — 가운데 선반(윗면 0.95)에 키오스크를 놓는다. 열린 칸에 상자와 쇼핑백 */
function lockerBank(){
 const D=.54,Z=D/2,WHITE='#eef1f1',ACCENT='#2f77b5',out=[blk(0,.04,-.01,3.36,.08,D-.04,'#3a444a',{finish:'matte'})],doors=[];
 const cell=(x,y,w,h,kind)=>{const cx=R(x+w/2),cy=R(y+h/2);
  if(kind==='open'||kind==='bag'){doors.push(pane(cx,cy,R(Z-.04),R(w-.012),R(h-.012),.004,'#26313a',{finish:'matte'}),side(R(x+.006),cy,R(Z+w*.44),R(w*.88),R(h-.014),.016,WHITE,{finish:'paint'}));if(kind==='open')doors.push(...parcel(cx,R(y+.012),R(Z-.1),R(w*.72),R(h*.62),.2));else doors.push(...paperBag(cx,R(y+.012),R(Z-.1),R(w*.62),R(h*.58),.16,'#e2604a'));return;}
  doors.push(pane(cx,cy,R(Z+.006),R(w-.012),R(h-.012),.014,kind==='tint'?ACCENT:WHITE,{finish:'paint',bevel:.002}),pane(R(x+w-.05),cy,R(Z+.0145),.014,R(Math.min(.09,h*.4)),.004,kind==='tint'?'#dfeaf3':'#55636b',{finish:'matte'}));};
 for(const s of [-1,1]){out.push(blk(s*.985,1.08,-.02,1.43,2.0,D-.04,'#55636b',{finish:'paint'}));
  const x0=s<0?-1.695:.275,rows=[[['n',.5],['n',.5],['n',.5],['n',.5]],[['n',.28],['tint',.28],['n',.28],['n',.36],['n',.4],['n',.4]],[['n',.6],['n',.3],['n',.3],['tint',.3],['n',.5]]];
  // 양쪽 가운데 줄에서 한 칸씩 열려 있다 — 왼쪽은 상자, 오른쪽은 쇼핑백
  rows.forEach((col,c)=>{let y=.085;const w=1.42/3;for(const [k,h]of col){const hit=c===1&&Math.abs(y-(s<0?.925:.985))<.02;cell(x0+c*w,y,w,h,hit?(s<0?'open':'bag'):k);y=R(y+h);}});}
 // 가운데 — 키오스크 자리
 out.push(blk(0,.51,-.02,.53,.86,D-.04,ACCENT,{finish:'paint'}),surface(slab(0,.938,0,.53,.024,D,'#dfe4e6',{r:.01,finish:'satin'})),pane(0,1.37,-.22,.53,.84,.02,'#26313a',{finish:'satin'}),blk(0,1.94,-.02,.53,.28,D-.04,ACCENT,{finish:'paint'}),pane(0,1.795,.18,.44,.012,.03,'#fff6dc',{finish:'glow'}),
  // 상자 그림 — 택배 표시
  pane(0,1.94,.243,.16,.13,.006,'#f7f4ec',{finish:'satin'}),pane(0,1.94,.247,.03,.13,.004,ACCENT),pane(0,1.985,.247,.16,.008,.004,ACCENT));
 return [...out,...doors,blk(0,2.1,-.01,3.4,.04,D-.02,'#3a444a',{finish:'paint'})];
}
/** 인도 대기 선반 — 이름표 붙은 쇼핑백과 상자 */
const pickupShelf=()=>[...[-1,1].map(s=>blk(s*.835,.62,0,.03,1.24,.4,'#e9ecec',{finish:'satin'})),blk(0,.62,-.19,1.64,1.24,.02,'#dfe5e8',{finish:'satin'}),...[.07,.47,.87,1.245].map(y=>blk(0,y,0,1.64,.024,.4,'wood')),
 ...[[-.62,'#e2604a'],[-.31,'#f7f4ec'],[.02,'#2f77b5'],[.33,'#f2b84b'],[.64,'#e2604a']].flatMap(([x,m])=>paperBag(x,.882,0,.24,.25,.13,m,m==='#f7f4ec'?'#e2604a':'#f7f4ec')),
 ...parcel(-.56,.482,0,.4,.22,.28),...parcel(-.12,.482,0,.36,.28,.26,-.1),...parcel(.24,.482,0,.28,.16,.24),...paperBag(.6,.482,0,.26,.26,.14,'#4f9f94'),
 ...parcel(-.5,.082,0,.5,.3,.3,-.06),...parcel(.05,.082,0,.42,.24,.3),...parcel(.55,.082,0,.44,.32,.3,-.1)];

// ── 정육 · 수산 ──
/** 점들을 돌려 옮긴다 — 평면에 눕힌 고기 · 생선의 방향 */
const turned=(list,deg,cx,cz,k=1)=>{const a=deg*PI/180,c=Math.cos(a)*k,s=Math.sin(a)*k;return list.map(([u,v])=>[R(cx+u*c-v*s),R(cz+u*s+v*c)]);};
const STEAK=smooth([[-.11,0],[-.09,.07],[0,.085],[.09,.05],[.115,-.02],[.06,-.07],[-.05,-.062]],3),FISH=smooth([[-.21,0],[-.15,.05],[0,.068],[.12,.042],[.165,.014],[.235,.06],[.225,0],[.235,-.055],[.165,-.012],[.12,-.038],[0,-.06],[-.15,-.045]],3),FISHBACK=smooth([[-.15,.015],[-.1,.045],[0,.06],[.12,.036],[.15,.012],[0,.02]],3);
/** 두툼한 고기 한 점 — 흰 기름 테두리 안의 붉은 살과 마블링 */
const steak=(x,y,z,deg,k=1,red='#b23a3a')=>[ext('y',turned(STEAK,deg,x,z,k*1.1),.028,'#f0ddd0',{at:R(y+.014),bevel:.006,finish:'satin'}),ext('y',turned(STEAK,deg,x,z,k*.94),.034,red,{at:R(y+.018),bevel:.006,finish:'gloss'}),ext('y',turned([[-.05,-.01],[.05,.02],[.052,.028],[-.05,0]],deg,x,z,k),.003,'#f0ddd0',{at:R(y+.0365),bevel:0})];
/** 생선 한 마리 — 옆으로 누워 있다. 머리가 −X */
const fish=(x,y,z,deg,k=1,body='#c3ced3',back='#4f6f82')=>{const [[ex,ez]]=turned([[-.16,.012]],deg,x,z,k);return [ext('y',turned(FISH,deg,x,z,k),R(.05*k),body,{at:R(y+.025*k),bevel:R(.018*k),finish:'gloss'}),ext('y',turned(FISHBACK,deg,x,z,k),R(.052*k),back,{at:R(y+.0275*k),bevel:R(.016*k),finish:'gloss'}),cyl(ex,R(y+.052*k),ez,R(.011*k),.006,'#1e2429',{sides:10,finish:'gloss'})];};
/** 대면 판매용 냉장 진열대의 몸통 — 손님은 앞(+Z), 직원은 뒤. 뒤쪽 받침대 윗면이 1.18 */
const serviceCase=(band,deck)=>[blk(0,.04,-.02,1.98,.08,.86,'#3a444a',{finish:'matte'}),blk(0,.41,0,2.04,.66,.94,'#f1f3f2',{finish:'satin'}),pane(0,.52,.4735,2.04,.2,.008,band,{finish:'satin'}),blk(0,.765,.02,2.04,.05,.92,'#cfd6d8',{finish:'steel'}),blk(0,.8,.09,1.98,.02,.68,deck,{finish:'satin'}),
 blk(0,.98,-.37,2.04,.38,.03,'#dfe5e6',{finish:'satin'}),surface(slab(0,1.165,-.33,2.04,.03,.3,'#dfe5e6',{r:.01,finish:'steel'})),pane(0,1.143,-.19,1.9,.012,.03,'#fff6e0',{finish:'glow'}),...[-1,1].map(s=>ext('x',[[-.36,.79],[.46,.79],[.4,1.04],[-.2,1.15],[-.36,1.15]],.016,'#dfeef2',{at:s*1.01,bevel:0,finish:'glass'})),
 ext('x',[[.452,.79],[.46,.79],[.4,1.04],[.392,1.04]],2.0,'#eef7f9',{at:0,bevel:0,finish:'glass'}),tube([[-1.0,1.045,.396],[1.0,1.045,.396]],.008,'silver')];
const TRAY=(x,z,w,d,m='#f6f7f5')=>blk(x,.819,z,w,.016,d,m,{finish:'satin'});
const LEAVES=(x)=>[...[-.17,-.02,.13,.28,.4].map((z,i)=>ball(x,.838,z,.028,.022,.07,i%2?'#4f8f4a':'#63a356',{finish:'matte',segments:[8,6]}))];
/** 정육 진열대 — 등심 · 삼겹살 · 갈비 · 다진 고기 · 소시지 · 통닭 */
const meatCase=()=>[...serviceCase('#b5323a','#fdfdfb'),...[-.66,0,.66].flatMap(x=>[TRAY(x,.1,.56,.62)]),...LEAVES(-.33),...LEAVES(.33),
 // 스테이크
 ...steak(-.78,.828,-.06,10,1.15),...steak(-.54,.828,-.06,-15,1.15),...steak(-.78,.828,.2,-8,1.15,'#a83438'),...steak(-.54,.828,.2,20,1.15),
 // 삼겹살 — 붉은 살과 흰 기름이 겹겹
 ...[[-.13,-.08],[.13,-.08]].flatMap(([x,z])=>['#e08d8a','#f8ebe2','#d9706f','#f8ebe2','#e08d8a'].map((m,i)=>blk(x,R(.838+i*.018),z,.21,.018,.2,m,{finish:'gloss'}))),
 // 갈비 — 뼈가 박힌 붉은 살
 ...[-.15,0,.15].flatMap(x=>[slab(x,.846,.23,.115,.034,.28,'#b8413f',{r:.02,finish:'gloss'}),...[-.08,.02,.12].map(d=>cyl(x,.866,R(.21+d),.024,.012,'#f3e6d3',{sides:14,finish:'satin'}))]),
 // 소시지와 통닭
 ...[-.12,-.02,.08].map((z,i)=>lathe(.52,.853,z,Array.from({length:4},(_,k)=>[[.006,k*.075-.15],[.026,k*.075-.135],[.029,k*.075-.112],[.026,k*.075-.09],[.006,k*.075-.075]]).flat(),['#b5573f','#c9694a','#b5573f'][i],{rotate:[0,0,PI/2],finish:'gloss'})),
 ...[.53,.79].flatMap(x=>[ball(x,.895,.27,.085,.07,.1,'#efd2a2',{finish:'satin'}),...[-1,1].map(s=>ball(R(x+s*.07),.885,.35,.03,.034,.055,'#e9c48e',{finish:'satin',segments:[10,8]}))]),soft(.82,.868,-.04,.24,.08,.24,'#c65a55',{radius:.03,crown:.02,finish:'matte'})];
/** 붉은 게 — 집게가 +Z */
const crab=(x,y,z,k=1)=>[ext('y',turned(smooth([[-.075,0],[-.05,.05],[0,.06],[.05,.05],[.075,0],[.04,-.045],[-.04,-.045]],2),0,x,z,k),R(.04*k),'#cf4f3a',{at:R(y+.03*k),bevel:R(.012*k),finish:'gloss'}),...[-1,1].flatMap(s=>[...[-.03,.005,.04].map(d=>tube([[R(x+s*.06*k),R(y+.03*k),R(z+d*k)],[R(x+s*.13*k),R(y+.055*k),R(z+d*1.6*k)],[R(x+s*.17*k),R(y+.004),R(z+d*2*k)]],R(.008*k),'#c4452f',{radial:6,finish:'gloss'})),ball(R(x+s*.1*k),R(y+.035*k),R(z+.095*k),R(.028*k),R(.02*k),R(.042*k),'#d95f45',{finish:'gloss',segments:[10,8]})])];
/** 수산 진열대 — 얼음 위의 고등어 · 도미 · 연어 · 게 */
const fishCase=()=>[...serviceCase('#2f77b5','#cfe6ef'),soft(0,.835,.09,1.96,.07,.66,'#eef7fa',{radius:.02,crown:.02,finish:'gloss'}),...[[-.9,.36],[-.35,.38],[.12,.37],[.5,.38],[.92,.35],[-.05,-.18],[.45,-.17],[.93,-.1],[-.93,-.1],[.03,.1]].map(([x,z],i)=>box(x,.872,z,.06,.05,.055,'#ffffff',{finish:'glass',rotate:[i*.4,i*.7,i*.3]})),
 ...[-.84,-.7,-.56,-.42].flatMap(x=>fish(x,.868,.09,78,1.25,'#c9d3d7','#3f6a86')),...fish(-.1,.872,-.05,8,1.45,'#e88f86','#d2584f'),...fish(-.08,.872,.2,-6,1.45,'#e88f86','#d2584f'),
 // 연어 — 주황 살과 흰 결
 ...[-.04,.25].flatMap(z=>[slab(.42,.892,z,.3,.055,.2,'#f08a55',{r:.04,finish:'gloss'}),...[-.09,-.03,.03,.09].map(d=>blk(R(.42+d),.921,z,.008,.003,.18,'#fbd9bf'))]),...crab(.8,.872,-.03,1.15),...crab(.8,.872,.24,1.15)];
/** 수조 — 두 층의 푸른 물속에 활어와 게 */
const fishTank=()=>[blk(0,.16,0,1.8,.32,.6,'#e6ebec',{finish:'satin'}),pane(0,.16,.303,1.5,.12,.006,'grille'),...[-1,1].flatMap(sx=>[-1,1].map(sz=>blk(sx*.885,.96,sz*.285,.03,1.28,.03,'silver'))),...[.34,.94,1.585].map(y=>blk(0,y,0,1.8,.04,.6,'silver')),pane(0,.95,-.275,1.74,1.2,.02,'#2b86b0',{finish:'satin'}),...[.62,1.24].flatMap(y=>[blk(0,R(y+.02),-.07,1.735,.52,.36,'#4aa9cf',{finish:'glass',bevel:0}),...[-1,1].map(s=>side(s*.87,R(y+.02),0,.54,.55,.006,'#dff2f8',{finish:'glass'})),blk(0,R(y-.245),0,1.735,.02,.52,'#e2d6b8',{finish:'matte'})]),
 ...[[-.6,.68,1,'#e2a24a'],[-.15,.6,-1,'#c9d3d7'],[.3,.72,1,'#8a7a5f'],[.64,.6,-1,'#c9d3d7'],[-.5,1.3,-1,'#c9d3d7'],[0,1.2,1,'#d2584f'],[.48,1.32,1,'#c9d3d7']].map(([x,y,f,m])=>ext('z',FISH.map(([u,v])=>[R(x+u*1.35*f),R(y+v*1.35)]),.06,m,{at:.2,bevel:.02,finish:'gloss'})),...crab(-.15,.395,.1,1),...crab(.42,1.015,.12,1),blk(0,1.625,0,1.82,.04,.62,'#3f4a50',{finish:'satin'})];
/** 고기 거는 봉 — 벽에 건다. 갈비짝 · 뒷다리 · 소시지 */
const meatRail=()=>[tube([[-.85,.86,.0],[.85,.86,.0]],.016,'silver',{finish:'chrome'}),...[-.8,.8].map(x=>tube([[x,.86,0],[x,.86,-.14]],.014,'silver')),pane(0,.5,-.145,1.8,1.0,.012,'#eef1f0',{finish:'steel'}),...[-.62,-.2,.2,.62].map(x=>tube([[x,.88,.01],[x,.84,.03],[x,.77,.0],[x,.74,.03]],.008,'silver',{bend:.03,finish:'chrome'})),
 ...[-.62,.2].flatMap(x=>[ext('z',smooth([[-.13,.02],[-.15,.3],[-.1,.62],[0,.74],[.09,.64],[.14,.36],[.12,.06],[0,-.01]],3).map(([u,v])=>[R(x+u),R(v+.0)]),.11,'#b8413f',{at:0,bevel:.03,finish:'gloss'}),...[.14,.24,.34,.44,.54].map(y=>tube([[R(x-.12),y,.056],[x,R(y+.03),.064],[R(x+.11),y,.056]],.011,'#f3e2d0',{radial:6,finish:'satin'}))]),
 ...[-.2,.62].flatMap(x=>[lathe(x,0,0,[[0,.1],[.09,.12],[.135,.22],[.125,.38],[.07,.56],[.035,.66],[.03,.74],[0,.75]],'#c9694f',{finish:'gloss'}),cyl(x,.735,0,.034,.05,'#f3e6d3',{sides:14,finish:'satin'}),lathe(x,0,0,[[.092,.115],[.139,.215],[.133,.3],[.09,.3]],'#f0d9c4',{finish:'satin'})])];

// ── 와인 ──
/** 맞닿은 동그라미 한 줄 — 눕힌 병의 몸통(또는 목)이 앞을 본다 */
const beads=(xs,y,z,r,depth,material,o={})=>{const up=xs.flatMap(x=>arc(x,y,r,172,8,6)),down=[...xs].reverse().flatMap(x=>arc(x,y,r,-8,-172,6));return ext('z',[...up,...down],depth,material,{at:z,bevel:0,...o});};
/** [병 색, 목 껍질 색] */
const WINES=[['#1f3a2c','#8a2436'],['#2b1f1c','#c9a566'],['#3f5a34','#e8dfc4'],['#1f3a2c','#23262a']];
const BOTTLE=[[-.038,0],[-.038,.19],[-.03,.215],[-.014,.235],[-.014,.31],[.014,.31],[.014,.235],[.03,.215],[.038,.19],[.038,0]],LABEL=[[-.0385,0],[-.0385,.075],[.0385,.075],[.0385,0]];
/** 포도송이 — 와인 코너의 표시 */
const grapes=(x,y,z,k=1)=>[...[[-.045,.03],[0,.035],[.045,.03],[-.024,-.008],[.024,-.008],[0,-.045]].map(([u,v])=>ball(R(x+u*k),R(y+v*k),z,R(.027*k),R(.027*k),R(.02*k),'#7a3f7f',{finish:'gloss',segments:[10,8]})),ext('z',smooth([[0,.055],[.03,.1],[.08,.095],[.06,.06]],3).map(([u,v])=>[R(x+u*k),R(y+v*k)]),.012,'#5f8f4a',{at:z,finish:'satin'}),tube([[x,R(y+.05*k),z],[R(x-.012*k),R(y+.1*k),z]],R(.005*k),'#6b4a34')];
/** 와인 벽장 — 단마다 목을 앞으로 하고 누운 병 아홉, 맨 위에는 세워 둔 병 */
const wineRack=()=>{const xs=steps(-.52,.13,9),W='#b98a5e',wood={finish:'wood'},back=[blk(0,.05,-.01,1.24,.1,.34,'#6b4a34',{finish:'satin'}),pane(0,1.13,-.17,1.24,2.1,.02,'#8a6244',wood),...[-1,1].map(s=>blk(s*.605,1.13,0,.03,2.1,.36,W,wood)),blk(0,2.185,0,1.26,.05,.38,W,wood)];
 const rows=Array.from({length:6},(_,i)=>{const y=R(.235+i*.215),[glass,foil]=WINES[i%4];return [blk(0,R(y-.062),0,1.18,.018,.34,W,wood),beads(xs,y,-.02,.057,.24,glass,{finish:'gloss'}),...xs.map((x,k)=>cyl(x,y,.165,.022,.15,k%5===2?WINES[(i+1)%4][1]:foil,{rotate:[PI/2,0,0],sides:10,finish:'satin'}))];}).flat();
 return [...back,...rows,blk(0,1.46,0,1.18,.022,.34,W,wood),line(xs,1.472,0,BOTTLE,.08,'#1f3a2c',{k:1.12,finish:'gloss'}),line(xs,1.53,0,LABEL,.084,'#f3ead6',{k:1.12,finish:'matte'}),line(xs,1.775,0,[[-.0165,0],[-.0165,.045],[.0165,.045],[.0165,0]],.036,'#8a2436',{k:1.12,finish:'satin'}),pane(0,2.0,.172,1.18,.32,.02,W,wood),...grapes(0,1.98,.195,1.7),pane(0,1.835,.1,1.16,.012,.02,'#fff0cf',{finish:'glow'})];};
/** 와인잔 — 담긴 와인까지 */
const wineGlass=(x,y,z,k=1,wine='#8a2436')=>[lathe(x,y,z,[[0,0],[.036,0],[.034,.004],[.006,.012],[.005,.09],[.022,.105],[.04,.14],[.041,.165],[.033,.21]].map(p=>p.map(n=>R(n*k))),'#e9f1f3',{finish:'glass'}),lathe(x,R(y+.1*k),z,[[0,.002],[.02,.006],[.036,.04],[.037,.06],[0,.06]].map(p=>p.map(n=>R(n*k))),wine,{finish:'gloss'})];
/** 세워 둔 와인병 — 상표와 목 껍질까지 */
const wineBottle=(x,y,z,k=1,glass='#1f3a2c',foil='#8a2436')=>[lathe(x,y,z,[[0,0],[.037,0],[.038,.01],[.038,.19],[.03,.215],[.014,.235],[.014,.31],[0,.31]].map(p=>p.map(n=>R(n*k))),glass,{finish:'gloss'}),cyl(x,R(y+.11*k),z,R(.0388*k),R(.08*k),'#f3ead6',{finish:'matte',sides:20}),cyl(x,R(y+.285*k),z,R(.0155*k),R(.055*k),foil,{finish:'satin',sides:16})];
/** 오크통 시음 테이블 — 통 위의 둥근 상판에 잔과 병, 치즈 */
const wineBarrel=()=>[lathe(0,0,0,[[0,0],[.27,0],[.29,.04],[.335,.26],[.345,.44],[.335,.62],[.29,.84],[.27,.88],[0,.88]],'#a5744a',{finish:'wood'}),...[[.08,.305],[.25,.338],[.63,.338],[.8,.305]].map(([y,r])=>cyl(0,y,0,r,.035,'#3f4649',{finish:'steel'})),surface(disc(0,.945,0,.5,.035,'#8a5a3a',{finish:'wood'})),cyl(0,.905,0,.12,.05,'#3f4649',{finish:'satin'}),
 ...wineGlass(-.24,.963,.2,1.25),...wineGlass(0,.963,.3,1.25,'#e6cf8a'),...wineGlass(.26,.963,.14,1.25),...wineBottle(-.16,.963,-.18,1.15),...wineBottle(.05,.963,-.24,1.15,'#3f5a34','#e8dfc4'),slab(.29,.972,-.16,.22,.018,.15,'#d3b38a',{r:.02}),ext('y',[[.22,-.2],[.33,-.2],[.33,-.1]],.05,'#f0c95f',{at:1.006,bevel:.004,finish:'satin'})];
/** 나무 상자에 담긴 와인 — 짚 위로 병목이 보인다 */
const wineCrates=()=>{const crate=(x,y,z,n)=>{const W=.52,D=.36,H=.24,wood={finish:'wood'};return [holed('y',rect(W,D,x,z),[rect(W-.036,D-.036,x,z)],H,'#c79a66',{at:R(y+H/2),bevel:.002,...wood}),blk(x,R(y+.02),z,W-.03,.03,D-.03,'#b98a58',wood),...[.075,.165].map(h=>pane(x,R(y+h),R(z+D/2+.001),W,.006,.003,'#7d5a3a')),soft(x,R(y+.17),z,W-.04,.05,D-.04,'#e3cd96',{radius:.015,crown:.01,finish:'matte'}),
  ...steps(-.18,.12,4).flatMap(dx=>[-.08,.08].flatMap(dz=>{const [g,f]=WINES[(n+Math.round((dx+.18)*10))%4];return [cyl(R(x+dx),R(y+.235),R(z+dz),.036,.09,g,{sides:14,top:.5,finish:'gloss'}),cyl(R(x+dx),R(y+.32),R(z+dz),.0145,.1,f,{sides:10,finish:'satin'})];}))];};
 return [...crate(-.3,0,0,0),...crate(.3,0,.02,1),...crate(-.02,.38,0,2),...[-1,1].map(s=>blk(s*.2,.31,0,.03,.14,.3,'#b98a58',{finish:'wood'})),blk(-.02,.37,0,.56,.02,.38,'#b98a58',{finish:'wood'})];};

// ── 피킹 ──
/** 플라스틱 바구니 — 안이 빈 상자 */
const tote=(x,y,z,w,h,d,color)=>[holed('y',rect(w,d,x,z),[rect(w-.03,d-.03,x,z)],h,color,{at:R(y+h/2),bevel:.002,finish:'satin'}),blk(x,R(y+.012),z,w-.02,.02,d-.02,color,{finish:'satin',tone:-.25}),holed('y',rect(w+.024,d+.024,x,z),[rect(w-.03,d-.03,x,z)],.022,color,{at:R(y+h-.012),bevel:.002,finish:'satin',tone:.12})];
/** 우유갑 */
const milk=(x,y,z,m='#5a9fd0')=>[blk(x,R(y+.1),z,.085,.2,.085,'#fbfbf8',{finish:'satin'}),pane(x,R(y+.09),R(z+.0435),.085,.07,.003,m),ext('z',[[x-.0425,y+.2],[x+.0425,y+.2],[x+.008,y+.25],[x-.008,y+.25]],.085,m,{at:z,bevel:0,finish:'satin'})];
const GROCERY=[(x,y,z)=>[...milk(x-.09,y,z-.04),soft(x+.07,y+.1,z+.03,.16,.12,.1,'#d9a05a',{radius:.045,finish:'matte'}),ball(x-.07,y+.07,z+.08,.045,.045,.045,'#d2584f',{finish:'gloss',segments:[12,8]})],
 (x,y,z)=>[...[-.07,-.02,.03].map((d,i)=>tube([[x+d,y+.06,z+.09],[x+d*1.3,y+.2,z],[x+d*2,y+.3,z-.09]],.017,i%2?'#4f8f4a':'#6fae5a',{radial:6,finish:'matte'})),blk(x+.08,y+.12,z,.11,.2,.07,'#e8b83f',{finish:'satin'}),ball(x-.08,y+.07,z+.08,.05,.045,.05,'#e8893a',{finish:'satin',segments:[12,8]})],
 (x,y,z)=>[blk(x-.07,y+.13,z,.12,.22,.08,'#c9473a',{finish:'satin'}),...[.04,.11].map(d=>cyl(x+d,y+.11,z-.03,.033,.18,'#9fd0e6',{sides:14,finish:'gloss'})),...[.04,.11].map(d=>cyl(x+d,y+.215,z-.03,.016,.03,'#2f77b5',{sides:10})),soft(x+.05,y+.08,z+.08,.17,.07,.09,'#f3e3b8',{radius:.03,finish:'satin'})]];
/** 약 상자 — 흰 상자에 색 띠 */
const pills=(x,y,z,w,h,d,m)=>[blk(x,R(y+h/2),z,w,h,d,'#fbfbf8',{finish:'satin'}),blk(x,R(y+h*.3),z,R(w+.002),R(h*.26),R(d+.002),m,{finish:'satin',bevel:0})];
const PHARMA=[(x,y,z)=>[...pills(x-.08,y+.02,z,.12,.16,.08,'#3f9f7a'),...pills(x+.06,y+.02,z-.02,.14,.12,.09,'#2f77b5'),...pills(x+.04,y+.02,z+.09,.16,.07,.06,'#e2604a')],(x,y,z)=>[...pills(x-.06,y+.02,z,.16,.14,.1,'#7a5aa8'),...[.06,.12].flatMap(d=>[cyl(x+d,y+.09,z-.02,.028,.12,'#b5703a',{sides:14,finish:'gloss'}),cyl(x+d,y+.165,z-.02,.022,.03,'#fbfbf8',{sides:14})])],(x,y,z)=>[...pills(x-.09,y+.02,z-.02,.1,.18,.1,'#2f77b5'),...pills(x+.03,y+.02,z-.02,.1,.14,.1,'#3f9f7a'),...pills(x,y+.02,z+.1,.2,.06,.05,'#e8b83f')]];
/** 피킹 트롤리 — 두 단에 주문별 바구니 여섯. food 장보기 · drug 의약품. 미는 사람은 뒤(−Z) */
function pickTrolley(kind){
 const fill=kind==='drug'?PHARMA:GROCERY,colors=kind==='drug'?['#7fb7d1','#dfe8ec','#7fb7d1','#dfe8ec','#7fb7d1','#dfe8ec']:['#2f77b5','#e8b83f','#c9473a','#4f9f5a','#2f77b5','#e8b83f'],out=[];
 for(const sx of [-1,1])for(const sz of [-1,1])out.push(...wheel(sx*.5,.075,sz*.25,.075,{width:.035}),tube([[sx*.54,.13,sz*.27],[sx*.54,1.0,sz*.27]],.014,'silver'));
 for(const y of [.2,.72])out.push(blk(0,y,0,1.12,.03,.58,'silver'),...[-1,1].map(s=>tube([[-.54,R(y+.07),s*.28],[.54,R(y+.07),s*.28]],.008,'silver',{radial:6})));
 out.push(tube([[-.54,.98,-.27],[-.54,1.06,-.34],[.54,1.06,-.34],[.54,.98,-.27]],.016,'#2b3236',{bend:.05,finish:'rubber'}));
 let n=0;for(const y of [.215,.735])for(const x of [-.36,0,.36]){out.push(...tote(x,y,0,.33,.24,.5,colors[n]),...fill[n%3](x,R(y+.03),n>2?.05:.08),pane(x,R(y+.1),.263,.12,.07,.004,'#fbfbf8',{finish:'matte'}));n++;}
 return out;
}
/** 피킹 선반 — 비스듬한 네 단에 상품 상자, 단마다 꺼낼 자리를 알리는 불빛 */
function pickShelf(kind){
 const W=1.8,out=[],drug=kind==='drug',tones=drug?['#dfe8ec','#7fb7d1','#dfe8ec','#7fb7d1']:['#2f77b5','#4f9f5a','#e8b83f','#c9473a'];
 for(const sx of [-1,1])for(const sz of [-1,1]){const h=sz<0?1.52:1.96;out.push(blk(sx*(W/2-.02),R(h/2),sz*.27,.04,h,.04,drug?'#e6ebec':'#3f5f86',{finish:'paint'}));}
 out.push(pane(0,1.92,.28,W-.08,.09,.02,drug?'#3f9f7a':'#e8893a',{finish:'paint'}));
 [.2,.62,1.04,1.46].forEach((y,row)=>{
  out.push(ext('x',[[-.29,y+.05],[.29,y-.02],[.29,y-.045],[-.29,y+.025]],W-.06,'silver',{at:0,bevel:0}),pane(0,R(y-.035),.298,W-.06,.05,.012,'#fbfbf8',{finish:'satin'}));
  [-.66,-.22,.22,.66].forEach((x,i)=>{const lit=(i*3+row*2)%7===0;out.push(cyl(x,R(y-.035),.307,.016,.008,lit?'#48c774':'#8a959a',{rotate:[PI/2,0,0],sides:12,finish:lit?'glow':'matte'}));
   if(drug){ // 약 — 색 띠를 두른 상자가 줄지어 있다
    const m=['#2f77b5','#3f9f7a','#e2604a','#7a5aa8','#e8b83f'][(i+row*2)%5],h=[.2,.15,.24,.17][(i+row)%4];out.push(line(steps(x-.135,.135,3),R(y+.0),.13,[[-.06,0],[-.06,h],[.06,h],[.06,0]],.2,'#fbfbf8',{finish:'satin'}),line(steps(x-.135,.135,3),R(y+.045),.13,[[-.0605,0],[-.0605,h*.3],[.0605,h*.3],[.0605,0]],.204,m,{finish:'satin'}));
   }else{const pickOne=(i+row)%4; // 장보기 — 우유 · 과일 · 물 · 상자
    if(pickOne===0)out.push(line(steps(x-.12,.12,3),y,.13,[[-.046,0],[-.046,.19],[-.01,.24],[.01,.24],[.046,.19],[.046,0]],.2,'#fbfbf8',{finish:'satin'}),line(steps(x-.12,.12,3),R(y+.05),.13,[[-.0465,0],[-.0465,.07],[.0465,.07],[.0465,0]],.204,'#5a9fd0',{finish:'satin'}));
    else if(pickOne===1)out.push(...tote(x,R(y-.005),.1,.36,.13,.34,tones[row]),...[[-.1,.02],[0,.02],[.1,.02],[-.05,.14],[.05,.14],[-.05,0]].map(([u,v],k)=>ball(R(x+u),R(y+.13+(k%2)*.02),R(.05+v),.055,.05,.055,row%2?'#d2584f':'#e8893a',{finish:'satin',segments:[10,8]})));
    else if(pickOne===2)out.push(line(steps(x-.135,.09,4),y,.13,[[-.036,0],[-.036,.18],[-.014,.21],[-.014,.245],[.014,.245],[.014,.21],[.036,.18],[.036,0]],.2,'#a9d6e8',{finish:'gloss'}),line(steps(x-.135,.09,4),R(y+.215),.13,[[-.016,0],[-.016,.035],[.016,.035],[.016,0]],.04,'#2f77b5'));
    else out.push(line(steps(x-.11,.22,2),y,.13,[[-.095,0],[-.095,.25],[.095,.25],[.095,0]],.2,tones[(row+1)%4],{finish:'satin'}),line(steps(x-.11,.22,2),R(y+.1),.13,[[-.06,0],[-.06,.09],[.06,.09],[.06,0]],.206,'#fbf3de',{finish:'satin'}));}
  });
 });
 return out;
}

// ── 자동차 ──
/** 축소 차체 옆모습 — 색상 견본. 길이 k(m), 앞이 +X */
const MINI={body:[[-.5,.09],[-.52,.16],[-.5,.22],[-.36,.235],[.22,.225],[.42,.19],[.5,.15],[.5,.08],[.44,.06],[-.46,.06]],cabin:[[-.4,.23],[-.24,.335],[-.08,.35],[.06,.335],[.25,.222]]};
/** 색상 견본 차 한 대 */
const miniCar=(x,y,z,k,color)=>[ext('z',smooth(MINI.body,3).map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.3*k),color,{at:z,bevel:R(.05*k),finish:'gloss'}),ext('z',MINI.cabin.map(([u,v])=>[R(x+u*k),R(y+v*k)]),R(.24*k),'#26313a',{at:z,bevel:R(.03*k),finish:'gloss'}),...[-.3,.3].map(u=>cyl(R(x+u*k),R(y+.075*k),z,R(.075*k),R(.32*k),'#1e2326',{rotate:[PI/2,0,0],sides:16,finish:'rubber'}))];
/** 알로이 휠 — 타이어 · 다섯 살 · 허브. 앞이 +Z */
const alloy=(x,y,z,r,spokes=5,tone='#c9d1d5')=>{const pts=[];for(let i=0;i<spokes;i++){const a=i/spokes*PI*2+PI/2,w=PI/spokes*.42;for(const [q,b]of [[.2,-PI/spokes],[.68,-w*.55],[.68,w*.55]])pts.push([R(x+Math.cos(a+b)*r*q),R(y+Math.sin(a+b)*r*q)]);}
 const ring=(q,n=32)=>Array.from({length:n},(_,i)=>{const a=i/n*PI*2;return [R(x+Math.cos(a)*r*q),R(y+Math.sin(a)*r*q)];});
 return [holed('z',ring(1),[ring(.7)],.17,'#23282b',{at:z,bevel:.02,finish:'rubber'}),holed('z',ring(.72),[ring(.63)],.15,tone,{at:z,bevel:.004,finish:'chrome'}),cyl(x,y,R(z-.05),R(r*.66),.02,'#3a4246',{rotate:[PI/2,0,0],finish:'satin'}),ext('z',pts,.04,tone,{at:R(z+.05),bevel:.008,finish:'chrome'}),cyl(x,y,R(z+.07),R(r*.13),.03,'#3a4246',{rotate:[PI/2,0,0],sides:16})];};
const PAINTS=['#f1f1ee','#2b3034','#a8433c','#2f5f93','#8a9398','#c9a24b','#4f6a52','#6b3f5a'];
/** 색상 · 휠 · 가죽을 고르는 벽 */
const carColorWall=()=>[blk(0,1.1,-.12,3.3,2.1,.05,'#f4f3ef',{finish:'satin'}),blk(0,.045,-.09,3.3,.09,.12,'#3b4247',{finish:'matte'}),pane(0,2.12,-.088,3.3,.05,.02,'#3b4247',{finish:'satin'}),pane(0,2.08,-.075,3.2,.014,.03,'#fff4dc',{finish:'glow'}),blk(0,1.08,-.085,.012,1.9,.02,'#c9cdcd'),
 ...PAINTS.flatMap((m,i)=>{const x=R(-1.24+(i%2)*.74),y=R(1.62-Math.floor(i/2)*.42);return [blk(x,y,0,.68,.02,.2,'wood'),...miniCar(x,R(y+.01),0,.62,m)];}),
 ...alloy(.4,1.62,0,.27,5),...alloy(.99,1.62,0,.27,7,'#8e989d'),...[['#2b2d2f',.27],['#8a4a35',.6],['#d8c3a2',.93],['#a83a3a',1.26],['#6f7a80',.27],['#efe9dd',.6],['#5a3a2c',.93],['#3f566b',1.26]].map(([m,x],i)=>soft(x,i<4?.98:.64,-.06,.29,.29,.05,m,{radius:.03,crown:.0,round:2,finish:'leather'})),blk(.76,.36,-.02,1.32,.03,.16,'wood'),...[['#5a4334',.3],['#a5744a',.6],['#c9ced0',.9],['#2b2d2f',1.2]].map(([m,x])=>blk(x,.4,-.02,.24,.05,.1,m,{finish:m==='#c9ced0'?'steel':m==='#2b2d2f'?'gloss':'wood'}))];
/** 큰 리본 — 가운데 (x, y, z), 앞에서 보인다 */
const bow=(x,y,z,k,m='#c22f3b')=>{const loop=s=>[[.02,.05],[.2,.24],[.42,.27],[.52,.16],[.44,.03],[.22,-.01]].map(([u,v])=>[u*s*k,v*k]),shrink=(l,q)=>{const cx=l.reduce((n,p)=>n+p[0],0)/l.length,cy=l.reduce((n,p)=>n+p[1],0)/l.length;return l.map(([u,v])=>[cx+(u-cx)*q,cy+(v-cy)*q]);},at=l=>l.map(([u,v])=>[R(x+u),R(y+v)]);
 return [...[-1,1].map(s=>holed('z',at(smooth(loop(s),4)),[at(smooth(shrink(loop(s),.72),4))],R(.24*k),m,{at:z,bevel:R(.012*k),finish:'satin'})),soft(x,R(y+.08*k),z,R(.17*k),R(.17*k),R(.28*k),m,{radius:R(.05*k),finish:'satin',tone:-.1})];};
/** 리본을 두른 새 차 */
const carGift=()=>{const roof=[[-2.24,.62],[-2.19,1.09],[-1.88,1.63],[-1.2,1.71],[.3,1.69],[1.18,1.08],[1.98,.99],[2.26,.82]],band=[...roof,...[...roof].reverse().map(([z,y])=>[z,R(y-.03)])];
 return [...car({kind:'suv',color:'#f1efe9',light:true}),ext('x',band,.17,'#c22f3b',{at:0,bevel:.004,finish:'satin'}),blk(0,1.045,1.5,1.72,.02,.17,'#c22f3b',{finish:'satin'}),...[-1,1].map(s=>side(s*.937,.82,1.5,.17,.36,.016,'#c22f3b',{finish:'satin'})),...bow(0,1.06,1.5,1.25),...[-1,1].map(s=>ext('y',[[s*.04,1.62],[s*.2,1.6],[s*.42,2.02],[s*.31,2.0],[s*.24,2.1]],.02,'#d6404b',{at:1.03,bevel:.004,finish:'satin'}))];};
/** 리프트에 올린 승용차 — 아래에 받침 팔 넷. 기둥은 lift-post, 띄우는 높이는 놓을 때 정한다 */
const carRaised=()=>[...car({kind:'sedan',color:'#4a8068'}),...[-1,1].flatMap(sx=>[-1,1].flatMap(sz=>[tube([[sx*1.0,.13,sz*.4],[sx*.62,.13,sz*.98]],.045,'#e8b83f',{finish:'paint'}),cyl(sx*.62,.18,sz*.98,.07,.09,'#2b3236',{sides:16,finish:'rubber'})])),tube([[.18,.2,1.5],[.2,.17,0],[.3,.18,-1.2],[.42,.22,-2.1]],.035,'#8e989d',{bend:.3,finish:'steel'}),box(.32,.18,-1.75,.3,.12,.46,'#a9b2b6',{finish:'steel',cornerRadius:.04}),box(0,.17,1.35,.8,.09,.5,'#4a5257',{finish:'paint',cornerRadius:.02})];
/** 두 기둥 리프트의 기둥 하나 — 팔이 +X 로 나온다. 받침대(캐리지)는 차 높이에 맞춰 올라가 있다 */
const liftPost=()=>[blk(-.02,.015,0,.46,.03,.56,'#3a444a',{finish:'paint'}),blk(-.1,1.36,0,.22,2.66,.32,'#e8b83f',{finish:'paint'}),blk(0,1.36,0,.03,2.6,.17,'#4a5257',{finish:'matte'}),blk(-.1,2.71,0,.26,.05,.36,'#3a444a',{finish:'paint'}),...[.35,.62,.89].map(y=>pane(-.1,y,.1625,.222,.11,.004,'#2b3236',{finish:'paint'})),
 blk(.07,1.72,0,.14,.5,.3,'#3a444a',{finish:'paint'}),...[-1,1].map(s=>tube([[.1,1.71,s*.1],[.21,1.71,s*.36]],.045,'#e8b83f',{finish:'paint'})),box(-.1,1.3,.2,.16,.26,.09,'#eef1f1',{finish:'satin',cornerRadius:.01}),cyl(-.1,1.36,.248,.022,.012,'#48a35a',{rotate:[PI/2,0,0],sides:12}),cyl(-.1,1.27,.248,.022,.012,'#c9473a',{rotate:[PI/2,0,0],sides:12})];
/** 타이어 거치대 — 두 단에 세운 타이어 */
const tireRack=()=>{const row=(y,r)=>{const p=[];for(let i=0;i<6;i++){const a=-.66+i*.225;p.push([.19,a],[r-.025,a],[r,a+.03],[r,a+.09],[r-.014,a+.1],[r,a+.11],[r,a+.17],[r-.025,a+.2],[.19,a+.2]);}return [lathe(0,R(y+r),0,p,'#262b2e',{rotate:[0,0,-PI/2],finish:'rubber'}),cyl(0,R(y+r),0,.17,1.33,'#0f1214',{rotate:[0,0,PI/2],finish:'matte'})];};
 return [...[-1,1].flatMap(sx=>[...[-1,1].map(sz=>blk(sx*.74,.78,sz*.23,.04,1.56,.04,'#c9473a',{finish:'paint'})),...[.1,.86].map(y=>blk(sx*.74,y,0,.036,.036,.46,'#c9473a',{finish:'paint'}))]),...[.1,.86].flatMap(y=>[-.17,.17].map(z=>tube([[-.74,y,z],[.74,y,z]],.018,'#8e989d'))),...row(.13,.31),...row(.89,.31)];};
/** 스패너 하나 */
const spanner=(x,y,k)=>ext('z',[[-.012,.05],[-.013,.36],[-.038,.385],[-.036,.43],[-.016,.44],[-.012,.405],[.012,.405],[.016,.44],[.036,.43],[.038,.385],[.013,.36],[.012,.05],...arc(0,.025,.032,60,-240,10)].map(([u,v])=>[R(x+u*k),R(y+v*k)]),.014,'#c3ccd0',{at:.05,finish:'chrome'});
/** 공구 벽판 — 크기 순 스패너 · 망치 · 드라이버, 아래 선반에 통 */
const toolBoard=()=>[pane(0,.6,0,2.0,1.2,.03,'#46606e',{finish:'paint'}),holed('z',rect(2.06,1.26,0,.6),[rect(1.98,1.18,0,.6)],.05,'#2b3236',{at:.012,finish:'paint'}),...Array.from({length:7},(_,i)=>spanner(R(-.86+i*.13),.52,R(1.3-i*.09))),...[['#c9473a',.12],['#e8b83f',.22],['#2f77b5',.32],['#4f9f5a',.42]].flatMap(([m,x])=>[cyl(x,1.0,.055,.022,.15,m,{sides:12,finish:'satin'}),cyl(x,.82,.055,.007,.22,'silver',{sides:8})]),
 tube([[.62,.62,.05],[.62,1.0,.05]],.016,'#b98a58',{finish:'wood'}),box(.62,1.03,.055,.2,.07,.06,'#3a4246',{finish:'steel',cornerRadius:.012}),tube([[.82,.62,.05],[.82,1.02,.05]],.018,'#c9473a',{finish:'rubber'}),holed('z',arc(.82,1.06,.06,0,360,16).slice(0,-1),[arc(.82,1.06,.035,0,360,16).slice(0,-1)],.03,'#c3ccd0',{at:.05,finish:'chrome'}),blk(-.45,.24,.11,.9,.02,.2,'#3a4246',{finish:'paint'}),...[['#c9473a',-.78],['#e8b83f',-.6],['#c9473a',-.42],['#2f77b5',-.24]].map(([m,x])=>cyl(x,.32,.12,.055,.14,m,{sides:16,finish:'satin'})),...steps(.12,.16,5).map((x,i)=>cyl(x,.28,.05,R(.05-i*.006),.03,'#c3ccd0',{rotate:[PI/2,0,0],sides:16,finish:'chrome'}))];

// ── 가전 · 수리 ──
/** 벽에 붙이는 가격 카드 — 글자 대신 막대 */
const priceCard=()=>[box(0,.09,0,.42,.18,.016,'#fbfbf8',{finish:'satin',cornerRadius:.004}),pane(0,.05,.0095,.36,.06,.003,'#c9473a'),pane(-.06,.135,.0095,.24,.022,.003,'#55636b'),pane(.13,.135,.0095,.08,.022,.003,'#a9b2b6')];
/** 세워 두는 가격 안내대 */
const priceStand=()=>[disc(0,.012,0,.15,.024,'#3a444a',{finish:'paint'}),cyl(0,.5,0,.012,1.0,'silver'),box(0,1.12,.012,.3,.4,.02,'#fbfbf8',{finish:'satin',cornerRadius:.006,rotate:[-.16,0,0]}),box(0,1.0,.046,.24,.1,.006,'#c9473a',{finish:'satin',rotate:[-.16,0,0]}),box(-.03,1.21,.013,.18,.03,.006,'#55636b',{finish:'matte',rotate:[-.16,0,0]}),box(0,1.15,.022,.24,.02,.006,'#a9b2b6',{finish:'matte',rotate:[-.16,0,0]})];
/** 뒷판을 연 휴대폰 — 초록 기판과 검은 배터리가 보인다 */
const openPhone=(x,y,z,k=1)=>[ext('y',roundRect(.17*k,.34*k,.026*k,x,z),.016,'#2b3034',{at:R(y+.008),bevel:.003,finish:'gloss'}),slab(R(x+.018*k),R(y+.02),R(z+.03*k),R(.09*k),.012,R(.17*k),'#14181b',{r:.008,finish:'satin'}),blk(R(x+.018*k),R(y+.0275),R(z+.03*k),R(.07*k),.003,R(.05*k),'#f2b84b'),slab(R(x),R(y+.019),R(z-.11*k),R(.14*k),.01,R(.09*k),'#2f8a5a',{r:.006,finish:'satin'}),...[[-.035,-.12],[.03,-.095],[.04,-.13]].map(([u,v])=>blk(R(x+u*k),R(y+.027),R(z+v*k),R(.026*k),.008,R(.022*k),'#c9d1d5',{finish:'steel'})),...[[-.045,.1],[-.045,0]].map(([u,v])=>blk(R(x+u*k),R(y+.02),R(z+v*k),R(.02*k),.008,R(.07*k),'#c9a566',{finish:'steel'}))];
/** 수리 작업대 — 뒤(−Z)가 엔지니어 자리. 파란 매트 위에 분해한 휴대폰과 공구, 확대경 */
const repairBench=()=>[surface(slab(0,.745,0,1.7,.03,.8,'#eef0ef',{r:.02,finish:'satin'})),...[-1,1].map(s=>blk(s*.82,.365,0,.03,.73,.72,'#dfe4e6',{finish:'satin'})),pane(0,.42,.34,1.6,.6,.02,'#5f86a8',{finish:'satin'}),blk(-.6,.42,-.1,.38,.6,.5,'#eef0ef',{finish:'satin'}),...[.24,.42,.6].map(y=>pane(-.6,y,-.355,.36,.165,.012,'#fbfbf8',{finish:'satin'})),
 // 파란 정전기 방지 매트와 분해한 휴대폰
 slab(.08,.763,-.06,.98,.006,.5,'#2f6f9f',{r:.02,finish:'rubber'}),...openPhone(-.12,.766,-.05,1.0),ext('y',roundRect(.17,.34,.026,.14,-.05),.008,'#0d1114',{at:.77,finish:'gloss'}),ext('y',roundRect(.17,.34,.026,.37,-.05),.01,'#8fb0d6',{at:.771,finish:'gloss'}),...[0,1,2].map(i=>cyl(.37,.779,R(.07-i*.045),.018,.008,'#14181b',{sides:16,finish:'gloss'})),
 // 드라이버 · 핀셋 · 나사 접시
 tube([[-.32,.775,.08],[-.32,.775,-.06]],.012,'#c9473a',{finish:'satin'}),tube([[-.32,.773,-.06],[-.32,.773,-.17]],.004,'silver'),tube([[-.38,.772,.06],[-.375,.772,-.14]],.005,'silver',{finish:'chrome'}),cyl(.52,.772,.12,.05,.014,'#f4f6f5',{sides:20,finish:'ceramic'}),...[[.505,.11],[.53,.13],[.52,.1]].map(([x,z])=>ball(x,.782,z,.006,.005,.006,'silver',{segments:[6,4]})),
 // 부품 서랍 · 확대경 스탠드
 blk(.7,.86,-.06,.22,.2,.4,'#dfe4e6',{finish:'satin'}),...[-.16,-.03,.1].flatMap((z,i)=>[.81,.9].map(y=>side(.586,y,z-.02,.115,.075,.01,['#5f86a8','#e8b83f','#5f86a8'][i],{finish:'satin'}))),cyl(-.62,.775,.2,.07,.03,'#3a444a',{finish:'paint'}),tube([[-.62,.78,.2],[-.62,1.18,.2],[-.3,1.32,.06]],.012,'#3a444a',{bend:.05,finish:'paint'}),holed('y',arc(-.2,.02,.12,0,360,20).slice(0,-1),[arc(-.2,.02,.085,0,360,20).slice(0,-1)],.03,'#fbfbf8',{at:1.3,finish:'satin'}),holed('y',arc(-.2,.02,.108,0,360,20).slice(0,-1),[arc(-.2,.02,.09,0,360,20).slice(0,-1)],.006,'#fff6dc',{at:1.283,finish:'glow'}),cyl(-.2,1.3,.02,.085,.008,'#dff0f6',{finish:'glass',sides:20})];
/** 휴대폰 분해도 — 뒷판부터 화면까지 겹겹이 떨어진 벽 조형물 */
const phoneLayers=()=>{const P=(i,z)=>[R(-.66+i*.33),z],body=(x,z,m,t=.03,o={})=>ext('z',roundRect(.46,.94,.07,x,.55),t,m,{at:z,bevel:.006,finish:'gloss',...o});
 const [a,za]=P(0,-.12),[b,zb]=P(1,-.03),[c,zc]=P(2,.06),[d,zd]=P(3,.15),[e,ze]=P(4,.24);
 return [pane(0,.55,-.18,2.1,1.1,.03,'#eef1f2',{finish:'satin'}),body(a,za,'#7fa3cf'),...[.86,.74,.62].map(y=>cyl(R(a-.13),y,R(za+.022),.045,.02,'#1b2126',{rotate:[PI/2,0,0],finish:'gloss'})),body(b,zb,'#2b3034'),pane(R(b-.01),.82,R(zb+.021),.38,.3,.014,'#2f8a5a',{finish:'satin'}),...[[-.13,.88],[-.02,.76],[-.14,.75]].map(([u,y])=>pane(R(b+u),y,R(zb+.032),.08,.07,.012,'#c9d1d5',{finish:'steel'})),pane(R(b-.03),.42,R(zb+.022),.28,.44,.02,'#11151a',{finish:'satin'}),pane(R(b-.03),.52,R(zb+.034),.2,.07,.004,'#f2b84b'),
  holed('z',roundRect(.46,.94,.07,c,.55),[roundRect(.4,.88,.05,c,.55)],.05,'#b3bcc1',{at:zc,bevel:.006,finish:'chrome'}),pane(c,.55,zc,.41,.02,.03,'#b3bcc1',{finish:'steel'}),body(d,zd,'#141a20',.016),ext('z',roundRect(.42,.9,.055,d,.55),.004,'#3f8fd0',{at:R(zd+.01),bevel:0,finish:'glow'}),body(e,ze,'#dcecf3',.012,{finish:'glass'}),holed('z',roundRect(.46,.94,.07,e,.55),[roundRect(.43,.91,.06,e,.55)],.014,'#8fa3ad',{at:ze,bevel:0,finish:'chrome'}),...[a,b,c,d].map((x,i)=>tube([[x,.06,-.16],[x,.06,[za,zb,zc,zd][i]]],.008,'silver'))];};
/** 부품 서랍장 — 칸칸이 색 띠 */
const partsCabinet=()=>[blk(0,.9,0,1.3,1.8,.34,'#5b6a73',{finish:'paint'}),...Array.from({length:8},(_,i)=>{const y=R(.1+i*.21);return [line(steps(-.52,.26,5),y,.176,[[-.12,0],[-.12,.19],[.12,.19],[.12,0]],.02,i%3===1?'#e8b83f':'#eef1f1',{finish:'satin'}),line(steps(-.52,.26,5),R(y+.11),.188,[[-.05,0],[-.05,.045],[.05,.045],[.05,0]],.008,'#8a959a',{finish:'matte'})];}).flat()];

// ── 안경 ──
/** 안경테 앞모습 — 폭 1 을 k(m)로. square 는 모난 정도, sun 이면 테 안에 짙은 알이 있다(부품 둘) */
const eyewear=(x,y,z,k,color,{square=0,ry=.2,t=.01,sun=false}={})=>{const lens=(cx,from,to,q,n)=>Array.from({length:n+1},(_,i)=>{const a=(from+(to-from)*i/n)*PI/180,p=2/(2+square*4),c=Math.cos(a),s=Math.sin(a);return [R(x+(cx+Math.sign(c)*Math.abs(c)**p*.225*q)*k),R(y+Math.sign(s)*Math.abs(s)**p*ry*q*k)];}),outline=[...lens(-.265,22,338,1,14),...lens(.265,202,518,1,14)];
 const rim=holed('z',outline,[lens(-.265,0,360,.76,14).slice(0,-1),lens(.265,0,360,.76,14).slice(0,-1)],t,color,{at:z,bevel:0,finish:'gloss'});
 return sun?[rim,ext('z',[...lens(-.265,22,338,.9,14),...lens(.265,202,518,.9,14)],R(t*.5),'#20262b',{at:z,bevel:0,finish:'gloss'})]:rim;};
const FRAMES=['#23262a','#7a4a2c','#c9a566','#a83f3a','#2f5f93','#4f6a52'];
/** 안경 벽 — 불 켠 단마다 안경테가 줄지어 있다 */
const glassesWall=()=>[blk(0,.23,0,1.6,.46,.36,'wood'),pane(0,.23,.183,.006,.4,.004,'#6b5a48'),pane(0,.43,.184,1.56,.012,.01,GOLD,BRASS),blk(0,.02,0,1.56,.04,.3,'#3a444a',{finish:'matte'}),blk(0,1.31,-.14,1.6,1.7,.05,'#f7f8f7',{finish:'satin'}),...[-1,1].map(s=>blk(s*.785,1.31,-.06,.03,1.7,.2,'wood')),blk(0,2.175,-.05,1.6,.05,.24,'wood'),
 ...Array.from({length:6},(_,row)=>{const y=R(.64+row*.262);return [blk(0,R(y-.05),-.055,1.53,.012,.13,'#e3eef2',{finish:'gloss'}),pane(0,R(y-.063),-.108,1.52,.014,.01,'#fff6e2',{finish:'glow'}),...steps(-.6,.24,6).map((x,i)=>eyewear(x,R(y+.012),R(.0),.205,FRAMES[(i*2+row)%6],{square:(i+row)%3===0?.8:0,ry:(i+row)%3===1?.23:.19,sun:row===3||(row*5+i)%11===0}))];}).flat()];
/** 큰 안경 간판 — 글자 없는 안경원 표시 */
const glassesSign=()=>[eyewear(0,.3,0,1.35,'#23262a',{square:.35,ry:.22,t:.05}),...[-1,1].map(s=>cyl(R(s*.358),.3,-.012,.24,.012,'#bfe0ea',{rotate:[PI/2,0,0],finish:'glass'}))];
/** 안경 진열 카운터 — 유리 속 안경테, 위에는 거울과 써 볼 안경 */
const glassesCounter=()=>[blk(0,.03,0,1.74,.06,.5,'#3a444a',{finish:'matte'}),blk(0,.33,0,1.8,.54,.58,'wood'),...[-.6,0,.6].map(x=>pane(x,.33,.293,.58,.5,.01,'wood',{tone:.12})),blk(0,.615,0,1.78,.03,.56,'#f4f6f5',{finish:'satin'}),pane(0,.78,-.28,1.78,.32,.01,'#e9eeee',{finish:'satin'}),pane(0,.78,.283,1.78,.32,.006,'#e6f1f4',{finish:'glass'}),...[-1,1].map(s=>side(s*.893,.78,0,.56,.32,.006,'#e6f1f4',{finish:'glass'})),surface(holed('y',rect(1.82,.6),[rect(1.7,.34,0,.08)],.028,'wood',{at:.955,bevel:.003})),blk(0,.952,.08,1.7,.008,.34,'#e6f1f4',{finish:'glass'}),
 ...[.16,-.02].flatMap((z,r)=>steps(-.72,.24,7).map((x,i)=>eyewear(x,.69,z,.2,FRAMES[(i+r*2)%6],{square:i%2?.8:0,sun:(i+r)%5===4}))),
 disc(.58,.982,-.14,.1,.02,'#3a444a',{finish:'paint'}),cyl(.58,1.05,-.15,.009,.13,'silver',{sides:10}),cyl(.58,1.25,-.14,.16,.016,'#3a444a',{rotate:[PI/2,0,0],finish:'satin'}),cyl(.58,1.25,-.129,.145,.01,'#c3d7e0',{rotate:[PI/2,0,0],finish:'gloss'}),slab(-.45,.978,-.12,.5,.014,.22,'#2f3d47',{r:.02,finish:'leather'}),...[-.57,-.33].map((x,i)=>eyewear(x,1.03,-.1,.2,i?'#a83f3a':'#c9a566',{square:i?.8:0}))];
/** 시력 검사 의자 — 받침 기둥과 팔에 매단 포롭터(렌즈를 바꾸는 검사 기구). 앉는 사람은 앞(+Z)을 본다 */
const eyeTestUnit=()=>[disc(0,.02,0,.34,.04,'#3a444a',{finish:'paint'}),cyl(0,.2,0,.06,.36,'silver',{finish:'chrome'}),surface(soft(0,.44,.02,.54,.12,.52,'#3f7f8a',{radius:.04,crown:.01,finish:'leather'})),soft(0,.84,-.24,.5,.66,.11,'#3f7f8a',{radius:.05,finish:'leather',rotate:[-.1,0,0]}),...[-1,1].flatMap(s=>[tube([[s*.3,.42,-.18],[s*.33,.64,-.14],[s*.33,.64,.2]],.02,'silver',{bend:.05}),soft(s*.33,.67,.04,.08,.05,.32,'#2f3d47',{radius:.02,finish:'leather'})]),slab(0,.16,.42,.34,.02,.2,'silver',{r:.03}),
 // 기둥 · 팔 · 포롭터
 blk(-.62,.3,-.1,.4,.6,.6,'#eef1f1',{finish:'satin'}),slab(-.62,.615,-.1,.46,.03,.66,'#dfe4e6',{r:.03,finish:'satin'}),box(-.62,.7,.05,.24,.14,.2,'#f4f6f5',{finish:'satin',cornerRadius:.02}),pane(-.62,.71,.153,.17,.08,.004,'#2f4f66',{finish:'gloss'}),cyl(-.62,1.2,-.28,.045,1.2,'#eef1f1',{finish:'satin'}),tube([[-.62,1.62,-.28],[-.5,1.62,.1],[0,1.6,.34],[0,1.42,.34]],.028,'#dfe4e6',{bend:.12,finish:'satin'}),
 ...[-1,1].flatMap(s=>[cyl(s*.105,1.3,.34,.1,.07,'#23282c',{rotate:[PI/2,0,0],finish:'satin'}),cyl(s*.105,1.3,.378,.062,.012,'#c9d1d5',{rotate:[PI/2,0,0],finish:'chrome'}),cyl(s*.105,1.3,.386,.026,.01,'#0f1518',{rotate:[PI/2,0,0],finish:'gloss'}),cyl(s*.19,1.35,.35,.032,.05,'#c9d1d5',{rotate:[PI/2,0,0],sides:14,finish:'chrome'})]),box(0,1.38,.34,.2,.05,.06,'#23282c',{finish:'satin',cornerRadius:.01})];
/** 시력표 — 불 켠 판에 끊긴 고리(란돌트 고리)가 아래로 갈수록 작아진다 */
const eyeChart=()=>{const ring=(x,y,r,open)=>ext('z',[...arc(x,y,r,open+22,open+338,14),...arc(x,y,r*.6,open+338,open+22,14)],.006,'#1e2429',{at:.034,bevel:0,finish:'matte'}),rows=[[.86,.062,[-.1,.1],[0,90]],[.69,.047,[-.14,0,.14],[180,270,0]],[.55,.035,[-.15,-.05,.05,.15],[90,0,180,270]],[.44,.025,[-.16,-.08,0,.08,.16],[0,180,90,270,0]]];
 return [box(0,.52,0,.56,1.04,.05,'#3a444a',{finish:'satin',cornerRadius:.015}),pane(0,.56,.0275,.5,.9,.006,'#fdfdf6',{finish:'glow'}),...rows.flatMap(([y,r,xs,turns])=>xs.map((x,i)=>ring(x,y,r,turns[i]))),pane(-.12,.22,.034,.22,.16,.006,'#c9473a',{finish:'glow'}),pane(.12,.22,.034,.22,.16,.006,'#48a35a',{finish:'glow'}),...[-.12,.12].map(x=>ring(x,.22,.045,0))];};

/** 선글라스 회전 탑 — 네 면에 안경이 걸려 있다 */
const glassesTower=()=>{const face=(p,turn)=>{const a=turn*PI/180;return {...p,position:[R(p.position[0]*Math.cos(a)+p.position[2]*Math.sin(a)),p.position[1],R(-p.position[0]*Math.sin(a)+p.position[2]*Math.cos(a))],rotate:[0,a,0]};};
 return [disc(0,.025,0,.27,.05,'#3a444a',{finish:'paint'}),cyl(0,.2,0,.03,.34,'silver'),blk(0,1.03,0,.4,1.36,.4,'#fbfbf8',{finish:'satin'}),blk(0,1.73,0,.44,.05,.44,'wood'),blk(0,.345,0,.44,.03,.44,'wood'),pane(0,1.63,.204,.3,.09,.006,'#e2604a',{finish:'satin'}),
  ...[0,90,180,270].flatMap(t=>Array.from({length:6},(_,i)=>i).flatMap(i=>eyewear(0,R(.47+i*.185),.225,.28,['#c9a566','#7a4a2c','#2f5f93','#a83f3a','#e8dfc4','#4f6a52'][(i+t/90)%6],{square:i%2?.8:.1,ry:.21,sun:true}).map(p=>face(p,t))))];};

// ── 책 ──
const COVERS=['#c9573f','#2f5f93','#e8b83f','#4f7a5a','#7a5aa8','#f1e9da','#2f8a8f','#d98b9a','#3b444a'];
/** 책등이 보이게 꽂힌 한 단 — 네 가지 색의 책이 섞여 있다 */
const spines=(x0,x1,y,z,seed=1,h=.24,d=.17)=>{let q=seed;const rand=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296),books=[];let x=x0;while(x<x1-.024){const w=.024+rand()*.024;books.push([R(x+w/2),w-.002,h*(.76+rand()*.24),Math.floor(rand()*4)]);x+=w;}
 return [0,1,2,3].map(c=>{const mine=books.filter(b=>b[3]===c);if(!mine.length)return null;const foot=.003+c*.0008,pts=mine.flatMap(([bx,w,bh])=>[[bx-w/2,y+foot],[bx-w/2,y+bh],[bx+w/2,y+bh],[bx+w/2,y+foot]].map(p=>p.map(R)));return ext('z',[...pts,[pts.at(-1)[0],y],[pts[0][0],y]],R(d-c*.006),COVERS[(seed*2+c*2)%9],{at:R(z-c*.003),bevel:0,finish:'matte'});}).filter(Boolean);};
/** 표지가 보이게 세운 책 */
const facing=(x,y,z,k,m,n)=>{const c=COVERS[(m*4+3)%9]===COVERS[m%9]?'#f7f4ec':COVERS[(m*4+3)%9];return [box(x,R(y+.125*k),z,R(.17*k),R(.25*k),R(.028*k),COVERS[m%9],{finish:'satin',rotate:[-.12,0,0]}),...(n%3===0?[cyl(x,R(y+.14*k),R(z+.014*k),R(.045*k),.006,c,{rotate:[PI/2-.12,0,0],sides:20,finish:'matte'})]:n%3===1?[box(x,R(y+.18*k),R(z+.01*k),R(.12*k),R(.06*k),.006,c,{finish:'matte',rotate:[-.12,0,0]})]:[box(R(x-.03*k),R(y+.12*k),R(z+.015*k),R(.05*k),R(.17*k),.006,c,{finish:'matte',rotate:[-.12,0,0]})])];};
/** 서점 벽 책장 — 두 단은 표지가 보이고 세 단은 책등이 보인다 */
const bookWall=()=>[blk(0,.05,-.01,1.6,.1,.32,'#6b5442',{finish:'satin'}),pane(0,1.12,-.16,1.6,2.1,.018,'wood',{tone:-.15}),...[-1,1].map(s=>blk(s*.785,1.12,0,.03,2.1,.34,'wood')),blk(0,2.185,0,1.62,.04,.36,'wood'),...[.12,.49,.86,1.25,1.64].map(y=>blk(0,R(y-.012),0,1.54,.024,.33,'wood')),pane(0,2.02,.165,1.54,.24,.018,'#2f5f73',{finish:'satin'}),
 // 머리판의 펼친 책 그림
 ...[-1,1].map(s=>ext('z',[[0,1.955],[s*.05,1.975],[s*.13,1.97],[s*.13,2.07],[s*.05,2.078],[0,2.058]],.008,'#f7f4ec',{at:.178,bevel:0,finish:'satin'})),pane(0,1.905,.1,1.52,.012,.02,'#fff2d2',{finish:'glow'}),
 ...spines(-.75,.75,.12,.05,3,.3),...spines(-.75,.75,.49,.05,7,.29),...steps(-.62,.31,5).flatMap((x,i)=>facing(x,.875,.06,1.28,i+2,i)),...steps(-.62,.31,5).flatMap((x,i)=>facing(x,1.262,.06,1.28,i*2+5,i+1)),...spines(-.75,.75,1.64,.05,11,.23)];
/** 책을 눕혀 쌓은 평대 — 표지가 위로 보이고 가운데는 소용돌이로 쌓은 책 탑 */
const bookTable=()=>{const pile=(x,z,h,m,n)=>[blk(x,R(.742+h/2),z,.185,h,.255,'#f3ecdc',{finish:'matte'}),blk(x,R(.742+h+.006),z,.195,.012,.265,COVERS[m%9],{finish:'satin'}),n%2?blk(x,R(.742+h+.0135),R(z-.05),.13,.003,.06,COVERS[(m*4+3)%9],{finish:'matte',bevel:0}):cyl(x,R(.742+h+.0135),R(z-.02),.045,.003,COVERS[(m*4+4)%9],{sides:18,finish:'matte'})];
 const spots=[[-.72,.27],[-.44,.27],[-.16,.27],[.16,.27],[.44,.27],[.72,.27],[-.72,-.02],[-.44,-.02],[.44,-.02],[.72,-.02],[-.72,-.3],[-.44,-.3],[.44,-.3],[.72,-.3]];
 return [surface(slab(0,.725,0,1.76,.034,.96,'wood',{r:.02})),blk(0,.36,0,1.5,.7,.7,'wood',{tone:.15}),blk(0,.03,0,1.44,.06,.64,'#3a444a',{finish:'matte'}),...spots.flatMap(([x,z],i)=>pile(x,z,[.05,.09,.13,.07,.11,.05,.12,.08,.1,.14,.17,.13,.15,.2][i],i,i)),
 ...Array.from({length:15},(_,i)=>ext('y',turned(rect(.25,.34),i*12,0,-.1),.031,i%2?'#f3ecdc':'#c9573f',{at:R(.758+i*.034),bevel:0,finish:'matte'})),cyl(0,1.275,-.1,.04,.03,'#c9573f',{sides:16})];};

// ── 침대 매장 ──
/** 세워 둔 매트리스 네 장 */
const mattressRack=()=>[blk(0,.04,0,1.5,.08,.9,'#3a444a',{finish:'paint'}),...[-.74,.74].flatMap(x=>[tube([[x,.06,-.38],[x,1.3,-.38],[x,1.3,.38],[x,.06,.38]],.018,'#3a444a',{bend:.05,finish:'paint'})]),...[['#f6f2e8','#c9b48e'],['#eef2f5','#8fa9bf'],['#f6f2e8','#b98a8a'],['#eef2f5','#7f9f8a']].flatMap(([m,band],i)=>{const x=R(-.53+i*.355);return [soft(x,1.08,0,.27,2.0,.86,m,{radius:.045,finish:'fabric',belly:.004}),...[-1,1].map(s=>side(R(x+s*.137),1.08,0,.72,1.7,.006,m,{finish:'fabric',tone:-.06})),box(x,1.08,0,.285,.05,.868,band,{finish:'fabric',cornerRadius:.012}),pane(x,1.62,.434,.17,.24,.004,band,{finish:'satin'})];})];
/** 매트리스 단면 견본 — 독립 스프링과 폼 층이 보인다 */
const mattressCut=()=>[blk(0,.35,0,.9,.7,.56,'wood',{tone:.1}),surface(slab(0,.715,0,.98,.03,.62,'wood',{r:.02})),soft(0,.78,0,.84,.07,.5,'#dfe6ea',{radius:.02,finish:'fabric'}),...steps(-.35,.1,8).flatMap(x=>[.17,.05].map(z=>cyl(x,.885,z,.04,.15,z>.1?'#b9c4c9':'#d3dadd',{sides:14,finish:'steel'}))),blk(0,.885,-.12,.82,.15,.22,'#e9e2d2',{finish:'fabric'}),blk(0,.985,0,.84,.05,.5,'#f2c98a',{finish:'fabric'}),blk(-.06,1.03,-.03,.72,.04,.44,'#a9cfe0',{finish:'fabric'}),soft(-.12,1.085,-.05,.6,.08,.4,'#fbf8f0',{radius:.03,crown:.01,finish:'fabric'})];

// ── 신발 ──
/** 운동화 벽 — 단마다 옆모습이 보인다 */
const shoeWall=()=>[blk(0,.05,-.02,2.3,.1,.26,'#2b3236',{finish:'matte'}),blk(0,1.12,-.13,2.3,2.04,.04,'#f1f2f0',{finish:'satin'}),blk(0,2.16,-.04,2.34,.05,.24,'#2b3236',{finish:'paint'}),...[-1,1].map(s=>blk(s*1.155,1.12,-.05,.03,2.04,.2,'#2b3236',{finish:'paint'})),
 ...Array.from({length:5},(_,row)=>{const y=R(.24+row*.38);return [blk(0,R(y-.012),-.02,2.27,.016,.2,'#cfd6d9',{finish:'steel'}),pane(0,R(y-.026),-.105,2.26,.014,.008,'#fff6e2',{finish:'glow'}),...steps(-.92,.368,6).flatMap((x,i)=>{const s=SNEAKERS[(i*2+row*3+(i>2?1:0))%6];return shoeSide(x,y,0,.29,.1,{...s,toe:undefined});})];}).flat(),pane(0,2.06,0,2.24,.09,.1,'#c9573f',{finish:'satin'})];
/** 달리는 마네킹 — 운동복 차림 */
const runner=()=>{const SKIN='#c9ced0',limb=(a,b,c,r,m)=>tube([a,b,c],r,m,{bend:.05,finish:'satin'});return [disc(0,.012,0,.36,.024,'#3a444a',{finish:'paint'}),cyl(0,.3,-.06,.014,.56,'silver'),
 soft(0,1.22,.02,.36,.5,.23,'#e2604a',{radius:.09,finish:'fabric',rotate:[.16,0,0]}),pane(0,1.24,.155,.26,.05,.004,'#fbeedd'),soft(0,.94,-.03,.33,.24,.24,'#23303c',{radius:.09,finish:'fabric'}),ball(0,1.66,.1,.095,.125,.11,SKIN,{finish:'satin'}),cyl(0,1.52,.07,.05,.1,SKIN),
 limb([-.1,.9,-.02],[-.11,.72,.34],[-.11,.4,.18],.062,SKIN),limb([.1,.9,-.03],[.11,.5,-.12],[.11,.2,-.42],.06,SKIN),soft(-.1,.84,.13,.17,.2,.3,'#23303c',{radius:.06,finish:'fabric',rotate:[-.7,0,0]}),soft(.1,.8,-.06,.17,.26,.2,'#23303c',{radius:.06,finish:'fabric'}),
 limb([-.21,1.4,.04],[-.27,1.16,-.2],[-.2,1.24,-.02],.042,SKIN),limb([.21,1.4,.04],[.27,1.2,.2],[.17,1.36,.36],.042,SKIN),box(-.11,.35,.24,.1,.09,.28,'#f2b84b',{finish:'fabric',cornerRadius:.04,rotate:[.3,0,0]}),box(.11,.16,-.47,.1,.09,.28,'#f2b84b',{finish:'fabric',cornerRadius:.04,rotate:[1.2,0,0]})];};
/** 신발을 신어 보는 벤치 — 옆에 발 거울, 아래에 신발 상자 */
const fittingBench=()=>[surface(soft(0,.42,0,1.5,.12,.5,'#3f5f86',{radius:.045,crown:.012,finish:'leather'})),blk(0,.35,0,1.44,.04,.44,'#2b3236',{finish:'paint'}),...[-.66,.66].flatMap(x=>[-.17,.17].map(z=>blk(x,.17,z,.035,.34,.035,'#2b3236',{finish:'paint'}))),...[-.42,-.04,.34].flatMap((x,i)=>[...shoeBox(x,0,0,['#e2604a','#f4f1e8','#2f6fb0'][i]),...shoeBox(x,.134,0,['#f4f1e8','#f2b84b','#e2604a'][i])])];
/** 열어 둔 신발 상자 — 속지 위의 새 운동화와 쌓아 둔 상자 */
const openShoes=()=>[...shoeBox(-.2,0,-.08,'#2f6fb0'),...shoeBox(-.2,.134,-.08,'#f4f1e8'),holed('y',rect(.36,.24,.22,.04),[rect(.34,.22,.22,.04)],.12,'#e2604a',{at:.06,bevel:0,finish:'card'}),blk(.22,.02,.04,.34,.03,.22,'#fbf8f0',{finish:'matte'}),...shoeSide(.22,.045,.09,.29,.085,SNEAKERS[1]),...shoeSide(.22,.045,-.01,.29,.085,SNEAKERS[1]),blk(.22,.02,.3,.37,.035,.23,'#e2604a',{finish:'card',tone:-.18})];

// ── 꽃 ──
/** 꽃 한 다발 — 잎 위로 둥글게 모인 꽃송이. type rose · tulip · sun · daisy */
const blooms=(x,y,z,color,type='rose',k=1,n=7)=>{const out=[cyl(x,R(y+.07*k),z,R(.05*k),R(.18*k),'#5f8f4a',{top:1.9,sides:9,finish:'matte'})];for(let i=0;i<n;i++){const a=i*2.4,d=i?R((.05+.035*(i%2))*k):0,fx=R(x+Math.cos(a)*d*1.15),fz=R(z+Math.sin(a)*d*1.15),fy=R(y+(.215-d*.55)*k+(i%3)*.012),c=i%4===3?color[1]:color[0];
  if(type==='sun')out.push(cyl(fx,fy,fz,R(.052*k),.014,'#f0b62f',{sides:10,rotate:[.3*Math.sin(a),0,-.3*Math.cos(a)],finish:'matte'}),cyl(fx,R(fy+.009),fz,R(.024*k),.012,'#5b3a22',{sides:10,rotate:[.3*Math.sin(a),0,-.3*Math.cos(a)],finish:'matte'}));
  else out.push(ball(fx,fy,fz,R((type==='tulip'?.026:.038)*k),R((type==='tulip'?.045:.034)*k),R((type==='tulip'?.026:.038)*k),c,{finish:'matte',segments:[8,6]}));}return out;};
/** 꽃을 담은 양동이 */
const pail=(x,y,z,color,type,k=1,n=7,m='#cfd6d8')=>[cyl(x,R(y+.12*k),z,R(.075*k),R(.24*k),m,{top:1.28,sides:16,finish:m==='#cfd6d8'?'steel':'satin'}),...blooms(x,R(y+.22*k),z,color,type,k*1.25,n)];
const FLOWERS=[[['#d2475a','#e58a94'],'rose'],[['#f3efe4','#f7dfe2'],'rose'],[['#f0b62f'],'sun'],[['#e58fb0','#c9568a'],'tulip'],[['#8e7cc3','#b7a6de'],'rose'],[['#f2994a','#f0c36a'],'tulip'],[['#f7c6cf','#e88f9c'],'rose'],[['#c93f4a','#e2604a'],'tulip'],[['#fbf6e6','#f2d95c'],'rose'],[['#5f8fc9','#a9c6e6'],'rose']];
/** 계단 꽃 진열대 — 양동이마다 다른 꽃 */
const flowerTier=()=>[...[[0,-.32,.62],[0,.02,.36],[0,.36,.1]].flatMap(([x,z,h])=>[blk(x,R(h-.012),z,1.7,.024,.32,'wood'),...[-.8,.8].map(sx=>blk(sx,R(h/2-.012),z,.03,R(h-.024),.3,'wood',{tone:-.12}))]),...[[-.6,-.32,.62],[-.2,-.32,.62],[.2,-.32,.62],[.6,-.32,.62],[-.6,.02,.36],[-.2,.02,.36],[.2,.02,.36],[.6,.02,.36]].flatMap(([x,z,y],i)=>pail(x,y,z,...FLOWERS[i],1.08,i===2?5:7)),...[-.42,.42].flatMap((x,i)=>pail(x,.1,.36,...FLOWERS[8+i],1.0,6))];
/** 꽃 포장대 — 포장지에 싸는 꽃다발, 색색의 포장지 롤과 리본 */
const wrapTable=()=>{const cx=-.12,cz=.08;return [surface(slab(0,.885,0,1.9,.035,.8,'wood',{r:.02})),blk(0,.43,-.02,1.76,.86,.62,'#dfe6d6',{finish:'satin'}),blk(0,.03,-.02,1.7,.06,.56,'#6b7a66',{finish:'matte'}),...[-.58,0,.58].map(x=>pane(x,.45,.295,.55,.72,.012,'#e9eee2',{finish:'satin'})),
 // 포장지 위의 꽃다발
 slab(cx,.907,cz,.66,.004,.56,'#f6e6d8',{r:.01,finish:'matte',bevel:0}),lathe(cx,1.0,R(cz-.02),[[0,-.24],[.03,-.24],[.06,-.05],[.16,.16],[.15,.16],[0,.02]],'#f3d3cf',{rotate:[PI/2,0,0],finish:'matte'}),cyl(cx,1.0,R(cz-.08),.056,.05,'#c93f4a',{rotate:[PI/2,0,0],sides:16,finish:'satin'}),...Array.from({length:14},(_,i)=>{const a=i*2.4,d=.038*Math.sqrt(i);return ball(R(cx+Math.cos(a)*d),R(1.015+Math.sin(a)*d*.85),R(cz+.16+(3.7-Math.sqrt(i))*.018),.046,.044,.04,['#d2475a','#f7c6cf','#fbf6e6','#e58fb0'][i%4],{finish:'matte',segments:[9,7]});}),...[-1,1].map(s=>ball(R(cx+s*.15),1.0,R(cz+.13),.05,.045,.06,'leaf',{segments:[8,6]})),
 // 포장지 롤 · 리본
 ...[-1,1].map(s=>blk(R(.62+s*.24),1.06,-.24,.02,.32,.14,'wood')),...[['#e88f9c',.98],['#a9cfe0',1.08],['#f2d58a',1.18]].map(([m,y])=>cyl(.62,y,-.24,.042,.46,m,{rotate:[0,0,PI/2],sides:18,finish:'matte'})),...[['#c93f4a',-.72],['#f3efe4',-.62],['#8e7cc3',-.52]].map(([m,x])=>cyl(x,.955,-.28,.052,.06,m,{rotate:[0,0,PI/2],sides:20,finish:'satin'})),tube([[-.55,.91,.2],[-.42,.91,.13]],.008,'silver',{finish:'chrome'}),tube([[-.55,.91,.13],[-.42,.91,.2]],.008,'silver',{finish:'chrome'}),...[.14,.2].map(z=>tube([[-.62,.91,z],[-.55,.91,z===.14?.13:.2]],.012,'#c93f4a')),
 ...pail(.72,.903,.16,...FLOWERS[3],.8,6,'#f3efe4')];};
/** 벽에 거꾸로 매단 말린 꽃과 리스 */
const driedFlowers=()=>[tube([[-.9,.5,.03],[.9,.5,.03]],.014,'wood',{finish:'wood'}),...[[-.72,'#c98a8a'],[-.36,'#e0c08a'],[0,'#b59ac0'],[.36,'#c97a6a'],[.72,'#d9cfa8']].flatMap(([x,m])=>[tube([[x,.5,.05],[x,.44,.05]],.004,'#8a7a66',{radial:5}),cyl(x,.36,.05,.03,.18,'#8a9a68',{top:.4,sides:8,finish:'matte'}),...[[0,.2,0],[-.045,.225,.01],[.045,.225,.0],[-.022,.17,.02],[.024,.175,.01],[0,.24,.03]].map(([dx,y,dz])=>ball(R(x+dx),y,R(.05+dz),.032,.038,.03,m,{finish:'matte',segments:[8,6]}))])];

// ── 시장 ──
/** 줄무늬 차양 — 가게 앞면 위에 낸다. 앞으로 갈수록 낮고, 끝에 알전구가 매달린다 */
const awning=()=>{const W=3.24,n=9,w=W/n;return [...Array.from({length:n},(_,i)=>ext('x',[[-.33,.5],[-.33,.53],[.33,.26],[.33,.1],[.315,.1],[.315,.235]],R(w),i%2?'#fbf4e4':'#c9473a',{at:R(-W/2+w/2+i*w),bevel:0,finish:'fabric'})),blk(0,.48,-.32,W,.06,.03,'#6b5a48',{finish:'wood'}),...[-1,0,1].map(s=>tube([[s*(W/2-.08),.14,-.3],[s*(W/2-.08),.22,.3]],.014,'#5b6468')),
 ...Array.from({length:5},(_,i)=>{const x=R((i-2)*.66);return [cyl(x,.085,.27,.004,.1,'#3a444a',{sides:6}),ball(x,.035,.27,.036,.04,.036,'#ffe9b0',{finish:'glow',segments:[10,8]})];}).flat()];};
/** 소쿠리에 담긴 채소 한 무더기 */
const basket=(x,y,z,kind,m='#c9473a')=>{const B=[lathe(x,y,z,[[0,0],[.11,0],[.165,.075],[.172,.085],[.155,.085],[.105,.018],[0,.018]],m,{finish:'satin'})],pile=(list,r,ry,rz,colors)=>list.map(([u,v,w],i)=>ball(R(x+u),R(y+.075+v),R(z+w),r,ry,rz,colors[i%colors.length],{finish:'satin',segments:[9,7]})),dome=[[-.075,0,-.05],[0,0,-.085],[.08,0,-.04],[-.085,0,.045],[0,.01,.02],[.085,0,.05],[0,0,.095],[-.03,.055,-.02],[.045,.055,.02]];
 if(kind==='long')return [...B,...[-.09,-.045,0,.045,.09].map((d,i)=>tube([[R(x-.13),R(y+.09+(i%2)*.03),R(z+d)],[R(x+.13),R(y+.1+(i%2)*.03),R(z+d*.8)]],.021,i%3?'#4f8a43':'#6fa552',{radial:7,finish:'satin'}))];
 if(kind==='carrot')return [...B,...[-.085,-.03,.03,.085].map((d,i)=>cyl(R(x+(i%2?.01:-.01)),R(y+.1+(i%2)*.025),R(z+d),.03,.24,'#e8893a',{top:.35,rotate:[0,0,PI/2],sides:10,finish:'satin'})),...[-.05,.05].map(d=>ball(R(x+.14),R(y+.12),R(z+d),.05,.025,.045,'#5f9a4a',{finish:'matte',segments:[8,6]}))];
 if(kind==='leaf')return [...B,...[[-.06,0],[.07,-.03],[0,.07],[.01,-.08]].map(([u,w],i)=>ball(R(x+u),R(y+.12),R(z+w),.085,.055,.075,i%2?'#6fae5a':'#4f8f4a',{finish:'matte',segments:[9,7]}))];
 const C={tomato:[.045,['#d2443a','#e2604a']],tangerine:[.043,['#f0952f','#f2a94b']],potato:[.05,['#c9a26a','#b58f5a']],garlic:[.036,['#f3ece0','#e6d9cc']],pepper:[.032,['#c9302f','#d8483a']],apple:[.05,['#c93f3a','#e8b04a']]}[kind];return [...B,...pile(dome,C[0],R(C[0]*(kind==='pepper'?.8:.92)),R(C[0]*(kind==='pepper'?1.9:1)),C[1])];};
/** 시장 매대 — 비스듬한 나무 판에 소쿠리 열두 개. 손님은 앞(+Z), 상인은 뒤 */
const vegStall=()=>{const rows=[[.76,-.3],[.62,.06],[.48,.42]],KIND=[['leaf','potato','garlic','leaf'],['carrot','tomato','long','tangerine'],['pepper','apple','carrot','tomato']],W=2.0;
 return [ext('x',[[-.52,.0],[.62,.0],[.62,.46],[.24,.46],[.24,.6],[-.12,.6],[-.12,.74],[-.52,.74]],W,'#a5744a',{at:0,bevel:.004,finish:'wood'}),...rows.map(([y,z])=>blk(0,R(y-.01),z,W+.04,.022,.38,'#c79a66',{finish:'wood'})),...[.16,.32].map(y=>pane(0,y,.624,W,.01,.004,'#6b4a34')),...rows.flatMap(([y,z],r)=>steps(-.74,.493,4).flatMap((x,i)=>basket(x,y,z,KIND[r][i],r===1?'#2f6fa8':'#c9473a')))];};
/** 가게 안쪽 벽 — 건어물 꾸러미 · 항아리 · 곡물 자루가 놓인 나무 선반 */
const marketBack=()=>[blk(0,1.2,-.13,4.4,2.4,.06,'#b99a74',{finish:'wood'}),...[-2.17,2.17].map(x=>blk(x,1.2,.02,.07,2.4,.36,'#7d5a3c',{finish:'wood'})),...[.5,1.0].map(y=>blk(0,y,.04,4.28,.03,.3,'#8a6244',{finish:'wood'})),
 ...steps(-1.95,.3,14).map((x,i)=>lathe(x,.516,.05,[[0,0],[.07,0],[.105,.09],[.1,.2],[.07,.25],[.08,.27],[0,.28]],i%3===1?'#6b3f2c':'#8a4f35',{finish:'gloss'})),...steps(-1.95,.3,14).filter((_,i)=>i%2===0).map((x,i)=>cyl(x,1.12,.05,.075,.2,['#c9302f','#e8b83f','#7a4a2c','#d98b4e'][i%4],{sides:18,finish:'gloss'})),...steps(-1.65,.6,7).map(x=>cyl(x,1.12,.05,.075,.2,'#f1e6cf',{sides:18,finish:'satin'})),...steps(-1.95,.3,14).map(x=>cyl(x,1.235,.05,.078,.03,'#c9473a',{sides:18,finish:'satin'})),
 // 엮어 매단 굴비
 tube([[-2.0,2.12,.1],[-.6,2.12,.1]],.012,'#6b4a34'),...steps(-1.85,.22,6).flatMap((x,i)=>[line([0],1.4,.12,[[0,0],[-.05,.1],[-.06,.3],[-.045,.55],[-.01,.68],[.01,.68],[.045,.55],[.06,.3],[.05,.1]],.05,i%2?'#d9b35a':'#c9a04a',{finish:'gloss'})].map(p=>({...p,position:[R(p.position[0]+x),p.position[1],p.position[2]]})))];
/** 바닥에 쌓은 과일 상자 — 귤 · 사과 · 배추. 배추 상자 밑의 상자는 속을 채우지 않는다 */
const fruitBoxes=()=>{const box4=(x,y,z,m,kind)=>[holed('y',rect(.52,.36,x,z),[rect(.49,.33,x,z)],.2,m,{at:R(y+.1),bevel:0,finish:'card'}),blk(x,R(y+.05),z,.49,.08,.33,'#8a6a48',{finish:'card'}),pane(x,R(y+.1),R(z+.1805),.24,.1,.002,'#fbf4e4',{finish:'matte'}),...(!kind?[]:kind==='cabbage'?[[-.13,0],[.13,0]].flatMap(([u,w])=>[ball(R(x+u),R(y+.2),R(z+w),.115,.1,.14,'#a9c97a',{finish:'matte',segments:[12,9]}),ball(R(x+u+.03),R(y+.235),R(z+w),.07,.075,.11,'#dfe9b8',{finish:'matte',segments:[10,8]})]):[-.18,-.06,.06,.18].flatMap((u,i)=>[-.1,0,.1].map((w,k)=>ball(R(x+u),R(y+.17+((i+k)%2)*.02),R(z+w),.062,.058,.058,(kind==='tangerine'?['#f0952f','#f2a94b']:['#c93f3a','#e0714a'])[(i+k)%2],{finish:'satin',segments:[9,7]}))))];
 return [...box4(-.28,0,0,'#c39a66','tangerine'),...box4(.28,0,.02,'#d8c39a','apple'),...box4(0,0,-.4,'#c39a66'),...box4(0,.2,-.4,'#c39a66','cabbage')];};
/** 앉은뱅이 저울 */
const dialScale=()=>[box(0,.09,0,.24,.18,.2,'#c9473a',{finish:'paint',cornerRadius:.015}),cyl(0,.1,.103,.075,.008,'#fbfbf8',{rotate:[PI/2,0,0],finish:'satin'}),box(.018,.115,.109,.006,.05,.004,'#c9302f',{rotate:[0,0,-.7]}),cyl(0,.2,0,.02,.04,'silver'),lathe(0,.22,0,[[0,0],[.12,.0],[.15,.02],[.15,.03],[0,.015]],'silver',{finish:'chrome'})];
const SURFACE={placement:{mode:'surface',supports:['counter','reception','table','roundtable','coffeetable','cabinet','desk','island'],surfaceGap:.002}};

export const OBJECTS=[
 thing('shop-cosmetics-wall','불 켠 화장품 벽 진열장','shelf',SHELF,'RT','화장품 매장|백화점 화장품관','립스틱 · 펌프 병 · 크림 · 향수가 줄지어 놓인 조명 선반과 입술 표시',cosmeticsWall()),
 thing('shop-makeup-bar','둥근 조명 거울이 달린 메이크업 바','desk',TABLE,'RT SV','화장품 매장|메이크업 코너','빛나는 둥근 거울 둘과 립스틱 계단 진열 · 팔레트 · 붓이 있는 시연 테이블',makeupBar()),
 thing('shop-perfume-table','향수가 놓인 원형 진열대','table',TABLE,'RT','화장품 매장|백화점 화장품관|면세점','큰 장식 향수병 둘레에 작은 향수병을 둔 둥근 진열대',perfumeTable()),
 thing('shop-bag-wall','불 켠 칸마다 가방이 놓인 벽장','shelf',SHELF,'RT','명품 부티크|잡화 매장','칸마다 손가방 하나씩 조명을 비춘 짙은 나무 벽장',bagWall()),
 thing('shop-bag-case','가방이 든 유리 진열장','cabinet',SHELF,'RT','명품 부티크|잡화 매장','금빛 테 유리 안에 손가방과 구두를 둔 진열장',bagCase()),
 thing('shop-handbag','손가방','decor',DECO,'RT RS HT','명품 부티크|드레스룸','덮개와 금빛 사슬이 달린 가죽 손가방',handbag(0,0,0,'#8a3b3b','flap',1.1),SURFACE),
 thing('shop-popup-arch','색색의 팝업 무대 아치','partition',FIX,'RT VN','팝업스토어|행사장|포토존','세 가지 색을 겹친 둥근 아치와 전구 — 가운데 판에 화면을 건다',popupArch()),
 thing('shop-giant-sneaker','사람 키만 한 운동화 조형물','decor',FIX,'RT VN','팝업스토어|신발 매장|포토존','사진을 찍는 대형 운동화 모형',giantShoe()),
 thing('shop-sneaker-table','운동화 진열 테이블','table',TABLE,'RT','스포츠·신발 매장|팝업스토어','운동화와 신발 상자를 올린 진열 테이블',sneakerTable()),
 thing('shop-velvet-rope','벨벳 줄 차단봉','bollard',FIX,'RT HT VN','명품 부티크|팝업스토어|행사장','금빛 기둥 둘 사이에 붉은 줄이 늘어진 차단봉',velvetRope()),
 thing('shop-balloon-bunch','풍선 다발','decor',DECO,'RT VN RS ED','팝업스토어|신차 인도장|행사장','추에 묶여 떠 있는 색색의 풍선',balloons()),
 thing('shop-changing-table','아기가 누운 기저귀 교환대','decor',FIX,'RT MD VN TP SV','유아휴게실|수유실|가족 화장실','난간을 두른 매트에 아기가 누워 있고 기저귀 · 물티슈 · 모빌이 있는 교환대',changingTable()),
 thing('shop-nursing-booth','커튼 달린 수유 부스','sofa',SOFA,'RT MD VN TP SV','유아휴게실|수유실','둥근 칸막이와 커튼 안에 안락의자를 둔 1인 수유 공간',nursingBooth()),
 thing('shop-stroller','주황 덮개 유모차','decor',DECO,'RT MD VN TP SV RS','유아휴게실|백화점|소아과|공원','담요를 덮은 아기가 앉은 유모차',stroller()),
 thing('shop-pickup-lockers','무인 픽업 라커','decor',SHELF,'RT RS OF TP','픽업 라커|인도장|무인 보관함','크기가 다른 칸이 늘어선 보관함 — 가운데 선반에 접수 화면을 둔다',lockerBank(),{supportSurface:'stand'}),
 thing('shop-pickup-shelf','쇼핑백과 상자가 놓인 인도 선반','shelf',SHELF,'RT','픽업 라커|인도장|고객센터','찾아갈 쇼핑백과 상자를 올려 둔 낮은 선반',pickupShelf()),
 thing('shop-shopping-bag','종이 쇼핑백','decor',DECO,'RT','백화점|인도장|매장','손잡이가 달린 종이 쇼핑백',paperBag(0,0,0,.26,.28,.13,'#e2604a'),SURFACE),
 thing('shop-meat-case','정육 대면 진열대','counter',SHELF,'RT FB','정육·수산 코너|식품관|정육점','등심 · 삼겹살 · 갈비 · 소시지 · 통닭이 놓인 유리 냉장 진열대',meatCase()),
 thing('shop-fish-case','수산 얼음 진열대','counter',SHELF,'RT FB','정육·수산 코너|수산시장|식품관','얼음 위에 고등어 · 도미 · 연어 · 게를 놓은 진열대',fishCase()),
 thing('shop-fish-tank','두 층 활어 수조','decor',SHELF,'RT FB','정육·수산 코너|수산시장|횟집','푸른 물속에 활어와 게가 있는 수조',fishTank()),
 thing('shop-meat-rail','고기를 건 벽 봉','decor',SHELF,'RT FB','정육·수산 코너|정육점','갈비짝과 뒷다리를 갈고리에 건 벽걸이 봉',meatRail(),{hangs:true}),
 thing('shop-wine-rack','병이 누워 있는 와인 벽장','shelf',SHELF,'RT FB HT','와인·주류 매장|와인바|레스토랑','단마다 와인병이 누워 있는 나무 벽장',wineRack()),
 thing('shop-wine-barrel','오크통 시음 테이블','roundtable',TABLE,'RT FB HT','와인·주류 매장|와인바|시음 코너','오크통 위에 와인잔과 병 · 치즈를 올린 시음 테이블',wineBarrel()),
 thing('shop-wine-crates','와인 나무 상자 더미','decor',SHELF,'RT FB','와인·주류 매장|식품관','짚을 깐 나무 상자에 담긴 와인',wineCrates()),
 thing('shop-pick-trolley','주문 바구니를 실은 피킹 트롤리','decor',SHELF,'RT MF','온라인 피킹센터|물류센터','주문마다 색이 다른 바구니에 장보기 상품을 담는 카트',pickTrolley('food')),
 thing('shop-pick-trolley-drug','약 상자를 실은 피킹 트롤리','decor',SHELF,'MF MD','의약품 피킹장|약품 창고','주문마다 나눈 바구니에 약 상자를 담는 카트',pickTrolley('drug')),
 thing('shop-pick-tote','장보기 바구니','decor',SHELF,'RT MF','온라인 피킹센터|물류센터','주문 상품을 담은 플라스틱 바구니',[...tote(0,0,0,.4,.24,.5,'#4f9f5a'),...GROCERY[0](-.02,.03,.02),...GROCERY[1](.06,.03,-.12)],SURFACE),
 thing('shop-pick-tote-drug','약 바구니','decor',SHELF,'MF MD','의약품 피킹장|약품 창고','약 상자를 담은 플라스틱 바구니',[...tote(0,0,0,.4,.24,.5,'#7fb7d1'),...PHARMA[0](0,.03,.06),...PHARMA[2](0,.03,-.13)],SURFACE),
 thing('shop-pick-shelf','장보기 상품 피킹 선반','rack',SHELF,'RT MF','온라인 피킹센터|물류센터','우유 · 과일 · 물 · 상자 상품과 자리 표시 불빛이 있는 비스듬한 선반',pickShelf('food')),
 thing('shop-pick-shelf-drug','의약품 피킹 선반','rack',SHELF,'MF MD','의약품 피킹장|약품 창고','색 띠를 두른 약 상자가 줄지어 놓인 비스듬한 선반',pickShelf('drug')),
 thing('shop-car-color-wall','차 색상 · 휠 · 가죽 견본 벽','decor',FIX,'RT','차량 전시장|견적·상담 라운지','색색의 축소 차체와 알로이 휠, 가죽 견본이 걸린 선택 벽',carColorWall()),
 thing('shop-car-model','탁상 축소 자동차','decor',DECO,'RT OF','견적·상담 라운지|차량 전시장|사무실','받침 위의 붉은 축소 자동차 모형',[slab(0,.012,0,.44,.024,.2,'wood',{r:.02}),...miniCar(0,.024,0,.4,'#a8433c')],SURFACE),
 thing('shop-car-gift','리본을 두른 새 차','decor',FIX,'RT','신차 인도장|차량 전시장','보닛에 큰 붉은 리본을 묶은 다목적 승용차',carGift()),
 thing('shop-car-raised','리프트에 올린 승용차','decor',FIX,'RT SV','정비 워크베이|정비소','받침 팔에 올라간 승용차 — 배기관이 보인다',carRaised()),
 thing('shop-lift-post','정비 리프트 기둥','decor',FIX,'RT SV','정비 워크베이|정비소','차를 들어 올리는 두 기둥 리프트의 기둥',liftPost()),
 thing('shop-tire-rack','타이어 거치대','rack',SHELF,'RT SV','정비 워크베이|정비소|타이어 매장','두 단에 타이어를 세워 둔 거치대',tireRack()),
 thing('shop-tool-board','공구가 걸린 벽판','decor',SHELF,'RT SV MF','정비 워크베이|정비소|작업장','크기 순 스패너와 드라이버 · 망치가 걸린 벽판',toolBoard(),{hangs:true}),
 thing('shop-price-card','벽에 붙인 가격표','decor',FIX,'RT','TV·사운드 체험존|매장','전시 제품 아래에 붙이는 가격 카드',priceCard(),{hangs:true}),
 thing('shop-price-stand','세워 둔 가격 안내대','decor',FIX,'RT','가구·침대 매장|가전 매장|매장','제품 앞에 세우는 가격 안내대',priceStand()),
 thing('shop-repair-bench','휴대폰 수리 작업대','desk',TABLE,'RT','서비스센터 접수·수리|수리점','뒷판을 연 휴대폰 · 드라이버 · 확대경이 놓인 수리 책상',repairBench()),
 thing('shop-phone-layers','휴대폰 분해도 조형물','decor',FIX,'RT','서비스센터 접수·수리|체험존','뒷판 · 기판 · 배터리 · 화면이 겹겹이 떨어진 벽걸이 조형물',phoneLayers(),{hangs:true}),
 thing('shop-parts-cabinet','수리 부품 서랍장','cabinet',SHELF,'RT MF','서비스센터 접수·수리|수리점|작업장','작은 부품 서랍이 가득한 철제 장',partsCabinet()),
 thing('shop-glasses-wall','안경테 벽 진열장','shelf',SHELF,'RT','안경원','불 켠 단마다 안경테와 선글라스가 줄지어 놓인 벽 진열장',glassesWall()),
 thing('shop-glasses-sign','큰 안경 간판','decor',FIX,'RT','안경원','벽에 거는 커다란 안경 모양 조형물',glassesSign(),{hangs:true}),
 thing('shop-glasses-counter','안경 진열 카운터','counter',SHELF,'RT','안경원','유리 속 안경테와 탁상 거울이 있는 상담 카운터',glassesCounter()),
 thing('shop-glasses-tower','선글라스 회전 진열대','shelf',SHELF,'RT','안경원|면세점|잡화 매장','네 면에 선글라스를 건 회전 진열대',glassesTower()),
 thing('shop-eye-test-chair','안경원 검안 의자','chair','의자 · 좌석','RT MD','안경원|안과','렌즈를 바꾸는 검사 기구를 팔에 매단 검안 의자',eyeTestUnit()),
 thing('shop-eye-chart','불 켠 시력표','decor',FIX,'RT MD','안경원|안과|검진센터','끊긴 고리가 아래로 갈수록 작아지는 시력 검사판',eyeChart(),{hangs:true}),
 thing('shop-book-wall','서점 벽 책장','shelf',SHELF,'RT ED PB','서점|북카페','표지가 보이는 단과 책등이 보이는 단이 섞인 책장',bookWall()),
 thing('shop-book-table','책을 쌓은 평대','table',TABLE,'RT','서점|북카페','표지가 위로 보이게 쌓은 책과 소용돌이 책 탑',bookTable()),
 thing('shop-mattress-rack','세워 둔 매트리스','decor',SHELF,'RT','가구·침대 매장','색 띠를 두른 매트리스 네 장을 세워 둔 거치대',mattressRack()),
 thing('shop-mattress-cut','매트리스 단면 견본','table',TABLE,'RT','가구·침대 매장','스프링과 폼 층이 보이게 자른 매트리스 견본대',mattressCut()),
 thing('shop-shoe-wall','운동화 벽 진열장','shelf',SHELF,'RT','스포츠·신발 매장','단마다 운동화 옆모습이 보이는 벽 진열장',shoeWall()),
 thing('shop-runner-mannequin','달리는 마네킹','accessory',FIX,'RT','스포츠·신발 매장|체육관','운동복을 입고 달리는 자세의 마네킹',runner()),
 thing('shop-shoe-bench','신발을 신어 보는 벤치','bench','벤치 · 연결 좌석','RT','스포츠·신발 매장','아래에 신발 상자를 쌓아 둔 쿠션 벤치',fittingBench()),
 thing('shop-shoe-boxes','열어 둔 신발 상자','decor',DECO,'RT','스포츠·신발 매장|팝업스토어','뚜껑을 연 상자 속 새 운동화와 쌓아 둔 상자',openShoes()),
 thing('shop-flower-tier','꽃 양동이 계단 진열대','shelf',SHELF,'RT VN','플라워숍|꽃집','양동이마다 장미 · 튤립 · 해바라기가 담긴 계단 진열대',flowerTier()),
 thing('shop-flower-pail','꽃 양동이','decor',DECO,'RT VN HT','플라워숍|꽃집','장미를 담은 양철 양동이',pail(0,0,0,...FLOWERS[6],1.5,9)),
 thing('shop-flower-pail-sun','해바라기 양동이','decor',DECO,'RT VN HT','플라워숍|꽃집','해바라기를 담은 양철 양동이',pail(0,0,0,...FLOWERS[2],1.55,7)),
 thing('shop-flower-pail-mix','튤립 양동이','decor',DECO,'RT VN HT','플라워숍|꽃집','자주색 튤립을 담은 양철 양동이',pail(0,0,0,...FLOWERS[3],1.5,9)),
 thing('shop-wrap-table','꽃 포장대','table',TABLE,'RT','플라워숍|꽃집','포장지에 싸는 꽃다발과 포장지 롤 · 리본이 놓인 작업대',wrapTable()),
 thing('shop-dried-flowers','매달아 말리는 꽃','decor',DECO,'RT','플라워숍|꽃집','벽 봉에 거꾸로 매단 마른 꽃다발',driedFlowers(),{hangs:true}),
 thing('shop-market-awning','줄무늬 차양','decor',FIX,'RT FB','전통시장 점포|노점','붉은 줄무늬 천 차양',awning(),{hangs:true}),
 thing('shop-market-stall','채소 소쿠리 매대','counter',SHELF,'RT FB','전통시장 점포|청과 매장','비스듬한 나무 매대에 채소와 과일을 소쿠리째 놓은 시장 매대',vegStall()),
 thing('shop-market-back','시장 가게 안쪽 선반','shelf',SHELF,'RT FB','전통시장 점포','항아리와 양념 통, 엮어 매단 굴비가 있는 나무 벽 선반',marketBack()),
 thing('shop-fruit-boxes','쌓아 둔 과일 상자','decor',SHELF,'RT FB','전통시장 점포|청과 매장','귤 · 사과 · 배추가 담긴 종이 상자 더미',fruitBoxes()),
 thing('shop-dial-scale','눈금 저울','decor',DECO,'RT FB','전통시장 점포|정육점','접시를 올린 붉은 눈금 저울',dialScale(),SURFACE),
];
