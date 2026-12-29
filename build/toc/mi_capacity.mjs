// 시장 분석 (MI) 장의 글 칸마다 「실제 화면에서 들어가는 양」을 잰다 → app/data/layout_capacity.json (그 파일의 MI 항목만 바꾼다)
//
//   node build/toc/mi_capacity.mjs            다시 재서 쓴다(Chrome 이 필요 — app/web 의 playwright · vite 로 앱이 그리는 그대로 그린다)
//   node build/toc/mi_capacity.mjs --check    장이 바뀌었는데 다시 재지 않았으면 실패한다(브라우저 없이 — 시험이 부른다)
//
// 왜: 서버 구성기는 화면을 보지 않는다. 칸 길이 한도를 레이아웃 글의 너비 · 높이 속성에서 어림했는데(너비를 모르면 360px, 여러 줄 칸도 한 줄),
//     글 칸 339개 가운데 91칸은 한도가 실제 칸보다 길고 57칸은 실제의 60%도 안 됐다(2026-12-14 검토). 넘친 글은 말줄임으로 조용히 잘렸다.
//     여기서 잰 값이 그 칸의 한도가 된다 — app/api/layout_capacity.py 가 읽어 쓰는 모델에게 주는 한도 · 「이 글이 들어가는가」 판정에 쓴다.
//
// 재는 것(칸마다 [per, lines, solo] · 장마다 rows):
//   per    한 줄에 들어가는 양(한글 한 글자 = 1, 소수: 숫자 · 쉼표 하나만큼 남는 자리) — 한 줄 칸은 그 칸에 한글을 한 글자씩 늘려 말줄임 · 겹침 · 칸 밖으로 나감이 생기기 직전,
//          여러 줄 칸은 칸의 글 너비 ÷ 한글 한 글자 너비
//   lines  보이는 줄 수 — 한 줄 칸 1, 여러 줄 칸은 줄을 늘려 잘림 · 겹침이 생기기 직전
//   solo   옆 칸이 견본 그대로일 때 그 칸 혼자의 한도(per 와 같은 단위)
//   rows   같은 가로 줄에서 너비를 나눠 쓰는 칸 묶음(칸 번호들) — 한 칸이 짧으면 옆 칸이 solo 까지 더 쓸 수 있다
//   먼저 칸을 하나씩 재고(solo), 그다음 모든 칸을 한도까지 한꺼번에 채워 깨지지 않을 때까지 줄인다(per · lines) — 같은 줄의 알약, 같은 카드의 줄들은
//   자리를 나눠 쓰기 때문이다. 줄일 때 견본이 차지하던 자리 아래로는 줄이지 않는다. 그래서 per · lines 는 「모든 칸이 한도까지 차도 잘리거나 겹치지 않는다」는 값이다.
// glyph  한글 한 글자를 1 로 본 다른 글자의 너비(숫자 · 영문 · 공백 · 문장부호 — 앱 글꼴에서 굵기 400 · 800 가운데 넓은 쪽)
// Chrome 과 WebKit(Safari) 두 엔진에서 재서 칸마다 작은 쪽을 쓴다.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const OUT = path.join(root, 'app/data/layout_capacity.json');
const check = process.argv.includes('--check');
const require = createRequire(root + 'app/web/package.json');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'app/data/mi_layouts.json'), 'utf8')).layouts;
const built = await require('esbuild').build({ stdin: { contents: `export { TOC_HTML } from './app/web/src/domain/templates/toc_layouts.js';`, resolveDir: root }, bundle: true, write: false,
  platform: 'node', format: 'esm', logLevel: 'error' });
const { TOC_HTML } = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
const hash = f => crypto.createHash('sha256').update(TOC_HTML[f]).digest('hex').slice(0, 16);
const fids = Object.keys(spec).sort();
const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { layouts: {} };

