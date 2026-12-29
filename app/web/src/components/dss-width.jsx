import React, { useRef, useState } from "react";
export function useDssWidth(key, min, fallback) {
  const storageKey = "winmate.storyboard.dss." + key;
  const [width, setWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isFinite(saved) && saved >= min) return saved;
    } catch {
    }
    return fallback;
  });
  return [width, (value) => {
    setWidth(value);
    try {
      localStorage.setItem(storageKey, String(value));
    } catch {
    }
  }];
}
export function DssWidthHandle({ className, label, measure, onResize }) {
  const drag = useRef(null);
  const resize = (value, min, max) => onResize(Math.round(Math.max(min, Math.min(value, max))));
  return <div className={"dss-width-handle " + className} role="separator" tabIndex={0} aria-orientation="vertical" aria-label={label} onPointerDown={(event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { ...measure(event.currentTarget), x: event.clientX, id: event.pointerId };
  }} onPointerMove={(event) => {
    const start = drag.current;
    if (start?.id !== event.pointerId || start.x === event.clientX && !start.moved) return;
    start.moved = true;
    resize(start.width + event.clientX - start.x, start.min, start.max);
  }} onLostPointerCapture={() => {
    drag.current = null;
  }} onKeyDown={(event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const { width, min, max } = measure(event.currentTarget);
    const value = { ArrowLeft: width - 16, ArrowRight: width + 16, Home: min, End: max }[event.key];
    resize(value, min, max);
  }} />;
}
