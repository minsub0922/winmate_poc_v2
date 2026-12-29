// 레이아웃 묶음(<name>_layouts.js — 생성기가 쓴다)에서 첫 화면에 필요한 것만 따로 떼어 <name>_layout_meta.js 로 쓴다.
// 첫 화면은 이름 · 칸 번호(META · SLOTS)만 있으면 되고, 장의 HTML(12MB)은 장을 그릴 때 받는다(services/catalog.js loadLayoutHtml).
// 생성기를 다시 돌린 뒤 따로 할 일은 없다 — vite(dev · build)가 시작할 때 이 함수가 맞춰 쓴다. 손으로: node app/web/layout-modules.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TEMPLATES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'src/domain/templates');
const MODULES = {
  photo: ['PHOTO_META'], std: ['STD_META'], vertical_std: ['VSTD_META'], toc: ['TOC_META', 'TOC_SLOTS'], subs: ['SUBS_META', 'SUBS_SLOTS'],
};
const ENTITY = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
/** 칸에 처음부터 적힌 글 { f: { 칸: 글 } } */
const defaults = (html) => Object.fromEntries(Object.entries(html).map(([f, h]) => [f,
  Object.fromEntries([...h.matchAll(/data-tb="(\d+)"[^>]*>([^<]*)</g)].map((x) => [x[1], x[2].replace(/&(amp|lt|gt|quot|#39);/g, (e) => ENTITY[e])]))]));
const rows = (value) => (Array.isArray(value) ? '[\n' + value.map((x) => JSON.stringify(x)).join(',\n') + '\n]'
  : '{\n' + Object.entries(value).map(([k, x]) => JSON.stringify(k) + ': ' + JSON.stringify(x)).join(',\n') + '\n}');

/** 바뀐 파일만 쓴다 → 쓴 파일 이름들 */
export async function writeLayoutMeta({ check = false } = {}) {
  const changed = [];
  for (const [name, keys] of Object.entries(MODULES)) {
    const source = path.join(TEMPLATES, name + '_layouts.js'), target = path.join(TEMPLATES, name + '_layout_meta.js');
    const mod = await import(pathToFileURL(source).href + '?v=' + fs.statSync(source).mtimeMs);
    let text = `// ${name}_layouts.js 에서 떼어 낸 것 — 손으로 고치지 않는다(app/web/layout-modules.js 가 쓴다)\n`
      + keys.map((key) => `export const ${key} = ${rows(mod[key])};\n`).join('');
    if (name === 'subs') text += `export const SUBS_TEXT = ${rows(defaults(mod.SUBS_HTML))};\n`;
    if (fs.existsSync(target) && fs.readFileSync(target, 'utf8') === text) continue;
    changed.push(path.basename(target));
    if (!check) fs.writeFileSync(target, text);
  }
  return changed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log((await writeLayoutMeta()).join('\n') || '그대로');
