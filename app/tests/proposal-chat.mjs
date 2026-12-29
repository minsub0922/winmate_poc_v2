// 대화형 제안서 — 순수 계산 검사(브라우저 · 서버 · 모델 없음).
//   domain/proposals/chat.js         인사 돌려 쓰기 · 입력 예시 · 지원하는 intent(그 밖은 others) · 올린 제안서의 두 가지 쓰임
//   services/proposal-chat/logic.js  관리자 「채팅 로직 관리」가 정한 값 — 서버(app/api/chat_logic.py client_view)가 주는 모양을 화면이 그대로 읽는다
//   domain/proposals/sample-merge.js 샘플 제품은 다 쓰고 품목이 겹치는 제품만 사용자의 제품으로 · 샘플 고객의 이름(조사까지) · 표지 · 덱 이름 · 규모 수치를 이 제안서의 것으로
//   domain/templates/scenario_names.json 샘플마다 따로 적어 둔 이름(현장 · 브랜드)이 실제로 그 샘플에 있는지
//   domain/proposals/deck-plan.js    올린 제안서의 장 → 파트 묶음 · 맞는 관리자 구성 · 요구사항에 넣을 글
//   domain/proposals/deck-knowledge.js 올린 제안서의 내용만 참고 — 장마다의 글에서 뽑은 지식 베이스와 요구사항에 넣을 글
//   domain/proposals/deck-restore.js 올린 제안서의 장표를 살려 씀 — 복원한 장을 원본 순서 그대로 목차로 묶기 · 제품 이름 바꾸기
// 실행: node app/tests/proposal-chat.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { GREETINGS, EXAMPLES, DECK_USES, CHAT_ACTIONS, STATE_ACTIONS, FILE_KIND_NAME, exampleRefs, nextGreeting, newChat, isChatProposal, chatStage, hasUserTurn, messageText, historyFor, resolveAction } from '../web/src/domain/proposals/chat.js';
import { mergeSampleProducts, unionIds, replacer, replaceIn, mentionsProduct, adaptedTitle, endsWithBatchim, josaAfter, customerAliases, renamer, deckFooter, titleWithoutCustomer, twoLines,
  linesValue, coverPlan, hasFigure, isBigFigure, settleUnknown, withoutUnknown, statedScale, maskUnstatedScale, statedNumbers, maskUnstatedFigure } from '../web/src/domain/proposals/sample-merge.js';
import { deckSlides, planRequest, groupPlan, pickComposition, deckBlocks, deckSummary, DECK_MAX_SLIDES } from '../web/src/domain/proposals/deck-plan.js';
import { knowledgeRequest, buildKnowledge, knowledgeBlocks, knowledgeFacts, KNOWLEDGE_SECTIONS } from '../web/src/domain/proposals/deck-knowledge.js';
import { groupRestored, swapNames, restoredLayoutId, isRestoredLayout, deckOfLayout } from '../web/src/domain/proposals/deck-restore.js';

let n = 0;
const pass = (message) => { n += 1; console.log('PASS', message); };

// ---------------------------------------------------------------- chat.js
assert(GREETINGS.length >= 3 && new Set(GREETINGS).size === GREETINGS.length);
// 추천 질문은 세 가지뿐이다: 요구사항을 적는 질문 · RFP 첨부 · 기존 제안서 첨부(제품을 바꿔 만들기). 질문 말고는 아무것도 적지 않는다(이름표 · 설명 없음)
assert.deepEqual(EXAMPLES.map((e) => e.kind), ['brief', 'rfp', 'deck']);
assert(EXAMPLES.every((e) => e.text && !('label' in e) && !('hint' in e) && !/태그|입력해 보세요/.test(e.text)), '추천 질문에는 질문만 있다');
assert.deepEqual(EXAMPLES.map((e) => !!e.file), [false, true, true], 'RFP · 기존 제안서 질문은 파일이 있어야 한다');
assert(/RFP/.test(EXAMPLES[1].text) && /첨부한 제안서/.test(EXAMPLES[2].text) && /바꿔서/.test(EXAMPLES[2].text));
// @로 제품 · 솔루션을 태그한 질문이 있다 — 태그는 실제 카탈로그 항목이고, text 는 그 글(태그는 @이름)
const json = (name) => JSON.parse(fs.readFileSync(new URL('../data/' + name, import.meta.url), 'utf8'));
const catalog = json('catalog.json');
const known = new Set([...catalog.products.map((x) => 'product:' + x.id), ...catalog.solutions.map((x) => 'solution:' + x.id)]);
const tagged = EXAMPLES.filter((e) => exampleRefs(e).length);
assert(exampleRefs(EXAMPLES[0]).some((r) => r.startsWith('product:')) && exampleRefs(EXAMPLES[0]).some((r) => r.startsWith('solution:')), '요구사항 질문은 제품과 솔루션을 함께 태그한다');
assert(exampleRefs(EXAMPLES[2]).length === 1 && exampleRefs(EXAMPLES[2])[0].startsWith('product:'), '기존 제안서 질문은 바꿀 제품을 태그한다');
for (const e of tagged) {
  for (const r of exampleRefs(e)) assert(known.has(r), '카탈로그에 없는 태그: ' + r);
  assert.equal(e.segs.filter((x) => x.ref).length, (e.text.match(/@/g) || []).length, e.kind);
  assert.equal(e.segs.filter((x) => x.t != null).map((x) => x.t).join('@').replace(/\s+/g, ''), e.text.replace(/@[^\s]+(?: [^\s]+)?(?= (?:로|를))/g, '@').replace(/\s+/g, ''), e.kind + ' — text 와 segs 가 같은 글');
}
const seen = []; let g;
for (let i = 0; i < GREETINGS.length * 2; i++) { g = nextGreeting(g); seen.push(g); }
assert.deepEqual(seen.slice(0, GREETINGS.length), GREETINGS.map((_, i) => i));
assert.deepEqual(seen.slice(GREETINGS.length), GREETINGS.map((_, i) => i));
assert.equal(nextGreeting(undefined), 0); assert.equal(nextGreeting('x'), 0); assert.equal(nextGreeting(GREETINGS.length - 1), 0);
pass('인사는 정해진 문구를 새 대화마다 차례로 돌려 쓴다');

