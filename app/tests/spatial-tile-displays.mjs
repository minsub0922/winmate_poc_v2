// 타일형 사이니지(LED 캐비닛 · 비디오월 패널) — 오브젝트는 낱장이 아니라 여러 장을 이어 붙인 한 면이고, 제품마다 형태가 셋(+ 한 줄 띠)이다.
//   판정 표: app/data/spatial/tile-displays.json · 만드는 곳: app/scripts/build_spatial_products.py · 형태 고르기: web/src/domain/spatial/tile-forms.js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {productFamily} from '../web/src/domain/spatial/product-families.js';
import {baseAssetId,productIdOf,sameProduct,tileForm,tileFormKeys,tileShape,tileShapes,tileSmallest} from '../web/src/domain/spatial/tile-forms.js';
import {createScene,addAsset,validateScene} from '../web/src/domain/spatial/scene.js';
import {createSceneFromForm,studioFormFromScene,studioDocumentFromTemplate} from '../web/src/domain/spatial/studio-form.js';
import {upgradeSpatialAssets} from '../web/src/domain/spatial/asset-upgrade.js';
import {groupSpatialAssets,spatialAssetLabel} from '../web/src/domain/spatial/catalog.js';
import {replaceRoomTemplate} from '../web/src/domain/spatial/room-template.js';
import {mentionedProductChoices} from '../web/src/domain/spatial/product-mentions.js';

const read=file=>JSON.parse(fs.readFileSync(new URL(file,import.meta.url)));
const library=read('../data/spatial/library.json'),table=read('../data/spatial/tile-displays.json'),scenes=read('../data/spatial/scenes.json');
const assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),tiles=library.assets.filter(a=>a.tile),bases=tiles.filter(a=>!a.formOf);
const JOINED=new Set(['videowall','led','outled']);
const near=(a,b,tolerance=.002)=>Math.abs(a-b)<=tolerance;

test('판정: 여러 장을 잇는 제품은 표에 적힌 타일형 제품뿐이고, LED · 비디오월 계열의 화면은 모두 판정돼 있다',()=>{
  assert.deepEqual(bases.map(a=>a.productId).sort(),Object.keys(table.products).sort(),'타일형 오브젝트 = 표의 products');
  for(const id of Object.keys(table.single)){assert(assets['product:'+id],id+' 는 제품 목록에 있다');assert(!assets['product:'+id].tile,id+' 는 낱장이 아니라 완성된 한 대다');assert(!table.products[id],id+' 가 두 쪽에 다 있다');}
  // 이어 붙이는 제품군에는 타일형만 — 이름에 LED 가 있어도 완성된 TV · 올인원은 들어가지 않는다
  for(const a of library.assets)if(a.productId&&JOINED.has(productFamily(a)))assert(a.tile,`${a.productId} ${a.name}: ${productFamily(a)} 제품군인데 타일형이 아니다`);
  // 새 디스플레이가 들어오면 여기서 걸린다 — 이름과 상관없이 모든 디스플레이 제품(kind display)이 표의 세 목록 가운데 한 곳에 있어야 한다.
  //   원 제품의 사양 · 사진을 보고 products(타일) · single(헷갈리기 쉬운 완성품) · others(그 밖의 한 대짜리)에 적는다
  const lists=[Object.keys(table.products),Object.keys(table.single),table.others.ids],listed=new Set(lists.flat());
  assert.equal(listed.size,lists.flat().length,'한 제품이 두 목록에 있다');
  const open=library.assets.filter(a=>a.productId&&!a.formOf&&a.kind==='display'&&!listed.has(a.productId));
  assert.deepEqual(open.map(a=>a.productId+' '+a.name),[],'타일인지 판정하지 않은 디스플레이');
  for(const id of table.others.ids)if(assets['product:'+id])assert(!assets['product:'+id].tile,id+' 는 others 인데 타일형으로 만들어졌다');
  // Mini LED TV 의 LED 는 백라이트다 — TV 한 대
  assert.equal(productFamily(assets['product:ec_360_102']),'tv');
});

