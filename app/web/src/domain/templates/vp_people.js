// 가치 제안 (VP) 상세 장(L_VS_CORE_n)의 BEFORE · AFTER 인물 — 문장이 말하는 상황을 그림으로 보여 주는 연출 컷.
//   사용자 지시(2026-12-14): "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해. 표정은 중요하지않아!!!" ·
//     "다른 모션 동작 이면 다른 사람으로 보는거야. 사람 자체의 다양성이 중요한게 아니라 연출의 이슈야"
//   칸:   레이아웃의 인물 칸(data-slot="Person" · data-kind="person" · data-body="upper") + data-phase="before"(도입 전 — 레이아웃이 흑백 · 연하게) | "after"(도입 후)
//         + data-of="<그 문장의 글 칸>" — app/scripts/vertical_standard/layouts.py core
//   자산: /assets/vp/people/upper/<id>.webp · 표 vp_people.json(화면용 요약) — app/scripts/vertical_standard/vp_people_import.mjs
//   규칙: 그 줄의 전 · 후 문장의 상황으로 고른다 — 고르기는 서버가 한다(app/api/vp_people.py · POST /api/vp-people: 자동 구성 · 표준 덱 빌더와 같은 모듈).
//         한 제안서에 같은 그림은 한 번, 같은 줄의 전과 후는 서로 다른 연출, 맞는 연출이 없으면 일부러 비운다(「이미지 확인 필요」를 띄우지 않는다).
//         AI 사진 채우기는 인물 칸을 건드리지 않는다(칸 모드 person). 사람이 바꿀 때는 인물 고르기(components/imagepick.jsx)에서 연출 컷만 고른다.
import DOC from './vp_people.json' with { type: 'json' };

/** 상황 이름 — { crowd: '여럿이 몰림 · 줄', … } */
export const VP_STAGES = DOC.stages;
/** 컷 종류 — { studio: '스튜디오', single: '새 동작', new: '새 역할', scene: '여러 사람 장면' } */
export const VP_KINDS = DOC.kinds;
export const VP_CORE = /^L_VS_CORE_\d$/;
/** 상세 장의 인물 칸: 그림 칸 번호 → { row 줄, phase 'B' | 'A', text 그 문장의 글 칸, tag 그 줄 제품 · 솔루션 이름의 글 칸 } */
export const VP_CORE_SLOTS = { 2: { row: 0, phase: 'B', text: 7, tag: 5 }, 3: { row: 0, phase: 'A', text: 9, tag: 5 }, 4: { row: 1, phase: 'B', text: 14, tag: 12 }, 5: { row: 1, phase: 'A', text: 16, tag: 12 } };
/** 상세 장의 예전 글 칸(요소 없음) — 줄 번호 3 · 10, 단계 2 의 8 · 15. 니즈 장은 열 이름 3 · 4 · 5 */
export const VP_DEAD = { core: ['3', '8', '10', '15'], needs: ['3', '4', '5'] };

const BY_SRC = new Map(DOC.people.map((p) => [p.src, p]));

/** 전 · 후 인물 칸인가 — 인물 칸 가운데 단계 표시(data-phase)가 있는 칸 */
export const isVpPersonSlot = (slot) => !!slot && slot.kind === 'person' && (slot.phase === 'before' || slot.phase === 'after');
/** 칸 이름 — '도입 전 인물' | '도입 후 인물' */
export const vpSlotName = (slot) => (slot && slot.phase === 'before' ? '도입 전(BEFORE)' : '도입 후(AFTER)') + ' 인물';
/** 연출 컷 전부 [{ id, name, kind, n, stage, words, src, w, h }] */
export const vpPeople = () => DOC.people;
/** 주소 → 연출 컷(이 표의 그림이 아니면 null) */
export const vpPersonOf = (src) => BY_SRC.get(String(src || '').split(/[?#]/)[0]) || null;
/** 그릴 때의 주소 — 연출 컷 폴더의 그림에는 표의 판(rev)을 붙인다. 컷 파일은 이름이 같은 채 내용이 바뀌는데(다시 뽑은 컷) 서버가 캐시 지시를 주지 않아
 *  브라우저가 몇 시간 동안 예전 그림을 쓴다 → 문장은 새것 · 그림은 예전 것으로 보인다. 저장하는 주소에는 붙이지 않는다(vpPersonOf 는 ? 뒤를 떼고 찾는다) */
export const vpFresh = (src) => { const s = String(src || ''); return DOC.rev && s.startsWith(DOC.dir) && !/[?#]/.test(s) ? s + '?v=' + DOC.rev : s; };
/** 인물 칸에 넣는 값 — 누끼는 통째로(contain), 칸의 자리 · 흑백 처리는 레이아웃이 한다 */
export const vpPicture = (p) => ({ src: p.src, fit: 'contain', name: p.name, keep: true });
/** 맞는 연출이 없는 인물 칸 — 일부러 비워 둔다 */
export const vpEmpty = () => ({ src: '', hidden: true, intentional: true, name: '' });

/** 연출 찾기 — 이름 · 찾는 말(역할 · 차림 · 소품 · 동작) · 상황 이름에 낱말이 모두 든 것(빈 검색은 전부), stage 를 주면 그 상황이 보이는 컷만 */
export function searchVpPeople(list, query, stage = '') {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (stage && !p.stage.includes(stage)) return false;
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
export async function pickVpPeople({ vertical = '', ind = '', sheets = [], used = [] } = {}, { signal } = {}) {
  const slots = [];
  sheets.forEach((sh, n) => {
    if (!VP_CORE.test(sh.f)) return;
    for (const [i, at] of Object.entries(VP_CORE_SLOTS)) {
      const now = sh.img && sh.img[i];
      slots.push({ key: n + ':' + i, sheet: n, row: at.row, phase: at.phase, text: plain(sh.t && sh.t[at.text]), tag: plain(sh.t && sh.t[at.tag]),
        keep: now && now.src && vpPersonOf(now.src) ? now.src : '', was: (sh.was && sh.was[at.text]) || '' });
    }
  });
  if (!slots.length) return sheets.map(() => ({}));
  let got;
  try {
    const r = await fetch('/api/vp-people', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal, body: JSON.stringify({ vertical, ind, used, slots }) });
    if (!r.ok) return null;
    got = (await r.json()).picks || {};
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    return null;
  }
  return sheets.map((sh, n) => {
    if (!VP_CORE.test(sh.f)) return {};
    const out = {};
    for (const i of Object.keys(VP_CORE_SLOTS)) { const c = got[n + ':' + i]; out[i] = c ? { src: c.src, fit: 'contain', name: c.name, keep: true } : vpEmpty(); }
    return out;
  });
}

/** 상세 장의 고객 요구사항(글 칸 2) — 같은 파트 니즈 장에서 이 제안이 답하는 니즈의 고객 목소리 그대로(없으면 빈 문자열) */
export function vpNeedQuote(f, needsText) {
  const m = /^L_VS_CORE_(\d)$/.exec(f || ''); if (!m || !needsText) return '';
  const q = plain(needsText[String(7 + 7 * (Number(m[1]) - 1))]);
  return !q ? '' : /^[“"]/.test(q) ? q : '“' + q.replace(/^[”"]+|[”"]+$/g, '') + '”';
}
