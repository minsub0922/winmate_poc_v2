// 제안서의 장표를 대화 화면(pages/ProposalChatPage.jsx)에서 보는 두 팝업 — 대화에서는 장표 · Storyboard 를 팝업으로만 본다(사용자 지시 2026-11-26).
//   PartSheetsPopover  구성이 끝난 목차 버블을 누르면 그 버블 자리에 뜬다: 그 목차에 만든 장을 세로로 넘겨 보고, 장에 마우스를 올리면 크게(상세 hover) 보인다.
//                      (샘플을 들이는 동안에도 — 그 목차의 장을 다 맞췄으면 제안서에 놓이기 전에 볼 수 있다: partSheets)
//   ProposalDeckPopup  구성이 끝난 뒤 「레이아웃 보기」로 연다: 왼쪽 썸네일 · 오른쪽 큰 장(고칠 수 있다) · ← →. 목차별로는 대화의 버블을 누른다.
//                      샘플 버티컬 시나리오 상세(pages/ScenariosPage.jsx ScenarioStoryboard)와 같은 틀 · 같은 크기(styles/sbview.css).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from 'react-dom';
import { Icon, Modal, toast } from "./common.jsx";
import { L, P } from "../services/catalog.js";
import { FitSlide, Slide } from "../domain/slides/Slide.jsx";
import { contextPending } from '../domain/slides/context-policy.js';
import { reviewForLayout } from "../services/layout-context.js";
import { spatialProposalOverrides } from "../domain/spatial/proposal-context.js";
import { flatSlides, ExportModal } from './viewer.jsx';
import { LayoutDetail, ReadOnlyLayoutDetail } from "./detail.jsx";
import { LayoutReviewActions, LayoutReviewIndicator } from "./layout-review-indicator.jsx";
import { LayoutRetryPreview } from "./layout-retry-preview.jsx";
import { LayoutDssImpact } from "./layout-dss-impact.jsx";
import { useLayoutRemoval } from "./layout-removal.jsx";
import { SheetView } from "./sheetview.jsx";
import { jobForPart } from "../domain/proposals/compose-progress.js";
import { compositionExemplars, layoutRetryRunning, partLayoutProgress, partStatus, retryComposedLayout } from "../services/layout-compose.js";

/** 장 하나 — 다시 채우는 중인 장은 내용 대신 shimmer. width 가 없으면 놓인 칸의 너비에 맞춘다 */
function DeckSheet({ p, x, pageNo, lazy = false, loading = contextPending(x) }) {
  const ov = p ? spatialProposalOverrides(p, x, P) : x.ov;
  if (loading) return <div className="deck-sheet-loading" aria-busy="true" aria-label="레이아웃 구성 중">
    {L[x.f] && <div aria-hidden="true"><FitSlide f={x.f} ov={ov} pageNo={pageNo} lazy /></div>}
    <span className="shimmer" aria-hidden="true" />
  </div>;
  return <FitSlide f={x.f} ov={ov} pageNo={pageNo} lazy={lazy} />;
}

const POP_W = 540, POP_MAX = 560, POP_GAP = 8, EDGE = 12;
const loadingSheet = ({ x, pending }) => pending || contextPending(x);
const canPreviewSheet = (sheet) => !!L[sheet.x.f] && !loadingSheet(sheet) && !sheet.x.composeFailure && !["empty", "error"].includes(sheet.x.status);
const selectionOf = ({ x, progress }) => ({ uid: x.uid, progress });
export const partSheetsPending = (status) => status === "queued" || status === "running";
function sheetsByPart(slides) {
  const grouped = /* @__PURE__ */ new Map();
  for (const sheet of slides) {
    const id = sheet.s.id;
    if (!grouped.has(id)) grouped.set(id, []);
    grouped.get(id).push(sheet);
  }
  return grouped;
}
/**
 * 버블을 눌렀을 때 보여 줄 그 목차의 장 — { name, sheets: [{ uid, f, ov, n(쪽), x?(제안서에 놓인 장) }] } | null(그 목차가 없다 · 아직 장이 없다).
 * flow: 샘플을 들이는 동안의 목차(services/proposal-chat/engine.js 의 run.flow) — 끝난 목차는 제안서에 놓이기 전에도 자기 장(layouts)을 들고 있다.
 */
