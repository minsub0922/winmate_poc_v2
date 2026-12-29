// 대화형 제안서 — 서버 요청 (app/api/proposal_chat.py). 모든 답은 실제 모델의 답이고, 형식이 다르면 오류로 다룬다(대신 만든 답 없음).
import { requestCompletion, postJson } from '../../api/client.js';
import { CHAT_ACTIONS, STATE_ACTIONS, ANSWER_ACTION, FILE_KIND_NAME, SAMPLE_COUNT } from "../../domain/proposals/chat.js";

// 지원하는 intent 만 있다(사용자 지시 2026-11-27) — 그 밖의 말은 others(정해진 문장 + 「기능 요청하기」)
//   brief · revise(요구사항) · recommend(DSS 추천 질문) · confirm_file(첨부 파일이 요구서인지 제안서인지 확인받기) · file_yes · file_fix(그 확인의 답)
//   · ask_deck_use(제안서를 어떻게 쓸지 묻기) · use_deck(장표를 살려 씀) · use_content(내용만 참고) · others
//   · answer(관리자 「채팅 로직 관리」가 더한 종류 — 바로 답한다)
const ACTIONS = [...CHAT_ACTIONS, ...STATE_ACTIONS, ANSWER_ACTION];
const FILE_KINDS = Object.keys(FILE_KIND_NAME);
const fail = (message, code = 'invalid_output') => Object.assign(new Error(message), { code });

/**
 * 대화 세션(서버가 들고 있는 대화 상태 — OpenAI 의 conversation 과 같은 방식: app/api/chat_sessions.py).
 * 턴은 세션 id 만 보내고, 앞의 대화와 「지금 무엇을 물어 두었는지」는 서버가 세션에서 읽는다.
 * createSession({ proposal, items }) → id · appendSession(id, { items, state? }) — 모델을 거치지 않고 일어난 일(앱이 스스로 한 말)을 세션에 적는다
 */
export async function createSession(body = {}, signal) {
  const result = await postJson('/api/proposal-chat/sessions', body, signal);
  if (!result || typeof result.id !== 'string') throw fail('대화를 시작하지 못했어요. 다시 시도해 주세요.');
  return result.id;
}
export const appendSession = (id, body, signal) => postJson('/api/proposal-chat/sessions/' + encodeURIComponent(id) + '/items', body, signal);

/**
 * 한 턴 — body: { session, message, stage, files, context, intent?, event? }.
 * onAction(route): 처리(action)가 정해지는 즉시(답 글보다 먼저) · onText(text): 지금까지 받은 답 글.
 * → { action, file_kind, reply, customer, title, pending, branch, model, logic(쓴 채팅 로직의 지문), intent · button(answer 일 때) }
 */
export async function requestTurn(body, { signal, onText, onAction, legacy = false } = {}) {
    const result = await requestCompletion({ ...body, stream: true }, { endpoint: legacy ? "/api/proposal-chat/turn" : "/api/proposal-chat/v2/turn", signal, onText: (frame) => onText && onText(frame.text), onEvent: (event) => {
    if (event.type === "action" && ACTIONS.includes(event.action) && onAction) onAction(event);
  } });
  const waitingForRequest = result?.pending?.kind === "requirements_use" && result.file_kind === "requirements" && ["file_yes", "file_fix"].includes(result.action);
  if (!result || result.mode !== "real" || !ACTIONS.includes(result.action) || typeof result.reply !== "string" || !result.reply.trim() && !waitingForRequest || ["confirm_file", "file_yes", "file_fix"].includes(result.action) && !FILE_KINDS.includes(result.file_kind)) {
    throw fail("답변을 확인하지 못했어요. 다시 시도해 주세요.");
  }
  return result;
}

/**
 * DSS 추천 — body: { request, industry, context, scenarios: [{ title, summary }], candidates: [{ ref, name, kind, line, used_in }], count }
 * → { picks: [{ ref, why }](보낸 후보 안에서만 · 한 번씩), reply }
 */
export async function requestRecommend(body, signal) {
  const result = await postJson('/api/proposal-chat/recommend', body, signal);
  const data = result && result.mode === 'real' && result.data;
  const refs = new Set(body.candidates.map((c) => c.ref));
  if (!data || !Array.isArray(data.picks) || typeof data.reply !== 'string' || !data.reply.trim()
    || data.picks.some((x) => !x || !refs.has(x.ref) || typeof x.why !== 'string' || !x.why.trim()) || new Set(data.picks.map((x) => x.ref)).size !== data.picks.length) {
    throw fail('추천을 받지 못했어요. 다시 시도해 주세요.');
  }
  return { picks: data.picks.map((x) => ({ ref: x.ref, why: x.why.trim() })), reply: data.reply.trim(), model: result.model || '' };
}

