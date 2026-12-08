// 크로스 버티컬(CV) — 사용자 지시 2026-12-08:
//   "크로스 버티컬 요구사항을 위한 template … 요구사항을 기반으로 추출되는 업종이 하나 이상인 경우야. 이는 매우 보수적으로 접근해야해. 비슷한거 여러개는 안돼.
//    복합단지 라던지 백화점,병원,호텔 이런 업종이 한번에 있는 경우야. 이에 대해서는 먼저 기본 제안만 제공 … admin 에 제품 제안(CV) 파트 … 색상,아이콘은 제품 제안과 같고
//    … 버티컬 조감도(건물 여러 채를 하나의 조감도로 · 우측에 버티컬 별 공간 리스트업) → 버티컬별 제안(왼쪽 건물 투시도 · 우측 공간별 제품 + 공간별 key message)."
// 규칙(cross_vertical.js) · 조립(toc_templates.js) · 그림 표(vertical_cv.json) · 조감도 자리 계산(cross_bird.js)을 화면 없이 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TPL = path.join(ROOT, 'app/web/src/domain/templates');
const X = await import(path.join(TPL, 'cross_vertical.js'));
const B = await import(path.join(TPL, 'cross_bird.js'));
const M = await import(path.join(TPL, 'toc_templates.js'));
const { FILLS } = await import(path.join(TPL, 'scenario_fills.js'));
const { TOC_SLOTS, TOC_HTML } = await import(path.join(TPL, 'toc_layouts.js'));
const META = JSON.parse(fs.readFileSync(path.join(TPL, 'vertical_cv.json'), 'utf8'));
M.useTocContent(JSON.parse(fs.readFileSync(path.join(TPL, 'toc_content.json'), 'utf8')));
const VERTS = M.tocVerticals();
const ASSETS = path.join(ROOT, 'app/web/public/assets/vertical-cv');

test('조합 키 — 버티컬 id 를 - 로 이은 글 · 대표 버티컬이 첫째 · 버티컬 하나는 조합이 아니다', () => {
  assert.equal(X.crossKey(['rt_mall', 'ht_large', 'md_tertiary']), 'rt_mall-ht_large-md_tertiary');
  assert.deepEqual(X.parseCross('rt_mall-ht_large-md_tertiary'), ['rt_mall', 'ht_large', 'md_tertiary']);
  assert.equal(X.parseCross('rt_mall'), null); assert.equal(X.parseCross(''), null); assert.equal(X.parseCross(null), null);
  assert.equal(X.leadVertical('rt_mall-ht_large'), 'rt_mall'); assert.equal(X.leadVertical('fb_qsr'), 'fb_qsr');
  assert.equal(X.crossKey(['a', 'a', 'b', 'c', 'd', 'e']), 'a-b-c-d', '겹치는 것은 한 번 · 넷까지');
  for (const v of VERTS) assert.ok(!v.id.includes(X.CROSS_SEP), v.id + ' — 버티컬 id 에는 - 가 없다');
});

test('비슷한 업종 묶음 — 모든 업종 묶음이 한 묶음에 든다 · 관리자 시장 분석(MI) 묶음과 같되 외식은 매장 묶음', async () => {
  const groups = [...new Set(VERTS.map((v) => v.g))];
  for (const g of groups) assert.ok(X.crossCluster(g), g + ' 묶음');
  const all = X.CROSS_CLUSTERS.flatMap((c) => c.groups);
  assert.equal(new Set(all).size, all.length, '한 업종 묶음은 한 곳에만');
  // 관리자 MI 묶음(admin/web/src/ua-sectors.js MI_CLUSTERS)과 견준다 — 같은 MI 묶음의 버티컬은 여기서도 같은 묶음, 외식(FB)만 매장(RT) 묶음에 합쳤다
  const { MI_CLUSTERS } = await import(path.join(ROOT, 'admin/web/src/ua-sectors.js'));
  const of = (vid) => X.crossCluster(VERTS.find((v) => v.id === vid).g).id;
  for (const c of MI_CLUSTERS) assert.equal(new Set(c.verticals.map(of)).size, 1, c.name + ' — 한 묶음');
  const mi = (id) => MI_CLUSTERS.find((c) => c.id === id).verticals[0];
  assert.equal(of(mi('FB')), of(mi('RT')), '카페 · 식당과 매장은 비슷한 업종');
  assert.equal(new Set(MI_CLUSTERS.filter((c) => c.id !== 'FB').map((c) => of(c.verticals[0]))).size, MI_CLUSTERS.length - 1, '그 밖의 MI 묶음은 서로 다른 업종');
  assert.equal(of('md_hospital'), of('md_tertiary'), '중소 병원 · 종합병원'); assert.notEqual(of('ed_k12'), of('of_hq'), '학교와 오피스는 다르다');
});

