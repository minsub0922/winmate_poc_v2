// 먹고 마시는 곳 — 홀 · 레스토랑 · 바 · 푸드코트 · 조식당 · 룸 · 급식
import {kitchenRun,serve,wallSpeaker} from './blocks.js';

/** 식탁의 주문 태블릿 — 테이블마다 한 대 */
const order=(r,t,dx=0,dz=0)=>t&&r.on(t,['tablet'],dx,dz,{quiet:true});
/** 급식 · 구내식당을 쓰는 사람 — 초 · 중 · 고는 어린이 몸으로 */
const diners=r=>({ED:/급식/.test(r.room.name||'')?['child']:['student'],MD:['doctor','clerk','caregiver'],MF:['crew'],PB:['clerk','customer','office'],MI:['soldier']}[r.industry]||['office']);
/** 자리에 앉아 먹는 사람들 — list: [의자, 자세, 직종] */
function eaters(r,t,list,{food=true}={}){
 for(const [chair,pose,role='customer',o={}]of list){if(!chair)continue;if(food)serve(r,t.table,chair,pose==='sit-drink'?'cup-water':'food-plated-meal');r.sit(chair,pose,role,role==='child'?{scale:.8,...o}:o);}
}
/** 화면이 걸린 벽 — 있는 것만 */
const menu=(r,from,to,o={})=>r.row(['signage','tv','epaper','videowall'],'back',from,to,{y:1.62,space:.3,max:3,...o});

