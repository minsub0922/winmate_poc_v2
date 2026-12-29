// 매체 · 방송 · e스포츠 — 승강기와 버스 안의 화면 · 제작실 · 보도국 · 편집 · 중계차 · 의상 · 촬영과 녹음 · 경기 무대

export const PLANS={
 // ── 이동 매체 ──
 'elevator-media':r=>{
  // 앞과 오른쪽을 잘라 낸 승강기 칸 — 조작반 앞에서 층을 누르고, 뒷벽 화면을 올려다보는 탑승객. 오른쪽은 옆 승강기를 기다리는 자리
  r.atLeast('signage',2);r.zone('lift');r.pin('lift-back','back',1.57,0);r.pin('lift-side','left',1.36,0);r.f('lift-cut',3.12,1.36,0);r.f('lift-front',1.6,2.66,0);const fl=r.f('lift-floor',1.61,1.37,0);
  const tv=r.wall(['signage'],'back',1.57,{y:1.62,gap:.15});
  if(fl){r.stand(fl,1.95,1.4,185,'stand-look','customer',{uses:tv?[tv.id]:[]});r.stand(fl,1.0,1.75,200,'stand-look','office',{uses:tv?[tv.id]:[]});}
  r.zone('hall');const door=r.pin('lift-door','back',4.42,0);r.wall(['signage'],'back',6.09,{y:1.62});if(door)r.stand(door,4.75,1.75,190,'stand-phone','shopper');
  r.zone('mail');r.f('mailbox-wall',.18,3.95,270);r.zone('plant');r.f('plant-tall',.45,5.35,0);r.zone('bench');r.f('bench-upholstered',5.0,4.3,180);r.f('planter-tall',6.25,4.3,0);
 },
 'bus-media':r=>{
  // 옆판과 지붕을 걷어 낸 시내버스와 택시 — 버스에서는 운전석 뒤에 매단 화면을 올려다보고, 택시에서는 뒷좌석 화면을 누른다. 차마다 운전자와 승객 한 쌍
  r.zone('bus');r.f('bus-side',1.7,.085,0);r.f('bus-side-rear',4.9,.085,0);r.f('bus-front',.4,1.235,270);const fl=r.f('bus-floor',3.4,1.28,0);r.f('bus-cut',3.4,2.43,0);r.f('bus-tail',6.7,1.34,270);
  const drive=r.f('bus-driver',1.24,1.95,90),frame=r.f('bus-screen',2.0,.95,270),tv=r.mountOn(frame,['signage'],{e:1.365,dz:.0});r.f('bus-rail',4.35,1.24,0);
  const two=[2.75,4.85,5.6].map(x=>r.f('bus-seat-two',x,.66,90)),see=tv?[tv.id]:[];for(const x of [2.7,3.5,4.3,5.1,5.9])r.f('bus-seat-one',x,2.08,90);
  r.sit(drive,'sit-wheel','driver');if(fl)r.stand(fl,3.75,1.55,95,'stand-look','customer',{uses:see});r.sit(two[1],'sit-view','shopper',{dx:.22,uses:see});
  r.zone('taxi');r.f('bus-lane',3.4,4.12,0);const taxi=r.f('taxi-cut',3.55,3.78,270),tab=r.mountOn(taxi,['tablet'],{dx:.36,dz:.138,e:.905});
  if(taxi){r.sit(taxi,'sit-wheel','driver',{dx:-.36,dz:-.36,turn:180});r.sit(taxi,'sit-point','office',{dx:.36,dz:.74,turn:180,uses:tab?[tab.id]:[]});}
 },
 'content-studio':r=>{
  // 스토리보드 벽 앞에서 컷을 짚는 감독, 펜 화면에 광고 주인공 여우를 그리는 작가들 — 완성본은 오른쪽 화면으로 본다
  r.zone('board');const b=r.pin('storyboard-wall','back',2.95,.66);if(b)r.stand(b,.85,.95,320,'stand-point','designer');r.zone('screens');r.wall(['signage'],'back',5.72,{y:1.55});r.zone('posters');r.pin('ad-posters','left',3.3,.85);
  r.zone('desks');const set=(x,z,dir)=>{const s=r.desk('desk-office',x,z,'office-mesh',dir);if(s){r.screen(s,['monitor'],0,{bare:true});r.prop('pen-display',s.desk,0,.13);}return s;},far=[2.45,3.97].map(x=>set(x,2.75,'front')),near=[2.45,3.97].map(x=>set(x,3.51,'back'));
  if(near[1])r.on(near[1].desk,['laptop'],.53,.1,{state:'open',quiet:true});r.sit(near[0]?.chair,'sit-tablet','office');r.sit(far[1]?.chair,'sit-tablet','office');
  r.zone('fox');r.f('fox-figure',6.0,3.6,0);
 },
 // ── 보도 · 후반 제작 ──
 newsroom:r=>{
  // 세계 시각과 여러 채널이 켜진 벽 — 화면을 짚는 데스크, 배정 데스크에서 기사를 쓰고 전화로 취재하는 기자
  r.zone('wall');const feed=r.tile(['videowall'],'back',2.55,3,2,{y:1.12});r.pin('news-clocks','back',2.55,1.86);r.wall(['signage'],'back',5.8,{y:1.45});if(feed)r.stand(feed,4.75,1.05,150,'stand-point','office');
  r.zone('hub');const hub=r.f('news-hub',2.35,2.6);if(hub)for(const [dx,dz,a]of [[0,1,0],[0,-1,180]]){const c=r.face(r.f('office-mesh',2.35+dx*1.4,2.6+dz*1.4,a+180),hub,'work'),m=r.on(hub,['monitor'],dx*.6,dz*.6,{rot:a});if(m&&c)m.facing={activity:'screen',targetId:c.id,automatic:true};if(dz>0)r.sit(c,'sit-type','office',{uses:m?[m.id]:[]});}r.prop('news-mics',hub,.72,.1,300);
  r.zone('desks');const sets=[4.8,6.01].flatMap(x=>[r.desk('desk-compact',x,2.85,'office-mesh','front'),r.desk('desk-compact',x,3.46,'office-mesh','back')]).filter(Boolean);for(const s of sets){r.screen(s,['monitor'],-.12);r.prop('paper-piles',s.desk,.38,.05);}r.on(sets[3]?.desk,['desktop'],-.52,-.1);r.sit(sets[1]?.chair,'sit-call','office');
  r.zone('rack');r.pin('news-rack','left',2.7,.35);r.f('news-bundles',.62,4.6,20);
 },
 'edit-suite':r=>{
  // 타임라인이 켜진 편집 콘솔 — 컷을 자르는 편집자와 뒤 소파에서 장면을 고르는 감독
  const {w}=r;r.zone('wall');r.pin('film-strip','back',3.2,1.88);r.pin('acoustic-wall','left',2.6,.14);
  r.zone('console');r.atLeast('speaker',2);const c=r.f('edit-console',3.2,.85,0);if(c){const ms=[-.42,.42].map(dx=>r.on(c,['monitor'],dx,-.37));for(const dx of [-1.19,1.19])r.on(c,['speaker'],dx,-.2);r.on(c,['desktop'],1.32,.3);const ch=r.face(r.f('office-mesh',3.2,1.71,180),c,'work');for(const m of ms)if(m&&ch)m.facing={activity:'screen',targetId:ch.id,automatic:true};r.sit(ch,'sit-mouse','designer',{uses:ms[1]?[ms[1].id]:[]});}
  r.zone('rack');r.f('server-rack',w-.42,.5,0);r.zone('sofa');r.f('rug-wool',3.4,3.75,0);const s=r.f('sofa-three',3.4,4.17,180),t=r.f('coffeetable',3.4,3.15,0);r.prop('film-clapper',t,-.25,.02,15);r.prop('book-stack',t,.32,0);r.sit(s,'lounge-talk','office',{dx:-.55});
 },
 'ob-van':r=>{
  // 옆판과 지붕을 잘라 낸 중계차 — 화면 벽 앞에서 컷을 넘기는 감독, 밖에서는 카메라 앞에 선 현장 기자
  r.zone('van');r.f('van-cab',.9,1.37,0);const w=r.f('van-wall',4.16,.09,0);r.f('van-floor',4.16,1.31,0);r.f('van-cut',4.16,2.53,0);r.f('van-tail',6.68,1.35,270);const v=r.mountOn(w,['videowall'],{cols:3,rows:2,dz:-.013,e:.7});
  const desk=r.f('van-desk',4.16,1.0,0),m=r.on(desk,['monitor'],1.38,-.14),cs=[3.35,5.45].map(x=>r.face(r.f('office-mesh',x,1.76,180),desk,'conversation'));if(m&&cs[1])m.facing={activity:'screen',targetId:cs[1].id,automatic:true};
  r.sit(cs[0],'sit-point','operator',{uses:v?[v.id]:[]});r.sit(cs[1],'sit-mouse','operator',{uses:m?[m.id]:[]});const ac=r.mountOn(w,['cassette'],{e:2.17,dx:-1.93,dz:.0});if(ac)ac.mount='ceiling'; // 지붕을 걷어 낸 차라 화면 벽 위 천장 자리에 단다
  r.zone('field');r.f('ob-cable',4.55,3.45,0);const cam=r.f('studio-camera',3.95,4.02,90);if(cam){r.stand(cam,4.9,4.05,90,'stand-touch-mid','operator');r.stand(cam,1.95,4.15,275,'stand-mic','presenter',{device:'own'});}r.zone('cases');r.f('flight-cases',6.15,4.9,-20);
 },
 'costume-room':r=>{
  // 임금 옷 · 한복 · 갑옷을 입힌 받침과 소품 선반 — 재봉대에서 옷단을 박고, 에어드레서에 무대 의상을 거는 의상팀
  const {w}=r;r.zone('props');r.f('costume-props',1.15,.24,0);r.zone('care');const a=r.p(['airdresser'],w-.42,.34,0);r.p(['washer'],w-1.15,.44,0);if(a)r.front(a,'stand-hang','performer');
  r.zone('forms');r.f('costume-armour',2.0,1.75,0);r.f('costume-king',3.25,1.85,0);r.f('costume-hanbok',4.45,1.95,0);
  r.zone('sew');const s=r.desk('sewing-table',1.75,3.75,'clinic-stool','back');if(s)r.sit(s.chair,'sit-keys','designer');r.zone('rail');r.f('costume-rail',5.45,4.0,0);
 },
 // ── 제작 스튜디오 ──
 'virtual-studio':r=>{
  // 굽은 LED 벽의 노을 진 산 앞 야영 세트 — 모닥불가의 배우를 크레인 카메라로 찍고, 왼쪽에서는 배경을 움직인다
  r.zone('led');const led=r.wall(['ledwall'],'back',3.4,{e:.35,gap:.035});r.f('led-wing-left',1.065,.656,0);r.f('led-wing-right',5.735,.656,0);
  r.f('set-ground',3.45,1.75,0);r.f('film-camp-tent',2.72,1.05,0);const log=r.f('film-camp-log',4.4,1.62,0);r.f('film-camp-fire',4.2,2.4,0);r.f('set-rock',2.3,2.4,0);r.sit(log,'sit-drink','performer',{dx:-.1});
  r.zone('crane');const c=r.f('camera-crane',5.95,3.45,180);if(c)r.stand(c,5.95,5.35,180,'stand-both-mid','operator');
  r.zone('desk');const s=r.desk('desk-console',1.45,3.7,'office-mesh','back'),m=r.screen(s,['monitor']);if(s)r.sit(s.chair,'sit-mouse','operator',{uses:[...(m?[m.id]:[]),...(led?[led.id]:[])]});r.zone('sound');const q=r.f('speaker-stand',.45,2.25,0);r.on(q,['speaker'],0,0);
 },
 'radio-booth':r=>{
  // 헤드폰을 쓴 진행자와 초대 손님이 마이크를 사이에 두고 앉은 원탁 — 유리 너머로 기술감독과 켜진 방송 표시등
  const {w}=r;r.zone('window');r.pin('radio-window','back',3.3,.78);r.zone('foam');r.pin('lecture-foam','left',1.3,.28);r.pin('lecture-foam','back',5.85,1.05);
  r.zone('table');r.f('studio-rug',3.6,3.3,0);const t=r.table('radio-table',3.55,3.2,'office-mesh',{n:1,e:1,west:1,activity:'conversation'}),m=r.on(t.table,['monitor'],-.52,.1,{rot:270});r.on(t.table,['tablet'],.32,-.6,{rot:180});r.on(t.table,['earbuds'],.6,.45);
  r.sit(t.n[0],'sit-headphone','presenter',{uses:m?[m.id]:[]});r.sit(t.e[0],'sit-headphone','performer');
  r.zone('records');r.f('radio-records',.24,3.75,270);r.zone('sound');const q=r.f('speaker-stand',w-.42,.95,0);r.on(q,['speaker'],0,0);
 },
 'recording-booth':r=>{
  // 앞과 오른쪽을 잘라 낸 방음 부스 — 큰 마이크 앞에서 헤드폰에 손을 댄 성우와, 밖의 콘솔에서 소리를 맞추는 기술자
  r.zone('booth');r.pin('booth-foam','back',1.32,.04);r.pin('booth-foam','left',1.32,.04);r.f('booth-side',2.62,1.2,0);r.f('booth-front',1.36,2.83,0);r.f('rug-circle',1.3,1.3,0);const mic=r.f('studio-mic',1.72,1.3,90);if(mic)r.stand(mic,1.02,1.3,270,'stand-headphone','performer');
  r.zone('console');const s=r.desk('mix-console',4.6,2.95,'office-mesh','left');if(s){const m=r.on(s.desk,['monitor'],-.35,-.33);if(m)m.facing={activity:'screen',targetId:s.chair.id,automatic:true};r.on(s.desk,['tablet'],.55,-.33);r.sit(s.chair,'sit-headphone','operator',{uses:m?[m.id]:[]});}
  r.atLeast('speaker',2);for(const [i,z]of [1.45,4.25].entries()){r.zone('sound-'+i);const q=r.f('speaker-stand',3.44,z,270);r.on(q,['speaker'],0,0);}r.zone('sofa');r.f('sofa-modular',.46,4.4,270);r.f('table-side',1.3,4.4,0);r.zone('wall');r.pin('acoustic-wall','back',4.95,.9);
 },
 'photo-studio':r=>{
  // 분홍 배경 종이 앞의 모델과 삼각대 뒤의 사진가 — 양옆 조명, 오른쪽 작업대 화면으로 찍은 사진을 고른다
  r.zone('set');r.f('photo-sweep',3.3,.42,0);const paper=r.f('photo-paper-floor',3.3,1.74,0);if(paper)r.stand(paper,3.3,1.75,350,'stand-look','performer');
  r.f('lecture-softbox',1.25,2.05,262);r.f('photo-umbrella',5.35,1.95,98);const cam=r.f('photo-camera',3.3,3.35,180);if(cam)r.stand(cam,3.3,4.05,180,'stand-scope','designer');
  r.zone('cart');const c=r.f('photo-cart',5.75,3.85,0),m=r.on(c,['monitor'],-.14,-.15);r.on(c,['laptop'],.32,.1,{state:'open'});if(c)r.stand(c,5.6,4.6,180,'stand-touch-low','office',{uses:m?[m.id]:[]});
  r.zone('rolls');r.pin('photo-rolls','left',3.3,.55);r.zone('rail');r.f('rail-clothes-loaded',1.2,5.0,0);
 },
 'creator-studio':r=>{
  // 네온 배경 벽 앞 방송 책상 — 링 조명에 끼운 휴대폰을 보며 혼자 방송하는 크리에이터, 옆에는 뜯어 볼 택배
  r.zone('desk');r.pin('creator-wall','back',3.2,.35);r.f('studio-rug',3.2,2.5,0);const s=r.desk('creator-desk',3.2,2.45,'gaming-chair','front');
  const ring=r.f('creator-ring',3.7,3.65,165),ph=r.mountOn(ring,['phone'],{e:1.375,dz:.0});if(s){const m=r.on(s.desk,['monitor'],-.55,-.22);if(m)m.facing={activity:'screen',targetId:s.chair.id,automatic:true};r.on(s.desk,['laptop'],.62,-.1,{state:'open'});r.sit(s.chair,'sit-talk','customer',{uses:ph?[ph.id]:[]});}
  r.f('lecture-softbox',1.35,3.3,212);r.zone('foam');r.pin('lecture-foam','left',1.6,.28);r.pin('lecture-foam','left',3.0,.28);r.zone('goods');const g=r.f('coffeetable',5.95,3.5,90);r.prop('parcel-boxes',g,0,0);r.f('shopping-bags',5.85,4.7,10);
 },
 // ── e스포츠 ──
 'esports-stage':r=>{
  // 마주 앉은 붉은 팀과 푸른 팀, 가운데 우승컵 — 대형 화면의 경기를 보며 객석의 팬이 환호한다
  const {w}=r;r.zone('screens');const led=r.wall(['ledwall'],'back',w/2,{y:1.36});r.pin('stage-truss','back',w/2,2.36);r.pin('esports-banner-red','back',.92,.5);r.pin('esports-banner-blue','back',w-.92,.5);
  r.zone('stage');r.f('esports-floor',w/2,2.0,0);r.f('esports-trophy',w/2,1.75,0);r.atLeast('allinone',3);r.atLeast('monitor',3);
  for(const [team,side,family]of [['blue',1,'monitor'],['red',-1,'allinone']]){const x=w/2+side*1.98,rot=side<0?90:270,d=r.f('esports-booth-'+team,x,2.05,rot);if(!d)continue;
   [-.9,0,.9].forEach((k,i)=>{const m=r.on(d,[family],k,-.2),c=r.face(r.f('team-chair-'+team,x+side*.8,2.05+k*side*-1,rot+180),d,'conversation');if(m&&c)m.facing={activity:'screen',targetId:c.id,automatic:true};if(i===1)r.sit(c,'sit-mouse','gamer',{uses:m?[m.id]:[]});});}
  const q=r.f('speaker-stand',.42,.42,0);r.on(q,['speaker'],0,0);
  r.zone('seats');const s=r.seats('stadium-seat',[.62,1.2,1.78,2.36,4.44,5.02,5.6,6.18],[4.4,5.25],180,led),see=led?[led.id]:[];
  for(const [i,pose,role]of [[2,'sit-cheer','customer'],[5,'sit-cheer','student'],[9,'sit-snack','customer'],[14,'sit-view','student']])r.sit(s[i],pose,role,{uses:see});
 },
 'esports-practice':r=>{
  // 다섯 자리에 나란히 앉아 연습하는 선수들 — 뒤에서 화면을 짚어 주는 코치, 벽에는 전략판과 유니폼
  const {w}=r;r.zone('team');r.pin('esports-strategy','back',2.35,.72);r.pin('esports-jerseys','back',4.52,1.0);r.pin('esports-banner-blue','back',6.15,.45);r.zone('fridge');r.p(['fridge'],.52,.38,0);r.zone('cup');r.f('esports-trophy',w-.5,1.18,0);
  r.zone('desks');r.f('esports-mat',3.4,3.75,0);const sets=[-2,-1,0,1,2].map(k=>r.desk('esports-desk',3.4+k*1.07,2.35,'team-chair-blue','back',{activity:'conversation'})).filter(Boolean);for(const s of sets)s.m=r.screen(s,['monitor'],0,{bare:true});if(sets[4])r.on(sets[4].desk,['desktop'],.44,.02);
  for(const i of [1,2,4])r.sit(sets[i]?.chair,'sit-mouse','gamer',{look:i%2,uses:sets[i]?.m?[sets[i].m.id]:[]}); // 한 팀 — 같은 푸른 유니폼
 if(sets[1])r.stand(sets[1].desk,2.87,4.0,262,'stand-point','trainer',{uses:sets[1].m?[sets[1].m.id]:[]});
 },
 'caster-desk':r=>{
  // 경기 화면을 등지고 앉은 두 해설자 — 왼쪽 창으로 경기장이 내려다보이고, 앞에서는 카메라가 찍는다
  const {w}=r;r.zone('screens');r.tile(['videowall'],'back',3.5,3,2,{y:1.55});r.pin('esports-banner-red','back',.98,.5);r.pin('esports-banner-blue','back',6.05,.5);r.zone('window');r.pin('arena-window','left',3.0,.75);
  r.zone('desk');const d=r.f('caster-desk',3.6,2.6,180),cs=[-.68,.68].map((k,i)=>r.face(r.f('team-chair-'+(i?'red':'blue'),3.6+k,1.67,0),d,'conversation')),m=r.on(d,['monitor'],0,-.05);if(m&&cs[0])m.facing={activity:'screen',targetId:cs[0].id,automatic:true};r.on(d,['earbuds'],.32,.2);
  r.sit(cs[0],'sit-headphone','presenter',{uses:m?[m.id]:[]});r.sit(cs[1],'sit-headphone','performer');
  r.zone('camera');const c=r.f('studio-camera',1.95,4.35,215);if(c)r.stand(c,1.45,5.15,215,'stand-touch-mid','operator');r.zone('sound');const q=r.f('speaker-stand',w-.42,2.3,0);r.on(q,['speaker'],0,0);r.zone('cases');r.f('flight-cases',5.9,4.7,-15);
 },
};
export const CAST={'elevator-media':[3,'customer stand-look','office stand-look','shopper'],'bus-media':[3,'customer stand-look','office sit-point','driver #taxi'],'content-studio':[3,'stand-point','sit-tablet','sit-tablet'],
 newsroom:[3,'stand-point','sit-call','sit-type'],'edit-suite':[2,'sit-mouse','lounge-talk'],'ob-van':[3,'presenter','operator sit-point','operator stand-touch-mid'],'costume-room':[2,'designer','stand-hang'],
 'virtual-studio':[3,'performer','operator sit-mouse','operator stand-both-mid'],'radio-booth':[2,'presenter','performer'],'recording-booth':[2,'performer','operator'],'photo-studio':[3,'performer','stand-scope','stand-touch-low'],'creator-studio':[1,'customer'],
 'esports-stage':[4,'gamer @team-chair-blue','gamer @team-chair-red','customer sit-cheer','student sit-cheer'],'esports-practice':[3,'trainer','gamer','gamer'],'caster-desk':[3,'presenter','performer','operator']};