const C = (vertical, evidence) => ({ vertical, evidence });
const REQ = '판교 복합단지 신축 건으로, 백화점과 5성급 호텔, 종합병원을 한 단지에 함께 짓습니다. 세 시설의 디스플레이와 공조를 일괄 제안해 주세요.';

test('보수적 판정 — 서로 다른 업종의 시설이 원문에 그대로 있을 때만 크로스 버티컬', () => {
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점'), C('ht_large', '5성급 호텔'), C('md_tertiary', '종합병원')], REQ, VERTS), ['rt_mall', 'ht_large', 'md_tertiary']);
  // 원문에 없는 근거 — 모델이 지어낸 구절은 버린다
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점'), C('of_hq', '오피스 타워')], REQ, VERTS), [], '오피스는 원문에 없다 → 하나만 남아 크로스 버티컬이 아니다');
  // 근거 구절에 그 업종의 시설 이름이 없다
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점'), C('ht_large', '한 단지에 함께')], REQ, VERTS), []);
  // 비슷한 업종은 하나 — 병원 둘 · 매장 둘
  assert.deepEqual(X.verifyCross([C('md_tertiary', '종합병원'), C('md_hospital', '종합병원을')], REQ, VERTS), [], '병원 + 병원');
  const shops = '상가 1층에 카페와 편의점, 미용실을 넣습니다. 쇼핑몰 안 매장마다 사이니지를 답니다.';
  assert.deepEqual(X.verifyCross([C('fb_cafe', '카페'), C('rt_small', '편의점'), C('sv_beauty', '미용실'), C('rt_mall', '쇼핑몰')], shops, VERTS), [], '카페 · 편의점 · 미용실 · 쇼핑몰 = 한 업종');
  // 같은 구절을 두 업종의 근거로 쓰지 못한다
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점'), C('ht_large', '백화점')], REQ, VERTS), []);
  // 목록에 없는 id · 빈 근거 · 모양이 다른 답
  assert.deepEqual(X.verifyCross([C('nope', '백화점'), C('ht_large', '')], REQ, VERTS), []);
  for (const bad of [null, undefined, 'x', {}, [null, 1, 'a']]) assert.deepEqual(X.verifyCross(bad, REQ, VERTS), []);
  // 넷까지
  const five = '백화점, 호텔, 병원, 오피스, 아파트, 학교를 한 지구에 개발합니다.';
  const got = X.verifyCross([C('rt_mall', '백화점'), C('ht_large', '호텔'), C('md_tertiary', '병원'), C('of_hq', '오피스'), C('rs_apt', '아파트'), C('ed_k12', '학교')], five, VERTS);
  assert.equal(got.length, X.CROSS.max); assert.deepEqual(got, ['rt_mall', 'ht_large', 'md_tertiary', 'of_hq']);
  // 공백만 다른 근거는 받아들인다(원문 그대로의 기준은 글자) — 줄바꿈 · 겹친 공백
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점과  5성급'), C('ht_large', '5성급\n호텔')], REQ, VERTS), ['rt_mall', 'ht_large']);
  // 글자가 다르면(원문에 없는 표현) 버린다
  assert.deepEqual(X.verifyCross([C('rt_mall', '백화점'), C('ht_large', '오성급 호텔')], REQ, VERTS), []);
});

test('부속 시설은 따로 세지 않는다 — 병원 내 편의점 · 호텔 안 피트니스센터 · 사옥 지하 상가', () => {
  const a = '종합병원 신관 로비와 병동에 사이니지를 설치합니다. 병원 내 상업시설에도 메뉴보드를 답니다.';
  assert.deepEqual(X.verifyCross([C('md_tertiary', '종합병원'), C('rt_mall', '상업시설')], a, VERTS), [], '병원 내 상업시설');
  assert.equal(X.mayBeCross(a), false, '모델에게 묻지도 않는다');
  const b = '호텔 리노베이션입니다. 호텔 안의 피트니스센터와 연회장에 공조와 디스플레이를 교체합니다.';
  assert.equal(X.mayBeCross(b), false);
  assert.deepEqual(X.verifyCross([C('ht_large', '호텔 리노베이션'), C('sf_fitness', '피트니스센터')], b, VERTS), []);
  // 같은 낱말이 부속이 아닌 자리에도 있으면 센다
  const c = '호텔 안의 피트니스센터는 제외하고, 별동으로 짓는 스포츠센터와 호텔 본관을 제안해 주세요.';
  assert.deepEqual(X.verifyCross([C('ht_large', '호텔 본관'), C('sf_fitness', '별동으로 짓는 스포츠센터')], c, VERTS), ['ht_large', 'sf_fitness']);
});

