// 올린 제안서 — 「내용만 참고」: 장마다의 글에서 구조화한 지식 베이스를 만든다(순수 — DOM · 서버 없음).
//   복원한 장표(우리 레이아웃으로 되살린 그림)는 쓰지 않고, 장마다의 글만 읽는다.
//   1) knowledgeRequest   읽은 장 → 서버 작업 chat.deck_knowledge 에 보낼 본문(장마다 제목 + 글)
//   2) buildKnowledge     서버 답(장마다 kind · facts · items) → 지식 베이스 { v, name, slides, sections: [{ key, label, entries: [{ n, title, facts }] }], items }
//   3) knowledgeBlocks    지식 베이스 → 고객 요구사항(자유형식)에 넣을 블록 — 요약 · 원문 매칭 · 자동 구성의 근거가 된다
// 서버 요청은 services/proposal-chat/engine.js 가 한다.
export const KNOWLEDGE_VERSION = 1;
export const KNOWLEDGE_MAX_SLIDES = 160;  // 서버 작업이 한 번에 받는 장 수
const SLIDE_TEXT = 900;                    // 장마다 보내는 글자 수
const TOTAL_TEXT = 48000;                  // 요구사항에 넣는 전체 글자 수(옮긴 제안서와 같은 한도)

/** 지식의 갈래 — 요구사항에 이 순서 · 이 이름으로 묶여 들어간다(other = 표지 · 목차 · 간지: 넣지 않는다) */
export const KNOWLEDGE_SECTIONS = [
  ['customer', '고객 현황'], ['need', '요구 · 과제'], ['offering', '제안 내용'], ['effect', '기대 효과'],
  ['case', '도입 사례'], ['plan', '일정 · 범위'], ['price', '비용 · 조건'],
];

/** 서버 작업 본문 — slides: [{ n, title, text }] (domain/proposals/deck-plan.js deckSlides) */
export function knowledgeRequest(slides) {
  return { slides: (slides || []).slice(0, KNOWLEDGE_MAX_SLIDES).map((s) => ({ n: s.n, title: s.title || '', text: String(s.text || '').slice(0, SLIDE_TEXT) })) };
}

/**
 * 서버 답 rows: [{ n, kind, facts, items }] → 지식 베이스. 사실이 하나도 없는 장은 넣지 않고, 장은 원본 순서 그대로 갈래 안에 놓인다.
 * items: 장에 이름이 적힌 제품 · 솔루션 · 서비스(처음 나온 순서, 같은 이름은 한 번).
 */
export function buildKnowledge(rows, slides, file = {}) {
  const byN = new Map((slides || []).map((s) => [s.n, s]));
  const sections = KNOWLEDGE_SECTIONS.map(([key, label]) => ({ key, label, entries: [] }));
  const items = [];
  for (const row of [...(rows || [])].sort((a, b) => a.n - b.n)) {
    for (const name of row.items || []) if (!items.some((x) => x.toLowerCase() === name.toLowerCase())) items.push(name);
    const section = sections.find((x) => x.key === row.kind);
    const facts = (row.facts || []).map((x) => String(x).trim()).filter(Boolean);
    if (!section || !facts.length) continue;
    section.entries.push({ n: row.n, title: (byN.get(row.n) || {}).title || '', facts });
  }
  return { v: KNOWLEDGE_VERSION, name: file.name || '', slides: (slides || []).length, sections: sections.filter((x) => x.entries.length), items };
}

/** 지식 베이스의 사실 수 */
export const knowledgeFacts = (kb) => ((kb && kb.sections) || []).reduce((n, s) => n + s.entries.reduce((m, e) => m + e.facts.length, 0), 0);

/**
 * 지식 베이스 → 요구사항에 넣을 블록 [{ k: 'h', n, t } | { k: 'p', t }] (services/attachment-extract.js blocksToSegs 가 읽는 모양).
 * 갈래 이름을 제목으로, 그 아래 장마다 「[n쪽] 제목」과 사실을 한 줄씩. 끝에 이름이 적힌 제품 · 솔루션을 한 줄로.
 */
export function knowledgeBlocks(kb) {
  const blocks = [];
  let room = TOTAL_TEXT;
  for (const section of (kb && kb.sections) || []) {
    blocks.push({ k: 'h', n: 2, t: section.label });
    for (const e of section.entries) {
      if (room <= 0) break;
      const text = [`[${e.n}쪽] ${e.title}`.trim(), ...e.facts.map((f) => '- ' + f)].join('\n').slice(0, room);
      blocks.push({ k: 'p', t: text });
      room -= text.length;
    }
  }
  if (kb && kb.items && kb.items.length && room > 0) {
    blocks.push({ k: 'h', n: 2, t: '제품 · 솔루션' });
    blocks.push({ k: 'p', t: kb.items.join(', ').slice(0, room) });
  }
  return blocks;
}
