// 요약 답의 「상세」 — 올린 파일에서 읽은 내용(파싱한 원본 글)과 그 파일 자체를 팝업으로 본다(사용자 지시 2026-11-27).
//   읽은 내용: 요구사항(자유형식)에 들어간 그 파일의 글 + 한도를 넘어 따로 보관한 뒷부분(services/attachment-sources.js)
//   원본 파일: 대화에 올릴 때 보관한 파일(repositories/chat-decks.js saveSourceFile — 첨부 기록의 blob). PDF 는 그대로, PPTX 는 장마다 그려 보여 주고,
//             그 밖의 형식은 내려받기만 한다. 보관하지 못한 파일(24MB 초과 · 예전 첨부)은 읽은 내용만 보인다.
import React, { useEffect, useMemo, useState } from 'react';
import { Icon, Modal } from './common.jsx';
import { FitSlide } from '../domain/slides/Slide.jsx';
import { registerLayout, unregisterLayout } from '../services/catalog.js';
import { segsText } from '../domain/proposals/table-seg.js';
import { loadAttachmentSource } from '../services/attachment-sources.js';
import { loadSourceFile } from '../repositories/chat-decks.js';
import { fileKind } from '../domain/review/parse.js';
import { restoreSlides } from '../services/file-parser/index.js';
import '../styles/sbview.css';

const PREVIEW_SLIDES = 80; // 팝업에서 그려 보이는 장 수
const TEXT_FILE = /\.(txt|md|csv|eml|json|log)$/i; // 글로 된 파일 — 원본의 글을 그대로 보여 준다
const RAW_CHARS = 200000;

/** 요구사항(자유형식) 안에서 이 파일이 차지한 글 — 그 파일의 출처 표시 다음부터 다음 출처 표시 앞까지 */
export function fileSpanText(segs, id) {
  const list = segs || [];
  const start = list.findIndex((s) => s && s.src === id);
  if (start < 0) return '';
  let end = list.findIndex((s, i) => i > start && s && s.src);
  if (end < 0) end = list.length;
  return segsText(list.slice(start + 1, end)).trim();
}

