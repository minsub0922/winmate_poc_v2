import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from './common.jsx';
import { SimIcon } from "./sim-icon.jsx";
import { fillReady } from '../services/fill.js';
import { runLayoutEdit } from "../services/layout-prompt.js";
import { useWorkContext } from '../services/customer-voice-context.js';

const ISSUE = { no_omissions: "현재 시트에 채울 수 있는 누락 표시가 없어요.", no_evidence: "이 시트의 자료만으로 채울 수 있는 내용이 없어 원본을 유지했어요.", no_missing_images: "채울 수 있는 누락 이미지 칸이 없어요.", target_missing: "수정할 요소를 선택하거나 이름을 알려 주세요.", asset_missing: "요청한 이미지에 맞는 후보를 찾지 못했어요.", unsupported: "이 요청은 레이아웃 에이전트에서 지원하지 않아요.", split_reflow: "반복 영역 재배치와 개별 요소 수정은 나눠 요청해 주세요." };
export function LayoutPromptAgent({ getRoot, meta, context, selection, omittedSlots, sessions, sessionKey, disabled, onApply, onBusy, onPrepare, onTargets, findImages, floating = false }) {
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState(() => sessions?.get(sessionKey) || []);
  const turn = turns.at(-1);
  const followLatest = useRef(true);
  const setTurn = (update) => setTurns((items) => [...items.slice(0, -1), update(items.at(-1))]);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const taskRef = useRef(null), inputRef = useRef(null), transcript = useRef(null), latestTurn = useRef(null);
  const replyId = useId();
  const current = useRef(null);
  current.current = { getRoot, context };
  const contextKey = JSON.stringify(context);
  useWorkContext("layout_agent", () => ({ f: meta?.f, input, busy, reply: turn }));
  useLayoutEffect(() => () => taskRef.current?.abort(), []);
  useEffect(() => {
    if (!busy && turns.length) sessions?.set(sessionKey, turns);
  }, [busy, turns, sessions, sessionKey]);
  useLayoutEffect(() => {
    const el = inputRef.current;
    const resize = () => {
      el.style.height = "0px";
      if (el.value) el.style.height = `${el.scrollHeight}px`;
    };
    resize();
    let width = el.parentElement.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === el.parentElement.clientWidth) return;
      width = el.parentElement.clientWidth;
      resize();
    });
    observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, [input]);
  useLayoutEffect(() => {
    if (!expanded || !latestTurn.current || !transcript.current) return;
    const el = transcript.current, newest = latestTurn.current;
    const fitLatest = () => {
      el.style.setProperty("--ed-agent-turn-height", `${newest.getBoundingClientRect().height}px`);
      if (followLatest.current) el.scrollTop = el.scrollHeight;
    };
    fitLatest();
    const observer = new ResizeObserver(fitLatest);
    observer.observe(newest);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, turns.length]);
  const finish = (text, error = false) => setTurn((previous) => ({ ...previous, text, error }));
  const submit = async (event) => {
    event.preventDefault();
 const prompt = input.trim();
    if (!prompt || disabled || taskRef.current || !getRoot()) return;
    const task = new AbortController(), { signal } = task;
    taskRef.current = task;
    const clarification = turn?.clarification;
    const history = turns.slice(-10).map(({ prompt: prompt2, text, changes, appliedTargets }) => ({ request: prompt2.slice(0, 800), response: text.slice(0, 400), changes: appliedTargets && changes.join("\n").slice(0, 1e3), appliedTargets }));
    setInput("");
    setExpanded(true);
    setBusy(true);
    onBusy(true);
    followLatest.current = true;
    setTurns([...turns, { prompt, text: "수정할 요소를 찾는 중…", changes: [] }]);
    let appliedChanges = [];
    const progress = (text) => {
      if (!signal.aborted) finish(text);
    };
    const timeout = setTimeout(() => {
      if (taskRef.current !== task || signal.aborted) return;
      task.abort();
      taskRef.current = null;
      setBusy(false);
      onBusy(false);
      onTargets([]);
      finish("처리 시간이 길어져 중지했어요. 원본을 유지했어요.", true);
    }, 12e4);
    signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
    try {
      if (await onPrepare?.() === false) throw new Error("현재 레이아웃을 저장한 후 다시 요청해 주세요.");
      if (signal.aborted) return;
      const root = getRoot();
      if (!root) throw new Error("레이아웃이 바뀌었어요. 다시 요청해 주세요.");
      await Promise.all([fillReady(root), root.__backgroundResolution]);
      if (signal.aborted) return;
      const { plan, result } = await runLayoutEdit(root, { meta, context, selection, omittedSlots, prompt, clarification, history, signal, findImages, onProgress: progress, isCurrent: () => current.current.getRoot() === root && JSON.stringify(current.current.context) === contextKey, onActions: (changes, targets) => {
        if (signal.aborted) return;
        appliedChanges = changes;
        onTargets(targets);
      } });
      if (signal.aborted) return;
      if (plan.status !== "ready") {
        const issue = plan.issues[0];
        const reference = issue?.reference?.trim();
        const text2 = reference || ISSUE[issue?.code] || "수정할 내용을 조금 더 구체적으로 알려 주세요.";
        setTurn((previous) => ({ ...previous, changes: [], text: text2, clarification: plan.status === "needs_input" ? { request: clarification?.request || prompt, question: text2 } : null }));
        return;
      }
      if (current.current.getRoot() !== root || JSON.stringify(current.current.context) !== contextKey) throw new Error("레이아웃이 바뀌었어요. 다시 요청해 주세요.");
      onApply(result);
      const ids = new Set(plan.actions.flatMap((a) => a.targets));
      const appliedTargets = plan.evidence.nodes.filter((n) => ids.has(n.id)).map(({ type, slot, x, y }) => ({ type, slot, x, y }));
      const remaining = (plan.skippedText || 0) + (plan.skippedImages || 0);
      const text = remaining ? `${plan.actions.length}칸을 채웠어요. 나머지 ${remaining}칸은 그대로 두었어요.` : "레이아웃에 적용했어요.";
      setTurn((previous) => ({ ...previous, text, appliedTargets, changes: appliedChanges }));
    } catch (error) {
      if (!signal.aborted) finish(error.code === "invalid_output" ? "수정 내용을 확인할 수 없어 원본을 유지했어요." : /[가-힣]/.test(error.message || "") ? error.message : "요청을 처리하지 못했어요. 다시 시도해 주세요.", true);
    } finally {
      clearTimeout(timeout);
      if (taskRef.current === task) {
        taskRef.current = null;
        setBusy(false);
        onBusy(false);
        onTargets([]);
      }
    }
};
  const cancel = () => {
    taskRef.current?.abort();
    taskRef.current = null;
    setBusy(false);
    onBusy(false);
    onTargets([]);
    setTurn((previous) => ({ ...previous, changes: [], text: "작업을 중지했어요." }));
 inputRef.current?.focus();
};
  return <section className="ed-agent" aria-label="레이아웃 에이전트">
    {turn && <div className="ed-agent-popover">
      <button type="button" className="ed-agent-toggle" aria-expanded={expanded} aria-controls={replyId} onClick={() => {
    if (!expanded) followLatest.current = true;
    setExpanded(!expanded);
  }}>
        {busy && !expanded && <span className="spin" />}
        <span>최근 응답</span>
        <Icon name={expanded ? "chevD" : "chevU"} size={14} />
      </button>
      <div className="ed-agent-transcript" id={replyId} hidden={!expanded} ref={transcript} tabIndex={0} onKeyDown={(e) => {
    if (e.key.startsWith("Arrow")) e.stopPropagation();
  }} onScroll={({ currentTarget: el }) => {
    if (!el.hidden) followLatest.current = el.scrollHeight - el.scrollTop - el.clientHeight < 12;
  }}>
        {turns.map((item, index) => <div className="ed-agent-turn" key={index} ref={item === turn ? latestTurn : null}>
          <div className="pc-msg me"><p className="pc-b">{item.prompt}</p></div>
          <div className={"pc-msg bot" + (item.error ? " err" : "")}>
            <div className={"pc-b" + (item === turn ? " ed-agent-reply" : "")}>
              {!!item.changes.length && <ul>{item.changes.map((change, i) => <li key={i}>{change}</li>)}</ul>}
              <div role={item === turn ? "status" : void 0}>
                {item === turn && busy && <span className="spin" aria-hidden="true" />}
                {item.text}
              </div>
            </div>
          </div>
        </div>)}
      </div>
    </div>}
    <form className="ed-agent-form pc-comp pc-comp-row" onSubmit={submit}>
      <textarea ref={inputRef} className="pc-shared-input" rows={1} aria-label="레이아웃 수정 요청" placeholder={floating ? "프롬프트로 레이아웃 수정하기" : "레이아웃 수정 요청"} value={input} disabled={disabled} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) submit(e);
  }} />
      {busy ? <button type="button" className="pc-stop" onClick={cancel} aria-label="멈추기" title="멈추기"><SimIcon name="stop" size={12} /></button> : <button type="submit" className="pc-send" disabled={disabled || !input.trim()} aria-label="보내기" title="보내기">
        <SimIcon name="send" size={22} />
      </button>}
    </form>
  </section>;
}
