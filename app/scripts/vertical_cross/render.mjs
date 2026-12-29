#!/usr/bin/env node
// 크로스 버티컬(제품 제안 (CV)) 장이 쓰는 버티컬 건물 그림 — 건물 조감도 모듈(app/web/src/building)의 무대로 버티컬 건물 템플릿 44채를 그린다.
//   <vid>.ext.webp    건물 외관 — 투명 배경 · 모든 버티컬이 같은 시점 · 같은 축척(m당 PPM 픽셀). 「버티컬 조감도」가 여러 채를 한 대지에 놓는다(cross_bird.js)
//   <vid>.cut.webp    층별 투시도 — 외벽 없이 층을 띄워 층마다 공간 조감도가 보인다. 방마다 공간 번호 핀 + 층 이름. 「버티컬별 제안」의 그림
//                     찍은 뒤 투명 여백을 잘라 건물의 실제 모양(가로 : 세로)만 남긴다 — 장이 그 모양에 맞는 구성을 고른다(cross_vertical.js cvShape:
//                     단층에 공간이 가로로 늘어선 건물 = 가로형 · 2층 = 정사각형 · 3–4층 = 세로형, 사용자 지시 2026-12-08 2차)
//   <vid>.cut1.webp · <vid>.cut2.webp   그 층들에 그려진 공간이 6곳을 넘는 버티컬 — 아래층 묶음 / 위층 묶음의 층만 그린 투시도(다른 층은 그리지 않는다). 한 장에 공간을 6곳까지만 싣기 때문이다
//   그림에 그려진 방은 모두 그 장 오른쪽에 소개된다(사용자 지시 2026-12-08 3차 "버티컬별 제안에 투명하게 표시된 공간은 뭐지? 모든 공간에는 제품배치가 있고
//   그래서 우측에 다 소개가 되어야해. 누락된게 많아"): 같은 공간이 방 여럿이면(강의실 × 3 …) 방마다 같은 번호 핀, 층 묶음 장은 그 층들의 공간 전부를 싣는다
//   site-<표본 id>.webp   표본 조합의 버티컬 조감도(조립 견본 · 관리자 미리보기) — 앱이 실제 제안서에서 만드는 것과 같은 코드(cross_bird.js)로 그린다
// 표: app/web/src/domain/templates/vertical_cv.json — 그림 크기(외관 ext · 투시도 cut) · 대지 기준점 · 층마다 공간 · 층 묶음
// 같은 층(객실층 × 4 …)은 투시도에 한 번만 넣는다. 공간 번호 = 그 버티컬의 공간 순서(toc_content.json v[vid].sp).
// usage: node app/scripts/vertical_cross/render.mjs [vid …] [--sites]   (OUT=<폴더> 다른 곳에 쓰기 · CHROME=<실행 파일> 또는 설치된 Chrome)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const WEB = ROOT + '/app/web';
const TPL = WEB + '/src/domain/templates';
const { createServer } = await import(WEB + '/node_modules/vite/dist/node/index.js');
const { chromium } = await import(WEB + '/node_modules/playwright/index.mjs');
const sharp = createRequire(WEB + '/package.json')('sharp');

const args = process.argv.slice(2);
const sitesOnly = args.includes('--sites');
const only = args.filter((a) => !a.startsWith('--'));
const outDir = process.env.OUT || WEB + '/public/assets/vertical-cv';
const TABLE = process.env.OUT ? path.join(outDir, 'vertical_cv.json') : TPL + '/vertical_cv.json';
fs.mkdirSync(outDir, { recursive: true });

