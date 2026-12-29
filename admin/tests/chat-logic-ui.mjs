// 채팅 로직 관리 — 관리자 화면에서 정한 라우팅 · 답 · 버튼 · 더한 종류가 저장되고, 같은 서버의 앱이 다시 띄우지 않고 그 값으로 동작한다.
//   · 메뉴의 「채팅 로직 관리」 · 왼쪽 종류 목록(기본 · 라우팅) · 오른쪽 흐름(단계마다 누가 하는가)과 그 단계가 쓰는 값 · 설명 글 없음 · 글이 깨지지 않음
//   · 두 분기(Decision · LLM)가 있는 단계의 탭 · 분기마다 값 · 「입력」(question_type · 지시 · 보기 · state / 지시 · 프롬프트 · 형식) · 「결과」(실행)
//   · 스위치(라우팅 종류 · Decision 분기)는 누르는 즉시 저장되고 앱이 바로 따른다 · 글은 「저장」을 눌러야
//   · 값 바꾸기 → 표식 → 저장 → 앱의 화면용 값(GET /api/proposal-chat/logic)과 턴의 답(POST /api/proposal-chat/turn)이 바뀐다
//   · 규칙에 맞지 않는 값은 저장되지 않고 그 칸에 이유가 뜬다 · 「기본값」 · 「되돌리기」 · 「전체 기본값」 · 다른 창이 먼저 저장했을 때
// Run only against the isolated server (temporary WINMATE_CHAT_LOGIC / WINMATE_ADMIN_DATA / WINMATE_AUTH_DIR — admin/tests/fixtures/chat_logic_server.py):
//   WINMATE_API_PORT=8814 WINMATE_ADMIN_WEB_DIST=<admin build> app/.venv/bin/python -B admin/tests/fixtures/chat_logic_server.py
//   WINMATE_ADMIN_TEST_URL=http://127.0.0.1:8814 node admin/tests/chat-logic-ui.mjs
import { chromium, webkit } from '../../app/web/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const base = process.env.WINMATE_ADMIN_TEST_URL || 'http://127.0.0.1:8814';
const out = path.resolve('admin/runtime/evidence/chat-logic'); fs.mkdirSync(out, { recursive: true });
const browser = process.env.BROWSER === 'webkit' ? await webkit.launch({ headless: true }) : await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }) });
const errors = []; let n = 0;
const pass = (message) => { n += 1; console.log('PASS', message); };
try {
  const context = await browser.newContext({ viewport: { width: 1512, height: 1000 } });
  const login = await context.request.post(base + '/api/auth/login', { data: { username: 'admin', password: process.env.WINMATE_ADMIN_TEST_PASSWORD || 'chat-logic-isolated-password' } });
  assert.equal(login.status(), 200, await login.text());
  const admin = async () => (await context.request.get(base + '/admin/api/chat-logic')).json();
  const appView = async () => (await context.request.get(base + '/api/proposal-chat/logic')).json();
  // 구성하는 동안의 턴은 others 하나뿐이라 모델 없이 답한다 — 그 답 문장이 지금 쓰는 채팅 로직의 것이다
  const others = async () => (await context.request.post(base + '/api/proposal-chat/turn', { data: { message: '열어 줘', stage: 'composing' } })).json();
  const start = await admin();
  assert.deepEqual(start.logic, start.defaults, 'start from the default logic (the isolated WINMATE_CHAT_LOGIC)');
  const rev0 = start.meta.rev;
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  const shot = (name) => page.screenshot({ path: path.join(out, name + '.png') });
  const entry = (key) => page.locator(`.cl-row[data-entry="${key}"]`);
  const open = async (key, step) => { await entry(key).locator('.cl-row-name').click(); if (step) await page.locator(`.cl-node[data-step="${step}"]`).click(); };
  const field = (p) => page.locator(`.cl-field[data-field="${p}"]`);
  const save = async () => { await page.locator('[data-save]').click(); };
  const toast = async (text) => { await page.locator('.toast').filter({ hasText: text }).waitFor(); await page.locator('.toast .icon-button').click().catch(() => {}); };

  await page.goto(base + '/admin/overview');
  await page.locator('.sidebar nav a, .sidebar nav button').filter({ hasText: '채팅 로직 관리' }).click();
  await page.getByRole('heading', { name: '채팅 로직 관리', exact: true }).waitFor();
  await page.locator('.cl-page').waitFor();
  assert.equal(new URL(page.url()).pathname, '/admin/chat-logic');
  assert.deepEqual(await page.locator('.cl-list h3').allInnerTexts(), ['기본', '라우팅']);
  const wider = ['composing', 'sample_search', 'dss_edit', 'improve', 'layout_choice', 'recompose', 'market_research', 'history_search'];   // /v2/turn 이 더 고를 수 있는 일
  assert.deepEqual(await page.locator('.cl-row').evaluateAll((els) => els.map((e) => e.dataset.entry)), ['common', 'start', 'brief', 'revise', 'recommend', ...wider, 'file', 'ask_deck_use', 'use_deck', 'use_content', 'others']);
  assert.deepEqual(await page.locator('.cl-row .toggle').evaluateAll((els) => els.map((e) => [e.closest('.cl-row').dataset.entry, e.getAttribute('aria-checked')])),
    ['brief', 'revise', 'recommend', ...wider, 'file', 'ask_deck_use', 'use_deck', 'use_content', 'others'].map((k) => [k, 'true']), '라우팅 종류마다 스위치가 있다');
  // 흐름: 단계마다 누가 하는가 — 값이나 모델 호출이 딸린 단계만 누를 수 있다
  assert.equal(await page.locator('.cl-head h2').innerText(), '제안서 제작 요청');
  assert.deepEqual(await page.locator('.cl-node').evaluateAll((els) => els.map((e) => [e.dataset.step, e.querySelector('small').textContent, e.disabled])),
    [['판단', 'Decision · LLM', false], ['답', 'LLM', false], ['요구사항 저장', '앱', true], ['요약', 'LLM', true], ['DSS 매칭', '앱', true], ['샘플 사례', '검색', true],
      ['뺄 장 고르기', 'Decision · LLM', false], ['장 고쳐 쓰기', 'LLM', false], ['구성', '앱', true]]);
  const fields = () => page.locator('.cl-field').evaluateAll((els) => els.map((e) => e.dataset.field));
  const tabs = page.locator('.cl-tabs [data-branch]');
  // 두 분기가 있는 단계: 두 분기가 함께 쓰는 값 → 탭(Decision | LLM) → 그 분기만 쓰는 값
  assert.deepEqual(await tabs.allInnerTexts(), ['Decision', 'LLM']);
  assert.deepEqual(await fields(), ['intents.brief.when', 'branch.route', 'floors.route']);
  await tabs.nth(1).click();
  assert.deepEqual(await fields(), ['intents.brief.when', 'system']);
  await page.locator('.cl-node[data-step="답"]').click();
  assert.equal(await tabs.count(), 0, '분기가 하나인 단계에는 탭이 없다');
  assert.deepEqual(await fields(), ['system', 'intents.brief.reply']);
  await page.waitForFunction(() => /79, 70, 229/.test(getComputedStyle(document.querySelector('.cl-node.active')).boxShadow), null, { timeout: 3000 });   // 고른 단계에 테두리가 남는다(마우스를 올린 채로도 — 전환이 끝난 뒤)
  // 설명 글 없음(모델에게 보내는 글 · 받은 글은 내용이다) · 글이 깨지지 않는다(한 줄 · 넘치지 않음) · 가로 스크롤 없음
  for (const key of ['brief', 'recommend', ...wider, 'file', 'use_deck', 'use_content', 'others']) {
    await open(key);
    await page.locator('.cl-call').first().waitFor();
    assert.equal(await page.locator('.cl-detail p, .cl-list p').evaluateAll((els) => els.filter((e) => !e.closest('.cl-io')).length), 0, key + ': 설명 글을 두지 않는다');
    const broken = await page.locator('.cl-node-text strong, .cl-node-text small, .cl-row-name span, .cl-field-head label, .cl-head h2, .cl-tabs button, .cl-io h4, .cl-part h5, .cl-qtype, .cl-q-head code')
      .evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1 || e.scrollWidth > e.clientWidth + 1 || (e.getBoundingClientRect().height - parseFloat(getComputedStyle(e).paddingTop) - parseFloat(getComputedStyle(e).paddingBottom)) > parseFloat(getComputedStyle(e).fontSize) * 2).map((e) => e.textContent));
    assert.deepEqual(broken, [], key + ': 글이 줄 안에서 깨지지 않는다');
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  assert.equal(await page.locator('[data-save]').isDisabled(), true, '바꾼 것이 없으면 저장할 수 없다');
  await open('recommend', '고르기'); await page.locator('.cl-call').waitFor(); await shot('1-recommend');
  pass('메뉴의 「채팅 로직 관리」: 종류 목록(종류마다 스위치) · 흐름(누가 하는가) · 두 분기가 있는 단계의 탭 — 설명 글 없이, 글이 깨지지 않게');

  // ---- 분기마다 입력 · 결과: Decision 은 question_type · 지시 · 보기 · state, LLM 은 지시 · 프롬프트 · 형식 — 저장하지 않은 값(초안)으로
  const call = page.locator('.cl-call');
  const real = process.env.WINMATE_CHAT_LOGIC_REAL_MODELS === '1';
  await open('brief', '판단');
  await call.and(page.locator('[data-call="decision"]')).waitFor();
  assert.equal(await page.locator('.cl-stage').innerText(), 'chat.route');
  assert.deepEqual(await call.locator('.cl-io h4').allInnerTexts(), ['입력', '결과']);
  assert.deepEqual(await call.locator('[data-io="in"] .cl-part h5').evaluateAll((els) => els.map((e) => e.firstChild.textContent)), ['questions', 'question_type', 'state']);
  const question = call.locator('[data-question="action"]');
  assert.equal(await question.locator('[data-qtype]').getAttribute('data-qtype'), 'choice', 'Decision 의 question_type 이 보인다');
  assert.equal(await question.locator('.cl-q-text').innerText(), '사용자의 이번 말에 맞는 다음 처리 하나.');
  assert.deepEqual(await question.locator('.cl-criteria b').allInnerTexts(), ['brief', 'recommend', 'sample_search', 'market_research', 'history_search', 'others']);
  assert.equal(await question.locator('.cl-criteria span').first().innerText(), start.defaults.intents.brief.when, '보기의 설명 = 판단 기준 그대로');
  assert.match(await call.locator('.cl-qdef').innerText(), /^choice\s*criteria = \{보기: 설명\}/);
  assert((await call.locator('[data-part="state"]').innerText()).includes('"user_message"'));
  await shot('1-decision-input');
  await tabs.nth(1).click();
  await call.and(page.locator('[data-call="llm"]')).waitFor();
  assert.equal(await page.locator('.cl-stage').innerText(), 'chat:route');
  assert.deepEqual(await call.locator('[data-io="in"] .cl-part h5').allInnerTexts(), ['지시', '프롬프트', '형식']);
  assert((await call.locator('[data-part="지시"]').innerText()).startsWith(start.defaults.system.slice(0, 30)));
  assert.match(await call.locator('[data-io="in"] header code').innerText(), /temperature 0\.3 · max_tokens 700$/);
  await shot('1-llm-input');
  // 값을 고치면 입력이 따라 바뀐다 — 저장하지 않는다
  await tabs.nth(0).click();
  await field('intents.brief.when').locator('textarea').fill('초안으로 적은 판단 기준');
  await page.waitForFunction(() => { const e = document.querySelector('[data-question="action"] .cl-criteria span'); return e && e.textContent === '초안으로 적은 판단 기준'; });
  assert.equal((await admin()).meta.rev, rev0, '보기만 한다 — 저장되지 않는다');
  await field('intents.brief.when').locator('.cl-reset').click();
  await page.waitForFunction((want) => { const e = document.querySelector('[data-question="action"] .cl-criteria span'); return e && e.textContent === want; }, start.defaults.intents.brief.when);
  // 결과: 「실행」 — 그 호출을 실제 모델로. (모델 키가 없는 격리 서버에서는 그 까닭이 뜬다. 실제 답은 WINMATE_CHAT_LOGIC_REAL_MODELS=1)
  await call.locator('[data-run]').click();
  await call.locator('[data-outcome], [data-run-error]').first().waitFor({ timeout: 60000 });
  if (real) {
    assert.equal(await call.locator('[data-answer="action"] [data-answer-value]').innerText(), 'brief');
    assert.deepEqual(await call.locator('[data-answer="action"] .cl-prob').evaluateAll((els) => els.map((e) => e.dataset.prob)), ['brief', 'recommend', 'sample_search', 'market_research', 'history_search', 'others'], '보기마다 확률이 보인다');
    assert.equal(await call.locator('[data-outcome]').getAttribute('data-outcome'), 'out');
    assert.equal((await call.locator('[data-part="반영"]').innerText()).replace(/\s+/g, ''), '{"action":"brief"}');
    await shot('1-decision-result');
    await field('floors.route').locator('input').fill('1');   // 저장하지 않은 문턱으로 다시: 같은 답이 문턱에 못 미친다 → LLM 분기로
    await call.locator('[data-outcome]').waitFor({ state: 'detached' });   // 값이 바뀌면 앞선 결과는 지운다
    await call.locator('[data-run]').click();
    await call.locator('[data-outcome="llm"]').waitFor({ timeout: 60000 });
    assert.equal(await call.locator('.cl-chip').innerText(), 'LLM 분기로');
    await field('floors.route').locator('.cl-reset').click();
  } else assert.equal(await call.locator('[data-run-error]').innerText(), 'Decision 모델이 연결되어 있지 않습니다.');
  assert.equal((await admin()).meta.rev, rev0);
  // 다른 question_type: 맞는 정도(score) · 뺄 장인가(noul). 분기가 하나인 단계 · 호출이 여럿인 단계 · 모델이 없는 단계
  await open('recommend', '고르기'); await call.waitFor();
  assert.equal(await page.locator('.cl-stage').innerText(), 'chat.recommend');
  assert.deepEqual(await call.locator('[data-qtype]').evaluateAll((els) => els.map((e) => e.dataset.qtype)), ['score', 'score', 'score']);
  assert.deepEqual(await fields(), ['tasks.recommend.count', 'branch.recommend', 'tasks.recommend.score', 'tasks.recommend.levels', 'tasks.recommend.fit', 'tasks.recommend.near', 'tasks.recommend.spread', 'tasks.recommend.unsure']);
  await open('brief', '뺄 장 고르기'); await call.waitFor();
  assert.deepEqual(await call.locator('[data-qtype]').evaluateAll((els) => els.map((e) => e.dataset.qtype)), ['noul', 'noul']);
  await open('file', '답'); await call.waitFor();
  assert.equal(await tabs.count(), 0);
  assert.deepEqual(await page.locator('.cl-model .cl-seg button').allInnerTexts(), ['요구서', '제안서']);
  await page.locator('.cl-model .cl-seg button').nth(1).click();
  assert((await call.locator('[data-part="프롬프트"]').innerText()).includes(start.defaults.files.proposal.reply));
  await open('others', '답 문장');
  assert.equal(await page.locator('.cl-model').count(), 0, '모델이 하지 않는 단계에는 입력 · 결과가 없다');
  // ---- 시험: 발화 하나를 돌려 본다
  await page.locator('[data-try]').click();
  const tryBox = page.locator('.cl-try'); await tryBox.waitFor();
  assert.deepEqual(await tryBox.locator('.cl-seg button').allInnerTexts(), ['처음', '요구사항을 받은 뒤', '장표를 만든 뒤', '파일 확인을 기다리는 중', '활용 방법을 기다리는 중']);
  assert.equal(await page.locator('[data-try-run]').isDisabled(), true);
  await tryBox.locator('textarea').fill('오늘 날씨 어때');
  await page.locator('[data-try-run]').click();
  await tryBox.locator('[data-try-result], .cl-problem').first().waitFor({ timeout: 60000 });
  if (real) {   // 실제 Decision 모델: others 로 가고 정해진 문장으로 답한다
    assert.equal(await tryBox.locator('[data-try-action]').getAttribute('data-try-action'), 'others');
    assert.equal(await tryBox.locator('[data-try-by]').getAttribute('data-try-by'), 'decision');
    assert.equal((await tryBox.locator('[data-try-reply]').innerText()).trim(), start.defaults.intents.others.text);
    assert((await tryBox.locator('.cl-prob').count()) >= 3, '종류마다 Decision 의 확률이 보인다');
  } else assert((await tryBox.locator('[data-try-reply]').innerText()).trim().length > 1, '모델을 쓸 수 없으면 그 까닭이 답 자리에 보인다');
  await shot('1-try');
  await page.keyboard.press('Escape'); await tryBox.waitFor({ state: 'detached' });
  pass('분기마다 「입력」(question_type · 지시 · 보기 · state / 지시 · 프롬프트 · 형식)과 「결과」를 초안 그대로 보고, 「시험」은 발화 하나를 돌려 종류 · 판단 · 답을 보여 준다');

  // ---- 스위치는 누르는 즉시 저장되고 앱이 바로 따른다(「저장」 없이) — 라우팅 종류 · 단계의 Decision 분기
  let rev = rev0;
  const flipped = async () => {   // 스위치 하나 = 저장 한 번(「저장」을 누르지 않았다)
    rev += 1;
    for (let i = 0; i < 100 && (await admin()).meta.rev !== rev; i += 1) await page.waitForTimeout(50);
    assert.equal((await admin()).meta.rev, rev);
    await page.waitForTimeout(250);   // 스위치의 전환이 끝난 뒤(화면 캡처 · 다음 누르기)
  };
  await entry('recommend').locator('.toggle').click(); await flipped();
  assert.equal((await appView()).recommend.on, false, '끄자마자 앱의 값이 바뀐다');
  assert.equal(await page.locator('[data-save]').isDisabled(), true, '스위치는 「저장」을 기다리지 않는다');
  await entry('file').locator('.toggle').click(); await flipped();
  assert.equal((await appView()).attach, false); assert.deepEqual((await appView()).examples.map((e) => e.kind), ['brief']);
  await entry('file').locator('.toggle').click(); await flipped();
  assert.equal((await appView()).attach, true);
  assert((await appView()).available_tasks.includes('시장 자료 찾기'));
  await entry('market_research').locator('.toggle').click(); await flipped();
  assert(!(await appView()).available_tasks.includes('시장 자료 찾기'), '끈 일은 앱의 「가능한 작업」에서도 빠진다');
  await entry('market_research').locator('.toggle').click(); await flipped();
  await entry('others').locator('.toggle').click(); await flipped();
  assert.equal((await admin()).logic.intents.others.on, false);
  await entry('others').locator('.toggle').click(); await flipped();
  await open('brief', '판단');
  await field('branch.route').locator('.toggle').click(); await flipped();
  assert.equal((await admin()).logic.branch.route, false);
  assert.equal(await tabs.nth(0).locator('.cl-off').innerText(), '꺼짐');
  assert.equal(await page.locator('.cl-node[data-step="판단"] small').innerText(), 'LLM', 'Decision 분기를 끈 단계는 LLM 만 탄다');
  await shot('2-decision-off');
  await field('branch.route').locator('.cl-reset').click(); await flipped();
  assert.equal(await page.locator('.cl-node[data-step="판단"] small').innerText(), 'Decision · LLM');
  // 스위치를 던져도 적어 둔 초안은 남는다(그 값만 저장된다)
  await open('others', '답 문장');
  await field('intents.others.text').locator('input').fill('지금은 도와드릴 수 없어요.');
  await entry('use_content').locator('.toggle').click(); await flipped();
  assert.equal(await field('intents.others.text').locator('input').inputValue(), '지금은 도와드릴 수 없어요.');
  assert.deepEqual((await others()).reply, start.defaults.intents.others.text, '글은 저장하기 전에는 앱이 바뀌지 않는다');
  assert.deepEqual((await admin()).meta.changed, ['intents.recommend.on', 'intents.use_content.on']);
  await entry('use_content').locator('.toggle').click(); await flipped();
  pass('스위치(라우팅 종류 · Decision 분기)는 누르는 즉시 그 값만 저장되고 앱이 바로 따른다 — 적어 둔 초안은 남는다');

  // ---- 값을 바꾼다: others 의 답 문장 · 버튼 이름, 종류 더하기
  await page.locator('.cl-node[data-step="버튼"]').click();
  await field('intents.others.button_label').locator('input').fill('개발팀에 요청');
  assert.deepEqual(await page.locator('.cl-row[data-changed]').evaluateAll((els) => els.map((e) => e.dataset.entry)), ['recommend', 'others'], '기본값과 다른 종류에 표식이 붙는다');
  assert.deepEqual(await page.locator('.cl-node[data-changed]').evaluateAll((els) => els.map((e) => e.dataset.step)), ['답 문장', '버튼']);
  await page.locator('[data-add-kind]').click();
  assert.equal(await page.locator('.cl-head h2').innerText(), '새 종류');
  await tabs.first().waitFor({ timeout: 5000 });
  assert.deepEqual(await tabs.allInnerTexts(), ['Decision', 'LLM'], '더한 종류도 같은 판단을 거친다');
  await page.locator('#cl-c-label').fill('사용법 안내'); await page.locator('#cl-c-when').fill('이 화면을 어떻게 쓰는지 물었다');
  await page.locator('.cl-model .cl-problem').waitFor();   // 아직 답 문장이 없다 — 입력을 만들 수 없는 까닭이 뜬다
  await page.locator('.cl-node[data-step="답"]').click();
  await page.locator('#cl-c-text').fill('왼쪽 위 「새 제안서 시작」에서 시작해요.');
  await page.locator('.cl-node[data-step="판단"]').click();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-question="action"] .cl-criteria span')].some((e) => e.textContent === '이 화면을 어떻게 쓰는지 물었다'));   // 더한 종류가 Decision 의 보기에 들어간다
  await shot('2-custom-kind');
  assert.deepEqual((await others()).reply, start.defaults.intents.others.text, '저장하기 전에는 앱이 바뀌지 않는다');
  await save(); await toast('저장했습니다'); rev += 1;
  const saved = await admin();
  assert.equal(saved.meta.rev, rev); assert.deepEqual(saved.meta.changed, ['custom', 'intents.others.button_label', 'intents.others.text', 'intents.recommend.on']);
  assert.equal(await page.locator('[data-save]').isDisabled(), true);
  // 앱이 그 값으로 동작한다(같은 서버 · 다시 띄우지 않음): 화면용 값 · 턴의 답 · 턴이 알려 주는 지문
  const view = await appView(); const turn = await others();
  assert.equal(view.others.button_label, '개발팀에 요청'); assert.equal(view.recommend.on, false); assert.equal(view.custom.length, 1); assert.equal(view.custom[0].button, false);
  assert.equal(turn.action, 'others'); assert.equal(turn.reply, '지금은 도와드릴 수 없어요.'); assert.equal(turn.logic, view.stamp); assert.notEqual(view.stamp, start.meta.stamp);
  await page.reload(); await page.locator('.cl-page').waitFor();
  assert.deepEqual(await page.locator('.cl-row').evaluateAll((els) => els.map((e) => e.querySelector('.cl-row-name').textContent)).then((x) => x.slice(-2)), ['others', '사용법 안내'], '더한 종류는 목록 끝에 남는다');
  assert.equal(await entry('recommend').locator('.toggle').getAttribute('aria-checked'), 'false');
  await page.locator('.cl-row').last().locator('.toggle').click(); await flipped();   // 저장한 더한 종류도 스위치 하나로 끈다
  assert.deepEqual((await appView()).custom, []);
  await page.locator('.cl-row').last().locator('.toggle').click(); await flipped();
  pass('바꾼 값은 표식으로 보이고, 저장하면 같은 서버의 앱이 그 값으로 동작한다(others 문장 · 버튼 · 꺼 둔 종류 · 더한 종류)');

  // ---- 규칙에 맞지 않는 값은 저장되지 않는다 · 「기본값」으로 되돌린다
  await open('file', '확인 문장');
  await field('files.confirm').locator('input').fill('이 파일이 맞나요?');   // {name} · {kind} 자리가 없다
  await open('common'); await save();
  await page.locator('.cl-field.bad[data-field="files.confirm"] .cl-problem').waitFor();
  assert.equal(await page.locator('.cl-head h2').innerText(), '첨부 파일 확인', '어긋난 값이 있는 종류와 단계로 간다');
  assert.match(await field('files.confirm').locator('.cl-problem').innerText(), /\{name\}/);
  await toast('확인 문장');
  assert.equal((await admin()).meta.rev, rev, '저장되지 않았다');
  await shot('3-problem');
  await field('files.confirm').locator('.cl-reset').click();
  assert.equal(await field('files.confirm').locator('input').inputValue(), start.defaults.files.confirm);
  assert.equal(await page.locator('[data-save]').isDisabled(), true, '기본값으로 돌리면 바꾼 것이 없다');
  // 「되돌리기」: 저장하지 않은 것을 버린다
  await open('start'); await field('start.greetings').locator('input').first().fill('바꾼 인사');
  await page.getByRole('button', { name: '되돌리기', exact: true }).click();
  assert.equal(await field('start.greetings').locator('input').first().inputValue(), start.defaults.start.greetings[0]);
  pass('규칙에 맞지 않는 값은 저장되지 않고 그 칸에 이유가 뜬다 — 「기본값」 · 「되돌리기」로 돌린다');

  // ---- 다른 창이 먼저 저장했으면 덮어쓰지 않는다 · 「전체 기본값」
  const other = await context.request.put(base + '/admin/api/chat-logic', { data: { logic: (await admin()).logic, rev, confirmed: true } });
  assert.equal(other.status(), 200);
  await open('others', '답 문장'); await field('intents.others.text').locator('input').fill('덮어쓰려는 값');
  await save(); await toast('다른 창');
  await page.locator('.cl-page').waitFor();
  assert.equal((await others()).reply, '지금은 도와드릴 수 없어요.', '먼저 저장한 값이 남는다');
  await page.waitForFunction(() => document.querySelector('.cl-row[data-entry="others"][data-changed]'));
  await page.getByRole('button', { name: '전체 기본값', exact: true }).click();
  await page.locator('[data-reset-all]').click(); await toast('기본값으로');
  const back = await admin();
  assert.deepEqual(back.logic, back.defaults); assert.deepEqual(back.meta.changed, []);
  assert.equal((await others()).reply, start.defaults.intents.others.text); assert.equal((await appView()).recommend.on, true);
  assert.equal(await page.locator('.cl-row[data-changed]').count(), 0); assert.equal(await page.locator('.cl-row').count(), 10 + wider.length);
  pass('다른 창이 먼저 저장했으면 덮어쓰지 않고, 「전체 기본값」은 앱까지 기본값으로 돌린다');
  assert.deepEqual(errors, []);
  console.log(`${n}/${n} chat logic admin checks passed`);
} catch (error) {
  console.error(error);
  if (errors.length) console.error('page errors:', errors.slice(0, 5));
  process.exitCode = 1;
} finally {
  await browser.close();
}
