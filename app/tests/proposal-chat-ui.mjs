// 대화형 제안서 — 화면 계약 검사. 모델 · 서버 없이(API는 여기서 흉내 낸다) 실제 화면 코드와 실제 저장소로 돈다.
//   1) 새 제안서 시작 → 방식 팝업(대화 | 스토리보드). 스토리보드는 지금까지와 같고, 대화는 정해진 인사(돌려 쓰기) + 추천 질문 셋(followup — 요구사항 · RFP · 기존 제안서)으로 시작한다.
//      추천 질문은 질문마다 테두리가 있는 채팅 버블이다(밑줄로 나누지 않는다 · 답 버블과 색이 다르고 덜 도드라진다).
//   2) 내용 입력(@태그) → 서버 턴 → 요구사항 저장 → 답이 하나씩 따로 이어진다: 요약 → 「DSS 결과입니다.」 + 타일(사진 위에 이름 · 「+」로 바꾸는 팝업)
//      → 「활용할 만한 샘플입니다.」 + 샘플의 첫 장 2개(이름 없음) + 「선택한 샘플 활용하기」 · 「활용하지 않기」. 그동안 입력칸은 잠긴다.
//      샘플을 누르면 미리 보기 — 거기서 「선택」하면 팝업이 닫히고 그 샘플이 골라져 「선택한 샘플 활용하기」가 켜진다.
//      두 버튼 중 하나를 누르면 따로 말 · 답 글을 놓지 않고 그 버튼(과 활용하는 샘플)에 고른 표시가 남는다(「선택됨」 같은 글 없음).
//   3) 「활용하지 않기」 → 「기본 제안」 구성으로 자동 구성(Storyboard 와 같은 compose 작업). 구성 답에는 목차 흐름만 있고, 끝난 버블을 누르면 그 자리에 그 목차의 장이 뜬다
//      (세로로 넘겨 보고, 장에 마우스를 올리면 상세 hover). 구성하는 동안에는 장표 · Storyboard 를 볼 길이 없고, 끝나면 「장표 보기」 버튼만 든 답이 따로 놓인다 →
//      팝업(PPT 슬라이드 | Storyboard 탭). 화면 위쪽의 대화 | Storyboard 전환은 없다.
//   4) 지원하는 intent 만 처리한다 — 그 밖의 말은 others(정해진 문장 + 「기능 요청하기」 → 그 말을 채운 「사용자님의 목소리」 창). DSS 추천 질문에는 맞는 샘플 사례가 쓴
//      제품 · 솔루션을 @태그와 이유로 답하고 샘플 사례를 최대 두 개 보여 준다.
//      파일을 첨부하면 요구서인지 제안서인지만 가려 「예」로 확인받는다(말로 바로잡아도 서버 세션의 맥락에서 읽힌다). 요구서는 요구사항으로 이어지고 요약의 「상세」에서
//      읽은 내용 · 원본 파일을 본다. 제안서는 읽은 뒤 백그라운드로 복원해 데이터로만 보관하고 「어떻게 활용할까요?」를 묻는다 — 「내용만 참고」는 장마다의 글에서
//      지식 베이스를 뽑아 요구사항으로, 「장표를 그대로 활용」은 복원한 장을 원본 순서 그대로 놓는다(제품 이름 · 모델 코드만 바꾼다).
//   5) 샘플 활용(미리 보기의 「선택」 → 「선택한 샘플 활용하기」): 샘플의 목차 · 장 · 사진은 그대로, 샘플 고객에게만 맞는 것(이름 · 표지 · 덱 이름 · 규모와 수량)은 남기지 않는다.
//      요구사항이 제외한 대상의 장은 뺀다. 들이는 동안에는 샘플의 목차가 버블로 진행을 보여 주고, 끝난 목차의 버블은 그때부터 눌러 볼 수 있다.
// 실행: node app/tests/proposal-chat-ui.mjs   (CHROME=<크롬 경로> 로 설치된 크롬을 쓸 수 있다 · BROWSER=webkit 이면 WebKit — Safari 와 같은 엔진으로 돈다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from '../web/node_modules/vite/dist/node/index.js';
import { chromium, webkit } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'app/tests/output/proposal-chat' + (process.env.BROWSER === 'webkit' ? '-webkit' : '') + (process.env.SCHEME === 'dark' ? '-dark' : '')); fs.mkdirSync(out, { recursive: true });
const require = createRequire(path.join(root, 'app/web/package.json'));
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'app/data', name + '.json'), 'utf8'));
const fn = { mode: 'real', ready: true, effective: 'llm' };
const OLD = ['std', 'stdx', 'space', 'spacex', 'pain', 'build', 'prod', 'subs'];
const presets = { v: 1, rev: 1, fixed: 'basic', order: ['basic', 'detail', ...OLD], items: Object.fromEntries(OLD.map((id) => [id, { enabled: false }])), parts: {}, templates: {} };
const bootstrap = { catalog: read('catalog'), products: read('products_db'), images: read('images'), subscriptions: read('subscriptions'), layout_presets: presets,
  capabilities: { provider: { available: true }, knowledge: { available: true }, functions: { storyboard: fn, requirements: fn, layout: fn, rfp: fn, review: fn, fill: fn, llm: fn } },
  user: { username: 'proposal-chat-test', auth_enabled: false } };
const llmOk = { calls_ok: 1, effective: 'llm', model: 'test' };
const checks = [], errors = [];
const pass = (message) => { checks.push(message); console.log('PASS', message); };

// ---- 흉내 낸 서버
const seen = { turns: [], pendings: [], jobs: [], rank: [], samplePlan: [], samplePatch: [], deckPlan: [], llm: [], sessions: [], recommend: [], knowledge: [], voice: [], logic: 0, asked: 0 };
const turnQueue = []; // 다음 턴의 답 { action, file_kind?, reply?, … } — 없으면 others(지원하지 않는 말)
const recommendQueue = [];   // /recommend 의 답을 정해 둔다(없으면 후보의 앞 셋)
// 서버가 내려 주는 채팅 로직(app/api/chat_logic.py client_view 의 모양) — 검사가 바꿔 가며 화면이 따라오는지 본다
const START = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/proposals/chat-start.json'), 'utf8'));
const baseLogic = () => ({ stamp: 'base', greetings: START.greetings, examples: START.examples.map((e) => ({ kind: e.kind, file: e.kind !== 'brief', text: e.text })),
  deck_uses: Object.entries(START.deck_uses).map(([kind, text]) => ({ kind, text })), others: { button: true, button_label: START.others.button_label, request_prefix: START.others.request_prefix.trim() },
  yes: START.yes, file_names: { requirements: '요구서', proposal: '제안서' }, attach: true, recommend: { on: true, count: START.recommend_count }, custom: [] });
let logicView = baseLogic();
const sessions = new Map(); // 서버의 대화 세션 — id → { items: [{ role, content }], state: { pending? } } (app/api/chat_sessions.py 를 흉내 낸다)
const FIXED_TEXT = { others: '현재는 처리할 수 없습니다. 개발자에게 요청하세요.', ask_deck_use: '제안서를 불러왔어요. 어떻게 활용할까요?' };
const KIND_NAME = { requirements: '요구서', proposal: '제안서' };
const jobs = new Map();
// 붙잡아 두는 응답 — hold(이름) 뒤의 그 요청은 release(이름) 까지 끝나지 않는다(답이 이어지는 중간 상태를 정확히 본다)
const held = new Map();
const hold = (name) => { let open; const wait = new Promise((done) => { open = done; }); held.set(name, { wait, open }); };
const release = (name) => { const h = held.get(name); held.delete(name); if (h) h.open(); };
const gate = async (name) => { const h = held.get(name); if (h) await h.wait; };
let patchFree = null; // 샘플 고쳐 쓰기를 붙잡아 둘 때 그대로 지나가는 목차 이름(이 목차만 먼저 끝난다)
function summaryResult(body) {
  const source = body.sources.find((s) => s.kind === 'customer') || body.sources[0];
  const quote = source.text.slice(0, Math.min(60, source.text.length));
  const point = (text, kind = 'fact') => ({ text, kind, refs: [{ source_id: source.id, quote, start: 0, end: quote.length }] });
  const summary = { overview: point('전국 매장의 메뉴판을 디지털 메뉴보드로 바꾸고 본사에서 한 번에 운영하려는 제안입니다.'),
    ...Object.fromEntries(['background', 'goals', 'requirements', 'constraints', 'stakeholders', 'decision_criteria', 'risks', 'questions', 'strategy'].map((k) => [k, []])) };
  summary.requirements = [point('본사에서 메뉴 · 가격을 한 번에 변경'), point('매장 50곳에 메뉴보드 설치'), point('무인 운영 매장 없음'), point('넷째 요구')];
  summary.goals = [point('메뉴 교체 시간 단축')];
  return { version: 1, source_key: body.source_key, summary, sources: body.sources.map(({ id, label, kind, partial }) => ({ id, label, kind, partial })), coverage: { complete: true }, llm: llmOk };
}
const layoutsOf = (part) => part.exemplar.slice(0, 2).map((x) => ({ f: x.f, status: 'done', ov: { t: { ...x.t }, img: { ...x.img } } }));
function composeResult(body) {
  const parts = body.parts;
  return { status: 'done', events: parts.filter((x) => !x.deck).map((x, i) => ({ seq: 1 + i, type: 'part', id: x.id, status: 'done', layouts: layoutsOf(x) })),
    result: { step: 'auto', thesis: '', app_parts: parts.map((x) => ({ id: x.id, deck: !!x.deck, layouts: layoutsOf(x) })), failed: [], llm: llmOk } };
}
const sse = (events) => events.map((e) => 'data: ' + JSON.stringify(e) + '\n\n').join('');
async function api(route) {
  const req = route.request(); const url = new URL(req.url());
  const json = () => req.postDataJSON();
  if (url.pathname === '/api/bootstrap') return route.fulfill({ json: bootstrap });
  if (url.pathname === '/api/poc/capabilities') return route.fulfill({ json: bootstrap.capabilities });
  if (url.pathname === '/api/proposal-chat/sessions' && req.method() === 'POST') {
    const body = json() || {}; const id = 'cs_' + String(sessions.size + 1).padStart(24, '0');
    sessions.set(id, { items: [...(body.items || [])], state: body.state || {} }); seen.sessions.push({ id, ...body });
    return route.fulfill({ json: { id, state: body.state || {}, count: (body.items || []).length } });
  }
  const sm = /^\/api\/proposal-chat\/sessions\/([^/]+)\/items$/.exec(url.pathname);
  if (sm && req.method() === 'POST') {
    const session = sessions.get(sm[1]); const body = json() || {};
    if (!session) return route.fulfill({ status: 404, json: { code: 'session_missing', message: '대화 세션을 찾지 못했습니다.' } });
    session.items.push(...(body.items || [])); if ('state' in body) session.state = body.state || {};
    return route.fulfill({ json: { id: sm[1], state: session.state, count: session.items.length } });
  }
  if (url.pathname === '/api/proposal-chat/logic') {   // 관리자 「채팅 로직 관리」가 정한 값(화면이 쓰는 것) — 열려 있는 화면은 가진 지문(have)을 보내 되묻는다: 같으면 {same}
    if (url.searchParams.get('have')) { seen.asked += 1; if (url.searchParams.get('have') === logicView.stamp) return route.fulfill({ json: { stamp: logicView.stamp, same: true } }); }
    seen.logic += 1; return route.fulfill({ json: logicView });
  }
  if (url.pathname === '/api/proposal-chat/turn') {
    // 턴은 세션 id 만 보낸다 — 앞의 대화와 물어 둔 것은 서버(세션)가 들고 있다. 정해진 문장으로 답하는 처리(파일 확인 · 활용 질문 · others)에는 모델의 글이 없다
    const body = json(); seen.turns.push(body);
    const session = sessions.get(body.session);
    if (!session) return route.fulfill({ status: 404, json: { code: 'session_missing', message: '대화 세션을 찾지 못했습니다.' } });
    seen.pendings.push(session.state.pending || null);
    const next = turnQueue.shift() || { action: 'others' };
    const fixed = next.action === 'confirm_file' ? `첨부하신 「${body.files[0].name}」 파일은 ${KIND_NAME[next.file_kind]}로 보여요. ${KIND_NAME[next.file_kind]}가 맞나요?` : FIXED_TEXT[next.action];
    const pending = next.action === 'confirm_file' ? { kind: 'file', file_kind: next.file_kind, files: body.files } : next.action === 'ask_deck_use' ? { kind: 'deck_use' }
      : next.action === 'others' ? session.state.pending || null : null;
    const answer = { mode: 'real', file_kind: 'none', customer: '', title: '', branch: { route: 'decision', reply: fixed ? 'fixed' : 'llm' }, model: { route: 'test', reply: 'test' }, ...next, reply: (next.action === 'others' && logicView.others_text) || fixed || next.reply, pending, session: body.session, logic: logicView.stamp };
    const said = [body.message, ...(body.files || []).map((f) => '[첨부] ' + f.name)].filter(Boolean).join(' ') || (body.intent === 'file_yes' ? '예' : '');
    if (said) session.items.push({ role: 'user', content: said });
    session.items.push({ role: 'assistant', content: answer.reply });
    session.state = pending ? { pending } : {};
    return route.fulfill({ status: 200, contentType: 'text/event-stream', body: sse([
      { type: 'action', action: answer.action, file_kind: answer.file_kind, branch: 'decision' },
      ...(fixed ? [] : [{ type: 'text', text: answer.reply.slice(0, 6) }, { type: 'text', text: answer.reply }]), { type: 'result', ...answer }]) });
  }
  if (url.pathname === '/api/proposal-chat/recommend') {
    // 후보(샘플 사례가 쓴 것) 가운데 앞의 셋을 이유와 함께 고른다
    const body = json(); seen.recommend.push(body); await gate('recommend');
    const why = ['로비 안내 화면에 맞아요', '여러 화면을 한 번에 운영해요', '함께 쓰면 좋아요'];
    const given = recommendQueue.shift();   // 정해 둔 답(고른 것이 없는 답 등)
    return route.fulfill({ json: { mode: 'real', branch: 'decision', model: 'test', writer: 'test',
      data: given || { picks: body.candidates.slice(0, 3).map((c, i) => ({ ref: c.ref, why: why[i] })), reply: '로비의 안내와 운영에 맞는 것을 골랐어요.' } } });
  }
  if (url.pathname === '/api/proposal-chat/deck-knowledge') {
    // 장마다: 갈래 하나 · 그 장의 첫 문장을 사실로 · 적힌 솔루션 이름
    const body = json(); seen.knowledge.push(body);
    const kind = (x) => (/표지|목차|감사/.test(x.title) ? 'other' : /개요/.test(x.title) ? 'customer' : /제품|구성|솔루션/.test(x.title) ? 'offering' : /사례/.test(x.title) ? 'case' : 'need');
    return route.fulfill({ json: { mode: 'real', branch: 'llm', model: 'test', data: { slides: body.slides.map((x) => ({ n: x.n, kind: kind(x),
      facts: kind(x) === 'other' || !x.text ? [] : [x.text.split('\n')[0].slice(0, 60)], items: /LYNK Cloud/.test(x.text) ? ['LYNK Cloud'] : [] })) } } });
  }
  if (url.pathname === '/api/customer-voice') {
    const body = json(); seen.voice.push(body);
    return route.fulfill({ json: { id: 'voice_' + seen.voice.length, stored: true, duplicate: false } });
  }
  if (url.pathname === '/api/jobs' && req.method() === 'POST') {
    const body = json(); const id = 'job-' + (jobs.size + 1);
    seen.jobs.push(body); jobs.set(id, { id, body, polls: 0 });
    return route.fulfill({ status: 202, json: { id, kind: body.kind, title: body.kind, status: 'queued', events: [], next_seq: 0 } });
  }
  const m = /^\/api\/jobs\/([^/]+)$/.exec(url.pathname);
  if (m && req.method() === 'GET') {
    const job = jobs.get(m[1]);
    if (!job) return route.fulfill({ status: 404, json: { code: 'not_found' } });
    job.polls += 1;
    const base = { id: job.id, kind: job.body.kind, title: job.body.kind, events: [], next_seq: 0 };
    if (job.body.kind === 'requirements') return route.fulfill({ json: job.polls < 2 || held.has('summary') ? { ...base, status: 'running' } : { ...base, status: 'done', llm: llmOk, result: summaryResult(job.body) } });
    if (job.body.kind === 'compose') {
      const since = Number(url.searchParams.get('since') || 0);
      if (held.has('compose')) {
        // 붙잡아 둔 동안: 첫 목차는 끝났고 둘째 목차를 구성하는 중이다
        const [a, b] = job.body.parts.filter((x) => !x.deck);
        const early = [{ seq: 1, type: 'part', id: a.id, status: 'done', layouts: layoutsOf(a) }, ...(b ? [{ seq: 2, type: 'part', id: b.id, status: 'started' }] : [])];
        return route.fulfill({ json: { ...base, status: 'running', events: early.filter((e) => e.seq > since), next_seq: early.length } });
      }
      if (job.polls < 2) return route.fulfill({ json: { ...base, status: 'running' } });
      const done = composeResult(job.body); const events = done.events.map((e) => ({ ...e, seq: e.seq + 10 }));
      return route.fulfill({ json: { ...base, status: 'done', events: events.filter((e) => e.seq > since), next_seq: 10 + events.length, result: done.result, llm: llmOk } });
    }
    return route.fulfill({ status: 503, json: { code: 'test_no_api' } });
  }
  if (url.pathname === '/api/llm') {
    const body = json(); seen.llm.push(body);
    const props = (body.response_schema && body.response_schema.properties) || {};
    if (props.products && props.spaces) { await gate('extract'); return route.fulfill({ json: { mode: 'real', data: { vertical: 'fb_qsr', products: [], solutions: [], spaces: [] } } }); } // 원문 매칭 — 추출
    if (props.vertical) return route.fulfill({ json: { mode: 'real', data: { vertical: 'fb_qsr' } } });                                                   // 업종
    return route.fulfill({ status: 503, json: { code: 'test_no_api', detail: '이 검사에서는 장을 다시 쓰지 않는다' } });                                    // 장별 채우기
  }
  if (url.pathname === '/api/catalog/rank') {
    const body = json(); seen.rank.push(body); await gate('rank');
    return route.fulfill({ json: { mode: 'real', branch: 'decision', model: 'test', data: { order: body.candidates.slice(0, body.count).map((c, i) => ({ id: c.id, reason: i ? '관련도 2.0/3 · 확신 64%' : '메뉴보드 전환 요구와 같은 상황' })) } } });
  }
  if (url.pathname === '/api/proposal-chat/sample-plan') {
    // 쓸 수 없는 장의 후보 — 무인 운영을 말하는 장 모두(그 가운데 무인 운영만 다루는 장인지는 sample-patch 가 확인한다)
    const body = json(); seen.samplePlan.push(body); await gate('samplePlan');
    return route.fulfill({ json: { mode: 'real', branch: 'decision', model: 'test', data: { update: body.sheets.filter((s) => /무인/.test(s.text)).map((s) => ({ id: s.id, reason: '요구사항이 제외한 대상일 가능성 80%' })) } } });
  }
  if (url.pathname === '/api/proposal-chat/sample-patch') {
    // 보낸 칸을 모두 판정한다(keep | fix). 칸이 둘 이상인 첫 묶음은 실패시킨다 — 화면은 그 묶음을 반으로 나눠 한 번 더 묻는다.
    //   (몇 번째 요청인지로 고르지 않는다 — 샘플 덱의 장 구성이 바뀌면 칸 하나짜리 표지 요청이 걸려 나눠 물을 수 없게 된다)
    const body = json(); seen.samplePatch.push(body);
    if (!body.check && !seen.patchFailed && body.cells.length >= 2) { seen.patchFailed = true; return route.fulfill({ status: 502, json: { code: 'invalid_output', message: '고칠 내용을 정하지 못했습니다.' } }); }
    if (body.check) {
      const only = /무인 운영 존/.test(body.sheet); // 무인 운영만 다루는 장(공간별 제안의 「무인 운영 존」)
      return route.fulfill({ json: { mode: 'real', branch: 'llm', model: 'test', data: only ? { cells: [], drop: true, excluded_words: ['무인 운영', '무인', '이 장에 없는 말'], unsettled: [] } : { cells: [], drop: false, excluded_words: [], unsettled: [] } } });
    }
    if (patchFree && body.part !== patchFree) await gate('samplePatch');
    const out = body.cells.map((c) => {
      let text = c.text;
      if (c.must) text = body.part === '표지' ? '50개 매장의 메뉴를 본사에서 한 번에 바꿉니다' : ('C 버거 메뉴 운영 ' + c.i).slice(0, c.max);   // (시장 분석 (MI) 장의 AI 칸도 반드시 다시 쓴다 — 칸 길이 안에서)
      for (const w of body.excluded || []) text = text.split(' · ').filter((piece) => !piece.includes(w)).join(' · ') || '[00]';
      text = text.replace(/\d{2,}(?:여)?\s?개 매장/g, '50개 매장').replace(/\d[\d,]*\s?(대|곳)/g, '[00]$1').replace(/\d[\d.]*일(?![가-힣])/g, '[00]일');
      return { i: c.i, kind: text === c.text ? 'keep' : 'fix', text: text === c.text ? '' : text.slice(0, c.max + 20) };
    });
    return route.fulfill({ json: { mode: 'real', branch: 'llm', model: 'test', data: { cells: out.filter((c) => c.kind === 'fix').map(({ i, text }) => ({ i, text })), drop: false, excluded_words: [], unsettled: [] } } });
  }
  if (url.pathname === '/api/proposal-chat/deck-plan') {
    const body = json(); seen.deckPlan.push(body); await gate('deckPlan');
    const pick = (s) => (/표지|목차|감사/.test(s.title) ? 'skip' : /개요/.test(s.title) ? 'overview' : /제품|구성/.test(s.title) ? 'space' : /솔루션/.test(s.title) ? 'sol' : /사례/.test(s.title) ? 'case' : /사양|스펙/.test(s.title) ? 'pspec' : 'needs');
    return route.fulfill({ json: { mode: 'real', branch: 'decision', model: 'test', data: { slides: body.slides.map((s) => ({ n: s.n, part: pick(s) })) } } });
  }
  return route.fulfill({ status: 503, json: { code: 'test_no_api' } });
}

