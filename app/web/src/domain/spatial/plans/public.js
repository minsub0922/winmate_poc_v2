// 맞이하고 기다리는 곳 — 프런트 · 접수 · 매표 · 무인 존 · 대기 공간 · 라운지
import {cafeCounter,pick,pointAt,printer,sofaGroup,tvWall,videoWall,wallSpeaker} from './blocks.js';

/** 받침에 올린 키오스크와 그 앞에서 쓰는 사람 */
export function kiosk(r,x,z,rot=0,{pose='stand-touch-high',role='customer',zone='kiosk',user=true}={}){
 if(!r.has('kiosk'))return null;r.zone(zone);
 const stand=r.f('kiosk-stand',x,z,rot),k=r.on(stand,['kiosk'],0,0);if(k&&user)r.front(k,pose,role);return k;
}
/** 데스크 하나 — 뒤의 직원과 앞의 손님 */
function counter(r,name,x,z,{staff='receptionist',pose='stand-greet',sx=-.35,zone='desk',rot=0}={}){
 r.zone(zone);const c=r.f(name,x,z,rot);if(!c)return null;const dep=r.size(name)[2];
 r.on(c,['monitor','allinone'],sx-.45,-.12,{rot:180,quiet:true});r.on(c,['tablet'],.35,.12,{quiet:true});
 r.stand(c,x+sx,z-dep/2-.36,0,pose,staff);return c;
}
/** 출입 게이트 — 방 오른쪽을 통로로 두고, 게이트 옆은 유리 난간으로 막는다(돌아갈 수 없게) */
function gates(r,x,{role='office',pose='stand-phone'}={}){
 r.zone('gate');const g=r.f('turnstile-gate',x,1.35,90);for(const z of [3.15,4.58])r.f('glass-rail',x,z,90,{quiet:true});
 // 통로 한가운데(기둥 사이)에 선다 — 기둥과 한 줄에 서면 위에서 본 그림에서 기둥 위에 올라선 것처럼 보인다
 if(g){r.stand(g,x-1.0,1.83,270,pose,role);r.stand(g,Math.min(r.w-.35,x+.95),1.83,270,'stand-walk',role);}return g;
}
const wait=(r,name,x,z,rot,people,{zone='wait'}={})=>{r.zone(zone);const b=r.f(name,x,z,rot);if(!b)return null;for(const [dx,pose,role='customer',o={}]of people)r.sit(b,pose,role,{dx,...o});return b;};

