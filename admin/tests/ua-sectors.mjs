// 「전체 파트」 팝업의 시장 분석(MI) — 정해진 흐름 없이 골라 쓰는 장 + 흐름 셋: admin/web/src/ua-sectors.js · ua-industry.jsx · part-flows.js(PART_CATALOG.sector)
//   node admin/tests/ua-sectors.mjs
// 규칙(사용자 지시 2026-12-02): "mi 파트의 레이아웃은 기본적으로 흐름을 갖지 않지만 샘플 시나리오에 따라서 필요에 의해 흐름 셋도 있도록 … 현재 있는 mi 레이아웃들이 거의 안쓰이는데 개선해 …
//   핵심 이미지랑 요소로 … 핵심적인 숫자나 고객, 지표, 사업장 지역 분석 등이 중요해" —
//   목록의 MI 장은 실제 덱이 쓰는 장이고(목록에만 있던 업종 묶음 전용 장 L_TOC_UA_* 84종은 없앴다), 장의 틀은 같되 내용은 업종마다 다르다(드롭다운: 업종 묶음).
//   (2026-11-16 규칙은 그대로: 이 파트만 이름 오른쪽에 업종 드롭다운 · 업종은 크게 묶는다 — 병의원은 한 묶음, 학교와 오피스는 다른 묶음.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(root + 'app/web/package.json');
const { build } = require('esbuild');
const entry = `export * as toc from './app/web/src/domain/templates/toc_templates.js';
export { TOC_META, TOC_SLOTS, TOC_HTML } from './app/web/src/domain/templates/toc_layouts.js';
export { FILLS, FILL_CUSTOMER } from './app/web/src/domain/templates/scenario_fills.js';
export { default as SWAPS } from './app/web/src/domain/templates/scenario_image_swaps.json';
export * from './admin/web/src/part-flows.js';
export * as ua from './admin/web/src/ua-sectors.js';
export { default as VENUES } from './app/scripts/vertical_standard/venue_photos.json';`;
const built = await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, platform: 'node', format: 'esm', jsx: 'automatic', nodePaths: [root + 'app/web/node_modules'],
  loader: { '.json': 'json', '.css': 'empty' }, logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.toc.loadTocContent();
const verts = M.toc.tocVerticals();
const book = M.ua.sectorBook(M.toc, M.VENUES);
const flows = M.partFlows(M.toc, { FILLS: M.FILLS, FILL_CUSTOMER: M.FILL_CUSTOMER, SWAPS: M.SWAPS });
const curated = M.curateParts(flows);
const UA = curated.parts.find(p => p.key === 'ua');
const names = Object.fromEntries(verts.map(v => [v.id, v.nm]));
// 2026-12-10 시장 분석 (MI) 표준 7세트(사용자 지시 「기존 mi 레이아웃은 다 제거하고 대체해」) — 21장(+ 1-1 키워드형), 7-2 는 업종 묶음의 유형(A · B) 하나
const KINDS = ['mi11', 'mi11k', 'mi12', 'mi13', 'mi21', 'mi22', 'mi23', 'mi31', 'mi32', 'mi33', 'mi41', 'mi42', 'mi43', 'mi51', 'mi52', 'mi53', 'mi61', 'mi62', 'mi63', 'mi71'];
const fOf = k => 'L_TOC_MI' + k.slice(2).toUpperCase();
const kindsOf = id => [...KINDS, book.sheets(id).at(-1).kind];

test('업종 묶음 — 세부 업종 44곳이 꼭 한 묶음에, 묶음은 크게(12)', () => {
  const all = book.clusters.flatMap(c => c.verticals);
  assert.equal(book.clusters.length, 12);
  assert.equal(all.length, verts.length); assert.equal(new Set(all).size, all.length);
  assert.deepEqual([...all].sort(), verts.map(v => v.id).sort());
  for (const c of book.clusters) assert.equal(c.vid, c.verticals[0], c.id + ' 대표 업종은 묶음의 첫 업종');
  const of = id => book.clusters.find(c => c.verticals.includes(id)).id;
  assert.equal(new Set(['md_tertiary', 'md_hospital', 'md_clinic', 'md_ltc'].map(of)).size, 1, '병의원은 한 묶음');
  assert.notEqual(of('ed_univ'), of('of_hq'), '학교와 오피스는 다른 묶음');
});

test('장 — MI 표준 7세트 21장(7-2 는 그 묶음의 유형 하나) · 묶음 = 세트 · 앱 레이아웃 목록의 장', () => {
  for (const c of book.clusters) {
    const sheets = book.sheets(c.id);
    assert.equal(sheets.length, 21, c.id);
    assert.deepEqual(sheets.slice(0, -1).map(x => x.kind), KINDS, c.id);
    assert.match(sheets.at(-1).kind, /^mi72[ab]$/, c.id);
    assert.deepEqual(sheets.map(x => x.f), kindsOf(c.id).map(fOf), c.id);
    for (const x of sheets) { assert.ok(M.TOC_HTML[x.f], x.f + ' 앱 레이아웃 목록의 장'); assert.match(x.label, /^MI \d-\d · /, x.f); assert.match(x.group, /^SET [1-7] · /, x.f); }
    assert.deepEqual([...new Set(sheets.map(x => x.group))], M.toc.UA_SETS.map(s => s.name), c.id + ' 세트 순서');
  }
  assert.equal(fs.existsSync(root + 'admin/web/src/ua-catalog.json'), false, '업종 묶음 전용 장 목록은 없앴다');
});