const chat = newChat(1, 1000);
assert.equal(chat.stage, 'intake'); assert.equal(chat.msgs.length, 1);
assert.equal(chat.msgs[0].text, GREETINGS[1]); assert.deepEqual(chat.msgs[0].card, { type: 'examples' });
assert.equal(newChat(GREETINGS.length + 2).greet, 2);
const p = { mode: 'chat', chat };
assert(isChatProposal(p)); assert(!isChatProposal({ chat })); assert(!isChatProposal({ mode: 'chat' }));
assert.equal(chatStage(p), 'intake'); assert.equal(chatStage({ mode: 'chat', chat: { ...chat, stage: 'weird' } }), 'intake');
assert(!hasUserTurn(p));
assert(hasUserTurn({ mode: 'chat', chat: { ...chat, msgs: [...chat.msgs, { role: 'user', segs: [{ t: '안녕' }] }] } }));
pass('새 대화는 인사 + 입력 예시 카드로 시작하고, 사람이 말하기 전에는 빈 대화다');

const label = (ref) => ({ 'product:qm55c': 'QM55C' }[ref] || ref);
assert.equal(messageText({ segs: [{ t: '매장에 ' }, { ref: 'product:qm55c' }, { t: ' 설치' }] }, label), '매장에 @QM55C 설치');
const history = historyFor([{ role: 'assistant', text: '안녕하세요' }, { role: 'user', segs: [{ t: 'RFP 분석' }], files: [{ name: 'rfp.pdf' }] }, { role: 'assistant', card: { type: 'summary' } }], label);
assert.deepEqual(history, [{ role: 'assistant', content: '안녕하세요' }, { role: 'user', content: 'RFP 분석 [첨부] rfp.pdf' }]);
assert.equal(historyFor(Array.from({ length: 30 }, (_, i) => ({ role: 'user', segs: [{ t: 'm' + i }] })), label).length, 10);
pass('서버에 보내는 대화는 글이 있는 최근 메시지만(태그는 이름으로 · 첨부는 파일 이름으로)');

// 지원하는 intent 만 있다 — 서버(app/api/proposal_chat.py ACTIONS)와 같은 목록이고, 그 밖의 처리는 others 로 다룬다
assert.deepEqual(CHAT_ACTIONS, ['brief', 'revise', 'dss_edit', 'layout_choice', 'sample_search', 'improve', 'recommend', 'confirm_file', 'file_yes', 'file_fix', 'ask_deck_use', 'use_deck', 'use_content', 'others']);
const serverActions = [...fs.readFileSync(new URL('../api/proposal_chat.py', import.meta.url), 'utf8').split('ACTIONS: Dict[str, str] = {')[1].split('\n}')[0].matchAll(/^    '([a-z_]+)':/gm)].map((m) => m[1]);
// 화면만 아는 상태(샘플 고르기 · 파일 오류 · 다시 · 확인)는 서버가 고르는 일이 아니다
const local = ['confirm_file', 'sample_choice', 'file_error', 'retry_empty', 'confirm_compose'];
assert.deepEqual([...serverActions].sort(), [...new Set([...CHAT_ACTIONS, ...STATE_ACTIONS])].filter((a) => !local.includes(a)).sort(), '서버와 화면의 intent 목록이 같다(confirm_file 은 파일 종류로 정해진다)');
assert.deepEqual(resolveAction({ action: 'brief', file_kind: 'none' }), { action: 'brief' });
assert.deepEqual(resolveAction({ action: 'confirm_file', file_kind: 'proposal' }), { action: 'confirm_file', kind: 'proposal' });
assert.deepEqual(resolveAction({ action: 'file_fix', file_kind: 'requirements' }), { action: 'file_fix', kind: 'requirements' });
for (const gone of ['chat', 'open', 'compose_basic', 'use_sample', 'import_deck', 'ask_file_intent', undefined]) assert.deepEqual(resolveAction(gone ? { action: gone } : null), { action: 'others' });
assert.deepEqual(FILE_KIND_NAME, { requirements: '요구서', proposal: '제안서' });
// 올린 제안서의 쓰임은 두 가지뿐이다 — 「어떻게 활용할까요?」 아래에 followup 질문으로 보여 준다(질문만)
assert.deepEqual(DECK_USES.map((e) => e.kind), ['use_deck', 'use_content']);
assert(DECK_USES.every((e) => e.text && !e.file && !('label' in e)) && /그대로 활용/.test(DECK_USES[0].text) && /내용만 참고/.test(DECK_USES[1].text));
pass('지원하는 intent 만 처리하고(서버와 같은 목록) 그 밖은 others 다 — 올린 제안서의 쓰임은 두 가지다');

