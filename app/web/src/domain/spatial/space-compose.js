// 공간 구성 6 (2026-12-23) — 가구 · 제품 · 사람을 '의미 묶음(zone)'으로 놓는다.
//   묶음: 침대와 협탁, 책상과 의자, 세탁기와 쓰는 사람처럼 함께 쓰는 것. 같은 묶음은 붙여 놓고, 다른 묶음과는 거리를 둔다(SPACING).
//   설계는 공간 성격마다 space-plans.js 가 정한다. 여기는 놓는 도구(벽 줄 · 벽걸이 · 상판 · 좌석)와 남은 제품의 자리 찾기,
//   사람 연출 예약(room.staging → people-staging.js)을 맡는다. 좌표는 방의 뒤 왼쪽 모서리에서 잰 미터.
import {familyMount,productFamily} from './product-families.js';
import {tileForm,tileFormKeys,tileShape,tileSmallest} from './tile-forms.js';
import {withObject,spatialFormLabel} from './catalog.js';
import {TEMPLATE_ROOM} from './template-composition.js';
import {WALL} from './room-shell.js';
import {SIGHT,pictured,pictureArea,pictureOverlap,nearness} from './picture-plane.js';
import {bodyCore,partsBounds,peopleRenderGroups} from './people-placement-geometry.js';
export const STAGED_COMPOSITION=6;
/** 서로 다른 묶음 사이의 최소 거리(m) — 바닥 가구끼리 · 같은 벽에 등을 댄 것끼리 · 사람과 다른 묶음의 물건 · 다른 묶음의 사람끼리 */
export const SPACING={object:.4,wall:.2,person:.3,people:.45};
const round=n=>Math.round(n*10000)/10000+0,norm=a=>((a%360)+360)%360,rad=a=>a*Math.PI/180;
const DOOR={half:.66,depth:1.15};
export const isStaged=room=>room?.layoutCompositionVersion>=STAGED_COMPOSITION;
const box=(o,a)=>{const t=rad(o.rotation||0),[w,,d]=a.size,ew=Math.abs(w*Math.cos(t))+Math.abs(d*Math.sin(t)),ed=Math.abs(d*Math.cos(t))+Math.abs(w*Math.sin(t));return {x0:o.x-ew/2,x1:o.x+ew/2,z0:o.z-ed/2,z1:o.z+ed/2,y0:o.elevation||0,y1:(o.elevation||0)+a.size[1]};};
export const planGap=(a,b)=>Math.hypot(Math.max(0,a.x0-b.x1,b.x0-a.x1),Math.max(0,a.z0-b.z1,b.z0-a.z1));
export const groundBox=box;
/** 바닥에 서서 자리를 차지하는 것 — 러그 · 벽걸이 · 천장 · 상판 위 · 손에 든 것은 아니다 */
export const standsOnFloor=(o,a)=>a&&a.kind!=='rug'&&!o.supportId&&!['wall','ceiling','surface','held'].includes(o.mount)&&(o.elevation||0)<.3;
export const wallSide=(o,a,room)=>{const b=box(o,a);return b.z0-room.z<.2?'back':b.x0-room.x<.2?'left':room.x+room.width-b.x1<.2?'right':room.z+room.depth-b.z1<.2?'front':null;};

/** 제품 묶음 — 넣을 제품을 제품군으로 꺼내 쓴다. quantity 가 'workstations' 처럼 글자면 자리마다 하나씩(each). */
export function productPool(entries,assets){
 // form: 타일형 제품의 형태를 정해서 놓을 때(오브젝트 목록에서 3×2 를 골라 더함) — 그 형태의 자산 id
 const list=entries.map(e=>{const asset=assets[e.form]?.productId===e.productId?assets[e.form]:assets['product:'+e.productId];if(!asset?.physical)throw new Error('필수 제품을 찾을 수 없습니다: '+e.productId);
  // 타일형 제품은 오브젝트 하나가 이어 붙인 한 면이다 — 수량(숫자)이 몇이든 한 면으로 센다. 두 면을 거는 설계는 atLeast 로 스스로 늘린다(몰입 체험관 · 랜드마크 외벽)
  const count=typeof e.quantity==='string'?Infinity:Number(e.quantity??1);
  return {asset,family:productFamily(asset),each:typeof e.quantity==='string',left:asset.tile?Math.min(count,1):count,placed:0,reason:e.reason,...(asset.formOf?{formed:true}:{})};});
 return list;
}

