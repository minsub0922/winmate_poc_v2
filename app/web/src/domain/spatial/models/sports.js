// 경기장 · 연습실 · 운동 시설의 장비와 가구 — 인터뷰 · 전술 · 팀스토어 · 경마 · 춤 · 라이브 · 피트니스 · 골프 · 실내 스포츠 (plans/sports.js)
import {box,cyl,ball,lathe,soft,tube,ext,arc,oval,slab,disc,leg,wheel,surface,aim} from '../furniture-kit.js';
import {thing} from './thing.js';
const R=n=>Math.round(n*1e4)/1e4,PI=Math.PI,HALF=PI/2,FIX='공간 구획 · 비품',STORE='수납 · 진열 · 운반',GYM='운동 · 재활 기구',SEAT='의자 · 좌석',TABLE='책상 · 테이블',BEDS='침대 · 휴식 가구',RUG='러그 · 바닥 매트',DECO='패브릭 · 생활 장식';
const rect=(cx,cy,w,h)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]].map(p=>p.map(R));
/** 각진 판(삼각형 12개) — 세운 것(앞이 +Z) · 눕힌 것 */
const plate=(x,y,z,w,h,d,m='body',o={})=>ext('z',rect(x,y,w,h),d,m,{at:z,...o});
const flat=(x,y,z,w,h,d,m='body',o={})=>ext('y',rect(x,z,w,d),h,m,{at:y,...o});
/** 창 너머 풍경의 한 조각 — 스스로 밝은 얇은 타원 · 언덕 */
const blot=(x,y,rx,ry,z,m,o={})=>ext('z',oval(rx,ry,R(x),R(y),20),.0012,m,{at:z,finish:'glow',...o});
const ridge=(x0,x1,base,f,z,m,n=24)=>ext('z',[[x1,base],[x0,base],...Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return [R(x),R(f(x))];})],.0012,m,{at:z,finish:'glow'});
/** 모형 전체를 옮긴다 */
const move=(parts,dx,dy,dz)=>parts.map(p=>({...p,position:[R(p.position[0]+dx),R(p.position[1]+dy),R(p.position[2]+dz)]}));
const cycle=(list,i)=>list[((i%list.length)+list.length)%list.length];
// 팀 색 — 선수의 유니폼(붉은 바탕에 흰 줄)과 같은 계열
const RED='#c2423a',WHITE='#f7f6f1',NAVY='#26405f',GOLD='#e6b64a';

// ── 경기장 ──
/** 협찬사 무늬가 되풀이되는 인터뷰 배경벽 */
const backdrop=()=>{
 const out=[...[-1,1].flatMap(s=>[box(s*1.52,.02,.02,.1,.04,.42,'#4a5358',{finish:'paint'}),box(s*1.52,1.1,-.06,.05,2.12,.05,'#4a5358',{finish:'paint'})]),plate(0,1.2,0,3.4,2.1,.04,WHITE,{finish:'matte'}),plate(0,2.2,.023,3.4,.1,.006,RED,{finish:'matte'}),plate(0,.21,.023,3.4,.12,.006,RED,{finish:'matte'})];
 for(let r=0;r<4;r++)for(let c=0;c<7;c++){const x=R(-1.41+c*.47),y=R(1.93-r*.48),k=(c+r*2)%4;
  if(k===0)out.push(cyl(x,y,.024,.105,.006,RED,{rotate:[HALF,0,0],finish:'matte'}),ext('z',oval(.062,.062,x,y,18),.002,WHITE,{at:.028,holes:[oval(.034,.034,0,0,18)],finish:'matte'}));
  else if(k===1)out.push(plate(x,R(y+.03),.023,.28,.07,.006,NAVY,{finish:'matte'}),plate(x,R(y-.045),.023,.18,.03,.006,NAVY,{finish:'matte'}));
  else if(k===2)out.push(ext('z',[[x,y-.12],[x+.1,y-.05],[x+.1,y+.1],[x,y+.07],[x-.1,y+.1],[x-.1,y-.05]].map(p=>p.map(R)),.006,GOLD,{at:.023,finish:'matte'}),plate(x,R(y+.0),.0275,.07,.022,.002,WHITE));
  else out.push(ext('z',[[x-.14,y-.08],[x-.04,y-.08],[x+.04,y+.08],[x-.06,y+.08]].map(p=>p.map(R)),.006,'#3f7fa8',{at:.023,finish:'matte'}),ext('z',[[x+.0,y-.08],[x+.1,y-.08],[x+.18,y+.08],[x+.08,y+.08]].map(p=>p.map(R)),.006,'#3f7fa8',{at:.023,finish:'matte'}));}
 return out;};
/** 방송사 마이크 여섯 개를 묶어 세운 인터뷰 마이크 — 머리는 뒤(−Z)의 말하는 사람을 향한다 */
const micBank=()=>[lathe(0,0,0,[[0,0],[.19,0],[.19,.018],[.05,.034],[.02,.06],[0,.06]],'#2b3236',{finish:'satin'}),cyl(0,.6,0,.014,1.12,'#3a4348',{finish:'satin'}),tube([[-.3,1.14,.03],[-.16,1.17,0],[.16,1.17,0],[.3,1.14,.03]],.013,'#3a4348',{bend:.06}),
 ...[[-.29,RED],[-.175,'#3f7fa8'],[-.06,GOLD],[.06,'#4f9a62'],[.175,WHITE],[.29,'#8a5f8f']].flatMap(([x,m],i)=>{const y=i%2?1.2:1.17;return [tube([[x,R(y-.05),.06],[R(x*.86),R(y+.1),-.09]],.014,'#23282c'),box(R(x*.9),R(y+.055),-.045,.085,.085,.075,m,{finish:'satin',rotate:[.72,0,0],cornerRadius:.008}),ball(R(x*.84),R(y+.135),-.125,.046,.046,.052,'#2f363b',{finish:'fabric',segments:[12,9]})];})];
/** 자석 말을 놓은 전술 테이블 — 상판이 축구장이다 */
const tacticsTable=()=>{
 const top=.905,L='#f3f6ef',out=[...[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*.76,sz*.42,.83,'#3a4348',{r:.024,foot:.8,finish:'paint'}))),box(0,.8,0,1.56,.06,.9,'#3a4348',{finish:'paint'}),slab(0,.865,0,1.76,.07,1.08,'wood',{r:.03,finish:'wood'}),surface(flat(0,.9,0,1.64,.01,.96,'#4f9a55',{finish:'matte'})),
  ...[-.615,-.205,.205,.615].map(x=>flat(x,.9055,0,.205,.001,.96,'#5fae62',{finish:'matte'}))];
 const line=(x,z,w,d)=>out.push(flat(x,.9068,z,w,.0012,d,L,{finish:'matte'}));
 for(const s of [-1,1]){line(0,s*.44,1.56,.012);line(s*.774,0,.012,.89);line(s*.6,0,.012,.5);line(s*.687,.25,.186,.012);line(s*.687,-.25,.186,.012);}line(0,0,.012,.88);out.push(ext('y',oval(.15,.15,0,0,28),.0012,L,{at:.9068,holes:[oval(.138,.138,0,0,28)],finish:'matte'}));
 const man=(x,z,m)=>out.push(cyl(x,R(top+.011),z,.032,.022,m,{finish:'gloss'}));
 for(const [x,z]of [[-.72,0],[-.5,-.3],[-.52,-.1],[-.52,.12],[-.5,.32],[-.28,-.18],[-.3,.05],[-.26,.26],[-.08,-.28],[-.02,.1],[.1,.34]])man(x,z,RED);
 for(const [x,z]of [[.72,0],[.5,-.32],[.52,-.1],[.52,.1],[.5,.3],[.32,-.2],[.28,.02],[.32,.22],[.14,-.34],[.16,-.08],[.02,-.12]])man(x,z,'#3f7fc4');
 out.push(ball(.05,R(top+.018),.02,.018,.018,.018,WHITE,{finish:'gloss',segments:[10,8]}),ext('y',[[-.05,-.2],[.2,-.26],[.2,-.29],[.27,-.24],[.21,-.2],[.21,-.23],[-.05,-.18]],.0014,GOLD,{at:.9072,finish:'matte'}));return out;};
/** 선수단 좌석 — 머리 받침이 있는 벤치 시트 */
const dugoutSeat=()=>[box(0,.012,-.02,.34,.024,.42,'#2b3236',{finish:'paint',cornerRadius:.006}),box(0,.2,-.02,.1,.36,.16,'#3a4348',{finish:'paint'}),
 ext('x',[[.31,.36],[.32,.41],[-.12,.39],[-.2,.45],[-.33,1.02],[-.38,1.02],[-.3,.36]],.56,'#2b3236',{finish:'satin',bevel:.02}),surface(soft(0,.445,.08,.44,.11,.44,RED,{radius:.045,crown:.012,finish:'leather'})),
 ...[-1,1].flatMap(s=>[soft(s*.255,.48,.07,.09,.16,.42,'#2f363b',{radius:.04,finish:'leather'}),soft(s*.25,.76,-.2,.1,.52,.13,'#2f363b',{radius:.045,rotate:[-.23,0,0],finish:'leather'})]),
 soft(0,.74,-.2,.42,.54,.1,RED,{radius:.045,rotate:[-.23,0,0],finish:'leather'}),soft(0,1.04,-.275,.34,.17,.1,WHITE,{radius:.045,rotate:[-.23,0,0],finish:'leather'}),box(0,.92,-.182,.2,.03,.006,WHITE,{rotate:[-.23,0,0],finish:'matte'})];
/** 유니폼 한 벌 — 가운데 (x, y), 앞면 z. band 가슴띠 · stripe 세로줄 */
function jersey(x,y,z,main,trim,{k=1,band,stripes}={}){
 const P=[[.075,.335],[.175,.305],[.315,.17],[.25,.045],[.172,.12],[.165,-.34],[-.165,-.34],[-.172,.12],[-.25,.045],[-.315,.17],[-.175,.305],[-.075,.335],[0,.28]].map(([a,b])=>[R(x+a*k),R(y+b*k)]),at=(dx,dy)=>[R(x+dx*k),R(y+dy*k)];
 return [ext('z',P,.04,main,{at:z,bevel:.01,finish:'fabric'}),tube([[...at(-.075,.33),R(z+.018)],[...at(0,.268),R(z+.026)],[...at(.075,.33),R(z+.018)]],.011,trim,{finish:'fabric',bend:.03}),
  ...(band?[plate(...at(0,.07),R(z+.022),R(.338*k),R(.1*k),.005,band,{finish:'fabric'})]:[]),...(stripes?[-.09,0,.09].map(dx=>plate(...at(dx,-.06),R(z+.022),R(.036*k),R(.54*k),.005,stripes,{finish:'fabric'})):[]),
  cyl(...at(.085,.19),R(z+.023),R(.024*k),.006,GOLD,{rotate:[HALF,0,0],sides:8}),tube([[...at(0,.33),z],[...at(0,.39),z],[...at(.03,.405),z]],.005,'silver',{finish:'chrome'})];
}
/** 팀 유니폼을 두 줄로 건 벽 — 아래 선반에는 접은 옷 */
const jerseyWall=()=>{
 const out=[box(0,1.12,-.13,3.0,2.24,.05,'#ece6da',{finish:'paint'}),...[-1,1].map(s=>box(s*1.485,1.12,0,.04,2.24,.32,RED,{finish:'satin'})),box(0,2.2,0,3.0,.09,.32,RED,{finish:'satin'}),box(0,2.148,.05,2.86,.012,.16,'#fff7dd',{finish:'glow'}),box(0,.06,.01,2.93,.12,.28,'#2b3236'),slab(0,.36,.01,2.93,.03,.3,'wood',{finish:'wood',r:.004})];
 for(const y of [2.02,1.22])out.push(tube([[-1.4,y,-.02],[1.4,y,-.02]],.012,'silver',{finish:'chrome'}));
 const top=[[RED,WHITE,{band:WHITE}],[RED,WHITE,{band:WHITE}],[WHITE,RED,{band:RED}],[NAVY,GOLD,{}]],low=[[GOLD,'#2b3236',{}],[WHITE,RED,{stripes:RED}],[RED,WHITE,{band:WHITE}],[NAVY,GOLD,{}]];
 top.forEach(([m,t,o],i)=>out.push(...jersey(R(-1.08+i*.72),1.62,.05,m,t,o)));low.forEach(([m,t,o],i)=>out.push(...jersey(R(-1.08+i*.72),.82,.07,m,t,o)));
 for(let i=0;i<8;i++)out.push(soft(R(-1.26+i*.36),.2,.02,.28,.13,.22,cycle([RED,WHITE,NAVY,RED],i),{radius:.02,finish:'fabric'}));return out;};
