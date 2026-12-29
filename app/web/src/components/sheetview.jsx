// 시트(장표 한 장) 상세 팝업 — 모든 화면이 같은 틀 하나를 쓴다.
//   왼쪽: 큰 장표 — 팝업 안에서 가로 · 세로 모두 맞춰 들어가는 가장 큰 크기(기본 16:9)
//   오른쪽: 화면마다 다른 패널 (템플릿 · 샘플 버티컬 시나리오 = 메타데이터 / Storyboard = 편집 · 근거 / 제안서 검토 = 짚은 문제)
//   아래: 이전 · 다음(← → 키) + 화면마다 다른 버튼
//   panelLabel 을 주면 오른쪽 패널은 접힌 채로 열리고, 장표 위 도구줄의 버튼으로 펼친다 (접힌 동안 장표가 전체 너비를 쓴다).
// 쓰는 곳: tplkit.jsx TemplateDetail(PPT 레이아웃 템플릿 · 샘플 버티컬 시나리오) · detail.jsx LayoutDetail(Storyboard) · review.jsx UnitModal(제안서 검토)
import React, { useRef, useState, useLayoutEffect, useEffect, useId } from 'react';
import { Icon, Modal } from './common.jsx';
import { SampleMark } from './sample-ribbon.jsx';

/** the biggest width that fits the stage box at this aspect (w / h). With no fixed height (phones: stacked) it is the box width.
 *  목차 템플릿 상세의 큰 장도 이 계산을 같이 쓴다. */
export function useFitWidth(ref, aspect) {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const byH = r.height > 60 ? r.height * aspect : Infinity;
      setW(Math.max(0, Math.floor(Math.min(r.width, byH))));
    };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [aspect]);
  return w;
}

/**
 * @param stage   (width) => node — the sheet at the given pixel width (Slide, image …)
 * @param panel   right panel
 * @param index · total · onNav(i)  page position; ← → keys and the footer arrows move through it
 * @param footerStart · actions     extra footer buttons (left of the arrows · right end)
 * @param stageTop  node above the sheet (e.g. editing hints)
 * @param stageActions  persistent top-right controls for the layout preview
 * @param panelLabel  when set, the right panel starts collapsed and this labelled button (in the top-right controls) expands it
 * @param bodyClass · stageClass · panelClass  page hooks for styles and tests
 * @param sample  true = 이 장은 아직 제안서 값이 아닌 견본 — 오른쪽 위 '샘플 자료' 띠 (sample-ribbon.jsx). 넘기지 않으면(undefined) 장을 감싸지도 않는다
 */
