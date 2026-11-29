// 제안서의 장표를 대화 화면(pages/ProposalChatPage.jsx)에서 보는 두 팝업 — 대화에서는 장표 · Storyboard 를 팝업으로만 본다(사용자 지시 2026-11-26).
//   PartSheetsPopover  구성이 끝난 목차 버블을 누르면 그 버블 자리에 뜬다: 그 목차에 만든 장을 세로로 넘겨 보고, 장에 마우스를 올리면 크게(상세 hover) 보인다.
//                      (샘플을 들이는 동안에도 — 그 목차의 장을 다 맞췄으면 제안서에 놓이기 전에 볼 수 있다: partSheets)
//   ProposalDeckPopup  구성이 끝난 뒤 「장표 보기」로 연다: 위의 탭으로 PPT 슬라이드(먼저 — 왼쪽 썸네일 · 오른쪽 큰 장 · ← →) | Storyboard(읽기 전용 버블)를 오간다.
//                      샘플 버티컬 시나리오 상세(pages/ScenariosPage.jsx ScenarioStoryboard)와 같은 틀 · 같은 크기(styles/sbview.css).
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, Modal, useHoverCard } from './common.jsx';
import { L, storyParts } from '../services/catalog.js';
import { Slide, FitSlide } from '../domain/slides/Slide.jsx';
import { contextPending } from '../domain/slides/context-policy.js';
import { flatSlides, ExportModal } from './viewer.jsx';
import { StoryCanvas } from './storyboard.jsx';
import { TemplateDetail } from './tplkit.jsx';
import { ReqView, MatchView, PartView } from '../pages/ScenariosPage.jsx';

/** 장 하나 — 다시 채우는 중인 장은 내용 대신 shimmer. width 가 없으면 놓인 칸의 너비에 맞춘다 */
function DeckSheet({ x, pageNo, width = 0, lazy = false }) {
  if (contextPending(x)) return <div className="context-slide shimmer" style={{ width: width || '100%', aspectRatio: '16 / 9' }} aria-busy="true" aria-label="레이아웃 채우는 중" />;
  return width ? <Slide f={x.f} ov={x.ov} width={width} pageNo={pageNo} /> : <FitSlide f={x.f} ov={x.ov} pageNo={pageNo} lazy={lazy} />;
}

const POP_W = 360, POP_MAX = 560, POP_GAP = 8, EDGE = 12;
/**
 * 버블을 눌렀을 때 보여 줄 그 목차의 장 — { name, sheets: [{ uid, f, ov, n(쪽), x?(제안서에 놓인 장) }] } | null(그 목차가 없다 · 아직 장이 없다).
 * flow: 샘플을 들이는 동안의 목차(services/proposal-chat/engine.js 의 run.flow) — 끝난 목차는 제안서에 놓이기 전에도 자기 장(layouts)을 들고 있다.
 */