/** 응원 머플러를 건 벽 걸이 */
const scarfRail=()=>{
 const W=[[RED,WHITE],[WHITE,RED],[NAVY,GOLD],[RED,GOLD],[WHITE,NAVY],[RED,WHITE],[GOLD,NAVY],[NAVY,WHITE]],out=[box(0,1.12,-.035,1.76,.12,.03,'wood',{finish:'wood'}),tube([[-.86,1.12,.04],[.86,1.12,.04]],.014,'silver',{finish:'chrome'}),...[-.8,.8].map(x=>tube([[x,1.12,-.03],[x,1.12,.04]],.01,'silver'))];
 W.forEach(([a,b],i)=>{const x=R(-.735+i*.21),h=i%2?.98:1.06,y0=R(1.135-h/2);out.push(box(x,y0,.055,.16,h,.03,a,{finish:'fabric',cornerRadius:.012}),...[.2,.36,.52].map(t=>plate(x,R(1.12-h*t),.0715,.161,.075,.004,b,{finish:'fabric'})),plate(x,R(1.135-h-.02),.055,.15,.05,.016,b,{finish:'fabric'}));});return out;};
/** 축구공 — 가운데 (x, y, z) */
const football=(x,y,z,r=.11)=>[ball(x,y,z,r,r,r,'#fbfbf8',{finish:'gloss'}),...[[0,.92,.3],[-.62,.3,.7],[.68,.2,.68],[.0,-.35,.92]].map(([a,b,c])=>ball(R(x+a*r*.94),R(y+b*r*.94),R(z+c*r*.94),R(r*.3),R(r*.3),R(r*.3),'#23282c',{segments:[8,6]}))];
/** 축구공이 가득한 철망 통 — 검은 무늬는 보는 쪽(앞 · 오른쪽 · 위)에만 붙인다 */
const ballCage=()=>{const out=[...[-1,1].flatMap(sx=>[-1,1].map(sz=>tube([[sx*.36,0,sz*.36],[sx*.36,1.02,sz*.36]],.014,'#3a4348',{finish:'paint'}))),...[.1,.4,.7,1.02].map(y=>tube([[-.36,y,-.36],[.36,y,-.36],[.36,y,.36],[-.36,y,.36]],.009,'#3a4348',{closed:true,bend:.02,finish:'paint'})),flat(0,.1,0,.7,.012,.7,'#3a4348',{finish:'paint'}),plate(0,1.16,-.36,.7,.26,.016,RED,{finish:'satin'})];
 for(const [y,list]of [[.23,[[-.22,.22],[.01,.23],[.24,.21],[.23,-.05]]],[.47,[[-.2,.23],[.05,.22],[.23,.02],[.24,-.22]]],[.71,[[-.23,.21],[.0,.24],[.23,.22],[.24,-.04]]],[.94,[[-.2,.22],[.04,.2],[.23,.03],[-.02,-.05],[-.22,-.04]]],[1.1,[[-.08,.06]]]])for(const [x,z]of list)out.push(ball(x,y,z,.115,.115,.115,'#fbfbf8',{finish:'gloss',segments:[14,10]}),...[[.08,.95,.28],[.86,.36,.34],[.22,.3,.92]].map(([dx,dy,dz])=>ball(R(x+dx*.098),R(y+dy*.098),R(z+dz*.098),.031,.031,.031,'#23282c',{segments:[8,6]})));
 return out;};
/** 유니폼 한 벌을 갖춰 입힌 마네킹 */
const kitMannequin=()=>[disc(0,.015,0,.3,.03,'#dfe3e4',{finish:'paint'}),...[-1,1].flatMap(s=>[cyl(s*.1,.3,0,.05,.34,RED,{finish:'fabric',top:1.18}),box(s*.1,.085,.05,.09,.09,.25,'#23282c',{finish:'gloss',cornerRadius:.03}),cyl(s*.1,.53,0,.058,.14,'#d9d4c8',{finish:'satin',top:1.12}),cyl(s*.1,.74,0,.09,.3,WHITE,{finish:'fabric',top:.98}),
  tube([[s*.2,1.42,0],[s*.29,1.24,.02]],.062,RED,{finish:'fabric'}),tube([[s*.285,1.26,.02],[s*.33,1.02,.06]],.036,'#d9d4c8',{finish:'satin'})]),
 box(0,.87,0,.34,.1,.2,WHITE,{finish:'fabric',cornerRadius:.04}),soft(0,1.18,0,.38,.62,.23,RED,{radius:.07,belly:.012,finish:'fabric'}),plate(0,1.24,.121,.36,.1,.01,WHITE,{finish:'fabric'}),cyl(.1,1.37,.118,.024,.008,GOLD,{rotate:[HALF,0,0],sides:8}),cyl(0,1.52,0,.055,.09,'#d9d4c8',{finish:'satin'}),ball(0,1.66,.01,.085,.11,.095,'#d9d4c8',{finish:'satin'}),...football(.34,.11,.18)];
/** 달리는 말과 기수 — 코 끝이 +X, 몸길이 k. cap 기수 색 */
function racer(x,y,z,k,coat,cap){
 const at=([a,b])=>[R(x+a*k),R(y+b*k)],shape=(pts,m,dz)=>ext('z',pts.map(at),.0012,m,{at:R(z+dz),finish:'glow'});
 return [shape([[.58,.62],[.5,.68],[.45,.745],[.425,.8],[.4,.745],[.31,.68],[.2,.595],[.1,.575],[-.02,.55],[-.14,.555],[-.26,.575],[-.34,.53],[-.46,.55],[-.6,.49],[-.68,.42],[-.56,.45],[-.42,.46],[-.375,.41],[-.42,.31],[-.52,.22],[-.64,.14],[-.7,.07],[-.63,.065],[-.54,.13],[-.41,.215],[-.33,.27],[-.38,.15],[-.5,.05],[-.44,.02],[-.32,.12],[-.22,.25],[-.14,.34],[0,.335],[.1,.35],[.2,.33],[.33,.28],[.45,.2],[.56,.16],[.59,.19],[.48,.26],[.37,.34],[.3,.39],[.4,.36],[.52,.33],[.64,.35],[.64,.385],[.52,.39],[.4,.43],[.3,.47],[.36,.56],[.43,.62],[.49,.6],[.56,.575]],coat,0),
  shape([[-.08,.58],[.1,.6],[.1,.46],[-.08,.44]],'#f7f6f1',.0014),shape([[-.13,.6],[.0,.58],[.06,.64],[.2,.72],[.27,.7],[.29,.74],[.2,.79],[.1,.86],[-.02,.84],[-.14,.7]],cap,.0028),blot(R(x+.17*k),R(y+.885*k),R(.055*k),R(.05*k),R(z+.0042),cap==='#f7f6f1'?'#c2423a':'#f7f6f1')];
}
/** 경주로가 내려다보이는 관람창 — 건너편 나무 · 잔디 · 모래 주로 · 흰 난간 · 달리는 말 다섯 */
const trackWindow=()=>{
 const W=5.2,x0=-2.54,x1=2.54,out=[box(0,.975,0,W,1.95,.07,'#3a4348'),plate(0,.975,.04,5.08,1.83,.01,'#a9d6ee',{finish:'glow'}),
  ...[[-1.6,1.68,.36,.07],[-1.4,1.73,.22,.08],[1.2,1.64,.4,.07],[1.42,1.69,.2,.07]].map(([x,y,a,b])=>blot(x,y,a,b,.0462,'#f4f9fb')),
  ridge(x0,x1,1.2,x=>1.46+.05*Math.sin(x*1.6)+.03*Math.sin(x*3.7),.0476,'#8fb7a0'),ridge(x0,x1,1.1,x=>1.33+.035*Math.abs(Math.sin(x*5.1))+.02*Math.sin(x*2.3),.049,'#4f8152',40),
  plate(0,1.21,.0504,5.08,.12,.0012,'#d9bd8c',{finish:'glow'}),plate(0,1.262,.0516,5.08,.012,.0012,'#ffffff',{finish:'glow'}),plate(0,1.0,.0504,5.08,.31,.0012,'#79b567',{finish:'glow'}),blot(-1.1,1.03,.62,.055,.0518,'#8cc7e0'),blot(1.3,1.0,.36,.04,.0518,'#5f9a55'),blot(1.62,1.03,.22,.05,.0518,'#5f9a55'),
  plate(0,.86,.0518,5.08,.016,.0014,'#ffffff',{finish:'glow'}),plate(0,.46,.0504,5.08,.8,.0012,'#dcbc86',{finish:'glow'}),...[.34,.52,.7].map((y,i)=>plate(0,y,.0516,5.08,.012,.0008,i%2?'#d2ae76':'#e6cb9c',{finish:'glow'}))];
 for(let i=0;i<11;i++)out.push(plate(R(-2.4+i*.48),.815,.0518,.014,.09,.0014,'#ffffff',{finish:'glow'}));
 for(const [x,y,k,coat,cap]of [[-1.9,.44,.62,'#6b4630','#e6b64a'],[-.8,.28,.68,'#3a2a22','#c2423a'],[.02,.46,.62,'#8a5a38','#3f7fc4'],[.76,.27,.66,'#5b3a26','#f7f6f1'],[1.9,.4,.64,'#9a9890','#4f9a62']])out.push(...racer(x,y,.0535,k,coat,cap));
 out.push(plate(0,.2,.062,5.08,.03,.003,'#ffffff',{finish:'glow'}),plate(0,.115,.062,5.08,.018,.003,'#ffffff',{finish:'glow'}));for(let i=0;i<9;i++)out.push(plate(R(-2.36+i*.59),.13,.063,.026,.16,.003,'#ffffff',{finish:'glow'}));
 for(const x of [-1.27,1.27])out.push(box(x,.975,.06,.045,1.85,.05,'#3a4348'));out.push(box(0,.03,.07,W,.06,.09,'#c9cfd1',{finish:'satin'}));return out;};

