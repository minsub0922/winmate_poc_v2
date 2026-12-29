// '공간 구성' 팝업(선택 기능) — 매칭 카드 오른쪽(bubblepop.jsx beside), 매칭 카드 아래 '공간 구성' 버튼으로 연다.
//   1 업종 확인   고객 요구사항 · 연결된 제품 · 솔루션 · 사례로 추론한 업종(버티컬)이 맞는지 묻고, 바로 확인하거나 목록에서 고친다.
//   2 공간 후보   직접 입력한 공간 버블로 구성하거나, 확정 업종의 공간(vertical_space_product.json) 중 연결된 제품 · 솔루션이 들어가는 공간으로 만든 후보 3개(후보마다 공간 1~6개).
//   3 제품 배치   고른 공간마다 제품을 추론해 넣는다. 카드(이미지 + 이름 · hover 상세)는 끌어 다른 공간으로 옮기고,
//                 … 메뉴로 다른 공간에 복사한다. 공간은 ×로 빼거나(제품은 미배치로) '공간 추가'로 넣는다. 공간마다 테두리 색이 다르고, 넣고 빼도 남은 공간의 색은 그대로다.
//   저장 → 구성을 저장하고 '3D 조감도를 만들까요?' — 만들면 팝업을 모두 닫고 조감도를 바로 만든다(ProposalPage onBirdseye). 아니면 저장만.
// 단계는 이 탭에서 기억해 두어(services/space-plan.js drafts) 닫았다 열어도 이어진다. 저장된 구성이 있으면 3단계에서 연다.
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from "react-dom";
import { DeleteButton, Icon, toast } from "./common.jsx";
import { uid } from '../repositories/proposals.js';
import { BubblePopup } from './bubblepop.jsx';
import { Thumb } from './Thumbs.jsx';
import { useDetailPeek } from './reference-detail.jsx';
import { P } from '../services/catalog.js';
import { VERTICAL_ICONS } from "../domain/proposals/vertical-icons.js";
import { groupLabel, moveProduct, copyProduct, spacePool, spaceFit, withColors, addSpace, removeSpace, MIN_SPACES } from "../domain/proposals/space-plan.js";
import { loadSpaceData, inferCandidates, inferMapping, savePlan, spaceErrorText, getSpaceDraft, setSpaceDraft, subscribeSpaceDraft, setSpaceBusy, linkedDss, newSpace, birdseyeOf } from "../services/space-plan.js";
import { currentIndustryInference, ensureIndustryInference, proposalVertical, selectProposalIndustry } from "../services/industry-inference.js";

const STEPS = [["industry", "업종 확인"], ["mapping", "제품 배치"]];

function initial(p) {
  const plan = p.spacePlan;
  if (plan?.vertical?.id === proposalVertical(p) && Array.isArray(plan.spaces) && plan.spaces.length) {
    return { step: "mapping", vertical: plan.vertical.id, cands: null, cand: { id: "saved", title: plan.title, summary: plan.summary, spaces: plan.spaces.map((s) => s.id), customSpaces: plan.spaces.filter((s) => s.id.startsWith("custom-space-")).map((s) => ({ id: s.id, name: s.name, products: [] })) }, customSpaces: plan.spaces.filter((s) => s.id.startsWith("custom-space-")).map((s) => ({ id: s.id, name: s.name, products: [] })), spaces: withColors(plan.spaces.map((s) => ({ ...s, products: [...s.products || []] }))) };
  }
  return { step: "industry", vertical: null, cands: null, cand: null, spaces: null };
}

function Loading({ text, rows = 1 }) {
  return (
    <div className="spl-loading" role="status">
      <span className="spl-load-t"><span className="spin" aria-hidden="true" />{text}</span>
      {Array.from({ length: rows }, (_, i) => <span key={i} className="spl-shim shimmer" aria-hidden="true" />)}
    </div>
  );
}
function ErrorBox({ text, onRetry, children }) {
  return (
    <div className="spl-err" role="alert">
      <span><Icon name="alert" size={14} />{text}</span>
      <div className="spl-row">{children}{onRetry && <button type="button" className="btn btn-sm" onClick={onRetry}><Icon name="refresh" size={13} />다시 시도</button>}</div>
    </div>
  );
}

