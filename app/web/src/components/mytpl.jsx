import { appendLayoutForeground, storeEditedLayout } from "../domain/slides/edited-layout.js";
import { LayoutOmissionBorders } from "../domain/slides/layout-omissions.jsx";
import { resetBirdseyeCenterStyles } from "../domain/spatial/birdseye-sheet.js";
import { requireDownload, requireLogin } from '../api/session.js';
import { createPortal } from "react-dom";
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { DeleteButton,confirmDelete,Icon, Modal, toast, partHue } from './common.jsx';
import { EditorHelp } from './editor-help.jsx';
import { PARTS } from "../domain/proposals/parts.js";
import { L, renderLayout, unregisterLayout } from "../services/catalog.js";
import { FitSlide, Slide, SPATIAL_SLOTS, applyOverrides, guardEmbeddedBackground, loadFixedSolutionPhotos } from "../domain/slides/Slide.jsx";
import { FavButton } from './fav.jsx';
import { SheetView } from './sheetview.jsx';
import { saveBlob, safeName } from './tplkit.jsx';
import { exportPptx } from '../domain/slides/export-pptx.js';
import { myMeta, deleteTemplates, updateMeta, tokenize, storeImage, imgUrl, measure, myPersistent, myAccountStorage, previewRegister, rawHtml, loadMy } from "../repositories/templates.js";
import { useWorkContext } from '../services/customer-voice-context.js';
import { ImagePicker } from './imagepick.jsx';
import { putImage, resolveImg, useStore } from "../repositories/proposals.js";
import { hydrateFill } from '../services/fill.js';
import { bgUrl, loadBg } from '../services/packs.js';
import { BackgroundPicker } from './backgroundpick.jsx';
import { BACKGROUND_SIZE, imageMeetsResolution, layoutImageSize, LOW_IMAGE_RESOLUTION, measurePhoto } from "../services/image-resolution.js";
import { backgroundState, clearLayoutBackground, setLayoutBackground, setBackgroundEffects } from '../services/layout-background.js';
import { BackgroundEffects } from './background-effects.jsx';
import { LayoutPromptAgent } from './layout-prompt.jsx';
import { reflowProducts } from '../services/layout-reflow.js';
import { visibleRepeatCards } from '../services/layout-repeat.js';
import { createBackgroundPreviewSession, disposeBackgroundPreviews, renderBackgroundPreview } from '../services/background-effects.js';
import { inferIndustry } from '../services/search.js';
import { fetchResource } from '../api/client.js';
import { LOGO_SLOT, SAMSUNG_BLUE, sizeLogo } from "../domain/slides/samsung-lettermark.js";
import { markEditedLogoText, plainLogoText } from "../domain/templates/layout_logos.js";
import { alignDrag, alignmentTargets, rasterControl, toggleRaster } from "../agents/pptxMigration/editor.js";
import { captureSlideSchema, projectSlideSchema } from "../schema/slideSchema.js";
import { readRuns, writeRuns } from "../utils/richTextCodec.js";
import { getMyImportPages, myImportImage, removeMyImport, saveMyImport, isMyTemplateFile, MY_TEMPLATE_ACCEPT, UNSUPPORTED_TEMPLATE_FORMAT } from "../services/my-template-imports.js";

/* =========================================================
   My 템플릿 — the person's own templates on a dedicated sidebar page
   MyUpload   PPTX → Winmate templates (ImportDialog: convert · review · save)
   MySections the list, one group per uploaded file (+ one for edited layouts)
   MyDetail   a My template: name · part type · source, 고치기 · 지우기 · PPTX
   LayoutEditor  edit any layout (a library layout → '수정하기', or a My template) and save it as a My template
   ========================================================= */

const PART_OPTS = [['', '미분류'], ...Object.entries(PARTS).map(([k, v]) => [k, v.label])];
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const fmtDate = (t) => { if (!t) return ''; const d = new Date(t); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
const sourceFormat = (kind) => kind === "pdf" ? "PDF" : kind === "pptx" ? "PPTX" : "";
export function srcLabel(l) {
  if (!l?.my) return "";
  const { kind, file, page, from } = l.my;
  const format = sourceFormat(kind);
  if (format) return (file || format) + (page ? " · " + page + "쪽" : "");
  return L[from] ? "‘" + L[from].name + "’을 고쳐 만듦" : "레이아웃을 고쳐 만듦";
}

/** PPTX drop zone (first thing in My) */
export function MyUpload({ onFile, onBrowse, empty }) {
  const [over, setOver] = useState(false);
  const ref = useRef(null);
  const take = (files) => {
    const dropped = Array.from(files || []);
    if (dropped.some((file2) => !isMyTemplateFile(file2))) toast(UNSUPPORTED_TEMPLATE_FORMAT, "warn");
    const file = dropped.find(isMyTemplateFile);
    if (file) onFile(file);
};
  return <div className="my-up">
    <div className={"my-drop" + (over ? " over" : "") + (empty ? " big" : "")} onDragOver={(e) => {
    e.preventDefault();
    setOver(true);
  }} onDragLeave={() => setOver(false)} onDrop={(e) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files);
  }}>
      <span className="my-drop-ic" aria-hidden="true"><Icon name="upload" size={22} /></span>
      <div className="my-drop-t"><b>PPTX를 올려 내 템플릿 만들기</b><span>PPTX(.pptx) 파일만 지원해요. 업로드한 장은 편집 가능한 WinMate 레이아웃으로 변환해요.</span></div>
      <button type="button" className="btn btn-primary my-pick" onClick={() => {
    if (requireLogin()) ref.current?.click();
  }}>
        <Icon name="file" size={15} />파일 고르기</button>
      <input ref={ref} type="file" accept={MY_TEMPLATE_ACCEPT} hidden data-my-file onChange={(e) => {
    take(e.target.files);
    e.target.value = "";
  }} />
    </div>
    <div className="my-or">
      <Icon name="edit" size={14} />
      <span>기존 레이아웃으로 만들기 — 레이아웃을 열고 <b>‘수정하기’</b>를 누르세요.</span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onBrowse}>레이아웃 고르러 가기<Icon name="arrowR" size={13} /></button>
    </div>
    {!myPersistent() && <p className="hint" style={{ color: "var(--warn)" }}><Icon name="alert" size={14} />이 브라우저에서는 저장 공간을 쓸 수 없어, 이번 방문 동안만 남아요.</p>}
  </div>;
}

