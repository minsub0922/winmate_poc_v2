// 「전체 파트」 팝업의 시장 분석 (MI) — 골라 쓰는 장 10종(실제 덱의 MI 장) · 파트 이름 오른쪽 업종 드롭다운 · 흐름 셋.
//   격리 서버(별도 WINMATE_ADMIN_DATA · WINMATE_AUTH_DIR · WINMATE_LAYOUT_PRESETS)에서 실행한다. 읽기만 한다(운영 값을 저장하지 않는다). 모델은 부르지 않는다.
//   WINMATE_ADMIN_TEST_URL=http://127.0.0.1:8799 [WINMATE_ADMIN_TEST_PASSWORD=…] [CHROME=…] node admin/tests/ua-sectors-ui.mjs
// 규칙(사용자 2026-12-02): MI 의 레이아웃은 기본적으로 흐름을 갖지 않는다 · 샘플 시나리오에 따라 필요하면 흐름 셋 · 목록의 MI 장은 실제로 쓰이는 장이어야 한다 ·
//   MI 는 핵심 이미지와 핵심 숫자(고객 · 지표 · 사업장 지역 분석)로 — 요소를 늘리지 않는다. (2026-11-16: 업종은 크게 묶는다 · 카드에 풀어 쓴 설명 글은 두지 않는다)
import { chromium } from '../../app/web/node_modules/playwright/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const base = process.env.WINMATE_ADMIN_TEST_URL || 'http://127.0.0.1:8799';
const password = process.env.WINMATE_ADMIN_TEST_PASSWORD || 'Admin-local-test-2026!';
const out = path.resolve(process.env.WINMATE_ADMIN_TEST_OUT || 'admin/runtime/evidence/ua-sectors'); fs.mkdirSync(out, { recursive: true });
const CLUSTERS = [['FB', '외식 · 카페'], ['RT', '리테일 · 서비스 매장'], ['HT', '호텔 · 숙박'], ['CU', '문화 · 여가 · 집회 시설'], ['OF', '오피스'], ['RS', '주거'],
  ['ED', '학교 · 교육'], ['PB', '공공 · 교통 · 국방'], ['MD', '병의원'], ['MF', '제조 · 물류'], ['FN', '금융'], ['MA', '미디어 · 광고']];