test('내용은 업종마다 — 같은 틀에 그 묶음 더미 고객의 제목 · 사진(호텔은 레이아웃에 구운 견본)', () => {
  const T = M.TOC_SLOTS.L_TOC_MI11; const I = M.TOC_SLOTS.L_TOC_MI71.img;
  const titles = book.clusters.map(c => book.sheets(c.id).find(x => x.kind === 'mi11').ov.t[String(T.t.title)] || '(호텔 기본)');
  assert.equal(new Set(titles).size, titles.length, '1-1 제목이 묶음마다 다르다');
  const photo = id => book.sheets(id).find(x => x.kind === 'mi71').ov.img[String(I.ph)] || '(호텔 기본)';
  assert.ok(new Set(book.clusters.map(c => photo(c.id))).size >= 10, '대표 사진도 묶음마다');
  assert.ok(book.clusters.filter(c => c.id !== 'HT').every(c => Object.keys(book.sheets(c.id).find(x => x.kind === 'mi23').ov.img).length >= 3), '2-3 인물 · 사례 사진도 업종마다');
});

test('한 카드에 같은 사진을 두 번 쓰지 않는다 — 뒤에 나온 같은 사진은 그 업종의 다른 공간 사진으로', () => {
  const photo = src => !!src && !src.startsWith('/assets/') && !/^img\/(prod|lib)\//.test(src) && !/^img\/bs\/p-/.test(src) && !/\.png$/i.test(src.split('#')[0]);
  let repeated = 0;
  for (const c of book.clusters) {
    const all = book.sheets(c.id).flatMap(x => Object.values(x.ov.img).filter(photo));
    repeated += all.length - new Set(all).size;
  }
  assert.equal(repeated, 0, '겹친 사진 ' + repeated);
  assert.equal(M.ua.sectorBook(M.toc).sheets('FB').length, 21, '현장 사진 목록을 주지 않아도 장은 그대로');
});

test('숫자 — 견본에 자리표시가 없다(출처가 없으면 칸의 대체 모양) · 장마다 드는 세트', () => {
  for (const c of book.clusters) for (const x of book.sheets(c.id)) {
    assert.equal(x.zero, false, `${c.id} ${x.f} 자리표시`);
    for (const v of Object.values(x.ov.t)) assert.doesNotMatch(String(typeof v === 'object' ? v.html : v), /\[0+\]|\[확인 필요\]/, `${c.id} ${x.f}`);
  }
  const slots = M.ua.withSector(UA, book, 'FB', names).slots;
  const by = Object.fromEntries(slots.filter(x => x.kind).map(x => [x.kind, x]));
  assert.deepEqual(by.mi11.inSets, ['SET 1 · Outside-In 표준형']); assert.deepEqual(by.mi11k.inSets, ['SET 1 · Outside-In 표준형'], '키워드형은 1-1 의 세트');
  assert.deepEqual(by.mi72a.inSets, ['SET 7 · 프로파일형'], '외식 묶음은 7-2 A');
  assert.match(by.mi42.content, /출처가 있을 때만/);
});

test('목록 정의 — 시장 분석(MI)은 골라 쓰는 장(sector): 차례 번호 없음 · 실제 덱 반영 전 표식 없음', () => {
  assert.equal(UA.kind, 'sector'); assert.equal(UA.title, '시장 분석 (MI)');
  assert.equal(M.ORDERED.has('sector'), false);
  assert.match(M.KIND.sector.note, /정해진 흐름이 없어요/);
  const src = fs.readFileSync(root + 'admin/web/src/layout-parts.jsx', 'utf8');
  assert.doesNotMatch(src, /p\.sector && <em className="lpx-defined"/, '실제 덱이 쓰는 장이다');
});

test('묶음을 고르면 — 간지 + MI 21장(그 업종의 내용) · 세트 7', () => {
  for (const c of book.clusters) {
    const p = M.ua.withSector(UA, book, c.id, names);
    assert.deepEqual(p.slots.map(x => x.fam), ['L_VS_DIV', ...kindsOf(c.id).map(fOf)], c.id);
    assert.equal(p.cluster.id, c.id); assert.deepEqual(p.cluster.verticals.map(v => v.nm), c.verticals.map(v => names[v]));
    for (const x of p.slots.slice(1)) { assert.equal(x.sector, c.id); assert.ok(x.ov && x.ov.t && x.ov.img, x.f); assert.ok(x.role && x.group && x.content, x.f); assert.deepEqual(x.n, { min: 1, max: 1 }); }
    assert.deepEqual(p.sheets, { min: 2, max: 22 }, '간지 + 고른 장 — 적어도 한 장');
    assert.deepEqual(p.sets.map(s => s.id), ['s1', 's2', 's3', 's4', 's5', 's6', 's7']);
  }
  assert.equal(M.ua.withSector(UA, book, 'zz', names).cluster.id, 'FB');
  assert.equal(M.ua.withSector(UA, null, 'FB', names).pending, true);
  assert.equal(M.ua.withSector({ key: 'why', slots: [] }, book, 'FB', names).cluster, undefined, 'MI 가 아닌 파트는 그대로');
});

