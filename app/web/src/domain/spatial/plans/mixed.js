// 여러 분야에 하나씩 있는 공간 — 비슷한 방의 설계를 빌려 쓰면 그 일이 보이지 않아 따로 짠 여덟 곳
import {printer,workDesks} from './blocks.js';
export const PLANS={
 'print-shop':r=>{
  // 무인 출력 매장 — 요금판 아래 늘어선 복합기, 파일을 여는 PC 자리, 재단 · 제본 작업대와 용지 선반. 계산은 키오스크로
  const {w,d}=r;r.atLeast('printer',3);r.zone('print');r.pin('print-price-board','back',2.0,1.42);const p=[.8,2.0,3.2].map(x=>printer(r,x,.4,0)).filter(Boolean);if(p[0])r.front(p[0],'stand-paper','student',{dist:.62});if(p[2])r.front(p[2],'stand-touch-low','customer',{dist:.62});
  r.zone('pay');const k=r.f('kiosk-stand',4.55,.45),t=r.on(k,['kiosk'],0,0);if(t)r.front(t,'stand-pay','customer');
  r.zone('paper');r.f('print-paper-shelf',5.95,.26);
  r.zone('pc');for(const [i,z]of [2.35,3.75].entries()){const s=r.desk('desk-compact',.36,z,'library-chair','left');if(!s)continue;s.monitor=r.screen(s,['monitor','allinone']);if(!i)r.sit(s.chair,'sit-mouse','student',{uses:s.monitor?[s.monitor.id]:[]});}
  r.zone('finish');const b=r.f('print-finishing-bench',4.3,3.35);r.stand(b,4.0,2.62,0,'stand-both-mid','customer');r.zone('bin');r.f('sorting-bins',w-.65,d-.35,180,{quiet:true});
 },
 'noc-room':r=>{
  // 네트워크 관제센터 — 거점을 잇는 망 구성 화면과 왼쪽 벽을 채운 통신 장비 랙. 교대 책임자가 태블릿으로 장애를 짚는다
  r.zone('racks');r.f('dc-rack-row',.54,2.95,270);r.zone('screens');const a=r.entryOf('videowall')?.asset.size,wall=a?r.tile(['videowall'],'back',1.4+Math.min(3,Math.floor(3.8/a[0]))*a[0]/2,Math.min(3,Math.floor(3.8/a[0])),2,{y:1.55}):r.row(['tv'],'back',1.4,5.0,{y:1.6})[0];r.row(['signage'],'back',5.1,6.75,{y:1.55,max:1});
  r.zone('desk');const c=[2.55,3.95,5.35].map(x=>r.desk('desk-console',x,2.15,'office-mesh','back')).filter(Boolean);for(const s of c)s.monitor=r.screen(s,['monitor']);r.sit(c[0]?.chair,'sit-type','operator',{uses:c[0]?.monitor?[c[0].monitor.id]:[]});r.sit(c[2]?.chair,'sit-call','operator');
  r.zone('lead');const t=r.f('table-bar-high',4.9,4.45);r.on(t,['laptop'],-.25,0,{state:'open',quiet:true});if(t)r.stand(t,3.75,4.35,200,'stand-tablet','operator',{uses:wall?[wall.id]:[]});
 },
 'checkup-front':r=>{
  // 건강검진센터 접수 — 검진 순서판 아래에서 간호사가 맞이하고, 온 사람은 태블릿으로 문진표를 쓴 뒤 검진복을 받아 간다
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',.35,2.1,{y:1.6,max:1});r.zone('desk');r.pin('checkup-course-board','back',4.7,1.42);const c=r.f('reception',4.7,1.8);r.on(c,['monitor'],.55,-.08,{rot:180,quiet:true});r.prop('nameplate',c,.62,.1);r.prop('paper-tray',c,.15,-.08);if(c){r.stand(c,4.35,1.05,0,'stand-greet','nurse');r.front(c,'stand-talk','customer',{tx:-.2,dist:.6});}
  r.zone('gown');const g=r.f('gown-shelf',.24,1.75,270);if(g)r.stand(g,1.15,1.6,90,'stand-both-mid','shopper');r.zone('kiosk');const k=r.f('kiosk-stand',.45,3.55,270),t=r.on(k,['kiosk'],0,0);if(t)r.front(t,'stand-touch-high','customer');
  r.zone('form');r.atLeast('tablet',2);const q=r.table('table-huddle',3.15,3.85,'medical-visitor',{e:1,west:1,activity:'collaborate'});const a=r.on(q.table,['tablet'],.3,0,{rot:90,quiet:true}),b=r.on(q.table,['tablet'],-.3,0,{rot:270,quiet:true});r.sit(q.e[0],'sit-tablet','senior',{uses:a?[a.id]:[]});r.sit(q.w[0],'sit-tablet','customer',{uses:b?[b.id]:[]});
  r.zone('sofa');r.f('bench-upholstered',5.75,3.9,90,{quiet:true});r.zone('plant');r.f('plant',w-.4,d-.45,0,{quiet:true});r.zone('air');r.p('purifier',.26,4.95,0);
 },
 'dental-front':r=>{
  // 치과 접수 · 대기실 — 어금니 간판 아래의 접수대, 큰 치아 모형, 아이와 함께 차례를 기다리는 엄마
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',.4,2.6,{y:1.65,max:2,space:.2});
  r.zone('desk');r.pin('tooth-sign','back',4.75,1.35);const c=r.f('reception',4.75,1.8);r.on(c,['monitor'],-.75,-.1,{rot:180,quiet:true});r.on(c,['tablet'],.35,-.05,{rot:180,quiet:true});if(c){r.stand(c,4.4,1.05,0,'stand-greet','receptionist');r.front(c,'stand-talk','customer',{tx:.35,dist:.6});}
  r.zone('tooth');r.f('tooth-model',2.65,1.75);
  r.zone('sofa');const s=r.f('sofa',2.0,3.95,180);r.f('table-side',3.3,3.95,0,{quiet:true});r.sit(s,'lounge-phone','mother',{dx:.45});
  r.zone('kids');const t=r.table('table-kids-round',5.5,4.35,'kids-chair',{n:1,west:1});r.sit(t.n[0],'sit-draw','child',{scale:.68});r.f('shelf-kids',w-.3,3.25,90,{quiet:true});
  r.zone('water');if(r.has('water')){const l=r.line('left',1.2,[{f:'worktop-60',as:'top'}]);r.on(l.names.top,['water'],0,0);}r.zone('air');r.p('purifier',.24,4.7,270);void d;
 },
 'checkup-locker':r=>{
  // 검진 탈의실 — 검진복과 슬리퍼가 쌓인 선반, 커튼을 친 탈의 칸, 겉옷을 거는 의류 관리기
  const {w,d}=r;r.zone('gowns');const g=r.line('back',.25,['gown-shelf',.05,'locker-changing','locker-changing']);const b=r.f('gym-bench',2.75,1.65);r.sit(b,'sit-phone','patient',{dx:-.35});if(g.items[0])r.stand(g.items[0],.95,1.15,180,'stand-both-mid','patient');
  r.zone('care');const c=r.line('back',g.end+.45,[{p:'airdresser'}]);if(c.names.airdresser){r.front(c.names.airdresser,'stand-hang','customer');r.pin('shirt-hook','back',c.end+.36,.75,{quiet:true});}
  r.zone('booths');const a=r.f('fitting-booth',.75,3.1,270);r.f('fitting-booth',.75,4.45,270,{quiet:true});void a;
  r.zone('return');r.f('gown-return-bin',2.05,4.95,0);r.zone('screens');r.row(['signage','tv'],'left',1.05,2.2,{y:1.7,max:1});r.zone('air');r.p('purifier',w-.25,2.2,0,{alt:[[w-.25,3.0,90]]});void d;
 },
 'newborn-laundry':r=>{
  // 신생아 세탁실 — 배냇저고리를 넌 건조대와 신생아 바구니, 작은 옷을 개는 간호사
  const {w,d}=r;r.atLeast('washer',2);r.zone('wash');const n=Math.min(3,Math.max(2,r.count('washer'))),l=r.line('back',.2,[...Array.from({length:n},(_,i)=>({p:'washer',as:'w'+i})),.05,{f:'worktop-120',as:'top'}]);r.prop('towels-folded',l.names.top,-.3,0);r.prop('towels-folded',l.names.top,.1,.02);if(l.items[0])r.front(l.items[0],'squat-load','nurse');
  r.zone('care');const c=r.line('back',l.end+.5,[{p:'airdresser'},'towel-shelf']);void c;
  r.zone('line');r.f('baby-clothesline',1.6,3.35);
  r.zone('fold');const t=r.f('laundry-worktop',4.6,3.05);r.prop('towels-folded',t,-.45,.02);r.prop('towels-folded',t,.45,.02);if(t)r.stand(t,4.45,3.7,180,'stand-fold','caregiver');r.f('bassinet',5.95,3.15,0,{quiet:true});r.f('laundry-basket-filled',3.4,3.3,0,{decor:true,quiet:true});
  r.zone('cart');r.f('housekeeping-cart',5.6,4.9,0,{quiet:true});void w;void d;
 },
 'service-wait':r=>{
  // 정비 고객 대기실 — 유리창 너머로 리프트에 오른 내 차가 보이고, 안락의자에서 태블릿으로 진행을 확인한다
  const {w,d}=r;r.zone('window');const g=r.pin('workshop-window','back',2.55,.08);
  r.zone('seats');const cs=[1.35,2.4,3.45].map(x=>r.f('vip-lounge-chair',x,2.55,180));r.f('table-side',1.88,2.45,0,{quiet:true});r.sit(cs[0],'lounge-tablet','customer',{uses:[]});r.sit(cs[2],'lounge-phone','shopper');if(g)r.stand(g,4.35,1.35,190,'stand-tablet-show','mechanic',{device:'own'});
  r.zone('tv');r.row(['tv','signage'],'left',2.3,4.3,{y:1.6,max:1});
  r.zone('bar');const l=r.line('back',5.35,[{f:'worktop-120',as:'top'}]);r.on(l.names.top,['water'],.35,0);r.prop('coffee-auto',l.names.top,-.3,-.02);r.prop('cup-paper',l.names.top,.05,.1);
  r.zone('closet');const c=r.line('left',.35,[{p:'airdresser'}]);if(c.names.airdresser)r.pin('shirt-hook','left',1.35,.75,{quiet:true});
  r.zone('desk');const k=r.f('desk-reception-small',5.4,3.55);r.prop('catalog-paper',k,.35,.05);if(k){r.stand(k,5.35,2.85,0,'stand-greet','receptionist');r.front(k,'stand-talk','customer',{dist:.55});}
  r.zone('sofa');const s=r.f('sofa',1.6,d-.75,180);r.sit(s,'lounge-phone','customer',{dx:.45});r.zone('air');r.p('purifier',w-.25,4.75,0);void d;
 },
 'crew-briefing':r=>{
  // 운항 승무원 브리핑실 — 세계 항로 지도와 기상 화면 앞에서 기장이 오늘 비행을 설명한다
  const {w,d}=r;r.zone('screens');r.pin('route-map','back',1.75,.95);const b=r.wall(['board','signage','tv'],'back',4.75,{y:1.5});
  r.zone('table');const t=r.table('table',3.4,3.1,'meeting-sled',{n:2,s:3,e:1,activity:'collaborate'});r.on(t.table,['monitor'],1.05,-.1,{rot:0,quiet:true});r.on(t.table,['tablet'],-.4,.22,{quiet:true});r.prop('book-open',t.table,.35,.2);r.prop('cup-paper',t.table,-.9,.1);
  r.sit(t.s[0],'sit-tablet','pilot');r.sit(t.s[1],'sit-listen','cabincrew');r.sit(t.n[0],'sit-listen','cabincrew');r.sit(t.s[2],'sit-view','cabincrew',{uses:b?[b.id]:[]});if(b)r.stand(b,3.35,1.15,320,'stand-point','pilot',{uses:[b.id]});
  r.zone('bags');r.f('suitcase-pair',.75,3.2,90,{decor:true});r.f('suitcase-pair',.75,4.3,90,{decor:true,quiet:true});r.zone('files');r.f('cabinet-office-low',w-.25,2.0,90,{quiet:true});r.zone('coat');r.f('coat-stand-worn',.45,1.6,0,{quiet:true});void d;
 },
 'kitchen-zone':r=>{
  // 주방가전 체험존 — 붙박이 주방처럼 이어 붙인 가전, 아일랜드에서 직접 끓여 보는 손님과 상담 직원
  const {w,d}=r;r.atLeast('fridge',4);r.zone('row');for(const x of [.72,2.55])r.f('shop-price-stand',x,1.28,0); // 값표를 세워 둔 매장 — 집이나 요리 교실이 아니다
  const l=r.line('back',.25,[{p:'fridge',as:'f0'},{p:'fridge',as:'f1'},{f:'worktop-sink',as:'sink'},{p:'dishwasher'},{f:'worktop-120',as:'top'}]);if(l.names.f0)r.front(l.names.f0,'stand-door','customer');r.prop('cup-mug',l.names.top,-.3,.05);r.prop('dish-dinner',l.names.top,.1,.05);for(const k of ['sink','top'])if(l.names[k])r.f('wall-cabinet',r.local(l.names[k]).x,.18,0,{mount:'wall',e:1.52,quiet:true});
  r.zone('island');const is=r.f('island-stone',2.6,2.95),cook=r.on(is,['induction'],-.5,-.05,{rot:180});r.prop('food-stew-pot',is,.15,.1);r.prop('food-produce-basket',is,.7,.05);if(cook)r.front(cook,'stand-cook','customer');if(is)r.stand(is,3.35,3.85,180,'stand-tablet-show','retailer',{device:'own'});
  r.zone('sign');r.f('roll-banner-blue',w-.75,.55,0,{quiet:true});r.zone('desk');const c=r.f('desk-reception-small',5.5,3.55);r.on(c,['tablet'],-.2,-.05,{rot:180});r.prop('catalog-paper',c,.4,.05);if(c){r.stand(c,5.45,2.85,0,'stand-greet','retailer');r.front(c,'stand-talk','shopper',{dist:.55});}
  r.zone('row2');r.line('left',2.1,[{p:'fridge'},.12,{p:'fridge'}]);r.f('shop-price-stand',1.2,4.25,270);void d;
 },
 'agent-branch':r=>{
  // 보험 설계사 영업지점 — 목표 현황판 앞의 아침 조회, 상품 안내서 스탠드와 마주 붙인 책상
  const {w,d}=r;r.zone('chart');const g=r.pin('sales-chart','back',2.75,.95);if(g)r.stand(g,1.5,1.05,20,'stand-point','office');r.zone('emblem');r.pin('insure-umbrella','left',3.3,.5); // 우산 아래 가족과 집 — 벽만 보아도 보험사다
 
  const sets=workDesks(r,{seats:4,mode:'island',z0:3.05,x0:1.0});for(const [i,f]of [[0,'laptop'],[1,'laptop'],[2,'tablet']]){const s=sets[i];if(!s)continue;const o=r.on(s.desk,[f],f==='tablet'?-.45:-.47,.02,{state:'open',quiet:true});s.own=o;}
  if(sets[2])r.sit(sets[2].chair,'sit-listen','office');if(sets[3])r.sit(sets[3].chair,'sit-call','office');if(sets[0])r.sit(sets[0].chair,'sit-type','office',{uses:sets[0].monitor?[sets[0].monitor.id]:[]});
  r.zone('print');const p=r.entryOf('printer')?.asset.size[1]>=.75?r.p('printer',w-.45,.4,0):r.on(r.f('worktop-60',w-.45,.36),['printer'],0,0);if(p)r.front(p,'stand-paper','office',{dist:.62});
  r.zone('brochure');r.f('brochure-rack',4.75,.35);r.zone('visit');const t=r.table('table-cafe-round',5.55,3.6,'visitor-cantilever',{n:1,s:1});r.prop('catalog-paper',t.table);r.sit(t.n[0],'sit-tablet-show','office');r.sit(t.s[0],'sit-listen','customer');r.zone('plant');r.f('plant',.45,d-.5,0,{quiet:true});
 },
 'home-office':r=>{
  // 알파룸 · 홈오피스 — 집 안 작은 방의 책상에서 화상으로 일하는 사람, 책장과 고양이
  const {w,d}=r;r.zone('desk');const s=r.desk('desk-office',1.9,.42,'office-mesh','back'),m=r.screen(s,['monitor']);const lap=r.on(s?.desk,['laptop'],-.47,.05,{state:'open',quiet:true});r.prop('plant-succulent',s?.desk,.62,-.12);r.prop('cup-mug',s?.desk,.5,.14);r.sit(s?.chair,'sit-type','customer',{uses:[m,lap].filter(Boolean).map(o=>o.id)});r.f('mat-chair',1.9,1.25,0,{quiet:true});
  r.zone('books');r.line('back',3.15,['bookshelf-filled','bookshelf-filled']);r.zone('hobby');r.f('guitar-stand',6.1,.4,-10,{quiet:true});
  r.zone('read');r.f('rug-round',4.75,3.35,0,{quiet:true});const c=r.f('sofa-single',4.95,3.35,75);r.f('floorlamp',5.85,2.65,0,{quiet:true});r.f('table-side',4.85,4.25,0,{quiet:true});r.f('cat-sitting',3.95,3.75,40,{quiet:true});r.sit(c,'lounge-tablet','customer');
  r.zone('day');r.f('bed-day',.55,3.75,0,{quiet:true});r.zone('air');r.p('purifier',w-.25,4.9,0);r.zone('plant');r.f('plant-tall',.45,2.1,0,{quiet:true});void d;
 },
};
export const CAST={
 'print-shop':[3,'stand-paper','stand-both-mid','sit-mouse'],'noc-room':[3,'sit-type','stand-tablet','sit-call'],'checkup-front':[3,'nurse','senior','stand-touch-high'],
 'dental-front':[3,'receptionist','stand-talk','child'],'checkup-locker':[2,'patient sit-phone','stand-hang'],'newborn-laundry':[2,'stand-fold','squat-load'],'service-wait':[3,'lounge-tablet','mechanic','receptionist'],
 'crew-briefing':[3,'pilot stand-point','pilot sit-tablet','cabincrew'],'kitchen-zone':[3,'stand-cook','retailer stand-tablet-show','stand-door'],'agent-branch':[3,'stand-point','sit-listen','sit-call'],'home-office':[1,'sit-type'],
};
export const INTERIORS={
 'print-shop':{wall:['paint','#eef0ee'],floor:['vinyl','#cfd6d8'],accent:['paint','#a9c6d8']},
 'noc-room':{wall:['paint','#8a97a5'],floor:['carpet-tile','#5f6b78'],accent:['panel','#5b6b7c']},
 'checkup-front':{wall:['paint','#f3ecdf'],floor:['terrazzo','#d8cfc1'],accent:['slat','#cfb48d']},
 'dental-front':{wall:['paint','#f3f1ea'],floor:['tile','#dfe6e5'],accent:['panel','#bfe0df']},
 'checkup-locker':{wall:['tile','#d9e6ea'],floor:['vinyl','#d8d3c6'],dado:['tile','#a9c8cf',1.1]},
 'newborn-laundry':{wall:['paint','#f3e3da'],floor:['tile-small','#e4ded2'],dado:['tile','#f1cfc9',1.2]},
 'service-wait':{wall:['paint','#cfd6da'],floor:['carpet-tile','#a9b0b4'],accent:['slat','#cdb896']},
 'crew-briefing':{wall:['paint','#d2e0ec'],floor:['carpet','#8f9dab'],dado:['panel','#7f95ab',1]},
 'kitchen-zone':{wall:['paint','#eee6d8'],floor:['plank','#c9ad88'],accent:['subway','#f1efe8']},
 'agent-branch':{wall:['paint','#e3e6da'],floor:['carpet-tile','#b8beb6'],accent:['paint','#a9bccd']},
 'home-office':{wall:['paint','#dfe3d6'],floor:['plank','#c9ac84'],accent:['paint','#8fa39a']},
};
export const SCREENS={network:'noc-room',queue:'dental-front checkup-front',notice:'checkup-locker',photo:'service-wait',flightplan:'crew-briefing'};
export const ACTORS={'stand-tablet-show':'mechanic','sit-listen':'cabincrew*2','sit-view':'cabincrew','sit-tablet-lap':'office*3','lounge-laptop':'office*3','lounge-tablet':'office*2','lounge-phone':'office*2','recline-remote':'mother*3','stand-both-mid':'mother*2 designer','stand-look':'chef*2'};
export const DESKS={radar:'crew-briefing'};
