import React, { useState } from "react";
import { Icon } from "./common.jsx";
export function LayoutRetryPreview({ pending, onRetry, children }) {
  const [submitting, setSubmitting] = useState(false);
  const busy = pending || submitting;
  async function retry() {
    if (busy) return;
    setSubmitting(true);
    try {
      await onRetry();
    } finally {
      setSubmitting(false);
    }
  }
  return <div className="layout-retry-preview" data-layout-retry-state={busy ? "retrying" : "error"} aria-busy={busy || void 0}>
    <div className="layout-retry-thumbnail" aria-hidden="true">{children}</div>
    {busy ? <span className="layout-retry-shimmer shimmer" aria-hidden="true" /> : <div className="layout-retry-overlay">
      {onRetry ? <button type="button" className="btn layout-retry-button" onClick={retry}><Icon name="refresh" size={15} />실패 · 다시 구성</button> : <span className="layout-retry-status">실패</span>}
    </div>}
  </div>;
}
