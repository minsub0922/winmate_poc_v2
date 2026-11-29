// 대화형 제안서 — 실제 서버 · 실제 모델로 도는 화면 여정(흉내 낸 API 없음).
//   서버: WINMATE_TEST_URL(기본 http://127.0.0.1:8788) — 빌드한 앱을 주는 실제 API 서버(로그인이 켜져 있으면 WINMATE_AUTH=off 로 띄운 검사용 서버).
//   모델: 서버 설정 그대로(.env — WINMATE_LLM_PROVIDER=openrouter · OPENROUTER_MODEL=qwen/… · WINMATE_DECISION=auto).
//
//   node app/tests/proposal-chat-live.mjs                  # 모든 여정(basic · sample · ask · rfp · deck · swap · pdf)
//   node app/tests/proposal-chat-live.mjs basic            # 고른 여정만
//   node app/tests/proposal-chat-live.mjs basic:brief      # 여정의 한 단계만(--profile 로 브라우저 저장소를 이어 쓴다 — 실행 시간이 제한된 환경)
//     단계: basic → brief(따로 이어지는 세 답 · DSS 「+」 팝업) · compose(목차 흐름 · 버블 자리 팝업 · 「장표 보기」) · open(장표 팝업 · Storyboard 탭 · 말로 열어 달라면 others)
//           sample → brief · use(미리 보기의 「선택」 → 「선택한 샘플 활용하기」 · 들이는 동안 끝난 버블) · finish
//           ask  → recommend(DSS 추천 질문 — 맞는 샘플 사례 안의 제품 · 솔루션을 @태그로) · others(지원하지 않는 말 → 정해진 문장 + 「기능 요청하기」)
//           rfp  → confirm(요구서 파일 → 「예」 → 요약 · DSS · 샘플) · detail(요약의 「상세」 — 읽은 내용 | 원본 파일)
//           deck → confirm(제안서 파일 → 「예」 → 백그라운드 복원 + 「어떻게 활용할까요?」) · content(「내용만 참고」 → 지식 베이스 → 요약 · DSS · 샘플)
//           swap → swap(추천 질문 「첨부한 제안서를 활용하되 제품을 @… 로 바꿔서」 — 복원한 장표를 원본 순서 그대로 · 제품 이름만 바꾼다)
//           pdf  → pages(PDF 제안서 — 쪽 그림으로 복원: 확인 → 「예」 → 「어떻게 활용할까요?」 → 「장표를 그대로 활용」. LibreOffice(soffice)로 PDF 를 만든다)
//   WINMATE_TEST_BROWSER=webkit  Safari 와 같은 엔진으로 돈다(기본 Chromium)   WINMATE_TEST_DECK=<파일.pptx>  swap 여정에 만든 덱 대신 이 파일을 올린다
//   --profile <폴더>  브라우저 저장소(제안서)를 둘 곳(기본: 실행마다 새 임시 폴더)   --wait <초>  구성 완료를 기다리는 시간(기본 900)
// 결과: app/tests/output/proposal-chat-live/report.json + 화면 사진.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'app/web/package.json'));
const base = (process.env.WINMATE_TEST_URL || 'http://127.0.0.1:8788').replace(/\/$/, '');
const out = path.join(root, 'app/tests/output/proposal-chat-live'); fs.mkdirSync(out, { recursive: true });
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : fallback; };
const profile = flag('profile', '') || fs.mkdtempSync(path.join(os.tmpdir(), 'winmate-chat-live-'));
const WAIT = Number(flag('wait', 900)) * 1000;
const wanted = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
const PLAN = { basic: ['brief', 'compose', 'open'], sample: ['brief', 'use', 'finish'], ask: ['recommend', 'others'], rfp: ['confirm', 'detail'], deck: ['confirm', 'content'], swap: ['swap'], pdf: ['pages'] };
const steps = (wanted.length ? wanted : Object.keys(PLAN)).flatMap((w) => { const [j, s] = w.split(':'); assert(PLAN[j], '여정: ' + Object.keys(PLAN).join(' · ')); return (s ? [s] : PLAN[j]).map((x) => [j, x]); });
const stateFile = path.join(profile, 'journeys.json');
const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
const reportFile = path.join(out, 'report.json');
const report = fs.existsSync(reportFile) && flag('profile', '') ? JSON.parse(fs.readFileSync(reportFile, 'utf8')) : { base, steps: [] };
delete report.failure;
const save = () => { fs.writeFileSync(stateFile, JSON.stringify(state, null, 1)); fs.writeFileSync(reportFile, JSON.stringify(report, null, 1) + '\n'); };

const BRIEF = {
  basic: 'B 버거가 전국 50개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려고 합니다. 본사에서 메뉴와 가격을 한 번에 바꾸고 싶어 하고, 드라이브스루 매장은 없습니다. 제안서를 만들어 주세요. ',
  sample: 'C 커피가 전국 120개 매장의 메뉴판을 디지털 메뉴보드로 전환하려고 합니다. 본사에서 콘텐츠를 일괄 배포하고 매장별 프로모션을 시간대에 맞춰 바꾸려 합니다. ',
};
const RFP = ['D호텔 객실 TV 교체 사업 제안요청서', '', '1. 사업 개요', 'D호텔은 2027년 3월 리노베이션에 맞춰 객실 300실의 노후 TV를 교체하고, 객실 TV의 채널과 환영 화면을 본사에서 원격으로 관리하려 합니다.', '',
  '2. 요구사항', '- 스탠다드 객실 240실은 55형, 스위트 객실 60실은 65형 호텔 TV', '- 객실 관리 시스템(PMS)과 연동해 체크인 고객 이름을 환영 화면에 표시', '- 설치는 층별로 나눠 6주 안에 완료', '- 로비 안내 사이니지 4대 포함', '',
  '3. 제안서 제출', '- 제출 기한: 2026년 12월 18일', '- 제안 범위: 제품 구성, 설치 일정, 유지보수 방안'].join('\n');