/** the My list: one group per uploaded file (newest first) + edited layouts */
export function myGroups(list) {
  const m = new Map();
  for (const l of list) {
    const format = sourceFormat(l.my.kind);
    const k = format ? "b:" + (l.my.batch || l.my.file) : "edit";
    if (!m.has(k)) m.set(k, { key: k, edit: k === "edit", format, file: l.my.file, at: 0, items: [] });
    const g = m.get(k);
    g.items.push(l);
    g.at = Math.max(g.at, l.my.at || 0);
  }
  const gs = [...m.values()].sort((a, b) => b.at - a.at);
  for (const g of gs) g.items.sort((a, b) => g.edit ? (b.my.up || 0) - (a.my.up || 0) : (a.my.page || 0) - (b.my.page || 0));
  return gs;
}
export function MySections({ groups, cols, card, onDeleteGroup }) {
  return <div className="tl-sections my-secs">
    {groups.map((g) => <section key={g.key} className="tl-grp h-blue my-grp" aria-label={g.edit ? "고쳐 만든 레이아웃" : g.file}>
      <div className="tl-grp-h">
        <i className="dot" />
        <h2>{g.edit ? "고쳐 만든 레이아웃" : g.file}</h2>
        <span className="num">{g.items.length}</span>
        <span className="sp" />
        {!g.edit && <DeleteButton className="btn btn-ghost btn-sm" confirmation={{ title: "파일의 템플릿을 모두 삭제할까요?", message: g.file + "에서 가져온 " + g.items.length + "장을 삭제합니다." }} onClick={() => onDeleteGroup(g)}>
          <Icon name="trash" size={13} />파일 전체 지우기</DeleteButton>}
        <p>{g.edit ? "레이아웃 템플릿을 열어 고친 뒤 저장한 것" : g.format + "에서 가져옴 · " + fmtDate(g.at)}</p>
      </div>
      <div className="tl-grp-in">
        <div className="tl-grid" style={{ gridTemplateColumns: "repeat(" + cols + ", minmax(0, 1fr))" }}>{g.items.map(card)}</div>
      </div>
    </section>)}
  </div>;
}
export function MyImportRow({ job, onChanged, onSaved }) {
  const { id, fileName, st, warn, count, revision } = job;
  const [expanded, setExpanded] = useState(false);
  const [openSheet, setOpenSheet] = useState(null);
  const [pages, setPages] = useState([]);
  const [synced, setSynced] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const bodyId = React.useId();
  const cursor = useRef(0);
  const cached = useRef(/* @__PURE__ */ new Map());
  useEffect(() => () => {
    for (const { meta } of cached.current.values()) if (!rawHtml(meta.f)) unregisterLayout(meta.f);
  }, []);
  useEffect(() => {
    if (!expanded || !count) return;
    const controller = new AbortController();
    let timer;
    const sync = async () => {
      try {
        let result;
        do {
          result = await getMyImportPages(id, cursor.current, controller.signal);
          if (controller.signal.aborted) return;
          for (const page of result.pages) {
            previewRegister(page.meta, page.html, (token) => myImportImage(id, token, result.cursor));
            cached.current.set(page.meta.my.page, { ...page, imageVersion: result.cursor });
          }
          cursor.current = result.cursor;
          if (result.pages.length) setPages([...cached.current.values()].sort((a, b) => a.meta.my.page - b.meta.my.page));
        } while (result.more);
        setSynced(revision);
      } catch {
        if (!controller.signal.aborted) timer = setTimeout(sync, 2e3);
      }
    };
    void sync();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [expanded, id, revision, count]);
  const updatePages = (change) => setPages(change);
  const set = (i, patch) => updatePages((ps) => ps.map((p, j) => j === i ? { ...p, ...patch, meta: patch.meta ? { ...p.meta, ...patch.meta } : p.meta } : p));
  const nOn = pages.filter((p) => p.on).length;
  const ready = st.phase === "done" && synced === revision;
  const working = st.phase !== "done" && st.phase !== "error";
  const draft = pages.find((p) => p.meta.f === openSheet);
  const canEdit = (page) => page.restored === true || ready;
  const applyDraftEdit = (page, meta, html) => {
    previewRegister(meta, html, (token) => imgUrl(token) || myImportImage(id, token, page.imageVersion));
    const patch = { meta, editedHtml: html, editVersion: (page.editVersion || 0) + 1 };
    cached.current.set(meta.my.page, { ...cached.current.get(meta.my.page), ...patch });
    setPages((current) => current.map((p) => p.meta.f === meta.f ? { ...p, ...patch } : p));
    setOpenSheet(null);
  };
  const tokenizeDraft = (html) => {
    const original = cached.current.get(draft.meta.my.page);
    for (const token of new Set(original.html.match(/wmimg:[\w-]+/g))) {
      html = html.replaceAll(myImportImage(id, token.slice(6), draft.imageVersion), token);
    }
    return html;
  };
  const save = async () => {
    setBusy(true);
    setSaveError("");
    try {
      const metas = await saveMyImport(id, pages);
      await loadMy();
      onSaved(metas);
      onChanged();
    } catch (error) {
      setSaveError("저장하지 못했어요. " + error.message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await removeMyImport(id);
      onChanged();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setBusy(false);
    }
  };
  const pct = st.total ? Math.round(st.n / st.total * 100) : 0;
  const status = { done: "복원 완료", error: "가져오기 실패", parse: "PPTX 구조를 읽는 중…", pdf: "PDF의 글·표·배경을 복원하는 중…", vision: "원본 이미지를 분석하는 중…", schema: "WinMate 레이아웃으로 변환하는 중…", verify: "레이아웃을 시각적으로 확인하는 중…", slide: "레이아웃을 복원하는 중…", layout: "레이아웃 구성을 파악하는 중…" }[st.phase] || st.note || "파일을 읽는 중…";
  return <section className="my-import-row">
    <button type="button" className="my-import-summary" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)}>
      <Icon name="file" size={17} />
      <b>{fileName}</b>
      <span className="my-import-status" aria-live="polite">
        {working && <span className="spin" />}
        {status}
        {working && st.total > 0 && <span className="num">{st.n} / {st.total}장</span>}
        {!working && count > 0 && <span className="num">{count}장</span>}
      </span>
      <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
    </button>
    {working && st.total > 0 && <div className="progress my-import-progress" role="progressbar" aria-label={status} aria-valuenow={pct}>
      <i style={{ width: pct + "%" }} />
    </div>}
    <div className="my-import-body" id={bodyId} hidden={!expanded}>
      {st.phase === "error" && <div className="my-import-error" role="alert"><b>이 파일은 가져오지 못했어요</b><span>{st.err}</span></div>}
      {saveError && <div className="my-import-error" role="alert">{saveError}</div>}
      <div className="my-imp-bar">
        {ready && <>
          <span className="note"><b className="num">{nOn}</b> / {pages.length}장 선택</span>
          <button className="btn btn-sm" disabled={busy} onClick={() => updatePages((ps) => ps.map((p) => ({ ...p, on: true })))}>모두 선택</button>
          <button className="btn btn-sm" disabled={busy} onClick={() => updatePages((ps) => ps.map((p) => ({ ...p, on: false })))}>모두 해제</button>
        </>}
        <span className="sp" />
        <button className="btn btn-sm" disabled={busy} onClick={remove}>{working ? "복원 취소" : st.phase === "done" ? "취소" : "닫기"}</button>
        {ready && <button className="btn btn-primary btn-sm" disabled={!nOn || busy} onClick={save}>{busy ? "저장하는 중…" : nOn + "장 My에 저장"}</button>}
      </div>
      {pages.length > 0 && <>
        {warn.length > 0 && <details className="my-warn">
          <summary><Icon name="info" size={14} />원본과 다를 수 있는 곳 {warn.length}가지</summary>
          <ul>{warn.map((w) => <li key={w}>{w}</li>)}</ul>
        </details>}
        <div className="my-imp-grid">
          {pages.map((p, i) => <div key={p.meta.f} className={"my-imp-card" + (p.on ? " on" : "")}>
            <button type="button" className="my-imp-th" disabled={busy} aria-haspopup="dialog" title={canEdit(p) ? "레이아웃 수정하기" : "레이아웃 미리보기"} onClick={() => setOpenSheet(p.meta.f)} aria-label={p.meta.my.page + (canEdit(p) ? "쪽 수정하기" : "쪽 크게 보기")}>
              <span className="my-pg num">{canEdit(p) && <Icon name="edit" size={12} />}{p.meta.my.page}{p.hidden ? " · 숨긴 장" : ""}</span>
              <FitSlide key={p.editVersion || 0} f={p.meta.f} lazy />
            </button>
            <input className="input" readOnly={!ready || busy} value={p.meta.name} aria-label={i + 1 + "쪽 이름"} onChange={(e) => set(i, { meta: { name: e.target.value } })} />
            <div className="my-imp-row">
              {ready && <label><input type="checkbox" checked={p.on} disabled={busy} onChange={(e) => set(i, { on: e.target.checked })} />저장</label>}
              <select className="input" disabled={!ready || busy} value={p.meta.p} aria-label={i + 1 + "쪽 목차 유형"} onChange={(e) => set(i, { meta: { p: e.target.value } })}>
                {PART_OPTS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <span className="faint num" title="글 칸 · 이미지 칸">글 {p.meta.nT} · 이미지 {p.meta.nI}</span>
            </div>
          </div>)}
        </div>
      </>}
    </div>
    {draft && <LayoutEditor key={draft.meta.f} f={draft.meta.f} preview={!canEdit(draft)} draft={{ meta: draft.meta, revision: draft.imageVersion, tokenizeImages: tokenizeDraft, onSave: (meta, html) => applyDraftEdit(draft, meta, html) }} onClose={() => setOpenSheet(null)} />}
  </section>;
}

/* =========================================================
   Detail of a My template
   ========================================================= */
export function MyDetail({ list, index, onNav, onClose }) {
  const l = list[index];
  const [name, setName] = useState(l ? l.name : '');
  const [busy, setBusy] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const proposals = useStore((s) => s.proposals);
  useEffect(() => { if (l) setName(l.name); }, [l && l.f, l && l.name]);
  if (!l) return null;
  const used = proposals.filter((p) => p.parts.some((s) => (s.layouts || []).some((x) => x.f === l.f))).length;
  const patchMeta = async patch => { try { await updateMeta(l.f, patch); } catch (error) { setName(l.name); toast('템플릿 정보를 저장하지 못했어요: ' + error.message, 'warn'); } };
  const commitName = () => { const v = name.trim(); if (v && v !== l.name) void patchMeta({ name: v }); else setName(l.name); };
  const download = async () => {
    if (!requireDownload()) return;
    setBusy(true);
    try {
      const blob = await exportPptx([{ f: l.f, ov: { t: {}, img: {} }, part: PARTS[l.p] ? PARTS[l.p].label : "" }], { title: l.name });
      const r = await saveBlob(blob, safeName("WinMate " + l.name) + ".pptx");
      if (r.ok) toast(l.name + " PPTX를 저장했어요");
      else toast(r.err, "warn");
    } catch (e) {
      console.error(e);
      toast("PPTX를 만들지 못했어요: " + (e && e.message ? e.message : e), "warn");
    }
    setBusy(false);
};
  const remove = async () => {
    await deleteTemplates([l.f]);
    toast('‘' + l.name + '’을 지웠어요');
    if (list.length <= 1) onClose(); else onNav(Math.min(index, list.length - 2));
  };
  return <SheetView onClose={onClose} index={index} total={list.length} onNav={onNav} panelLabel="레이아웃 정보" sidebarToggle panelOpen={panelOpen} onPanelOpenChange={setPanelOpen} title={<span className="tl-dt">{l.name}</span>} sub={["My 템플릿", srcLabel(l), PARTS[l.p] && PARTS[l.p].label].filter(Boolean).join(" · ")} bodyClass="tl-detail my-detail" panelClass="tl-dr" stageActions={<FavButton f={l.f} from="My 템플릿" label />} stage={(w) => <Slide key={l.f} f={l.f} width={w} />} panel={<>
    <div className="field">
      <label htmlFor="my-d-name">이름</label>
      <input id="my-d-name" className="input" value={name} onChange={(e) => setName(e.target.value)} onBlur={commitName} onKeyDown={(e) => {
    if (e.key === "Enter") e.currentTarget.blur();
  }} />
    </div>
    <div className="field">
      <label htmlFor="my-d-part">목차 유형</label>
      <select id="my-d-part" className="input" value={l.p || ""} onChange={(e) => void patchMeta({ p: e.target.value })}>
        {PART_OPTS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </div>
    <dl className="meta-grid">
      <dt>출처</dt>
      <dd>{sourceFormat(l.my.kind) ? <>{sourceFormat(l.my.kind)} · {srcLabel(l)}</> : srcLabel(l)}</dd>
      <dt>칸</dt>
      <dd>글 {l.nT}칸 · 이미지 {l.nI}칸</dd>
      <dt>만든 날</dt>
      <dd className="num">{fmtDate(l.my.at)}{l.my.up && fmtDate(l.my.up) !== fmtDate(l.my.at) ? " · 고친 날 " + fmtDate(l.my.up) : ""}</dd>
      <dt>쓰는 곳</dt>
      <dd>{used ? "제안서 " + used + "곳" : "아직 없음"}</dd>
      <dt>저장 위치</dt>
      <dd>{myAccountStorage() ? "로그인한 계정" : "이 브라우저"}</dd>
    </dl>
    <DeleteButton className="btn btn-ghost" confirmation={{ title: "템플릿을 삭제할까요?", message: l.name + "을 삭제합니다." + (used ? " 현재 제안서 " + used + "곳에서 사용 중입니다." : "") }} onClick={remove}>
      <Icon name="trash" size={14} />지우기</DeleteButton>
  </>} actions={<>
    <button className="btn" onClick={onClose}>닫기</button>
    <button className="btn btn-primary" disabled={busy} onClick={download}>
      {busy ? <span className="spin" /> : <Icon name="download" size={15} />}
      {busy ? "만드는 중…" : "PPTX로 받기"}
    </button>
  </>} />;
}

/* =========================================================
   Layout editor — move · resize · text · colours · pictures · add / copy / delete, undo
   ========================================================= */
const pxs = (n) => Math.round(n * 10) / 10 + 'px';
let cvs = null;
/** any CSS colour → '#rrggbb' (or rgba(...) with alpha) · null for none / transparent / paint servers */
function normColor(v) {
  if (!v || /^(none|transparent|currentcolor|inherit|initial)$/i.test(v) || /url\(|gradient/i.test(v)) return null;
  if (!cvs) cvs = document.createElement('canvas').getContext('2d');
  cvs.fillStyle = '#010203'; cvs.fillStyle = v; const c = cvs.fillStyle;
  if (c === '#010203' && !/^#?010203$/i.test(v)) return null;
  if (/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c)) return null;
  return c;
}
const PROPS = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor'];
const SVG_ATTRS = ['fill', 'stroke', 'stop-color'];
function colorsIn(root) {
  const m = new Map(); const add = (v, w) => { const c = normColor(v); if (c) m.set(c, (m.get(c) || 0) + w); };
  for (const e of [root, ...root.querySelectorAll('*')]) {
    if (e.namespaceURI === 'http://www.w3.org/2000/svg') { for (const a of SVG_ATTRS) add(e.getAttribute(a), 2); continue; }
    if (!e.style) continue;
    for (const p of PROPS) add(e.style[p], p === 'color' ? (e.hasAttribute('data-tb') ? 3 : 1) : 2);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 14);
}
function replaceColor(root, from, to) {
  let n = 0;
  for (const e of [root, ...root.querySelectorAll('*')]) {
    if (e.namespaceURI === 'http://www.w3.org/2000/svg') { for (const a of SVG_ATTRS) if (normColor(e.getAttribute(a)) === from) { e.setAttribute(a, to); n++; } continue; }
    if (!e.style) continue;
    for (const p of PROPS) if (normColor(e.style[p]) === from) { e.style[p] = to; n++; }
  }
  return n;
}
const SWATCH = ['#121417', '#ffffff', '#596170', '#1428a0', '#0b6e64', '#5b35c4', '#b42318', '#e8890c', '#eaeefb', '#f5f6f8'];
const isSvg = (e) => e && e.namespaceURI === 'http://www.w3.org/2000/svg';
const abs = (e) => { const p = getComputedStyle(e).position; return p === 'absolute' || p === 'fixed'; };
/** the element a press picks: a text block, an image slot, a shape (PPTX: its wrapper), or the nearest visible box */
function pickEl(t, root) {
  if (!t || !root || !root.contains(t) || t === root) return null;
  const logo = t.closest(LOGO_SLOT);
  if (logo) return logo;
  const tb = t.closest('[data-tb]');
 if (tb && root.contains(tb)) return tb;
  const im = t.closest('[data-img]');
 if (im && root.contains(im)) return frameOf(im, root);
  if (root.hasAttribute('data-my')) { const sp = t.closest('[data-sp]'); if (sp && root.contains(sp)) return sp; }
  let e = isSvg(t) ? t.ownerSVGElement && t.tagName !== 'svg' ? t.closest('svg') : t : t;
  while (e && e !== root) {
    if (e.tagName === 'svg' || e.tagName === 'IMG') return frameOf(e, root);
    const cs = getComputedStyle(e);
    if (cs.position === 'absolute' || normColor(cs.backgroundColor) || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0) return frameOf(e, root);
    e = e.parentElement;
  }
  return null;
}
/** what moves / resizes with an element: in a converted PPTX its shape wrapper, elsewhere a positioned parent of the same size */
function frameOf(el, root) {
  if (!el || el === root) return el;
  if (el.matches(LOGO_SLOT)) return el;
  if (root.hasAttribute('data-my')) { const sp = el.closest('[data-sp]'); if (sp && root.contains(sp)) return sp; }
  let e = el;
  for (let i = 0; i < 4; i++) {
    const p = e.parentElement; if (!p || p === root) break;
    if (!abs(p)) break;
    const a = e.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) > 6) break;
    e = p;
  }
  return e;
}
function posOf(el) {
  const s = el.style;
  if (abs(el)) {
    const cs = getComputedStyle(el);
    const useR = !s.left && !!s.right, useB = !s.top && !!s.bottom;
    return { abs: true, useR, useB, x: useR ? parseFloat(cs.right) : el.offsetLeft, y: useB ? parseFloat(cs.bottom) : el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  }
  const tr = String(s.translate || '').split(/\s+/).map(parseFloat);
  return { abs: false, x: tr[0] || 0, y: tr[1] || 0, w: el.offsetWidth, h: el.offsetHeight };
}
function setPos(el, st, dx, dy) {
  if (st.abs) { if (st.useR) el.style.right = pxs(st.x - dx); else el.style.left = pxs(st.x + dx); if (st.useB) el.style.bottom = pxs(st.y - dy); else el.style.top = pxs(st.y + dy); }
  else el.style.translate = pxs(st.x + dx) + ' ' + pxs(st.y + dy);
}
const maxIdx = (root, attr) => Math.max(-1, ...Array.from(root.querySelectorAll('[' + attr + ']')).map((e) => Number(e.getAttribute(attr)) || 0));
function renumber(node, root) {
  let tb = maxIdx(root, 'data-tb'), im = maxIdx(root, 'data-img');
  for (const e of [node, ...node.querySelectorAll('[data-tb],[data-img]')]) {
    if (e.hasAttribute && e.hasAttribute('data-tb')) e.setAttribute('data-tb', String(++tb));
    if (e.hasAttribute && e.hasAttribute('data-img')) e.setAttribute('data-img', String(++im));
  }
  const ids = new Set([...root.querySelectorAll(LOGO_SLOT)].map((el) => el.getAttribute("data-logo-slot")));
  let id = 0;
  for (const logo of [node, ...node.querySelectorAll(LOGO_SLOT)].filter((el) => el.matches(LOGO_SLOT))) {
    while (ids.has("copy-" + id)) id++;
    logo.setAttribute("data-logo-slot", "copy-" + id++);
  }
}
/** the drawn layout → the HTML a template keeps (no editor state, packed pictures back to their address) */
function serialize(root, sheetEdit = false) {
  const c = root.cloneNode(true);
  if (sheetEdit) {
    resetBirdseyeCenterStyles(c);
    c.querySelectorAll("[data-birdseye-overlay],[data-spatial-overlay]").forEach((el) => el.remove());
    if (c.hasAttribute("data-spatial-template")) c.querySelector("[data-spatial-slot] > img")?.remove();
  }
  c.querySelectorAll('[contenteditable]').forEach((e) => e.removeAttribute('contenteditable'));
  c.querySelectorAll('[spellcheck]').forEach((e) => e.removeAttribute('spellcheck'));
  c.querySelectorAll("[data-spatial-readonly]").forEach((el) => el.removeAttribute("data-spatial-readonly"));
  c.querySelectorAll('img[data-fill]').forEach((e) => e.setAttribute('src', BLANK));
  c.querySelectorAll("img[data-solution-src]").forEach((image) => {
    image.setAttribute("src", image.dataset.solutionSrc);
    delete image.dataset.solutionSrc;
  });
  c.querySelectorAll("img[data-photo-visibility]").forEach((image) => {
    image.style.visibility = image.getAttribute("data-photo-visibility");
    image.removeAttribute("data-photo-visibility");
  });
  return c.outerHTML;
}
const KIND = (el) => !el ? "" : el.matches(LOGO_SLOT) ? "삼성 로고" : el.hasAttribute("data-tb") ? "글" : el.matches('[data-source-mode="rasterized_fallback"]') ? "원본 이미지" : el.matches("table") || el.querySelector("table") ? "표" : el.hasAttribute("data-img") || el.querySelector("[data-img]") ? "이미지 칸" : el.hasAttribute("data-sp") || el.tagName === "svg" ? "도형" : "요소";
function restoredElements(root, host) {
  if (!root || !host) return [];
  const bounds = host.getBoundingClientRect();
  const slots = "[data-tb],[data-img],table,[data-sp],[data-logo-slot]";
  return [...root.querySelectorAll(slots)].flatMap((el) => {
    if (el.closest("[data-migration-inherited]") || el.matches("[data-sp]:not([data-img])") && el.querySelector(slots) && !el.querySelector(":scope > [data-migration-primitive]")) return [];
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || getComputedStyle(el).visibility !== "visible" || rect.right <= bounds.left || rect.bottom <= bounds.top || rect.top >= bounds.bottom || rect.left >= bounds.right) return [];
    const left = Math.max(0, (rect.left - bounds.left) / bounds.width * 100);
    const top = Math.max(0, (rect.top - bounds.top) / bounds.height * 100);
    const right = Math.min(100, (rect.right - bounds.left) / bounds.width * 100);
    const bottom = Math.min(100, (rect.bottom - bounds.top) / bounds.height * 100);
    const kind = KIND(el);
    const description = el.matches("table") ? el.rows.length + "행" : el.matches("[data-tb]") ? el.textContent.replace(/\s+/g, " ").trim() : el.dataset.hint || el.querySelector("img")?.alt || "";
    return [{ el, kind, description, style: { left: left + "%", top: top + "%", width: right - left + "%", height: bottom - top + "%" }, labelInside: top < 4 }];
  });
}
function PalettePopup({ label, color, disabled, children, onClose, swatchOnly = false }) {
  const [anchor, setAnchor] = useState(null);
  const button = useRef(null), panel = useRef(null);
  const close = () => {
    setAnchor(null);
    onClose?.();
  };
  useEffect(() => {
    if (!anchor) return;
    const outside = (e) => {
      if (!panel.current?.contains(e.target) && !button.current?.contains(e.target)) close();
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
        button.current?.focus();
      }
    };
    const scroll = (e) => {
      if (!panel.current?.contains(e.target)) close();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", close);
    };
  }, [anchor]);
  const width = Math.min(256, window.innerWidth - 24);
  const below = anchor && (window.innerHeight - anchor.bottom >= 224 || window.innerHeight - anchor.bottom > anchor.top);
  return <>
    <button ref={button} type="button" className={"btn btn-sm" + (swatchOnly ? " btn-icon" : "")} disabled={disabled} aria-expanded={!!anchor} aria-haspopup="dialog" aria-label={label} title={swatchOnly ? label : void 0} onClick={() => anchor ? close() : setAnchor(button.current.getBoundingClientRect())}>
      {color || swatchOnly ? <span className="ed-color-sample" style={{ background: color }} /> : <Icon name="palette" size={14} />}
      {!swatchOnly && <>{label}<Icon name="chevD" size={12} /></>}
    </button>
    {anchor && createPortal(<div ref={panel} className="ed-palette-popup" role="dialog" aria-label={label} style={{ width, left: Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12)), ...below ? { top: anchor.bottom + 6 } : { bottom: window.innerHeight - anchor.top + 6 }, maxHeight: below ? window.innerHeight - anchor.bottom - 18 : anchor.top - 18 }}>
      {children(() => {
    close();
    button.current?.focus();
  })}
    </div>, document.body)}
  </>;
}
const slotAttribute = { t: "data-tb", i: "data-img", s: "data-sp", l: "data-logo-slot" };
const editableSlots = Object.values(slotAttribute).map((attribute) => "[" + attribute + "]").join(",");
const protectedSlots = SPATIAL_SLOTS + ",[data-spatial-readonly],[data-case-source],[data-bg-fill],[data-birdseye-overlay],[data-spatial-overlay]";
function editableSlot(target, root) {
  if (!root?.contains(target) || target.closest(protectedSlots)) return null;
  const slot = target.closest(editableSlots);
  return slot && root.contains(slot) ? slot : null;
}
function pairedSlot(slot, source, destination) {
  if (!source?.contains(slot) || !destination) return null;
  const attribute = Object.values(slotAttribute).find((key) => slot.hasAttribute(key));
  if (!attribute) return null;
  const selector = "[" + attribute + '="' + CSS.escape(slot.getAttribute(attribute)) + '"]';
  const occurrence = Array.from(source.querySelectorAll(selector)).indexOf(slot);
  return destination.querySelectorAll(selector)[occurrence] || null;
}
function editedSlots(before, after) {
  const old = document.createElement("template"), next = document.createElement("template");
  old.innerHTML = before || "";
  next.innerHTML = after;
  const read = (content) => {
    const slots = /* @__PURE__ */ new Map();
    for (const [type, attr] of Object.entries(slotAttribute)) {
      if (type === "s") continue;
      for (const el of content.querySelectorAll("[" + attr + "]")) {
        const image = type === "i" ? el.matches("img") ? el : el.querySelector("img") : null;
        const value = type === "t" ? el.innerHTML : type === "l" ? el.getAttribute("style") : JSON.stringify([image?.getAttribute("data-fill") || image?.getAttribute("src"), image?.getAttribute("alt"), image?.style.objectFit, image?.style.objectPosition]);
        slots.set(type + el.getAttribute(attr), { value, text: el.textContent });
      }
    }
    return slots;
  };
  const previous = read(old.content), current = read(next.content);
  return [.../* @__PURE__ */ new Set([...previous.keys(), ...current.keys()])].filter((key) => previous.get(key)?.value !== current.get(key)?.value).map((key) => ({ key, changed: current.get(key), present: current.has(key) }));
}

