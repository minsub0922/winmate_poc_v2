import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getBootstrap } from '../api/bootstrap.js';
import { postJson, requestJson } from "../api/client.js";
import { loadUi, saveUi } from '../repositories/proposals.js';
import { showLogin, useSession } from '../api/session.js';
import { Icon } from "./common.jsx";
import './profile-popup.css';
const systemTheme = "(prefers-color-scheme: dark)";
const getTheme = () => document.documentElement.dataset.theme || (matchMedia(systemTheme).matches ? "dark" : "light");
function ProfileTheme() {
  const [theme, setTheme] = useState(getTheme);
  useEffect(() => {
    const media = matchMedia(systemTheme);
    const update = () => setTheme(getTheme());
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  const choose = (value) => {
    document.documentElement.dataset.theme = value;
    setTheme(value);
    try {
      localStorage.setItem("winmate.theme", value);
    } catch {
    }
  };
  return <div className="profile-popup-theme" role="group" aria-label="화면 테마">
    <button type="button" aria-label="라이트 테마" aria-pressed={theme === "light"} onClick={() => choose("light")}>
      <Icon name="sun" size={18} stroke={1.8} />
    </button>
    <button type="button" aria-label="다크 테마" aria-pressed={theme === "dark"} onClick={() => choose("dark")}>
      <Icon name="moon" size={18} stroke={1.8} />
    </button>
  </div>;
}

function ProfilePopup({ anchor, user, username, onClose }) {
  const ref=useRef(null),working=useRef(false);
  const [position,setPosition]=useState({left:12,top:12});
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [editing, setEditing] = useState(false);
  const [changed, setChanged] = useState(false);
  const member = user?.role === "member";
  useLayoutEffect(()=>{
    const place=()=>{
      if(!anchor.current||!ref.current)return;
      const side=anchor.current.closest('.sidebar').getBoundingClientRect(),button=anchor.current.getBoundingClientRect(),popup=ref.current.getBoundingClientRect();
      setPosition({left:Math.max(12,Math.min(side.right+12,window.innerWidth-popup.width-12)),top:Math.max(12,Math.min(button.bottom-popup.height,window.innerHeight-popup.height-12))});
    };
    place();const observer=new ResizeObserver(place);observer.observe(anchor.current.closest('.sidebar'));observer.observe(ref.current);
    window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
    ref.current.focus({preventScroll:true});
    return()=>{observer.disconnect();window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
  },[]);
  useEffect(()=>{
    const outside=e=>{if(!ref.current?.contains(e.target)&&!anchor.current?.contains(e.target))onClose(false);};
    const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose(true);}};
    document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',outside);document.addEventListener('keydown',key,true);
    return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',outside);document.removeEventListener('keydown',key,true);};
  },[onClose]);
  const logout = async () => {
    if(working.current)return;
working.current=true;
setBusy(true);
setError('');
    try {
      const result = await requestJson("/api/auth/logout", { method: "POST" });
      if (!result.ok) throw new Error("로그아웃하지 못했습니다. 다시 시도해 주세요.");
      saveUi({ ...loadUi(), route: { name: "home" } });
      window.location.replace("/");
    } catch (error2) {
      setError(error2.message || "로그아웃하지 못했습니다. 다시 시도해 주세요.");
      working.current = false;
      setBusy(false);
    }
};
  const changePassword = async (event) => {
    event.preventDefault();
    if (working.current) return;
    const form = event.currentTarget;
    const { current_password, new_password, confirm_password } = Object.fromEntries(new FormData(form));
    if (new_password !== confirm_password) {
      setError("새 비밀번호 확인이 일치하지 않습니다.");
      form.elements.confirm_password.focus();
      return;
    }
    working.current = true;
    setBusy(true);
    setError("");
    try {
      await postJson("/api/activity/password", { current_password, new_password, confirm_password });
      form.reset();
      ref.current?.focus();
      setEditing(false);
      setChanged(true);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
      working.current = false;
    }
  };
  return createPortal(<section id="winmate-profile-popup" className="profile-popup" ref={ref} tabIndex={-1} role="dialog" aria-label="로그인 정보" style={position} data-telemetry-private>
    <div className="profile-popup-info">
      <span className="avatar" aria-hidden="true">{username.slice(0, 1).toUpperCase()}</span>
      <div className="profile-popup-account"><span>로그인 계정</span><strong>{username}</strong><small>로그인 중</small></div>
      <ProfileTheme />
    </div>
    {error && <p className="profile-popup-error" role="alert">{error}</p>}
    {changed && <p className="profile-popup-status" role="status">비밀번호를 변경했습니다.</p>}
    {editing ? <form className="profile-password-form" onSubmit={changePassword}>
      <label>현재 비밀번호<input name="current_password" type="password" autoComplete="current-password" required maxLength={1024} autoFocus />
      </label>
      <label>새 비밀번호<input name="new_password" type="password" autoComplete="new-password" required minLength={member ? 8 : 12} maxLength={1024} placeholder={member ? "8자 이상" : "12자 이상"} />
      </label>
      <label>새 비밀번호 확인<input name="confirm_password" type="password" autoComplete="new-password" required minLength={member ? 8 : 12} maxLength={1024} />
      </label>
      <div className="profile-popup-actions">
        <button type="button" className="profile-popup-logout" disabled={busy} onClick={() => {
    setEditing(false);
    setError("");
    ref.current.focus();
  }}>취소</button>
        <button type="submit" className="profile-popup-logout" disabled={busy}>{busy ? "변경 중…" : "변경"}</button>
      </div>
    </form> : <div className="profile-popup-actions">
      {user?.tracking_enabled && <button type="button" className="profile-popup-logout" disabled={busy} onClick={() => {
    setChanged(false);
    setEditing(true);
  }}>비밀번호 수정</button>}
      <button type="button" className="profile-popup-logout" disabled={busy} onClick={logout}>{busy ? "로그아웃 중…" : "로그아웃"}</button>
    </div>}
  </section>, document.body);
}

export function ProfileButton() {
  const {guest,modal}=useSession(),anchor=useRef(null),[open,setOpen]=useState(false);
  const user = getBootstrap().user;
  const username = guest ? "게스트" : user?.username || "로컬 계정";
  useEffect(()=>{if(guest||modal)setOpen(false);},[guest,modal]);
  const close=restore=>{setOpen(false);if(restore)requestAnimationFrame(()=>anchor.current?.focus({preventScroll:true}));};
  return <>
    <button ref={anchor} type="button" className="sb-foot" aria-label="유저 프로필" aria-haspopup="dialog" aria-expanded={!guest && open} aria-controls={!guest && open ? "winmate-profile-popup" : void 0} onClick={() => guest ? showLogin() : setOpen((value) => !value)}>
      <span className="avatar">{username.slice(0, 1).toUpperCase()}</span>
      <span className="sb-tx sb-me" style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: "var(--text-14px)", fontWeight: "var(--weight-600)" }}>{username}</div>
        <div style={{ fontSize: "var(--text-12px)", color: "var(--muted)" }}>{guest ? "로그인하고 시작하기" : "WinMate · 로컬"}</div>
      </span>
    </button>
    {!guest && open && <ProfilePopup anchor={anchor} user={user} username={username} onClose={close} />}
  </>;
}
