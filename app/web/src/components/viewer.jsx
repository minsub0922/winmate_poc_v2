import { getDownloads as runtimeDownloads } from '../platform/runtime.js';
import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { update, loadUi, saveUi } from '../repositories/proposals.js';
import { Icon, Modal, toast, partHue } from './common.jsx';
import { classifyPart } from '../domain/proposals/parts.js';
import { L, deckOrder, isCoverSheet } from '../services/catalog.js';
import { Slide } from '../domain/slides/Slide.jsx';
import { exportDeck, trackExportImages } from "../services/pptx-export.js";
import { initialProposalFont, PROPOSAL_FONTS } from "../domain/slides/proposal-fonts.js";
import { FavButton } from './fav.jsx';
import { ContextSlide } from './context-slide.jsx';
import { contextPending, briefRunning, briefWaiting, sheetShowsSample } from '../domain/slides/context-policy.js';
import { SampleRibbon } from './sample-ribbon.jsx';

/** Deck pages in order (표지 first — data.js deckOrder), numbered from 1 */
export function flatSlides(p) {
  return deckOrder(p).map((z, i) => ({ ...z, n: i + 1 }));
}

/** Thumbnail groups: 표지 first (the Storyboard does not show it — this panel is where it lives), then one group per part. */
function stripGroups(list) {
  const out = [];
  for (const z of list) {
    const cov = isCoverSheet(z.x.f) || !!z.s.deck; // the hidden 표지 part (its 목차 · 간지 from an old ‘표지’ part included)
    const k = cov ? 'cover' : z.s.id;
    const g = out[out.length - 1];
    if (g && g.k === k) g.items.push(z);
    else out.push({ k, label: cov ? '표지' : z.s.name, type: cov ? 'cover' : z.s.type || classifyPart(z.s.name), items: [z] });
  }
  return out;
}

/** Right-docked viewer: one big slide + thumbnails grouped by part (표지 first).
 *  readOnly: 샘플 버티컬 시나리오 상세 보기의 ‘전체 PPT 보기’ — 같은 패널을 보기만(로딩 배지 · PPTX 내보내기 없음, 큰 장을 누르면 onEdit = 크게 보기, Esc로 닫힘). */
