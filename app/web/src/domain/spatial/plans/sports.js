// 경기장 뒤편 · 공연 연습 · 피트니스 · 골프장 · 실내 스포츠 — 선수와 회원이 몸을 쓰는 곳
import {familyMount,productFamily} from '../product-families.js';
import {pointAt} from './blocks.js';

/** 스탠드에 올린 스피커 */
const speaker=(r,x,z,rot=0,zone='sound')=>{r.zone(zone);return r.has('speaker')?r.on(r.f('speaker-stand',x,z,rot),['speaker']):null;};
/** 바닥에 까는 넓은 것(물 · 매트 · 코트) — 방이 조금 작아도 안쪽으로 당겨 깐다 */
const lay=(r,id,x,z)=>{const [a,,b]=r.size(id),fit=(v,half,max)=>Math.max(half+.03,Math.min(v,max-half-.03));return r.f(id,fit(x,a/2,r.w),fit(z,b/2,r.d),0,{quiet:r.w<6.7||r.d<5.7});};
/** 받침대에 세운 키오스크 */
const kiosk=(r,x,z,rot=0)=>r.has('kiosk')?r.on(r.f('kiosk-stand',x,z,rot),['kiosk']):null;
/**
 * 도구를 쥔 사람 — 라켓 · 발레 치마처럼 자세에 없는 물건을 그 사람의 몸에 맞춰 쥐여 준다(손에 든 기기와 같은 방식: mount 'held').
 *   hand 는 사람 몸에서 잰 자리 [오른쪽, 위, 앞](m) — 모형의 원점(쥐는 곳)이 거기 온다. 그 사람이 빠지면 도구도 치운다(r.served).
 *   방을 줄였거나 제품을 더한 방에서는 그 사람이 서지 못할 수 있다. 주인 없는 도구가 남지 않게 그때는 맨손으로 둔다 — 그래서 제품을 다 놓은 뒤에 부른다.
 */
function withTool(r,near,x,z,rot,pose,role,tool,[hx,hy,hz],o={}){
 const more=Object.values(r.assets).some(a=>a.productId&&familyMount(a)!=='ceiling'&&r.count(productFamily(a))>0);
 if(!r.stand(near,x,z,rot,pose,role,o)||more||r.w<6.7||r.d<5.7)return;
 const person=r.staging.at(-1),[ox,oy,oz]=r.assets['furniture:'+tool].geometryTransform.offset,t=rot*Math.PI/180,dx=hx-ox,dz=hz-oz;
 const held=r.f(tool,x+dx*Math.cos(t)-dz*Math.sin(t),z+dx*Math.sin(t)+dz*Math.cos(t),rot,{mount:'wall',e:hy+(o.lift||0)-oy});if(!held)return;
 Object.assign(held,{mount:'held',supportId:person.host,carried:true});person.uses=[...(person.uses||[]),held.id];r.served.push({id:held.id,seat:person.host});
}

