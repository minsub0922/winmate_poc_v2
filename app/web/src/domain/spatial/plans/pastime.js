// 먹고 놀고 치르는 곳 — 드라이브스루 · 업태별 식당 · 식품 제조 · 무인 매장 · 놀이 매장 · 예식과 장례 · 주유와 세차 · 네일숍
import {kiosk} from './public.js';

export const PLANS={
 // ── 패스트푸드 ──
 'drive-thru':r=>{
  // 주문판을 지나 픽업 창구 앞에 선 승용차 — 창 안의 직원이 음식을 건네고, 헤드셋을 낀 직원은 다음 차의 주문을 받는다
  r.zone('lane');r.f('dt-burger-line',4.55,.36);const w=r.f('dt-wall',4.55,1.96);r.mountOn(w,['outled'],{cols:2,rows:1,dx:1.46,dz:-.02,e:1.18});if(w)r.stand(w,3.62,1.38,0,'stand-tray','barista');
  r.f('dt-lane',3.4,3.5);r.f('car-sedan-blue',3.35,3.5,270);r.f('dt-clearance',.3,3.5,270);
  r.zone('order');r.atLeast('outsign',2);const b=r.f('dt-board',.92,1.15);r.mountOn(b,['outsign'],{cols:1,rows:2,e:.68,dz:.045});if(b)r.stand(b,1.98,1.85,40,'stand-earbuds','barista');r.f('dt-intercom',.35,1.68);
  r.zone('hedge-a');r.f('flower-planter',1.55,5.44);r.zone('hedge-b');r.f('flower-planter',5.5,5.42);
 },
 'pickup-zone':r=>{
  // 봉투가 채워진 픽업 선반 앞에서 배달원이 휴대폰으로 주문을 맞춰 본다 — 창밖에는 배달 오토바이. 카운터에서는 포장 손님이 음식을 받는다
  r.zone('rack');const k=r.f('pickup-rack',1.85,.27);if(k)r.stand(k,1.55,1.2,180,'stand-scan','courier');r.f('pickup-mark-rider',1.7,1.45);r.f('rider-bag',2.75,1.3,0);
  r.zone('screens');r.wall(['signage'],'back',4.35,{y:1.7});r.zone('window');r.pin('scooter-window','left',3.1,.55);r.f('bench-upholstered',.36,3.1,270);
  r.zone('self');const b=r.f('worktop-90',6.15,.36);r.prop('soda-fountain',b,-.12,0);r.prop('cup-paper',b,.3,.05);
  r.zone('desk');const c=r.f('counter',4.75,2.55);r.on(c,['tablet'],-.75,-.05,{rot:180});r.f('pickup-mark-guest',4.85,3.75);if(c){r.stand(c,4.9,1.85,0,'stand-tray','barista');r.stand(c,4.85,3.4,180,'stand-look','customer');}
  kiosk(r,1.75,4.5,0,{role:'shopper'});
 },
 // ── 업태별 식당 ──
 'sushi-bar':r=>{
  // 편백 카운터 너머에서 요리사가 초밥을 쥐고, 손님은 나무 의자에 나란히 앉아 받아 먹는다. 뒤는 노렌을 친 주방 문과 사케 선반
  r.zone('back');const l=r.line('back',.12,[{p:'fridge'},.03,{f:'worktop-180',as:'top'}]);if(l.names.top){r.pin('sushi-sake-shelf','back',r.local(l.names.top).x,1.28);r.prop('food-prep-board',l.names.top,-.4,.02);}
  r.zone('door');r.pin('sushi-noren','back',4.75,0);for(const x of [3.4,6.1])r.pin('sushi-lantern','back',x,1.35);r.zone('art');r.pin('sushi-fish-print','left',2.7,1.05);
  r.zone('bar');const c=r.f('sushi-counter',3.4,3.5),s=[-1.65,-.55,.55,1.65].map(dx=>r.face(r.f('sushi-stool',3.4+dx,4.3,180),c,'dine'));r.on(c,['tablet'],0,.34);
  if(c)r.stand(c,3.7,2.68,0,'stand-both-mid','itamae');r.sit(s[1],'sit-eat','customer');r.sit(s[2],'sit-drink','shopper');r.zone('plant');r.f('plant-tall',.5,5.25);
 },
 'bbq-hall':r=>{
  // 숯불 화로 식탁 위로 배기관이 내려오고, 직원이 집게로 고기를 구워 준다. 겉옷은 냄새가 배지 않게 의류관리기에 건다
  r.zone('drinks');r.f('glass-case-drinks',.75,.38);r.zone('screens');r.wall(['tv'],'back',2.75,{y:1.6});r.pin('bbq-meat-chart','left',2.05,.95);r.zone('coat');const a=r.p('airdresser',4.75,.32,0);if(a){r.front(a,'stand-hang','customer');r.pin('shirt-hook','back',5.5,.75,{quiet:true});r.pin('shirt-hook','back',6.2,.75,{quiet:true});}
  r.zone('table-a');const A=r.table('bbq-table',1.6,3.4,'bbq-stool',{n:2,s:2,pitch:.66,gap:.12});r.f('bbq-exhaust',2.93,3.4,0,{mount:'wall',e:1.24});r.sit(A.s[1],'sit-eat','office');r.sit(A.n[0],'sit-drink','office');if(A.table)r.stand(A.table,.62,3.86,232,'stand-both-mid','waiter');
  r.zone('table-b');const B=r.table('bbq-table',4.75,3.4,'bbq-stool',{n:2,s:2,pitch:.66,gap:.12});r.on(B.table,['tablet'],.1,.3,{quiet:true});r.sit(B.s[0],'sit-eat','customer');
 },
 'beer-hall':r=>{
  // 구리 양조 탱크 앞 바에서 맥주를 따르고, 긴 식탁의 손님들은 큰 화면의 경기를 보며 잔을 든다
  r.zone('bar');r.f('beer-tanks',1.25,.56);r.p('fridge',2.68,.42,0);const b=r.f('beer-bar',1.75,2.4);if(b)r.stand(b,1.55,1.65,0,'stand-both-mid','waiter');const st=[.75,1.55,2.35].map(x=>r.face(r.f('bar-pedestal',x,3.15,180),b,'dine'));r.sit(st[1],'sit-drink','office');
  r.zone('screens');const s=r.tile(['videowall'],'back',4.95,3,2,{y:1.62});r.pin('beer-sign','left',3.1,1.0);
  r.zone('a');const t=r.f('beer-table',5.05,2.55),n=r.face(r.f('bench',5.05,1.85,0),t,'dine'),q=r.face(r.f('bench',5.05,3.25,180),t,'dine');r.sit(q,'sit-cheer','customer',{dx:-.4,uses:s?[s.id]:[]});r.sit(q,'sit-cheer','student',{dx:.4,uses:s?[s.id]:[]});r.sit(n,'sit-drink','shopper',{dx:.35});
  r.zone('b');const u=r.f('beer-table',5.4,4.85);r.on(u,['tablet'],-.95,-.2,{quiet:true});r.f('bench',5.4,4.15,0);r.f('bench',5.4,5.5,180);r.zone('sound');if(r.has('speaker')){const p=r.f('speaker-stand',.45,4.75,270);r.on(p,['speaker'],0,0);}
 },
 // ── 뷰티 ──
 'nail-shop':r=>{
  // 색색의 매니큐어 벽 앞 — 관리사가 마주 앉은 손님의 손톱을 칠하고, 다른 손님은 발을 담근 채 태블릿으로 무늬를 고른다
  r.zone('wall');r.line('back',.25,['nail-polish-wall',.06,'nail-polish-wall']);r.zone('screens');r.wall(['tv'],'back',5.45,{y:1.6});r.zone('sign');r.pin('nail-hand-sign','left',1.6,.95);
  r.zone('table-a');const d=r.f('nail-table',3.3,2.95),a=r.face(r.f('care-saddle',3.3,2.32,0),d,'work'),b=r.face(r.f('dining-arm',3.3,3.65,180),d,'dine');r.sit(a,'sit-keys','designer');r.sit(b,'sit-treat','customer');
  r.zone('table-b');const e=r.f('nail-table',5.55,3.6);r.face(r.f('care-saddle',5.55,2.97,0),e,'work');r.face(r.f('dining-arm',5.55,4.3,180),e,'dine');
  r.zone('foot');const p=r.f('nail-pedicure',.95,3.5,270);r.f('nail-pedicure',.95,4.75,270);r.sit(p,'lounge-tablet','customer');r.zone('air');r.p('purifier',6.55,.3);
 },
 // ── 센트럴키친 ──
 'pack-line':r=>{
  // 벨트를 지나는 도시락에 반찬을 채우는 작업자 — 밀봉기를 나온 도시락은 태블릿으로 검수한다. 뒤는 저온실 문과 반찬 통
  r.zone('cold');r.pin('cold-door','back',1.4,0);r.zone('screens');r.wall(['signage'],'back',4.0,{y:1.62});r.zone('wash');r.line('back',5.1,['sink-steel']);
  r.zone('line');const l=r.f('meal-line',3.2,3.2);r.f('meal-tubs',1.6,1.62);if(l){r.stand(l,1.25,2.55,0,'stand-both-mid','cleanroom');r.stand(l,2.55,2.55,0,'stand-both-mid','cleanroom');r.stand(l,5.3,3.95,170,'stand-tablet','cleanroom');}
  r.zone('out');r.f('meal-crates',5.9,5.1);r.zone('tubs');r.f('meal-tubs',1.3,4.85);r.zone('air');r.p('purifier',6.55,2.0,0);
 },
 'roastery':r=>{
  // 붉은 로스터의 냉각판에서 볶은 원두가 식는다 — 로스터는 태블릿으로 볶음 곡선을 보고, 커핑 테이블에서는 맛을 견준다
  r.zone('roaster');const m=r.f('roast-machine',1.5,1.14);if(m)r.stand(m,2.75,2.05,130,'stand-tablet','barista');
  r.zone('sacks');r.f('roast-sacks',1.0,3.45);r.f('roast-sacks',1.0,4.95,180);r.zone('shelf');r.pin('roast-shelf','back',4.15,.55);
  r.zone('desk');const s=r.desk('desk-compact',6.1,.45,'office-mesh','back');r.screen(s,['monitor']);
  r.zone('cup');const t=r.f('roast-cupping',4.7,3.6);if(t){r.stand(t,4.45,4.35,180,'stand-taste','customer');r.stand(t,5.0,2.85,0,'stand-both-mid','barista');}
 },
 'ghost-kitchen':r=>{
  // 한 주방을 세 가게가 나눠 쓴다 — 칸마다 후드와 인덕션, 창구마다 다른 그림과 주문 태블릿. 배달원은 창구 앞에서 주문을 맞춘다
  r.atLeast('induction',3);r.atLeast('hood',3);r.atLeast('tablet',3);r.zone('stalls');const pass=['chicken','pizza','noodle'].map((kind,i)=>{
   const x=1.02+i*1.97,c=r.f('prep-steel',x-.03,.4);r.on(c,['induction'],-.3,.05);r.wall(['hood'],'back',x-.33,{e:1.5});r.prop(['food-prep-board','bread-tray','food-stew-pot'][i],c,.45,.05);r.f('ghost-wall',x+.96,1.0,90);
   const q=r.f('ghost-pass-'+kind,x,2.4);r.on(q,['tablet'],-.72,.0,{rot:180});if(c)r.stand(c,x-.33,1.12,i===1?0:180,i===1?'stand-both-mid':'stand-cook',i===1?'baker':'chef');return q;});
  r.p('fridge',6.42,.42,0);if(pass[1])r.stand(pass[1],3.95,3.2,180,'stand-scan','courier');r.zone('bag');r.f('pickup-mark-rider',3.75,3.9);r.f('rider-bag',4.75,3.75,0);
  r.zone('racks');r.f('food-stock-shelf',.25,4.2,270);r.zone('wait');r.f('bench-upholstered',5.4,5.2,180);
 },
 // ── 무인 매장 ──
 'freezer-store':r=>{
  // 냉동 진열장이 줄지은 가게 — 아이가 통에서 아이스크림을 고르고 엄마는 곁에서, 다른 손님은 키오스크에서 셈한다
  r.zone('sign');r.pin('icecream-sign','back',.85,.55);r.zone('snack');r.line('back',1.75,['snack-shelf',.04,'snack-shelf']);r.zone('screens');r.wall(['tv'],'back',4.65,{y:1.6});r.zone('cold');r.p('fridge',5.9,.42,0);r.pin('icecream-dots','left',4.3,1.05);
  r.zone('wall');r.f('icecream-chest',.46,2.55,270);r.f('icecream-chest',.46,4.35,270);
  r.zone('island');const b=r.f('icecream-chest',2.6,3.32);r.f('icecream-chest',2.6,2.45);r.f('icecream-chest',4.33,2.45);r.f('icecream-chest',4.33,3.32);if(b){r.stand(b,2.4,4.05,180,'stand-touch-mid','child',{scale:.72});r.stand(b,3.1,4.15,165,'stand-look','mother');}
  kiosk(r,6.0,3.9,0,{role:'student',pose:'stand-pay'});
 },
 'photo-booth':r=>{
  // 분홍 커튼 앞에서 두 친구가 촬영기를 보고 포즈를 잡는다. 옆은 커튼을 친 사진 부스와 네 컷 사진 벽, 앞은 소품 선반
  r.zone('studio');const b=r.f('selfie-back',1.75,.16);r.f('selfie-side',.5,.98,270);r.f('selfie-cam',2.0,2.75,190);if(b){r.stand(b,1.35,1.0,350,'stand-cheer','student');r.stand(b,2.1,1.0,10,'stand-greet','student');}
  r.zone('cabin');r.f('selfie-cabin',4.35,.62);r.zone('strips');r.pin('selfie-strips','left',2.95,.85);r.zone('screens');r.wall(['signage'],'back',6.1,{y:1.6});
  r.zone('props');r.f('selfie-props',.22,4.68,270);r.zone('deco');const d=r.f('table-bar-high',1.98,4.8);r.prop('pen-cup',d,-.45,-.05);r.prop('basket-small',d,.1,0);r.prop('pencil-pair',d,-.2,.1);kiosk(r,5.4,3.6,0,{role:'shopper'});
 },
 'self-storage':r=>{
  // 주황 셔터가 늘어선 창고 — 문을 연 칸에 상자를 나르고, 다른 이용자는 휴대폰으로 제 칸의 잠금을 푼다
  r.zone('units');const u=r.f('storage-units-open',1.66,.5),v=r.f('storage-units',4.97,.5);if(u)r.stand(u,2.35,1.75,180,'stand-carry','customer');if(v)r.stand(v,5.5,1.45,180,'stand-pay','shopper');
  r.zone('left');r.f('storage-units',.5,3.65,270);r.zone('cart');r.f('storage-cart',3.55,2.55,250);
  kiosk(r,5.7,3.9,0,{role:'customer'});r.zone('air');r.p('purifier',6.55,2.4,0);
 },
 // ── 놀이 매장 ──
 'karaoke-room':r=>{
  // 미러볼 아래 두 사람이 마이크를 잡고 노래하고, 소파의 친구는 손을 들어 흥을 돋운다
  r.zone('screens');const t=r.wall(['tv'],'back',3.0,{y:1.62});r.f('karaoke-rack',3.0,.3);r.f('karaoke-ball',5.0,.52,0,{mount:'wall',e:1.62});r.pin('karaoke-neon','left',2.5,1.35);if(r.atLeast('speaker',2))for(const x of [1.2,6.25]){const p=r.f('speaker-stand',x,.45);r.on(p,['speaker'],0,0);}
  r.zone('sofa');r.f('karaoke-spots',4.1,3.1);const a=r.f('karaoke-sofa',.5,2.95,270);r.f('karaoke-sofa',1.57,4.98,180);r.f('karaoke-table',2.1,3.15,90);r.sit(a,'sit-cheer','student',{dx:.35,uses:[]});r.sit(a,'sit-drink','student',{dx:-.5});
  if(t){r.stand(t,4.2,2.6,35,'stand-mic','student',{uses:[t.id],zone:'sofa'});r.stand(t,5.15,2.95,55,'stand-mic','customer',{uses:[t.id],zone:'sofa'});}
 },
 'vr-arcade':r=>{
  // 헤드셋을 쓴 손님이 빛나는 원 안에서 몸을 움직이고, 옆에서는 운전대를 잡고 경주한다. 벽을 따라 오락기와 인형 뽑기
  r.zone('claw');r.line('back',.95,['arcade-claw',.06,'arcade-claw']);r.zone('screens');r.wall(['signage'],'back',4.05,{y:1.62});r.pin('arcade-neon','back',5.85,1.3);
  r.zone('arcade');const c=['arcade-blue','arcade-red','arcade-green'].map((id,i)=>r.f(id,.45,2.05+i*.86,270));if(c[1])r.stand(c[1],1.12,2.91,90,'stand-both-mid','student');
  r.zone('vr');r.f('arcade-vr-pad',3.15,3.45);const v=r.f('arcade-vr-pole',3.15,2.1);if(v)r.stand(v,3.15,3.45,30,'stand-xr','customer');
  r.zone('race');const s=r.desk('arcade-race-desk',5.55,2.0,'arcade-race-seat','back',{gap:.02}),m=r.screen(s,['monitor'],0,{bare:true,edge:.03});if(s)r.sit(s.chair,'sit-wheel','student',{uses:m?[m.id]:[]});
  r.zone('claw-b');r.f('arcade-claw',6.15,5.15,0,{quiet:true});
 },
 'bowling-alley':r=>{
  // 레인 앞에서 몸을 숙여 공을 굴리고 친구는 두 팔을 들어 응원한다 — 핀 위 큰 화면에는 점수
  r.zone('lanes');r.f('bowl-lanes',3.2,2.7);r.f('bowl-pins',3.2,.42);const v=r.tile(['videowall'],'back',3.2,3,2,{e:1.03});const b=r.f('bowl-return',5.75,4.6);if(b){r.stand(b,1.9,4.4,180,'bowl-roll','customer');r.stand(b,4.55,4.3,200,'stand-cheer','student',{uses:v?[v.id]:[]});}
  r.zone('balls');r.f('bowl-rack',.33,2.75,270);r.zone('screens');r.wall(['signage'],'left',1.35,{y:1.6});r.zone('sound');if(r.has('speaker')){const p=r.f('speaker-stand',6.35,.5);r.on(p,['speaker'],0,0);}
  r.zone('seat');const s=r.f('bench-upholstered',.5,4.85,270);r.sit(s,'sit-drink','shopper');
 },
 'billiard-hall':r=>{
  // 초록 당구대에 몸을 굽혀 큐를 겨누는 손님과 지켜보는 상대 — 벽에는 큐 걸이와 점수판
  r.zone('table');const t=r.f('bill-table',3.35,3.5);if(t){r.stand(t,1.68,3.45,270,'cue-shot','customer');r.stand(t,3.75,2.45,10,'stand-drink','student');}
  r.zone('wall');r.pin('bill-cues','back',1.2,.35);r.pin('bill-score','back',2.95,1.2);r.zone('screens');r.wall(['tv'],'back',4.75,{y:1.6});r.zone('cold');r.p('fridge',6.3,.42,0);
  r.zone('bar');const h=r.table('table-bar-high',5.88,3.3,'bar-pedestal',{n:1,s:1,gap:.12});r.prop('cup-tumbler',h.table,-.3,0);r.prop('cup-tumbler',h.table,.25,.08);r.sit(h.s[0],'sit-view','office');r.zone('sofa');r.f('sofa',1.35,5.2,180);
 },
 'party-room':r=>{
  // 풍선 아치 아래 생일상 — 고깔모자와 촛불 앞에서 아이들이 손을 들고, 엄마는 휴대폰으로 사진을 찍는다
  r.zone('arch');r.f('balloon-arch',3.3,.4);r.pin('party-pennants','back',3.3,1.35);r.zone('table');const t=r.f('party-table',3.3,2.25),n=[-.7,0,.7].map(dx=>r.face(r.f('kids-chair',3.3+dx,1.5,0),t,'dine')),s=[-.7,.7].map(dx=>r.face(r.f('kids-chair',3.3+dx,3.0,180),t,'dine'));
  r.sit(n[1],'sit-cheer','child',{scale:.68});r.sit(n[2],'sit-drink','child',{scale:.66});r.sit(s[0],'sit-eat','child',{scale:.66});if(t)r.stand(t,4.6,3.75,155,'stand-photo','mother');
  r.zone('screens');r.wall(['tv'],'left',2.0,{y:1.5});r.zone('gifts');r.f('party-gifts',5.85,.7);r.zone('cold');r.p('minifridge',6.5,1.65,90);r.zone('pool');r.f('ball-pool',1.25,4.55);
  r.zone('sound');if(r.has('speaker')){const p=r.f('speaker-stand',.45,.5);r.on(p,['speaker'],0,0);}r.zone('air');r.p('purifier',6.55,3.2,0);
 },
 'comic-cafe':r=>{
  // 두 층 굴방 어귀에 앉아 만화를 읽고, 가운데 낮은 탁자에서는 태블릿으로 규칙을 보며 보드게임을 한다
  r.zone('nook');const n=r.f('comic-nook',1.95,.8);r.floor(n,2.78,1.32,0,'floor-read','student');r.zone('shelf');r.line('back',3.9,['comic-shelf']);r.zone('cold');r.p('fridge',6.1,.42,0);r.zone('shelf-left');r.line('left',2.1,['comic-shelf']);r.pin('comic-panels','left',4.75,.95);
  r.zone('game');r.f('rug-round',3.0,3.35);const t=r.f('comic-game-table',3.0,3.35);r.on(t,['tablet'],.42,.1);r.floor(t,3.3,4.22,180,'floor-sit','customer');r.floor(t,1.95,3.35,270,'floor-play','customer');
  r.zone('bag');const b=r.f('comic-beanbag',5.35,3.0,300);r.f('comic-beanbag',5.4,4.5,240);r.sit(b,'lounge-phone','student');kiosk(r,1.55,5.05,0,{role:'customer'});r.zone('air');r.p('purifier',6.55,1.75,0);
 },
 // ── 예식 · 장례 ──
 'wedding-hall':r=>{
  // 꽃 아치 앞에 선 신부와 신랑 — 꽃잎을 뿌린 버진로드 양쪽에서 하객이 손뼉을 치고 바라본다
  const {w}=r;r.zone('stage');const s=r.wall(['ledwall'],'back',w/2,{y:1.36});r.f('wed-arch',w/2,.72);r.f('wed-aisle',w/2,3.42);const c=r.f('wed-cake',5.35,1.75);r.f('wed-flowers',1.5,1.35);
  for(const z of [2.45,3.55])for(const x of [-1,1])r.f('wed-post',w/2+x*.92,z);if(c){r.stand(c,w/2-.42,1.75,348,'stand-rest','bride');r.stand(c,w/2+.36,1.72,12,'stand-rest','groom');}
  const q=r.seats('wed-chair',[.75,1.35,1.95,4.85,5.45,6.05],[3.05,4.05,5.05],180,s);r.sit(q[2],'sit-view','shopper');r.sit(q[3],'sit-view','customer');r.sit(q[7],'sit-view','office');r.sit(q[10],'sit-listen','senior');
  if(r.atLeast('speaker',2))for(const [i,x]of [.4,w-.4].entries()){r.zone('sound-'+i);const p=r.f('speaker-stand',x,.45);r.on(p,['speaker'],0,0);}
 },
 'bride-room':r=>{
  // 꽃을 두른 배경 앞 소파에 드레스 자락을 펼친 신부 — 친구는 휴대폰으로 사진을 찍고, 도우미는 하객 옷을 의류관리기에 건다
  r.zone('sofa');r.f('wed-backdrop',3.0,.12);const s=r.f('wed-sofa',3.0,1.27);for(const x of [1.34,4.66])r.f('wed-flowers',x,.72);r.sit(s,'sit-view','bride',{uses:[]});r.f('camera-tripod',4.55,3.55,150);if(s)r.stand(s,3.2,3.8,176,'stand-photo','customer');
  r.zone('dress');const a=r.p('airdresser',6.35,.34,0);if(a)r.front(a,'stand-hang','coatkeeper');r.f('wed-gowns',6.35,2.75,90);
  r.zone('vanity');const v=r.f('vanity-station',.28,2.6,270);r.face(r.f('dining-upholstered',.95,2.6,90),v,'work');r.zone('screens');r.wall(['tv'],'left',4.25,{y:1.55});r.zone('guest');r.f('sofa-single',1.5,5.0,200);r.f('table-side',2.3,5.15);r.zone('air');r.p('purifier',6.55,4.5,0);
 },
 'funeral-altar':r=>{
  // 흰 국화와 영정 앞 돗자리에서 조문객이 절하고, 상주는 곁에 서서 맞는다
  r.zone('altar');const a=r.f('mourn-altar',3.4,.66);r.f('mourn-mat',3.4,2.5);r.floor(a,3.4,2.65,180,'floor-bow','mourner');if(a){r.stand(a,5.25,2.45,90,'stand-rest','mourner');r.stand(a,5.3,3.2,90,'stand-greet','mourner');}
  r.zone('wreath-a');r.f('mourn-wreath',.6,.75);r.f('mourn-wreath',.6,1.75);r.zone('wreath-b');r.f('mourn-wreath',6.15,.75);r.zone('screens');r.wall(['signage'],'left',3.55,{y:1.5});
  r.zone('desk');r.f('mourn-desk',1.35,4.85);r.zone('air');r.p('purifier',6.55,4.6,0);
 },
 'mourner-dining':r=>{
  // 낮은 상에 둘러앉아 식사하는 검은 옷의 조문객 — 도우미가 쟁반을 나르고, 뒷벽 준비대에는 냉장고와 식기세척기
  r.zone('kitchen');const l=r.line('back',.12,[{p:'fridge'},{f:'worktop-sink',as:'sink'},{p:'dishwasher'},{f:'worktop-120',as:'top'}]);r.prop('food-stew-pot',l.names.top,-.25,0);r.prop('dish-bowl',l.names.top,.25,.05);r.zone('screens');r.wall(['tv'],'back',5.2,{y:1.6});r.zone('wreath');r.f('mourn-wreath',6.35,.45);
  const at=[[1.75,2.55],[5.0,2.55],[5.0,4.6]].map(([x,z],i)=>{r.zone('table-'+i);const t=r.f('mourn-table',x,z);for(const [dx,dz]of [[-.42,-.8],[.42,-.8],[-.42,.8],[.42,.8]])if(!(i===0&&dx<0&&dz>0)&&!(i===0&&dx>0&&dz<0)&&!(i===1&&dx<0&&dz<0))r.f('floor-cushion',x+dx,z+dz,0,{decor:true,quiet:true});return t;});
  r.floor(at[0],1.33,3.3,180,'floor-eat','mourner');r.floor(at[0],2.17,1.8,0,'floor-eat','mourner');r.floor(at[1],4.58,1.8,0,'floor-sit','mourner');if(at[0])r.stand(at[0],3.35,3.3,60,'stand-tray','waiter');
  r.zone('shoes');r.f('mourn-shoes',.2,4.6,270);
 },
 'memorial-hall':r=>{
  // 불 켠 칸마다 유골함을 모신 봉안 벽 — 가족이 손을 모으고 서 있고, 다른 유족은 키오스크로 자리를 찾는다
  r.zone('wall-left');r.f('urn-niches',.22,2.7,270);r.zone('wall');r.f('urn-niches',1.75,.22);const b=r.f('urn-niches',5.0,.22);r.f('urn-offering',3.38,1.1);if(b){r.stand(b,4.7,1.35,182,'stand-rest','customer');r.stand(b,5.35,1.4,176,'stand-rest','mourner');}
  kiosk(r,5.6,3.9,0,{role:'senior'});r.zone('bench');r.f('bench-upholstered',2.5,3.6,180);r.zone('sign');r.wall(['signage'],'left',5.02,{y:1.5});
 },
 // ── 주유 · 세차 ──
 'gas-station':r=>{
  // 주유구에 노즐이 꽂힌 차 옆에서 운전자가 기름을 넣고, 다른 손님은 가운데 섬의 키오스크로 셈한다. 뒤는 지붕, 오른쪽은 요금 탑
  r.zone('station');r.f('gas-lane',3.435,2.95);r.f('gas-canopy',2.5,.72,0,{mount:'wall',e:2.56});for(const x of [.95,3.05])r.f('gas-post',x,.35);const t=r.f('gas-totem',5.95,.5);r.mountOn(t,['outled'],{cols:2,rows:1,dz:.1,e:1.42});
  const p=r.f('gas-pump-out',3.47,1.28,270);r.f('gas-car',1.555,3.505);if(p)r.stand(p,3.08,2.2,97,'stand-touch-low','customer');
  if(r.has('kiosk')){const k=r.on(r.f('kiosk-stand',3.92,2.75,270),['kiosk'],0,0);r.front(k,'stand-pay','shopper');}r.post(['outsign'],3.92,4.35,0);
 },
 'car-wash':r=>{
  // 거품을 덮어쓴 차에 고압 물을 뿌리고, 보닛은 스펀지로 닦는다. 요금 기둥에서는 휴대폰으로 셈한다
  r.zone('bay');r.f('wash-floor',3.0,2.75);const b=r.f('wash-bay',2.95,.32);r.mountOn(b,['outsign'],{dz:-.03,e:1.42});r.f('wash-boom',1.55,1.3,0,{mount:'wall',e:1.68});const c=r.f('wash-foam-car',3.0,2.6,270);
  if(c){r.stand(c,2.25,4.6,180,'stand-spray','customer');r.stand(c,5.75,2.9,90,'stand-both-mid','shopper');}r.f('wash-bucket',6.0,3.6,0);
  r.zone('pay');const p=r.f('wash-post',6.42,.6);if(p)r.front(p,'stand-pay','customer');r.zone('vacuum');r.f('wash-vacuum',5.6,5.0);
 },
};
export const CAST={
 'drive-thru':[2,'stand-tray','stand-earbuds'],'pickup-zone':[3,'courier','barista','customer'],'gas-station':[2,'stand-touch-low','stand-pay'],'car-wash':[3,'stand-spray','stand-both-mid','stand-pay'],
 'sushi-bar':[3,'itamae','sit-eat','sit-drink'],'bbq-hall':[3,'waiter','sit-eat #table-a','stand-hang'],'beer-hall':[3,'waiter','sit-cheer','sit-drink'],'nail-shop':[3,'designer','sit-treat','lounge-tablet'],
 'pack-line':[3,'cleanroom','cleanroom stand-tablet'],'roastery':[2,'stand-tablet','stand-taste'],'ghost-kitchen':[3,'chef','baker','courier'],
 'freezer-store':[3,'child','mother','stand-pay'],'photo-booth':[3,'stand-cheer','stand-greet','@*kiosk'],'self-storage':[2,'stand-carry','stand-pay'],
 'karaoke-room':[3,'student stand-mic','customer stand-mic','sit-cheer'],'comic-cafe':[3,'floor-read','floor-play','floor-sit'],
 'vr-arcade':[3,'stand-xr','sit-wheel','stand-both-mid'],'bowling-alley':[3,'bowl-roll','stand-cheer','sit-drink'],'billiard-hall':[3,'cue-shot','stand-drink','sit-view'],'party-room':[3,'child sit-cheer','mother','child sit-drink'],
 'wedding-hall':[4,'bride','groom','shopper sit-view','customer sit-view'],'bride-room':[3,'bride','stand-photo','stand-hang'],'funeral-altar':[2,'floor-bow','mourner stand-rest'],'mourner-dining':[3,'mourner floor-eat','mourner floor-eat','stand-tray'],'memorial-hall':[3,'customer','mourner','@*kiosk'],
};
export const INTERIORS={
 'drive-thru':{wall:null,floor:['paver','#c9c8c1']},
 'pickup-zone':{wall:['paint','#f3ead8'],floor:['tile','#dcd8cd'],accent:['paint','#a9d3cb']},
 'gas-station':{wall:null,floor:['asphalt','#b5b9b9']},
 'sushi-bar':{wall:['paint','#e6dcc6'],floor:['tile','#b9b3a8'],accent:['slat','#cfb48e']},
 'bbq-hall':{wall:['brick','#dcc3ad'],floor:['concrete','#b9b5ad']},
 'beer-hall':{wall:['paint','#cdd6c6'],floor:['plank','#a98a6b'],dado:['wood','#8f6f52',1.1]},
 'nail-shop':{wall:['paint','#f5e6e4'],floor:['marble','#ece7e2'],accent:['stripe','#ecd3d3']},
 'pack-line':{wall:['panel','#e3ecea'],floor:['epoxy','#a9c6bd'],dado:['panel','#7fb3a9',1.1]},
 'roastery':{wall:['brick','#dcc6b1'],floor:['concrete','#b9b4ab'],accent:['paint','#cfc4b4']},
 'ghost-kitchen':{wall:['subway','#f1f3f0'],floor:['tile-small','#c9cbc6']},
 'freezer-store':{wall:['paint','#dff0ee'],floor:['tile-small','#e4e6e2'],accent:['stripe','#f3d3da']},
 'photo-booth':{wall:['paint','#ddd3ec'],floor:['terrazzo','#e6e0e0']},
 'self-storage':{wall:['panel','#e4e6e4'],floor:['rubber','#b9bfbf'],dado:['panel','#e3b27f',.9]},
 'karaoke-room':{wall:['acoustic','#d2bcd3'],floor:['carpet','#8f82a0'],dado:['panel','#93709b',1]},
 'comic-cafe':{wall:['paint','#f3e7c3'],floor:['plank','#d3b98f'],dado:['wood','#c2a077',.9]},
 'vr-arcade':{wall:['panel','#a9a6cf'],floor:['rubber','#7f7d98'],accent:['paint','#8c86bd']},
 'bowling-alley':{wall:['stripe','#d9dfea'],floor:['plank','#d9b98c']},
 'billiard-hall':{wall:['paint','#d3cbb4'],floor:['carpet','#8fa08f'],dado:['wood','#8a6a4c',1.1]},
 'party-room':{wall:['paint','#cfe8f0'],floor:['vinyl','#ead9c3'],dado:['paint','#f6c9b0',.8]},
 'wedding-hall':{wall:['stripe','#f3e9e1'],floor:['marble','#ece7e0']},
 'bride-room':{wall:['paint','#f3dfe0'],floor:['carpet','#d6c6c0'],dado:['panel','#fbf4ef',.9]},
 'funeral-altar':{wall:['panel','#d9d8d2'],floor:['plank','#b9a68c'],accent:['slat','#c3b49d']},
 'mourner-dining':{wall:['paint','#e6e0cf'],floor:['vinyl','#d9cfb8'],dado:['wood','#b39a78',.9]},
 'memorial-hall':{wall:['stone','#dfe2e2'],floor:['terrazzo','#d6d8d4']},
 'car-wash':{wall:null,floor:['concrete','#c3c8c9']},
};
export const SCREENS={menu:'drive-thru car-wash bbq-hall',queue:'pickup-zone',sports:'beer-hall billiard-hall',status:'pack-line',notice:'freezer-store funeral-altar',guide:'memorial-hall',poster:'photo-booth',movie:'bride-room party-room',photo:'mourner-dining nail-shop',advert:'vr-arcade',bowling:'bowling-alley',lyrics:'karaoke-room',wedding:'wedding-hall'};
export const DESKS={price:'roastery',game:'vr-arcade'};
export const ACTORS={'stand-earbuds':'barista','sit-keys':'designer','stand-mic':'customer*2 student*2','stand-greet':'student*2','stand-photo':'mother','floor-eat':'mourner*2'};