/** 기존 제안서(PPTX 7장) — products: 「제품 구성」 장에 적을 글 */
async function deckFile(products = '스탠다드 객실 55형 호텔 TV, 스위트 65형 호텔 TV') {
  const Pptx = require('pptxgenjs'); const deck = new Pptx();
  for (const [title, text] of [['B호텔 객실 TV 교체 제안 표지', '삼성전자'], ['목차', '개요 · 제품 · 솔루션 · 사례'], ['제안 개요', 'B호텔 300개 객실의 노후 TV를 호텔 TV로 교체합니다.'],
    ['제품 구성', products], ['객실 관리 솔루션', 'LYNK Cloud로 객실 TV를 원격 관리'], ['도입 사례', 'C 리조트 420실 교체'], ['감사합니다', '']]) {
    const slide = deck.addSlide();
    slide.addText(title, { x: 0.5, y: 0.4, w: 9, h: 0.8, fontSize: 28, bold: true });
    if (text) slide.addText(text, { x: 0.5, y: 1.6, w: 9, h: 2, fontSize: 16 });
  }
  return { name: 'B호텔 객실 TV 교체 제안서.pptx', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', buffer: Buffer.from(await deck.write({ outputType: 'nodebuffer' })) };
}
/** 요구서(글 파일) */
const rfpFile = () => ({ name: 'B호텔 제안요청서.txt', mimeType: 'text/plain',
  buffer: Buffer.from('B호텔 제안요청서\n\n1. 과업 개요\nB호텔은 객실 300실의 노후 TV를 교체하고 객실 콘텐츠를 본사에서 원격으로 관리하려 합니다.\n\n2. 요구사항\n- 객실 TV는 55형 이상\n- 설치는 층별로 나눠 진행\n', 'utf8') });

// 다른 화면 검사 · 개발 서버와 의존성 캐시를 나눠 쓰지 않는다(함께 돌면 서로의 캐시를 다시 만들어 화면이 뜨지 않는다)
const server = await createServer({ root: path.join(root, 'app/web'), configFile: path.join(root, 'app/web/vite.config.js'), logLevel: 'error', cacheDir: path.join(root, 'app/web/node_modules/.vite-proposal-chat'),
  server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false } });
