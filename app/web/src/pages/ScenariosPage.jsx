import { requireDownload, requireLogin } from '../api/session.js';
import React, { useState, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import { searchScenarioKeywords, AI_SEARCH_TOP } from '../services/catalog-search.js';

import { loadUi, createProposal, update, uid, segPlain } from '../repositories/proposals.js';
import { Icon, Modal, toast, confirmDelete } from '../components/common.jsx';
import { PARTS, REQ_LABEL } from '../domain/proposals/parts.js';
import { L, IND, P, S, INDUSTRIES, SOLUTIONS, PRODUCTS } from '../services/catalog.js';
import { FitSlide, Slide } from '../domain/slides/Slide.jsx';
import { exportPptx } from '../domain/slides/export-pptx.js';
import { deprecatedInDeck, deprecatedLine } from '../domain/products/deprecation.js';
import { SCENARIOS, SC, REQ_TYPES, REQ_ORDER, STRATEGIES, ENDINGS, STAGES, slidesOfScenario } from '../domain/templates/scenarios.js';
import { TemplateDetail, saveBlob, safeName } from '../components/tplkit.jsx';
import { FavButton } from '../components/fav.jsx';
import { ovOf, storyboardOf, scenarioStoryboard, slideOfUid, viewUid } from '../domain/templates/scenario_storyboard.js';
import { StoryCanvas } from '../components/storyboard.jsx';
import { BubblePopup } from '../components/bubblepop.jsx';
import { partIcon } from '../components/parteditor.jsx';
import { reqSig } from '../components/ctxconfirm.jsx';
import { flatSlides } from '../components/viewer.jsx';
import { TagChip, TagCard, tagMeta, tagHoverProps } from '../components/tagcard.jsx';
import { useDetailPeek } from '../components/reference-detail.jsx';
import { matchRefs } from '../components/match-area.jsx';
import { Thumb } from '../components/Thumbs.jsx';
import { usePickPeek } from '../components/pickpeek.jsx';
import { FilterPopup, FStep, FChip, FAll, FProducts, idList, SCENARIO_UNIT } from '../components/filterpop.jsx';

/* =========================================================
   샘플 버티컬 시나리오 — the scenario half of the 템플릿 라이브러리 (TemplateHubPage: one search box, 전체 · 시나리오 · 시트).
   ScenarioView — before a search: one card per 요구사항 타입 in a grid (GroupCard — symbol icon · name · sample count · description);
   a card opens that type's samples in a popup (GroupListPopup — the 표준 제안서 list, generalised), an item opens its Storyboard.
   A search: the hits as cards, two per line (ScenarioCard — covers stacked like a deck · 요구사항 타입 · 업종 · 장 수 · title ·
   one-line summary · solution / product tags). The whole card opens the scenario's Storyboard (read-only — ScenarioStoryboard;
   활용하기 copies it into the history); a tag opens that product's / solution's detail.
   Filters — one popup (filterpop.jsx): 요구사항 → 전략 → 업종 → 솔루션 → 제품 → 결말. They also apply before a search:
   card counts follow them and a type with no sample left drops out.
   ========================================================= */
const STRAT_ORDER = ['value', 'pain', 'space', 'roi', 'compete', 'rfp', 'land'];
const indName = (code) => (code && IND[code] ? IND[code].name : '범용 · 업종 무관');
const indShort = (code) => (code && IND[code] ? IND[code].name : '범용');


/** hover detail for one sheet of a scenario — big filled preview + the layout's metadata + its role here */
const peekProps = (hc, s, x, k) => {
  const show = (e) => hc.show(L[x.f], e.currentTarget, { ov: ovOf(s.id, k, x.f), scene: { page: k + 1, stage: x.stageName || (x.stage && x.stage.name), role: x.role } });
  return { onMouseEnter: show, onMouseLeave: hc.hide, onFocus: show, onBlur: hc.hide };
};

/* ---------- shared actions ---------- */
async function downloadScenario(s) {
  if (!requireDownload()) return;
  const slides = slidesOfScenario(s);
  const deck = slides.map((x, k) => ({ f: x.f, ov: ovOf(s.id, k, x.f), part: x.stage.name }));
  // 샘플 시나리오는 그대로 두고, 판매 종료 제품(DSS DB 업데이트에서 확정)이 들어 있으면 받기 전에 한 번 더 확인
  const deprecated = deprecatedInDeck({ ctx: { products: s.products } }, deck.map((x, k) => ({ x, n: k + 1 })));
  if (deprecated.length && !(await confirmDelete({ title: '판매 종료된 제품이 들어 있어요', confirmLabel: '이대로 받기',
    message: '이 시나리오에는 더 이상 판매하지 않는 제품이 있어요. 그대로 받거나, 활용하기로 내 제안서를 만든 뒤 제품을 바꿔 주세요.',
    items: deprecated.map(deprecatedLine) }))) return;
  const blob = await exportPptx(deck, { title: s.title });
  const r = await saveBlob(blob, safeName("WinMate " + s.title) + ".pptx");
  if (r.ok) toast(s.title + ' PPTX를 저장했어요'); else toast(r.err, 'warn');
}
/** 활용하기 — 이 시나리오의 Storyboard(고객 요구사항 · 제품 · 솔루션 매칭 · 목차 · 채운 레이아웃)를 그대로 내 제안서로 만들어
 *  히스토리(사이드바 제안서 목록) 맨 위에 넣고 연다. 원본 샘플 버티컬 시나리오는 그대로 — 고치고 넣는 것은 이 복사본에서만. */
export function activateScenario(s, go) {
  if (!requireLogin()) return;
  const sb = storyboardOf(s, { pid: () => uid('s'), kid: () => uid('k'), lid: () => uid('l') });
  const id = createProposal();
  update(id, (d) => { Object.assign(d, sb); d.reqSaved = reqSig(d); });
  toast('“' + s.title + '”을 히스토리에 추가했어요');
  go && go({ name: 'proposal', id });
}
/** 활용하기 확인 — 확인하면 바로 히스토리에 추가되고 내 제안서로 열린다 */
function UseConfirm({ s, onCancel, onConfirm }) {
  const p = scenarioStoryboard(s.id);
  const parts = p.parts.filter((x) => !x.deck); const nL = p.parts.reduce((a, x) => a + x.layouts.length, 0);
  return (
    <Modal size="narrow" title="이 샘플 버티컬 시나리오를 활용할까요?" onClose={onCancel}
      footer={<><span className="sp" /><button className="btn" onClick={onCancel}>취소</button><button className="btn btn-primary" data-autofocus onClick={onConfirm} data-login-required><Icon name="check" size={15} stroke={2.6} />활용하기</button></>}>
      <div className="bsu">
        <p className="bsu-t"><b>{s.title}</b></p>
        <p className="bsu-d">이 구성 그대로 <b>내 제안서 히스토리</b>에 추가하고 바로 열어요.</p>
        <ul className="bsu-list">
          <li><Icon name="clip" size={14} />고객 요구사항 · 키맨 {p.req.form.keymen.length}명</li>
          <li><Icon name="link" size={14} />제품 {p.ctx.products.length} · 솔루션 {p.ctx.solutions.length} · 유관사례 {p.ctx.cases.length}</li>
          <li><Icon name="route" size={14} />Storyboard 목차 {parts.length}개 · 레이아웃 {nL}장 (값 채움)</li>
        </ul>
      </div>
    </Modal>
  );
}
function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (e) { console.error(e); toast('PPTX를 만들지 못했어요: ' + (e && e.message ? e.message : e), 'warn'); } setBusy(false); };
  return [busy, run];
}