const rfpFile = () => ({ name: 'D호텔 제안요청서.txt', mimeType: 'text/plain', buffer: Buffer.from(RFP, 'utf8') });
async function deckFile(products = '스탠다드 객실 240실: 55형 호텔 TV. 스위트 객실 60실: 65형 호텔 TV. 로비 안내 사이니지 4대.') {
  const Pptx = require('pptxgenjs'); const deck = new Pptx();
  for (const [title, text] of [['D호텔 객실 TV 교체 제안', '삼성전자 B2B'], ['목차', '제안 개요 · 제품 구성 · 객실 관리 솔루션 · 도입 사례'],
    ['제안 개요', 'D호텔 300개 객실의 노후 TV를 삼성 호텔 TV로 교체하고, 객실 TV를 본사에서 원격으로 관리합니다. 2027년 3월 리노베이션 일정에 맞춰 단계적으로 설치합니다.'],
    ['제품 구성', products],
    ['객실 관리 솔루션', 'LYNK Cloud로 객실 TV의 채널 · 환영 화면 · 공지를 원격 관리합니다. 객실 관리 시스템과 연동해 체크인 고객 이름을 표시합니다.'],
    ['도입 사례', '국내 리조트 420실 객실 TV 교체 — 설치 6주, 객실 민원 감소.'], ['감사합니다', '']]) {
    const slide = deck.addSlide();
    slide.addText(title, { x: 0.5, y: 0.4, w: 9, h: 0.8, fontSize: 28, bold: true });
    if (text) slide.addText(text, { x: 0.5, y: 1.6, w: 9, h: 2.4, fontSize: 16 });
  }
  return { name: 'D호텔 객실 TV 교체 제안서.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', buffer: Buffer.from(await deck.write({ outputType: 'nodebuffer' })) };
}

const WEBKIT = process.env.WINMATE_TEST_BROWSER === 'webkit';
const GIVEN_DECK = process.env.WINMATE_TEST_DECK ? path.resolve(process.env.WINMATE_TEST_DECK) : '';
// WebKit 은 저장소를 이어 쓰는 실행(launchPersistentContext)이 이 환경에서 뜨지 않는다 — 실행마다 새 저장소로 돈다(--profile 로 단계를 잇지 못한다)
const context = WEBKIT ? await (await webkit.launch({ headless: true })).newContext({ viewport: { width: 1500, height: 1000 } })
  : await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1500, height: 1000 }, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const page = context.pages()[0] || await context.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const seen = { turns: [], samplePlan: [], samplePatch: [], deckPlan: [], recommend: [], knowledge: [], sessions: 0, jobs: [] };