test('모델에게 물을 만한가 — 원문에 서로 다른 묶음의 시설 이름이 둘 이상일 때만', () => {
  assert.equal(X.mayBeCross(REQ), true);
  assert.deepEqual(X.crossHints(REQ).map((h) => h.cluster), ['ST', 'HT', 'MD']);
  for (const one of ['전국 120개 카페 매장의 메뉴보드를 교체합니다.', '중소 병원과 종합병원 로비에 사이니지를 설치합니다.', '본사 사옥 로비와 회의실 디스플레이 교체', '호텔 객실 TV 300대 교체, 로비 사이니지', '']) {
    assert.equal(X.mayBeCross(one), false, one);
  }
  // 어느 시설에나 있는 말(매장 · 로비 · 현장 · 케어)은 시설 이름이 아니다
  assert.equal(X.mayBeCross('매장 로비와 현장 케어 공간에 디스플레이를 놓습니다.'), false);
});

test('그림 표 — 버티컬 44곳 모두: 건물 외관 · 층별 투시도 · 장(그림마다 그 층들에 그려진 공간 전부 — 6곳까지)', () => {
  assert.equal(Object.keys(META.v).length, 44); assert.equal(META.rows, X.CROSS.rows);
  const C0 = M.tocContent();
  for (const v of VERTS) {
    const m = META.v[v.id]; assert.ok(m, v.id);
    const n = C0.v[v.id].sp.length; const all = Array.from({ length: n }, (_, i) => i + 1);
    assert.deepEqual([...new Set(m.floors.flatMap((f) => f.spaces))].sort((a, b) => a - b), all, v.id + ' — 모든 공간이 건물의 층에');
    // 장 — 아래층부터 이어진 층 묶음. 장의 공간 = 그 그림(그 층들)에 그려진 공간 전부: 그림에 그려진 방은 모두 그 장에 소개된다(3차 지시)
    assert.deepEqual(m.sheets.flatMap((x) => x.floors), m.floors.map((_, i) => i), v.id + ' 층을 빠짐없이 · 겹침 없이 차례대로');
    for (const x of m.sheets) {
      assert.deepEqual(x.spaces, [...new Set(x.floors.flatMap((i) => m.floors[i].spaces))].sort((a, b) => a - b), `${v.id} ${x.pic} — 그림에 그려진 공간 전부`);
      assert.ok(x.spaces.length >= 2 && x.spaces.length <= X.CROSS.rows, `${v.id} 한 장 ${x.spaces.length}곳`);
      assert.deepEqual(webpSize(path.join(ASSETS, `${v.id}.${x.pic}.webp`)), { w: x.w, h: x.h }, `${v.id}.${x.pic} 그림 크기`);
    }
    assert.deepEqual([...new Set(m.sheets.flatMap((x) => x.spaces))].sort((a, b) => a - b), all, v.id + ' 모든 공간이 어느 장에');
    assert.equal(m.sheets.length === 1, n <= X.CROSS.rows, v.id + ' 공간이 6곳 이하면 건물 전체 한 장');
    assert.deepEqual(m.sheets.map((x) => x.pic), m.sheets.length === 1 ? ['cut'] : m.sheets.map((_, i) => 'cut' + (i + 1)));
    assert.deepEqual(webpSize(path.join(ASSETS, `${v.id}.cut.webp`)), m.cut, v.id + ' 건물 전체 투시도 크기');
    assert.ok(m.ext.w > 300 && m.ext.h > 300 && m.ext.ax > 0 && m.ext.ax < m.ext.w && m.ext.ay > 0 && m.ext.ay <= m.ext.h, v.id + ' 외관 기준점');
    for (const f of ['ext', 'cut']) assert.ok(fs.statSync(path.join(ASSETS, `${v.id}.${f}.webp`)).size > 8000, `${v.id}.${f}.webp`);
    for (let k = m.sheets.length > 1 ? m.sheets.length + 1 : 1; k <= 4; k++) assert.ok(!fs.existsSync(path.join(ASSETS, `${v.id}.cut${k}.webp`)), `${v.id}.cut${k} — 쓰지 않는 묶음 그림이 없다`);
  }
  for (const s of X.CROSS_SAMPLES) {
    assert.ok(fs.statSync(path.join(ASSETS, `site-${s.id}.webp`)).size > 20000, 'site-' + s.id);
    assert.ok(s.verticals.length >= X.CROSS.min && s.verticals.length <= X.CROSS.max);
    assert.equal(new Set(s.verticals.map((id) => X.crossCluster(VERTS.find((v) => v.id === id).g).id)).size, s.verticals.length, s.id + ' — 표본도 서로 다른 업종');
  }
  assert.deepEqual(X.CROSS_SAMPLES.map((s) => s.verticals.length).sort(), [2, 3, 4], '버티컬 2 · 3 · 4곳 표본');
});

