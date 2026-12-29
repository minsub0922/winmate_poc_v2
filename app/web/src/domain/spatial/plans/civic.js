// 공공 · 안전 · 사법 · 우편 · 군 지원 시설 — 의회 · 관제 · 기록 · 경찰 · 소방 · 법원 · 보건소 · 도서관 · 우체국 · 부대
import {COUNCIL_SEATS} from '../models/civic.js';

const ids=(...objects)=>objects.filter(Boolean).map(o=>o.id);
/** 관제석 하나와 모니터 두 대 — 앉은 사람은 책상 너머(rot 0 이면 뒷벽, 270 이면 왼쪽 벽)를 본다 */
const station=(r,x,z,rot=0,id='civic-console')=>{const seat=r.f(id,x,z,rot);return {seat,screens:[-.36,.36].map(dx=>r.mountOn(seat,['monitor'],{e:.845,dx,dz:-.69}))};};
const operate=(r,s,pose,role)=>r.sit(s.seat,pose,role,{dz:.42,turn:180,uses:ids(...s.screens)});
/** 책상 · 의자 · 화면 한 벌 */
const seatWith=(r,families,...desk)=>{const s=r.desk(...desk);return {...s,screen:r.screen(s,families)};};
/** 받침대에 올린 키오스크 */
const kiosk=(r,x,z,rot=0)=>r.on(r.zone('kiosk').f('kiosk-stand',x,z,rot),['kiosk'],0,0);

