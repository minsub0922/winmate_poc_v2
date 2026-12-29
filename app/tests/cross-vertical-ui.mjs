// 크로스 버티컬(CV) — Storyboard 흐름을 화면에서 본다(모델 · 서버는 여기서 흉내 낸다). 사용자 지시 2026-12-08:
//   "요구사항을 기반으로 추출되는 업종이 하나 이상인 경우 … 매우 보수적으로 … 복합단지 라던지 백화점,병원,호텔 이런 업종이 한번에 있는 경우 … 먼저 기본 제안만 제공 …
//    제품 제안(CV) 파트 … 버티컬 조감도 → 버티컬별 제안(공간별 제품 + 공간별 key message)."
//   ① 복합단지 요구사항 → '구성 생성하기': 업종을 묻는 질문에 크로스 버티컬 규칙이 붙고, 모델의 답을 코드가 거른 뒤 「기본 제안 (CV)」 하나만 보인다
//   ② '제안서 작성하기' → 제품 제안 (CV) 파트는 앱이 조립해 보낸다: 버티컬 조감도 + 버티컬마다 고른 제품을 놓은 공간 · key message(모델) · 건물 투시도
//   ③ 결과가 놓인 뒤에도 한 버티컬의 공간 조감도 채우기가 이 장을 건드리지 않는다
//   ④ 표본에 없는 조합은 조감도 그림을 그 자리에서 그려 올린다(u:…)
//   ⑤ 보수적 판정 — 비슷한 업종 · 부속 시설 · 원문에 없는 근거는 크로스 버티컬이 아니다(보통 구성 그대로, 질문도 그대로)
// 실행: CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node app/tests/cross-vertical-ui.mjs   (BROWSER=webkit 이면 Safari 와 같은 엔진)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';
import { chromium, webkit } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'app/tests/output'); fs.mkdirSync(out, { recursive: true });
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const fn = { mode: 'real', ready: true, effective: 'llm' };
// 관리자 운영 값 — 실제 값처럼 기본 제안 · 상세 제안만 켜 둔다. 새 구성(기본 제안 (CV))은 값이 없으니 켜져 있다
const OLD = ['std', 'stdx', 'space', 'spacex', 'pain', 'build', 'prod', 'subs'];
const presets = { v: 1, rev: 1, fixed: 'basic', order: ['basic', 'detail', ...OLD], items: Object.fromEntries(OLD.map((id) => [id, { enabled: false }])), parts: {}, templates: {} };
const bootstrap = { catalog: read('catalog'), products: read('products_db'), images: read('images'), subscriptions: read('subscriptions'), layout_presets: presets,
  capabilities: { provider: { available: true }, knowledge: { available: true }, functions: { storyboard: fn, requirements: fn, layout: fn, rfp: fn, review: fn, fill: fn } },
  user: { username: 'cross-vertical-test', auth_enabled: false } };
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
const errors = []; const pass = (m) => console.log('PASS', m);
const flowNames = (card) => card.locator('.tocmf-i .node-name').evaluateAll((els) => els.map((e) => e.textContent.replace(/​/g, '').replace(/ /g, ' ').trim()));
const REQ = '판교 복합단지 신축 건입니다. 백화점과 5성급 호텔, 종합병원을 한 단지에 함께 짓습니다. 세 시설의 디스플레이와 공조를 일괄 제안해 주세요.';
const CROSS = [{ vertical: 'rt_mall', evidence: '백화점' }, { vertical: 'ht_large', evidence: '5성급 호텔' }, { vertical: 'md_tertiary', evidence: '종합병원' }];
const MSG = (id) => `${id} 공간이 한결 편해집니다.`;
let browser;
const llm = { calls: [], cross: CROSS };
const jobs = [];
const echo = (part) => part.exemplar.map((x) => ({ f: x.f, status: 'done', ov: { t: { ...x.t }, img: { ...x.img } } }));