test('장 나누기 — 그림 표의 장 그대로: 건물 전체 한 장(공간 6곳까지) · 넘으면 층 묶음마다 그 층만 그린 장 · 한 장 안은 번호 순서', () => {
  const mh = META.v.md_hospital;
  assert.deepEqual(X.crossSheets('md_hospital', mh), [{ spaces: [1, 2, 3, 4, 5], picture: '/assets/vertical-cv/md_hospital.cut.webp', part: 0, w: mh.cut.w, h: mh.cut.h }]);
  const ht = X.crossSheets('ht_large', META.v.ht_large);
  assert.deepEqual(ht.map((x) => [x.part, x.picture, x.spaces]), [[1, '/assets/vertical-cv/ht_large.cut1.webp', [1, 4, 5, 6]], [2, '/assets/vertical-cv/ht_large.cut2.webp', [2, 3, 7, 8, 9, 10]]]);
  // 두 묶음의 층에 다 그려진 공간은 두 장 모두에 — 백화점 3(매장층 · 1층) · 청사 3(회의실: 민원층 · 사무층)
  const both = (vid) => { const [a, b] = X.crossSheets(vid, META.v[vid]); return a.spaces.filter((n) => b.spaces.includes(n)); };
  assert.deepEqual(both('rt_mall'), [3]); assert.deepEqual(both('pb_agency'), [3]);
  for (const [vid, m] of Object.entries(META.v)) for (const x of X.crossSheets(vid, m)) assert.deepEqual(x.spaces, [...x.spaces].sort((a, b) => a - b), vid);
  assert.deepEqual(X.crossSheets('nope', undefined), []);
  assert.equal(X.cvBirdId(3), 'L_TOC_CVBIRD_3'); assert.equal(X.cvBirdId(9), 'L_TOC_CVBIRD_4');
  assert.ok(X.isCrossSheet('L_TOC_CVPROP_T4') && X.isCrossSheet('L_TOC_CVPROP_W3') && X.isCrossSheet('L_TOC_CVBIRD_2'));
  assert.ok(!X.isCrossSheet('L_TOC_CVPROP_4') && !X.isCrossSheet('L_TOC_CVPROP_X4') && !X.isCrossSheet('L_TOC_SCN_S3') && !X.isCrossSheet('L_VS_BIRD_S3'));
});

// webp 그림의 크기(머리만 읽는다)
function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP', file);
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

test('버티컬별 제안의 구성은 그 장 그림의 모양을 따른다 — 세로형 · 정사각형 · 가로형(2차) · 버티컬 자료에 실제로 나오는 조합만(3차)', () => {
  // 문턱은 장 생성기(build/toc/layouts.py)와 같다
  const py = fs.readFileSync(path.join(ROOT, 'build/toc/layouts.py'), 'utf8');
  assert.match(py, new RegExp(`^CV_TALL, CV_WIDE = ${X.CV_SHAPE.tall}, ${X.CV_SHAPE.wide}$`, 'm'));
  const sheets = Object.entries(META.v).flatMap(([vid, v]) => X.crossSheets(vid, v).map((pg, i) => ({ vid, pg, k: pg.spaces.length, floors: v.sheets[i].floors.length, shape: X.cvShape(pg, pg.spaces.length) })));
  assert.equal(sheets.length, 52, '44곳 — 한 장 36곳 · 두 장 8곳');
  const of = (sh) => sheets.filter((x) => x.shape === sh).map((x) => x.pg.picture.split('/').pop().replace('.webp', '')).sort();
  assert.deepEqual(of('T'), ['ed_univ.cut2', 'fn_hq.cut', 'rt_mall.cut2'], '3층을 띄운 그림');
  assert.deepEqual(of('W'), ['ed_univ.cut1', 'ht_large.cut1', 'mb_studio.cut', 'md_clinic.cut', 'pb_agency.cut1', 'rs_apt.cut1', 'rs_apt.cut2', 'rt_hyper.cut1', 'rt_hyper.cut2', 'rt_mall.cut1', 'rt_small.cut', 'sv_beauty.cut', 'sv_laundry.cut'], '한 층 그림');
  for (const x of sheets) {
    assert.equal(x.floors, { T: 3, S: 2, W: 1 }[x.shape], `${x.pg.picture} ${x.shape} — 층 수`);
    assert.equal(X.cvPropId(x.k, x.shape), `L_TOC_CVPROP_${x.shape}${x.k}`, x.pg.picture + ' — 대신 쓰는 장 없이 그 조합의 장');
  }
  // 레이아웃 = 실제로 나오는 조합(쓰이지 않는 조합의 장을 두지 않는다 — 견본이 그림에 그려진 공간 전부를 싣는다)
  const combos = [...new Set(sheets.map((x) => x.shape + x.k))].sort();
  assert.deepEqual(combos, Object.entries(X.CV_PROP_SET).flatMap(([sh, ks]) => ks.map((k) => sh + k)).sort());
  const ids = combos.map((c) => 'L_TOC_CVPROP_' + c);
  assert.deepEqual(Object.keys(TOC_SLOTS).filter((f) => /^L_TOC_CVPROP_/.test(f)).sort(), [...ids].sort(), '버티컬별 제안 장 = 실제로 나오는 모양 × 공간 수(예전 L_TOC_CVPROP_<k> 는 없다)');
  // 없는 조합(버티컬 자료가 바뀌어 새로 생긴 장)은 같은 공간 수의 다른 구성 → 가까운 공간 수
  assert.equal(X.cvPropId(6, 'W'), 'L_TOC_CVPROP_S6'); assert.equal(X.cvPropId(2, 'S'), 'L_TOC_CVPROP_W2'); assert.equal(X.cvPropId(9, 'T'), 'L_TOC_CVPROP_S6');
  assert.ok(TOC_SLOTS[X.cvPropId(1, 'T')], '공간 1곳도 있는 장으로'); assert.equal(X.cvShape(undefined, 4), 'S', '크기를 모르면 정사각형');
  for (const f of ids) {
    const k = +f.slice(-1); const S = TOC_SLOTS[f];
    for (let i = 0; i < k; i++) for (const n of ['n', 's', 'm']) assert.ok(S.t[n + i] != null, `${f} ${n}${i}`);
    assert.equal(Object.keys(S.img).filter((n) => /^p\d_\d$/.test(n)).length, k * X.CROSS.tiles, f + ' 제품 컷 칸');
    // 견본에서 제품이 없는 칸은 칸째 숨겨 굽는다 — 흰 칸이 빈 자리로 남지 않게
    for (const m of TOC_HTML[f].matchAll(/<div style="([^"]*)" data-slot="Photo" data-img="(\d+)" data-kind="cut"[^>]*><img src="([^"]*)"/g)) {
      assert.equal(/visibility: hidden/.test(m[1]), /blank\.png$/.test(m[3]), `${f} 그림 칸 ${m[2]}`);
    }
  }
});