// ---------------------------------------------------------------- sample-merge.js
const KIND = { s_lcd: ['lcd'], s_lcd2: ['lcd'], s_out: ['out'], s_ac: ['ac'], u_lcd: ['lcd'], u_lcd2: ['lcd'], u_tab: ['tab'], u_none: [] };
const kinds = (id) => KIND[id] || [];
let m = mergeSampleProducts(['s_lcd', 's_out', 's_ac'], ['u_lcd', 'u_tab'], kinds);
assert.deepEqual(m.products, ['u_lcd', 's_out', 's_ac', 'u_tab']);
assert.deepEqual(m.swaps, [{ from: 's_lcd', to: 'u_lcd' }]); assert.deepEqual(m.added, ['u_tab']);
pass('샘플 제품은 다 쓰고, 품목이 겹치는 샘플 제품만 사용자의 제품으로 바뀐다(겹치지 않는 사용자 제품은 더해진다)');
m = mergeSampleProducts(['s_lcd', 's_lcd2', 's_out'], ['u_lcd'], kinds);
assert.deepEqual(m.products, ['u_lcd', 's_out']);
assert.deepEqual(m.swaps, [{ from: 's_lcd', to: 'u_lcd' }, { from: 's_lcd2', to: 'u_lcd' }]);
m = mergeSampleProducts(['s_lcd', 's_lcd2'], ['u_lcd', 'u_lcd2'], kinds);
assert.deepEqual(m.swaps, [{ from: 's_lcd', to: 'u_lcd' }, { from: 's_lcd2', to: 'u_lcd2' }]);
m = mergeSampleProducts(['s_lcd', 's_out'], ['s_lcd', 'u_none'], kinds); // 사용자가 샘플의 제품을 그대로 골랐다 — 바꿀 것이 없다
assert.deepEqual(m.products, ['s_lcd', 's_out', 'u_none']); assert.deepEqual(m.swaps, []);
m = mergeSampleProducts(['s_lcd', 's_out'], [], kinds);
assert.deepEqual(m, { products: ['s_lcd', 's_out'], swaps: [], added: [] });
assert.deepEqual(unionIds(['a', 'b'], ['b', 'c'], null), ['a', 'b', 'c']);
pass('같은 품목이 여럿이면 차례로 짝짓고, 사용자가 고른 것이 없으면 샘플 그대로');

const swap = replacer([['A 커피', 'B 버거'], ['A 커피 본사', 'B 버거 본사']]);
assert.equal(swap('A 커피 본사와 A 커피 매장'), 'B 버거 본사와 B 버거 매장');
assert.equal(replacer([['같음', '같음'], ['', 'x']]), null);
assert.equal(replaceIn('A 커피 전국 매장', swap), 'B 버거 전국 매장');
const same = { html: '<b>고객</b> 소개' }; assert.equal(replaceIn(same, swap), same);
assert.deepEqual(replaceIn({ html: '<span class="A 커피">A 커피</span><br/>A 커피 제안' }, swap), { html: '<span class="A 커피">B 버거</span><br/>B 버거 제안' });
assert.equal(replaceIn(null, swap), null); assert.equal(replaceIn('글', null), '글');
pass('고객사 이름은 글에서만 바뀐다(태그 · 속성은 그대로, 바뀐 것이 없으면 같은 값)');

const QM = { name: '스마트 사이니지 QM55C', model: 'QM55C', models: ['LH55QMCEBGCXKR'] };
assert(mentionsProduct('카운터 위 qm-55c 3대', QM)); assert(mentionsProduct('LH55QMCEBGCXKR 설치', QM)); assert(mentionsProduct('스마트 사이니지 QM55C', QM));
assert(!mentionsProduct('사이니지 설치', QM)); assert(!mentionsProduct('QM65C', QM)); assert(!mentionsProduct('x', null));
assert.equal(adaptedTitle({ current: '새 제안서', customer: 'B 버거', sampleTitle: 'A 커피 · 전국 매장 메뉴보드 전환', sampleCustomer: 'A 커피' }), 'B 버거 · 전국 매장 메뉴보드 전환');
assert.equal(adaptedTitle({ current: '내가 지은 이름', customer: 'B', sampleTitle: 'X' }), '내가 지은 이름');
assert.equal(adaptedTitle({ current: '', customer: '', sampleTitle: '' }), '새 제안서');
pass('제품이 나오는 장은 모델 코드 · 이름으로 찾고, 제안서 이름은 사용자가 지은 이름이 먼저다');

// ---------------------------------------------------------------- sample-merge.js: 이름 · 덱 · 수치
assert.equal(endsWithBatchim('한빛은행'), true); assert.equal(endsWithBatchim('C 커피'), false); assert.equal(endsWithBatchim('ABC'), null); assert.equal(endsWithBatchim('용산241'), true);
assert.equal(josaAfter('한빛은행', '는 본사와'), '은 본사와'); assert.equal(josaAfter('C 커피', '을 위한'), '를 위한'); assert.equal(josaAfter('한빛은행', '가맹점'), '가맹점');
assert.equal(josaAfter('그랜드오션호텔', '로 가는'), '로 가는'); assert.equal(josaAfter('한빛은행', '로 가는'), '으로 가는'); assert.equal(josaAfter('ABC', '는 본사'), '는 본사');
assert.deepEqual(customerAliases('루미아 시네마 사업부'), ['루미아 시네마 사업부', '루미아 시네마', '루미아']);
assert.deepEqual(customerAliases('A 커피'), ['A 커피']); assert.deepEqual(customerAliases('모닝브루 가맹본부', ['모닝브루 송도']), ['모닝브루 가맹본부', '모닝브루 송도', '모닝브루']);
let rename = renamer(customerAliases('모닝브루 가맹본부'), '한빛은행');
assert.equal(rename('모닝브루 가맹본부는 모닝브루를 위해 모닝브루의 매장, 모닝브루가 원하는'), '한빛은행은 한빛은행을 위해 한빛은행의 매장, 한빛은행이 원하는');
assert.equal(rename('바뀔 것 없음'), '바뀔 것 없음');
rename = renamer(['카페·베이커리'], '한빛커피', { generic: true });
assert.equal(rename('카페·베이커리의 5개 공간'), '한빛커피의 5개 공간'); assert.equal(rename('AI 카페·베이커리 제안'), 'AI 카페·베이커리 제안');
assert.equal(rename('카페·베이커리 사례'), '카페·베이커리 사례'); assert.equal(rename('카페·베이커리 · AI 카페 표준 제안서'), '한빛커피 · AI 카페 표준 제안서');
assert.equal(rename('삼성 AI 비즈니스가 카페·베이커리에 주는 가치'), '삼성 AI 비즈니스가 한빛커피에 주는 가치'); assert.equal(rename('카페·베이커리'), '한빛커피');
assert.equal(renamer(['A 커피'], 'A 커피'), null); assert.equal(renamer(['모닝브루'], '모닝브루 강남'), null); assert.equal(renamer(['A 커피'], ''), null);
pass('샘플 고객의 이름은 별칭까지 이 제안서의 고객 이름으로 바뀌고 조사도 받침에 맞는다(업종 이름이 고객 자리에 든 샘플은 고객을 가리키는 곳만)');

