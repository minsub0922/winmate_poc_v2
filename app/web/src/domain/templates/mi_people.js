// 시장 분석 (MI) 인물 누끼 — 인물 칸은 사진 칸과 다른 종류다 (사용자 지시 2026-12-14:
//   "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해").
//   칸:   레이아웃의 data-slot="Person" data-kind="person" data-body="full"(전신) | "upper"(상반신) — build/toc/mi.py
//   자산: /assets/mi/people/full/<id>.webp(전신) · /assets/mi/people/upper/<id>.webp(상반신) · 표 mi_people.json — build/toc/mi_people.mjs
//         사물 누끼는 /assets/mi/objects/ — 인물이 아니다(인물 칸에 쓰지 않는다).
//   규칙: 전신 칸에는 전신 인물만, 상반신 칸에는 상반신 인물만. AI 사진 채우기는 인물 칸을 건드리지 않는다(칸 모드 person — slides/evidence.js LOCKED_FIX),
//         사람은 인물 고르기(components/imagepick.jsx PersonPicker)에서 그 칸 종류의 인물만 고른다. 그릴 때(slides/Slide.jsx applyOverrides)도 칸 종류에 맞는 파일로 맞춘다.
import DOC from './mi_people.json' with { type: 'json' };

/** 인물 종류 — { full: '전신', upper: '상반신' } */
export const PERSON_BODIES = DOC.bodies;
const BY_ID = new Map(DOC.people.map((p) => [p.id, p]));
const OBJECTS = new Map(DOC.objects.map((o) => [o.id, o]));
const TYPED = /^\/assets\/mi\/people\/(full|upper)\/([a-z0-9_]+)\.webp$/;
const FLAT = /^\/assets\/mi\/people\/(?:cut-|person-)([a-z0-9_]+)\.webp$/;   // 2026-12-10 ~ 12-14 의 주소(전신 · 상반신 · 사물이 한 폴더) — 저장된 제안서가 갖고 있을 수 있다

/** 인물 칸인가 — { kind: 'person' } */
export const isPersonSlot = (slot) => !!slot && slot.kind === 'person';
/** 칸의 인물 종류 — 'full' | 'upper' (표시가 없는 인물 칸은 전신) */
export const personBody = (slot) => (slot && Object.hasOwn(PERSON_BODIES, slot.body) ? slot.body : 'full');
/** 칸 이름 — '인물 · 전신' | '인물 · 상반신' */
export const personSlotName = (slot) => '인물 · ' + PERSON_BODIES[personBody(slot)];

/** 그 종류의 인물 자산 [{ id, body, src, w, h, role, n, words }] — 표 순서 */
export const peopleOf = (body) => DOC.people.filter((p) => p[body]).map((p) => ({ id: p.id, body, role: p.role, n: p.n, words: p.words, ...p[body] }));

/** 주소 → { id, body } — 인물 자산이 아니면 null. 예전 주소는 전신으로 읽는다 */
export function personOf(src) {
  const s = String(src || '').split(/[?#]/)[0];
  const m = TYPED.exec(s);
  if (m) return BY_ID.has(m[2]) ? { id: m[2], body: m[1] } : null;
  const f = FLAT.exec(s);
  return f && BY_ID.has(f[1]) ? { id: f[1], body: 'full' } : null;
}

/** 예전 주소(people/cut-<id> · people/person-<id>) → 지금 주소(인물은 전신 폴더, 사물은 objects/). 그 밖의 주소는 그대로 */
export function miLegacySrc(src) {
  const f = typeof src === 'string' && FLAT.exec(src);
  if (!f) return src;
  if (BY_ID.has(f[1])) return BY_ID.get(f[1]).full.src;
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
  return (row[want] || row[who.body] || row.full).src;
}

/** 인물 찾기 — 역할 · 찾는 말에 낱말이 모두 든 것(빈 검색은 전부) */
export function searchPeople(list, query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((p) => { const text = (p.role + ' ' + p.words.join(' ') + ' ' + p.id).toLowerCase(); return words.every((w) => text.includes(w)); });
}
