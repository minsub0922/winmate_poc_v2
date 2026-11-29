// 파일 파서(app/web/src/services/file-parser) — 올린 파일을 읽는 하나뿐인 길이고, 바꿔 끼울 수 있다.
//   1) 기본 파서가 Chromium · WebKit(Safari) 양쪽에서 같은 글을 읽는다 — 관계 파일(.rels)에 BOM 이 붙은 PPTX 도
//      (WebKit 의 DOMParser 는 BOM 이 붙은 XML 을 오류로 본다: 2026-11-29 「현재는 처리할 수 없습니다」의 원인)
//   2) 파서를 바꾸면(setParser) 읽기 · 복원이 그 파서의 결과로 돌고, 바꾼 파서가 맡지 않은 일은 기본 파서가 한다
//   3) 계약과 다른 결과는 그 자리에서 오류
// 실행: node app/tests/file-parser.mjs [파일.pptx ...]   (파일을 주면 그 파일들도 두 브라우저에서 읽어 비교한다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'app/web/package.json'));
const { build } = require('esbuild');
const JSZip = require('jszip');
const FIXTURE = path.join(root, 'build/fixtures/my_sample.pptx');
let n = 0;
const pass = (message) => { n += 1; console.log('PASS', message); };

// 관계 파일마다 BOM 을 붙인 사본 — 일부 내보내기 도구가 만드는 꾸러미와 같다
async function withBom(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  let count = 0;
  for (const name of Object.keys(zip.files)) {
    if (!/\.rels$/.test(name)) continue;
    const body = await zip.file(name).async('uint8array');
    if (body[0] === 0xef) continue;
    zip.file(name, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(body)])); count += 1;
  }
  assert(count > 0, '관계 파일이 있어야 한다');
  return zip.generateAsync({ type: 'nodebuffer' });
}
const files = [{ name: 'my_sample.pptx', body: fs.readFileSync(FIXTURE) }, { name: 'bom.pptx', body: await withBom(FIXTURE) },
  ...process.argv.slice(2).map((f) => ({ name: path.basename(f), body: fs.readFileSync(path.resolve(f)), given: true }))];

const js = (await build({ stdin: { contents: "import * as parser from './app/web/src/services/file-parser/index.js'; import * as contract from './app/web/src/services/file-parser/contract.js'; window.parser = parser; window.contract = contract;", resolveDir: root, loader: 'js' },
  bundle: true, write: false, format: 'iife', nodePaths: [path.join(root, 'app/web/node_modules')], logLevel: 'silent', loader: { '.json': 'json' } })).outputFiles[0].text;
const html = `<!doctype html><meta charset="utf-8"><script>${js.replace(/<\/script>/g, '<\\/script>')}</script>`;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(html); }
  const file = files[Number(url.slice(3))];
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'application/octet-stream' }); res.end(file.body);
}).listen(0);