assert.equal(deckFooter('C 커피', 'C 커피 디지털 메뉴보드 전환 제안'), 'C 커피 디지털 메뉴보드 전환 제안'); assert.equal(deckFooter('C 커피', '메뉴보드 제안'), 'C 커피 · 메뉴보드 제안');
assert.equal(deckFooter('C 커피', '새 제안서', 'AI 스토어 제안'), 'C 커피 · AI 스토어 제안'); assert.equal(deckFooter('', '메뉴보드 제안'), '메뉴보드 제안');
assert.equal(titleWithoutCustomer('C 커피 디지털 메뉴보드 전환 제안', 'C 커피'), '디지털 메뉴보드 전환 제안'); assert.equal(titleWithoutCustomer('C 커피', 'C 커피'), 'C 커피');
assert.deepEqual(twoLines('디지털 메뉴보드 전환 제안'), ['디지털 메뉴보드', '전환 제안']); assert.deepEqual(twoLines('메뉴보드 제안'), ['메뉴보드 제안']);
assert.deepEqual(linesValue(['a<b', 'c']), { html: 'a&lt;b<br/>c' }); assert.equal(linesValue(['x']), 'x');
const today = new Date(2026, 10, 26);
let cover = coverPlan([{ i: 1, text: 'SAMSUNG', fs: 14 }, { i: 2, text: 'BUSINESS PROPOSAL', fs: 12 }, { i: 3, text: 'AI 스토어 구축 제안서', fs: 54 }, { i: 4, text: '신메뉴가 모든 매장에 제때 도착하는 AI 스토어', fs: 18 }, { i: 5, text: '2026. 10', fs: 14 }, { i: 6, text: '모닝브루 가맹본부', fs: 16 }],
  { aliases: customerAliases('모닝브루 가맹본부'), customer: 'C 커피', title: 'C 커피 디지털 메뉴보드 전환 제안', now: today });
assert.deepEqual(cover, { set: { 3: { html: '디지털 메뉴보드<br/>전환 제안' }, 5: '2026. 11', 6: 'C 커피' }, title: 3, tagline: 4 });
cover = coverPlan([{ i: 1, text: '고객사 로고', fs: 12 }, { i: 3, text: '카페·베이커리 AI 카페 제안서', fs: 50 }, { i: 4, text: '메뉴보드부터 쇼케이스까지 이어지는 카페 경험', fs: 18 }, { i: 6, text: '2026. 10. 22', fs: 14 }],
  { aliases: ['카페·베이커리'], customer: '한빛커피', title: '한빛커피 디지털 메뉴보드 및 키오스크 도입 제안', now: today });
assert.deepEqual(cover.set, { 3: { html: '한빛커피<br/>디지털 메뉴보드 및 키오스크 도입 제안' }, 6: '2026. 11. 26' }); assert.equal(cover.tagline, 4);
assert.deepEqual(coverPlan([{ i: 3, text: 'AI 스토어 구축 제안서', fs: 54 }], { customer: 'C 커피', title: '새 제안서', now: today }).set, {}, '이름을 짓지 않은 제안서는 표지 제목을 건드리지 않는다');
pass('표지는 이 제안서의 제목 · 고객 · 오늘 날짜가 되고(제목 아래 한 줄은 다시 쓸 칸으로 알려 준다) 바닥글은 고객 이름을 한 번만 쓴다');

for (const t of ['186개 매장', '3.2일', '월 41건', '메뉴보드 558대 · 매장당 3면', '2026년 가을 시즌', 'QM55C 3대', '5분 안에 반영']) assert(hasFigure(t), t);
for (const t of ['01', 'Q1', '01 / 06', 'p.3–4', 'QM55C', 'STEP 2', 'CONFIDENTIAL · 3', '본사 일괄 배포', '03 · AI 스토어', 'DVM S2', 'Galaxy Tab S10']) assert(!hasFigure(t), t);
for (const [t, fs] of [['46', 40], ['8.6', 36], ['82%', 32], ['3.2일', 30], ['120', 28], ['5분', 28]]) assert(isBigFigure(t, fs), t);
for (const [t, fs] of [['01', 40], ['3', 40], ['46', 14], ['QM55C', 40], ['본사', 40], ['2026', 14]]) assert(!isBigFigure(t, fs), t + ' — 차례 번호 · 작은 글자 · 글은 큰 숫자가 아니다');
const settled = settleUnknown([{ i: 4, text: '메뉴보드 [00]대 · 매장당 3면' }, { i: 7, text: '[00]일' }, { i: 9, text: '전국 120개 매장' }, { i: 11, text: '[00]' }],
  [{ i: 7, text: '3.2일', fs: 30 }, { i: 8, text: '전 매장 반영 소요', fs: 12 }, { i: 9, text: '전국 186개 매장', fs: 14 }, { i: 11, text: '41', fs: 30 }, { i: 12, text: '건', fs: 30 }]);