/** 관람석 망원경 — 기둥에 세운 큰 쌍안경. 보는 사람은 뒤(−Z)에 선다 */
const raceViewer=()=>[lathe(0,0,0,[[0,0],[.16,0],[.16,.02],[.07,.05],[.035,.1],[0,.1]],'#3a4348',{finish:'paint'}),cyl(0,.68,0,.03,1.2,'#4a5358',{finish:'paint'}),lathe(0,1.24,0,[[0,0],[.045,0],[.06,.04],[.045,.1],[0,.1]],'#3a4348',{finish:'paint'}),box(0,1.47,0,.27,.2,.17,'#dfe3e4',{finish:'gloss',cornerRadius:.05}),
 ...[-1,1].flatMap(s=>[cyl(s*.075,1.47,.115,.06,.08,'#3a4348',{rotate:[HALF,0,0],finish:'satin'}),cyl(s*.075,1.47,.157,.05,.006,'#9fcbe0',{rotate:[HALF,0,0],finish:'gloss'}),cyl(s*.045,1.49,-.12,.026,.1,'#23282c',{rotate:[HALF,0,0],finish:'rubber'}),ball(s*.142,1.47,0,.014,.05,.05,'#c2423a',{finish:'satin',segments:[10,8]})]),box(0,1.33,.052,.09,.07,.05,'#e6b64a',{finish:'satin',cornerRadius:.01})];

// ── 연습실 · 라이브클럽 ──
/** 옮기는 연습용 바 — 높이가 다른 둥근 나무 봉 둘 */
const barre=()=>[...[-.92,.92].flatMap(x=>[tube([[x,.02,-.24],[x,.02,.24]],.02,'#3a4348',{finish:'paint'}),tube([[x,.03,0],[x,1.06,0]],.02,'silver'),...[-.24,.24].map(z=>ball(x,.024,z,.026,.024,.026,'#23282c',{finish:'rubber',segments:[10,7]}))]),...[.8,1.08].flatMap(y=>[tube([[-1.05,y,0],[1.05,y,0]],.022,'wood',{finish:'wood',radial:12}),...[-1.05,1.05].map(x=>ball(x,y,0,.022,.022,.022,'wood',{segments:[10,7]}))])];
/** 기타 앰프 — 스피커 넷이 든 캐비닛 위에 앰프 머리 */
const ampStack=()=>[box(0,.45,0,.76,.78,.36,'#23282c',{finish:'leather',cornerRadius:.02}),box(0,.45,.176,.68,.7,.012,'#4a4f4d',{finish:'fabric'}),...[-1,1].flatMap(sx=>[-1,1].map(sy=>cyl(sx*.165,R(.45+sy*.165),.183,.13,.004,'#35393a',{rotate:[HALF,0,0],finish:'fabric'}))),...[[0,.805,.7,.014],[0,.095,.7,.014]].map(([x,y,w,h])=>box(x,y,.182,w,h,.01,'#d8c48a',{finish:'steel'})),...[-1,1].map(s=>box(s*.345,.45,.182,.014,.72,.01,'#d8c48a',{finish:'steel'})),
 box(0,1.0,-.02,.74,.27,.28,'#23282c',{finish:'leather',cornerRadius:.02}),box(0,.95,.122,.66,.09,.01,'#d8c48a',{finish:'steel'}),...Array.from({length:7},(_,i)=>cyl(R(-.27+i*.085),.95,.134,.017,.022,'#23282c',{rotate:[HALF,0,0]})),box(.28,.95,.13,.03,.05,.012,RED,{finish:'glow'}),box(0,1.05,.122,.66,.09,.008,'#4a4f4d',{finish:'fabric'}),tube([[-.12,1.135,-.02],[-.1,1.165,-.02],[.1,1.165,-.02],[.12,1.135,-.02]],.011,'#23282c'),...[-1,1].flatMap(sx=>[-1,1].map(sz=>cyl(sx*.32,.03,sz*.13,.028,.06,'#3a4348',{finish:'rubber'})))];
/** 트러스 지그재그 살 */
const zig=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i%2));
const STEEL='#aab4b8',THIN={finish:'steel',radial:5,bend:0};
/** 무대 조명 트러스 기둥 */
const trussTower=()=>[slab(0,.012,0,.32,.024,.32,'#4a5358',{finish:'paint',r:.02}),...[[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]].map(([x,z])=>tube([[x,.02,z],[x,2.62,z]],.016,STEEL,{finish:'steel',radial:6})),tube(zig(13,(t,k)=>[k?.1:-.1,R(.06+t*2.5),.1]),.008,STEEL,THIN),tube(zig(13,(t,k)=>[.1,R(.06+t*2.5),k?.1:-.1]),.008,STEEL,THIN),box(0,2.52,0,.3,.2,.26,'#4a5358',{finish:'paint'})];
/** 색 조명 일곱을 매단 트러스 보 — 기둥 둘 사이에 건다 */
const trussBeam=()=>{const W=5.6,out=[...[[.42,-.09],[.42,.09],[.24,.09],[.24,-.09]].map(([y,z])=>tube([[-W/2,y,z],[W/2,y,z]],.015,STEEL,{finish:'steel',radial:6})),tube(zig(30,(t,k)=>[R(-W/2+t*W),k?.42:.24,.09]),.008,STEEL,THIN),tube(zig(30,(t,k)=>[R(-W/2+t*W),.42,k?.09:-.09]),.008,STEEL,THIN)];
 ['#e2574c','#f0b23a','#4f8fe0','#c25bd0','#4f8fe0','#f0b23a','#e2574c'].forEach((c,i)=>{const x=R(-2.25+i*.75),lean=R((i-3)*-.08);out.push(cyl(x,.14,.02,.085,.2,'#23282c',{rotate:[-.35,0,lean],finish:'satin'}),cyl(R(x+lean*.1),.035,.056,.09,.016,c,{rotate:[-.35,0,lean],finish:'glow'}));});return out;};

// ── 피트니스 · 수영장 · 찜질방 ──
/** 체성분 측정기 — 기둥 위의 화면과 양옆 손잡이. 재는 사람은 뒤(−Z)의 발판에 선다 */
const bodyScanner=()=>{const F={finish:'glow',rotate:[.5,0,0]},C='#33424c',at=(dx,dy,dz=0)=>[dx,R(1.235+dy*.878+dz*.479),R(dy*.479-dz*.878)];
 return [box(0,.05,.03,.5,.1,.34,'#e6eaeb',{finish:'satin',cornerRadius:.03}),ext('x',[[.15,.08],[.18,.14],[.12,1.02],[.03,1.1],[-.05,1.08],[.01,.6],[-.02,.1]],.24,C,{finish:'satin',bevel:.02}),box(0,.56,-.012,.13,.72,.012,'#4fb0c2',{finish:'glow',rotate:[-.03,0,0]}),box(0,.56,.158,.13,.72,.012,'#4fb0c2',{finish:'satin',rotate:[-.07,0,0]}),
  box(...at(0,0,.0),.54,.4,.05,'#23303a',{finish:'satin',cornerRadius:.02,rotate:[.5,0,0]}),box(...at(0,0,.027),.48,.34,.004,'#e4f4f8',F),
  ...[[0,.105,.028,.03],[0,.03,.05,.075],[-.028,-.08,.018,.065],[.028,-.08,.018,.065],[-.062,.03,.013,.06],[.062,.03,.013,.06]].map(([x,y,a,b])=>({...ext('z',oval(a,b,0,0,14),.003,'#3f93ab',{at:0,finish:'glow'}),position:at(R(x+.13),y,.031),rotate:[.5,0,0]})),
  ...[[.09,'#5fb37a',.2],[.035,'#f0b23a',.15],[-.02,'#e2574c',.11],[-.075,'#5fb37a',.17]].map(([y,c,w])=>box(...at(R(-.2+w/2),y,.031),w,.03,.004,c,F)),
  tube([[-.11,.97,.06],[-.27,1.0,.05],[-.27,1.0,-.1]],.018,'#e6eaeb',{bend:.05}),tube([[.11,.97,.06],[.27,1.0,.05],[.27,1.0,-.1]],.018,'#e6eaeb',{bend:.05}),...[-.27,.27].map(x=>tube([[x,1.0,-.03],[x,1.0,-.14]],.026,'#e6b64a',{finish:'satin'}))];};
/** 앞뒤 근육을 보인 인체 걸그림 */
const muscleChart=()=>{const out=[box(0,.62,.012,1.3,1.24,.024,'wood',{finish:'wood'}),plate(0,.62,.026,1.22,1.16,.004,'#f7f4ec',{finish:'matte'})],M='#c4553d',D='#a23f2e',S='#e6b8a0',o=(x,y,a,b,m,t=0)=>out.push({...ext('z',oval(a,b,0,0,14),.004,m,{at:0,finish:'matte'}),position:[R(x),R(y),.031],...(t?{rotate:[0,0,t]}:{})});
 for(const [cx,back]of [[-.3,0],[.3,1]]){o(cx,1.08,.048,.06,S);o(cx,1.0,.026,.04,back?D:S);o(cx,.93,.1,.05,M);for(const s of [-1,1]){o(cx+s*.052,.865,.056,.07,back?D:M,s*.2);o(cx+s*.125,.92,.036,.045,D);o(cx+s*.155,.8,.026,.085,M,s*.2);o(cx+s*.185,.65,.02,.08,S,s*.14);o(cx+s*.05,.55,.048,.06,back?M:D);o(cx+s*.062,.42,.044,.125,M,s*.04);o(cx+s*.066,.2,.03,.105,back?D:M,0);}o(cx,.72,.056,.1,back?M:D);}
 return out;};
/** 측정 발판 — 두 발을 올리는 금속 전극 */
const scannerPlate=()=>[slab(0,.02,0,.5,.04,.44,'#dfe4e6',{r:.05,finish:'satin'}),...[-1,1].flatMap(s=>[slab(s*.115,.0415,.06,.13,.006,.16,'silver',{r:.03,finish:'chrome'}),slab(s*.115,.0415,-.12,.13,.006,.1,'silver',{r:.03,finish:'chrome'})])];
/** 필라테스 리포머 — 머리가 −Z. 스프링에 매인 누름판이 레일을 오가고 발치에 풋바가 있다 */
const reformer=()=>[...[-1,1].flatMap(s=>[box(s*.315,.32,0,.05,.13,2.36,'wood',{finish:'wood',cornerRadius:.01}),box(s*.27,.372,.02,.035,.018,2.2,'silver',{finish:'chrome'}),...[-1.06,1.06].map(z=>box(s*.31,.13,z,.06,.26,.07,'wood',{finish:'wood',cornerRadius:.01})),
  tube([[s*.27,.38,-1.12],[s*.27,.76,-1.14]],.014,'silver',{finish:'chrome'}),cyl(s*.27,.77,-1.12,.035,.02,'#23282c',{rotate:[0,0,HALF]}),tube([[s*.27,.77,-1.09],[s*.235,.53,-.86]],.006,'#f1ece0',{finish:'fabric'}),soft(s*.19,.52,-.86,.09,.13,.07,'#2f363b',{radius:.03,finish:'leather'})]),
 ...[-1.155,1.155].map(z=>box(0,.32,z,.68,.13,.05,'wood',{finish:'wood',cornerRadius:.01})),box(0,.405,-.55,.52,.03,1.04,'#e9e4d8',{finish:'satin'}),surface(soft(0,.46,-.43,.52,.08,.8,'#7f9c94',{radius:.03,crown:.006,finish:'leather'})),soft(0,.465,-.98,.3,.07,.22,'#7f9c94',{radius:.03,finish:'leather'}),
 ...[[-.13,RED],[-.045,'#3f7fc4'],[.045,GOLD],[.13,RED]].map(([x,c])=>tube([[x,.355,-.02],[x,.355,1.0]],.014,c,{finish:'satin'})),box(0,.35,1.01,.5,.05,.03,'silver'),box(0,.36,1.08,.54,.03,.1,'#2f363b',{finish:'rubber'}),
 tube([[-.27,.36,.98],[-.27,.8,.84],[.27,.8,.84],[.27,.36,.98]],.018,'silver',{finish:'chrome',bend:.07}),tube([[-.19,.8,.84],[.19,.8,.84]],.03,'#2f363b',{finish:'rubber',radial:12})];
