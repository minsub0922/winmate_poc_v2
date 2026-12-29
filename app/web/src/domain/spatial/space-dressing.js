import {placeDetailAsset} from './detail-placement.js';
const purposePlans = { library: (w, d) => [["bookshelf-filled", 0.43, d * 0.24, 270], ["bookshelf-filled", 0.43, d * 0.48, 270], ["bookshelf-filled", 0.43, d * 0.72, 270], ["bookshelf-filled", w - 0.43, d * 0.24, 90], ["bookshelf-filled", w - 0.43, d * 0.48, 90], ["table-huddle", w * 0.5, d * 0.43], ["library-chair", w * 0.5 - 0.45, d * 0.43 - 0.77], ["library-chair", w * 0.5 + 0.45, d * 0.43 - 0.77], ["library-chair", w * 0.5 - 0.45, d * 0.43 + 0.77, 180], ["library-chair", w * 0.5 + 0.45, d * 0.43 + 0.77, 180], ["desk-reading", w - 0.65, d * 0.72, 90], ["library-chair", w - 1.45, d * 0.72, 270]], focus: (w, d) => [["desk-reading", w * 0.5, 1.12], ["library-chair", w * 0.5, 1.92, 180], ["partition-acoustic", w - 0.55, d * 0.42, 90], ["cabinet-office-low", 0.5, d - 0.64, 270]], homestudy: (w, d) => [["desk-compact", w * 0.37, 0.82], ["school-chair", w * 0.37, 1.59, 180], ["bookshelf-filled", w - 0.65, 0.48], ["sofa-single", w - 0.85, d * 0.52, 90], ["table-side", w - 0.85, d * 0.52 + 1]], computerlab: (w, d) => [["whiteboard-plain", w * 0.5, 0.36], ...[d * 0.32, d * 0.63].flatMap((z) => [w * 0.22, w * 0.5, w * 0.78].flatMap((x) => [["desk-office", x, z], ["school-chair", x, z + 0.79, 180]])), ["cabinet-files", w - 0.45, 0.8, 90]], dorm: (w, d) => [["bed-bunk", 0.8, 1.45], ["bed-bunk", w - 0.8, 1.45], ["locker-office", w * 0.51, 0.55], ["desk-student", 0.75, d * 0.65, 270], ["school-chair", 1.51, d * 0.65, 90], ["bench", w - 0.72, d * 0.78, 90]], laboratory: (w, d) => [["table-lab", w * 0.34, d * 0.34], ["table-lab", w * 0.66, d * 0.56], ["clinic-stool", w * 0.34, d * 0.34 + 0.91, 180], ["clinic-stool", w * 0.66, d * 0.56 + 0.91, 180], ["desk-office", w - 0.58, d * 0.25, 90], ["industrial-chair", w - 1.4, d * 0.25, 270], ["cabinet-medical", 0.44, d * 0.58, 270], ["sink", 1.07, 0.58]], facade: (w, d) => [["bollard", w * 0.2, d * 0.45], ["bollard", w * 0.5, d * 0.45], ["bollard", w * 0.8, d * 0.45], ["flower-planter", 1.05, d - 0.55], ["flower-planter", w - 1.05, d - 0.55], ["street-tree", w - 0.95, d * 0.64]], mediaPole: (w, d) => [["street-tree", 0.95, 1.05], ["park-bench", 0.6, d * 0.48, 270], ["flower-planter", 0.7, d - 0.55], ["bollard", w - 0.56, d * 0.24], ["bollard", w - 0.56, d * 0.49], ["bollard", w - 0.56, d * 0.74]], squareScreen: (w, d) => [["park-bench", w * 0.24, d * 0.55, 180], ["park-bench", w * 0.76, d * 0.55, 180], ["street-tree", 0.95, d - 0.95], ["street-tree", w - 0.95, d - 0.95], ["flower-planter", w * 0.5, d - 0.55]], displayWindow: (w, d) => [["flower-planter", w * 0.2, 0.6, 90], ["flower-planter", w * 0.8, 0.6, 90], ["bollard", w * 0.2, d * 0.57], ["bollard", w * 0.5, d * 0.57], ["bollard", w * 0.8, d * 0.57]], liveShow: (w, d) => [["stage", w * 0.5, 1.1], ["queue-rail", 0.55, d * 0.48, 90], ["queue-rail", w - 0.55, d * 0.48, 90], ["bench", 0.44, d * 0.7, 270], ["bench", w - 0.44, d * 0.7, 90]], broadcast: (w, d) => [["cable-tray-cabinet", 0.51, d * 0.62, 270], ...[w * 0.2, w * 0.5, w * 0.8].flatMap((x) => [["desk-office", x, 1.58], ["office-mesh", x, 2.37, 180]]), ["desk-office", w * 0.44, d * 0.57], ["office-mesh", w * 0.44, d * 0.57 + 0.79, 180]], venueOperations: (w, d) => [...[w * 0.23, w * 0.52].flatMap((x) => [["desk-office", x, 1.15], ["office-mesh", x, 1.94, 180]]), ["table-huddle", w * 0.64, d * 0.62], ["office-mesh", w * 0.64 - 0.43, d * 0.62 - 0.83], ["office-mesh", w * 0.64 + 0.43, d * 0.62 - 0.83], ["locker-office", 0.54, d * 0.63, 270]], ventilation: (w, d) => [["table-workbench", w - 0.53, d * 0.62, 90], ["pipe-manifold", 0.26, d * 0.44, 270], ["tool-cart", w - 0.65, d * 0.31], ["cabinet", w * 0.51, 0.45]], staffPantry: (w, d) => [["sink", 1.1, 0.58], ["cabinet-kitchen", 2.64, 0.49], ["snack-shelf", 0.49, d * 0.37, 270], ["sofa", w - 0.58, d * 0.61, 90], ["coffeetable", w - 1.65, d * 0.61, 90], ["sofa-single", w - 2.8, d * 0.61, 270]], retailWaiting: (w, d) => [["bench", 0.62, d * 0.6, 270], ["shelf-magazine", 0.36, d * 0.3, 270], ["display-tier", w - 0.62, d * 0.42, 90], ["planter-tall", w - 0.7, d - 0.7]], selfCheckin: (w, d) => [["desk-reception-small", w * 0.59, 1.45], ["queue-post", w * 0.56, 2.55], ["queue-post", w * 0.56, 3.65], ["bench", 0.47, d * 0.59, 270], ["bench", 0.47, d * 0.59 + 2, 270], ["waste-sort", w - 0.75, d - 0.5]], ticketing: (w, d) => [["desk-reception-small", w * 0.53, 1.05], ["queue-rail", w * 0.34, d * 0.43, 90], ["queue-rail", w * 0.64, d * 0.43, 90], ["queue-rail", w * 0.81, d * 0.43, 90], ["bench", 0.48, d * 0.67, 270], ["waste-sort", w - 0.65, 0.55]] };
const namedPlans = { billboard: [[/광장/, "squareScreen"], [/외벽|파사드/, "facade"]], outdoorinfo: [[/미디어폴/, "mediaPole"], [/창문.*홍보/, "displayWindow"]], immersive: [[/쇼\s*[·/]?\s*공연/, "liveShow"]], operations: [[/송출|매체\s*관제|방송\s*관제/, "broadcast"], [/구장|경기\s*운영|파크\s*운영/, "venueOperations"]], mechanical: [[/^(?!.*(?:옥상|실외기)).*공조/, "ventilation"]], selfservice: [[/체크인/, "selfCheckin"], [/^(?!.*게이트).*(?:발권|매표)/, "ticketing"]], waiting: [[/매장\s*사이니지/, "retailWaiting"]], lounge: [[/직원\s*라운지.*탕비/, "staffPantry"]] };
function purposePlanKey(room) {
  if (room.character === "barracks") return null;
  const rules = Object.hasOwn(namedPlans, room.spaceProfile) ? namedPlans[room.spaceProfile] : void 0;
  return rules?.find(([pattern]) => pattern.test(room.name))?.[1] || room.spaceProfile;
}
export const hasPurposeFurniture = (room) => Object.hasOwn(purposePlans, purposePlanKey(room));
const purposeSeats = { library: 5, computerlab: 6 };
export const purposeSeatCount = (room) => purposeSeats[room.spaceProfile];
export function purposeFurniturePlan(room, { explicitCapacity } = {}) {
  const key = purposePlanKey(room);
  const seats = purposeSeatCount(room) || (["focus", "homestudy"].includes(key) ? 1 : void 0);
  if (!Object.hasOwn(purposePlans, key) || room.kind === "study" && explicitCapacity && seats !== explicitCapacity || ["library", "computerlab"].includes(key) && (room.width < 6 || room.depth < 5.2)) return null;
  return purposePlans[key](room.width, room.depth).map(([kind, x, z, rotation = 0]) => [kind, x / room.width, z / room.depth, rotation]);
}

