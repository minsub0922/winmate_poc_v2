// 공간 설명 자료와 유사 검색용 색인 — 모든 공간에 사람이 적은 설명이 있고, 색인이 지금 라이브러리와 맞고, 고객의 말로 찾으면 그 공간이 나온다.
//   사용자 2026-12-28: "각 공간에는 나중에 유사검색이 잘 되도록 metadata 명시도 잘하고"
//   node app/tests/spatial-metadata.mjs [찾을 말 …]   — 말을 주면 가까운 공간 다섯 곳을 보여 준다
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lexiconCharacter,lexiconKey} from '../web/src/domain/spatial/space-lookup.js';
import {recommendedSpaces,searchSpaces} from '../web/src/domain/birdseye/start.js';
import {searchRoomTemplates} from '../web/src/domain/spatial/room-template-search.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const index=read('../data/spatial/space-index.json'),metadata=read('../data/spatial/space-metadata.json'),library=read('../data/spatial/library.json'),scenes=read('../data/spatial/scenes.json'),additions=read('../data/spatial/space-additions.json');

// ── 기준 검색 — 임베딩이 없어도 색인만으로 되는 낱말 검색(한글은 두 글자씩). 나중의 유사 검색은 record.text 를 임베딩해 이 자리를 대신한다 ──
const WEIGHT={name:6,aliases:5,en:3,vertical:3,purpose:3,needs:2.5,activities:2,keywords:2,features:1.5,users:1.5,products:1.5,industry:1,solutions:.7,setting:.5};
const flat=value=>Array.isArray(value)?value.map(flat).join(' '):value&&typeof value==='object'?Object.values(value).map(flat).join(' '):String(value??'');
const STOP=new Set(['에서','으로','하는','있는','하고','싶어','싶은','공간','필요','해요','어요','아요','습니','니다','을때','그리','리고','하기','있으','으면','면좋','좋겠']);
export function tokens(text){
  const out=[];for(const word of String(text).toLowerCase().match(/[a-z0-9]+|[가-힣]+/g)||[]){
    if(/^[a-z0-9]/.test(word)){if(word.length>1)out.push(word);continue;}
    if(word.length===1){out.push(word);continue;}for(let i=0;i<word.length-1;i++){const gram=word.slice(i,i+2);if(!STOP.has(gram))out.push(gram);}}
  return out;
}
const documents=index.spaces.map(record=>{const weight=new Map();for(const [field,w]of Object.entries(WEIGHT))for(const token of new Set(tokens(flat(record[field]))))weight.set(token,Math.max(weight.get(token)||0,w)+.35*Math.min(weight.get(token)||0,w));return {record,weight};});
const frequency=new Map();for(const {weight}of documents)for(const token of weight.keys())frequency.set(token,(frequency.get(token)||0)+1);
export function findSpaces(query,{limit=5,industry}={}){
  const words=[...new Set(tokens(query))],key=lexiconKey(query);
  return documents.filter(d=>!industry||d.record.industry.code===industry).map(({record,weight})=>{let score=0;for(const token of words)if(weight.has(token))score+=weight.get(token)*Math.log(1+documents.length/frequency.get(token));
    // 이름이나 별칭을 통째로 친 것은 그 공간이다
    if(lexiconKey(record.name)===key)score+=200;else if(record.aliases.some(name=>lexiconKey(name)===key))score+=150;return {record,score};}).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score).slice(0,limit);
}
const asked=process.argv.slice(2);
if(asked.length){for(const query of asked){console.log('\n'+query);for(const {record,score}of findSpaces(query))console.log(`  ${score.toFixed(1).padStart(6)}  ${record.name}  (${record.vertical?.name||record.industry.name}) — ${record.purpose}`);}process.exit(0);}

// 1. 공간마다 기록 하나 — 빠진 곳도, 남는 것도 없다
const singles=library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-')&&t.rooms.length===1),idOf=t=>t.rooms[0].spaceId||t.rooms[0].key;
assert.equal(index.library,library.sourceHash,'the index was built from this library: node app/scripts/build_space_index.mjs --index');
assert.deepEqual(index.spaces.map(r=>r.template),singles.map(t=>t.id),'one record per space, in library order');
assert.deepEqual(Object.keys(metadata.spaces).sort(),singles.map(idOf).sort(),'every space is described and nothing else is');
assert.equal(new Set(index.spaces.map(r=>r.id)).size,index.spaces.length);