export const PLANS={
 // ── 경기장 ──
 'mixed-zone':r=>{
  // 경기 뒤 인터뷰 — 협찬사 벽 앞에 선 선수와 마이크 묶음, 난간 너머에서 휴대폰으로 녹음하는 기자와 방송 카메라, 뒤이어 걸어 나오는 선수
  r.zone('wall');const b=r.f('sponsor-backdrop',3.3,1.4);r.f('mic-bank',3.3,2.6);r.stand(b,3.3,2.02,0,'stand-talk','athlete');r.stand(b,1.05,1.95,270,'stand-walk','athlete');
  r.zone('press');r.f('queue-rail',2.55,3.4);const a=r.f('queue-rail',4.09,3.4);r.stand(a,4.3,4.0,157,'stand-photo','office');
  r.zone('camera');const c=r.f('camera-tripod',1.7,4.47,215);r.stand(c,1.27,5.1,215,'stand-touch-mid','operator');
  r.zone('screens');r.wall(['signage'],'back',5.85,{y:1.6});r.zone('pitch');r.pin('pitch-window','left',3.45,.55);speaker(r,.45,.45);
 },
 'tactics-room':r=>{
  // 전술 회의 — 작전판을 짚는 감독과 줄지어 앉은 선수, 자석 말을 놓은 전술 테이블, 경기 영상을 보는 분석관
  r.zone('screens');const b=r.wall(['board'],'back',2.55,{y:1.52});pointAt(r,b,'trainer',{z:.85});
  r.zone('seats');const s=r.seats('dugout-seat',[1.05,1.82,2.59,3.36],[2.85,4.0],180,b);r.sit(s[1],'sit-listen','athlete',{look:1,uses:b?[b.id]:[]});r.sit(s[2],'sit-tablet-lap','athlete');r.sit(s[4],'sit-view','athlete');
  r.zone('table');r.f('tactics-table',5.55,1.5);r.wall(['tv'],'back',5.45,{y:1.6});r.f('soccer-ball',4.45,1.0);
  r.zone('analyst');const d=r.desk('desk-compact',5.75,3.6,'office-mesh','back'),l=r.on(d?.desk,['laptop'],0,0,{state:'open'});r.sit(d?.chair,'sit-laptop','office',{uses:l?[l.id]:[]});
 },
 'team-store':r=>{
  // 팀스토어 — 유니폼 벽에서 한 벌을 꺼내 보는 팬, 응원 머플러와 축구공, 계산대의 직원
  r.zone('kits');const j=r.f('jersey-wall',1.85,.2);r.stand(j,2.35,.98,30,'stand-hang','customer');
  r.zone('screens');r.tile(['videowall'],'back',5.2,2,2,{y:1.55});r.wall(['signage'],'left',3.5,{y:1.5});r.zone('scarf');r.pin('scarf-rail','left',1.75,.75);
  r.zone('display');r.f('ball-cage',2.45,3.6);r.f('kit-mannequin',1.3,3.45);
  r.zone('counter');const c=r.f('checkout-counter',5.2,3.0);r.stand(c,5.0,2.15,0,'stand-tablet','retailer');r.front(c,'stand-pay','customer',{tx:-.3});
  r.zone('kiosk');r.front(kiosk(r,.4,4.85,270),'stand-touch-high','student');
 },
 'racing-hall':r=>{
  // 경마장 관람홀 — 창 너머로 말이 달린다. 망원경으로 좇는 관람객, 배당판 앞에서 환호하는 사람과 태블릿으로 마권을 사는 사람, 발매기
  r.zone('track');const t=r.pin('track-window','back',2.75,.3);r.f('race-viewer',1.9,.72,232);r.stand(t,1.45,1.07,232,'stand-scope','customer');
  r.zone('screens');r.tile(['videowall'],'left',2.95,3,2,{y:1.55});r.wall(['tv'],'back',6.05,{y:1.6});
  r.zone('seats');const s=r.seats('stadium-seat',[1.5,2.08,2.66,4.0,4.58],[2.5,3.45],180,t);r.sit(s[2],'sit-cheer','senior');r.sit(s[3],'sit-tablet-lap','customer');
  r.zone('slip');r.f('bank-form-desk',1.6,4.85);r.zone('kiosk');r.atLeast('kiosk',2);const [k]=[5.55,6.35].map(x=>kiosk(r,x,3.55));r.front(k,'stand-touch-high','customer');
 },
 // ── 공연 제작 ──
 'dance-studio':r=>{
  // 무용 연습 — 벽을 채운 거울 앞에서 팔을 올린 무용수, 이동식 바 옆에서 다리를 들어 올린 무용수, 손뼉으로 박자를 세는 안무가
  r.zone('mirror');for(const x of [1.4,3.81])r.f('mirror-wall',x,.11);r.zone('screens');r.wall(['tv'],'left',2.2,{y:1.55});speaker(r,r.w-.45,.5);r.zone('air');r.p(['purifier'],.25,1.05,270);
  r.zone('bench');r.f('gym-bench',5.6,4.35,180);r.f('gym-bag',5.3,3.8,10);r.zone('dance');r.f('zone-floor',3.35,2.0);const b=r.f('ballet-barre',1.75,4.0);
  r.stand(b,4.6,1.45,62,'stand-clap','trainer');withTool(r,b,3.2,2.2,330,'stand-stretch','runner','held-tutu',[0,1.0,0]);withTool(r,b,1.55,3.28,270,'kick-high','runner','held-tutu',[0,.99,-.06]);
 },
 'live-club':r=>{
  // 라이브클럽 — 조명 트러스 아래 드럼과 기타, 앞에서 팔을 든 관객, 왼쪽은 술병이 놓인 바와 그 뒤의 냉장고
  const {w}=r;r.zone('stage');r.wall(['ledwall'],'back',w/2,{y:1.4});for(const x of [.42,w-.42])r.f('truss-tower',x,.26);r.f('truss-beam',w/2,.26,0,{mount:'wall',e:2.2});r.f('stage-floor-wide',w/2,1.75);
  const k=r.f('praise-drums',3.6,1.5,180);r.sit(r.face(r.f('praise-drum-stool',3.6,.76),k,'lesson'),'sit-drum','performer');for(const x of [1.35,5.45])r.f('amp-stack',x,1.1);
  r.stand(r.f('praise-mic-stand',2.0,2.65),1.95,2.15,350,'stand-guitar','performer');r.atLeast('speaker',2);speaker(r,.42,1.95,0,'speaker-a');speaker(r,w-.42,2.4,0,'speaker-b');
  r.zone('bar');r.p(['fridge'],.45,3.05,270);const b=r.f('bar-counter',1.52,4.22,0);r.stand(b,1.9,5.0,150,'stand-drink','shopper');r.zone('crowd');const m=r.inRoom().find(o=>o.assetId==='furniture:praise-mic-stand');r.stand(m,4.0,3.75,180,'stand-cheer','customer',{zone:'crowd'});r.stand(m,5.1,4.15,185,'stand-cheer','student',{zone:'crowd'}); // 술병이 놓인 바와 무대 앞의 관객
 },
 // ── 피트니스 ──
 'pt-room':r=>{
  // 체성분 상담 — 손잡이를 잡고 발판에 올라선 회원과 결과를 태블릿으로 짚어 주는 트레이너, 벽의 근육 그림. 상담 테이블에는 워치 기록을 보며 기다리는 회원
  r.zone('scan');const m=r.f('body-scanner',2.35,2.75,108);r.stand(r.f('scanner-plate',2.79,2.89,108),2.79,2.89,108,'stand-push','runner',{lift:.03});r.stand(m,3.55,2.05,42,'stand-tablet-show','trainer');
  r.zone('chart');r.pin('muscle-chart','left',3.0,.8);r.zone('screens');r.wall(['tv'],'back',3.1,{y:1.6});r.zone('rack');r.f('gym-power-rack',5.65,.9);r.zone('weights');r.f('gym-dumbbell-rack',5.8,3.2);
  r.zone('table');const t=r.table('table-cafe-round',1.7,4.75,'chair',{n:1,west:1});r.prop('catalog-paper',t.table,.02,.12);r.sit(t.n[0],'sit-watch','runner');
 },
 'pilates-studio':r=>{
  // 리포머에 누운 회원의 자세를 잡아 주는 강사, 매트 위에서 몸을 푸는 회원, 래더 배럴
  r.zone('reformers');const [,b]=[1.0,2.9,4.6].map(x=>r.f('pilates-reformer',x,1.75));r.bed(b,'lie-rest','runner');r.stand(b,2.15,2.0,278,'stand-examine','trainer');
  r.zone('barrel');r.f('ladder-barrel',6.1,2.1);r.zone('screens');r.wall(['tv'],'left',3.9,{y:1.55});r.zone('mat');r.floor(r.f('mat-yoga',1.75,4.6,90),2.3,4.6,90,'floor-stretch','runner');
  r.zone('ball');r.f('gym-ball',5.6,4.25);speaker(r,r.w-.45,.45);
 },
 'swim-lanes':r=>{
  // 실내 수영장 — 바닥과 같은 높이의 물, 레인을 헤엄치는 두 사람과 감시대 위의 안전요원
  r.zone('pool');const p=lay(r,'pool-water',3.88,3.44),X=p?r.local(p).x:3.88;for(const x of [-.96,.96])r.f('lane-rope',X+x,3.5,0,{quiet:true});for(const x of [-1.92,0,1.92])r.f('start-block',X+x,.68);
  r.floor(p,X-1.92,4.0,0,'floor-swim','swimmer');r.floor(p,X+1.92,3.3,180,'floor-swim','swimmer');
  r.zone('guard');r.sit(r.f('guard-chair',.52,3.1,270),'sit-view','lifeguard');r.zone('screens');r.wall(['signage'],'back',3.0,{y:1.65});r.zone('towel');r.f('towel-shelf',.55,.25);speaker(r,.42,1.5,270);
 },
 'jjimjil-hall':r=>{
  // 찜질방 — 황토 불가마 앞 온돌 바닥에 둘러앉아 구운 달걀과 식혜를 먹는 양머리 수건의 사람들, 매트에 누운 사람
  r.zone('kiln');r.f('kiln-dome',1.35,1.5);r.zone('screens');r.wall(['tv'],'back',3.45,{y:1.6});
  r.zone('bar');const l=r.line('back',4.35,[{p:'fridge'},{f:'worktop-90',as:'top'}]);r.on(l.names.top,['water'],0,0);r.prop('cup-paper',l.names.top,.28,.12);
  r.zone('mats');const [a]=[4.55,5.6].map(x=>r.f('sauna-mat',x,2.95));r.bed(a,'lie-phone','bather');
  r.zone('snack');const t=r.f('egg-table',2.05,4.2);r.floor(t,1.25,4.15,270,'floor-sit','bather');r.floor(t,2.15,4.95,180,'floor-sit','bather');
 },
 // ── 골프장 ──
 'golf-clubhouse':r=>{
  // 클럽하우스 로비 — 창 너머 그린, 골프백이 줄지어 선 거치대와 캐디, 안내대에서 체크인하는 골퍼, 창가의 안락의자
  r.zone('view');r.pin('green-window','back',2.75,.25);r.zone('screens');r.tile(['videowall'],'left',2.35,2,2,{y:1.5});r.wall(['speaker'],'left',4.7,{y:2.0,gap:.04});
  r.zone('desk');const c=r.f('reception',4.95,2.85);r.stand(c,4.7,2.12,0,'stand-tablet','receptionist');r.front(c,'stand-talk','customer',{tx:-.1,dist:.55});
  r.zone('bags');r.stand(r.f('golf-bag-stand',1.6,3.9),2.9,4.2,62,'stand-greet','caddie');
  r.zone('lounge');r.f('rug-round',1.75,1.45);r.f('table-sofa-round',1.75,1.45);r.f('vip-lounge-chair',2.7,1.45,90);r.f('vip-lounge-chair',.8,1.45,270);r.zone('plant');r.f('plant-tall',r.w-.5,.5,0,{quiet:true});
 },
 'golf-start':r=>{
  // 스타트하우스 앞 — 출발을 기다리는 골프 카트 두 대, 태블릿으로 조를 확인하는 캐디, 연습 그린에서 워치로 거리를 보는 골퍼
  r.zone('carts');const [,b]=[1.0,2.6].map(x=>r.f('golf-cart',x,2.2)),seat=r.assets['furniture:golf-cart'].geometryTransform.offset[2]-.16; // 앞 좌석은 카트 가운데보다 조금 뒤
  r.sit(b,'sit-phone','customer',{dx:.27,dz:seat});r.stand(b,3.6,3.3,60,'stand-tablet','caddie');
  r.zone('green');r.stand(r.f('putting-green',4.9,4.35),4.7,4.5,300,'stand-watch','customer');r.f('hole-flag',5.95,4.15);
  r.zone('board');r.post(['outsign'],5.35,.45);r.f('tee-clock',4.1,.6);r.zone('tree');r.f('tree-flush',5.98,2.75,0,{quiet:true});r.zone('bags');r.f('golf-bag-stand',1.55,5.15,180);
 },
 'driving-range':r=>{
  // 드라이빙 레인지 — 칸막이로 나눈 타석에서 왼쪽 잔디로 공을 날리는 골퍼들과 스윙을 기록하는 코치, 거리 표지와 그물
  r.zone('field');lay(r,'range-field',2.2,2.88);r.f('range-side-net',.14,2.89,270);for(const [n,x,z]of [[50,3.6,1.35],[100,2.35,3.9],[150,1.0,1.75]])r.f('range-sign-'+n,x,z,270);r.f('hole-flag',2.0,4.6);r.post(['signage'],2.6,.35);
  r.zone('bays');for(const z of [1.05,2.9,4.75])r.f('golf-mat',5.4,z,90);const [a,b]=[1.98,3.83].map(z=>r.f('bay-divider',5.4,z));r.f('ball-hopper',6.5,.35);for(const z of [1.45,3.3])r.f('golf-bag',6.5,z);
  r.stand(a,5.35,1.1,90,'stand-swing','customer');r.stand(b,5.2,2.95,90,'stand-swing','shopper');r.stand(b,6.2,2.75,75,'stand-tablet','trainer');speaker(r,4.35,.4);
 },
 // ── 실내 스포츠 ──
 'climbing-gym':r=>{
  // 실내 암벽 — 색 홀드를 잡고 오르는 사람, 아래에서 동료의 등반을 찍는 사람과 다음 홀드를 가리키는 강사
  r.zone('wall');const a=r.f('climb-wall',1.6,.115,0,{mount:'wall',e:0}),b=r.f('climb-overhang',4.3,.4,0,{mount:'wall',e:0});r.f('climb-wall',.115,2.25,270,{mount:'wall',e:0});r.ceiling({at:6.3}); // 암벽이 벽 위까지 올라와 냉난방기는 오른쪽 끝에
  lay(r,'crash-mat',3.1,2.02);r.stand(a,1.75,.55,180,'climb-wall','student',{lift:.6});r.stand(a,2.75,2.35,212,'stand-photo','customer');r.stand(b,4.4,2.45,165,'stand-point','trainer');
  r.zone('screens');r.wall(['tv'],'left',4.75,{y:1.55});r.zone('bench');r.f('gym-bench',1.95,4.6,180);r.f('gym-bag',1.7,5.1,-12);speaker(r,r.w-.42,.45);r.zone('air');r.p(['purifier'],r.w-.3,1.6,0);
 },
 dojo:r=>{
  // 태권도장 — 샌드백을 차며 시범을 보이는 검은 띠 사범, 따라 차는 어린이와 손뼉으로 구령을 맞추는 어린이. 벽에는 태극기와 띠, 겨루기 보호대
  r.zone('front');r.pin('flag-frame','back',3.2,1.45);r.pin('belt-rack','left',2.2,.75);r.zone('screens');r.wall(['tv'],'back',5.1,{y:1.6});r.zone('hogu');r.f('hogu-rack',1.15,.3);
  r.zone('mat');lay(r,'dojo-mat',3.55,3.15);const k=r.f('kick-bag',4.75,2.35);r.stand(k,2.15,3.85,270,'kick-high','martial',{scale:.72});r.stand(k,3.75,2.55,270,'kick-high','martial');r.stand(k,4.35,4.05,95,'stand-clap','martial',{scale:.72});speaker(r,r.w-.42,.45);
 },
 'indoor-court':r=>{
  // 배드민턴 — 네트를 사이에 두고 스매시를 때리는 선수와 받아 내는 선수
  r.zone('screens');const s=r.wall(['signage'],'back',4.6,{y:1.55});r.zone('court');lay(r,'badminton-court',3.4,2.89);const c=r.f('badminton-net',3.4,2.75)||s;
  withTool(r,c,2.35,1.35,340,'climb-wall','athlete','held-racket-high',[.24,1.88,.28],{lift:.12});withTool(r,c,4.75,4.25,165,'stand-examine','athlete','held-racket-low',[.1,.96,.5]);
 },
 'curling-rink':r=>{
  // 컬링장 — 스톤을 놓으며 미끄러지는 선수와 앞에서 길을 닦는 같은 팀 스위퍼, 하우스 뒤에서 자리를 가리키는 코치. 벽에는 점수판
  r.zone('screens');r.tile(['led'],'back',4.1,3,2,{y:1.55});r.zone('brooms');r.f('broom-rack',.95,.25);const broom=r.f('curling-broom',1.85,.12);speaker(r,r.w-.42,.45);
  r.zone('sheet');lay(r,'curling-sheet',3.4,3.55);const [house,moving]=[['yellow',1.25,2.9],['red',3.55,3.6],['red',1.75,3.35],['yellow',2.35,4.0],['red',1.35,4.35]].map(([m,x,z])=>r.f('curling-stone-'+m,x,z,60));
  r.stand(house,.7,3.6,270,'stand-point','trainer');r.stand(moving,5.7,3.75,90,'slide-curling','athlete');r.stand(moving,3.0,2.7,350,'stand-vacuum','athlete',{device:broom?.id});
 },
};
export const CAST={
 'mixed-zone':[3,'athlete stand-talk','stand-photo','operator'],'tactics-room':[4,'trainer','athlete sit-listen','athlete sit-tablet-lap','sit-laptop'],
 'team-store':[3,'stand-hang','retailer','stand-pay'],'racing-hall':[4,'stand-scope','sit-cheer','sit-tablet-lap','@*kiosk'],
 'dance-studio':[3,'stand-stretch','kick-high','trainer'],'live-club':[4,'stand-guitar','sit-drum','stand-cheer','stand-drink'],
 'pt-room':[3,'stand-push','trainer','sit-watch'],'pilates-studio':[3,'lie-rest','trainer','floor-stretch'],'swim-lanes':[3,'floor-swim','lifeguard','floor-swim'],'jjimjil-hall':[3,'floor-sit','floor-sit','lie-phone'],
 'golf-clubhouse':[3,'receptionist','stand-talk','caddie'],'golf-start':[3,'caddie','sit-phone','stand-watch'],'driving-range':[3,'stand-swing','trainer','stand-swing'],
 'climbing-gym':[3,'climb-wall','stand-photo','trainer'],dojo:[3,'kick-high','kick-high','stand-clap'],'indoor-court':[2,'climb-wall','stand-examine'],'curling-rink':[3,'slide-curling','stand-vacuum','stand-point'],
};
export const INTERIORS={
 'mixed-zone':{wall:['brick','#dcdcd6'],floor:['epoxy','#aab2b5'],dado:['paint','#cf9a90',1]},
 'tactics-room':{wall:['acoustic','#bfccd8'],floor:['carpet-tile','#a9b3ba'],dado:['panel','#7f95a8',1]},
 'team-store':{wall:['paint','#f3f1ea'],floor:['plank','#d8c3a2'],accent:['slat','#cdb896']},
 'racing-hall':{wall:['paint','#cfdfc5'],floor:['terrazzo','#dcd9d0'],dado:['wood','#b99a74',.9]},
 'dance-studio':{wall:['paint','#f3f1ea'],floor:['plank','#dcc195'],accent:['mirror','#cfdbe2']},
 'live-club':{wall:['brick','#cdb8b4'],floor:['concrete','#a59fa6'],accent:['acoustic','#a9a3c3']},
 'pt-room':{wall:['paint','#d2e0ec'],floor:['rubber','#b9bdbc'],dado:['panel','#8fabc4',1]},
 'pilates-studio':{wall:['paint','#ebcfc3'],floor:['plank','#dcc195'],accent:['mirror','#d9dfe0']},
 'swim-lanes':{wall:['tile','#d3e6ec'],floor:['tile-small','#dfe3e2']},
 'jjimjil-hall':{wall:['slat','#d6bd98'],floor:['vinyl','#e0c794']},
 'golf-clubhouse':{wall:['stone','#e6e0d3'],floor:['marble','#e7e3da'],dado:['wood','#a08263',1]},
 'golf-start':{wall:null,floor:['paver','#cfcabc']},
 'driving-range':{wall:null,floor:['concrete','#cfcdc4']},
 'climbing-gym':{wall:['concrete','#cbcbc4'],floor:['rubber','#aeb4b8']},
 dojo:{wall:['paint','#eedfc0'],floor:['plank','#dcc195'],dado:['wood','#c2a37c',1]},
 'indoor-court':{wall:['paint','#cfdfc5'],floor:['plank','#dcc195'],accent:['panel','#9fc0a8']},
 'curling-rink':{wall:['panel','#d2e0ec'],floor:['epoxy','#cfdbe2'],dado:['panel','#7f9dbd',1]},
};
export const SCREENS={score:'mixed-zone indoor-court curling-rink','tactic+sports':'tactics-room',sports:'team-store jjimjil-hall',exercise:'dance-studio pt-room pilates-studio driving-range dojo climbing-gym','departures+departures':'racing-hall golf-start',notice:'swim-lanes golf-clubhouse'};
export const ACTORS={'stand-talk':'athlete*2','sit-listen':'athlete*2','sit-tablet-lap':'athlete','kick-high':'runner*3','stand-push':'runner*2','lie-rest':'runner*2','climb-wall':'athlete*4','stand-examine':'athlete*4','stand-vacuum':'athlete*2','stand-swing':'shopper senior'};
