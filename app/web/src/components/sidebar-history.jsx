import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from 'react-dom';
import { deleteProposal, getProposal, stageOf } from "../repositories/proposals.js";
import { setHistoryPinned, useHistoryPins } from '../repositories/history-preferences.js';
import { Icon, Modal, fmtWhen, toast } from './common.jsx';
import { ChatSharing, StoryboardSharing, useStoryboardSharing } from "./storyboard-sharing.jsx";
import { isChatProposal } from "../domain/proposals/chat.js";
import { isProposalRoute, proposalRoute, routePath } from "../services/shared-path.js";
import '../styles/sidebar-history.css';
const HISTORY_POPUP_ID = "winmate-history-popup";
const HISTORY_STEPS = [["req", "요구사항 입력"], ["match", "DSS"], ["story", "제안서 제작"]];
function ProposalHistorySteps({ p }) {
  const step = HISTORY_STEPS.findIndex(([id]) => id === stageOf(p));
  const chat = p.mode === "chat";
  return <span className="sb-history-steps">
    <span className="sb-history-mode" role="img" aria-label={chat ? "대화 방식" : "스토리보드 방식"}>
      <Icon name={chat ? "chat" : "route"} size={12} stroke={1.7} />
    </span>
    {HISTORY_STEPS.map(([id, label], index) => <React.Fragment key={id}>
      {index > 0 && <Icon name="chev" size={11} />}
      <span className={index < step ? "done" : void 0} aria-current={index === step ? "step" : void 0}>{label}</span>
    </React.Fragment>)}
  </span>;
}

function HistoryMenu({ anchor, title, pinned, onClose, onDelete, onPin, onShare }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ left: -9999, top: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.getBoundingClientRect(), r = ref.current.getBoundingClientRect();
      setPosition({ left: Math.max(8, Math.min(a.right - r.width, innerWidth - r.width - 8)),
        top: a.bottom + 6 + r.height <= innerHeight - 8 ? a.bottom + 6 : Math.max(8, a.top - r.height - 6) });
    };
    place(); ref.current.querySelector('button')?.focus({ preventScroll: true });
    const outside = event => { if (!ref.current?.contains(event.target) && !anchor.contains(event.target)) onClose(); };
    const scroll = event => { if (!ref.current?.contains(event.target)) onClose(); };
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', scroll, true);
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('resize', place); window.removeEventListener('scroll', scroll, true); };
  }, [anchor]);
  const keys = event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); onClose(true); return; }
    if (event.key === 'Tab') { onClose(); return; }
    const buttons = [...ref.current.querySelectorAll('button')], index = buttons.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : event.key === 'ArrowDown' ? (index + 1) % buttons.length : event.key === 'ArrowUp' ? (index + buttons.length - 1) % buttons.length : null;
    if (next != null) { event.preventDefault(); buttons[next].focus(); }
  };
  return <div ref={ref} className="sb-history-menu" role="menu" aria-label={title + " 더보기 메뉴"} style={position} onKeyDown={keys}>
    <button type="button" role="menuitem" className="danger" onClick={onDelete}><Icon name="trash" />삭제</button>
    <button type="button" role="menuitem" onClick={onPin}><Icon name="pin" />{pinned ? "고정 해제" : "고정"}</button>
    <button type="button" role="menuitem" onClick={onShare}><Icon name="link" />공유</button>
  </div>;
}

function HistoryShare({ p, onClose }) {
  if (isChatProposal(p)) return <ChatSharing p={p} dialogOnly onClose={onClose} />;
  return <StoryboardHistoryShare p={p} onClose={onClose} />;
}
function StoryboardHistoryShare({ p, onClose }) {
  const sharing = useStoryboardSharing(p);
  return <StoryboardSharing p={p} sharing={sharing} dialogOnly onClose={onClose} />;
}

