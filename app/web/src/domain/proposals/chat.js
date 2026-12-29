// 대화형 제안서 — 새 제안서 시작의 「대화」 방식이 제안서에 남기는 기록과 정해진 문구(순수 데이터 · 계산 — DOM · 서버 없음).
//   p.mode = 'chat'          이 제안서는 대화로 시작했다(Storyboard 로 시작한 제안서에는 없다)
//   p.chat = { v, greet, stage, msgs, session?, pending?, samples?, plan?, deck? }
//     stage    'intake'(내용을 기다림) → 'ready'(요약 · DSS · 샘플 사례를 답함) → 'composing'(구성 중) → 'done'(「장표 보기」를 놓음)
//     msgs     [{ id, role: 'assistant' | 'user', at, text?, segs?, files?, card?, error? }]
//              card = { type, … } — 상황마다 쓰는 UI. 내용은 제안서의 지금 상태에서 그린다(pages/ProposalChatPage.jsx):
//                examples · summary · dss · samples(내용을 받은 뒤 하나씩 따로 이어지는 답 — key: 그 답을 만든 요구사항)
//                · compose(목차 흐름) · deck(구성이 끝난 뒤의 「장표 보기」 버튼)
//                · file-confirm(첨부한 파일이 요구서 | 제안서가 맞는지 — 「예」) · deck-use(올린 제안서를 어떻게 쓸지 — 두 가지 followup)
//                · recommend(DSS 추천 질문의 답 — 고른 제품 · 솔루션과 맞는 샘플 사례. 카드가 자기 내용을 들고 있다)
//                · others(지원하지 않는 말 — 「기능 요청하기」) · file-intent(예전 기록의 파일 의도 카드 — 보여 주기만 한다)
//     session  서버 대화 세션 id — 앞의 대화와 지금 물어 둔 것을 서버가 들고 있다(OpenAI 의 conversation 과 같은 방식: services/proposal-chat/api.js)
//     pending  지금 물어 둔 것(화면이 그릴 것 · 파일을 다시 찾을 것) — { kind: 'file', file_kind, files: [{ id, name, size, type, blob? }], segs }
//              | { kind: 'deck_use' }
//     samples  { key, status: 'pending' | 'done' | 'error', items: [{ id, reason }], pick?, error? } — 활용할 샘플 버티컬 시나리오 2개
//     plan     { kind: 'basic' | 'sample' | 'restore'(올린 제안서의 장표를 복원해 씀) | 'deck'(예전 — 옮긴 구성), scenario?, tpl?, at }
//     deck     올린 제안서 — { id(복원본 · repositories/chat-decks.js), name, slides, blob(원본 파일), restore: { status: 'running' | 'done' | 'error', done, total, error? },
//              use?: 'deck' | 'content', kb?(내용만 참고할 때 뽑은 지식), want?(함께 태그한 제품), swaps? }  (예전 기록: { file, base, drop, parts, skipped … })
// 결과물은 Storyboard 와 같다: 요구사항(p.req) · 요약(p.requirementSummary) · 매칭(p.ctx) · 목차와 장(p.parts) · 자동 구성(p.layoutPlan).
import START from './chat-start.json' with { type: 'json' };

export const CHAT_VERSION = 1;
export const CHAT_START = START;
export const SAMPLE_COUNT = 4;
export const CHAT_STAGES = ['intake', 'ready', 'composing', 'done'];

// 인사 · 추천 질문 · 버튼 이름의 기본값 — 서버(app/api/chat_logic.py)와 같은 파일을 읽는다. 관리자 「채팅 로직 관리」가 바꾼 값은
// 서버가 내려 주고(services/proposal-chat/logic.js), 여기 값은 그것을 받기 전 · 받지 못했을 때 쓴다.
/** 질문 글 속의 태그 `@{product:id}` → segs([{ t } 글 · { ref } 태그]) */
const TAG = /@\{((?:product|solution|subscription):[A-Za-z0-9_.-]{1,80})\}/g;
export function tagSegs(text) {
  const out = []; let at = 0;
  for (const m of String(text || '').matchAll(TAG)) {
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    out.push({ ref: m[1] }); at = m.index + m[0].length;
  }
  if (at < String(text || '').length) out.push({ t: text.slice(at) });
  return out;
}
/** 시작 인사 — 정해진 문구 몇 가지를 새 대화마다 돌아가며 쓴다(모델이 쓰지 않는다) */
export const GREETINGS = START.greetings;
/** 추천 질문 — 인사 아래에 followup 질문 목록으로 보여 주고, 누르면 입력칸에 그대로 들어간다(보내지는 않는다). 세 가지만 둔다(사용자 지시 2026-11-27):
 *  요구사항을 적는 질문 · RFP 를 첨부하는 질문 · 기존 제안서를 첨부해 제품을 바꿔 만드는 질문.
 *  kind: 'brief' | 'rfp' | 'deck' · file: 파일이 있어야 하는 질문(누르면 파일 고르기도 함께 연다)
 *  segs: @태그가 실제로 든 질문 — 입력칸에 태그째 들어간다({ t } 글 · { ref } 제품 'product:<id>' · 솔루션 'solution:<id>'). text 는 그 글(태그는 `@{ref}` 로).
 *  태그한 항목이 지금 카탈로그에 없으면(관리자가 끈 항목) 화면이 그 질문을 보여 주지 않는다.
 *  질문 말고는 아무것도 적지 않는다 — 이름표 · 「이렇게 입력해 보세요」 · 「@로 태그하세요」 같은 설명 없이, 태그는 질문 안에 실제로 들어 있는 것으로 보여 준다. */