const partOf = (s, key) => { const T = M.TPL[s.toc]; let k = 0; let ti = -1; for (const g of s.flow) { if (!g.deck) ti += 1; if (!g.deck && T.tocs[ti] === key) return g.slides.map((x, j) => ({ f: x.f, role: x.role, o: FILLS[s.id][k + j] })); k += g.slides.length; } return null; };
const cell = (x, name) => x.o.t[TOC_SLOTS[x.f].t[name]];
const pic = (x, name) => (x.o.img[TOC_SLOTS[x.f].img[name]] || {}).src;

test('기본 제안 (CV) — 기본 제안의 제품 제안 자리에 제품 제안 (CV) · 조합으로 조립 · 나머지 파트는 대표 버티컬의 장', () => {
  const T = M.TPL.basiccv;
  assert.equal(T.cross, true); assert.equal(T.name, '기본 제안 (CV)');
  assert.deepEqual(T.tocs, M.TPL.basic.tocs.map((k) => (k === 'space' ? 'spacecv' : k)));
  assert.equal(M.TOCS.spacecv.type, M.TOCS.space.type, '유형(아이콘 · 색 계열)은 제품 제안과 같다'); assert.equal(M.TOCS.spacecv.cross, true);
  const key = 'rt_mall-ht_large-md_tertiary';
  const s = M.ensureTocScenario('basiccv', key);
  assert.equal(s.id, 'toc_basiccv__' + key); assert.equal(s.tocV, key);
  assert.deepEqual(s.flow.slice(1).map((g) => g.toc), T.tocs);
  assert.match(s.title, /^복합단지 · /);
  // 대표 버티컬(rt_mall)의 장 — 개요 · 가치 제안은 기본 제안 × rt_mall 과 같은 레이아웃
  const single = M.ensureTocScenario('basic', 'rt_mall');
  for (const k of ['overview', 'needs', 'case']) assert.deepEqual(partOf(s, k).map((x) => x.f), partOf(single, k).map((x) => x.f), k);
  // 버티컬 하나를 주면 표본 조합(그 버티컬이 대표인 표본, 없으면 첫 표본) — 구성 × 업종을 도는 화면 · 검사
  assert.equal(M.ensureTocScenario('basiccv', 'of_hq').id, 'toc_basiccv__of_hq-ht_mid');
  assert.equal(M.ensureTocScenario('basiccv', 'fb_qsr'), s);
  // 그 밖의 구성에 조합 키가 오면 대표 버티컬의 덱
  assert.equal(M.ensureTocScenario('basic', key), single);
  // 그림 표에 없는 버티컬이 섞이거나 하나만 남으면 조립하지 않는다
  assert.equal(M.ensureTocScenario('basiccv', 'rt_mall-nope'), null);
  // 표본 조합 목록 · 구성 상세가 고르는 '업종'
  assert.deepEqual(M.tocCrossSamples().map((x) => x.key), X.CROSS_SAMPLES.map((x) => X.crossKey(x.verticals)));
  assert.deepEqual(M.tocDeckChoices(T).map((x) => x.id), M.tocCrossSamples().map((x) => x.key));
  assert.equal(M.tocDeckChoices(T, 'md_hospital-ht_mid')[0].id, 'md_hospital-ht_mid', '이 제안서의 조합이 맨 앞');
  assert.equal(M.tocDeckChoices(M.TPL.basic).length, 44);
});