export function SidebarHistory({ list, route, go, sidebarOpen }) {
  const pins = useHistoryPins();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(null), [removing, setRemoving] = useState(null), [sharing, setSharing] = useState(null);
  const [position, setPosition] = useState({ left: 12, top: 12 });
  const trigger = useRef(null), popup = useRef(null);
  const descriptionId = useId();
  const confirming = useRef(false);
  const modalOpen = !!(removing || sharing);
  const byId = new Map(list.map(p => [p.id, p]));
  const ordered = [...pins.map(id => byId.get(id)).filter(Boolean), ...list.filter(p => !pins.includes(p.id))];
  const target = menu && byId.get(menu.id);
  const closeMenu = focus => { if (focus) menu?.anchor.focus({ preventScroll: true }); setMenu(null); };
  const closePopup = useCallback((restoreFocus) => {
    setOpen(false);
    setMenu(null);
    if (restoreFocus) {
      const button = trigger.current;
      const target2 = button?.getBoundingClientRect().right <= 0 ? document.querySelector('.mob-top button[aria-label="메뉴 열기"]') : button;
      target2?.focus({ preventScroll: true });
    }
  }, []);
  useLayoutEffect(() => {
    closePopup(false);
  }, [route, sidebarOpen, closePopup]);
  useEffect(() => { if (menu && !target) setMenu(null); }, [!!target]);
  useLayoutEffect(() => {
    if (!open) return;
    const button = trigger.current, panel = popup.current;
    const sidebar = button.closest(".sidebar"), scroller = button.parentElement;
    const place = () => {
      const side = sidebar.getBoundingClientRect(), anchor = button.getBoundingClientRect();
      const { width, height } = panel.getBoundingClientRect();
      setPosition({ left: Math.max(12, Math.min(side.right + 12, innerWidth - width - 12)), top: Math.max(12, Math.min(anchor.top, innerHeight - height - 12)) });
    };
    place();
    (panel.querySelector(".sb-item") || panel.querySelector("header button")).focus({ preventScroll: true });
    const observer = new ResizeObserver(place);
    observer.observe(sidebar);
    observer.observe(panel);
    window.addEventListener("resize", place);
    scroller.addEventListener("scroll", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      scroller.removeEventListener("scroll", place);
    };
  }, [open]);
  useEffect(() => {
    if (!open || modalOpen) return;
    const outside = (event) => {
      if (!popup.current?.contains(event.target) && !trigger.current?.contains(event.target)) closePopup(false);
    };
    const escape = (event) => {
      if (event.key !== "Escape" || menu) return;
      event.preventDefault();
      event.stopPropagation();
      closePopup(true);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, modalOpen, menu, closePopup]);
  const confirmDelete = () => {
    if (!removing || confirming.current) return;
    confirming.current = true;
    if (route.id === removing.id || route.token && route.token === removing._share?.token) {
      closePopup(false);
      go({ name: "home" });
    }
    deleteProposal(removing.id);
 setRemoving(null);
 toast('제안서 히스토리에서 삭제했어요');
};
  const confirmKeys = event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); setRemoving(null); return; }
    if (event.key !== 'Tab') return;
    const buttons = [...event.currentTarget.querySelectorAll('button')], first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return <>
    <button ref={trigger} type="button" className="sb-home sb-hist" aria-label="제안서 히스토리" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? HISTORY_POPUP_ID : void 0} aria-current={isProposalRoute(route) ? "page" : void 0} onClick={() => open ? closePopup(false) : setOpen(true)}>
      <Icon name="history" />
      <span className="sb-tx">제안서 히스토리</span>
      <span className="sb-count num sb-tx">{list.length}</span>
      <Icon className="sb-tx" name="chev" size={14} />
    </button>
    {open && createPortal(<section ref={popup} id={HISTORY_POPUP_ID} className="sidebar-popover sb-history-popup" role="dialog" aria-labelledby="winmate-history-title" style={position} data-modal={modalOpen || void 0}>
      <header>
        <h2 id="winmate-history-title">제안서 히스토리</h2>
        <button type="button" className="btn btn-ghost btn-icon" aria-label="히스토리 닫기" onClick={() => closePopup(true)}>
          <Icon name="x" size={17} />
        </button>
      </header>
      <nav className="sb-list" aria-label="저장된 제안서">
        {ordered.map((p, index) => {
    const title = p.title || "새 제안서", pinned = pins.includes(p.id);
    const current = route.id === p.id || !!route.token && route.token === p._share?.token;
    const expanded = menu?.id === p.id;
    const destination = proposalRoute(p);
    return <React.Fragment key={p.id}>
            <div className={"sb-history-row" + (pinned ? " pinned" : "") + (current ? " current" : "") + (expanded ? " menu-open" : "")} data-proposal-id={p.id} data-end-path={routePath(destination)}>
              <button type="button" className="sb-item" aria-current={current ? "page" : void 0} onClick={() => {
      closePopup(false);
      go(destination);
    }}>
                <span className="t" title={title}>{title}</span>
                <span className="when">{fmtWhen(p.updatedAt)}</span>
                <ProposalHistorySteps p={p} />
              </button>
              <span className="sb-history-actions">
                {pinned && <span className="sb-history-pin" role="img" aria-label="고정됨"><Icon name="pin" size={15} /></span>}
                <button type="button" className="sb-history-more" aria-label={title + " 더보기"} aria-haspopup="menu" aria-expanded={expanded} onClick={(event) => {
      if (expanded) closeMenu(true);
      else setMenu({ id: p.id, anchor: event.currentTarget });
    }}>
                  <Icon name="dots" size={18} />
                </button>
              </span>
            </div>
            {pinned && !pins.includes(ordered[index + 1]?.id) && <div className="sb-history-divider" role="separator" aria-label="고정된 제안서 구분" />}
          </React.Fragment>;
  })}
      </nav>
      {target && <HistoryMenu anchor={menu.anchor} title={target.title || "새 제안서"} pinned={pins.includes(target.id)} onClose={closeMenu} onDelete={() => {
    closeMenu(true);
    confirming.current = false;
    setRemoving(target);
  }} onPin={() => {
    const pinned = !pins.includes(target.id);
    setHistoryPinned(target.id, pinned);
    closeMenu(true);
    toast(pinned ? "히스토리 맨 위에 고정했어요" : "고정을 해제했어요");
  }} onShare={() => {
    closeMenu(true);
    setSharing(target);
  }} />}
    </section>, document.body)}
    {removing && <Modal title="제안서 히스토리에서 삭제할까요?" size="narrow" role="alertdialog" describedBy={descriptionId} onClose={() => setRemoving(null)} onKeyDown={confirmKeys} footer={<>
        <button type="button" className="btn" data-autofocus onClick={() => setRemoving(null)}>취소</button>
        <button type="button" className="btn btn-danger" onClick={confirmDelete}>삭제</button>
      </>}>
      <div id={descriptionId}>
        <strong>{removing.title || "새 제안서"}</strong>
        <p>이 브라우저의 제안서 히스토리에서 삭제해요.{removing._share && " 공유된 Storyboard 링크는 유지돼요."}</p>
      </div>
    </Modal>}
    {sharing && <HistoryShare key={sharing.id} p={getProposal(sharing.id) || sharing} onClose={() => setSharing(null)} />}
  </>;
}
