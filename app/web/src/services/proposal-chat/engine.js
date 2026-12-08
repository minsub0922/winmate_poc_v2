// 대화형 제안서 — 새 제안서 시작의 「대화」 방식. 대화가 제안서(같은 기록)를 Storyboard 와 같은 단계로 끌고 간다:
//   (대화는 쉽고 간편해야 한다 — 한 번에 한 가지: 답이 이어지는 동안과 구성하는 동안에는 입력을 받지 않는다. 사용자 지시 2026-11-26)
//   지원하는 intent 만 처리한다(사용자 지시 2026-11-27 — 그 밖의 말은 others: 정해진 문장 + 「기능 요청하기」):
//   ① 요구사항(내용 입력) → 요구사항 저장(자유형식 + @태그 연결) → 요약 · 원문 매칭(요구사항 저장과 같은 두 작업) → 업종(구성 생성하기와 같은 단계)
//      → 답은 따로따로 이어진다(analyze): 요약 → 제품 · 솔루션 · 서비스 → 활용할 샘플 버티컬 시나리오 2개
//      → [샘플 활용] 샘플의 목차 · 장을 들이고 이름 · 표지 · 수치 · 내용을 이 제안서에 맞춤 | [샘플 없이] 「기본 제안」 구성으로 목차를 놓고
//      레이아웃 자동 구성(applyTemplate — Storyboard 에서 구성을 고른 뒤 도는 그 파이프라인) → 끝나면 「장표 보기」 답을 따로 놓는다(finishCompose).
//   ② 파일 첨부 → 요구서인지 제안서인지만 가려 확인받는다(「예」 · 아니면 입력 — 답은 서버 세션의 맥락에서 읽힌다)
//      요구서 → ①의 흐름(요약 답의 「상세」에서 읽은 내용과 원본 파일을 본다)
//      제안서 → 읽는다 → 백그라운드로 우리 레이아웃으로 복원해 서버에 데이터로 보관(services/deck-restore) → 「어떻게 활용할까요?」
//               장표를 살려 씀(useDeck — 복원한 장을 원본 순서 그대로 놓는다) | 내용만 참고(useDeckContent — 장마다의 글에서 지식 베이스를 뽑아 ①로)
//   ③ DSS 추천 질문 → 맞는 샘플 사례를 먼저 찾고 그 안의 제품 · 솔루션으로 답한다(recommend — 제안서는 바꾸지 않는다)
//   만든 장표 · Storyboard 는 「장표 보기」의 팝업으로만 본다(구성하는 동안에는 볼 수 없다 — 끝난 목차의 버블을 누르면 그 목차의 장만).
// 한 턴: 파일 읽기(모델 없음) → 서버 턴(app/api/proposal_chat.py — 처리 고르기는 Decision 모델 | LLM, 답 글은 LLM 또는 정해진 문장 · 항상 짧게) → 처리 실행.
// 대화 기록은 제안서에 남고(p.chat — domain/proposals/chat.js), 모델이 읽는 대화의 맥락은 서버 세션이 든다. 진행 중 표시는 이 탭의 메모리에만 있다.
import { useSyncExternalStore } from 'react';
import { getProposal, update, uid, segRefs } from '../../repositories/proposals.js';
import { refInfo, P, S, ACTIVE_PRODUCTS } from '../catalog.js';
import { fileKind } from '../../domain/review/parse.js';
import { blocksToSegs, extensionOf } from '../attachment-extract.js';
import { takes, readUnits, readBlocks } from '../file-parser/index.js';
import { extractAttachments, INLINE_MAX } from '../attachments.js';
import { segsText, sourceSeg } from '../../domain/proposals/table-seg.js';
import { tidySegs, joinSegs, linkRequirementTags } from '../../components/requirements.jsx';
import { reqSig } from '../../components/ctxconfirm.jsx';
import { ensureRequirementSummary, withRequirementSummary } from '../requirement-summary.js';
import { savedRequirementSummary, requirementSourceKey, sourceDigest } from '../../domain/proposals/requirement-summary.js';
import { ensureMatchExtract } from '../match-extract.js';
import { aiErrorText } from '../ai.js';
import { TOCS, loadTocContent } from '../../domain/templates/toc_templates.js';
import { tplOf, dssVariant, dssDrops, variantId, partLabel } from '../../domain/templates/part_catalog.js';
import { ensureGeneration, generationErrorText, chosenVertical, applyTemplate, layoutBusy, chosenCross, crossTemplates } from '../layout-compose.js';
import { dssOf, dssLacking } from '../dss.js';
import { contextPending, LAYOUT_CONTEXT_VERSION } from '../../domain/slides/context-policy.js';
import { messageId, chatStage, isChatProposal, historyFor, resolveAction } from '../../domain/proposals/chat.js';
import { requestTurn, chatErrorText, createSession, appendSession, requestDeckKnowledge } from './api.js';
import { findSamples, shownSamples, industryOf } from './samples.js';
import { planSample, applySample, productKinds } from './sample-adapt.js';
import { recommendDss } from './recommend.js';
import { noteLogicStamp } from './logic.js';
import { readDeck, planDeck } from '../deck-import/index.js';
import { restoreDeck, canRestore } from '../deck-restore/index.js';
import { newDeckId, newFileId, saveSourceFile, loadSourceFile, loadDeck, registerDeck } from '../../repositories/chat-decks.js';
import { groupPlan, deckBlocks } from '../../domain/proposals/deck-plan.js';
import { knowledgeRequest, buildKnowledge, knowledgeBlocks, knowledgeFacts } from '../../domain/proposals/deck-knowledge.js';
import { groupRestored, swapNames } from '../../domain/proposals/deck-restore.js';
import { notify, dismissNotification } from '../notifications.js';

export const BASIC_TEMPLATE = 'basic'; // 관리자 구성 「기본 제안」 — 샘플을 고르지 않으면 이 구성으로 바로 자동 구성한다
const TOTAL_MAX = 150000;             // 자유형식 요구사항이 가질 수 있는 글자 수(요구사항 팝업과 같은 한도)
const MAX_FILES = 4;

// ---------------------------------------------------------------- 진행 중 표시 (이 탭)
const runs = new Map();     // pid → { busy: 'reading' | 'thinking' | 'deck' | 'analysis' | 'recommend' | 'sample' | 'compose' | 'restore', note, text, ctrl, flow? }
//   deck: 올린 제안서를 읽는 중 · recommend: DSS 추천을 찾는 중 · restore: 올린 제안서의 장표를 살려 놓는 중(목차 버블로 진행을 보여 준다)
//   analysis: 요약 · DSS · 샘플 추천을 차례로 답하는 중 · flow: 샘플을 들이는 동안의 목차 버블 [{ id, type, name, state: 'running' | 'done', layouts? }]
//   (layouts: 끝난 목차의 장 [{ uid, f, ov, n }] — 제안서에 놓이기 전에도 그 버블을 눌러 볼 수 있다)
const KEEP = new Set(['analysis', 'sample', 'compose', 'restore', 'recommend', 'deck']); // 한 턴이 끝난 뒤에도 이어지는 일 — 턴의 마무리가 진행 표시를 거두지 않는다
const subs = new Set();
const emit = () => { for (const f of subs) f(); };
const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
function setRun(pid, patch) { if (patch == null) runs.delete(pid); else runs.set(pid, { ...(runs.get(pid) || {}), ...patch }); emit(); }
export const chatRun = (pid) => runs.get(pid) || null;
export const useChatRun = (pid) => useSyncExternalStore(subscribe, () => chatRun(pid));
export function stopChat(pid) { const run = runs.get(pid); if (run && run.ctrl) run.ctrl.abort(); }