test('제품 제안 (CV) 파트 — 간지 → 버티컬 조감도(버티컬마다 공간 목록) → 버티컬별 제안(건물 투시도 · 공간마다 제품 넷 + key message)', () => {
  const C0 = M.tocContent();
  for (const smp of M.tocCrossSamples()) {
    const s = M.ensureTocScenario('basiccv', smp.key);
    const part = partOf(s, 'spacecv');
    assert.match(part[0].f, /^L_VS_DIV_R\d$/);
    const bird = part[1]; const n = smp.verticals.length;
    assert.equal(bird.f, 'L_TOC_CVBIRD_' + n);
    assert.equal(pic(bird, 'img'), `/assets/vertical-cv/site-${smp.id}.webp`);
    assert.match(cell(bird, 'eb'), /^03 · 버티컬별 제안 · 버티컬 조감도$/);
    smp.verticals.forEach((vid, j) => {
      const sp = C0.v[vid].sp;
      assert.equal(cell(bird, 'v' + j), smp.names[j]); assert.equal(cell(bird, `v${j}c`), `${sp.length}곳`);
      assert.equal(cell(bird, `v${j}s`), sp.map((x) => x.n).join(', '), vid + ' 공간 목록');
    });
    // 버티컬별 제안 — 버티컬 순서대로, 버티컬마다 층 묶음 수만큼
    const props = part.slice(2);
    assert.ok(props.every((x) => /^L_TOC_CVPROP_[STW][1-6]$/.test(x.f)));
    const want = smp.verticals.flatMap((vid, j) => X.crossSheets(vid, META.v[vid]).map((pg) => ({ vid, j, pg })));
    assert.equal(props.length, want.length, smp.key);
    props.forEach((x, i) => {
      const { vid, j, pg } = want[i]; const sp = C0.v[vid].sp;
      assert.equal(x.f, X.cvPropId(pg.spaces.length, X.cvShape(pg, pg.spaces.length)), '그림 모양 × 공간 수');
      assert.equal(Object.keys(TOC_SLOTS[x.f].t).filter((k) => /^s\d$/.test(k)).length, pg.spaces.length, '그림에 그려진 공간 전부');
      assert.equal(pic(x, 'img'), pg.picture);
      assert.equal(cell(x, 'eb'), `03 · 버티컬별 제안 · ${String(i + 1).padStart(2, '0')}`);
      assert.equal(cell(x, 'v'), `버티컬 ${j + 1} · ${smp.names[j]}`);
      assert.ok(cell(x, 'title').startsWith(smp.names[j] + ' — '));
      pg.spaces.forEach((no, r) => {
        const src = sp[no - 1];
        assert.equal(cell(x, 'n' + r), String(no), '공간 번호 = 그림의 핀 번호'); assert.equal(cell(x, 's' + r), src.n);
        assert.equal(cell(x, 'm' + r), src.ss || '', 'key message 한 줄');
        for (let k = 0; k < X.CROSS.tiles; k++) {
          const pr = (src.pr || [])[k];
          assert.equal(cell(x, `pn${r}_${k}`), pr ? pr[0] : '', `${vid} #${no} 제품 ${k + 1}`);
          assert.equal(pic(x, `p${r}_${k}`), pr ? pr[1] : '/assets/toc/icons/blank.png');
          // 제품이 없는 칸은 자리째 비운다(keep 없이 빈 그림 — 칸의 흰 바탕까지 지워진다)
          assert.equal(!!x.o.img[TOC_SLOTS[x.f].img[`p${r}_${k}`]].keep, !!pr, `${vid} #${no} 칸 ${k + 1} — 비우기`);
        }
      });
      // 제품 설명 칸은 없다 — 줄마다 번호 · 이름 · key message · 제품 이름 넷
      assert.equal(Object.keys(TOC_SLOTS[x.f].t).filter((k) => /^(n|s|m|pn)\d/.test(k)).length, pg.spaces.length * (3 + X.CROSS.tiles));
    });
    // 간지 — 버티컬 조감도 + 버티컬마다 한 줄
    const div = part[0].o; const rows = +part[0].f.slice(-1);
    assert.equal(rows, 1 + n); assert.equal(div.t[6], '버티컬 조감도');
    smp.names.forEach((nm, j) => assert.equal(div.t[6 + 3 * (j + 1)], nm));
    // 그림 칸의 그림은 모두 다르다(제품 컷 제외)
    const big = [pic(bird, 'img'), ...props.map((x) => pic(x, 'img'))];
    assert.equal(new Set(big).size, big.length, smp.key + ' 같은 건물 그림을 두 번 쓰지 않는다');
  }
});

