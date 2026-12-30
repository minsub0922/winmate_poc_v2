// Space characters: what a space is decides its furnishings, how many people are in it and what they do there (composition 6 —
// space-plans.js). 사용자 2026-12-23: 객실에 교탁과 선생님이 있으면 안 되고, 침대에 누워 휴대폰을 보는 사람이 있어야 한다.
//   node app/tests/spatial-space-characters.mjs
import {baseAssetId} from '../web/src/domain/spatial/tile-forms.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createScene,inspectNaturalLayout,validateScene} from '../web/src/domain/spatial/scene.js';
import {SPACE_CHARACTERS,spaceCharacter} from '../web/src/domain/spatial/space-characters.js';
import {CHARACTER_ASSETS} from '../web/src/domain/spatial/space-character-objects.js';
import {TEMPLATE_COMPOSITION_VERSION,TEMPLATE_VARIANT} from '../web/src/domain/spatial/template-composition.js';
import {STAGED_CHARACTERS} from '../web/src/domain/spatial/space-plans.js';
import {createSceneFromForm,studioDocumentFromTemplate} from '../web/src/domain/spatial/studio-form.js';
import {peopleInScene} from '../web/src/domain/spatial/people-placement-geometry.js';
import {CAST,CAST_MAX} from '../web/src/domain/spatial/space-cast.js';
import {interiorId,INTERIORS} from '../web/src/domain/spatial/space-interiors.js';
import {screenContent,outdoorContent} from '../web/src/domain/spatial/screen-content.js';
import {populateScenePeople} from '../web/src/domain/spatial/people-layout.js';
import {recommendedSpaces,startRooms} from '../web/src/domain/birdseye/start.js';
import {addRoom} from '../web/src/domain/spatial/room-ops.js';
import {emptyStudioForm,studioFormFromScene} from '../web/src/domain/spatial/studio-form.js';
import {PACK_PLANS,PACK_CAST} from '../web/src/domain/spatial/plans/packs.js';

const library=JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json',import.meta.url))),scenes=JSON.parse(fs.readFileSync(new URL('../data/spatial/scenes.json',import.meta.url)));
const assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
assert.equal(TEMPLATE_COMPOSITION_VERSION,6);assert(library.templates.every(t=>t.compositionVersion===6&&t.variant===TEMPLATE_VARIANT&&t.id.endsWith('-compact')||t.id.startsWith('case-')),'one composition, one size');

// 1. Every new furnishing is a registered, unpowered design asset with a thumbnail.
for(const asset of CHARACTER_ASSETS){
  const published=assets[asset.id];assert(published,asset.id+' is in the library');
  assert(published.physical&&published.powered===false&&published.dimensionSource==='designed'&&!published.productId,asset.id+' is a designed furnishing, not a product');
  assert(fs.existsSync(new URL('../web/public'+published.thumbnail,import.meta.url)),asset.id+' has a catalogue thumbnail');
}

// 2. Rooms, characters, people.
const used=new Set(),roomsOf=new Map();let rooms=0,characterRooms=0;
for(const template of library.templates){
  const scene=scenes[template.id],people=peopleInScene(scene,assets);
  for(const room of scene.rooms){
    rooms++;
    assert.equal(room.character||null,spaceCharacter(room,scene.industry),template.id+' '+room.name+' character follows its name and industry');
    assert(room.character&&STAGED_CHARACTERS.includes(room.character),template.id+' '+room.name+' has a plan of its own: '+room.character);
    characterRooms++;used.add(room.character);
    assert(people.some(person=>person.roomId===room.id),template.id+' '+room.name+' has people');
    // Devices stand on desks, counters and tables — never on a waiting bench or on top of tall storage when a table exists.
    const inRoom=scene.objects.filter(o=>o.roomId===room.id),tops=inRoom.filter(o=>['desk','counter','table','roundtable','conference','island','reception'].includes(assets[o.assetId].kind)&&assets[o.assetId].size[1]<=1.25);
    for(const product of inRoom.filter(o=>assets[o.assetId].productId&&o.supportId&&!['held','wall','ceiling'].includes(o.mount))){ // 손에 든 기기 · 벽 판에 건 화면 · 차 안 벽에 단 에어컨은 상판이 필요 없다
      const support=assets[inRoom.find(o=>o.id===product.supportId).assetId];
      if(tops.length)assert(!['bench','bed','sofa','chair'].includes(support.kind)&&(support.supportSurfaceHeight||support.size[1])<=1.45,template.id+' '+room.name+': '+assets[product.assetId].name+' sits on a proper top, not '+support.name);
    }
    if(template.scope==='single'&&!template.id.startsWith('case-')){const key=room.character;if(!roomsOf.has(key))roomsOf.set(key,[]);roomsOf.get(key).push({template,scene,room});}
  }
}
assert.deepEqual(SPACE_CHARACTERS.filter(name=>!used.has(name)),[],'every character is used by a template');