const KNOWLEDGE_KINDS = ['customer', 'need', 'offering', 'effect', 'case', 'plan', 'price', 'other'];
/** 올린 제안서의 장마다 글 → 구조화한 지식 — body: { slides: [{ n, title, text }] } → [{ n, kind, facts: [], items: [] }] (보낸 장을 한 번씩) */
export async function requestDeckKnowledge(body, signal) {
  const result = await postJson('/api/proposal-chat/deck-knowledge', body, signal);
  const rows = result && result.mode === 'real' && result.data && Array.isArray(result.data.slides) ? result.data.slides : null;
  if (!rows || rows.length !== body.slides.length || body.slides.some((s) => !rows.some((r) => r && r.n === s.n)) || new Set(rows.map((r) => r.n)).size !== rows.length
    || rows.some((r) => !KNOWLEDGE_KINDS.includes(r.kind) || !Array.isArray(r.facts) || !Array.isArray(r.items))) {
    throw fail('제안서의 내용을 정리하지 못했어요. 다시 시도해 주세요.');
  }
  return rows.map((r) => ({ n: r.n, kind: r.kind, facts: r.facts.filter((x) => typeof x === 'string' && x.trim()), items: r.items.filter((x) => typeof x === 'string' && x.trim()) }));
}

/** 샘플 버티컬 시나리오를 활용할 때 고칠 장 — → [{ id, reason }] (보낸 장의 id 만) */
export async function requestSamplePlan(body, signal) {
  const result = await postJson('/api/proposal-chat/sample-plan', body, signal);
  const update = result && result.mode === 'real' && result.data && Array.isArray(result.data.update) ? result.data.update : null;
  const ids = new Set(body.sheets.map((s) => s.id));
  if (!update || update.some((x) => !x || !ids.has(x.id) || typeof x.reason !== 'string')) throw fail('고칠 장을 정하지 못했어요. 다시 시도해 주세요.');
  return { update, branch: result.branch || '', model: result.model || '' };
}
export async function requestImprovementPlan(body, signal) {
  const result = await postJson("/api/proposal-chat/improvement-plan", body, signal);
  const data = result?.mode === "real" && result.data;
  if (data?.clarification && !data.target) return { clarification: String(data.clarification) };
  const target = body.targets.find((t) => t.id === data?.target);
  if (!target || !Array.isArray(data.changes) || !data.changes.length) throw fail("개선할 범위를 정하지 못했어요.");
  return { target: target.id, changes: data.changes };
}
export async function requestSampleSearch(body, signal) {
  const result = await postJson("/api/proposal-chat/sample-search", body, signal);
  const data = result?.mode === "real" && result.data;
  if (typeof data?.reply !== "string" || !data.reply.trim() || !Array.isArray(data.picks) || data.picks.length > SAMPLE_COUNT || data.picks.some((pick) => typeof pick?.id !== "string" || typeof pick?.reason !== "string") || new Set(data.picks.map((pick) => pick.id)).size !== data.picks.length) throw fail("샘플 검색 결과를 확인하지 못했어요.");
  return { reply: data.reply.trim(), picks: data.picks };
}

/**
 * 샘플의 장 하나에서 고칠 칸 — body: { requirement, sample: { title, customer, names }, part, sheet, scope: 'facts' | 'full', check?, reason, cells: [{ i, text, max, must? }], swaps, excluded? }
 * → { cells: [{ i, text }](보낸 칸 · 한도 안의 글만 — 모르는 수치는 [00]), drop(이 장을 뺀다 — check 로 물었을 때만), excludedWords(check 로 물은 장에서 찾은, 요구사항이 제외한 대상의 낱말),
 *     unsettled(끝내 규칙에 맞게 답하지 못해 샘플 그대로 둔 칸), model }
 */
export async function requestSamplePatch(body, signal) {
  const result = await postJson('/api/proposal-chat/sample-patch', body, signal);
  const cells = result && result.mode === 'real' && result.data && Array.isArray(result.data.cells) ? result.data.cells : null;
  const known = new Map(body.cells.map((c) => [c.i, c]));
  if (!cells || cells.some((c) => !c || !known.has(c.i) || typeof c.text !== 'string' || !c.text.trim() || [...c.text.replaceAll('[00]', '')].length > known.get(c.i).max)) throw fail('고칠 내용을 받지 못했어요. 다시 시도해 주세요.');
  const drop = body.check === true && result.data.drop === true;
  const unsettled = new Set(Array.isArray(result.data.unsettled) ? result.data.unsettled.filter((i) => known.has(i)) : []);
  for (const c of body.cells) if (c.must && !cells.some((row) => row.i === c.i && row.text.trim() !== c.text.trim())) unsettled.add(c.i);
  return { cells, drop, excludedWords: body.check === true && Array.isArray(result.data.excluded_words) ? result.data.excluded_words.filter((w) => typeof w === "string" && w.trim().length >= 2).slice(0, 8) : [], unsettled: [...unsettled], model: result.model || "" };
}

/** 오류 → 사람에게 보일 한 줄 */
export function chatErrorText(error) {
  if (!error) return '요청을 처리하지 못했어요.';
  if (error.code === 'cancelled' || error.name === 'AbortError') return '멈췄어요.';
  if (error instanceof TypeError) return '서버에 연결하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.';
  return error.message || '요청을 처리하지 못했어요. 다시 시도해 주세요.';
}
