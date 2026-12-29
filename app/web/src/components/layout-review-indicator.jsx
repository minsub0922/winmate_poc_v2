import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./common.jsx";
export function LayoutReviewActions({ missing, suggestions }) {
  return <>
    {!!missing.length && <LayoutReviewIndicator reasons={missing} />}
    {!!suggestions.length && <LayoutReviewIndicator reasons={suggestions} suggestion />}
  </>;
}
export function LayoutReviewIndicator({ reasons, suggestion = false }) {
  return <ListTooltip label={suggestion ? "추가 검토사항" : "검토 필요"} items={reasons} className={suggestion ? "layout-review-indicator layout-review-suggestion" : "layout-review-indicator"} tooltipClassName="layout-review-tooltip" tooltipProps={{ "data-suggestion": suggestion || void 0 }}>
    <Icon name={suggestion ? "sparkle" : "notice"} size={suggestion ? 19 : 21} stroke={suggestion ? 2 : 3} />
  </ListTooltip>;
}
export function ListTooltip({ label, items, className, tooltipClassName, tooltipProps, children, ...buttonProps }) {
  const [anchor, setAnchor] = useState(null);
  const button = useRef(null), tooltip = useRef(null), timer = useRef(null);
  const id = useId();
  const cancelHide = () => clearTimeout(timer.current);
  const show = () => {
    cancelHide();
    setAnchor(button.current.getBoundingClientRect());
  };
  const hideSoon = () => {
    cancelHide();
    timer.current = setTimeout(() => setAnchor(null), 180);
  };
  const opened = !!anchor;
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!opened) return;
    const closeTip = () => {
      clearTimeout(timer.current);
      setAnchor(null);
    };
    const outside = (e) => {
      if (!button.current?.contains(e.target) && !tooltip.current?.contains(e.target)) closeTip();
    };
    const scroll = (e) => {
      if (!(e.target instanceof Node) || !tooltip.current?.contains(e.target)) closeTip();
    };
    const key = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (tooltip.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
      closeTip();
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("resize", closeTip);
    window.addEventListener("scroll", scroll, true);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", closeTip);
      window.removeEventListener("scroll", scroll, true);
      document.removeEventListener("pointerdown", outside);
    };
  }, [opened]);
  const width = Math.min(340, window.innerWidth - 24);
  const below = anchor ? window.innerHeight - anchor.bottom - 20 : 0;
  const above = anchor ? anchor.top - 20 : 0;
  const placeAbove = below < Math.min(220, above);
  return <>
    <button {...buttonProps} ref={button} type="button" className={className} aria-label={label} aria-describedby={opened ? id : void 0} onMouseEnter={show} onMouseLeave={hideSoon} onFocus={show} onBlur={hideSoon} onClick={show}>
      {children}
    </button>
    {opened && createPortal(<div {...tooltipProps} ref={tooltip} id={id} className={tooltipClassName} role="tooltip" tabIndex={0} style={{ width, left: Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12)), maxHeight: Math.min(280, placeAbove ? above : below), ...placeAbove ? { bottom: window.innerHeight - anchor.top + 8 } : { top: anchor.bottom + 8 } }} onMouseEnter={cancelHide} onMouseLeave={hideSoon} onFocus={cancelHide} onBlur={hideSoon}>
      <strong>{label}</strong>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>, button.current?.closest(".pc-pop, .mback") || document.body)}
  </>;
}
