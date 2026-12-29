import React, { useLayoutEffect, useRef, useState } from "react";
import { Slide } from "../domain/slides/Slide.jsx";
import { cancelPocElement } from "../services/poc-client.js";
import { Icon, toast } from "./common.jsx";
function elementRect(root, element) {
  const attr = element.kind === "image" ? "data-img" : "data-tb";
  const node = root.querySelector(`[${attr}="${CSS.escape(String(element.i))}"]`);
  if (!node) return null;
  const bounds = root.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  let rect = node.getBoundingClientRect();
  if (!rect.width || !rect.height) {
    const previous = node.style.cssText;
    node.style.setProperty("display", "block", "important");
    rect = node.getBoundingClientRect();
    node.style.cssText = previous;
  }
  if (!rect.width && !rect.height) return null;
  return { left: `${(rect.left - bounds.left) * 100 / bounds.width}%`, top: `${(rect.top - bounds.top) * 100 / bounds.height}%`, width: `${rect.width * 100 / bounds.width}%`, height: `${rect.height * 100 / bounds.height}%` };
}
function RetryOverlay({ element, rect, jobId }) {
  const [stopping, setStopping] = useState(false);
  const stop = async (event) => {
    event.stopPropagation();
    if (stopping) return;
    setStopping(true);
    try {
      await cancelPocElement(jobId, element.token);
    } catch {
      setStopping(false);
      toast("이 요소의 AI 채우기를 중단하지 못했어요.", "warn");
    }
  };
  return <div className="layout-element-retry shimmer" style={rect} aria-busy="true" data-element={element.kind + "-" + element.i}>
    <span className="layout-element-retry-count" aria-label={`재시도 ${element.count}회`}>{element.count}회</span>
    <button type="button" draggable={false} disabled={stopping} className="layout-element-retry-stop" aria-label="AI 채우기 중단" title="AI 채우기 중단" onClick={stop}>
      <Icon name="x" size={12} stroke={2.5} />
    </button>
  </div>;
}
export function ComposePreviewSlide({ elements, jobId, ...slide }) {
  const frame = useRef(null);
  const [rects, setRects] = useState({});
  const elementKey = (elements || []).map((element) => `${element.kind}:${element.i}:${element.token}`).join("|");
  useLayoutEffect(() => {
    if (!elementKey) return;
    const node = frame.current.querySelector(".slide");
    const update = () => setRects(Object.fromEntries(elements.map((element) => [element.token, elementRect(node, element)])));
    const size = new ResizeObserver(update);
    const content = new MutationObserver(update);
    size.observe(node);
    content.observe(node, { childList: true, subtree: true });
    update();
    return () => {
      size.disconnect();
      content.disconnect();
    };
  }, [elementKey, slide.ov, slide.width]);
  return <div ref={frame} className="layout-element-preview" style={{ width: slide.width }}>
    <Slide {...slide} lazy={!elementKey && slide.lazy} />
    {elements?.map((element) => rects[element.token] && <RetryOverlay key={element.token} element={element} rect={rects[element.token]} jobId={jobId} />)}
  </div>;
}
