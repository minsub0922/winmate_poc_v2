// 올린 제안서 복원 — 변환기(app/web/src/domain/slides/import/pptx2html.js)가 실제 PPT 의 장을 같은 모양의 레이아웃 HTML 로 되살리는지 본다.
//   대화에 올린 제안서는 이 변환으로 복원해 서버에 데이터로 보관한다(app/web/src/services/deck-restore/index.js).
//   1) 구조: 장 수 · 숨긴 장 · 고칠 수 있는 글 칸(data-tb) · 그림 칸(data-img) · 표(표 스타일의 머리 행 — 흰 굵은 글씨) · 차트(SVG) · 도형
//   2) FIDELITY=1: LibreOffice(soffice · pdftoppm)가 그린 장을 기준으로 장마다 차이를 잰다(흐리게 한 320px 회색 그림의 평균 차이, 0–255).
//      다른 덱도 잴 수 있다: FIDELITY=1 node app/tests/deck-restore.mjs <a.pptx> [b.pptx …]   → app/tests/output/deck-restore/<파일>-<n>.png (왼쪽 기준 | 오른쪽 복원)
// 실행: node app/tests/deck-restore.mjs   (CHROME=<크롬 경로> 로 설치된 크롬을 쓸 수 있다)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'app/web/package.json'));
const { build } = require('esbuild');
const FIXTURE = path.join(root, 'build/fixtures/my_sample.pptx');
const files = process.argv.slice(2).length ? process.argv.slice(2).map((f) => path.resolve(f)) : [FIXTURE];
const out = path.join(root, 'app/tests/output/deck-restore'); fs.mkdirSync(out, { recursive: true });
const MAX_DIFF = 8; // 장 하나의 평균 차이 한도(글꼴이 달라 생기는 차이는 3~6 — 도형 · 그림 · 자리가 어긋나면 훨씬 크다)
let n = 0;
const pass = (message) => { n += 1; console.log('PASS', message); };

