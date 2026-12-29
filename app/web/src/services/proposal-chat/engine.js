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
import { getProposals, getProposal, update, uid, segRefs } from "../../repositories/proposals.js";
import { refInfo, P, S, ACTIVE_PRODUCTS } from '../catalog.js';
import { fileKind } from '../../domain/review/parse.js';
import { blocksToSegs, extensionOf } from '../attachment-extract.js';
import { readRequirementAttachments, analyzeRequirementAttachments } from "../requirement-attachment-flow.js";
import { projectAttachmentBody } from "../../domain/proposals/requirement-markdown.js";
import { loadAttachmentSource, saveAttachmentSource } from "../attachment-sources.js";
import { accountSyncActive, accountSyncReady, documentIds, flushAccountSync } from "../../repositories/account-sync.js";
import { adoptJob, cancelJob, registerJobHandler, trackJob } from "../../repositories/jobs.js";
import { readUnits } from "../file-parser/index.js";
import { segsText, sourceSeg } from '../../domain/proposals/table-seg.js';
import { tidySegs, joinSegs, linkRequirementTags, linkStructuredRequirementTags } from "../../components/requirements.jsx";
import { reqSig } from '../../components/ctxconfirm.jsx';
import { ensureRequirementSummary, withRequirementSummary } from '../requirement-summary.js';
import { currentRequirementSummary, savedRequirementSummary, requirementSourceKey, requirementSources, sourceDigest } from "../../domain/proposals/requirement-summary.js";
import { ensureMatchExtract } from '../match-extract.js';
import { waitForProposalIndustry } from "../industry-inference.js";
import { EXTRACT_VERSION } from "../../domain/proposals/match-extract.js";
import { aiErrorText } from '../ai.js';
import { SC } from "../../domain/templates/scenarios.js";
import { TOCS, loadTocContent } from '../../domain/templates/toc_templates.js';
import { tplOf, dssVariant, dssDrops, variantId, partLabel } from '../../domain/templates/part_catalog.js';
import { ensureGeneration, generationErrorText, chosenVertical, applyTemplate, layoutBusy, trimLayouts, basicTemplate } from "../layout-compose.js";
import { modelFailed } from "../poc-client.js";
import { dssOf, dssRefs, dssLacking } from "../dss.js";
import { contextPending, LAYOUT_CONTEXT_VERSION } from '../../domain/slides/context-policy.js';
import { messageId, messageText, chatStage, isChatProposal, historyFor, resolveAction } from "../../domain/proposals/chat.js";
import { requestTurn, chatErrorText, createSession, appendSession, requestDeckKnowledge, requestSampleSearch } from "./api.js";
import { findSamples, shownSamples, industryOf, sampleQuery } from "./samples.js";
import { planSample, applySample, productKinds, sampleDssReview, selectedSampleDss } from "./sample-adapt.js";
import { askedIndustry, recommendDss } from "./recommend.js";
import { planDssEdit, applyDssEdit } from "./dss-edit.js";
import { applyImprovement, improvementSource, improvementTargets, improvementTargetSummaries, startImprovement } from "./improvement.js";
import { alternateCompositions, applyRecomposition, reusesRequirements, startRecomposition } from "./recomposition.js";
import { adoptComposeSpaces, mapBirdseyeLayouts } from "../space-plan.js";
import { chatLogic, noteLogicStamp } from "./logic.js";
import { readDeck, planDeck } from '../deck-import/index.js';
import { restoreDeck, canRestore } from '../deck-restore/index.js';
import { newDeckId, newFileId, saveSourceFile, loadSourceFile, loadDeck, registerDeck } from '../../repositories/chat-decks.js';
import { groupPlan, deckBlocks } from '../../domain/proposals/deck-plan.js';
import { knowledgeRequest, buildKnowledge, knowledgeBlocks, knowledgeFacts } from '../../domain/proposals/deck-knowledge.js';
import { groupRestored, swapNames } from '../../domain/proposals/deck-restore.js';
import { notify, dismissNotification } from '../notifications.js';
export const MAX_FILES = 4;

