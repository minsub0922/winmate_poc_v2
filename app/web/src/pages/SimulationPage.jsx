const MENU_LABELS = { simulation: "제안 시뮬레이션" };
import { useWorkContext } from "../services/customer-voice-context.js";
import {FeedbackPopup} from '../components/feedback-popup.jsx';
import { runBackgroundOperation } from "../services/background-operations.js";
import { useJobsState, startLocalJob, finishLocalJob, isTerminal } from "../repositories/jobs.js";
import { editableRequirementText, RequirementPreviewBody, requirementPreviewText } from "../components/requirement-preview-body.jsx";
import { requireLogin, useSession } from "../api/session.js";
// B2B 전략 시뮬레이션 (BETA) — 특정 요구사항을 두고 최종 제안 대상자(고객)와 채팅으로 전략을 시험한다.
//   설정: 요구사항(예시 · 내 제안서 · 직접 입력) + 난이도 3단계(호의적 · 첫 고객 · 까다로운 고객) + 고객사 프로필
//   대화: 고객 대사 스트리밍, @로 제품 · 솔루션 · 유관사례 언급, 입력창 위 추천 답변 3개
//   오른쪽: 고객 만족도 · 제안 품질('제안서 검토' 기준 대표 4개 · 마우스를 올리면 상세) · 참고할 샘플 버티컬 시나리오
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from 'react-dom';
import { DeleteButton, Icon, MentionEditor, AddRefInput, Modal, toast, fmtWhen } from '../components/common.jsx';
import { ProposalPrompt, promptLength, usePromptAttachments } from "../components/proposal-prompt.jsx";
import { LockTip } from "../components/lock-tip.jsx";
import { MentionInline } from "../components/tagcard.jsx";
import { DssChip } from "../components/match-area.jsx";
import { useDetailPeek } from '../components/reference-detail.jsx';
import { SimulationScenarioStoryboard as ScenarioStoryboard } from "../components/simulation-scenario.jsx";
import { FitSlide } from '../domain/slides/Slide.jsx';
import { Thumb } from '../components/Thumbs.jsx';
import { tagMeta } from "../components/tagcard.jsx";
import { IND, INDUSTRIES, L as LAYOUT } from '../services/catalog.js';
import { useStore, createProposal, getProposal, update, seg, segPlain, segRefs, uid } from "../repositories/proposals.js";
import { REQ_TYPES, SC } from "../domain/templates/scenarios.js";
import { ovOf } from '../domain/templates/scenario_storyboard.js';
import { CR } from '../domain/review/criteria-v1.js';
import { savedRequirementSummary } from "../domain/proposals/requirement-summary.js";
import { LEVELS, LV, SIM_STAGES, STAGE_IX, PRESETS, emptySetup, setupFromScenario, setupFromProposal, buildProfile, setupText, setupRefs, josa, personaOf, personaForLevel, PERSONAS, PERSONA_LEVEL_FIELDS } from "../domain/simulation/profile.js";
import { usePersonas, getPersona, personaFields, addPersona, updatePersona, deletePersona } from "../repositories/personas.js";
import { useSimulationExamples, saveSimulationExample } from "../repositories/simulation-examples.js";
import { LOOKS, LOOK, SKINS, HAIRS, SUITS, GLASSES, skinOf, hairOf, suitOf, tweak } from '../domain/simulation/looks.js';
import { Portrait } from '../components/persona.jsx';
import { resolveExpression } from '../domain/simulation/expression.js';
import { CHAT_DESC, critName, aggregate, band, similarScenarios, mentionedRefs, textToSegs } from "../domain/simulation/score.js";
import { turnErrorText, completeSuggestions, sharedSkillSources, suppliedRefs } from "../domain/simulation/engine.js";
import { runSimulationTurn } from "../domain/simulation/run-turn.js";
import { sellerReplies } from "../domain/simulation/seller-replies.js";
import { applyTurnEvaluation, applyTurnSuggestions } from "../domain/simulation/turn-state.js";
import { SIMULATION_SKILLS, SIMULATION_SKILL, skillRequest, skillDraftSegments } from '../domain/simulation/skills.js';
import { SimulationSkillResult, SimulationSkillModal } from '../components/simulation-skill.jsx';
import { useSims, getSim, putSim, patchSim, deleteSim, newSim } from '../repositories/simulations.js';
import { extractSimulationPriorities, extractSimulationSetup, generateSimulationPersona, savedSimulationPriorities } from "../services/simulation-setup.js";
import { attachmentsText } from "../services/attachments.js";
import { dssOf, dssRefs } from "../services/dss.js";
import { loadChatLogic, useChatLogic } from "../services/proposal-chat/logic.js";

import { SimIcon } from '../components/sim-icon.jsx';
export { SimIcon };
import "../services/simulation-background.js";
const indName = (code) => (code && IND[code] ? IND[code].name : '');
const plainLen = (segs) => (segs || []).map((s) => (s.t != null ? s.t : 'x')).join('').trim().length;

// ---------- hover / focus popover ----------
function Tip({ content, children, className = "", label, width, interactive = false, as = "div", focusable = true, onClick }) {
  const ref = useRef(null);
  const timer = useRef(null);
  const boxHovered = useRef(false);
  const id = useId();
  const [rect, setRect] = useState(null);
  const show = () => {
    clearTimeout(timer.current);
    if (!rect) timer.current = setTimeout(() => ref.current && setRect(ref.current.getBoundingClientRect()), 110);
};
  const hide = useCallback(() => {
    clearTimeout(timer.current);
    boxHovered.current = false;
    setRect(null);
  }, []);
  const leave = () => {
    if (!interactive || !rect) return hide();
    clearTimeout(timer.current);
    timer.current = setTimeout(hide, 220);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!interactive || !rect) return;
    const dismiss = (event) => {
      if (event.key === "Escape") hide();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [interactive, rect, hide]);
  const Tag = as;
  return <>
    <Tag ref={ref} className={"sim-tip " + className} tabIndex={focusable ? 0 : void 0} aria-label={label} aria-describedby={interactive && rect ? id : void 0} type={as === "button" ? "button" : void 0} onClick={onClick && (() => {
    hide();
    onClick();
  })} onMouseEnter={show} onMouseLeave={leave} onFocus={show} onBlur={() => {
    if (!boxHovered.current) hide();
  }} onMouseDown={interactive ? void 0 : hide}>
      {children}
    </Tag>
    {rect && createPortal(<TipBox rect={rect} width={width} id={interactive ? id : void 0} onMouseEnter={interactive ? () => {
    clearTimeout(timer.current);
    boxHovered.current = true;
  } : void 0} onMouseLeave={interactive ? () => {
    boxHovered.current = false;
    leave();
  } : void 0}>
      {typeof content === "function" ? content() : content}
    </TipBox>, document.body)}
  </>;
}
function TipBox({ rect, children, width = 330, id, onMouseEnter, onMouseLeave }) {
  const ref = useRef(null);
  const W = Math.min(width, window.innerWidth - 24);
  const [pos, setPos] = useState({ left: -9999, top: -9999, width: W });
  useLayoutEffect(() => {
    const vw = window.innerWidth, vh = window.innerHeight;
    const h = ref.current ? ref.current.offsetHeight : 240;
    let left, top;
    if (rect.left - W - 12 >= 12) {
      left = rect.left - W - 12;
      top = rect.top;
    } else if (rect.right + W + 12 <= vw - 12) {
      left = rect.right + 12;
      top = rect.top;
    } else {
      left = Math.max(12, Math.min(vw - W - 12, rect.left));
      top = rect.bottom + 8 + h <= vh - 12 ? rect.bottom + 8 : rect.top - h - 8;
    }
    top = Math.max(12, Math.min(top, vh - h - 12));
    setPos({ left, top, width: W });
  }, [rect, W]);
  return <div ref={ref} id={id} className={id ? "sim-pop sim-pop-profile" : "sim-pop"} style={pos} role="tooltip" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
    {children}
  </div>;
}

// ---------- shared bits ----------
function LevelBadge({ level, small }) {
  const L = LV[level];
  return <span className={'sim-lv lv-' + level + (small ? ' sm' : '')}><b className="num">{level}</b>{L.name}</span>;
}
const BASE_MOOD = { 1: '호의', 2: '중립', 3: '의심' };
function Avatar({ pf, size = 36, mood, satisfaction }) {
  return <span className={'sim-av lv-' + pf.level} style={{ width: size, height: size }} aria-hidden="true"><Portrait who={personaOf(pf)} mood={mood || BASE_MOOD[pf.level]} satisfaction={satisfaction} size={size} /></span>;
}
function Bar({ v, cls = '' }) { return <span className={'sim-bar ' + cls}><i style={{ width: (v == null ? 0 : v) + '%' }} /></span>; }
const bandCls = (v) => 'b-' + band(v).k;

function ProfileCard({ pf, level, compact = false, mood, satisfaction }) {
    const L = { ...LV[level], ...pf.lv };
  const per = personaOf(pf);
  const age = pf.age || per.age, career = pf.career || per.career, traits = pf.traits || per.traits, quote = pf.quote || per.quote, style = pf.style || per.style;
  const portrait = <Portrait who={per} mood={mood || BASE_MOOD[level]} satisfaction={satisfaction} size={compact ? 104 : 148} round={false} title={pf.name + " 프로필 사진"} />;
  return <div className={"sim-prof lv-" + level + (compact ? " compact" : "")}>
    <div className="sp-id">
      <div className="sp-photo">{portrait}</div>
      <div className="sp-main">
        <span className="sp-co">
          <i className="sp-logo" aria-hidden="true">{(pf.company || "고").replace(/\s+/g, "").slice(0, 1)}</i>
          <span>{pf.company}</span>
          {pf.ind && <em>{indName(pf.ind).split(" · ")[0]}</em>}
        </span>
        <b className="sp-name">{pf.name}<span className="sp-age num">{age}</span></b>
        <span className="sp-role">{pf.role}</span>
        <span className="sp-career">{career}</span>
        <div className="sp-tags">{traits.map((t) => <span key={t}>{t}</span>)}</div>
        <LevelBadge level={level} small />
      </div>
    </div>
    <p className="sp-quote">“{quote}”</p>
    <dl className="sp-traits">
      <dt>관계</dt>
      <dd>{L.relation}</dd>
      <dt>삼성 인식</dt>
      <dd>{L.perception}</dd>
      <dt>의사결정</dt>
      <dd>{style}</dd>
      <dt>경쟁</dt>
      <dd>{L.competition}</dd>
      <dt>예산</dt>
      <dd>{L.budget}</dd>
      <dt>말투</dt>
      <dd>{L.tone}</dd>
    </dl>
    {pf.interests.length > 0 && <div className="sp-sec">
      <span className="sp-k">중요하게 보는 것</span>
      <div className="sp-ints">{pf.interests.map((x, i) => <span key={i} className="sp-int">{x}</span>)}</div>
    </div>}
    <div className="sp-sec">
      <span className="sp-k">숨은 우려 <b className="num">{pf.concerns.length}</b></span>
      <div className="sp-concerns">
        {pf.concerns.map((c) => c.revealed ? <span key={c.id} className={"sp-cc " + (c.resolved ? "ok" : "open")}>
          {c.resolved ? <Icon name="check" size={11} stroke={3} /> : <Icon name="alert" size={11} stroke={2.4} />}
          {c.text}
        </span> : <span key={c.id} className="sp-cc hidden"><b>?</b>대화 중에 드러나요</span>)}
      </div>
    </div>
    <div className="sp-win">
      <Icon name="flag" size={13} />
      <span>만족도 <b className="num">{L.win}</b> 이상에서 결정을 요청하면 <b>{pf.ask}</b>
        {josa(pf.ask, "을/를").slice(pf.ask.length)} 수락해요 · <span className="num">{L.lose}</span> 이하로 떨어지면 미팅이 끝나요</span>
    </div>
  </div>;
}

