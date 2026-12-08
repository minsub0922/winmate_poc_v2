// 목차 템플릿 — 표준 제안서는 업종 표준 제안서(bs_std_<업종>) 그대로, 나머지 템플릿 × 업종은 조립한다:
// 표준 제안서와 이름이 같은 목차는 그 업종 표준 제안서의 장을 그대로 옮겨 쓰고(장 번호 · 쪽만 바뀜),
// 표준에 없는 목차는 L_TOC_* 장 + 같은 간지(L_VS_DIV_R*). 덱은 표지 + 목차(숨은 목차)로 연다.
// 같은 목차 이름이면 어느 템플릿에서든 같은 장, 공간별 가치 제안은 그 장면에서 쓰는 기능만 켠다, 쪽 번호 · 간지 쪽 · 눈썹 번호가 맞다.
// 목차 템플릿의 파트는 관리자 「전체 파트」 10개뿐이다(2026-12-01 · 12-02: 새 파트를 더하지 않는다 — 고객 · 핵심 숫자 · 사업장 지역 분석은 시장 분석(MI)의 장으로).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { build } = require('esbuild');
const entry = `export * from './domain/templates/toc_templates.js';
export { SC, slidesOfScenario } from './domain/templates/scenarios.js';
export { FILLS } from './domain/templates/scenario_fills.js';
export { STORY } from './domain/templates/scenario_story.js';
export { TOC_META, TOC_SLOTS } from './domain/templates/toc_layouts.js';
export { default as FEATURE_LABEL } from './domain/templates/feature_labels.json';`;
const built = await build({ stdin: { contents: entry, resolveDir: fileURLToPath(new URL('../web/src/', import.meta.url)) }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.loadTocContent();

const pad = (n) => String(n).padStart(2, '0');
const isDiv = (f) => /^L_VS_DIV_R\d$/.test(f);
const SERVICE = /^L_VS_SOL_SVC/; // 표준 제안서 솔루션 파트 안의 서비스 장(삼성케어플러스 SAC · 비즈니스)
// 표준에 없는 목차 — 간지 다음 장들의 레이아웃
const FAMILY = {
  // value: 고객/공간 시나리오(2026-11-17) — 표준 조감도 + 활용 맵(공간 2–10곳) + 공간별 시나리오(공간 3곳 · 2곳 장)
  ua: /^L_TOC_(UAPROF|UAREGION|UAPAIN|TRLINE|TRSHARE|TRSTAT|TRKEY|CPSCORE|CPWIN|CPPOS)$/, value: /^L_(VS_BIRD_[SB]\d+|TOC_SCN_S[23]|TOC_SCN_MAP([2-9]|10))$/,
  svc: /^L_(TOC_SVC_(SAC|MOBILE)|SUB_(PAIN|VALUE3|COMPARE|PKG[34]|CARE4|BLUEPASS|TERMS|PAY3))$/, // 서비스 제안 — 삼성케어플러스 + 구독 갈래(2026-11-17)
  pspec: /^L_TOC_PSPEC$/,
};
// 조립하는 구성 — 표준 제안서 빼고 모두. 크로스 버티컬 구성(기본 제안 (CV))은 버티컬 하나가 아니라 조합으로 조립된다 — 따로 본다(app/tests/cross-vertical.mjs)
const composed = () => M.TOC_TEMPLATES.filter((t) => t.id !== 'std' && !t.cross);
// 전체 파트(관리자 「전체 파트 확인하기」) — 목차 템플릿에는 이 파트만 있고, 구성은 이 파트만 쓴다
//   (사용자 지시 2026-11-16 · 2026-12-01 "모든 파트는 앞으로 admin 에서 관리 · 관리되고 있지 않은 파트는 다 삭제")
//   2026-12-08: 크로스 버티컬의 제품 제안 (CV)(spacecv) 한 파트를 더했다(사용자 지시 "admin 에 제품 제안(CV) 파트를 새로 만들어")
const LIST_PARTS = ['overview', 'ua', 'needs', 'space', 'spacecv', 'value', 'sol', 'svc', 'case', 'why', 'pspec'];

test('구성 11종 — 전체 파트 11개만 · 모든 구성의 끝은 Spec(고정) · 표준 제안서도 표준 장을 옮겨 조립', () => {
  assert.deepEqual(Object.keys(M.TOCS), LIST_PARTS, '목차 템플릿의 파트 = 관리자 전체 파트');
  assert.deepEqual(M.TOC_TEMPLATES.map((t) => t.id), ['basic', 'detail', 'basiccv', 'std', 'stdx', 'space', 'spacex', 'pain', 'build', 'prod', 'subs']);
  assert.deepEqual(M.TOC_TEMPLATES.filter((t) => t.cross).map((t) => t.id), ['basiccv'], '크로스 버티컬 구성은 기본 제안 (CV) 하나');
  // 기본 제안 · 상세 제안 (사용자 지시 2026-11-16)
  // 2026-11-17: 구독 상품 제안은 서비스 제안의 갈래 · 상세 제안은 제품 · 솔루션 · 서비스 제안 대신 고객/공간 시나리오
  assert.deepEqual(M.TPL.basic.tocs, ['overview', 'needs', 'space', 'sol', 'svc', 'case', 'pspec']);
  assert.deepEqual(M.TPL.detail.tocs, ['overview', 'ua', 'needs', 'value', 'case', 'why', 'pspec']);
  assert.deepEqual([M.TPL.basic.name, M.TPL.detail.name], ['기본 제안', '상세 제안']);
  assert.notEqual(M.templateHint(M.TPL.basic), M.templateHint(M.TPL.detail), '추천 모델이 둘을 가릴 수 있게 맞는 상황 문구가 다르다');
  assert.ok(M.canBeFixedTemplate(M.TPL.basic) && M.canBeFixedTemplate(M.TPL.detail));
  // 다른 구성에 파트를 더한 변형 · 은퇴한 구성은 없다(관리자 파트가 아닌 목차를 쓰던 것들 — 2026-12-01 삭제)
  assert.ok(!M.TOC_TEMPLATES.some((t) => t.base || t.retired));
  for (const gone of ['RETIRED_TEMPLATES', 'ADDONS', 'withAddons', 'addonsForRequirement', 'ensureTocScenarioFor']) assert.equal(M[gone], undefined, gone);
  assert.deepEqual(Object.keys(M.TPL), M.TOC_TEMPLATES.map((t) => t.id));
  // 구성은 전체 파트만 쓴다 · 파트 4개 이상(목차 장이 4칸부터) · 같은 파트를 두 번 쓰지 않는다 · Spec 은 맨 마지막에만
  for (const t of M.TOC_TEMPLATES) {
    for (const k of t.tocs) assert.ok(LIST_PARTS.includes(k), `${t.id} uses ${k}`);
    assert.ok(t.tocs.length >= 4 && t.tocs.length <= 10, t.id); assert.equal(new Set(t.tocs).size, t.tocs.length, t.id); // 목차 장이 4–10칸
    assert.equal(t.tocs[t.tocs.length - 1], 'pspec', t.id + ' 모든 구성의 끝은 Spec'); assert.equal(t.tocs.indexOf('pspec'), t.tocs.length - 1, t.id);
    assert.equal(M.specLast(t.tocs), t.tocs, t.id);
  }
  assert.deepEqual(M.specLast(['needs', 'pspec', 'why']), ['needs', 'why', 'pspec']);
  assert.deepEqual(M.TPL.std.tocs, ['overview', 'needs', 'space', 'sol', 'case', 'why', 'pspec']); // 표준 제안서 순서 그대로 + Spec
  assert.deepEqual(M.TPL.stdx.tocs, ['ua', 'needs', 'space', 'sol', 'case', 'why', 'pspec']);
  assert.deepEqual(M.TPL.space.tocs, ['overview', 'value', 'sol', 'case', 'why', 'pspec']);
  for (const id of ['stdx', 'spacex']) {
    assert.equal(M.TPL[id].tocs[0], 'ua', id + ' replaces Overview with 당사의 이해');
    assert.deepEqual(M.TPL[id].tocs.slice(1), M.TPL[id === 'stdx' ? 'std' : 'space'].tocs.slice(1), id + ' keeps the rest');
  }
  assert.deepEqual(M.TPL.prod.tocs, ['needs', 'space', 'why', 'pspec']); // 표준 제안서에서 Overview · 업종 솔루션 · 도입사례만 뺀 것
  assert.deepEqual(M.TPL.prod.tocs, M.TPL.std.tocs.filter((k) => !['overview', 'sol', 'case'].includes(k)));
  // 2026-12-02: 새 파트(기대 효과 · 실행 계획)와 그 파트로 서던 구성(투자 효과형 · 경쟁 비교형 · 확산형 · 브리프형)은 없다 — 샘플은 아래 구성(파트를 뺀 변형 포함)에 시장 분석(MI) 흐름 셋을 골라 쓴다
  assert.deepEqual(M.TPL.pain.tocs, ['ua', 'needs', 'value', 'case', 'why', 'pspec']);
  assert.deepEqual(M.TPL.build.tocs, ['space', 'sol', 'case', 'why', 'pspec']);
  assert.deepEqual(M.TPL.subs.tocs, ['overview', 'svc', 'space', 'case', 'why', 'pspec']);                 // 서비스 제안(구독은 그 갈래)
  for (const gone of ['roi', 'compete', 'scale', 'brief']) assert.equal(M.TPL[gone], undefined, gone);
  for (const gone of ['effect', 'plan']) assert.equal(M.TOCS[gone], undefined, gone);
  assert.deepEqual(Object.fromEntries(['pain', 'build', 'subs'].map((id) => [id, M.TPL[id].req])), { pain: 'renew', build: 'new', subs: 'subs' });
  assert.equal(M.tocInTemplate('space', 'value'), true); assert.equal(M.tocInTemplate('space', 'tech'), false); // 없어진 옛 목차
  assert.equal(M.tocVerticals().length, 44);
  for (const v of M.tocVerticals()) {
    // 표준 제안서도 조립한다(Spec 이 붙어 업종 표준 제안서와 같은 덱이 아니다) — 표지는 업종 표준 제안서 그대로, 업종 표준 제안서는 샘플로 남는다
    const s = M.ensureTocScenario('std', v.id); assert.equal(s.id, 'toc_std__' + v.id); assert.ok(M.SC['bs_std_' + v.id], v.id + ' 샘플');
    assert.deepEqual(M.FILLS[s.id][0].t, M.FILLS['bs_std_' + v.id][0].t, v.id + ' 표지 그대로');
    assert.ok(v.ai.startsWith('AI ') && v.short, v.id + ' AI 업종 이름');
  }
  for (const t of M.TOC_TEMPLATES) for (const id of t.related) assert.ok(M.SC[id], `${t.id} related ${id}`);
});

test('every template × industry composes: 표지 · 목차 → 목차마다 간지 + 장, 쪽 · 번호가 맞다', () => {
  const layouts = new Set(M.TOC_META.map((l) => l.f));
  let n = 0;
  for (const t of composed()) {
    for (const v of M.tocVerticals()) {
      const s = M.ensureTocScenario(t.id, v.id); n++;
      assert.ok(s && M.SC[s.id] === s && !s.std, s && s.id);
      assert.equal(s.flow[0].deck, true);
      assert.deepEqual(s.flow[0].slides.map((x) => x.f), ['L_C01', 'L_TOC_INDEX' + Math.min(10, Math.max(4, t.tocs.length))]);
      assert.deepEqual(s.flow.slice(1).map((g) => g.name), t.tocs.map((k, i) => pad(i + 1) + ' ' + M.tocName(k, v.short)));
      const slides = M.slidesOfScenario(s); const fills = M.FILLS[s.id];
      assert.equal(fills.length, slides.length);
      fills.forEach((x, k) => {
        assert.equal(x.f, slides[k].f);
        if (x.f.startsWith('L_TOC_')) assert.ok(layouts.has(x.f), x.f);
        for (const im of Object.values(x.img || {})) assert.ok(im && im.src, `${s.id} #${k + 1} image`);
        for (const val of Object.values(x.t || {})) {
          if (typeof val !== 'string') continue;
          if (t.deck !== '표준 제안') assert.ok(!val.includes('표준 제안서'), `${s.id} #${k + 1} keeps the standard deck name: ${val}`);
          const m = /^CONFIDENTIAL · (\d+)$/.exec(val); if (m) assert.equal(+m[1], k + 1, `${s.id} #${k + 1} page number`);
        }
      });
      let k = 2;
      s.flow.slice(1).forEach((g, i) => {
        const first = k + 1; const last = k + g.slides.length;
        const div = fills[k];
        assert.ok(isDiv(div.f), `${s.id} ${g.name} opens with a divider`);
        assert.equal(div.t[1], `${pad(i + 1)} / ${pad(t.tocs.length)}`, `${s.id} ${g.name} chapter`);
        assert.equal(div.t[2], g.name.slice(3), `${s.id} divider title`);
        const rows = +div.f.slice(-1);
        for (let r = 0; r < rows; r++) {
          const [a, b = a] = String(div.t[7 + 3 * r]).split('–').map(Number);
          assert.ok(a > first && b <= last && a <= b, `${s.id} ${g.name} row ${r + 1} → ${div.t[7 + 3 * r]} within ${first}–${last}`);
        }
        for (let j = 1; j < g.slides.length; j++) {
          const eb = fills[k + j].t[0];
          if (typeof eb === 'string' && /^\d{2} · /.test(eb) && fills[k + j].f !== 'L_VS_END') assert.ok(eb.startsWith(pad(i + 1) + ' · '), `${s.id} #${k + j + 1} eyebrow ${eb}`);
        }
        k = last;
      });
    }
  }
  assert.equal(n, 9 * 44); // 표준 제안서를 뺀 구성 9
});

test('같은 이름의 목차는 그 업종 표준 제안서의 장 그대로 · 나머지는 정해진 장', () => {
  for (const v of M.tocVerticals()) {
    const D = M.stdDeck(v.id);
    for (const t of composed()) {
      const s = M.ensureTocScenario(t.id, v.id);
      s.flow.slice(1).forEach((g, i) => {
        const key = t.tocs[i]; const std = M.TOCS[key].std;
        if (std) {
          const moved = key === 'sol' && t.tocs.includes('svc'); // 서비스 장은 서비스 파트로 옮겨 간다 — 간지는 남은 솔루션으로 다시 만든다
          const all = D.st[std].items.map((x) => x.f).filter((f) => f !== 'L_VS_TOC');
          const want = all.filter((f) => !(moved && SERVICE.test(f)));
          const got = g.slides.map((x) => x.f);
          if (want.length !== all.length) { assert.ok(isDiv(got[0]), s.id); assert.deepEqual(got.slice(1), want.slice(1), `${s.id} ${g.name} = 표준 장 − 서비스`); }
          else assert.deepEqual(got, want, `${s.id} ${g.name} = 표준 ${D.st[std].g.name}`);
        } else {
          for (const x of g.slides.slice(1)) assert.match(x.f, FAMILY[key], `${s.id} · ${g.name}`);
          assert.ok(g.slides.length >= 2);
        }
      });
      assert.ok(M.STORY[s.id] && Object.keys(M.STORY[s.id].parts).length === t.tocs.length, s.id + ' story parts');
    }
  }
});

test('고객/공간 시나리오: 표준 조감도 → 활용 맵(공간 수 시트) → 공간별 시나리오(공간 3곳씩 · 제품 컷 + 이름 겹쳐 보기 · 공간마다 시나리오 · 솔루션 · 서비스 구분 없는 고정 줄 · 기능 on/off + 이름) · 같은 사진 없음', () => {
  const C = M.tocContent();
  const body = (s, g0) => { const F = M.FILLS[s.id]; let k = 0; for (const g of s.flow) { if (g === g0) return g.slides.map((x, j) => ({ f: x.f, o: F[k + j] })); k += g.slides.length; } return null; };
  const T = (f, o, name) => o.t[M.TOC_SLOTS[f].t[name]];
  for (const v of M.tocVerticals()) {
    const V = C.v[v.id];
    const s = M.ensureTocScenario('detail', v.id);
    const no = String(M.TPL.detail.tocs.indexOf('value') + 1).padStart(2, '0');
    const part = body(s, s.flow.find((g) => / 공간별 가치 제안$/.test(g.name)));
    const fs = part.map((x) => x.f);
    assert.ok(isDiv(fs[0]) && /^L_VS_BIRD_/.test(fs[1]), v.id + ' 간지 · 조감도');
    const n = V.sp.length;
    // 활용 맵 — 공간 수에 맞는 시트(2–10곳), 줄은 여러 공간이 함께 쓰는 것부터 · 칸의 ●는 그 공간이 쓰는 것
    assert.equal(fs[2], 'L_TOC_SCN_MAP' + n, v.id + ' 공간 수 시트');
    const map = part[2].o;
    for (let j = 0; j < n; j++) { assert.equal(T(fs[2], map, 'cs' + j), V.sp[j].n); assert.equal(T(fs[2], map, 'cp' + j), `제품 ${V.sp[j].pr.length}`); }
    const counts = [];
    for (let r = 0; r < 8; r++) {
      const name = T(fs[2], map, 'rn' + r); if (!name) { assert.equal(T(fs[2], map, 'rt' + r), ''); continue; }
      const dots = Array.from({ length: n }, (_, j) => T(fs[2], map, `rc${r}_${j}`) === '●');
      assert.equal(T(fs[2], map, 'rt' + r), `${dots.filter(Boolean).length}곳`, v.id + ' ' + name);
      if (!/^그 밖에 \d+개$/.test(name)) counts.push(dots.filter(Boolean).length); // 넘치는 줄은 '그 밖에 N개' 한 줄(쓰는 공간 = 남은 줄을 합친 것)
      const id = Object.keys(C.sx).find((k) => C.sx[k][0] === name);
      if (id) V.sp.forEach((sp, j) => assert.equal(dots[j], sp.us.some((u) => u[0] === id), `${v.id} ${name} 공간 ${j + 1}`));
    }
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a), v.id + ' 여러 공간이 함께 쓰는 것부터');
    // 공간별 시나리오(2차 · 3차 지시) — 공간 3곳씩(한 곳만 남지 않게) · 공간 사진 + 그 공간 제품 컷(컷마다 이름 겹쳐 씀) · 공간마다 시나리오 ·
    // 솔루션 · 서비스는 구분 없이 모든 장이 같은 줄, 쓰는 공간 표시 없음 · 기능은 이 장 공간의 것만 켬(선 아이콘 + 밑줄) + 기능 이름
    const sets = part.slice(3);
    const want = n === 4 ? [2, 2] : n === 7 ? [3, 2, 2] : n === 10 ? [3, 3, 2, 2] : Array.from({ length: Math.ceil(n / 3) }, (_, k) => Math.min(3, n - 3 * k));
    assert.deepEqual(sets.map((x) => x.f), want.map((m) => 'L_TOC_SCN_S' + m), v.id + ' 공간 ' + n);
    const LABEL = M.FEATURE_LABEL;
    let at = 0; let fixedRows = null;
    sets.forEach((x, k) => {
      const g = Array.from({ length: want[k] }, (_, i) => at + i); at += want[k];
      const S = M.TOC_SLOTS[x.f];
      assert.equal(x.o.t[0], `${no} · 공간별 가치 제안 · 공간별 시나리오 ${String(k + 1).padStart(2, '0')}`);
      for (const gone of ['sc', 'pl0', 'sn0', 'sw0', 'vn0', 'fi0_0']) assert.ok(!(gone in S.t) && !(gone in S.img), x.f + ' 옛 칸 ' + gone);
      g.forEach((i, j) => {
        const sp = V.sp[i];
        assert.equal(T(x.f, x.o, 'sp' + j), sp.n); assert.equal(T(x.f, x.o, `sp${j}n`), String(i + 1));
        assert.ok(T(x.f, x.o, 'sc' + j) && T(x.f, x.o, 'sc' + j) === sp.ss, `${v.id} 공간 ${i + 1} 시나리오`);
        const cuts = sp.pr.filter((p) => p[1]).slice(0, 3);
        assert.deepEqual([0, 1, 2].map((q) => x.o.img[S.img[`pc${j}_${q}`]].src).filter((u) => !/blank\.png$/.test(u)), cuts.map((p) => p[1]), `${v.id} 공간 ${i + 1} 제품 컷`);
        assert.deepEqual([0, 1, 2].map((q) => T(x.f, x.o, `pn${j}_${q}`)), [0, 1, 2].map((q) => (cuts[q] ? cuts[q][0] : '')), `${v.id} 공간 ${i + 1} 컷 위 제품 이름`);
      });
      const rows = Array.from({ length: 6 }, (_, r) => ({ name: T(x.f, x.o, 'un' + r),
        icons: Array.from({ length: 5 }, (_, q) => ({ src: x.o.img[S.img[`ui${r}_${q}`]].src, label: T(x.f, x.o, `ul${r}_${q}`) })) }));
      const names = rows.map((r) => r.name);
      if (fixedRows) assert.deepEqual(names, fixedRows, v.id + ' 솔루션 · 서비스 줄은 모든 장이 같다'); else fixedRows = names;
      const used = Object.keys(C.sx).filter((q) => V.sp.some((sp) => sp.us.some((u) => u[0] === q)));
      assert.equal(names.filter(Boolean).length, Math.min(6, used.length), v.id + ' 고른 솔루션 · 서비스 6줄까지');
      for (const r of rows) {
        for (const ic of r.icons) {
          const m = /\/icons\/(.+)\.line-(on|off)\.png$/.exec(ic.src);
          if (!m) { assert.ok(/blank\.png$/.test(ic.src) && ic.label === '', `${v.id} ${r.name} 빈 칸`); continue; }
          assert.equal(ic.label, LABEL[m[1]], `${v.id} ${r.name} ${m[1]} 기능 이름`);
        }
        const id = Object.keys(C.sx).find((q) => C.sx[q][0] === r.name); if (!id) continue;
        const here = g.filter((i) => V.sp[i].us.some((u) => u[0] === id));
        const lit = new Set(here.flatMap((i) => V.sp[i].us.find((u) => u[0] === id)[2]));
        for (const ic of r.icons) { const m = /\/icons\/(.+)\.line-(on|off)\.png$/.exec(ic.src); if (!m) continue; assert.equal(m[2] === 'on', lit.has(m[1]), `${v.id} ${r.name} ${m[1]}`); }
      }
    });
    assert.equal(at, n, v.id + ' 공간이 모두 한 번씩');
    // 이용자 여정 장은 쓰지 않는다 · 한 파트에 같은 사진 두 번 없음(제품 컷 · 아이콘 제외) — 간지 사진도
    assert.ok(!fs.some((f) => /^L_TOC_JOURNEY/.test(f)), v.id);
    const pics = part.flatMap((x) => Object.entries(x.o.img || {}).filter(([, im]) => im && im.src && im.fit !== 'contain').map(([, im]) => im.src));
    assert.equal(new Set(pics).size, pics.length, v.id + ' 사진 겹침: ' + pics.join(' '));
  }
});