export function LayoutEditor({ f, ov: vals = null, context = {}, draft, preview = false, onClose, onSaveLayout, renderEditor, findAgentImages, autoSave = false, prepare, omittedSlots, disabled = false, active = true, renderImagePicker, requireAccount = false, identity = f, pageNo }) {
    const src = draft?.meta || L[f];
  const [name, setName] = useState(src?.name || "레이아웃");
  const part = src?.p || '';
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [showElements, setShowElements] = useState(true);
  const [revision, setTick] = useState(0);
 const bump = () => setTick((t) => t + 1);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [liveMove, setLiveMove] = useState(false);
  const [ask, setAsk] = useState(null);
  const [imagePicker, setImagePicker] = useState(null);
  const pick = imagePicker?.element;
  const openImage = (element, candidates = false) => setImagePicker({ element, candidates });
  const closeImage = () => setImagePicker(null);
  const [backgroundPick, setBackgroundPick] = useState(false);
  const [improving, setImproving] = useState(false);
  const [agentTargets, setAgentTargets] = useState([]);
  const agentSessions = useRef(/* @__PURE__ */ new Map());
  const initialStructure = useRef(null), initialRepeats = useRef(0);
  const [scale, setScale] = useState(0.5);
  const [ov, setOv] = useState(null); // selection box on screen
  const [hover, setHover] = useState(null);
  const [guides, setGuides] = useState(null);
  const hovered = useRef(null);
  const [layoutMenu, setLayoutMenu] = useState("main");
  const [recol, setRecol] = useState(null);
  const boxRef = useRef(null), hostRef = useRef(null), fitRef = useRef(null), liveRef = useRef(null);
  const hist = useRef({ u: [], r: [], source: null });
  const saveTask = useRef(null), failedSave = useRef(null), pointerEditing = useRef(false);
  useWorkContext("layout_editor", () => ({ f, name, part, dirty, busy, improving, editing, context, selection: sel ? { text: sel.textContent, textId: sel.getAttribute("data-tb"), imageId: sel.getAttribute("data-img"), shapeId: sel.getAttribute("data-sp"), style: sel.getAttribute("style") } : null, undo: hist.current.u.length, redo: hist.current.r.length, html: hostRef.current?.firstElementChild ? tokenize(serialize(hostRef.current.firstElementChild)) : "" }));
  const colSnap = useRef(false);
  const editLogos = useRef(null);
  const bgEdited = useRef(false);
  const bgPreviews = useRef(null), bgAdopting = useRef(null);
  if (!bgPreviews.current) bgPreviews.current = createBackgroundPreviewSession();
  const rootOf = () => hostRef.current?.firstElementChild;
  const liveRoot = () => liveRef.current?.querySelector(".slide-inner")?.firstElementChild;
  const displayedElement = (el) => {
    const live = liveRef.current;
    const foreground = live?.parentElement.classList.contains("ed-stage-foreground") && el.closest("[data-layout-foreground]");
    return live && (!dirty || liveMove) && !foreground ? pairedSlot(el, rootOf(), liveRoot()) : el;
  };
  const refreshBackground = async (r = rootOf()) => {
    await r?.__backgroundResolution;
    if (r !== rootOf()) return;
 await renderBackgroundPreview(r, bgPreviews.current);
 if (r === rootOf()) bump();
};
  const previewBackground = (r = rootOf()) => { refreshBackground(r).catch(error => toast('배경 효과를 적용하지 못했어요: ' + error.message, 'warn')); };
  useEffect(() => () => disposeBackgroundPreviews(bgPreviews.current), []);
  const sourceRef = useRef(null);
  const integratedValues = renderEditor ? vals : null;
  useLayoutEffect(() => {
    if (!hostRef.current) return;
    const changed = sourceRef.current?.f !== f || sourceRef.current?.identity !== identity || sourceRef.current?.revision !== draft?.revision;
    if (dirty && !changed) return;
    sourceRef.current = { f, identity, revision: draft?.revision };
    if (changed) {
      hist.current = { u: [], r: [], source: null };
      failedSave.current = null;
      setAgentTargets([]);
      bgEdited.current = false;
      setDirty(false);
      setLiveMove(false);
      setAsk(null);
      closeImage();
      setBackgroundPick(false);
      setImproving(false);
      setRecol(null);
      setLayoutMenu("main");
      setEditing(false);
      setName(src?.name || "레이아웃");
    }
    const previousRoot = rootOf();
    hostRef.current.innerHTML = renderLayout(f, void 0, vals);
    const r = rootOf();
    if (r) {
      initialStructure.current = r.getAttribute("data-layout-reflow");
      initialRepeats.current = visibleRepeatCards(r).length;
      if (vals || renderEditor) applyOverrides(r, vals, pageNo, { captureSideStyles: !!onSaveLayout });
      if (renderEditor) r.querySelectorAll(SPATIAL_SLOTS).forEach((el) => el.setAttribute("data-spatial-readonly", "true"));
      else {
        guardEmbeddedBackground(r);
        if (r.dataset.solutionSet) r.__fixedSolutionPhotos = loadFixedSolutionPhotos(r);
      }
      hydrateFill(r);
      r.querySelectorAll("img").forEach((im) => im.setAttribute("draggable", "false"));
      if (r.hasAttribute("data-bg")) previewBackground(r);
    }
    hovered.current = null;
    setHover(null);
    setSel(renderEditor && !changed && sel ? pairedSlot(sel, previousRoot, r) : null);
    bump();
  }, [f, identity, draft?.revision, integratedValues, !!renderEditor, pageNo]);
  useEffect(() => {
    if (onSaveLayout || !vals?.bg?.src || vals.bg.embedded) return;
    let alive = true;
    (async () => {
      try {
        const u = bgUrl(vals.bg.src) || await loadBg(vals.bg.src) || resolveImg(vals.bg.src);
        if (!u || !await measurePhoto(u) || !alive) return;
        const id = await storeImage(u);
        const r = rootOf();
        if (!r || !alive || bgEdited.current) return;
        r.removeAttribute("data-bg-wait");
        r.style.backgroundImage = 'url("' + imgUrl(id) + '")';
        r.style.backgroundSize = "cover";
        r.style.backgroundPosition = "center";
        r.setAttribute("data-bg", imgUrl(id));
        previewBackground(r);
        bump();
      } catch (e) {
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return void 0;
    const ro = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      if (width && height) setScale(Math.max(0.05, Math.min(width / 1280, height / 720)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!renderEditor]);
  useLayoutEffect(() => {
    const root2 = rootOf();
    if (!sel || !root2 || !root2.contains(sel)) {
      if (ov) setOv(null);
      return;
    }
    const fr2 = renderEditor ? displayedElement(sel) : frameOf(sel, root2);
    const box = boxRef.current;
    const r = fr2?.getBoundingClientRect();
    if (!r?.width || !r?.height) {
      if (ov) setOv(null);
      return;
    }
    const o = box.getBoundingClientRect();
    const left = o.left + box.clientLeft, top = o.top + box.clientTop;
    const t = !renderEditor && sel !== fr2 ? sel.getBoundingClientRect() : null;
    const next = { l: r.left - left, t: r.top - top, w: r.width, h: r.height, inner: t ? { l: t.left - left, t: t.top - top, w: t.width, h: t.height } : null };
    if (!ov || JSON.stringify(ov) !== JSON.stringify(next)) setOv(next);
  });

  // Preview the same frame that clicking would select; keep all hover decoration outside saved slide HTML.
  const clearHover = () => { hovered.current = null; setHover(null); };
  const showHover = (el) => {
    const root2 = rootOf(), box = boxRef.current;
    if (!el || !root2?.contains(el) || !box || editing || busy || improving || ask || pick || backgroundPick) {
      clearHover();
      return;
    }
    const frame2 = renderEditor ? displayedElement(el) : frameOf(el, root2);
    if (sel && root2.contains(sel) && (renderEditor ? el === sel : frame2 === frameOf(sel, root2))) {
      clearHover();
      return;
    }
    const a = box.getBoundingClientRect(), b = frame2?.getBoundingClientRect();
    if (!b?.width || !b?.height) {
      clearHover();
      return;
    }
    hovered.current = el;
    const next = { l: b.left - a.left - box.clientLeft, t: b.top - a.top - box.clientTop, w: b.width, h: b.height, label: KIND(el), edge: b.right > a.right - 135 };
    setHover(previous => previous && Object.keys(next).every(k => previous[k] === next[k]) ? previous : next);
};
  useLayoutEffect(() => { showHover(hovered.current); });
  const onHover = (event) => {
    if (event.pointerType === 'touch' || event.buttons) { clearHover(); return; }
    showHover(renderEditor ? editableSlot(event.target, rootOf()) : pickEl(event.target, rootOf()));
};

  const snap = (keepLiveMove = false) => {
    const html = rootOf().outerHTML, history = hist.current;
    history.baseline ??= html;
    if (onSaveLayout) history.source ??= serialize(rootOf(), true);
    history.u.push(html);
    if (history.u.length > 80) history.u.shift();
    history.r = [];
    setLiveMove(keepLiveMove);
 setDirty(true);
};
  const restore = (html) => {
    setLiveMove(false);
 clearHover();
 hostRef.current.innerHTML = html;
 const r = rootOf();
 hydrateFill(r);
    guardEmbeddedBackground(r);
    if (r.dataset.solutionSet) r.__fixedSolutionPhotos = loadFixedSolutionPhotos(r);
 if (r.hasAttribute('data-bg')) previewBackground(r);
 setSel(null);
 setEditing(false);
 bump();
};
  const undo = () => {
   const h = hist.current;
 if (!h.u.length) return;
 stopEdit();
 h.r.push(rootOf().outerHTML);
    const previous = h.u.pop();
    restore(previous);
    setDirty(autoSave || previous !== h.baseline);
    if (previous === h.baseline) bgEdited.current = false;
};
  const redo = () => {
   const h = hist.current;
 if (!h.r.length) return;
 stopEdit();
 h.u.push(rootOf().outerHTML);
 restore(h.r.pop());
    setDirty(true);
};

  const startEdit = (el, ev, record = true) => {
    if (!el || !el.hasAttribute('data-tb')) return;
    clearHover();
    if (record) snap();
    if (el.querySelector(LOGO_SLOT)) {
      const rendered = el.innerHTML;
      const styles = new Map([...el.querySelectorAll(LOGO_SLOT)].map((logo2) => [logo2.getAttribute("data-logo-slot"), { color: logo2.style.color, width: logo2.style.width }]));
      plainLogoText(el);
      editLogos.current = { rendered, plain: el.innerHTML, styles };
    }
    el.setAttribute('contenteditable', 'true');
 el.setAttribute('spellcheck', 'false');
    const focus = () => {
      if (!el.isConnected || !el.isContentEditable) return;
      el.focus({ preventScroll: true });
      const s = window.getSelection();
      let r = null;
      if (ev && document.caretRangeFromPoint) {
        r = document.caretRangeFromPoint(ev.clientX, ev.clientY);
        if (r && !el.contains(r.startContainer)) r = null;
      }
      if (!r) {
        r = document.createRange();
        r.selectNodeContents(el);
      }
      s.removeAllRanges();
      s.addRange(r);
    };
    if (getComputedStyle(el).visibility === "hidden") requestAnimationFrame(focus);
    else focus();
    setSel(el);
 setEditing(true);
};
  function stopEdit() {
    const root2 = rootOf();
    if (!root2) return;
    root2.querySelectorAll("[contenteditable]").forEach((e) => {
      e.removeAttribute("contenteditable");
      e.removeAttribute("spellcheck");
      e.blur();
      const before = editLogos.current;
      if (!before && root2.hasAttribute("data-slide-schema")) writeRuns(e, readRuns(e));
      if (before?.plain === e.innerHTML) e.innerHTML = before.rendered;
      else {
        markEditedLogoText(e);
        for (const logo2 of e.querySelectorAll(LOGO_SLOT)) {
          const style = before?.styles.get(logo2.getAttribute("data-logo-slot"));
          if (style) Object.assign(logo2.style, style);
        }
      }
    });
    editLogos.current = null;
    setEditing(false);
 bump();
}
  const onEditKey = (e) => {
    if (!editing) return;
    if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stopEdit(); }
  };
  const onPaste = (e) => { if (!editing) return; e.preventDefault(); const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; document.execCommand('insertText', false, t); };

  // press on the slide: select · drag to move · press a selected text again to type
  const onPointerDown = (e, liveElement) => {
    if (disabled || busy || improving || e.button !== 0) return;
    clearHover();
    const root2 = rootOf();
 const t = e.target;
    if (editing && sel && sel.contains(t)) return;
    if (editing) stopEdit();
    const el = liveElement || (renderEditor ? editableSlot(t, root2) : pickEl(t, root2));
    if (!el) { setSel(null); return; }
    if (preview) {
      setSel(el);
      return;
    }
    e.preventDefault();
    if (renderEditor) boxRef.current?.focus({ preventScroll: true });
    const again = (!liveElement || autoSave) && el === sel;
    setSel(el);
    const fr2 = renderEditor ? el : frameOf(el, root2);
    const managedBubble = liveElement?.hasAttribute("data-birdseye-side-style") && t.closest(".birdseye-placeable");
    const painted = renderEditor && liveRoot() && (!dirty || liveMove) ? displayedElement(fr2) : null;
    const paintedPosition = painted && painted !== fr2 ? posOf(painted) : null;
    const st = posOf(fr2);
 const x0 = e.clientX, y0 = e.clientY;
 let moved = false;
    const k = scale;
    const targets = root2.hasAttribute("data-slide-schema") ? alignmentTargets(root2, fr2) : null;
    const move = (ev) => {
      const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      if (managedBubble) {
        moved = true;
        return;
      }
      if (!moved) {
        if (imagePicker?.candidates) closeImage();
        pointerEditing.current = true;
        snap(!!painted);
        moved = true;
      }
      const aligned = targets && !ev.altKey ? alignDrag(targets, dx * k, dy * k) : null;
      setGuides(aligned ? { x: aligned.x.line, y: aligned.y.line } : null);
      const x = Math.round(aligned ? aligned.x.delta / k : dx), y = Math.round(aligned ? aligned.y.delta / k : dy);
      setPos(fr2, st, x, y);
      if (paintedPosition) setPos(painted, paintedPosition, x, y);
 bump();
};
    const up = (ev) => {
   window.removeEventListener('pointermove', move);
 window.removeEventListener('pointerup', up);
      window.removeEventListener("pointercancel", up);
      if (moved && !managedBubble) {
        pointerEditing.current = false;
        bump();
      }
      setGuides(null);
      if (ev.type === "pointercancel" || moved) return;
      if (renderEditor && el.isConnected && el.matches("[data-img]")) openImage(el, true);
      else if (again && el.hasAttribute("data-tb")) startEdit(el, ev);
};
    window.addEventListener('pointermove', move);
 window.addEventListener('pointerup', up);
    window.addEventListener("pointercancel", up);
};
  const onDouble = (e) => {
    const root2 = rootOf();
 const el = renderEditor ? editableSlot(e.target, root2) : pickEl(e.target, root2);
 if (el && el.hasAttribute('data-tb') && !editing) startEdit(el, e);
};
  const onHandle = (dir) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearHover();
    const root2 = rootOf();
    const fr2 = frameOf(sel, root2);
    const st = posOf(fr2);
    const x0 = e.clientX, y0 = e.clientY, k = scale;
    let moved = false;
    const move = (ev) => {
      const dx = (ev.clientX - x0) / k, dy = (ev.clientY - y0) / k;
      if (!moved) {
        pointerEditing.current = true;
        snap();
        moved = true;
      }
      if (fr2.matches(LOGO_SLOT)) {
        const movingLeft = dir === "w";
        sizeLogo(fr2, st.w + (movingLeft ? -dx : dx));
        if (movingLeft) setPos(fr2, st, st.w - fr2.offsetWidth, 0);
        bump();
        return;
      }
      let { x, y, w, h } = st;
      if (/e/.test(dir)) w = Math.max(8, st.w + dx);
      if (/s/.test(dir)) h = Math.max(8, st.h + dy);
      if (/w/.test(dir)) {
        w = Math.max(8, st.w - dx);
        x = st.x + (st.w - w) * (st.useR ? 0 : 1);
      }
      if (/n/.test(dir)) {
        h = Math.max(8, st.h - dy);
        y = st.y + (st.h - h) * (st.useB ? 0 : 1);
      }
      fr2.style.width = pxs(w);
      fr2.style.height = pxs(h);
      if (st.abs) {
        if (!st.useR) fr2.style.left = pxs(x);
        if (!st.useB) fr2.style.top = pxs(y);
      } else if (/[nw]/.test(dir)) fr2.style.translate = pxs(st.x + (st.w - w) * (/w/.test(dir) ? 1 : 0)) + " " + pxs(st.y + (st.h - h) * (/n/.test(dir) ? 1 : 0));
      bump();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (moved) {
        pointerEditing.current = false;
        bump();
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // actions on the selection
  const frame = () => sel && !renderEditor ? frameOf(sel, rootOf()) : sel;
  const confirmingRemoval=useRef(false);
  const remove = async () => {
    const fr2 = frame();
    if (!fr2 || fr2 === rootOf() || confirmingRemoval.current) return;
confirmingRemoval.current=true;
    try {
      if (await confirmDelete({ title: "선택 영역을 삭제할까요?", message: "선택한 " + KIND(sel) + " 영역과 내용을 삭제합니다." })) {
        if (!fr2.isConnected) return;
        snap();
        fr2.remove();
        setSel(null);
      }
    } finally {
      confirmingRemoval.current = false;
    }
};
  const duplicate = () => {
    const fr2 = frame();
    const root2 = rootOf();
    if (!fr2 || fr2 === root2) return;
    snap();
 const c = fr2.cloneNode(true);
    renumber(c, root2);
    fr2.after(c);
    const st = posOf(c);
 setPos(c, st, 16, 16);
    setSel(sel === fr2 ? c : c.querySelector('[data-tb="' + maxIdx(root2, "data-tb") + '"]') || c);
};
  const front = () => {
    const fr2 = frame();
    if (!fr2) return;
 snap();
    if (fr2.parentElement === rootOf()) appendLayoutForeground(fr2.parentElement, fr2);
    else fr2.parentElement.appendChild(fr2);
 bump();
};
  const back = () => {
    const fr2 = frame();
    if (!fr2) return;
 snap();
    if (fr2.hasAttribute("data-layout-foreground")) {
      fr2.removeAttribute("data-layout-foreground");
      fr2.style.removeProperty("z-index");
    }
    const p = fr2.parentElement, after = [...p.children].filter((x) => x.hasAttribute("data-bg-fill")).pop();
    if (after) after.after(fr2);
    else p.prepend(fr2);
 bump();
};
  const nudge = (dx, dy) => {
    const fr2 = frame();
    if (!fr2 || fr2 === rootOf()) return;
    const painted = renderEditor && liveRoot() && (!dirty || liveMove) ? displayedElement(fr2) : null;
    snap(!!painted);
    setPos(fr2, posOf(fr2), dx, dy);
    if (painted && painted !== fr2) setPos(painted, posOf(painted), dx, dy);
 bump();
};
  const tb = sel && sel.hasAttribute('data-tb') ? sel : null;
  const logo = sel?.matches(LOGO_SLOT) ? sel : null;
  const setLogoColor = (color) => {
    if (!colSnap.current) {
      snap();
      colSnap.current = true;
    }
    logo.style.color = color;
    bump();
  };
  const runs = (el) => Array.from(el.querySelectorAll('span,b,strong,em,i,small,font'));
  const textCss = (prop, val) => { if (!tb) return; snap(); if (prop === 'fontSize') { const cur = parseFloat(getComputedStyle(tb).fontSize) || val; const k = val / cur; for (const r of runs(tb)) if (r.style.fontSize) r.style.fontSize = pxs(parseFloat(r.style.fontSize) * k); tb.style.fontSize = pxs(val); } else { tb.style[prop] = val; for (const r of runs(tb)) r.style.removeProperty(prop.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())); } bump(); };
  const fontPx = tb ? Math.round(parseFloat(getComputedStyle(tb).fontSize) || 16) : 0;
  const isBold = tb ? (parseInt(getComputedStyle(tb).fontWeight) || 400) >= 600 : false;
  const isItalic = tb ? getComputedStyle(tb).fontStyle === 'italic' : false;
  const align = tb ? getComputedStyle(tb).textAlign : '';
  const tColor = tb ? normColor(getComputedStyle(tb).color) : null;
  // image slot of the selection
  const slot = sel?.hasAttribute("data-img") ? sel : renderEditor ? null : sel?.querySelector("[data-img]");
  const putImg = async (v) => {
    const el = pick;
 if (!el) return;
    let srcv = v ? v.src : null;
 let packed = null;
    try {
      if (srcv && /\.json#\d+$/.test(srcv)) {
        packed = srcv;
        srcv = bgUrl(srcv) || BLANK;
      } else if (srcv && srcv.startsWith("u:")) {
        const id = await storeImage(resolveImg(srcv));
        srcv = imgUrl(id);
      } else if (srcv && /^data:/.test(srcv)) {
        const id = await storeImage(srcv);
        srcv = imgUrl(id);
      }
    } catch (e) {
      toast("이미지를 넣지 못했어요", "warn");
      return;
    } finally {
      closeImage();
    }
    if (!el.isConnected) return;
    snap();
    let im = el.tagName === 'IMG' ? el : el.querySelector('img');
    if (im === el) {
      const { width, height } = getComputedStyle(el);
      if ((!el.style.width || el.style.width === "auto") && parseFloat(width) > 0) el.style.width = width;
      if ((!el.style.height || el.style.height === "auto") && parseFloat(height) > 0) el.style.height = height;
    }
    el.removeAttribute("data-wm-image-source");
    if (!srcv) {
      if (im === el) {
        im.removeAttribute("src");
        im.removeAttribute("data-fill");
        im.removeAttribute("srcset");
        im.alt = "";
      } else im?.remove();
      el.removeAttribute("data-pid");
      el.style.background = "#eef0f4";
      bump();
      return;
    }
    if (!im) { el.innerHTML = ''; im = document.createElement('img'); el.appendChild(im); el.style.overflow = 'hidden'; }
    delete im.dataset.solutionSrc;
    im.removeAttribute("srcset");
    im.removeAttribute("sizes");
    if (v.pid) el.setAttribute("data-pid", v.pid);
    else el.removeAttribute("data-pid");
    im.setAttribute('src', srcv);
 im.setAttribute('draggable', 'false');
 im.alt = (v && v.name) || '';
    if (im.hasAttribute("data-photo-visibility")) {
      im.style.visibility = im.getAttribute("data-photo-visibility");
      im.removeAttribute("data-photo-visibility");
    }
    if (packed) im.setAttribute('data-fill', packed); else im.removeAttribute('data-fill');
    if (im !== el) { im.style.display = 'block'; im.style.width = '100%'; im.style.height = '100%'; }
    im.style.objectFit = v.fit || "cover";
    if (v.focus) im.style.objectPosition = v.focus.join("% ") + "%";
    if (packed) hydrateFill(rootOf());
    bump();
};
  const imgFit = (fit) => { const im = slot && (slot.tagName === 'IMG' ? slot : slot.querySelector('img')); if (!im) return; snap(); im.style.objectFit = fit; bump(); };
  // fill of a shape
  const fillEl = (() => {
    const fr2 = frame();
    if (!fr2 || tb === fr2 || logo) return null;
    if (fr2.tagName === "svg") return fr2;
    if (normColor(getComputedStyle(fr2).backgroundColor)) return fr2;
    const c = Array.from(fr2.children).find((x) => x.tagName === "svg" || !x.hasAttribute("data-img") && normColor(getComputedStyle(x).backgroundColor));
    return c || null;
  })();
  const fillColor = fillEl ? (fillEl.tagName === 'svg' ? normColor((fillEl.querySelector('path[fill]:not([fill="none"])') || { getAttribute: () => '' }).getAttribute('fill')) : normColor(getComputedStyle(fillEl).backgroundColor)) : null;
  const setFill = (c) => { if (!fillEl) return; if (!colSnap.current) { snap(); colSnap.current = true; } if (fillEl.tagName === 'svg') fillEl.querySelectorAll('path').forEach((p) => { if (p.getAttribute('fill') !== 'none') p.setAttribute('fill', c); }); else fillEl.style.background = c; bump(); };
  const setText = (c) => { if (!tb) return; if (!colSnap.current) { snap(); colSnap.current = true; } tb.style.color = c; for (const r of runs(tb)) r.style.removeProperty('color'); bump(); };
  // whole slide
  const root = rootOf();
  const palette = root ? colorsIn(root) : [];
  const addText = () => {
    const r = rootOf();
 snap();
    const d = document.createElement('div');
 d.setAttribute('data-tb', String(maxIdx(r, 'data-tb') + 1));
    d.setAttribute('style', "position:absolute;left:440px;top:320px;width:400px;font-size:28px;font-weight:700;line-height:1.35;color:#121417;font-family:'Noto Sans KR', sans-serif;white-space:pre-wrap");
    d.textContent = '새 글 상자';
    appendLayoutForeground(r, d);
    if (autoSave) startEdit(d, void 0, false);
    else setTimeout(() => {
      if (d.isConnected) startEdit(d);
    }, 0);
};
  const addImage = () => {
    const r = rootOf();
 snap();
    const d = document.createElement('div');
 d.setAttribute('data-img', String(maxIdx(r, 'data-img') + 1));
 d.setAttribute('data-kind', 'photo');
    d.setAttribute('style', "position:absolute;left:440px;top:180px;width:400px;height:300px;overflow:hidden;border-radius:12px;background:#eef0f4;display:flex;align-items:center;justify-content:center;color:#8a93a3;font-size:18px;font-family:'Noto Sans KR', sans-serif");
    d.textContent = '이미지';
    appendLayoutForeground(r, d);
 setSel(d);
    openImage(d);
};
  const bgColor = root ? normColor(getComputedStyle(root).backgroundColor) || '#ffffff' : '#ffffff';
  const background = backgroundState(root);
  const hasBgPic = background.hasPhoto;
  const originalImage = root?.dataset.migrationOriginal;
  const raster = rasterControl(sel, root);
  const changeRaster = async () => {
    stopEdit();
    setBusy(true);
    try {
      const next = await toggleRaster(raster, root, snap);
      if (next) {
        setSel(next);
        bump();
      }
    } catch (error) {
      toast(error.message, "warn");
    } finally {
      setBusy(false);
    }
  };
  const sheetText = root?.textContent || src?.txt || '';
  const backgroundContext = { industry: src?.ind || inferIndustry(sheetText) || context.industry || L[src?.my?.from]?.ind, text: [sheetText, context.partName, src?.name].filter(Boolean).join(' '), part };
  const setBg = (c) => { const r = rootOf(); if (!colSnap.current) { snap(); colSnap.current = true; } bgEdited.current = true; clearLayoutBackground(r); r.style.background = c; bump(); };
  const putBackground = async (image) => {
    let address = image.src.startsWith('u:') ? resolveImg(image.src) : image.src;
    if (/\.json#\d+$/.test(address)) address = await loadBg(address);
    if (!address) throw new Error('사진 원본을 읽지 못했어요.');
    if (!imageMeetsResolution(await measurePhoto(address), BACKGROUND_SIZE)) throw new Error(LOW_IMAGE_RESOLUTION);
    const response = await fetchResource(address);
    if (!response.ok) throw new Error('배경 사진을 불러오지 못했어요. 다시 선택해 주세요.');
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) throw new Error('이미지 원본을 읽지 못했어요.');
    const id = await storeImage(blob);
    stopEdit();
 snap();
 bgEdited.current = true;
    setLayoutBackground(rootOf(), imgUrl(id), image);
 setSel(null);
 await refreshBackground();
 bump();
};
  const removeBackground = async () => {if(await confirmDelete({title:'배경 사진을 삭제할까요?',message:'레이아웃의 배경 사진을 삭제합니다.'})){snap();bgEdited.current=true;clearLayoutBackground(rootOf());bump();}};
  const changeBackgroundEffects = (patch) => {
    if (busy) return;
    const r = rootOf();
    if (!colSnap.current) { snap(); colSnap.current = true; }
    bgEdited.current = true;
 setBackgroundEffects(r, patch);
 bump();
    (async () => {
      if (!r.hasAttribute("data-bg")) {
        const original = backgroundState(r);
        if (!original.src) return;
        if (bgAdopting.current?.root !== r) {
          const promise = (async () => {
            if (!await measurePhoto(original.src)) throw new Error('사진 원본을 읽지 못했어요.');
            const id = await storeImage(original.src);
            if (r !== rootOf() || r.hasAttribute("data-bg") || !r.hasAttribute("data-bg-effects")) return;
            setLayoutBackground(r, imgUrl(id), { src: original.source || original.src, id: original.id || "existing", title: original.name });
          })();
          bgAdopting.current = { root: r, promise };
        }
        const adoption = bgAdopting.current;
        try {
          await adoption.promise;
        } finally {
          if (bgAdopting.current === adoption) bgAdopting.current = null;
        }
      }
      if (r === rootOf()) await refreshBackground(r);
    })().catch((error) => toast("배경 효과를 적용하지 못했어요: " + error.message, "warn"));
};
  const doRecolor = (to) => { const r = rootOf(); if (!recol) return; if (!colSnap.current) { snap(); colSnap.current = true; } const n = replaceColor(r, recol, to); setRecol(normColor(to)); bump(); return n; };

  // keys
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    const t = e.target;
    if (t?.isContentEditable && !editing) return;
    if (!active || disabled || preview || pick || backgroundPick || ask || busy || improving || document.querySelector(".delete-confirmation")) return;
    if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.closest?.(".ed-help-button, .ed-action-popover, .ed-restored, .ed-agent-transcript"))) return;
    if (renderEditor && t?.closest?.('[aria-modal="true"]') !== hostRef.current?.closest('[aria-modal="true"]')) return;
    if (renderEditor && t?.closest?.('button,a,[role="tab"]') && !t.closest(".ed-box,.ed-live-preview")) return;
    const mod = e.metaKey || e.ctrlKey;
    if (editing) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        stopEdit();
      }
      return;
    }
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if (mod && e.key.toLowerCase() === "d" && sel) {
      e.preventDefault();
      duplicate();
      return;
    }
    if (e.key === "Escape") {
      if (sel) {
        e.preventDefault();
        e.stopPropagation();
        setSel(null);
      } else if (dirty && !autoSave) {
        e.preventDefault();
        e.stopPropagation();
        setAsk({ leave: onClose });
      }
      return;
    }
    if (!sel || t?.closest?.(".ed-element-tools")) return;
    if (e.key === "Delete" || !autoSave && e.key === "Backspace") {
      e.preventDefault();
      remove();
      return;
    }
    if (e.key === "Enter" && tb) {
      e.preventDefault();
      startEdit(tb);
      return;
    }
    if (e.key === "Enter" && renderEditor && slot && !slot.closest(protectedSlots)) {
      e.preventDefault();
      openImage(slot, true);
      return;
    }
    const step = e.shiftKey ? 10 : 1;
    const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (arrows[e.key]) {
      e.preventDefault();
      nudge(...arrows[e.key]);
    }
  };
  useEffect(() => { const h = (e) => keyRef.current && keyRef.current(e); document.addEventListener('keydown', h, true); return () => document.removeEventListener('keydown', h, true); }, []);
  const performSave = async (leave = null) => {
    if (busy || improving || !rootOf() || !draft && !onSaveLayout || requireAccount && !requireLogin()) return false;
    stopEdit();
    setBusy(true);
    try {
      if (await prepare?.() === false) return false;
      const r = rootOf();
      await r.__backgroundResolution;
      if (bgAdopting.current?.root === r) await bgAdopting.current.promise;
      const photo = r.getAttribute("data-bg") || r.getAttribute("data-bg-wait");
      const stored = (value) => tokenize(draft ? draft.tokenizeImages(value) : value);
      if (!onSaveLayout && photo && !stored(photo).startsWith("wmimg:")) {
        const address = /\.json#\d+$/.test(photo) ? await loadBg(photo) : resolveImg(photo) || photo;
        if (!address) throw new Error("배경 사진을 읽지 못했어요. 다시 시도해 주세요.");
        const id = await storeImage(address);
        bgEdited.current = true;
        r.removeAttribute("data-bg-wait");
        r.style.backgroundImage = 'url("' + imgUrl(id) + '")';
        r.setAttribute("data-bg", imgUrl(id));
      }
      if (r.hasAttribute("data-bg")) {
        await refreshBackground(r);
        const rendered = r.getAttribute("data-bg-rendered");
        if (!onSaveLayout && rendered && !stored(rendered).startsWith("wmimg:")) {
          const id = await storeImage(rendered);
          r.style.backgroundImage = 'url("' + imgUrl(id) + '")';
          r.setAttribute("data-bg-rendered", imgUrl(id));
        }
      }
      const repeatCount = visibleRepeatCards(r).length;
      if (r.hasAttribute("data-repeat-count")) {
        r.setAttribute("data-repeat-count", String(repeatCount));
        if (repeatCount !== initialRepeats.current) {
          if (r.getAttribute("data-layout-reflow") === initialStructure.current) r.removeAttribute("data-reflow-report");
          if (draft) for (const attr of ["data-tb", "data-img"]) [...r.querySelectorAll("[" + attr + "]")].forEach((el, i) => el.setAttribute(attr, String(i)));
        }
      }
      if (onSaveLayout) {
        const html2 = serialize(r, true);
        const history = hist.current;
        if (!autoSave || html2 !== history.source) {
          const edits = editedSlots(history.source, html2);
          const saved = await storeEditedLayout(html2, vals?.editedLayout?.images, putImage, resolveImg);
          await onSaveLayout({ ...saved, edits });
        }
        if (autoSave) history.source = html2;
        else hist.current = { u: [], r: [], source: null };
        setDirty(false);
        setLiveMove(false);
        setAsk(null);
        leave?.();
        return true;
      }
      let html = serialize(r);
      if (r.hasAttribute("data-slide-schema")) {
        const normalized = projectSlideSchema(captureSlideSchema(r));
        const stage = document.createElement("template");
        stage.innerHTML = normalized;
        html = serialize(stage.content.firstElementChild);
      }
      html = stored(html);
      const m = measure(r);
      const meta = myMeta({ ...src, name: name.trim() || src.name, p: part, text: m.text, title: m.title, nT: m.nT, nI: m.nI, pf: m.pf, when: src.when, kind: src.my.kind, file: src.my.file, page: src.my.page, from: src.my.from, batch: src.my.batch, at: src.my.at });
      if (r.hasAttribute("data-repeat-count")) {
        meta.pc = r.getAttribute("data-repeat-unit") === "card" ? 0 : Number(r.getAttribute("data-repeat-count"));
        meta.repeat = { count: Number(r.getAttribute("data-repeat-count")), unit: r.getAttribute("data-repeat-unit"), label: r.getAttribute("data-repeat-label") || "항목" };
        meta.prods = reflowProducts(r);
        meta.ind = src.ind || context.industry || null;
        meta.req = src.req || [];
        meta.sols = src.sols || [];
        meta.sol = src.sol || null;
        meta.p2 = src.p2 || null;
        meta.nT = r.querySelectorAll("[data-tb]").length;
        const slots = [...r.querySelectorAll("[data-img]")];
        meta.ik = slots.map((el) => el.getAttribute("data-kind") || "photo");
        meta.ih = slots.map((el) => el.getAttribute("data-hint") || "이미지");
        const placeholders = [...r.querySelectorAll("[data-tb]")].map((el) => el.textContent).filter((text) => /\[[^\]]+\]/.test(text));
        meta.ph = placeholders.length;
        meta.phs = placeholders.slice(0, 8);
        try {
          meta.my.reflow = JSON.parse(r.getAttribute("data-reflow-report"));
        } catch {
        }
      }
      draft.onSave(meta, html);
      hist.current = { u: [], r: [], source: null };
      setDirty(false);
      setAsk(null);
      leave?.();
      return true;
    } catch (e) {
      console.error(e);
      toast("저장하지 못했어요: " + (e?.message || e), "warn");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = (leave = null) => {
    if (saveTask.current) return saveTask.current;
    const task = performSave(leave).then((saved) => {
      failedSave.current = saved ? null : revision;
      return saved;
    }).finally(() => {
      if (saveTask.current === task) saveTask.current = null;
    });
    saveTask.current = task;
    return task;
};
  useEffect(() => {
    if (!autoSave || !dirty || editing || busy || improving || pick || backgroundPick || pointerEditing.current || failedSave.current === revision) return;
    const timer = setTimeout(() => {
      if (!pointerEditing.current) void save();
    }, 300);
    return () => clearTimeout(timer);
  }, [autoSave, dirty, editing, busy, improving, pick, backgroundPick, revision]);
  const confirmLeave = (leave = onClose) => {
    if (autoSave) {
      if (improving || pointerEditing.current || busy && !saveTask.current) return;
      stopEdit();
      if (saveTask.current || dirty) return save().then((saved) => {
        if (saved) return leave();
      });
      return leave();
    }
    if (busy || improving || ask) return;
    stopEdit();
    if (dirty) setAsk({ leave });
    else leave();
  };
  const close = () => confirmLeave();
  const applyReflow = (result) => {
    stopEdit();
 snap();
 restore(result.html);
    if (result.name && name === src?.name) setName(result.name);
};
  const elements = draft ? restoredElements(root, hostRef.current) : [];
  const activeElement = elements.find((item) => item.el === sel) || elements.find(({ el }) => el.matches("[data-img],table") && sel?.contains(el));
  const fr = sel && root ? frameOf(sel, root) : null;
  const frPos = fr && fr !== root ? posOf(fr) : null;
  const shownX = frPos ? (frPos.abs ? fr.offsetLeft : frPos.x) : 0, shownY = frPos ? (frPos.abs ? fr.offsetTop : frPos.y) : 0;
  const setNum = (key, v) => {
    if (!fr || !frPos || !isFinite(v)) return; snap();
    if (key === 'x') setPos(fr, frPos, v - shownX, 0);
    if (key === 'y') setPos(fr, frPos, 0, v - shownY);
    if (key === 'w') fr.style.width = pxs(Math.max(8, v));
    if (key === 'h') fr.style.height = pxs(Math.max(8, v));
    bump();
  };

  const colorRow = (cur, onPick, label, close2) => <div className="ed-colors" role="group" aria-label={label}>
    {[.../* @__PURE__ */ new Set([...palette.slice(0, 8), ...SWATCH])].slice(0, 14).map((c) => <button key={c} type="button" className={"ed-sw" + (cur === c ? " on" : "")} style={{ background: c }} title={c} aria-label={label + " " + c} onClick={() => {
    colSnap.current = false;
    onPick(c);
    colSnap.current = false;
    close2();
  }} />)}
    <label className="ed-sw ed-sw-custom" title="다른 색">
      <Icon name="plus" size={12} />
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(cur || "") ? cur : "#000000"} onFocus={() => {
    colSnap.current = false;
  }} onChange={(e) => onPick(e.target.value)} onBlur={() => {
    colSnap.current = false;
  }} aria-label={label + " 직접 고르기"} />
    </label>
  </div>;
  const blocked = busy || improving || disabled;
  const paletteButton = (color, onPick, label, swatchOnly = false) => <PalettePopup color={color} label={label} disabled={blocked} swatchOnly={swatchOnly}>
    {(close2) => colorRow(color, onPick, label, close2)}
  </PalettePopup>;
  const isSelectedImage = !!slot && !tb && !logo;
  const selectedDesign = !!(isSelectedImage || tb || logo || fillEl);
  const logoColor = logo ? normColor(getComputedStyle(logo).color) || SAMSUNG_BLUE : null;
  const toolbarNumber = (label, value, min, max, commit) => <input key={label + value} className="input num" type="number" min={min} max={max} defaultValue={value} aria-label={label} title={label} onKeyDown={(e) => {
    if (e.key === "Enter") e.currentTarget.blur();
  }} onBlur={(e) => {
    const input = e.currentTarget;
    const next = Number.isFinite(input.valueAsNumber) ? Math.min(max ?? Infinity, Math.max(min, input.valueAsNumber)) : value;
    input.value = next;
    if (next !== value) commit(next);
  }} />;
  const imageDimension = (label, prop) => <label className="ed-tool-field">
    {label}
    {toolbarNumber(label + " (px)", Math.round(posOf(slot)[prop]), 8, void 0, (next) => {
    snap();
    slot.style[prop === "w" ? "width" : "height"] = pxs(next);
    bump();
  })}
  </label>;
  const textEmphasis = <>
    <button type="button" className={"btn btn-sm btn-icon" + (isBold ? " on" : "")} aria-pressed={isBold} aria-label="굵게" title="굵게" onClick={() => textCss("fontWeight", isBold ? "400" : "700")}>
      <Icon name="bold" size={14} />
    </button>
    <button type="button" className={"btn btn-sm btn-icon" + (isItalic ? " on" : "")} aria-pressed={isItalic} aria-label="기울임" title="기울임" onClick={() => textCss("fontStyle", isItalic ? "normal" : "italic")}>
      <Icon name="italic" size={14} />
    </button>
  </>;
  const textAlignment = <div className="seg ed-align" role="group" aria-label="정렬">
    {[["left", "alignL", "왼쪽"], ["center", "alignC", "가운데"], ["right", "alignR", "오른쪽"]].map(([a, ic, lb]) => <button type="button" key={a} aria-pressed={align === a || a === "left" && /start/.test(align)} onClick={() => textCss("textAlign", a)} aria-label={lb + " 정렬"} title={lb + " 정렬"}>
      <Icon name={ic} size={14} />
    </button>)}
  </div>;
  const elementTools = (anchor) => <div className="ed-element-tools-position" key={selection.attribute + selection.value} style={{ "--ed-tools-offset": Math.max(0, anchor.l - 4) + "px", top: Math.max(4, anchor.t - 40) }}>
    <div className="ed-element-tools" role="toolbar" aria-label="선택한 요소 서식" onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onKeyDown={(e) => {
    if (e.key.startsWith("Arrow")) e.stopPropagation();
  }}>
      {isSelectedImage ? <>
        <button type="button" className="btn btn-sm btn-icon" onClick={() => openImage(slot)} aria-label="이미지 바꾸기" title="이미지 바꾸기">
          <Icon name="swap" size={15} />
        </button>
        {imageDimension("너비", "w")}
        {imageDimension("높이", "h")}
      </> : logo ? <>
        {paletteButton(logoColor, setLogoColor, "로고 색상", true)}
        <label className="ed-tool-field">너비{toolbarNumber("로고 너비 (px)", logo.offsetWidth, 8, 1280, (next) => {
    snap();
    sizeLogo(logo, next);
    bump();
  })}
        </label>
      </> : tb ? <>
        <label className="ed-tool-field" title="글자 크기(px)">
          <Icon name="type" size={14} />
          {toolbarNumber("글자 크기(px)", fontPx, 6, 300, (next) => textCss("fontSize", next))}
        </label>
        {paletteButton(tColor, setText, "글자 색", true)}
        {textEmphasis}
        {textAlignment}
      </> : paletteButton(fillColor, setFill, "채우기 색", true)}
    </div>
  </div>;
  const help = !preview && !renderEditor && <EditorHelp draft={!!draft} autoSave={autoSave} />;
  const undoButton = <button type="button" className={renderEditor ? "btn btn-sm btn-icon" : "btn"} disabled={blocked || !hist.current.u.length} aria-label="되돌리기" title="되돌리기" onClick={undo}>
    <Icon name="undo" size={15} />
    {!renderEditor && "되돌리기"}
  </button>;
  const redoButton = <button type="button" className="btn btn-sm btn-icon" disabled={blocked || !hist.current.r.length} onClick={redo} aria-label="다시 하기" title="다시 하기">
    <Icon name="redo" size={15} />
  </button>;
  const actions = !preview && (draft || onSaveLayout) && <div className="ed-stage-save">
    {undoButton}
    {!autoSave && <button type="button" className="btn btn-primary" disabled={blocked || renderEditor && !dirty} onClick={() => save()}>
      {busy ? <span className="spin" /> : <Icon name="check" size={15} />}저장</button>}
  </div>;
  const toolbar = <div className="ed-bar" inert={blocked ? "" : void 0} role="toolbar" aria-label={preview ? "미리보기 도구" : "편집 도구"}>
    {!preview && <>
      {!(draft || onSaveLayout) && <button className="btn btn-sm btn-icon" disabled={!hist.current.u.length} onClick={undo} aria-label="되돌리기" title="되돌리기">
        <Icon name="undo" size={15} />
      </button>}
      {redoButton}
      {!autoSave && <span className="ed-sep" />}
      <button className="btn btn-sm" onClick={addText}><Icon name="type" size={14} />글 상자</button>
      {raster && <button type="button" className="btn btn-sm" disabled={busy} onClick={changeRaster}>
        {raster.editable ? "편집 요소로 전환" : "원본 이미지로 전환"}
      </button>}
      <button className="btn btn-sm" onClick={addImage}><Icon name="image" size={14} />이미지 칸</button>
    </>}
    {originalImage && <button type="button" className="btn btn-sm" aria-pressed={showOriginal} onClick={() => setShowOriginal((value) => !value)}>원본 겹쳐 보기</button>}
    {draft && <button type="button" className="btn btn-sm" aria-pressed={showElements} onClick={() => setShowElements((value) => !value)}>요소 표시</button>}
    <span className="sp" />
    {sel ? <span className="ed-selname"><b>{KIND(sel)}</b> 선택됨{editing ? " · 입력 중" : ""}</span> : <span className="faint ed-selname">선택 없음</span>}
  </div>;
  const liveTarget = (target) => {
    const source = liveRoot();
    const slot2 = editableSlot(target, source);
    return slot2 ? pairedSlot(slot2, source, rootOf()) : null;
  };
  const livePointerDown = (e) => {
    if (e.target.closest("button,a") || !e.target.closest(".slide")) return;
    onPointerDown(e, liveTarget(e.target));
  };
  const liveHover = (e) => {
    if (e.pointerType === "touch" || e.buttons) {
      clearHover();
      return;
    }
    showHover(liveTarget(e.target));
  };
  const liveFocus = (e) => {
    if (!disabled && !busy && !improving) setSel(liveTarget(e.target));
  };
  const canvas = (width, live, draggable = true, showSlotModes = false, spatialForeground = false) => {
    const showLive = !!live && (!dirty || liveMove);
    return <div className={(renderEditor ? "ed-stage" : "ed-canvas") + (spatialForeground ? " ed-stage-foreground" : "")} style={width ? { width, aspectRatio: "16 / 9" } : void 0}>
      {!!live && <div ref={liveRef} className="ed-live-preview" hidden={!showLive} inert={!showLive || improving ? "" : void 0} onPointerDownCapture={draggable ? livePointerDown : void 0} onFocusCapture={draggable ? liveFocus : void 0} onPointerMoveCapture={draggable ? liveHover : void 0} onPointerLeave={draggable ? clearHover : void 0}>
        {live}
      </div>}
      <div ref={fitRef} className={"ed-fit" + (showLive ? " ed-fit-live" : "")} inert={blocked ? "" : void 0}>
        <div ref={boxRef} className={"ed-box" + (editing ? " typing" : "") + (hover ? " has-hover" : "")} style={{ width: Math.round(1280 * scale), height: Math.round(720 * scale) }} tabIndex={renderEditor ? -1 : void 0} onPointerMove={onHover} onPointerOver={onHover} onPointerLeave={clearHover} onPointerDown={(e) => onPointerDown(e)} onDoubleClick={preview ? void 0 : onDouble} onBlur={autoSave ? (e) => {
      if (e.target.isContentEditable) stopEdit();
    } : void 0} onKeyDown={onEditKey} onPaste={onPaste}>
          <div ref={hostRef} className={"ed-host" + (showSlotModes ? " slide-fix" : "")} inert={showLive && !spatialForeground ? "" : void 0} style={{ "--k": scale, transform: "scale(" + scale + ")" }} />
          {!showLive && !!omittedSlots?.length && <LayoutOmissionBorders host={hostRef} slots={omittedSlots} />}
          {showOriginal && originalImage && <img src={originalImage} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.42, pointerEvents: "none" }} />}
          {showElements && elements.map((item, i) => <div key={i} className={"ed-element-mark" + (activeElement === item ? " on" : "")} style={item.style} aria-hidden="true">
            <span className={item.labelInside ? "inside" : void 0}>{i + 1}{activeElement === item ? " · " + item.kind : ""}</span>
          </div>)}
          {guides?.x != null && <div aria-hidden="true" style={{ position: "absolute", left: guides.x, top: 0, bottom: 0, borderLeft: "1px solid #1428a0", pointerEvents: "none" }} />}
          {guides?.y != null && <div aria-hidden="true" style={{ position: "absolute", top: guides.y, left: 0, right: 0, borderTop: "1px solid #1428a0", pointerEvents: "none" }} />}
          {hover && <div className="ed-hover" data-hover-kind={hover.label} aria-hidden="true" style={{ left: hover.l, top: hover.t, width: hover.w, height: hover.h }}>
            {!renderEditor && <span className={"ed-hover-label" + (hover.edge ? " edge" : "")} style={{ top: hover.t < 24 ? 3 : -23 }}>
              <b>{hover.label}</b>
              <span>클릭하여 선택</span>
            </span>}
          </div>}
          {ov && <div className="ed-sel" style={{ left: ov.l, top: ov.t, width: ov.w, height: ov.h }} aria-hidden="true">
            {!renderEditor && !preview && !editing && (logo ? ["e", "w"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"]).map((d) => <span key={d} className={"ed-h " + d} onPointerDown={onHandle(d)} />)}
          </div>}
          {renderEditor && ov && selection && selectedDesign && !preview && !editing && !sel.closest(protectedSlots) && !slot?.closest(protectedSlots) && elementTools(ov)}
          {!renderEditor && agentOverlay}
          {ov && ov.inner && <div className="ed-sel inner" style={{ left: ov.inner.l, top: ov.inner.t, width: ov.inner.w, height: ov.inner.h }} aria-hidden="true" />}
        </div>
      </div>
      {renderEditor && agentOverlay}
    </div>;
  };
  const selectedAttribute = Object.values(slotAttribute).find((attribute) => sel?.hasAttribute(attribute));
  const selection = selectedAttribute ? { attribute: selectedAttribute, value: sel.getAttribute(selectedAttribute) } : null;
  const agentOverlay = improving && agentTargets.map(({ x, y, w, h }, i) => <div key={i} className="ed-agent-shimmer" aria-hidden="true" style={{ left: x / 12.8 + "%", top: y / 7.2 + "%", width: w / 12.8 + "%", height: h / 7.2 + "%" }} />);
  const sessionKey = JSON.stringify([identity, f, draft?.revision]);
  const agent = !preview && <LayoutPromptAgent floating={!!renderEditor} key={sessionKey} sessions={agentSessions.current} sessionKey={sessionKey} getRoot={rootOf} meta={src} context={context} selection={selection} disabled={busy || disabled} omittedSlots={omittedSlots} onApply={applyReflow} onBusy={setImproving} onTargets={setAgentTargets} findImages={findAgentImages} onPrepare={() => {
    stopEdit();
    return prepare?.();
  }} />;
  const clearSelection = () => {
    clearHover();
    setSel(null);
  };
  const selectedProperties = () => <div>
    {logo && <section className="ed-sec">
      <h4><Icon name="palette" size={14} />삼성 로고</h4>
      {paletteButton(logoColor, setLogoColor, "로고 색상")}
      <label className="ed-lbl">로고 너비 (px)<input key={logo.getAttribute("data-logo-slot") + ":" + logo.offsetWidth} className="input num" type="number" min="8" max="1280" defaultValue={logo.offsetWidth} onKeyDown={(e) => {
    if (e.key === "Enter") e.currentTarget.blur();
  }} onBlur={(e) => {
    const width = e.target.valueAsNumber;
    if (!Number.isFinite(width)) {
      e.target.value = logo.offsetWidth;
      return;
    }
    if (width === logo.offsetWidth) return;
    snap();
    sizeLogo(logo, width);
    e.target.value = logo.offsetWidth;
    bump();
  }} />
      </label>
    </section>}
    {tb && <section className="ed-sec">
      <h4><Icon name="type" size={14} />글</h4>
      <div className="ed-row">
        <div className="ed-num">
          <button className="btn btn-sm btn-icon" aria-label="글자 작게" onClick={() => textCss("fontSize", Math.max(6, fontPx - 2))}>
            <Icon name="minus" size={13} />
          </button>
          <input className="input num" type="number" min="6" max="300" value={fontPx} aria-label="글자 크기(px)" onChange={(e) => textCss("fontSize", Math.max(6, Number(e.target.value) || fontPx))} />
          <button className="btn btn-sm btn-icon" aria-label="글자 크게" onClick={() => textCss("fontSize", fontPx + 2)}>
            <Icon name="plus" size={13} />
          </button>
        </div>
        {textEmphasis}
      </div>
      {textAlignment}
      {paletteButton(tColor, setText, "글자 색")}
      {!editing && <button className="btn btn-sm" onClick={() => startEdit(tb)}><Icon name="edit" size={13} />글 고치기</button>}
    </section>}
    {slot && <section className="ed-sec">
      <h4><Icon name="image" size={14} />이미지 칸</h4>
      <div className="ed-row">
        <button className="btn btn-sm btn-primary" onClick={() => openImage(slot)}><Icon name="swap" size={13} />이미지 바꾸기</button>
      </div>
      <div className="seg" role="group" aria-label="맞춤">
        <button aria-pressed={!(slot.querySelector("img") || slot).style || (slot.querySelector("img") || slot).style.objectFit !== "contain"} onClick={() => imgFit("cover")}>칸 채우기</button>
        <button aria-pressed={((slot.querySelector("img") || slot).style || {}).objectFit === "contain"} onClick={() => imgFit("contain")}>전체 보이기</button>
      </div>
    </section>}
    {fillEl && <section className="ed-sec"><h4><Icon name="palette" size={14} />채우기</h4>{paletteButton(fillColor, setFill, "채우기 색")}</section>}
    {frPos && !logo && <section className="ed-sec">
      <h4><Icon name="move" size={14} />위치 · 크기 <span className="faint" style={{ fontWeight: "var(--weight-600)" }}>px</span></h4>
      <div className="ed-xywh">
        <label>X<input className="input num" type="number" value={Math.round(shownX)} onChange={(e) => setNum("x", Number(e.target.value))} />
        </label>
        <label>Y<input className="input num" type="number" value={Math.round(shownY)} onChange={(e) => setNum("y", Number(e.target.value))} />
        </label>
        <label>W<input className="input num" type="number" value={Math.round(frPos.w)} onChange={(e) => setNum("w", Number(e.target.value))} />
        </label>
        <label>H<input className="input num" type="number" value={Math.round(frPos.h)} onChange={(e) => setNum("h", Number(e.target.value))} />
        </label>
      </div>
    </section>}
    <section className="ed-sec">
      <h4><Icon name="layers" size={14} />정리</h4>
      <div className="ed-row wrap">
        <button className="btn btn-sm" onClick={front}><Icon name="front" size={13} />맨 앞으로</button>
        <button className="btn btn-sm" onClick={back}><Icon name="back" size={13} />맨 뒤로</button>
        <button className="btn btn-sm" onClick={duplicate}><Icon name="copy" size={13} />복제</button>
        <button className="btn btn-sm btn-ghost btn-danger" onClick={remove}><Icon name="trash" size={13} />지우기</button>
      </div>
      <button className="btn btn-sm btn-ghost" onClick={clearSelection}>선택 풀기</button>
    </section>
  </div>;
  const resetTheme = () => {
    setRecol(null);
    colSnap.current = false;
  };
  const themeColors = (close2) => recol ? <>
    <div className="ed-recol">
      <button type="button" className="btn btn-ghost btn-sm" onClick={resetTheme}><Icon name="chevL" size={13} />테마 색</button>
      <span className="ed-color-sample" style={{ background: recol }} aria-hidden="true" />
      <Icon name="arrowR" size={13} />
    </div>
    {colorRow(recol, doRecolor, "새 색", close2)}
  </> : <div className="ed-colors" role="group" aria-label="이 장의 색">
    {palette.map((c) => <button key={c} type="button" className="ed-sw" style={{ background: c }} title={c} aria-label={"바꿀 색 " + c} onClick={() => setRecol(c)} />)}
  </div>;
  const backgroundPhotoActions = (close2) => <>
    <button type="button" className="btn btn-sm" disabled={busy} onClick={() => {
    stopEdit();
    close2?.();
    setBackgroundPick(true);
  }}>
      <Icon name="image" size={14} />
      {hasBgPic ? "배경 사진 바꾸기" : "배경 사진 선택"}
    </button>
    {background.src && <details>
      <summary>배경 사진 효과</summary>
      <img className="ed-background-thumb" src={background.preview} alt={background.name} />
      <BackgroundEffects value={background.effects} disabled={busy} onChange={changeBackgroundEffects} onStart={() => {
    colSnap.current = false;
  }} onEnd={() => {
    colSnap.current = false;
  }} />
    </details>}
    {hasBgPic && <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
    close2?.();
    void removeBackground();
  }}>
      <Icon name="trash" size={13} />배경 사진 지우기</button>}
  </>;
  const menu = renderEditor && <PalettePopup key={identity + "/" + f} label="레이아웃 도구" disabled={busy || improving || disabled || !root} onClose={() => {
    setLayoutMenu("main");
    resetTheme();
  }}>
    {(close2) => <div className="ed-layout-menu">
      {layoutMenu === "main" ? <>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => {
    close2();
    addText();
  }}>
          <Icon name="type" size={14} />글 상자</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => {
    close2();
    addImage();
  }}>
          <Icon name="image" size={14} />이미지 칸</button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setLayoutMenu("background")}>
          <Icon name="palette" size={14} />배경<Icon name="chev" size={12} />
        </button>
        <button type="button" className="btn btn-sm btn-ghost" disabled={!palette.length} onClick={() => setLayoutMenu("theme")}>
          <Icon name="palette" size={14} />테마 색<Icon name="chev" size={12} />
        </button>
        {raster && <button type="button" className="btn btn-sm btn-ghost" onClick={() => {
    close2();
    void changeRaster();
  }}>
          {raster.editable ? "편집 요소로 전환" : "원본 이미지로 전환"}
        </button>}
        {originalImage && <button type="button" className="btn btn-sm btn-ghost" aria-pressed={showOriginal} onClick={() => {
    close2();
    setShowOriginal((value) => !value);
  }}>원본 겹쳐 보기</button>}
      </> : <>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => {
    setLayoutMenu("main");
    resetTheme();
  }}>
          <Icon name="chevL" size={14} />
          {layoutMenu === "theme" ? "테마 색" : "배경"}
        </button>
        {layoutMenu === "theme" ? themeColors(close2) : <>
          <div className="ed-layout-menu-colors"><span>배경색</span>{colorRow(bgColor, setBg, "배경색", close2)}</div>
          {backgroundPhotoActions(close2)}
        </>}
      </>}
    </div>}
  </PalettePopup>;
  const properties = <div className="ed-properties" inert={blocked ? "" : void 0}>
    {draft && <section className="ed-sec ed-restored">
      <h4>레이아웃 요소</h4>
      {elements.length ? <ul>
        {elements.map((item, i) => <li key={i}>
          <button type="button" aria-pressed={item === activeElement} disabled={busy || improving} onClick={() => {
    if (editing) stopEdit();
    clearHover();
    setSel(item.el);
  }}>
            <span className="num">{i + 1}</span>
            <b>{item.kind}</b>
            {item.description && <span className="ed-element-description" title={item.description}>{item.description}</span>}
          </button>
        </li>)}
      </ul> : <p className="ed-help">표시할 요소가 없어요.</p>}
    </section>}
    {!preview && (sel ? !renderEditor && selectedProperties() : <>
      <section className="ed-sec">
        <div className="ed-row wrap">
          {paletteButton(bgColor, setBg, "배경색")}
          <PalettePopup label="테마 색" disabled={!palette.length || blocked} onClose={resetTheme}>{themeColors}</PalettePopup>
        </div>
      </section>
      <section className="ed-sec">{backgroundPhotoActions()}</section>
    </>)}
  </div>;
  const pickedImage = pick?.matches("img") ? pick : pick?.querySelector("img");
  const pickedSrc = pickedImage?.getAttribute("data-fill") || pickedImage?.getAttribute("src");
  const pickedCurrent = pickedSrc ? { src: pickedSrc, name: pickedImage.alt, pid: pick.getAttribute("data-pid"), fit: pickedImage.style.objectFit } : null;
  const pickerProps = pick && { slot: { ...layoutImageSize(pick), i: Number(pick.dataset.img), kind: pick.dataset.kind || "photo", body: pick.dataset.body || "", hint: pick.dataset.hint || "" }, current: pickedCurrent, onPick: putImg, onClose: closeImage, ...imagePicker.candidates ? { anchor: displayedElement(pick) || pick, onMore: () => openImage(pick) } : {} };
  const overlays = <>
    {pickerProps && (renderImagePicker ? renderImagePicker(pickerProps, pick) : <ImagePicker {...pickerProps} />)}
    {backgroundPick && <BackgroundPicker context={backgroundContext} current={background} onPick={putBackground} onClose={() => setBackgroundPick(false)} />}
    {!autoSave && ask && <Modal size="ed-save-confirm" title="변경 내용을 저장할까요?" onClose={() => {
    if (!busy) setAsk(null);
  }} footer={<button className="btn btn-primary" disabled={busy || improving} data-autofocus onClick={() => save(ask.leave)}>
        {busy ? <span className="spin" /> : <Icon name="check" size={15} />}저장</button>}>
      <p>{draft ? "수정 내용을 복원된 레이아웃에 적용합니다." : "수정한 내용을 현재 제안서 장에 저장합니다."}</p>
    </Modal>}
  </>;
  if (renderEditor) return renderEditor({ menu, canvas, agent, actions: <>{undoButton}{redoButton}</>, clearSelection, overlays, close, confirmLeave, showCanvas: dirty && !liveMove, busy: busy || improving, improving });
  return <Modal size="sheet" onClose={close} bodyClass={"myed" + (preview ? " ed-preview" : "")} title={(preview ? "레이아웃 미리보기" : "레이아웃 수정") + " · " + (src?.name || "내 템플릿")} headerActions={help} footer={<><span className="sp" /><button className="btn" disabled={blocked} onClick={close}>닫기</button></>}>
    <div className="ed-main">{toolbar}{canvas()}{actions}</div>
    <aside className="ed-panel" aria-label={preview ? "레이아웃 요소" : "속성"}>
      <div className="ed-panel-scroll">{properties}</div>
      {agent}
    </aside>
    {overlays}
  </Modal>;
}

