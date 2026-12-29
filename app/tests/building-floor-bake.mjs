// 내 공간 조감도 → 건물의 층 기록 (domain/building/floor-bake.js) — 건물 데이터를 굽는 스크립트(build_building_bake.mjs)와 같은 규칙인지 확인
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {createScene} from '../web/src/domain/spatial/scene.js';
import {addAsset} from '../web/src/domain/spatial/scene.js';
import {bakeSceneFloor} from '../web/src/domain/building/floor-bake.js';
import {peopleInScene} from '../web/src/domain/spatial/people-placement-geometry.js';
import {floorId} from '../web/src/building/data.js';

const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url)));
const baked=JSON.parse(zlib.gunzipSync(Buffer.from(fs.readFileSync(new URL('../web/src/building/bake.b64',import.meta.url),'utf8').trim(),'base64')).toString('utf8'));
const named=(record,assets)=>record.objs.map(o=>[assets[o[0]].id,...o.slice(1)]);

// 크기만 다른 층은 하나다 — 예전 표준 · 확장 층 id 는 지금 층으로 읽는다
for(const [old,now]of [['of-full-standard','of-full-compact'],['cowork-full-spacious','cowork-full-compact'],['rt-front4-sp','rt-front4'],['mx-neighborhood-sp','mx-neighborhood'],['mx-retail-dining-c','mx-retail-dining'],['my:sp-1:2','my:sp-1:2'],['fb-mid4-c','fb-mid4-c']]){
  assert.equal(floorId(old),now);if(!now.startsWith('my:'))assert(baked.tpl.some(t=>t.id===now),now);
}
assert(baked.tpl.every(t=>t.v==='compact'&&floorId(t.id)===t.id));assert.equal(new Set(baked.tpl.map(t=>t.id)).size,baked.tpl.length);
for(const t of baked.tpl)for(const r of t.rooms)assert(Math.abs(r[5]-6.8)<.001&&Math.abs(r[6]-5.78)<.001,t.id+' room size');

// 구워 둔 '전체' 층은 라이브러리 템플릿 장면을 건물의 한 층(storey — 두 층 높이 외벽 없음)으로 구운 것 — 같은 장면을 바꾸면 같은 기록이 나와야 한다
const full=baked.tpl.filter(t=>t.lay==='full');let same=0;
for(const entry of full){
  const scene=createScene({templateId:entry.id,storey:true},library),pack=bakeSceneFloor(scene,library,{id:'my:test',name:'테스트 층'});
  assert(!scene.objects.some(o=>o.assetId==='furniture:facade-tower')&&scene.rooms.every(r=>r.height<4),entry.id+' fits under the slab above');
  if(JSON.stringify(pack.tpl.rooms)===JSON.stringify(entry.rooms)&&JSON.stringify(named(pack.tpl,pack.assets))===JSON.stringify(named(entry,baked.assets))&&JSON.stringify(pack.tpl.ppl)===JSON.stringify(entry.ppl))same++;
}
assert(same>=full.length*.85,`${same}/${full.length} template floors bake to the published records`);
console.log(`PASS ${same}/${full.length} template scenes bake to the same rooms, objects and people as the published building data`);

const scene=createScene({templateId:'of-full-compact'},library),pack=bakeSceneFloor(scene,library,{id:'my:abc',name:'우리 사무실'});
assert.equal(pack.tpl.id,'my:abc');assert.equal(pack.tpl.name,'우리 사무실');assert.equal(pack.tpl.lay,'my');assert.equal(pack.tpl.ind,scene.industry);
assert.equal(pack.tpl.w,scene.width);assert.equal(pack.tpl.d,scene.depth);assert.equal(pack.tpl.style,scene.style);
assert.equal(pack.tpl.rooms.length,scene.rooms.length);
// 오브젝트마다 한 줄, 펼친 노트북만 화면이 한 줄 더 있다(제품 수에는 들어가지 않는다)
const opened=scene.objects.filter(o=>o.state==='open').length;assert(opened);assert.equal(pack.tpl.objs.length,scene.objects.length+opened);
assert.equal(pack.assets.filter(a=>a.id.endsWith('#open')&&a.pid).length,0);
// 사람은 자세 그대로 — 자세 표에 있는 몸을 기준 자리 · 회전 · 배율로 세운다. 손에 든 기기는 기울기가 있다
const crowd=peopleInScene(scene,Object.fromEntries(library.assets.map(a=>[a.id,a])));assert.equal(pack.tpl.ppl.length,crowd.length);
for(const p of pack.tpl.ppl){assert.equal(p.length,16);const body=pack.poses[p[10]];assert(body?.length>=13&&body.every(part=>part.length===11&&part.every(Number.isFinite)),p[10]);assert(p.slice(11).every(Number.isFinite));}
assert(pack.tpl.objs.some(o=>o.length===9)&&pack.tpl.objs.filter(o=>o.length===9).every(o=>pack.assets[o[0]].c));
assert.deepEqual(pack.tpl.rooms[0].slice(0,7),[scene.rooms[0].id,scene.rooms[0].name,scene.rooms[0].kind,scene.rooms[0].x,scene.rooms[0].z,scene.rooms[0].width,scene.rooms[0].depth]);
// 자산 표는 이 묶음 안에서 처음 쓰인 순서, 층 기록은 그 순번을 가리킨다
assert.equal(new Set(pack.assets.map(a=>a.id)).size,pack.assets.length);assert(pack.tpl.objs.every(o=>o[0]>=0&&o[0]<pack.assets.length));
assert.equal(pack.assets[pack.tpl.objs[0][0]].id,scene.objects[0].assetId);
for(const asset of pack.assets){assert(asset.n&&Array.isArray(asset.s)&&asset.s.length===3);assert(asset.r?pack.recipes[asset.r]:Array.isArray(asset.p),asset.id+' carries a recipe or parts');}
const product=pack.assets.find(a=>a.pid);assert(product,'products keep their product id (floor product counts)');
// 장면에 없는 것까지 담지 않는다 — 오브젝트를 더하면 자산이 늘 수 있고 기록도 는다
const more=addAsset(scene,'furniture:plant',scene.rooms[0].id,library),bigger=bakeSceneFloor(more,library,{id:'my:abc',name:'x'});
assert.equal(bigger.tpl.objs.length,pack.tpl.objs.length+1);
assert.equal(JSON.stringify(bakeSceneFloor(scene,library,{id:'my:abc',name:'우리 사무실'})),JSON.stringify(pack),'deterministic');
assert.throws(()=>bakeSceneFloor({...scene,objects:[{...scene.objects[0],assetId:'no:such'}]},library,{id:'my:x'}),/자산/);
assert.throws(()=>bakeSceneFloor(scene,library,{}),/id/);
console.log('PASS a studio scene becomes a self-contained floor pack: its own asset table, recipes, rooms, objects and people');