// Both catalogs use the original 샘플 버티컬 시나리오 keyword search contract.
export const searchScenarios = searchScenarioKeywords;

/* ---------- filters: one popup (요구사항 · 전략 · 업종 · 솔루션 · 제품 · 결말), shared UI with the template page ---------- */
const BS_FKEYS = ['req', 'strat', 'ind', 'sol', 'prod', 'end'];
const BS_DEFAULT = { q: '', req: '', strat: '', ind: '', sol: '', prod: '', end: '' };
export const BS_NO_FILTER = Object.fromEntries(BS_FKEYS.map((k) => [k, '']));
export function loadBs() {
  const u = loadUi().bs || {}; const f = { ...BS_DEFAULT };
  for (const k of Object.keys(BS_DEFAULT)) if (typeof u[k] === 'string') f[k] = u[k];
  // older saves kept a tab + grouping instead of these two filters
  if (u.tab && u.tab !== 'all' && !u.req && !u.strat) { if (u.by === 'strategy') f.strat = u.tab; else f.req = u.tab; }
  if (f.req && !REQ_TYPES[f.req]) f.req = '';
  if (f.strat && !STRATEGIES[f.strat]) f.strat = '';
  if (f.sol && !S[f.sol]) f.sol = '';
  if (f.end && !ENDINGS[f.end]) f.end = '';
  f.prod = idList(f.prod).join(','); // one product (older select) or several, comma-joined
  return f;
}
export const BS_QUICK = ['메뉴보드', '에너지 절감', '경쟁 입찰', '파일럿', '호텔 객실', '조달 평가'];
export const USED_SOL = SOLUTIONS.filter((x) => SCENARIOS.some((s) => s.solutions.includes(x.id)));
export const USED_PROD = PRODUCTS.filter((x) => SCENARIOS.some((s) => s.products.includes(x.id))).map((x) => x.id);
const USED_END = Object.keys(ENDINGS).filter((k) => SCENARIOS.some((s) => s.ending === k));
export function passS(s, f, skip) {
  if (skip !== 'req' && f.req && s.req !== f.req) return false;
  if (skip !== 'strat' && f.strat && s.strategy !== f.strat) return false;
  if (skip !== 'ind' && f.ind) {
    if (f.ind === '_gen') { if (s.ind) return false; } else if (f.ind === '_ind') { if (!s.ind) return false; } else if (s.ind !== f.ind) return false;
  }
  if (skip !== 'sol' && f.sol && !s.solutions.includes(f.sol)) return false;
  if (skip !== 'prod' && f.prod) { const ids = idList(f.prod); if (ids.length && !s.products.some((id) => ids.includes(id))) return false; }
  if (skip !== 'end' && f.end && s.ending !== f.end) return false;
  return true;
}
const tally = (list, keys) => { const m = {}; for (const s of list) for (const k of [].concat(keys(s))) if (k != null) m[k] = (m[k] || 0) + 1; return m; };
/** active filters as chips: { k, head, value, label, clear } — same shape as the template page */
export function activeBs(f) {
  const out = [];
  const add = (k, head, value, clear) => out.push({ k, head, value, label: head + ' ' + value, clear });
  if (f.req && REQ_TYPES[f.req]) add('req', '요구사항', REQ_TYPES[f.req].label, { req: '' });
  if (f.strat && STRATEGIES[f.strat]) add('strat', '전략', STRATEGIES[f.strat].label, { strat: '' });
  if (f.ind) add('ind', '업종', f.ind === '_gen' ? '범용' : f.ind === '_ind' ? '업종 맞춤 전체' : (IND[f.ind] ? IND[f.ind].name : f.ind), { ind: '' });
  if (f.sol && S[f.sol]) add('sol', '솔루션', S[f.sol].name, { sol: '' });
  if (f.prod) { const ids = idList(f.prod); if (ids.length) add('prod', '제품', P[ids[0]].model + (ids.length > 1 ? ' 외 ' + (ids.length - 1) : ''), { prod: '' }); }
  if (f.end && ENDINGS[f.end]) add('end', '결말', ENDINGS[f.end], { end: '' });
  return out;
}

/** One popup, read top to bottom: 요구사항 → 전략 → 업종 → 솔루션 → 제품 → 결말 (the template page's popup, same pieces).
 *  Every choice shows how many scenarios stay with the other choices kept; nothing applies until "N개 보기". */
