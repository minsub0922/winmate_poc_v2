// 가치 제안 (VP) 네 장(2026-12-14 에 다시 그린 장) — 레이아웃의 칸 · 칸 모드 · 표준 덱과 샘플의 채움 · 화면용 연출 컷 표.
//   node --test app/tests/vp-people.mjs   (브라우저 · 서버 · 모델 없음)
// 사용자 지시: 첫 장은 열 이름 없이 · 상세 장은 [세부 제안 + 제품 · 솔루션 이미지] | BEFORE(흑백 · 연한 글) → AFTER(컬러), 배경 없는 실사 사람(2026-12-10) ·
//   "before / after 가 단순히 표정만 바뀌는게 아니라 각 워딩에 맞는 상황 연출이 중요해. 표정은 중요하지않아!!!"(2026-12-14) ·
//   "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼. 하나의 에셋으로만 표현하게해. 그리고 업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐."(2026-12-28)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const T = path.join(root, 'app/web/src/domain/templates');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const { VSTD_HTML, VSTD_META } = await import(path.join(T, 'vertical_std_layouts.js'));
const V = await import(path.join(T, 'vp_people.js'));
const MODES = read('app/web/src/domain/templates/slot_modes.json').layouts;
const STD = read('app/web/src/domain/templates/standard_vertical_scenarios.json');
const SAMPLES = read('app/web/src/domain/templates/sample_scenarios.json');
const CORES = ['L_VS_CORE_1', 'L_VS_CORE_2', 'L_VS_CORE_3'];
const ids = (html, attr) => [...html.matchAll(new RegExp(`data-${attr}="(\\d+)"`, 'g'))].map((m) => Number(m[1])).sort((a, b) => a - b);
const slot = (html, i) => new RegExp(`<div[^>]*\\bdata-img="${i}"[^>]*>`).exec(html)[0];

test('첫 장 — 열 이름 줄이 없다: 글 칸 3 · 4 · 5 는 번호만 남고 나머지 칸 번호는 그대로', () => {
  const html = VSTD_HTML.L_VS_NEEDS;
  assert.deepEqual(ids(html, 'tb'), [0, 1, 2, ...Array.from({ length: 24 }, (_, i) => i + 6)]);
  assert.deepEqual(ids(html, 'img'), [0, 1, 2]);
  assert.ok(!html.includes('>고객 니즈<'));   // 열 이름 줄(고객 니즈 · AI 업종 · 핵심 제안)이 없다 — '핵심 제안'은 제안 카드의 예시 글로만 남는다
  assert.equal((html.match(/>핵심 제안</g) || []).length, 3);
  assert.equal(VSTD_META.find((m) => m.f === 'L_VS_NEEDS').nT, 30);   // 칸 번호의 끝은 그대로(저장된 제안서 · 자동 구성이 번호로 읽는다)
  assert.deepEqual(MODES.L_VS_NEEDS, { section: [0], fixed: [6, 13, 20], img: { product: [0, 1, 2] }, lock: 'ai' });
});

test('상세 장 — 줄 번호 · 단계 2 칸이 없고, 전 · 후 인물 칸 넷이 제품 이미지 뒤에 붙는다', () => {
  for (const f of CORES) {
    const html = VSTD_HTML[f];
    assert.deepEqual(ids(html, 'tb'), [0, 1, 2, 4, 5, 6, 7, 9, 11, 12, 13, 14, 16, 17, 18, 19], f);
    assert.deepEqual(ids(html, 'img'), [0, 1, 2, 3, 4, 5], f);
    assert.ok(html.includes('>BEFORE<') && html.includes('>AFTER<'), f);
    for (const [i, at] of Object.entries(V.VP_CORE_SLOTS)) {
      const tag = slot(html, i);
      assert.match(tag, /data-slot="Person"/, f + i); assert.match(tag, /data-kind="person"/); assert.match(tag, /data-body="upper"/);
      assert.match(tag, new RegExp(`data-phase="${at.phase === 'B' ? 'before' : 'after'}"`), f + i);
      assert.match(tag, new RegExp(`data-of="${at.text}"`), f + i);
      // 도입 전은 흑백 · 연하게, 도입 후는 그대로
      assert.equal(/filter: grayscale\(1\); opacity: \.76;/.test(tag), at.phase === 'B', f + i);
      // 인물 칸은 글 칸(BEFORE 640–768 · AFTER 960–1088) 밖에서 시작한다 — 넓은 그림이 글을 가리지 않게
      const left = Number(/left: (\d+)px/.exec(tag)[1]);
      assert.ok(left >= (at.phase === 'B' ? 768 : 1088), `${f} ${i} left ${left}`);
      // 인물 칸은 카드의 오른쪽 아래 모서리에 붙는다 — 그림이 모서리까지 닿아도 카드의 둥근 모서리(16px)가 각지지 않게
      assert.match(tag, /border-bottom-right-radius: 16px;/, f + i);
    }
    for (const i of [0, 1]) assert.match(slot(html, i), /data-slot="Photo"[^>]*data-kind="cut"/, f + i);
    assert.deepEqual(MODES[f], { section: [0], fixed: [2], product: [5, 12], img: { product: [0, 1], person: [2, 3, 4, 5] }, lock: 'ai' });
    const meta = VSTD_META.find((m) => m.f === f);
    assert.equal(meta.nT, 20); assert.equal(meta.nI, 6);
  }
});