/* =========================================================
   Page
   ========================================================= */
export function SimPage({ go, id }) {
  const exists = useSims((s) => !!(id && s.sims.find((x) => x.id === id)));
  if (id && !exists) return <div className="boot">
    <b>이 시뮬레이션 기록을 찾지 못했어요</b>
    <button className="btn" onClick={() => go({ name: "sim" })}>시뮬레이션 내역으로</button>
  </div>;
  return exists ? <SimSession key={id} id={id} go={go} /> : <SimSetup go={go} />;
}

/* =========================================================
   Setup — 한 화면에는 요구사항 요약 · 만날 고객만, 고치기 · 프로필 · 기록은 팝업
   ========================================================= */
const STATUS = { active: '진행 중', won: '설득 성공', lost: '미팅 종료', ended: '마무리' };
const START_FACES = ["1F", "2M", "3F"];
function SimSetup({ go }) {
  const sims = useSims((s) => s.sims);
  const [open, setOpen] = useState(false);
  const starting = useRef(false);
  const start = (setup, profiles, level) => {
    if (starting.current || !requireLogin()) return;
    starting.current = true;
    if (setup.source === "free") {
      setup = { ...setup, exampleId: setup.exampleId || uid("sim-example") };
      saveSimulationExample(setup, profiles, level);
    }
    const persona = profiles[level];
    const sim = putSim(newSim({ ...setup, gender: persona.gender, customer: setup.customer.trim() || "고객사", role: setup.role.trim() || "의사결정자" }, level, persona));
    setOpen(false);
    go({ name: 'sim', id: sim.id });
};
  return <div className="simset">
    <div className="simset-in">
      <header className="ss-top">
        <span className="ss-eyebrow"><Icon name="sparkle" size={13} />전략 Agent</span>
        <h1>{MENU_LABELS.simulation} <span className="sim-beta">BETA</span></h1>
        <p>전략 Agent가 최종 제안 대상자가 되어 대화로 제안 전략을 미리 시험해 줘요.</p>
      </header>
      <SimIntro />
      <button className="ss-go" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="ss-go-ic"><SimIcon name="chat" size={23} /></span>
        <b>시뮬레이션 시작</b>
        <span className="ss-go-faces" aria-hidden="true">
          {START_FACES.map((key) => {
    const who = PERSONAS[key];
    return <span className={"ss-go-face lv-" + who.level} key={key}><Portrait who={who} mood={BASE_MOOD[who.level]} size={88} /></span>;
  })}
        </span>
      </button>
      {sims.length > 0 && <section className="ss-histw" aria-labelledby="ss-hist-h">
        <div className="ss-hist-h"><h2 id="ss-hist-h">최근 시뮬레이션</h2><span className="num">{sims.length}</span></div>
        <div className="ss-hrows" role="list">{sims.map((s) => <HistRow key={s.id} s={s} go={go} />)}</div>
      </section>}
    </div>
    {open && <ReqModal onStart={start} onClose={() => setOpen(false)} />}
  </div>;
}

