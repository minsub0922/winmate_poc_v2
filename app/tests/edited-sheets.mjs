// 화면에서 고친 장(ov.editedLayout) — 고친 글 · 사진은 칸 값(ov.t · ov.img)이 아니라 그 장 안에 저장된다.
//   1) 프롬프트로 고치기: 사진을 말로 찾아 바꾸고 글과 함께 한 번에 적용한다(찾는 말은 계획에만, 실행은 고른 사진으로)
//   2) 찜: 고친 장을 찜하면 고친 모습 그대로 남는다
//   3) 방향 추론: 옆 장이 직접 만든 장이면 '아직 채우지 않은 장'이 아니라 그 내용을 읽는다
// 모델 답은 시험용 대본 — 흐름과 저장만 본다. 실행: node app/tests/edited-sheets.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json')));
const boot = { catalog: read('catalog'), products: read('products_db'), images: read('images'), capabilities: null, user: { username: 'edited-sheet-test', auth_enabled: false } };
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const asked = [], dataOf = (prompt) => JSON.parse(prompt.split('<<<DATA\n')[1].split('\nDATA>>>')[0]);
const wire = (type, targets, values) => ({ type, targets, values: Object.entries(values).map(([key, value]) => ({ key, value })) });
let browser;
try {
  await server.listen(); browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.route((url) => url.pathname.startsWith('/api/'), (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/api/bootstrap') return route.fulfill({ json: boot });
    if (pathname !== '/api/llm') return route.fulfill({ status: 503, json: { code: 'isolated_no_model' } });
    const prompt = route.request().postDataJSON().prompt; let data;
    if (prompt.startsWith('사용자 조작 요청을')) {
      const { nodes } = dataOf(prompt), id = (type, slot) => nodes.find((n) => n.type === type && n.slot === slot).id;
      data = { status: 'ready', issues: [], actions: [wire('replace_text', [id('text', '4')], { text: '시험 제품' }), wire('replace_image', [id('image', '1')], { imageQuery: '소파가 있는 호텔 로비 라운지' })] };
    } else if (prompt.startsWith('사진 칸의 용도와')) data = { id: dataOf(prompt).candidates.find((c) => c.src.includes('edited-sheet-lounge')).id };
    else if (prompt.startsWith('레이아웃 변경 초안이')) data = { satisfied: true, unmet: '', refinement: '' };
    else if (prompt.includes('이 장에 무엇을 담을지 방향을 잡으세요')) data = { focus: [], message: '시험용 방향', points: ['시험용 내용'] };
    asked.push({ prompt, data });
    return data ? route.fulfill({ json: { mode: 'real', data } }) : route.fulfill({ status: 503, json: { code: 'unavailable', message: '대본에 없는 요청' } });
  });
  await context.route('**/img/**', (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }));
  const page = await context.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.setDefaultTimeout(20000);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port); await page.locator('.app').waitFor();
  await page.evaluate(async () => { await (await import('/src/services/catalog.js')).loadLayoutHtml(); });

  // 1) 프롬프트로 글과 사진을 함께
  const edit = await page.evaluate(async () => {
    const { renderLayout, L } = await import('/src/services/catalog.js'), { applyOverrides } = await import('/src/domain/slides/Slide.jsx'), { runLayoutEdit } = await import('/src/services/layout-prompt.js');
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;height:720px'; host.innerHTML = renderLayout('L_VS_SPACE'); document.body.appendChild(host);
    const el = host.firstElementChild; applyOverrides(el, { t: { 1: '로비', 4: '비즈니스 TV' }, img: { 1: { src: 'img/ph/ht-lobby.jpg', fit: 'cover' } } });
    const { plan, result } = await runLayoutEdit(el, { meta: L.L_VS_SPACE, context: {}, prompt: '제품 이름을 시험 제품으로, 사진은 로비 라운지로 바꿔 줘', omittedSlots: [], history: [], findImages: async () => [{ src: 'img/ph/edited-sheet-lounge.jpg', name: '호텔 로비 라운지', w: 1100, h: 619 }], isCurrent: () => true });
    const done = document.createElement('div'); done.innerHTML = result?.html || ''; host.remove();
    return { status: plan.status, text: done.querySelector('[data-tb="4"]')?.textContent, src: done.querySelector('[data-img="1"] img')?.getAttribute('src'), kept: done.querySelector('[data-tb="1"]')?.textContent };
  });
  assert.deepEqual(edit, { status: 'ready', text: '시험 제품', src: '/img/ph/edited-sheet-lounge.jpg', kept: '로비' });
  console.log('PASS 프롬프트 한 줄로 글과 사진이 함께 바뀐다');

  // 2) 고친 장을 찜 — 고친 장과 빈 장은 서로 다른 찜이고, 고친 내용과 그 안의 사진이 남는다
  const fav = await page.evaluate(async () => {
    const fv = await import('/src/repositories/favorites.js');
    const edited = { t: {}, img: {}, editedLayout: { html: '<div><div data-tb="4">고친 이름</div><div data-img="1"><img src="wm-sheet-image:0"></div></div>', images: { 'wm-sheet-image:0': 'u:test' } }, bg: { src: 'img/ph/ht-lobby.jpg', theme: '', embedded: true } };
    const added = fv.toggleFav('L_VS_SPACE', edited, '시험');
    return { filled: added.filled, ov: added.ov, found: fv.favOf('L_VS_SPACE', edited)?.id === added.id, empty: fv.favOf('L_VS_SPACE', null), edited };
  });
  assert.equal(fav.filled, true, '고친 장은 채운 장이다');
  assert.deepEqual(fav.ov, { editedLayout: fav.edited.editedLayout, bg: fav.edited.bg }, '배경은 이미 그 장 안에 있다는 표시(embedded)까지');
  assert.ok(fav.found && !fav.empty);
  console.log('PASS 고친 장을 찜하면 고친 모습이 남는다');

  // 3) 방향 추론 — 빈 장에서 직접 만든 옆 장의 내용을 읽는다
  await page.evaluate(async () => {
    const repo = await import('/src/repositories/proposals.js'), { inferBrief } = await import('/src/services/layout-brief.js');
    const id = repo.createProposal(); const hand = { uid: 'hand', f: 'L_VS_SPACE', status: 'partial', ov: { t: {}, img: {}, editedLayout: { html: '<div><div data-tb="4">직접 만든 옆 장 내용</div></div>', images: {} } } };
    repo.update(id, (p) => { p.parts = [{ id: 'part', type: 'products', name: '공간별 제안', items: ['로비'], layouts: [hand, { uid: 'new', f: 'L_VS_SPACE', status: 'empty', ov: { t: {}, img: {} } }] }]; });
    const p = repo.getProposal(id); await inferBrief(p, p.parts[0], p.parts[0].layouts[1]).catch(() => null); // 답의 품질이 아니라 무엇을 보냈는지만 본다
  });
  const input = dataOf(asked.find((x) => x.prompt.includes('이 장에 무엇을 담을지 방향을 잡으세요')).prompt);
  assert.match(input.others[0].text || '', /직접 만든 옆 장 내용/);
  assert.equal(input.others[0].note, undefined);
  console.log('PASS 직접 만든 옆 장을 빈 장으로 보지 않는다');
  assert.deepEqual(errors, []);
} finally { await browser?.close(); await server.close(); }