// Each plan retains real furniture sizes, even in the compact room variant.
export function spaceFurniturePlan(room,capacity){
 const w=room.width,d=room.depth,at=(kind,x,z,rotation=0)=>[kind,x/w,z/d,rotation];
 if(room.spaceProfile==='garment'||room.spaceProfile==='laundry')return [at('wardrobe-clothes',1.1,.72),at('coat-rack-loaded',w-1.05,.85),['bench',.24,.69]];
 if(room.spaceProfile==='coldstore')return [at('food-stock-shelf',1,.85),at('food-stock-shelf',w-1,.85),['counter',.3,.6]];
 if(room.spaceProfile==='entry')return [['cabinet-shoes',.18,.15],['coat-rack-loaded',.76,.17],['bench',.25,.63]];
 if(room.kind==='reception'){
  const x=w*.52,z=Math.max(1.84,d*.29),sx=w*.19,sz=d*.68;
  return [at('reception',x,z),at('taskchair',x,z-.81),at('sofa',sx,sz,270),at('coffeetable',sx+1.46,sz),['plant',.12,.14],['plant',.85,.79]];
 }
 if(room.kind==='fitness'){
  if(/재활|치료/.test(room.name))return [at('rehab-parallel-bars',1.25,1.65),at('rehab-light-weights',w-1.15,.9),['bench',.28,.73],['cabinet-medical',.84,.76]];
  return [at('gym-power-rack',1.4,1.2),at('gym-dumbbell-rack',w-1.2,.95),at('gym-bench-press',1.35,d*.64),at('treadmill',w-1.25,3.1),at('locker-changing',w-.8,d-.7)];
 }
 if(room.kind==='classroom'&&!capacity){
  const digital=room.spaceProfile==='digitalclass',last=Math.min(d*(digital?.67:.72),d-2.2),first=digital?Math.min(d*.49,last-.75):last-1.95;
  return [at('stage-teaching',w/2,.5),...[first,last].flatMap((z,row)=>[.24,.5,.76].flatMap(x=>[at('desk-student',x*w,z,digital&&!row?180:0),at('school-chair',x*w,z+(digital&&!row?-1:1)*.755,digital&&!row?0:180)])),['shelf',.88,.15]];
 }
 return null;
}
export function characterFurniture(kind,room){
 if(room.kind==='classroom'&&['chair','taskchair'].includes(kind))return 'school-chair';
 if(kind==='shelf-library'||kind==='shelf'&&['study','classroom'].includes(room.kind))return 'bookshelf-filled';
 if(kind==='shelf'&&room.kind==='retail')return 'retail-shelf-filled';
 return kind;
}
const essential=new Set(['wardrobe-clothes','coat-rack-loaded','gym-power-rack','gym-dumbbell-rack','gym-bench-press','rehab-parallel-bars','rehab-light-weights','food-stock-shelf']);
export const essentialCharacterFurniture=kind=>essential.has(kind);
const roomFixtures = { bedroom: [{ kinds: ["bed"], fallback: ["bed", 0.45, 0.35] }], kitchen: [{ kinds: ["sink"], fallback: ["sink", 0.25, 0.17] }, { kinds: ["counter", "island"], fallback: ["counter", 0.65, 0.17] }], dining: [{ kinds: ["table", "roundtable"], fallback: ["roundtable", 0.5, 0.4] }], meeting: [{ kinds: ["table", "conference"], fallback: ["table", 0.5, 0.4] }], reception: [{ kinds: ["reception", "counter"], fallback: ["reception", 0.5, 0.3] }] };
const profileFixtures = { library: [{ kinds: ["shelf"], fallback: ["bookshelf-filled", 0.15, 0.22] }], laboratory: [{ kinds: ["table"], fallback: ["table-lab", 0.5, 0.4] }], dorm: [{ kinds: ["bed"], fallback: ["bed-bunk", 0.2, 0.35] }], ward: [{ kinds: ["hospitalbed"], fallback: ["hospitalbed", 0.28, 0.4] }], laundry: [{ kinds: ["bench", "table"], fallback: ["bench", 0.25, 0.55] }], clinic: [{ kinds: ["desk"], fallback: ["table-exam", 0.3, 0.35] }] };
export function prioritizeRoomFixtures(room, plan, assets) {
  const purposeFixtures = purposePlanKey(room) === "broadcast" && plan.some(([id]) => id === "cable-tray-cabinet") ? [{ kinds: [], asset: "cable-tray-cabinet", fallback: ["cable-tray-cabinet", 0.2, 0.72] }] : null;
  const fixtures = room.character === "hair-salon" || ["entry", "selfservice"].includes(room.spaceProfile) ? [] : room.character === "operating-room" ? profileFixtures.ward : purposeFixtures || profileFixtures[room.spaceProfile] || roomFixtures[room.kind] || [];
  const pending = [...plan], required = fixtures.map(({ kinds, asset, fallback }) => {
    const index = pending.findIndex(([id2]) => id2 === asset || kinds.includes(assets["furniture:" + id2]?.kind));
    const [id, x, z, rotation = 0] = index < 0 ? fallback : pending.splice(index, 1)[0];
    const preferred = Array.isArray(x) ? x : [[x, z, rotation]];
    const spots = [...preferred, ...[0.18, 0.35, 0.55, 0.72].flatMap((row) => [0.25, 0.5, 0.75].map((col) => [col, row, preferred[0][2] || 0]))];
    return [id, spots];
  });
  return { plan: [...required, ...pending], required: required.length };
}

