// 모이고 보는 곳 — 강당 · 연회장 · 예배당 · 상영관 · 전시실 · 스튜디오 · 관중석
import {pointAt,videoWall,wallSpeaker} from './blocks.js';
/** 무대 쪽 화면 — 대형 LED 가 있으면 가운데, 나머지는 그 옆에 나란히 */
function backdrop(r,{y=1.45,sides=true,from=.25,to=r.w-.25}={}){
 r.zone('screens');const {w}=r;let main=null;
 if(r.has('ledwall'))main=r.wall(['ledwall'],'back',w/2,{y});else if(r.has('cinema'))main=r.wall(['cinema'],'back',w/2,{e:.12});else if(r.has('led'))main=r.tile(['led'],'back',w/2,5,3,{y});
 // 큰 화면이 없고 사이니지뿐이면 같은 제품을 이어 무대 화면을 만든다
 if(!main&&!r.has('board','videowall')&&r.has('signage'))return videoWall(r,w/2,{cols:3,rows:2,y:Math.max(y,1.55)});
 if(!main)return r.row(['board','signage','tv','videowall'],'back',from+.9,to-.9,{y:1.6,space:.4,max:3})[0]||null;
 const on=r.span(main),half=Math.max(w/2-on.from,on.to-w/2); // 실제로 놓인 폭(이어 놓은 화면 전체)
 const room=w/2-half-from-.12,side=(list,at)=>{const f=list.find(k=>r.entryOf(k)?.asset.size[0]<=room);if(f)r.wall([f],'back',at,{y});};
 if(sides){side(['board','videowall','signage','tv'],(from+w/2-half)/2);side(['videowall','signage','tv','epaper'],(to+w/2+half)/2);}
 return main;
}
/** 스피커 스탠드 한 쌍(both=false 면 오른쪽 하나) */
function speakers(r,z=.95,{x=.42,both=true}={}){
 if(!r.has('speaker'))return;if(both)r.atLeast('speaker',2);
 for(const [i,at]of (both?[x,r.w-x]:[r.w-x]).entries()){if(!r.has('speaker'))break;r.zone('speaker-'+i);const s=r.f('speaker-stand',at,z,0,{alt:[[at,z+.4],[at,z+.8]]});r.on(s,['speaker'],0,0);}
}
/** 관객 — order 의 자리에 poses 를 차례로 앉힌다 */
function crowd(r,seats,list,target){for(const [i,pose,role='customer',o={}]of list){const s=seats[i];if(s)r.sit(s,pose,role,{...(target&&/view|raise|listen|snack|drink/.test(pose)?{uses:[target.id]}:{}),...o});}}
const BLOCK=[.62,1.22,1.82,2.42,4.38,4.98,5.58,6.18];

