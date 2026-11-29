// 채팅 로직 관리 — 대화형 제안서의 라우팅 종류 · 판단 기준 · 답(others 포함) · 프롬프트 · 문턱을 정한다. 저장한 값으로 실제 앱이 동작한다.
//   왼쪽: 종류 목록(기본 · 라우팅 · 더한 종류) — 레이아웃 관리의 레이아웃 목록처럼. 라우팅 종류마다 스위치가 있다.
//   오른쪽: 고른 종류의 흐름(단계마다 누가 하는가)과 그 단계가 쓰는 값. 두 분기(Decision · LLM)가 있는 단계는 분기마다 탭 —
//     그 분기만 쓰는 값, 「입력」(모델에게 실제로 보내는 것: Decision 은 question_type · 지시 · 보기 · state / LLM 은 지시 · 프롬프트 · 형식),
//     「결과」(그 호출을 실제 모델로 돌린 답과, 실제 코드가 그 답에서 읽어 낸 것).
//   스위치(켜기 · 끄기)는 누르는 즉시 그 값만 저장된다(POST /switch) — 앱이 바로 따른다. 글 · 숫자는 「저장」을 눌러야 저장된다.
//   「입력」 · 「결과」 · 「시험」(발화 하나를 실제 모델로)은 저장하지 않은 값(초안)으로 돈다.
//   값의 규칙 · 종류 · 흐름은 서버가 준다(GET /admin/api/chat-logic — app/api/chat_logic.py FIELDS · outline). 화면은 그 목록대로 입력칸을 그린다.
//   설명 글은 두지 않는다(이름 · 값 · 표식만 — 사용자 지시 2026-11-16).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, Loading, ErrorBox, Toggle, Modal } from './components';
import { Icon } from './icons';
import { useApp } from './context';
import './chat-logic.css';

const BY = { decision: 'Decision · LLM', llm: 'LLM', fixed: '정해진 문장', search: '검색', app: '앱' };
const BY_ICON = { decision: 'route', llm: 'spark', fixed: 'file', search: 'search', app: 'box' };
const BRANCH = { decision: 'Decision', llm: 'LLM' };
const EXAMPLE_NAME = { brief: '요구사항', rfp: 'RFP 첨부', deck: '기존 제안서 첨부' };
const get = (doc, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), doc);
const put = (doc, path, value) => {
  const [head, ...rest] = path.split('.');
  return { ...doc, [head]: rest.length ? put(doc[head] || {}, rest.join('.'), value) : value };
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const newKey = () => 'c_' + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
const SITUATIONS = [['intake', '처음'], ['ready', '요구사항을 받은 뒤'], ['done', '장표를 만든 뒤'], ['file', '파일 확인을 기다리는 중'], ['deck_use', '활용 방법을 기다리는 중']];
const ANSWER_NAME = { file_yes: '파일 종류가 맞다', file_fix: '다른 종류라고 바로잡음', confirm_file: '첨부 파일 확인' };
const JUDGE = { decision: 'Decision', llm: 'LLM', rule: '규칙', user: '버튼' };
const pretty = (value) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2));
const num = (value) => (typeof value === 'number' ? value.toFixed(2) : '—');
// 한 단계에 딸린 값 전부 — 두 분기가 함께 쓰는 값, 분기마다의 값, Decision 분기의 스위치
const stepPaths = (step) => [...(step.fields || []), ...Object.values(step.branches || {}).flatMap((b) => [...(b.switch ? [b.switch] : []), ...b.fields])];

async function request(method, body, path = '') {
  const response = await fetch('/admin/api/chat-logic' + path, { method, credentials: 'same-origin', ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  if (response.status === 401) location.assign('/login.html?next=' + encodeURIComponent(location.pathname));
  return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) };
}

function Lines({ value, spec, onChange }) {
  const rows = Array.isArray(value) ? value : [];
  const fixed = spec.min_items === spec.max_items;
  return (
    <div className="cl-lines">
      {rows.map((row, i) => (
        <div key={i} className="cl-line">
          <input value={row} maxLength={spec.max} aria-label={spec.label + ' ' + (i + 1)} onChange={(e) => onChange(rows.map((x, j) => (j === i ? e.target.value : x)))} />
          {!fixed && rows.length > spec.min_items && <IconButton icon="close" label="지우기" onClick={() => onChange(rows.filter((_, j) => j !== i))} />}
        </div>
      ))}
      {!fixed && rows.length < spec.max_items && <button type="button" className="cl-add" onClick={() => onChange([...rows, ''])}><Icon name="plus" size={14} />추가</button>}
    </div>
  );
}