assert.deepEqual([...settled], [[4, '메뉴보드 · 매장당 3면'], [7, ''], [8, ''], [9, '전국 120개 매장'], [11, ''], [12, '']]);
assert.equal(withoutUnknown('Infinite AI 공기청정기 [00]대 · 매장당 [00]대'), 'Infinite AI 공기청정기', '수치를 세던 말만 남은 마디는 함께 걷는다');
assert.equal(withoutUnknown('지금 → 바라는 모습 — [00]년 [00]호점'), '지금 → 바라는 모습'); assert.equal(withoutUnknown('무풍 에어컨 4Way · [00]대 · 층마다 [00]대'), '무풍 에어컨 4Way');
assert.equal(withoutUnknown('그대로인 글 — 끝'), '그대로인 글 — 끝'); assert.equal(withoutUnknown('[00]'), ''); assert.equal(withoutUnknown('약 [00]곳'), '');
assert.equal(withoutUnknown('300실 · [00]개 객실층 — 객실 환경을 바꾸는 제안'), '300실 — 객실 환경을 바꾸는 제안');
assert.equal(withoutUnknown('[00]실 · [00]개 객실층 — 객실 환경을 바꾸는 제안'), '객실 환경을 바꾸는 제안'); assert.equal(withoutUnknown('메뉴보드 [00]대 · 매장당 3면'), '메뉴보드 · 매장당 3면');
assert.equal(withoutUnknown('교체 설비 · [00]개 객실층 · 메뉴보드 [00]대'), '교체 설비 · 메뉴보드', '수치만 세던 마디는 걷고, 이름이 앞에 온 마디는 이름을 남긴다');
assert.equal(withoutUnknown('지금 → 바라는 모습 —'), '지금 → 바라는 모습', '자리표시가 없어도 끝에 걸린 이음표는 정리한다');
// 모델이 이름까지 지워 칸이 통째로 비면 맨 앞의 이름은 남긴다 — 수치만 있던 칸 · 조사 문구 · 제외한 대상은 비운다
const lead = settleUnknown([{ i: 1, text: '[00] · [00]대 · 층마다 [00]대' }, { i: 2, text: '[00]' }, { i: 3, text: '[00]' }, { i: 4, text: '[00]' }],
  [{ i: 1, text: '무풍 시스템에어컨 4Way · 22대 · 층마다 2대' }, { i: 2, text: '가맹운영팀 인터뷰 · 2026년 가을 기록 — 186개 매장 기준' }, { i: 3, text: 'DT · 가두 플래그십 40곳' }, { i: 4, text: '3.2일' }], { excluded: ['DT'] });
assert.deepEqual([...lead], [[1, '무풍 시스템에어컨 4Way'], [2, ''], [3, ''], [4, '']]);
const stated = statedScale('그랜드오션호텔이 객실 300실의 TV를 교체. 로비 사이니지 4대. 전국 120개 매장');
assert.deepEqual([...stated].sort(), ['device:4', 'room:300', 'site:120']);
const mask = (x) => maskUnstatedScale(x, stated);
assert.equal(mask('무풍 시스템에어컨 1Way · 300대 · DVM S2 실외기'), '무풍 시스템에어컨 1Way · [00]대 · DVM S2 실외기', '객실 300실이 에어컨 300대를 뜻하지는 않는다');
assert.equal(mask('사이니지 4대 · 300실 기준 · 120곳'), '사이니지 4대 · 300실 기준 · 120곳');
assert.equal(mask('3대 가치와 QM55C 2대를 실시간 대기 곳곳에'), '3대 가치와 QM55C [00]대를 실시간 대기 곳곳에');
assert.equal(mask('4~14층 11개 객실층 198실 기준'), '4~14층 [00]개 객실층 [00]실 기준');
assert.equal(mask('55형 · 500nit · 24시간'), '55형 · 500nit · 24시간'); assert.equal(mask('드라이브스루 · 로드숍 32곳의 사이니지'), '드라이브스루 · 로드숍 [00]곳의 사이니지');
pass('모르는 수치는 걷어 내고(수치만 있던 칸은 딸린 이름표와 함께 비운다) 요구사항이 말하지 않은 설치 규모는 남지 않는다');
// 고객 숫자 칸(시장 분석의 현황 지표 값 · 사업장 지역 분석의 권역 수와 합계 · 과제의 숫자) — 숫자만 든 칸이라 단위가 옆 칸에 있다: 요구사항 글에 없는 숫자는 [00](→ 빈칸)
const numbers = statedNumbers('C 버거가 전국 50개 매장의 메뉴판을 바꾸려 합니다. 메뉴 변경에 4.5일, 연 1,200건.');
assert.deepEqual([...numbers].sort(), ['1200', '4.5', '50']);
const figure = (x) => maskUnstatedFigure(x, numbers);
assert.equal(figure('320'), '[00]', '샘플 고객의 매장 수'); assert.equal(figure('50'), '50'); assert.equal(figure('172곳'), '[00]'); assert.equal(figure('4.5일'), '4.5일'); assert.equal(figure('1,200'), '1,200');
assert.equal(figure('9일'), '[00]'); assert.equal(figure(''), ''); assert.equal(figure('곳'), '곳'); assert.equal(figure('50곳 가운데 12곳'), '[00]', '하나라도 말하지 않은 숫자면 걷는다');
assert.deepEqual([...settleUnknown([{ i: 3, text: figure('320') }], [{ i: 2, text: '전국 매장', fs: 18 }, { i: 3, text: '320', fs: 56 }, { i: 4, text: '곳', fs: 20 }])], [[3, ''], [4, '']], '숫자가 걷히면 옆 칸의 단위도 함께 비운다');
pass('고객 숫자 칸: 요구사항이 말하지 않은 숫자는 남지 않는다(단위가 옆 칸에 있어도)');