test('같은 목차 이름은 어느 템플릿에서든 같은 장', () => {
  for (const v of ['ht_large', 'fb_qsr', 'sv_laundry']) {
    const seen = {};
    for (const t of composed().concat(M.TPL.std)) {
      const s = M.ensureTocScenario(t.id, v);
      s.flow.filter((g) => g.key !== 'open').forEach((g) => {
        const name = g.name.replace(/^(목차 · )?\d{2}\s+/, '');
        if (name === '당사의 이해') return; // 고객사 · 트렌드 · 경쟁 장은 템플릿마다 고른다
        const fams = g.slides.map((x) => x.f).filter((f) => f !== 'L_VS_TOC' && !isDiv(f) && !SERVICE.test(f)).map((f) => f.replace(/\d+S?$/, '')); // 서비스 장은 서비스 파트가 있으면 그리로 옮긴다
        if (seen[name]) assert.deepEqual(fams, seen[name], `${v} ${t.id} ${name}`);
        else seen[name] = fams;
      });
    }
  }
});

test('제품 제안서: 표준 제안서에서 Overview · 업종 솔루션 · 도입사례만 뺀 것 — 3 Value Props → 공간별 제안 → Why Samsung → Spec', () => {
  for (const v of M.tocVerticals()) {
    const D = M.stdDeck(v.id);
    const s = M.ensureTocScenario('prod', v.id);
    const [gVp, gSpace, gWhy, gSpec] = s.flow.slice(1);
    assert.equal(s.flow.length, 5, v.id);
    assert.deepEqual(gVp.slides.map((x) => x.f), D.st.needs.items.map((x) => x.f), v.id + ' 3 Value Props = 표준 AI 업종 장');
    assert.deepEqual(gSpace.slides.map((x) => x.f), D.st.space.items.map((x) => x.f), v.id + ' 공간별 제안 = 표준 장');
    assert.deepEqual(gWhy.slides.map((x) => x.f), D.st.why.items.map((x) => x.f), v.id);
    assert.deepEqual(gSpec.slides.slice(1).map((x) => x.f), ['L_TOC_PSPEC'], v.id);
    assert.ok(!s.flow.some((g) => /유관사례|도입사례|솔루션$|Overview$/.test(g.name)), v.id);
    assert.equal(s.title, `${D.cust} · ${D.ai} 제품 제안서`, v.id + ' 덱 이름은 제품 하나에 묶지 않는다(여러 제품도 쓴다)');
  }
});