// ---------------------------------------------------------------- 대화 기록
const SOLO = new Set(['summary', 'dss', 'samples', 'compose', 'deck', 'file-intent', 'file-confirm', 'deck-use']); // 같은 종류의 카드는 가장 최근 메시지에만 남긴다
function push(pid, message, { touch = false } = {}) {
  const m = { id: messageId(), at: Date.now(), ...message };
  update(pid, (d) => {
    if (!d.chat) return;
    if (m.card && SOLO.has(m.card.type)) {
      for (const old of d.chat.msgs) if (old.card && old.card.type === m.card.type) delete old.card;
      d.chat.msgs = d.chat.msgs.filter((x) => x.role === 'user' || x.text || x.error || x.card); // 카드뿐이던 답은 카드와 함께 사라진다
    }
    d.chat.msgs.push(m);
  }, { touch });
  return m.id;
}
const say = (pid, text, card) => push(pid, { role: 'assistant', text, ...(card ? { card } : {}) });
/** 구성 답 — 목차 흐름 카드. 버튼으로 고른 구성에는 글이 없고(고른 것은 그 버튼 · 샘플에 표시된다), 올린 제안서의 장표를 살려 쓸 때는 모델의 짧은 답이 함께 놓인다 */
const composeAnswer = (pid, text) => push(pid, { role: 'assistant', ...(text ? { text } : {}), card: { type: 'compose' } });
const fail = (pid, error) => push(pid, { role: 'assistant', error: typeof error === 'string' ? error : chatErrorText(error) });
const setStage = (pid, stage, extra) => update(pid, (d) => { if (d.chat) { d.chat.stage = stage; if (extra) Object.assign(d.chat, extra); } }, { touch: false });
/** 구성을 시작하지 못했다 — 진행 카드를 거두고 고르던 단계로 돌아간다(샘플 사례 답에서 다시 고를 수 있다) */
function notStarted(pid, error) {
  update(pid, (d) => {
    if (!d.chat) return;
    d.chat.stage = 'ready'; delete d.chat.plan;
    for (const m of d.chat.msgs) if (m.card && m.card.type === 'compose') delete m.card;
    d.chat.msgs = d.chat.msgs.filter((x) => x.role === 'user' || x.text || x.error || x.card); // 글 없이 구성 카드뿐이던 답(버튼으로 고른 구성)은 함께 사라진다
  }, { touch: false });
  fail(pid, error);
}
const refLabel = (ref) => { const info = refInfo(ref); return info ? info.label : String(ref).split(':')[1] || ref; };

// ---------------------------------------------------------------- 지금 단계
const hasSheets = (p) => (p.parts || []).some((s) => (s.layouts || []).length > 0);
/** 구성(자동 구성 · 샘플 들이기)이 돌고 있는가 */
export function composeRunning(p) {
  if (!isChatProposal(p)) return false;
  const run = runs.get(p.id);
  if (run && (run.busy === 'compose' || run.busy === 'sample' || run.busy === 'restore')) return true;
  const kind = p.chat.plan && p.chat.plan.kind;
  if (kind === 'sample') return (p.parts || []).some((s) => (s.layouts || []).some(contextPending));
  // 자동 구성: 서버 작업을 따라가는 중이거나, 계획이 아직 '진행 중'이다 — 새로 고친 직후 이 브라우저가 그 작업을 다시 찾기 전에도 끝난 것으로 보지 않는다
  //   (작업이 끝나거나 실패 · 유실되면 계획의 상태가 바뀐다 — services/layout-compose.js onDone · markFailed)
  return layoutBusy(p) || !!(p.layoutPlan && p.layoutPlan.status === 'running');
}
/** 화면 · 서버 턴이 쓰는 단계 — 저장된 'composing' 은 구성이 끝났으면 'done', 끝났는데 놓인 장이 없으면(모두 실패) 다시 고르는 'ready' */
export function liveStage(p) {
  const stage = chatStage(p);
  if (stage !== 'composing' || composeRunning(p)) return stage;
  return hasSheets(p) ? 'done' : 'ready';
}

// ---------------------------------------------------------------- 파일 (모델 없음)
/** 파일 하나를 읽어 서버 턴에 알려 줄 것만 잰다 — { file, facts: { name, type, units, slides, head, unread? }, doc? } */
async function inspectFile(file, onStep) {
  const out = { file, facts: { name: file.name, type: extensionOf(file.name), units: 0, slides: false, head: '' } };
  try {
    const kind = fileKind(file.name), can = takes(file);   // 파일은 파일 파서(services/file-parser)로만 읽는다
    if (can.units) {
      const doc = await readUnits(file, { onStep });
      const units = doc.units.filter((u) => !u.hidden);
      out.doc = doc;
      out.facts.units = units.length;
      out.facts.slides = kind === 'pptx' || (kind === 'pdf' && (doc.aspect || 0) > 1.2);
      out.facts.head = units.slice(0, 6).map((u) => [u.title, u.text].filter(Boolean).join('\n')).join('\n').slice(0, 1000);
    } else if (can.blocks) {
      const { blocks } = await readBlocks(file);
      out.facts.units = blocks.length;
      out.facts.head = segsText(blocksToSegs(blocks.slice(0, 30))).slice(0, 1000);
    } else out.facts.unread = true;
  } catch (error) { out.facts.unread = true; out.error = error.message || '파일을 읽지 못했어요.'; }
  return out;
}

// ---------------------------------------------------------------- 요구사항 저장 → 요약 · 매칭 · 업종 · 샘플 (Storyboard 의 요구사항 저장과 같은 일)
const analysis = new Map(); // pid → 가장 최근 분석 번호
/**
 * 대화에서 받은 내용을 고객 요구사항으로 저장한다. 글은 자유형식 끝에 이어 붙고, 파일은 읽은 내용이 그 아래 들어가며(첨부와 같은 모양),
 * @태그한 제품 · 솔루션 · 사례는 매칭에 연결된다. attached 의 파일은 올린 원본의 보관 id(item.id)를 첨부 기록에 남긴다(요약 답의 「상세」가 그 파일을 연다).
 * sources: [{ record, segs }] — 이미 만든 첨부 기록과 글(올린 제안서에서 뽑은 지식 · 옮긴 글). keepStage: 대화의 단계를 바꾸지 않는다(장표를 살려 쓸 때).
 */
async function commitBrief(pid, { segs, attached = [], customer = '', title = '', sources = [], keepStage = false }) {
  let fileSegs = []; const records = [];
  for (const source of sources) { records.push(source.record); fileSegs = joinSegs(fileSegs, source.segs); }
  for (const item of attached) {
    const now = getProposal(pid);
    const room = Math.max(0, Math.min(INLINE_MAX, TOTAL_MAX - segsText(now.req.free).length - segsText(fileSegs).length));
    let read;
    try { [read] = await extractAttachments([item.file], { room }); }
    catch (error) { read = { record: { id: uid('f'), name: item.file.name, size: item.file.size, type: extensionOf(item.file.name), text: '', memo: '', readError: error.message || '파일 본문을 읽지 못했습니다.' }, segs: [] }; }
    if (item.id) read.record.blob = item.id; // 올린 원본(보관한 파일)
    records.push(read.record);
    if (read.segs.length) fileSegs = joinSegs(fileSegs, read.segs);
  }
  const body = joinSegs(tidySegs(segs || []), fileSegs);
  const before = getProposal(pid);
  const redo = !!savedRequirementSummary(before) || (before.requirementSummary && before.requirementSummary.status === 'error');
  const saved = update(pid, (d) => {
    d.req.free = joinSegs(d.req.free || [], body);
    d.req.files = [...(d.req.files || []), ...records];
    if (customer && !String(d.customer || '').trim()) d.customer = customer;
    if (title && (!String(d.title || '').trim() || d.title === '새 제안서')) d.title = title;
    linkRequirementTags(d.ctx, body);
    d.reqSaved = reqSig(d);
    if (!d.parts.length && d.stage !== 'story') d.stage = 'match';
    // 내용이 바뀌면 고르는 단계다 — 구성한 뒤에 고친 내용도 다시 구성할 수 있다(대화에서는 장을 직접 고치지 않는다 — 고친 요구사항으로 다시 만든다)
    if (d.chat && !keepStage) d.chat.stage = 'ready';
  });
  if (!saved) throw new Error('요구사항을 저장하지 못했어요. 로그인 상태를 확인해 주세요.');
  void ensureRequirementSummary(pid, { force: redo });
  void ensureMatchExtract(pid);
  return records; // 답(요약 → DSS → 샘플)은 부른 쪽이 짧은 답을 놓은 뒤 analyze 로 잇는다
}
/** 요약이 끝나기를 기다린다 — 실패했으면 그 이유로 던진다 */
const summarized = (pid) => withRequirementSummary(getProposal(pid)).catch((error) => { throw new Error(error.code && error.code !== 'summary_failed' ? aiErrorText(error.code) : error.message || aiErrorText('summary_failed')); });
/** 요약 · 원문 매칭이 끝나기를 기다린다 — 요약이 실패했으면 그 이유로 던진다 */
async function settled(pid) {
  await Promise.all([summarized(pid), ensureMatchExtract(pid)]);
}
/**
 * 옮긴 제안서에 사용자가 제품을 태그했다(「이 제안서를 활용하되 제품을 @… 로 바꿔서 만들어 줘」) — 원문 매칭이 옮긴 글에서 찾은 같은 품목의 제품은
 * 태그한 제품으로 바꾼다(샘플 활용과 같은 규칙: 품목이 겹치는 것만 · 사용자가 태그한 것은 그대로). 공간 구성에 놓인 자리도 함께 바꾼다.
 * 한 번만 한다(want 를 거둔다 — 그 뒤에 사람이 다시 넣은 제품은 건드리지 않는다). → 바꾼 것 [{ from, to }]
 */