/** 래더 배럴 — 둥근 통 등받이와 나무 사다리 */
const ladderBarrel=()=>[...[-1,1].flatMap(s=>[box(s*.27,.03,.05,.05,.06,1.4,'wood',{finish:'wood',cornerRadius:.01}),box(s*.27,.35,-.36,.05,.6,.07,'wood',{finish:'wood'}),box(s*.27,.35,-.04,.05,.6,.07,'wood',{finish:'wood'}),box(s*.27,.53,.66,.05,1.0,.06,'wood',{finish:'wood',cornerRadius:.012})]),...[.2,.4,.6,.8,.98].map(y=>tube([[-.25,y,.66],[.25,y,.66]],.018,'wood',{finish:'wood',radial:10})),
 ext('x',[...arc(-.2,.62,.38,0,180,16)],.5,'#7f9c94',{finish:'leather',bevel:.03}),box(0,.61,-.2,.54,.03,.74,'wood',{finish:'wood'})];
/** 레인을 나눈 수영장 물 — 바닥과 같은 높이. 레인은 z 방향(뒤가 출발대 쪽) */
const poolWater=()=>{const W=5.76,D=4.56,out=[flat(0,.003,0,W,.006,D,'#f1f4f2',{finish:'ceramic'}),flat(.04,.0065,.06,W-.08,.005,D-.16,'#6cc0dc',{finish:'gloss'})];
 for(let i=0;i<22;i++)out.push(flat(R(-2.72+i*.26),.0032,-2.225,.2,.0072,.05,'#b9c5c9'));
 for(const x of [-1.92,0,1.92])out.push(flat(x,.0095,.14,.18,.001,3.7,'#3d93bd',{finish:'gloss'}),flat(x,.0096,-1.8,.62,.001,.16,'#3d93bd',{finish:'gloss'}));
 for(const [x,z,a,b]of [[-2.5,-1.2,.2,.03],[-1.3,-.4,.26,.03],[-2.3,.9,.24,.028],[-.55,.3,.2,.026],[.62,-1.3,.24,.03],[.5,1.5,.26,.03],[1.4,.1,.22,.028],[2.5,-.7,.2,.03],[2.4,1.2,.24,.03],[-1.4,1.8,.24,.028],[1.35,1.9,.2,.026],[-.7,-1.6,.2,.028]])out.push(ext('y',oval(a,b,x,z,16),.001,'#a4dcec',{at:.0098,finish:'gloss'}));
 for(const x of [-.96,.96])for(const z of [-2.2,2.24])out.push(cyl(x,.021,z,.022,.042,'silver',{finish:'chrome',sides:12}));return out;};
/** 레인 로프 — 붉은색 · 흰색 · 파란색 부표를 꿴 줄 */
const laneRope=()=>{const out=[tube([[0,.036,-2.2],[0,.036,2.2]],.012,'#f1f4f2')];for(let i=0;i<24;i++){const z=R(-2.1+i*.1826),end=i<4||i>19;out.push(cyl(0,.036,z,.036,.15,end?RED:i%2?'#f7f6f1':'#3f7fc4',{rotate:[HALF,0,0],sides:12,finish:'satin'}));}return out;};
/** 출발대 — 앞(+Z)으로 기운 발판과 배영 손잡이 */
const startBlock=()=>[box(0,.24,-.06,.46,.48,.5,'#f1f4f2',{finish:'satin',cornerRadius:.02}),box(0,.12,-.06,.468,.06,.508,'#3f7fc4',{finish:'satin'}),box(0,.55,.0,.56,.05,.64,'#3f7fc4',{finish:'rubber',rotate:[.13,0,0],cornerRadius:.015}),box(0,.68,-.27,.5,.2,.05,'#3f7fc4',{finish:'rubber',rotate:[-.3,0,0],cornerRadius:.015}),cyl(0,.3,.193,.11,.008,'#f7f6f1',{rotate:[HALF,0,0]}),cyl(0,.3,.198,.09,.004,RED,{rotate:[HALF,0,0]}),tube([[-.2,.42,.2],[-.2,.42,.3],[.2,.42,.3],[.2,.42,.2]],.014,'silver',{finish:'chrome',bend:.03})];
/** 안전요원 감시대 — 사다리로 오르는 높은 의자와 구명 튜브 */
const guardChair=()=>[...[-1,1].flatMap(s=>[tube([[s*.42,.0,-.42],[s*.33,1.22,-.26],[s*.33,1.86,-.32]],.024,'#f7f6f1',{finish:'gloss',bend:.05}),tube([[s*.42,.0,.46],[s*.33,1.22,.24]],.024,'#f7f6f1',{finish:'gloss'}),tube([[s*.41,.16,-.4],[s*.41,.16,.42]],.016,'#f7f6f1',{finish:'gloss'}),tube([[s*.33,1.22,.24],[s*.33,1.47,.22],[s*.33,1.47,-.28]],.018,'#f7f6f1',{finish:'gloss',bend:.05})]),
 ...[.24,.48,.72].map((y,i)=>box(0,y,R(.415-i*.045),R(.8-i*.04),.03,.09,'#d9b67f',{finish:'wood'})),box(0,.76,.42,.6,.03,.24,'#d9b67f',{finish:'wood'}),surface(box(0,1.235,0,.62,.035,.5,'#d9b67f',{finish:'wood'})),...[1.52,1.68].map(y=>box(0,y,R(-.29-(y-1.5)*.1),.62,.1,.022,'#d9b67f',{finish:'wood'})),
 {shape:'torus',position:[.47,.86,.02],size:[.23,.23,.2],material:RED,finish:'satin',rotate:[0,HALF,0]},...[[0,.19],[0,-.19],[.19,0],[-.19,0]].map(([dy,dz])=>box(.47,R(.86+dy),R(.02+dz),.1,dy?.085:.1,dy?.1:.085,'#f7f6f1',{finish:'satin',cornerRadius:.03}))];
/** 황토 불가마 — 흙벽돌을 여덟 켜로 둥글게 쌓은 돔과 불빛이 새는 낮은 문 */
const kilnDome=()=>{const L='#a96f45',out=[],course=[[1.16,1.14],[1.13,1.09],[1.07,1.01],[.985,.9],[.87,.76],[.72,.58],[.53,.36],[.3,.12]],H=.2;
 course.forEach(([r,t],k)=>{const y=R(H*(k+.5));out.push(cyl(0,y,0,r,H,k%2?'#c98d5e':'#d29a6a',{top:R(t/r),finish:'matte'}));if(k>6)return;const n=16-k*2;for(let i=0;i<n;i++){const a=(i+(k%2)/2)/n*PI*2;if(k<3&&(a<.42||a>PI*2-.42)||a>2.75&&a<4.55)continue;const m=(r+t)/2-.002;out.push(box(R(Math.sin(a)*m),y,R(Math.cos(a)*m),.014,R(H-.016),.014,L,{finish:'matte',rotate:aim(a*180/PI,-Math.atan2(r-t,H)*180/PI)}));}});
 const door=arc(0,.52,.33,0,180,10),outer=[[.5,0],[.5,.52],...arc(0,.52,.5,0,180,12).slice(1),[-.5,0]],hole=[[.33,0],...door,[-.33,0]];
 out.push(ext('z',[...outer,[-.33,0],...[...door].reverse(),[.33,0]].map(p=>p.map(R)),.34,L,{at:1.14,finish:'matte',bevel:.02}),ext('z',hole.map(p=>p.map(R)),.02,'#8a3c17',{at:1.14,finish:'glow'}),blot(0,.36,.29,.36,1.1515,'#d9601f'),blot(0,.3,.22,.27,1.153,'#f59a3c'),blot(0,.22,.13,.16,1.1545,'#ffe39a'),box(0,.02,1.42,.8,.04,.34,'#b98f5f',{finish:'wood'}),cyl(0,1.64,0,.09,.1,L,{finish:'matte'}));return out;};
/** 찜질방 매트와 나무 베개 — 머리가 −Z */
const saunaMat=()=>[surface(slab(0,.02,0,.74,.04,1.86,'#b98a72',{r:.04,finish:'leather'})),...[-.31,.31].map(x=>flat(x,.0412,0,.012,.001,1.74,'#a37560')),box(0,.085,-.78,.34,.09,.14,'#c9a57a',{finish:'wood',cornerRadius:.03})];
/** 소반에 차린 구운 달걀과 식혜 */
const eggTable=()=>[disc(0,.235,0,.34,.03,'#8a5a38',{finish:'wood'}),lathe(0,.222,0,[[.33,0],[.352,0],[.356,.045],[.334,.045],[.33,.028]],'#7a4d2f',{finish:'wood'}),...[0,1,2,3].map(i=>{const a=i*HALF+.78;return leg(R(Math.sin(a)*.2),R(Math.cos(a)*.2),.22,'#7a4d2f',{r:.022,foot:.8,finish:'wood',lean:[R(Math.sin(a)*.05),R(Math.cos(a)*.05)]});}),
 lathe(-.1,.25,.04,[[0,0],[.07,0],[.12,.05],[.125,.07],[.11,.055],[0,.02]],'#e9e4d6',{finish:'ceramic'}),...[[-.14,.05],[-.06,.07],[-.1,0],[-.05,.01],[-.1,.05]].map(([x,z],i)=>ball(x,i<4?.3:.335,z,.028,.033,.028,'#a9683c',{finish:'satin',segments:[10,8]})),...[[.13,.1],[.12,-.12]].flatMap(([x,z])=>[cyl(x,.315,z,.042,.13,'#e8dcb8',{finish:'gloss',top:1.12}),cyl(x,.383,z,.044,.006,'#f7f2e0'),tube([[x,.34,z],[R(x+.03),.46,R(z+.01)]],.006,RED)])];

// ── 골프장 ──
/** 세워 둔 골프백 하나 — 채 머리가 위로 나온다 */
const golfBag=(x,z,main,trim,{y=0,lean=-.1,k=1,irons=true}={})=>{const at=(dx,h,dz=0)=>[R(x+dx*k),R(y+(h*Math.cos(lean)-dz*Math.sin(lean))*k),R(z+(h*Math.sin(lean)+dz*Math.cos(lean))*k)],rotate=[lean,0,0];
 return [cyl(...at(0,.06),R(.125*k),R(.12*k),trim,{rotate,finish:'leather'}),cyl(...at(0,.45),R(.118*k),R(.68*k),main,{rotate,finish:'fabric',top:1.1}),cyl(...at(0,.84),R(.14*k),R(.12*k),trim,{rotate,finish:'leather'}),soft(...at(0,.5,.125),R(.17*k),R(.34*k),R(.07*k),trim,{radius:.02,rotate,finish:'fabric'}),
  ...[[-.06,1.13,'#2b3236',1],[.05,1.17,main,1],...(irons?[[.08,1.06,'silver',0],[-.02,1.03,'silver',0]]:[])].flatMap(([dx,h,m,wood],i)=>[tube([at(dx,.86,-.03+i*.02),at(dx*1.2,h,-.03+i*.02)],.006,'silver',{finish:'chrome'}),wood?ball(...at(dx*1.2,h+.03,0),R(.045*k),R(.035*k),R(.06*k),m,{finish:'gloss',segments:[10,8]}):box(...at(dx*1.2,h+.02,.01),R(.06*k),R(.05*k),R(.02*k),m,{rotate:[lean,.4,.3],finish:'steel'})])];};
