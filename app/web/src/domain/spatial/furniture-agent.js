const kits = { storage: { pallet: ["파렛트 보관 랙과 검수 작업대", {}], bins: ["소형 재고 선반과 컴팩트 검수 작업대", { "rack-warehouse": "food-stock-shelf", "table-workbench": "desk-compact" }] }, dispatch: { carts: ["롤케이지를 사용하는 출고 대기", {}], pallets: ["카트와 파렛트를 사용하는 출고 대기", { "roll-cage": "carton-pallet" }] }, work: { desks: ["폭 1.5m 업무 데스크와 메시 의자", {}], compact: ["폭 1.2m 컴팩트 데스크와 메시 의자", { "desk-office": "desk-compact" }] }, kitchen: { standard: ["표준 조리 아일랜드와 싱크", {}], compact: ["벽 조리대와 소형 식사 테이블", { "table-cafe-round": "roundtable" }] }, lodging: { double: ["더블 침대와 수하물 거치대", {}], single: ["싱글 침대와 수하물 거치대", { "bed-king": "bed-single" }] }, retail: { displays: ["상품 진열대와 결제 카운터", {}], shelves: ["슬림 상품 선반과 결제 카운터", { "display-tier": "shelf-retail" }] }, lab: { benches: ["실험 벤치와 분석 작업대", {}], compact: ["실험 벤치와 소형 분석 작업대", { "desk-office": "desk-compact" }] }, cinema: { recliners: ["극장 리클라이너 좌석", {}], fixed: ["고정형 극장 좌석", { "cinema-recliner": "stadium-seat" }] } };
function storage({ width: w, depth: d }, bothSides) {
  const banks = [1.4, d - 1.4];
  return [...banks.map((z) => ["rack-warehouse", 0.75, z, 270]), ...bothSides ? banks.map((z) => ["rack-warehouse", w - 0.75, z, 90]) : [], ["table-workbench", w - 1.2, bothSides ? d * 0.54 : 1.15], ["pallet-jack", bothSides ? w * 0.22 : w - 1.1, d - 1.5]];
}
function dispatch({ width: w, depth: d }, mode) {
  const cross = mode === "cross";
  const combined = mode === "split";
  const lane = w / 2 + 0.7;
  return [...combined ? [["rack-warehouse", 0.75, 1.55, 270], ["rack-warehouse", 0.75, d - 1.55, 270]] : [["rack-warehouse", 1.45, 0.8], ["roll-cage", 1.25, d - 1.15]], ["roller-conveyor", cross ? w * 0.64 : w - 1.1, cross ? d * 0.51 : d * 0.5, cross ? 0 : 90], ["table-workbench", cross ? w - 1.22 : w - 1.16, 0.95], ["roll-cage", cross ? lane + 0.75 : w - 0.75, d - 0.83], ["carton-pallet", cross ? 0.72 : Math.max(0.95, w * 0.22), d * 0.52], ["pallet-jack", combined ? 2.07 : Math.max(2.16, w * 0.28), d - 1.15]];
}
function workstations(room, arrangement, capacity) {
  const { width: w, depth: d } = room;
  const response = arrangement === "control-response";
  const pods = arrangement.endsWith("pods") || arrangement.endsWith("banks") || response;
  const control = arrangement.startsWith("control-");
  const fit = Math.floor((w - 1.8) / 1.85) + 1;
  const cols = Math.min(capacity, fit, room.layoutReference ? Math.floor((room.layoutReference.width - 1.5) / 1.85) : fit);
  if (!cols || Math.ceil(capacity / cols) > (d >= 7.55 ? 3 : 2)) return [];
  const left = Math.floor(cols / 2);
  const controlPitch = d >= 6.4 ? 2.55 : 2.25;
  return Array.from({ length: capacity }, (_, index) => {
    const row = Math.floor(index / cols);
    const column = index % cols;
    const x = pods ? column < left ? 0.94 + column * 1.67 : w - 0.94 - (cols - 1 - column) * 1.67 : w / 2 + (column - (cols - 1) / 2) * 1.85;
    const reverse = !control && row === 0;
    const pairedZ = [1.96, 2.85, 5.45];
    const z = control ? (response ? 1.78 : 1.12) + row * controlPitch : pairedZ[row];
    return [["desk-office", x, z, reverse ? 180 : 0], ["office-mesh", x, z + (reverse ? -0.785 : 0.785), reverse ? 0 : 180]];
  }).flat();
}
function kitchen({ width: w, depth: d }, island) {
  return island ? [["sink", 1.18, 0.49], ["counter", 0.55, 2.28, 270], ["cabinet-kitchen", w - 1.05, 0.49], ["island", w * 0.53, d * 0.48], ["table-cafe-round", w - 1.2, d - 1.4], ["cafe-bentwood", w - 1.2, d - 2.19, 0]] : [["sink", 0.5, 1.05, 270], ["counter", 0.55, 3.17, 270], ["cabinet-kitchen", 1.15, 0.6], ["table-cafe-round", w - 1.38, d * 0.52], ["cafe-bentwood", w - 1.38, d * 0.52 + 0.78, 180], ["cabinet-office-low", w - 0.52, d - 0.65, 180]];
}
function guest({ width: w, depth: d }) {
  return [["bed-king", w * 0.33, 1.37], ["table-bedside", w * 0.33 - 1.34, 0.52], ["table-bedside", w * 0.33 + 1.34, 0.52], ["desk-compact", w - 0.57, d * 0.55, 90], ["office-mesh", w - 1.31, d * 0.55, 270], ["table-hotel-luggage", 0.51, d - 1.28, 270], ["sofa-single", w - 0.86, 1.15, 270], ["cabinet-hotel", w - 1.1, d - 0.53, 180]];
}
function retail({ width: w, depth: d }, islands) {
  return islands ? [["display-tier", w * 0.29, d * 0.37], ["display-tier", w * 0.68, d * 0.37], ["experience-table", w * 0.32, d * 0.68], ["display-plinth", w * 0.65, d * 0.65], ["retail-shelf-filled", 0.45, d * 0.31, 270], ["rail-clothes", w - 0.5, d * 0.31, 90], ["checkout-counter", w - 1.4, d - 1.08, 180]] : [["retail-shelf-filled", 0.46, d * 0.32, 270], ["retail-shelf-filled", 0.46, d * 0.57, 270], ["shelf-retail", w - 0.46, d * 0.3, 90], ["display-tier", w * 0.5, 1.03], ["counter", w - 1.49, d - 1.27, 180], ["display-plinth", 1.35, d - 1.15]];
}
function research({ width: w, depth: d }) {
  return [["table-workbench", 1.25, 1.14, 270], ["industrial-chair", 2.11, 1.14, 90], ["table-workbench", 1.25, d - 1.7, 270], ["industrial-chair", 2.11, d - 1.7, 90], ["table-workbench", w * 0.62, 1.02], ["industrial-chair", w * 0.62, 1.88, 180], ["desk-office", w - 0.71, d * 0.62, 90], ["office-mesh", w - 1.5, d * 0.62, 270], ["cabinet-medical", w - 0.5, d - 0.67, 180]];
}
function cinema({ width: w, depth: d }) {
  return [["stage-teaching", w / 2, 0.5], ...[d * 0.39, d * 0.39 + 1.42].flatMap((z) => [w * 0.15, w * 0.31, w * 0.69, w * 0.85].map((x) => ["cinema-recliner", x, z, 180])), ["queue-post", 0.55, d - 0.8], ["queue-post", w - 0.55, d - 0.8]];
}
const arrangements = { "cold-aisle": { kit: "storage", arrange: (r) => storage(r, true), required: { "rack-warehouse": 4 }, aisle: 1.45 }, "cold-perimeter": { kit: "storage", arrange: (r) => storage(r, false), required: { "rack-warehouse": 2, "table-workbench": 1 }, aisle: 1.3 }, "dispatch-cross": { kit: "dispatch", arrange: (r) => dispatch(r, "cross"), required: { "roller-conveyor": 1, "table-workbench": 1, "roll-cage": 1, "pallet-jack": 1 } }, "dispatch-side": { kit: "dispatch", arrange: (r) => dispatch(r, "side"), required: { "roller-conveyor": 1, "table-workbench": 1, "roll-cage": 1, "pallet-jack": 1 }, aisle: 1.3 }, "fulfillment-split": { kit: "dispatch", arrange: (r) => dispatch(r, "split"), required: { "rack-warehouse": 2, "roller-conveyor": 1, "table-workbench": 1, "roll-cage": 1 }, aisle: 1.4 }, "control-rows": { kit: "work", arrange: (r, n) => workstations(r, "control-rows", n) }, "control-banks": { kit: "work", arrange: (r, n) => workstations(r, "control-banks", n), aisle: 1.25 }, "control-response": { kit: "work", arrange: (r, n) => workstations(r, "control-response", n), aisle: 1.25 }, "office-bench": { kit: "work", arrange: (r, n) => workstations(r, "office-bench", n) }, "office-pods": { kit: "work", arrange: (r, n) => workstations(r, "office-pods", n), aisle: 1.25 }, "family-island": { kit: "kitchen", arrange: (r) => kitchen(r, true), required: { sink: 1, counter: 1, island: 1 } }, kitchenette: { kit: "kitchen", arrange: (r) => kitchen(r, false), required: { sink: 1, counter: 1, "table-cafe-round": 1 } }, "guest-suite": { kit: "lodging", arrange: guest, required: { "bed-king": 1, "desk-compact": 1, "table-hotel-luggage": 1 } }, "retail-islands": { kit: "retail", arrange: (r) => retail(r, true), required: { "display-tier": 2, "checkout-counter": 1 } }, "retail-wall": { kit: "retail", arrange: (r) => retail(r, false), required: { "retail-shelf-filled": 2, counter: 1 } }, "research-benches": { kit: "lab", arrange: research, required: { "table-workbench": 3, "desk-office": 1 } }, "cinema-aisle": { kit: "cinema", arrange: cinema, required: { "cinema-recliner": 8, "stage-teaching": 1 }, aisle: 1.35 } };
export function furnitureOptions(room, layout, assets, capacity = room.capacity || 4) {
  const design = arrangements[layout];
  if (!design) return [];
  const fixtures = design.arrange(room, capacity);
  if (!fixtures.length) return [];
  return Object.entries(kits[design.kit]).flatMap(([id, [summary, swaps]]) => {
    const names = [...new Set(fixtures.map(([name]) => swaps[name] || name))];
    const pieces = names.map((name) => assets["furniture:" + name]);
    if (pieces.some((a) => !a?.physical || Math.min(a.size[0], a.size[2]) + 0.24 > room.width || Math.max(a.size[0], a.size[2]) + 0.24 > Math.max(room.width, room.depth))) return [];
    return [{ id, summary, assets: pieces.map((a) => ({ name: a.name, size: a.size })) }];
  });
}
export function planFurniture(room, layout, kit, capacity) {
  const design = arrangements[layout];
  const swaps = kits[design.kit][kit][1];
  const selected = (name) => swaps[name] || name;
  const required = Object.entries(design.required || { "desk-office": capacity, "office-mesh": capacity }).map(([name, count]) => ["furniture:" + selected(name), count]);
  return { entries: design.arrange(room, capacity).map(([name, x, z, rotation = 0]) => [selected(name), x / room.width, z / room.depth, rotation]), required };
}
export function clearsDesignAisle(room, layout, box) {
  const aisle = arrangements[layout]?.aisle;
  if (!aisle || box.y >= 2 || box.z + box.d < room.z + 0.9) return true;
  const centre = room.x + room.width / 2;
  return box.x >= centre + aisle / 2 - 2e-3 || box.x + box.w <= centre - aisle / 2 + 2e-3;
}
export function reachesDesignFixtures(room, objects, required, bounds) {
  const radius = 0.34;
  const columns = Math.min(54, Math.ceil(room.width / 0.25));
  const rows = Math.min(54, Math.ceil(room.depth / 0.25));
  const dx = (room.width - radius * 2) / (columns - 1);
  const dz = (room.depth - radius * 2) / (rows - 1);
  const originX = room.x + radius, originZ = room.z + radius;
  const boxes = objects.map((o) => ({ id: o.assetId, ...bounds(o) }));
  const obstacles = boxes.filter((b) => b.y < 1.9 && b.y + b.h >= 0.18);
  const remaining = new Set(boxes.filter((b) => required.some(([id]) => id === b.id)));
  const entry = (rows - 1) * columns + Math.round((columns - 1) / 2);
  const checked = /* @__PURE__ */ new Set([entry]);
  const queue = [entry];
  const gap = (point, start, length) => Math.max(start - point, point - start - length, 0);
  const overlaps = (x, z, b, clearance) => gap(x, b.x, b.w) < clearance && gap(z, b.z, b.d) < clearance;
  for (let i = 0; i < queue.length && remaining.size; i++) {
    const cell = queue[i], col = cell % columns, row = Math.floor(cell / columns);
    const x = originX + col * dx, z = originZ + row * dz;
    if (obstacles.some((b) => overlaps(x, z, b, radius))) continue;
    for (const box of remaining) if (overlaps(x, z, box, 0.85)) remaining.delete(box);
    for (const [c, r] of [[col - 1, row], [col + 1, row], [col, row - 1], [col, row + 1]]) {
      if (c < 0 || r < 0 || c >= columns || r >= rows) continue;
      const next = r * columns + c;
      if (checked.has(next)) continue;
      checked.add(next);
      queue.push(next);
    }
  }
  return !remaining.size;
}