function swapDeckProducts(pid) {
  const p = getProposal(pid);
  const deck = p && p.chat && p.chat.deck;
  if (!deck || !Array.isArray(deck.want) || !deck.want.length) return [];
  const want = deck.want.filter((id) => P[id] && p.ctx.products.includes(id));
  const found = new Set((p.matchExtract && p.matchExtract.refs) || []);
  const swaps = [];
  for (const id of p.ctx.products) {
    if (want.includes(id) || !found.has('product:' + id)) continue; // 사용자가 태그한 것 · 원문 매칭이 찾지 않은 것은 그대로
    const kinds = productKinds(id);
    const to = want.find((w) => productKinds(w).some((k) => kinds.includes(k)));
    if (to) swaps.push({ from: id, to });
  }
  const gone = new Map(swaps.map((w) => [w.from, w.to]));
  update(pid, (d) => {
    if (!d.chat || !d.chat.deck) return;
    delete d.chat.deck.want;
    if (!swaps.length) return;
    d.chat.deck.swaps = swaps;
    d.ctx.products = d.ctx.products.filter((id) => !gone.has(id));
    if (d.spacePlan && Array.isArray(d.spacePlan.spaces)) for (const sp of d.spacePlan.spaces) if (Array.isArray(sp.products)) sp.products = [...new Set(sp.products.map((id) => gone.get(id) || id))];
  }, { touch: false });
  return swaps;
}
const ANSWERS = ['summary', 'dss', 'samples'];
const BEAT = 500; // 답과 답 사이의 짧은 숨 — 먼저 끝나 있던 일의 답도 한꺼번에 쏟아지지 않고 하나씩 놓인다
const beat = () => new Promise((done) => { setTimeout(done, BEAT); });
/** 지금 요구사항(key)의 답 가운데 대화에 놓인 것 */
const answered = (p, key) => new Set((p.chat.msgs || []).filter((m) => m.card && ANSWERS.includes(m.card.type) && m.card.key === key).map((m) => m.card.type));
/**
 * 요구사항을 받은 뒤의 답 — 하나씩 따로 이어진다(사용자 지시 2026-11-26): 요약 → 제품 · 솔루션 · 서비스(원문 매칭) → 활용할 샘플 버티컬 시나리오
 * (업종을 정한 뒤 — 구성 생성하기와 같은 단계). 그동안 대화는 잠긴다(runs busy 'analysis'). 요구사항이 그사이 바뀌면 그만둔다.
 * 요약에 실패하면 요약 답이 그 이유와 '다시 시도'를 보여 주고 멈춘다.
 */
async function analyze(pid) {
  const run = (analysis.get(pid) || 0) + 1;
  analysis.set(pid, run);
  const key = requirementSourceKey(getProposal(pid));
  const stale = () => { const p = getProposal(pid); return analysis.get(pid) !== run || !p || !p.chat || requirementSourceKey(p) !== key; };
  const answer = (type) => { if (!answered(getProposal(pid), key).has(type)) push(pid, { role: 'assistant', card: { type, key } }); };
  // 예전 요구사항의 답은 거둔다 — 고친 내용의 답이 차례로 다시 놓인다(빈 채로 남아 있지 않게)
  update(pid, (d) => {
    if (!d.chat) return;
    for (const m of d.chat.msgs) if (m.card && ANSWERS.includes(m.card.type) && m.card.key !== key) delete m.card;
    d.chat.msgs = d.chat.msgs.filter((x) => x.role === 'user' || x.text || x.error || x.card);
  }, { touch: false });
  setRun(pid, { busy: 'analysis', note: '요약하는 중', text: '', ctrl: null });
  try {
    let failed = false;
    try { await summarized(pid); } catch { failed = true; }
    if (stale()) return;
    answer('summary');
    if (failed) return;
    setRun(pid, { note: '제품 · 솔루션을 찾는 중' });
    const matched = (await Promise.all([ensureMatchExtract(pid), beat()]))[0];
    if (stale()) return;
    if (matched && matched.status === 'done') swapDeckProducts(pid);
    answer('dss');
    setRun(pid, { note: '활용할 사례를 찾는 중' });
    const pause = beat();
    try { await loadTocContent(); await ensureGeneration(pid); } catch { /* 업종을 정하지 못해도 샘플은 찾는다 */ }
    if (stale()) return;
    await Promise.all([findSamples(pid), pause]);
    if (stale()) return;
    answer('samples');
  } finally {
    const now = runs.get(pid);
    if (analysis.get(pid) === run && now && now.busy === 'analysis') setRun(pid, null);
  }
}
/** 요약 답의 '다시 시도' — 실패한 요약 · 매칭 · 샘플 찾기를 다시 */
export function retryAnalysis(pid) {
  const p = getProposal(pid);
  if (!p || runs.get(pid)) return;
  if (p.requirementSummary && p.requirementSummary.status === 'error') void ensureRequirementSummary(pid, { force: true });
  if (p.matchExtract && p.matchExtract.status === 'error') void ensureMatchExtract(pid, { force: true });
  void analyze(pid);
}

// ---------------------------------------------------------------- 구성: 샘플 없이(기본 제안) · 옮긴 구성
/**
 * 「기본 제안」 구성으로 목차를 놓고 레이아웃 자동 구성을 시작한다 — Storyboard 의 '구성 생성하기 → 구성 선택 → 제안서 작성하기'와 같은 단계를 묻지 않고 잇는다:
 * 요약 완료 → 원문 매칭 완료 → 업종 → 지금 연결한 DSS 로 파트를 뺀 구성(dssVariant) → applyTemplate.
 * deck: 옮긴 제안서의 구성(원본에 없는 파트를 더 뺀다).
 */
