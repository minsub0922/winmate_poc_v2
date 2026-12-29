import React, { useEffect, useId, useState } from 'react';
import { ensureShared, connectShared, publishChat } from "../services/sharing.js";
import { sharedIdentity, storyboardUrl } from '../services/shared-path.js';
import { copyText } from '../platform/runtime.js';
import { Icon, Modal, toast } from './common.jsx';

export function useStoryboardSharing(p) {
  const [state, setState] = useState({ status: 'loading', snapshot: null });
  const [retry, setRetry] = useState(0);
  const identity = sharedIdentity(p);
  useEffect(() => {
    let alive = true, unsubscribe, subscribed;
    const subscribe = session => {
      if (!alive || subscribed === session) return;
      unsubscribe?.(); subscribed = session; unsubscribe = session.subscribe(setState);
    };
    if (identity) subscribe(connectShared(identity.id, { id: p.id }));
    else setState({ status: 'loading', snapshot: null });
    ensureShared(p).then(session => {
      subscribe(session);
    }).catch(error => { if (alive) setState({ status: 'offline', error: error.message, snapshot: null }); });
    return () => { alive = false; unsubscribe?.(); };
  }, [p.id, identity?.id, retry]);
  useEffect(() => {
    if (state.status !== 'offline') return;
    const reconnect = () => setRetry(x => x + 1);
    const timer = setTimeout(reconnect, 5000);
    window.addEventListener('online', reconnect);
    return () => { clearTimeout(timer); window.removeEventListener('online', reconnect); };
  }, [state.status, p._share?.token, retry]);
  return { ...state, retry: () => setRetry(x => x + 1) };
}

const STATUS = { loading: '공유 링크 준비 중…', saving: '변경 저장 중…', synced: '동기화됨', conflict: '변경 충돌', blocked: '저장되지 않은 변경', offline: '연결 확인 필요' };

export function StoryboardSharing({ p, sharing, dialogOnly = false, onClose }) {
  const [dialog, setDialog] = useState(dialogOnly);
  const [error, setError] = useState('');
  const statusId = useId();
  const snapshot = sharing.snapshot;
  const identity = sharedIdentity(p) || sharedIdentity(snapshot);
  const token = identity?.id;
  const url = storyboardUrl(identity);
  const unavailable = !url || sharing.httpStatus === 404;
  const notice = unavailable || sharing.status === 'offline' || !!sharing.error;
  const statusText = [STATUS[sharing.status], sharing.error].filter(Boolean).join('\n');
  const close = () => { setDialog(false); onClose?.(); };
  const share = async () => {
    setDialog(true); setError('');
    if (unavailable) { sharing.retry?.(); return; }
    try { await copyText(url); toast('Storyboard 공유 링크를 복사했어요'); }
    catch { setError('링크를 선택해 직접 복사해 주세요.'); }
  };
  const resolve = async (keep) => {
    try {
      await connectShared(token).resolve(keep);
    } catch (error2) {
      setError(error2.message);
    }
};
  return <>
    {!dialogOnly && <>
      <span className="storyboard-share-control" title={statusText || "공유 링크 복사"} tabIndex={unavailable ? 0 : void 0} aria-describedby={notice ? statusId : void 0}>
        <button className="btn btn-sm" onClick={share} aria-describedby={notice ? statusId : void 0}>
          <Icon name="link" size={15} />공유{notice && <Icon name="alert" size={14} className="share-alert" />}
        </button>
        {notice && <span id={statusId} className="sr">{statusText}</span>}
      </span>
    </>}
    {dialog && <Modal size="narrow" title="Storyboard 공유" onClose={close} sub="공유받은 사람은 읽기 전용으로 열고, 수정할 때는 자신의 Storyboard를 만들 수 있어요." footer={<>
        <span className="sp" />
        <button className="btn" onClick={close}>닫기</button>
        <button className="btn btn-primary" disabled={unavailable} onClick={share}>링크 복사</button>
      </>}>
      {sharing.status === "loading" && <p role="status">공유 링크를 준비하고 있어요.</p>}
      {sharing.status === "offline" && <div role="alert"><p>{sharing.error}</p><button className="btn btn-sm" onClick={sharing.retry}>다시 시도</button></div>}
      {sharing.status === "offline" && url && <p className="muted">저장된 공유 링크는 복사할 수 있어요. 최신 변경은 연결이 복구되면 동기화됩니다.</p>}
      <label className="field">
        <span>공유 링크</span>
        <input className="input" readOnly value={url} aria-label="공유 링크" onFocus={(e) => e.target.select()} />
      </label>
      {sharing.conflict && <>
        <p>{sharing.error}</p>
        <div className="share-conflict-actions">
          <button className="btn btn-sm" onClick={() => resolve(false)}>서버 변경 사용</button>
          <button className="btn btn-sm" disabled={!snapshot?.canEdit || unavailable} onClick={() => resolve(true)}>내 변경 반영</button>
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </Modal>}
  </>;
}
export function ChatSharing({ p, dialogOnly = false, onClose }) {
  const [dialog, setDialog] = useState(dialogOnly);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => {
    setDialog(false);
    onClose?.();
  };
  const share = async () => {
    if (busy) return;
    setDialog(true);
    setBusy(true);
    setError("");
    try {
      const link = storyboardUrl(await publishChat(p));
      setUrl(link);
      try {
        await copyText(link);
        toast("대화 공유 링크를 복사했어요");
      } catch {
        setError("링크를 선택해 직접 복사해 주세요.");
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };
  return <>
    {!dialogOnly && <button className="btn btn-sm" type="button" onClick={share} data-login-required><Icon name="link" size={15} />공유</button>}
    {dialog && <Modal size="narrow" title="대화 공유" onClose={close} sub="공유받은 사람은 대화를 읽고 자신의 히스토리에서 이어갈 수 있어요." footer={<>
        <span className="sp" />
        <button className="btn" onClick={close}>닫기</button>
        <button className="btn btn-primary" disabled={busy} onClick={share}>링크 복사</button>
      </>}>
      <label className="field">
        <span>공유 링크</span>
        <input className="input" readOnly value={url} aria-label="공유 링크" onFocus={(event) => event.target.select()} />
      </label>
      {busy && <p role="status">공유 링크를 준비하고 있어요.</p>}
      {error && <p role="alert">{error}</p>}
    </Modal>}
  </>;
}
