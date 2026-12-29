// 집과 마을 — 아파트 공용 · 특화실, 단독 · 타운하우스, 코리빙, 인테리어 · 가구 업체
export const PLANS={
 // ── 아파트 단지 공용 ──
 'senior-hall':r=>{
  // 경로당 — 화문석 위 방석에 마주 앉아 바둑을 두는 어르신 둘, 안마의자에서 TV 를 보는 어르신
  r.zone('game');r.f('home-flower-mat',4.2,3.45);const t=r.f('home-baduk-table',4.2,3.45),a=r.f('home-floor-pad-red',3.34,3.45),b=r.f('home-floor-pad-navy',5.06,3.45);
  if(t){r.floor(a,3.36,3.45,270,'floor-sit','senior');r.floor(b,5.04,3.45,90,'floor-sit','senior');}
  r.zone('door');r.pin('temple-hanok-door','left',1.72,0);r.zone('tv');const tv=r.wall(['tv'],'left',4.15,{y:1.35}),m=r.watch(r.f('home-massage-chair',2.25,1.45,42),tv);r.sit(m,'lounge-remote','senior',{uses:tv?[tv.id]:[]});
  r.zone('kitchen');r.line('back',3.9,['worktop-sink',{p:'fridge'},{p:'minifridge'}]);r.pin('home-wall-clock','back',3.35,1.72);
  r.zone('tea');const s=r.f('temple-tea-table',1.75,4.55,0);if(s){r.f('home-floor-pad-navy',1.35,5.2,0,{quiet:true});r.f('home-floor-pad-red',2.1,5.2,0,{quiet:true});}
  r.zone('pads');r.f('home-floor-pad-stack',r.w-.42,r.d-.42,0,{quiet:true});r.zone('air');r.p('purifier',.24,5.2,270);
 },
 'guard-office':r=>{
  // 통합경비실 — 정문 차단기가 내다보이는 창 앞에서 CCTV 를 보는 경비원, 맡아 둔 택배를 내어 주는 경비원과 입주민
  r.zone('gate');r.pin('home-gate-window','back',2.05,.8);const s=r.desk('desk-office',2.05,.74,'office-mesh','back'),m=r.screen(s,['monitor'],-.36);r.screen(s,['monitor'],.36,{bare:true});r.sit(s?.chair,'sit-mouse','security',{uses:m?[m.id]:[]});
  r.zone('cctv');r.atLeast('videowall',4);for(const y of [1.86,1.18])for(const x of [4.7,5.91])r.wall(['videowall'],'back',x,{y}); // 카메라마다 한 칸 — 이어 붙인 한 면이 아니라 네 대
  r.zone('keys');r.pin('key-cabinet','left',2.15,1.1);r.pin('home-guard-gear','left',3.3,1.05);r.zone('notice');r.wall(['signage'],'left',.95,{y:1.6});
  r.zone('parcel');const c=r.f('desk-reception-small',4.75,3.8,270);r.prop('parcel-boxes',c,0,0);if(c){r.stand(c,4.05,3.8,270,'stand-scan','security');r.stand(c,5.5,3.85,90,'stand-carry','customer');}
  r.zone('racks');r.line('left',4.2,['rack-boxes']);const g=r.f('roll-cage',1.75,4.75,0,{quiet:true});if(g)r.stand(g,2.5,4.4,180,'stand-carry','courier');
 },
 'ev-parking':r=>{
  // 지하주차장 — 충전 중인 전기차와 기둥, 무인 정산기에서 충전 요금을 내는 입주민
  r.zone('bay');r.f('ev-bay',1.4,3.0,0);r.f('ev-suv-plugged',1.45,2.85,0);
  r.zone('pillar');r.f('home-parking-pillar',3.5,.75);r.zone('pay');const k=r.f('kiosk-stand',3.45,2.1),o=r.on(k,['kiosk'],0,0);r.front(o,'stand-touch-high','customer');
  r.zone('bay-b');r.f('home-parking-lines',5.45,2.95,0);const c=r.f('car-sedan-blue',5.4,2.9,0);if(c)r.stand(c,3.45,4.2,20,'stand-walk-phone','shopper');r.zone('pipes');for(const x of [1.4,3.95])r.pin('pipe-run','back',x,2.0);
  r.zone('sign');r.row(['signage'],'left',2.0,4.0,{y:1.6,max:1});
 },
 // ── 아파트 세대 특화 ──
 'kids-bedroom':r=>{
  // 자녀방 — 집 모양 이층 침대에 누워 태블릿을 보는 아이, 책상에서 숙제하는 아이, 길이 그려진 놀이 매트
  r.zone('bed');const b=r.f('home-house-loft-bed',1.13,.72,270);r.bed(b,'recline-tablet','child',{dx:.15,scale:.76});
  r.zone('desk');r.pin('kinder-art-line','back',4.9,1.72);const s=r.desk('desk-compact',4.75,.33,'taskchair','back'),m=r.screen(s,['monitor'],0);r.prop('globe',s?.desk,.46,-.12);r.sit(s?.chair,'sit-type','child',{scale:.8,uses:m?[m.id]:[]});r.pin('giraffe-chart','left',3.75,.35,{quiet:true});r.f('backpack',5.75,.35,0,{quiet:true});
  r.zone('play');const g=r.f('home-town-rug',3.5,3.35);r.floor(g,3.3,3.0,0,'floor-play','child',{scale:.66});r.f('toy-blocks',5.35,3.3,0,{quiet:true});
  r.zone('tent');r.f('home-play-tent',1.05,4.45,0);r.zone('horse');r.f('home-rocking-horse',5.6,4.75,300,{quiet:true});r.zone('books');r.f('shelf-kids',.2,2.4,270,{quiet:true});
  r.zone('air');r.p('purifier',r.w-.25,.24,0,{alt:[[r.w-.25,1.6,90]]});
 },
 'home-theater':r=>{
  // 홈시네마 — 붉은 커튼을 두른 상영 벽 앞, 발받침을 올리고 누운 사람과 팝콘을 먹는 사람, 뒷줄의 아이
  r.zone('screen');const s=r.f('home-cinema-panel',.23,3.0,270),tv=r.mountOn(s,['tv'],{e:1.04,dz:-.11}),u=tv?[tv.id]:[];r.atLeast('speaker',2);for(const [z,rot]of [[.85,290],[5.15,250]])r.on(r.f('speaker-stand',.95,z,rot,{quiet:true}),['speaker'],0,0,{quiet:true});
  r.zone('seats');const a=r.f('home-theater-recliner-open',3.2,2.8,90),b=r.watch(r.f('home-theater-recliner',2.95,3.95,90),tv),c=r.watch(r.f('home-theater-recliner',4.85,3.5,90),tv);r.bed(a,'recline-remote','customer',{uses:u});r.sit(b,'sit-snack','customer',{uses:u});r.sit(c,'sit-view','child',{scale:.78,uses:u});r.f('table-side',4.85,4.4,0,{quiet:true});
  r.zone('posters');r.pin('home-film-posters','back',2.95,.95);for(const x of [1.45,4.45])r.pin('home-wall-sconce','back',x,.95,{quiet:true});r.zone('snack');const k=r.line('back',5.05,['cabinet-hotel']).items[0];r.prop('popcorn-case',k,.4,0);r.prop('cup-paper',k,-.1,.08);r.prop('cup-paper',k,-.28,-.04);r.prop('cup-paper',k,-.44,.09);
 },
 'sub-kitchen':r=>{
  // 보조주방 · 팬트리 — 김장 양념을 버무리는 사람과 김치냉장고에 통을 넣는 사람, 저장 선반과 장독
  r.zone('store');const {kimchi}=r.line('back',.95,['home-pantry-shelf',.05,{p:'fridge',as:'kimchi'},{p:'fridge'}]).names;r.front(kimchi,'stand-door','customer');
  r.zone('pots');r.f('home-onggi-pots',5.8,.62,0);r.zone('cook');const {top}=r.line('left',1.15,['worktop-sink',{f:'worktop-120',as:'top'}]).names,hob=r.on(top,['induction'],-.25,.02);r.on(top,['microwave'],.38,-.05);r.front(hob,'stand-cook','customer');
  r.zone('kimjang');const t=r.f('home-kimjang-table',3.85,3.75);if(t)r.stand(t,3.6,3.0,0,'stand-both-mid','customer');for(const z of [1.75,2.95])r.pin('wall-cabinet','left',z,1.5,{quiet:true});r.zone('veg');r.f('shop-fruit-boxes',1.45,4.95,0,{quiet:true});
 },
 // ── 단독 · 타운하우스 ──
 'fireplace-living':r=>{
  // 타운하우스 거실 — 장작이 타는 벽난로 위의 화면, 정원이 보이는 높은 창, 불가에 엎드린 개
  r.zone('hearth');const f=r.f('home-fireplace-stone',3.45,.49),tv=r.mountOn(f,['tv'],{dx:-.31,dz:-.02,e:1.42});r.zone('window');r.pin('home-garden-window','left',2.3,0);
  r.zone('lounge');r.f('rug-dining',3.35,2.95,0);const s=r.f('sofa-three',5.35,2.95,90),t=r.f('table-sofa-round',3.75,3.0),a=r.watch(r.f('vip-lounge-chair',1.95,3.75,212),tv);r.f('dog-lying',2.65,1.95,250);r.prop('cup-mug',t,.12,.08);r.prop('book-stack',t,-.12,-.05);
  r.sit(a,'lounge-remote','customer',{uses:tv?[tv.id]:[]});r.sit(s,'lounge-phone','customer',{dx:.5});r.zone('books');r.line('back',5.2,['bookshelf-filled']);r.zone('lamp');r.f('floorlamp',r.w-.4,1.35,0,{quiet:true});r.zone('plant');r.f('plant-tall',.5,4.6,0,{quiet:true});
  r.zone('robot');r.p('robotvacuum',2.3,5.2,20);r.zone('air');r.p('purifier',.25,5.35,270);
 },
 'home-bar':r=>{
  // 홈바 · 와인룸 — 벽돌 아치 와인 저장고를 등지고 와인을 따르는 집주인과 바에 앉은 손님
  r.zone('bar');r.f('home-cellar-arch',.25,2.6,270);const b=r.f('bar-counter',2.35,2.7,270);r.prop('home-wine-set',b,.35,.02);r.prop('glass-wine',b,-.5,.15);if(b)r.stand(b,1.62,2.45,270,'stand-both-mid','customer');
  const s=[1.75,2.7,3.65].map(z=>r.face(r.f('bar-backrest',3.25,z,90),b,'dine'));r.sit(s[1],'sit-drink','customer');r.sit(s[2],'sit-phone','office');
  r.zone('cold');const l=r.line('back',1.0,[{p:'fridge'},.05,'shop-wine-rack']);r.zone('wall');r.pin('painting-sea','back',l.end+1.6,.85);r.pin('home-wall-sconce','back',l.end+.3,.95,{quiet:true});
  r.zone('barrel');r.f('shop-wine-barrel',5.2,3.7);r.zone('crates');r.f('shop-wine-crates',.8,5.1,0,{quiet:true});
 },
 'game-room':r=>{
  // 게임룸 — 휜 책상에서 게임하는 사람과 큰 화면 앞 레이싱 시트를 모는 사람, 피규어 진열장과 오락기
  r.zone('desk');const s=r.desk('home-gaming-desk',1.75,.45,'gaming-chair','back'),m=r.screen(s,['monitor'],-.42);r.on(s?.desk,['allinone'],.3,-.22,{quiet:true});r.pin('home-hex-lights','back',1.6,1.42);r.sit(s?.chair,'sit-mouse','gamer',{uses:m?[m.id]:[]});
  r.zone('race');const tv=r.wall(['tv'],'left',4.0,{y:1.2}),g=r.watch(r.f('home-racing-rig',1.95,4.0,90),tv);r.f('tv-console',.24,4.0,270);r.sit(g,'sit-wheel','customer',{uses:tv?[tv.id]:[]});
  r.zone('show');r.line('back',3.35,['home-figure-shelf']);r.zone('arcade');r.f('home-arcade-cabinet',5.6,.42);r.zone('rest');r.f('rug-round',4.95,3.95,0,{quiet:true});const c=r.f('sofa-single',5.25,3.95,75);r.f('table-side',5.2,4.8,0,{quiet:true});r.sit(c,'lounge-listen','customer');
 },
 'house-yard':r=>{
  // 마당 · 히트펌프 — 박공 집 벽을 따라 놓인 열원 기기를 점검하는 기사, 빨래를 너는 사람과 개
  r.zone('house');r.f('home-gable-house',3.2,.32);const a=r.p('outdoor',4.75,1.05,0),b=r.p('outdoor',6.1,1.12,0);if(a)r.stand(a,3.62,1.6,295,'stand-tablet','technician',{uses:[a.id]});r.front(b,'squat-check','technician');
  r.zone('path');r.f('home-stepping-stones',2.95,2.35,325);r.zone('line');const l=r.f('home-yard-line',2.25,3.85);r.f('laundry-basket-filled',2.4,4.75,0,{decor:true,quiet:true});if(l)r.stand(l,1.65,4.6,180,'stand-hang','customer');
  r.zone('dog');r.f('home-picket-fence',.08,2.6,270);r.f('home-dog-house',.85,1.75);r.zone('pet');r.f('dog-standing',4.95,3.85,50);r.zone('flowers');r.f('flower-planter',5.85,5.35,0,{quiet:true});
 },
 // ── 코리빙 ──
 'coliving-kitchen':r=>{
  // 공유주방 — 화구 셋을 나란히 둔 조리대와 이름표가 붙은 칸, 긴 식탁에 함께 앉아 먹는 입주자들
  r.zone('run');const {top,fridge}=r.line('back',1.0,[{p:'fridge'},'worktop-sink',{p:'dishwasher'},{f:'worktop-120',as:'top'}]).names;r.on(top,['microwave'],-.3,0);r.prop('water-pitcher',top,.25,.05);r.pin('home-mug-rail','back',3.35,1.3);r.front(fridge,'stand-door','student');
  r.zone('shelf');r.f('home-resident-cubby',.22,2.0,270);r.zone('cook');const t=r.f('island-stone',2.65,3.25);r.atLeast('induction',3);const cook=[-.74,0,.74].map(x=>r.on(t,['induction'],x,-.12,{rot:180}));if(cook[0])r.front(cook[0],'stand-cook','student');if(cook[2])r.front(cook[2],'stand-taste','customer');
  r.zone('table');const g=r.f('table',5.45,3.35,90),n=r.face(r.f('bench',4.6,3.35,270),g,'dine'),e=r.face(r.f('bench',6.3,3.35,90),g,'dine');r.sit(n,'sit-eat','student',{dx:-.42});r.sit(n,'sit-talk','customer',{dx:.42});r.sit(e,'sit-drink','office',{dx:0});r.prop('food-plated-meal',g,.45,.32);r.prop('food-plated-meal',g,-.42,.32);r.prop('cup-water',g,.75,.2);
  r.zone('tv');r.wall(['tv'],'back',5.75,{y:1.5});
 },
 'coliving-lounge':r=>{
  // 공용 워크라운지 — 큰 공용 탁자에서 노트북으로 일하는 입주자, 우편 벽에서 편지를 꺼내는 사람
  r.zone('mail');const m=r.f('home-letter-wall',1.75,.22);if(m)r.stand(m,2.2,.95,180,'stand-touch-mid','customer');r.zone('board');r.wall(['signage'],'back',4.2,{y:1.6});
  r.zone('water');const c=r.line('back',5.25,[{f:'worktop-120',as:'top'}]).names.top,o=r.on(c,['water'],-.3,0);r.prop('cup-mug',c,.15,.05);r.prop('cup-mug',c,.32,-.05);r.front(o,'stand-fill','student');
  r.zone('table');const t=r.table('table-collaboration',4.25,3.2,'cafe-bentwood',{n:3,s:3,pitch:.95,activity:'collaborate'}),lap=r.on(t.table,['laptop'],-.95,-.32,{state:'open',rot:180});r.sit(t.n[0],'sit-laptop','student',{uses:lap?[lap.id]:[]});r.sit(t.n[2],'sit-laptop','office',{device:'own'});r.sit(t.s[1],'sit-headphone','designer');r.prop('cup-paper',t.table,-.4,-.3);r.prop('plant-succulent',t.table,.15,0);
  r.zone('bikes');r.pin('home-wall-bikes','left',2.45,.85);r.zone('sofa');r.f('rug-round',1.5,4.35,0,{quiet:true});r.f('sofa-modular',.62,4.35,270);r.f('table-side',1.75,4.4,0,{quiet:true});r.zone('air');r.p('purifier',3.45,.24,0);
 },
 // ── 인테리어 · 가구 업체 ──
 'material-library':r=>{
  // 자재 라이브러리 — 타일 · 나무 · 천 견본에 둘러싸인 조합 테이블에서 마감재를 맞춰 보는 고객과 디자이너
  r.zone('tiles');const a=r.f('home-tile-wall',1.65,.14);if(a)r.stand(a,2.35,1.05,185,'stand-look','customer');r.zone('wood');r.f('home-wood-rack',4.35,.26);r.zone('sign');r.wall(['signage'],'back',6.05,{y:1.6});
  r.zone('fabric');r.f('home-fabric-rail',.3,3.8,270);r.wall(['epaper'],'left',1.55,{y:1.45});
  r.zone('table');const t=r.f('home-combine-table',4.05,3.45);if(t){r.stand(t,3.9,2.55,0,'stand-tablet-show','designer');r.stand(t,3.4,4.35,180,'stand-both-mid','shopper');r.stand(t,4.5,4.35,180,'stand-both-mid','student');}
 },
 'cooking-studio':r=>{
  // 쿠킹 스튜디오 — 내려 찍는 카메라 아래에서 시연하는 셰프와 제 화구 앞에서 따라 하는 수강생들
  r.atLeast('induction',4);r.zone('wall');const {oven,hob}=r.line('back',.12,[{p:'fridge'},{f:'worktop-90',as:'oven'},'worktop-sink',{f:'worktop-120',as:'hob'}]).names;r.on(oven,['oven'],0,.02);r.on(hob,['induction'],0,.02);if(hob)r.wall(['hood'],'back',r.local(hob).x,{e:1.55});r.pin('wall-cabinet','back',2.55,1.52,{quiet:true});
  r.zone('demo');const t=r.f('home-studio-island',3.2,2.45),c=r.on(t,['induction'],-.42,-.2,{rot:180});if(c)r.stand(t,2.72,1.56,0,'stand-cook','chef',{uses:[c.id]});r.wall(['signage'],'back',5.75,{y:1.6});
  for(const [i,x]of [1.35,5.35].entries()){r.zone('station-'+i);const s=r.f('worktop-120',x,4.2,0),o=r.on(s,['induction'],-.27,0);r.prop(i?'food-stew-pot':'food-prep-board',s,.27,0);r.front(o,i?'stand-taste':'stand-cook',i?'student':'customer');}
  r.zone('aprons');r.pin('home-apron-rail','left',2.55,1.15);
 },
 'vr-design':r=>{
  // VR 시뮬레이션룸 — 헤드셋을 쓴 부부가 바닥에 그린 평면도 위를 걸으며 아직 없는 가구를 본다
  r.atLeast('xr',2);r.zone('wall');r.wall(['ledwall'],'back',3.4,{y:1.32});
  r.zone('plan');const m=r.f('home-plan-mat',3.35,3.3);r.f('home-holo-island',4.75,2.33);r.f('home-holo-sofa',2.3,4.2,180);
  r.stand(m,3.05,3.0,237,'stand-xr','customer');r.stand(m,4.55,3.8,82,'stand-xr','shopper');r.stand(m,1.0,2.55,300,'stand-tablet','designer');
  r.zone('gear');const c=r.f('cabinet-office-low',.24,4.2,270);r.prop('headset-dock',c,0,.02);r.zone('beacon-a');r.f('home-vr-beacon',.55,.7,320);r.zone('beacon-b');r.f('home-vr-beacon',r.w-.4,4.95,120);
 },
 'renovation-site':r=>{
  // 세대 시공 현장 — 짓는 중인 칸막이벽을 사진으로 남기는 작업자, 바닥 타일을 놓는 타일공, 도면을 확인하는 현장 관리자
  r.zone('wall');const a=r.f('home-stud-wall',1.75,.22);if(a)r.stand(a,1.95,1.55,185,'stand-photo','worker');r.f('home-step-ladder',3.75,.75,0);
  r.zone('tile');const t=r.f('home-tile-work',4.95,2.75);if(t)r.stand(t,5.55,3.35,160,'squat-check','worker');r.f('home-tile-cutter',5.5,4.3,0,{quiet:true});
  r.zone('boards');const b=r.f('home-board-stack',1.25,4.85,0);if(b)r.stand(b,2.5,4.15,215,'stand-tablet','inspector');r.zone('sofa');r.f('home-dust-sofa',.52,2.8,270);
 },
 woodshop:r=>{
  // 가구 제작 공방 — 테이블쏘에 널을 켜는 제작자, 죔쇠를 물린 장을 살피는 사람과 원목 보관대
  r.zone('lumber');r.f('home-lumber-rack',1.5,.36);r.zone('tools');r.pin('maker-tools','back',4.75,1.12);r.f('home-dust-collector',3.6,.62,0,{quiet:true});
  r.zone('saw');const s=r.f('home-table-saw',2.8,3.3,90);if(s)r.stand(s,1.7,3.2,270,'stand-both-mid','designer');
  r.zone('cabinet');const c=r.f('home-clamped-cabinet',5.55,1.6,0);if(c)r.stand(c,5.2,2.45,170,'stand-tablet','crew');r.zone('bench');r.f('maker-bench',5.4,4.35);r.zone('air');r.p('purifier',.25,5.2,270);
 },
};
export const CAST={
 'senior-hall':[3,'senior floor-sit','senior floor-sit','senior lounge-remote'],'guard-office':[3,'security sit-mouse','security stand-scan','stand-carry'],'ev-parking':[2,'@*kiosk','stand-walk-phone'],'kids-bedroom':[2,'child recline-tablet','child sit-type'],
 'home-theater':[3,'recline-remote','sit-snack','child'],'sub-kitchen':[2,'stand-both-mid','stand-door'],'fireplace-living':[2,'lounge-remote','lounge-phone'],'home-bar':[3,'stand-both-mid','sit-drink','sit-phone'],'game-room':[3,'gamer','sit-wheel','lounge-listen'],
 'house-yard':[2,'technician stand-tablet','stand-hang'],'coliving-kitchen':[3,'stand-cook','sit-eat','sit-talk'],'coliving-lounge':[3,'student sit-laptop','office sit-laptop','@home-letter-wall'],'material-library':[3,'designer','shopper stand-both-mid','student stand-both-mid'],
 'cooking-studio':[3,'chef','customer stand-cook','student stand-taste'],'vr-design':[3,'customer stand-xr','shopper stand-xr','designer'],'renovation-site':[3,'worker squat-check','inspector','worker stand-photo'],woodshop:[2,'designer','crew'],
};
export const INTERIORS={
 'senior-hall':{wall:['paint','#f0e4c6'],floor:['vinyl','#e6cc8f'],dado:['wood','#b98f5e',.9]},
 'guard-office':{wall:['paint','#d6dfe6'],floor:['terrazzo','#cfd0cb'],accent:['panel','#a9bccc']},
 'ev-parking':{wall:['concrete','#c9cac6'],floor:['epoxy','#aeb4b3'],dado:['paint','#7f9fb8',1.1]},
 'kids-bedroom':{wall:['paint','#d6e6ee'],floor:['plank','#dcc49c'],accent:['stripe','#f3e3c0']},
 'home-theater':{wall:['acoustic','#a99fae'],floor:['carpet','#8a818f']},
 'sub-kitchen':{wall:['tile','#e9efe4'],floor:['tile-small','#cfc9ba'],accent:['subway','#f4f1e8']},
 'fireplace-living':{wall:['paint','#ece3d3'],floor:['plank','#c2a27c'],dado:['panel','#d3c3aa',.9]},
 'home-bar':{wall:['paint','#cdb9a6'],floor:['plank','#a5845f'],accent:['brick','#d9bfa8']},
 'game-room':{wall:['paint','#b9b9cf'],floor:['carpet-tile','#8f93a6'],accent:['acoustic','#9a98bd']},
 'house-yard':{wall:null,floor:['grass','#a9c08e']},
 'coliving-kitchen':{wall:['paint','#f3efe4'],floor:['terrazzo','#dcd8cd'],dado:['tile','#a9cdbd',1.25]},
 'coliving-lounge':{wall:['paint','#ecd9c4'],floor:['plank','#8f6f4c'],accent:['brick','#e0cbb4']},
 'material-library':{wall:['panel','#f1efe9'],floor:['concrete','#cfcdc6']},
 'cooking-studio':{wall:['paint','#f4e6cf'],floor:['tile','#d9d3c6'],dado:['tile','#c9d6c4',1.2]},
 'vr-design':{wall:['acoustic','#a5adc6'],floor:['carpet','#8d95a5']},
 'renovation-site':{wall:['concrete','#c7c5bd'],floor:['concrete','#b3afa5'],accent:['brick','#cfa58c']},
 woodshop:{wall:['slat','#dcc9a8'],floor:['epoxy','#a9aaa3']},
};
export const SCREENS={monitor:'guard-office',guide:'ev-parking',photo:'senior-hall fireplace-living',movie:'home-theater',game:'game-room',notice:'coliving-lounge coliving-kitchen',food:'cooking-studio',brand:'material-library',cad:'vr-design'};
export const DESKS={monitor:'guard-office',lesson:'kids-bedroom',game:'game-room'};
export const ACTORS={'stand-scan':'security','stand-carry':'customer*2'};