export const PLANS={
 // ── 의회 · 도시관제 · 기록 ──
 'council-hall':r=>{
  // 의장석과 단상의 발언 의원, 그 앞을 두 줄로 에워싼 의원석. 표결 화면은 문장의 양옆
  const {w}=r;r.zone('hall');r.f('crest-council',w/2,.18);r.atLeast('videowall',8);for(const x of [1.25,w-1.25])r.tile(['videowall'],'back',x,2,2,{y:1.62});
  const head=r.desk('council-dais',w/2,1.62,'executive-chair','front',{activity:'collaborate'});r.on(head?.desk,['monitor'],.8,-.03);r.sit(head?.chair,'sit-mic','presenter');
  const podium=r.f('lectern-wood',w/2,2.9);r.on(podium,['tablet'],0,.05,{quiet:true});r.stand(podium,w/2,2.36,0,'stand-talk','presenter');
  for(const side of [-1,1]){const bench=r.f('council-benches-'+(side<0?'left':'right'),w/2+side*1.904,3.88),at=COUNCIL_SEATS(side);
   for(const [i,pose]of side<0?[[4,'sit-raise'],[1,'sit-listen']]:[[3,'sit-tablet'],[2,'sit-view']])r.sit(bench,pose,'office',{dx:at[i].x-side*1.904,dz:at[i].z-2.565,turn:at[i].turn});}
  r.zone('sound');r.wall(['speaker'],'left',1.2,{y:1.95,gap:.04});
 },
 'city-cctv':r=>{
  // 벽을 채운 거리 카메라 화면과 그쪽을 보고 굽은 관제석 — 영상을 짚는 경찰관
  const {w}=r,[pw,ph]=r.entryOf('videowall')?.asset.size||[1.21,.68],wall=[];r.zone('hall');r.atLeast('videowall',8);
  for(const row of [0,1])for(const col of [0,1,2,3])wall.push(r.wall(['videowall'],'back',.12+pw/2+col*(pw+.02),{y:1.98-row*(ph+.02)}));r.wall(['signage'],'back',w-.86,{y:1.62});
  const left=station(r,1.69,3.266,18),mid=station(r,3.5,3.55),right=station(r,5.31,3.266,342);operate(r,right,'sit-type','operator');operate(r,mid,'sit-point','operator');operate(r,left,'sit-mouse','operator');
  r.mountOn(right.seat,['desktop'],{e:.02,dx:.88,dz:-.35});r.stand(wall[5],2.1,1.35,320,'stand-point','police',{uses:ids(wall[5])});for(const z of [4.72,5.36])r.f('server-rack',.5,z,270);
 },
 'archive-stack':r=>{
  // 모빌랙 — 바퀴를 돌려 통로를 여는 기록연구사, 열린 통로에서 태블릿으로 상자를 찾는 직원. 앞은 열람 · 정리 작업대
  r.zone('stacks');r.f('civic-mobile-rack-rails',2.62,1.3);const racks=[.47,1.26,2.05,3.98,4.77].map(x=>r.f('civic-mobile-rack',x,1.345));
  r.stand(racks[1],1.26,3.0,180,'stand-both-mid','researcher');r.stand(racks[2],2.98,2.15,95,'stand-tablet','clerk');
  r.zone('table');const t=r.f('table-packing',5.45,4.45);r.prop('civic-archive-boxes',t,.35,-.12);r.prop('book-open',t,-.62,.1);r.prop('paper-tray',t,-.62,-.24);r.stand(t,4.85,3.74,0,'stand-both-mid','researcher');
  r.zone('cart');r.f('civic-archive-cart',1.75,4.7);r.zone('air');r.p('purifier',r.w-.3,.32);
 },
 // ── 경찰 · 소방 ──
 'police-desk':r=>{
  // 방패 문장을 단 민원 데스크 — 신고하러 온 어르신과 경찰관, 뒤는 근무 책상과 출동 장비 걸이
  r.zone('screens');r.pin('civic-flag-framed','back',3.35,1.38);r.wall(['tv'],'back',5.0,{y:1.75});r.zone('gear');r.stand(r.f('police-gear-rail',.27,1.75,270),1.25,2.2,90,'stand-both-mid','police');
  r.zone('desks');const [a,b]=[2.75,4.75].map(x=>seatWith(r,['monitor'],'desk-office',x,1.78,'office-mesh','front'));r.prop('paper-tray',a.desk,.5,.05);r.sit(b.chair,'sit-type','police',{uses:ids(b.screen)});
  r.zone('counter');const c=r.f('police-counter',2.75,3.62);r.stand(c,1.75,2.9,0,'stand-talk','police');r.front(c,'stand-talk','senior',{tx:-1.0,dist:.6});r.stand(c,3.35,2.9,0,'stand-call','police');
  r.zone('print');r.p('printer',r.w-.42,.4);r.zone('wait');r.sit(r.f('waiting-beam',5.35,5.15,180),'sit-phone','customer',{dx:.5});
 },
 'dispatch-center':r=>{
  // 왼쪽 벽의 도시 지도와 그쪽을 보는 신고 접수석 셋(붉은 긴급 전화 · 통화 표시등) — 경찰관과 구급대원이 상황 테이블에서 출동 자리를 짚는다
  r.zone('hall');r.tile(['videowall'],'left',2.55,3,2,{y:1.62});r.wall(['signage'],'back',3.95,{y:1.62});r.pin('civic-call-board','back',5.75,1.18);
  const [back,mid,front]=[1.02,2.64,4.26].map(z=>station(r,1.98,z,270,'civic-console-call'));operate(r,front,'sit-type','paramedic');operate(r,mid,'sit-earbuds','police');operate(r,back,'sit-type','police');
  r.zone('table');const t=r.f('civic-map-table',5.35,3.0,90);r.stand(t,5.3,1.6,0,'stand-touch-low','police');r.stand(t,4.38,3.2,270,'stand-talk','paramedic');
 },
 'fire-garage':r=>{
  // 차고에 선 펌프차와 칸칸이 걸린 방화복, 출동 전화를 받는 소방관. 옆은 방화복 세탁기
  r.zone('engine');r.f('fire-bay-lines',1.5,2.32);r.stand(r.f('fire-engine',1.5,2.06),3.35,3.75,310,'stand-call','firefighter');
  r.zone('gear');r.stand(r.f('fire-turnout-rack',4.3,.28),4.58,1.08,180,'stand-hang','firefighter');r.zone('wash');r.front(r.line('back',5.72,[{p:'washer'}]).items[0],'squat-load','paramedic');r.zone('screens');r.wall(['signage'],'back',r.w-.66,{y:1.75});
  r.zone('bench');r.sit(r.f('gym-bench',5.4,4.4,180),'sit-drink','firefighter',{dx:.3});
 },
 'field-command':r=>{
  // 천막 아래 현장 지도와 무전기, 드론이 보내는 영상 — 경찰 · 소방 · 구급이 함께 움직인다
  r.zone('tent');for(const x of [.72,4.0])r.f('field-tent-frame',x,1.1);r.f('field-tent-roof',2.36,1.08,0,{mount:'ceiling',e:1.96});
  const t=r.f('field-table',2.36,2.15);r.on(t,['laptop'],.32,-.05,{state:'open'});r.stand(t,2.0,2.9,180,'stand-tablet','police');r.stand(t,3.72,2.35,90,'stand-call','paramedic');
  r.stand(r.post(['outsign'],5.6,1.5,0,{zone:'sign'}),4.75,2.35,250,'stand-point','firefighter');r.zone('drone');r.stand(r.f('field-drone-pad',1.35,4.5),2.4,4.05,80,'stand-tablet','firefighter',{device:'own'});
  r.zone('line');r.f('barricade-a',5.42,4.95);for(const x of [4.38,6.46])r.f('safety-cone',x,4.95);
 },
 // ── 법원 · 교정기관 ──
 courtroom:r=>{
  // 저울 문장 아래 법대의 재판장, 가운데 증인석, 서로 마주 보는 검사석과 변호인석. 앞은 방청석
  const {w}=r;r.zone('court');r.f('crest-court',w/2,.18);const bench=r.desk('judge-bench',w/2,1.62,'executive-chair','front',{activity:'collaborate'});for(const dx of [-1.15,1.15])r.f('executive-chair',w/2+dx,.72);
  r.sit(bench?.chair,'sit-listen','judge');r.sit(r.f('witness-stand',w/2,3.55,180),'sit-listen','customer',{dz:-.28});
  const [state,defence]=[[1.38,'right'],[w-1.38,'left']].map(([x,look])=>r.desk('desk-executive',x,3.3,'visitor-cantilever',look,{activity:'collaborate'})),laptop=r.on(state?.desk,['laptop'],0,.05,{state:'open'});
  r.sit(state?.chair,'sit-laptop','office',{uses:ids(laptop)});r.screen(defence,['monitor'],.35);r.prop('book-stack',defence?.desk,-.55,.05);r.stand(defence?.desk,4.56,2.95,105,'stand-talk','office');
  r.zone('screen');r.wall(['signage'],'left',1.85,{y:1.62});r.wall(['speaker'],'left',.6,{y:1.95,gap:.04});r.zone('gallery');r.seats('hall-seat',[.62,1.2,1.78,2.36,4.44,5.02,5.6,6.18],[5.3],180,bench?.desk);
 },
 'visit-booth':r=>{
  // 유리를 사이에 두고 수화기로 이야기하는 가족과 수용자, 칸막이 밖은 화상 접견 자리와 교정 직원
  r.zone('booths');const b=r.f('prison-visit-booths',1.79,1.38);r.sit(b,'sit-call','senior',{dx:.17,dz:1.18,turn:180});r.sit(b,'sit-call','crew',{dx:.17,dz:-.42});r.sit(b,'sit-call','customer',{dx:1.21,dz:1.18,turn:180});
  r.zone('video');r.atLeast('monitor',2);const [v]=[4.75,6.1].map(x=>seatWith(r,['monitor'],'desk-carrel',x,.42,'visitor-cantilever','back'));r.sit(v.chair,'sit-earbuds','customer',{uses:ids(v.screen)});
  r.zone('guard');const g=r.f('desk-reception-small',5.35,4.05);r.prop('paper-tray',g,.35,0);r.stand(g,5.3,3.33,0,'stand-rest','security');r.zone('lockers');r.line('left',3.45,['locker-office']);r.zone('wait');r.f('waiting-beam',1.8,5.1,180);
 },
 // ── 행정복지센터 · 보건소 ──
 'vaccine-room':r=>{
  // 접종 의자에 앉은 아이와 주사를 놓는 간호사, 곁에 선 부모. 뒤는 백신 냉장고 · 약장과 예진 기록 책상, 앞은 접종 뒤 쉬며 살피는 의자와 키 재는 기구
  r.zone('shot');const c=r.f('vax-chair',3.4,2.75,335);r.f('vax-cart',2.0,2.0,345);r.sit(c,'sit-listen','child',{scale:.72});r.stand(c,2.55,3.0,258,'stand-examine','nurse');r.stand(c,4.4,2.8,95,'stand-phone','customer');
  r.zone('cold');r.line('back',.12,[{p:'fridge'},.08,'cabinet-medical']);r.zone('poster');r.pin('vax-poster','back',2.62,1.02);r.zone('screens');r.wall(['signage'],'back',3.95,{y:1.65});
  r.zone('desk');const s=seatWith(r,['monitor'],'table-exam',5.75,.45,'office-mesh','back');r.prop('paper-tray',s.desk,.45,0);r.sit(s.chair,'sit-type','nurse',{uses:ids(s.screen)});
  r.zone('rest');r.sit(r.f('waiting-arm-beam',1.75,4.9,180),'sit-watch','senior',{dx:.6,device:false});r.zone('scale');r.f('school-height-scale',5.9,4.3);
 },
 'digital-training':r=>{
  // 사람 키만 한 휴대전화 그림판을 짚는 강사와 휴대전화를 든 어르신들, 왼쪽은 키오스크 연습
  r.zone('board');r.wall(['board'],'back',5.2,{y:1.5});r.zone('class');r.stand(r.f('civic-phone-board',3.3,.95),2.55,1.25,320,'stand-point','teacher');
  const t=r.f('table-huddle',4.35,3.05),[a,b]=[[3.93,3.82,180],[4.77,3.82,180],[5.55,3.05,90]].map(([x,z,rot])=>r.face(r.f('library-chair',x,z,rot),t,'lesson')),tablet=r.on(t,['tablet'],.42,.12);r.sit(a,'sit-phone','senior');r.sit(b,'sit-tablet','senior',{uses:ids(tablet)});
  const k=kiosk(r,.45,2.45,270);r.front(k,'stand-touch-high','senior',{side:-1});r.stand(k,1.15,3.45,215,'stand-greet','guide');

 },
 'toy-library':r=>{
  // 칸마다 번호표를 단 장난감 선반과 대여대 — 아기를 안고 곰 인형을 빌리는 부모, 매트에서 노는 아이. 대여대 옆은 반납함, 왼쪽 벽은 장난감 살균기
  r.zone('shelves');r.line('back',.12,['civic-toy-shelf','civic-toy-shelf-b','civic-toy-shelf']);r.zone('screens');r.wall(['tv'],'back',5.55,{y:1.55});r.zone('clean');r.f('civic-toy-sterilizer',.3,1.8,270);
  r.zone('counter');const c=r.f('civic-toy-counter',5.0,2.35);r.f('civic-toy-return',6.3,2.6);r.stand(c,5.15,1.62,0,'stand-greet','caregiver');r.stand(c,3.78,2.5,285,'stand-baby','shopper');
  r.zone('play');const m=r.f('mat-kids',2.05,3.55);r.f('toy-blocks',.62,4.75,0,{quiet:true});r.floor(m,1.75,3.45,35,'floor-play','child',{scale:.66});r.floor(m,2.5,3.9,320,'floor-sit','child',{scale:.7});
  r.zone('ride');r.f('civic-toy-ride',4.7,4.75,320);r.f('civic-toy-ride',5.75,4.55,300);r.zone('air');r.p('purifier',r.w-.28,.32);
 },
 'culture-class':r=>{
  if(r.industry==='RS'){
   // 시니어 레지던스 — 큰 작업대에 둘러앉은 꽃꽂이 교실. 강사가 건너편에서 꽂아 보인다
   r.zone('board');r.wall(['board'],'back',3.7,{y:1.55});r.zone('class');const t=r.f('table-collaboration',3.7,2.85);
   const seats=[[1.75,2.85,270],[2.7,3.8,180],[3.7,3.8,180],[4.7,3.8,180]].map(([x,z,rot])=>r.face(r.f('library-chair',x,z,rot),t,'lesson'));for(const [dx,dz,rot]of [[-1.24,-.1,90],[-.55,.3,180],[.4,.3,180],[1.2,.3,180],[.35,-.3,0]])r.prop('civic-flower-set',t,dx,dz,rot);
   r.stand(t,4.0,1.85,0,'stand-both-mid','teacher');for(const i of [0,2])r.sit(seats[i],'sit-tablet','senior',{device:false});r.sit(seats[3],'sit-phone','senior');r.f('civic-flower-buckets',2.55,1.85);r.f('civic-flower-buckets',5.72,2.95,90);
   r.zone('rest');for(const z of [2.9,4.25])r.f('care-highback',.45,z,270);r.f('table-side',.4,3.58);r.zone('air');r.p('purifier',r.w-.3,.32);
  }else{
   // 문화강좌실 — 족자를 건 서예 교실. 화선지에 쓰는 수강생과 마주 서서 봐 주는 강사
   r.zone('scrolls');r.pin('civic-scroll-wall','back',5.55,.6);r.zone('board');r.wall(['board'],'back',2.55,{y:1.5});
   const seats=[[1.75,2.3],[4.75,2.3],[1.55,4.2],[5.2,4.2]].flatMap(([x,z],i)=>{r.zone('table-'+i);const t=r.f('table-huddle',x,z);return [-.4,.4].map((dx,k)=>{r.prop([1,2,5].includes(i*2+k)?'civic-calligraphy-set':'civic-calligraphy-blank',t,dx,.1);return r.face(r.f('library-chair',x+dx,z+.74,180),t,'lesson');});});
   for(const [i,role]of [[1,'customer'],[2,'senior'],[5,'senior']])r.sit(seats[i],i===5?'sit-phone':'sit-tablet',role,i===5?{}:{device:false});r.stand(seats[2],4.35,1.62,0,'stand-examine','teacher');
  }
  r.zone('sound');r.wall(['speaker'],'left',.75,{y:1.95,gap:.04});
 },
 // ── 공공도서관 ──
 'book-lobby':r=>{
  // 투입구에 책을 넣는 이용자와 유리 안을 지나는 책, 옆은 쌓은 책을 한꺼번에 읽히는 자가 대출대. 문 앞 매트를 지나면 확인 게이트
  r.zone('return');r.stand(r.f('library-return',1.95,.48),.72,1.42,180,'stand-both-mid','customer');r.zone('screens');r.wall(['epaper'],'back',4.25,{y:1.55});r.wall(['signage'],'back',5.6,{y:1.62});
  r.zone('loan');r.front(r.on(r.f('library-checkout',5.25,2.35),['kiosk'],-.38,-.05),'stand-touch-high','student');r.zone('cart');r.stand(r.f('cart-library',2.95,2.0),2.1,2.05,270,'stand-push','librarian');
  r.zone('gate');r.f('mat-ribbed',r.w/2,5.3);r.f('library-gate',r.w/2,4.2);r.zone('shelf');r.f('bookshelf-filled',.21,3.1,270);r.zone('new');r.f('shop-book-table',1.25,4.75);
 },
 'kids-library':r=>{
  // 나무 책장, 둥근 깔개에서 그림책을 읽어 주는 선생님, 작은 집 안에서 태블릿으로 전자 그림책을 보는 아이
  r.zone('tree');r.f('library-tree',1.4,.24);r.zone('nook');r.floor(r.f('library-nook',3.75,.55),3.72,.78,10,'floor-tablet','child',{scale:.64});r.zone('screens');r.wall(['tv'],'back',5.65,{y:1.55});
  r.zone('shelves');r.f('library-picture-shelf',.27,2.05,270);r.f('library-picture-shelf-b',.27,3.45,270);r.zone('shelf-r');r.f('library-picture-shelf',5.75,1.15);
  r.zone('story');const m=r.f('rug-round',2.85,3.6);r.floor(m,3.05,3.05,15,'floor-read','teacher');r.floor(m,2.55,4.0,200,'floor-sit','child',{scale:.7});r.floor(m,3.4,4.05,165,'floor-sit','child',{scale:.66});
  r.zone('table');const t=r.table('table-kids-round',5.55,3.55,'kids-chair',{n:1,e:1,west:1});for(const [dx,dz,rot]of [[-.2,.12,20],[.2,-.12,200]])r.prop('book-open',t.table,dx,dz,rot);r.zone('air');r.p('purifier',r.w-.28,.32);
 },
 'media-library':r=>{
  // 헤드폰을 쓰고 영상을 보는 둥근 감상석과 원반 표지가 보이는 자료 서가, 옆은 PC 검색 자리
  r.zone('discs');r.stand(r.line('back',.15,['library-disc-shelf','library-disc-shelf']).items[1],2.35,1.05,180,'stand-both-mid','student');r.zone('screens');r.wall(['signage'],'back',4.2,{y:1.6});r.zone('books');r.f('bookshelf-filled',r.w-.68,.21);
  r.zone('pods');r.atLeast('monitor',2);for(const [z,role]of [[2.75,'customer'],[4.35,'student']]){const pod=r.f('library-media-pod',1.15,z,270);r.sit(pod,'lounge-headphone',role,{dz:.25,turn:180,uses:ids(r.mountOn(pod,['monitor'],{e:.74,dz:-.58}))});}
  r.zone('pc');const a=seatWith(r,['allinone'],'desk-compact',4.35,2.75,'library-chair','back'),b=r.desk('desk-compact',5.75,2.75,'library-chair','back');r.sit(a.chair,'sit-mouse','senior',{uses:ids(a.screen)});r.sit(b?.chair,'sit-laptop','student',{uses:ids(r.on(b?.desk,['laptop'],0,.02,{state:'open'}))});
  r.zone('cart');r.f('cart-library',5.6,4.8);
 },
 // ── 우체국 ──
 'post-counter':r=>{
  // 저울에 소포를 올리는 손님과 접수 직원, 뒤는 규격 상자, 왼쪽은 빨간 우체통
  r.zone('rack');r.f('post-parcel-rack',1.0,.27);r.zone('screens');r.wall(['signage'],'back',3.55,{y:1.7});
  r.zone('counter');const c=r.f('post-counter',3.55,2.15),m=r.on(c,['monitor'],.75,-.12,{rot:180});r.stand(c,3.05,1.42,0,'stand-touch-low','clerk',{uses:ids(m)});r.stand(c,2.5,3.05,182,'stand-carry','customer');
  r.front(kiosk(r,6.1,.45),'stand-touch-high','customer');r.zone('box');r.f('post-box',.45,3.1,270);r.zone('form');r.stand(r.f('bank-form-desk',r.w-.32,3.75,90),5.75,3.7,270,'stand-both-mid','senior');r.zone('wait');r.sit(r.f('waiting-beam',1.55,4.95,180),'sit-phone','customer',{dx:-.55});
 },
 'mail-sorting':r=>{
  // 칸칸이 편지를 꽂는 집배원과 소포를 스캔하는 집배원, 앞에는 붉은 집배 이륜차
  r.zone('cells');r.front(r.line('back',.12,['post-cells','post-cells','post-cells']).items[1],'stand-both-mid','postman',{tx:-.2,dist:.4,turn:0});r.zone('cart');r.f('post-cart',r.w-.75,1.75,90);
  r.zone('scan');const t=r.f('table-packing',2.0,3.35);r.on(t,['monitor'],-.6,-.12);r.prop('parcel-boxes',t,.3,-.05);r.stand(t,2.25,4.1,180,'stand-scan','postman');r.zone('cage');r.f('roll-cage',.55,4.75,270);r.zone('bike');r.stand(r.f('post-bike',5.2,4.35,285),4.95,3.5,0,'stand-phone','postman');
 },
 // ── 군 부대 ──
 'guard-post':r=>{
  // 위병소 — 차단기 앞에 멈춘 지휘차의 출입증을 확인하는 위병, 초소 안의 근무자, 경례하는 위병
  r.zone('gate');const b=r.f('army-guard-booth',5.5,1.1,180);r.sit(b,'sit-type','soldier',{dx:-.08,dz:-.16,turn:180,uses:ids(r.mountOn(b,['monitor'],{e:.785,dx:.42,dz:-.66}))});r.f('sandbag-wall',5.55,2.14);
  r.stand(r.f('army-car',2.3,3.5,270),3.0,2.1,0,'stand-phone','soldier');r.stand(r.f('army-barrier',5.05,4.02,90),5.75,3.45,85,'stand-salute','soldier');r.post(['outsign'],1.35,.75,0,{zone:'sign'});
 },
 'px-store':r=>{
  // 군 마트 — 계산대에 물건을 올린 장병과 판매병, 무인 계산대, 상자째 쌓은 과자. 왼쪽은 가격표를 단 군장 용품장
  r.zone('gear');r.f('army-px-gear',.23,1.35,270);r.zone('cold');r.line('back',1.1,[{p:'fridge'},'glass-case-drinks','retail-shelf-filled']);r.zone('screens');r.wall(['signage'],'back',5.75,{y:1.65});
  r.zone('stack');r.stand(r.f('army-px-stack',2.2,3.35),2.05,4.15,180,'stand-both-mid','soldier');r.zone('snack');r.f('snack-shelf',.22,3.65,270);
  r.zone('till');const c=r.f('checkout-counter',5.1,2.3);r.prop('army-px-till',c,.78,-.18,180);r.stand(c,5.45,1.45,0,'stand-greet','soldier');r.stand(c,4.7,3.2,180,'stand-pay','soldier');r.zone('self');r.front(kiosk(r,5.9,4.35),'stand-touch-high','soldier');
 },
 'cyber-room':r=>{
  // 사이버지식정보방 — 전투모를 벗어 두고 칸막이 자리에서 강의를 듣는 장병들. 왼쪽은 진중문고와 이용 안내 게시판
  const booth=(x,z)=>seatWith(r,['monitor'],'army-pc-booth',x,z,'office-mesh','back'),use=(s,pose)=>r.sit(s.chair,pose,'soldier',{uses:ids(s.screen)});
  r.zone('booths');const back=[.72,1.94,3.16,4.38,5.6].map(x=>booth(x,.4));use(back[1],'sit-type');use(back[3],'sit-mouse');r.zone('booths-b');const front=[3.35,4.57,5.79].map(x=>booth(x,3.3));use(front[1],'sit-earbuds');r.on(front[2].desk,['desktop'],-.44,-.08);r.prop('army-cap',front[0].desk,-.36,.06);
  r.zone('books');r.line('left',2.3,['bookshelf-filled']);r.zone('notice');r.pin('notice-board','left',4.5,1.0);r.zone('wait');r.prop('army-cap',r.f('bench-upholstered',1.7,5.1,180),.45,0);
 },
 'medic-room':r=>{
  // 의무실 — 국방색 모포에 누워 쉬는 장병과 진료 책상의 군의관, 처치 카트는 환자 곁에. 벽에는 들것 · 목발 · 구급 배낭
  r.zone('bed');r.bed(r.f('army-cot',1.05,1.75,270),'lie-rest','soldier');r.f('stand-iv',.42,2.55);r.f('cabinet-bedside',.28,.95,270);r.zone('bed-b');r.f('army-cot',1.05,4.3,270);r.zone('gear');r.pin('army-medic-rack','back',2.75,.55);r.pin('civic-flag-framed','back',4.85,1.4);
  r.zone('desk');const s=r.desk('desk-office',4.5,2.7,'office-mesh','front'),m=r.screen(s,['monitor'],-.35);r.on(s?.desk,['tablet'],.35,.1,{quiet:true});r.sit(s?.chair,'sit-type','doctor',{uses:ids(m)});r.sit(r.face(r.f('medical-visitor',4.4,3.65,180),s?.desk,'conversation'),'sit-talk','soldier');r.f('cart-medical',5.35,3.75);
  r.zone('store');r.f('cabinet-medical',r.w-.52,.25);r.zone('air');r.p('purifier',.26,3.28,270);
 },
 'visit-room':r=>{
  // 면회실 — 통닭과 피자를 펼친 가족과 장병, 왼쪽은 기념 사진 자리, 뒤는 데워 먹는 전자레인지와 정수기
  r.zone('photo');r.f('army-photo-wall',.06,2.6,270);r.zone('table-a');const t=r.table('table-family-six',2.75,2.75,'cafe-metal',{n:2,s:2,west:1});r.prop('army-visit-meal',t.table,0,0);r.sit(t.n[0],'sit-eat','soldier');r.sit(t.n[1],'sit-talk','senior');r.sit(t.w[0],'sit-eat','child',{scale:.72});r.zone('table-b');r.table('table-family-six',5.3,4.35,'cafe-metal',{n:2,s:2});
  r.zone('bar');const [bar,side]=r.line('back',3.95,['worktop-120','worktop-90']).items;r.on(bar,['microwave'],-.25,0);r.on(bar,['water'],.38,0);r.prop('cup-paper',side,0,.05);r.prop('cup-paper',side,.14,.08);
  r.zone('screens');r.pin('civic-flag-framed','back',1.15,1.3);r.wall(['tv'],'back',2.9,{y:1.6});r.zone('waste');r.f('sorting-bins',6.45,1.55,90);
 },
 'vr-range':r=>{
  // 과학화 훈련장 — 벽 가득한 가상 지형을 향해 모의 소총을 겨누는 장병 둘, 옆 빈자리에서 헤드셋을 쓴 장병, 뒤에서 결과를 보는 교관
  r.zone('range');r.atLeast('ledwall',2);const view=r.tile(['ledwall'],'back',r.w/2,2,1,{y:1.3});for(const x of [1.35,2.85])r.stand(r.f('army-firing-lane',x,2.75),x,3.5,180,'stand-aim','soldier',{uses:ids(view)});
  r.zone('xr');r.stand(r.f('mat-ribbed',4.75,2.95,90),4.75,2.95,180,'stand-xr','soldier');r.zone('rifles');r.f('army-rifle-rack',.25,4.7,270);
  r.zone('desk');const s=r.desk('desk-console',5.75,4.55,'office-mesh','back',{activity:'lesson'});r.sit(s?.chair,'sit-type','soldier',{uses:ids(r.screen(s,['monitor']))});r.zone('sound');r.on(r.f('speaker-stand',r.w-.42,1.6),['speaker'],0,0);
 },
};
export const CAST={
 'council-hall':[4,'presenter sit-mic','presenter stand-talk','office sit-raise','office sit-tablet'],'city-cctv':[3,'police','sit-type','sit-mouse'],'archive-stack':[3,'researcher @civic-mobile-rack','clerk','researcher @table-packing'],
 'police-desk':[3,'senior','police stand-talk','police sit-type'],'dispatch-center':[3,'stand-touch-low','sit-earbuds','paramedic sit-type'],'fire-garage':[3,'stand-hang','stand-call','squat-load'],'field-command':[3,'police','firefighter stand-tablet','stand-call'],
 courtroom:[4,'judge','sit-laptop','stand-talk','@witness-stand'],'visit-booth':[3,'senior','crew','sit-earbuds'],
 'vaccine-room':[3,'child','stand-examine','customer'],'digital-training':[3,'teacher','sit-phone','sit-tablet','senior stand-touch-high'],'toy-library':[3,'caregiver','stand-baby','child floor-play'],'culture-class':[3,'teacher','senior sit-tablet','sit-phone','senior sit-tablet'],
 'book-lobby':[3,'@library-return','@*kiosk','librarian'],'kids-library':[3,'teacher','child @rug-round','child @library-nook'],'media-library':[3,'customer @library-media-pod','senior','student @library-disc-shelf'],
 'post-counter':[3,'stand-carry','clerk','@*kiosk'],'mail-sorting':[3,'stand-both-mid','stand-scan','stand-phone'],
 'guard-post':[3,'stand-phone','sit-type','stand-salute'],'px-store':[3,'stand-greet','stand-pay','stand-touch-high'],'cyber-room':[3,'sit-type','sit-mouse','sit-earbuds'],'medic-room':[3,'doctor','soldier lie-rest','soldier sit-talk'],'visit-room':[3,'soldier','senior','child'],'vr-range':[3,'stand-aim','stand-xr','sit-type'],
};
export const INTERIORS={
 'council-hall':{wall:['stone','#e8e1d2'],floor:['carpet','#b39a94'],dado:['wood','#a08263',1.05]},
 'city-cctv':{wall:['panel','#b3c0cc'],floor:['raised','#aab4bd'],accent:['acoustic','#8d9cab']},
 'archive-stack':{wall:['concrete','#dadcd4'],floor:['epoxy','#b9c6b6'],dado:['paint','#a3b89c',1]},
 'police-desk':{wall:['paint','#e6edf3'],floor:['tile','#d9dcdc'],dado:['panel','#7d9cc4',1]},
 'dispatch-center':{wall:['acoustic','#a3b1be'],floor:['raised','#9ca8b1'],accent:['acoustic','#7f909f']},
 'fire-garage':{wall:['brick','#dccabb'],floor:['epoxy','#b3b8ba'],dado:['paint','#c58578',.9]},
 'field-command':{wall:null,floor:['asphalt','#b9bab6']},
 courtroom:{wall:['slat','#c9b597'],floor:['carpet','#a89c93'],dado:['wood','#8a6b50',1.1]},
 'visit-booth':{wall:['paint','#dde3dd'],floor:['vinyl','#c6cdc8'],dado:['paint','#9fb3ac',1.1]},
 'vaccine-room':{wall:['tile','#d9efeb'],floor:['vinyl','#d3e3df'],dado:['panel','#93cabf',1]},
 'digital-training':{wall:['paint','#d8d3ea'],floor:['carpet-tile','#b7bccb'],accent:['paint','#a9bde0']},
 'toy-library':{wall:['paint','#f4e3ae'],floor:['vinyl','#ecdcbc'],dado:['paint','#f2b48d',.8]},
 'culture-class':{wall:['paint','#ecdcc3'],floor:['plank','#d3b48c'],accent:['stripe','#dccaa9']},
 'book-lobby':{wall:['stone','#e9e2d2'],floor:['terrazzo','#d9d3c6'],accent:['slat','#cdb48e']},
 'kids-library':{wall:['paint','#f3e6b8'],floor:['vinyl','#efe2c6'],dado:['paint','#94c6a6',.85]},
 'media-library':{wall:['paint','#b9c8dc'],floor:['carpet-tile','#9aa6b2'],accent:['acoustic','#8fa2bb']},
 'post-counter':{wall:['paint','#f4f0e6'],floor:['tile','#e2ddd2'],accent:['paint','#e8a99b']},
 'mail-sorting':{wall:['panel','#d3dade'],floor:['concrete','#b7b6ae'],dado:['paint','#c9877a',.8]},
 'guard-post':{wall:null,floor:['asphalt','#b4b6ae']},
 'px-store':{wall:['panel','#f1ede0'],floor:['terrazzo','#dcd6c6'],accent:['paint','#aeb888']},
 'cyber-room':{wall:['paint','#bccbdb'],floor:['carpet-tile','#8f9c94'],dado:['panel','#7d8b67',1]},
 'medic-room':{wall:['tile','#e0ece0'],floor:['vinyl','#ccd8cb'],dado:['paint','#a9b893',1]},
 'visit-room':{wall:['paint','#f1dcb8'],floor:['plank','#d8c099'],dado:['wood','#b99a74',.9]},
 'vr-range':{wall:['acoustic','#8f9a88'],floor:['rubber','#878d84']},
};
export const SCREENS={slides:'council-hall',cad:'courtroom',monitor:'city-cctv police-desk dispatch-center field-command',queue:'vaccine-room post-counter',notice:'guard-post','notice+poster':'book-lobby',guide:'digital-training fire-garage',poster:'kids-library toy-library',food:'px-store',movie:'media-library',sports:'visit-room',ink:'culture-class',range:'vr-range'};
export const DESKS={slides:'council-hall',cad:'courtroom',monitor:'city-cctv dispatch-center guard-post',record:'police-desk vaccine-room medic-room post-counter',status:'mail-sorting vr-range',lesson:'cyber-room',movie:'media-library',call:'visit-booth'};
export const ACTORS={
 'stand-both-mid':'police teacher soldier senior*3','stand-touch-low':'police paramedic','stand-touch-high':'senior','stand-examine':'teacher','stand-carry':'customer','stand-push':'librarian','stand-pay':'soldier','stand-greet':'soldier','stand-xr':'soldier','squat-load':'paramedic',
 'sit-type':'paramedic','sit-earbuds':'soldier police','sit-talk':'soldier','sit-tablet':'senior*3','stand-baby':'shopper','lie-rest':'soldier',
};