export async function composeBasic(pid, { deck = false } = {}) {
  if (runs.get(pid)) return false;
  setRun(pid, { busy: 'compose', note: '구성을 준비하는 중' });
  // 샘플을 쓰지 않는 길이다 — 골라 두었던 샘플의 표시는 걷는다(고른 길은 plan 으로 남아 샘플 답의 버튼에 표시된다)
  update(pid, (d) => { if (!d.chat) return; d.chat.stage = 'composing'; d.chat.plan = { kind: deck ? 'deck' : 'basic', at: Date.now() }; if (d.chat.samples) delete d.chat.samples.pick; }, { touch: false });
  composeAnswer(pid, '');
  try {
    await loadTocContent();
    await settled(pid);
    const gen = await ensureGeneration(pid);
    if (!gen.ok) throw new Error(generationErrorText(gen));
    const p = getProposal(pid);
    const vertical = chosenVertical(p);
    if (!vertical) throw new Error('이 제안의 업종을 정하지 못했어요.');
    const lack = dssLacking(p);
    // 크로스 버티컬로 판정한 요구사항(서로 다른 업종의 시설 여러 곳 — 사용자 지시 2026-12-08)은 「기본 제안 (CV)」로 짠다(켜 둔 크로스 버티컬 구성이 없으면 「기본 제안」)
    const basic = (chosenCross(p) && crossTemplates()[0]) || tplOf(BASIC_TEMPLATE);
    let t = null;
    const moved = deck && p.chat.deck && p.chat.deck.base ? tplOf(p.chat.deck.base) : null;
    if (moved) {
      // 연결한 DSS 가 없는 파트는 반드시 빼고, 원본에 없는 파트는 구성이 설 수 있는 만큼(파트 4개 이상) 뺀다 — 모자라면 앞의 파트부터 되돌린다
      const dss = dssDrops(moved, lack);
      const absent = (p.chat.deck.drop || []).filter((k) => moved.tocs.includes(k) && !dss.includes(k));
      while (!(t = tplOf(variantId(moved.id, [...dss, ...absent]))) && absent.length) absent.shift();
      t = t || dssVariant(moved, lack);
    }
    if (!t) t = basic && dssVariant(basic, lack);
    if (!t) throw new Error('「기본 제안」 구성을 찾지 못했어요.');
    const r = await applyTemplate(pid, t.id, vertical);
    if (!r.ok) throw new Error(r.message);
    update(pid, (d) => { if (d.chat && d.chat.plan) d.chat.plan.tpl = t.id; }, { touch: false });
    if (!r.started) fail(pid, '목차는 놓았지만 자동 구성을 시작하지 못했어요 · ' + r.message);
    return true;
  } catch (error) {
    notStarted(pid, error);
    return false;
  } finally { setRun(pid, null); }
}

// ---------------------------------------------------------------- 구성이 끝남 → 「장표 보기」 답
/**
 * 구성이 끝났으면 단계를 'done' 으로 바꾸고 「장표 보기」 버튼만 든 답을 따로 놓는다(한 번만). 만든 장은 그 버튼을 눌러 팝업으로 본다 —
 * 구성하는 동안에는 Storyboard · PPT 를 볼 길이 없다(끝난 목차의 버블을 누르면 그 목차의 장만 보인다). → 놓았으면 true
 */
export function finishCompose(pid) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || p.chat.stage !== 'composing' || runs.get(pid) || composeRunning(p)) return false;
  if (!hasSheets(p)) return false; // 놓인 장이 없다(시작 전이거나 모두 실패 — 구성 답에서 다시 구성하거나 샘플 사례 답에서 다시 고른다)
  setStage(pid, 'done');
  push(pid, { role: 'assistant', card: { type: 'deck' } });
  return true;
}
/** 화면을 열 때: 끊긴 일을 잇는다 — 답이 다 놓이지 않았으면 이어서 답하고, 시작하다 만 구성은 고르던 단계로 되돌리고, 끝난 구성은 「장표 보기」를 놓는다.
 *  백그라운드 복원이 끊겼으면(새로 고침) 보관한 원본으로 다시 시작한다. */
export function resumeChat(pid) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || runs.get(pid)) return;
  const stage = chatStage(p);
  const deck = p.chat.deck;
  if (deck && deck.id && deck.restore && deck.restore.status === 'running' && !restores.has(deck.id)) void resumeRestore(pid);
  if (stage === 'ready') {
    const key = requirementSourceKey(p), have = answered(p, key);
    const failed = have.has('summary') && p.requirementSummary && p.requirementSummary.status === 'error' && p.requirementSummary.sourceKey === key;
    if (!failed && ANSWERS.some((type) => !have.has(type))) void analyze(pid);
  } else if (stage === 'composing') {
    const plan = p.chat.plan || {};
    const started = plan.kind === 'sample' ? !!(p.sampleUse && p.sampleUse.at >= (plan.at || 0)) : plan.kind === 'restore' ? hasSheets(p) : !!p.layoutPlan;
    if (started) finishCompose(pid);
    else {
      notStarted(pid, '구성을 시작하다 화면이 닫혔어요. 다시 골라 주세요.');
      if (plan.kind === 'restore') { // 올린 제안서를 어떻게 쓸지 다시 말하면 다시 한다
        update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id) d.chat.pending = { kind: 'deck_use' }; }, { touch: false });
        noteSession(pid, { state: { pending: { kind: 'deck_use' } } });
      }
    }
  } else if (stage === 'done' && !p.chat.msgs.some((m) => m.card && m.card.type === 'deck') && hasSheets(p)) {
    push(pid, { role: 'assistant', card: { type: 'deck' } }); // 「장표 보기」 답이 없던 때에 만든 제안서 — 장표를 볼 길을 놓는다
  }
}
/** 끊긴 복원을 잇는다 — 이미 보관된 복원본이 있으면 끝난 것으로, 없으면 보관한 원본으로 다시 복원한다(원본도 없으면 실패로 남긴다) */
async function resumeRestore(pid) {
  const p = getProposal(pid), deck = p.chat.deck;
  const mark = (restore) => update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id === deck.id) d.chat.deck.restore = restore; }, { touch: false });
  try {
    const saved = await loadDeck(deck.id);
    if (saved) { mark({ status: 'done', done: saved.slides.length, total: saved.slides.length }); return; }
    const file = await deckFile(p);
    if (file) void startRestore(pid, deck.id, file);
    else mark({ status: 'error', error: '원본 파일을 찾지 못해 복원을 잇지 못했어요.' });
  } catch (error) { mark({ status: 'error', error: error.message || '제안서를 복원하지 못했어요.' }); }
}

// ---------------------------------------------------------------- 구성: 샘플 버티컬 시나리오 활용
export async function useSample(pid, sid) {
  if (runs.get(pid)) return false;
  setRun(pid, { busy: 'sample', note: '', flow: null });
  // 말로 고른 사례도 샘플 답에서 고른 것으로 표시된다(pick)
  update(pid, (d) => { if (!d.chat) return; d.chat.stage = 'composing'; d.chat.plan = { kind: 'sample', scenario: sid, at: Date.now() }; if (d.chat.samples) d.chat.samples.pick = sid; }, { touch: false });
  composeAnswer(pid, '');
  try {
    await settled(pid);
    // 목차 버블로 진행을 보여 준다 — 샘플의 목차가 먼저 놓이고(진행 중), 그 목차의 장을 다 맞추면 완료(그때부터 그 버블을 눌러 장을 볼 수 있다)
    const mark = (id, sheets) => { const now = runs.get(pid); if (now && now.flow) setRun(pid, { flow: now.flow.map((x) => (x.id === id ? { ...x, state: 'done', layouts: sheets || x.layouts || [] } : x)) }); };
    const plan = await planSample(pid, sid, { onStep: (note) => setRun(pid, { note }),
      onParts: (parts) => setRun(pid, { flow: parts.map((x) => ({ id: x.id, type: x.type, name: x.name, state: 'running' })) }), onPartDone: mark });
    if (!applySample(pid, plan)) throw new Error('제안서를 저장하지 못했어요. 로그인 상태를 확인해 주세요.');
    setRun(pid, null);
    finishCompose(pid);
    return true;
  } catch (error) {
    notStarted(pid, error);
    return false;
  } finally { setRun(pid, null); }
}