export const STAGE_PLANS={
 auditorium:r=>{
  const {w}=r,main=backdrop(r);r.zone('stage');r.f('stage-floor-wide',w/2,1.07);const l=r.f('lectern-wood',w/2-1.88,1.2);if(r.has('monitor')){const tb=r.f('desk-compact',w/2+1.55,1.3,0,{quiet:true});r.on(tb,['monitor'],0,-.05,{rot:180,quiet:true});}
  // 연단에는 발표자 한 사람
  if(l&&main)r.stand(main,w/2-1.1,1.25,r.has('ledwall')?0:350,'stand-clicker','presenter',{uses:[main.id]});else if(l)r.stand(l,w/2-1.88,.7,0,'stand-mic','presenter');speakers(r);
  r.zone('seats');const s=r.seats('hall-seat',BLOCK,[3.1,4.05,5.0],180,main),role=r.industry==='ED'?'student':r.industry==='MD'?'doctor':'office';
  crowd(r,s,[[1,'sit-listen',role],[2,'sit-phone-row',role],[4,'sit-tablet-lap',role],[6,'sit-listen','customer'],[8,'sit-view',role],[10,'sit-raise',role],[11,'sit-listen',role],[13,'sit-view','customer'],[15,'sit-tablet-lap',role],[17,'sit-listen',role],[19,'sit-phone-row','customer'],[20,'sit-view',role],[22,'sit-listen',role]],main);
  if(r.has('xr')){r.zone('xr');const t=r.f('table-side',w-.35,1.95);r.on(t,['xr']);}
 },
 'show-hall':r=>{
  // 공연장 — 출연진이 무대에서 노래하고 춤춘다. 강연대는 없다
  const {w}=r,main=backdrop(r);r.zone('stage');r.f('stage-floor-wide',w/2,1.07);speakers(r);r.zone('stage');const ms=r.f('mic-stand',w/2-.05,1.75,180);r.f('guitar-stand',w/2-1.95,.95,20,{quiet:true});if(main){r.stand(ms||main,w/2-.1,1.2,0,'stand-guitar','performer',{uses:[main.id]});r.stand(main,w/2-1.35,1.15,10,'stand-cheer','performer',{uses:[main.id]});r.stand(main,w/2+1.2,1.15,350,'stand-stretch','performer',{uses:[main.id]});}
  r.zone('seats');const s=r.seats('hall-seat',BLOCK,[3.15,4.1,5.05],180,main);
  crowd(r,s,[[1,'sit-cheer','student'],[2,'sit-phone-row','customer'],[4,'sit-view','customer'],[5,'sit-cheer','shopper'],[7,'sit-snack','student'],[8,'sit-view','student'],[10,'sit-cheer','customer'],[12,'sit-snack','customer'],[13,'sit-view','shopper'],[15,'sit-phone-row','student'],[17,'sit-view','customer'],[18,'sit-cheer','student'],[20,'sit-drink','customer'],[22,'sit-view','student']],main);
 },
 'community-hall':r=>{
  const {w}=r,main=backdrop(r);r.zone('stage');r.f('stage-floor',w/2,1.12);if(main)r.stand(main,w/2,1.35,0,'stand-stretch','trainer',{uses:[main.id]});speakers(r);
  r.zone('seats');const s=r.seats('care-highback',[1.0,2.0,4.8,5.8],[2.95,4.25],180,main);
  const elder=r.industry==='MD'?'patient':'senior';crowd(r,s,[[0,'sit-view',elder],[1,'sit-cheer',elder==='senior'?'senior':'customer'],[2,'sit-listen',elder],[3,'sit-watch',elder],[5,'sit-phone','customer'],[6,'sit-drink',elder]],main);
  r.stand(s[1],3.35,3.05,250,'stand-tablet','caregiver');void w;
 },
 banquet:r=>{
  // 원탁은 무대에서 1m 가까이 떨어뜨린다
  const {w,d}=r,main=backdrop(r);r.zone('stage');r.f('zone-floor',w/2,.95);const l=r.f('lectern-wood',w/2-.85,.95);if(l)r.stand(l,w/2-.85,.42,0,'stand-mic','presenter',{uses:main?[main.id]:[]});speakers(r,.95); // 벽에서 떼어 둔다 — 붙이면 옆 화면의 아래를 가린다
  const tables=[1.5,5.3].map((x,i)=>{r.zone('table-'+i);return r.table('banquet-round',x,4.05,'banquet-chair',{n:2,s:2,e:1,west:1,pitch:.72,gap:.03});});
  for(const [t,list]of [[tables[0],[['n',0,'sit-view','office'],['n',1,'sit-talk','banker'],['w',0,'sit-drink','customer'],['s',1,'sit-phone','office']]],[tables[1],[['n',0,'sit-listen','customer'],['e',0,'sit-eat','office'],['s',0,'sit-drink','shopper'],['s',1,'sit-talk','customer']]]])
   for(const [side,i,pose,role]of list)r.sit(t[side][i],pose,role);
  if(tables[0].table)r.stand(tables[0].table,3.4,3.35,60,'stand-tray','waiter',{});void d;
 },
 worship:r=>{
  const {w}=r,main=backdrop(r,{sides:true});r.zone('stage');r.f('stage-floor-wide',w/2,1.07);const altar=r.f('altar-table',w/2+.55,.95),l=r.f('lectern-wood',w/2-1.1,1.35);if(l)r.stand(l,w/2-1.1,.82,0,'stand-mic','lecturer',{uses:main?[main.id]:[]});void altar;
  r.zone('cross');r.pin('wall-cross','left',3.6,1.05);speakers(r,.5);r.zone('piano');r.f('piano-upright',.72,2.1,270,{quiet:true});
  r.zone('pews');const p=r.seats('pew-bench',[1.35,w-1.35],[3.6,4.5,5.4],180,main);
  const seat=(i,dx,pose,role)=>p[i]&&r.sit(p[i],pose,role,{dx,uses:main&&/view|listen/.test(pose)?[main.id]:[]});
  seat(0,-.6,'sit-listen','customer');seat(0,.1,'sit-listen','shopper');seat(1,-.3,'sit-tablet-lap','customer');seat(1,.55,'sit-listen','office');seat(2,.5,'sit-phone-row','student');seat(3,-.55,'sit-view','customer');seat(3,.35,'sit-listen','customer');seat(4,-.2,'sit-listen','customer');seat(5,.3,'sit-phone-row','customer');
 },
 'gym-hall':r=>{
  const {w,d}=r,main=backdrop(r,{y:1.5});speakers(r,.7);r.zone('court');r.f('court-lines',2.55,3.35);const hoop=r.f('basketball-hoop',1.1,3.3,270);
  if(hoop){r.stand(hoop,3.0,3.15,90,'stand-shoot','student');r.stand(hoop,3.8,2.35,60,'stand-watch','student');r.stand(hoop,2.7,4.4,130,'stand-photo','student');r.stand(hoop,4.05,3.6,95,'stand-walk','student');}
  r.zone('coach');const cart=r.f('ball-cart',w-.5,2.0,90);if(cart)r.stand(cart,w-1.25,2.35,70,'stand-tablet','trainer');
  r.zone('bench');const b=r.f('gym-bench',w-.35,3.95,90);r.sit(b,'sit-drink','student',{dx:-.4});r.sit(b,'sit-phone','student',{dx:.35});void main;void d;
 },
 'stadium-stand':r=>{
  // 관중석 — 벽이 없는 스탠드. 앞은 잔디와 전광판
  const {w}=r,ball=/스윗박스|야구/.test(r.room.name||'');r.zone('field');r.f(ball?'field-outfield':'field-turf',w/2,1.05);r.zone('board');const f=r.f('stadium-suites',w/2,.18);if(f&&ball)r.stand(f,3.6,1.3,25,'stand-catch','ballplayer',{zone:'field',device:false});if(f&&!ball)for(const [x,z,rot,pose]of [[2.0,1.15,265,'stand-walk'],[3.6,1.35,130,'stand-cheer'],[5.0,1.1,95,'stand-walk']])r.stand(f,x,z,rot,pose,'athlete',{zone:'field',device:false});const n=r.has('led')?0:r.atLeast('signage',6),main=r.mountOn(f,['signage','led','tv'],{cols:3,rows:2,e:1.15,dz:.13});void n;
  speakers(r,1.2,{x:.45});r.zone('seats');for(const x of [1.05,2.75,4.45,6.0])r.f('queue-rail',x-.25,2.02,0);
 const s=r.seats('stadium-seat',[.55,1.12,1.69,2.26,4.55,5.12,5.69,6.26],[2.75,3.6,4.45,5.3],180,main);
  crowd(r,s,[[0,'sit-cheer','student'],[1,'sit-cheer'],[2,'sit-snack'],[4,'sit-phone-row','student'],[5,'sit-view'],[7,'sit-cheer','student'],[8,'sit-drink','shopper'],[10,'sit-view','student'],[11,'sit-cheer','customer'],[13,'sit-snack','student'],[15,'sit-phone-row','customer'],[17,'sit-cheer'],[18,'sit-view','shopper'],[20,'sit-view','senior'],[22,'sit-cheer','student'],[25,'sit-phone-row','customer'],[27,'sit-cheer','shopper'],[29,'sit-drink','office']],main);
  r.zone('aisle');if(s[3])r.act({t:'at',host:s[3].id,x:3.4,z:3.2,rotation:180,pose:'stand-cheer',role:'student',zone:'seats'});
 },
 cinema:r=>{
  const {w}=r;r.zone('screens');const main=r.has('cinema')?r.wall(['cinema'],'back',w/2,{e:.12}):backdrop(r);
  r.zone('seats');const s=r.seats('cinema-recliner',Array.from({length:6},(_,i)=>.98+i*.968),[2.75,4.12],180,main);
  crowd(r,s,[[0,'sit-view','office'],[2,'sit-snack'],[3,'sit-snack','student'],[5,'sit-drink','shopper'],[7,'sit-view','customer'],[8,'sit-view','student'],[10,'sit-snack','customer'],[11,'sit-phone-row','customer']],main);
  speakers(r,.45,{x:.4});r.zone('notice');if(r.has('led'))r.tile(['led'],'left',4.75,2,2,{y:1.5}); // 안내 화면은 좌석 뒤 출입구 쪽
 },
 'studio-onair':r=>{
  const {w,d}=r,main=backdrop(r,{y:1.5});r.zone('desk');const desk=r.f('news-desk',w/2,2.15),c=[-.65,.65].map(x=>r.face(r.f('office-mesh',w/2+x,1.2,0),desk,'work'));
  const lap=r.on(desk,['laptop','tablet'],-.65,-.2,{rot:180,state:'open',quiet:true});void lap;r.sit(c[0],'sit-mic','presenter',{uses:main?[main.id]:[]});r.sit(c[1],'sit-tablet','presenter');
  // 카메라 두 대는 모두 진행자를 향한다
  for(const [i,x,z,rot]of [[0,1.35,4.0,207],[1,5.45,4.0,153]]){r.zone('camera-'+i);const cam=r.f('camera-tripod',x,z,rot);if(cam)r.stand(cam,x+(i?.42:-.42),z+.72,rot,'stand-touch-mid',i?'designer':'operator');}
  r.zone('director');const t=r.f('table-side',w-.42,2.35);if(t)r.stand(t,w-.6,2.95,70,'stand-tablet','designer');void d;
 },
 'live-studio':r=>{
  const {w}=r,main=backdrop(r);r.zone('stage');r.f('zone-floor',w/2,1.3);const t=r.f('table-training-fold',w/2,1.45); // 나무 책상이 나무 무대에 묻히지 않게 카펫 위에
  r.prop('goods-set',t,.35,.0);
  if(t){r.stand(t,w/2-.45,.85,0,'stand-tablet-show','presenter',{uses:main?[main.id]:[]});r.stand(t,w/2+.5,.85,0,'stand-talk','retailer');}speakers(r,.7);
  r.zone('ring');r.f('live-ring-light',2.95,2.3,170,{quiet:true});r.zone('light');r.f('lecture-softbox',1.3,1.95,300,{quiet:true});r.zone('rail');r.f('rail-clothes-loaded',5.95,2.75,75,{quiet:true}); // 촬영 조명과 이번에 소개할 옷
 r.zone('camera');const cam=r.f('camera-tripod',4.35,3.05,152);if(cam)r.stand(cam,4.72,3.75,152,'stand-touch-mid','operator');
  r.zone('seats');const s=r.seats('folding-event',[.85,1.55,2.25],[3.35,4.35],180,main);crowd(r,s,[[0,'sit-view','customer'],[1,'sit-phone','shopper'],[2,'sit-listen','customer'],[3,'sit-raise','student'],[5,'sit-tablet-lap','customer']],main);
  r.zone('extra');const b=r.f('backdrop-stand',w-1.7,4.9,205,{quiet:true});void b;r.stand(s[2]||t,3.25,3.35,175,'stand-photo','student');
 },
 exhibition:r=>{
  // 전시실 — 한가운데 조명 아래의 큰 달항아리, 곁에 금관. 벽 화면은 작품 한 점
  const {w,d}=r;r.zone('screens');const main=r.has('ledwall')?r.wall(['ledwall'],'back',w-1.9,{y:1.45}):null;const sp=r.p('spatial',1.0,.2,0),joined=r.has('videowall');r.row(['videowall','signage','epaper'],'left',joined?.9:1.2,joined?5.72:4.8,{y:1.5,space:joined?.2:.35,max:3}); // 비디오월은 2 × 2 한 면(2.43 m) — 그때는 벽 끝까지 써서 세 화면을 나란히 건다
  if(sp)r.front(sp,'stand-photo','customer',{dist:1.05});if(main)r.front(main,'stand-look','shopper',{dist:1.45,tx:.7});
  r.zone('case-a');const a=r.f('showcase-moonjar',3.1,2.75);if(a){r.stand(a,3.0,3.95,175,'stand-look','senior');r.stand(a,4.1,3.1,250,'stand-tablet-show','guide');r.stand(a,2.05,3.0,95,'stand-earbuds','customer');}
  r.zone('case-b');const b=r.f('showcase-crown',5.75,3.75);if(b)r.stand(b,5.6,4.7,180,'stand-photo','student');
  if(r.has('xr')){r.zone('xr');const t=r.f('table-bar-high',1.35,4.75);r.on(t,['xr'],.3,0);r.prop('headset-dock',t,-.45,0);r.prop('headset-dock',t,-.05,0);if(t)r.stand(t,1.2,4.05,0,'stand-xr','student');}
  // 해설 스피커는 벽 위
  wallSpeaker(r,2.35);void d;
 },
 atrium:r=>{
  const {w,d}=r,hall=/아트리움|광장/.test(r.room.name||'');const main=backdrop(r,{sides:false});r.wall(['videowall'],'left',2.9,{y:1.5});const sp=(r.zone('spatial'),r.p('spatial',.75,.2,0));if(sp)r.front(sp,'stand-photo','customer',{dist:1.05});
  if(hall)wallSpeaker(r);else speakers(r,.6,{x:.4,both:false});
  if(main&&!hall){r.front(main,'stand-look','shopper',{dist:1.4,tx:.3});r.front(main,'stand-photo','student',{dist:1.55,tx:1.2});}
  if(hall){ // 쇼핑몰 한가운데 — 풍선 아치 아래의 팝업 행사를 돌아 사방으로 걷는다
   r.zone('arch');r.f('balloon-arch',3.7,1.55);r.zone('banner');r.f('roll-banner',1.05,2.35,340,{quiet:true});r.zone('banner-b');r.f('roll-banner-blue',6.2,2.6,-15,{quiet:true});
   r.zone('island');const t=r.f('promo-table',3.7,3.05);if(t){r.stand(t,4.75,3.05,90,'stand-greet','retailer');r.stand(t,3.3,3.8,180,'stand-look','shopper');r.stand(t,4.1,3.85,175,'stand-phone','customer');}
   r.zone('bench');const b=r.f('bench-upholstered',1.35,4.35,180);r.f('flower-planter',1.35,5.1,0,{quiet:true});r.sit(b,'sit-phone','customer',{dx:-.4});r.sit(b,'sit-drink','shopper',{dx:.4});
   r.zone('bench-b');const e=r.f('bench-upholstered',5.75,4.7,180);r.f('flower-planter',5.75,5.4,0,{quiet:true});r.sit(e,'sit-snack','student',{dx:-.35});r.sit(e,'sit-view','senior',{dx:.4,uses:main?[main.id]:[]});
   if(b)for(const [x,z,rot,pose,role]of [[1.15,3.0,95,'stand-walk','office'],[2.2,2.3,265,'stand-walk-phone','shopper']])r.stand(b,x,z,rot,pose,role,{zone:'walk'});if(e)r.stand(e,5.75,2.55,95,'stand-walk-phone','student',{zone:'walk'});void w;void d;return;
  }
  if(r.has('xr')){r.zone('xr');const t=r.f('demo-table',4.9,3.7);r.on(t,['xr'],.3,.1);if(t){r.front(t,'stand-xr','customer',{tx:.4,dist:.42,turn:0});r.stand(t,4.4,2.95,0,'stand-tablet-show','retailer');}}
  else{r.zone('promo');const t=r.f('promo-table',5.0,3.35);if(t){r.stand(t,4.7,4.15,185,'stand-phone','shopper');r.stand(t,5.95,3.5,75,'stand-greet','retailer');}}
  r.zone('bench');const b=r.f('bench-upholstered',1.35,4.4,180);r.sit(b,'sit-phone','customer',{dx:-.4});r.sit(b,'sit-drink','shopper',{dx:.4});r.zone('banner');if(!r.inRoom().some(o=>o.mount==='wall'&&o.rotation===270))r.f('roll-banner-blue',.75,3.05,325,{quiet:true}); // 왼쪽 벽의 화면을 가리지 않게
 void w;void d;
 },
 'immersive-room':r=>{
  const {w,d}=r;r.zone('screens');r.atLeast('led',30);const main=r.tile(['led'],'back',w/2,6,4,{y:1.27}),side=r.has('led')?r.tile(['led'],'left',2.7,4,4,{y:1.27}):null; // 두 벽 모두 네 줄(2.16 m) — 3 × 2 · 2 × 2 를 위아래로 이어 벽 위까지 채운다
  if(main){const at=[['stand-look','customer',2.55,2.35,185],['stand-photo','student',4.55,2.55,175],['stand-xr','shopper',3.55,3.55,190],['stand-phone','customer',5.6,3.45,215]];for(const [pose,role,x,z,rot]of at)r.stand(main,x,z,rot,pose,role,{uses:[main.id]});}if(side)r.stand(side,1.75,3.6,90,'stand-view','customer',{uses:[side.id]});
  r.zone('bench');const b=r.f('bench-upholstered',1.93,d-.6,180);r.sit(b,'sit-view','customer',{dx:-.4,uses:main?[main.id]:[]});for(const [i,at]of [[.37,5.1],[w-.42,.62]].entries()){r.zone('speaker-'+i);r.atLeast('speaker',2-i);const s=r.f('speaker-stand',...at,0,{quiet:true});r.on(s,['speaker'],0,0);}
 },
 'outdoor-stage':r=>{
  // 야외 무대 — 노래하는 출연자와 가까이 선 관객, 벤치
  const {w}=r;r.zone('stage');r.f('stage-floor-wide',w/2,1.35);const s=r.post(['signage','outsign','tv'],w/2,.45,0),mic=r.f('speaker-stand',w/2-2.3,1.2);r.atLeast('speaker',2);r.on(mic,['speaker']);const m2=r.f('speaker-stand',w/2+2.3,1.2);r.on(m2,['speaker']);
  r.zone('stage');const ms=r.f('mic-stand',w/2-.65,1.75,180);r.f('guitar-stand',w/2+1.35,1.25,-20,{quiet:true});if(s){r.stand(ms||s,w/2-.7,1.2,0,'stand-guitar','performer',{uses:[s.id]});r.stand(s,w/2+.6,1.45,345,'stand-cheer','performer');}
  r.zone('crowd');const b=r.seats('park-bench',[1.35,w-1.35],[3.95],180,s);r.sit(b[0],'sit-view','customer',{dx:-.5});r.sit(b[0],'sit-phone','shopper',{dx:.4});r.sit(b[1],'sit-drink','customer',{dx:-.4});r.sit(b[1],'sit-cheer','student',{dx:.45});
  const host=b[0]||s;r.stand(host,3.0,4.1,180,'stand-photo','student');r.stand(b[1]||host,3.85,4.25,180,'stand-cheer','customer');r.stand(host,1.2,5.0,180,'stand-cheer','customer');r.stand(host,2.15,5.15,180,'stand-photo','student');r.stand(b[1]||host,4.9,5.05,180,'stand-photo','shopper');r.stand(b[1]||host,5.85,5.1,180,'stand-phone','customer');
  r.zone('tree');r.f('tree-flush',.85,1.0,0,{quiet:true});void pointAt;
 },
};
