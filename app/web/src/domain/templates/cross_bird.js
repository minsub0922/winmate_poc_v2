// 버티컬 조감도 — 여러 버티컬의 건물 외관(같은 시점 · 같은 축척으로 미리 뽑은 그림, vertical_cv.json)을 한 대지에 놓아 조감도 한 장으로 그린다.
//   사용자 지시 2026-12-08: "버티컬 관련 건물 여러개를 하나의 조감도로 보여주는거야".
//   건물 그림은 직교 투영이라, 대지 위 자리(m)를 같은 투영으로 화면 자리로 옮겨 놓으면 한 장면이 된다(뒤에 있는 건물부터 그린다).
//   그리는 곳: 표본 조합은 app/scripts/vertical_cross/render.mjs 가 미리(site-<표본>.webp), 실제 제안서는 앱이 그 조합으로 바로(services/cross-bird.js) — 같은 코드다.
//   화면 · 저장소를 모른다: 그림을 읽는 법(load) · 캔버스를 만드는 법(canvas)은 부르는 쪽이 준다.
import { CROSS } from './cross_vertical.js';

/** 조감도 그림 크기 — 장의 조감도 칸(868 × 532)의 두 배 */
export const CROSS_BIRD = { w: 1736, h: 1064, pad: 40 };
// 대지 위 건물 자리(격자 칸) — 버티컬 수마다. 넷은 두 줄을 반 칸 어긋나게(앞 건물이 뒤 건물을 덜 가린다)
const SLOTS = { 2: [[0, 0], [1, 0]], 3: [[0, 0], [1, 0], [2, 0]], 4: [[0.5, 0], [1.5, 0], [0, 1], [1, 1]] };
const GRID = { x: 40, z: 44 };           // 건물 사이 간격(m) — 가장 큰 대지(30 × 19 m)도 서로 닿지 않게
const ROAD = { gap: 3.2, w: 7 };         // 건물 앞 도로 — 대지에서 떨어진 거리 · 너비(m)
const COLOR = { top: '#e6eae2', side: '#c5ccc0', edge: '#d6dcd1', road: '#ccd0d6', line: '#ffffff', pin: '#1428a0' };

const rad = Math.PI / 180;
/** 대지 위 자리(m) → 화면 자리(건물 그림 픽셀) — 건물 그림을 찍은 것과 같은 투영 */
function projector(meta) {
  const ca = Math.cos(meta.az * rad), sa = Math.sin(meta.az * rad), se = Math.sin(meta.el * rad), k = meta.ppm;
  return (x, z) => [k * (x * ca - z * sa), k * (x * sa + z * ca) * se];
}

/**
 * 놓을 자리 계산 — vids: 버티컬 id(2–4), meta: vertical_cv.json
 * → { w, h, scale, plate: [[x, y] × 4], thick, roads: [[[x, y] × 4] …], marks: [[[x, y] × 4] …], items: [{ vid, n, x, y, w, h, pin: [x, y] }] }
 *   좌표는 모두 그림 픽셀(w × h). items 는 그리는 순서(뒤 → 앞), n 은 버티컬 번호(주어진 순서 1…)
 */
export function crossBirdPlan(vids, meta, size = CROSS_BIRD) {
  const ids = vids.filter((v) => meta.v[v]).slice(0, CROSS.max);
  const slots = SLOTS[ids.length];
  if (!slots) return null;
  const P = projector(meta);
  const lots = ids.map((v) => meta.v[v].lot);
  const half = { w: Math.max(...lots.map((l) => l.w)) / 2 + 3.6, d: Math.max(...lots.map((l) => l.d)) / 2 + 3.6 }; // 가장 큰 대지의 반(건물 둘레 대지 포함)
  const at = slots.map(([gx, gz]) => [gx * GRID.x, gz * GRID.z]);
  const rows = [...new Set(slots.map((s) => s[1]))];
  // 건물 그림
  const raw = ids.map((vid, i) => {
    const e = meta.v[vid].ext; const [sx, sy] = P(at[i][0], at[i][1]);
    return { vid, n: i + 1, x: sx - e.ax, y: sy - e.ay, w: e.w, h: e.h, pin: [sx - e.ax + e.tx, sy - e.ay + e.ty], depth: sy };
  });
  // 대지 — 모든 건물을 품는 네모(앞쪽에는 도로 자리)
  const xs = at.map((a) => a[0]), zs = at.map((a) => a[1]);
  const x0 = Math.min(...xs) - half.w - 4, x1 = Math.max(...xs) + half.w + 11; // 오른쪽은 건물 그림자가 떨어지는 자리까지
  const z0 = Math.min(...zs) - half.d - 4, z1 = Math.max(...zs) + half.d + ROAD.gap + ROAD.w + 3;
  const quad = (ax, az, bx, bz) => [P(ax, az), P(bx, az), P(bx, bz), P(ax, bz)];
  const plate = quad(x0, z0, x1, z1);
  // 도로 — 건물 줄마다 그 앞에 한 줄(대지 끝에서 끝까지) · 건물 정면마다 횡단보도
  const roads = []; const marks = []; const dashes = [];
  for (const gz of rows) {
    const za = gz * GRID.z + half.d + ROAD.gap, zb = za + ROAD.w;
    roads.push(quad(x0, za, x1, zb));
    for (let x = x0 + 2; x + 3 < x1; x += 6.5) dashes.push(quad(x, (za + zb) / 2 - 0.16, x + 3, (za + zb) / 2 + 0.16));
    slots.forEach(([gx, g], i) => { if (g !== gz) return; const cx = at[i][0]; for (let k = -2; k <= 2; k++) marks.push(quad(cx + k * 1.15 - 0.36, za + 0.7, cx + k * 1.15 + 0.36, zb - 0.7)); });
  }
  const thick = 0.9 * meta.ppm * Math.cos(meta.el * rad); // 대지 판의 두께(화면에서 아래로)
  // 그림 크기에 맞춘다
  const pts = [...plate, ...plate.map(([x, y]) => [x, y + thick]), ...raw.flatMap((r) => [[r.x, r.y], [r.x + r.w, r.y + r.h], [r.pin[0], r.pin[1] - 96]])];
  const bx0 = Math.min(...pts.map((p) => p[0])), bx1 = Math.max(...pts.map((p) => p[0])), by0 = Math.min(...pts.map((p) => p[1])), by1 = Math.max(...pts.map((p) => p[1]));
  const scale = Math.min((size.w - 2 * size.pad) / (bx1 - bx0), (size.h - 2 * size.pad) / (by1 - by0));
  const ox = (size.w - (bx1 - bx0) * scale) / 2 - bx0 * scale, oy = (size.h - (by1 - by0) * scale) / 2 - by0 * scale;
  const T = ([x, y]) => [x * scale + ox, y * scale + oy];
  return {
    w: size.w, h: size.h, scale, thick: thick * scale,
    plate: plate.map(T), roads: roads.map((q) => q.map(T)), dashes: dashes.map((q) => q.map(T)), marks: marks.map((q) => q.map(T)),
    items: raw.sort((a, b) => a.depth - b.depth).map((r) => ({ vid: r.vid, n: r.n, x: r.x * scale + ox, y: r.y * scale + oy, w: r.w * scale, h: r.h * scale, pin: T(r.pin) })),
  };
}