export function partSheets(p, partId, flow = null) {
  const ahead = flow && flow.find((s) => s.id === partId);
  if (ahead) return ahead.layouts && ahead.layouts.length ? { name: ahead.name || '', sheets: ahead.layouts } : null;
  const part = p.parts.find((s) => s.id === partId);
  if (!part || !(part.layouts || []).length) return null;
  const pages = Object.fromEntries(flatSlides(p).map((z) => [z.x.uid, z.n]));
  return { name: part.name || '', sheets: part.layouts.map((x) => ({ uid: x.uid, f: x.f, ov: x.ov, n: pages[x.uid], x })) };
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
  if (r.bottom < 0 || r.top > window.innerHeight) return null;
  const width = Math.min(POP_W, window.innerWidth - EDGE * 2);
  const left = Math.max(EDGE, Math.min(r.left + r.width / 2 - width / 2, window.innerWidth - width - EDGE));
  const below = window.innerHeight - r.bottom - POP_GAP - EDGE, above = r.top - POP_GAP - EDGE;
  const down = below >= 300 || below >= above; // 아래에 자리가 있으면 버블 아래, 없으면 위
  return { left, width, maxHeight: Math.max(180, Math.min(POP_MAX, down ? below : above)), down, ...(down ? { top: r.bottom + POP_GAP } : { bottom: window.innerHeight - r.top + POP_GAP }), ax: r.left + r.width / 2 - left };
}
export function PartSheetsPopover({ id, name, sheets, anchor, onClose }) {
  const ref = useRef(null);
  const hc = useHoverCard();
  // 처음 그릴 때부터 제자리에, 보이는 채로 놓는다 — 숨겨 두었다가 나타내거나 서서히 나타나는 효과를 두지 않는다
  const [pos, setPos] = useState(() => popPlace(anchor));
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useLayoutEffect(() => {
    const place = () => { const next = popPlace(anchor); if (next) setPos(next); else closeRef.current(); };
    place();
    let raf = 0;
    const follow = (e) => { if (e && e.target instanceof Node && ref.current && ref.current.contains(e.target)) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    window.addEventListener('scroll', follow, true); window.addEventListener('resize', follow);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', follow, true); window.removeEventListener('resize', follow); };
  }, [anchor, id]);
  useEffect(() => {
    const onDown = (e) => { const t = e.target; if (!(t instanceof Node) || (ref.current && ref.current.contains(t)) || (anchor && anchor.contains(t))) return; closeRef.current(); };
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); closeRef.current(); if (anchor && anchor.isConnected) { const b = anchor.querySelector('button'); b && b.focus({ preventScroll: true }); } } };
    document.addEventListener('pointerdown', onDown, true); document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onKey, true); };
  }, [anchor]);
  const placed = !!pos;
  useEffect(() => { if (placed && ref.current) ref.current.focus({ preventScroll: true }); }, [placed]);
  // 버블이 사라졌으면(다시 구성 · 구성 답이 바뀜) 닫는다 — 대화가 바뀔 때마다 다시 본다
  useEffect(() => { if (!anchor || !anchor.isConnected) closeRef.current(); });
  const style = !pos ? { visibility: 'hidden' } : { left: pos.left, width: pos.width, maxHeight: pos.maxHeight, ...(pos.down ? { top: pos.top } : { bottom: pos.bottom }), '--ax': pos.ax + 'px' };
  return createPortal(
    <section ref={ref} className={'pc-pop' + (pos && !pos.down ? ' up' : '')} style={style} role="dialog" aria-label={(name || '목차') + ' 장표 ' + sheets.length + '장'} tabIndex={-1} data-part-sheets={id}>
      <div className="pc-pop-list" onScroll={hc.hide}>
        {sheets.map((z) => {
          const x = z.x || z;
          const show = (e) => { if (L[z.f] && !contextPending(x)) hc.show(L[z.f], e.currentTarget, { ov: z.ov, pageNo: z.n }); };
          return (
            <div key={z.uid} className="pc-pop-sheet" data-sheet={z.uid} tabIndex={0} aria-label={(z.n || '') + '쪽 ' + (L[z.f] ? L[z.f].name : '')}
              onMouseEnter={show} onMouseLeave={hc.hide} onFocus={show} onBlur={hc.hide}>
              <DeckSheet x={x} pageNo={z.n} lazy />
              {z.n != null && <span className="n num" aria-hidden="true">{z.n}</span>}
            </div>
          );
        })}
      </div>
      {hc.node}
    </section>, document.body);
}