// ---------- 1. 업종 ----------
function VerticalPicker({ idx, current, guess, onPick, onCancel }) {
  const [q, setQ] = useState('');
  const n = q.trim().toLowerCase().replace(/\s/g, '');
  const list = idx.verticals.filter((v) => !n || [v.name, v.groupName, v.size_segment, v.size_criteria, ...v.spaces.map((s) => s.name)].join(' ').toLowerCase().replace(/\s/g, '').includes(n));
  const groups = [];
  for (const v of list) { const g = groups.find((x) => x[0] === v.group); if (g) g[1].push(v); else groups.push([v.group, [v]]); }
  return <div className="spl-pick">
    <div className="spl-pick-q">
      <Icon name="search" size={14} />
      <label className="sr" htmlFor="spl-pick-in">업종 검색</label>
      <input id="spl-pick-in" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="업종명 입력 · Enter로 선택" autoComplete="off" aria-controls="spl-pick-list" onKeyDown={(event) => {
    if (event.key === "Enter" && list.length) {
      event.preventDefault();
      onPick(list[0].id);
    }
  }} />
      <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>닫기</button>
    </div>
    <div id="spl-pick-list" className="spl-pick-list" role="listbox" aria-label="업종 목록">
      {groups.length ? groups.map(([g, vs]) => <div key={g} className="spl-pick-g" role="group" aria-label={groupLabel(idx, g)}>
        <span className="spl-pick-gh">{groupLabel(idx, g)}</span>
        {vs.map((v) => <button key={v.id} type="button" role="option" aria-selected={v.id === current} className={"spl-pick-v" + (v.id === current ? " on" : "")} onClick={() => onPick(v.id)}>
          <Icon name={VERTICAL_ICONS[v.id]} size={21} />
          <span className="spl-pick-v-copy"><b>{v.name}</b><span>{v.size_segment}</span></span>
          {v.id === guess && <em>추론</em>}
        </button>)}
      </div>) : <p className="spl-empty">찾는 업종이 없어요. 다른 말로 찾아보세요.</p>}
    </div>
  </div>;
}
function IndustryStep({ idx, guess, busy, err, onRetry, onConfirm }) {
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState(guess?.id || null);
  const [spaceInfo, setSpaceInfo] = useState(null);
  const hideInfoTimer = useRef(null);
  useEffect(() => {
    setSelected(guess?.id || null);
  }, [guess?.id]);
  useEffect(() => () => clearTimeout(hideInfoTimer.current), []);
  const g = guess && idx.byId.get(guess.id);
  const pick = (id) => { setPicking(false); onConfirm(id); };
  if (busy) return <Loading text="고객 요구사항과 연결한 제품 · 솔루션 · 사례로 업종을 추론하고 있어요" rows={2} />;
  if (picking && !g) return <VerticalPicker idx={idx} current={null} guess={null} onPick={pick} onCancel={() => setPicking(false)} />;
  if (!g) {
    return <ErrorBox text={err || "업종을 추론하지 못했어요."} onRetry={onRetry}>
      <button type="button" className="btn btn-sm" onClick={() => setPicking(true)}>목록에서 직접 고르기</button>
    </ErrorBox>;
  }
  const options = [g, ...guess.alternatives.map(({ id }) => idx.byId.get(id)).filter(Boolean)].slice(0, 3);
  const showSpaceInfo = (event, option) => {
    clearTimeout(hideInfoTimer.current);
    const bounds = event.currentTarget.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 24);
    const aboveSpace = bounds.top;
    const belowSpace = window.innerHeight - bounds.bottom;
    const below = belowSpace >= aboveSpace;
    setSpaceInfo({ name: option.name, spaces: option.spaces.map((space) => space.name).join(" · "), left: Math.max(12, Math.min(window.innerWidth - width - 12, bounds.left + bounds.width / 2 - width / 2)), top: below ? bounds.bottom + 10 : Math.max(12, bounds.top - 10), maxHeight: Math.max(120, Math.min(360, (below ? belowSpace : aboveSpace) - 24)), below, width });
  };
  const hideSpaceInfo = () => {
    hideInfoTimer.current = setTimeout(() => setSpaceInfo(null), 120);
  };
  const selectByArrow = (event, index) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      setSelected(options[index].id);
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const next = (index + (event.key === "ArrowRight" ? 1 : options.length - 1)) % options.length;
      setSelected(options[next].id);
      event.currentTarget.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')[next]?.focus();
    }
  };
  return <div className="spl-ind">
    <div className="spl-ind-options" role="radiogroup" aria-label="업종 후보">
      {options.map((option, index) => <div key={option.id} className={"spl-ind-option" + (selected === option.id ? " on" : "")}>
        <div role="radio" aria-checked={selected === option.id} aria-label={option.name} tabIndex={selected === option.id ? 0 : -1} className="spl-ind-choice" onClick={() => setSelected(option.id)} onKeyDown={(event) => selectByArrow(event, index)}>
          <Icon className="spl-ind-icon" name={VERTICAL_ICONS[option.id]} size={34} />
          <b>{option.name}</b>
        </div>
        <button type="button" className="spl-ind-info" aria-label={option.name + " 공간 정보"} onMouseEnter={(event) => showSpaceInfo(event, option)} onMouseLeave={hideSpaceInfo} onFocus={(event) => showSpaceInfo(event, option)} onBlur={hideSpaceInfo} onClick={(event) => showSpaceInfo(event, option)}>!</button>
      </div>)}
    </div>
    {spaceInfo && createPortal(<div role="tooltip" className={"spl-ind-tooltip" + (spaceInfo.below ? " below" : "")} style={{ left: spaceInfo.left, top: spaceInfo.top, width: spaceInfo.width, maxHeight: spaceInfo.maxHeight }} onMouseEnter={() => clearTimeout(hideInfoTimer.current)} onMouseLeave={hideSpaceInfo}>
      <b>{spaceInfo.name}</b>
      <span>{spaceInfo.spaces}</span>
    </div>, document.body)}
    <div className="spl-ind-actions">
      <div className="spl-ind-picker-anchor">
        <button type="button" className="btn btn-ghost" aria-expanded={picking} aria-controls="spl-pick-list" onClick={() => setPicking((open) => !open)}>다른 업종 고르기</button>
        {picking && <VerticalPicker idx={idx} current={g.id} guess={!guess.current ? g.id : null} onPick={pick} onCancel={() => setPicking(false)} />}
      </div>
      <button type="button" className="btn btn-primary" onClick={() => onConfirm(selected || g.id)}>네, 맞아요</button>
    </div>
  </div>;
}