/** 시뮬레이션 안내 — 읽기 전용 흐름도 (진행 4단계 + 얻는 것 3가지). 누르는 요소 없음 */
function SimIntro() {
    const steps = [{ n: 1, t: "요구사항 정하기", d: "예시 · 내 제안서 · 직접 입력", ic: <Icon name="doc" size={18} /> }, { n: 2, t: "고객 고르기", d: "난이도 3단계, 숨은 우려를 가진 고객", ic: <span className="si-faces">
    {[1, 2, 3].map((level) => <Portrait key={level} who={level + "F"} mood={BASE_MOOD[level]} size={26} />)}
  </span> }, { n: 3, t: "대화로 전략 시험", d: "전략 Agent가 고객이 되어 반응하고 채점", ic: <SimIcon name="chat" size={18} /> }, { n: 4, t: "총평 받고 이어가기", d: "잘한 점 · 고칠 점, 그 흐름으로 제안서 시작", ic: <SimIcon name="flag" size={17} /> }];
  return (
    <section className="ss-intro" aria-label="진행 과정">
      <ol className="si-flow">
        {steps.map((x) => (
          <li key={x.n} className={'si-step s' + x.n}>
            <span className="si-dot num" aria-hidden="true">{x.n}</span>
            <span className="si-t"><b>{x.t}<span className="si-ic" aria-hidden="true">{x.ic}</span></b><span>{x.d}</span></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- 고객 프로필: 보기 · 고르기 · 만들기(고쳐서 새로 저장) ---------- */
const DEFAULT_FACE = { '1M': 'm01', '2M': 'm02', '3M': 'm03', '1F': 'f01', '2F': 'f02', '3F': 'f03' };
/** 편집 초기값 — p가 없으면 빈 새 프로필(지금 성별의 사진 하나로 시작) */
function draftOf(p, level, gender) {
  if (!p) {
    const f = LOOK[gender === 'F' ? 'f04' : 'm05'];
    return { level, gender: f.gender, name: '', age: 45, role: '', career: '', traits: [], quote: '', style: '', face: f.id, look: structuredClone(f.look) };
  }
  return { level: p.level || level, gender: p.gender, name: p.name, age: p.age, role: p.role || '', career: p.career || '', traits: [...(p.traits || [])], quote: p.quote || '', style: p.style || '', face: p.face || DEFAULT_FACE[p.key] || '', look: structuredClone(p.look) };
}

function PersonaPicker({ current, customs, onPick, onNew, onDelete, onClose }) {
  const defaults = LEVELS.flatMap(({ id }) => [PERSONAS[id + "M"], PERSONAS[id + "F"]]);
  const card = (p) => <div key={p.key} className={"pp-card lv-" + p.level + (current === p.key ? " on" : "")}>
    <button className="pp-main" aria-pressed={current === p.key} onClick={() => onPick(p)}>
      <Portrait who={p} mood={BASE_MOOD[p.level]} size={88} />
      <span className="pp-t">
        <b>{p.name}<span className="num">{p.age}세</span></b>
        <span className="pp-lv">{p.level}단계 · {LV[p.level].name}</span>
        {p.role && <strong>{p.role}</strong>}
        {p.career && <span className="pp-career">{p.career}</span>}
        {!!p.traits?.length && <span className="pp-tags">{p.traits.map((trait, i) => <span key={i}>{trait}</span>)}</span>}
        <span className="pp-q">“{p.quote || PERSONAS[p.level + p.gender].quote}”</span>
      </span>
    </button>
    {p.custom && <DeleteButton className="pp-edit" aria-label={p.name + " 프로필 삭제"} confirmation={{ title: "고객 프로필을 삭제할까요?", message: p.name + " 프로필을 삭제합니다." }} onClick={() => onDelete(p.key)}>
      <Icon name="trash" size={14} />
    </DeleteButton>}
  </div>;
  return <Modal title="고객 프로필" size="sim-ppm" onClose={onClose}>
    <section className="pp-sec">
      <h3>내 프로필</h3>
      <div className="pp-grid">
        <button className="pp-add" onClick={onNew}><Icon name="plus" size={18} stroke={2.4} /><b>새 프로필</b></button>
        {customs.map(card)}
      </div>
    </section>
    <section className="pp-sec"><h3>기본 프로필</h3><div className="pp-grid">{defaults.map(card)}</div></section>
  </Modal>;
}

function Swatches({ label, items, value, onPick, chip = false }) {
  return (
    <div className="pfe-tw-row">
      <span className="k">{label}</span>
      <div className="pfe-sw" role="radiogroup" aria-label={label}>
        {items.map((x) => (
          <button key={x.k || 'none'} role="radio" aria-checked={value === x.k} title={x.name} aria-label={label + ' ' + x.name}
            className={chip ? 'pfe-chip' : 'pfe-dot'} style={chip ? undefined : { '--c': x.c || x.skin }} onClick={() => onPick(x.k)}>{chip ? x.name : null}</button>
        ))}
      </div>
    </div>
  );
}
function PersonaFaces({ items, current, level, onPick }) {
  return <div className="pfe-faces" role="radiogroup" aria-label="프로필 사진">
    {items.map((face) => <button key={face.id} role="radio" aria-checked={current === face.id} aria-label={"사진 " + face.id} className="pfe-face" onClick={() => onPick(face)}>
      <Portrait who={{ ...face, key: "face-choice-" + face.id, level }} mood="중립" size={52} />
    </button>)}
  </div>;
}
function PersonaPhotoPicker({ persona, level, onApply }) {
  const [picture, setPicture] = useState(null);
  const open = picture !== null;
  const [position, setPosition] = useState(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current.getBoundingClientRect();
      const body = trigger.current.closest(".srm-body").getBoundingClientRect();
      const pane = trigger.current.closest(".srm-persona-scroll").getBoundingClientRect();
      if (rect.bottom <= Math.max(body.top, pane.top) || rect.top >= Math.min(body.bottom, pane.bottom)) {
        setPicture(null);
        return;
      }
      const margin = 12, gap = 8, width = Math.min(420, window.innerWidth - margin * 2);
      const right = window.innerWidth - rect.right - gap - margin;
      const left = rect.left - gap - margin;
      if (right >= width || left >= width) {
        const maxHeight = Math.min(560, window.innerHeight - margin * 2);
        setPosition({ width, maxHeight, left: right >= width ? rect.right + gap : rect.left - gap - width, top: Math.max(margin, Math.min(rect.top, window.innerHeight - maxHeight - margin)) });
      } else {
        const below = window.innerHeight - rect.bottom - gap - margin;
        const above = rect.top - gap - margin;
        const useBelow = below >= 470 || below >= above;
        const maxHeight = Math.min(560, useBelow ? below : above);
        setPosition({ width, maxHeight, left: Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin)), top: useBelow ? rect.bottom + gap : Math.max(margin, rect.top - gap - maxHeight) });
      }
    };
    const outside = (event) => {
      if (!trigger.current?.contains(event.target) && !panel.current?.contains(event.target)) setPicture(null);
    };
    place();
    panel.current?.focus({ preventScroll: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  const close = () => {
    setPicture(null);
    trigger.current?.focus({ preventScroll: true });
  };
  const edit = (kind, value) => setPicture((current) => ({ ...current, look: tweak(current.look, kind, value) }));
  const escape = (event) => {
    if (!open || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };
  return <>
    <button type="button" ref={trigger} className="sp-photo srm-photo-button" aria-label="프로필 이미지 바꾸기" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : void 0} onClick={() => open ? close() : setPicture({ face: persona.face, look: { ...persona.look } })} onKeyDown={escape}>
      <Portrait who={persona} mood={BASE_MOOD[level]} size={120} round={false} />
      <span className="srm-photo-edit" aria-hidden="true"><Icon name="edit" size={13} /></span>
    </button>
    {open && createPortal(<div id={id} ref={panel} role="dialog" aria-label="프로필 이미지 선택" tabIndex={-1} className="srm-face-pop" style={position} onKeyDown={escape}>
      <div className="srm-face-head">
        <b>프로필 이미지 선택</b>
        <button className="btn btn-ghost btn-icon" aria-label="이미지 선택 닫기" onClick={close}><Icon name="x" size={16} /></button>
      </div>
      <div className="srm-photo-preview">
        <Portrait who={{ ...persona, ...picture, key: persona.key + "-picker" }} mood={BASE_MOOD[level]} size={96} round={false} />
        <div className="srm-appearance">
          <Swatches label="피부" items={SKINS} value={skinOf(picture.look)} onPick={(value) => edit("skin", value)} />
          <Swatches label="머리 색" items={HAIRS} value={hairOf(picture.look)} onPick={(value) => edit("hair", value)} />
          <Swatches label="옷" items={SUITS} value={suitOf(picture.look)} onPick={(value) => edit("suit", value)} />
          <Swatches label="안경" items={GLASSES} value={picture.look.glasses || ""} onPick={(value) => edit("glasses", value)} chip />
        </div>
      </div>
      <PersonaFaces items={LOOKS} current={picture.face} level={level} onPick={(value) => {
    if (value.id !== picture.face) setPicture({ face: value.id, look: { ...value.look } });
  }} />
      <div className="srm-face-foot">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => {
    onApply(picture);
    close();
  }}>적용</button>
      </div>
    </div>, trigger.current?.closest(".modal") || document.body)}
  </>;
}
function RequirementPreview({ item }) {
  const { setup, summaryOnly, summary, refs, profile: pf } = item;
  const context = [setup.customer, indName(setup.ind), setup.role].filter(Boolean).join(" · ");
  return <div className={"srm-preview" + (summaryOnly ? " srm-private-preview" : "")}>
    <b>{item.title}</b>
    {pf ? <div className={"srm-preview-person lv-" + pf.level}>
      <Avatar pf={pf} size={48} />
      <span><b>{pf.name} · {pf.role}</b><span>{pf.company} · {pf.age}세</span><span>{pf.level}단계 · {LV[pf.level].name}</span></span>
    </div> : context && <span className="faint">{context}</span>}
    {summaryOnly && summary && <p>{summary}</p>}
    {refs.length > 0 && <div className="srm-preview-dss" role="group" aria-label="연결된 DSS">{refs.map((ref) => <MentionInline key={ref} r={ref} />)}</div>}
    {!summaryOnly && <>
      <RequirementPreviewBody text={setupText(setup)} />
      {setup.interests.length > 0 && <div className="sp-tags">{setup.interests.map((text, i) => <span key={i}>{requirementPreviewText(text)}</span>)}</div>}
      {pf && <><p className="srm-preview-quote">“{pf.quote}”</p><span className="faint">{pf.style}</span></>}
    </>}
  </div>;
}
function exampleTitle(setup) {
  return setup.title || setup.customer || "새 요구사항";
}
function RequirementSources({ proposals, examples, draft, kind, onTab, onPick, onNew }) {
  const [preview, setPreview] = useState(null);
  const list = useRef(null);
  const exampleTab = kind === "scenario";
  const selected = exampleTab ? draft.exampleId || draft.sid : draft.pid;
  const items = exampleTab ? [...examples.map((item) => ({ ...item, personal: true, title: exampleTitle(item.setup), customer: item.setup.customer })), ...PRESETS] : proposals;
  const label = exampleTab ? "예시" : "내 제안서";
  useLayoutEffect(() => {
    const sidebar = list.current.closest(".srm-sources");
    const active = list.current.querySelector('[aria-pressed="true"]');
    if (!active) return;
    const activeBox = active.getBoundingClientRect(), bounds = sidebar.getBoundingClientRect();
    const top = Math.max(bounds.top, sidebar.querySelector(".srm-source-head").getBoundingClientRect().bottom);
    if (activeBox.top < top) sidebar.scrollTop -= top - activeBox.top + 8;
    else if (activeBox.bottom > bounds.bottom) sidebar.scrollTop += activeBox.bottom - bounds.bottom + 8;
  }, [kind, selected]);
  const show = (item, button) => {
    if (!window.matchMedia("(min-width: 920px)").matches) return;
    const setup = item.personal ? item.setup : exampleTab ? setupFromScenario(item.id) : setupFromProposal(item);
    const summaryOnly = item.personal || !exampleTab;
    const summary = item.personal ? setup.previewSummary : !exampleTab ? savedRequirementSummary(item)?.summary.overview.text : "";
    const persona = summaryOnly ? null : PERSONAS[item.personaKey];
    const profile = persona?.name ? buildProfile(setup, persona.level, persona.gender, persona) : null;
    const ctx = exampleTab ? { ...setup.refs, subscriptions: item.personal ? setup.refs.subscriptions : SC[item.id]?.subs } : item.ctx;
    const cases = (setup.refs.cases || []).map((id) => "case:" + id);
    const refs = [.../* @__PURE__ */ new Set([...dssRefs(dssOf({ ctx })), ...cases, ...segRefs(setup.req)])].filter((ref) => tagMeta(ref));
    setPreview({ item: { title: item.title || exampleTitle(setup), setup, profile, summaryOnly, summary, refs }, rect: button.getBoundingClientRect() });
  };
  return <aside className="srm-sources" aria-label="요구사항 선택" tabIndex={0} onScroll={() => setPreview(null)}>
    <div className="srm-source-head">
      <button className="btn srm-new" aria-pressed={draft.source === "free" && !draft.exampleId} onClick={() => {
    setPreview(null);
    onNew();
  }}>
        <Icon name="plus" size={16} />새 요구사항</button>
      <div className="srm-source-tabs" role="group" aria-label="요구사항 가져오기">
        {[["scenario", "예시"], ["proposal", "내 제안서"]].map(([key, name]) => <button key={key} type="button" aria-pressed={kind === key} onClick={() => {
    setPreview(null);
    onTab(key);
  }}>
          {name}
        </button>)}
      </div>
    </div>
    <div key={kind} ref={list} className="srm-source-list" role="group" aria-label={label + " 목록"}>
      {items.length ? items.map((item) => {
    const persona = exampleTab && !item.personal ? PERSONAS[item.personaKey] : null;
    return <button key={item.id} aria-pressed={selected === item.id} className="srm-source-option" onClick={() => {
      setPreview(null);
      onPick(kind, item);
    }} onMouseEnter={(event) => show(item, event.currentTarget)} onMouseLeave={() => setPreview(null)} onFocus={(event) => show(item, event.currentTarget)} onBlur={() => setPreview(null)}>
          {persona ? <Portrait who={{ ...persona, key: "source-" + item.id }} size={30} /> : <Icon name="doc" size={16} />}
          <span className="srm-source-text"><b>{item.title || "새 제안서"}</b><span>{item.customer || "고객사 미정"}</span></span>
          {item.personal && <span className="srm-personal-mark">개인</span>}
          {selected === item.id && <Icon name="check" size={14} />}
        </button>;
  }) : <p className="srm-source-empty">아직 제안서가 없어요.</p>}
    </div>
    {preview && createPortal(<TipBox rect={preview.rect} width={380}><RequirementPreview item={preview.item} /></TipBox>, document.body)}
  </aside>;
}
const PERSONA_SAMPLES = ["f04", "m05", "f09", "m12"].map((id) => ({ ...LOOK[id], key: "sample-" + id, level: 2 }));
function PersonaFields({ draft, profile, setupRole, level, onChange }) {
  const [traitInput, setTraitInput] = useState("");
  const example = PERSONAS[level + draft.gender];
  const preview = { ...draft, key: "persona-preview-" + level, age: Number(draft.age) || 45 };
  const update2 = (key) => (event) => onChange({ [key]: event.target.value });
  const addTrait = () => {
    const value = traitInput.trim().slice(0, 14);
    if (!value || draft.traits.length >= 4) return;
    onChange({ traits: [.../* @__PURE__ */ new Set([...draft.traits, value])] });
    setTraitInput("");
  };
  const detail = (key, label) => <label className="ss-f" key={key}>
    <span>{label}</span>
    <input className="input" value={draft.levelDetails?.[key] || ""} maxLength={key === "ask" ? 80 : 120} placeholder={`예) ${key === "ask" ? profile?.ask || "시범 매장 검증 기준 합의" : LV[level][key]}`} onChange={(event) => onChange({ levelDetails: { ...draft.levelDetails, [key]: event.target.value } })} />
  </label>;
  return <div className={"srm-profile-fields lv-" + level}>
    <div className="srm-profile-top">
      <PersonaPhotoPicker persona={preview} level={level} onApply={onChange} />
      <div className="srm-identity">
        <label className="ss-f">
          <span>이름</span>
          <input className="input" value={draft.name} maxLength={20} placeholder="예) 최서윤" onChange={update2("name")} />
        </label>
        <div className="srm-demographics">
          <label className="ss-f">
            <span>나이</span>
            <input className="input num" type="number" min={25} max={75} value={draft.age} onChange={update2("age")} />
          </label>
          <label className="ss-f">
            <span>성별</span>
            <select className="select" value={draft.gender} onChange={update2("gender")}>
              <option value="M">남성</option>
              <option value="F">여성</option>
            </select>
          </label>
        </div>
      </div>
    </div>
    <div className="srm-work-fields">
      <label className="ss-f">
        <span>직책</span>
        <input className="input" value={draft.role} maxLength={30} placeholder={`예) ${setupRole || "운영본부장"}`} onChange={update2("role")} />
      </label>
      <label className="ss-f">
        <span>경력</span>
        <input className="input" value={draft.career} maxLength={60} placeholder="예) 매장 운영 15년" onChange={update2("career")} />
      </label>
    </div>
    <div className="ss-f">
      <span>성향</span>
      <div className="ss-ints">
        {draft.traits.map((trait, i) => <span key={i} className="sp-int">
          {trait}
          <button aria-label={trait + " 빼기"} onClick={() => onChange({ traits: draft.traits.filter((_, index) => index !== i) })}>
            <Icon name="x" size={11} />
          </button>
        </span>)}
        {draft.traits.length < 4 && <input className="ss-int-in" value={traitInput} maxLength={14} placeholder={`예) ${example.traits[0]}`} aria-label="성향 추가" onChange={(event) => setTraitInput(event.target.value)} onBlur={addTrait} onKeyDown={(event) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      addTrait();
    }
  }} />}
      </div>
    </div>
    <label className="ss-f">
      <span>평소 한마디</span>
      <textarea className="input" rows={2} value={draft.quote} maxLength={120} placeholder={`예) ${example.quote}`} onChange={update2("quote")} />
    </label>
    <label className="ss-f">
      <span>의사결정 스타일</span>
      <textarea className="input" rows={2} value={draft.style} maxLength={120} placeholder={`예) ${LV[level].style}`} onChange={update2("style")} />
    </label>
    <div className="srm-level-details">{PERSONA_LEVEL_FIELDS.map(([key, label]) => detail(key, label))}</div>
    {detail("ask", "수락할 다음 행동")}
  </div>;
}
function RequirementPersona({ profile, draft, profiles, level, role, ready, busy, blocked, error, onLevel, onGenerate, onChoose, onChange, onSave }) {
  const group = useId();
  const active = profiles[level];
  const saved = active && getPersona(active.key);
  const tabsKey = (event) => {
    const target = { ArrowLeft: (level + 1) % 3 + 1, ArrowRight: level % 3 + 1, Home: 1, End: 3 }[event.key];
    if (!target) return;
    event.preventDefault();
    onLevel(target);
    event.currentTarget.querySelector('[data-level="' + target + '"]').focus();
  };
  return <aside className="srm-persona" aria-labelledby={group + "-heading"}>
    <div className="srm-persona-head">
      <h3 id={group + "-heading"}>고객 페르소나</h3>
      {active && <button className="btn btn-sm" onClick={onChoose}><Icon name="users" size={14} />프로필 선택</button>}
    </div>
    {active ? <>
      <div className="srm-level-tabs" role="tablist" aria-label="고객 난이도" onKeyDown={tabsKey}>
        {LEVELS.map((L) => <button key={L.id} id={group + "-tab-" + L.id} data-level={L.id} type="button" role="tab" tabIndex={L.id === level ? 0 : -1} aria-selected={L.id === level} aria-controls={group + "-panel-" + L.id} className={"lv-" + L.id} onClick={() => onLevel(L.id)}>
          <Portrait who={profiles[L.id]} mood={BASE_MOOD[L.id]} size={30} />
          <span><b>{L.id}단계</b>{L.name}</span>
        </button>)}
      </div>
      {LEVELS.map((L) => <div key={L.id} className="srm-persona-scroll" role="tabpanel" id={group + "-panel-" + L.id} aria-labelledby={group + "-tab-" + L.id} tabIndex={L.id === level ? 0 : -1} hidden={L.id !== level}>
        {L.id === level && <>
          <PersonaFields key={level} draft={draft} profile={profile} setupRole={role} level={level} onChange={onChange} />
          {!!draft.name.trim() && active.custom && <div className="srm-profile-actions">
            <button className="btn btn-sm" onClick={onSave} data-login-required>{saved ? "내 프로필에 저장" : "새 프로필로 저장"}</button>
          </div>}
        </>}
      </div>)}
    </> : <div className="srm-persona-scroll">
      <div className="srm-persona-create">
        <div className={"srm-portraits" + (busy ? " rotating" : "")} aria-hidden="true">
          {PERSONA_SAMPLES.map((who, index) => <span key={who.key} style={{ "--portrait-index": index }}><Portrait who={who} size={52} /></span>)}
        </div>
        <button className="btn btn-primary" onClick={onGenerate} disabled={!ready || blocked} data-login-required>
          <Icon name="sparkle" size={15} />
          {busy ? <span role="status">페르소나 생성 중…</span> : "페르소나 생성하기"}
        </button>
        {error && <p className="srm-error" role="alert">{error}</p>}
      </div>
    </div>}
  </aside>;
}
function RequirementFormSkeleton() {
  const field = () => <div className="ss-f"><i className="shimmer srm-skeleton-label" /><i className="shimmer" /></div>;
  return <>
    <span className="srm-extract-status" role="status">요구사항 추출 중…</span>
    <div className="srm-skeleton" aria-hidden="true">
      <div className="ss-fields">{field()}{field()}{field()}</div>
      {field()}
      {field()}
      <div className="ss-f"><i className="shimmer srm-skeleton-label" /><i className="shimmer srm-skeleton-editor" /></div>
    </div>
  </>;
}
function completeProfiles(persona, existing = {}) {
  return Object.fromEntries(LEVELS.map(({ id }) => [id, existing[id]?.name?.trim() ? existing[id] : { ...personaForLevel(persona, id), level: id }]));
}
const REQUIREMENT_EXAMPLE = "예) 카페 12곳의 메뉴판을 본사에서 원격으로 관리하고 싶어요.";

/** 요구사항 고르기 · 고치기 팝업 */
function ReqModal({ onStart, onClose }) {
  const proposals = useStore((s) => s.proposals);
  const customs = usePersonas();
  const examples = useSimulationExamples();
  const [d, setD] = useState(emptySetup);
  const [profiles, setProfiles] = useState({});
  const [level, setLevel] = useState(2);
  const [sourceTab, setSourceTab] = useState("scenario");
  const [prompt, setPrompt] = useState([]);
  const [intIn, setIntIn] = useState("");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [dssSearch, setDssSearch] = useState(false);
  const [profileDialog, setProfileDialog] = useState(false);
  const [replacement, setReplacement] = useState(null);
  const request = useRef(null);
  const form = useRef(null);
  const addDssButton = useRef(null);
  const peek = useDetailPeek(pseudoP(d));
  const extracting = busy === "requirements";
  const entering = d.source === "free" && !d.exampleId;
  const { ready, guest } = useSession();
  const { attach } = useChatLogic();
  const attachments = usePromptAttachments({ attach, canDrop: attach && entering && !extracting });
  const { files, clearFiles, lock: attachmentLock, over, dropProps } = attachments;
  useEffect(() => {
    if (ready && !guest) void loadChatLogic();
  }, [ready, guest]);
  useEffect(() => () => request.current?.abort(), []);
  useLayoutEffect(() => {
    if (!extracting) return;
    form.current.scrollTop = 0;
    if (window.matchMedia("(max-width: 919px)").matches) form.current.scrollIntoView({ block: "start" });
  }, [extracting]);
  const stop = () => {
    request.current?.abort();
    request.current = null;
    setBusy(null);
    setError(null);
  };
  const changeSetup = (fn) => {
    if (busy !== "priorities" && error?.kind !== "priorities") stop();
    setD((s) => {
      const next = structuredClone(s);
      fn(next);
      return next;
    });
  };
  const chooseSource = (setup, nextProfiles = {}, nextLevel = 2) => {
    stop();
    setPrompt([]);
    clearFiles();
    const seed = nextProfiles[nextLevel]?.name?.trim() ? nextProfiles[nextLevel] : Object.values(nextProfiles).find((person) => person?.name?.trim());
    setD(structuredClone(setup));
    setProfiles(seed ? structuredClone(completeProfiles(seed, nextProfiles)) : {});
    setLevel(nextLevel);
    setIntIn("");
    form.current.scrollTop = 0;
  };
  const newRequirement = () => {
    chooseSource(emptySetup());
    if (window.matchMedia("(max-width: 919px)").matches) form.current.scrollIntoView({ block: "start" });
  };
  const pick = (kind, item) => {
    if (kind === "scenario" ? (d.exampleId || d.sid) === item.id : d.pid === item.id) return;
    if (item.personal) chooseSource({ ...item.setup, exampleId: item.id }, item.profiles || {}, item.level ?? 2);
    else if (kind === "scenario") {
      const persona2 = PERSONAS[item.personaKey];
      chooseSource(setupFromScenario(item.id), { [persona2.level]: persona2 }, persona2.level);
    } else {
      const setup = setupFromProposal(item);
      const saved = savedSimulationPriorities(item);
      chooseSource({ ...setup, req: setup.req.map((part) => part.t == null ? part : { ...part, t: editableRequirementText(part.t) }), interests: saved || [] });
      if (!saved) loadPriorities(item);
    }
  };
  const run = async (kind, task, success, fallback) => {
    if (request.current || !requireLogin()) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(kind);
    setError(null);
    try {
      const result = await task(controller.signal);
      if (!controller.signal.aborted) success(result);
    } catch (e) {
      if (!controller.signal.aborted) setError({ kind, message: e instanceof TypeError ? fallback : e.message || fallback });
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(null);
      }
    }
  };
  const loadPriorities = (item) => run("priorities", (signal) => extractSimulationPriorities(item, signal), (interests) => {
    setD((current) => ({ ...current, interests }));
  }, "고객이 중요하게 보는 항목을 추출하지 못했어요.");
  const inputLock = attachmentLock || (!files.length && !promptLength(prompt) ? attach ? "요구사항을 입력하거나 파일을 끌어다 놓으세요." : "요구사항을 입력해 주세요." : "");
  const completeInput = () => {
    if (inputLock) return;
    const records = files.map(({ result }) => result.record);
    const sources = attachmentsText(records, Object.fromEntries(records.map((r) => [r.id, r.fullText])));
    const text = [segPlain(prompt, (ref) => tagMeta(ref)?.short || ref).trim(), sources].filter(Boolean).join("\n\n");
    const manualRefs = segRefs(prompt);
    return run("requirements", (signal) => extractSimulationSetup(text, signal), (setup) => {
      const refs2 = Object.fromEntries(Object.entries(setup.refs).map(([kind, values]) => [kind, [.../* @__PURE__ */ new Set([...manualRefs.filter((ref) => kindOf(ref) === kind).map((ref) => ref.split(":")[1]), ...values])]]));
      const next = { ...setup, exampleId: uid("sim-example"), refs: refs2 };
      saveSimulationExample(next, profiles, level);
      setPrompt([]);
      clearFiles();
      setD(next);
      setSourceTab("scenario");
      setIntIn("");
    }, "요구사항을 추출하지 못했어요. 다시 시도해 주세요.");
  };
  const generate = () => run("persona", (signal) => generateSimulationPersona(d, level, signal), (result) => {
    setProfiles(completeProfiles(result));
    if (!d.role.trim() || d.role.trim() === "의사결정자") setD((current) => ({ ...current, role: result.role }));
  }, "페르소나를 생성하지 못했어요. 다시 시도해 주세요.");
  const refs = setupRefs({ ...d, req: [] });
  const referenceGroups = [["product", "연결된 제품"], ["solution", "연결된 솔루션"], ["case", "연결된 유관사례"]].map(([type, label]) => ({ type, label, items: refs.filter((ref) => ref.startsWith(type + ":")) })).filter((group) => group.items.length);
  const kindOf = (r) => r.split(':')[0] + 's';
  const removeRef = (r) => changeSetup((x) => {
    const k = kindOf(r);
    x.refs[k] = x.refs[k].filter((value) => value !== r.split(":")[1]);
  });
  const addRef = (ref) => changeSetup((setup) => {
    const values = setup.refs[kindOf(ref)];
    const id = ref.split(":")[1];
    if (!values.includes(id)) values.push(id);
  });
  const addDss = <button ref={addDssButton} type="button" className="dss-empty srm-add-dss" aria-label="DSS 추가" aria-haspopup="dialog" onClick={() => {
    peek.hide();
    setDssSearch(true);
  }}>
    <Icon name="plus" size={16} />
  </button>;
  const closeDssSearch = () => {
    setDssSearch(false);
    requestAnimationFrame(() => addDssButton.current?.focus({ preventScroll: true }));
  };
  const ok = setupText(d).length >= 8;
  const persona = profiles[level];
  const draft = { ...draftOf(persona, level, persona?.gender), level, levelDetails: persona?.levelDetails };
  const profile = persona?.name?.trim() ? buildProfile(d, level, persona.gender, persona) : null;
  const closePicker = () => {
    setProfileDialog(false);
    setReplacement(null);
  };
  const applyProfile = (next) => {
    if (busy === "persona" || error?.kind === "persona") stop();
    const chosen = next ? { ...next, level, custom: true } : { ...draftOf(null, level, draft.gender), key: uid("sim-persona"), custom: true };
    setProfiles((current) => ({ ...current, [level]: chosen }));
    closePicker();
  };
  const pickProfile = (next) => {
    if (persona) setReplacement({ profile: next });
    else applyProfile(next);
  };
  const updateProfile = (patch) => {
    const key = persona?.key || uid("sim-persona");
    setProfiles((current) => ({ ...current, [level]: { ...current[level], ...draft, ...patch, key, custom: true } }));
  };
  const saveProfile = () => {
    if (!requireLogin()) return;
    const existing = getPersona(persona.key);
    const saved = existing ? updatePersona(existing.key, draft) : addPersona(draft);
    setProfiles((current) => ({ ...current, [level]: { ...current[level], ...saved } }));
    toast(existing ? "프로필을 저장했어요" : "새 프로필을 저장했어요");
  };
  const start = () => {
    const normalized = Object.fromEntries(Object.entries(profiles).filter(([, person]) => person.name.trim()).map(([id, person]) => [id, person.custom ? { ...person, ...personaFields(person) } : person]));
    onStart(d, normalized, level);
  };
  return <>
    <Modal title="요구사항 설정" size="sim-reqm" bodyClass="mbody srm-body" onClose={onClose} footer={<>
        <span className="sp" />
        <button className="btn" onClick={onClose}>취소</button>
        <button className="btn btn-primary" disabled={!ok || !profile || !!busy} onClick={start} data-login-required>
          <SimIcon name="chat" size={16} />시뮬레이션 시작</button>
      </>}>
      <RequirementSources proposals={proposals} examples={examples} draft={d} kind={sourceTab} onTab={setSourceTab} onPick={pick} onNew={newRequirement} />
      <div className="srm-form" ref={form} role="region" aria-label={entering && !extracting ? "새 요구사항 입력" : "요구사항 입력폼"} tabIndex={0} {...dropProps}>
        {extracting ? <RequirementFormSkeleton /> : entering ? <>
          <div className="srm-prompt-head">
            <h3>고객 요구사항</h3>
            <LockTip lock={inputLock} id="srm-complete-lock">
              <button type="button" className="btn btn-primary" disabled={!!inputLock} onClick={completeInput} data-login-required>입력 완료</button>
            </LockTip>
          </div>
          {error?.kind === "requirements" && <p className="srm-error" role="alert">{error.message}</p>}
          <div className={"pc-comp srm-prompt" + (over ? " over" : "")}>
            <ProposalPrompt attachments={attachments} id="srm-prompt-ed" label="고객 요구사항 입력" value={prompt} onChange={setPrompt} onSubmit={completeInput} peek={peek} showFilePicker={false} placeholder={`${REQUIREMENT_EXAMPLE}${attach ? " RFP 파일은 이곳으로 끌어다 놓으세요." : ""} @로 DSS를 연결할 수 있어요.`} />
          </div>
        </> : <>
          <div className="ss-fields">
            <label className="ss-f">
              <span>고객사</span>
              <input className="input" value={d.customer} placeholder="예) A 커피" onChange={(e) => changeSetup((x) => {
    x.customer = e.target.value;
  })} />
            </label>
            <label className="ss-f">
              <span>업종</span>
              <select className="select" value={d.ind || ""} onChange={(e) => changeSetup((x) => {
    x.ind = e.target.value;
  })}>
                <option value="">업종 미정</option>
                {INDUSTRIES.map((i) => <option key={i.code} value={i.code}>{i.name}</option>)}
              </select>
            </label>
            <label className="ss-f">
              <span>최종 제안 대상자</span>
              <input className="input" value={d.role} placeholder="예) 운영본부장" onChange={(e) => changeSetup((x) => {
    x.role = e.target.value;
  })} />
            </label>
          </div>
          <div className="ss-f">
            <span>고객이 중요하게 보는 것</span>
            {busy === "priorities" ? <div className="srm-skeleton" role="status" aria-label="고객이 중요하게 보는 것 추출 중"><i className="shimmer" aria-hidden="true" /></div> : <div className="ss-ints">
              {d.interests.map((x, i) => <span key={i} className="sp-int">
                {x}
                <DeleteButton aria-label={x + " 빼기"} onClick={() => changeSetup((y) => {
    y.interests.splice(i, 1);
  })}>
                  <Icon name="x" size={11} stroke={2.6} />
                </DeleteButton>
              </span>)}
              {d.interests.length < 5 && <input className="ss-int-in" value={intIn} placeholder="예) 야간 설치 · 입력 후 엔터로 추가" aria-label="중요하게 보는 것 추가" onChange={(e) => setIntIn(e.target.value)} onKeyDown={(e) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing && intIn.trim()) {
      e.preventDefault();
      const v = intIn.trim();
      changeSetup((y) => {
        y.interests.push(v.slice(0, 40));
      });
      setIntIn("");
    }
  }} />}
            </div>}
            {error?.kind === "priorities" && <p className="srm-error" role="alert">
              {error.message} <button type="button" className="btn btn-sm" onClick={() => {
    const item = getProposal(d.pid);
    if (item) loadPriorities(item);
  }}>다시 시도</button>
            </p>}
          </div>
          <div className="ss-f srm-references" role="group" aria-label="DSS">
            <span>DSS</span>
            {referenceGroups.map(({ type, label, items }, i) => <div key={type} className={"srm-" + type + "s dss-chips"} aria-label={label}>
              {items.map((r) => <DssChip key={r} r={r} peek={peek} onRemove={removeRef} />)}
              {i === referenceGroups.length - 1 && addDss}
            </div>)}
            {!referenceGroups.length && addDss}
          </div>
          <div className="ss-f">
            <span>고객 요구사항 전문</span>
            <div className="ss-ed">
              <MentionEditor id="ss-req-ed" label="고객 요구사항 전문" value={d.req} placeholder={`${REQUIREMENT_EXAMPLE} @로 DSS를 연결할 수 있어요.`} onChange={(segs) => changeSetup((x) => {
    x.req = segs;
  })} peek={peek} />
            </div>
          </div>
        </>}
      </div>
      <RequirementPersona profile={profile} profiles={profiles} draft={draft} level={level} role={d.role} ready={ok} busy={busy === "persona"} blocked={!!busy} error={error?.kind === "persona" ? error.message : null} onLevel={setLevel} onGenerate={generate} onChoose={() => setProfileDialog(true)} onChange={updateProfile} onSave={saveProfile} />
      {peek.node}
    </Modal>
    {dssSearch && <Modal title="DSS 검색" size="srm-dss-search" onClose={closeDssSearch} footer={<><span className="sp" /><button className="btn" onClick={closeDssSearch}>완료</button></>}>
      <AddRefInput id="ss-addref" inline types={["product", "solution", "case"]} exclude={refs} placeholder="이름 · 모델 · 키워드 검색" onAdd={addRef} />
    </Modal>}
    {profileDialog && <PersonaPicker current={persona?.key} customs={customs} onClose={closePicker} onPick={pickProfile} onNew={() => pickProfile(null)} onDelete={deletePersona} />}
    {replacement && <Modal title="프로필을 덮어쓸까요?" size="narrow" onClose={() => setReplacement(null)} footer={<>
        <span className="sp" />
        <button className="btn" data-autofocus onClick={() => setReplacement(null)}>취소</button>
        <button className="btn btn-primary" onClick={() => applyProfile(replacement.profile)}>덮어쓰기</button>
      </>}>
      <p>{level}단계의 {persona?.name} 프로필을 {replacement.profile ? replacement.profile.name + " 프로필" : "새 프로필"}로 바꿉니다.</p>
    </Modal>}
  </>;
}