// 시점 · 축척 — 외관은 모든 버티컬이 같아야 한 대지에 나란히 놓을 수 있다
const AZ = 32, EL = 26, PPM = 24;
const EXT = { w: 1700, h: 1500 };       // 외관을 찍는 판(가장 큰 건물 + 대지 + 그림자가 들어가는 크기) — 찍은 뒤 여백을 잘라 낸다
const CUT = { w: 1100, h: 1330 };       // 투시도를 찍는 판 — 층을 띄우는 정도를 이 판의 비율로 정한다. 찍은 뒤 투명 여백을 잘라 낸다(CUT_MARGIN 만 남기고)
const CUT_MARGIN = 14;                   //   잘라 낸 뒤 남기는 여백 — 핀 · 층 이름의 그림자가 잘리지 않게. 한 버티컬의 투시도 · 층 묶음 투시도는 같은 범위로 잘라 크기가 같다
const GHOST = 0.12;                      // 앞쪽 외벽의 짙기(비치는 정도)
const LIFT = 0.66;                       // 층을 띄우는 정도 — 1이면 위층이 아래층을 전혀 가리지 않는다
// 투시도의 외벽 — none(기본): 외벽을 짓지 않고 층마다 공간 조감도만 쌓는다(3차 지시 "투명하게 표시된 공간은 뭐지? … 공간 조감도 자체를 먼저 개선해" —
//   비치게 남긴 외벽 · 차양 · 간판이 반투명 막과 떠 있는 판으로 보였다) · ghost: 예전처럼 외벽을 비치게(비교용)
const FACADE = process.env.CUT_FACADE || 'none';
const MAX_ROWS = 6;                      // 「버티컬별 제안」 한 장에 싣는 공간 수

const content = JSON.parse(fs.readFileSync(TPL + '/toc_content.json', 'utf8'));
const b64 = fs.readFileSync(WEB + '/src/building/bake.b64', 'utf8');
const table = fs.existsSync(TABLE) ? JSON.parse(fs.readFileSync(TABLE, 'utf8')) : {};
table.az = AZ; table.el = EL; table.ppm = PPM; table.canvas = CUT; table.rows = MAX_ROWS; table.v = table.v || {};
delete table.cut; // (예전 이름 — 찍는 판 크기. 이제 버티컬마다 잘라 낸 투시도 크기가 v[vid].cut)

/** 투명하지 않은 픽셀의 테두리(알파 > 6) */
async function alphaBox(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1, W, H };
}
/** 투시도 한 장을 제 범위로 잘라 쓴다(CUT_MARGIN 만 남기고) → 잘라 낸 크기 { w, h } */
async function writeCut(file, buf) {
  const b = await alphaBox(buf);
  const x0 = Math.max(0, b.x0 - CUT_MARGIN), y0 = Math.max(0, b.y0 - CUT_MARGIN), x1 = Math.min(b.W - 1, b.x1 + CUT_MARGIN), y1 = Math.min(b.H - 1, b.y1 + CUT_MARGIN);
  const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  await sharp(buf).extract(box).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(outDir, file));
  return { w: box.width, h: box.height };
}

/** 층을 아래부터 이어 묶는다 — 묶음마다 그 층들에 그려진 공간 전부(같은 공간이 두 묶음에 걸치면 두 묶음 모두)가 MAX_ROWS 를 넘지 않게,
 *  묶음 수는 가장 적게, 그다음 묶음마다의 공간 수가 가장 고르게 → [{ floors: [층 번호], spaces: [공간 번호] }] · 나눌 수 없으면 null */
function floorGroups(floors) {
  const n = floors.length;
  const uni = (a, b) => [...new Set(floors.slice(a, b).flatMap((f) => f.spaces))].sort((x, y) => x - y);
  let best = null;
  const walk = (start, cuts) => {
    if (start === n) {
      const gs = cuts.map(([a, b]) => uni(a, b));
      if (gs.some((g) => g.length > MAX_ROWS)) return;
      const score = [gs.length, Math.max(...gs.map((g) => g.length)) - Math.min(...gs.map((g) => g.length))];
      if (!best || score[0] < best.score[0] || (score[0] === best.score[0] && score[1] < best.score[1])) best = { score, cuts: cuts.slice() };
      return;
    }
    for (let end = start + 1; end <= n; end++) { cuts.push([start, end]); walk(end, cuts); cuts.pop(); }
  };
  walk(0, []);
  if (!best) return null;
  return best.cuts.map(([a, b]) => ({ floors: Array.from({ length: b - a }, (_, i) => a + i), spaces: uni(a, b) }));
}