test('경쟁사 비교 장: 새 장 3종(점수표 · 차별점 · 포지셔닝) · 예시가 다 차고 점수 합이 맞다 · 표준 장 역할 번호도 새 번호', () => {
  const G = M.tocContent().g;
  for (const v of M.tocVerticals()) {
    // 경쟁사 비교 세 장을 고른 덱 — 구성(표준 제안서 확장형)에 MI 장을 골라 조립한다
    const made = M.composeSample({ tid: 'stdx', vid: v.id, cust: 'T 고객', ua: ['matrix', 'win', 'map'], V: {} }); const fills = made.fills;
    const ua = made.flow.find((g) => g.name.endsWith('당사의 이해'));
    assert.deepEqual(ua.slides.slice(1).map((x) => x.f), ['L_TOC_CPSCORE', 'L_TOC_CPWIN', 'L_TOC_CPPOS'], v.id);
    const k0 = fills.findIndex((x) => x.f === 'L_TOC_CPSCORE');
    const [score, win, pos] = [fills[k0], fills[k0 + 1], fills[k0 + 2]];
    const S = M.TOC_SLOTS.L_TOC_CPSCORE.t; const cs = G[M.tocContent().v[v.id].g].cs;
    assert.equal(cs.rows.length, 5, v.id);
    const total = (i) => String(Math.round(cs.rows.reduce((a, r) => a + r[3][i], 0) / 25 * 100));
    assert.equal(score.t[S.st], total(0)); assert.equal(score.t[S.at], total(1)); assert.equal(score.t[S.bt], total(2));
    assert.ok(+score.t[S.st] > +score.t[S.at] && +score.t[S.st] > +score.t[S.bt], v.id + ' 삼성 점수가 가장 높다');
    for (const [name, i] of Object.entries(S)) if (!['logo', 'foot', 'conf', 'hc', 'tl', 'stu', 'atu', 'btu', 'hs', 'ha', 'hb'].includes(name)) assert.ok(score.t[i], `${v.id} score ${name}`);
    const W = M.TOC_SLOTS.L_TOC_CPWIN.t;
    for (let i = 0; i < 3; i++) assert.ok(win.t[W['v' + i]] && win.t[W['tt' + i]], `${v.id} win ${i}`);
    assert.equal(Object.keys(win.img).length, 3); assert.equal(Object.keys(pos.img).length, 4);
    for (const im of [...Object.values(score.img), ...Object.values(win.img), ...Object.values(pos.img)]) assert.ok(im.src && im.src !== '/assets/toc/icons/blank.png', v.id);
  }
  for (const t of M.TOC_TEMPLATES) for (const v of M.tocVerticals().slice(0, 6)) {
    const s = M.ensureTocScenario(t.id, v.id);
    for (const g of s.flow) { const m = /^(\d{2}) /.exec(g.name); if (!m) continue;
      for (const x of g.slides) { const r = /(?:^|· |— )(\d{2}) /.exec(x.role); if (r) assert.equal(r[1], m[1], `${s.id} ${g.name} · ${x.role}`); } }
  }
});

