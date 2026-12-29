#!/usr/bin/env node
// 공간 설명 자료(app/data/spatial/space-metadata.json)에서 두 가지를 만든다.
//   1) web/src/domain/spatial/space-lexicon.js — 더한 공간의 이름 · 별칭 → 공간 성격. 이름만 있는 공간("응급의료센터")도 템플릿의 같은 공간이 되게 한다(space-lookup.js).
//   2) data/spatial/space-index.json — 공간마다 유사 검색용 기록 하나. 사람이 적은 설명에, 템플릿 장면에서 읽은 사실(제품 · 가구 · 인물 · 마감)과 솔루션 · 사례를 더하고, 임베딩에 그대로 넣을 글(text)을 만든다.
// 순서: 이 스크립트 --lexicon → build_spatial_library.mjs(장면) → 이 스크립트 --index. 인수 없이 부르면 둘 다 만든다.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lexiconKey} from '../web/src/domain/spatial/space-lookup.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),dir=path.join(root,'app/data/spatial'),json=file=>JSON.parse(fs.readFileSync(file,'utf8')),read=name=>json(path.join(dir,name));
const additions=read('space-additions.json'),metadata=read('space-metadata.json'),taxonomy=json(path.join(root,'app/data/vertical_space_product.json'));
const write=(file,text)=>{fs.writeFileSync(file+'.'+process.pid+'.tmp',text);fs.renameSync(file+'.'+process.pid+'.tmp',file);};
const groupOf=new Map(taxonomy.verticals.map(v=>[v.id,v.group]));
/** 더한 공간 [{ id, name, character, industry }] */
const added=additions.verticals.flatMap(v=>v.spaces.map(s=>({id:s.id,name:s.name,character:s.character,industry:v.group||groupOf.get(v.id),cases:s.cases||[]})));

function lexicon(){
  const names={},aliases={},put=(table,industry,character,name)=>{((table[industry]||={})[character]||=[]).push(name);};
  const official=new Map(); // 업종|이름 → 성격 — 정식 이름이 별칭보다 먼저다
  for(const s of added){const key=s.industry+'|'+lexiconKey(s.name);
    if(official.has(key)&&official.get(key)!==s.character)throw new Error('같은 업종에 같은 이름의 공간이 둘 있습니다: '+s.name);
    official.set(key,s.character);put(names,s.industry,s.character,s.name);}
  // 별칭 — 한 업종에서 두 공간이 같은 별칭을 쓰고 성격이 다르면 어느 쪽도 아니다
  const wanted=new Map();
  for(const s of added)for(const name of metadata.spaces[s.id]?.aliases||[]){const key=s.industry+'|'+lexiconKey(name);if(!wanted.has(key))wanted.set(key,{industry:s.industry,name,characters:new Set(),ids:[]});const w=wanted.get(key);w.characters.add(s.character);w.ids.push(s.id);}
  const dropped=[];
  for(const [key,w]of [...wanted].sort((a,b)=>a[0].localeCompare(b[0]))){if(official.has(key))continue;if(w.characters.size>1){dropped.push(w.name+' ('+w.ids.join(', ')+')');continue;}put(aliases,w.industry,[...w.characters][0],w.name);}
  const text=table=>'{\n'+Object.entries(table).map(([industry,characters])=>` ${industry}:{${Object.entries(characters).map(([character,list])=>`${JSON.stringify(character)}:${JSON.stringify([...new Set(list)].join('|'))}`).join(',')}},`).join('\n')+'\n}';
  write(path.join(root,'app/web/src/domain/spatial/space-lexicon.js'),`// 생성 파일 — app/scripts/build_space_index.mjs 가 만든다. 직접 고치지 않는다.\n// 업종 → 공간 성격 → '이름|이름|…'. 읽는 쪽은 space-lookup.js\nexport const SPACE_NAMES=${text(names)};\nexport const SPACE_ALIASES=${text(aliases)};\n`);
  return {names:official.size,aliases:Object.values(aliases).reduce((n,t)=>n+Object.values(t).reduce((m,l)=>m+l.length,0),0),ambiguous:dropped};
}

// 마감 이름 — space-interiors.js 의 낱말
const WALLS={paint:'도장',tile:'타일',subway:'서브웨이 타일',slat:'목재 루버',panel:'패널',concrete:'콘크리트',brick:'벽돌',acoustic:'흡음 패널',stripe:'줄무늬 벽지',stone:'석재',mirror:'거울'};
const FLOORS={plank:'마루',tile:'타일','tile-small':'작은 타일',carpet:'카펫','carpet-tile':'카펫 타일',terrazzo:'테라조',vinyl:'비닐 바닥재',concrete:'콘크리트',epoxy:'에폭시',rubber:'고무 바닥재',raised:'이중 바닥',marble:'대리석',paver:'보도블록',asphalt:'아스팔트',grass:'잔디',deck:'목재 데크'};

