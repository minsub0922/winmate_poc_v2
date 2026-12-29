import React, { useEffect, useId, useRef, useState } from "react";
import { Icon, Modal, toast } from "./common.jsx";
export function ImageCardShimmer({ cardClass, label, count = 1, placeholder }) {
  return <>
    <span className="sr" role="status" aria-busy="true">{label}</span>
    {Array.from({ length: count }, (_, index) => <div key={index} ref={index === 0 ? placeholder : void 0} className={cardClass + " image-card-shimmer"} aria-hidden="true">
      <span className="th"><span className="image-state-shimmer" /></span>
      <span className="c"><span className="image-state-shimmer" /></span>
    </div>)}
  </>;
}
export function LayoutImageGenerationCards({ cardClass, pending, onGenerate }) {
  const placeholder = useRef(null);
  useEffect(() => {
    if (pending) placeholder.current?.scrollIntoView({ block: "nearest" });
  }, [pending]);
  return <>
    <button type="button" className={cardClass + " layout-image-generate"} disabled={pending} onClick={onGenerate}>
      <span className="th"><Icon name="sparkle" size={24} /></span>
      <span className="c">AI 이미지 생성</span>
    </button>
    {pending && <ImageCardShimmer cardClass={cardClass} label="AI 이미지 생성 중" placeholder={placeholder} />}
  </>;
}
export function GeneratedImageCard({ children, onRegenerate, pending }) {
  return <div className="generated-image-option">
    {children}
    {onRegenerate && <button type="button" className="btn btn-icon layout-image-regenerate" aria-label="AI 이미지 재생성" title="AI 이미지 재생성" disabled={pending} onClick={onRegenerate}>
      <Icon name="refresh" size={14} />
    </button>}
  </div>;
}
export function RegenerateLayoutImage({ image, loadPrompt, onRegenerate, onClose, pending }) {
  const form = useId();
  const [prompt, setPrompt] = useState(image.prompt || "");
  const [loading, setLoading] = useState(!image.prompt);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (image.prompt) return;
    const controller = new AbortController();
    loadPrompt(controller.signal).then((value) => {
      if (!controller.signal.aborted) {
        setPrompt(value);
        setLoading(false);
      }
    }, () => {
      if (!controller.signal.aborted) {
        setError(true);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [image.prompt, loadPrompt]);
  const ready = !loading && !pending && !!prompt.trim();
  return <Modal size="layout-image-prompt" title="AI 이미지 재생성" onClose={onClose} footer={<>
      <button className="btn" onClick={onClose}>취소</button>
      <button type="submit" form={form} className="btn btn-primary" disabled={!ready}><Icon name="refresh" size={14} />재생성</button>
    </>}>
    <form id={form} onSubmit={(event) => {
    event.preventDefault();
    if (ready) onRegenerate(prompt.trim());
  }}>
      <label htmlFor={form + "-prompt"}>프롬프트</label>
      <div className="layout-image-prompt-field">
        <textarea id={form + "-prompt"} className="input" data-autofocus rows={6} maxLength={4e3} aria-busy={loading} readOnly={loading} value={prompt} onChange={(event) => {
    setPrompt(event.target.value);
    setError(false);
  }} />
        {loading && <span className="image-state-shimmer" aria-hidden="true" />}
      </div>
      {error && <LayoutImageGenerationError message="프롬프트를 불러오지 못했어요." />}
    </form>
  </Modal>;
}
export function LayoutImageGenerationError({ message }) {
  useEffect(() => {
    toast(message || "AI 이미지를 생성하지 못했어요. 다시 시도해 주세요.", "error", { title: "AI 이미지 생성", duration: 6500 });
  }, [message]);
  return null;
}
