import { isReviewExcluded } from "../domain/review/completeness.js";
import { reviewPageImage } from "../domain/review/preview.js";
import {FeedbackPopup} from './feedback-popup.jsx';
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './common.jsx';
import { criteriaForReview, band } from '../domain/review/criteria.js';
import { Slide } from '../domain/slides/Slide.jsx';
import { useStore } from '../repositories/proposals.js';
import { proposalReviewUnits, reviewProposalId } from '../domain/review/linked-slides.js';
export const reviewAgentCopy = (text) => typeof text === "string" ? text.replaceAll("서버 AI", "WinMate 에이전트") : text;

export function useReviewDeck(review, doc) {
  const pdf = (review.kind || doc?.kind) === "pdf";
  const id = pdf ? null : reviewProposalId(review);
  const proposal = useStore(s => id ? s.proposals.find(p => p.id === id) || s.shared?.[id] || null : null);
  const units = useMemo(() => proposal ? proposalReviewUnits(proposal) : review.units || [], [proposal, review.units]);
  const scoredSource = doc?.source?.type === 'proposal' ? doc.source.id : review.settings?.linkedId;
  const scoreSourceMatches = !proposal || !scoredSource || proposal.id === scoredSource;
  const unitLabel = pdf ? "쪽" : proposal ? "장" : review.unitLabel || "장";
  return { proposal, proposalId: id, units, doc, scoreSourceMatches, unitLabel };
}

// Hover cards also open on keyboard focus and tap. The pointer can move into the card.
// A card never covers what it describes: it goes beside its anchor, or, with `keepClear`
// (a selector of an ancestor such as the sheet rail), above or below that whole row so the
// pointer can keep moving along it. `fitWidth(height)` caps the width a given height can use.
export function ReviewHover({ label, children, content, className = "", panelClassName = "", onActivate, as = "button", outsideChart = false, preferredSide = "right", ...props }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ left: 12, top: 12, visibility: "hidden" });
  const anchor = useRef(null), panel = useRef(null), timer = useRef(null);
  const id = useId();
  const chartOf = () => outsideChart ? anchor.current?.closest('.rv-radar') : null;
  const show = () => {
    clearTimeout(timer.current);
    document.dispatchEvent(new CustomEvent('winmate-review-hover-open', { detail: id }));
    setOpen(true);
  };
  const hide = (event) => {
    if (outsideChart && (anchor.current?.contains(document.activeElement) || panel.current?.contains(document.activeElement))) return;
    const next = event?.relatedTarget;
    if (outsideChart && next instanceof Node && (chartOf()?.contains(next) || panel.current?.contains(next))) return;
    clearTimeout(timer.current);
 timer.current = setTimeout(() => setOpen(false), 160);
};
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      if (!anchor.current || !panel.current) return;
      const a = anchor.current.getBoundingClientRect(), b = panel.current.getBoundingClientRect();
      const chart2 = chartOf();
      if (chart2) {
        const c = chart2.getBoundingClientRect(), edge = 12, gap = 12;
        const space = { left: c.left - edge - gap, right: window.innerWidth - edge - gap - c.right };
        const other = preferredSide === "right" ? "left" : "right";
        const side = space[preferredSide] >= 280 ? preferredSide : space[other] >= 280 ? other : null;
        if (side) {
          const width = Math.min(420, space[side]);
          setPosition({ inline: false, left: side === "right" ? c.right + gap : c.left - gap - width, top: Math.max(edge, Math.min(a.top + a.height / 2 - b.height / 2, window.innerHeight - b.height - edge)), width, maxHeight: Math.min(640, window.innerHeight - edge * 2), visibility: "visible" });
        } else {
          setPosition({ inline: true, position: "relative", left: 0, top: 0, width: "100%", maxHeight: Math.min(480, window.innerHeight * 0.6), visibility: "visible" });
        }
        return;
      }
      const left = Math.max(12, Math.min(a.left + a.width / 2 - b.width / 2, window.innerWidth - b.width - 12));
      const top = a.bottom + b.height + 12 < window.innerHeight ? a.bottom + 8 : Math.max(12, a.top - b.height - 8);
      setPosition({ left, top, visibility: "visible" });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(panel.current);
    const chart = chartOf();
    if (chart) observer.observe(chart);
    const activate = (e) => {
      if (e.detail !== id) {
        clearTimeout(timer.current);
        setOpen(false);
      }
    };
    document.addEventListener("winmate-review-hover-open", activate);
    chart?.addEventListener("mouseleave", hide);
    const key = (e) => {
      if (e.key === "Escape") {
        clearTimeout(timer.current);
        setOpen(false);
      }
    };
    const outside = (e) => {
      if (!anchor.current?.contains(e.target) && !panel.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      observer.disconnect();
      document.removeEventListener("winmate-review-hover-open", activate);
      chart?.removeEventListener("mouseleave", hide);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open, outsideChart, preferredSide, position.inline]);
  const blur = (e) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node) || !panel.current?.contains(next) && !anchor.current?.contains(next)) hide();
};
  const { inline, ...panelStyle } = position;
  const host = inline ? anchor.current?.closest(".rv-radar-card")?.querySelector(".rv-radar-detail-slot") : null;
  return <>
    {React.createElement(as, {
      ...props, ref: anchor, className, ...(as === 'button' ? { type: 'button' } : { role: 'button', tabIndex: 0 }),
      'aria-label': label, 'aria-expanded': open, 'aria-controls': open ? id : undefined,
      onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: blur,
      onClick: onActivate ? () => { clearTimeout(timer.current); setOpen(false); onActivate(); } : show,
      onKeyDown: e => { if (as !== 'button' && ['Enter', ' '].includes(e.key)) { e.preventDefault(); show(); } },
    }, children)}
    {open && createPortal(<div id={id} ref={panel} className={'rv-hover ' + panelClassName + (outsideChart ? ' rv-hover-outside' : '') + (inline ? ' rv-hover-inline' : '')} role="region" aria-label={label + ' 상세'} style={panelStyle}
      onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={blur}>{content}</div>, host || document.body)}
  </>;
}