// ---------------------------------------------------------------- 진행 중 표시 (이 탭)
const runs = new Map();     // pid → { busy: 'reading' | 'thinking' | 'deck' | 'analysis' | 'recommend' | 'sample' | 'compose' | 'restore', note, text, ctrl, flow? }
//   deck: 올린 제안서를 읽는 중 · recommend: DSS 추천을 찾는 중 · restore: 올린 제안서의 장표를 살려 놓는 중(목차 버블로 진행을 보여 준다)
//   analysis: 요약 · DSS · 샘플 추천을 차례로 답하는 중 · flow: 샘플을 들이는 동안의 목차 버블 [{ id, type, name, state: 'running' | 'done', layouts? }]
//   (layouts: 끝난 목차의 장 [{ uid, f, ov, n }] — 제안서에 놓이기 전에도 그 버블을 눌러 볼 수 있다)
const KEEP = new Set(['analysis', 'sample', 'compose', 'restore', 'recommend', 'deck']); // 한 턴이 끝난 뒤에도 이어지는 일 — 턴의 마무리가 진행 표시를 거두지 않는다
const subs = new Set();
const emit = () => { for (const f of subs) f(); };
const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };
function setRun(pid, patch) {
  if (patch == null) runs.delete(pid);
  else runs.set(pid, { ...runs.get(pid), ..."note" in patch ? { reply: void 0 } : {}, ...patch });
 emit();
}
const setRunReply = (pid, reply) => setRun(pid, { note: reply, reply });
export const chatRun = (pid) => runs.get(pid) || null;
export const useChatRun = (pid) => useSyncExternalStore(subscribe, () => chatRun(pid));
export function stopChat(pid) { const run = runs.get(pid); if (run && run.ctrl) run.ctrl.abort(); }
const ANSWERS = ["summary", "dss", "samples", "prepare"];
const roundStart = (msgs) => msgs.findLastIndex((m) => m.card?.type === "compose" || m.card?.type === "deck") + 1;
const recentDeck = (msgs) => msgs.findLastIndex((m) => m.card?.type === "deck");
function archiveRound(d, p) {
  const msgs = d.chat.msgs, end = recentDeck(msgs);
  const deck = msgs[end]?.card;
  if (!deck || deck.snapshot) return;
  deck.snapshot = structuredClone({ title: p.title, customer: p.customer, ind: p.ind, indName: p.indName, req: p.req, ctx: p.ctx, parts: p.parts, spacePlan: p.spacePlan, layoutPlan: p.layoutPlan, layoutRec: p.layoutRec, bg: p.bg, requirementSummary: p.requirementSummary, matchExtract: p.matchExtract, chat: { stage: "done", samples: p.chat.samples, plan: p.chat.plan, deck: p.chat.deck } });
  const start = recentDeck(msgs.slice(0, end)) + 1;
  for (const m of msgs.slice(start, end + 1)) {
    if (m.card && (ANSWERS.includes(m.card.type) || ["compose", "deck"].includes(m.card.type))) m.card.round = msgs[end].id;
  }
}
function push(pid, message, { touch = false, followUpMessageId } = {}) {
  const m = { id: messageId(), at: Date.now(), ...message };
  update(pid, (d) => {
    if (!d.chat) return;
    if (followUpMessageId) {
      const source = d.chat.msgs.find((old) => old.role === "assistant" && old.id === followUpMessageId);
      if (source) source.followUpsDismissed = true;
    }
    const type = m.card?.type;
    if (ANSWERS.includes(type) || ["deck", "file-intent", "deck-use"].includes(type)) {
      const msgs = d.chat.msgs;
      const start = ANSWERS.includes(type) ? roundStart(msgs) : type === "deck" ? msgs.findLastIndex((old) => old.card?.type === "compose") + 1 : 0;
      const current = msgs.slice(start);
      const dss = type === "dss" ? current.find((old) => old.card?.type === "dss" && !old.card.round && !old.card.dssContext) : null;
      if (dss) {
        dss.card = m.card;
        m.id = dss.id;
        return;
      }
      for (const old of current) if (old.card?.type === type && !old.card.round && !old.card.sampleSet && !old.card.dssContext) delete old.card;
      d.chat.msgs = d.chat.msgs.filter((x) => x.role === "user" || x.text || x.error || x.card);
    }
    d.chat.msgs.push(m);
  }, { touch });
  return m.id;
}
function composeAnswer(pid, plan, edit) {
  const p = getProposal(pid);
  const message = { id: messageId(), at: Date.now(), role: "assistant", card: { type: "compose" } };
  update(pid, (d) => {
    if (!d.chat) return;
    archiveRound(d, p);
    d.chat.stage = "composing";
    d.chat.plan = plan;
    edit(d.chat);
    d.chat.msgs.push(message);
  }, { touch: false });
}
const fail = (pid, error) => push(pid, { role: "assistant", error: typeof error === "string" ? error : chatErrorText(error), ...error?.retryRequirementFile ? { retry: "requirement-file" } : {} });
const setStage = (pid, stage, extra) => update(pid, (d) => { if (d.chat) { d.chat.stage = stage; if (extra) Object.assign(d.chat, extra); } }, { touch: false });
/** 구성을 시작하지 못했다 — 진행 카드를 거두고 고르던 단계로 돌아간다(샘플 사례 답에서 다시 고를 수 있다) */
function notStarted(pid, error) {
  update(pid, (d) => {
    if (!d.chat) return;
    d.chat.stage = d.chat.plan?.fromIntake ? "intake" : "ready";
    delete d.chat.plan;
    const msgs = d.chat.msgs;
    for (const m of msgs.slice(recentDeck(msgs) + 1)) if (m.card?.type === "compose") delete m.card;
    d.chat.msgs = d.chat.msgs.filter((x) => x.role === "user" || x.text || x.error || x.card);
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
export function canEditChatDss(p, run = chatRun(p?.id)) {
  const stage = liveStage(p);
  return (stage === "ready" || stage === "done" && p.chat.msgs.some((m) => m.card?.type === "dss" && !m.card.round && !m.card.dssContext)) && !composeRunning(p) && !p.chat.improvement && (!run || run.busy === "analysis" && run.phase === "samples");
}
const FILE_EXCERPT_LIMIT = 4e3;
const FILE_EXCERPT_UNITS = 8;
function attachmentExcerpt(units, fullText) {
  const sections = units?.map((unit) => [unit.title, unit.text].filter(Boolean).join("\n").trim()).filter(Boolean);
  const body = sections?.length ? sections : [fullText.trim()];
  const joined = body.join("\n\n");
  if (joined.length <= FILE_EXCERPT_LIMIT) return joined;
  const count = Math.min(body.length, FILE_EXCERPT_UNITS);
  const limit = Math.floor((FILE_EXCERPT_LIMIT - (count - 1) * 2) / count);
  return Array.from({ length: count }, (_, i) => {
    const section = body[count === 1 ? 0 : Math.round(i * (body.length - 1) / (count - 1))];
    if (section.length <= limit) return section;
    const width = Math.floor((limit - 6) / 3);
    const middle = Math.floor((section.length - width) / 2);
    return [section.slice(0, width), section.slice(middle, middle + width), section.slice(-width)].join("\n…\n");
  }).join("\n\n");
}
async function attachmentThumbnail(doc) {
  const blob = doc?.assets?.find((asset) => /^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(asset.blob?.type))?.blob;
  if (!blob) return "";
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 68;
    const ratio = Math.min(68 / image.naturalWidth, 68 / image.naturalHeight);
    const width = image.naturalWidth * ratio, height = image.naturalHeight * ratio;
    canvas.getContext("2d").drawImage(image, (68 - width) / 2, (68 - height) / 2, width, height);
    return canvas.toDataURL("image/png");
  } catch {
    return "";
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function inspectChatFile(file, { onStep, signal } = {}) {
  const out = { file, facts: { name: file.name, type: extensionOf(file.name), units: 0, slides: false, head: "" } };
  try {
    signal?.throwIfAborted();
    const [record] = await readRequirementAttachments([file], { signal, onStep, readDocument: readUnits, onDocument: (doc) => {
      out.doc = doc;
    } });
    signal?.throwIfAborted();
    if (record?.readError || !record?.fullText?.trim()) throw new Error(record?.readError || "파일에서 읽을 글자를 찾지 못했어요.");
    out.record = record;
    const kind = fileKind(file.name), units = out.doc?.units?.filter((unit) => !unit.hidden);
    out.facts.units = units?.length ?? 1;
    out.facts.slides = kind === "pptx" || kind === "pdf" && (out.doc?.aspect || 0) > 1.2;
    out.facts.head = attachmentExcerpt(units, record.fullText);
    out.facts.text_chars = (units ? units.map((unit) => unit.text || "").join(" ") : record.fullText).trim().length;
    out.preview = await attachmentThumbnail(out.doc);
  } catch (error) {
    out.facts.unread = true;
    out.requiresNewFile = error.code === "document_protected_input";
    out.error = error.message || "파일을 읽지 못했어요.";
  }
  return out;
}

// ---------------------------------------------------------------- 요구사항 저장 → 요약 · 매칭 · 업종 · 샘플 (Storyboard 의 요구사항 저장과 같은 일)
const analysis = new Map(); // pid → 가장 최근 분석 번호
/**
 * 대화에서 받은 내용을 고객 요구사항으로 저장한다. 글은 자유형식 끝에 이어 붙고, 파일은 읽은 내용이 그 아래 들어가며(첨부와 같은 모양),
 * @태그한 제품 · 솔루션 · 사례는 매칭에 연결된다. attached 의 파일은 올린 원본의 보관 id(item.id)를 첨부 기록에 남긴다(요약 답의 「상세」가 그 파일을 연다).
 * sources: [{ record, segs }] — 이미 만든 첨부 기록과 글(올린 제안서에서 뽑은 지식 · 옮긴 글). keepStage: 대화의 단계를 바꾸지 않는다(장표를 살려 쓸 때).
 */
async function commitBrief(pid, { segs, attached = [], customer = "", title = "", sources = [], keepStage = false }) {
  let fileSegs = [];
 const records = [];
  for (const source of sources) { records.push(source.record); fileSegs = joinSegs(fileSegs, source.segs); }
  let choices = [];
  if (attached.length) {
    const read = attached.map(({ record, id, missingOriginal }) => ({ ...record, ...id && !missingOriginal ? { blob: id } : {} }));
    const result = await analyzeRequirementAttachments(read, { title: getProposal(pid).title, onAnalyze: () => setRun(pid, { note: "요구사항을 분석하는 중" }) });
    records.push(...result.records);
    choices = result.choices;
  }
  const body = joinSegs(tidySegs(segs || []), fileSegs);
  const before = getProposal(pid);
  const redo = !!savedRequirementSummary(before) || (before.requirementSummary && before.requirementSummary.status === 'error');
  const saved = update(pid, (d) => {
    if (d.chat) archiveRound(d, before);
    const free = joinSegs(d.req.free || [], body);
    d.req.files = [...d.req.files || [], ...records];
    const projected = choices.length ? projectAttachmentBody(choices, d.req.files, { free, title: d.title, validRef: refInfo }) : null;
    d.req.free = projected ? tidySegs(projected.segments) : free;
    if (projected) {
      d.req.form = projected.form;
      d.req.freeMode = "form";
      d.req.freeProjectionVersion = 1;
      linkStructuredRequirementTags(d);
    } else {
      if (d.req.freeMode === "form" && body.length) {
        const form = d.req.form;
        form.detailsSegs = joinSegs(form.detailsSegs || (form.details ? [{ t: form.details }] : []), body);
        form.details = segsText(form.detailsSegs);
      }
      linkRequirementTags(d.ctx, body);
    }
    const identifiedCustomer = projected?.customer || customer;
    if (identifiedCustomer && !String(d.customer || "").trim()) d.customer = identifiedCustomer;
    const identifiedTitle = projected?.title || title;
    if (identifiedTitle && (!String(d.title || "").trim() || d.title === "새 제안서")) d.title = identifiedTitle;
    d.reqSaved = reqSig(d);
    if (!d.parts.length && d.stage !== "story") d.stage = "match";
    if (d.chat && !keepStage) d.chat.stage = "ready";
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
const BEAT = 500; // 답과 답 사이의 짧은 숨 — 먼저 끝나 있던 일의 답도 한꺼번에 쏟아지지 않고 하나씩 놓인다
const beat = () => new Promise((done) => { setTimeout(done, BEAT); });
/** 지금 요구사항(key)의 답 가운데 대화에 놓인 것 */
const answered = (p, key) => new Set(p.chat.msgs.slice(roundStart(p.chat.msgs)).filter((m) => m.card && ANSWERS.includes(m.card.type) && m.card.key === key).map((m) => m.card.type));
/**
 * 요구사항을 받은 뒤의 답 — 하나씩 따로 이어진다(사용자 지시 2026-11-26): 요약 → 제품 · 솔루션 · 서비스(원문 매칭) → 활용할 샘플 버티컬 시나리오
 * (업종을 정한 뒤 — 구성 생성하기와 같은 단계). 그동안 대화는 잠긴다(runs busy 'analysis'). 요구사항이 그사이 바뀌면 그만둔다.
 * 요약에 실패하면 요약 답이 그 이유와 '다시 시도'를 보여 주고 멈춘다.
 */
async function analyze(pid, reply, replaceId = null) {
  const run = (analysis.get(pid) || 0) + 1;
  analysis.set(pid, run);
  const key = requirementSourceKey(getProposal(pid));
  const stale = () => { const p = getProposal(pid); return analysis.get(pid) !== run || !p || !p.chat || requirementSourceKey(p) !== key; };
  const answer = (type) => {
    if (answered(getProposal(pid), key).has(type)) return;
    if (type === "summary" && replaceId) {
      let replaced = false;
      update(pid, (d) => {
        const message = d.chat?.msgs.find((m) => m.id === replaceId);
        if (!message) return;
        delete message.retrying;
        delete message.error;
        delete message.retry;
        message.card = { type, key };
        replaced = true;
      }, { touch: false });
      if (replaced) return;
    }
    push(pid, { role: "assistant", card: { type, key } });
};
  update(pid, (d) => {
    if (!d.chat) return;
    for (const m of d.chat.msgs.slice(roundStart(d.chat.msgs))) if (m.card && !m.card.sampleSet && ANSWERS.includes(m.card.type) && m.card.key !== key) delete m.card;
    d.chat.msgs = d.chat.msgs.filter((x) => x.role === "user" || x.text || x.error || x.card || x.retrying);
  }, { touch: false });
  setRun(pid, { busy: "analysis", phase: "matching", note: reply || "요약하는 중", reply: replaceId ? void 0 : reply, ctrl: null });
  const tocReady = loadTocContent().catch(() => null);
  const replies = [];
  try {
    let failed = false;
    try {
      await summarized(pid);
    } catch {
      failed = true;
    }
    if (stale()) return;
    answer("summary");
    if (failed) return;
    const current = getProposal(pid);
    const overview = savedRequirementSummary(current)?.summary.overview.text;
    if (overview && !answered(current, key).has("dss")) replies.push("요구사항 요약: " + overview);
    setRun(pid, { note: "제품 · 솔루션을 찾는 중" });
    const matching = ensureMatchExtract(pid);
    const industryReady = waitForProposalIndustry(getProposal(pid), { retry: true });
    const matched = (await Promise.all([matching, beat()]))[0];
    if (stale()) return;
    if (matched && matched.status === "done") swapDeckProducts(pid);
    answer("dss");
    if (getProposal(pid).chat.routingVersion === 2) {
      if (matched?.status === "done") {
        answer("prepare");
        const names2 = dssRefs(dssOf(getProposal(pid))).map(refLabel);
        if (names2.length) replies.push("매칭된 DSS: " + names2.join(", "));
      }
      return;
    }
    answer("samples");
    setRun(pid, { phase: "samples", note: "" });
    await findSamples(pid, { prepare: () => Promise.all([tocReady, industryReady]) });
    if (stale()) return;
    const dss = dssOf(getProposal(pid));
    const names = [...dss.products.map((id) => P[id].name), ...[...dss.solutions, ...dss.services].map((id) => S[id].name), ...dss.subscriptions.map((id) => refLabel("subscription:" + id))];
    if (names.length) replies.push("매칭된 DSS: " + names.join(", "));
    const samples = shownSamples(getProposal(pid)).map(({ s }) => s.title);
    if (samples.length) replies.push("추천 사례: " + samples.join(", "));
  } finally {
    if (!stale() && replies.length) await noteSession(pid, { items: replies.map((content) => ({ role: "assistant", content })) });
    const now = runs.get(pid);
    if (analysis.get(pid) === run && now && now.busy === "analysis") setRun(pid, null);
  }
}
/** 요약 답의 '다시 시도' — 실패한 요약 · 매칭 · 샘플 찾기를 다시 */
export function retryAnalysis(pid) {
  const p = getProposal(pid);
  if (!p || runs.get(pid)) return;
  if (p.requirementSummary && p.requirementSummary.status === 'error') void ensureRequirementSummary(pid, { force: true });
  void analyze(pid);
}

// ---------------------------------------------------------------- 구성: 샘플 없이(기본 제안) · 옮긴 구성
/**
 * 「기본 제안」 구성으로 목차를 놓고 레이아웃 자동 구성을 시작한다 — Storyboard 의 '구성 생성하기 → 구성 선택 → 제안서 작성하기'와 같은 단계를 묻지 않고 잇는다:
 * 요약 완료 → 원문 매칭 완료 → 업종 → 지금 연결한 DSS 로 파트를 뺀 구성(dssVariant) → applyTemplate.
 * deck: 옮긴 제안서의 구성(원본에 없는 파트를 더 뺀다).
 */
export async function composeBasic(pid, { deck = false } = {}) {
  if (!canChooseCompose(getProposal(pid))) return false;
  setRun(pid, { busy: 'compose', note: '구성을 준비하는 중' });
  composeAnswer(pid, { kind: deck ? "deck" : "basic", at: Date.now() }, (chat) => {
    if (chat.samples) delete chat.samples.pick;
  });
  try {
    await loadTocContent();
    await settled(pid);
    const gen = await ensureGeneration(pid, { immediate: true });
    if (!gen.ok) throw new Error(generationErrorText(gen));
    const p = getProposal(pid);
    const vertical = chosenVertical(p);
    if (!vertical) throw new Error("이 제안의 업종을 정하지 못했어요.");
    const lack = dssLacking(p);
    const basic = basicTemplate(p);
    let t = null;
    const moved = deck && p.chat.deck && p.chat.deck.base ? tplOf(p.chat.deck.base) : null;
    if (moved) {
      const dss = dssDrops(moved, lack);
      const absent = (p.chat.deck.drop || []).filter((k) => moved.tocs.includes(k) && !dss.includes(k));
      while (!(t = tplOf(variantId(moved.id, [...dss, ...absent]))) && absent.length) absent.shift();
      t = t || dssVariant(moved, lack);
    }
    if (!t) t = basic && dssVariant(basic, lack);
    if (!t) throw new Error("「기본 제안」 구성을 찾지 못했어요.");
    const r = await applyTemplate(pid, t.id, vertical);
    if (!r.ok) throw new Error(r.message);
    update(pid, (d) => {
      if (d.chat && d.chat.plan) d.chat.plan.tpl = t.id;
    }, { touch: false });
    return true;
  } catch (error) {
    notStarted(pid, error);
    return false;
  } finally {
    setRun(pid, null);
  }
}

// ---------------------------------------------------------------- 구성이 끝남 → 「장표 보기」 답
/**
 * 구성이 끝났으면 단계를 'done' 으로 바꾸고 「장표 보기」 버튼만 든 답을 따로 놓는다(한 번만). 만든 장은 그 버튼을 눌러 팝업으로 본다 —
 * 구성하는 동안에는 Storyboard · PPT 를 볼 길이 없다(끝난 목차의 버블을 누르면 그 목차의 장만 보인다). → 놓았으면 true
 */
export function finishCompose(pid, { duringTurn = false } = {}) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || p.chat.stage !== "composing" || !duringTurn && runs.get(pid) || composeRunning(p)) return false;
  if (!hasSheets(p)) return false; // 놓인 장이 없다(시작 전이거나 모두 실패 — 구성 답에서 다시 구성하거나 샘플 사례 답에서 다시 고른다)
  setStage(pid, 'done');
  push(pid, { role: 'assistant', card: { type: 'deck' } });
  return true;
}
/** 화면을 열 때: 끊긴 일을 잇는다 — 답이 다 놓이지 않았으면 이어서 답하고, 시작하다 만 구성은 고르던 단계로 되돌리고, 끝난 구성은 「장표 보기」를 놓는다.
 *  백그라운드 복원이 끊겼으면(새로 고침) 보관한 원본으로 다시 시작한다. */
export function resumeChat(pid) {
  const p = getProposal(pid);
  if (!isChatProposal(p)) return;
  if (p.chat.improvement) {
    adoptJob(p.chat.improvement.id, stagedJobOptions(pid, p.chat.improvement), { replayDone: true });
    return;
  }
  if (runs.get(pid)) return;
  const stage = chatStage(p);
  const deck = p.chat.deck;
  if (deck && deck.id && deck.restore && deck.restore.status === 'running' && !restores.has(deck.id)) void resumeRestore(pid);
  if (stage === "ready" && !p.chat.pending) {
    const key = requirementSourceKey(p), have = answered(p, key);
    const failed = have.has("summary") && p.requirementSummary && p.requirementSummary.status === "error" && p.requirementSummary.sourceKey === key;
    const match = p.matchExtract;
    if (have.has("dss") && match?.sourceKey === key && match.status === "error") return;
    const oldEmptyDss = !match?.refs?.length && !dssRefs(dssOf(p)).length;
    const outdatedDss = match?.status === "done" && match.sourceKey === key && match.v < EXTRACT_VERSION && (match.v >= 2 || oldEmptyDss);
    if (!failed && (outdatedDss || p.chat.samples?.status === "pending" || (p.chat.routingVersion === 2 ? ["summary", "dss", "prepare"] : ["summary", "dss", "samples"]).some((type) => !have.has(type)))) void analyze(pid);
  } else if (stage === "composing") {
    const plan = p.chat.plan || {};
    const previous = p.chat.msgs[recentDeck(p.chat.msgs)]?.card.snapshot;
    const started = plan.kind === "sample" ? !!(p.sampleUse && p.sampleUse.at >= (plan.at || 0)) : plan.kind === "restore" ? hasSheets(p) && (!previous || p.parts.some((part) => !previous.parts.some((old) => old.id === part.id))) : !!p.layoutPlan && (!plan.at || p.layoutPlan.at >= plan.at);
    if (started) finishCompose(pid);
    else {
      notStarted(pid, "구성을 시작하다 화면이 닫혔어요. 다시 골라 주세요.");
      if (plan.kind === "restore") {
        update(pid, (d) => {
          if (d.chat && d.chat.deck && d.chat.deck.id) d.chat.pending = { kind: "deck_use" };
        }, { touch: false });
        noteSession(pid, { state: { pending: { kind: "deck_use" } } });
      }
    }
  } else if (stage === "done" && !p.chat.msgs.some((m) => m.card && m.card.type === "deck") && hasSheets(p)) {
    push(pid, { role: "assistant", card: { type: "deck" } });
  }
}
/** 끊긴 복원을 잇는다 — 이미 보관된 복원본이 있으면 끝난 것으로, 없으면 보관한 원본으로 다시 복원한다(원본도 없으면 실패로 남긴다) */
async function resumeRestore(pid) {
  const p = getProposal(pid), deck = p.chat.deck;
  const mark = (restore) => update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id === deck.id) d.chat.deck.restore = restore; }, { touch: false });
  try {
    const saved = await loadDeck(deck.id);
    if (saved) {
      mark({ status: "done", done: saved.slides.length, total: saved.slides.length });
      return;
    }
    const file = await deckFile(p);
    if (file && getProposal(pid)?.chat?.deck?.id === deck.id) void startRestore(pid, deck.id, file);
    else mark({ status: "error", error: "원본 파일을 찾지 못해 복원을 잇지 못했어요." });
  } catch (error) {
    mark({ status: "error", error: error.message || "제안서를 복원하지 못했어요." });
  }
}

// ---------------------------------------------------------------- 구성: 샘플 버티컬 시나리오 활용
async function useSample(pid, s, review, { unused = [], addedRefs = [], direction = "", segs = [], signal } = {}) {
  const before = getProposal(pid);
  const sourceKey = requirementSourceKey(before);
  const originalDss = JSON.stringify(dssRefs(dssOf(before)));
  const hasRequirements = requirementSources(before).some((source) => source.id !== "industry") || before.req.files?.length > 0;
  const fromIntake = liveStage(before) === "intake";
  const sid = s.id;
  setRun(pid, { busy: 'sample', note: '', flow: null });
  composeAnswer(pid, { kind: "sample", scenario: sid, at: Date.now(), ...fromIntake ? { fromIntake } : {} }, (chat) => {
    if (chat.samples?.items?.some((item) => item.id === sid)) chat.samples.pick = sid;
  });
  try {
    if (hasRequirements) await summarized(pid);
    if (/빼|제외|삭제|넣|추가|교체|바꿔|변경/.test(direction)) {
      const { ctx } = selectedSampleDss(review, []);
      const edit = await planDssEdit({ ...before, ctx: { ...before.ctx, ...ctx } }, direction, segRefs(segs), signal);
      unused = [...unused, ...edit.remove];
      addedRefs = [...addedRefs, ...edit.add];
    }
    const dss = selectedSampleDss(review, unused, addedRefs);
    const mark = (id, sheets) => {
      const now = runs.get(pid);
      if (now && now.flow) setRun(pid, { flow: now.flow.map((x) => x.id === id ? { ...x, state: "done", layouts: sheets || x.layouts || [] } : x) });
    };
    const plan = await planSample(pid, s, { dss, direction, fromSample: !hasRequirements, signal, onStep: (note) => setRun(pid, { note }), onParts: (parts) => setRun(pid, { flow: parts.map((x) => ({ id: x.id, type: x.type, name: x.name, state: "running", previews: x.layouts.map(({ f }) => ({ f })) })) }), onPartDone: mark });
    signal?.throwIfAborted();
    const latest = getProposal(pid);
    if (!latest || requirementSourceKey(latest) !== sourceKey || JSON.stringify(dssRefs(dssOf(latest))) !== originalDss) {
      throw new Error("요구사항 또는 DSS가 바뀌었어요. 샘플 활용을 다시 확인해 주세요.");
    }
    if (!applySample(pid, plan, dss.ctx)) throw new Error("제안서를 저장하지 못했어요. 로그인 상태를 확인해 주세요.");
    setRun(pid, null);
    finishCompose(pid);
    return true;
  } catch (error) {
    notStarted(pid, error);
    return false;
  } finally {
    setRun(pid, null);
  }
}

// ---------------------------------------------------------------- 대화 세션 (서버가 들고 있는 대화 상태 — OpenAI 의 conversation 과 같은 방식)
// 턴은 세션 id 만 보낸다: 앞의 대화와 「지금 무엇을 물어 두었는지」는 서버가 세션에서 읽으므로, 「예」나 「아니요, 제안서예요」 같은 답이 그 맥락에서 읽힌다.
const opening = new Map(); // pid → 세션을 만드는 중인 Promise
function serverPending(pending) {
  if (!pending) return null;
  const { kind, file_kind, requirements_followup, files } = pending;
  return { kind, ...file_kind ? { file_kind } : {}, ...requirements_followup ? { requirements_followup } : {}, ...files ? { files: files.map((f) => f.facts).filter(Boolean) } : {} };
}
/** 이 제안서의 세션 id — 없으면 지금까지의 대화를 넣어 만든다. skipLast: 방금 놓은 사용자의 말은 넣지 않는다(턴이 스스로 적는다) */
async function sessionOf(pid, messageId2) {
  const p = getProposal(pid);
  if (p.chat.session) return p.chat.session;
  if (!opening.has(pid)) {
    const msgs = messageId2 ? p.chat.msgs.filter((m) => m.id !== messageId2) : p.chat.msgs;
    const pending = serverPending(p.chat.pending);
    const state = { ...pending ? { pending } : {}, ...p.chat.last_action ? { last_action: p.chat.last_action } : {}, ...p.chat.searchTopics ? { search_topics: p.chat.searchTopics } : {}, ...p.chat.confirmCompose ? { confirm_compose: true } : {}, ...p.chat.sampleDirection ? { sample_direction: p.chat.sampleDirection } : {} };
    opening.set(pid, createSession({ proposal: pid, items: historyFor(msgs, refLabel, 20, (card) => cardContext(p, card)), state }).then((id) => {
      update(pid, (d) => {
        if (d.chat) d.chat.session = id;
      }, { touch: false });
      return id;
    }).finally(() => opening.delete(pid)));
  }
  return opening.get(pid);
}
/** 서버 턴 — 세션을 붙여 보낸다. 서버에 그 세션이 없으면(서버 저장소가 바뀜) 새로 만들어 한 번 더 보낸다 */
async function askTurn(pid, body, handlers, messageId2) {
  for (let attempt = 0; ; attempt += 1) {
    const session = await sessionOf(pid, messageId2);
    try {
      const result = await requestTurn({ ...body, session }, { ...handlers, legacy: chatLogic().routingVersion === 1 || !!body.event || !!getProposal(pid)?.chat?.pending && !body.files?.length });
      noteLogicStamp(result.logic);
      return result;
    } catch (error) {
      const kind = getProposal(pid)?.chat?.pending?.kind;
      const confirmLost = error.code === "file_confirmation_missing" && (body.intent === "file_yes" && kind === "file" || body.context?.deck?.use_pending && kind === "deck_use");
      if (attempt || error.code !== "session_missing" && !confirmLost) throw error;
      update(pid, (d) => {
        if (d.chat) delete d.chat.session;
      }, { touch: false });
    }
  }
}
/** 모델을 거치지 않고 일어난 일을 세션에 적는다(실패해도 대화는 이어진다 — 다음 턴이 조금 덜 알 뿐이다) */
async function noteSession(pid, { items, state }) {
  const p = getProposal(pid);
  if (p?.chat?.session) await appendSession(p.chat.session, { items, ...state ? { pending: state.pending || null } : {} }).catch(() => {
  });
}
const IMPROVEMENT_JOB = "proposal-chat-improvement";
const stagedJobOptions = (id, job) => ({ purpose: IMPROVEMENT_JOB, owner: { type: "proposal", id }, title: job.kind === "recompose" ? "제안서 레이아웃 다시 구성" : "제안서 피드백 반영" });
const improvementQuestion = (p) => {
  const question = p.chat.improvementQuestion;
  return p.chat.msgs.findLast((m) => m.role === "assistant")?.id === question?.id ? question?.feedback : "";
};
const previousSampleSearch = (p) => p.chat.msgs.findLast((m) => m.role === "assistant")?.sampleSearch || "";
function latestSampleSet(p) {
  const card = p.chat.msgs.findLast((m) => m.role === "assistant" && m.card?.type === "samples")?.card;
  if (!card) return null;
  return card.sampleSet || (card.round ? p.chat.msgs.find((m) => m.id === card.round)?.card?.snapshot?.chat?.samples : p.chat.samples);
}
function activeLayoutChoice(p) {
  const message = p.chat.msgs.findLast((m) => ["layout-choice", "deck"].includes(m.card?.type));
  if (message?.card.type === "layout-choice" && !message.card.selected && message.card.source === improvementSource(p)) {
    return message;
  }
  return null;
}
function cardContext(p, card) {
  const snapshot = p.chat.msgs.find((m) => m.id === card.round)?.card?.snapshot;
  const board = card.snapshot || snapshot || p;
  switch (card.type) {
    case "deck":
      return ["제작한 제안서 " + (board.title || ""), ...board.parts.map((part) => part.name || partLabel(part.type))].join(", ");
    case "summary":
      return savedRequirementSummary(board)?.summary.overview.text || "";
    case "dss":
      return dssRefs(dssOf(card.dssContext ? { ctx: card.dssContext } : board)).map(refLabel).join(", ");
    case "samples":
      return shownSamples(board, card.sampleSet).map(({ s }) => s.title).join(", ");
    case "history":
      return card.rows.map((row) => row.title).join(", ");
    case "layout-choice":
      return card.choices.map((choice) => choice.name).join(", ");
    default:
      return "";
  }
}
async function searchSamples(pid, text, result, signal) {
  const p = getProposal(pid);
  setRun(pid, { busy: "sample-search", note: result.reply });
  const key = requirementSourceKey(p);
  const stage = liveStage(p);
  const query = sampleQuery(p);
  const industry = askedIndustry(text, p).code;
  const shown = improvementTargets(p).filter((target) => target.kind === "sample").map((target) => target.board.scenario);
  const previous = Object.hasOwn(result, "last_action") ? "" : previousSampleSearch(p) || improvementQuestion(p);
  const previousRequest = previous?.slice(0, 1e3) || "";
  const out = await requestSampleSearch({ request: text, previous_request: previousRequest, shown, session: result.session, requirements: [query.constraints, query.text, ...query.names].filter(Boolean).join("\n"), industry: industry || query.ind.code, vertical: industry && industry !== query.ind.code ? null : query.ind.vertical, can_compose: stage === "ready" }, signal).catch((error) => {
    if (runs.get(pid)?.busy === "sample-search") throw error;
    return null;
  });
  if (!out) return;
  const current = getProposal(pid);
  if (!current?.chat || liveStage(current) !== stage || requirementSourceKey(current) !== key || JSON.stringify(sampleQuery(current)) !== JSON.stringify(query)) return;
  if (out.picks.some((x) => !SC[x.id] || shown.includes(x.id))) throw new Error("샘플 검색 결과를 확인하지 못했어요.");
  const sampleSearch = [previousRequest, text].filter(Boolean).join("\n").slice(-1200);
  const priorSet = current.chat.samples;
  if (!update(pid, (d) => {
    const chat = d.chat;
    delete chat.improvementQuestion;
    const message = { id: messageId(), at: Date.now(), role: "assistant", sampleSearch };
    if (out.picks.length && stage !== "ready") {
      message.card = { type: "samples", key, reply: out.reply, sampleSet: { key, status: "done", items: out.picks } };
    } else if (out.picks.length) {
      const prior = chat.msgs.findLast((m) => m.card?.type === "samples" && !m.card.round && !m.card.sampleSet);
      if (prior && priorSet) prior.card.sampleSet = structuredClone(priorSet);
      chat.samples = { key, status: "done", items: out.picks };
      message.card = { type: "samples", key, reply: out.reply };
    } else message.text = out.reply;
    chat.msgs.push(message);
  })) throw new Error("샘플 검색 결과를 저장하지 못했어요.");
  const samples = out.picks.map((pick) => SC[pick.id].title);
  await noteSession(pid, { items: [{ role: "assistant", content: [out.reply, ...samples].join("\n") }] });
}
async function improve(pid, reply, text, signal) {
  const p = getProposal(pid);
  const previous = improvementQuestion(p);
  const feedback = (previous ? previous.slice(0, Math.max(0, 5999 - text.length)) + "\n" + text : text).slice(0, 6e3);
  const result = await startImprovement(p, feedback, signal);
  if (result.clarification) {
    const id = push(pid, { role: "assistant", text: result.clarification });
    update(pid, (d) => {
      d.chat.improvementQuestion = { id, feedback };
    }, { touch: false });
    await noteSession(pid, { items: [{ role: "assistant", content: result.clarification }] });
    return;
  }
  await stageComposition(pid, result, reply);
}
async function stageComposition(pid, { job, snap }, reply) {
  const current = getProposal(pid);
  if (!current?.chat || current.chat.improvement || improvementSource(current) !== job.source) {
    void cancelJob(snap.id).catch(() => {
    });
    throw new Error("구성을 시작하기 전 제안서가 바뀌었어요. 최신 내용을 기준으로 다시 요청해 주세요.");
  }
  let attached = false;
  update(pid, (d) => {
    d.chat.improvement = job;
    delete d.chat.improvementQuestion;
    if (reply) d.chat.msgs.push({ id: messageId(), at: Date.now(), role: "assistant", text: reply });
    attached = true;
  });
  if (!attached) {
    void cancelJob(snap.id).catch(() => {
    });
    throw new Error("제안서가 바뀌었어요. 최신 내용을 기준으로 다시 요청해 주세요.");
  }
  trackJob(snap, stagedJobOptions(pid, job));
  await flushAccountSync("proposals");
}
async function offerLayoutChoices(pid, reply) {
  await loadTocContent();
  const p = getProposal(pid);
  const choices = alternateCompositions(p);
  const text = choices.length ? reply : "현재 선택할 수 있는 다른 레이아웃 구성이 없어요.";
  push(pid, { role: "assistant", text, ...choices.length ? { card: { type: "layout-choice", choices, source: improvementSource(p) } } : {} });
  await noteSession(pid, { items: [{ role: "assistant", content: [text, ...choices.map((choice) => choice.name)].join("\n") }] });
}
export async function selectLayoutComposition(pid, message, selection) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || runs.get(pid) || composeRunning(p) || p.chat.improvement || p.chat.pending) return false;
  const cardMessage = p.chat.msgs.findLast((m) => m.card?.type === "layout-choice" || m.card?.type === "deck");
  if (cardMessage?.id !== message || cardMessage.card.selected || !cardMessage.card.choices?.some((c) => c.id === selection)) return false;
  if (cardMessage.card.source !== improvementSource(p)) {
    fail(pid, "제안서가 바뀌었어요. 적용할 레이아웃 구성 목록을 다시 요청해 주세요.");
    return false;
  }
  setRun(pid, { busy: "recompose", note: "선택한 레이아웃 구성을 준비하는 중" });
  try {
    await recompose(pid, p, void 0, void 0, { message, id: selection });
    return true;
  } catch (error) {
    fail(pid, error);
    return false;
  } finally {
    setRun(pid, null);
  }
}
async function recompose(pid, p, reply, signal, selection) {
  const result = await startRecomposition(p, selection?.id, signal);
  if (selection) result.job.selection = selection;
  await stageComposition(pid, result, reply);
}
function failStagedComposition(p, rec, error) {
  update(p.id, (d) => {
    if (d.chat.improvement?.id !== rec.id) return;
    delete d.chat.improvement;
    d.chat.msgs.push({ id: messageId(), at: Date.now(), role: "assistant", error });
  });
  return { outcome: "failed", note: error };
}
registerJobHandler(IMPROVEMENT_JOB, { trim: (res) => ({ parts: (res?.app_parts || []).map((s) => ({ id: s.id, layouts: trimLayouts(s.layouts) })), failed: res?.failed || [], thesis: res?.thesis || "", plan: res?.plan }), async onDone(rec) {
  await accountSyncReady();
  const p = getProposal(rec.owner?.id);
  const staged = p?.chat?.improvement;
  if (staged?.id !== rec.id) return "superseded";
  const recompose2 = staged.kind === "recompose";
  const failed = recompose2 ? "선택한 레이아웃 구성을 완료하지 못했어요. 다시 시도해 주세요." : "피드백을 반영한 레이아웃을 구성하지 못했어요. 다시 시도해 주세요.";
  try {
    if (improvementSource(p) !== staged.source) throw new Error("구성 중 제안서가 바뀌었어요. 최신 내용을 기준으로 다시 요청해 주세요.");
    if (modelFailed(rec.llm)) throw new Error(failed);
    const parts = recompose2 ? applyRecomposition(p, staged, rec.result) : applyImprovement(p, staged, rec.result);
    const statuses = Object.fromEntries(parts.map((s) => [s.id, s.layouts.length ? s.layouts.some((x) => x.status === "partial" || x.composeFailure) ? "partial" : "done" : "empty"]));
    const at = Date.now();
    let applied = false;
    update(p.id, (d) => {
      if (d.chat.improvement?.id !== rec.id) return;
      archiveRound(d, p);
      d.parts = parts;
      if (staged.spacePlan) d.spacePlan = staged.spacePlan;
      d.stage = "story";
      d.layoutPlan = { v: 1, at, ...staged.layoutPlan, status: Object.values(statuses).includes("partial") ? "review" : "done", phase: "layouts", parts: statuses, notes: {}, thesis: rec.result.thesis, ...recompose2 && rec.result.plan?.contract_version ? { grounding: rec.result.plan } : {} };
      d.chat.stage = "done";
      d.chat.plan = { kind: recompose2 ? "recompose" : "improve", at, ...staged.reference ? { reference: staged.reference } : {} };
      const picked = d.chat.msgs.find((m) => m.id === staged.selection?.message)?.card;
      if (picked?.type === "layout-choice") picked.selected = staged.selection.id;
      delete d.chat.improvement;
      d.chat.msgs.push({ id: messageId(), at, role: "assistant", card: { type: "compose" } }, { id: messageId(), at, role: "assistant", text: recompose2 ? "제안서 레이아웃을 다시 구성했어요." : "피드백을 반영한 제안서를 구성했어요.", card: { type: "deck" } });
      applied = true;
    });
    if (!applied) return "superseded";
    if (recompose2) {
      if (!staged.spacePlan && !staged.layoutPlan?.cross && rec.result.plan?.spaces?.length) await adoptComposeSpaces(p.id, rec.result.plan.spaces, staged.layoutPlan.vertical);
      try {
        mapBirdseyeLayouts(p.id);
      } catch (error) {
        console.error(error);
      }
    }
    await flushAccountSync("proposals");
    return "applied";
  } catch (error) {
    const result = failStagedComposition(p, rec, chatErrorText(error));
    await flushAccountSync("proposals");
    return result;
  }
}, async onFail(rec) {
  await accountSyncReady();
  const p = getProposal(rec.owner?.id);
  if (p?.chat?.improvement?.id !== rec.id) return "superseded";
  const result = failStagedComposition(p, rec, p.chat.improvement.kind === "recompose" ? "선택한 레이아웃 구성을 완료하지 못했어요. 다시 시도해 주세요." : "피드백을 반영한 레이아웃을 구성하지 못했어요. 다시 시도해 주세요.");
  await flushAccountSync("proposals");
  return result;
} });