const port = Number(process.env.PORT || 5196);
const server = await createServer({ root: WEB, configFile: WEB + '/vite.config.js', logLevel: 'error', server: { host: '127.0.0.1', port, strictPort: true, hmr: false } });
let browser;
const png = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');
try {
  await server.listen();
  browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: EXT.w, height: EXT.h } });
  page.on('pageerror', (e) => console.error('[page]', String(e).slice(0, 400)));
  // Vite 가 직접 내주는 모듈 주소에서 연다(같은 출처에서 /src 모듈을 불러오려고)
  await page.goto(`http://127.0.0.1:${port}/src/building/dom.js`);
  await page.evaluate((data) => {
    const el = document.createElement('script'); el.id = 'wm-bld-data'; el.type = 'text/plain'; el.setAttribute('data-enc', 'gzip-base64'); el.textContent = data; document.head.appendChild(el);
  }, b64);
  const presets = await page.evaluate(async () => {
    const { VERTICAL_PRESETS } = await import('/src/building/presets-verticals.js');
    const { ready, tplOf } = await import('/src/building/data.js');
    await ready();
    return VERTICAL_PRESETS.map((p) => ({ vid: p.vertical, title: p.title, floors: p.floors.map((f) => { const t = tplOf(f.tpl); return { tpl: f.tpl, fv: f.fv, name: t.short, rooms: t.rooms.map((r) => r[0]) }; }) }));
  });

  // 페이지 안에서 한 장을 찍는다 — mode 'ext' 외관 · 'cut' 투시도(job.floors 의 층만 — 층 묶음 장은 그 묶음의 층만 그린다)
  const shoot = (job) => page.evaluate(async (job) => {
    const { Stage } = await import('/src/building/render.js');
    const { tplOf } = await import('/src/building/data.js');
    const { W, H, AZ, EL } = job;
    const rad = Math.PI / 180;
    const host = document.createElement('div');
    host.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;font-family:'Noto Sans KR','Apple SD Gothic Neo',sans-serif`;
    document.body.appendChild(host);
    const S = new Stage(host, {});
    const url = (blob) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
    const bitmap = async (blob) => createImageBitmap(blob);
    try {
      S.w = W; S.h = H; S.renderer.setSize(W, H, false);
      S.focus = null; S.roofAlpha = 1;
      const items = job.floors.map((f) => ({ tpl: f.tpl, fv: f.fv, name: '' }));
      if (job.mode === 'ext') {
        S.spread = 0;
        S.setFloors(items, { title: job.title, facades: true });
        const g = S.goal({ azimuth: AZ, elevation: EL, i: null });
        S.setCam(g.t, g.dir, H / job.PPM, 1); // 화면 높이 = H / PPM 미터 → m당 PPM 픽셀
        const blob = await S.snapshot({ w: W, h: H, type: 'image/png' });
        const a = S.project(S.size.w / 2, 0, S.size.d / 2); // 대지 기준점 — 건물 바닥 한가운데
        // 여백을 잘라 낸다(투명하지 않은 픽셀의 테두리)
        const bm = await bitmap(blob);
        const c = new OffscreenCanvas(W, H); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0);
        const d = x.getImageData(0, 0, W, H).data;
        let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 6) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
        const touch = x0 <= 0 || y0 <= 0 || x1 >= W - 1 || y1 >= H - 1;
        const tw = x1 - x0 + 1, th = y1 - y0 + 1;
        const t = new OffscreenCanvas(tw, th); t.getContext('2d').drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
        // 지붕 꼭대기(핀을 놓을 자리) — 건물 한가운데 위
        const top = S.project(S.size.w / 2, S.floors.length * S.pitch() + 1.1, S.size.d / 2);
        return { image: await url(await t.convertToBlob({ type: 'image/png' })), w: tw, h: th, ax: Math.round(a.x - x0), ay: Math.round(a.y - y0), tx: Math.round(top.x - x0), ty: Math.round(top.y - y0), touch, size: S.size };
      }
      // ---- 투시도
      S.spread = 1;
      // 층 사이 간격 — 그림 칸(W : H)을 꽉 채우는 만큼 띄운다: 낮은 건물(1–2층)은 위층이 아래층을 가리지 않을 때까지, 높은 건물은 LIFT 만큼만
      const tpls = job.floors.map((f) => tplOf(f.tpl));
      const deep = Math.max(...tpls.map((t) => t.w * Math.sin(AZ * rad) + t.d * Math.cos(AZ * rad)));
      const wide = Math.max(...tpls.map((t) => t.w * Math.cos(AZ * rad) + t.d * Math.sin(AZ * rad))) + 0.7;
      const full = deep * Math.tan(EL * rad) + 1, low = deep * Math.tan(EL * rad) * job.LIFT + 1;
      const fill = tpls.length > 1 ? ((wide * H / W - deep * Math.sin(EL * rad)) / Math.cos(EL * rad) - 3.1) / (tpls.length - 1) : low;
      const need = Math.max(low, Math.min(full, fill));
      S.pitch = () => need;
      S.setFloors(items, { title: '', facades: job.FACADE !== 'none' });
      if (S.ground) S.ground.visible = false;
      // 외벽 — ghost: 걷어 내지 않고 비치게 남긴다(건물 모양은 보이고 안이 들여다보인다) · none: 그리지 않는다(층마다 공간 조감도만)
      for (const f of S.floors) {
        f.cut = false;
        for (const s of f.sides || []) s.group.visible = job.FACADE !== 'none';
        if (job.FACADE !== 'none') for (const m of f.faMats || []) { m.transparent = true; m.opacity = (m.userData.baseOpacity ?? 1) * job.GHOST; m.depthWrite = false; m.needsUpdate = true; }
      }
      S.aim({ azimuth: AZ, elevation: EL, i: null, pad: 1.03 }, false);
      const blob = await S.snapshot({ w: W, h: H, type: 'image/png' });
      const P = S.pitch();
      // 핀 — 방마다(같은 공간이 방 여럿이면 방마다 같은 번호): 그려진 방은 모두 그 장 오른쪽에 소개된다
      const pins = []; const labels = []; const missing = [];
      S.floors.forEach((f, i) => {
        for (const r of f.tpl.rooms) {
          const id = String(r[0]).replace(/-\d+$/, ''); const n = job.no[id];
          if (!n) { missing.push(r[0]); continue; }
          pins.push({ n, ...S.project(f.ox + r[3] + r[5] / 2, i * P + 0.1, f.oz + r[4] + r[6] / 2) });
        }
        // 층 이름 — 바닥판 앞 왼쪽 변 아래에, 변을 따라 기울여 붙인다(변의 방향: 세계 +x)
        const a = S.project(f.ox + 0.5, i * P - 0.5, f.oz + f.tpl.d + 0.36), b = S.project(f.ox + 6.5, i * P - 0.5, f.oz + f.tpl.d + 0.36);
        labels.push({ text: job.floors[i].name, x: a.x, y: a.y, slope: (b.y - a.y) / (b.x - a.x) });
      });
      // 핀 · 층 이름을 그림 위에 그린다(화면에 보이는 글꼴 그대로)
      const bm = await bitmap(blob);
      const c = new OffscreenCanvas(W, H); const x = c.getContext('2d'); x.drawImage(bm, 0, 0);
      const FONT = "'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
      for (const l of labels) {
        x.save();
        x.setTransform(1, l.slope, 0, 1, l.x, l.y); // 가로는 그대로, 세로만 변의 기울기만큼 밀어 변에 나란하게
        x.font = `700 29px ${FONT}`; x.textBaseline = 'middle';
        const tw = x.measureText(l.text).width, bw = tw + 30, bh = 46;
        x.shadowColor = 'rgba(11,20,64,0.20)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
        x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 4, bw, bh, 11); x.fill();
        x.shadowColor = 'transparent';
        x.strokeStyle = '#d5dae2'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(0, 4, bw, bh, 11); x.stroke();
        x.fillStyle = '#121417'; x.fillText(l.text, 15, 4 + bh / 2 + 1);
        x.restore();
      }
      for (const p of pins) {
        const r = 27, top = p.y - 66;
        x.save();
        x.shadowColor = 'rgba(11,20,64,0.32)'; x.shadowBlur = 8; x.shadowOffsetY = 4;
        x.beginPath();
        x.moveTo(p.x, p.y);
        x.bezierCurveTo(p.x - 8, p.y - 18, p.x - r, top + r + 11, p.x - r, top + r);
        x.arc(p.x, top + r, r, Math.PI, 0, false);
        x.bezierCurveTo(p.x + r, top + r + 11, p.x + 8, p.y - 18, p.x, p.y);
        x.closePath();
        x.fillStyle = '#1428a0'; x.fill();
        x.shadowColor = 'transparent';
        x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.stroke();
        x.fillStyle = '#ffffff'; x.font = `800 ${String(p.n).length > 1 ? 26 : 30}px Manrope, ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(String(p.n), p.x, top + r + 1.5);
        x.restore();
      }
      return { image: await url(await c.convertToBlob({ type: 'image/png' })), pins: pins.map((p) => p.n), missing };
    } finally { S.dispose(); host.remove(); }
  }, job);

  if (!sitesOnly) for (const p of presets) {
    if (only.length && !only.includes(p.vid)) continue;
    const V = content.v[p.vid];
    if (!V) { console.error('내용이 없는 버티컬', p.vid); process.exitCode = 1; continue; }
    const t0 = Date.now();
    const no = Object.fromEntries(V.sp.map((s, i) => [s.id, i + 1]));
    // 투시도의 층 — 같은 층(객실층 × 4 …)은 한 번만. spaces: 그 층에 그려진 공간(번호, 방이 여럿이어도 한 번)
    const seenTpl = new Set(); const seenSp = new Set();
    const floors = p.floors.filter((f) => !seenTpl.has(f.tpl) && seenTpl.add(f.tpl)).map((f) => {
      const ids = [...new Set(f.rooms.map((r) => r.replace(/-\d+$/, '')))].filter((id) => no[id]);
      ids.forEach((id) => seenSp.add(id));
      return { tpl: f.tpl, fv: f.fv, name: f.name, spaces: ids.map((id) => no[id]).sort((a, b) => a - b) };
    });
    const missing = V.sp.filter((s) => !seenSp.has(s.id)).map((s) => s.n);
    if (missing.length) { console.error(p.vid, '건물에 없는 공간', missing); process.exitCode = 1; }
    const title = p.title.split(' (')[0];
    const ext = await shoot({ mode: 'ext', floors: p.floors, title, W: EXT.w, H: EXT.h, AZ, EL, PPM });
    if (ext.touch) { console.error(p.vid, '외관이 판 밖으로 나갔다 — EXT 를 키워야 한다'); process.exitCode = 1; }
    await sharp(png(ext.image)).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(outDir, `${p.vid}.ext.webp`));
    const groups = floorGroups(floors);
    if (!groups) { console.error(p.vid, `층을 공간 ${MAX_ROWS}곳 이하 묶음으로 나눌 수 없다`, floors.map((f) => f.spaces.length)); process.exitCode = 1; continue; }
    // 건물 전체 투시도 + (묶음이 둘 이상이면) 묶음마다 그 층만 그린 투시도
    const cut = await shoot({ mode: 'cut', floors, no, W: CUT.w, H: CUT.h, AZ, EL, GHOST, LIFT, FACADE });
    if (cut.missing.length) { console.error(p.vid, '버티컬 공간이 아닌 방', cut.missing); process.exitCode = 1; }
    const cutSize = await writeCut(`${p.vid}.cut.webp`, png(cut.image));
    const sheets = [];
    if (groups.length === 1) sheets.push({ pic: 'cut', floors: groups[0].floors, spaces: groups[0].spaces, ...cutSize });
    else for (const [k, g] of groups.entries()) {
      const part = await shoot({ mode: 'cut', floors: g.floors.map((i) => floors[i]), no, W: CUT.w, H: CUT.h, AZ, EL, GHOST, LIFT, FACADE });
      sheets.push({ pic: `cut${k + 1}`, floors: g.floors, spaces: g.spaces, ...(await writeCut(`${p.vid}.cut${k + 1}.webp`, png(part.image))) });
    }
    for (let k = groups.length > 1 ? groups.length + 1 : 1; k <= 4; k++) fs.rmSync(path.join(outDir, `${p.vid}.cut${k}.webp`), { force: true });
    table.v[p.vid] = {
      label: title,
      ext: { w: ext.w, h: ext.h, ax: ext.ax, ay: ext.ay, tx: ext.tx, ty: ext.ty },
      cut: cutSize,
      lot: { w: Math.round(ext.size.w * 100) / 100, d: Math.round(ext.size.d * 100) / 100 },
      floors: floors.map((f) => ({ name: f.name, spaces: f.spaces })),
      // 「버티컬별 제안」 장 — 장마다 그림(pic: cut · cut1 · cut2) · 그 그림의 층 · 그 층들에 그려진 공간 전부 · 그림 크기(모양 = w / h)
      sheets,
    };
    console.log(p.vid, `${p.floors.length}층 → 투시도 ${floors.length}층`, sheets.length > 1 ? `장 ${sheets.map((x) => `${x.spaces.length}곳 ${x.w}×${x.h}`).join(' + ')}` : `공간 ${V.sp.length}`, `외관 ${ext.w}×${ext.h}`, `투시도 ${cutSize.w}×${cutSize.h}`, `${Date.now() - t0}ms`);
  }
  table.v = Object.fromEntries(Object.entries(table.v).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(TABLE, JSON.stringify(table) + '\n');

  // ---- 표본 조합의 버티컬 조감도 — 앱과 같은 코드(cross_bird.js)를 페이지에서 돌린다
  if (!only.length || sitesOnly) {
    const { CROSS_SAMPLES } = await import(TPL + '/cross_vertical.js');
    const files = Object.fromEntries(Object.keys(table.v).map((vid) => [vid, 'data:image/webp;base64,' + fs.readFileSync(path.join(outDir, `${vid}.ext.webp`)).toString('base64')]));
    for (const s of CROSS_SAMPLES) {
      const image = await page.evaluate(async ({ vids, meta, files }) => {
        const { renderCrossBird } = await import('/src/domain/templates/cross_bird.js');
        const load = async (vid) => createImageBitmap(await (await fetch(files[vid])).blob());
        const canvas = await renderCrossBird(vids, { meta, load, canvas: (w, h) => new OffscreenCanvas(w, h) });
        const blob = await canvas.convertToBlob({ type: 'image/png' });
        return new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
      }, { vids: s.verticals, meta: table, files: Object.fromEntries(s.verticals.map((v) => [v, files[v]])) });
      await sharp(png(image)).webp({ quality: 86, alphaQuality: 90 }).toFile(path.join(outDir, `site-${s.id}.webp`));
      console.log('site', s.id, s.verticals.join(' + '));
    }
  }
} finally { await Promise.race([browser?.close(), new Promise(r => setTimeout(r, 5000))]); await server.close(); }
process.exit(process.exitCode || 0); // 설치된 Chrome 이 늦게 닫혀도 여기서 끝난다