export function ScenarioFilter({ f, base, onApply, onClose }) {
  const peek = useDetailPeek(null);
  const [d, setD] = useState(() => ({ ...BS_NO_FILTER, ...Object.fromEntries(BS_FKEYS.map((k) => [k, f[k]])) }));
  const put = (patch) => setD((x) => ({ ...x, ...patch }));
  const n = base.filter((s) => passS(s, d)).length;
  const pool = (skip) => base.filter((s) => passS(s, d, skip));
  const reqPool = pool('req'); const reqN = tally(reqPool, (s) => s.req);
  const stratPool = pool('strat'); const stratN = tally(stratPool, (s) => s.strategy);
  const indPool = pool('ind'); const indN = tally(indPool, (s) => s.ind || '_gen'); const indAll = indPool.filter((s) => s.ind).length;
  const solPool = pool('sol'); const solN = tally(solPool, (s) => s.solutions);
  const prodN = tally(pool('prod'), (s) => [...new Set(s.products)]);
  const endPool = pool('end'); const endN = tally(endPool, (s) => s.ending);
  const on = activeBs(d).length;

  const chip = (key, val, label, cnt, extra = {}) => {
    const sel = d[key] === val;
    return <FChip key={key + ':' + val} on={sel} n={cnt} cls={extra.cls} pre={extra.pre} title={extra.title} peek={key === 'sol' ? peek : null} r={key === 'sol' ? 'solution:' + val : null} onClick={() => put({ [key]: sel ? '' : val })}>{label}</FChip>;
  };
  const all = (key, cnt) => <FAll on={!d[key]} n={cnt} onClick={() => put({ [key]: '' })} />;
  const solCats = [...new Set(USED_SOL.filter((x) => solN[x.id] || d.sol === x.id).map((x) => x.cat))];

  return (
    <FilterPopup unit={SCENARIO_UNIT} n={n} canReset={on} onReset={() => setD({ ...BS_NO_FILTER })} onApply={() => onApply(d)} onClose={onClose}>
      <FStep no={1} title="요구사항 타입" hint="고객이 어떤 요구로 시작하는지">
        <div className="tlf-chips">
          {all('req', reqPool.length)}
          {REQ_ORDER.map((k) => chip('req', k, REQ_TYPES[k].label, reqN[k], { cls: 'h-' + REQ_TYPES[k].hue, pre: <i className="tlf-dot" />, title: REQ_TYPES[k].desc }))}
        </div>
      </FStep>
      <FStep no={2} title="전략" hint="어떻게 설득하는지">
        <div className="tlf-chips">
          {all('strat', stratPool.length)}
          {STRAT_ORDER.map((k) => chip('strat', k, STRATEGIES[k].label, stratN[k], { title: STRATEGIES[k].desc }))}
        </div>
      </FStep>
      <FStep no={3} title="업종">
        <div className="tlf-chips">
          {all('ind', indPool.length)}
          {chip('ind', '_gen', '범용', indN._gen)}
          {chip('ind', '_ind', '업종 맞춤 전체', indAll)}
        </div>
        <div className="tlf-chips">{INDUSTRIES.map((i) => chip('ind', i.code, i.name, indN[i.code]))}</div>
      </FStep>
      <FStep no={4} title="솔루션" hint="그 솔루션을 쓰는 시나리오">
        <div className="tlf-chips">{all('sol', solPool.length)}</div>
        {solCats.map((c) => (
          <div key={c} className="tlf-sub"><span className="tlf-cat">{c}</span>
            <div className="tlf-chips">{USED_SOL.filter((x) => x.cat === c && (solN[x.id] || d.sol === x.id)).map((x) => chip('sol', x.id, x.name, solN[x.id], { pre: <Thumb r={'solution:' + x.id} mini className="tlf-th" /> }))}</div>
          </div>
        ))}
      </FStep>
      <FStep no={5} title="제품" hint="고른 제품 중 하나라도 들어간 시나리오">
        <FProducts ids={idList(d.prod)} counts={prodN} used={USED_PROD} unit={SCENARIO_UNIT} peek={peek} onChange={(ids) => put({ prod: ids.join(',') })} />
      </FStep>
      <FStep no={6} title="결말" hint="제안이 무엇으로 끝나는지">
        <div className="tlf-chips">
          {all('end', endPool.length)}
          {USED_END.map((k) => chip('end', k, ENDINGS[k], endN[k]))}
        </div>
      </FStep>
      {peek.node}
    </FilterPopup>
  );
}

/* ---------- a search hit: one scenario as a card, two per line ----------
   The cover with the next two sheets stacked behind it (a deck), then 요구사항 타입 · 업종 · 장 수, the title, the one-line summary
   and its solutions · products. The whole card opens the Storyboard (an invisible button laid over the card, so the card reads as
   one target); the tags sit above that button — each opens its own detail. Up to four tags — two solutions and two products when
   there are both (a kind with fewer leaves its room to the other), '+N' for the rest; filtered solution / products lead their kind. */
const TAGS_N = 4;
function ScenarioCard({ s, mark = {}, peek, aiWhy, onOpen }) {
  const req = REQ_TYPES[s.req];
  const slides = slidesOfScenario(s);
  const cover = slides[0];
  const sols = s.solutions.filter((id) => S[id]);
  const shownSol = mark.sol && sols.includes(mark.sol) ? [mark.sol, ...sols.filter((id) => id !== mark.sol)] : sols;
  const prods = s.products.filter((id) => P[id]);
  const markProd = idList(mark.prod);
  const shownProd = [...prods.filter((id) => markProd.includes(id)), ...prods.filter((id) => !markProd.includes(id))];
  const nSol = Math.min(shownSol.length, Math.max(TAGS_N / 2, TAGS_N - shownProd.length));
  const nProd = Math.min(shownProd.length, TAGS_N - nSol);
  const tags = [...shownSol.slice(0, nSol).map((id) => ({ r: 'solution:' + id, name: S[id].name, sol: true, on: mark.sol === id })),
    ...shownProd.slice(0, nProd).map((id) => ({ r: 'product:' + id, name: P[id].name, on: markProd.includes(id) }))];
  const moreTags = shownSol.length + shownProd.length - tags.length;
  const indOn = mark.ind && (mark.ind === s.ind || (mark.ind === '_gen' && !s.ind) || (mark.ind === '_ind' && s.ind));
  return (
    <article className={'bsk h-' + req.hue} aria-label={s.title}>
      <button type="button" className="bsk-hit" onClick={() => { peek.hide(); onOpen(s.id); }} aria-label={s.title + ' 상세 보기'} />
      <span className="bsk-deck" aria-hidden="true">
        {slides.length > 2 && <i className="bsk-edge e2" />}
        {slides.length > 1 && <i className="bsk-edge e1" />}
        {cover && <span className="bsk-cover"><FitSlide f={cover.f} ov={ovOf(s.id, 0, cover.f)} lazy /></span>}
      </span>
      <div className="bsk-body">
        <span className="bsk-eb">
          <span className={'bsk-req' + (mark.req === s.req ? ' on' : '')}><i />{req.label}</span>
          <span className={'bsk-ind' + (indOn ? ' on' : '')}>{indName(s.ind)}</span>
          <span className="bsk-n"><b className="num">{slides.length}</b>장</span>
        </span>
        <h3 className="bsk-t">{s.title}</h3>
        {s.short ? <p className="bsk-d">{s.short}</p> : null}
        {aiWhy && <p className="catalog-ai-reason">{aiWhy}</p>}
        {tags.length > 0 && (
          <div className="bsk-tags">
            {tags.map((t) => <span key={t.r} className={'bsk-tag' + (t.sol ? ' sol' : '') + (t.on ? ' on' : '')} role="button" tabIndex={0} {...tagHoverProps(peek, t.r)} {...peek.detailProps(t.r)}><Thumb r={t.r} mini />{t.name}</span>)}
            {moreTags > 0 ? <span className="bsk-tag more">+{moreTags}</span> : null}
          </div>
        )}
      </div>
    </article>
  );
}

