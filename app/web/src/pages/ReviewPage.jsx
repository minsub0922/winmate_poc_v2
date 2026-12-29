import { useWorkContext } from "../services/customer-voice-context.js";
import { isReviewExcluded, missingReviewScores } from "../domain/review/completeness.js";
import { reviewPageImage } from "../domain/review/preview.js";
import { requireDownload, requireLogin } from '../api/session.js';
import '../styles/review-report.css';
import { CriteriaInfo } from '../components/CriteriaInfo.jsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DeleteButton,Icon, Modal, toast, fmtWhen } from '../components/common.jsx';
import { useStore } from "../repositories/proposals.js";
import { reqText } from '../services/search.js';
import { INDUSTRIES } from '../services/catalog.js';
import { PARTS } from '../domain/proposals/parts.js';
import { ACCEPT, KIND_LABEL } from '../domain/review/parse.js';
import { ReviewProposalPicker } from "../components/review-proposal-picker.jsx";
import { CATS, CRITERIA, band, verdictOf, criteriaForReview, REVIEW_CRITERIA_VERSION } from "../domain/review/criteria.js";
import { useReviews, rerunReview, retryReview, deleteReview, isRunning, loadDoc, attachReviewPreview, connectReviewProposal, reportFromServer, reviewWithExclusions, trimPoc } from "../repositories/reviews.js";
import { useJobsState } from "../repositories/jobs.js";
import { getDownloads, DL_ERR, safeName } from '../components/viewer.jsx';
import { partHue } from '../components/common.jsx';
import { TagChip } from '../components/tagcard.jsx';
import { ReviewHover, CriterionDetail, ReviewRadar, ReviewSlides, ReviewPreview, ReviewSlideScores, CheckpointScores, reviewAgentCopy, useReviewAssets, useReviewDeck } from "../components/review-report.jsx";
import { PRODUCTS, SOLUTIONS } from '../services/catalog.js';
import { AgentJobControl, useAdopt } from '../components/AgentJobControl.jsx';
import { modeLabel } from '../services/poc-client.js';
// review profile keeps model / solution names — map them back to the catalog for thumbnails
const prodIdOf = (model) => { const k = String(model || '').replace(/[- ]/g, '').toUpperCase(); const x = PRODUCTS.find((q) => q.model.replace(/[- ]/g, '').toUpperCase() === k); return x ? x.id : null; };
const solIdOf = (name) => { const x = SOLUTIONS.find((q) => q.name === name); return x ? x.id : null; };

const NCRIT = CRITERIA.length;
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
// how the criterion scores of a review were made (older records in this browser keep their own label)
const scoringLabel = (r) => r.scoring === "server" ? "WinMate 에이전트" : r.demo ? "예시" : r.ai ? "AI + 자동 점검 (이전 방식)" : "자동 점검 (이전 방식)";

import { useFileDrop, useReviewStart } from "../components/review-entry.jsx";

// ---------------------------------------------------------------- history page (sidebar · 제안서 검토)
function MiniScore({ r }) {
  if (r.status === 'running') return <span className="rvh-score b-na"><span className="spin" /></span>;
  if (!r.agg) return <span className="rvh-score b-na"><Icon name="alert" size={18} /></span>;
  const b = band(r.agg.overall);
  return <span className={"rvh-score b-" + b.k}><b className="num">{r.agg.overall ?? "—"}</b><span>{b.label}</span></span>;
}
// The same original page images / PPTX layouts used by the review detail screen.
function RvThumbs({ r }) {
  const doc = useDoc(r.id, r.previewAt || r.finishedAt || r.status);
  const deck = useReviewDeck(r, doc);
  const assets = useReviewAssets(deck.proposal ? null : doc);
  const units = (deck.proposal ? deck.units : doc?.units || r.units || []).slice(0, 3);
  return <span className="rvh-thumbs" aria-hidden="true">
    {[0, 1, 2].map((i) => {
    const u = units[i];
    return <span key={i} className={"rvh-th" + (u ? "" : " empty")}>
        {u && (u.layout || u.previewHtml || reviewPageImage(u, assets) || doc?.slides === false || doc?.reviewSource === "external_file") ? <ReviewPreview doc={doc} unit={u} assets={assets} title={`${u.n}${deck.unitLabel} 원본 레이아웃`} /> : u ? <span className="rvh-th-missing" title="평가 상세의 원본 연결에서 같은 PPTX 또는 PDF를 선택해 주세요">
          <Icon name="file" size={16} />
          <span>{doc === null ? "화면 불러오는 중" : "원본 연결 필요"}</span>
        </span> : null}
      </span>;
  })}
  </span>;
}
export function ReviewHistory({ go }) {
  const history = useReviews((s) => s.history);
  const list = useMemo(() => history.map(reviewWithExclusions), [history]);
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const inp = useRef(null);
  const { onFiles, onProposal, confirmation } = useReviewStart(go);
  const { over, bind } = useFileDrop(onFiles);
  const done = list.filter((r) => r.status === 'done' && r.agg);
  const scores = done.flatMap((r) => r.agg.overall == null ? [] : [r.agg.overall]);
  const avg = scores.length ? Math.round(scores.reduce((a, score) => a + score, 0) / scores.length) : null;
  return <div className={"tl rvh" + (over ? " over" : "")} {...bind}>
    <div className="tl-in rvh-in">
      <header className="tl-head rvh-head">
        <div className="tl-title">
          <span className="eyebrow">WinMate · 제안서 검토</span>
          <h1>제안서 검토</h1>
          <p>완성한 제안서를 올리면 {NCRIT}개 검토 기준에 따라 점수와 근거를 정리해 드려요.</p>
        </div>
        <button type="button" className="btn btn-lg rvh-criteria-button" aria-label="검토 기준 전체 보기" aria-haspopup="dialog" onClick={() => setCriteriaOpen(true)}>
          <span className="rvh-criteria-icon"><Icon name="notice" size={15} stroke={2.8} /></span>검토 기준</button>
      </header>
      <div className={"rvh-cta" + (over ? " over" : "")}>
        <div className="rvh-actions">
          <button className="rvh-go" onClick={() => {
    if (requireLogin()) inp.current.click();
  }}>
            <Icon name="upload" size={20} stroke={2.2} />
            {over ? "여기에 놓아 검토할 파일을 선택하세요" : "제안서 검토하기"}
          </button>
          <ReviewProposalPicker onPick={onProposal} />
        </div>
        <span className="rvh-cta-sub">PPTX · PPT · PDF · DOCX 파일을 눌러서 고르거나 이 화면에 끌어다 놓으세요</span>
        <input ref={inp} type="file" accept={ACCEPT} multiple hidden onChange={(e) => {
    onFiles(e.target.files);
    e.target.value = "";
  }} />
      </div>
      {list.length > 0 && <section className="rvh-sec" aria-labelledby="rvh-h">
        <div className="rvh-sec-h">
          <h2 id="rvh-h">검토한 제안서 <span className="num">{list.length}</span></h2>
          {avg != null && <span className="faint">평균 <b className="num">{avg}</b>점</span>}
        </div>
        <ul className="rvh-list" aria-label="검토한 제안서">
          {list.map((r) => {
    const { CATS: CATS2 } = criteriaForReview(r);
    const p = r.profile || {};
    const status = r.status === "done" ? r.summary && r.summary.verdict || verdictOf(r.agg.overall) : r.status === "running" ? "평가 중…" : r.status === "interrupted" ? "중간에 멈췄어요 · 이어서 평가할 수 있어요" : "평가하지 못했어요";
    return <li key={r.id} className="rvh-item">
              <button className="rvh-card" onClick={() => go({ name: "review", id: r.id })} aria-label={r.title + " 평가 열기"}>
                <MiniScore r={r} />
                <span className="rvh-main">
                  <span className="rvh-t">
                    <b>{r.title}</b>
                    {criteriaForReview(r).version < REVIEW_CRITERIA_VERSION && <span className="rvh-demo">이전 기준</span>}
                    {r.demo && <span className="rvh-demo">예시</span>}
                  </span>
                  <span className="rvh-tags">
                    {p.indName && <span className="tag"><Icon name="building" size={11} />{p.indName}</span>}
                    {r.strategy && <span className="tag rvh-strat"><Icon name="target" size={11} />{r.strategy}</span>}
                    {p.customer && <span className="rvh-cust">{p.customer}</span>}
                  </span>
                  <span className="rvh-verdict">{status}</span>
                </span>
                <RvThumbs r={r} />
                {r.agg && <span className="rvh-cats" aria-label="영역별 점수" style={{ "--rvh-category-count": CATS2.length }}>
                  {CATS2.map((c) => {
      const v = r.agg.cats[c.id];
      const b = band(v);
      return <span key={c.id} className={"rvh-cat b-" + b.k} title={c.name + " " + (v == null ? "제외" : v + "점")}>
                      <span className="rvh-cat-l">{c.short}</span>
                      <span className="rvh-cat-bar"><i style={{ height: (v || 0) + "%" }} /></span>
                      <span className="rvh-cat-v num">{v == null ? "—" : v}</span>
                    </span>;
    })}
                </span>}
                <span className="rvh-meta num">{fmtWhen(r.createdAt)}</span>
              </button>
              <DeleteButton className="btn btn-ghost btn-sm btn-icon rvh-del" aria-label={r.title + " 평가 지우기"} confirmation={{ title: "평가 기록을 삭제할까요?", message: r.title + " 평가와 결과를 삭제합니다." }} onClick={() => deleteReview(r.id)} disabled={r.status === "running" && isRunning(r.id)}>
                <Icon name="trash" size={14} />
              </DeleteButton>
            </li>;
  })}
        </ul>
      </section>}
    </div>
    {confirmation}
    {criteriaOpen && <CriteriaInfo onClose={() => setCriteriaOpen(false)} />}
  </div>;
}

