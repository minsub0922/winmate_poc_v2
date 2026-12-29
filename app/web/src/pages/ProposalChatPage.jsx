// 대화형 제안서 화면 — 새 제안서 시작에서 「대화」를 고른 제안서(p.mode 'chat')의 화면.
//   대화는 쉽고 간편해야 한다(사용자 지시 2026-11-26): 한 번에 한 가지 — 답이 이어지는 동안과 구성하는 동안에는 입력을 받지 않고,
//   만든 장표와 Storyboard 는 팝업으로만 본다(화면 위쪽의 보기 전환은 없다 — components/proposal-deck.jsx).
//   위: 제안서 이름 · 작업 상태  ·  가운데: 대화  ·  아래: 입력칸(@태그 · 파일 첨부).
//   답(메시지의 card.type) — 내용은 저장된 글이 아니라 제안서의 지금 상태에서 그린다:
//     examples     시작 인사 아래의 추천 질문 — followup 질문 세 개(요구사항 · RFP · 기존 제안서), 질문마다 채팅 버블(테두리 — 답 버블보다 덜 도드라지는 색).
//                  누르면 입력칸에 들어간다(@태그는 태그째 · 파일 질문은 파일 고르기도 연다)
//     file-confirm 파일을 첨부했을 때 — 요구서인지 제안서인지 확인받는다: 「예」 버튼 하나(아니면 입력한다). 누른 「예」는 그 버튼에 표시된다
//     deck-use     올린 제안서를 다 읽은 뒤 「어떻게 활용할까요?」 — 두 가지 답을 followup 질문으로 보여 준다(누르면 입력칸에 들어간다)
//     recommend    DSS 추천 질문의 답 — 고른 제품 · 솔루션을 @태그 + 이유 한 줄씩, 그 아래 맞는 샘플 사례의 첫 장(최대 2개 — 누르면 미리 보기)
//     others       지원하지 않는 말 — 정해진 문장 아래 「기능 요청하기」(「사용자님의 목소리」 창을 그 말로 채워 연다)
//     file-intent  예전 기록의 파일 의도 카드 — 파일 이름만 보여 준다
//     summary      요약(이름표 없이 글만) — 첨부한 파일이 있으면 「상세」(읽은 내용 · 원본 파일 팝업)   ┐ 내용을 받은 뒤 하나씩 따로 이어지는 답
//     dss          「DSS 결과입니다.」 + 제품 · 솔루션 · 서비스 타일(사진 위에 이름) + 「+」(팝업에서 바꾼다) │ (services/proposal-chat/engine.js analyze)
//     samples      「활용할 만한 샘플입니다.」 + 샘플의 첫 장 2개(이름 없음 — 누르면 미리 보기, 거기서 「선택」)   ┘
//                  + 「선택한 샘플 활용하기」(고른 뒤 켜진다) · 「활용하지 않기」 — 누르면 그 버튼(과 활용하는 샘플)에 고른 표시가 남는다(따로 말 · 답 글을 놓지 않는다)
//     compose      목차 흐름만(Storyboard 와 같은 버블로 진행을 보여 준다). 구성이 끝난 버블을 누르면 그 자리에 그 목차의 장이 뜬다
//     deck         구성이 끝난 뒤 「장표 보기」 버튼만 — 누르면 장표 팝업(PPT 슬라이드 | Storyboard)
// 일은 services/proposal-chat/engine.js 가 한다(이 화면은 그리기와 입력만).
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cloneProposal, getProposal, update } from "../repositories/proposals.js";
import { newerWebEntry, reloadWebEntry } from "../platform/web-build.js";
import { useJobsState } from '../repositories/jobs.js';
import { Icon, Modal, partHue, toast } from "../components/common.jsx";
import { ListTooltip } from "../components/layout-review-indicator.jsx";
import { AttachmentCard } from "../components/attachment-card.jsx";
import { ProposalPrompt, promptLength, usePromptAttachments } from "../components/proposal-prompt.jsx";
import { LockTip } from "../components/lock-tip.jsx";
import { removeRef } from "../components/requirements.jsx";
import { RequirementSummaryDetails } from "../components/requirement-summary.jsx";
import { PartSheetsPopover, ProposalDeckPopup, partSheets, partSheetsPending } from "../components/proposal-deck.jsx";
import { MatchExplorer } from '../components/ctxexplorer.jsx';
import { SimIcon } from '../components/sim-icon.jsx';
import { StatusSlot } from '../components/feedback-popup.jsx';
import { MentionInline, tagMeta } from "../components/tagcard.jsx";
import { DssChip } from "../components/match-area.jsx";
import { useDetailPeek } from '../components/reference-detail.jsx';
import { PartBubble } from '../components/part-bubble.jsx';
import { PartDssImpact } from "../components/layout-dss-impact.jsx";
import { FitSlide } from '../domain/slides/Slide.jsx';
import { recoverComposedSlides } from "../services/compose-recovery.js";
import { P, storyParts, refInfo, ACTIVE_PRODUCTS, SOLUTIONS } from "../services/catalog.js";
import { inferIndustry, reqText } from '../services/search.js';
import { slidesOfScenario } from '../domain/templates/scenarios.js';
import { ovOf } from '../domain/templates/scenario_storyboard.js';
import { TOCS, loadTocContent } from '../domain/templates/toc_templates.js';
import { partKey, partLabel } from '../domain/templates/part_catalog.js';
import { partLook } from '../domain/templates/part_colors.js';
import { lookStyle } from '../domain/templates/part_looks.js';
import { savedRequirementSummary, requirementSourceKey } from '../domain/proposals/requirement-summary.js';
import { extractNotice, resumeDssFamilyMatches, useExtractBusy } from "../services/match-extract.js";
import { partStatus, retryParts, partComposeText, layoutComposeText, layoutPlanFailed, recoverEmptySpatialPart, retryComposedLayout, layoutRetryRunning } from "../services/layout-compose.js";
import { COMPOSE_DONE_TEXT, composePhaseText } from "../domain/proposals/compose-progress.js";
import { completedComposePartStatus } from "../domain/slides/layout-review.js";
import { dssOf, dssRefs } from "../services/dss.js";
import { exampleRefs, messageId, messageText, SAMPLE_COUNT } from "../domain/proposals/chat.js";
import { REPLY_FADE_MS, ReplyDetails, useReplyPresentation, useResultReply } from "./proposal-chat-replies.jsx";
import { useChatLogic, loadChatLogic, checkChatLogic, requestText } from '../services/proposal-chat/logic.js';
import { sendTurn, stopChat, chatRun, useChatRun, liveStage, composeRunning, canEditChatDss, retryAnalysis, retryRequirementFile, confirmFile, markRequested, canChooseCompose, chooseCompose, chooseSample, toggleSample, pickedSample, finishCompose, resumeChat, restoreRequirementsReply, selectLayoutComposition } from "../services/proposal-chat/engine.js";
import { industryOf, shownSamples, findSamples, samplesSearching } from "../services/proposal-chat/samples.js";
import { sampleDssReview } from "../services/proposal-chat/sample-adapt.js";
import { ScenarioStoryboard } from './ScenariosPage.jsx';
import { SC } from '../domain/templates/scenarios.js';
import { openCustomerVoice } from '../components/customer-voice.jsx';
import { SourceDetailPopup } from '../components/requirement-source.jsx';
import { ensureProposalDecks } from '../repositories/chat-decks.js';
import { ChatSharing } from "../components/storyboard-sharing.jsx";
import { inspecting } from "../api/inspect.js";
import '../styles/layout-compose.css';
const LOGIC_CHECK_MS = 2000;   // 열려 있는 대화가 관리자의 채팅 로직이 바뀌었는지 되묻는 간격
const BUILD_CHECK_MS = 15e3;
const FOLLOW_UP_DELAY_MS = 500;
const FOLLOW_UP_INTERVAL_MS = 160;

