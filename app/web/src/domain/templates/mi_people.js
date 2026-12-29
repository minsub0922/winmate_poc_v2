// 시장 분석 (MI) 인물 누끼 — 인물 칸은 사진 칸과 다른 종류다 (사용자 지시 2026-12-14:
//   "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해").
//   칸:   레이아웃의 data-slot="Person" data-kind="person" data-body="full"(전신) | "upper"(상반신) — build/toc/mi.py
//   자산: /assets/mi/people/full/<id>.webp(전신) · /assets/mi/people/upper/<id>.webp(상반신) · 표 mi_people.json — build/toc/mi_people.mjs
//         사물 누끼는 /assets/mi/objects/ — 인물이 아니다(인물 칸에 쓰지 않는다).
//         한 사람 · 함께 찍힌 사진 · 여럿이 함께 있는 장면 — 단순히 나란히 붙인 느낌이 나는 연출은 지웠다(사용자 지시 2026-12-29 "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해").
//         연출마다 어울리는 업종(main · also)과 칸(kinds: 고객 · 불편 · 발주 · 사용 조직 …)이 적혀 있다 — 목록 build/toc/mi_people.txt
//           (사용자 지시 2026-12-24: "업종별, 그리고 다양한 상황을 커버할 수 있도록 에셋을 다각화해").
//   규칙: 전신 칸에는 전신 인물만, 상반신 칸에는 상반신 인물만. AI 사진 채우기는 인물 칸을 건드리지 않는다(칸 모드 person — slides/evidence.js LOCKED_FIX),
//         사람은 인물 고르기(components/imagepick.jsx PersonPicker)에서 그 칸 종류의 인물만 고른다. 그릴 때(slides/Slide.jsx applyOverrides)도 칸 종류에 맞는 파일로 맞춘다.
//         누구를 세울지는 서버가 업종 · 칸 · 곁의 글로 고른다(app/api/mi_people.py · POST /api/mi-people: 자동 구성 · 업종 견본과 같은 모듈).
import DOC from './mi_people.json' with { type: 'json' };

/** 인물 종류 — { full: '전신', upper: '상반신' } */
export const PERSON_BODIES = DOC.bodies;
const BY_ID = new Map(DOC.people.map((p) => [p.id, p]));
// 붙인 느낌이 나서 지운 연출 → 그 컷에 있던 한 사람의 연출. 예전에 저장한 제안서가 지운 주소를 갖고 있을 때만 쓴다
const GONE = DOC.gone || {};
const heir = (body, id) => GONE[body + '/' + id] || GONE[id] || '';
const OBJECTS = new Map(DOC.objects.map((o) => [o.id, o]));
const TYPED = /^\/assets\/mi\/people\/(full|upper)\/([a-z0-9_]+)\.webp$/;
const FLAT = /^\/assets\/mi\/people\/(?:cut-|person-)([a-z0-9_]+)\.webp$/;   // 2026-12-10 ~ 12-14 의 주소(전신 · 상반신 · 사물이 한 폴더) — 저장된 제안서가 갖고 있을 수 있다

/** 인물 칸인가 — { kind: 'person' } */
export const isPersonSlot = (slot) => !!slot && slot.kind === 'person';
/** 칸의 인물 종류 — 'full' | 'upper' (표시가 없는 인물 칸은 전신) */
export const personBody = (slot) => (slot && Object.hasOwn(PERSON_BODIES, slot.body) ? slot.body : 'full');
/** 칸 이름 — '인물 · 전신' | '인물 · 상반신' */
export const personSlotName = (slot) => '인물 · ' + PERSON_BODIES[personBody(slot)];

/** 연출이 맡는 칸 — { c: '고객 · 이용자', p: '불편 · 기다림', … } */
export const PERSON_KINDS = DOC.kinds;
/** 업종 묶음 — { HT: { name: '호텔 · 숙박', vids: […] }, … } */
export const PERSON_GROUPS = DOC.groups;
const KIN = { TP: 'CU', VN: 'CU', SF: 'CU', RG: 'CU', AD: 'MA', MB: 'MA', OE: 'TL', ID: 'RS', MI: 'PB' };   // 앱의 업종 갈래 가운데 이 표의 묶음과 이름이 다른 것(app/api/mi_people.py KIN)
/** 세부 업종 id('fb_cafe') 또는 업종 갈래('FB' · 'TP') → 업종 묶음('FB') — 모르면 빈 문자열 */
export function personGroup(name) {
  const s = KIN[name] || String(name || '');
  return Object.hasOwn(PERSON_GROUPS, s) ? s : Object.keys(PERSON_GROUPS).find((k) => PERSON_GROUPS[k].vids.includes(s)) || '';
}
const inGroup = (names, group) => names.some((x) => x === '*' || x === group || PERSON_GROUPS[group].vids.includes(x));
/** 그 업종 묶음에 서는 연출인가(모든 업종에 서는 연출 포함 — not 에 적힌 업종은 뺀다) */
export const personFits = (p, group) => !group || (!p.not?.includes(group) && (inGroup(p.main, group) || inGroup(p.also, group)));
/** 그 칸을 맡는 연출인가 — only 가 붙은 칸은 적힌 업종에서만(공사 조끼 = 제조에서만 「사용 조직」) */
export const personDoes = (p, kind, group = '') => !kind || (p.kinds.includes(kind) && (!group || !p.only?.[kind] || inGroup(p.only[kind], group)));