export function partSheets(p, partId, flow = null, composing = false) {
  const parts = flow || p.parts;
  const part = parts.find((s) => s.id === partId);
  if (!part) return null;
  const placed = flow ? flow.flatMap((s) => (s.layouts || []).map((x) => ({ x, s, n: x.n }))) : flatSlides(p);
  const complete = placed.map((sheet) => {
    const { s, x } = sheet;
    const pendingCover = composing && s.deck && partSheetsPending(partStatus(p, s.id)) && !x.adaptation?.checkedAt;
    return pendingCover || layoutRetryRunning(p, x.uid) ? { ...sheet, pending: true } : sheet;
  });
  let slides = complete;
  if (composing) {
    const exemplarOf = compositionExemplars(p);
    const byPart = sheetsByPart(complete);
    slides = parts.flatMap((s) => {
      if (byPart.has(s.id)) return byPart.get(s.id);
      if (!partSheetsPending(flow ? s.state : partStatus(p, s.id))) return [];
      const jobId = !flow && jobForPart(p, s.id);
      const slots = jobId && partLayoutProgress(p, s.id, jobId);
      if (slots?.length) return slots.map(({ f, ov, elements }, index) => ({ x: { uid: `progress:${s.id}:${jobId}:${index}`, f, ov }, s, pending: !ov || !!elements, progress: { jobId, partId: s.id, index, f } }));
      const previews = flow ? s.previews : exemplarOf(s);
      return (previews?.length ? previews : [{}]).map(({ f, ov, n }, i) => ({ x: { uid: `pending:${s.id}:${i}`, f, ov }, s, n, pending: true }));
    });
  }
  const sheets = slides.filter(({ s }) => s.id === partId);
  const proposal = flow ? { ...p, parts: parts.map((s) => ({ ...s, items: [], layouts: s.layouts || [] })) } : p;
  return sheets.length ? { name: part.name, sheets, preview: { slides, proposal, composing: composing || !!flow } } : null;
}
/**
 * 목차 버블 자리의 팝업 — 그 목차에 만든 장을 세로로 넘겨 본다. anchor: 누른 버블(li) · sheets: partSheets 의 장.
 * 버블을 따라다니고(대화를 넘기면), 버블이 화면 밖으로 나가거나 바깥을 누르거나 Esc 를 누르면 닫힌다.
 * 장에 마우스를 올리면 Storyboard 의 장 카드와 같은 상세 hover 가 뜬다.
 */