async function index(){
  const library=read('library.json'),scenes=read('scenes.json'),catalog=json(path.join(root,'app/data/catalog.json'));
  const {productFamily,familyName}=await import('../web/src/domain/spatial/product-families.js'),{peopleRoleName}=await import('../web/src/domain/spatial/people-scenes.js'),{interiorOf}=await import('../web/src/domain/spatial/space-interiors.js'),{pavedGround}=await import('../web/src/domain/spatial/geometry.js');
  const assets=new Map(library.assets.map(a=>[a.id,a])),industryName=new Map(library.industries.map(i=>[i.code,i.name])),verticals=new Map(library.verticals.map(v=>[v.id,v])),caseOf=new Map(catalog.cases.map(c=>[c.id,c])),casesOf=new Map(added.map(s=>[s.id,s.cases]));
  const main=library.templateDefaults.variant,records=[],missing=[];
  for(const template of library.templates){
    if(template.scope!=='single'||template.variant!==main||template.id.startsWith('case-')||template.rooms.length!==1)continue;
    const spec=template.rooms[0],id=spec.spaceId||spec.key,meta=metadata.spaces[id],scene=scenes[template.id],room=scene.rooms[0];
    if(!meta){missing.push(id);continue;}
    const vertical=verticals.get(template.vertical),own=vertical?.spaces.find(s=>s.id===id);
    // 장면에서 읽는 사실 — 제품은 제품군으로 묶고, 가구와 인물은 그림에 실제로 있는 것만
    const families=new Map(),furniture=new Map(),people=[];
    for(const object of scene.objects){const asset=assets.get(object.assetId);if(!asset)continue;
      if(asset.productId){const family=productFamily(asset);if(!families.has(family))families.set(family,new Set());families.get(family).add(asset.name);}
      else if(object.mount!=='held'&&!object.carried&&asset.assetGroup!=='people')furniture.set(asset.name,(furniture.get(asset.name)||0)+1);
      for(const person of object.people||[])people.push({role:peopleRoleName(String(person.actorId||'').replace(/-\d+$/,'')),doing:assets.get(person.sourceAssetId)?.name||person.act});}
    const finish=interiorOf(room,pavedGround(room)),[place,access,hours,size]=meta.setting;
    const record={id,template:template.id,name:spec.name,en:meta.en,aliases:meta.aliases,
      industry:{code:template.industry,name:industryName.get(template.industry)},vertical:vertical?{id:vertical.id,name:vertical.label,...(vertical.sizeSegment?{segment:vertical.sizeSegment}:{}),maps:vertical.zones.filter(z=>z.spaces.includes(id)).map(z=>z.name)}:null,
      character:room.character,type:meta.type,purpose:meta.purpose,activities:meta.activities,users:meta.users,needs:meta.needs,features:meta.features,keywords:meta.keywords,
      setting:{place,access,hours,people:size},
      products:[...families].map(([family,names])=>({family,name:familyName(family),models:[...names]})),
      furniture:[...furniture].sort((a,b)=>b[1]-a[1]).map(([name])=>name).slice(0,24),people,
      ...(finish?{finish:{...(finish.wall&&!room.outdoor?{wall:WALLS[finish.wall[0]]}:{}),floor:FLOORS[finish.floor[0]]}}:{}),
      solutions:(own?.solutions?.length?own.solutions:(meta.solutions||[]).map(s=>({id:s.id,name:solutionName(s.id),scenario:s.scenario}))),
      cases:(casesOf.get(id)||[]).map(n=>({id:n,customer:caseOf.get(n)?.cust,url:caseOf.get(n)?.url}))};
    record.text=sentence(record);records.push(record);
  }
  if(missing.length)throw new Error(`설명 자료가 없는 공간 ${missing.length}곳: ${missing.slice(0,12).join(', ')}`);
  const unused=Object.keys(metadata.spaces).filter(id=>!records.some(r=>r.id===id));if(unused.length)throw new Error('템플릿이 없는 설명 자료: '+unused.slice(0,12).join(', '));
  write(path.join(dir,'space-index.json'),JSON.stringify({version:1,library:library.sourceHash,about:'공간 유사 검색용 색인 — app/scripts/build_space_index.mjs 가 만든다. text 는 임베딩에 그대로 넣는 글, 나머지는 거르기 · 가중 검색용 항목.',spaces:records})+'\n');
  return {spaces:records.length,bytes:fs.statSync(path.join(dir,'space-index.json')).size};
}
const solutionNames=new Map(json(path.join(root,'app/data/vertical_space_solution.json')).solution_catalog.map(s=>[s.id,s.name])),solutionName=id=>solutionNames.get(id)||id;
/** 임베딩용 글 — 이 공간이 무엇인지, 누가 무엇을 하는지, 무엇이 필요한지를 사람이 쓰는 말로. 모델 이름은 넣지 않는다(제품이 바뀌어도 같은 공간이다) */
function sentence(r){
  const line=(label,list)=>list?.length?`${label}: ${list.join(', ')}.`:'';
  return [`${r.name} (${r.en}). ${[r.industry.name,r.vertical?.name].filter(Boolean).join(' · ')}. ${r.type}.`,line('다른 이름',r.aliases),r.purpose+'.',line('하는 일',r.activities),line('쓰는 사람',r.users),line('필요한 것',r.needs),line('보이는 것',r.features),line('관련 말',r.keywords),
    line('제품',r.products.map(p=>p.name)),line('솔루션',r.solutions.map(s=>s.name)),`${r.setting.place} · ${r.setting.access} · ${r.setting.hours} · ${r.setting.people}.`].filter(Boolean).join(' ');
}
const only=process.argv.slice(2),report={};
if(!only.length||only.includes('--lexicon'))report.lexicon=lexicon();
if(!only.length||only.includes('--index'))report.index=await index();
console.log(JSON.stringify(report).slice(0,1500));