/* PPT 슬라이드 탭 — 왼쪽 세로 썸네일 · 오른쪽 큰 장. ← → (↑ ↓) · 옆 화살표 · 옆으로 밀기로 넘긴다. active: 이 위에 다른 팝업이 없다(키는 맨 위 팝업의 것) */
function DeckBrowser({ slides, index, onIndex, onZoom, active = true }) {
  const fit = useRef(null); const rail = useRef(null);
  const drag = useRef(null); const swiped = useRef(false);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = fit.current; if (!el) return undefined;
    const size = () => setW(Math.max(0, Math.floor(Math.min(el.clientWidth, el.clientHeight * 16 / 9))));
    const ro = new ResizeObserver(size); ro.observe(el); size();
    return () => ro.disconnect();
  }, []);
  useEffect(() => { const el = rail.current && rail.current.querySelector('[aria-current="true"]'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [index]);
  const can = (d) => index + d >= 0 && index + d < slides.length;
  const go = (d) => { if (can(d)) onIndex(index + d); };
  const goRef = useRef(go); goRef.current = go;
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); goRef.current(d);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);
  const onDown = (e) => { swiped.current = false; drag.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    const from = drag.current; drag.current = null;
    if (!from) return;
    const dx = e.clientX - from.x; const dy = e.clientY - from.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped.current = true; go(dx < 0 ? 1 : -1);
  };
  const z = slides[index];
  const nameOf = (y) => (L[y.x.f] ? L[y.x.f].name : '');
  return (
    <div className="sbs" role="tabpanel" aria-label="PPT 슬라이드">
      <div className="sbs-rail" ref={rail} role="list" aria-label="슬라이드 목록">
        {slides.map((y, k) => (
          <button key={y.x.uid} type="button" role="listitem" className="sbs-th" aria-current={k === index ? 'true' : undefined} onClick={() => onIndex(k)} aria-label={y.n + '쪽 ' + nameOf(y)}>
            <span className="n num">{y.n}</span>
            <span className="pv"><DeckSheet x={y.x} pageNo={y.n} lazy /></span>
          </button>
        ))}
      </div>
      <div className="sbs-main">
        <button type="button" className="sbs-nav" disabled={!can(-1)} onClick={() => go(-1)} aria-label="이전 장"><Icon name="chevL" size={20} stroke={2.2} /></button>
        <div className="sbs-fit" ref={fit}>
          {z && w > 0 && (
            <button type="button" className="sbs-sheet" aria-label={z.n + '쪽 ' + nameOf(z) + ' 크게 보기'}
              onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onDragStart={(e) => e.preventDefault()}
              onClick={() => { if (swiped.current) { swiped.current = false; return; } onZoom(); }}>
              <DeckSheet key={z.x.uid} x={z.x} pageNo={z.n} width={w} />
            </button>
          )}
        </div>
        <button type="button" className="sbs-nav" disabled={!can(1)} onClick={() => go(1)} aria-label="다음 장"><Icon name="chev" size={20} stroke={2.2} /></button>
      </div>
    </div>
  );
}

const TABS = [['sheet', 'PPT 슬라이드'], ['story', 'Storyboard']];
/**
 * 이 제안서의 장표 팝업 — start: 처음 보여 줄 장의 uid(없으면 표지).
 * 제안서(p)는 살아 있는 값이다: 열어 둔 사이 내용이 바뀌면 그대로 따라간다.
 */