// 3. What tells each space apart is there — its furnishing, the people who belong to it and what they are doing.
const has=(entry,name)=>entry.scene.objects.some(o=>o.roomId===entry.room.id&&(name.endsWith('*')?o.assetId.startsWith('furniture:'+name.slice(0,-1)):o.assetId==='furniture:'+name)); // shop-front* = 업종 간판을 단 가게 앞 가운데 하나
const cast=entry=>entry.scene.objects.filter(o=>o.roomId===entry.room.id).flatMap(o=>o.people||[]),roles=entry=>new Set(peopleInScene(entry.scene,assets).filter(p=>p.roomId===entry.room.id).map(p=>p.roleId));
const signature={ // 가구 | 직종 | 하는 일(자세 id 정규식)
  'hotel-room':[['bed-king','table-bedside'],['customer'],/^lie-phone$/],'dorm':[['bed-single','desk-compact'],['student'],/^prone-phone$/],'barracks':[['bed-bunk-steel','locker-barracks'],['soldier'],/^lie-phone$/],
  'home-bedroom':[['bed','wardrobe-clothes'],['customer'],/^prone-phone$/],'dress-bedroom':[['bed','vanity-station'],['customer'],/^recline-phone$/],'studio-apt':[['bed-single','worktop-sink'],['customer'],/^prone-phone$/],
  'ward-room':[['hospitalbed','cabinet-bedside','stand-iv'],['patient','nurse'],/^recline-(remote|phone)$/],'treatment-room':[['exam-bed','cart-medical'],['patient','nurse'],/^lie-phone$/],'medical-office':[['desk-office','bed-day','curtain-ward'],['doctor'],/^lie-phone$/],
  'home-living':[['tv-console','sofa-three','coffeetable'],['customer'],/^lounge-/],'suite-lounge':[['tv-console','sofa-three'],['customer'],/^lounge-/],'vip-lounge':[['vip-lounge-chair'],['customer','retailer'],/^lounge-/],
  'cafe-terrace':[['shop-front-cafe','outdoor-bistro','bench-upholstered'],['customer','waiter'],/^sit-/],'bus-stop':[['bus-shelter','tree-flush'],[],/earbuds|phone/],'gate-plaza':[['booth-back','turnstile-gate'],['parkcrew'],/pay|touch/],'plaza':[['park-bench'],[],/photo|look/],
  'cafe-counter':[['counter','worktop-sink'],['barista','customer'],/pay/],'hotel-front':[['reception','luggage-cart'],['receptionist','concierge'],/greet/],'hospital-front':[['reception','waiting-arm-beam','wheelchair-manual'],['clerk','patient'],/listen|talk/],
  'civil-service':[['desk-office','public-visitor','waiting-beam'],['clerk','customer'],/type/],'bank-teller':[['desk-office','bank-teller','bank-consult'],['banker','customer'],/tablet-show/],
  'canteen':[['serving-line','table-family-six'],['chef'],/^sit-eat$/],'pub-bar':[['bar-counter','bottle-shelf','bar-backrest'],['waiter'],/^sit-drink$/],'breakfast-buffet':[['buffet-table'],['customer'],/^stand-meal$/],'restaurant':[['table-dining-four','service-trolley'],['waiter','customer'],/^sit-eat$/],
  'banquet':[['banquet-round','banquet-chair','zone-floor'],['presenter','waiter'],/^stand-mic$/],'worship':[['pew-bench','altar-table'],['lecturer'],/^stand-mic$/],'gym-hall':[['basketball-hoop','court-lines'],['trainer','student'],/^stand-shoot$/],'cinema':[['cinema-recliner'],['customer'],/^sit-snack$/],
  'studio-onair':[['news-desk','camera-tripod'],['presenter'],/^sit-mic$/],'exhibition':[['showcase-moonjar','showcase-crown'],['guide'],/tablet-show|xr/],'kids-zone':[['kids-slide','toy-blocks','ball-pool'],['child'],/^floor-/],'golf-play':[['golf-mat','golf-screen','golf-bag'],['trainer'],/^stand-swing$/],
  'operating-room':[['surgical-light','anesthesia-cart','instrument-stand'],['surgeon','nurse','patient'],/^lie-rest$/],'clinic':[['exam-bed','cabinet-medical'],['doctor','patient'],/^sit-type$/],'hair-salon':[['salon-station','salon-chair'],['customer','retailer'],/^stand-style$/],
  'gx-studio':[['spin-bike','treadmill','gym-dumbbell-rack','mat-yoga'],['trainer'],/^ride-/],'spa-fitness':[['massage-bed','treadmill','slat-screen'],['runner','bather'],/^ride-run$/],'rehab-room':[['bars-flat','massage-bed'],['trainer','patient'],/^ride-bars$/],
  'plant-room':[['pipe-manifold','water-tank'],['technician'],/tablet/],'telecom-room':[['server-rack'],['technician'],/tablet|laptop/],'linen-room':[['towel-shelf','laundry-basket-filled'],[],/^squat-load$/],'coin-laundry':[['laundry-basket-filled'],['customer'],/^squat-load$/],
  'fitting-room':[['fitting-booth'],['shopper'],/photo|look/],'locker-room':[['locker-changing','gym-bench'],[],/phone|watch/],'dressing-room':[['vanity-station'],['performer'],/style|treat/],'bakery-display':[['bread-display','cake-case'],['barista'],/tray/],
  'mart-aisle':[['gondola-shelf','shopping-cart'],['shopper'],/push/],'self-checkout':[['checkout-counter','shopping-cart'],['retailer','shopper'],/pay/],'model-house':[['scale-model-table'],['retailer','customer'],/photo|tablet-show/],
  'assembly-line':[['conveyor-parts','machine-cell'],[],/scan/],'shipping-dock':[['roll-cage','carton-pallet','rack-boxes'],['worker'],/scan/],'art-storage':[['painting-rack','art-crate-stack'],['researcher'],/tablet/],
  'ceo-office':[['desk-executive','executive-chair','sofa-three'],['office'],/laptop|lounge/],'exec-office':[['desk-executive','executive-chair','table-huddle'],['office'],/type/],'director-office':[['desk-executive','cabinet-files','table-cafe-round'],['office'],/tablet-show/],
  'elevator-hall':[['elevator-doors','mailbox-wall'],['courier'],/carry/],'ride-queue':[['queue-rail'],['parkcrew'],/phone/],
  'classroom':[['desk-student','school-chair'],['teacher','student'],/^stand-write-board$/],'k12-class':[['desk-student','school-chair'],['teacher','child'],/^sit-raise$/],'open-office':[['desk-office','office-mesh'],['office'],/^sit-type$/],'meeting-room':[['meeting-sled'],['office'],/^stand-write-board$/],
  'lecture-hall':[['table-training-fold','lecture-chair'],['lecturer','student'],/^stand-write-board$/],
  'station-office':[['desk-office','desk-reception-small'],['security','guide'],/laptop/],
  'shop-window':[['shop-front*'],['customer','shopper'],/look|photo/],
  'mart-entrance':[['shopping-cart','promo-table'],['shopper','retailer'],/push/],
  'convenience-hall':[['glass-case-drinks','gondola-shelf','snack-shelf'],['retailer'],/pay/],
  'cold-display':[['glass-case-drinks','fresh-case'],['retailer'],/door/],
  'fresh-market':[['fresh-case','produce-stand'],['retailer'],/scan/],
  'bank-branch':[['atm-booth','bank-form-desk'],['banker'],/greet/],
  'atm-zone':[['atm-booth'],['customer'],/touch|pay/],
  'flagship-lobby':[['media-column','reception'],['receptionist'],/photo/],
  'docent-desk':[['exhibit-pedestal','demo-table'],['guide'],/earbuds/],
  'unmanned-entry':[['turnstile-gate','glass-rail'],[],/pay/],
  'unmanned-cafe':[['coffee-auto','pickup-cubby','glass-case-drinks'],[],/fill/],
  'laundry-pay':[['laundry-worktop'],[],/fold/],
  'ticket-hall':[['reception','queue-rail'],['guide'],/pay/],
  'platform':[['platform-train','safety-line-side','waiting-beam'],[],/phone/],
  'office-cafe':[['worktop-sink','cafe-bentwood'],['barista'],/pay/],
  'show-hall':[['hall-seat','stage-floor-wide'],['performer'],/^stand-(mic|guitar)$/],
  'home-unit':[['louver-window','pipe-run','tool-cart'],['technician'],/tablet|squat/],
  'river-site':[['river-strip','gauge-pole','sandbag-wall'],['operator'],/call/],
  'remote-owner':[['shop-front-cafe','outdoor-bistro'],['office'],/call|laptop/],
  'park-ops':[['turnstile-gate','queue-rail'],['parkcrew'],/tablet/],
  'media-pole':[['media-column'],[],/photo/],
  'command-room':[['desk-console'],[],/^sit-type$/],
  'plant-control':[['desk-console'],['operator'],/^stand-tablet$/],
  'airport-arrival':[['arrival-door','baggage-trolley','queue-rail'],['guide'],/^stand-push$/],
  'park':[['trail-path','trail-sign','tree-flush'],[],/walk/],
};
let signatures=0;
for(const [name,[furniture,people,act]] of Object.entries(signature)){
  const entries=roomsOf.get(name)||[];assert(entries.length,name+' has a single-space template');
  for(const entry of entries){
    for(const piece of furniture)assert(has(entry,piece),`${entry.template.id} (${name}) has ${piece}`);
    const present=roles(entry);for(const role of people)assert(present.has(role),`${entry.template.id} (${name}) has a ${role}`);
    assert(cast(entry).some(p=>act.test(p.act)),`${entry.template.id} (${name}) shows ${act}`);
    signatures++;
  }
}
// 자는 곳에는 교탁 · 칠판 · 선생님이 없고, 침대에는 기기를 쓰며 누워 있는 사람이 있다
const lying=/^(lie|prone|recline)-(phone|tablet|remote)$/;
for(const template of library.templates){
  const scene=scenes[template.id];
  for(const room of scene.rooms.filter(r=>r.kind==='bedroom')){
    const inRoom=scene.objects.filter(o=>o.roomId===room.id),crowd=inRoom.flatMap(o=>o.people||[]);
    assert(!inRoom.some(o=>/lectern|:board-|whiteboard|desk-student/.test(o.assetId)),template.id+' '+room.name+' has no classroom furniture');
    assert(!peopleInScene(scene,assets).some(p=>p.roomId===room.id&&['teacher','lecturer','presenter'].includes(p.roleId)),template.id+' '+room.name+' has no teacher');
    assert(crowd.some(p=>lying.test(p.act)||room.character==='senior-room'&&/^lounge-(phone|tablet|remote)$/.test(p.act)),template.id+' '+room.name+' has someone lying down with a device');assert(crowd.length<=6); // 시니어 세대는 안락 소파에 기대어 본다
  }
}
// 화면이 있는 객실은 콘솔과 화면을, 없는 침실은 책상을 갖는다
for(const entry of roomsOf.get('hotel-room'))assert(has(entry,entry.scene.objects.some(o=>assets[o.assetId].kind==='display')?'tv-console':'desk-compact'),entry.template.id+' screen side');
// 이름이 뜻하는 것과 어긋나는 것이 없다 — 식당 · 생활관의 세탁기는 칸막이 너머, 실내에 서 있는 실외기는 설비실뿐, 침대에 신발 없이 눕는다
for(const template of library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-'))){
  const scene=scenes[template.id],room=scene.rooms[0],ids=scene.objects.map(o=>o.assetId);
  if(['canteen','barracks','dorm','community-lounge'].includes(room.character)&&scene.objects.some(o=>assets[o.assetId].kind==='washer'))assert(ids.some(id=>/panel-fabric|partition-acoustic|slat-screen|laundry-window|drying-rack/.test(id)),template.id+' keeps the washer behind a screen, or in a laundry corner with its drying rack');
  if(scene.objects.some(o=>assets[o.assetId].kind==='outdoor'))assert(room.outdoor||room.spaceProfile==='mechanical'||room.character==='cold-warehouse',template.id+' has no outdoor unit on the shop floor');
}
// 사람은 핵심 인물만 — 혼자 쓰는 방은 한두 명, 보통 두세 명, 무대와 객석이 있는 곳도 네 명까지다(space-cast.js)
const crowdOf=name=>roomsOf.get(name).map(entry=>cast(entry).length);
for(const name of ['studio-apt','focus-room','owner-office','home-unit','telecom-room'])assert(crowdOf(name).every(n=>n===1),name+' is a room for one: '+crowdOf(name));
for(const name of ['hotel-room','dress-bedroom','ceo-office','director-office','private-office','clinic'])assert(crowdOf(name).every(n=>n>=1&&n<=2),name+' is a room for one or two: '+crowdOf(name));
for(const name of ['auditorium','stadium-stand','canteen','outdoor-stage','lecture-hall'])assert(crowdOf(name).every(n=>n>=3&&n<=CAST_MAX),name+' shows a speaker and a few of the audience, not a crowd: '+crowdOf(name));
{
  const counts=library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-')).map(t=>scenes[t.id].objects.reduce((n,o)=>n+(o.people?.length||0),0)),mean=counts.reduce((a,b)=>a+b,0)/counts.length;
  assert(counts.every(n=>n>=1&&n<=CAST_MAX),'every space has its key people and no more than '+CAST_MAX+': '+Math.max(...counts));assert(mean<2.8,'key people only: '+mean.toFixed(2)+' a space');
  for(const template of library.templates.filter(t=>t.scope==='full'))for(const room of scenes[template.id].rooms)assert(scenes[template.id].objects.filter(o=>o.roomId===room.id).reduce((n,o)=>n+(o.people?.length||0),0)<=CAST_MAX,template.id+' '+room.name+' keeps to its key people');
  for(const [name,[count]]of Object.entries(CAST))assert(count>=1&&count<=CAST_MAX&&roomsOf.has(name),name+' is a known space with 1–'+CAST_MAX+' key people');
  for(const name of roomsOf.keys())assert(CAST[name],name+' names its key people');
}
// 짝은 한 자리에 — 미용사는 손님이 앉은 그 의자에서 일한다. 차린 음식은 앉은 사람 앞에만 있다(빠진 사람의 접시가 빈 자리에 남지 않는다)
for(const entry of roomsOf.get('hair-salon')){const people=cast(entry),stylist=people.find(p=>p.act==='stand-style'),client=people.find(p=>p.act==='sit-treat');assert(stylist&&client&&stylist.zone===client.zone,entry.template.id+' the stylist works on the customer in the same chair');}
for(const name of ['canteen','food-court','mess-gym','restaurant','fellowship','breakfast-buffet','private-dining','care-dining','cafe-hall'])for(const entry of roomsOf.get(name)||[]){
  const inRoom=entry.scene.objects.filter(o=>o.roomId===entry.room.id),seated=new Set(inRoom.filter(o=>o.people?.some(p=>p.mode==='seat')).map(o=>o.zone));
  for(const meal of inRoom.filter(o=>o.assetId==='furniture:food-plated-meal'&&['table','roundtable','conference'].includes(assets[inRoom.find(s=>s.id===o.supportId)?.assetId]?.kind)))assert(seated.has(meal.zone),entry.template.id+' serves food only where someone sits');
}
for(const name of ['home-living','study-lounge','park'])for(const entry of roomsOf.get(name)||[])for(const rug of entry.scene.objects.filter(o=>o.roomId===entry.room.id&&['furniture:rug-circle','furniture:rug-picnic'].includes(o.assetId)&&o.zone!=='chairs'))
  assert(entry.scene.objects.some(o=>o.id===rug.id&&o.people?.length)||!['tv','bean','mat','living'].includes(rug.zone),entry.template.id+' leaves no rug behind for someone who is not there');