// scenario_names.json — 따로 적어 둔 이름은 그 샘플의 글에 실제로 있어야 한다(시나리오를 다시 만들어 이름이 바뀌면 여기서 알려 준다)
const names = JSON.parse(fs.readFileSync(new URL('../web/src/domain/templates/scenario_names.json', import.meta.url), 'utf8')).names;
// 고객 맞춤 샘플 = 관리자 구성으로 조립한 샘플 30(sample_scenarios.json — 고객 제안 · 실제 고객 · 구독). 업종 표준 제안서는 고객 이름 대신 업종 이름을 쓴다
const decks = Object.assign({}, ...['sample_scenarios.json'].map((f) => JSON.parse(fs.readFileSync(new URL('../web/src/domain/templates/' + f, import.meta.url), 'utf8'))).map((d) => Object.fromEntries(d.scenarios.map((x) => [x.id, { s: x, fills: d.fills[x.id], customer: d.customers[x.id] }]))));
for (const [id, list] of Object.entries(names)) {
  assert(decks[id], '없는 샘플: ' + id);
  const text = JSON.stringify(decks[id].fills) + decks[id].s.title;
  for (const name of list) assert(text.includes(name), id + ' 의 글에 없는 이름: ' + name);
}
// 모든 고객 맞춤 샘플: 이름을 바꾼 뒤 샘플 고객의 이름(첫 낱말)이 글에 남지 않는다
let leftovers = 0;
for (const [id, deck] of Object.entries(decks)) {
  const swap = renamer(customerAliases(deck.customer, names[id] || []), '테스트고객');
  const first = deck.customer.split(/\s+/)[0];
  if (first.length < 3) continue;
  for (const page of deck.fills) for (const v of Object.values(page.t || {})) {
    const cell = String(v && typeof v === 'object' ? v.html : v).replace(/<[^>]+>/g, ' ');
    if (swap(cell).includes(first)) { leftovers += 1; console.log('  남은 이름:', id, first, '←', cell.slice(0, 60)); }
  }
}
assert.equal(leftovers, 0, '이름을 바꾼 뒤에도 샘플 고객의 이름이 남은 칸이 있다');
pass('샘플마다 적어 둔 이름은 실제 글에 있고, 고객 맞춤 샘플 ' + Object.keys(decks).length + '개 모두 이름을 바꾸면 샘플 고객의 이름이 남지 않는다');

// ---------------------------------------------------------------- deck-plan.js
const doc = { units: [
  { n: 1, title: '제안서 표지', text: '제안서 표지\nA 커피', nPic: 1 }, { n: 2, title: '숨긴 장', text: '숨김', hidden: true }, { n: 3, title: '', text: '' },
  { n: 4, title: '제안 개요', text: '제안 개요\n배경과 목표  를   정리', nTable: 1 }, { n: 5, title: '제품 구성', text: 'QM55C 3대' }, { n: 6, title: '도입 사례', text: 'C 리조트' }, { n: 7, title: '제품 구성 2', text: '옥외 사이니지' },
] };
const slides = deckSlides(doc);
assert.deepEqual(slides.map((s) => s.n), [1, 4, 5, 6, 7]);
assert.equal(slides[1].text, '배경과 목표 를 정리'); assert.equal(slides[1].tables, 1); assert.equal(slides[0].pics, 1);
const PARTS = [{ key: 'overview', name: '제안 개요', goal: 'g' }, { key: 'space', name: '제품 제안' }, { key: 'case', name: '유관 사례' }];
const body = planRequest(slides, PARTS);
assert.deepEqual(body.parts[1], { key: 'space', name: '제품 제안', goal: '' });
assert.deepEqual(body.slides[0], { n: 1, title: '제안서 표지', text: 'A 커피', pics: 1 });
assert.equal(planRequest(Array.from({ length: 300 }, (_, i) => ({ n: i + 1, title: 't', text: 'x'.repeat(900) })), PARTS).slides.length, DECK_MAX_SLIDES);
assert.equal(planRequest([{ n: 1, title: 't', text: 'x'.repeat(900) }], PARTS).slides[0].text.length, 500);
pass('옮길 장은 숨긴 장 · 빈 장을 빼고 원본 번호 그대로 — 서버에는 제목과 글 앞부분만 보낸다');

const rows = [{ n: 1, part: 'skip' }, { n: 4, part: 'overview' }, { n: 5, part: 'space' }, { n: 6, part: 'case' }, { n: 7, part: 'space' }];
const plan = groupPlan(rows, slides, PARTS.map((x) => x.key));
assert.deepEqual(plan, { parts: [{ key: 'overview', slides: [4] }, { key: 'space', slides: [5, 7] }, { key: 'case', slides: [6] }], skipped: [1], over: 0 });
assert.deepEqual(groupPlan([{ n: 4, part: 'nope' }], slides.slice(1, 2), ['overview']), { parts: [], skipped: [4], over: 0 });
assert.deepEqual(deckSummary(plan, slides), { parts: [{ key: 'overview', n: 1 }, { key: 'space', n: 2 }, { key: 'case', n: 1 }], slides: 5, skipped: 1, over: 0 });
pass('장은 파트별로 묶인다(파트는 원본에 처음 나온 순서 · 건너뛴 장은 따로)');

const TEMPLATES = [{ id: 'basic', tocs: ['overview', 'needs', 'space', 'sol', 'svc', 'case', 'pspec'] }, { id: 'detail', tocs: ['overview', 'ua', 'needs', 'value', 'case', 'why', 'pspec'] }];
assert.deepEqual(pickComposition(['overview', 'space', 'case'], TEMPLATES), { base: 'basic', drop: ['needs', 'sol', 'svc'], missing: [] });
assert.deepEqual(pickComposition(['overview', 'ua', 'why', 'value', 'space'], TEMPLATES), { base: 'detail', drop: ['needs', 'case'], missing: ['space'] });
assert.deepEqual(pickComposition(['space'], TEMPLATES), { base: 'basic', drop: ['sol', 'svc', 'case'], missing: [] }); // 파트가 4개보다 적어지지 않게 앞에서부터 되돌린다
assert.equal(pickComposition(['zzz'], TEMPLATES), null); assert.equal(pickComposition([], TEMPLATES), null);
pass('원본과 파트가 가장 많이 겹치는 관리자 구성을 고르고, 원본에 없는 파트를 뺀다(제품 스펙은 남기고 파트는 4개 이상)');