// 2. 적은 내용 — 항목이 차 있고, 별칭은 한 공간만 가리킨다
const owner=new Map(),named=new Map();for(const r of index.spaces){const k=r.industry.code+'|'+lexiconKey(r.name);if(!named.has(k))named.set(k,r.id);}
for(const r of index.spaces){
  for(const [field,low]of [['aliases',5],['activities',3],['users',2],['needs',3],['features',3],['keywords',5]])assert(r[field].length>=low&&r[field].every(v=>typeof v==='string'&&v.trim()),`${r.id} ${field}`);
  assert(r.en&&r.type&&r.purpose.length>=20&&r.setting.place&&r.setting.access&&r.setting.hours&&r.setting.people,r.id+' basics');
  assert(r.products.length||!library.templates.find(t=>t.id===r.template).rooms[0].productIds?.length,'products: '+r.id); // 원본에 제품이 없는 공간(탐방로 · 현관)도 있다
  assert(r.furniture.length&&r.people.length&&r.finish?.floor,r.id+' facts read from the scene');
  assert(r.text.length>=250&&r.text.includes(r.name)&&r.text.includes(r.aliases[0])&&r.text.includes(r.needs[0]),r.id+' text for embeddings');
  assert(r.vertical?.id==='rt_store'||!/갤럭시|비스포크|삼성/.test(r.purpose+flat(r.aliases)),r.id+' describes the place, not a product'); // 전자제품 매장의 「갤럭시 체험존」은 실제 이름이다
  for(const alias of r.aliases){const k=lexiconKey(alias);assert(!owner.has(k)||owner.get(k)===r.id,`"${alias}" names two spaces: ${owner.get(k)}, ${r.id}`);owner.set(k,r.id);
    const other=named.get(r.industry.code+'|'+k);assert(!other||other===r.id,`"${alias}" (${r.id}) is the name of ${other}`);}
}
const same=new Map();for(const r of index.spaces){assert(!same.has(r.purpose),`${r.id} and ${same.get(r.purpose)} have the same purpose`);same.set(r.purpose,r.id);}

// 3. 이름과 별칭 — 더한 공간은 이름만으로 그 공간의 설계가 된다(시작 팝업 · 명령 · 제안서에서 온 이름)
let byName=0,byAlias=0;
for(const vertical of additions.verticals)for(const space of vertical.spaces){const record=index.spaces.find(r=>r.id===space.id),industry=record.industry.code;
  assert.equal(record.character,space.character,space.id);assert.equal(lexiconCharacter(space.name,industry),space.character,space.name);byName++;
  for(const alias of record.aliases)if(lexiconCharacter(alias,industry,true)===space.character)byAlias++;}
assert(byAlias>=byName*4,'aliases lead to their space: '+byAlias);
for(const code of ['MD','PB','RT']){const spaces=recommendedSpaces(library,code),target=index.spaces.find(r=>r.industry.code===code&&r.vertical&&r.aliases.some(a=>a.length>=4&&!spaces.some(s=>lexiconKey(s.name).includes(lexiconKey(a))))),alias=target.aliases.find(a=>a.length>=4&&!spaces.some(s=>lexiconKey(s.name).includes(lexiconKey(a))));
  assert(searchSpaces(spaces,alias).some(s=>s.name===target.name),`the start dialog finds ${target.name} by "${alias}"`);}

// 4. 고객의 말 — 색인을 쓴 사람이 아닌 다른 사람이 적은 문장(fixtures/space-queries.json). 첫 자리에 그 공간이, 늦어도 다섯 안에
const queries=read('fixtures/space-queries.json'),rank=q=>{const want=new Set([].concat(q.space));return findSpaces(q.query,{limit:10}).findIndex(hit=>want.has(hit.record.id));},ranks=queries.map(rank),share=n=>ranks.filter(r=>r>=0&&r<n).length/queries.length;
assert(queries.every(q=>[].concat(q.space).every(id=>index.spaces.some(r=>r.id===id))),'the queries name real spaces');
assert(share(1)>=.6&&share(5)>=.85,`first ${(share(1)*100).toFixed(0)}% · within five ${(share(5)*100).toFixed(0)}%`);
// 5. 앱의 「공간 템플릿 검색」(room-template-search.js)도 같은 설명을 읽는다 — 이름을 몰라도, 별칭만 쳐도 그 공간이 나온다
const inApp=q=>{const want=new Set([].concat(q.space).map(id=>index.spaces.find(r=>r.id===id).template));return searchRoomTemplates(library,[q.query]).slice(0,10).findIndex(row=>want.has(row.template.id));},appRanks=queries.map(inApp),appShare=n=>appRanks.filter(r=>r>=0&&r<n).length/queries.length;
assert(appShare(1)>=.55&&appShare(5)>=.72,`template search: first ${(appShare(1)*100).toFixed(0)}% · within five ${(appShare(5)*100).toFixed(0)}%`);
for(const [typed,name]of [['투석실','인공신장실'],['ICU','중환자실 (ICU)']])assert.equal(searchRoomTemplates(library,[typed])[0].template.rooms[0].name,name,`"${typed}" finds ${name}`);
void scenes;
console.log(`PASS template search in the app: first ${(appShare(1)*100).toFixed(0)}% · within five ${(appShare(5)*100).toFixed(0)}%`);
console.log(`PASS ${index.spaces.length} spaces described · ${owner.size} other names · ${queries.length} customer sentences: first ${(share(1)*100).toFixed(0)}% · within three ${(share(3)*100).toFixed(0)}% · within five ${(share(5)*100).toFixed(0)}%`);