// 함께 보이는 공간(한 지도 · 한 업종의 공간들)은 벽과 바닥이 서로 다르다 — 공간 성격마다 제 인테리어가 있다(space-interiors.js)
{
  const sets=new Map();
  for(const template of library.templates.filter(t=>!t.id.startsWith('case-'))){
    const key=template.scope==='full'?template.id:template.id.replace(/-compact$/,'').replace(/(_s\d+|-\d+|-hero)$/,'');
    for(const room of scenes[template.id].rooms){if(room.outdoor)continue;const id=interiorId(room);assert(INTERIORS[id]?.wall&&id!=='plain',template.id+' '+room.name+' has an interior of its own: '+id);if(!sets.has(key))sets.set(key,new Map());sets.get(key).set(room.character,id);}
  }
  let pairs=0;for(const [key,map]of sets){const worn=new Map();for(const [character,id]of map){assert(!worn.has(id),key+': '+character+' and '+worn.get(id)+' wear the same interior ('+id+')');worn.set(id,character);pairs++;}}
  assert(new Set([...sets.values()].flatMap(m=>[...m.values()])).size>=120,'interiors differ by space, not by family');void pairs;
  // 이름만 다른 것으로는 모자란다 — 함께 보이는 두 공간은 그림에서 느껴질 만큼 달라야 한다(독립 검토 2026-12-24: ΔE 6 이하는 같은 벽으로 읽힌다).
  //   벽 무늬 · 벽 색조 · 아랫단 · 뒷벽 한 면 · 바닥 종류에 점수를 매겨 3점 이상. 새 공간 성격을 만들면 이 검사가 이웃과 비슷한 인테리어를 잡는다
  const lab=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.95047),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.08883);return [116*y-16,500*(x-y),200*(y-z)];};
  const far=(a,b)=>Math.hypot(...lab(a).map((v,i)=>v-lab(b)[i])),SEEN=11.5,CLEAR=18,PATTERN=new Set(['tile','subway','brick','slat','stripe','stone','mirror']);
  const FLOOR={plank:'wood',tile:'tile','tile-small':'tile',marble:'tile',terrazzo:'speckle',carpet:'soft','carpet-tile':'soft',rubber:'soft',vinyl:'plain',concrete:'plain',epoxy:'plain',raised:'grid'};
  const look=f=>PATTERN.has(f)?f:'plain',band=i=>!i.dado?'none':i.dado[0]==='wood'?'wood':far(i.dado[1],i.wall[1])>=SEEN?'band':'none',accent=i=>!i.accent?'none':PATTERN.has(i.accent[0])?i.accent[0]:far(i.accent[1],i.wall[1])>=SEEN?'tint':'none';
  const felt=(A,B)=>{let n=look(A.wall[0])!==look(B.wall[0])?2:0;const w=far(A.wall[1],B.wall[1]);n+=w>=CLEAR?2:w>=SEEN?1:0;
    if(band(A)!==band(B))n+=2;else if(band(A)!=='none'&&far(A.dado[1],B.dado[1])>=SEEN)n+=1;
    const a=accent(A),b=accent(B);if(a!==b)n+=['tint','none'].includes(a)&&['tint','none'].includes(b)?1:2;else if(a==='tint'&&far(A.accent[1],B.accent[1])>=SEEN)n+=1;
    const wa=A.accent||A.wall,wb=B.accent||B.wall;if(look(wa[0])!=='plain'&&look(wa[0])===look(wb[0])&&far(wa[1],wb[1])<SEEN)n-=1; // 가장 넓게 보이는 뒷벽이 같은 무늬에 색까지 가까우면 같은 방으로 읽힌다
    if(FLOOR[A.floor[0]]!==FLOOR[B.floor[0]])n+=2;else if(far(A.floor[1],B.floor[1])>=SEEN)n+=1;return n;};
  for(const [key,map]of sets){const list=[...map];for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)assert(felt(INTERIORS[list[i][1]],INTERIORS[list[j][1]])>=3,key+': '+list[i][0]+' and '+list[j][0]+' are shown together and read as the same room ('+list[i][1]+' / '+list[j][1]+')');}
}
// 화면 — 관제실 · 강당 · 매장의 화면은 제품 사진의 시연 화면(패션 광고) 대신 공간에 맞는 그림을 띄운다. 그 밖의 공간은 제품 사진 그대로다
assert.equal(screenContent('command-room','videowall',{order:0,width:3.6}),'monitor');assert.equal(screenContent('control-room','signage',{order:1,width:1.4}),'monitor');
assert.equal(screenContent('fashion-store','signage'),null);assert.equal(screenContent('restaurant','signage'),'menu');assert.equal(screenContent('restaurant','tv'),null,'a dining-room TV shows television');assert.equal(screenContent('exhibition','spatial'),'movie');assert.equal(screenContent('operating-room','videowall',{width:2.4}),'vitals');assert.equal(screenContent('civil-service','tv'),'queue');assert.equal(screenContent('library','signage'),'notice');assert.equal(screenContent('meeting-room','board'),'slides');assert.equal(screenContent('classroom','board'),'lesson','a school board shows the lesson');assert.equal(screenContent('clinic','monitor'),'record');assert.equal(screenContent('open-office','monitor'),null,'an ordinary office monitor keeps its own picture');assert.equal(outdoorContent('stadium-board'),'score');assert.equal(outdoorContent('plaza'),'advert');assert.equal(screenContent('hotel-room','tv'),null);assert.equal(screenContent('command-room','board'),null,'an e-board keeps its own picture');
assert.equal(screenContent('platform','signage',{order:0}),'departures');assert.equal(screenContent('platform','signage',{order:1}),null,'one board, the rest stay advertising');
assert.equal(screenContent('cinema','cinema',{width:5.1}),'movie');assert.equal(screenContent('cinema','led',{width:1.9}),null);assert.equal(screenContent('canteen','signage'),'menu');assert.equal(screenContent('auditorium','ledwall',{width:3.2}),'slides');
// 사람은 제품(또는 제 휴대폰 · 태블릿)을 쓰고 있다
{
  let all=0,using=0;for(const template of library.templates.filter(t=>t.scope==='single'))for(const o of scenes[template.id].objects)for(const p of o.people||[]){all++;const objects=scenes[template.id].objects;
    if([...(p.uses||[]),o.id].some(id=>{const u=objects.find(x=>x.id===id);return u&&(assets[u.assetId].productId||u.carried);}))using++;}
  // 하는 일이 곧 그 공간인 사람(수술하는 의사 · 볼링 치는 손님)은 기기를 들지 않는다 — 그래도 열에 일곱은 제품이나 제 기기를 쓴다
  assert(using/all>.72,`people using a product or their own device: ${using}/${all}`);
}
for(const name of ['cinema','stadium-stand'])for(const entry of roomsOf.get(name))for(const seat of entry.scene.objects.filter(o=>o.roomId===entry.room.id&&['furniture:cinema-recliner','furniture:stadium-seat'].includes(o.assetId)))assert.equal(seat.rotation,180,name+' seats face the screen');