test('그림 주소에 표의 판을 붙인다 — 이름이 같은 채 내용이 바뀐 그림을 브라우저가 예전 것으로 보여 주지 않게', async () => {
  // 사용자(2026-12-14): "admin vp 파트 쪽이 안바뀐것같은데?" — 문장은 새것인데 그림은 브라우저에 남은 예전 것이면 문장과 그림이 다시 어긋나 보인다
  const doc = read('app/web/src/domain/templates/vp_people.json'); const full = read('app/data/vp_people.json');
  assert.match(doc.rev, /^[0-9a-f]{8}$/); assert.equal(full.rev, doc.rev);
  const p = V.vpPeople()[0]; const fresh = V.vpFresh(p.src);
  assert.equal(fresh, p.src + '?v=' + doc.rev); assert.equal(V.vpPersonOf(fresh).id, p.id);
  assert.equal(V.vpFresh(fresh), fresh);                                       // 두 번 붙이지 않는다
  assert.equal(V.vpFresh('/assets/vp/people/upper/dv-doctor-m.webp'), '/assets/vp/people/upper/dv-doctor-m.webp?v=' + doc.rev);   // 표에서 뺀 예전 컷도 같은 폴더
  for (const other of ['img/bs/p-qm55c.png', '/assets/mi/people/upper/barista.webp', 'u:abc', '', null]) assert.equal(V.vpFresh(other), other || '');
  const { resolveImg } = await import(path.join(root, 'app/web/src/repositories/proposals.js')).catch(() => ({}));
  if (resolveImg) assert.equal(resolveImg(p.src), fresh);                      // 장표가 그리는 길
  const crypto = await import('node:crypto'); const h = crypto.createHash('sha1');
  for (const q of [...full.people].sort((a, b) => (a.id < b.id ? -1 : 1))) { h.update(q.id); h.update(fs.readFileSync(path.join(root, 'app/web/public', q.src))); }
  assert.equal(h.digest('hex').slice(0, 8), doc.rev, '그림이 바뀌면 판도 바뀐다');
});

test('화면용 연출 컷 표 — 한 사람 또는 함께 있는 두 사람, 컷마다 그림 파일 · 상황 이름 · 업종. 고르기 규칙과 본보기 문장은 싣지 않는다', () => {
  const doc = read('app/web/src/domain/templates/vp_people.json');
  assert.ok(doc.people.length >= 380, String(doc.people.length)); for (const k of ['corpus', 'never', 'rules', 'items']) assert.ok(!(k in doc), k);
  assert.ok(!doc.people.some(([id]) => /^(sc|dv|st|sp|n)-/.test(id)));   // 예전의 나란히 붙인 장면 · 얼굴을 옮긴 역할 · 물건을 세운 장면은 없다
  const verticals = new Set(V.VP_VERTICALS.map(([id]) => id)); assert.equal(verticals.size, 44);
  for (const p of V.vpPeople()) {
    assert.ok(fs.existsSync(path.join(root, 'app/web/public', p.src)), p.id);
    assert.ok(p.stage.length && p.stage.every((k) => V.VP_STAGES[k]), p.id);
    assert.ok((!p.vs || (p.vs.size && [...p.vs].every((v) => verticals.has(v)))) && (!p.home || p.home.size), p.id);
    assert.equal(V.vpPersonOf(p.src + '?v=1').id, p.id);
  }
  assert.equal(V.vpPersonOf('/assets/mi/people/upper/barista.webp'), null);
  assert.ok(V.isVpPersonSlot({ kind: 'person', phase: 'before' }) && !V.isVpPersonSlot({ kind: 'person', phase: '' }) && !V.isVpPersonSlot({ kind: 'photo', phase: 'after' }));
  assert.ok(V.searchVpPeople(V.vpPeople(), '태블릿').length >= 30);
  assert.ok(V.searchVpPeople(V.vpPeople(), '', { stage: 'luggage' }).length >= 5 && V.searchVpPeople(V.vpPeople(), '', { stage: 'luggage' }).every((p) => p.stage.includes('luggage')));
  assert.equal(V.searchVpPeople(V.vpPeople(), '없는말없는말').length, 0);
  // 업종으로 거르면 그 업종에 세울 수 있는 차림만 — 전투복은 군 시설에만, 간호복은 병원에, 가운은 호텔에
  const inside = (v) => new Set(V.searchVpPeople(V.vpPeople(), '', { vertical: v }).map((p) => p.pose + '|' + p.id));
  for (const v of verticals) assert.ok(inside(v).size >= 70, v + ' ' + inside(v).size);
  assert.ok([...inside('mi_military')].some((k) => k.includes('-mil')) && ![...inside('of_hq')].some((k) => k.includes('-mil')));
  assert.ok([...inside('md_hospital')].some((k) => k.startsWith('ns|')) && ![...inside('fb_cafe')].some((k) => k.startsWith('ns|')));
  assert.equal(V.vpNeedQuote('L_VS_CORE_2', { 14: '붐빌 때도 빠르게 주문하고 싶어요.' }), '“붐빌 때도 빠르게 주문하고 싶어요.”');
  assert.equal(V.vpNeedQuote('L_VS_CORE_2', { 14: '“이미 따옴표가 있는 글”' }), '“이미 따옴표가 있는 글”');
  assert.equal(V.vpNeedQuote('L_VS_NEEDS', { 7: 'x' }), '');
});

