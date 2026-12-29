// 가이드 영상: 모든 단계에 실제 앱을 찍은 영상이 있고, 여는 단계 것만 내려받아 재생 · 일시정지 · 처음부터가 된다.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';
import { GUIDES } from '../web/src/domain/guides/catalog.js';
import { createGuideTestServer } from './fixtures/guide-server.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const publicFile = src => path.join(root, 'app/web/public', src);
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'app/web/src/domain/guides/media.json')));
assert.deepEqual(Object.keys(manifest).sort(), GUIDES.map(guide => guide.id).sort(), 'No recordings of retired guides');
let total = 0, bytes = 0;
const used = new Set();
for (const guide of GUIDES) {
  assert.equal(manifest[guide.id].length, guide.steps.length, guide.id + ' must have a video for every page');
  for (const [index, clip] of manifest[guide.id].entries()) {
    const name = guide.id + ' ' + (index + 1);
    assert.equal(clip.source, 'actual-application', name + ' must record the production app, not a separate illustration');
    assert.deepEqual([clip.recordedViewport, clip.width, clip.height, clip.duration], [{ width: 1320, height: 780 }, 880, 520, 4800], name);
    assert.equal(clip.states.length, 3, name);
    for (const state of clip.states) { assert.match(state.sha256, /^[a-f0-9]{64}$/); assert(state.path.startsWith('/')); assert(state.route); }
    assert(new Set(clip.states.map(state => state.sha256)).size > 1, name + ' must show something change');
    const file = fs.readFileSync(publicFile(clip.src));
    assert.equal(file.subarray(4, 8).toString(), 'ftyp', name + ' must be an MP4 file (a <video> cannot play a GIF)');
    assert(file.indexOf('moov') < file.indexOf('mdat'), name + ' must start before it is fully downloaded');
    assert(clip.src.includes(crypto.createHash('sha256').update(file).digest('hex').slice(0, 10)), name + ' address must change with its content');
    assert.equal(file.length, clip.bytes, name); assert(file.length < 650 * 1024, name + ' download budget');
    assert(fs.existsSync(publicFile(clip.poster)), name + ' poster');
    used.add(path.basename(clip.src)).add(path.basename(clip.poster)); bytes += file.length; total++;
  }
}
assert(bytes < 12 * 1024 * 1024, 'Total guide video budget');
assert.deepEqual(fs.readdirSync(path.join(root, 'app/web/public/assets/guides')).filter(name => !used.has(name)), [], 'No leftover recordings');
console.log(`PASS ${total} videos, ${(bytes / 1024 / 1024).toFixed(2)} MiB`);

const fixture = await createGuideTestServer();
let browser;
try {
  browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } }), errors = [], requested = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().endsWith('.mp4')) requested.add(request.url()); });
  await page.goto(fixture.base); await page.locator('.app[data-app-ready="true"]').waitFor({ timeout: 60000 });
  assert.equal(requested.size, 0, 'No video is fetched before opening a guide');
  await page.locator('.sidebar').hover({ position: { x: 20, y: 20 } });
  await page.getByRole('button', { name: '사용 가이드', exact: true }).click({ position: { x: 18, y: 19 } });
  await page.locator('[data-topic="storyboard"]').click();
  const at = () => page.evaluate(() => document.querySelector('.guide-video video').currentTime);
  await page.locator('.guide-video[data-status="ready"][data-playing="true"]').waitFor();
  assert.equal(requested.size, 1, 'Only the active page downloads its video');
  await page.waitForFunction(() => document.querySelector('.guide-video video').currentTime > .3);
  const buttons = page.locator('.guide-video-toolbar button');
  await buttons.first().click(); await page.locator('.guide-video[data-playing="false"]').waitFor();
  const paused = await at(); await page.waitForTimeout(400); assert.equal(await at(), paused, 'Pausing freezes the frame');
  await buttons.first().click(); await page.waitForFunction(t => document.querySelector('.guide-video video').currentTime > t, paused);
  await buttons.last().click(); await page.waitForFunction(() => document.querySelector('.guide-video video').currentTime < .3);
  assert.equal(requested.size, 1, 'Restarting does not download again'); assert.deepEqual(errors, []);
  console.log('PASS play, pause and restart');
} finally { await browser?.close(); await fixture.server.close(); }