/** 지난 시뮬레이션 목록 — 고객 얼굴(마지막 표정) · 다룬 제품 썸네일 · 만족도 흐름 */
function MiniSpark({ data, win }) {
  const W = 64, H = 22, n = data.length;
  if (n < 2) return null;
  const x = (i) => 1 + (i * (W - 2)) / (n - 1), y = (v) => H - 2 - (v / 100) * (H - 4);
  const d = data.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  return (
    <svg className="ss-hc-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <line x1="0" x2={W} y1={y(win)} y2={y(win)} className="win" />
      <path d={d} className="ln" /><circle cx={x(n - 1)} cy={y(data[n - 1].v)} r="2.2" className="pt" />
    </svg>
  );
}
function HistRow({ s, go }) {
  const pf = s.profile; const per = personaOf(pf); const L = LV[s.level];
  const q = aggregate(s.cur.scores).total;
  const turns = s.msgs.filter((m) => m.who === 'me').length;
  const refs = [...new Set([...mentionedRefs(s), ...setupRefs(s.setup)])].filter((r) => tagMeta(r));
  const k = s.cur.satisfaction >= L.win ? 'ok' : s.cur.satisfaction >= 55 ? 'good' : s.cur.satisfaction >= 35 ? 'warn' : 'bad';
  const qk = q == null ? '' : 'b-' + band(q).k;
  return (
    <div className={'ss-hr lv-' + s.level} role="listitem">
      <button className="ss-hr-main" onClick={() => go({ name: 'sim', id: s.id })} aria-label={pf.name + ' · ' + pf.company + ' 시뮬레이션 열기'}>
        <span className="ss-hr-face"><Portrait who={per} mood={s.cur.mood} satisfaction={s.cur.satisfaction} size={46} /></span>
        <span className="ss-hr-who">
          <b>{pf.name}<span>{pf.role}</span></b>
          <span className="co">{pf.company}{pf.ind && IND[pf.ind] ? ' · ' + IND[pf.ind].name.split(' · ')[0] : ''}</span>
        </span>
        <span className="ss-hr-req">
          <span className="t">{s.setup.title || setupText(s.setup).slice(0, 60)}</span>
          {refs.length > 0 && (
            <span className="ss-hr-refs" aria-label="다룬 제품 · 솔루션 · 사례">
              {refs.slice(0, 5).map((r) => <span key={r} className="ss-hr-th" title={tagMeta(r).name}><Thumb r={r} mini /></span>)}
              {refs.length > 5 && <span className="more num">+{refs.length - 5}</span>}
            </span>
          )}
        </span>
        <span className="ss-hr-lv"><LevelBadge level={s.level} small /></span>
        <span className="ss-hr-st"><span className={'ss-st st-' + s.status}>{STATUS[s.status]}</span></span>
        <span className={'ss-hr-n sat b-' + k}><em>만족도</em><span><b className="num">{s.cur.satisfaction}</b><MiniSpark data={s.trend} win={L.win} /></span></span>
        <span className={'ss-hr-n q ' + qk}><em>품질</em><span><b className="num">{q ?? '—'}</b></span></span>
        <span className="ss-hr-w">{turns}턴 · {fmtWhen(s.updatedAt)}{s.demo ? <i>예시</i> : null}</span>
      </button>
      <DeleteButton className="ss-hr-x" aria-label="기록 지우기" title="기록 지우기" onClick={() => deleteSim(s.id)}><Icon name="trash" size={14} /></DeleteButton>
    </div>
  );
}