export function Viewer({ p, cur, setCur, onClose, onEdit, onExport, readOnly = false }) {
  const list = flatSlides(p);
  const i = Math.max(0, list.findIndex((z) => z.x.uid === cur));
  const it = list[i];
  const strip = useRef(null);
  const ref = useRef(null);
  useEffect(() => { if (!it && list.length) setCur(list[0].x.uid); }, [it, list.length]);
  useEffect(() => {
    const el = strip.current && strip.current.querySelector('[aria-current="true"]');
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [cur]);
  const go = (d) => { const z = list[i + d]; if (z) setCur(z.x.uid); };
  const onKey = (e) => {
    if (e.target.closest('input,textarea,[contenteditable="true"]')) return;
    if (readOnly && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return; } // inside a modal: Esc folds the panel, not the modal
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(-1); }
  };
  const isCov = !!it && (isCoverSheet(it.x.f) || !!it.s.deck);
  const type = it ? (isCov ? 'cover' : it.s.type || classifyPart(it.s.name)) : null;
  const [vw, setVw] = useState(() => loadUi().vw2 || null);
  const mainRef = useRef(null);
  const [box, setBox] = useState({ w: 560, h: 500 });
  useLayoutEffect(() => {
    const el = mainRef.current; if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [!!it]);
  const sw = Math.max(240, Math.floor(Math.min(box.w - 32, (box.h - 32 - 96) * 16 / 9)));
  const drag = (e) => {
    e.preventDefault();
    const host = ref.current && ref.current.parentElement; if (!host) return;
    const hr = host.getBoundingClientRect();
    const mv = (ev) => { const w = Math.round(Math.max(420, Math.min(hr.width - 280, hr.right - ev.clientX))); setVw(w); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); setVw((w) => { saveUi({ ...loadUi(), vw2: w }); return w; }); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  const l = it ? L[it.x.f] : null;
  return <aside className={"viewer" + (readOnly ? " ro" : "")} aria-label={readOnly ? "전체 PPT 보기" : "레이아웃 전체 보기"} tabIndex={-1} ref={ref} onKeyDown={onKey} style={vw ? { "--vw": vw + "px" } : void 0}>
    <div className="vresize" onPointerDown={drag} title="끌어서 너비 조절" aria-hidden="true" />
    <div className="vhead">
      <Icon name="layers" size={17} />
      <h3>{readOnly ? "전체 PPT" : "레이아웃 전체"}</h3>
      <span className="cnt">{list.length ? i + 1 + " / " + list.length : "0"}장</span>
      <span style={{ flex: 1 }} />
      {onExport && <button className="btn btn-primary btn-sm" disabled={!list.length} onClick={onExport}>
        <Icon name="download" size={14} />PPTX 내보내기</button>}
      <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose} aria-label={readOnly ? "전체 PPT 닫기" : "보기 접기"} title={readOnly ? "닫기" : "접기"}>
        <Icon name="panelOff" size={16} />
      </button>
    </div>
    {it ? <div className="vmain" ref={mainRef}>
      <div className="vcenter">
        <div className={"vinfo " + partHue(type)}>
          <span className="pt">{isCov ? "표지" : it.s.name}</span>
          <span className="nm">{l.name}</span>
          {!readOnly && contextPending(it.x) && <span className="stbadge">고객 맥락 검토 중</span>}
          {!readOnly && (briefRunning(it.x) || briefWaiting(it.x)) && <span className="stbadge">{briefRunning(it.x) ? "넣을 내용 추론 중" : "넣을 내용 확인 필요"}</span>}
          {readOnly && <FavButton f={it.x.f} ov={it.x.ov} from={"샘플 버티컬 시나리오 · " + (p.title || "")} label />}
        </div>
        <div className="vslide" role="button" tabIndex={0} onClick={() => onEdit(it.s.id, it.x.uid)} onKeyDown={(e) => {
    if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onEdit(it.s.id, it.x.uid);
    }
  }} aria-label={it.n + "쪽 " + l.name + (readOnly ? " 크게 보기" : " 상세 열기")}>
          {readOnly ? <Slide f={it.x.f} ov={it.x.ov} pageNo={it.n} width={sw} /> : <ContextSlide p={p} x={it.x} pageNo={it.n} width={sw} />}
          {!readOnly && sheetShowsSample(it.x) && <SampleRibbon />}
          {!readOnly && <FavButton f={it.x.f} ov={it.x.ov} from={"제안서 · " + (p.title || "")} />}
        </div>
        <div className="vnav">
          <button className="btn btn-sm btn-icon" disabled={i === 0} onClick={() => go(-1)} aria-label="이전 장">
            <Icon name="chevL" size={15} />
          </button>
          <span className="num" style={{ fontSize: "var(--text-12-5px)", fontWeight: "var(--weight-700)", minWidth: 54, textAlign: "center" }}>
            {it.n}쪽</span>
          <button className="btn btn-sm btn-icon" disabled={i === list.length - 1} onClick={() => go(1)} aria-label="다음 장">
            <Icon name="chev" size={15} />
          </button>
        </div>
      </div>
    </div> : <div className="vempty"><div><Icon name="layers" size={30} /><p style={{ margin: "8px 0 0" }}>아직 넣은 레이아웃이 없어요.</p></div></div>}
    {list.length > 0 && <div className="vstrip" ref={strip} aria-label="썸네일">
      {stripGroups(list).map((g) => <div key={g.k} className={"vgroup " + partHue(g.type) + (g.k === "cover" ? " is-cover" : "")}>
        <span className="gl"><i />{g.label}</span>
        <div className="row">
          {g.items.map(({ x, n }) => <button key={x.uid} className="vthumb" aria-current={x.uid === cur} onClick={() => setCur(x.uid)} aria-label={n + "쪽 " + L[x.f].name}>
            {readOnly ? <Slide f={x.f} ov={x.ov} width={128} lazy pageNo={n} /> : <ContextSlide p={p} x={x} width={128} lazy pageNo={n} />}
            <span className="no">{n}</span>
          </button>)}
        </div>
      </div>)}
    </div>}
  </aside>;
}