export const INTERIORS={'elevator-media':{wall:['stone','#e6dfd2'],floor:['marble','#dcd8cf']},'bus-media':{wall:null,floor:['asphalt','#a9aeb0']},'content-studio':{wall:['paint','#d6d1e8'],floor:['concrete','#cbcbc4'],accent:['brick','#e3d3c0']},
 newsroom:{wall:['panel','#d2e0ec'],floor:['carpet-tile','#b9c0c6']},'edit-suite':{wall:['acoustic','#b9b3c6'],floor:['plank','#c4ad8c']},'ob-van':{wall:null,floor:['asphalt','#b3b6b5']},
 'costume-room':{wall:['paint','#f0d9c0'],floor:['plank','#d8c3a2'],dado:['wood','#c2a37c',.9]},
 'virtual-studio':{wall:['acoustic','#aeb5bd'],floor:['epoxy','#a5a8a8']},'radio-booth':{wall:['slat','#dcc9ab'],floor:['carpet','#a3b0ba']},'recording-booth':{wall:['paint','#e6d3d8'],floor:['plank','#cdb48f']},'photo-studio':{wall:['concrete','#e6e6e0'],floor:['concrete','#d3d3cd'],accent:['brick','#e9e4da']},
 'creator-studio':{wall:['paint','#c6dedd'],floor:['carpet-tile','#c3c9cc']},'esports-stage':{wall:['acoustic','#a9b3c6'],floor:['carpet','#9aa0ab']},'esports-practice':{wall:['paint','#d2e0ec'],floor:['vinyl','#d5d9da'],dado:['panel','#8fa9cf',1]},
 'caster-desk':{wall:['slat','#c9c5d3'],floor:['epoxy','#b3b8c0']}};
export const SCREENS={'advert+notice':'elevator-media',cameras:'ob-van',movie:'virtual-studio',game:'esports-stage caster-desk','feeds+status':'newsroom'};
export const DESKS={timeline:'edit-suite recording-booth creator-studio',cameras:'ob-van photo-studio',notice:'newsroom',movie:'virtual-studio',game:'esports-stage esports-practice caster-desk'};
export const ACTORS={'sit-keys':'designer','sit-tablet':'office*3','stand-both-mid':'operator','sit-drink':'performer','sit-headphone':'presenter performer operator','stand-headphone':'performer','stand-scope':'designer','sit-talk':'presenter'};
