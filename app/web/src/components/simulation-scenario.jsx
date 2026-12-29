import React, { useState, useMemo, useRef, useLayoutEffect } from "react";
import { Modal, Icon, LayoutMeta } from "./common.jsx";
import { LayoutFillHelp } from "./layout-fill-help.jsx";
import { FavButton } from "./fav.jsx";
import { useDetailPeek } from "./reference-detail.jsx";
import { useWorkContext } from "../services/customer-voice-context.js";
import { L, IND } from "../services/catalog.js";
import { FitSlide, Slide } from "../domain/slides/Slide.jsx";
import { REQ_TYPES, STRATEGIES, ENDINGS, slidesOfScenario } from "../domain/templates/scenarios.js";
import { scenarioStoryboard, ovOf, slideOfUid } from "../domain/templates/scenario_storyboard.js";
import { flatSlides } from "./viewer.jsx";
import { StoryCanvas } from "./storyboard.jsx";
import { ReqView, MatchView, PartView, activateScenario, downloadSimulationScenario as downloadScenario, SimulationUseConfirm as UseConfirm } from "../pages/ScenariosPage.jsx";
import "../styles/simulation-scenario.css";
const indShort = (code) => IND[code]?.name || "";
const scenarioTitle = (s) => s.req === "std" ? s.title.replace(/\s*(?:[—–-]\s*)?표준\s*제안서(?:\s+Lite)?(?:\s+\d+장)?\s*$/u, "").trim() : s.title;
function useBusy() {
  const [busy, setBusy] = useState(false);
  return [busy, async (work) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } finally {
      setBusy(false);
    }
  }];
}
function ScenarioPpt({ s, slides, index, onNav }) {
  const peek = useDetailPeek();
  const stage = useRef(null), strip = useRef(null), details = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = stage.current;
    const measure = () => setWidth(Math.floor(Math.min(element.clientWidth, element.clientHeight * 16 / 9, 820)));
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const rail = strip.current;
    const selected = rail?.querySelector('[aria-current="page"]');
    if (selected) {
      const bounds = rail.getBoundingClientRect();
      const item = selected.getBoundingClientRect();
      if (item.top < bounds.top) rail.scrollTop += item.top - bounds.top;
      else if (item.bottom > bounds.bottom) rail.scrollTop += item.bottom - bounds.bottom;
    }
    if (details.current) details.current.scrollTop = 0;
  }, [index]);
  const slide = slides[index];
  const layout = slide && L[slide.f];
  return <div className="sbv-ppt">
    <nav ref={strip} className="sbv-ppt-strip" aria-label="레이아웃 목록">
      <h3>레이아웃 <span>{slides.length}</span></h3>
      {slides.map((item, k) => {
    const title = item.role || L[item.f]?.name;
    return <button key={k} type="button" aria-current={k === index ? "page" : void 0} onClick={() => onNav(k)} aria-label={k + 1 + "번째 장 선택" + (title ? " · " + title : "")} title={title}>
          <div className="sbv-ppt-thumb" aria-hidden="true"><FitSlide f={item.f} ov={ovOf(s.id, k, item.f)} lazy /></div>
          <span className="sbv-ppt-caption"><b>{k + 1}</b><span>{title}</span></span>
        </button>;
  })}
    </nav>
    <div className="sbv-ppt-main">
      <div ref={stage} className="sbv-ppt-stage">
        {slide && width > 0 && <div className="sbv-ppt-slide"><Slide f={slide.f} ov={ovOf(s.id, index, slide.f)} pageNo={index + 1} width={width} /></div>}
      </div>
      <div className="sbv-ppt-navigation">
        <button className="btn btn-sm" disabled={index === 0} onClick={() => onNav(index - 1)} aria-label="이전 레이아웃">
          <Icon name="chevL" size={16} />
        </button>
        <span className="sbv-ppt-position" aria-live="polite">{index + 1} / {slides.length}</span>
        <button className="btn btn-sm" disabled={index === slides.length - 1} onClick={() => onNav(index + 1)} aria-label="다음 레이아웃">
          <Icon name="chev" size={16} />
        </button>
      </div>
    </div>
    {layout && <aside ref={details} className="sbv-ppt-details" aria-label="레이아웃 상세 정보" tabIndex={0}>
      <header className="sbv-ppt-details-head">
        <h3>{layout.name}</h3>
        <div className="sbv-ppt-details-actions">
          <FavButton f={slide.f} ov={ovOf(s.id, index, slide.f)} from={"샘플 버티컬 시나리오 · " + s.title} label />
          <LayoutFillHelp key={layout.f + ":" + index} />
        </div>
      </header>
      <section className="sbv-ppt-detail-role">
        <h4>이 시나리오에서의 역할</h4>
        <p>{[slide.stage.name, slide.role].filter(Boolean).join(" · ")}</p>
      </section>
      <LayoutMeta l={layout} peek={peek} />
    </aside>}
    {peek.node}
  </div>;
}
export function SimulationScenarioStoryboard({ s, go, onClose, searchHit = null, initialSlide = 0 }) {
  const p = useMemo(() => scenarioStoryboard(s.id), [s.id]);
  const slides = useMemo(() => slidesOfScenario(s), [s.id]);
  const pages = useMemo(() => Object.fromEntries(flatSlides(p).map((z) => [z.x.uid, z.n])), [p]);
  const [pop, setPop] = useState(null);
  const [tab, setTab] = useState("ppt");
  const [pptIndex, setPptIndex] = useState(Math.max(0, Math.min(slides.length - 1, initialSlide)));
  const selectTab = (value) => {
    setPop(null);
    setTab(value);
  };
  useWorkContext("scenario_story", () => ({ pop, tab, pptIndex }));
  const showSheet = (index) => {
    setPop(null);
    setPptIndex(index);
    setTab("ppt");
  };
  const [ask, setAsk] = useState(false);
  const [busy, run] = useBusy();
  const req = REQ_TYPES[s.req];
  const strat = STRATEGIES[s.strategy];
  const parts = p.parts.filter((x) => !x.deck);
  const nL = slides.length;
  const reveal = (id) => {
    const c = document.querySelector(".modal.sbv .canvas");
    const col = c && c.querySelector('.col[data-pid="' + id + '"]');
    if (!c || !col) return;
    const cr = c.getBoundingClientRect();
    const r = col.getBoundingClientRect();
    if (cr.right - r.right < 520) c.scrollBy({ left: r.left - cr.left - 24, behavior: "smooth" });
  };
  const open = (d) => {
    if (d.type === "part") {
      if (!(pop && pop.t === "part" && pop.id === d.partId)) reveal(d.partId);
      setPop((v) => v && v.t === "part" && v.id === d.partId ? null : { t: "part", id: d.partId });
    } else if (d.type === "detail") {
      const k = slideOfUid(s.id, d.uid);
      if (k >= 0) showSheet(k);
    }
  };
  const part = pop && pop.t === "part" ? p.parts.find((x) => x.id === pop.id) : null;
  const close = () => setPop(null);
  return <Modal size="sbv sim-scenario" bodyClass="mbody sbv-body" onClose={() => {
    if (pop) close();
    else onClose();
  }} onKeyDown={(event) => {
    if (tab !== "ppt" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target.closest(".modal") !== event.currentTarget || event.target.closest('input,textarea,select,[contenteditable="true"],[role="tablist"]')) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      setPptIndex((value) => Math.max(0, Math.min(slides.length - 1, value + (event.key === "ArrowRight" ? 1 : -1))));
    }
  }} title={scenarioTitle(s)} sub={indShort(s.ind) + " · " + s.short} footer={<>
      <span className="note sbv-note">목차 {parts.length}개 · 레이아웃 {nL}장</span>
      <span className="sp" />
      <button className="btn" onClick={onClose}>닫기</button>
      <button className="btn" disabled={busy} onClick={() => run(() => downloadScenario(s))}>
        {busy ? <span className="spin" /> : <Icon name="download" size={15} />}
        {busy ? "만드는 중…" : "PPTX로 받기"}
      </button>
      <button className="btn btn-primary" onClick={() => setAsk(true)}><Icon name="plus" size={15} stroke={2.4} />활용하기</button>
    </>}>
    <div className="sbv-tabs" role="tablist" aria-label="시나리오 상세 보기" onKeyDown={(event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const value = event.key === "Home" ? "ppt" : event.key === "End" ? "storyboard" : tab === "ppt" ? "storyboard" : "ppt";
    selectTab(value);
    event.currentTarget.querySelector('[data-tab="' + value + '"]')?.focus();
  }}>
      {[["ppt", "PPT"], ["storyboard", "Storyboard"]].map(([value, label]) => <button key={value} type="button" role="tab" id={"scenario-tab-" + value} data-tab={value} aria-controls={"scenario-panel-" + value} aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => selectTab(value)}>
        {label}
      </button>)}
    </div>
    <div className="sbv-bar">
      <span className={"tag pt h-" + req.hue}>{req.label}</span>
      <span className="tag">{strat.label}</span>
      <span className="tag">결말 · {ENDINGS[s.ending]}</span>
      <span className="sbv-thesis" title={s.thesis}>{s.thesis}</span>
      <span className="sbv-ro">
        <Icon name="eye" size={14} />보기 전용<span className="l"> · <b>활용하기</b>를 누르면 내 제안서로 고치고 넣을 수 있어요</span>
      </span>
    </div>
    {tab === "ppt" ? <div role="tabpanel" id="scenario-panel-ppt" aria-labelledby="scenario-tab-ppt" className="sbv-tabpanel">
      <ScenarioPpt s={s} slides={slides} index={pptIndex} onNav={setPptIndex} />
    </div> : <div role="tabpanel" id="scenario-panel-storyboard" aria-labelledby="scenario-tab-storyboard" className="story sbv-story">
      <StoryCanvas p={p} open={open} stage="story" readOnly activePart={part ? part.id : null} pop={pop && pop.t !== "part" ? pop : null} onReq={() => setPop((v) => v && v.t === "req" ? null : { t: "req" })} onMatch={() => setPop((v) => v && v.t === "match" ? null : { t: "match" })} pageOf={(u) => pages[u] || ""}>
        {pop && pop.t === "req" && <ReqView s={s} p={p} onClose={close} />}
        {pop && pop.t === "match" && <MatchView s={s} p={p} onClose={close} />}
        {part && <PartView p={p} part={part} pages={pages} onClose={close} onSheet={(u) => {
    const k = slideOfUid(s.id, u);
    if (k >= 0) showSheet(k);
  }} />}
      </StoryCanvas>
    </div>}
    {ask && <UseConfirm s={s} onCancel={() => setAsk(false)} onConfirm={() => {
    setAsk(false);
    onClose();
    activateScenario(s, go);
  }} />}
  </Modal>;
}
