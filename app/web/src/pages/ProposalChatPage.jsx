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
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { update } from '../repositories/proposals.js';
import { useJobsState } from '../repositories/jobs.js';
import { Icon, Modal, MentionEditor, partHue, toast } from '../components/common.jsx';
import { PartSheetsPopover, ProposalDeckPopup, partSheets } from '../components/proposal-deck.jsx';
import { MatchExplorer } from '../components/ctxexplorer.jsx';
import { SimIcon } from '../components/sim-icon.jsx';
import { StatusSlot } from '../components/feedback-popup.jsx';
import { MentionInline, tagMeta, tagHoverProps } from '../components/tagcard.jsx';
import { Thumb } from '../components/Thumbs.jsx';
import { useDetailPeek } from '../components/reference-detail.jsx';
import { PartBubble } from '../components/part-bubble.jsx';
import { FitSlide } from '../domain/slides/Slide.jsx';
import { storyParts, refInfo, ACTIVE_PRODUCTS, SOLUTIONS } from '../services/catalog.js';
import { inferIndustry, reqText } from '../services/search.js';
import { slidesOfScenario } from '../domain/templates/scenarios.js';
import { ovOf } from '../domain/templates/scenario_storyboard.js';
import { TOCS, loadTocContent } from '../domain/templates/toc_templates.js';
import { partKey, partLabel } from '../domain/templates/part_catalog.js';
import { partLook } from '../domain/templates/part_colors.js';
import { lookStyle } from '../domain/templates/part_looks.js';
import { savedRequirementSummary, requirementSourceKey } from '../domain/proposals/requirement-summary.js';
import { extractNotice } from '../services/match-extract.js';
import { partStatus, retryParts } from '../services/layout-compose.js';
import { dssOf } from '../services/dss.js';
import { exampleRefs, isChatProposal } from '../domain/proposals/chat.js';
import { useChatLogic, loadChatLogic, checkChatLogic, requestText } from '../services/proposal-chat/logic.js';
import { sendTurn, stopChat, useChatRun, liveStage, composeRunning, retryAnalysis, confirmFile, markRequested, chooseCompose, chooseSample, pickSample, pickedSample, finishCompose, resumeChat } from '../services/proposal-chat/engine.js';
import { industryOf, shownSamples, findSamples } from '../services/proposal-chat/samples.js';
import { ScenarioStoryboard } from './ScenariosPage.jsx';
import { SC } from '../domain/templates/scenarios.js';
import { openCustomerVoice } from '../components/customer-voice.jsx';
import { SourceDetailPopup } from '../components/requirement-source.jsx';
import { ensureProposalDecks } from '../repositories/chat-decks.js';
import '../styles/layout-compose.css';
import '../styles/proposal-chat.css';

const ACCEPT = '.pdf,.pptx,.ppsx,.docx,.xlsx,.xlsm,.csv,.txt,.md,.eml,.html';
const LOGIC_CHECK_MS = 2000;   // 열려 있는 대화가 관리자의 채팅 로직이 바뀌었는지 되묻는 간격
const MAX_FILES = 4;
const plainLen = (segs) => (segs || []).reduce((n, s) => n + (s.ref ? 2 : (s.t || '').trim().length), 0);

/** 이 제안서를 대화 화면으로 여는가 — 대화로 시작한 내 제안서. (공유받아 보는 사람에게는 Storyboard 읽기 화면) */
export const isChatScreen = (p) => isChatProposal(p) && !(p._share && !p._share.isOwner);