function ParsedText({ p, file }) {
  const inline = useMemo(() => fileSpanText(p.req.free, file.id), [p.req.free, file.id]);
  const [tail, setTail] = useState('');
  useEffect(() => {
    let on = true;
    setTail('');
    // 요구사항에 다 들어가지 못한 뒷부분(또는 글 전체를 따로 보관한 예전 첨부)
    if (file.tailChars || file.sourceKey || (!file.inlined && file.text)) loadAttachmentSource(file).then((text) => { if (on) setTail(String(text || '')); }, () => {});
    return () => { on = false; };
  }, [file.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const text = [inline, tail].filter(Boolean).join('\n\n');
  return (
    <div className="pc-src-text" role="tabpanel" aria-label="읽은 내용" data-src-panel="text">
      {text ? <pre>{text}</pre> : <p className="pc-src-none"><Icon name="doc" size={24} />{file.readError || '이 파일에서 읽은 글이 없어요'}</p>}
    </div>
  );
}

/** PPTX 를 장마다 그려 보인다 — 이 팝업 안에서만 쓰는 레이아웃으로 등록했다가 닫을 때 거둔다 */
function usePptxSlides(file, on) {
  const [state, setState] = useState({ status: 'idle', slides: [], note: '' });
  useEffect(() => {
    if (!on || !file) return void 0;
    let alive = true;
    const made = [], urls = [];
    setState({ status: "loading", slides: [], note: "" });
    (async () => {
      const prefix = "src" + Date.now().toString(36);
      const result = await restoreSlides(file, { id: prefix, maxSlides: PREVIEW_SLIDES, onProgress: ({ n, total, phase }) => {
        if (alive && total) setState((s) => ({ ...s, note: (phase === "slide" ? "장 " : "그림 ") + n + "/" + total }));
      } });
      if (!alive) return;
      const map = /* @__PURE__ */ new Map();
      for (const [id, blob] of result.images) {
        const url = URL.createObjectURL(blob);
        urls.push(url);
        map.set(id, url);
      }
      const slides = result.slides.filter((s) => !s.hidden).map((s) => {
        const f = "L_MY_SRC" + prefix + "_" + s.n;
        registerLayout({ f, name: s.title || s.n + "쪽", p: "", c: "MY" }, s.html.replace(/wmimg:([\w-]+)/g, (token, id) => map.get(id) || token));
        made.push(f);
        return { n: s.n, f };
      });
      if (alive) setState({ status: "ready", slides, note: "" });
    })().catch((error) => {
      if (alive) setState({ status: "error", slides: [], note: error.message || "파일을 그리지 못했어요." });
    });
    return () => {
      alive = false;
      for (const f of made) unregisterLayout(f);
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [file, on]);
  return state;
}

function OriginalFile({ record }) {
  const [file, setFile] = useState(undefined); // undefined: 찾는 중 · null: 없음
  useEffect(() => {
    let on = true;
    setFile(undefined);
    if (!record.blob) { setFile(null); return undefined; }
    loadSourceFile({ id: record.blob, name: record.name }).then((found) => { if (on) setFile(found || null); }, () => { if (on) setFile(null); });
    return () => { on = false; };
  }, [record.blob, record.name]);
  const kind = fileKind(record.name);
  const url = useMemo(() => (file ? URL.createObjectURL(kind === 'pdf' ? new Blob([file], { type: 'application/pdf' }) : file) : ''), [file, kind]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const deck = usePptxSlides(file, kind === 'pptx');
  // 글로 된 파일(txt · md · csv …)은 원본의 글을 그대로 보여 준다
  const plain = !!file && (TEXT_FILE.test(record.name) || /^text\//.test(file.type));
  const [raw, setRaw] = useState('');
  useEffect(() => { let on = true; setRaw(''); if (plain) file.text().then((text) => { if (on) setRaw(text.slice(0, RAW_CHARS)); }, () => {}); return () => { on = false; }; }, [file, plain]);
  if (file === undefined) return <div className="pc-src-file" role="tabpanel" aria-label="원본 파일" data-src-panel="file" aria-busy="true"><p className="pc-src-none"><span className="spin" aria-hidden="true" />파일을 불러오는 중</p></div>;
  if (!file) return <div className="pc-src-file" role="tabpanel" aria-label="원본 파일" data-src-panel="file"><p className="pc-src-none"><Icon name="file" size={24} />원본 파일이 보관되어 있지 않아요</p></div>;
  return (
    <div className="pc-src-file" role="tabpanel" aria-label="원본 파일" data-src-panel="file" data-src-kind={kind}>
      <div className="pc-src-fbar">
        <span className="pc-src-fname" title={record.name}><Icon name="file" size={14} />{record.name}</span>
        <a className="btn btn-sm" href={url} download={record.name} data-src-download=""><Icon name="download" size={14} />내려받기</a>
      </div>
      {kind === 'pdf' && <iframe className="pc-src-pdf" src={url} title={record.name} />}
      {kind === 'pptx' && (deck.status === 'ready'
        ? <div className="pc-src-slides">{deck.slides.map((s) => <div key={s.f} className="pc-src-slide" data-src-slide={s.n}><FitSlide f={s.f} ov={{ t: {}, img: {} }} lazy /><span className="n">{s.n}</span></div>)}</div>
        : <p className="pc-src-none">{deck.status === 'error' ? <><Icon name="alert" size={22} />{deck.note}</> : <><span className="spin" aria-hidden="true" />장을 그리는 중{deck.note ? ' · ' + deck.note : ''}</>}</p>)}
      {plain && raw && <div className="pc-src-raw"><pre>{raw}</pre></div>}
      {kind !== 'pdf' && kind !== 'pptx' && !(plain && raw) && <p className="pc-src-none"><Icon name="file" size={24} />이 형식은 내려받아 볼 수 있어요</p>}
    </div>
  );
}

/** 상세 팝업 — 첨부한 파일마다 「읽은 내용」 | 「원본 파일」 */
export function SourceDetailPopup({ p, onClose }) {
  const files = p.req.files || [];
  const [cur, setCur] = useState(files[0] ? files[0].id : null);
  const [tab, setTab] = useState('text');
  const record = files.find((f) => f.id === cur) || files[0];
  if (!record) return null;
  return (
    <Modal size="wide sbv pc-src-modal" bodyClass="mbody sbv-body pc-src-body" title="상세" sub={record.name} onClose={onClose}
      footer={<><span className="note">{record.note || ''}</span><span className="sp" /><button className="btn" onClick={onClose}>닫기</button></>}>
      <div className="sbv-bar">
        <div className="sbv-tabs" role="tablist" aria-label="보기">
          {[['text', '읽은 내용'], ['file', '원본 파일']].map(([key, label]) => (
            <button key={key} type="button" role="tab" className="sbv-tab" data-src-tab={key} aria-selected={tab === key} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
        {files.length > 1 && (
          <div className="pc-src-files" role="tablist" aria-label="첨부한 파일">
            {files.map((f) => <button key={f.id} type="button" role="tab" className="pc-src-pick" aria-selected={f.id === record.id} title={f.name} onClick={() => setCur(f.id)}><Icon name="file" size={13} /><span>{f.name}</span></button>)}
          </div>
        )}
      </div>
      {tab === 'text' ? <ParsedText p={p} file={record} /> : <OriginalFile key={record.id} record={record} />}
    </Modal>
  );
}
