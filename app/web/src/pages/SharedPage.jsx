import {FeedbackPopup} from '../components/feedback-popup.jsx';
import React, { lazy, useEffect, useState } from "react";
import { getBootstrap } from '../api/bootstrap.js';
import { requestJson } from "../api/client.js";
import { useStore, getProposal } from '../repositories/proposals.js';
import { connectShared } from '../services/sharing.js';
import { registerSharedAssets } from "../services/shared-assets.js";
import { ProposalScreen } from './ProposalPage.jsx';
const ProposalChat = lazy(() => import("./ProposalChatPage.jsx").then((m) => ({ default: m.ProposalChat })));

export function SharedPage({ token, go }) {
  const initial = getBootstrap().shared;
  const [snapshot, setSnapshot] = useState(() => initial?.token === token ? initial : null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (snapshot) return;
    const controller = new AbortController();
    requestJson("/api/storyboards/" + token, { signal: controller.signal }).then(setSnapshot, (failure) => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [token, snapshot, retry]);
  if (!snapshot) return <>
    <FeedbackPopup message={error} actionLabel="다시 시도" onAction={() => {
    setError("");
    setRetry((n) => n + 1);
  }} />
    <div className="boot"><b>공유 문서</b>{!error && <span className="spin" />}</div>
  </>;
  if (snapshot.kind === "chat") return <SharedChat snapshot={snapshot} go={go} />;
  return <SharedStoryboard token={token} snapshot={snapshot} go={go} />;
}
function SharedChat({ snapshot, go }) {
  const [proposal, setProposal] = useState(null);
  useEffect(() => {
    registerSharedAssets(snapshot.document);
    setProposal({ ...snapshot.document, id: "shared-chat-" + snapshot.token });
  }, [snapshot]);
  return proposal && <ProposalChat p={proposal} go={go} sharedChat={snapshot} />;
}
function SharedStoryboard({ token, snapshot, go }) {
  const [state, setState] = useState(null);
  useEffect(() => {
    return connectShared(token, { snapshot }).subscribe(setState);
  }, [token, snapshot]);
  const p = useStore(() => state?.proposalId ? getProposal(state.proposalId) : null);
  if (!p) return <>
    <FeedbackPopup message={state?.error} actionLabel="다시 시도" onAction={() => connectShared(token).refresh()} />
    <div className="boot"><b>공유 Storyboard</b>{!state?.error && <span className="spin" />}</div>
  </>;
  return <ProposalScreen key={p.id} p={p} go={go} />;
}
