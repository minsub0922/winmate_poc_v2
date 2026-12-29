// 병원 — 응급 · 집중치료 · 영상 · 검사 · 분만 · 특수병실 · 전문과 진료
import {wallSpeaker} from './blocks.js';

export const PLANS={
 'er-bay':r=>{
  // 뒷벽을 따라 커튼으로 나눈 병상 세 칸 — 구급대원이 밀고 들어온 환자를 의사가 바로 살핀다. 가운데는 의료진 책상
  const {w}=r,bays=[1.15,3.05,4.95].map((x,i)=>{r.zone('bay-'+i);const b=r.f('stretcher',x,1.14,0);r.pin('headwall-panel','back',x,1.12);r.f('patient-monitor',x+.62,.46,0,{quiet:true});return b;});
  for(const [i,x]of [2.12,4.02].entries()){r.zone('bay-'+i);r.f('curtain-ward',x,1.2,90);}
  r.bed(bays[0],'lie-rest','patient');r.stand(bays[0],.42,1.5,90+180,'stand-examine','doctor');r.bed(bays[1],'recline-phone','patient');r.stand(bays[1],2.45,1.6,270,'stand-tablet','nurse');
  r.zone('bay-2');r.f('crash-cart',w-.45,1.75,90);
  // 중증도 · 대기 현황은 왼쪽 벽 화면으로 — 의료진 자리에서 보인다
  r.zone('screens');r.row(['signage'],'left',3.0,4.4,{y:1.55,max:1});
  r.zone('station');const c=r.f('reception',2.75,3.75,0);if(c){const m=r.on(c,['monitor'],-.6,-.05,{rot:180});r.stand(c,2.2,3.02,0,'stand-touch-low','nurse',{uses:m?[m.id]:[]});}
  r.zone('push');const push=r.f('stretcher',w-.95,3.85,0);if(push){r.stand(push,w-.95,5.18,180,'stand-push','paramedic');r.bed(push,'lie-rest','customer');r.stand(push,w-1.62,3.45,270,'stand-tablet','doctor');}
 },
 'icu-bay':r=>{
  // 장비에 둘러싸인 침상 — 인공호흡기를 단 환자와 살피는 의사. 앞쪽 책상의 간호사는 화면으로 병상을 지켜본다
  r.zone('bed');const b=r.f('hospitalbed',3.7,1.62,0);r.pin('headwall-panel','back',3.7,1.12);
  if(b){r.prop('patient-blanket',b,0,.42);r.prop('icu-breathing-tube',b,-.171,-.717);r.bed(b,'lie-rest','patient');}
  r.f('icu-ventilator',2.84,.71,0);r.f('icu-pendant',4.92,.62,0,{mount:'ceiling',e:1.02});r.f('icu-infusion-tower',4.55,1.42,0);
  r.stand(b,2.77,1.95,270,'stand-examine','doctor');
  // 빈 침상 하나 — 왼쪽 벽
  r.zone('bed-b');r.f('hospitalbed',1.13,3.5,270);r.pin('headwall-panel','left',3.5,1.12);r.f('patient-monitor',.47,2.62,270);
  r.zone('station');const s=r.desk('desk-office',5.35,3.75,'office-mesh','back'),m=r.screen(s,['monitor'],-.25),t=r.on(s?.desk,['tablet'],.45,.1);r.sit(s?.chair,'sit-type','nurse',{uses:[m,t].filter(Boolean).map(o=>o.id)});
  r.zone('supply');r.line('back',.1,['cabinet-medical','cabinet-medical']);r.zone('crash');r.f('crash-cart',6.4,1.5,90);
 },
 'nicu-room':r=>{
  // 보육기 넷 — 손 구멍으로 아기를 돌보는 간호사, 아기를 품에 안은 엄마
  r.zone('a');const a=r.f('nicu-incubator',2.2,.75,0);r.stand(a,1.27,.82,270,'stand-examine','nurse');
  r.zone('b');r.f('nicu-incubator',4.3,.75,0);r.zone('c');r.f('nicu-incubator',6.1,.75,0,{quiet:true});
  r.zone('d');r.f('nicu-incubator',.42,2.95,270);const c=r.f('care-highback',.75,4.2,270);r.sit(c,'sit-baby','patient');
  r.zone('station');const s=r.desk('desk-office',4.95,3.75,'office-mesh','left'),m=r.screen(s,['monitor'],-.2),t=r.on(s?.desk,['tablet'],.5,.1);r.sit(s?.chair,'sit-type','nurse',{uses:[m,t].filter(Boolean).map(o=>o.id)});
 },
 'isolation-room':r=>{
  // 유리 앞면과 밀폐문 너머의 환자 — 방호복 차림의 의료진이 안에서 살피고, 전실에서는 보호구를 챙긴다
  r.zone('front');r.f('isolation-front',3.4,3.72,0);
  r.zone('bed');const b=r.f('hospitalbed',1.15,1.35,270);if(b)r.prop('patient-blanket',b,0,.42);r.zone('tv');const tv=r.row(['tv'],'back',2.7,4.5,{y:1.55,max:1})[0];r.bed(b,'recline-remote','patient',{uses:tv?[tv.id]:[]});
  r.zone('bed');r.f('icu-infusion-tower',.36,2.25,270);r.f('patient-monitor',.38,.42,270);r.stand(b,1.75,2.3,180,'stand-tablet','cleanroom');
  r.zone('air');r.f('negative-air-unit',5.7,.3,0);r.zone('chair');r.f('care-highback',5.5,2.3,90);
  r.zone('ppe');const p=r.f('ppe-cart',.42,4.65,270);if(p)r.stand(p,1.2,4.65,90,'stand-both-mid','cleanroom');r.f('medical-waste-bin',.36,5.42,270);r.zone('gurney');r.f('isolation-stretcher',5.6,4.75,90);
 },
 'dialysis-room':r=>{
  // 투석기와 리클라이너가 짝지어 늘어선다 — 텔레비전을 보며 투석받는 환자들과 줄을 확인하는 간호사
  const seats=[0,1,2].map(i=>{r.zone('seat-'+i);const x=.36+i*1.92;r.f('dialysis-machine',x,.72,0);return r.f('dialysis-chair',x+.74,1.22,0);});
  r.zone('seat-3');r.f('dialysis-chair',1.0,3.85,270);r.f('dialysis-machine',.42,4.62,270);
  r.zone('tv');const tv=r.row(['tv'],'left',1.6,3.1,{y:1.65,max:1})[0];
  r.bed(seats[0],'recline-remote','patient',{uses:tv?[tv.id]:[]});r.bed(seats[1],'recline-tablet','patient');r.stand(seats[1],2.28,1.75,270,'stand-examine','nurse');
  r.zone('pantry');const w=r.f('worktop-60',6.12,.35,0);r.on(w,['water'],-.1,0);r.prop('cup-water',w,.18,.1);r.p(['purifier'],6.62,.22,0);
  r.zone('scale');r.f('dialysis-scale',5.6,4.5,0);r.zone('cart');r.f('cart-medical',3.5,3.6,0);
 },
 // ── 영상 · 검사 ──
 'mri-room':r=>{
  // 고리형 촬영기 속으로 들어가는 환자, 납유리 너머 조작실에서 화면 두 대로 촬영하는 방사선사
  r.zone('scan');const s=r.f('ring-scanner',1.8,2.0,0);r.bed(s,'lie-rest','patient',{dz:.82});
  r.zone('window');r.f('lead-window',4.02,2.0,270);
  r.zone('console');const d=r.desk('desk-office',4.97,2.0,'office-mesh','left'),m=r.screen(d,['monitor'],-.36),a=r.screen(d,['allinone'],.38);r.sit(d?.chair,'sit-mouse','nurse',{uses:[m,a].filter(Boolean).map(o=>o.id)});
  r.zone('gurney');r.f('stretcher',5.65,4.7,90);r.zone('coils');r.f('cabinet-medical',.26,4.7,270);
 },
 'angio-room':r=>{
  // C 자 팔이 가슴을 감싼 환자, 천장 화면의 혈관 영상을 보며 시술하는 의사와 장비를 맞추는 간호사
  r.zone('wall');const v=r.has('videowall')?r.tile(['videowall'],'back',2.6,3,2,{y:1.55}):null;
  r.zone('table');const t=r.f('angio-c-arm',2.75,2.85,270);if(t){r.bed(t,'lie-rest','patient',{dz:1.1});r.stand(t,3.75,3.46,180,'stand-examine','surgeon',{uses:v?[v.id]:[]});}r.f('instrument-stand',4.62,3.55,0);r.f('angio-screens',3.6,1.75,0,{mount:'ceiling',e:1.28});
  r.zone('console');const d=r.f('cabinet-office-low',5.7,.26,0),m=r.on(d,['monitor'],-.15,-.05);r.stand(d,5.6,.98,180,'stand-touch-low','nurse',{uses:m?[m.id]:[]});
  r.zone('aprons');r.f('lead-apron-rack',1.3,4.9,0);r.zone('crash');r.f('crash-cart',5.9,4.5,0);
 },
 'endoscopy-room':r=>{
  // 누운 환자 곁에서 내시경을 쥔 의사와 분홍빛 화면의 내시경 타워
  r.zone('bed');const b=r.f('stretcher',2.8,2.1,0);if(b){r.bed(b,'lie-rest','patient');r.prop('endo-scope',b,-.119,-.785);r.stand(b,2.08,1.37,270,'stand-both-mid','surgeon');}
  r.f('endo-tower',3.7,1.2,0);
  r.zone('scopes');r.line('back',5.3,['endo-cabinet']);r.zone('tv');r.row(['tv'],'back',.4,1.9,{y:1.6,max:1});
  r.zone('desk');const d=r.desk('desk-office',.42,2.55,'office-mesh','left'),m=r.screen(d,['monitor']);r.sit(d?.chair,'sit-type','nurse',{uses:m?[m.id]:[]});
  r.zone('wash');r.line('left',4.05,['worktop-sink']);
  // 회복 침대
  r.zone('rest');r.f('curtain-ward',4.75,3.95,90);r.f('stretcher',5.65,3.95,0);
 },
 'blood-draw':r=>{
  // 칸막이 채혈대 셋 — 쿠션에 팔을 올린 환자와 마주 앉은 채혈사, 순번을 뽑는 사람
  r.atLeast('monitor',3);const sets=[.95,2.72,4.49].map(x=>{r.zone('desk');const s=r.desk('blood-desk',x,1.5,'care-saddle','front',{gap:.02});r.on(s?.desk,['monitor'],.42,-.02);const c=r.face(r.f('medical-visitor',x,2.09,180),s?.desk,'conversation');return {s,c};});
  r.sit(sets[1].s?.chair,'sit-keys','nurse');r.sit(sets[1].c,'sit-keys','customer');r.zone('desk');r.on(sets[2].s?.desk,['tablet'],-.05,.12,{quiet:true});
  r.zone('sign');r.wall(['signage'],'back',2.72,{y:1.7});r.zone('desk');r.f('medical-waste-bin',.3,.4,0);
  r.zone('kiosk');const k=r.f('kiosk-stand',6.2,1.0,0),q=r.on(k,['kiosk'],0,0);r.front(q,'stand-touch-high','customer');
  r.zone('wait');r.f('waiting-arm-beam',1.6,4.2,180);const w=r.f('waiting-arm-beam',5.1,4.2,180);r.sit(w,'sit-phone','senior');
 },
 'diagnostic-lab':r=>{
  // 채혈관이 지나가는 자동 분석기와 현미경 작업대 — 검체를 싣는 사람, 화면으로 판독하는 사람
  r.zone('line');const a=r.f('lab-analyser',2.0,.5,0);r.stand(a,.95,1.3,180,'stand-both-mid','researcher');
  r.zone('cold');r.line('back',3.95,[{p:'fridge'}]);r.zone('print');r.p(['printer'],5.7,.4,0);
  r.zone('bench');const d=r.desk('table-lab',2.6,3.1,'clinic-stool','back'),m=r.screen(d,['monitor'],-.4);r.sit(d?.chair,'sit-type','researcher',{uses:m?[m.id]:[]});r.prop('lab-microscope',d?.desk,.35,.05);r.prop('blood-tube-rack',d?.desk,.7,-.15);
  r.zone('bench-b');const e=r.f('table-lab',5.4,3.3,0);r.prop('lab-centrifuge',e,-.5,-.05);r.prop('blood-tube-rack',e,0,.1);r.prop('lab-glassware',e,.5,-.1);
  r.zone('sink');r.line('left',2.5,['worktop-sink','worktop-90']);
 },
 // ── 분만 · 특수병실 · 약제 ──
 'birthing-room':r=>{
  // 분만 침대에 기댄 산모와 손을 잡아 주는 남편, 온열대에서 갓 태어난 아기를 돌보는 간호사
  r.zone('bed');const b=r.f('birth-bed',2.5,1.25,0);r.pin('headwall-panel','back',2.5,1.5);if(b){r.bed(b,'recline-remote','mother',{device:false,look:1});r.prop('patient-blanket',b,0,.42);}
  const c=r.f('medical-visitor',1.45,1.05,270);r.sit(c,'sit-talk','customer');
  r.zone('baby');const h=r.f('infant-warmer',4.65,.5,0);r.stand(h,3.91,.6,270,'stand-examine','nurse');
  r.zone('window');r.pin('ward-window','left',2.9,.62);r.zone('tv');r.row(['tv'],'back',5.35,6.75,{y:1.6,max:1});
  r.zone('family');r.f('sofa',1.35,4.6,180);r.f('table-sofa-round',1.35,3.5,0);wallSpeaker(r,.4);r.zone('ball');r.f('gym-ball',5.3,3.4,0);r.f('mat-yoga',5.3,4.1,90);
 },
 'vip-ward':r=>{
  // 호텔 같은 특실 — 침대에 기대어 태블릿을 보는 환자, 소파에서 텔레비전을 보는 보호자, 옷을 걸어 주는 가족
  r.zone('bed');r.pin('vip-headwall','left',1.55,.4);const b=r.f('hospitalbed',1.4,1.55,270);if(b)r.prop('patient-blanket',b,0,.42);const t=r.f('cabinet-bedside',.55,2.45,270);r.prop('vase-small',t,0,0);r.f('stand-iv',.65,.65,0);r.bed(b,'recline-tablet','patient');
  r.zone('closet');const l=r.line('back',2.85,[{p:'airdresser'},{p:'minifridge'}]);if(l.names.airdresser)r.front(l.names.airdresser,'stand-hang','customer');
  r.zone('tv');r.f('tv-console',5.6,.25,0);const tv=r.wall(['tv'],'back',5.6,{y:1.45});
  r.zone('sofa');const s=r.watch(r.f('sofa',5.4,3.1,180),tv);r.f('coffeetable',5.4,2.0,0);r.f('rug-wool',5.3,2.3,0,{quiet:true});r.sit(s,'lounge-remote','customer',{dx:.45,uses:tv?[tv.id]:[]});
  r.zone('window');r.pin('ward-window','left',4.35,.55);r.zone('dine');r.table('table-cafe-round',1.6,4.4,'dining-arm',{e:1,west:1});r.zone('air');r.p(['purifier'],6.5,4.7,0,{alt:[[6.5,.3,0]]});
 },
 'pharmacy-dispense':r=>{
  if(r.has('signage')){ // 병원 약제부 — 자동 조제기 두 대와 투약 바구니가 늘어선 조제대, 병동으로 약을 가져가는 간호사
   r.zone('machines');r.f('rx-dispenser',.95,.5,0);r.f('rx-dispenser',2.35,.5,0);r.zone('shelves');r.line('back',3.5,['rx-shelf']);r.zone('cold');r.line('back',5.7,[{p:'fridge'}]);
   r.zone('bench');const t=r.f('bench-steel',2.3,2.85,0),u=r.f('bench-steel',4.11,2.85,0),m=r.on(t,['monitor'],-.45,.05,{rot:180});r.prop('rx-tray',t,.4,-.12);r.prop('rx-bags',u,0,.05);r.stand(t,2.65,2.17,0,'stand-both-mid','pharmacist',{uses:m?[m.id]:[]});
   r.zone('sign');r.row(['signage'],'left',2.2,3.8,{y:1.6,max:1});r.zone('ward');const c=r.f('cart-medical',5.75,4.35,90);r.stand(c,5.75,3.7,0,'stand-push','nurse');r.zone('trolley');r.f('cart-service',1.0,4.5,0);return;
  }
  // 동네 약국 — 약장이 벽을 두른 좁은 조제실, 조제대에서 알약을 세는 약사와 처방 화면을 보는 약사
  r.zone('machines');r.f('rx-dispenser',.95,.5,0);r.zone('shelves');r.line('back',1.95,['rx-shelf','rx-shelf']);r.zone('cold');r.line('back',5.85,[{p:'fridge'}]);
  r.zone('side');const l=r.line('left',1.75,['worktop-120','worktop-90']),u=l.items[0],m=r.on(u,['monitor'],0,-.08);r.stand(u,1.05,2.35,90,'stand-examine','pharmacist',{uses:m?[m.id]:[]});
  r.zone('bench');const t=r.f('worktop-180',3.8,3.0,180);r.prop('rx-tray',t,-.5,0,180);r.prop('rx-bags',t,.3,0,180);r.stand(t,4.25,2.32,0,'stand-both-mid','pharmacist');
  r.zone('stock');r.f('carton-pallet',5.6,4.4,0);r.zone('air');r.p(['purifier'],.24,4.7,270);
 },
 'family-wait':r=>{
  // 붉은 등이 켜진 수술실 문 앞 — 나와서 설명하는 집도의와 보호자, 의자에서 기다리는 가족
  r.zone('door');const d=r.f('surgery-door',1.75,.13,0);r.stand(d,2.35,1.2,40,'stand-talk','surgeon');r.stand(d,1.6,2.1,215,'stand-rest','customer');
  r.zone('board');const s=r.row(['signage'],'back',3.5,5.0,{y:1.6,max:1})[0];r.zone('tv');r.row(['tv'],'back',5.3,6.6,{y:1.6,max:1});
  r.zone('seats');const a=r.watch(r.f('waiting-arm-beam',5.1,2.7,180),s),b=r.watch(r.f('waiting-arm-beam',5.1,4.0,180),s);r.sit(a,'sit-listen','senior',{dx:-.6});r.sit(b,'sit-phone','customer',{dx:.6});
  r.zone('water');const w=r.f('worktop-90',.36,3.5,270);r.on(w,['water'],0,0);r.zone('air');r.p(['purifier'],.3,4.8,270);
 },
 // ── 중소병원 ──
 'xray-room':r=>{
  // 감지판에 가슴을 댄 환자와 뒤에서 겨눈 관구 — 납유리 뒤에서 환자를 보며 촬영하는 방사선사
  r.zone('chest');const c=r.f('xray-chest-stand',.14,1.2,270);r.stand(c,.52,1.2,90,'stand-scope','patient');r.f('xray-tube',2.3,.95,90);r.zone('film');r.pin('film-viewer','back',4.0,1.2);
  r.zone('table');r.f('xray-table',5.2,2.1,90);
  r.zone('booth');r.f('lead-window',1.6,3.4,0);const d=r.desk('desk-compact',1.6,4.0,'office-mesh','back'),m=r.screen(d,['monitor']);r.sit(d?.chair,'sit-type','nurse',{uses:m?[m.id]:[]});
  r.zone('aprons');r.f('lead-apron-rack',5.3,4.4,0);
 },
 'manual-therapy':r=>{
  // 줄에 다리를 매단 환자를 손으로 풀어 주는 치료사 — 골격 모형과 자세 분석판
  r.zone('sling');const b=r.f('sling-couch',2.5,1.6,0);if(b){r.bed(b,'lie-rest','patient');r.stand(b,1.55,1.5,270,'stand-examine','therapist');}
  r.zone('chart');r.pin('posture-chart','back',4.35,.25);r.zone('bones');r.f('skeleton-model',5.3,.45,0);r.zone('tv');const tv=r.row(['tv'],'left',1.6,3.2,{y:1.6,max:1})[0];
  r.zone('bars');r.pin('wall-bars','left',4.2,.02);r.zone('mat');const m=r.f('mat-yoga',4.6,3.65,90);r.f('gym-ball',6.1,2.9,0);r.floor(m,5.0,3.65,90,'floor-stretch','patient',{uses:tv?[tv.id]:[]}); // 벽 화면의 운동 영상을 따라 한다
  r.zone('weights');r.f('rehab-light-weights',1.7,4.9,0);r.zone('note');const d=r.f('table-side',6.3,4.4,0);r.on(d,['tablet'],0,0,{quiet:true});
 },
 'ward-lounge':r=>{
  // 수액대를 세운 환자와 휠체어를 탄 환자가 나란히 텔레비전을 보고, 면회 온 가족이 물을 받는다
  r.zone('tv');const tv=r.row(['tv'],'back',4.5,6.2,{y:1.5,max:1})[0];r.f('tv-console',5.35,.25,0);
  r.zone('seats');const a=r.watch(r.f('care-highback',1.75,2.0,245),tv),b=r.watch(r.f('wheelchair-manual',3.05,3.05,228),tv);r.f('stand-iv',1.05,1.7,0);r.f('table-side',2.0,2.85,0);r.sit(a,'sit-view','patient',{uses:tv?[tv.id]:[]});r.sit(b,'sit-view','patient',{uses:tv?[tv.id]:[]});
  r.zone('window');r.pin('ward-window','back',2.35,.62);r.zone('rail');r.pin('ward-handrail','left',1.6,.75);
  r.zone('pantry');const l=r.line('left',3.55,[{f:'worktop-120',as:'top'}]),w=r.on(l.names.top,['water'],-.3,0);r.on(l.names.top,['microwave'],.28,0);r.front(w,'stand-fill','customer');
  r.zone('table');r.table('roundtable',5.3,3.5,'dining-arm',{e:1,west:1});r.zone('tv');r.p(['purifier'],6.5,.2,0);
 },
 // ── 전문과 진료 ──
 'eye-exam':r=>{
  // 세극등을 사이에 두고 마주 앉은 환자와 의사 — 벽의 시력표와 검안 렌즈틀이 달린 의자
  r.zone('slit');const t=r.f('slit-lamp',3.55,2.65,0),a=r.face(r.f('clinic-stool',3.01,2.65,270),t,'work'),b=r.face(r.f('clinic-stool',4.09,2.65,90),t,'work'),c=r.f('cabinet-office-low',3.55,1.45,0),m=r.on(c,['monitor'],0,-.05);r.sit(a,'sit-keys','customer');r.sit(b,'sit-keys','doctor',{uses:m?[m.id]:[]});
  r.zone('chart');r.pin('vision-chart','back',1.2,.75);r.zone('refraction');r.f('refraction-chair',1.35,3.0,180);
  r.zone('sign');r.row(['signage'],'back',2.8,4.3,{y:1.65,max:1});r.zone('store');r.line('back',4.85,['cabinet-medical','cabinet-medical']);
  r.zone('wait');const w=r.f('waiting-arm-beam',5.3,4.2,180);r.sit(w,'sit-phone','senior',{dx:.6});
 },
 'ent-exam':r=>{
  // 진료 의자의 환자 귓속을 들여다보는 의사 — 분무 총과 호스가 걸린 진료대
  r.zone('chair');r.f('ent-unit',2.1,.42,0);const c=r.f('ent-chair',3.5,2.15,0);r.sit(c,'sit-treat','customer',{dz:-.1});r.stand(c,2.8,2.05,275,'stand-style','doctor');
  r.zone('chart');r.pin('ear-chart','back',4.2,1.05);r.zone('tv');r.row(['tv'],'back',5.1,6.6,{y:1.6,max:1});
  r.zone('desk');const d=r.desk('table-exam',.4,3.5,'office-mesh','left'),m=r.screen(d,['monitor']);r.sit(d?.chair,'sit-type','nurse',{uses:m?[m.id]:[]});r.zone('store');r.line('left',1.0,['cabinet-medical']);
  // 오른쪽에는 청력검사 부스와 대기 의자
  r.zone('booth');r.f('hearing-booth',5.95,2.3,0);r.zone('wait');r.f('medical-visitor',4.75,4.4,180);r.f('medical-visitor',5.4,4.4,180);
 },
 'laser-clinic':r=>{
  // 눈을 가리고 누운 고객의 뺨에 레이저를 대는 의사 — 관절 팔이 장비에서 얼굴까지 이어진다
  r.zone('bed');const b=r.f('massage-bed',3.0,2.1,0);if(b){r.bed(b,'lie-rest','patient');r.prop('laser-arm',b,.014,-.445);r.f('laser-device',3.665,1.58,0);r.stand(b,2.3,1.45,270,'stand-examine','doctor');}
  r.zone('shelf');r.line('left',.6,['cabinet-medical']);r.zone('consult');const d=r.desk('table-exam',4.9,3.7,'office-mesh','left'),m=r.screen(d,['monitor'],-.25),t=r.on(d?.desk,['tablet'],.35,.18);r.sit(d?.chair,'sit-tablet','nurse',{uses:[m,t].filter(Boolean).map(o=>o.id)});
  r.zone('vanity');r.f('vanity-station',5.6,.26,0);r.zone('goods');r.f('towel-shelf',.24,3.6,270);
 },
 'ultrasound-room':r=>{
  // 배에 탐촉자를 댄 산모와 벽 화면을 보는 남편 — 진단기에는 부채꼴 영상
  r.zone('bed');const b=r.f('massage-bed',3.2,2.35,0),c=r.f('cabinet-office-low',1.25,1.15,0),m=r.on(c,['monitor'],0,-.05);if(b){r.bed(b,'lie-rest','mother');r.prop('sono-belly',b,0,.02);r.stand(b,2.56,2.37,270,'stand-touch-mid','doctor',{uses:m?[m.id]:[]});}r.f('sono-machine',2.3,1.3,0);
  r.zone('tv');const tv=r.row(['tv'],'back',3.9,5.5,{y:1.6,max:1})[0];r.zone('family');const f=r.watch(r.f('medical-visitor',4.75,2.7,180),tv);r.f('medical-visitor',5.4,2.7,180);r.sit(f,'sit-view','customer',{uses:tv?[tv.id]:[]});
  r.zone('store');r.line('left',3.0,['cabinet-medical']);r.zone('change');r.f('fitting-booth',5.6,4.6,0,{quiet:true});
 },
 'acupuncture-room':r=>{
  // 문살 가리개로 나눈 침상 셋 — 온열등 아래 침을 맞는 환자와 한의사, 서랍이 가득한 한약장과 경혈 모형
  r.zone('herbs');r.line('back',.4,['herb-cabinet']);r.zone('figure');r.f('meridian-figure',3.1,.35,0);
  r.zone('bed');const b=r.f('acu-bed',3.25,2.95,0);if(b){r.bed(b,'lie-rest','patient');r.prop('acu-needles',b,.005,.17);r.stand(b,2.6,3.0,270,'stand-examine','doctor');}r.f('salon-trolley',4.0,2.2,0);r.stand(b,4.15,3.5,100,'stand-tablet','nurse');
  r.zone('bed-b');r.f('acu-bed',.75,3.3,0);r.f('lattice-screen',1.5,3.3,90);r.zone('bed-c');r.f('acu-bed',5.85,2.9,0);r.f('lattice-screen',5.05,2.9,90);
 },
 'pediatric-wait':r=>{
  // 놀이방처럼 꾸민 대기실 — 기린 키재기 앞에서 아이 키를 재는 간호사, 순서를 기다리는 엄마
  r.zone('play');r.f('mat-kids',1.3,2.4,0);r.f('kids-slide',.6,1.25,0);r.f('toy-blocks',2.0,1.0,0,{quiet:true});
  r.zone('giraffe');const g=r.pin('giraffe-chart','back',3.55,.1);r.stand(g,3.62,.42,0,'stand-rest','child',{scale:.7});r.stand(g,4.42,.62,75,'stand-touch-mid','nurse');
  r.zone('fish');r.f('fish-tank',5.95,.27,0);
  r.zone('front');const d=r.f('desk-reception-small',5.75,2.3,0);r.prop('teddy-doctor',d,-.4,.05);r.on(d,['tablet'],.3,-.05,{rot:180,quiet:true});r.stand(d,5.75,1.62,0,'stand-greet','nurse');
  r.zone('tv');r.row(['tv'],'back',1.75,2.85,{y:1.65,max:1});r.zone('wait');const a=r.f('waiting-arm-beam',4.3,3.58,180);r.f('waiting-arm-beam',1.95,4.15,180);r.sit(a,'sit-phone','mother',{dx:-.6});
  r.zone('kids');r.table('table-kids-round',5.6,4.85,'kids-chair',{e:1,west:1,gap:.04});r.zone('water');const w=r.f('worktop-60',.36,5.15,270);r.on(w,['water'],0,0);
 },
};
export const CAST={'er-bay':[3,'customer #push','paramedic','doctor #push'],
 'icu-bay':[3,'doctor','patient','nurse sit-type'],'nicu-room':[3,'nurse stand-examine','sit-baby','nurse sit-type'],'isolation-room':[3,'patient','cleanroom stand-tablet','cleanroom'],'dialysis-room':[3,'nurse','patient recline-remote','patient'],
 'mri-room':[2,'patient','nurse'],'angio-room':[3,'surgeon','patient','nurse'],'endoscopy-room':[3,'surgeon','patient','nurse'],'blood-draw':[3,'nurse','customer sit-keys','@*kiosk'],'diagnostic-lab':[2,'researcher stand-both-mid','researcher sit-type'],
 'birthing-room':[3,'mother','customer','nurse'],'vip-ward':[3,'patient','lounge-remote','stand-hang'],'pharmacy-dispense':[2,'pharmacist stand-both-mid','nurse','pharmacist'],'family-wait':[3,'surgeon','customer stand-rest','senior'],
 'xray-room':[2,'patient','nurse'],'manual-therapy':[3,'therapist','patient lie-rest','patient'],'ward-lounge':[3,'patient','patient','stand-fill'],
 'eye-exam':[3,'doctor','customer','senior'],'ent-exam':[3,'doctor','customer','nurse'],'laser-clinic':[3,'doctor','patient','nurse sit-tablet'],'ultrasound-room':[3,'doctor','mother','customer'],'acupuncture-room':[3,'doctor','patient','nurse'],'pediatric-wait':[3,'child stand-rest','nurse stand-touch-mid','mother'],
};
export const INTERIORS={'er-bay':{wall:['panel','#dcebe6'],floor:['epoxy','#c3d3d0'],dado:['panel','#7fb3a9',1]},
 'icu-bay':{wall:['panel','#d2dcea'],floor:['terrazzo','#d3d9df']},
 'nicu-room':{wall:['stripe','#f0dbe0'],floor:['vinyl','#e6dde2'],dado:['paint','#d9b9c6',.9]},
 'isolation-room':{wall:['tile','#eceee6'],floor:['epoxy','#cbd2c8']},
 'dialysis-room':{wall:['paint','#eee3c8'],floor:['plank','#d8c3a2'],dado:['wood','#c9ad86',.9]},
 'mri-room':{wall:['panel','#dfe6ee'],floor:['vinyl','#d3dbe2'],accent:['slat','#d6c9b4']},
 'angio-room':{wall:['panel','#c3d6dc'],floor:['raised','#a9bac1']},
 'endoscopy-room':{wall:['paint','#f0dccb'],floor:['vinyl','#e3d9cc'],dado:['paint','#d9b7a0',1]},
 'blood-draw':{wall:['paint','#f3f1ea'],floor:['terrazzo','#dcd9d0'],accent:['paint','#e6b9b0']},
 'diagnostic-lab':{wall:['paint','#d5e8df'],floor:['tile-small','#dfe3e2'],dado:['tile','#9fcbb8',1.1]},
 'birthing-room':{wall:['paint','#f3e0d6'],floor:['plank','#cbae88'],accent:['stripe','#e6c9bd']},
 'vip-ward':{wall:['paint','#e3d3b8'],floor:['carpet','#c3b6a4'],dado:['wood','#a08263',.9]},
 'pharmacy-dispense':{wall:['tile','#dfeae2'],floor:['vinyl','#dfe3dd']},
 'family-wait':{wall:['stone','#e4e1d9'],floor:['terrazzo','#d6d4cc'],dado:['paint','#a9bccd',1]},
 'xray-room':{wall:['panel','#cfd6da'],floor:['epoxy','#b9c6c9'],dado:['panel','#9fb1bb',1.1]},
 'manual-therapy':{wall:['paint','#f3efe4'],floor:['plank','#d8c3a2'],accent:['slat','#cdb896']},
 'ward-lounge':{wall:['paint','#f1e6bd'],floor:['vinyl','#dcd7ca'],dado:['wood','#c9ad8a',.9]},
 'eye-exam':{wall:['paint','#cfd9e6'],floor:['vinyl','#d9dde0']},
 'ent-exam':{wall:['paint','#f3f1ea'],floor:['tile','#e2dfd6'],dado:['tile','#a9cfcb',1.2]},
 'laser-clinic':{wall:['paint','#e6d9e6'],floor:['marble','#e7e3da'],accent:['slat','#d6c5b0']},
 'ultrasound-room':{wall:['paint','#ebcfc3'],floor:['plank','#dcc7a6']},
 'acupuncture-room':{wall:['paint','#ece2c9'],floor:['plank','#b98f66'],dado:['wood','#8f6a48',.9]},
 'pediatric-wait':{wall:['paint','#f1e6bd'],floor:['vinyl','#dfe6d9'],dado:['paint','#8fc7b5',.8]},
};
export const SCREENS={queue:'blood-draw',status:'pharmacy-dispense',photo:'isolation-room dialysis-room birthing-room vip-ward ward-lounge pediatric-wait',exercise:'manual-therapy',scan:'angio-room ent-exam',vitals:'endoscopy-room',notice:'eye-exam',ultrasound:'ultrasound-room',cases:'er-bay','cases+photo':'family-wait'};
export const ACTORS={'sit-baby':'patient','sit-tablet':'nurse','sit-keys':'nurse doctor','stand-talk':'surgeon','stand-scope':'patient','stand-style':'doctor','stand-touch-mid':'doctor'};
export const DESKS={vitals:'er-bay icu-bay nicu-room isolation-room dialysis-room birthing-room',scan:'mri-room angio-room xray-room',endoscopy:'endoscopy-room',ultrasound:'ultrasound-room',record:'blood-draw diagnostic-lab vip-ward pharmacy-dispense eye-exam ent-exam laser-clinic acupuncture-room pediatric-wait'};
