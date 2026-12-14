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
// 2026-12-10 시장 분석 (MI) 표준 7세트 — 21장(+ 1-1 키워드형), 7-2 는 업종 묶음의 유형(A 자가 자산형 · B 개발 · 시공형) 하나
const SHEETS = ['L_TOC_MI11', 'L_TOC_MI11K', 'L_TOC_MI12', 'L_TOC_MI13', 'L_TOC_MI21', 'L_TOC_MI22', 'L_TOC_MI23', 'L_TOC_MI31', 'L_TOC_MI32', 'L_TOC_MI33',
  'L_TOC_MI41', 'L_TOC_MI42', 'L_TOC_MI43', 'L_TOC_MI51', 'L_TOC_MI52', 'L_TOC_MI53', 'L_TOC_MI61', 'L_TOC_MI62', 'L_TOC_MI63', 'L_TOC_MI71'];
const SETS = [['s1', 'SET 1 · Outside-In 표준형', 'MI 1-1 · 산업 트렌드 → MI 1-2 · 고객사 현황 진단 → MI 1-3 · 사업기회 이해 · 성공요건', '처음 만나는 고객 · 기본'],
  ['s2', 'SET 2 · 전략 정렬형', 'MI 2-1 · 고객사 비전 · 전략 체계 → MI 2-2 · 전략과제별 요구 역량 → MI 2-3 · 본 사업의 전략적 가치', 'C-level · 전사 전략 과제가 있을 때'],
  ['s3', 'SET 3 · Pain-point 진단형', 'MI 3-1 · 현장 As-Is 진단 → MI 3-2 · Pain-point 원인과 영향도 → MI 3-3 · To-Be 방향성', '현장 과제가 분명한 운영 개선'],
  ['s4', 'SET 4 · 벤치마크형', 'MI 4-1 · 업계 도입 현황 → MI 4-2 · Best Practice 심층 → MI 4-3 · 고객사 Gap 분석', '선도 사례 · 경쟁 비교가 필요할 때'],
  ['s5', 'SET 5 · 정책 · 규제형', 'MI 5-1 · 정책 · 규제 동향 → MI 5-2 · 고객 영향 · 요구사항 → MI 5-3 · 대응 전략 · 기회', '법 · 제도 기한이 걸린 업종(접근성 · 안전 · 탄소)'],
  ['s6', 'SET 6 · 고객경험 혁신형', 'MI 6-1 · End-user 변화 → MI 6-2 · 고객 여정별 기회 → MI 6-3 · 경험 혁신 방향', '이용자 경험이 핵심인 공간'],
  ['s7', 'SET 7 · 프로파일형', 'MI 7-1 · 어카운트 프로파일 → MI 7-2 · 프로젝트 프로파일 · ', '특정 고객 · 현장(신축 · 리모델링) 제안']];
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
  const profTitle = async () => { await tileOf('L_TOC_MI11').scrollIntoViewIfNeeded(); return frameOf('L_TOC_MI11').locator('[data-tb="1"]').innerText(); };
  // 묶음을 바꾸면 미리보기가 다시 그려진다 — 현황 지표의 제목이 바뀔 때까지 기다린다
  const pick = async id => {
    const before = await profTitle();
    if (await select.inputValue() === id) return before;
    await select.selectOption(id);
    await page.waitForFunction(old => { const f = document.querySelector('.lpx-card[data-part="ua"] .lpx-sheet[data-layout="L_TOC_MI11"] iframe'); const el = f && f.contentDocument && f.contentDocument.querySelector('[data-tb="1"]'); return el && el.textContent && el.textContent !== old; }, before, { timeout: 30000 });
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

  await step('골라 쓰는 장 — 간지 + 시장 분석 (MI) 표준 7세트 21장(7-2 는 그 묶음의 유형) · 차례 번호 · 흐름 줄 없음 · 「실제 덱 반영 전」 표식 없음 · 설명 글 없음', async () => {
    assert.equal(await card.getAttribute('data-kind'), 'sector');
    assert.match(await card.locator('.lpx-kind').innerText(), /^골라 쓰는 장$/);
    const fs = await card.locator('.lpx-sheet').evaluateAll(els => els.map(e => e.dataset.layout));
    assert.match(fs[0], /^L_VS_DIV_R\d$/); assert.deepEqual(fs.slice(1, -1), SHEETS); assert.equal(fs.at(-1), 'L_TOC_MI72A', '외식 묶음은 7-2 A 자가 자산형');
    assert.equal(await card.locator('.lpx-step').count(), 0); assert.equal(await card.locator('.lpx-seq').count(), 0);
    assert.doesNotMatch(await card.locator('.lpx-title h4').innerText(), /실제 덱 반영 전/);
    const caps = await card.locator('.lpx-sheet .lpx-cap b').allInnerTexts();
    assert.equal(caps[0], '간지'); assert.ok(caps.slice(1).every(c => /^MI \d-\d · /.test(c)), caps.join(' | '));
    assert.equal(caps[1], 'MI 1-1 · 산업 트렌드'); assert.equal(caps.at(-1), 'MI 7-2 · 프로젝트 프로파일 · A 자가 자산형');
    const note = (await card.locator('.lpx-sector-note').innerText()).replace(/\s+/g, ' ');
    assert.match(note, /^외식 · 카페 외식 프랜차이즈 · 카페·베이커리 프랜차이즈 · 단독 레스토랑·중소 식당 SET 1 · Outside-In 표준형 4 · SET 2 · 전략 정렬형 3 · .* · SET 7 · 프로파일형 2$/);
    assert.equal(await card.locator('p:not(.lpx-sector-note):not(.lpx-tpls):not(.lpx-goal)').count(), await card.locator('header p').count(), '카드에 풀어 쓴 설명 문단을 두지 않는다');
  });

  await step('숫자 — 견본에 자리표시가 없다(숫자 00 표식 없음 · 「직접 입력」 없음) · 미리보기는 업종 더미 고객의 숫자', async () => {
    assert.equal(await card.locator('.lpx-zero').count(), 0);
    for (const f of ['L_TOC_MI11', 'L_TOC_MI12', 'L_TOC_MI71']) assert.doesNotMatch(await bodyText(f), /\[0+\]|\[확인 필요\]/, f);
    assert.match(await bodyText('L_TOC_MI11'), /\d/, '1-1 견본에는 큰 숫자가 있다');
  });

  await step('업종 묶음을 바꾸면 — 장의 틀은 그대로, 내용(제목 · 숫자 · 사진 · 인물)이 그 묶음 더미 고객의 것으로 · 열두 묶음 모두 그려진다 · 한 카드에 같은 사진 없음', async () => {
    const seen = new Set();
    for (const [id, name] of CLUSTERS) {
      const title = await pick(id);
      assert.ok(title && !seen.has(title), `${id} 1-1 제목이 다른 묶음과 다르다 — ${title}`); seen.add(title);
      const fs = await card.locator('.lpx-sheet').evaluateAll(els => els.map(e => e.dataset.layout));
      assert.deepEqual(fs.slice(1, -1), SHEETS, id); assert.match(fs.at(-1), /^L_TOC_MI72[AB]$/, id);
      assert.match(await card.locator('.lpx-sector-note b').innerText(), new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'));
      const photos = [];
      for (const f of ['L_TOC_MI11', 'L_TOC_MI12', 'L_TOC_MI31', 'L_TOC_MI71']) {
        await tileOf(f).scrollIntoViewIfNeeded(); await frameOf(f).locator('body').waitFor({ timeout: 30000 });
        const srcs = await frameOf(f).locator('img').evaluateAll(els => els.filter(e => /object-fit:\s*cover/.test(e.getAttribute('style') || '')).map(e => e.getAttribute('src') || ''));
        assert.ok(srcs.every(Boolean), `${id} ${f} 빈 사진 칸`);
        photos.push(...srcs.filter(u => /\/images\/file\?src=/.test(u)));
        assert.doesNotMatch(await bodyText(f), /\[0+\]/, id + ' ' + f);
      }
      assert.equal(new Set(photos).size, photos.length, `${id} 같은 사진이 두 번`);
    }
    assert.equal(seen.size, 12);
    await pick('HT');
    assert.match(await bodyText('L_TOC_MI11'), /호텔|객실|투숙/);
    await pick('FN');
    assert.match(await bodyText('L_TOC_MI11'), /은행|금융|영업점|지점|창구/);
    await tileOf('L_TOC_MI11').evaluate(el => el.scrollIntoView({ block: 'start' }));
    await away(); await page.waitForTimeout(1200);
    await page.screenshot({ path: path.join(out, 'sector-fn.png') });
  });

  await step('표준 세트 — 카드 아래 한 줄: 이름 + 장 순서만(쓰는 때는 마우스를 대면) · SET 1–7', async () => {
    await pick('FB');
    const sets = card.locator('.lpx-sets');
    await sets.scrollIntoViewIfNeeded();
    assert.match((await sets.locator('.lpx-sets-h').innerText()).replace(/\s+/g, ' '), /^표준 세트 7$/);
    const got = await sets.locator('li[data-set]').evaluateAll(els => els.map(e => [e.dataset.set, e.querySelector('strong').textContent, [...e.querySelectorAll('ol li')].map(x => x.textContent).join(' → '), e.title]));
    assert.deepEqual(got.map(x => [x[0], x[1], x[3]]), SETS.map(x => [x[0], x[1], x[3]]));
    got.forEach((x, k) => assert.ok(x[2].startsWith(SETS[k][2]), x[2]));
    const fit = await sets.evaluate(el => { const c = el.closest('.lpx-card').getBoundingClientRect(); const r = el.getBoundingClientRect(); return { inside: r.left >= c.left - 1 && r.right <= c.right + 1, clipped: [...el.querySelectorAll('strong, ol li')].filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
    assert.deepEqual(fit, { inside: true, clipped: 0 });
    await page.screenshot({ path: path.join(out, 'sets.png') });
  });

  await step('장에 마우스를 대면 상세 — 이름 · 장 코드 · 자리(정해진 자리 없음) · 칸마다 고정 · 채움 · 업종 묶음 · 드는 세트 · 쓰는 구성(고르는 구성이 있을 때만)', async () => {
    const pop = page.locator('#lpx-pop');
    const hoverText = async f => { const b = tileOf(f).locator('button'); await b.scrollIntoViewIfNeeded(); await b.hover(); await pop.waitFor({ state: 'visible' }); return (await pop.innerText()).replace(/\s+/g, ' '); };
    const text = await hoverText('L_TOC_MI31');
    for (const w of ['MI 3-1 · 현장 As-Is 진단', 'TOC-MI31', '자리 구성 · 업종에 따라 쓰는 자리가 달라요', '장 수 늘 1장', '업종 외식 · 카페 묶음 — 미리보기는 대표 업종의 내용 · 장의 틀은 모든 업종이 같음',
      '내용 업종 · 고객마다 바뀜 — 칸마다 고정 · 채움이 정해져 있고', '표준 세트 SET 3 · Pain-point 진단형', '쓰는 구성']) assert.ok(text.includes(w), w + ' — ' + text);
    assert.doesNotMatch(text, /직접 입력|숫자 미리보기의 00/);
    await pop.locator('.lp-frame iframe').waitFor({ timeout: 30000 });
    await page.screenshot({ path: path.join(out, 'hover.png') });
    await away(); await pop.waitFor({ state: 'detached' });
    const policy = await hoverText('L_TOC_MI51');
    assert.ok(policy.includes('표준 세트 SET 5 · 정책 · 규제형'), policy);
    assert.doesNotMatch(policy, /쓰는 구성/, '구성이 고르지 않는 장에는 빈 「쓰는 구성」 줄을 두지 않는다');
    await away(); await pop.waitFor({ state: 'detached' });
  });

  await step('누르면 크게 보기 — 그 업종의 내용으로 · Esc 는 크게 보기만 닫는다 · 거르기 「골라 쓰는 장」', async () => {
    await pick('MD');
    const title = await profTitle();
    await tileOf('L_TOC_MI11').locator('button').click();
    const zoom = page.getByRole('dialog', { name: /장표 미리보기$/ });
    await zoom.waitFor();
    assert.match(await zoom.locator('h3').innerText(), /^MI 1-1 · 산업 트렌드 — /);
    assert.match((await zoom.locator('header p').innerText()).replace(/\s+/g, ' '), /^TOC-MI11 · 시장 분석 \(MI\)$/);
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
    assert.equal(await dialog.locator('.lpx-card').count(), 11);   // 관리자 「전체 파트」 11개(2026-12-08 제품 제안 (CV) 포함)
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