// ---------- 2. 후보 ----------
const spaceKeyword = (text) => text.replace(/\s/g, '').toLowerCase();

// ---------- 3. 배치 ----------
function CopyMenu({ onCopy, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);
  return <div ref={ref} className="spl-menu" role="menu" onKeyDown={(e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose(true);
    }
  }} onBlur={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) onClose();
  }} onClick={(e) => e.stopPropagation()}>
    <button type="button" role="menuitem" onClick={onCopy}>제품 복사</button>
  </div>;
}
function SpaceCard({ id, from, copyId, peek, drag, setDrag, onCopy }) {
  const x = P[id];
 const r = 'product:' + id;
  const [menu, setMenu] = useState(false);
  const menuButton = useRef(null);
  const closeMenu = (restoreFocus) => {
    setMenu(false);
    if (restoreFocus) menuButton.current?.focus({ preventScroll: true });
  };
  if (!x) return null;
  return <div className={"spl-card" + (drag && drag.pid === id && drag.from === from && drag.copyId === copyId ? " dragging" : "") + (menu ? " menu" : "")} draggable data-ref={r} onDragStart={(e) => {
    e.stopPropagation();
    setMenu(false);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", r);
    peek.hide();
    setDrag({ pid: id, from, copyId });
  }} onDragEnd={() => setDrag(null)} tabIndex={0} role="button" aria-label={x.name + " · 끌어서 다른 공간으로 옮기기 · Enter로 복사 메뉴 열기"} onMouseEnter={(e) => {
    if (!drag) peek.show(r, e.currentTarget);
  }} onMouseLeave={peek.hide} onFocus={(e) => {
    if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) peek.show(r, e.currentTarget, true);
  }} onBlur={(e) => {
    if (e.target === e.currentTarget) peek.hide(e);
  }} onKeyDown={(e) => {
    if (menu && e.key === "Escape") {
      e.stopPropagation();
      setMenu(false);
      return;
    }
    if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      peek.hide();
      setMenu(true);
    }
  }}>
    <Thumb r={r} />
    {from != null && <span className="spl-cname" title={x.name}>{x.name}</span>}
    <button ref={menuButton} type="button" className="spl-mv" draggable={false} onClick={(e) => {
    e.stopPropagation();
    peek.hide();
    setMenu((v) => !v);
  }} aria-label={x.name + " 복사 메뉴"} aria-haspopup="menu" aria-expanded={menu} title="제품 복사">
      <Icon name="dots" size={14} stroke={2.6} />
    </button>
    {menu && <CopyMenu onClose={closeMenu} onCopy={() => {
    closeMenu(true);
    onCopy(id);
  }} />}
  </div>;
}
/** 공간 추가 — 직접 입력하거나 이 업종(과 같은 그룹)의 남은 공간에서 고른다. */
function AddSpace({ options, spaces, onAdd }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const ref = useRef(null);
  useEffect(() => { if (open) ref.current?.querySelector('input')?.focus(); }, [open]);
  const addCustom = () => {
    const name = text.replace(/\s+/g, ' ').trim();
    if (!name) return;
    if (spaces.some((s) => spaceKeyword(s.name) === spaceKeyword(name))) {
      setError('이미 추가한 공간이에요.'); return;
    }
    onAdd({ id: uid('custom-space-'), name, products: [] });
    setText('');
 setError('');
    ref.current?.querySelector('input')?.focus();
};
  return <section ref={ref} className={"spl-space add" + (open ? " open" : "")} aria-label="공간 추가" onKeyDown={(e) => {
    if (open && e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
    }
  }}>
    <button type="button" className="spl-add-btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
      <Icon name={open ? "x" : "plus"} size={14} stroke={2.4} />
      {open ? "닫기" : "공간 추가"}
    </button>
    {open && <>
      <div className="spl-add-custom">
        <label htmlFor="spl-add-name">직접 입력</label>
        <div className="spl-custom-input">
          <input id="spl-add-name" aria-label="추가할 공간 이름" aria-describedby="spl-add-help spl-add-error" value={text} maxLength={80} autoComplete="off" enterKeyHint="done" placeholder="공간 이름" onChange={(e) => {
    setText(e.target.value);
    setError("");
  }} onKeyDown={(e) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
      e.preventDefault();
      addCustom();
    }
  }} />
          <button type="button" className="btn btn-sm" disabled={!text.trim()} onClick={addCustom} aria-label="입력한 공간 추가">
            <Icon name="plus" size={13} />추가</button>
        </div>
        <span id="spl-add-help" className="spl-hint">Enter로 추가한 뒤 제품을 끌어다 놓으세요.</span>
        <span id="spl-add-error" className="spl-custom-error" role="status">{error}</span>
      </div>
      {options.length > 0 && <div className="spl-add-list" role="list" aria-label="추가할 공간">
        {options.map((o) => <button key={o.id} type="button" role="listitem" className="spl-add-opt" onClick={() => {
    setOpen(false);
    onAdd(o);
  }}>
          <b>{o.name}</b>
        </button>)}
      </div>}
    </>}
  </section>;
}
function MappingLoading({ idx, candidate, spaces: currentSpaces }) {
  const custom = new Map((candidate?.customSpaces || []).map((space) => [space.id, space]));
  const spaces = currentSpaces || (candidate?.spaces || []).map((id) => custom.get(id) || idx.spaces.get(id)).filter(Boolean);
  if (!spaces.length) return <div className="spl-board" role="status" aria-label="공간을 고르고 있어요">
    {[0, 1, 2].map((n) => <span key={n} className="spl-space-shim shimmer" aria-hidden="true" />)}
  </div>;
  return <div className="spl-board spl-board-loading" role="status" aria-label="선택한 공간에 제품을 배치하고 있어요">
    {withColors(spaces).map((space) => <section key={space.id} className={"spl-space spl-c" + space.color}>
      <header className="spl-space-h"><i className="spl-dot" aria-hidden="true" /><b>{space.name}</b></header>
      <div className="spl-cards">
        <span className="spl-item-shim shimmer" aria-hidden="true" />
        <span className="spl-item-shim shimmer" aria-hidden="true" />
      </div>
    </section>)}
  </div>;
}
function MappingStep({ idx, p, st, busy, err, onRetry, onMove, onCopy, onRemove, onAdd, peek, saveButton }) {
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(undefined);
  const unplaced = useRef(null);
  const scrollMotion = useRef({ frame: 0, speed: 0 });
  useEffect(() => () => cancelAnimationFrame(scrollMotion.current.frame), []);
  if (err) return <ErrorBox text={err} onRetry={onRetry} />;
  if (busy || !st.spaces) return <MappingLoading idx={idx} candidate={st.cand} spaces={st.spaces} />;
  const linked = p.ctx.products.filter((id) => P[id]);
  const has = new Set(linked);
  const spaces = withColors(st.spaces).map((s) => ({ ...s, products: s.products.filter((id) => has.has(id)) }));
  const placed = new Set(spaces.flatMap((s) => s.products));
  const rest = linked.filter((id) => !placed.has(id));
  const copies = (st.copies || []).filter((copy2) => has.has(copy2.pid));
  const dss = linkedDss(p);
  const chosen = new Set(spaces.map((s) => s.id));
  const options = spacePool(idx, st.vertical).filter((s) => !chosen.has(s.id)).map((s) => {
    const f = spaceFit(s, dss);
    return { ...s, n: f.products.length + f.solutions.length };
  }).sort((a, b) => (b.n ? 1 : 0) - (a.n ? 1 : 0) || (a.aux ? 1 : 0) - (b.aux ? 1 : 0) || b.n - a.n);
  const copy = (id) => {
    onCopy(id);
    if (unplaced.current) unplaced.current.scrollTop = 0;
  };
  const stopRoomScroll = () => {
    cancelAnimationFrame(scrollMotion.current.frame);
    scrollMotion.current.frame = 0;
  };
  const scrollRoomsAtEdge = (e) => {
    if (!drag) return;
    const pane = e.currentTarget;
    const { top, bottom, height } = pane.getBoundingClientRect();
    const edge = Math.min(44, height / 3);
    const motion = scrollMotion.current;
    if (e.clientY < top + edge) motion.speed = -8;
    else if (e.clientY > bottom - edge) motion.speed = 8;
    else {
      stopRoomScroll();
      return;
    }
    if (motion.frame) return;
    const scroll = () => {
      const before = pane.scrollTop;
      pane.scrollTop += motion.speed;
      motion.frame = pane.isConnected && pane.scrollTop !== before ? requestAnimationFrame(scroll) : 0;
    };
    motion.frame = requestAnimationFrame(scroll);
  };
  const endDrag = () => {
    stopRoomScroll();
    setDrag(null);
    setOver(void 0);
  };
  const canDrop = (id) => {
    if (!drag || !drag.copyId) return !!drag;
    const target = spaces.find((space) => space.id === id);
    return !!target && !target.products.includes(drag.pid);
  };
  const zone = (key) => ({ onDragOver: (e) => {
    if (!canDrop(key)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (over !== key) setOver(key);
  }, onDragLeave: (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOver(void 0);
  }, onDrop: (e) => {
    e.preventDefault();
    if (canDrop(key)) onMove(drag, key);
    endDrag();
  } });
  const card = (id, from, copyId) => <SpaceCard key={copyId || id} id={id} from={from} copyId={copyId} peek={peek} drag={drag} setDrag={(item) => item ? setDrag(item) : endDrag()} onCopy={copy} />;
  const removable = spaces.length > MIN_SPACES;
  return <div className="spl-placement">
    <div className="spl-space-scroll" onDragOver={scrollRoomsAtEdge} onDragLeave={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) stopRoomScroll();
  }}>
      <div className={"spl-board" + (drag ? " dragging" : "")}>
        {spaces.map((s) => <section key={s.id} className={"spl-space spl-c" + s.color + (drag && over === s.id ? " over" : "")} data-space={s.id} aria-label={s.name} {...zone(s.id)}>
          <header className="spl-space-h">
            <i className="spl-dot" aria-hidden="true" />
            <b title={s.name}>{s.name}</b>
            <DeleteButton className="spl-space-x" disabled={!removable} aria-label={s.name + " 공간 삭제"} title={removable ? "공간 삭제" : "공간은 하나 이상 있어야 해요"} confirmation={{ title: "공간을 삭제할까요?", message: `‘${s.name}’ 공간을 삭제합니다. 이 공간에만 배치된 제품은 미배치로 옮겨집니다.` }} onClick={() => {
    peek.hide();
    onRemove(s.id);
  }}>
              <Icon name="x" size={11} stroke={3} />
            </DeleteButton>
          </header>
          <div className="spl-cards">
            {s.products.map((id) => card(id, s.id))}
            {!s.products.length && <span className="spl-drop">여기로 끌어다 놓으세요</span>}
          </div>
        </section>)}
        <AddSpace options={options} spaces={spaces} onAdd={onAdd} />
      </div>
    </div>
    <footer className="bp-f spl-bottom-bar">
      <section className={"spl-unplaced" + (drag && over === null ? " over" : "")} data-space="" aria-label="미배치" {...zone(null)}>
        <header className="spl-space-h"><i className="spl-dot" aria-hidden="true" /><b>미배치</b></header>
        <div ref={unplaced} className="spl-unplaced-items">
          {copies.map(({ id, pid }) => card(pid, null, id))}
          {rest.map((id) => card(id, null))}
          {!rest.length && !copies.length && <span className="spl-drop">모든 제품을 배치했어요</span>}
        </div>
      </section>
      {saveButton}
    </footer>
  </div>;
}

