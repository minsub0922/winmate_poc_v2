// 일하는 현장과 바깥 — 생산 · 물류 · 저장 · 설비 · 거리 · 광장 · 공원
import {dutyDesk} from './blocks.js';
/** 설비 줄 — 실외기 · 칠러 · 보일러를 벽에서 띄워 나란히 */
function plant(r,{x=.35,z=.75,gap=.35,zone='units'}={}){
 r.zone(zone);const out=[];let at=x;while(r.has('outdoor')){const e=r.entryOf('outdoor'),[aw,,ad]=e.asset.size;if(at+aw>r.w-.2)break;const u=r.p('outdoor',at+aw/2,Math.max(z,ad/2+.12),0);if(!u)break;out.push(u);at+=aw+gap;}
 return {units:out,end:at-gap};
}
export const FIELD_PLANS={
 // ── 설비 ──
 'plant-room':r=>{
  const {w,d}=r,name=r.room.name||'',duty=/관리실|관제/.test(name),home=/세대/.test(name);
  if(home){ // 한 세대의 난방 · 급탕 — 실외기 한 대와 실내 탱크, 벽 조절기
   r.zone('units');const u=r.p('outdoor',1.4,.75,0);if(u)r.front(u,'stand-tablet','technician',{dist:.75,tx:.1});r.zone('tank');const t=r.f('water-tank',3.5,.75);r.f('pipe-manifold',5.1,.25,0,{quiet:true});if(t)r.stand(t,4.35,1.65,235,'stand-phone','customer');
   r.zone('control');const c=r.wall(['controller'],'left',2.6,{y:1.4});void c;r.zone('shelf');r.f('cabinet',.32,3.3,270,{quiet:true});r.zone('tools');r.f('tool-cart',4.7,3.9,0);return;
  }
  const {units,end}=plant(r);r.zone('units');if(units[0])r.front(duty?units.at(-1):units[0],'stand-tablet','technician',{dist:.75,tx:.1});if(units.length>1&&!duty)r.front(units.at(-1),'squat-check','technician',{});
  r.f('pipe-manifold',Math.min(w-1.15,end+1.15),.25,0,{quiet:true});r.zone('control');const c=r.wall(['controller'],'left',duty?2.05:2.9,{y:1.4});if(c){r.f('control-panel',.09,(duty?2.05:2.9)-.55,270,{mount:'wall',e:.95,quiet:true});r.front(c,'stand-touch-high','inspector',{tx:-.25});}r.wall(['videowall','signage'],'left',duty?3.4:4.3,{y:1.7});
  r.zone('tank');r.f('water-tank',w-.75,1.9,0);r.zone('tools');const t=r.f('tool-cart',duty?4.7:1.3,duty?4.3:3.9,0);if(t&&units.length<2)r.stand(t,duty?4.65:1.25,duty?4.9:4.5,180,'stand-both-mid','technician');
  if(duty){const s=dutyDesk(r,.75,c?3.85:3.3,{role:'operator',dir:'left',zone:'duty'});void s;if(!c)dutyDesk(r,.75,4.86,{role:'operator',dir:'left',pose:'sit-mouse',zone:'duty'});}void d;
 },
 'rooftop-plant':r=>{
  // 옥상 설비 — 실외기 여러 대가 옥상을 가로지르고 배관이 이어진다
  const {w,d}=r;r.atLeast('outdoor',3);const {units}=plant(r,{x:.55,z:1.2,gap:.55});if(units[0])r.front(units[0],'stand-tablet','technician',{dist:.75});if(units.length>1)r.front(units.at(-1),'squat-check','electrician',{});
  r.zone('row-b');const e=r.entryOf('outdoor');if(e){const n=Math.min(2,Number.isFinite(e.left)?e.left:0);for(let i=0;i<n;i++)r.p('outdoor',1.2+i*1.6,4.3,0,{alt:[[w-1.2,4.3,0]]});}
  r.zone('pipes');const p=r.f('pipe-manifold',w-1.6,3.7,0,{quiet:true});if(p)r.stand(p,w-1.7,4.45,180,'stand-both-mid','technician');r.zone('tank');r.f('water-tank',1.35,4.4,0,{quiet:true});
  r.zone('control');const c=r.wall(['controller'],'left',3.0,{y:1.4});if(c){r.f('control-panel',.09,2.45,270,{mount:'wall',e:.95,quiet:true});r.front(c,'stand-touch-high','technician',{tx:-.25});}void d;
 },
 'home-unit':r=>{
  // 세대 실외기실 — 갤러리 창 앞의 실외기와 벽을 따라가는 배관, 점검하는 기사와 지켜보는 입주자
  const {w,d}=r;r.zone('units');const u=r.p('outdoor',1.7,.95,0);r.f('louver-window',.07,2.7,270,{mount:'wall',e:.9});
  if(u){r.front(u,'stand-tablet','technician',{dist:.8,tx:-.1});r.stand(u,3.15,2.6,133,'stand-phone','customer');}
  r.zone('pipes');const p=r.f('pipe-manifold',4.7,.35);if(p)r.stand(p,4.85,1.2,180,'squat-check','electrician');
  r.zone('tools');r.f('tool-cart',4.5,3.5,0);r.zone('shelf');r.f('cabinet',.32,4.8,270,{quiet:true});void w;void d;
 },
 'telecom-room':r=>{
  const {w,d}=r;r.zone('racks');const l=r.line('back',.25,['server-rack','server-rack','server-rack','server-rack']);if(l.items[0])r.stand(l.items[0],1.0,1.55,180,'stand-tablet','technician');if(l.items[3])r.stand(l.items[3],2.55,1.5,180,'stand-touch-mid','technician');
  // 냉방 장비는 랙 옆의 설비 자리에
  r.zone('unit');const u=r.p('outdoor',w-1.55,.8,0,{alt:[[w-1.3,.9,0],[w-1.1,1.0,0]]});if(!u)r.line('back',3.6,['cable-tray-cabinet']);
  r.zone('racks-b');const m=[1.0,1.64,2.28].map(x=>r.f('server-rack',x,3.65,0)).filter(Boolean);if(m[1])r.stand(m[1],1.65,4.62,180,'squat-check','electrician',{});
  dutyDesk(r,w-1.4,3.75,{role:'operator',dir:'back',zone:'desk'});void d;
 },
 // ── 생산 · 물류 · 저장 ──
 'assembly-line':r=>{
  // 조립 라인 — 부품 판이 흐르는 컨베이어와 장비. 클린룸이면 모두 방진복
  const {w,d}=r,clean=/클린/.test(r.room.name||''),who=clean?'cleanroom':'crew';r.zone('screens');r.row(['signage','videowall','tv'],'back',3.6,w-.3,{y:1.85,space:.5,max:2});
  r.zone('machine');const cell=r.line('back',.25,['machine-cell','machine-cell']);if(cell.items[0])r.front(cell.items[0],'stand-touch-mid',who,{tx:.45});
  r.zone('line');const a=r.f('conveyor-parts',1.75,2.55),b=r.f('conveyor-parts',4.17,2.55);r.stand(b,3.7,1.88,0,'stand-both-mid',who);r.stand(b,4.75,1.88,0,'stand-both-mid',who);if(b)r.stand(b,4.4,3.25,180,'stand-scan',who==='crew'?'inspector':'cleanroom');if(a)r.stand(a,1.6,3.25,180,'stand-tablet',who,{});
  r.zone('bench-a');const t=r.f('bench-steel',1.55,4.6);r.on(t,['tablet'],-.4,.1,{quiet:true});if(t)r.stand(t,1.75,5.25,180,'stand-watch',who);r.zone('bench-b');const t2=r.f('bench-steel',5.45,5.2);if(t2)r.stand(t2,5.3,4.52,0,'stand-both-mid',who);r.zone('cart');r.f('tool-cart',w-.5,1.9,90,{quiet:true});void d;
 },
 cleanroom:r=>{
  const {w,d}=r;r.zone('machine');const m=r.line('back',.25,['machine-cell','machine-cell']);if(m.items[0])r.front(m.items[0],'stand-touch-mid','cleanroom',{tx:.45});if(m.items[1])r.front(m.items[1],'stand-tablet','cleanroom',{dist:.75});
  r.zone('bench-a');const b=r.f('bench-steel',4.75,.65);r.prop('lab-glassware',b,-.3,0);if(b)r.stand(b,4.9,1.35,180,'stand-both-mid','cleanroom');
  r.zone('line');const a=r.f('conveyor-parts',2.1,3.35);if(a){r.stand(a,1.6,4.05,180,'stand-both-mid','cleanroom');r.stand(a,2.7,2.68,0,'stand-both-mid','cleanroom');}
  r.zone('bench-b');const c=r.f('bench-steel',5.4,3.55,90);if(c){const s=r.stand(c,4.72,3.5,270,'stand-touch-low','cleanroom');void s;}void w;void d;
 },
 'shipping-dock':r=>{
  const {w,d}=r;r.zone('racks');r.line('back',.15,['rack-boxes','rack-boxes']);r.zone('cold');const f=r.p('fridge',4.0,.42);if(f)r.front(f,'stand-door','coldstore');const u=r.p('outdoor',5.6,.55);void u;
  r.zone('pack');const t=r.f('table-packing',2.1,2.85);r.on(t,['tablet'],-.65,-.1,{quiet:true});r.on(t,['mobileacc'],-.65,.22,{quiet:true});r.prop('paper-tray',t,.7,-.15);if(t){r.front(t,'stand-scan','worker',{tx:-.2});r.stand(t,2.75,2.1,0,'stand-both-mid','worker');}
  r.zone('cage');const c=r.f('roll-cage',5.05,3.0);r.f('roll-cage',6.0,3.0,0,{quiet:true});if(c)r.stand(c,5.1,3.72,180,'stand-tablet','inspector',{device:'own'});r.zone('jack');const j=r.f('pallet-jack',1.1,4.8,90,{quiet:true});if(j)r.stand(j,2.3,4.75,90,'stand-phone','courier');void w;void d;
 },
 'art-storage':r=>{
  const {w,d}=r;r.zone('racks');r.line('back',.2,['painting-rack',.35,'painting-rack']);r.zone('crates');r.f('art-crate-stack',1.0,3.5,0);r.zone('table');const t=r.f('table-packing',4.4,3.1);r.prop('photo-frame',t,.4,0);if(t){r.front(t,'stand-tablet','researcher',{dist:.36,turn:0});r.stand(t,4.0,2.35,0,'stand-both-mid','researcher');}void w;void d;
 },
 'cold-warehouse':r=>{
  // 저온 창고 — 벽 위 냉각기와 단열문, 누빔 재킷을 입은 사람
  const {w,d}=r;r.zone('racks');const unit=r.has('outdoor'),l=r.line('back',.12,['rack-pallet-loaded',.02,unit?'rack-boxes':'rack-pallet-loaded']);if(l.items[0])r.stand(l.items[0],1.35,1.65,190,'stand-scan','coldstore');r.zone('cooler');r.f('unit-cooler',.27,2.2,270,{mount:'wall',e:1.75});r.zone('door');r.f('cold-door',.1,4.35,270,{mount:'wall',e:0});// 콘덴싱 유닛은 단열벽 바깥에 둔다
  r.zone('unit');const u=r.p('outdoor',w-.62,.55,0);if(u)r.f('cold-panel',w-1.45,1.25,90);
  r.zone('pallet');const p=r.f('carton-pallet',2.2,3.7);r.f('pallet-jack',3.4,3.7,90,{quiet:true});if(p)r.stand(p,2.15,4.35,185,'stand-tablet','coldstore');r.zone('cage');const c=r.f('roll-cage',5.5,3.6);if(c)r.stand(c,5.45,4.35,180,'stand-carry','coldstore');void d;
 },
 'cold-storage':r=>{
  const {w,d}=r;r.zone('cold');r.atLeast('fridge',2);const l=r.line('back',.3,[{p:'fridge'},{p:'fridge'}]);if(l.items[0])r.front(l.items[0],'stand-door','chef');r.zone('shelf');r.line('back',l.end+.5,['food-stock-shelf','food-stock-shelf']);const s=r.inRoom().find(o=>o.zone==='shelf');if(s)r.front(s,'stand-stock','retailer',{dist:.62,turn:0});
  r.zone('prep');const p=r.f('prep-steel',2.2,3.8);r.prop('food-produce-basket',p,-.4,0);r.prop('food-prep-board',p,.35,0);r.zone('crate');r.f('carton-pallet',5.2,4.0,0,{quiet:true});void w;void d;
 },
 'logistics-yard':r=>{
  // 물류 야드 — 뒷문을 연 배송 트럭과 상자를 싣는 사람들
  const {w,d}=r;r.zone('truck');const t=r.f('truck-box',1.75,1.95,0);if(t){r.stand(t,1.35,4.3,185,'stand-carry','courier');r.stand(t,2.55,4.2,175,'stand-scan','courier');}
  r.zone('cages');const c=r.f('roll-cage',4.4,1.3);r.f('roll-cage',5.3,1.3);if(c)r.stand(c,4.75,2.1,180,'stand-tablet','inspector');
  r.zone('pallet');const p=r.f('carton-pallet',5.75,3.3);r.f('pallet-jack',5.75,4.4,180,{quiet:true});if(p)r.stand(p,4.95,3.4,270,'stand-both-mid','crew');r.zone('walk');const k=r.f('cart-flatbed',3.6,3.0,180,{quiet:true});if(k)r.stand(k,3.6,3.85,180,'stand-push','courier');r.zone('cone');r.f('safety-cone',.5,5.1,0,{quiet:true});void w;void d;
 },
 'work-yard':r=>{
  const {w,d}=r,plantSite=r.industry==='MF';r.zone('work');
  if(plantSite){r.f('water-tank',2.0,.85);const m=r.f('pipe-manifold',3.9,.5,0,{quiet:true});if(m)r.stand(m,3.95,1.2,180,'stand-both-mid','technician');}
  else{const c=r.f('signal-cabinet',1.75,.75);if(c)r.stand(c,1.85,1.6,180,'squat-check','technician');const m=r.f('manhole-open',3.8,1.1);if(m)r.stand(m,3.35,1.95,190,'squat-load','worker',{device:false});}
  const z=plantSite?2.35:2.85,b=r.f('barricade-a',2.0,z);r.f('barricade-a',3.75,z);r.f('safety-cone',.95,z+.25);r.f('safety-cone',4.8,z+.25);
  if(b){r.stand(b,2.05,z+.9,185,plantSite?'stand-photo':'stand-tablet',plantSite?'worker':'inspector');r.stand(b,3.6,z+.95,175,plantSite?'stand-tablet':'stand-photo','inspector');}
  r.zone('drum');const c=r.f('cable-drum',5.9,plantSite?3.5:3.9);if(c)r.stand(c,5.15,plantSite?3.9:4.3,240,r.count('phone')>1?'stand-call':'squat-check','technician',{});
  r.zone('cart');const t=r.f('tool-cart',1.2,plantSite?4.5:4.75,0);if(t&&plantSite)r.stand(t,1.95,4.65,90,'stand-watch','worker');else if(t)r.stand(t,2.05,4.8,90,'stand-watch','worker');void w;void d;
 },
 'river-site':r=>{
  // 하천 · 재난 현장 — 물길 앞의 수위표와 감시 카메라, 모래주머니를 쌓는 대응 인력
  const {w,d}=r;r.zone('river');r.f('river-strip',w/2,.95);r.zone('gauge');const g=r.f('gauge-pole',5.4,2.05);if(g){r.stand(g,4.65,2.55,250,'stand-tablet','inspector');}
  r.zone('bags');const a=r.f('sandbag-wall',1.35,2.15);r.f('sandbag-wall',3.35,2.15);if(a){r.stand(a,1.6,2.75,180,'squat-load','soldier');r.stand(a,2.75,2.85,190,'stand-carry','worker');}
  r.zone('command');const c=r.f('table-training-fold',4.6,4.35);r.prop('notebook',c,-.4,0);if(c){r.stand(c,4.3,3.75,0,'stand-call','operator');r.stand(c,5.1,5.0,180,'stand-phone','operator');}r.zone('cone');r.f('barricade-a',1.5,4.5,0,{quiet:true});r.f('safety-cone',2.6,4.7,0,{quiet:true});void d;
 },
 'remote-owner':r=>{
  // 점주는 매장 밖 — 카페 자리에서 휴대폰과 노트북으로 매장을 살핀다
  const {w,d}=r;r.zone('shop');const f=r.f('shop-front',w/2+.2,.3);if(f)r.stand(f,5.2,1.35,180,'stand-phone','customer');
  r.zone('owner');const t=r.table('table-cafe-round',1.8,3.25,'outdoor-bistro',{e:1,west:1});r.prop('cup-paper',t.table,.15,-.1);r.sit(t.w[0],'sit-call','office');r.sit(t.e[0],'sit-laptop','retailer');
  r.zone('bench');const b=r.f('park-bench',5.15,4.35,180);r.sit(b,'sit-phone','shopper',{dx:-.45});if(b)r.stand(b,3.6,3.2,95,'stand-walk-phone','student');r.zone('tree');r.f('tree-flush',.85,4.95,0,{quiet:true});r.zone('flowers');r.f('flower-planter',5.6,2.6,0,{quiet:true});void d;
 },
 'park-ops':r=>{
  // 파크 현장 직원 — 놀이기구 입구에서 단말로 줄을 살핀다
  const {w,d}=r;r.zone('ride');const g=r.f('gate-arch',2.6,.55);r.f('turnstile-gate',2.6,1.75);if(g)r.stand(g,4.15,2.2,300,'stand-greet','parkcrew');r.zone('queue');const q=[1.5,3.05].map(x=>r.f('queue-rail',x+.3,3.35,0,{quiet:true})).filter(Boolean);
  if(q[0]){r.stand(q[0],1.15,2.88,90,'stand-phone','student',{zone:'queue'});r.stand(q[0],2.2,2.9,90,'stand-view','customer',{zone:'queue'});r.stand(q[0],1.5,3.95,95,'stand-tablet','parkcrew',{zone:'queue'});}
  r.zone('post');const p=r.f('table-bar-high',5.7,1.5);if(p){r.prop('paper-tray',p,-.4,0);r.prop('cup-tumbler',p,.45,.05);r.prop('notebook',p,.1,.05);r.stand(p,5.7,2.25,180,'stand-watch','parkcrew');}r.zone('guest');const b=r.f('park-bench',5.2,4.5,180);r.sit(b,'sit-phone','customer',{dx:-.45});r.sit(b,'sit-snack','student',{dx:.45});if(b)r.stand(b,3.2,4.35,95,'stand-scan','parkcrew');r.zone('tree');r.f('tree-flush',.85,5.0,0,{quiet:true});void w;void d;
 },
 // ── 거리 · 광장 ──
 plaza:r=>{
  // 외벽 — 두 층 높이의 건물에 LED 는 사람 키보다 위에 건다. 랜드마크는 모퉁이를 감싸고, 광장은 세워 둔 전광판, 매장은 입구가 보인다
  const {w,d}=r,name=r.room.name||'',back=r.room.height>4,hero=/랜드마크/.test(name)&&back,square=/^광장/.test(name)&&back,store=r.industry==='RT',campus=r.industry==='ED',led=r.has('outled');r.zone('facade');let main=null;
  const f=led&&r.f(square?'billboard-frame':back?'facade-tower':'facade-wall',square?w/2:hero?w/2+.02:w/2,square?.35:.2);
  if(hero){r.atLeast('outled',20);main=r.mountOn(f,['outled'],{cols:7,rows:2,e:1.75,dz:.13});const g=r.f('facade-side',.16,2.706,270);r.mountOn(g,['outled'],{cols:3,rows:2,e:1.75,dz:.13,dx:.85});}
  else if(f)main=r.mountOn(f,['outled'],square?{cols:6,rows:2,e:1.36,dz:.05}:store&&back?{cols:5,rows:2,e:1.75,dz:.13,dx:-.75}:{cols:6,rows:2,e:back?1.75:.58,dz:.13});
  const s=r.has('outsign','winsign')?r.post(['outsign','winsign'],f?(campus?5.75:store?5.8:1.4):w/2-.1,f?(campus?2.15:store?2.6:2.2):.9,0,{zone:'sign'}):null;
  if(main){const at=square?[[2.2,2.0,170,'stand-photo','customer'],[4.5,1.95,190,'stand-look','shopper']]:hero?[[2.4,2.5,165,'stand-photo','customer'],[3.6,2.3,180,'stand-look','shopper'],[4.8,2.55,195,'stand-photo','student']]  :[[store?2.1:2.6,2.25,170,'stand-photo','customer'],[store?3.2:3.75,2.6,182,'stand-look','shopper'],[store?4.2:campus?4.45:4.9,2.2,190,'stand-photo','student']];for(const [x,z,rot,p,role]of at)r.stand(f,x,z,rot,p,role,{uses:[main.id]});}if(s)r.front(s,'stand-look','student',{dist:.9});
  if(square){ // 광장 — 벤치 둘이 전광판을 보고 앉는다
   for(const [i,x]of [1.55,5.25].entries()){r.zone('bench-'+i);const b=r.f('park-bench',x,3.55,180);r.sit(b,i?'sit-drink':'sit-view','customer',{dx:-.5,uses:main&&!i?[main.id]:[]});r.sit(b,i?'sit-view':'sit-phone',i?'student':'shopper',{dx:.4,uses:main&&i?[main.id]:[]});if(b)r.stand(b,i?4.5:2.6,i?4.6:4.75,i?265:90,i?'stand-walk-phone':'stand-walk',i?'office':'student',{zone:'walk'});}
   r.zone('flowers');r.f('flower-planter',w/2,3.3,0,{quiet:true});r.zone('tree');r.f('tree-flush',.85,5.0,0,{quiet:true});return;
  }
  if(campus){ // 캠퍼스 — 잔디와 나무, 자전거, 가방을 멘 학생들. 안내 화면 둘레 2m 는 비운다
   r.zone('lawn');const lawn=r.f('lawn-patch',1.5,4.45);r.f('tree-flush',.75,3.95,0,{quiet:true});if(lawn){r.floor(lawn,1.65,4.75,35,'floor-tablet','student');r.floor(lawn,2.35,4.3,300,'floor-play','student');}
   r.zone('bench');const cb=r.f('park-bench',5.35,5.1,180);r.sit(cb,'sit-phone','student',{dx:-.45});r.sit(cb,'sit-drink','student',{dx:.45});r.zone('bike');r.f('bike-rack',.95,1.95,0,{quiet:true});
   if(cb)for(const [x,z,rot,p,role]of [[3.6,3.55,95,'stand-walk-phone','student'],[4.6,3.75,95,'stand-walk','teacher']])r.stand(cb,x,z,rot,p,role,{zone:'walk'});return;
  }
  const left=store;r.zone('bench');const b=r.f('park-bench',left?1.6:5.35,left?4.1:4.0,180);r.sit(b,'sit-phone','customer',{dx:-.5});r.sit(b,'sit-drink','shopper',{dx:.4});r.zone('tree');const t=r.f('tree-flush',.85,store?5.25:f?5.0:1.0,0,{quiet:true});r.zone('flowers');r.f('flower-planter',f?5.35:w-1.1,f?5.45:.6,0,{quiet:true});
  const by=b||t;if(by)for(const [x,z,rot,p,role]of store?[[3.3,3.75,95,'stand-walk','shopper'],[4.35,3.35,265,'stand-walk-phone','customer'],[4.6,4.3,100,'stand-walk','office']]:[[1.6,3.25,95,'stand-walk-phone','office'],[3.35,3.6,95,'stand-walk','customer'],[2.1,4.4,265,'stand-walk','student']])r.stand(by,x,z,rot,p,role,{zone:'walk'});void d;
 },
 'media-pole':r=>{
  // 거리 미디어폴 — 세로로 긴 기둥 앞뒤로 사람이 지난다
  const {w,d}=r;r.zone('pole');r.atLeast('outsign',6);const col=r.f('media-column',2.3,1.7),m=r.mountOn(col,['outsign','signage'],{cols:1,rows:3,e:.7,dz:.18});r.zone('pole-b');const col2=r.f('media-column',5.4,.75);r.mountOn(col2,['outsign','signage'],{cols:1,rows:3,e:.7,dz:.18});
  if(m){r.stand(col,1.75,3.05,165,'stand-photo','customer',{uses:[m.id]});r.stand(col,2.9,3.1,195,'stand-look','shopper',{uses:[m.id]});}
  r.zone('bench');const b=r.f('park-bench',5.2,3.9,180);r.sit(b,'sit-phone','customer',{dx:-.5});r.sit(b,'sit-drink','student',{dx:.4});if(b){r.stand(b,3.95,2.35,95,'stand-walk','office',{zone:'walk'});r.stand(b,3.6,4.35,265,'stand-walk-phone','student',{zone:'walk'});r.stand(b,2.4,4.75,90,'stand-walk','customer',{zone:'walk'});}
  r.zone('tree');r.f('tree-flush',.85,4.9,0,{quiet:true});r.zone('flowers');r.f('flower-planter',5.3,5.35,0,{quiet:true});void w;void d;
 },
 'bus-stop':r=>{
  const {w,d}=r;r.zone('shelter');const b=r.f('bus-shelter',2.2,1.35,0);r.sit(b,'sit-phone','customer',{dx:-.35});r.sit(b,'sit-earbuds','customer',{dx:.35});const s=r.post(['outsign'],4.85,1.0,0,{zone:'shelter'});if(s)r.front(s,'stand-look','customer',{dist:.95});
  if(b){r.stand(b,.95,3.0,0,'stand-phone','office');r.stand(b,3.45,3.05,10,'stand-earbuds','student');}r.zone('tree');const t=r.f('tree-flush',.85,5.0,0);r.zone('bike');r.f('bike-rack',w-1.1,4.5,90,{quiet:true});if(t){r.stand(t,2.3,4.75,95,'stand-walk-phone','shopper');r.stand(t,3.9,4.25,95,'stand-walk','customer');}void d;
 },
 'cafe-terrace':r=>{
  // 매장 앞 — 유리문이 있는 매장 전면과 차례를 기다리는 손님
  const {w,d}=r;r.zone('front');const f=r.f('shop-front',w/2+.3,.3);if(f)r.stand(f,4.3,1.3,350,'stand-greet','waiter');
  r.zone('wait');const b=r.f('bench-upholstered',1.75,1.55,0);r.sit(b,'sit-phone','customer',{dx:-.45});r.sit(b,'sit-talk','shopper',{dx:.4});if(b)r.stand(b,.45,1.75,20,'stand-phone','student');
  const s=r.post(['outsign'],5.75,2.35,0,{zone:'sign'});if(s)r.front(s,'stand-look','customer',{dist:.95});
  r.zone('b');const t=r.table('table-cafe-round',1.8,3.95,'outdoor-bistro',{e:1,west:1});r.prop('cup-mug',t.table,.1,-.1);r.sit(t.w[0],'sit-drink','office');r.sit(t.e[0],'sit-talk','customer');r.zone('a');const a=r.table('table-cafe-round',5.35,4.55,'outdoor-bistro',{e:1,west:1});r.prop('cup-paper',a.table,.1,.1);r.sit(a.w[0],'sit-laptop','student');
  r.zone('plant');r.f('flower-planter',1.2,5.35,0,{quiet:true});void d;
 },
 'gate-plaza':r=>{
  // 매표 창구와 입장 줄을 나눈다 — 왼쪽에서 표를 사고 오른쪽 게이트로 들어간다
  const {w,d}=r;r.zone('booth');r.f('booth-back',1.4,.2);const c=r.f('desk-reception-small',1.4,1.6);if(c){r.stand(c,1.05,.95,0,'stand-touch-low','parkcrew');r.stand(c,1.85,.95,0,'stand-greet','parkcrew');r.front(c,'stand-pay','customer',{tx:-.25});r.stand(c,1.95,2.85,185,'stand-phone','shopper');}r.f('booth-canopy',1.4,.74,0,{mount:'ceiling',e:2.25,quiet:true});
  r.zone('gate');const g=r.f('turnstile-gate',5.1,1.75);if(r.has('outled')){const arch=r.f('gate-arch',4.94,.55);r.mountOn(arch,['outled'],{cols:4,rows:1,e:1.99,dz:.05});}else r.f('gate-arch',4.94,.55);
  if(g){r.stand(g,4.65,2.85,180,'stand-phone','student');r.stand(g,5.55,2.95,180,'stand-photo','customer');r.stand(g,4.75,3.9,180,'stand-view','shopper');r.stand(g,w-.45,2.6,215,'stand-greet','parkcrew');}
  if(r.has('kiosk')){r.atLeast('kiosk',2);for(const [i,z]of [3.4,4.5].entries()){r.zone('kiosk-'+i);const k=r.f('kiosk-stand',.42,z,270),m=r.on(k,['kiosk'],0,0);if(m)r.front(m,i?'stand-pay':'stand-touch-high',i?'shopper':'customer');}}
  const ks=r.inRoom().some(o=>o.assetId==='furniture:kiosk-stand'),s=r.has('outsign','signage')?r.post(['outsign','signage'],ks?5.5:1.2,ks?5.35:4.5,0,{zone:'sign'}):null;if(s&&!ks)r.front(s,'stand-look','customer',{dist:.75,tx:.3});r.zone('walk');if(c)r.stand(c,3.3,ks?3.75:4.1,170,'stand-walk','customer',{zone:'walk'});void d;
 },
 'stadium-board':r=>{
  // 외야 전광판과 리본보드 — 관중은 줄 맞춘 좌석에 빽빽하다
  const {w,d}=r;r.zone('board');const back=r.room.height>4,f=r.f(back?'facade-tower':'facade-wall',w/2,.2),ribbon=r.has('led');if(!ribbon)r.atLeast('outled',back?24:16);const main=r.mountOn(f,['outled'],{cols:8,rows:2,e:back?2.05:.7,dz:.13});if(ribbon)r.mountOn(f,['led'],{cols:6,rows:1,e:back?1.35:.12,dz:.13});else if(back)r.mountOn(f,['outled'],{cols:8,rows:1,e:.95,dz:.13});
  r.zone('field');const turf=r.f('field-turf',w/2,1.35);if(f)for(const [x,z,rot,p]of [[1.7,1.3,265,'stand-walk'],[3.5,1.55,120,'stand-cheer'],[5.2,1.25,95,'stand-walk']])r.stand(f,x,z,rot,p,'athlete',{zone:'field',device:false});void turf;
  r.zone('seats');for(const x of [1.15,2.75,4.35,5.9])r.f('queue-rail',x-.15,2.33,0);
  const s=[3.05,3.85,4.65].flatMap(z=>[.55,1.12,1.69,2.26,4.55,5.12,5.69,6.26].map(x=>r.watch(r.f('stadium-seat',x,z,180),main))).filter(Boolean);
  [[0,'sit-cheer','student'],[1,'sit-cheer'],[2,'sit-snack','student'],[3,'sit-phone-row'],[4,'sit-view','shopper'],[6,'sit-cheer'],[7,'sit-drink','student'],[8,'sit-view'],[10,'sit-cheer','student'],[11,'sit-snack'],[13,'sit-phone-row','customer'],[14,'sit-cheer','shopper'],[16,'sit-view','senior'],[17,'sit-cheer','student'],[19,'sit-drink'],[21,'sit-view','student'],[22,'sit-cheer'],[23,'sit-snack','shopper']].forEach(([i,pose,role='customer'])=>{if(s[i])r.sit(s[i],pose,role,{uses:main&&/view|cheer/.test(pose)?[main.id]:[]});});
  if(s[3])r.act({t:'at',host:s[3].id,x:3.4,z:3.6,rotation:180,pose:'stand-photo',role:'student',zone:'seats'});if(s[19])r.act({t:'at',host:s[19].id,x:3.4,z:4.5,rotation:180,pose:'stand-cheer',role:'customer',zone:'seats'});void d;
 },
 park:r=>{
  // 공원 · 탐방로 — 흙길을 따라 걷는 사람과 안내판, 나무 아래 벤치와 돗자리
  const {w,d}=r;r.zone('tree-a');r.f('tree-flush',.95,.95);r.zone('tree-b');r.f('tree-flush',w-.95,1.0);r.zone('bench');const b=r.f('park-bench',3.4,1.0);r.sit(b,'sit-phone','customer',{dx:-.45});r.sit(b,'sit-earbuds','shopper',{dx:.45});
  r.zone('mat');const m=r.f('rug-picnic',1.75,2.75);r.floor(m,1.5,2.7,40,'floor-tablet','customer',{scale:.95});r.floor(m,2.2,2.9,320,'floor-play','student',{scale:.72});
  r.zone('trail');const t=r.f('trail-path',w/2,4.55);r.zone('sign');const s=r.f('trail-sign',1.2,3.75);if(s){r.stand(s,1.45,4.45,185,'stand-photo','student',{zone:'walk'});r.stand(s,2.6,4.6,95,'stand-walk','customer',{zone:'walk'});r.stand(s,4.5,4.7,265,'stand-walk-phone','shopper',{zone:'walk'});}
  r.zone('bike');r.f('bike-rack',5.8,2.95,90,{quiet:true});void t;void d;
 },
 'school-route':r=>{
  // 등하굣길 — 횡단보도와 교문, 보행 지도
  const {w,d}=r;r.zone('gate');const g=r.f('school-gate',w/2,.55);if(g){r.stand(g,3.1,1.55,180,'stand-walk','student',{scale:.88});r.stand(g,3.85,1.75,185,'stand-talk','student',{scale:.9});}
  r.zone('cross');r.f('crosswalk',w/2,3.2);r.zone('guard');const c=r.f('safety-cone',.7,1.8);if(c)r.stand(c,1.3,1.75,20,'stand-greet','security');r.f('safety-cone',6.1,1.8);if(c){r.stand(c,2.2,3.1,95,'stand-walk','student',{scale:.9,zone:'cross'});r.stand(c,3.15,3.4,95,'stand-watch','student',{scale:.86,zone:'cross'});}
  r.zone('bench');const b=r.f('park-bench',5.3,5.35,180);r.sit(b,'sit-phone','customer',{dx:-.45});r.sit(b,'sit-earbuds','student',{dx:.45,scale:.92});r.zone('tree-a');r.f('tree-flush',.75,.95,0,{quiet:true});r.zone('tree-b');r.f('tree-flush',w-.75,.95,0,{quiet:true});void d;
 },
 'sports-field':r=>{
  // 골프 연습장 — 타석 셋, 타석 사이는 스윙이 닿지 않게 벌린다
  const {w,d}=r;r.zone('tee-a');const a=r.f('golf-mat',1.3,1.9);r.f('golf-bag',.35,3.0);if(a)r.stand(a,1.3,1.85,180,'stand-swing','customer');r.zone('tee-b');const b=r.f('golf-mat',3.4,1.9);if(b)r.stand(b,3.4,1.95,190,'stand-watch','customer');r.f('golf-bag',2.45,3.0);r.zone('tee-c');const c=r.f('golf-mat',5.5,1.9);if(c)r.stand(c,5.5,1.85,180,'stand-swing','shopper');
  r.zone('coach');const t=r.f('golf-ball-basket',4.45,3.3);if(t)r.stand(t,3.75,3.45,215,'stand-tablet','trainer');r.zone('bench');const s=r.f('park-bench',1.75,4.75,180);r.sit(s,'sit-phone','customer',{dx:-.45});r.sit(s,'sit-drink','student',{dx:.45});const s2=(r.zone('bench-b'),r.f('park-bench',5.2,4.75,180));r.sit(s2,'sit-view','senior',{dx:.3});void w;void d;
 },
};
