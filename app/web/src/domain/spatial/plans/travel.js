// 이동 · 기반시설 — 공항과 항공사 · 열차 · 선박 · 항만 · 고속도로 · 충전 · 발전 · 수도 · 변전
import {wallSpeaker} from './blocks.js';

export const PLANS={
 // ── 공항 터미널 ──
 'airline-checkin':r=>{
  // 저울 벨트에 가방을 올린 여행객과 지상 직원, 뒤로는 가방이 실려 가는 벨트. 무인 발권기는 왼쪽 벽을 따라
  r.zone('screens');r.pin('airport-sign-bag','back',1.42,1.88);r.tile(['videowall'],'back',4.75,3,1,{y:1.92});r.wall(['signage'],'left',3.25,{y:1.72});
  r.zone('desk');r.atLeast('monitor',2);r.f('airport-belt',4.0,.43,0);const a=r.f('airport-checkin',2.75,2.4,0),b=r.f('airport-checkin-b',4.86,2.4,0);for(const c of [a,b])r.on(c,['monitor'],-.55,-.1,{rot:180});
  if(a){r.stand(a,2.15,1.4,0,'stand-greet','cabincrew');r.front(a,'stand-pay','customer',{tx:-.35});r.f('suitcase-navy',1.62,3.4,20);}
  if(b)r.stand(b,4.4,1.4,0,'stand-greet','receptionist');
  r.zone('kiosk');r.atLeast('kiosk',2);const ks=[2.55,3.9].map(z=>{const s=r.f('kiosk-stand',.42,z,270);return r.on(s,['kiosk'],0,0);});if(ks[1])r.front(ks[1],'stand-touch-high','shopper');r.f('suitcase-red',.45,4.75,270);
  r.zone('queue');r.f('airport-beltline',5.4,4.55,0);
 },
 'security-check':r=>{
  // 짐은 X선 검색기로, 사람은 문형 탐지기로 — 판독 직원은 화면 앞에
  r.zone('screens');r.pin('airport-sign-gate','back',1.35,1.86);r.wall(['signage'],'back',3.6,{y:1.62});
  r.zone('lane');const x=r.f('airport-xray',2.75,2.2,0);r.f('airport-trays',.5,2.2,0);const g=r.f('airport-arch',2.7,3.75,270);
  if(g){r.stand(g,1.66,3.75,270,'stand-walk','customer');r.stand(g,3.75,3.95,95,'stand-greet','security');}if(x)r.stand(x,1.1,3.1,180,'stand-both-mid','shopper');
  r.zone('read');const s=r.desk('desk-console',5.6,1.35,'industrial-chair','back');if(s){const m=r.screen(s,['monitor']);r.sit(s.chair,'sit-mouse','security',{uses:m?[m.id]:[]});}
  r.zone('bench');const b=r.f('bench-upholstered',5.65,4.5,180);r.sit(b,'sit-phone','customer',{dx:.35});r.f('suitcase-navy',4.6,4.55,30);
 },
 'egate-hall':r=>{
  // 여권을 읽히고 얼굴을 비추는 자동 심사대 세 줄 — 옆은 유리 난간, 심사관 자리는 안쪽
  const {w}=r;r.zone('screens');r.pin('airport-sign-passport','back',2.1,1.86);r.wall(['signage'],'back',4.2,{y:1.62});r.wall(['epaper'],'left',4.1,{y:1.5});
  r.zone('gate');const g=r.f('airport-egate',3.4,3.0,0);r.f('glass-rail',1.02,3.0,0);r.f('glass-rail',w-1.02,3.0,0);r.f('airport-waitline',3.4,4.75,0);
  if(g){r.front(g,'stand-pay','student',{tx:-.8});r.f('suitcase-red',1.85,4.4,20);r.stand(g,3.4,1.3,180,'stand-walk','office');}
  r.zone('desk');const c=r.f('desk-reception-small',w-.95,1.35,0);const m=r.on(c,['monitor'],-.2,-.08,{rot:180});if(c)r.stand(c,w-1.0,.65,0,'stand-touch-low','security',{uses:m?[m.id]:[]});
 },
 'boarding-gate':r=>{
  // 주기장이 보이는 통창 앞 — 탑승교 입구에서 휴대전화 탑승권을 확인하는 직원과 여행객
  r.zone('window');r.pin('airport-apron-window','back',4.2,.12);r.wall(['signage'],'back',.82,{y:1.5});
  r.zone('gate');r.pin('airport-jetway','left',1.62,0);r.tile(['led'],'left',3.75,2,1,{y:1.75});const c=r.f('desk-reception-small',1.45,3.6,270);
  if(c){r.stand(c,.62,3.6,270,'stand-tablet','cabincrew');r.front(c,'stand-pay','customer');r.f('suitcase-navy',2.55,4.25,60);}
  r.zone('seat-a');r.f('waiting-beam',4.9,1.35,0);
  r.zone('seat-b');r.f('waiting-beam',5.4,3.3,180);const b=r.f('waiting-beam',5.4,3.98,0);r.sit(b,'sit-phone-row','shopper',{dx:-.55});r.f('suitcase-red',4.2,4.0,10);
 },
 'baggage-claim':r=>{
  // 돌아 나오는 가방을 들어 내리는 여행객과 짐수레
  r.zone('screens');r.tile(['videowall'],'back',3.2,3,2,{y:1.62});r.wall(['signage'],'back',6.05,{y:1.6});r.pin('airport-sign-bag','left',2.4,1.86);
  r.zone('belt');const c=r.f('airport-carousel',3.3,2.55,0);if(c){r.front(c,'bend-load','customer',{tx:-.75});r.stand(c,3.85,4.3,185,'stand-look','customer');}
  r.zone('carts');r.f('airport-carts',.4,4.85,0);r.zone('cart');const t=r.f('baggage-trolley',6.0,4.45,270);if(t)r.stand(t,5.15,4.45,270,'stand-push','shopper');
 },
 'dutyfree-shop':r=>{
  // 불 밝힌 양주 · 화장품 진열장과 향수 섬 — 탑승 전 가방을 끌고 온 손님에게 태블릿을 보여 주는 직원
  const {w}=r;r.zone('screens');r.tile(['led'],'back',4.1,3,2,{y:1.36});r.pin('airport-sign-gate','back',4.1,2.02);r.zone('wall');r.line('left',.35,['dutyfree-liquor',.06,'dutyfree-liquor']);r.line('back',.45,['dutyfree-cosmetic']);
  r.zone('island');const i=r.f('dutyfree-perfume',3.3,2.7,0);if(i){r.stand(i,2.25,3.45,285,'stand-tablet-show','retailer');r.front(i,'stand-both-mid','customer',{tx:.1});r.f('suitcase-navy',4.35,3.55,20);}
  r.zone('gifts');r.f('dutyfree-gifts',1.6,4.7,0);r.zone('spatial');const s=r.p('spatial',w-.8,.35,0);if(s)r.front(s,'stand-photo','shopper');r.zone('island-b');r.f('dutyfree-perfume',5.7,3.6,90);
 },
 // ── 항공사 · 운항 ──
 'airline-lounge':r=>{
  // 노을 진 활주로 창 앞에서 쉬는 승객과 음식을 덜어 온 손님 — 뷔페와 음료는 뒷벽
  const {w}=r;r.zone('window');const win=r.pin('lounge-runway-window','left',2.95,.18);r.zone('screens');const tv=r.wall(['tv'],'back',3.0,{y:1.6});
  r.zone('buffet');const l=r.line('back',.55,[{f:'worktop-120',as:'top'},{f:'buffet-table',as:'food'},{p:'fridge'}]);r.on(l.names.top,['water'],-.3,0);r.prop('coffee-machine',l.names.top,.25,0);if(l.names.food)r.front(l.names.food,'stand-meal','customer',{tx:.2});
  r.zone('seats');const cs=[2.0,3.35,4.7].map(z=>r.f('vip-lounge-chair',1.5,z,90));r.f('table-side',1.35,4.02,0);r.sit(cs[1],'lounge-phone','customer');r.f('suitcase-navy',1.75,2.62,250);if(cs[1])r.stand(cs[1],2.75,3.55,95,'stand-tray','cabincrew');
  r.zone('pair');const t=r.f('table-sofa-round',5.0,3.9);r.f('rug-circle',5.0,3.9,0,{quiet:true});r.prop('cup-mug',t,.1,.05);const a=r.face(r.f('vip-lounge-chair',5.0,2.85,0),t,'conversation'),b=r.face(r.f('vip-lounge-chair',5.98,3.9,90),t,'conversation');r.sit(b,'lounge-tablet','customer');void a;wallSpeaker(r,w-.4);void tv;void win;
 },
 'control-tower':r=>{
  // 기운 유리창으로 활주로를 내려다보는 관제탑 — 창을 따라 놓인 레이더 콘솔
  r.zone('window');r.pin('tower-window','back',3.4,0);r.pin('tower-window-side','left',2.16,0);r.zone('screens');r.wall(['signage'],'left',4.95,{y:1.45});
  r.zone('desk');const s=[2.35,4.6].map(x=>r.desk('tower-console',x,1.2,'office-mesh','back'));s.push(r.desk('tower-console',1.05,3.35,'office-mesh','left'));s.forEach((q,i)=>{if(!q)return;const m=r.screen(q,['monitor'],.45);r.sit(q.chair,['sit-mouse','sit-point','sit-type'][i],'operator',{uses:m?[m.id]:[]});});
  r.zone('chief');const c=r.f('tower-console',4.75,3.95,180);if(c){r.on(c,['monitor'],.45,-.15);r.stand(c,3.55,3.75,200,'stand-tablet','operator');}
 },
 'airplane-cabin':r=>{
  // 둥근 창과 머리 위 짐칸, 세 자리씩 앞을 보고 앉은 객실 — 통로에는 음료 카트를 미는 승무원
  r.zone('cabin');r.pin('cabin-wall','back',3.4,0);r.wall(['tv'],'left',1.3,{y:1.62});
  const xs=[1.5,2.47,3.44,4.41,5.38,6.35],a=xs.map(x=>r.f('cabin-seats',x,1.24,90)),b=xs.slice(1).map(x=>r.f('cabin-seats',x,3.58,90));r.f('cabin-galley',.36,3.75,270);
  r.sit(a[2],'sit-tablet-lap','customer',{dx:.5});r.sit(b[1],'sit-earbuds','student',{dx:.5});r.sit(b[2],'sit-view','senior',{dx:.5});const t=r.f('cabin-trolley',3.2,2.4,90);if(t)r.stand(t,2.45,2.4,270,'stand-push','cabincrew');
 },
 // ── 열차 ──
 'train-cabin':r=>{
  // 들판이 지나가는 넓은 창 옆에 마주 앉은 좌석 — 앞쪽 차체는 낮게 잘라 안이 들여다보이고, 그 앞은 선로
  r.zone('train');r.pin('train-wall','back',3.4,0);r.pin('train-door','left',2.15,0);r.wall(['signage'],'left',3.62,{y:1.62});
  const bay=(x,z)=>{const a=r.f('train-seats',x,z,270),t=r.f('train-table',x+.98,z,0),b=r.f('train-seats',x+1.96,z,90);return {a,t,b};},A=bay(1.0,1.05),B=bay(3.72,1.05),C=bay(1.0,3.32),D=bay(3.72,3.32);r.f('train-luggage',6.33,1.0,270);
  r.sit(A.b,'sit-tablet-lap','customer',{dx:.25});r.sit(B.a,'sit-phone-row','student',{dx:-.25});r.sit(D.a,'sit-view','senior',{dx:-.25});if(C.t)r.stand(C.t,4.3,2.2,120,'stand-tablet','cabincrew');void D;
  r.f('train-cutwall',3.4,4.32,0);r.f('train-track',3.4,5.08,0);
 },
 'train-depot':r=>{
  // 점검 피트 위로 들어온 전동차 — 앞에서 점검하는 정비사와 빼 놓은 대차를 태블릿으로 기록하는 정비사
  const {w}=r;r.zone('train');r.f('train-pit',1.9,2.85,0);const t=r.f('train-front',1.9,1.95,0);if(t){r.stand(t,2.75,4.4,205,'squat-check','technician');}
  r.zone('bogie');const b=r.f('train-bogie',5.1,2.35,0);if(b)r.stand(b,4.3,3.75,165,'stand-tablet','technician');
  r.zone('parts');r.line('back',3.7,['rack-boxes','rack-boxes']);r.zone('bench');const k=r.f('table-workbench',w-1.1,4.95,180);r.on(k,['phone'],.45,.05);r.prop('paper-tray',k,-.5,0);r.zone('tools');r.f('tool-cart',.62,4.55,0);if(k)r.stand(k,w-.95,4.2,0,'stand-watch','technician',{zone:'bench'});
 },
 // ── 항만 · 해운 ──
 'ship-bridge':r=>{
  // 뱃머리와 바다가 보이는 창 앞 — 타륜을 잡은 선장과 해도를 태블릿과 맞춰 보는 항해사
  r.zone('window');r.pin('ship-window','left',2.88,0);r.pin('ship-window-side','back',2.3,0);r.pin('ship-lifebuoy','back',5.0,1.25);
  r.zone('bridge');const a=r.f('ship-console',.8,1.3,270),c=r.f('ship-console',.8,4.45,270);r.on(c,['monitor'],.45,-.05);const h=r.f('ship-helm',1.65,2.9,270);if(h)r.front(h,'stand-both-mid','pilot');void a;
  r.zone('chart');const t=r.f('ship-chart',5.0,2.35,0);if(t)r.stand(t,5.15,3.25,180,'stand-tablet','pilot');r.zone('compass');r.f('ship-binnacle',3.45,3.75,0);r.zone('seat');r.f('executive-chair',2.25,4.5,90);
 },
 'container-yard':r=>{
  // 두 단으로 쌓은 컨테이너 앞에서 컨테이너를 집어 올린 리치 스태커 — 번호를 스캔하는 검수원과 신호를 주는 작업자
  r.zone('yard');r.f('port-lines',3.4,.88,0);r.f('port-stack-red',1.72,.75,0);r.f('port-stack-green',5.0,.75,0);const m=r.f('port-stacker',4.4,3.1,90);if(m){r.stand(m,2.15,5.0,175,'stand-scan','worker');r.stand(m,1.1,3.4,270,'stand-tablet','inspector');}
  r.zone('sign');r.post(['outsign'],.95,2.1,0);r.zone('cone');r.f('safety-cone',.5,4.9,0);
 },
 // ── 고속도로 · 휴게소 ──
 'rest-stop':r=>{
  // 호두과자와 꼬치 매대 — 창밖은 버스가 선 주차장과 고속도로. 간식을 받는 여행객과 키오스크로 주문하는 손님
  const {w}=r;r.zone('screens');r.wall(['signage'],'back',1.6,{y:1.9});r.wall(['tv'],'back',4.3,{y:1.9});r.pin('rest-road-window','left',3.7,.5);
  r.zone('stalls');const a=r.f('rest-stall-cake',1.45,1.6,0),b=r.f('rest-stall-skewer',4.5,1.6,0);r.p('fridge',6.2,.42,0);
  if(a){r.stand(a,2.96,1.35,0,'stand-greet','retailer');r.stand(a,2.75,2.75,170,'stand-both-mid','customer');}if(b)r.front(b,'stand-look','student',{tx:.3,dist:.7});
  r.zone('kiosk');const k=r.on(r.f('kiosk-stand',w-.75,3.1,0),['kiosk'],0,0);if(k)r.front(k,'stand-touch-high','shopper');
  r.zone('table');const t=r.table('table-cafe-two',1.75,4.4,'cafe-metal',{e:1,west:1});r.sit(t.w[0],'sit-eat','customer');r.sit(t.e[0],'sit-drink','student');r.zone('table-b');r.table('table-cafe-two',5.2,4.95,'cafe-metal',{e:1,west:1});
 },
 'toll-gate':r=>{
  // 차단기 앞에 선 승용차와 부스 안의 요금소 직원 — 위에는 차로 표시등과 전광판
  r.zone('gate');const g=r.f('toll-gantry',3.4,.2,0);r.mountOn(g,['outled'],{cols:4,rows:1,e:1.99,dz:.12});r.f('toll-lane',3.4,2.95,0);
  const f=r.f('toll-front',3.05,1.88,0);r.f('toll-back',3.05,.66,0);for(const x of [2.17,3.93])r.f('toll-side',x,1.19,0);const m=r.on(f,['monitor'],-.3,-.06,{rot:180});if(f)r.stand(f,3.15,1.24,0,'stand-greet','clerk',{uses:m?[m.id]:[]});
  r.f('car-sedan-blue',2.6,3.15,270);r.f('toll-barrier',5.55,3.0,90);
  r.zone('sign');r.post(['outsign'],.92,1.3,0);r.zone('cone');r.f('safety-cone',1.2,5.25,0);r.f('safety-cone',2.0,5.25,0);
 },
 'ev-station':r=>{
  // 충전기에 선을 꽂은 전기차와 결제하는 운전자 — 고속도로는 급속 두 자리, 도심은 한 자리가 비어 초록 바닥 그림이 보인다
  const city=r.industry==='SV';r.zone('bay');r.f('ev-bay',1.45,3.0,0);const a=r.f(city?'ev-sedan-plugged':'ev-suv-plugged',1.52,2.85,0);
  r.f('ev-bay',5.35,3.0,0);r.post(['outsign'],3.45,.3,0);const b=city?r.f('ev-charger',5.9,.5,0):r.f('ev-sedan-plugged',5.42,2.85,0);
  r.zone('pay');const k=r.on(r.f('kiosk-stand',3.45,1.55,0),['kiosk'],0,0);if(k)r.front(k,'stand-pay','customer');void a;void b;
 },
 // ── 발전 · 상하수도 ──
 'power-control':r=>{
  // 발전 계통 판과 큰 화면을 마주한 휜 콘솔 — 창밖에는 김이 오르는 냉각탑
  r.zone('screens');r.pin('power-mimic','back',2.17,.42);const v=r.tile(['videowall'],'back',5.52,2,2,{y:1.4});r.pin('power-tower-window','left',2.0,.75);r.wall(['signage'],'left',4.55,{y:1.45});
  r.zone('desk');const d=r.f('power-desk',3.4,3.1,0),seat=x=>d&&r.face(r.f('office-mesh',x,4.1,180),d,'work'),L=seat(2.0),M=seat(3.4),N=seat(4.8);
  for(const [dx,c]of [[-1.4,L],[0,M],[1.4,N]]){const m=r.on(d,['monitor'],dx,dx?.08:-.02);if(m&&c)m.facing={activity:'screen',targetId:c.id,automatic:true};r.prop('keyboard-mouse',d,dx,.36);}r.on(d,['desktop'],.55,.0);
  r.sit(L,'sit-type','operator');r.sit(M,'sit-mouse','operator');r.sit(N,'sit-call','operator');if(d)r.stand(d,3.95,1.0,320,'stand-point','operator',{uses:v?[v.id]:[]});
 },
 'pump-house':r=>{
  // 굵은 푸른 관으로 이어진 펌프 세 대 — 압력계를 보며 태블릿에 적는 운전원, 창밖은 침전지
  r.zone('pumps');const p=r.f('water-pumps',3.55,1.1,0);if(p){r.stand(p,2.55,2.5,180,'stand-tablet','technician');r.stand(p,4.35,2.5,185,'stand-scan','worker');}
  r.zone('window');r.pin('water-basin-window','left',3.55,.75);r.zone('panel');const c=r.f('water-panel',5.85,4.0,0);if(c)r.stand(c,5.55,4.95,180,'stand-watch','technician');r.zone('tools');r.f('tool-cart',1.0,4.6,0);
 },
 'solar-farm':r=>{
  // 남쪽으로 기운 모듈이 줄지은 발전소 — 접속반의 발전량을 태블릿으로 확인하는 기술자
  r.zone('row-a');r.f('solar-row',3.4,.95,0);r.zone('row-b');const b=r.f('solar-row',3.4,2.85,0);if(b){r.stand(b,1.3,4.25,170,'stand-scan','worker');r.stand(b,3.1,4.45,185,'stand-photo','worker');}
  r.zone('box');const i=r.f('solar-inverter',5.6,4.55,0);if(i)r.stand(i,4.95,5.25,150,'stand-tablet','technician');
 },
 'switch-room':r=>{
  // 줄지은 배전반과 노란 울타리 안의 변압기 — 절연 고무판 위에서 계기를 확인하는 전기 기술자
  r.zone('gear');const g=r.f('power-switchgear',2.15,.56,0);r.f('power-mat',2.15,1.6,0);if(g){r.stand(g,2.3,1.75,180,'stand-tablet','electrician');r.stand(g,.9,1.8,190,'stand-watch','technician');}r.pin('power-cable-tray','back',3.4,2.22);
  r.zone('trans');for(const z of [.85,2.75])r.f('power-transformer',5.6,z,0);r.f('power-fence',5.5,4.0,0);r.zone('drum');r.f('cable-drum',.95,3.9,0);r.zone('tools');r.f('tool-cart',2.7,4.2,0);
 },
};
export const CAST={
 'airline-checkin':[3,'cabincrew','stand-pay','stand-touch-high'],'security-check':[3,'stand-walk','stand-greet','security sit-mouse'],'egate-hall':[3,'stand-pay','security','stand-walk'],
 'boarding-gate':[3,'cabincrew','stand-pay','sit-phone-row'],'baggage-claim':[3,'bend-load','stand-push','stand-look'],'dutyfree-shop':[2,'retailer','stand-both-mid'],
 'airline-lounge':[3,'lounge-phone','stand-meal','cabincrew'],'control-tower':[3,'sit-mouse','sit-point','stand-tablet'],'airplane-cabin':[3,'cabincrew','sit-tablet-lap','sit-earbuds'],
 'train-cabin':[3,'sit-tablet-lap','cabincrew','sit-phone-row'],'train-depot':[3,'squat-check','stand-tablet','stand-watch'],'ship-bridge':[2,'stand-both-mid','stand-tablet'],
 'container-yard':[2,'stand-scan','stand-tablet'],'rest-stop':[3,'retailer','stand-both-mid','stand-touch-high'],'toll-gate':[1,'clerk'],'ev-station':[1,'stand-pay'],
 'power-control':[3,'sit-type','sit-mouse','stand-point'],'pump-house':[3,'stand-tablet','stand-scan','stand-watch'],'solar-farm':[3,'stand-tablet','stand-scan','stand-photo'],'switch-room':[2,'stand-tablet','stand-watch'],
};
export const INTERIORS={
 'airline-checkin':{wall:['stone','#e7e5de'],floor:['marble','#e2e4e2']},
 'security-check':{wall:['panel','#c3ced8'],floor:['rubber','#b6bcbd']},
 'egate-hall':{wall:['paint','#f1efe8'],floor:['terrazzo','#cfd3d2'],accent:['paint','#9fb9d3']},
 'boarding-gate':{wall:['paint','#dcdcc6'],floor:['carpet','#8fa1b0'],dado:['wood','#c2a680',.9]},
 'baggage-claim':{wall:['tile','#e4e9e8'],floor:['epoxy','#c6cbc8'],dado:['panel','#8fa8bd',1]},
 'dutyfree-shop':{wall:['slat','#d9c8ae'],floor:['marble','#eae3d8'],accent:['paint','#f0e3d3']},
 'airline-lounge':{wall:['slat','#cfbda3'],floor:['carpet','#a99c8d']},
 'control-tower':{wall:['acoustic','#b3c0cc'],floor:['raised','#aab4bc']},
 'airplane-cabin':{wall:['panel','#eceeea'],floor:['carpet','#bcc1c4']},
 'train-cabin':{wall:['paint','#ece6da'],floor:['carpet','#9a8f86'],dado:['wood','#c2a680',.68]},
 'train-depot':{wall:['concrete','#c7c8c3'],floor:['epoxy','#a9b3b0'],dado:['paint','#d9c07a',1]},
 'ship-bridge':{wall:['panel','#e9eceb'],floor:['plank','#b7946d']},
 'container-yard':{wall:null,floor:['asphalt','#b3b6b5']},
 'rest-stop':{wall:['paint','#f3e6c4'],floor:['terrazzo','#dcd5c6'],dado:['tile','#e0a98a',1.1]},
 'toll-gate':{wall:null,floor:['asphalt','#aeb1b1']},
 'ev-station':{wall:null,floor:['paver','#c6cac6']},
 'power-control':{wall:['acoustic','#c3cfcf'],floor:['raised','#b9c1c5']},
 'pump-house':{wall:['tile','#dcebec'],floor:['epoxy','#a9c0b5']},
 'solar-farm':{wall:null,floor:['grass','#adc096']},
 'switch-room':{wall:['concrete','#c9cac4'],floor:['concrete','#a7aaa5'],dado:['paint','#98a7a3',1]},
};
export const SCREENS={'departures+photo':'airline-checkin baggage-claim boarding-gate',departures:'train-cabin',notice:'security-check egate-hall',advert:'dutyfree-shop',monitor:'control-tower',status:'container-yard','menu+monitor':'rest-stop','monitor+status':'power-control','lane+notice':'toll-gate'};
export const ACTORS={'stand-both-mid':'pilot','stand-watch':'technician'};
export const DESKS={xray:'security-check',radar:'control-tower ship-bridge',status:'power-control'};
