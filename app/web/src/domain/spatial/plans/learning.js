// 배우고 기도하고 자라는 곳 — 대학 실습실 · 특별교실 · 학원 · 유치원 · 교회 부속 공간 · 사찰 · 성당
import {kitchenRun,pointAt,wallSpeaker} from './blocks.js';

/** 책상에 모니터를 올리고 그 앞에 사람을 앉힌다. dx 는 화면을 옆으로 비키는 거리 */
function atScreen(r,d,pose,role,dx=0){if(!d)return;const m=r.screen(d,['monitor'],dx);r.sit(d.chair,pose,role,{uses:m?[m.id]:[]});}
/** 스탠드에 올린 스피커 */
function speaker(r,x,z){if(r.has('speaker')){r.zone('speaker');r.on(r.f('speaker-stand',x,z),['speaker']);}}

export const PLANS={
 // ── 대학 캠퍼스 · 실습과 창작 ──
 'maker-space':r=>{
  // 출력 중인 3D 프린터 앞의 학생, 가운데 공작대에서 상자를 짜는 학생, 공구 판과 레이저 가공기
  r.zone('print');r.stand(r.f('maker-printers',1.4,.4),2.92,.68,100,'stand-touch-mid','student');
  r.zone('tools');r.pin('maker-tools','back',4.85,1.0);const b=r.f('table-workbench',4.85,.42);r.on(b,['laptop'],-.45,.05,{state:'open'});r.prop('pen-cup',b,.1,-.15);
  r.zone('laser');r.f('maker-laser',.52,2.45,270);
  r.zone('bench');r.stand(r.f('maker-bench',3.6,3.65),3.75,2.86,0,'stand-both-mid','student');r.f('tool-cart',5.3,3.95,0,{quiet:true});
  r.zone('cad');atScreen(r,r.desk('desk-office',.42,4.6,'office-mesh','left'),'sit-mouse','student');r.zone('screens');r.wall(['signage'],'left',4.4,{y:1.72});
 },
 'nursing-sim':r=>{
  // 실습 마네킹이 누운 침상 둘과 팔 모형 탁자 — 살펴보는 실습생, 전자칠판 앞의 교수
  const beds=[1.15,2.95].map((x,i)=>{r.zone('bed-'+i);const b=r.f('hospitalbed',x,1.2);r.prop('nursing-manikin',b,0,.12);r.f('patient-monitor',x+.82,.42,0,{quiet:true});return b;});r.stand(beds[0],.42,1.4,270,'stand-examine','nurse');
  r.zone('board');const s=r.wall(['board'],'back',5.35,{y:1.5});r.stand(s,4.6,1.05,320,'stand-point','doctor',{uses:s?[s.id]:[]});
  r.zone('arm');const t=r.f('nursing-arm-table',1.85,4.25);r.stand(t,1.55,3.6,0,'stand-both-mid','nurse');r.stand(t,2.4,3.58,0,'stand-tablet','nurse');
  r.zone('desk');const d=r.desk('desk-office',5.7,3.5,'training-stack','back');if(d){r.screen(d,['monitor'],-.3);r.on(d.desk,['tablet'],.45,.05);}
 },
 'culinary-lab':r=>{
  // 시연대에서 재료를 다듬는 강사와 나란한 실습대에서 따라 하는 학생들
  r.zone('demo');const c=r.f('culinary-demo',2.4,1.5);r.on(c,['induction'],-.55,.05);r.mountOn(c,['hood'],{dx:-.54,dz:-.35,e:1.6});r.stand(c,3.0,.76,0,'stand-both-mid','chef');
  r.zone('store');r.line('back',.05,[{p:'fridge'}]);r.zone('oven');r.on(r.f('worktop-90',.345,2.55,270),['oven'],0,.02);r.zone('board');r.wall(['board'],'back',5.45,{y:1.5});
  for(const [i,x]of [2.0,3.8,5.6].entries()){r.zone('station-'+i);r.stand(r.f('culinary-station',x,3.72,90),x-.72,3.7+(i-1)*.2,270,i===1?'stand-cook':'stand-both-mid','baker');}
 },
 'language-lab':r=>{
  // 헤드셋을 쓰고 부스에 앉은 학생들, 세계 지도, 전자칠판 앞의 교수
  r.zone('front');pointAt(r,r.wall(['board'],'back',2.2,{y:1.5}),'lecturer');r.zone('map');r.pin('language-map','back',5.05,.74);
  r.zone('desk');const d=r.desk('desk-compact',5.75,1.35,'training-stack','front',{activity:'lesson'});if(d){r.screen(d,['monitor'],-.18);r.on(d.desk,['desktop'],.42,-.05);}
  r.zone('booths');const seats=[2.85,4.6].flatMap(z=>[.74,1.95,4.72,5.93].map(x=>{const q=r.desk('language-booth',x,z,'library-chair','back',{activity:'lesson',gap:.02});return q&&{...q,m:r.screen(q,['monitor'])};})).filter(Boolean);
  for(const [i,pose]of [[1,'sit-headphone'],[2,'sit-headphone'],[4,'sit-headphone'],[7,'sit-earbuds']])r.sit(seats[i]?.chair,pose,'student',{uses:seats[i]?.m?[seats[i].m.id]:[]});
 },
 'music-room':r=>{
  // 그랜드 피아노를 치는 학생과 어깨너머로 보는 교수, 앞쪽은 보면대와 의자를 둥글게 놓은 합주 자리
  r.zone('piano');const p=r.f('music-grand-piano',3.35,1.95,90);r.sit(r.face(r.f('music-piano-stool',2.12,1.98,270),p,'lesson'),'sit-keys','student');r.stand(p,1.75,1.1,320,'stand-tablet','teacher');
  r.zone('ensemble');for(const [x,z,a,sx,sz]of [[1.35,4.4,230,2.15,3.55],[4.7,4.9,160,4.4,4.05],[5.95,4.1,120,5.25,3.65]]){r.f('training-stack',x,z,a);r.f('music-score-stand',sx,sz,a+180);}r.f('music-score-stand',2.9,4.15,10);r.f('music-cello',5.95,2.3,20);speaker(r,.42,.5);
 },
 'art-studio':r=>{
  // 석고상을 둘러싼 이젤들과 그리는 학생, 벽의 과제와 재료 선반, 화면으로 다듬는 자리
  r.zone('model');r.f('art-plaster-bust',3.1,1.5);r.pin('art-class-wall','back',4.6,1.12);
  for(const [i,id,x,z,a]of [[0,'art-easel-bust',2.1,2.75,340],[1,'art-easel-still',3.95,3.0,10],[2,'art-easel-land',5.7,2.35,30]]){r.zone('easel-'+i);const t=a*Math.PI/180;r.stand(r.f(id,x,z,a),x-Math.sin(t)*.78-.3,z+Math.cos(t)*.78,a+180,'stand-draw',i===1?'artist':'student');}
  r.zone('shelf');r.f('art-class-shelf',.23,1.35,270);r.zone('digital');const d=r.desk('desk-office',.42,4.5,'office-mesh','left');atScreen(r,d,'sit-tablet','student',-.25);r.on(d?.desk,['tablet'],.45,.08);
  r.zone('draft');r.f('desk-drafting',5.5,4.6,180);r.f('drafting-chair',5.5,3.8);
 },
 // ── 촬영 · 취업 ──
 'lecture-studio':r=>{
  const {w}=r;
  if(/원격/.test(r.room.name||'')){ // 대학 — 초록 배경 앞에서 강의하는 교수와 카메라, 송출을 보는 자리
   r.zone('set');const g=r.f('lecture-chroma',1.95,.22);r.f('lecture-chroma-floor',1.95,1.25);r.stand(g,2.1,1.35,330,'stand-clicker','lecturer');for(const [x,z,a]of [[.62,2.35,235],[3.95,1.75,108]])r.f('lecture-softbox',x,z,a);
   r.stand(r.f('studio-camera',2.75,3.45,162),3.02,4.25,162,'stand-touch-mid','operator');r.zone('board');r.wall(['board'],'back',5.35,{y:1.5});speaker(r,w-.42,2.0);
   r.zone('desk');atScreen(r,r.desk('desk-office',5.2,3.55,'office-mesh','back'),'sit-mouse','operator');r.zone('foam');for(const z of [3.6,5.1])r.pin('lecture-foam','left',z,1.1);return;
  }
  // 학원 — 전자칠판에 판서하는 강사를 찍는 인강 촬영
  r.zone('board');r.front(r.wall(['board'],'back',w/2,{y:1.5}),'stand-write-board','teacher',{tx:.45});for(const x of [1.55,w-1.55])r.pin('lecture-foam','back',x,1.05);for(const [x,z,a]of [[1.45,2.2,222],[w-.75,2.0,132]])r.f('lecture-softbox',x,z,a);
  r.zone('camera');r.stand(r.f('studio-camera',w/2,3.55,180),w/2+.35,4.3,180,'stand-touch-mid','operator');
  r.zone('edit');const d=r.desk('desk-office',.42,4.35,'office-mesh','left');atScreen(r,d,'sit-type','operator',-.3);r.on(d?.desk,['laptop'],.42,0,{state:'open'});
 },
 'career-center':r=>{
  // 면접 부스에서 화면을 보고 답하는 지원자, 상담 탁자의 상담사와 학생, 대여 정장과 채용 공고판
  r.zone('booth');const b=r.f('career-booth',1.05,1.12,270);r.mountOn(b,['monitor'],{dz:-.65,e:.752});r.sit(b,'sit-talk','presenter',{turn:180,dz:.26});
  r.zone('screens');r.wall(['tv'],'left',4.5,{y:1.72});r.zone('suits');r.f('career-suits',3.15,.28);r.zone('jobs');r.stand(r.pin('career-board','back',5.3,1.0),5.45,.95,180,'stand-look','student');
  r.zone('consult');const t=r.table('table-huddle',4.6,3.55,'visitor-cantilever',{e:1,west:1,activity:'collaborate'});r.prop('catalog-paper',t.table,.3,.1);r.on(t.table,['tablet'],-.35,.05,{quiet:true});r.sit(t.w[0],'sit-tablet-show','teacher');r.sit(t.e[0],'sit-listen','student');
  r.zone('desk');const d=r.desk('desk-office',.42,4.5,'office-mesh','left');r.on(d?.desk,['laptop'],0,0,{state:'open'});r.sit(d?.chair,'sit-laptop','student');
 },
 // ── 특별교실 ──
 'science-lab':r=>{
  // 개수대가 있는 실험대에서 실험하는 학생들, 전자칠판 앞의 교사, 골격 모형
  r.zone('board');pointAt(r,r.wall(['board'],'back',2.45,{y:1.5}),'teacher');r.zone('cabinet');r.line('back',4.35,['cabinet-medical']);r.f('science-skeleton',5.75,.45);r.zone('air');r.p(['purifier'],.2,3.5,270);
  const benches=[[1.75,2.75],[4.95,2.75],[1.55,4.6],[5.2,4.6]].map(([x,z],i)=>{r.zone('bench-'+i);const b=r.f('science-bench',x,z);r.on(b,['tablet'],.76,.26);return b;});
  r.stand(benches[1],4.65,2.0,0,'stand-both-mid','child',{scale:.82});r.stand(benches[2],1.35,3.85,0,'stand-examine','child',{scale:.8});r.stand(benches[0],2.95,2.8,90,'stand-look','child',{scale:.8});
 },
 'robot-class':r=>{
  /** 모둠 탁자 — 부품 상자와 노트북(또는 태블릿), 앉은 아이 하나 */
  const group=(x,z,device,arm)=>{const t=r.table('table-huddle',x,z,'school-chair',{n:2,activity:'lesson'});r.prop('robot-class-kit',t.table,.4,.05);r.on(t.table,[device],-.44,-.12,{rot:180,state:'open'});if(arm)r.prop('robot-class-arm',t.table,-.04,.06);r.sit(t.n[0],device==='laptop'?'sit-type':'sit-tablet','child',{scale:.78});};
  if(/학원|코딩/.test(r.room.name||'')){ // 학원 — 앞쪽 탁자에서 코딩하고 뒤쪽 경기 매트에서 바로 돌려 본다
   r.zone('board');pointAt(r,r.wall(['board'],'back',5.35,{y:1.5}),'teacher');
   r.zone('mat');const m=r.f('robot-class-mat',1.8,1.5);r.f('robot-class-rover',1.05,1.2,250);r.f('robot-class-rover',2.6,1.75,70);r.floor(m,1.95,2.62,180,'floor-tablet','child',{scale:.78});r.zone('table-0');group(1.75,4.35,'tablet');r.zone('table-1');group(5.05,3.75,'laptop',true);return;
  }
  // 학교 — 경기 매트를 둘러싼 아이와 손뼉 치는 교사, 가상현실을 써 보는 아이, 뒤쪽 모둠 탁자
  r.zone('board');r.wall(['board'],'back',2.3,{y:1.5});
  r.zone('mat');const m=r.f('robot-class-mat',2.7,3.65);r.f('robot-class-rover',2.0,3.4,250);r.f('robot-class-rover',3.45,3.95,75);r.floor(m,.95,3.55,275,'floor-tablet','child',{scale:.76});r.stand(m,3.35,2.25,30,'stand-clap','teacher');r.floor(m,2.6,2.45,0,'floor-sit','child',{scale:.74});r.zone('table');group(5.35,2.2,'laptop',true);
  r.zone('xr');const q=r.f('desk-compact',5.5,4.7);r.on(q,['tablet'],.35,0);r.prop('robot-class-kit',q,-.2,.02);r.stand(q,5.2,3.95,20,'stand-xr','child',{scale:.8});
 },
 'driving-sim':r=>{
  // 화면을 보고 운전대를 잡은 수강생, 옆에서 기록하는 강사
  r.atLeast('videowall',8);for(const [i,x]of [1.65,5.0].entries()){r.zone('sim-'+i);r.tile(['videowall'],'back',x,2,2,{y:1.45});const c=r.f('driving-cockpit',x,2.35,180);r.sit(c,'sit-wheel',i?'customer':'student',{dz:-.52});if(!i)r.stand(c,x+1.35,2.95,60,'stand-tablet','trainer');}
  r.zone('signs');r.pin('driving-signs','left',2.6,1.3);r.zone('desk');r.screen(r.desk('desk-office',.42,4.65,'office-mesh','left'),['monitor']);r.zone('cone');for(const x of [4.6,5.3,6.0])r.f('safety-cone',x,4.9,0,{quiet:true});
 },
 'after-school':r=>{
  // 따뜻한 마루의 낮은 상에 둘러앉은 아이들과 간식을 내오는 돌봄 선생님, 책가방 걸이
  r.zone('tv');r.wall(['tv'],'back',2.35,{y:1.62});for(const x of [1.8,2.88])r.f('shelf-kids',x,.18);r.zone('bags');r.pin('school-bag-rack','back',4.6,.92);r.zone('board');r.pin('month-board','left',2.3,.95);r.zone('snack');r.line('back',5.86,[{p:'fridge'}]);
  const pad=(yellow,x,z)=>r.f(yellow?'kids-pad-yellow':'kids-pad-green',x,z);
  r.zone('table-a');const t=r.f('kids-craft-table',2.35,3.65),[a,,b,,c]=[[0,1.95,2.92],[1,2.8,2.92],[0,3.55,3.65],[1,2.35,4.4],[0,1.15,3.65]].map(p=>pad(...p));
  r.floor(a,1.95,2.9,0,'floor-read','child',{scale:.76});r.floor(b,3.58,3.65,90,'floor-tablet','child',{scale:.78});r.floor(c,1.12,3.65,270,'floor-play','child',{scale:.74});r.stand(t,3.4,2.5,20,'stand-tray','caregiver');
  r.zone('table-b');r.f('kids-craft-table',5.35,4.1);for(const p of [[0,4.95,3.36],[1,5.75,3.36],[0,5.35,4.85]])pad(...p);
 },
 'school-nurse':r=>{
  // 이불을 덮고 쉬는 아이, 다친 무릎을 살피는 보건 선생님, 시력표와 신장 체중계
  r.zone('bed-0');r.f('school-bed',.72,1.12);r.f('curtain-ward',1.52,1.15,90);r.zone('bed-1');r.bed(r.f('school-bed-used',2.47,1.12),'recline-tablet','child',{scale:.8});
  r.zone('care');r.line('back',3.5,['cabinet-medical',.1,{p:'fridge'}]);r.zone('measure');r.f('school-height-scale',6.35,.42);r.zone('chart');r.pin('school-eye-chart','left',3.6,1.0);
  r.zone('knee');const c=r.f('school-chair',2.45,4.0,270);r.sit(c,'sit-view','child',{scale:.8});r.stand(c,3.32,4.03,90,'squat-check','nurse');
  r.zone('desk');const d=r.desk('desk-office',5.35,3.7,'office-mesh','back');r.screen(d,['monitor']);r.prop('paper-tray',d?.desk,.5,.05);
 },
 'mass-kitchen':r=>{
  const kettle=(i,x,z,rot)=>r.f(i%2?'bulk-kettle-cream':'bulk-kettle',x,z,rot),range=x=>{r.zone('range');r.on(r.f('prep-steel',x,.4),['induction'],0,.02);r.wall(['hood'],'back',x,{e:1.6,zone:'range'});};
  if(r.industry==='FB'){ // 센트럴키친 — 왼쪽 벽을 따라 늘어선 국솥 셋, 가운데 긴 작업대에서 나눠 담고 바트 운반대로 뺀다
   r.zone('kettles');r.pin('bulk-hood','left',2.35,1.92);const [,b,c]=[1.15,2.85,4.55].map((z,i)=>kettle(i,.68,z,270));r.stand(b,1.62,2.0,130,'stand-both-mid','chef');r.stand(c,1.75,3.7,90,'stand-taste','chef');
   range(3.05);r.line('back',4.0,['bulk-rice-cabinet']);r.line('back',5.0,[{p:'fridge'}]);
   r.zone('pack');const a=r.f('prep-steel',3.95,3.05),d=r.f('prep-steel',5.76,3.05);r.prop('food-prep-board',a,-.5,.05);r.prop('food-stew-pot',a,.3,0);r.prop('food-produce-basket',d,-.45,0);r.stand(d,5.4,2.28,0,'stand-tablet','chef');r.stand(a,4.2,2.3,0,'stand-both-mid','chef');
   r.zone('trolley');for(const x of [5.0,5.95])r.f('bulk-pan-trolley',x,4.85);return;
  }
  // 학교 급식실 — 큰 후드 아래 국솥 둘을 젓는 조리원, 취반기와 식판을 실은 배식차
  r.zone('kettles');r.pin('bulk-hood','back',1.95,1.92);const [a,b]=[1.0,2.88].map((x,i)=>kettle(i,x,.68));r.stand(a,1.95,1.5,130,'stand-both-mid','chef');r.stand(b,2.85,1.62,180,'stand-taste','chef');
  range(4.95);r.line('back',5.92,[{p:'fridge'}]);r.zone('wash');r.line('left',1.75,['bulk-rice-cabinet','sink-steel',{p:'dishwasher'}]);
  r.zone('prep');const c=r.f('prep-steel',3.2,3.55),d=r.f('prep-steel',5.02,3.55);r.prop('food-prep-board',c,-.4,.05);r.prop('food-produce-basket',c,.45,-.05);r.prop('food-prep-board',d,.4,.05);r.stand(c,3.1,2.8,0,'stand-both-mid','chef');r.stand(d,5.25,2.8,0,'stand-tablet','chef');r.zone('trays');r.f('school-lunch-cart',4.85,4.95);r.f('bulk-pan-trolley',6.1,4.95);
 },
 // ── 교회 부속 공간 ──
 'mother-chapel':r=>{
  // 방음 창 너머로 예배를 보며 아기를 어르는 엄마들, 바닥에서 노는 아이
  r.zone('window');r.stand(r.pin('church-sanctuary-window','back',2.25,.78),3.0,1.0,25,'stand-baby','mother');r.zone('tv');r.wall(['tv'],'back',5.1,{y:1.62});r.f('shelf-kids',5.1,.18);
  r.zone('sofa');r.sit(r.f('sofa-care',.48,3.0,270),'sit-baby','mother',{dx:.2});r.f('table-side',.4,1.75,0,{quiet:true});
  r.zone('play');const m=r.f('mat-kids',2.95,3.75);r.floor(m,2.75,3.85,310,'floor-play','child',{scale:.62});r.floor(m,3.45,3.55,70,'floor-sit','mother');r.f('toy-blocks',4.95,3.1);r.zone('stroller');r.f('stroller',5.75,4.6,300);wallSpeaker(r);
 },
 'band-room':r=>{
  // 십자가 아래에서 맞춰 보는 드럼 · 건반 · 기타와 노래
  r.zone('cross');r.pin('church-wall-cross','back',2.95,1.1);for(const x of [1.45,4.45,5.65])r.pin('lecture-foam','back',x,1.05);r.zone('tv');r.wall(['tv'],'left',2.2,{y:1.6});
  r.zone('drum');const k=r.f('praise-drums',4.95,1.6,180);r.sit(r.face(r.f('praise-drum-stool',4.95,.78),k,'lesson'),'sit-drum','performer');
  r.zone('keys');const p=r.f('praise-keyboard',1.75,2.35,90);r.sit(r.face(r.f('music-piano-stool',1.12,2.35,270),p,'lesson'),'sit-keys','student');
  r.zone('voice');r.stand(r.f('praise-mic-stand',3.35,3.35),3.32,2.92,0,'stand-mic','customer');r.f('music-score-stand',2.62,3.6,200);r.zone('guitar');r.f('praise-guitar-amp',5.75,3.0,340);r.stand(r.f('praise-mic-stand',5.05,4.1),4.98,3.62,350,'stand-guitar','student');
  speaker(r,.5,.55);r.zone('choir');r.seats('training-stack',[.5,1.1],[4.35,5.05],270);r.f('music-score-stand',1.95,4.7,90);
 },
 'welcome-lobby':r=>{
  // 등록 키오스크를 누르는 방문객, 커피를 내리는 봉사자, 책을 펴 두고 마시는 교인 — 십자가와 책 진열장이 있는 북카페
  r.zone('cross');r.pin('church-wall-cross','back',1.15,1.1);r.zone('books');r.f('church-book-shelf',2.95,.24);r.zone('screens');r.wall(['signage'],'back',5.35,{y:1.6});
  r.zone('bar');const c=r.f('counter',1.3,2.75,270);r.prop('coffee-machine',c,-.75,-.05);r.on(c,['water'],-.1,-.05);r.prop('cup-mug',c,.25,-.1);r.prop('cup-paper',c,.42,.1);r.prop('bread-tray',c,.8,0);r.stand(c,.52,2.6,270,'stand-both-mid','barista');
  if(r.has('kiosk')){r.zone('check');const q=r.f('kiosk-stand',5.35,1.55);r.front(r.on(q,['kiosk']),'stand-touch-high','customer');r.stand(q,4.45,1.7,320,'stand-greet','guide');}
  r.zone('table-a');const a=r.table('table-cafe-round',3.45,3.55,'cafe-bentwood',{e:1,west:1});r.prop('cup-mug',a.table,.16,.08);r.prop('book-open',a.table,-.1,-.02);r.sit(a.w[0],'sit-drink','customer');r.sit(a.e[0],'sit-talk','senior');
  r.zone('table-b');r.prop('book-stack',r.table('table-cafe-round',5.5,4.5,'cafe-bentwood',{e:1,west:1}).table);r.zone('plant');r.f('plant-tall',.42,5.2,0,{quiet:true});
 },
 // ── 어린이집 · 유치원 ──
 'kinder-entry':r=>{
  // 현관에서 아이를 맞아 출석을 적는 선생님과 유모차를 끌고 온 부모, 작은 신발이 놓인 신발장
  r.zone('door');const g=r.pin('kinder-door','left',2.3,0);r.f('mat-entry',.75,2.3,90);r.f('umbrella-basket',.32,3.85,0,{quiet:true});r.zone('tv');r.wall(['tv'],'back',4.6,{y:1.72});
  r.zone('shoes');for(const x of [2.0,4.25])r.f('kinder-shoes',x,.21);r.pin('kinder-art-line','back',2.1,1.4);r.zone('bench');r.sit(r.f('kinder-bench',4.2,1.65),'sit-view','child',{dx:-.25,scale:.64});
  r.zone('greet');for(const [x,z,rot,pose,role,scale]of [[3.85,3.65,75,'stand-tablet','teacher'],[2.75,3.4,285,'stand-walk','child',.66],[1.85,3.15,290,'stand-talk','customer']])r.stand(g,x,z,rot,pose,role,{zone:'greet',scale});r.f('stroller',1.6,4.15,300);
  r.zone('hook');r.f('locker-children',.2,5.05,270,{quiet:true});r.f('kinder-foot-steps',5.05,4.3,20);r.zone('plant');r.f('plant',6.35,.5,0,{quiet:true});
 },
 'kinder-class':r=>{
  // 색 깔개에 둘러앉아 그림책을 듣는 아이들, 소꿉 주방과 블록
  r.zone('tv');r.wall(['tv'],'back',1.6,{y:1.6});for(const x of [1.08,2.16])r.f('shelf-kids',x,.18);r.zone('kitchen');r.f('kinder-play-kitchen',4.1,.24);r.f('toy-blocks',5.7,.75);r.zone('art');r.pin('kinder-art-line','left',2.9,1.45);
  r.zone('story');const m=r.f('kinder-story-rug',2.35,3.2);r.floor(m,2.35,2.35,0,'floor-read','teacher');r.floor(m,1.55,3.45,245,'floor-sit','child',{scale:.64});r.floor(m,3.15,3.45,115,'floor-tablet','child',{scale:.62});
  r.zone('table');const t=r.table('table-kids-round',5.45,3.85,'kids-chair',{n:1,e:1,west:1,s:1});r.prop('catalog-paper',t.table,.1,.1);r.prop('pencil-pair',t.table,-.15,-.05);r.on(t.table,['tablet'],-.1,.2,{quiet:true});r.sit(t.n[0],'sit-draw','child',{scale:.62});
 },
 'nap-room':r=>{
  // 커튼을 친 방에서 나란히 이불을 덮고 자는 아이들과 곁을 지키는 선생님
  r.zone('window');r.pin('kinder-sleepy-window','back',2.6,.8);const mats=list=>list.map(([color,x,z])=>r.f('kinder-nap'+color,x,z));
  r.zone('mats');const [mine,,near]=mats([['',2.3,2.15],['-yellow',1.2,2.15],['-pink',3.4,2.15],['-green',1.2,4.05],['-yellow',2.3,4.05]]);r.bed(mine,'lie-rest','child',{scale:.62,dz:-.32});r.floor(near,4.35,2.05,75,'floor-tablet','caregiver');r.f('kids-pad-green',4.35,2.05);
  r.zone('mats-b');mats([['-pink',5.0,4.35],['-green',6.05,4.35]]);r.zone('shelf');r.f('towel-shelf',5.2,.24);r.zone('lamp');r.f('floorlamp',.42,.5);wallSpeaker(r,6.1);
 },
 'kinder-meal':r=>{
  // 낮은 원탁에서 식판을 앞에 둔 아이들과 간식을 나르는 선생님
  kitchenRun(r);const [a,b]=[1.75,4.75].map((x,i)=>{r.zone('table-'+i);const t=r.table('table-kids-round',x,3.5,'kids-chair',{n:1,s:1,e:1,west:1,gap:.04});for(const [dx,dz,rot]of [[0,-.3,180],[0,.3,0],[.3,0,270],[-.3,0,90]])r.prop('kinder-tray',t.table,dx,dz,rot);return t;});
  r.sit(a.n[0],'sit-eat','child',{scale:.62});r.sit(b.w[0],'sit-drink','child',{scale:.62});r.stand(b.table,3.75,2.6,30,'stand-tray','caregiver');r.zone('high');r.sit(r.f('kinder-high-chair',6.25,2.6,60,{quiet:true}),'sit-cheer','child',{scale:.6});
 },
 playground:r=>{
  /** 놀이대 — 미끄럼틀 가운데에 아이가 앉아 내려온다 */
  const tower=(x,z)=>{r.zone('tower');r.sit(r.f('yard-play-tower',x,z),'lounge-rest','child',{scale:.66,dx:-.52,dz:1.1});},trees=list=>{r.zone('tree');for(const [x,z]of list)r.f('tree-flush',x,z,0,{quiet:true});};
  if(r.industry==='ED'){ // 유치원 마당 — 연필 울타리 안의 놀이대와 모래밭
   r.zone('fence');for(const x of [1.3,3.8])r.f('yard-pencil-fence',x,.09);for(const z of [1.5,4.0])r.f('yard-pencil-fence',.09,z,270);r.zone('board');r.post(['outsign'],r.w-.78,.4);tower(4.45,2.85);
   r.zone('sand');const s=r.f('yard-sand',1.85,2.25);r.f('yard-sand-toys',2.1,2.3);r.floor(s,1.35,2.35,280,'floor-play','child',{scale:.62});r.stand(s,2.1,1.2,0,'stand-photo','teacher');r.zone('swing');r.f('yard-swing',1.4,4.42,270);trees([[5.85,4.75]]);return;
  }
  // 단지 놀이터 — 미끄럼틀과 그네, 통학 차량을 기다리는 맘스스테이션
  r.zone('shelter');const s=r.f('yard-moms-shelter',.6,3.95,270);r.mountOn(s,['outsign'],{dx:.7,dz:-.33,e:1.13});r.on(s,['phone'],-.1,.05);r.sit(s,'sit-phone','customer',{dx:-.5,dz:.02});r.f('stroller',1.6,5.05,70);tower(3.35,1.62);
  r.zone('swing');r.sit(r.f('yard-swing',5.72,3.75,270),'sit-cheer','child',{scale:.66,dx:-.52});trees([[.9,.75],[5.85,.75]]);
 },
 // ── 사찰 · 성당 ──
 'buddha-hall':r=>{
  // 불단 앞에서 독경하는 스님과 절하고 합장하는 신도, 연등
  const {w}=r;r.zone('altar');r.pin('temple-painting','back',w/2,.98);r.f('temple-altar',w/2,.72);r.zone('lanterns');r.pin('temple-lanterns','left',2.2,1.66);r.zone('monk');r.f('temple-sutra-desk',2.05,2.15,90);r.floor(r.f('temple-pad',1.38,2.15,90),1.42,2.15,270,'floor-sit','monk');
  r.zone('pads');const pads=[[3.4,3.15],[4.95,4.55],[4.7,3.15],[2.4,4.55]].map(([x,z])=>r.f('temple-pad',x,z));r.floor(pads[0],3.4,3.3,180,'floor-bow','customer');r.stand(pads[1],4.95,4.6,180,'stand-rest','senior');speaker(r,w-.42,.6);
 },
 'temple-stay':r=>{
  // 창호문 방의 다탁에서 차를 나누는 스님과 손님, 바닥에 편 이부자리
  r.zone('door');r.pin('temple-hanok-door','left',2.6,0);r.zone('wear');r.pin('temple-wear','back',1.55,1.25);r.zone('beds');for(const x of [3.95,5.4])r.f('temple-bedding',x,1.2);
  r.zone('tea');r.f('temple-tea-table',2.75,3.75);r.floor(r.f('temple-pad-grey',1.95,3.75,90),1.95,3.75,270,'floor-sit','monk');r.floor(r.f('temple-pad-grey',3.6,3.75,90),3.6,3.75,90,'floor-sit','customer');r.zone('desk');r.f('temple-sutra-desk',5.75,3.7);r.f('temple-pad-grey',5.75,4.35,90);
 },
 cathedral:r=>{
  // 십자고상과 색유리 창 아래 제대에서 미사를 드리는 사제와 장의자의 신자들
  const {w}=r;r.zone('apse');r.pin('cathedral-crucifix','back',w/2,.84);for(const [x,id]of [[1.05,'cathedral-window-dove'],[2.1,'cathedral-window-cross'],[4.7,'cathedral-window-cross'],[5.75,'cathedral-window-dove']])r.pin(id,'back',x,.64);
  r.zone('altar');const a=r.f('cathedral-altar',w/2,1.55);r.stand(a,w/2,.72,0,'stand-greet','priest');r.f('lectern-wood',1.45,1.45);r.zone('statue');r.f('cathedral-marian',w-.4,1.0);r.zone('screen');r.wall(['ledwall'],'left',3.35,{y:1.5});speaker(r,.42,.55);
  r.zone('pews');const p=r.seats('pew-bench',[1.6,w-1.45],[3.35,4.3,5.25],180,a);for(const [i,role,dx]of [[1,'customer',-.35],[2,'senior',.3],[3,'mother',.4],[0,'office',.2]])r.sit(p[i],'sit-listen',role,{dx});
 },
};
export const CAST={
 'maker-space':[3,'student stand-touch-mid','student stand-both-mid','student sit-mouse'],'nursing-sim':[3,'doctor','nurse stand-examine','nurse stand-both-mid'],'culinary-lab':[3,'chef','baker stand-both-mid','baker stand-cook'],
 'language-lab':[3,'lecturer','sit-headphone','sit-headphone'],'music-room':[2,'sit-keys','teacher'],'art-studio':[3,'stand-draw student','artist','sit-tablet'],
 'lecture-studio':[3,'lecturer','teacher','operator stand-touch-mid','sit-mouse','sit-type'],'career-center':[3,'@career-booth','teacher','student sit-listen'],
 'science-lab':[3,'teacher','child stand-both-mid','child stand-examine'],'robot-class':[3,'floor-tablet','stand-xr','teacher','sit-type'],'driving-sim':[2,'sit-wheel','trainer stand-tablet'],
 'after-school':[3,'caregiver','floor-read','floor-tablet'],'school-nurse':[3,'recline-tablet','squat-check','child sit-view'],'mass-kitchen':[2,'chef stand-both-mid','chef stand-tablet','chef stand-both-mid'],
 'mother-chapel':[3,'sit-baby','floor-play','stand-baby'],'band-room':[3,'sit-drum','stand-mic','stand-guitar'],'welcome-lobby':[3,'stand-touch-high','barista','sit-drink'],
 'kinder-entry':[3,'teacher','child stand-walk','customer'],'kinder-class':[3,'floor-read','floor-sit','floor-tablet'],'nap-room':[2,'caregiver','lie-rest'],'kinder-meal':[3,'caregiver','child sit-eat','child sit-drink'],
 playground:[3,'@yard-play-tower','child','teacher','customer'],'buddha-hall':[3,'monk','floor-bow','senior stand-rest'],'temple-stay':[2,'monk','customer'],cathedral:[4,'priest','sit-listen','sit-listen','sit-listen'],
};
export const INTERIORS={
 'maker-space':{wall:['concrete','#cfcec6'],floor:['epoxy','#b9c3c3'],accent:['paint','#e6c79f']},
 'nursing-sim':{wall:['panel','#dbe6ee'],floor:['vinyl','#d5dde0'],dado:['panel','#93b3c9',1]},
 'culinary-lab':{wall:['subway','#f0efe8'],floor:['tile-small','#cfcdc4']},
 'language-lab':{wall:['acoustic','#e3d3b8'],floor:['carpet-tile','#b9c6c4']},
 'music-room':{wall:['slat','#d9c7ab'],floor:['plank','#cfb593']},
 'art-studio':{wall:['paint','#f3f1ea'],floor:['concrete','#d0ccc3'],accent:['brick','#e6d6c4']},
 'lecture-studio':{wall:['acoustic','#c9c6cf'],floor:['epoxy','#b5b7ba']},
 'career-center':{wall:['paint','#f3f1ea'],floor:['plank','#d8c3a2'],accent:['paint','#a9c3d9']},
 'science-lab':{wall:['paint','#c9e3d9'],floor:['vinyl','#dcdcd3'],dado:['tile','#f1f1ec',1]},
 'robot-class':{wall:['paint','#f3f1ea'],floor:['carpet-tile','#c3cbd0'],accent:['paint','#efc99f']},
 'driving-sim':{wall:['panel','#cfd6da'],floor:['rubber','#b3b8b7'],dado:['paint','#e3c56f',.9]},
 'after-school':{wall:['paint','#f3ead0'],floor:['plank','#dcc195'],dado:['wood','#d3b991',.8]},
 'school-nurse':{wall:['paint','#f5f3ec'],floor:['vinyl','#dde6e2'],accent:['stripe','#cde0ea']},
 'mass-kitchen':{wall:['tile','#eef0ee'],floor:['epoxy','#c3cfc6']},
 'mother-chapel':{wall:['paint','#f2dcc6'],floor:['carpet','#d9cbb5']},
 'band-room':{wall:['acoustic','#cdc5da'],floor:['carpet','#979ca8'],accent:['paint','#a9a0bd']},
 'welcome-lobby':{wall:['paint','#f3efe4'],floor:['plank','#cfb48e'],accent:['slat','#d3bd99']},
 'kinder-entry':{wall:['paint','#cfe6dc'],floor:['tile','#e6dfd0'],dado:['paint','#f1d29a',.8]},
 'kinder-class':{wall:['paint','#f8f4e8'],floor:['plank','#e0c79c'],dado:['paint','#a5cfc0',.8]},
 'nap-room':{wall:['paint','#cdd5ea'],floor:['carpet','#d9d2c4']},
 'kinder-meal':{wall:['paint','#f8f1e2'],floor:['vinyl','#e6ddc9'],accent:['tile','#f0c3a9']},
 playground:{wall:null,floor:['rubber','#cda088']},
 'buddha-hall':{wall:['slat','#cdb092'],floor:['plank','#bf9670']},
 'temple-stay':{wall:['paint','#f5eedd'],floor:['vinyl','#e6d9b8'],dado:['wood','#b9946b',.5]},
 cathedral:{wall:['stone','#ddd7cb'],floor:['marble','#dbd4c8']},
};
export const SCREENS={status:'maker-space',scan:'nursing-sim',photo:'band-room after-school',lesson:'lecture-studio',notice:'career-center kinder-entry playground welcome-lobby',brand:'mother-chapel cathedral',exercise:'kinder-class',language:'language-lab',road:'driving-sim',science:'science-lab',blocks:'robot-class'};
export const ACTORS={'floor-tablet':'caregiver','stand-photo':'teacher','stand-both-mid':'child*3','stand-examine':'child*2','sit-type':'child*2','squat-check':'nurse*2','lounge-rest':'child*2','stand-tablet':'chef'};
export const DESKS={call:'career-center',cad:'maker-space',record:'nursing-sim school-nurse',timeline:'lecture-studio',language:'language-lab',road:'driving-sim'};
