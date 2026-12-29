import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon, toast } from './common.jsx';
import { postJson } from '../api/client.js';
import { requireLogin } from '../api/session.js';
import { captureWorkContext, watchWorkFocus } from '../services/customer-voice-context.js';
import '../styles/customer-voice.css';

const snapshot = route => { try { return captureWorkContext(route); } catch (error) { return { captured_at: new Date().toISOString(), route: { name: route.name, id: route.id }, work: { type: route.name, id: route.id }, path: location.pathname, capture_error: error.message }; } };
function VoicePopup({ slot, anchor, text, onText, busy, error, onClose, onSend }) {
  const root = useRef(null), input = useRef(null), [position, setPosition] = useState({ left: 12, top: 12 });
  useLayoutEffect(() => {
    const place = () => {
      if (!slot.current || !root.current) return;
      const side = slot.current.closest('.sidebar').getBoundingClientRect(), button = slot.current.getBoundingClientRect(), popup = root.current.getBoundingClientRect();
      setPosition({ left: Math.max(12, Math.min(side.right + 12, innerWidth - popup.width - 12)), top: Math.max(12, Math.min(button.bottom - popup.height, innerHeight - popup.height - 12)) });
    };
    place(); const observer = new ResizeObserver(place); observer.observe(slot.current.closest('.sidebar')); observer.observe(root.current);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    input.current?.focus({ preventScroll: true });
    return () => { observer.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, []);
  useEffect(() => {
    const outside = event => { if (!root.current?.contains(event.target) && !anchor.current?.contains(event.target)) onClose(false); };
    const key = event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); onClose(true); }
    };
    document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key, true); };
  }, [onClose]);
  return createPortal(<section ref={root} id="customer-voice-popup" className="voice-popup" data-customer-voice role="dialog" aria-modal="false" aria-label="사용자님의 목소리" style={position}>
    <header>
      <div><span>WinMate FEEDBACK</span><h2>사용자님의 목소리</h2></div>
      <button type="button" className="btn btn-ghost btn-icon" aria-label="의견 창 닫기" onClick={() => onClose(true)}>
        <Icon name="x" size={17} />
      </button>
    </header>
    <p>사용 중 불편한 점이나 바라는 점을 알려주세요.</p>
    <form onSubmit={onSend}>
      <textarea ref={input} aria-label="고객 의견" placeholder="어떤 점을 개선하면 좋을까요?" value={text} onChange={(event) => onText(event.target.value)} maxLength={5e3} rows={6} disabled={busy} onKeyDown={(event) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) onSend(event);
  }} />
      {error && <p className="voice-error" role="alert">{error}</p>}
      <footer>
        <small>현재 작업 정보도 함께 전달됩니다.</small>
        <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()}>
          {busy ? <span className="spin" /> : <Icon name="arrowR" size={15} />}
          <span>{busy ? "보내는 중…" : "Send"}</span>
        </button>
      </footer>
    </form>
  </section>, document.body);
}

// 다른 화면이 이 창을 연다(대화의 「기능 요청하기」) — 글을 채워 열고, 보내면 onSent 를 부른다. kind 는 보낸 맥락에 함께 남는다(context.kind — 예: 'feature_request').
const openers = new Set();
/** → 창을 열었으면 true(사이드바가 없는 화면에서는 false) */
export function openCustomerVoice(request = {}) { for (const open of openers) open(request); return openers.size > 0; }

