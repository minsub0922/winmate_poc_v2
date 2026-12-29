import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore, segPlain } from "../repositories/proposals.js";
import { Icon, fmtWhen } from "./common.jsx";
import { FitSlide } from "../domain/slides/Slide.jsx";
import { proposalReviewUnits } from "../domain/review/linked-slides.js";
import { proposalReviewAvailability } from "../services/proposal-review.js";
import { IND, refInfo } from "../services/catalog.js";
import { RequirementPreviewBody, requirementPreviewText } from "./requirement-preview-body.jsx";
import "../styles/review-proposal-picker.css";
const content = (value) => segPlain(value, (ref) => refInfo(ref)?.label || ref);
const plain = (value) => requirementPreviewText(content(value));
function ProposalPreview({ proposal }) {
  const units = proposalReviewUnits(proposal).filter((unit) => !unit.hidden), req = proposal.req || {}, form = req.form || {};
  const info = [proposal.customer, proposal.indName || IND[proposal.ind]?.name, `${units.length}장`, fmtWhen(proposal.updatedAt)].filter(Boolean);
  return <>
    <header><span>제안서 미리보기</span><h3>{plain(proposal.title) || "제목 없는 제안서"}</h3><p>{info.map(plain).join(" · ")}</p></header>
    <div className="rv-proposal-preview-body">
      <section aria-label="레이아웃 미리보기" className="rv-proposal-sheets">
        {[0, 1, 2].map((index) => {
    const unit = units[index];
    return <figure key={index}>
            {unit ? <FitSlide {...unit.layout} /> : <div className="rv-proposal-empty-sheet"><Icon name="file" size={22} /><span>레이아웃 없음</span></div>}
            <figcaption>{unit ? `${unit.n}장 · ${plain(unit.title)}` : "—"}</figcaption>
          </figure>;
  })}
      </section>
      <section><h4>요구사항 요약</h4><RequirementPreviewBody text={content(req.free) || content(form.target)} /></section>
      {!!form.keymen?.length && <section>
        <h4>키맨별 요구사항</h4>
        {form.keymen.slice(0, 3).map((person, index) => <div className="rv-proposal-keyman" key={person.id || index}>
          <b>{plain(person.name) || "담당자"}{person.weight != null ? ` · ${person.weight}%` : ""}</b>
          {(person.reqs || []).slice(0, 3).map((value, i) => <RequirementPreviewBody key={i} text={content(value)} />)}
        </div>)}
      </section>}
      {(form.note || form.noteSegs?.length) && <section><h4>제작자 의견</h4><RequirementPreviewBody text={content(form.noteSegs?.length ? form.noteSegs : form.note)} /></section>}
      <section>
        <h4>연결 자료</h4>
        <p>제품 {proposal.ctx?.products?.length || 0} · 솔루션 {proposal.ctx?.solutions?.length || 0} · 유관사례 {proposal.ctx?.cases?.length || 0} · 첨부 {req.files?.length || 0}개</p>
        {!!req.files?.length && <ul>
          {req.files.slice(0, 3).map((file, index) => <li key={file.id || index}>{plain(file.name)}{file.memo && <RequirementPreviewBody text={file.memo} />}</li>)}
        </ul>}
      </section>
    </div>
    <footer>목록에서 선택한 뒤 시작을 확인하면 전체 {units.length}장과 요구사항으로 검토합니다.</footer>
  </>;
}
export function ReviewProposalPicker({ onPick }) {
  const proposals = useStore((s) => s.proposals);
  const items = useMemo(() => proposals.map((p) => ({ p, unavailable: proposalReviewAvailability(p) })).sort((a, b) => (b.p.updatedAt || b.p.createdAt || 0) - (a.p.updatedAt || a.p.createdAt || 0)), [proposals]);
  const [open, setOpen] = useState(false), [preview, setPreview] = useState(null);
  const [position, setPosition] = useState({ left: 12, top: 12, width: 360, maxHeight: 400 });
  const [detailPosition, setDetailPosition] = useState(null);
  const trigger = useRef(null), menu = useRef(null), detail = useRef(null), timer = useRef(null), selecting = useRef(false);
  const id = useId(), previewId = useId();
  const keep = () => clearTimeout(timer.current);
  const hidePreview = () => {
    keep();
    timer.current = setTimeout(() => setPreview(null), 180);
  };
  const close = (restore = false) => {
    keep();
    setOpen(false);
    setPreview(null);
    if (restore) trigger.current?.focus();
  };
  const show = (p, element) => {
    keep();
    setPreview({ p, element });
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open) return;
    selecting.current = false;
    setPreview(null);
    const place = () => {
      const r = trigger.current.getBoundingClientRect(), width = Math.min(360, window.innerWidth - 24);
      const below = window.innerHeight - r.bottom - 20, above = r.top - 20, flip = below < 180 && above > below;
      setPosition({ left: Math.max(12, Math.min(r.left, window.innerWidth - width - 12)), width, maxHeight: Math.max(100, Math.min(440, flip ? above : below)), ...flip ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 } });
    };
    place();
    menu.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    const resize = () => place();
    const scroll = (event) => {
      if (!menu.current?.contains(event.target) && !detail.current?.contains(event.target)) place();
    };
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !preview || !menu.current) {
      setDetailPosition(null);
      return;
    }
    const r = menu.current.getBoundingClientRect(), right = window.innerWidth - r.right - 24, left = r.left - 24;
    const side = right >= 380 ? "right" : left >= 380 ? "left" : null;
    if (!side) {
      setDetailPosition({ inline: true });
      return;
    }
    const width = Math.min(680, side === "right" ? right : left), height = Math.min(700, window.innerHeight - 24);
    setDetailPosition({ left: side === "right" ? r.right + 12 : r.left - width - 12, top: Math.max(12, Math.min(preview.element.getBoundingClientRect().top, window.innerHeight - height - 12)), width, maxHeight: height });
  }, [open, preview, position]);
  useEffect(() => {
    if (!open) return;
    const outside = (event) => {
      if (![trigger, menu, detail].some((ref) => ref.current?.contains(event.target))) close();
    };
    const key = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close(true);
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key, true);
    };
  }, [open]);
  const keys = (event) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const rows = [...menu.current.querySelectorAll('[role="menuitem"]')], current = rows.indexOf(document.activeElement);
    const index = event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
    rows[index]?.focus();
    rows[index]?.scrollIntoView({ block: "nearest" });
  };
  const pick = (item) => {
    if (item.unavailable || selecting.current) return;
    selecting.current = true;
    close();
    onPick(item.p.id);
  };
  const previewNode = preview && detailPosition && <aside ref={detail} id={previewId} role="region" aria-label={plain(preview.p.title) + " 상세 미리보기"} className={"rv-proposal-preview" + (detailPosition.inline ? " inline" : "")} style={detailPosition.inline ? void 0 : detailPosition} onMouseEnter={keep} onMouseLeave={hidePreview} onFocusCapture={keep}>
    <ProposalPreview proposal={preview.p} />
  </aside>;
  return <>
    <button ref={trigger} type="button" className="rvh-go rvh-mine" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : void 0} onClick={() => setOpen((value) => !value)} onKeyDown={(event) => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
    }
  }}>
      <Icon name="history" size={20} />내 제안서 검토<Icon name="chevD" size={16} />
    </button>
    {open && createPortal(<>
      <div ref={menu} id={id} role="menu" aria-label="내 제안서 히스토리" className="rv-proposal-menu" style={position} onKeyDown={keys} onMouseLeave={hidePreview}>
        <div className="rv-proposal-menu-heading" role="presentation">검토할 제안서를 선택하세요 <span>{items.length}개</span></div>
        {items.length ? items.map((item) => <React.Fragment key={item.p.id}>
          <button role="menuitem" type="button" aria-disabled={!!item.unavailable} className={"rv-proposal-option" + (preview?.p.id === item.p.id ? " active" : "")} aria-describedby={preview?.p.id === item.p.id ? previewId : void 0} onMouseEnter={(event) => show(item.p, event.currentTarget)} onFocus={(event) => show(item.p, event.currentTarget)} onBlur={(event) => {
    if (!detail.current?.contains(event.relatedTarget)) hidePreview();
  }} onClick={() => pick(item)}>
            <Icon name="file" size={20} />
            <span>
              <b>{plain(item.p.title) || "제목 없는 제안서"}</b>
              <small>{plain(item.p.customer) || "고객사 미정"} · {fmtWhen(item.p.updatedAt)}</small>
              <small>{item.unavailable || `${proposalReviewUnits(item.p).filter((unit) => !unit.hidden).length}장 · 선택 후 시작 확인`}</small>
            </span>
            <Icon name="chev" size={14} />
          </button>
          {detailPosition?.inline && preview?.p.id === item.p.id && previewNode}
        </React.Fragment>) : <p className="rv-proposal-menu-empty" role="status">저장된 제안서가 없어요. 제안서를 만든 뒤 검토할 수 있어요.</p>}
      </div>
      {!detailPosition?.inline && previewNode}
    </>, document.body)}
  </>;
}