export const PUBLIC_PLANS={
 // ── 프런트 · 접수 ──
 'hotel-front':r=>{
  const {w,d}=r;r.zone('screens');const big=r.has('led')?r.tile(['led'],'back',4.55,3,2,{y:1.72}):r.wall(['tv','signage'],'back',4.55,{y:1.7});
  const spatial=r.p('spatial',1.0,.2,0);if(spatial)r.front(spatial,'stand-photo','customer',{dist:1.05});wallSpeaker(r,2.35);
  if(r.has('videowall'))r.tile(['videowall'],'left',2.6,2,2,{y:1.5});else r.row(['signage','tv'],'left',1.2,4.6,{y:1.5,max:2});
  const c=counter(r,'reception',4.55,1.75);r.prop('vase-small',c,1.15,.1);if(big)void big;
  r.front(c,'stand-talk','customer',{tx:.1,dist:.6});r.stand(c,5.45,2.75,170,'stand-phone','shopper');r.f('suitcase-pair',5.95,2.75,0,{decor:true,quiet:true});
  r.zone('lounge');const s=r.f('sofa-three',1.35,4.55,180),t=r.f('table-sofa-round',1.35,3.5);r.prop('vase-small',t);r.sit(s,'lounge-phone','customer',{dx:-.55});r.sit(s,'lounge-tablet','customer',{dx:.6});
  r.zone('bell');const cart=r.f('luggage-cart',w-.75,4.1,90);if(cart)r.stand(cart,w-.75,5.05,180,'stand-push','concierge');
  r.zone('plant');r.f('plant-tall',w-.4,.4);r.wall(['signage'],'left',4.75,{y:1.5});
 },
 'hospital-front':r=>{
  const {w}=r,busy=/외래/.test(r.room.name||'');r.zone('screens');if(r.has('led'))r.tile(['led'],'back',4.5,3,2,{y:1.75});r.row(['videowall','signage','tv'],'back',.3,2.7,{y:1.6,space:.25,max:2});
  const c=counter(r,'reception',4.6,1.75,{staff:'clerk',pose:'stand-touch-low'});r.stand(c,5.35,.98,0,'stand-greet','nurse');
  r.front(c,'stand-talk','customer',{tx:-.2,dist:.6});if(busy)r.stand(c,5.55,2.75,185,'stand-pay','customer');
  if(busy)r.atLeast('kiosk',2);kiosk(r,1.0,1.4,0,{role:'patient'});if(busy)kiosk(r,2.15,1.4,0,{role:'customer',pose:'stand-pay'});
  // 상급종합병원의 외래 로비는 대기석이 거의 찬다
  wait(r,'waiting-arm-beam',1.35,3.55,180,busy?[[-.6,'sit-phone'],[0,'sit-view','senior'],[.6,'sit-view']]:[[-.6,'sit-phone'],[.6,'sit-view']]);wait(r,'waiting-arm-beam',1.35,4.85,180,busy?[[-.6,'sit-drink'],[0,'sit-tablet-lap'],[.6,'sit-phone','student']]:[[0,'sit-tablet-lap']]);
  r.zone('wheel');const wc=r.f('wheelchair-manual',5.45,3.95,180);if(wc){r.sit(wc,'sit-listen','patient');r.stand(wc,5.45,4.92,180,'stand-push','caregiver');}
  r.zone('print');printer(r,2.55,.36,0);void w;
 },
 'civil-service':r=>{
  const {w,d}=r;r.zone('flag');r.f('flag-pair',w-.5,.3,0,{quiet:true});r.zone('screens');r.row(['signage','tv'],'back',1.3,w-1.1,{y:1.72,space:.9});r.atLeast('monitor',3);
  r.zone('desk');const sets=[1.3,3.2,5.1].map(x=>{const s=r.desk('desk-office',x,1.85,'office-mesh','front');if(s){s.m=r.screen(s,['monitor','allinone'],.35);s.v=r.face(r.f('public-visitor',x,2.7,180),s.desk,'conversation');r.prop('nameplate',s.desk,-.55,-.28);}return s;}).filter(Boolean);
  sets.forEach((s,i)=>s.chair&&r.sit(s.chair,['sit-type','sit-talk','sit-listen'][i],'clerk',{uses:s.m?[s.m.id]:[]}));r.sit(sets[0]?.v,'sit-listen','customer');r.sit(sets[2]?.v,'sit-phone','customer');
  // 번호표 · 발급 키오스크는 창구에서 떨어진 입구 왼쪽, 그 앞은 신청서를 쓰는 서서 쓰는 책상
  kiosk(r,.42,4.85,270);r.zone('form');const f=r.f('bank-form-desk',.28,3.35,270,{quiet:true});if(f)r.stand(f,1.0,3.35,90,'stand-touch-low','senior');
 wait(r,'waiting-beam',5.25,d-.95,180,[[-.55,'sit-phone'],[.55,'sit-view','senior']]);
 },
 'bank-hall':r=>{
  // 본점 로비 — 왼쪽 벽을 따라 유리 창구 세 칸, 번호표를 뽑은 손님은 소파에서 번호 화면을 본다
  const {w,d}=r;
  if(r.has('led','ledwall')&&!r.has('signage','tv')){ // 본사 사옥의 1층 — 환율 · 시세를 띄운 큰 화면 앞의 안내 데스크, 왼쪽 벽의 자동화기기, 직원이 드나드는 출입 게이트
   r.zone('screens');r.tile(['led','ledwall'],'back',3.55,4,2,{y:1.72});if(r.has('videowall'))r.tile(['videowall'],'left',4.35,2,2,{y:1.6});
   r.zone('atm');for(const z of [.95,1.9])r.f('atm-booth',.47,z,270);
   r.zone('desk');const c=r.f('reception',2.85,1.95);r.prop('nameplate',c,.5,.12);r.stand(c,2.85,1.2,0,'stand-touch-low','receptionist');r.front(c,'stand-talk','customer',{tx:-.35});gates(r,5.45);r.zone('flag');r.f('flag-pair',1.65,.3,0,{quiet:true});r.zone('sofa');const s=r.f('sofa-modular',1.45,4.9,180);r.f('table-sofa-round',1.45,3.78,0,{quiet:true});r.sit(s,'lounge-view','customer',{dx:.4});r.sit(s,'lounge-phone','customer',{dx:-.4});void d;return;
  }
  r.zone('screens');if(r.has('led'))r.tile(['led'],'back',4.95,3,2,{y:1.7});if(r.has('videowall'))r.tile(['videowall'],'back',2.2,2,2,{y:1.7});r.row(['signage','tv'],'back',2.6,4.6,{y:1.65});r.zone('atm');for(const x of [5.25,6.2])r.f('atm-booth',x,.47,0,{quiet:true});
  r.zone('teller');const c=r.f('teller-windows',1.28,2.3,270);r.on(c,['monitor','allinone'],-.95,-.12,{rot:180,quiet:true});r.on(c,['tablet'],.25,-.1,{rot:180,quiet:true});
  if(c){r.stand(c,.55,2.3,270,'stand-touch-low','banker');r.stand(c,2.15,2.3,90,'stand-talk','customer');}
  r.zone('ticket');r.f('ticket-machine',3.15,1.25);
  r.zone('sofa');const s=r.f('sofa-modular',4.75,3.5,180);r.f('table-sofa-round',4.75,2.45,0,{quiet:true});r.sit(s,'lounge-view','customer',{dx:.4});r.sit(s,'lounge-phone','customer',{dx:-.4});
  r.zone('form');r.f('bank-form-desk',.28,4.75,270,{quiet:true});r.zone('plant');r.f('plant-tall',w-.4,5.2,0,{quiet:true});void d;
 },
 'bank-branch':r=>{
  // 영업점 입구 — 자동화 코너, 번호표를 안내하는 직원, 창구와 대기석
  const {w,d}=r;r.zone('atm');const a=r.line('left',.3,['atm-booth',.12,'atm-booth']);if(a.items[1])r.front(a.items[1],'stand-touch-mid','customer',{dist:.45});
  r.zone('screens');r.row(['signage','tv'],'back',1.6,w-.6,{y:1.72});r.zone('desk');
  const sets=(r.has('monitor')&&r.atLeast('monitor',2),[2.7,4.75]).map(x=>{const s=r.desk('desk-office',x,1.75,'bank-teller','front');if(s){s.m=r.screen(s,['monitor','allinone'],.35);s.t=r.on(s.desk,['tablet'],-.3,-.18,{rot:180,quiet:true});s.v=r.face(r.f('bank-consult',x,2.62,180),s.desk,'conversation');}return s;}).filter(Boolean);
  // 핵심 인물로 남는 짝(태블릿을 보여 주는 직원과 듣는 손님)은 한 책상에
  r.sit(sets[0]?.chair,'sit-tablet-show','banker');r.sit(sets[0]?.v,'sit-listen','customer');r.sit(sets[1]?.chair,'sit-type','banker',{uses:sets[1]?.m?[sets[1].m.id]:[]});r.sit(sets[1]?.v,'sit-phone','customer');
  r.zone('form');const f=r.f('bank-form-desk',w-.32,3.6,90);if(f)r.stand(f,w-1.0,3.65,300,'stand-greet','banker');
  wait(r,'waiting-beam',1.5,d-.85,180,[[-.55,'sit-phone'],[.55,'sit-view','senior']]);r.zone('plant');r.f('plant-tall',w-.42,.42,0,{quiet:true});
 },
 'info-desk':r=>{
  const {w,d}=r,museum=r.industry==='TP';r.zone('screens');r.row(['signage','tv'],'back',museum?4.4:1.2,w-(museum?.3:1.2),{y:1.68});
  if(museum){ // 박물관 로비 — 공룡 골격이 맞이하고, 안내 데스크에서 관람을 묻는다
   r.zone('exhibit');const e=r.f('dino-skeleton',2.2,1.35);if(e)r.stand(e,2.0,2.75,175,'stand-photo','student');
   const c=counter(r,'desk-reception-small',5.35,1.95,{staff:'guide',pose:'stand-tablet-show',sx:0});r.prop('catalog-paper',c,.5,.12);r.front(c,'stand-talk','customer',{dist:.6});
   kiosk(r,.42,3.3,270,{role:'shopper'});r.zone('goods');r.f('souvenir-stand',.55,4.85);
   wait(r,'bench-upholstered',w-1.5,d-1.0,180,[[-.4,'sit-phone'],[.42,'sit-drink','senior']],{zone:'bench'});r.zone('plant');r.f('plant-tall',w-.4,.4,0,{quiet:true});return;
  }
  // 백화점 안내 데스크 — 층 안내 화면 아래, 쇼핑백과 유모차를 곁에 둔 손님
  const c=counter(r,'reception',w/2+.6,1.85,{staff:'guide',pose:'stand-tablet-show',sx:.4});r.prop('catalog-paper',c,1.05,.1);r.front(c,'stand-talk','customer',{dist:.62,tx:.1});r.f('shopping-bags',4.95,2.95,12,{quiet:true});
  kiosk(r,1.0,1.9,0,{role:'shopper'});r.zone('stroller');const g=r.f('stroller',.75,4.2,60);if(g)r.stand(g,1.45,4.5,255,'stand-push','shopper');
  wait(r,'bench-upholstered',w-1.4,d-1.05,180,[[-.4,'sit-phone'],[.42,'sit-drink','senior']],{zone:'bench'});r.zone('bags');r.f('shopping-bags',w-2.8,d-1.1,0,{quiet:true});r.zone('plant');r.f('plant-tall',w-.4,.4);
 },
 'flagship-lobby':r=>{
  // 플래그십 정문 로비 — 들어서면 화면 기둥, 안내 데스크, 오가는 손님
  const {w,d}=r;r.zone('column');r.atLeast('signage',3);const col=r.f('media-column',1.95,2.2);const m=r.mountOn(col,['signage'],{cols:1,rows:3,e:.72,dz:.18});if(m){r.stand(col,1.3,3.55,165,'stand-photo','customer',{uses:[m.id]});r.stand(col,2.55,3.6,195,'stand-look','student',{uses:[m.id]});}
  const c=counter(r,'reception',5.0,1.8,{staff:'receptionist',pose:'stand-greet',sx:.35});r.prop('vase-small',c,1.15,.1);r.stand(c,4.35,1.05,0,'stand-touch-low','guide');r.front(c,'stand-talk','shopper',{tx:.2,dist:.62});r.stand(c,5.9,2.85,175,'stand-phone','customer');
  r.zone('walk');const b=r.f('bench-upholstered',5.3,d-.95,180);r.sit(b,'sit-phone','shopper',{dx:-.4});r.sit(b,'sit-drink','customer',{dx:.42});if(b){r.stand(b,3.4,3.75,175,'stand-walk','office');}
  r.f('shopping-bags',6.35,d-1.5,-8,{quiet:true});r.zone('plant2');r.f('plant-tall',w-.4,.4);r.zone('vmd');r.f('mannequin-dressed',.95,4.55,20,{quiet:true});
 },
 'docent-desk':r=>{
  // 도슨트 — 해설사와 유물 앞의 관람객, 옆은 기기 대여대
  const {w,d}=r;r.zone('exhibit');const e=r.f('exhibit-pedestal',4.7,2.1);if(e){r.stand(e,3.85,1.6,60,'stand-tablet-show','guide',{device:'own'});r.stand(e,4.2,3.05,170,'stand-earbuds','customer');r.stand(e,4.95,3.1,185,'stand-look','senior');r.stand(e,5.6,2.75,215,'stand-photo','student');}r.zone('art');r.pin('painting-hill','back',3.0,.72);r.pin('painting-sea','back',5.45,.72);
  r.zone('devices');const t=r.f('demo-table',1.75,1.75);const tab=r.on(t,['tablet'],-.75,.08),b=r.on(t,['earbuds'],-.1,.1),p=r.on(t,['phone'],.5,.1);void tab;void b;void p;if(t){r.stand(t,1.7,1.0,0,'stand-touch-low','receptionist');r.front(t,'stand-phone','shopper',{tx:.45,dist:.46,turn:0});}
  wait(r,'bench-upholstered',1.5,d-1.1,180,[[-.4,'sit-earbuds','student'],[.42,'sit-phone']],{zone:'bench'});r.zone('plant');r.f('plant-tall',.42,.42,0,{quiet:true});void w;
 },
 'office-lobby':r=>{
  const {w,d}=r,small=/리셉션/.test(r.room.name||'')&&!r.has('kiosk','led','videowall');
  if(small){r.zone('emblem');r.pin('lobby-emblem','back',2.75,.95);}r.zone('screens');if(r.has('led'))r.tile(['led'],'back',r.has('spatial')?3.25:2.75,4,3,{y:1.5});else r.row(['tv','signage'],'back',small?4.15:1.1,small?w-.3:4.6,{y:1.68,space:.3,max:2});
  const vw=r.has('videowall')&&r.tile(['videowall'],'left',3.1,2,2,{y:1.5});r.row(['signage','epaper'],'left',vw?4.4:1.4,vw?5.6:4.4,{y:1.5,max:2});
  // 방문객은 게이트에 들기 전에 안내 데스크를 만난다
  const c=counter(r,r.has('monitor')||r.has('led')?'reception':'desk-reception-small',2.75,1.85);if(small)r.prop('nameplate',c,.35,.1);r.front(c,'stand-talk','office',{dist:.62});
  const sp=(r.zone('spatial'),r.p('spatial',.7,.55,0,{alt:[[.62,.2,0]]}));if(sp)r.front(sp,'stand-look','customer',{dist:.95});
  if(!small)gates(r,5.45);
  if(small){r.zone('meet');const t=r.table('table-cafe-round',5.3,3.4,'visitor-cantilever',{e:1,west:1});r.prop('cup-mug',t.table);r.sit(t.w[0],'sit-tablet-lap','office');r.sit(t.e[0],'sit-phone','customer');}
  else kiosk(r,4.45,3.25,0,{role:'office'});
  r.zone('lounge');const s=r.f('sofa',1.3,4.75,180);r.f('coffeetable',1.3,3.75,0,{quiet:true});r.sit(s,'lounge-laptop','office',{dx:-.45});r.sit(s,'lounge-phone','customer',{dx:.5});wallSpeaker(r);r.zone('plant');r.f('plant-tall',small?w-.42:.4,.42,0,{quiet:true});void d;
 },
 'salon-front':r=>{
  // 미용실 리셉션 — 헤어 제품이 줄지어 선 선반, 안쪽으로 거울 앞 시술 의자 한 자리가 보인다
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',3.6,w-.3,{y:1.68,space:.35});const c=counter(r,'desk-reception-small',4.85,1.85,{staff:'retailer',pose:'stand-tablet'});r.front(c,'stand-pay','customer',{tx:.2});
  r.zone('goods');const g0=r.line('back',.95,['salon-shelf',.04,'salon-shelf',...(r.has('water')?[.12,{f:'worktop-60',as:'top'}]:[])]);r.on(g0.names.top,['water'],0,0);
  r.zone('chair');const st=r.f('salon-station',.22,2.55,270);r.face(r.f('salon-chair',1.2,2.55,90),st,'work');r.f('salon-trolley',.95,3.35,0,{quiet:true});
  r.zone('lounge');const s=r.f('sofa',5.3,d-.85,180);r.sit(s,'lounge-phone','customer',{dx:-.45});r.sit(s,'lounge-tablet','customer',{dx:.5});r.zone('plant');r.f('plant',.5,d-.6,0,{quiet:true});void w;
 },
 'golf-front':r=>{
  // 스크린골프 카운터 — 골프채가 꽂힌 진열대와 골프백, 차례를 기다리는 손님
  const {w,d}=r;r.zone('bar');const l=r.line('back',.95,[{p:'fridge'},{f:'worktop-90',as:'top'}]);const wt=r.on(l.names.top,['water'],0,0);if(wt)r.front(wt,'stand-fill','customer');
  r.zone('screens');r.row(['tv','signage'],'back',3.4,w-.3,{y:1.7});const c=counter(r,'counter',4.65,1.75,{staff:'trainer',pose:'stand-touch-low'});r.front(c,'stand-pay','customer',{tx:.3});r.prop('cup-tumbler',c,.95,.1);
  // 키오스크는 계산대에서 2m 떨어진 입구 쪽
  kiosk(r,5.7,3.75,0);r.zone('clubs');const k=r.f('golf-club-wall',.24,2.1,270);r.f('golf-bag',.45,3.35,300,{quiet:true});if(k)r.stand(k,1.1,2.2,90,'stand-look','customer');
  r.zone('lounge');const g=r.f('sofa',1.6,4.85,180);r.sit(g,'lounge-phone','customer',{dx:-.45});r.sit(g,'lounge-talk','shopper',{dx:.5});void d;
 },
 'gym-front':r=>{
  const {w}=r;r.zone('screens');if(r.has('led'))r.tile(['led'],'back',2.75,3,2,{y:1.7});r.row(['tv','signage'],'left',1.4,4.4,{y:1.55,space:.4});
  const c=counter(r,'reception',2.75,1.9,{staff:'trainer',pose:'stand-tablet'});r.front(c,'stand-pay','customer',{tx:.4});
  r.zone('bar');const b=r.f('worktop-90',.55,.36);const wt=r.on(b,['water'],0,0);if(wt)r.front(wt,'stand-fill','customer');gates(r,5.2,{role:'customer'});
  // 게이트 안쪽으로 운동 기구가 보인다
  r.zone('gym');r.f('gym-dumbbell-rack',w-.8,.28,0,{quiet:true});r.f('spin-bike',w-.5,3.75,0,{quiet:true});r.f('gym-ball',w-.45,2.75,0,{quiet:true});
  r.zone('lounge');const s=r.f('sofa-modular',1.3,4.6,180);r.f('gym-bag',2.55,4.55,15,{quiet:true});r.sit(s,'lounge-phone','customer');r.sit(s,'lounge-talk','student',{dx:-.5});
 },
 'academy-front':r=>{
  // 학원 상담실 — 시간표와 공지가 붙은 벽 앞에서 학부모와 아이가 선생님과 상담한다
  const {w,d}=r;r.zone('screens');r.row(['tv','signage'],'back',4.6,w-.3,{y:1.68});
  r.zone('board');r.pin('month-board','left',2.75,.95);r.pin('notice-board','back',3.55,.95);r.zone('books');r.line('back',.15,['bookshelf-filled','bookshelf-filled']);
  r.zone('table');const t=r.table('table-huddle',2.35,3.2,'visitor-cantilever',{n:1,s:2,activity:'collaborate'});r.on(t.table,['tablet'],.15,-.12,{rot:180,quiet:true});r.prop('paper-piles',t.table,-.5,.05);r.prop('catalog-paper',t.table,.5,.12);r.zone('course');r.f('brochure-rack',.25,4.25,270);r.zone('table');r.sit(t.n[0],'sit-tablet-show','teacher');r.sit(t.s[0],'sit-listen','customer');r.sit(t.s[1],'sit-listen','child',{scale:.78});r.f('backpack',3.4,4.05,20,{quiet:true});
  // 다음 상담을 기다리는 자리와 교재 진열
  r.zone('seat');for(const x of [4.75,5.45,6.15])r.f('visitor-cantilever',x,1.25,0,{quiet:true});r.zone('plant');r.f('plant-tall',.45,d-.5,0,{quiet:true});
 },
 'telco-counter':r=>{
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',.6,w-.6,{y:1.72});r.zone('desk');
  const sets=[1.3,3.3].map(x=>{const s=r.desk('desk-office',x,1.85,'office-mesh','front');if(s){s.m=r.screen(s,['monitor'],.35);s.t=r.on(s.desk,['tablet'],-.25,-.15,{rot:180});s.v=r.face(r.f('bank-consult',x,2.72,180),s.desk,'conversation');}return s;}).filter(Boolean);
  r.sit(sets[0]?.chair,'sit-type','retailer',{uses:sets[0]?.m?[sets[0].m.id]:[]});r.sit(sets[0]?.v,'sit-phone','customer');r.sit(sets[1]?.chair,'sit-tablet-show','retailer');r.sit(sets[1]?.v,'sit-listen','customer');
  r.zone('table');const t=r.f('demo-table',5.45,.55,0);if(t){r.stand(t,5.05,1.45,180,'stand-phone','shopper');r.stand(t,5.95,1.5,180,'stand-tablet','student');}r.zone('sign');r.f('civic-phone-board',5.9,3.6,335,{quiet:true}); // 켜진 휴대폰이 보이게 체험 테이블은 뒷벽에, 그 앞쪽에 사람 키만 한 휴대폰
 
  wait(r,'bench-upholstered',1.4,d-.85,180,[[-.4,'sit-phone','senior'],[.42,'sit-earbuds','student']]);
 },
 'store-counter':r=>{
  const {w}=r;r.zone('screens');r.row(['tv','signage'],'back',4.1,w-.2,{y:1.75});r.zone('counter');const c=r.f('counter',4.4,1.95);r.on(c,['tablet'],.75,-.1,{rot:180,quiet:true});r.prop('basket-small',c,-.8,.05);r.prop('cup-paper',c,1.0,.12);r.stand(c,4.1,1.07,0,'stand-touch-low','retailer');r.front(c,'stand-pay','shopper',{tx:.35});r.line('back',2.6,['snack-shelf']);
  // 셀프 결제는 계산대에서 떨어진 출구 쪽
  kiosk(r,2.85,4.3,0,{role:'shopper'});r.zone('cooler');r.line('back',.15,['glass-case-drinks']);r.zone('shelf-a');r.f('gondola-shelf',.95,2.05,270);const s=r.f('gondola-shelf',.95,3.95,270);if(s)r.front(s,'stand-look','shopper',{dist:.6});
 },
 'cafe-counter':r=>{
  // 메뉴판은 카운터 바로 위 — 손님의 눈이 가는 자리
  const {w}=r,till=/주문·계산대/.test(r.room.name||'');r.zone('screens');
  // 비디오월은 한 줄 띠(3 × 1 · 3.64 m)가 메뉴판이다 — 낱장 셋이 걸리던 자리 그대로. 다른 화면은 그 양옆에
  if(r.has('videowall')){r.tile(['videowall'],'back',3.15,3,1,{y:1.86});r.wall(['signage','epaper'],'back',5.92,{y:1.86,quiet:true});r.wall(['tv','epaper','signage'],'back',.68,{y:1.86,quiet:true});}
  else r.row(['signage','videowall','tv','epaper'],'back',1.0,5.3,{y:1.86,space:.12,max:3});
  const {counter:c}=cafeCounter(r,2.45,{cakes:!till,helper:till?'waiter':'barista'});r.front(c,'stand-pay','customer',{tx:-.35});const cake=r.inRoom().find(o=>o.assetId==='furniture:cake-case');if(cake)r.front(cake,'stand-look','shopper',{dist:.75,tx:.15});
  if(till){r.zone('drinks');r.line('back',5.25,['glass-case-drinks']);}
  kiosk(r,6.0,3.1,0);r.zone('bar');const t=r.table('table-bar-high',1.35,5.3,'bar-pedestal',{n:2,pitch:.75,gap:.1});r.prop('cup-paper',t.table,.3,0);r.sit(t.n[0],'sit-phone','customer');r.sit(t.n[1],'sit-drink','customer');
 },
 'ticket-lobby':r=>{
  const {w,d}=r;r.zone('screens');if(r.has('led'))r.tile(['led'],'back',2.3,4,2,{y:1.8});r.row(['signage','videowall','tv'],'back',4.45,w-.1,{y:1.75,space:.12,max:2});
  r.zone('counter');const c=r.f('counter',2.3,1.95);r.on(c,['monitor','tablet'],.5,-.05,{rot:180});r.stand(c,1.9,1.2,0,'stand-touch-low','guide');r.front(c,'stand-pay','customer',{tx:-.2});r.prop('popcorn-case',c,-.8,0);
  // 줄은 난간 두 줄 사이로
  for(const x of [1.65,2.85])r.f('queue-rail',x,3.75,90,{quiet:true});if(c)r.stand(c,2.25,3.35,180,'stand-phone','customer');if(c)r.stand(c,2.25,4.15,180,'stand-talk','shopper');
  r.atLeast('kiosk',2);kiosk(r,4.75,1.25,0);kiosk(r,5.95,1.25,0,{role:'shopper',pose:'stand-pay'});
  wait(r,'bench-upholstered',5.5,4.6,180,[[-.4,'sit-phone'],[.4,'sit-snack']]);r.zone('plant');r.f('plant-tall',.42,4.9,0,{quiet:true});void w;void d;
 },
 concession:r=>{
  // 매점 — 팝콘 진열대와 음료, 메뉴 화면은 카운터 바로 위
  const {w,d}=r;r.zone('screens');if(r.has('videowall')){r.tile(['videowall'],'back',2.4,3,1,{y:1.92});r.wall(['signage','tv'],'back',5.9,{y:1.92,quiet:true});} // 비디오월은 한 줄 띠(3 × 1)가 카운터 위 메뉴판이다 — 냉장고 왼쪽까지. 다른 화면은 냉장고 오른쪽에
  else r.row(['signage','videowall','tv'],'back',.7,4.6,{y:1.92,space:.12,max:3});
  r.zone('counter');const l=r.line('back',.5,[{f:'worktop-120',as:'pop'},{f:'worktop-120',as:'cups'},1.5,r.has('fridge')?{p:'fridge'}:'glass-case-drinks']);r.prop('soda-fountain',l.names.cups,0,0);r.prop('cup-paper',l.names.cups,-.45,.05);r.prop('cup-paper',l.names.cups,.45,.05);r.prop('popcorn-case',l.names.pop,.2,0);
  const c=r.f('counter',2.4,2.1);r.on(c,['monitor','tablet'],-.3,-.05,{rot:180});r.prop('popcorn-case',c,-.85,0);r.prop('popcorn-case',c,.85,0);r.prop('tray-rect',c,.25,.1);
  r.stand(c,1.95,1.35,0,'stand-touch-low','retailer');r.stand(c,3.05,1.35,0,'stand-tray','waiter');r.front(c,'stand-pay','customer',{tx:-.1});r.stand(c,3.2,3.3,185,'stand-phone','customer');
  kiosk(r,5.75,2.75,0);wait(r,'bench-upholstered',1.1,5.25,180,[[-.4,'sit-snack'],[.4,'sit-phone']]);
  // 차례를 기다리는 줄과 지나가는 관중
  if(c){r.stand(c,2.15,3.95,180,'stand-look','shopper',{zone:'counter'});r.stand(c,4.6,3.75,95,'stand-walk','student',{zone:'pass'});}
  r.zone('waste');r.f('sorting-bins',5.5,5.5,180,{quiet:true});void d;
 },
 // ── 무인 ──
 'self-checkout':r=>{
  const {w}=r;r.atLeast('kiosk',3);r.zone('screens');r.row(['signage','tv'],'back',1,w-1,{y:1.8});
  [.85,2.1,3.35].forEach((x,i)=>kiosk(r,x,.55,0,{role:'shopper',pose:i===1?'stand-pay':'stand-touch-high',user:i<2}));
  r.zone('counter');const c=r.f('checkout-counter',w-1.45,3.35);r.on(c,['monitor'],.75,-.15,{rot:180,quiet:true});r.on(c,['tablet'],.2,-.2,{rot:180,quiet:true});r.stand(c,w-1.7,2.47,0,'stand-touch-low','retailer');r.front(c,'stand-phone','shopper',{dist:.55,tx:.3});
  // 카트는 셀프 결제하는 손님 곁에 — 매장 한가운데 혼자 서 있지 않게
  const k=r.zone('kiosk').f('shopping-cart',2.78,1.75,180);if(k)r.stand(k,2.78,2.6,180,'stand-push','shopper');r.zone('waste');r.f('sorting-bins',.24,4.8,270,{quiet:true});
 },
 'atm-zone':r=>{
  const {w,d}=r;r.zone('atm');const l=r.line('back',.28,['atm-booth',.36,'atm-booth',.36,'atm-booth']);if(l.items[0])r.front(l.items[0],'stand-touch-mid','customer',{dist:.45});if(l.items[2])r.front(l.items[2],'stand-pay','shopper',{dist:.45});for(const x of [1.37,2.65])r.f('panel-fabric',x,.86,90);
  kiosk(r,4.75,.5,0,{zone:'digital',pose:'stand-touch-high',role:'student'});r.zone('screens');r.row(['signage','tv'],'back',5.2,w-.1,{y:1.55});
  r.zone('form');const f=r.f('bank-form-desk',w-.32,3.2,90);if(f)r.front(f,'stand-phone','customer',{dist:.35,turn:0});
  wait(r,'bench-upholstered',1.5,4.2,180,[[-.4,'sit-phone'],[.42,'sit-view','senior']]);void d;
 },
 'kiosk-zone':r=>{
  const {w,d}=r,n=pick(r,[2,3]);r.atLeast('kiosk',n);r.zone('screens');r.row(['signage','tv'],'back',n*1.35+1.1,w-.2,{y:1.55,space:.25});
  Array.from({length:n},(_,i)=>kiosk(r,1.3+i*1.35,.5,0,{pose:i%2?'stand-pay':'stand-touch-high',role:i%2?'student':'customer',user:i<2}));
  r.zone('devices');if(r.has('tablet','phone')){const t=r.f('table-bar-high',w-1.1,2.75);const tab=r.on(t,['tablet'],-.3,0),ph=r.on(t,['phone'],.35,0);void ph;if(tab)r.front(tab,'stand-touch-low','customer');else if(t)r.front(t,'stand-phone','customer',{dist:.4,turn:0});}
  wait(r,'bench-upholstered',1.7,3.75,180,[[-.4,'sit-phone','student'],[.4,'sit-drink','customer']]);
  if(/체크인|발권|매표/.test(r.room.name))r.zone('wait').f('suitcase-pair',3.1,3.7,0,{decor:true,quiet:true});
  if(r.industry==='HT'){ // 무인 숙소 — 직원이 없다. 왼쪽 벽의 짐 보관함과 카드키 함, 가방을 끌고 들어서며 휴대폰으로 예약을 여는 손님
   r.zone('lockers');r.f('locker-office',.24,2.05,270,{quiet:true});r.zone('key');r.pin('key-cabinet','back',.5,1.15,{quiet:true});
   r.zone('arrive');const bag=r.f('suitcase-navy',w-1.0,4.35,300);if(bag)r.stand(bag,w-1.5,4.5,300,'stand-walk-phone','customer');}
  else{if(r.industry==='PB'){r.zone('flag');r.f('flag-pair',.55,5.1,0,{quiet:true});r.zone('board');r.pin('notice-board','left',2.2,.95,{quiet:true});}if(r.industry==='PB'){r.zone('form');const f=r.f('bank-form-desk',4.9,3.6,0);if(f)r.stand(f,4.85,4.25,180,'stand-touch-low','senior');}else{r.zone('lounge');const s=r.f('sofa-single',5.1,4.75,180);r.f('table-side',5.85,4.75,0,{quiet:true});r.sit(s,'lounge-phone','customer');}}void d; // 관공서의 발급 코너에는 소파가 아니라 신청서를 쓰는 책상
 },
 'unmanned-entry':r=>{
  // 무인 매장 입구 — 결제한 사람만 게이트를 지난다
  const {w}=r;r.atLeast('kiosk',2);r.zone('screens');r.row(['signage','tv'],'back',1.0,4.4,{y:1.6,space:.3,max:2});kiosk(r,.95,1.75,0,{role:'student'});kiosk(r,2.55,1.75,0,{role:'student',pose:'stand-pay'});
  gates(r,4.45,{role:'student'});r.zone('seats');r.pin('seat-map-board','left',2.2,.95);r.zone('shoes');r.line('left',3.35,['cabinet-shoes']);r.zone('locker');r.f('locker-office',w-.62,.25,0,{quiet:true});
  r.zone('inside');for(const z of [1.8,4.0]){const s=r.desk('desk-reading',6.08,z,'library-chair','back');if(s?.chair&&z>3)r.sit(s.chair,'sit-tablet','student');}wait(r,'bench-upholstered',1.85,4.85,180,[[-.4,'sit-phone','student'],[.42,'sit-watch','student']]); // 문 안쪽의 열람석
 },
 'unmanned-cafe':r=>{
  // 무인 카페 — 주문 키오스크, 음료 작업대, 픽업 선반
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',2.9,4.6,{y:1.95,max:1});r.zone('bar');const l=r.line('back',.2,['glass-case-drinks',{f:'worktop-120',as:'a'},{f:'worktop-60',as:'b'}]);r.prop('coffee-auto',l.names.a,-.32,-.02);r.prop('coffee-auto',l.names.a,.2,-.02);r.prop('cup-paper',l.names.a,.5,.08);r.prop('cup-paper',l.names.a,.5,-.1);r.prop('tray-rect',l.names.b,0,.05);if(l.names.a)r.front(l.names.a,'stand-fill','customer',{tx:-.32,dist:.36,turn:0});if(l.items[0])r.front(l.items[0],'stand-door','student');
  r.zone('pickup');const p=r.f('pickup-cubby',5.35,.2);if(p)r.front(p,'stand-both-mid','shopper',{dist:.5,tx:-.2,turn:0});r.atLeast('kiosk',2);kiosk(r,4.2,3.0,0,{role:'customer'});kiosk(r,5.6,3.0,0,{role:'student',pose:'stand-pay'});
  r.zone('table-a');const a=r.table('table-cafe-two',1.55,3.7,'cafe-metal',{e:1,west:1});r.prop('cup-paper',a.table);r.on(a.table,['phone'],.12,.2,{quiet:true});r.sit(a.w[0],'sit-laptop','student');r.sit(a.e[0],'sit-drink','customer');r.zone('air');r.p('purifier',.3,5.2,270);r.zone('waste');r.f('sorting-bins',1.0,d-.24,180,{quiet:true});
 },
 'laundry-pay':r=>{
  // 무인 세탁소의 결제 · 관리 — 세제 선반과 빨래를 든 손님
  const {w,d}=r;r.atLeast('kiosk',2);r.zone('screens');r.row(['signage','tv'],'back',4.6,w-.2,{y:1.6,max:1});kiosk(r,2.35,.5,0,{role:'student',pose:'stand-pay'});kiosk(r,3.7,.5,0,{role:'customer'});r.zone('goods');r.f('detergent-vendor',w-.55,.28);r.zone('window');r.pin('laundry-window','left',2.6,.06);
  r.zone('fold');const t=r.f('laundry-worktop',1.75,3.05);r.on(t,['tablet'],.5,.1,{quiet:true});r.prop('towels-folded',t,-.3,0);if(t){r.stand(t,1.5,3.7,180,'stand-fold','customer');}r.f('laundry-basket-filled',2.85,3.1,0,{decor:true});
  r.zone('walk');const b=r.f('bench-upholstered',5.2,4.0,180);r.sit(b,'sit-phone','shopper',{dx:-.4});if(b)r.stand(b,4.0,2.6,250,'stand-basket','student',{zone:'pass'});r.f('laundry-basket-filled',6.25,4.0,0,{decor:true,quiet:true});void d;
 },
 'ticket-hall':r=>{
  // 역 매표 — 직원 창구와 발매기, 여행객
  const {w,d}=r;r.zone('screens');r.atLeast('signage',2);r.row(['signage','tv'],'back',.6,3.8,{y:1.78,space:.2,max:2});r.zone('counter');const c=r.f('reception',2.15,1.8);r.on(c,['monitor','tablet'],-.7,-.1,{rot:180,quiet:true});if(c){r.stand(c,1.6,1.03,0,'stand-touch-low','guide');r.stand(c,2.7,1.03,0,'stand-greet','guide');r.front(c,'stand-pay','customer',{tx:-.4});r.front(c,'stand-talk','senior',{tx:.6,dist:.6});}
  for(const x of [1.45,2.85])r.f('queue-rail',x,3.85,90,{quiet:true});if(c){r.stand(c,2.15,3.45,180,'stand-phone','shopper');r.stand(c,2.15,4.2,180,'stand-view','student');}
  r.atLeast('kiosk',2);kiosk(r,4.75,.5,0,{role:'student'});kiosk(r,5.95,.5,0,{role:'customer',pose:'stand-pay'});
  wait(r,'waiting-beam',5.35,3.9,180,[[-.55,'sit-phone'],[.55,'sit-view','senior']]);r.zone('wait');r.f('suitcase-pair',3.95,3.95,90,{decor:true,quiet:true});void w;void d;
 },
 'home-entry':r=>{
  // 현관 — 도어락이 달린 현관문과 신발장, 막 들어온 가족
  const {w,d}=r;r.zone('door');const door=r.f('front-door',.12,1.55,270);r.f('mat-entry',.75,1.55,90,{quiet:true});r.zone('shoes');const l=r.line('back',.45,['shoe-cabinet','shoe-cabinet']);void l;r.f('umbrella-basket',.32,.32,0,{decor:true,quiet:true});
  r.zone('seat');const b=r.f('bench-upholstered',2.15,3.35,180);r.sit(b,'sit-phone','customer',{dx:.35});if(door)r.stand(door,1.35,1.75,250,'stand-touch-high','customer');
  r.zone('console');const c=r.f('cabinet-hotel',4.55,.25);r.prop('photo-frame',c,-.45,0);r.prop('vase-small',c,.45,0);if(c)r.front(c,'stand-call','customer',{dist:.85,tx:.1});
  // 안쪽 거실이 이어 보인다
  r.zone('living');const s=r.f('sofa',5.1,4.15,180);r.f('coffeetable',5.1,3.1);r.sit(s,'lounge-phone','customer',{dx:.45});r.f('rug-wool',5.1,3.35,0,{quiet:true});r.zone('plant');r.f('plant',w-.45,1.4,0,{quiet:true});void d; // 이 방에는 TV 가 없다 — 리모컨이 아니라 휴대전화로 집 안을 다룬다
 },
 // ── 대기 ──
 'transit-hall':r=>{
  const {w,d}=r;r.zone('screens');const led=r.has('led')&&r.tile(['led'],'back',2.05,4,2,{y:1.7});if(r.has('videowall'))r.tile(['videowall'],'back',led||r.count('signage')?5.5:3.4,2,2,{y:1.65});r.row(['signage','outsign','tv'],r.inRoom().some(o=>o.mount==='wall')?'left':'back',.8,r.inRoom().some(o=>o.mount==='wall')?4.3:w-.8,{y:1.6,max:2});
  wait(r,'waiting-beam',1.55,2.85,180,[[-.55,'sit-view'],[.55,'sit-phone']]);wait(r,'waiting-beam',1.55,4.35,180,[[-.55,'sit-drink'],[.55,'sit-tablet-lap']]);
  // 오가는 사람 — 앉은 사람보다 걷는 사람이 많다
  r.zone('gate');r.f('turnstile-gate',5.75,1.35,0,{quiet:true});r.zone('map');r.pin('line-map','left',4.55,.9,{quiet:true});if(!r.has('led','videowall')){r.zone('platform');r.pin('platform-window','back',4.9,.75,{quiet:true});}
  r.zone('walk');const c=r.f('suitcase-pair',5.6,3.6,0,{decor:true,quiet:true}),by=c||r.inRoom().find(o=>o.zone==='wait');r.stand(by,5.05,3.2,185,'stand-look','customer');r.stand(by,3.6,3.3,95,'stand-walk','office');r.stand(by,4.35,4.35,265,'stand-walk-phone','customer');r.stand(by,3.55,2.35,275,'stand-walk','student');r.zone('waste');r.f('sorting-bins',w-.24,4.75,90,{quiet:true});void d;
 },
 platform:r=>{
  // 승강장 — 스크린도어 너머에 멈춘 전동차, 안전선 뒤에서 기다리는 사람들
  const {w,d}=r;r.zone('train');const tr=r.f('platform-train',.27,d/2,270);r.f('safety-line-side',.95,d/2,90,{quiet:true});
  r.zone('screens');r.atLeast('signage',2);const led=r.has('led')&&r.tile(['led'],'back',2.35,3,2,{y:1.75});if(r.has('videowall'))r.tile(['videowall'],'back',5.35,2,2,{y:1.7});
  if(led){r.zone('column');const c=r.f('media-column',5.75,3.0);r.mountOn(c,['signage'],{cols:1,rows:2,e:.55,dz:.18});r.mountOn(c,['outsign','signage'],{cols:1,rows:1,e:2.08,dz:.2});}
  else{r.row(['signage','outsign','tv'],'back',1.2,4.6,{y:1.85,max:2,space:.35});r.zone('map');r.pin('line-map','back',5.5,1.05,{quiet:true});}
  wait(r,'waiting-beam',2.6,.75,0,[[-.55,'sit-phone'],[.55,'sit-view','senior']],{zone:'wait-a'});if(!led)wait(r,'waiting-beam',4.85,.75,0,[[-.55,'sit-tablet-lap'],[.55,'sit-drink','student']],{zone:'wait-b'});
  r.zone('queue');const c=r.f('suitcase-pair',2.35,4.15,90,{decor:true,quiet:true})||tr;
  [[2.25,3.35,90,'stand-call','office'],[2.05,2.2,90,'stand-phone','student'],[4.35,3.9,80,'stand-walk-phone','customer'],[3.35,2.6,95,'stand-earbuds','student']].forEach(([x,z,rot,q,role])=>r.stand(c,x,z,rot,q,role,{zone:'queue'}));r.zone('waste');r.f('sorting-bins',4.6,led?.3:4.9,led?0:180,{quiet:true});
 },
 'clinic-wait':r=>{
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',1.2,w-1.4,{y:1.6,space:.6});
  wait(r,'waiting-arm-beam',1.95,2.75,180,[[-.6,'sit-view','senior'],[.6,'sit-phone']]);wait(r,'waiting-arm-beam',4.05,2.75,180,[[0,'sit-tablet-lap']]);wait(r,'waiting-arm-beam',1.95,4.1,180,[[-.6,'sit-phone'],[.6,'sit-listen','patient']]);
  r.zone('desk');r.pin('reception-window','left',1.75,.55);r.zone('nurse');const c=r.f('cart-medical',w-.35,1.5,90);if(c)r.stand(c,w-1.05,1.75,250,'stand-tablet','nurse');
  // 아이 자리 — 낮은 탁자와 의자, 노는 아이와 곁의 보호자
  r.zone('kids');const t=r.table('table-kids-round',w-1.25,4.2,'kids-chair',{n:1,west:1});r.sit(t.n[0],'sit-draw','child',{scale:.68});r.sit(t.w[0],'sit-tablet','child',{scale:.72});if(t.table)r.stand(t.table,w-2.35,4.95,60,'stand-phone','mother');r.f('shelf-kids',w-.55,3.05,0,{quiet:true});void d;
 },
 'bank-wait':r=>{
  // 객장 — 뒷벽을 따라 유리 창구, 그 앞에 줄지은 대기석. 번호표를 뽑고 번호 화면을 본다
  const {w,d}=r;r.zone('screens');const vw=r.has('videowall')&&r.tile(['videowall'],'back',1.3,2,2,{y:1.7});r.row(['signage','tv','winsign'],'back',vw?2.6:.3,vw?w-.2:2.4,{y:vw?2.05:1.7,space:.25,max:3});
  r.zone('emblem');r.pin('bank-emblem','left',1.15,1.05,{quiet:true});r.zone('teller');const c=r.f('teller-windows',4.6,1.35);if(c){r.stand(c,4.6,.6,0,'stand-touch-low','banker');r.stand(c,4.6,2.25,180,'stand-talk','customer');}
  if(r.has('kiosk'))kiosk(r,.42,2.05,270);else{r.zone('ticket');r.f('ticket-machine',1.5,1.35);}
  r.zone('atm');r.f('atm-booth',.47,3.25,270,{quiet:true});wait(r,'waiting-beam',2.35,3.45,180,[[-.55,'sit-view'],[.55,'sit-phone','senior']]);wait(r,'waiting-beam',4.4,3.45,180,[[0,'sit-phone']]);wait(r,'waiting-beam',1.6,4.75,180,[[.3,'sit-tablet-lap']]);
  r.zone('form');r.f('bank-form-desk',5.6,4.9,0,{quiet:true});r.zone('plant');r.f('plant-tall',.4,d-.45,0,{quiet:true});
 },
 'laundromat-wait':r=>{
  // 빨래방 대기 — 유리 너머로 줄지어 도는 세탁기가 보이고, 소파에서 빨래가 끝나기를 기다린다
  const {w,d}=r;r.zone('window');const g=r.pin('laundry-window','back',2.05,.06);r.zone('screens');const s=r.row(['tv','signage'],'back',3.9,5.4,{y:1.6,max:1})[0];r.zone('goods');r.f('detergent-vendor',w-.5,.28);kiosk(r,.42,2.35,270);
  r.zone('sofa');const b=r.watch(r.f('sofa-modular',3.0,3.1,180),s||g);r.sit(b,'lounge-view','customer',{dx:.4,uses:s?[s.id]:[]});r.sit(b,'lounge-phone','customer',{dx:-.4});r.f('laundry-basket-filled',4.15,3.1,0,{decor:true});
  r.zone('table');const t=r.table('table-cafe-two',w-1.35,4.2,'cafe-metal',{e:1,west:1});r.prop('cup-paper',t.table);r.sit(t.w[0],'sit-laptop','student');r.zone('plant');r.f('plant',.45,d-.5,0,{quiet:true});
 },
 'airport-arrival':r=>{
  // 입국장 — 도착 문으로 나오는 여행객과 난간 앞에서 기다리는 사람들
  const {w,d}=r;r.zone('gate');const g=r.f('arrival-door',1.95,.16);
  if(g){r.zone('out');const t=r.f('baggage-trolley',1.35,2.05,0);if(t)r.stand(t,1.35,1.15,0,'stand-push','customer');r.zone('out-b');r.stand(g,2.5,1.45,5,'stand-walk-phone','office');}
  r.zone('screens');r.atLeast('signage',2);const s=r.row(['signage'],'back',3.8,w-.1,{y:1.65,space:.12,max:2})[0];if(s)r.front(s,'stand-look','shopper',{dist:1.35,tx:.4});
  // 마중 — 이름을 띄운 태블릿을 든 안내원과 손을 흔드는 가족
  r.zone('rail');const q=[1.05,2.6].map(x=>r.f('queue-rail',x,3.35,0)).filter(Boolean);
  if(q[0]){r.stand(q[0],.95,3.95,180,'stand-tablet-show','guide',{device:'own'});r.stand(q[0],1.75,4.0,185,'stand-cheer','student');r.stand(q[0],2.45,3.95,175,'stand-phone','shopper');}
  r.zone('trolley2');const t2=r.f('baggage-trolley',5.25,2.75,270);if(t2)r.stand(t2,4.4,2.75,270,'stand-push','customer');
  wait(r,'waiting-beam',5.2,d-.8,180,[[-.55,'sit-phone'],[.55,'sit-view','senior']]);void d;
 },
 'subway-passage':r=>{
  // 환승 통로 — 양쪽으로 걷는 사람들. 난간은 벽 쪽에 붙인다
  const {w,d}=r;r.zone('screens');r.atLeast('signage',4);r.row(['signage'],'back',.6,w-.6,{y:1.5,space:.35,max:4});r.zone('map');r.pin('line-map','left',2.6,.85);const s=r.inRoom().find(o=>o.mount==='wall');if(s)r.front(s,'stand-look','customer',{dist:1.15});
  wait(r,'bench-upholstered',.38,4.75,270,[[-.4,'sit-phone'],[.4,'sit-earbuds','student']]);
  // 통로 끝의 개찰구 — 어디로 이어지는 길인지 보여 준다
  r.zone('gate');r.f('turnstile-gate',5.35,3.35,90);r.zone('walk');const g=r.f('sorting-bins',w-.7,.24,0,{quiet:true})||s,seat=r.inRoom().find(o=>o.zone==='wait')||g;
  [[2.3,2.55,270,'stand-walk','office'],[3.6,3.05,270,'stand-walk-phone','student'],[1.9,4.05,90,'stand-walk','customer'],[3.7,4.2,90,'stand-call','office']].forEach(([x,z,rot,p,role])=>r.stand(x<3.6?seat:g,x,z,rot,p,role,{zone:'walk'}));void d;
 },
 'elevator-hall':r=>{
  const {w,d}=r;r.zone('elevator');const e=r.f('elevator-doors',2.2,.1);r.zone('screens');r.row(['signage','epaper'],'back',4.2,w-.2,{y:1.5,space:.2,max:2});if(r.has('videowall'))r.tile(['videowall'],'left',2.4,2,2,{y:1.5});
  if(e){r.front(e,'stand-phone','customer',{dist:1.1,tx:.5});r.front(e,'stand-view','shopper',{dist:1.25,tx:-.75});}
  r.zone('mail');const m=r.f('mailbox-wall',.18,4.55,270);if(m)r.stand(m,1.05,4.6,95,'stand-carry','courier');wait(r,'bench-upholstered',w-1.4,3.9,180,[[.2,'sit-phone'],[-.5,'sit-drink','shopper']]);
 },
 'ride-queue':r=>{
  // 놀이기구 대기열 — 왼쪽 승강장에 들어온 롤러코스터 열차, 난간 사이로 줄 선 사람들과 탑승을 안내하는 직원
  const {w,d}=r;r.zone('screens');const led=r.has('led')&&r.tile(['led'],'back',2.4,4,2,{y:1.7});const main=led||videoWall(r,2.6,{cols:2,rows:2,y:1.7});r.row(['signage','outsign'],'back',4.7,w-.2,{y:1.65,max:1,space:.1});
  // 비디오월은 2 × 2 한 면(2.43 m) — 열차 앞쪽의 왼쪽 벽에 건다
  if(!r.wall(['videowall'],'left',4.45,{y:1.6,quiet:true}))r.row(['signage','outsign'],'left',3.6,5.6,{y:1.6,max:2,space:.2});
  r.zone('sound');r.wall(['speaker'],'left',2.6,{y:2.05,gap:.04,quiet:true});r.zone('ride');const car=r.f('coaster-car',1.15,1.75);if(car)r.stand(car,1.3,3.6,170,'stand-tablet','parkcrew');
  r.zone('queue');const rails=[2.05,3.1,4.15].flatMap((z,i)=>[3.1,4.65].map(x=>r.f('queue-rail',x+(i%2?.55:0),z,0,{quiet:true}))).filter(Boolean);
  [[2.75,2.58,90,'stand-view','shopper'],[3.75,2.58,90,'stand-phone','student'],[4.75,2.58,90,'stand-talk','customer'],[5.7,3.63,270,'stand-phone','customer'],[4.4,3.63,270,'stand-drink','student'],[3.3,3.63,270,'stand-view','student']].forEach(([x,z,rot,q,role])=>r.stand(rails.reduce((a,b)=>Math.hypot(r.local(a).x-x,r.local(a).z-z)<=Math.hypot(r.local(b).x-x,r.local(b).z-z)?a:b,rails[0]),x,z,rot,q,role));
  if(r.has('xr')){r.zone('xr');const t=r.f('table-bar-high',w-.75,.75);r.on(t,['xr'],-.3,0);r.prop('headset-dock',t,.15,0);r.stand(t,w-.7,1.5,180,'stand-xr','customer');}void main;void d;
 },
 // ── 라운지 ──
 'office-lounge':r=>{
  const {w,d}=r;r.zone('screens');const many=r.count('tv')+r.count('signage')>2,s=r.row(['tv','signage'],'back',1.2,many?6.6:4.6,{y:many?1.83:1.55,space:.3,max:3})[0];wallSpeaker(r,.7); // 셋이면 커피 바 위까지 이어지므로 높이 건다
 
  if(s){r.zone('sofa');const {sofa,table:t}=sofaGroup(r,1.95,3.05,{sofa:'sofa-modular'});r.watch(sofa,s);r.prop('cup-mug',t,.2,0);r.sit(sofa,'lounge-laptop','office',{dx:-.4});r.sit(sofa,'lounge-view','office',{dx:.4,uses:[s.id]});}
  else{ // 화면이 없으면 소파 둘을 마주 놓는다
   r.zone('sofa');const t=r.f('coffeetable',1.95,2.75);r.f('rug-wool',1.95,2.75,0,{quiet:true});r.prop('cup-mug',t,.2,0);const a=r.f('sofa-modular',1.95,3.95,180),b=r.f('sofa-modular',1.95,1.55,0);r.sit(a,'lounge-laptop','office',{dx:-.4});r.sit(b,'lounge-talk','office',{dx:.4});r.sit(b,'lounge-phone','office',{dx:-.42});
  }
  const shared=r.room.id==='of_cw_s1';if(shared){r.zone('mail');r.f('mailbox-wall',.18,4.45,270);}else if(!s){r.zone('emblem');r.pin('lobby-emblem','back',3.3,.85,{quiet:true});} // 공유오피스는 입주사 우편함, 사내 라운지는 회사 마크가 누구의 라운지인지 알린다
  r.zone('table');const a=r.table('table-cafe-round',5.0,3.35,'cafe-bentwood',{e:1,west:1});r.prop('cup-mug',a.table);r.sit(a.w[0],'sit-talk','office');r.sit(a.e[0],'sit-tablet-lap','office');
  // 원두 머신과 컵이 놓인 커피 바 — 사내 라운지임을 알려 주는 자리
  r.zone('bar');const l=r.line('back',4.75,[{p:'minifridge'},{f:'worktop-120',as:'top'}]),wt=r.on(l.names.top,['water'],.38,0),cf=r.prop('coffee-auto',l.names.top,-.28,-.02);r.prop('cup-paper',l.names.top,.08,.12);r.prop('cup-paper',l.names.top,.08,-.06);if(l.names.top)r.front(l.names.top,'stand-fill','office',{tx:wt?.38:-.28,dist:.36,turn:0});void cf;
  r.zone('board');r.pin('notice-board','left',shared?2.55:s?3.7:2.7,.95,{quiet:true});r.zone('books');r.f('bookshelf-filled',s?.21:4.0,s?1.0:.21,s?270:0,{quiet:true});void w;void d;
 },
 'office-cafe':r=>{
  // 사내 카페 — 바리스타가 있는 작은 카운터와 섞어 앉는 자리
  const {w,d}=r;const {counter:c}=cafeCounter(r,4.7,{width:'desk-reception-small',helper:null,cakes:false,back:['worktop-sink','worktop-90']});if(c){r.front(c,'stand-pay','office',{tx:.1});r.stand(c,5.9,2.9,185,'stand-phone','office');}
  r.zone('screens');r.row(['tv','signage'],'back',.6,3.0,{y:1.6,max:1});
  r.zone('sofa');const t=r.f('table-sofa-round',1.55,2.4);r.prop('cup-mug',t,.12,.08);const s=r.f('sofa-modular',1.55,3.45,180),b=r.f('sofa-single',1.55,1.35,0);r.sit(s,'lounge-laptop','office',{dx:-.4});r.sit(s,'lounge-phone','office',{dx:.42});r.sit(b,'lounge-talk','office');
  r.zone('table');const a=r.table('table-cafe-two',5.25,4.6,'cafe-bentwood',{e:1,west:1});r.prop('cup-mug',a.table,.1,.1);r.sit(a.w[0],'sit-talk','office');r.sit(a.e[0],'sit-tablet-lap','office');r.zone('plant');r.f('plant',.45,4.9,0,{quiet:true});void w;void d;
 },
 'vip-lounge':r=>{
  // 백화점 VIP 라운지 — 고른 옷을 걸어 둔 행거와 퍼스널 쇼퍼, 쇼핑백을 곁에 둔 손님
  const {w,d}=r;r.zone('screens');const s=r.row(['tv','signage'],'back',2.6,4.6,{y:1.5,max:1})[0];if(!s)r.pin('painting-sea','back',3.6,.75);
  r.zone('chairs');const t=r.f('table-sofa-round',3.3,2.7);r.prop('glass-wine',t,.15,.1);r.f('rug-circle',3.3,2.7,0,{quiet:true});
  const sofa=r.face(r.f('sofa',3.3,3.85,180),t,'conversation'),cs=[[2.15,2.7,270],[4.45,2.7,90]].map(([x,z,rot])=>r.face(r.f('vip-lounge-chair',x,z,rot),t,'conversation'));r.f('shopping-bags',4.95,3.75,15,{quiet:true});r.sit(sofa,s?'lounge-view':'lounge-talk','shopper',{dx:-.45,uses:s?[s.id]:[]});r.sit(cs[1],'lounge-tablet','customer');r.sit(cs[0],'lounge-phone','customer');
  r.zone('bar');const l=r.line('back',5.05,[...(r.has('water')?[{f:'worktop-90',as:'top'}]:[{f:'cabinet-showcase',as:'top'}]),{p:'minifridge'}]);const wt=r.on(l.names.top,['water'],0,0);if(wt)r.front(wt,'stand-fill','customer');
  r.zone('closet');const c=r.line('back',.1,[{p:'airdresser'}]);if(c.names.airdresser)r.pin('shirt-hook','back',1.1,.75,{quiet:true});
  r.zone('rail');const rail=r.f('rail-clothes-loaded',.36,2.85,270);if(rail)r.stand(rail,1.05,2.7,90,'stand-hang','retailer');r.zone('fitting');r.f('fitting-booth',.68,4.75,270,{quiet:true});
  wallSpeaker(r,2.0);r.zone('serve');const cart=r.f('service-trolley',5.95,3.55,0,{quiet:true});if(cart)r.stand(cart,5.9,4.2,180,'stand-tray','waiter');void w;void d;
 },
 'study-lounge':r=>{
  // 대학이면 동아리 게시판과 음료 자판 진열장이 있는 학생 라운지, 스터디카페면 원두 머신과 과자가 있는 휴게 라운지
  const {w,d}=r,campus=r.industry==='ED';r.zone('screens');const s=r.row(['signage','tv'],'back',campus?1.9:.6,w-.4,{y:1.6,space:.35,max:4})[0];
  r.zone('sofa');const {sofa}=sofaGroup(r,1.75,3.05,{sofa:'sofa-modular',table:'table-nesting',rug:campus?null:'rug-wool'});r.watch(sofa,s);r.sit(sofa,'lounge-phone','student',{dx:-.4});r.sit(sofa,s?'lounge-view':'lounge-laptop','student',{dx:.4,uses:s?[s.id]:[]});r.f('backpack',2.85,2.95,25,{quiet:true});
  if(campus){r.zone('bean');const m=r.f('rug-circle',1.45,4.75,0,{quiet:true});if(m){r.floor(m,1.0,4.75,265,'floor-tablet','student');r.floor(m,1.95,4.75,95,'floor-play','student');}} // 마주 앉은 두 사람
  r.zone('table-a');const a=r.table('table-cafe-two',4.6,2.6,'library-chair',{e:1,west:1});r.prop('cup-paper',a.table,.22,.22);r.prop('book-stack',a.table,-.1,.12);r.sit(a.w[0],'sit-laptop','student');r.sit(a.e[0],'sit-talk','student');
  r.zone('table-b');if(campus){const b=r.table('table-cafe-two',5.15,4.35,'library-chair',{west:1,e:1});r.sit(b.w[0],'sit-tablet','student');r.f('backpack-red',4.15,4.75,-15,{quiet:true});}else for(const x of [4.78,6.08]){const s=r.desk('desk-reading',x,4.1,'library-chair','back');if(s?.chair&&x<5)r.sit(s.chair,'sit-tablet','student');} // 스터디카페의 칸막이 열람석
 
  if(campus){r.zone('drinks');r.f('glass-case-drinks',.95,.35);r.zone('board');r.pin('notice-board','left',2.6,.95);r.zone('lockers');r.line('left',4.0,['locker-office'],{quiet:true});}
  else{ // 커피 바와 과자 선반
   r.zone('bar');const l=r.line('back',.75,[{f:'worktop-120',as:'top'},.04,'snack-shelf']);r.prop('coffee-auto',l.names.top,-.3,-.02);r.prop('coffee-auto',l.names.top,.16,-.02);r.prop('cup-paper',l.names.top,.48,.1);r.prop('cup-paper',l.names.top,.48,-.1);if(l.names.top)r.front(l.names.top,'stand-fill','student',{tx:-.3,dist:.36,turn:0});r.zone('books');r.f('bookshelf-filled',5.2,.21,0,{quiet:true});}
  void w;void d;
 },
 'community-lounge':r=>{
  // 라운지 · 피트니스 · 독서석. 세탁 코너는 칸막이 너머
  const {w,d}=r;r.zone('screens');const s=r.row(['tv','signage'],'back',.3,3.4,{y:1.6,space:.4,max:2})[0];
  r.zone('sofa');const sofa=r.watch(r.f('sofa',1.7,2.7,180),s);r.f('coffeetable',1.7,1.65);r.sit(sofa,'lounge-remote','customer',{dx:.5,uses:s?[s.id]:[]});r.sit(sofa,'lounge-phone','senior',{dx:-.5});
  r.zone('gym');const run=r.f('treadmill',3.95,1.45,0);if(run)r.ride(run,'ride-run','customer');const mat=r.f('mat-yoga',4.75,3.75,0,{quiet:true});if(mat)r.floor(mat,4.75,3.75,30,'floor-stretch','customer');
  r.zone('care');if(r.has('washer','airdresser')){r.f('slat-screen',5.1,.9,90,{quiet:true});const l=r.line('back',5.3,[{p:'washer'},{p:'airdresser'}]);if(l.names.washer)r.front(l.names.washer,'stand-touch-mid','customer');}
  // 독서석은 한쪽에 나란히, 운동하는 자리와는 칸막이로 나눈다
  r.zone('read');const [c,e]=[4.05,5.12].map(z=>r.desk('desk-carrel',.42,z,'library-chair','left',{activity:'lesson'}));r.f('slat-screen',2.3,4.6,90,{quiet:true});r.sit(c?.chair,'sit-tablet','student');r.sit(e?.chair,'sit-laptop','student');r.zone('board');r.pin('notice-board','left',2.3,.95,{quiet:true});void w;void d;
 },
 skybox:r=>{
  // 스카이박스는 경기장이 내려다보이는 통창 앞이, 극장 라운지는 상영관이 내려다보이는 유리창 앞이 주인공
  const {w,d}=r,field=/VIP석/.test(r.room.name||'');let s=null;r.zone('view');
  if(field){r.f('stadium-window',w-r.size('stadium-window')[0]/2-.1,.09,0,{mount:'wall',e:.12}); // 통창은 오른쪽으로 — 왼쪽 모서리에 천장형 에어컨이 걸릴 벽을 남긴다
   }else r.pin('cinema-window','back',w-2.8,.1); // 극장 라운지는 유리 너머로 상영관이 보인다
  r.zone('screens');s=r.wall(['tv','signage','led'],'left',3.4,{y:1.75});
  r.zone('view');const win=r.inRoom().find(o=>/stadium-window|cinema-window/.test(o.assetId)),look=win||s,cs=[1.35,2.4,4.1,5.15].map(x=>r.watch(r.f('vip-lounge-chair',x,2.35,180),look));r.f('table-side',3.25,2.3,0,{quiet:true});
  ['lounge-view','lounge-phone','lounge-talk'].forEach((p,i)=>r.sit(cs[i===2?3:i],p,'customer',{uses:s&&!field?[s.id]:[]}));if(field&&win)r.stand(win,3.25,1.2,180,'stand-photo','shopper');
  r.zone('bar');const t=r.table('table-bar-high',1.5,4.05,'bar-pedestal',{s:2,pitch:.75});r.prop('glass-wine',t.table,.25,0);r.sit(t.s[0],'sit-drink','customer');
  // 뷔페는 오른쪽 벽에 붙이고 손님이 드나들 폭을 둔다
  r.zone('buffet');if(!field){const c=r.f('counter',w-.75,4.4,90);r.prop('popcorn-case',c,-.55,0);r.prop('popcorn-case',c,.15,0);r.prop('cup-paper',c,.62,.08);r.prop('cup-paper',c,.62,-.12);if(c)r.stand(c,w-1.75,4.2,270,'stand-pay','customer');} // 극장 라운지의 먹을거리는 뷔페가 아니라 팝콘과 음료
  const b=field&&r.f('buffet-table',w-.55,4.32,90,{quiet:true});if(b){r.stand(b,w-1.42,3.9,270,'stand-meal','customer');r.stand(b,w-1.5,5.0,300,'stand-tray','waiter');}
  r.zone('care');r.line('left',.35,[{p:'airdresser'},{p:'minifridge'}]);void d;
 },
 'kids-zone':r=>{
  // 노는 아이가 어른보다 많다 — 놀이 매트와 볼풀의 아이들, 사진을 찍는 엄마, 지켜보는 직원
  const {w,d}=r;r.zone('play');const mat=r.f('mat-kids',2.0,2.55);r.f('toy-blocks',.75,1.05);r.floor(mat,1.65,2.45,20,'floor-tablet','child',{scale:.72});r.floor(mat,2.5,2.9,330,'floor-play','child',{scale:.66});
  r.zone('slide');const s=r.f('kids-slide',5.7,1.6);if(s){r.stand(s,5.7,.35,0,'stand-cheer','child',{scale:.68});r.stand(s,4.75,2.75,120,'stand-photo','customer');}
  r.zone('balls');const p=r.f('ball-pool',5.4,4.35);if(p)r.stand(p,4.05,4.15,80,'stand-cheer','child',{scale:.7});
  r.zone('table');const t=r.table('table-kids-round',1.35,4.6,'kids-chair',{n:1,e:1});r.sit(t.n[0],'sit-draw','child',{scale:.7});r.sit(t.e[0],'sit-listen','child',{scale:.68});if(t.table)r.stand(t.table,.45,4.95,280,'stand-greet','parkcrew');r.zone('shelf');r.f('shelf-kids',2.6,.18);
  r.zone('air');r.p('purifier',3.9,.24);void w;void d;
 },
 'golf-play':r=>{
  // 벽을 채운 스크린과 그 앞의 타석 — 스윙이 닿는 자리에는 아무도 없다
  const {w,d}=r;r.zone('play');const main=r.f('golf-screen',2.95,.07,0,{mount:'wall',e:.06}),mat=r.f('golf-mat',2.95,2.55);r.stand(mat||main,2.95,2.5,180,'stand-swing','customer',{uses:main?[]:[]});r.zone('bag');r.f('golf-bag',.45,1.9);
  r.zone('screens');r.row(['signage','tv'],'back',5.35,w-.1,{y:1.6,max:1});r.wall(['tv','signage'],'left',3.4,{y:1.5});
  r.zone('sofa');const s=r.f('sofa',1.5,4.95,180,{alt:[[1.4,4.8,180]]});r.f('coffeetable',1.5,3.95,0,{quiet:true});r.sit(s,'lounge-view','customer',{dx:-.5});r.sit(s,'lounge-phone','customer',{dx:.5});
  r.zone('coach');const t=r.f('table-bar-high',5.9,2.2,90);r.prop('cup-tumbler',t,-.4,.05);r.prop('notebook',t,.05,.02);r.prop('towels-folded',t,.45,0);if(t)r.stand(t,5.2,2.6,60,'stand-tablet','trainer');r.zone('coat');r.f('coat-stand-worn',w-.4,4.2,0,{quiet:true});r.zone('air');r.p('purifier',5.6,4.9,0,{alt:[[4.6,4.4,0]]});void tvWall;void pointAt;void d;
 },
};