// 4. Different spaces look different: far fewer spaces share one furniture arrangement than under composition 4 (83 arrangements, 39 in the largest group).
const layouts=new Map(),seen=new Set();
for(const template of library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-'))){
  const scene=scenes[template.id],key=template.industry+':'+scene.rooms[0].name;if(seen.has(key))continue;seen.add(key);
  const layout=scene.objects.filter(o=>!o.assetId.startsWith('product:')).map(o=>o.assetId+'@'+Math.round(o.x*2)+','+Math.round(o.z*2)).sort().join('|');
  layouts.set(layout,(layouts.get(layout)||0)+1);
}
const largest=Math.max(...layouts.values());
assert(layouts.size>=170&&largest<=16,`distinct arrangements ${layouts.size} / largest identical group ${largest}`);

// 5. Regenerating a template from its studio form keeps each room's character and stays valid; older compositions get none.
let rebuiltRooms=0;
for(const template of library.templates.filter(t=>t.scope==='full'&&!t.id.startsWith('case-'))){
  const rebuilt=createSceneFromForm(studioDocumentFromTemplate(template,library).form,library),original=scenes[template.id];
  assert.deepEqual(validateScene(rebuilt,library).errors,[],template.id+' rebuilt scene is valid');
  assert.deepEqual(inspectNaturalLayout(rebuilt,library).issues,[],template.id+' rebuilt scene is natural');
  for(const room of original.rooms){assert.equal(rebuilt.rooms.find(r=>r.id===room.id)?.character,room.character,template.id+' '+room.name+' keeps its character');rebuiltRooms++;}
}
const legacyTemplate={...structuredClone(library.templates.find(t=>t.id==='ht-1-compact')),id:'legacy-probe',compositionVersion:4,variant:'standard'};
const legacy=createScene({templateId:'legacy-probe'},{...library,templates:[legacyTemplate]});
assert(!legacy.rooms[0].character&&!legacy.objects.some(o=>o.assetId==='furniture:luggage-cart'),'composition 4 rooms keep their earlier layout');
assert(legacy.objects.some(o=>o.assetId.startsWith('furniture:sofa')),'the earlier reception layout is intact');

