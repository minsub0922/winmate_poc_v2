import React, { useState, useRef } from 'react';
import { requireLogin } from '../api/session.js';
import { Modal, toast } from "./common.jsx";
import { fileKind } from "../domain/review/parse.js";
import { MAX_DOCUMENT_BYTES } from "../services/document-errors.js";
import { startReview, startProposalReview } from "../repositories/reviews.js";
import { getProposal } from "../repositories/proposals.js";

export function useFileDrop(onFiles) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  return {
    over,
    bind: {
      onDragEnter: (e) => { if (!Array.from(e.dataTransfer.types || []).includes('Files')) return; e.preventDefault(); depth.current++; setOver(true); },
      onDragOver: (e) => { if (!Array.from(e.dataTransfer.types || []).includes('Files')) return; e.preventDefault(); },
      onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (!depth.current) setOver(false); },
      onDrop: (e) => { e.preventDefault(); depth.current = 0; setOver(false); if (e.dataTransfer.files && e.dataTransfer.files.length) onFiles(e.dataTransfer.files); },
    },
  };
}
export function checkFiles(files) {
  const list = Array.from(files || []);
  const ok = list.filter((f) => ['pptx', 'pdf', 'docx', 'txt'].includes(fileKind(f.name)));
  if (!ok.length) {
    const lg = list.find((f) => fileKind(f.name) === "legacy");
    toast(lg ? `${lg.name} 형식은 읽을 수 없어요 · PPTX · PDF · DOCX로 저장해서 올려 주세요` : "PPTX · PPT · PDF · DOCX · TXT 파일을 올려 주세요", "warn");
    return null;
  }
  const big = ok.find((f) => f.size > MAX_DOCUMENT_BYTES);
  if (big) {
    toast(big.name + " 파일이 너무 커요. 파일당 60MB 이하로 용량을 줄이거나 나누어 올려 주세요.", "warn");
    return null;
  }
  return ok.slice(0, 2);
}
export function useReviewStart(go) {
  const [pending, setPending] = useState(null);
  const starting = useRef(false);
  const onFiles = (files) => {
    if (pending || !requireLogin()) return;
    const selected = checkFiles(files);
    if (selected) {
      starting.current = false;
      setPending({ files: selected });
    }
  };
  const onProposal = (proposalId) => {
    if (pending || !requireLogin()) return;
    const proposal = getProposal(proposalId);
    if (proposal) {
      starting.current = false;
      setPending({ proposalId, title: proposal.title });
    }
  };
  const cancel = () => setPending(null);
  const begin = () => {
    if (!pending || starting.current) return;
    starting.current = true;
    try {
      const id = pending.files ? startReview(pending.files) : startProposalReview(pending.proposalId);
      if (id) {
        setPending(null);
        go({ name: "review", id });
      } else starting.current = false;
    } catch (error) {
      starting.current = false;
      toast(error.message, "warn");
    }
  };
  const confirmation = pending && <Modal title="제안서 검토를 시작할까요?" size="narrow" onClose={cancel} footer={<>
      <button type="button" className="btn" data-autofocus onClick={cancel}>취소</button>
      <button type="button" className="btn btn-primary" onClick={begin}>검토 시작</button>
    </>}>
    <p>선택한 {pending.files ? "파일" : "제안서"}로 검토를 시작합니다.</p>
    {pending.files ? <ul>{pending.files.map((file, index) => <li key={index}>{file.name}</li>)}</ul> : <p><strong>{pending.title || "제목 없는 제안서"}</strong></p>}
  </Modal>;
  return { onFiles, onProposal, confirmation };
}