// ---------- 조감도 질문 ----------
/** 저장한 뒤 묻는다 — 만들기: 3D 조감도를 바로 만든다 · 저장만: 닫는다(Esc도 저장만). fresh: 지금 구성으로 만든 조감도가 이미 있다. */
function AskBirdseye({ nSpaces, fresh, onLater, onMake }) {
  const ref = useRef(null);
  useEffect(() => { ref.current && ref.current.querySelector('.btn-primary') && ref.current.querySelector('.btn-primary').focus(); }, []);
  return <div className="spl-ask" onKeyDown={(e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onLater();
    }
  }}>
    <div ref={ref} className="spl-ask-card" role="alertdialog" aria-modal="true" aria-labelledby="spl-ask-h" aria-describedby="spl-ask-d">
      <span className="spl-ask-ic" aria-hidden="true"><Icon name="cube" size={22} /></span>
      <h3 id="spl-ask-h">{fresh ? "3D 조감도를 다시 만들까요?" : "3D 조감도를 만들까요?"}</h3>
      <p id="spl-ask-d">공간 {nSpaces}개의 구성을 저장했어요. 이 구성으로 3D 조감도를 {fresh ? "다시 " : "바로 "}만들 수 있어요{fresh ? "(지금 구성으로 만든 조감도가 이미 있어요)" : ""}. 만든 조감도는 Storyboard의 조감도 레이아웃에 자동으로 들어가요.</p>
      <div className="spl-row">
        <button type="button" className="btn" onClick={onLater}>저장만 하기</button>
        <button type="button" className="btn btn-primary" onClick={onMake}><Icon name="cube" size={15} />조감도 만들기</button>
      </div>
    </div>
  </div>;
}