test('구독 — 서비스 제안의 갈래: 고민 → 효과 → 비교 → 제품 묶음 → 케어 1 → 케어 2 → 구독 조건 → 결제 · 숫자 00 · 같은 사진 없음', () => {
  const C = M.tocContent();
  assert.deepEqual(M.TPL.subs.tocs, ['overview', 'svc', 'space', 'case', 'why', 'pspec']);
  assert.equal(M.zeroText('3~6년 계약을 1년 단위로 · B2B · 6·12·36개월 · +1'), '00년 계약을 00년 단위로 · B2B · 00개월 · +00');
  const number = /(?<![A-Za-z\d])\d(?:[\d~·.,:–-]*\d)?(?![A-Za-z\d])/g;
  for (const v of M.tocVerticals()) {
    const V = C.v[v.id]; assert.ok(V.sub && V.sub.items.length >= 3 && V.sub.items.length <= 4, v.id + ' 구독 패키지 품목 3–4');
    for (const tid of ['subs', 'basic']) {
      const s = M.ensureTocScenario(tid, v.id); const fills = M.FILLS[s.id];
      const gi = s.flow.findIndex((g) => / 서비스$/.test(g.name)); assert.ok(gi > 0, s.id);
      const k0 = s.flow.slice(0, gi).reduce((a, g) => a + g.slides.length, 0); const g = s.flow[gi]; const svc = fills.slice(k0, k0 + g.slides.length);
      const pk = 'L_SUB_PKG' + (V.sub.items.length >= 4 ? 4 : 3);
      // 서비스 제안 = 간지 + 삼성케어플러스 2 + 구독 8
      assert.deepEqual(svc.map((x) => x.f), ['L_VS_DIV_R3', 'L_TOC_SVC_SAC', 'L_TOC_SVC_MOBILE', 'L_SUB_PAIN', 'L_SUB_VALUE3', 'L_SUB_COMPARE', pk, 'L_SUB_CARE4', 'L_SUB_BLUEPASS', 'L_SUB_TERMS', 'L_SUB_PAY3'], s.id);
      const part = svc.slice(3); // 구독 갈래의 장 여덟
      assert.deepEqual(g.slides.slice(3).map((x) => x.role.split(' · ')[0]), ['고민', '효과', '비교', '제품 묶음', '케어 1', '케어 2', '구독 조건', '결제'], s.id);
      // 간지 — 갈래마다 한 줄(구독 장 여덟은 '구독 상품' 한 줄)
      assert.deepEqual([6, 9, 12].map((i) => svc[0].t[i]), ['삼성케어플러스 SAC', '삼성케어플러스 비즈니스', '구독 상품'], s.id);
      // 그 밖의 구독 장(구독 품목 · 관리 옵션 · 도입 혜택 · 도입 절차 · 한 장 요약)은 쓰지 않는다
      assert.ok(!fills.some((x) => /^L_SUB_(ITEMS|CAREOPT|PROMO|FLOW|ONE)$/.test(x.f)), s.id);
      // 결제 — 이 업종의 납부안 순서 첫째 · 구분 칩
      const pay = part[7];
      assert.equal(pay.t[4], M.zeroText(C.subs.pay[V.sub.pay[0]].name), s.id + ' 첫 납부안 = 업종 순서 첫째');
      for (const i of [3, 12, 21]) assert.match(String(pay.t[i]), /^(기본 방식|협의안)$/, s.id + ' 납부안 구분 칩');
      // 숫자 00 — 케어 2 · 구독 조건 · 결제: 채운 글에 00 아닌 숫자가 없다(장 번호 눈썹 · 쪽 번호 제외) · 큰 숫자 칸은 00
      for (const x of part.slice(5)) {
        for (const [i, val] of Object.entries(x.t)) {
          if (typeof val !== 'string' || +i === 0 || /^CONFIDENTIAL · \d+$/.test(val)) continue;
          for (const m of val.match(number) || []) assert.equal(m, '00', `${s.id} ${x.f} 칸 ${i}: ${val}`);
        }
      }
      assert.deepEqual([part[5].t[4], part[5].t[7], part[5].t[10]], ['00', '00', '+00'], s.id + ' 케어 2 숫자');
      assert.deepEqual([part[6].t[2], part[6].t[5], part[6].t[8]], ['00', '00', '00'], s.id + ' 구독 조건 숫자');
      assert.equal(part[6].t[4], '구독 기간 · 00년 단위', s.id);
      // 한 파트에 같은 사진을 두 번 쓰지 않는다(제품 컷 제외) — 간지 사진도
      const pics = svc.flatMap((x) => Object.values(x.img || {}).filter((im) => im && im.fit === 'cover').map((im) => im.src));
      assert.equal(new Set(pics).size, pics.length, s.id + ' 사진 겹침: ' + pics.join(' '));
      const fixed = ['/assets/subs/kv-grid.webp', '/assets/subs/care-1.webp', '/assets/subs/care-2.webp', '/assets/subs/care-3.webp', '/assets/subs/care-4.webp', '/assets/subs/val-dorm.webp'];
      assert.ok(pics.every((src) => !fixed.includes(src)), s.id + ' 장의 기본 사진과도 겹치지 않는다');
      assert.equal(part[3].img[0].src, V.sub.ph, s.id + ' 제품 묶음 = 패키지 사진');
    }
  }
});