export function dressSpace(scene, room, assets, canPlace, { optionalProps = false } = {}) {
   const add = (name, { required = false, supportId } = {}) => {
  const asset=assets['furniture:'+name];
if(!asset)throw new Error('공간 소품을 찾을 수 없습니다: '+name);
  const count=scene.objects.length;
    try {
      placeDetailAsset(scene, room, asset, assets, count, canPlace, { supportId });
    } catch (error) {
      if (required && !optionalProps) throw error;
      return null;
    }
  const object=scene.objects.at(-1);
object.autoDressing=true;
return object;
};
 const inRoom=()=>scene.objects.filter(o=>o.roomId===room.id);
 const support=kind=>inRoom().find(o=>assets[o.assetId].kind===kind);
 if(room.spaceProfile==='kitchen'){
  add('food-prep-board',{required:true,supportId:support('counter')?.id});
  add('food-stew-pot',{required:true,supportId:support('induction')?.id});
  add('food-produce-basket');
 }else if(room.spaceProfile==='coldstore')add('food-produce-basket',{required:true,supportId:support('counter')?.id});
 else if(room.kind==='dining'){
  for(const table of inRoom().filter(o=>['table','roundtable'].includes(assets[o.assetId].kind)).slice(0,4))add('food-plated-meal',{supportId:table.id});
 }else if(room.spaceProfile==='laundry'||room.includedSpaces?.some(s=>s.spaceProfile==='laundry')){
  add('laundry-basket-filled');add('towels-folded',{supportId:support('bench')?.id});
 }else if(room.spaceProfile==='garment')add('laundry-basket-filled');
 else if(room.kind==='fitness'){
  if(!/재활|치료/.test(room.name))add('mat-yoga');
  if(support('bench'))add('towels-folded',{supportId:support('bench').id});
 }else if(['office','study','classroom','meeting'].includes(room.kind)){
  const desks=inRoom().filter(o=>['desk','table','conference'].includes(assets[o.assetId].kind));
  for(const table of desks.slice(0,room.kind==='classroom'?3:2))add(room.kind==='office'?'notebook':room.kind==='classroom'?'book-closed':'book-open',{supportId:table.id});
  if(room.kind==='office')add('pen-cup',{supportId:desks[0]?.id});
 }else if(room.kind==='warehouse'&&room.spaceProfile!=='laboratory'){
  // Pallets are low, non-powered storage props and must preserve the door aisle.
  const asset=assets['furniture:carton-pallet'];
  for(const [x,z]of [[.84,.36],[.75,.8],[.12,.8]]){
   const object={id:room.id+'-stock',assetId:asset.id,roomId:room.id,x:room.x+room.width*x,z:room.z+room.depth*z,elevation:0,rotation:0,autoDressing:true};
   if(canPlace(object,room,scene.objects,assets)){scene.objects.push(object);break;}
  }
 }else if(['lounge','reception'].includes(room.kind)){
  if(support('coffeetable')||support('reception'))add('cup-mug');
 }
}