function SimSession({ id, go }) {
  const sim = useSims((s) => s.sims.find((x) => x.id === id));
  return sim ? <SimRoom sim={sim} id={id} go={go} /> : null;
}
const pseudoP = (st) => ({ id: '_sim', title: st.title || '', customer: st.customer || '', ind: st.ind || null, req: { free: st.req || [] }, ctx: st.refs });
const CHAT_RECOMMENDATION_COUNT = 1;

function SimRoom({ sim, id, go }) {
  const lastMessage = sim.msgs.at(-1);
  const topSuggestion = useMemo(() => {
    if (lastMessage?.who !== "cust" || sim.cur.suggestFor && sim.cur.suggestFor !== lastMessage.id) return null;
    return sellerReplies(sim.cur.suggest, lastMessage.text || "")[0] || null;
  }, [lastMessage, sim.cur.suggest, sim.cur.suggestFor]);
  const [stream, setStream] = useState(null);
  const [localBusy, setBusy] = useState(false);
  const [suggestionBusy, setSuggestionBusy] = useState(false);
  const [suggestionRetry, setSuggestionRetry] = useState(0);
  const [draft, setDraft] = useState([]);
  const [skillPopup, setSkillPopup] = useState(null);
  const [localSkillBusy, setSkillBusy] = useState(false);
  const backgroundJobs = useJobsState().jobs;
  const skillTask = backgroundJobs.find((job) => job.purpose === "simulation-skill" && job.owner?.id === id && !isTerminal(job.status));
  const turnTask = backgroundJobs.find((job) => job.purpose === "simulation-turn" && job.owner?.id === id && !isTerminal(job.status) && job.meta.inputMessageId === (sim.msgs.at(-1)?.id || "initial"));
  const busy = localBusy || !!turnTask, skillBusy = localSkillBusy || !!skillTask;
  const [draftEvidence, setDraftEvidence] = useState(null);
  const skillRunning = useRef(false);
  const meetingBusy = busy || skillBusy || suggestionBusy || backgroundJobs.some((job) => job.owner?.id === id && !isTerminal(job.status));
  const [drawer, setDrawer] = useState(false);
  const [detail, setDetail] = useState(null);
  const drawerOpen = drawer && !detail;
  useWorkContext("simulation", () => ({ draft, skillPopup, drawer, detail }));
  const ctl = useRef(null);
  const listRef = useRef(null);
  const followReply = useRef(true);
  const draftRef = useRef([]);
 draftRef.current = draft;
  const focusDraft = useRef(false);
  const peek = useDetailPeek(useMemo(() => pseudoP(sim.setup), [sim.setup]));
  const L = LV[sim.level];
  const active = sim.status === 'active';
  const recommendationStreaming = lastMessage?.recommendationStatus === "streaming";
  const recommendationFailed = lastMessage?.who === "cust" && lastMessage.recommendationStatus === "failed" && !topSuggestion;
  const needsRecommendation = lastMessage?.who === "cust" && !lastMessage.stopped && !topSuggestion && !recommendationFailed;
  const waitingForReply = busy || !lastMessage && !sim.turnError;
  const inputBlocked = waitingForReply || !sim.turnError && needsRecommendation;

  const runTurn = async () => {
    const s0 = getSim(id);
 if (!s0) return;
    if (backgroundJobs.some((job) => job.purpose === "simulation-turn" && job.owner?.id === id && !isTerminal(job.status) && job.meta.inputMessageId === (s0.msgs.at(-1)?.id || "initial"))) return;
    if (ctl.current) return;
    const messageId = uid("c");
    setBusy(true);
    setStream({ id: messageId, text: "" });
    const c = new AbortController();
 ctl.current = c;
    const taskId = startLocalJob({ purpose: "simulation-turn", title: "미팅 고객 응답 및 분석", owner: { type: "simulation", id }, controller: c, meta: { route: { name: "sim", id }, inputMessageId: s0.msgs.at(-1)?.id || "initial" } });
    let taskError;
    let committed = false;
    let streamedSuggestions = [];
    try {
      await runSimulationTurn(s0, { signal: c.signal, recommendationCount: CHAT_RECOMMENDATION_COUNT, onText: (text) => {
        if (!c.signal.aborted && ctl.current === c) setStream({ id: messageId, text });
      }, onReply: (reply) => {
        if (c.signal.aborted) return;
        committed = true;
        patchSim(id, (x) => {
          x.msgs.push({ id: messageId, who: "cust", text: reply.text, ts: Date.now(), evaluationStatus: s0.msgs.some((m) => m.who === "me") ? "pending" : "not_required", recommendationStatus: "streaming", ...reply.incomplete ? { incomplete: true } : {} });
          x.cur.suggest = streamedSuggestions;
          x.cur.suggestFor = messageId;
          x.turnError = null;
        });
        if (ctl.current === c) {
          ctl.current = null;
          setBusy(false);
          setStream(null);
        }
      }, onSuggestions: (suggestions) => {
        streamedSuggestions = suggestions;
        if (committed && !c.signal.aborted) patchSim(id, (x) => applyTurnSuggestions(x, messageId, suggestions));
      }, shouldCompleteSuggestions: () => {
        const current = getSim(id);
        return current?.status === "active" && current.msgs.at(-1)?.id === messageId;
      }, onRecommendations: (result) => {
        patchSim(id, (x) => {
          const message = x.msgs.find((m) => m.id === messageId);
          if (message) message.recommendationStatus = result.suggestions.length ? "done" : "failed";
          applyTurnSuggestions(x, messageId, result.suggestions);
        });
      }, onEvaluation: (evaluation) => {
        let ended = false;
        const d = patchSim(id, (x) => {
          const before = x.status;
          applyTurnEvaluation(x, messageId, evaluation);
          ended = before === "active" && x.status !== "active";
        });
        if (ended && d && !d.debrief) finish(d);
      }, onEvaluationError: () => {
        patchSim(id, (x) => {
          const message = x.msgs.find((m) => m.id === messageId);
          if (message) message.evaluationStatus = "error";
        });
      } });
    } catch (e) {
      taskError = e;
      if (committed) patchSim(id, (x) => {
        const message = x.msgs.find((m) => m.id === messageId);
        if (message) {
          if (message.evaluationStatus === "pending") message.evaluationStatus = c.signal.aborted ? "interrupted" : "error";
          if (message.recommendationStatus === "streaming") message.recommendationStatus = "done";
        }
      });
      else if (e && e.code === "cancelled" && e.text && e.text.trim()) patchSim(id, (x) => {
        x.msgs.push({ id: messageId, who: "cust", text: e.text.trim(), ts: Date.now(), stopped: true });
        x.cur.suggest = [];
      });
      else if (!(e && e.code === "cancelled")) {
        console.error(e);
        patchSim(id, (x) => {
          x.turnError = turnErrorText(e);
        });
      }
    } finally {
      finishLocalJob(taskId, { status: c.signal.aborted ? "cancelled" : taskError ? "error" : "done", error: taskError });
      if (ctl.current === c) {
        ctl.current = null;
        setBusy(false);
        setStream(null);
      }
    }
};
  const [debriefBusy, setDebriefBusy] = useState(false);
  const finish = async (d) => {
    if (!d) return;
    setDebriefBusy(true);
    patchSim(id, (x) => { x.debriefError = null; });
    try {
      const task = await runBackgroundOperation("simulation-debrief", { sim: d }, { title: "미팅 종합 평가", owner: { type: "simulation", id }, route: { name: "sim", id }, targetKey: id });
      await task.result;
    } catch (e) {
      console.error(e);
      patchSim(id, (x) => {
        x.debriefError = turnErrorText(e);
      });
    } finally {
      setDebriefBusy(false);
    }
};
  const retryTurn = () => { if (busy || skillBusy || !active) return; patchSim(id, (x) => { x.turnError = null; }); runTurn(); };
  useEffect(() => {
    if (sim && !sim.msgs.length && active && !sim.turnError) runTurn();
    else if (sim && !active && !sim.debrief && !sim.debriefError) finish(getSim(id));
  }, []);
  const suggestionContext = useMemo(() => JSON.stringify(sim.msgs.map(({ id: id2, who, text, segs, materials, stopped }) => ({ id: id2, who, text, segs, materials, stopped }))), [sim.msgs]);
  useEffect(() => {
    setSuggestionBusy(false);
    const last = lastMessage;
    if (!active || busy || recommendationStreaming || sim.turnError || !needsRecommendation) return;
    const c = new AbortController();
    setSuggestionBusy(true);
    const save = (suggest) => {
      if (!c.signal.aborted) patchSim(id, (x) => applyTurnSuggestions(x, last.id, suggest, last.text));
    };
    const finishRecommendation = (suggestions) => {
      if (c.signal.aborted) return;
      patchSim(id, (x) => {
        const current = x.msgs.at(-1);
        if (x.status !== "active" || current?.id !== last.id || current.text !== last.text) return;
        current.recommendationStatus = suggestions.length ? "done" : "failed";
        applyTurnSuggestions(x, last.id, suggestions, last.text);
      });
    };
    completeSuggestions(sim, last.text || "", [], { signal: c.signal, onUpdate: save, recommendationCount: CHAT_RECOMMENDATION_COUNT }).then(finishRecommendation).catch((error) => {
      finishRecommendation(error?.suggestions || []);
    }).finally(() => {
      if (!c.signal.aborted) setSuggestionBusy(false);
    });
    return () => c.abort();
  }, [id, suggestionContext, recommendationStreaming, busy, active, sim.turnError, suggestionRetry]);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el && followReply.current) el.scrollTop = el.scrollHeight;
  }, [sim.msgs.length, stream?.text, sim.debrief, sim.skillRuns]);
  useLayoutEffect(() => {
    if (!focusDraft.current) return;
    focusDraft.current = false;
    const editor = document.getElementById("sim-ed");
    if (!editor?.isContentEditable) return;
    editor.focus();
    const selection = window.getSelection();
    if (selection) selection.collapse(editor, editor.childNodes.length);
  }, [draft]);

  const runSkill = async (skillId, segs = draftRef.current, requestRefs = []) => {
    if (busy || skillBusy || skillRunning.current || !active || !SIMULATION_SKILL[skillId]) return;
    const current = getSim(id);
 if (!current || current.status !== 'active') return;
    let request;
    try { request = skillRequest(current, skillId, segs); request.refs=[...new Set([...request.refs,...requestRefs])].slice(0,40); }
    catch (e) { toast(e.message, 'warn'); return; }
    const runId = uid("skill"), startedAt = Date.now();
    skillRunning.current = true;
    patchSim(id,x=>{x.skillRuns=[...(x.skillRuns || []),{id:runId,skillId,prompt:request.prompt,requestRefs:request.refs,status:'running',startedAt,stages:{},progress:'현재 미팅 맥락을 준비하고 있어요…'}];});
setDraft([]);
setDraftEvidence(null);
setSkillBusy(true);
followReply.current=true;
    const change=fn=>patchSim(id,x=>{const run=x.skillRuns?.find(r=>r.id===runId);if(run)fn(run);});
    try {
      const task = await runBackgroundOperation("simulation-skill", { simId: id, runId, request, run: { skillId, prompt: request.prompt, requestRefs: request.refs, startedAt } }, { title: "미팅 제안 스킬 실행", owner: { type: "simulation", id }, route: { name: "sim", id }, targetKey: runId });
      change((run) => {
        run.backgroundJobId = task.id;
      });
      await task.result;
    } catch (e) {
      change((run) => {
        run.status = e.code === "cancelled" ? "cancelled" : "error";
        run.error = run.status === "cancelled" ? "스킬 실행을 취소했어요." : e.message || "자료를 준비하지 못했어요. 다시 실행해 주세요.";
      });
    } finally {
      skillRunning.current = false;
      setSkillBusy(false);
    }
};

  const send = () => {
    const segs = draftRef.current;
    if (inputBlocked || skillBusy || !active || plainLen(segs) < 2) return;
    patchSim(id, (x) => {
      const last = x.msgs.at(-1);
      if (x.turnError && last?.who === "me") {
        last.previousVersions = [...last.previousVersions || [], { segs: last.segs, ts: last.ts, materials: last.materials, skillRunId: last.skillRunId }];
        last.segs = structuredClone(segs);
        last.ts = Date.now();
        if (draftEvidence) {
          last.materials = structuredClone(draftEvidence.sources);
          last.skillRunId = draftEvidence.runId;
        } else {
          delete last.materials;
          delete last.skillRunId;
        }
      } else x.msgs.push({ id: uid("m"), who: "me", segs: structuredClone(segs), ts: Date.now(), ...draftEvidence ? { materials: structuredClone(draftEvidence.sources), skillRunId: draftEvidence.runId } : {} });
      x.turnError = null;
      x.cur.suggest = [];
      x.cur.suggestFor = null;
    });
    setDraft([]);
    setDraftEvidence(null);
    followReply.current = true;
    runTurn();
};
  const fillDraft = (segs) => {
    focusDraft.current = true;
    setDraftEvidence(null);
    setDraft(structuredClone(segs));
  };
  const endMeeting = () => {
    if (meetingBusy) return;
    const d = patchSim(id, (x) => { if (x.status === 'active') x.status = 'ended'; });
    if (d) finish(d);
};
  const again = (lv) => { if (!requireLogin()) return; const s = putSim(newSim(sim.setup, lv || sim.level, personaOf(sim.profile))); go({ name: 'sim', id: s.id }); };
  const toProposal = () => {
    if (!requireLogin()) return;
    const pid = createProposal();
    const mine = sim.msgs.filter((m) => m.who === 'me');
    const shared = sharedSkillSources(sim);
    const all = [...new Set([...setupRefs(sim.setup), ...mentionedRefs(sim), ...shared.map(s=>s.ref).filter(Boolean)])];
    const memo = `

[제안 시뮬레이션 · ${L.name} · ${{ won: "설득 성공", lost: "미팅 종료", ended: "마무리", active: "진행 중" }[sim.status]} · 만족도 ${sim.cur.satisfaction}]
` + mine.slice(-4).map((m) => "- " + m.segs.map((x) => x.t != null ? x.t : "").join("").replace(/\s+/g, " ").trim().slice(0, 120)).join("\n");
    update(pid, (d) => {
      d.title = sim.setup.title || (sim.profile.company + ' · ' + (sim.profile.interests[0] || '제안'));
      d.customer = sim.profile.company; d.ind = sim.profile.ind || null; d.reqTab = 'free';
      const references = shared.length ? '\n\n[대화에 사용한 참고 자료]\n' + shared.map(s=>'- '+s.title+(s.url?' · '+s.url:'')).join('\n') : '';
      d.req.free = [...structuredClone(sim.setup.req), ...seg(memo + references)];
      d.ctx = { products: all.filter((r) => r.startsWith('product:')).map((r) => r.split(':')[1]), solutions: all.filter((r) => r.startsWith('solution:')).map((r) => r.split(':')[1]), cases: all.filter((r) => r.startsWith('case:')).map((r) => r.split(':')[1]) };
    });
    toast('시뮬레이션 내용으로 새 제안서를 만들었어요');
    go({ name: 'proposal', id: pid });
};

  const agg = useMemo(() => aggregate(sim.cur.scores), [sim.cur.scores]);
  const suggestedSegments = useMemo(() => {
    if (!topSuggestion) return null;
    const refs = suppliedRefs(sim);
    return topSuggestion.segs.flatMap((s) => s.ref ? [s] : textToSegs(s.t, refs));
  }, [sim, topSuggestion]);
  const hasDraft = draft.some((s) => s.ref || s.t?.trim());
  const acceptSuggestion = !inputBlocked && !skillBusy && !hasDraft && suggestedSegments ? () => fillDraft(suggestedSegments) : void 0;
  const placeholder = waitingForReply ? "..." : inputBlocked ? "추천 답변을 준비하고 있어요…" : suggestedSegments ? segPlain(suggestedSegments, (ref) => tagMeta(ref)?.short || ref) : "@로 DSS 연결";
  return <div className={"sim lv-" + sim.level + (drawerOpen ? " drawer-open" : "")}>
    <div className="sim-chat">
      <div className="sim-head">
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => go({ name: "sim" })} aria-label="시뮬레이션 설정으로" title="새 시뮬레이션 · 기록">
          <Icon name="chevL" size={16} />
        </button>
        <button className="sim-who" onClick={() => setDrawer(true)} aria-label={sim.profile.name + " 프로필 · 실시간 평가 보기"}>
          <Avatar pf={sim.profile} size={38} mood={sim.cur.mood} satisfaction={sim.cur.satisfaction} />
          <span className="sim-who-t">
            <b>{sim.profile.name} <span>{sim.profile.role}</span></b>
            <span className="faint">{sim.profile.company}</span>
          </span>
        </button>
        <span className="sp" />
        {active ? <button className="btn btn-sm sim-end" disabled={meetingBusy} onClick={endMeeting}>
          <SimIcon name="flag" size={14} />
          <span>미팅 마무리</span>
        </button> : <button className="btn btn-sm sim-end" onClick={() => again()}><Icon name="refresh" size={14} /><span>다시 하기</span></button>}
      </div>
      <div className="sim-list" ref={listRef} role="log" aria-live="polite" aria-busy={busy || skillBusy} onScroll={() => {
    const el = listRef.current;
    followReply.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }}>
        {[...sim.msgs.map((m, i) => ({ kind: "message", key: m.id, ts: m.ts || 0, m, i })), ...(sim.skillRuns || []).map((run) => ({ kind: "skill", key: run.id, ts: run.startedAt, run }))].sort((a, b) => a.ts - b.ts).map((event) => event.kind === "message" ? <Msg key={event.key} m={event.m} sim={sim} first={event.i === 0} peek={peek} /> : <SimulationSkillResult key={event.key} run={event.run} peek={peek} busy={busy || skillBusy || !active} onOpen={() => setSkillPopup(event.run.id)} onRetry={() => runSkill(event.run.skillId, [{ t: event.run.prompt || "" }], event.run.requestRefs || [])} />)}
        {sim.turnError && !busy && active && <FeedbackPopup message={sim.turnError} actionLabel="다시 시도" onAction={retryTurn} />}
        {stream && !sim.msgs.some((m) => m.id === stream.id) && <div className="sim-msg cust">
          <Avatar pf={sim.profile} size={36} mood={sim.cur.mood} satisfaction={sim.cur.satisfaction} />
          <div className="sim-b-w">
            <span className="sim-b-n">{sim.profile.name} {sim.profile.role}</span>
            <div className="sim-b">
              {stream.text ? <>{stream.text}<i className="sim-caret" /></> : <span className="sim-typing" aria-label="입력 중"><i /><i /><i /></span>}
            </div>
            <div className="sim-fb-slot" aria-hidden="true" />
          </div>
        </div>}
        {!active && <Result sim={sim} onAgain={again} onProposal={toProposal} debriefBusy={debriefBusy} onRetryDebrief={() => finish(getSim(id))} />}
      </div>
      {active && <div className="sim-foot sim-comp" aria-busy={inputBlocked}>
        <MentionEditor id="sim-ed" label="고객에게 보낼 말" value={draft} onChange={(value) => {
    setDraft(value);
    if (!plainLen(value)) setDraftEvidence(null);
  }} onEnter={send} onTab={acceptSuggestion} disabled={inputBlocked} peek={peek} mentionOptions={{ includeAll: false, initialType: "product", skills: SIMULATION_SKILLS, onSkillPick: (skillId, segs) => {
    if (!busy && !skillBusy) {
      runSkill(skillId, segs);
    } else toast("진행 중인 답변 준비를 마친 뒤 스킬을 선택해 주세요.", "warn");
  } }} placeholder={placeholder}>
          {!hasDraft && <div className="sim-placeholder">
            <span className={waitingForReply ? "sim-waiting-dots text-shimmer" : void 0} aria-hidden="true">{placeholder}</span>
            {acceptSuggestion && <> <button type="button" className="sim-complete" aria-label="추천 답변 자동완성" onClick={acceptSuggestion}>
                <kbd>Tab</kbd>
                <span>자동완성</span>
              </button>
            </>}
          </div>}
        </MentionEditor>
        <div className="sim-comp-actions">
          {recommendationFailed && !inputBlocked && <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
    patchSim(id, (x) => {
      const last = x.msgs.at(-1);
      if (last?.id === lastMessage.id) last.recommendationStatus = "done";
    });
    setSuggestionRetry((n) => n + 1);
  }}>추천 답변 다시 받기</button>}
          <button type="button" className="sim-send" disabled={inputBlocked || skillBusy || plainLen(draft) < 2} onClick={send} aria-label="보내기" title="보내기">
            <SimIcon name="send" size={22} />
          </button>
        </div>
      </div>}
    </div>
    <aside className="sim-panel" aria-label="고객 만족도 · 제안 품질 · 참고할 제안서">
      <div className="sim-panel-h">
        <b>실시간 평가</b>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setDrawer(false)} aria-label="닫기"><Icon name="x" /></button>
      </div>
      <PersonCard sim={sim} />
      <SatCard sim={sim} busy={sim.msgs.some((m) => m.evaluationStatus === "pending")} />
      <QualityCard sim={sim} agg={agg} busy={sim.msgs.some((m) => m.evaluationStatus === "pending")} />
      <SimilarCard sim={sim} onOpen={setDetail} />
    </aside>
    {drawerOpen && <div className="sim-scrim" onClick={() => setDrawer(false)} />}
    {detail && <ScenarioStoryboard key={detail.id} s={detail} go={go} onClose={() => setDetail(null)} />}
    {skillPopup && sim.skillRuns?.find((r) => r.id === skillPopup) && (() => {
    const run = sim.skillRuns.find((r) => r.id === skillPopup);
    return <SimulationSkillModal run={run} onClose={() => setSkillPopup(null)} busy={inputBlocked || skillBusy || !active} peek={peek} onRetry={() => runSkill(run.skillId, [{ t: run.prompt || "" }], run.requestRefs || [])} onUse={(reply) => {
      fillDraft(skillDraftSegments(run.result, reply.text));
      const ids = new Set(reply.source_ids || []);
      setDraftEvidence({ runId: run.id, sources: ids.size ? run.result.sources.filter((s) => ids.has(s.id)) : run.result.sources || [] });
      setSkillPopup(null);
    }} />;
  })()}
    {peek.node}
  </div>;
}