// ---------------------------------------------------------------- 답: 추천 질문
// 태그한 항목이 지금 고를 수 있는 것일 때만 보여 준다(판매 종료 · 관리자가 끈 제품 · 솔루션을 권하지 않는다)
const pickable = (ref) => { const [type, id] = String(ref).split(':'); return !!refInfo(ref) && (type === 'product' ? ACTIVE_PRODUCTS.some((x) => x.id === id) : type === 'solution' ? SOLUTIONS.some((x) => x.id === id) : true); };
const FollowIcon = () => <svg className="pc-follow-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5v7a3 3 0 0 0 3 3h11M15 11l4 4-4 4" /></svg>;
function FollowQuestion({ children, ...props }) {
  return <button type="button" className="pc-follow-q" {...props}>
    {props["aria-pressed"] ? <Icon className="pc-follow-ic" name="check" size={17} stroke={2.6} /> : <FollowIcon />}
    <span>{children}</span>
  </button>;
}
/** followup 질문 — 질문만 있는 버블(이름표나 설명 없음). 질문마다 테두리가 있는 채팅 버블이다. 누르면 그 질문(e)을 넘긴다. list: [{ kind, text, segs? }] */
function FollowList({ list, label, onPick, disabled, reveal, onReveal }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!reveal || shown >= list.length) return;
    const timer = setTimeout(() => setShown(shown + 1), shown === 0 ? FOLLOW_UP_DELAY_MS : FOLLOW_UP_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [reveal, shown, list.length]);
  useLayoutEffect(() => {
    if (reveal && shown) onReveal();
  }, [reveal, shown, onReveal]);
  const visible = reveal ? list.slice(0, shown) : list;
  if (!visible.length) return null;
  return <ul className={reveal ? "pc-follow pc-follow-reveal" : "pc-follow"} aria-label={label}>
    {visible.map((e) => <li key={e.kind}>
      <FollowQuestion data-example={e.kind} data-example-tags={exampleRefs(e).length || void 0} disabled={disabled} onClick={() => onPick(e)}>
        {e.segs ? e.segs.map((x, i) => x.ref ? <MentionInline key={i} r={x.ref} /> : <React.Fragment key={i}>{x.t}</React.Fragment>) : e.text}
      </FollowQuestion>
    </li>)}
  </ul>;
}
/** 시작 인사 아래의 추천 질문 */
function FollowUps(props) {
  const examples = useChatLogic().examples;   // 관리자 「채팅 로직 관리」의 추천 질문
  const list = useMemo(() => examples.filter((e) => exampleRefs(e).every(pickable)), [examples]);
  return <FollowList list={list} label="추천 질문" {...props} />;
}

// ---------------------------------------------------------------- 답: 파일 의도
function FileChips({ files }) {
  return (
    <ul className="pc-files" aria-label="첨부한 파일">
      {files.map((f, i) => <li key={f.name + i} className={'pc-file' + (f.unread ? ' bad' : '')} title={f.unread ? '본문을 읽지 못한 파일' : f.name}><Icon name="file" size={13} /><span>{f.name}</span></li>)}
    </ul>
  );
}
/** 예전 기록의 파일 의도 카드 — 고르던 버튼은 없어졌다(지금은 파일 종류를 확인받는다). 파일 이름만 보여 준다 */
function FileIntentCard({ card }) {
  return <div className="pc-card pc-intent" aria-label="첨부한 파일"><FileChips files={card.files || []} /></div>;
}
/** 고른 것이 남는 버튼 — 고른 뒤에는 체크와 옅은 강조 바탕이 남고(글을 덧붙이지 않는다), 고르지 않은 버튼은 흐려진다 */
function ChoiceButton({ on, done, primary, disabled, children, ...rest }) {
  return (
    <button type="button" className={'btn pc-go' + (on ? ' on' : primary && !done ? ' btn-primary' : '')} disabled={!!done || disabled} aria-pressed={done ? !!on : undefined} {...rest}>
      {on && <Icon name="check" size={15} stroke={2.6} />}{children}
    </button>
  );
}
/** 첨부한 파일이 요구서 | 제안서가 맞는지 — 「예」 하나만 있다(아니면 입력한다). 답한 뒤에는 「예」를 눌렀으면 그 버튼에 표시되고, 말로 바로잡았으면 흐려진다 */
function FileConfirm({ p, pending, busy, animate, onConfirm }) {
  const logic = useChatLogic();
  const kind = logic.fileNames[pending.file_kind];
  const legacy = p.chat.msgs.findLast((m) => m.card?.type === "file-confirm" && m.card.kind === pending.file_kind && !m.card.answer);
  const question = pending.reply || legacy?.text || `첨부한 파일이 ${kind}가 맞나요?`;
  const reply = useReplyPresentation(question, { animate });
  return <section className="pc-confirm" role="dialog" aria-label={question} data-file-kind={pending.file_kind}>
    <p id="pc-file-question">{reply.content}</p>
    <ChoiceButton primary disabled={busy || reply.revealing} data-file-yes="" onClick={onConfirm}>{logic.yes}</ChoiceButton>
  </section>;
}
function OthersActions({ p, m }) {
  const { others, availableTasks } = useChatLogic();
  const { card } = m;
  const ask = () => {
    const previous = p.chat.msgs.slice(0, p.chat.msgs.findIndex((message) => message.id === m.id)).findLast((message) => message.role === "user");
    const text = card.ask ?? messageText(previous, (ref) => refInfo(ref)?.label || ref).slice(0, 600);
    openCustomerVoice({ kind: "feature_request", text: requestText(text), onSent: () => markRequested(p.id, m.id) });
  };
  return <div className="pc-others-actions">
    {(others.button || card.intent || card.sent) && <ChoiceButton on={!!card.sent} done={!!card.sent} data-feature-request="" onClick={ask}>
      {!card.sent && <Icon name="chat" size={15} />}
      {others.label}
    </ChoiceButton>}
    {!card.intent && availableTasks.length > 0 && <ListTooltip label="가능한 작업" items={availableTasks} className="btn btn-icon pc-others-help" tooltipClassName="layout-review-tooltip pc-others-tooltip" data-chat-help="">
      <Icon name="notice" size={17} stroke={2.5} />
    </ListTooltip>}
  </div>;
}
/** DSS 추천 질문의 답 — 고른 것마다 @태그 + 이 질문에 맞는 이유, 그 아래 맞는 샘플 사례의 첫 장(누르면 미리 보기 — 보기만 한다) */
function RecommendReply({ card, peek, onPreview, animate, reply }) {
  const picks = (card.picks || []).filter((x) => tagMeta(x.ref));
  const samples = (card.samples || []).map((id) => SC[id]).filter(Boolean).slice(0, 2);
  if (!picks.length && !samples.length) return null;
  return <ReplyDetails reply={reply} animate={animate}>
    {picks.length > 0 && <ul className="pc-b pc-picks" aria-label="추천하는 제품 · 솔루션">
      {picks.map((x) => <li key={x.ref} data-pick={x.ref}><MentionInline r={x.ref} peek={peek} /><span>{x.why}</span></li>)}
    </ul>}
    {samples.length > 0 && <div className="pc-sample-list" aria-label="맞는 샘플 사례">
      {samples.map((s) => <SampleCard key={s.id} item={{ s }} picked={false} onPreview={(sc) => onPreview(sc, false)} />)}
    </div>}
  </ReplyDetails>;
}