function Examples({ value, spec, onChange }) {
  const rows = Array.isArray(value) ? value : [];
  const free = Object.keys(EXAMPLE_NAME).filter((k) => !rows.some((r) => r.kind === k));
  return (
    <div className="cl-lines">
      {rows.map((row, i) => (
        <div key={row.kind} className="cl-line">
          <span className="cl-kind">{EXAMPLE_NAME[row.kind] || row.kind}</span>
          <textarea rows={Math.max(1, Math.ceil(String(row.text || '').length / 70))} value={row.text} maxLength={spec.max} aria-label={(EXAMPLE_NAME[row.kind] || row.kind) + ' 질문'} placeholder="@{product:id}" onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, text: e.target.value.replace(/\n/g, ' ') } : x)))} />
          <IconButton icon="close" label="지우기" onClick={() => onChange(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      {free.map((kind) => <button key={kind} type="button" className="cl-add" onClick={() => onChange([...rows, { kind, text: '' }])}><Icon name="plus" size={14} />{EXAMPLE_NAME[kind]}</button>)}
    </div>
  );
}

/** 값 하나 — 종류에 맞는 입력칸. 기본값과 다르면 「기본값」으로 되돌릴 수 있다. 스위치(bool)는 누르는 즉시 저장된다 */
function FieldRow({ spec, value, base, problem, onChange }) {
  const changed = !same(value, base);
  const id = 'cl-' + spec.path.replace(/\W/g, '-');
  return (
    <div className={'cl-field' + (problem ? ' bad' : '') + (spec.type === 'bool' ? ' inline' : '')} data-field={spec.path} data-changed={changed || undefined}>
      <div className="cl-field-head">
        <label htmlFor={id}>{spec.label}</label>
        {changed && <button type="button" className="cl-reset" onClick={() => onChange(base)}>기본값</button>}
      </div>
      {spec.type === 'bool' && <Toggle checked={!!value} onChange={onChange} label={spec.label} />}
      {spec.type === 'number' && <input id={id} type="number" min={spec.min} max={spec.max} step={spec.step || 'any'} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />}
      {spec.type === 'line' && <input id={id} value={value ?? ''} maxLength={spec.max} onChange={(e) => onChange(e.target.value)} />}
      {spec.type === 'text' && <textarea id={id} value={value ?? ''} maxLength={spec.max} rows={Math.min(14, Math.max(2, Math.ceil(String(value || '').length / 78) + String(value || '').split('\n').length - 1))} onChange={(e) => onChange(e.target.value)} />}
      {spec.type === 'lines' && <Lines value={value} spec={spec} onChange={onChange} />}
      {spec.type === 'examples' && <Examples value={value} spec={spec} onChange={onChange} />}
      {problem && <p className="cl-problem" role="alert">{problem}</p>}
    </div>
  );
}

