// 여러 공간이 함께 쓰는 묶음 — 주방 줄 · 업무 책상 열 · 소파 세트 · 카운터
const hash=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
/** 같은 성격의 공간이라도 공간마다 조금씩 다르게 — 공간 id 로 고른다 */
export const pick=(r,list,salt='')=>list[hash(r.room.id+salt)%list.length];
export const SCREENS=['ledwall','board','tv','signage','videowall','led','epaper','winsign','spatial'];
/** 앉은 사람 앞 상판에 소품 하나 */
export function serve(r,table,chair,name='food-plated-meal'){
 if(!table||!chair)return null;
 const t=r.local(table),c=r.local(chair),a=r.assets[table.assetId].size,rot=(table.rotation||0)*Math.PI/180;
 const dx=c.x-t.x,dz=c.z-t.z,lx=dx*Math.cos(rot)+dz*Math.sin(rot),lz=-dx*Math.sin(rot)+dz*Math.cos(rot);
 const along=Math.abs(lz)/a[2]>=Math.abs(lx)/a[0],in2=(v,half)=>Math.max(-half,Math.min(half,v));
 const set=along?r.prop(name,table,in2(lx,a[0]/2-.2),Math.sign(lz)*(a[2]/2-.2)):r.prop(name,table,Math.sign(lx)*(a[0]/2-.2),in2(lz,a[2]/2-.2));
 if(set)r.served.push({id:set.id,seat:chair.id}); // 그 사람이 핵심 인물에서 빠지면 차린 것도 치운다(scene.js)
 return set;
}
/** 뒷벽 주방 — 냉장고 · 싱크 · 식기세척기 · 조리대(후드가 있으면) · 소형 가전 작업대를 한 줄로. 길면 냉장고는 왼쪽 벽으로 */
export function kitchenRun(r,{from=.05,to=r.w-.05,steel=false,upper=!steel,zone='kitchen'}={}){
 r.zone(zone);
 const small=['oven','microwave','water'].filter(f=>r.has(f)),hood=r.has('induction')&&r.has('hood'),sinkName=steel?'sink-steel':'worktop-sink';
 const cold=[...Array.from({length:Math.min(3,r.count('fridge'))},()=>({p:'fridge'})),...(r.has('minifridge')?[{p:'minifridge'}]:[])];
 const range=steel&&!hood; // 인덕션 · 후드가 없는 업소 주방은 화구대와 배기 후드를 둔다
 const run=[{f:sinkName,as:'sink'},...(r.has('dishwasher')?[{p:'dishwasher'}]:[]),...(range?[{f:'range-steel',as:'range'}]:[]),...(hood?[{f:steel?'prep-steel':'worktop-120',as:'cook'}]:[]),...(small.length?[{f:(steel?'steel-bench-':'worktop-')+(small.length>1?'120':'90'),as:'small'}]:[])];
 const width=item=>item.p?r.entryOf(item.p).asset.size[0]:r.size(item.f)[0],sum=list=>list.reduce((n,i)=>n+width(i)+.012,0);
 const side=sum([...cold,...run])>to-from,free=to-from-sum(side?run:[...cold,...run]);
 // 가정 주방은 남는 벽을 작업대로 이어 붙박이 주방답게 채운다
 if(upper&&free>.62)run.push({f:free>1.82?'worktop-180':free>1.22?'worktop-120':free>.92?'worktop-90':'worktop-60',as:'extra'});
 // 냉장고를 왼쪽 벽에 세우면 모퉁이의 싱크를 가리지 않게 줄을 오른쪽으로 민다
 const start=side&&sum(run)<=to-.82?Math.max(from,.82):from,left=side?r.line('left',.74,cold):null,line=r.line('back',start,side?run:[...cold,...run]),names={...line.names,...(left?.names||{})},fridges=[...(left?.items||[]),...line.items].filter(o=>/fridge/.test(r.assets[o.assetId].kind));
 const out={...names,fridges,line,left,cooktop:null};
 if(names.cook){const twin=steel&&r.count('induction')>1;out.cooktop=r.on(names.cook,['induction'],twin?-.45:0,.02);if(twin)r.on(names.cook,['induction'],.45,.02,{quiet:true});r.wall(['hood'],'back',r.local(names.cook).x,{e:1.5,zone});}
 if(names.small){const n=small.length,at=n>2?[-.29,.2,.47]:n>1?[-.28,.3]:[0];small.forEach((f,i)=>{out[f]=r.on(names.small,[f],at[i],.02);});}
 if(names.range){const c=r.local(names.range);r.f('hood-steel',c.x,.45,0,{mount:'wall',e:1.78,quiet:true,zone});}
 if(names.extra){r.prop('teapot-manual',names.extra,.1,.05);r.prop('dish-dinner',names.extra,-.15,.05);}
 if(upper)for(const key of ['sink','small','extra'])if(names[key]){const c=r.local(names[key]);r.f('wall-cabinet',c.x,.18,0,{mount:'wall',e:1.52,quiet:true,zone});}
 return out;
}
/** 거실형 좌석 — 뒷벽 화면을 보는 소파와 낮은 테이블. cx 는 화면 가운데 */
export function sofaGroup(r,cx,z,{sofa='sofa-three',table='coffeetable',rug='rug-wool',gap=.42}={}){
 const s=r.f(sofa,cx,z,180),depth=r.size(sofa)[2],t=r.f(table,cx,z-depth/2-gap-r.size(table)[2]/2);
 if(rug)r.f(rug,cx,z-depth/2-gap-.2,0,{quiet:true});
 return {sofa:s,table:t};
}
/** 배경 음악 스피커 — 무대가 아닌 곳에서는 스탠드로 세우지 않고 벽 모서리 위에 단다 */
export function wallSpeaker(r,at=r.w-.4){
 if(!r.has('speaker'))return null;r.zone('sound');
 // 벽에서 깊이 튀어나온 스피커는 그림에서 왼쪽으로 비껴 보인다 — 그만큼 화면과 띄운다
 const [sw,,sd]=r.entryOf('speaker').asset.size,lean=sd*.84+.12,walls=r.inRoom().filter(o=>o.mount==='wall'&&!(o.rotation||0)).map(o=>r.box(o));
 const clear=x=>x>sw/2+.1&&x<r.w-sw/2-.05&&!walls.some(b=>b.x1-r.room.x>x-sw/2-lean&&b.x0-r.room.x<x+sw/2+.12);
 for(const x of [at,.4,at-.7,at-1.4,1.1])if(clear(x)){const s=r.wall(['speaker'],'back',x,{y:2.0,gap:.04,quiet:true});if(s)return s;}
 return r.wall(['speaker'],'left',.45,{y:2.0,gap:.04,quiet:true})||r.wall(['speaker'],'back',at,{y:2.0,gap:.04});
}
/** 화면 하나를 뒷벽에 — 콘솔이 있으면 그 위에 */
export function tvWall(r,cx,families=['tv','signage','movingscreen'],{console='tv-console',y=1.42}={}){
 const c=console?r.f(console,cx,r.size(console)[2]/2+.02):null,screen=r.wall(families,'back',cx,{y});return {console:c,screen};
}
/**
 * 업무 책상 — rows: 모두 뒷벽 화면을 본다 · island: 마주 보는 두 줄. 자리마다 모니터.
 * 좌석 수를 주면(사용자가 정한 수) 그만큼 열과 행을 늘린다.
 */
