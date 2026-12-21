// 「전체 파트」 팝업 — 가치 제안 (VP) 파트: 업종마다 니즈 · 제안 · 도입 전(BEFORE) → 도입 후(AFTER) 문장과 그 문장의 상황을 보여 주는 사람이 다르다.
//   파트 이름 오른쪽 드롭다운으로 업종을 고르면 그 업종 표준 제안서(bs_std_<업종>)의 가치 제안 장(간지 · 니즈 · 기술 · 제안 · 핵심 제안 상세 3장) 내용으로 미리보기가 바뀐다.
//   장의 틀은 모든 업종이 같다(레이아웃 L_VS_NEEDS · L_VS_CORE_1 · 2 · 3 — app/scripts/vertical_standard/layouts.py). 사람은 문장의 상황으로 고른 연출 컷이고
//   (app/api/vp_people.py · 표정이 아니라 동작 · 소품 · 차림), 맞는 연출이 없는 자리는 비어 있다.
//   내용은 화면 번들의 덱 자료(scenario_fills.js FILLS — 「전체 파트」가 흐름을 잴 때 이미 불러온 것)에서 읽는다. 드롭다운 모양은 다른 파트의 업종 드롭다운과 같고 클래스는 따로 둔다(.lpx-vp).
import React, { useMemo, useState } from 'react';
import './vp-industry.css';

const VALUE_SHEET = /^L_VS_(NEEDS|CORE_\d)$/;
export const VALUE_PART = 'needs';
const FIRST = 'fb_cafe';   // 처음 보이는 업종 — 시안을 만든 업종(카페 · 베이커리)

/** 그 업종 표준 덱의 가치 제안 장 — { [레이아웃]: { t, img } } (간지는 니즈 장 바로 앞 장) */
export function valueSheets(pages) {
  const out = {};
  (pages || []).forEach((x, k) => {
    if (!x || !VALUE_SHEET.test(x.f)) return;
    out[x.f] = { t: x.t || {}, img: x.img || {} };
    const before = x.f === 'L_VS_NEEDS' && pages[k - 1];
    if (before && /^L_VS_DIV_R\d$/.test(before.f)) out[before.f] = { t: before.t || {}, img: before.img || {} };
  });
  return out;
}
/** 상세 장의 전 · 후 사람 자리 — { filled, empty } (그림 칸 2 – 5 × 상세 장) */
export function peopleCount(sheets) {
  let filled = 0, empty = 0;
  for (const [f, ov] of Object.entries(sheets)) if (/^L_VS_CORE_\d$/.test(f)) for (const i of ['2', '3', '4', '5']) { if (ov.img[i] && ov.img[i].src) filled += 1; else empty += 1; }
  return { filled, empty };
}

/**
 * 가치 제안 파트의 상태 — { groups: [[묶음 이름, [{ id, nm }]]], id, name, pick(id), sheets } · 그 파트가 아니거나 덱 자료가 없으면 null
 */
export function useValueIndustry(K, part, fills) {
  const on = !!part && part.key === VALUE_PART && !!fills;
  const [id, setId] = useState('');
  const verts = useMemo(() => (on ? K.toc.tocVerticals().filter(v => fills['bs_std_' + v.id]) : []), [K, on, fills]);
  return useMemo(() => {
    if (!on || !verts.length) return null;
    const cur = verts.find(v => v.id === id) || verts.find(v => v.id === FIRST) || verts[0];
    const groups = [];
    for (const v of verts) { const g = groups.find(x => x[0] === v.gn); if (g) g[1].push(v); else groups.push([v.gn, [v]]); }
    return { groups, id: cur.id, name: cur.nm, pick: setId, sheets: valueSheets(fills['bs_std_' + cur.id]) };
  }, [on, verts, id, fills]);
}

/** 파트 이름 오른쪽 — 업종 드롭다운(업종 묶음별로 묶어 보인다) */
export function ValueIndustrySelect({ state, partName }) {
  return <label className="lpx-vp">
    <span>업종</span>
    <select value={state.id} aria-label={partName + ' 업종 선택'} onChange={e => state.pick(e.target.value)}>
      {state.groups.map(([name, list]) => <optgroup key={name} label={name}>{list.map(v => <option key={v.id} value={v.id}>{v.nm}</option>)}</optgroup>)}
    </select>
  </label>;
}

/** 고른 업종의 내용을 그 파트의 장에 얹는다 — 장 · 순서 · 흐름 표시는 잰 값 그대로, 미리보기 내용(ov)만 */
export function withValueIndustry(p, state) {
  const slots = p.slots.map(x => { const f = x.fs.find(y => state.sheets[y]); return f ? { ...x, f, ov: state.sheets[f], content: '업종마다 바뀜 — ' + state.name } : x; });
  return { ...p, slots, valueIndustry: state.id };
}