test('예전 판: 판정이 실리기 전의 라이브러리로 그리는 저장본은 그때의 제품군 그대로다',()=>{
  // 저장된 조감도는 제 판의 라이브러리(versions/<판>.json)로 그린다 — 그 판의 낱장 자산은 이름으로 제품군이 정해졌고 장면도 그렇게 놓였다
  const old=read('../data/spatial/versions/0a097f25.json'),before=Object.fromEntries(old.assets.map(a=>[a.id,a]));
  assert(!old.assets.some(a=>a.tile),'0a097f25 는 낱장 시절의 판');
  for(const [id,family] of [['vm55b','videowall'],['led_indoor','led'],['led_outdoor','outled'],['sg_g000182728','led'],['thewall','ledwall'],['qm55c','signage']])assert.equal(productFamily(before['product:'+id]),family,id+' 예전 판의 제품군');
  // 지금 판에서는 같은 제품이 판정으로 같은 제품군에 든다(화면 내용 · 사람 연출이 이어진다)
  for(const id of ['vm55b','led_indoor','led_outdoor','sg_g000182728','thewall','qm55c'])assert.equal(productFamily(assets['product:'+id]),productFamily(before['product:'+id]),id);
});

test('형태: 타일형 제품마다 이어 붙인 오브젝트가 셋(+ 한 줄 띠) — 낱장 하나짜리 오브젝트는 없다',()=>{
  assert.equal(bases.length,13);
  for(const base of bases){
    const spec=table.products[base.productId],forms=table.forms[spec.forms],keys=tileFormKeys(assets,base),[uw,uh,ud]=base.tile.unit;
    assert.equal(base.id,'product:'+base.productId);assert.equal(base.tile.form,forms.default.join('x'),base.productId+' 기본 형태');
    assert.deepEqual([...keys].sort(),[...forms.grids,...(forms.row?[forms.row]:[])].map(g=>g.join('x')).sort(),base.productId+' 형태 목록');
    assert(keys.length>=3&&keys.length<=4);
    for(const key of keys){
      const a=tileForm(assets,base,key),[cols,rows]=key.split('x').map(Number);
      assert.equal(a.productId,base.productId);assert.equal(a.name,base.name);assert.equal(a.formOf,a===base?undefined:base.id);assert.equal(a.id,a===base?base.id:base.id+'~'+key);
      assert.deepEqual([a.tile.cols,a.tile.rows,a.tile.form],[cols,rows,key]);assert(cols*rows>=2,a.id+' 는 낱장 하나다');
      assert(near(a.size[0],uw*cols)&&near(a.size[1],uh*rows)&&near(a.size[2],ud),a.id+' 크기 = 낱장 × 장 수');
      assert.equal(productFamily(a),spec.kind,a.id+' 제품군');assert.equal(!!a.tile.strip,!!forms.row&&key===forms.row.join('x'),a.id+' 한 줄 띠');
      assert.deepEqual(a.tile.forms,base.tile.forms);assert(a.parts?.length>=2&&a.displaySpec&&a.thumbnail,a.id+' 형상 · 화면 · 썸네일');
      // 낱장 사이의 이음 줄 — 세로 cols-1 개 · 가로 rows-1 개
      assert.equal(a.parts.filter(p=>p.material==='#101216').length,cols-1+rows-1,a.id+' 이음 줄');
    }
    assert.equal(productIdOf(base.id+'~'+keys.at(-1)),base.productId);assert.equal(baseAssetId(base.id+'~3x2'),base.id);assert(sameProduct(base.id,base.id+'~3x2'));
  }
  assert(!sameProduct('product:vm55b','product:led_indoor'));assert.equal(productIdOf('product:qm55c'),'qm55c');assert.equal(library.counts.products,library.assets.filter(a=>a.productId&&!a.formOf).length,'형태는 제품 수에 세지 않는다');
});

