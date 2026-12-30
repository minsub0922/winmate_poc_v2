// 파는 곳 — 백화점 특화 매장 · 마트 전문 코너 · 자동차 전시장 · 가전 전문점 · 전문 매장
import {wallSpeaker} from './blocks.js';
import {kiosk} from './public.js';

export const PLANS={
 // ── 백화점 특화 매장 ──
 'beauty-counter':r=>{
  // 메이크업 바 앞에서 직원이 손님에게 화장을 해 준다. 두 벽은 화장품, 바 끝에서는 태블릿으로 색을 골라 본다
  r.zone('wall');r.line('back',.2,['shop-cosmetics-wall','shop-cosmetics-wall']);r.zone('wall-left');r.line('left',2.05,['shop-cosmetics-wall']);
  r.zone('screens');r.wall(['signage'],'back',4.35,{y:1.6});r.wall(['epaper'],'back',5.75,{y:1.6});
  r.zone('bar');const b=r.f('shop-makeup-bar',4.0,2.5),c=r.f('dining-arm',3.6,3.6,90),t=r.on(b,['tablet'],.82,.14,{rot:270});
  r.sit(c,'sit-treat','customer');if(b){r.stand(b,2.72,3.38,287,'stand-style','retailer');r.stand(b,5.5,2.55,90,'stand-touch-low','shopper',{uses:t?[t.id]:[]});}
  r.zone('perfume');r.f('shop-perfume-table',5.65,4.6);r.zone('perfume-b');r.f('shop-perfume-table',1.65,4.75,0,{quiet:true});
 },
 'luxury-boutique':r=>{
  // 불 켠 가방 벽장과 유리 진열장. 앉은 손님 앞 탁자에 직원이 가방을 내어 보인다. 문가에는 벨벳 줄과 경비
  wallSpeaker(r,3.1);r.zone('wall');r.line('back',.25,['shop-bag-wall']);r.zone('screens');if(r.has('led'))r.tile(['led'],'back',4.35,2,3,{y:1.3});r.zone('spatial');r.p('spatial',6.15,.2,0);
  r.zone('case-a');r.f('shop-bag-case',3.85,2.45);r.zone('case-b');r.f('shop-bag-case',5.8,2.45);
  r.zone('salon');r.f('rug-round',1.75,3.7);const s=r.f('vip-lounge-chair',.85,3.6,270),t=r.f('table-sofa-round',1.85,3.7);r.prop('shop-handbag',t,0,0);r.f('vip-lounge-chair',1.75,4.75,180,{quiet:true});
  r.sit(s,'sit-talk','customer');if(t)r.stand(t,2.75,3.55,80,'stand-greet','receptionist');
  r.zone('door');const q=r.f('shop-velvet-rope',5.35,5.2);if(q)r.stand(q,5.35,4.65,0,'stand-rest','security');
 },
 'popup-store':r=>{
  // 아치 무대 앞의 대형 운동화 — 친구가 사진을 찍어 준다. 옆에서는 키오스크로 입장 순서를 받는다
  r.zone('stage');const a=r.f('shop-popup-arch',2.75,.24);r.mountOn(a,['led'],{cols:2,rows:2,e:.66,dz:0});/* 아치 안 화면은 2 × 2 — 위쪽에 맞춰 달아 아래는 앞의 운동화가 가린다 */const g=r.f('shop-giant-sneaker',2.75,1.6);r.f('shop-balloon-bunch',.55,1.0);r.f('shop-balloon-bunch',5.1,.78);
  if(g){r.stand(g,4.4,1.85,345,'stand-cheer','student');r.stand(g,3.3,3.7,172,'stand-photo','customer');}
  r.zone('sound');if(r.has('speaker')){const s=r.f('speaker-stand',6.35,.4);r.on(s,['speaker'],0,0);}
  kiosk(r,5.9,2.75,0,{role:'shopper'});r.zone('kiosk');r.f('shop-velvet-rope',5.05,3.5,90);
  r.zone('goods');r.f('shop-sneaker-table',1.25,4.45);
 },
 'baby-lounge':r=>{
  // 커튼 달린 수유 부스에서 엄마가 아기를 안고, 아빠는 교환대의 아기를 돌본다. 작업대에서는 분유 물을 받는다
  r.zone('booth');const b=r.f('shop-nursing-booth',.82,.62);r.f('shop-nursing-booth',2.33,.62);r.sit(b,'sit-baby','customer');
  r.zone('counter');const l=r.line('back',3.5,['worktop-sink',{f:'worktop-120',as:'small'}]);r.on(l.names.small,['microwave'],-.32,0);const p=r.on(l.names.small,['water'],.32,.02);if(p)r.front(p,'stand-fill','customer');r.wall(['tv'],'back',4.55,{y:1.75});r.zone('air');r.p('purifier',6.55,.3);
  r.zone('change');const c=r.f('shop-changing-table',5.95,3.75,90);if(c)r.stand(c,5.2,3.75,270,'stand-both-mid','customer');
  r.zone('rest');r.f('mat-play-round',2.15,3.6);const s=r.f('sofa-care',.5,3.6,270);r.sit(s,'sit-phone','customer');r.f('toy-blocks',2.35,3.5,0,{quiet:true});r.f('shop-stroller',1.6,5.1,300);
 },
 'pickup-locker':r=>{
  // 가운데 화면에 번호를 넣으면 칸이 열린다. 옆 인도장에서는 직원이 상자를 내주고 손님이 받아 간다
  r.zone('lockers');const l=r.f('shop-pickup-lockers',1.95,.5),k=r.on(l,['kiosk'],0,-.09);if(k)r.front(k,'stand-touch-high','customer',{turn:42});
  r.zone('desk');r.line('back',4.6,['shop-pickup-shelf']);r.wall(['signage'],'back',5.45,{y:1.75});const c=r.f('counter',5.35,2.75);if(c){const m=r.on(c,['monitor'],.72,-.1,{rot:180});r.prop('shop-shopping-bag',c,.1,.05);r.stand(c,4.95,1.95,0,'stand-greet','retailer',{uses:m?[m.id]:[]});r.stand(c,4.35,3.5,15,'stand-carry','customer');}
  r.zone('refill');r.f('roll-cage',.55,3.2,270);r.zone('bench');r.f('bench-upholstered',1.3,4.95,180);
 },
 // ── 마트 전문 코너 ──
 'butcher-counter':r=>{
  // 유리 진열대 뒤에서 고기를 썰고 생선을 손질해 준다. 뒷벽에는 고기를 건 봉과 활어 수조
  r.zone('back');const l=r.line('back',.1,[{p:'fridge'},.2,{f:'prep-steel',as:'block'}]),b=l.names.block;if(b){r.prop('food-prep-board',b,-.45,.05);r.pin('shop-meat-rail','back',r.local(b).x,1.22);}
  r.zone('tank');r.f('shop-fish-tank',4.25,.33);r.zone('screens');r.wall(['signage'],'back',6.0,{y:1.6});r.wall(['epaper'],'left',2.3,{y:1.6});
  r.zone('cases');const m=r.f('shop-meat-case',2.4,2.95),f=r.f('shop-fish-case',4.45,2.95);
  if(m){r.stand(m,1.95,2.12,0,'stand-both-mid','baker');r.stand(m,2.45,3.85,180,'stand-look','customer');r.f('shopping-cart',3.3,4.05,180);}if(f)r.stand(f,4.55,2.12,0,'stand-both-mid','itamae');
  r.zone('fresh');r.f('fresh-case',.45,4.45,270);
 },
 'wine-shop':r=>{
  // 벽장마다 누워 있는 와인. 소믈리에가 태블릿으로 와인을 소개하고, 손님은 오크통 테이블에서 시음하거나 병을 고른다
  r.zone('wall');r.line('back',.15,['shop-wine-rack','shop-wine-rack',{p:'fridge'},'bottle-shelf']);r.wall(['epaper'],'back',6.2,{y:1.6});r.zone('wall-left');const l=r.line('left',1.75,['shop-wine-rack','shop-wine-rack']).items[1];if(l)r.stand(l,1.2,3.6,90,'stand-door','shopper');
  r.zone('bar');const b=r.f('shop-wine-barrel',3.65,3.3);if(b){r.stand(b,2.85,2.8,305,'stand-tablet-show','waiter');r.stand(b,4.5,3.35,90,'stand-drink','customer');}
  r.zone('crates');r.f('shop-wine-crates',6.1,1.35);r.zone('crates-b');r.f('shop-wine-crates',5.75,4.55);r.zone('crates-c');r.f('shop-wine-crates',1.7,5.1,0,{quiet:true});
 },
 'picking-center':r=>{
  // 불이 켜진 칸에서 상품을 꺼내 주문별 바구니에 담는다 — 마트는 장보기 상품, 의약품 피킹장은 약 상자
  const drug=r.industry==='MF',of=name=>'shop-'+name+(drug?'-drug':''),shelf=of('pick-shelf');
  r.zone('back');const a=r.line('back',.15,[shelf,shelf,.25,{p:'fridge'}]).items[0];if(a)r.stand(a,1.3,1.2,180,'stand-scan','courier');r.zone('left');r.line('left',1.5,[shelf]);
  r.zone('cart');const c=r.f(of('pick-trolley'),2.85,2.6,0);if(c)r.stand(c,2.85,1.98,0,drug?'stand-both-mid':'stand-scan',drug?'pharmacist':'retailer');
  r.zone('pack');const t=r.f('table-packing',5.4,3.35);if(t){const m=r.on(t,['monitor'],.55,-.2);r.prop(of('pick-tote'),t,-.6,.02);if(drug)r.prop('shop-pick-tote-drug',t,.05,.02);else r.prop('shop-shopping-bag',t,-.12,.1);r.stand(t,m?5.9:5.3,4.2,180,m?'stand-touch-mid':'stand-scan',drug?'coldstore':'retailer',{uses:m?[m.id]:[]});}
  r.zone('out');r.f(drug?'roller-conveyor':'roll-cage',1.45,4.75,0);r.zone('goods');if(drug){r.pin('pharm-cross-sign','left',4.0,1.2);r.f('mf-vial-cart',6.2,.45,0,{quiet:true});}else{r.f('shop-fruit-boxes',6.05,.55,0,{quiet:true});r.zone('rider');r.f('rider-bag',6.35,4.9,0,{quiet:true});} // 장보기 상품과 배달 가방 · 약병 상자
 },
 // ── 자동차 전시장 ──
 'car-showroom':r=>{
  // 나란히 선 새 차 두 대 사이에서 딜러가 태블릿으로 설명하고, 한 손님은 헤드셋으로 실내를 둘러본다
  r.zone('screens');if(r.has('led'))r.tile(['led'],'back',3.4,3,2,{y:1.62});r.wall(['signage'],'left',2.6,{y:1.62});
  r.zone('car-a');const a=r.f('car-suv-red',1.4,2.75);r.zone('car-b');const b=r.f('car-sedan-blue',5.4,2.95);
  if(b){r.stand(b,3.85,3.55,80,'stand-tablet-show','banker');r.stand(b,3.0,3.95,262,'stand-look','customer');}if(a)r.stand(a,3.0,1.75,60,'stand-xr','shopper');
 },
 'car-consult':r=>{
  // 색상 · 휠 · 가죽 견본 벽 앞에서 딜러가 태블릿으로 견적을 보여 준다
  r.zone('wall');r.f('shop-car-color-wall',1.85,.14);r.zone('screens');r.wall(['tv'],'back',4.6,{y:1.5});
  r.zone('desk');const t=r.table('roundtable',3.75,3.0,'visitor-cantilever',{n:1,e:1,west:1});r.prop('shop-car-model',t.table,0,.05);r.sit(t.n[0],'sit-listen','customer');r.sit(t.w[0],'sit-listen','shopper');r.sit(t.e[0],'sit-tablet-show','banker');
  r.zone('bar');const w=r.f('worktop-90',6.2,.35);r.on(w,['water'],-.15,0);r.prop('cup-paper',w,.25,.05);
  r.zone('lounge');r.f('sofa-modular',.5,3.7,270);const c=r.f('table-sofa-round',1.6,3.7);r.prop('catalog-paper',c);r.zone('plant');r.f('plant-tall',.45,5.3);
  r.zone('desk-b');const u=r.table('table-cafe-round',5.55,4.75,'visitor-cantilever',{e:1,west:1});r.prop('catalog-paper',u.table);
 },
 'car-delivery':r=>{
  // 큰 리본을 묶은 새 차 — 딜러가 태블릿으로 인도 확인을 받고 가족이 기뻐한다
  r.zone('screens');if(r.has('videowall'))r.tile(['videowall'],'back',3.4,3,2,{y:1.55});r.zone('sound');if(r.has('speaker')){const p=r.f('speaker-stand',6.3,.45);r.on(p,['speaker'],0,0);}
  r.zone('car');const c=r.f('shop-car-gift',3.1,2.5,270);if(c){r.stand(c,6.05,4.05,92,'stand-tablet-show','banker');r.stand(c,4.95,4.1,282,'stand-clap','customer');r.stand(c,4.35,4.25,300,'stand-cheer','child',{scale:.68});}
  r.zone('balloon');r.f('shop-balloon-bunch',.6,4.35);r.zone('flowers');for(const [f,x,z]of [['shop-flower-pail',1.65,4.35],['shop-flower-pail-mix',2.15,4.55]])r.f(f,x,z,0,{quiet:true});r.zone('balloon-b');r.f('shop-balloon-bunch',6.2,1.65,0,{quiet:true});
 },
 'car-service':r=>{
  // 두 기둥 리프트에 올린 차 밑을 정비사가 휴대폰으로 찍어 남기고, 한 사람은 태블릿에 점검 결과를 적는다
  r.zone('lift');const c=r.f('shop-car-raised',3.0,2.36,0,{e:1.5});r.f('shop-lift-post',1.55,2.36);r.f('shop-lift-post',4.45,2.36,180);r.f('tool-cart',5.65,2.25,90);if(c)r.stand(c,4.32,3.7,90,'stand-photo','mechanic');
  r.zone('tools');r.pin('shop-tool-board','back',5.55,1.0);r.zone('tyres');r.f('shop-tire-rack',.4,3.4,270);r.zone('screens');r.wall(['signage'],'left',1.3,{y:1.6});
  r.zone('bench');const b=r.f('table-workbench',6.25,4.1,90);if(b)r.stand(b,5.4,4.75,20,'stand-tablet','mechanic');r.zone('cones');r.f('safety-cone',1.55,5.2);
 },
 // ── 가전 · 모바일 전문점 ──
 'tv-showroom':r=>{
  // 벽을 가득 채운 TV — 소파에 앉아 리모컨으로 화질을 견줘 본다. 양쪽 스피커 소리도 함께 듣는다
  r.zone('screens');r.atLeast('tv',10);const xs=[.75,2.05,3.35,4.65,5.95],tv=[1.78,.98].flatMap(y=>xs.map(x=>r.wall(['tv'],'back',x,{y,quiet:true}))).filter(Boolean);for(const x of xs)r.pin('shop-price-card','back',x,.4,{quiet:true});
  const led=r.has('led')&&r.tile(['led'],'left',3.1,4,3,{y:1.4}); // 왼쪽 벽의 큰 화면 — 4 × 3 한 면(3.84 m)
  r.zone('sofa');r.f('rug-wool',3.45,3.35);const s=r.f('sofa-three',3.45,4.1,180);r.f('coffeetable',3.45,2.75);r.sit(s,'lounge-remote','customer',{dx:-.5,uses:tv[2]?[tv[2].id]:[]});r.sit(s,'lounge-view','shopper',{dx:.55});
  if(tv[4])r.stand(tv[4],5.35,1.35,325,'stand-point','retailer');
  r.zone('sound');if(r.has('speaker')){r.atLeast('speaker',2);for(const [x,z,q]of led?[[.62,.85,290],[.62,5.3,250]]:[[.5,1.05,290],[.5,5.15,250]]){const p=r.f('speaker-stand',x,z,q);r.on(p,['speaker'],0,0);}}
  r.zone('price');r.f('shop-price-stand',5.6,4.4);
 },
 'repair-center':r=>{
  // 접수대에서 손님이 휴대폰을 맡기면, 옆 작업대에서 엔지니어가 뒷판을 열고 고친다. 번호표는 키오스크에서 뽑는다
  r.zone('back');r.line('back',.2,['shop-parts-cabinet']);r.pin('shop-phone-layers','back',3.15,1.05);r.zone('screens');r.wall(['signage'],'back',5.4,{y:1.62});
  r.zone('repair');const b=r.f('shop-repair-bench',1.55,2.9),e=r.face(r.f('taskchair',1.5,2.13),b,'work');r.sit(e,'sit-draw','crew');
  r.zone('desk');const s=r.desk('desk-office',4.05,2.95,'bank-teller','front');r.screen(s,['monitor'],.35);if(s?.chair){const c=r.face(r.f('bank-consult',4.05,3.75,180),s.desk,'dine');r.sit(s.chair,'sit-type','retailer');r.sit(c,'sit-phone','customer');}
  kiosk(r,6.0,4.1,0,{role:'shopper'});r.zone('wait');r.f('waiting-beam',1.45,5.15,180);
 },
 // ── 전문 매장 ──
 'optic-shop':r=>{
  // 안경테가 가득한 벽과 큰 안경 간판. 검안 의자의 손님이 왼쪽 벽 시력표를 보고 안경사가 태블릿에 도수를 적는다
  r.zone('wall');r.line('back',.2,['shop-glasses-wall','shop-glasses-wall']);r.zone('screens');r.pin('shop-glasses-sign','back',4.4,1.5);r.wall(['signage'],'back',5.95,{y:1.55});
  r.zone('test');r.pin('shop-eye-chart','left',3.75,1.0);const e=r.f('shop-eye-test-chair',2.55,3.75,90);r.sit(e,'sit-view','customer');if(e)r.stand(e,2.15,2.65,350,'stand-tablet','therapist');
  r.zone('counter');const c=r.f('shop-glasses-counter',5.35,2.95);r.on(c,['monitor'],-.45,-.05,{rot:180,quiet:true});if(c)r.stand(c,5.8,3.7,180,'stand-earbuds','shopper',{device:false});
  r.zone('tower');r.f('shop-glasses-tower',5.95,5.05);r.zone('tower-b');r.f('shop-glasses-tower',.6,5.15);
 },
 'bookstore':r=>{
  // 책 탑이 솟은 평대에서 책을 펴 보고, 아이는 서가 앞 바닥에 앉아 읽는다. 찾는 책은 키오스크로 검색한다
  r.zone('wall');r.line('back',.15,['shop-book-wall','shop-book-wall','shop-book-wall']);r.zone('wall-left');r.line('left',2.0,['shop-book-wall']);r.zone('screens');r.wall(['signage'],'back',5.95,{y:1.6});r.wall(['epaper'],'left',4.6,{y:1.55});
  r.zone('table');const t=r.f('shop-book-table',3.3,2.65);if(t)r.stand(t,3.0,3.45,185,'stand-paper','customer');r.zone('till');const c=r.f('desk-reception-small',5.35,4.35);r.on(c,['monitor','tablet'],-.35,-.06,{rot:180,quiet:true});r.prop('shop-shopping-bag',c,.42,.02);r.prop('book-stack',c,.08,.1); // 계산대가 있어야 도서관이 아니라 서점이다
 
  r.zone('kids');const m=r.f('rug-circle',1.55,4.2);r.floor(m,1.45,4.2,315,'floor-read','child',{scale:.72});
  kiosk(r,5.95,2.0,0,{role:'shopper'});
 },
 'bed-showroom':r=>{
  // 나란히 놓인 침대에 손님이 누워 보고, 직원은 태블릿으로 매트리스를 설명한다. 앞에는 소파와 스프링 단면 견본
  r.zone('bed-a');r.f('bed-king',1.2,1.12);r.f('shop-price-stand',1.75,2.5);r.zone('bed-b');const b=r.f('bed',3.45,1.1);r.f('shop-price-stand',4.5,1.95);r.zone('bed-c');r.f('bed-single',5.6,1.08);
  if(b){r.bed(b,'lie-rest','customer');r.stand(b,3.0,2.6,190,'stand-tablet-show','retailer');}
  r.zone('screens');r.wall(['tv'],'back',3.45,{y:1.75});r.zone('rack');r.f('shop-mattress-rack',.55,4.55,270);r.zone('cut');r.f('shop-mattress-cut',2.45,4.0);
  r.zone('sofa');r.f('rug-wool',5.2,4.1);const s=r.f('sofa-three',5.2,3.55),t=r.f('coffeetable',5.2,4.75);r.prop('vase-small',t);r.sit(s,'lounge-phone','shopper');r.f('floorlamp',6.5,3.35,0,{quiet:true});r.zone('air');r.p('purifier',6.55,.3);
 },
 'shoe-store':r=>{
  // 운동화가 가득한 벽 — 벤치에 앉아 신어 보는 손님 발치에서 직원이 끈을 매 준다. 화면 앞에는 달리는 마네킹
  r.zone('wall');r.line('back',.15,['shop-shoe-wall']);r.zone('wall-left');r.line('left',1.7,['shop-shoe-wall']);r.zone('screens');if(r.has('videowall'))r.tile(['videowall'],'back',4.75,3,2,{y:1.55});r.wall(['epaper'],'left',4.75,{y:1.55});
  r.zone('mannequin');r.f('shop-runner-mannequin',4.3,1.4,48);r.f('shop-runner-mannequin',5.9,1.4,48);
  r.zone('fit');const b=r.f('shop-shoe-bench',2.45,3.65,270);r.sit(b,'sit-treat','customer');if(b)r.stand(b,3.4,3.65,90,'squat-load','trainer');r.f('shop-shoe-boxes',1.7,4.95,20);
  r.zone('table');const t=r.f('shop-sneaker-table',5.4,3.75),tab=r.on(t,['tablet'],0,0,{quiet:true});if(t)r.stand(t,5.4,4.5,180,'stand-touch-low','shopper',{uses:tab?[tab.id]:[]});
 },
 'flower-shop':r=>{
  // 양동이마다 다른 꽃 — 꽃집 주인이 포장대에서 꽃다발을 싸고 손님은 휴대폰으로 값을 치른다
  r.zone('back');r.line('back',.15,['shop-flower-tier','shop-flower-tier']);r.zone('cold');r.p('fridge',4.35,.42,0);r.zone('screens');r.pin('shop-dried-flowers','back',2.0,1.75);r.wall(['tv'],'back',5.65,{y:1.6});
  r.zone('wrap');const t=r.f('shop-wrap-table',3.7,3.2);if(t){r.stand(t,3.6,2.45,0,'stand-both-mid','retailer');r.stand(t,3.55,4.0,180,'stand-pay','customer');}
  r.zone('pails');[['shop-flower-pail',.5,2.7],['shop-flower-pail-sun',1.05,3.0],['shop-flower-pail-mix',.5,3.3],['shop-flower-pail',1.1,3.6],['shop-flower-pail-sun',.5,3.95],['shop-flower-pail-mix',1.15,4.25],['shop-flower-pail',.55,4.6]].forEach(([f,x,z])=>r.f(f,x,z));
  r.zone('front');r.f('shop-flower-tier',5.95,4.3,90);
 },
 'market-stall':r=>{
  // 줄무늬 차양 아래 소쿠리마다 채소와 과일. 상인은 태블릿으로 계산하고 손님은 휴대폰을 대어 값을 치른다. 벽의 TV 는 시세판
  r.zone('shop');const m=r.f('shop-market-back',2.45,.3);if(m)r.f('shop-market-awning',1.87,.83,0,{e:2.1});r.mountOn(m,['tv'],{dx:1.6,dz:-.11,e:1.45});r.zone('cold');r.p('fridge',5.4,.5,0);
  r.zone('stall');const a=r.f('shop-market-stall',1.45,2.75);r.f('shop-market-stall',3.52,2.75);if(a)r.stand(a,1.5,3.75,180,'stand-look','shopper');
  const c=r.f('cabinet-office-low',5.35,2.55,180),p=r.on(c,['tablet'],-.05,.02);r.prop('shop-dial-scale',c,.42,0);if(c){r.stand(c,5.35,1.9,0,'stand-touch-low','farmer',{uses:p?[p.id]:[]});r.stand(c,5.2,3.3,185,'stand-pay','customer');}
  r.zone('boxes');r.f('shop-fruit-boxes',1.0,4.75);r.zone('boxes-b');r.f('shop-fruit-boxes',5.6,4.75);
 },
};
export const CAST={
 'beauty-counter':[3,'retailer stand-style','customer sit-treat','shopper'],
 'luxury-boutique':[3,'receptionist','customer sit-talk','security'],
 'popup-store':[3,'student stand-cheer','stand-photo','@*kiosk'],
 'baby-lounge':[3,'sit-baby','customer @shop-changing-table','stand-fill'],
 'pickup-locker':[3,'@*kiosk','retailer','customer stand-carry'],
 'butcher-counter':[3,'baker','itamae','customer'],'wine-shop':[3,'waiter','stand-drink','stand-door'],'picking-center':[3,'courier stand-scan','#cart','#pack'],
 'car-showroom':[3,'banker','customer stand-look','stand-xr'],'car-consult':[3,'banker','customer','shopper'],'car-delivery':[3,'banker','customer','child'],'car-service':[2,'stand-photo','stand-tablet'],
 'tv-showroom':[3,'lounge-remote','retailer','lounge-view'],'repair-center':[3,'crew','retailer','customer #desk'],
 'optic-shop':[3,'therapist','customer sit-view','shopper'],'bookstore':[3,'customer stand-paper','child','@*kiosk'],'bed-showroom':[3,'customer lie-rest','retailer','shopper'],'shoe-store':[3,'customer','trainer','shopper'],
 'flower-shop':[2,'retailer','customer'],'market-stall':[3,'farmer','stand-pay','stand-look'],
};
export const INTERIORS={
 'beauty-counter':{wall:['paint','#f2dcd8'],floor:['marble','#ece6e1'],accent:['stripe','#e6c3c0']},
 'luxury-boutique':{wall:['panel','#cbb9a5'],floor:['carpet','#a8978a'],accent:['slat','#b89c7a']},
 'popup-store':{wall:['paint','#f3efe4'],floor:['vinyl','#dedbd3'],accent:['paint','#f3d58f']},
 'baby-lounge':{wall:['paint','#cfe5dc'],floor:['plank','#dcc7a5'],dado:['wood','#d3b991',.9]},
 'pickup-locker':{wall:['panel','#d3dde4'],floor:['terrazzo','#d6d8d6'],dado:['panel','#8fabc4',1]},
 'butcher-counter':{wall:['subway','#eef3f1'],floor:['tile-small','#cdd5d5'],accent:['tile','#cfe1e4']},
 'wine-shop':{wall:['brick','#d9c4b0'],floor:['plank','#b08f6e'],accent:['paint','#c9b09c']},
 'picking-center':{wall:['tile','#e4ebe8'],floor:['epoxy','#bfd0cb'],dado:['panel','#e6c98a',1]},
 'car-showroom':{wall:['panel','#dfe2e4'],floor:['tile','#e6e6e3'],accent:['stone','#c9ccce']},
 'car-consult':{wall:['paint','#cfdad2'],floor:['plank','#cbb08a'],accent:['panel','#a9bfb4']},
 'car-delivery':{wall:['paint','#dcd6e6'],floor:['terrazzo','#e0dcd6'],accent:['stripe','#c9bfdb']},
 'car-service':{wall:['concrete','#c6c8c3'],floor:['epoxy','#a9b9bd'],dado:['panel','#e0b95a',1]},
 'tv-showroom':{wall:['acoustic','#bfc6d2'],floor:['carpet','#9ba4b2']},
 'repair-center':{wall:['paint','#e9efe0'],floor:['vinyl','#d9ddd3'],dado:['panel','#a5c3ac',1]},
 'optic-shop':{wall:['paint','#e9eef0'],floor:['tile','#e2e4e2'],accent:['paint','#b9d3dc']},
 'bookstore':{wall:['paint','#dfd6c4'],floor:['carpet','#b7a894'],dado:['wood','#a88a68',1]},
 'bed-showroom':{wall:['paint','#dcd6e0'],floor:['plank','#d9c3a0'],accent:['slat','#cdb898']},
 'shoe-store':{wall:['concrete','#d3d5d3'],floor:['rubber','#b3bcbb'],accent:['brick','#d9cdbf']},
 'flower-shop':{wall:['paint','#d5e3c9'],floor:['terrazzo','#dcd8cc'],accent:['subway','#eef2ea']},
 'market-stall':{wall:null,floor:['paver','#cbc5b8']},
};
export const SCREENS={queue:'pickup-locker repair-center','brand+menu':'beauty-counter','menu+food':'butcher-counter','advert+brand':'car-showroom',status:'car-service',poster:'bookstore',sports:'shoe-store',photo:'baby-lounge bed-showroom flower-shop tv-showroom',brand:'luxury-boutique optic-shop',menu:'wine-shop market-stall',cars:'car-consult car-delivery',shoe:'popup-store'};
export const ACTORS={'stand-carry':'customer*2','stand-photo':'mechanic','stand-tablet':'mechanic','stand-touch-low':'farmer','sit-draw':'crew*2'};
export const DESKS={status:'picking-center'};