const js = (await build({ stdin: { contents: "import JSZip from 'jszip'; import { convertPptx, fontStack } from './app/web/src/domain/slides/import/pptx2html.js'; window.convertPptx = convertPptx; window.fontStack = fontStack; window.JSZip = JSZip;", resolveDir: root, loader: 'js' },
  bundle: true, write: false, format: 'iife', nodePaths: [path.join(root, 'app/web/node_modules')], logLevel: 'error' })).outputFiles[0].text;
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#888;font-family:'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif}#stage{width:1280px;height:720px;position:relative;overflow:hidden;background:#fff}</style><div id="stage"></div><script>${js.replace(/<\/script>/g, '<\\/script>')}</script>`;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(html); }
  const file = files.find((f) => '/f/' + path.basename(f) === url);
  if (!file) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
}).listen(0);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, headless: true } : { headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = []; page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  const convert = (file) => page.evaluate(async (url) => {
    const result = await window.convertPptx(await (await fetch(url)).arrayBuffer(), { prefix: 'deck' });
    const urls = {}; for (const [key, blob] of result.images) urls[key] = URL.createObjectURL(blob);
    window.__deck = { result, urls };
    return { n: result.slides.length, ratio: result.ratio, warnings: result.warnings, images: [...result.images.keys()], slides: result.slides.map((s) => ({ n: s.n, hidden: !!s.hidden, title: s.title, text: s.text, nT: s.nT, nI: s.nI, html: s.html.length })) };
  }, '/f/' + encodeURIComponent(path.basename(file)));
  const draw = (i) => page.evaluate(async (index) => {
    const { result, urls } = window.__deck; const stage = document.getElementById('stage');
    stage.innerHTML = result.slides[index].html.replace(/wmimg:([\w-]+)/g, (token, id) => urls[id] || token);
    await Promise.all([...stage.querySelectorAll('img')].map((img) => (img.complete ? 1 : new Promise((done) => { img.onload = img.onerror = done; }))));
    await document.fonts.ready;
  }, i);

  if (files.length === 1 && files[0] === FIXTURE) {
    const deck = await convert(FIXTURE);
    assert.equal(deck.n, 5); assert.deepEqual(deck.slides.map((s) => s.hidden), [false, false, false, false, true], '숨긴 장은 표시되어 온다(복원할 때 뺀다)');
    assert(deck.slides.every((s) => s.html > 300 && s.title), '장마다 레이아웃 HTML 과 제목이 있다');
    assert(deck.images.length >= 1 && deck.images.every((id) => id.startsWith('deck-')), '그림은 따로(토큰 wmimg:<id>) 온다');
    await draw(0);
    const first = await page.evaluate(() => { const root = document.querySelector('#stage > div'); return { my: root.dataset.my, w: root.style.width, h: root.style.height, tb: document.querySelectorAll('#stage [data-tb]').length }; });
    assert.deepEqual([first.my, first.w, first.h], ['pptx', '1280px', '720px']); assert(first.tb >= 2, '글은 문단마다 고칠 수 있는 칸이다');
    await draw(1);
    const shapes = await page.evaluate(() => ({ sp: document.querySelectorAll('#stage [data-sp]').length, img: document.querySelectorAll('#stage [data-img]').length, svg: document.querySelectorAll('#stage svg').length,
      broken: [...document.querySelectorAll('#stage img')].filter((img) => !img.naturalWidth).length }));
    assert(shapes.sp >= 6 && shapes.img >= 1 && shapes.svg >= 1 && shapes.broken === 0, '도형 · 선 · 그림 칸이 놓이고 그림이 그려진다: ' + JSON.stringify(shapes));
    await draw(2);
    const table = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#stage table tr')];
      const cell = (el) => { const text = el.querySelector('[data-tb]'); const s = getComputedStyle(text.querySelector('span') || text); return { color: s.color, weight: Number(s.fontWeight), bg: getComputedStyle(el).backgroundColor }; };
      return { rows: rows.length, head: cell(rows[0].cells[0]), body: cell(rows[1].cells[0]), chart: document.querySelectorAll('#stage svg rect').length };
    });
    assert.equal(table.rows, 4);
    assert.equal(table.head.color, 'rgb(255, 255, 255)', '표 스타일의 머리 행은 흰 글씨다(기본 글 스타일의 색이 덮어쓰지 않는다): ' + JSON.stringify(table.head));
    assert(table.head.weight >= 600 && table.head.bg !== table.body.bg && table.body.color !== 'rgb(255, 255, 255)', '머리 행은 굵고 바탕이 다르며, 본문 행은 그렇지 않다');
    assert(table.chart >= 8, '차트는 값을 다시 그린 SVG 다(막대 8개 이상): ' + table.chart);
    await draw(3);
    const bullets = await page.evaluate(() => [...document.querySelectorAll('#stage [data-tb]')].map((el) => Math.round(el.getBoundingClientRect().left)));
    assert(new Set(bullets).size >= 2, '글머리 기호의 단계가 들여쓰기로 남는다: ' + JSON.stringify(bullets));
    // 글꼴: 그 글꼴이 없는 PC 에서도 같은 계열로 보인다 — 코드 상자의 고정폭 글꼴 · 명조 계열
    const stacks = await page.evaluate(() => [window.fontStack(['Consolas', 'Malgun Gothic']), window.fontStack(['Arial', '맑은 고딕']), window.fontStack(['바탕']), window.fontStack(['Century Gothic'])]);
    assert.equal(stacks[0], "Consolas, Menlo, Monaco, 'Courier New', 'Malgun Gothic', 'Noto Sans KR', monospace");
    assert.equal(stacks[1], "Arial, '맑은 고딕', 'Malgun Gothic', 'Noto Sans KR', sans-serif");
    assert(/^'바탕', Batang, 'Noto Serif KR', AppleMyungjo, NanumMyeongjo, 'Noto Sans KR', serif$/.test(stacks[2]), stacks[2]);
    assert(/sans-serif$/.test(stacks[3]), stacks[3]);
    // 문단 서식이 런마다 되풀이되어 적힌 파일(PptxGenJS 가 만든 덱) — 뒤의 것이 덮는다: 마지막 것에만 적힌 문단 뒤 간격(30pt)이 살아난다
    const gapAfterFirst = (patched) => page.evaluate(async ({ url, patched }) => {
      const zip = await window.JSZip.loadAsync(await (await fetch(url)).arrayBuffer());
      if (patched) {
        const name = 'ppt/slides/slide4.xml', xml = await zip.file(name).async('string'), mark = '파일럿 10개 매장</a:t></a:r>';
        zip.file(name, xml.replace(mark, mark + '<a:pPr><a:spcAft><a:spcPts val="3000"/></a:spcAft></a:pPr><a:r><a:t> 먼저</a:t></a:r>'));
      }
      const result = await window.convertPptx(await zip.generateAsync({ type: 'arraybuffer' }), { prefix: 'dup' });
      const stage = document.getElementById('stage'); stage.innerHTML = result.slides[3].html;
      const blocks = [...stage.querySelectorAll('[data-tb]')]; const i = blocks.findIndex((el) => /파일럿/.test(el.textContent));
      return blocks[i + 1].getBoundingClientRect().top - blocks[i].getBoundingClientRect().top;
    }, { url: '/f/' + encodeURIComponent(path.basename(FIXTURE)), patched });
    const [plainGap, patchedGap] = [await gapAfterFirst(false), await gapAfterFirst(true)];
    assert(patchedGap - plainGap > 30, '되풀이된 문단 서식의 뒤 간격이 반영된다: ' + plainGap + ' → ' + patchedGap);
    // 차트: 파일이 정해 둔 눈금 간격(c:majorUnit)을 따른다 — 간격을 10으로 적으면 값 축의 눈금은 0 · 10 · 20
    const ticks = (unit) => page.evaluate(async ({ url, unit }) => {
      const zip = await window.JSZip.loadAsync(await (await fetch(url)).arrayBuffer());
      const name = 'ppt/charts/chart1.xml', xml = await zip.file(name).async('string');
      if (unit) zip.file(name, xml.replace('</c:valAx>', '<c:majorUnit val="' + unit + '"/></c:valAx>'));
      const result = await window.convertPptx(await zip.generateAsync({ type: 'arraybuffer' }), { prefix: 'tick' });
      const stage = document.getElementById('stage'); stage.innerHTML = result.slides[2].html;
      return [...stage.querySelectorAll('svg text[text-anchor="end"]')].map((el) => Number(el.textContent)).filter((v) => Number.isFinite(v));
    }, { url: '/f/' + encodeURIComponent(path.basename(FIXTURE)), unit });
    const [autoTicks, unitTicks] = [await ticks(0), await ticks(10)];
    assert.deepEqual(unitTicks, [0, 10, 20], '정해 둔 눈금 간격대로 그린다: ' + JSON.stringify(unitTicks));
    assert(autoTicks.length > unitTicks.length, '간격이 없으면 스스로 정한다: ' + JSON.stringify(autoTicks));
    assert.deepEqual(errors, []);
    pass('PPTX 의 장이 1280×720 레이아웃으로 되살아난다 — 고칠 수 있는 글 칸 · 그림 칸 · 도형 · 표(머리 행의 서식) · 차트');
  }

  if (process.env.FIDELITY === '1') {
    const sharp = require('sharp');
    const tmp = path.join(out, '_ref'); fs.mkdirSync(tmp, { recursive: true });
    const all = [];
    for (const file of files) {
      const base = path.basename(file).replace(/\.pptx$/i, '');
      execFileSync('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', tmp, file], { stdio: 'ignore', timeout: 240000 });
      execFileSync('pdftoppm', ['-png', '-scale-to-x', '1280', '-scale-to-y', '-1', path.join(tmp, base + '.pdf'), path.join(tmp, base)], { stdio: 'ignore' });
      const refs = fs.readdirSync(tmp).filter((x) => x.startsWith(base + '-') && x.endsWith('.png')).sort((a, b) => Number(a.match(/-(\d+)\.png$/)[1]) - Number(b.match(/-(\d+)\.png$/)[1])).map((x) => path.join(tmp, x));
      const deck = await convert(file);
      let r = 0; // LibreOffice 는 숨긴 장을 PDF 에 넣지 않는다
      for (let i = 0; i < deck.n; i++) {
        if (deck.slides[i].hidden) continue;
        const ref = refs[r++]; if (!ref) break;
        await draw(i);
        const ours = await page.locator('#stage').screenshot();
        const w = Math.round(Math.min(1280, 720 * deck.ratio)), h = Math.round(Math.min(720, 1280 / deck.ratio));
        const area = { left: Math.round((1280 - w) / 2), top: Math.round((720 - h) / 2), width: w, height: h };
        const refCut = await sharp(ref).resize(w, h, { fit: 'fill' }).png().toBuffer();
        const a = await sharp(refCut).resize(320, Math.round(320 * h / w), { fit: 'fill' }).greyscale().blur(1.2).raw().toBuffer();
        const b = await sharp(ours).extract(area).resize(320, Math.round(320 * h / w), { fit: 'fill' }).greyscale().blur(1.2).raw().toBuffer();
        let sum = 0; for (let j = 0; j < a.length; j++) sum += Math.abs(a[j] - b[j]);
        const diff = Math.round((sum / a.length) * 100) / 100;
        const full = await sharp({ create: { width: 1280, height: 720, channels: 3, background: '#808080' } }).composite([{ input: refCut, left: area.left, top: area.top }]).png().toBuffer();
        await sharp({ create: { width: 2580, height: 720, channels: 3, background: '#222' } }).composite([{ input: full, left: 0, top: 0 }, { input: ours, left: 1300, top: 0 }]).png().toFile(path.join(out, base + '-' + (i + 1) + '.png'));
        all.push({ file: base, n: i + 1, diff });
      }
    }
    const diffs = all.map((x) => x.diff).sort((x, y) => x - y);
    const mean = diffs.reduce((x, y) => x + y, 0) / diffs.length;
    console.log(`복원 차이 — ${diffs.length}장 · 평균 ${mean.toFixed(2)} · 중앙값 ${diffs[Math.floor(diffs.length / 2)]} · 최대 ${diffs.at(-1)} (0–255)`);
    console.log('  가장 다른 장: ' + [...all].sort((x, y) => y.diff - x.diff).slice(0, 8).map((x) => `${x.file.slice(0, 28)}#${x.n}=${x.diff}`).join('  '));
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(all, null, 1));
    assert(diffs.at(-1) <= MAX_DIFF, `기준(LibreOffice)과 크게 다른 장이 있다: 최대 ${diffs.at(-1)} > ${MAX_DIFF}`);
    pass(`복원한 장은 LibreOffice 가 그린 장과 가깝다(${diffs.length}장 · 평균 ${mean.toFixed(2)} · 최대 ${diffs.at(-1)})`);
  }
  console.log(`${n}/${n} deck restore checks passed`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
