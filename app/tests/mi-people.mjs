// 시장 분석 (MI) 인물 — 인물 칸은 사진 칸과 다른 종류, 전신 · 상반신은 칸도 자산도 따로 (사용자 지시 2026-12-14)
//   node --test app/tests/mi-people.mjs
// "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해."
//   자산   app/web/public/assets/mi/people/full/ · upper/ (사물 누끼는 objects/) · 표 mi_people.json — build/toc/mi_people.mjs
//   칸     data-slot="Person" data-kind="person" data-body="full" | "upper" — build/toc/mi.py · 명세 HF · HU(build/toc/mi_spec.py) · 칸 모드 img.person
//   규칙   전신 칸에는 전신 인물만 · 상반신 칸에는 상반신 인물만 · AI 사진 채우기는 인물 칸을 건드리지 않는다 · 그릴 때도 칸 종류에 맞는 파일
// 업종별 · 상황별 연출 (사용자 지시 2026-12-24: "현재 우리가 다루는 업종별, 그리고 다양한 상황 (여러 사업제안서 등 검색)을 커버할 수 있도록 에셋을 다각화해") —
//   목록 build/toc/mi_people.txt · 누구를 세울지는 서버가 고른다(app/api/mi_people.py — app/tests/test_mi_people.py).
// 여럿이 나오는 연출은 함께 찍힌 사진이거나 함께 있는 장면 (사용자 지시 2026-12-29: "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해") — 지운 연출의 주소는 표의 gone 이 잇는다.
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
const NOUPPER = new Set(fs.readFileSync(root + 'build/toc/mi_people.txt', 'utf8').split('\n').filter(l => /\bnoupper\b/.test(l) && !l.startsWith('#')).map(l => l.split('|')[0].trim()));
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
    // 상반신을 그만 쓰기로 한 연출(noupper)은 이미 내보낸 파일만 남는다 — 저장된 제안서가 주소로 가리킨다. 고르는 목록(표)에는 없다
    const kept = body === 'upper' ? files.filter(id => ids.has(id) && NOUPPER.has(id) && !DOC.people.find(p => p.id === id).upper) : [];
    assert.deepEqual(files.filter(id => !kept.includes(id)), DOC.people.filter(p => p[body]).map(p => p.id).sort(), body + ' 폴더 = 표');
    assert.ok(kept.length <= 3, '남겨 둔 예전 상반신 ' + kept);
  }
  for (const p of DOC.people) {
    assert.ok(p.full || p.upper, p.id + ' 그림 파일');
    assert.ok(p.role && p.words.length, p.id + ' 역할 · 찾는 말');
    if (p.full) assert.equal(p.full.src, `/assets/mi/people/full/${p.id}.webp`);
    if (!p.upper) continue;
    assert.equal(p.upper.src, `/assets/mi/people/upper/${p.id}.webp`);
    assert.ok(p.upper.h >= 300, p.id + ' 상반신 크기');
    if (!p.full) continue;   // 짐을 든 사람을 허리 위에서 자른 연출(외투 · 카디건) — 상반신 칸에만 쓴다
    // 상반신은 더 크게 뽑는다(키 1m 당 전신 430px · 상반신 575px — 상반신 칸에서는 얼굴이 크게 보인다). 같은 배율로 견주면 머리 ~ 허리께
    const k = (p.upper.h / 575) / (p.full.h / 430);
    assert.ok(k < .62 && k > .3, `${p.id} 상반신은 전신의 위쪽(머리 ~ 허리께): ${k.toFixed(2)}`);
    assert.ok(p.upper.w / 575 <= p.full.w / 430 + .02, p.id + ' 상반신 폭');
    assert.ok(p.upper.h >= 300 && p.full.h >= 480, p.id + ' 그림 크기 — 칸(높이 144 ~ 254px)보다 넉넉히 크다(원본의 해상도까지)');
  }
  assert.ok(DOC.people.length >= 400 && DOC.people.filter(p => p.full).length >= 360 && DOC.people.filter(p => p.upper).length >= 360, '연출 수');
  for (const p of DOC.people) assert.ok([...p.kinds].every(k => DOC.kinds[k]) && p.main.length && [...p.main, ...p.also].every(v => v === '*' || DOC.groups[v] || Object.values(DOC.groups).some(g => g.vids.includes(v))), p.id + ' 칸 · 업종');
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
    // 한 장에 같은 사진의 사람이 둘 서지 않는다(옷 색만 다른 같은 그림으로 보인다)
    for (const f of ['L_TOC_MI23', 'L_TOC_MI61', own]) {
      const ov = (book.sheets[f] || {}).img || {}, poses = Object.values(bodyOf[f]).filter(s => s.kind === 'person').map(s => { const name = Object.entries(M.TOC_SLOTS[f].img).find(([, i]) => i === s.i)[0]; const who = M.people.personOf(ov[name] ? ov[name].src : s.src); return DOC.people.find(p => p.id === who.id).pose[0]; });
      assert.equal(new Set(poses).size, poses.length, `${code} ${f}: 같은 사진의 사람이 두 번 — ${poses}`);
    }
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
  assert.equal(full.length, DOC.people.filter(p => p.full && !p.old).length); assert.equal(upper.length, DOC.people.filter(p => p.upper && !p.old).length);
  assert.ok(full.every(p => p.src.includes('/people/full/') && p.body === 'full') && upper.every(p => p.src.includes('/people/upper/') && p.body === 'upper'), '고르는 목록은 그 종류의 인물만');
  const found = P.searchPeople(upper, '안전모');
  assert.ok(found.length >= 10 && found.every(p => /안전모/.test(p.role + p.words.join(' '))) && ['mf_worker', 'pb_tech'].every(id => found.some(p => p.id === id)), '역할 · 차림으로 찾는다');
  // 업종 · 상황으로 거르기 — 호텔에는 간호사가 없고, 병원에는 투숙객이 없다. 공사 조끼는 제조에서만 「사용 조직」이다
  const ids = (list, q, o) => P.searchPeople(list, q, o).map(p => p.id);
  assert.ok(ids(full, '', { group: 'HT' }).includes('ht_guest') && !ids(full, '', { group: 'HT' }).includes('md_nurse'));
  assert.ok(ids(full, '', { group: 'MD' }).includes('md_nurse') && !ids(full, '', { group: 'MD' }).includes('ht_guest'));
  assert.ok(ids(upper, '', { group: 'MF', kind: 'u' }).includes('mf_lead') && !ids(upper, '', { group: 'FN', kind: 'u' }).includes('mf_lead') && ids(upper, '', { group: 'FN', kind: 'd' }).includes('mf_lead'));
  for (const g of Object.keys(P.PERSON_GROUPS)) for (const k of Object.keys(P.PERSON_KINDS)) assert.ok(P.searchPeople(full, '', { group: g, kind: k }).length >= 3, `${g} ${k}: 고를 연출`);
  assert.deepEqual([P.personGroup('fb_cafe'), P.personGroup('TP'), P.personGroup('oe_telco'), P.personGroup('HT'), P.personGroup('x')], ['FB', 'CU', 'TL', 'HT', '']);
  // 그릴 때의 주소에는 표의 판을 붙인다(같은 이름으로 내용이 바뀐 그림) — 저장된 주소 · 다른 그림에는 붙이지 않는다
  assert.equal(P.miFresh('/assets/mi/people/upper/hq.webp'), '/assets/mi/people/upper/hq.webp?v=' + DOC.rev); assert.equal(P.miFresh('/assets/mi/objects/pb_display.webp'), '/assets/mi/objects/pb_display.webp');
  assert.deepEqual(P.personOf(P.miFresh('/assets/mi/people/upper/hq.webp')), { id: 'hq', body: 'upper' });
  // 칸 종류에 맞는 파일 — 다른 종류 · 예전 주소(한 폴더)도 같은 사람의 맞는 파일로
  assert.equal(P.personSrcFor('/assets/mi/people/full/ht_guest.webp', 'upper'), '/assets/mi/people/upper/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/upper/ht_guest.webp', 'full'), '/assets/mi/people/full/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/cut-ht_guest.webp', 'upper'), '/assets/mi/people/upper/ht_guest.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/person-barista.webp', 'full'), '/assets/mi/people/full/barista.webp');
  assert.equal(P.personSrcFor('/assets/mi/people/full/cu_family.webp', 'upper'), '/assets/mi/people/full/cu_family.webp', '상반신 파일이 없는 사람은 전신 파일');
  assert.equal(P.personSrcFor('/assets/mi/people/upper/home.webp', 'upper'), '/assets/mi/people/upper/home.webp', '목록에서 뺀 상반신도 저장된 제안서의 것은 그대로');
  assert.equal(P.personSrcFor('u:abc', 'upper'), 'u:abc', '사용자가 올린 그림은 그대로');
  // 붙인 느낌이 나서 지운 연출 — 예전 제안서가 그 주소를 가지면 그 컷에 있던 한 사람의 연출로(지운 그림도, 깨진 그림도 아니다)
  assert.ok(Object.keys(DOC.gone).length >= 100);
  for (const [old, now] of Object.entries(DOC.gone)) {
    const row = DOC.people.find(p => p.id === now); assert.ok(row, old + ' → ' + now);
    for (const body of old.includes('/') ? [old.split('/')[0]] : ['full', 'upper']) {
      const was = `/assets/mi/people/${body}/${old.split('/').pop()}.webp`, want = (row[body] || row.full || row.upper).src;
      assert.ok(!fs.existsSync(PUB + was), was); assert.equal(P.personOf(was).id, now); assert.equal(P.personSrcFor(was, body), want); assert.equal(P.miLegacySrc(was), want);
    }
  }
  assert.equal(P.personSrcFor('/assets/mi/people/upper/cu_fan.webp', 'upper'), '/assets/mi/people/upper/cu_fan.webp', '전신만 지운 연출의 상반신은 그대로');
  assert.equal(P.miLegacySrc('/assets/mi/people/cut-pb_display.webp'), '/assets/mi/objects/pb_display.webp', '예전 사물 주소');
  assert.equal(P.miLegacySrc('/assets/mi/people/cut-mf_lead.webp'), '/assets/mi/people/full/mf_lead.webp');
  assert.equal(P.miLegacySrc('img/ph/fb-counter-menu.jpg'), 'img/ph/fb-counter-menu.jpg');
  // AI 는 인물 칸을 사진으로 바꾸지 않는다 — 칸 모드(person) · 그림 종류(person) 둘 다로 막는다 (그 모듈들은 앱 자료가 있어야 실려 원문으로 본다)
  const src = p => fs.readFileSync(root + 'app/web/src/' + p, 'utf8').replace(/\/\* @__PURE__ \*\/ /g, '').replace(/"/g, "'");   // 따옴표 · 묶기 표시만 다른 같은 코드
  assert.match(src('domain/slides/evidence.js'), /export const LOCKED_FIX = \/\^\(fixed\|section\|pick\|person\)\$\//, '칸 모드 person 은 AI 가 채우지 않는다');
  assert.match(src('services/images.js'), /export const STATIC_KINDS = new Set\(\[[^\]]*'person'\]\)/, '인물 칸은 사진 라이브러리에서 고르지 않는다');
  assert.match(src('services/images.js'), /person: '인물'/); assert.match(src('domain/templates/layout_slot_modes.js'), /person: '인물 교체'/);
  const slide = src('domain/slides/Slide.jsx');
  assert.match(slide, /personSrcFor\(v1\.src, el\.getAttribute\('data-body'\)/, '그릴 때 칸 종류에 맞는 인물 파일로');
  assert.match(slide, /if \(fit \|\| person\) own\.style\.objectFit = person \? 'contain' : fit/, '인물은 통째로 — 저장된 값이 cover 여도 자르지 않는다');
  assert.match(src('components/imagepick.jsx'), /isPersonSlot\(props\.slot\)\) return <PersonPicker/, '인물 칸은 인물 고르기로');
});