const SHEETS = ['L_TOC_UAPROF', 'L_TOC_UAREGION', 'L_TOC_UAPAIN', 'L_TOC_TRLINE', 'L_TOC_TRSHARE', 'L_TOC_TRSTAT', 'L_TOC_TRKEY', 'L_TOC_CPSCORE', 'L_TOC_CPWIN', 'L_TOC_CPPOS'];
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }) });
const results = [], errors = [];
const step = async (name, run) => { try { await run(); results.push(['ok', name]); } catch (e) { results.push(['FAIL', name + ' — ' + String(e.message).split('\n')[0]]); } };
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const login = await context.request.post(base + '/api/auth/login', { data: { username: 'admin', password } });
  assert.equal(login.status(), 200, await login.text());
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/admin/layouts');
  await page.locator('.lp-row').first().waitFor({ timeout: 30000 });
  await page.getByRole('button', { name: '전체 파트 확인하기' }).click();
  const dialog = page.getByRole('dialog', { name: '전체 파트' });
  const card = dialog.locator('.lpx-card[data-part="ua"]');
  await card.waitFor({ timeout: 60000 });
  const select = card.locator('.lpx-sector select');
  await select.waitFor({ timeout: 30000 });
  const tileOf = f => card.locator(`.lpx-sheet[data-layout="${f}"]`);
  const frameOf = f => tileOf(f).frameLocator('iframe');
  const bodyText = async f => { await tileOf(f).scrollIntoViewIfNeeded(); const fr = frameOf(f); await fr.locator('body').waitFor({ timeout: 30000 }); return (await fr.locator('body').innerText()).replace(/\s+/g, ' '); };
  const profTitle = async () => { await tileOf('L_TOC_UAPROF').scrollIntoViewIfNeeded(); return frameOf('L_TOC_UAPROF').locator('[data-tb="1"]').innerText(); };
  // 묶음을 바꾸면 미리보기가 다시 그려진다 — 현황 지표의 제목이 바뀔 때까지 기다린다
  const pick = async id => {
    const before = await profTitle();
    if (await select.inputValue() === id) return before;
    await select.selectOption(id);
    await page.waitForFunction(old => { const f = document.querySelector('.lpx-card[data-part="ua"] .lpx-sheet[data-layout="L_TOC_UAPROF"] iframe'); const el = f && f.contentDocument && f.contentDocument.querySelector('[data-tb="1"]'); return el && el.textContent && el.textContent !== old; }, before, { timeout: 30000 });
    return profTitle();
  };
  const away = async () => { await page.mouse.move(5, 995); await page.waitForTimeout(250); };

  await step('시장 분석 (MI)(앱의 목차 이름은 당사의 이해) — 파트 이름 오른쪽에 업종 드롭다운(같은 줄) · 업종 묶음 12곳', async () => {
    await card.scrollIntoViewIfNeeded();
    const pos = await card.locator('.lpx-title h4').evaluate(h => {
      const r = document.createRange(); r.selectNodeContents(h.firstChild); const t = r.getBoundingClientRect(); const s = h.querySelector('.lpx-sector').getBoundingClientRect();
      return { title: h.firstChild.textContent, right: t.right, mid: (t.top + t.bottom) / 2, left: s.left, smid: (s.top + s.bottom) / 2 };
    });
    assert.equal(pos.title, '시장 분석 (MI)');
    assert.ok(pos.left >= pos.right, '드롭다운이 파트 이름 오른쪽에 있다');
    assert.ok(pos.left - pos.right < 40 && Math.abs(pos.mid - pos.smid) < 12, '이름 바로 옆 · 같은 줄');
    assert.equal(await card.locator('.lpx-sector span').innerText(), '업종');
    assert.deepEqual(await select.locator('option').allInnerTexts(), CLUSTERS.map(c => c[1]));
    assert.deepEqual(await select.locator('option').evaluateAll(els => els.map(e => e.value)), CLUSTERS.map(c => c[0]));
    assert.equal(await select.inputValue(), 'FB');
    assert.equal(await select.getAttribute('aria-label'), '시장 분석 (MI) 업종 선택');
    // 업종 묶음 드롭다운은 이 파트만 — Overview 의 업종별 고정 시트 드롭다운(.lpx-ind)은 따로
    assert.deepEqual(await dialog.locator('.lpx-card:has(.lpx-sector)').evaluateAll(els => els.map(e => e.dataset.part)), ['ua']);
    assert.equal(await card.locator('.lpx-ind, .lpx-ind-note').count(), 0);
  });

  await step('골라 쓰는 장 — 간지 + 실제 덱의 MI 장 10종 · 차례 번호 · 흐름 줄 없음 · 「실제 덱 반영 전」 표식 없음 · 설명 글 없음', async () => {
    assert.equal(await card.getAttribute('data-kind'), 'sector');
    assert.match(await card.locator('.lpx-kind').innerText(), /^골라 쓰는 장$/);
    assert.deepEqual(await card.locator('.lpx-sheet').evaluateAll(els => els.map(e => e.dataset.layout)), ['L_VS_DIV_R1', ...SHEETS]);
    assert.equal(await card.locator('.lpx-step').count(), 0); assert.equal(await card.locator('.lpx-seq').count(), 0);
    assert.doesNotMatch(await card.locator('.lpx-title h4').innerText(), /실제 덱 반영 전/);
    assert.deepEqual(await card.locator('.lpx-sheet .lpx-cap b').allInnerTexts(), ['간지', '현황 지표', '사업장 지역 분석', '과제', '연도별 추이', '구성비', '핵심 지표', '키워드', '기준별 점수', '차별점 3', '포지셔닝']);
    const note = (await card.locator('.lpx-sector-note').innerText()).replace(/\s+/g, ' ');
    assert.match(note, /^외식 · 카페 외식 프랜차이즈 · 카페·베이커리 프랜차이즈 · 단독 레스토랑·중소 식당 고객사 분석 3 · 업종 트렌드 4 · 경쟁사 비교 3$/);
    assert.equal(await card.locator('p:not(.lpx-sector-note):not(.lpx-tpls):not(.lpx-goal)').count(), await card.locator('header p').count(), '카드에 풀어 쓴 설명 문단을 두지 않는다');
  });

  await step('숫자 표식 — 고객사 분석은 「고객 수치」, 업종 트렌드는 「시장 조사」(구독 장의 「직접 입력」이 아니다) · 미리보기의 숫자는 00, 연도는 그대로', async () => {
    const marks = await card.locator('.lpx-sheet').evaluateAll(els => Object.fromEntries(els.map(e => [e.dataset.layout, (e.querySelector('.lpx-zero') || {}).textContent || ''])));
    for (const f of ['L_TOC_UAPROF', 'L_TOC_UAREGION', 'L_TOC_UAPAIN']) assert.equal(marks[f], '숫자 00 · 고객 수치', f);
    for (const f of ['L_TOC_TRLINE', 'L_TOC_TRSHARE', 'L_TOC_TRSTAT']) assert.equal(marks[f], '숫자 00 · 시장 조사', f);
    for (const f of ['L_VS_DIV_R1', 'L_TOC_TRKEY', 'L_TOC_CPSCORE', 'L_TOC_CPWIN', 'L_TOC_CPPOS']) assert.equal(marks[f], '', f);
    assert.equal(await card.locator('.lpx-zero', { hasText: '직접 입력' }).count(), 0);
    const prof = await bodyText('L_TOC_UAPROF');
    assert.match(prof, /전국 매장 00 개/); assert.doesNotMatch(prof, /\[0+\]/);
    const region = await bodyText('L_TOC_UAREGION');
    for (const w of ['수도권 00곳', '강원 00곳', '충청 00곳', '영남 00곳', '호남 00곳', '제주 00곳', '전국 매장 00 곳', '전국 매장이 어디에 얼마나 있는지 봅니다']) assert.ok(region.includes(w), w + ' — ' + region); // 사업장을 부르는 말은 업종마다(외식 · 카페: 매장)
    const pain = await bodyText('L_TOC_UAPAIN');
    assert.doesNotMatch(pain, /\[0+\]/);
    const line = await bodyText('L_TOC_TRLINE');
    assert.match(line, /2021/); assert.doesNotMatch(line, /\[0+\]/);
  });

  await step('업종 묶음을 바꾸면 — 장의 틀은 그대로, 내용(제목 · 지표 이름 · 사진)이 그 묶음 대표 업종의 것으로 · 열두 묶음 모두 그려진다 · 한 카드에 같은 사진 없음', async () => {
    const seen = new Set();
    for (const [id, name] of CLUSTERS) {
      const title = await pick(id);
      assert.ok(title && !seen.has(title), `${id} 현황 지표 제목이 다른 묶음과 다르다 — ${title}`); seen.add(title);
      assert.deepEqual(await card.locator('.lpx-sheet').evaluateAll(els => els.map(e => e.dataset.layout)).then(a => a.slice(1)), SHEETS, id);
      assert.match(await card.locator('.lpx-sector-note b').innerText(), new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
      // 사진 — 사진 칸(화면을 채우는 그림)은 모두 주소가 있고, 한 카드 안에서 같은 주소가 두 번 나오지 않는다
      const photos = [];
      for (const f of ['L_TOC_UAPROF', 'L_TOC_UAREGION', 'L_TOC_UAPAIN', 'L_TOC_TRKEY', 'L_TOC_CPWIN', 'L_TOC_CPPOS']) {
        await tileOf(f).scrollIntoViewIfNeeded(); await frameOf(f).locator('body').waitFor({ timeout: 30000 });
        const srcs = await frameOf(f).locator('img').evaluateAll(els => els.filter(e => /object-fit:\s*cover/.test(e.getAttribute('style') || '')).map(e => e.getAttribute('src') || ''));
        assert.ok(srcs.every(Boolean), `${id} ${f} 빈 사진 칸`);
        photos.push(...srcs.filter(u => /\/images\/file\?src=/.test(u)));
      }
      assert.equal(new Set(photos).size, photos.length, `${id} 같은 사진이 두 번`);
      for (const f of ['L_TOC_UAPROF', 'L_TOC_UAPAIN']) assert.doesNotMatch(await bodyText(f), /\[0+\]/, id + ' ' + f);
    }
    assert.equal(seen.size, 12);
    // 고른 묶음의 내용 — 호텔: 객실, 금융: 영업점
    await pick('HT');
    assert.match(await bodyText('L_TOC_UAPROF'), /객실/);
    await pick('FN');
    assert.match(await bodyText('L_TOC_UAPROF'), /영업점|점포|창구/);
    assert.match(await bodyText('L_TOC_UAREGION'), /전국 영업점이 어디에 얼마나 있는지 봅니다.*전국 영업점 00 곳/); // 금융: 영업점
    await tileOf('L_TOC_UAPROF').evaluate(el => el.scrollIntoView({ block: 'start' }));
    await away(); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, 'sector-fn.png') });
  });

  await step('흐름 셋 — 카드 아래 한 줄: 이름 + 장 순서만(쓰는 때는 마우스를 대면) · 앱의 UA_SETS 6개', async () => {
    await pick('FB');
    const sets = card.locator('.lpx-sets');
    await sets.scrollIntoViewIfNeeded();
    assert.match((await sets.locator('.lpx-sets-h').innerText()).replace(/\s+/g, ' '), /^흐름 셋 6$/);
    assert.deepEqual(await sets.locator('li[data-set]').evaluateAll(els => els.map(e => [e.dataset.set, e.querySelector('strong').textContent, [...e.querySelectorAll('ol li')].map(x => x.textContent).join(' → ')])), [
      ['site', '여러 사업장', '현황 지표 → 사업장 지역 분석 → 과제'],
      ['spread', '확산', '현황 지표 → 사업장 지역 분석'],
      ['one', '한 사업장', '현황 지표 → 과제 → 키워드'],
      ['rival', '경쟁 입찰', '현황 지표 → 기준별 점수 → 차별점 3'],
      ['brief', '한 장', '현황 지표'],
      ['trend', '업종 트렌드', '연도별 추이 → 구성비 → 핵심 지표 → 키워드'],
    ]);
    assert.deepEqual(await sets.locator('li[data-set]').evaluateAll(els => els.map(e => e.title)), ['매장 · 지점이 여러 곳인 고객', '시범에서 확인한 숫자와 넓힐 권역', '사업장이 한 곳인 고객', '공급사를 나란히 비교할 때', '첫 미팅 · 심의', '시장 자료로 열 때']);
    // 줄이 카드 밖으로 넘치지 않고, 글이 잘리지 않는다
    const fit = await sets.evaluate(el => { const c = el.closest('.lpx-card').getBoundingClientRect(); const r = el.getBoundingClientRect(); return { inside: r.left >= c.left - 1 && r.right <= c.right + 1, clipped: [...el.querySelectorAll('strong, ol li')].filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
    assert.deepEqual(fit, { inside: true, clipped: 0 });
    await page.screenshot({ path: path.join(out, 'sets.png') });
  });

  await step('장에 마우스를 대면 상세 — 이름 · 장 코드 · 자리(정해진 자리 없음) · 숫자가 채워지는 곳 · 업종 묶음 · 드는 흐름 셋', async () => {
    const tile = tileOf('L_TOC_UAREGION').locator('button');
    await tile.scrollIntoViewIfNeeded();
    await tile.hover();
    const pop = page.locator('#lpx-pop');
    await pop.waitFor({ state: 'visible' });
    const text = (await pop.innerText()).replace(/\s+/g, ' ');
    for (const w of ['사업장 지역 분석 — 고객사 분석 · 사업장 지역 분석', 'TOC-UAREGION', '자리 구성 · 업종에 따라 쓰는 자리가 달라요', '장 수 늘 1장', '숫자 미리보기의 00 은 자리표시 — 고객이 준 수치로 채우고, 없으면 비움',
      '업종 외식 · 카페 묶음 — 미리보기는 대표 업종의 내용 · 장의 틀은 모든 업종이 같음', '내용 고객사마다 바뀜', '흐름 셋 여러 사업장 · 확산']) assert.ok(text.includes(w), w + ' — ' + text);
    assert.doesNotMatch(text, /직접 입력/);
    assert.doesNotMatch(text, /쓰는 구성/, '구성이 고르지 않는 장에는 빈 「쓰는 구성」 줄을 두지 않는다');
    await pop.locator('.lp-frame iframe').waitFor({ timeout: 30000 });
    assert.match((await pop.frameLocator('iframe').locator('body').innerText()).replace(/\s+/g, ' '), /수도권 00곳.*전국 매장 00 곳/);
    await page.screenshot({ path: path.join(out, 'hover.png') });
    await away();
    await pop.waitFor({ state: 'detached' });
    // 구성이 고르는 장 — 쓰는 구성과 흐름 셋이 함께 보인다 · 업종 트렌드는 시장 조사
    await tileOf('L_TOC_TRLINE').locator('button').scrollIntoViewIfNeeded();
    await tileOf('L_TOC_TRLINE').locator('button').hover();
    await pop.waitFor({ state: 'visible' });
    const trend = (await pop.innerText()).replace(/\s+/g, ' ');
    for (const w of ['숫자 미리보기의 00 은 자리표시 — 시장 조사로 찾은 값으로 채움', '내용 업종마다 바뀜 — 실제 제안서에서는 시장 조사로 찾은 근거로 채움', '쓰는 구성', '표준 제안서 확장형', '흐름 셋 업종 트렌드']) assert.ok(trend.includes(w), w + ' — ' + trend);
    await away();
    await pop.waitFor({ state: 'detached' });
  });

  await step('누르면 크게 보기 — 그 업종의 내용으로 · Esc 는 크게 보기만 닫는다 · 거르기 「골라 쓰는 장」', async () => {
    await pick('MD');
    const title = await profTitle();
    await tileOf('L_TOC_UAPROF').locator('button').click();
    const zoom = page.getByRole('dialog', { name: /장표 미리보기$/ });
    await zoom.waitFor();
    assert.match(await zoom.locator('h3').innerText(), /^현황 지표 — /);
    assert.match((await zoom.locator('header p').innerText()).replace(/\s+/g, ' '), /^TOC-UAPROF · 시장 분석 \(MI\) · 숫자 00 · 고객 수치$/);
    await zoom.locator('.lp-frame iframe').waitFor({ timeout: 30000 });
    const big = (await zoom.frameLocator('iframe').locator('body').innerText()).replace(/\s+/g, ' ');
    assert.ok(big.includes(title.replace(/\s+/g, ' ')), '크게 본 장도 고른 묶음의 내용 — ' + big);
    assert.doesNotMatch(big, /\[0+\]/);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(out, 'zoom.png') });
    await page.keyboard.press('Escape');
    await zoom.waitFor({ state: 'detached' });
    assert.equal(await dialog.isVisible(), true);
    await away();
    await dialog.getByRole('button', { name: /^골라 쓰는 장/ }).click();
    assert.deepEqual(await dialog.locator('.lpx-card').evaluateAll(els => els.map(e => e.dataset.part)), ['ua']);
    assert.equal(await select.inputValue(), 'MD', '거른 뒤에도 고른 업종은 그대로');
    await dialog.getByRole('button', { name: /^전체/ }).click();
    assert.equal(await dialog.locator('.lpx-card').count(), 10);
  });
  assert.deepEqual(errors, []);
} catch (e) {
  results.push(['FAIL', String(e.message).split('\n')[0]]);
} finally {
  await browser.close();
}
for (const [s, n] of results) console.log(s.padEnd(4), n);
if (errors.length) console.log('page errors:', errors);
process.exitCode = results.some(([s]) => s !== 'ok') || errors.length ? 1 : 0;