test('형태 고르기: 설계가 바라는 낱장 수에 가장 가까운 형태 · 덩어리 수',()=>{
  const wall=assets['product:vm55b'],led=assets['product:led_indoor'],out=assets['product:led_outdoor'];
  assert.deepEqual(tileShape(assets,wall,2,2),{form:'2x2',cols:1,rows:1});assert.deepEqual(tileShape(assets,wall,3,2),{form:'3x2',cols:1,rows:1});
  assert.deepEqual(tileShape(assets,wall,4,2),{form:'2x2',cols:2,rows:1},'4 × 2 = 2 × 2 둘');assert.deepEqual(tileShape(assets,wall,1,1),{form:'2x2',cols:1,rows:1},'한 장을 바라도 가장 작은 면');
  assert.deepEqual(tileShape(assets,wall,3,1),{form:'3x1',cols:1,rows:1},'한 줄 자리는 띠 형태');assert.notEqual(tileShape(assets,wall,3,2).form,'3x1','두 줄 자리에 띠를 쌓지 않는다');
  assert.deepEqual(tileShape(assets,led,6,4),{form:'3x2',cols:2,rows:2});assert.deepEqual(tileShape(assets,led,4,3),{form:'4x3',cols:1,rows:1});assert.deepEqual(tileShape(assets,led,5,1),{form:'5x1',cols:1,rows:1});
  assert.deepEqual(tileShape(assets,out,6,2,{within:true}),{form:'6x2',cols:1,rows:1});assert.deepEqual(tileShape(assets,out,3,2,{within:true}),{form:'2x1',cols:1,rows:2},'받침보다 커지지 않는다 — 2 × 1 을 위아래로');
  assert.deepEqual(tileShape(assets,wall,4,3,{maxHeight:1.5}),{form:'2x2',cols:2,rows:1},'높이가 모자라면 낮은 형태를 옆으로');
  // 가장 작은 면은 띠가 아니다(띠는 넓이는 작아도 폭이 가장 넓다) — 들어갈 형태가 없을 때도, 기둥에 달 때도 이것
  assert.equal(tileFormKeys(assets,wall)[0],'3x1');assert.equal(tileSmallest(assets,wall),'2x2');assert.equal(tileSmallest(assets,led),'2x2');assert.equal(tileSmallest(assets,out),'2x1');
  assert.deepEqual(tileShape(assets,wall,1,1,{within:true}),{form:'2x2',cols:1,rows:1},'받침에 들어가는 형태가 없어도 띠를 고르지 않는다');
  const ranked=tileShapes(assets,wall,3,2);assert.deepEqual([ranked[0].form,ranked[0].cols,ranked[0].rows],['3x2',1,1]);assert(ranked.length>3&&ranked.every((r,i)=>!i||r.cost>=ranked[i-1].cost-1e-9),'가까운 순서');
  assert(!tileShapes(assets,wall,3,2).some(r=>r.form==='3x1')&&tileShapes(assets,wall,3,1).some(r=>r.form==='3x1'),'띠는 한 줄 자리에만');
});

test('기존 공간: 템플릿 장면의 타일형 화면은 모두 이어 붙인 오브젝트로 벽 · 받침에 걸려 있다',()=>{
  let objects=0,rooms=0;const forms={};
  for(const [id,scene] of Object.entries(scenes)){
    const mine=scene.objects.filter(o=>assets[o.assetId]?.tile);if(!mine.length)continue;rooms++;
    for(const o of mine){
      const a=assets[o.assetId];objects++;forms[a.tile.form]=(forms[a.tile.form]||0)+1;
      assert.equal(o.mount,'wall',`${id} ${a.name}: 바닥에 세워 둔 이어 붙인 화면`);assert.equal(o.form,undefined);
      if(o.facing?.activity==='array'){const head=scene.objects.find(x=>x.id===o.facing.targetId);assert(head&&head.assetId===o.assetId&&head.roomId===o.roomId,`${id}: 이어 놓은 덩어리는 같은 형태끼리`);}
    }
  }
  assert(rooms>=170&&objects>=250,`타일형 화면이 있는 장면 ${rooms} · 오브젝트 ${objects}`);assert(Object.keys(forms).length>=6,'여러 형태를 쓴다: '+JSON.stringify(forms));
  // 관제실은 3 × 2 한 면, CCTV 관제센터는 2 × 2 둘, 경기장 전광판은 6 × 2
  const formsIn=(id,product)=>scenes[id].objects.filter(o=>baseAssetId(o.assetId)==='product:'+product).map(o=>assets[o.assetId].tile.form).sort().join('+');
  assert.equal(formsIn('v-rt_mall_s7-compact','vm55b'),'3x2');assert.equal(formsIn('v-pb_ag_cctv-compact','vm55b'),'2x2+2x2');assert.equal(formsIn('v-vn_st_s1-compact','led_outdoor'),'6x2');assert.equal(formsIn('v-vn_st_s1-compact','led_indoor'),'5x1');
  assert.equal(formsIn('v-rs_ap_guard-compact','vm55b'),'2x2','통합경비실: 낱장 넷을 따로 걸던 것 → 2 × 2 한 면');
});