// ---------------------------------------------------------------- 답: 요약 (이름표 없이 글만)
function useTocReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; loadTocContent().then(() => on && setReady(true), () => {}); return () => { on = false; }; }, []);
  return ready;
}
function SummaryReply({ p, busy, onDetail, animate, onReveal }) {
  useTocReady();
  const result = savedRequirementSummary(p), state = p.requirementSummary;
  const error = state && state.status === 'error' && state.sourceKey === requirementSourceKey(p) ? state.error || '요약을 만들지 못했어요.' : '';
  const reply = useResultReply(result?.summary.overview.text, animate, onReveal);
  // 요약을 아직 읽지 못했다(다른 기기에서 막 열었거나 다시 만드는 중) — 빈 줄 대신 자리만 보여 준다
  if (!result && !error) return <div className="pc-b pc-summary wait" aria-busy="true" aria-label="요약을 불러오는 중"><i className="shimmer" /><i className="shimmer" /></div>;
  const ind = industryOf(p);
  const deck = p.chat.deck && p.chat.deck.base ? p.chat.deck : null;
  const industry = ind.verticalName || ind.name;
  const files = p.req.files || []; // 첨부한 파일(요구서 · 올린 제안서) — 「상세」에서 읽은 내용과 원본을 본다
  const hasMeta = p.customer || industry || deck || files.length > 0;
  return <div className="pc-b pc-summary" aria-label="요구사항 요약" data-reply-streaming={reply.revealing ? "" : void 0}>
    {result && <p className="pc-overview">{reply.content}</p>}
    {result && <ReplyDetails reply={reply} animate={animate}>
      <RequirementSummaryDetails result={result} />
      {hasMeta && <div className="pc-meta" aria-label="고객사 · 업종">
        {p.customer && <span className="pc-chip"><em>고객사</em>{p.customer}</span>}
        {industry && <span className="pc-chip" data-industry={ind.vertical || ""}><em>업종</em>{industry}</span>}
        {deck && <span className="pc-chip" title={deck.name}>
          <em>옮긴 제안서</em>
          {`목차 ${deck.parts.length}개 · ${deck.slides - deck.skipped - (deck.over || 0)}장`}
        </span>}
        {files.length > 0 && <button type="button" className="pc-chip pc-detail" data-source-detail="" onClick={onDetail} title="읽은 내용과 원본 파일 보기">
          <Icon name="doc" size={13} />상세</button>}
      </div>}
    </ReplyDetails>}
    {error && <p className="pc-error" role="alert">
      <Icon name="alert" size={13} />
      {error}
      <button type="button" className="btn btn-sm" disabled={busy} onClick={() => retryAnalysis(p.id)}>
        <Icon name="refresh" size={13} />다시 시도</button>
    </p>}
  </div>;
}
const confirmDssRemoval = (name) => ({ title: "DSS 항목을 삭제할까요?", message: "이 제안서의 DSS에서 ‘" + name + "’ 항목을 삭제합니다." });
function DssReply({ p, peek, canEdit, onEdit, readOnly, busy, animate, onReveal }) {
  const d = dssOf(p);
  const refs = dssRefs(d);
  const matching = useExtractBusy(p.id);
  const notice = extractNotice(p);
  const editable = !readOnly && (canEdit || liveStage(p) === "ready");
  const title = refs.length ? "DSS 결과입니다." : notice || matching ? "" : "요구사항에서 찾은 제품 · 솔루션이 없어요.";
  const reply = useResultReply(title, animate, onReveal);
  const remove = (ref) => {
    const current = getProposal(p.id);
    if (canEditChatDss(current)) removeRef(p.id, ref);
  };
  return <>
    {title && <div className="pc-b" data-dss-text="" data-reply-streaming={reply.revealing ? "" : void 0}>{reply.content}</div>}
    {(refs.length > 0 || editable) && <ReplyDetails reply={reply} animate={animate}>
      <div className="dss-chips pc-items" aria-label="제품 · 솔루션 · 서비스">
        {refs.map((r) => <DssChip key={r} r={r} peek={peek} onRemove={editable ? remove : void 0} removeDisabled={!canEdit} confirmRemoval={confirmDssRemoval} />)}
        {editable && <button type="button" className="dss-empty pc-dss-add" data-dss-edit="" disabled={!canEdit} onClick={onEdit} aria-label="제품 · 솔루션 · 서비스 추가" title="제품 · 솔루션 · 서비스 추가">
          <Icon name="plus" size={12} stroke={2.4} />
        </button>}
      </div>
    </ReplyDetails>}
    {notice && <p className="pc-error" role="alert">
      <Icon name="alert" size={13} />
      {notice.text}
      {editable && liveStage(p) === "ready" && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => retryAnalysis(p.id)}>
        <Icon name="refresh" size={13} />다시 시도</button>}
    </p>}
  </>;
}
/** DSS 바꾸기 팝업 — Storyboard 매칭 팝업과 같은 탐색기(누르는 즉시 연결 · 다시 누르면 해제). 닫으면 위의 DSS 답이 바뀐 대로 보인다 */
function DssPopup({ p, onClose, draftDss }) {
  const ind = p.ind || inferIndustry(reqText(p));
  return <Modal size="xwide ex-modal pc-dss-modal" bodyClass="mbody ex-mbody pc-dss-body" title={draftDss ? "DSS 추가" : "제품 · 솔루션 · 서비스"} onClose={onClose} footer={<>
      <span className="sp" />
      <button className="btn btn-primary" data-dss-done="" onClick={onClose}><Icon name="check" size={15} stroke={2.4} />확인</button>
    </>}>
    <MatchExplorer p={p} ind={ind} dssAddOnly draftDss={draftDss} />
  </Modal>;
}

// ---------------------------------------------------------------- 답: 활용할 만한 샘플 (첫 장만 — 이름 없음. 누르면 미리 보기, 거기서 「선택」)
function SampleCard({ item, picked, onPreview, onPick, disabled }) {
  const { s } = item;
  const first = useMemo(() => slidesOfScenario(s)[0], [s.id]);
  return <div className="pc-sample-card">
    <button type="button" className={"pc-sample" + (picked ? " on" : "")} data-sample={s.id} aria-label={s.title + " 미리 보기"} onClick={(event) => {
    if (event.detail > 0) event.currentTarget.blur();
    onPreview(s);
  }}>
      <span className="pc-sample-th">{first && <FitSlide f={first.f} ov={ovOf(s.id, 0, first.f)} lazy />}</span>
      {picked && !onPick && <span className="pc-sample-ck" aria-hidden="true"><Icon name="check" size={15} stroke={3} /></span>}
    </button>
    {onPick && <button type="button" className={"btn btn-lg pc-sample-pick" + (picked ? " btn-primary" : "")} disabled={disabled} aria-label={s.title + " 선택"} aria-pressed={picked} title={picked ? "선택 해제" : "선택하기"} onClick={onPick}>
      <Icon name="check" size={20} stroke={2.6} />
    </button>}
  </div>;
}
function stateIntent(p, intent, label, sampleId) {
  return sendTurn(p.id, [{ t: label }], [], { intent, sampleId });
}
function SamplesReply({ p, card, busy, run, historical, searching = false, onPreview, onUse, animate, onReveal }) {
  useTocReady();
  const key = requirementSourceKey(p);
  const samples = searching ? null : card.sampleSet || p.chat.samples;
  const list = shownSamples(p, samples);
  const pending = searching || !historical && samples?.key === key && samples.status === "pending" && samplesSearching(p.id);
  const reply = useResultReply(pending ? "" : card.reply || (list.length ? "활용할 만한 샘플입니다." : "활용할 만한 샘플을 찾지 못했어요."), animate, onReveal);
  const stage = liveStage(p);
  const canPick = stage === "ready" && !historical;
  const canAct = canPick && !busy;
  const canCompose = canPick && canChooseCompose(p, run) && (!busy || searching || run?.busy === "analysis");
  // 구성을 시작한 뒤(구성 중 · 끝남)에는 그때 고른 길을 버튼과 샘플에 표시한다 — 고른 것을 따로 말이나 답으로 남기지 않는다(사용자 지시 2026-11-27).
  //   표시는 체크와 옅은 강조 바탕뿐이다(「선택됨」 같은 글을 붙이지 않는다). 내용을 고쳐 다시 고르는 단계(ready)로 돌아가면 표시는 걷힌다.
  const plan = !card.sampleSet && (stage === "composing" || stage === "done") ? p.chat.plan : null;
  const chose = plan ? (plan.kind === 'sample' ? 'sample' : 'none') : null;
  const pick = chose ? chose === "sample" ? plan.scenario : null : card.sampleSet ? samples.pick : pickedSample(p);
  const sampleTitle = pick ? SC[pick]?.title : null;
  const error = samples && samples.status === 'error' && samples.key === key;
  return <>
    {!pending && <div className="pc-b" data-samples-text="" data-reply-streaming={reply.revealing ? "" : void 0}>{reply.content}</div>}
    {error && <p className="pc-error" role="alert">
      <Icon name="alert" size={13} />
      {samples.error || "샘플을 찾지 못했어요."}
      {!historical && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => findSamples(p.id, { force: true })}>
        <Icon name="refresh" size={13} />다시 찾기</button>}
    </p>}
    <ReplyDetails reply={card.reply ? reply : { detailsReady: true }} animate={!!card.reply && animate}>
      {pending && <div className="pc-sample-list" aria-busy="true" aria-label="샘플을 찾는 중">
        {Array.from({ length: SAMPLE_COUNT }, (_, i) => <span key={i} className="pc-sample-th pc-sample-loading shimmer" />)}
      </div>}
      {list.length > 0 && <div className="pc-sample-list" aria-label="활용할 만한 샘플">
        {list.map((item) => <div key={item.id}>
          <SampleCard item={item} picked={pick === item.id} onPreview={onPreview} onPick={canPick ? () => toggleSample(p.id, item.id) : void 0} disabled={!canAct} />
          {p.chat.routingVersion === 2 && canPick && <ChoiceButton disabled={!canAct} onClick={() => stateIntent(p, "composing", "이 샘플로 제작", item.id)}>이 샘플로 제작</ChoiceButton>}
        </div>)}
      </div>}
      {p.chat.routingVersion !== 2 && <ul className="pc-follow pc-sample-go" aria-label="추천 질문">
        {(pending || list.length > 0) && <li>
          <FollowQuestion data-use-picked="" disabled={!canAct || !sampleTitle} aria-pressed={chose ? chose === "sample" : void 0} onClick={onUse}>
            {`${sampleTitle || "선택한 샘플"} 활용해서 제안서 제작해.`}
          </FollowQuestion>
        </li>}
        <li>
          <FollowQuestion data-compose="basic" disabled={!canCompose} aria-pressed={chose ? chose === "none" : void 0} onClick={() => chooseCompose(p.id)}>제안서 바로 제작해</FollowQuestion>
        </li>
      </ul>}
    </ReplyDetails>
  </>;
}
function SampleConfirmation({ p, selection, onChange, onClose, onConfirm }) {
  const [adding, setAdding] = useState(false);
  const descriptionId = useId();
  const { review, unused, addedRefs } = selection;
  const refs = [...review.refs, ...addedRefs];
  const add = (ref) => onChange((current) => ({ ...current, addedRefs: current.review.refs.includes(ref) || current.addedRefs.includes(ref) ? current.addedRefs : [...current.addedRefs, ref], unused: current.unused.filter((item) => item !== ref) }));
  return <Modal title="DSS 매칭" sub={<span id={descriptionId}>클릭해서 선택/해제하시면 제안서에 적용됩니다.</span>} describedBy={descriptionId} onClose={onClose} footer={<>
      <button type="button" className="btn" onClick={() => setAdding(true)}><Icon name="plus" size={15} />DSS 추가</button>
      <span className="sp" />
      <button type="button" className="btn" onClick={onClose}>취소</button>
      <button type="button" className="btn btn-primary" onClick={onConfirm}>확인</button>
    </>}>
    <div className="dss-chips pc-items pc-dss-selection" role="group" aria-label="제품 · 솔루션 · 서비스">
      {refs.map((ref) => <DssChip key={ref} r={ref} selected={!unused.includes(ref)} onToggle={() => onChange((current) => ({ ...current, unused: current.unused.includes(ref) ? current.unused.filter((item) => item !== ref) : [...current.unused, ref] }))} />)}
    </div>
    {adding && <DssPopup p={p} onClose={() => setAdding(false)} draftDss={{ refs: refs.filter((ref) => !unused.includes(ref)), onAdd: add }} />}
  </Modal>;
}