const blocks = deckBlocks(plan, slides, (key) => PARTS.find((x) => x.key === key).name);
assert.deepEqual(blocks.filter((b) => b.k === 'h').map((b) => b.t), ['제안 개요', '제품 제안', '유관 사례']);
assert.equal(blocks[1].t, '[4쪽] 제안 개요\n배경과 목표 를 정리');
assert(blocks.some((b) => b.t === '[7쪽] 제품 구성 2\n옥외 사이니지'));
assert(!blocks.some((b) => /표지/.test(b.t)));
const long = deckBlocks({ parts: [{ key: 'overview', slides: Array.from({ length: 80 }, (_, i) => i + 1) }] }, Array.from({ length: 80 }, (_, i) => ({ n: i + 1, title: '장', text: '가'.repeat(3000) })), () => '개요');
assert(long.reduce((a, b) => a + b.t.length, 0) < 52000);
pass('요구사항에 들어갈 글은 파트 이름 아래 「[n쪽] 제목 + 글」로 묶이고 전체 길이를 넘지 않는다');

// ---------------------------------------------------------------- deck-knowledge.js (내용만 참고 — 지식 베이스)
const kSlides = [{ n: 1, title: '표지', text: 'B 호텔' }, { n: 2, title: '고객 현황', text: '객실 300실' }, { n: 3, title: '제안 구성', text: 'HG55BU 300대 · LYNK Cloud' }, { n: 4, title: '기대 효과', text: '교체 기간 단축' }];
assert.deepEqual(knowledgeRequest([...kSlides, { n: 5, title: '긴 장', text: '가'.repeat(3000) }]).slides.map((x) => x.text.length), [4, 7, 24, 8, 900], '서버에는 장마다 제목과 글 앞부분만 보낸다');
const kb = buildKnowledge([{ n: 3, kind: 'offering', facts: ['호텔 TV 300대 교체'], items: ['HG55BU', 'LYNK Cloud'] }, { n: 1, kind: 'other', facts: [], items: [] },
  { n: 2, kind: 'customer', facts: ['객실 300실 운영', ' '], items: [] }, { n: 4, kind: 'effect', facts: [], items: ['lynk cloud'] }], kSlides, { name: '제안서.pptx' });
assert.deepEqual(kb.sections.map((x) => [x.key, x.entries.map((e) => e.n)]), [['customer', [2]], ['offering', [3]]], '갈래는 정해진 순서 · 사실이 없는 장과 표지는 빠진다');
assert.deepEqual(kb.sections[0].entries[0], { n: 2, title: '고객 현황', facts: ['객실 300실 운영'] });
assert.deepEqual(kb.items, ['HG55BU', 'LYNK Cloud'], '같은 이름은 한 번만(대소문자 무시)'); assert.equal(knowledgeFacts(kb), 2); assert.equal(kb.slides, 4);
assert.deepEqual(knowledgeBlocks(kb), [{ k: 'h', n: 2, t: '고객 현황' }, { k: 'p', t: '[2쪽] 고객 현황\n- 객실 300실 운영' }, { k: 'h', n: 2, t: '제안 내용' }, { k: 'p', t: '[3쪽] 제안 구성\n- 호텔 TV 300대 교체' },
  { k: 'h', n: 2, t: '제품 · 솔루션' }, { k: 'p', t: 'HG55BU, LYNK Cloud' }]);
assert.deepEqual(KNOWLEDGE_SECTIONS.map(([key]) => key), ['customer', 'need', 'offering', 'effect', 'case', 'plan', 'price']);
pass('올린 제안서의 내용만 참고할 때: 장마다의 사실을 갈래별로 묶은 지식 베이스가 「[n쪽] 제목 + 사실」로 요구사항에 들어간다');

// ---------------------------------------------------------------- deck-restore.js (장표를 살려 씀 — 원본 순서 그대로)
const rSlides = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ n }));
const rRows = [{ n: 1, part: 'skip' }, { n: 2, part: 'skip' }, { n: 3, part: 'overview' }, { n: 4, part: 'space' }, { n: 5, part: 'space' }, { n: 6, part: 'case' }, { n: 7, part: 'skip' }];
assert.deepEqual(groupRestored(rSlides, rRows, ['overview', 'space', 'case']), { cover: 1, groups: [{ key: 'overview', slides: [2, 3] }, { key: 'space', slides: [4, 5] }, { key: 'case', slides: [6, 7] }] },
  '맨 앞의 skip 은 표지 · 그 밖의 skip 은 이웃 목차에 붙는다(원본 순서 그대로)');
assert.deepEqual(groupRestored(rSlides.slice(0, 5), [{ n: 1, part: 'space' }, { n: 2, part: 'case' }, { n: 3, part: 'skip' }, { n: 4, part: 'space' }, { n: 5, part: 'nope' }], ['space', 'case']),
  { cover: null, groups: [{ key: 'space', slides: [1] }, { key: 'case', slides: [2] }, { key: 'space', slides: [3, 4, 5] }] }, '떨어져 다시 나온 파트는 새 목차 · 모르는 파트는 skip 으로 다룬다');
assert.deepEqual(groupRestored(rSlides.slice(0, 3), [], ['space']), { cover: 1, groups: [{ key: 'free', slides: [2, 3] }] });
assert.deepEqual(groupRestored([{ n: 1 }], [{ n: 1, part: 'skip' }], ['space']), { cover: null, groups: [{ key: 'free', slides: [1] }] }, '한 장뿐이면 표지로 떼지 않는다');
assert.equal(swapNames('객실에 HG43BU 300대, 로비에 hg43bu 2대. HG43BU-N 은 그대로', [['HG43BU', 'HG55BU']]), '객실에 HG55BU 300대, 로비에 HG55BU 2대. HG43BU-N 은 그대로', '모델 코드는 낱말 경계에서만 바꾼다');
assert.equal(swapNames('호텔 TV 43" 과 XHG43BU', [['HG43BU', 'HG55BU'], ['호텔 TV 43"', '호텔 TV 55" (HBU)']]), '호텔 TV 55" (HBU) 과 XHG43BU');
assert.equal(swapNames('바꿀 것이 없다', [['A', 'A'], ['', 'B']]), '바꿀 것이 없다');
assert(isRestoredLayout(restoredLayoutId('dabc12', 7)) && deckOfLayout('L_MY_DKdabc12_7') === 'dabc12' && !isRestoredLayout('L_MY_abc') && !isRestoredLayout('L_PH_P3_A'));
pass('올린 제안서의 장표를 살려 쓸 때: 복원한 장은 원본 순서 그대로 목차로 묶이고, 제품 이름 · 모델 코드만 바뀐다');