try {
  await server.listen();
  // BROWSER=webkit 이면 WebKit — Safari 와 같은 엔진으로 돈다(조감도를 그 자리에서 그려 올리는 캔버스 · 그림 형식까지)
  browser = process.env.BROWSER === 'webkit' ? await webkit.launch({ headless: true })
    : await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1680, height: 1000 } });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  // 제품 이미지 라이브러리 — 제품 컷이 없는 제품(360 카세트)은 여기의 설치 사진을 쓴다
  const LIB = { images: [{ i: 'lib.ac360.scene', a: 'img/lib/ac360-ceiling.jpg', p: ['ac360'], m: [], k: 'scene', t: '360 카세트 설치 장면', d: '천장에 설치된 360 카세트' }] };
  await context.route((url) => url.pathname.startsWith('/img/lib/'), (route) => (/index\.json$/.test(new URL(route.request().url()).pathname) ? route.fulfill({ json: LIB }) : route.fulfill({ status: 404, body: '' })));
  await context.route((url) => url.pathname.startsWith('/api/'), async (route) => {
    const req = route.request(); const url = new URL(req.url());
    if (url.pathname === '/api/bootstrap') return route.fulfill({ json: bootstrap });
    if (url.pathname === '/api/poc/capabilities') return route.fulfill({ json: bootstrap.capabilities });
    if (url.pathname === '/api/llm') {
      const body = req.postDataJSON(); llm.calls.push(body);
      const prompt = body.prompt || '';
      if (/업종 목록/.test(prompt)) return route.fulfill({ json: { mode: 'real', data: /cross/.test(prompt) ? { vertical: 'rt_mall', cross: llm.cross } : { vertical: 'fb_cafe' } } });
      if (/공간 목록 \(id \| 버티컬/.test(prompt)) {
        const ids = [...prompt.matchAll(/^([a-z_0-9]+) \| /gm)].map((m) => m[1]);
        return route.fulfill({ json: { mode: 'real', data: { messages: ids.map((id) => ({ id, text: MSG(id) })) } } });
      }
      return route.fulfill({ json: { mode: 'real', data: {} } });
    }
    if (url.pathname === '/api/jobs' && req.method() === 'POST') {
      const body = req.postDataJSON();
      if (body.kind !== 'compose' || body.step !== 'auto') return route.fulfill({ status: 503, json: { code: 'test_no_api' } });
      const id = 'job-cv-' + (jobs.length + 1); jobs.push({ id, body });
      return route.fulfill({ status: 202, json: { id, kind: 'compose', title: '레이아웃 자동 구성', status: 'queued', events: [], next_seq: 0 } });
    }
    const m = /^\/api\/jobs\/([^/]+)$/.exec(url.pathname);
    const job = m && jobs.find((j) => j.id === m[1]);
    if (job && req.method() === 'GET') { // 서버는 받은 장을 그대로 돌려준다(이 파트는 받은 그대로 쓴다 — app/tests/test_compose_cross_sheets.py)
      const parts = job.body.parts;
      return route.fulfill({ json: { id: job.id, kind: 'compose', status: 'done', next_seq: parts.length,
        events: parts.filter((x) => !x.deck).map((x, i) => ({ seq: i + 1, type: 'part', id: x.id, status: 'done', layouts: echo(x) })),
        result: { step: 'auto', thesis: '', app_parts: parts.map((x) => ({ id: x.id, deck: !!x.deck, layouts: echo(x) })), failed: [], llm: { calls_ok: 1, effective: 'llm', model: 'test' } }, llm: { calls_ok: 1, effective: 'llm', model: 'test' } } });
    }
    return route.fulfill({ status: 503, json: { code: 'test_no_api' } });
  });
  const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await page.locator('.home').waitFor();
  await page.locator('.home-actions .start').click(); await page.locator('[data-start-mode="storyboard"]').click();
  await page.locator('.start-node').waitFor();

  // ---- 요구사항(복합단지: 백화점 · 호텔 · 병원) + 고른 제품 + 끝난 요약
  const pid = await page.evaluate(async (text) => {
    const repo = await import('/src/repositories/proposals.js');
    const dom = await import('/src/domain/proposals/requirement-summary.js');
    const sig = await import('/src/components/ctxconfirm.jsx');
    const p = repo.getProposals()[0];
    repo.update(p.id, (d) => {
      d.title = '판교 복합단지 통합 제안'; d.customer = '판교 복합단지';
      d.req.free = [{ t: text }];
      d.ctx.products = ['qm55c', 'kiosk', 'ac360', 'oh55a']; d.ctx.solutions = ['magicinfo'];
      d.reqSaved = sig.reqSig(d); d.stage = 'match';
    });
    const q = repo.getProposal(p.id); const key = dom.requirementSourceKey(q);
    const it = (t) => ({ text: t, kind: 'fact', refs: [] });
    const summary = Object.fromEntries(dom.SUMMARY_SECTIONS.map(([k]) => [k, []]));
    Object.assign(summary, { overview: it('백화점 · 호텔 · 병원을 한 단지에 짓는 복합단지에 디스플레이와 공조를 일괄 제안'), goals: [it('세 시설 일괄 구축')], requirements: [it('디스플레이 · 공조 일괄 제안')] });
    repo.update(p.id, (d) => { d.requirementSummary = { sourceKey: key, status: 'ready', result: { source_key: key, sources: [], summary, llm: { effective: 'llm' } } }; }, { touch: false });
    return p.id;
  }, REQ);
  await page.keyboard.press('Escape');
  await page.locator('.layout-node').waitFor();
  const genBtn = page.locator('.layout-node').getByRole('button', { name: '구성 생성하기' });
  await page.waitForFunction(() => { const b = document.querySelector('.layout-node .lyt-rec-btn'); return !!b && !b.disabled; });
  await genBtn.click();
  const ask = page.getByRole('dialog').filter({ hasText: '서비스 매칭을 마쳤나요' }); await ask.waitFor();
  await ask.getByRole('button', { name: '구성 생성하기' }).click(); await ask.waitFor({ state: 'detached' });
  const area = page.locator('.layout-node .lyt-area');
  await page.waitForFunction(() => document.querySelectorAll('.layout-node .lyt-area .lyt-card:not(.sk)').length >= 1, null, { timeout: 15000 });
  const cards = await area.locator('.lyt-card').evaluateAll((els) => els.map((e) => e.dataset.tpl));
  assert.equal(cards.length, 1, '크로스 버티컬 제안서에는 크로스 버티컬 구성만: ' + cards.join(' '));
  assert.match(cards[0], /^basiccv(~|$)/);
  assert.deepEqual((await area.locator('.lyt-card-h b').allInnerTexts()).map((x) => x.trim()), ['기본 제안 (CV)']);
  const names = await flowNames(area.locator('.lyt-card').first());
  assert.deepEqual(names.slice(0, 3), ['제안 개요', '가치 제안 (VP)', '제품 제안 (CV)'], '제품 제안 자리에 제품 제안 (CV)');
  assert.ok(!names.includes('제품 제안'), '제품 제안은 없다');
  const ask1 = llm.calls.filter((c) => /업종 목록/.test(c.prompt));
  assert.equal(ask1.length, 1, '업종 질문은 한 번');
  assert.match(ask1[0].prompt, /cross: 이 제안이 서로 다른 업종의 시설 여러 곳을 한꺼번에 다룰 때만/, '크로스 버티컬 규칙이 붙는다');
  assert.match(ask1[0].prompt, /확실하지 않으면 \[\]/);
  assert.match(await area.locator('.lyt-area-v').innerText(), /백화점.*호텔.*병원/, '이 제안의 버티컬 조합');
  const rec = await page.evaluate(async (id) => (await import('/src/repositories/proposals.js')).getProposal(id).layoutRec, pid);
  assert.deepEqual(rec.cross, ['rt_mall', 'ht_large', 'md_tertiary']); assert.equal(rec.vertical, 'rt_mall');
  // 버블에 마우스를 대면 이 조합의 장이 보인다(표본 조합의 조감도)
  await area.locator('.lyt-card .tocmf-i[data-toc="spacecv"] .node').hover();
  await page.locator('.lyt-peek[data-toc="spacecv"]').waitFor();
  await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, 'cross-vertical-1-card.png') });
  await page.mouse.move(5, 5);
  // 색 · 아이콘은 제품 제안과 같다
  const look = await page.evaluate(async () => { const c = await import('/src/domain/templates/part_colors.js'); const t = await import('/src/domain/templates/toc_templates.js'); return [c.PART_COLORS.space, c.PART_COLORS.spacecv, t.TOCS.space.type, t.TOCS.spacecv.type]; });
  assert.equal(look[0], look[1]); assert.equal(look[2], look[3]);
  pass('복합단지 요구사항 → 「기본 제안 (CV)」 하나만 · 제품 제안 (CV) 버블(제품 제안과 같은 색 · 아이콘) · 질문에 크로스 버티컬 규칙');

  // ---- 제안서 작성하기 → 제품 제안 (CV) 파트는 앱이 조립해 보낸다
  await area.locator('.lyt-card').first().locator('.lyt-hit').click({ position: { x: 300, y: 14 } });
  const writeBtn = page.locator('.lyt-start-btn'); await page.waitForFunction(() => { const b = document.querySelector('.lyt-start-btn'); return !!b && !b.disabled; });
  await writeBtn.click();
  const start = page.getByRole('dialog').filter({ hasText: '구성으로 진행할까요' }); await start.waitFor();
  await start.getByRole('button', { name: '제안서 작성하기' }).click();
  for (let i = 0; i < 200 && !jobs.length; i++) await page.waitForTimeout(100);
  assert.equal(jobs.length, 1, '자동 구성 작업 하나');
  const body = jobs[0].body;
  assert.match(body.template.id, /^basiccv/); assert.equal(body.template.vertical, 'rt_mall'); assert.deepEqual(body.template.cross, ['rt_mall', 'ht_large', 'md_tertiary']);
  assert.equal(body.space_plan, null, '한 버티컬의 공간 구성 · 조감도는 만들지 않는다');
  const cv = body.parts.find((x) => x.toc === 'spacecv'); assert.ok(cv, '제품 제안 (CV) 파트');
  assert.equal(cv.type, 'products'); assert.equal(cv.name, '제품 제안 (CV)');
  const fs_ = cv.exemplar.map((x) => x.f);
  const info = await page.evaluate(async () => {
    const L = await import('/src/domain/templates/toc_layouts.js'); const cat = await import('/src/services/catalog.js').then(async (m) => { await m.loadLayoutHtml(); return m; }); const toc = await import('/src/domain/templates/toc_templates.js');
    const X = await import('/src/domain/templates/cross_vertical.js'); const meta = (await import('/src/domain/templates/vertical_cv.json')).default;
    const vids = ['rt_mall', 'ht_large', 'md_tertiary'];
    return { slots: Object.fromEntries(Object.entries(L.TOC_SLOTS).filter(([f]) => /^L_TOC_CV/.test(f))), products: Object.fromEntries(['qm55c', 'kiosk', 'ac360', 'oh55a'].map((id) => [id, cat.P[id].name])),
      spaces: Object.fromEntries(vids.map((v) => [v, toc.tocContent().v[v].sp.map((s) => ({ id: s.id, n: s.n, ss: s.ss || '', pr: (s.pr || []).map((y) => y[0]) }))])),
      // 버티컬마다 층별 투시도 장 — 그림에 그려진 공간 전부(그림 표 vertical_cv.json)
      pages: vids.flatMap((v) => X.crossSheets(v, meta.v[v]).map((pg) => ({ vid: v, spaces: pg.spaces, picture: pg.picture, f: X.cvPropId(pg.spaces.length, X.cvShape(pg, pg.spaces.length)) }))) };
  });
  assert.match(fs_[0], /^L_VS_DIV_R\d$/); assert.equal(fs_[1], 'L_TOC_CVBIRD_3');
  assert.deepEqual(fs_.slice(2), info.pages.map((x) => x.f), '버티컬마다 층별 투시도 장 — 그림 모양 × 공간 수');
  const T = (x, k) => x.t[info.slots[x.f].t[k]]; const I = (x, k) => x.img[info.slots[x.f].img[k]];
  const bird = cv.exemplar[1];
  assert.equal(I(bird, 'img').src, '/assets/vertical-cv/site-complex.webp', '표본 조합은 미리 뽑아 둔 조감도');
  assert.match(T(bird, 'title'), /^판교 복합단지 — 버티컬 3곳 · 공간 \d+곳$/);
  assert.deepEqual([0, 1, 2].map((j) => T(bird, 'v' + j)), ['백화점·쇼핑몰', '대형 호텔·리조트', '상급종합병원']);
  const linked = new Set(Object.values(info.products)); const seen = new Set(); let rows = 0; const vOrder = []; const picked = new Set();
  cv.exemplar.slice(2).forEach((x, i) => {
    const pg = info.pages[i]; const k = pg.spaces.length; const vm = /^버티컬 (\d) · (.+)$/.exec(T(x, 'v')); assert.ok(vm, T(x, 'v')); vOrder.push(+vm[1]);
    const vid = ['rt_mall', 'ht_large', 'md_tertiary'][+vm[1] - 1]; assert.equal(vid, pg.vid);
    assert.equal(I(x, 'img').src, pg.picture, '그 버티컬의 층별 투시도');
    for (let r = 0; r < k; r++) {
      const no = +T(x, 'n' + r); const sp = info.spaces[vid][no - 1]; rows += 1;
      assert.equal(no, pg.spaces[r], `${vid} — 그림에 그려진 공간을 모두 번호 순서대로`);
      assert.ok(sp && T(x, 's' + r) === sp.n, `${vid} #${no} 공간 이름 = 그 버티컬의 공간`);
      const ps = [0, 1, 2, 3].map((q) => T(x, `pn${r}_${q}`)).filter(Boolean).map((nm) => nm.replace(/ 외 \d+종$/, ''));
      assert.ok(ps.length >= 1, `${vid} #${no} 놓인 제품이 있다(모든 공간에 제품 배치)`);
      // 고른 제품이 앞, 이어서 그 공간의 표준 배치 제품
      const mine = ps.filter((nm) => linked.has(nm)); assert.deepEqual(ps.slice(0, mine.length), mine, `${vid} #${no} 고른 제품이 앞`);
      for (const nm of ps.slice(mine.length)) assert.ok(sp.pr.includes(nm), `${vid} #${no} 그 공간의 표준 배치 제품: ${nm}`);
      mine.forEach((nm) => seen.add(nm));
      if (mine.length) picked.add(sp.id);
      assert.equal(T(x, 'm' + r), mine.length ? MSG(sp.id) : sp.ss, mine.length ? '고른 제품이 놓인 공간 — 모델이 쓴 한 문장' : '그 공간의 한 줄 장면');
      [0, 1, 2, 3].forEach((q) => { const nm = T(x, `pn${r}_${q}`); const src = I(x, `p${r}_${q}`).src;
        assert.equal(!!nm, src !== '/assets/toc/icons/blank.png', '이름이 있는 칸에만 컷: ' + nm);
        if (/^360 카세트/.test(nm)) assert.equal(src, 'img/lib/ac360-ceiling.jpg', '제품 컷이 없는 제품은 이미지 라이브러리의 그 제품 사진'); });
    }
  });
  assert.deepEqual(vOrder, [...vOrder].sort((a, b) => a - b), '버티컬 순서대로');
  assert.ok(new Set(vOrder).size >= 2, '여러 버티컬에 제품이 놓였다');
  assert.ok(seen.size >= 2, '고른 제품 여럿이 쓰였다: ' + [...seen].join(' · '));
  const askMsg = llm.calls.filter((c) => /공간 목록 \(id \| 버티컬/.test(c.prompt));
  assert.equal(askMsg.length, 1, 'key message 는 한 번에 받는다'); assert.match(askMsg[0].prompt, /36자 이내/); assert.equal(askMsg[0].feature, 'fill');
  assert.deepEqual(new Set([...askMsg[0].prompt.matchAll(/^([a-z_0-9]+) \| /gm)].map((m) => m[1])), picked, '고른 제품이 놓인 공간마다 한 문장을 묻는다(나머지는 그 공간의 한 줄 장면)');
  pass(`제안서 작성하기 → 제품 제안 (CV): 버티컬 조감도 + 버티컬별 제안 ${cv.exemplar.length - 2}장(그림의 공간 ${rows}곳 모두 · 고른 제품 먼저 · key message ${picked.size}곳)`);

  // ---- 결과가 놓인다 · 한 버티컬의 공간 조감도 채우기가 이 장을 건드리지 않는다
  await page.waitForFunction(async (id) => { const repo = await import('/src/repositories/proposals.js'); const p = repo.getProposal(id); return !!p.layoutPlan && p.layoutPlan.status !== 'running'; }, pid, { polling: 200, timeout: 20000 }).catch(() => {});
  let state = null;
  for (let i = 0; i < 100; i++) {
    state = await page.evaluate(async (id) => {
      const repo = await import('/src/repositories/proposals.js'); const sp = await import('/src/domain/proposals/space-plan.js'); const cat = await import('/src/services/catalog.js').then(async (m) => { await m.loadLayoutHtml(); return m; });
      const p = repo.getProposal(id); const part = p.parts.find((s) => s.agent && s.agent.toc === 'spacecv');
      return { status: p.layoutPlan.status, cross: p.layoutPlan.cross, vertical: p.layoutPlan.vertical, names: p.parts.filter((s) => !s.deck).map((s) => s.name), fs: part ? part.layouts.map((x) => x.f) : [],
        slots: sp.birdseyeSlots(p, null, cat.layoutHtml).filter((x) => /^L_TOC_CV/.test(x.f)).length, spacePlan: !!p.spacePlan };
    }, pid);
    if (state.status !== 'running' && state.fs.length) break;
    await page.waitForTimeout(150);
  }
  assert.notEqual(state.status, 'running'); assert.deepEqual(state.fs, fs_, 'Storyboard 에 놓인 장 = 조립해 보낸 장');
  assert.deepEqual(state.cross, ['rt_mall', 'ht_large', 'md_tertiary']); assert.equal(state.vertical, 'rt_mall', '대표 버티컬은 버티컬 id 하나(다른 기능이 읽는다)');
  assert.ok(state.names.includes('제품 제안 (CV)') && !state.names.includes('제품 제안'));
  assert.equal(state.slots, 0, '공간 조감도 채우기 대상이 아니다');
  // 실제 렌더러(Slide.jsx applyOverrides)로 그린 장 — 제품이 있는 칸만 흰 칸이 보이고, 남는 칸은 자리째 사라진다(빈 흰 칸이 남지 않는다)
  const tiles = await page.evaluate(async (id) => {
    const repo = await import('/src/repositories/proposals.js'); const S = await import('/src/domain/slides/Slide.jsx'); const cat = await import('/src/services/catalog.js').then(async (m) => { await m.loadLayoutHtml(); return m; });
    const { TOC_SLOTS } = await import('/src/domain/templates/toc_layouts.js');
    const p = repo.getProposal(id); const part = p.parts.find((x) => x.agent && x.agent.toc === 'spacecv'); const out = [];
    for (const x of part.layouts.filter((y) => /^L_TOC_CVPROP_/.test(y.f))) {
      const host = document.createElement('div'); host.innerHTML = cat.layoutHtml(x.f); document.body.appendChild(host);
      S.applyOverrides(host.firstElementChild, x.ov);
      const sl = TOC_SLOTS[x.f];
      for (const [name, i] of Object.entries(sl.img)) {
        const m = /^p(\d)_(\d)$/.exec(name); if (!m) continue;
        const el = host.querySelector(`[data-img="${i}"]`); const cs = getComputedStyle(el);
        out.push({ f: x.f, name, shown: cs.visibility !== 'hidden' && cs.backgroundColor !== 'rgba(0, 0, 0, 0)', named: !!(x.ov.t || {})[sl.t[`pn${m[1]}_${m[2]}`]] });
      }
      host.remove();
    }
    return out;
  }, pid);
  assert.ok(tiles.length && tiles.some((x) => !x.named), '빈 칸이 있는 장으로 검사한다');
  for (const x of tiles) assert.equal(x.shown, x.named, `${x.f} ${x.name} — 제품이 있을 때만 흰 칸`);
  await page.waitForTimeout(1200); await page.screenshot({ path: path.join(out, 'cross-vertical-2-board.png') });
  // 조립한 장을 따로 남긴다(장 미리보기 도구로 크게 볼 때 쓴다)
  fs.writeFileSync(path.join(out, 'cross-vertical-part.json'), JSON.stringify(cv.exemplar.map((x, i) => ({ name: `cv-${String(i).padStart(2, '0')}-${x.f}`, f: x.f, t: x.t, img: x.img }))));
  pass('결과가 Storyboard 에 놓임 · 대표 버티컬 + 조합 저장 · 공간 조감도 채우기가 건드리지 않음');

  // ---- PPTX — 버티컬 조감도 · 버티컬별 제안이 그림과 글로 나간다(조감도 · 건물 투시도 · 제품 컷은 그림, 이름 · key message 는 글)
  const pptx = await page.evaluate(async (id) => {
    const repo = await import('/src/repositories/proposals.js'); const { exportPptx } = await import('/src/domain/slides/export-pptx.js');
    const p = repo.getProposal(id); const part = p.parts.find((x) => x.agent && x.agent.toc === 'spacecv');
    const blob = await exportPptx(part.layouts.slice(1, 3).map((x) => ({ f: x.f, ov: x.ov, part: part.name })), { title: '크로스 버티컬' });
    const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  }, pid);
  const zip = await createRequire(path.join(root, 'app/web/package.json'))('jszip').loadAsync(Buffer.from(pptx, 'base64'));
  fs.writeFileSync(path.join(out, 'cross-vertical.pptx'), Buffer.from(pptx, 'base64'));
  const slideXml = async (n) => zip.file(`ppt/slides/slide${n}.xml`).async('string');
  const [x1, x2] = [await slideXml(1), await slideXml(2)];
  const pics = (xml) => (xml.match(/<p:pic>/g) || []).length;
  assert.ok(pics(x1) >= 1, '버티컬 조감도 장에 조감도 그림'); assert.match(x1, /백화점·쇼핑몰/); assert.match(x1, /판교 복합단지/);
  assert.ok(pics(x2) >= 2, '버티컬별 제안 장에 건물 투시도 + 제품 컷: ' + pics(x2)); assert.match(x2, /공간이 한결 편해집니다/, 'key message 는 글로');
  const media = Object.keys(zip.files).filter((f) => /^ppt\/media\//.test(f) && !zip.files[f].dir);
  assert.ok(media.length >= 3 && media.every((f) => /\.(png|jpe?g|gif)$/i.test(f)), 'PowerPoint 가 여는 그림 형식: ' + media.join(' '));
  pass(`PPTX — 조감도 장 그림 ${pics(x1)} · 버티컬별 제안 장 그림 ${pics(x2)} · 그림 파일 ${media.length}`);

  // ---- 표본에 없는 조합: 조감도를 그 자리에서 그려 올린다 · 제품을 놓지 못한 버티컬은 조감도에만
  const made = await page.evaluate(async (id) => {
    const svc = await import('/src/services/cross-vertical.js'); const repo = await import('/src/repositories/proposals.js'); const L = await import('/src/domain/templates/toc_layouts.js');
    const cross = ['md_tertiary', 'of_hq'];
    const site = await svc.ensureCrossSite(id, cross);
    const again = await svc.ensureCrossSite(id, cross);
    const url = repo.resolveImg(site);
    const dim = await new Promise((ok) => { const im = new Image(); im.onload = () => ok([im.naturalWidth, im.naturalHeight]); im.onerror = () => ok(null); im.src = url; });
    const built = await svc.buildCrossPart(id, 'basiccv', cross);
    const bird = built.sheets[1]; const S = L.TOC_SLOTS[bird.f];
    return { site, again, head: String(url).slice(0, 22), dim, kept: repo.getProposal(id).crossPlan, fs: built.sheets.map((x) => x.f), birdSrc: bird.ov.img[S.img.img].src, written: built.messages };
  }, pid);
  assert.match(made.site, /^u:/, '그려 올린 그림'); assert.equal(made.again, made.site, '같은 조합은 다시 그리지 않는다');
  assert.equal(made.head, 'data:image/jpeg;base64'); assert.deepEqual(made.dim, [1736, 1064]);
  assert.equal(made.kept.key, 'md_tertiary-of_hq'); assert.equal(made.kept.site, made.site, '제안서에 남긴다');
  assert.equal(made.fs[1], 'L_TOC_CVBIRD_2'); assert.equal(made.birdSrc, made.site);
  assert.ok(made.written.ok && made.written.written === made.written.total);
  pass('표본에 없는 조합 → 버티컬 조감도를 그려 올림(1736 × 1064 · 제안서에 저장 · 다시 그리지 않음)');

  // ---- 보수적 판정
  const judge = await page.evaluate(async (id) => {
    const svc = await import('/src/services/cross-vertical.js'); const repo = await import('/src/repositories/proposals.js');
    const base = repo.getProposal(id); const p = (t) => ({ ...base, title: '', customer: '', req: { free: [{ t }] } });
    const A = (v, e) => ({ vertical: v, evidence: e });
    const mall = '상가 1층에 카페와 편의점, 미용실을 넣습니다. 쇼핑몰 안 매장마다 사이니지를 답니다.';
    const annex = '종합병원 신관 로비와 병동에 사이니지를 설치합니다. 병원 내 상업시설에도 메뉴보드를 답니다.';
    const one = '전국 120개 카페 매장의 메뉴보드를 교체합니다.';
    const real = '백화점과 호텔을 한 건물에 넣는 복합 개발입니다.';
    return {
      similarAsk: svc.crossCandidate(p(mall)), annexAsk: svc.crossCandidate(p(annex)), oneAsk: svc.crossCandidate(p(one)), realAsk: svc.crossCandidate(p(real)),
      similar: svc.crossFromAnswer(p(mall), { vertical: 'fb_cafe', cross: [A('fb_cafe', '카페'), A('rt_small', '편의점'), A('rt_mall', '쇼핑몰')] }, 'fb_cafe'),
      invented: svc.crossFromAnswer(p(real), { vertical: 'rt_mall', cross: [A('rt_mall', '백화점'), A('md_tertiary', '종합병원')] }, 'rt_mall'),
      empty: svc.crossFromAnswer(p(real), { vertical: 'rt_mall', cross: [] }, 'rt_mall'),
      ok: svc.crossFromAnswer(p(real), { vertical: 'ht_large', cross: [A('rt_mall', '백화점'), A('ht_large', '호텔')] }, 'ht_large'),
    };
  }, pid);
  assert.deepEqual([judge.similarAsk, judge.annexAsk, judge.oneAsk, judge.realAsk], [false, false, false, true], '모델에게 묻는 것은 서로 다른 업종의 시설 이름이 둘 이상일 때만');
  assert.equal(judge.similar, null, '비슷한 업종 여럿은 크로스 버티컬이 아니다'); assert.equal(judge.invented, null, '원문에 없는 시설은 버린다 → 하나만 남는다'); assert.equal(judge.empty, null);
  assert.deepEqual(judge.ok, ['ht_large', 'rt_mall'], '대표 버티컬이 첫째');
  pass('보수적 판정 — 비슷한 업종 · 부속 시설 · 원문에 없는 근거는 크로스 버티컬이 아님');

  assert.deepEqual(errors, [], '페이지 오류: ' + errors.join(' | '));
  console.log('ALL PASS');
} catch (e) {
  console.error('FAIL', e && e.stack ? e.stack.split('\n').slice(0, 6).join('\n') : e);
  if (errors.length) console.error('page errors:', errors.slice(0, 5));
  process.exitCode = 1;
} finally { await browser?.close(); await server.close(); }
