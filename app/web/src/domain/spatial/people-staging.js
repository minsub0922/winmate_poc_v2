// 공간 구성 6 의 사람 연출 — space-plans.js 가 예약한 행동(room.staging)을 실제 사람으로 세운다.
//   서서 쓰는 사람은 제품(또는 카운터)에 딸려 있고, 앉거나 누운 사람은 의자 · 소파 · 침대에 딸려 있다. 옮기면 함께 움직인다.
//   손에 드는 기기는 그 공간에 놓인 같은 제품군의 제품을 먼저 들고, 없으면 개인 기기(held-*)를 든다.
//   다른 묶음의 가구 · 사람과는 SPACING 만큼 떨어진 자리에만 선다.
import {POSES} from './people-poses.js';
import {poseDevice} from './people-acts.js';
import {productFamily} from './product-families.js';
import {bodyCore,partsBounds,peopleObjectError,peopleRenderGroups} from './people-placement-geometry.js';
import {SPACING,groundBox,planGap,standsOnFloor} from './space-compose.js';
const round=n=>Math.round(n*10000)/10000+0,norm=a=>((a%360)+360)%360,rad=a=>a*Math.PI/180;
const turn=([x,z],deg)=>{const t=rad(deg);return [x*Math.cos(t)-z*Math.sin(t),x*Math.sin(t)+z*Math.cos(t)];};
const hash=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
// 화면에서 보는 쪽(기본 시점 방위 40°) — 제품을 가리지 않게 사람을 그 반대쪽으로 비켜 세운다
const VIEW=[Math.sin(rad(40)),Math.cos(rad(40))];
const NEAR={barista:'waiter',baker:'chef',pharmacist:'doctor',dentist:'doctor',caregiver:'nurse',clerk:'office',banker:'office',lecturer:'teacher',presenter:'office',receptionist:'retailer',concierge:'receptionist',
 housekeeper:'laundry',coatkeeper:'retailer',security:'guide',inspector:'worker',electrician:'technician',mechanic:'technician',courier:'worker',coldstore:'worker',designer:'office',performer:'customer',athlete:'customer',trainer:'customer',artist:'teacher',librarian:'teacher',gardener:'worker',cleaner:'housekeeper',researcher:'doctor',patient:'customer',shopper:'customer',student:'customer',office:'customer',worker:'office',guide:'office',retailer:'office',nurse:'office',doctor:'office',teacher:'office',waiter:'retailer',chef:'waiter',laundry:'retailer',technician:'worker',operator:'office',crew:'worker',surgeon:'doctor',cleanroom:'researcher',parkcrew:'guide',soldier:'office',senior:'customer',
 child:'student',parader:'performer',paramedic:'nurse',vet:'doctor',therapist:'trainer',mother:'customer',police:'security',firefighter:'technician',judge:'office',pilot:'office',cabincrew:'receptionist',postman:'courier',itamae:'chef',bride:'customer',groom:'office',mourner:'office',monk:'customer',priest:'lecturer',gamer:'student',swimmer:'customer',lifeguard:'trainer',bather:'customer',martial:'student',caddie:'guide',farmer:'gardener',skier:'customer',croupier:'waiter',driver:'courier',runner:'customer',pupil:'child',ballplayer:'athlete'};
const indexes=new WeakMap();
function actorFor(library,pose,role,seed,used,wanted){
 if(!indexes.has(library.assets))indexes.set(library.assets,new Map(library.assets.filter(a=>a.actorLibrary).map(a=>[a.id,a])));
 const source=indexes.get(library.assets).get('people:act-'+pose);if(!source)return null;
 for(let r=role,i=0;r&&i<6;r=NEAR[r],i++){
  const list=source.actors.filter(a=>a.roleId===r);if(!list.length)continue;
  const look=a=>a.appearance.shirt+a.appearance.hair+a.appearance.skin;if(wanted!=null&&list[wanted])return {source,actor:list[wanted],look}; // 설계가 모습을 고른 사람 — 같은 팀 옷 · 긴 머리의 산모
  const worn=a=>used.get(a.appearance.shirt)||0; // 한 공간에 같은 색 옷이 나란히 서지 않게
  return {source,actor:[...list].sort((a,b)=>(used.get(look(a))||0)-(used.get(look(b))||0)||worn(a)-worn(b)||hash(seed+a.id)-hash(seed+b.id))[0],look};
 }
 return {source,actor:source.actors[0],look:a=>a.id};
}