test('실제 제안서의 파트 — 제품을 놓은 plan 으로 같은 장을 짠다(crossPartFor): 버티컬마다 그림에 그려진 공간 전부, plan 에 없는 공간은 업종 내용', () => {
  const C0 = M.tocContent();
  const plan = { name: 'A 복합단지', site: 'u:site1', verticals: [
    { vid: 'of_hq', name: '대기업 사옥', all: C0.v.of_hq.sp.map((x) => x.n), spaces: [
      { no: 5, name: '업무 공간', message: '자리마다 화면이 넓어집니다.', products: ['A', 'B', 'C', 'D', 'E', 'F'].map((x) => ({ name: '제품 ' + x, cut: 'img/' + x })) },
      { no: 1, name: '로비', message: '', products: [{ name: '스마트 사이니지 QM55C', cut: 'img/bs/p-qm55c.png' }] }] },
    { vid: 'md_hospital', name: '중소 병원', all: C0.v.md_hospital.sp.map((x) => x.n), spaces: [] }] };
  const out = M.crossPartFor('basiccv', 'of_hq-md_hospital', plan);
  const pages = [...X.crossSheets('of_hq', META.v.of_hq).map((pg) => ({ vid: 'of_hq', pg })), ...X.crossSheets('md_hospital', META.v.md_hospital).map((pg) => ({ vid: 'md_hospital', pg }))];
  assert.equal(pages.length, 3, '사옥은 층 묶음 둘 · 병원은 한 장');
  assert.deepEqual(out.map((x) => x.f), ['L_VS_DIV_R3', 'L_TOC_CVBIRD_2', ...pages.map(({ pg }) => X.cvPropId(pg.spaces.length, X.cvShape(pg, pg.spaces.length)))]);
  const T = (x, name) => x.ov.t[TOC_SLOTS[x.f].t[name]]; const I = (x, name) => x.ov.img[TOC_SLOTS[x.f].img[name]];
  const [div, bird, ...props] = out;
  assert.equal(div.ov.t[1], '03 / 07'); assert.deepEqual([div.ov.t[6], div.ov.t[9], div.ov.t[12]], ['버티컬 조감도', '대기업 사옥', '중소 병원']);
  assert.equal(I(bird, 'img').src, 'u:site1'); assert.equal(I(bird, 'img').fit, 'contain');
  const n0 = C0.v.of_hq.sp.length, n1 = C0.v.md_hospital.sp.length;
  assert.equal(T(bird, 'title'), `A 복합단지 — 버티컬 2곳 · 공간 ${n0 + n1}곳`);
  assert.deepEqual([T(bird, 'v0c'), T(bird, 'v1c')], [`${n0}곳`, `${n1}곳`]); assert.equal(T(bird, 'v1s'), C0.v.md_hospital.sp.map((x) => x.n).join(', '), '버티컬의 공간 전부');
  props.forEach((x, i) => {
    const { vid, pg } = pages[i]; const own = vid === 'of_hq' ? new Map(plan.verticals[0].spaces.map((y) => [y.no, y])) : new Map();
    assert.equal(I(x, 'img').src, pg.picture);
    pg.spaces.forEach((no, r) => {
      const mine = own.get(no); const std = C0.v[vid].sp[no - 1];
      assert.equal(T(x, 'n' + r), String(no), '그림의 핀 번호'); assert.equal(T(x, 's' + r), mine ? mine.name : std.n);
      assert.equal(T(x, 'm' + r), mine ? mine.message : std.ss || '', 'plan 의 key message — 없는 공간은 그 공간의 한 줄 장면');
      const names = (mine ? mine.products.map((y) => y.name) : (std.pr || []).map((y) => y[0]));
      const more = names.length - X.CROSS.tiles;
      assert.deepEqual([0, 1, 2, 3].map((k) => T(x, `pn${r}_${k}`)), [0, 1, 2, 3].map((k) => (names[k] ? names[k] + (more > 0 && k === 3 ? ` 외 ${more}종` : '') : '')), `${vid} #${no} 제품`);
      for (let k = 0; k < X.CROSS.tiles; k++) assert.equal(!!I(x, `p${r}_${k}`).keep, !!names[k], `${vid} #${no} 칸 ${k + 1}`);
    });
  });
  // 사옥의 고른 공간 — 로비(1)는 앞 장, 업무 공간(5)은 그 층의 장
  const row = (no) => { for (const x of props) for (let r = 0; r < 6; r++) if (T(x, 'n' + r) === String(no) && /대기업/.test(T(x, 'v'))) return { x, r }; return null; };
  assert.deepEqual([0, 1, 2, 3].map((k) => T(row(5).x, `pn${row(5).r}_${k}`)), ['제품 A', '제품 B', '제품 C', '제품 D 외 2종']);
  assert.deepEqual([T(row(1).x, 'pn' + row(1).r + '_0'), T(row(1).x, 'm' + row(1).r)], ['스마트 사이니지 QM55C', '']);
  for (const x of out) for (const v of Object.values(x.ov.t)) assert.ok(!/\[[0\s]*\]|확인 필요/.test(String(v && v.html ? v.html : v)), '자리표시가 없다: ' + v);
  // 쪽 번호가 이어진다 — 간지 다음부터
  const page = (x) => +/(\d+)$/.exec(Object.values(x.ov.t).find((v) => /^CONFIDENTIAL · \d+$/.test(String(v))))[1];
  assert.deepEqual(out.slice(1).map((x, i) => page(x) - page(out[i])), out.slice(1).map(() => 1));
  // 버티컬이 하나뿐이면(크로스 버티컬이 아니다) 만들지 않는다
  assert.equal(M.crossPartFor('basiccv', 'of_hq-md_hospital', { name: 'x', verticals: [plan.verticals[0]] }), null);
});

