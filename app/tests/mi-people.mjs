// 시장 분석 (MI) 인물 — 인물 칸은 사진 칸과 다른 종류, 전신 · 상반신은 칸도 자산도 따로 (사용자 지시 2026-12-14)
//   node --test app/tests/mi-people.mjs
// "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해."
//   자산   app/web/public/assets/mi/people/full/ · upper/ (사물 누끼는 objects/) · 표 mi_people.json — build/toc/mi_people.mjs
//   칸     data-slot="Person" data-kind="person" data-body="full" | "upper" — build/toc/mi.py · 명세 HF · HU(build/toc/mi_spec.py) · 칸 모드 img.person
//   규칙   전신 칸에는 전신 인물만 · 상반신 칸에는 상반신 인물만 · AI 사진 채우기는 인물 칸을 건드리지 않는다 · 그릴 때도 칸 종류에 맞는 파일
// 화면에서 인물 영역과 글이 겹치지 않는지는 app/tests/mi-person-areas-ui.mjs(실제로 그려서 잰다).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { build } = createRequire(root + 'app/web/package.json')('esbuild');
const built = await build({ stdin: { contents: `export * as toc from './app/web/src/domain/templates/toc_templates.js';
export { TOC_SLOTS, TOC_HTML } from './app/web/src/domain/templates/toc_layouts.js';
export * as people from './app/web/src/domain/templates/mi_people.js';
export { default as MODES } from './app/web/src/domain/templates/slot_modes.json';
export { default as SAMPLES } from './app/web/src/domain/templates/sample_scenarios.json';`, resolveDir: root }, bundle: true, write: false, platform: 'node', format: 'esm', jsx: 'automatic',
  nodePaths: [root + 'app/web/node_modules'], loader: { '.json': 'json', '.css': 'empty' }, logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.toc.loadTocContent();
const DOC = JSON.parse(fs.readFileSync(root + 'app/data/mi_people.json', 'utf8'));
const SPEC = JSON.parse(fs.readFileSync(root + 'app/data/mi_layouts.json', 'utf8'));
const PUB = root + 'app/web/public';
const MI = Object.keys(M.TOC_HTML).filter(f => /^L_TOC_MI/.test(f));
/** 장의 그림 칸 [{ i, slot, kind, body, src, style }] */
const slotsOf = f => [...M.TOC_HTML[f].matchAll(/<div style="([^"]*)" data-slot="(\w+)" data-img="(\d+)" data-kind="(\w+)"(?: data-body="(\w+)")?[^>]*>\s*<img ([^>]*)>/g)]
  .map(m => ({ box: m[1], slot: m[2], i: +m[3], kind: m[4], body: m[5] || '', src: /data-fill="([^"]+)"/.exec(m[6])?.[1] || /src="([^"]+)"/.exec(m[6])[1], img: m[6] }));

test('자산 — 전신 · 상반신 · 사물이 폴더로 나뉘고 표와 맞는다', () => {
  assert.equal(execFileSync('node', [root + 'build/toc/mi_people.mjs', '--check'], { encoding: 'utf8' }).includes('맞음'), true, '파일 · 표가 맞는다');
  assert.deepEqual(DOC.bodies, { full: '전신', upper: '상반신' });
  assert.deepEqual(JSON.parse(fs.readFileSync(root + 'app/web/src/domain/templates/mi_people.json', 'utf8')), DOC, '앱이 싣는 표 = 서버가 읽는 표');
  assert.deepEqual(fs.readdirSync(PUB + '/assets/mi/people').filter(n => !n.startsWith('.')).sort(), ['full', 'upper'], 'people/ 바로 아래에는 파일이 없다(예전에는 전신 · 상반신 · 사물이 한 폴더였다)');
  const ids = new Set(DOC.people.map(p => p.id));
  assert.equal(ids.size, DOC.people.length);
  for (const body of ['full', 'upper']) {
    const files = fs.readdirSync(`${PUB}/assets/mi/people/${body}`).filter(n => n.endsWith('.webp')).map(n => n.slice(0, -5)).sort();
    assert.deepEqual(files, DOC.people.filter(p => p[body]).map(p => p.id).sort(), body + ' 폴더 = 표');
  }
  for (const p of DOC.people) {
    assert.ok(p.full, p.id + ' 전신 파일');
    assert.equal(p.full.src, `/assets/mi/people/full/${p.id}.webp`);
    assert.ok(p.role && p.words.length, p.id + ' 역할 · 찾는 말');
    if (!p.upper) continue;
    assert.equal(p.upper.src, `/assets/mi/people/upper/${p.id}.webp`);
    assert.ok(p.upper.h < p.full.h * .6 && p.upper.h > p.full.h * .38, `${p.id} 상반신은 전신의 위쪽(머리 ~ 허리께): ${p.upper.h} / ${p.full.h}`);
    assert.ok(p.upper.w <= p.full.w, p.id + ' 상반신 폭');
  }
  assert.ok(DOC.people.filter(p => p.upper).length >= 24, '상반신 인물 수');
  for (const o of DOC.objects) { assert.equal(o.src, `/assets/mi/objects/${o.id}.webp`); assert.ok(!ids.has(o.id), o.id + ' 사물은 인물이 아니다'); assert.ok(fs.existsSync(PUB + o.src)); }
});

test('칸 — 인물 칸은 사진 칸과 다른 종류, 전신 · 상반신도 다른 칸', () => {
  assert.equal(MI.length, 22);
  let full = 0, upper = 0;
  for (const f of MI) {
    const slots = slotsOf(f); const spec = SPEC.layouts[f];
    assert.equal(slots.length, (M.TOC_HTML[f].match(/data-img="/g) || []).length, f + ' 그림 칸을 모두 읽었다');
    const mode = (M.MODES.layouts[f].img || {}).person || [];
    for (const s of slots) {
      const sp = Object.values(spec.imgs).find(x => x.i === s.i);
      if (s.kind !== 'person') {
        assert.equal(s.slot, 'Photo', `${f} ${s.i}`); assert.equal(s.body, '', `${f} ${s.i}: 사진 칸에는 인물 종류가 없다`);
        assert.ok(!/\/assets\/mi\/people\//.test(s.src), `${f} ${s.i}: 사진 칸에 인물 자산`);
        assert.ok(!sp.body && !/^H/.test(sp.src), `${f} ${s.i}: 명세`); assert.ok(!mode.includes(s.i));
        continue;
      }
      assert.equal(s.slot, 'Person', `${f} ${s.i}: 인물 칸 표시`);
      assert.match(s.body, /^(full|upper)$/, `${f} ${s.i}: 전신 · 상반신`);
      s.body === 'full' ? full++ : upper++;
      assert.ok(s.src.startsWith(`/assets/mi/people/${s.body}/`), `${f} ${s.i}: ${s.body} 칸의 그림 ${s.src}`);
      assert.ok(fs.existsSync(PUB + s.src), s.src);
      assert.match(s.img, /object-fit: contain; object-position: center bottom/, `${f} ${s.i}: 통째로 · 아래 가운데`);
      assert.doesNotMatch(s.box, /pointer-events/, `${f} ${s.i}: 인물 칸은 누를 수 있다(인물 고르기)`);
      assert.deepEqual([sp.src, sp.body], [{ full: 'HF', upper: 'HU' }[s.body], s.body], `${f} ${s.i}: 명세`);
      assert.ok(mode.includes(s.i), `${f} ${s.i}: 칸 모드 person`);
    }
    assert.equal(mode.length, slots.filter(s => s.kind === 'person').length, f + ' 칸 모드의 인물 칸 수');
  }
  assert.deepEqual([full, upper], [7, 14], '전신 칸 · 상반신 칸 수(22장 — 전신: 1-1 · 1-1 키워드형 · 3-1 · 6-1 셋 · 6-3, 상반신: 1-3 · 2-2 · 2-3 셋 · 4-3 · 7-2A 셋 · 7-2B 다섯)');
  assert.deepEqual([SPEC.sources.HF, SPEC.sources.HU], ['인물 · 전신', '인물 · 상반신']); assert.equal(SPEC.sources.H, undefined, '「인물 누끼」 한 종류는 없다');
});

test('견본 — 업종 12묶음의 인물 칸에는 그 종류의 인물만, 업종 안에서 같은 사람이 두 번 나오지 않는다', () => {
  const books = M.toc.tocContent().mi;
  assert.equal(Object.keys(books).length, 12);
  const bodyOf = Object.fromEntries(MI.map(f => [f, Object.fromEntries(slotsOf(f).map(s => [s.i, s]))]));
  for (const [code, book] of Object.entries(books)) {
    const seen = new Map(); const own = 'L_TOC_MI72' + book.kind;
    for (const f of MI) {
      const ov = (book.sheets[f] || {}).img || {};
      for (const s of Object.values(bodyOf[f])) {
        const name = Object.entries(M.TOC_SLOTS[f].img).find(([, i]) => i === s.i)[0];
        const src = ov[name] ? ov[name].src : s.src;   // 견본이 바꾸지 않은 칸은 레이아웃의 그림
        if (s.kind !== 'person') { assert.ok(!/\/assets\/mi\/people\//.test(src), `${code} ${f} ${name}: 사진 칸에 인물 자산 ${src}`); continue; }
        const who = M.people.personOf(src);
        assert.ok(who, `${code} ${f} ${name}: 인물 칸에는 인물 자산만 — ${src}`);
        assert.equal(who.body, s.body, `${code} ${f} ${name}: ${s.body} 칸에 ${who.body} 인물`);
        if (ov[name]) assert.deepEqual([ov[name].kind, ov[name].body], ['person', s.body], `${code} ${f} ${name}: 견본의 칸 종류`);
        if (/^L_TOC_MI72[AB]$/.test(f) && f !== own) continue;   // 7-2 는 그 묶음의 유형 하나만 덱에 들어간다
        if (f === 'L_TOC_MI11K') continue;                        // 1-1 키워드형은 1-1 을 대신하는 장
        assert.ok(!seen.has(who.id), `${code}: ${who.id} 가 ${seen.get(who.id)} 와 ${f} 에 두 번`);
        seen.set(who.id, f);
      }
    }
  }
});

test('앱 — 인물 고르기 · AI 채우기 · 그리기가 칸 종류를 지킨다', () => {
  const P = M.people;
  assert.equal(P.isPersonSlot({ kind: 'person', body: 'upper' }), true); assert.equal(P.isPersonSlot({ kind: 'scene' }), false);
  assert.equal(P.personSlotName({ kind: 'person', body: 'upper' }), '인물 · 상반신'); assert.equal(P.personSlotName({ kind: 'person', body: 'full' }), '인물 · 전신');
  const full = P.peopleOf('full'), upper = P.peopleOf('upper');
  assert.equal(full.length, DOC.people.length); assert.equal(upper.length, DOC.people.filter(p => p.upper).length);
  assert.ok(full.every(p => p.src.includes('/people/full/') && p.body === 'full') && upper.every(p => p.src.includes('/people/upper/') && p.body === 'upper'), '고르는 목록은 그 종류의 인물만');
  assert.deepEqual(P.searchPeople(upper, '안전모').map(p => p.id).sort(), ['mf_worker', 'pb_tech']);
  // 칸 종류에 맞는 파일 — 다른 종류 · 예전 주소(한 폴더)도 같은 사람의 맞는 파일로
  assert.equal(P.personSrcFor('/assets/mi/people/full/ht_guest.webp', 'upper'), '/assets/mi/people/upper/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/upper/ht_guest.webp', 'full'), '/assets/mi/people/full/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/cut-ht_guest.webp', 'upper'), '/assets/mi/people/upper/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/person-barista.webp', 'full'), '/assets/mi/people/full/barista.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/full/kiosk.webp', 'upper'), '/assets/mi/people/full/kiosk.webp', '상반신 파일이 없는 사람은 전신 파일');
  assert.equal(P.personSrcFor('u:abc', 'upper'), 'u:abc', '사용자가 올린 그림은 그대로');
  assert.equal(P.miLegacySrc('/assets/mi/people/cut-pb_display.webp'), '/assets/mi/objects/pb_display.webp', '예전 사물 주소');
  assert.equal(P.miLegacySrc('/assets/mi/people/cut-mf_lead.webp'), '/assets/mi/people/full/mf_lead.webp');
  assert.equal(P.miLegacySrc('img/ph/fb-counter-menu.jpg'), 'img/ph/fb-counter-menu.jpg');
  // AI 는 인물 칸을 사진으로 바꾸지 않는다 — 칸 모드(person) · 그림 종류(person) 둘 다로 막는다 (그 모듈들은 앱 자료가 있어야 실려 원문으로 본다)
  const src = p => fs.readFileSync(root + 'app/web/src/' + p, 'utf8');
  assert.match(src('domain/slides/evidence.js'), /export const LOCKED_FIX = \/\^\(fixed\|section\|pick\|person\)\$\//, '칸 모드 person 은 AI 가 채우지 않는다');
  assert.match(src('services/images.js'), /export const STATIC_KINDS = new Set\(\['icon', 'plan', 'aerial', 'person'\]\)/, '인물 칸은 사진 라이브러리에서 고르지 않는다');
  assert.match(src('services/images.js'), /person: '인물'/); assert.match(src('domain/templates/layout_slot_modes.js'), /person: '인물 교체'/);
  const slide = src('domain/slides/Slide.jsx');
  assert.match(slide, /personSrcFor\(v1\.src, el\.getAttribute\('data-body'\)/, '그릴 때 칸 종류에 맞는 인물 파일로');
  assert.match(slide, /if \(person\) \{ own\.style\.objectFit = 'contain'/, '인물은 통째로 — 저장된 값이 cover 여도 자르지 않는다');
  assert.match(src('components/imagepick.jsx'), /isPersonSlot\(props\.slot\) \? <PersonPicker/, '인물 칸은 인물 고르기로');
});

test('샘플 시나리오 — 인물 그림은 그 종류의 폴더 · 통째로(contain)', () => {
  let n = 0;
  for (const [id, fills] of Object.entries(M.SAMPLES.fills)) {
    const flow = M.SAMPLES.scenarios.find(s => s.id === id).flow.flatMap(g => g.slides);
    fills.forEach((o, k) => {
      const f = flow[k].f; if (!/^L_TOC_MI/.test(f)) return;
      const by = Object.fromEntries(slotsOf(f).map(s => [s.i, s]));
      for (const [i, im] of Object.entries(o.img || {})) {
        const s = by[i]; if (!s || s.kind !== 'person') { assert.ok(!/\/assets\/mi\/people\//.test(im.src || ''), `${id} ${f} ${i}`); continue; }
        n++;
        assert.ok(String(im.src).startsWith(`/assets/mi/people/${s.body}/`), `${id} ${f} ${i}: ${im.src}`);
        assert.equal(im.fit, 'contain', `${id} ${f} ${i}`);
      }
    });
  }
  assert.ok(n >= 30, '샘플의 인물 칸 ' + n);
});