export const getDownloads = runtimeDownloads;
export const DL_ERR = {
  declined: '저장을 취소했어요.', rate_limited: '저장 창이 이미 열려 있어요. 잠시 뒤 다시 눌러 주세요.', too_large: '파일이 너무 커요. 이미지가 많은 장을 줄여 보세요.',
  extension_not_enabled: '이 화면에서는 PPTX 저장을 쓸 수 없어요.', login_required: '로그인 후 파일을 받을 수 있어요.',
};
export const safeName = (s) => String(s || "WinMate 제안서").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

export function ExportModal({ p, onClose, preparing = false }) {
  const list = flatSlides(p);
  const [font, setFont] = useState(initialProposalFont);
  const [name, setName] = useState(safeName(p.title));
  const [st, setSt] = useState(null); // {n, total} | {blob} | {err}
  const chosen = list;
  const startExport = async () => {
    const slides = chosen;
    if (!slides.length) return;
    setSt({ n: 0, total: slides.length });
    try {
      const images = trackExportImages(p.id || "");
      const blob = await exportDeck(slides.map((z) => ({ f: z.x.f, ov: z.x.ov, part: z.s.name, ev: z.x.ev, research: z.x.research })), { title: p.title, font, onEmbeddedImage: images.capture, onProgress: (n, total) => setSt({ n, total }) });
      await save(blob, images);
    } catch (e) {
      console.error(e);
      setSt({ err: "만드는 중 문제가 생겼어요: " + (e && e.message ? e.message : e) });
    }
  };
  const run = () => {
    void startExport();
};
  const save = async (blob, images) => {
    setSt({ saving: true });
    const filename = safeName(name) + '.pptx';
    const dl = await getDownloads();
    if (dl) {
      try {
        await dl.save({ filename, data: blob, sharedStoryboard: p._share });
        await images.commit().catch((error) => console.error(error));
        if (!p._share || p._share.canEdit) update(p.id, (d) => {
          d.exportedAt = Date.now();
        });
        toast(filename + " 저장했어요");
        onClose();
      } catch (e) {
        const code = e && e.code || "unavailable";
        setSt({ blob, images, err: DL_ERR[code] || "이 화면에서는 파일을 저장할 수 없어요." });
      }
      return;
    }
    setSt({ blob, images, err: "이 화면에서는 파일을 저장할 수 없어요." });
};
  const busy = st && (st.total != null || st.saving);
  return <>
    <Modal size="narrow" onClose={busy ? () => {
  } : onClose} title="PPTX 내보내기" sub="편집 가능한 PowerPoint 파일로 만들어요. 글자는 텍스트 상자, 도형은 도형, 아이콘은 이미지로 들어가요." footer={<>
        <span className="note num">{chosen.length}장 · 16:9</span>
        <span className="sp" />
        <button className="btn" disabled={busy} onClick={onClose}>닫기</button>
        {st && st.blob && st.err ? <button className="btn btn-primary" onClick={() => save(st.blob, st.images)}><Icon name="download" size={15} />다시 저장</button> : <button className="btn btn-primary" disabled={!chosen.length || busy || preparing} onClick={run}>
          {busy ? <span className="spin" /> : <Icon name="download" size={15} />}
          {busy ? "만드는 중…" : "PPTX 만들기"}
        </button>}
      </>}>
      <div className="field ex-filename">
        <label htmlFor="ex-name">파일 이름</label>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-6px)" }}>
          <input id="ex-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          <span className="faint num">.pptx</span>
        </div>
      </div>
      <div className="field">
        <span className="lbl">글꼴</span>
        <div className="opt-row">
          {PROPOSAL_FONTS.map(([k, l]) => <label key={k} className="radio"><input type="radio" name="ex-font" checked={font === k} onChange={() => setFont(k)} />{l}</label>)}
        </div>
      </div>
      {st?.total != null && <div className="field" aria-live="polite">
        <div className="progress"><i style={{ width: Math.round(st.n / Math.max(1, st.total) * 100) + "%" }} /></div>
        <span className="faint num" style={{ fontSize: "var(--text-12px)" }}>{st.n} / {st.total}장 변환</span>
      </div>}
      {st && st.err && <div className="hint" style={{ color: "var(--warn)" }}><Icon name="alert" size={14} />{st.err}</div>}
    </Modal>
  </>;
}