test('쓰는 구성 — 장마다 그 장을 고른 구성(어느 구성도 고르지 않은 장은 비어 있다: 정책 · 규제형)', () => {
  const p = M.ua.withSector(UA, book, 'FB', names);
  const of = f => p.slots.find(x => x.fam === f).tpls;
  assert.deepEqual(of('L_TOC_MI71'), ['stdx']);
  assert.deepEqual(of('L_TOC_MI31'), ['spacex', 'pain']);
  assert.deepEqual(of('L_TOC_MI11'), ['detail', 'stdx']);
  assert.deepEqual(of('L_TOC_MI51'), []);
});

test('세트 — 이름 · 장 순서(샘플 시나리오가 고른다) · 세트의 장은 모두 MI 장 · 샘플이 일곱 세트를 다 쓴다', () => {
  const p = M.ua.withSector(UA, book, 'FB', names);
  assert.deepEqual(p.sets.map(s => [s.id, s.steps.map(x => x.kind).join('>')]),
    [['s1', 'mi11>mi12>mi13'], ['s2', 'mi21>mi22>mi23'], ['s3', 'mi31>mi32>mi33'], ['s4', 'mi41>mi42>mi43'], ['s5', 'mi51>mi52>mi53'], ['s6', 'mi61>mi62>mi63'], ['s7', 'mi71>mi72']]);
  for (const s of p.sets) { assert.ok(s.name && s.when, s.id); for (const x of s.steps) assert.ok(x.label && x.label !== x.kind && /^MI \d-\d/.test(x.label), s.id + ' ' + x.kind); }
  assert.deepEqual(M.toc.uaKinds('s3'), ['mi31', 'mi32', 'mi33']); assert.deepEqual(M.toc.uaKinds(['mi11k']), ['mi11k']); assert.equal(M.toc.uaKinds('nope'), null);
  const spec = JSON.parse(fs.readFileSync(root + 'app/data/sample_scenarios.json', 'utf8')).samples;
  const used = new Set(spec.map(x => x.ua).filter(u => typeof u === 'string'));
  assert.deepEqual([...used].sort(), ['s1', 's2', 's3', 's4', 's5', 's6', 's7']);
});

test('미리보기에 업종 내용 얹기 — 글 칸 · 그림 칸, 자리표시 [00] 은 00 으로, 숫자 00 고치기가 다시 손대지 않게 표시', () => {
  // DOMParser 대역(가벼운 것) — 화면에서는 브라우저의 것을 쓴다
  const els = [{ tb: '1', text: '옛 제목' }, { tb: '3', text: '[00]' }, { tb: '7', text: '[00]%' }, { img: '0', src: 'old.png', fill: 'x' }];
  const attrs = {}; let serialized = '';
  globalThis.DOMParser = class { parseFromString() { return {
    querySelector: sel => { const tb = /data-tb="(\d+)"/.exec(sel); const im = /data-img="(\d+)"/.exec(sel);
      if (tb) { const e = els.find(x => x.tb === tb[1]); return e ? { set textContent(v) { e.text = v; }, get textContent() { return e.text; } } : null; }
      const e = im && els.find(x => x.img === im[1]);
      return e ? { tagName: 'DIV', querySelector: () => ({ setAttribute: (k, v) => { e[k] = v; }, removeAttribute: k => { delete e[k === 'data-fill' ? 'fill' : k]; } }) } : null; },
    querySelectorAll: () => els.filter(x => x.tb).map(e => ({ children: [], get textContent() { return e.text; }, set textContent(v) { e.text = v; } })),
    body: { setAttribute: (k, v) => { attrs[k] = v; } },
    documentElement: { get outerHTML() { serialized = JSON.stringify(els); return serialized; } },
  }; } };
  const out = M.ua.fillPreview('<html></html>', { t: { 1: '새 제목', 3: '[00]곳', 9: '없는 칸' }, img: { 0: { src: 'img/media/g0.json#1' }, 5: 'none' } }, src => 'URL:' + src);
  assert.ok(out.startsWith('<!doctype html>'));
  assert.equal(els[0].text, '새 제목'); assert.equal(els[1].text, '00곳'); assert.equal(els[2].text, '00%', '조립기가 채우지 않는 칸의 자리표시도'); assert.equal(els[3].src, 'URL:img/media/g0.json#1'); assert.equal(els[3].fill, undefined);
  assert.equal(attrs['data-lpx-numbers'], '00');
  assert.equal(M.ua.fillPreview('<p>x</p>', null, x => x), '<p>x</p>');
  delete globalThis.DOMParser;
});
