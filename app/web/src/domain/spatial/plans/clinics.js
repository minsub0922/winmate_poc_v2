// 클리닉과 돌봄 — 치과 · 건강검진센터 · 산후조리원 · 동물병원 · 약국 · 주야간보호센터
import {wallSpeaker} from './blocks.js';

export const PLANS={
 // ── 치과 ──
 'dental-chair':r=>{
  // 누운 환자의 입안을 살피는 치과의사 — 머리맡이 뒷벽 쪽이라 의사의 얼굴과 손이 보인다. 왼쪽 벽 작업대의 모니터에는 방금 찍은 사진
  r.zone('unit');const u=r.f('dental-unit',2.45,3.45,0);r.bed(u,'lie-rest','customer',{dz:-.1});r.stand(u,2.45,2.2,0,'stand-examine','dentist');r.stand(u,1.15,3.15,265,'stand-tablet','nurse');
  r.zone('unit-b');r.f('dental-unit',5.45,3.95,0);r.zone('screen');r.f('glass-rail',3.95,3.55,90,{quiet:true});
  r.zone('store');r.line('back',.2,['cabinet-medical','cabinet-medical']);const c=r.f('clinic-counter',.32,1.5,270);r.on(c,['monitor'],.08,-.04);
  r.zone('poster');r.pin('dental-tooth-poster','back',3.6,1.0);r.pin('dental-pano-film','back',5.2,1.2);
 },
 'dental-consult':r=>{
  // 전자칠판 앞 상담 탁자 — 턱 모형을 사이에 두고 치과의사가 태블릿으로 설명한다. 소파 곁에는 큰 어금니 장식
  r.zone('consult');const b=r.wall(['board'],'back',3.6,{y:1.5}),t=r.table('table-huddle',3.7,3.2,'bank-consult',{e:1,west:1,rotation:90,activity:'conversation'});r.prop('dental-tooth-model',t.table,-.35,0,-90);
  r.sit(t.w[0],'sit-tablet-show','dentist',{uses:b?[b.id]:[]});r.sit(t.e[0],'sit-listen','customer');
  r.zone('casts');r.f('dental-cast-shelf',.18,1.1,270);r.zone('sign');r.pin('dental-tooth-sign','back',1.55,1.2);r.zone('wait');r.f('sofa-modular',.46,3.3,270);r.f('dental-tooth-giant',.75,4.7,20);
  r.zone('film');r.pin('dental-pano-film','back',5.75,1.3);r.zone('cabinet');const k=r.f('cabinet-office-low',5.75,.25,0);r.prop('vase-small',k,.35,0);r.prop('book-stack',k,-.3,0);r.zone('plant');r.f('plant',6.25,4.3,0);
 },
 'dental-scan':r=>{
  // 머리 양옆으로 관구가 도는 파노라마 촬영기에 선 환자 — 납유리 창 너머 조작 책상에서 방사선사가 찍는다
  r.zone('scan');const m=r.f('dental-scan-mat',5.1,1.55,0);r.prop('dental-pano-xray',m,0,-.15);r.stand(m,5.1,1.72,180,'stand-both-mid','customer');
  r.zone('control');const s=r.desk('desk-office',2.1,2.35,'office-mesh','right'),a=r.screen(s,['monitor'],-.36),b=r.screen(s,['allinone'],.38);r.sit(s?.chair,'sit-mouse','nurse',{uses:[a,b].filter(Boolean).map(o=>o.id)});r.f('lead-window',3.4,2.2,270);
  r.zone('film');r.pin('dental-pano-film','left',2.3,1.3);r.zone('chair');r.f('dental-xray-chair',5.3,4.2,0);r.zone('store');r.line('back',.3,['cabinet-medical']);r.zone('apron');r.f('lead-apron-rack',1.5,4.6,15);
 },
 'dental-lab':r=>{
  // 확대등 아래에서 석고 모형을 다듬는 기공사, 앞쪽 책상에서는 화면으로 보철을 그린다. 벽에는 환자별 치아 모형이 가득하다
  r.zone('cad');const s=r.desk('desk-office',5.2,3.3,'office-mesh','back'),m=r.screen(s,['monitor'],-.3);r.on(s?.desk,['laptop'],.42,.1);r.sit(s?.chair,'sit-mouse','researcher',{uses:m?[m.id]:[]});
  r.zone('bench');const b=r.f('dental-bench',1.4,.42,0),c=r.face(r.f('care-saddle',1.25,1.14,180),b,'work');r.f('dental-bench',2.92,.42,0);r.f('care-saddle',2.8,1.14,180);r.sit(c,'sit-type','researcher',{uses:m?[m.id]:[]});
  r.zone('mill');r.f('dental-mill',4.6,.42,0);r.zone('poster');r.pin('dental-tooth-poster','back',5.9,1.0);r.zone('casts');r.f('dental-cast-shelf',.18,2.7,270);r.f('dental-cast-shelf',.18,3.92,270);r.zone('plaster');r.f('dental-cast-table',2.6,3.4,0);
 },
 // ── 건강검진센터 ──
 'checkup-measure':r=>{
  // 검진복 차림으로 신장체중계에 올라선 사람과 태블릿에 적는 간호사, 왼쪽에서는 혈압을 잰다
  r.zone('height');const m=r.f('checkup-mat',3.0,2.1,0);r.prop('checkup-height-scale',m,0,-.12);r.stand(m,3.0,2.13,0,'stand-rest','patient',{lift:.07});r.stand(m,2.05,2.6,290,'stand-tablet','nurse');
  r.zone('bp');const b=r.f('checkup-bp-station',.62,3.0,90);r.sit(b,'sit-mouse','patient',{dz:-.305});
  r.zone('body');const s=r.f('checkup-mat',5.7,1.3,0);r.prop('checkup-body-scan',s,0,-.1);
  r.zone('vision');r.pin('vision-chart','back',4.25,.75);r.f('checkup-foot-mark',4.5,3.2,0);r.zone('screens');r.row(['signage'],'back',.9,2.3,{y:1.55,max:1});
  r.zone('record');const c=r.f('cabinet-office-low',.27,1.2,270);r.on(c,['monitor'],0,0);r.zone('grip');r.f('checkup-grip-stand',5.9,3.6,20);r.zone('wait');r.f('waiting-arm-beam',1.2,5.0,180);
 },
 'checkup-lounge':r=>{
  // 검진복을 입은 사람들이 다음 검사를 기다린다 — 뒷벽은 눈 · 심장 · 폐 표지가 붙은 검사실 문, 간호사가 태블릿으로 순서를 보여 준다
  r.zone('doors');r.pin('checkup-exam-doors','back',2.45,0);r.zone('screens');r.wall(['signage'],'back',5.85,{y:1.5});r.wall(['tv'],'left',3.4,{y:1.45});
  r.zone('seats');r.f('rug-round',2.2,3.4);const a=r.f('vip-lounge-chair',1.2,3.4,270),b=r.f('vip-lounge-chair',2.2,2.4,0),t=r.f('table-sofa-round',2.2,3.4);r.f('vip-lounge-chair',2.2,4.5,180);r.prop('cup-tea',t,.1,.12);r.sit(a,'sit-drink','patient');r.sit(b,'sit-phone','patient');r.stand(t,3.45,3.1,70,'stand-tablet-show','nurse');
  r.zone('tea');const l=r.line('right',2.0,[{f:'worktop-120',as:'bar'}]);r.on(l.names.bar,['water'],-.3,0);r.prop('cup-paper',l.names.bar,.2,0);r.prop('teapot-manual',l.names.bar,.4,0);
  r.zone('seats-b');r.f('vip-lounge-chair',4.85,4.7,180);r.f('table-side',5.5,4.75);r.f('vip-lounge-chair',6.15,4.7,180);r.zone('plant');r.f('plant',.5,.95,0,{quiet:true});wallSpeaker(r);
 },
 'health-consult':r=>{
  // 왼쪽 책상에서는 장기 모형을 앞에 두고 결과를 설명하고, 오른쪽 자리에서는 생체 신호를 재며 화면 속 의사와 이야기한다
  r.zone('desk');const s=r.desk('table-exam',1.9,2.4,'office-mesh','front'),m=r.screen(s,['monitor'],-.3);r.prop('checkup-torso-model',s?.desk,.45,-.02,180);const v=r.face(r.f('medical-visitor',1.9,3.35,180),s?.desk,'conversation');r.sit(s?.chair,'sit-point','doctor',{uses:m?[m.id]:[]});r.sit(v,'sit-listen','customer');
  r.zone('film');r.pin('film-viewer','back',3.1,1.25);r.zone('screen');r.f('panel-fabric',3.75,2.4,90);r.zone('couch');r.f('exam-bed',1.15,4.85,270);
  r.zone('tele');const tv=r.wall(['tv'],'back',5.35,{y:1.5}),k=r.desk('desk-compact',5.3,1.75,'bank-consult','back');r.on(k?.desk,['tablet'],.3,.05);r.on(k?.desk,['earbuds'],-.35,.1);r.f('patient-monitor',6.35,1.75,0);r.sit(k?.chair,'sit-talk','customer',{uses:tv?[tv.id]:[]});
  r.zone('files');r.line('back',.2,['cabinet-medical','cabinet-files']);r.zone('plant');r.f('plant',6.3,4.5,0);
 },
 // ── 산후조리원 ──
 'mother-room':r=>{
  // 등을 세운 침대에 기댄 산모와 아기를 안고 온 간호사 — 곁에 빈 아기 침대와 수유 의자
  r.zone('bed');const b=r.f('mother-bed',2.95,1.1,0);r.prop('mother-quilt',b,0,.44);r.f('baby-bassinet-empty',1.75,.85,0);r.f('table-bedside',3.85,.3,0,{quiet:true});r.f('baby-nursing-chair',.62,2.35,285);r.f('rug-wool',2.6,3.0);r.stand(b,1.85,2.25,285,'stand-baby','nurse');
  r.zone('tv');const l=r.line('left',3.3,[{f:'tv-console',as:'console'},{p:'minifridge'}]);r.wall(['tv'],'left',l.names.console?r.local(l.names.console).z:4.2,{y:1.4});r.bed(b,'recline-phone','mother',{dz:-.02});
  r.zone('closet');r.line('back',4.5,['wardrobe-clothes',{p:'airdresser'}]);r.zone('meal');const t=r.table('table-cafe-round',5.35,3.9,'cafe-bentwood',{e:1,west:1});r.prop('food-plated-meal',t.table,-.08,.02);r.prop('vase-small',t.table,.2,-.12);
 },
 'newborn-nursery':r=>{
  // 유리창 너머의 신생아실 — 간호사가 아기를 안아 보이고, 복도의 가족이 휴대폰에 담는다
  r.zone('window');const g=r.f('baby-nursery-window',3.4,4.1,0);r.stand(g,1.55,3.45,0,'stand-baby','nurse');r.stand(g,1.6,4.85,180,'stand-photo','customer');
  r.zone('cribs');const kinds=['bassinet','baby-bassinet-blue','baby-bassinet-yellow'];for(const [j,z]of [.75,2.05].entries())for(const [i,x]of [.6,1.5,2.4,3.3].entries())r.f(kinds[(i+j)%3],x,z,0);
  r.zone('care');r.f('baby-changing-table-empty',5.9,.36,0);r.zone('desk');const s=r.desk('desk-office',5.4,2.95,'office-mesh','front'),m=r.screen(s,['monitor']);r.sit(s?.chair,'sit-type','nurse',{uses:m?[m.id]:[]});r.zone('hall');r.f('bench-upholstered',5.4,5.35,180);
 },
 'feeding-room':r=>{
  if(r.industry==='OF'){ // 회사 모성보호실 — 아기를 안은 직원과 유축한 모유를 냉장고에 넣는 직원, 누워 쉬는 자리
   r.zone('bay');const c=r.f('baby-nursing-chair',2.35,1.7,15);r.sit(c,'sit-baby','mother');r.prop('baby-breast-pump',r.f('table-side',3.2,1.5,0,{quiet:true}),0,0);r.f('baby-nursing-panel',1.3,1.6,90);
   r.zone('milk');const l=r.line('back',4.4,[{p:'minifridge'},{f:'worktop-120',as:'top'}]);r.prop('baby-breast-pump',l.names.top,-.2,.05);if(l.names.minifridge)r.front(l.names.minifridge,'squat-load','shopper');
   r.zone('care');r.f('baby-changing-table-empty',.36,2.9,270);r.zone('locker');r.f('locker-office',.25,4.55,270);r.zone('tv');r.wall(['tv'],'back',5.5,{y:1.55});r.zone('rest');r.f('bed-day',5.0,4.0,90);r.f('table-side',5.65,3.25,0,{quiet:true});r.zone('plant');r.f('plant',6.35,2.0,0,{quiet:true});return;
  }
  // 달과 별 가림판으로 나눈 수유 자리 — 아기를 안은 산모, 왼쪽에서는 기저귀를 간다
  r.zone('bay-a');const a=r.f('baby-nursing-chair',2.3,1.5,0);r.sit(a,'sit-baby','mother');r.f('baby-nursing-panel',3.25,1.25,90);r.zone('bay-b');r.sit(r.f('baby-nursing-chair',4.3,1.5,0),'lounge-phone','mother');r.f('table-side',4.98,1.4,0,{quiet:true});r.f('baby-nursing-panel',5.5,1.25,90);
  r.zone('water');const c=r.f('clinic-counter',.32,1.75,270);r.on(c,['water'],-.05,0);r.prop('baby-breast-pump',c,.3,.08);r.zone('care');const t=r.f('baby-changing-table',.36,4.2,270);r.stand(t,1.05,4.2,90,'stand-both-mid','customer');
  r.zone('corner');r.f('rug-round',5.0,3.9);r.f('baby-nursing-chair',5.6,3.9,75);r.f('floorlamp',6.4,3.2,0,{quiet:true});r.f('table-side',5.55,4.75,0,{quiet:true});wallSpeaker(r);
 },
 'mother-care':r=>{
  // 아기를 곁에 두고 몸을 푸는 산모 — 관리사의 손길, 옆자리에서는 족욕, 앞쪽은 산후 체조 자리
  r.zone('bed');const b=r.f('massage-bed',2.3,2.6,0);r.bed(b,'lie-rest','mother');r.stand(b,1.55,2.6,270,'stand-examine','therapist');r.f('bassinet',3.15,1.85,0);r.f('salon-trolley',1.3,1.55,0,{quiet:true});
  r.zone('foot');const c=r.f('mother-footbath-chair',5.35,3.2,20);r.sit(c,'lounge-phone','mother',{dz:-.22});r.f('table-side',6.1,3.6,0,{quiet:true});r.zone('move');r.f('mat-yoga',1.6,4.85,90);r.f('gym-ball',.5,4.0);
  r.zone('towel');r.line('back',.2,['towel-shelf']);r.zone('plant');r.f('plant-tall',4.0,.45,0,{quiet:true});wallSpeaker(r);
 },
 'baby-class':r=>{
  // 전자칠판 앞에서 아기 목욕을 시연하는 간호사와, 탁자마다 인형으로 기저귀를 갈아 보는 부모들
  r.zone('board');r.wall(['board'],'back',4.1,{y:1.5});r.pin('baby-care-poster','back',1.9,1.1);r.zone('demo');const t=r.f('baby-bath-table',3.6,1.75,0);r.stand(t,3.25,1.13,0,'stand-both-mid','nurse');
  for(const [i,x,rot,who]of [[0,1.75,90,'mother'],[1,5.25,270,'customer']]){r.zone('pair-'+i);const p=r.f('table-dining-four',x,3.6,rot);r.prop('baby-doll-mat',p,-.2,0);r.prop('towels-folded',p,.45,-.1);r.stand(p,x+(i?.68:-.68),3.6,i?130:rot+180,i?'stand-photo':'stand-both-mid',who);} // 한 사람은 따라 하고 한 사람은 시범을 찍는다
  r.zone('stroller');r.f('stroller',.55,5.1,200);wallSpeaker(r);
 },
 // ── 동물병원 ──
 'vet-front':r=>{
  // 개를 데리고 접수하는 보호자와, 넥칼라를 한 개와 함께 기다리는 보호자 — 왼쪽은 몸무게를 재는 체중계
  r.zone('desk');const c=r.f('reception',2.3,1.85,0);r.pin('pet-paw-sign','back',1.6,1.15);r.stand(c,2.6,1.12,0,'stand-touch-low','nurse');r.on(c,['tablet'],.35,-.05,{rot:180});r.stand(c,2.0,2.75,180,'stand-talk','customer');r.f('dog-standing',2.9,2.95,200);
  r.zone('screens');r.wall(['signage'],'back',3.4,{y:1.6});r.wall(['tv'],'left',3.2,{y:1.5});r.zone('goods');r.line('back',5.2,['pet-shelf']);r.zone('scale');r.f('vet-dog-scale',.75,4.3,270);
  r.zone('wait');const b=r.f('sofa-care',6.3,3.75,90);r.sit(b,'sit-phone','shopper',{dx:.42});r.f('vet-dog-cone',5.2,4.4,40);r.f('pet-carrier',6.3,5.0,350);
 },
 'vet-exam':r=>{
  // 진료대에 엎드린 개를 살피는 수의사, 태블릿에 적는 간호사와 곁을 지키는 보호자
  r.zone('exam');const t=r.f('vet-table',3.1,2.9,0);r.stand(t,3.0,2.28,0,'stand-examine','vet');r.stand(t,4.2,3.1,95,'stand-talk','customer');r.stand(t,1.95,3.1,275,'stand-tablet','nurse');
  r.zone('counter');const c=r.f('clinic-counter',.32,2.0,270);r.on(c,['monitor'],.08,-.04);r.zone('film');r.pin('vet-film','back',2.6,1.3);r.zone('store');r.line('back',4.5,['cabinet-medical','cabinet-medical']);r.zone('owner');r.f('medical-visitor',5.9,3.9,90);r.f('pet-carrier',5.85,4.7,320);r.zone('sono');r.f('sono-machine',1.0,4.5,300);
 },
 'vet-ward':r=>{
  // 넥칼라를 하고 엎드린 개를 돌보는 간호사, 벽을 따라 선 입원장 앞에서 태블릿에 적는 수의사
  r.zone('patient');const p=r.f('vet-dog-recovery',3.6,3.65,0);r.stand(p,3.55,2.78,0,'squat-load','nurse');r.f('stand-iv',4.45,2.85,0);
  r.zone('big');const a=r.f('vet-cage-large',.45,2.95,270);r.stand(a,1.5,1.75,60,'stand-tablet','vet');r.zone('small');r.f('vet-cage',3.35,.4,0);
  r.zone('store');r.line('back',5.4,[{p:'fridge'}]);r.zone('prep');const t=r.f('bench-steel',6.35,3.6,90);r.prop('dish-bowl',t,-.6,.1);r.prop('dish-bowl',t,-.35,.12);r.prop('dish-bowl',t,-.1,.1);r.prop('towels-folded',t,.35,-.05);r.prop('towels-folded',t,.68,-.05);
 },
 'pet-groom':r=>{
  // 미용 테이블의 푸들을 다듬는 미용사와 거품 목욕을 시키는 미용사, 문가에서 기다리는 보호자
  r.zone('groom');const t=r.f('pet-groom-table',2.9,2.95,0);r.stand(t,3.1,2.3,0,'stand-style','retailer');r.f('salon-trolley',1.95,2.45,0,{quiet:true});
  r.zone('bath');const b=r.f('pet-dog-bath',5.2,.42,0);r.stand(b,5.2,1.14,180,'stand-spray','retailer');r.zone('wash');r.line('back',1.7,[{p:'washer'},'towel-shelf','worktop-60']);r.zone('tv');r.wall(['tv'],'left',3.8,{y:1.5});r.zone('goods');r.f('pet-shelf',.22,1.8,270,{quiet:true});
  r.zone('wait');const w=r.f('sofa-modular',5.9,3.9,90);r.sit(w,'sit-phone','shopper',{dx:.35});r.f('pet-carrier',5.1,4.7,330);r.zone('pen');r.f('pet-fence',.95,5.15,0);r.f('pet-fence',1.86,4.26,90);r.f('dog-lying',.9,4.4,300);
 },
 'pet-hotel':r=>{
  // 집 모양 객실에서 쉬는 개와 고양이, 울타리를 두른 잔디 놀이터에서 터널을 지나온 개와 노는 돌봄 직원
  r.zone('suites');const s=r.f('pet-suites',2.2,.55,0);r.stand(s,4.7,2.75,55,'stand-photo','caregiver');r.zone('play');const g=r.f('lawn-patch',2.75,3.95,0);r.f('pet-dog-tunnel',2.4,3.5,0);r.f('dog-standing',3.65,3.7,300);r.stand(g,4.25,4.0,75,'squat-load','caregiver');r.f('dog-lying',2.3,4.35,285);r.f('pet-fence',.95,3.95,90);r.f('pet-fence',1.75,5.15,0);
  r.zone('tv');r.wall(['tv'],'back',4.6,{y:1.6});r.zone('robot');r.p('robotvacuum',6.35,2.4,0);r.zone('goods');r.line('back',5.35,['pet-shelf']);
 },
 // ── 약국 ──
 'pharmacy-counter':r=>{
  // 약장 앞 카운터에서 약사가 약 먹는 법을 태블릿으로 보여 주고, 어르신이 듣는다. 왼쪽 자리의 손님은 번호를 기다린다
  r.zone('shelf');r.f('pharm-medicine-wall',1.3,.25,0);r.f('pharm-medicine-wall',3.86,.25,0);r.zone('counter');const c=r.f('pharm-counter',3.1,2.6,0);r.on(c,['monitor'],-.25,-.08,{rot:180});r.stand(c,4.1,1.85,0,'stand-tablet-show','pharmacist');r.stand(c,4.1,3.4,180,'stand-talk','senior');
  r.zone('screens');r.wall(['signage'],'back',5.95,{y:1.5});r.zone('wait');const b=r.f('waiting-beam',.45,3.3,270);r.sit(b,'sit-phone','customer',{dx:.3});r.zone('goods');r.f('pharm-otc-gondola',5.85,4.75,0);r.zone('plant');r.f('plant',.5,5.2,0,{quiet:true});
 },
 'pharmacy-hall':r=>{
  // 약 상자와 비타민이 층층이 놓인 매대 사이에서 약을 고르는 손님과 권하는 약사, 키오스크로 셈하는 손님
  r.zone('g1');const a=r.f('pharm-otc-gondola',2.0,2.0,0);r.stand(a,1.9,3.0,180,'stand-touch-mid','customer');r.stand(a,3.15,2.75,75,'stand-greet','pharmacist');r.zone('g2');r.f('pharm-otc-gondola',2.0,4.15,0);
  r.zone('wall');r.f('pharm-medicine-wall',1.6,.25,0);r.zone('cross');r.pin('pharm-cross-sign','back',3.6,1.35);r.zone('screens');r.wall(['tv'],'back',4.75,{y:1.36});r.wall(['epaper'],'back',6.05,{y:1.36});
  r.zone('pay');const k=r.f('kiosk-stand',5.9,1.4,0),q=r.on(k,['kiosk'],0,0);if(q)r.front(q,'stand-pay','shopper');r.zone('g3');r.f('pharm-otc-gondola',5.5,4.2,0);
 },
 // ── 주야간보호센터 ──
 'senior-program':r=>{
  // 큰 탁자에 둘러앉아 종이꽃을 만드는 어르신들과 곁에서 돕는 요양보호사
  r.zone('screens');r.wall(['board'],'back',2.0,{y:1.5});r.zone('works');r.pin('senior-craft-wall','back',4.9,.9);
  r.zone('craft');const t=r.table('senior-craft-table',3.2,2.8,'care-highback',{n:2,s:2,pitch:.95});r.sit(t.n[0],'sit-draw','senior');r.sit(t.n[1],'sit-draw','senior');r.stand(t.table,4.5,2.85,90,'stand-tablet-show','caregiver');r.f('walker-frame',1.75,1.9,0);
  r.f('wheelchair-manual',1.4,2.95,280);r.zone('sofa');r.f('sofa-care',.45,4.6,270);r.zone('plant');r.f('plant-tall',6.3,4.7,0,{quiet:true});wallSpeaker(r);
 },
 'senior-rest':r=>{
  // 텔레비전 앞에 줄지은 리클라이너에 기댄 어르신, 낮은 침상에서 낮잠 드는 어르신을 살피는 요양보호사
  r.zone('bed');const b=r.f('senior-nap-bed',1.85,1.15,0);r.prop('senior-quilt',b,0,.34);r.bed(b,'lie-rest','senior');r.stand(b,.92,1.15,280,'stand-examine','caregiver');r.f('table-bedside',2.65,.35,0,{quiet:true});r.f('senior-nap-bed',3.45,1.15,0);
  r.zone('tv');const tv=r.wall(['tv'],'left',3.4,{y:1.4});r.f('tv-console',.24,3.4,270);r.zone('chairs');const c=[1.6,2.85,4.1].map(z=>r.f('senior-recliner',5.4,z,90));r.bed(c[1],'recline-remote','senior',{uses:tv?[tv.id]:[]});r.f('table-side',5.95,4.85,0,{quiet:true});r.f('walker-frame',4.2,3.5,90);r.pin('hand-rail','back',5.4,.78);
 },
 // ── 건강관리실 · 웰니스센터 · 건강증진실 ──
 'wellness-room':r=>{
  /** 체성분 분석기에 선 사람 — 깔개 위에 기기를 올리고, 사람은 기기의 화면을 본다 */
  const scan=(x,z,role)=>{const m=r.f('checkup-mat',x,z,0);r.prop('checkup-body-scan',m,0,-.1);if(role)r.stand(m,x,z+.03,180,'stand-view',role,{lift:.09});return m;};
  if(r.industry==='MD'){ // 주야간보호센터 건강관리실 — 혈압을 재는 어르신과 간호사, 다음 차례인 휠체어의 어르신. 벽에는 어르신별 약 주머니
   r.zone('bp');const b=r.f('checkup-bp-station',.62,2.9,90);r.sit(b,'sit-mouse','senior',{dz:-.305});r.stand(b,1.55,1.95,35,'stand-tablet','nurse');const c=r.f('wheelchair-manual',2.5,3.5,110);r.sit(c,'sit-watch','senior');
   r.zone('medicine');r.pin('senior-pill-pockets','left',1.0,1.15);r.f('cart-medical',2.0,.3,0);r.f('cabinet-medical',3.0,.25,0);
   r.zone('record');const k=r.f('cabinet-office-low',.27,4.75,270);r.on(k,['monitor'],0,0);r.zone('couch');r.f('exam-bed',5.5,1.75,0);r.f('curtain-ward',4.45,1.6,90);r.f('walker-frame',5.45,3.2,0);r.pin('hand-rail','back',5.4,.78);r.zone('sofa');r.f('sofa-care',5.7,4.95,180);return;
  }
  if(r.industry==='PB'){ // 보건소 건강증진실 — 체성분을 재는 주민, 상담 탁자에서는 간호사가 워치로 걸음 수를 보는 법을 알려 준다
   r.zone('scan');scan(1.9,1.3,'customer');r.zone('bp');const bp=r.f('checkup-bp-station',.62,3.2,90);r.sit(bp,'sit-mouse','shopper',{dz:-.305});r.stand(bp,1.6,2.75,55,'stand-tablet','nurse');
   r.zone('talk');const t=r.table('table-huddle',4.3,3.2,'medical-visitor',{e:1,west:1,rotation:90,activity:'conversation'});r.sit(t.w[0],'sit-tablet-show','nurse');r.sit(t.e[0],'sit-watch','customer');
   r.zone('grip');r.f('checkup-grip-stand',3.4,.6,0);r.zone('tv');r.wall(['tv'],'back',4.8,{y:1.5});r.zone('signs');r.pin('checkup-health-plates','left',1.5,1.45);r.zone('mat');r.f('mat-yoga',1.5,4.75,90);r.f('gym-ball',.45,5.2);r.zone('bike');r.f('spin-bike',6.1,1.75,200);return;
  }
  // 시니어 레지던스 웰니스센터 — 자전거를 타는 입주민의 맥박을 재 주는 코치, 체성분을 재는 입주민
  r.zone('bike');const k=r.f('spin-bike',2.5,2.35,270);if(k)r.ride(k,'ride-cycle','senior');r.stand(k,2.35,1.45,350,'stand-watch','therapist');r.f('spin-bike',2.5,3.45,270);r.zone('scan');scan(5.3,1.3,'senior');
  r.zone('tv');r.wall(['tv'],'back',2.6,{y:1.55});r.zone('signs');r.pin('checkup-health-plates','left',2.0,1.45);r.zone('bp');r.f('checkup-bp-station',.6,3.95,270);r.zone('weights');r.f('rehab-light-weights',.85,.35,0);
  r.zone('rest');r.f('rug-round',5.3,3.9);r.f('care-highback',6.05,4.05,75);r.f('care-highback',4.6,4.1,300);const s=r.f('table-side',5.33,3.4);r.on(s,['tablet'],0,0);
 },
};
export const CAST={
 'dental-chair':[3,'dentist','customer lie-rest','nurse'],'dental-consult':[2,'dentist','customer sit-listen'],'dental-scan':[2,'customer','nurse'],'dental-lab':[2,'sit-type','sit-mouse'],
 'checkup-measure':[3,'patient stand-rest','nurse stand-tablet','patient @checkup-bp-station'],'checkup-lounge':[3,'patient sit-drink','patient sit-phone','nurse'],'health-consult':[3,'doctor','customer sit-listen','customer sit-talk'],
 'mother-room':[2,'mother','nurse'],'newborn-nursery':[3,'nurse stand-baby','stand-photo','nurse sit-type'],'feeding-room':[3,'sit-baby','lounge-phone','stand-both-mid','squat-load'],'mother-care':[3,'lie-rest','therapist','lounge-phone'],'baby-class':[3,'nurse','customer','mother'],
 'vet-front':[3,'nurse','stand-talk','sit-phone'],'vet-exam':[3,'vet','customer','nurse'],'vet-ward':[2,'vet','nurse'],'pet-groom':[3,'stand-style','stand-spray','sit-phone'],'pet-hotel':[2,'squat-load','stand-photo'],
 'pharmacy-counter':[3,'pharmacist','senior','sit-phone'],'pharmacy-hall':[3,'stand-touch-mid','pharmacist','stand-pay'],
 'senior-program':[3,'sit-draw','sit-draw','caregiver'],'senior-rest':[3,'lie-rest','caregiver','recline-remote'],'wellness-room':[3,'sit-mouse','ride-cycle','nurse','stand-view','therapist','sit-watch'],
};
export const INTERIORS={
 'dental-chair':{wall:['panel','#d5e8ec'],floor:['vinyl','#dde4e3'],accent:['tile','#c3dfe0']},
 'dental-consult':{wall:['paint','#ecdfc8'],floor:['plank','#d8c3a2'],accent:['slat','#cfb996']},
 'dental-scan':{wall:['panel','#cbd5e0'],floor:['epoxy','#b9c5cc'],dado:['panel','#8fa5b8',1]},
 'dental-lab':{wall:['subway','#f0ede3'],floor:['tile-small','#cfcfc8']},
 'checkup-measure':{wall:['paint','#cfe3dc'],floor:['vinyl','#dbe3dd'],dado:['panel','#9cc3b6',1]},
 'checkup-lounge':{wall:['paint','#e9ddc9'],floor:['carpet','#c3b7a4'],dado:['wood','#b99a74',.9]},
 'health-consult':{wall:['paint','#d6dce8'],floor:['carpet-tile','#b9c0c9'],accent:['acoustic','#b3c0d6']},
 'mother-room':{wall:['paint','#f0dfcf'],floor:['plank','#d3b993'],accent:['stripe','#e6c9bd']},
 'newborn-nursery':{wall:['paint','#d3e3ee'],floor:['vinyl','#e3e6e0'],dado:['paint','#f0d3a8',.9]},
 'feeding-room':{wall:['paint','#ead3da'],floor:['carpet','#d6c6bd'],dado:['wood','#d9c3a0',.9]},
 'mother-care':{wall:['slat','#d3bd9c'],floor:['plank','#b39272']},
 'baby-class':{wall:['paint','#dfe6c6'],floor:['vinyl','#e6dcc6'],accent:['paint','#c3d9b3']},
 'vet-front':{wall:['paint','#f1ebdc'],floor:['terrazzo','#dcd6c6'],accent:['slat','#d3b991']},
 'vet-exam':{wall:['paint','#cfe3e0'],floor:['vinyl','#dfe5e2'],dado:['tile','#a3cbc7',1.1]},
 'vet-ward':{wall:['tile','#dbe6ea'],floor:['epoxy','#bcc9cb']},
 'pet-groom':{wall:['paint','#ecd3d6'],floor:['tile-small','#dcd9d3'],dado:['subway','#f6f4ee',1.2]},
 'pet-hotel':{wall:['paint','#efe4b9'],floor:['plank','#d8c3a2'],accent:['paint','#c3d9a9']},
 'pharmacy-counter':{wall:['paint','#f3f1ea'],floor:['tile','#e3e3dc'],accent:['paint','#cfe6cf']},
 'pharmacy-hall':{wall:['paint','#e6efe3'],floor:['terrazzo','#dad9cf'],dado:['panel','#a3cfb3',1]},
 'senior-program':{wall:['paint','#f0dfb9'],floor:['plank','#d8c3a2'],dado:['wood','#c2a37c',.9]},
 'senior-rest':{wall:['stripe','#dcdfc6'],floor:['carpet','#c5b9a3']},
 'wellness-room':{wall:['paint','#cfe5e5'],floor:['rubber','#c3ccca'],dado:['panel','#8fb9cb',1.1]},
};
export const SCREENS={scan:'dental-scan dental-consult',queue:'checkup-measure checkup-lounge vet-front pharmacy-counter',call:'health-consult',photo:'mother-room feeding-room baby-class pet-groom pet-hotel senior-rest senior-program',exercise:'wellness-room'};
export const DESKS={scan:'dental-chair dental-scan dental-lab',record:'checkup-measure health-consult newborn-nursery vet-exam pharmacy-counter wellness-room'};
export const ACTORS={'stand-photo':'caregiver','sit-tablet-show':'dentist nurse','stand-rest':'patient','sit-mouse':'patient senior','sit-baby':'clerk','stand-spray':'retailer*2','stand-tablet-show':'pharmacist caregiver','squat-load':'nurse','lie-rest':'senior*2','ride-cycle':'senior'};
