import {FeedbackPopup} from '../components/feedback-popup.jsx';
import React, { useEffect, useState } from 'react';
import { requestJson } from '../api/client.js';
import { showLogin, useSession } from "../api/session.js";
import { withDeadline } from "../api/deadline.js";
import { getProposal, sharedProposal } from '../repositories/proposals.js';
import { accountSyncReady } from '../repositories/account-sync.js';
import { registerSharedAssets } from "../services/shared-assets.js";

/** Restore a direct owner URL on a browser that does not yet have its history. */
export function HistoryPage({ id }) {
    const { guest } = useSession();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (guest) return;
    const controller = new AbortController();
    setError("");
    withDeadline(async (signal) => {
      await accountSyncReady();
      if (signal.aborted || getProposal(id)) return;
      const snapshot = await requestJson("/api/history/" + encodeURIComponent(id), { signal });
      if (!signal.aborted && !getProposal(id)) {
        registerSharedAssets(snapshot.document);
        sharedProposal(snapshot, id);
      }
    }, 12e3, { signal: controller.signal }).catch((error2) => {
      if (!controller.signal.aborted) setError(error2.message);
    });
    return () => controller.abort();
  }, [id, retry, guest]);
  const message = guest ? "로그인 후 이용할 수 있어요." : error;
  return <>
    <FeedbackPopup message={message} actionLabel={guest ? "로그인" : "다시 시도"} onAction={guest ? showLogin : () => setRetry((x) => x + 1)} />
    <div className="boot"><b>제안서 히스토리</b>{!message && <span className="spin" />}</div>
  </>;
}
