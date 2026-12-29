// 가치 제안 (VP) 상세 장의 BEFORE · AFTER 인물 칸 — 앱에서: 연출 고르기 · 그리기(도입 전은 흑백 · 연하게) · 글과 겹치지 않음 · PPTX 도 화면처럼. 모델은 부르지 않는다.
//   node app/tests/vp-people-ui.mjs
// 사용자 지시: 상세 장은 [세부 제안 + 제품 · 솔루션 이미지] | BEFORE(흑백 · 연한 글) → AFTER(컬러), 배경 없는 실사 사람(2026-12-10) ·
//   "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해"(2026-12-14) ·
//   "하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서"(2026-12-28)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const PEOPLE = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/templates/vp_people.json'), 'utf8'));
const cut = id => { const row = PEOPLE.people.find(p => p[0] === id); assert.ok(row, id); return { id, src: PEOPLE.dir + id + '.webp', name: row[2], stage: PEOPLE.poses[row[1]].stage }; };
const fits = (row, v) => !row[3] || Math.floor(parseInt(row[3], 36) / 2 ** PEOPLE.verticals.findIndex(x => x[0] === v)) % 2 === 1;   // 그 업종에 세울 수 있는 차림
const DECK = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/templates/standard_vertical_scenarios.json'), 'utf8')).fills;
const sheet = (sid, f) => DECK[sid].find(x => x.f === f);
const boot = { catalog: read('catalog'), products: read('products_db'), images: read('images'), capabilities: null, user: { username: 'vp-people-test', auth_enabled: false } };
const output = path.join(root, 'app/tests/output/vp-people'); fs.mkdirSync(output, { recursive: true });
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
const errors = []; const pass = text => console.log('PASS', text);
let browser;
try {
  await server.listen(); browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, reducedMotion: 'reduce' });
  await context.route(url => !['localhost', '127.0.0.1'].includes(url.hostname), route => route.abort());
  let asked = null;
  await context.route(url => url.pathname.startsWith('/api/'), route => {
    const name = new URL(route.request().url()).pathname;
    if (name === '/api/bootstrap') return route.fulfill({ json: boot });
    if (name === '/api/people-search') return route.fulfill({ json: JSON.parse(execFileSync(path.join(root, 'app/.venv/bin/python'), ['-B', '-c', 'import json,sys; from app.api import people_search as S; print(json.dumps(S.api(json.loads(sys.argv[1]))))', JSON.stringify(route.request().postDataJSON())], { cwd: root, encoding: 'utf8' })) });   // 서버의 찾기를 그대로
    if (name === '/api/vp-people') {   // 서버의 고르기(app/api/vp_people.py)를 흉내 낸다 — 첫 칸만 고르고 나머지는 못 고름
      asked = route.request().postDataJSON();
      if (asked.rank) return route.fulfill({ json: { order: ['pz-camel', 'cd-beige', 'cm-beige'] } });   // 인물 고르기 팝업 — 그 칸의 문장에 어울리는 차례
      return route.fulfill({ json: { picks: Object.fromEntries(asked.slots.map((s, n) => [s.key, n === 0 ? { ...cut('pz-camel'), fit: 'ok', stage: 'ticket' } : null])) } });
    }
    return route.fulfill({ status: 503, json: { code: 'test_no_api' } });
  });
  await context.route('**/img/**', route => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    const filename = [path.join(root, name), path.join(root, 'reference/live', name), path.join(root, 'app/data/static', name)].find(f => fs.existsSync(f));
    return filename ? route.fulfill({ path: filename }) : route.abort();
  });
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message)); page.setDefaultTimeout(20000);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port); await page.locator('.home').waitFor();
  const mount = (slot, current, place) => page.evaluate(async ({ slot, current, place }) => {
    const React = (await import('/node_modules/.vite/deps/react.js')).default;
    const { createRoot } = (await import('/node_modules/.vite/deps/react-dom_client.js')).default;
    const { ImagePicker } = await import('/src/components/imagepick.jsx');
    document.querySelector('.app').style.display = 'none'; window.__root?.unmount(); window.__host?.remove();
    const host = document.createElement('div'); document.body.appendChild(host); window.__host = host; window.__picked = undefined;
    window.__root = createRoot(host); window.__root.render(React.createElement(ImagePicker, { slot, current, place, models: [], context: { products: [], solutions: [], cases: [] }, onPick: v => { window.__picked = v; }, onClose: () => {} }));
  }, { slot, current, place });

  // ① 연출 고르기 — 전 · 후 인물 칸은 연출 컷만(MI 인물 · 사진 라이브러리가 아니다)
  const now = cut('ks-beige'), shown = () => page.locator('.person-picker .imgopt').evaluateAll(els => els.map(e => e.dataset.personId));
  await mount({ kind: 'person', body: 'upper', phase: 'after', of: '9', hint: '도입 후' }, { src: now.src, name: now.name });
  const picker = page.getByRole('dialog', { name: '인물 넣기', exact: true }); await picker.waitFor();
  const srcs = await picker.locator('.imgopt img').evaluateAll(ims => ims.map(im => im.getAttribute('src')));
  assert.deepEqual(srcs, PEOPLE.people.map(p => PEOPLE.dir + p[0] + '.webp?v=' + PEOPLE.rev), '연출 컷 전부, 연출 컷만 — 주소에는 그림의 판이 붙는다');
  assert.match(await picker.locator('.mhead p').innerText(), /도입 후\(AFTER\) 인물 칸/);
  assert.equal(await picker.locator('.dropzone').count(), 0, '사진 올리기는 없다');
  assert.deepEqual(await picker.locator('.imgopt[aria-pressed="true"]').evaluateAll(els => els.map(e => e.dataset.personId)), ['ks-beige'], '지금 컷 표시');
  await page.waitForFunction(() => [...document.querySelectorAll('.person-picker .imgopt img')].slice(0, 21).every(im => im.complete && im.naturalWidth > 0));
  await page.screenshot({ path: `${output}/picker.png`, animations: 'disabled' });
  await picker.getByLabel('상황으로 거르기').selectOption('ticket');
  assert.deepEqual(await shown(), PEOPLE.people.filter(p => PEOPLE.poses[p[1]].stage.includes('ticket')).map(p => p[0]), '상황으로 거른다');
  await picker.getByLabel('상황으로 거르기').selectOption('');
  await picker.getByLabel('업종으로 거르기').selectOption('mi_military');
  const army = await shown(); assert.deepEqual([...army].sort(), PEOPLE.people.filter(p => fits(p, 'mi_military')).map(p => p[0]).sort(), '업종으로 거른다'); assert.ok(army.some(id => id.includes('-mil')) && !army.some(id => id.startsWith('ns-')));
  await picker.getByLabel('업종으로 거르기').selectOption('');
  await picker.getByLabel('연출 검색').fill('안전모');
  const found = await shown(); assert.ok(found.length >= 5 && found.every(id => id.startsWith('tc-')), '역할 · 차림 · 소품으로 찾는다 — ' + found);
  await picker.getByLabel('연출 검색').fill('서류 든 할아버지');
  await page.waitForFunction(() => { const ids = [...document.querySelectorAll('.person-picker .imgopt')].map(e => e.dataset.personId); return ids.length >= 3 && ids.slice(0, 3).every(id => id.startsWith('hq-elder')); });   // 표에 없는 말도 설명 자료로 찾는다
  await picker.getByLabel('연출 검색').fill('');
  await picker.locator('.imgopt[data-person-id="pz-camel"]').click();
  assert.deepEqual(await page.evaluate(() => window.__picked), { src: cut('pz-camel').src, fit: 'contain', name: cut('pz-camel').name, keep: true });
  // 제안서의 칸에서 열면 — 그 업종에 세울 수 있는 차림만, 그 줄의 문장 · 제품에 어울리는 차례(서버)로
  const cafeFill = sheet('bs_std_fb_cafe', 'L_VS_CORE_1');
  await mount({ kind: 'person', body: 'upper', phase: 'before', of: '7', hint: '도입 전' }, null, { vertical: 'fb_cafe', ind: 'FB', f: 'L_VS_CORE_1', i: 2, t: cafeFill.t });
  await page.waitForFunction(() => document.querySelector('.person-picker .imgopt')?.dataset.personId === 'pz-camel');
  assert.deepEqual(asked.rank, { phase: 'B', text: cafeFill.t['7'], tag: cafeFill.t['5'] }); assert.equal(asked.vertical, 'fb_cafe');
  assert.equal(await page.getByLabel('업종으로 거르기').inputValue(), 'fb_cafe'); const cafeIds = await shown();
  assert.deepEqual(cafeIds.slice(0, 3), ['pz-camel', 'cd-beige', 'cm-beige']); assert.ok(cafeIds.length < srcs.length && cafeIds.every(id => fits(PEOPLE.people.find(p => p[0] === id), 'fb_cafe')));
  await page.screenshot({ path: `${output}/picker-cafe.png`, animations: 'disabled' });
  pass(`전 · 후 인물 칸의 연출 고르기 — ${srcs.length}컷, 업종 · 상황으로 거르고 역할 · 소품으로 찾고, 제안서에서는 그 문장에 어울리는 차례로`);
  // 다른 인물 칸(시장 분석 MI)은 그대로 MI 인물 고르기
  await mount({ kind: 'person', body: 'upper', hint: '인물' }, null);
  await page.getByRole('dialog', { name: '인물 넣기', exact: true }).waitFor();
  assert.ok((await page.locator('.person-picker .imgopt img').evaluateAll(ims => ims.map(im => im.getAttribute('src')))).every(s => s.startsWith('/assets/mi/people/upper/')), 'MI 인물 칸은 MI 인물만');
  assert.equal(await page.locator('.person-picker [data-person-set="vp"]').count(), 0);   // 시장 분석의 상황 거르기는 그 장의 칸(고객 · 발주 · 사용 조직 …)이다
  assert.ok(!(await page.getByLabel('상황으로 거르기').locator('option').allTextContents()).includes(PEOPLE.stages.ticket));
  pass('단계 표시가 없는 인물 칸(시장 분석 MI)은 그 칸 종류의 인물 고르기 그대로');

  // ② 그리기 — 표준 덱의 상세 장: 사람이 실리고, 도입 전은 흑백 · 연하게, 글이 인물 칸에 들어가지 않는다 · 빈 칸은 조용히 빈다
  const cafe = sheet('bs_std_fb_cafe', 'L_VS_CORE_1'), logi = sheet('bs_std_mf_logistics', 'L_VS_CORE_1');
  const drawn = await page.evaluate(async ({ cafe, logi }) => {
    const BLANK = { src: '', hidden: true, intentional: true, name: '' };
    const { applyOverrides, readImageSlots } = await import('/src/domain/slides/Slide.jsx');
    const { layoutHtml, loadLayoutHtml } = await import('/src/services/catalog.js'); await loadLayoutHtml();
    const { STATIC_KINDS } = await import('/src/services/images.js');
    const { LOCKED_FIX } = await import('/src/domain/slides/evidence.js');
    const draw = (f, ov) => { const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;z-index:99999;background:#fff'; host.className = 'slide-inner'; host.innerHTML = layoutHtml(f); document.body.appendChild(host);
      applyOverrides(host.firstElementChild, ov); return host; };
    const wait = host => Promise.all([...host.querySelectorAll('img')].map(im => (im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))));
    const out = {};
    let host = draw('L_VS_CORE_1', { t: cafe.t, img: cafe.img }); await wait(host); await document.fonts.ready;
    out.people = [2, 3, 4, 5].map(i => { const slot = host.querySelector(`[data-img="${i}"]`), im = slot.querySelector('img'), cs = getComputedStyle(slot), ics = getComputedStyle(im);
      const pr = slot.getBoundingClientRect();
      const overlap = [...host.querySelectorAll('[data-tb]')].filter(el => { const rg = document.createRange(); rg.selectNodeContents(el);
        return [...rg.getClientRects()].some(r => r.width > 1 && Math.min(r.right, pr.right) - Math.max(r.left, pr.left) > 2 && Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top) > 2); }).map(el => el.getAttribute('data-tb'));
      return { i, src: im.getAttribute('src'), ok: im.naturalWidth > 0, fit: ics.objectFit, pos: im.style.objectPosition, filter: cs.filter, opacity: cs.opacity, phase: slot.dataset.phase, fix: slot.getAttribute('data-fix'), overlap }; });
    out.slots = readImageSlots('L_VS_CORE_1', { t: cafe.t, img: cafe.img }).map(s => [s.i, s.kind, s.body, s.phase, s.of, s.fix]);
    out.quote = host.querySelector('[data-tb="2"]').textContent; out.message = host.querySelector('[data-tb="6"]').textContent;
    out.gone = ['3', '8', '10', '15'].map(i => !!host.querySelector(`[data-tb="${i}"]`));
    window.__cafe = host.outerHTML.length; host.remove();
    host = draw('L_VS_CORE_1', { t: logi.t, img: { ...logi.img, 2: BLANK, 3: BLANK } }); await wait(host);   // 표준 덱에는 빈 자리가 없다(2026-12-14 저녁) — 새 문장을 못 읽어 서버가 비운 칸을 흉내 낸다
    out.blank = [2, 3].map(i => { const slot = host.querySelector(`[data-img="${i}"]`); return [slot.textContent.trim(), slot.querySelectorAll('img').length, getComputedStyle(slot).visibility]; });
    host.remove();
    out.locks = [STATIC_KINDS.has('person'), LOCKED_FIX.test('person')];
    return out;
  }, { cafe, logi });
  for (const p of drawn.people) {
    assert.equal(p.src, cafe.img[p.i].src + '?v=' + PEOPLE.rev); assert.ok(p.ok, '그림이 실린다 ' + p.src);   // 저장된 주소는 그대로, 그릴 때만 그림의 판을 붙인다
    assert.deepEqual([p.fit, p.pos, p.fix], ['contain', 'center bottom', 'person'], '통째로 · 아래 가운데 · 칸 모드 person');
    assert.deepEqual(p.overlap, [], `인물 칸 ${p.i} 안에 글이 없다`);
    if (p.phase === 'before') { assert.equal(p.filter, 'grayscale(1)'); assert.equal(Number(p.opacity), 0.76); } else { assert.equal(p.filter, 'none'); assert.equal(Number(p.opacity), 1); }
  }
  assert.deepEqual(drawn.people.map(p => p.phase), ['before', 'after', 'before', 'after']);
  assert.deepEqual(drawn.slots.slice(2), [[2, 'person', 'upper', 'before', '7', 'person'], [3, 'person', 'upper', 'after', '9', 'person'], [4, 'person', 'upper', 'before', '14', 'person'], [5, 'person', 'upper', 'after', '16', 'person']]);
  assert.match(drawn.quote, /^“.+”$/); assert.equal(drawn.message, cafe.t['6']); assert.deepEqual(drawn.gone, [false, false, false, false]);
  assert.deepEqual(drawn.blank, [['', 0, 'visible'], ['', 0, 'visible']], '맞는 연출이 없는 칸은 글 없이 비어 있다(「이미지 확인 필요」 없음)');
  assert.deepEqual(drawn.locks, [true, true], 'AI 사진 채우기는 인물 칸을 건드리지 않는다');
  pass('그리기 — 사람은 통째로 아래에 붙고, 도입 전은 흑백 · 연하게, 글과 겹치지 않으며, 빈 칸은 조용히 빈다');

  // ③ 서버에 고르기를 묻는다 — 장의 전 · 후 문장과 지금 그림을 보내고, 못 고른 칸은 일부러 비운 값으로 받는다
  const picked = await page.evaluate(async ({ cafe }) => {
    const { pickVpPeople } = await import('/src/domain/templates/vp_people.js');
    return pickVpPeople({ vertical: 'fb_cafe', sheets: [{ f: 'L_VS_CORE_1', t: { ...cafe.t, 7: '점심에 손님이 길게 줄을 섭니다' }, img: cafe.img, was: { 7: cafe.t['7'] } }, { f: 'L_VS_NEEDS', t: {}, img: {} }], used: ['/assets/vp/people/upper/wk-navy.webp'] });
  }, { cafe });
  assert.deepEqual(asked.slots.map(s => [s.key, s.row, s.phase, s.text]), [['0:2', 0, 'B', '점심에 손님이 길게 줄을 섭니다'], ['0:3', 0, 'A', cafe.t['9']], ['0:4', 1, 'B', cafe.t['14']], ['0:5', 1, 'A', cafe.t['16']]]);
  assert.equal(asked.vertical, 'fb_cafe'); assert.deepEqual(asked.used, ['/assets/vp/people/upper/wk-navy.webp']);
  assert.equal(asked.slots[0].keep, cafe.img['2'].src); assert.equal(asked.slots[0].was, cafe.t['7']); assert.equal(asked.slots[0].tag, cafe.t['5']);
  assert.deepEqual(picked[0]['2'], { src: cut('pz-camel').src, fit: 'contain', name: cut('pz-camel').name, keep: true });
  assert.deepEqual(picked[0]['3'], { src: '', hidden: true, intentional: true, name: '' }); assert.deepEqual(picked[1], {});
  pass('고르기는 서버에 묻는다 — 문장 · 지금 컷 · 이미 쓴 컷을 보내고, 못 고른 칸은 일부러 비운다');

  // ④ PPTX — 사람은 화면과 같은 자리(칸 아래 끝)에, 도입 전 사람은 흑백 · 연하게 들어간다
  const exported = await page.evaluate(async ({ cafe }) => {
    const { exportPptx } = await import('/src/domain/slides/export-pptx.js');
    const JSZip = (await import('/node_modules/.vite/deps/jszip.js')).default;
    const zip = await JSZip.loadAsync(await (await exportPptx([{ f: 'L_VS_CORE_1', ov: { t: cafe.t, img: cafe.img } }], { title: 't' })).arrayBuffer());
    const xml = await zip.file('ppt/slides/slide1.xml').async('string');
    const rels = await zip.file('ppt/slides/_rels/slide1.xml.rels').async('string');
    const target = Object.fromEntries([...rels.matchAll(/Id="(rId\d+)"[^>]*Target="([^"]+)"/g)].map(m => [m[1], m[2]]));
    const pics = [];
    for (const m of xml.matchAll(/<p:pic>[\s\S]*?r:embed="(rId\d+)"[\s\S]*?<a:off x="(\d+)" y="(\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>[\s\S]*?<\/p:pic>/g)) {
      const file = zip.file('ppt/' + target[m[1]].replace(/^\.\.\//, '')); const blob = new Blob([await file.async('uint8array')], { type: 'image/png' });
      const bmp = await createImageBitmap(blob); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let colour = 0, alpha = 0, n = 0;
      for (let i = 0; i < d.length; i += 4 * 7) { if (d[i + 3] < 40) continue; n += 1; colour = Math.max(colour, Math.abs(d[i] - d[i + 1]), Math.abs(d[i + 1] - d[i + 2])); alpha = Math.max(alpha, d[i + 3]); }
      pics.push({ x: m[2] / 9525, y: m[3] / 9525, w: m[4] / 9525, h: m[5] / 9525, colour, alpha, n });
    }
    return pics;
  }, { cafe });
  const people = exported.filter(p => p.x >= 760 && p.w > 60);   // 인물 칸은 장의 오른쪽 두 카드 안(화살표 아이콘은 뺀다)
  assert.equal(people.length, 4, JSON.stringify(exported));
  for (const p of people) assert.ok(Math.abs(p.y + p.h - (p.y < 400 ? 392 : 644)) < 1.5, '사람은 카드 아래 끝에 붙는다 — ' + JSON.stringify(p));
  const before = people.filter(p => p.x < 900), after = people.filter(p => p.x >= 1080);
  assert.equal(before.length, 2); assert.equal(after.length, 2);
  for (const p of before) { assert.ok(p.colour <= 3, '도입 전 사람은 흑백 — ' + JSON.stringify(p)); assert.ok(p.alpha <= 0.76 * 255 + 3 && p.alpha >= 150, '도입 전 사람은 연하게 — ' + JSON.stringify(p)); }
  for (const p of after) { assert.ok(p.colour > 20, '도입 후 사람은 컬러 — ' + JSON.stringify(p)); assert.ok(p.alpha >= 250); }
  pass('PPTX — 사람은 화면과 같은 자리에, 도입 전 사람은 흑백 · 연하게 · 도입 후 사람은 컬러 그대로');
  assert.deepEqual(errors, []);
  console.log('5/5 VP people checks passed');
} finally { if (browser) await browser.close(); await server.close(); }
