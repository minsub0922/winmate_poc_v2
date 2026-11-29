// 파일 파서의 계약 — 파일 하나를 읽은 결과의 모양(순수: DOM · 서버 없음).
// 제안서를 만드는 흐름(대화형 제안서 · 요구사항 첨부)은 파일을 직접 읽지 않고 이 결과만 쓴다. 그래서 파서를 통째로 바꿔도
// (다른 환경의 파서 · 이미 파싱된 결과를 돌려주는 서버) 결과가 이 모양이면 나머지는 그대로 동작한다.
//
// 파서 = 아래 함수들을 가진 객체. 없는 함수는 기본 파서(builtin.js)가 맡는다.
//   takes(file)                                   → { units, blocks, restore }   이 파일로 할 수 있는 읽기(동기)
//   readUnits(file, { onStep })                   → Units      장 · 쪽마다의 글              (PPTX · PDF · DOCX · TXT)
//   readBlocks(file)                              → Blocks     본문 블록(제목 · 문단 · 표)   (PPTX · DOCX · XLSX · CSV · HTML · TXT)
//   restoreSlides(file, { id, maxSlides, onProgress }) → Restored  장마다 1280×720 레이아웃 HTML (PPTX · PDF)
//
// Units    = { kind: 'pptx' | 'pdf' | 'docx' | 'txt', aspect?: 가로 ÷ 세로, units: [Unit] }
// Unit     = { n: 원본의 장 · 쪽 번호(1부터), title, text, hidden?, nPic?, nTable?, nChart? }   — 그 밖의 필드는 그대로 둔다
// Blocks   = { blocks: [{ k: 'h', n: 1~6, t } | { k: 'p', t } | { k: 'table', rows, ... }], notes: [문장] }
// Restored = { kind: 'pptx' | 'pdf', editable: 글을 고칠 수 있는가, ratio: 가로 ÷ 세로, warnings: [문장],
//              slides: [{ n, html, title, text, nT: 글 칸 수, nI: 그림 칸 수, pf: 그림으로만 된 장인가(0 | 1), hidden? }],
//              images: Map<그림 id, Blob> }   html 안의 그림은 src="wmimg:<그림 id>" 로 적는다
// 장 번호 n 은 readUnits 와 restoreSlides 가 같은 장을 가리켜야 한다 — 장표를 살려 쓸 때 글이 읽힌 장(Unit)만 그 번호의 복원한 장으로 놓인다.
//   onStep(문장) · onProgress({ phase: 'slide' | 'image', n, total, note? }) 는 진행 표시(부르지 않아도 된다).
// 읽지 못하면 사람에게 보일 문장을 message 로 가진 Error 를 던진다.
export const OPERATIONS = ['readUnits', 'readBlocks', 'restoreSlides'];
export const NO_TEXT = '파일에서 읽을 글자를 찾지 못했어요.';

const bad = (what) => new Error('파일 파서의 결과가 계약과 다릅니다 — ' + what + ' (services/file-parser/contract.js)');
const text = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** 파서 객체인가 — 알려진 함수가 하나라도 있고, 있는 것은 모두 함수 */
export function checkParser(parser) {
  if (!parser || typeof parser !== 'object') throw bad('파서는 객체여야 합니다');
  const names = [...OPERATIONS, 'takes'].filter((k) => parser[k] != null);
  if (!names.some((k) => OPERATIONS.includes(k))) throw bad(OPERATIONS.join(' · ') + ' 가운데 하나는 있어야 합니다');
  for (const k of names) if (typeof parser[k] !== 'function') throw bad(k + ' 는 함수여야 합니다');
  return parser;
}

export function checkTakes(value) {
  const v = value && typeof value === 'object' ? value : {};
  return { units: v.units === true, blocks: v.blocks === true, restore: v.restore === true };
}

/** Units — 장 번호는 겹치지 않는 자연수, 글이 있는 장이 하나는 있어야 한다 */
export function checkUnits(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.units)) throw bad('readUnits → { units: [...] }');
  const seen = new Set();
  const units = value.units.map((u) => {
    if (!u || typeof u !== 'object' || !Number.isInteger(u.n) || u.n < 1 || seen.has(u.n)) throw bad('units[].n 은 겹치지 않는 1 이상의 정수');
    seen.add(u.n);
    return { ...u, n: u.n, title: text(u.title), text: text(u.text), hidden: u.hidden === true, nPic: count(u.nPic), nTable: count(u.nTable), nChart: count(u.nChart) };
  });
  if (!units.some((u) => (u.title + u.text).trim())) throw new Error(NO_TEXT);
  return { ...value, kind: text(value.kind), ...(Number.isFinite(value.aspect) && value.aspect > 0 ? { aspect: value.aspect } : {}), units };
}

export function checkBlocks(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.blocks)) throw bad('readBlocks → { blocks: [...], notes: [...] }');
  if (value.blocks.some((b) => !b || typeof b !== 'object' || typeof b.k !== 'string')) throw bad('blocks[].k');
  return { ...value, blocks: value.blocks, notes: Array.isArray(value.notes) ? value.notes.map(text).filter(Boolean) : [] };
}

export function checkRestored(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.slides)) throw bad('restoreSlides → { slides: [...], images }');
  const images = value.images instanceof Map ? value.images : new Map(Object.entries(value.images || {}));
  const seen = new Set();
  const slides = value.slides.map((s) => {
    if (!s || typeof s !== 'object' || !Number.isInteger(s.n) || s.n < 1 || seen.has(s.n)) throw bad('slides[].n 은 겹치지 않는 1 이상의 정수');
    if (typeof s.html !== 'string' || !s.html.trim()) throw bad('slides[].html');
    seen.add(s.n);
    return { ...s, n: s.n, html: s.html, title: text(s.title), text: text(s.text), nT: count(s.nT), nI: count(s.nI), pf: s.pf ? 1 : 0, hidden: s.hidden === true };
  });
  return { kind: text(value.kind), editable: value.editable !== false, ratio: Number.isFinite(value.ratio) && value.ratio > 0 ? value.ratio : 16 / 9,
    warnings: Array.isArray(value.warnings) ? value.warnings.map(text).filter(Boolean) : [], slides, images };
}