export function ProposalDeckPopup({ p, start = null, onClose }) {
  const slides = flatSlides(p);
  const order = slides.map((z) => z.x.uid).join();
  const pages = useMemo(() => Object.fromEntries(slides.map((z) => [z.x.uid, z.n])), [order]); // eslint-disable-line react-hooks/exhaustive-deps
  const [view, setView] = useState('sheet');
  const [uid, setUid] = useState(start);            // PPT 슬라이드 탭에서 보는 장
  const [pop, setPop] = useState(null);             // Storyboard 탭: { t: 'req' } | { t: 'match' } | { t: 'part', id }
  const [zoom, setZoom] = useState(null);           // 크게 보는 장(uid)
  const [exporting, setExporting] = useState(false);
  const at = (u) => slides.findIndex((z) => z.x.uid === u);
  const cur = Math.max(0, at(uid));
  const parts = storyParts(p);
  const part = pop && pop.t === 'part' ? p.parts.find((x) => x.id === pop.id) : null;
  const close = () => setPop(null);
  // 목차의 팝업은 버블 오른쪽에 뜬다 — 옆에 자리가 없으면 버블을 먼저 왼쪽으로 데려온다(샘플 상세와 같다)
  const reveal = (id) => {
    const c = document.querySelector('.modal.sbv .canvas'); const col = c && c.querySelector('.col[data-pid="' + id + '"]');
    if (!c || !col) return;
    const cr = c.getBoundingClientRect(); const r = col.getBoundingClientRect();
    if (cr.right - r.right < 520) c.scrollBy({ left: r.left - cr.left - 24, behavior: 'smooth' });
  };
  const open = (d) => {
    if (d.type === 'part') { if (!(pop && pop.t === 'part' && pop.id === d.partId)) reveal(d.partId); setPop((v) => (v && v.t === 'part' && v.id === d.partId ? null : { t: 'part', id: d.partId })); }
    else if (d.type === 'detail' && at(d.uid) >= 0) setZoom(d.uid);
  };
  const zoomAt = zoom == null ? -1 : at(zoom);
  return (
    <Modal size="sbv pdk" bodyClass="mbody sbv-body" onClose={() => { if (pop) close(); else onClose(); }}
      title={<span className="bsd-t">{p.title || '새 제안서'}</span>}
      sub={[p.customer, p.indName].filter(Boolean).join(' · ') || undefined}
      footer={<>
        <span className="note sbv-note">목차 {parts.length}개 · 슬라이드 {slides.length}장</span>
        <span className="sp" />
        <button className="btn" onClick={onClose}>닫기</button>
        <button className="btn btn-primary" disabled={!slides.length} data-deck-export="" onClick={() => setExporting(true)} data-login-required><Icon name="download" size={15} />PPTX 내보내기</button>
      </>}>
      <div className="sbv-bar">
        <div className="sbv-tabs" role="tablist" aria-label="보기">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" role="tab" className="sbv-tab" data-deck-tab={k} aria-selected={view === k} onClick={() => { setPop(null); setView(k); }}>{label}</button>
          ))}
        </div>
      </div>
      {view === 'sheet' && (slides.length
        ? <DeckBrowser slides={slides} index={cur} onIndex={(k) => setUid(slides[k].x.uid)} onZoom={() => setZoom(slides[cur].x.uid)} active={zoom == null && !exporting} />
        : <div className="sbs pdk-empty" role="tabpanel" aria-label="PPT 슬라이드"><p><Icon name="layers" size={26} />아직 슬라이드가 없어요</p></div>)}
      {view === 'story' && (
        <div className="story sbv-story" role="tabpanel" aria-label="Storyboard">
          <StoryCanvas p={p} open={open} stage="story" readOnly activePart={part ? part.id : null} pop={pop && pop.t !== 'part' ? pop : null}
            onReq={() => setPop((v) => (v && v.t === 'req' ? null : { t: 'req' }))} onMatch={() => setPop((v) => (v && v.t === 'match' ? null : { t: 'match' }))}
            pageOf={(u) => pages[u] || ''}>
            {pop && pop.t === 'req' && <ReqView p={p} onClose={close} />}
            {pop && pop.t === 'match' && <MatchView p={p} onClose={close} />}
            {part && <PartView p={p} part={part} pages={pages} onClose={close} onSheet={(u) => { if (at(u) >= 0) setZoom(u); }} />}
          </StoryCanvas>
        </div>
      )}
      {zoomAt >= 0 && <TemplateDetail list={slides.map((z) => L[z.x.f])} ovs={slides.map((z) => z.x.ov)} index={zoomAt} favFrom={'제안서 · ' + (p.title || '')}
        onNav={(i) => setZoom(slides[i].x.uid)} onClose={() => { if (view === 'sheet') setUid(zoom); setZoom(null); }} />}
      {exporting && <ExportModal p={p} onClose={() => setExporting(false)} />}
    </Modal>
  );
}