const read = {};
try {
  for (const [engine, type] of [['Chromium', chromium], ['WebKit', webkit]]) {
    const browser = await type.launch({ headless: true });
    try {
      const page = await browser.newPage();
      const errors = []; page.on('pageerror', (error) => errors.push(error.message));
      await page.goto('http://127.0.0.1:' + server.address().port + '/');
      assert.deepEqual(errors, [], engine + ' — 번들이 실행되지 않았다');
      assert.equal(await page.evaluate(() => window.parser.parserName()), 'builtin');

      // ---- 1) 기본 파서: 세 가지 읽기
      read[engine] = [];
      for (let i = 0; i < files.length; i++) {
        const r = await page.evaluate(async ([i, name]) => {
          const file = new File([await (await fetch('/f/' + i)).arrayBuffer()], name);
          const out = { takes: window.parser.takes(file) };
          try {
            const doc = await window.parser.readUnits(file);
            out.units = doc.units.filter((u) => !u.hidden).map((u) => [u.n, u.title, u.text]);
            out.blocks = (await window.parser.readBlocks(file)).blocks.length;
            const restored = await window.parser.restoreSlides(file, { id: 'tst', maxSlides: 200 });
            out.slides = restored.slides.filter((s) => !s.hidden).map((s) => [s.n, s.title, s.nT, s.html.length > 200]);
            out.images = restored.images.size; out.editable = restored.editable;
          } catch (error) { out.error = error.message; }
          return out;
        }, [i, files[i].name]);
        assert(!r.error, `${engine} ${files[i].name}: ${r.error}`);
        assert.deepEqual(r.takes, { units: true, blocks: true, restore: true });
        assert(r.units.length > 0 && r.blocks > 0 && r.slides.length === r.units.length && r.editable, `${engine} ${files[i].name}`);
        assert(r.units.some((u) => (u[1] + u[2]).trim().length > 10) && r.slides.every((s) => s[3]), `${engine} ${files[i].name} — 글과 장`);
        read[engine].push(r);
        pass(`${engine}: ${files[i].name} — 글 ${r.units.length}장 · 블록 ${r.blocks} · 복원 ${r.slides.length}장(그림 ${r.images})`);
      }
      assert.deepEqual(read[engine][1].units, read[engine][0].units, engine + ': BOM 이 붙은 꾸러미도 같은 글');
      assert.deepEqual(read[engine][1].slides, read[engine][0].slides, engine + ': BOM 이 붙은 꾸러미도 같은 장');
      pass(engine + ': 관계 파일에 BOM 이 붙은 PPTX 를 원본과 똑같이 읽는다');

      // ---- 2) 파서 바꾸기: 바꾼 파서의 결과로 돈다 · 맡지 않은 일(readBlocks)은 기본 파서
      const swapped = await page.evaluate(async () => {
        const file = new File([await (await fetch('/f/0')).arrayBuffer()], 'my_sample.pptx'), other = new File(['x'], 'memo.hwp');
        const calls = [];
        window.parser.setParser({
          name: 'parsed-elsewhere',
          takes: (f) => ({ units: /\.(pptx|hwp)$/.test(f.name), blocks: false, restore: /\.pptx$/.test(f.name) }),
          readUnits: async (f) => { calls.push('units:' + f.name); return { kind: 'pptx', aspect: 16 / 9, units: [{ n: 1, title: '다른 곳에서 읽은 제목', text: '다른 곳에서 읽은 글' }, { n: 2, title: '', text: '둘째 장', hidden: true }] }; },
          restoreSlides: async (f, { id }) => { calls.push('restore:' + id); return { kind: 'pptx', slides: [{ n: 1, html: '<div data-my="x" style="width:1280px;height:720px"><img src="wmimg:' + id + '-a"></div>', title: '되살린 장', text: '글', nT: 1, nI: 1 }], images: { [id + '-a']: new Blob(['i']) } }; },
        });
        const out = { name: window.parser.parserName(), takes: window.parser.takes(file), takesOther: window.parser.takes(other) };
        const doc = await window.parser.readUnits(file);
        out.units = doc.units.map((u) => [u.n, u.title, u.text, u.hidden, u.nPic]);
        const restored = await window.parser.restoreSlides(file, { id: 'k1' });
        out.restored = { slides: restored.slides.map((s) => [s.n, s.title, s.nT, s.nI, s.pf, s.hidden]), images: [...restored.images.keys()], isMap: restored.images instanceof Map, ratio: restored.ratio, editable: restored.editable, warnings: restored.warnings };
        out.blocks = (await window.parser.readBlocks(file)).blocks.length;   // 바꾼 파서에 없는 함수 → 기본 파서
        out.calls = calls;
        // ---- 3) 계약과 다른 결과
        const fails = {};
        const tryWith = async (key, parser, run) => { window.parser.setParser(parser); try { await run(); fails[key] = ''; } catch (error) { fails[key] = error.message; } };
        await tryWith('noUnits', { readUnits: async () => ({ pages: [] }) }, () => window.parser.readUnits(file));
        await tryWith('dupN', { readUnits: async () => ({ units: [{ n: 1, text: 'a' }, { n: 1, text: 'b' }] }) }, () => window.parser.readUnits(file));
        await tryWith('empty', { readUnits: async () => ({ units: [{ n: 1, title: '', text: '  ' }] }) }, () => window.parser.readUnits(file));
        await tryWith('noHtml', { restoreSlides: async () => ({ slides: [{ n: 1, html: '' }], images: new Map() }) }, () => window.parser.restoreSlides(file, { id: 'k' }));
        await tryWith('thrown', { readUnits: async () => { throw new Error('사내 파서가 읽지 못했어요.'); } }, () => window.parser.readUnits(file));
        for (const [key, parser] of [['notObject', 'x'], ['noOps', { takes: () => ({}) }], ['notFn', { readUnits: 1 }]]) { try { window.parser.setParser(parser); fails[key] = ''; } catch (error) { fails[key] = error.message; } }
        window.parser.setParser(null);
        out.fails = fails; out.back = window.parser.parserName();
        out.after = (await window.parser.readUnits(file)).units.length;
        return out;
      });
      assert.equal(swapped.name, 'parsed-elsewhere');
      assert.deepEqual(swapped.takes, { units: true, blocks: true, restore: true }, '바꾼 파서가 맡지 않은 readBlocks 는 기본 파서의 답');
      assert.deepEqual(swapped.takesOther, { units: true, blocks: false, restore: false }, '기본 파서가 모르는 형식도 바꾼 파서가 맡으면 읽는다');
      assert.deepEqual(swapped.units, [[1, '다른 곳에서 읽은 제목', '다른 곳에서 읽은 글', false, 0], [2, '', '둘째 장', true, 0]]);
      assert.deepEqual(swapped.restored, { slides: [[1, '되살린 장', 1, 1, 0, false]], images: ['k1-a'], isMap: true, ratio: 16 / 9, editable: true, warnings: [] });
      assert(swapped.blocks > 0);
      assert.deepEqual(swapped.calls, ['units:my_sample.pptx', 'restore:k1']);
      pass(engine + ': 파서를 바꾸면 그 결과로 읽고 되살린다 · 맡지 않은 읽기는 기본 파서');
      for (const key of ['noUnits', 'dupN', 'noHtml', 'notObject', 'noOps', 'notFn']) assert(/계약과 다릅니다/.test(swapped.fails[key]), key + ': ' + swapped.fails[key]);
      assert.equal(swapped.fails.empty, '파일에서 읽을 글자를 찾지 못했어요.');
      assert.equal(swapped.fails.thrown, '사내 파서가 읽지 못했어요.');
      assert.equal(swapped.back, 'builtin'); assert(swapped.after > 0);
      pass(engine + ': 계약과 다른 결과는 그 자리에서 오류 · 파서의 오류 문장은 그대로 · 되돌리면 기본 파서');
      assert.deepEqual(errors, [], engine + ' page errors');
    } finally { await browser.close(); }
  }
  // 두 브라우저가 같은 글을 읽는다(글꼴 · 그리기와 무관한 값)
  for (let i = 0; i < files.length; i++) {
    assert.deepEqual(read.WebKit[i].units, read.Chromium[i].units, files[i].name + ': 두 브라우저의 글이 같다');
    assert.deepEqual(read.WebKit[i].slides.map((s) => s.slice(0, 3)), read.Chromium[i].slides.map((s) => s.slice(0, 3)), files[i].name + ': 두 브라우저의 장이 같다');
  }
  pass(`Chromium · WebKit 이 파일 ${files.length}개에서 같은 글 · 같은 장을 읽는다`);
} finally { server.close(); }
console.log(`file-parser: ${n} checks passed`);