// ---------------------------------------------------------------- 답: 구성 — 목차 흐름만
const STATE_TEXT = { queued: "대기", running: "구성 중", empty: "비움", error: "실패", partial: "부분 실패", review: "검토 필요" };
/** parts: [{ id, type, name, agent? }] · statusOf(part) → 'queued' | 'running' | 'done' | 'empty' | 'error' · onPart(id, 버블 요소): 끝난 목차의 장 보기(없으면 누를 수 없다) */
function PartFlow({ parts, statusOf, progressOf, onPart, onRetry, open, running }) {
  return <div className="lyt-card lyt-go-flow pc-flow" style={{ "--lyt-n": Math.max(4, parts.length) }} aria-busy={running || void 0}>
    <ol className="tocmf lyt-flow" aria-label={"목차 " + parts.length + "개"}>
      {parts.map((s) => {
    const key = partKey(s), look = key ? partLook(key, TOCS[key] && TOCS[key].look) : void 0;
    const st = statusOf(s) || "done";
    const name = (key && partLabel(key) || s.name || "").replace(/^(목차 · )?\d{2}\s+/, "$1") || "이름 없는 목차";
    const waiting = running && partSheetsPending(st);
    const canOpen = !!onPart && (waiting || ["done", "partial", "review"].includes(st) && s.layouts?.length > 0);
    const canRetry = !!onRetry && st === "error";
    const action = canRetry ? () => onRetry(s.id) : canOpen ? (el) => onPart(s.id, el) : null;
    const label = canRetry ? name + " 다시 구성" : canOpen ? name + (waiting ? " 레이아웃 구성 중 · 보기" : " 레이아웃 " + s.layouts.length + "장 보기") : void 0;
    const progress = st === "running" && progressOf?.(s.id, st);
    const stateText = canRetry ? "실패 · 재시도" : progress || (progressOf && st === "queued" ? "" : STATE_TEXT[st]);
    const affected = s.layouts?.filter((sheet) => sheet.dssImpact).length || 0;
    return <li key={s.id} className={"tocmf-i pb-mini " + partHue(s.type) + " st-" + st + (action ? " can" : "") + (canOpen && open === s.id ? " on" : "")} style={lookStyle(look)} data-part={key || s.id} data-part-id={s.id} data-state={st} onClick={action ? (e) => action(e.currentTarget) : void 0}>
          <PartBubble part={{ type: s.type, name, done: st === "done" || st === "empty", look }} name={name} busy={st === "running"} onClick={action ? (e) => {
      e.stopPropagation();
      action(e.currentTarget.closest(".tocmf-i"));
    } : void 0} label={affected && label ? `${label} · DSS 변경 영향 ${affected}장` : label} expanded={canOpen ? open === s.id : void 0} badge={<PartDssImpact count={affected} />} />
          {stateText && <span className={"pc-part-st" + (progress ? " text-shimmer" : "")}>{stateText}</span>}
        </li>;
  })}
    </ol>
  </div>;
}
function ComposeFlow({ p, run, historical, onPart, openPart, onReveal }) {
  useJobsState();
  const plan = p.chat.plan || {};
  const running = !historical && composeRunning(p);
  const sample = plan.kind === 'sample' || plan.kind === 'restore'; // 놓인 장이 곧 완료다(자동 구성의 장마다 상태가 없다)
  const automatic = ["basic", "deck", "improve"].includes(plan.kind);
  const starting = automatic && run?.busy === "compose" && !(p.layoutPlan?.at >= plan.at);
  const rejected = automatic && !historical && !p.layoutPlan?.jobId && layoutPlanFailed(p);
  // 샘플을 들이는 동안에는 목차가 아직 제안서에 놓이지 않았다 — 엔진이 알려 주는 샘플의 목차로 진행을 보여 준다(끝난 목차는 자기 장을 들고 있어 바로 눌러 볼 수 있다)
  const preview = run && (run.busy === 'sample' || run.busy === 'restore') ? run.flow : null;
  const parts = starting ? [] : preview || storyParts(p);
  const status = (s) => {
    if (preview) return s.state;
    if (sample) return "done";
    if (!historical) {
      const state = partStatus(p, s.id);
      return (rejected && state === "error" ? "queued" : state) || (s.layouts?.length ? "done" : "queued");
    }
    const saved = p.layoutPlan?.parts?.[s.id];
    if (s.layouts?.length && (!saved || ["done", "review"].includes(saved) || s.layouts.some((x) => x.composeFailure))) {
      return completedComposePartStatus(s.layouts);
    }
    return saved || "queued";
  };
  const failed = preview || sample ? [] : parts.filter((s) => status(s) === 'error');
  const hasSuccess = parts.some((s) => ["done", "partial"].includes(status(s)));
  const hasPartial = parts.some((s) => status(s) === "partial");
  const statusText = run?.busy === "restore" ? run.note : automatic && (running ? starting ? composePhaseText() : layoutComposeText(p) : ["done", "review"].includes(p.layoutPlan?.status) && COMPOSE_DONE_TEXT);
  const retry = async (ids, options) => {
    const r = await retryParts(p.id, ids, options);
    if (!r.ok) toast(r.message, "warn");
  };
  return <div className="pc-compose" aria-label="제안서 구성" data-compose-automatic={automatic || void 0} data-compose-state={running ? "running" : rejected || failed.length ? "failed" : hasPartial ? "partial" : "done"}>
    {statusText && <span className={"pc-compose-status" + (running && parts.length > 0 && !run?.reply ? " text-shimmer" : "")} role="status">
      {run?.reply ? <LiveReply text={run.reply} fallback="답하는 중" onReveal={onReveal} /> : statusText}
    </span>}
    {parts.length > 0 ? <PartFlow parts={parts} statusOf={status} progressOf={automatic ? (id, st) => partComposeText(p, id, st) : void 0} onPart={onPart} onRetry={!historical && hasSuccess && failed.length ? (id) => retry([id], { partOnly: true }) : void 0} open={openPart} running={running} /> : running && <div className="lyt-card lyt-go-flow pc-flow wait" aria-hidden="true" />}
    {!historical && !running && (rejected || !hasSuccess && failed.length > 0) && <p className="pc-error" role="alert">
      <Icon name="alert" size={13} />
      {rejected ? p.layoutPlan.error : `목차 ${failed.length}개를 구성하지 못했어요.`}
      <button type="button" className="btn btn-sm" onClick={() => retry(rejected ? void 0 : p.parts.filter((s) => partStatus(p, s.id) === "error").map((s) => s.id))}>
        <Icon name="refresh" size={13} />다시 구성</button>
    </p>}
  </div>;
}