// 앉는 높이 — 자산에 상판 높이가 없는 벤치 · 스툴
const SEAT={bench:.45,stool:.75,'bar-backrest':.81,'bar-pedestal':.78,'waiting-beam':.456,'waiting-arm-beam':.49,'park-bench':.473,'gym-bench':.43};
const SCREENS=new Set(['tv','signage','board','videowall','led','ledwall','cinema','outsign','outled','winsign','epaper','spatial','movingscreen','projector']);
const COMPUTER=new Set(['laptop','monitor','allinone','desktop','tablet']);
const ALL=new Set([...COMPUTER,'kiosk','phone','printer','water','microwave','oven','induction','mixer','microphone','watch','earbuds','xr']);
const TOPS=new Set(['counter','reception','desk','table','roundtable','island','conference','cabinet']);
// 상판의 기기를 쓰는 자세 → [제품군, 없을 때 꺼내 놓을 개인 기기]
const DESK={'sit-laptop':[COMPUTER,'laptop'],'sit-type':[COMPUTER,'laptop'],'sit-mouse':[COMPUTER,'laptop'],'sit-tablet':[new Set(['tablet']),'tablet-stand'],'stand-touch-low':[COMPUTER,'tablet-stand']};
const LOOKS=/look|view|listen|raise|cheer|snack|talk|drink|clicker|point|stretch|run|cycle|treat/;
export function stageRoom(scene,room,library,assets,{misses}={}){
 const staging=room.staging||[];delete room.staging;
 const inRoom=()=>scene.objects.filter(o=>o.roomId===room.id),byId=id=>scene.objects.find(o=>o.id===id),used=new Map(),crew=[];
 const bodies=()=>inRoom().flatMap(o=>peopleRenderGroups(o,scene,assets).map(g=>({b:partsBounds(bodyCore(g.body),o),zone:g.person.zone,person:g.person})));
 // 다른 묶음과의 거리 — 바닥 가구와 다른 사람
 const apart=(owner,person)=>{
  const group=peopleRenderGroups({...owner,people:[person]},scene,assets)[0],p=partsBounds(bodyCore(group.body),owner),b={x0:p.min[0],x1:p.max[0],z0:p.min[2],z1:p.max[2]};
  for(const o of inRoom()){const a=assets[o.assetId];if(!standsOnFloor(o,a)||o.zone===person.zone||o.id===owner.id||person.uses?.includes(o.id))continue;if(planGap(b,groundBox(o,a))<SPACING.person)return false;}
  for(const other of bodies()){if(other.person===person)continue;const gap=planGap(b,{x0:other.b.min[0],x1:other.b.max[0],z0:other.b.min[2],z1:other.b.max[2]});if(gap<(other.zone===person.zone?.06:SPACING.people))return false;}
  return true;
 };
 let reason='';
 const attach=(owner,person,{space=true}={})=>{
  const previous=owner.people;owner.people=[...(previous||[]),person];
  const error=peopleObjectError(owner,room,scene.objects,assets);reason||=error||'다른 묶음과 너무 가깝습니다.';
  if(error||space&&!apart({...owner,people:previous},person)){if(previous)owner.people=previous;else delete owner.people;return false;}
  return true;
 };
 for(const [index,s]of staging.entries()){
  if(s.tools)scene.objects.push(...s.tools);
  const def=POSES[s.pose],owner=byId(s.host);if(!def||!owner){misses?.push({room:room.name,character:room.character,what:'staging',name:s.pose});continue;}
  const pick=actorFor(library,s.pose,s.role,scene.industry+room.id+index,used,s.look);if(!pick)continue;
  const {source,actor}=pick,host=assets[owner.assetId],scale=s.scale||1,uses=[...new Set(s.uses||[])].filter(byId);
  const person=(mode,offset,rotation,more={})=>({version:2,sourceAssetId:source.id,actorId:actor.id,mode,act:s.pose,zone:s.zone,offset:offset.map(round),rotation:round(norm(rotation)),scale:round(scale),...(uses.length||more.uses?{uses:[...new Set([...(more.uses||[]),...uses])]}:{}),...(more.targetId?{targetId:more.targetId}:{})});
  let placed=null;reason='';const tryAll=(list,options)=>{for(const p of list)if(attach(owner,p,options)){placed=p;return true;}return false;};
  if(s.t==='seat'){
   const seatTop=host.supportSurfaceHeight||SEAT[owner.assetId.slice(10)]||.47,target=byId(owner.facing?.targetId),targetId=target&&owner.facing.activity!=='view'?target.id:undefined;
   if(def.kind==='edge'){const side=s.side||1,x=side*(host.size[0]/2-.2);tryAll([0,.25,-.25].map(z=>person('seat',[x,Math.max(0,seatTop-.495*scale),(s.dz??.3)+z],side>0?270:90)));}
   else{const y=Math.max(0,seatTop-.495*scale),deep=def.kind==='lounge'||host.kind==='sofa'?-.02:0;tryAll([0,.03,-.04,.06,-.08].map(z=>person('seat',[s.dx||0,y,deep+z+(s.dz||0)],s.turn||0,{targetId})),{space:s.space!==false});}
  }else if(s.t==='bed'){
   const L=host.size[2],y=s.y??host.supportSurfaceHeight??.55,z=def.kind==='recline'?-L/2+.6:s.pose==='prone-phone'?0:-(L/2-1.03);
   tryAll([0,.05,-.05].map(dz=>person('bed',[s.dx||0,y+.005,z+dz+(s.dz||0)],0)));
  }else if(s.t==='ride'){
   const run=host.kind==='treadmill',press=/press/.test(owner.assetId);
   tryAll([person('ride',run?[0,.12,.1]:press?[0,0,0]:s.pose==='ride-bars'?[0,.03,0]:[0,0,0],run?180:0)],{space:false});
  }else if(s.t==='floor'||s.t==='at'){
   const [dx,dz]=turn([room.x+s.x-owner.x,room.z+s.z-owner.z],-(owner.rotation||0)),y=s.t==='floor'?(host.kind==='rug'?host.size[1]:0)+.024:(host.kind==='rug'?.01:-(owner.elevation||0))+(s.lift||0); // lift: 벽을 오르는 사람처럼 바닥에서 떠 있는 자리
   const spots=[[0,0],[.1,0],[-.1,0],[0,.1],[0,-.1],[.2,0],[-.2,0],[0,.2],[0,-.2],[.2,.2],[-.2,.2],[.2,-.2],[-.2,-.2]];
   tryAll(spots.map(([ax,az])=>person(s.t==='floor'?'floor':'stand',[dx+ax,y,dz+az],s.rotation-(owner.rotation||0))));
  }else if(s.t==='front'){
   // 손이 제품에 닿는 거리에, 제품을 가리지 않게 비스듬히 선다. 상판 위 제품은 받침 앞에 선다
   const rot=owner.rotation||0,support=byId(owner.supportId),front=host.size[2]/2;
   let edge=front;
   if(support){const [sx,sz]=turn([owner.x-support.x,owner.z-support.z],-(support.rotation||0)),rel=norm(rot-(support.rotation||0)),sa=assets[support.assetId].size;
    edge=rel<45||rel>315?sa[2]/2-sz:rel<135?sx+sa[0]/2:rel<225?sz+sa[2]/2:sa[0]/2-sx;}
   const reach=def.reach!=null,list=[],[hx,,hz]=actor.hand.map(n=>n*scale),angles=s.turn!=null?[s.turn,s.turn/2,0,-s.turn]:reach?[26,14,38,0,-16,-30]:[10,0,24,-12,-26];
   for(const extra of [0,.05,.1,.16])for(const shift of [0,.1,-.1,.22,-.22])for(const angle of angles){
    const build=phi=>{const theta=180+phi;
     let px,pz;
     if(reach){const [ox,oz]=turn([hx,hz],theta);px=(s.tx||0)-ox;pz=front+.015+(def.clear||0)-oz+extra;}
     else{const dist=(s.dist??(/remote/.test(s.pose)?1.55:/photo|clicker|point|talk|greet/.test(s.pose)?1.15:1.25))+extra*2,[ox,oz]=turn([0,1],theta);px=(s.tx||0)-ox*dist;pz=front-oz*dist;}
     return {phi,px:px+shift,pz:Math.max(pz,edge+.19+extra)};};
    const a=build(angle),b=build(-angle),view=v=>{const [wx,wz]=turn([v.px,v.pz],rot);return wx*VIEW[0]+wz*VIEW[1];};
    const best=s.side?(s.side>0?(a.px>b.px?a:b):(a.px>b.px?b:a)):view(a)<=view(b)?a:b;
    list.push(person('stand',[best.px,-(owner.elevation||0),best.pz],180+best.phi,{uses:[owner.id]}));
   }
   tryAll(list);
  }
  if(!placed){misses?.push({room:room.name,character:room.character,what:'person',name:s.pose+' · '+s.role+' ('+reason+')',x:s.x,z:s.z});continue;}
  for(const look of [pick.look(actor),actor.appearance.shirt])used.set(look,(used.get(look)||0)+1);
  if(def.grip&&s.device!==false)hold(owner,placed,def.grip,s);
  crew.push([owner,placed]);
 }
 for(const [owner,person]of crew)connect(owner,person);
 // 세우지 못한 사람의 손에 들리려던 물건은 허공에 남지 않게 함께 치운다
 const inHand=new Set(inRoom().flatMap(o=>(o.people||[]).flatMap(p=>p.uses||[])));
 for(let i=scene.objects.length-1;i>=0;i--){const o=scene.objects[i];if(o.roomId===room.id&&o.mount==='held'&&o.carried&&!inHand.has(o.id))scene.objects.splice(i,1);}
 // ── 제품과 잇기 — 자세가 말하는 제품을 실제로 쓰게 한다 ──
 // 화면을 보는 자세는 앞에 있는 화면을, 자판 · 필기 자세는 눈앞 상판의 기기를 쓴다. 상판이 비었으면 개인 기기를 꺼내 놓는다.
 function connect(owner,person){
  const isProduct=o=>o&&!!assets[o.assetId].productId,uses=()=>(person.uses||[]).map(byId).filter(Boolean);
  const add=o=>{person.uses=[...new Set([...(person.uses||[]),o.id])];};
  const facing=norm((owner.rotation||0)+person.rotation),[ox,oz]=turn([person.offset[0],person.offset[2]],owner.rotation||0),px=owner.x+ox,pz=owner.z+oz,[fx,fz]=turn([0,1],facing);
  const ahead=o=>{const dx=o.x-px,dz=o.z-pz,l=Math.hypot(dx,dz)||1;return {l,dot:(dx*fx+dz*fz)/l};};
  const table=byId(person.targetId)||(person.mode==='stand'&&TOPS.has(assets[owner.assetId].kind)?owner:null);
  const near=(families,reach)=>inRoom().filter(o=>o.mount!=='held'&&isProduct(o)&&families.has(productFamily(assets[o.assetId]))&&(!table||o.supportId===table.id)).map(o=>({o,...ahead(o)})).filter(e=>e.l<reach&&e.dot>.35).sort((a,b)=>a.l-b.l)[0]?.o;
  if(DESK[person.act]){
   const [families,personal]=DESK[person.act];if(uses().some(o=>families.has(productFamily(assets[o.assetId]))))return;
   const found=near(families,1.15);if(found)return add(found);
   if(table)putDown(personal,person,table,px,pz,facing,[0,.5]);return;
  }
  if(uses().some(o=>isProduct(o)||o.carried))return;
  if(LOOKS.test(person.act)){
   const screen=inRoom().filter(o=>SCREENS.has(productFamily(assets[o.assetId]))).map(o=>({o,...ahead(o)})).filter(e=>e.dot>.45).sort((a,b)=>b.dot-a.dot||a.l-b.l)[0]?.o;
   if(screen)return add(screen);
  }
  const top=table&&near(ALL,1.3);if(top)return add(top);
  // 앉아서 먹고 마시고 이야기하는 사람 — 셋 중 둘은 휴대폰을 앞에 내려놓는다(그림을 그리거나 아기를 안은 사람, 어린이는 아니다)
  if(table&&person.mode==='seat'&&!/draw|keys|drum|baby|wheel/.test(person.act)&&!/^(child|judge|mourner)/.test(person.actorId)&&hash(room.id+owner.id+person.act)%3)putDown('phone-flat',person,table,px,pz,facing,hash(owner.id)%2?[.24,.46]:[-.24,.46]);
 }
 function putDown(name,person,table,px,pz,facing,[lx,lz]){
  const asset=assets['furniture:held-'+name],a=assets[table.assetId];if(!asset||!a)return;
  const rot=norm(facing+180),t=rad((table.rotation||0)),top=(table.elevation||0)+(a.supportSurfaceHeight??a.size[1])+.003,[w,,d]=asset.size;
  for(const [mx,mz]of [[0,0],[.1,0],[-.1,0],[0,.08],[0,-.08],[.2,.04],[-.2,.04],[.3,0],[-.3,0]]){
   const [ox,oz]=turn([lx+mx,lz+mz],facing),x=px+ox,z=pz+oz,dx=x-table.x,dz=z-table.z,tx=dx*Math.cos(t)+dz*Math.sin(t),tz=-dx*Math.sin(t)+dz*Math.cos(t),turned=Math.abs(Math.round(norm(rot-(table.rotation||0))/90)%2)===1,hw=(turned?d:w)/2,hd=(turned?w:d)/2;
   if(a.kind==='roundtable'?Math.hypot(tx,tz)+Math.max(hw,hd)>a.size[0]/2:Math.abs(tx)+hw>a.size[0]/2-.01||Math.abs(tz)+hd>a.size[2]/2-.01)continue;
   const g=groundBox({x,z,rotation:rot},asset);if(inRoom().some(o=>o.supportId===table.id&&planGap(g,groundBox(o,assets[o.assetId]))<.015))continue;
   let n=0;while(byId(`${room.id}-h${n}`))n++;
   scene.objects.push({id:`${room.id}-h${n}`,assetId:asset.id,roomId:room.id,x:round(x),z:round(z),elevation:round(top),rotation:round(rot),mount:'surface',supportId:table.id,zone:table.zone,carried:true});
   person.uses=[...new Set([...(person.uses||[]),`${room.id}-h${n}`])];return;
  }
 }
 // 손에 드는 기기 — 사람 좌표의 grip 을 장면 좌표로 옮긴다
 function hold(owner,person,grip,s){
  const family=poseDevice(person.act),free=o=>o.mount!=='held'&&!inRoom().some(x=>x.id!==owner.id&&x.people?.some(p=>p!==person&&p.uses?.includes(o.id)));
  const own=s.device&&byId(s.device)||(s.device!=='own'&&inRoom().find(o=>productFamily(assets[o.assetId])===family&&free(o)&&(!s.sameZone||o.zone===owner.zone)));
  const asset=own?assets[own.assetId]:assets['furniture:held-'+family];if(!asset)return;
  const facing=norm((owner.rotation||0)+person.rotation),[ox,oz]=turn([person.offset[0],person.offset[2]],owner.rotation||0),[gx,gz]=turn([grip.p[0]*person.scale,grip.p[2]*person.scale],facing);
  const yaw=norm(facing+(grip.yaw||0)),t=rad(grip.tilt||0),r=rad(grip.roll||0),[ux,uz]=turn([-Math.sin(r),Math.cos(r)*Math.sin(t)],yaw),up=[ux,Math.cos(r)*Math.cos(t),uz],half=grip.lap?0:asset.size[1]/2;
  const c=[owner.x+ox+gx,(owner.elevation||0)+person.offset[1]+grip.p[1]*person.scale,owner.z+oz+gz],at=c.map((n,i)=>n-up[i]*half);
  const place={x:round(at[0]),z:round(at[2]),elevation:round(grip.floor?0:Math.max(0,at[1])),rotation:round(yaw),mount:'held',supportId:owner.id,zone:person.zone,...(grip.tilt?{tilt:grip.tilt}:{}),...(grip.roll?{roll:grip.roll}:{}),...(grip.lap&&asset.kind==='laptop'?{state:'open'}:{})};
  let object=own;const stand=own&&byId(own.supportId);
  if(own){for(const key of ['tilt','roll','state','facing'])delete own[key];Object.assign(own,place);}
  else{let n=0;while(byId(`${room.id}-h${n}`))n++;object={id:`${room.id}-h${n}`,assetId:asset.id,roomId:room.id,...place,carried:true};scene.objects.push(object);}
  person.uses=[...new Set([...(person.uses||[]),object.id])];
  // 기기를 올려 두려고 만든 받침은 손에 들면 필요 없다
  if(stand?.spare&&!scene.objects.some(o=>o.supportId===stand.id)&&!stand.people?.length)scene.objects.splice(scene.objects.indexOf(stand),1);
 }
}