test('서비스 제안 — 갈래: 삼성케어플러스 SAC · 비즈니스(내용 고정) → 구독 상품(고민 → … → 결제) · 기본 제안과 구독 제안서에 · 솔루션 파트에서는 서비스 장이 빠진다', () => {
  assert.ok(M.TOC_SLOTS.L_TOC_SVC_SAC && M.TOC_SLOTS.L_TOC_SVC_MOBILE && M.TOC_SLOTS.L_TOC_INDEX10);
  assert.equal(M.TOCS.svc.name, '서비스'); assert.equal(M.TOCS.svc.type, 'solution');
  assert.deepEqual(M.SVC_BRANCHES, ['sac', 'mobile', 'sub']);
  assert.equal(M.TPL.basic.tocs.indexOf('svc'), M.TPL.basic.tocs.indexOf('sol') + 1, '솔루션 제안 다음');
  assert.deepEqual(M.TOC_TEMPLATES.filter((t) => t.tocs.includes('svc')).map((t) => t.id), ['basic', 'basiccv', 'subs'], '서비스 제안이 든 구성');
  const body = (s, g0) => { const F = M.FILLS[s.id]; let k = 0; for (const g of s.flow) { if (g === g0) return g.slides.map((x, j) => ({ f: x.f, o: F[k + j] })); k += g.slides.length; } return null; };
  let first = null;
  const SUBF = ['L_SUB_PAIN', 'L_SUB_VALUE3', 'L_SUB_COMPARE', /^L_SUB_PKG[34]$/, 'L_SUB_CARE4', 'L_SUB_BLUEPASS', 'L_SUB_TERMS', 'L_SUB_PAY3'];
  for (const tid of ['basic']) for (const v of M.tocVerticals()) {
    const s = M.ensureTocScenario(tid, v.id);
    const svc = body(s, s.flow.find((g) => / 서비스$/.test(g.name)));
    const fs = svc.map((x) => x.f).slice(1);
    assert.deepEqual(fs.slice(0, 2), ['L_TOC_SVC_SAC', 'L_TOC_SVC_MOBILE'], s.id);
    assert.equal(fs.length, 10, s.id + ' 갈래 셋 — 케어 2 + 구독 8');
    fs.slice(2).forEach((f, k) => (typeof SUBF[k] === 'string' ? assert.equal(f, SUBF[k], s.id) : assert.match(f, SUBF[k], s.id)));
    const no = String(M.TPL[tid].tocs.indexOf('svc') + 1).padStart(2, '0');
    assert.deepEqual(svc.slice(1, 3).map((x) => x.o.t[0]), [`${no} · 서비스 · 삼성케어플러스 SAC`, `${no} · 서비스 · 삼성케어플러스 비즈니스`], s.id + ' 눈썹만 이 덱의 번호');
    // 간지 — 갈래마다 한 줄(구독 장 여덟은 '구독 상품' 한 줄)
    const div = svc[0].o.t; assert.deepEqual([div[6], div[9], div[12]], ['삼성케어플러스 SAC', '삼성케어플러스 비즈니스', '구독 상품'], s.id + ' 간지 줄');
    // 내용 고정 — 눈썹 · 바닥글(로고 · 덱 이름 · 쪽)을 뺀 모든 칸 · 사진이 업종마다 같다
    const fixed = svc.slice(1, 3).map((x) => JSON.stringify([Object.entries(x.o.t).filter(([i, val]) => i !== '0' && !/CONFIDENTIAL|고객사 로고|제안서/.test(String(val))), x.o.img || {}]));
    if (first) assert.deepEqual(fixed, first, s.id + ' 업종마다 같은 내용'); else first = fixed;
    // 한 파트에 같은 사진 두 번 없음(제품 컷 제외) — 간지 사진도
    const pics = svc.flatMap((x) => Object.values(x.o.img || {}).filter((im) => im && im.src && im.fit !== 'contain').map((im) => im.src));
    assert.equal(new Set(pics).size, pics.length, s.id + ' 사진 겹침');
    // 솔루션 파트 — 서비스 장이 없고, 간지 솔루션 수 · 장 눈썹 번호가 남은 솔루션에 맞다
    const solG = s.flow.find((g) => / 솔루션$/.test(g.name) && !/구독/.test(g.name));
    assert.ok(!solG.slides.some((x) => SERVICE.test(x.f)), s.id + ' 솔루션 파트에 서비스 장 없음');
    const sb = body(s, solG); const n = sb.length - 1; const dv = sb[0].o.t;
    if (/\d+개 솔루션/.test(dv[3] || '')) assert.match(dv[3], new RegExp(`^${n}개 솔루션`), s.id + ' 간지 솔루션 수');
    sb.slice(1).forEach((x, j) => assert.match(String(x.o.t[0]), new RegExp(` · ${String(j + 1).padStart(2, '0')}$`), s.id + ' 솔루션 장 번호'));
  }
  // 서비스 파트가 없는 구성(표준 제안서 등)은 솔루션 파트에 서비스 장이 그대로 남는다
  assert.ok(M.ensureTocScenario('std', 'fb_qsr').flow.some((g) => g.slides.some((x) => x.f === 'L_VS_SOL_SVCSAC')));
});

