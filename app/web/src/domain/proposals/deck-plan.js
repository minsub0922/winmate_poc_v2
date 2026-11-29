// 제안서 옮기기 — 올린 제안서(PPTX · PDF)의 장을 우리 파트(관리자 「전체 파트」)로 나누고, 그 내용으로 구성을 정한다(순수 — DOM · 서버 없음).
//   1) deckSlides      읽은 문서(domain/review/parse-document.js) → 옮길 장 [{ n, title, text, pics, tables, charts }]
//   2) planRequest     서버 작업 chat.deck_plan 에 보낼 본문(장마다 제목 + 글 앞부분)
//   3) groupPlan       서버 답(장 → 파트 | skip) → { parts: [{ key, slides: [n] }], skipped: [n] } (파트는 원본에 처음 나온 순서)
//   4) pickComposition 관리자 구성 가운데 원본과 파트가 가장 많이 겹치는 구성 + 원본에 없는 파트(구성에서 뺀다)
//   5) deckBlocks      파트별로 묶은 원본 글 — 고객 요구사항(자유형식)에 그대로 들어가 요약 · 매칭 · 자동 구성의 근거가 된다
// 파일 읽기 · 서버 요청 · 적용은 services/deck-import/index.js.
export const DECK_MAX_SLIDES = 160;   // 서버 작업이 한 번에 받는 장 수
const SLIDE_TEXT = 500;               // 파트를 고를 때 보내는 장마다 글자 수
const BLOCK_TEXT = 1600;              // 요구사항에 넣는 장마다 글자 수
const TOTAL_TEXT = 48000;             // 요구사항에 넣는 전체 글자 수

const tidy = (s) => String(s || '').replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

/** 읽은 문서 → 옮길 장(숨긴 장 · 글이 전혀 없는 장은 뺀다). 장 번호는 원본의 번호 그대로 */
export function deckSlides(doc) {
  return ((doc && doc.units) || []).filter((u) => !u.hidden).map((u) => {
    const title = tidy(u.title).replace(/\n/g, ' ').slice(0, 160);
    let text = tidy(u.text);
    if (title && text.split('\n')[0].trim() === title) text = text.split('\n').slice(1).join('\n').trim();
    return { n: u.n, title, text, pics: u.nPic || 0, tables: u.nTable || 0, charts: u.nChart || 0 };
  }).filter((s) => s.title || s.text);
}

/** 서버 작업(chat.deck_plan) 본문 — parts: [{ key, name, goal }] */
export function planRequest(slides, parts) {
  return {
    parts: parts.map((p) => ({ key: p.key, name: p.name, goal: p.goal || '' })),
    slides: slides.slice(0, DECK_MAX_SLIDES).map((s) => ({ n: s.n, title: s.title, text: s.text.slice(0, SLIDE_TEXT), ...(s.pics ? { pics: s.pics } : {}), ...(s.tables ? { tables: s.tables } : {}), ...(s.charts ? { charts: s.charts } : {}) })),
  };
}

/** 서버 답 rows: [{ n, part }] → 파트별 장 묶음. 서버에 보내지 못한 장(DECK_MAX_SLIDES 뒤)은 over 로 따로 센다 */
export function groupPlan(rows, slides, keys) {
  const allowed = new Set(keys), sent = new Set(slides.slice(0, DECK_MAX_SLIDES).map((s) => s.n));
  const partOf = new Map((rows || []).filter((r) => r && sent.has(r.n)).map((r) => [r.n, r.part]));
  const parts = [], skipped = [];
  for (const s of slides) {
    if (!sent.has(s.n)) continue;
    const key = partOf.get(s.n);
    if (!allowed.has(key)) { skipped.push(s.n); continue; }
    let part = parts.find((x) => x.key === key);
    if (!part) { part = { key, slides: [] }; parts.push(part); }
    part.slides.push(s.n);
  }
  return { parts, skipped, over: slides.length - sent.size };
}

/**
 * 원본의 파트(keys)에 맞는 관리자 구성 — 겹치는 파트가 가장 많은 구성(같으면 원본에 없는 파트가 적은 구성, 그래도 같으면 앞의 구성).
 * → { base, drop: [구성에서 뺄 파트], missing: [원본에는 있지만 이 구성에 없는 파트] } | null
 *   keep: 원본에 없어도 빼지 않는 파트(제품 스펙 — 모든 구성의 끝) · min: 구성이 가져야 하는 파트 수(4 — 목차 장의 칸 수)
 */
export function pickComposition(keys, templates, { keep = ['pspec'], min = 4 } = {}) {
  const have = new Set(keys);
  let best = null;
  for (const t of templates || []) {
    const hit = t.tocs.filter((k) => have.has(k)).length;
    const extra = t.tocs.filter((k) => !have.has(k) && !keep.includes(k)).length;
    if (!best || hit > best.hit || (hit === best.hit && extra < best.extra)) best = { t, hit, extra };
  }
  if (!best || !best.hit) return null;
  const { t } = best;
  const drop = t.tocs.filter((k) => !have.has(k) && !keep.includes(k));
  // 파트가 min 보다 적어지면 뺀 파트를 구성 순서대로 되돌린다
  while (t.tocs.length - drop.length < min && drop.length) drop.shift();
  return { base: t.id, drop, missing: keys.filter((k) => !t.tocs.includes(k)) };
}

/**
 * 파트별로 묶은 원본 글 → 요구사항에 넣을 블록 [{ k: 'h', n, t } | { k: 'p', t }] (services/attachment-extract.js blocksToSegs 가 읽는 모양).
 * 파트 이름을 제목으로, 그 아래 장마다 「[n쪽] 제목」과 글. 건너뛴 장은 넣지 않는다.
 */
export function deckBlocks(plan, slides, labelOf) {
  const byN = new Map(slides.map((s) => [s.n, s]));
  const blocks = [];
  let room = TOTAL_TEXT;
  for (const part of plan.parts) {
    blocks.push({ k: 'h', n: 2, t: labelOf(part.key) });
    for (const n of part.slides) {
      const s = byN.get(n);
      if (!s || room <= 0) continue;
      const body = s.text.slice(0, Math.min(BLOCK_TEXT, room));
      const text = [`[${n}쪽] ${s.title}`.trim(), body].filter(Boolean).join('\n');
      blocks.push({ k: 'p', t: text });
      room -= text.length;
    }
  }
  return blocks;
}

/** 대화 기록에 남기는 요약 — { parts: [{ key, n }], slides, skipped, over } */
export const deckSummary = (plan, slides) => ({ parts: plan.parts.map((p) => ({ key: p.key, n: p.slides.length })), slides: slides.length, skipped: plan.skipped.length, over: plan.over || 0 });