const PersonCard = React.memo(function PersonCard2({ sim }) {
  const pf = sim.profile;
  const per = personaOf(pf);
  return <Tip className="sim-card sim-person" label={pf.name + " 프로필 상세"} width={432} interactive content={() => <ProfileCard pf={pf} level={sim.level} mood={sim.cur.mood} satisfaction={sim.cur.satisfaction} compact />}>
    <div className="spc">
      <span className="spc-photo">
        <Portrait who={per} mood={sim.cur.mood} satisfaction={sim.cur.satisfaction} size={84} round={false} title={pf.name + " · 만족도 " + sim.cur.satisfaction} />
      </span>
      <span className="spc-t">
        <span className="spc-co">{pf.company}{pf.ind ? " · " + indName(pf.ind).split(" · ")[0] : ""}</span>
        <b>{pf.name}<span className="num">{pf.age || per.age}</span></b>
        <span className="spc-role">{pf.role}</span>
        <LevelBadge level={sim.level} small />
      </span>
    </div>
  </Tip>;
});

const Msg = React.memo(function Msg2({ m, sim, first, peek }) {
  if (m.who === "me") {
    return <div className="sim-msg me">
      <div className="sim-b">
        {m.segs.map((x, j) => x.t != null ? <React.Fragment key={j}>{x.t}</React.Fragment> : <MentionInline key={j} r={x.ref} peek={peek} />)}
      </div>
    </div>;
  }
  const ev = m.ev;
  const cn = (ids) => (ids || []).map((id) => sim.profile.concerns.find((c) => c.id === id)).filter(Boolean);
  const concernLabel = (concern) => String(concern.short || concern.text || "").replaceAll("가맹점중", "가맹점주");
  return <div className="sim-msg cust" data-message-id={m.id}>
    <Avatar pf={sim.profile} size={36} mood={ev && ev.mood} satisfaction={ev?.satisfaction ?? sim.cur.satisfaction} />
    <div className="sim-b-w">
      <span className="sim-b-n">{sim.profile.name} {sim.profile.role}</span>
      <div className="sim-b">{m.text}{(m.stopped || m.incomplete) && <em className="sim-stopped"> · 중단됨</em>}</div>
      <div className="sim-fb-slot" aria-busy={m.evaluationStatus === "pending"} aria-label="답변 피드백">
        {m.evaluationStatus === "pending" && <span className="sim-fb-loading" role="status">만족도 평가 중...</span>}
        {ev && !first && <div className="sim-fb">
          <span className={"sim-delta " + (ev.delta > 0 ? "up" : ev.delta < 0 ? "down" : "flat")}>
            {ev.delta > 0 ? <SimIcon name="up" size={11} stroke={2.6} /> : ev.delta < 0 ? <SimIcon name="down" size={11} stroke={2.6} /> : null}
            <span className="num">{ev.delta > 0 ? "+" + ev.delta : ev.delta < 0 ? ev.delta : "±0"}</span>
          </span>
          {ev.why && <span className="sim-why">{ev.why}</span>}
          {cn(ev.revealed).map((c) => <span key={"r" + c.id} className="sim-ce open"><Icon name="alert" size={11} stroke={2.4} />새 우려 · {concernLabel(c)}</span>)}
          {cn(ev.resolved).map((c) => <span key={"s" + c.id} className="sim-ce ok"><Icon name="check" size={11} stroke={3} />우려 해소 · {concernLabel(c)}</span>)}
        </div>}
        {["error", "interrupted"].includes(m.evaluationStatus) && <span className="sim-fb-error">피드백을 불러오지 못했어요. 대화는 계속할 수 있어요.</span>}
      </div>
    </div>
  </div>;
});