let browser;
try {
  await server.listen();
  browser = process.env.BROWSER === 'webkit' ? await webkit.launch({ headless: true }) : await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { headless: true });
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, ...(process.env.SCHEME === 'dark' ? { colorScheme: 'dark' } : {}) }); // SCHEME=dark: 어두운 화면 모드로(사진만 달라진다 — 계약은 같다)
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  await context.route((url) => url.pathname.startsWith('/api/'), api);
  await context.route((url) => url.pathname.startsWith('/img/'), (route) => route.abort()); // 사진은 이 검사의 대상이 아니다(서버 없음)
  let page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await page.locator('.home').waitFor();
  const proposals = () => page.evaluate(async () => (await import('/src/repositories/proposals.js')).getProposals());
  const current = async () => { const route = await page.evaluate(async () => (await import('/src/repositories/proposals.js')).loadUi().route); return (await proposals()).find((p) => p.id === route.id); };
  const shot = (name) => page.screenshot({ path: path.join(out, name + '.png') });
  const startNew = async (mode) => {
    await page.locator('.sidebar').hover({ position: { x: 20, y: 20 } });
    await page.locator('.sb-new').click();
    await page.locator('.nps').waitFor();
    if (mode) { await page.locator(`[data-start-mode="${mode}"]`).click(); await page.locator('.nps').waitFor({ state: 'detached' }); }
    await page.mouse.move(1480, 500);
  };
  const say = async (text) => { await page.locator('#pc-ed').click(); await page.locator('#pc-ed').fill(text); };
  const send = async () => { await page.locator('.pc-send').click(); };

  // ---------------------------------------------------------------- 1) 방식 팝업
  await page.locator('.home-actions .start').click();
  const popup = page.getByRole('dialog', { name: '새 제안서 시작', exact: true });
  await popup.waitFor();
  assert.deepEqual(await popup.locator('.nps-opt b').allTextContents(), ['대화', '스토리보드']);
  assert.equal((await proposals()).length, 0, '방식을 고르기 전에는 제안서를 만들지 않는다');
  await page.mouse.move(1480, 500); await page.waitForTimeout(600); // 사이드바가 접히고 팝업이 다 나타난 뒤에 찍는다
  await shot('01-start-popup');
  await page.keyboard.press('Escape'); await popup.waitFor({ state: 'detached' });
  assert.equal((await proposals()).length, 0);
  await page.locator('.home-actions .start').click(); await page.locator('[data-start-mode="storyboard"]').click();
  await page.locator('#free-ed').waitFor();
  let list = await proposals();
  assert.equal(list.length, 1); assert.equal(list[0].mode, undefined); assert.equal(list[0].chat, undefined);
  assert.equal(await page.locator('.pc-view, [data-chat-view]').count(), 0, '스토리보드로 시작한 제안서에는 보기 전환이 없다');
  pass('새 제안서 시작은 방식 팝업을 먼저 띄우고, 스토리보드는 지금까지처럼 고객 요구사항 팝업으로 시작한다');

  await startNew('chat');
  await page.locator('.pc').waitFor();
  const greetings = await page.evaluate(async () => (await import('/src/domain/proposals/chat.js')).GREETINGS);
  const first = await current();
  assert.equal(first.mode, 'chat'); assert.equal(first.chat.stage, 'intake');
  assert.equal(await page.locator('.pc-msg.bot .pc-b').first().textContent(), greetings[first.chat.greet]);
  // 추천 질문: followup 질문 셋(요구사항 · RFP · 기존 제안서) — 질문만 있다(이름표 · 「이렇게 입력해 보세요」 · 태그 설명 없음), 격자가 아니라 한 줄씩
  const follow = page.locator('.pc-follow .pc-follow-q');
  assert.deepEqual(await follow.evaluateAll((els) => els.map((e) => e.dataset.example)), ['brief', 'rfp', 'deck']);
  assert.equal(await page.locator('.pc-example, .pc-examples, .pc-card-h').count(), 0);
  const greetingText = await page.locator('.pc-msg.bot').first().innerText();
  assert(!/이렇게 입력해 보세요|태그/.test(greetingText), '추천 질문에 설명이 있다: ' + greetingText);
  assert.deepEqual(await follow.evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.tagName.toLowerCase()))), [['svg', 'span'], ['svg', 'span'], ['svg', 'span']], '줄마다 질문만 있다');
  const rows = await follow.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: r.y, bottom: r.bottom, size: parseFloat(getComputedStyle(e).fontSize) }; }));
  assert(rows.every((r, i) => r.x === rows[0].x && (!i || r.y >= rows[i - 1].bottom)), '추천 질문은 한 줄씩 아래로 놓인다: ' + JSON.stringify(rows));
  assert(rows.every((r) => r.size >= 15), '글자를 키웠다: ' + JSON.stringify(rows.map((r) => r.size)));
  // 질문마다 채팅 버블의 테두리가 있다(줄 사이의 밑줄로만 나누지 않는다) — 답 버블과 색이 다르고, 답보다 덜 도드라진다(글의 대비가 낮고 굵지 않다)
  const look = await page.evaluate(() => {
    const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const rgba = (color) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
    const over = (top, base) => { const a = top[3] / 255; return [0, 1, 2].map((i) => Math.round(top[i] * a + base[i] * (1 - a))); };
    const lum = (c) => { const [r, g, b] = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const contrast = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
    const page = over(rgba(getComputedStyle(document.querySelector('.pc')).backgroundColor), [255, 255, 255]);
    const read = (el) => { const s = getComputedStyle(el); const bg = over(rgba(s.backgroundColor), page);
      return { width: s.borderTopWidth, style: s.borderTopStyle, radius: parseFloat(s.borderTopLeftRadius), border: over(rgba(s.borderTopColor), bg).join(','), contrast: Math.round(contrast(over(rgba(s.color), bg), bg) * 100) / 100, weight: Number(s.fontWeight) }; };
    return { answer: read(document.querySelector('.pc-msg.bot .pc-b')), follow: [...document.querySelectorAll('.pc-follow-q')].map(read), lines: [...document.querySelectorAll('.pc-follow li')].map((li) => getComputedStyle(li).borderTopWidth) };
  });
  assert(look.follow.every((f) => f.width === '1px' && f.style === 'solid' && f.radius >= 10), '추천 질문마다 채팅 버블의 테두리가 있다: ' + JSON.stringify(look.follow));
  assert(look.lines.every((w) => w === '0px'), '추천 질문을 밑줄로 나누지 않는다: ' + JSON.stringify(look.lines));
  assert(rows.every((r, i) => !i || r.y >= rows[i - 1].bottom + 4), '버블 사이에 틈이 있다: ' + JSON.stringify(rows));
  assert(look.follow.every((f) => f.border !== look.answer.border), '추천 질문 버블은 답 버블과 색이 다르다: ' + JSON.stringify(look));
  assert(look.follow.every((f) => f.contrast < look.answer.contrast && f.contrast >= 4.5 && f.weight <= 500), '추천 질문은 답보다 덜 도드라지되 읽힌다: ' + JSON.stringify(look));
  assert.deepEqual(await page.locator('.pc-follow-q[data-example-tags] .mention').evaluateAll((els) => [...new Set(els.map((e) => e.dataset.ref.split(':')[0]))].sort()), ['product', 'solution'], '태그는 질문 안에 칩으로 실제로 들어 있다');
  assert.equal((await proposals()).length, 1, '빈 스토리보드 제안서는 새 제안서로 바뀐다');
  assert.equal(await page.locator('.pc').getAttribute('data-chat-stage'), 'intake');
  assert.equal(await page.locator('.pc-view, [data-chat-view]').count(), 0, '대화 화면 위쪽에 대화 | Storyboard 전환이 없다');
  await shot('02-chat-greeting');
  await startNew('chat'); await page.locator('.pc').waitFor();
  const second = await current();
  assert.notEqual(second.id, first.id); assert.equal((await proposals()).length, 1, '인사만 있는 대화는 빈 제안서다');
  assert.equal(second.chat.greet, (first.chat.greet + 1) % greetings.length);
  assert.equal(await page.locator('.pc-msg.bot .pc-b').first().textContent(), greetings[second.chat.greet]);
  pass('대화는 정해진 인사(새 대화마다 다음 문구)와 추천 질문으로 시작하고, 말하기 전의 대화는 빈 제안서로 다뤄진다');

  // ---------------------------------------------------------------- 2) 입력 → 따로 이어지는 세 답(요약 → 제품 · 솔루션 · 서비스 → 샘플 사례)
  // 요구사항 질문: 누르면 태그째 입력칸에 들어간다(보내지 않는다)
  const wantRefs = await follow.nth(0).locator('.mention').evaluateAll((els) => els.map((e) => e.dataset.ref));
  await follow.nth(0).click();
  assert((await page.locator('#pc-ed').innerText()).includes('A 마트'), '추천 질문을 누르면 입력칸에 들어간다(보내지 않는다)');
  assert.deepEqual(await page.locator('#pc-ed .mention[data-ref]').evaluateAll((els) => els.map((e) => e.dataset.ref)), wantRefs);
  assert.equal(wantRefs.length, 2); assert.equal(seen.turns.length, 0);
  // RFP · 기존 제안서 질문: 입력칸에 들어가고 파일 고르기도 함께 열린다. 기존 제안서 질문은 바꿀 제품을 태그하고 있다
  let [chooser] = await Promise.all([page.waitForEvent('filechooser'), follow.nth(1).click()]);
  assert(chooser && (await page.locator('#pc-ed').innerText()).includes('RFP'));
  [chooser] = await Promise.all([page.waitForEvent('filechooser'), follow.nth(2).click()]);
  assert(chooser && /첨부한 제안서를 활용하되/.test(await page.locator('#pc-ed').innerText()));
  assert.deepEqual(await page.locator('#pc-ed .mention[data-ref]').evaluateAll((els) => els.map((e) => e.dataset.ref.split(':')[0])), ['product']);
  assert.equal(await page.locator('.pc-files.pick .pc-file').count(), 0); assert.equal(seen.turns.length, 0);
  pass('추천 질문은 followup 버블 셋(요구사항 · RFP · 기존 제안서)이고, 누르면 태그째 입력칸에 들어간다 — 파일 질문은 파일 고르기도 연다');
  await say('B 버거가 수도권 50개 매장의 메뉴판을 디지털 메뉴보드로 바꾸려고 해요. 본사에서 메뉴를 한 번에 바꾸고 싶어 합니다. ');
  await page.locator('#pc-ed').pressSequentially('@QM65');
  await page.locator('.mmenu .mopt').first().waitFor();
  await page.keyboard.press('Enter');
  await page.locator('#pc-ed .mention[data-ref]').waitFor();
  const tagged = await page.locator('#pc-ed .mention[data-ref]').getAttribute('data-ref');
  assert.match(tagged, /^product:/);
  turnQueue.push({ action: 'brief', reply: '내용을 정리해 볼게요.', customer: 'B 버거', title: 'B 버거 디지털 메뉴보드 제안' });
  const answerCards = async () => (await page.locator('.pc-msg.bot[data-card]').evaluateAll((els) => els.map((e) => e.dataset.card))).filter((c) => c !== 'examples');
  const lock = async () => ({ blocked: await page.locator('.pc').getAttribute('data-chat-blocked'), inert: await page.locator('.pc-foot').evaluate((el) => el.inert), send: await page.locator('.pc-send').isDisabled() });
  const LOCKED = { blocked: '', inert: true, send: true };
  const noteIs = (text) => page.waitForFunction((want) => document.querySelector('.pc-msg.bot[data-typing] .pc-state')?.textContent === want, text);
  hold('summary'); hold('extract'); hold('rank');
  await send();
  // 짧은 답이 먼저 놓이고, 답이 이어지는 동안 입력칸은 잠긴다
  await page.locator('.pc-msg.bot[data-typing="analysis"]').waitFor();
  assert.equal((await page.locator('.pc-msg.bot:not([data-card]):not([data-typing]) .pc-b').allTextContents()).at(-1), '내용을 정리해 볼게요.');
  assert.deepEqual(await answerCards(), []);
  await noteIs('요약하는 중'); assert.deepEqual(await lock(), LOCKED);
  release('summary');
  const summary = page.locator('.pc-msg.bot[data-card="summary"] .pc-summary');
  await summary.locator('.pc-overview').waitFor();
  assert.deepEqual(await answerCards(), ['summary'], '요약이 먼저 따로 놓인다');
  await noteIs('제품 · 솔루션을 찾는 중'); assert.deepEqual(await lock(), LOCKED);
  release('extract');
  const dss = page.locator('.pc-msg.bot[data-card="dss"]');
  await dss.locator('.pc-item').first().waitFor();
  assert.deepEqual(await answerCards(), ['summary', 'dss'], '제품 · 솔루션 · 서비스가 그다음 답이다');
  await noteIs('활용할 사례를 찾는 중'); assert.deepEqual(await lock(), LOCKED);
  release('rank');
  const samples = page.locator('.pc-msg.bot[data-card="samples"]');
  await samples.locator('.pc-sample').first().waitFor();
  assert.deepEqual(await answerCards(), ['summary', 'dss', 'samples'], '샘플 사례가 마지막 답이다');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert.deepEqual(await lock(), { blocked: null, inert: false, send: true }, '답이 끝나면 입력칸이 풀린다(보낼 글이 없어 보내기만 꺼져 있다)');
  assert.equal(await page.locator('.pc-msg.bot[data-typing]').count(), 0);
  const turn = seen.turns[0];
  assert.equal(turn.stage, 'intake'); assert(turn.message.includes('B 버거') && turn.message.includes('@')); assert.equal(turn.context.tagged.length, 1);
  assert.deepEqual(turn.files, []);
  // 앞의 대화는 보내지 않는다 — 서버의 대화 세션이 들고 있다(세션은 첫 턴 전에 인사를 넣어 만든다)
  assert.match(turn.session, /^cs_/); assert.equal('history' in turn, false);
  assert.deepEqual(seen.sessions[0].items.map((i) => i.role), ['assistant']); assert.equal(sessions.get(turn.session).items.at(-1).content, '내용을 정리해 볼게요.');
  let p = await current();
  assert.equal(p.customer, 'B 버거'); assert.equal(p.title, 'B 버거 디지털 메뉴보드 제안'); assert.equal(p.chat.stage, 'ready');
  assert(p.req.free.some((s) => s.ref === tagged) && p.req.free.some((s) => (s.t || '').includes('수도권 50개 매장')), '대화의 글이 고객 요구사항(자유형식)으로 저장된다');
  assert(p.ctx.products.includes(tagged.split(':')[1]), '@태그한 제품이 매칭에 연결된다');
  assert.equal(p.stage, 'match'); assert(p.reqSaved); assert.equal(p.requirementSummary.status, 'ready'); assert.equal(p.matchExtract.status, 'done');
  assert.equal(seen.jobs.filter((j) => j.kind === 'requirements').length, 1);
  // 요약: 이름표 없이 글만(핵심 요구는 세 줄까지)
  assert.equal(await summary.locator('.pc-req li').count(), 3, '핵심 요구는 세 줄까지만');
  // 핵심 요구는 잘리지 않는다(길면 줄바꿈) — 다른 화면의 같은 이름 스타일(.pc-req 한 줄 말줄임)에 묻히지 않는다
  assert.deepEqual(await summary.locator('.pc-req').evaluate((el) => [getComputedStyle(el).whiteSpace, getComputedStyle(el).overflowX, el.scrollWidth <= el.clientWidth + 1]), ['normal', 'visible', true]);
  assert.equal(await summary.locator('header, .pc-card-h').count(), 0); assert(!(await summary.innerText()).includes('요약'), "'요약' 이름표가 없다");
  assert.equal(await summary.locator('[data-industry]').getAttribute('data-industry'), 'fb_qsr');
  // DSS: 「DSS 결과입니다.」 답 아래에 타일 — 나누지 않고 한 줄로, 타일은 사진이고 이름은 그 위에 얹힌다(카드 바탕 없음). 맨 끝에 「+」
  assert.equal(await dss.locator('[data-dss-text]').textContent(), 'DSS 결과입니다.');
  assert.deepEqual(await dss.locator('.pc-item').evaluateAll((els) => els.map((e) => e.dataset.item)), [tagged]);
  assert.equal(await dss.locator('[data-dss], .pc-dss-l, .pc-card-h, header').count(), 0, '제품 · 솔루션 · 서비스로 나누지 않는다');
  const tile = await dss.locator('.pc-item').evaluate((el) => { const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; }; return { item: r(el), thumb: r(el.querySelector('.thumb')), name: r(el.querySelector('b')), pad: getComputedStyle(el).padding }; });
  assert.deepEqual(tile.thumb, tile.item, '타일은 사진 그대로다(카드 바탕 · 여백 없음): ' + JSON.stringify(tile));
  assert(tile.item[2] >= 110 && tile.item[2] <= 136, '타일을 줄였다: ' + JSON.stringify(tile.item));
  assert(tile.name[1] >= tile.item[1] && tile.name[1] + tile.name[3] <= tile.item[1] + tile.item[3] && tile.name[0] >= tile.item[0], '이름은 사진 위에 얹힌다: ' + JSON.stringify(tile));
  // 사진을 불러오지 못해도 글이 겹치지 않는다 — 타일에는 이름이 얹히므로 「이미지 로드 오류」 글은 두지 않고, 표식은 이름 위쪽에 놓인다
  await dss.locator('.pc-item .image-state:not([data-image-state="loading"])').first().waitFor();
  const failed = await dss.locator('.pc-item').evaluate((el) => { const cap = el.querySelector('.image-state-error > span'), icon = el.querySelector('.image-state-error > svg').getBoundingClientRect(), name = el.querySelector('b').getBoundingClientRect();
    return { state: el.querySelector('.image-state').dataset.imageState, caption: getComputedStyle(cap).display, iconBottom: Math.round(icon.bottom), nameTop: Math.round(name.top) }; });
  assert.equal(failed.caption, 'none', '타일 안에는 사진 오류 글을 두지 않는다(이름과 겹친다): ' + JSON.stringify(failed));
  if (failed.state === 'error') assert(failed.iconBottom <= failed.nameTop, '사진 오류 표식은 이름 위쪽에 놓인다: ' + JSON.stringify(failed));
  // 「+」 → 팝업에서 바로 연결 · 해제된다(Storyboard 매칭 팝업과 같은 탐색기) → 닫으면 타일이 바뀌어 있다
  const add = dss.locator('[data-dss-edit]');
  assert(await add.isEnabled()); assert.deepEqual(await dss.locator('.pc-items > *').evaluateAll((els) => els.map((e) => e.className.split(' ')[0])), ['pc-item', 'pc-item-add'], '「+」는 타일 줄의 맨 끝에 있다');
  await add.click();
  const dssPopup = page.locator('.modal.pc-dss-modal'); await dssPopup.waitFor();
  await dssPopup.locator('.ex-row[aria-pressed="false"]').first().waitFor();
  const added = await dssPopup.locator('.ex-row[aria-pressed="false"]').first().getAttribute('aria-label');
  await dssPopup.locator('.ex-row[aria-pressed="false"]').first().click();
  await page.waitForTimeout(200); await shot('03-dss-popup');
  await dssPopup.locator('[data-dss-done]').click(); await dssPopup.waitFor({ state: 'detached' });
  assert.equal(await dss.locator('.pc-item').count(), 2, '팝업에서 더한 항목이 타일로 보인다: ' + added);
  assert.equal((await current()).ctx.products.length, 2);
  // 다시 「+」 → 방금 더한 것을 해제
  await add.click(); await dssPopup.waitFor();
  await dssPopup.locator('.ex-row[aria-pressed="true"]').first().waitFor();
  const linkedRows = dssPopup.locator('.ex-row[aria-pressed="true"]');
  for (let i = await linkedRows.count() - 1; i >= 0; i--) { const label = await linkedRows.nth(i).getAttribute('aria-label'); if (added && label && label.startsWith(added.split(' · ')[0]) && !label.includes(tagged.split(':')[1].toUpperCase())) { await linkedRows.nth(i).click(); break; } }
  await page.keyboard.press('Escape'); await dssPopup.waitFor({ state: 'detached' });
  assert.deepEqual(await dss.locator('.pc-item').evaluateAll((els) => els.map((e) => e.dataset.item)), [tagged], '팝업에서 해제하면 타일도 빠진다');
  // 샘플: 「활용할 만한 샘플입니다.」 답 아래에 샘플의 첫 장만 — 이름 · 고른 이유 · 묶음 이름이 없다. 그 아래 버튼 둘
  assert.equal(await samples.locator('[data-samples-text]').textContent(), '활용할 만한 샘플입니다.');
  assert.equal(await samples.locator('.pc-sample').count(), 2, '활용할 샘플 버티컬 시나리오는 2개');
  assert.equal(seen.rank.length, 1); assert.equal(seen.rank[0].kind, 'scenarios'); assert.equal(seen.rank[0].count, 2);
  assert.deepEqual(p.chat.samples.items.map((x) => x.id), seen.rank[0].candidates.slice(0, 2).map((c) => c.id));
  assert.deepEqual(await samples.locator('.pc-sample').evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.tagName + '.' + c.className))), [['SPAN.pc-sample-th'], ['SPAN.pc-sample-th']], '샘플 카드에는 첫 장만 있다(이름 없음)');
  assert.equal(await samples.locator('.pc-card-h, header, .pc-sample b, .pc-sample button').count(), 0);
  assert.deepEqual(await samples.locator('.pc-sample-go button').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.disabled])), [['선택한 샘플 활용하기', true], ['활용하지 않기', false]], '고르기 전에는 「선택한 샘플 활용하기」가 꺼져 있다');
  assert.equal(await page.locator('.pc').getAttribute('data-chat-stage'), 'ready');
  await samples.locator('.pc-sample-th .slide').first().waitFor(); await page.waitForTimeout(300);
  await shot('03-answers');
  pass('제안 내용을 보내면 요구사항으로 저장되고, 요약 → DSS 결과(타일 · 「+」 팝업) → 활용할 만한 샘플(첫 장 2개)이 하나씩 따로 답으로 이어진다(그동안 입력칸은 잠긴다)');

  // 샘플을 누르면 미리 보기 — 「선택」을 누르면 팝업이 닫히면서 그 샘플이 골라지고 「선택한 샘플 활용하기」가 켜진다(미리 보기는 샘플을 복사하지 않는다)
  await samples.locator('.pc-sample').first().click();
  const preview = page.locator('.modal.sbv'); await preview.waitFor();
  assert.equal(await preview.getByRole('button', { name: '활용하기', exact: true }).count(), 0);
  assert.equal((await preview.locator('[data-use-sample]').textContent()).trim(), '선택');
  await preview.locator('[data-use-sample]').click(); await preview.waitFor({ state: 'detached' });
  assert.equal((await proposals()).length, 1); assert.equal(await page.locator('.pc-compose').count(), 0, '고르기만 한다 — 구성은 시작하지 않는다');
  p = await current();
  assert.equal(p.chat.samples.pick, p.chat.samples.items[0].id); assert.equal(p.chat.stage, 'ready');
  assert.deepEqual(await samples.locator('.pc-sample').evaluateAll((els) => els.map((e) => [e.classList.contains('on'), e.getAttribute('aria-pressed'), !!e.querySelector('.pc-sample-ck')])), [[true, 'true', true], [false, 'false', false]], '고른 샘플에 표시가 붙는다');
  assert(await samples.locator('[data-use-picked]').isEnabled(), '고르면 「선택한 샘플 활용하기」가 켜진다');
  // 다른 샘플을 고르면 그쪽으로 옮겨 간다
  await samples.locator('.pc-sample').nth(1).click(); await preview.waitFor();
  await preview.locator('[data-use-sample]').click(); await preview.waitFor({ state: 'detached' });
  assert.deepEqual(await samples.locator('.pc-sample').evaluateAll((els) => els.map((e) => e.classList.contains('on'))), [false, true]);
  await page.waitForTimeout(200); await shot('03-sample-picked');
  pass('샘플은 첫 장만 보이고, 누르면 미리 보기에서 「선택」한다 — 팝업이 닫히면서 골라지고 「선택한 샘플 활용하기」가 켜진다');

  // ---------------------------------------------------------------- 3) 샘플 없이 → 기본 제안 자동 구성 — 목차 흐름만, 끝나면 「장표 보기」
  assert.equal((await samples.locator('[data-compose="basic"]').textContent()).trim(), '활용하지 않기');
  hold('compose');
  await samples.locator('[data-compose="basic"]').click();
  const compose = page.locator('.pc-compose'); await compose.waitFor();
  // 고른 것은 그 버튼에 표시된다 — 따로 말(「샘플 없이 만들어 주세요」)이나 답 글을 놓지 않고, 「선택됨」 같은 글도 붙이지 않는다. 고르지 않은 쪽은 흐려진다
  const choice = () => page.locator('.pc-sample-go button').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('aria-pressed'), e.classList.contains('on'), !!e.querySelector('svg'), e.disabled]));
  const CHOSE_NONE = [['선택한 샘플 활용하기', 'false', false, false, true], ['활용하지 않기', 'true', true, true, true]];
  assert.deepEqual(await choice(), CHOSE_NONE, '고른 버튼에 표시가 붙는다');
  assert.equal(await samples.locator('.pc-sample.on, .pc-sample-ck').count(), 0, '활용하지 않으면 앞서 골라 둔 샘플의 표시도 걷힌다');
  assert.equal(await page.locator('.pc-msg.me').count(), 1, '버튼으로 고른 것은 따로 말로 남기지 않는다');
  assert.equal(await page.locator('.pc-msg.bot[data-card="compose"] .pc-b').count(), 0, '구성 답에는 글 없이 목차 흐름만 있다');
  assert(!(await samples.innerText()).includes('선택됨'), '「선택됨」 같은 글은 두지 않는다');
  const marks = await page.locator('.pc-sample-go button').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return { opacity: Number(s.opacity), cursor: s.cursor }; }));
  assert(marks[1].opacity === 1 && marks[0].opacity < 0.7, '고른 버튼은 또렷하고 고르지 않은 버튼은 흐리다: ' + JSON.stringify(marks));
  await compose.locator('.tocmf-i[data-state="done"]').first().waitFor({ timeout: 30000 }); // 첫 목차만 끝난 채로 붙잡혀 있다
  await compose.locator('.tocmf-i[data-state="running"]').first().waitFor();
  const flow = () => page.evaluate(async () => { const repo = await import('/src/repositories/proposals.js'); const { storyParts } = await import('/src/services/catalog.js'); return storyParts(repo.getProposal(repo.loadUi().route.id)).map((x) => ({ id: x.id, n: (x.layouts || []).length })); });
  assert.equal(await compose.locator('.tocmf-i').count(), (await flow()).length);
  assert.deepEqual(await lock(), LOCKED, '구성하는 동안 입력칸은 잠긴다');
  // 구성 답에는 목차 흐름만 있다 — 구성 이름 · 장 수 · 만든 장 · 여는 버튼이 없다
  assert.deepEqual(await compose.evaluate((el) => [...el.children].map((c) => c.className.split(' ')[0])), ['lyt-card']);
  const flowText = await compose.innerText();
  assert(!/기본 제안|\d+\s?장|PPT|Storyboard/.test(flowText), '목차 흐름 말고 다른 것이 있다: ' + flowText);
  assert.equal(await page.locator('[data-open-deck], [data-deck-slide], .pc-view, [data-chat-view], .board').count(), 0, '구성하는 동안에는 장표 · Storyboard 를 볼 길이 없다');
  // 끝난 목차의 버블만 누를 수 있다 → 그 버블 자리에 그 목차의 장이 세로로 뜬다
  assert.equal(await compose.locator('.tocmf-i[data-state="done"] button.node').count(), 1);
  assert.equal(await compose.locator('.tocmf-i:not([data-state="done"]) button').count(), 0);
  const doneBubble = compose.locator('.tocmf-i[data-state="done"]').first();
  const donePart = await doneBubble.getAttribute('data-part-id');
  await doneBubble.locator('button.node').click();
  const pop = page.locator('.pc-pop'); await pop.waitFor();
  assert.equal(await pop.getAttribute('data-part-sheets'), donePart);
  const made = (await flow()).find((x) => x.id === donePart).n;
  assert(made >= 2); assert.equal(await pop.locator('.pc-pop-sheet').count(), made);
  await pop.locator('.pc-pop-sheet .slide').first().waitFor();
  const [bb, pb] = [await doneBubble.boundingBox(), await pop.boundingBox()];
  assert(Math.abs(pb.y - (bb.y + bb.height)) <= 12 || Math.abs(pb.y + pb.height - bb.y) <= 12, '팝업은 버블 바로 아래(자리가 없으면 위)에 뜬다: ' + JSON.stringify([bb, pb]));
  assert(pb.x <= bb.x + bb.width / 2 && pb.x + pb.width >= bb.x + bb.width / 2, '팝업은 버블의 가로 자리에 뜬다: ' + JSON.stringify([bb, pb]));
  assert.equal(await pop.locator('.pc-pop-list').evaluate((el) => getComputedStyle(el).overflowY), 'auto');
  assert(await pop.locator('.pc-pop-sheet').evaluateAll((els) => els.every((e, i) => !i || e.getBoundingClientRect().top >= els[i - 1].getBoundingClientRect().bottom)), '장은 세로로 놓인다');
  // 장에 마우스를 올리면 상세 hover(Storyboard 의 장 카드와 같은 큰 미리 보기)
  await pop.locator('.pc-pop-sheet').first().hover();
  const hover = page.locator('.hovercard'); await hover.waitFor();
  await hover.locator('.slide').waitFor();
  assert((await hover.boundingBox()).width > pb.width * 1.5, '상세 hover 는 장을 크게 보여 준다');
  await page.waitForTimeout(300); await shot('04-part-sheets');
  await page.mouse.move(1480, 980); await hover.waitFor({ state: 'detached' });
  await page.keyboard.press('Escape'); await pop.waitFor({ state: 'detached' });
  // 버블 칸 어디를 눌러도(원 · 이름 · 그 둘레) 열린다 — 누르는 자리가 원보다 넓다
  const col = await doneBubble.boundingBox(); const circle = await doneBubble.locator('.node').boundingBox();
  assert(circle.width >= 40, '버블을 키웠다: ' + circle.width);
  await page.mouse.click(col.x + 6, col.y + col.height - 4); await pop.waitFor();
  await page.mouse.click(col.x + 6, col.y + col.height - 4); await pop.waitFor({ state: 'detached' }); // 다시 누르면 닫힌다
  await doneBubble.locator('.node-name').click(); await pop.waitFor();
  await page.keyboard.press('Escape'); await pop.waitFor({ state: 'detached' });
  pass('구성 답에는 목차 흐름만 있고 구성하는 동안에는 장표를 볼 수 없다 — 끝난 버블을 누르면 그 자리에 그 목차의 장이 세로로 뜨고, 장에 마우스를 올리면 상세 hover 가 뜬다');

  release('compose');
  const deckMsg = page.locator('.pc-msg.bot[data-card="deck"]'); await deckMsg.waitFor({ timeout: 30000 });
  const job = seen.jobs.find((j) => j.kind === 'compose');
  assert(job && job.step === 'auto'); assert.equal(job.template.vertical, 'fb_qsr');
  assert(job.template.id === 'basic' || job.template.id.startsWith('basic~'), '샘플을 고르지 않으면 「기본 제안」 구성(연결한 DSS 로 파트를 뺀 변형)');
  p = await current();
  const basicId = p.id;
  assert.equal(p.layoutPlan.tpl, job.template.id); assert.equal(p.chat.plan.kind, 'basic'); assert.equal(p.chat.plan.tpl, job.template.id);
  assert.equal(p.stage, 'story'); assert.equal(p.chat.stage, 'done');
  const bubbles = p.parts.filter((s) => !s.deck);
  assert(bubbles.length >= 4 && bubbles.every((s) => s.layouts.length > 0 && s.agent && s.agent.source === 'template'));
  assert(bubbles.some((s) => s.agent.toc === 'space') && !bubbles.some((s) => s.agent.toc === 'sol'), '연결한 DSS(제품만)에 맞게 솔루션 제안은 빠지고 제품 제안은 들어간다');
  // 끝나면 「장표 보기」 버튼만 든 답이 따로 놓인다
  assert.deepEqual(await answerCards(), ['summary', 'dss', 'samples', 'compose', 'deck']);
  assert.equal((await deckMsg.locator('.pc-b-w').innerText()).trim(), '장표 보기'); assert.equal(await deckMsg.locator('.pc-b').count(), 0);
  assert.equal(await compose.getAttribute('data-compose-state'), 'done');
  assert.equal(await compose.locator('.tocmf-i[data-state="done"] button.node').count(), await compose.locator('.tocmf-i').count(), '끝난 뒤에는 모든 버블을 누를 수 있다');
  // 끝났다는 소식은 「장표 보기」 답 하나다 — 위쪽 알림(목차 · 장 수)이나 실패 알림이 뜨지 않는다
  await page.waitForTimeout(400);
  const notice = (await page.locator('.pr-status').innerText()).trim();
  assert(!/구성했|구성하지 못|\d+\s?장/.test(notice), '위쪽 알림: ' + notice);
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert.equal(await page.locator('.pc').getAttribute('data-chat-stage'), 'done');
  assert(await samples.locator('[data-compose="basic"]').isDisabled(), '구성한 뒤에는(내용을 고치기 전에는) 다시 시작하지 않는다');
  assert.deepEqual(await choice(), CHOSE_NONE, '구성이 끝난 뒤에도 고른 표시는 남는다');
  await shot('04-compose-done');
  // 「장표 보기」 → 팝업이 표지부터 열린다 — 위의 탭: PPT 슬라이드(먼저) | Storyboard
  const deckOrder = await page.evaluate(async () => { const repo = await import('/src/repositories/proposals.js'); const { deckOrder } = await import('/src/services/catalog.js'); return deckOrder(repo.getProposal(repo.loadUi().route.id)).map((z) => z.x.uid); });
  assert(deckOrder.length > bubbles.length);
  await deckMsg.locator('[data-open-deck]').click();
  const popupDeck = page.locator('.modal.pdk'); await popupDeck.waitFor();
  assert.deepEqual(await popupDeck.locator('[data-deck-tab]').evaluateAll((els) => els.map((e) => [e.dataset.deckTab, e.textContent, e.getAttribute('aria-selected')])), [['sheet', 'PPT 슬라이드', 'true'], ['story', 'Storyboard', 'false']]);
  assert.equal(await popupDeck.locator('.sbs-th').count(), deckOrder.length);
  assert.equal(await popupDeck.locator('.sbs-th[aria-current="true"] .n').textContent(), '1', '표지부터 열린다');
  await popupDeck.locator('.sbs-sheet .slide').waitFor();
  await page.keyboard.press('ArrowRight');
  assert.equal(await popupDeck.locator('.sbs-th[aria-current="true"] .n').textContent(), '2', '← → 로 장을 넘긴다');
  await page.waitForTimeout(400); await shot('05-deck-popup');
  await popupDeck.locator('[data-deck-tab="story"]').click();
  await popupDeck.locator('.board .col').first().waitFor();
  assert.equal(await popupDeck.locator('.board .col').count(), bubbles.length, 'Storyboard 탭에 같은 목차가 버블로 보인다');
  const sizeA = await popupDeck.boundingBox();
  await popupDeck.locator('[data-deck-tab="sheet"]').click(); await popupDeck.locator('.sbs').waitFor();
  const sizeB = await popupDeck.boundingBox();
  assert.deepEqual([Math.round(sizeA.width), Math.round(sizeA.height)], [Math.round(sizeB.width), Math.round(sizeB.height)], '팝업 크기는 탭과 상관없이 같다');
  await popupDeck.locator('[data-deck-tab="story"]').click(); await popupDeck.locator('.board .col').first().waitFor();
  await page.waitForTimeout(300); await shot('05-deck-popup-storyboard');
  // 대화에서는 장표 · Storyboard 를 팝업으로만 본다 — Storyboard 화면으로 넘어가는 길(팝업의 버튼 · 화면 위쪽 전환)이 없다
  assert.equal(await popupDeck.locator('[data-deck-edit]').count(), 0); assert.equal(await popupDeck.locator('[data-deck-export]').count(), 1);
  await popupDeck.getByRole('button', { name: '닫기', exact: true }).last().click(); await popupDeck.waitFor({ state: 'detached' });
  assert.equal(await page.locator('.pc-view, [data-chat-view]').count(), 0);
  await page.reload(); await page.locator('.pc-compose').waitFor();
  assert.equal(await page.locator('.canvas-wrap, .board').count(), 0, '새로 고쳐도 대화 화면이다');
  assert.equal(await page.locator('.pc-msg.me').count(), 1, '대화 기록은 제안서에 남는다(내용 — 버튼으로 고른 것은 말로 남기지 않는다)');
  assert.deepEqual(await choice(), CHOSE_NONE, '새로 고쳐도 고른 표시는 남는다');
  assert.equal(await page.locator('[data-open-deck]').count(), 1, '「장표 보기」 답은 한 번만 놓인다');
  pass('샘플을 고르지 않으면 「기본 제안」 구성으로 바로 자동 구성하고, 끝나면 「장표 보기」 버튼만 든 답이 따로 놓인다 — 누르면 팝업(PPT 슬라이드 | Storyboard 탭), 화면 전환은 없다');

  // 다시 열기 — WebKit 검사 빌드는 오래 쓴 탭을 다시 불러올 때 엔진 단언(Navigation::initializeForNewWindow)으로 죽는다(화면 코드와 무관 — 새 탭은 괜찮다). 그래서 WebKit 에서는 새 탭으로 연다
  const origin = new URL(page.url()).origin;
  const reopen = async (url) => {
    if (process.env.BROWSER !== 'webkit') { await page.goto(url); return; }
    const old = page;
    page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message));
    await old.close().catch(() => {});
    await page.goto(url);
  };

  // ---------------------------------------------------------------- 3-2) 지원하지 않는 말 → others: 정해진 문장 + 「기능 요청하기」
  await page.locator('.pc[data-chat-stage="done"]').waitFor(); // 새로 고친 뒤 구성 작업 상태를 다시 읽을 때까지
  await say('만든 제안서 보여 줘'); await send();              // (흉내 낸 서버는 답을 정해 두지 않으면 others 로 답한다)
  const others = page.locator('.pc-msg.bot[data-card="others"]').last(); await others.waitFor();
  assert.equal((await others.locator('.pc-b').textContent()).trim(), '현재는 처리할 수 없습니다. 개발자에게 요청하세요.');
  assert.deepEqual(await others.locator('button').evaluateAll((els) => els.map((e) => e.textContent.trim())), ['기능 요청하기']);
  assert.equal(seen.turns.at(-1).stage, 'done'); assert.equal(seen.turns.at(-1).context.composed, true);
  assert.equal(await page.locator('.modal.pdk').count(), 0, '지원하지 않는 말로는 아무것도 열리지 않는다');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  await others.locator('[data-feature-request]').click();
  const voice = page.locator('#customer-voice-popup'); await voice.waitFor();
  assert.equal(await voice.locator('textarea').inputValue(), '[기능 요청] 만든 제안서 보여 줘', '그 말을 채운 「사용자님의 목소리」 창이 열린다');
  await page.waitForTimeout(300); await shot('03-others-request');
  await voice.locator('button[type=submit]').click(); await voice.waitFor({ state: 'detached' });
  assert.equal(seen.voice.length, 1); assert.equal(seen.voice[0].message, '[기능 요청] 만든 제안서 보여 줘'); assert.equal(seen.voice[0].context.kind, 'feature_request');
  await others.locator('[data-feature-request][aria-pressed="true"]').waitFor();
  assert(await others.locator('[data-feature-request]').isDisabled() && await others.locator('[data-feature-request] svg').count() === 1, '보낸 요청은 그 버튼에 표시된다');
  pass('지원하지 않는 말에는 정해진 문장과 「기능 요청하기」로 답하고, 누르면 그 말을 채운 「사용자님의 목소리」 창이 열린다');

  // 구성한 뒤에 내용을 고치면 답이 다시 이어지고(가장 최근 것만 남는다), 고친 내용으로 다시 구성할 수 있다
  turnQueue.push({ action: 'revise', reply: '바뀐 내용으로 다시 정리할게요.' });
  await say('메뉴보드는 매장마다 3대씩 놓습니다.'); await send();
  const AGAIN = ['compose', 'deck', 'others', 'summary', 'dss', 'samples'];
  for (let i = 0; i < 150 && JSON.stringify(await answerCards()) !== JSON.stringify(AGAIN); i++) await page.waitForTimeout(200);
  assert.deepEqual(await answerCards(), AGAIN);
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert.equal(await page.locator('.pc').getAttribute('data-chat-stage'), 'ready'); assert.equal(seen.turns.at(-1).stage, 'done');
  assert(await page.locator('[data-compose="basic"]').isEnabled(), '고친 내용으로 다시 구성할 수 있다');
  assert.equal(await page.locator('.pc-sample-go button[aria-pressed="true"], .pc-sample-go button.on').count(), 0, '내용을 고치면 앞서 고른 표시는 걷힌다(다시 고른다)');
  assert(await page.locator('[data-open-deck]').isEnabled(), '앞서 만든 장표는 그대로 볼 수 있다');
  pass('구성한 뒤에 내용을 고치면 요약 · 제품과 솔루션 · 샘플 사례가 다시 이어지고, 고친 내용으로 다시 구성할 수 있다');

  // ---------------------------------------------------------------- 3-3) DSS 추천 질문 — 맞는 샘플 사례를 먼저 찾고 그 안의 제품 · 솔루션으로 답한다(@태그)
  await startNew('chat'); await page.locator('.pc').waitFor();
  turnQueue.push({ action: 'recommend', reply: '맞는 제품과 사례를 찾아볼게요.' });
  hold('recommend');
  await say('호텔 로비에는 어떤 제품이 좋아?'); await send();
  await page.locator('.pc-msg.bot[data-typing="recommend"]').waitFor({ timeout: 30000 });
  assert.deepEqual(await lock(), LOCKED, '추천을 찾는 동안 입력칸은 잠긴다');
  release('recommend');
  const rec = page.locator('.pc-msg.bot[data-card="recommend"]'); await rec.waitFor({ timeout: 30000 });
  const recAsk = seen.recommend.at(-1);
  assert.equal(recAsk.request, '호텔 로비에는 어떤 제품이 좋아?'); assert(recAsk.industry, '업종을 질문에서 읽는다');
  assert(recAsk.scenarios.length >= 1 && recAsk.scenarios.length <= 2, '맞는 샘플 사례를 먼저 찾는다(최대 2개): ' + recAsk.scenarios.length);
  p = await current();
  const recCard = p.chat.msgs.at(-1).card;
  const usedBySamples = await page.evaluate(async (ids) => {
    const { SC } = await import('/src/domain/templates/scenarios.js');
    return ids.flatMap((id) => [...(SC[id].products || []).map((x) => 'product:' + x), ...(SC[id].solutions || []).map((x) => 'solution:' + x), ...(SC[id].subs || []).map((x) => 'subscription:' + x)]);
  }, recCard.samples);
  assert(recAsk.candidates.length >= 3 && recAsk.candidates.every((c) => usedBySamples.includes(c.ref) && c.name && c.used_in.length >= 1), '후보는 그 샘플 사례가 실제로 쓴 것이다');
  const picked3 = await rec.locator('.pc-picks li').evaluateAll((els) => els.map((e) => ({ ref: e.dataset.pick, tag: e.querySelector('.mention') && e.querySelector('.mention').dataset.ref, why: e.querySelector(':scope > span:last-child').textContent })));
  assert.equal(picked3.length, 3); assert(picked3.every((x) => x.ref === x.tag && x.why), '고른 것마다 @태그와 이유가 한 줄씩 있다: ' + JSON.stringify(picked3));
  assert.deepEqual(picked3.map((x) => x.ref), recAsk.candidates.slice(0, 3).map((c) => c.ref));
  assert.equal((await rec.locator('.pc-b').first().textContent()).trim(), '로비의 안내와 운영에 맞는 것을 골랐어요.');
  const recSamples = await rec.locator('.pc-sample').count();
  assert(recSamples >= 1 && recSamples <= 2 && recSamples === recCard.samples.length, '맞는 샘플 사례를 최대 두 개 보여 준다');
  assert.equal(p.chat.stage, 'intake'); assert.deepEqual(p.ctx.products, []); assert.deepEqual(p.req.free, [], '추천은 알려 주기만 한다 — 제안서를 바꾸지 않는다');
  assert(sessions.get(seen.turns.at(-1).session).items.at(-1).content.startsWith('추천: @'), '무엇을 추천했는지 서버 세션에 남긴다');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  await rec.locator('.pc-sample .slide').first().waitFor(); await page.waitForTimeout(300); await shot('03-recommend');
  await rec.locator('.pc-sample').first().click();
  const recPreview = page.locator('.modal.sbv'); await recPreview.waitFor();
  assert.equal(await recPreview.locator('[data-use-sample]').count(), 0, '추천의 샘플은 보기만 한다(「선택」 없음)');
  await page.keyboard.press('Escape'); await recPreview.waitFor({ state: 'detached' });
  // 업종: 질문에 적힌 업종을 쓴다(한 줄 질문이라 낱말 하나로도) — 요구사항을 받기 전에는 새 제안서의 기본 업종을 쓰지 않는다
  const industryName = await page.evaluate(async () => { const { IND } = await import('/src/services/catalog.js'); return { MD: IND.MD.name, HT: IND.HT.name }; });
  assert.equal(recAsk.industry, industryName.HT);
  const cards = (n) => page.waitForFunction((want) => document.querySelectorAll('.pc-msg.bot[data-card="recommend"]').length === want && !document.querySelector('.pc[data-chat-blocked]'), n, { timeout: 30000 });
  turnQueue.push({ action: 'recommend', reply: '맞는 제품과 사례를 찾아볼게요.' });
  await say('병원 대기실에 맞는 제품 알려줘'); await send(); await cards(2);
  assert.equal(seen.recommend.length, 2); assert.equal(seen.recommend.at(-1).industry, industryName.MD, '낱말 하나(「병원」)로도 업종을 읽는다');
  // 업종을 말하지 않은 질문: 업종 없이 찾는다. 고른 것이 없다는 답은 모델의 말을 그대로 보여 주고 @태그 목록은 없다
  turnQueue.push({ action: 'recommend', reply: '맞는 제품과 사례를 찾아볼게요.' });
  recommendQueue.push({ picks: [], reply: '맞는 것을 찾지 못했어요. 쓰려는 곳을 알려 주시면 다시 찾아볼게요.' });
  await say('회의실에 놓을 디스플레이 추천해줘'); await send(); await cards(3);
  assert.equal(seen.recommend.length, 3); assert.equal(seen.recommend.at(-1).industry, '', '업종을 말하지 않았으면 업종 없이 찾는다(새 제안서의 기본 업종이 아니다)');
  const none = page.locator('.pc-msg.bot[data-card="recommend"]').last();
  assert.equal((await none.locator('.pc-b').first().textContent()).trim(), '맞는 것을 찾지 못했어요. 쓰려는 곳을 알려 주시면 다시 찾아볼게요.');
  assert.equal(await none.locator('.pc-picks').count(), 0);
  pass('DSS 추천 질문에는 맞는 샘플 사례를 먼저 찾아 그 사례가 쓴 제품 · 솔루션을 @태그와 이유로 답하고, 샘플 사례를 최대 두 개 보여 준다 — 업종은 질문에서 읽고, 고른 것이 없으면 그렇게 답한다');

  // ---------------------------------------------------------------- 4) 파일을 첨부하면 요구서인지 제안서인지만 가려 확인받는다 — 「예」 하나(아니면 입력한다)
  // 4-1) 요구서 → 「예」 → 요구사항으로 만드는 흐름(요약 → DSS → 샘플) · 요약의 「상세」(읽은 내용 · 원본 파일)
  await startNew('chat'); await page.locator('.pc').waitFor();
  await page.locator('.pc-foot input[type=file]').setInputFiles(rfpFile());
  await page.locator('.pc-files.pick .pc-file').waitFor();
  turnQueue.push({ action: 'confirm_file', file_kind: 'requirements' });
  await send();
  const confirm = page.locator('.pc-msg.bot[data-card="file-confirm"]'); await confirm.waitFor();
  const fileTurn = seen.turns.at(-1);
  assert.equal(fileTurn.message, ''); assert.equal(fileTurn.files.length, 1); assert.equal(fileTurn.files[0].type, 'txt');
  assert(fileTurn.files[0].head.includes('제안요청서'), '서버에는 파일의 첫 부분만 간다');
  assert.equal((await confirm.locator('.pc-b').textContent()).trim(), '첨부하신 「B호텔 제안요청서.txt」 파일은 요구서로 보여요. 요구서가 맞나요?');
  assert.deepEqual(await confirm.locator('button').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.disabled])), [['예', false]], '버튼은 「예」 하나다');
  p = await current();
  assert.deepEqual(p.req.free, [], '확인받기 전에는 요구사항에 넣지 않는다'); assert.equal(p.chat.stage, 'intake');
  assert.equal(p.chat.pending.kind, 'file'); assert.equal(p.chat.pending.file_kind, 'requirements');
  assert.deepEqual(await lock(), { blocked: null, inert: false, send: true }, '아니면 입력할 수 있다');
  await page.waitForTimeout(200); await shot('06-file-confirm');
  turnQueue.push({ action: 'file_yes', file_kind: 'requirements', reply: '요구서 내용으로 정리할게요.', customer: 'B 호텔', title: 'B 호텔 객실 TV 교체 제안' });
  await confirm.locator('[data-file-yes]').click();
  await page.locator('.pc-summary .pc-overview').waitFor({ timeout: 30000 });
  const yesTurn = seen.turns.at(-1);
  assert.equal(yesTurn.intent, 'file_yes'); assert.equal(yesTurn.message, ''); assert.equal(yesTurn.session, fileTurn.session, '같은 세션으로 이어진다');
  assert.equal('history' in yesTurn, false, '앞의 대화는 서버 세션이 들고 있다'); assert.equal(seen.pendings.at(-1).kind, 'file', '그 답은 물어 둔 맥락에서 읽힌다');
  assert.equal(await page.locator('.pc-msg.me').count(), 1, '「예」는 말로 남기지 않는다(올린 파일의 말만 있다)');
  assert.deepEqual(await page.locator('[data-file-yes]').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-pressed'), e.disabled, !!e.querySelector('svg')])), [['true', true, true]], '누른 「예」는 그 버튼에 표시된다');
  p = await current();
  assert.equal(p.customer, 'B 호텔'); assert.equal(p.title, 'B 호텔 객실 TV 교체 제안'); assert.equal(p.chat.pending, undefined);
  assert(p.req.free.map((s) => s.t || '').join('').includes('객실 300실의 노후 TV'), '요구서의 내용이 요구사항에 들어간다');
  assert.equal(p.req.files.length, 1); assert(p.req.files[0].blob, '올린 원본을 보관한 id 가 첨부 기록에 남는다');
  await page.locator('.pc-msg.bot[data-card="samples"] .pc-sample').first().waitFor({ timeout: 30000 });
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert.deepEqual(await answerCards(), ['file-confirm', 'summary', 'dss', 'samples'], '요구서는 요구사항으로 만드는 흐름으로 이어진다');
  // 요약의 「상세」 — 읽은 내용 | 원본 파일
  await page.locator('[data-source-detail]').click();
  const src = page.locator('.modal.pc-src-modal'); await src.waitFor();
  assert.deepEqual(await src.locator('[data-src-tab]').evaluateAll((els) => els.map((e) => [e.textContent, e.getAttribute('aria-selected')])), [['읽은 내용', 'true'], ['원본 파일', 'false']]);
  assert((await src.locator('[data-src-panel="text"] pre').textContent()).includes('객실 300실의 노후 TV'), '파일에서 읽은 글이 보인다');
  await src.locator('[data-src-tab="file"]').click();
  await src.locator('[data-src-download]').waitFor();
  assert.equal(await src.locator('[data-src-download]').getAttribute('download'), 'B호텔 제안요청서.txt', '원본 파일을 내려받을 수 있다');
  assert((await src.locator('.pc-src-raw pre').textContent()).startsWith('B호텔 제안요청서'), '글로 된 파일은 원본의 글을 그대로 보여 준다');
  await page.waitForTimeout(300); await shot('06-source-detail');
  await page.keyboard.press('Escape'); await src.waitFor({ state: 'detached' });
  pass('첨부한 파일은 요구서인지 제안서인지만 가려 「예」로 확인받고, 요구서는 요구사항으로 이어진다 — 요약의 「상세」에서 읽은 내용과 원본 파일을 본다');

  // 4-2) 제안서 → 말로 바로잡기(물어 둔 맥락은 서버 세션이 든다) → 백그라운드 복원 → 「어떻게 활용할까요?」 → 내용만 참고(지식 베이스)
  await startNew('chat'); await page.locator('.pc').waitFor();
  await page.locator('.pc-foot input[type=file]').setInputFiles(await deckFile());
  await page.locator('.pc-files.pick .pc-file').waitFor();
  turnQueue.push({ action: 'confirm_file', file_kind: 'requirements' });   // 잘못 가렸다
  await send();
  await page.locator('.pc-msg.bot[data-card="file-confirm"]').waitFor();
  turnQueue.push({ action: 'file_fix', file_kind: 'proposal', reply: '제안서를 읽어 올게요.', customer: 'B 호텔', title: 'B 호텔 객실 TV 교체 제안' });
  turnQueue.push({ action: 'ask_deck_use' });   // 다 읽은 뒤(event deck_loaded): 어떻게 쓸지 아직 말하지 않았다
  await say('아니요 이건 제안서예요'); await send();
  const use = page.locator('.pc-msg.bot[data-card="deck-use"]'); await use.waitFor({ timeout: 30000 });
  const fixTurn = seen.turns.at(-2), loadedTurn = seen.turns.at(-1);
  assert.equal(fixTurn.message, '아니요 이건 제안서예요'); assert.deepEqual(fixTurn.files, []); assert.equal(seen.pendings.at(-2).file_kind, 'requirements');
  assert.equal(loadedTurn.event, 'deck_loaded'); assert.equal(loadedTurn.context.deck.slides, 7); assert.equal(loadedTurn.session, fixTurn.session);
  assert.equal((await use.locator('.pc-b').textContent()).trim(), '제안서를 불러왔어요. 어떻게 활용할까요?');
  assert.deepEqual(await use.locator('.pc-follow-q').evaluateAll((els) => els.map((e) => e.dataset.example)), ['use_deck', 'use_content'], '쓰임은 두 가지다');
  assert.deepEqual(await page.locator('[data-file-yes]').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-pressed'), e.disabled])), [['false', true]], '말로 바로잡았으면 「예」는 흐려진다');
  assert.equal((await current()).chat.pending.kind, 'deck_use');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  // 복원은 백그라운드로 돈다 — 끝나면 복원본이 데이터로만 보관된다(제안서에 놓이지 않고 「내 템플릿」에도 들어가지 않는다)
  for (let i = 0; i < 200 && (((p = await current()).chat.deck || {}).restore || {}).status !== 'done'; i++) await page.waitForTimeout(200);
  assert.equal(p.chat.deck.restore.status, 'done', '복원이 끝난다: ' + JSON.stringify(p.chat.deck.restore)); assert.equal(p.parts.length, 0);
  const stored = await page.evaluate(async (id) => {
    const { loadDeck } = await import('/src/repositories/chat-decks.js'); const { myList } = await import('/src/repositories/templates.js');
    const deck = await loadDeck(id);
    return { n: deck.slides.length, kind: deck.kind, html: deck.slides[2].html.slice(0, 160), text: deck.slides[2].text, f: deck.slides[2].f, my: myList().length };
  }, p.chat.deck.id);
  assert.equal(stored.n, 7); assert.equal(stored.kind, 'pptx'); assert(stored.html.includes('data-my="pptx"') && /^L_MY_DK/.test(stored.f));
  assert(stored.text.includes('B호텔 300개 객실'), '복원본은 장마다의 레이아웃과 글을 가진다'); assert.equal(stored.my, 0, '「내 템플릿」에는 넣지 않는다');
  await page.waitForTimeout(200); await shot('07-deck-use');
  // 「내용만 참고」 — 누르면 입력칸에 들어가고, 보내면 장마다의 글에서 지식 베이스를 뽑아 요구사항으로 만든다
  await use.locator('.pc-follow-q[data-example="use_content"]').click();
  assert.equal((await page.locator('#pc-ed').innerText()).trim(), '내용만 참고해서 새 제안서를 만들어 주세요.');
  turnQueue.push({ action: 'use_content', reply: '내용만 정리해 참고할게요.' });
  await send();
  await page.locator('.pc-summary .pc-overview').waitFor({ timeout: 30000 });
  assert.equal(seen.pendings.at(-1).kind, 'deck_use'); assert.equal(seen.knowledge.length, 1); assert.equal(seen.knowledge[0].slides.length, 7);
  p = await current();
  assert.equal(p.chat.deck.use, 'content'); assert(p.chat.deck.kb.sections.length >= 3); assert.equal(p.chat.pending, undefined);
  const kbText = p.req.free.map((s) => s.t || '').join('');
  assert(kbText.includes('## 고객 현황') && kbText.includes('[3쪽] 제안 개요') && kbText.includes('- B호텔 300개 객실') && kbText.includes('## 제안 내용') && kbText.includes('## 도입 사례'), '지식은 갈래별로 묶여 요구사항에 들어간다: ' + kbText.slice(0, 300));
  assert(kbText.includes('## 제품 · 솔루션') && kbText.includes('LYNK Cloud') && !kbText.includes('감사합니다'), '이름이 적힌 제품 · 솔루션을 모으고 표지 · 간지는 넣지 않는다');
  assert.equal(p.parts.length, 0, '복원한 장표는 쓰지 않는다'); assert.equal(p.chat.stage, 'ready');
  await page.locator('.pc-msg.bot[data-card="samples"] .pc-sample').first().waitFor({ timeout: 30000 });
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  // 상세: 올린 제안서의 원본을 장마다 그려 보여 준다
  await page.locator('[data-source-detail]').click(); await src.waitFor();
  await src.locator('[data-src-tab="file"]').click();
  await src.locator('.pc-src-slide .slide').first().waitFor({ timeout: 30000 });
  assert.equal(await src.locator('.pc-src-slide').count(), 7);
  await page.waitForTimeout(400); await shot('07-deck-source');
  await page.keyboard.press('Escape'); await src.waitFor({ state: 'detached' });
  pass('제안서는 말로 바로잡아도 그 맥락에서 읽히고, 읽은 뒤 백그라운드로 복원해 데이터로 보관하며 어떻게 활용할지 묻는다 — 「내용만 참고」는 장마다의 글에서 지식 베이스를 뽑아 요구사항으로 만든다');

  // 4-3) 추천 질문 「첨부한 제안서를 활용하되 제품을 @… 로 바꿔서」 — 이미 말한 쓰임은 다시 묻지 않고, 복원한 장표를 원본 순서 그대로 놓는다(제품 이름 · 모델 코드만 바꾼다)
  await startNew('chat'); await page.locator('.pc').waitFor();
  const [deckChooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.pc-follow-q[data-example="deck"]').click()]);
  const wantProduct = (await page.locator('#pc-ed .mention[data-ref]').getAttribute('data-ref')).split(':')[1];
  const swap = await page.evaluate(async (want) => {
    const { productKinds } = await import('/src/services/proposal-chat/sample-adapt.js'); const { ACTIVE_PRODUCTS, P } = await import('/src/services/catalog.js');
    // 대표 코드가 아닌 크기별 코드(models)를 적는다 — 올린 제안서에는 55형 코드처럼 대표가 아닌 코드가 적혀 있다
    const kinds = productKinds(want); const same = ACTIVE_PRODUCTS.filter((x) => x.id !== want && x.model && productKinds(x.id).some((k) => kinds.includes(k)));
    const hit = same.find((x) => (x.models || []).some((m) => m !== x.model)) || same[0];
    return hit ? { other: hit.id, otherModel: (hit.models || []).filter((m) => m !== hit.model).at(-1) || hit.model, wantModel: P[want].model } : null;
  }, wantProduct);
  assert(swap && swap.wantModel, 'the fixture needs another product of the same 품목 as the tagged one');
  await deckChooser.setFiles(await deckFile(`스탠다드 객실에 ${swap.otherModel} 300대를 놓습니다.`));
  await page.locator('.pc-files.pick .pc-file').waitFor();
  turnQueue.push({ action: 'confirm_file', file_kind: 'proposal' });
  await send();
  await page.locator('.pc-msg.bot[data-card="file-confirm"]').waitFor();
  assert.equal((await page.locator('.pc-msg.bot[data-card="file-confirm"] .pc-b').textContent()).trim(), '첨부하신 「B호텔 객실 TV 교체 제안서.pptx」 파일은 제안서로 보여요. 제안서가 맞나요?');
  turnQueue.push({ action: 'file_yes', file_kind: 'proposal', reply: '제안서를 읽어 올게요.', customer: 'B 호텔', title: 'B 호텔 객실 TV 교체 제안' });
  turnQueue.push({ action: 'use_deck', reply: '제안서의 장표를 살려 제품만 바꿀게요.' });   // 다 읽은 뒤: 쓰임은 이미 말했다 → 묻지 않는다
  hold('deckPlan');
  await page.locator('[data-file-yes]').click();
  // 복원하는 동안: 구성 답에는 목차 흐름만(진행 중) 있고 입력칸은 잠긴다
  const restoring = page.locator('.pc-compose'); await restoring.waitFor({ timeout: 30000 });
  assert.deepEqual(await lock(), LOCKED);
  assert.equal(await page.locator('.pc-msg.bot[data-card="deck-use"]').count(), 0, '이미 말한 쓰임은 다시 묻지 않는다');
  release('deckPlan');
  await page.locator('.pc-msg.bot[data-card="deck"]').waitFor({ timeout: 60000 });
  const usedTurn = seen.turns.at(-1);
  assert.equal(usedTurn.event, 'deck_loaded');
  assert(sessions.get(usedTurn.session).items.some((i) => i.role === 'user' && i.content.includes('첨부한 제안서를 활용하되')), '처음 한 말은 서버 세션에 있다 — 쓰임을 거기서 읽는다');
  p = await current();
  assert.equal(p.chat.plan.kind, 'restore'); assert.equal(p.chat.stage, 'done'); assert.equal(p.stage, 'story'); assert.equal(p.chat.deck.use, 'deck');
  const restored = p.parts.flatMap((s) => s.layouts);
  assert.equal(restored.length, 7, '원본의 모든 장이 놓인다'); assert(restored.every((x) => /^L_MY_DK/.test(x.f) && x.status === 'done'), '모든 장은 복원한 레이아웃이다: ' + JSON.stringify(restored.map((x) => [x.f, x.status, x.adaptation && x.adaptation.phase])));
  const orderOf = () => page.evaluate(async () => { const repo = await import('/src/repositories/proposals.js'); const { deckOrder } = await import('/src/services/catalog.js'); return deckOrder(repo.getProposal(repo.loadUi().route.id)).map((z) => Number(z.x.f.split('_').pop())); });
  assert.deepEqual(await orderOf(), [1, 2, 3, 4, 5, 6, 7], '원본 순서 그대로다');
  assert(p.parts[0].deck && p.parts[0].layouts.length === 1, '첫 장은 표지로 놓인다');
  assert.deepEqual(p.parts.filter((s) => !s.deck).map((s) => [s.agent.toc, s.layouts.length]), [['overview', 2], ['space', 1], ['sol', 1], ['case', 2]], '장은 우리 목차로 묶인다(목차 · 간지는 이웃 목차에 붙는다)');
  assert.deepEqual(p.chat.deck.swaps, [{ from: swap.other, to: wantProduct }]);
  const cells = restored.flatMap((x) => Object.values(x.ov.t));
  assert(cells.some((t) => t.includes(swap.wantModel)) && !cells.some((t) => t.includes(swap.otherModel)), '같은 품목 제품의 모델 코드가 태그한 제품으로 바뀐다: ' + JSON.stringify(cells));
  assert(p.req.files[0].note.includes('장표를 그대로 활용') && p.req.free.some((s) => (s.t || '').includes('[3쪽] 제안 개요')), '옮긴 글은 요구사항으로도 남는다');
  assert.deepEqual(await answerCards(), ['file-confirm', 'compose', 'deck'], '요약 · DSS · 샘플 답 없이 구성 답과 「장표 보기」만 있다');
  // 「장표 보기」 — 복원한 장(실제 PPT 의 모양)이 원본 순서 그대로 보인다
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  await page.locator('[data-open-deck]').click();
  const restoredDeck = page.locator('.modal.pdk'); await restoredDeck.waitFor();
  assert.equal(await restoredDeck.locator('.sbs-th').count(), 7);
  await restoredDeck.locator('.sbs-sheet .slide [data-my="pptx"]').waitFor();
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');   // 4번째 장 — 제품 구성
  await page.waitForFunction((model) => (document.querySelector('.modal.pdk .sbs-sheet .slide') || {}).textContent.includes(model), swap.wantModel);
  assert(!(await restoredDeck.locator('.sbs-sheet .slide').textContent()).includes(swap.otherModel), '장 위에서도 바뀐 이름으로 보인다');
  await page.waitForTimeout(400); await shot('07-deck-restored');
  await restoredDeck.getByRole('button', { name: '닫기', exact: true }).last().click(); await restoredDeck.waitFor({ state: 'detached' });
  // 버블을 누르면 그 목차의 복원한 장이 보인다
  await page.locator('.pc-compose .tocmf-i[data-state="done"] button.node').first().click();
  await page.locator('.pc-pop .pc-pop-sheet .slide').first().waitFor();
  assert.equal(await page.locator('.pc-pop .pc-pop-sheet').count(), 2);
  await page.keyboard.press('Escape'); await page.locator('.pc-pop').waitFor({ state: 'detached' });
  // 다시 열어도 복원한 장이 그대로 그려진다(보관한 복원본을 읽어 등록한다)
  await page.waitForTimeout(700);
  await reopen(origin + '/storyboard/' + p.id); await page.locator('.pc-compose').waitFor();
  await page.locator('[data-open-deck]:not([disabled])').click();
  await page.locator('.modal.pdk .sbs-sheet .slide [data-my="pptx"]').waitFor({ timeout: 30000 });
  assert.equal(await page.locator('.modal.pdk .sbs-th').count(), 7, '다시 열어도 복원한 장이 그대로 보인다');
  await page.keyboard.press('Escape'); await page.locator('.modal.pdk').waitFor({ state: 'detached' });
  pass('추천 질문 「첨부한 제안서를 활용하되 제품을 @… 로 바꿔서」: 쓰임을 다시 묻지 않고 복원한 장표를 원본 순서 그대로 놓으며, 같은 품목 제품의 이름만 태그한 제품으로 바꾼다');

  // ---------------------------------------------------------------- 5) 샘플 활용 — 샘플 고객의 것은 남기지 않는다
  await startNew('chat'); await page.locator('.pc').waitFor();
  await say('C 버거가 전국 50개 매장 메뉴판을 디지털 메뉴보드로 바꾸려 합니다. 무인으로 운영하는 매장은 없습니다. ');
  await page.locator('#pc-ed').pressSequentially('@QM65'); await page.locator('.mmenu .mopt').first().waitFor(); await page.keyboard.press('Enter');
  turnQueue.push({ action: 'brief', reply: '정리할게요.', customer: 'C 버거', title: 'C 버거 디지털 메뉴보드 전환 제안' });
  await send();
  await page.locator('.pc-msg.bot[data-card="samples"] .pc-sample').first().waitFor();
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  // 샘플 bs01(A 커피 · QM55C 가 든 시나리오)을 고른 것으로 만든다 — 순위는 흉내라 직접 지정
  await page.evaluate(async () => {
    const repo = await import('/src/repositories/proposals.js'); const route = repo.loadUi().route;
    repo.update(route.id, (d) => { d.chat.samples.items = [{ id: 'bs01', reason: '같은 업종의 메뉴보드 전환' }, d.chat.samples.items.find((x) => x.id !== 'bs01') || { id: 'bs03', reason: '다른 사례' }]; }, { touch: false });
  });
  const patchesBefore = seen.samplePatch.length;
  hold('samplePlan');
  // 샘플을 누르면 미리 보기 → 「선택」(고르기만 한다) → 「선택한 샘플 활용하기」
  await page.locator('.pc-sample[data-sample="bs01"]').click();
  const picked = page.locator('.modal.sbv'); await picked.waitFor();
  await picked.locator('[data-use-sample="bs01"]').click(); await picked.waitFor({ state: 'detached' });
  assert.equal(await page.locator('.pc-compose').count(), 0); assert.equal((await current()).chat.samples.pick, 'bs01');
  await page.locator('[data-use-picked]').click();
  // 샘플을 들이는 동안: 샘플의 목차가 버블로 먼저 놓이고(진행 중 — 누를 수 없다), 입력칸은 잠기고, 장표는 볼 수 없다
  const sampleFlow = page.locator('.pc-compose .tocmf-i');
  await sampleFlow.first().waitFor();
  assert(await sampleFlow.count() >= 4);
  assert.equal(await page.locator('.pc-compose .tocmf-i[data-state="running"]').count(), await sampleFlow.count());
  assert.equal(await page.locator('.pc-compose button').count(), 0);
  assert.deepEqual(await lock(), LOCKED);
  assert.equal(await page.locator('[data-open-deck], .board').count(), 0);
  // 고른 것은 버튼과 그 샘플에 표시된다 — 따로 말(「선택한 샘플을 활용해 주세요」)이나 답 글을 놓지 않는다
  const CHOSE_SAMPLE = [['선택한 샘플 활용하기', 'true', true, true, true], ['활용하지 않기', 'false', false, false, true]];
  assert.deepEqual(await choice(), CHOSE_SAMPLE, '고른 버튼에 표시가 붙는다');
  assert.deepEqual(await page.locator('.pc-sample').evaluateAll((els) => els.map((e) => [e.dataset.sample === 'bs01', e.classList.contains('on'), !!e.querySelector('.pc-sample-ck')])), [[true, true, true], [false, false, false]], '활용하는 샘플에 표시가 남는다');
  assert.equal(await page.locator('.pc-msg.me').count(), 1, '버튼으로 고른 것은 따로 말로 남기지 않는다');
  assert.equal(await page.locator('.pc-msg.bot[data-card="compose"] .pc-b').count(), 0, '구성 답에는 글 없이 목차 흐름만 있다');
  assert(!(await page.locator('.pc-msg.bot[data-card="samples"]').innerText()).includes('선택됨'));
  await page.waitForTimeout(300); await shot('08-sample-running');
  // 첫 목차의 장만 먼저 끝나게 붙잡는다 — 끝난 버블은 그때부터(제안서에 놓이기 전에도) 눌러서 그 목차의 장을 볼 수 있다
  patchFree = await page.evaluate(async () => { const repo = await import('/src/repositories/proposals.js'); const { chatRun } = await import('/src/services/proposal-chat/engine.js'); return chatRun(repo.loadUi().route.id).flow[0].name; });
  hold('samplePatch');
  release('samplePlan');
  const early = page.locator('.pc-compose .tocmf-i[data-state="done"]').first();
  await early.locator('button.node').waitFor({ timeout: 30000 });
  await page.locator('.pc-compose .tocmf-i[data-state="running"]').first().waitFor();
  assert.equal(await page.locator('.pc-compose .tocmf-i[data-state="running"] button').count(), 0, '아직 맞추는 목차는 누를 수 없다');
  assert.equal((await current()).parts.length, 0, '제안서에는 아직 놓이지 않았다');
  assert.deepEqual(await lock(), LOCKED);
  await early.locator('button.node').click();
  const earlyPop = page.locator('.pc-pop'); await earlyPop.waitFor();
  await earlyPop.locator('.pc-pop-sheet .slide').first().waitFor();
  const earlySheets = await earlyPop.locator('.pc-pop-sheet').count(); assert(earlySheets >= 1);
  await earlyPop.locator('.pc-pop-sheet').first().hover(); await page.locator('.hovercard .slide').waitFor();
  await page.waitForTimeout(300); await shot('08-sample-early-bubble');
  await page.mouse.move(1480, 980);
  assert.equal(await page.locator('[data-open-deck], .board').count(), 0, '들이는 동안에는 전체 장표를 볼 길이 없다');
  patchFree = null; release('samplePatch');
  // (waitForFunction 은 async 함수를 기다려 주지 않는다 — 여기서 직접 되풀이해 본다)
  for (let i = 0; i < 300 && !(p = await current()).sampleUse; i++) await page.waitForTimeout(200);
  assert(p.sampleUse, '샘플을 들이지 못했다: ' + JSON.stringify(p.chat.msgs.slice(-2)));
  const sample = await page.evaluate(async () => {
    const { SC } = await import('/src/domain/templates/scenarios.js'); const { P } = await import('/src/services/catalog.js');
    const { productKinds } = await import('/src/services/proposal-chat/sample-adapt.js');
    const s = SC.bs01; return { products: s.products, solutions: s.solutions, kinds: Object.fromEntries(s.products.map((id) => [id, productKinds(id)])), sheets: s.flow.reduce((a, g) => a + g.slides.length, 0), name: Object.fromEntries(s.products.map((id) => [id, P[id].name])) };
  });
  const mine = tagged.split(':')[1];
  const mineKinds = await page.evaluate(async (id) => (await import('/src/services/proposal-chat/sample-adapt.js')).productKinds(id), mine);
  const mineName = await page.evaluate(async (id) => (await import('/src/services/catalog.js')).P[id].name, mine);
  const overlapping = sample.products.filter((id) => id !== mine && sample.kinds[id].some((k) => mineKinds.includes(k)));
  assert(overlapping.length > 0, 'the fixture needs a sample product of the same 품목 as the tagged product');
  assert.deepEqual(p.sampleUse.swaps.map((w) => w.from).sort(), [...overlapping].sort()); assert(p.sampleUse.swaps.every((w) => w.to === mine));
  for (const id of sample.products) assert.equal(p.ctx.products.includes(id), !overlapping.includes(id), '샘플 제품은 다 쓰고 품목이 겹치는 것만 빠진다: ' + id);
  assert(p.ctx.products.includes(mine)); for (const id of sample.solutions) assert(p.ctx.solutions.includes(id));
  assert.equal(p.scenario, 'bs01'); assert.equal(p.customer, 'C 버거'); assert.equal(p.chat.plan.kind, 'sample');
  assert.equal(p.title, 'C 버거 디지털 메뉴보드 전환 제안', '제안서 이름은 사용자의 것 그대로다');
  assert(p.req.free.some((s) => (s.t || '').includes('C 버거')) && !JSON.stringify(p.req).includes('A 커피'), '요구사항은 사용자의 것 그대로다');
  // 장마다 그린 글을 읽는다(샘플 원본과 견준다)
  const drawn = await page.evaluate(async () => {
    const repo = await import('/src/repositories/proposals.js'); const cat = await import('/src/services/catalog.js'); const { applyOverrides } = await import('/src/domain/slides/Slide.jsx');
    const { isFixedContentLayout } = await import('/src/domain/slides/context-policy.js');
    const p = repo.getProposal(repo.loadUi().route.id);
    return cat.deckOrder(p).map(({ x, s }) => {
      const host = document.createElement('div'); host.innerHTML = cat.layoutHtml(x.f); applyOverrides(host.firstElementChild, x.ov);
      return { f: x.f, uid: x.uid, status: x.status, origin: x.adaptation && x.adaptation.origin, phase: x.adaptation && x.adaptation.phase, cover: cat.isCoverSheet(x.f), fixed: isFixedContentLayout(x, s),
        cells: [...host.querySelectorAll('[data-tb]')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean), images: Object.values((x.ov && x.ov.img) || {}).map((im) => (im.products || []).join(',')) };
    });
  });
  const allText = drawn.map((x) => x.cells.join(' | ')).join('\n');
  assert(!allText.includes('A 커피') && allText.includes('C 버거'), '샘플 고객의 이름은 한 장에도 남지 않는다');
  const coverSheet = drawn.find((x) => x.cover);
  const now = new Date(); const month = `${now.getFullYear()}. ${String(now.getMonth() + 1).padStart(2, '0')}`;
  assert(coverSheet.cells.some((t) => t.replace(/\s/g, '') === '디지털메뉴보드전환제안'), '표지의 제목은 이 제안서의 이름이다: ' + coverSheet.cells.join(' | '));
  assert(coverSheet.cells.filter((t) => /^20\d\d\.\s?\d/.test(t)).every((t) => t.startsWith(month)), '표지에 날짜가 있으면 오늘이다: ' + coverSheet.cells.join(' | '));
  assert(coverSheet.cells.includes('C 버거') && coverSheet.cells.includes('50개 매장의 메뉴를 본사에서 한 번에 바꿉니다'), '표지의 고객 · 한 줄도 이 제안서의 것이다');
  // 모든 장은 완료 상태로 들어온다 — 다시 채우기로 넘기지 않는다(느리고, 실패하면 샘플 내용이 그대로 남는다)
  assert.deepEqual(p.sampleUse.updated, []);
  assert(drawn.every((x) => x.status === 'done' && ['sample', 'fixed'].includes(x.origin) && ['ready', 'retained'].includes(x.phase)), '모든 장이 완료 상태다: ' + JSON.stringify(drawn.filter((x) => x.status !== 'done').map((x) => x.f)));
  // 요구사항이 제외한 대상(무인 운영)만 다루는 장 — 공간별 제안의 「무인 운영 존」 — 은 빠지고, 다른 장에 남은 그 낱말도 걷어 낸다.
  //   숫자가 본문인 시장 분석 (MI) 장은 이 고객의 숫자가 남지 않으면 빠진다(요구사항에는 매장 50곳뿐) — 7-2 프로젝트 프로파일은 빠지고,
  //   그 목차의 마지막 본문 장(7-1 어카운트 프로파일)은 남되 샘플 고객의 사실(프로필 값 · 소식)은 비우고 제목 · 시사점은 이 고객으로 다시 쓴다(2026-12-10)
  assert.deepEqual(p.sampleUse.dropped.map((x) => [x.f, x.reason]), [['L_VS_SPACE', '요구사항이 제외한 대상일 가능성 80%'], ['L_TOC_MI72A', '고객이 준 숫자가 없음']]);
  assert.equal(drawn.length, sample.sheets - 2); assert.equal(p.sampleUse.total, sample.sheets - 2);
  const profile = drawn.find((x) => x.f === 'L_TOC_MI71');
  assert(profile && !profile.cells.some((t) => /카페 · 베이커리|베이커리 브랜드/.test(t)), '샘플 고객(카페)의 사실이 남지 않는다: ' + JSON.stringify(profile && profile.cells.slice(0, 12)));
  assert.equal(drawn.filter((x) => x.f === 'L_VS_SPACE').length, 4, '공간 장 다섯 가운데 무인 운영 존만 빠진다'); assert(!drawn.some((x) => x.f === 'L_VS_SPACE' && x.cells.some((t) => t === '무인 운영 존')));
  const open = drawn.filter((x) => !x.fixed && !x.cover);
  assert(!open.some((x) => x.cells.some((t) => /무인/.test(t))), '제외한 대상의 낱말이 남았다: ' + JSON.stringify(open.flatMap((x) => x.cells.filter((t) => /무인/.test(t))).slice(0, 4)));
  // 샘플 고객의 규모 · 수량은 요구사항의 값이 되거나 걷힌다(요구사항이 말하지 않은 대수 · 매장 수는 남지 않는다)
  const scale = open.flatMap((x) => x.cells.flatMap((t) => t.match(/\d[\d,]*\s?(?:개 매장|곳|대)(?![가-힣A-Za-z0-9])/g) || []));
  assert(scale.every((t) => t === '50개 매장'), '남은 규모 수치: ' + JSON.stringify([...new Set(scale)]));
  assert(!allText.includes('320개 매장') && !allText.includes('320곳'), '샘플 고객의 매장 수가 남지 않는다');
  // 시장 분석 (MI) 7-1 · 7-2(2026-12-10 표준 7세트 — bs01 은 프로파일형)의 고객 숫자 — 값만 든 칸(단위는 옆 칸)에도 샘플 고객(A 커피)의 숫자가 남지 않는다:
  //   사업 구성 61 · 27 · 12(%) · 대표 사업장 1,200 · 980 · 760(잔) · 7-2 의 180석. 흉내 낸 서버는 숫자 칸을 그대로 두라고 답한다 — 화면의 안전망이 걷는다(sample-adapt.js sweep)
  const SAMPLE_FIGURES = ['61', '27', '12', '1,200', '980', '760', '180'];
  assert(!drawn.some((x) => x.f === 'L_TOC_MI72A'), '숫자가 남지 않은 숫자 장은 덱에 없다');
  const profileSheet = drawn.find((x) => x.f === 'L_TOC_MI71'); assert(profileSheet, '목차의 마지막 본문 장(7-1)은 남는다');
  assert.deepEqual(profileSheet.cells.filter((t) => SAMPLE_FIGURES.includes(t)), [], '7-1 에 남은 샘플 고객의 숫자');
  assert(drawn.every((x) => !x.cells.some((t) => ['1,200', '980', '760', '180석'].includes(t))), '샘플 고객의 숫자가 어느 장에도 남지 않는다');
  // 시장 분석 목차에는 (덱의 목차 장 ·) 간지와 7-1 이 남는다 — 본문 장이 하나도 없는 목차를 만들지 않는다
  { const fs = p.parts.find((s) => s.layouts.some((x) => x.f === 'L_TOC_MI71')).layouts.map((x) => x.f); assert.equal(fs.length, 3); assert.equal(fs[0], 'L_TOC_INDEX7'); assert.match(fs[1], /^L_VS_DIV_R\d$/); assert.equal(fs[2], 'L_TOC_MI71'); }
  // 바뀐 제품: 이름과 제품 컷
  assert(!open.some((x) => x.cells.some((t) => t.includes(sample.name[overlapping[0]]))), '바뀐 제품의 예전 이름이 남았다');
  const models = await page.evaluate(async ([a, b]) => { const { P } = await import('/src/services/catalog.js'); return [P[a].model, P[b].model]; }, [overlapping[0], mine]);
  assert(!open.some((x) => x.cells.some((t) => t.includes(models[0]))), '바뀐 제품의 예전 모델 코드가 남았다: ' + models[0]);
  // 조립한 샘플 덱(2026-12-01 부터 관리자 구성으로 조립)은 제품을 제품군 이름으로 적는다(「스마트 사이니지 QMC」) — 바뀐 제품은 제품 컷으로 드러난다:
  //   그 제품의 컷이 놓인 장(업종 Map)의 사진이 새 제품의 것으로 바뀐다.
  assert(drawn.some((x) => x.images.includes(mine)), '새 제품의 컷이 놓인 장이 있다');
  assert(!open.some((x) => x.images.includes(overlapping[0])), '예전 제품의 것으로 적힌 사진이 남았다');
  // 알려진 한계(2026-12-02 확인 · 사용자에게 보고): 제품 스펙 장은 이 흐름에서 다시 만들지 않는다 — 업종 대표 제품의 모델 코드 · 사양이 그대로 남는다.
  //   고치면(서버의 스펙 파트 조립으로 다시 만들면) 아래 줄을 「새 제품의 모델 코드가 스펙 장에 나온다」로 바꾼다.
  const specSheet = drawn.find((x) => x.f === 'L_TOC_PSPEC'); assert(specSheet, '제품 스펙 장');
  assert(!specSheet.cells.some((t) => t.includes(sample.name[overlapping[0]])), '스펙 장에 예전 제품의 이름이 적히지는 않는다(제품군 이름)');
  // 서버에 묻는 방식: 후보를 한 번 고르고(sample-plan), 장마다 칸을 8개 이하로 나눠 묻는다 — 실패한 묶음은 반으로 나눠 다시 묻는다
  const asked = seen.samplePatch.slice(patchesBefore);
  assert.equal(seen.samplePlan.length, 1); assert(seen.samplePlan[0].sample.customer === 'A 커피' && seen.samplePlan[0].requirement.customer === 'C 버거');
  assert(asked.length > 5 && asked.every((b) => ['facts', 'full'].includes(b.scope) && b.requirement.customer === 'C 버거' && b.sample.customer === 'A 커피' && b.sample.names.includes('A 커피')
    && b.cells.length >= 1 && b.cells.length <= 8 && b.cells.every((c) => Number.isInteger(c.i) && c.text && c.max >= [...c.text].length)));
  assert(asked.some((b) => b.scope === 'facts') && asked.some((b) => b.scope === 'full' && b.cells.some((c) => c.must)), '수치는 모든 장에서(facts), 표지의 한 줄은 반드시 다시 쓴다(must)');
  assert(asked.filter((b) => (b.excluded || []).length).every((b) => JSON.stringify(b.excluded) === '["무인 운영","무인"]') && asked.some((b) => (b.excluded || []).length), '뺀 장의 낱말은 그 장에 적힌 것만 다른 장에 전한다');
  assert.deepEqual(p.sampleUse.failed, [], '실패한 묶음은 나눠 다시 물어 끝낸다');
  assert(p.sampleUse.patched.length > 3 && p.sampleUse.patched.length < drawn.length);
  // 끝나면: 목차 흐름(모두 완료 — 누르면 그 목차의 장) + 「장표 보기」 답. 바뀐 제품 · 만든 장 같은 다른 요소는 없다
  await page.locator('.pc-msg.bot[data-card="deck"]').waitFor();
  // 들이는 동안 열어 둔 버블 팝업은 제안서에 놓인 뒤에도 그 목차의 장을 그대로 보여 준다
  assert.equal(await earlyPop.locator('.pc-pop-sheet').count(), earlySheets);
  await page.keyboard.press('Escape'); await earlyPop.waitFor({ state: 'detached' });
  assert.equal(await page.locator('.pc-compose').getAttribute('data-compose-state'), 'done');
  assert.equal(await page.locator('.pc-compose [data-deck-slide], .pc-compose .pc-swaps').count(), 0);
  assert.deepEqual(await page.locator('.pc-compose').evaluate((el) => [...el.children].map((c) => c.className.split(' ')[0])), ['lyt-card']);
  assert.equal(await page.locator('.pc-compose .tocmf-i[data-state="done"] button.node').count(), await sampleFlow.count());
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert.deepEqual(await choice(), CHOSE_SAMPLE, '끝난 뒤에도 고른 표시는 남는다');
  assert.deepEqual(await page.locator('.pc-sample.on').evaluateAll((els) => els.map((e) => e.dataset.sample)), ['bs01']);
  assert.equal(await page.locator('.pc-msg.me').count(), 1);
  const lastBubble = page.locator('.pc-compose .tocmf-i[data-state="done"]').last();
  const lastPartId = await lastBubble.getAttribute('data-part-id');
  const lastPart = (await current()).parts.find((x) => x.id === lastPartId);
  await lastBubble.locator('button.node').click();
  await page.locator('.pc-pop .pc-pop-sheet .slide').first().waitFor();
  assert.equal(await page.locator('.pc-pop .pc-pop-sheet').count(), lastPart.layouts.length);
  await page.waitForTimeout(400);
  await shot('08-sample-used');
  await page.keyboard.press('Escape'); await page.locator('.pc-pop').waitFor({ state: 'detached' });
  pass('샘플 활용(「선택」 → 「선택한 샘플 활용하기」)은 샘플의 목차 · 장을 쓰되 샘플 고객의 이름 · 표지 · 규모 수치를 남기지 않고, 요구사항이 제외한 대상의 장은 뺀다 — 끝난 목차의 버블은 들이는 동안에도 눌러 볼 수 있다');

  // ---------------------------------------------------------------- 6) 예전 형식의 대화 기록도 그대로 열린다(답이 한 카드에 있던 때 · 「장표 보기」 답이 없던 때)
  const legacy = async (id, shape) => {
    await page.evaluate(async ({ id, shape }) => {
      const repo = await import('/src/repositories/proposals.js');
      repo.update(id, (d) => {
        const base = [d.chat.msgs[0], d.chat.msgs.find((m) => m.role === 'user'), { id: 'legacy-a', role: 'assistant', at: Date.now(), text: '요약했어요.', card: { type: 'summary' } }];
        if (shape === 'composed') {
          d.chat.msgs = [...base, { id: 'legacy-u', role: 'user', at: Date.now(), segs: [{ t: '샘플 없이 바로 구성해 주세요.' }] }, { id: 'legacy-c', role: 'assistant', at: Date.now(), text: '구성할게요.', card: { type: 'compose' } }];
          d.chat.stage = 'composing';
        } else { d.chat.msgs = base; d.chat.stage = 'ready'; d.parts = []; d.stage = 'match'; delete d.layoutPlan; delete d.chat.plan; }
      }, { touch: false });
    }, { id, shape });
    await page.waitForTimeout(700); // 저장소에 쓰일 때까지
  };
  await legacy(basicId, 'composed');
  await reopen(origin + '/storyboard/' + basicId); await page.locator('.pc-compose').waitFor();
  await page.locator('.pc-msg.bot[data-card="deck"]').waitFor();
  assert.deepEqual(await answerCards(), ['summary', 'compose', 'deck'], '구성이 끝나 있던 예전 대화에는 「장표 보기」 답이 놓인다');
  assert.equal((await current()).chat.stage, 'done'); assert.equal(await page.locator('.pc-view, [data-chat-view], .board').count(), 0);
  assert(await page.locator('[data-open-deck]').isEnabled());
  assert.equal(await page.locator('.pc-compose .tocmf-i[data-state="done"] button.node').count(), await page.locator('.pc-compose .tocmf-i').count());
  await page.waitForTimeout(700);
  await reopen(origin + '/storyboard/' + basicId); await page.locator('.pc-compose').waitFor(); await page.waitForTimeout(600);
  assert.equal(await page.locator('[data-open-deck]').count(), 1, '다시 열어도 「장표 보기」는 한 번만 놓인다');
  await legacy(basicId, 'ready');
  await reopen(origin + '/storyboard/' + basicId); await page.locator('.pc').waitFor();
  const FRESH = ['summary', 'dss', 'samples'];
  for (let i = 0; i < 150 && JSON.stringify(await answerCards()) !== JSON.stringify(FRESH); i++) await page.waitForTimeout(200);
  assert.deepEqual(await answerCards(), FRESH, '구성 전이던 예전 대화는 답 셋이 따로 다시 놓인다');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  assert((await page.locator('.pc-msg.bot:not([data-card]) .pc-b').allTextContents()).includes('요약했어요.'), '예전 답의 글은 남는다');
  assert(await page.locator('[data-compose="basic"]').isEnabled());
  pass('예전 형식의 대화 기록(한 카드 요약 · 「장표 보기」 없음)도 새 화면에서 이어진다');

  assert.deepEqual(errors, [], '화면 오류: ' + errors.join(' | '));
  // ---------------------------------------------------------------- 9) 관리자 「채팅 로직 관리」가 정한 값대로 화면이 동작한다(다시 띄우지 않아도 따라온다)
  logicView = { ...baseLogic(), stamp: 'managed-1', greetings: ['관리자가 바꾼 인사예요.'], examples: [{ kind: 'brief', file: false, text: '병원 대기실 안내 화면을 @{product:qm55c} 로 제안해 주세요.' }],
    others: { button: true, button_label: '개발팀에 요청', request_prefix: '[요청]' }, others_text: '지금은 도와드릴 수 없어요.', yes: '네 맞아요' };
  await startNew('chat'); await page.locator('.pc').waitFor();
  assert.equal((await page.locator('.pc-msg.bot .pc-b').first().textContent()).trim(), '관리자가 바꾼 인사예요.', '인사는 관리자가 정한 것이다');
  await page.waitForFunction(() => document.querySelectorAll('.pc-follow-q').length === 1);
  assert.deepEqual(await page.locator('.pc-follow-q').evaluateAll((els) => els.map((e) => [e.dataset.example, e.dataset.exampleTags])), [['brief', '1']], '추천 질문도 관리자가 정한 것이다(태그째)');
  await say('오늘 날씨 어때'); await send();
  const managed = page.locator('.pc-msg.bot[data-card="others"]').last(); await managed.waitFor();
  assert.equal((await managed.locator('.pc-b').textContent()).trim(), '지금은 도와드릴 수 없어요.');
  assert.deepEqual(await managed.locator('button').evaluateAll((els) => els.map((e) => e.textContent.trim())), ['개발팀에 요청'], 'others 의 버튼 이름');
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  await managed.locator('[data-feature-request]').click();
  const voice2 = page.locator('#customer-voice-popup'); await voice2.waitFor();
  assert.equal(await voice2.locator('textarea').inputValue(), '[요청] 오늘 날씨 어때', '요청 글의 머리말');
  await page.keyboard.press('Escape'); await voice2.waitFor({ state: 'detached' });
  // 관리자가 더한 종류: 그 답만 놓인다(버튼 없음)
  turnQueue.push({ action: 'answer', intent: 'c_guide', button: false, reply: '왼쪽 위 「새 제안서 시작」에서 시작해요.', branch: { route: 'decision', reply: 'fixed' } });
  await say('이 화면은 어떻게 써요?'); await send();
  await page.waitForFunction(() => [...document.querySelectorAll('.pc-msg.bot .pc-b')].some((e) => e.textContent.includes('새 제안서 시작')));
  await page.locator('.pc:not([data-chat-blocked])').waitFor();
  const direct = page.locator('.pc-msg.bot').last();
  assert.equal(await direct.getAttribute('data-card'), null); assert.equal(await direct.locator('button').count(), 0);
  // 관리자가 값을 바꾸면 — 다음 턴이 알려 준 지문이 달라 화면이 다시 받는다: others 의 버튼을 껐다
  const fetched = seen.logic;
  logicView = { ...logicView, stamp: 'managed-2', others: { button: false, button_label: '개발팀에 요청', request_prefix: '[요청]' } };
  await say('점심 뭐 먹지'); await send();
  await page.waitForFunction(() => document.querySelectorAll('.pc-msg.bot[data-card="others"]').length === 2 && !document.querySelector('.pc[data-chat-blocked]'));
  await page.waitForFunction(() => document.querySelectorAll('.pc-msg.bot[data-card="others"] button').length === 0, null, { timeout: 10000 });
  assert(seen.logic > fetched, '지문이 달라지면 다시 받는다');
  // 턴을 보내지 않아도 따라온다 — 열려 있는 화면이 몇 초마다 지문을 되묻는다: 관리자가 「첨부 파일 확인」을 껐다 → 첨부 버튼이 사라진다(끌어 놓기도 받지 않는다)
  assert.equal(await page.locator('.pc-attach').count(), 1);
  const askedBefore = seen.asked, gotBefore = seen.logic;
  await page.waitForTimeout(4500);
  assert(seen.asked > askedBefore && seen.logic === gotBefore, '바뀐 것이 없으면 되묻기만 한다(값을 다시 받지 않는다)');
  logicView = { ...logicView, stamp: 'managed-3', attach: false, file_names: {} };
  await page.locator('.pc-attach').waitFor({ state: 'detached', timeout: 6000 });
  assert.equal(await page.locator('.pc input[type=file]').count(), 0);
  assert(!(await page.locator('#pc-hint').textContent()).includes('클립'), '첨부를 받지 않으면 클립 안내도 두지 않는다');
  logicView = { ...logicView, stamp: 'managed-4', attach: true, file_names: { requirements: '요구서', proposal: '제안서' } };
  await page.locator('.pc-attach').waitFor({ timeout: 6000 });
  await page.waitForTimeout(200); await shot('09-managed-logic');
  logicView = baseLogic();
  pass('관리자 「채팅 로직 관리」가 정한 인사 · 추천 질문 · others 문장과 버튼 · 더한 종류의 답대로 동작하고, 바뀐 값(켜고 끈 종류)은 턴을 보내지 않아도 바로 따라온다');

  console.log(`${checks.length}/${checks.length} proposal chat UI checks passed`);
} catch (error) {
  try { if (browser) { const page = browser.contexts()[0]?.pages()[0]; if (page) await page.screenshot({ path: path.join(out, 'failure.png') }); } } catch { /* the failure itself is what matters */ }
  console.error(error); if (errors.length) console.error('page errors:', errors);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  await server.close();
}
