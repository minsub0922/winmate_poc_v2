// 파일 파서 — 올린 파일을 읽는 하나뿐인 길. 제안서를 만드는 흐름은 여기의 네 함수만 부른다:
//   takes(file) · readUnits(file) · readBlocks(file) · restoreSlides(file)      (결과의 모양: contract.js)
// 파서는 바꿀 수 있다 — 결과가 계약과 같으면 나머지(종류 확인 · 요약 · 장 옮기기 · 복원한 장 놓기)는 그대로 동작한다.
//   ① custom/index.js 가 있으면 그 파일의 파서가 기본 파서(builtin.js)를 대신한다(git 에 올리지 않는 자리 — custom/README.md).
//      가진 함수만 대신하고, 없는 함수는 기본 파서가 맡는다.
//   ② setParser(parser) — 실행 중에 바꾼다(검사 · 실험). setParser(null) 은 ① 또는 기본 파서로 돌아간다.
// 어느 파서의 결과든 계약 검사를 거친다(모양이 다르면 그 자리에서 오류 — 뒤 단계에서 엉뚱하게 깨지지 않는다).
import * as builtin from './builtin.js';
import { checkParser, checkTakes, checkUnits, checkBlocks, checkRestored } from './contract.js';

let found = {};
try { found = import.meta.glob('./custom/index.js', { eager: true }); } catch { /* Vite 밖(node 검사) — 기본 파서 */ }
const module = Object.values(found)[0];
const shipped = module ? checkParser(module.default || module.parser || module) : null;
let replaced = null;

/** 실행 중에 파서를 바꾼다 — null 이면 되돌린다 */
export function setParser(parser) { replaced = parser ? checkParser(parser) : null; }
/** 지금 쓰는 파서의 이름 — 'builtin' | 'custom' | 파서가 적은 name */
export function parserName() { const p = replaced || shipped; return p ? String(p.name || 'custom') : 'builtin'; }

const active = () => replaced || shipped || builtin;
const pick = (name) => { const p = active(); return typeof p[name] === 'function' ? p : builtin; };

/** 이 파일로 할 수 있는 읽기 { units, blocks, restore } — 파서가 맡지 않은 읽기는 기본 파서의 답 */
export function takes(file) {
  const p = active(), own = typeof p.takes === 'function' ? checkTakes(p.takes(file)) : null, base = builtin.takes(file);
  const has = (key, name) => (typeof p[name] === 'function' && own ? own[key] : base[key]);
  return { units: has('units', 'readUnits'), blocks: has('blocks', 'readBlocks'), restore: has('restore', 'restoreSlides') };
}
/** 장 · 쪽마다의 글 */
export async function readUnits(file, options = {}) { return checkUnits(await pick('readUnits').readUnits(file, options)); }
/** 본문 블록 */
export async function readBlocks(file, options = {}) { return checkBlocks(await pick('readBlocks').readBlocks(file, options)); }
/** 장마다 레이아웃 HTML 과 그림 */
export async function restoreSlides(file, options = {}) { return checkRestored(await pick('restoreSlides').restoreSlides(file, options)); }