export const DINING_PLANS={
 'cafe-hall':r=>{
  const {w,d}=r;r.zone('screens');const s=menu(r,3.0,6.0)[0];wallSpeaker(r);
  r.zone('booth');const b=r.f('sofa-booth',.34,1.85,270),t=r.f('table-cafe-two',1.2,1.85);r.face(b,t,'dine');const c=r.face(r.f('cafe-bentwood',1.94,1.85,90),t,'dine');
  order(r,t,-.1,-.22);r.prop('cup-espresso',t,.05,.15);r.prop('cup-mug',t,.12,-.12);r.sit(b,'sit-phone','customer');r.sit(c,'sit-talk','customer');
  r.zone('two');const two=r.table('table-cafe-two',4.6,1.5,'cafe-bentwood',{e:1,west:1});r.prop('cup-mug',two.table,.22,.22);r.sit(two.w[0],'sit-laptop','office');r.on(two.table,['laptop'],-.05,0,{state:'open',rot:270,quiet:true});
  r.zone('four');const four=r.table('table-dining-four',5.2,3.75,'cafe-bentwood',{n:2,s:2});order(r,four.table,0,0);
  if(/객석|식음/.test(r.room.name||''))eaters(r,four,[[four.n[0],'sit-eat','customer'],[four.n[1],'sit-talk','student'],[four.s[1],'sit-eat','student']]); // 패스트푸드 객석
  else{
   for(const [i,cup]of ['cup-mug','cup-espresso','cup-mug'].entries())serve(r,four.table,four.chairs[i],cup);
   r.sit(four.n[0],'sit-drink','customer');r.sit(four.n[1],'sit-talk','student');r.sit(four.s[1],'sit-phone','student');
  }
  r.zone('window');const f=r.table('table-cafe-two',1.45,4.35,'cafe-metal',{e:1,west:1});order(r,f.table,.05,-.15);r.prop('cup-paper',f.table,-.1,.12);r.sit(f.w[0],f.table&&r.inRoom().some(o=>o.supportId===f.table.id&&r.assets[o.assetId].kind==='tablet')?'sit-tablet':'sit-earbuds','student');
  r.stand(four.table,3.9,3.3,285,'stand-tray',/객석|식음/.test(r.room.name||'')?'customer':'barista');void s;void w;void d;
 },
 restaurant:r=>{
  const {w,d}=r;r.zone('screens');menu(r,3.4,6.0,{max:2});wallSpeaker(r);
  r.zone('a');const a=r.table('table-dining-four',1.75,2.0,'dining-upholstered',{n:2,s:2});order(r,a.table,0,0);
  eaters(r,a,[[a.n[0],'sit-eat'],[a.n[1],'sit-talk'],[a.s[0],'sit-drink','shopper']]);
  r.stand(a.table,2.95,2.25,100,'stand-tablet','waiter');
  r.zone('b');const b=r.table('table-cafe-round',4.95,1.55,'dining-upholstered',{e:1,west:1});r.prop('glass-wine',b.table,-.15,.1);r.prop('glass-wine',b.table,.15,-.1);order(r,b.table,0,.15);
  r.sit(b.w[0],'sit-talk','customer');r.sit(b.e[0],'sit-drink','shopper');
  r.zone('c');const c=r.table('table-dining-four',5.15,3.85,'dining-upholstered',{n:2,s:2});order(r,c.table,0,0);
  eaters(r,c,[[c.n[0],'sit-eat','office'],[c.s[0],'sit-phone','office'],[c.s[1],'sit-eat','customer']]);
  r.zone('serve');const cart=r.f('service-trolley',.6,4.7,0);if(cart)r.stand(cart,1.35,4.65,70,'stand-tray','waiter');void w;void d;
 },
 'pub-bar':r=>{
  const {w,d}=r;r.zone('bar');const small=r.has('oven')||r.has('microwave'),l=r.line('back',.12,['bottle-shelf',{p:'fridge'},{p:'dishwasher'},...(small?[{f:'worktop-90',as:'top'}]:[])]);r.on(l.names.top,['oven','microwave'],0,.02);
  const bar=r.f('bar-counter',1.75,1.95),stools=[.75,1.45,2.15,2.85].map(x=>r.face(r.f('bar-backrest',x,2.72,180),bar,'dine'));
  r.stand(bar,1.55,1.18,0,'stand-both-mid','waiter');r.sit(stools[0],'sit-drink','customer');r.sit(stools[1],'sit-talk','office');r.sit(stools[3],'sit-phone','shopper');
  r.zone('screens');const s=r.row(['tv','signage'],'back',Math.max(4.2,l.end+.35),w-.6,{y:1.6,max:2})[0];wallSpeaker(r);
  r.zone('high');const h=r.table('table-bar-high',5.2,3.35,'bar-pedestal',{n:2,s:2,pitch:.72,gap:.12});r.prop('glass-wine',h.table,.35,.05);r.prop('cup-tumbler',h.table,-.3,-.08);
  r.sit(h.s[0],'sit-view','customer',{uses:s?[s.id]:[]});r.sit(h.s[1],'sit-drink','customer',{uses:s?[s.id]:[]});r.sit(h.n[0],'sit-talk','office');
  r.zone('booth');const b=r.f('sofa-booth',1.35,d-.36,180,{quiet:true});if(b){r.face(b,r.f('table-cafe-two',1.35,d-1.16,0,{quiet:true}),'dine');r.sit(b,'sit-phone','customer',{dx:.4});}
 },
 'food-court':r=>{
  const {w,d}=r;r.zone('stall');const l=r.line('back',.1,[{p:'fridge'},{f:'sink-steel',as:'sink'},{p:'dishwasher'},...(r.has('oven')?[{f:'steel-bench-90',as:'top'}]:[]),{f:'range-steel',as:'range'}]);if(l.names.range)r.f('hood-steel',r.local(l.names.range).x,.45,0,{mount:'wall',e:1.78,quiet:true});r.row(['signage','tv','epaper'],'back',l.end+.25,w-.05,{y:1.7,max:1});r.wall(['tv','signage'],'left',3.4,{y:1.65});
  const c=r.f('counter',1.55,2.05),c2=r.f('counter',4.35,2.05);r.on(c,['monitor','tablet'],-.75,-.05,{rot:180,quiet:true});r.prop('tray-rect',c,.1,.08);r.prop('food-plated-meal',c2,-.3,.05);r.prop('tray-rect',c2,.4,.08);
  r.stand(c,1.5,1.35,0,'stand-tray','waiter');if(l.names.range)r.front(l.names.range,'stand-cook','chef');r.front(c,'stand-meal','customer',{tx:.35,dist:.35,turn:0});r.front(c2,'stand-pay','shopper',{tx:-.2});
  r.zone('a');const a=r.table('table-dining-four',1.45,4.5,'cafe-metal',{n:2,s:2});eaters(r,a,[[a.n[0],'sit-eat','student'],[a.n[1],'sit-phone','student'],[a.s[1],'sit-eat','customer']]);
  r.zone('b');const b=r.table('table-dining-four',5.35,4.5,'cafe-metal',{n:2,s:2});eaters(r,b,[[b.n[1],'sit-talk','shopper'],[b.s[0],'sit-eat','customer'],[b.s[1],'sit-drink','customer']]);void d;
 },
 'breakfast-buffet':r=>{
  const {w,d}=r;r.zone('back');const l=r.line('back',.1,[{p:'fridge'},{p:'dishwasher'},...(r.has('oven')?[{f:'worktop-120',as:'top'}]:[{f:'worktop-90',as:'top'}])]);const oven=r.on(l.names.top,['oven'],-.1,.02);
  if(oven)r.front(oven,'stand-touch-mid','chef');menu(r,Math.max(3.3,l.end+.4),w-.3,{max:2});
  r.zone('buffet');const b=r.f('buffet-table',1.7,2.2),b2=r.f('buffet-table',4.95,1.65);r.front(b,'stand-meal','customer',{tx:-.55,dist:.36,turn:0});r.front(b,'stand-meal','shopper',{tx:.35,dist:.36,turn:0});if(b2)r.front(b2,'stand-meal','office',{tx:.3,dist:.36,turn:0});
  r.zone('a');const a=r.table('table-cafe-two',1.35,4.65,'dining-upholstered',{e:1,west:1});eaters(r,a,[[a.w[0],'sit-eat','customer'],[a.e[0],'sit-phone','customer']]);
  r.zone('c');const c=r.table('table-dining-four',5.3,4.55,'dining-upholstered',{n:2,s:2});eaters(r,c,[[c.n[0],'sit-eat','office'],[c.s[0],'sit-tablet-lap','office'],[c.s[1],'sit-drink','customer']]);void d;
 },
 'private-dining':r=>{
  const {w,d}=r;r.zone('screens');const s=r.row(['tv','signage'],'back',1.6,5.2,{y:1.6,max:1})[0];
  r.zone('table');r.f('rug-dining',w/2,3.3);const t=r.table('table-family-six',w/2,3.3,'dining-upholstered',{n:3,s:3,pitch:.62});
  eaters(r,t,[[t.n[0],'sit-eat','office'],[t.n[2],'sit-talk','office'],[t.s[0],'sit-drink','banker'],[t.s[2],'sit-phone','office']]);r.prop('glass-wine',t.table,-.2,0);r.prop('glass-wine',t.table,.25,.04);
  r.stand(t.table,5.05,3.45,95,'stand-tray','waiter');r.zone('side');r.f('cabinet-hotel',.26,3.0,270);r.zone('coat');r.f('coat-stand-worn',.42,.42);void s;void d;
 },
 fellowship:r=>{
  const k=kitchenRun(r,{to:4.6}),{w,d}=r;if(k.water)r.front(k.water,'stand-fill','customer');else if(k.fridges[0])r.front(k.fridges[0],'stand-door','customer');
  // 교회 친교실 — 벽의 십자가와 소식 게시판이 어디인지 알려 준다
  r.zone('cross');r.pin('wall-cross','left',2.2,.95);r.pin('notice-board','left',4.0,1.0,{quiet:true});
  r.zone('a');const a=r.table('table-family-six',1.75,3.65,'folding-event',{n:3,s:3,pitch:.6});eaters(r,a,[[a.n[0],'sit-eat','customer'],[a.n[2],'sit-talk','customer'],[a.s[0],'sit-eat','shopper'],[a.s[2],'sit-phone','student']]);
  r.zone('b');const b=r.table('table-family-six',5.1,3.65,'folding-event',{n:3,s:3,pitch:.6});eaters(r,b,[[b.n[1],'sit-eat','student'],[b.s[0],'sit-drink','customer'],[b.s[1],'sit-talk','customer']]);
  r.stand(b.table,3.75,3.35,285,'stand-tray','customer');void w;void d;
 },
 'care-dining':r=>{
  // 식사 · 프로그램 — 어르신은 흰머리이고, 소파는 화면을 본다
  const {w,d}=r,play=/프로그램/.test(r.room.name||''),big=/공용 식당/.test(r.room.name||'');if(r.has('fridge','dishwasher'))r.zone('back').line('back',.1,[{p:'fridge'},{f:'worktop-sink',as:'sink'},{p:'dishwasher'}]);
  r.zone('screens');const back=r.inRoom().some(o=>o.zone==='back'),s=r.row(['tv','signage'],'back',back?3.4:1.6,w-.6,{y:1.55,space:.6,max:2})[0];
  r.zone('a');const a=r.table('table-dining-four',1.75,2.85,'care-highback',play?{s:2,gap:.1,pitch:.72}:{n:2,s:1,gap:.1,pitch:.72}),an=play?a.s:a.n;r.pin('hand-rail','left',play?3.9:big?1.9:3.6,.8,{quiet:true});order(r,a.table,0,0); // 프로그램 시간에는 모두 앞의 진행자를 본다
  eaters(r,a,[[an[0],play?'sit-tablet':'sit-eat','senior'],[an[1],play?'sit-listen':'sit-drink','senior'],...(big?[[a.s[0],'sit-eat','senior']]:[])],{food:!play});r.stand(a.table,.75,2.35,285,play?'stand-tablet-show':'stand-examine','caregiver');
  r.zone('b');const b=r.table('table-dining-four',play?4.7:5.0,play?2.95:3.35,'care-highback',play?{s:2,gap:.1,pitch:.72}:{n:2,gap:.1,pitch:.72}),wc=r.face(r.f('wheelchair-manual',play?6.15:5.0,play?3.0:4.4,play?90:180),b.table,'dine');order(r,b.table,0,0);
  if(play){r.sit(b.s[0],'sit-raise','senior');r.sit(b.s[1],'sit-cheer','senior');r.sit(wc,'sit-listen','senior');if(s)r.stand(s,Math.max(2.9,r.local(s).x-1.05),1.35,340,'stand-stretch','caregiver',{uses:[s.id]});}
  else{eaters(r,b,[[b.n[1],'sit-eat','senior'],[wc,'sit-eat','senior'],...(big?[[b.n[0],'sit-talk','senior']]:[])]);r.stand(b.table,3.95,3.6,280,'stand-tablet','caregiver');}
  if(big){r.zone('c');const c=r.table('table-cafe-two',1.3,4.9,'care-highback',{e:1,west:1,gap:.1});eaters(r,c,[[c.w[0],'sit-eat','senior'],[c.e[0],'sit-phone','senior']]);}
  else{r.zone('sofa');const so=r.watch(r.f('sofa-care',1.6,d-.5,180,{quiet:true}),s);if(so){r.sit(so,'lounge-view','senior',{dx:-.35,uses:s?[s.id]:[]});r.sit(so,'lounge-phone','customer',{dx:.4});}}
 },
 canteen:r=>{
  // 배식 줄과 식탁 사이는 1m 이상 비운다
  const {w,d}=r,who=diners(r),pick=i=>who[i%who.length];r.zone('kitchen');const l=r.line('back',.1,[{p:'fridge'},{f:'sink-steel',as:'sink'},{p:'dishwasher'},...(r.has('oven')||r.has('microwave')?[{f:'steel-bench-90',as:'top'}]:[])]);r.on(l.names.top,['oven','microwave'],0,.02);
  const wash=r.has('washer');if(wash){r.zone('laundry');const m=r.p('washer',w-.42,.46,0);r.f('partition-acoustic',w-1.25,.75,90,{quiet:true});if(m)r.front(m,'squat-load',pick(0));}
  r.zone('screens');menu(r,Math.max(l.end+.2,3.6),w-(wash?2.55:.15),{max:2,space:.12}); // 세탁 코너의 칸막이가 화면을 가리지 않는 데까지만
  r.zone('serving');const s=r.f('serving-line',1.95,2.0);r.stand(s,1.15,1.2,0,'stand-both-mid','chef');r.stand(s,2.65,1.2,0,'stand-both-mid','chef');
  [.85,1.85,2.8].forEach((x,i)=>r.stand(s,x,2.85,180,'stand-meal',pick(i),pick(i)==='child'?{scale:.8}:{}));
  r.zone('a');const a=r.table('table-family-six',1.45,4.7,'training-stack',{rotation:90,e:2,west:2,gap:.08});eaters(r,a,[[a.w[0],'sit-eat',pick(0)],[a.w[1],'sit-talk',pick(1)],[a.e[1],'sit-phone',pick(2)]]);
  r.zone('b');const b=wash?r.table('table-dining-four',4.85,2.95,'training-stack',{n:2,s:2,pitch:.62}):r.table('table-family-six',5.3,2.45,'training-stack',{n:3,s:3,pitch:.6});eaters(r,b,[[b.n[0],'sit-eat',pick(1)],[b.n.at(-1),'sit-phone',pick(2)],[b.s[0],'sit-eat',pick(0)],[b.s.at(-1),'sit-drink',pick(1)]]);
  r.zone('c');const c=r.table('table-dining-four',5.42,5.05,'training-stack',{e:1,west:1});eaters(r,c,[[c.w[0],'sit-eat',pick(0)],[c.e[0],'sit-talk',pick(2)]]);r.zone('tray');r.f('tray-return',.3,3.35,270,{quiet:true});void d;
 },
};
