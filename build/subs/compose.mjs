// 구독 장 조립 확인 — 앱의 목차 템플릿 조립기(toc_templates.js)를 그대로 돌린다.
//   node build/subs/compose.mjs [check] [--render out.json]   구독 제안서(관리자 구성 subs) × 업종 44 조립 · 칸 검사 (+ 렌더 확인용 L_SUB 장 목록)
// 구독 레지스트리(app/data/subscriptions.json) → build/toc/build_content.py(toc_content.json v.sub · subs) → 이 스크립트 순서로 돌린다.
// 샘플 버티컬 시나리오 '서비스 제안'(bs_sub_*)은 여기서 만들지 않는다 — 다른 샘플과 함께 app/scripts/build_sample_scenarios.mjs 가
//   관리자 구성으로 조립한다(원본 자료 app/data/sample_scenarios.json, 2026-12-01).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = path.join(ROOT, 'app/web/src/domain/templates');
const toc = await import(path.join(T, 'toc_templates.js'));
const { FILLS } = await import(path.join(T, 'scenario_fills.js'));
const { SUBS_META, SUBS_SLOTS } = await import(path.join(T, 'subs_layouts.js'));
const content = JSON.parse(fs.readFileSync(path.join(T, 'toc_content.json'), 'utf8'));
toc.useTocContent(content);
const mode = (process.argv[2] || 'check').startsWith('--') ? 'check' : process.argv[2] || 'check';
if (mode !== 'check') { console.error(`'${mode}' 는 없어진 방식입니다 — 구독 샘플은 node app/scripts/build_sample_scenarios.mjs 가 만듭니다.`); process.exit(2); }
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

const SUBF = new Set(SUBS_META.map((m) => m.f));
const must = { L_SUB_PKG4: ['title', 'pl', 'nm', 'ln', 'pn0', 'pn3'], L_SUB_PKG3: ['title', 'pl', 'nm', 'ln', 'pn0', 'pn2'], L_SUB_PAY3: ['title', 'pn0', 'pn2', 'pp2_2', 'tag0'], L_SUB_VALUE3: ['title'] };
const errors = []; const sheets = [];
for (const tid of ['subs']) {
  for (const vid of content.order) {
    const s = toc.ensureTocScenario(tid, vid);
    if (!s) { errors.push(`${tid}/${vid}: 조립 실패`); continue; }
    const fills = FILLS[s.id]; const slides = s.flow.flatMap((g) => g.slides);
    if (slides.length !== fills.length) errors.push(`${tid}/${vid}: 장 ${slides.length} ≠ 채움 ${fills.length}`);
    fills.forEach((o, k) => {
      if (!SUBF.has(o.f)) return;
      const slots = SUBS_SLOTS[o.f];
      for (const name of must[o.f] || []) if (o.t[slots.t[name]] == null) errors.push(`${tid}/${vid} ${o.f}: 칸 '${name}' 비어 있음`);
      for (const [i, im] of Object.entries(o.img || {})) if (!im || !im.src) errors.push(`${tid}/${vid} ${o.f}: 사진 칸 ${i} 비어 있음`);
      sheets.push({ name: `${tid}__${vid}__${String(k + 1).padStart(2, '0')}_${o.f}`, f: o.f, module: 'app/web/src/domain/templates/subs_layouts.js', o });
    });
    const used = new Set(fills.map((o) => o.f));
    // 구독 제안서 — 구독은 서비스 제안 파트의 한 갈래(고민 · 효과 · 비교 · 제품 묶음 · 케어 1 · 케어 2 · 구독 조건 · 결제)
    const core = ['L_SUB_PAIN', 'L_SUB_VALUE3', 'L_SUB_COMPARE', 'L_SUB_CARE4', 'L_SUB_BLUEPASS', 'L_SUB_TERMS', 'L_SUB_PAY3'];
    const miss = core.filter((f) => !used.has(f));
    if (miss.length || ![...used].some((f) => /^L_SUB_PKG[34]$/.test(f))) errors.push(`${tid}/${vid}: 구독 핵심 장 빠짐 ${miss.join(', ')}`);
  }
}

if (mode === 'check') {
  const by = {}; for (const x of sheets) by[x.f] = (by[x.f] || 0) + 1;
  console.log(JSON.stringify({ decks: content.order.length, subSheets: sheets.length, byLayout: by, errors: errors.length }));
  for (const e of errors.slice(0, 20)) console.log('  ! ' + e);
  const out = arg('--render');
  if (out) {  // 업종마다 대표 하나씩만(패키지 장 · 납부안 장 · 가치 장) — 렌더 확인용
    const pick = sheets.filter((x) => /PKG|PAY3|VALUE3|PAIN|TERMS|FLOW/.test(x.f) && x.name.startsWith('subs__'));
    fs.writeFileSync(out, JSON.stringify(pick));
    console.log('render list', pick.length, '→', out);
  }
  process.exit(errors.length ? 1 : 0);
}