function Result({ sim, onAgain, onProposal, debriefBusy = false, onRetryDebrief }) {
  const L = LV[sim.level];
 const d = sim.debrief;
  const agg = aggregate(sim.cur.scores);
  const title = { won: '설득 성공', lost: '고객이 미팅을 끝냈어요', ended: '미팅 마무리' }[sim.status];
  return <div className={"sim-result st-" + sim.status}>
    <div className="sr-h">
      <span className="sr-ic">
        {sim.status === "won" ? <Icon name="check" size={18} stroke={3} /> : sim.status === "lost" ? <Icon name="x" size={18} stroke={3} /> : <SimIcon name="flag" size={17} />}
      </span>
      <div><b>{title}</b><span>{sim.status === "won" ? sim.profile.ask : `${L.name} · 성공 기준 만족도 ${L.win}`}</span></div>
      <span className="sr-n"><em>만족도</em><b className="num">{sim.cur.satisfaction}</b></span>
      <span className="sr-n"><em>제안 품질</em><b className="num">{agg.total ?? "—"}</b></span>
    </div>
    {!d && sim.debriefError && !debriefBusy ? <FeedbackPopup message={sim.debriefError} actionLabel={onRetryDebrief ? "총평 다시 받기" : void 0} onAction={onRetryDebrief} /> : !d ? <p role="status"><span className="spin" />전략 Agent가 총평을 정리하는 중…</p> : <div className="sr-b">
      <p className="sr-v">
        <span className="sr-agent"><Icon name="sparkle" size={12} />전략 Agent 총평</span>
        {d.verdict}
        {d.ai ? "" : <span className="faint"> · 이전 방식 자동 총평</span>}
      </p>
      <div className="sr-cols">
        <div><span className="k ok">잘한 점</span><ul>{d.good.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div><span className="k warn">고칠 점</span><ul>{d.improve.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </div>
      <p className="sr-next"><Icon name="arrowR" size={13} />{d.next}</p>
    </div>}
    <div className="sr-acts">
      <button className="btn btn-primary btn-sm" onClick={onProposal}><Icon name="plus" size={14} stroke={2.4} />이 흐름으로 제안서 시작</button>
      <button className="btn btn-sm" onClick={() => onAgain()}><Icon name="refresh" size={14} />같은 고객과 다시</button>
      {sim.level < 3 && <button className="btn btn-sm" onClick={() => onAgain(sim.level + 1)}>{LV[sim.level + 1].name}으로 다시</button>}
    </div>
  </div>;
}

// ---------- right panel ----------
function Spark({ data, win, lose }) {
  const W = 300, H = 54, pad = 4;
  const n = data.length;
  if (n < 2) return <svg className="sim-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2={W} y1={H - (win / 100) * H} y2={H - (win / 100) * H} className="win" /></svg>;
  const x = (i) => pad + (i * (W - pad * 2)) / (n - 1);
  const y = (v) => H - pad - (v / 100) * (H - pad * 2);
  const d = data.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  return (
    <svg className="sim-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" x2={W} y1={y(win)} y2={y(win)} className="win" />
      <line x1="0" x2={W} y1={y(lose)} y2={y(lose)} className="lose" />
      <path d={d + ` L${x(n - 1)} ${H} L${x(0)} ${H}z`} className="area" />
      <path d={d} className="ln" />
      <circle cx={x(n - 1)} cy={y(data[n - 1].v)} r="3.2" className="pt" />
    </svg>
  );
}
const SatCard = React.memo(function SatCard({ sim, busy }) {
  const L = LV[sim.level]; const c = sim.cur;
  const mood = { happy: '호의', flat: '중립', stern: '불만' }[resolveExpression(c.satisfaction, c.mood)];
  const lastEv = [...sim.msgs].reverse().find((m) => m.ev && m.who === 'cust');
  const delta = lastEv && sim.msgs.indexOf(lastEv) > 0 ? lastEv.ev.delta : 0;
  const k = c.satisfaction >= L.win ? 'ok' : c.satisfaction >= 55 ? 'good' : c.satisfaction >= 35 ? 'warn' : 'bad';
  const nRes = sim.profile.concerns.filter((x) => x.resolved).length;
  return (
    <Tip className={'sim-card sim-sat b-' + k} label="고객 만족도 상세" content={() => (
      <div className="tp">
        <b className="tp-h">고객 만족도 <span className="num">{c.satisfaction}</span></b>
        <div className="tp-rows">
          <span>신뢰</span><Bar v={c.trust} /><b className="num">{c.trust}</b>
          <span>관심</span><Bar v={c.interest} /><b className="num">{c.interest}</b>
          <span>우려 해소</span><Bar v={sim.profile.concerns.length ? (nRes / sim.profile.concerns.length) * 100 : 100} /><b className="num">{nRes}/{sim.profile.concerns.length}</b>
        </div>
        {c.why && <p className="tp-p"><span className="k">최근 변화</span>{c.why}</p>}
        <ul className="tp-cc">{sim.profile.concerns.map((x) => <li key={x.id} className={x.resolved ? 'ok' : x.revealed ? 'open' : 'hidden'}>{x.resolved ? '해소 · ' : x.revealed ? '미해소 · ' : '숨음 · '}{x.revealed ? x.text : '아직 드러나지 않은 우려'}</li>)}</ul>
        <p className="tp-p"><span className="k">성공 조건</span>만족도 {L.win} 이상 + 우려 해소 + 결정 요청 → {sim.profile.ask}</p>
      </div>
    )}>
      <div className="sc-h"><span>고객 만족도</span><span className={'sc-mood m-' + k}>{mood}</span></div>
      <div className="sc-v">
        <b className="num">{c.satisfaction}</b>
        {delta !== 0 && <span className={'sc-d ' + (delta > 0 ? 'up' : 'down')}>{delta > 0 ? '+' + delta : delta}</span>}
        {busy && <span className="spin" title="고객이 답하는 중" />}
      </div>
      <div className="sc-meter" aria-hidden="true">
        <i style={{ width: c.satisfaction + '%' }} />
        <b className="lose" style={{ left: L.lose + '%' }} /><b className="win" style={{ left: L.win + '%' }}><span>성공 {L.win}</span></b>
      </div>
      <Spark data={sim.trend} win={L.win} lose={L.lose} />
      <div className="sc-cc">
        {sim.profile.concerns.map((x) => <span key={x.id} className={'sc-c ' + (x.resolved ? 'ok' : x.revealed ? 'open' : 'hidden')} title={x.revealed ? x.text : '아직 드러나지 않은 우려'}>{x.resolved ? <Icon name="check" size={10} stroke={3} /> : x.revealed ? <Icon name="alert" size={10} stroke={2.4} /> : <b>?</b>}{x.revealed ? x.short : '숨은 우려'}</span>)}
      </div>
    </Tip>
  );
});
const QualityCard = React.memo(function QualityCard2({ sim, agg, busy }) {
  const b = agg.total == null ? null : band(agg.total);
  return <section className="sim-card sim-q" aria-label="제안 품질">
    <div className="sc-h">제안 품질</div>
    <div className="sc-v">
      <b className="num">{agg.total ?? "—"}</b>
      {agg.total != null && <span className="sc-of num">/ 100</span>}
      {b && <span className={"sc-band b-" + b.k}>{b.label}</span>}
      {busy && <span className="sc-eval"><span className="spin" />평가 중</span>}
    </div>
    <div className={"sq-cats" + (busy ? " pending" : "")}>
      {agg.cats.map((c) => <Tip key={c.id} className={"sq-cat " + (c.v == null ? "" : bandCls(c.v))} label={c.name + " 상세"} content={() => <CatTip c={c} sim={sim} />}>
        <span className="sq-n"><Icon name={c.icon} size={14} />{c.name}</span>
        <Bar v={c.v} />
        <b className="num">{c.v ?? "—"}</b>
      </Tip>)}
    </div>
  </section>;
});
function CatTip({ c, sim }) {
  const sc = sim.cur.scores || {}; const notes = sim.cur.notes || {};
  return (
    <div className="tp">
      <b className="tp-h"><span>{c.name}</span><span className="num">{c.v ?? '—'}</span></b>
      <p className="tp-sub">제안서 검토 ‘{c.desc}’ 중 대화로 확인할 수 있는 기준</p>
      <div className="tp-crit">
        {c.crit.map((id) => (
          <div key={id} className={'tc ' + (sc[id] == null ? '' : bandCls(sc[id]))}>
            <div className="tc-h"><b>{critName(id)}</b><span className="num">{sc[id] ?? '—'}</span></div>
            <Bar v={sc[id]} />
            <p>{notes[id] || CHAT_DESC[id]}</p>
            <p className="tc-d">{CR[id] ? CR[id].desc : ''}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
const SimilarCard = React.memo(function SimilarCard2({ sim, onOpen }) {
  const list = useMemo(() => similarScenarios(sim, 3), [sim]);
  const stage = SIM_STAGES[STAGE_IX[sim.cur.stage] ?? 0];
  return <section className="sim-card sim-sim" aria-label="참고할 기존 제안서">
    <div className="sc-h">참고할 기존 제안서</div>
    <div className="ss-list">
      {list.map(({ s, why, tip, strat }) => {
    const all = s.flow.flatMap((g) => g.slides.map((x2) => ({ ...x2, key: g.key })));
    const keys = stage.keys;
    let k = all.findIndex((x2) => keys.includes(x2.key));
    if (k < 0) k = 0;
    const x = all[k];
    const tags = new Set([strat?.label, REQ_TYPES[s.req]?.label.split(" · ")[0], ...why].filter(Boolean));
    return <Tip as="button" key={s.id} className="ssc" onClick={() => onOpen(s)} label={s.title + " 상세 보기"} content={() => <div className="tp">
            <b className="tp-h">{tip.label}</b>
            <p className="tp-p">{tip.q}</p>
            {tip.a && <p className="tp-p">{tip.a}</p>}
          </div>}>
          <span className="ssc-th">{x && LAYOUT[x.f] ? <FitSlide f={x.f} ov={ovOf(s.id, k, x.f)} lazy /> : null}</span>
          <span className="ssc-t">
            <b>{s.title}</b>
            <span className="ssc-why">{[...tags].slice(0, 2).map((tag) => <span key={tag}>{tag}</span>)}</span>
          </span>
        </Tip>;
  })}
    </div>
  </section>;
});