// 대화 서버의 답을 그대로 지나가게 하면서 적어 둔다(어느 분기 · 어느 모델이 답했는지 — 화면에는 보이지 않는 값)
await context.route((url) => url.pathname.startsWith('/api/proposal-chat/'), async (route) => {
  const res = await route.fetch({ timeout: 0 }); const text = await res.text(); const pathname = new URL(route.request().url()).pathname; const name = pathname.split('/').pop();
  try {
    if (pathname.includes('/sessions')) { if (route.request().method() === 'POST' && name === 'sessions') seen.sessions += 1; }
    else if (name === 'turn') {
      const frames = text.split('\n').filter((l) => l.startsWith('data:')).map((l) => { try { return JSON.parse(l.slice(5)); } catch { return null; } }).filter(Boolean);
      const result = frames.find((f) => f.type === 'result') || (frames.length ? frames.at(-1) : JSON.parse(text));
      const sent = route.request().postDataJSON();
      seen.turns.push({ status: res.status(), intent: sent.intent, event: sent.event, session: !!sent.session, files: (sent.files || []).length, action: result.action, pending: result.pending && result.pending.kind, file_kind: result.file_kind, reply: result.reply, customer: result.customer, title: result.title, branch: result.branch, model: result.model, ...(result.type === 'error' || res.status() >= 400 ? { error: result } : {}) });
    } else {
      const body = JSON.parse(text); seen[{ 'sample-plan': 'samplePlan', 'sample-patch': 'samplePatch', recommend: 'recommend', 'deck-knowledge': 'knowledge' }[name] || 'deckPlan'].push({ status: res.status(), branch: body.branch, model: body.model, data: body.data, ...(name === 'sample-patch' ? { before: Object.fromEntries(route.request().postDataJSON().cells.map((c) => [c.i, c.text])) } : {}) });
    }
  } catch (error) { seen.turns.push({ status: res.status(), unread: String(error.message).slice(0, 120), name }); }
  await route.fulfill({ response: res, body: text });
});
page.on('request', (req) => { if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/jobs') { try { const body = req.postDataJSON(); seen.jobs.push({ kind: body.kind, step: body.step, template: body.template && body.template.id }); } catch { /* not JSON */ } } });
// 저장된 제안서(브라우저 보관본 — 앱은 바뀐 뒤 0.25초 안에 쓴다)
const proposal = async (id) => { await page.waitForTimeout(700); return page.evaluate((pid) => JSON.parse(localStorage.getItem('winmate.v2.proposals') || '[]').find((p) => p.id === pid) || null, id); };
const routeId = () => page.evaluate(() => (JSON.parse(localStorage.getItem('winmate.v2.ui') || '{}').route || {}).id || null);
const shot = (name) => page.screenshot({ path: path.join(out, name + '.png') });
const open = async (id) => { await page.goto(base + (id ? '/storyboard/' + id : '/')); await page.waitForFunction(() => document.querySelector('.app') && !document.querySelector('.boot'), null, { timeout: 60000 }); };
const startChat = async () => {
  await open();
  await page.locator('.sidebar').hover({ position: { x: 20, y: 20 } });
  await page.locator('.sb-new').click();
  await page.locator('[data-start-mode="chat"]').click();
  await page.mouse.move(1480, 500);
  await page.locator('.pc').waitFor();
  return routeId();
};
// 내용을 받은 뒤의 답 셋(요약 → 제품 · 솔루션 · 서비스 → 샘플 사례)이 다 놓이고 입력칸이 풀릴 때까지
const answersReady = () => page.waitForFunction(() => document.querySelector('.pc-msg.bot[data-card="summary"] .pc-overview') && document.querySelector('.pc-msg.bot[data-card="dss"]')
  && document.querySelectorAll('.pc-msg.bot[data-card="samples"] .pc-sample').length >= 1 && !document.querySelector('.pc[data-chat-blocked]') && !document.querySelector('[data-compose="basic"]').disabled, null, { timeout: Math.min(WAIT, 240000) });
// 구성이 끝남 — 「장표 보기」 답이 놓이고 입력칸이 풀린다
const composeDone = () => page.waitForFunction(() => document.querySelector('.pc-msg.bot[data-card="deck"] [data-open-deck]:not([disabled])') && !document.querySelector('.pc[data-chat-blocked]'), null, { timeout: WAIT, polling: 1000 });
const answerCards = () => page.locator('.pc-msg.bot[data-card]').evaluateAll((els) => els.map((e) => e.dataset.card).filter((c) => c !== 'examples'));
const cardFacts = () => page.evaluate(() => { const t = (s) => [...document.querySelectorAll(s)].map((e) => e.textContent.replace(/\s+/g, ' ').trim());
  return { overview: t('.pc-summary .pc-overview').at(-1) || '', points: t('.pc-summary .pc-req li'), industry: t('.pc-summary [data-industry]').at(-1) || '', chips: t('.pc-summary .pc-chip'),
    dss: [...document.querySelectorAll('.pc-msg.bot[data-card="dss"] .pc-item')].map((e) => e.dataset.item), dssText: t('[data-dss-text]').at(-1) || '', dssNames: t('.pc-msg.bot[data-card="dss"] .pc-item b'),
    samples: [...document.querySelectorAll('.pc-msg.bot[data-card="samples"] .pc-sample')].map((e) => e.dataset.sample), samplesText: t('[data-samples-text]').at(-1) || '',
    buttons: [...document.querySelectorAll('.pc-sample-go button')].map((e) => [e.textContent.trim(), e.disabled]) }; });
// 답이 이어지는 동안 · 구성하는 동안 화면에서 본 것(0.25초마다) — 입력칸이 잠겼는지, 장표를 볼 길이 있었는지, 진행 글
const watch = async () => {
  await page.evaluate(() => {
    window.__seen = { blocked: 0, free: 0, viewable: 0, notes: [], cards: [] };
    window.__watch = setInterval(() => {
      const w = window.__seen, pc = document.querySelector('.pc'); if (!pc) return;
      const busy = pc.hasAttribute('data-chat-blocked'); if (busy) w.blocked += 1; else w.free += 1;
      if (busy && document.querySelector('[data-open-deck]:not([disabled]), .board, .pc-view, [data-deck-slide]')) w.viewable += 1;
      const note = document.querySelector('.pc-msg.bot[data-typing] .pc-state')?.textContent || ''; if (note && w.notes.at(-1) !== note) w.notes.push(note);
      const cards = [...document.querySelectorAll('.pc-msg.bot[data-card]')].map((e) => e.dataset.card).filter((c) => c !== 'examples').join('>'); if (w.cards.at(-1) !== cards) w.cards.push(cards);
    }, 250);
  });
};
const watched = () => page.evaluate(() => { clearInterval(window.__watch); return window.__seen; });
const partsOf = (p) => p.parts.filter((s) => !s.deck);
// 지원하지 않는 말 → others: 정해진 문장과 「기능 요청하기」 버튼 하나
const othersTurn = async (said) => {
  const before = await page.locator('.pc-msg.bot[data-card="others"]').count();
  await page.locator('#pc-ed').click(); await page.locator('#pc-ed').fill(said); await page.locator('.pc-send').click();
  await page.waitForFunction((n) => document.querySelectorAll('.pc-msg.bot[data-card="others"]').length > n, before, { timeout: 120000 });
  await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
  const card = page.locator('.pc-msg.bot[data-card="others"]').last(); const turn = seen.turns.at(-1);
  assert.equal(turn.action, 'others', '지원하지 않는 말: ' + JSON.stringify(turn));
  assert.equal((await card.locator('.pc-b').innerText()).trim(), '현재는 처리할 수 없습니다. 개발자에게 요청하세요.');
  assert.deepEqual(await card.locator('button').evaluateAll((els) => els.map((e) => e.textContent.trim())), ['기능 요청하기']);
  return turn;
};
const record = (journey, step, t0, facts) => { report.steps = report.steps.filter((s) => !(s.journey === journey && s.step === step)); report.steps.push({ journey, step, seconds: Math.round((Date.now() - t0) / 100) / 10, ...facts }); save(); console.log('PASS', journey + ':' + step, JSON.stringify(facts).slice(0, 900)); };
const shortReplies = (p) => { for (const m of p.chat.msgs.filter((x) => x.role === 'assistant' && x.text)) assert(m.text.length <= 160, '답은 짧아야 한다: ' + m.text); };

const run = {
  // ---------------------------------------------------------------- 내용 입력 → 따로 이어지는 세 답
  async brief(journey) {
    const t0 = Date.now(); const id = await startChat(); state[journey] = { id }; save();
    const greeting = await page.locator('.pc-msg.bot').first().innerText();
    await page.locator('#pc-ed').click(); await page.locator('#pc-ed').fill(BRIEF[journey]);
    if (journey === 'basic') { await page.locator('#pc-ed').pressSequentially('@QM65'); await page.locator('.mmenu .mopt').first().waitFor(); await page.keyboard.press('Enter'); }
    await watch();
    await page.locator('.pc-send').click();
    await answersReady();
    const saw = await watched();
    const p = await proposal(id); const turn = seen.turns.at(-1); const card = await cardFacts();
    // 답은 하나씩 따로 이어지고(요약 → 제품 · 솔루션 · 서비스 → 샘플 사례), 그동안 입력칸은 잠긴다
    assert.deepEqual(await answerCards(), ['summary', 'dss', 'samples']);
    assert(saw.blocked > 0, '답이 이어지는 동안 입력칸이 잠긴다: ' + JSON.stringify(saw));
    assert(saw.cards.includes('summary') && saw.cards.includes('summary>dss'), '답이 하나씩 놓인다: ' + JSON.stringify(saw.cards));
    assert(turn && turn.status === 200 && ['brief', 'revise'].includes(turn.action), '턴 처리: ' + JSON.stringify(turn));
    assert(turn.reply && turn.reply.length <= 160); shortReplies(p);
    assert(p.req.free.some((s) => (s.t || '').includes(BRIEF[journey].slice(0, 12))), '입력이 요구사항으로 저장된다');
    assert.equal(p.requirementSummary.status, 'ready'); assert(card.overview.length > 10); assert(card.industry, '업종이 보인다');
    assert.equal(card.samples.length, 2, '샘플 버티컬 시나리오 2개'); assert.equal(p.chat.samples.items.length, 2);
    assert.equal(card.dssText, 'DSS 결과입니다.'); assert.equal(card.samplesText, '활용할 만한 샘플입니다.');
    assert.deepEqual(card.buttons, [['선택한 샘플 활용하기', true], ['활용하지 않기', false]], '고르기 전에는 「선택한 샘플 활용하기」가 꺼져 있다');
    if (journey === 'basic') assert(p.ctx.products.length >= 1 && card.dss.some((r) => r.startsWith('product:')), '@태그한 제품이 매칭에 연결된다');
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(1500);
    await shot(journey + '-1-answers');
    if (journey === 'basic') { // DSS 「+」 → 바꾸는 팝업(열어 보기만 한다)
      await page.locator('[data-dss-edit]').click();
      const dssPopup = page.locator('.modal.pc-dss-modal'); await dssPopup.waitFor();
      await dssPopup.locator('.ex-row, .ex-tile').first().waitFor();
      await page.waitForTimeout(1500); await shot(journey + '-1-dss-popup');
      await dssPopup.locator('[data-dss-done]').click(); await dssPopup.waitFor({ state: 'detached' });
    }
    record(journey, 'brief', t0, { greeting: greeting.slice(0, 60), turn, customer: p.customer, title: p.title, industry: card.industry, overview: card.overview, points: card.points, dss: card.dss, progress: saw,
      dssNames: card.dssNames, samples: p.chat.samples.items.map((x) => x.id), requirementSummaryModel: p.requirementSummary.result?.llm?.model || '' });
  },
  // ---------------------------------------------------------------- 샘플 없이 → 기본 제안 자동 구성(Storyboard 와 같은 작업)
  async compose(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id, '먼저 ' + journey + ':' + PLAN[journey][0]);
    await open(id); await page.locator('.pc').waitFor(); await answersReady();
    const label = (await page.locator('[data-compose="basic"]').last().innerText()).trim();
    await watch();
    await page.locator('[data-compose="basic"]').last().click();
    const flowCard = page.locator('.pc-compose').last(); await flowCard.waitFor();
    // 구성하는 동안: 목차 흐름만 보이고, 끝난 목차의 버블을 누르면 그 자리에 그 목차의 장이 뜬다(장에 마우스를 올리면 상세 hover)
    const firstDone = flowCard.locator('.tocmf-i[data-state="done"] button.node').first();
    await firstDone.waitFor({ timeout: WAIT });
    const midway = { blocked: await page.locator('.pc').getAttribute('data-chat-blocked') !== null, states: await flowCard.locator('.tocmf-i').evaluateAll((els) => els.map((e) => e.dataset.state)),
      children: await flowCard.evaluate((el) => [...el.children].map((c) => c.className.split(' ')[0])), text: (await flowCard.innerText()).replace(/\s+/g, ' ').trim() };
    await firstDone.click();
    const pop = page.locator('.pc-pop'); await pop.waitFor();
    await pop.locator('.pc-pop-sheet .slide').first().waitFor();
    const popSheets = await pop.locator('.pc-pop-sheet').count();
    await pop.locator('.pc-pop-sheet').first().hover();
    await page.locator('.hovercard .slide').waitFor();
    await page.waitForTimeout(1200); await shot(journey + '-2-part-sheets');
    await page.mouse.move(1480, 980); await page.keyboard.press('Escape'); await pop.waitFor({ state: 'detached' });
    await composeDone();
    const saw = await watched();
    assert.equal(saw.viewable, 0, '구성하는 동안에는 장표 · Storyboard 를 볼 길이 없다');
    assert(saw.blocked > 0, '구성하는 동안 입력칸이 잠긴다');
    assert.deepEqual(midway.children, ['lyt-card'], '구성 답에는 목차 흐름만 있다');
    assert.equal((await page.locator('.pc-msg.bot[data-card="deck"] .pc-b-w').innerText()).trim(), '장표 보기');
    const p = await proposal(id); const parts = partsOf(p); shortReplies(p);
    const job = seen.jobs.filter((j) => j.kind === 'compose').at(-1);
    assert(job && job.step === 'auto', 'Storyboard 자동 구성과 같은 작업(compose · auto): ' + JSON.stringify(seen.jobs));
    assert.equal(p.chat.plan.kind, 'basic'); assert(String(p.layoutPlan?.tpl || '').startsWith('basic'), '기본 제안 구성: ' + p.layoutPlan?.tpl);
    assert.equal(p.stage, 'story'); assert(parts.length >= 4);
    const empty = parts.filter((s) => !(s.layouts || []).length).map((s) => s.name);
    const state2 = await page.locator('.pc-compose').last().getAttribute('data-compose-state');
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(800);
    await shot(journey + '-2-composed');
    record(journey, 'compose', t0, { button: label, template: p.layoutPlan.tpl, job, state: state2, midway, popSheets, cards: await answerCards(), parts: parts.map((s) => ({ name: s.name, toc: s.agent?.toc, sheets: (s.layouts || []).length, status: p.layoutPlan.parts?.[s.id] })),
      sheets: parts.reduce((a, s) => a + (s.layouts || []).length, 0), emptyParts: empty, planStatus: p.layoutPlan.status, title: p.title, customer: p.customer, deck: p.chat.deck ? { parts: p.chat.deck.parts, base: p.chat.deck.base, drop: p.chat.deck.drop } : undefined });
    assert.equal(empty.length, 0, '장이 없는 목차: ' + empty.join(', '));
  },
  // ---------------------------------------------------------------- 「장표 보기」 · 대화로 열기 → 장표 팝업(PPT 슬라이드 | Storyboard 탭)
  async open(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id);
    await open(id); await page.locator('.pc').waitFor(); await composeDone();
    assert.equal(await page.locator('.pc-view, [data-chat-view], .board').count(), 0, '대화 화면에는 Storyboard 로 넘어가는 전환이 없다');
    // 「장표 보기」 버튼 → 팝업(위의 탭으로 Storyboard 를 본다)
    await page.locator('[data-open-deck]').last().click();
    const popup = page.locator('.modal.pdk'); await popup.waitFor();
    await popup.locator('.sbs-sheet .slide').waitFor();
    assert.equal(await popup.locator('[data-deck-edit]').count(), 0);
    const slides = await popup.locator('.sbs-th').count();
    await shot(journey + '-3-ppt-popup');
    await popup.locator('[data-deck-tab="story"]').click(); await popup.locator('.board .col').first().waitFor();
    const bubbles = await popup.locator('.board .col').count();
    await shot(journey + '-3-storyboard-tab');
    await page.keyboard.press('Escape'); await popup.waitFor({ state: 'detached' });
    // 만든 제안서를 열어 달라는 말은 지원하는 intent 가 아니다 → others(정해진 문장 + 「기능 요청하기」), 아무것도 열리지 않는다
    const turn = await othersTurn('만든 제안서를 열어 줘');
    assert.equal(await popup.count(), 0);
    record(journey, 'open', t0, { turn, slides, storyboardBubbles: bubbles });
  },
  // ---------------------------------------------------------------- 샘플 활용 — 카드 → 미리 보기의 「선택」 → 「선택한 샘플 활용하기」
  async use(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id);
    await open(id); await page.locator('.pc').waitFor(); await answersReady();
    const before = await proposal(id);
    const card = page.locator('.pc-msg.bot[data-card="samples"] .pc-sample').first();
    const sid = await card.getAttribute('data-sample');
    await card.click();
    const preview = page.locator('.modal.sbv'); await preview.waitFor();
    assert.equal((await preview.locator('[data-use-sample]').innerText()).trim(), '선택');
    await page.waitForTimeout(1200); await shot(journey + '-2-sample-preview');
    // 「선택」 → 팝업이 닫히고 그 샘플이 골라진다 → 「선택한 샘플 활용하기」가 켜진다
    await preview.locator('[data-use-sample]').click(); await preview.waitFor({ state: 'detached' });
    assert.equal(await page.locator('.pc-compose').count(), 0, '고르기만 한다');
    assert(await card.evaluate((e) => e.classList.contains('on'))); assert(await page.locator('[data-use-picked]').isEnabled());
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(600); await shot(journey + '-2-sample-picked');
    await watch();
    await page.locator('[data-use-picked]').click();
    await page.locator('.pc-compose').last().waitFor();
    // 들이는 동안: 끝난 목차의 버블은 그때부터 눌러 볼 수 있다(제안서에 놓이기 전) — 보이는 대로 하나 눌러 본다
    let early = null;
    for (let i = 0; i < 400; i++) {
      if (await page.evaluate((pid) => { const p = JSON.parse(localStorage.getItem('winmate.v2.proposals') || '[]').find((x) => x.id === pid); return !!(p && p.sampleUse); }, id)) break;
      const done = page.locator('.pc-compose .tocmf-i[data-state="done"] button.node');
      if (!early && await done.count() && await page.locator('.pc-compose .tocmf-i[data-state="running"]').count()) {
        await done.first().click();
        const pop = page.locator('.pc-pop');
        if (await pop.count()) { await pop.locator('.pc-pop-sheet .slide').first().waitFor({ timeout: 15000 }).catch(() => {}); early = { sheets: await pop.locator('.pc-pop-sheet').count(), running: await page.locator('.pc-compose .tocmf-i[data-state="running"]').count() }; await page.waitForTimeout(700); await shot(journey + '-2-early-bubble'); await page.keyboard.press('Escape'); }
      }
      await page.waitForTimeout(300);
    }
    await page.waitForFunction((pid) => { const p = JSON.parse(localStorage.getItem('winmate.v2.proposals') || '[]').find((x) => x.id === pid); return p && p.sampleUse; }, id, { timeout: Math.min(WAIT, 240000), polling: 1000 });
    await composeDone();
    const saw = await watched();
    assert.equal(saw.viewable, 0, '샘플을 들이는 동안에는 장표를 볼 길이 없다'); assert(saw.blocked > 0);
    const p = await proposal(id); shortReplies(p);
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(800);
    await shot(journey + '-2-sample-used');
    const plan = seen.samplePlan.at(-1);
    assert.equal(p.scenario, sid); assert.equal(p.sampleUse.scenario, sid); assert.equal(p.customer, before.customer);
    assert(before.ctx.products.every((x) => p.ctx.products.includes(x) || p.sampleUse.swaps.some((w) => w.to === x)), '사용자의 제품은 남는다');
    const sheets = p.parts.flatMap((s) => s.layouts || []);
    assert.deepEqual(await page.locator('.pc-compose').last().evaluate((el) => [...el.children].map((c) => c.className.split(' ')[0])), ['lyt-card'], '구성 답에는 목차 흐름만 있다');
    record(journey, 'use', t0, { sample: sid, early, plan: plan ? { branch: plan.branch, model: plan.model, update: (plan.data?.update || []).length } : null, progress: saw,
      total: p.sampleUse.total, renamed: p.sampleUse.renamed, swaps: p.sampleUse.swaps, added: p.sampleUse.added, patched: p.sampleUse.patched.length, dropped: p.sampleUse.dropped, failed: p.sampleUse.failed,
      kept: sheets.filter((x) => x.adaptation?.origin === 'sample').length, products: p.ctx.products, title: p.title, cards: await answerCards() });
  },
  // ---------------------------------------------------------------- 다시 열어도 그대로: 모든 장이 완료 상태이고 「장표 보기」로 본다
  async finish(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id);
    await open(id); await page.locator('.pc-compose').last().waitFor(); await composeDone();
    const p = await proposal(id); const sheets = p.parts.flatMap((s) => s.layouts || []);
    const texts = JSON.stringify(sheets.map((x) => x.ov?.t || {}));
    // 끝난 목차의 버블 → 그 자리의 팝업
    const last = page.locator('.pc-compose').last().locator('.tocmf-i[data-state="done"] button.node').last();
    await last.click(); await page.locator('.pc-pop .pc-pop-sheet .slide').first().waitFor();
    const popSheets = await page.locator('.pc-pop .pc-pop-sheet').count();
    await page.waitForTimeout(1000); await shot(journey + '-3-part-sheets');
    await page.keyboard.press('Escape'); await page.locator('.pc-pop').waitFor({ state: 'detached' });
    await page.locator('[data-open-deck]').last().click();
    const popup = page.locator('.modal.pdk'); await popup.waitFor(); await popup.locator('.sbs-sheet .slide').waitFor();
    const slides = await popup.locator('.sbs-th').count();
    await page.waitForTimeout(1500); await shot(journey + '-3-deck-popup');
    await page.keyboard.press('Escape'); await popup.waitFor({ state: 'detached' });
    record(journey, 'finish', t0, { total: sheets.length, slides, popSheets, kept: sheets.filter((x) => x.adaptation?.origin === 'sample').length, notDone: sheets.filter((x) => x.status !== 'done').map((x) => x.f),
      customer: p.customer, customerShown: p.customer ? texts.includes(p.customer) : null, sampleCustomerLeft: (texts.match(/A 커피/g) || []).length });
    assert(p.customer && texts.includes(p.customer), '고객사 이름이 장에 들어간다');
    assert.equal(sheets.filter((x) => x.status !== 'done').length, 0, '모든 장이 완료 상태로 들어온다');
  },
  // ---------------------------------------------------------------- DSS 추천 질문 — 맞는 샘플 사례를 먼저 찾고 그 안의 제품 · 솔루션을 @태그로 알려 준다
  async recommend(journey) {
    const t0 = Date.now(); const id = await startChat(); state[journey] = { id }; save();
    const ask = '호텔 로비에는 어떤 제품이 좋을까요?';
    await page.locator('#pc-ed').click(); await page.locator('#pc-ed').fill(ask); await page.locator('.pc-send').click();
    const card = page.locator('.pc-msg.bot[data-card="recommend"]').last(); await card.waitFor({ timeout: 180000 });
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 180000 });
    const turn = seen.turns.at(-1); const rec = seen.recommend.at(-1); const p = await proposal(id); shortReplies(p);
    assert.equal(turn.action, 'recommend', '추천 질문으로 읽는다: ' + JSON.stringify(turn));
    const picks = await card.locator('[data-pick]').evaluateAll((els) => els.map((e) => ({ ref: e.dataset.pick, tag: ((e.querySelector('.mention') || {}).textContent || '').replace(/^[^@]*/, ''), why: e.querySelector(':scope > span:last-child').textContent })));
    const samples = await card.locator('.pc-sample').evaluateAll((els) => els.map((e) => e.dataset.sample));
    assert(picks.length >= 1 && picks.every((x) => /^(product|solution|subscription):/.test(x.ref) && x.tag.startsWith('@') && x.why), '고른 것마다 @태그와 이유가 있다: ' + JSON.stringify(picks));
    assert(samples.length >= 1 && samples.length <= 2, '맞는 샘플 사례는 최대 두 개: ' + JSON.stringify(samples));
    assert(rec && rec.status === 200, '추천 작업: ' + JSON.stringify(rec && rec.status));
    assert.deepEqual(p.req.free, [], '알려 주기만 한다 — 요구사항으로 넣지 않는다'); assert.equal(p.ctx.products.length + p.ctx.solutions.length, 0); assert.equal(p.chat.stage, 'intake');
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(1500); await shot(journey + '-1-recommend');
    record(journey, 'recommend', t0, { ask, turn, reply: (await card.locator('.pc-b').first().innerText()).trim(), picks, samples, model: rec.model, branch: rec.branch });
  },
  // ---------------------------------------------------------------- 지원하지 않는 말 → 정해진 문장 + 「기능 요청하기」(「사용자님의 목소리」 창에 그 말이 채워진다 — 보내지는 않는다)
  async others(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id, '먼저 ' + journey + ':' + PLAN[journey][0]);
    await open(id); await page.locator('.pc').waitFor();
    const said = '오늘 서울 날씨 알려 줘';
    const turn = await othersTurn(said);
    await page.locator('.pc-msg.bot[data-card="others"]').last().locator('[data-feature-request]').click();
    const voice = page.locator('#customer-voice-popup'); await voice.waitFor();
    assert.equal(await voice.locator('textarea').inputValue(), '[기능 요청] ' + said);
    await page.waitForTimeout(600); await shot(journey + '-2-others');
    await page.keyboard.press('Escape');
    record(journey, 'others', t0, { said, turn });
  },
  // ---------------------------------------------------------------- 파일만 올림 → 요구서인지 제안서인지 확인(「예」) → 요구서: 요구사항으로 / 제안서: 읽고 백그라운드 복원 + 「어떻게 활용할까요?」
  async confirm(journey) {
    const t0 = Date.now(); const id = await startChat(); state[journey] = { id }; save();
    const kind = journey === 'rfp' ? 'requirements' : 'proposal'; const file = journey === 'rfp' ? rfpFile() : await deckFile();
    await page.locator('.pc-foot input[type=file]').setInputFiles(file);
    await page.locator('.pc-files.pick .pc-file').waitFor();
    await page.locator('.pc-send').click();
    const card = page.locator('.pc-msg.bot[data-card="file-confirm"]'); await card.waitFor({ timeout: 120000 });
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    const asked = seen.turns.at(-1); const waiting = await proposal(id);
    assert.equal(asked.action, 'confirm_file', '첨부한 파일은 종류를 확인받는다: ' + JSON.stringify(asked)); assert.equal(asked.file_kind, kind, '파일 종류: ' + JSON.stringify(asked));
    assert.equal((await card.locator('.pc-b').innerText()).trim(), `첨부하신 「${file.name}」 파일은 ${kind === 'requirements' ? '요구서' : '제안서'}로 보여요. ${kind === 'requirements' ? '요구서' : '제안서'}가 맞나요?`);
    assert.deepEqual(await card.locator('button').evaluateAll((els) => els.map((e) => e.textContent.trim())), ['예'], '버튼은 「예」 하나다');
    assert.deepEqual(waiting.req.free, [], '확인받기 전에는 요구사항에 넣지 않는다'); assert.equal(waiting.chat.pending.kind, 'file'); assert(waiting.chat.session, '대화는 서버 세션으로 이어진다');
    await shot(journey + '-1-confirm');
    await card.locator('[data-file-yes]').click();
    if (journey === 'rfp') {
      await answersReady();
      const p = await proposal(id); const yes = seen.turns.at(-1); shortReplies(p);
      assert.equal(yes.action, 'file_yes'); assert(yes.session, '「예」는 물어 둔 맥락(서버 세션)에서 읽힌다');
      assert(p.req.free.map((x) => x.t || '').join('').includes('객실 300실의 노후 TV'), '요구서의 내용이 요구사항에 들어간다');
      assert.equal(p.req.files.length, 1); assert(p.req.files[0].blob, '올린 원본을 보관한다');
      assert.deepEqual(await answerCards(), ['file-confirm', 'summary', 'dss', 'samples']);
      assert.equal(await page.locator('.pc-msg.me').count(), 1, '「예」는 말로 남기지 않는다');
      await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(1500); await shot(journey + '-1-answers');
      record(journey, 'confirm', t0, { asked, yes, customer: p.customer, title: p.title, card: await cardFacts() });
      return;
    }
    // 제안서: 다 읽으면 어떻게 쓸지 묻는다(쓰임 둘) — 복원은 그 뒤에서 돌고, 끝나면 데이터로만 보관된다
    const use = page.locator('.pc-msg.bot[data-card="deck-use"]'); await use.waitFor({ timeout: 180000 });
    const yes = seen.turns.at(-2), loaded = seen.turns.at(-1);
    assert.equal(yes.action, 'file_yes'); assert.equal(loaded.event, 'deck_loaded'); assert.equal(loaded.action, 'ask_deck_use', '쓰임을 말하지 않았으면 묻는다: ' + JSON.stringify(loaded));
    assert.equal((await use.locator('.pc-b').innerText()).trim(), '제안서를 불러왔어요. 어떻게 활용할까요?');
    assert.deepEqual(await use.locator('.pc-follow-q').evaluateAll((els) => els.map((e) => e.dataset.example)), ['use_deck', 'use_content']);
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    let p = await proposal(id);
    for (let i = 0; i < 300 && ((p.chat.deck || {}).restore || {}).status !== 'done'; i++) { await page.waitForTimeout(500); p = await proposal(id); }
    assert.equal(p.chat.deck.restore.status, 'done', '복원이 끝난다: ' + JSON.stringify(p.chat.deck.restore)); assert.equal(p.parts.length, 0, '복원본은 데이터로만 보관한다(제안서에 놓지 않는다)');
    assert.equal(p.chat.deck.slides, 7); assert.equal(p.chat.pending.kind, 'deck_use');
    await shot(journey + '-1-deck-use');
    record(journey, 'confirm', t0, { asked, yes, loaded, deck: p.chat.deck, customer: p.customer, title: p.title });
  },
  // ---------------------------------------------------------------- 요약의 「상세」 — 읽은 내용 | 원본 파일
  async detail(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id, '먼저 ' + journey + ':confirm');
    await open(id); await page.locator('.pc').waitFor(); await answersReady();
    await page.locator('[data-source-detail]').last().click();
    const src = page.locator('.modal.pc-src-modal'); await src.waitFor();
    assert.deepEqual(await src.locator('[data-src-tab]').evaluateAll((els) => els.map((e) => e.textContent)), ['읽은 내용', '원본 파일']);
    const parsed = await src.locator('[data-src-panel="text"] pre').innerText();
    assert(parsed.includes('객실 300실의 노후 TV') && parsed.includes('제출 기한'), '파일에서 읽은 글이 보인다');
    await page.waitForTimeout(500); await shot(journey + '-2-detail-text');
    await src.locator('[data-src-tab="file"]').click();
    await src.locator('[data-src-download]').waitFor({ timeout: 60000 });
    const download = await src.locator('[data-src-download]').getAttribute('download');
    const raw = await src.locator('.pc-src-raw pre').innerText();
    assert.equal(download, 'D호텔 제안요청서.txt'); assert(raw.startsWith('D호텔 객실 TV 교체 사업 제안요청서'), '서버에 보관한 원본이 그대로 보인다');
    await page.waitForTimeout(500); await shot(journey + '-2-detail-file');
    await page.keyboard.press('Escape'); await src.waitFor({ state: 'detached' });
    record(journey, 'detail', t0, { parsedChars: parsed.length, download, rawChars: raw.length });
  },
  // ---------------------------------------------------------------- 「내용만 참고」 — 복원은 두고 장마다의 글에서 지식 베이스를 뽑아 요구사항으로 만든다
  async content(journey) {
    const t0 = Date.now(); const id = state[journey]?.id; assert(id, '먼저 ' + journey + ':confirm');
    await open(id); await page.locator('.pc').waitFor();
    const use = page.locator('.pc-msg.bot[data-card="deck-use"]'); await use.waitFor({ timeout: 60000 });
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    await use.locator('.pc-follow-q[data-example="use_content"]').click();
    const said = (await page.locator('#pc-ed').innerText()).trim();
    await page.locator('.pc-send').click();
    await answersReady();
    const p = await proposal(id); const turn = seen.turns.at(-1); const know = seen.knowledge.at(-1); shortReplies(p);
    assert.equal(turn.action, 'use_content', '「내용만 참고」로 읽는다: ' + JSON.stringify(turn));
    assert(know && know.status === 200, '지식 베이스 작업: ' + JSON.stringify(know && know.status));
    assert.equal(p.chat.deck.use, 'content'); assert(p.chat.deck.kb.sections.length >= 2, '지식 베이스: ' + JSON.stringify(p.chat.deck.kb.sections.map((x) => x.key)));
    const text = p.req.free.map((x) => x.t || '').join('');
    assert(/## /.test(text) && /\[\d+쪽\]/.test(text), '지식은 갈래별로 「[n쪽] 제목 + 사실」로 요구사항에 들어간다: ' + text.slice(0, 200));
    assert.equal(p.parts.length, 0, '복원한 장표는 쓰지 않는다');
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(1500); await shot(journey + '-2-content');
    record(journey, 'content', t0, { said, turn, knowledge: { model: know.model, branch: know.branch, sections: p.chat.deck.kb.sections.map((x) => [x.key, x.entries.length]), items: p.chat.deck.kb.items, facts: p.chat.deck.kb.sections.flatMap((x) => x.entries.flatMap((e) => e.facts)).slice(0, 12) },
      customer: p.customer, title: p.title, card: await cardFacts() });
  },
  // ---------------------------------------------------------------- 추천 질문 「첨부한 제안서를 활용하되 제품을 @… 로 바꿔서 만들어 주세요」 — 복원한 장표를 원본 순서 그대로, 제품 이름만 바꾼다
  async swap(journey) {
    const t0 = Date.now(); const id = await startChat(); state[journey] = { id }; save();
    const follow = await page.locator('.pc-follow-q').evaluateAll((els) => els.map((e) => [e.dataset.example, e.innerText.replace(/\s+/g, ' ').trim()]));
    assert.deepEqual(follow.map((x) => x[0]), ['brief', 'rfp', 'deck']);
    await page.waitForTimeout(800); await shot(journey + '-0-followups');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.pc-follow-q[data-example="deck"]').click()]);
    const want = (await page.locator('#pc-ed .mention[data-ref]').getAttribute('data-ref')).split(':')[1];
    // 원본에 같은 품목의 다른 제품(모델 코드)을 적어 둔다 — 개발 서버(소스 모듈을 주는 서버)에서만 고를 수 있다. 아니면 모델 코드 없이 돈다(바꿀 이름이 없다)
    const other = GIVEN_DECK ? null : await page.evaluate(async (wantId) => {
      try {
        const { productKinds } = await import('/src/services/proposal-chat/sample-adapt.js'); const { ACTIVE_PRODUCTS, P } = await import('/src/services/catalog.js');
        const kinds = productKinds(wantId); const hit = ACTIVE_PRODUCTS.find((x) => x.id !== wantId && x.model && productKinds(x.id).some((k) => kinds.includes(k)));
        return hit ? { id: hit.id, model: hit.model, wantModel: P[wantId].model } : null;
      } catch { return null; }
    }, want);
    // 받은 파일을 올릴 때는 그 파일의 장 수만큼 놓여야 한다
    const given = GIVEN_DECK ? Object.keys((await require('jszip').loadAsync(fs.readFileSync(GIVEN_DECK))).files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).length : 0;
    await chooser.setFiles(GIVEN_DECK || await deckFile(other ? `스탠다드 객실 240실에 ${other.model} 을 놓습니다. 로비 안내 사이니지 4대.` : undefined));
    await page.locator('.pc-files.pick .pc-file').waitFor();
    await page.locator('.pc-send').click();
    const card = page.locator('.pc-msg.bot[data-card="file-confirm"]'); await card.waitFor({ timeout: 120000 });
    const asked = seen.turns.at(-1);
    assert.equal(asked.action, 'confirm_file'); assert.equal(asked.file_kind, 'proposal', '제안서로 가린다: ' + JSON.stringify(asked));
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    await watch();
    await card.locator('[data-file-yes]').click();
    await composeDone();
    const saw = await watched();
    const p = await proposal(id); const used = seen.turns.at(-1); shortReplies(p);
    assert.equal(used.event, 'deck_loaded'); assert.equal(used.action, 'use_deck', '처음에 말한 쓰임을 다시 묻지 않는다: ' + JSON.stringify(used));
    assert.equal(await page.locator('.pc-msg.bot[data-card="deck-use"]').count(), 0); assert(saw.blocked > 0 && saw.viewable === 0, '복원하는 동안 입력칸은 잠기고 장표는 볼 수 없다');
    assert.equal(p.chat.plan.kind, 'restore'); assert.equal(p.chat.deck.use, 'deck'); assert.equal(p.stage, 'story');
    const sheets = p.parts.flatMap((x) => x.layouts || []);
    assert.equal(sheets.length, given || 7, '원본의 모든 장이 놓인다'); assert(sheets.every((x) => /^L_MY_DK/.test(x.f) && x.status === 'done'), '모든 장은 복원한 레이아웃이다');
    assert(p.ctx.products.includes(want), '태그한 제품이 DSS 에 있다: ' + JSON.stringify(p.ctx.products));
    const cells = sheets.flatMap((x) => Object.values((x.ov && x.ov.t) || {}));
    if (other) assert(cells.some((t) => t.includes(other.wantModel)) && !cells.some((t) => t.includes(other.model)), '같은 품목 제품의 모델 코드가 태그한 제품으로 바뀐다: ' + JSON.stringify(p.chat.deck.swaps));
    assert.deepEqual(await answerCards(), ['file-confirm', 'compose', 'deck'], '요약 · DSS · 샘플 답 없이 구성 답과 「장표 보기」만 있다');
    await page.locator('.pc-list').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await page.waitForTimeout(800); await shot(journey + '-1-restored-chat');
    await page.locator('[data-open-deck]').last().click();
    const popup = page.locator('.modal.pdk'); await popup.waitFor(); await popup.locator('.sbs-sheet .slide [data-my="pptx"]').waitFor({ timeout: 60000 });
    const slides = await popup.locator('.sbs-th').count();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(1200); await shot(journey + '-1-restored-deck');
    record(journey, 'swap', t0, { browser: WEBKIT ? 'webkit' : 'chromium', deck: GIVEN_DECK ? path.basename(GIVEN_DECK) : '', sheets: sheets.length, readSlides: p.chat.deck.slides, follow, asked, used, want, other, swaps: p.chat.deck.swaps || [], swapped: cells, slides, parts: p.parts.map((x) => [x.name, x.agent && x.agent.toc, (x.layouts || []).length]), products: p.ctx.products, solutions: p.ctx.solutions, title: p.title, customer: p.customer });
  },
  // ---------------------------------------------------------------- PDF 제안서 — 쪽 그림으로 복원한다: 확인 → 「예」 → 「어떻게 활용할까요?」 → 「장표를 그대로 활용」
  async pages(journey) {
    const t0 = Date.now(); const id = await startChat(); state[journey] = { id }; save();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'winmate-pdf-deck-')); const source = path.join(dir, 'deck.pptx');
    fs.writeFileSync(source, (await deckFile()).buffer);
    execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', dir, source], { stdio: 'ignore', timeout: 240000 });
    const file = { name: 'D호텔 객실 TV 교체 제안서.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(path.join(dir, 'deck.pdf')) };
    await page.locator('.pc-foot input[type=file]').setInputFiles(file);
    await page.locator('.pc-files.pick .pc-file').waitFor();
    await page.locator('.pc-send').click();
    const card = page.locator('.pc-msg.bot[data-card="file-confirm"]'); await card.waitFor({ timeout: 120000 });
    const asked = seen.turns.at(-1);
    assert.equal(asked.action, 'confirm_file'); assert.equal(asked.file_kind, 'proposal', 'PDF 제안서도 제안서로 가린다: ' + JSON.stringify(asked));
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    await card.locator('[data-file-yes]').click();
    const use = page.locator('.pc-msg.bot[data-card="deck-use"]'); await use.waitFor({ timeout: 180000 });
    await page.locator('.pc:not([data-chat-blocked])').waitFor({ timeout: 120000 });
    await use.locator('.pc-follow-q[data-example="use_deck"]').click();
    const said = (await page.locator('#pc-ed').innerText()).trim();
    await page.locator('.pc-send').click();
    await composeDone();
    const p = await proposal(id); const used = seen.turns.at(-1); shortReplies(p);
    assert.equal(used.action, 'use_deck', '「장표를 그대로 활용」으로 읽는다: ' + JSON.stringify(used));
    assert.equal(p.chat.plan.kind, 'restore'); assert.equal(p.chat.deck.use, 'deck'); assert.equal(p.chat.deck.restore.status, 'done');
    const sheets = p.parts.flatMap((x) => x.layouts || []);
    assert.equal(sheets.length, 7, '원본의 모든 쪽이 놓인다: ' + sheets.length); assert(sheets.every((x) => /^L_MY_DK/.test(x.f) && x.status === 'done'));
    await page.locator('[data-open-deck]').last().click();
    const popup = page.locator('.modal.pdk'); await popup.waitFor(); await popup.locator('.sbs-sheet .slide [data-my="pdf"] img').waitFor({ timeout: 60000 });
    for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => { const img = document.querySelector('.modal.pdk .sbs-sheet .slide [data-my="pdf"] img'); return img && img.complete && img.naturalWidth > 0; }, null, { timeout: 60000 });
    const drawn = await popup.locator('.sbs-sheet .slide [data-my="pdf"] img').evaluate((img) => [img.naturalWidth, img.naturalHeight]);
    await page.waitForTimeout(1200); await shot(journey + '-1-restored-pages');
    record(journey, 'pages', t0, { asked, said, used, slides: await popup.locator('.sbs-th').count(), page: drawn, parts: p.parts.map((x) => [x.name, x.agent && x.agent.toc, (x.layouts || []).length]), title: p.title, customer: p.customer });
  },
};

let failed = null;
try {
  for (const [journey, step] of steps) await run[step](journey);
} catch (error) {
  failed = error; console.error(error);
  try { await shot('failure'); } catch { /* the failure itself is what matters */ }
  report.failure = { message: String(error && error.message || error).slice(0, 600), turns: seen.turns.slice(-3), jobs: seen.jobs.slice(-4) }; save();
}
if (errors.length) console.error('page errors:', errors.slice(0, 5));
await context.close(); if (context.browser()) await context.browser().close();
if (failed || errors.length) process.exit(1);
console.log(`${steps.length}/${steps.length} live proposal-chat steps passed · ${reportFile}`);
