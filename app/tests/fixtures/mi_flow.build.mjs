// app/tests/fixtures/mi_flow.json 을 다시 만든다 — 시장 분석 (MI) 장을 고친 뒤(build/toc/mi.py · mi_spec.py · mi_content.json).
//   1) 구성기 라이브러리를 새로 만든다:  node app/scripts/export_agent_data.mjs
//        WM_COMPOSER_DATA=$PWD/app/data/runtime/composer app/.venv/bin/python -B -c "import sys; sys.path.insert(0, 'poc/test/scenario_composer'); from composer import library; library.ensure()"
//   2) node app/tests/fixtures/mi_flow.build.mjs [라이브러리 폴더 — 기본 app/data/runtime/composer]
// 담는 것: 구성기 라이브러리의 MI 레이아웃 · 칸 이름(toc_slots) · 사례 다섯(CASES — 그 고객에게서 나온 결과 숫자가 있는 넷 + 제품 사양 숫자만 있는 하나) ·
//          앱이 보내는 업종 견본(tocUaSheets — 카페 · 호텔).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const OUT = path.join(root, 'app/tests/fixtures/mi_flow.json');
const libDir = process.argv[2] || path.join(root, 'app/data/runtime/composer');
const lib = JSON.parse(fs.readFileSync(path.join(libDir, 'library.json'), 'utf8'));
const prev = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const { build } = createRequire(root + 'app/web/package.json')('esbuild');
const built = await build({ stdin: { contents: `export * as toc from './app/web/src/domain/templates/toc_templates.js';`, resolveDir: root }, bundle: true, write: false, platform: 'node', format: 'esm',
  nodePaths: [root + 'app/web/node_modules'], loader: { '.json': 'json', '.css': 'empty' }, logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"' } });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.toc.loadTocContent();

// 4 대구상공회의소(에너지 비용 약 30% 절감 · 수도요금 … 절감 — 결과 둘) · 9 백광의약품(피킹 30분→23분) · 111 캐딜락 하우스 서울(매출 60% 상승) ·
// 3310 팩토리얼 성수(사전 임대율 100%) · 2719 대륭강남타워(미세먼지 99.999% 차단 — 제품 사양: 결과가 아니다)
const CASES = ['4', '9', '111', '3310', '2719'];
const fids = Object.keys(lib.layouts).filter(f => /^L_TOC_MI/.test(f)).sort();
if (fids.length !== 22) throw new Error(`MI 레이아웃 22개여야 한다 — ${fids.length}`);
const doc = {
  note: prev.note,
  layouts: Object.fromEntries(fids.map(f => [f, lib.layouts[f]])),
  toc_slots: Object.fromEntries(fids.map(f => [f, lib.toc_slots[f]])),
  cases: Object.fromEntries(CASES.map(id => { if (!lib.cases[id]) throw new Error(`사례 ${id} 가 라이브러리에 없다`); return [id, lib.cases[id]]; })),
  sheets: Object.fromEntries(Object.keys(prev.sheets).map(vid => [vid, M.toc.tocUaSheets(vid).map(x => ({ f: x.f, kind: x.kind, label: x.label, t: x.ov.t, img: x.ov.img }))])),
};
fs.writeFileSync(OUT, JSON.stringify(doc) + '\n');
console.log('mi_flow.json — layouts', fids.length, '· cases', Object.keys(doc.cases).length, '· sheets', Object.entries(doc.sheets).map(([k, v]) => `${k} ${v.length}`).join(' · '));
