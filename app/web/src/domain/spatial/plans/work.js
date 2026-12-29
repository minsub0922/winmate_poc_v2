// 일하고 배우는 방 — 업무 공간 · 관제 · 집무실 · 회의실 · 교실 · 열람실 · 창구
import {POINT,dutyDesk,pick,pointAt,printer,sofaGroup,videoWall,workDesks} from './blocks.js';

const s_w=(r,s)=>r.assets[s.desk.assetId].size[0];
/** 책상마다 한 가지씩 — 노트북 · 데스크탑 · 스마트폰 · 태블릿 · 이어폰을 빈 책상에 나눠 올린다 */
function deskDevices(r,sets){
 const use=new Map(),free=[...sets];
 for(const family of ['laptop','allinone','desktop','tablet','phone','earbuds','watch','mobileacc'])while(r.has(family)&&free.length){
  const s=free.shift(),wide=r.assets[s.desk.assetId].size[0]>=1.35;
  const placed=r.on(s.desk,[family],s.monitor?(family==='desktop'?-.62:family==='laptop'?-.47:.47):0,family==='desktop'?-.12:.02,{quiet:true,...(family==='laptop'?{state:'open'}:{}),alt:family==='desktop'?[[-s_w(r,s)/2+.09,-.08],[s_w(r,s)/2-.09,-.08]]:wide?[[.47,.1],[-.47,.1]]:[[.4,.1],[-.4,.1],[0,.05]]});
  if(placed)use.set(s,placed);else break;
 }
 return use;
}
/** 앉아서 일하는 사람 — 모니터가 있으면 그 화면을 쓴다 */
function worker(r,s,pose,role,o={}){return s?.chair&&r.sit(s.chair,pose,role,{uses:[s.monitor?.id,...(o.uses||[])].filter(Boolean),...o,...(o.uses||s.monitor?{uses:[s.monitor?.id,...(o.uses||[])].filter(Boolean)}:{})});}
/** 자리 번호 순서대로 앉힌다 — 책상 위 기기가 있으면 그 기기를 쓰는 자세로 바꾼다 */
function crew(r,sets,use,list,role){
 const byDevice={laptop:'sit-laptop',tablet:'sit-tablet',phone:'sit-call',earbuds:'sit-earbuds',watch:'sit-watch'};
 for(const [i,pose]of list){const s=sets[i];if(!s?.chair)continue;const device=use?.get(s),family=device&&r.assets[device.assetId].kind,own=byDevice[family==='earbuds'?'earbuds':family];
  worker(r,s,own||pose,role,{uses:device?[device.id]:[]});}
}
function printCorner(r,x,z,rot,role,{pose='stand-paper',shelf=true}={}){
 r.zone('print');const p=printer(r,x,z,rot);if(!p)return null;
 if(shelf&&rot===0)r.f('cabinet-office-low',x-r.assets[p.assetId].size[0]/2-.66,.25,0,{quiet:true});
 r.front(p,pose,role,{dist:.62});return p;
}
/** 화면 벽을 보는 관제석 */
function control(r,{role='operator',rows=2,cols=3,wallCols=3,wallRows=2,lead='stand-tablet',leadRole=role,poses=['sit-type','sit-mouse','sit-point','sit-type']}={}){
 const {w}=r;r.zone('screens');
 const f=['videowall','led'].find(f=>r.has(f)),sign=f&&r.entryOf('signage'),sw=sign?sign.asset.size[0]:0;let wall=null;
 // 왼쪽 끝은 화면을 가리키며 말하는 사람의 자리로 비워 둔다
 if(f){const a=r.entryOf(f).asset.size,c=Math.min(wallCols,Math.floor((w-sw-1.7)/a[0]));wall=r.tile([f],'back',1.15+c*a[0]/2,c,wallRows,{y:1.62});if(sign)r.wall(['signage'],'back',1.15+c*a[0]+.3+sw/2,{y:1.62});r.wall(['led'],'left',2.4,{y:1.6});}
 else wall=videoWall(r,w/2+.2,{cols:wallCols,rows:wallRows});
 const sets=workDesks(r,{seats:rows*cols,cols,desk:'desk-console',z0:1.3,pitch:2.15,x0:1.35,gapX:.004}),use=deskDevices(r,sets);void use;
 const order=[1,3,5,0,2,4].filter(i=>sets[i]);for(const [n,i]of order.slice(0,poses.length).entries())worker(r,sets[i],poses[n],role);
 // 책임자 — 브리핑이면 현황판 옆에서 가리키고, 아니면 요원들 뒤에서 현황판을 살핀다
 r.zone('lead');const last=sets.at(-1);if(wall&&lead==='stand-point')r.stand(wall,.62,1.25,POINT,lead,leadRole,{uses:[wall.id]});else if(wall&&last)r.stand(last.desk,w-.75,4.55,165,lead,leadRole,{uses:[wall.id]});
 return {wall,sets};
}
/** 본사 · 매장 운영 — 관제석이 아니라 마주 앉은 업무 책상과, 대시보드 앞에 모인 사람들 */
function operations(r){
 const {w,d}=r;r.zone('screens');const wall=r.wall(['signage','tv'],'back',w-1.1,{y:1.55});
 const sets=workDesks(r,{seats:6,mode:'island',z0:2.95,x0:.3}),use=deskDevices(r,sets);
 // 자판을 치는 사람은 앞줄(3~5: 벽의 화면을 마주 보고, 켜진 모니터가 보이는 쪽)에 먼저 앉힌다
 crew(r,sets,use,pick(r,[[[4,'sit-type'],[0,'sit-mouse'],[2,'sit-call']],[[3,'sit-type'],[1,'sit-call'],[5,'sit-talk']],[[4,'sit-type'],[2,'sit-mouse'],[3,'sit-call']]]),'office');
 r.zone('lead');if(wall){const field=/유지|시설/.test(r.room.name||'');r.stand(wall,w-2.2,1.05,POINT,'stand-point','office',{uses:[wall.id]});r.stand(wall,w-.75,1.7,190,'stand-tablet',field?'technician':'office',{uses:[wall.id]});}
 r.zone('files');r.line('back',.12,['bookshelf-filled','cabinet-office-low']);void d;
}
function meeting(r,{table='table',chair='meeting-sled',n=3,s=3,e=1,west=0,z=3.05,x=r.w/2,role='office',screens=true,poses=['sit-listen','sit-laptop','sit-raise','sit-talk','sit-listen'],presenter='stand-write-board',lead=role,gap=.1}={}){
 const {w}=r;let board=null;
 if(screens){r.zone('screens');const has=['board','tv','signage','videowall','led','epaper'].filter(f=>r.has(f));
  board=r.row(has,'back',.35,w-.35,{y:1.5,space:.35,max:4})[0]||null;}
 r.zone('table');const seatsWanted=r.capacity||r.hint,want=seatsWanted&&seatsWanted!==n+s+e+west?seatsWanted:0;
 if(want){const long=want>8;table=long?'conference':'table';e=want>=2?1:0;west=want>=3?1:0;const rest=want-e-west;n=Math.ceil(rest/2);s=rest-n;}
 const t=r.table(table,x,z,chair,{n,s,e,west,gap,activity:'collaborate',pitch:want>8?.72:undefined}),seats=[...t.s,...t.n,...t.e,...t.w];
 const laptop=r.on(t.table,['laptop'],(t.s[0]?r.local(t.s[0]).x-x:0),.24,{state:'open',quiet:true}),tablet=r.on(t.table,['tablet'],-.5,-.22,{quiet:true,rot:180});r.on(t.table,['monitor'],0,0,{quiet:true});
 r.prop('notebook',t.table,.45,-.28);r.prop('cup-water',t.table,.75,.2);r.prop('catalog-paper',t.table,-.8,.18);
 // 앞쪽(화면을 마주 보는 쪽) 자리부터 앉힌다 — 듣는 사람이 발표자를 등지지 않게
 const chosen=[t.s[0],t.s[2]||t.s[1],t.n[1],t.e[0],t.n[0]].filter(Boolean),more=seats.filter(c=>!chosen.includes(c)),crowd=Math.max(poses.length,Math.round(seats.length*.6));
 const uses=pose=>pose==='sit-laptop'&&laptop?[laptop.id]:pose==='sit-tablet'&&tablet?[tablet.id]:board?[board.id]:[];
 const MORE=['sit-listen','sit-tablet','sit-talk','sit-laptop'];
 [...chosen.slice(0,poses.length),...more.filter((_,i)=>i%2===0),...more.filter((_,i)=>i%2)].slice(0,seats.length>7?crowd:poses.length).forEach((c,i)=>{const pose=i===0&&laptop?'sit-laptop':poses[i]||MORE[i%4];r.sit(c,pose,role,{uses:uses(pose)});});
 if(board){if(presenter==='stand-point')pointAt(r,board,lead);else r.front(board,presenter,lead,presenter==='stand-write-board'?{tx:.35}:{});}
 return {board,table:t,seats,laptop,tablet};
}

