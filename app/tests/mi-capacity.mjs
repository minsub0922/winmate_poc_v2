// 시장 분석 (MI) 장의 칸 용량표(app/data/layout_capacity.json)가 지금 장과 맞는가 — 장을 고치고 다시 재지 않았으면 실패한다.
//   node --test app/tests/mi-capacity.mjs      (다시 재기: node build/toc/mi_capacity.mjs — Chrome · WebKit)
// 서버 구성기가 쓰는 글 길이 한도가 이 표다(app/api/layout_capacity.py). 한도까지 모든 칸을 채운 장이 실제로 깨끗한지는 mi-person-areas-ui.mjs 가 그려서 본다.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('the capacity table was measured on the sheets as they are now', () => {
  const out = execFileSync(process.execPath, [root + 'build/toc/mi_capacity.mjs', '--check'], { encoding: 'utf8' });
  assert.match(out, /MI 22장 그대로/);
});

test('every measured cell holds at least a digit and shares its row only with cells of the same sheet', () => {
  const doc = JSON.parse(fs.readFileSync(root + 'app/data/layout_capacity.json', 'utf8'));
  for (const [f, entry] of Object.entries(doc.layouts)) {
    for (const [i, [per, lines, solo]] of Object.entries(entry.cells)) {
      assert.ok(per >= doc.glyph.digit && lines >= 1 && solo >= per - 0.01, `${f} 칸 ${i}: ${per} · ${lines} · ${solo}`);   // (한 자리 숫자 칸은 숫자 하나의 너비)
    }
    for (const row of entry.rows) assert.ok(row.length >= 2 && row.every(i => entry.cells[i]), `${f} 줄 묶음 ${row}`);
  }
  assert.ok(doc.glyph.digit < 1 && doc.glyph.space < 0.5, '숫자 · 공백은 한글보다 좁다');
});