export function workDesks(r,{seats=6,mode='rows',desk='desk-office',chair='office-mesh',z0=1.3,x0,cols,pitch=2.15,gapX=.3,zone='desks',activity='work'}={}){
 r.zone(zone);
 const [dw,,dd]=r.size(desk),want=r.capacity||seats,fit=Math.max(1,Math.floor((r.w-.5+gapX)/(dw+gapX))),n=Math.min(cols||fit,fit,want),sets=[];
 if(mode==='island'&&want<=n*2){
  const back=Math.ceil(want/2),cz=z0,width=back*dw,start=(x0??(r.w-width)/2)+dw/2;
  for(let i=0;i<back;i++)sets.push(r.desk(desk,start+i*dw,cz-dd/2-.006,chair,'front'));
  for(let i=0;i<want-back;i++)sets.push(r.desk(desk,start+i*dw,cz+dd/2+.006,chair,'back'));
 }else{
  const rows=Math.ceil(want/n),width=n*dw+(n-1)*gapX,start=(x0??(r.w-width)/2)+dw/2;
  for(let i=0;i<want;i++)sets.push(r.desk(desk,start+(i%n)*(dw+gapX),z0+Math.floor(i/n)*Math.min(pitch,rows>1?(r.d-z0-1.45)/(rows-1):pitch),chair,'back',{activity}));
 }
 const ready=sets.filter(s=>s?.desk&&s.chair);
 for(const s of ready)s.monitor=r.screen(s,['monitor']);
 return ready;
}
/** 복합기 — 서서 쓰는 바닥형은 바닥에, 탁상형은 낮은 수납장 위에 놓는다(작은 프린터가 바닥에 놓이지 않게) */
export function printer(r,x,z,rot=0){
 const e=r.entryOf('printer');if(!e)return null;
 return e.asset.size[1]>=.75?r.p('printer',x,z,rot):r.on(r.f('worktop-60',x,z,rot),['printer'],0,0);
}
/** 벽 가득한 현황판 — 비디오월 · LED 가 없고 사이니지뿐이면 같은 제품을 이어 한 면으로 만든다 */
export function videoWall(r,at,{cols=3,rows=2,y=1.62,side='back'}={}){
 const f=['videowall','led','signage'].find(f=>r.has(f));if(!f)return null;
 if(f==='signage')r.atLeast('signage',cols*rows);return r.tile([f],side,at,cols,rows,{y});
}
/** 관리 책상 하나 — 그 방에 모니터가 없으면 자기 노트북으로 일한다 */
export function dutyDesk(r,x,z,{role='operator',dir='back',pose='sit-type',zone='duty',desk='desk-office'}={}){
 r.zone(zone);const s=r.desk(desk,x,z,'office-mesh',dir);if(!s?.chair)return null;
 const m=r.screen(s,['monitor','allinone']);r.prop('paper-tray',s.desk,.5,.05);r.sit(s.chair,m?pose:'sit-laptop',role,{uses:m?[m.id]:[]});return s;
}
/** 유리 진열장이 있는 음료 · 디저트 카운터 — 메뉴판 자리는 뒷벽에 낮은 작업대를 두어 비워 둔다 */
export function cafeCounter(r,x,{staff='barista',helper='barista',width='counter',cakes=true,back=['worktop-sink','worktop-120'],zone='counter'}={}){
 r.zone(zone);const [cw]=r.size(width),line=r.line('back',x-cw/2+.05,back),low=line.items.at(-1),half=low?r.assets[low.assetId].size[0]/2:.6;r.prop('coffee-machine',low,-half+.34,-.02);r.prop('cup-paper',low,half-.42,.05);r.prop('cup-mug',low,half-.18,.08);
 const c=r.f(width,x,2.05),cake=cakes?r.f('cake-case',x+cw/2+.74,2.08):null;
 r.on(c,['monitor','allinone','tablet'],-.75,-.05,{rot:180,quiet:true});r.prop('tray-rect',c,.35,.1);r.prop('cup-paper',c,.05,.18);
 r.stand(c,x-.7,1.28,0,'stand-touch-low',staff);if(helper)r.stand(c,x+.65,1.28,0,'stand-tray',helper);return {counter:c,cake,line};
}
/** 뒷벽 화면을 가리키며 말하는 사람 — 화면 왼쪽에 서서 방 쪽을 보고, 팔은 화면으로 뻗는다 */
export const POINT=320;
export function pointAt(r,screen,role,{pose='stand-point',z=1.0,gap=.42,zone}={}){
 if(!screen)return null;const list=r.inRoom().filter(o=>o.id===screen.id||o.facing?.activity==='array'&&o.facing.targetId===screen.id),x=Math.min(...list.map(o=>r.local(o).x-r.assets[o.assetId].size[0]/2))-gap;
 return x>=.4?r.stand(screen,x,z,POINT,pose,role,{uses:[screen.id],...(zone?{zone}:{})}):r.front(screen,pose,role,{tx:.6,dist:.8});
}