export const WORK_PLANS={
 // ── 업무 공간 ──
 'open-office':r=>{
  const {w,d}=r,many=r.capacity>6,sets=workDesks(r,many?{seats:r.capacity,z0:.95,gapX:.3}:{seats:6,mode:'island',z0:2.55}),use=deskDevices(r,sets);
  crew(r,sets,use,many?sets.map((_,i)=>[i,i%3?'sit-type':'sit-mouse']).filter(([i])=>i%4!==3):[[0,'sit-type'],[1,'sit-call'],[3,'sit-mouse'],[5,'sit-type']],'office');
  printCorner(r,w-.4,.36,0,'office');
  r.zone('files');r.f('cabinet-files',.52,.25,0,{quiet:true});r.f('cabinet-files',1.45,.25,0,{quiet:true});
  r.zone('plant');r.f('plant',.45,d-.5);
 },
 'private-office':r=>{
  const {w,d}=r,sets=workDesks(r,{seats:4,mode:'island',z0:2.8}),use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[2,'sit-mouse'],[3,'sit-call']],'office');
  r.zone('files');r.line('back',.15,['cabinet-office-low','cabinet-office-low']);r.zone('coat');r.f('coat-stand-worn',w-.4,.4);
  r.zone('plant');r.f('plant',.45,d-.6);
 },
 'back-office':r=>{
  const {w,d}=r,sets=workDesks(r,{seats:4,mode:'island',z0:3.05,x0:.95}),use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[2,'sit-mouse'],[1,'sit-type']],'office');
  r.zone('files');r.line('back',.1,['cabinet-files','cabinet-files','cabinet-files']);
  printCorner(r,w-.45,.36,0,'office');
  r.zone('plant');r.f('plant',.45,d-.5);
 },
 'admin-office':r=>{
  const {w,d}=r,staff=r.industry==='MI'?'soldier':'clerk',guest=r.industry==='MI'?'soldier':'customer',sets=workDesks(r,{seats:4,z0:1.25,cols:2,x0:.55,pitch:2.2}),use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[3,'sit-mouse'],[1,'sit-call']],staff);
  printCorner(r,w-.4,.36,0,staff==='soldier'?'soldier':'office',{pose:'stand-paper',shelf:false});
  r.zone('visit');const t=r.table('table-cafe-round',w-1.15,3.55,'visitor-cantilever',{n:1,s:1});r.prop('catalog-paper',t.table);r.sit(t.n[0],'sit-listen',staff);r.sit(t.s[0],'sit-phone',guest);
  r.zone('files');r.f('cabinet-files',4.6,.25,0,{quiet:true});void d;
 },
 'medical-office':r=>{
  const {w}=r,sets=workDesks(r,{seats:4,mode:'island',z0:2.75,x0:.95}),use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[2,'sit-mouse']],'doctor');
  r.zone('books');r.line('back',.1,['bookshelf-filled','bookshelf-filled']);printCorner(r,w-.45,.36,0,'doctor',{shelf:false});
  // 쉬는 침대는 커튼으로 가린다
  r.zone('rest');const s=r.f('bed-day',w-.52,3.75,0,{quiet:true});if(s){r.f('curtain-ward',w-1.12,3.75,90,{quiet:true});r.bed(s,'lie-phone','doctor');}
 },
 'teachers-room':r=>{
  const {w}=r,sets=workDesks(r,{seats:4,mode:'island',z0:2.75,x0:.95}),use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[2,'sit-mouse'],[3,'sit-type']],'teacher');
  for(const s of sets)r.prop('book-stack',s.desk,.55,.1);
  r.zone('books');r.line('back',.1,['bookshelf-filled','cabinet-files']);printCorner(r,w-.45,.36,0,'teacher');
  r.zone('talk');const t=r.table('table-cafe-round',w-.95,3.4,'school-chair',{n:1,s:1});r.sit(t.n[0],'sit-listen','student',{scale:.9});
 },
 'print-corner':r=>{
  const {w,d}=r;r.zone('print');const p=printer(r,.85,.36,0);r.f('worktop-120',2.0,.345);r.front(p,'stand-touch-low','student');
  r.zone('pc');const sets=[3.5,4.82,6.14].map(x=>r.desk('desk-compact',x,.33,'library-chair','back')).filter(Boolean);for(const s of sets)s.monitor=r.screen(s,['monitor']);
  worker(r,sets[0],'sit-mouse','student');worker(r,sets[2],'sit-type','student');
  r.zone('sort');const extra=r.f('table-training-fold',1.75,2.75,0);r.prop('paper-tray',extra,-.5,0);r.prop('book-stack',extra,.45,0);r.stand(extra,1.75,3.4,180,'stand-paper','student');
  r.zone('lounge');const g=sofaGroup(r,4.9,4.55,{sofa:'sofa-modular',table:'table-nesting',rug:null});r.sit(g.sofa,'lounge-phone','student',{dx:-.4});r.sit(g.sofa,'lounge-laptop','student',{dx:.42});
  r.zone('waste');r.f('sorting-bins',.24,4.4,270,{quiet:true});void w;void d;
 },
 'call-center':r=>{
  const sets=workDesks(r,{seats:8,desk:'desk-reading',z0:1.25,pitch:2.1,gapX:.12}),use=deskDevices(r,sets),{w,d}=r;void use;
  ['sit-earbuds','sit-type','sit-earbuds','sit-mouse','sit-earbuds','sit-type'].forEach((pose,i)=>worker(r,sets[[0,1,3,4,6,7][i]],pose,'clerk'));
  r.zone('lead');const h=r.f('cabinet-office-low',.24,d-.75,270,{quiet:true});if(h)r.stand(h,1.35,d-.7,200,'stand-tablet','clerk');void w;
 },
 'press-room':r=>{
  const {w,d}=r;r.zone('stage');r.tile(['videowall'],'back',w/2+.2,2,2,{y:1.55});const desk=r.f('lectern-wood',w/2-1.75,.95,0);if(desk)r.stand(desk,w/2-1.75,.46,0,'stand-mic','presenter');
  r.zone('desks');const sets=[2.35,4.0].flatMap(z=>[.95,2.17,4.63,5.85].map(x=>r.desk('desk-compact',x,z,'office-mesh','back',{activity:'lesson'}))).filter(s=>s?.desk&&s.chair);for(const s of sets)s.monitor=r.screen(s,['monitor']);const use=deskDevices(r,sets);
  [0,1,2,4,7].forEach((i,n)=>worker(r,sets[i],use.has(sets[i])?'sit-laptop':['sit-type','sit-raise','sit-type','sit-mouse','sit-type'][n],'office'));
  r.zone('camera');const cam=r.f('camera-tripod',3.4,2.75,190,{quiet:true});if(cam)r.stand(cam,3.45,3.5,185,'stand-touch-mid','operator');printCorner(r,w-.4,.36,0,'office',{shelf:false});void d;
 },
 'broadcast-room':r=>{
  const {w}=r;r.zone('screens');const v=r.tile(['videowall'],'back',2.7,2,2,{y:1.62});
  const sets=workDesks(r,{seats:2,z0:1.55,gapX:.12,x0:1.15});worker(r,sets[0],'sit-mouse','operator');worker(r,sets[1],'sit-type','operator');
  r.zone('console');const c=r.desk('av-console',1.75,3.85,'office-mesh','back');if(c)r.sit(c.chair,'sit-listen','operator',{uses:v?[v.id]:[]});
  r.zone('rack');r.line('back',5.35,['server-rack','server-rack']);const rack=r.inRoom().find(o=>o.assetId==='furniture:server-rack');if(rack)r.front(rack,'stand-tablet','operator',{dist:.75});
},
 // ── 관제 ──
 'control-room':r=>{if(!r.has('videowall','led')&&/본사|데스크|관리자|본관|쇼룸|파크|시설 관리/.test(r.room.name||''))return operations(r);control(r);r.zone('files');r.f('cabinet-office-low',.24,r.d-.75,270,{quiet:true});},
 'plant-control':r=>{control(r,{lead:'stand-tablet',poses:['sit-type','sit-mouse','sit-type']});r.zone('files');r.f('cabinet-files',.24,r.d-.6,270,{quiet:true});},
 'command-room':r=>{const who=r.industry==='MI'?'soldier':'operator';control(r,{role:who,leadRole:who,lead:'stand-point',poses:['sit-type','sit-mouse','sit-call','sit-type','sit-point']});r.zone('files');r.f('cabinet-office-low',.24,r.d-.75,270,{quiet:true});},
 'dealing-room':r=>{
  // 딜러마다 화면 두 대 — 마주 보게 이어 붙인 책상
  const {w}=r;r.zone('screens');const v=r.tile(['videowall'],'back',2.95,3,2,{y:1.62});r.wall(['signage'],'back',5.75,{y:1.62});r.wall(['led'],'left',2.4,{y:1.6});
  r.atLeast('monitor',12);r.zone('desks');const dd=r.size('desk-office')[2]/2+.006,sets=[['front',-dd],['back',dd]].flatMap(([dir,dz])=>[-1.5,0,1.5].map(dx=>r.desk('desk-office',w/2+.15+dx,2.95+dz,'office-mesh',dir))).filter(s=>s?.desk&&s.chair);
  for(const s of sets){s.monitor=r.on(s.desk,['monitor'],-.37,-.22,{quiet:true});r.on(s.desk,['monitor'],.37,-.22,{quiet:true});}
  [[3,'sit-type'],[4,'sit-call'],[0,'sit-mouse'],[1,'sit-type'],[5,'sit-point']].forEach(([i,p])=>worker(r,sets[i],p,'banker')); // 앞줄(3~5)부터 — 켜진 화면 앞에 사람이 앉는다
  r.zone('lead');if(v)r.stand(v,.62,1.35,POINT,'stand-point','office',{uses:[v.id]});r.zone('files');r.f('cabinet-office-low',.24,r.d-.75,270,{quiet:true});
 },
 'sub-control':r=>{
  const {w}=r;r.zone('screens');const v=r.tile(['videowall'],'back',2.95,3,2,{y:1.6});r.wall(['signage'],'back',5.75,{y:1.6});
  const sets=workDesks(r,{seats:4,cols:4,desk:'desk-compact',z0:1.75,gapX:.16});worker(r,sets[0],'sit-mouse','operator');worker(r,sets[1],'sit-point','operator');worker(r,sets[3],'sit-type','designer');
  r.zone('console');const cs=[-1.4,1.4].map(dx=>r.desk('av-console',w/2+dx,3.95,'office-mesh','back')).filter(Boolean);
  if(cs[0])r.sit(cs[0].chair,'sit-point','presenter',{uses:v?[v.id]:[]});if(cs[1]){r.sit(cs[1].chair,'sit-listen','operator',{uses:v?[v.id]:[]});r.stand(cs[1].desk,w/2,3.85,265,'stand-tablet','designer');}
 },
 // ── 집무실 ──
 'ceo-office':r=>{
  const {w,d}=r;r.zone('tv');const tv=r.wall(['tv','signage'],'back',1.75,{y:1.5});
  r.zone('sofa');const sofa=r.watch(r.f('sofa-three',1.75,3.2,180),tv),t=r.f('table-sofa-round',1.75,2.1);r.prop('cup-tea',t,.15,.1);r.f('rug-wool',1.75,2.35,0,{quiet:true});
  r.sit(sofa,'lounge-tablet','office',{dx:-.55});r.sit(sofa,'lounge-talk','office',{dx:.55});
  r.zone('desk');const s=r.desk('desk-executive',w-1.45,2.42,'executive-chair','front');r.screen(s,['monitor']);const lap=r.on(s?.desk,['laptop'],0,.05,{state:'open'});r.prop('nameplate',s?.desk,.55,-.22);r.prop('photo-frame',s?.desk,-.6,-.15);
  r.sit(s?.chair,'sit-laptop','office',{uses:lap?[lap.id]:[]});
  r.f('cabinet-showcase',w-1.45,.27,0,{quiet:true});
  r.zone('closet');r.line('back',3.2,[{p:'airdresser'}]);r.zone('air');r.p('purifier',.24,4.9,270);
  r.zone('plant');r.f('plant-tall',.4,.4);void d;
 },
 'exec-office':r=>{
  const {w,d}=r;r.zone('desk');const s=r.desk('desk-executive',1.7,2.3,'executive-chair','front'),m=r.screen(s,['monitor']),lap=r.on(s?.desk,['laptop'],-.5,.05,{state:'open'});r.prop('nameplate',s?.desk,.6,-.25);
  r.sit(s?.chair,'sit-type','office',{uses:[m,lap].filter(Boolean).map(o=>o.id)});r.f('bookshelf-filled',1.7,.21,0,{quiet:true});
  r.zone('tv');const tv=r.wall(['tv','signage'],'back',4.75,{y:1.5});
  r.zone('table');const t=r.table('table-huddle',4.75,2.95,'meeting-sled',{n:2,s:2,activity:'collaborate'});r.prop('catalog-paper',t.table,.3,.1);
  r.sit(t.s[0],'sit-tablet-show','office');r.sit(t.n[1],'sit-listen','office');void tv;
  r.zone('closet');r.line('left',3.7,[{p:'airdresser'}]);r.zone('air');r.p('purifier',w-.25,.25);
  r.zone('plant');r.f('plant-tall',.42,d-.5,0,{quiet:true});
 },
 'director-office':r=>{
  const {w,d}=r;r.zone('desk');const s=r.desk('desk-office',2.1,1.8,'office-mesh','front'),m=r.screen(s,['monitor']);r.prop('paper-tray',s?.desk,.55,0);r.prop('nameplate',s?.desk,-.5,-.25);
  r.zone('files');r.line('back',3.7,['cabinet-files','cabinet-files']);
  // 방의 주인과 손님 한 사람 — 책상이 아니라 작은 원탁에서 이야기한다
  r.zone('table');const t=r.table('table-cafe-round',4.95,3.1,'meeting-sled',{e:1,west:1});r.prop('cup-mug',t.table);r.sit(t.w[0],'sit-tablet-show','office');r.sit(t.e[0],'sit-listen','office');
  r.zone('desk');if(m)r.sit(s?.chair,'sit-type','office',{uses:[m.id]});
  r.zone('plant');r.f('plant',.45,.45);void w;void d;
 },
 // ── 창구 ──
 'bank-teller':r=>{
  const {w,d}=r,want=r.capacity?Math.max(2,Math.ceil(r.capacity/2)):3,n=Math.min(want,Math.floor((w-.3)/1.75)),pitch=(w-.5)/n;r.zone('desk');const sets=[];
  for(let i=0;i<n;i++){const x=.25+pitch*(i+.5),s=r.desk('desk-office',x,1.75,'bank-teller','front');if(!s)continue;s.monitor=r.screen(s,['monitor'],.35);s.tablet=r.on(s.desk,['tablet'],-.3,-.18,{rot:180,quiet:true});s.visitor=r.face(r.f('bank-consult',x,2.62,180),s.desk,'conversation');sets.push(s);if(i<n-1)r.f('partition-low',x+pitch/2,1.75,90,{quiet:true});}
  deskDevices(r,sets.filter(s=>!s.tablet));
  worker(r,sets[0],'sit-type','banker');r.sit(sets[0]?.visitor,'sit-tablet-lap','customer',{device:false});worker(r,sets[1],'sit-tablet-show','banker');r.sit(sets[1]?.visitor,'sit-listen','customer');worker(r,sets[2],'sit-mouse','banker');
  r.zone('wait');const b=r.f('waiting-beam',1.15,d-1.05,180);r.sit(b,'sit-phone','customer',{dx:-.55});r.zone('plant');r.f('plant-tall',w-.4,.42,0,{quiet:true});void d;
 },
 'nursing-station':r=>{
  const {w,d}=r;r.zone('desk');const sets=[1.15,2.75,4.35].map(x=>r.desk('desk-office',x,.4,'office-mesh','back')).filter(Boolean);for(const s of sets)s.monitor=r.screen(s,['monitor']);
  const use=deskDevices(r,sets);void use;
  worker(r,sets[0],'sit-type','nurse');worker(r,sets[2],'sit-mouse','nurse');
  r.zone('counter');const c=r.f('reception',2.75,3.2);r.prop('paper-tray',c,-.9,0);r.on(c,['tablet','monitor'],.7,-.1,{rot:180});
  r.stand(c,2.2,2.55,0,'stand-tablet','nurse');r.front(c,'stand-talk','customer',{tx:.45,dist:.62});
  r.zone('cart');const cart=r.f('cart-medical',w-.55,1.65,0);if(cart)r.front(cart,'stand-watch','nurse',{dist:.62});r.zone('store');r.f('cabinet-medical',w-.52,.25,0,{quiet:true});
  r.zone('chair');const wc=r.f('wheelchair-manual',w-.95,4.05,125);if(wc)r.sit(wc,'sit-phone',r.industry==='MD'?'patient':'senior');void d;
 },
 // ── 회의 ──
 'meeting-room':r=>{meeting(r,{poses:['sit-laptop','sit-listen','sit-raise','sit-talk'],n:3,s:3,e:1});r.zone('plant');r.f('plant',.45,.5);r.zone('side');r.f('cabinet-office-low',.24,3.4,270,{quiet:true});},
 boardroom:r=>{
  const {w,d}=r;r.zone('screens');const led=r.tile(['led'],'back',w/2-.6,3,3,{y:1.55}),board=r.wall(['board'],'left',2.9,{y:1.45});r.wall(['videowall'],'back',w-.85,{y:1.55});
  r.zone('table');const want=r.capacity||10,t=r.table('conference',w/2,3.2,'meeting-sled',{n:Math.ceil((want-2)/2),s:Math.floor((want-2)/2),e:1,west:1,pitch:4.2/Math.ceil((want-2)/2),activity:'collaborate'});
  for(const [i,c]of t.chairs.entries())if(i%2===0)r.prop('cup-water',t.table,Math.max(-2,Math.min(2,r.local(c).x-w/2)),r.local(c).z<3.2?-.38:.38);
  // 화면을 마주 보는 쪽부터 앉힌다 — 듣는 사람이 발표자를 등지지 않게
  const seat=[t.s[0],t.s[2],t.n[1],t.n[3],t.e[0],t.w[0],t.s[3]].filter(Boolean),poses=['sit-tablet-lap','sit-listen','sit-listen','sit-listen','sit-talk','sit-phone','sit-listen'];
  seat.forEach((c,i)=>r.sit(c,poses[i]==='sit-laptop'?'sit-listen':poses[i],'office',{uses:led?[led.id]:[]}));
  if(led)r.front(led,'stand-clicker','presenter',{tx:1.75,dist:.75});void board;void d;
 },
 'briefing-room':r=>{const m=meeting(r,{n:0,s:3,e:1,west:1,role:'worker',lead:'inspector',poses:['sit-laptop','sit-listen','sit-listen','sit-raise'],presenter:'stand-point'});void m;r.zone('locker');r.line('left',3.55,['locker-changing']);r.zone('side');r.f('cabinet-office-low',.24,2.0,270,{quiet:true});},
 'training-room':r=>{
  const {w}=r;r.zone('screens');const b=r.row(['board','tv','signage'],'back',.9,w-.4,{y:1.5,space:.5})[0],who=r.industry==='MF'?'crew':'office';
  const sets=[];r.zone('desks');for(const z of [2.2,4.0])for(const x of [1.6,5.2]){const t=r.f('table-training-fold',x,z);if(!t)continue;for(const dx of [-.45,.45])sets.push({t,c:r.face(r.f('training-stack',x+dx,z+.6,180),t,'lesson')});}
  const xr=r.on(sets[0]?.t,['xr'],.45,0);['sit-tablet-lap','sit-raise','sit-listen','sit-laptop','sit-listen'].forEach((p,i)=>{const s=sets[[0,3,5,2,6][i]];if(s)r.sit(s.c,p,who,{uses:b?[b.id]:[]});});
  pointAt(r,b,'lecturer');if(xr)r.stand(sets[1].t,w/2,2.6,180,'stand-xr',who==='crew'?'crew':'worker');
 },
 'pb-lounge':r=>{
  const {w,d}=r;r.zone('tv');const tv=r.wall(['tv','signage'],'back',w/2-.3,{y:1.5});r.f('cabinet-hotel',w/2-.3,.25);
  r.zone('table');const t=r.table('table-huddle',w/2-.3,3.3,'bank-consult',{n:1,s:2,activity:'collaborate'});r.prop('cup-tea',t.table,.55,.15);r.prop('catalog-paper',t.table,-.5,.1);
  r.sit(t.n[0],'sit-tablet-show','banker');r.sit(t.s[0],'sit-listen','customer');r.sit(t.s[1],'sit-talk','customer');void tv;
  r.zone('bar');if(r.has('water')){const b=r.line('back',5.35,[{f:'worktop-90',as:'top'}]).names.top;r.on(b,['water'],0,0);}r.zone('plant');r.f('plant-tall',.42,.42);r.zone('rest');r.f('sofa-modular',.5,4.2,270,{quiet:true});void d;
 },
 'consult-room':r=>{
  const {w,d}=r;r.zone('screens');r.row(['tv','signage','board'],'back',1,w-1);
  if(/방문|현장/.test(r.room.name||'')){ // 고객의 자리로 찾아간 상담 — 소파와 낮은 탁자, 태블릿을 돌려 보이는 상담원
   r.zone('sofa');const s=r.f('sofa-three',3.3,4.1,180),t=r.f('coffeetable',3.3,3.0);r.f('rug-wool',3.3,2.9,0,{quiet:true});const a=r.face(r.f('sofa-single',3.3,1.85,0),t,'conversation');
   r.prop('catalog-paper',t,-.25,.05);r.prop('cup-tea',t,.3,.1);r.sit(a,'sit-tablet-show','banker');r.sit(s,'lounge-talk','customer',{dx:-.55});r.sit(s,'lounge-phone','customer',{dx:.6});
   r.zone('side');r.f('bookshelf-filled',1.0,.21);r.f('cabinet-hotel',5.4,.25,0,{quiet:true});r.zone('plant');r.f('plant-tall',.42,2.4,0,{quiet:true});r.zone('bag');r.f('floorlamp',5.35,4.3,0,{quiet:true});void d;return;
  }
  r.zone('table');const t=r.table('table-huddle',w/2,3.0,'visitor-cantilever',{n:1,s:2,activity:'collaborate'}),tab=r.on(t.table,['tablet'],-.35,.12,{quiet:true}),lap=r.on(t.table,['laptop'],0,-.2,{state:'open',rot:180});
  r.sit(t.n[0],lap?'sit-laptop':'sit-tablet-show','banker',{uses:lap?[lap.id]:[]});r.sit(t.s[0],'sit-listen','customer');r.sit(t.s[1],'sit-phone','customer');void tab;
  r.zone('side');r.f('bookshelf-filled',1.0,.21);r.zone('plant');r.f('plant',w-.45,.5);r.zone('files');r.f('cabinet-office-low',.25,d-1.9,270,{quiet:true});
 },
 'design-consult':r=>{
  const {w,d}=r,entry=/입구|라운지/.test(r.room.name||'');
  if(entry){
   // 들어서면 안내 데스크와 기다리는 소파, 안쪽에 상담 테이블
   r.zone('front');const c=r.f('desk-reception-small',1.55,1.75);r.prop('catalog-paper',c,.35,.1);if(c){r.stand(c,1.45,1.02,0,'stand-tablet','receptionist',{device:'own'});r.front(c,'stand-talk','customer',{tx:.25,dist:.6});}
   r.zone('samples');r.line('back',2.75,['sample-wall']);const tier=r.f('sample-table',5.55,.6);if(tier)r.front(tier,'stand-photo','shopper',{dist:.7});
   r.zone('sofa');const g=sofaGroup(r,1.5,4.75,{sofa:'sofa',table:'table-sofa-round',rug:null});r.prop('catalog-paper',g.table);r.sit(g.sofa,'lounge-phone','customer',{dx:.45});
   r.zone('table');const t=r.table('table-huddle',5.0,3.35,'visitor-cantilever',{n:1,s:2,activity:'collaborate'});r.on(t.table,['tablet'],-.3,-.15,{rot:180,quiet:true});r.prop('catalog-paper',t.table,.35,.12);
   r.sit(t.n[0],'sit-tablet-show','designer');r.sit(t.s[0],'sit-talk','customer');r.sit(t.s[1],'sit-listen','customer');void d;return;
  }
  r.zone('samples');r.line('back',.3,['sample-wall','sample-wall']);
  r.zone('table');const t=r.table('table-dining-four',w/2-.2,3.4,'visitor-cantilever',{n:1,s:2,activity:'collaborate'}),m=r.on(t.table,['monitor'],.3,-.18,{rot:180}),lap=r.on(t.table,['laptop'],-.2,-.18,{state:'open',rot:180});r.prop('catalog-paper',t.table,.1,.2);
  r.sit(t.n[0],lap?'sit-laptop':'sit-tablet-show','designer',{uses:[lap,m].filter(Boolean).map(o=>o.id)});r.sit(t.s[0],'sit-tablet-lap','customer');r.sit(t.s[1],'sit-talk','customer');
  r.zone('tier');const tier=r.f('sample-table',w-1.3,.6);if(tier)r.front(tier,'stand-photo','shopper',{dist:.7});r.zone('plant');r.f('plant-tall',.42,3.6,0,{quiet:true});
 },
 'owner-office':r=>{
  const {w,d}=r;r.zone('desk');const s=r.desk('desk-office',2.2,.42,'office-mesh','back'),lap=r.on(s?.desk,['laptop'],0,0,{state:'open'});r.on(s?.desk,['phone'],.45,.1);r.prop('paper-tray',s?.desk,-.5,-.1);
  r.sit(s?.chair,'sit-laptop','office',{uses:lap?[lap.id]:[]});
  r.zone('files');r.line('back',3.4,['cabinet-files','locker-office']);
  r.zone('print');const p=printer(r,w-.35,2.2,90);if(p)r.front(p,'stand-paper','office',{dist:.6});
  r.zone('table');const t=r.table('table-cafe-round',2.2,3.5,'visitor-cantilever',{e:1,west:1});r.on(t.table,['tablet'],0,0);r.sit(t.w[0],'sit-tablet-lap','office');
  r.zone('control');const c=r.row(['controller'],'left',1.2,2.4,{y:1.4,space:.25});void c;r.zone('plant');r.f('plant',.45,d-.6,0,{quiet:true});
 },
 'station-office':r=>{
  // 역무실 — 승강장 화면을 보는 근무 책상 둘과 여객 창구
  const {w,d}=r,sets=[1.15,2.75].map(x=>{r.zone('desks');return r.desk('desk-office',x,.42,'office-mesh','back');}).filter(Boolean),lap=r.on(sets[0]?.desk,['laptop'],0,0,{state:'open'});r.on(sets[1]?.desk,['phone'],.45,.1);
  r.sit(sets[0]?.chair,'sit-laptop','security',{uses:lap?[lap.id]:[]});r.sit(sets[1]?.chair,'sit-laptop','security');
  r.zone('window');const c=r.f('desk-reception-small',4.95,2.75);r.on(c,['tablet'],0,-.05,{rot:180});if(c){r.stand(c,4.8,2.0,0,'stand-tablet-show','guide',{device:'own'});r.front(c,'stand-talk','customer',{tx:.2,dist:.6});}
  r.zone('files');r.line('back',4.0,['cabinet-files','locker-office']);r.zone('print');printer(r,w-.35,4.0,90);
  r.zone('table');const t=r.table('table-cafe-round',1.75,3.65,'visitor-cantilever',{e:1,west:1});r.prop('cup-mug',t.table);r.sit(t.w[0],'sit-phone','guide');r.zone('control');r.row(['controller'],'left',1.2,2.4,{y:1.4,space:.25});void d;
 },
 // ── 교실 · 학습 ──
 classroom:r=>{classroom(r,{role:'student'});},
 'k12-class':r=>{classroom(r,{role:'student',scale:.86});},
 'digital-class':r=>{
  const {w}=r;r.zone('board');const b=r.wall(['board','signage','tv'],'back',w/2,{y:1.45});
  const kids=[];for(const [i,x]of [1.75,5.05].entries()){r.zone('group-'+i);const t=r.table('table-huddle',x,2.95,'school-chair',{n:2,s:2,activity:'collaborate'});for(const [c,dx,dz,rot]of [[t.n[0],-.42,-.2,180],[t.n[1],.42,-.2,180],[t.s[0],-.42,.2,0],[t.s[1],.42,.2,0]]){const tab=r.on(t.table,['tablet'],dx,dz,{rot});kids.push({c,tab});}}
  ['sit-tablet','sit-talk','sit-listen','sit-tablet','sit-tablet','sit-talk'].forEach((p,i)=>{const k=kids[[0,2,3,4,5,7][i]];if(k?.c)r.sit(k.c,p,'student',{uses:k.tab?[k.tab.id]:[]});});
  r.zone('board');pointAt(r,b,'teacher');r.zone('shelf');r.f('bookshelf-filled',r.w-.8,.21,0,{quiet:true});
 },
 'lecture-hall':r=>{
  // 대형 강의실 — 긴 책상에 이어 앉은 스무 자리 남짓, 앞은 강연대와 큰 화면
  const {w}=r;r.zone('board');const b=r.has('ledwall','led','videowall')?videoWall(r,w/2+.3,{cols:3,rows:2}):r.wall(['board','signage','tv'],'back',w/2+.3,{y:1.5});
  r.f('lectern-wood',.95,.8,0);if(b)r.front(b,'stand-write-board','lecturer',{tx:.4});
  r.zone('desks');const sets=[1.98,3.22,4.46].flatMap(z=>[1.45,5.35].flatMap(x=>{const t=r.f('table-training-fold',x,z);if(!t)return [];return [-.62,0,.62].map(dx=>({t,dx,c:r.face(r.f('lecture-chair',x+dx,z+.6,180),t,'lesson')})).filter(s=>s.c);}));
  for(const s of sets)s.tablet=r.on(s.t,['tablet'],s.dx,0,{quiet:true});
  const poses=['sit-tablet','sit-listen','sit-tablet','sit-raise','sit-tablet','sit-listen','sit-laptop','sit-tablet','sit-listen'];
  sets.forEach((s,i)=>{if((i*5+3)%9===7||(i*5+3)%9===2)return;const pose=poses[i%9];r.sit(s.c,pose,'student',{uses:[pose==='sit-laptop'?null:s.tablet?.id,b?.id].filter(Boolean)});});
 },
 'computer-lab':r=>{
  const {w,d}=r;r.zone('front');const main=r.wall(['board','signage','tv'],'back',w/2,{y:1.5}),note=r.wall(['epaper'],'back',main?.7:w/2+1.6,{y:1.55}),board=main||r.f('board-wall',w/2-.1,.07,0,{mount:'wall',e:.95});void note;
  r.zone('desks');const sets=[2.15,3.85].flatMap(z=>[.9,2.12,4.68,5.9].map(x=>r.desk('desk-compact',x,z,'library-chair','back',{activity:'lesson'}))).filter(s=>s?.desk&&s.chair);for(const s of sets)s.monitor=r.screen(s,['monitor']);const use=deskDevices(r,sets);
  crew(r,sets,use,[[0,'sit-type'],[1,'sit-mouse'],[2,'sit-type'],[4,'sit-mouse'],[6,'sit-type'],[7,'sit-listen']],'student');
  r.zone('front');if(main)pointAt(r,main,'teacher');else if(board)r.stand(board,w/2-1.35,.95,POINT,'stand-point','teacher');
  printCorner(r,w-.4,.36,0,'student',{shelf:false});if(r.has('xr')){r.zone('xr');const t=r.f('table-bar-high',.95,.36),o=r.on(t,['xr'],.35,0);r.prop('headset-dock',t,-.35,0);if(o)r.stand(t,.85,1.05,180,'stand-xr','student');}void d;
 },
 library:r=>{
  const {w,d}=r,lounge=/라운지/.test(r.room.name||'');r.zone('shelves');r.line('back',.05,['bookshelf-filled','bookshelf-filled','bookshelf-filled']);
  r.zone('screens');const s=r.row(['signage','epaper','tv'],'back',4.0,w-.2,{y:1.55,space:.25});if(s[0])r.front(s[0],'stand-look','student',{dist:.95});
  // 대출 데스크 — 사서는 방을 보고 앉지 않고 서서 맞는다
  r.zone('loan');const c=r.f('desk-reception-small',w-1.1,s[0]?3.05:1.95);r.on(c,['allinone','monitor'],-.35,-.1,{rot:180,quiet:true});r.prop('book-stack',c,.35,.05);if(c){const z=s[0]?3.05:1.95;r.stand(c,w-1.0,z-.72,0,'stand-touch-low','librarian');r.front(c,'stand-phone','student',{tx:.15,dist:.5});}
  r.zone('carrels');const seats=[1.45,2.8].map(z=>r.desk('desk-carrel',.4,z,'library-chair','left')).filter(Boolean);if(seats[0]){const lap=r.on(seats[0].desk,['laptop'],0,0,{state:'open'});void lap;r.sit(seats[0].chair,'sit-laptop','student');}
  r.zone('table');const t=r.table('table-dining-four',3.25,3.1,'library-chair',{n:2,s:2,activity:'collaborate'});r.prop('book-open',t.table,-.35,.18);r.prop('book-stack',t.table,.4,-.15);
  r.sit(t.n[0],'sit-tablet','student');r.sit(t.s[1],'sit-phone','student');r.sit(t.s[0],'sit-listen','student');
  if(lounge){r.zone('lounge');const g=r.f('sofa-modular',1.25,5.2,180);r.f('table-side',2.35,5.2,0,{quiet:true});r.sit(g,'lounge-phone','student',{dx:-.35});r.sit(g,'lounge-tablet','student',{dx:.4});}
  else{r.zone('pc2');const p2=(r.has('monitor')||r.has('allinone'))&&r.desk('desk-compact',.35,4.65,'library-chair','left');if(p2){p2.monitor=r.screen(p2,['monitor','allinone']);worker(r,p2,'sit-mouse','student');}}void d;
 },
 'study-room':r=>{
  const {w,d}=r,sets=workDesks(r,{seats:6,desk:'desk-reading',chair:'library-chair',z0:.95,pitch:2.0,gapX:.6});
  const taken=sets.length<=6?[0,2,3,5]:sets.map((_,i)=>i).filter(i=>i%5!==1&&i%5!==4),poses=['sit-tablet','sit-laptop','sit-phone','sit-tablet'];taken.forEach((n,i)=>{const s=sets[n];if(s?.chair)r.sit(s.chair,poses[i%4],'student');});
  r.zone('books');r.f('bookshelf-filled',.21,d-.75,270,{quiet:true});r.zone('plant');r.f('plant',w-.45,.5,0,{quiet:true});
 },
 'focus-room':r=>{
  // 1인석 여러 칸 — 칸막이마다 책상 하나, 의자 하나
  const {w,d}=r,xs=[.98,2.6,4.22,5.84];r.zone('booths');const sets=xs.map(x=>r.desk('desk-carrel',x,.42,'library-chair','back')).filter(Boolean);for(const x of [1.79,3.41,5.03])r.f('panel-fabric',x,.95,90,{quiet:true});
  const lap=sets[0]&&r.on(sets[0].desk,['laptop','tablet'],0,.05,{state:'open'});sets.slice(1).forEach(s=>r.on(s.desk,['monitor'],0,0,{quiet:true}));
  r.sit(sets[0]?.chair,'sit-laptop','student',{uses:lap?[lap.id]:[]});r.sit(sets[1]?.chair,'sit-tablet','student');r.sit(sets[3]?.chair,'sit-earbuds','student');
  r.zone('rest');const s=r.f('sofa-single',1.35,4.2,180);r.f('table-side',2.1,4.2,0,{quiet:true});r.sit(s,'lounge-phone','student');r.zone('locker');r.f('locker-office',.25,2.75,270,{quiet:true});void w;void d;
 },
 'home-study':r=>{
  const {w,d}=r;r.zone('desk');const s=r.desk('desk-compact',1.35,.33,'library-chair','back'),tab=r.on(s?.desk,['tablet'],0,.08);r.prop('book-stack',s?.desk,-.42,-.05);r.prop('pen-cup',s?.desk,.45,-.15);r.f('bookshelf-filled',2.7,.21);
  r.sit(s?.chair,'sit-tablet','student',{scale:.86,uses:tab?[tab.id]:[]});
  // 거실 한쪽 — 소파의 부모와 그 앞 러그의 아이가 한 묶음이다
  r.zone('living');const sofa=r.f('sofa-modular',4.6,3.9,180);r.f('table-side',5.75,3.9,0,{quiet:true});r.sit(sofa,'lounge-phone','customer',{dx:.35});const rug=r.f('rug-circle',4.4,2.45);r.floor(rug,4.25,2.45,25,'floor-tablet','student',{scale:.74});
  r.zone('toys');r.f('shelf-kids',5.0,.18,0,{quiet:true});r.f('toy-blocks',6.05,.5,0,{quiet:true});r.zone('plant');r.f('plant',.45,4.4,0,{quiet:true});void w;void d;
 },
 'pc-cafe':r=>{
  const sets=workDesks(r,{seats:8,desk:'desk-compact',chair:'gaming-chair',z0:1.0,pitch:2.0,gapX:.18}),{d}=r;deskDevices(r,sets);
  ['sit-mouse','sit-type','sit-mouse','sit-earbuds','sit-mouse'].forEach((p,i)=>worker(r,sets[[0,1,3,4,6][i]],p,'customer'));
  for(const i of [1,4])if(sets[i])r.prop('cup-paper',sets[i].desk,.48,.12);
  r.zone('snacks');r.f('snack-shelf',.21,d-.6,270,{quiet:true});
 },
 lab:r=>{
  const {w,d}=r;r.zone('bench');const sets=[1.0,2.85].map(x=>r.desk('table-workbench',x,.44,'industrial-chair','back')).filter(Boolean);for(const s of sets)s.monitor=r.screen(s,['monitor']);r.prop('lab-glassware',sets[1]?.desk,.55,.05);
  r.zone('wet');r.line('back',3.95,['sink-steel','cabinet-medical']);
  r.zone('island');const a=r.f('table-lab',1.75,3.1),b=r.f('table-lab',3.56,3.1);r.prop('lab-glassware',a,.45,0);r.prop('lab-glassware',b,-.4,.05);r.prop('notebook',a,-.55,.1);
  const tab=r.on(b,['tablet'],.35,.12);deskDevices(r,sets);worker(r,sets[0],'sit-type','researcher');
  if(a)r.stand(a,1.95,2.42,0,'stand-both-mid','researcher');if(b){r.stand(b,3.3,3.78,180,'stand-both-mid','researcher');if(tab)r.stand(b,4.05,2.42,0,'stand-tablet','researcher');}
  r.zone('side');const more=r.desk('table-workbench',w-.42,2.75,'industrial-chair','right');if(more){more.monitor=r.screen(more,['monitor']);worker(r,more,'sit-mouse','researcher');}
  printCorner(r,w-.4,4.7,90,'researcher',{shelf:false});void d;
 },
};
function classroom(r,{role,scale=1}){
 const {w,d}=r;r.zone('board');const b=r.wall(['board','signage','tv'],'back',w/2,{y:1.45});
 const want=r.capacity||8,cols=Math.min(want,Math.max(1,Math.floor((w-.5)/1.45))),rows=Math.ceil(want/cols),pitch=rows>1?Math.min(1.32,(d-1.5-2.25)/(rows-1)):1.32,sets=[];r.zone('desks');
 for(let i=0;i<want;i++){const x=w/2+((i%cols)-(cols-1)/2)*Math.min(1.5,(w-.6)/cols),s=r.desk('desk-student',x,2.25+Math.floor(i/cols)*pitch,'school-chair','back',{activity:'lesson'});if(!s)continue;s.tablet=r.on(s.desk,['tablet'],0,-.02,{quiet:true});sets.push(s);}
 const lap=sets[2]&&!sets[2].tablet&&r.on(sets[2].desk,['laptop'],0,0,{state:'open'});void lap;
 const poses=['sit-tablet','sit-raise','sit-listen','sit-tablet','sit-tablet','sit-raise','sit-tablet','sit-listen'];
 sets.forEach((s,i)=>{if((i*7+3)%8===6||sets.length>10&&(i*5+2)%7===3)return;r.sit(s.chair,poses[i%8],role,{scale,uses:[s.tablet?.id,b?.id].filter(Boolean)});});
 r.zone('board');if(b)r.front(b,'stand-write-board','teacher',{tx:.45});
 r.zone('teacher');const t=r.f('desk-compact',.95,1.0,90,{quiet:true});r.on(t,['laptop','monitor'],0,0,{rot:180,state:'open'});r.zone('shelf');r.f('bookshelf-filled',w-.75,.21,0,{quiet:true});
}