// ---------------------------------------------------------------- 한 턴
function turnBody(p, text, segs, attached) {
    const d = dssOf(p), ind = p.ind || p.indName ? industryOf(p) : null, deck = p.chat.deck;
  const stage = liveStage(p);
  const summary = currentRequirementSummary(p)?.summary;
  const sources = requirementSources(p, void 0, refLabel).filter((source) => ["customer", "attachment"].includes(source.kind));
  const requirements = summary ? [summary.overview.text.slice(0, 400), summary.constraints.map((row) => row.text).join("\n").slice(0, 500), summary.requirements.map((row) => row.text).join("\n").slice(0, 598)].filter(Boolean).join("\n") : sources.map((s) => s.text.slice(-1100)).join("\n").slice(-1500);
  const sampleSet = latestSampleSet(p);
  const samples = sampleSet ? shownSamples(p, sampleSet).map(({ id, s }) => ({ id, title: s.title })) : [];
  const layoutChoices = stage === "done" ? activeLayoutChoice(p)?.card.choices : null;
  return { message: text, stage, files: attached.slice(0, MAX_FILES).map((a) => a.facts), context: { customer: p.customer || "", industry: ind?.name || ind?.verticalName || "", title: p.title || "", requirements: requirements.slice(0, 1500), prepared: stage !== "ready" || answered(p, requirementSourceKey(p)).has("prepare"), products: d.products.map((id) => P[id].name), solutions: [...d.solutions.map((id) => S[id].name), ...d.services.map((id) => S[id].name), ...d.subscriptions.map((id) => refLabel("subscription:" + id))], tagged: segRefs(segs).map(refLabel), composed: stage === "done", ...samples.length ? { samples, sample_pick: sampleSet.pick } : {}, ...layoutChoices?.length ? { layout_choices: layoutChoices.map(({ id, name }) => ({ id, title: name })) } : {}, improvement_targets: improvementTargetSummaries(p), ...previousSampleSearch(p) ? { previous_sample_search: previousSampleSearch(p) } : {}, ...recentDeck(p.chat.msgs) >= 0 && !attached.length && reusesRequirements(p, text, segs) ? { reuses_requirements: true } : {}, ...improvementQuestion(p) ? { previous_improvement_feedback: improvementQuestion(p) } : {}, ...deck && deck.id ? { deck: { name: deck.name || "", slides: deck.slides || 0, ...text && !attached.length && p.chat.pending?.kind === "deck_use" ? { use_pending: true } : {}, ...deck.requirementsCreate ? { requirements_create: true } : {} } } : {} } };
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
async function perform(pid, route, { reply, text = "", segs = [], attached = [], customer = "", title = "", result, signal }) {
  switch (route.action) {
    case "brief":
    case "revise": {
      const p = getProposal(pid);
      if (route.action === "brief" && recentDeck(p.chat.msgs) >= 0 && reusesRequirements(p, text, segs)) {
        setRun(pid, { busy: "recompose", note: "레이아웃 구성을 준비하는 중" });
        await stageComposition(pid, await startRecomposition(p, void 0, signal), reply);
        return;
      }
      await commitBrief(pid, { segs, customer, title });
      void analyze(pid, reply);
      return;
    }
    case "dss_edit":
      await reviseDss(pid, text, segs, void 0, result?.add_solutions === true);
      return;
    case "improve":
      await improve(pid, reply, text, signal);
      return;
    case "layout_choice":
      await offerLayoutChoices(pid, reply);
      return;
    case "sample_search":
      await searchSamples(pid, text, result, signal);
      return;
    case "recommend":
      void recommend(pid, text, segs, result);
      return;
    case "confirm_file":
      await holdPendingFiles(pid, "file", { file_kind: route.kind, requirements_followup: result.requirements_followup, reply, segs, attached });
      return;
    case "file_yes":
    case "file_fix":
      if (route.action === "file_fix" && route.kind === "requirements" && !attached.length && getProposal(pid).chat.pending?.kind === "deck_use") {
        await correctDeckFile(pid, result, segs);
      } else {
        await takeFile(pid, route.kind, result, attached.length ? { attached, segs } : void 0, segs);
      }
      return;
    case "ask_deck_use":
      update(pid, (d) => {
        if (d.chat) d.chat.pending = { kind: "deck_use" };
      }, { touch: false });
      push(pid, { role: "assistant", text: reply, card: { type: "deck-use" } });
      return;
    case "use_deck":
      void useDeck(pid, reply);
      return;
    case "use_content":
      void useDeckContent(pid, reply);
      return;
    case "answer":
      push(pid, { role: "assistant", text: reply, ...route.button ? { card: { type: "others", intent: route.intent, ask: text.slice(0, 600) } } : {} });
      return;
    default:
      push(pid, { role: "assistant", text: reply, card: { type: "others", ask: text.slice(0, 600) } });
  }
}
async function performState(pid, result, text, segs, attached, signal) {
  const { action, reply, replay, last_action: snapshot } = result;
  if (["brief", "revise", "dss_edit", "improve", "recompose", "composing"].includes(action) && getProposal(pid)?.chat.stage === "composing") {
    while (composeRunning(getProposal(pid))) {
      signal.throwIfAborted();
      await beat();
    }
    finishCompose(pid, { duringTurn: true });
  }
  const p = getProposal(pid);
  const input = p.chat.actionInput;
  const original = replay ? input?.segs || [{ t: replay.message }] : segs;
  const message = replay ? messageText({ segs: original }, refLabel) : text;
  const grounded = snapshot.work_query || result.recommend_query || "";
  const request = grounded || message;
  const query = [request, snapshot.excerpt].filter(Boolean).join("\n");
  switch (action) {
    case "brief":
    case "revise":
      if (!replay || input?.committed === false) {
        const files = replay && input.files?.length ? await heldFiles(input, void 0, signal) : attached;
        if (replay && (files.length !== (input.files?.length || 0) || files.some((file) => file.facts.unread))) {
          throw new Error("이전 첨부 원문을 읽을 수 없습니다. 파일을 다시 첨부해 주세요.");
        }
        const brief = grounded && grounded !== message ? joinSegs(original, [{ t: grounded }]) : original;
        await commitBrief(pid, { segs: brief, attached: files });
        update(pid, (d) => {
          if (d.chat.actionInput) d.chat.actionInput.committed = true;
        }, { touch: false });
      } else {
        await ensureRequirementSummary(pid, { force: true });
        await ensureMatchExtract(pid, { force: true });
      }
      await analyze(pid, reply);
      return;
    case "recommend":
      await recommend(pid, query, original, result, signal);
      return;
    case "market_research": {
      const { researchSources } = await import("../market-research.js");
      const out = await researchSources(p, { query, signal });
      const answer = out.sources.slice(0, 5).map((s) => [s.title, s.body, s.url].join("\n")).join("\n\n");
      const text2 = answer || out.message || "확인된 시장 자료를 찾지 못했어요.";
      push(pid, { role: "assistant", text: text2 });
      await noteSession(pid, { items: [{ role: "assistant", content: text2 }] });
      return;
    }
    case "dss_edit":
      await reviseDss(pid, request, original, signal, result.add_solutions === true);
      return;
    case "improve":
      await improve(pid, reply, request, signal);
      return;
    case "layout_choice":
      await offerLayoutChoices(pid, reply);
      return;
    case "recompose": {
      const card = snapshot.layout_id ? activeLayoutChoice(p) : null;
      if (snapshot.layout_id && !card?.card.choices.some((choice) => choice.id === snapshot.layout_id)) {
        throw new Error("적용할 레이아웃 구성 목록을 다시 요청해 주세요.");
      }
      setRun(pid, { busy: "recompose", note: "레이아웃 구성을 준비하는 중" });
      await recompose(pid, p, reply, signal, card ? { message: card.id, id: snapshot.layout_id } : void 0);
      return;
    }
    case "history_search": {
      const terms = query.replace(/이전에?|아까|지난번|했던|만든|제안서|기록|찾아\s*줘|보여\s*줘|대화|했던|(?:^|\s)거(?=\s|$)/g, " ").trim().split(/\s+/).filter(Boolean);
      const rows = getProposals().filter((row) => row.id !== pid || row.chat?.msgs.some((m) => m.card?.type === "deck"));
      const matches = rows.filter((row) => {
        const haystack = [row.title, row.customer, ...(row.chat?.msgs || []).filter((m) => m.role === "user").map((m) => messageText(m, refLabel))].join(" ").toLowerCase();
        return terms.every((term) => haystack.includes(term.toLowerCase()));
      }).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, 5);
      const text2 = matches.length ? "이전 제안 기록입니다." : "일치하는 이전 제안 기록이 없습니다.";
      push(pid, { role: "assistant", text: text2, card: { type: "history", rows: matches.map((row) => ({ id: row.id, title: row.title, chat: isChatProposal(row) })) } });
      await noteSession(pid, { items: [{ role: "assistant", content: [text2, ...matches.map((row) => row.title)].join("\n") }] });
      return;
    }
    case "sample_search":
      await searchSamples(pid, query, result, signal);
      return;
    case "composing": {
      const sid = snapshot.sample_id;
      if (sid) {
        const sampleSet = latestSampleSet(p);
        const s = sampleSet && shownSamples(p, sampleSet).find((item) => item.id === sid)?.s;
        if (!s && !(replay && p.chat.plan?.scenario === sid && SC[sid])) throw new Error("샘플을 다시 선택해 주세요.");
        const sample = s || SC[sid];
        await useSample(pid, sample, sampleDssReview(p, sample), { direction: snapshot.sample_direction, segs: original, signal });
      } else {
        setRun(pid, null);
        if (replay && liveStage(p) === "done") setStage(pid, "ready");
        if (!chooseCompose(pid)) throw new Error("제안서를 제작할 수 있는 상태가 아닙니다.");
      }
      return;
    }
    default:
      push(pid, { role: "assistant", text: reply, ...action === "others" ? { card: { type: "guide", ask: text.slice(0, 600) } } : action === "confirm_compose" ? { card: { type: action } } : {} });
  }
}
async function reviseDss(pid, text, segs, signal, addSolutions = false) {
  const p = getProposal(pid);
  if (!isChatProposal(p)) return;
  const key = requirementSourceKey(p);
  const ctrl = signal ? runs.get(pid)?.ctrl : new AbortController();
  setRun(pid, { busy: "dss-edit", note: "DSS를 검토하는 중", ctrl });
  const plan = await planDssEdit(p, text, segRefs(segs), signal || ctrl.signal, { addSolutions });
  const current = getProposal(pid);
  if (!isChatProposal(current) || requirementSourceKey(current) !== key || JSON.stringify(dssRefs(dssOf(p))) !== JSON.stringify(dssRefs(dssOf(current)))) {
    throw new Error("요구사항이나 DSS가 바뀌었어요. 다시 요청해 주세요.");
  }
  if (plan.add.length || plan.remove.length) {
    if (!update(pid, (d) => {
      for (const { card } of d.chat.msgs) {
        if (card?.type === "dss" && !card.round && !card.dssContext) card.dssContext = structuredClone(current.ctx);
      }
      applyDssEdit(d.ctx, plan);
    })) throw new Error("DSS를 저장하지 못했어요.");
    push(pid, { role: "assistant", card: { type: "dss", key } });
    const names = dssRefs(dssOf(getProposal(pid))).map(refLabel);
    await noteSession(pid, { items: [{ role: "assistant", content: "수정한 DSS: " + (names.join(", ") || "없음") }] });
    return;
  }
  const reply = "요청에 맞춰 변경할 DSS를 찾지 못했어요.";
  push(pid, { role: "assistant", text: reply });
  await noteSession(pid, { items: [{ role: "assistant", content: reply }] });
}
/**
 * 사용자의 한 턴을 보낸다 — segs: 입력칸의 글(@태그 포함), files: 이번에 올린 File 목록.
 * → true(보냄) | null(보내지 않음 · 실패)
 */
