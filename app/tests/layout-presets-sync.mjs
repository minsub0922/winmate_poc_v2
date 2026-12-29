// 관리자가 바꾼 레이아웃 구성을 열어 둔 앱이 새로고침 없이 받는가 (services/layout-presets.js startLayoutPresetsSync — App.jsx 가 켠다).
// 실행: node --test app/tests/layout-presets-sync.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../web/package.json', import.meta.url));
const { build } = require('esbuild');
const root = fileURLToPath(new URL('../../', import.meta.url));
const entry = `export * as presets from './app/web/src/services/layout-presets.js';
export { TPL, applyTocPresets } from './app/web/src/domain/templates/toc_templates.js';
export { setTransport } from './app/web/src/api/client.js';`;
const built = await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.json': 'json' }, logLevel: 'error' });
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
const M = await import('data:text/javascript;base64,' + Buffer.from(built.outputFiles[0].text).toString('base64'));

const server = { rev: 0, name: '', status: 200, calls: [] };
M.setTransport(async url => {
  server.calls.push(String(url));
  const body = server.status === 200 ? { v: 1, rev: server.rev, fixed: null, order: [], items: server.name ? { std: { name: server.name } } : {}, parts: {}, templates: {}, solutionChoices: {} } : { detail: '잠시 멈춤' };
  return new Response(JSON.stringify(body), { status: server.status, headers: { 'Content-Type': 'application/json' } });
});
const back = async () => { window.dispatchEvent(new Event('focus')); await new Promise(resolve => setTimeout(resolve, 20)); }; // 관리자 탭에서 앱 탭으로 돌아온다

test('앱으로 돌아오면 바뀐 구성을 받고, 같은 값이면 다시 그리지 않는다', async t => {
  const original = M.TPL.std.name, seen = [];
  const stop = M.presets.startLayoutPresetsSync(rev => seen.push(rev));
  t.after(() => { stop(); M.applyTocPresets(null); });
  await back();
  assert.deepEqual(seen, []);
  assert.ok(server.calls.length && server.calls.every(url => url === '/api/layout-presets'));

  Object.assign(server, { rev: 3, name: '관리자가 바꾼 이름' });
  await back();
  assert.equal(M.TPL.std.name, '관리자가 바꾼 이름');
  assert.deepEqual(seen, [3]);
  await back();
  assert.deepEqual(seen, [3], '같은 값은 다시 알리지 않는다');

  server.status = 503;
  await back();
  assert.equal(M.TPL.std.name, '관리자가 바꾼 이름', '연결이 끊겨도 마지막 값을 쓴다');
  Object.assign(server, { status: 200, rev: 4, name: '' });
  await back();
  assert.equal(M.TPL.std.name, original, '관리자가 되돌리면 코드의 이름으로');
  assert.deepEqual(seen, [3, 4]);
});

test('가려진 탭과 닫은 화면은 요청하지 않는다', async () => {
  const stop = M.presets.startLayoutPresetsSync();
  document.hidden = true;
  const before = server.calls.length;
  await back();
  assert.equal(server.calls.length, before);
  document.hidden = false;
  stop();
  await back();
  assert.equal(server.calls.length, before);
});
