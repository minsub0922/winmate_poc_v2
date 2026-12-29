// 「전체 파트」 팝업 — 가치 제안 (VP) 카드의 사례: 업종 × 제품/솔루션마다 전 · 후 문장과 그 문장에 세운 사람(한 사람 또는 함께 있는 두 사람).
//   사용자 지시(2026-12-28): "업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."
//   업종은 파트 이름 옆 드롭다운(vp-industry.jsx)을 따르고, 「모든 업종」을 켜면 고른 제품 · 솔루션의 사례를 업종 전체에서 본다.
//   자료: app/web/src/domain/templates/vp_cases.json — app/scripts/vertical_standard/vp_people_import.mjs 가 만든다(자동 구성이 사람을 고를 때 쓰는 본보기와 같은 표).
import React, { useEffect, useMemo, useState } from 'react';
import { vpFresh, VP_VERTICALS } from '../../../app/web/src/domain/templates/vp_people.js';
import './vp-cases.css';

const DIR = '/assets/vp/people/upper/', FIRST = 9, MORE = 30;
const KINDS = ['제품', '솔루션', '서비스'];
let once = null;
const load = () => {
  if (!once) { once = import('../../../app/web/src/domain/templates/vp_cases.json', { with: { type: 'json' } }).then(x => x.default || x); once.catch(() => { once = null; }); }
  return once;
};
const NAME = new Map(VP_VERTICALS.map(v => [v[0], v[1]]));

function Side({ phase, text, id }) {
  return <figure className={'vpc-side ' + phase}><b>{phase === 'before' ? 'BEFORE' : 'AFTER'}</b><figcaption>{text}</figcaption><img src={vpFresh(DIR + id + '.webp')} alt="" loading="lazy" data-person-id={id}/></figure>;
}

export function ValueCases({ vertical, seen }) {
  const [book, setBook] = useState(null), [item, setItem] = useState(''), [all, setAll] = useState(false), [count, setCount] = useState(FIRST);
  useEffect(() => { if (!seen) return undefined; let alive = true; load().then(x => alive && setBook(x), () => {}); return () => { alive = false; }; }, [seen]);
  useEffect(() => { setCount(FIRST); }, [vertical, item, all]);
  const scope = useMemo(() => (book ? book.rows.filter(r => all || r[0] === vertical) : []), [book, all, vertical]);
  const items = useMemo(() => { const n = new Map(); for (const r of scope) n.set(r[1], (n.get(r[1]) || 0) + 1); return book ? KINDS.map(kind => [kind, Object.keys(book.items).filter(k => book.items[k][1] === kind && n.has(k)).map(k => [k, book.items[k][0], n.get(k)])]) : []; }, [book, scope]);
  const chosen = items.some(([, list]) => list.some(([k]) => k === item)) ? item : '';
  const rows = useMemo(() => scope.filter(r => !chosen || r[1] === chosen), [scope, chosen]);
  if (!book) return null;
  return <section className="vpc" aria-label="제품 · 솔루션별 사례">
    <header>
      <h5>제품 · 솔루션별 사례 <b>{rows.length.toLocaleString('ko-KR')}</b></h5>
      <label className="lpx-vp"><span>제품 · 솔루션</span>
        <select value={chosen} aria-label="사례의 제품 · 솔루션 선택" onChange={e => setItem(e.target.value)}>
          <option value="">전체</option>
          {items.map(([kind, list]) => (list.length ? <optgroup key={kind} label={kind}>{list.map(([k, name, n]) => <option key={k} value={k}>{name} ({n})</option>)}</optgroup> : null))}
        </select></label>
      <button type="button" className={'lpx-chip' + (all ? ' on' : '')} aria-pressed={all} onClick={() => setAll(x => !x)}>모든 업종</button>
    </header>
    <ol>{rows.slice(0, count).map((r, i) => <li key={r[0] + r[1] + r[4] + i} data-vertical={r[0]} data-item={r[1]}>
      <h6><strong>{book.items[r[1]][0]}</strong>{all && <span>{NAME.get(r[0]) || r[0]}</span>}{(r[2] || r[3]) && <em>{r[2] || r[3]}</em>}{r[8] && <i>표준 덱</i>}</h6>
      <div><Side phase="before" text={r[4]} id={r[5]}/><Side phase="after" text={r[6]} id={r[7]}/></div>
    </li>)}</ol>
    {rows.length > count && <button type="button" className="lpx-chip vpc-more" onClick={() => setCount(n => n + MORE)}>더 보기 <b>{(rows.length - count).toLocaleString('ko-KR')}</b></button>}
  </section>;
}