test('업종 × 제품/솔루션 사례 — 모든 업종에 넉넉하고, 문장과 컷은 표에 있으며, 전과 후는 다른 사람이다', () => {
  const cases = read('app/web/src/domain/templates/vp_cases.json'); const full = read('app/data/vp_people.json');
  const by = Object.fromEntries(full.people.map((p) => [p.id, p])); const byId = Object.fromEntries(V.vpPeople().map((p) => [p.id, p]));
  assert.equal(cases.rev, full.rev); assert.ok(cases.rows.length >= 1900, String(cases.rows.length));
  const n = {};
  for (const [v, item, , , before, b, after, a] of cases.rows) {
    n[v] = (n[v] || 0) + 1;
    assert.ok(cases.items[item] && before && after && before !== after, v + item);
    assert.ok(by[b] && by[a] && V.vpFits(byId[b], v) && V.vpFits(byId[a], v), `${v} ${b} ${a}`);
    assert.ok(!by[b].mems.some((m) => by[a].mems.some((x) => x.root === m.root)), `${v} ${item}: 전 · 후가 같은 사람`);
    assert.ok(!/ {2}/.test(before + after) && before.length <= 27 && after.length <= 27, `${v} ${before} / ${after}`);   // 카드 세 줄 안
  }
  assert.equal(Object.keys(n).length, 44); assert.ok(Math.min(...Object.values(n)) >= 12, JSON.stringify(n));
  // 표준 덱 264줄도 사례다(차례 표시가 있는 줄)
  assert.equal(cases.rows.filter((r) => r[8]).length, 264);
});

test('표준 덱 44종 · 샘플 — 상세 장: 요구사항 인용 = 니즈 장의 그 열 목소리 · 사람은 연출 컷이거나 일부러 빈 칸 · 한 벌에 같은 그림은 한 번', () => {
  let decks = 0, people = 0, blank = 0;
  const body = Object.fromEntries(read('app/data/vp_people.json').people.map((p) => [p.id, p.mems.map((m) => m.root)]));
  for (const [sid, fills] of Object.entries({ ...STD.fills, ...SAMPLES.fills })) {
    const needs = fills.find((x) => x.f === 'L_VS_NEEDS');
    const cores = fills.filter((x) => V.VP_CORE.test(x.f));
    if (!cores.length) continue;
    decks += 1;
    if (needs) assert.ok(!V.VP_DEAD.needs.some((k) => k in needs.t), sid + ' 니즈 장의 예전 칸');
    const seen = [];
    for (const x of cores) {
      assert.ok(!V.VP_DEAD.core.some((k) => k in x.t), `${sid} ${x.f} 예전 칸`);
      if (needs) assert.equal(x.t['2'], V.vpNeedQuote(x.f, needs.t), `${sid} ${x.f} 요구사항 인용`);
      for (const [i, at] of Object.entries(V.VP_CORE_SLOTS)) {
        const im = x.img[i]; assert.ok(im, `${sid} ${x.f} 그림 칸 ${i}`);
        assert.ok(String(x.t[at.text] || '').trim(), `${sid} ${x.f} 문장 ${at.text}`);
        if (im.src) { const p = V.vpPersonOf(im.src); assert.ok(p, `${sid} ${x.f} ${i}: 연출 컷이 아니다 ${im.src}`); assert.equal(im.fit, 'contain'); seen.push(p.id); people += 1; }
        else { assert.deepEqual(im, V.vpEmpty(), `${sid} ${x.f} ${i}`); blank += 1; }
      }
      // 같은 줄의 전과 후는 서로 다른 그림
      for (const [b, a] of [['2', '3'], ['4', '5']]) if (x.img[b].src && x.img[a].src) assert.notEqual(x.img[b].src, x.img[a].src, `${sid} ${x.f}`);
    }
    assert.equal(new Set(seen).size, seen.length, sid + ': 같은 연출 컷이 두 번');
    const bodies = seen.flatMap((id) => body[id]); assert.equal(new Set(bodies).size, bodies.length, sid + ': 같은 사람이 두 번(옷만 다른 같은 사람)');
  }
  assert.ok(decks >= 44 + 19, 'decks ' + decks);
  assert.ok(people > 700, `people ${people}`);
  assert.equal(blank, 0, '맞는 연출이 없어 비운 자리는 없다(2026-12-14 저녁 — 줄마다 손으로 골랐다)');
});