const poly = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
/** 번호 핀 — 끝이 (x, y) 를 가리킨다 */
function pin(ctx, x, y, n, r = 30) {
  const top = y - r * 2.45;
  ctx.save();
  ctx.shadowColor = 'rgba(11,20,64,0.30)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - r * 0.3, y - r * 0.66, x - r, top + r * 1.4, x - r, top + r);
  ctx.arc(x, top + r, r, Math.PI, 0, false);
  ctx.bezierCurveTo(x + r, top + r * 1.4, x + r * 0.3, y - r * 0.66, x, y);
  ctx.closePath();
  ctx.fillStyle = COLOR.pin; ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(3, r * 0.15); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round(r * 1.1)}px Manrope, 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n), x, top + r + r * 0.06);
  ctx.restore();
}

/** 계산한 자리(plan)대로 그린다 — images: { vid: 그릴 수 있는 그림 } · background: 바탕색(없으면 투명) */
export function drawCrossBird(ctx, plan, images, background = null) {
  ctx.clearRect(0, 0, plan.w, plan.h);
  if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, plan.w, plan.h); }
  ctx.lineJoin = 'round';
  // 대지 판 — 옆면(아래로 두께만큼) 먼저, 윗면. 모서리는 굵은 선으로 둥글린다
  const side = plan.plate.map(([x, y]) => [x, y + plan.thick]);
  ctx.fillStyle = COLOR.side; ctx.strokeStyle = COLOR.side; ctx.lineWidth = 26;
  poly(ctx, side); ctx.fill(); ctx.stroke();
  poly(ctx, [plan.plate[3], plan.plate[2], side[2], side[3]]); ctx.fill(); ctx.stroke();
  poly(ctx, [plan.plate[2], plan.plate[1], side[1], side[2]]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = COLOR.top; ctx.strokeStyle = COLOR.top;
  poly(ctx, plan.plate); ctx.fill(); ctx.stroke();
  // 도로 — 대지 판 안쪽으로만
  ctx.save();
  poly(ctx, plan.plate); ctx.lineWidth = 26; ctx.clip();
  ctx.fillStyle = COLOR.road; for (const q of plan.roads) { poly(ctx, q); ctx.fill(); }
  ctx.fillStyle = COLOR.line; ctx.globalAlpha = 0.9;
  for (const q of plan.dashes) { poly(ctx, q); ctx.fill(); }
  for (const q of plan.marks) { poly(ctx, q); ctx.fill(); }
  ctx.restore();
  // 건물 — 뒤에서 앞으로
  for (const it of plan.items) { const im = images[it.vid]; if (im) ctx.drawImage(im, it.x, it.y, it.w, it.h); }
  // 번호 핀 — 지붕 위
  for (const it of [...plan.items].sort((a, b) => a.n - b.n)) pin(ctx, it.pin[0], it.pin[1], it.n);
}

/**
 * 버티컬 조감도 한 장 — vids: 버티컬 id(순서 = 번호), opts: { meta(vertical_cv.json), load(vid) → 그림, canvas(w, h) → 캔버스, size, background(바탕색 — 없으면 투명) }
 * → 캔버스(그리지 못하면 null — 버티컬이 2–4곳이 아니거나 그림 표에 없다)
 */
export async function renderCrossBird(vids, { meta, load, canvas, size = CROSS_BIRD, background = null }) {
  const plan = crossBirdPlan(vids, meta, size);
  if (!plan) return null;
  const images = Object.fromEntries(await Promise.all(plan.items.map(async (it) => [it.vid, await load(it.vid)])));
  const c = canvas(plan.w, plan.h);
  drawCrossBird(c.getContext('2d'), plan, images, background);
  return c;
}