export function SpacePlanPopup({ p, onClose, onBirdseye }) {
  const pRef = useRef(p);
 pRef.current = p;
  const [idx, setIdx] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [initialDraft] = useState(() => initial(p));
  const draft = useSyncExternalStore(subscribeSpaceDraft, () => getSpaceDraft(p.id));
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState(null); // { kind, text }
  const [ask, setAsk] = useState(null); // saved placement shown behind the 3D confirmation
  const st = ask || draft || initialDraft;
  const setSt = (change) => setSpaceDraft(p.id, change(getSpaceDraft(p.id) || initialDraft));
  const industry = currentIndustryInference(p);
  const ranked = industry?.result?.candidates || [];
  const currentVertical = proposalVertical(p);
  const industryBusy = st.step === "industry" && (industry?.status === "pending" || !industry && !currentVertical);
  const guess = currentVertical && { id: currentVertical, reason: ranked.find((row) => row.id === currentVertical)?.reason, alternatives: ranked.filter((row) => row.id !== currentVertical), current: !!p.industrySelection || ranked[0]?.id !== currentVertical };
  const ensureIndustry = () => ensureIndustryInference(p.id, { retry: true });
  const ctrl = useRef(null);
  const peek = useDetailPeek(p);
  useEffect(() => { if (!getSpaceDraft(p.id)) setSpaceDraft(p.id, initialDraft); }, [p.id, initialDraft]);
  useEffect(() => {
    setSpaceBusy(p.id, !!busy || industryBusy);
    return () => setSpaceBusy(p.id, false);
  }, [p.id, busy, industryBusy]);
  useEffect(() => {
    if (st.step === "industry" && !industry && !currentVertical) void ensureIndustryInference(p.id);
  }, [p.id, st.step, industry, currentVertical]);
  useEffect(() => {
    let alive = true;
    loadSpaceData().then((x) => { if (alive) setIdx(x); }, (e) => { if (alive) setLoadErr(e.message || '공간 자료를 불러오지 못했어요.'); });
    return () => { alive = false; ctrl.current && ctrl.current.abort(); };
  }, []);
  useEffect(() => {
    if (idx && st.vertical && !idx.byId.has(st.vertical)) setSt(() => ({ step: "industry", vertical: null, cands: null, cand: null, spaces: null }));
  }, [idx]);
  const run = async (kind, call, onOk) => {
    if (ctrl.current) ctrl.current.abort();
    const c = new AbortController(); ctrl.current = c;
    setBusy(kind); setErr(null);
    const r = await call(c.signal);
    if (c.signal.aborted) return;
    setBusy('');
    if (r.ok) onOk(r); else setErr({ kind, text: spaceErrorText(r), summary: /^summary_/.test(r.err || '') });
  };
  // 요약 실패로 멈춘 단계를 다시 시도하면 요약부터 다시 만든다(services/space-plan.js prepared)
  const retry = (kind) => !!err && err.kind === kind && !!err.summary;
  // 후보는 지금 연결된 제품 · 솔루션으로 만든다 — 연결이 바뀌면 후보를 다시 만든다
  const dssSig = p.ctx.products.join(',') + '|' + p.ctx.solutions.join(',');
  const to = (step, patch = {}) => { if (ctrl.current) ctrl.current.abort(); setBusy(''); setErr(null); setSt((s) => ({ ...s, ...patch, step })); };
  const openExpanded = (verticalId) => {
    if (!idx || !verticalId) return;
    setSt((s) => ({ ...s, step: "mapping", vertical: verticalId, cands: null, cand: null, spaces: null, candSig: null, copies: [] }));
    return run("candidates", (signal) => inferCandidates(pRef.current, idx, verticalId, { signal, retry: retry("candidates") }), (r) => {
      const candidate = r.candidates.find((item) => /확장/.test(item.title)) || [...r.candidates].sort((a, b) => b.spaces.length - a.spaces.length)[0];
      if (!candidate) {
        setErr({ kind: "candidates", text: "확장 공간 구성을 만들지 못했어요." });
        return;
      }
      setSt((s) => ({ ...s, step: "mapping", vertical: verticalId, cands: r.candidates, candNote: r.note, candSig: dssSig, cand: candidate, spaces: null }));
    });
  };
  // 배치: 처음에는 고른 후보의 공간, 그 뒤(공간을 빼거나 더한 뒤 '다시 배치')에는 지금 공간에 — 공간의 색은 그대로 둔다
  const mapping = () => {
    const now = st.spaces;
    const cand = now ? { ...st.cand, spaces: now.map((x) => x.id), customSpaces: now.filter((x) => x.id.startsWith('custom-space-')).map((x) => ({ id: x.id, name: x.name, products: [] })) } : st.cand;
    const color = new Map((now || []).map((x) => [x.id, x.color]));
    const again = retry('mapping');
    return run('mapping', (signal) => inferMapping(pRef.current, idx, st.vertical, cand, { signal, retry: again }), (r) => setSt((s) => ({ ...s, spaces: withColors(r.spaces.map((x) => (color.has(x.id) ? { ...x, color: color.get(x.id) } : x))) })));
  };
  useEffect(() => {
    if (st.step !== "candidates") return;
    setSt((s) => ({ ...s, step: "mapping", cands: null, cand: null, candSig: null, spaces: null }));
  }, [st.step]);
  useEffect(() => {
    if (!idx || st.step !== "mapping" || busy || err) return;
    if (!st.cand || st.candSig != null && st.candSig !== dssSig) openExpanded(st.vertical || currentVertical);
    else if (!st.spaces) mapping();
  }, [idx, st.step, !!st.cand, !!st.spaces, st.candSig, busy, err, dssSig]);
  const confirmVertical = (id) => {
    const vertical2 = idx.byId.get(id);
    if (vertical2 && (id !== currentVertical || p.ind !== vertical2.group) && !selectProposalIndustry(p.id, vertical2)) return;
    if (st.vertical === id && st.cand && (st.candSig == null || st.candSig === dssSig)) to("mapping");
    else void openExpanded(id);
  };
  const showIndustry = () => {
    if (st.step !== "industry") to("industry");
  };
  const showMapping = () => {
    if (busy) return;
    const verticalId = st.vertical || currentVertical;
    if (!verticalId) return;
    if (st.step !== "mapping" && st.cand) {
      to("mapping");
      return;
    }
    if (!st.cand) {
      void openExpanded(verticalId);
      return;
    }
    if (err?.kind === "mapping") {
      mapping();
      return;
    }
    if (err?.kind === "candidates") {
      void openExpanded(verticalId);
      return;
    }
    if (!st.spaces) mapping();
  };
  const retryMapping = () => st.cand ? mapping() : openExpanded(st.vertical || currentVertical);
  const onCopy = (pid) => setSt((s) => ({ ...s, copies: [{ id: uid("space-copy-"), pid }, ...s.copies || []] }));
  const onMove = ({ pid, from, copyId }, toId) => setSt((s) => {
    if (!s.spaces) return s;
    if (!copyId) return { ...s, spaces: moveProduct(s.spaces, pid, from, toId) };
    const target = s.spaces.find((space) => space.id === toId);
    if (!target || target.products.includes(pid) || !s.copies?.some((copy) => copy.id === copyId)) return s;
    const originalWasPlaced = s.spaces.some((space) => space.products.includes(pid));
    const copies = originalWasPlaced ? s.copies.filter((copy) => copy.id !== copyId) : s.copies;
    return { ...s, spaces: copyProduct(s.spaces, pid, toId), copies };
  });
  const onRemove = (id) => {
    const draft2 = getSpaceDraft(p.id);
    const at = draft2?.spaces?.findIndex((space) => space.id === id) ?? -1;
    if (at < 0) return;
    const spaces = removeSpace(draft2.spaces, id);
    if (spaces === draft2.spaces) return;
    const removed = draft2.spaces[at];
    setSpaceDraft(p.id, { ...draft2, spaces });
    const back = () => {
      const current = getSpaceDraft(p.id);
      if (!current?.spaces || current.vertical !== draft2.vertical || current.spaces.some((space) => space.id === id)) return;
      const restored = [...current.spaces];
      restored.splice(at, 0, removed);
      setSpaceDraft(p.id, { ...current, spaces: withColors(restored) });
    };
    toast(removed.name + " 공간을 삭제했어요", "", { actionLabel: "되돌리기", onAction: back });
};
  const onAdd = (space) => setSt((s) => ({ ...s, spaces: addSpace(s.spaces, newSpace(pRef.current, space, s.spaces)) }));
  const linked = new Set(p.ctx.products);
  const nPlaced = st.spaces ? new Set(st.spaces.flatMap((s) => s.products.filter((id) => linked.has(id)))).size : 0;
  const vertical = idx && st.vertical && idx.byId.get(st.vertical);
  // 저장 → 바로 저장하고 조감도를 만들지 묻는다
  const save = () => {
    if (!savePlan(p.id, { vertical, candidate: st.cand || {}, spaces: withColors(st.spaces) })) { toast('공간 구성을 저장하지 못했어요', 'warn'); return; }
    setAsk(st); setSpaceDraft(p.id, null);
    peek.hide();
  };
  const later = () => { toast('공간 구성을 저장했어요 · 매칭 카드의 제품이 공간별로 묶였어요'); onClose(); };
  const make = () => { onBirdseye(); };
  const be = ask ? birdseyeOf(p) : null;
  const placementReady = !!(idx && !loadErr && !busy && !err && st.spaces);
  const saveButton = <button type="button" className="btn btn-primary spl-save" disabled={!placementReady || !nPlaced} onClick={save} title={!nPlaced ? "제품을 한 개 이상 공간에 배치해 주세요" : "저장하고 3D 조감도를 만들지 정해요"}>
    <Icon name="check" size={15} />저장</button>;
  return <BubblePopup cls="spl" anchor="#dss-space" beside=".match-node .match-card" fill maxHeight={688} icon={<Icon name="map" size={17} />} title="공간 구성" onClose={() => {
    peek.hide();
    onClose();
  }} onEsc={ask ? later : void 0} bodyClass="spl-body" headerActions={<div className="spl-process">
      {STEPS.map(([key, label], index) => <React.Fragment key={key}>
        {index > 0 && <span className="spl-process-arrow" aria-hidden="true">›</span>}
        <button type="button" className={"spl-process-btn" + (st.step === key ? " on" : "")} aria-current={st.step === key ? "step" : void 0} disabled={key === "mapping" && (!idx || !st.vertical && !currentVertical)} onClick={key === "industry" ? showIndustry : showMapping}>
          {label}
        </button>
      </React.Fragment>)}
    </div>} footer={st.step === "mapping" && !placementReady ? <><span className="sp" />{saveButton}</> : null}>
    {loadErr ? <ErrorBox text={loadErr} /> : !idx ? <Loading text="업종 · 공간 자료를 불러오고 있어요" /> : st.step === "industry" ? <IndustryStep idx={idx} guess={guess} busy={industryBusy} err={industry?.error} onRetry={ensureIndustry} onConfirm={confirmVertical} /> : <MappingStep idx={idx} p={p} st={st} busy={busy} err={err?.text || ""} onRetry={retryMapping} onMove={onMove} onCopy={onCopy} onRemove={onRemove} onAdd={onAdd} peek={peek} saveButton={saveButton} />}
    {ask && <AskBirdseye nSpaces={st.spaces.length} fresh={!!be && be.status === "done" && !be.stale && !be.foreign} onLater={later} onMake={make} />}
    {peek.node}
  </BubblePopup>;
}
