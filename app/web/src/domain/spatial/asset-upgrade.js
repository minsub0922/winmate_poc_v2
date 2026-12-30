import {addAsset,canPlace,objectBounds,sceneHash,validateScene} from './scene.js';
import {sameProduct,tileForm,tileFormKeys,tileShapes} from './tile-forms.js';

const drawn=(library,id)=>{const asset=library.assets.find(a=>a.id===id);return asset?JSON.stringify([asset,library.recipes?.[asset.recipe]]):null;};
/** 저장된 판과 지금 판에서 이 조감도의 물건이 하나라도 다르게 그려지는가 (판 번호는 배치 엔진만 바뀌어도 달라진다) */
export function spatialAssetsDiffer(scene,library,current){
  if(!scene||!library||!current||library.sourceHash===current.sourceHash)return false;
  return [...new Set(scene.objects.map(o=>o.assetId))].some(id=>drawn(library,id)!==drawn(current,id));
}

const turn=(x,z,deg)=>{const t=deg*Math.PI/180;return [x*Math.cos(t)-z*Math.sin(t),x*Math.sin(t)+z*Math.cos(t)];};
const round4=n=>Math.round(n*1e4)/1e4;
/** 사람을 다른 오브젝트에 옮겨 붙인다 — 선 자리 · 보는 쪽은 그대로(붙은 오브젝트에서 잰 값만 바뀐다). 너무 멀면(4 m — 검증 한계) null */
function adopt(person,from,to){
  if(!Array.isArray(person.offset))return {...person};
  const [ox,oz]=turn(person.offset[0],person.offset[2],from.rotation||0),[dx,dz]=turn(from.x+ox-to.x,from.z+oz-to.z,-(to.rotation||0));
  const offset=[dx,person.offset[1]+(from.elevation||0)-(to.elevation||0),dz].map(round4);
  if(offset.some(n=>Math.abs(n)>4))return null;
  return {...person,offset,rotation:(((from.rotation||0)+(person.rotation||0)-(to.rotation||0))%360+360)%360};
}
/** 옮겨 붙인 사람은 표시해 둔다(adopted) — 검증에 걸리면 그 사람만 빼고 다시 본다(upgradeSpatialAssets). 한 오브젝트에 넷까지 */
const attach=(target,person,from)=>{const copy=adopt(person,from,target);if(copy&&(target.people?.length||0)<4)(target.people||=[]).push({...copy,adopted:true});};
const placeOf=o=>({x:o.x,z:o.z,rotation:o.rotation,elevation:o.elevation});
const HOSTS_ONLY_A_SCREEN=new Set(['furniture:screen-post']); // 화면을 달려고 세운 받침 — 화면이 떠나면 함께 치운다
/**
 * 예전 판에서 낱장이던 타일형 사이니지(LED 캐비닛 · 비디오월 패널)의 오브젝트를 이어 붙인 오브젝트로 바꾼다 — 지금 판에는 낱장 오브젝트가 없다(tile-forms.js).
 *   1. 같은 벽 · 같은 받침에서 가까이(낱장의 3/4 안쪽으로 띄워) 걸려 있던 낱장들이 한 묶음이다. 묶음은 차지하던 넓이에 가장 가까운 형태로 그 가운데에 둔다.
 *      새 크기가 옆의 것과 겹치면 조금 올리거나 벽을 따라 옮기고, 그래도 겹치면 다음으로 가까운 형태로.
 *   2. 혼자 걸려 있던 낱장은 면이 되지 않는다(수량은 면의 수가 아니다 — 낱장 여섯이 면 여섯이 되면 안 된다). 그 방에 같은 제품의 면이 생겼으면 거기에 합치고,
 *      낱장들뿐이던 방은 그 수에 가까운 한 면으로 모은다(사람이 쓰던 낱장의 자리부터).
 *   3. 제자리에 아무것도 들어가지 않은 방은 그 제품의 면 하나를 빈 벽에 다시 건다(upgradeSpatialAssets 가 addAsset 으로).
 *   화면에 붙어 서 있던 사람 · 화면을 쓰던 사람 · 바라보던 의자는 남은 면으로 이어 준다(선 자리는 그대로).
 * @returns again: 자리를 다시 찾아야 하는 것 [{assetId, roomId, links, people}] · adoptions: 다른 면으로 옮겨 붙일 사람 [{to, person, from}](자리를 다 잡은 뒤에 붙인다)
 */