test('놓기: 타일형 제품을 고르면 수량과 상관없이 이어 붙인 한 면이 걸린다 — 형태를 정해 더하면 그 형태로',()=>{
  // 설계가 있는 공간(구성 6)에 함께 지을 때
  const template=library.templates.find(t=>t.id==='of-4-compact'),plain=createScene({templateId:template.id},library),roomId=plain.rooms[0].id;
  for(const quantity of [1,6,12]){
    const scene=createScene({templateId:template.id,placements:[{roomId,productId:'vm55b',quantity,placementMode:'auto'}]},library),mine=scene.objects.filter(o=>baseAssetId(o.assetId)==='product:vm55b');
    assert.equal(mine.length,1,`수량 ${quantity} → 한 면`);assert.equal(mine[0].mount,'wall');assert(assets[mine[0].assetId].tile.cols*assets[mine[0].assetId].tile.rows>=2);assert.deepEqual(validateScene(scene,library).errors,[]);
    assert.deepEqual(studioFormFromScene(scene).rooms[0].products.filter(p=>p.productId==='vm55b'),[{productId:'vm55b',quantity:1}],'입력 양식의 제품은 형태와 상관없이 하나');
  }
  // 예전 구성의 공간(설계 없음)
  const form={version:1,title:'타일형 사이니지',industry:'OF',style:'modern',rooms:[{id:'r1',name:'회의실',kind:'meeting',width:8,depth:7,capacity:'',products:[{productId:'led_indoor',quantity:6}]}]};
  const legacy=createSceneFromForm(form,library,{documentId:'tile-test'}),led=legacy.objects.filter(o=>baseAssetId(o.assetId)==='product:led_indoor');
  assert.equal(led.length,1);assert(assets[led[0].assetId].tile);assert.deepEqual(validateScene(legacy,library).errors,[]);
  // 오브젝트 목록에서 형태를 골라 더한다
  for(const id of ['product:vm55b~3x2','product:vm55b~3x1','product:led_indoor~2x2']){
    const next=addAsset(plain,id,roomId,library),added=next.objects.filter(o=>!plain.objects.some(x=>x.id===o.id)&&sameProduct(o.assetId,id));
    assert.equal(added.length,1,id);assert.equal(added[0].assetId,id,id+' 고른 형태 그대로');assert.equal(added[0].mount,'wall');assert.deepEqual(validateScene(next,library).errors,[]);
  }
  // 수량은 면의 수가 아니다 — 설계에 화면 자리가 둘인 방(관제실 · 대기 줄)에서도 수량 6 이 둘째 면을 만들지 않는다
  for(const id of ['v-rt_mall_s7-compact','v-tp_pk_ride-compact','v-ht_large-lobby-compact','rt-1-compact'])for(const productId of ['vm55b','led_indoor']){
    if(!scenes[id])continue;
    const walls=quantity=>{const room=createScene({templateId:id},library).rooms[0].id,scene=createScene({templateId:id,placements:[{roomId:room,productId,quantity,placementMode:'auto'}]},library);return scene.objects.filter(o=>baseAssetId(o.assetId)==='product:'+productId&&o.facing?.activity!=='array').length;};
    assert.equal(walls(6),walls(1),`${id} ${productId}: 수량 6 의 면 수 = 수량 1 의 면 수`);
  }
  // 형태를 골라 더한 것은 그 형태 그대로 걸리거나(뒤 · 왼쪽 벽 앞에 세워지거나) 자리가 없다고 알린다 — 다른 형태로 바뀌거나 등을 돌려 서지 않는다
  let hung=0,refused=0;
  for(const t of library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-')&&scenes[t.id]).slice(0,60)){
    const scene=scenes[t.id],id='product:vm55b~4x3';
    try{
      const next=addAsset(scene,id,scene.rooms[0].id,library),added=next.objects.filter(o=>!scene.objects.some(x=>x.id===o.id)&&sameProduct(o.assetId,id));
      assert.deepEqual(added.map(o=>o.assetId),[id],t.id+' 고른 형태 하나');assert([0,270].includes(added[0].rotation),t.id+' 보는 쪽에 등을 돌리지 않는다');hung++;
    }catch(error){assert.match(error.message,/놓을 여유 공간이 부족해요/,t.id);refused++;}
  }
  assert(hung>0&&refused>0,`4 × 3 을 더한 방 ${hung} · 자리가 없다고 알린 방 ${refused}`);
  // 템플릿에서 만든 입력 양식으로 다시 지어도 같은 화면
  for(const id of ['v-rt_mall_s7-compact','v-pb_ag_cctv-compact','v-vn_st_s1-compact']){
    const document=studioDocumentFromTemplate(library.templates.find(t=>t.id===id),library),again=createSceneFromForm(document.form,library,{documentId:'tile-roundtrip'});
    const shape=scene=>scene.objects.filter(o=>assets[o.assetId].tile).map(o=>[o.assetId,o.x-scene.rooms[0].x,o.z-scene.rooms[0].z,o.elevation].map(v=>typeof v==='number'?Math.round(v*100)/100:v).join(' ')).sort();
    assert.deepEqual(shape(again),shape(document.scene),id+' 다시 지은 장면의 타일형 화면');
  }
});