// ---------------------------------------------------------------- 대화 세션 (서버가 들고 있는 대화 상태 — OpenAI 의 conversation 과 같은 방식)
// 턴은 세션 id 만 보낸다: 앞의 대화와 「지금 무엇을 물어 두었는지」는 서버가 세션에서 읽으므로, 「예」나 「아니요, 제안서예요」 같은 답이 그 맥락에서 읽힌다.
const opening = new Map(); // pid → 세션을 만드는 중인 Promise
/** 서버 세션이 알아야 하는 「물어 둔 것」 — 제안서 기록의 pending 에서 */
const serverPending = (pending) => (!pending ? null : pending.kind === 'file' ? { kind: 'file', file_kind: pending.file_kind, files: (pending.files || []).map((f) => f.facts).filter(Boolean) } : { kind: pending.kind });
/** 이 제안서의 세션 id — 없으면 지금까지의 대화를 넣어 만든다. skipLast: 방금 놓은 사용자의 말은 넣지 않는다(턴이 스스로 적는다) */
async function sessionOf(pid, skipLast = false) {
  const p = getProposal(pid);
  if (p.chat.session) return p.chat.session;
  if (!opening.has(pid)) {
    const msgs = skipLast ? p.chat.msgs.slice(0, -1) : p.chat.msgs;
    const pending = serverPending(p.chat.pending);
    opening.set(pid, createSession({ proposal: pid, items: historyFor(msgs, refLabel, 8), state: pending ? { pending } : {} })
      .then((id) => { update(pid, (d) => { if (d.chat) d.chat.session = id; }, { touch: false }); return id; })
      .finally(() => opening.delete(pid)));
  }
  return opening.get(pid);
}
/** 서버 턴 — 세션을 붙여 보낸다. 서버에 그 세션이 없으면(서버 저장소가 바뀜) 새로 만들어 한 번 더 보낸다 */
async function askTurn(pid, body, handlers, skipLast = false) {
  for (let attempt = 0; ; attempt += 1) {
    const session = await sessionOf(pid, skipLast);
    try { const result = await requestTurn({ ...body, session }, handlers); noteLogicStamp(result.logic); return result; } catch (error) {
      if (error.code !== 'session_missing' || attempt) throw error;
      update(pid, (d) => { if (d.chat) delete d.chat.session; }, { touch: false });
    }
  }
}
/** 모델을 거치지 않고 일어난 일을 세션에 적는다(실패해도 대화는 이어진다 — 다음 턴이 조금 덜 알 뿐이다) */
function noteSession(pid, body) {
  const p = getProposal(pid);
  if (p && p.chat && p.chat.session) appendSession(p.chat.session, body).catch(() => {});
}

// ---------------------------------------------------------------- 한 턴
function turnBody(p, text, segs, attached) {
  const d = dssOf(p), ind = industryOf(p), deck = p.chat.deck;
  return {
    message: text, stage: liveStage(p), files: attached.slice(0, MAX_FILES).map((a) => a.facts),
    context: {
      customer: p.customer || '', industry: ind.verticalName || ind.name || '',
      products: d.products.map((id) => P[id].name), solutions: [...d.solutions, ...d.services].map((id) => S[id].name),
      tagged: segRefs(segs).map(refLabel), composed: liveStage(p) === 'done',
      ...(deck && deck.id ? { deck: { name: deck.name || '', slides: deck.slides || 0 } } : {}),
    },
  };
}
/**
 * 처리 실행 — route: { action, kind? } (domain/proposals/chat.js resolveAction). 지원하는 intent 만 있다:
 *   brief · revise        요구사항 저장 → 짧은 답 → 요약 → DSS → 샘플 사례(analyze)
 *   recommend             DSS 추천 — 맞는 샘플 사례를 먼저 찾고 그 안의 제품 · 솔루션으로 답한다
 *   confirm_file          첨부한 파일이 요구서 | 제안서가 맞는지 확인받는다(「예」 · 아니면 입력)
 *   file_yes · file_fix   그 확인의 답 — 요구서면 그 내용으로 요구사항(→ analyze), 제안서면 읽고 복원을 시작한 뒤 어떻게 쓸지로 넘어간다
 *   ask_deck_use          「어떻게 활용할까요?」 · use_deck 장표를 살려 쓴다 · use_content 내용만 참고한다
 *   others                그 밖 — 정해진 문장 + 「기능 요청하기」
 *   answer                관리자가 더한 종류 — 그 답만 놓는다
 * 문장 · 버튼 · 어떤 종류가 켜져 있는지는 관리자 「채팅 로직 관리」가 정한다(서버 app/api/chat_logic.py · 화면 ./logic.js).
 */
async function perform(pid, route, { reply, text = '', segs = [], attached = [], customer = '', title = '', yes = false }) {
  switch (route.action) {
    case 'brief': case 'revise':
      await commitBrief(pid, { segs, customer, title });
      say(pid, reply);
      void analyze(pid);
      return;
    case 'recommend':
      void recommend(pid, text, segs, reply);
      return;
    case 'confirm_file':
      askFileKind(pid, route.kind, { reply, segs, attached });
      return;
    case 'file_yes': case 'file_fix':
      await takeFile(pid, route.kind, { reply, customer, title, yes: yes || route.action === 'file_yes' });
      return;
    case 'ask_deck_use':
      update(pid, (d) => { if (d.chat) d.chat.pending = { kind: 'deck_use' }; }, { touch: false });
      push(pid, { role: 'assistant', text: reply, card: { type: 'deck-use' } });
      return;
    case 'use_deck':
      void useDeck(pid, reply);
      return;
    case 'use_content':
      void useDeckContent(pid, reply);
      return;
    case 'answer':   // 관리자가 더한 종류 — 바로 답한다(버튼을 달도록 해 두었으면 「기능 요청하기」와 같은 버튼이 붙는다)
      push(pid, { role: 'assistant', text: reply, ...(route.button ? { card: { type: 'others', intent: route.intent, ask: text.slice(0, 600) } } : {}) });
      return;
    default:
      push(pid, { role: 'assistant', text: reply, card: { type: 'others', ask: text.slice(0, 600) } });
  }
}
/**
 * 사용자의 한 턴을 보낸다 — segs: 입력칸의 글(@태그 포함), files: 이번에 올린 File 목록.
 * → true(보냄) | null(보내지 않음 · 실패)
 */
export async function sendTurn(pid, segs, files = []) {
  const p0 = getProposal(pid);
  if (!isChatProposal(p0) || runs.get(pid)) return null;
  const clean = tidySegs(segs || []);
  const text = segsText(clean.map((s) => (s.ref ? { t: '@' + refLabel(s.ref) } : s))).trim();
  const list = Array.from(files || []).slice(0, MAX_FILES);
  if (!text && !list.length) return null;
  const ctrl = new AbortController();
  push(pid, { role: 'user', segs: clean, ...(list.length ? { files: list.map((f) => ({ name: f.name, size: f.size, type: extensionOf(f.name) })) } : {}) }, { touch: true });
  setRun(pid, { busy: list.length ? 'reading' : 'thinking', note: list.length ? '파일을 읽는 중' : '', text: '', ctrl });
  try {
    const attached = [];
    for (const file of list) attached.push(await inspectFile(file, (note) => setRun(pid, { note })));
    if (ctrl.signal.aborted) return null;
    setRun(pid, { busy: 'thinking', note: '', text: '' });
    // 정해진 문장으로 답하는 처리(파일 확인 · others)는 모델이 쓴 글을 보여 주지 않는다 — 처리가 정해지면 그때부터의 글만 보인다
    let shows = true;
    const result = await askTurn(pid, turnBody(getProposal(pid), text, clean, attached), { signal: ctrl.signal,
      onAction: (route) => { shows = !['confirm_file', 'ask_deck_use', 'others', 'answer'].includes(route.action); },
      onText: (reply) => { if (shows) setRun(pid, { text: reply }); } }, true);
    const route = resolveAction(result);
    if (STARTS.has(route.action)) setRun(pid, null); // 스스로 진행 표시를 거는 일
    else setRun(pid, { busy: WORK[route.action] || 'thinking', note: '', text: STREAMED.has(route.action) ? result.reply : '', ctrl: null });
    await perform(pid, route, { reply: result.reply, text, segs: clean, attached, customer: result.customer, title: result.title });
    return true;
  } catch (error) {
    if (!ctrl.signal.aborted) fail(pid, error);
    return null;
  } finally { const run = runs.get(pid); if (run && !KEEP.has(run.busy)) setRun(pid, null); }
}
const WORK = { brief: 'reading', revise: 'reading', file_yes: 'reading', file_fix: 'reading' };  // 답을 받은 뒤에도 이어지는 일(그동안 답 글을 보여 준다)
const STREAMED = new Set(['brief', 'revise', 'file_yes', 'file_fix', 'recommend', 'use_deck', 'use_content']); // 모델이 답 글을 쓴 처리
const STARTS = new Set(['use_deck', 'use_content', 'recommend']);                                            // 스스로 진행 표시를 거는 일

