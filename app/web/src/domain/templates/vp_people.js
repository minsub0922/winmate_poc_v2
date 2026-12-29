// 가치 제안 (VP) 상세 장(L_VS_CORE_n)의 BEFORE · AFTER 인물 — 문장이 말하는 상황을 그림으로 보여 주는 연출 컷.
//   사용자 지시: "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해"(2026-12-14) ·
//     "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼. 하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."(2026-12-28)
//     "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해"(2026-12-29)
//     → 컷 = 한 사람(또는 함께 찍힌 사진) × 차림, 또는 서로 보고 같은 일을 하는 두 사람. 업종마다 세울 수 있는 차림이 다르다(vs).
//   칸:   레이아웃의 인물 칸(data-slot="Person" · data-kind="person" · data-body="upper") + data-phase="before"(도입 전 — 레이아웃이 흑백 · 연하게) | "after"(도입 후)
//         + data-of="<그 문장의 글 칸>" — app/scripts/vertical_standard/layouts.py core
//   자산: /assets/vp/people/upper/<id>.webp · 표 vp_people.json(화면용 요약) · 업종 × 제품/솔루션 사례 vp_cases.json — app/scripts/vertical_standard/vp_people_import.mjs
//   규칙: 그 줄의 전 · 후 문장의 상황으로 고른다 — 고르기는 서버가 한다(app/api/vp_people.py · POST /api/vp-people: 자동 구성 · 표준 덱 빌더와 같은 모듈).
//         한 제안서에 같은 그림은 한 번, 같은 줄의 전과 후는 서로 다른 사람, 문장이 없으면 일부러 비운다(「이미지 확인 필요」를 띄우지 않는다).
//         AI 사진 채우기는 인물 칸을 건드리지 않는다(칸 모드 person). 사람이 바꿀 때는 인물 고르기(components/imagepick.jsx)에서 연출 컷만 고른다.
import DOC from './vp_people.json' with { type: 'json' };
import { postJson } from "../../api/client.js";

/** 상황 이름 — { wait: '앉아서 · 서서 기다림', … } */
export const VP_STAGES = DOC.stages;
/** 업종 — [[id, 이름, 묶음 이름]] (표준 제안서 44종) */
export const VP_VERTICALS = DOC.verticals;
export const VP_CORE = /^L_VS_CORE_[123]$/;
/** 상세 장의 인물 칸: 그림 칸 번호 → { row 줄, phase 'B' | 'A', text 그 문장의 글 칸, tag 그 줄 제품 · 솔루션 이름의 글 칸 } */
export const VP_CORE_SLOTS = { 2: { row: 0, phase: 'B', text: 7, tag: 5 }, 3: { row: 0, phase: 'A', text: 9, tag: 5 }, 4: { row: 1, phase: 'B', text: 14, tag: 12 }, 5: { row: 1, phase: 'A', text: 16, tag: 12 } };
/** 예전 칸(지금은 요소가 없다) — 상세 장은 줄 번호 3 · 10 과 단계 2 의 8 · 15, 니즈 장은 열 이름 3 · 4 · 5 */
export const VP_DEAD = { core: ['3', '8', '10', '15'], needs: ['3', '4', '5'] };
export const VP_REMOVED_TEXT = VP_DEAD.core;
export function isLegacyVpDetail(f, ov) {
  return VP_CORE.test(f) && !!ov?.t && VP_REMOVED_TEXT.some((i) => Object.hasOwn(ov.t, i)) && !Object.keys(VP_CORE_SLOTS).some((i) => Object.hasOwn(ov.img || {}, i));
}

// 표를 편다 — 업종은 VP_VERTICALS 차례의 자리를 켠 수(36진수), 빈 글자 = 어디나
const places = (mask) => { if (!mask) return null; const n = parseInt(mask, 36); return new Set(VP_VERTICALS.filter((_, i) => Math.floor(n / 2 ** i) % 2).map(([id]) => id)); };
const PEOPLE = DOC.people.map(([id, pose, name, vs, home]) => ({ id, name, pose, ...DOC.poses[pose], vs: places(vs), home: places(home), src: DOC.dir + id + '.webp', w: DOC.size[0], h: DOC.size[1] }));
const BY_SRC = new Map(PEOPLE.map((p) => [p.src, p]));