/** 버블(anchor) 자리에서 팝업이 놓일 곳 — 버블이 없거나 화면 밖이면 null */
function popPlace(anchor) {
  if (!anchor || !anchor.isConnected) return null;
  const r = anchor.getBoundingClientRect();
  const viewport = window.visualViewport;
  const viewTop = viewport?.offsetTop ?? 0, viewLeft = viewport?.offsetLeft ?? 0;
  const viewBottom = viewTop + (viewport?.height ?? window.innerHeight);
  if (r.bottom <= viewTop || r.top >= viewBottom) return null;
  const viewWidth = viewport?.width ?? window.innerWidth;
  const width = Math.min(POP_W, viewWidth - EDGE * 2);
  const center = r.left + r.width / 2;
  const left = Math.max(viewLeft + EDGE, Math.min(center - width / 2, viewLeft + viewWidth - width - EDGE));
  const below = viewBottom - r.bottom - POP_GAP - EDGE;
  const above = r.top - viewTop - POP_GAP - EDGE;
  const down = below >= above;
  const maxHeight = Math.min(POP_MAX, Math.max(above, below));
  if (width <= 0 || maxHeight <= 20) return null;
  return { left, width, maxHeight, down, ...down ? { top: r.bottom + POP_GAP } : { bottom: window.innerHeight - r.top + POP_GAP }, ax: center - left };
}
export function PartSheetsPopover({ p, id, name, sheets, preview, anchor, readOnly = false, onClose, onRetry, retrying }) {
  const ref = useRef(null);
  // 처음 그릴 때부터 제자리에, 보이는 채로 놓는다 — 숨겨 두었다가 나타내거나 서서히 나타나는 효과를 두지 않는다
  const [selection, setSelection] = useState(null);
  const viewing = selection != null;
  const [pos, setPos] = useState(() => popPlace(anchor));
  const closeRef = useRef(onClose);
 closeRef.current = onClose;
  useLayoutEffect(() => {
    if (viewing) return;
    const viewport = window.visualViewport;
    const place = () => {
      const next = popPlace(anchor);
      if (next) setPos(next);
      else closeRef.current();
    };
    place();
    let raf = 0;
    const follow = (e) => {
      if (e && e.target instanceof Node && ref.current && ref.current.contains(e.target)) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    };
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", follow);
    viewport?.addEventListener("scroll", follow);
    viewport?.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", follow, true);
      window.removeEventListener("resize", follow);
      viewport?.removeEventListener("scroll", follow);
      viewport?.removeEventListener("resize", follow);
    };
  }, [anchor, id, viewing]);
  useEffect(() => {
    if (viewing) return;
    const onDown = (e) => {
      const t = e.target;
      if (!(t instanceof Node) || ref.current && ref.current.contains(t) || anchor && anchor.contains(t)) return;
      closeRef.current();
    };
    const onKey = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.stopPropagation();
        closeRef.current();
        if (anchor && anchor.isConnected) {
          const b = anchor.querySelector("button");
          b && b.focus({ preventScroll: true });
        }
      }
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [anchor, viewing]);
  const placed = !!pos;
  useEffect(() => { if (placed && ref.current) ref.current.focus({ preventScroll: true }); }, [placed]);
  useEffect(() => {
    if (!viewing && (!anchor || !anchor.isConnected)) closeRef.current();
  });
  const style = !pos ? { visibility: 'hidden' } : { left: pos.left, width: pos.width, maxHeight: pos.maxHeight, ...(pos.down ? { top: pos.top } : { bottom: pos.bottom }), '--ax': pos.ax + 'px' };
  return <>
    {createPortal(<section ref={ref} className={"pc-pop" + (pos && !pos.down ? " up" : "")} style={style} role="dialog" aria-label={(name || "목차") + " 레이아웃 " + sheets.length + "장"} tabIndex={-1} data-part-sheets={id}>
      <div className="pc-pop-list">
        {sheets.map((sheet) => {
    const { x, n } = sheet;
    const title = L[x.f]?.name || "레이아웃";
    if (x.composeFailure) {
      const busy = retrying?.(x.uid);
      return <div key={x.uid} className="pc-pop-sheet failed" data-sheet={x.uid} data-sheet-state={busy ? "retrying" : "error"} aria-label={title}>
              <LayoutRetryPreview pending={busy} onRetry={onRetry ? () => onRetry(x.uid) : void 0}>
                <DeckSheet p={p} x={x} pageNo={n} loading={false} lazy />
              </LayoutRetryPreview>
              {n != null && <span className="n num" aria-hidden="true">{n}</span>}
            </div>;
    }
    const loading = loadingSheet(sheet);
    const previewable = canPreviewSheet(sheet);
    const missing = previewable ? reviewForLayout(x, p.layoutPlan, id).missing : [];
    const review = missing.length > 0;
    const label = loading ? "구성 중" : review ? "검토 필요 · 상세 보기" : "상세 보기";
    const thumb = <button key={x.uid} type="button" className="pc-pop-sheet" data-sheet={x.uid} data-sheet-state={loading ? "loading" : review ? "review" : void 0} disabled={!previewable} aria-label={`${n == null ? "" : `${n}쪽 `}${title} ${label}`} onClick={(e) => {
      e.currentTarget.focus({ preventScroll: true });
      setSelection(selectionOf(sheet));
    }}>
            <DeckSheet p={p} x={x} pageNo={n} loading={loading} lazy />
            {n != null && <span className="n num" aria-hidden="true">{n}</span>}
          </button>;
    return review || x.dssImpact ? <div key={x.uid} className="pc-pop-sheet-frame">
            {thumb}
            {review && <LayoutReviewIndicator reasons={missing} />}
            {x.dssImpact && <LayoutDssImpact p={p} sheet={x} readOnly={readOnly || preview.composing} />}
          </div> : thumb;
  })}
      </div>
    </section>, document.body)}
    {viewing && <ProposalDeckPopup p={preview.proposal} start={selection} readOnly={readOnly || preview.composing} preview={preview.composing ? preview : null} onClose={() => setSelection(null)} />}
  </>;
}