/** 골프백 넷을 세운 나무 거치대 */
const bagStand=()=>[slab(0,.04,.02,2.1,.05,.5,'wood',{finish:'wood',r:.03}),...[-1,1].flatMap(s=>[box(s*1.0,.34,-.14,.05,.62,.05,'wood',{finish:'wood'}),box(s*1.0,.02,.02,.06,.04,.5,'wood',{finish:'wood'})]),tube([[-1.02,.62,-.14],[1.02,.62,-.14]],.022,'wood',{finish:'wood'}),...[-.76,-.255,.255,.76].flatMap(x=>[-1,1].map(s=>tube([[R(x+s*.2),.62,-.14],[R(x+s*.2),.62,.06]],.014,'wood',{finish:'wood'}))),
 ...[['#26405f','#f1ece0'],['#f1ece0','#b8352f'],['#2f5a46','#d8b75c'],['#2b3236','#b98a5a']].flatMap(([m,t],i)=>golfBag(R(-.76+i*.507),.02,m,t,{y:.065}))];
/** 그린이 내다보이는 클럽하우스 통창 — 하늘 · 산 · 숲 · 페어웨이 · 연못 · 벙커 · 깃대와 퍼팅하는 두 사람 */
const greenWindow=()=>{const W=5.2,x0=-2.54,x1=2.54,g=(x,y,m)=>[blot(x,y+.085,.028,.06,.0612,m),blot(x,y+.165,.021,.024,.0614,'#e2bea3'),plate(x-.012,y+.0,.061,.013,.075,.001,'#2b3236',{finish:'glow'}),plate(x+.014,y+.0,.061,.013,.075,.001,'#2b3236',{finish:'glow'})],out=[box(0,1.0,0,W,2.0,.07,'#6b5145',{finish:'wood'}),plate(0,1.0,.04,5.08,1.88,.01,'#bfe0f0',{finish:'glow'}),
  ...[[-1.7,1.74,.36,.06],[-1.5,1.79,.22,.07],[.9,1.72,.42,.06],[1.12,1.77,.2,.06]].map(([x,y,a,b])=>blot(x,y,a,b,.0462,'#f7fbfc')),ridge(x0,x1,1.2,x=>1.5+.1*Math.sin(x*1.1+.6)+.04*Math.sin(x*2.9),.0476,'#a3c4b4'),ridge(x0,x1,1.1,x=>1.36+.05*Math.abs(Math.sin(x*3.3+.5))+.03*Math.sin(x*1.4),.049,'#4f8152',44),
  ridge(x0,x1,.08,x=>1.22+.05*Math.sin(x*.9-.4),.0504,'#86ba68'),...[[-1.55,.98,.8,.05],[.5,1.02,1.0,.045],[1.5,.72,.9,.05],[-1.3,.62,1.0,.05]].map(([x,y,a,b])=>blot(x,y,a,b,.0518,'#97c877')),
  ...[[-2.2,1.2,.2,.24],[-1.95,1.24,.16,.2],[2.1,1.22,.22,.26],[1.8,1.2,.15,.18],[2.38,1.14,.18,.24]].map(([x,y,a,b],i)=>blot(x,y,a,b,.0532,i%2?'#3f7048':'#4a7d4e')),
  blot(-1.35,.8,.62,.09,.0546,'#8cc7e0'),blot(-1.2,.78,.3,.03,.0556,'#b9e0ee'),blot(1.65,.86,.4,.07,.0546,'#f1e2b4'),blot(-.35,.34,.42,.075,.0546,'#f1e2b4'),
  blot(.55,.62,1.05,.2,.0546,'#77ad5b'),blot(.55,.63,.92,.165,.056,'#a9dc88'),blot(.62,.65,.05,.012,.0572,'#3a5a34'),plate(.62,1.02,.0584,.016,.74,.0012,'#ffffff',{finish:'glow'}),ext('z',[[.628,1.4],[.628,1.2],[.92,1.3]],.0014,'#d9473a',{at:.0596,finish:'glow'}),
  ...g(.1,.62,'#c2423a'),...g(1.12,.6,'#3f7fc4')];
 for(const x of [-1.29,0,1.29])out.push(box(x,1.0,.07,.05,1.9,.05,'#6b5145',{finish:'wood'}));out.push(box(0,.03,.09,W,.06,.13,'#6b5145',{finish:'wood'}));return out;};
/** 다섯 사람이 타는 전동 골프 카트 — 앞이 +Z. 앞 좌석 가운데는 z -0.16, 뒤에는 골프백 셋 */
const golfCart=()=>{const B='#f4f1e6',G='#2f6a4f',D='#2b3236',out=[box(0,.27,-.05,1.06,.1,2.35,D,{finish:'paint'}),flat(0,.33,.22,1.1,.02,.96,'#4a5358',{finish:'rubber'}),...[-1,1].flatMap(s=>[.86,-.92].flatMap(z=>wheel(s*.5,.21,z,.21,{width:.17,hub:'#dfe3e4'}))),
  ext('x',[[.66,.32],[1.3,.32],[1.36,.44],[1.3,.7],[1.05,.92],[.8,1.0],[.68,.98],[.7,.6]],1.14,B,{finish:'gloss',bevel:.05}),box(0,.56,1.325,.86,.05,.03,G,{finish:'gloss',rotate:[-.2,0,0]}),...[-1,1].map(s=>ball(s*.42,.72,1.2,.09,.065,.06,'#fff6d8',{finish:'glow'})),tube([[-.5,.36,1.38],[.5,.36,1.38]],.03,D,{finish:'rubber'}),
  ...[-1,1].map(s=>ext('x',[[-1.22,.34],[-.46,.34],[-.42,.62],[-.62,.7],[-1.22,.7]],.05,B,{at:s*.545,finish:'gloss',bevel:.015})),...[-1,1].map(s=>box(s*.572,.5,-.84,.008,.06,.7,G,{finish:'gloss'})),box(0,.52,-.2,1.06,.36,.46,B,{finish:'gloss',cornerRadius:.02}),box(0,.52,-.86,1.06,.36,.46,B,{finish:'gloss',cornerRadius:.02}),
  surface(soft(0,.745,-.16,1.08,.1,.48,'#c9a57a',{radius:.04,crown:.01,finish:'leather'})),soft(0,.745,-.84,1.08,.1,.46,'#c9a57a',{radius:.04,crown:.01,finish:'leather'}),...[-.44,-1.1].map(z=>soft(0,1.06,z,1.06,.4,.09,'#c9a57a',{radius:.04,rotate:[-.12,0,0],finish:'leather'})),
  box(0,.98,.66,1.04,.07,.16,D,{finish:'satin',cornerRadius:.02}),tube([[-.27,.96,.62],[-.27,1.24,.36]],.02,D),{shape:'torus',position:[-.27,1.25,.33],size:[.17,.17,.09],material:D,finish:'rubber',rotate:[.75,0,0]},
  ...[-1,1].flatMap(s=>[tube([[s*.5,.98,.8],[s*.5,1.8,.52]],.02,D,{finish:'paint'}),tube([[s*.5,.72,-1.16],[s*.5,1.8,-1.14]],.02,D,{finish:'paint'})]),slab(0,1.84,-.32,1.2,.06,1.9,B,{r:.14,finish:'gloss',bevel:.02}),box(0,1.4,.665,.96,.82,.012,'#dfeaee',{finish:'glass',rotate:[-.33,0,0]}),
  box(0,.5,-1.36,1.0,.05,.3,D,{finish:'paint'}),tube([[-.5,.86,-1.5],[.5,.86,-1.5]],.016,'silver')];
 out.push(...golfBag(-.32,-1.36,'#26405f','#f1ece0',{y:.52,lean:.06,k:.8,irons:false}),...golfBag(0,-1.36,'#b8352f','#2b3236',{y:.52,lean:.06,k:.8,irons:false}),...golfBag(.32,-1.36,'#f1ece0','#2f5a46',{y:.52,lean:.06,k:.8,irons:false}));return out;};
/** 연습 그린 — 구멍 둘과 공 */
const puttingGreen=()=>[ext('y',Array.from({length:40},(_,i)=>{const a=i/40*PI*2,r=1+.07*Math.sin(a*2+.5)+.05*Math.sin(a*3);return [R(Math.cos(a)*1.75*r),R(Math.sin(a)*1.05*r)];}),.008,'#7fb262',{at:.004,finish:'matte'}),ext('y',Array.from({length:40},(_,i)=>{const a=i/40*PI*2,r=1+.07*Math.sin(a*2+.5)+.05*Math.sin(a*3);return [R(Math.cos(a)*1.6*r),R(Math.sin(a)*.92*r)];}),.006,'#a6d884',{at:.007,finish:'matte'}),...[[.85,-.2],[-.8,.25]].map(([x,z])=>cyl(x,.0105,z,.055,.002,'#2f3f2c')),...[[.3,.35],[.45,.3],[.1,-.35],[-.35,-.1]].map(([x,z])=>ball(x,.03,z,.024,.024,.024,'#ffffff',{finish:'gloss',segments:[10,8]}))];
/** 그린의 깃대 */
const holeFlag=()=>[cyl(0,.01,0,.05,.02,'#e9ece8'),cyl(0,.85,0,.011,1.7,'#f7f6f1',{finish:'gloss'}),ext('z',[[.01,1.68],[.01,1.36],[.46,1.52]],.014,'#d9473a',{at:0,finish:'fabric'})];
/** 티오프 시계탑 */
const teeClock=()=>[disc(0,.03,0,.24,.06,'#2f5a46',{finish:'paint'}),lathe(0,.06,0,[[0,0],[.1,0],[.07,.12],[.045,.2],[.045,1.72],[.07,1.78],[0,1.8]],'#2f5a46',{finish:'paint'}),cyl(0,2.14,0,.33,.2,'#2f5a46',{rotate:[HALF,0,0],finish:'paint'}),...[-1,1].map(s=>cyl(0,2.14,s*.103,.285,.008,'#f7f6f1',{rotate:[HALF,0,0],finish:'satin'})),...Array.from({length:12},(_,i)=>{const a=i*PI/6;return box(R(Math.sin(a)*.24),R(2.14+Math.cos(a)*.24),.109,i%3?.014:.022,i%3?.03:.05,.004,'#2b3236',{rotate:[0,0,-a]});}),box(.05,2.18,.112,.02,.13,.004,'#2b3236',{rotate:[0,0,-.9]}),box(-.035,2.23,.114,.014,.2,.004,'#2b3236',{rotate:[0,0,.2]}),cyl(0,2.14,.114,.018,.008,'#2b3236',{rotate:[HALF,0,0]}),ball(0,2.5,0,.05,.05,.05,'#d8b75c',{finish:'steel'})];
// 숫자 — 일곱 토막
const SEG={0:'abcdef',1:'bc',5:'afgcd'},digit=(n,x,y,z,w,h,m)=>{const t=w*.24,S={a:[0,h/2-t/2,w,t],g:[0,0,w,t],d:[0,-h/2+t/2,w,t],f:[-w/2+t/2,h/4,t,h/2],b:[w/2-t/2,h/4,t,h/2],e:[-w/2+t/2,-h/4,t,h/2],c:[w/2-t/2,-h/4,t,h/2]};return [...SEG[n]].map(k=>plate(R(x+S[k][0]),R(y+S[k][1]),z,R(S[k][2]),R(S[k][3]),.006,m,{finish:'matte'}));};
/** 연습장 거리 표지 — 숫자는 거리(m) */
const yardSign=(text,w,face,ink)=>{const h=.52,y=.62,step=.26,x0=-(text.length-1)*step/2;return [...[-1,1].map(s=>box(s*(w/2-.1),.2,-.01,.05,.4,.05,'#8a5a38',{finish:'wood'})),box(0,y,0,w,h,.05,face,{finish:'satin',cornerRadius:.03}),...[...text].flatMap((n,i)=>digit(n,R(x0+i*step),y,.029,.18,.34,ink))];};
/** 연습장 잔디 — 깎은 줄무늬 · 과녁 그린 셋 · 떨어진 공 */
const rangeField=()=>{const W=4.3,D=5.6,out=[flat(0,.003,0,W,.006,D,'#86b56a',{finish:'matte'}),...[0,1,2].map(i=>flat(R(-1.43+i*1.433),.0068,0,.716,.0016,D-.01,'#93c276',{finish:'matte'}))];
 for(const [x,z,r]of [[-1.35,-1.35,.62],[-.2,1.2,.78],[1.15,-.75,.6]])out.push(cyl(x,.0085,z,r,.002,'#a9dc88',{finish:'matte'}),cyl(x,.0098,z,R(r*.62),.0016,'#c4eca6',{finish:'matte'}),cyl(x,.0112,z,.05,.0016,'#2f3f2c'));
 [[-1.7,.2],[-1.2,-.4],[-.9,.6],[-.5,-1.6],[-.3,.7],[0,1.6],[.2,-.2],[.4,2.1],[.6,.9],[.9,-1.4],[1.2,.4],[1.5,1.5],[1.6,-.3],[-1.6,1.9],[.1,-2.3],[1.3,2.4],[-.7,2.4],[.7,-.5]].forEach(([x,z])=>out.push(ball(x,.034,z,.03,.03,.03,'#ffffff',{finish:'gloss',segments:[8,6]})));return out;};
