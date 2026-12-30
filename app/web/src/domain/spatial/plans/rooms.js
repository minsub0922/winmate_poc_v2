// 머무는 방 — 객실 · 침실 · 생활관 · 거실 · 주방 · 탕비실
import {kitchenRun,pick,pointAt,serve,sofaGroup,tvWall} from './blocks.js';

/** 침대 하나 — 왼쪽 벽에 머리를 대고 놓는다(누운 사람과 화면이 함께 보이는 방향) */
function bedside(r,name,z,{tables=['back','front'],table='table-bedside',rug}={}){
 r.zone('bed');
 const [bw,,bl]=r.size(name),bed=r.f(name,bl/2+.03,z,270),tw=r.size(table)[0],out={bed};
 if(tables.includes('back'))out.back=r.f(table,.24,z-bw/2-tw/2-.05,270,{quiet:true});
 if(tables.includes('front'))out.front=r.f(table,.24,z+bw/2+tw/2+.05,270,{quiet:true});
 if(rug)r.f(rug,bl+.15,z,90,{quiet:true});
 return out;
}
function closet(r,from=.06){
 r.zone('closet');const line=r.line('back',from,['wardrobe-clothes',{p:'airdresser'}]);
 if(line.names.airdresser)r.pin('shirt-hook','back',line.end+.36,.75,{quiet:true}); // 곁에 걸린 재킷이 의류 관리기임을 알려 준다
 return {wardrobe:line.items[0],airdresser:line.names.airdresser,end:line.end};
}
export const BEDROOM_PLANS={
 'hotel-room':r=>{
  const {w,d}=r,{bed,front}=bedside(r,'bed-king',2.95,{rug:'rug-wool'}),c=closet(r),at=Math.max(3.25,c.end+.75);
  if(r.has('tv','signage')){
   r.zone('tv');const line=r.line('back',at,[{f:'tv-console',as:'console'},{p:'minifridge'}]),cx=r.local(line.names.console).x,tv=r.wall(['tv','signage'],'back',cx,{y:1.4});
   const chair=r.watch(r.f('sofa-single',cx-.1,3.35,180),tv);r.f('table-side',cx+.62,3.4,0,{quiet:true});
   if(tv)r.sit(chair,'lounge-remote','customer',{uses:[tv.id]});
  }else{ // 화면이 없는 침실은 화장대 겸 책상
   r.zone('desk');const s=r.desk('desk-compact',at+.75,.33,'dining-arm','back');r.prop('photo-frame',s?.desk,-.42,-.05);r.prop('vase-small',s?.desk,.42,-.08);r.sit(s?.chair,'sit-laptop','customer');r.line('back',at+1.8,[{p:'minifridge'}]);
  }
  r.zone('air');r.p('purifier',.24,d-.5,270,{alt:[[w-.24,1.35,90],[w-.24,1.9,90]]});
  // 짐 받침과 여행 가방은 들어서는 문 옆
  r.on(front,['tablet'],0,.02,{rot:0});r.zone('bag');r.f('table-hotel-luggage',w-.35,4.55,90,{quiet:true});r.f('suitcase-pair',5.55,4.7,0,{decor:true,quiet:true});
  // 객실의 주인공은 쉬는 손님이다 — 한 사람은 침대에 누워 휴대폰, 다른 한 사람은 화면 앞이나 옷장 앞
  r.bed(bed,'lie-phone','customer',{dx:-.42});void c;
 },
 'home-bedroom':r=>{
  const {w}=r,{bed}=bedside(r,'bed',3.05,{rug:'rug-wool'}),c=closet(r);
  r.zone('desk');const set=r.desk('desk-compact',4.75,.33,'taskchair','back'),screen=r.screen(set);
  r.f('bookshelf-filled',6.05,.21);r.prop('book-stack',set?.desk,-.42,.05);
  if(!screen)r.on(set?.desk,['laptop'],0,.05,{state:'open'});
  r.sit(set?.chair,screen?'sit-type':'sit-phone','student',{uses:screen?[screen.id]:[]});
  r.bed(bed,pick(r,['lie-phone','prone-phone']),'customer',{dx:-.3});
  // 침대와 마주 보는 창가 쪽의 쉬는 의자 — 스탠드는 의자 뒤에 두어 가리지 않게
  r.zone('rest');r.f('rug-round',5.3,3.7,0,{quiet:true});r.f('sofa-single',5.45,3.7,105,{quiet:true});r.f('floorlamp',6.35,3.0,0,{quiet:true});r.f('table-side',5.4,4.55,0,{quiet:true});
  if(c.airdresser)r.front(c.airdresser,'stand-hang','customer');void w;
 },
 'dress-bedroom':r=>{
  const {w}=r,{bed}=bedside(r,'bed',2.05,{rug:'rug-wool'});
  r.zone('closet');const line=r.line('back',2.75,['wardrobe-clothes',{p:'airdresser'},'wardrobe-clothes']);
  r.front(line.names.airdresser||line.items[0],'stand-hang','customer');
  r.zone('vanity');const v=r.desk('vanity-station',.28,4.55,'chair','left');r.prop('photo-frame',v?.desk,-.4,.05);
  r.bed(bed,'recline-phone','customer',{dx:-.3});
 },
 'studio-apt':r=>{
  const {w}=r;kitchenRun(r,{to:3.4});
  const {bed}=bedside(r,'bed-single',3.35,{tables:['back'],rug:'rug-bedside'});
  const {screen}=(r.zone('tv'),tvWall(r,5.4));const g=sofaGroup(r,5.4,3.3,{sofa:'sofa-modular',table:'table-nesting',rug:'rug-accent'});r.watch(g.sofa,screen);
  r.prop('cup-mug',g.table,.2,0);r.zone('closet');r.f('rail-clothes-loaded',.3,4.85,270);
  r.bed(bed,'prone-phone','customer');
 },
 'senior-room':r=>{
  const {w,d}=r,{bed}=bedside(r,'bed-care',2.9,{tables:['back']}),c=closet(r);
  r.zone('tv');const {screen}=tvWall(r,4.35),chair=r.watch(r.f('care-highback',4.3,2.85,180),screen);r.f('table-side',5.0,2.8);r.f('walker-frame',3.5,2.75,180);
  r.sit(chair,r.has('watch')?'sit-watch':'sit-remote','senior',{uses:screen?[screen.id]:[]});
  r.zone('bar');r.p('minifridge',w-.3,.26,0);
  r.pin('hand-rail','left',4.75,.8,{quiet:true});r.zone('sofa');const sofa=r.f('sofa-care',w-.45,d-1.75,90);r.sit(sofa,'lounge-phone','customer');r.bed(bed,screen?'recline-remote':'recline-phone','senior',{uses:screen?[screen.id]:[]});void c;
 },
 dorm:r=>{
  // 두 사람이 쓰는 방 — 침대와 책상이 둘씩
  const {w,d}=r,care=r.has('washer');r.zone('bed-a');const a=r.f('bed-single',1.06,1.35,270);r.f('rug-bedside',2.4,1.35,90,{quiet:true});
  r.zone('bed-b');const b=r.f('bed-single',1.06,4.05,270);r.f('rug-bedside',2.4,4.05,90,{quiet:true});
  r.zone('tv');r.row(['tv'],'left',2.0,3.4,{y:1.6,max:1});r.row(['tv'],'back',2.6,4.6,{y:1.75,max:1});
  r.zone('desk');const sets=[r.desk('desk-compact',3.08,.33,'taskchair','back'),care?(r.zone('desk-b'),r.desk('desk-compact',.33,2.7,'taskchair','left')):r.desk('desk-compact',4.32,.33,'taskchair','back')].filter(Boolean),one=sets[0];r.zone('desk');
  const tablet=r.on(one?.desk,['tablet'],0,.12);if(!tablet)r.on(one?.desk,['laptop','monitor'],0,0,{state:'open'});r.prop('book-stack',one?.desk,-.42,-.1);r.prop('book-stack',sets[1]?.desk,.42,-.1);
  r.sit(one?.chair,'sit-tablet','student',{uses:tablet?[tablet.id]:[]});r.bed(b,'prone-phone','student');void a;
  if(care){ // 공용 세탁 코너는 칸막이 너머
   r.zone('laundry');r.f('slat-screen',4.45,.9,90,{quiet:true});const l=r.line('back',4.86,[{p:'washer'},{p:'airdresser'}]);if(l.names.washer)r.front(l.names.washer,'squat-load','student');r.zone('cold');r.p('minifridge',.3,5.3,270,{alt:[[2.0,.27,0]]});r.zone('dry');r.f('drying-rack',5.2,3.9,0,{quiet:true});
  }else{r.line('back',5.12,['wardrobe-clothes']);r.zone('dry');r.f('drying-rack',4.9,3.8,0,{quiet:true});r.zone('cold');r.p('minifridge',w-.3,2.6,90);}void w;void d;
 },
 barracks:r=>{
  const {w,d}=r;r.zone('beds');const beds=[.95,3.15].map(z=>r.f('bed-bunk-steel',1.05,z,270));
  r.zone('lockers');r.line('left',3.86,['locker-barracks','locker-barracks']);
  // 화면은 뒷벽에 — 왼쪽 벽은 이층 침대에 가린다. 긴 의자가 화면을 마주 본다
  r.zone('tv');const screen=r.wall(['tv','signage'],'back',2.85,{y:1.6}),bench=r.watch(r.f('bench-upholstered',3.15,2.05,180),screen);
  r.sit(bench,'sit-view','soldier',{dx:-.42,uses:screen?[screen.id]:[]});r.sit(bench,'sit-phone','soldier',{dx:.42});
  // 세탁기는 칸막이 너머의 세탁 코너
  r.zone('wash');r.f('partition-acoustic',4.72,.66,90,{quiet:true});const line=r.line('back',5.06,[{p:'washer'},{p:'washer'}]);if(line.names.washer)r.front(line.names.washer,'squat-load','soldier');r.zone('cold');r.p('minifridge',w-.26,2.55,90,{alt:[[5.0,4.6,180]]});
  r.bed(beds[1],'lie-phone','soldier',{y:.53});r.bed(beds[0],'recline-phone','soldier',{y:1.53});void w;void d;
 },
 // ── 거실 ──
 'home-living':r=>{
  const {w,d}=r,show=/쇼룸/.test(r.room.name||'');r.zone('tv');const {screen}=tvWall(r,3.75),g=sofaGroup(r,3.75,3.85);r.watch(g.sofa,screen);
  r.prop('cup-mug',g.table,.3,.05);r.prop('book-stack',g.table,-.3,0);
  r.sit(g.sofa,show?'lounge-talk':'lounge-remote','customer',{dx:.55,uses:screen?[screen.id]:[]});
  if(show){ // 쇼룸 — 앉아 보는 고객 부부와 설명하는 상담사
   r.sit(g.sofa,'lounge-view','shopper',{dx:-.55,uses:screen?[screen.id]:[]});if(screen)r.stand(screen,5.15,1.35,330,'stand-tablet-show','designer',{uses:[screen.id]});
  }else{const arm=r.f('sofa-single',1.55,2.75,270);r.sit(arm,'lounge-phone','customer');if(g.table)r.floor(r.f('rug-circle',5.7,3.1,0,{quiet:true}),5.65,3.05,200,'floor-tablet','student',{scale:.74});}
  if(r.has('airdresser')){r.zone('closet');const l=r.line('left',show?1.2:3.35,['wardrobe-clothes',{p:'airdresser'}]);if(show&&l.names.airdresser)r.front(l.names.airdresser,'stand-hang','customer');}
  else{r.zone('books');r.f('bookshelf-filled',.21,4.55,270);}
  r.zone('plant');r.f('plant',.42,.42);r.zone('air');r.p('purifier',w-.25,.25);void d;
 },
 'suite-lounge':r=>{
  // 스위트 — 거실의 소파와 화면, 라운지면 나무 루버 너머로 침대가 보인다
  const {w,d}=r,club=/라운지/.test(r.room.name||'');r.zone('tv');const {screen}=tvWall(r,club?4.6:3.9),g=sofaGroup(r,club?4.6:3.9,3.8,{table:'table-sofa-round'});r.watch(g.sofa,screen);r.prop('vase-small',g.table);
  r.sit(g.sofa,'lounge-remote','customer',{dx:.55,uses:screen?[screen.id]:[]});r.sit(g.sofa,'lounge-phone','customer',{dx:-.55});
  r.zone('closet');const c=r.line('back',.06,[{p:'airdresser'}]);if(c.names.airdresser){r.front(c.names.airdresser,'stand-hang','customer');r.pin('shirt-hook','back',c.end+.36,.75,{quiet:true});}
  if(club){r.zone('bed');const b=r.f('bed-king',1.1,3.55,270);r.f('table-bedside',.24,2.3,270,{quiet:true});r.f('slat-screen',2.68,3.45,90,{quiet:true});r.zone('tv2');r.wall(['tv'],'back',2.35,{y:1.5});void b;}
  else{ // 두 번째 화면은 그 앞의 의자가 본다
   r.zone('tv2');const second=r.wall(['tv'],'left',3.6,{y:1.5});if(second){const a=r.watch(r.f('vip-lounge-chair',1.75,3.6,90),second);r.f('table-side',1.75,4.35,0,{quiet:true});r.sit(a,'lounge-tablet','shopper');}}
  r.zone('bar');if(r.has('water','minifridge')){const bar=r.line('right',.7,[{f:'worktop-90',as:'top'},{p:'minifridge'}]);const wt=r.on(bar.names.top,['water'],0,0);if(wt&&club)r.front(wt,'stand-fill','customer');}
  else r.f('cabinet-showcase',.75,.27,0,{quiet:true});
  if(club){r.zone('serve');const t=r.f('service-trolley',6.05,4.75,0,{quiet:true});if(t)r.stand(t,5.4,5.0,265,'stand-tray','waiter');}void w;void d;
 },
 // ── 주방 ──
 'home-kitchen':r=>{
  const k=kitchenRun(r),{w}=r,show=/쇼룸/.test(r.room.name||''),island=r.f('island-stone',w/2+.2,3.45);let cook=k.cooktop;
  if(!cook)cook=r.on(island,['induction'],-.55,-.05,{rot:180});
  r.prop('food-prep-board',island,.55,-.12);r.prop('food-produce-basket',island,.05,.2);
  if(show){ // 쇼룸 — 냉장고 앞의 상담사와 고객 부부
   const f=k.left?k.left.items.at(-1):k.fridges[0];if(f)r.front(f,'stand-door','customer');const at=f?r.local(f):{x:1,z:1};
   if(k.left)r.stand(f,1.55,at.z+1.05,200,'stand-tablet-show','designer',{device:'own'});else r.stand(f||island,at.x+(at.x<1.2?1.35:-.9),Math.max(1.6,at.z+.35),at.x<1.2?70:300,'stand-tablet-show','designer',{device:'own'});
   if(cook)r.front(cook,'stand-touch-low','shopper');const s=r.face(r.f('stool',w/2+.8,4.25,180),island,'dine');r.sit(s,'sit-listen','customer');return;
  }
  if(cook)r.front(cook,'stand-cook','customer');
  const stools=[-.6,.6].map(x=>r.face(r.f('stool',w/2+.2+x,4.25,180),island,'dine'));r.sit(stools[1],'sit-tablet-lap','customer');
  // 식탁이 있어야 집 주방이다
  r.zone('dining');const t=r.table('table-cafe-round',1.18,4.6,'dining-arm',{e:1,west:1});r.prop('vase-small',t.table);
  if(k.water)r.front(k.water,'stand-fill','customer');else if(k.fridges[0])r.front(k.fridges[0],'stand-door','customer');
 },
 'dining-kitchen':r=>{
  const k=kitchenRun(r,{to:4.4}),{w}=r;
  const island=r.f('island-stone',1.75,2.95),cook=k.cooktop||r.on(island,['induction'],-.5,-.05,{rot:180});r.prop('food-prep-board',island,.55,-.12);
  if(cook)r.front(cook,'stand-cook','customer');
  r.zone('dining');const t=r.table('table-family-six',w-1.6,3.75,'dining-arm',{n:2,s:2});for(const c of t.chairs.slice(0,3))serve(r,t.table,c);
  r.sit(t.chairs[0],'sit-eat','customer');r.sit(t.chairs[3],'sit-phone','student');r.sit(t.chairs[2],'sit-drink','customer');
  if(k.fridges[0])r.front(k.fridges[0],'stand-door','customer');
 },
 'commercial-kitchen':r=>{
  if(/교육/.test(r.room.name||''))return trainingKitchen(r);
  const k=kitchenRun(r,{steel:true}),{w,d}=r;
  const prep=r.f('prep-steel',w/2-1.2,3.0),pass=r.f('prep-steel',w/2+1.3,3.0),hot=k.cooktop||k.range;r.on(prep,['induction'],-.45,-.02,{rot:180,quiet:true});
  if(hot)r.front(hot,'stand-cook','chef',hot===k.range?{tx:0}:{});
  r.prop('food-prep-board',pass,-.4,-.08);r.prop('food-produce-basket',pass,.45,.1);r.prop('food-plated-meal',prep,.3,.1);r.prop('food-plated-meal',prep,.68,.1);
  r.stand(pass,w/2+1.0,2.37,0,'stand-both-mid','chef');
  if(k.microwave||k.oven)r.front(k.oven||k.microwave,'stand-touch-mid','chef');else if(k.fridges[0])r.front(k.fridges[0],'stand-door','chef');
  r.zone('screen');r.wall(['videowall','signage','board'],'left',4.4,{y:1.5});r.zone('stock');r.f('food-stock-shelf',.21,d-1.0,270,{quiet:true});
 },
 'bakery-kitchen':r=>{
  const k=kitchenRun(r,{steel:true,to:r.w-1.8}),{w,d}=r;
  // 삼단 오븐과 반죽기가 베이커리 주방의 주인공이다
  r.zone('kitchen');r.f('deck-oven',w-.88,.52);r.zone('mixer');r.f('spiral-mixer',w-.5,2.0,0,{quiet:true});r.zone('kitchen');
  const prep=r.f('prep-steel',w/2-1.0,3.0),other=r.f('prep-steel',w/2+1.25,3.0),cook=k.cooktop;
  r.prop('dough-board',prep,-.35,-.05);r.prop('bread-tray',prep,.45,.05);r.prop('bread-tray',other,-.45,.05);r.prop('bread-tray',other,.35,.05);
  r.stand(prep,w/2-1.35,2.37,0,'stand-both-mid','baker');if(other)r.stand(other,w/2+1.5,3.7,180,'stand-tray','baker');
  if(k.oven)r.front(k.oven,'stand-touch-mid','baker');if(cook&&!k.oven)r.front(cook,'stand-cook','chef');
  r.zone('racks');r.f('bread-display',.32,4.4,270,{quiet:true});void d;
 },
 // ── 탕비실 · 팬트리 ──
 pantry:r=>{
  const k=kitchenRun(r,{to:5.0}),{w,d}=r;
  r.zone('table');const t=r.table('table-bar-high',2.7,3.35,'stool',{n:2,s:2,pitch:.72,gap:.12});r.prop('cup-mug',t.table,-.3,.08);r.prop('cup-mug',t.table,.3,-.08);
  r.sit(t.n[0],'sit-drink','office');r.sit(t.s[1],'sit-phone','office');
  if(k.water)r.front(k.water,'stand-fill','office');
  const cold=k.fridges[0];if(cold)r.front(cold,r.assets[cold.assetId].size[1]<1?'squat-load':'stand-door','office');
  r.zone('tv');const screen=r.wall(['tv','signage'],'back',5.85,{y:1.5}),sofa=r.f('sofa-modular',w-.95,3.2,180);if(screen){r.watch(sofa,screen);}
  r.f('table-side',w-1.1,2.3,0,{quiet:true});
  r.zone('waste');r.f('sorting-bins',.24,d-1.7,270,{quiet:true});
 },
 'snack-zone':r=>{
  const {w,d}=r,k=kitchenRun(r,{from:2.55});
  // 과자와 컵라면 선반은 뒷벽에 — 앞면이 보여야 스낵 코너로 읽힌다
  r.zone('snacks');const l=r.line('back',.12,['snack-shelf','snack-shelf']);r.front(l.items[1],'stand-look','student',{dist:.62});r.zone('drinks');r.f('glass-case-drinks',.36,2.0,270,{quiet:true});
  r.zone('table-a');const a=r.table('table-cafe-two',2.0,3.55,'cafe-metal',{e:1,west:1});r.prop('cup-paper',a.table,.12,.05);
  r.sit(a.w[0],'sit-eat','student');r.sit(a.e[0],'sit-phone','student');
  r.zone('table-b');const b=r.table('table-cafe-two',4.95,3.55,'cafe-metal',{e:1,west:1});r.sit(b.w[0],'sit-laptop','student');
  if(b.table)r.on(b.table,['laptop'],-.05,0,{state:'open',rot:270,quiet:true});
  if(k.microwave)r.front(k.microwave,'stand-touch-mid','student');else if(k.water)r.front(k.water,'stand-fill','student');
  r.zone('waste');r.f('sorting-bins',.24,d-.75,270,{quiet:true});void w;
 },
};
/** 본사 교육장 · 테스트 키친 — 시연하는 조리사와 화면을 보며 배우는 점주들 */
function trainingKitchen(r){
 const k=kitchenRun(r,{steel:true}),{w}=r;r.zone('demo');const demo=r.f('prep-steel',w/2+1.35,2.95),hot=r.on(demo,['induction'],-.35,-.02,{rot:180,quiet:true})||k.cooktop||k.range;r.prop('food-prep-board',demo,.45,-.05);
 if(demo)r.stand(demo,w/2+1.0,2.3,0,hot?'stand-cook':'stand-both-mid','chef',{uses:hot?[hot.id]:[]});if(k.oven)r.front(k.oven,'stand-touch-mid','chef');
 r.zone('screen');const tiled=!!r.entryOf(['videowall']),board=r.wall(['board'],'left',tiled?1.8:2.55,{y:1.5});r.wall(['videowall','signage'],'left',tiled?4.05:4.35,{y:1.5}); // 비디오월은 2 × 2 한 면(2.43 m)이다 — 칠판을 안쪽으로 당겨 둘을 나란히 건다
 r.zone('class');const t=r.f('table-training-fold',1.95,3.35,90);r.on(t,['laptop'],0,0,{state:'open',rot:180,quiet:true});r.on(t,['monitor'],-.55,0,{rot:180,quiet:true});r.prop('food-plated-meal',t,.42,0);r.prop('food-plated-meal',t,.72,0); // 화면은 방 쪽으로 — 시식한 것을 적는 자리
 
 r.zone('demo');if(demo){r.stand(demo,w/2+.55,3.85,190,'stand-tablet','chef');r.stand(demo,w/2+1.35,3.9,180,'stand-look','chef');r.stand(demo,w/2+2.15,3.85,170,'stand-photo','baker');}
 if(board)r.stand(board,.75,tiled?1.2:1.45,40,'stand-tablet-show','lecturer',{uses:[board.id]});void pointAt;
}
