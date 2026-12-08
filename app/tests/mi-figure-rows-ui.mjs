// 시장 분석(MI)의 숫자 줄 — 고객이 말하지 않은 지표 줄은 줄째 보이지 않는다(숫자 · 단위 · 이름이 비고, 그 줄의 아이콘 타일도 사라진다).
//   현황 지표 장(L_TOC_UAPROF)은 지표 넷을 남색 판 위에 놓고 줄마다 흰 아이콘 타일을 둔다(2026-12-02 다시 그림). 서버 구성기 · 샘플을 내 제안서로 옮기는 흐름은
//   고객이 말하지 않은 지표 줄의 아이콘을 숨긴다({ hidden: true }) — 그때 흰 네모와 「이미지 확인 필요」가 남지 않아야 한다(domain/slides/Slide.jsx applyOverrides).
//   사진 칸을 숨긴 경우의 「이미지 확인 필요」 표시는 그대로다. 모델 · 서버 없이 그리기 코드만 본다.
// 실행: CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node app/tests/mi-figure-rows-ui.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'app/tests/output/mi-figure-rows'); fs.mkdirSync(out, { recursive: true });
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const boot = { catalog: read('catalog'), products: read('products_db'), images: read('images'), capabilities: null, user: { username: 'mi-figure-rows-test', auth_enabled: false } };
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
const errors = []; const pass = (m) => console.log('PASS', m);
let browser;
try {
  await server.listen();
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  await context.route((url) => !['127.0.0.1', 'localhost'].includes(url.hostname), (r) => r.abort());
  await context.route((url) => url.pathname.startsWith('/api/'), (r) => (new URL(r.request().url()).pathname === '/api/bootstrap' ? r.fulfill({ json: boot }) : r.fulfill({ status: 503, json: { code: 'test_no_api' } })));
  const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port); await page.locator('.home').waitFor();

  // 한 장을 앱의 그리기 코드로 그린다 — 레이아웃 HTML + 채운 값
  const draw = (f, ov) => page.evaluate(async ({ f, ov }) => {
    const { layoutHtml } = await import('/src/services/catalog.js'); const { applyOverrides } = await import('/src/domain/slides/Slide.jsx');
    const { TOC_SLOTS } = await import('/src/domain/templates/toc_layouts.js');
    document.querySelector('.app').style.display = 'none';
    document.getElementById('mi-one')?.remove();
    const host = document.createElement('div'); host.id = 'mi-one'; host.style.cssText = 'position:fixed;left:20px;top:20px;width:1280px;height:720px;background:#fff;z-index:99999';
    host.innerHTML = layoutHtml(f); applyOverrides(host.firstElementChild, ov); document.body.appendChild(host);
    await document.fonts.ready;
    const boxOf = (i) => host.querySelector(`[data-img="${i}"]`);
    const seen = (el) => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none'; };
    return { slots: TOC_SLOTS[f], imgs: Object.fromEntries(Object.values(TOC_SLOTS[f].img).map((i) => [i, { seen: seen(boxOf(i)), text: boxOf(i).textContent.trim(), kind: boxOf(i).dataset.kind || '', has: !!boxOf(i).querySelector('img') }])),
      text: host.innerText.replace(/\s+/g, ' ') };
  }, { f, ov });

  // 1) 고객이 지표 둘만 말했다 — 서버 구성기가 내는 값 그대로(composer/auto.py _profile_rows: 빈 줄은 글을 비우고 아이콘을 숨긴다)
  const T = (await draw('L_TOC_UAPROF', { t: {}, img: {} })).slots;
  const P = T.t, I = T.img;
  const two = { t: { [P.title]: 'C 버거, 전국 50개 매장을 종이 메뉴판으로 운영합니다', [P.lb0]: '전국 매장', [P.vl0]: '50', [P.un0]: '개', [P.lb1]: '직원', [P.vl1]: '1,200', [P.un1]: '명',
    [P.lb2]: '', [P.vl2]: '', [P.un2]: '', [P.lb3]: '', [P.vl3]: '', [P.un3]: '' }, img: { [I.ic2]: { hidden: true, name: '' }, [I.ic3]: { hidden: true, name: '' } } };
  const a = await draw('L_TOC_UAPROF', two);
  assert.deepEqual([a.imgs[I.ic0].seen, a.imgs[I.ic1].seen, a.imgs[I.ic2].seen, a.imgs[I.ic3].seen], [true, true, false, false], '말하지 않은 지표 줄의 아이콘 타일은 보이지 않는다');
  assert.equal(a.imgs[I.ic0].kind, 'icon'); assert.ok(a.imgs[I.ic0].has && a.imgs[I.ic1].has);
  assert.ok(!a.text.includes('이미지 확인 필요'), '아이콘 자리에 「이미지 확인 필요」가 남지 않는다: ' + a.text);
  assert.ok(a.text.includes('전국 매장 50 개') && a.text.includes('직원 1,200 명'), a.text);
  assert.ok(!/\[0+\]/.test(a.text), '자리표시가 남지 않는다');
  await page.locator('#mi-one').screenshot({ path: path.join(out, 'profile-two.png') });
  pass('현황 지표: 고객이 말하지 않은 지표 줄은 숫자 · 단위 · 이름 · 아이콘 타일까지 보이지 않는다');

  // 2) 다시 보이게 하면(그 줄에 지표가 생기면) 아이콘 타일도 돌아온다
  const b = await page.evaluate(async ({ I }) => {
    const { applyOverrides } = await import('/src/domain/slides/Slide.jsx');
    const host = document.getElementById('mi-one');
    applyOverrides(host.firstElementChild, { t: {}, img: { [I.ic2]: { src: '/assets/toc/icons/ui-clock.png', fit: 'contain' } } });
    const el = host.querySelector(`[data-img="${I.ic2}"]`);
    return { seen: getComputedStyle(el).visibility !== 'hidden', has: !!el.querySelector('img') || el.tagName === 'IMG' };
  }, { I });
  assert.deepEqual(b, { seen: true, has: true });
  pass('숨겼던 아이콘 칸에 그림을 다시 넣으면 타일이 돌아온다');

  // 3) 사진 칸을 숨긴 것은 예전 그대로 — 찾아야 하는 그림이라는 표시가 보인다
  const c = await draw('L_TOC_UAPROF', { t: {}, img: { [I.ph]: { hidden: true, name: '' } } });
  assert.equal(c.imgs[I.ph].seen, true); assert.equal(c.imgs[I.ph].text, '이미지 확인 필요');
  pass('사진 칸을 숨기면 「이미지 확인 필요」 표시는 그대로 보인다(아이콘 칸만 자리째 사라진다)');
  assert.deepEqual(errors, []);
} finally {
  if (browser) await browser.close();
  await server.close();
}
