// 필수 칸이 빠진 시뮬레이션 기록(2026-12-28: setup 에 refs · req 가 없는 기록 17건)이 있어도 화면이 떠야 한다.
// 앱은 「/」로 들어와도 마지막에 보던 화면을 다시 열므로, 그 화면이 그려지다 죽으면 홈까지 못 들어갔다.
// 격리 서버(계정 자료 포함) · 모델 호출 없음.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'winmate-sim-incomplete-'));
const port = process.env.WINMATE_SIM_TEST_PORT || '8798';
process.env.WINMATE_TEST_URL = `http://127.0.0.1:${port}`;
process.env.WINMATE_STRICT_VITE_PORT = process.env.WINMATE_SIM_WEB_PORT || '5198';
const server = spawn('app/.venv/bin/python', ['-B', 'app/tests/fixtures/sharing_server.py'], {
  env: { ...process.env, WINMATE_API_PORT: port, WINMATE_AUTH_DIR: path.join(temp, 'auth'), WINMATE_STORYBOARD_DIR: path.join(temp, 'shares') }, stdio: ['ignore', 'ignore', 'pipe'],
});
let logs = ''; server.stderr.on('data', x => { logs += x; });
const { startVite, launch, isolatedContext } = await import('./fixtures/strict/harness.mjs');
process.env.WINMATE_TEST_USER = 'sharing-owner'; process.env.WINMATE_TEST_PASSWORD = 'sharing-browser-test-password';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let vite, browser;
try {
  for (let n = 0; ; n++) {
    try { if ((await fetch(process.env.WINMATE_TEST_URL + '/api/auth/status')).ok) break; } catch {}
    if (n > 200 || server.exitCode !== null) throw Error('Isolated server unavailable: ' + logs);
    await sleep(100);
  }
  vite = await startVite(); browser = await launch();
  const context = await isolatedContext(browser, vite.url);
  const page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  // 마지막 화면 = 시뮬레이션, 기록은 서버(계정 자료)에만 있는 상태로 「/」를 연다
  const open = async record => {
    await page.goto(vite.url); await page.locator('.home, .ss-hr, .sim, .feedback-popup').first().waitFor();
    const saved = await context.request.post(vite.url + '/api/account-data/simulations', { data: { items: [{ id: record.id, data: record, base_revision: 0, updated_at: record.updatedAt }] } });
    assert.equal(saved.status(), 200, await saved.text());
    await page.evaluate(route => { localStorage.setItem('winmate.v2.ui', JSON.stringify({ route })); }, { name: 'sim' });
    await page.goto(vite.url + '/simulation');
  };
  // AI 오류 팝업(모델은 막혀 있다)과 구분: 화면이 죽었을 때의 팝업만 센다
  const crash = page.locator('.feedback-popup', { hasText: '화면을 표시하지 못했어요' });
  const now = Date.now();
  const profile = { name: '김수연', gender: 'F', age: 46, key: '1F', role: '운영본부장', company: '빠진 칸 고객', ind: 'FB', level: 1, traits: [], interests: [], concerns: [], next: [], kpis: [] };
  const cur = { satisfaction: 60, trust: 72, interest: 50, mood: '호의', why: '', stage: 'open', scores: null, notes: {}, suggest: [], src: 'none', evalAt: 0 };
  const base = { createdAt: now, updatedAt: now, status: 'active', level: 1, profile, msgs: [], trend: [{ v: 60 }], cur, debrief: null, debriefError: null, turnError: null };

  await open({ ...base, id: 'simpartial1', setup: { customer: '빠진 칸 고객', role: '운영본부장', ind: 'FB', gender: 'F', sid: 'bs01' } });
  await page.locator('.ss-hr, .feedback-popup').first().waitFor();
  assert.equal(await crash.count(), 0, '기록 목록 대신 오류 팝업이 떴다: ' + errors.join(' / '));
  assert.equal(await page.locator('.ss-hr').count(), 1);
  await page.locator('.ss-hr-main').click(); await page.locator('.sim').waitFor();
  await sleep(800); console.log('  대화 화면의 팝업:', await page.locator('.feedback-popup').allInnerTexts());
  assert.equal(await crash.count(), 0); assert.deepEqual(errors, []);
  console.log('PASS 설정이 빠진 기록도 목록과 대화 화면이 열린다');

  // 그래도 그릴 수 없는 기록: 오류 팝업 뒤 다시 열면 같은 화면에 갇히지 않고 홈으로 간다
  await open({ ...base, id: 'simbroken01', level: 9, setup: {} });
  await crash.waitFor();
  await page.goto(vite.url); await page.locator('.home, .feedback-popup').first().waitFor();
  assert.equal(await page.locator('.home').count(), 1, '다시 열어도 죽은 화면으로 되돌아갔다');
  console.log('PASS 그리다 죽은 화면은 「마지막에 보던 화면」으로 남지 않는다');
} finally {
  await browser?.close(); await vite?.close(); server.kill('SIGTERM');
  if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
  await fs.rm(temp, { recursive: true, force: true });
}