/** 타석 사이 칸막이 — 아래는 판, 위는 투명판. 앞쪽 끝에 공 바구니 */
const bayDivider=()=>[...[-.76,.76].map(x=>box(x,.55,0,.05,1.1,.06,'#3a4348',{finish:'paint'})),box(0,.36,0,1.48,.56,.04,'#2f6a4f',{finish:'satin'}),box(0,.86,0,1.48,.4,.012,'#dfeaee',{finish:'glass'}),box(0,1.09,0,1.56,.03,.06,'#3a4348',{finish:'paint'})];
/** 공 자동 공급기 — 투명 통 안의 공과 나오는 구멍 */
const ballHopper=()=>[box(0,.3,0,.42,.6,.42,'#2f6a4f',{finish:'satin',cornerRadius:.02}),box(0,.34,.214,.26,.2,.01,'#20282c'),ball(.02,.27,.215,.035,.035,.035,'#ffffff',{finish:'gloss',segments:[10,8]}),box(0,.62,0,.46,.04,.46,'#dfe3e4',{finish:'satin'}),...[[-.15,-.15],[0,-.14],[.15,-.15],[-.14,0],[.02,0],[.15,.01],[-.15,.15],[0,.15],[.15,.14]].map(([x,z],i)=>ball(x,R(.71+(i%2)*.02),z,.075,.075,.075,'#fbfaf4',{finish:'satin',segments:[10,8]})),...[[-.08,-.07],[.08,-.08],[0,.07],[.09,.08],[-.09,.08]].map(([x,z])=>ball(x,.83,z,.075,.075,.075,'#fbfaf4',{finish:'satin',segments:[10,8]})),...[[-.21,-.21],[.21,-.21],[.21,.21],[-.21,.21]].map(([x,z])=>box(x,.76,z,.02,.26,.02,'silver'))];
/** 연습장 옆 그물 — 기둥 넷과 촘촘한 망 */
const rangeNet=()=>{const W=5.4,H=2.7,out=[...[-1,-1/3,1/3,1].flatMap(t=>[cyl(R(t*(W/2-.05)),H/2,0,.045,H,'#2f5a46',{finish:'paint'}),cyl(R(t*(W/2-.05)),.02,0,.09,.04,'#8b9296')]),...[.12,H-.06].map(y=>tube([[-W/2+.05,y,0],[W/2-.05,y,0]],.018,'#2f5a46',{finish:'paint'}))],N={finish:'matte',radial:4,bend:0};
 for(let i=1;i<24;i++){const x=R(-W/2+.05+i*(W-.1)/24);out.push(tube([[x,.12,0],[x,H-.06,0]],.006,'#4f8265',N));}for(let i=1;i<11;i++){const y=R(.12+i*(H-.18)/11);out.push(tube([[-W/2+.05,y,0],[W/2-.05,y,0]],.006,'#4f8265',N));}return out;};

// ── 실내 스포츠 ──
const HOLD=['#e2574c','#f0b23a','#4f8fe0','#5fb37a','#c25bd0','#f08a3c','#23282c'];
/** 홀드 하나 */
const hold=(x,y,z,i)=>{const k=.8+((i*37)%7)/12;return ball(R(x),R(y),R(z),R((.05+((i*5)%3)*.014)*k),R((.04+((i*7)%3)*.012)*k),.038,cycle(HOLD,i*3+Math.floor(i/5)),{finish:'satin',segments:[9,6],rotate:[0,0,(i%5)*.5]});};
/** 클라이밍 벽(곧은 판) — 꺾인 합판과 색 홀드. 높이 2.7m 까지여야 그 위에 천장 냉난방기를 달 자리가 남는다 */
const climbWall=()=>{const W=2.7,T=2.7,out=[box(0,T/2,-.06,W,T,.08,'#8b6f55',{finish:'wood'})];
 for(let c=0;c<3;c++)for(let r=0;r<3;r++)out.push(box(R(-W/2+.45+c*.9),R(.45+r*.9),-.005,.894,.894,.03,(c+r)%3===1?'#7fa8c9':'#eee9de',{finish:'satin'}));
 out.push(ext('z',[[-.45,.9],[.45,.9],[.15,1.78]],.05,'#f0b23a',{at:.035,finish:'satin',bevel:.02}));
 let i=0;for(let r=0;r<8;r++)for(let c=0;c<6;c++){const x=-1.12+c*.45+((r*3+c)%3-1)*.08,y=.2+r*.33+((c*5+r)%3-1)*.06;i++;if((c+r*2)%4===3||Math.abs(x)<.4&&y>.85&&y<1.8&&c!==2)continue;out.push(hold(x,y,Math.abs(x)<.3&&y>.95&&y<1.65?.075:.03,i));}
 return out;};
/** 클라이밍 벽(기운 판) — 앞으로 넘어오는 면과 큰 볼륨 */
const climbOverhang=()=>{const W=2.6,T=2.69,A=.85,B=2.3,k=.6/(B-A),lean=R(Math.atan(k)),face=[[.02,0],[.02,A],[.62,B],[.62,T],[-.1,T],[-.1,0]],at=y=>y<A?.02:y<B?.02+(y-A)*k:.62,mid=(A+B)/2,out=[ext('x',face,W,'#eee9de',{finish:'satin'}),...[-1,1].map(s=>ext('x',face.map(([z,y])=>[R(z+(z>0?.004:0)),y]),.03,'#8b6f55',{at:s*(W/2+.005),finish:'wood'})),flat(0,T+.004,.26,W-.02,.012,.7,'#8b6f55',{finish:'wood'})];
 for(const x of [-.65,0,.65])out.push(box(x,R(A/2),.0225,.006,A-.02,.004,'#c9c2b2'),box(x,mid,R(at(mid)+.003),.006,R(Math.hypot(.6,B-A)-.02),.004,'#c9c2b2',{rotate:[lean,0,0]}));
 out.push(...[[-.6,1.55,'#5fb37a',.26],[.62,1.9,'#7fa8c9',.24]].map(([x,y,m,r])=>({shape:'cylinder',position:[x,y,R(at(y)+.05)],size:[r,.16,r],material:m,finish:'satin',top:.35,sides:5,rotate:[R(HALF+lean),0,0]})));
 let i=3;for(let r=0;r<8;r++)for(let c=0;c<5;c++){const x=-1.05+c*.52+((r*2+c)%3-1)*.09,y=.22+r*.32+((c*4+r)%3-1)*.05;i++;if((c*2+r)%5===4||[[-.6,1.55],[.62,1.9]].some(([a,b])=>Math.hypot(x-a,y-b)<.3))continue;out.push(hold(x,y,at(y)+.012,i));}
 return out;};
/** 추락 매트 — 이어 붙인 네 장 */
const crashMat=()=>[-1.5,-.5,.5,1.5].flatMap((c,i)=>[slab(R(c*1.4),.02,0,1.388,.04,2.5,i%2?'#5b7f9f':'#4a6a88',{r:.03,finish:'leather'}),flat(R(c*1.4),.0408,0,1.2,.0012,.03,'#8fabc4')]);
/** 태권도장 매트 — 푸른 경기장과 붉은 테두리, 조각 이음 */
const dojoMat=()=>{const out=[],nx=9,nz=7,t=.62;for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const edge=!i||!k||i===nx-1||k===nz-1,corner=(i===1||i===nx-2)&&(k===1||k===nz-2);out.push(flat(R((i-4)*t),.009,R((k-3)*t),t-.006,.018,t-.006,edge||corner?'#c9483f':'#3f6fae',{finish:'rubber'}));}return out;};
/** 도복 띠 걸이 — 흰 띠에서 검은 띠까지 */
const beltRack=()=>[...[-.62,.62].map(x=>box(x,.55,.015,.05,1.1,.03,'wood',{finish:'wood'})),...[['#fbfaf5','#e9c93f'],['#4f9a62','#3f6fae'],['#c9483f','#20262a']].flatMap(([a,b],r)=>{const y=R(.98-r*.35);return [tube([[-.66,y,.05],[.66,y,.05]],.016,'wood',{finish:'wood'}),...[[-.44,a],[-.15,a],[.15,b],[.44,b]].flatMap(([x,m],i)=>[box(x,R(y-.0),.055,.2,.05,.055,m,{finish:'fabric',cornerRadius:.015}),plate(R(x-.05),R(y-.14),.08,.045,.26,.012,m,{finish:'fabric',rotate:[0,0,-.07]}),plate(R(x+.05),R(y-.12),.08,.045,.22,.012,m,{finish:'fabric',rotate:[0,0,.09]})])];})];
/** 태극기 액자 — 태극의 지름은 깃면 세로의 반, 괘는 대각선 위에 직각으로 놓인다 */
const flagFrame=()=>{const D=.36,r=D/2,cy=.4,A=Math.atan2(2,3),P=(a,k)=>[R(Math.cos(a)*k),R(cy+Math.sin(a)*k)],face={rotate:[HALF,0,0],finish:'matte'},out=[box(0,cy,.014,1.17,.8,.028,'wood',{finish:'wood'}),plate(0,cy,.03,1.08,.72,.004,'#fdfdfb',{finish:'matte'})];
 out.push(cyl(0,cy,.034,r,.004,'#1f4f8f',face),ext('z',Array.from({length:17},(_,i)=>P(-A+PI*i/16,r)),.004,'#c9373a',{at:.036,finish:'matte'}),cyl(...P(PI-A,r/2),.0375,r/2,.004,'#c9373a',face),cyl(...P(-A,r/2),.0375,r/2,.004,'#1f4f8f',face));
 // 건(왼쪽 위) · 감(오른쪽 위) · 이(왼쪽 아래) · 곤(오른쪽 아래)
 for(const [a,rows]of [[PI-A,[1,1,1]],[A,[0,1,0]],[PI+A,[1,0,1]],[-A,[0,0,0]]])rows.forEach((solid,i)=>{const [px,py]=P(a,r+D/4+D/6+(i-1)*D/8),t=a+HALF;for(const [d,l]of solid?[[0,D/2]]:[[-D/8-.004,D/4-.008],[D/8+.004,D/4-.008]])out.push({...plate(0,0,.034,R(l),R(D/12),.004,'#20262a',{finish:'matte'}),position:[R(px+Math.cos(t)*d),R(py+Math.sin(t)*d),.034],rotate:[0,0,R(t)]});});
 return out;};
