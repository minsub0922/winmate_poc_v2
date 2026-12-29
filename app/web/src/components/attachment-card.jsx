import React, { useEffect, useId, useRef, useState } from "react";
import { DeleteButton, Icon, toast } from "./common.jsx";
import { copyText } from "../platform/runtime.js";
import "../styles/proposal-chat.css";
function AttachmentError({ name, message }) {
  const id = useId();
  const wrapper = useRef(null), trigger = useRef(null), copying = useRef(false);
  const [position, setPosition] = useState(null);
  const [copied, setCopied] = useState(false);
  const show = () => {
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    setPosition({ width, left, bottom: window.innerHeight - rect.top + 5 });
  };
  const hide = () => {
    setPosition(null);
    setCopied(false);
  };
  useEffect(() => {
    if (!position) return;
    const escape = (event) => {
      if (event.key !== "Escape") return;
      if (wrapper.current.contains(document.activeElement)) trigger.current.focus({ preventScroll: true });
      hide();
    };
    const outside = (event) => {
      if (!wrapper.current.contains(event.target)) hide();
    };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [position]);
  const copy = async () => {
    copying.current = true;
    try {
      await copyText(message);
      setCopied(true);
    } catch {
      toast("오류 메시지를 복사하지 못했어요.", "warn");
    } finally {
      copying.current = false;
    }
  };
  return <div ref={wrapper} className="pc-attachment-error-wrap" onMouseEnter={show} onFocus={show} onMouseLeave={(event) => {
    if (!event.currentTarget.querySelector(":focus-visible")) hide();
  }} onBlur={(event) => {
    const element = event.currentTarget;
    if (!copying.current && !element.contains(event.relatedTarget) && !element.matches(":hover")) hide();
  }}>
    <button ref={trigger} type="button" className="pc-attachment-error" aria-label={`${name} 첨부 오류`} aria-haspopup="dialog" aria-expanded={!!position} aria-controls={position ? id : void 0} aria-describedby={position ? id + "-message" : void 0} onClick={show}>!</button>
    {position && <div className="pc-attachment-error-tip" id={id} role="dialog" aria-label="첨부 오류" aria-describedby={id + "-message"} style={position}>
      <span id={id + "-message"}>{message}</span>
      <button type="button" className="pc-attachment-error-copy" onClick={copy} aria-label={copied ? "오류 메시지 복사됨" : "오류 메시지 복사"} title={copied ? "오류 메시지 복사됨" : "오류 메시지 복사"}>
        <Icon name={copied ? "check" : "copy"} size={13} />
      </button>
    </div>}
  </div>;
}
export function AttachmentCard({ entry, onRemove, sent = false, removeDisabled, confirmation, children }) {
  const { file, result } = entry;
  const [brokenPreview, setBrokenPreview] = useState(false);
  const saved = sent ? entry : null;
  const state = sent ? "ready" : !result ? "reading" : result.error ? "error" : "ready";
  const name = saved?.name || file.name;
  const ext = saved?.type || result?.facts.type || name.match(/\.([^.]+)$/)?.[1]?.toLowerCase() || "file";
  const tone = /^(pdf|pptx?|pptm|ppsx)$/.test(ext) ? "red" : /^(docx?|docm)$/.test(ext) ? "blue" : /^(xlsx?|xlsm|csv|tsv)$/.test(ext) ? "green" : "neutral";
  const preview = brokenPreview ? "" : saved?.preview || result?.preview;
  const excerpt = saved?.excerpt || result?.record?.fullText?.replace(/<!--[^>]*-->\s*|^#+\s+/gm, "").trim().slice(0, 180);
  return <li className="pc-attachment" data-file-state={state}>
    <div className="pc-attachment-card" aria-busy={state === "reading" || void 0} title={state === "reading" ? "파일 분석 중입니다." : void 0}>
      {state !== "error" && (state === "reading" || preview || excerpt) && <div className={"pc-attachment-thumb" + (state === "reading" ? " shimmer" : "")} aria-hidden="true">
        {preview ? <img src={preview} alt="" onError={() => setBrokenPreview(true)} /> : excerpt && <span>{excerpt}</span>}
      </div>}
      <div className="pc-attachment-details">
        <div className="pc-attachment-type" data-tone={tone}>
          <Icon name="doc" size={16} />
          <small>{ext}</small>
          {state === "error" && <AttachmentError name={name} message={result.error} />}
        </div>
        <span className="pc-attachment-name" title={state === "reading" ? void 0 : name}>{name}</span>
        {children}
      </div>
    </div>
    {!sent && onRemove && (confirmation ? <DeleteButton className="pc-attachment-remove" aria-label={name + " 빼기"} disabled={removeDisabled} confirmation={confirmation} onClick={() => onRemove(entry)}>
      <Icon name="x" size={13} />
    </DeleteButton> : <button type="button" className="pc-attachment-remove" aria-label={name + " 빼기"} disabled={removeDisabled} onClick={() => onRemove(entry)}>
      <Icon name="x" size={13} />
    </button>)}
  </li>;
}