// ---------------------------------------------------------------- 채팅 로직 — 서버가 주는 값을 화면이 읽는다(관리자 「채팅 로직 관리」)
{
  const { logicView, setChatLogic, chatLogic, requestText } = await import('../web/src/services/proposal-chat/logic.js');
  const { tagSegs, newChat: startChat, nextGreeting: nextOf, ANSWER_ACTION } = await import('../web/src/domain/proposals/chat.js');
  const python = new URL('../.venv/bin/python', import.meta.url).pathname, rootDir = new URL('../../', import.meta.url).pathname;
  const server = (code) => JSON.parse(execFileSync(python, ['-B', '-c', code], { cwd: rootDir, env: { ...process.env, WINMATE_CHAT_LOGIC: '/nonexistent/chat_logic.json' }, encoding: 'utf8' }));
  // 기본값: 서버의 화면용 값 = 화면이 들고 있는 기본값(같은 파일 chat-start.json 에서 온다)
  const base = server('import json; from app.api import chat_logic as c; print(json.dumps(c.client_view()))');
  const view = logicView(base);
  assert.deepEqual(view.greetings, GREETINGS); assert.deepEqual(view.examples, EXAMPLES); assert.deepEqual(view.deckUses, DECK_USES);
  assert.deepEqual([view.others, view.yes, view.fileNames, view.recommendCount, view.custom], [{ button: true, label: '기능 요청하기', prefix: '[기능 요청]' }, '예', FILE_KIND_NAME, 5, []]);
  assert.equal(view.stamp, base.stamp); assert.equal(view.attach, true);
  // 관리자가 「첨부 파일 확인」을 껐다 → 화면은 첨부를 받지 않는다(추천 질문도 파일이 없는 것만)
  const noFiles = logicView(server(`import json
from app.api import chat_logic as c
d = c.defaults(); d['files']['on'] = False
print(json.dumps(c.client_view(c.Logic(c.check(d)))))`));
  assert.deepEqual([noFiles.attach, noFiles.examples.map((e) => e.kind)], [false, ['brief']]);
  // 관리자가 바꾼 값: 서버가 검증해 준 문서 → 화면의 값
  const edited = server(`import json
from app.api import chat_logic as c
d = c.defaults()
d['intents']['others'].update(button=False, button_label='개발팀에 요청', request_prefix='[요청]')
d['intents']['use_deck']['on'] = False
d['start']['greetings'] = ['어서 오세요.']
d['start']['examples'] = [{'kind': 'brief', 'text': '로비 화면을 @{product:qm55c} 로 제안해 주세요.'}]
d['files']['yes'] = '네 맞아요'; d['files']['proposal']['name'] = '기존 제안서'; d['tasks']['recommend']['count'] = 3
d['custom'] = [{'key': 'c_guide', 'label': '사용법', 'when': '사용법을 물었다', 'mode': 'fixed', 'text': '왼쪽 위에서 시작해요.', 'button': True}]
logic = c.Logic(c.check(d)); logic.stamp = 'edited'
print(json.dumps(c.client_view(logic)))`);
  const next = setChatLogic(edited);
  assert.equal(chatLogic(), next);
  assert.deepEqual(next.greetings, ['어서 오세요.']);
  assert.deepEqual(next.examples, [{ kind: 'brief', text: '로비 화면을 @{product:qm55c} 로 제안해 주세요.', segs: [{ t: '로비 화면을 ' }, { ref: 'product:qm55c' }, { t: ' 로 제안해 주세요.' }] }]);
  assert.deepEqual(next.deckUses.map((u) => u.kind), ['use_content'], '꺼 둔 쓰임은 활용 질문에 놓지 않는다');
  assert.deepEqual([next.others, next.yes, next.fileNames.proposal, next.recommendCount, next.custom], [{ button: false, label: '개발팀에 요청', prefix: '[요청]' }, '네 맞아요', '기존 제안서', 3, [{ key: 'c_guide', button: true }]]);
  assert.equal(requestText('날씨 알려 줘'), '[요청] 날씨 알려 줘');
  assert.equal(startChat(nextOf(0, next.greetings.length), 1000, next.greetings).msgs[0].text, '어서 오세요.', '인사는 관리자가 정한 것 가운데 하나다');
  assert.deepEqual(tagSegs('@{solution:magicinfo} 로'), [{ ref: 'solution:magicinfo' }, { t: ' 로' }]);
  assert.deepEqual(resolveAction({ action: ANSWER_ACTION, intent: 'c_guide', button: true }), { action: 'answer', intent: 'c_guide', button: true });
  // 모양이 다른 값은 기본값으로(화면이 깨지지 않는다)
  const broken = logicView({ greetings: [3, ''], examples: 'x', others: { button_label: 7 }, yes: '', recommend: { count: 99 } });
  assert.deepEqual([broken.greetings, broken.examples, broken.others.label, broken.yes, broken.recommendCount, broken.attach], [GREETINGS, EXAMPLES, '기능 요청하기', '예', 5, true]);
  setChatLogic(base);
  pass('관리자 「채팅 로직 관리」의 값: 서버가 주는 모양을 화면이 그대로 읽는다 — 인사 · 추천 질문(태그) · 활용 질문 · 버튼 · 더한 종류, 모양이 다른 값은 기본값');
}

console.log(`${n}/${n} proposal chat domain checks passed`);
