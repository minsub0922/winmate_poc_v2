import { requireLogin } from '../api/session.js';
import { browserStorage } from './browser.js';
// B2B 전략 시뮬레이션 기록 (localStorage). 최근 15개까지.
import { useSyncExternalStore } from 'react';
import { uid } from './proposals.js';
import { LV, buildProfile, completeSetup, personaForLevel } from '../domain/simulation/profile.js';
import { registerCollection, noteChange } from './account-sync.js';
import { changeRecord } from './record-update.js';
import { recordsJson } from './record-json.js';

const KEY = 'winmate.v2.sims';
const MAX = 15;
/** 설정 칸이 빠진 기록 하나가 화면 전체를 멈추지 않게, 저장소에 들어올 때 채운다 */
const complete = s => { const setup = completeSetup(s.setup); return setup === s.setup ? s : { ...s, setup }; };

function load() {
  if (!browserStorage.accountHistory) return [];
  let list = [];
  try { const v = JSON.parse(browserStorage.getItem(KEY) || '[]'); if (Array.isArray(v)) list = v.filter((x) => x && x.id && x.profile).map(s => ({ ...s, ...(s.skillRuns ? { skillRuns:(Array.isArray(s.skillRuns) ? s.skillRuns : []).filter(run=>run&&typeof run==='object').map(run => run.status === 'running' ? { ...run,status:'interrupted',error:'페이지를 다시 열어 스킬 실행이 중단됐어요. 현재 맥락으로 다시 실행할 수 있어요.' } : run) } : {}) })); } catch (e) {}
  return list.map(complete);
}
let state = { sims: load() };
const subs = new Set();
let saveT = null;
/** 미뤄 둔 저장을 지금 한다(뒤에서 끝난 작업이 결과를 남길 때) */
export function flushSims() {
  clearTimeout(saveT);
  let list = state.sims.slice(0, MAX);
  for (let k = 0; k < 5; k++) {
    try { browserStorage.setItem(KEY, recordsJson(list)); return; } catch (e) { list = list.slice(0, Math.max(1, list.length - 3)); }
  }
}
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(flushSims, 250);
  noteChange('simulations');
}
function emit() { for (const f of subs) f(); }
registerCollection('simulations', {
  list: () => state.sims,
  apply(records, removed) {
    const gone = new Set(removed), incoming = new Map(records.map(s => [s.id, complete(s)])), known = new Set(state.sims.map(s => s.id));
    const sims = state.sims.filter(s => !gone.has(s.id)).map(s => incoming.get(s.id) || s);
    for (const s of incoming.values()) if (!known.has(s.id)) sims.push(s);
    sims.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    state = { sims }; persist(); emit();
  },
});
export function useSims(sel) {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
}
export function getSim(id) { return state.sims.find((s) => s.id === id) || null; }
export function putSim(s) { state = { sims: [s, ...state.sims.filter((x) => x.id !== s.id)].slice(0, MAX + 3) }; persist(); emit(); return s; }
export function patchSim(id, fn) {
  const i = state.sims.findIndex((s) => s.id === id); if (i < 0) return null;
  const d = changeRecord(state.sims[i], fn, { touch: true });
  if (d === state.sims[i]) return d;
  const list = state.sims.slice(); list[i] = d; state = { sims: list }; persist(); emit();
  return d;
}
export function deleteSim(id) { if (!requireLogin()) return false; state = { sims: state.sims.filter((s) => s.id !== id) }; persist(); emit(); }

/** persona: 기본 인물(PERSONAS) 또는 직접 만든 프로필. 없으면 setup.gender로 기본 인물 */
export function newSim(given, level, persona) {
  const setup = completeSetup(given);
  const L = LV[level];
  const id = uid('sim');
  const profile = buildProfile(setup, level, setup.gender, persona ? personaForLevel(persona, level) : undefined);
  const t = Date.now();
  return {
    id, createdAt: t, updatedAt: t, status: 'active', level, setup: structuredClone(setup), profile,
    msgs: [],
    trend: [{ v: L.start }],
    // starting meters come from the difficulty level (setup values, not an evaluation); scores stay empty until the AI scores a turn
    cur: { satisfaction: L.start, trust: L.meters.trust * 18, interest: 50, mood: L.start >= 60 ? '호의' : L.start >= 40 ? '중립' : '의심', why: '', stage: 'open', scores: null, notes: {}, suggest: [], src: 'none', evalAt: 0 },
    debrief: null, debriefError: null, turnError: null,
  };
}
