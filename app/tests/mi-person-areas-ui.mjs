// 시장 분석 (MI) 장 — 인물 영역과 글이 겹치지 않는다 · 업종 12묶음 × 장 21 을 실제로 그려서 잰다.
//   node app/tests/mi-person-areas-ui.mjs            (BROWSER=webkit: Safari 엔진 · ONLY=FB:L_TOC_MI13,… · SHOTS=<폴더>: 장마다 그림을 남긴다)
// 사용자 지시 2026-12-14: "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해.
//   그리고 admin 에서 업종별로 보면 사람 이미지 영역을 텍스트가 침범하는 경우가 있는데 이러한 디테일이 부족한 부분들을 전부 찾고 해결해."
// 그리는 방식 둘 — 둘 다 깨끗해야 한다:
//   admin  관리자 「전체 파트」의 업종별 미리보기 그대로: 미리보기 문서의 바탕 규칙(admin/resources.py layout_preview — 웹 글꼴 없음) + 실제 fillPreview(admin/web/src/ua-sectors.js)
//   app    앱이 그리는 방식: 웹 글꼴(fonts.css) + 여러 줄 값은 줄바꿈 그대로
// 견본(업종마다의 글 · 그림)에서 없어야 하는 것:
//   글이 인물 위(누끼의 불투명 화소)로 올라감 · 글 상자가 인물 칸과 겹침 · 글끼리 겹침 · 글이 자기 칸 · 카드 · 장 밖으로 나감 · 글이 잘림(말줄임 · 줄 수 한도) ·
//   빈 알약 · 인물이 칸 옆/위에서 잘림 · 인물이 칸에 비해 너무 작음 · 그림이 안 뜸 · 인물 칸의 종류(전신 · 상반신)와 다른 폴더의 그림 · 여러 줄 값의 줄바꿈이 사라짐
// 글이 가장 길 때 — 칸마다 실제 화면에서 잰 한도(app/data/layout_capacity.json: 구성기가 그 칸에 허용하는 양)까지 모든 칸을 한꺼번에 채워도 없어야 하는 것:
//   글이 인물 위로 · 인물 칸 안으로 · 글끼리 겹침 · 글이 칸 · 카드 · 장 밖으로 · (앱이 그리는 방식에서) 글이 잘림
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from 'playwright';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { build } = createRequire(root + 'app/web/package.json')('esbuild');
const bundle = async (contents, opt) => (await build({ stdin: { contents, resolveDir: root }, bundle: true, write: false, logLevel: 'error', nodePaths: [root + 'app/web/node_modules'],
  loader: { '.json': 'json', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, ...opt })).outputFiles[0].text;
const M = await import('data:text/javascript;base64,' + Buffer.from(await bundle(`export * as toc from './app/web/src/domain/templates/toc_templates.js';
export { TOC_SLOTS, TOC_HTML } from './app/web/src/domain/templates/toc_layouts.js';
export * as ua from './admin/web/src/ua-sectors.js';
export { default as VENUES } from './app/scripts/vertical_standard/venue_photos.json';
export { default as MODES } from './app/web/src/domain/templates/slot_modes.json';`, { platform: 'node', format: 'esm' })).toString('base64'));
await M.toc.loadTocContent();
const FILL = await bundle(`export { fillPreview } from './admin/web/src/ua-sectors.js';`, { platform: 'browser', format: 'iife', globalName: 'ADMIN' });
const book = M.ua.sectorBook(M.toc, M.VENUES);
// 관리자 미리보기 문서의 바탕 규칙 — 그 파일의 값 그대로(빈 알약을 숨기는 규칙도 거기 있다)
const ADMIN_CSS = /<style>(html,body\{[^<]*)<\/style>/.exec(fs.readFileSync(root + 'admin/resources.py', 'utf8'))[1];
assert.match(ADMIN_CSS, /\[data-blank="hide"\]:empty\{display:none!important\}/, '관리자 미리보기도 빈 알약을 숨긴다');
assert.match(fs.readFileSync(root + 'app/web/src/styles/styles.css', 'utf8'), /\[data-tb\]\[data-blank="hide"\]:empty \{ display: none !important; \}/, '앱도 빈 알약을 숨긴다');

// ---- 자료를 그대로 내주는 작은 서버(앱 서버 없이)
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.css': 'text/css', '.woff2': 'font/woff2' };
const packs = new Map();
const PAGE = mode => `<!doctype html><html><head><meta charset="utf-8">${mode === 'app' ? '<link rel="stylesheet" href="/fonts/fonts.css">' : ''}
<style>${mode === 'admin' ? ADMIN_CSS : 'html,body{margin:0;width:1280px;height:720px;overflow:hidden}[data-tb][data-blank="hide"]:empty{display:none!important}'}</style><script src="/fill.js"></script></head><body><div id="host"></div></body></html>`;
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://x'); const p = decodeURIComponent(u.pathname);
    if (p === '/page') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(PAGE(u.searchParams.get('mode'))); }
    if (p === '/fill.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(FILL); }
    const pk = /^\/packed\/(.+\.json)\/(\d+)$/.exec(p);
    if (pk) {
      const file = path.join(root, pk[1]); if (!packs.has(file)) packs.set(file, JSON.parse(fs.readFileSync(file, 'utf8')).images);
      const m = /^data:([^;]+);base64,(.*)$/s.exec(packs.get(file)[+pk[2]] || ''); if (!m) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': m[1] }); return res.end(Buffer.from(m[2], 'base64'));
    }
    const file = p.startsWith('/assets/') || p.startsWith('/fonts/') ? path.join(root, 'app/web/public', p) : p.startsWith('/img/') ? path.join(root, p) : null;
    if (!file || !path.resolve(file).startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;

/** 장 하나를 그리고 잰다(페이지 안에서) — { issues, people: [{ i, body, src, fill }] } */
async function measure({ html, ov, mode, stress, cap }) {
  const host = document.getElementById('host');
  const urlOf = src => { const m = /^(.*\.json)#(\d+)$/.exec(src); return m ? '/packed/' + m[1] + '/' + m[2] : (src.startsWith('/') || src.startsWith('data:') ? src : '/' + src); };
  if (mode === 'admin') {
    host.innerHTML = new DOMParser().parseFromString(ADMIN.fillPreview('<!doctype html><html><head></head><body>' + html + '</body></html>', ov, urlOf), 'text/html').body.innerHTML;
  } else {
    host.innerHTML = html;
    for (const [i, v] of Object.entries(ov.t || {})) { const el = host.querySelector(`[data-tb="${i}"]`); if (!el || v == null) continue; if (typeof v === 'object' && v.html != null) el.innerHTML = v.html; else el.textContent = String(v); }
    for (const [i, v] of Object.entries(ov.img || {})) { const src = v && typeof v === 'object' ? v.src : v; if (!src) continue; const box = host.querySelector(`[data-img="${i}"]`); const im = box && (box.tagName === 'IMG' ? box : box.querySelector('img'));
      if (im) { im.setAttribute('src', urlOf(src)); im.removeAttribute('data-fill'); } }
  }
  const lost = [];   // 여러 줄 값의 줄바꿈이 그대로 있는가 — 관리자 미리보기가 줄바꿈을 걷어 한 줄로 붙이면 글이 옆 칸(인물)으로 넘어갔다(2026-12-14)
  for (const [i, v] of Object.entries(ov.t || {})) {
    const want = typeof v === 'object' && v && v.html ? (String(v.html).match(/<br\s*\/?>/gi) || []).length : 0; if (!want) continue;
    const el = host.querySelector(`[data-tb="${i}"]`); if (el && el.querySelectorAll('br').length !== want) lost.push({ type: 'line-breaks-lost', tb: i, txt: el.textContent.slice(0, 30) });
  }
  if (stress) {   // 칸마다 실제 화면에서 잰 한도(app/data/layout_capacity.json — 구성기가 그 칸에 허용하는 양)까지, 모든 칸을 한꺼번에
    for (const [i, [per, lines]] of Object.entries(cap || {})) {
      const el = host.querySelector(`[data-tb="${i}"]`); if (!el) continue;
      el.textContent = lines > 1 ? Array(lines).fill('가'.repeat(Math.max(1, Math.floor(per) - 1))).join(' ') : '가'.repeat(Math.max(1, Math.floor(per)));
    }
  }
  for (const im of host.querySelectorAll('img[data-fill]')) { im.setAttribute('src', urlOf(im.getAttribute('data-fill'))); im.removeAttribute('data-fill'); }
  for (const im of host.querySelectorAll('img')) { const s = im.getAttribute('src') || ''; if (s && !s.startsWith('/') && !s.startsWith('data:') && !s.startsWith('http')) im.setAttribute('src', urlOf(s)); }
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await Promise.all([...host.querySelectorAll('img')].map(im => (im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))));
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const R = r => ({ x: r.left, y: r.top, w: r.width, h: r.height });
  const inter = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y; return w > 0 && h > 0 ? { x, y, w, h } : null; };
  const sheet = host.firstElementChild; const issues = [...lost];
  // ---- 글 칸: 보이는 글의 줄 상자(자기 · 조상 칸이 자르는 부분은 뺀다) · 글자 높이만큼의 상자 · 잘렸는가
  const texts = [];
  for (const el of sheet.querySelectorAll('[data-tb]')) {
    const cs = getComputedStyle(el); const txt = el.textContent.trim(); const fs_ = parseFloat(cs.fontSize);
    let clip = { x: 0, y: 0, w: 1280, h: 720 };
    for (let a = el; a && a !== sheet; a = a.parentElement) {
      const st = getComputedStyle(a); const cx = st.overflowX !== 'visible', cy = st.overflowY !== 'visible'; if (!cx && !cy) continue;
      const b = R(a.getBoundingClientRect()); clip = inter(clip, { x: cx ? b.x : -1e4, y: cy ? b.y : -1e4, w: cx ? b.w : 2e4, h: cy ? b.h : 2e4 }) || { x: 0, y: 0, w: 0, h: 0 };
    }
    const rg = document.createRange(); rg.selectNodeContents(el);
    const raw = [...rg.getClientRects()].map(R).filter(r => r.w > 0.5 && r.h > 0.5);
    const lines = raw.map(r => inter(r, clip)).filter(r => r && r.w > 0.5 && r.h > 0.5);
    const over = (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth) || (cs.overflowY !== 'visible' && cs.overflowY !== 'clip' && el.scrollHeight > el.clientHeight + Math.max(2, fs_ * .3));
    const cut = over || raw.some(r => { const c = inter(r, clip); return !c || c.w < r.w - 1.5 || c.h < r.h - Math.max(1.5, fs_ * .3); });
    let ink = null; for (const r of lines) ink = ink ? { x: Math.min(ink.x, r.x), y: Math.min(ink.y, r.y), w: Math.max(ink.x + ink.w, r.x + r.w) - Math.min(ink.x, r.x), h: Math.max(ink.y + ink.h, r.y + r.h) - Math.min(ink.y, r.y) } : { ...r };
    const glyph = lines.map(r => ({ x: r.x, y: r.y + Math.max(0, (r.h - fs_ * 1.05) / 2), w: r.w, h: Math.min(r.h, fs_ * 1.05) }));
    texts.push({ el, i: el.getAttribute('data-tb'), txt, box: R(el.getBoundingClientRect()), glyph, ink, cut, bg: cs.backgroundColor, vis: cs.visibility !== 'hidden' && cs.display !== 'none' });
  }
  // ---- 카드(바탕이 있는 판)
  const cards = [];
  for (const el of sheet.querySelectorAll('div')) {
    if (el.hasAttribute('data-tb') || el.closest('[data-img]')) continue;
    const bg = getComputedStyle(el).backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
    const r = R(el.getBoundingClientRect()); if (r.w < 60 || r.h < 30 || (r.w >= 1270 && r.h >= 710)) continue;
    cards.push(r);
  }
  // ---- 그림 칸: 인물은 칸 안에 그려진 불투명 화소까지
  const slots = []; const people = [];
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const g = cv.getContext('2d', { willReadFrequently: true });
  for (const el of sheet.querySelectorAll('[data-img]')) {
    const im = el.tagName === 'IMG' ? el : el.querySelector('img'); const r = R(el.getBoundingClientRect());
    const s = { i: el.getAttribute('data-img'), kind: el.getAttribute('data-kind') || '', body: el.getAttribute('data-body') || '', slot: el.getAttribute('data-slot') || '', r, src: im ? im.getAttribute('src') || '' : '', ok: !!(im && im.naturalWidth) };
    if (!s.ok) { issues.push({ type: 'image-missing', img: s.i, src: s.src.slice(0, 80) }); slots.push(s); continue; }
    if (s.kind === 'person') {
      const ir = R(im.getBoundingClientRect()); const st = getComputedStyle(im); let d = { ...ir };
      if (st.objectFit === 'contain' || st.objectFit === 'cover') {
        const k = st.objectFit === 'contain' ? Math.min(ir.w / im.naturalWidth, ir.h / im.naturalHeight) : Math.max(ir.w / im.naturalWidth, ir.h / im.naturalHeight);
        const dw = im.naturalWidth * k, dh = im.naturalHeight * k; const [px, py] = st.objectPosition.split(' ').map(v => parseFloat(v) / 100);
        d = { x: ir.x + (ir.w - dw) * (isNaN(px) ? .5 : px), y: ir.y + (ir.h - dh) * (isNaN(py) ? .5 : py), w: dw, h: dh };
      }
      g.clearRect(0, 0, 1280, 720); g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.drawImage(im, d.x, d.y, d.w, d.h); g.restore();
      const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), w = Math.min(1280 - x0, Math.ceil(r.w)), h = Math.min(720 - y0, Math.ceil(r.h));
      const data = g.getImageData(x0, y0, w, h).data; const A = new Uint8Array(w * h); let top = h, bottom = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 48) { A[y * w + x] = 1; if (y < top) top = y; if (y > bottom) bottom = y; }
      s.mask = { x0, y0, w, h, A }; s.tall = bottom < 0 ? 0 : bottom - top + 1;
      s.clip = { L: Math.max(0, (r.x - d.x) / d.w), R: Math.max(0, (d.x + d.w - r.x - r.w) / d.w), T: Math.max(0, (r.y - d.y) / d.h), B: Math.max(0, (d.y + d.h - r.y - r.h) / d.h) };
      s.fit = st.objectFit;
      people.push({ i: s.i, body: s.body, slot: s.slot, src: s.src, fill: +(s.tall / r.h).toFixed(2) });
    }
    slots.push(s);
  }
  const hit = (s, rect) => { const m = s.mask; let n = 0; const xa = Math.max(m.x0, Math.floor(rect.x)), xb = Math.min(m.x0 + m.w, Math.ceil(rect.x + rect.w)), ya = Math.max(m.y0, Math.floor(rect.y)), yb = Math.min(m.y0 + m.h, Math.ceil(rect.y + rect.h));
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) if (m.A[(y - m.y0) * m.w + (x - m.x0)]) n++; return n; };
  for (const s of slots) {
    if (s.kind !== 'person' || !s.ok) continue;
    // 인물 칸의 모양: 사진 칸과 다른 종류 · 전신/상반신 · 그 종류의 폴더 · 통째로(contain)
    if (s.slot !== 'Person' || !/^(full|upper)$/.test(s.body)) issues.push({ type: 'person-slot-untyped', img: s.i, slot: s.slot, body: s.body });
    else if (!s.src.includes(`/assets/mi/people/${s.body}/`)) issues.push({ type: 'person-wrong-asset', img: s.i, body: s.body, src: s.src });
    if (s.fit !== 'contain') issues.push({ type: 'person-not-contained', img: s.i, fit: s.fit });
    if (!s.tall) { issues.push({ type: 'person-empty', img: s.i }); continue; }
    if (s.clip.L > .01 || s.clip.R > .01 || s.clip.T > .01 || s.clip.B > .01) issues.push({ type: 'person-clipped', img: s.i, src: s.src.split('/').pop() });
    if (s.tall < s.r.h * .7) issues.push({ type: 'person-small', img: s.i, fill: +(s.tall / s.r.h).toFixed(2), src: s.src.split('/').pop() });
    for (const t of texts) {
      if (!t.txt || !t.vis) continue;
      let px = 0; for (const r of t.glyph) px += hit(s, r);
      if (px > 6) issues.push({ type: 'text-on-person', tb: t.i, img: s.i, px, txt: t.txt.slice(0, 30) });
      else { const bx = t.ink && inter(t.ink, s.r); if (bx && bx.w > 2 && bx.h > 2) issues.push({ type: 'text-in-person-slot', tb: t.i, img: s.i, txt: t.txt.slice(0, 30) }); }
    }
  }
  for (const s of slots) if (s.kind !== 'person' && /\/assets\/mi\/people\//.test(s.src)) issues.push({ type: 'person-asset-in-photo-slot', img: s.i, kind: s.kind, src: s.src });
  for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) {
    const A = texts[a], B = texts[b]; if (!A.txt || !B.txt || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    let area = 0; for (const ra of A.glyph) for (const rb of B.glyph) { const x = inter(ra, rb); if (x) area += x.w * x.h; }
    if (area > 12) issues.push({ type: 'text-on-text', tb: A.i, tb2: B.i, txt: A.txt.slice(0, 20) + ' ⟷ ' + B.txt.slice(0, 20) });
  }
  for (const t of texts) {
    if (!t.txt) { if (t.vis && t.bg && t.bg !== 'rgba(0, 0, 0, 0)' && t.box.w > 4 && t.box.h > 4) issues.push({ type: 'empty-pill', tb: t.i }); continue; }
    if (!t.ink) continue;
    if (t.cut) issues.push({ type: 'text-truncated', tb: t.i, txt: t.txt.slice(0, 30) });
    if (t.ink.x + t.ink.w - (t.box.x + t.box.w) > 1.5) issues.push({ type: 'text-overflows-box', tb: t.i, txt: t.txt.slice(0, 30) });
    if (t.ink.x + t.ink.w > 1216.5 || t.ink.y + t.ink.h > 700 || t.ink.x < 63) issues.push({ type: 'text-off-sheet', tb: t.i, txt: t.txt.slice(0, 30) });
    const home = cards.filter(c => t.ink.x >= c.x - 1 && t.ink.x <= c.x + c.w && t.ink.y >= c.y - 1 && t.ink.y <= c.y + c.h).sort((p, q) => p.w * p.h - q.w * q.h)[0];
    if (home && (t.ink.x + t.ink.w - (home.x + home.w) > -6 || t.ink.y + t.ink.h - (home.y + home.h) > -3)) issues.push({ type: 'text-leaves-card', tb: t.i, txt: t.txt.slice(0, 30) });
  }
  return { issues, people };
}

