import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createReplyStream } from "../domain/simulation/reply-stream.js";
export const REPLY_WINDOW_MS = 300;
export const REPLY_FADE_MS = 550;
const DETAIL_OVERLAP_MS = 100;
const EMPTY = [];
export function useReplyPresentation(text, { animate, delay = 0, live = false, details = false, onReveal } = {}) {
  const stream = useRef(null);
  const [shown, setShown] = useState({ text: "", chunks: EMPTY });
  const [faded, setFaded] = useState("");
  const [detailsFor, setDetailsFor] = useState("");
  const chunks = animate && text ? shown.chunks : null;
  const revealing = !!chunks && (live || faded !== text || shown.text !== text);
  const detailsReady = !chunks || !live && shown.text === text && detailsFor === text;
  useEffect(() => {
    if (!animate) return;
    const delivery = createReplyStream({ windowMs: REPLY_WINDOW_MS, onText: (next) => {
      setShown((previous) => ({ text: next, chunks: next.startsWith(previous.text) ? [...previous.chunks, next.slice(previous.text.length)] : [next] }));
    } });
    stream.current = delivery;
    return () => {
      delivery.stop();
      stream.current = null;
    };
  }, [animate]);
  useEffect(() => {
    const delivery = stream.current;
    if (!animate || !delivery || !text) return;
    if (!delay) {
      delivery.push(text);
      return;
    }
    const timer = setTimeout(() => delivery.push(text), delay);
    return () => clearTimeout(timer);
  }, [animate, delay, text]);
  useEffect(() => {
    if (!animate || live || !text || shown.text !== text) return;
    const timer = setTimeout(() => setFaded(text), REPLY_FADE_MS);
    const detailsTimer = details ? setTimeout(() => setDetailsFor(text), REPLY_FADE_MS - DETAIL_OVERLAP_MS) : null;
    return () => {
      clearTimeout(timer);
      clearTimeout(detailsTimer);
    };
  }, [animate, live, details, shown.text, text]);
  useLayoutEffect(() => {
    if (chunks?.length) onReveal?.();
  }, [chunks, detailsReady, onReveal]);
  return { content: chunks ? chunks.map((chunk, index) => <span key={index} className="pc-stream-chunk">{chunk}</span>) : text, waiting: chunks?.length === 0, revealing, detailsReady };
}
export function useResultReply(text, animate, onReveal) {
  const [original, setOriginal] = useState(text || void 0);
  if (text && original === void 0) setOriginal(text);
  if (text && original && original !== text) setOriginal(null);
  return useReplyPresentation(text, { animate: animate && text === original, details: true, onReveal });
}
export function ReplyDetails({ reply, animate, children }) {
  if (!reply.detailsReady) return null;
  return <div className={animate ? "pc-result-content pc-result-reveal" : "pc-result-content"}>{children}</div>;
}