test('시장 분석(MI) — 정해진 흐름 없는 장 10종 · 사업장 지역 분석(권역 여섯 · 합계 · 읽을 것 둘) · 과제의 숫자 칸 · 흐름 셋', () => {
  // 장 — 고객사 분석(현황 지표 · 사업장 지역 분석 · 과제) · 업종 트렌드 넷 · 경쟁사 비교 셋
  assert.deepEqual(Object.keys(M.UA_KINDS), ['prof', 'region', 'pain', 'line', 'share', 'stat', 'key', 'matrix', 'win', 'map']);
  for (const v of M.tocVerticals()) {
    const all = M.tocUaSheets(v.id);
    assert.deepEqual(all.map((x) => x.kind), Object.keys(M.UA_KINDS), v.id);
    for (const x of all) assert.match(x.f, FAMILY.ua, x.f);
    // 업종 기본 내용 — 사업장 지역 분석: 권역 이름은 그대로, 수 · 합계는 자리표시(제안 때 고객이 준 수치로 채우고 없으면 비운다)
    const r = all.find((x) => x.kind === 'region'); const T = M.TOC_SLOTS.L_TOC_UAREGION.t;
    assert.deepEqual(M.UA_REGIONS.map((_, i) => r.ov.t[T['rn' + i]]), ['수도권', '강원', '충청', '영남', '호남', '제주'], v.id);
    for (let i = 0; i < 6; i++) assert.equal(r.ov.t[T['rv' + i]], '[00]곳', v.id);
    assert.equal(r.ov.t[T.tv], '[00]'); assert.ok(r.ov.t[T.tl] && r.ov.t[T.it0] && r.ov.t[T.il0] && r.ov.t[T.it1] && r.ov.t[T.il1] && r.ov.img[M.TOC_SLOTS.L_TOC_UAREGION.img.ph], v.id);
    // 사업장을 부르는 말은 업종마다 — 합계 이름 · 제목 · 읽을 것이 그 말로(매장 · 영업점 · 단지 …). 업종 이름과 겹쳐 '은행 영업점의 사업장' 같은 말이 되지 않는다
    const site = M.siteWord({ id: v.id, g: v.g });
    assert.equal(r.ov.t[T.tl], '전국 ' + site, v.id); assert.ok(r.ov.t[T.title].startsWith('전국 ' + site) && r.ov.t[T.it0].startsWith(site), v.id);
    assert.doesNotMatch(r.ov.t[T.title], /의 사업장이/, v.id);
    // 과제의 숫자 칸은 있으면 넣고 없으면 비우는 칸 — 업종 기본 내용에서는 빈칸(자리표시를 두지 않는다: 숫자가 없어도 서는 장이다)
    const p = all.find((x) => x.kind === 'pain'); const P = M.TOC_SLOTS.L_TOC_UAPAIN.t;
    for (let i = 0; i < 3; i++) { assert.equal(p.ov.t[P['pv' + i]], '', v.id); assert.ok(p.ov.t[P['pt' + i]] && p.ov.t[P['pl' + i]], v.id); }
  }
  const siteOf = (id) => M.siteWord({ id, g: M.tocVerticals().find((x) => x.id === id).g });
  assert.deepEqual(['fb_cafe', 'fn_bank', 'rs_apt', 'md_tertiary', 'md_clinic', 'ed_k12', 'mf_logistics', 'of_hq', 'ad_ooh'].map(siteOf), ['매장', '영업점', '단지', '병원', '의원', '학교', '물류센터', '사업장', '매체']);
  assert.equal(M.siteWord(null), '사업장'); assert.equal(M.siteWord({ id: 'new_vertical', g: 'ZZ' }), '사업장');
  // 이미 만든 제안서의 값이 그대로 맞게 — 다시 그린 장도 예전 칸 번호 그대로(새 칸은 꼬리말 뒤)
  assert.deepEqual(M.TOC_SLOTS.L_TOC_UAPAIN.t, { eb: 0, title: 1, pt0: 3, pl0: 4, pt1: 6, pl1: 7, pt2: 9, pl2: 10, logo: 11, foot: 12, conf: 13, pv0: 14, pv1: 15, pv2: 16 });
  assert.deepEqual(M.TOC_SLOTS.L_TOC_UAPROF.t, { eb: 0, title: 1, lb0: 2, vl0: 3, un0: 4, lb1: 5, vl1: 6, un1: 7, lb2: 8, vl2: 9, un2: 10, lb3: 11, vl3: 12, un3: 13, logo: 14, foot: 15, conf: 16 });
  assert.deepEqual(M.TOC_SLOTS.L_TOC_UAPROF.img, { ph: 0, ic0: 1, ic1: 2, ic2: 3, ic3: 4 });
  assert.deepEqual(M.TOC_SLOTS.L_TOC_TRKEY.t, { eb: 0, title: 1, kw0: 3, kl0: 4, kw1: 6, kl1: 7, kw2: 9, kl2: 10, logo: 11, foot: 12, conf: 13 });
  // 고객의 숫자만 담는 칸과 그 숫자에 딸린 칸 — 샘플을 다른 고객의 제안서로 옮길 때 요구사항에 없는 숫자를 줄째 걷는다(숫자 · 단위 · 이름 · 아이콘)
  assert.deepEqual(M.customerFigureCells('L_TOC_UAPROF'), [3, 6, 9, 12]);
  assert.deepEqual(M.customerFigureCells('L_TOC_UAREGION'), [3, 5, 7, 9, 11, 13, 15]);
  assert.deepEqual(M.customerFigureCells('L_TOC_UAPAIN'), [14, 15, 16]);
  assert.deepEqual(M.customerFigureCells('L_TOC_TRKEY'), []); assert.deepEqual(M.customerFigureCells('L_VS_SPACE'), []); assert.equal(M.customerFigureRows('L_VS_SPACE'), null);
  const profRows = M.customerFigureRows('L_TOC_UAPROF');
  assert.equal(profRows.need, 2); assert.deepEqual(profRows.rows[0], { value: 3, text: [4, 2], img: [1], core: true }); assert.equal(profRows.rows.length, 4); // 값 3 · 단위 4 · 이름 2 · 아이콘 1
  const regionRows = M.customerFigureRows('L_TOC_UAREGION');
  assert.equal(regionRows.need, 2); assert.deepEqual(regionRows.rows[0], { value: 3, text: [2], img: [], core: true });   // 권역 수 3 · 권역 이름 2
  assert.deepEqual(regionRows.rows.at(-1), { value: 15, text: [16, 14], img: [], core: false });                           // 합계 15 · 단위 16 · 이름 14 — 합계만으로는 지도가 서지 않는다
  assert.equal(M.customerFigureRows('L_TOC_UAPAIN').need, 0);                                                              // 과제 장은 숫자가 없어도 선다
  // 흐름 셋 — 이름 · 장 순서. 셋의 장은 모두 MI 장이고, 셋 id 로도 장 목록으로도 조립한다
  assert.deepEqual(M.UA_SETS.map((s) => s.id), ['site', 'spread', 'one', 'rival', 'brief', 'trend']);
  for (const s of M.UA_SETS) { assert.ok(s.name && s.when && s.kinds.length, s.id); for (const k of s.kinds) assert.ok(M.UA_KINDS[k], s.id + ' ' + k); assert.deepEqual(M.uaKinds(s.id), s.kinds); }
  assert.deepEqual(M.uaKinds(['pain', 'key']), ['pain', 'key']); assert.equal(M.uaKinds('nope'), null); assert.equal(M.uaKinds(undefined), null);
  assert.equal(M.composeSample({ tid: 'pain', vid: 'fb_cafe', cust: 'T 고객', ua: 'nope', V: {} }), null, '없는 흐름 셋');
  // 고객 자료(샘플 시나리오) — 여러 사업장 셋: 현황 지표 → 사업장 지역 분석 → 과제, 값은 그대로(사업장이 없는 권역은 이름도 비운다)
  const made = M.composeSample({ tid: 'pain', vid: 'fb_cafe', cust: 'T 고객', ua: 'site', V: {
    prof: ['T 고객, 전국 30곳을 운영합니다', [['전국 매장', '곳', 'store', '30'], ['직영', '곳', 'home', '10'], ['가맹', '곳', 'users', '20'], ['메뉴 변경', '회', 'calendar', '6']]],
    region: { title: 'T 고객 매장은 수도권에 몰려 있습니다', label: '전국 매장', total: 30, unit: '곳', regions: [18, null, 4, 8, '', 0], insights: [['수도권이 60%입니다', '시범은 수도권에서 시작합니다'], ['영남이 그다음입니다', '2차로 넓힙니다']] },
    pains: [['과제 하나', '설명 하나', M.tocContent().v.fb_cafe.sp[0].ph, '9일'], ['과제 둘', '설명 둘', M.tocContent().v.fb_cafe.sp[1].ph, '12%'], ['과제 셋', '설명 셋', M.tocContent().v.fb_cafe.sp[2].ph, '3억 원']] } });
  const ua = made.flow.find((g) => g.toc === 'ua');
  assert.deepEqual(ua.slides.slice(1).map((x) => x.f), ['L_TOC_UAPROF', 'L_TOC_UAREGION', 'L_TOC_UAPAIN']);
  const at = (f) => made.fills.find((o) => o.f === f);
  const R = M.TOC_SLOTS.L_TOC_UAREGION.t; const reg = at('L_TOC_UAREGION');
  assert.deepEqual(['title', 'tl', 'tv', 'tu', 'it0', 'il0', 'it1', 'il1'].map((k) => reg.t[R[k]]), ['T 고객 매장은 수도권에 몰려 있습니다', '전국 매장', '30', '곳', '수도권이 60%입니다', '시범은 수도권에서 시작합니다', '영남이 그다음입니다', '2차로 넓힙니다']);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((i) => [reg.t[R['rn' + i]], reg.t[R['rv' + i]]]), [['수도권', '18곳'], ['', ''], ['충청', '4곳'], ['영남', '8곳'], ['', ''], ['제주', '0곳']]);
  const P = M.TOC_SLOTS.L_TOC_UAPAIN.t; const pain = at('L_TOC_UAPAIN');
  assert.deepEqual([0, 1, 2].map((i) => [pain.t[P['pv' + i]], pain.t[P['pt' + i]]]), [['9일', '과제 하나'], ['12%', '과제 둘'], ['3억 원', '과제 셋']]);
  const F = M.TOC_SLOTS.L_TOC_UAPROF.t; const prof = at('L_TOC_UAPROF');
  assert.deepEqual(['title', 'lb0', 'vl0', 'un0', 'lb3', 'vl3', 'un3'].map((k) => prof.t[F[k]]), ['T 고객, 전국 30곳을 운영합니다', '전국 매장', '30', '곳', '메뉴 변경', '6', '회']);
  assert.ok(made.flow.every((g) => g.deck || LIST_PARTS.includes(g.toc)), '단계마다 관리자 파트 키');
});