/** 흐름 — 단계마다 누가 하는가(Decision · LLM / LLM / 정해진 문장 / 검색 / 앱). 값이나 모델 호출이 딸린 단계를 누르면 아래에 뜬다 */
function Flow({ steps, at, onPick, marks, off }) {
  return (
    <ol className="cl-flow" aria-label="흐름">
      {steps.map((step, i) => (
        <li key={i}>
          <button type="button" className={'cl-node ' + step.by + (i === at ? ' active' : '')} aria-pressed={i === at} disabled={!stepPaths(step).length && !step.custom && !step.preview} data-step={step.name} data-changed={marks[i] || undefined} onClick={() => onPick(i)}>
            <span className="cl-node-icon"><Icon name={BY_ICON[step.by]} size={14} /></span>
            <span className="cl-node-text"><strong>{step.name}</strong><small data-by="">{step.branches && off(step) ? BY.llm : BY[step.by]}</small></span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** 관리자가 더한 종류 — 바로 답한다: 이름 · 판단 기준 · 답(정해진 문장 | LLM 이 쓴다) · 버튼 */
function CustomEditor({ item, step, onChange, onFlip }) {
  const edit = (patch) => onChange({ ...item, ...patch });
  if (step === 0) return (
    <div className="cl-fields">
      <div className="cl-field"><div className="cl-field-head"><label htmlFor="cl-c-label">이름</label></div><input id="cl-c-label" value={item.label} maxLength={30} onChange={(e) => edit({ label: e.target.value })} /></div>
      <div className="cl-field"><div className="cl-field-head"><label htmlFor="cl-c-when">판단 기준</label></div><textarea id="cl-c-when" rows={3} value={item.when} maxLength={900} onChange={(e) => edit({ when: e.target.value })} /></div>
    </div>
  );
  return (
    <div className="cl-fields">
      <div className="cl-field"><div className="cl-field-head"><span>답</span></div>
        <div className="cl-seg" role="radiogroup" aria-label="답">
          {[['fixed', '정해진 문장'], ['llm', 'LLM 작성']].map(([mode, name]) => <button key={mode} type="button" role="radio" aria-checked={item.mode === mode} className={item.mode === mode ? 'on' : ''} onClick={() => edit({ mode })}>{name}</button>)}
        </div>
      </div>
      <div className="cl-field"><div className="cl-field-head"><label htmlFor="cl-c-text">{item.mode === 'fixed' ? '답 문장' : '답에 담을 내용'}</label></div>
        <textarea id="cl-c-text" rows={3} value={item.text} maxLength={item.mode === 'fixed' ? 160 : 600} onChange={(e) => edit({ text: e.target.value })} /></div>
      <div className="cl-field inline"><div className="cl-field-head"><span>버튼</span></div><Toggle checked={!!item.button} onChange={(button) => onFlip('button', button)} label="버튼" /></div>
    </div>
  );
}

function Part({ name, value }) {
  return <div className="cl-part"><h5>{name}</h5><pre className="cl-pre" data-part={name}>{pretty(value)}</pre></div>;
}

/** Decision 의 질문 하나 — question_type · 지시 · 보기(choice: 보기마다 설명 / score: 단계 / noul: 예 · 아니오) */
function Question({ id, q }) {
  const criteria = q.criteria;
  const rows = Array.isArray(criteria) ? criteria.map((c, i) => [String(i), c]) : criteria && typeof criteria === 'object' ? Object.entries(criteria) : [];
  return (
    <div className="cl-q" data-question={id}>
      <div className="cl-q-head"><code>{id}</code><span className={'cl-qtype ' + q.type} data-qtype={q.type}>{q.type}</span></div>
      {typeof q.instructions === 'string' ? <p className="cl-q-text">{q.instructions}</p> : <pre className="cl-pre flat">{pretty(q.instructions)}</pre>}
      {rows.length > 0 && <ul className="cl-criteria">{rows.map(([key, text]) => <li key={key}><b>{key}</b><span>{String(text)}</span></li>)}</ul>}
    </div>
  );
}

/** Decision 의 답 하나 — choice: 고른 보기 · 확신 · 보기마다 확률 / score: 확률 가중 단계 · 단계마다 확률 / noul: 예일 확률 */
function Answer({ id, a }) {
  const type = a.type || (a.choice !== undefined ? 'choice' : a.score !== undefined ? 'score' : 'noul');
  const probs = a.probabilities && typeof a.probabilities === 'object' ? Object.entries(a.probabilities) : type === 'noul' && typeof a.noul === 'number' ? [['true', a.noul]] : [];
  const head = type === 'choice' ? String(a.choice) : num(type === 'score' ? a.score : a.noul);
  const top = type === 'choice' ? String(a.choice) : type === 'score' ? String(Math.round(a.score)) : 'true';
  return (
    <div className="cl-answer" data-answer={id}>
      <div className="cl-q-head"><code>{id}</code><span className={'cl-qtype ' + type}>{type}</span><b data-answer-value="">{head}</b>{typeof a.confidence === 'number' && <em>confidence {num(a.confidence)}</em>}</div>
      {probs.length > 0 && (
        <div className="cl-bars">
          {probs.map(([key, value]) => (
            <span key={key} className={'cl-prob' + (key === top ? ' top' : '')} data-prob={key}><i style={{ width: Math.round(Number(value || 0) * 100) + '%' }} /><b>{a.legend && a.legend[key] ? key + ' · ' + a.legend[key] : key}</b><em>{num(Number(value || 0))}</em></span>
          ))}
        </div>
      )}
    </div>
  );
}

/** 모델 호출 하나 — 「입력」(보내는 그대로)과 「결과」(실행하면 실제 모델의 답 · 실제 코드가 그 답에서 읽어 낸 것) */
function CallView({ call, result, onRun }) {
  const llm = call.by === 'llm';
  const questions = Object.entries(call.questions || {});
  const out = result && result.data;
  const outcome = (out && out.outcome) || {};
  const meta = llm ? [call.model, 'temperature ' + call.temperature, 'max_tokens ' + Number(call.max_output_tokens).toLocaleString('ko-KR')] : [call.model, call.api];
  return (
    <div className="cl-call" data-call={call.by} data-stage={call.stage}>
      <section className="cl-io" data-io="in" aria-label="입력">
        <header><h4>입력</h4><code>{meta.filter(Boolean).join(' · ')}</code></header>
        {llm ? (
          <>
            {call.system && <Part name="지시" value={call.system} />}
            <Part name="프롬프트" value={call.prompt} />
            <Part name="형식" value={call.schema} />
          </>
        ) : (
          <>
            <div className="cl-part"><h5>questions<span>{questions.length}</span></h5><div className="cl-qs">{questions.map(([id, q]) => <Question key={id} id={id} q={q} />)}</div></div>
            <div className="cl-part"><h5>question_type</h5>{Object.entries(call.question_types || {}).map(([type, text]) => <p key={type} className="cl-qdef"><span className={'cl-qtype ' + type}>{type}</span><span>{text}</span></p>)}</div>
            <Part name="state" value={call.state} />
          </>
        )}
      </section>
      <section className="cl-io" data-io="out" aria-label="결과">
        <header><h4>결과</h4>{out && !out.error && <code>{[out.model, typeof out.ms === 'number' ? out.ms.toLocaleString('ko-KR') + ' ms' : ''].filter(Boolean).join(' · ')}</code>}
          <Button icon="play" busy={!!(result && result.busy)} data-run="" onClick={onRun}>실행</Button></header>
        {out && out.error && <p className="cl-problem" role="alert" data-run-error="">{out.error}</p>}
        {out && !out.error && (
          <>
            <div className="cl-part"><h5>답</h5>
              {llm ? <pre className="cl-pre" data-part="답">{pretty(out.data)}</pre> : Object.entries(out.answers || {}).map(([id, a]) => <Answer key={id} id={id} a={a || {}} />)}
            </div>
            <div className="cl-part" data-outcome={outcome.llm ? 'llm' : outcome.problem ? 'problem' : 'out'}><h5>반영</h5>
              {outcome.llm ? <span className="cl-chip">LLM 분기로</span> : outcome.problem ? <p className="cl-problem">{outcome.problem}</p> : <pre className="cl-pre flat" data-part="반영">{pretty(outcome.out)}</pre>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/** 시험 — 발화 하나를 실제 모델로: 어느 종류로 가는지 · 누가 판단했는지(Decision 의 확신) · 답 */
function TryDialog({ draft, labelOf, close }) {
  const [situation, setSituation] = useState('intake');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true); setError(''); setOut(null);
    const res = await request('POST', { logic: draft, message, situation }, '/try').catch(() => ({ ok: false, data: {} }));
    setBusy(false);
    if (res.ok) setOut(res.data); else setError(res.data.detail || '시험하지 못했습니다.');
  };
  const probs = out && out.decision && out.decision.probabilities ? out.options.map((k) => [k, Number(out.decision.probabilities[k] || 0)]) : [];
  return (
    <Modal title="시험" close={close} footer={<><Button onClick={close}>닫기</Button><Button variant="primary" icon="play" busy={busy} disabled={!message.trim()} data-try-run="" onClick={run}>시험</Button></>}>
      <div className="cl-try">
        <div className="cl-seg wrap" role="radiogroup" aria-label="상황">
          {SITUATIONS.map(([key, name]) => <button key={key} type="button" role="radio" aria-checked={situation === key} className={situation === key ? 'on' : ''} onClick={() => setSituation(key)}>{name}</button>)}
        </div>
        <textarea rows={3} value={message} maxLength={600} aria-label="시험할 말" onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && message.trim() && !busy) run(); }} />
        {error && <p className="cl-problem" role="alert">{error}</p>}
        {out && (
          <dl className="cl-result" data-try-result="">
            <div><dt>종류</dt><dd data-try-action={out.action || ''}>{out.action ? labelOf(out.action) : '—'}</dd></div>
            <div><dt>판단</dt><dd data-try-by={out.by || ''}>{out.by ? JUDGE[out.by] || out.by : '—'}{out.model && out.by !== 'rule' ? <code>{out.model}</code> : null}</dd></div>
            <div><dt>답</dt><dd data-try-reply="">{out.reply || out.error || '—'}</dd></div>
            {probs.length > 0 && (
              <div className="cl-probs"><dt>Decision</dt><dd>
                {probs.map(([key, value]) => (
                  <span key={key} className={'cl-prob' + (key === out.decision.choice ? ' top' : '')} data-prob={key}><i style={{ width: Math.round(value * 100) + '%' }} /><b>{labelOf(key)}</b><em>{value.toFixed(2)}</em></span>
                ))}
                <span className="cl-conf">확신 {Number(out.decision.confidence || 0).toFixed(2)} · 문턱 {Number(out.floor).toFixed(2)}</span>
              </dd></div>
            )}
          </dl>
        )}
      </div>
    </Modal>
  );
}

export function ChatLogicPage() {
  const { notify } = useApp();
  const [view, setView] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');
  const [pick, setPick] = useState('brief');
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState('decision');   // 두 분기가 있는 단계에서 보고 있는 분기
  const [which, setWhich] = useState(0);        // 한 분기에 호출이 여럿일 때(요구서 · 제안서 …) 보고 있는 호출
  const [problems, setProblems] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [trying, setTrying] = useState(false);
  const [io, setIo] = useState(null);           // 고른 단계의 모델 호출 { key, calls, error }
  const [results, setResults] = useState({});   // 호출 번호 → { busy } | { data }

  const revision = useRef(0);   // 서버에 저장된 판 — 스위치를 잇달아 던져도 늘 방금 받은 판으로 보낸다
  const accept = useCallback((data) => { revision.current = data.meta.rev; setView(data); setDraft(data.logic); setProblems({}); }, []);
  const load = useCallback(async () => {
    setError('');
    const out = await request('GET').catch(() => ({ ok: false, data: {} }));
    if (out.ok) accept(out.data); else setError(out.data.detail || '채팅 로직을 불러오지 못했습니다.');
  }, [accept]);
  useEffect(() => { void load(); }, [load]);

  const specs = useMemo(() => Object.fromEntries(((view && view.fields) || []).map((f) => [f.path, f])), [view]);
  const entries = useMemo(() => {
    if (!view || !draft) return [];
    const custom = (draft.custom || []).map((c) => ({ key: 'custom:' + c.key, label: c.label || '새 종류', group: '라우팅', custom: c.key, fields: [], flow: view.custom_flow.map((s, i) => ({ ...s, custom: true, by: i ? (c.mode === 'llm' ? 'llm' : 'fixed') : s.by })) }));
    return [...view.outline, ...custom];
  }, [view, draft]);
  const entry = entries.find((e) => e.key === pick) || entries[0] || null;
  const customItem = entry && entry.custom && draft ? draft.custom.find((c) => c.key === entry.custom) || null : null;
  const current = entry ? entry.flow[step] || null : null;
  const branches = current && current.branches ? current.branches : null;
  // 모델 호출을 볼 수 있는 단계인가 — 더한 종류의 「답」은 LLM 이 쓸 때만
  const preview = current && current.preview && !(customItem && current.preview === 'reply' && customItem.mode !== 'llm') ? current.preview : '';
  const previewKey = preview ? [entry.key, step, preview].join('|') : '';
  const draftText = useMemo(() => JSON.stringify(draft), [draft]);
  const asked = { entry: customItem ? 'custom' : entry ? entry.key : '', preview, custom: customItem ? customItem.key : '' };

  const holding = useRef(false);   // 스위치 하나를 저장하는 동안 — 다른 스위치 · 저장은 그 답을 기다린다(저장 순서가 엇갈리지 않게)
  // 종류를 바꾸면 값이 딸린 첫 단계를 고른다 — 가야 할 단계가 정해져 있으면(저장이 거절된 칸) 그 단계 · 그 분기로
  const jump = useRef(null);
  useEffect(() => {
    if (!entry) return;
    const first = entry.flow.length ? Math.max(0, entry.flow.findIndex((s) => stepPaths(s).length || s.custom)) : 0;
    setStep(jump.current ? jump.current.step : first);
    setTab(jump.current ? jump.current.tab : 'decision');
    setWhich(0);
    jump.current = null;
  }, [entry && entry.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // 고른 단계의 모델 호출 — 실제 코드가 지금 값(저장하지 않은 것 포함)으로 만든다. 값을 고치면 잠깐 뒤 다시 만든다(그때 앞선 결과는 지운다)
  const shown = useRef({ key: '', round: 0 });
  useEffect(() => {
    if (!previewKey) { shown.current = { key: '', round: shown.current.round + 1 }; setIo(null); setResults({}); return undefined; }
    let live = true;
    const fresh = shown.current.key !== previewKey;
    if (fresh) { shown.current = { key: previewKey, round: shown.current.round + 1 }; setIo({ key: previewKey, loading: true, calls: [] }); setResults({}); }
    const timer = setTimeout(async () => {
      const res = await request('POST', { logic: JSON.parse(draftText), ...asked }, '/preview').catch(() => ({ ok: false, data: {} }));
      if (!live) return;
      shown.current = { key: previewKey, round: shown.current.round + 1 };
      setIo(res.ok ? { key: previewKey, calls: res.data.calls || [] } : { key: previewKey, calls: [], error: res.data.detail || '입력을 만들지 못했습니다.' });
      setResults({});
    }, fresh ? 0 : 500);
    return () => { live = false; clearTimeout(timer); };
  }, [previewKey, draftText]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <ErrorBox error={error} retry={load} />;
  if (!view || !draft || !entry) return <Loading />;

  const dirty = !same(draft, view.logic);
  const differs = (path) => !same(get(draft, path), get(view.defaults, path));
  const entryPaths = (e) => [...e.fields, ...(e.toggle ? [e.toggle] : []), ...e.flow.flatMap(stepPaths)];
  const entryChanged = (e) => (e.custom ? false : entryPaths(e).some(differs));
  const edit = (path, value) => { setDraft((d) => put(d, path, value)); setProblems((p) => { const { [path]: _gone, ...rest } = p; return rest; }); };
  const editCustom = (key, next) => { setDraft((d) => ({ ...d, custom: d.custom.map((c) => (c.key === key ? next : c)) })); setProblems((p) => { const { custom: _gone, ...rest } = p; return rest; }); };
  const addCustom = () => { const key = newKey(); setDraft((d) => ({ ...d, custom: [...(d.custom || []), { key, label: '새 종류', on: true, when: '', mode: 'fixed', text: '', button: false }] })); setPick('custom:' + key); };
  const removeCustom = (key) => { setDraft((d) => ({ ...d, custom: d.custom.filter((c) => c.key !== key) })); setPick('others'); };
  const pickStep = (i) => { setStep(i); setTab('decision'); setWhich(0); };

  // 스위치 — 누르는 즉시 그 값만 저장한다(초안의 다른 값은 그대로 둔다). 앱은 바로 따른다. 저장되지 않으면 제자리로 돌린다
  const throwSwitch = async (path, on, apply) => {
    if (holding.current) return;
    holding.current = true;
    apply(on);
    const out = await request('POST', { path, on, rev: revision.current, confirmed: true }, '/switch').catch(() => ({ ok: false, status: 0, data: {} }));
    holding.current = false;
    if (out.ok) { revision.current = out.data.meta.rev; setView(out.data); return; }
    apply(!on);
    notify(out.data.detail || '바꾸지 못했습니다.', 'error');
    if (out.status === 409) void load();
  };
  const flip = (path, on) => throwSwitch(path, !!on, (value) => setDraft((d) => put(d, path, value)));
  const flipCustom = (key, field, on) => {
    const set = (value) => setDraft((d) => ({ ...d, custom: d.custom.map((c) => (c.key === key ? { ...c, [field]: value } : c)) }));
    if (!(view.logic.custom || []).some((c) => c.key === key)) { set(!!on); return undefined; }   // 아직 저장하지 않은 종류 — 「저장」할 때 함께 간다
    return throwSwitch('custom.' + key + '.' + field, !!on, set);
  };
  const change = (path, value) => (specs[path] && specs[path].type === 'bool' ? flip(path, value) : edit(path, value));

  const save = async () => {
    if (holding.current) return;
    setBusy(true);
    const out = await request('PUT', { logic: draft, rev: revision.current, confirmed: true }).catch(() => ({ ok: false, status: 0, data: {} }));
    setBusy(false);
    if (out.ok) { accept(out.data); notify('저장했습니다', 'success'); return; }
    if (out.status === 409) { notify(out.data.detail || '다른 창에서 먼저 저장했습니다.', 'error'); void load(); return; }
    const found = Object.fromEntries((out.data.problems || []).map((x) => [x.path, x.message]));
    setProblems(found);
    const first = (out.data.problems || [])[0];
    const owner = first && first.path !== 'custom' ? view.outline.find((e) => entryPaths(e).includes(first.path)) : null;   // 더한 종류의 문제는 지금 고른 채로 둔다
    if (owner) {   // 어긋난 값이 있는 종류 · 단계 · 분기로 간다
      const at = owner.flow.findIndex((s) => stepPaths(s).includes(first.path));
      const side = at >= 0 && owner.flow[at].branches && owner.flow[at].branches.llm.fields.includes(first.path) ? 'llm' : 'decision';
      if (owner.key === entry.key) { if (at >= 0) { setStep(at); setTab(side); setWhich(0); } } else { jump.current = at >= 0 ? { step: at, tab: side } : null; setPick(owner.key); }
    }
    notify(out.data.detail || '저장하지 못했습니다.', 'error');
  };
  const reset = async () => {
    if (holding.current) return;
    setConfirm(false); setBusy(true);
    const out = await request('DELETE', { rev: revision.current, confirmed: true }).catch(() => ({ ok: false, data: {} }));
    setBusy(false);
    if (out.ok) { accept(out.data); notify('기본값으로 되돌렸습니다', 'success'); } else { notify(out.data.detail || '되돌리지 못했습니다.', 'error'); void load(); }
  };
  const runCall = async (index) => {
    const round = shown.current.round;
    setResults((r) => ({ ...r, [index]: { busy: true } }));
    const res = await request('POST', { logic: draft, ...asked, index }, '/run').catch(() => ({ ok: false, data: {} }));
    if (shown.current.round !== round) return;   // 그사이 값이나 단계가 바뀌었다 — 지난 입력의 결과는 놓지 않는다
    setResults((r) => ({ ...r, [index]: { data: res.ok ? res.data : { error: res.data.detail || '실행하지 못했습니다.' } } }));
  };

  const labelOf = (key) => { const own = view.outline.find((e) => e.intent === key); const added = (draft.custom || []).find((c) => c.key === key); return (own && own.label) || (added && added.label) || ANSWER_NAME[key] || key; };
  const shared = entry.flow.length ? (current && current.fields) || [] : entry.fields;
  const own = branches ? branches[tab].fields : [];
  const decides = branches ? !!get(draft, branches.decision.switch) : true;
  const ready = io && io.key === previewKey;
  const calls = ready ? io.calls.map((call, index) => ({ call, index })).filter(({ call }) => !branches || call.by === tab) : [];
  const seen = calls[Math.min(which, calls.length - 1)] || null;
  const field = (path) => specs[path] && <FieldRow key={path} spec={specs[path]} value={get(draft, path)} base={get(view.defaults, path)} problem={problems[path]} onChange={(v) => change(path, v)} />;
  const groups = [...new Set(entries.map((e) => e.group))];
  const model = preview && (
    <div className="cl-model" data-model="">
      {ready && io.error && <p className="cl-problem" role="alert">{io.error}</p>}
      {calls.length > 1 && (
        <div className="cl-seg" role="radiogroup" aria-label="호출">
          {calls.map(({ call, index }, i) => <button key={index} type="button" role="radio" aria-checked={i === which} className={i === which ? 'on' : ''} onClick={() => setWhich(i)}>{call.title || i + 1}</button>)}
        </div>
      )}
      {seen && <CallView key={seen.index} call={seen.call} result={results[seen.index]} onRun={() => runCall(seen.index)} />}
    </div>
  );
  return (
    <div className="cl-page">
      <aside className="cl-list" aria-label="종류">
        {groups.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            {entries.filter((e) => e.group === group).map((e) => {
              const item = e.custom ? draft.custom.find((c) => c.key === e.custom) : null;
              const on = item ? item.on !== false : e.toggle ? !!get(draft, e.toggle) : true;
              return (
                <div key={e.key} className={'cl-row' + (e.key === entry.key ? ' active' : '') + (on ? '' : ' off')} data-entry={e.key} data-changed={entryChanged(e) || undefined}>
                  <button type="button" className="cl-row-name" aria-current={e.key === entry.key || undefined} onClick={() => setPick(e.key)}><span>{e.label}</span></button>
                  {(e.toggle || item) && <Toggle checked={on} label={e.label + ' 사용'} onChange={(v) => (item ? flipCustom(item.key, 'on', v) : flip(e.toggle, v))} />}
                </div>
              );
            })}
            {group === '라우팅' && (draft.custom || []).length < view.limits.custom && <button type="button" className="cl-add wide" data-add-kind="" onClick={addCustom}><Icon name="plus" size={14} />종류 추가</button>}
          </section>
        ))}
      </aside>
      <section className="cl-detail" aria-label={entry.label}>
        <header className="cl-head">
          <h2>{entry.label}</h2>
          <div className="cl-head-tools">
            <Button icon="play" data-try="" onClick={() => setTrying(true)}>시험</Button>
            {customItem && <Button icon="archive" variant="danger" onClick={() => removeCustom(customItem.key)}>삭제</Button>}
          </div>
        </header>
        {entry.flow.length > 0 && <Flow steps={entry.flow} at={step} onPick={pickStep} marks={entry.flow.map((s) => stepPaths(s).some(differs))} off={(s) => !get(draft, s.branches.decision.switch)} />}
        {customItem ? <CustomEditor item={customItem} step={step} onChange={(next) => editCustom(customItem.key, next)} onFlip={(name, v) => flipCustom(customItem.key, name, v)} /> : shared.length > 0 && <div className="cl-fields">{shared.map(field)}</div>}
        {customItem && problems.custom && <p className="cl-problem" role="alert">{problems.custom}</p>}
        {branches ? (
          <div className="cl-branch" data-branches="">
            <div className="cl-tabs" role="tablist" aria-label="분기">
              {['decision', 'llm'].map((name) => (
                <button key={name} type="button" role="tab" aria-selected={tab === name} className={tab === name ? 'on' : ''} data-branch={name} data-off={name === 'decision' && !decides ? '' : undefined} onClick={() => { setTab(name); setWhich(0); }}>
                  {BRANCH[name]}{name === 'decision' && !decides && <span className="cl-off">꺼짐</span>}
                </button>
              ))}
              {seen && <code className="cl-stage">{seen.call.stage}</code>}
            </div>
            <div className="cl-tab-body" role="tabpanel" data-panel={tab}>
              {(tab === 'decision' || own.length > 0) && <div className="cl-fields">{tab === 'decision' && field(branches.decision.switch)}{own.map(field)}</div>}
              {model}
            </div>
          </div>
        ) : model}
      </section>
      <footer className="cl-bar">
        <Button onClick={() => setConfirm(true)} disabled={busy || (!view.meta.changed.length && !dirty)}>전체 기본값</Button>
        <span className="cl-space" />
        <Button onClick={() => { setDraft(view.logic); setProblems({}); }} disabled={busy || !dirty}>되돌리기</Button>
        <Button variant="primary" icon="check" busy={busy} disabled={!dirty} data-save="" onClick={save}>저장</Button>
      </footer>
      {trying && <TryDialog draft={draft} labelOf={labelOf} close={() => setTrying(false)} />}
      {confirm && (
        <Modal title="전체 기본값" close={() => setConfirm(false)} footer={<><Button onClick={() => setConfirm(false)}>취소</Button><Button variant="danger" data-reset-all="" onClick={reset}>되돌리기</Button></>}>
          <p className="cl-confirm">저장한 채팅 로직을 모두 지우고 기본값으로 돌아갑니다.</p>
        </Modal>
      )}
    </div>
  );
}