// ---------------------------------------------------------------- screen
export function ReviewScreen({ id, go }) {
  const record = useReviews((s) => s.reviews.find((x) => x.id === id) || null);
  const r = useMemo(() => reviewWithExclusions(record), [record]);
  const [modal, setModal] = useState(null);
  useWorkContext("review", () => ({ modal }));
  const inp = useRef(null);
  const { onFiles, confirmation } = useReviewStart(go);
  if (!r) return <div className="boot"><b>이 평가를 찾지 못했어요</b><button className="btn" onClick={() => go({ name: 'home' })}>홈으로</button></div>;
  const done = r.status === 'done';
  return <div className="rv">
    <header className="topbar rv-top">
      <nav className="rv-crumb" aria-label="위치">
        <button className="btn btn-ghost btn-sm" onClick={() => go({ name: "home" })}><Icon name="chevL" size={14} />홈</button>
        <span className="faint">/</span>
        <button className="btn btn-ghost btn-sm rv-crumb-k" onClick={() => go({ name: "reviews" })}>제안서 검토</button>
      </nav>
      <h1 className="rv-title" title={r.title}>{r.title}</h1>
      <span className="rv-files">
        {(r.files || []).map((f) => <span key={f.name} className="tag">
          {KIND_LABEL[f.kind] || f.kind}
          {f.role === "visual" ? " 화면" : ""} · {fmtSize(f.size || 0)}
        </span>)}
      </span>
      <div className="top-right">
        <button className="btn btn-sm" onClick={() => go({ name: "reviews" })}><Icon name="clock" size={14} />평가 내역</button>
        {done && <button className="btn btn-sm" onClick={() => setModal("rerun")}><Icon name="sliders" size={14} />기준 조정 · 다시 평가</button>}
        {done && <button className="btn btn-sm" onClick={() => exportMd(r)}><Icon name="download" size={14} />리포트 저장</button>}
        <button className="btn btn-primary btn-sm" onClick={() => {
    if (requireLogin()) inp.current.click();
  }}>
          <Icon name="upload" size={14} />다른 파일 검토</button>
        <input ref={inp} type="file" accept={ACCEPT} multiple hidden onChange={(e) => {
    onFiles(e.target.files);
    e.target.value = "";
  }} />
      </div>
    </header>
    <div className="rv-body">
      <Report key={id} r={r} onRerun={() => setModal("rerun")} onUpload={() => requireLogin() && inp.current.click()} />
    </div>
    {confirmation}
    {modal === "rerun" && <RerunModal r={r} go={go} onClose={() => setModal(null)} />}
  </div>;
}
function ReviewRecovery({ r, onUpload }) {
  const interrupted = r.status === "interrupted";
  const needsFile = r.noDoc || r.requiresNewFile;
  return <section className="rv-recovery" aria-labelledby="rv-recovery-title">
    <div className="rv-card">
      <Icon name="alert" size={28} />
      <h2 id="rv-recovery-title">{r.cancelled ? "평가를 멈췄어요" : interrupted ? "평가가 중간에 멈췄어요" : "평가하지 못했어요"}</h2>
      <p role="alert">{reviewAgentCopy(r.error) || "보관한 원본으로 이어서 평가할 수 있어요."}</p>
      {!needsFile && <p className="muted">{r.poc?.jobId || r.poc?.retryOf ? "저장된 분석과 채점 결과를 불러와 남은 평가를 이어갑니다." : "이 브라우저에 보관된 파일로 다시 시도할 수 있어요."}</p>}
      <div className="rv-recovery-actions">
        <button className="btn btn-primary" onClick={() => needsFile ? onUpload() : retryReview(r.id)}>
          <Icon name={needsFile ? "upload" : "refresh"} size={16} />
          {needsFile ? "다른 파일 올리기" : interrupted ? "이어서 평가" : "다시 시도"}
        </button>
        {!needsFile && <button className="btn" onClick={onUpload}>다른 파일 올리기</button>}
      </div>
    </div>
  </section>;
}
const REVIEW_STEPS = ["parse", "profile", "ai", "summary"];
const TASK_STATE = { queued: "대기", running: "진행 중", done: "완료", retry: "재검증 필요", error: "실패" };
function ReviewStep({ k, title, r, progress, children }) {
  const idx = REVIEW_STEPS.indexOf(r.stage), i = REVIEW_STEPS.indexOf(k);
  const state = i < idx ? "done" : i === idx ? "on" : "todo";
  const tasks = Object.entries(progress?.tasks || {}).filter(([, task]) => task.stage === k);
  const page = (n) => r.poc?.sheetMap?.[n - 1] || n;
  const { CR: CR2 } = criteriaForReview(r);
  const scores = k === "ai" ? Object.values(progress?.scores || {}) : [];
  const content = <div className="rv-step-detail">
    <header><h4>{title}</h4><span>{state === "done" ? "완료" : state === "on" ? "진행 중" : "대기"}</span></header>
    {k === "parse" && <p>
      {state === "done" ? `전체 ${r.units?.length || 0}${r.unitLabel || "장"} 읽기 완료` : state === "on" ? reviewAgentCopy(r.step) : "파일 읽기를 기다리고 있어요."}
    </p>}
    {k === "ai" && <p>검증 완료 {scores.length}/{progress?.selected?.length || 0}개 기준 · 장별 결과는 도착하는 즉시 열 수 있어요.</p>}
    {tasks.length ? <ul>
      {tasks.map(([id, task]) => <li key={id} data-task-state={task.status}>
        <div><b>{task.message}</b><span>{TASK_STATE[task.status] || task.status}</span></div>
        {task.pages?.length > 0 && <small>대상 {task.pages.map(page).join(", ")}{r.unitLabel || "장"}</small>}
        {task.criteria?.length > 0 && <small>{task.criteria.map((id2) => CR2[id2]?.name || id2).join(" · ")}</small>}
        {task.attempt > 1 && <small>{task.attempt}번째 시도</small>}
        {task.summary && <p>{task.summary}</p>}
        {task.detail && <p>{task.detail}</p>}
      </li>)}
    </ul> : k !== "parse" && <p>{state === "on" ? reviewAgentCopy(r.step) : state === "done" ? "이 단계의 작업을 완료했어요." : "앞 단계가 끝나면 상세 현황이 표시됩니다."}</p>}
    {scores.map((score) => <details key={score.id}>
      <summary>{CR2[score.id]?.name || score.id} · {score.score}점</summary>
      <p>{score.anchor}</p>
      {score.checkpoints?.map((point) => <p key={point.id}>{point.name} · {point.points}점 · {point.reason}</p>)}
      {score.evidence?.map((ev, index) => <p key={index}>{page(ev.sheet)}{r.unitLabel || "장"} · {ev.quote}</p>)}
      {score.improve && <p>{score.improve}</p>}
    </details>)}
  </div>;
  return <ReviewHover as="li" className={"rv-step " + state} label={title + " 작업 현황"} panelClassName="rv-step-hover" content={content}>
    <span className="rv-step-dot">
      {state === "done" ? <Icon name="check" size={12} stroke={3} /> : state === "on" ? <span className="spin" /> : i + 1}
    </span>
    <div><b>{title}</b>{children}</div>
  </ReviewHover>;
}

