// 레이아웃이 어느 파트의 장인지 — 관리자 「전체 파트」로 조립한 덱(구성 × 업종 44곳 · 크로스 버티컬 표본)을 모두 훑어
// { 레이아웃 id: [파트 …] } 로 쓴다(app/web/src/domain/templates/part_membership.json). 라이브러리 · hover 의 파트 이름표가 읽는다(services/catalog.js).
// 실행: node app/scripts/build_part_membership.mjs [--check]   (구성 · 파트의 장을 바꾼 뒤)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { build } = createRequire(path.join(root, 'app/web/package.json'))('esbuild');
const target = path.join(root, 'app/web/src/domain/templates/part_membership.json');
const built = await build({ stdin: { contents: "export * from './app/web/src/domain/templates/toc_templates.js'; export { CATALOG_PARTS } from './app/web/src/domain/templates/part_labels.js';", resolveDir: root },
  bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));
await M.loadTocContent();
const parts = new Map();
for (const T of M.TOC_TEMPLATES) for (const v of M.tocDeckChoices(T)) {
  const s = M.ensureTocScenario(T.id, v.id);
  for (const g of s?.flow || []) if (g.toc) for (const { f } of g.slides) {
    if (/^L_VS_DIV_/.test(f)) continue; // 간지는 모든 파트가 함께 쓴다
    if (!parts.has(f)) parts.set(f, new Set());
    parts.get(f).add(g.toc);
  }
}
for (const v of M.tocVerticals()) for (const { f } of M.tocUaSheets(v.id, { allProjectTypes: true })) parts.set(f, (parts.get(f) || new Set()).add('ua'));
const rank = (key) => M.CATALOG_PARTS.indexOf(key);
const text = '{\n' + [...parts].sort(([a], [b]) => (a < b ? -1 : 1)).map(([f, keys]) => `  ${JSON.stringify(f)}: ${JSON.stringify([...keys].sort((a, b) => rank(a) - rank(b)))}`).join(',\n') + '\n}\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(target, 'utf8') !== text) { console.error('part_membership.json 이 지금 구성과 다릅니다 — node app/scripts/build_part_membership.mjs'); process.exit(1); }
} else fs.writeFileSync(target, text);
console.log('파트에 든 레이아웃', parts.size);
