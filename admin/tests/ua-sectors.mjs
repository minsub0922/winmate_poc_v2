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
const KINDS = ['prof', 'region', 'pain', 'line', 'share', 'stat', 'key', 'matrix', 'win', 'map'];
const SHEETS = { prof: 'L_TOC_UAPROF', region: 'L_TOC_UAREGION', pain: 'L_TOC_UAPAIN', line: 'L_TOC_TRLINE', share: 'L_TOC_TRSHARE', stat: 'L_TOC_TRSTAT', key: 'L_TOC_TRKEY', matrix: 'L_TOC_CPSCORE', win: 'L_TOC_CPWIN', map: 'L_TOC_CPPOS' };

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

test('장 — 실제 덱이 쓰는 MI 장 10종 그대로(고객사 분석 3 · 업종 트렌드 4 · 경쟁사 비교 3), 목록에만 있는 장은 없다', () => {
  for (const c of book.clusters) {
    const sheets = book.sheets(c.id);
    assert.deepEqual(sheets.map(x => x.kind), KINDS, c.id);
    assert.deepEqual(sheets.map(x => x.f), KINDS.map(k => SHEETS[k]), c.id);
    for (const x of sheets) assert.ok(M.TOC_HTML[x.f], x.f + ' 앱 레이아웃 목록의 장');
    assert.deepEqual(sheets.map(x => x.group), ['고객사 분석', '고객사 분석', '고객사 분석', '업종 트렌드', '업종 트렌드', '업종 트렌드', '업종 트렌드', '경쟁사 비교', '경쟁사 비교', '경쟁사 비교']);
    assert.deepEqual(sheets.slice(0, 3).map(x => x.label), ['현황 지표', '사업장 지역 분석', '과제']);
  }
  assert.equal(fs.existsSync(root + 'admin/web/src/ua-catalog.json'), false, '업종 묶음 전용 장 목록은 없앴다');
});

test('내용은 업종마다 — 같은 틀에 그 묶음 대표 업종의 제목 · 지표 이름 · 사진', () => {
  const title = id => book.sheets(id).find(x => x.kind === 'prof').ov.t[String(M.TOC_SLOTS.L_TOC_UAPROF.t.title)];
  const titles = book.clusters.map(c => title(c.id));
  assert.equal(new Set(titles).size, titles.length, '현황 지표의 제목이 묶음마다 다르다');
  const photo = id => book.sheets(id).find(x => x.kind === 'prof').ov.img[String(M.TOC_SLOTS.L_TOC_UAPROF.img.ph)];
  assert.ok(new Set(book.clusters.map(c => photo(c.id))).size >= 10, '대표 사진도 묶음마다');
  const labels = id => { const s = book.sheets(id).find(x => x.kind === 'prof'); return [0, 1, 2, 3].map(i => s.ov.t[String(M.TOC_SLOTS.L_TOC_UAPROF.t['lb' + i])]); };
  assert.notDeepEqual(labels('FB'), labels('HT'));
});

test('한 카드에 같은 사진을 두 번 쓰지 않는다 — 뒤에 나온 같은 사진은 그 업종의 다른 공간 사진으로', () => {
  const photo = src => !!src && !src.startsWith('/assets/') && !/^img\/(prod|lib)\//.test(src) && !/^img\/bs\/p-/.test(src) && !/\.png$/i.test(src.split('#')[0]);
  let repeated = 0;
  for (const c of book.clusters) {
    const all = book.sheets(c.id).flatMap(x => Object.values(x.ov.img).filter(photo));
    repeated += all.length - new Set(all).size;
  }
  assert.equal(repeated, 0, '겹친 사진 ' + repeated);
  // 현장 사진 목록을 주지 않으면 그 업종의 공간 사진만으로 가린다(모자라면 그대로)
  assert.ok(M.ua.sectorBook(M.toc).sheets('FB').length === 10);
});

test('숫자 — 고객마다 다른 숫자는 자리표시([00] → 화면에서는 00), 그런 장에 zero 표식', () => {
  const sheets = book.sheets('FB');
  assert.deepEqual(sheets.filter(x => x.zero).map(x => x.kind), ['prof', 'region', 'pain', 'line', 'share', 'stat']);
  // 과제마다의 숫자 칸은 있으면 넣고 없으면 비우는 칸 — 앱의 기본 내용에서는 빈칸이고(자리표시 없음), 목록의 미리보기만 그 자리를 00 으로 보여 준다
  const P = M.TOC_SLOTS.L_TOC_UAPAIN.t; const appPain = M.toc.tocUaSheets(book.byId.FB.vid).find(x => x.kind === 'pain');
  assert.deepEqual([0, 1, 2].map(i => appPain.ov.t[P['pv' + i]]), ['', '', '']);
  assert.deepEqual([0, 1, 2].map(i => sheets.find(x => x.kind === 'pain').ov.t[P['pv' + i]]), ['[00]', '[00]', '[00]']);
  const region = sheets.find(x => x.kind === 'region'); const T = M.TOC_SLOTS.L_TOC_UAREGION.t;
  assert.deepEqual(M.toc.UA_REGIONS.map((_, i) => region.ov.t[String(T['rn' + i])]), ['수도권', '강원', '충청', '영남', '호남', '제주']);
  assert.ok(M.toc.UA_REGIONS.every((_, i) => /^\[00\]/.test(region.ov.t[String(T['rv' + i])])));
  // 그 00 이 무엇으로 채워지는지 — 고객사 분석은 고객이 준 수치(없으면 비움), 업종 트렌드는 시장 조사. 구독 장의 「직접 입력」과 다르다
  const slots = M.ua.withSector(UA, book, 'FB', names).slots;
  const by = Object.fromEntries(slots.filter(x => x.kind).map(x => [x.kind, x]));
  for (const k of ['prof', 'region', 'pain']) { assert.equal(by[k].zeroLabel, '숫자 00 · 고객 수치', k); assert.match(by[k].zeroNote, /고객이 준 수치로 채우고, 없으면 비움/); }
  for (const k of ['line', 'share', 'stat']) { assert.equal(by[k].zeroLabel, '숫자 00 · 시장 조사', k); assert.match(by[k].zeroNote, /시장 조사로 찾은 값/); }
  for (const k of ['key', 'matrix', 'win', 'map']) assert.equal(by[k].zeroLabel, undefined, k);
  // 장마다 드는 흐름 셋 — 구성이 고르지 않는 장(사업장 지역 분석)도 어디에 쓰이는지 보인다
  assert.deepEqual(by.region.inSets, ['여러 사업장', '확산']);
  assert.deepEqual(by.prof.inSets, ['여러 사업장', '확산', '한 사업장', '경쟁 입찰', '한 장']);
  assert.deepEqual(by.map.inSets, []);
});