/* PPT 슬라이드 탭 — 왼쪽 세로 썸네일 · 오른쪽 큰 장. ← → (↑ ↓) · 옆 화살표 · 옆으로 밀기로 넘긴다. active: 이 위에 다른 팝업이 없다(키는 맨 위 팝업의 것) */
function DeckBrowser({ p, slides, index, onSelect, canSelect, onRemove, readOnly, children }) {
   const rail = useRef(null);
  const currentUid = slides[index]?.x.uid;
  useEffect(() => {
    const selected = rail.current?.querySelector('[aria-current="true"]');
    selected?.scrollIntoView({ block: "nearest" });
    if (document.activeElement === document.body) selected?.focus({ preventScroll: true });
  }, [index, currentUid]);
  return <div className="sbs" role="region" aria-label="PPT 레이아웃">
    <div className="sbs-rail" ref={rail} role="list" aria-label="슬라이드 목록" onKeyDown={(e) => {
    if (!onRemove || e.key !== "Backspace" || e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const selected = e.target.closest(".sbs-item")?.querySelector('.sbs-th[aria-current="true"]');
    if (!selected) return;
    e.preventDefault();
    e.stopPropagation();
    onRemove(selected.dataset.sheet);
  }}>
      {slides.map((sheet, k) => {
    const { x, n } = sheet;
    const loading = loadingSheet(sheet);
    const label = [n != null && `${n}쪽`, L[x.f]?.name || "레이아웃", loading && "구성 중", !loading && x.composeFailure && "실패"].filter(Boolean).join(" ");
    return <div key={x.uid} className="sbs-item" role="listitem">
          <button type="button" className="sbs-th" data-sheet={x.uid} data-sheet-state={loading ? "loading" : void 0} aria-current={k === index ? "true" : void 0} disabled={!canSelect(sheet)} onClick={() => onSelect(x.uid)} aria-label={label}>
            <span className="n num">{n}</span>
            <span className="pv"><DeckSheet p={p} x={x} pageNo={n} loading={loading} lazy /></span>
          </button>
          {x.dssImpact && <LayoutDssImpact p={p} sheet={x} readOnly={readOnly} />}
          {onRemove && <button type="button" className="sbs-remove" aria-label={label + " 삭제"} onClick={() => onRemove(x.uid)}>
            <Icon name="x" size={14} />
          </button>}
        </div>;
  })}
    </div>
    {children}
  </div>;
}
/**
 * 이 제안서의 장표 팝업 — start: 처음 보여 줄 장의 uid(없으면 표지).
 * 제안서(p)는 살아 있는 값이다: 열어 둔 사이 내용이 바뀌면 그대로 따라간다.
 */
export function ProposalDeckPopup({ p, start = null, readOnly = false, preview = null, preparingExport = false, onSheetChange, onClose }) {
    const slides = preview?.slides || flatSlides(p);
  const canSelect = (sheet) => !!sheet && (!preview || canPreviewSheet(sheet));
  const available = preview ? slides.filter(canSelect) : slides;
  const [selection, setSelection] = useState(start);
  const [exporting, setExporting] = useState(false);
  const progress = selection?.progress;
  const saved = progress && jobForPart(p, progress.partId) === progress.jobId ? p.parts.find((part) => part.id === progress.partId)?.layouts[progress.index] : null;
  const savedUid = saved?.f === progress?.f ? saved?.uid : null;
  const at = Math.max(0, available.findIndex(({ x }) => x.uid === (savedUid ?? selection?.uid)));
  const current = available[at];
  const currentUid = current?.x.uid ?? null;
  useEffect(() => {
    onSheetChange?.(currentUid);
  }, [currentUid, onSheetChange]);
  useEffect(() => {
    if (savedUid && current?.x.uid === savedUid) setSelection({ uid: savedUid });
  }, [savedUid, current?.x.uid]);
  const cur = slides.indexOf(current);
  const selectSheet = (id) => {
    const sheet = slides.find(({ x }) => x.uid === id);
    if (!canSelect(sheet)) return;
    setSelection(selectionOf(sheet));
  };
  const removal = useLayoutRemoval(p.id, { onRemoved: (id) => {
    if (current?.x.uid !== id) return;
    const next = available[at + 1] || available[at - 1];
    setSelection(next ? selectionOf(next) : null);
  } });
  const canRemove = !readOnly && !preview && (!p._share || p._share.isOwner && p._share.canEdit);
  const renderDeck = ({ body, withBirdseyeSaved = (next) => next() } = {}) => <Modal size="sbv pdk" bodyClass="mbody sbv-body" onClose={() => {
    void withBirdseyeSaved(onClose);
  }} title={<span className="bsd-t">{p.title || "새 제안서"}</span>} sub={[p.customer, p.indName].filter(Boolean).join(" · ") || void 0} headerActions={<button className="btn btn-primary" disabled={!available.length || preview?.composing} data-deck-export="" onClick={() => {
    void withBirdseyeSaved(() => setExporting(true));
  }} data-login-required>
      <Icon name="download" size={15} />내보내기</button>}>
    {slides.length ? <DeckBrowser p={p} slides={slides} index={cur} canSelect={canSelect} readOnly={readOnly || !!preview} onRemove={canRemove ? (id) => {
    void withBirdseyeSaved(() => removal.request(id));
  } : void 0} onSelect={(id) => {
    void withBirdseyeSaved(() => selectSheet(id));
  }}>
      {body}
    </DeckBrowser> : <div className="sbs pdk-empty" role="region" aria-label="PPT 레이아웃"><p><Icon name="layers" size={26} />아직 레이아웃이 없어요</p></div>}
    {exporting && <ExportModal p={p} preparing={preparingExport} onClose={() => setExporting(false)} />}
    {removal.confirmation}
  </Modal>;
  if (current && readOnly && !current.x.composeFailure) {
    const { x, s, n } = current;
    const review = reviewForLayout(x, p.layoutPlan, s.id);
    return <ReadOnlyLayoutDetail p={p} sheet={x} pageNo={n} omittedSlots={review.omittedSlots} renderSheet={renderDeck} active={!exporting} index={at} total={available.length} onNav={(i) => selectSheet(available[i].x.uid)} stageActions={review.missing.length || review.suggestions.length ? <LayoutReviewActions key={x.uid} {...review} /> : null} />;
  }
  if (current?.x.composeFailure) {
    const { x, s, n } = current;
    const busy = layoutRetryRunning(p, x.uid);
    const review = reviewForLayout(x, p.layoutPlan, s.id);
    return <SheetView renderSheet={renderDeck} active={!exporting} index={at} total={available.length} onNav={(i) => selectSheet(available[i].x.uid)} stageActions={review.missing.length || review.suggestions.length ? <LayoutReviewActions key={x.uid} {...review} /> : null} stage={(width) => <div style={{ width }}>
      <LayoutRetryPreview key={x.uid} pending={busy} onRetry={readOnly ? void 0 : async () => {
      const result = await retryComposedLayout(p.id, s.id, x.uid);
      if (!result.ok) toast(result.message, "warn");
    }}>
        <Slide f={x.f} ov={spatialProposalOverrides(p, x, P)} pageNo={n} width={width} />
      </LayoutRetryPreview>
    </div>} />;
  }
  return current ? <LayoutDetail p={p} partId={current.s.id} uid={current.x.uid} pageNo={current.n} onSheetSelect={selectSheet} onClose={onClose} active={!exporting} renderSheet={renderDeck} /> : renderDeck();
}
