// 쉬고 즐기는 곳 — 리조트 호텔 부대시설 · 캠핑과 스키 · 놀이공원 · 아쿠아리움과 과학관 · 박물관 뒤편 · 전시장
import {kiosk} from './public.js';
/** 스탠드에 세운 스피커 */
const sound=(r,x,z)=>r.has('speaker')?r.on(r.f('speaker-stand',x,z,0),['speaker'],0,0):null;

export const PLANS={
 // ── 리조트 호텔 ──
 'pool-deck':r=>{
  // 바닥 높이의 푸른 풀 — 높은 의자의 안전요원, 물 위의 투숙객, 파라솔 아래 선베드에 기대어 화면을 보는 손님. 뒤는 수건과 음료 자리
  r.zone('station');r.f('pool-slat-wall',1.05,.06,0);r.f('pool-awning',1.05,.42,0,{mount:'wall',e:1.93});r.f('towel-shelf',.56,.34,0);r.p('fridge',1.5,.52,0);
  r.zone('beds');const b=r.f('pool-sunbeds',3.75,1.42,0);r.bed(b,'recline-phone','swimmer',{dx:.67,dz:1.17});
  r.zone('pool');const p=r.f('resort-pool',4.2,4.1,0);r.f('pool-ladder',6.42,3.85,90);const g=r.f('pool-guard-chair',1.0,2.72,270);
  r.f('pool-flamingo',5.05,4.72,300);r.floor(p,3.3,4.25,75,'floor-swim','swimmer');r.sit(g,'sit-view','lifeguard',{dz:.36});
  r.zone('palm');r.f('pool-palm',1.02,4.75,0);
  r.zone('sign');r.post(['outsign'],5.95,.45,0);sound(r,6.35,1.55);
 },
 'casino-floor':r=>{
  // 룰렛 바퀴 앞의 딜러와 손님, 왼쪽 벽을 따라 빛나는 슬롯머신, 앞쪽은 카드 테이블. 뒷벽에는 잭팟 화면과 카드 무늬 간판
  r.zone('screens');r.pin('casino-suits','back',1.5,1.55);r.tile(['videowall'],'back',5.5,2,2,{y:1.52});r.tile(['led'],'left',2.5,5,1,{y:2.1});r.wall(['speaker'],'left',5.3,{y:2.0}); // 슬롯머신 위의 띠는 다섯 장(4.8 m) — 스피커는 그 앞쪽 끝에
  r.zone('rug');r.f('casino-rug',4.55,2.6,0);
  r.zone('roulette');const t=r.f('casino-roulette',4.55,2.5,0);if(t){r.stand(t,4.75,1.5,0,'stand-both-mid','croupier');r.stand(t,4.0,3.55,170,'stand-cheer','customer');r.stand(t,5.2,3.5,185,'stand-look','shopper');}
  r.zone('slots');const s=r.f('casino-slots',.36,1.75,270),s2=r.f('casino-slots',.36,3.8,270);for(const [host,z]of [[s,1.07],[s,1.75],[s,2.43],[s2,3.12],[s2,3.8],[s2,4.48]])if(host){const c=r.f('bar-pedestal',1.27,z,90);if(z>4.4)r.sit(c,'sit-point','customer',{uses:[host.id]});}
  r.zone('cards');r.f('casino-card-table',5.45,4.82,0);
 },
 'hotel-porch':r=>{
  // 별 다섯 지붕 아래 회전문과 레드 카펫, 그 앞에 선 의전 차량 — 짐수레를 미는 벨맨과 태블릿으로 차를 등록하는 발렛 직원, 들어서는 손님
  r.zone('front');const g=r.f('porch-gate',3.4,.88,0);r.f('porch-window-wall',1.0,.14,0);const s=r.f('porch-stone-wall',5.8,.14,0);r.mountOn(s,['outled'],{cols:2,rows:1,e:1.15});r.f('porch-lane',3.4,4.16,0);r.f('porch-carpet',3.4,2.08,0);r.f('porch-topiary',1.45,.62,0);
  const c=r.f('porch-car',3.4,3.59,270);r.stand(g,3.7,2.14,190,'stand-walk','customer');r.f('suitcase-red',3.2,2.24,10);
  const k=r.f('luggage-cart',5.5,1.3,0);if(k)r.stand(k,6.35,1.35,90,'stand-push','concierge');if(c)r.stand(c,6.2,3.75,65,'stand-tablet','concierge');
  r.zone('sign');r.post(['outsign'],1.05,5.3,0);
 },
 'spa-suite':r=>{
  // 큰 수건을 덮고 누운 손님과 머리맡의 테라피스트 — 꽃잎 욕조와 초, 자갈길, 벽에 건 가운
  r.zone('bed');const b=r.f('spa-bed',4.0,3.0,0);r.f('spa-bed',5.75,3.0,0);r.bed(b,'lie-rest','bather');r.prop('spa-cover',b,0,.42);if(b)r.stand(b,4.85,2.45,90,'stand-examine','therapist');
  r.zone('bath');r.f('spa-bath',1.25,3.75,0);r.f('spa-pebbles',2.5,3.7,0);r.f('spa-candles',1.25,5.2,0);
  r.zone('bamboo');r.f('spa-bamboo',1.15,.4,0);
  r.zone('robes');r.pin('spa-robes','back',5.95,.0);
  r.zone('tea');const t=r.f('spa-tea-bar',3.1,.36,0),q=r.on(t,['water'],-.32,-.02);r.prop('teapot-manual',t,.12,.05);r.prop('cup-tea',t,.36,.1);if(q)r.front(q,'stand-fill','customer');
  r.zone('sound');r.wall(['speaker'],'left',1.55,{y:2.0});
 },
 'business-corner':r=>{
  // 세계 시각 벽시계 아래 칸막이 책상 — 여행 가방을 곁에 둔 투숙객이 일하고, 복합기 앞에서는 떠나기 직전의 손님이 출력물을 챙긴다
  r.zone('clocks');r.pin('biz-world-clocks','back',2.75,1.52);
  r.zone('desks');const s=[1.05,2.55,4.05].map(x=>r.desk('biz-carrel',x,.62,'executive-chair','back'));s.forEach((d,i)=>{const m=r.screen(d,['monitor']);if(i===1&&d)r.on(d.desk,['desktop'],.42,-.1,{quiet:true});if(i<2&&d)r.sit(d.chair,i?'sit-type':'sit-mouse','office',{uses:m?[m.id]:[]});});r.f('suitcase-navy',3.3,1.35,20);
  r.zone('print');const p=r.p('printer',6.3,1.0,90);if(p){r.stand(p,5.35,1.35,270,'stand-paper','office');r.f('suitcase-red',5.3,2.0,100);}
  r.zone('help');const c=r.f('desk-reception-small',1.15,3.35,270);r.prop('catalog-paper',c,-.35,.05);r.prop('business-card',c,.4,.1);if(c)r.stand(c,.5,3.4,270,'stand-greet','concierge');r.f('luggage-cart',1.0,4.85,90);
  r.zone('wait');const t=r.f('table-sofa-round',5.05,4.2);r.f('rug-round',5.05,4.2,0);r.prop('catalog-paper',t,-.1,.05,20);r.prop('cup-mug',t,.16,-.1);r.face(r.f('vip-lounge-chair',4.1,4.0,270),t,'conversation');r.face(r.f('vip-lounge-chair',6.0,4.4,90),t,'conversation');
 },
 // ── 비즈니스 호텔 ──
 'capsule-hotel':r=>{
  // 두 층으로 늘어선 캡슐 침대 — 위층에 누워 화면을 보는 손님과 사다리를 오르는 손님, 앞쪽 라운지에는 이어폰을 꽂은 손님. 왼쪽은 번호 라커와 슬리퍼 칸
  r.zone('pods');const [a]=[['capsule-pods',1.17],['capsule-pods-b',3.36],['capsule-pods',5.55]].map(([id,x])=>r.f(id,x,1.09,0)),[,l]=[2.26,4.46].map(x=>r.f('capsule-ladder',x,2.3,0));
  r.bed(a,'lie-phone','customer',{dx:.53,y:1.25});if(l)r.stand(l,4.46,2.75,180,'climb-wall','student',{lift:.3});
  r.zone('air');r.p('purifier',.25,2.78,270);r.zone('locker');r.f('capsule-lockers',.27,4.85,270);r.f('bench-upholstered',1.6,4.35,90);r.f('suitcase-navy',1.65,5.42,30,{quiet:true});
  r.zone('lounge');r.f('rug-round',5.0,4.5,0);const t=r.f('table-sofa-round',4.46,4.2),k=r.f('sofa-single',5.75,4.35,90);r.prop('cup-paper',t,.05,.1);r.sit(k,'lounge-listen','customer');
 },
 // ── 캠핑 · 스키 리조트 ──
 'glamping-tent':r=>{
  // 가운데 기둥이 선 천막 안 — 통나무 침대에 기대어 리모컨을 든 손님과 깔개에서 책을 읽는 아이. 걷어 묶은 출입구 밖은 호숫가 숲
  r.zone('tent');r.pin('glamp-door','left',3.55,.0);r.f('glamp-eave',3.4,.35,0,{e:2.37});r.f('glamp-eave-side',.35,3.2,270,{e:2.37});r.f('glamp-pole',3.35,3.35,0);
  r.zone('bed');const b=r.f('glamp-bed',2.0,1.15,0);r.bed(b,'recline-remote','customer',{dx:-.4});r.f('table-side',3.3,.45,0);r.f('glamp-lanterns',.55,.5,0);
  r.zone('tv');r.f('cabinet-hotel',5.42,.3,0,{quiet:true});r.wall(['tv'],'back',5.42,{y:1.45});
  r.zone('cool');r.p('floorac',6.5,1.2,90);r.zone('fridge');r.p('minifridge',4.2,.28,0);
  r.zone('stove');r.f('glamp-stove',6.2,3.0,90);
  r.zone('rug');const g=r.f('glamp-rug',4.75,4.1,0);r.floor(g,4.6,4.15,330,'floor-read','child',{scale:.7});r.f('camp-chair-rust',6.05,5.05,125);r.f('camp-chair',2.3,4.2,285);
 },
 campsite:r=>{
  // 문을 연 텐트와 차 사이, 장작불을 둘러싼 의자 — 휴대폰을 보는 손님과 음악을 듣는 일행. 뒤는 전나무 숲
  r.zone('tent');r.f('camp-tent',1.45,1.3,0);r.f('camp-pine',3.5,.7,0);
  r.zone('car');r.f('car-suv',5.65,2.3,0);
  r.zone('fire');r.f('camp-fire',2.6,4.1,0);const a=r.f('camp-chair',3.55,3.7,65),b=r.f('camp-chair-rust',1.75,4.75,235);r.sit(a,'sit-phone','customer');r.sit(b,'sit-earbuds','student');
  r.zone('cook');r.f('camp-kitchen',5.3,5.32,0);
  r.zone('sign');r.post(['outsign'],.32,3.75,270);
 },
 'ski-rental':r=>{
  // 벽마다 스키와 보드, 부츠 — 접수대에서 스키를 손보는 직원, 에어드레서에서 대여복을 꺼내는 손님. 창밖은 리프트가 도는 슬로프
  r.zone('wall');r.line('left',.75,['ski-rack']);r.zone('boots');r.line('left',3.6,['ski-boot-shelf']);
  r.zone('screens');r.pin('ski-window','back',2.55,.82);r.wall(['signage'],'back',5.1,{y:1.6});
  r.zone('wear');const d=r.p('airdresser',6.4,.36,0);if(d)r.stand(d,6.3,1.34,185,'stand-hang','skier',{uses:[d.id]});
  r.zone('counter');const c=r.f('ski-counter',3.0,2.3,0);if(c){r.stand(c,2.8,1.65,0,'stand-both-mid','retailer');r.stand(c,3.4,3.1,180,'stand-talk','skier');}
  r.zone('boards');r.f('ski-board-rack',5.65,2.85,0);r.zone('screens');r.pin('ski-helmets','back',5.15,.28);
  r.zone('try');const b=r.f('shop-shoe-bench',1.82,4.55,180);r.sit(b,'sit-drink','skier',{dx:.3});
  kiosk(r,5.2,4.75,0,{pose:'stand-pay',role:'skier'});
 },
 // ── 놀이공원 · 전망대 ──
 'parade-route':r=>{
  // 성과 유니콘을 실은 퍼레이드 차 위에서 손을 흔드는 연기자 — 줄 뒤에서 환호하는 아이와 사진을 찍는 관람객
  r.zone('back');r.f('parade-bunting',4.45,.18,0);const c=r.f('media-column',1.25,.6,0);r.mountOn(c,['outled'],{cols:2,rows:1,e:1.5});r.post(['outsign'],5.55,.66,0);sound(r,3.95,.72);
  r.zone('float');r.f('parade-lane',3.4,2.86,0);const f=r.f('parade-float',3.35,2.82,0);if(f){r.prop('parade-castle',f,-.9,-.2);r.prop('parade-unicorn',f,1.4,0);r.stand(f,3.75,3.07,0,'stand-cheer','parader',{lift:.75});}
  r.zone('crowd');const q=[.95,2.55,5.0].map(x=>r.f('shop-velvet-rope',x,4.45,0));r.stand(q[0],1.0,5.05,180,'stand-cheer','child',{scale:.7});r.stand(q[1],2.1,5.1,190,'stand-photo','customer');r.stand(q[2],5.0,5.1,170,'stand-clap','customer');r.f('shop-balloon-bunch',6.1,5.2,0,{quiet:true});
 },
 observatory:r=>{
  // 두 벽이 모두 통창 — 동전 망원경으로 도시를 내려다보는 관람객, 발아래가 보이는 유리 바닥에 선 아이, 태블릿을 든 안내원
  r.zone('window');r.pin('sky-window','left',2.85,.05);r.pin('sky-window-b','back',1.62,.05);r.tile(['videowall'],'back',5.42,2,2,{y:1.45});
  r.zone('scope');const a=r.f('coin-scope',.95,1.75,270);r.f('coin-scope',.95,4.3,270);if(a)r.front(a,'stand-scope','customer');
  r.zone('glass');const g=r.f('sky-glass-floor',4.0,3.15,0);r.stand(g,4.3,3.2,320,'stand-cheer','child',{scale:.72});if(g)r.stand(g,3.1,3.35,250,'stand-tablet-show','guide');
  kiosk(r,6.05,4.7,0,{role:'student'});r.zone('sound');r.wall(['speaker'],'back',3.72,{y:2.0});r.zone('bench');r.f('bench-upholstered',1.75,5.42,180);
 },
 // ── 박물관 뒤편 ──
 'visitor-center':r=>{
  // 산 모형을 사이에 두고 태블릿으로 탐방로를 알려 주는 안내원과 워치를 확인하는 등산객 — 통나무 안내대의 키오스크, 반달가슴곰 표본, 단풍 든 산이 보이는 창
  r.zone('window');r.pin('park-window','back',3.5,.8);r.wall(['signage'],'back',5.95,{y:1.7});
  r.zone('bear');r.f('park-moon-bear',.95,.6,0);
  r.zone('map');const m=r.f('park-relief-map',2.95,3.2,0);if(m){r.stand(m,3.35,1.95,0,'stand-tablet-show','guide');r.stand(m,2.4,4.5,175,'stand-watch','runner');r.stand(m,3.5,4.4,185,'stand-look','customer');r.f('backpack-red',1.7,4.6,200);}
  r.zone('desk');const d=r.f('park-log-desk',5.45,1.55,0),k=r.on(d,['kiosk'],.72,.06);if(k)r.front(k,'stand-touch-high','customer');
  r.zone('gear');r.pin('park-hike-gear','left',2.55,.35);r.zone('sign');r.f('trail-sign',.45,4.6,270);r.zone('rest');r.f('park-bench',5.7,4.7,180);
 },
 'conservation-lab':r=>{
  // 반쪽만 닦아 낸 초상화에 붓을 댄 보존 처리자와 현미경으로 청자 조각을 맞추는 동료 — 배기 팔과 안료 선반
  r.zone('easel');const e=r.f('restore-easel',2.35,2.05,0);r.pin('restore-fume-arm','back',3.1,1.35);r.f('restore-lamp',1.3,1.2,290);if(e)r.stand(e,1.62,2.82,222,'stand-draw','researcher');
  r.zone('bench');const b=r.desk('restore-bench',5.25,4.35,'care-saddle','front');if(b)r.sit(b.chair,'sit-type','researcher');
  r.zone('shelf');r.f('restore-pigments',4.35,.2,0);r.zone('crate');r.f('art-crate-stack',.62,4.3,270);
  r.zone('record');const d=r.desk('desk-compact',6.1,.36,'office-mesh','back');r.screen(d,['monitor']);if(d)r.on(d.desk,['tablet'],.42,.1,{quiet:true});
 },
 // ── 아쿠아리움 · 과학관 ──
 'aquarium-hall':r=>{
  // 벽 가득한 수조 앞 — 상어를 보고 두 손을 든 아이와 마이크를 든 해설사. 옆벽은 해파리, 앞은 불가사리를 만져 보는 물통
  r.zone('tank');const t=r.pin('aqua-tank','back',3.4,.02);r.pin('aqua-jelly','left',2.0,.15);r.wall(['signage'],'left',4.2,{y:1.6});r.wall(['epaper'],'left',5.35,{y:1.6});
  r.stand(t,2.5,1.75,180,'stand-cheer','child',{scale:.66});r.stand(t,3.25,1.95,185,'stand-view','child',{scale:.78});r.stand(t,4.75,1.45,35,'stand-mic','guide');sound(r,5.95,1.05);r.stand(t,1.55,2.35,175,'stand-photo','customer');
  r.zone('touch');const p=r.f('aqua-touch-pool',5.15,4.25,0);if(p)r.stand(p,4.75,5.25,185,'stand-both-mid','child',{scale:.7});
  r.zone('bench');r.f('bench-upholstered',1.75,4.4,180);
 },
 planetarium:r=>{
  // 별이 비친 돔 안 — 별 투영기를 둘러싼 뒤로 젖힌 의자에서 하늘을 올려다보는 관람객과 우주를 해설하는 진행자
  r.zone('dome');const d=r.pin('dome-sky-back','back',2.92,0),v=r.mountOn(d,['ledwall'],{e:.48});r.pin('dome-sky-side','left',2.85,0);
  if(v)r.stand(v,5.05,1.1,320,'stand-point','presenter',{uses:[v.id]});
  r.zone('hall');r.f('dome-rings',3.5,2.45,0);r.f('dome-projector',3.5,2.45,0);
  const L=[1.5,2.3,3.1,3.9].map(z=>r.f('dome-seat',1.15,z,270)),F=[2.2,3.0,3.8,4.6].map(x=>r.f('dome-seat',x,4.1,180));for(const z of [2.5,3.3])r.f('dome-seat',5.95,z,90);for(const x of [1.45,2.2,4.6,5.35,6.1])r.f('dome-seat',x,5.22,180);
  r.sit(L[1],'lounge-rest','customer');r.sit(L[2],'lounge-rest','senior');r.sit(F[2],'lounge-rest','office');r.sit(F[0],'lounge-rest','customer');
  r.zone('sound');sound(r,6.35,1.35);
 },
 'hands-on-hall':r=>{
  // 플라스마 볼에 손을 댄 아이와 헤드셋을 쓰고 우주를 만지는 아이 — 톱니바퀴 벽, 물 탐구대, 태양계 모형과 태블릿을 든 해설사
  r.zone('gears');r.pin('sci-gear-wall','back',1.85,.3);r.zone('screens');r.wall(['board'],'back',4.75,{y:1.45});r.wall(['signage'],'left',1.7,{y:1.6});
  r.zone('plasma');const p=r.f('sci-plasma-ball',1.7,2.75,0);if(p){r.stand(p,2.42,3.05,70,'stand-touch-high','pupil',{scale:.76});r.stand(p,2.55,1.95,50,'stand-tablet-show','guide');}
  r.zone('water');r.f('sci-water-table',4.85,3.35,0);
  r.zone('orrery');r.f('sci-orrery',1.2,4.75,0);
  r.zone('xr');const x=r.f('rug-accent',5.6,5.05,0);if(x)r.stand(x,5.6,5.05,330,'stand-xr','child',{scale:.78});
 },
 // ── 컨벤션 · 전시장 ──
 'expo-booth':r=>{
  // 조명 트러스와 큰 화면 앞, 회전대에 올린 로봇 팔 — 태블릿으로 설명하는 진행자와 참관객, 헤드셋 체험. 옆 칸은 조립 부스
  r.zone('truss');const t=r.f('expo-truss',3.55,.22,0);r.mountOn(t,['led'],{cols:4,rows:3,dx:.25,dz:-.09,e:.55});
  r.zone('demo');const d=r.f('expo-turntable',3.65,2.5,0);if(d){r.stand(d,2.45,2.85,300,'stand-tablet-show','presenter');r.stand(d,3.7,3.75,180,'stand-look','customer');}
  r.zone('shell');r.f('expo-shell-booth',.82,3.75,270);
  r.zone('info');r.f('brochure-rack',6.2,2.55,0);r.f('roll-banner-blue',6.25,1.5,0);
  r.zone('xr');r.f('rug-round',5.4,4.75,0);const x=r.f('roll-banner',6.3,3.95,0);if(x)r.stand(x,5.4,4.75,330,'stand-xr','office');r.zone('screens');r.wall(['signage'],'left',1.05,{y:1.6});
 },
 'registration-desk':r=>{
  // 명찰 인쇄기와 끈을 펼쳐 놓은 등록대 — 명찰을 건네는 직원과 휴대폰으로 확인하는 참관객. 문 안쪽은 줄지은 부스
  r.zone('screens');r.pin('expo-event-wall','back',4.6,.12);r.pin('expo-hall-gate','left',1.75,.02);r.wall(['signage'],'back',1.55,{y:1.6});
  r.zone('desk');const c=r.f('expo-reg-counter',4.55,2.35,0);if(c){const m=r.on(c,['monitor'],.78,-.12,{rot:180});r.stand(c,5.3,1.6,0,'stand-touch-low','receptionist',{uses:m?[m.id]:[]});r.stand(c,3.95,1.6,0,'stand-greet','receptionist');r.front(c,'stand-pay','office',{tx:-.55});}r.f('expo-lanyards',6.4,3.35,90);
  r.atLeast('kiosk',2);kiosk(r,.45,4.0,270);kiosk(r,.45,5.0,270,{user:false});r.zone('queue');r.f('airport-beltline',5.42,4.75,0);
 },
};
export const CAST={
 'pool-deck':[3,'lifeguard','floor-swim','recline-phone'],'casino-floor':[3,'croupier','stand-cheer','sit-point'],'hotel-porch':[3,'concierge stand-tablet','stand-push','stand-walk'],
 'spa-suite':[2,'lie-rest','therapist'],'business-corner':[3,'sit-type','stand-paper','concierge'],'capsule-hotel':[3,'lie-phone','climb-wall','lounge-listen'],
 'glamping-tent':[2,'recline-remote','child'],campsite:[2,'sit-phone','sit-earbuds'],'ski-rental':[3,'retailer','stand-hang','sit-drink'],
 'parade-route':[4,'parader','child','stand-photo','stand-clap'],observatory:[3,'stand-scope','child','guide'],'visitor-center':[3,'guide','runner','@*kiosk'],
 'conservation-lab':[2,'stand-draw','sit-type'],'aquarium-hall':[4,'guide','child stand-cheer','child stand-both-mid','stand-photo'],planetarium:[4,'presenter','customer lounge-rest','senior lounge-rest','office lounge-rest'],
 'hands-on-hall':[3,'pupil','child stand-xr','guide'],'expo-booth':[3,'presenter','stand-look','stand-xr'],'registration-desk':[3,'receptionist stand-greet','stand-pay','@*kiosk'],
};
export const INTERIORS={
 'pool-deck':{wall:null,floor:['deck','#c9a57c']},
 'casino-floor':{wall:['stripe','#dfc6b4'],floor:['carpet','#8f6a5f'],dado:['wood','#7d5a45',1]},
 'hotel-porch':{wall:null,floor:['paver','#d3cabb']},
 'spa-suite':{wall:['stone','#e4dccb'],floor:['plank','#a98a68'],accent:['slat','#c3a988']},
 'business-corner':{wall:['paint','#d5d9d0'],floor:['carpet','#8d9a9c'],dado:['wood','#a58560',.9]},
 'capsule-hotel':{wall:['paint','#cfd6dc'],floor:['plank','#c4a987']},
 'glamping-tent':{wall:['stripe','#efe2c4'],floor:['deck','#c9a57a']},
 campsite:{wall:null,floor:['grass','#a9bd88']},
 'ski-rental':{wall:['slat','#dcc49c'],floor:['rubber','#a9aeae'],accent:['wood','#cda97a']},
 'parade-route':{wall:null,floor:['paver','#dccfb8']},
 observatory:{wall:['panel','#c3ced6'],floor:['terrazzo','#c9cdce']},
 'visitor-center':{wall:['paint','#e4dbbf'],floor:['plank','#c09f78'],dado:['wood','#a5845c',1]},
 'conservation-lab':{wall:['panel','#dde6ea'],floor:['epoxy','#b3bfc5']},
 'aquarium-hall':{wall:['paint','#aebfcd'],floor:['epoxy','#8199ac'],dado:['panel','#6f8da6',.9]},
 planetarium:{wall:['acoustic','#a9a8c0'],floor:['carpet','#6f7390']},
 'hands-on-hall':{wall:['paint','#f0e3b9'],floor:['rubber','#b9c9c3'],dado:['panel','#e3a98a',.8]},
 'expo-booth':{wall:['panel','#e3e6e8'],floor:['carpet','#8fa3b8']},
 'registration-desk':{wall:['paint','#eef0ec'],floor:['terrazzo','#d3d6d6'],dado:['panel','#a9bfd3',1]},
};
export const SCREENS={menu:'pool-deck',photo:'hotel-porch observatory',advert:'casino-floor',notice:'ski-rental campsite visitor-center aquarium-hall',guide:'registration-desk','advert+guide':'expo-booth','advert+photo':'parade-route',science:'hands-on-hall'};
export const DESKS={slides:'business-corner',record:'conservation-lab registration-desk'};
export const ACTORS={'recline-phone':'swimmer*2','stand-tablet':'concierge','stand-touch-high':'pupil*2','stand-draw':'researcher','stand-both-mid':'child*2','stand-cheer':'parader*2'};