/* ---------- before a search: one card per 요구사항 타입, its samples in a popup ----------
   The card names the type and says how many samples it holds (after the filters) and when to use it, next to the type's symbol
   (REQ_TYPES[k].icon). The popup is the same for every type: a find box and cover thumbnails; an item opens its Storyboard.
   표준 제안서 (44 decks, one six-chapter table of contents, only the industry differs) is sectioned by industry; the other types
   are one list in industry order with the industry above each title. */
const indGroupOf = (s) => (s.vs && s.vs.group) || s.ind || '_';
const indGroupName = (s) => (s.vs && s.vs.groupName) || indName(s.ind);
const IND_RANK = Object.fromEntries(INDUSTRIES.map((x, i) => [x.code, i]));
function itemFacts(s) {
  const n = slidesOfScenario(s).length;
  if (s.req === 'std') return [s.vs && s.vs.spaces ? '공간 ' + s.vs.spaces : null, s.vs && s.vs.solutions ? '솔루션 ' + s.vs.solutions : null, n + '장'].filter(Boolean).join(' · ');
  return [STRATEGIES[s.strategy] && STRATEGIES[s.strategy].label, ENDINGS[s.ending], n + '장'].filter(Boolean).join(' · ');
}
/** words a popup's find box looks through — 표준 제안서: industry · spaces; the rest also strategy · solutions · products */
function itemWords(s) {
  const w = [s.title, s.short, indGroupName(s), s.vs && s.vs.name, s.vs && s.vs.spaceNames];
  if (s.req !== 'std') w.push(STRATEGIES[s.strategy] && STRATEGIES[s.strategy].label, ...s.solutions.map((id) => S[id] && S[id].name), ...s.products.map((id) => P[id] && P[id].name + ' ' + P[id].model));
  return w.filter(Boolean).join(' ').toLowerCase();
}
function GroupCard({ k, n, onOpen }) {
  const t = REQ_TYPES[k];
  return (
    <button type="button" className={'bsg-card h-' + t.hue} onClick={onOpen} aria-haspopup="dialog" aria-label={t.label + ' 샘플 ' + n + '개 목록 열기'} aria-describedby={'bsg-d-' + k} data-req={k}>
      <span className="bsg-ic" aria-hidden="true"><Icon name={t.icon} size={26} stroke={1.8} /></span>
      <span className="bsg-n" aria-hidden="true">샘플<b className="num">{n}</b></span>
      <b className="bsg-t">{t.label}</b>
      <span className="bsg-d" id={'bsg-d-' + k}>{t.desc}</span>
    </button>
  );
}
function GroupItem({ s, eyebrow, onOpen }) {
  const x = slidesOfScenario(s)[0];
  return (
    <li>
      <button type="button" className="bsx-item" onClick={() => onOpen(s.id)} aria-label={s.title + ' 상세 보기'}>
        <span className="bsx-thumb"><FitSlide f={x.f} ov={ovOf(s.id, 0, x.f)} lazy /></span>
        <span className="bsx-meta">
          {eyebrow && <span className="bsx-eb">{eyebrow}</span>}
          <b className="bsx-title">{s.title}</b>
          <span className="bsx-sub">{s.vs && s.vs.size ? s.vs.size : s.short}</span>
          <span className="bsx-facts">{itemFacts(s)}</span>
        </span>
        <Icon name="chev" size={16} stroke={2.4} className="bsx-go" />
      </button>
    </li>
  );
}
function GroupListPopup({ k, items, onOpen, onClose }) {
  const t = REQ_TYPES[k]; const std = k === 'std';
  const [q, setQ] = useState('');
  const kw = q.trim().toLowerCase();
  const shown = kw ? items.filter((s) => itemWords(s).includes(kw)) : items;
  let groups;
  if (std) { // sections in the decks' own vertical order
    groups = [];
    for (const s of shown) { const g = indGroupOf(s); let e = groups.find((x) => x.k === g); if (!e) groups.push(e = { k: g, label: indGroupName(s), items: [] }); e.items.push(s); }
  } else groups = [{ k: '_all', items: [...shown].sort((a, b) => (IND_RANK[a.ind] ?? 99) - (IND_RANK[b.ind] ?? 99)) }]; // stable: authored order within an industry
  return (
    <Modal size="bsx-modal" title={t.label} sub={std ? '업종 ' + items.length + '개 · 01 Overview → 02 AI 업종 → 03 공간별 제안 → 04 솔루션 → 05 도입사례 → 06 Why Samsung' : t.desc} onClose={onClose}
      footer={<><span className="note">{shown.length === items.length ? items.length + '개' : shown.length + ' / ' + items.length + '개'}</span><span className="sp" /><button className="btn" onClick={onClose}>닫기</button></>}>
      <div className="bsx">
        <label className="bsx-q"><Icon name="search" size={15} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={std ? '업종 · 공간 이름으로 찾기 · 예) 병원, 객실, 강의실' : '제목 · 업종 · 제품 · 솔루션으로 찾기'} aria-label={t.label + ' 찾기'} data-autofocus /></label>
        {!shown.length && <p className="muted bsx-none">“{q}”와 맞는 {std ? '업종이' : '샘플이'} 없어요</p>}
        {shown.length > 0 && groups.map((g) => (
          <section key={g.k} className="bsx-grp" aria-label={g.label || t.label}>
            {g.label && <h3>{g.label}<span className="num">{g.items.length}</span></h3>}
            <ul className="bsx-list" role="list">
              {g.items.map((s) => <GroupItem key={s.id} s={s} eyebrow={std ? null : indName(s.ind)} onOpen={onOpen} />)}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

export function ScenarioList(props) { return <ScenarioView {...props} />; }

/** one sheet of a scenario, big — the same detail popup as in the scenario's layout list (prev / next through the whole deck) */
function SheetDetail({ s, index, onNav, onClose }) {
  const slides = useMemo(() => slidesOfScenario(s), [s.id]);
  return <TemplateDetail list={slides.map((x) => L[x.f])} ovs={slides.map((x, k) => ovOf(s.id, k, x.f))} index={index} onNav={onNav} onClose={onClose} favFrom={'샘플 버티컬 시나리오 · ' + s.title}
    notes={slides.map((x) => x.stage.name + ' · ' + x.role)} noteLabel="이 시나리오에서의 역할" />;
}

/* ---------- the scenario half of the 템플릿 라이브러리 ----------
   list = the scenarios left after the search and the filters (TemplateHubPage owns the search box, the filters and their state).
   No query: one card per 요구사항 타입 (empty types drop out), each opening its sample list. A query: the hits as cards, two per
   line — AI 추천 Top N first when AI search is on; limit = only the first N hits (전체 범위 shows a few, then '모두 보기'). */
export function ScenarioView({ go, list, query, ai = false, hitOf = {}, mark = {}, limit = 0 }) {
  const [open, setOpen] = useState(null);
  const [grp, setGrp] = useState(null); // the 요구사항 타입 whose sample list popup is open
  const peek = useDetailPeek(null);
  const card = (s) => <ScenarioCard key={s.id} s={s} mark={mark} peek={peek} aiWhy={hitOf[s.id]?.aiWhy} onOpen={setOpen} />;
  let body = null;
  if (!query) {
    const cards = REQ_ORDER.map((k) => ({ k, n: list.filter((s) => s.req === k).length })).filter((g) => g.n);
    if (cards.length) body = (
      <div className="bsg-grid" role="group" aria-label="요구사항 타입별 샘플">
        {cards.map((g) => <GroupCard key={g.k} k={g.k} n={g.n} onOpen={() => { peek.hide(); setGrp(g.k); }} />)}
      </div>
    );
  } else if (limit) body = <div className="bsk-grid">{list.slice(0, limit).map(card)}</div>;
  else {
    const sections = ai ? [
      { k: '_ai_top', label: 'AI 추천 Top ' + Math.min(AI_SEARCH_TOP, list.length), items: list.slice(0, AI_SEARCH_TOP) },
      { k: '_ai_rest', label: '나머지 검색 결과', items: list.slice(AI_SEARCH_TOP) },
    ].filter((g) => g.items.length) : [{ k: '_hits', items: list }];
    body = (
      <div className="bsp-groups">
        {sections.map((g) => (
          <section key={g.k} className="bsp-group" aria-label={g.label || '검색 결과'}>
            {g.label && <div className="bsp-gh">{g.k === '_ai_top' ? <Icon name="sparkle" size={15} /> : <i className="dot" />}<h2>{g.label}</h2></div>}
            <div className="bsk-grid">{g.items.map(card)}</div>
          </section>
        ))}
      </div>
    );
  }
  return (
    <>
      {body}
      {peek.node}
      {grp && REQ_TYPES[grp] && <GroupListPopup key={'grp-' + grp} k={grp} items={list.filter((s) => s.req === grp)} onOpen={setOpen} onClose={() => setGrp(null)} />}
      {open && SC[open] && <ScenarioStoryboard key={'sb-' + open} s={SC[open]} go={go} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- 상세 보기 · 시트 탭: 왼쪽 세로 썸네일 목록 + 오른쪽 큰 시트 ----------
   The popup opens here. The big sheet turns left / right — the arrows beside it, ← → (↑ ↓) keys, or a sideways swipe — and a
   thumbnail jumps to its sheet. The sheet fits the room left of the popup's fixed size (both width and height); a click on it
   opens the usual sheet detail popup. active = no popup is open above this one (the keys belong to the top popup). */
function SheetBrowser({ s, slides, pages, index, onIndex, onZoom, active = true }) {
  const fit = useRef(null); const rail = useRef(null);
  const drag = useRef(null); // { x, y } where a press on the sheet began; swiped = that press turned the sheet, so its click is not a zoom
  const swiped = useRef(false);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = fit.current; if (!el) return;
    const size = () => setW(Math.max(0, Math.floor(Math.min(el.clientWidth, el.clientHeight * 16 / 9))));
    const ro = new ResizeObserver(size); ro.observe(el); size();
    return () => ro.disconnect();
  }, []);
  useEffect(() => { const el = rail.current && rail.current.querySelector('[aria-current="true"]'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [index]);
  const pageOf = (k) => pages[viewUid(s.id, k)] || k + 1;
  const can = (d) => index + d >= 0 && index + d < slides.length;
  const go = (d) => { if (can(d)) onIndex(index + d); };
  const goRef = useRef(go); goRef.current = go;
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target;
      if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable)) return;
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); goRef.current(d);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);
  const onDown = (e) => { swiped.current = false; drag.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    const from = drag.current; drag.current = null;
    if (!from) return;
    const dx = e.clientX - from.x; const dy = e.clientY - from.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped.current = true; go(dx < 0 ? 1 : -1);
  };
  const x = slides[index];
  return (
    <div className="sbs" role="tabpanel" aria-label="시트">
      <div className="sbs-rail" ref={rail} role="list" aria-label="시트 목록">
        {slides.map((z, k) => (
          <button key={k} type="button" role="listitem" className="sbs-th" aria-current={k === index ? 'true' : undefined} onClick={() => onIndex(k)}
            aria-label={pageOf(k) + '쪽 ' + (L[z.f] ? L[z.f].name : '')}>
            <span className="n num">{pageOf(k)}</span>
            <span className="pv"><FitSlide f={z.f} ov={ovOf(s.id, k, z.f)} pageNo={pageOf(k)} lazy /></span>
          </button>
        ))}
      </div>
      <div className="sbs-main">
        <button type="button" className="sbs-nav" disabled={!can(-1)} onClick={() => go(-1)} aria-label="이전 장"><Icon name="chevL" size={20} stroke={2.2} /></button>
        <div className="sbs-fit" ref={fit}>
          {x && w > 0 && (
            <button type="button" className="sbs-sheet" aria-label={pageOf(index) + '쪽 ' + (L[x.f] ? L[x.f].name : '') + ' 크게 보기'}
              onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} onDragStart={(e) => e.preventDefault()}
              onClick={() => { if (swiped.current) { swiped.current = false; return; } onZoom(); }}>
              <Slide key={index} f={x.f} ov={ovOf(s.id, index, x.f)} width={w} pageNo={pageOf(index)} />
            </button>
          )}
        </div>
        <button type="button" className="sbs-nav" disabled={!can(1)} onClick={() => go(1)} aria-label="다음 장"><Icon name="chev" size={20} stroke={2.2} /></button>
      </div>
    </div>
  );
}

/* ---------- 상세 보기 · Storyboard 탭: the scenario's Storyboard, read-only ----------
   The same bubbles as a proposal's Storyboard screen (storyboard.jsx StoryCanvas readOnly): 고객 요구사항 → 제품 · 솔루션 매칭 → 목차,
   every part with its layouts already filled. Bubbles open view-only popups beside them, a layout card opens that sheet big
   (prev / next through the deck). Nothing can be edited or inserted here — 활용하기 copies it into the history as my proposal. */
// onUse: 대화형 제안서의 미리 보기 — 함수면 '선택'(이 샘플을 고르고 닫는다 — 샘플을 복사하지 않는다. 활용은 대화의 「선택한 샘플 활용하기」), false 면 보기만(버튼 없음)
export function ScenarioStoryboard({ s, go, onClose, ownId = null, onPick = null, picked = false }) {
  const p = useMemo(() => scenarioStoryboard(s.id), [s.id]);
  const slides = useMemo(() => slidesOfScenario(s), [s.id]);
  const pages = useMemo(() => Object.fromEntries(flatSlides(p).map((z) => [z.x.uid, z.n])), [p]);
  const [pop, setPop] = useState(null); // { t: 'req' } | { t: 'match' } | { t: 'part', id }
  const [sheet, setSheet] = useState(null);
  const [view, setView] = useState('sheet'); // 'sheet' (시트 — first) | 'story' (Storyboard); the popup keeps one size for both
  const [cur, setCur] = useState(0); // the sheet shown big in the 시트 tab
  const [ask, setAsk] = useState(false);
  const [busy, run] = useBusy();
  const inChat = onPick !== null;
  const download = <button className={inChat ? "btn btn-lg" : "btn"} disabled={busy} onClick={() => run(() => downloadScenario(s))}>
    {busy ? <span className="spin" /> : <Icon name="download" size={15} />}
    {busy ? "만드는 중…" : "PPTX로 받기"}
  </button>;
  const parts = p.parts.filter((x) => !x.deck);
  const nL = slides.length;
  // a part's popup opens to the right of its bubble — bring the bubble to the left first when there is no room beside it
  const reveal = (id) => {
    const c = document.querySelector('.modal.sbv .canvas'); const col = c && c.querySelector('.col[data-pid="' + id + '"]');
    if (!c || !col) return;
    const cr = c.getBoundingClientRect(); const r = col.getBoundingClientRect();
    if (cr.right - r.right < 520) c.scrollBy({ left: r.left - cr.left - 24, behavior: 'smooth' });
  };
  const open = (d) => {
    if (d.type === 'part') { if (!(pop && pop.t === 'part' && pop.id === d.partId)) reveal(d.partId); setPop((v) => (v && v.t === 'part' && v.id === d.partId ? null : { t: 'part', id: d.partId })); }
    else if (d.type === 'detail') { const k = slideOfUid(s.id, d.uid); if (k >= 0) setSheet(k); }
  };
  const part = pop && pop.t === 'part' ? p.parts.find((x) => x.id === pop.id) : null;
  const close = () => setPop(null);
  return <Modal size={inChat ? "sbv sbv-chat" : "sbv"} bodyClass="mbody sbv-body" onClose={() => {
    if (pop) close();
    else onClose();
  }} title={<span className="bsd-t">{s.title}</span>} sub={indShort(s.ind) + " · " + s.short} footer={<>
      {inChat ? download : <button className="btn" onClick={() => setSheet(view === "sheet" ? cur : 0)}><Icon name="layers" size={15} />전체 PPT 보기</button>}
      <span className="note sbv-note">목차 {parts.length}개 · 레이아웃 {nL}장</span>
      <span className="sp" />
      {onPick && <button type="button" className="btn btn-primary btn-lg" data-use-sample={s.id} aria-label={s.title + " 선택"} aria-pressed={picked} onClick={onPick}>
        {picked ? "선택 해제" : "선택하기"}
      </button>}
      {!inChat && <><button className="btn" onClick={onClose}>닫기</button>{download}</>}
      {ownId ? <button className="btn btn-primary" onClick={() => {
    onClose();
    go({ name: "proposal", id: ownId });
  }}>
        <Icon name="route" size={15} />내 제안서 열기</button> : inChat ? null : <button className="btn btn-primary" onClick={() => setAsk(true)}><Icon name="plus" size={15} stroke={2.4} />활용하기</button>}
    </>}>
    <div className="sbv-bar">
      <div className="sbv-tabs" role="tablist" aria-label="보기">
        {[["sheet", "시트"], ["story", "Storyboard"]].map(([k, label]) => <button key={k} type="button" role="tab" className="sbv-tab" aria-selected={view === k} onClick={() => {
    setPop(null);
    setView(k);
  }}>
          {label}
        </button>)}
      </div>
    </div>
    {view === "sheet" && <SheetBrowser s={s} slides={slides} pages={pages} index={cur} onIndex={setCur} onZoom={() => setSheet(cur)} active={sheet == null && !ask} />}
    {view === "story" && <div className="story sbv-story" role="tabpanel" aria-label="Storyboard">
      <StoryCanvas p={p} open={open} stage="story" readOnly activePart={part ? part.id : null} pop={pop && pop.t !== "part" ? pop : null} onReq={() => setPop((v) => v && v.t === "req" ? null : { t: "req" })} onMatch={() => setPop((v) => v && v.t === "match" ? null : { t: "match" })} pageOf={(u) => pages[u] || ""}>
        {pop && pop.t === "req" && <ReqView s={s} p={p} onClose={close} />}
        {pop && pop.t === "match" && <MatchView s={s} p={p} onClose={close} />}
        {part && <PartView p={p} part={part} pages={pages} onClose={close} onSheet={(u) => {
    const k = slideOfUid(s.id, u);
    if (k >= 0) setSheet(k);
  }} />}
      </StoryCanvas>
    </div>}
    {sheet != null && <SheetDetail s={s} index={sheet} onNav={setSheet} onClose={() => {
    if (view === "sheet") setCur(sheet);
    setSheet(null);
  }} />}
    {ask && <UseConfirm s={s} onCancel={() => setAsk(false)} onConfirm={() => {
    setAsk(false);
    onClose();
    activateScenario(s, go);
  }} />}
  </Modal>;
}

const RO_NOTE = <span className="bp-note"><Icon name="eye" size={13} />보기 전용</span>;
/** 고객 요구사항 — view only (the same content a proposal's requirements popup holds: 자유형식 · 입력 폼 키맨별 요구 · 메모) */
export function ReqView({ s, p, onClose }) {
  const f = p.req.form; const plain = (segs) => segPlain(segs, ref => tagMeta(ref)?.label || ref);
  return (
    <BubblePopup cls="rq" extra="ro" anchor=".start-node .node" icon={<Icon name="clip" size={17} />} title="고객 요구사항" onClose={onClose}
      sub={<span className="bp-sub"><b>{p.customer || '고객사 미정'}</b><span>{p.indName || indName(p.ind)}</span></span>}
      footer={<>{RO_NOTE}<span className="sp" /><button className="btn btn-sm" onClick={onClose}>닫기</button></>}>
      <section className="rov">
        <div className="rov-grid">
          <div><span className="lbl">프로젝트</span><b>{f.project}</b></div>
          <div><span className="lbl">고객사</span><b>{f.customer || p.customer}</b></div>
          <div><span className="lbl">결정권자</span><b>{f.target}</b></div>
        </div>
      </section>
      <section className="rov">
        <h4>고객 상황</h4>
        <p className="rov-free">{s ? s.situation : plain(p.req.free)}</p>
        {s && <div className="rov-sig">{s.signals.map((t, i) => <span key={i}>{t}</span>)}</div>}
      </section>
      <section className="rov">
        <h4>키맨별 요구사항</h4>
        <div className="rov-km">
          {f.keymen.map((k) => (
            <div key={k.id} className="rov-k">
              <div className="rov-kh"><b>{k.name}</b><span className="num">{k.weight}%</span><i style={{ width: Math.max(6, k.weight) + '%' }} /></div>
              <ul>{k.reqs.map((r, i) => <li key={i}>{plain(r)}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>
      {f.note && <section className="rov"><h4>제작자 메모</h4><p className="rov-free">{f.note}</p></section>}
      {!s && p.req.files.length > 0 && <section className="rov"><h4>첨부자료</h4>{p.req.files.map(file => <div key={file.id}><b>{file.name}</b><p className="rov-free">{file.memo || file.text}</p></div>)}</section>}
    </BubblePopup>
  );
}
/** 제품 · 솔루션 매칭 — view only */
export function MatchView({ s, p, onClose }) {
  const peek = useDetailPeek(p);
  const groups = [['products', 'product', '제품'], ['solutions', 'solution', '솔루션'], ['services', 'shield', '서비스'], ['cases', 'case', '유관 사례']];
  const refs = matchRefs(p); // 서비스 = 서비스 분류 솔루션 + 구독
  return (
    <BubblePopup cls="mt" extra="ro" anchor=".match-node .node" beside=".match-node .match-card" icon={<Icon name="link" size={17} />} title="제품 · 솔루션 · 서비스" onClose={onClose}
      sub={<span className="bp-sub"><span>{p.indName || indName(p.ind)}</span></span>}
      footer={<>{RO_NOTE}<span className="sp" /><button className="btn btn-sm" onClick={onClose}>닫기</button></>}>
      {groups.map(([k, t, label]) => (
        <section key={k} className="rov">
          <h4><Icon name={t} size={14} />{label}<span className="num">{refs[k].length}</span></h4>
          {refs[k].length ? <div className="rov-tags">{refs[k].map((r) => <TagCard key={r} r={r} peek={/^(case|subscription):/.test(r) ? undefined : peek} />)}</div>
            : <p className="muted rov-none">{t === 'case' ? '고객이 정해지면 업종 · 관심사에 맞춰 채워요' : '연결된 항목이 없어요'}</p>}
        </section>
      ))}
      {peek.node}
    </BubblePopup>
  );
}
/** 목차 — view only: what the part says (내용) and its layouts */
export function PartView({ p, part, pages, onClose, onSheet, editableSheets = false, renderLayout }) {
  const t = PARTS[part.type] || PARTS.free;
  return <BubblePopup cls="sbp" extra="ro" anchor={'.col[data-pid="' + part.id + '"] .node'} icon={<Icon name={partIcon(part)} size={17} />} title={part.name} onClose={onClose} sub={<span className="bp-sub"><span>{t.label}</span></span>} footer={<>{!editableSheets && RO_NOTE}<span className="sp" /><button className="btn btn-sm" onClick={onClose}>닫기</button></>}>
    <section className="rov">
      {part.goal && <p className="rov-goal">{part.goal}</p>}
      <h4>내용</h4>
      <ul className="rov-items">{part.items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </section>
    <section className="rov">
      <h4>PPT 레이아웃<span className="num">{part.layouts.length}</span></h4>
      <div className="rov-lays">
        {part.layouts.map((x) => renderLayout?.(x) || <button key={x.uid} type="button" className="rov-lay" onClick={() => onSheet(x.uid)} aria-label={(pages[x.uid] || "") + "쪽 " + (L[x.f] ? L[x.f].name : "") + (editableSheets ? " 상세 열기" : " 크게 보기")}>
          <span className="pg num">{pages[x.uid]}</span>
          <FitSlide f={x.f} ov={x.ov} pageNo={pages[x.uid]} lazy />
          <FavButton f={x.f} ov={x.ov} from={"샘플 버티컬 시나리오 · " + (p.title || "")} />
          <span className="nm">{L[x.f] ? L[x.f].name : x.f}</span>
        </button>)}
      </div>
    </section>
  </BubblePopup>;
}

/* =========================================================
   Scenario detail popup
   ========================================================= */
/** linked 제품 · 솔루션 · 사례 — thumbnail + name + one line of metadata */
function Chips({ ids, type, label, peek }) {
  const list = (ids || []).filter((id) => tagMeta(type + ':' + id));
  if (!list.length) return null;
  return <div className="bsd-chips"><span className="lbl">{label}</span><div className="tagchips">{list.map((id) => <TagChip key={id} r={type + ':' + id} peek={peek} />)}</div></div>;
}

export function ScenarioDetail({ s, go, onClose, onSwitch }) {
  const references = useDetailPeek(useMemo(() => scenarioStoryboard(s.id), [s.id]));
  const slides = useMemo(() => slidesOfScenario(s), [s.id]);
  const layouts = slides.map((x) => L[x.f]);
  const [peek, setPeek] = useState(null);
  const [busy, run] = useBusy();
  const req = REQ_TYPES[s.req]; const strat = STRATEGIES[s.strategy];
  const needs = [...new Set(layouts.flatMap((l) => l.req || []))];
  const hc = usePickPeek();
  let k = 0;

  const [ask, setAsk] = useState(false);
  const download = () => run(() => downloadScenario(s));

  return (
    <Modal size="xwide" onClose={onClose}
      title={<span className="bsd-t">{s.title}</span>}
      sub={s.short}
      footer={<>
        <span className="note">{REQ_TYPES[s.req].label} · {STRATEGIES[s.strategy].label}</span>
        <span className="sp" />
        <button className="btn" onClick={onClose}>닫기</button>
        <button className="btn" disabled={busy} onClick={download}>{busy ? <span className="spin" /> : <Icon name="download" size={15} />}{busy ? '만드는 중…' : 'PPTX로 받기'}</button>
        <button className="btn btn-primary" onClick={() => setAsk(true)}><Icon name="plus" size={15} stroke={2.4} />활용하기</button>
      </>}>
      <div className="bsd">
        <div className="bsd-tags">
          <span className={'tag pt h-' + req.hue}>{req.label}</span>
          <span className="tag">{strat.label}</span>
          <span className="tag">{indName(s.ind)}</span>
        </div>

        <div className="bsd-trio">
          <section className="bsd-card" aria-labelledby="bsd-req">
            <h3 id="bsd-req"><span className="k">요구사항</span>{req.label}</h3>
            <p className="bsd-desc">{req.desc}</p>
            <p className="bsd-body">{s.situation}</p>
            <div className="bsd-sub"><span className="lbl">고객이 이렇게 말할 때</span><ul className="bsd-quotes">{s.signals.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          </section>
          <section className="bsd-card" aria-labelledby="bsd-st">
            <h3 id="bsd-st"><span className="k">전략</span>{strat.label}</h3>
            <p className="bsd-desc">{strat.desc}</p>
            <p className="bsd-thesis">{s.thesis}</p>
            <div className="bsd-sub"><span className="lbl">논리 전개</span><ol className="bsd-steps">{s.logic.map((t, i) => <li key={i}>{t}</li>)}</ol></div>
            <div className="bsd-sub"><span className="lbl">차별화 · 톤</span><ul className="bsd-dots">{s.diff.map((t, i) => <li key={i}>{t}</li>)}<li className="muted">톤 · {s.tone}</li></ul></div>
          </section>
          <section className="bsd-card" aria-labelledby="bsd-end">
            <h3 id="bsd-end"><span className="k">결말</span>{ENDINGS[s.ending]}</h3>
            <p className="bsd-ask">{s.ask}</p>
            <div className="bsd-sub"><span className="lbl">합의 뒤 바로 할 일</span><ul className="bsd-dots">{s.next.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
            <div className="bsd-sub"><span className="lbl">결정권자</span><p className="bsd-who"><b>{s.audience.lead}</b>{s.audience.others.length ? ' · ' + s.audience.others.join(' · ') : ''}</p></div>
            <div className="bsd-sub"><span className="lbl">평가 · 결정 기준</span><div className="tagrow">{s.criteria.map((t, i) => <span key={i} className="tag">{t}</span>)}</div></div>
          </section>
        </div>

        <section className="bsd-flow" aria-labelledby="bsd-flow-h">
          <div className="bsd-flow-h">
            <h3 id="bsd-flow-h">흐름</h3>
          </div>
          <ol className="bsd-steps-bar">
            {s.flow.map((g, i) => (
              <li key={i} className={'h-' + STAGES[g.key].hue}>
                <span className="n num">{i + 1}</span>
                <span className="t"><b>{g.name}</b><span>{g.goal}</span></span>
              </li>
            ))}
          </ol>
          <div className="bsd-story">
            {s.flow.map((g, gi) => (
              <React.Fragment key={gi}>
                <div className={'bsd-chap h-' + STAGES[g.key].hue}>
                  <span className="n num">{gi + 1}</span>
                  <b>{g.name}</b>
                  <span className="g">{g.goal}</span>
                </div>
                {g.slides.map((x) => {
                  const i = k++; const l = L[x.f];
                  return (
                    <button key={x.f} className="bsd-slide" onClick={() => { hc.hide(); setPeek(i); }} aria-label={(i + 1) + '번째 장 ' + l.name + ' 크게 보기'} {...peekProps(hc, s, { ...x, stageName: g.name }, i)}>
                      <span className="pg num">{i + 1}</span>
                      <div className="tl-thumb"><FitSlide f={x.f} ov={ovOf(s.id, i, x.f)} pageNo={i + 1} lazy /><FavButton f={x.f} ov={ovOf(s.id, i, x.f)} from={'샘플 버티컬 시나리오 · ' + s.title} /></div>
                      <span className="nm">{l.name}</span>
                      <span className="role">{x.role}</span>
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </section>

        <div className="bsd-grid">
          <section className="bsd-card"><h3><span className="k">메시지</span>핵심 메시지</h3><ol className="bsd-steps">{s.messages.map((t, i) => <li key={i}>{t}</li>)}</ol></section>
          <section className="bsd-card"><h3><span className="k">대응</span>예상 반론 → 대응</h3>
            <dl className="bsd-qa">{s.objections.map(([q, a], i) => <React.Fragment key={i}><dt>“{q}”</dt><dd>{a}</dd></React.Fragment>)}</dl>
          </section>
          <section className="bsd-card"><h3><span className="k">준비</span>준비할 자료</h3>
            <ul className="bsd-dots">{s.prep.map((t, i) => <li key={i}>{t}</li>)}</ul>
            <div className="bsd-sub"><span className="lbl">레이아웃이 요구하는 정보</span><div className="tagrow">{needs.map((r) => <span key={r} className="tag rq">{REQ_LABEL[r] || r}</span>)}</div></div>
          </section>
          <section className="bsd-card"><h3><span className="k">연결</span>제품 · 솔루션 · 사례</h3>
            <Chips ids={s.products} type="product" label="제품" peek={references} />
            <Chips ids={s.solutions} type="solution" label="솔루션" peek={references} />
            <Chips ids={s.cases} type="case" label="유관 사례" peek={references} />
            {!s.products.length && !s.solutions.length && <p className="muted" style={{ fontSize: "var(--text-12-5px)", margin: "var(--space-0px)" }}>고객이 정해지면 업종 · 관심사에 맞춰 채워요.</p>}
          </section>
          <section className="bsd-card"><h3><span className="k">지표</span>성공 지표</h3><ul className="bsd-dots">{s.kpis.map((t, i) => <li key={i}>{t}</li>)}</ul></section>
          <section className="bsd-card"><h3><span className="k">적합</span>언제 쓰나</h3>
            <p className="bsd-fit"><Icon name="check" size={14} stroke={2.6} /><span>{s.fit}</span></p>
            <p className="bsd-fit no"><Icon name="swap" size={14} /><span>{String(s.avoid).split(/(BS-\d\d(?:\([^)]*\))?)/).map((t, i) => { const m = /^BS-(\d\d)/.exec(t); const to = m && SC['bs' + m[1]];
              return to && onSwitch ? <button key={i} className="bsd-ref" onClick={() => onSwitch(to.id)}>{to.title}</button> : <React.Fragment key={i}>{to ? to.title : t}</React.Fragment>; })}</span></p>
          </section>
        </div>
      </div>
      {hc.node}
      {peek != null && <TemplateDetail list={layouts} ovs={slides.map((x, k) => ovOf(s.id, k, x.f))} index={peek} onNav={setPeek} onClose={() => setPeek(null)} favFrom={'샘플 버티컬 시나리오 · ' + s.title} notes={slides.map((x) => x.stage.name + ' · ' + x.role)} noteLabel="이 시나리오에서의 역할" />}
      {ask && <UseConfirm s={s} onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); onClose(); activateScenario(s, go); }} />}
      {references.node}
    </Modal>
  );
}
export { downloadScenario as downloadSimulationScenario, UseConfirm as SimulationUseConfirm };