export const exampleOf = (e) => { const segs = tagSegs(e.text); return { kind: e.kind, ...(e.kind !== 'brief' ? { file: true } : {}), text: e.text, ...(segs.some((x) => x.ref) ? { segs } : {}) }; };
export const EXAMPLES = START.examples.map(exampleOf);
/** 예시가 태그한 항목들 */
export const exampleRefs = (e) => ((e && e.segs) || []).map((x) => x.ref).filter(Boolean);
/** 다음에 쓸 인사 번호 — 직전에 쓴 번호 다음(처음이면 0) */
export const nextGreeting = (previous, count = GREETINGS.length) => (Number.isInteger(previous) && previous >= 0 && count > 0 ? (previous + 1) % count : 0);

let seq = 0;
export const messageId = () => 'm' + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

/** 새 대화 — 인사와 입력 예시 카드로 시작한다 */
export function newChat(greet = 0, now = Date.now(), greetings = GREETINGS) {
  const list = greetings && greetings.length ? greetings : GREETINGS;
  const g = ((greet % list.length) + list.length) % list.length;
  return { v: CHAT_VERSION, greet: g, stage: 'intake', msgs: [{ id: messageId(), role: 'assistant', at: now, text: list[g], card: { type: 'examples' } }] };
}
export const isChatProposal = (p) => !!p && p.mode === 'chat' && !!p.chat && Array.isArray(p.chat.msgs);
export const chatStage = (p) => (isChatProposal(p) && CHAT_STAGES.includes(p.chat.stage) ? p.chat.stage : 'intake');
/** 사람이 한 번이라도 말했는가 — 인사만 있는 대화는 빈 제안서로 본다(새로 시작하면 바뀐다) */
export const hasUserTurn = (p) => isChatProposal(p) && p.chat.msgs.some((m) => m.role === 'user');

/** 메시지의 글 — 태그는 이름으로(label(ref) 가 없으면 ref 그대로) */
export function messageText(m, label = (ref) => ref) {
  if (!m) return '';
  if (Array.isArray(m.segs)) return m.segs.map((s) => (s.t != null ? s.t : '@' + label(s.ref))).join('').trim();
  return String(m.text || '').trim();
}
/** 서버에 보낼 최근 대화 [{ role, content }] — 글이 있는 메시지만, 최근 n개 */
export function historyFor(msgs, label, n = 10, describeCard = () => "") {
  return (msgs || []).map((m) => {
    const picks = m.card?.type === "recommend" ? (m.card.picks || []).map(({ ref, why }) => label(ref) + " (" + why + ")") : [];
    const content = [messageText(m, label) || m.card?.reply, ...(m.files || []).map((f) => "[첨부] " + f.name), picks.length ? "추천: " + picks.join(", ") : "", m.card && describeCard(m.card)].filter(Boolean).join(" ").slice(0, 1200);
    return { role: m.role === "user" ? "user" : "assistant", content };
  }).filter((m) => m.content).slice(-n);
}

// ---------------------------------------------------------------- 턴 결과 → 화면이 할 일
/** 지원하는 intent(서버 app/api/proposal_chat.py ACTIONS 와 같다) — 그 밖의 말은 모두 others 다(사용자 지시 2026-11-27):
 *  brief · revise(요구사항) · recommend(DSS 추천 질문) · confirm_file(첨부한 파일이 요구서 | 제안서인지 확인받기) · file_yes · file_fix(그 확인의 답)
 *  · ask_deck_use(제안서를 어떻게 쓸지 묻기) · use_deck(장표를 살려 씀) · use_content(내용만 참고) */
export const CHAT_ACTIONS = ["brief", "revise", "dss_edit", "layout_choice", "sample_search", "improve", "recommend", "confirm_file", "file_yes", "file_fix", "ask_deck_use", "use_deck", "use_content", "others"];
export const STATE_ACTIONS = ["brief", "recommend", "market_research", "history_search", "others", "composing", "recompose", "sample_search", "sample_choice", "file_error", "retry_empty", "confirm_compose"];
/** 관리자가 더한 종류 — 바로 답한다(정해진 문장이나 모델이 쓴 한두 문장). 서버는 `answer` 로 알린다 */
export const ANSWER_ACTION = 'answer';
export const FILE_KIND_NAME = { requirements: '요구서', proposal: '제안서' };
/** 서버가 정한 처리 → 화면이 할 일 { action, kind? } — 모르는 처리는 others 로 다룬다 */
export function resolveAction(route) {
  const action = route && route.action;
  if (action === ANSWER_ACTION) return { action, intent: String(route.intent || ''), button: route.button === true };
  if (!CHAT_ACTIONS.includes(action) && !STATE_ACTIONS.includes(action)) return { action: "others" };
  return FILE_KIND_NAME[route.file_kind] ? { action, kind: route.file_kind } : { action };
}

/** 「어떻게 활용할까요?」 아래에 보여 주는 두 가지 답(followup 질문과 같은 모양 — 누르면 입력칸에 들어간다). 올린 제안서의 쓰임은 이 둘뿐이다 */
export const DECK_USES = Object.entries(START.deck_uses).map(([kind, text]) => ({ kind, text }));
