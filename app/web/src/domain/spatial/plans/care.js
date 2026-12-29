// 돌보고 가꾸는 곳 — 병실 · 진료실 · 수술실 · 미용 · 운동 · 세탁 · 탈의
import {kitchenRun,sofaGroup,serve} from './blocks.js';

/** 병상 하나 — 왼쪽 벽에 머리를 대고, 협탁과 수액 걸이를 곁에 둔다 */
function sickbed(r,z,zone,{name='hospitalbed',iv=true,table=true}={}){
 r.zone(zone);const [bw,,bl]=r.size(name),bed=r.f(name,bl/2+.05,z,270);
 if(table)r.f('cabinet-bedside',.26,z-bw/2-.3,270,{quiet:true});if(iv)r.f('stand-iv',.4,z+bw/2+.32,0,{quiet:true});return bed;
}
/** 운동 기구 — 사람까지 함께 */
const run=(r,x,z,rot,role='runner',pose='ride-run',uses=[])=>{const t=r.f('treadmill',x,z,rot);if(t&&role)r.ride(t,pose,role,{uses});return t;};
/** 벽 줄로 세운 세탁기 · 건조기 */
function washers(r,side,start,n,{names={}}={}){const items=[];for(let i=0;i<n;i++)items.push({p:'washer',as:'w'+i});const l=r.line(side,start,items);Object.assign(names,l.names);return l;}