export function CriterionDetail({ criterion, selected, result, ul, onUnit }) {
  const x = result;
  return <div className="rv-criterion-detail">
    <div className="rv-hover-head">
      <span className="rv-eyebrow">{criterion.id} · 중요도 {criterion.w}</span>
      <strong className={"rv-point-score b-" + band(x?.score).k}>{x?.score == null ? "미평가" : x.score + "점"}</strong>
    </div>
    <h4>{criterion.name}</h4>
    <p className="muted">{criterion.desc}</p>
    {x ? <>
      <div><b>평가 근거</b><p>{x.reason || "기록된 설명이 없습니다."}</p></div>
      {x.checkpoints?.length > 0 && <CheckpointScores points={x.checkpoints} />}
      {x.fix && <div className="rv-hover-fix"><b>고칠 방법</b><p>{x.fix}</p></div>}
      {(x.evidence || []).map((e, i) => <div className="rv-hover-evidence" key={i}>
        <button type="button" className="rv-uchip" onClick={() => onUnit(e.unit)}>{e.unit}{ul}</button>
        <span>“{e.quote}”</span>
      </div>)}
      {(x.notes || []).length > 0 && <ul>{x.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
    </> : <p>{reviewAgentCopy(selected?.why) || "이 제안서에 적용하지 않은 기준입니다."}</p>}
    {selected?.why && x && <small className="faint">적용 이유 · {reviewAgentCopy(selected.why)}</small>}
  </div>;
}

const LEVEL_NAMES = ['미충족', '언급', '구체화', '근거 충족', '교차 검증'];
export function CheckpointScores({ points: points2 }) {
  return <ul className="rv-checkpoint-scores">
    {points2.map((p) => <li key={p.id}>
      <header>
        <b>{p.name}</b>
        <span className={"num b-" + band(p.points ?? p.level * 25).k}>{p.level}/4 · {p.points ?? p.level * 25}점</span>
      </header>
      <small>{p.level_name || LEVEL_NAMES[p.level]} · {p.reason}</small>
      {p.verification && <p className="rv-checkpoint-verification">확인: {p.verification}</p>}
    </li>)}
  </ul>;
}

export function ReviewSlideScores({ review, n, compact = false, sourceMatches = true }) {
  const { CR } = criteriaForReview(review);
  const items = sourceMatches ? Object.entries(review.results || {}).filter(([id, x]) => CR[id] && x.score != null && !isReviewExcluded(x) && (x.evidence?.some((e) => e.unit === n) || x.checkpoints?.some((p) => p.evidence?.some((e) => e.unit === n)))).sort((a, b) => a[1].score - b[1].score) : [];
  const geo = sourceMatches ? (review.geom || []).filter(g => g.u === n) : [];
  return <section className={"rv-slide-scores" + (compact ? " compact" : "")} aria-label={`${n}장 연결 세부 평가 점수`}>
    <header><h3>세부 평가 점수</h3><span>{items.length}개 연결 항목</span></header>
    {review.status !== "done" && <p className="rv-slide-partial-note" role="status">
      {review.status === "running" ? "검증을 마친 항목부터 보여드려요. 검토가 진행되면 내역이 추가됩니다." : "검증을 마친 항목의 부분 결과입니다. 전체 검토는 완료되지 않았어요."}
    </p>}
    <p className="rv-slide-score-note">
      {sourceMatches ? "이 장이 근거로 연결된 평가 시점의 항목입니다. 항목 점수는 제안서 전체 평가 점수입니다." : "현재 연결된 제안서가 평가 원본과 달라 장별 점수 연결을 표시하지 않습니다."}
    </p>
    {items.map(([id, x]) => {
    const points2 = x.checkpoints?.filter((p) => p.evidence?.some((e) => e.unit === n)) || [];
    return <article className="rv-slide-score-item" key={id}>
        <header><h4>{CR[id].name}</h4><strong className={"num b-" + band(x.score).k}>{x.score}<small>/100</small></strong></header>
        {points2.length ? <CheckpointScores points={points2} /> : <p>{x.reason}</p>}
        {!compact && <>
          {(x.evidence || []).filter((e) => e.unit === n).map((e, i) => <blockquote key={i}>“{e.quote}”</blockquote>)}
          {x.fix && <p className="rv-page-fix">{x.fix}</p>}
        </>}
      </article>;
  })}
    {!items.length && sourceMatches && <p className="muted rv-slide-score-empty">이 장에 연결된 평가 근거가 없습니다.</p>}
    {geo.length > 0 && <div className="rv-slide-measurements"><b>화면 측정 참고</b><ul>{geo.map((g, i) => <li key={i}>{g.note}</li>)}</ul></div>}
  </section>;
}
const polar = (i, n, radius, cx, cy) => {
  const a = i / n * Math.PI * 2 - Math.PI / 2;
  return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
};

const points = list => list.map(p => p.join(',')).join(' ');
const axisLabelFontSize = 13;
const labelLines = (text, limit) => {
  const weight = (c) => c.charCodeAt(0) < 256 ? 0.55 : 1;
  const width = (s) => [...s].reduce((n, c) => n + weight(c), 0);
  const words = [];
  for (const word of text.replaceAll("·", "· ").split(/\s+/)) {
    let part = "";
    for (const c of word) {
      if (part && width(part + c) > limit) {
        words.push(part);
        part = "";
      }
      part += c;
    }
    if (part) words.push(part);
  }
  const lines = [];
  for (const word of words) {
    const last = lines.length - 1;
    const joined = lines[last]?.endsWith("·") ? lines[last] + word : lines[last] + " " + word;
    if (last >= 0 && width(joined) <= limit) lines[last] = joined;
    else lines.push(word);
  }
  return lines;
};
const axisNames = { CU1: "고객 정보", CU2: "현장·업종 과제", CU3: "사업 목표 연결", CU4: "의사결정자 관심사", CU5: "고객 요구 반영", CU6: "시장·산업 환경", PR1: "제품 용도", PR2: "명칭·사양·구성", PR3: "DSS 연계", PR4: "공간·운영 환경", PR5: "도입 범위·조건", PR6: "일정·역할·위험", VS1: "핵심 가치", VS2: "기대효과 산정", VS3: "투자 대비 효과", VS4: "경쟁 대안 차별성", VS5: "사례·실증 근거", VS6: "운영·확장 가치", DQ1: "수치·계산", DQ2: "최신성·출처", DQ3: "잔여물·오타", DQ4: "기밀·고지", DQ5: "레이아웃 가독성", DQ6: "디자인 일관성" };
function ReviewRadarPlot({ criteria, results, detail, categoryName, version, height, loading }) {
  const frame = useRef(null), [width, setWidth] = useState(280);
  useLayoutEffect(() => {
    const measure = () => {
      if (frame.current?.clientWidth) setWidth(frame.current.clientWidth);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame.current);
    measure();
    return () => observer.disconnect();
  }, []);
  const cx = width / 2, cy = height / 2, radius = Math.min(94, width * 0.39);
  const count = criteria.length;
  const at = (i, r) => polar(i, count, r, cx, cy);
  const levels = [25, 50, 75, 100];
  const plotted = loading ? [] : criteria.map((c, i) => at(i, results[c.id].score / 100 * radius));
  const labels = criteria.map((criterion, index) => {
    const [x, y] = at(index, radius);
    const side = Math.abs(x - cx) < 0.5 ? "middle" : x < cx ? "left" : "right";
    const name = version >= 3 ? axisNames[criterion.id] || criterion.name : criterion.name;
    const labelWidth = side === "middle" ? width - 16 : width * 0.43;
    return { index, side, y, lines: labelLines(name, Math.max(4, Math.floor(labelWidth / axisLabelFontSize))) };
  });
  for (const side of ["left", "right"]) {
    const lane = labels.filter((label) => label.side === side).sort((a, b) => a.y - b.y);
    const margin = 42;
    lane.forEach((label, i) => {
      label.x = width * (side === "left" ? 0.23 : 0.77);
      label.y = lane.length === 1 ? cy + radius * 0.9 : margin + i * (height - 2 * margin) / (lane.length - 1);
    });
  }
  for (const label of labels.filter((label2) => label2.side === "middle")) {
    label.x = cx;
    label.y = label.y < cy ? 15 : height - 12;
  }
  return <div ref={frame} className={"rv-radar-frame" + (loading ? " rv-shimmer" : "")}>
    {count === 0 ? <p className="rv-radar-empty" style={{ minHeight: height }}>평가 대상 없음</p> : <svg className="rv-radar" viewBox={`0 0 ${width} ${height}`} style={{ height }} aria-hidden={loading || void 0} role={loading ? void 0 : "group"} aria-label={loading ? void 0 : categoryName + " 기준별 스파이더 차트"}>
      {levels.map((level) => count >= 3 ? <polygon key={level} className="rv-radar-ring" points={points(criteria.map((_, i) => at(i, level / 100 * radius)))} /> : <circle key={level} className="rv-radar-ring" cx={cx} cy={cy} r={level / 100 * radius} />)}
      {criteria.map((c, i) => {
    const [x, y] = at(i, radius);
    return <line className="rv-radar-axis" key={c.id} x1={cx} y1={cy} x2={x} y2={y} />;
  })}
      {!loading && (count >= 3 ? <polygon className="rv-radar-value" points={points(plotted)} /> : <polyline className="rv-radar-value" points={points(count === 1 ? [[cx, cy], ...plotted] : plotted)} />)}
      {labels.map(({ index, side, x, y, lines }) => {
    if (loading) {
      const bar = Math.min(width * 0.39, 74);
      return <rect key={criteria[index].id} className="rv-radar-placeholder-label" x={x - bar / 2} y={y - 4} width={bar} height={8} rx={4} />;
    }
    const criterion = criteria[index], [px, py] = plotted[index];
    return <ReviewHover key={criterion.id} as="g" outsideChart preferredSide={side === "left" ? "left" : "right"} label={`${criterion.name} ${results[criterion.id].score}점`} className="rv-radar-target" content={detail(criterion)}>
          <circle cx={px} cy={py} r="11" fill="transparent" />
          <circle className="rv-radar-dot" cx={px} cy={py} r="3.5" />
          <text x={x} y={y} textAnchor="middle" fontSize={axisLabelFontSize} className="rv-radar-label">
            {lines.map((line, n) => <tspan key={n} x={x} dy={n === 0 ? `${0.34 - (lines.length - 1) * 0.56}em` : "1.12em"}>{line}</tspan>)}
          </text>
        </ReviewHover>;
  })}
    </svg>}
  </div>;
}
export function ReviewRadar({ review, onUnit, unitLabel, loading = false }) {
  const { CATS, CRITERIA, version } = criteriaForReview(review);
  const results = review.results || {};
  const maxAxes = Math.max(...CATS.map((category) => CRITERIA.filter((c) => c.cat === category.id).length));
  const height = 264 + Math.max(0, maxAxes - 6) * 14;
  return <div className="rv-score-summary" role="group" aria-label="영역별 점수와 기준별 평가" aria-busy={loading || void 0}>
    {CATS.map((category) => {
    const categoryName = category.name.replace("제품/솔루션/서비스", "DSS");
    const criteria = CRITERIA.filter((c) => c.cat === category.id && (loading || Number.isFinite(results[c.id]?.score) && !isReviewExcluded(results[c.id])));
    const score = review.agg?.cats?.[category.id];
    const detail = (c) => <CriterionDetail criterion={c} selected={review.sel?.find((s) => s.id === c.id)} result={results[c.id]} ul={unitLabel} onUnit={onUnit} />;
    return <article className="rv-score-cat rv-radar-card" key={category.id}>
        <header>
          <h4>{categoryName}</h4>
          {loading ? <span className="rv-score-placeholder rv-shimmer" role="img" aria-label={categoryName + " 점수 계산 중"} /> : <span className={"rv-score-value num b-" + band(score).k}><b>{score ?? "—"}</b>{score != null && <small>/100</small>}</span>}
        </header>
        <ReviewRadarPlot criteria={criteria} results={results} detail={detail} categoryName={categoryName} version={version} height={height} loading={loading} />
        <div className="rv-radar-detail-slot" />
      </article>;
  })}
  </div>;
}

export function useReviewAssets(doc) {
  const [assets, setAssets] = useState({ source: null, images: {}, pages: {} });
  useEffect(() => {
    const urls = [], images = {}, pages = {};
    const make = blob => { const url = URL.createObjectURL(blob); urls.push(url); return url; };
    for (const im of doc?.previewImages || []) if (im.blob instanceof Blob) images[im.id] = make(im.blob);
    for (const im of doc?.images || []) if (im.blob instanceof Blob) pages[im.n] = make(im.blob);
    setAssets({ source: doc, images, pages });
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, [doc]);
  return assets.source === doc ? assets : { images: {}, pages: {} };
}

export function ReviewPreview({ doc, unit, assets, title }) {
  const ref = useRef(null), [width, setWidth] = useState(0);
  useLayoutEffect(() => { if (!ref.current) return; const measure = () => setWidth(ref.current.clientWidth); const ro = new ResizeObserver(measure); ro.observe(ref.current); measure(); return () => ro.disconnect(); }, []);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    let near = false, live = true;
    const update = () => {
      if (live) setVisible(near || root.contains(document.activeElement));
    };
    const observer = new IntersectionObserver((entries) => {
      near = entries.some((entry) => entry.isIntersecting);
      update();
    }, { rootMargin: "320px" });
    const blur = () => queueMicrotask(update);
    observer.observe(root);
    root.addEventListener("focusin", update);
    root.addEventListener("focusout", blur);
    return () => {
      live = false;
      observer.disconnect();
      root.removeEventListener("focusin", update);
      root.removeEventListener("focusout", blur);
    };
  }, []);
  const pdf = doc?.kind === "pdf";
  const layout = !pdf && unit?.layout;
  const image = !layout && reviewPageImage(unit, assets);
  const html = !pdf && !layout && unit?.previewHtml;
  // The page is laid out once at 1280×720 and the frame itself is scaled, so resizing
  // (a dragged divider, a narrower window) does not reload the document.
  const source = useMemo(() => {
    if (!html || !width || !visible) return "";
    const body = html.replace(/wmimg:([\w-]+)/g, (m, id) => assets.images[id] || "");
    return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${location.origin}/fonts/fonts.css"><style>html,body{margin:0;padding:0;overflow:hidden;background:white;color-scheme:light}*{box-sizing:border-box}.review-canvas{width:1280px;height:720px;transform:scale(${width / 1280});transform-origin:0 0}</style></head><body><div class="review-canvas">${body}</div></body></html>`;
  }, [html, width, visible, assets.images]);
  const pageAspect = unit?.pageImage?.width > 0 && unit?.pageImage?.height > 0 ? unit.pageImage.width / unit.pageImage.height : unit?.previewAspect;
  const aspectRatio = layout || html && !image ? 16 / 9 : pageAspect || doc?.aspect || 16 / 9;
  return <div ref={ref} className="rv-original-preview" style={{ aspectRatio, "--rv-preview-aspect": aspectRatio }}>
    {layout ? width > 0 && <Slide f={layout.f} ov={layout.ov} width={width} pageNo={layout.pageNo} lazy /> : image ? visible && <img src={image} alt={title} loading="lazy" /> : html ? visible && width > 0 && <iframe title={title} srcDoc={source} sandbox="allow-same-origin" loading="lazy" tabIndex={-1} /> : !pdf && (doc?.slides === false || doc?.reviewSource === "external_file") && unit?.text ? <pre className="rv-original-text">{unit.text}</pre> : <span className="rv-original-missing">
      <Icon name="file" size={24} />
      <b>원본 화면이 저장되지 않았어요</b>
      <span>{unit?.text ? "원본을 연결하면 실제 레이아웃을 볼 수 있어요" : "원본 PPTX 또는 PDF를 연결해 주세요"}</span>
    </span>}
  </div>;
}

export function ReviewSlides({ review, doc, deck, assets, perUnit, onUnit, onAttach, attaching, onLink, pageStates = {} }) {
  const file = useRef(null);
  const proposals = useStore(s => s.proposals);
  const ul = deck.unitLabel;
  const units = deck.units;
  const done = review.status === "done";
  const hasResults = (n) => deck.scoreSourceMatches && Object.values(review.results || {}).some((x) => x.evidence?.some((e) => e.unit === n));
  const stateOf = (u) => u.hidden ? "excluded" : done || pageStates[u.n] === "done" ? "done" : hasResults(u.n) ? "ready" : pageStates[u.n] || "queued";
  const canOpen = (u) => done || stateOf(u) === "done" || hasResults(u.n);
  const stateLabel = (u) => ({ queued: review.status === "running" ? "검토 대기" : "검토 미완료", running: review.status === "running" ? "검토 중" : "검토 중단", ready: "부분 검토 완료", done: "검토 완료", excluded: "검토 제외" })[stateOf(u)];
  const visual = !deck.proposal && ['pptx', 'pdf'].includes(review.kind);
  const pdf = (review.kind || doc?.kind) === "pdf";
  const missing = visual && (!doc || units.some((u) => {
    const source = doc.units?.find((x) => x.n === u.n);
    return (pdf || !source?.previewHtml) && !reviewPageImage(source, assets);
  }));
  const canLink = done && !pdf && proposals.length > 0;
  const canAttach = done && missing;
  return <section className="rv-card rv-deck" aria-label={ul + "별 보기"}>
    <div className="rv-card-h">
      <div>
        <span className="rv-eyebrow">PROPOSAL</span>
        <h3>{ul}별 보기 <span className="rv-count num">{units.length}</span></h3>
        {!done && units.length > 0 && <span className="rv-deck-progress" role="status" aria-live="polite">
          {units.filter((u) => !u.hidden && stateOf(u) === "done").length}/{units.filter((u) => !u.hidden).length} 검토 완료</span>}
      </div>
      {(canLink || canAttach) && <div className="rv-deck-actions">
        {canLink && <label className="rv-deck-link">
          <span>연결 제안서</span>
          <select className="select" aria-label="레이아웃을 보여줄 제안서" value={deck.proposal?.id || ""} onChange={(e) => onLink(e.target.value)}>
            <option value="" disabled>제안서 선택</option>
            {deck.proposal && !proposals.some((p) => p.id === deck.proposal.id) && <option value={deck.proposal.id}>{deck.proposal.title}</option>}
            {proposals.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>}
        {canAttach && <>
          <button type="button" className="btn btn-sm btn-ghost" disabled={attaching} onClick={() => file.current.click()}>
            <Icon name="clip" size={14} />
            {attaching ? "화면 연결 중…" : "원본 연결"}
          </button>
          <input ref={file} type="file" accept={pdf ? ".pdf" : ".pptx,.pdf"} hidden multiple={!pdf} onChange={(e) => {
    if (e.target.files.length) onAttach(Array.from(e.target.files));
    e.target.value = "";
  }} />
        </>}
      </div>}
    </div>
    {!units.length && !done && <p className="rv-deck-preparing" role="status">파일을 읽으면 전체 레이아웃이 여기에 표시됩니다.</p>}
    <div className="rv-slide-rail" role="region" aria-label="모든 레이아웃 가로 목록" tabIndex={0}>
      {units.map((u) => <ReviewHover key={u.n} className={"rv-slide-card state-" + stateOf(u) + (u.hidden ? " is-hidden" : "")} aria-disabled={!canOpen(u)} data-review-state={stateOf(u)} onActivate={() => canOpen(u) && onUnit(u.n)} label={`${u.n}${ul} ${u.title || "제목 없음"} 보기`} panelClassName="rv-slide-hover" content={canOpen(u) ? <>
          <div className="rv-slide-hover-heading"><b>{u.n}{ul} · {u.title || "제목 없음"}</b><span>클릭하면 상세 보기</span></div>
          <button type="button" className="rv-slide-hover-stage" onClick={() => onUnit(u.n)} aria-label={`${u.n}${ul} 확대 레이아웃 상세 열기`}>
            <ReviewPreview doc={doc} unit={deck.proposal ? u : doc?.units?.find((d) => d.n === u.n)} assets={assets} title={`${u.n}${ul} 원본 레이아웃 hover 확대`} />
          </button>
          <ReviewSlideScores review={review} n={u.n} compact sourceMatches={deck.scoreSourceMatches} />
        </> : <p className="rv-slide-wait-note">{stateLabel(u)} · 완료된 검토 항목부터 확인할 수 있어요</p>}>
        <span className="rv-slide-preview-wrap">
          <ReviewPreview doc={doc} unit={deck.proposal ? u : doc?.units?.find((d) => d.n === u.n)} assets={assets} title={`${u.n}${ul} ${deck.proposal ? "제안서 레이아웃" : "원본 레이아웃"}`} />
          {!["done", "ready"].includes(stateOf(u)) && <span className="rv-slide-overlay" aria-hidden="true">
            {stateOf(u) === "running" && review.status === "running" ? <span className="spin" /> : <Icon name={stateOf(u) === "excluded" ? "file" : "clock"} size={20} />}
            <span>{stateLabel(u)}</span>
          </span>}
          {stateOf(u) === "done" && <span className="rv-slide-complete" aria-label="검토 완료"><Icon name="check" size={14} stroke={3} /></span>}
        </span>
        <span className="rv-slide-caption">
          <span className="rv-slide-number num">{u.n}</span>
          <span>{u.title || "제목 없음"}{u.hidden && <small> · 숨김 장</small>}</span>
          <span className="rv-slide-issues">{!done ? stateLabel(u) : perUnit[u.n]?.size ? `보완 ${perUnit[u.n].size}` : "확인"}</span>
        </span>
      </ReviewHover>)}
    </div>
    <div className="rv-deck-note">
      <span>
        {deck.proposal ? `${deck.proposal.title} · 현재 저장된 레이아웃` : "가로로 넘겨 모든 " + ul + "을 확인하세요"} · {done ? "레이아웃을 누르면 크게 볼 수 있어요" : "완료된 검토 항목은 바로 열어볼 수 있어요"}
      </span>
      {deck.proposalId && !deck.proposal && <span>연결된 제안서를 찾지 못했어요. 다른 제안서를 선택해 주세요.</span>}
      {!units.length && deck.proposal && <span>이 제안서에 저장된 레이아웃이 없어요.</span>}
      {done && missing && <span>
        {pdf ? "같은 PDF를 연결하면 원본 쪽 이미지를 볼 수 있어요." : proposals.length ? "제안서를 선택하면 저장된 레이아웃을 바로 볼 수 있어요." : "이전 기록의 원본 화면은 같은 PPTX 또는 PDF를 연결하면 복원됩니다."}
      </span>}
      {!deck.proposal && review.pairWarn && <span>{review.pairWarn}</span>}
      {!deck.proposal && review.sourceKind === "external_file" && <span role="status">
        {review.previewStatus === "loading" || review.previewStatus === "pending" ? "원본 화면을 준비하고 있어요. 전체 본문 검토는 계속됩니다." : review.previewStatus === "unavailable" ? "전체 본문으로 검토했습니다. 원본 화면은 별도로 연결할 수 있어요." : ""}
      </span>}
      <FeedbackPopup message={!deck.proposal ? doc?.previewError : ""} />
      {!deck.proposal && doc?.previewWarnings?.length > 0 && <span>{doc.previewWarnings.join(" · ")}</span>}
    </div>
  </section>;
}