// ---------------------------------------------------------------- 답: 추천 질문
// 태그한 항목이 지금 고를 수 있는 것일 때만 보여 준다(판매 종료 · 관리자가 끈 제품 · 솔루션을 권하지 않는다)
const pickable = (ref) => { const [type, id] = String(ref).split(':'); return !!refInfo(ref) && (type === 'product' ? ACTIVE_PRODUCTS.some((x) => x.id === id) : type === 'solution' ? SOLUTIONS.some((x) => x.id === id) : true); };
const FollowIcon = () => <svg className="pc-follow-ic" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 5v7a3 3 0 0 0 3 3h11M15 11l4 4-4 4" /></svg>;
/** followup 질문 — 질문만 있는 버블(이름표나 설명 없음). 질문마다 테두리가 있는 채팅 버블이다. 누르면 그 질문(e)을 넘긴다. list: [{ kind, text, segs? }] */
function FollowList({ list, label, onPick, disabled }) {
  if (!list.length) return null;
  return (
    <ul className="pc-follow" aria-label={label}>
      {list.map((e) => (
        <li key={e.kind}>
          <button type="button" className="pc-follow-q" data-example={e.kind} data-example-tags={exampleRefs(e).length || undefined} disabled={disabled} onClick={() => onPick(e)}>
            <FollowIcon />
            <span>{e.segs ? e.segs.map((x, i) => (x.ref ? <MentionInline key={i} r={x.ref} /> : <React.Fragment key={i}>{x.t}</React.Fragment>)) : e.text}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
/** 시작 인사 아래의 추천 질문 */
function FollowUps({ onPick, disabled }) {
  const examples = useChatLogic().examples;   // 관리자 「채팅 로직 관리」의 추천 질문
  const list = useMemo(() => examples.filter((e) => exampleRefs(e).every(pickable)), [examples]);
  return <FollowList list={list} label="추천 질문" onPick={onPick} disabled={disabled} />;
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
function FileConfirm({ p, card, busy }) {
  const pending = p.chat.pending && p.chat.pending.kind === 'file' ? p.chat.pending : null;
  const answer = card.answer || null;
  const logic = useChatLogic();
  return (
    <div className="pc-confirm" aria-label={'첨부한 파일이 ' + (logic.fileNames[card.kind] || '') + '인지 확인'} data-file-kind={card.kind}>
      <FileChips files={card.files || []} />
      <div className="pc-actions">
        <ChoiceButton primary on={!!answer && answer.yes} done={!!answer} disabled={busy || !pending} data-file-yes="" onClick={() => confirmFile(p.id)}>{logic.yes}</ChoiceButton>
      </div>
    </div>
  );
}
/** 지원하지 않는 말 — 정해진 문장 아래 「기능 요청하기」. 「사용자님의 목소리」 창을 그 말로 채워 열고, 보내면 이 버튼에 표시가 남는다 */
function OthersAction({ p, m, card }) {
  const { others } = useChatLogic();   // 버튼을 둘지 · 버튼 이름 · 요청 글의 머리말은 관리자 「채팅 로직 관리」가 정한다
  const ask = () => openCustomerVoice({ kind: 'feature_request', text: requestText(card.ask), onSent: () => markRequested(p.id, m.id) });
  if (!others.button && !card.intent && !card.sent) return null;
  return (
    <div className="pc-actions">
      <ChoiceButton on={!!card.sent} done={!!card.sent} data-feature-request="" onClick={ask}>{!card.sent && <Icon name="chat" size={15} />}{others.label}</ChoiceButton>
    </div>
  );
}
/** DSS 추천 질문의 답 — 고른 것마다 @태그 + 이 질문에 맞는 이유, 그 아래 맞는 샘플 사례의 첫 장(누르면 미리 보기 — 보기만 한다) */
function RecommendReply({ card, peek, onPreview }) {
  const picks = (card.picks || []).filter((x) => tagMeta(x.ref));
  const samples = (card.samples || []).map((id) => SC[id]).filter(Boolean).slice(0, 2);
  return (
    <>
      {picks.length > 0 && (
        <ul className="pc-b pc-picks" aria-label="추천하는 제품 · 솔루션">
          {picks.map((x) => <li key={x.ref} data-pick={x.ref}><MentionInline r={x.ref} peek={peek} /><span>{x.why}</span></li>)}
        </ul>
      )}
      {samples.length > 0 && <div className="pc-sample-list" aria-label="맞는 샘플 사례">{samples.map((s) => <SampleCard key={s.id} item={{ s }} picked={false} onPreview={(sc) => onPreview(sc, false)} />)}</div>}
    </>
  );
}

// ---------------------------------------------------------------- 답: 요약 (이름표 없이 글만)
function useTocReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; loadTocContent().then(() => on && setReady(true), () => {}); return () => { on = false; }; }, []);
  return ready;
}
function SummaryReply({ p, busy, onDetail }) {
  useTocReady();
  const result = savedRequirementSummary(p), state = p.requirementSummary;
  const error = state && state.status === 'error' && state.sourceKey === requirementSourceKey(p) ? state.error || '요약을 만들지 못했어요.' : '';
  // 요약을 아직 읽지 못했다(다른 기기에서 막 열었거나 다시 만드는 중) — 빈 줄 대신 자리만 보여 준다
  if (!result && !error) return <div className="pc-b pc-summary wait" aria-busy="true" aria-label="요약을 불러오는 중"><i className="shimmer" /><i className="shimmer" /></div>;
  const ind = industryOf(p);
  const deck = p.chat.deck && p.chat.deck.base ? p.chat.deck : null;
  const requirements = result ? result.summary.requirements.slice(0, 3) : [];
  const industry = ind.verticalName || ind.name;
  const files = p.req.files || []; // 첨부한 파일(요구서 · 올린 제안서) — 「상세」에서 읽은 내용과 원본을 본다
  return (
    <div className="pc-b pc-summary" aria-label="요구사항 요약">
      {result && <p className="pc-overview">{result.summary.overview.text}</p>}
      {requirements.length > 0 && <ul className="pc-req">{requirements.map((x, i) => <li key={i}>{x.text}</li>)}</ul>}
      {result && (p.customer || industry || deck || files.length > 0) && (
        <div className="pc-meta" aria-label="고객사 · 업종">
          {p.customer && <span className="pc-chip"><em>고객사</em>{p.customer}</span>}
          {industry && <span className="pc-chip" data-industry={ind.vertical || ''}><em>업종</em>{industry}</span>}
          {deck && <span className="pc-chip" title={deck.name}><em>옮긴 제안서</em>{`목차 ${deck.parts.length}개 · ${deck.slides - deck.skipped - (deck.over || 0)}장`}</span>}
          {files.length > 0 && <button type="button" className="pc-chip pc-detail" data-source-detail="" onClick={onDetail} title="읽은 내용과 원본 파일 보기"><Icon name="doc" size={13} />상세</button>}
        </div>
      )}
      {error && <p className="pc-error" role="alert"><Icon name="alert" size={13} />{error}<button type="button" className="btn btn-sm" disabled={busy} onClick={() => retryAnalysis(p.id)}><Icon name="refresh" size={13} />다시 시도</button></p>}
    </div>
  );
}

// ---------------------------------------------------------------- 답: DSS 결과 (나누지 않고 한 줄로 — 타일은 사진이고 이름은 그 위에 얹는다 · 「+」로 바꾼다)
function DssTile({ r, peek }) {
  const m = tagMeta(r);
  if (!m) return null;
  return (
    <div className={'pc-item ' + m.type} data-item={r} tabIndex={peek ? 0 : undefined} {...tagHoverProps(peek, r)} {...(peek && peek.detailProps ? peek.detailProps(r) : {})} title={m.name + ' · ' + m.line}>
      <Thumb r={r} />
      <b>{m.name}</b>
    </div>
  );
}
function DssReply({ p, peek, busy, onEdit }) {
  const d = dssOf(p);
  const refs = [...d.products.map((id) => 'product:' + id), ...d.solutions.map((id) => 'solution:' + id), ...d.services.map((id) => 'solution:' + id)];
  const notice = extractNotice(p);
  const editable = liveStage(p) === 'ready'; // 구성하기 전에만 바꾼다(구성한 뒤에는 내용을 고쳐 말하면 다시 고를 수 있다)
  return (
    <>
      <div className="pc-b" data-dss-text="">{refs.length ? 'DSS 결과입니다.' : notice ? notice.text : '요구사항에서 찾은 제품 · 솔루션이 없어요.'}</div>
      {(refs.length > 0 || editable) && (
        <div className="pc-items" aria-label="제품 · 솔루션 · 서비스">
          {refs.map((r) => <DssTile key={r} r={r} peek={peek} />)}
          {editable && <button type="button" className="pc-item-add" data-dss-edit="" disabled={busy} onClick={onEdit} aria-label="제품 · 솔루션 · 서비스 바꾸기" title="제품 · 솔루션 · 서비스 바꾸기"><Icon name="plus" size={22} stroke={2.2} /></button>}
        </div>
      )}
      {refs.length > 0 && notice && <p className="pc-note">{notice.text}</p>}
    </>
  );
}
/** DSS 바꾸기 팝업 — Storyboard 매칭 팝업과 같은 탐색기(누르는 즉시 연결 · 다시 누르면 해제). 닫으면 위의 DSS 답이 바뀐 대로 보인다 */
function DssPopup({ p, onClose }) {
  const ind = p.ind || inferIndustry(reqText(p));
  return (
    <Modal size="xwide ex-modal pc-dss-modal" bodyClass="mbody ex-mbody pc-dss-body" title="제품 · 솔루션 · 서비스" onClose={onClose}
      footer={<><span className="sp" /><button className="btn btn-primary" data-dss-done="" onClick={onClose}><Icon name="check" size={15} stroke={2.4} />확인</button></>}>
      <MatchExplorer p={p} ind={ind} focus={null} />
    </Modal>
  );
}

// ---------------------------------------------------------------- 답: 활용할 만한 샘플 (첫 장만 — 이름 없음. 누르면 미리 보기, 거기서 「선택」)
function SampleCard({ item, picked, onPreview }) {
  const { s } = item;
  const first = useMemo(() => slidesOfScenario(s)[0], [s.id]);
  return (
    <button type="button" className={'pc-sample' + (picked ? ' on' : '')} data-sample={s.id} aria-pressed={picked} onClick={() => onPreview(s)} aria-label={s.title + ' 미리 보기'}>
      <span className="pc-sample-th">{first && <FitSlide f={first.f} ov={ovOf(s.id, 0, first.f)} lazy />}</span>
      {picked && <span className="pc-sample-ck" aria-hidden="true"><Icon name="check" size={15} stroke={3} /></span>}
    </button>
  );
}
function SamplesReply({ p, busy, onPreview }) {
  useTocReady();
  const key = requirementSourceKey(p);
  const samples = p.chat.samples, list = shownSamples(p);
  const stage = liveStage(p);
  const canAct = stage === 'ready' && !busy;
  // 구성을 시작한 뒤(구성 중 · 끝남)에는 그때 고른 길을 버튼과 샘플에 표시한다 — 고른 것을 따로 말이나 답으로 남기지 않는다(사용자 지시 2026-11-27).
  //   표시는 체크와 옅은 강조 바탕뿐이다(「선택됨」 같은 글을 붙이지 않는다). 내용을 고쳐 다시 고르는 단계(ready)로 돌아가면 표시는 걷힌다.
  const plan = stage === 'composing' || stage === 'done' ? p.chat.plan : null;
  const chose = plan ? (plan.kind === 'sample' ? 'sample' : 'none') : null;
  const pick = chose ? (chose === 'sample' ? plan.scenario : null) : pickedSample(p);
  const error = samples && samples.status === 'error' && samples.key === key;
  const choice = (kind, label, attrs, primary, enabled, onClick) => {
    const on = chose === kind;
    return (
      <button type="button" className={'btn pc-go' + (on ? ' on' : primary && !chose ? ' btn-primary' : '')} disabled={!!chose || !enabled} aria-pressed={chose ? on : undefined} {...attrs} onClick={onClick}>
        {on && <Icon name="check" size={15} stroke={2.6} />}{label}
      </button>
    );
  };
  return (
    <>
      <div className="pc-b" data-samples-text="">{list.length ? '활용할 만한 샘플입니다.' : '활용할 만한 샘플을 찾지 못했어요.'}</div>
      {list.length > 0 && <div className="pc-sample-list" aria-label="활용할 만한 샘플">{list.map((item) => <SampleCard key={item.id} item={item} picked={pick === item.id} onPreview={onPreview} />)}</div>}
      {error && <p className="pc-error" role="alert"><Icon name="alert" size={13} />{samples.error || '샘플을 찾지 못했어요.'}<button type="button" className="btn btn-sm" disabled={busy} onClick={() => findSamples(p.id, { force: true })}><Icon name="refresh" size={13} />다시 찾기</button></p>}
      <div className="pc-actions pc-sample-go">
        {list.length > 0 && choice('sample', '선택한 샘플 활용하기', { 'data-use-picked': '' }, true, canAct && !!pick, () => chooseSample(p.id))}
        {choice('none', list.length ? '활용하지 않기' : '바로 구성하기', { 'data-compose': 'basic' }, !list.length, canAct, () => chooseCompose(p.id))}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- 답: 구성 — 목차 흐름만
const STATE_TEXT = { queued: '대기', running: '구성 중', done: '완료', empty: '비움', error: '실패' };
/** parts: [{ id, type, name, agent? }] · statusOf(part) → 'queued' | 'running' | 'done' | 'empty' | 'error' · onPart(id, 버블 요소): 끝난 목차의 장 보기(없으면 누를 수 없다) */
function PartFlow({ parts, statusOf, onPart, open }) {
  return (
    <div className="lyt-card lyt-go-flow pc-flow" style={{ '--lyt-n': Math.max(4, parts.length) }}>
      <ol className="tocmf lyt-flow" aria-label={'목차 ' + parts.length + '개'}>
        {parts.map((s) => {
          const key = partKey(s), look = key ? partLook(key, TOCS[key] && TOCS[key].look) : undefined;
          const st = statusOf(s) || 'done';
          const name = (key && partLabel(key)) || s.name || '이름 없는 목차';
          const can = !!onPart && st === 'done' && (s.layouts || []).length > 0;
          // 끝난 목차는 버블 칸 어디를 눌러도 열린다(원 · 이름 · 그 둘레) — 안쪽 버튼은 키보드로도 누를 수 있다
          return (
            <li key={s.id} className={'tocmf-i pb-mini ' + partHue(s.type) + ' st-' + st + (can ? ' can' : '') + (open === s.id ? ' on' : '')} style={lookStyle(look)} data-part={key || s.id} data-part-id={s.id} data-state={st}
              onClick={can ? (e) => onPart(s.id, e.currentTarget) : undefined}>
              <PartBubble part={{ type: s.type, name, done: st === 'done' || st === 'empty', look }} name={name} busy={st === 'running'}
                onClick={can ? (e) => { e.stopPropagation(); onPart(s.id, e.currentTarget.closest('.tocmf-i')); } : undefined} label={can ? name + ' 장표 ' + s.layouts.length + '장 보기' : undefined} expanded={can ? open === s.id : undefined} />
              {st !== 'done' && <span className="pc-part-st">{STATE_TEXT[st] || ''}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
function ComposeFlow({ p, run, onPart, openPart }) {
  useJobsState();
  const plan = p.chat.plan || {};
  const running = composeRunning(p);
  const sample = plan.kind === 'sample' || plan.kind === 'restore'; // 놓인 장이 곧 완료다(자동 구성의 장마다 상태가 없다)
  // 샘플을 들이는 동안에는 목차가 아직 제안서에 놓이지 않았다 — 엔진이 알려 주는 샘플의 목차로 진행을 보여 준다(끝난 목차는 자기 장을 들고 있어 바로 눌러 볼 수 있다)
  const preview = run && (run.busy === 'sample' || run.busy === 'restore') ? run.flow : null;
  const parts = preview || storyParts(p);
  const status = (s) => (preview ? s.state : sample ? 'done' : partStatus(p, s.id) || ((s.layouts || []).length ? 'done' : 'queued'));
  const failed = preview || sample ? [] : parts.filter((s) => status(s) === 'error');
  return (
    <div className="pc-compose" aria-label="제안서 구성" aria-busy={running || undefined} data-compose-state={running ? 'running' : failed.length ? 'failed' : 'done'}>
      {parts.length > 0 ? <PartFlow parts={parts} statusOf={status} onPart={onPart} open={openPart} />
        : running && <div className="lyt-card lyt-go-flow pc-flow wait" aria-hidden="true"><i className="shimmer" /><i className="shimmer" /><i className="shimmer" /><i className="shimmer" /></div>}
      {failed.length > 0 && !running && (
        <p className="pc-error" role="alert"><Icon name="alert" size={13} />목차 {failed.length}개를 구성하지 못했어요.
          <button type="button" className="btn btn-sm" onClick={async () => { const r = await retryParts(p.id, failed.map((x) => x.id)); if (!r.ok) toast(r.message, 'warn'); }}><Icon name="refresh" size={13} />다시 구성</button></p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- 메시지
function UserText({ m, peek }) {
  return <>{(m.segs || []).map((s, i) => (s.ref ? <MentionInline key={i} r={s.ref} peek={peek} /> : <React.Fragment key={i}>{s.t}</React.Fragment>))}</>;
}
function Message({ p, m, last, run, busy, blocked, viewable, peek, onExample, onPreview, onDeck, onPart, openPart, onDssEdit, onDetail }) {
  const { deckUses } = useChatLogic();   // 「어떻게 활용할까요?」 아래에 놓는 말(관리자 「채팅 로직 관리」)
  if (m.role === 'user') {
    return (
      <div className="pc-msg me" data-role="user">
        <div className="pc-b">
          {plainLen(m.segs) > 0 && <UserText m={m} peek={peek} />}
          {m.files && m.files.length > 0 && <FileChips files={m.files} />}
        </div>
      </div>
    );
  }
  const card = m.card;
  return (
    <div className={'pc-msg bot' + (m.error ? ' err' : '')} data-role="assistant" data-card={card ? card.type : undefined}>
      <span className="pc-av" aria-hidden="true">W</span>
      <div className="pc-b-w">
        {(m.text || m.error) && <div className="pc-b" role={m.error ? 'alert' : undefined}>{m.error ? <><Icon name="alert" size={14} />{m.error}</> : m.text}</div>}
        {card && card.type === 'examples' && <FollowUps onPick={onExample} disabled={blocked} />}
        {card && card.type === 'file-intent' && <FileIntentCard card={card} />}
        {card && card.type === 'file-confirm' && <FileConfirm p={p} card={card} busy={busy} />}
        {card && card.type === 'deck-use' && <FollowList list={deckUses} label="제안서를 활용하는 방법" onPick={onExample} disabled={blocked || !(p.chat.pending && p.chat.pending.kind === 'deck_use')} />}
        {card && card.type === 'others' && <OthersAction p={p} m={m} card={card} />}
        {card && card.type === 'recommend' && <RecommendReply card={card} peek={peek} onPreview={onPreview} />}
        {card && card.type === 'summary' && <SummaryReply p={p} busy={busy} onDetail={onDetail} />}
        {card && card.type === 'dss' && <DssReply p={p} peek={peek} busy={busy} onEdit={onDssEdit} />}
        {card && card.type === 'samples' && <SamplesReply p={p} busy={busy} onPreview={(sc) => onPreview(sc, true)} />}
        {card && card.type === 'compose' && <ComposeFlow p={p} run={last ? run : null} onPart={onPart} openPart={openPart} />}
        {card && card.type === 'deck' && <button type="button" className="btn btn-primary pc-go" data-open-deck="" disabled={!viewable} onClick={() => onDeck()}><Icon name="panel" size={15} />장표 보기</button>}
      </div>
    </div>
  );
}
const BUSY_NOTE = { reading: '파일을 읽는 중', thinking: '', deck: '제안서를 읽는 중', analysis: '', recommend: '맞는 샘플 사례와 제품을 찾는 중' };
const HELD = new Set(['analysis', 'sample', 'compose', 'restore', 'recommend', 'deck']); // 턴이 끝난 뒤에도 이어지는 일 — 그동안은 입력칸을 잠근다

// ---------------------------------------------------------------- 화면
export function ProposalChat({ p, go }) {
  const run = useChatRun(p.id);
  useJobsState(); // 구성 작업의 상태가 바뀌면 다시 그린다(입력칸 잠금 · 끝난 뒤의 「장표 보기」)
  const peek = useDetailPeek(p);
  const [draft, setDraft] = useState([]);
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState(null);     // 샘플 미리 보기 — { s, pick: 샘플 답에서 열었다(「선택」할 수 있다) }
  const [detail, setDetail] = useState(false);       // 요약 답의 「상세」 팝업
  const [, setDecks] = useState(0);                  // 복원한 제안서의 장을 등록하면 다시 그린다
  const [deck, setDeck] = useState(null);       // 장표 팝업 — { uid: 처음 보여 줄 장(없으면 표지) }
  const [partPop, setPartPop] = useState(null); // 목차 버블 자리의 팝업 — { id, el }
  const [dssOpen, setDssOpen] = useState(false); // DSS 바꾸기 팝업
  const listRef = useRef(null), fileRef = useRef(null), footRef = useRef(null), follow = useRef(true);
  const msgs = p.chat.msgs;
  const stage = liveStage(p);
  const composing = composeRunning(p);
  const typing = run && !['compose', 'sample', 'restore'].includes(run.busy);
  const sending = !!run && !HELD.has(run.busy);
  // 한 번에 한 가지: 턴이 오가는 동안에는 보내지 않고(적을 수는 있다), 답이 이어지는 동안 · 구성하는 동안에는 입력칸을 잠근다
  const blocked = composing || (!!run && HELD.has(run.busy));
  const locked = !!run || blocked;
  const viewable = !composing && p.parts.some((s) => (s.layouts || []).length > 0); // 장표는 구성하는 동안에는 볼 수 없다(다시 구성하는 동안의 예전 「장표 보기」도)
  // 버블을 눌러 볼 그 목차의 장 — 샘플을 들이는 동안에는 엔진이 들고 있는 끝난 목차의 장(제안서에 놓이기 전)
  const popSheets = partPop ? partSheets(p, partPop.id, run && (run.busy === 'sample' || run.busy === 'restore') ? run.flow : null) : null;
  useEffect(() => { if (partPop && !popSheets) setPartPop(null); }, [partPop, popSheets]);
  useEffect(() => { if (stage !== 'ready') setDssOpen(false); }, [stage]); // 구성을 시작하면 DSS 는 더 바꾸지 않는다
  const pickExample = (e) => {
    if (blocked) return;
    setDraft(e.segs || [{ t: e.text }]);
    if (e.file && fileRef.current) fileRef.current.click(); // 파일이 있어야 하는 질문 — 파일 고르기를 함께 연다
  };
  useEffect(() => { resumeChat(p.id); }, [p.id]);
  // 올린 제안서의 장표를 살려 쓴 제안서 — 복원한 장을 레이아웃으로 등록해야 그려진다(보관한 복원본을 읽는다)
  useEffect(() => { let on = true; ensureProposalDecks(p).then((n) => { if (on && n) setDecks((v) => v + 1); }, () => {}); return () => { on = false; }; }, [p.id, p.parts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // 관리자가 정한 채팅 로직(인사 · 추천 질문 · 버튼 · 켜 둔 종류 …)을 받아 온다 — 화면으로 돌아올 때, 그리고 보이는 동안 LOGIC_CHECK_MS 마다 바뀌었는지 되묻는다
  //   (관리자 「채팅 로직 관리」에서 켜고 끈 것이 열려 있는 대화에 바로 보인다)
  useEffect(() => {
    void loadChatLogic({ force: true });
    const again = () => { if (!document.hidden) void loadChatLogic({ force: true }); };
    const timer = setInterval(() => { if (!document.hidden) void checkChatLogic(); }, LOGIC_CHECK_MS);
    document.addEventListener('visibilitychange', again);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', again); };
  }, []);
  const { attach } = useChatLogic();   // 받는 파일 종류가 없으면(관리자가 첨부를 끔) 첨부 버튼 · 끌어 놓기를 두지 않는다
  useEffect(() => { if (!attach) setFiles((list) => (list.length ? [] : list)); }, [attach]);
  // 잠긴 동안에는 입력칸 전체가 쉰다(inert) — 적거나 붙이거나 보낼 수 없다. (속성이 아니라 DOM 값으로 건다 — React 판에 따라 inert 속성을 다르게 다룬다)
  useLayoutEffect(() => { if (footRef.current) footRef.current.inert = blocked; }, [blocked]);
  // 구성이 끝나면 「장표 보기」 답을 놓는다(한 번만 — engine.js finishCompose)
  useEffect(() => { if (!composing && !run && p.chat.stage === 'composing') finishCompose(p.id); }, [composing, !!run, p.chat.stage, p.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const el = listRef.current; if (el && follow.current) el.scrollTop = el.scrollHeight; }, [msgs.length, run && run.text, run && run.note, run && run.flow, p.requirementSummary, p.chat.samples, p.parts.length]);
  const openDeck = (uid = null) => { if (!viewable) return; setPartPop(null); setDeck({ uid }); };
  useEffect(() => { if (composing) setDeck(null); }, [composing]); // 다시 구성하기 시작하면 열어 둔 장표 팝업도 닫는다
  const addFiles = (list) => {
    const next = [...files, ...Array.from(list || [])].slice(0, MAX_FILES);
    if (files.length + (list ? list.length : 0) > MAX_FILES) toast(`파일은 한 번에 ${MAX_FILES}개까지 올릴 수 있어요.`, 'warn');
    setFiles(next);
  };
  const send = async () => {
    if (locked || (plainLen(draft) < 1 && !files.length)) return;
    const segs = draft, attached = files;
    setDraft([]); setFiles([]); follow.current = true;
    await sendTurn(p.id, segs, attached);
  };
  const hint = blocked ? (composing || (run && run.busy !== 'analysis') ? '구성이 끝나면 이어서 입력할 수 있어요' : '답변이 끝나면 이어서 입력할 수 있어요')
    : stage === 'intake' ? '고객 상황 · 요구사항을 적어 주세요 · @로 제품 · 솔루션 · 서비스 · 사례 태그' : '내용을 더하거나 바꿀 것을 적어 주세요 · @로 자료 태그';
  const canDrop = !blocked && attach;
  return (
    <>
      <header className="topbar pr-top">
        <div className="pr-title">
          <label className="sr" htmlFor="pr-title">제안서 이름</label>
          <input id="pr-title" className="title-in" value={p.title} title={p.title} onChange={(e) => update(p.id, (d) => { d.title = e.target.value; })} onBlur={(e) => { if (!e.target.value.trim()) update(p.id, (d) => { d.title = '새 제안서'; }); }} />
        </div>
        <div className="pr-status"><StatusSlot root /></div>
        <div className="top-right" />
      </header>
      <div className={'pc' + (over ? ' over' : '')} data-chat-stage={stage} data-chat-blocked={blocked ? '' : undefined}
        onDragOver={(e) => { if (canDrop && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) { e.preventDefault(); setOver(true); } }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setOver(false); }}
        onDrop={(e) => { if (canDrop && e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); } }}>
        <div className="pc-list" ref={listRef} role="log" aria-live="polite" aria-busy={locked || undefined}
          onScroll={() => { const el = listRef.current; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
          {msgs.map((m, i) => <Message key={m.id} p={p} m={m} last={i === msgs.length - 1} run={run} busy={locked} blocked={blocked} viewable={viewable} peek={peek}
            onExample={pickExample} onPreview={(s, pick) => setPreview({ s, pick })} onDeck={openDeck} onDssEdit={() => setDssOpen(true)} onDetail={() => setDetail(true)}
            onPart={(id, el) => setPartPop((v) => (v && v.id === id ? null : { id, el }))} openPart={partPop ? partPop.id : null} />)}
          {typing && (
            <div className="pc-msg bot" data-role="assistant" data-typing={run.busy}>
              <span className="pc-av" aria-hidden="true">W</span>
              <div className="pc-b-w">
                <div className="pc-b">{run.text ? <>{run.text}<i className="pc-caret" /></> : <span className="pc-typing" aria-label="답하는 중"><i /><i /><i /></span>}</div>
                {(run.note || BUSY_NOTE[run.busy]) && <span className="pc-state" role="status"><span className="spin" aria-hidden="true" />{run.note || BUSY_NOTE[run.busy]}</span>}
              </div>
            </div>
          )}
        </div>
        <div ref={footRef} className={'pc-foot' + (blocked ? ' held' : '')} aria-disabled={blocked || undefined}>
          {files.length > 0 && (
            <ul className="pc-files pick" aria-label="올릴 파일">
              {files.map((f, i) => (
                <li key={f.name + i} className="pc-file"><Icon name="file" size={13} /><span>{f.name}</span>
                  <button type="button" aria-label={f.name + ' 빼기'} onClick={() => setFiles(files.filter((_, k) => k !== i))}><Icon name="x" size={11} stroke={2.6} /></button></li>
              ))}
            </ul>
          )}
          <div className="pc-comp">
            {attach && <button type="button" className="pc-attach" aria-label="파일 첨부" title="파일 첨부 — PDF · PPTX · DOCX · Excel" onClick={() => fileRef.current.click()}><Icon name="clip" size={18} /></button>}
            {attach && <input ref={fileRef} type="file" multiple hidden accept={ACCEPT} onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />}
            <MentionEditor id="pc-ed" label="제안 내용 입력" describedBy="pc-hint" value={draft} onChange={setDraft} onEnter={send} peek={peek}
              mentionOptions={{ includeAll: true }} placeholder={hint} />
            {sending && run.ctrl
              ? <button type="button" className="pc-send stop" onClick={() => stopChat(p.id)} aria-label="멈추기" title="멈추기"><SimIcon name="stop" size={12} /></button>
              : <button type="button" className="pc-send" disabled={locked || (plainLen(draft) < 1 && !files.length)} onClick={send} aria-label="보내기" title="보내기"><SimIcon name="send" size={16} /></button>}
          </div>
          <p className="pc-hint" id="pc-hint"><SimIcon name="at" size={13} /><span><b>@</b>{attach ? '로 제품 · 솔루션 · 서비스 · 사례를 태그하고, 클립으로 RFP나 기존 제안서(PDF · PPTX)를 올릴 수 있어요.' : '로 제품 · 솔루션 · 서비스 · 사례를 태그할 수 있어요.'}</span></p>
        </div>
      </div>
      {/* 미리 보기에서는 샘플을 따로 복사하지 않는다(onUse) — 「선택」은 이 샘플을 고르고 닫는다(고를 수 있는 단계일 때). 아니면 보기만 한다 */}
      {preview && <ScenarioStoryboard key={preview.s.id} s={preview.s} go={go} onClose={() => setPreview(null)}
        onUse={preview.pick && stage === 'ready' && !locked ? (s) => pickSample(p.id, s.id) : false} />}
      {detail && <SourceDetailPopup p={p} onClose={() => setDetail(false)} />}
      {partPop && popSheets && <PartSheetsPopover key={partPop.id} id={partPop.id} name={popSheets.name} sheets={popSheets.sheets} anchor={partPop.el} onClose={() => setPartPop(null)} />}
      {dssOpen && <DssPopup p={p} onClose={() => setDssOpen(false)} />}
      {deck && <ProposalDeckPopup p={p} start={deck.uid} onClose={() => setDeck(null)} />}
      {peek.node}
    </>
  );
}