export const CARE_PLANS={
 // ── 병실 · 진료 ──
 'ward-room':r=>{
  const {w,d}=r,a=sickbed(r,1.35,'bed-a'),b=sickbed(r,4.25,'bed-b');
  r.zone('bed-a');r.f('curtain-ward',1.35,2.76,0);
  r.zone('tv');const tv=r.row(['tv'],'back',3.0,5.2,{y:1.55,max:1})[0];
  r.bed(a,'recline-remote','patient',{uses:tv?[tv.id]:[]});r.bed(b,r.has('tablet')?'recline-tablet':'recline-phone','patient');
  r.zone('nurse');const cart=r.f('cart-medical',4.2,2.35,270);if(cart)r.stand(cart,3.65,2.9,95,'stand-tablet','nurse',{device:'own'});
  r.zone('visitor');const s=r.f('sofa-care',w-.48,3.2,90);r.sit(s,'lounge-phone','customer');r.zone('closet');r.f('cabinet',w-.7,.32,0,{quiet:true});void d;
 },
 'care-room':r=>{
  const {w,d}=r,a=sickbed(r,1.5,'bed-a',{name:'bed-care',iv:false}),b=sickbed(r,4.1,'bed-b',{name:'bed-care',iv:false,table:false});r.zone('curtain');r.f('curtain-ward',1.35,2.8,0,{quiet:true});
  // 화면은 침상마다 하나 — 뒷벽 한 대, 왼쪽 침상 옆벽에 한 대
  r.zone('tv');const tv=r.row(['tv','signage'],'back',3.6,5.8,{y:1.55,max:1})[0];r.zone('tv2');r.row(['tv'],'back',1.5,3.4,{y:1.55,max:1});r.bed(a,'recline-remote','senior',{uses:tv?[tv.id]:[]});r.bed(b,'recline-phone','senior');
  // 의자 앞 작은 탁자에 식사를 내려놓는 요양보호사
  r.zone('chair');const c=r.watch(r.f('care-highback',4.75,3.85,180),tv),ct=r.f('table-side',4.75,3.0);r.prop('food-plated-meal',ct,0,0);r.f('walker-frame',5.65,3.8,180);r.sit(c,'sit-watch','senior');r.stand(c,4.0,3.15,285,'stand-tray','caregiver');void w;void d;
 },
 'treatment-room':r=>{
  const {w,d}=r;r.zone('bed');const bed=r.f('exam-bed',1.04,2.5,270);r.f('stand-iv',.4,3.3,0);r.f('cart-medical',.4,1.65,270,{quiet:true});if(bed){r.bed(bed,'lie-phone','patient');r.stand(bed,1.55,3.3,190,'stand-examine','nurse');}
  r.zone('curtain');r.f('curtain-ward',2.75,2.5,90,{quiet:true});
  r.zone('screens');const tv=r.row(['tv','signage'],'back',3.6,6.2,{y:1.5,max:1})[0];r.zone('sofa');const s=r.watch(r.f('sofa',4.95,3.35,180),tv);r.f('table-sofa-round',4.95,2.25);r.sit(s,'lounge-remote','customer',{dx:.45,uses:tv?[tv.id]:[]});
  r.zone('cabinet');r.line('back',.1,['cabinet-medical','cabinet-medical']);r.zone('air');r.p('purifier',w-.25,1.6,0,{alt:[[w-.25,4.4,0]]});void d;
 },
 clinic:r=>{
  // 진료 책상의 의사와 환자 한 사람 — 진찰대는 커튼 옆에 비어 있다
  const {w,d}=r;r.zone('desk');const two=r.has('monitor')&&r.has('allinone'),s=r.desk(two?'desk-office':'table-exam',2.0,two?1.95:1.75,'office-mesh','front');const m=r.screen(s,['monitor'],two?-.4:-.3);if(two)r.screen(s,['allinone'],.38);r.on(s?.desk,['desktop'],.45,.05,{rot:0,quiet:true});const t=r.on(s?.desk,['tablet'],.3,-.12,{quiet:true});
  const v=r.face(r.f('medical-visitor',2.0,two?2.95:2.72,180),s?.desk,'conversation');r.sit(s?.chair,'sit-type','doctor',{uses:m?[m.id]:[]});r.sit(v,'sit-listen','patient');void t;
  r.zone('exam');const b=r.f('exam-bed',6.0,2.2,0);r.f('curtain-ward',4.85,2.2,90,{quiet:true});if(b){r.f('cart-medical',6.1,3.55,90,{quiet:true});}
  r.zone('nurse');const cart=r.f('cabinet-medical',3.6,.25,0);if(cart)r.stand(cart,3.55,1.15,10,'stand-tablet','nurse',{device:'own'});
  r.zone('files');r.f('cabinet-medical',.5,.25,0);r.zone('screens');r.row(['tv','signage'],'back',4.3,5.9,{y:1.55,max:1});void w;void d;
 },
 'operating-room':r=>{
  // 무영등 아래 수술대, 양쪽의 집도의와 보조, 머리맡의 마취 담당
  const {w,d}=r;r.zone('table');const t=r.f('operating-table',w/2+.1,2.85);r.prop('patient-blanket',t,0,.42);r.f('surgical-light',w/2+.1,2.45,0,{mount:'ceiling',e:1.99,quiet:true}); // 천장 판이 천장 선(벽 윗선)에 닿는다. 높고 머리맡 쪽에 — 낮거나 앞에 두면 위에서 본 그림에서 집도의와 환자를 가린다
  if(t){r.bed(t,'lie-rest','patient');r.stand(t,w/2-.72,2.85,270,'stand-examine','surgeon');r.stand(t,w/2+.92,2.95,90,'stand-examine','surgeon');}
  r.f('anesthesia-cart',w/2+.95,1.45,0);r.stand(t,w/2+.1,1.42,0,'stand-touch-mid','surgeon');r.f('instrument-stand',w/2-1.75,3.15,90);r.stand(t,w/2-2.45,3.2,270,'stand-both-mid','surgeon');
  r.zone('screens');const v=r.has('videowall')?r.tile(['videowall'],'back',1.55,2,2,{y:1.6}):r.row(['signage','tv'],'back',.5,3,{y:1.6})[0];void v;
  r.zone('desk');const c=r.f('cabinet-office-low',w-.24,3.4,90);r.on(c,['monitor'],0,-.05);if(c)r.stand(c,w-1.05,3.4,270,'stand-touch-low','nurse');r.zone('store');r.line('back',4.75,['cabinet-medical','cabinet-medical']);void d;
 },
 'hair-salon':r=>{
  const {w,d}=r,skin=/시술/.test(r.room.name||''),xs=skin?[1.1,2.75]:[1.1,2.75,4.4];
  const sets=xs.map((x,i)=>{r.zone('station-'+i);const s=r.f('salon-station',x,.22),c=r.face(r.f('salon-chair',x,1.15,180),s,'work');return {s,c,x};});
  r.sit(sets[0].c,'sit-treat','customer');r.stand(sets[0].c,1.1,1.95,180,'stand-style','retailer');r.sit(sets[1].c,'sit-phone','customer');if(!skin)r.stand(sets[1].c,2.75,1.95,180,'stand-style','retailer');r.zone('station-1');r.f('salon-trolley',3.42,1.75,0,{quiet:true});
  if(skin){ // 피부 관리 — 커튼 안의 관리 베드와 관리사
   r.zone('care');const b=r.f('massage-bed',5.75,2.45,0);r.f('curtain-ward',4.55,2.45,90,{quiet:true});if(b){r.bed(b,'lie-rest','customer');r.stand(b,5.75,1.2,0,'stand-examine','caregiver');r.f('salon-trolley',6.45,1.45,0,{quiet:true});}
  }else{r.zone('wash');const b=r.f('massage-bed',w-.55,3.1,0);if(b)r.bed(b,'lie-rest','customer');}
  r.zone('screens');r.row(['tv','signage'],skin?'left':'back',skin?1.6:5.2,skin?3.2:w-.15,{y:1.6,max:1});r.zone('wait');const s=r.f('sofa-modular',1.3,4.6,180),t=r.f('table-side',2.45,4.55);r.on(t,['tablet'],0,0,{quiet:true});r.sit(s,'lounge-tablet','customer',{dx:-.35});r.sit(s,'lounge-phone','shopper',{dx:.42});
  r.zone('goods');r.f('towel-shelf',.22,3.3,270,{quiet:true});void d;
 },
 // ── 운동 ──
 'gx-studio':r=>{
  // 러닝머신은 벽의 화면을 보고 뛴다
  const {w,d}=r;r.zone('screens');const tv=r.row(['tv','signage'],'back',.4,4.6,{y:1.75,space:.6,max:2})[0];
  r.zone('run');run(r,.95,2.1,0);run(r,2.15,2.1,0);run(r,3.35,2.1,0,null);r.zone('bike');const b=r.f('spin-bike',4.75,2.2,180);if(b)r.ride(b,'ride-cycle','runner');
  r.zone('weight');r.f('gym-dumbbell-rack',.3,4.35,270);r.stand(r.f('mat-yoga',1.55,4.4,0),1.5,4.35,60,'stand-lift','runner');
  r.zone('mat');const m=r.f('mat-yoga',5.6,4.3);r.floor(m,5.6,4.0,0,'floor-stretch','runner');if(m)r.stand(m,4.6,3.95,280,'stand-watch','trainer');void w;void d;void tv;
 },
 'spa-fitness':r=>{
  const {w,d}=r,locker=/락커|라커/.test(r.room.name||'');r.zone('screens');const tv=r.row(['tv','signage'],'back',.5,3.2,{y:1.75,max:1})[0];r.zone('run');run(r,1.0,2.0,0,'runner','ride-run',tv?[tv.id]:[]);run(r,2.25,2.0,0); // 앞 화면의 운동 영상을 보며 달린다
 
  // 관리 베드는 나무 루버로 운동 공간과 나눈다
  r.zone('spa');const b=r.f('massage-bed',5.75,4.25,0);r.f('slat-screen',4.3,4.55,90);if(b){r.bed(b,'lie-rest','bather');r.stand(b,5.02,4.35,270,'stand-examine','therapist');const tr=r.f('table-side',6.5,3.35,0,{quiet:true});r.prop('spa-tray',tr,0,0);}
  r.zone('closet');const l=r.line('back',locker?3.3:3.55,[...(locker?['locker-changing']:[]),'towel-shelf',{p:'airdresser'}]);if(l.names.airdresser)r.front(l.names.airdresser,'stand-hang','customer');else if(l.items[0])r.stand(l.items[0],4.25,.95,190,'stand-fold','laundry');
  if(locker){const g=r.f('gym-bench',3.95,1.35,0,{quiet:true});if(g)r.sit(g,'sit-watch','customer');}
  r.zone('rest');const s=r.f('sofa-modular',1.4,4.6,180);r.f('table-side',2.45,4.55,0,{quiet:true});r.sit(s,'lounge-phone','customer',{dx:.35});void w;void d;
 },
 'locker-gym':r=>{
  const {w,d}=r;r.zone('lockers');r.line('back',.1,['locker-changing','locker-changing','locker-changing']);r.f('gym-bench',1.95,1.35);const g=r.inRoom().find(o=>o.assetId==='furniture:gym-bench');r.sit(g,'sit-phone','runner',{dx:-.4});r.sit(g,'sit-drink','runner',{dx:.4});r.f('gym-bag',3.1,1.4,10,{quiet:true});
  r.zone('press');const p=r.f('gym-bench-press',5.4,1.75);if(p){r.ride(p,'ride-press','runner');r.stand(p,4.05,1.6,290,'stand-watch','trainer');}
  r.zone('rack');r.f('gym-dumbbell-rack',.3,3.6,270);const m=r.f('mat-yoga',1.5,3.7);r.stand(m,1.5,3.55,40,'stand-lift','runner');r.zone('run');run(r,5.55,4.35,0);void w;void d;
 },
 'mess-gym':r=>{
  // 식당과 체력단련장을 칸막이로 나눈다 — 왼쪽은 운동, 오른쪽은 식사
  const {w,d}=r;r.zone('wall');const pw=r.size('partition-acoustic')[0]+.004;for(const i of [0,1,2])r.f('partition-acoustic',3.12,.72+i*pw,90,{quiet:true}); // 세 장을 이어 한 면으로
  r.zone('gym');const p=r.f('gym-bench-press',1.25,1.15,0);if(p)r.ride(p,'ride-press','soldier');run(r,.62,3.35,0);r.f('gym-dumbbell-rack',1.65,4.95,180);const m=r.f('mat-yoga',1.95,3.35,0);r.stand(m,1.95,3.4,40,'stand-lift','soldier');
  r.zone('screens');r.row(['tv','signage'],'back',5.35,6.7,{y:1.75,max:1});r.zone('kitchen');const l=r.line('back',3.75,[{p:'fridge'},{p:'dishwasher'},{f:'worktop-60',as:'top'}]);if(l.names.fridge)r.front(l.names.fridge,'stand-door','soldier');
  r.zone('mess');const t=r.table('table-family-six',5.25,3.35,'training-stack',{n:3,s:3,pitch:.6});for(const c of [t.n[0],t.n[2],t.s[0],t.s[1]])serve(r,t.table,c); // 앉은 사람 앞에만 — 그 사람이 빠지면 함께 치운다
  r.sit(t.n[0],'sit-eat','soldier');r.sit(t.n[2],'sit-eat','soldier');r.sit(t.s[0],'sit-phone','soldier');r.sit(t.s[1],'sit-eat','soldier');void w;void d;
 },
 'rehab-room':r=>{
  const {w,d}=r;r.zone('bars');const b=r.f('bars-flat',2.1,1.75,0);if(b){r.ride(b,'ride-bars','patient');r.stand(b,1.15,2.3,238,'stand-examine','trainer');}
  r.zone('screens');const tv=r.row(['tv','signage'],'back',3.2,5.4,{y:1.55,max:1})[0];void tv;r.zone('bed');const e=r.f('massage-bed',5.9,2.3);if(e){r.bed(e,'lie-rest','patient');r.stand(e,5.15,2.4,270,'stand-examine','nurse');}
  r.zone('mat');const m=r.f('mat-yoga',1.6,4.5,90);r.floor(m,1.35,4.5,270,'floor-stretch','patient');r.zone('ball');r.f('gym-ball',.45,3.4);r.zone('weights');r.f('rehab-light-weights',w-.3,4.55,90,{quiet:true});
  r.zone('wait');const c=r.f('wheelchair-manual',4.4,4.1,180);r.sit(c,'sit-watch','patient');void d;
 },
 // ── 세탁 ──
 'coin-laundry':r=>{
  const {w,d}=r,calm=r.industry==='HT';const n=Math.min(5,Math.floor((r.has('airdresser')?4.6:5.4)/((r.entryOf('washer')?.asset.size[0]||.76)+.012)));r.atLeast('washer',n);r.zone('wash');const l=washers(r,'back',.12,n),first=l.items[0];
  if(first)r.front(first,'squat-load','customer');if(l.items[2]&&!calm)r.front(l.items[2],'stand-pay','student');r.zone('care');const c=r.line('back',l.end+.35,[{p:'airdresser'}]);if(c.names.airdresser&&!calm)r.front(c.names.airdresser,'stand-hang','shopper');
  r.zone('screens');r.row(['signage','tv'],'left',1.6,3.6,{y:1.6,max:1});r.zone('fold');const t=r.f('laundry-worktop',4.9,3.05);if(t)r.stand(t,4.75,3.68,180,'stand-fold','customer');r.f('laundry-basket-filled',5.95,3.05,0,{decor:true});
  r.zone('wait');const lounge=/라운지/.test(r.room.name||''),tv=r.inRoom().find(o=>o.zone==='screens'),b=lounge?r.watch(r.f('sofa-modular',2.05,3.55,90),tv):r.f('bench-upholstered',1.6,3.5,180);
  if(lounge){r.f('table-side',2.05,4.75,0,{quiet:true});r.sit(b,'lounge-view','student',{dx:-.38,uses:tv?[tv.id]:[]});r.sit(b,'lounge-phone','customer',{dx:.38});} // 공용 라운지 — 벽 화면을 보는 소파
  else{r.sit(b,'sit-phone','customer',{dx:-.4});if(!calm)r.sit(b,'sit-tablet-lap','student',{dx:.42});}r.zone('pay');r.pin('coin-changer','left',.95,.75,{quiet:true});r.zone('goods');r.f('detergent-vendor',.28,4.85,270,{quiet:true});void w;void d;
 },
 'home-laundry':r=>{
  const {w,d}=r;r.zone('wash');const n=r.count('washer');const l=r.line('back',.35,[...Array.from({length:Math.max(1,n)},()=>({p:'washer'})),{f:'worktop-120',as:'top'}]);r.f('wall-cabinet',r.local(l.items.at(-1)||{x:0,z:0}).x,.18,0,{mount:'wall',e:1.52,quiet:true});r.prop('towels-folded',l.names.top,-.3,0);r.prop('towels-folded',l.names.top,.1,.02);
  if(l.names.washer)r.front(l.names.washer,'squat-load','customer');r.f('laundry-basket-filled',.45,1.6,0,{decor:true});
  // 깊은 장롱이 왼쪽 — 오른쪽 끝의 에어드레서를 가리지 않는다
  r.zone('dress');const c=r.line('back',l.end+.5,r.has('airdresser')?['wardrobe-clothes',.12,{p:'airdresser'}]:['cabinet']);r.zone('dry');const dr=r.f('drying-rack',1.75,3.75);if(c.names.airdresser)r.front(c.names.airdresser,'stand-hang','customer');else if(dr)r.stand(dr,1.75,4.4,180,'stand-basket','customer');if(c.names.airdresser&&c.end<w-.65)r.pin('shirt-hook','back',c.end+.34,.75,{quiet:true});
  if(!c.names.airdresser){r.zone('iron');const t=r.f('ironing-board',4.6,3.6);if(t)r.stand(t,4.45,4.2,180,'stand-touch-low','customer');r.f('laundry-basket-filled',5.7,3.7,0,{decor:true,quiet:true});} // 다리미는 다리는 사람이 있을 때만
 r.zone('vac');if(r.has('vacuum'))r.p('vacuum',w-.3,.3);void d;
 },
 'linen-room':r=>{
  const {w,d}=r;if(r.industry==='SV'&&!/수건/.test(r.room.name||'')){ // 미용실 한쪽의 세탁 코너 — 직원 한 사람이 쓴다
   r.zone('wash');const l=washers(r,'back',.3,Math.max(1,Math.min(2,r.count('washer'))));if(l.items[0])r.front(l.items[0],'squat-load','designer');r.line('back',l.end+.05,['worktop-120']);const top=r.inRoom().find(o=>o.assetId==='furniture:worktop-120');r.prop('towels-folded',top,-.3,0);r.prop('towels-folded',top,.1,.02);
   r.zone('towel');r.line('back',l.end+1.75,['towel-shelf',.03,'salon-shelf']);r.zone('fold');const t=r.f('laundry-worktop',3.3,3.1);r.prop('towels-folded',t,.45,.05);if(t)r.stand(t,3.15,3.74,180,'stand-fold','designer');r.f('laundry-basket-filled',4.4,3.15,0,{decor:true});r.zone('chair');const st=r.f('salon-station',.22,3.0,270,{quiet:true});if(st)r.face(r.f('salon-chair',1.2,3.0,90,{quiet:true}),st,'work');r.zone('trolley');r.f('salon-trolley',5.9,2.4,0,{quiet:true});return;
  }
  const n=Math.max(2,Math.min(4,r.count('washer')));r.atLeast('washer',n);r.zone('wash');const l=washers(r,'back',.12,n);if(l.items[0])r.front(l.items[0],'squat-load','laundry');
  r.zone('care');const c=r.line('back',l.end+.4,[{p:'airdresser'},'towel-shelf','towel-shelf']);if(c.names.airdresser)r.front(c.names.airdresser,'stand-hang','laundry');
  r.zone('fold');const t=r.f('laundry-worktop',2.2,3.35);r.prop('towels-folded',t,.45,.05);if(t)r.stand(t,2.05,3.98,180,'stand-fold','laundry');r.f('laundry-basket-filled',3.3,3.4,0,{decor:true});
  r.zone('cart');const k=r.f('housekeeping-cart',w-1.35,3.15,0);if(k)r.stand(k,w-1.4,3.8,180,'stand-tablet','housekeeper');r.zone('robot');r.p('robotvacuum',.4,2.2,270,{alt:[[.4,4.9,270],[w-.4,1.6,90]]}); // 충전 자리는 벽 쪽 — 방 한가운데 혼자 있으면 하수구 덮개로 보인다
 },
 // ── 탈의 · 옷 ──
 'fitting-room':r=>{
  const {w,d}=r;r.zone('booth-a');const a=r.f('fitting-booth',.85,.72);r.zone('booth-b');r.f('fitting-booth',2.5,.72);r.zone('closet');const l=r.line('back',3.5,[{p:'airdresser'}]);if(l.names.airdresser)r.front(l.names.airdresser,'stand-hang','retailer');
  r.zone('screens');const s=r.row(['signage','tv'],'back',4.6,6.5,{y:1.5,max:1})[0];if(s)r.front(s,'stand-look','customer',{dist:1.05});
  r.zone('sofa');const so=r.f('sofa',1.75,4.15,180);r.f('table-sofa-round',1.75,2.85);r.sit(so,'lounge-phone','customer',{dx:.45});r.sit(so,'lounge-tablet','shopper',{dx:-.5});r.zone('rail');const h=r.f('rail-clothes-loaded',w-1.4,3.35,0);if(h)r.stand(h,w-1.4,4.0,180,'stand-look','shopper');void a;void d;
 },
 'dressing-room':r=>{
  const {w,d}=r,sets=[1.0,2.6,4.2].map((x,i)=>{r.zone('vanity-'+i);const t=r.f('vanity-station',x,.26),c=r.face(r.f('director-chair',x,1.0,180),t,'work');return {t,c,x};});
  r.sit(sets[0].c,'sit-phone','performer');r.sit(sets[1].c,'sit-treat','performer');r.stand(sets[1].c,2.6,1.75,180,'stand-style','designer');r.zone('closet');const l=r.line('back',5.35,[{p:'airdresser'}]);if(l.names.airdresser)r.front(l.names.airdresser,'stand-hang','performer');
  r.zone('screens');const tv=r.row(['tv','signage'],'left',2.4,4.4,{y:1.5,max:1})[0];r.zone('sofa');const s=r.f('sofa',1.55,4.4,180);r.sit(s,'lounge-view','performer',{dx:-.45,uses:tv?[tv.id]:[]});r.sit(s,'lounge-phone','office',{dx:.5});r.zone('rail');r.f('coat-rack-loaded',w-.45,3.6,90,{quiet:true});void d;
 },
 'locker-room':r=>{
  const {w,d}=r,team=/선수/.test(r.room.name||''),golf=r.industry==='SV';r.zone('lockers');const l=r.line('back',.12,['locker-changing','locker-changing',...(team?['locker-changing']:[])]);const b=r.f('gym-bench',team?1.95:1.35,1.55);const who=team?'athlete':golf?'customer':'runner';r.sit(b,'sit-phone',who,{dx:-.4});r.f('gym-bag',team?3.05:2.45,1.6,12,{quiet:true});
  r.zone('care');const c=r.line('back',l.end+.45,[{p:'airdresser'},{p:'washer'}]);if(c.names.airdresser)r.front(c.names.airdresser,team?'stand-touch-high':'stand-hang',who);
  if(team){ // 선수단 — 전술 화면 앞의 벤치와 마사지 베드
   r.zone('screens');const tv=r.row(['tv','signage'],'left',2.9,4.7,{y:1.55,max:1})[0];r.zone('brief');const bench=r.watch(r.f('gym-bench',1.95,3.8,90),tv);r.sit(bench,'sit-view','athlete',{dx:-.4,uses:tv?[tv.id]:[]});r.sit(bench,'sit-drink','athlete',{dx:.4,uses:tv?[tv.id]:[]});if(tv)r.stand(tv,.7,2.75,300,'stand-tablet-show','trainer',{uses:[tv.id]});
   r.zone('massage');const m=r.f('massage-bed',5.4,3.45,0);if(m){r.bed(m,'lie-rest','athlete');r.stand(m,4.65,3.5,270,'stand-examine','trainer');}r.zone('towel');r.f('towel-shelf',5.95,.24,0,{quiet:true});return;
  }
  // 파우더룸 — 넓은 거울과 드라이어
  r.zone('vanity');const v=r.f('mirror-counter',.25,3.95,270),vc=r.face(r.f('stool',1.05,3.75,90),v,'work');r.sit(vc,'sit-phone',golf?'shopper':'runner');r.zone('screens');r.row(['tv','signage'],'left',1.75,2.85,{y:1.6,max:1});if(golf){r.zone('bags');r.f('golf-bag',3.05,3.35,15,{quiet:true});r.f('golf-bag',3.58,3.35,-10,{quiet:true});}
  r.zone('bench2');const b2=r.f('gym-bench',5.0,3.6);r.sit(b2,'sit-watch','customer',{dx:.35});r.zone('towel');r.f('towel-shelf',5.9,.24,0,{quiet:true});void w;void d;void sofaGroup;
 },
 'garment-care':r=>{
  // 식당 겉옷 보관소 — 외투를 받는 직원과 맡기는 손님, 번호표 판과 외투 행거, 의류 관리기 세 대
  const {w,d}=r;r.zone('care');r.atLeast('airdresser',3);const l=r.line('back',.4,[{p:'airdresser'},{p:'airdresser'},{p:'airdresser'}]);if(l.items[0])r.front(l.items[0],'stand-hang','coatkeeper');if(l.items[2])r.front(l.items[2],'stand-touch-high','customer');
  r.zone('racks');r.line('back',l.end+.5,['rail-coats','rail-coats']);r.zone('desk');const c=r.f('desk-reception-small',4.75,2.75);if(c){r.stand(c,4.7,2.02,0,'stand-greet','coatkeeper');r.front(c,'stand-talk','customer',{dist:.5});}
  r.zone('tags');r.pin('tag-board','left',2.1,1.0);r.zone('dine');const b=r.table('bbq-table',1.75,4.0,'bbq-stool',{n:2,s:2,pitch:.66,gap:.12});r.sit(b.s[1],'sit-eat','customer');r.sit(b.n[0],'sit-talk','customer');r.zone('coat');r.f('coat-stand-worn',.42,5.3,0,{quiet:true}); // 고기를 굽는 식탁이 곁에 있어야 겉옷을 왜 맡기는지 보인다
 void w;void d;void kitchenRun;
 },
};
