// 「전체 파트」 팝업 — 시장 분석(MI) 파트: 정해진 흐름 없이 골라 쓰는 장 + 흐름 셋 (사용자 지시 2026-12-02)
//   파트 이름 오른쪽 드롭다운으로 업종 묶음을 고르면 그 묶음 대표 업종의 내용으로 MI 장 미리보기가 바뀐다(장의 틀은 모든 업종이 같다).
//   자료 · 규칙은 ua-sectors.js — 장은 앱이 실제 덱에 넣는 MI 장(toc_templates.js tocUaSheets), 흐름 셋은 UA_SETS.
//   드롭다운 · 묶음 한 줄의 모양은 Overview 의 업종 드롭다운(overview-industry.css .lpx-ind)과 같다 — 클래스는 따로 둔다(.lpx-sector · .lpx-sector-note): 두 파트의 규칙 · 검사가 서로 얽히지 않게.
import React, { useMemo, useState } from 'react';
import { sectorBook, withSector, fillPreview } from './ua-sectors.js';
import VENUES from '../../../app/scripts/vertical_standard/venue_photos.json' with { type: 'json' };
import './ua-industry.css';

export { withSector, fillPreview };

/**
 * MI 파트(part.sector)의 상태 — { book, id, pick(id), names } · 그런 파트가 아니면 null
 *   names: 업종 id → 이름(묶음에 든 세부 업종을 보여 줄 때)
 */
export function useSector(K, part) {
  const on = !!(part && part.sector);
  const [id, setId] = useState('');
  const book = useMemo(() => (on ? sectorBook(K.toc, VENUES) : null), [K, on]);
  const names = useMemo(() => (on ? Object.fromEntries(K.toc.tocVerticals().map(v => [v.id, v.nm])) : {}), [K, on]);
  return useMemo(() => (on ? { book, id: (book.byId[id] ? id : book.clusters[0] && book.clusters[0].id) || '', pick: setId, names } : null), [on, book, id, names]);
}

/** 파트 이름 오른쪽 — 업종 묶음 드롭다운 */
export function SectorSelect({ state, partName }) {
  if (!state.book) return null;
  return <label className="lpx-sector">
    <span>업종</span>
    <select value={state.id} aria-label={partName + ' 업종 선택'} onChange={e => state.pick(e.target.value)}>
      {state.book.clusters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  </label>;
}
/** 고른 묶음 한 줄 — 그 묶음에 드는 세부 업종 이름과 묶음별 장 수만(설명 글은 두지 않는다 — 사용자 지시 2026-11-16 "불필요한 부연설명 다 지워") */
export function SectorNote({ part }) {
  const c = part.cluster;
  if (!c) return null;
  const groups = [...new Set(part.slots.filter(x => x.sector).map(x => x.group))];
  return <p className="lpx-sector-note" data-sector={c.id}>
    <b>{c.name}</b>
    <span>{c.verticals.map(v => v.nm).join(' · ')}</span>
    <i>{groups.map(g => `${g} ${part.slots.filter(x => x.group === g).length}`).join(' · ')}</i>
  </p>;
}
/** 흐름 셋 — 이름과 장 순서만(쓰는 경우는 마우스를 대면) */
export function FlowSets({ part }) {
  if (!part.sets || !part.sets.length) return null;
  return <div className="lpx-sets" aria-label="표준 세트">
    <b className="lpx-sets-h">표준 세트 <em>{part.sets.length}</em></b>
    <ul>{part.sets.map(s => <li key={s.id} data-set={s.id} title={s.when}>
      <strong>{s.name}</strong>
      <ol>{s.steps.map((x, i) => <li key={x.kind + i} data-kind={x.kind}>{x.label}</li>)}</ol>
    </li>)}</ul>
  </div>;
}