export async function sendTurn(pid, segs, attachments = [], { followUpMessageId, intent, sampleId } = {}) {
  const p0 = getProposal(pid);
  if (!isChatProposal(p0) || runs.get(pid) || p0.chat.improvement) return null;
  const clean = tidySegs(segs || []);
  const text = segsText(clean.map((s) => (s.ref ? { t: '@' + refLabel(s.ref) } : s))).trim();
  const attached = attachments.slice(0, MAX_FILES);
  if (!text && !attached.length) return null;
  const ctrl = new AbortController();
  const files = attached.map(({ file, facts, record, preview }) => ({ name: facts.name, size: file.size, type: facts.type, excerpt: record?.fullText?.replace(/<!--[^>]*-->\s*|^#+\s+/gm, "").trim().slice(0, 180) || "", ...preview ? { preview } : {} }));
  const userMessage = push(pid, { role: "user", segs: clean, ...files.length ? { files } : {} }, { touch: true, followUpMessageId: text ? followUpMessageId : null });
  setRun(pid, { busy: "thinking", note: "", ctrl });
  try {
    let streamedRoute;
    const body = turnBody(getProposal(pid), text, clean, attached);
    if (intent) body.intent = intent;
    if (sampleId) body.context.sample_id = sampleId;
    const result = await askTurn(pid, body, { signal: ctrl.signal, onAction: (route2) => {
      streamedRoute = route2;
    }, onText: (reply) => {
      if (STREAMED.has(streamedRoute?.action)) setRunReply(pid, reply);
    } }, userMessage);
    const route = resolveAction(result);
    if (STARTS.has(route.action)) setRun(pid, null);
    else {
      const reply = STREAMED.has(route.action) && !result.pending ? result.reply : "";
      setRun(pid, { busy: WORK[route.action] || "thinking", note: reply, reply, ctrl: null });
    }
    if (Object.hasOwn(result, "last_action")) {
      const intake = ["brief", "revise"].includes(result.action);
      const files2 = intake && !result.replay ? holdFiles(attached) : attached;
      update(pid, (d) => {
        if (!result.replay && (intake || ["recommend", "market_research", "history_search", "sample_search", "composing"].includes(result.action))) {
          d.chat.actionInput = { segs: clean, files: intake ? files2.map(heldFileInfo) : [], committed: false };
        }
        d.chat.routingVersion = 2;
        d.chat.last_action = result.last_action;
        d.chat.searchTopics = result.search_topics;
        d.chat.sampleDirection = result.sample_direction;
        d.chat.confirmCompose = result.action === "confirm_compose";
        delete d.chat.pending;
      });
      setRun(pid, { ctrl });
      await performState(pid, result, text, clean, files2, ctrl.signal);
      return true;
    }
    await perform(pid, route, { reply: result.reply, text, segs: clean, attached, customer: result.customer, title: result.title, result, signal: ctrl.signal });
    return true;
  } catch (error) {
    if (!ctrl.signal.aborted) fail(pid, error);
    return null;
  } finally {
    const run = runs.get(pid);
    if (run && !KEEP.has(run.busy)) setRun(pid, null);
  }
}
const WORK = { brief: "reading", revise: "reading", improve: "improve", sample_search: "sample-search", file_yes: "reading", file_fix: "reading" };
const STREAMED = /* @__PURE__ */ new Set(["brief", "revise", "file_yes", "file_fix", "use_deck", "use_content"]);
const STARTS = /* @__PURE__ */ new Set(["use_deck", "use_content"]);

// ---------------------------------------------------------------- 첨부한 파일: 요구서인지 제안서인지 확인받는다 → 그 답
const held = new Map(); // 파일 id → { file, facts, doc? } — 이 탭이 들고 있는 올린 파일(새로 고치면 보관한 원본을 다시 읽는다)
function holdFiles(attached) {
  return attached.map((a) => {
    if (a.id) return a;
    const id = newFileId();
    held.set(id, a);
    void saveSourceFile(id, a.file).catch(() => false);
    return { ...a, id };
  });
}
function heldFileInfo({ id, file, facts, missingOriginal }) {
  return { id, name: facts.name, size: file.size, type: facts.type, facts, ...missingOriginal ? { missingOriginal: true } : {} };
}
function clearCorrectedDeck(chat, deckId) {
  if (!deckId || chat.deck?.id !== deckId) return;
  delete chat.deck;
  for (const m of chat.msgs) if (m.card?.type === "deck-use") delete m.card;
}
async function holdPendingFiles(pid, kind, { attached, correctedDeckId, ...fields }) {
  const files = await Promise.all(holdFiles(attached).map(async (item) => {
    const saved = heldFileInfo(item);
    if (kind === "requirements_use") {
      const { fullText, ...metadata } = item.record;
      await saveAttachmentSource(metadata.id, fullText);
      saved.record = metadata;
    }
    return saved;
  }));
  update(pid, (d) => {
    if (!d.chat) return;
    clearCorrectedDeck(d.chat, correctedDeckId);
    d.chat.pending = { kind, files, ...fields };
    if (kind === "requirements_use" && !fields.retryOnly) appendRequirementsRead(d.chat, fields.reply);
  }, { touch: false });
}
function appendRequirementsRead(chat, reply, id = messageId()) {
  chat.msgs.push({ id, at: Date.now(), role: "assistant", text: reply || "첨부하신 요구서를 읽었어요." });
  chat.pending.messageId = id;
}
export function restoreRequirementsReply(pid, id) {
  update(pid, (d) => {
    const pending = d.chat?.pending;
    if (pending?.kind === "requirements_use" && !pending.retryOnly && !d.chat.msgs.some((m) => m.id === pending.messageId)) {
      appendRequirementsRead(d.chat, pending.reply, id);
    }
  }, { touch: false });
}
/** 물어 둔 파일들 — 이 탭이 들고 있지 않으면 보관한 원본을 다시 읽는다(새로 고친 뒤 · 다른 기기). 찾지 못한 파일은 빠진다 */
async function heldFiles(pending, onStep, signal) {
  const out = [];
  for (const f of pending && pending.files || []) {
    if (signal?.aborted) break;
    let item = held.get(f.id);
    if ((!item || item.facts.unread) && pending.kind === "requirements_use") {
      if (f.record?.id) {
        const embedded = f.record.text;
        const fullText = embedded?.length === f.record.extractedChars ? embedded : await loadAttachmentSource(f.record);
        const key = fullText && sourceDigest(fullText.replace(/\r\n/g, "\n").trim());
        if (key && fullText.length === f.record.extractedChars && (!f.record.sourceKey || key === f.record.sourceKey)) {
          out.push({ id: f.id, facts: f.facts, record: { ...f.record, sourceKey: key, fullText }, missingOriginal: !!f.missingOriginal, file: { size: f.size } });
          continue;
        }
      } else {
        const recovered = await recoverLegacyRequirement(f);
        if (recovered) {
          out.push(recovered);
          continue;
        }
      }
    }
    if (!item || item.error && !item.requiresNewFile) {
      const file = item?.file || await loadSourceFile({ id: f.id, name: f.name });
      if (!file) continue;
      item = await inspectChatFile(file, { onStep, signal });
      held.set(f.id, item);
    }
    out.push({ ...item, id: f.id });
  }
  return out;
}
export function legacyRequirementSourceMatches(head, fullText) {
  if (!head || !fullText) return false;
  const plain = fullText.replace(/^<!-- page-break:page-\d+ -->\r?\n\r?\n## /, "").replace(/\r\n/g, "\n");
  return plain.startsWith(head) || plain.replace("\n\n", "\n").startsWith(head);
}
export function uniqueLegacyRequirementSource(head, sources) {
  const matches = sources.filter(({ fullText }) => legacyRequirementSourceMatches(head, fullText));
  return matches.length && matches.every(({ fullText }) => fullText === matches[0].fullText) ? matches[0] : null;
}
async function recoverLegacyRequirement(file) {
  const head = file.facts?.head;
  if (!accountSyncActive() || file.facts?.units !== 1 || !head || head.length < 500 || head.length >= FILE_EXCERPT_LIMIT) return null;
  let ids;
  try {
    ids = await documentIds("attachment-sources");
  } catch {
    return null;
  }
  const sources = [];
  for (const id2 of ids) {
    let fullText2;
    try {
      fullText2 = await loadAttachmentSource({ id: id2 });
    } catch {
      continue;
    }
    if (fullText2) sources.push({ id: id2, fullText: fullText2 });
  }
  const source = uniqueLegacyRequirementSource(head, sources);
  if (!source) return null;
  const { id, fullText } = source;
  const record = { id, name: file.name, size: file.size, type: file.type, text: fullText.slice(0, 2e4), memo: "", extractedChars: fullText.length, sourceKey: sourceDigest(fullText.replace(/\r\n/g, "\n").trim()), fullText };
  return { id: file.id, file: { size: file.size }, facts: file.facts, record, missingOriginal: true };
}
async function readablePendingFiles(pid, pending, signal, reportFailure = true) {
  const files = await heldFiles(pending, (note) => setRun(pid, { note }), signal);
  if (signal?.aborted) return [];
  const attached = files.filter((item) => !item.facts.unread);
  if (attached.length) return attached;
  if (files.length && files.length === pending.files.length && files.every((item) => item.requiresNewFile)) {
    update(pid, (d) => {
      delete d.chat.pending;
      delete d.chat.session;
    }, { touch: false });
  }
  const error = files.find((item) => item.error)?.error;
  const message = error || (files.length ? "첨부 파일의 내용을 읽지 못했어요. 파일을 확인하고 다시 첨부해 주세요." : "올린 파일을 찾지 못했어요. 다시 첨부해 주세요.");
  if (!reportFailure) throw new Error(message);
  fail(pid, message);
  return [];
}
/** 「예」(카드의 버튼) — 물어 둔 종류가 맞다. 말로 남기지 않고 그 버튼에 표시된다(샘플 답의 버튼과 같다). → 보냈으면 true */
export async function confirmFile(pid) {
  const p = getProposal(pid);
  if (!isChatProposal(p) || !p.chat.pending || p.chat.pending.kind !== 'file' || runs.get(pid)) return false;
  const ctrl = new AbortController();
  setRun(pid, { busy: "reading", note: "", ctrl });
  try {
    const attached = await readablePendingFiles(pid, p.chat.pending, ctrl.signal);
    if (!attached.length) return false;
    setRun(pid, { busy: "thinking", note: "" });
    const result = await askTurn(pid, { ...turnBody(p, "", [], []), intent: "file_yes" }, { signal: ctrl.signal, onText: (reply2) => setRunReply(pid, reply2) });
    const reply = result.pending ? "" : result.reply;
    setRun(pid, { busy: "reading", note: reply, reply, ctrl: null });
    await takeFile(pid, result.file_kind, result, { attached, segs: p.chat.pending.segs });
    return true;
  } catch (error) {
    if (!ctrl.signal.aborted) fail(pid, error);
    return false;
  } finally {
    const run = runs.get(pid);
    if (run && !KEEP.has(run.busy)) setRun(pid, null);
  }
}
/** 확인이 끝났다 — kind: 요구서면 그 내용으로 요구사항을 만들고(→ 요약 · DSS · 샘플), 제안서면 읽은 뒤 어떻게 쓸지로 넘어간다 */
async function takeFile(pid, kind, { reply, customer, title, pending: next, requirements_create }, source, extraSegs = [], retry = false) {
  const prior = getProposal(pid).chat.pending;
  const pending = ["file", "requirements_use"].includes(prior?.kind) ? prior : null;
  if (!source && !pending) return;
  const attached = source ? holdFiles(source.attached) : await readablePendingFiles(pid, pending, void 0, !retry);
  let segs = source?.segs || pending?.segs || [];
  const correctedDeckId = source?.correctedDeckId;
  if (!attached.length) {
    if (getProposal(pid)?.chat?.pending === pending) await noteSession(pid, { state: { pending: serverPending(pending) } });
    return false;
  }
  if (next?.kind === "requirements_use") {
    await holdPendingFiles(pid, next.kind, { attached, segs, reply, correctedDeckId });
    return true;
  }
  if (!source && pending?.kind === "requirements_use" && extraSegs.length) {
    segs = segs.length ? [...segs, { t: "\n" }, ...extraSegs] : extraSegs;
  }
  if (kind === "requirements") {
    try {
      await commitBrief(pid, { segs, attached, customer, title });
    } catch (error) {
      await holdPendingFiles(pid, "requirements_use", { attached, segs, customer, title, retryOnly: true, correctedDeckId });
      await noteSession(pid, { state: { pending: serverPending(getProposal(pid).chat.pending) } });
      error.retryRequirementFile = true;
      throw error;
    }
  }
  update(pid, (d) => {
    if (!d.chat) return;
    clearCorrectedDeck(d.chat, correctedDeckId);
    delete d.chat.pending;
  }, { touch: false });
  if (kind === "requirements") {
    if (correctedDeckId) push(pid, { role: "assistant", text: reply });
    if (retry) await noteSession(pid, { state: {} });
    void analyze(pid, correctedDeckId ? void 0 : reply, retry || null);
    return true;
  }
  void loadProposalDeck(pid, { segs, attached, customer, title, reply, requirementsCreate: requirements_create });
  return true;
}
async function correctDeckFile(pid, result, extraSegs) {
  const { deck, pending, msgs } = getProposal(pid).chat;
  const files = deck?.files || (deck?.blob ? [{ id: deck.blob, name: deck.name }] : []);
  const attached = await readablePendingFiles(pid, { ...pending, files });
  if (!attached.length) {
    if (getProposal(pid)?.chat?.pending?.kind === "deck_use") await noteSession(pid, { state: { pending: serverPending(pending) } });
    return;
  }
  const original = deck.segs || msgs.findLast((m) => m.role === "user" && m.files?.some((f) => f.name === deck.name))?.segs || [];
  const segs = result.branch?.route === "rule" ? original : joinSegs(original, extraSegs);
  texts.delete(pid);
  restores.get(deck.id)?.ctrl.abort();
  dismissNotification(deckNotice(deck.id));
  await takeFile(pid, "requirements", result, { attached, segs, correctedDeckId: deck.id });
}
export async function retryRequirementFile(pid, errorId) {
  const p = getProposal(pid);
  const pending = p?.chat?.pending;
  const last = p?.chat?.msgs.at(-1);
  if (!pending || pending.kind !== "requirements_use" || !pending.files?.length || last?.id !== errorId || !last.error || runs.get(pid)) return false;
  const request = [...p.chat.msgs].reverse().find((m) => m.role === "user");
  if (!pending.retryOnly && request?.segs?.length) {
    update(pid, (d) => {
      d.chat.pending.segs = joinSegs(d.chat.pending.segs || [], request.segs);
      d.chat.pending.retryOnly = true;
    }, { touch: false });
  }
  update(pid, (d) => {
    const message = d.chat?.msgs.find((m) => m.id === errorId);
    if (message) {
      delete message.error;
      message.retrying = true;
    }
  }, { touch: false });
  setRun(pid, { busy: "reading", note: "", ctrl: null });
  try {
    const retried = await takeFile(pid, "requirements", { reply: "요구사항을 분석하는 중", customer: pending.customer, title: pending.title }, void 0, [], errorId);
    if (!retried) throw new Error("요구사항을 다시 분석하지 못했어요.");
    return true;
  } catch (error) {
    update(pid, (d) => {
      const message = d.chat.msgs.find((m) => m.id === errorId);
      if (message) {
        delete message.retrying;
        message.error = chatErrorText(error);
        message.retry = "requirement-file";
      }
    }, { touch: false });
    return false;
  } finally {
    const run = runs.get(pid);
    if (run && !KEEP.has(run.busy)) setRun(pid, null);
  }
}

// ---------------------------------------------------------------- 제안서: 읽는다 → (백그라운드) 우리 레이아웃으로 복원한다 → 어떻게 쓸지
const texts = new Map();    // pid → { slides, source: { file, id }, segs } — 읽은 제안서의 장마다 글(이 탭)
const restores = new Map(); // 복원본 id → Promise<deck> — 도는 복원(이 탭)
const deckNotice = (id) => 'deck-restore-' + id;
/** 복원을 백그라운드로 시작한다 — 진행은 화면 위의 알림 한 줄로, 끝난 상태만 제안서 기록에 남긴다. 복원본은 서버에 데이터로만 보관된다 */
function startRestore(pid, deckId, file) {
  if (restores.has(deckId)) return restores.get(deckId).job;
  const ctrl = new AbortController();
  const mark = (restore) => update(pid, (d) => { if (d.chat && d.chat.deck && d.chat.deck.id === deckId) d.chat.deck.restore = restore; }, { touch: false });
  let last = 0;
  const job = (async () => {
    const deck = getProposal(pid)?.chat?.deck;
    if (deck?.restore?.status === "idle") mark({ status: "running", done: 0, total: deck.slides });
    return restoreDeck(file, { id: deckId, signal: ctrl.signal, onProgress: ({ phase, n, total }) => {
      if (ctrl.signal.aborted) return;
      const now = Date.now();
      if (now - last < 300 && n < total) return;
      last = now;
      const what = phase === "slide" ? "장" : phase === "image" ? "그림" : "저장";
      notify("제안서를 우리 레이아웃으로 복원하는 중" + (total ? ` · ${what} ${n}/${total}` : ""), "progress", { id: deckNotice(deckId), duration: 0, source: "deck-restore" });
    } });
  })().then(({ deck, saved }) => {
    mark({ status: "done", done: deck.slides.length, total: deck.slides.length, where: saved.where, ...saved.failed ? { imagesFailed: saved.failed } : {}, ...deck.warnings.length ? { warnings: deck.warnings.length } : {} });
    return deck;
  });
  job.catch((error) => {
    restores.delete(deckId);
    if (!ctrl.signal.aborted) mark({ status: "error", error: error.message || "제안서를 복원하지 못했어요." });
  }).finally(() => {
    dismissNotification(deckNotice(deckId));
    emit();
  });
  restores.set(deckId, { job, ctrl });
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
  if (restores.has(deck.id)) return restores.get(deck.id).job;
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
  const value = { slides: read.slides, source: { file, id: p.chat.deck.blob || null }, segs: p.chat.deck.segs || [] };
  texts.set(pid, value);
  return value;
}
/**
 * 제안서를 읽는다(장마다의 글) → 복원을 백그라운드로 시작한다 → 어떻게 쓸지: 앞에서 이미 말했으면 그대로 진행하고, 아니면 묻는다
 * (서버가 세션의 대화를 보고 가린다 — event 'deck_loaded').
 */
async function loadProposalDeck(pid, { segs, attached, customer, title, reply, requirementsCreate }) {
  const source = attached.find((a) => canRestore(a.file) && !a.facts.unread);
  if (!source) {
    fail(pid, "제안서 파일(PPTX · PPT · PDF)을 읽지 못했어요.");
    return;
  }
  setRun(pid, { busy: "deck", note: reply || "제안서를 읽는 중", reply, ctrl: null });
  try {
    const read = await readDeck(source.file, { doc: source.doc, onStep: (note) => setRun(pid, { note }) });
    const want = segRefs(segs || []).filter((r) => r.startsWith("product:")).map((r) => r.slice(8)).filter((id) => P[id]);
    const deckId = newDeckId(), restoreInBackground = fileKind(source.file.name) === "pptx";
    update(pid, (d) => {
      if (!d.chat) return;
      d.chat.deck = { id: deckId, name: source.file.name, slides: read.slides.length, blob: source.id || null, files: attached.map(heldFileInfo), segs, customer, title: title || source.file.name.replace(/\.[^.]+$/, "").trim(), restore: { status: restoreInBackground ? "running" : "idle", done: 0, total: read.slides.length }, ...requirementsCreate ? { requirementsCreate: true } : {}, ...want.length ? { want } : {} };
    });
    texts.set(pid, { slides: read.slides, source: { file: source.file, id: source.id || null }, segs: tidySegs(segs || []) });
    if (restoreInBackground) void startRestore(pid, deckId, source.file);
    let shows = false;
    const body = turnBody(getProposal(pid), "", [], []);
    body.context.deck.upload_request = messageText({ segs }, refLabel);
    const result = await askTurn(pid, { ...body, event: "deck_loaded" }, { onAction: (route) => {
      shows = ["use_deck", "use_content"].includes(route.action);
    }, onText: (reply2) => {
      if (shows) setRunReply(pid, reply2);
    } });
    setRun(pid, null);
    if (result.action === "others" && result.pending?.kind === "deck_use") {
      update(pid, (d) => {
        if (d.chat?.deck?.id === deckId) d.chat.pending = { kind: "deck_use" };
      }, { touch: false });
    }
    await perform(pid, resolveAction(result), { reply: result.reply, customer: result.customer, title: result.title });
  } catch (error) {
    fail(pid, error);
  } finally {
    const run = runs.get(pid);
    if (run && run.busy === "deck") setRun(pid, null);
  }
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
  setRun(pid, { busy: "analysis", note: reply || "제안서의 내용을 정리하는 중", reply, ctrl: null });
  try {
    const read = await deckText(pid, (note) => setRun(pid, { note }));
    setRun(pid, { note: "제안서의 내용을 정리하는 중" });
    const rows = await requestDeckKnowledge(knowledgeRequest(read.slides));
    const p = getProposal(pid);
    const kb = buildKnowledge(rows, read.slides, { name: p.chat.deck.name });
    if (!knowledgeFacts(kb)) throw new Error("제안서에서 참고할 내용을 찾지 못했어요.");
    update(pid, (d) => {
      if (!d.chat) return;
      delete d.chat.pending;
      Object.assign(d.chat.deck, { use: "content", kb });
    }, { touch: false });
    await commitBrief(pid, { segs: read.segs, customer: p.chat.deck.customer, title: p.chat.deck.title, sources: [deckSource(getProposal(pid), knowledgeBlocks(kb), `제안서 ${read.slides.length}장 → 지식 ${knowledgeFacts(kb)}건`)] });
    setRun(pid, null);
    void analyze(pid);
    return true;
  } catch (error) {
    setRun(pid, null);
    fail(pid, error);
    return false;
  }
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
  setRun(pid, { busy: "restore", note: reply, reply, flow: null });
  composeAnswer(pid, { kind: "restore", at: Date.now() }, (chat) => {
    delete chat.pending;
    if (chat.deck) chat.deck.use = "deck";
  });
  try {
    const read = await deckText(pid, (note) => setRun(pid, { note }));
    const planned = await planDeck(read.slides);
    await loadTocContent();
    const grouping = groupRestored(read.slides, planned.rows, planned.parts.map((x) => x.key));
    const groups = grouping.groups.map((g, i) => ({ ...g, id: uid("s"), i, type: TOCS[g.key] && TOCS[g.key].type || "free", name: TOCS[g.key] ? partLabel(g.key) : "제안 내용" }));
    setRun(pid, { flow: groups.map((g) => ({ id: g.id, type: g.type, name: g.name, state: "running", previews: g.slides.map((n) => ({ n })) })) });
    const deck = await restoredDeck(pid);
    const partOf = Object.fromEntries(groups.flatMap((g) => g.slides.map((n) => [n, g.type])));
    await registerDeck(deck, { cover: grouping.cover, partOf });
    const p = getProposal(pid);
    const { pairs, swaps } = deckSwaps(deck, (p.chat.deck.want || []).filter((id) => P[id]));
    const now = Date.now();
    const byN = new Map(deck.slides.map((s) => [s.n, s]));
    const sheet = (n) => {
      const s = byN.get(n);
      return s ? { uid: uid("l"), f: s.f, status: "done", ov: { t: swappedCells(s.html, pairs), img: {} }, adaptation: { version: LAYOUT_CONTEXT_VERSION, origin: "restore", phase: "ready", checkedAt: now } } : null;
    };
    const parts = groups.map((g) => ({ id: g.id, type: g.type, name: g.name, items: [], form: "list", text: "", goal: "", done: true, layouts: g.slides.map(sheet).filter(Boolean), agent: { source: "restore", toc: TOCS[g.key] ? g.key : null, deck: deck.id } })).filter((part) => part.layouts.length);
    const cover = grouping.cover != null ? sheet(grouping.cover) : null;
    if (cover) parts.unshift({ id: uid("s"), type: "cover", name: "표지", items: ["표지"], form: "list", text: "", deck: true, done: true, layouts: [cover] });
    if (!parts.some((part) => !part.deck)) throw new Error("복원한 장이 없어요.");
    const plan = groupPlan(planned.rows, read.slides, planned.parts.map((x) => x.key));
    const source = deckSource(p, deckBlocks(plan, read.slides, (key) => partLabel(key)), `제안서 ${read.slides.length}장 · 레이아웃을 그대로 활용`);
    await commitBrief(pid, { segs: read.segs, customer: p.chat.deck.customer, title: p.chat.deck.title, sources: [source], keepStage: true });
    const saved = update(pid, (d) => {
      d.parts = parts;
      d.stage = "story";
      delete d.layoutPlan;
      delete d.sampleUse;
      delete d.scenario;
      if (d.chat && d.chat.deck) Object.assign(d.chat.deck, { cover: grouping.cover, ...swaps.length ? { swaps } : {} });
      if (swaps.length) {
        const gone = new Map(swaps.map((w) => [w.from, w.to]));
        d.ctx.products = [...new Set((d.ctx.products || []).map((id) => gone.get(id) || id))];
      }
    });
    if (!saved) throw new Error("제안서를 저장하지 못했어요. 로그인 상태를 확인해 주세요.");
    setRun(pid, null);
    finishCompose(pid);
    return true;
  } catch (error) {
    notStarted(pid, error);
    update(pid, (d) => {
      if (d.chat && d.chat.deck && d.chat.deck.id) d.chat.pending = { kind: "deck_use" };
    }, { touch: false });
    await noteSession(pid, { state: { pending: { kind: "deck_use" } } });
    return false;
  } finally {
    setRun(pid, null);
  }
}

// ---------------------------------------------------------------- DSS 추천 질문
/** 맞는 샘플 사례를 먼저 찾고, 그 사례가 쓴 제품 · 솔루션 가운데서 골라 답한다(services/proposal-chat/recommend.js). 제안서는 바꾸지 않는다 */
async function recommend(pid, text, segs, result, signal) {
  if (runs.get(pid) && runs.get(pid).busy === 'recommend') return false;
  setRun(pid, { busy: "recommend", note: "", ctrl: signal ? runs.get(pid)?.ctrl : null });
  try {
    try {
      await loadTocContent();
    } catch {
    }
    const out = await recommendDss(text, { tagged: segRefs(segs), p: getProposal(pid), query: result?.recommend_query, kind: result?.recommend_kind, session: result?.session, signal });
    const reply = out.reply || "요청에 맞는 제품 · 솔루션을 찾지 못했어요.";
    const picks = out.picks.map(({ ref, why }) => refLabel(ref) + " (" + why + ")");
    await noteSession(pid, { items: [{ role: "assistant", content: [reply, picks.length ? "추천: " + picks.join(", ") : ""].filter(Boolean).join("\n") }] });
    push(pid, { role: "assistant", text: reply, card: { type: "recommend", picks: out.picks } });
    return true;
  } catch (error) {
    if (!signal?.aborted) fail(pid, error);
    return false;
  } finally {
    const run = runs.get(pid);
    if (run && run.busy === "recommend") setRun(pid, null);
  }
}

// ---------------------------------------------------------------- 카드의 버튼
/** 샘플 사례 답의 「활용하지 않기」 — 샘플 없이 바로 구성(예전 기록의 옮긴 구성이 있으면 그 구성).
 *  고른 것은 그 버튼에 표시된다 — 따로 말이나 답 글을 놓지 않고 구성 답(목차 흐름)만 이어진다(사용자 지시 2026-11-27) */
export function chooseCompose(pid) {
  const p = getProposal(pid);
  if (!canChooseCompose(p)) return false;
  void composeBasic(pid, { deck: !!(p.chat.deck && p.chat.deck.base) });
  return true;
}
export function canChooseCompose(p, run = chatRun(p?.id)) {
  return !!p && liveStage(p) === "ready" && !p.chat.improvement && (!run || run.busy === "sample-search" || run.busy === "analysis" && run.phase === "samples");
}
/** 지금 보여 주는 샘플 가운데 고른 것(id) — 없으면 null. 고르기는 샘플 미리 보기의 「선택」(pickSample) */
export function pickedSample(p) {
  const pick = p && p.chat && p.chat.samples && p.chat.samples.pick;
  return pick && shownSamples(p).some((x) => x.id === pick) ? pick : null;
}
export function toggleSample(pid, sid) {
  const p = getProposal(pid);
  if (!p?.chat || runs.has(pid) || p.chat.improvement || liveStage(p) !== "ready" || !shownSamples(p).some((x) => x.id === sid)) return false;
  return update(pid, (d) => {
    if (d.chat.samples.pick === sid) delete d.chat.samples.pick;
    else d.chat.samples.pick = sid;
  }, { touch: false });
}
/** 샘플 사례 답의 「선택한 샘플 활용하기」 — 고른 샘플 버티컬 시나리오를 활용. 고른 것은 그 버튼과 샘플에 표시된다(따로 말 · 답 글 없음) */
export function chooseSample(pid, { sid, review, unused, addedRefs }) {
  const p = getProposal(pid);
  if (!p || runs.get(pid) || p.chat.improvement || liveStage(p) !== "ready" || pickedSample(p) !== sid) return false;
  const s = shownSamples(p).find((item) => item.id === sid)?.s;
  if (!s || JSON.stringify(sampleDssReview(p, s)) !== JSON.stringify(review)) return false;
  void useSample(pid, s, review, { unused, addedRefs });
  return true;
}
/** others 답의 「기능 요청하기」를 보냈다 — 그 버튼에 표시한다 */
export function markRequested(pid, mid) {
  update(pid, (d) => {
    const card = d.chat?.msgs.find((m) => m.id === mid)?.card;
    if (["guide", "others"].includes(card?.type)) card.sent = true;
  }, { touch: false });
}