const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const browser = await engine.launch({ headless: true, ...(engine === chromium ? (process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }) : {}) });
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
const shots = process.env.SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
// 글이 가장 길 때에도 없어야 하는 것(그림 크기는 견본에서만 본다 · 잘림은 앱이 그리는 방식에서 본다)
const CAP = JSON.parse(fs.readFileSync(root + 'app/data/layout_capacity.json', 'utf8'));
const STRESS = new Set(['text-on-person', 'text-in-person-slot', 'text-on-text', 'text-off-sheet', 'text-overflows-box', 'text-leaves-card', 'person-clipped', 'person-not-contained']);
const failures = []; let sheets = 0, persons = 0;
try {
  for (const mode of ['admin', 'app']) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
    await page.goto(origin + '/page?mode=' + mode);
    for (const C of book.clusters) for (const sh of book.sheets(C.id)) {
      if (only && !only.has(C.id + ':' + sh.f) && !only.has(C.id) && !only.has(sh.f)) continue;
      const cap = (CAP.layouts[sh.f] || {}).cells; assert.ok(cap, `${sh.f}: 칸 용량을 재지 않았다(node build/toc/mi_capacity.mjs)`);
      // 가장 긴 글은 앱이 그리는 방식에서만 본다 — 그 한도는 앱 글꼴로 잰 「잘리지 않는 양」이다(관리자 미리보기는 웹 글꼴 없이 그려 글자 너비가 다르고,
      // 견본만 보여 준다). 앱에서는 잘림도 없어야 한다.
      for (const stress of mode === 'app' ? [false, true] : [false]) {
        const res = await page.evaluate(measure, { html: M.TOC_HTML[sh.f], ov: sh.ov, mode, stress, cap });
        for (const x of res.issues) if (!stress || STRESS.has(x.type) || x.type === 'text-truncated') failures.push(`${mode}${stress ? ' · 긴 글' : ''} ${C.id} ${sh.f.replace('L_TOC_', '')} ${JSON.stringify(x)}`);
        if (!stress) { sheets++; persons += res.people.length; if (shots) await page.screenshot({ path: path.join(shots, `${mode}-${C.id}-${sh.f.replace('L_TOC_', '')}.png`) }); }
      }
    }
    await page.context().close();
  }
} finally { await browser.close(); server.close(); }
if (!only) { assert.equal(sheets, 2 * 12 * 21, '업종 12묶음 × 장 21 × 그리는 방식 2'); assert.ok(persons >= 2 * 12 * 15, '인물 칸: 업종마다 15곳 이상'); }
assert.deepEqual(failures.slice(0, 40), [], `MI 장 ${failures.length}곳`);
console.log(`ok — MI 장 ${sheets}번 그림(관리자 미리보기 · 앱, ${process.env.BROWSER === 'webkit' ? 'WebKit' : 'Chrome'}) · 인물 칸 ${persons}곳: 견본 · 가장 긴 글 모두 인물 영역이 비어 있다`);