export function SheetView({ title, sub, onClose, stage, stageTop = null, stageActions = null, stageBottom = null, aspect = 16 / 9, panel, panelRef, index = 0, total = 1, onNav, footerStart = null, actions = null, bodyClass = "", stageClass = "", panelClass = "", panelLabel = null, sidebarToggle = false, panelOpen: controlledPanelOpen, onPanelOpenChange, onStageMouseDown, sample, active = true, renderSheet, mountStage = false, zoomKey, children }) {
  const fitRef = useRef(null);
  const [localPanelOpen, setLocalPanelOpen] = useState(!panelLabel);
  const panelOpen = controlledPanelOpen ?? localPanelOpen;
  const setPanelOpen = onPanelOpenChange || setLocalPanelOpen;
  const panelId = useId();
  const measured = useFitWidth(fitRef, aspect || 16 / 9);
  const [zoom, setZoom] = useState({ key: zoomKey, scale: 1 });
  const zoomEnabled = zoomKey != null;
  const zoomContentRef = useRef(null), zoomAnchor = useRef(null);
  const zoomScale = zoom.key === zoomKey ? zoom.scale : 1;
  const w = mountStage ? Math.max(1, Math.round(measured * zoomScale)) : Math.round(measured * zoomScale);
  useLayoutEffect(() => {
    zoomAnchor.current = null;
    if (zoomEnabled) fitRef.current.scrollTo(0, 0);
  }, [zoomKey, zoomEnabled]);
  useLayoutEffect(() => {
    const anchor = zoomAnchor.current;
    if (!anchor || anchor.scale !== zoomScale) return;
    const viewport = fitRef.current;
    const rect = zoomContentRef.current?.firstElementChild?.getBoundingClientRect();
    if (!rect) return;
    viewport.scrollLeft += rect.left + anchor.x * rect.width - anchor.clientX;
    viewport.scrollTop += rect.top + anchor.y * rect.height - anchor.clientY;
    zoomAnchor.current = null;
  }, [w, zoomScale]);
  useEffect(() => {
    if (!zoomEnabled || !active) return;
    const viewport = fitRef.current;
    const onWheel = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest('.birdseye-live-on .birdseye-live-host,input,textarea,select,button,[contenteditable="true"]')) return;
      const rect = zoomContentRef.current?.firstElementChild?.getBoundingClientRect();
      if (!rect?.width || !rect?.height) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientHeight : 1);
      const current = zoomAnchor.current?.scale ?? zoomScale;
      const scale = Math.max(0.5, Math.min(3, current * Math.exp(-delta * 15e-4)));
      if (scale === current) return;
      zoomAnchor.current = { scale, clientX: e.clientX, clientY: e.clientY, x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)) };
      setZoom({ key: zoomKey, scale });
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [active, zoomEnabled, zoomKey, zoomScale]);
  const can = (d) => !!onNav && index + d >= 0 && index + d < total;
  const go = (d) => { if (can(d)) onNav(index + d); };
  const goRef = useRef(go);
 goRef.current = go;
  useEffect(() => {
    if (!onNav || !active) return void 0;
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
      if (renderSheet && t?.closest?.('[aria-modal="true"]') !== fitRef.current?.closest('[aria-modal="true"]')) return;
      if (e.key === "ArrowLeft" || renderSheet && e.key === "ArrowUp") {
        e.preventDefault();
        goRef.current(-1);
      }
      if (e.key === "ArrowRight" || renderSheet && e.key === "ArrowDown") {
        e.preventDefault();
        goRef.current(1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [!!onNav, active, !!renderSheet]);
  const className = ("sv " + bodyClass + (sidebarToggle ? " sv-sidebar-toggle" : "") + (panel != null && panelOpen ? "" : " sv-panel-closed")).trim();
  const toggle = panelLabel && <button type="button" className={"btn sv-panel-toggle" + (panelOpen ? " on" : "")} aria-expanded={panelOpen} aria-controls={panelId} onClick={() => setPanelOpen(!panelOpen)}>
    <Icon name="info" size={16} />
    <span>{panelLabel}</span>
    <Icon name={sidebarToggle ? panelOpen ? "chev" : "chevL" : panelOpen ? "chevU" : "chevD"} size={14} />
  </button>;
  const stageToggle = !sidebarToggle && toggle;
  const preview = w > 0 ? sample == null ? stage(w) : <SampleMark on={!!sample}>{stage(w)}</SampleMark> : null;
  const content = <>
    <div className={("sv-stage " + stageClass).trim()} onMouseDown={onStageMouseDown}>
      {(stageTop || stageActions || stageToggle) && <div className="sv-stage-toolbar">
        {stageTop && <div className="sv-stage-hint">{stageTop}</div>}
        {(stageActions || stageToggle) && <div className="sv-stage-actions" role="toolbar" aria-label="레이아웃 작업">{stageActions}{stageToggle}</div>}
      </div>}
      <div ref={fitRef} className={"sv-fit" + (zoomEnabled ? " sv-fit-zoom" : "")}>
        {zoomEnabled ? <div className="sv-zoom-content" ref={zoomContentRef}>{preview}</div> : preview}
      </div>
      {stageBottom}
    </div>
    {panel != null && (sidebarToggle ? <aside className="sv-side" ref={panelRef} aria-label={panelLabel || void 0}>
      {toggle}
      <div id={panelId} className={("sv-panel " + panelClass).trim()} hidden={!panelOpen}>{panel}</div>
    </aside> : <div ref={panelRef} id={panelId} className={("sv-panel " + panelClass).trim()} hidden={!panelOpen}>
      {panelOpen ? panel : null}
    </div>)}
    {children}
  </>;
  if (renderSheet) return renderSheet({ body: <div className={className}>{content}</div> });
  const navigation = onNav && total > 1 ? <div className="sv-nav">
    <button className="btn btn-sm btn-icon" disabled={!can(-1)} onClick={() => go(-1)} aria-label="이전 장">
      <Icon name="chevL" size={15} />
    </button>
    <span className="note num">{index + 1} / {total}</span>
    <button className="btn btn-sm btn-icon" disabled={!can(1)} onClick={() => go(1)} aria-label="다음 장">
      <Icon name="chev" size={15} />
    </button>
  </div> : null;
  return <Modal size="sheet" onClose={onClose} title={title} sub={sub} bodyClass={className} footer={(footerStart || navigation || actions) && <>{footerStart}{navigation}<span className="sp" />{actions && <div className="sv-footer-actions">{actions}</div>}</>}>
    {content}
  </Modal>;
}