/** keep — 이미 쓰고 있는 장면에 더할 때: 놓여 있던 것은 치우지 않고, 서 있거나 앉은 사람과도 거리를 둔다 */
export function createComposer({scene,room,assets,pool,fits,capacity=0,hint=0,misses,keep=false}){
 const w=room.width,d=room.depth,staging=[];let zone='main',nf=0,np=0,nc=0;
 const ids=new Set(scene.objects.map(o=>o.id)),fresh=(prefix,next)=>{let id;do id=prefix+next();while(ids.has(id));ids.add(id);return id;};
 const inRoom=()=>scene.objects.filter(o=>o.roomId===room.id);
 const local=o=>({x:o.x-room.x,z:o.z-room.z}),assetOf=o=>assets[o.assetId];
 const top=o=>(o.elevation||0)+(assetOf(o).supportSurfaceHeight??assetOf(o).size[1]);
 const miss=(what,name,x,z)=>{misses?.push({room:room.name,character:room.character,what,name,x:round(x),z:round(z)});return null;};
 const push=o=>{o.x=round(o.x);o.z=round(o.z);o.elevation=round(o.elevation||0);o.rotation=norm(round(o.rotation||0));scene.objects.push(o);return o;};
 const furniture=name=>assets['furniture:'+name];
 // 설계 좌표는 기본 크기의 방에서 잰 것이다. 더 좁은 방에서는 같은 비율로 당긴 자리를 이어서 찾고, 옮긴 만큼 사람 자리도 함께 옮긴다.
 const sx=Math.min(1,w/TEMPLATE_ROOM.width),sz=Math.min(1,d/TEMPLATE_ROOM.depth),tight=sx<1||sz<1,moved=new Map();
 const squeeze=(x,z,b)=>{if(!tight)return [];const hw=(b.x1-b.x0)/2+.02,hd=(b.z1-b.z0)/2+.02,fit=(v,half,max)=>Math.max(half,Math.min(v,max-half));return [[x*sx,z*sz],[x*sx,z],[x,z*sz]].map(([a,c])=>[fit(a,hw,w),fit(c,hd,d)]);};
 // ── 가구 ──
 function f(name,x,z,rotation=0,o={}){
  if(!name)return null;
  const asset=furniture(name);if(!asset)return miss('asset',name,x,z);
  const object={id:'',assetId:asset.id,roomId:room.id,x:round(room.x+x),z:round(room.z+z),elevation:round(o.e||0),rotation:norm(round(rotation)),zone:o.zone||zone,...(o.decor?{autoDressing:true}:{}),...(o.mount?{mount:o.mount}:{})};
  const b=box(object,asset);
  if(asset.kind==='rug'){
   if(b.x0<room.x+.02||b.z0<room.z+.02||b.x1>room.x+w-.02||b.z1>room.z+d-.02)return o.quiet?null:miss('rug',name,x,z);
   object.autoDressing=true;
  }else if(!fits(object)){
   const spot=[...(o.alt||[]),...squeeze(x,z,b)].map(([ax,az,ar=rotation])=>({...object,x:round(room.x+ax),z:round(room.z+az),rotation:norm(ar)})).find(fits);
   if(!spot)return o.quiet?null:miss('furniture',name,x,z);
   Object.assign(object,spot);if(tight)moved.set(object,[object.x-room.x-x,object.z-room.z-z]);
  }
  // 없어도 되는 것(quiet)은 다른 묶음에 바짝 붙을 자리면 놓지 않는다
  if(o.quiet&&!object.elevation&&asset.kind!=='rug'&&!spaced(object,asset))return null;
  object.id=fresh(`${room.id}-${o.decor?'c':'f'}`,()=>o.decor?nc++:nf++);
  if(['chair','taskchair','sofa','stool'].includes(asset.kind))object.facing={manual:true};
  return push(object);
 }
 /** 벽에 거는 가구 · 소품 — side 뒤(back) · 왼쪽(left), at 은 벽을 따라 잰 가운데, e 는 바닥에서 그 아랫면까지. 깊이만큼 띄워 벽에 딱 붙인다 */
 const pin=(name,side,at,e=1.2,o={})=>{const s=furniture(name)?.size;if(!s)return miss('asset',name,at,0);const off=s[2]/2+(o.gap??.012);return side==='left'?f(name,off,at,270,{mount:'wall',e,...o}):f(name,at,off,0,{mount:'wall',e,...o});};
 function spaced(object,asset){const b=box(object,asset),side=wallSide(object,asset,room);return occupied().every(o=>o.zone===object.zone||planGap(b,o.b)>=(side&&side===o.side?SPACING.wall:SPACING.object)-.002);}
 const face=(seat,target,activity,more={})=>{if(seat&&target)seat.facing={activity,targetId:target.id,moveWithTarget:true,...more};return seat;};
 /** 의자가 화면을 본다 — 화면을 옮겨도 의자가 따라 움직이지는 않는다 */
 const watch=(seat,screen)=>{if(seat&&screen)seat.facing={activity:'view',targetId:screen.id};return seat;};
 // ── 제품 ──
 const has=(...families)=>pool.some(e=>families.includes(e.family)&&e.left>0);
 const count=family=>pool.filter(e=>e.family===family).reduce((n,e)=>n+(Number.isFinite(e.left)?e.left:0),0);
 const entryOf=families=>{for(const family of [].concat(families)){const e=pool.find(e=>e.family===family&&e.left>0);if(e)return e;}return null;};
 /** 화면 한 장의 크기 — 타일형 제품은 낱장(설계가 몇 장을 이을지 셈할 때 쓴다), 다른 제품은 제품 크기. 자산의 크기(asset.size)는 타일형이면 이어 붙인 기본 형태다 */
 const unit=families=>{const e=entryOf(families);return e?e.asset.tile?.unit||e.asset.size:null;};
 const spend=e=>{e.left-=1;e.placed+=1;return e.asset;};
 /** 같은 제품이 여러 대여야 어울리는 공간(코인 세탁실의 세탁기 · 무인 매장의 키오스크) — n 대가 되게 채운다 */
 const atLeast=(family,n)=>{const e=pool.find(e=>e.family===family&&e.left>0);if(e&&Number.isFinite(e.left)){const all=pool.filter(x=>x.family===family).reduce((m,x)=>m+x.left,0);if(all<n)e.left+=n-all;}return !!e;};
 const productObject=(e,x,z,rotation,elevation,mount,o={})=>({id:'',assetId:e.asset.id,roomId:room.id,x:round(room.x+x),z:round(room.z+z),rotation:norm(round(rotation)),elevation:round(elevation),mount,zone:o.zone||zone,...(e.reason?{placementReason:e.reason}:{}),...(o.supportId?{supportId:o.supportId}:{}),...(o.state?{state:o.state}:{})});
 /** 타일형 제품을 다른 형태로 놓을 때 — 같은 제품(수량 · 놓은 수는 함께 센다)이고 자산만 그 형태의 것이다(product:<id>~3x2) */
 const formed=(e,key)=>{const asset=e.asset.tile&&tileForm(assets,e.asset,key);return !asset||asset===e.asset?e:{get left(){return e.left;},set left(n){e.left=n;},get placed(){return e.placed;},set placed(n){e.placed=n;},asset,family:e.family,each:e.each,reason:e.reason,formed:true};};
 const area=e=>e.asset.size[0]*e.asset.size[1];
 const commit=(e,object)=>{object.id=fresh(`${room.id}-p`,()=>`${np++}-${e.asset.productId}`);spend(e);return push(object);};
 /** 바닥 제품 — 준 자리에 맞지 않으면 alt, 그래도 없으면 비워 두고 남은 제품 자리 찾기(rest)로 넘긴다 */
 function p(families,x,z,rotation=0,o={}){
  const e=entryOf(families);if(!e)return null;
  for(const [ax,az,ar=rotation]of [[x,z,rotation],...(o.alt||[])]){const object=productObject(e,ax,az,ar,0,'floor',o);if(fits(object))return commit(e,object);}
  return miss('product',e.asset.name,x,z);
 }
 /** 상판 위 제품 — dx · dz 는 받침의 좌표(앞이 +Z). flip 이면 받침 뒤쪽 사람을 본다 */
 function on(host,families,dx=0,dz=0,o={}){
  const e=entryOf(families);if(!e||!host)return null;
  const t=rad(host.rotation||0),h=local(host);
  for(const [ax,az]of [[dx,dz],...(o.alt||[])]){
   const object=productObject(e,h.x+ax*Math.cos(t)-az*Math.sin(t),h.z+ax*Math.sin(t)+az*Math.cos(t),(host.rotation||0)+(o.rot||0),top(host)+.004,'surface',{...o,zone:host.zone,supportId:host.id});
   if(onTop(object,host)&&fits(object))return commit(e,object);
  }
  return o.quiet?null:miss('top',e.asset.name,h.x,h.z);
 }
 const onTop=(object,host,over=.01)=>{const a=assetOf(object),s=assetOf(host),t=rad(object.rotation-host.rotation),dx=object.x-host.x,dz=object.z-host.z,r=rad(host.rotation||0),lx=dx*Math.cos(r)+dz*Math.sin(r),lz=-dx*Math.sin(r)+dz*Math.cos(r),ew=Math.abs(a.size[0]*Math.cos(t))+Math.abs(a.size[2]*Math.sin(t)),ed=Math.abs(a.size[2]*Math.cos(t))+Math.abs(a.size[0]*Math.sin(t));
  return Math.abs(lx)+ew/2<=s.size[0]/2+over&&Math.abs(lz)+ed/2<=s.size[2]/2+over;};
 /** 벽걸이 제품 — side 뒤(back) · 왼쪽(left), at 은 벽을 따라 잰 가운데, y 는 화면 가운데 높이 */
 const wall=(families,side,at,o={})=>{const e=entryOf(families);return e?hang(e,side,at,o):null;};
 /** 벽에 화면을 한 줄로 — from~to 사이에 고르게 나눈다(제품군 순서대로) */
 function row(families,side,from,to,o={}){
  if(tight){const end=(side!=='left'?w:d)-.05;to=Math.min(to,end);from=Math.max(.05,Math.min(from,to-1.3));}
  const list=[].concat(families).flatMap(family=>pool.filter(e=>e.family===family).flatMap(e=>Array.from({length:Math.min(Number.isFinite(e.left)?e.left:1,e.asset.tile?1:6)},()=>formAt(e,o)))).slice(0,o.max??5);
  // 벽에 다 들어가지 않으면 앞의 것부터 걸고, 나머지는 다른 벽을 찾는다(rest)
  while(list.length>1&&list.reduce((n,e)=>n+e.asset.size[0],0)+.1*(list.length-1)>to-from+.02)list.pop();
  if(list.length&&list[0].asset.size[0]>to-from+.4)return [];
  const width=list.reduce((n,e)=>n+e.asset.size[0],0),space=Math.min(o.space??.45,Math.max(.1,(to-from-width)/Math.max(1,list.length-1)));
  let at=(from+to)/2-(width+space*(list.length-1))/2;
  return list.map(e=>{const c=at+e.asset.size[0]/2;at+=e.asset.size[0]+space;return hang(e,side,c,o);}).filter(Boolean);
 }
 /** 타일형 제품을 가운데 높이 y 에 걸 때 고르는 형태 — 기본 형태는 낱장 하나보다 훨씬 높다. 벽 위(WALL.height)로 솟지 않게 내려 걸어도
  *  바라던 자리보다 많이(0.45 m 넘게) 내려가야 하면 그 높이에 들어가는 형태로 바꾼다(카운터 바로 위의 메뉴 화면은 한 줄짜리) */
 const TOP=WALL.height-.04;
 const formAt=(e,o={})=>{
  if(!e.asset.tile||e.formed||o.e!==undefined)return e;
  const y=o.y??1.52,low=y-e.asset.tile.unit[1]/2-.45,ok=asset=>TOP-asset.size[1]>=low-1e-6;
  if(ok(e.asset))return e;const key=tileFormKeys(assets,e.asset).reverse().find(key=>ok(tileForm(assets,e.asset,key)));return key?formed(e,key):e;
 };
 function hang(e,side,at,o={}){
  e=formAt(e,o);
  if(tight&&at+e.asset.size[0]/2>(side!=='left'?w:d)-.05)at=Math.max(e.asset.size[0]/2+.05,Math.min(at*(side!=='left'?sx:sz),(side!=='left'?w:d)-e.asset.size[0]/2-.05));
  const [,h,dep]=e.asset.size,elevation=Math.max(.05,Math.min(o.e??(o.y??1.52)-h/2,(e.asset.tile&&o.e===undefined?Math.max(TOP,h+.05):room.height-.08)-h)),back=side!=='left',off=dep/2+(o.gap??.012);
  const object=productObject(e,back?at:off,back?off:at,back?0:270,elevation,'wall',o);
  if(fits(object))return commit(e,object);
  // 타일형 제품의 기본 형태가 그 자리에 안 들어가면 더 작은 형태로
  if(e.asset.tile&&!o.sized)for(const key of tileFormKeys(assets,e.asset).reverse()){const smaller=formed(e,key);if(area(smaller)<area(e)-1e-6){const placed=hang(smaller,side,at,{...o,quiet:true,sized:true});if(placed)return placed;}}
  return o.quiet?null:miss('wall',e.asset.name,at,0); // quiet: 여러 자리를 차례로 찾아보는 중
 }
 /** 화면 배열 — 비디오월 · LED 는 낱장이 아니라 이어 붙인 한 면이다. 남은 수량보다 많이 필요하면 같은 제품을 이어 놓는다 */
 function tile(families,side,at,cols,rows,o={}){
  let e=entryOf(families);if(!e)return null;
  const back=side!=='left';
  if(e.asset.tile){
   // 타일형 제품은 오브젝트가 이미 이어 붙인 한 면이다 — 바라는 낱장 수에 가장 가까운 형태를 고르고, 더 넓으면 같은 형태를 이어 놓는다(4 × 2 = 2 × 2 둘)
   const shape=tileShape(assets,e.asset,cols,rows,{maxWidth:(back?w:d)-.2,maxHeight:room.height-.35});e=formed(e,o.form||shape.form);if(!o.form){cols=shape.cols;rows=shape.rows;}
  }else{
   // 수량을 정해 준 화면(2대 이상)은 그 수만큼만 — 줄 수를 맞춰 다시 짠다
   const want=Number.isFinite(e.left)&&e.left>1?Math.min(e.left,cols*rows):cols*rows;if(want<cols*rows){while(rows>1&&(want%rows||want/rows>cols))rows--;cols=Math.ceil(want/rows);}
  }
  const [pw,ph,dep]=e.asset.size;while(rows>1&&ph*rows>room.height-.35)rows--;while(cols>1&&pw*cols>(back?w:d)-.2)cols--;
  const bottom=Math.max(.05,Math.min(o.e??(o.y??1.5)-ph*rows/2,room.height-ph*rows-.06)),out=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const a=at+(c-(cols-1)/2)*pw,object=productObject(e,back?a:dep/2+(o.gap??.012),back?dep/2+(o.gap??.012):a,back?0:270,bottom+(rows-1-r)*ph,'wall',o);
   if(!fits(object)){miss('tile',e.asset.name,a,0);continue;}
   object.id=fresh(`${room.id}-p`,()=>`${np++}-${e.asset.productId}`);if(out.length)object.facing={activity:'array',targetId:out[0].id,moveWithTarget:true};out.push(push(object));
  }
  if(out.length){e.placed+=out.length;e.left=Math.max(0,e.left-out.length);}
  return out[0]||null;
 }
 /** 기둥 · 외벽에 단 화면 — 받침 앞면에 cols × rows 로 이어 붙인다. dz 는 받침 가운데에서 잰 앞면, e 는 바닥에서 화면 아래까지 */
 function mountOn(host,families,{cols=1,rows=1,dx=0,dz,e=1,form}={}){
  let entry=entryOf(families);if(!entry||!host)return null;
  // 타일형 제품 — 받침에 맞춰 짠 낱장 수를 넘지 않는 형태와 덩어리 수로(가운데에 놓이니 모자라면 양옆이 조금 남는다). form 을 주면 그 형태를 cols × rows 덩어리
  if(entry.asset.tile){if(form)entry=formed(entry,form);else{const shape=tileShape(assets,entry.asset,cols,rows,{within:true});entry=formed(entry,shape.form);cols=shape.cols;rows=shape.rows;}}
  const [pw,ph,dep]=entry.asset.size,t=rad(host.rotation||0),h=local(host),front=(dz??assetOf(host).size[2]/2)+dep/2+.006,out=[];
  if(!entry.asset.tile&&Number.isFinite(entry.left)&&entry.left>1&&entry.left<cols*rows){const want=entry.left;while(rows>1&&(want%rows||want/rows>cols))rows--;cols=Math.min(cols,Math.ceil(want/rows));}
  for(let row=0;row<rows;row++)for(let c=0;c<cols;c++){
   const lx=dx+(c-(cols-1)/2)*pw,object=productObject(entry,h.x+lx*Math.cos(t)-front*Math.sin(t),h.z+lx*Math.sin(t)+front*Math.cos(t),host.rotation||0,e+(rows-1-row)*ph,'wall',{zone:host.zone,supportId:host.id});
   if(!fits(object)){miss('mount',entry.asset.name,h.x,h.z);continue;}
   object.id=fresh(`${room.id}-p`,()=>`${np++}-${entry.asset.productId}`);if(out.length)object.facing={activity:'array',targetId:out[0].id,moveWithTarget:true};out.push(push(object));
  }
  if(out.length){entry.placed+=out.length;entry.left=Math.max(0,entry.left-out.length);}
  return out[0]||null;
 }
 /** 실외 화면 — 두 기둥에 눈높이로 단다 */
 function post(families,x,z,rotation=0,o={}){
  const entry=entryOf(families);if(!entry)return null;
  // 기둥에는 타일형 제품의 가장 작은 면을 단다(한 줄 띠는 넓이는 작아도 폭이 가장 넓다). 형태를 골라 더한 것(formed)은 그 형태 그대로 — 기둥보다 넓으면 외벽 판에
  const form=entry.asset.tile?entry.formed?entry.asset.tile.form:tileSmallest(assets,entry.asset):undefined,size=(form?tileForm(assets,entry.asset,form):entry.asset).size,wide=size[0]>1.7,host=f(wide?'facade-wall':'screen-post',x,z,rotation,o);if(!host)return null;
  const shown=mountOn(host,families,{...(wide?{dz:.13,e:Math.max(.1,Math.min(1.6-size[1]/2,2.7-size[1]))}:{dz:-.01,e:Math.max(.9,1.55-size[1]/2)}),form});
  if(!shown)scene.objects.splice(scene.objects.indexOf(host),1);return shown;
 }
 /** 줄 맞춘 좌석 — 모두 rotation 쪽을 본다(기본: 뒷벽). xs · zs 는 자리의 가운데 */
 const seats=(name,xs,zs,rotation=180,target=null)=>zs.flatMap(z=>xs.map(x=>watch(f(name,x,z,rotation),target))).filter(Boolean);
 // 보는 쪽(방위 40° · 고도 48°)에서 천장 제품이 뒷벽에 비치는 자리가 벽 화면과 겹치는 넓이
 const SHOWN=new Set(['tv','signage','board','videowall','led','ledwall','movingscreen']);
 const roomBox=o=>{const q=box(o,assetOf(o));return {x0:q.x0-room.x,x1:q.x1-room.x,z0:q.z0-room.z,z1:q.z1-room.z,y0:q.y0,y1:q.y1};};
 /** 이 자리의 천장 제품이 그림에서 가리는 넓이 — 화면(무겁게) · 다른 천장 제품 · 벽에 건 것 · 키 큰 가구와 그 위에 올린 것(받침대 위의 스피커) */
 function hides(b){
  const pad=.09,a=pictured({x0:b.x0-pad,x1:b.x1+pad,z0:Math.max(0,b.z0-pad),z1:b.z1+pad,y0:b.y0-pad/2,y1:b.y1});
  return inRoom().reduce((n,o)=>{
   const asset=assetOf(o);if(o.mount==='held'||asset.kind==='rug')return n;
   return n+pictureOverlap(a,pictured(roomBox(o)))*(o.mount==='wall'&&(SHOWN.has(productFamily(asset))||asset.size[0]>3)?6:o.mount==='ceiling'?5:3);
  },0);
 }
 /** 이 자리에 서면 뒤에 있는 제품을 그림에서 얼마나 가리는가(0~1) — 에어드레서 앞에 냉장고를 세우지 않게 */
 const covers=b=>{const a=pictured(b);return Math.max(0,...inRoom().filter(o=>assetOf(o).productId&&assetOf(o).size[1]>.6&&!['held','ceiling'].includes(o.mount)).map(o=>{const q=roomBox(o);if(nearness(q)>=nearness(b))return 0;const p=pictured(q);return pictureOverlap(a,p)/Math.max(.01,pictureArea(p));}));};
 /** 왼쪽 벽이 온 높이로 서 있는가 — 옆방이 붙어 있으면 그 벽은 낮은 칸막이가 된다(room-shell.js) */
 const leftWallStands=()=>!scene.rooms.some(o=>o.id!==room.id&&!o.outdoor&&Math.abs(o.x+o.width-room.x)<.6&&o.z<room.z+room.depth&&o.z+o.depth>room.z);
 /** 천장 선 — 천장을 걷어 낸 그림이라 벽 윗선이 곧 천장이다. 천장 제품은 윗면을 이 선에 맞춰 단다(그 자리 벽에 더 높이 걸린 것이 있으면 그 바로 위) */
 const ceilingY=(side,c,length,ah)=>Math.max(WALL.height-.015-ah,...inRoom().filter(o=>o.mount==='wall'&&!o.supportId&&(side==='left')===(Math.abs((o.rotation||0)-270)<1)).map(roomBox).filter(q=>side==='left'?q.z0<c+length/2+.08&&q.z1>c-length/2-.08:q.x0<c+length/2+.08&&q.x1>c-length/2-.08).map(q=>q.y1+.04));
 /** 벽 맨 위의 한 자리 — side 벽을 따라 c 만큼 간 곳 */
 const ceilingSpot=(e,side,c)=>{const [aw,ah,ad]=e.asset.size,y=ceilingY(side,c,aw,ah),b=side==='left'?{x0:.06,x1:.06+ad,z0:c-aw/2,z1:c+aw/2,y0:y,y1:y+ah}:{x0:c-aw/2,x1:c+aw/2,z0:.06,z1:.06+ad,y0:y,y1:y+ah};
  return {side,c,b,object:productObject(e,side==='left'?.06+ad/2:c,side==='left'?c:.06+ad/2,side==='left'?270:0,y,'ceiling',{zone:'ceiling'})};};
 /** 천장 제품 — 벽 맨 위(천장 선)에 붙여 단다. 뒷벽이 먼저이고, 화면 · 키 큰 가구 · 다른 천장 제품과 겹쳐 보이면 왼쪽 벽 위도 쓴다. 방 가운데 띄우면 아래 가구 위에 얹힌 것처럼 보인다 */
 function ceiling(o={}){
  const items=pool.filter(e=>e.left>0&&familyMount(e.asset)==='ceiling').flatMap(e=>Array.from({length:Math.min(4,Number.isFinite(e.left)?e.left:1)},()=>e));if(!items.length)return [];
  const total=items.reduce((n,e)=>n+e.asset.size[0],0),space=Math.max(.12,Math.min(.9,(w-.6-total)/Math.max(1,items.length))),left=leftWallStands(),out=[];
  let x=Math.max(.05,Math.min((o.at??w/2)-(total+space*(items.length-1))/2,w-.05-total));
  for(const e of items){
   const [aw]=e.asset.size,want=Math.min(w-aw/2-.05,x+aw/2);x+=aw+space;
   const spots=[];for(let c=aw/2+.05;c<=w-aw/2-.05+1e-6;c+=.1)spots.push({...ceilingSpot(e,'back',c),far:Math.abs(c-want)*.12});
   if(left)for(let c=aw/2+.7;c<=d-aw/2-.9;c+=.1)spots.push({...ceilingSpot(e,'left',c),far:.45+c*.05}); // 왼쪽 벽은 뒷벽에 깨끗한 자리가 없을 때만
   // 조금이라도 겹쳐 보이는 자리보다 멀더라도 깨끗한 자리가 먼저다
   const spot=spots.map(s=>{const over=hides(s.b);return {...s,cost:(over>.004?.9:0)+over*6+s.far};}).sort((a,b)=>a.cost-b.cost).find(s=>s.b.y1<=room.height+.005&&fits(s.object)); // 키 큰 가구 위로 밀려 올라가 방보다 높아지는 자리는 쓰지 않는다
   const placed=spot?commit(e,spot.object):miss('ceiling',e.asset.name,want,.06);if(placed)out.push(placed);
  }
  return out;
 }
 /**
  * 벽 줄 — 등을 벽에 대고 순서대로 붙여 놓는다. items: '가구 이름' · {p:제품군} · {f:'가구', as:'이름'} · 숫자(간격 m)
  * @returns {names, end} names[as] 로 놓인 것을 찾는다
  */
 function line(side,start,items,o={}){
  let at=start;const out=[],names={},gap=o.gap??.012,margin=o.margin??.02;
  for(const item of items){
   if(item==null||item===false)continue;
   if(typeof item==='number'){at+=item;continue;}
   const spec=typeof item==='string'?{f:item}:item,e=spec.p?entryOf(spec.p):null;if(spec.p&&!e)continue;
   const asset=e?e.asset:furniture(spec.f);if(!asset){miss('asset',spec.f,at,0);continue;}
   const [aw,,ad]=asset.size,c=at+aw/2,pos=side==='back'?[c,ad/2+margin,0]:side==='left'?[ad/2+margin,c,270]:side==='right'?[w-ad/2-margin,c,90]:[c,d-ad/2-margin,180];
   const placed=e?p([e.family],...pos,{zone:spec.zone}):f(spec.f,...pos,{zone:spec.zone});
   if(placed){out.push(placed);if(spec.as)names[spec.as]=placed;names[spec.p?[].concat(spec.p)[0]:spec.f]||=placed;}
   at+=aw+gap;
  }
  return {items:out,names,start,end:at-gap,mid:(start+at-gap)/2};
 }
 /** 상판 소품 */
 function prop(name,host,dx=0,dz=0,rotation=0){
  const a=furniture(name);if(!a||!host)return null;
  const s=assetOf(host),t=rad(host.rotation||0),h=local(host),surface=s.supportSurface||s.kind;
  if(a.placement?.mode==='surface'&&!a.placement.supports.includes(surface))return miss('prop',name+' on '+surface,h.x,h.z);
  const fraction=a.placement?.surfaceHeights?.[surface]??1,height=(host.elevation||0)+(s.supportSurfaceHeight??s.size[1]*fraction)+(a.placement?.surfaceGap??.004);
  const object={id:'',assetId:a.id,roomId:room.id,x:host.x+dx*Math.cos(t)-dz*Math.sin(t),z:host.z+dx*Math.sin(t)+dz*Math.cos(t),rotation:norm((host.rotation||0)+rotation),elevation:round(height),supportId:host.id,mount:'surface',autoDressing:true,zone:host.zone};
  if(!onTop(object,host,a.placement?.mode==='surface'?-.0125:.01))return miss('prop',name+' over the edge of '+surface,h.x,h.z); // 소품은 상판 안쪽 1.2cm 까지 — 장면 검사(detail-placement.js)와 같은 기준
  if(!fits(object))return null; // 같은 상판의 제품 · 다른 소품에 밀리면 조용히 뺀다
  object.id=fresh(`${room.id}-c`,()=>nc++);return push(object);
 }
 // ── 좌석 묶음 ──
 /** 테이블 하나와 의자들 — n·s·e·w 는 각 변의 의자 수(의자는 테이블을 본다) */
 function table(name,x,z,chair,{n=0,s=0,e=0,west=0,gap=.1,rotation=0,pitch,activity='dine',zone:own}={}){
  const before=zone;if(own)zone=own;
  const t=f(name,x,z,rotation),out={table:t,chairs:[],n:[],s:[],e:[],w:[]};if(!t){zone=before;return out;}
  ({x,z}=local(t));
  const b=box(t,assetOf(t)),tw=b.x1-b.x0,td=b.z1-b.z0,a=furniture(chair),cd=a.size[2],step=count=>pitch??Math.min(.85,Math.max(a.size[0]+.08,tw/Math.max(1,count)));
  const side=(key,count,make)=>{for(let i=0;i<count;i++){const [cx,cz,r]=make(i);const c=face(f(chair,cx,cz,r),t,activity);if(c){out.chairs.push(c);out[key].push(c);}}};
  side('n',n,i=>[x+(i-(n-1)/2)*step(n),z-td/2-gap-cd/2,0]);side('s',s,i=>[x+(i-(s-1)/2)*step(s),z+td/2+gap+cd/2,180]);
  side('w',west,i=>[x-tw/2-gap-cd/2,z+(i-(west-1)/2)*.62,270]);side('e',e,i=>[x+tw/2+gap+cd/2,z+(i-(e-1)/2)*.62,90]);
  zone=before;return out;
 }
 /** 책상과 의자 한 벌 — dir 은 앉은 사람이 보는 쪽(back 뒷벽 · front 앞 · left · right). 책상의 앞(+Z)이 사람 쪽이다(서랍 · 앉는 자리) */
 function desk(name,x,z,chair,dir='back',{gap=.1,activity='work'}={}){
  const [r,sx,sz]={back:[0,0,1],front:[180,0,-1],left:[270,1,0],right:[90,-1,0]}[dir],t=f(name,x,z,r);if(!t)return null;({x,z}=local(t));
  const off=assetOf(t).size[2]/2+gap+furniture(chair).size[2]/2;
  return {desk:t,chair:face(f(chair,x+sx*off,z+sz*off,r+180),t,activity)};
 }
 /** 책상 위 화면 — 사람 반대쪽 가장자리에 서서 앉은 사람을 본다 */
 function screen(set,families=['monitor'],dx=0,o={}){
  if(!set?.desk)return null;const s=assetOf(set.desk),e=entryOf(families);if(!e)return null;
  const placed=on(set.desk,families,dx,-(s.size[2]/2-e.asset.size[2]/2-(o.edge??.05)),o);
  if(placed&&set.chair)placed.facing={activity:'screen',targetId:set.chair.id,automatic:true};
  // 자판 없는 책상에 두 손을 얹은 사람은 쉬는 것처럼 보인다 — 화면마다 키보드와 마우스를 앞에 놓는다
  if(placed&&!o.bare&&e.asset.kind!=='tablet')prop('keyboard-mouse',set.desk,dx,s.size[2]/2-.16);
  return placed;
 }
 // ── 사람 예약 ──
 const act=entry=>{if(tight&&(entry.t==='at'||entry.t==='floor')){const host=scene.objects.find(o=>o.id===entry.host),shift=moved.get(host);if(shift){entry.x=round(entry.x+shift[0]);entry.z=round(entry.z+shift[1]);}}staging.push({zone,...entry});return entry;};
 const sit=(seat,pose,role='customer',o={})=>seat&&act({t:'seat',host:seat.id,pose,role,zone:seat.zone,...o});
 const bed=(host,pose,role='customer',o={})=>host&&act({t:'bed',host:host.id,pose,role,zone:host.zone,...o});
 const front=(target,pose,role='customer',o={})=>target&&act({t:'front',host:target.id,pose,role,zone:target.zone,...o});
 /** 이어 붙인 화면이면 그 사람에게서 가장 가까운 한 장에 딸리게 한다 */
 const nearestPanel=(by,x,z)=>{const list=scene.objects.filter(o=>o.id===by.id||o.facing?.activity==='array'&&o.facing.targetId===by.id);return list.length<2?by:list.reduce((a,b)=>Math.hypot(a.x-room.x-x,a.z-room.z-z)<=Math.hypot(b.x-room.x-x,b.z-room.z-z)?a:b);};
 const stand=(by,x,z,rotation,pose,role='customer',o={})=>by&&act({t:'at',host:nearestPanel(by,x,z).id,x:round(x),z:round(z),rotation:norm(rotation),pose,role,zone:by.zone,...o});
 const ride=(host,pose,role='customer',o={})=>host&&act({t:'ride',host:host.id,pose,role,zone:host.zone,...o});
 const floor=(host,x,z,rotation,pose,role='customer',o={})=>host&&act({t:'floor',host:host.id,x:round(x),z:round(z),rotation:norm(rotation),pose,role,zone:host.zone,...o});
 const setZone=name=>{zone=name;return api;};
 // ── 남은 제품 ──
 const occupied=()=>inRoom().filter(o=>standsOnFloor(o,assetOf(o))).map(o=>({o,a:assetOf(o),b:box(o,assetOf(o)),zone:o.zone,side:wallSide(o,assetOf(o),room)}));
 const reserved=()=>staging.filter(s=>['at','floor'].includes(s.t)).map(s=>({b:{x0:room.x+s.x-.3,x1:room.x+s.x+.3,z0:room.z+s.z-.3,z1:room.z+s.z+.3},zone:s.zone}))
  .concat(staging.filter(s=>s.t==='front').flatMap(s=>{const o=scene.objects.find(o=>o.id===s.host);if(!o)return [];const a=assetOf(o),t=rad(o.rotation||0),c=a.size[2]/2+.45,x=o.x-Math.sin(t)*c,z=o.z+Math.cos(t)*c;return [{b:{x0:x-.42,x1:x+.42,z0:z-.42,z1:z+.42},zone:s.zone}];}));
 let bodies=null;
 const standing=()=>bodies||=keep?[...(room.staging||[]).filter(s=>['at','floor'].includes(s.t)).map(s=>({b:{x0:room.x+s.x-.3,x1:room.x+s.x+.3,z0:room.z+s.z-.3,z1:room.z+s.z+.3},zone:s.zone})),...inRoom().flatMap(o=>peopleRenderGroups(o,scene,assets).map(g=>{const p=partsBounds(bodyCore(g.body),o);return {b:{x0:p.min[0],x1:p.max[0],z0:p.min[2],z1:p.max[2]},zone:g.person.zone||o.zone};}))]:[];
 /** 다른 묶음과의 여유 — 실제 거리에서 필요한 거리를 뺀 값(음수면 너무 붙는다) */
 function slack(b,own,side){let min=2;for(const other of [...occupied(),...reserved()])if(other.zone!==own)min=Math.min(min,planGap(b,other.b)-(side&&side===other.side?SPACING.wall:SPACING.object));for(const body of standing())if(body.zone!==own)min=Math.min(min,planGap(b,body.b)-SPACING.person);return min;}
 const hung=()=>inRoom().filter(o=>o.mount==='wall').map(o=>({o,b:box(o,assetOf(o)),side:Math.abs((o.rotation||0)-270)<1?'left':'back'}));
 /** 놓인 화면이 벽을 따라 차지한 구간 — 이어 놓은 덩어리(배열)는 전체를 잰다. 자산의 크기로 셈하면 타일형 제품의 형태(form)를 놓친다 */
 const span=o=>{const left=Math.abs((o.rotation||0)-270)<1,list=inRoom().filter(x=>x.id===o.id||x.facing?.activity==='array'&&x.facing.targetId===o.id).map(x=>box(x,assetOf(x))),from=Math.min(...list.map(b=>left?b.z0-room.z:b.x0-room.x)),to=Math.max(...list.map(b=>left?b.z1-room.z:b.x1-room.x));return {from,to,width:to-from,center:(from+to)/2};};
 /** 벽을 따라 빈 자리 — 높은 제품이 벽걸이 화면을 가리지 않는 곳만 */
 function wallSpots(asset,sides=['back','left','right']){
  const [aw,ah,ad]=asset.size,out=[],screens=hung();
  for(const side of sides){
   const length=side==='back'?w:d,limit=side==='right'||side==='left'?d-aw/2-.1:length-aw/2-.05;
   for(let c=aw/2+.05;c<=limit+1e-6;c+=.1){
    const [x,z,r]=side==='back'?[c,ad/2+.02,0]:side==='left'?[ad/2+.02,c,270]:[w-ad/2-.02,c,90];
    // 벽에서 깊이 튀어나온 것(스피커)은 그림에서 옆으로 비껴 보인다 — 그 깊이만큼 더 띄운다
    if(side!=='right'&&screens.some(s=>s.side===side&&(s.o.elevation<ah||(side==='back'?s.b.z1-s.b.z0:s.b.x1-s.b.x0)>.25)&&(side==='back'?Math.abs(s.o.x-room.x-c)<(s.b.x1-s.b.x0+aw)/2+.1+SIGHT[0]*(s.b.z1-s.b.z0):Math.abs(s.o.z-room.z-c)<(s.b.z1-s.b.z0+aw)/2+.1+(s.b.x1-s.b.x0)/SIGHT[0]*.5)))continue;
    out.push({x,z,r,side,c});
   }
  }
  return out;
 }
 function placeOnFloor(e,{sides,own}={}){
  const family=e.family,label=own||'p:'+family,spots=wallSpots(e.asset,sides).map(s=>{
   const object=productObject(e,s.x,s.z,s.r,0,'floor',{zone:label});if(!fits(object))return null;
   const gap=slack(box(object,e.asset),label,s.side),corner=Math.min(s.side==='back'?s.c:s.z,s.side==='back'?w-s.c:d-s.z);
   // 거리가 먼저, 그다음 모서리 가까이 · 높은 것은 앞이 가려지지 않게 뒤나 왼쪽으로
   const q=box(object,e.asset),covered=covers({x0:q.x0-room.x,x1:q.x1-room.x,z0:q.z0-room.z,z1:q.z1-room.z,y0:q.y0,y1:q.y1});
   return {object,gap,cost:(gap<0?20-gap*10:0)-Math.min(gap,.35)*3+corner*.12+(covered>.12?covered*2:0)+(s.side==='right'?(e.asset.size[1]>1.2?1.1:.25):0)+(s.side==='left'?.06:0)+(s.side!=='back'&&s.z>d-1.4?.5:0)+(keep&&s.x<1.8&&s.z<1?.7:0)}; // 손으로 더한 것은 평면도의 공간 이름표(뒤 왼쪽) 밑에 깔리지 않게
  }).filter(Boolean).sort((a,b)=>a.cost-b.cost);
  if(spots[0]&&(spots[0].gap>=0||!keep&&!makeRoom(true)))return commit(e,spots[0].object);
  if(spots[0]&&!keep)return placeOnFloor(e,{sides,own});
  let best=spots[0]||null;
  // 이어 붙인 화면은 여유가 비슷하면 뒤쪽 자리로 — 앞쪽에 서면 방을 가린다
  const tiled=!!e.asset.tile;
  for(let z=d-e.asset.size[2]/2-.1;z>e.asset.size[2]/2;z-=.2)for(let x=e.asset.size[0]/2+.05;x<w-e.asset.size[0]/2;x+=.2){const object=productObject(e,x,z,0,0,'floor',{zone:label});if(!fits(object))continue;const gap=slack(box(object,e.asset),label);if(!best||gap>best.gap+.01||tiled&&gap>best.gap-.01&&z<best.z)best={object,gap,z};}
  if(best)return commit(e,best.object);
  throw new Error(`${room.name}: ${withObject(e.asset.name)} 놓을 여유 공간이 부족해요.`);
 }
 function placeOnWall(e){
  if(room.outdoor){ // 벽이 없는 곳 — 기둥에 단다
   for(const [x,z]of [[1.2,.6],[w-1.2,.6],[w/2,.6],[1.1,2.6],[w-1.1,2.6],[1.1,4.6],[w-1.1,4.6]]){const object=post([e.family],x,z,0,{quiet:true,zone:'p:'+e.family});if(object)return object;}
   // 기둥에 달기에는 넓은 이어 붙인 화면 — 행사장의 LED 화면처럼 세워 둔다. 앞이 보이게 뒤 · 왼쪽 가장자리부터
   if(e.asset.tile){const tries=e.formed?[e]:[e,...tileFormKeys(assets,e.asset).reverse().map(key=>formed(e,key)).filter(x=>x!==e&&area(x)<area(e)-1e-6)];
    return standUpright(e,tries);}
   return placeOnFloor(e);
  }
  if(e.family==='outled'&&!e.formed){const at=[[1.2,'left'],[2.6,'left'],[3.6,'left'],[1.3,'back'],[w-1.3,'back'],[w/2,'back']].find(([c,side])=>!hung().some(s=>s.side===side&&Math.abs((side==='back'?s.o.x-room.x:s.o.z-room.z)-c)<(side==='back'?s.b.x1-s.b.x0:s.b.z1-s.b.z0)/2+1.1)&&!occupied().some(o=>o.side===side&&o.a.size[1]>.8&&(side==='back'?o.b.x0-room.x<c+1.1&&o.b.x1-room.x>c-1.1:o.b.z0-room.z<c+1.1&&o.b.z1-room.z>c-1.1)));if(at){const panel=tile(['outled'],at[1],at[0],3,1,{y:1.5});if(panel)return panel;}}
  // 타일형 제품은 기본 형태부터, 벽에 안 들어가면 더 작은 형태로 — 가구를 치워 가며 큰 면을 걸지 않는다
  const tries=e.asset.tile&&!e.formed?[e,...tileFormKeys(assets,e.asset).reverse().map(key=>formed(e,key)).filter(x=>x!==e&&area(x)<area(e)-1e-6)]:[e];
  for(const tried of tries){const placed=onWall(tried);if(placed)return placed;}
  if(!e.asset.tile)return placeOnFloor(e);
  // 걸 벽이 없으면 세워 둔다(제품을 빼지는 않는다) — 이어 붙인 화면은 앞이 보이게 뒤 · 왼쪽 벽 앞에, 기본 형태가 안 들어가면 더 작은 형태로
  return standUpright(e,tries);
 }
 /** 이어 붙인 화면을 세워 둔다 — 뒤 · 왼쪽 벽 앞에(앞이 보이게), 큰 형태부터. 한 줄 띠는 세우지 않는다(바닥에 놓인 띠는 화면 구실을 못 한다) */
 function standUpright(e,tries){
  const upright=tries.filter(t=>!t.asset.tile.strip);
  for(const tried of upright){const spot=wallSpots(tried.asset,['back','left']).map(s=>productObject(tried,s.x,s.z,s.r,0,'floor',{zone:'p:'+e.family})).find(fits);if(spot)return commit(tried,spot);}
  return standAnywhere(e,upright);
 }
 /** 이어 붙인 화면을 걸 벽도, 앞이 보이게 세울 자리도 없을 때.
  *  형태를 골라 더한 것(formed)은 그 형태가 들어갈 자리가 없다고 알린다 — 보는 쪽에 등을 돌려 세우거나 다른 형태로 바꿔 놓지 않는다.
  *  그 밖에는(구성 · 예전 저장본 올리기) 제품을 빼지 않도록 가장 작은 면을 빈 곳에 앞(보는 쪽)을 보게 세운다 — 오른쪽 벽 앞에는 세우지 않는다(등이 보인다) */
 function standAnywhere(e,tries){
  if(e.formed||!tries.length)throw new Error(`${room.name}: ${withObject(e.asset.name+(e.asset.formOf?' '+spatialFormLabel(e.asset):''))} 놓을 여유 공간이 부족해요.`); // 고른 형태를 함께 적는다(「비디오월 VM55B 4×3을 …」)
  return placeOnFloor(tries.at(-1),{sides:['back','left']});
 }
 function onWall(e){
  const [aw,ah,ad]=e.asset.size,screens=hung(),spots=[];
  // 이어 붙인 면은 낱장보다 훨씬 높다 — 가운데를 1.52 m 에 두면 아래가 벽 앞의 의자 · 낮은 장(0.9 m 안팎)에 걸린다. 아래를 0.95 m 로 올리되 벽 위로 솟지 않게
  const usual=e.family==='hood'?1.62:e.family==='controller'?1.35:e.asset.tile?Math.max(.05,Math.min(Math.max(1.52-ah/2,.95),TOP-ah)):Math.max(.05,Math.min(1.52-ah/2,room.height-ah-.08));
  // 타일형 화면이 벽 앞의 것(책상 위 모니터 · 카운터 · 낮은 장)에 걸리면 그 위로 올려 건다 — 방 높이 안에서, 가장 덜 올린 높이로. 벽은 화면 높이까지 그려진다(room-shell.js)
  const heights=[usual];if(e.asset.tile)for(let y=usual+.1;y<=room.height-ah-.12+1e-6;y+=.1)heights.push(Math.round(y*100)/100);
  for(const elevation of heights){
   const tall=occupied().filter(o=>o.a.size[1]>(e.asset.tile?Math.max(1.25,elevation-.05):1.25)); // 올려 건 화면은 그 아래까지 오는 가구에 가리지 않는다
   for(const side of ['back','left'])for(let c=aw/2+.12;c<=(side==='back'?w:d-1.1)-aw/2-.1;c+=.1){
    const object=productObject(e,side==='back'?c:ad/2+.012,side==='back'?ad/2+.012:c,side==='back'?0:270,elevation,'wall',{zone:'p:'+e.family}),b=box(object,e.asset);
    if(!fits(object)||tall.some(o=>o.side===side&&(side==='back'?planGap({...b,z0:0,z1:9},{...o.b,z0:0,z1:9}):planGap({...b,x0:0,x1:9},{...o.b,x0:0,x1:9}))<.05))continue;
    const gap=Math.min(...screens.filter(s=>s.side===side).map(s=>planGap(b,s.b)),2);
    if(gap<.12)continue;
    spots.push({object,cost:(side==='left'?.8:0)+Math.abs(gap-.45)*.4+Math.abs(c-(side==='back'?w:d)/2)*.1});
   }
   if(spots.length)break;
  }
  spots.sort((a,b)=>a.cost-b.cost);if(spots[0])return commit(e,spots[0].object);
  for(const elevation of heights)for(let c=aw/2+.1;c<w-aw/2;c+=.1){const object=productObject(e,c,ad/2+.012,0,elevation,'wall',{zone:'p:'+e.family});if(fits(object))return commit(e,object);}
  return null;
 }
 // 상판 제품의 받침 — 제품보다 넓은 것 가운데 가장 작은 것. 주방 제품은 작업대, 나머지는 수납장 · 책상
 const STANDS={kitchen:['worktop-60','worktop-90','worktop-120','worktop-180','table-packing'],other:['table-side','cabinet-office-low','worktop-60','desk-compact','worktop-120','table-packing']};
 const standFor=e=>{const [aw,,ad]=e.asset.size;if(e.family==='kiosk'&&furniture('kiosk-stand'))return furniture('kiosk-stand');if(e.family==='speaker'&&furniture('speaker-stand'))return furniture('speaker-stand');
  const list=STANDS[['induction','oven','microwave','water'].includes(e.family)?'kitchen':'other'].map(furniture).filter(Boolean);return list.find(a=>a.size[0]>=aw&&a.size[2]>=ad)||list.find(a=>a.size[0]>=ad&&a.size[2]>=aw)||list.at(-1);};
 const TOPS={induction:['counter','island'],oven:['counter','island'],microwave:['counter','cabinet','table'],water:['counter','cabinet','table'],kiosk:['decor','counter','reception','table'],monitor:['desk','reception','counter','conference','table','cabinet'],allinone:['desk','reception','counter','conference','table','cabinet'],desktop:['desk','reception','counter','conference','table','cabinet'],speaker:[]};
 // 싱크볼 · 화구 · 배식대 위에는 제품을 올리지 않는다
 const NOT_A_TOP=/:(worktop-sink|sink|sink-steel|range-steel|serving-line|buffet-table)$/;
 function placeOnTop(e){
  const [aw,,ad]=e.asset.size,kinds=TOPS[e.family]||['desk','reception','counter','table','roundtable','conference','island','coffeetable','cabinet'];
  const hosts=inRoom().filter(o=>{const a=assetOf(o);return standsOnFloor(o,a)&&!a.productId&&a.assetGroup!=='people'&&!NOT_A_TOP.test(o.assetId)&&(kinds.includes(a.kind)||a.supportSurface==='stand'&&e.family!=='speaker')&&(a.supportSurfaceHeight??a.size[1])<=1.25;})
   .map(o=>({o,used:inRoom().filter(x=>x.supportId===o.id&&assetOf(x).productId).length,rank:Math.max(0,kinds.indexOf(assetOf(o).kind))})).sort((a,b)=>a.used-b.used||a.rank-b.rank);
  for(const {o:host}of hosts){const s=assetOf(host);
   for(const [nx,nz]of [[0,.12],[-.3,.12],[.3,.12],[-.3,-.2],[.3,-.2],[0,-.25]]){const placed=tryTop(e,host,nx*s.size[0],nz*s.size[2]);if(placed)return placed;}}
  // 올릴 곳이 없으면 그 제품만의 받침을 벽 쪽에 하나 둔다
  const stand=standFor(e),label='p:'+e.family;void aw;void ad;
  const at=(x,z,r,side)=>({o:{id:'',assetId:stand.id,roomId:room.id,x:round(room.x+x),z:round(room.z+z),rotation:r,elevation:0,zone:label},side});
  let spots=wallSpots(stand).map(s=>at(s.x,s.z,s.r,s.side)).filter(s=>fits(s.o));
  if(!spots.length)for(let z=.5;z<d-.5;z+=.25)for(let x=.5;x<w-.5;x+=.25){const s=at(x,z,0);if(fits(s.o))spots.push(s);}
  spots=spots.map(({o,side})=>({o,gap:slack(box(o,stand),label,side)})).sort((a,b)=>Math.min(b.gap,.2)-Math.min(a.gap,.2));
  if(spots[0]?.gap<0&&makeRoom(true))return placeOnTop(e);
  for(const {o}of spots){const host=push({...o,id:fresh(`${room.id}-f`,()=>nf++),...(familyMount(e.asset)==='hand'?{spare:true}:{})}),placed=tryTop(e,host,0,0);if(placed)return placed;scene.objects.splice(scene.objects.indexOf(host),1);}
  throw new Error(`${room.name}: ${e.asset.name}의 거치 가구를 놓을 공간이 부족해요.`);
 }
 function tryTop(e,host,dx,dz){
  const t=rad(host.rotation||0),h=local(host),object=productObject(e,h.x+dx*Math.cos(t)-dz*Math.sin(t),h.z+dx*Math.sin(t)+dz*Math.cos(t),host.rotation||0,top(host)+.004,'surface',{zone:host.zone,supportId:host.id});
  return onTop(object,host)&&fits(object)?commit(e,object):null;
 }
 /** 수량이 여럿인 비디오월 · LED — 빈 벽에 한 면으로 이어 붙인다 */
 const ARRAYS=new Set(['videowall','led','outled']);
 function placeArray(e){
  const [pw,ph]=e.asset.size,n=Math.min(e.left,36);
  for(const rows of [3,2,1])if(n%rows===0||rows===1)for(const side of ['back','left']){
   const cols=Math.ceil(n/rows),length=side==='back'?w:d;if(cols*pw>length-.3||rows*ph>room.height-.4)continue;
   for(let at=cols*pw/2+.12;at<=length-cols*pw/2-.12+1e-6;at+=.2){
    const probe=productObject(e,side==='back'?at:.05,side==='back'?.05:at,side==='back'?0:270,1.5-rows*ph/2,'wall'),half=cols*pw/2,b=side==='back'?{x0:room.x+at-half,x1:room.x+at+half}:{z0:room.z+at-half,z1:room.z+at+half};void probe;
    const blocked=inRoom().some(o=>{const a=assetOf(o),q=box(o,a);if((o.elevation||0)+a.size[1]<1.5-rows*ph/2)return false;return side==='back'?q.z0-room.z<.9&&q.x0<b.x1+.1&&q.x1>b.x0-.1:q.x0-room.x<.9&&q.z0<b.z1+.1&&q.z1>b.z0-.1;});
    if(!blocked)return tile([e.family],side,at,cols,rows,{y:1.5});
   }
  }
  return null;
 }
 /** 뒷벽 줄에 들지 못한 천장 제품 — 빈 천장 어디든 */
 function placeOnCeiling(e){
  const [aw,ah,ad]=e.asset.size;
  for(const turn of [0,90]){const hw=(turn?ad:aw)/2,hd=(turn?aw:ad)/2;for(let z=hd+.06;z<=d-hd-.06;z+=.2)for(let x=hw+.06;x<=w-hw-.06;x+=.2){const object=productObject(e,x,z,turn,ceilingY('back',x,hw*2,ah),'ceiling',{zone:'ceiling'});if(fits(object))return commit(e,object);}}
  throw new Error(`${room.name}: ${withObject(e.asset.name)} 놓을 여유 공간이 부족해요.`);
 }
 /** 자리가 모자라면 제품이 없는 묶음부터 비운다 — 화분 · 책장 같은 장식이 먼저, 사람이 쓰는 묶음은 마지막이다 */
 function makeRoom(decorOnly=false){
  if(keep)return false;
  const zones=new Map();for(const o of inRoom()){const key=o.zone||o.id;if(!zones.has(key))zones.set(key,[]);zones.get(key).push(o);}
  const list=[...zones].filter(([,objects])=>objects.some(o=>standsOnFloor(o,assetOf(o)))&&!objects.some(o=>assetOf(o).productId)).map(([key,objects])=>({key,objects,people:staging.filter(s=>s.zone===key).length})).filter(z=>!decorOnly||!z.people).sort((a,b)=>a.people-b.people||a.objects.length-b.objects.length);
  const chosen=list[0];if(!chosen)return false;
  miss('group given up',chosen.key+' ('+chosen.objects.map(o=>assetOf(o).name).join(', ')+')',0,0); // 설계를 살피는 도구가 읽는다 — 조용히 사라지면 모른다
  const gone=new Set(chosen.objects.map(o=>o.id));scene.objects=scene.objects.filter(o=>!gone.has(o.id));
  for(let i=staging.length-1;i>=0;i--)if(staging[i].zone===chosen.key||gone.has(staging[i].host))staging.splice(i,1);
  return true;
 }
 /** 설계가 자리를 정하지 않은 제품을 제품군에 맞는 곳에 놓는다. 천장 제품은 맨 나중 — 다른 것이 다 놓인 뒤라야 스피커나 키 큰 제품과 겹쳐 보이지 않는 벽 위를 고를 수 있다 */
 function rest(){
  for(const e of pool)while(e.left>0&&(!e.each||!e.placed)){
   // 타일형은 설계가 건 면이 그 방의 화면이다 — 수량(예전 저장본에 남은 낱장 수 6 · 12 …)만큼 더 걸지 않는다. 설계에 자리가 없을 때만 한 면을 건다
   if(e.asset.tile&&e.placed){e.left=0;break;}
   const mount=e.family==='speaker'&&e.asset.size[1]<.9?'surface':familyMount(e.asset); // 스피커는 바닥이 아니라 스탠드 위에
   if(mount==='ceiling')break;
   if(ARRAYS.has(e.family)&&!e.asset.tile&&!e.each&&e.left>1&&placeArray(e))continue; // 타일형 제품은 오브젝트가 이미 이어 붙인 한 면이다
   try{if(mount==='floor')placeOnFloor(e);else if(mount==='wall')placeOnWall(e);else placeOnTop(e);}catch(error){if(!makeRoom())throw error;continue;}
   if(e.each)break;
  }
  ceiling();
  for(const e of pool)while(e.left>0&&(!e.each||!e.placed)&&familyMount(e.asset)==='ceiling')placeOnCeiling(e);
 }
 const api={w,d,room,capacity,hint,atLeast,industry:scene.industry,scene,assets,staging,served:[],zone:setZone,f,pin,p,on,wall,row,tile,line,ceiling,mountOn,post,unit,span,seats,prop,table,desk,screen,face,watch,sit,bed,front,stand,ride,floor,act,has,count,rest,placeOnFloor,placeOnWall,placeOnTop,entryOf,local,top,inRoom,box:o=>box(o,assetOf(o)),size:name=>furniture(name)?.size,
  door:{x0:w/2-DOOR.half,x1:w/2+DOOR.half,z:d-DOOR.depth}};
 return api;
}