/* =========================================================
   찜 페이지 — favourites from any layout view; a filled sheet and the empty layout are kept apart
   ========================================================= */
export const favOrder = (favs) => [...favs.filter((x) => x.filled), ...favs.filter((x) => !x.filled)];
export function FavSections({ favs, cols, onOpen, hc }) {
  const groups = [
    { k: 'filled', title: '값이 채워진 장', sub: '글 · 사진 · 배경까지 들어간 장 — 제안서에 넣으면 그 값 그대로 들어가요', items: favs.filter((x) => x.filled) },
    { k: 'empty', title: '빈 레이아웃', sub: '값 없이 레이아웃만 — 제안서에서 새로 채워요', items: favs.filter((x) => !x.filled) },
  ].filter((g) => g.items.length);
  let n = 0;
  return (
    <div className="tl-sections my-secs fav-secs">
      {groups.map((g) => (
        <section key={g.k} className={'tl-grp fav-grp ' + (g.k === 'filled' ? 'h-teal' : 'h-slate')} aria-label={g.title}>
          <div className="tl-grp-h"><i className="dot" /><h2>{g.title}</h2><span className="num">{g.items.length}</span><p>{g.sub}</p></div>
          <div className="tl-grp-in">
            <div className="tl-grid" style={{ gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))' }}>
              {g.items.map((x) => {
                const i = n++; const l = L[x.f];
                return (
                  <button key={x.id} type="button" className={'tl-card fav-card ' + (x.filled ? 'filled' : 'empty')} data-f={x.f} onClick={() => { hc && hc.hide(); onOpen(i); }} aria-label={x.name + (x.filled ? ' (값 있음)' : ' (빈 레이아웃)') + ' 크게 보기'}
                    onMouseEnter={(e) => hc && hc.show(l, e.currentTarget, x.ov ? { ov: x.ov } : {})} onMouseLeave={() => hc && hc.hide()}>
                    <div className="tl-thumb"><FitSlide f={x.f} ov={x.ov || undefined} lazy /><FavButton f={x.f} ov={x.ov} from={x.from} /></div>
                    <div className="tl-info">
                      <div className="tl-name"><b>{l ? l.name : x.name}</b></div>
                      <p className="tl-when">{x.from || '찜'}</p>
                      <div className="tl-tags">
                        <span className={'tag fav-tag' + (x.filled ? ' filled' : '')}>{x.filled ? '값 있음' : '빈 레이아웃'}</span>
                        {l && PARTS[l.p] ? <span className={'tag pt ' + partHue(l.p)}>{PARTS[l.p].label}</span> : null}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