// ---------------------------------------------------------------- 첨부한 파일: 요구서인지 제안서인지 확인받는다 → 그 답
const held = new Map(); // 파일 id → { file, facts, doc? } — 이 탭이 들고 있는 올린 파일(새로 고치면 보관한 원본을 다시 읽는다)
/** 종류를 물어 둔다 — 파일은 이 탭이 들고, 원본을 보관한다(서버 · 이 브라우저). 답이 올 때까지 대화의 맥락은 서버 세션이 든다 */
function askFileKind(pid, kind, { reply, segs, attached }) {
  const files = attached.map((a) => {
    const id = newFileId();
    held.set(id, a);
    void saveSourceFile(id, a.file).catch(() => false);
    return { id, name: a.facts.name, size: a.file.size, type: a.facts.type, ...(a.facts.unread ? { unread: true } : {}), facts: a.facts };
  });
  update(pid, (d) => { if (d.chat) d.chat.pending = { kind: 'file', file_kind: kind, files, segs: tidySegs(segs || []) }; }, { touch: false });
  push(pid, { role: 'assistant', text: reply, card: { type: 'file-confirm', kind, files: files.map(({ name, type, unread }) => ({ name, type, ...(unread ? { unread } : {}) })) } });
}
/** 물어 둔 파일들 — 이 탭이 들고 있지 않으면 보관한 원본을 다시 읽는다(새로 고친 뒤 · 다른 기기). 찾지 못한 파일은 빠진다 */
async function heldFiles(pending, onStep) {
  const out = [];
  for (const f of (pending && pending.files) || []) {
    let item = held.get(f.id);
    if (!item) {
      const file = await loadSourceFile({ id: f.id, name: f.name });
      if (!file) continue;
      item = await inspectFile(file, onStep);
      held.set(f.id, item);
    }
    out.push({ ...item, id: f.id });
  }
  return out;
}
/** 「예」(카드의 버튼) — 물어 둔 종류가 맞다. 말로 남기지 않고 그 버튼에 표시된다(샘플 답의 버튼과 같다). → 보냈으면 true */
export async function confirmFile(pid) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || !p.chat.pending || p.chat.pending.kind !== 'file' || runs.get(pid)) return false;
  const ctrl = new AbortController();
  setRun(pid, { busy: 'thinking', note: '', text: '', ctrl });
  try {
    const result = await askTurn(pid, { ...turnBody(p, '', [], []), intent: 'file_yes' }, { signal: ctrl.signal, onText: (reply) => setRun(pid, { text: reply }) });
    setRun(pid, { busy: 'reading', note: '', text: result.reply, ctrl: null });
    await perform(pid, resolveAction(result), { reply: result.reply, customer: result.customer, title: result.title, yes: true });
    return true;
  } catch (error) { if (!ctrl.signal.aborted) fail(pid, error); return false; } finally { const run = runs.get(pid); if (run && !KEEP.has(run.busy)) setRun(pid, null); }
}
/** 확인이 끝났다 — kind: 요구서면 그 내용으로 요구사항을 만들고(→ 요약 · DSS · 샘플), 제안서면 읽은 뒤 어떻게 쓸지로 넘어간다 */
async function takeFile(pid, kind, { reply, customer, title, yes }) {
  const pending = getProposal(pid).chat.pending;
  if (!pending || pending.kind !== 'file') { say(pid, reply); return; }
  const attached = await heldFiles(pending, (note) => setRun(pid, { note }));
  // 확인 카드에 답을 남긴다(「예」를 눌렀으면 그 버튼에 표시된다) · 물어 둔 것은 거둔다
  update(pid, (d) => {
    if (!d.chat) return;
    delete d.chat.pending;
    for (const m of d.chat.msgs) if (m.card && m.card.type === 'file-confirm' && !m.card.answer) m.card.answer = { kind, yes: !!yes };
  }, { touch: false });
  if (!attached.length) { fail(pid, '올린 파일을 찾지 못했어요. 다시 첨부해 주세요.'); return; }
  if (kind === 'requirements') {
    await commitBrief(pid, { segs: pending.segs, attached, customer, title });
    say(pid, reply);
    void analyze(pid);
    return;
  }
  say(pid, reply);
  void loadProposalDeck(pid, { segs: pending.segs, attached, customer, title });
}

// ---------------------------------------------------------------- 제안서: 읽는다 → (백그라운드) 우리 레이아웃으로 복원한다 → 어떻게 쓸지
const texts = new Map();    // pid → { slides, source: { file, id }, segs } — 읽은 제안서의 장마다 글(이 탭)
const restores = new Map(); // 복원본 id → Promise<deck> — 도는 복원(이 탭)
const deckNotice = (id) => 'deck-restore-' + id;
/** 복원을 백그라운드로 시작한다 — 진행은 화면 위의 알림 한 줄로, 끝난 상태만 제안서 기록에 남긴다. 복원본은 서버에 데이터로만 보관된다 */
function startRestore(pid, deckId, file) {
  if (restores.has(deckId)) return restores.get(deckId);
  const mark = (restore) => update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id === deckId) d.chat.deck.restore = restore; }, { touch: false });
  let last = 0;
  const job = restoreDeck(file, { id: deckId, onProgress: ({ phase, n, total }) => {
    const now = Date.now();
    if (now - last < 300 && n < total) return;
    last = now;
    const what = phase === 'slide' ? '장' : phase === 'image' ? '그림' : '저장';
    notify('제안서를 우리 레이아웃으로 복원하는 중' + (total ? ` · ${what} ${n}/${total}` : ''), 'progress', { id: deckNotice(deckId), duration: 0, source: 'deck-restore' });
  } }).then(({ deck, saved }) => {
    mark({ status: 'done', done: deck.slides.length, total: deck.slides.length, where: saved.where, ...(saved.failed ? { imagesFailed: saved.failed } : {}), ...(deck.warnings.length ? { warnings: deck.warnings.length } : {}) });
    return deck;
  });
  job.catch((error) => mark({ status: 'error', error: error.message || '제안서를 복원하지 못했어요.' })).finally(() => { dismissNotification(deckNotice(deckId)); emit(); });
  restores.set(deckId, job);
  return job;
}
/** 올린 제안서의 원본 — 이 탭이 들고 있으면 그것, 아니면 보관한 원본 */
async function deckFile(p) {
  const deck = p.chat.deck;
  const item = deck && deck.blob ? held.get(deck.blob) : null;
  return (item && item.file) || (deck && deck.blob ? loadSourceFile({ id: deck.blob, name: deck.name }) : null);
}
/** 복원이 끝난 복원본 — 도는 복원을 기다리거나, 보관한 것을 읽거나, 원본으로 지금 다시 복원한다 */
async function restoredDeck(pid) {
  const p = getProposal(pid), deck = p.chat.deck;
  if (!deck || !deck.id) throw new Error('올린 제안서를 찾지 못했어요. 다시 첨부해 주세요.');
  if (restores.has(deck.id)) return restores.get(deck.id);
  const saved = await loadDeck(deck.id);
  if (saved) return saved;
  const file = await deckFile(p);
  if (!file) throw new Error('올린 제안서를 찾지 못했어요. 다시 첨부해 주세요.');
  return startRestore(pid, deck.id, file);
}
/** 읽은 제안서의 장마다 글 — 이 탭에 없으면(새로 고침) 원본을 다시 읽는다 */
async function deckText(pid, onStep) {
  if (texts.has(pid)) return texts.get(pid);
  const p = getProposal(pid);
  const file = await deckFile(p);
  if (!file) throw new Error('올린 제안서를 찾지 못했어요. 다시 첨부해 주세요.');
  const read = await readDeck(file, { onStep });
  const value = { slides: read.slides, source: { file, id: p.chat.deck.blob || null }, segs: [] };
  texts.set(pid, value);
  return value;
}
/**
 * 제안서를 읽는다(장마다의 글) → 복원을 백그라운드로 시작한다 → 어떻게 쓸지: 앞에서 이미 말했으면 그대로 진행하고, 아니면 묻는다
 * (서버가 세션의 대화를 보고 가린다 — event 'deck_loaded').
 */
