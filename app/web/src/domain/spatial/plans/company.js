// 회사 · 금융 · 통신 시설 — 사옥의 협업실과 복지 공간 · 업종 특화 사무실 · 디지털 데스크 · 증권과 보험 객장 · 데이터센터 · 기지국
import {VC_SEATS} from '../models/company.js';
import {wallSpeaker} from './blocks.js';

const ids=(...objects)=>objects.filter(Boolean).map(o=>o.id);

export const PLANS={
 // ── 협업 · 집중 · 연구 ──
 'video-conference':r=>{
  // 벽 화면 석 대에 뜬 원격 참석자와 마주 앉은 곡선 테이블 — 자리마다 마이크, 화면 위에는 카메라, 옆 벽에는 세 도시의 시계
  r.zone('hall');const wall=r.f('vc-wall',r.w/2+.1,.19),kind=r.has('signage')?'signage':'tv';r.atLeast(kind,3);const screens=[-1.27,0,1.27].map(dx=>r.mountOn(wall,[kind],{dx,dz:-.105,e:.8}));
  const t=r.f('vc-table',r.w/2+.1,3.2);r.mountOn(t,['monitor'],{e:.745,dz:-.3});for(const [i,pose]of [[1,'sit-talk'],[3,'sit-tablet-lap'],[2,'sit-listen']])r.sit(t,pose,'office',{...VC_SEATS[i],uses:ids(screens[1])});
  wallSpeaker(r,6.35);r.zone('clocks');r.pin('vc-clocks','left',2.9,1.5);r.zone('water');const c=r.f('cabinet-office-low',.25,2.9,270);r.prop('water-pitcher',c,-.2,0);r.prop('cup-water',c,.05,.02);r.prop('cup-water',c,.2,-.05);r.zone('plant');r.f('plant-tall',.45,5.2);
 },
 'phone-booth':r=>{
  // 뒷벽에 나란히 선 유리 부스 셋 — 문이 열린 빈 부스, 화면 속 상대와 통화하는 사람, 유리 쪽을 보고 이어폰으로 회의하는 사람. 앞은 노트북으로 일하는 공유 책상과 기다리는 자리
  r.zone('booths');r.atLeast('monitor',2);r.atLeast('laptop',2);const a=r.f('booth-call',2.6,.63),b=r.f('booth-solo',4.3,.63),c=r.f('booth-open',.9,.88);
  const m=r.mountOn(a,['monitor'],{e:.755,dz:-.48}),l=r.mountOn(b,['laptop'],{e:.755,dx:.3,dz:.04});if(l)Object.assign(l,{state:'open',rotation:90});
  r.sit(a,'sit-talk','office',{dz:.16,turn:180,uses:ids(m)});r.sit(b,'sit-earbuds','clerk',{dx:-.2,dz:.16,turn:270,uses:ids(l)});r.mountOn(c,['monitor'],{e:.755,dz:-.72});
  r.zone('work');const [o,w]=[2.95,4.47].map(z=>r.desk('desk-office',.42,z,'office-mesh','left'));r.sit(w?.chair,'sit-laptop','office',{uses:ids(r.on(w?.desk,['laptop'],0,.05,{state:'open'}))});r.prop('paper-tray',o?.desk,-.5,0);r.prop('pen-cup',o?.desk,-.25,-.15);r.prop('book-stack',o?.desk,.45,-.05);
  r.zone('wait');r.f('sofa-modular',5.0,3.3);r.f('table-sofa-round',5.0,4.35);
 },
 'war-room':r=>{
  // 메모지로 뒤덮인 칸반 벽과 실로 이은 계획 벽, 마감까지 남은 시간 — 앉지 않고 도면 앞에 선 사람들
  r.zone('kanban');const k=r.pin('war-kanban','left',2.45,.5);r.stand(k,.95,3.1,90,'stand-touch-high','office');
  r.zone('plan');r.pin('war-plan','back',1.95,.5);r.zone('screens');const b=r.wall(['board','tv','signage'],'back',4.8,{y:1.35});r.pin('war-clock','back',4.8,1.98);r.front(b,'stand-write-board','office',{tx:.45});
  r.zone('table');const t=r.f('war-table',3.75,3.15),l=r.on(t,['laptop'],.62,.02,{state:'open'});r.on(t,['monitor'],-.1,-.36,{quiet:true});r.stand(t,4.4,4.02,180,'stand-both-mid','designer',{uses:ids(l)});r.stand(t,3.1,2.25,0,'stand-talk','office');
  for(const [x,z,turn]of [[3.1,4.1,0],[5.35,3.2,90]])r.f('stool',x,z,turn);r.zone('chart');r.f('war-flipchart',1.35,4.75,325);
 },
 'design-studio':r=>{
  // 색 · 원단 견본 벽 아래에서 의자 모형을 다듬는 디자이너, 옆은 스케치 벽과 태블릿에 펜으로 그리는 책상
  r.zone('chips');r.pin('ds-chip-wall','back',1.95,.45);r.zone('screens');r.wall(['board','tv','signage'],'back',5.1,{y:1.4});r.zone('sketch');r.pin('ds-sketch-wall','left',2.9,.75);
  r.zone('bench');const t=r.f('ds-model-bench',2.85,2.7);r.stand(t,2.45,3.55,180,'stand-both-mid','designer');r.f('ds-proto-chair',1.05,4.35,-35);
  r.zone('desk');const s=r.desk('desk-office',5.4,3.95,'office-mesh','back');r.on(s?.desk,['monitor'],.12,-.22);r.on(s?.desk,['laptop'],-.52,-.1,{state:'open'});const b=r.on(s?.desk,['tablet'],0,.12);r.sit(s?.chair,'sit-tablet','office',{uses:ids(b)});
 },
 'device-lab':r=>{
  // 켜진 휴대전화가 줄지어 꽂힌 시험 벽, 화면을 두드리는 로봇, 더위를 견디는 시험기 — 두 기기를 견주는 시험원과 로봇의 결과를 태블릿에 적는 사람, 책상에서 기록을 모으는 사람
  r.zone('wall');const w=r.f('lab-phone-wall',3.75,.2);r.stand(w,2.75,1.12,180,'stand-phone','office');r.zone('chamber');r.f('lab-chamber',.72,.46);
  r.zone('robot');const b=r.f('lab-tap-robot',2.3,3.35);r.stand(b,1.15,3.4,270,'stand-tablet','operator');
  r.zone('desk');const d=r.desk('desk-office',5.35,3.45,'office-mesh','back'),m=r.screen(d,['monitor']);r.on(d?.desk,['xr'],-.5,.02,{quiet:true});r.on(d?.desk,['watch'],.55,.15,{quiet:true});r.sit(d?.chair,'sit-type','office',{uses:ids(m)});
 },
 'hotdesk-entry':r=>{
  // 자리 배치도 앞 키오스크에서 자리를 고르는 직원과 당일 라커에 가방을 넣는 직원 — 앞에는 표시등이 켜진 공유 책상
  r.zone('lockers');const k=r.f('hd-lockers',1.75,.46);r.stand(k,1.95,1.45,180,'stand-both-mid','office');
  r.zone('screens');r.wall(['signage','tv'],'back',4.3,{y:1.6});r.zone('kiosk');const s=r.f('kiosk-stand',5.55,.45);r.front(r.on(s,['kiosk'],0,0),'stand-touch-high','office');
  r.zone('map');r.pin('seat-map-board','left',2.2,1.15);r.wall(['epaper'],'left',3.6,{y:1.6});
  r.zone('desks');const at=[['front',2.95,0],['back',3.72,1]].flatMap(([dir,z,row])=>[4.4,5.92].map((x,i)=>{const d=r.desk('desk-office',x,z,'office-mesh',dir);r.prop((i+row)%2?'hd-seat-light-busy':'hd-seat-light',d?.desk,.56,-.27);return d;}));r.sit(at[2]?.chair,'sit-laptop','office');
  r.zone('plant');r.f('planter-tall',.45,5.2);
 },
 // ── 접견 · 복지 · 지원 ──
 'visit-parlor':r=>{
  // 산수화와 깃발 앞 주빈석 둘 — 꽃 탁자를 사이에 두고 이야기하는 대표와 손님, 카펫을 사이에 두고 마주 놓인 배석자 의자
  r.zone('wall');r.pin('parlor-landscape','back',2.45,1.2);r.zone('tv');r.wall(['tv','signage'],'back',5.85,{y:1.55});
  r.zone('hall');r.f('parlor-rug',2.65,2.75);r.f('flag-pair',4.62,.4);const [a,b]=[1.65,3.65].map(x=>r.f('parlor-chair',x,.98));r.f('parlor-flower-table',2.65,.85);
  const left=[2.45,3.95].map(z=>r.f('parlor-chair',.62,z,270));r.f('table-side',.5,3.2);for(const z of [2.45,3.95])r.f('parlor-chair',4.72,z,90);r.prop('cup-lid',r.f('table-side',4.82,3.2),0,0);
  r.sit(a,'sit-talk','presenter',{turn:335,dz:.16});r.sit(b,'sit-listen','banker',{turn:25,dz:.16});r.sit(left[0],'sit-listen','office',{dz:.16});r.zone('air');r.p('purifier',.24,5.2,270);
 },
 'relax-room':r=>{
  // 벽 하나를 채운 밤 호수 벽화 앞 — 안마의자에 몸을 맡긴 직원, 담요를 덮고 잠든 직원과 빈 침상, 낮은 장 위 스피커의 조용한 음악
  r.zone('night');r.pin('rest-night-wall','back',3.4,.06);r.zone('chairs');const [a,b]=[2.75,4.65].map((x,i)=>r.f('rest-massage-chair',x,1.75,i?12:-12));r.sit(a,'lounge-rest','office',{dz:.06});r.sit(b,'lounge-rest','customer',{dz:.06});
  r.zone('nap');const n=r.f('bed-day',.62,4.0,0);r.prop('rest-blanket',n,0,.4);r.bed(n,'lie-rest','office');r.f('bed-day',2.05,4.0,0,{quiet:true});r.zone('sound');r.on(r.f('cabinet-office-low',.25,2.05,270),['speaker'],0,0);r.zone('green');r.f('planter-divider',5.5,4.4);
 },
 'mail-room':r=>{
  // 부서별 우편함에 편지를 꽂는 담당자와 들어온 소포를 스캔하는 배송 기사 — 저울에 올린 소포를 키오스크에서 접수하는 직원
  r.zone('cells');const c=r.f('mail-cells',1.6,.3);r.stand(c,1.5,1.0,180,'stand-both-mid','office');r.zone('cart');r.f('mail-cart',.55,2.1,270);
  r.zone('print');r.p('printer',3.75,.36);r.zone('kiosk');const k=r.on(r.f('kiosk-stand',5.0,.45),['kiosk'],0,0);r.f('mail-scale',5.85,.42);r.front(k,'stand-touch-high','office');
  r.zone('table');const t=r.f('table-packing',2.5,3.25);r.prop('parcel-boxes',t,-.35,-.1);r.prop('letter-box',t,.55,-.1);r.stand(t,2.4,4.02,180,'stand-scan','courier');r.zone('parcels');r.f('rack-boxes',6.45,3.4,90);r.zone('cage');r.f('roll-cage',5.0,4.9);
 },
 'play-lounge':r=>{
  // 탁구를 치는 두 직원과 정수기에서 물을 따르는 직원 — 경기를 구경하는 콩주머니 의자와 테이블 축구대, 다트판
  r.zone('pong');const t=r.f('play-pingpong',2.75,3.05);for(const [x,z,rot,role]of [[.95,3.2,270,'office'],[4.55,2.85,90,'office']]){const s=rot===90?1:-1,p=r.f('play-paddle',x-s*.5,z+s*.09,rot,{e:1.05,mount:'wall'});if(p)Object.assign(p,{supportId:t?.id,carried:true});r.stand(t,x,z,rot,'stand-pay',role,{device:false});}
  r.zone('bar');const l=r.line('back',.25,[{f:'worktop-90',as:'top'},{p:'minifridge'}]),w=r.on(l.names.top,['water'],-.15,0);r.prop('cup-paper',l.names.top,.25,.05);r.front(w,'stand-fill','office');
  r.zone('screens');r.wall(['tv','signage'],'back',3.35,{y:1.6});wallSpeaker(r,4.6);r.zone('foos');r.f('play-foosball',5.45,4.25);r.zone('darts');r.pin('play-dartboard','left',4.85,1.05);r.zone('bags');r.f('play-beanbag',4.95,.6,6);r.f('play-beanbag-blue',6.1,.62,-6);
 },
 // ── 업종 특화 사무실 ──
 'commerce-studio':r=>{
  // 흰 배경지 위 운동화를 휴대전화로 찍는 사람과 같은 운동화를 상자에 담아 포장하는 사람 — 뒤는 신발 상자 재고
  r.zone('photo');const t=r.f('mall-photo-table',1.95,.68);r.f('lecture-softbox',.55,.75,285);r.f('lecture-softbox',3.4,.8,60);r.stand(t,2.0,1.95,180,'stand-photo','office');
  r.zone('stock');r.f('mall-shoe-stock',5.52,.3);r.zone('pack');const b=r.f('mall-pack-bench',5.0,2.85);r.stand(b,4.6,3.7,180,'stand-both-mid','retailer');
  r.zone('orders');const d=r.f('desk-office',.42,4.1,270);r.on(d,['laptop'],-.35,.05,{state:'open'});r.on(d,['printer'],.4,-.05);r.zone('cage');r.f('roll-cage',2.2,5.0);
 },
 'law-office':r=>{
  // 색 줄을 맞춘 법전 책장과 놋쇠 저울 — 묶은 사건 기록을 사이에 두고 의뢰인에게 설명하는 변호사
  r.zone('books');r.f('law-books',1.55,.25);r.f('law-credenza',3.4,.27);r.f('law-books',5.25,.25);r.zone('frames');r.pin('law-certificates','left',2.1,1.35);
  r.zone('desk');const s=r.desk('law-desk',3.3,2.55,'executive-chair','front',{activity:'collaborate'}),m=r.on(s?.desk,['monitor'],-.55,-.1);r.sit(s?.chair,'sit-talk','banker',{uses:ids(m)});
  const guests=[2.75,3.85].map(x=>r.face(r.f('visitor-cantilever',x,3.55,180),s?.desk,'collaborate'));r.sit(guests[0],'sit-listen','customer');r.sit(guests[1],'sit-talk','customer');
  r.zone('files');const f=r.f('cabinet-office-low',.25,4.0,270);r.on(f,['printer'],.25,0);r.on(f,['laptop'],-.3,0,{state:'open'});r.zone('cart');r.f('cart-library',6.45,3.1,90);r.zone('plant');r.f('plant',6.3,4.9);
 },
 // ── 은행 · 증권 · 보험 ──
 'digital-desk':r=>{
  // 번호등 아래 화상 창구 셋 — 큰 화면 속 은행원과 마주 앉은 손님, 옆 벽의 현금 입출금기에서 돈을 찾는 어르신, 태블릿으로 순서를 챙기는 안내 직원
  r.zone('desks');const kind=r.has('signage')?'signage':'tv';r.atLeast(kind,3);r.pin('number-lights','back',3.0,2.16);
  const at=[['bank-video-teller',1.1],['bank-video-teller-b',3.0],['bank-video-teller',4.9]].map(([id,x])=>{const d=r.f(id,x,.8),s=r.mountOn(d,[kind],{e:.97,dz:-.644});return {d,s};});
  r.sit(at[1].d,'sit-earbuds','customer',{dz:.44,turn:180,uses:ids(at[1].s)});
  r.zone('atm');const t=r.f('atm-booth',.45,2.75,270);r.stand(t,1.3,2.78,90,'stand-touch-high','senior');r.zone('ticket');r.f('ticket-machine',2.5,3.6,330);r.zone('help');const c=r.f('desk-reception-small',5.3,3.5);r.on(c,['monitor'],.25,-.05,{rot:180});r.stand(c,5.15,2.78,0,'stand-tablet','banker');
  r.zone('wait');r.f('waiting-beam',1.6,5.1,180);
 },
 'stock-lobby':r=>{
  // 벽을 채운 시세판과 그 위를 흐르는 시세 띠를 올려다보는 투자자, 상담 책상의 화면으로 종목을 짚어 주는 직원 — 객장의 청동 황소상
  r.zone('board');const v=r.tile(['videowall','signage'],'back',2.75,4,2,{y:1.3});r.tile(['led'],'back',2.75,5,1,{y:2.33});r.stand(v,1.35,1.75,195,'stand-look','senior');
  r.zone('seats');for(const z of [2.3,3.2])r.f('bench-upholstered',3.1,z,180);r.zone('bull');r.f('stock-bull',1.1,4.6,300);
  r.zone('counsel');const d=r.desk('desk-compact',5.4,3.9,'bank-teller','left',{activity:'collaborate'}),m=r.screen(d,['monitor'],-.25);r.on(d?.desk,['tablet'],.35,.05);r.sit(d?.chair,'sit-point','banker',{uses:ids(m)});
  r.sit(r.face(r.f('bank-consult',4.65,3.9,270),d?.desk,'collaborate'),'sit-listen','customer');
 },
 'insurance-plaza':r=>{
  // 우산이 가족을 덮은 벽 표지 아래, 분야마다 표지를 세운 상담 책상 — 아기를 안은 엄마와 아빠가 설명을 듣는다
  r.zone('sign');r.pin('insure-umbrella','back',1.85,.4);r.zone('screens');r.row(['signage','tv'],'back',3.55,6.4,{y:1.6,max:2});
  const at=[['insure-desk-car',1.1],['insure-desk-life',3.4],['insure-desk-home',5.7]].map(([id,x],i)=>{r.zone('desk-'+i);const d=r.desk(id,x,2.35,'bank-teller','front'),m=r.screen(d,['monitor'],.4),guests=[-.32,.32].map(dx=>r.face(r.f('bank-consult',x+dx,3.12,180),d?.desk,'collaborate'));return {d,m,guests};});
  r.sit(at[1].d?.chair,'sit-tablet-show','banker');r.sit(at[1].guests[0],'sit-baby','mother');r.sit(at[1].guests[1],'sit-listen','customer');r.sit(at[0].d?.chair,'sit-type','banker',{uses:ids(at[0].m)});
  r.zone('ticket');r.f('ticket-machine',.45,4.6,270);r.zone('wait');r.f('sofa-modular',5.3,5.05,180);
 },
 // ── 데이터센터 · 통신 인프라 ──
 'server-hall':r=>{
  // 마주 선 랙 두 줄 사이를 유리문과 투명 판으로 막은 냉복도 — 문 앞에서 온도를 확인하는 운영자와 점검 수레로 서버에 접속한 엔지니어, 왼쪽 벽의 항온항습기
  r.zone('racks');r.f('dc-rack-row',2.62,.6);r.f('dc-rack-row',2.62,2.98,180);r.f('dc-aisle-roof',2.62,1.79,0,{mount:'wall',e:2.12});const d=r.f('dc-aisle-door',5.2,1.79,270);r.stand(d,6.1,1.95,90,'stand-tablet','operator');
  r.zone('cart');const c=r.f('dc-crash-cart',2.1,4.35),m=r.on(c,['monitor'],0,-.1);r.stand(c,2.1,5.05,180,'stand-touch-low','crew',{uses:ids(m)});r.zone('cooling');for(const z of [4.25,5.25])r.f('dc-crac',.46,z,270,{quiet:true});
 },
 'ups-room':r=>{
  // 계통 화면이 켜진 무정전 전원장치와 줄지어 연결된 축전지 — 수치를 적는 기술자, 단자를 재는 전기 기사
  r.zone('ups');const [a]=[1.0,2.85].map(x=>r.f('ups-cabinet',x,.46));r.f('power-mat',2.2,1.4);r.stand(a,2.0,1.6,180,'stand-tablet','technician');r.zone('gas');r.f('ups-gas',5.2,.2);
  r.zone('battery-a');const b=r.f('ups-battery-rack',.34,3.5,270);r.stand(b,1.2,3.5,90,'squat-check','electrician');r.zone('battery-b');const c=r.f('ups-battery-rack',4.6,3.1);r.stand(c,4.2,3.95,180,'stand-watch','worker');
 },
 'cell-site':r=>{
  // 붉고 흰 철탑을 오르는 작업자와 장비함 앞에서 신호를 확인하는 기술자, 본부와 통화하는 책임자 — 드럼과 사다리를 실은 정비 트럭
  const tall=r.room.height>4,mast=tall?'cell-tower':'cell-tower-low'; // 뒷줄이면 두 층 높이의 철탑, 앞줄이면 뒤 공간을 가리지 않게 낮은 것
  r.zone('fence');for(const x of [1.62,4.66])r.f('cell-fence',x,.12);for(const z of [1.75,4.2])r.f('cell-fence',.12,z,270,{quiet:true});
  r.zone('tower');r.f('cell-pad',2.62,2.02);const t=r.f(mast,1.45,1.65),head=r.f('cell-antennas',1.45,1.5,0,{e:r.size(mast)[1],mount:'wall'});if(head)head.supportId=t?.id;r.stand(t,1.45,2.72,180,'climb-wall','technician',{lift:tall?.95:.3});
  const c=r.f('cell-cabinets',3.29,1.05);r.stand(c,3.05,2.05,180,'stand-tablet','electrician');r.zone('car');const v=r.f('cell-service-truck',5.74,3.3);r.stand(v,3.55,4.1,330,'stand-call','inspector');
  r.zone('drum');const f=r.f('cell-cable-table',1.45,4.75);r.on(f,['phone'],-.3,-.12);r.on(f,['watch'],-.05,.2);r.f('cell-tool-bag',.75,5.5,0,{quiet:true});
 },
};
export const CAST={
 'video-conference':[3,'sit-talk','sit-tablet-lap','sit-listen'],'phone-booth':[3,'sit-talk','sit-earbuds','sit-laptop'],'war-room':[3],'design-studio':[2],'device-lab':[3,'stand-phone','stand-tablet','sit-type'],'hotdesk-entry':[3],
 'visit-parlor':[3],'relax-room':[2,'office lounge-rest','lie-rest'],'mail-room':[3],'play-lounge':[3],'commerce-studio':[2],'law-office':[2,'banker','sit-listen'],
 'digital-desk':[3,'sit-earbuds','senior','banker'],'stock-lobby':[3,'senior stand-look','banker','sit-listen'],'insurance-plaza':[3,'banker sit-tablet-show','sit-baby','sit-listen'],
 'server-hall':[2],'ups-room':[3],'cell-site':[3],
};
export const INTERIORS={
 'video-conference':{wall:['acoustic','#cfd6da'],floor:['carpet','#9aa6b0']},
 'phone-booth':{wall:['paint','#f0d9c0'],floor:['plank','#d8c3a2']},
 'war-room':{wall:['brick','#e3d8c9'],floor:['concrete','#a8a69e']},
 'design-studio':{wall:['panel','#f3f1ea'],floor:['epoxy','#d3d2c9']},
 'device-lab':{wall:['paint','#c7e3d7'],floor:['tile-small','#dfe3e2'],dado:['panel','#9fc3bb',1]},
 'hotdesk-entry':{wall:['paint','#cfdfc5'],floor:['terrazzo','#dcd9d0'],accent:['slat','#cdb896']},
 'visit-parlor':{wall:['stripe','#eadfcd'],floor:['carpet','#cbbfae'],dado:['wood','#a08263',1]},
 'relax-room':{wall:['acoustic','#a9a3c3'],floor:['carpet','#8f90a3']},
 'mail-room':{wall:['paint','#d2e0ec'],floor:['vinyl','#dcd7ca'],dado:['panel','#a9bccd',1]},
 'play-lounge':{wall:['paint','#f1e6bd'],floor:['plank','#cbae88'],accent:['brick','#e3cdb6']},
 'commerce-studio':{wall:['concrete','#e3e1da'],floor:['epoxy','#c9cfc9']},
 'law-office':{wall:['paint','#e3d3b8'],floor:['carpet','#8f8a80'],dado:['wood','#8a6a4c',1]},
 'digital-desk':{wall:['panel','#eef1f2'],floor:['tile','#e2ded4'],accent:['paint','#c6dedd']},
 'stock-lobby':{wall:['stone','#d9d6cf'],floor:['marble','#dcd8cd']},
 'insurance-plaza':{wall:['paint','#f3f1ea'],floor:['vinyl','#dcd3c0'],dado:['panel','#9fcac9',1]},
 'server-hall':{wall:['panel','#eef1f0'],floor:['raised','#cfd6da'],dado:['panel','#9fb4c6',1]},
 'ups-room':{wall:['paint','#efe8cf'],floor:['epoxy','#a9bfae'],dado:['paint','#d9bd6a',.9]},
 'cell-site':{wall:null,floor:['grass','#aebf9d']},
};
export const SCREENS={cameras:'video-conference',guide:'hotdesk-entry',slides:'war-room',game:'play-lounge',brand:'visit-parlor',price:'stock-lobby','queue+notice':'insurance-plaza',sketch:'design-studio'};
export const DESKS={cameras:'video-conference phone-booth',status:'device-lab war-room server-hall',record:'law-office digital-desk insurance-plaza',price:'stock-lobby'};
export const ACTORS={'stand-both-mid':'office*2 clerk','stand-pay':'office*2','climb-wall':'technician*2'};