/** 세워 두고 차는 샌드백 */
const kickBag=()=>[lathe(0,0,0,[[0,0],[.29,0],[.31,.05],[.29,.2],[.2,.26],[0,.27]],'#2b3236',{finish:'rubber'}),cyl(0,.32,0,.07,.16,'#4a5358'),lathe(0,.36,0,[[0,0],[.16,0],[.185,.04],[.185,1.18],[.15,1.25],[0,1.27]],'#c9483f',{finish:'leather'}),...[.78,1.24].map(y=>lathe(0,y,0,[[.18,-.045],[.189,-.045],[.189,.045],[.18,.045]],'#f7f6f1',{finish:'leather'}))];
/** 겨루기 몸통 보호대와 머리 보호대 걸이 */
const hoguRack=()=>[...[-1,1].flatMap(s=>[tube([[s*.78,.02,-.2],[s*.78,.02,.2]],.018,'#3a4348',{finish:'paint'}),tube([[s*.78,.03,0],[s*.78,1.62,0]],.018,'#3a4348',{finish:'paint'})]),...[.42,1.36].map(y=>tube([[-.78,y,0],[.78,y,0]],.016,'silver')),slab(0,1.64,0,1.6,.03,.3,'wood',{finish:'wood',r:.01}),
 ...[[-.5,'#3f6fae'],[0,'#c9483f'],[.5,'#3f6fae']].flatMap(([x,m])=>[ext('z',[[-.19,-.26],[.19,-.26],[.2,.12],[.13,.26],[.07,.26],[.0,.17],[-.07,.26],[-.13,.26],[-.2,.12]].map(([a,b])=>[R(x+a),R(1.06+b)]),.09,m,{at:.045,finish:'leather',bevel:.02}),cyl(x,1.03,.094,.085,.008,'#f7f6f1',{rotate:[HALF,0,0],finish:'leather'}),tube([[R(x-.1),1.3,.03],[R(x-.09),1.37,0]],.012,'#23282c'),tube([[R(x+.1),1.3,.03],[R(x+.09),1.37,0]],.012,'#23282c'),
  {...ball(x,1.75,.01,.12,.11,.13,m,{finish:'leather'})},box(x,1.72,.115,.13,.08,.04,'#2b3236',{finish:'matte',cornerRadius:.02}),soft(x,.28,.05,.26,.2,.12,m,{radius:.05,finish:'leather'})])];
/** 배드민턴 코트 — 초록 매트와 흰 선. 네트는 가운데(x 방향) */
const badmintonCourt=()=>{const W=5.9,D=5.3,L='#f7f7f2',out=[flat(0,.003,0,W+.6,.006,D+.36,'#8fae9a',{finish:'rubber'}),flat(0,.007,0,W,.004,D,'#3f8a66',{finish:'rubber'})],line=(x,z,w,d)=>out.push(flat(x,.0095,z,w,.0012,d,L,{finish:'matte'}));
 for(const s of [-1,1]){line(s*(W/2-.02),0,.045,D);line(s*(W/2-.36),0,.04,D);line(0,s*(D/2-.02),W,.045);line(0,s*(D/2-.34),W,.04);line(0,s*.85,W,.04);line(0,s*(.85+(D/2-.85)/2),.04,D/2-.85);}return out;};
/** 배드민턴 네트와 기둥 */
const badmintonNet=()=>{const W=6.0,out=[...[-1,1].flatMap(s=>[box(s*(W/2-.03),.03,0,.1,.06,.46,'#3a4348',{finish:'paint',cornerRadius:.015}),cyl(s*(W/2-.03),.8,0,.024,1.56,'#dfe3e4',{finish:'steel'})]),box(0,1.53,0,W-.08,.075,.016,'#fbfbf8',{finish:'fabric'}),box(0,.79,0,W-.08,.016,.01,'#3a4348'),plate(0,1.15,0,W-.09,.7,.003,'#4a5a62',{finish:'glass'})];
 for(let i=1;i<30;i++)out.push(plate(R(-W/2+.04+i*(W-.08)/30),1.15,0,.007,.7,.007,'#2b3a42'));for(let i=1;i<6;i++)out.push(plate(0,R(.8+i*.117),0,W-.09,.007,.008,'#2b3a42'));return out;};
/** 컬링 시트 — 얼음 위의 동심원 하우스와 선 */
const curlingSheet=()=>{const W=6.5,D=3.5,hx=-1.55,ring=(r,m,y)=>cyl(hx,y,0,r,.0014,m,{finish:'gloss'}),out=[flat(0,.003,0,W,.006,D,'#dcebf2',{finish:'gloss'}),flat(0,.0066,0,W,.0012,D-.24,'#eef7fb',{finish:'gloss'}),...[-1,1].map(s=>flat(0,.0074,s*(D/2-.06),W,.006,.12,'#3f6f9c',{finish:'satin'})),ring(1.42,'#3f7fc4',.0079),ring(.98,'#f3f9fc',.0092),ring(.6,'#d9473a',.0105),ring(.2,'#f3f9fc',.0118),
  flat(0,.0128,0,W-.02,.001,.022,'#2b3a42'),flat(hx,.0129,0,.022,.001,D-.26,'#2b3a42'),flat(-3.02,.0129,0,.03,.001,D-.26,'#2b3a42'),flat(2.05,.0129,0,.1,.001,D-.26,'#c9372f')];
 for(const [x,z,l,t]of [[1.1,-.9,.5,.3],[.6,1.1,.4,-.2],[2.7,.8,.36,.4],[2.75,-1.2,.44,.1]])out.push({...flat(0,.0126,0,l,.0008,.012,'#c9dfe9',{finish:'gloss'}),position:[x,.0126,z],rotate:[0,t,0]});return out;};
/** 컬링 스톤 — 화강암 몸통과 색 손잡이 */
const curlingStone=m=>[lathe(0,0,0,[[0,0],[.075,0],[.14,.03],[.158,.065],[.158,.085],[.14,.118],[.07,.14],[0,.142]],'#8a949a',{finish:'stone'}),lathe(0,0,0,[[.156,.058],[.161,.062],[.161,.088],[.156,.092]],'#c3cbcf',{finish:'stone'}),cyl(0,.148,0,.085,.016,m,{finish:'gloss'}),tube([[0,.15,-.05],[0,.21,-.05],[0,.215,.08]],.019,m,{finish:'gloss',bend:.03})];
/** 브룸과 스톤 거치대 */
const broomRack=()=>[box(0,.04,0,1.3,.08,.34,'#3a4348',{finish:'paint'}),...[-.6,.6].map(x=>box(x,.7,-.12,.05,1.3,.05,'#3a4348',{finish:'paint'})),tube([[-.6,1.1,-.12],[.6,1.1,-.12]],.018,'silver'),...[-.42,-.14,.14,.42].flatMap((x,i)=>{const m=i%2?'#e9c93f':'#d9473a';return [tube([[x,.12,.05],[x,1.36,-.1]],.014,'#2b3236'),box(x,.105,.06,.2,.05,.085,m,{finish:'satin',cornerRadius:.012}),box(x,.085,.06,.19,.02,.075,'#f3f3ee',{finish:'fabric'})];})];

/** 컬링 브룸 한 자루 — 곧게 세운 모습 */
const curlingBroom=()=>[tube([[0,.05,0],[0,1.3,0]],.015,'#2b3236',{finish:'satin'}),box(0,.045,0,.22,.05,.09,'#e9c93f',{finish:'satin',cornerRadius:.012}),box(0,.011,0,.2,.022,.08,'#f3f3ee',{finish:'fabric'})];

// ── 손에 쥐는 도구 — 원점이 쥐는 곳, 앞이 +Z (plans/sports.js withTool 이 사람 손에 맞춘다) ──
const HAND={catalogVisible:false,carried:true,hangs:true};
/** 라켓 — 원점(손)에서 dir 쪽으로 뻗는다. 줄 면은 앞을 본다 */
const racket=(pitch,yaw=0)=>{const c=Math.cos(pitch),t=Math.sin(pitch),p=(l,a=0)=>[R(l*Math.sin(yaw)+a*Math.cos(yaw)),R(l*c),R(l*t)],loop=Array.from({length:18},(_,i)=>{const a=i/18*PI*2;return p(.56+Math.cos(a)*.145,Math.sin(a)*.115);});
 return [tube([p(-.1),p(.1)],.017,'#2b3236',{finish:'rubber'}),tube([p(.1),p(.42)],.008,'#d9473a',{finish:'gloss'}),tube(loop,.0095,'#d9473a',{closed:true,finish:'gloss',bend:.05}),...[-.06,0,.06].map(a=>tube([p(.42+Math.abs(a)*.5,a),p(.7-Math.abs(a)*.5,a)],.0035,'#f7f6f1',{radial:4})),...[.48,.56,.64].map(l=>tube([p(l,-.1),p(l,.1)],.0035,'#f7f6f1',{radial:4}))];};
/** 발레 치마 — 원점이 허리 가운데 */
const tutu=()=>[lathe(0,0,0,[[.13,-.03],[.26,-.045],[.4,-.09],[.41,-.075],[.27,-.01],[.15,.03],[.13,.03]],'#f6dfe4',{finish:'linen'}),lathe(0,0,0,[[.14,-.06],[.26,-.085],[.36,-.135],[.365,-.12],[.27,-.06],[.14,-.03]],'#eec6cf',{finish:'linen'}),lathe(0,.035,0,[[.128,-.025],[.17,-.025],[.17,.03],[.128,.03]],'#d98ba0',{finish:'satin'})];