function joinTileObjects(next,assets,previous){
  const rooms=Object.fromEntries(next.rooms.map(r=>[r.id,r])),groups=new Map(),buckets=new Map(),moved=new Map(),again=[],adoptions=[];
  for(const o of next.objects){
    const asset=assets[o.assetId],old=previous[o.assetId];if(!asset?.tile||!old||old.tile||o.mount==='held'||!rooms[o.roomId])continue;
    const key=[o.roomId,o.assetId,o.supportId||'',((o.rotation||0)%360+360)%360,o.mount||''].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
  }
  // 1. 묶음을 찾는다 — 벽을 따라 잰 자리(a) · 벽에서 떨어진 거리(n) · 높이(e)
  for(const list of groups.values()){
    const base=assets[list[0].assetId],[pw,ph,pd]=previous[base.id].size,[uw,uh]=base.tile.unit,room=rooms[list[0].roomId],t=(list[0].rotation||0)*Math.PI/180,cos=Math.cos(t),sin=Math.sin(t);
    const items=list.map(o=>({o,a:o.x*cos+o.z*sin,n:-o.x*sin+o.z*cos,e:o.elevation||0})),seen=new Set();
    for(const first of items){
      if(seen.has(first))continue;
      const members=[first];seen.add(first);
      for(let i=0;i<members.length;i++)for(const other of items)if(!seen.has(other)&&Math.abs(other.n-members[i].n)<=.06&&Math.abs(other.a-members[i].a)<=pw*1.75+1e-6&&Math.abs(other.e-members[i].e)<=ph*1.75+1e-6){seen.add(other);members.push(other);}
      const a0=Math.min(...members.map(c=>c.a)),a1=Math.max(...members.map(c=>c.a)),e0=Math.min(...members.map(c=>c.e)),e1=Math.max(...members.map(c=>c.e));
      // 맨 윗줄 왼쪽이 묶음의 머리 — 다른 낱장들이 가리키던 것이 있으면 그것
      const order=[...members].sort((p,q)=>q.e-p.e||p.a-q.a),head=(members.find(c=>members.some(x=>x.o.facing?.activity==='array'&&x.o.facing.targetId===c.o.id))||order[0]).o;
      const key=room.id+'|'+base.id;if(!buckets.has(key))buckets.set(key,{base,room,clusters:[]});
      // cols · rows 는 차지하던 넓이를 지금 낱장으로 센 것 — 예전 판의 낱장 크기가 달랐어도(추정 치수였던 The Wall 캐비닛) 면의 크기가 이어진다
      buckets.get(key).clusters.push({base,room,cos,sin,pd,members,order,head,cols:(a1-a0+pw)/uw,rows:(e1-e0+ph)/uh,centre:(a0+a1)/2,middle:(e0+e1+ph)/2,n:members.reduce((sum,c)=>sum+c.n,0)/members.length});
    }
  }
  if(!buckets.size)return {again,adoptions};
  // 2. 낱장을 모두 걷어 낸 뒤 놓는다 — 겹침은 새 크기끼리 견준다
  const all=[...buckets.values()].flatMap(b=>b.clusters),gone=new Set(all.flatMap(c=>c.members.map(m=>m.o.id))),first=next.objects.findIndex(o=>gone.has(o.id)),placed=[];
  const referred=new Set(next.objects.flatMap(o=>[o.facing?.activity!=='array'&&o.facing?.targetId,...(o.people||[]).flatMap(p=>[...(p.uses||[]),p.targetId])]).filter(Boolean));
  next.objects=next.objects.filter(o=>!gone.has(o.id));
  /** 묶음 c 의 자리에 shapes 를 차례로 놓아 본다 — 놓이면 만든 오브젝트들, 아니면 null */
  const place=(c,shapes)=>{
    const {base,room,cos,sin,head}=c;
    const build=({form,cols:ux,rows:uy},slide,lift)=>{
      const asset=tileForm(assets,base,form),[fw,fh,fd]=asset.size,height=uy*fh,bottom=Math.max(.05,Math.min(c.middle-height/2+lift,room.height-height-.06)),made=[];
      for(let r=0;r<uy;r++)for(let col=0;col<ux;col++){
        const a=c.centre+slide+(col-(ux-1)/2)*fw,n=c.n+(fd-c.pd)/2,e=bottom+(uy-1-r)*fh;
        made.push({...head,id:'tile-'+made.length,assetId:asset.id,x:a*cos-n*sin,z:a*sin+n*cos,elevation:e,people:undefined,facing:undefined,a,e,n});
      }
      // 방 밖으로 나가면 묶음째 안으로 들인다
      const edge=.006,box=made.map(o=>objectBounds(o,assets)),dx=Math.max(0,room.x+edge-Math.min(...box.map(b=>b.x)))-Math.max(0,Math.max(...box.map(b=>b.x+b.w))-(room.x+room.width-edge)),dz=Math.max(0,room.z+edge-Math.min(...box.map(b=>b.z)))-Math.max(0,Math.max(...box.map(b=>b.z+b.d))-(room.z+room.depth-edge));
      for(const o of made){o.x+=dx;o.z+=dz;o.a+=dx*cos+dz*sin;o.n+=-dx*sin+dz*cos;}
      return made;
    };
    const fits=made=>{const taken=[...next.objects];for(const o of made){if(!canPlace(o,room,taken,assets,{preserveAisle:false,respectManualPlacement:true}))return false;taken.push(o);}return true;};
    // 받침에 단 것은 제자리만, 벽에 건 것은 조금 올리거나 벽을 따라 1.6 m 까지 옮겨 본다 — 덜 움직이는 것부터
    const moves=head.supportId?[[0,0]]:[0,...Array.from({length:16},(_,i)=>[(i+1)*.1,-(i+1)*.1]).flat()].flatMap(slide=>[0,.1,.2,.3,.4,.5,.6].map(lift=>[slide,lift])).sort((p,q)=>Math.abs(p[0])+p[1]-Math.abs(q[0])-q[1]);
    for(const shape of shapes)for(const [slide,lift]of moves){const made=build(shape,slide,lift);if(fits(made))return made;}
    return null;
  };
  /** 놓인 것을 장면에 넣는다 — 머리부터 예전 id 를 물려받아 화면을 쓰던 사람 · 바라보던 의자가 그대로 이어진다 */
  const settle=(c,made)=>{
    const {head}=c,ids=[head.id,...c.order.map(m=>m.o.id).filter(id=>id!==head.id)];made.forEach((o,i)=>{o.id=ids[i];});
    for(const o of made.slice(1))o.facing={activity:'array',targetId:made[0].id,moveWithTarget:true};
    if(head.facing&&head.facing.activity!=='array')made[0].facing=head.facing;
    for(const m of c.members){
      const target=made.reduce((best,o)=>Math.abs(o.a-m.a)+Math.abs(o.e-m.e)<Math.abs(best.a-m.a)+Math.abs(best.e-m.e)?o:best,made[0]);moved.set(m.o.id,target.id);
      // 화면에 붙어 선 사람은 화면이 옮겨 가도 제자리에
      for(const person of m.o.people||[]){const copy={...person};if(Array.isArray(copy.offset))copy.offset=[copy.offset[0]+m.a-target.a,copy.offset[1]+m.e-target.e,copy.offset[2]+m.n-target.n].map(round4);(target.people||=[]).push(copy);}
    }
    for(const o of made){if(!o.people)delete o.people;if(!o.facing)delete o.facing;delete o.a;delete o.e;delete o.n;o.x=round4(o.x);o.z=round4(o.z);o.elevation=round4(o.elevation);}
    next.objects.push(...made);placed.push(...made);return made;
  };
  const busy=c=>c.members.some(m=>m.o.people?.length||referred.has(m.o.id));
  for(const {base,room,clusters} of buckets.values()){
    const [uw,uh]=base.tile.unit,walls=[],left=[];
    const shapesFor=c=>{
      const along=Math.abs(c.sin)<.5?room.width:room.depth,host=c.head.supportId&&next.objects.find(o=>o.id===c.head.supportId),limit=host?Math.max(assets[host.assetId]?.size[0]||0,c.cols*uw)+.2:along-.02;
      // 바닥에 세워져 있던 묶음은 한 줄 띠로 바꾸지 않는다(바닥에 놓인 띠는 화면 구실을 못 한다)
      const upright=c.head.mount!=='wall';
      return tileShapes(assets,base,c.cols,c.rows,{maxWidth:limit,maxHeight:room.height-.12}).filter(s=>s.cols*s.rows<=c.members.length&&s.c<=Math.ceil(c.cols-1e-6)+2&&s.r<=Math.ceil(c.rows-1e-6)+1&&!(upright&&tileForm(assets,base,s.form).tile.strip)).slice(0,8);
    };
    // 묶음(둘 이상)은 저마다 제자리의 면으로 — 큰 것부터
    for(const c of clusters.filter(c=>c.members.length>1).sort((p,q)=>q.members.length-p.members.length)){const made=place(c,shapesFor(c));if(made)walls.push(settle(c,made));else left.push(c);}
    const lone=clusters.filter(c=>c.members.length===1).sort((p,q)=>busy(q)-busy(p));
    if(!walls.length&&lone.length){
      // 낱장들뿐이던 방 — 그 수에 가까운 한 면으로 모은다(띠가 아닌 형태). 사람이 쓰던 낱장의 자리부터 놓아 본다
      const total=clusters.reduce((n,c)=>n+c.members.length,0),keys=tileFormKeys(assets,base).filter(key=>!tileForm(assets,base,key).tile.strip),panels=key=>{const f=tileForm(assets,base,key).tile;return f.cols*f.rows;};
      const wanted=[...keys].sort((p,q)=>Math.abs(panels(p)-total)-Math.abs(panels(q)-total)||panels(p)-panels(q))[0],shapes=[wanted,...keys.filter(key=>panels(key)<panels(wanted)).reverse()].map(form=>({form,cols:1,rows:1}));
      for(const c of lone){
        const along=Math.abs(c.sin)<.5?room.width:room.depth,host=c.head.supportId&&next.objects.find(o=>o.id===c.head.supportId),limit=host?(assets[host.assetId]?.size[0]||0)+.2:along-.02;
        const made=place(c,shapes.filter(s=>tileForm(assets,base,s.form).size[0]<=limit+1e-6));if(made){walls.push(settle(c,made));break;}
      }
    }
    const rest=[...left,...lone].filter(c=>!c.members.some(m=>moved.has(m.o.id)));
    if(!rest.length)continue;
    // 화면이 떠난 받침(화면만 달려고 세운 기둥)은 치운다
    for(const c of rest){const host=c.head.supportId&&next.objects.find(o=>o.id===c.head.supportId);if(host&&HOSTS_ONLY_A_SCREEN.has(host.assetId)&&!next.objects.some(o=>o.supportId===host.id)&&!host.people?.length)next.objects=next.objects.filter(o=>o!==host);}
    if(walls.length){
      // 남은 낱장 · 제자리에 안 들어간 묶음은 그 방의 면에 합친다 — 가장 가까운 면으로 연결을 잇고, 붙어 서 있던 사람은 선 자리 그대로 옮겨 붙인다
      const units=walls.flat();
      for(const c of rest)for(const m of c.members){
        const target=units.reduce((best,o)=>Math.hypot(o.x-m.o.x,o.z-m.o.z)<Math.hypot(best.x-m.o.x,best.z-m.o.z)?o:best,units[0]);moved.set(m.o.id,target.id);
        for(const person of m.o.people||[])adoptions.push({to:target.id,person,from:placeOf(m.o)});
      }
    }else{
      // 제자리에 아무것도 들어가지 않았다 — 그 방에서 자리를 다시 찾는다(면 하나)
      const members=rest.flatMap(c=>c.members);for(const m of members)moved.set(m.o.id,null);
      again.push({assetId:base.id,roomId:room.id,ids:new Set(members.map(m=>m.o.id)),links:[],people:members.flatMap(m=>(m.o.people||[]).map(person=>({person,from:placeOf(m.o)})))});
    }
  }
  // 놓은 것을 낱장이 있던 자리(목록 순서)로 — 그리는 순서 · 번호가 크게 달라지지 않게
  if(placed.length){const set=new Set(placed);next.objects=next.objects.filter(o=>!set.has(o));next.objects.splice(Math.min(first,next.objects.length),0,...placed);}
  // 3. 사라진 낱장을 가리키던 것 — 그 자리를 맡은 오브젝트로. 자리를 다시 찾는 것은 끊어 두었다가 다시 건 뒤에 잇는다(links)
  const to=id=>moved.has(id)?moved.get(id):id,waiting=id=>again.find(item=>item.ids.has(id));
  for(const o of next.objects){
    if(o.supportId&&moved.has(o.supportId)){if(to(o.supportId))o.supportId=to(o.supportId);else delete o.supportId;}
    if(o.facing?.targetId&&moved.has(o.facing.targetId)&&o.facing.activity!=='array'){if(to(o.facing.targetId))o.facing={...o.facing,targetId:to(o.facing.targetId)};else{waiting(o.facing.targetId)?.links.push({id:o.id,facing:o.facing});delete o.facing;}}
    for(const [index,person]of(o.people||[]).entries())if(person.uses?.some(id=>moved.has(id))){for(const id of person.uses)if(moved.has(id)&&!to(id))waiting(id)?.links.push({id:o.id,index});person.uses=[...new Set(person.uses.map(to).filter(Boolean))];}
  }
  return {again,adoptions};
}
/** 다시 건 면(head)에 끊어 두었던 연결을 잇는다 */
function relink(next,item,head){
  for(const link of item.links){
    const o=next.objects.find(x=>x.id===link.id);if(!o)continue;
    if(link.facing)o.facing={...link.facing,targetId:head.id};
    else if(o.people?.[link.index]){const person=o.people[link.index];person.uses=[...new Set([...(person.uses||[]),head.id])];}
  }
}

