// 시장 분석 (MI) 인물 칸 — 앱에서: 인물 고르기는 그 칸 종류(전신 · 상반신)의 인물만 · 그릴 때도 칸 종류에 맞는 파일 · 통째로(contain). 모델은 부르지 않는다.
//   node app/tests/mi-person-picker-ui.mjs
// 사용자 지시 2026-12-14: "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해."
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const PEOPLE = read('mi_people');
const boot = { catalog: read('catalog'), products: read('products_db'), images: read('images'), capabilities: null, user: { username: 'mi-person-test', auth_enabled: false } };
const output = path.join(root, 'app/tests/output/mi-person-picker'); fs.mkdirSync(output, { recursive: true });
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
const INDEX = new Map(read('people/index').pictures.map(r => [r.id, r]));
const found = body => JSON.parse(execFileSync(path.join(root, 'app/.venv/bin/python'), ['-B', '-c', 'import json,sys; from app.api import people_search as S; print(json.dumps(S.api(json.loads(sys.argv[1]))))', JSON.stringify(body)], { cwd: root, encoding: 'utf8' }));   // 서버의 찾기(app/api/people_search.py)를 그대로 부른다
const errors = []; const pass = text => console.log('PASS', text);
let browser;
try {
  await server.listen(); browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, reducedMotion: 'reduce' });
  await context.route(url => !['localhost', '127.0.0.1'].includes(url.hostname), route => route.abort());
  const asked = []; let reply = null;
  const L61 = read('mi_layouts').layouts.L_TOC_MI61, SPEC61 = ['gp0', 'gp1', 'gp2'].map(n => ({ i: L61.imgs[n].i, t: L61.cells[L61.imgs[n].of].i, of: L61.imgs[n].of }));
  await context.route(url => url.pathname.startsWith('/api/'), route => {
    const name = new URL(route.request().url()).pathname;
    if (name === '/api/mi-people') { const body = route.request().postDataJSON(); asked.push(body); if (body.rank) return route.fulfill({ json: { order: ['md_nurse_navy', 'md_front_f'] } });
      return reply ? route.fulfill({ json: reply(body) }) : route.fulfill({ status: 503, json: { code: 'test_no_api' } }); }
    if (name === '/api/people-search') { asked.push({ search: route.request().postDataJSON() }); return route.fulfill({ json: found(route.request().postDataJSON()) }); }
    return name === '/api/bootstrap' ? route.fulfill({ json: boot }) : route.fulfill({ status: 503, json: { code: 'test_no_api' } });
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

  for (const body of ['upper', 'full']) {
    const want = PEOPLE.people.filter(p => p[body] && !p.old);   // old = 저장된 제안서의 그림만 살려 둔 연출(고르기에는 없다)
    const now = want[3];
    await mount({ kind: 'person', body, hint: '인물' }, { src: now[body].src, name: now.role });
    const picker = page.getByRole('dialog', { name: '인물 넣기', exact: true }); await picker.waitFor();
    assert.equal(await page.getByRole('dialog', { name: '이미지 넣기', exact: true }).count(), 0, '사진 고르기가 아니다');
    const srcs = await picker.locator('.imgopt img').evaluateAll(ims => ims.map(im => im.getAttribute('src')));
    assert.deepEqual(srcs, want.map(p => p[body].src + '?v=' + PEOPLE.rev), body + ': 그 종류의 인물 전부, 그 종류만(그릴 때는 표의 판을 붙인 주소)');
    assert.ok(srcs.every(s => s.startsWith(`/assets/mi/people/${body}/`)));
    assert.match(await picker.locator('.mhead p').innerText(), new RegExp('인물 · ' + PEOPLE.bodies[body]), '칸 종류를 밝힌다');
    assert.equal(await picker.locator('.dropzone').count(), 0, '사진 올리기 · 분류 · 맞춤 버튼은 없다'); assert.equal(await picker.getByRole('group', { name: '분류', exact: true }).count(), 0);
    assert.equal(await picker.getByRole('group', { name: '맞춤', exact: true }).count(), 0);
    assert.deepEqual(await picker.locator('.imgopt[aria-pressed="true"]').evaluateAll(els => els.map(e => e.dataset.personId)), [now.id], '지금 인물 표시');
    await page.waitForFunction(() => [...document.querySelectorAll('.person-picker .imgopt img')].slice(0, 14).every(im => im.complete && im.naturalWidth > 0));   // 나머지는 내려 보면 실린다(lazy)
    await page.screenshot({ path: `${output}/${body}.png`, animations: 'disabled' });
    await picker.getByLabel('인물 검색').fill('안전모');
    const found = await picker.locator('.imgopt').evaluateAll(els => els.map(e => e.dataset.personId));
    assert.ok(found.length >= 1 && found.length < want.length && found.includes('mf_worker'), '역할 · 차림으로 찾는다 — ' + found);
    await picker.getByLabel('인물 검색').fill('메뉴보드'); assert.equal(await picker.locator('.imgopt').count(), 0); assert.equal(await picker.locator('.pk-empty').count(), 1);
    // 말로 찾기 — 표에 없는 말(핸드폰 · 앉아서)도 설명 자료로 찾고, 맞는 그림이 앞에 온다(사용자 지시 2026-12-29 "이미지 검색이 잘되도록 metadata 잘 정의해서")
    await picker.getByLabel('인물 검색').fill('앉아서 핸드폰 보는 여자'); await picker.locator('.imgopt').first().waitFor();
    const talked = await picker.locator('.imgopt').evaluateAll(els => els.map(e => e.dataset.personId));
    assert.ok(talked.length >= 4 && talked.slice(0, 4).every(id => ['자세:앉아 있음', '소품:휴대폰', '성별:여성'].every(t => INDEX.get('mi/' + id).tags.includes(t))), '말로 찾는다 — ' + talked);
    assert.deepEqual(asked.filter(x => x.search).at(-1).search, { q: '앉아서 핸드폰 보는 여자', kind: 'mi', body, vertical: '' });
    // 어느 그림에도 없는 물건 — 비슷한 그림이라고 밝힌다
    assert.doesNotMatch(await picker.locator('.mhead p').innerText(), /비슷한/);
    await picker.getByLabel('인물 검색').fill('청소기 미는 직원'); await page.waitForFunction(() => /비슷한/.test(document.querySelector('.person-picker .mhead p')?.innerText || ''));
    assert.ok(await picker.locator('.imgopt').count() > 0);
    await picker.getByLabel('인물 검색').fill('');
    // 업종 · 상황으로 거르기
    const ids = () => picker.locator('.imgopt').evaluateAll(els => els.map(e => e.dataset.personId));
    await picker.getByLabel('업종으로 거르기').selectOption('MD'); const md = await ids();
    assert.ok(md.includes('md_nurse') && !md.includes('ht_guest') && md.length < want.length, '병의원에 서는 연출만');
    await picker.getByLabel('상황으로 거르기').selectOption('u'); const staff = await ids();
    assert.ok(staff.includes('md_nurse') && staff.length < md.length && staff.every(id => PEOPLE.people.find(p => p.id === id).kinds.includes('u')), '사용 조직만');
    // 카드의 상황 줄 — 짧은 말 하나, 두 줄로 꺾이지 않는다(「시행 · 시공 / · 설계」처럼 가운데에서 꺾이던 것). 상황을 고르면 고른 상황을 보인다
    const lines = () => picker.locator('.imgopt .g').evaluateAll(els => els.map(e => ({ t: e.textContent, rows: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight) || e.getClientRects().length), cut: e.scrollWidth > e.clientWidth })));
    assert.ok((await lines()).every(l => l.t.startsWith('사용 조직')), '고른 상황을 보인다');
    await page.screenshot({ path: `${output}/${body}-md-staff.png`, animations: 'disabled' });
    await picker.getByLabel('업종으로 거르기').selectOption(''); await picker.getByLabel('상황으로 거르기').selectOption('');
    const bad = (await lines()).filter(l => l.rows !== 1 || l.cut); assert.deepEqual(bad.slice(0, 5), [], '상황 줄은 한 줄로 다 보인다');
    await picker.locator('.imgopt').nth(1).click();
    assert.deepEqual(await page.evaluate(() => window.__picked), { src: want[1][body].src, name: want[1].role, fit: 'contain', keep: true });
    pass(`${PEOPLE.bodies[body]} 칸의 인물 고르기 — ${want.length}컷, 그 종류의 인물만 · 찾기 · 업종 · 상황 거르기 · 고르면 통째로(contain)`);
  }
  // 제안서의 그 칸 — 서버가 고른 차례(업종 · 칸 · 곁의 글)대로 앞에, 나머지는 이 업종의 연출 먼저
  await mount({ kind: 'person', body: 'upper', hint: '인물' }, null, { vertical: 'md_hospital', ind: 'MD', seed: 'M 의료원', f: 'L_TOC_MI72A', i: 1, t: { 5: '간호부' } });
  {
    const picker = page.getByRole('dialog', { name: '인물 넣기', exact: true }); await picker.waitFor();
    await page.waitForFunction(() => document.querySelector('.person-picker .imgopt')?.dataset.personId === 'md_nurse_navy');
    const got = await picker.locator('.imgopt').evaluateAll(els => els.map(e => e.dataset.personId));
    assert.deepEqual(got.slice(0, 2), ['md_nurse_navy', 'md_front_f']); assert.equal(got.length, PEOPLE.people.filter(p => p.upper && !p.old).length, '전부 고를 수 있다');
    const at = id => got.indexOf(id); assert.ok(at('md_nurse') < at('ht_guest') && at('hq') < at('ht_guest'), '이 업종에 서는 연출이 먼저');
    assert.deepEqual(asked.at(-1).rank, { f: 'L_TOC_MI72A', i: '1', t: { 5: '간호부' } }); assert.equal(asked.at(-1).vertical, 'md_hospital');
    pass('제안서의 인물 칸 — 업종 · 칸 · 곁의 글에 어울리는 연출부터');
  }
  // 한 장을 채운 뒤의 인물(앱) — 서버에 묻고(업종 · 이미 놓인 사람 · 지금 사람 · 고치기 전 글), 사람이 직접 고른 칸은 그대로, 바뀐 칸만 근거를 적는다
  {
    const src = (id, body) => `/assets/mi/people/${body}/${id}.webp`;
    const run = fill => page.evaluate(async ({ fill }) => {
      await (await import('/src/services/catalog.js')).loadLayoutHtml();   // 장의 HTML 은 따로 실린다(2026-12-28 부터)
      const { finishMarketPeople } = await import('/src/services/layout-context.js');
      const other = { uid: 'o1', f: 'L_TOC_MI13', ov: { t: {}, img: { 0: { src: '/assets/mi/people/upper/fb_barista_brown.webp', keep: true } } } };
      const x = { uid: 'x1', f: fill.f, ov: { t: fill.was, img: fill.img }, ev: fill.ev || {} };
      const p = { id: 'p1', ind: 'FB', title: '주문 경험 개선', customer: 'C 커피', layoutPlan: { vertical: 'fb_cafe' }, parts: [{ id: 's1', layouts: [other, x] }], ctx: { products: [], solutions: [], cases: [] } };
      return finishMarketPeople(p, x, { ov: { t: { ...fill.was, ...fill.t }, img: { ...fill.img } }, ev: {}, missing: [] });
    }, { fill });
    // 6-1: 칸 0 은 사람이 직접 고름 · 칸 1 의 이름이 바뀜 · 칸 2 는 그대로
    const persona = Object.fromEntries(SPEC61.map(im => [im.of, im])); const [g0, g1, g2] = SPEC61; assert.ok(persona);
    const was = { [g0.t]: '직장인', [g1.t]: '2030', [g2.t]: '가족' };
    const img = { [g0.i]: { src: src('of_worker', 'full'), selectedBy: 'user' }, [g1.i]: { src: src('fb_student', 'full'), keep: true }, [g2.i]: { src: src('rt_baby', 'full'), keep: true } };
    reply = body => ({ picks: body.sheets.map(() => ({ [g1.i]: { src: src('ht_foreign', 'full'), fit: 'contain', keep: true, name: '외국인 여행객' }, [g2.i]: { src: src('rt_baby', 'full'), fit: 'contain', keep: true, name: '쇼핑 나온 아기 가족' } })) });
    const out = await run({ f: 'L_TOC_MI61', was, t: { [g1.t]: '관광객' }, img });
    const sent = asked.at(-1);
    assert.deepEqual([sent.vertical, sent.ind, sent.seed], ['fb_cafe', 'FB', 'C 커피 주문 경험 개선']);
    assert.deepEqual(sent.used.sort(), [src('fb_barista_brown', 'upper'), src('of_worker', 'full')].sort(), '다른 장의 사람 · 직접 고른 사람은 다시 쓰지 않는다');
    assert.deepEqual(sent.sheets[0].keep, { [g1.i]: src('fb_student', 'full'), [g2.i]: src('rt_baby', 'full') }); assert.equal(sent.sheets[0].t[g1.t], '관광객'); assert.equal(sent.sheets[0].was[g1.t], '2030');
    assert.equal(out.ov.img[g0.i].src, src('of_worker', 'full')); assert.equal(out.ov.img[g1.i].src, src('ht_foreign', 'full')); assert.equal(out.ov.img[g2.i].src, src('rt_baby', 'full'));
    assert.deepEqual(Object.keys(out.ev), ['i' + g1.i], '바뀐 칸만 근거를 적는다'); assert.equal(out.ev['i' + g1.i].by, 'ai');
    // 서버에 묻지 못하면 지금 사람 그대로 · 시장 분석이 아닌 장은 묻지 않는다
    reply = null; const n = asked.length;
    const same = await run({ f: 'L_TOC_MI61', was, t: { [g1.t]: '관광객' }, img }); assert.equal(same.ov.img[g1.i].src, src('fb_student', 'full')); assert.equal(asked.length, n + 1);
    await run({ f: 'L_VS_NEEDS', was: {}, t: {}, img: {} }); assert.equal(asked.length, n + 1);
    pass('한 장 채우기 — 업종 · 이미 놓인 사람 · 바뀐 글로 서버에 묻고, 직접 고른 사람은 그대로 둔다');
  }
  // 사진 칸은 그대로 사진 고르기
  await mount({ kind: 'scene', hint: '현장' }, null);
  await page.getByRole('dialog', { name: '이미지 넣기', exact: true }).waitFor(); assert.equal(await page.getByRole('dialog', { name: '인물 넣기', exact: true }).count(), 0);
  pass('사진 칸은 사진 고르기 그대로');

  // 그리기 — 칸 종류에 맞는 인물 파일 · 통째로. 예전 주소(전신 · 상반신이 한 폴더) · 다른 종류의 파일 · cover 로 저장된 값이 와도
  const cpSlot = JSON.parse(fs.readFileSync(new URL('../data/mi_layouts.json', import.meta.url), 'utf8')).layouts.L_TOC_MI63.imgs.cp.i;
  const drawn = await page.evaluate(async cp => {
    const { applyOverrides, readSlots } = await import('/src/domain/slides/Slide.jsx');
    const { layoutHtml } = await import('/src/services/catalog.js').then(async m => { await m.loadLayoutHtml(); return m; });
    const { STATIC_KINDS } = await import('/src/services/images.js');
    const { LOCKED_FIX } = await import('/src/domain/slides/evidence.js');
    const out = {};
    const draw = (f, ov) => { const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;z-index:99999;background:#fff'; host.className = 'slide-inner'; host.innerHTML = layoutHtml(f); document.body.appendChild(host);
      applyOverrides(host.firstElementChild, ov); return host; };
    const wait = host => Promise.all([...host.querySelectorAll('[data-kind="person"] img')].map(im => (im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))));
    // 1-3: 상반신 칸에 예전 주소(전신 파일) + cover
    let host = draw('L_TOC_MI13', { t: {}, img: { 0: { src: '/assets/mi/people/person-barista.webp', fit: 'cover', keep: true } } }); await wait(host);
    let slot = host.querySelector('[data-img="0"]'), im = slot.querySelector('img');
    out.mi13 = { src: im.getAttribute('src').split('?')[0], rev: im.getAttribute('src').split('?')[1] || '', fit: getComputedStyle(im).objectFit, pos: im.style.objectPosition, ok: im.naturalWidth > 0, fix: slot.getAttribute('data-fix'), slot: slot.getAttribute('data-slot'), body: slot.getAttribute('data-body'),
      pad: slot.style.paddingTop, kept: !!slot.style.borderRadius || true };
    // 사람 영역과 글 영역: 글 상자가 인물 칸과 겹치지 않는다(앱의 실제 글꼴 · 규칙으로)
    const pr = slot.getBoundingClientRect();
    out.mi13.overlap = [...host.querySelectorAll('[data-tb]')].filter(el => { const rg = document.createRange(); rg.selectNodeContents(el);
      return [...rg.getClientRects()].some(r => r.width > 1 && Math.min(r.right, pr.right) - Math.max(r.left, pr.left) > 2 && Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top) > 2); }).map(el => el.getAttribute('data-tb'));
    host.remove();
    // 6-1: 전신 칸에 상반신 파일
    host = draw('L_TOC_MI61', { t: {}, img: { 0: { src: '/assets/mi/people/upper/hq.webp', fit: 'contain', keep: true }, 1: { src: 'u:none', keep: true } } }); await wait(host);
    im = host.querySelector('[data-img="0"] img'); out.mi61 = { src: im.getAttribute('src').split('?')[0], fit: getComputedStyle(im).objectFit };
    // 붙인 느낌이 나서 지운 연출의 주소를 가진 예전 제안서 — 대신 보일 연출이 실제로 뜬다
    const old = draw('L_TOC_MI63', { t: {}, img: { [cp]: { src: '/assets/mi/people/full/ht_kiosk_help.webp?v=1', fit: 'contain', keep: true } } }); await wait(old);
    im = old.querySelector(`[data-img="${cp}"] img`); out.gone = { src: im.getAttribute('src').split('?')[0], ok: im.naturalWidth > 0 }; old.remove();
    out.slots = Object.fromEntries(['L_TOC_MI13', 'L_TOC_MI61', 'L_TOC_MI12'].map(f => { const h = document.createElement('div'); h.innerHTML = layoutHtml(f);
      return [f, [...h.querySelectorAll('[data-img]')].map(e => [e.getAttribute('data-kind'), e.getAttribute('data-body') || '', e.getAttribute('data-fix') || ''])]; }));
    host.remove();
    // 빈 알약: 글이 없는 알약은 자리째 보이지 않는다(앱 규칙)
    host = draw('L_TOC_MI12', { t: {}, img: {} });
    const pill = [...host.querySelectorAll('[data-blank="hide"]')].at(-1); const before = getComputedStyle(pill).display; pill.textContent = '';
    out.pill = [before, getComputedStyle(pill).display]; host.remove();
    out.locks = [STATIC_KINDS.has('person'), LOCKED_FIX.test('person'), typeof readSlots];
    return out;
  }, cpSlot);
  assert.deepEqual([drawn.mi13.src, drawn.mi13.fit, drawn.mi13.pos, drawn.mi13.ok], ['/assets/mi/people/upper/barista.webp', 'contain', 'center bottom', true], '상반신 칸 — 예전 주소 · cover 로 와도 상반신 파일 · 통째로');
  assert.deepEqual([drawn.mi13.slot, drawn.mi13.body, drawn.mi13.fix], ['Person', 'upper', 'person'], '인물 칸 표시 · 칸 모드');
  assert.deepEqual(drawn.mi13.overlap, [], '인물 칸 안에 글이 없다');
  assert.deepEqual([drawn.mi61.src, drawn.mi61.fit], ['/assets/mi/people/full/hq.webp', 'contain'], '전신 칸 — 상반신 파일이 와도 전신 파일');
  assert.deepEqual(drawn.gone, { src: `/assets/mi/people/full/${PEOPLE.gone.ht_kiosk_help}.webp`, ok: true }, '지운 연출의 주소 — 대신 보일 연출');
  assert.deepEqual(drawn.slots.L_TOC_MI13, [['person', 'upper', 'person']]);
  assert.deepEqual(drawn.slots.L_TOC_MI61.filter(s => s[0] === 'person'), [['person', 'full', 'person'], ['person', 'full', 'person'], ['person', 'full', 'person']]);
  assert.ok(drawn.slots.L_TOC_MI61.concat(drawn.slots.L_TOC_MI12).filter(s => s[0] !== 'person').every(s => s[1] === '' && s[2] !== 'person'), '사진 칸에는 인물 표시가 없다');
  assert.notEqual(drawn.pill[0], 'none'); assert.equal(drawn.pill[1], 'none', '글이 없는 알약은 숨는다');
  assert.deepEqual(drawn.locks.slice(0, 2), [true, true], 'AI 사진 채우기는 인물 칸을 건드리지 않는다');
  pass('그리기 — 인물 칸은 칸 종류(전신 · 상반신)에 맞는 파일 · 통째로, 글과 겹치지 않고, AI 가 사진으로 바꾸지 않는다 · 빈 알약은 숨는다');
  // PPTX — 인물은 화면처럼 칸 아래 끝에 붙는다(칸에 통째로 넣은 그림의 자리 object-position 을 내보내기가 따른다 — 예전에는 가운데에 놓여 허리선이 카드 끝에서 떴다)
  const exported = await page.evaluate(async () => {
    const { exportPptx } = await import('/src/domain/slides/export-pptx.js');
    const { layoutHtml } = await import('/src/services/catalog.js').then(async m => { await m.loadLayoutHtml(); return m; });
    const JSZip = (await import('/node_modules/.vite/deps/jszip.js')).default;
    const out = [];
    for (const f of ['L_TOC_MI22', 'L_TOC_MI23', 'L_TOC_MI61']) {
      const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:720px;background:#fff'; host.innerHTML = layoutHtml(f); document.body.appendChild(host);
      await Promise.all([...host.querySelectorAll('img')].map(im => (im.complete ? null : new Promise(r => { im.onload = im.onerror = r; }))));
      const want = [...host.querySelectorAll('[data-kind="person"] img')].map(im => { const r = im.getBoundingClientRect(), k = Math.min(r.width / im.naturalWidth, r.height / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
        return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h), w, h, bottom: r.bottom, slack: r.height - h }; });
      host.remove();
      const zip = await JSZip.loadAsync(await (await exportPptx([{ f, ov: { t: {}, img: {} } }], { title: 't' })).arrayBuffer());
      const xml = await zip.file('ppt/slides/slide1.xml').async('string');
      const pics = [...xml.matchAll(/<p:pic>[\s\S]*?<a:off x="(\d+)" y="(\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>[\s\S]*?<\/p:pic>/g)].map(m => ({ x: m[1] / 9525, y: m[2] / 9525, w: m[3] / 9525, h: m[4] / 9525 }));
      out.push({ f, want, pics });
    }
    return out;
  });
  for (const { f, want, pics } of exported) {
    assert.ok(want.length, f + ' 인물 칸');
    for (const p of want) {
      const hit = pics.find(q => Math.abs(q.x - p.x) < 1.5 && Math.abs(q.w - p.w) < 1.5 && Math.abs(q.h - p.h) < 1.5);
      assert.ok(hit, `${f}: 내보낸 그림에 인물이 있다 — ${JSON.stringify(p)} / ${JSON.stringify(pics)}`);
      assert.ok(Math.abs(hit.y + hit.h - p.bottom) < 1.5, `${f}: 인물은 칸 아래 끝에 — ${(hit.y + hit.h).toFixed(1)} / ${p.bottom}`);
    }
  }
  assert.ok(exported.some(e => e.want.some(p => p.slack > 4)), '칸 높이보다 낮게 들어가는 인물이 있다(가운데에 놓으면 떴을 경우를 본다)');
  pass('PPTX — 인물은 화면과 같은 자리(칸 아래 끝)에 통째로 들어간다');
  assert.deepEqual(errors, []);
  console.log('6/6 MI person picker checks passed');
} finally { if (browser) await browser.close(); await server.close(); }