export const OBJECTS=[
 thing('sponsor-backdrop','협찬사 무늬 인터뷰 배경벽','decor',FIX,'VN MB','인터뷰실|믹스드존|기자회견장|포토존','글자 없는 협찬사 표식이 되풀이되는 선수 인터뷰 배경벽',backdrop()),
 thing('mic-bank','방송사 마이크 묶음','decor',FIX,'VN MB PB','인터뷰실|믹스드존|기자회견장','색 표식을 단 마이크 여섯 개를 한 받침에 묶은 인터뷰 마이크',micBank()),
 thing('tactics-table','자석 말 전술 테이블','table',TABLE,'VN SF ED','전술 분석실|감독실|체육 교실','상판에 축구장을 그리고 두 팀의 자석 말을 놓은 작전 테이블',tacticsTable()),
 thing('dugout-seat','선수단 벤치 시트','chair',SEAT,'VN SF','전술 분석실|선수 대기석|벤치','머리 받침과 옆 받침이 있는 붉은 선수단 좌석',dugoutSeat()),
 thing('jersey-wall','팀 유니폼 진열 벽','shelf',STORE,'VN RT','팀스토어|스포츠 매장|기념품점','홈 · 원정 유니폼을 두 줄로 걸고 아래에 접은 옷을 둔 진열 벽',jerseyWall()),
 thing('scarf-rail','응원 머플러 벽 걸이','decor',STORE,'VN RT','팀스토어|기념품점','팀 색 줄무늬 응원 머플러 여덟 장을 건 벽 걸이',move(scarfRail(),0,-.03,0)),
 thing('kit-mannequin','유니폼을 입힌 마네킹','accessory',STORE,'VN RT','팀스토어|스포츠 매장','상의 · 반바지 · 양말까지 갖춰 입히고 발치에 축구공을 둔 마네킹',kitMannequin()),
 thing('ball-cage','축구공이 담긴 철망 통','shelf',STORE,'VN RT SF','팀스토어|스포츠 매장|체육 창고','축구공이 가득 쌓인 네모난 철망 진열 통',ballCage()),
 thing('track-window','경주로가 보이는 관람창','decor',FIX,'VN','경마장 관람홀|관람실','모래 주로를 달리는 말과 기수, 흰 난간과 잔디가 내려다보이는 창',trackWindow()),
 thing('race-viewer','관람석 망원경','decor',FIX,'VN TP PB','경마장 관람홀|전망대','기둥에 세운 큰 쌍안경 모양의 관람용 망원경',raceViewer()),
 thing('ballet-barre','이동식 연습 바','decor',GYM,'VN SF ED','연습실|무용실|필라테스','높이가 다른 나무 봉 둘을 단 이동식 발레 바',barre()),
 thing('amp-stack','기타 앰프','decor',FIX,'VN ED FB','라이브클럽|합주실|공연장','스피커 넷이 든 캐비닛 위에 앰프 머리를 올린 기타 앰프',ampStack()),
 thing('truss-tower','무대 조명 트러스 기둥','decor',FIX,'VN TP MB','라이브클럽|공연장|무대','철골을 엮은 조명 트러스 기둥',trussTower()),
 thing('truss-beam','색 조명을 매단 트러스 보','decor',FIX,'VN TP MB','라이브클럽|공연장|무대','색 조명 일곱을 매단 철골 보',trussBeam(),{hangs:true}),
 thing('body-scanner','체성분 측정기','decor',GYM,'SF MD','체성분 상담실|PT실|검진 신체계측','양손 전극과 결과 화면이 있는 체성분 측정기 기둥',bodyScanner()),
 thing('muscle-chart','인체 근육 걸그림','decor',FIX,'SF MD ED','체성분 상담실|PT실|물리치료실','앞모습과 뒷모습의 근육을 색으로 보인 인체 걸그림',muscleChart()),
 thing('scanner-plate','체성분 측정 발판','rug',GYM,'SF MD','체성분 상담실|PT실','맨발로 올라서는 금속 전극 발판',scannerPlate()),
 thing('pilates-reformer','필라테스 리포머','bed',GYM,'SF','필라테스 스튜디오|재활 운동','스프링에 매인 캐리지와 풋바, 줄이 달린 필라테스 기구',reformer()),
 thing('ladder-barrel','필라테스 래더 배럴','decor',GYM,'SF','필라테스 스튜디오','둥근 배럴과 나무 사다리를 이은 스트레칭 기구',ladderBarrel()),
 thing('pool-water','레인이 그려진 수영장 물','rug',GYM,'SF HT','실내 수영장','바닥과 같은 높이의 세 레인 수영장',poolWater()),
 thing('lane-rope','수영장 레인 로프','rug',GYM,'SF HT','실내 수영장','붉은색 · 흰색 · 파란색 부표를 꿴 레인 줄',laneRope()),
 thing('start-block','수영 출발대','decor',GYM,'SF','실내 수영장','기운 발판과 손잡이가 있는 수영 출발대',startBlock()),
 thing('guard-chair','안전요원 감시대','chair',SEAT,'SF HT TP','실내 수영장|워터파크','사다리로 오르는 높은 의자에 구명 튜브를 건 감시대',guardChair()),
 thing('kiln-dome','황토 불가마','decor',FIX,'SF HT','찜질방|사우나 휴게홀','흙벽돌을 둥글게 쌓고 낮은 문으로 불빛이 새는 불가마',kilnDome()),
 thing('sauna-mat','찜질방 매트와 나무 베개','bed',BEDS,'SF HT','찜질방|사우나 휴게홀','바닥에 까는 얇은 매트와 나무 베개',saunaMat()),
 thing('egg-table','구운 달걀과 식혜 소반','coffeetable',TABLE,'SF HT FB','찜질방|사우나 휴게홀','구운 달걀과 식혜 두 잔을 올린 낮은 소반',eggTable()),
 thing('golf-bag-stand','골프백 거치대','decor',STORE,'SF HT','클럽하우스 로비|골프백 보관소|프로샵','색이 다른 골프백 넷을 세워 둔 나무 거치대',bagStand()),
 thing('green-window','그린이 내다보이는 통창','decor',FIX,'SF HT','클럽하우스 로비|클럽하우스 식당','깃대가 꽂힌 그린과 연못, 벙커가 보이는 나무 창틀 통창',greenWindow()),
 thing('golf-cart','골프 카트','bench',FIX,'SF HT','스타트하우스|카트 대기소|골프장','지붕과 두 줄 좌석이 있고 뒤에 골프백 셋을 실은 전동 카트',golfCart()),
 thing('putting-green','연습 그린','rug',GYM,'SF HT','스타트하우스|골프장','구멍 둘과 공이 놓인 퍼팅 연습 그린',puttingGreen()),
 thing('hole-flag','그린 깃대','decor',GYM,'SF HT','스타트하우스|골프장|드라이빙 레인지','붉은 깃발을 단 홀 깃대',holeFlag()),
 thing('tee-clock','티오프 시계탑','decor',FIX,'SF HT','스타트하우스|골프장','출발 시각을 보는 초록 기둥 시계',teeClock()),
 thing('range-field','연습장 잔디와 과녁','rug',GYM,'SF','드라이빙 레인지|골프 연습장','깎은 줄무늬 잔디에 과녁 그린 셋과 떨어진 공이 있는 연습장',rangeField()),
 ...[['50',.72,'#fbfaf5','#c9372f'],['100',.98,'#fbfaf5','#26405f'],['150',.98,'#e9c93f','#2b3236']].map(([n,w,f,i])=>thing('range-sign-'+n,'연습장 거리 표지 '+n,'decor',GYM,'SF','드라이빙 레인지|골프 연습장',n+'미터 거리를 알리는 연습장 표지판',yardSign(n,w,f,i))),
 thing('bay-divider','타석 칸막이','partition',GYM,'SF','드라이빙 레인지|골프 연습장','아래는 판, 위는 투명판인 골프 타석 칸막이',bayDivider()),
 thing('ball-hopper','골프공 공급기','decor',GYM,'SF','드라이빙 레인지|골프 연습장','위에 공이 가득 담기고 아래로 한 개씩 나오는 공급기',ballHopper()),
 thing('range-side-net','연습장 옆 그물','decor',GYM,'SF','드라이빙 레인지|골프 연습장','기둥 넷에 건 높은 골프 연습장 그물',rangeNet()),
 thing('climb-wall','클라이밍 벽 (곧은 면)','decor',GYM,'SF ED TP','실내 클라이밍장|체험 시설','색 홀드와 볼륨을 붙인 곧은 인공 암벽',climbWall()),
 thing('climb-overhang','클라이밍 벽 (기운 면)','decor',GYM,'SF ED TP','실내 클라이밍장|체험 시설','앞으로 넘어오는 면에 색 홀드를 붙인 인공 암벽',climbOverhang()),
 thing('crash-mat','추락 매트','rug',GYM,'SF ED','실내 클라이밍장|체조실','암벽 아래에 이어 깐 푸른 안전 매트',crashMat()),
 thing('dojo-mat','태권도장 매트','rug',GYM,'SF ED','태권도장|무도장','푸른 경기장에 붉은 테두리를 두른 조각 매트',dojoMat()),
 thing('belt-rack','태권도 띠 걸이','decor',GYM,'SF ED','태권도장|무도장','흰 띠부터 검은 띠까지 색 순서로 건 벽 걸이',beltRack()),
 thing('flag-frame','태극기 액자','decor',FIX,'SF ED PB MI','태권도장|교실|체육관','나무 틀에 넣은 태극기',flagFrame()),
 thing('kick-bag','세워 두는 샌드백','decor',GYM,'SF MI','태권도장|무도장|체력단련실','무거운 받침에 세운 붉은 타격 백',kickBag()),
 thing('hogu-rack','겨루기 보호대 걸이','decor',GYM,'SF ED','태권도장','푸른색 · 붉은색 몸통 보호대와 머리 보호대를 건 걸이',hoguRack()),
 thing('badminton-court','배드민턴 코트 바닥','rug',GYM,'SF ED','배드민턴 코트|체육관','복식 · 단식 선을 그은 초록 배드민턴 코트',badmintonCourt()),
 thing('badminton-net','배드민턴 네트','decor',GYM,'SF ED','배드민턴 코트|체육관','흰 띠를 두른 네트와 두 기둥',badmintonNet()),
 thing('curling-sheet','컬링 시트','rug',GYM,'SF','컬링장|아이스링크','푸른 원과 붉은 원의 하우스를 그린 얼음 시트',curlingSheet()),
 thing('curling-stone-red','컬링 스톤 (빨강)','decor',GYM,'SF','컬링장','붉은 손잡이의 화강암 스톤',curlingStone('#d9473a')),
 thing('curling-stone-yellow','컬링 스톤 (노랑)','decor',GYM,'SF','컬링장','노란 손잡이의 화강암 스톤',curlingStone('#e9c93f')),
 thing('curling-broom','컬링 브룸','decor',GYM,'SF','컬링장','얼음을 문지르는 솔이 달린 컬링 브룸 한 자루',curlingBroom()),
 thing('broom-rack','컬링 브룸 거치대','decor',GYM,'SF','컬링장','솔이 달린 브룸 넷을 세운 거치대',broomRack()),
 thing('held-racket-high','손에 든 라켓 (높이)','decor','사람 소지품','SF ED','배드민턴 코트','머리 위로 치켜든 배드민턴 라켓',racket(.2,.7),HAND),
 thing('held-racket-low','손에 든 라켓 (앞으로)','decor','사람 소지품','SF ED','배드민턴 코트','받을 준비로 앞에 내민 배드민턴 라켓',racket(.95,-.5),HAND),
 thing('held-tutu','발레 연습 치마','decor','사람 소지품','VN','연습실','무용수가 두른 발레 연습 치마',tutu(),HAND),
];