test('예전 장면: 낱장으로 저장된 타일형 화면은 판을 올릴 때 이어 붙인 오브젝트가 된다',()=>{
  // 지금 장면을 낱장 시절의 모습으로 되돌려(낱장 자산 · 낱장 오브젝트) 올려 본다
  const previous={...library,sourceHash:'single-tiles',assets:library.assets.filter(a=>!a.formOf).map(a=>a.tile?{...a,size:a.tile.unit,tile:undefined}:a)};
  const single=scene=>{
    const old=structuredClone(scene);old.assetRevision=previous.sourceHash;old.objects=old.objects.flatMap(o=>{
      const a=assets[o.assetId];if(!a.tile)return [o];
      const [uw,uh]=a.tile.unit,t=(o.rotation||0)*Math.PI/180,list=[];
      for(let r=0;r<a.tile.rows;r++)for(let c=0;c<a.tile.cols;c++){const dx=(c-(a.tile.cols-1)/2)*uw;list.push({...o,id:list.length?`${o.id}-t${list.length}`:o.id,assetId:baseAssetId(o.assetId),x:o.x+dx*Math.cos(t),z:o.z+dx*Math.sin(t),elevation:o.elevation+(a.tile.rows-1-r)*uh,...(list.length?{people:undefined,facing:{activity:'array',targetId:o.id,moveWithTarget:true}}:{})});}
      return list.map(x=>{const y={...x};if(!y.people)delete y.people;return y;});
    });
    // 이어 놓은 덩어리의 머리를 가리키던 것은 낱장 묶음의 머리를 가리킨다
    for(const o of old.objects)if(o.facing?.activity==='array'&&!old.objects.some(x=>x.id===o.facing.targetId))throw new Error('head');
    return old;
  };
  // 사람이 선 자리(방 좌표) — 붙어 있는 오브젝트가 바뀌어도 그대로여야 한다
  const standing=scene=>scene.objects.flatMap(o=>(o.people||[]).map(p=>{const t=(o.rotation||0)*Math.PI/180;return [p.sourceAssetId,p.actorId,Math.round((o.x+p.offset[0]*Math.cos(t)-p.offset[2]*Math.sin(t))*100)/100,Math.round((o.z+p.offset[0]*Math.sin(t)+p.offset[2]*Math.cos(t))*100)/100].join(' ');})).sort();
  for(const id of ['v-rt_mall_s7-compact','v-pb_ag_cctv-compact','v-vn_st_s1-compact','v-fn_in_board-compact','v-rs_ap_guard-compact','ad-hero-compact']){
    const scene=scenes[id],old=single(scene),units=old.objects.filter(o=>assets[baseAssetId(o.assetId)].tile).length;
    assert(units>scene.objects.filter(o=>assets[o.assetId].tile).length,id+' 낱장으로 풀렸다');
    const next=upgradeSpatialAssets(old,library,previous);assert.deepEqual(validateScene(next,library).errors,[],id);assert.equal(next.assetRevision,library.sourceHash);
    const shape=list=>list.objects.filter(o=>assets[o.assetId]?.tile).map(o=>[o.assetId,Math.round(o.x*100)/100,Math.round(o.z*100)/100,Math.round(o.elevation*100)/100].join(' ')).sort();
    assert.deepEqual(shape(next),shape(scene),id+' 낱장 묶음 → 같은 자리의 이어 붙인 오브젝트');
    // 화면을 쓰던 사람 · 받침 · 바라보던 대상이 끊기지 않는다
    const ids=new Set(next.objects.map(o=>o.id));for(const o of next.objects){for(const p of o.people||[])for(const u of p.uses||[])assert(ids.has(u),id+' 쓰던 화면');if(o.facing?.targetId)assert(ids.has(o.facing.targetId),id+' 바라보는 대상');if(o.supportId)assert(ids.has(o.supportId),id+' 받침');}
    const people=s=>s.objects.reduce((n,o)=>n+(o.people?.length||0),0);assert.equal(people(next),people(scene),id+' 사람 수');
    assert.deepEqual(standing(next),standing(old),id+' 사람이 선 자리(올리기 전 그대로)');
  }
  // 혼자 걸려 있던 낱장은 가장 작은 면으로 — 옆 화면과 겹치면 벽을 따라 옮긴다
  const lone=structuredClone(scenes['v-rt_mall_s7-compact']);lone.assetRevision=previous.sourceHash;
  const wall=lone.objects.find(o=>o.assetId==='product:vm55b~3x2');Object.assign(wall,{assetId:'product:vm55b',elevation:wall.elevation+.3});
  const fixed=upgradeSpatialAssets(lone,library,previous),joined=fixed.objects.filter(o=>baseAssetId(o.assetId)==='product:vm55b');
  assert.equal(joined.length,1);assert.equal(joined[0].assetId,'product:vm55b');assert.equal(joined[0].id,wall.id);assert.deepEqual(validateScene(fixed,library).errors,[]);
});

