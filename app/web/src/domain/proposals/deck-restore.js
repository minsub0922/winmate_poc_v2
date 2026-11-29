// 올린 제안서 — 「장표를 살려 쓴다」: 우리 레이아웃으로 복원한 장을 원본 순서 그대로 목차로 묶는다(순수 — DOM · 서버 없음).
//   복원(실제 PPT 와 같은 모양의 레이아웃 HTML 로 되살리기)은 services/deck-restore/index.js, 보관은 repositories/chat-decks.js.
//   여기는 묶는 규칙과 글 바꾸기(제품 이름)만 있다.
export const RESTORE_VERSION = 1;
export const RESTORE_MAX_SLIDES = 160;

/** 복원한 장의 레이아웃 id — 「내 템플릿」과 같은 갈래(L_MY_ — 저장된 내용을 그대로 그리는 장)지만 라이브러리에는 넣지 않는다 */
export const restoredLayoutId = (deckId, n) => 'L_MY_DK' + deckId + '_' + n;
export const isRestoredLayout = (f) => /^L_MY_DK[A-Za-z0-9]+_\d+$/.test(String(f || ''));
export const deckOfLayout = (f) => { const m = /^L_MY_DK([A-Za-z0-9]+)_\d+$/.exec(String(f || '')); return m ? m[1] : null; };

/**
 * 장 → 목차. rows: [{ n, part }] (서버 chat.deck_plan — part 는 파트 key 또는 'skip' = 표지 · 목차 · 간지 · 감사 인사).
 *   · 원본 순서를 바꾸지 않는다 — 이웃한 같은 파트의 장이 한 목차가 되고, 같은 파트가 떨어져 다시 나오면 새 목차다.
 *   · 맨 앞의 skip 장 하나는 표지다(cover). 그 밖의 skip 장은 바로 뒤 목차의 앞에 붙고, 뒤에 목차가 없으면 마지막 목차의 끝에 붙는다.
 *   · 파트에 든 장이 하나도 없으면(모두 skip) 전체가 한 목차('free')다.
 * → { cover: n | null, groups: [{ key, slides: [n] }] }
 */
export function groupRestored(slides, rows, keys = []) {
  const allowed = new Set(keys);
  const partOf = new Map((rows || []).map((r) => [r.n, allowed.has(r.part) ? r.part : 'skip']));
  const order = (slides || []).map((s) => s.n);
  let cover = null;
  const body = order.slice();
  if (body.length > 1 && (partOf.get(body[0]) || 'skip') === 'skip') cover = body.shift();
  const groups = [];
  let waiting = [];
  for (const n of body) {
    const key = partOf.get(n) || 'skip';
    if (key === 'skip') { waiting.push(n); continue; }
    const last = groups[groups.length - 1];
    if (last && last.key === key && !waiting.length) last.slides.push(n);
    else { groups.push({ key, slides: [...waiting, n] }); waiting = []; }
  }
  if (waiting.length) {
    if (groups.length) groups[groups.length - 1].slides.push(...waiting);
    else groups.push({ key: 'free', slides: waiting });
  }
  return { cover, groups };
}

const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * 글 안의 이름 바꾸기 — pairs: [[찾을 말, 바꿀 말]] (긴 말부터 · 대소문자 무시). 영문 · 숫자로 된 말(모델 코드)은 낱말 경계에서만 바꾼다
 * (QM55C 가 QM55C-N 안에서 바뀌지 않게). → 바뀐 글(바뀐 것이 없으면 같은 값)
 */
export function swapNames(text, pairs) {
  let out = String(text == null ? '' : text);
  for (const [from, to] of [...(pairs || [])].filter(([a, b]) => a && b && a !== b).sort((a, b) => b[0].length - a[0].length)) {
    const ascii = /^[\x20-\x7e]+$/.test(from);
    const re = new RegExp(ascii ? '(?<![A-Za-z0-9])' + escapeRegExp(from) + '(?![A-Za-z0-9-])' : escapeRegExp(from), 'gi');
    out = out.replace(re, to);
  }
  return out;
}