test('목록 정의 — 시장 분석(MI)은 골라 쓰는 장(sector): 차례 번호 없음 · 실제 덱 반영 전 표식 없음', () => {
  assert.equal(UA.kind, 'sector'); assert.equal(UA.title, '시장 분석 (MI)');
  assert.equal(M.ORDERED.has('sector'), false);
  assert.match(M.KIND.sector.note, /정해진 흐름이 없어요/);
  const src = fs.readFileSync(root + 'admin/web/src/layout-parts.jsx', 'utf8');
  assert.doesNotMatch(src, /p\.sector && <em className="lpx-defined"/, '실제 덱이 쓰는 장이다');
});

test('묶음을 고르면 — 간지 + MI 장 10종(그 업종의 내용) · 흐름 셋', () => {
  for (const c of book.clusters) {
    const p = M.ua.withSector(UA, book, c.id, names);
    assert.deepEqual(p.slots.map(x => x.fam), ['L_VS_DIV', ...KINDS.map(k => SHEETS[k])], c.id);
    assert.equal(p.cluster.id, c.id); assert.deepEqual(p.cluster.verticals.map(v => v.nm), c.verticals.map(v => names[v]));
    for (const x of p.slots.slice(1)) { assert.equal(x.sector, c.id); assert.ok(x.ov && x.ov.t && x.ov.img, x.f); assert.ok(x.role && x.group && x.content, x.f); assert.deepEqual(x.n, { min: 1, max: 1 }); }
    assert.deepEqual(p.sheets, { min: 2, max: 11 }, '간지 + 고른 장 — 적어도 한 장');
    assert.deepEqual(p.sets.map(s => s.id), M.toc.UA_SETS.map(s => s.id));
  }
  // 없는 묶음 id 는 첫 묶음 · 책이 없으면 기다린다
  assert.equal(M.ua.withSector(UA, book, 'zz', names).cluster.id, 'FB');
  assert.equal(M.ua.withSector(UA, null, 'FB', names).pending, true);
  assert.equal(M.ua.withSector({ key: 'why', slots: [] }, book, 'FB', names).cluster, undefined, 'MI 가 아닌 파트는 그대로');
});

test('쓰는 구성 — 장마다 그 장을 고른 구성(어느 구성도 고르지 않은 장은 비어 있다: 사업장 지역 분석)', () => {
  const p = M.ua.withSector(UA, book, 'FB', names);
  const of = f => p.slots.find(x => x.fam === f).tpls;
  assert.deepEqual(of('L_TOC_UAPROF'), ['stdx', 'pain']);
  assert.deepEqual(of('L_TOC_UAPAIN'), ['spacex', 'pain']);
  assert.deepEqual(of('L_TOC_TRLINE'), ['detail', 'stdx']);
  assert.deepEqual(of('L_TOC_UAREGION'), []);
});

test('흐름 셋 — 이름 · 장 순서(샘플 시나리오가 고른다) · 셋의 장은 모두 MI 장', () => {
  const p = M.ua.withSector(UA, book, 'FB', names);
  assert.deepEqual(p.sets.map(s => [s.id, s.steps.map(x => x.kind).join('>')]), [['site', 'prof>region>pain'], ['spread', 'prof>region'], ['one', 'prof>pain>key'], ['rival', 'prof>matrix>win'], ['brief', 'prof'], ['trend', 'line>share>stat>key']]);
  for (const s of p.sets) { assert.ok(s.name && s.when, s.id); for (const x of s.steps) assert.ok(KINDS.includes(x.kind) && x.label && x.label !== x.kind, s.id + ' ' + x.kind); }
  assert.deepEqual(M.toc.uaKinds('site'), ['prof', 'region', 'pain']); assert.deepEqual(M.toc.uaKinds(['key']), ['key']); assert.equal(M.toc.uaKinds('nope'), null);
  // 샘플 시나리오가 실제로 쓰는 셋
  const spec = JSON.parse(fs.readFileSync(root + 'app/data/sample_scenarios.json', 'utf8')).samples;
  const used = new Set(spec.map(x => x.ua).filter(u => typeof u === 'string'));
  assert.deepEqual([...used].sort(), ['brief', 'one', 'rival', 'site', 'spread']);
  for (const u of used) assert.ok(M.toc.UA_SETS.some(s => s.id === u), u);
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