// 6. Rooms added by name. The start popup keeps a recommended space's seat count (임원실 is one desk, not eight) and gives a
//    typed name with no template the character of that name; a room added in the studio does the same.
const office=recommendedSpaces(library,'OF');
for(const name of ['대표실','임원실','실장실'])assert(office.some(space=>space.name===name),name+' is a recommended office space');
// 사장실 · 팀장실 are typed names with no template; 주간 회의실 falls back to the plan of its kind (a meeting room).
const entries=startRooms(['대표실','임원실','실장실','사장실','팀장실','주간 회의실'],office,{industry:'OF'});
assert(entries.slice(0,3).every(entry=>entry.spec)&&entries.slice(3).every(entry=>!entry.spec),'three template spaces, three typed names');
assert(entries.slice(3).every(entry=>entry.room.layoutCompositionVersion===6),'typed names get the current composition');
assert.equal(entries[1].room.capacity,'','the plan of the space decides its seats — 임원실 is checked for one desk below');
const started=createSceneFromForm({...emptyStudioForm(),industry:'OF',style:'modern',rooms:entries.map(entry=>entry.room)},library);populateScenePeople(started,library);
assert.deepEqual(started.rooms.map(room=>room.character||null),['ceo-office','exec-office','director-office','ceo-office','director-office','meeting-room'],'each named room gets its own character');
assert.deepEqual(validateScene(started,library).errors,[]);assert.deepEqual(inspectNaturalLayout(started,library).issues,[]);
const desks=room=>started.objects.filter(o=>o.roomId===room.id&&assets[o.assetId].kind==='desk').length;
assert(started.rooms.slice(0,5).every(room=>desks(room)===1),'an executive room has one desk, not rows of them');
assert(new Set(started.rooms.slice(0,3).map(room=>started.objects.filter(o=>o.roomId===room.id&&!o.assetId.startsWith('product:')&&!o.autoDressing).map(o=>o.assetId).sort().join('|'))).size===3,'대표실 · 임원실 · 실장실 are furnished differently');
assert.deepEqual(createSceneFromForm(studioFormFromScene(started),library).rooms.map(room=>room.character||null),started.rooms.map(room=>room.character||null),'characters of typed rooms survive the studio form');
const added=addRoom({scene:started,form:studioFormFromScene(started)},{kind:'office',name:'본부장실'},library);
assert.equal(added.scene.rooms.at(-1).character,'exec-office','a room added in the studio by name gets its character');

