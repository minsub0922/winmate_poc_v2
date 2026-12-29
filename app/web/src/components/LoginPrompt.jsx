import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closeLogin, useSession } from '../api/session.js';
import { requestJson } from '../api/client.js';
import '../styles/login-prompt.css';
const recoveryKey = "winmate.passwordRecovery";
const receiptHeader = "X-Winmate-Recovery";
function readRecoveryRequest() {
  try {
    return JSON.parse(sessionStorage.getItem(recoveryKey));
  } catch {
    return null;
  }
}

export function LoginPrompt({ home }) {
  const { guest, modal } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState("");
  const [recoveryRequest, setRecoveryRequest] = useState(readRecoveryRequest);
  const [recovery, setRecovery] = useState(null);
  const card = useRef(null);
  const usernameInput = useRef(null);
  const visible = guest && (home || modal);
  const enteredUsername = username.trim();
  const currentRecovery = recovery?.username === enteredUsername ? recovery : null;
  const receipt = recoveryRequest?.username === enteredUsername ? recoveryRequest.receipt : "";
  useEffect(() => {
    if (!visible || modal || !card.current) return;
    const dock = card.current;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--login-dock-height", `${dock.getBoundingClientRect().height}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(dock, { box: "border-box" });
    return () => {
      observer.disconnect();
      root.style.removeProperty("--login-dock-height");
    };
  }, [visible, modal]);
  const saveRecoveryRequest = (request) => {
    setRecoveryRequest(request);
    try {
      if (request) sessionStorage.setItem(recoveryKey, JSON.stringify(request));
      else sessionStorage.removeItem(recoveryKey);
    } catch {
    }
  };
  useEffect(() => {
    if (!visible || !enteredUsername || !receipt) return;
    const controller = new AbortController();
    const check = async () => {
      if (document.hidden || busy) return;
      try {
        const status = await requestJson("/api/auth/password-reset?" + new URLSearchParams({ username: enteredUsername }), { signal: controller.signal, cache: "no-store", headers: { [receiptHeader]: receipt } });
        if (controller.signal.aborted) return;
        setRecovery({ ...status, username: enteredUsername });
      } catch {
      }
    };
    void check();
    const timer = setInterval(check, 4e3);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [visible, busy, enteredUsername, receipt]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement;
    const app = document.querySelector('.app');
    const oldInert = app?.inert;
    if (app) app.inert = true;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    card.current?.querySelector('input')?.focus();
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeLogin(); }
      if (e.key === 'Tab') {
        const fields = [...card.current.querySelectorAll('button:not(:disabled), input')];
        const first = fields[0], last = fields.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', key, true);
    return () => { if (app) app.inert = oldInert; document.body.style.overflow = oldOverflow; document.removeEventListener('keydown', key, true); previous?.focus?.(); };
  }, [modal]);
  if (!visible) return null;
  const submit = async (e) => {
    e.preventDefault();
 if (busy) return;
    setBusy("login");
 setError('');
    try {
      await requestJson("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      saveRecoveryRequest(null);
      setPassword("");
      window.location.reload();
    } catch (e2) {
      setError(e2.message);
      setBusy("");
    }
};
  const findPassword = async () => {
    if (busy) return;
    if (!enteredUsername) {
      setError("아이디를 입력해 주세요.");
      usernameInput.current.focus();
      return;
    }
    if (!window.confirm("운영자에게 알림이 갑니다. 전송하시겠습니까?")) return;
    setBusy("reset");
    setError("");
    try {
      const status = await requestJson("/api/auth/password-reset", { method: "POST", headers: { "Content-Type": "application/json", ...receipt && { [receiptHeader]: receipt } }, body: JSON.stringify({ username: enteredUsername }) });
      saveRecoveryRequest({ username: enteredUsername, receipt: status.receipt });
      setRecovery({ username: enteredUsername, pending: status.pending });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  };
  return createPortal(<div className={modal ? "login-layer" : "login-dock"} data-login-mode={modal ? "modal" : "dock"} onMouseDown={(e) => {
    if (modal && e.target === e.currentTarget) closeLogin();
  }}>
    <section className="login-card" ref={card} role={modal ? "dialog" : "region"} aria-modal={modal || void 0} aria-labelledby="login-prompt-title">
      {modal && <button className="login-close" aria-label="로그인 닫기" onClick={closeLogin}>×</button>}
      <span className="login-eyebrow">WELCOME TO WinMate</span>
      <h2 id="login-prompt-title">{modal ? "로그인하고 이어서 시작하세요" : "로그인하고 제안을 시작하세요"}</h2>
      <p>모든 기능을 자유롭게 둘러보세요.<br />{modal ? "제안서 작성 · AI 작업 · 파일 다운로드는 로그인 후 이용할 수 있어요." : "제안서 작성과 AI 작업은 로그인 후 이용할 수 있어요."}</p>
      <form onSubmit={submit}>
        <label htmlFor="login-username">아이디</label>
        <input ref={usernameInput} id="login-username" name="username" autoComplete="username" required maxLength={128} value={username} onChange={(e) => setUsername(e.target.value)} />
        <label htmlFor="login-password">비밀번호</label>
        <input id="login-password" name="password" type="password" autoComplete="current-password" required maxLength={1024} value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <div className="login-error" role="alert">{error}</div>}
        {currentRecovery?.approved ? <div className="login-recovery-status" role="status">비밀번호가 재설정되었습니다.</div> : currentRecovery?.pending && <div className="login-recovery-status" role="status">비밀번호 재설정을 요청했습니다. 관리자 승인을 기다려 주세요.</div>}
        <button className="btn btn-primary" type="submit" disabled={!!busy}>{busy === "login" ? "로그인 중…" : "로그인"}</button>
      </form>
      <button className="login-browse" type="button" disabled={!!busy} onClick={findPassword}>비밀번호 찾기</button>
      {modal && <button className="login-browse" onClick={closeLogin}>계속 둘러보기</button>}
    </section>
  </div>, document.body);
}