// Keep edited coordinates and immutable old asset revisions. A larger measured
// product must pass real placement validation before the revision is adopted.
export function upgradeSpatialAssets(scene,library,previousLibrary){
  let next=structuredClone(scene);const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),rooms=Object.fromEntries(next.rooms.map(r=>[r.id,r]));
  const previous=Object.fromEntries((previousLibrary?.assets||[]).map(a=>[a.id,a]));
  next.assetRevision=library.sourceHash;next.assetVersion=library.version;
  const {again,adoptions}=joinTileObjects(next,assets,previous),joined=new Set(next.objects.filter(o=>assets[o.assetId]?.tile&&previous[o.assetId.split('~')[0]]&&!previous[o.assetId.split('~')[0]].tile).map(o=>o.id));
  for(const object of next.objects){
    const asset=assets[object.assetId],room=rooms[object.roomId];if(!asset||!room)throw new Error('업데이트할 제품·공간 정보를 찾지 못했습니다.');
    if(joined.has(object.id))continue; // 이어 붙인 형태로 이미 자리를 잡았다
    if(previous[asset.id]?.size.every((n,i)=>Math.abs(n-asset.size[i])<.000001))continue;
    if(object.mount==='ceiling')object.elevation=Math.max(0,room.height-asset.size[1]-.12);
    else if(object.mount==='wall')object.elevation=Math.max(0,Math.min(object.elevation,room.height-asset.size[1]-.12));
    const b=objectBounds(object,assets);
    if(b.x<room.x+.12)object.x+=room.x+.12-b.x;
    else if(b.x+b.w>room.x+room.width-.12)object.x-=b.x+b.w-(room.x+room.width-.12);
    if(b.z<room.z+.12)object.z+=room.z+.12-b.z;
    else if(b.z+b.d>room.z+room.depth-.12)object.z-=b.z+b.d-(room.z+room.depth-.12);
  }
  // 제자리에 들어가지 않은 타일형 화면은 그 공간의 빈 벽을 다시 찾아 건다 — 방마다 제품마다 면 하나
  try{for(const item of again){
    const before=new Set(next.objects.map(o=>o.id));next=addAsset(next,item.assetId,item.roomId,library);
    const head=next.objects.find(o=>!before.has(o.id)&&o.roomId===item.roomId&&sameProduct(o.assetId,item.assetId));
    if(head){relink(next,item,head);for(const {person,from}of item.people)adoptions.push({to:head.id,person,from});}
  }}
  catch(error){throw new Error('새 실측 크기에 맞게 배치를 조정해야 합니다. 조감도 만들기로 다시 배치해 주세요. '+error.message);}
  // 떠난 낱장에 붙어 서 있던 사람을 남은 면으로 옮겨 붙인다 — 검증에 걸리면(다른 것과 겹침 · 붙을 수 없는 자리) 그 사람들만 빼고 다시 본다
  for(const {to,person,from}of adoptions){const target=next.objects.find(o=>o.id===to);if(target)attach(target,person,from);}
  const adopted=()=>next.objects.filter(o=>o.people?.some(p=>p.adopted));
  let {errors}=validateScene(next,library);
  if(errors.length&&adopted().length){for(const o of adopted()){o.people=o.people.filter(p=>!p.adopted);if(!o.people.length)delete o.people;}({errors}=validateScene(next,library));}
  for(const o of adopted())for(const p of o.people)delete p.adopted;
  if(errors.length)throw new Error('새 실측 크기에 맞게 배치를 조정해야 합니다. 조감도 만들기로 다시 배치해 주세요. '+errors[0]);
  next.revision=(scene.revision||0)+1;next.contentHash=sceneHash(next);return next;
}