// 7. 이름만 있는 공간(요구사항에서 읽은 공간 · 직접 쓴 이름)도 템플릿의 같은 공간과 같은 성격이 된다 — space-names.js
{
  let checked=0;const different=[];
  for(const template of library.templates.filter(t=>t.scope==='single'&&!t.id.startsWith('case-'))){
    const room=scenes[template.id].rooms[0],alone=spaceCharacter({name:room.name,kind:room.kind,layoutCompositionVersion:6},template.industry);checked++;
    if(alone!==room.character)different.push(`${template.industry} ${room.name}: ${alone} ≠ ${room.character}`);
  }
  assert(checked>300&&different.length<=6,'names alone decide the same character: '+different.join(' / '));
  const typed={OF:{'중회의실':'meeting-room','폰부스':'phone-booth','서버실':'telecom-room','사내 카페':'office-cafe','통합관제센터':'control-room','대표이사실':'ceo-office'},HT:{'디럭스룸':'hotel-room','일반 객실':'hotel-room','조식 레스토랑':'breakfast-buffet','그랜드볼룸':'banquet','루프탑 바':'pub-bar'},
    MD:{'외래 진료실':'clinic','중환자실':'ward-room','간호사실':'nursing-station','원무과':'hospital-front','대기실':'clinic-wait'},ED:{'일반 교실':'classroom','체육관':'gym-hall','보건실':'school-nurse','교무실':'teachers-room'},FB:{'매장 홀':'restaurant','픽업존':'pickup-zone','드라이브스루':'cafe-terrace'},
    RS:{'안방':'dress-bedroom','거실':'home-living','키즈카페':'kids-zone'},RT:{'고객센터':'info-desk','계산대':'self-checkout','패션 매장':'fashion-store'},MF:{'조립라인':'assembly-line','출하장':'shipping-dock','쇼룸':'exhibition'},FN:{'PB센터':'pb-lounge','창구':'bank-teller'},PB:{'민원실':'civil-service','버스정류장':'bus-stop'},SV:{'코인노래방':'karaoke-room','미용실':'hair-salon'}};
  const kindOf={'디럭스룸':'bedroom','일반 객실':'bedroom','안방':'bedroom','드라이브스루':'outdoor','버스정류장':'outdoor','거실':'lounge'};
  for(const [industry,list]of Object.entries(typed))for(const [name,want]of Object.entries(list))assert.equal(spaceCharacter({name,kind:kindOf[name]||'office',layoutCompositionVersion:6},industry),want,industry+' '+name);
  // 정류장 · 광장처럼 벽이 없는 곳은 용도를 실외로 고르지 않았어도 바깥이다
  const outside=createSceneFromForm({...emptyStudioForm(),industry:'PB',style:'modern',rooms:startRooms(['버스정류장'],[],{industry:'PB',kinds:{'버스정류장':'lounge'}}).map(entry=>entry.room)},library);
  assert.equal(outside.rooms[0].character,'bus-stop');assert.equal(outside.rooms[0].outdoor,true);
}

