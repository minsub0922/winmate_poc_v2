// 제조 · 물류 · 건설 · 농업 · 중공업 — 자동화 셀, 조립 · 식품 · 제약 라인, 지원 공간, 물류 자동화, 공사 현장, 스마트팜, 조선 · 제철
import {printer} from './blocks.js';

/** 사람 손에 들릴 기기를 잠시 올려 두는 받침 — 모두 집어 들면 사라진다(people-staging.js 의 spare). spots 는 놓아 볼 자리들 */
const hands=(r,families,...spots)=>{r.zone('hand');let t=null;for(const [x,z]of spots)if(t||=r.f('table-side',x,z,0,{quiet:true}))break;if(!t)return;t.spare=true;for(const [i,f]of families.entries())r.on(t,[f],f==='tablet'?0:[-.12,.12][i%2],f==='tablet'?-.17:f==='watch'?.17:0,{quiet:true});};

export const PLANS={
 // ── 제조 공장 · 자동화와 공정 ──
 'robot-cell':r=>{
  // 안전 펜스 안에서 주황 로봇 팔이 컨베이어의 부품을 집는다 — 펜스 밖 조작반의 기사와 태블릿으로 살피는 작업자
  r.zone('screens');r.tile(['videowall'],'back',5.2,2,2,{y:1.62});r.row(['signage'],'left',1.4,2.8,{y:1.6,max:1});
  r.zone('cell');r.f('mf-cell-floor',3.75,1.6);r.f('mf-robot-arm',3.75,1.42,0);r.f('mf-part-belt',2.6,2.05,0);r.f('mf-part-belt-end',4.9,2.05,0);
  for(const x of [2.4,3.75,5.1])r.f('mf-cell-fence',x,3.05,0);for(const x of [1.65,5.85])for(const z of [1.0,2.32])r.f('mf-cell-fence',x,z,90);
  r.zone('console');const c=r.f('mf-robot-console',1.35,4.0,225);if(c)r.stand(c,.98,4.52,225,'stand-touch-mid','technician');
  r.zone('check');const t=r.f('tool-cart',4.95,4.5,0);if(t)r.stand(t,3.9,4.1,175,'stand-tablet','technician');
 },
 'car-assembly':r=>{
  // 걸이에 매달린 차체가 라인을 지나간다 — 문을 달기 전의 실내를 조립하는 사람, 차체를 스캔하는 사람. 왼쪽 문틀에서 다음 차가 나온다
  r.zone('line');r.f('mf-line-floor',3.4,1.75);r.pin('mf-line-portal','left',1.75,0);r.f('mf-car-nose',.74,1.75,270,{mount:'ceiling',e:.4});const car=r.f('mf-car-hanging',3.95,1.75,270,{mount:'ceiling',e:.4});r.f('mf-overhead-rail',3.4,1.75,0,{mount:'ceiling',e:2.36});
  if(car){r.stand(car,4.25,3.12,180,'stand-both-mid','crew');r.stand(car,6.4,1.75,90,'stand-scan','crew');}
  r.zone('screens');r.row(['signage'],'back',4.6,6.2,{y:1.92,max:1});
  r.zone('doors');const d=r.f('mf-door-rack',1.5,4.5,0);if(d)r.stand(d,2.6,4.35,60,'stand-watch','crew');r.zone('tyres');r.f('mf-tyre-rack',5.5,4.75,0);
 },
 'food-line':r=>{
  // 도시락 라인 — 위생모를 쓴 직원들이 벨트 위 도시락에 반찬을 담고, 끝의 실링기가 뚜껑을 씌운다
  r.zone('screens');r.row(['signage'],'back',1.6,3.2,{y:1.82,max:1});
  r.zone('line');const l=r.f('mf-meal-line',2.5,2.95,0);r.f('mf-tray-sealer',4.87,2.95,0);if(l){r.stand(l,1.5,2.22,0,'stand-both-mid','baker');r.stand(l,2.95,2.22,0,'stand-both-mid','baker');}
  r.zone('prep');r.f('mf-food-bins',2.4,.36,0);r.zone('kettle');r.f('mf-steam-kettle',4.6,.52,0);r.f('mf-steam-kettle',5.98,.52,0);
  r.zone('crates');r.f('mf-meal-trolley',.6,4.7,0);r.f('mf-meal-trolley',1.5,4.7,0);r.zone('out');const c=r.f('mf-meal-trolley',5.7,4.6,0);if(c)r.stand(c,4.75,4.65,250,'stand-tablet','baker');
 },
 'aseptic-filling':r=>{
  // 무균 충전 — 유리 격리함의 장갑에 손을 넣은 작업자와 기록 화면을 보는 작업자. 모두 방진복이다. 앞쪽 벨트에는 마개를 씌운 약병이 흐른다
  r.zone('filler');const m=r.f('mf-vial-filler',2.1,.62,0);if(m)r.stand(m,1.05,1.64,180,'stand-both-mid','cleanroom');r.f('mf-vial-table',4.5,.75,0);r.zone('cart');r.f('mf-vial-cart',6.1,.45,0);
  r.zone('line');r.f('mf-vial-line',2.3,3.5,0);
  r.zone('desk');const b=r.f('steel-bench-120',5.55,3.6,0),s=r.on(b,['monitor'],0,-.1,{rot:180});if(b)r.stand(b,5.6,2.88,0,'stand-touch-low','cleanroom',{uses:s?[s.id]:[]});
 },
 'bio-lab':r=>{
  // 배양실 — 배관으로 이어진 스테인리스 배양기 앞에서 수치를 적는 연구원과 실험대에서 배양 기록을 입력하는 연구원. 왼쪽 벽에 불 켠 무균 작업대
  r.zone('tanks');r.f('mf-bioreactor-small',1.55,.7,0);const a=r.f('mf-bioreactor',2.85,.75,0);r.f('mf-bioreactor',4.25,.75,0);if(a)r.stand(a,3.3,2.05,190,'stand-tablet','researcher');
  r.zone('cold');r.p(['fridge'],6.2,.45,0);
  r.zone('hood');r.f('mf-clean-bench',.42,2.85,270);r.zone('gas');r.f('mf-gas-cylinders',.24,4.7,270);
  r.zone('bench');const t=r.f('table-lab',4.8,3.55,0),c=r.face(r.f('clinic-stool',5.25,4.28,180),t,'work'),m=r.on(t,['monitor'],.45,-.18);r.prop('keyboard-mouse',t,.45,.2);r.prop('mf-bench-reactor',t,-.5,-.1);r.prop('mf-flask-row',t,-.45,.24);r.sit(c,'sit-type','researcher',{uses:m?[m.id]:[]});
 },
 // ── 제조 공장 · 안전과 지원 ──
 'gowning-room':r=>{
  // 방진복 탈의실 — 벽에 줄지어 걸린 방진복, 벤치를 넘으면 청정 구역. 에어 샤워에서 먼지를 터는 작업자와, 넘어오기 전 쪽에서 입고 온 옷을 에어드레서에 거는 직원
  r.zone('clean');r.f('mf-clean-zone',3.4,1.5);
  r.zone('suits');r.f('mf-suit-rail',1.35,.34,0);
  r.zone('shower');const s=r.f('mf-air-shower',5.7,.65,0);r.ride(s,'ride-bars','cleanroom');
  r.zone('screens');r.row(['signage'],'left',1.4,2.8,{y:1.6,max:1});
  r.zone('bench');const b=r.f('mf-gown-bench',4.1,3.35,0);r.sit(b,'sit-view','cleanroom',{dx:-.5});
  r.zone('wash');const l=r.line('left',3.06,[{p:'airdresser'},.02,{p:'washer'},.02,'locker']);if(l.names.airdresser)r.front(l.names.airdresser,'stand-hang','crew',{});if(l.names.washer)r.front(l.names.washer,'squat-load','crew',{});
 },
 'maintenance-shop':r=>{
  // 설비 보전실 — 공구 벽 앞 바이스 작업대에서 전동기를 고치는 정비사, 호이스트로 들어 올린 감속기를 태블릿 도면과 견주는 기사, 고칠 펌프의 이력표를 찍는 기사
  r.zone('bench');r.pin('mf-tool-wall','back',1.75,1.08);const b=r.f('mf-motor-bench',1.75,.6,0);r.on(b,['monitor'],.72,-.16);if(b)r.stand(b,.95,1.46,180,'stand-both-mid','mechanic');
  r.zone('bins');r.f('mf-parts-bins',4.35,.2,0);r.zone('rack');r.f('rack-light',5.9,.34,0,{quiet:true});
  r.zone('hoist');const h=r.f('mf-gantry-hoist',4.7,2.9,0);if(h)r.stand(h,4.6,4.05,180,'stand-tablet','technician');
  r.zone('cart');r.f('tool-cart',2.15,3.1,0);r.zone('pump');const m=r.f('mf-pump-pallet',.95,4.75,0);if(m)r.stand(m,2.05,4.85,95,'stand-scan','technician');
 },
 'worker-lounge':r=>{
  // 근로자 휴게실 — 안마 의자에 기대어 쉬는 작업복 차림의 직원, 자판기와 개인 락커, 벗어 둔 안전모. 벽 TV 를 보며 커피를 마신다
  const t=(r.zone('tv'),r.wall(['tv'],'left',3.4,{y:1.45}));
  r.zone('massage');const a=r.f('mf-massage-chair',.85,.75,0),b=r.f('mf-massage-chair-b',2.05,.75,0);r.sit(a,'lounge-rest','crew');r.sit(b,'lounge-rest','crew');r.pin('helmet-rack','back',1.45,1.55,{quiet:true});
  r.zone('vendor');r.f('mf-drinks-vendor',3.4,.45,0);r.zone('lockers');r.line('back',4.15,['locker']);
  r.zone('pantry');const w=r.f('worktop-60',5.85,.36,0),q=r.on(w,['water'],0,0);r.p(['minifridge'],6.45,.3,0);if(q)r.front(q,'stand-fill','crew');
  r.zone('table');const g=r.table('table',3.3,3.75,'industrial-chair',{n:2,e:1,west:1,activity:'dine'});r.prop('mf-helmet',g.table,-.75,.1);r.prop('mf-helmet',g.table,-.4,-.25);r.prop('cup-paper',g.table,.85,.15);r.prop('cup-paper',g.table,.1,.2);r.sit(g.e[0],'sit-drink','crew',{uses:t?[t.id]:[]});
  r.zone('air');r.p(['floorac'],.25,5.2,270);r.p(['purifier'],.25,2.1,270);
 },
 'safety-training':r=>{
  // 안전체험장 — 안전대에 매달려 추락을 겪어 보는 작업자, 가상 현실로 사고를 겪는 작업자, 심폐소생술을 익히는 작업자
  r.zone('fall');const f=r.f('mf-fall-frame',1.75,1.1,0);r.sit(f,'sit-cheer','worker');
  r.zone('board');r.wall(['board'],'back',5.2,{y:1.5});r.zone('xr');const x=r.f('rug-circle',5.0,2.5);if(x)r.stand(x,5.0,2.5,335,'stand-xr','worker');
  r.zone('screens');r.row(['signage'],'back',2.85,4.15,{y:1.5,max:1});
  r.zone('cpr');const c=r.f('mf-cpr-mat',1.65,4.35,0);if(c)r.stand(c,1.55,3.72,0,'squat-load','worker');
  r.zone('fire');r.f('mf-extinguishers',5.5,4.6,0);
 },
 // ── 물류센터 ──
 'parcel-sorter':r=>{
  // 자동 분류장 — 트랙을 도는 택배가 색색의 슈트로 떨어진다. 슈트 끝에서 송장을 찍는 작업자와 행선지 포대 옆에서 배차를 확인하는 기사
  r.zone('screens');r.row(['signage'],'left',2.9,4.4,{y:1.62,max:1});
  r.zone('sorter');const m=r.f('mf-sorter-loop',3.5,1.8,0);if(m)r.stand(m,2.55,3.86,180,'stand-scan','worker');
  r.zone('bags');r.f('mf-parcel-bag',.75,4.75,0);r.f('mf-parcel-bag-green',1.5,4.75,0);r.zone('out');const b=r.f('mf-parcel-bag-green',5.6,4.75,0);r.f('mf-parcel-bag',6.35,4.75,0);if(b)r.stand(b,4.8,4.85,285,'stand-phone','courier');
  hands(r,['phone','phone'],[3.4,4.35],[3.4,4.2],[2.4,5.3]);
 },
 'packing-station':r=>{
  // 포장 · 검수대 — 열린 상자에 물건을 담고 저울 · 테이프로 마감해 벨트로 보낸다. 검수자는 태블릿으로 상자를 확인한다
  r.zone('bench-a');const a=r.f('mf-pack-bench',1.15,.5,0),m=r.on(a,['monitor'],.58,-.12);if(a)r.stand(a,1.05,1.36,180,'stand-both-mid','worker',{uses:m?[m.id]:[]});
  r.zone('bench-b');const b=r.f('mf-pack-bench',3.45,.5,0),t=r.on(b,['tablet'],.68,-.1);r.on(b,['mobileacc'],.68,.16,{quiet:true});if(b)r.stand(b,3.35,1.36,180,'stand-touch-low','worker',{uses:t?[t.id]:[]});
  r.zone('cartons');r.f('mf-carton-rack',5.7,.36,0);
  r.zone('line');const l=r.f('mf-pack-line',2.9,3.35,0);if(l)r.stand(l,3.3,4.15,180,'stand-scan','inspector');
  r.zone('cage');r.f('roll-cage',5.95,3.4,0);r.f('roll-cage',5.95,4.3,0,{quiet:true});
 },
 'amr-zone':r=>{
  // 물류 로봇 구역 — 격자 길 위에서 납작한 주황 로봇이 선반을 들고 다닌다. 노란 선 밖에서 상자를 꺼내 담는 작업자
  r.zone('screens');r.tile(['videowall'],'back',5.4,2,2,{y:1.62});
  r.zone('robots');r.f('mf-amr-floor',3.4,2.15);for(const [x,z,id]of [[.9,.9,'mf-pod-shelf'],[2.15,.9,'mf-pod-shelf'],[3.4,.9,'mf-amr-pod-b'],[2.15,3.4,'mf-amr-pod'],[4.65,2.15,'mf-amr-pod-b']])r.f(id,x,z,0);r.f('mf-amr',3.4,3.4,270);r.f('mf-amr',5.9,3.0,0);
  r.zone('pick');const p=r.f('mf-pick-station',.35,4.75,270);if(p)r.stand(p,1.12,4.7,90,'stand-both-mid','worker');
  r.zone('check');const c=r.f('mf-amr-charger',6.3,4.95,0,{quiet:true});if(c)r.stand(c,5.2,4.75,195,'stand-tablet','technician');
 },
 // ── 건설 현장 ──
 'site-office':r=>{
  // 현장사무소 — 청사진을 붙인 벽 앞에서 공사 중인 건물 모형을 두고 이야기하는 감독과 작업반장, 도면 화면을 보는 공무 담당
  r.zone('drawings');r.pin('mf-drawing-wall','back',1.75,1.0);r.f('mf-drawing-rolls',3.55,.3,0,{quiet:true});
  r.zone('board');r.wall(['board'],'back',4.95,{y:1.5});
  r.zone('model');const m=r.f('mf-site-model',4.2,3.45,0);if(m){r.stand(m,3.0,3.35,285,'stand-talk','worker');r.stand(m,5.45,3.25,80,'stand-tablet','inspector');}
  r.zone('desk-a');const a=r.desk('desk-office',.42,1.75,'office-mesh','left');if(a){const s=r.screen(a,['monitor']);r.sit(a.chair,'sit-mouse','office',{uses:s?[s.id]:[]});}
  r.zone('desk-b');const c=r.desk('desk-office',.42,3.95,'office-mesh','left');if(c){r.screen(c,['monitor'],-.2);r.on(c.desk,['laptop'],.45,.05,{state:'open',quiet:true});r.prop('mf-helmet-white',c.desk,-.58,.18);}
  r.zone('gear');r.pin('mf-site-window','left',4.45,1.28);r.pin('helmet-rack','left',2.55,1.4,{quiet:true});
  r.zone('print');printer(r,6.35,.45);r.zone('air');r.p(['floorac'],.2,.5,270);
 },
 'construction-site':r=>{
  // 시공 현장 — 비계를 두른 골조와 크레인에 매달린 형강. 엮어 둔 철근을 휴대폰으로 찍는 작업자, 측량기 옆에서 태블릿을 보는 감독
  r.zone('frame');const f=r.f('mf-scaffold',2.3,1.3,0);if(f)r.stand(f,4.05,2.95,150,'stand-watch','worker');
  r.zone('crane');r.f('mf-crane-load',5.75,1.65,75,{mount:'ceiling',e:1.36});r.zone('cones');r.f('safety-cone',4.95,3.1);r.f('safety-cone',6.45,3.1);
  r.zone('rebar');const b=r.f('mf-rebar-cage',1.75,4.05,0);if(b)r.stand(b,2.2,3.2,15,'stand-photo','worker');r.f('mf-rebar-bundle',1.4,5.2,0);
  r.zone('survey');const t=r.f('mf-total-station',5.75,4.35,0);if(t)r.stand(t,5.0,4.6,200,'stand-tablet','inspector');
  hands(r,['phone','tablet','watch'],[3.5,4.3],[6.4,5.3],[.4,5.4]);
 },
 'site-gate':r=>{
  // 출입 안전게이트 — 트럭은 세륜장을 지나 나가고, 사람은 회전 게이트로 들어와 보호구 거울 앞에 선다
  r.zone('gate');const p=r.f('mf-site-portal',4.98,.3,0);r.mountOn(p,['outled'],{cols:4,rows:1,e:1.98,dz:.09});
  r.zone('wash');r.f('mf-wash-floor',5.15,3.15);const k=r.f('mf-dump-truck',5.15,3.1,0);r.f('mf-wash-side',6.45,3.0,180);if(k)r.stand(k,3.25,4.3,275,'stand-spray','worker');
  r.zone('walk');const g=r.f('mf-gate-turnstile',2.2,.85,0);r.f('mf-site-fence',.71,.42,0);if(g)r.stand(g,2.3,2.15,10,'stand-tablet','security');
  r.zone('mirror');const m=r.f('mf-ppe-mirror',.36,2.35,270);if(m)r.stand(m,1.45,2.6,90,'stand-look','worker');
  r.zone('sign');r.post(['outsign'],1.1,4.6,0,{zone:'sign'});
 },
 // ── 스마트팜 ──
 greenhouse:r=>{
  // 온실 재배동 — 유리 지붕 틀 아래 토마토 줄이 나란하다. 잘 익은 송이를 따는 농부와 생육을 태블릿에 적는 농부
  r.zone('glass');r.pin('mf-glass-wall','back',3.4,0);r.pin('mf-glass-side','left',2.88,0);r.f('mf-glass-roof',3.4,2.85,0,{mount:'ceiling',e:2.395});for(const z of [.25,2.0,3.7,5.5])r.f('mf-glass-post',6.7,z);r.wall(['ventilation'],'back',4.75,{y:2.0,gap:.1});
  for(const [i,x]of [.75,2.35,3.95,5.55].entries()){r.zone('row-'+i);const o=r.f(i%2?'mf-tomato-row-b':'mf-tomato-row',x,1.98,0);if(o&&i===1)r.stand(o,2.4,4.05,180,'stand-both-mid','farmer');if(o&&i===2)r.stand(o,4.55,4.05,165,'stand-tablet','farmer');}
  r.zone('row-1');r.f('mf-harvest-cart',1.35,4.75,0);r.zone('nutrient');const n=r.f('mf-nutrient-tank',5.4,5.0,0);if(n)r.stand(n,4.25,5.1,255,'stand-phone','farmer');
  hands(r,['phone','tablet'],[.4,5.3],[3.0,4.3],[6.3,4.0]);
 },
 'vertical-farm':r=>{
  // 수직농장 — 분홍 재배등 아래 상추가 층층이 자란다. 위생복 차림으로 상추를 상자에 담는 작업자와 생육을 태블릿에 적는 연구원
  r.zone('rack-a');const a=r.f('mf-farm-rack',1.24,.38,0);r.f('mf-farm-rack',3.64,.38,0);if(a)r.stand(a,3.3,1.55,185,'stand-tablet','researcher');
  r.zone('rack-b');r.f('mf-farm-rack',.38,2.95,270);
  r.zone('nutrient');r.f('mf-nutrient-tank',6.01,.75,0);
  r.zone('table');const t=r.f('bench-steel',4.5,3.7,0);r.on(t,['monitor'],.5,-.12);r.prop('mf-lettuce-crate',t,-.5,.05);if(t)r.stand(t,4.05,2.97,0,'stand-both-mid','cleanroom');r.zone('seedling');r.f('mf-seedling-bed',1.55,5.2,0);
 },
 'fruit-packing':r=>{
  // 농산물 선별 · 포장장 — 귤이 카메라 함을 지나 크기별로 갈라진다. 흠과를 골라내는 농부와 출하 수량을 적는 농부
  r.zone('screens');r.row(['signage'],'back',2.2,3.6,{y:1.75,max:1});
  r.zone('sorter');const s=r.f('mf-fruit-sorter',2.75,2.35,0);if(s)r.stand(s,3.9,1.5,0,'stand-both-mid','farmer');
  r.zone('in');r.f('mf-crate-pallet',.85,.75,0);r.zone('out');r.f('mf-crate-pallet',5.92,2.2,0);
  r.zone('boxes');const b=r.f('mf-fruit-boxes',5.6,4.55,0);r.f('mf-fruit-boxes',1.6,4.6,0);if(b)r.stand(b,4.6,4.5,270,'stand-tablet','farmer');
 },
 // ── 조선 · 제철 ──
 'ship-block':r=>{
  // 선체 블록 작업장 — 받침목 위의 뱃머리 블록에서 불꽃을 튀기며 용접한다. 잘린 면의 늑골을 태블릿 도면과 견주는 검사원
  r.zone('hull');const h=r.f('mf-hull-block',2.62,1.52,0);if(h){r.stand(h,3.55,3.22,180,'stand-both-mid','technician');r.stand(h,5.55,2.6,75,'stand-tablet','inspector');}
  r.f('mf-welder-set',4.5,3.55,0);
  r.zone('propeller');r.f('mf-propeller',6.3,1.1,270);
  r.zone('bench');const t=r.f('table-workbench',1.35,4.3,0);r.on(t,['phone'],.35,.1);r.prop('book-open',t,-.35,.05);r.prop('mf-helmet',t,-.7,-.1);if(t)r.stand(t,2.55,4.35,60,'stand-watch','worker');r.zone('drum');r.f('cable-drum',5.9,4.6,0);
 },
 'steel-yard':r=>{
  // 제철 설비 현장 — 크레인이 쇳물 래들을 나르고 달아오른 강판이 롤러를 지난다. 코일 표를 찍는 작업자와 열을 살피는 작업자
  r.zone('crane');r.f('mf-crane-leg',.2,1.2);r.f('mf-crane-leg',6.62,1.2);r.f('mf-crane-beam',3.4,1.2,0,{mount:'ceiling',e:2.74});r.f('mf-ladle',1.75,1.2,0,{mount:'ceiling',e:.62});
  const c=r.f('mf-steel-coils',4.75,.72,0);if(c)r.stand(c,4.6,1.85,185,'stand-scan','worker');
  r.zone('slab');const s=r.f('mf-hot-slab',2.2,3.6,0);if(s)r.stand(s,1.6,4.85,190,'stand-watch','technician');
  r.zone('yard');const k=r.f('barricade-a',5.4,3.6);if(k)r.stand(k,5.2,4.5,200,'stand-call','technician');
  hands(r,['phone','phone','watch'],[4.4,3.2],[3.0,5.2],[6.4,5.3]);
 },
};
export const CAST={
 'robot-cell':[2,'technician stand-touch-mid','technician stand-tablet'],'car-assembly':[3,'crew stand-both-mid','crew stand-scan','crew stand-watch'],'food-line':[3,'baker stand-both-mid','baker stand-both-mid','baker stand-tablet'],
 'aseptic-filling':[2,'cleanroom stand-both-mid','cleanroom stand-touch-low'],'bio-lab':[2,'researcher stand-tablet','researcher sit-type'],
 'gowning-room':[3,'ride-bars','crew stand-hang','sit-view'],'maintenance-shop':[3,'mechanic stand-both-mid','technician stand-tablet','technician stand-scan'],'worker-lounge':[3,'lounge-rest','crew stand-fill','crew sit-drink'],'safety-training':[3,'worker sit-cheer','worker stand-xr','worker squat-load'],
 'parcel-sorter':[2,'worker stand-scan','courier stand-phone'],'packing-station':[3,'worker stand-both-mid','worker stand-touch-low','inspector'],'amr-zone':[2,'worker stand-both-mid','technician'],
 'site-office':[3,'inspector stand-tablet','worker stand-talk','sit-mouse'],'construction-site':[3,'worker stand-photo','inspector stand-tablet','worker stand-watch'],'site-gate':[3,'security','worker stand-look','worker stand-spray'],
 greenhouse:[3,'farmer stand-both-mid','farmer stand-tablet','farmer stand-phone'],'vertical-farm':[2,'cleanroom','researcher'],'fruit-packing':[2,'farmer stand-both-mid','farmer stand-tablet'],
 'ship-block':[3,'technician stand-both-mid','inspector','worker stand-watch'],'steel-yard':[3,'worker stand-scan','technician stand-watch','technician stand-call'],
};
export const INTERIORS={
 'robot-cell':{wall:['stripe','#d9e0e5'],floor:['epoxy','#a9b7c3']},
 'car-assembly':{wall:['panel','#eef0ec'],floor:['epoxy','#c3cac6'],dado:['panel','#8fa9c0',1]},
 'food-line':{wall:['subway','#f1f3ef'],floor:['tile-small','#cfd9cd']},
 'aseptic-filling':{wall:['tile','#e2ecf2'],floor:['raised','#d3dde3']},
 'bio-lab':{wall:['paint','#cfe3da'],floor:['terrazzo','#dfe3df']},
 'gowning-room':{wall:['tile','#e2ebef'],floor:['tile-small','#d5dcdf']},
 'maintenance-shop':{wall:['concrete','#cfd0ca'],floor:['concrete','#b7bab6'],dado:['paint','#7f97a6',1]},
 'worker-lounge':{wall:['paint','#efe2c8'],floor:['vinyl','#dccfb8'],dado:['wood','#c2a37c',.9]},
 'safety-training':{wall:['paint','#f2e9c9'],floor:['rubber','#b9c2bf'],accent:['stripe','#ead9a2']},
 'parcel-sorter':{wall:['panel','#e6e8e2'],floor:['concrete','#c3c1b8'],dado:['paint','#cf9f80',1]},
 'packing-station':{wall:['paint','#dfe7ea'],floor:['rubber','#c3c9c2']},
 'amr-zone':{wall:['stripe','#cfdbe4'],floor:['epoxy','#c6cdd0'],dado:['panel','#7f9ab3',1]},
 'site-office':{wall:['panel','#e9e6dc'],floor:['vinyl','#cfcabd'],accent:['paint','#c3d3dd']},
 'construction-site':{wall:null,floor:['concrete','#bdb8ac']},'site-gate':{wall:null,floor:['asphalt','#a9aba9']},
 greenhouse:{wall:['panel','#e3eee6'],floor:['paver','#d9d8cb']},
 'vertical-farm':{wall:['tile','#eceff0'],floor:['epoxy','#cdd3d6']},
 'fruit-packing':{wall:['paint','#e6ead3'],floor:['concrete','#cbc6b8'],dado:['paint','#9dbb8a',1]},
 'ship-block':{wall:null,floor:['concrete','#b3b7b5']},'steel-yard':{wall:null,floor:['asphalt','#9c9a96']},
};
export const SCREENS={status:'robot-cell car-assembly food-line parcel-sorter fruit-packing','status+notice':'site-gate',notice:'gowning-room','exercise+notice':'safety-training',monitor:'amr-zone',guide:'site-office'};
export const DESKS={record:'bio-lab aseptic-filling vertical-farm',status:'packing-station',cad:'site-office maintenance-shop'};
export const ACTORS={'stand-tablet':'baker farmer*2','stand-phone':'farmer*2','stand-look':'worker','ride-bars':'cleanroom','stand-hang':'crew','stand-both-mid':'mechanic technician','sit-view':'cleanroom','lounge-rest':'crew*2','sit-cheer':'worker','squat-load':'worker'};