if (check) {
  const stale = fids.filter(f => (prev.layouts[f] || {}).hash !== hash(f));
  const missing = fids.flatMap(f => Object.entries(spec[f].cells).filter(([n, c]) => !['F', 'S'].includes(c.src) && n !== 'conf' && !((prev.layouts[f] || {}).cells || {})[c.i]).map(([n]) => `${f}.${n}`));
  if (stale.length || missing.length) { console.error('layout_capacity.json 이 지금 장과 다릅니다 — node build/toc/mi_capacity.mjs', { stale, missing: missing.slice(0, 8) }); process.exit(1); }
  console.log(`layout_capacity.json — MI ${fids.length}장 그대로`);
  process.exit(0);
}

const { chromium, webkit } = await import(pathToFileURL(require.resolve('playwright')).href).then(m => m.default || m);
const { createServer } = await import(pathToFileURL(path.join(root, 'app/web/node_modules/vite/dist/node/index.js')).href);
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const boot = { catalog: read('catalog'), products: read('products_db'), images: read('images'), capabilities: null, user: { username: 't', auth_enabled: false } };
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
await server.listen();
// Chrome 과 WebKit(Safari) 은 글자 너비가 조금 다르다 — 두 엔진에서 재서 칸마다 작은 쪽을 쓴다(한쪽에서만 잰 한도는 다른 쪽에서 말줄임이 생겼다)
const runs = [];
try {
for (const [name, launch] of [['Chrome', () => chromium.launch({ headless: true, channel: 'chrome' })], ['WebKit', () => webkit.launch({ headless: true })]]) {
const browser = await launch();
let out;
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  await ctx.route(u => u.pathname.startsWith('/api/'), r => new URL(r.request().url()).pathname === '/api/bootstrap' ? r.fulfill({ json: boot }) : r.fulfill({ status: 503, json: {} }));
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await page.locator('.home').waitFor();
  const want = Object.fromEntries(fids.map(f => [f, Object.entries(spec[f].cells).filter(([n, c]) => !['F', 'S'].includes(c.src) && n !== 'conf').map(([, c]) => c.i)]));
  out = await page.evaluate(async (want) => {
    const { layoutHtml } = await import('/src/services/catalog.js').then(async (m) => { await m.loadLayoutHtml(); return m; });   // 장의 HTML 은 따로 실린다(2026-12-28 부터)
    const host = document.createElement('div'); host.className = 'slide-inner';
    host.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;background:#fff;z-index:9999;overflow:hidden'; document.body.appendChild(host);
    const box = host.getBoundingClientRect();   // (자리를 나눠 쓰는 상자를 찾을 때: 장 전체를 싼 상자는 뺀다)
    // 깨끗한 장의 기준은 화면 시험(app/tests/mi-person-areas-ui.mjs)과 같다 — 그 시험이 이 값으로 모든 칸을 채워 다시 본다:
    //   cut 말줄임 · 조상이 자름 · box 자기 칸보다 넓음 · out 장의 여백 밖 · card 자기 카드를 벗어남 · over 다른 글과 겹침 · person 인물 칸에 들어감
    const R = r => ({ x: r.left, y: r.top, w: r.width, h: r.height });
    const inter = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), w = Math.min(a.x + a.w, b.x + b.w) - x, h = Math.min(a.y + a.h, b.y + b.h) - y; return w > 0 && h > 0 ? { x, y, w, h } : null; };
    let cards = [], persons = [];
    const frame = () => {   // (장을 그린 뒤 한 번) 바탕이 있는 판 · 인물 칸
      const sheet = host.firstElementChild; cards = []; persons = [];
      for (const el of sheet.querySelectorAll('div')) {
        if (el.hasAttribute('data-tb') || el.closest('[data-img]')) continue;
        const bg = getComputedStyle(el).backgroundColor; if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') continue;
        const r = R(el.getBoundingClientRect()); if (r.w < 60 || r.h < 30 || (r.w >= 1270 && r.h >= 710)) continue;
        cards.push(r);
      }
      for (const el of sheet.querySelectorAll('[data-kind="person"]')) persons.push(R(el.getBoundingClientRect()));
    };
    const issues = () => {
      const sheet = host.firstElementChild, bad = new Set(), texts = [];
      for (const el of sheet.querySelectorAll('[data-tb]')) {
        const cs = getComputedStyle(el), txt = el.textContent.trim(), fs_ = parseFloat(cs.fontSize), id = el.dataset.tb;
        if (!txt || cs.display === 'none' || cs.visibility === 'hidden') continue;
        let clip = { x: 0, y: 0, w: 1280, h: 720 };
        for (let a = el; a && a !== sheet; a = a.parentElement) {
          const st = getComputedStyle(a), cx = st.overflowX !== 'visible', cy = st.overflowY !== 'visible'; if (!cx && !cy) continue;
          const b = R(a.getBoundingClientRect()); clip = inter(clip, { x: cx ? b.x : -1e4, y: cy ? b.y : -1e4, w: cx ? b.w : 2e4, h: cy ? b.h : 2e4 }) || { x: 0, y: 0, w: 0, h: 0 };
        }
        const rg = document.createRange(); rg.selectNodeContents(el);
        const raw = [...rg.getClientRects()].map(R).filter(r => r.w > 0.5 && r.h > 0.5);
        const lines = raw.map(r => inter(r, clip)).filter(r => r && r.w > 0.5 && r.h > 0.5);
        const over = (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth) || (cs.overflowY !== 'visible' && cs.overflowY !== 'clip' && el.scrollHeight > el.clientHeight + Math.max(2, fs_ * .3));
        if (over || raw.some(r => { const c = inter(r, clip); return !c || c.w < r.w - 1.5 || c.h < r.h - Math.max(1.5, fs_ * .3); })) bad.add('cut:' + id);
        let ink = null; for (const r of lines) ink = ink ? { x: Math.min(ink.x, r.x), y: Math.min(ink.y, r.y), w: Math.max(ink.x + ink.w, r.x + r.w) - Math.min(ink.x, r.x), h: Math.max(ink.y + ink.h, r.y + r.h) - Math.min(ink.y, r.y) } : { ...r };
        if (!ink) continue;
        const box_ = R(el.getBoundingClientRect());
        if (ink.x + ink.w - (box_.x + box_.w) > 1.5) bad.add('box:' + id);
        if (ink.x + ink.w > 1216.5 || ink.y + ink.h > 700 || ink.x < 63) bad.add('out:' + id);
        const home = cards.filter(c => ink.x >= c.x - 1 && ink.x <= c.x + c.w && ink.y >= c.y - 1 && ink.y <= c.y + c.h).sort((p, q) => p.w * p.h - q.w * q.h)[0];
        if (home && (ink.x + ink.w - (home.x + home.w) > -6 || ink.y + ink.h - (home.y + home.h) > -3)) bad.add('card:' + id);
        if (persons.some(p => { const x = inter(ink, p); return x && x.w > 2 && x.h > 2; })) bad.add('person:' + id);
        texts.push({ el, id, glyph: lines.map(r => ({ x: r.x, y: r.y + Math.max(0, (r.h - fs_ * 1.05) / 2), w: r.w, h: Math.min(r.h, fs_ * 1.05) })) });
      }
      for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) {
        const A = texts[a], B = texts[b]; if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
        let area = 0; for (const ra of A.glyph) for (const rb of B.glyph) { const x = inter(ra, rb); if (x) area += x.w * x.h; }
        if (area > 12) bad.add('over:' + A.id + '/' + B.id);
      }
      return bad;
    };
    const most = (ok, hi) => { if (!ok(1)) return 0; if (ok(hi)) return hi; let lo = 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ok(mid)) lo = mid; else hi = mid; } return lo; };
    const res = { layouts: {}, rows: {}, glyph: null, baseline: [], stuck: [] };
    for (const [f, ids] of Object.entries(want)) {
      host.innerHTML = layoutHtml(f); await document.fonts.ready; await new Promise(r => requestAnimationFrame(() => r()));
      frame();
      const base = issues(); if (base.size) res.baseline.push([f, [...base]]);
      const cells = {}, sample = {}, small = {};
      // 한글 글자 수로 친 너비 u 만큼의 글 — 한글 ⌊u⌋자에, 남는 자리에 숫자(0) 나 쉼표 하나(큰 숫자 칸은 한 글자 차이가 크다). 실제로 채운 너비를 함께 돌려준다
      const fill = (i, u) => { const n = Math.floor(u + 1e-6), r = u - n, [d, c] = small[i]; return r >= d - 1e-6 ? ['가'.repeat(n) + '0', n + d] : r >= c - 1e-6 ? ['가'.repeat(n) + ',', n + c] : ['가'.repeat(n), n]; };
      for (const i of ids) {
        const el = host.querySelector(`[data-tb="${i}"]`); if (!el) continue;
        const cs = getComputedStyle(el), keep = el.innerHTML;
        const clean = () => { for (const x of issues()) if (!base.has(x)) return false; return true; };
        // 견본이 차지하는 양(이 장이 그 칸에 주려던 자리) — 한글 글자 수로 친 너비 · 줄 수
        const rg0 = document.createRange(); rg0.selectNodeContents(el); const rs0 = [...rg0.getClientRects()].filter(r => r.width > 0.5 && r.height > 1);
        const tops = [...new Set(rs0.map(r => Math.round(r.top)))];
        const probe0 = document.createElement('span'); probe0.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; el.appendChild(probe0);
        const advOf = ch => { probe0.textContent = ch.repeat(20); return probe0.getBoundingClientRect().width / 20; };
        const adv0 = advOf('가'); small[i] = [advOf('0') / adv0, advOf(',') / adv0]; probe0.remove();
        sample[i] = [Math.max(0, ...tops.map(t => rs0.filter(r => Math.round(r.top) === t).reduce((n, r) => n + r.width, 0))) / adv0, Math.max(1, tops.length)];
        let per, lines;
        if (cs.whiteSpace === 'nowrap') {
          per = most(n => { el.textContent = '가'.repeat(n); return clean(); }, 160); lines = per ? 1 : 0;
          for (const extra of small[i]) { const [text, w] = fill(i, per + extra); el.textContent = text; if (clean()) { per = w; break; } }   // 한 글자가 안 되는 남은 자리
        } else {
          el.textContent = Array(40).fill('가나다').join(' ');   // 칸이 가장 넓어진 상태에서 글 너비를 잰다
          const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; probe.textContent = '가'.repeat(20); el.appendChild(probe);
          const adv = probe.getBoundingClientRect().width / 20; probe.remove();
          const width = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          per = Math.max(0, Math.floor((width + 0.5) / adv));
          const clamp = parseInt(cs.webkitLineClamp, 10) || 0;
          // 한 낱말이 한 줄을 채우는 글로 줄 수를 늘린다(낱말 둘이 한 줄에 못 들어가는 길이)
          const word = '가'.repeat(Math.max(1, per - 1));
          lines = per ? most(k => { el.textContent = Array(k).fill(word).join(' '); return clean(); }, clamp || 12) : 0;
        }
        el.innerHTML = keep;
        cells[i] = [per, lines];
      }
      // ---- 한꺼번에: 칸을 하나씩 잰 값은 옆 칸이 견본일 때의 값이다. 모든 칸이 한도까지 차도 깨지지 않게 줄인다(같은 줄의 알약 · 같은 카드의 줄들은 자리를 나눠 쓴다).
      const els = Object.fromEntries(Object.keys(cells).map(i => [i, host.querySelector(`[data-tb="${i}"]`)]));
      const kept = Object.fromEntries(Object.entries(els).map(([i, el]) => [i, el.innerHTML]));
      // 칸마다 자리는 견본이 차지하던 양(low)에서 혼자 잴 때의 양(solo) 사이 — 서로 밀어내는 칸들은 그 사이를 같은 비율(lam)로 줄인다. 견본 자리 아래로는
      // 줄이지 않는다(그 장이 그 칸에 주려던 자리 — 큰 숫자 칸이 옆의 단위 칸에 밀려 한 글자가 되지 않게).
      const wide = Object.fromEntries(Object.entries(cells).map(([i, v]) => [i, v[0]])), solo = Object.fromEntries(Object.entries(cells).map(([i, v]) => [i, v[1]]));
      const multi = Object.keys(cells).filter(i => solo[i] > 1);
      const low = Object.fromEntries(Object.keys(cells).map(i => [i, multi.includes(i) ? wide[i] : Math.min(wide[i], fill(i, sample[i][0] || 1)[1] || Math.min(wide[i], 1))]));
      const lowLines = Object.fromEntries(Object.keys(cells).map(i => [i, Math.min(solo[i], sample[i][1])]));
      const lam = Object.fromEntries(Object.keys(cells).map(i => [i, 1])), per = { ...wide }, lines = { ...lowLines };
      const fillAll = () => { for (const [i, el] of Object.entries(els)) el.textContent = lines[i] > 1 ? Array(lines[i]).fill('가'.repeat(Math.max(1, per[i] - 1))).join(' ') : fill(i, per[i])[0]; };
      const fresh = () => { fillAll(); return [...issues()].filter(x => !base.has(x)); };
      // 문제에 이름이 나온 칸과, 그 칸과 자리를 나눠 쓰는 잰 칸들 — 같은 가로 줄(flex row)이나 같은 자르는 상자 안의 칸(옆 칸이 커져서 밀린 것이면
      // 밀린 칸만 줄여서는 풀리지 않는다). 그런 조상이 없으면 잰 칸을 품은 가장 가까운 조상.
      const named = bad => { const out = new Set();
        for (const id of bad.flatMap(x => x.split(':')[1].split('/'))) {
          if (id in cells) out.add(id);
          let near = null, shared = null;
          for (let p = host.querySelector(`[data-tb="${id}"]`)?.parentElement; p && p !== host; p = p.parentElement) {
            const pr = p.getBoundingClientRect(); if (pr.width >= box.width - 40 && pr.height >= box.height - 40) break;   // 장 전체를 싼 상자는 「자리를 나눠 쓰는」 상자가 아니다
            const inside = Object.keys(cells).filter(i => p.contains(els[i])); if (!inside.length) continue;
            near = near || inside; const ps = getComputedStyle(p);
            if (inside.length > 1 && ((/flex/.test(ps.display) && /^row/.test(ps.flexDirection)) || ps.overflowX !== 'visible' || ps.overflowY !== 'visible')) { shared = inside; break; }
          }
          (shared || (id in cells ? [] : near) || []).forEach(i => out.add(i));
        }
        return out; };
      const narrow = hit => { let any = false; for (const i of hit) if (lam[i] > 0 && wide[i] > low[i]) { lam[i] = Math.max(0, +(lam[i] - 0.1).toFixed(2)); per[i] = Math.max(low[i], fill(i, low[i] + lam[i] * (wide[i] - low[i]))[1]); any = true; } return any; };
      for (let round = 0; round < 60; round++) { const bad = fresh(); if (!bad.length) break; if (!narrow(named(bad))) { res.stuck.push([f, 'A', bad]); break; } }   // A. 줄 수는 견본대로일 때
      // B. 여러 줄 칸 — 같은 묶음(둘 이상의 여러 줄 칸을 품은 조상)은 같은 줄 수로, 묶음마다 깨지지 않는 가장 큰 줄 수
      const groups = new Map();
      for (const i of multi) {   // (가장 바깥의 그런 조상 — 카드 안의 줄들이 줄마다 따로 묶이면 먼저 잰 줄이 자리를 다 가져간다. 장 전체를 싼 상자는 빼고)
        let key = els[i];
        for (let p = els[i].parentElement; p && p !== host; p = p.parentElement) {
          const pr = p.getBoundingClientRect(); if (pr.width >= box.width - 40 && pr.height >= box.height - 40) break;
          if (multi.some(j => j !== i && p.contains(els[j]))) key = p;
        }
        if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i);
      }
      for (const g of groups.values()) {
        const top = Math.max(...g.map(i => solo[i]));
        const k = most(n => { for (const i of g) lines[i] = Math.min(solo[i], Math.max(lowLines[i], n)); return !fresh().length; }, top);
        for (const i of g) lines[i] = Math.min(solo[i], Math.max(lowLines[i], k || 1));
      }
      // 같은 줄 수로는 더 못 늘려도 남는 자리가 있으면 앞 칸부터 한 줄씩 더 준다(카드가 빠듯한 장에서 모든 줄이 한 줄로 묶이지 않게)
      for (let pass = 0, any = true; any && pass < 6; pass++) {
        any = false;
        for (const i of multi) { if (lines[i] >= solo[i]) continue; lines[i] += 1; if (fresh().length) lines[i] -= 1; else any = true; }
      }
      for (let round = 0; round < 60; round++) {   // C. 모두 함께 — 남은 충돌은 걸린 칸의 줄 수부터, 그다음 너비
        const bad = fresh(); if (!bad.length) break; const hit = named(bad); let any = false;
        for (const i of hit) if (lines[i] > lowLines[i]) { lines[i] -= 1; any = true; }
        if (!any && !narrow(hit)) { res.stuck.push([f, 'C', bad]); break; }
      }
      // 같은 가로 줄에서 너비를 나눠 쓰는 칸들(줄바꿈 없는 flex 줄의 아이들) — 한 칸이 짧으면 옆 칸이 그만큼 더 쓸 수 있다. 서버는 칸마다의 몫(per)을 넘는 글도
      // 「그 줄의 글을 모두 더한 너비가 줄의 몫을 넘지 않고, 그 칸 혼자 잴 때의 한도(solo) 안」이면 들어가는 것으로 본다. 여기서 그 셈이 맞는 줄만 남긴다:
      // 한 칸을 가장 넓게, 나머지를 견본 자리로 두어도 깨지지 않는 줄.
      const rowOf = i => { for (let p = els[i].parentElement; p && p !== host; p = p.parentElement) { const ps = getComputedStyle(p); if (/flex/.test(ps.display) && /^row/.test(ps.flexDirection)) return ps.flexWrap === 'nowrap' ? p : null; } return null; };
      const byRow = new Map();
      for (const i of Object.keys(cells)) { if (lines[i] > 1 || solo[i] > 1) continue; const r = rowOf(i); if (r) { if (!byRow.has(r)) byRow.set(r, []); byRow.get(r).push(i); } }
      const rows = [];
      for (const g of byRow.values()) {
        if (g.length < 2 || !g.some(i => per[i] < wide[i] - 0.01)) continue;
        const total = g.reduce((n, i) => n + per[i], 0), joint = { ...per };
        let ok = true;
        for (const i of g) {
          for (const j of g) per[j] = j === i ? Math.max(low[j], fill(j, Math.min(wide[j], total - g.filter(k => k !== j).reduce((n, k) => n + low[k], 0)))[1]) : low[j];
          if (fresh().length) { ok = false; break; }
        }
        for (const j of g) per[j] = joint[j];
        if (ok) rows.push(g.map(Number));
      }
      for (const [i, el] of Object.entries(els)) { el.innerHTML = kept[i]; cells[i] = [Math.round(per[i] * 100) / 100, lines[i], Math.round(wide[i] * 100) / 100]; }
      res.layouts[f] = cells; res.rows[f] = rows;
      if (!res.glyph) {   // 앱 글꼴에서 한글 한 글자 대비 너비(굵기 400 · 800 가운데 넓은 쪽)
        const fam = getComputedStyle(host.querySelector('[data-tb]')).fontFamily;
        const span = document.createElement('span'); span.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${fam};font-size:40px`; host.appendChild(span);
        const w = (text, weight) => { span.style.fontWeight = weight; span.textContent = text.repeat(10); return span.getBoundingClientRect().width / 10; };
        const rel = text => Math.max(...[400, 800].map(wt => w(text, wt) / w('가', wt) / [...text].length));
        const round = v => Math.ceil(v * 100) / 100;
        res.glyph = { digit: round(Math.max(...'0123456789'.split('').map(rel))), lower: round(rel('abcdefghijklmnopqrstuvwxyz')), upper: round(rel('ABCDEFGHIJKLMNOPQRSTUVWXYZ')),
          wideUpper: round(Math.max(rel('W'), rel('M'))), space: round(rel(' ')),
          punct: Object.fromEntries([...'%.,·:;!?()[]/+-−–—~→“”‘’"\'&×*=<>@#₩$°㎡℃'].map(ch => [ch, round(rel(ch))])) };
        span.remove();
      }
    }
    return res;
  }, want);
} finally { await browser.close(); }
if (out.baseline.length) { console.error(`${name}: 견본 그대로 그린 장에 이미 문제가 있습니다(먼저 고친다):`, JSON.stringify(out.baseline)); process.exit(1); }
if (out.stuck.length) { console.error(`${name}: 모든 칸을 한도까지 채우면 깨지는 장(줄일 칸을 못 찾음):`, JSON.stringify(out.stuck).slice(0, 1200)); process.exit(1); }
const zero = Object.entries(out.layouts).flatMap(([f, cells]) => Object.entries(cells).filter(([, v]) => !v[0] || !v[1]).map(([i]) => `${f}:${i}`));
if (zero.length) { console.error(`${name}: 한 글자도 들어가지 않는 칸:`, zero); process.exit(1); }
runs.push(out);
}
} finally { await server.close(); }
// 두 엔진의 작은 쪽 — 칸마다 [per, lines, solo], 글자 너비는 큰 쪽, 줄 묶음은 두 엔진 모두에서 성립한 것만
const key = g => g.join(',');
const out = { glyph: {}, layouts: {}, rows: {} };
for (const k of Object.keys(runs[0].glyph)) out.glyph[k] = k === 'punct' ? Object.fromEntries(Object.keys(runs[0].glyph.punct).map(ch => [ch, Math.max(...runs.map(r => r.glyph.punct[ch]))])) : Math.max(...runs.map(r => r.glyph[k]));
for (const f of fids) {
  out.layouts[f] = Object.fromEntries(Object.keys(runs[0].layouts[f]).map(i => [i, [0, 1, 2].map(n => Math.min(...runs.map(r => r.layouts[f][i][n])))]));
  out.rows[f] = runs[0].rows[f].filter(g => runs.every(r => r.rows[f].some(h => key(h) === key(g))));
}
const doc = { note: '글 칸마다 실제 화면에서 들어가는 양 — [한 줄의 한글 글자 수, 줄 수]. build/toc/mi_capacity.mjs 가 잰다(손으로 고치지 않는다). glyph: 한글 한 글자 대비 너비',
  glyph: out.glyph, layouts: { ...prev.layouts, ...Object.fromEntries(fids.map(f => [f, { hash: hash(f), cells: out.layouts[f], rows: out.rows[f] }])) } };
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1).replace(/\[\s+([\d.]+),\s+(\d+),\s+([\d.]+)\s+\]/g, '[$1, $2, $3]').replace(/\[\n\s+(\d+(?:,\n\s+\d+)*)\n\s+\]/g, (m, a) => '[' + a.replace(/,\n\s+/g, ', ') + ']') + '\n');
console.log(`layout_capacity.json — MI ${fids.length}장 · 칸 ${Object.values(out.layouts).reduce((n, c) => n + Object.keys(c).length, 0)}개`, JSON.stringify(out.glyph).slice(0, 200));