// ---------------------------------------------------------------- progress
function Progress({ r, progress }) {
    const idx = REVIEW_STEPS.indexOf(r.stage);
  const p = r.profile;
  return <section className="rv-progress" aria-label="제안서 검토 진행" aria-busy="true">
    <div className="rv-prog-head">
      <h2>제안서를 검토하고 있어요</h2>
      <p className="rv-current-step" role="status" aria-live="polite">
        <span className="spin" />
        {reviewAgentCopy(r.step) || "검토를 준비하는 중"}
      </p>
    </div>
    <ol className="rv-steps">
      <ReviewStep r={r} progress={progress} k="parse" title="파일 읽기">
        {idx > 0 && r.units && <span className="muted">전체 {r.units.length}{r.unitLabel || "장"}</span>}
      </ReviewStep>
      <ReviewStep r={r} progress={progress} k="profile" title="제안서 파악">
        {p?.customer && <span className="muted">{p.customer}</span>}
      </ReviewStep>
      <ReviewStep r={r} progress={progress} k="ai" title="AI 채점">{idx >= 2 && <span className="muted">검증된 근거부터 공개</span>}</ReviewStep>
      <ReviewStep r={r} progress={progress} k="summary" title="리포트 작성" />
    </ol>
  </section>;
}

// ---------------------------------------------------------------- server review details
// The server (proposal_score, AI) routes a subset of the criteria ids and scores them 1 · 2 · 3. The report above
// shows those criteria on the 0~100 scale (1→0 · 2→50 · 3→100); this card keeps the server's own view — its aggregate,
// how it routed, the 1 · 2 · 3 distribution and its per-criterion notes.
const PSCORE = { 1: { k: 's1', label: '보완 필요' }, 2: { k: 's2', label: '보통' }, 3: { k: 's3', label: '양호' } };
const ROUTE = { all: "전체 기준 채점", llm: "AI가 기준 선택", rules: "규칙으로 기준 선택", "rules-fallback": "규칙으로 기준 선택(AI 실패)", forced: "지정한 기준" };
const SMODE = { llm: 'AI 채점', rules: '규칙 채점', 'rules-fallback': '규칙 채점(AI 실패)' };
function PocJob({ r }) {
  const poc = r.poc || {};
  useAdopt(poc.jobId, poc.jobId ? { purpose: "review", owner: { type: "review", id: r.id }, title: "제안서 검토 (WinMate 에이전트)" } : null);
  return poc.jobId ? <AgentJobControl id={poc.jobId} title="제안서 검토 (WinMate 에이전트)" inline defaultOpen canCancel={false} /> : null;
}
function PocRow({ s, open, onToggle, unitOf, ul, onUnit, auto, rubric }) {
    const { CR: CR2, CAT: CAT2 } = rubric;
  const c = CR2[s.id];
  const sc = rubric.scoring ? { k: 'b-' + band(s.score).k, label: s.score == null ? '미평가' : '/ 100' } : PSCORE[s.score] || { k: 's0', label: '채점 안 됨' };
  return <div className="pocr-row">
    <button type="button" onClick={onToggle} aria-expanded={open}>
      <span className={"pocr-sc " + sc.k}><b className="num">{s.score == null ? "—" : s.score}</b>{sc.label}</span>
      <span className="pocr-name">
        <b>{c ? c.name : s.id}</b>
        <span>{c && CAT2[c.cat] ? CAT2[c.cat].name + " · " : ""}{SMODE[s.mode] || s.mode || "채점"}{s.anchor ? " · " + s.anchor : ""}</span>
      </span>
      <Icon name={open ? "chevU" : "chevD"} size={15} />
    </button>
    {open && <div className="pocr-body">
      {s.anchor && <p>{s.anchor}</p>}
      {s.checkpoints?.length > 0 && <CheckpointScores points={s.checkpoints} />}
      {s.improve && <div className="rv-fix"><Icon name="wand" size={14} /><div><b>고칠 방법</b><p>{s.improve}</p></div></div>}
      {s.evidence && s.evidence.length > 0 && <ul className="pocr-ev">
        {s.evidence.map((e, i) => {
    const u = unitOf(e.sheet);
    return <li key={i}>
            {u ? <UnitChip n={u} label={ul} onOpen={onUnit} /> : <span className="faint num">{e.sheet || "?"}{ul}</span>}
            <span>“{e.quote}”</span>
          </li>;
  })}
      </ul>}
      {auto && auto.length > 0 && <div className="rv-auto">
        <span className="lbl"><Icon name="search" size={12} />서버 자동 점검 메모</span>
        <ul>{auto.map((n, i) => <li key={i}>{n}</li>)}</ul>
      </div>}
      {typeof s.grounded === "number" && <p className="faint" style={{ fontSize: "var(--text-11-5px)" }}>근거 인용 대조 {Math.round(s.grounded * 100)}%{s.confidence ? " · 확신 " + s.confidence : ""}
      </p>}
      {c && <p className="faint" style={{ fontSize: "var(--text-11-5px)" }}>보는 것 · {c.desc}</p>}
    </div>}
  </div>;
}
function serverScoresForReport(r) {
  return (r.poc?.result?.scores || []).filter((s) => !isReviewExcluded(r.results?.[s.id]) && !isReviewExcluded(s));
}
function PocSection({ r, ul, onUnit }) {
  const rubric = criteriaForReview(r);
  const { CR: CR2, CAT: CAT2 } = rubric;
  const [open, setOpen] = useState(() => new Set());
  const poc = r.poc;
  if (!poc) return null;
  if (poc.status === "skipped") return <p className="rv-note">{reviewAgentCopy(poc.note) || "WinMate 에이전트 평가를 하지 않은 이전 기록이에요. 다시 평가하면 WinMate 에이전트로 채점해요."}</p>;
  if (poc.status === "failed" || poc.status === "cancelled") return <p className="rv-note" role="status">{reviewAgentCopy(poc.error) || "이전 WinMate 에이전트 평가가 완료되지 않았어요. 다시 평가할 수 있어요."}</p>;
  if (poc.status !== "done" || !poc.result) return poc.jobId ? <PocJob r={r} /> : <p role="status">서버 평가를 시작하는 중…</p>;
  const main = r.scoring === 'server';
  const res = poc.result;
 const ag = res.aggregate || {};
  const m = modeLabel(poc.llm);
  const excluded = Object.values(r.results || {}).filter(isReviewExcluded).length;
  const total = main && excluded ? r.agg?.overall : ag.total;
  const tot = typeof total === "number" ? Math.round(total) : null;
  const bk = tot == null ? '' : tot >= 70 ? 'b-good' : tot >= 50 ? 'b-mid' : 'b-bad';
  const map = poc.sheetMap || [];
  const nUnits = (r.units || []).length;
  const unitOf = (sheet) => { const u = map[(Number(sheet) || 0) - 1]; return u && u >= 1 && u <= nUnits ? u : null; };
  const scores = serverScoresForReport(r).sort((a, b) => (a.score == null ? 9 : a.score) - (b.score == null ? 9 : b.score) || (CR2[b.id] && CR2[b.id].w || 0) - (CR2[a.id] && CR2[a.id].w || 0));
  const dist = excluded && rubric.scoring ? Object.fromEntries([0, 1, 2, 3, 4].map((level) => [level, scores.reduce((n, score) => n + (score.checkpoints || []).filter((point) => point.level === level).length, 0)])) : ag.dist || {};
  const unreliable = (res.conversion && res.conversion.unreliable_criteria) || [];
  const toggle = (id) => setOpen((o) => { const n = new Set(o); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return <section className="rv-card pocr" aria-label={main ? "WinMate 에이전트 채점 상세" : "핵심 점검 점수"}>
    <div className="rv-card-h">
      <h3>{main ? "WinMate 에이전트 채점 상세" : "핵심 점검 점수"}</h3>
      <span className="faint">
        {rubric.scoring?.level_points ? "제안서 관점의 0·40·65·85·100점 환산표로 계산한 체크포인트 평균과 서버 집계예요." : rubric.scoring ? "체크포인트 4개의 0~4단계 평가를 합계/16×100으로 계산한 점수와 서버 집계예요." : main ? "WinMate 에이전트가 고른 기준의 1 · 2 · 3점 원래 점수와 서버 집계예요 · 위 점수는 1점→0 · 2점→50 · 3점→100으로 바꾼 값이에요" : "서버가 고른 기준만 1 · 2 · 3점으로 따로 채점했어요 · 위 종합 점수와 다른 방식이에요"}
      </span>
    </div>
    <div className="pocr-head">
      <div className={"pocr-total " + bk} aria-label={"서버 집계 " + (tot == null ? "평가 불가" : tot + "점")}>
        <b className="num">{tot == null ? "—" : tot}</b>
        <span>/ 100</span>
      </div>
      <div className="pocr-sum">
        <h4>{excluded ? verdictOf(total) : ag.verdict || "평가 불가"}{!excluded && ag.band ? " · " + ag.band : ""}</h4>
        <p>채점 기준 {excluded ? scores.length : ag.n_scored || 0}개 · 적용 가능 {excluded ? r.agg?.nApplied || 0 : ag.n_applicable || 0}개{!excluded && typeof ag.weight_coverage === "number" ? ` · 적용 가능 가중치의 ${Math.round(ag.weight_coverage * 100)}%` : ""}. {rubric.scoring?.level_points ? "단계별 환산점수를 평균하고 영역별 동일 비중으로 묶었어요." : rubric.scoring ? "체크포인트 합계/16×100으로 계산하고 영역별 동일 비중으로 묶었어요." : "1점(보완 필요) · 2점(보통) · 3점(양호)을 0 · 50 · 100으로 바꿔 영역 가중치로 묶었어요."}
        </p>
        <div className="pocr-facts">
          {m && <span>처리 방식 · {m.label}</span>}
          {res.route && res.route.mode && <span>{ROUTE[res.route.mode] || res.route.mode}</span>}
          <span className="num">
            {rubric.scoring ? [0, 1, 2, 3, 4].map((level) => `${level}단계 ${dist[level] || 0}개`).join(" · ") : `1점 ${dist["1"] || 0} · 2점 ${dist["2"] || 0} · 3점 ${dist["3"] || 0}`}
          </span>
          {typeof res.grounded_mean === "number" && <span>근거 인용 대조 평균 {Math.round(res.grounded_mean * 100)}%</span>}
        </div>
      </div>
    </div>
    {unreliable.length > 0 && <p className="pocr-warn">업로드한 문서에는 화면 측정값이 없어 {unreliable.map((id) => CR2[id] ? CR2[id].name : id).join(" · ")} 기준의 자동 점검은 참고용이에요.</p>}
    {poc.truncated && <p className="pocr-warn">장이 많아 앞쪽 120{ul}만 서버에서 채점했어요.</p>}
    {(res.risk || []).length > 0 && <p className="pocr-warn">자동 점검 위험 신호 · {res.risk.map((id) => CR2[id] ? CR2[id].name : id).join(" · ")}</p>}
    <div className="pocr-list">
      {scores.map((s) => <PocRow rubric={rubric} key={s.id} s={s} open={open.has(s.id)} onToggle={() => toggle(s.id)} unitOf={unitOf} ul={ul} onUnit={onUnit} auto={(res.auto || {})[s.id]} />)}
      {!scores.length && <div className="rv-empty">채점한 기준이 없어요.</div>}
    </div>
  </section>;
}

// ---------------------------------------------------------------- report
function useDoc(id, version) {
  const [doc, setDoc] = useState(null);
  useEffect(() => {
    let on = true;
    loadDoc(id).then((d) => {
      if (on) setDoc(d || false);
    });
    return () => {
      on = false;
    };
  }, [id, version]);
  return doc;
}
function ScoreRing({ v, size = 132, loading = false }) {
  const b = band(v);
 const r = size / 2 - 9;
 const c = 2 * Math.PI * r;
  return <div className={"rv-ring b-" + b.k + (loading ? " rv-ring-pending rv-shimmer" : "")} style={{ width: size, height: size }} role={loading ? "img" : void 0} aria-label={loading ? "종합 점수 계산 중" : void 0}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} className="trk" strokeWidth="9" fill="none" />
      {!loading && <circle cx={size / 2} cy={size / 2} r={r} className="val" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${c * (v ?? 0) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
    </svg>
    {loading ? <span className="rv-ring-n" aria-hidden="true"><span className="rv-score-placeholder" /></span> : <span className="rv-ring-n"><b className="num">{v ?? "—"}</b><span>/ 100</span></span>}
  </div>;
}
function Badge({ s, small }) {
  const b = band(s);
  return <span className={'rv-badge b-' + b.k + (small ? ' sm' : '')}><b className="num">{s == null ? '—' : s}</b><span>{b.label}</span></span>;
}
function UnitChip({ n, label = '장', onOpen }) { return <button className="rv-uchip num" onClick={(e) => { e.stopPropagation(); onOpen(n); }}>{n}{label}</button>; }
const MAX_PRIORITIES = 3;
function PrioritySkeleton() {
  return <ol className="rv-priority-grid" aria-hidden="true">
    {Array.from({ length: MAX_PRIORITIES }, (_, index) => <li key={index} className="rv-priority-placeholder rv-shimmer">
      <header><span /><span /></header>
      <h4><span /></h4>
      <div className="rv-priority-placeholder-lines"><span /><span /></div>
      <footer><span /><span /></footer>
    </li>)}
  </ol>;
}

function Report({ r: stored, onUpload, onRerun }) {
    const { jobs } = useJobsState();
  const job = jobs.find((j) => j.id === stored.poc?.jobId);
  const progress = stored.status === "done" ? null : job?.reviewProgress;
  const r = useMemo(() => {
    if (!progress) return stored;
    const partial = trimPoc({ evaluation: { criteria_version: stored.criteriaVersion, scores: Object.values(progress.scores || {}), route: { selected: progress.selected || [] } } });
    const out = reportFromServer(partial, stored.sel, stored.poc?.sheetMap || [], stored.units?.length || 0);
    const step = progress.stage === "ai" ? `기준별 채점 ${Object.keys(progress.scores || {}).length}/${progress.selected?.length || 0}개 완료` : progress.stage === "summary" ? "채점 결과를 검증하고 종합평을 작성하는 중" : "전체 문서의 맥락과 검토 기준을 파악하는 중";
    return { ...stored, stage: progress.stage || stored.stage, step, results: out?.results || {}, sel: out?.sel || stored.sel };
  }, [stored, progress]);
  const done = r.status === "done" && !!r.agg;
  const running = r.status === "running";
  const missing = done && (r.criteriaVersion || 1) >= 5 ? missingReviewScores(criteriaForReview(r).CRITERIA, r.results) : [];
  const pageStates = Object.fromEntries((r.poc?.sheetMap || []).map((n, i) => [n, progress?.pages?.[i + 1] || "queued"]));
  const { CR: CR2, CAT: CAT2, CATS: CATS2, CRITERIA: CRITERIA2, version } = criteriaForReview(r);
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [excludedOpen, setExcludedOpen] = useState(false);
  const [evaluationOpen, setEvaluationOpen] = useState(false);
  const [unit, setUnit] = useState(null);
  const [attaching, setAttaching] = useState(false);
  useEffect(() => setUnit(null), [stored.poc?.jobId]);
  const doc = useDoc(r.id, `${r.previewAt || ""}:${!!r.documentParsed}`, true);
  const deck = useReviewDeck(r, doc);
  const assets = useReviewAssets(deck.proposal ? null : doc);
  const p = r.profile || {}, agg = r.agg, res = r.results || {}, ul = deck.unitLabel;
  const priorities = (agg?.priorities || []).filter((id) => CR2[id] && res[id]).slice(0, MAX_PRIORITIES);
  const applied = (r.sel || []).filter((s) => s.applied && res[s.id]);
  const excluded = CRITERIA2.filter((c) => isReviewExcluded(res[c.id]));
  const failMsg = !done ? null : r.scoring === "server" && version >= 6 ? `${agg.nApplied}개 기준에서 삼성 B2B 제안의 고객 과제, DSS 적용, 경쟁력, 제출 완성도를 평가했어요. 100점은 서로 다른 근거를 대조해 강점을 확인한 경우예요.` : r.scoring === "server" && version >= 5 ? `${agg.nApplied}개 기준을 영업 제안서의 결정 범위에서 검토했어요. 단계별 0·40·65·85·100점의 평균이며, 제안에 충분한 수준은 85점입니다.` : r.scoring === "server" && version >= 4 ? `${agg.nApplied}개 기준을 각각 4개 체크포인트의 0~4단계로 검토했어요. 단계 합계/16×100이 항목 점수이며 근거의 충실도와 교차 검증을 구분해요.` : r.scoring === "server" ? `${r.poc?.result?.route?.mode === "forced" ? "선택한" : "WinMate 에이전트가 고른"} 기준 ${agg.nApplied}개를 평가했어요 · 기준 점수는 서버의 1 · 2 · 3점을 0 · 50 · 100점으로 환산했어요.` : r.demo ? null : "이전 방식으로 만든 평가예요 · 기준 조정 · 다시 평가를 누르면 WinMate 에이전트로 다시 채점해요.";
  const perUnit = useMemo(() => {
    const m = {}, add = (n, id) => { if (n) (m[n] ||= new Set()).add(id); };
    for (const s of applied) { const x = res[s.id]; if (x.score == null || x.score >= 85) continue; for (const e of x.evidence || []) add(e.unit, s.id); if (x.src === 'rule' && x.rule) for (const n of x.rule.units || []) add(n, s.id); }
    for (const g of r.geom || []) add(g.u, version === 1 ? 'DS1' : version === 2 ? 'DQ1' : 'DQ5');
    return m;
  }, [r]);
  const openUnit = (n) => {
    if (deck.units.some((u) => u.n === n)) {
      document.dispatchEvent(new CustomEvent("winmate-review-hover-open", { detail: "slide-dialog" }));
      setEvaluationOpen(false);
      setUnit(n);
    } else toast("연결된 제안서에 해당 레이아웃이 없어요.", "warn");
};
  const link = id => {
    try { connectReviewProposal(r.id, id); setUnit(null); }
    catch (e) { toast(e.message, 'warn'); }
  };
  useEffect(() => {
    if (unit != null && !deck.units.some(u => u.n === unit)) setUnit(null);
  }, [deck.units, unit]);
  const attach = async files => {
    if (files.some(f => f.size > 150 * 1048576)) { toast('150MB 이하의 원본 파일을 선택해 주세요', 'warn'); return; }
    setAttaching(true);
    try { await attachReviewPreview(r.id, files); toast('원본 화면을 연결했어요 · 기존 평가 결과는 유지됩니다'); }
    catch (e) { toast(e.message, 'warn'); }
    finally { setAttaching(false); }
  };
  const profile = <div className="rv-reading-content">
    <div><span className="rv-eyebrow">DOCUMENT CONTEXT</span><h4>이 제안서를 이렇게 읽었어요</h4></div>
    <dl className="rv-prof">
      <dt>고객사</dt>
      <dd>{p.customer || "특정 못 함"}</dd>
      <dt>업종</dt>
      <dd>{p.indName || "미정"}</dd>
      <dt>제품</dt>
      <dd>
        {p.products?.length ? <span className="tagchips">
          {p.products.map((x) => {
    const id = prodIdOf(x.model);
    return id ? <TagChip key={x.model} r={"product:" + id} label={x.model} /> : <span key={x.model} className="tag">{x.model}</span>;
  })}
        </span> : "없음"}
        {p.unknownModels?.length > 0 && <p className="faint">카탈로그 밖 모델 · {p.unknownModels.join(", ")}</p>}
      </dd>
      <dt>솔루션</dt>
      <dd>
        {p.solutions?.length ? <span className="tagchips">
          {p.solutions.map((name) => {
    const id = solIdOf(name);
    return id ? <TagChip key={name} r={"solution:" + id} /> : <span key={name} className="tag">{name}</span>;
  })}
        </span> : "없음"}
      </dd>
      {p.linkedReq && <><dt>요구사항</dt><dd>{r.settings?.linkedTitle || "연결됨"}</dd></>}
    </dl>
    {p.parts && <PartFlow parts={p.parts} ul={ul} onUnit={openUnit} />}
    <div className="rv-reading-notes">
      {version < REVIEW_CRITERIA_VERSION && <p>이전 {CATS2.length}개 영역·{CRITERIA2.length}개 기준으로 만든 평가입니다. 다시 평가하면 새 기준을 적용합니다.</p>}
      {r.demo && <p>{r.ai && r.scoring === "server" ? "가상 고객의 예시 제안서를 실제 AI로 검토한 기록입니다." : "가상 고객의 예시 리포트로, 실제 AI 평가 결과가 아닙니다."}</p>}
      {failMsg && <p>{failMsg}</p>}
      {r.poc?.result?.conversion?.visual?.provided && <p>실제 화면 확인: {r.poc.result.conversion.visual.pages.map((n) => (r.poc.sheetMap || [])[n - 1] || n).join(", ")}
        {ul}. 나머지는 본문과 구조로 평가했습니다.</p>}
      {r.poc?.result?.conversion?.pipeline === "restored_pptx" ? <p>PowerPoint 레이아웃을 복원해 본문, 도형 배치, 글자 크기와 넘침을 함께 검토했습니다.</p> : r.sourceKind === "external_file" && !r.poc?.result?.conversion?.visual?.provided && <p>이 외부 파일은 전체 본문과 구성으로 검토했습니다. 원본 화면은 별도로 확인할 수 있어요.</p>}
    </div>
  </div>;
  return <div className="rv-report rv-report-redesign">
    {missing.length > 0 && <section className="rv-card rv-incomplete" role="alert">
      <h3>평가 점수가 누락된 기록입니다</h3>
      <p>{missing.map((id) => CR2[id]?.name || id).join(" · ")} 항목의 점수가 없습니다. 전체 {CRITERIA2.length}개 기준으로 다시 평가해 주세요.</p>
      <button className="btn btn-primary" onClick={onRerun}>전체 기준 다시 평가</button>
    </section>}
    <section className="rv-hero rv-overview" aria-label="평가 결과">
      <div className="rv-overview-body">
        <div className="wm-ci-ring">
          <ScoreRing v={done ? agg.overall : null} size={100} loading={running} />
          {done && <button type="button" className="wm-ci-btn" aria-label="검토 점수 기준 보기" aria-haspopup="dialog" onClick={() => setCriteriaOpen(true)}>
            <Icon name="notice" size={16} stroke={2.8} />
          </button>}
        </div>
        {done ? <>
          <div className="rv-hero-t">
            <h2>{r.summary?.verdict || verdictOf(agg.overall)}</h2>
            {r.summary?.summary && <p>{reviewAgentCopy(r.summary.summary)}</p>}
          </div>
          <div className="rv-overview-actions">
            <ReviewHover label="이렇게 읽었어요" className="btn btn-sm rv-reading-button" content={profile}>
              <Icon name="search" size={15} />이렇게 읽었어요</ReviewHover>
            <button type="button" className="btn btn-sm rv-excluded-button" aria-haspopup="dialog" onClick={() => setExcludedOpen(true)}>생략된 평가 요소 <span className="num">{excluded.length}</span>
            </button>
          </div>
        </> : <div className="rv-live-content">
          {running ? <Progress r={r} progress={progress} /> : <ReviewRecovery r={r} onUpload={onUpload} />}
        </div>}
      </div>
      {done || running ? <ReviewRadar review={r} onUnit={openUnit} unitLabel={ul} loading={running} /> : <dl className="rv-score-summary" aria-label="영역별 점수">
        {CATS2.map((c) => <div className="rv-score-pending" key={c.id}>
          <dt>{c.name}</dt>
          <dd><span className="rv-score-placeholder" role="img" aria-label={c.name + " 점수 대기"} /></dd>
        </div>)}
      </dl>}
    </section>
    {(done || running) && <section className="rv-card rv-priorities" aria-label="먼저 고칠 것" aria-busy={running || void 0}>
      <div className="rv-card-h">
        <div>
          <span className="rv-eyebrow">NEXT ACTIONS</span>
          <h3>먼저 고칠 것 {done && <span className="rv-count num">{priorities.length}</span>}</h3>
        </div>
        {done && r.poc && <button type="button" className="rv-evaluation-link" aria-haspopup="dialog" onClick={() => setEvaluationOpen(true)}>평가지 전문 보기</button>}
      </div>
      {running ? <PrioritySkeleton /> : priorities.length ? <ol className="rv-priority-grid" tabIndex={0}>
        {priorities.map((id, i) => {
    const c = CR2[id], x = res[id], units = [.../* @__PURE__ */ new Set([...(x.evidence || []).map((e) => e.unit), ...x.rule?.units || []])].filter(Boolean);
    return <li key={id}>
            <header>
              <span className="rv-priority-number num">{String(i + 1).padStart(2, "0")}</span>
              <span className="faint">{CAT2[c.cat].name}</span>
              <Badge s={x.score} small />
            </header>
            <h4 className="rv-priority-title">
              <span>{c.name}</span>
              <ReviewHover label={c.name + " 수정 상세"} className="rv-priority-info" content={<CriterionDetail criterion={c} selected={r.sel.find((s) => s.id === id)} result={x} ul={ul} onUnit={openUnit} />}>
                <Icon name="info" size={13} />
              </ReviewHover>
            </h4>
            <p>{x.fix || x.reason}</p>
            <footer>{units.map((n) => <UnitChip key={n} n={n} label={ul} onOpen={openUnit} />)}</footer>
          </li>;
  })}
      </ol> : <p className="muted">우선 수정할 항목이 없어요.</p>}
    </section>}
    {!done && r.poc?.jobId && <details className="rv-live-log"><summary>검토 작업 로그</summary><PocJob r={r} /></details>}
    <ReviewSlides review={r} pageStates={pageStates} doc={doc} deck={deck} onLink={link} assets={assets} perUnit={perUnit} onUnit={openUnit} onAttach={attach} attaching={attaching} />
    {evaluationOpen && <Modal title="평가지 전문" size="wide" onClose={() => setEvaluationOpen(false)}><PocSection r={r} ul={ul} onUnit={openUnit} /></Modal>}
    {excludedOpen && <Modal title="생략된 평가 요소" onClose={() => setExcludedOpen(false)} footer={<button type="button" className="btn" onClick={() => setExcludedOpen(false)}>닫기</button>}>
      {excluded.length ? <div className="rv-excluded-list">
        {CATS2.map((category) => {
    const items = excluded.filter((criterion) => criterion.cat === category.id);
    return items.length > 0 && <section key={category.id}>
            <h4>{category.name}</h4>
            <ul>
              {items.map((criterion) => <li key={criterion.id}><b>{criterion.name}</b><p>{res[criterion.id].reason || "이 제안서에서 평가에 적용된 근거가 없습니다."}</p></li>)}
            </ul>
          </section>;
  })}
      </div> : <p className="muted">생략된 평가 요소가 없습니다.</p>}
    </Modal>}
    {criteriaOpen && <CriteriaInfo r={r} onClose={() => setCriteriaOpen(false)} />}
    {unit != null && <UnitModal r={r} pageStates={pageStates} doc={doc} deck={deck} assets={assets} n={unit} setN={setUnit} onClose={() => setUnit(null)} />}
  </div>;
}

function PartFlow({ parts, ul, onUnit }) {
  return (
    <div className="rv-flow" aria-label="장 구성">
      <span className="lbl">장 구성 (자동 분류)</span>
      <div className="rv-flow-bar">
        {parts.map((pt, i) => <button key={i} className={'rv-flow-c ' + (pt ? partHue(pt) : 'h-none')} title={`${i + 1}${ul} · ${pt && PARTS[pt] ? PARTS[pt].label : '분류 안 됨'}`} onClick={() => onUnit(i + 1)} />)}
      </div>
      <div className="rv-flow-leg">{Array.from(new Set(parts.filter(Boolean))).slice(0, 10).map((pt) => <span key={pt}><i className={partHue(pt)} />{PARTS[pt] ? PARTS[pt].label : pt}</span>)}</div>
    </div>
  );
}

// ---------------------------------------------------------------- unit detail
function UnitModal({ r, pageStates = {}, doc, deck, assets, n, setN, onClose }) {
  const feedback = useRef(null);
  const ul = deck.unitLabel, total = deck.units.length;
  const available = deck.units.filter((u2) => r.status === "done" || pageStates[u2.n] === "done" || Object.values(r.results || {}).some((x) => x.evidence?.some((e) => e.unit === u2.n)));
  const index = available.findIndex((u2) => u2.n === n);
  const previous = available[index - 1]?.n, next = available[index + 1]?.n;
  const u = deck.units.find(x => x.n === n), du = deck.proposal ? u : doc?.units?.find(x => x.n === n);
  useEffect(() => {
    if (feedback.current) feedback.current.scrollTop = 0;
  }, [n]);
  useEffect(() => {
    const keys = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === "ArrowLeft" && previous != null) {
        e.preventDefault();
        setN(previous);
      }
      if (e.key === "ArrowRight" && next != null) {
        e.preventDefault();
        setN(next);
      }
    };
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [previous, next, setN]);
  if (!u) return null;
  return <Modal size="sheet" onClose={onClose} title={`${n}${ul} · ${u.title || "제목 없음"}`} sub={u.part && PARTS[u.part] ? PARTS[u.part].label : void 0} bodyClass="rv-page-dialog" footer={<>
      <div className="sv-nav">
        <button className="btn btn-sm btn-icon" disabled={previous == null} onClick={() => setN(previous)} aria-label="이전 장">
          <Icon name="chevL" size={15} />
        </button>
        <span className="num">{n} / {total}</span>
        <button className="btn btn-sm btn-icon" disabled={next == null} onClick={() => setN(next)} aria-label="다음 장">
          <Icon name="chev" size={15} />
        </button>
      </div>
      <span className="sp" />
      <button className="btn" onClick={onClose}>닫기</button>
    </>}>
    <div className="rv-page-columns">
      <div className="rv-page-stage">
        <ReviewPreview key={n} doc={doc} unit={du} assets={assets} title={`${n}${ul} ${deck.proposal ? "제안서 레이아웃" : "원본 레이아웃"} 확대`} />
      </div>
      <aside ref={feedback} className="rv-page-score-column" tabIndex={0} aria-label="세부 평가 피드백">
        <ReviewSlideScores review={r} n={n} sourceMatches={deck.scoreSourceMatches} />
        {du?.text && <details className="rv-page-text"><summary>읽은 본문 보기</summary><p>{du.text}</p></details>}
      </aside>
    </div>
  </Modal>;
}

// ---------------------------------------------------------------- re-run
function RerunModal({ r, go, onClose }) {
  const proposals = useStore((s) => s.proposals);
  const s0 = r.settings || {};
  const [customer, setCustomer] = useState(s0.customer || (r.profile && r.profile.customer) || '');
  const [ind, setInd] = useState(s0.ind || (r.profile && r.profile.ind) || '');
  const [link, setLink] = useState(s0.linkedId || '');
  const [note, setNote] = useState(s0.note || '');
  const selectedCriteria = CRITERIA.map((c) => c.id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const nOn = selectedCriteria.length;
  const run = async () => {
    setBusy(true);
 setErr(null);
    const pr = proposals.find((x) => x.id === link);
    const reqList = pr ? [...(pr.req.form.keymen || []).flatMap((k) => (k.reqs || []).map((x) => (Array.isArray(x) ? x.map((z) => z.t || '').join('') : String(x)))).filter((t) => t.trim())] : [];
    const settings = { customer: customer.trim(), ind: ind || null, note: note.trim(), linkedId: pr ? pr.id : "", linkedTitle: pr ? pr.title : "", reqText: pr ? reqText(pr) : "", reqList, override: Object.fromEntries(selectedCriteria.map((id) => [id, true])), selectedCriteria };
    const out = await rerunReview(r.id, settings);
    setBusy(false);
    if (!out || out.err) { setErr(out ? out.err : '다시 평가하지 못했어요'); return; }
    onClose();
 go({ name: 'review', id: out.id });
};
  return <Modal size="wide" onClose={onClose} title="기준 조정 · 다시 평가" sub="고객 정보와 요구사항을 조정하고, 같은 파일을 전체 평가 기준으로 다시 검토해요. 이전 평가는 내역에 남아요." footer={<>
      {err && <span className="note" style={{ color: "var(--danger)" }}>{err}</span>}
      <span className="note num">기준 {nOn}개</span>
      <span className="sp" />
      <button className="btn" onClick={onClose}>취소</button>
      <button className="btn btn-primary" disabled={busy || !nOn} onClick={run}>
        {busy ? <span className="spin" /> : <Icon name="refresh" size={15} />}다시 평가</button>
    </>}>
    <div className="rv-rerun">
      <div className="rv-rerun-f">
        <div className="field">
          <label htmlFor="rr-c">고객사</label>
          <input id="rr-c" className="input" value={customer} placeholder="예) A 커피 프랜차이즈" onChange={(e) => setCustomer(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="rr-i">업종</label>
          <select id="rr-i" className="select" value={ind} onChange={(e) => setInd(e.target.value)}>
            <option value="">자동</option>
            {INDUSTRIES.map((i) => <option key={i.code} value={i.code}>{i.name}</option>)}
          </select>
        </div>
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="rr-l">고객 요구사항과 비교 <span className="faint" style={{ fontWeight: "var(--weight-500)" }}>· WinMate에서 작성 중인 제안서의 요구사항</span>
          </label>
          <select id="rr-l" className="select" value={link} onChange={(e) => setLink(e.target.value)}>
            <option value="">비교하지 않음</option>
            {proposals.map((x) => <option key={x.id} value={x.id}>{x.title}{x.customer ? " · " + x.customer : ""}</option>)}
          </select>
        </div>
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="rr-n">평가할 때 참고할 점 <span className="faint" style={{ fontWeight: "var(--weight-500)" }}>· 선택</span></label>
          <textarea id="rr-n" className="textarea" style={{ minHeight: 64 }} value={note} placeholder="예) 경영진 보고용 요약본이라 분량이 짧아요. 가격 장은 일부러 뺐어요." onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <div className="rv-rerun-c">
        <div className="rv-rerun-ch"><b>평가 기준</b><span className="faint">전체 {nOn}개 기준을 항상 평가합니다</span></div>
        {CATS.map((c) => <fieldset key={c.id} className="rv-rerun-g">
          <legend><Icon name={c.icon} size={13} />{c.name}</legend>
          {CRITERIA.filter((k) => k.cat === c.id).map((k) => {
    return <label key={k.id} className="rv-ck" title={k.desc}><input type="checkbox" checked disabled /><span>{k.name}</span></label>;
  })}
        </fieldset>)}
      </div>
    </div>
  </Modal>;
}

// ---------------------------------------------------------------- export
async function exportMd(r) {
  if (!requireDownload()) return;
  const { CR: CR2, CAT: CAT2, CATS: CATS2, CRITERIA: CRITERIA2, version } = criteriaForReview(r);
  const NCRIT2 = CRITERIA2.length;
  const ul = r.unitLabel || '장';
 const res = r.results || {};
 const agg = r.agg;
  const L = [];
  L.push(`# 제안서 검토 리포트 — ${r.title}`, '');
  if (r.demo) L.push(r.ai && r.scoring === 'server' ? '> 가상 고객의 예시 제안서를 실제 AI로 검토한 기록입니다.' : '> 가상 고객의 예시 리포트예요. 점수와 검토 의견은 실제 AI 평가 결과가 아닙니다.', '');
  L.push(`- 평가일: ${new Date(r.createdAt).toLocaleString("ko-KR")}`, `- 파일: ${(r.files || []).map((f) => f.name).join(", ")}`, `- 종합: **${agg.overall == null ? verdictOf(null) : `${agg.overall}점 · ${verdictOf(agg.overall)}`}** (기준 ${agg.nApplied}/${NCRIT2}개, ${scoringLabel(r)})`, "");
  if (r.scoring === "server") L.push(version >= 6 ? "> 삼성 B2B 제안의 체크포인트를 0·40·65·85·100점으로 평가해 평균을 냅니다. 100점은 서로 다른 근거를 대조해 강점을 확인한 경우입니다." : version >= 5 ? "> 각 체크포인트를 제안서 관점으로 평가해 0·40·65·85·100점으로 환산한 평균입니다. 85점은 현재 제안에 충분한 수준입니다." : version >= 4 ? "> 기준마다 체크포인트 4개를 0~4단계로 평가하고 합계/16×100으로 계산한 점수예요." : "> 기준 점수는 WinMate 에이전트의 1 · 2 · 3점을 0 · 50 · 100점으로 바꾼 값이에요.", "");
  L.push(`> ${r.summary.verdict}`, "", reviewAgentCopy(r.summary.summary), "");
  L.push('## 영역별 점수', '', '| 영역 | 점수 | 판정 |', '|---|---:|---|');
  for (const c of CATS2) if (agg.cats[c.id] != null) L.push(`| ${c.name} | ${agg.cats[c.id]} | ${band(agg.cats[c.id]).label} |`);
  L.push('', '## 먼저 고칠 것', '');
  agg.priorities.forEach((id, i) => L.push(`${i + 1}. **${CR2[id].name}** (${res[id].score}점) — ${res[id].fix || res[id].reason}`));
  L.push('', '## 기준별 평가', '');
  for (const c of CATS2) {
    const list = r.sel.filter((s) => s.applied && res[s.id] && CR2[s.id].cat === c.id);
    if (!list.length) continue;
    L.push(`### ${c.name}`, "");
    for (const s of list) {
      const x = res[s.id];
      L.push(`**${CR2[s.id].name} — ${x.score}점 (${band(x.score).label})**${x.src === "rule" ? " · 규칙 채점" : x.src === "server" ? x.checkpoints ? " · WinMate 에이전트 체크포인트 평가" : ` · WinMate 에이전트 ${x.rubric}점` : ""}`, "", x.reason, "");
      if (x.evidence && x.evidence.length) L.push(x.evidence.map((e) => `- ${e.unit}${ul}: “${e.quote}”`).join("\n"), "");
      if (x.checkpoints) for (const point of x.checkpoints) L.push(`- ${point.name}: ${point.level}/4 (${point.points ?? point.level * 25}점) — ${point.reason}${point.verification ? " / 확인: " + point.verification : ""}`);
      if (x.fix) L.push(`고칠 방법: ${x.fix}`, "");
    }
  }
  const ex = r.sel.filter((s) => CR2[s.id] && !s.applied);
  if (ex.length) {
    L.push("## 적용하지 않은 기준", "");
    for (const s of ex) L.push(`- ${CR2[s.id].name} — ${res[s.id]?.reason || reviewAgentCopy(s.why)}`);
  }
  if (r.poc && r.poc.status === "done" && r.poc.result) {
    const ag = r.poc.result.aggregate || {}, m = modeLabel(r.poc.llm);
    const scores = serverScoresForReport(r);
    const adjusted = r.scoring === "server" && Object.values(res).some(isReviewExcluded);
    const total = adjusted ? agg.overall : ag.total;
    const verdict = adjusted ? verdictOf(total) : ag.verdict || "평가 불가";
    L.push("", r.criteriaVersion >= 4 ? "## WinMate 에이전트 체크포인트 채점 상세" : r.scoring === "server" ? "## WinMate 에이전트 채점 상세 (1~3점 루브릭 · 서버 집계)" : "## 핵심 점검 점수 (서버 · 1~3점 루브릭, 위 종합 점수와 별도)", "", `- ${total == null ? verdict : `${Math.round(total)}점 · ${verdict}`} · 채점 기준 ${adjusted ? agg.nApplied : ag.n_scored || 0}개${m ? " · " + m.label : ""}`, "");
    for (const s of scores) L.push(`- **${CR2[s.id] ? CR2[s.id].name : s.id}** — ${s.score == null ? "채점 안 됨" : s.score + "점 (" + (r.criteriaVersion >= 4 ? "체크포인트 평가" : PSCORE[s.score]?.label || "") + ")"} · ${SMODE[s.mode] || s.mode}${s.anchor ? ": " + s.anchor : ""}${s.improve ? " / 고칠 방법: " + s.improve : ""}`);
  }
  const blob = new Blob([L.join('\n')], { type: 'text/markdown' });
  const filename = safeName('제안서 검토 - ' + r.title) + '.md';
  const dl = await getDownloads();
  if (dl) {
    try { await dl.save({ filename, data: blob }); toast(filename + ' 저장했어요'); } catch (e) { toast(DL_ERR[(e && e.code) || ''] || '이 화면에서는 파일을 저장할 수 없어요.', 'warn'); }
    return;
  }
  const url = URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = filename;
 document.body.appendChild(a);
 a.click();
 a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 4000);
}