/** 그 종류의 인물 자산 [{ id, body, src, w, h, role, n, words, kinds, main, also, only, not }] — 표 순서. old(저장된 제안서 때문에 남겨 둔 연출)는 권하지 않는다 */
export const peopleOf = (body) => DOC.people.filter((p) => p[body] && !p.old).map((p) => ({ id: p.id, body, role: p.role, n: p.n, words: p.words, kinds: p.kinds, main: p.main, also: p.also, only: p.only, not: p.not, ...p[body] }));
/** 그릴 때의 주소 — 인물 그림에는 표의 판(rev)을 붙인다. 같은 이름으로 내용이 바뀐 그림을 브라우저가 예전 것으로 그리지 않게(vp_people.js vpFresh 와 같은 이유).
 *  저장하는 주소에는 붙이지 않는다(personOf 는 ? 뒤를 떼고 찾는다) */
export const miFresh = (src) => { const s = String(src || ''); return DOC.rev && TYPED.test(s) ? s + '?v=' + DOC.rev : s; };

/** 주소 → { id, body } — 인물 자산이 아니면 null. 예전 주소는 전신으로 읽는다 */
export function personOf(src) {
  const s = String(src || '').split(/[?#]/)[0];
  const m = TYPED.exec(s);
  if (m && heir(m[1], m[2])) return { id: heir(m[1], m[2]), body: m[1], gone: true };
  if (m) return BY_ID.has(m[2]) ? { id: m[2], body: m[1] } : null;
  const f = FLAT.exec(s);
  return f && BY_ID.has(f[1]) ? { id: f[1], body: 'full' } : f && heir('full', f[1]) ? { id: heir('full', f[1]), body: 'full', gone: true } : null;
}

/** 예전 주소(people/cut-<id> · people/person-<id>) → 지금 주소(인물은 전신 폴더, 사물은 objects/). 지운 연출의 주소 → 대신 보일 연출. 그 밖의 주소는 그대로 */
export function miLegacySrc(src) {
  const who = personOf(src);
  if (who?.gone) { const row = BY_ID.get(who.id); return (row[who.body] || row.full || row.upper).src; }
  const f = typeof src === 'string' && FLAT.exec(src);
  if (!f) return src;
  if (BY_ID.has(f[1])) return (BY_ID.get(f[1]).full || BY_ID.get(f[1]).upper).src;
  return OBJECTS.has(f[1]) ? OBJECTS.get(f[1]).src : src;
}

/**
 * 칸 종류에 맞는 인물 주소 — 같은 사람의 그 종류 파일(전신 칸 → full · 상반신 칸 → upper). 예전 주소도 여기서 맞춘다.
 * 인물 자산이 아니거나(사용자가 올린 그림 …) 그 사람의 그 종류 파일이 없으면 그대로.
 */
export function personSrcFor(src, body) {
  const who = personOf(src);
  if (!who) return miLegacySrc(src);
  const want = Object.hasOwn(PERSON_BODIES, body) ? body : who.body;
  const row = BY_ID.get(who.id);
  if (!who.gone && want === who.body && TYPED.test(String(src).split(/[?#]/)[0])) return src;   // 이미 그 종류의 파일(목록에서 뺀 상반신도 저장된 제안서의 것은 그대로)
  return (row[want] || row.full || row.upper).src;
}

/** 인물 찾기 — 역할 · 찾는 말에 낱말이 모두 든 것(빈 검색은 전부). group · kind 를 주면 그 업종 묶음 · 그 칸의 연출만 */
export function searchPeople(list, query, { group = '', kind = '' } = {}) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if ((group && !personFits(p, group)) || !personDoes(p, kind, group)) return false;
    if (!words.length) return true;
    const text = (p.role + ' ' + p.words.join(' ') + ' ' + p.id).toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const plain = (v) => String((v && typeof v === 'object' ? v.html : v) ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim();
const texts = (t) => Object.fromEntries(Object.entries(t || {}).map(([i, v]) => [i, plain(v)]).filter(([, v]) => v));
async function ask(body, signal) {
  try {
    const r = await fetch('/api/mi-people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal, body: JSON.stringify(body) });
    return r.ok ? await r.json() : null;
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    return null;
  }
}
/**
 * 시장 분석 장들의 인물 칸에 놓을 연출을 서버에 묻는다 — sheets: [{ f, t(글 값), keep?: { 그림 칸: 지금 그림 주소 }, was?: 고치기 전 글 값 }]
 *   vertical: 세부 업종 · ind: 업종 갈래(세부 업종을 모를 때) · used: 이 제안서의 다른 장에 이미 놓인 인물 주소 · seed: 고객 · 제안 이름(같은 업종이라도 고객마다 다른 연출).
 *   → 장마다 { 그림 칸: 그림 값 } | 묻지 못하면 null(지금 그림 그대로 둔다)
 */
export async function pickMiPeople({ vertical = '', ind = '', seed = '', sheets = [], used = [] } = {}, { signal } = {}) {
  const got = await ask({ vertical, ind, seed, used, sheets: sheets.map((x) => ({ f: x.f, t: texts(x.t), keep: x.keep || {}, was: x.was ? texts(x.was) : null })) }, signal);
  return got && Array.isArray(got.picks) && got.picks.length === sheets.length ? got.picks : null;
}
/** 인물 고르기의 차례 — 그 칸에 어울리는 연출의 id 부터(업종 · 칸 · 곁의 글). 묻지 못하면 빈 목록(표 순서 그대로) */
export async function rankMiPeople({ vertical = '', ind = '', seed = '', f = '', i = '', t = {} } = {}, { signal } = {}) {
  const got = await ask({ vertical, ind, seed, rank: { f, i: String(i), t: texts(t) } }, signal);
  return got && Array.isArray(got.order) ? got.order : [];
}
