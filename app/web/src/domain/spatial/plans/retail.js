// 파는 곳 — 체험존 · 진열 · 식품관 · 모델하우스
import {kiosk} from './public.js';
import {cafeCounter,kitchenRun,pointAt} from './blocks.js';

const goods=(r,from,to,o={})=>r.row(['videowall','signage','tv','epaper','winsign'],'back',from,to,{y:1.62,space:.3,max:3,...o});

export const RETAIL_PLANS={
 'telco-store':r=>{
  const {w,d}=r,joined=r.has('videowall');r.zone('screens');const s=goods(r,joined?.35:1.4,joined?w-.3:w-.4,{max:4,...(joined?{space:.16}:{})})[0]; // 비디오월은 2 × 2 한 면 — 그때는 뒷벽 끝에서 끝까지 네 화면을 나란히
  // 왼쪽 벽은 케이스와 충전기, 가운데는 켜진 체험 기기가 줄지어 선 테이블
  r.zone('cases');r.f('phone-case-wall',.11,2.45,270);r.zone('table-a');const a=r.f('demo-table',2.0,2.3);const ph=r.on(a,['phone'],-.75,.12),tab=r.on(a,['tablet'],-.1,.1),wa=r.on(a,['watch'],.4,.12),ea=r.on(a,['earbuds'],.75,.12);void tab;void wa;
  if(a){r.front(a,'stand-photo','customer',{tx:-.75,dist:.48,turn:0});r.front(a,'stand-tablet','student',{tx:.05,dist:.48,turn:0});if(ea)r.front(a,'stand-earbuds','shopper',{tx:.8,dist:.48,turn:0});}
  r.zone('table-b');const b=r.f('demo-table',5.4,3.3,90);const x=r.on(b,['xr'],-.6,.05),ac=r.on(b,['mobileacc'],.2,.1);void ac;
  if(b){r.stand(b,4.55,2.85,270,'stand-phone','customer');if(x)r.stand(b,6.25,2.9,90,'stand-xr','student');r.stand(b,6.25,3.9,75,'stand-tablet-show','retailer',{device:'own'});}
  if(s&&!ph)r.front(s,'stand-look','shopper',{dist:1.1,tx:.2});r.zone('till');const c=r.f('desk-reception-small',1.35,4.6);if(c)r.stand(c,1.3,3.9,0,'stand-tablet','retailer',{device:'own'});void w;void d;
 },
 'appliance-zone':r=>{
  const {w,d}=r;r.zone('appliances');const l=r.line('back',.2,[{p:'fridge'},.25,{p:'washer'},.25,{p:'airdresser'}]);if(l.names.fridge)r.front(l.names.fridge,'stand-door','customer');if(l.names.washer)r.front(l.names.washer,'squat-load','shopper');
  // 화면 코너 — 같은 TV 를 두 대 나란히
  r.zone('screens');if(r.has('tv'))r.atLeast('tv',2);const tv=r.row(['tv','signage'],'back',l.end+.35,w-.1,{y:1.5,max:2,space:.18})[0];if(tv)r.front(tv,'stand-look','customer',{dist:1.25,tx:.35});
  r.zone('table');const t=r.f('demo-table',1.75,3.85);r.on(t,['phone'],-.6,.1);r.on(t,['tablet'],.2,.1);if(t){r.front(t,'stand-phone','student',{tx:-.55,dist:.46,turn:0});r.front(t,'stand-tablet','customer',{tx:.35,dist:.46,turn:0});}
  r.zone('desk');const c=r.f('desk-reception-small',5.35,3.7);r.on(c,['monitor'],-.35,-.1,{rot:180,quiet:true});r.prop('catalog-paper',c,.35,.1);if(c){r.stand(c,5.3,2.98,0,'stand-tablet-show','retailer',{device:'own'});r.front(c,'stand-talk','shopper',{tx:.15,dist:.6});}void d;
 },
 'fashion-store':r=>{
  const {w,d}=r,media=/미디어 칼럼|VMD/.test(r.room.name||'');
  if(media){
   r.zone('column');r.atLeast('signage',3);const col=r.f('media-column',3.9,2.1);const m=r.mountOn(col,['signage'],{cols:1,rows:3,e:.72,dz:.18});if(m){r.stand(col,3.3,3.3,160,'stand-photo','shopper',{uses:[m.id]});r.stand(col,4.5,3.35,195,'stand-look','customer',{uses:[m.id]});}
   r.zone('mannequins');r.f('mannequin-dressed',5.9,.5);r.zone('rail');const a=r.f('rail-clothes-loaded',.5,2.3,270);if(a)r.stand(a,1.35,2.45,90,'stand-look','customer');
   r.zone('table');const t=r.f('clothes-table',5.7,2.95);r.on(t,['tablet'],.45,.24,{quiet:true});if(t)r.front(t,'stand-phone','student',{dist:.4,turn:0,tx:.1});r.zone('rail-b');r.f('rail-clothes-loaded',.85,.42,0,{quiet:true});
   r.zone('counter');const c=r.f('desk-reception-small',1.3,4.75);r.prop('business-card',c,.4,.1);if(c){r.stand(c,1.2,4.05,0,'stand-tablet','retailer');r.stand(c,2.45,4.55,75,'stand-pay','customer');}void w;void d;return;
  }
  r.zone('screens');const joined=r.has('videowall'),s=goods(r,2.4,w-.3)[0];if(s)r.front(s,'stand-look','shopper',{dist:1.15,tx:.3});
  // 비디오월(2 × 2 한 면)이 뒷벽을 채우면 남은 화면은 왼쪽 벽의 빈 곳에 — TV 는 옷걸이 앞쪽 끝, 작은 화면은 마네킹 안쪽
  if(joined){r.wall(['tv','signage'],'left',5.15,{y:1.55,quiet:true});r.wall(['epaper'],'left',.85,{y:1.55,quiet:true});}
  const sp=(r.zone('spatial'),r.p('spatial',1.0,.2));if(sp)r.front(sp,'stand-photo','customer',{dist:1.05});
  r.zone('mannequins');r.f('mannequin-dressed',.4,2.25,270);r.zone('rail');const a=r.f('rail-clothes-loaded',.5,3.95,270);if(a)r.stand(a,1.35,4.1,90,'stand-look','customer');
  r.zone('table');const t=r.f('clothes-table',3.0,3.35);r.on(t,['tablet'],.45,.24,{quiet:true});if(t)r.front(t,'stand-phone','student',{dist:.4,turn:0,tx:-.2});
  r.zone('rail-b');const b=r.f('rail-clothes-loaded',5.35,1.55);if(b)r.stand(b,5.4,2.2,180,'stand-hang','shopper');
  // 계산대는 옷걸이에서 1m 이상 떨어뜨린다
  r.zone('counter');const c=r.f('desk-reception-small',5.45,4.45);r.prop('business-card',c,.4,.1);if(c){r.stand(c,5.35,3.75,0,'stand-tablet','retailer');r.front(c,'stand-pay','customer',{tx:.25});}void w;void d;
 },
 'mart-aisle':r=>{
  // 진열 통로 — 선반 두 줄 사이는 카트가 지나갈 만큼 비운다
  const {w,d}=r;r.zone('screens');if(r.has('led'))r.tile(['led'],'back',2.3,4,2,{y:1.65});goods(r,.8,w-(r.has('fridge')?1.3:.3),{y:1.65});
  r.zone('cold');const f=r.p('fridge',w-.55,.42,0);if(f)r.front(f,'stand-door','shopper');
  r.zone('aisle-a');const a=r.f('gondola-shelf',.95,2.35,90);r.f('gondola-shelf',.95,4.2,90,{quiet:true});if(a)r.stand(a,1.85,2.2,90,'stand-phone','customer');
  r.zone('aisle-b');const b=r.f('gondola-shelf',4.85,2.45,90);if(b){r.stand(b,3.95,2.75,270,'stand-look','shopper');r.stand(b,5.75,2.35,90,'stand-scan','retailer');}
  r.zone('cart');const c=r.f('shopping-cart',2.9,3.3,180);if(c)r.stand(c,2.9,4.12,180,'stand-push','shopper',{});r.zone('endcap');const p=r.f('promo-table',5.3,4.75,0,{quiet:true});if(p)r.stand(p,4.95,5.4,180,'stand-photo','customer');void d;
 },
 'mart-entrance':r=>{
  // 마트 입구 — 들어서면 왼쪽에 카트, 가운데에 행사 매대 둘, 뒤는 환영 화면
  const {w,d}=r;r.zone('screens');if(r.has('led'))r.tile(['led'],'back',3.2,4,2,{y:1.72});r.row(['signage','tv'],'back',5.4,w-.1,{y:1.65,max:1});r.row(['videowall','signage','tv'],'left',.9,3.4,{y:1.6,max:1}); // 비디오월은 2 × 2 한 면(2.43 m) — LED 옆 좁은 벽이 아니라 왼쪽 벽에 건다
  r.zone('carts');const carts=[4.35,3.95,3.55].map(z=>r.f('shopping-cart',.55,z,180,{quiet:true})).filter(Boolean);if(carts[0])r.stand(carts[0],.6,5.2,180,'stand-push','shopper');
  r.zone('island-a');const a=r.f('promo-table',2.55,2.45);if(a){r.stand(a,2.35,3.12,180,'stand-photo','customer');r.stand(a,3.55,2.45,90,'stand-phone','shopper');}
  r.zone('island-b');const b=r.f('produce-stand',5.45,2.6);if(b){r.front(b,'stand-both-mid','customer',{tx:-.3,dist:.3,turn:0});r.stand(b,5.4,1.78,0,'stand-stock','retailer');}
  r.zone('greet');const g=r.f('promo-table',5.35,4.75);if(g)r.stand(g,4.35,4.55,70,'stand-greet','retailer');void d;
 },
 'convenience-hall':r=>{
  // 작은 매장 — 카트 없이 손에 들고 고른다
  const {w,d}=r,food=!/약국/.test(r.room.name||'');r.zone('cold');const l=r.line('back',.15,['glass-case-drinks',{p:'fridge'},...(r.has('fridge')?[]:['glass-case-drinks'])]);if(l.items[0])r.front(l.items[0],'stand-door','customer');
  r.zone('screens');r.row(['signage','tv','epaper'],'back',l.end+.35,w-.2,{y:1.7,max:2,space:.3});r.zone('air');r.p('floorac',w-.35,.35,0);
  r.zone('aisle-a');const a=r.f('gondola-shelf',1.0,3.15,90);if(a)r.stand(a,1.9,3.0,90,'stand-phone','shopper');
  r.zone('aisle-b');const b=r.f('gondola-shelf',3.35,3.0,90);if(b){r.stand(b,2.45,3.65,270,'stand-look','student');r.stand(b,2.45,2.45,270,'stand-scan','retailer');}
  r.zone('till');const c=r.f('counter',5.45,2.55);r.prop('basket-small',c,-.75,.05);r.prop('cup-paper',c,.85,.1);r.prop('cup-paper',c,.98,.02);if(c){r.stand(c,5.3,1.75,0,'stand-touch-low','retailer');r.front(c,'stand-pay','customer',{tx:.25});}r.zone('snack');r.f('snack-shelf',.21,5.0,270,{quiet:true});void w;void d;void food;
 },
 'cold-display':r=>{
  // 작은 매장의 냉장 쇼케이스 — 유리문 진열장이 벽을 채운다
  const {w,d}=r;r.zone('cold');// 냉장고는 유리문 진열장 사이에 끼우지 않고 줄 끝에 띄워 둔다
  const l=r.line('back',.1,['glass-case-drinks','glass-case-drinks','glass-case-drinks',{f:'fresh-case',as:'fresh'},.14,{p:'fridge'}]);if(l.items[0])r.front(l.items[0],'stand-door','customer');if(l.names.fresh)r.front(l.names.fresh,'stand-both-mid','shopper',{dist:.35,turn:0});
  r.zone('screens');r.row(['signage','epaper','tv'],'left',1.2,3.6,{y:1.6,max:2,space:.3});if(l.items[2])r.stand(l.items[2],3.1,1.35,185,'stand-scan','retailer');
  r.zone('snack');const s=r.f('promo-table',2.0,3.4);if(s){r.stand(s,1.75,4.05,180,'stand-phone','student');}r.zone('till');const c=r.f('checkout-counter',5.35,3.75);if(c){r.stand(c,5.15,2.9,0,'stand-touch-low','retailer');r.front(c,'stand-pay','customer',{tx:.25});}void w;void d;
 },
 'fresh-market':r=>{
  // 신선식품 — 뒷벽은 냉장 진열대, 앞은 청과 매대
  const {w,d}=r;r.zone('cold');const l=r.line('back',.15,[{p:'fridge'},'fresh-case','fresh-case','glass-case-drinks']);const cases=l.items.filter(o=>o.assetId==='furniture:fresh-case');if(cases[0])r.front(cases[0],'stand-both-mid','customer',{tx:-.3,dist:.35,turn:0});if(cases[1])r.front(cases[1],'stand-scan','retailer',{tx:.4});if(l.items.at(-1)?.assetId==='furniture:glass-case-drinks')r.front(l.items.at(-1),'stand-door','shopper');
  r.zone('screens');r.row(['signage','epaper','tv'],'left',1.6,4.2,{y:1.65,space:.3,max:2});
  r.zone('produce-a');const a=r.f('produce-stand',1.7,3.35);if(a){r.front(a,'stand-both-mid','shopper',{tx:-.35,dist:.3,turn:0});r.front(a,'stand-phone','customer',{tx:.55,dist:.42,turn:0});}
  r.zone('produce-b');const b=r.f('produce-stand',5.3,3.35);if(b){r.stand(b,5.3,2.55,0,'stand-stock','retailer');r.front(b,'stand-pay','customer',{tx:.4,dist:.4,turn:0});}
  r.zone('cart');const c=r.f('shopping-cart',3.5,3.2,180);if(c)r.stand(c,3.5,4.0,180,'stand-push','shopper');void w;void d;
 },
 'food-hall':r=>{
  // 식품관 — 조리 시연 주방과 유리 진열장
  const {w,d}=r,k=kitchenRun(r,{to:4.4,steel:true});r.zone('kitchen');const is=r.f('island-stone',2.3,2.75);const cook=k.cooktop||r.on(is,['induction'],-.5,-.05,{rot:180});if(cook)r.front(cook,'stand-cook','chef');r.prop('food-produce-basket',is,.6,.05);r.prop('food-plated-meal',is,.1,.28);
  if(is){r.stand(is,2.0,3.7,180,'stand-photo','customer');r.stand(is,2.85,3.65,180,'stand-talk','shopper');}
  r.zone('case');const c=r.f('fresh-case',5.55,.46);if(c)r.front(c,'stand-both-mid','shopper',{dist:.35,turn:0});r.zone('cake');const p=r.f('cake-case',5.6,3.1);if(p){r.stand(p,5.45,2.4,0,'stand-both-mid','retailer');r.front(p,'stand-phone','customer',{dist:.5,tx:.15});}
  r.zone('cart');const cart=r.f('shopping-cart',.6,4.1,180);if(cart)r.stand(cart,.6,4.95,180,'stand-push','shopper');void w;void d;
 },
 'bakery-display':r=>{
  const {w,d}=r;r.zone('screens');r.row(['winsign','outsign'],'left',1.5,4.4,{y:1.5,space:.2,max:2});r.row(['signage','epaper','tv'],'back',3.4,w-.2,{y:1.75,space:.3,max:3});
  r.zone('bread');const l=r.line('back',.35,['bread-display',{p:'fridge'},.3,{f:'worktop-120',as:'bar'}]);r.prop('coffee-machine',l.names.bar,-.2,-.02);r.prop('cup-paper',l.names.bar,.35,.05);r.prop('cup-paper',l.names.bar,.48,-.06);if(l.items[0])r.front(l.items[0],'stand-tray','customer',{dist:.62,turn:0});if(l.names.fridge)r.front(l.names.fridge,'stand-door','shopper');
  r.zone('case');const till=r.f('desk-reception-small',2.52,2.32),c=r.f('cake-case',3.95,2.3),c2=r.f('cake-case',5.39,2.3);r.on(till,['monitor','tablet'],-.3,-.1,{rot:180,quiet:true});r.prop('tray-round',till,.3,.05);if(c){r.stand(c,3.9,1.55,0,'stand-both-mid','barista');r.front(c,'stand-look','customer',{dist:.72,tx:-.2});}if(c2)r.front(c2,'stand-photo','shopper',{dist:.75,tx:.1});
  kiosk(r,1.2,3.4,0,{role:'student'});r.zone('table');const tb=r.table('table-cafe-round',5.3,4.75,'cafe-bentwood',{e:1,west:1});r.prop('cup-mug',tb.table);r.sit(tb.w[0],'sit-phone','customer');void d;
 },
 'shop-window':r=>{
  // 쇼윈도 — 거리에서 본 매장 앞면. 유리 안쪽은 진열, 바깥은 지나가는 사람
  const {w,d}=r,food=r.industry==='FB',small=/홍보면/.test(r.room.name||'');r.zone('front');const f=r.f(food?'shop-front-burger':small?'shop-front-pharmacy':'shop-front',w/2,2.15);
  const win=r.mountOn(f,['winsign'],{e:1.05,dz:.03,dx:1.75}),out=r.has('outled')?r.mountOn(f,['outled'],{cols:2,rows:1,e:1.0,dz:.03,dx:-1.78}):null,shown=win||out;
  // 안쪽 진열은 유리 바로 뒤에 낮게 — 멀리 두면 위에서 내려다본 그림에서 매장 앞면의 지붕 위로 올라가 보인다
  //   유리에 붙여 놓는 진열은 매장 앞면과 한 묶음(front)이다
  if(food){r.f('cake-case',1.75,1.68);r.zone('inside-b');const t=r.table('table-cafe-two',4.55,1.2,'cafe-bentwood',{e:1,west:1});r.sit(t.w[0],'sit-drink','customer');}
  else if(small){r.f('pharm-otc-gondola',1.75,1.52);const shelf=r.f('retail-shelf-filled',5.15,1.8,0,{quiet:true});r.zone('till');if(shelf)r.stand(shelf,3.9,1.15,120,'stand-tablet','retailer');} // 키 큰 냉장 쇼케이스는 앞면 위로 솟는다 — 선반만 둔다
  else{const s=r.p('spatial',out?2.0:4.95,1.6);void s;const m=r.f('mannequin-dressed',out?4.7:1.6,1.75),a=r.f('rail-clothes-loaded',3.35,1.72,0,{quiet:true});r.zone('inside-c');if(a||m)r.stand(a||m,3.4,1.15,0,'stand-hang','retailer');}
  r.zone('street');if(f){r.stand(f,5.7,3.3,175,'stand-look','shopper',{uses:shown?[shown.id]:[]});r.stand(f,out?2.0:4.45,3.5,small?95:out?175:170,small?'stand-walk-phone':'stand-photo','customer',{uses:!small&&(out||win)?[(out||win).id]:[]});r.stand(f,3.35,4.45,95,'stand-walk-phone','student');r.stand(f,2.3,4.75,275,'stand-walk','office');}
  if(r.has('outsign')){const p=r.post(['outsign'],5.4,5.1,0,{zone:'sign'});void p;}
  if(r.has('kiosk'))kiosk(r,.75,2.62,0,{role:'student',zone:'front'});else{r.zone('tree');r.f('tree-flush',.85,5.0,0,{quiet:true});}void d;
 },
 'souvenir-shop':r=>{
  // 기념품점 — 곰 인형 진열장과 큰 마스코트가 맞이하고, 오른쪽은 음료 카운터와 작은 테이블
  const {w,d}=r;r.zone('screens');r.row(['signage','tv'],'back',2.5,5.25,{y:1.9,max:2,space:.15});
  r.zone('gifts');const g=r.line('back',.15,['plush-shelf']).items[0];if(g)r.stand(g,1.0,1.2,180,'stand-look','student');r.zone('shirts');const c0=r.f('clothes-table',1.15,2.75);if(c0)r.stand(c0,1.0,3.4,180,'stand-phone','shopper');
  r.zone('mascot');const a=r.f('mascot-bear',.8,4.75,20);if(a)r.stand(a,2.05,4.75,275,'stand-photo','customer');r.zone('cards');r.f('souvenir-stand',2.45,2.35,0,{quiet:true});
  r.zone('bar');const c=r.f('counter',4.9,1.95);r.on(c,['tablet','monitor'],-.75,-.05,{rot:180,quiet:true});r.prop('cup-paper',c,-.1,.15);r.prop('tray-rect',c,.4,.1);const back=r.line('back',3.75,[{f:'worktop-120',as:'low'},.35,{p:'fridge'},...(r.has('fridge')?[]:['glass-case-drinks'])]);r.prop('teapot-manual',back.names.low,.2,0);r.f('popcorn-case',r.local(back.names.low||{x:0,z:0}).x-.25,.36,0,{e:.905,mount:'surface',quiet:true});
  if(c){r.stand(c,4.4,1.2,0,'stand-touch-low','barista');r.front(c,'stand-pay','customer',{tx:.25});}
  r.zone('table');const t=r.table('table-cafe-round',5.2,4.35,'cafe-metal',{e:1,west:1});r.prop('cup-paper',t.table);r.sit(t.w[0],'sit-snack','student');r.sit(t.e[0],'sit-phone','customer');kiosk(r,3.0,2.2,0,{role:'student'});void d;
 },
 'model-house':r=>{
  const {w,d}=r;r.zone('screens');if(r.has('led'))r.tile(['led'],'back',2.05,4,2,{y:1.6});if(r.has('videowall'))r.tile(['videowall'],'back',5.5,2,2,{y:1.55});const s=r.row(['signage','tv'],'back',1.8,5.0,{y:1.6,max:1})[0]||r.inRoom().find(o=>o.mount==='wall');
  r.zone('model');const m=r.f('scale-model-table',2.6,2.7);if(m){r.stand(m,2.0,3.6,180,'stand-photo','customer');r.stand(m,2.85,3.62,180,'stand-look','shopper');r.stand(m,3.98,2.75,90,'stand-tablet-show','retailer');}
  r.zone('consult');const t=r.table('table-cafe-round',5.5,3.85,'visitor-cantilever',{n:1,s:1});r.prop('catalog-paper',t.table);r.sit(t.n[0],'sit-tablet-show','banker');r.sit(t.s[0],'sit-listen','customer');
  r.zone('kitchen');const f=r.p('fridge',.4,3.9,270,{alt:[[.4,4.4,270]]});if(f)r.front(f,'stand-door','customer');r.zone('plant');r.f('plant-tall',w-.42,.42,0,{quiet:true});void s;void d;
 },
};