test('지운 연출은 웹 빌드에서도 사라진다 — 인물 그림 폴더만, 원본 폴더가 있을 때만', async () => {
  const { prune, FOLDERS } = await import('../scripts/prune_people_dist.mjs');
  const tmp = fs.mkdtempSync(path.join((await import('node:os')).tmpdir(), 'mi-prune-')), from = path.join(tmp, 'public'), to = path.join(tmp, 'dist');
  const put = (base, f) => { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.writeFileSync(path.join(base, f), 'x'); };
  for (const d of FOLDERS) { put(from, d + '/a.webp'); put(to, d + '/a.webp'); put(to, d + '/old.webp'); }
  put(to, 'assets/index-old.js'); put(to, 'assets/mi/objects/old.webp');
  assert.deepEqual(prune(from, to).sort(), FOLDERS.map(d => d + '/old.webp').sort());
  assert.ok(FOLDERS.every(d => fs.existsSync(path.join(to, d, 'a.webp'))) && fs.existsSync(path.join(to, 'assets/index-old.js')) && fs.existsSync(path.join(to, 'assets/mi/objects/old.webp')), '예전 묶음 조각 · 다른 그림은 그대로');
  put(to, FOLDERS[0] + '/old.webp'); assert.deepEqual(prune(path.join(tmp, 'none'), to), [], '원본 폴더를 못 찾으면 지우지 않는다');
  fs.rmSync(tmp, { recursive: true });
  assert.match(fs.readFileSync(root + 'app/start.sh', 'utf8'), /npm --prefix app\/web run build\nnode app\/scripts\/prune_people_dist\.mjs\n/, '서버를 다시 띄울 때마다 돈다');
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