// ---------------------------------------------------------------- 메시지
function UserText({ segs, peek }) {
  return <>
    {(segs || []).map((s, i) => s.ref ? <MentionInline key={i} r={s.ref} peek={peek} /> : <React.Fragment key={i}>{s.t}</React.Fragment>)}
  </>;
}
function DraftPreview({ draft, onClose }) {
  const keepFocus = (event) => {
    if (event.key !== "Tab") return;
    const content = event.currentTarget.querySelector(".pc-draft-text");
    const close = event.currentTarget.querySelector(".mhead .x");
    event.preventDefault();
    (event.target === content ? close : content).focus();
  };
  return <Modal title="입력 내용 전체 보기" size="pc-draft-modal" bodyClass="mbody pc-draft-body" onClose={onClose} onKeyDown={keepFocus}>
    <div className="pc-draft-text" tabIndex={0} data-autofocus="" aria-label="입력 내용"><UserText segs={draft} /></div>
  </Modal>;
}
function Message({ p, m, last, run, busy, blocked, viewable, historical, readOnly, canEditDss, activeChoice, requirementsFollowup, retryRequirement, animate, openingReply, onReveal, peek, onExample, onPreview, onSample, onDeck, onPart, openPart, onDssEdit, onDetail }) {
  const { deckUses } = useChatLogic();   // 「어떻게 활용할까요?」 아래에 놓는 말(관리자 「채팅 로직 관리」)
  const card = m.card;
  const text = card?.type === "compose" && p.chat.plan?.kind === "restore" ? "" : m.text;
  const answer = useReplyPresentation(text, { animate: animate && !!text && !m.error, details: ["recommend", "deck", "layout-choice"].includes(card?.type), onReveal });
  const reply = openingReply || answer;
  if (m.role === "user") {
    return <div className="pc-msg me" data-role="user">
      <div className="pc-b">
        {promptLength(m.segs) > 0 ? <UserText segs={m.segs} peek={peek} /> : m.text}
        {m.files && m.files.length > 0 && <ul className="pc-attachments pc-sent-files" aria-label="첨부한 파일">
          {m.files.map((file, i) => <AttachmentCard key={file.name + i} entry={file} sent />)}
        </ul>}
      </div>
    </div>;
  }
  // 제작 방법을 고르는 카드 — 고르고 나면 보여 줄 것이 없으므로 줄째 뺀다(빈 말풍선이 남지 않게)
  const choosing = card?.type === "prepare" && !historical && !readOnly && liveStage(p) === "ready" && card.key === requirementSourceKey(p);
  if (card?.type === "prepare" && !choosing && !text && !m.error) return null;
  const pickFollowUp = (question) => onExample(m.id, question);
  const followUp = { onPick: pickFollowUp, reveal: animate || !!openingReply, onReveal };
  const unsupported = !readOnly && !card?.intent && ["guide", "others"].includes(card?.type);
  const bubble = !reply.waiting && (text || m.error) && <div className="pc-b" role={m.error ? "alert" : void 0}>
    {m.error ? <><Icon name="alert" size={14} />{m.error}</> : reply.content}
  </div>;
  return <div className={"pc-msg bot" + (m.error ? " err" : "")} data-role="assistant" data-card={card ? card.type : void 0} data-retrying={m.retrying ? "" : void 0} data-typing={openingReply?.revealing ? "thinking" : void 0} data-reply-streaming={reply.revealing ? "" : void 0} aria-busy={reply.revealing || void 0}>
    <span className="pc-av" aria-hidden="true">W</span>
    <div className={animate && !text && ["compose", "deck", "file-intent"].includes(card?.type) ? "pc-b-w pc-result-reveal" : "pc-b-w"}>
      {reply.waiting && <span className="pc-state text-shimmer" role="status">답하는 중</span>}
      {m.retrying ? <span className="pc-state text-shimmer" role="status">요구사항을 분석하는 중</span> : retryRequirement ? <div className="pc-retry-row">
        {bubble}
        <button type="button" className="pc-retry-icon" data-retry-requirement="" aria-label="다시 시도" title="다시 시도" disabled={busy} onClick={() => retryRequirementFile(p.id, m.id)}>
          <Icon name="refresh" size={16} />
        </button>
      </div> : bubble && unsupported ? <div className="pc-others-row">{bubble}{!reply.revealing && <OthersActions p={p} m={m} />}</div> : bubble}
      {!reply.revealing && !m.followUpsDismissed && card?.type === "examples" && <FollowUps {...followUp} disabled={blocked} />}
      {!reply.revealing && !m.followUpsDismissed && requirementsFollowup && <FollowList list={[{ kind: "requirements_use", text: "다음 요구서 기반으로 제안서 만들어줘." }]} label="추천 질문" {...followUp} disabled={busy} />}
      {card && card.type === "file-intent" && <FileIntentCard card={card} />}
      {!reply.revealing && !m.followUpsDismissed && card?.type === "deck-use" && <FollowList list={deckUses} label="제안서를 활용하는 방법" {...followUp} disabled={blocked || p.chat.pending?.kind !== "deck_use"} />}
      {!readOnly && card?.type === "others" && card.intent && <OthersActions p={p} m={m} />}
      {choosing && <div>
        <p>요구사항과 DSS가 준비됐습니다. 제작 방법을 선택해 주세요.</p>
        <div className="pc-prepare">
          <ChoiceButton disabled={busy} onClick={() => stateIntent(p, "composing", "바로 제안서 제작")}>바로 제안서 제작</ChoiceButton>
          <ChoiceButton disabled={busy} onClick={() => stateIntent(p, "sample_search", "활용할 샘플 보기")}>활용할 샘플 보기</ChoiceButton>
        </div>
      </div>}
      {card?.type === "confirm_compose" && !readOnly && last && p.chat.confirmCompose && <ChoiceButton disabled={busy} onClick={() => stateIntent(p, "confirm_compose", "제안서 다시 제작")}>제안서 다시 제작</ChoiceButton>}
      {card?.type === "history" && <ul>
        {card.rows.map((row) => <li key={row.id}><a href={(row.chat ? "/chat/" : "/storyboard/") + encodeURIComponent(row.id)}>{row.title || "제안서"}</a></li>)}
      </ul>}
      {card?.type === "recommend" && <RecommendReply card={card} peek={peek} onPreview={onPreview} animate={animate} reply={reply} />}
      {card?.type === "layout-choice" && <ReplyDetails reply={reply} animate={animate}>
        <ul className="pc-layout-choices" aria-label="선택 가능한 레이아웃 구성">
          {card.choices.map((choice) => <li key={choice.id}>
            <ChoiceButton on={card.selected === choice.id} done={!!card.selected} disabled={busy || !activeChoice || !!p.chat.pending} data-layout-choice={choice.id} onClick={() => selectLayoutComposition(p.id, m.id, choice.id)}>
              {choice.name}
            </ChoiceButton>
            <p className="pc-note">{choice.parts.join(" → ")}</p>
          </li>)}
        </ul>
      </ReplyDetails>}
      {card?.type === "summary" && <SummaryReply p={p} busy={busy} onDetail={onDetail} animate={animate} onReveal={onReveal} />}
      {card?.type === "dss" && <DssReply p={card.dssContext ? { ...p, ctx: card.dssContext } : p} peek={peek} canEdit={canEditDss} onEdit={onDssEdit} readOnly={readOnly || historical || !!card.dssContext} busy={busy} animate={animate} onReveal={onReveal} />}
      {card?.type === "samples" && <SamplesReply p={p} card={card} busy={busy} run={run} historical={historical || !!card.sampleSet} onPreview={(sc) => onPreview(sc, !historical && !card.sampleSet)} onUse={onSample} animate={animate} onReveal={onReveal} />}
      {card && card.type === "compose" && <ComposeFlow p={p} run={last ? run : null} historical={historical} onPart={onPart} openPart={openPart} onReveal={onReveal} />}
      {card?.type === "deck" && reply.detailsReady && <button type="button" className={"btn btn-primary pc-go" + (animate && text ? " pc-result-reveal" : "")} data-open-deck="" disabled={!viewable} onClick={() => onDeck()}>
        <Icon name="panel" size={15} />레이아웃 보기</button>}
    </div>
  </div>;
}
const BUSY_NOTE = { reading: "파일을 읽는 중", deck: "제안서를 읽는 중", recommend: "맞는 샘플 사례와 제품을 찾는 중", improve: "개선 범위를 확인하는 중", recompose: "레이아웃 구성을 준비하는 중" };
function LiveReply({ text, fallback, onReveal }) {
  const reply = useReplyPresentation(text, { animate: true, live: true, onReveal });
  return reply.waiting ? fallback : <span>{reply.content}</span>;
}
const HELD = /* @__PURE__ */ new Set(["analysis", "sample", "compose", "restore", "recommend", "sample-search", "deck", "dss-edit", "improve", "recompose"]);
const SEND_LOCK = { thinking: "이전 메시지에 답변하는 중이에요.", reading: "이전에 보낸 내용을 처리하는 중이에요.", analysis: "요구사항과 관련 자료를 검토하는 중이에요.", sample: "선택한 샘플을 적용하는 중이에요.", compose: "제안서 레이아웃을 구성하는 중이에요.", restore: "첨부한 제안서의 레이아웃을 복원하는 중이에요.", recommend: "추천할 제품과 사례를 찾는 중이에요.", deck: "이전에 첨부한 제안서를 읽는 중이에요.", "dss-edit": "제품 · 솔루션 · 서비스 변경 사항을 검토하는 중이에요.", improve: "제안서에 피드백을 반영하는 중이에요.", recompose: "제안서 레이아웃을 다시 구성하는 중이에요." };
const SAVED_ATTACHMENT_PROGRESS = /* @__PURE__ */ new Set(["첨부 파일을 확인하고 내용을 읽어 보겠습니다. 읽은 뒤 활용 방안을 이어서 알려 드릴게요.", "첨부하신 레이아웃을 그대로 활용하고 로봇 청소기 내용만 교체해서 제안서를 만들게요."]);
const SAVED_COMPOSE_REJECTION = "목차는 놓았지만 자동 구성을 시작하지 못했어요 · ";