// 8. 2026-12-28 에 더한 공간 — 이름을 가려도 알아볼 물건이 있고(그 공간이나 쌍둥이 공간에만 있는 가구), 받은 제품을 모두 보여 주고, 사람은 핵심 인물만 선다
let addedSpaces=0;
{
  const additions=JSON.parse(fs.readFileSync(new URL('../data/spatial/space-additions.json',import.meta.url))),bySpace=new Map(library.templates.filter(t=>t.scope==='single'&&t.rooms[0].spaceId).map(t=>[t.rooms[0].spaceId,t])),wornBy=new Map();
  for(const [name,entries]of roomsOf)for(const entry of entries)for(const o of entry.scene.objects)if(o.assetId.startsWith('furniture:')){if(!wornBy.has(o.assetId))wornBy.set(o.assetId,new Set());wornBy.get(o.assetId).add(name);}
  const AUDIENCE=/lecture|council|court|tactics|racing|stage|club|hall|planetarium|parade|cathedral|esports|wedding|chapel|aquarium/; // 무대 · 객석 · 의원석처럼 보는 사람과 하는 사람이 함께 있어야 하는 곳만 네 명
  for(const space of additions.verticals.flatMap(v=>v.spaces)){
    const template=bySpace.get(space.id);assert(template,space.id+' '+space.name+' has a template');const scene=scenes[template.id],character=scene.rooms[0].character,people=scene.objects.flatMap(o=>o.people||[]);addedSpaces++;
    assert.equal(character,space.character,space.id+' '+space.name+' keeps the character it was designed for');
    for(const id of template.rooms[0].productIds)assert(scene.objects.some(o=>baseAssetId(o.assetId)==='product:'+id),space.id+' '+space.name+' shows '+assets['product:'+id].name);
    if(!PACK_PLANS[character])continue;
    assert(scene.objects.some(o=>(wornBy.get(o.assetId)?.size||9)<=3),space.id+' '+space.name+' has something of its own');
    assert(people.length>=1&&people.length<=(AUDIENCE.test(character)?CAST_MAX:3),space.id+' '+space.name+' ('+character+') keeps to its key people: '+people.length);assert(PACK_CAST[character],character+' names its key people');
  }
}

console.log(`PASS ${addedSpaces} added spaces; ${characterRooms} of ${rooms} rooms have one of ${used.size} characters; ${CHARACTER_ASSETS.length} new furnishings; ${signatures} signature rooms; ${layouts.size} distinct arrangements among ${seen.size} spaces (largest identical group ${largest}); ${rebuiltRooms} rooms keep their character through the studio form`);
