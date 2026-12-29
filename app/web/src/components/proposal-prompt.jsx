import React, { useCallback, useEffect, useRef, useState } from "react";
import { Icon, MentionEditor, toast } from "./common.jsx";
import { messageId } from "../domain/proposals/chat.js";
import { AttachmentCard } from "./attachment-card.jsx";
import { MAX_FILES, inspectChatFile } from "../services/proposal-chat/engine.js";
import "../styles/proposal-chat.css";
export const promptLength = (segs) => (segs || []).reduce((n, s) => n + (s.ref ? 2 : (s.t || "").trim().length), 0);
export function usePromptAttachments({ attach, canDrop = attach, routeReadErrors = false }) {
  const fileRef = useRef(null);
  const [files, setFiles] = useState([]);
  const readingFiles = useRef(/* @__PURE__ */ new Set());
  const [over, setOver] = useState(false);
  const dragExpiry = useRef(null);
  const clearDrag = useCallback(() => {
    clearTimeout(dragExpiry.current);
    setOver(false);
  }, []);
  useEffect(() => {
    if (!canDrop) {
      clearDrag();
      return;
    }
    const escape = (event) => {
      if (event.key === "Escape") clearDrag();
    };
    window.addEventListener("keydown", escape, true);
    window.addEventListener("dragend", clearDrag, true);
    window.addEventListener("drop", clearDrag, true);
    window.addEventListener("blur", clearDrag);
    return () => {
      clearTimeout(dragExpiry.current);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("dragend", clearDrag, true);
      window.removeEventListener("drop", clearDrag, true);
      window.removeEventListener("blur", clearDrag);
    };
  }, [canDrop, clearDrag]);
  useEffect(() => {
    const reading = readingFiles.current;
    if (!attach) setFiles([]);
    return () => {
      for (const ctrl of reading) ctrl.abort();
      reading.clear();
    };
  }, [attach]);
  const addFiles = (list) => {
    const picked = Array.from(list || []);
    const room = MAX_FILES - files.length;
    if (picked.length > room) toast(`파일은 한 번에 ${MAX_FILES}개까지 올릴 수 있어요.`, "warn");
    const added = picked.slice(0, room).map((file) => ({ id: messageId(), file, ctrl: new AbortController() }));
    setFiles((entries) => [...entries, ...added]);
    for (const { id, file, ctrl } of added) {
      readingFiles.current.add(ctrl);
      void inspectChatFile(file, { signal: ctrl.signal }).then((result) => {
        if (!ctrl.signal.aborted) setFiles((entries) => entries.map((entry) => entry.id === id ? { ...entry, result } : entry));
      }).finally(() => readingFiles.current.delete(ctrl));
    }
  };
  const removeFile = ({ id, ctrl }) => {
    ctrl.abort();
    setFiles((entries) => entries.filter((entry) => entry.id !== id));
  };
  const clearFiles = () => {
    for (const ctrl of readingFiles.current) ctrl.abort();
    setFiles([]);
    clearDrag();
  };
  let lock = "";
  if (files.some(({ result }) => !result)) lock = "첨부 파일을 분석하는 중이에요.";
  else if (!routeReadErrors && files.some(({ result }) => result.facts.unread)) lock = "분석에 실패한 첨부 파일을 빼거나 다시 첨부해 주세요.";
  const dropProps = { onDragOver(event) {
    if (!canDrop || !Array.from(event.dataTransfer?.types || []).includes("Files")) return;
    event.preventDefault();
    setOver(true);
    clearTimeout(dragExpiry.current);
    dragExpiry.current = setTimeout(clearDrag, 1e3);
  }, onDragLeave(event) {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) clearDrag();
  }, onDrop(event) {
    if (!canDrop || !event.dataTransfer?.files.length) return;
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  } };
  return { attach, files, fileRef, lock, over: canDrop && over, dropProps, addFiles, removeFile, clearFiles };
}
export function ProposalPrompt({ attachments, id, label, value, onChange, onSubmit, peek, placeholder, showFilePicker = true, children }) {
  const { attach, files, fileRef, addFiles, removeFile } = attachments;
  return <>
    {!!files.length && <ul className="pc-attachments" aria-label="올릴 파일">
      {files.map((entry) => <AttachmentCard key={entry.id} entry={entry} onRemove={removeFile} />)}
    </ul>}
    <div className="pc-comp-row">
      {attach && showFilePicker && <button type="button" className="pc-attach" aria-label="파일 첨부" title="파일 첨부" onClick={() => fileRef.current.click()}>
        <Icon name="paperclip" size={20} />
      </button>}
      {attach && showFilePicker && <input ref={fileRef} type="file" multiple hidden onChange={(event) => {
    addFiles(event.target.files);
    event.target.value = "";
  }} />}
      <MentionEditor id={id} label={label} value={value} onChange={onChange} onEnter={onSubmit} peek={peek} mentionOptions={{ includeAll: true }} placeholder={placeholder} />
      {children}
    </div>
  </>;
}