export function CustomerVoiceButton({ route }) {
  const slot = useRef(null), anchor = useRef(null), opened = useRef(null), pending = useRef(null), working = useRef(false), asked = useRef(null);
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [lift, setLift] = useState(false), [rect, setRect] = useState(null);
  useEffect(watchWorkFocus, []);
  useEffect(() => {
    const open = (request) => { asked.current = request; opened.current = snapshot(route); pending.current = null; setText(String(request.text || '').slice(0, 5000)); setError(''); setOpen(true); };
    openers.add(open);
    return () => { openers.delete(open); };
  }, [route]);
  // Keep the same sidebar button reachable while a full-screen work/editor dialog is open.
  useLayoutEffect(() => {
    let frame;
    const place = () => {
      frame = null;
      const box = slot.current?.getBoundingClientRect(); if (!box) return;
      const side = slot.current.closest('.sidebar').getBoundingClientRect(), width = Math.max(0, Math.min(box.width, side.right - box.left - 12));
      setRect(previous => previous && previous.left === box.left && previous.top === box.top && previous.width === width && previous.height === box.height ? previous : { left: box.left, top: box.top, width, height: box.height });
      setLift(!!document.querySelector('.mback,.guide-overlay'));
    };
    const schedule = () => { if (frame == null) frame = requestAnimationFrame(place); };
    const sidebar = slot.current.closest('.sidebar');
    place(); const observer = new ResizeObserver(schedule); observer.observe(sidebar); observer.observe(slot.current);
    // Thumbnail hydration/scrolling does not move this sidebar control. Reading
    // its geometry on every document mutation used to flush the whole page layout.
    const overlay = node => node.nodeType === 1 && (node.matches('.mback,.guide-overlay') || node.querySelector('.mback,.guide-overlay'));
    const mutations = new MutationObserver(records => {
      if (records.some(record => sidebar.contains(record.target) || [...record.addedNodes, ...record.removedNodes].some(overlay))) schedule();
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const scroll = event => { if (event.target === document || event.target?.contains?.(slot.current)) schedule(); };
    window.addEventListener('resize', schedule); window.addEventListener('scroll', scroll, true);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); mutations.disconnect(); window.removeEventListener('resize', schedule); window.removeEventListener('scroll', scroll, true); };
  }, []);
  const close = restore => { setOpen(false); if (restore) requestAnimationFrame(() => anchor.current?.focus({ preventScroll: true })); };
  const send = async event => {
    event?.preventDefault(); if (working.current || !text.trim()) return;
    if (!requireLogin()) { setOpen(false); return; }
    working.current = true; setBusy(true); setError('');
    if (!pending.current) pending.current = { submission_id: crypto.randomUUID?.() || 'voice_' + Date.now().toString(36) + Math.random().toString(36).slice(2), message: text.trim(),
      context: { version: 1, opened: opened.current, current: snapshot(route), ...(asked.current && asked.current.kind ? { kind: String(asked.current.kind).slice(0, 40) } : {}) } };
    try {
      await postJson('/api/customer-voice', pending.current);
      pending.current = null; setText(''); setOpen(false); toast('의견을 전달했어요. 감사합니다.');
      const request = asked.current; asked.current = null; if (request && request.onSent) request.onSent();
    } catch (failure) { setError(failure.message || '의견을 보내지 못했어요. 다시 시도해 주세요.'); if (failure.status === 401) setOpen(false); }
    finally { working.current = false; setBusy(false); }
  };
  const button = <button ref={anchor} type="button" data-customer-voice className={'sb-voice' + (lift ? ' lifted' : '') + (lift && rect?.width < 150 ? ' compact' : '')} style={lift ? rect : undefined}
    aria-label="사용자님의 목소리" title="사용자님의 목소리" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? 'customer-voice-popup' : undefined}
    onClick={() => { if (open) close(false); else { asked.current = null; opened.current = snapshot(route); setOpen(true); } }}>
    <Icon name="chat" size={18}/><span className="sb-tx">사용자님의 목소리</span>
  </button>;
  return <><div ref={slot} className="sb-voice-slot" data-customer-voice data-open={open}>{lift ? createPortal(button, document.body) : button}</div>
    {open && <VoicePopup slot={slot} anchor={anchor} text={text} onText={value => { pending.current = null; setText(value); setError(''); }} busy={busy} error={error} onClose={close} onSend={send}/>}</>;
}