test('예전 장면: 따로 걸려 있던 낱장마다 면이 생기지 않는다 — 가까운 것은 한 묶음, 혼자인 것은 한 면으로 모은다',()=>{
  const previous={...library,sourceHash:'single-tiles',assets:library.assets.filter(a=>!a.formOf).map(a=>a.tile?{...a,size:a.tile.unit,tile:undefined}:a)};
  const mine=(scene,product)=>scene.objects.filter(o=>baseAssetId(o.assetId)==='product:'+product),old=scene=>({...structuredClone(scene),assetRevision:previous.sourceHash});
  const single=(o,more)=>{const x={...o,assetId:baseAssetId(o.assetId),...more};delete x.people;delete x.facing;return x;};
  // 벽을 따라 d 만큼 옮긴 자리(뒷벽은 x, 왼쪽 벽은 z)
  const along=(o,d)=>{const t=(o.rotation||0)*Math.PI/180;return {x:o.x+d*Math.cos(t),z:o.z+d*Math.sin(t)};};
  // 1. 0.13 m 씩 띄워 한 줄로 걸려 있던 메뉴 화면 셋(예전 row) → 띠 하나, 같은 자리
  {
    const scene=scenes['v-fb_qsr_s2-compact'],strip=mine(scene,'vm55b')[0],[uw,uh]=assets['product:vm55b'].tile.unit;assert.equal(strip.assetId,'product:vm55b~3x1');
    const before=old(scene);before.objects=before.objects.flatMap(o=>o.id!==strip.id?[o]:[-1,0,1].map(i=>single(o,{id:i?o.id+'-'+i:o.id,...along(o,i*(uw+.13))})));
    const next=upgradeSpatialAssets(before,library,previous),after=mine(next,'vm55b');
    assert.deepEqual(after.map(o=>o.assetId),['product:vm55b~3x1'],'낱장 셋 → 띠 하나');assert(near(after[0].x,strip.x,.02)&&near(after[0].z,strip.z,.02)&&near(after[0].elevation,strip.elevation,.02),'같은 자리');assert.deepEqual(validateScene(next,library).errors,[]);
    void uh;
  }
  // 2. 여기저기 혼자 걸려 있던 낱장 셋(수량만큼 흩어 놓던 예전 배치) → 면 셋이 아니라 한 면
  {
    const room=createScene({templateId:'of-4-compact'},library).rooms[0],scene=createScene({templateId:'of-4-compact',placements:[{roomId:room.id,productId:'vm55b',quantity:1,placementMode:'auto'}]},library),wall=mine(scene,'vm55b')[0],[uw,uh]=assets['product:vm55b'].tile.unit;
    const before=old(scene),here=single(wall,{elevation:wall.elevation+uh/2});
    // 둘째는 다른 벽에, 셋째는 같은 벽에서 낱장 두 장 반 넘게 떨어진 곳에(묶음이 아니다)
    const left=wall.rotation===270,other=left?{x:room.x+room.width-1.4,z:room.z+.05,rotation:0}:{x:room.x+.05,z:room.z+room.depth-1.4,rotation:270},span=left?wall.z-room.z:wall.x-room.x,far=along(wall,(span>(left?room.depth:room.width)/2?-1:1)*uw*2.6*(left?-1:1));
    before.objects=before.objects.flatMap(o=>o.id!==wall.id?[o]:[here,single(wall,{id:wall.id+'-b',...other,elevation:1.2}),single(wall,{id:wall.id+'-c',...far,elevation:1.2})]);
    const next=upgradeSpatialAssets(before,library,previous),after=mine(next,'vm55b');
    assert.equal(after.length,1,'낱장 셋 → 한 면');assert.equal(after[0].assetId,'product:vm55b','셋에 가장 가까운 2 × 2');assert.equal(after[0].id,wall.id);assert(near(after[0].x,wall.x,.02)&&near(after[0].z,wall.z,.02),'첫 낱장의 자리');assert.deepEqual(validateScene(next,library).errors,[]);
    void uw;
  }
  // 3. 바깥 공간의 기둥(1.42 m)에 낱장 하나 → 기둥보다 넓은 면을 기둥에 달지 않는다. 빈 기둥은 치운다
  {
    const scene=scenes['tp-3-compact'],post=scene.objects.find(o=>o.assetId==='furniture:screen-post'),shown=scene.objects.find(o=>o.supportId===post.id&&assets[o.assetId].productId);assert(post&&shown,'기둥과 거기 단 화면');
    const before=old(scene);before.objects=before.objects.map(o=>o.id===shown.id?single(o,{assetId:'product:vm55b'}):o);
    const next=upgradeSpatialAssets(before,library,previous),after=mine(next,'vm55b');
    assert.equal(after.length,1);assert(!assets[after[0].assetId].tile.strip,'띠를 달지 않는다');assert(!after[0].supportId||assets[after[0].assetId].size[0]<=assets[post.assetId].size[0]+.21,'기둥보다 넓은 면은 기둥에 달지 않는다');
    assert(after[0].supportId||!next.objects.some(o=>o.id===post.id),'화면이 떠난 기둥은 치운다');assert.deepEqual(validateScene(next,library).errors,[]);
  }
  // 4. 예전 판의 낱장 크기가 달랐던 제품(추정 치수 1.24 × 0.71 이던 The Wall 캐비닛) — 장 수가 아니라 차지하던 넓이를 잇는다
  {
    const plain=createScene({templateId:'of-4-compact'},library),next0=addAsset(plain,'product:sg_g000182728',plain.rooms[0].id,library),wall=mine(next0,'sg_g000182728')[0],[fw,fh]=assets[wall.assetId].size,was=[1.24,.71,.075];
    const earlier={...previous,assets:previous.assets.map(a=>a.id==='product:sg_g000182728'?{...a,size:was}:a)},cols=Math.max(1,Math.round(fw/was[0])),rows=Math.max(1,Math.round(fh/was[1])),bottom=wall.elevation+(fh-rows*was[1])/2;
    const before={...structuredClone(next0),assetRevision:earlier.sourceHash};before.objects=before.objects.flatMap(o=>o.id!==wall.id?[o]:Array.from({length:cols*rows},(_,i)=>single(o,{id:i?o.id+'-'+i:o.id,...along(o,(i%cols-(cols-1)/2)*was[0]),elevation:bottom+Math.floor(i/cols)*was[1]})));
    const next=upgradeSpatialAssets(before,library,earlier),after=mine(next,'sg_g000182728');
    assert.deepEqual(after.map(o=>o.assetId),[wall.assetId],`예전 낱장 ${cols} × ${rows} → 같은 넓이의 ${assets[wall.assetId].tile.form}`);assert(near(after[0].x,wall.x,.06)&&near(after[0].z,wall.z,.06),'같은 자리');assert.deepEqual(validateScene(next,library).errors,[]);
  }
});

