// 「전체 파트」 팝업 — 가치 제안 (VP) 카드: 새 장(첫 장은 열 이름 없이 · 상세 장은 [세부 제안 + 제품 이미지] | BEFORE → AFTER + 문장의 상황을 보여 주는 사람)과
//   업종 드롭다운(업종을 고르면 그 업종 표준 제안서의 내용 · 사람으로). 격리 서버에서 실행한다 — 읽기만 한다, 모델은 부르지 않는다.
//   WINMATE_ADMIN_TEST_URL=http://127.0.0.1:8799 WINMATE_ADMIN_TEST_PASSWORD=… [CHROME=…] node admin/tests/vp-industry-ui.mjs
// 사용자 지시: "admin 전체파트에서 vp 파트 레이아웃 개선해줘"(2026-12-10) · "이를 기반으로 admin vp 파트에 적용해"(2026-12-14) ·
//   "업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐"(2026-12-28 — 카드 아래 「제품 · 솔루션별 사례」)
import { chromium } from '../../app/web/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DECK = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/templates/standard_vertical_scenarios.json'), 'utf8')).fills;
const fill = (vid, f) => DECK['bs_std_' + vid].find(x => x.f === f);
const REV = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/templates/vp_people.json'), 'utf8')).rev;   // 그릴 때 주소 뒤에 붙는 그림의 판
const fresh = (src) => src + '?v=' + REV;
const base = process.env.WINMATE_ADMIN_TEST_URL || 'http://127.0.0.1:8799';
const password = process.env.WINMATE_ADMIN_TEST_PASSWORD || 'Admin-local-test-2026!';
const out = path.resolve(process.env.WINMATE_ADMIN_TEST_OUT || 'admin/runtime/evidence/vp-industry'); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }) });
const results = [], errors = [];
const step = async (name, run) => { try { await run(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name + ' — ' + String(e.message).split('\n')[0]]); } };
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1100 } });
  const login = await context.request.post(base + '/api/auth/login', { data: { username: 'admin', password } });
  assert.equal(login.status(), 200, await login.text());
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/admin/layouts');
  await page.locator('.lp-row').first().waitFor({ timeout: 30000 });
  await page.getByRole('button', { name: '전체 파트 확인하기' }).click();
  const dialog = page.getByRole('dialog', { name: '전체 파트' });
  const card = dialog.locator('.lpx-card[data-part="needs"]');
  await card.waitFor({ timeout: 30000 }); await card.scrollIntoViewIfNeeded();
  const select = card.getByLabel('가치 제안 (VP) 업종 선택');
  /** 그 장의 미리보기 문서에서 읽는다 — 글 칸 · 인물 칸. 미리보기는 내용을 얹으며 다시 그려지므로(틀이 바뀐다) 그림이 다 실릴 때까지 틀을 다시 잡아 가며 기다린다 */
  const read = () => ({
    ready: document.querySelectorAll('[data-tb]').length > 5 && [...document.querySelectorAll('img')].every(im => im.complete),
    t: Object.fromEntries([...document.querySelectorAll('[data-tb]')].map(e => [e.dataset.tb, e.textContent.trim()])),
    img: Object.fromEntries([...document.querySelectorAll('[data-img]')].map(e => { const im = e.querySelector('img');
      return [e.dataset.img, { kind: e.dataset.kind, phase: e.dataset.phase || '', src: im ? im.getAttribute('src') : '', ok: !!im && im.naturalWidth > 1, filter: getComputedStyle(e).filter, opacity: getComputedStyle(e).opacity }]; })),
    labels: [...document.querySelectorAll('div')].filter(e => !e.children.length && /^(BEFORE|AFTER)$/.test(e.textContent.trim())).map(e => e.textContent.trim()),
  });
  const sheet = async (f, until = () => true) => {
    let got = null;
    for (let n = 0; n < 80; n++) {
      try {
        const handle = await card.locator(`.lpx-sheet[data-layout="${f}"] iframe`).elementHandle({ timeout: 2000 });
        const doc = handle && await handle.contentFrame();
        got = doc ? await doc.evaluate(read) : null;
      } catch { got = null; }
      if (got && got.ready && until(got)) return got;
      await page.waitForTimeout(250);
    }
    throw new Error(f + ': 미리보기가 준비되지 않았다 — ' + JSON.stringify(got && got.t).slice(0, 160));
  };
  const same = async (vid) => {
    for (const f of ['L_VS_CORE_1', 'L_VS_CORE_2', 'L_VS_CORE_3']) {
      const want = fill(vid, f), got = await sheet(f, g => g.t['7'] === want.t['7']);   // 그 업종의 내용이 얹힐 때까지
      assert.deepEqual(Object.keys(got.t).map(Number).sort((a, b) => a - b), [0, 1, 2, 4, 5, 6, 7, 9, 11, 12, 13, 14, 16, 17, 18, 19].filter(i => got.t[i] !== undefined), `${vid} ${f} 글 칸`);
      for (const i of ['3', '8', '10', '15']) assert.equal(got.t[i], undefined, `${f}: 줄 번호 · 단계 2 칸은 없다`);
      for (const i of ['1', '2', '4', '5', '6', '7', '9', '11', '12', '13', '14', '16']) assert.equal(got.t[i], want.t[i], `${vid} ${f} 글 칸 ${i}`);
      assert.deepEqual(got.labels, ['BEFORE', 'AFTER', 'BEFORE', 'AFTER'], f);
      for (const i of ['2', '3', '4', '5']) {
        const w = want.img[i], g = got.img[i];
        assert.equal(g.kind, 'person'); assert.equal(g.phase, i === '2' || i === '4' ? 'before' : 'after');
        if (w.src) { assert.equal(g.src, fresh(w.src), `${vid} ${f} 사람 ${i}`); assert.ok(g.ok, `${vid} ${f} 사람 ${i} 그림이 실린다`); }
        else assert.ok(!g.ok, `${vid} ${f} 사람 ${i}: 맞는 연출이 없는 자리는 비어 있다`);
        if (g.phase === 'before') { assert.equal(g.filter, 'grayscale(1)'); assert.equal(Number(g.opacity), 0.76); } else assert.equal(g.filter, 'none');
      }
    }
    const wn = fill(vid, 'L_VS_NEEDS'), needs = await sheet('L_VS_NEEDS', g => g.t['7'] === wn.t['7']);
    for (const i of ['3', '4', '5']) assert.equal(needs.t[i], undefined, '열 이름 칸은 없다');
    for (const i of ['1', '7', '8', '10', '14', '21']) assert.equal(needs.t[i], wn.t[i], `${vid} 니즈 장 글 칸 ${i}`);
    // 상세 장의 고객 요구사항 = 니즈 장의 그 열 목소리
    for (const k of [0, 1, 2]) assert.equal((await sheet('L_VS_CORE_' + (k + 1))).t['2'], needs.t[String(7 + 7 * k)], `${vid} 요구사항 인용 ${k + 1}`);
  };

  await step('가치 제안 카드 — 순서 고정 5장 그대로 · 파트 이름 옆에 업종 드롭다운(표준 제안서 44개 업종) · 「실제 덱 반영 전」 표식 없음', async () => {
    assert.equal(await card.locator('.lpx-title h4').evaluate(e => e.firstChild.textContent), '가치 제안 (VP)');
    assert.equal(await card.getAttribute('data-kind'), 'flow');
    assert.deepEqual(await card.locator('.lpx-sheet').evaluateAll(els => els.map(e => e.dataset.layout)), ['L_VS_DIV_R4', 'L_VS_NEEDS', 'L_VS_CORE_1', 'L_VS_CORE_2', 'L_VS_CORE_3']);
    assert.equal(await select.count(), 1); assert.equal(await select.locator('option').count(), 44); assert.ok(await select.locator('optgroup').count() >= 10);
    assert.equal(await select.inputValue(), 'fb_cafe');
    assert.equal(await card.locator('.lpx-defined').count(), 0);
    assert.equal(await dialog.locator('.lpx-title .lpx-vp').count(), 1, '다른 파트에는 없다');
  });
  await step('처음 보이는 업종(카페 · 베이커리) — 니즈 · 메시지 · 전후 문장과 그 문장의 사람이 표준 제안서 그대로, 도입 전 사람은 흑백 · 연하게', async () => {
    await same('fb_cafe');
    await card.screenshot({ path: path.join(out, 'fb_cafe.png') });
  });
  await step('업종을 바꾸면 그 업종의 내용 · 사람으로 — 상급종합병원 · 물류센터(빈 자리 없이 줄마다 손으로 고른 사람)', async () => {
    for (const vid of ['md_tertiary', 'mf_logistics']) {
      await select.selectOption(vid);
      await page.waitForTimeout(600);
      await same(vid);
      await card.screenshot({ path: path.join(out, vid + '.png') });
    }
    const logi = fill('mf_logistics', 'L_VS_CORE_1');
    for (const i of ['2', '3', '4', '5']) assert.ok(logi.img[i].src, '물류센터 상세 1 — 빈 자리 없이 사람이 실린다(2026-12-14 저녁: 줄마다 손으로 고름) ' + i);
  });
  await step('크게 보기 — 고른 업종의 장 그대로', async () => {
    await card.locator('.lpx-sheet[data-layout="L_VS_CORE_2"] button').click();
    const zoom = page.locator('.lp-zoom'); await zoom.waitFor();
    const doc = await (await zoom.locator('iframe').elementHandle()).contentFrame();
    await doc.waitForFunction(() => document.querySelectorAll('[data-tb]').length > 5 && [...document.querySelectorAll('img')].every(im => im.complete));
    const want = fill('mf_logistics', 'L_VS_CORE_2');
    assert.equal(await doc.evaluate(() => document.querySelector('[data-tb="7"]').textContent.trim()), want.t['7']);
    assert.equal(await doc.evaluate(() => document.querySelector('[data-img="2"] img').getAttribute('src')), fresh(want.img['2'].src));
    // 인물 칸은 카드의 오른쪽 아래 모서리를 따라 둥글다(그림이 모서리까지 닿는다)
    assert.equal(await doc.evaluate(() => getComputedStyle(document.querySelector('[data-img="2"]')).borderBottomRightRadius), '16px');
    await page.screenshot({ path: path.join(out, 'zoom.png') });
    await page.keyboard.press('Escape');
    assert.equal(await zoom.count(), 0); assert.equal(await dialog.count(), 1);
  });
  await step('제품 · 솔루션별 사례 — 고른 업종의 사례가 문장과 사람으로 이어지고, 제품을 고르거나 「모든 업종」으로 넓혀 본다', async () => {
    const book = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/templates/vp_cases.json'), 'utf8'));
    const part = card.getByRole('region', { name: '제품 · 솔루션별 사례' }); await part.scrollIntoViewIfNeeded();
    const total = async () => Number((await part.locator('h5 b').textContent()).replace(/,/g, ''));
    const of = (v, item) => book.rows.filter(r => (!v || r[0] === v) && (!item || r[1] === item));
    assert.equal(await total(), of('mf_logistics').length); assert.equal(await part.locator('ol > li').count(), 9);
    assert.deepEqual(await part.locator('ol > li').evaluateAll(els => [...new Set(els.map(e => e.dataset.vertical))]), ['mf_logistics']);
    const first = of('mf_logistics')[0], li = part.locator('ol > li').first();
    assert.equal(await li.locator('.before figcaption').textContent(), first[4]); assert.equal(await li.locator('.after figcaption').textContent(), first[6]);
    assert.equal(await li.locator('.before img').getAttribute('data-person-id'), first[5]); assert.equal(await li.locator('.after img').getAttribute('data-person-id'), first[7]);
    await page.waitForFunction(() => [...document.querySelectorAll('.vpc li')].slice(0, 6).every(e => [...e.querySelectorAll('img')].every(im => im.complete && im.naturalWidth > 1)));
    assert.equal(await li.locator('.before img').evaluate(e => getComputedStyle(e).filter), 'grayscale(1)');
    await part.getByRole('button', { name: /더 보기/ }).click(); assert.ok(await part.locator('ol > li').count() > 9);
    await part.getByLabel('사례의 제품 · 솔루션 선택').selectOption('s_knox'); assert.equal(await total(), of('mf_logistics', 's_knox').length);
    await part.getByRole('button', { name: '모든 업종' }).click(); assert.equal(await total(), of('', 's_knox').length);
    assert.ok(await part.locator('ol > li').evaluateAll(els => new Set(els.map(e => e.dataset.vertical)).size) >= 2);
    await page.waitForFunction(() => [...document.querySelectorAll('.vpc img')].slice(0, 18).every(im => im.complete && im.naturalWidth > 1));   // 늦게 싣는 그림까지
    await part.screenshot({ path: path.join(out, 'cases.png') });
    await select.selectOption('md_hospital'); await part.getByRole('button', { name: '모든 업종' }).click(); await part.getByLabel('사례의 제품 · 솔루션 선택').selectOption('');
    assert.equal(await total(), of('md_hospital').length);
  });
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
for (const [s, n] of results) console.log(s === 'ok' ? 'ok  ' : 'FAIL', n);
if (results.some(r => r[0] === 'FAIL') || errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('vp-industry-ui: ok');