/** 전 · 후 인물 칸인가 — 인물 칸 가운데 단계 표시(data-phase)가 있는 칸 */
export const isVpPersonSlot = (slot) => !!slot && slot.kind === 'person' && (slot.phase === 'before' || slot.phase === 'after');
/** 칸 이름 — '도입 전 인물' | '도입 후 인물' */
export const vpSlotName = (slot) => (slot && slot.phase === 'before' ? '도입 전(BEFORE)' : '도입 후(AFTER)') + ' 인물';
/** 연출 컷 전부 [{ id, name, pose, n, stage, words, vs(세울 수 있는 업종 · null = 어디나), home(흔한 업종), src, w, h }] */
export const vpPeople = () => PEOPLE;
/** 그 업종에 세울 수 있는 차림인가 · 그 업종에 흔한 차림인가 */
export const vpFits = (p, vertical) => !vertical || !p.vs || p.vs.has(vertical);
export const vpHome = (p, vertical) => !!vertical && (!p.home || p.home.has(vertical));
/** 주소 → 연출 컷(이 표의 그림이 아니면 null) */
export const vpPersonOf = (src) => BY_SRC.get(String(src || '').split(/[?#]/)[0]) || null;
/** 그릴 때의 주소 — 연출 컷 폴더의 그림에는 표의 판(rev)을 붙인다. 컷 파일은 이름이 같은 채 내용이 바뀌는데(다시 뽑은 컷) 서버가 캐시 지시를 주지 않아
 *  브라우저가 몇 시간 동안 예전 그림을 쓴다 → 문장은 새것 · 그림은 예전 것으로 보인다. 저장하는 주소에는 붙이지 않는다(vpPersonOf 는 ? 뒤를 떼고 찾는다) */
export const vpFresh = (src) => { const s = String(src || ''); return DOC.rev && s.startsWith(DOC.dir) && !/[?#]/.test(s) ? s + '?v=' + DOC.rev : s; };
/** 인물 칸에 넣는 값 — 누끼는 통째로(contain), 칸의 자리 · 흑백 처리는 레이아웃이 한다 */
export const vpPicture = (p) => ({ src: p.src, fit: 'contain', name: p.name, keep: true });
/** 맞는 연출이 없는 인물 칸 — 일부러 비워 둔다 */
export const vpEmpty = () => ({ src: '', hidden: true, intentional: true, name: '' });

/** 연출 찾기 — 이름 · 찾는 말(역할 · 소품 · 동작) · 상황 이름에 낱말이 모두 든 것(빈 검색은 전부). stage 를 주면 그 상황이 보이는 컷만, vertical 을 주면 그 업종에 세울 수 있는 컷만 */
export function searchVpPeople(list, query, { stage = '', vertical = '' } = {}) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (stage && !p.stage.includes(stage)) return false;
    if (!vpFits(p, vertical)) return false;
    if (!words.length) return true;
    const text = [p.name, ...p.words, ...p.stage.map((k) => VP_STAGES[k] || ''), p.id].join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

const plain = (v) => String((v && typeof v === 'object' ? v.html : v) ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim();

/**
 * 상세 장들의 인물 칸을 서버에 묻는다 — sheets: [{ f, t(글 값), img(지금 그림 값), was?: { 글 칸: 그 그림을 고를 때의 문장 } }]
 *   used: 이 제안서의 다른 장에 이미 쓴 연출 컷 주소. → 장마다 { 그림 칸: 그림 값 }(고르지 못한 칸은 일부러 비운 값) | 실패하면 null(지금 그림 그대로 둔다)
 */
export async function pickVpPeople({ vertical = "", ind = "", sheets = [], used = [] } = {}, { signal } = {}) {
  const slots = [];
  sheets.forEach((sh, n) => {
    if (!VP_CORE.test(sh.f)) return;
    for (const [i, at] of Object.entries(VP_CORE_SLOTS)) {
      if (sh.skip?.includes(i)) continue;
      const now = sh.img && sh.img[i];
      slots.push({ key: n + ":" + i, sheet: n, row: at.row, phase: at.phase, text: plain(sh.t && sh.t[at.text]), tag: plain(sh.t && sh.t[at.tag]), keep: now && now.src && vpPersonOf(now.src) ? now.src : "", was: sh.was && sh.was[at.text] || "" });
    }
  });
  if (!slots.length) return sheets.map(() => ({}));
  let got;
  try {
    got = (await postJson("/api/vp-people", { vertical, ind, used, slots, distinct: true }, signal)).picks || {};
  } catch (e) {
    if (signal?.aborted || e?.code === "cancelled") throw e;
    return null;
  }
  return sheets.map((sh, n) => {
    if (!VP_CORE.test(sh.f)) return {};
    const out = {};
    for (const i of Object.keys(VP_CORE_SLOTS)) {
      if (sh.skip?.includes(i)) continue;
      const c = got[n + ":" + i];
      out[i] = c ? { src: c.src, fit: "contain", name: c.name, keep: true } : vpEmpty();
    }
    return out;
  });
}

/** 상세 장의 고객 요구사항(글 칸 2) — 같은 파트 니즈 장에서 이 제안이 답하는 니즈의 고객 목소리 그대로(없으면 빈 문자열) */
export function vpNeedQuote(f, needsText) {
  if (!VP_CORE.test(f) || !needsText) return "";
  const q = plain(needsText[String(7 + 7 * (Number(f.at(-1)) - 1))]);
  return !q ? '' : /^[“"]/.test(q) ? q : '“' + q.replace(/^[”"]+|[”"]+$/g, '') + '”';
}

/** 그 칸의 문장 · 제품에 어울리는 차례로 컷 이름을 받는다(자동 구성과 같은 고르기) — place: { vertical, ind, f, i, t }. 칸이 아니거나 실패하면 빈 목록 */
export async function rankVpPeople(place, { signal } = {}) {
  const at = place && VP_CORE.test(place.f || '') && VP_CORE_SLOTS[place.i];
  if (!at) return [];
  const r = await fetch('/api/vp-people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal,
    body: JSON.stringify({ vertical: place.vertical || '', ind: place.ind || '', rank: { phase: at.phase, text: plain(place.t && place.t[at.text]), tag: plain(place.t && place.t[at.tag]) } }) });
  return r.ok ? (await r.json()).order || [] : [];
}
