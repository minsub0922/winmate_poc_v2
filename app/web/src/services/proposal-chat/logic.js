// 채팅 로직 — 관리자 「채팅 로직 관리」가 정한 값 가운데 화면이 쓰는 것: 인사 · 추천 질문 · 활용 질문 · 버튼 이름 · 고르는 수 · 더한 종류.
//   서버 GET /api/proposal-chat/logic (app/api/chat_logic.py client_view). 받기 전 · 받지 못했을 때는 기본값(domain/proposals/chat-start.json).
//   턴 결과가 알려 준 지문(logic)이 지금 것과 다르면 다시 받는다. 열려 있는 대화 화면은 몇 초마다 지문을 되묻는다(checkChatLogic) —
//   관리자가 종류를 켜고 끄거나 값을 바꾸면 턴을 보내지 않아도 화면이 바로 따라온다.
import { useSyncExternalStore } from 'react';
import { requestJson } from '../../api/client.js';
import { CHAT_START, GREETINGS, EXAMPLES, DECK_USES, FILE_KIND_NAME, exampleOf } from '../../domain/proposals/chat.js';

const line = (v, max) => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const DEFAULT = Object.freeze({
  stamp: '', routingVersion: 2, greetings: GREETINGS, examples: EXAMPLES, deckUses: DECK_USES,
  others: { button: true, label: CHAT_START.others.button_label, prefix: CHAT_START.others.request_prefix.trim() },
  yes: CHAT_START.yes, fileNames: FILE_KIND_NAME, attach: true, recommendCount: CHAT_START.recommend_count, custom: [],
  availableTasks: Object.freeze([]),
});
let view = DEFAULT;
let loading = null;
const listeners = new Set();

/** 서버가 준 값 → 화면이 쓰는 모양. 모양이 다른 항목은 기본값을 쓴다(화면이 깨지지 않는다) */
export function logicView(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT;
  const greetings = Array.isArray(raw.greetings) ? raw.greetings.map((g) => line(g, 200)).filter(Boolean) : [];
  const examples = Array.isArray(raw.examples) ? raw.examples.filter((e) => e && ['brief', 'rfp', 'deck'].includes(e.kind) && line(e.text, 300)).map((e) => exampleOf({ kind: e.kind, text: e.text.trim() })) : null;
  const uses = Array.isArray(raw.deck_uses) ? raw.deck_uses.filter((u) => u && ['use_deck', 'use_content'].includes(u.kind) && line(u.text, 120)).map((u) => ({ kind: u.kind, text: u.text.trim() })) : null;
  const others = raw.others && typeof raw.others === 'object' ? raw.others : {};
  const names = raw.file_names && typeof raw.file_names === 'object' ? raw.file_names : null;
  const count = raw.recommend && Number.isInteger(raw.recommend.count) && raw.recommend.count >= 1 && raw.recommend.count <= 8 ? raw.recommend.count : DEFAULT.recommendCount;
  return {
    stamp: typeof raw.stamp === 'string' ? raw.stamp : '',
    routingVersion: raw.routing_version === 2 ? 2 : 1,   // 서버가 넓은 턴(/v2/turn)을 받는가 — 말하지 않으면 예전 서버다
    greetings: greetings.length ? greetings : DEFAULT.greetings,
    examples: examples || DEFAULT.examples,
    deckUses: uses || DEFAULT.deckUses,
    others: { button: others.button !== false, label: line(others.button_label, 20) || DEFAULT.others.label, prefix: typeof others.request_prefix === 'string' ? others.request_prefix.trim().slice(0, 30) : DEFAULT.others.prefix },
    yes: line(raw.yes, 12) || DEFAULT.yes,
    fileNames: names ? Object.fromEntries(Object.entries({ ...DEFAULT.fileNames, ...names }).map(([k, v]) => [k, line(v, 12) || DEFAULT.fileNames[k]]).filter(([k]) => k in DEFAULT.fileNames)) : DEFAULT.fileNames,
    attach: raw.attach !== false,   // 받는 파일 종류가 하나도 없으면 첨부를 받지 않는다
    recommendCount: count,
    availableTasks: Array.isArray(raw.available_tasks) ? raw.available_tasks.map((t) => line(t, 40)).filter(Boolean) : DEFAULT.availableTasks,   // 켜 둔 일 — 「가능한 작업」 말풍선
    custom: Array.isArray(raw.custom) ? raw.custom.filter((c) => c && typeof c.key === 'string').map((c) => ({ key: c.key, button: c.button === true })) : [],
  };
}

/** 지금 쓰는 값 */
export const chatLogic = () => view;
export function subscribeChatLogic(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function accept(raw) {
  const next = logicView(raw);
  if (JSON.stringify(next) !== JSON.stringify(view)) { view = next; for (const listener of [...listeners]) listener(); }
  return view;
}
/** 서버에서 받아 온다(한 번 — force 면 다시). 받지 못하면 지금 값을 그대로 쓴다 */
export function loadChatLogic({ force = false } = {}) {
  if (!loading || force) loading = requestJson('/api/proposal-chat/logic').then(accept, () => view);
  return loading;
}
/** 열려 있는 화면이 되묻는다: 지금 가진 지문을 보내고, 바뀌었을 때만 새 값을 받는다(같으면 서버는 {same} 만 답한다) */
let checking = null;
export function checkChatLogic() {
  if (!view.stamp) return loadChatLogic({ force: true });
  if (!checking) {
    checking = requestJson('/api/proposal-chat/logic?have=' + encodeURIComponent(view.stamp))
      .then((raw) => { if (raw && raw.same !== true) { accept(raw); loading = Promise.resolve(view); } return view; }, () => view)
      .finally(() => { checking = null; });
  }
  return checking;
}
/** 턴이 알려 준 지문 — 지금 것과 다르면 관리자가 바꾼 것이다 → 다시 받는다 */
export function noteLogicStamp(stamp) { if (typeof stamp === 'string' && stamp && stamp !== view.stamp) void loadChatLogic({ force: true }); }
/** 요청 글 — 머리말 + 사용자가 한 말 */
export const requestText = (ask) => [view.others.prefix, String(ask || '')].filter(Boolean).join(' ');
export const useChatLogic = () => useSyncExternalStore(subscribeChatLogic, chatLogic, chatLogic);
/** 검사 · 화면 밖에서 값을 바로 놓는다 */
export function setChatLogic(raw) { loading = Promise.resolve(accept(raw)); return view; }