test('공간 템플릿 바꾸기 · @ 제품 입력: 형태가 달라도 같은 제품이다',()=>{
  const forms=scene=>scene.objects.filter(o=>baseAssetId(o.assetId)==='product:vm55b').map(o=>assets[o.assetId].tile.form+' '+Math.round((o.x-scene.rooms[0].x)*100)/100+' '+Math.round((o.z-scene.rooms[0].z)*100)/100).sort();
  // 2 × 2 를 건 공간 ↔ 3 × 2 를 건 펍 ↔ 2 × 2 둘을 건 CCTV 관제센터: 바꾼 템플릿이 건 화면이 제자리에 그대로다(쓰던 형태를 따로 더하지 않는다)
  for(const [from,to] of [['v-fb_qsr_s6-compact','v-fb_re_pub-compact'],['v-fb_re_pub-compact','v-fb_qsr_s6-compact'],['v-fb_qsr_s6-compact','v-pb_ag_cctv-compact'],['v-pb_ag_cctv-compact','v-fb_qsr_s6-compact']]){
    const start=scenes[from],target=scenes[to],out=replaceRoomTemplate({scene:start,form:studioFormFromScene(start)},start.rooms[0].id,target,library);
    assert.deepEqual(forms(out.scene),forms(target),`${from} → ${to}: 템플릿의 화면 그대로`);assert.deepEqual(validateScene(out.scene,library).errors,[]);
  }
  const choices=mentionedProductChoices(library.assets,'vm55b');
  assert.deepEqual(choices.map(a=>a.id),['product:vm55b'],'@ 입력에는 제품이 한 번만');assert(!mentionedProductChoices(library.assets,'비디오월').some(a=>a.formOf),'형태는 제품이 아니다');
});

test('오브젝트 목록: 형태는 같은 제품 카드 안의 고를 것으로 — 이름 뒤에 형태를 붙여 구별한다',()=>{
  const group=groupSpatialAssets(library.assets).find(g=>g.members.some(a=>a.id==='product:vm55b'));
  assert.deepEqual(group.members.map(a=>a.id),['product:vm55b','product:vm55b~3x2','product:vm55b~4x3','product:vm55b~3x1'],'기본 형태가 카드의 얼굴');
  assert.equal(spatialAssetLabel(assets['product:vm55b']),'비디오월 VM55B');assert.equal(spatialAssetLabel(assets['product:vm55b~3x2']),'비디오월 VM55B 3×2');
  assert.equal(new Set(tiles.map(a=>a.thumbnail)).size,new Set(tiles.map(a=>a.recipe+'|'+JSON.stringify(a.appearance?.displayFaces?.map(f=>f.image)))).size,'형태마다 제 그림');
  for(const a of tiles)assert(fs.existsSync(new URL('../web/public'+a.thumbnail,import.meta.url)),a.id+' 썸네일 파일');
});