async function loadProposalDeck(pid, { segs, attached, customer, title }) {
  const source = attached.find((a) => canRestore(a.file) && !a.facts.unread);
  if (!source) { fail(pid, '제안서 파일(PPTX · PDF)을 읽지 못했어요.'); return; }
  setRun(pid, { busy: 'deck', note: '제안서를 읽는 중', text: '', ctrl: null });
  try {
    const read = await readDeck(source.file, { doc: source.doc, onStep: (note) => setRun(pid, { note }) });
    const want = segRefs(segs || []).filter((r) => r.startsWith('product:')).map((r) => r.slice(8)).filter((id) => P[id]);
    const deckId = newDeckId();
    update(pid, (d) => {
      if (!d.chat) return;
      d.chat.deck = { id: deckId, name: source.file.name, slides: read.slides.length, blob: source.id || null, restore: { status: 'running', done: 0, total: read.slides.length }, ...(want.length ? { want } : {}) };
      if (customer && !String(d.customer || '').trim()) d.customer = customer;
      const named = title || String(source.file.name || '').replace(/\.[^.]+$/, '').trim();
      if (named && (!String(d.title || '').trim() || d.title === '새 제안서')) d.title = named;
    });
    texts.set(pid, { slides: read.slides, source: { file: source.file, id: source.id || null }, segs: tidySegs(segs || []) });
    void startRestore(pid, deckId, source.file);
    setRun(pid, { busy: 'deck', note: '', text: '' });
    let shows = true;
    const result = await askTurn(pid, { ...turnBody(getProposal(pid), '', [], []), event: 'deck_loaded' }, {
      onAction: (route) => { shows = route.action !== 'ask_deck_use'; }, onText: (reply) => { if (shows) setRun(pid, { text: reply }); } });
    setRun(pid, null);
    await perform(pid, resolveAction(result), { reply: result.reply, customer: result.customer, title: result.title });
  } catch (error) { fail(pid, error); } finally { const run = runs.get(pid); if (run && run.busy === 'deck') setRun(pid, null); }
}

/** 요구사항에 넣을 첨부 기록과 글 — 올린 제안서에서 나온 것(blocks: 넣을 블록 · note: 무엇을 넣었는지) */
function deckSource(p, blocks, note) {
  const deck = p.chat.deck;
  const body = blocksToSegs(blocks);
  const record = { id: uid('f'), name: deck.name, size: 0, type: extensionOf(deck.name), text: '', memo: '', note, ...(deck.blob ? { blob: deck.blob } : {}) };
  if (body.length) { body[0] = { t: '\n' + body[0].t }; body[body.length - 1] = { t: body[body.length - 1].t + '\n' }; }
  const segs = body.length ? [sourceSeg(record.id, deck.name), ...body] : [];
  if (segs.length) Object.assign(record, { inlined: true, inlineChars: segsText(body).length, inlineKey: sourceDigest(segsText(segs).trimEnd()) });
  return { record, segs };
}

// ---------------------------------------------------------------- 제안서의 쓰임 ①: 내용만 참고한다 — 장마다의 글에서 구조화한 지식 베이스
/**
 * 복원한 장표는 쓰지 않는다(복원은 그대로 두고 — 데이터로만 남는다). 장마다의 글만으로 지식 베이스를 뽑아(서버 작업 chat:deck-knowledge)
 * 그것을 요구사항으로 저장하고, 요약 → DSS → 샘플 사례로 잇는다(요구사항으로 만드는 흐름과 같다).
 */
async function useDeckContent(pid, reply) {
  if (runs.get(pid)) return false;
  setRun(pid, { busy: 'analysis', note: '제안서의 내용을 정리하는 중', text: '', ctrl: null });
  say(pid, reply);
  try {
    const read = await deckText(pid, (note) => setRun(pid, { note }));
    setRun(pid, { note: '제안서의 내용을 정리하는 중' });
    const rows = await requestDeckKnowledge(knowledgeRequest(read.slides));
    const p = getProposal(pid);
    const kb = buildKnowledge(rows, read.slides, { name: p.chat.deck.name });
    if (!knowledgeFacts(kb)) throw new Error('제안서에서 참고할 내용을 찾지 못했어요.');
    update(pid, (d) => { if (!d.chat) return; delete d.chat.pending; Object.assign(d.chat.deck, { use: 'content', kb }); }, { touch: false });
    await commitBrief(pid, { segs: read.segs, sources: [deckSource(getProposal(pid), knowledgeBlocks(kb), `제안서 ${read.slides.length}장 → 지식 ${knowledgeFacts(kb)}건`)] });
    setRun(pid, null);
    void analyze(pid);
    return true;
  } catch (error) { fail(pid, error); return false; } finally { const run = runs.get(pid); if (run && run.note === '제안서의 내용을 정리하는 중') setRun(pid, null); }
}

// ---------------------------------------------------------------- 제안서의 쓰임 ②: 장표를 살려 쓴다 — 복원한 장을 원본 순서 그대로 놓는다
/** 함께 태그한 제품으로 바꿀 이름 — 올린 제안서의 글에 이름 · 모델 코드가 적힌 같은 품목의 제품을 찾아 [[찾을 말, 바꿀 말]] 과 바꾼 것 [{ from, to }] */
function deckSwaps(deck, want) {
  const all = deck.slides.map((s) => s.title + ' ' + s.text).join('\n');
  const pairs = [], swaps = [], claimed = new Set(); // claimed: 이미 바꾸기로 한 말(같은 모델 코드를 가진 항목이 목록에 여럿 있어도 한 번만 바꾼다)
  for (const to of want) {
    const kinds = productKinds(to);
    for (const x of ACTIVE_PRODUCTS) {
      if (x.id === to || want.includes(x.id) || !productKinds(x.id).some((k) => kinds.includes(k))) continue;
      // 모델 코드는 그대로 찾고, 이름은 그 제품만의 이름일 때만 찾는다(「호텔 TV」처럼 품목 이름과 같은 이름 · 바꿀 제품의 이름에 든 이름은 바꾸지 않는다)
      const flat = (v) => String(v || '').replace(/\s+/g, '').toLowerCase();
      const own = flat(x.name).length >= 4 && ![x.cat, x.sc, x.fam].some((k) => flat(k) === flat(x.name)) && !flat(P[to].name).includes(flat(x.name));
      // 모델 코드는 그 행의 크기 · 색상별 코드(models)까지 본다 — 제안서에는 대표 코드가 아닌 55형 코드가 적혀 있기도 하다. 바꿀 제품도 가진 코드는 남긴다
      const mine = new Set([P[to].model, ...(P[to].models || [])].map((m) => String(m || '').toLowerCase()));
      const codes = [...new Set([x.model, ...(x.models || [])].filter((m) => m && !mine.has(String(m).toLowerCase())))];
      const names = [[own ? x.name : '', P[to].name], ...codes.map((m) => [m, P[to].model])]
        .filter(([from, next]) => from && next && !claimed.has(String(from).toLowerCase()) && swapNames(all, [[from, next]]) !== all);
      if (!names.length) continue;
      for (const [from] of names) claimed.add(String(from).toLowerCase());
      pairs.push(...names);
      swaps.push({ from: x.id, to });
    }
  }
  return { pairs, swaps };
}
/** 복원한 장의 글 칸 가운데 바꿀 이름이 든 칸 → 덮어쓸 글 { 칸 번호: 바뀐 글 } */
function swappedCells(html, pairs) {
  if (!pairs.length) return {};
  const root = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html').body;
  const out = {};
  for (const el of root.querySelectorAll('[data-tb]')) {
    const before = el.textContent, after = swapNames(before, pairs);
    if (after !== before) out[el.getAttribute('data-tb')] = after;
  }
  return out;
}
/**
 * 올린 제안서의 장표를 그대로 살려 제안서를 만든다: 장을 우리 목차로 묶고(서버 작업 chat.deck_plan — 버블의 이름 · 색) → 복원이 끝나기를 기다려
 * → 복원한 장을 원본 순서 그대로 놓는다(실제 PPT 와 같은 모양). 함께 태그한 제품이 있으면 같은 품목의 제품 이름 · 모델 코드를 그것으로 바꾼다.
 * 옮긴 글은 요구사항으로도 남긴다(요약 · 매칭의 근거 — 답으로 보여 주지는 않는다). 끝나면 「장표 보기」.
 */
