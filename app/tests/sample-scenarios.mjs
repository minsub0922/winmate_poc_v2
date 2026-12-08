// 샘플 버티컬 시나리오 — 모든 샘플이 관리자 「전체 파트」만으로 짜여 있는가 (사용자 지시 2026-12-01)
//   "모든 파트는 앞으로 admin 에서 관리되어야 하고 현재 관리되고 있지 않은 파트는 다 삭제 … 시나리오 종류마다 최소 1개 이상은 남아야"
//   node app/tests/sample-scenarios.mjs
// 샘플 = 업종 표준 제안서 44(app/scripts/vertical_standard) + 관리자 구성 × 업종 × 고객 자료로 조립한 30
//   (원본 자료 app/data/sample_scenarios.json · 조립 app/scripts/build_sample_scenarios.mjs · 조립기 toc_templates.js composeSample).
//   2026-12-02: 새 파트(기대 효과 · 실행 계획)는 더하지 않는다 — 고객 · 핵심 숫자 · 사업장 지역 분석은 시장 분석(MI)의 장으로 보여 주고, 샘플은 MI 흐름 셋을 고른다.
// 장을 실제로 그려 보는 검사(잘림 · 겹침 · 사진)는 app/tests/vertical-proposals.mjs 가 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const require = createRequire(path.join(ROOT, 'app/web/package.json'));
const { build } = require('esbuild');
const entry = `export * from './domain/templates/toc_templates.js';
export { tplOf, partLabel, CATALOG_PARTS } from './domain/templates/part_catalog.js';
export { SCENARIOS, SC, FEATURED, REQ_TYPES, REQ_ORDER, STAGES, slidesOfScenario } from './domain/templates/scenarios.js';
export { FILLS, FILL_CUSTOMER } from './domain/templates/scenario_fills.js';
export { STORY } from './domain/templates/scenario_story.js';
export { TOC_SLOTS } from './domain/templates/toc_layouts.js';
export { hasPlaceholder } from './domain/slides/placeholders.js';`;
const built = await build({ stdin: { contents: entry, resolveDir: path.join(ROOT, 'app/web/src') }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.loadTocContent();

const SPEC = J('app/data/sample_scenarios.json');
const MADE = J('app/web/src/domain/templates/sample_scenarios.json');
const PARTS = Object.keys(M.TOCS); // 관리자 전체 파트 10개
const made = M.SCENARIOS.filter((s) => !s.std);
const std = M.SCENARIOS.filter((s) => s.std);
const mayBlank = new RegExp(MADE.mayBlank);
const text = (v) => (v && typeof v === 'object' ? String(v.html ?? '') : String(v ?? ''));
const sheets = (s) => M.slidesOfScenario(s).map((x, k) => ({ ...x, o: M.FILLS[s.id][k] }));

test('샘플 74 = 업종 표준 제안서 44 + 관리자 구성으로 조립한 샘플 30 · 종류(요구 유형)마다 하나 이상', () => {
  assert.equal(M.SCENARIOS.length, 74); assert.equal(std.length, 44); assert.equal(made.length, 30);
  assert.deepEqual(made.map((s) => s.id).sort(), SPEC.samples.map((x) => x.id).sort(), '원본 자료의 샘플 = 앱의 샘플');
  const count = Object.fromEntries(M.REQ_ORDER.map((r) => [r, M.SCENARIOS.filter((s) => s.req === r).length]));
  assert.deepEqual(count, { brief: 2, std: 44, compete: 2, ops: 7, subs: 9, scale: 1, new: 5, renew: 4 });
  for (const r of Object.keys(M.REQ_TYPES)) assert.ok(count[r] >= 1, `${M.REQ_TYPES[r].label} 샘플이 하나도 없다`);
  // 손으로 지은 파트로만 설 수 있던 샘플은 지웠다 — RFP 요구 대응(bs11) · OEM 공동 개발(bs18) · 표준 덱을 잘라 쓴 고객 제안 40(bs_v_*)
  for (const id of ['bs11', 'bs18']) assert.equal(M.SC[id], undefined, id);
  assert.ok(!M.SCENARIOS.some((s) => /^bs_v_/.test(s.id)));
  assert.deepEqual(M.FEATURED, ['bs_account_inspire', 'bs_account_paulbassett', 'bs_account_episode']);
});

test('모든 샘플의 모든 단계가 관리자 파트 — 표지 묶음만 파트가 없다', () => {
  assert.deepEqual([...PARTS].sort(), [...M.CATALOG_PARTS].sort());
  for (const s of M.SCENARIOS) {
    assert.ok(!s.flow[0].toc && s.flow[0].slides.length === 1 && /^L_C0[12]$/.test(s.flow[0].slides[0].f), s.id + ' 표지 묶음 = 표지 한 장');
    for (const g of s.flow.slice(1)) {
      assert.ok(PARTS.includes(g.toc), `${s.id} · ${g.name}: 관리자 파트가 아닌 단계(${g.toc})`);
      assert.ok(M.STAGES[g.key], `${s.id} · ${g.name}: 단계 자리 ${g.key}`);
    }
  }
});

test('조립한 샘플 — 구성(toc)은 관리자 구성 또는 그 구성에서 내용 없는 파트 · 고르지 않은 서비스 갈래만 뺀 것 · 단계 = 그 구성의 파트 순서 · 이름 = 관리자 목록 이름', () => {
  for (const s of made) {
    const T = M.tplOf(s.toc); assert.ok(T, `${s.id}: 구성 ${s.toc}`);
    const base = M.TPL[String(s.toc).split('~')[0]]; assert.ok(base && M.TOC_TEMPLATES.includes(base), `${s.id}: 관리자 구성 ${s.toc}`);
    assert.ok(T.tocs.every((k) => base.tocs.includes(k)) && T.tocs.length >= 4, s.id + ' 파트를 더하지 않는다');
    assert.deepEqual(T.tocs, base.tocs.filter((k) => T.tocs.includes(k)), s.id + ' 순서는 관리자 구성 그대로');
    assert.deepEqual(s.flow.slice(1).map((g) => g.toc), T.tocs, s.id + ' 단계 = 구성의 파트');
    assert.equal(T.tocs.at(-1), 'pspec', s.id + ' 제품 스펙은 맨 끝');
    s.flow.slice(1).forEach((g, i) => assert.equal(g.name, `${i ? '' : '목차 · '}${String(i + 1).padStart(2, '0')} ${M.partLabel(g.toc)}`, s.id));
    assert.deepEqual(s.logic, T.tocs.map((k) => M.partLabel(k)), s.id + ' 이야기 흐름 = 파트 이름');
    assert.ok(M.tocVerticals().some((v) => v.id === s.tocV), s.id + ' 업종');
    assert.equal(base.req === 'std' || base.req === s.req || /^bs_(account|sub)_/.test(s.id), true, `${s.id}: 구성의 요구 유형 ${base.req} ≠ 샘플 ${s.req}`);
  }
  // 요구 유형이 정해진 구성으로 짠 샘플이 있다 — 시장 분석(MI)이 없는 구성(제품 제안서 · 구축형)은 고객 이야기를 실을 자리가 없어 샘플에 쓰지 않는다
  for (const t of M.TOC_TEMPLATES.filter((x) => x.req !== 'std')) assert.ok(made.some((s) => String(s.toc).split('~')[0] === t.id) || ['prod', 'build'].includes(t.id), t.id + ' 구성으로 짠 샘플');
  assert.deepEqual(PARTS, ['overview', 'ua', 'needs', 'space', 'spacecv', 'value', 'sol', 'svc', 'case', 'why', 'pspec']); // spacecv: 크로스 버티컬의 제품 제안 (CV), 2026-12-08
  for (const t of M.TOC_TEMPLATES) for (const id of t.related) assert.ok(M.SC[id], `${t.id} 연결 샘플 ${id}`);
  // 연결 샘플 = 그 구성으로 조립한 샘플 — 구성 상세의 샘플 목록이 실제 샘플과 어긋나지 않게: 그 구성 그대로 조립한 샘플은 모두 연결돼 있고,
  //   연결된 샘플은 모두 그 구성(또는 그 구성에서 고르지 않은 서비스 갈래만 뺀 것)으로 조립한 것이다
  for (const t of M.TOC_TEMPLATES) {
    for (const x of SPEC.samples.filter((y) => y.tid === t.id)) assert.ok(t.related.includes(x.id), `${t.id} 연결 샘플에 ${x.id} 없음`);
    for (const id of t.related) assert.equal(SPEC.samples.find((y) => y.id === id).tid.split('~')[0], t.id, `${t.id} 연결 샘플 ${id} 은 다른 구성의 샘플`);
  }
});

test('조립한 샘플은 원본 자료에서 다시 만들어도 같다(손으로 고친 덱이 아니다)', () => {
  const out = execFileSync('node', [path.join(ROOT, 'app/scripts/build_sample_scenarios.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(out, /샘플 30개 — 원본 자료와 같음/);
});

test('장 — 관리자 파트의 장만(표지 · 목차 · 간지 · 표준 장 · 목차 템플릿 장 · 구독 장) · 옛 목차의 장 없음 · 채움 수 = 장 수 · 자리표시 없음 · 빈 칸은 정해진 장에서만', () => {
  const gone = /^L_TOC_(TECH\d|JOURNEY|SUMMARY|TCO|ROADMAP|PILOT|KPI|RFP|BOM\d|SPEC$|VP3|PFEAT|EFFECT\d|STEPS\d)|^L_SUB_(ITEMS|CAREOPT|PROMO|FLOW|ONE|HERO|PACKS|PAY5|BUDGET|FAQ|IND4|CHECK)$/;
  for (const s of made) {
    const all = sheets(s);
    assert.equal(M.FILLS[s.id].length, all.length, s.id + ' 채움 수');
    for (const [k, x] of all.entries()) {
      assert.equal(x.o.f, x.f, `${s.id} #${k + 1}`);
      assert.match(x.f, /^L_(C0[12]|TOC_|VS_|SUB_)/, `${s.id} #${k + 1} ${x.f}`);
      assert.ok(!gone.test(x.f), `${s.id} #${k + 1}: 옛 목차의 장 ${x.f}`);
      for (const [i, v] of Object.entries(x.o.t)) {
        assert.ok(!M.hasPlaceholder(text(v)), `${s.id} #${k + 1} ${x.f} 칸 ${i}: 자리표시 — ${text(v)}`);
        if (!text(v).trim()) assert.ok(mayBlank.test(x.f), `${s.id} #${k + 1} ${x.f} 칸 ${i}: 빈 칸`);
      }
      for (const [i, im] of Object.entries(x.o.img || {})) assert.ok(im && im.src, `${s.id} #${k + 1} ${x.f} 사진 칸 ${i}`);
    }
    // 간지마다 그 파트의 번호 · 쪽
    const story = M.STORY[s.id];
    assert.equal(story.keymen.reduce((n, m) => n + m[1], 0), 100, s.id + ' 키맨 비중');
    assert.deepEqual(Object.keys(story.parts), s.flow.slice(1).map((g) => g.name), s.id + ' 파트 이야기');
    assert.ok(M.FILL_CUSTOMER[s.id], s.id + ' 고객 이름');
    for (const k of ['title', 'short', 'situation', 'thesis', 'ask']) assert.ok(s[k] && !M.hasPlaceholder(s[k]), `${s.id} ${k}`);
  }
});

test('시장 분석(MI) — 샘플은 흐름 셋(또는 장 목록)을 고르고, 장은 그 고객의 값으로: 현황 지표 넷 · 사업장 지역 분석(권역 합 = 합계) · 과제의 숫자', () => {
  const KIND = { L_TOC_UAPROF: 'prof', L_TOC_UAREGION: 'region', L_TOC_UAPAIN: 'pain', L_TOC_TRLINE: 'line', L_TOC_TRSHARE: 'share', L_TOC_TRSTAT: 'stat', L_TOC_TRKEY: 'key', L_TOC_CPSCORE: 'matrix', L_TOC_CPWIN: 'win', L_TOC_CPPOS: 'map' };
  const body = (g) => g.slides.map((x) => x.f).filter((f) => !/^L_TOC_INDEX\d+$|^L_VS_DIV_R\d$/.test(f)); // 목차 장 · 간지를 뺀 그 파트의 장
  let profs = 0; let regions = 0; let figures = 0; const sets = {};
  for (const s of made) {
    const src = SPEC.samples.find((x) => x.id === s.id);
    const ua = s.flow.find((g) => g.toc === 'ua');
    if (!ua) { assert.equal(src.ua, undefined, s.id + ' MI 가 없는 구성'); continue; }
    const kinds = body(ua).map((f) => KIND[f]);
    assert.ok(kinds.every(Boolean), s.id + ' MI 장만');
    if (src.ua) { assert.deepEqual(kinds, M.uaKinds(src.ua), s.id + ' 고른 흐름'); if (typeof src.ua === 'string') sets[src.ua] = (sets[src.ua] || 0) + 1; }
    for (const x of sheets(s)) {
      const T = M.TOC_SLOTS[x.f] && M.TOC_SLOTS[x.f].t;
      if (x.f === 'L_TOC_UAPROF') {
        profs++; const [title, items] = src.prof;
        assert.equal(x.o.t[T.title], title, s.id); assert.equal(items.length, 4, s.id + ' 지표 넷');
        items.forEach(([lb, un, , vl], i) => assert.deepEqual([x.o.t[T['lb' + i]], x.o.t[T['vl' + i]], x.o.t[T['un' + i]]], [lb, vl, un], `${s.id} 지표 ${i + 1}`));
      }
      if (x.f === 'L_TOC_UAREGION') {
        regions++; const R = src.region;
        assert.equal(R.regions.reduce((a, v) => a + Number(v || 0), 0), R.total, s.id + ' 권역 합 = 합계');
        assert.deepEqual(M.UA_REGIONS.map((nm, i) => [x.o.t[T['rn' + i]], x.o.t[T['rv' + i]]]), M.UA_REGIONS.map((nm, i) => [nm, R.regions[i] + R.unit]), s.id);
        assert.deepEqual([x.o.t[T.title], x.o.t[T.tl], x.o.t[T.tv], x.o.t[T.tu]], [R.title, R.label, String(R.total), R.unit], s.id);
        assert.deepEqual([[x.o.t[T.it0], x.o.t[T.il0]], [x.o.t[T.it1], x.o.t[T.il1]]], R.insights, s.id);
      }
      if (x.f === 'L_TOC_UAPAIN') {
        const figs = src.pains.map((p) => p[3] || '');
        assert.ok(figs.every(Boolean) || figs.every((v) => !v), s.id + ' 과제의 숫자는 셋 모두에 있거나 모두 없다');
        assert.deepEqual([0, 1, 2].map((i) => x.o.t[T['pv' + i]]), figs, s.id); figures += figs.filter(Boolean).length;
      }
    }
    assert.equal(!!src.region, kinds.includes('region'), s.id + ' 사업장 지역 분석: 자료가 있을 때만 장이 있다');
  }
  // 버티컬 표준 · 운영 효율 · 서비스 제안을 뺀 샘플(신규 · 교체 · 경쟁 · 확산 · 첫 미팅 14개)은 모두 고객 숫자로 연다 — 첫 미팅 한 건만 업종 키워드
  const improved = made.filter((s) => ['new', 'renew', 'compete', 'scale', 'brief'].includes(s.req));
  assert.equal(improved.length, 14);
  for (const s of improved) { const first = body(s.flow.find((g) => g.toc === 'ua'))[0]; assert.equal(first, s.id === 'bs19' ? 'L_TOC_TRKEY' : 'L_TOC_UAPROF', s.id + ' MI 첫 장'); }
  assert.deepEqual(sets, { site: 1, one: 8, rival: 2, spread: 1, brief: 1 });
  assert.equal(profs, 15); assert.equal(regions, 2); assert.equal(figures, 12);
});

test('당사의 이해(시장 분석) — 고객 과제 · 현황 지표는 그 고객의 내용, 과제 사진 셋은 서로 다르다', () => {
  for (const s of made) {
    const src = SPEC.samples.find((x) => x.id === s.id);
    if (src.auto) continue;
    for (const x of sheets(s)) {
      if (x.f === 'L_TOC_UAPAIN') {
        const T = M.TOC_SLOTS[x.f].t;
        assert.ok(src.pains && src.pains.length === 3, s.id + ' 과제 셋');
        const blob = Object.values(x.o.t).map(text).join(' ');
        for (const [title] of src.pains) assert.ok(blob.includes(title), `${s.id} 과제 '${title}'`);
        const pics = Object.values(x.o.img).map((im) => im.src);
        assert.equal(new Set(pics).size, pics.length, s.id + ' 과제 사진 겹침');
        assert.ok(T, x.f);
      }
      if (x.f === 'L_TOC_UAPROF') assert.ok(src.prof, s.id + ' 현황 지표는 고객 자료가 있을 때만(업종 기본의 자리표시 숫자를 쓰지 않는다)');
    }
  }
});

test('간지 사진 — 손본 종류(신규 · 교체 · 경쟁 · 확산 · 첫 미팅)는 본문 사진과 겹치지 않는다(그 업종의 승인 사진이 남아 있는 한)', () => {
  const VENUE = J('app/scripts/vertical_standard/venue_photos.json');
  const SAME = new Map(); for (const g of J('app/data/picture_ids.json').groups) for (const a of g) SAME.set(a, g[0]);
  const pic = (a) => SAME.get(a) || a;
  const chrome = /^L_C0\d$|^L_TOC_INDEX\d+$|^L_VS_TOC$|^L_VS_DIV_R\d$/;
  const scene = (im) => !!(im && im.src && im.fit !== 'contain' && !im.src.startsWith('/assets/') && !/\/icons\//.test(im.src));
  let clean = 0; let short = 0;
  for (const s of made.filter((x) => ['new', 'renew', 'compete', 'scale', 'brief'].includes(x.req))) {
    const all = sheets(s); const src = SPEC.samples.find((x) => x.id === s.id);
    const used = new Set(all.flatMap((x) => Object.values(x.o.img || {}).filter(scene).map((im) => pic(im.src))));
    const body = new Set(all.filter((x) => !chrome.test(x.f)).flatMap((x) => Object.values(x.o.img || {}).filter(scene).map((im) => pic(im.src))));
    const free = (VENUE[src.vid] || []).filter((a) => !used.has(pic(a)));
    for (const d of all.filter((x) => /^L_VS_DIV_R\d$/.test(x.f))) {
      const im = d.o.img[0];
      if (body.has(pic(im.src))) { short++; assert.equal(free.length, 0, `${s.id} ${d.role}: 간지 사진이 본문과 겹치는데 승인 사진이 남아 있다 — ${free[0]}`); } else clean++;
    }
  }
  assert.ok(clean >= 80 && short <= 6, `겹치지 않는 간지 ${clean} · 사진이 모자라 남은 간지 ${short}`);
});

test('실제 고객 샘플(공개 자료) — 그 고객의 사실 · 공식 사진을 쓰고, 다른 사업 구조의 말이 섞이지 않는다', () => {
  const blob = (id, skip = () => false) => JSON.stringify([M.SC[id], sheets(M.SC[id]).filter((x) => !skip(x)).map((x) => x.o), M.STORY[id]]);
  const paul = blob('bs_account_paulbassett', (x) => x.f === 'L_VS_CASE'); // 도입사례 장은 다른 회사(가맹 본사)의 사실
  for (const w of ['엠즈씨드', '직영', '크라운 오더']) assert.ok(paul.includes(w), '폴 바셋 ' + w);
  assert.ok(!/가맹|로열티/.test(paul), '폴 바셋은 직영 — 가맹 구조의 말이 없다');
  const ep = blob('bs_account_episode');
  for (const w of ['디앤디프라퍼티솔루션', '개인 계정', '코리빙']) assert.ok(ep.includes(w), '에피소드 ' + w);
  assert.ok(!/486세대|201세대|유상 옵션 매출|청약 결정/.test(ep), '분양 아파트 샘플의 수치가 섞이지 않는다');
  const ins = blob('bs_account_inspire');
  for (const w of ['1,275', '15,000', '오로라', 'LYNK Cloud']) assert.ok(ins.includes(w), '인스파이어 ' + w);
  // 공개 자료라는 점 · 수량 · 일정은 협의로 정한다는 점이 이야기에 적혀 있다
  for (const id of M.FEATURED) assert.match(M.SC[id].situation + ' ' + M.STORY[id].note, /공개|공식/, id);
  // 표지 · 당사의 이해에는 그 고객의 공식 사진(app/web/public/assets/account-cases · samsung.com 도입사례 사진)
  for (const [id, re] of [['bs_account_paulbassett', /\/account-cases\/paul-/], ['bs_account_episode', /\/account-cases\/episode-/], ['bs_account_inspire', /^img\/media\//]]) {
    const all = sheets(M.SC[id]);
    assert.ok(Object.values(all[0].o.img).some((im) => re.test(im.src)), id + ' 표지 사진');
    const ua = all.filter((x) => /^L_TOC_UA(PAIN|PROF)$/.test(x.f));
    assert.ok(ua.length && ua.every((x) => Object.values(x.o.img).filter((im) => im.fit !== 'contain').every((im) => re.test(im.src))), id + ' 당사의 이해 사진');
  }
  // 공식 사진 파일 — 출처 기록과 같은 파일(바뀌지 않았다)
  for (const p of J('app/web/src/domain/templates/account_photo_assets.json')) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'app/web/public', p.src))).digest('hex'), p.sha256, p.src);
    assert.ok(p.owner && p.page && p.desc && p.w > 250 && p.h > 150, p.src);
  }
  assert.ok(J('app/data/account_case_sources.json').sources.length >= 8, '공개 자료 출처 기록');
});