// ---------------------------------------------------------------- 화면
export function ProposalChat({ p, go, route, sharedChat }) {
  const inspection = inspecting();
  const readOnly = !!sharedChat || inspection;
  useEffect(() => {
    if (!readOnly) void resumeDssFamilyMatches(p);
  }, [p.id, p.req, readOnly]);
  useEffect(() => {
    if (!readOnly) void recoverEmptySpatialPart(p);
  }, [p.id, readOnly]);
  const run = useChatRun(p.id);
  const { jobs } = useJobsState();
  const peek = useDetailPeek(p);
  const [draft, setDraft] = useState([]);
  const [draftOverflow, setDraftOverflow] = useState(false);
  const [draftPreviewOpen, setDraftPreviewOpen] = useState(false);
  const draftFollowUp = useRef(null);
  const focusDraft = useRef(!!route?.focusComposer);
  const [continueOpen, setContinueOpen] = useState(false);
  const [sampleSelection, setSampleSelection] = useState(null);
  const { attach, routingVersion, stamp } = useChatLogic();
  const canDrop = !readOnly && !sampleSelection && attach;
  const attachments = usePromptAttachments({ attach, canDrop, routeReadErrors: !!stamp && routingVersion === 2 });
  const { files, clearFiles, fileRef, over, dropProps } = attachments;
  const [preview, setPreview] = useState(null);     // 샘플 미리 보기 — { s, pick: 샘플 답에서 열었다(「선택」할 수 있다) }
  const [detail, setDetail] = useState(null);
  const [, setDecks] = useState(0);                  // 복원한 제안서의 장을 등록하면 다시 그린다
  const [deck, setDeck] = useState(null);       // 장표 팝업 — { uid: 처음 보여 줄 장(없으면 표지) }
  const [partPop, setPartPop] = useState(null); // 목차 버블 자리의 팝업 — { id, el }
  const [dssOpen, setDssOpen] = useState(false); // DSS 바꾸기 팝업
  const savedMessages = useMemo(() => p.chat.msgs.filter((m) => m?.role === "user" || m?.role === "assistant"), [p.chat.msgs]);
  const [initialReplies] = useState(() => new Map(savedMessages.map((m) => [m.id, m.card?.type])));
  const initialFile = useRef(p.chat.pending?.kind === "file" ? p.chat.pending : null);
  const welcome = !readOnly && savedMessages.length === 1 && savedMessages[0].card?.type === "examples" ? savedMessages[0] : null;
  const chatRef = useRef(null), listRef = useRef(null), footRef = useRef(null), follow = useRef(true);
  const scrollToLatest = useCallback(() => {
    const el = listRef.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, []);
  const openingReply = useReplyPresentation(welcome?.text, { animate: !!welcome, delay: 500, onReveal: scrollToLatest });
  const msgs = savedMessages.filter((m) => m.card?.type !== "file-confirm" && !(m.role === "assistant" && !m.card && typeof m.error === "string" && m.error.startsWith(SAVED_COMPOSE_REJECTION)) && (m.role !== "assistant" || m.card || m.error || !SAVED_ATTACHMENT_PROGRESS.has(m.text)));
  const activeChoice = savedMessages.findLast((m) => m.card?.type === "layout-choice" || m.card?.type === "deck")?.id;
  const snapshots = useMemo(() => new Map(savedMessages.filter((m) => m.card?.snapshot).map((m) => [m.id, m.card.snapshot])), [savedMessages]);
  const currentView = useMemo(() => recoverComposedSlides(p, P), [p]);
  const proposalAt = (round) => {
    const snapshot = snapshots.get(round);
    return snapshot ? recoverComposedSlides({ ...p, ...snapshot, chat: { ...p.chat, ...snapshot.chat } }, P) : currentView;
  };
  const stage = liveStage(p);
  const latestDeck = savedMessages.findLast((message) => message.card?.type === "deck");
  const savedPlan = latestDeck?.card.snapshot?.chat?.plan;
  const liveLayoutRound = stage === "done" && savedPlan && savedPlan.kind === p.chat.plan?.kind && savedPlan.at === p.chat.plan?.at ? latestDeck.id : void 0;
  const archivedLayout = (round) => snapshots.has(round) && round !== liveLayoutRound;
  const layoutProposalAt = (round) => archivedLayout(round) ? proposalAt(round) : currentView;
  const composing = !readOnly && composeRunning(p);
  const improvementId = !readOnly && p.chat.improvement?.id;
  const improvementJob = improvementId && jobs.find((job) => job.id === improvementId);
  const typing = improvementId ? { busy: p.chat.improvement.kind === "recompose" ? "recompose" : "improve", note: composePhaseText(improvementJob?.composeProgress?.phase) } : run && !["compose", "sample", "restore"].includes(run.busy) && !(run.busy === "analysis" && run.phase === "samples") && !msgs.at(-1)?.retrying ? run : null;
  const shimmerTyping = typing && (!typing.reply || typing.busy === "reading" || typing.phase === "matching");
  // 한 번에 한 가지: 턴이 오가는 동안에는 보내지 않고(적을 수는 있다), 답이 이어지는 동안 · 구성하는 동안에는 입력칸을 잠근다
  const blocked = composing || !!improvementId || !!run && HELD.has(run.busy);
  const locked = !!run || blocked;
  const canEditDss = !readOnly && !sampleSelection && canEditChatDss(p, run);
  const pendingFile = p.chat.pending?.kind === "file" ? p.chat.pending : null;
  const requirementsPending = p.chat.pending?.kind === "requirements_use" ? p.chat.pending : null;
  const requirementsReply = !files.length && !requirementsPending?.retryOnly && requirementsPending?.messageId;
  const missingRequirementsReply = !!requirementsPending && !requirementsPending.retryOnly && !savedMessages.some((m) => m.id === requirementsPending.messageId);
  const idleForBuild = !readOnly && !locked && !openingReply.revealing && !draft.length && !files.length && !p.chat.pending && !preview && !detail && !deck && !partPop && !dssOpen && !sampleSelection;
  const viewable = !composing && p.parts.some((s) => (s.layouts || []).length > 0); // 장표는 구성하는 동안에는 볼 수 없다(다시 구성하는 동안의 예전 「장표 보기」도)
  const popProposal = partPop && layoutProposalAt(partPop.round);
  // 버블을 눌러 볼 그 목차의 장 — 샘플을 들이는 동안에는 엔진이 들고 있는 끝난 목차의 장(제안서에 놓이기 전)
  const popSheets = partPop ? partSheets(popProposal, partPop.id, !partPop.round && (run?.busy === "sample" || run?.busy === "restore") ? run.flow : null, !partPop.round && composing) : null;
  useEffect(() => { if (partPop && !popSheets) setPartPop(null); }, [partPop, popSheets]);
  useEffect(() => {
    if (!canEditDss) setDssOpen(false);
  }, [canEditDss]);
  useEffect(() => {
    setSampleSelection(null);
  }, [p.id, stage]);
  const reviewSample = () => {
    const sid = pickedSample(p);
    if (!sid || locked) return;
    const review = sampleDssReview(p, SC[sid]);
    setSampleSelection({ sid, review, unused: [], addedRefs: [] });
  };
  const cancelSample = () => {
    setSampleSelection(null);
    requestAnimationFrame(() => chatRef.current?.querySelector("[data-use-picked]:enabled")?.focus({ preventScroll: true }));
  };
  const confirmDss = () => {
    if (chooseSample(p.id, sampleSelection)) setSampleSelection(null);
    else cancelSample();
  };
  const pickExample = (messageId2, e) => {
    if (blocked) return;
    draftFollowUp.current = messageId2;
    focusDraft.current = true;
    setDraft(e.segs ? [...e.segs] : [{ t: e.text }]);
    if (e.file && fileRef.current) fileRef.current.click(); // 파일이 있어야 하는 질문 — 파일 고르기를 함께 연다
};
  useLayoutEffect(() => {
    if (!focusDraft.current) return;
    focusDraft.current = false;
    const editor = footRef.current?.querySelector("#pc-ed");
    if (!editor) return;
    editor.focus();
    window.getSelection()?.collapse(editor, editor.childNodes.length);
  }, [draft]);
  const measureDraftOverflow = useCallback(() => {
    const editor = footRef.current?.querySelector("#pc-ed.me-area");
    setDraftOverflow(Boolean(editor && editor.scrollHeight > editor.clientHeight));
  }, []);
  useLayoutEffect(() => {
    measureDraftOverflow();
  }, [draft, readOnly, measureDraftOverflow]);
  useLayoutEffect(() => {
    const editor = footRef.current?.querySelector("#pc-ed.me-area");
    if (!editor) return;
    const observer = new ResizeObserver(measureDraftOverflow);
    observer.observe(editor);
    return () => observer.disconnect();
  }, [readOnly, measureDraftOverflow]);
  useEffect(() => {
    if (!readOnly) resumeChat(p.id);
  }, [p.id, readOnly, improvementId]);
  useLayoutEffect(() => {
    if (readOnly || locked || !missingRequirementsReply) return;
    const id = messageId();
    initialReplies.set(id, void 0);
    restoreRequirementsReply(p.id, id);
  }, [p.id, readOnly, locked, missingRequirementsReply, initialReplies]);
  useLayoutEffect(() => {
    if (!idleForBuild || !import.meta.env.PROD) return;
    let watching = true;
    const check = async () => {
      if (!watching || document.hidden) return;
      const entry = await newerWebEntry();
      if (entry && watching && !document.hidden && !chatRun(p.id) && !chatRef.current?.querySelector("[data-reply-streaming]") && !document.activeElement?.closest('input, textarea, [contenteditable="true"]')) reloadWebEntry(entry);
    };
    const timer = setInterval(check, BUILD_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    void check();
    return () => {
      watching = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [p.id, idleForBuild]);
  useEffect(() => {
    let on = true;
    const parts = [...p.parts, ...[...snapshots.values()].flatMap((snapshot) => snapshot.parts)];
    ensureProposalDecks({ parts }).then((n) => {
      if (on && n) setDecks((v) => v + 1);
    }, () => {
    });
    return () => {
      on = false;
    };
  }, [p.parts, snapshots]);
  useEffect(() => {
    if (readOnly) return;
    void loadChatLogic();
    const again = () => {
      if (!document.hidden) void loadChatLogic({ force: true });
    };
    const timer = setInterval(() => {
      if (!document.hidden) void checkChatLogic();
    }, LOGIC_CHECK_MS);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
    };
  }, [readOnly]);
  useLayoutEffect(() => {
    if (chatRef.current) chatRef.current.inert = !!sampleSelection;
  }, [!!sampleSelection]);
  useEffect(() => {
    if (!readOnly && !composing && !run && p.chat.stage === "composing") finishCompose(p.id);
  }, [readOnly, composing, !!run, p.chat.stage, p.id]);
  useLayoutEffect(scrollToLatest, [scrollToLatest, msgs.length, run && run.note, run && run.flow, p.requirementSummary, p.chat.samples, p.parts.length, files, draft, draftOverflow]);
  const openDeck = (round) => {
    if (!round && !viewable) return;
 setPartPop(null);
    setDeck({ round });
};
  useEffect(() => { if (composing) setDeck(null); }, [composing]); // 다시 구성하기 시작하면 열어 둔 장표 팝업도 닫는다
  let sendLock = "";
  if (run) sendLock = SEND_LOCK[run.busy] || "다른 작업을 진행 중이에요.";
  else if (improvementId) sendLock = SEND_LOCK.improve;
  else if (composing && routingVersion !== 2) sendLock = SEND_LOCK.compose;
  else if (sampleSelection) sendLock = "샘플 선택을 마쳐 주세요.";
  else if (attachments.lock) sendLock = attachments.lock;
  else if (!files.length && !promptLength(draft)) sendLock = attach ? "보낼 내용을 입력하거나 파일을 첨부해 주세요." : "보낼 내용을 입력해 주세요.";
  const send = async () => {
    if (sendLock || chatRun(p.id) || routingVersion !== 2 && composeRunning(getProposal(p.id))) return;
    const followUpMessageId = draftFollowUp.current;
    draftFollowUp.current = null;
    setDraft([]);
    clearFiles();
 follow.current = true;
    await sendTurn(p.id, draft, files.map(({ result }) => result), { followUpMessageId });
};
  const hint = stage === "intake" ? "고객 상황 · 요구사항을 적어 주세요 · @로 제품 · 솔루션 · 서비스 · 사례 태그" : "내용을 더하거나 바꿀 것을 적어 주세요 · @로 자료 태그";
  const ownConversation = () => {
    const id = sharedChat.isOwner ? sharedChat.sourceId : cloneProposal(p, { fromShare: true });
    if (id) go({ name: "chat", id, focusComposer: true });
    else setContinueOpen(false);
  };
  return <>
    <header className="topbar pr-top">
      <div className="pr-title">
        <label className="sr" htmlFor="pr-title">제안서 이름</label>
        <input id="pr-title" className="title-in" value={p.title} title={p.title} readOnly={readOnly} onChange={(e) => update(p.id, (d) => {
    d.title = e.target.value;
  })} onBlur={(e) => {
    if (!readOnly && !e.target.value.trim()) update(p.id, (d) => {
      d.title = "새 제안서";
    });
  }} />
      </div>
      <div className="pr-status"><StatusSlot root /></div>
      <div className="top-right">{!readOnly && <ChatSharing p={p} />}</div>
    </header>
    <div ref={chatRef} className={"pc" + (canDrop && over ? " over" : "")} data-chat-stage={stage} data-chat-blocked={blocked ? "" : void 0} style={{ "--pc-stream-fade-duration": `${REPLY_FADE_MS}ms` }} {...dropProps}>
      <div className="pc-list" ref={listRef} role="log" aria-live="polite" aria-busy={locked || openingReply.revealing || void 0} onScroll={() => {
    const el = listRef.current;
    follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }}>
        {msgs.map((m, i) => {
    const round = m.card?.round;
    const isLayoutResult = ["compose", "deck"].includes(m.card?.type);
    const historical = isLayoutResult ? archivedLayout(round) : snapshots.has(round);
    const proposal = isLayoutResult ? layoutProposalAt(round) : proposalAt(round);
    return <Message key={m.id ?? i} p={proposal} m={m} last={i === msgs.length - 1} run={historical ? null : run} busy={readOnly || locked || !!sampleSelection} blocked={readOnly || blocked || !!sampleSelection} viewable={historical ? proposal.parts.some((s) => s.layouts?.length) : viewable} historical={readOnly || historical} readOnly={readOnly} canEditDss={!historical && canEditDss} activeChoice={m.id === activeChoice} requirementsFollowup={!!requirementsReply && m.id === requirementsReply} retryRequirement={!readOnly && i === msgs.length - 1 && !!m.error && !!requirementsPending?.files?.length} animate={!readOnly && !historical && m.role === "assistant" && (!initialReplies.has(m.id) || m.card?.type === "summary" && initialReplies.get(m.id) !== "summary")} openingReply={welcome === m ? openingReply : null} onReveal={scrollToLatest} peek={peek} onExample={pickExample} onPreview={(s, pick) => setPreview({ s, pick })} onSample={reviewSample} onDeck={() => openDeck(round)} onDssEdit={() => {
      peek.hide();
      setDssOpen(true);
    }} onDetail={() => setDetail({ round })} onPart={(id, el) => setPartPop((v) => v?.id === id && v.round === round ? null : { id, el, round })} openPart={partPop?.round === round ? partPop?.id : null} />;
  })}
        {typing && <div className="pc-msg bot" data-role="assistant" data-typing={typing.busy}>
          <span className="pc-av" aria-hidden="true">W</span>
          <div className="pc-b-w">
            {typing.busy === "sample-search" ? <SamplesReply p={p} card={{}} busy={locked} run={run} historical={readOnly} searching /> : <span className={"pc-state" + (shimmerTyping ? " text-shimmer" : "")} role="status">
              {typing.reply ? <LiveReply text={typing.reply} fallback={BUSY_NOTE[typing.busy] || "답하는 중"} onReveal={scrollToLatest} /> : typing.note || BUSY_NOTE[typing.busy] || "답하는 중"}
            </span>}
          </div>
        </div>}
      </div>
      {!inspection && <div ref={footRef} className="pc-foot">
        {sharedChat ? <div className="pc-comp pc-comp-row">
          <input id="pc-ed" className="pc-shared-input" aria-label="제안 내용 입력" placeholder={hint} readOnly onClick={() => sharedChat.isOwner ? ownConversation() : setContinueOpen(true)} onKeyDown={(event) => {
    if (event.key.length !== 1 && event.key !== "Enter" && event.key !== "Process") return;
    event.preventDefault();
    if (sharedChat.isOwner) ownConversation();
    else setContinueOpen(true);
  }} />
        </div> : <div className="pc-comp">
          {pendingFile && <FileConfirm key={pendingFile.files?.map((file) => file.id).join(",")} p={p} pending={pendingFile} animate={initialFile.current !== pendingFile} busy={locked || !!sampleSelection} onConfirm={() => {
    follow.current = true;
    void confirmFile(p.id);
  }} />}
          <ProposalPrompt attachments={attachments} id="pc-ed" label="제안 내용 입력" value={draft} onChange={(segs) => {
    if (!promptLength(segs)) draftFollowUp.current = null;
    setDraft(segs);
  }} onSubmit={send} peek={peek} placeholder={hint}>
            {!blocked && run?.ctrl && <button type="button" className="pc-stop" onClick={() => stopChat(p.id)} aria-label="멈추기" title="멈추기">
              <SimIcon name="stop" size={12} />
            </button>}
            <LockTip lock={sendLock} id="pc-send-lock" up>
              <button type="button" className="pc-send" disabled={!!sendLock} onClick={send} aria-label="보내기" title={sendLock ? void 0 : "보내기"}>
                <SimIcon name="send" size={22} />
              </button>
            </LockTip>
          </ProposalPrompt>
          {draftOverflow && <div className="pc-draft-actions">
            <button type="button" className="btn btn-ghost btn-sm" aria-haspopup="dialog" onClick={() => {
    peek.hide();
    setDraftPreviewOpen(true);
  }}>전체 보기</button>
          </div>}
        </div>}
      </div>}
    </div>
    {preview && <ScenarioStoryboard key={preview.s.id} s={preview.s} go={go} onClose={() => setPreview(null)} picked={pickedSample(p) === preview.s.id} onPick={preview.pick && stage === "ready" && !locked && !readOnly ? () => toggleSample(p.id, preview.s.id) : false} />}
    {detail && <SourceDetailPopup p={proposalAt(detail.round)} onClose={() => setDetail(null)} />}
    {partPop && popSheets && <PartSheetsPopover key={partPop.id} p={popProposal} id={partPop.id} {...popSheets} anchor={partPop.el} onClose={() => setPartPop(null)} readOnly={readOnly || archivedLayout(partPop.round)} retrying={(uid) => !readOnly && !archivedLayout(partPop.round) && layoutRetryRunning(p, uid)} onRetry={!readOnly && !archivedLayout(partPop.round) ? async (uid) => {
    const result = await retryComposedLayout(p.id, partPop.id, uid);
    if (!result.ok) toast(result.message, "warn");
  } : void 0} />}
    {dssOpen && canEditDss && <DssPopup p={p} onClose={() => setDssOpen(false)} />}
    {sampleSelection && <SampleConfirmation p={p} selection={sampleSelection} onChange={setSampleSelection} onClose={cancelSample} onConfirm={confirmDss} />}
    {deck && <ProposalDeckPopup p={layoutProposalAt(deck.round)} readOnly={readOnly || archivedLayout(deck.round)} onClose={() => setDeck(null)} />}
    {!readOnly && draftPreviewOpen && <DraftPreview draft={draft} onClose={() => setDraftPreviewOpen(false)} />}
    {continueOpen && <Modal size="narrow" title="나의 대화로 이어갈까요?" onClose={() => setContinueOpen(false)} footer={<>
      <span className="sp" />
      <button type="button" className="btn" onClick={() => setContinueOpen(false)}>취소</button>
      <button type="button" className="btn btn-primary" onClick={ownConversation}>이어가기</button>
    </>} />}
    {peek.node}
  </>;
}