test('버티컬 조감도 그림 — 조합의 건물을 한 대지에: 그림 안에 모두 들어오고 · 뒤에서 앞으로 그리고 · 번호는 준 순서', () => {
  for (const vids of [['of_hq', 'ht_mid'], ['rt_mall', 'ht_large', 'md_tertiary'], ['rs_apt', 'rt_hyper', 'ed_k12', 'md_hospital'], ['sv_laundry', 'pb_transport'], ['md_clinic', 'rt_hyper', 'pb_transport', 'of_hq']]) {
    const p = B.crossBirdPlan(vids, META);
    assert.equal(p.w, B.CROSS_BIRD.w); assert.equal(p.h, B.CROSS_BIRD.h);
    assert.equal(p.items.length, vids.length);
    assert.deepEqual(p.items.map((x) => x.n).sort(), vids.map((_, i) => i + 1), '번호 = 준 순서');
    for (const it of p.items) {
      assert.equal(vids[it.n - 1], it.vid);
      assert.ok(it.x >= 0 && it.y >= 0 && it.x + it.w <= p.w + 0.5 && it.y + it.h <= p.h + 0.5, `${vids.join('+')} ${it.vid} 그림 안`);
      assert.ok(it.pin[1] - 96 * p.scale >= -1, it.vid + ' 번호 핀이 위로 잘리지 않는다');
      assert.ok(Math.abs(it.w / it.h - META.v[it.vid].ext.w / META.v[it.vid].ext.h) < 1e-6, '건물 그림의 비율 그대로');
    }
    for (const [x, y] of p.plate) assert.ok(x >= 0 && x <= p.w && y >= 0 && y <= p.h, '대지 판이 그림 안');
    const ys = p.items.map((it) => it.y + META.v[it.vid].ext.ay * p.scale); // 대지 기준점의 화면 높이 — 뒤(위)에서 앞(아래)으로
    assert.deepEqual(ys, [...ys].sort((a, b) => a - b), '뒤에서 앞으로 그린다');
    assert.equal(new Set(p.items.map((it) => (it.w / META.v[it.vid].ext.w).toFixed(6))).size, 1, '모든 건물이 같은 축척');
    assert.ok(p.scale > 0.4, vids.join('+') + ' 건물이 너무 작아지지 않는다: ' + p.scale.toFixed(2));
  }
  assert.equal(B.crossBirdPlan(['of_hq'], META), null, '버티컬 하나는 조감도가 아니다');
  assert.equal(B.crossBirdPlan(['of_hq', 'nope'], META), null);
});

test('구성 규칙 — 크로스 버티컬 파트는 크로스 버티컬 구성에만 · 한 구성에 제품 제안과 함께 서지 않는다', () => {
  for (const t of M.TOC_TEMPLATES) {
    const cv = t.tocs.filter((k) => M.TOCS[k].cross);
    assert.equal(cv.length > 0, !!t.cross, t.id);
    if (t.cross) assert.ok(!t.tocs.includes('space'), t.id + ' 제품 제안과 제품 제안 (CV)가 함께 서지 않는다');
  }
});