async function useDeck(pid, reply) {
  if (runs.get(pid)) return false;
  setRun(pid, { busy: 'restore', note: '', flow: null });
  update(pid, (d) => { if (!d.chat) return; d.chat.stage = 'composing'; d.chat.plan = { kind: 'restore', at: Date.now() }; delete d.chat.pending; if (d.chat.deck) d.chat.deck.use = 'deck'; }, { touch: false });
  composeAnswer(pid, reply);
  try {
    const read = await deckText(pid, (note) => setRun(pid, { note }));
    const planned = await planDeck(read.slides);
    await loadTocContent();
    const grouping = groupRestored(read.slides, planned.rows, planned.parts.map((x) => x.key));
    const groups = grouping.groups.map((g, i) => ({ ...g, id: uid('s'), i, type: (TOCS[g.key] && TOCS[g.key].type) || 'free', name: TOCS[g.key] ? partLabel(g.key) : '제안 내용' }));
    setRun(pid, { flow: groups.map((g) => ({ id: g.id, type: g.type, name: g.name, state: 'running' })) });
    const deck = await restoredDeck(pid);
    const partOf = Object.fromEntries(groups.flatMap((g) => g.slides.map((n) => [n, g.type])));
    await registerDeck(deck, { cover: grouping.cover, partOf });
    const p = getProposal(pid);
    const { pairs, swaps } = deckSwaps(deck, (p.chat.deck.want || []).filter((id) => P[id]));
    const now = Date.now();
    const byN = new Map(deck.slides.map((s) => [s.n, s]));
    const sheet = (n) => {
      const s = byN.get(n);
      return s ? { uid: uid('l'), f: s.f, status: 'done', ov: { t: swappedCells(s.html, pairs), img: {} }, adaptation: { version: LAYOUT_CONTEXT_VERSION, origin: 'restore', phase: 'ready', checkedAt: now } } : null;
    };
    const parts = groups.map((g) => ({ id: g.id, type: g.type, name: g.name, items: [], form: 'list', text: '', goal: '', done: true, layouts: g.slides.map(sheet).filter(Boolean), agent: { source: 'restore', toc: TOCS[g.key] ? g.key : null, deck: deck.id } }))
      .filter((part) => part.layouts.length);
    const cover = grouping.cover != null ? sheet(grouping.cover) : null;
    if (cover) parts.unshift({ id: uid('s'), type: 'cover', name: '표지', items: ['표지'], form: 'list', text: '', deck: true, done: true, layouts: [cover] });
    if (!parts.some((part) => !part.deck)) throw new Error('복원한 장이 없어요.');
    // 옮긴 글을 요구사항으로 남긴다(파트별로 묶은 원본 글) — 단계는 그대로 둔다(답으로 잇지 않는다)
    const plan = groupPlan(planned.rows, read.slides, planned.parts.map((x) => x.key));
    const source = deckSource(p, deckBlocks(plan, read.slides, (key) => partLabel(key)), `제안서 ${read.slides.length}장 · 장표를 그대로 활용`);
    await commitBrief(pid, { segs: read.segs, sources: [source], keepStage: true });
    const saved = update(pid, (d) => {
      d.parts = parts; d.stage = 'story';
      delete d.layoutPlan; delete d.sampleUse; delete d.scenario;
      if (d.chat && d.chat.deck) Object.assign(d.chat.deck, { cover: grouping.cover, ...(swaps.length ? { swaps } : {}) });
      if (swaps.length) { const gone = new Map(swaps.map((w) => [w.from, w.to])); d.ctx.products = [...new Set((d.ctx.products || []).map((id) => gone.get(id) || id))]; }
    });
    if (!saved) throw new Error('제안서를 저장하지 못했어요. 로그인 상태를 확인해 주세요.');
    setRun(pid, null);
    finishCompose(pid);
    return true;
  } catch (error) {
    notStarted(pid, error);
    update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id) d.chat.pending = { kind: 'deck_use' }; }, { touch: false }); // 다시 말하면 다시 한다
    noteSession(pid, { state: { pending: { kind: 'deck_use' } } });
    return false;
  } finally { setRun(pid, null); }
}

// ---------------------------------------------------------------- DSS 추천 질문
/** 맞는 샘플 사례를 먼저 찾고, 그 사례가 쓴 제품 · 솔루션 가운데서 골라 답한다(services/proposal-chat/recommend.js). 제안서는 바꾸지 않는다 */
async function recommend(pid, text, segs, reply) {
  if (runs.get(pid) && runs.get(pid).busy === 'recommend') return false;
  setRun(pid, { busy: 'recommend', note: '맞는 샘플 사례와 제품을 찾는 중', text: reply, ctrl: null });
  try {
    try { await loadTocContent(); } catch { /* 업종 이름 없이도 찾는다 */ }
    const out = await recommendDss(text, { tagged: segRefs(segs), p: getProposal(pid) });
    const found = out.picks.length > 0;
    // 맞는 것이 없다는 답도 모델의 말을 쓴다(서버가 고른 것 없이 답한 경우). 후보가 아예 없어 모델에게 묻지 않았을 때만 정해 둔 문장
    push(pid, { role: 'assistant', text: out.reply || '요청에 맞는 제품 · 솔루션을 찾지 못했어요.', card: { type: 'recommend', picks: out.picks, samples: out.samples } });
    if (found) noteSession(pid, { items: [{ role: 'assistant', content: '추천: ' + out.picks.map((x) => '@' + refLabel(x.ref)).join(', ') }] });
    return true;
  } catch (error) { fail(pid, error); return false; } finally { const run = runs.get(pid); if (run && run.busy === 'recommend') setRun(pid, null); }
}

// ---------------------------------------------------------------- 카드의 버튼
/** 샘플 사례 답의 「활용하지 않기」 — 샘플 없이 바로 구성(예전 기록의 옮긴 구성이 있으면 그 구성).
 *  고른 것은 그 버튼에 표시된다 — 따로 말이나 답 글을 놓지 않고 구성 답(목차 흐름)만 이어진다(사용자 지시 2026-11-27) */
export function chooseCompose(pid) {
  const p = getProposal(pid);
  if (!p || runs.get(pid)) return false;
  void composeBasic(pid, { deck: !!(p.chat.deck && p.chat.deck.base) });
  return true;
}
/** 지금 보여 주는 샘플 가운데 고른 것(id) — 없으면 null. 고르기는 샘플 미리 보기의 「선택」(pickSample) */
export function pickedSample(p) {
  const pick = p && p.chat && p.chat.samples && p.chat.samples.pick;
  return pick && shownSamples(p).some((x) => x.id === pick) ? pick : null;
}
/** 샘플 미리 보기의 「선택」 — 그 샘플을 고른다(고르기만 한다 — 활용은 「선택한 샘플 활용하기」) */
export function pickSample(pid, sid) {
  const p = getProposal(pid);
  if (!p || !p.chat || !shownSamples(p).some((x) => x.id === sid)) return false;
  update(pid, (d) => { if (d.chat && d.chat.samples) d.chat.samples.pick = sid; }, { touch: false });
  return true;
}
/** 샘플 사례 답의 「선택한 샘플 활용하기」 — 고른 샘플 버티컬 시나리오를 활용. 고른 것은 그 버튼과 샘플에 표시된다(따로 말 · 답 글 없음) */
export function chooseSample(pid) {
  const sid = pickedSample(getProposal(pid));
  if (!sid || runs.get(pid)) return false;
  void useSample(pid, sid);
  return true;
}
/** others 답의 「기능 요청하기」를 보냈다 — 그 버튼에 표시한다 */
export function markRequested(pid, mid) {
  update(pid, (d) => { const m = d.chat && d.chat.msgs.find((x) => x.id === mid); if (m && m.card && m.card.type === 'others') m.card.sent = true; }, { touch: false });
}
