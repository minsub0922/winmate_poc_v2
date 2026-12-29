// 새 화면과 함께 들어온 조감도 작업 — 「조금 옮겨」(amount: slight) · 공간 템플릿 바꾸기. node app/tests/spatial-small-ops.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createScene, validateScene } from '../web/src/domain/spatial/scene.js';
import { studioFormFromScene } from '../web/src/domain/spatial/studio-form.js';
import { computeSpatial } from '../web/src/domain/spatial/compute.js';
import { interpretSmallMove } from '../web/src/domain/spatial/command-interpret.js';
import { directionBasis } from '../web/src/domain/spatial/object-ops.js';
const library = JSON.parse(fs.readFileSync(new URL('../data/spatial/library.json', import.meta.url)));
const scene = createScene({ templateId: 'cowork-cowork-work-compact' }, library), form = studioFormFromScene(scene), basis = directionBasis('2d');
const free = scene.objects.filter((o) => !o.supportId && !o.mount && !o.facing).map((o) => o.id);
const run = (operations) => computeSpatial({ kind: 'command', state: { scene, form }, plan: { operations }, basis }, library);
let moved = 0;
for (const objectId of free) {
  let out; try { out = run([{ type: 'move', objectId, amount: 'slight' }]); } catch (error) { assert.match(error.message, /옮길 자리가 없어요/); continue; }
  const a = scene.objects.find((o) => o.id === objectId), b = out.scene.objects.find((o) => o.id === objectId), far = Math.hypot(a.x - b.x, a.z - b.z);
  assert(far > 0 && far <= .31, `조금 = 30cm 안쪽 (${far})`); assert.deepEqual(validateScene(out.scene, library).errors, []); moved += 1;
}
assert(moved > 0);
const id = free.find((x) => { try { run([{ type: 'move', objectId: x, amount: 'slight', direction: 'left' }]); return true; } catch { return false; } });
const left = run([{ type: 'move', objectId: id, amount: 'slight', direction: 'left' }]).scene.objects.find((o) => o.id === id);
assert(left.x < scene.objects.find((o) => o.id === id).x);
console.log('PASS 「조금 옮겨」는 30cm 안쪽으로, 방향을 말하지 않으면 비어 있는 쪽으로 옮긴다');
const plan = interpretSmallMove('이거 살짝 왼쪽으로 옮겨줘', [], scene, library, { selectedId: id, basis });
assert.deepEqual(plan.operations, [{ type: 'move', objectId: id, amount: 'slight', direction: 'left' }]);
console.log('PASS 화면의 짧은 이동 해석이 같은 조작을 낸다');
const product = scene.objects.find((o) => o.assetId.startsWith('product:'));
const template = library.templates.find((t) => t.scope === 'single' && t.rooms.length === 1 && t.id.startsWith('cowork-cowork-meet'));
const templateScene = createScene({ templateId: template.id }, library), roomId = scene.rooms[0].id;
const changed = computeSpatial({ kind: 'room', action: 'template', state: { scene, form }, roomId, templateId: template.id, templateScene }, library);
assert.equal(changed.scene.rooms[0].name, scene.rooms[0].name); assert(changed.scene.objects.some((o) => o.assetId === product.assetId), '놓아 둔 제품은 남는다');
assert.notDeepEqual(changed.scene.objects.map((o) => o.assetId).sort(), scene.objects.map((o) => o.assetId).sort()); assert.deepEqual(validateScene(changed.scene, library).errors, []);
console.log('PASS 공간 템플릿을 바꾸면 배치만 바뀌고 공간 이름과 놓아 둔 제품은 남는다');

// 「제품 형상 업데이트」는 판 번호가 아니라 그 조감도에 쓰인 물건의 모양이 실제로 달라졌을 때만
{
  const { spatialAssetsDiffer } = await import('../web/src/domain/spatial/asset-upgrade.js');
  const now = { sourceHash: 'b', assets: [{ id: 'x', size: [1, 1, 1] }, { id: 'y', size: [1, 1, 1] }], recipes: {} }, old = { ...structuredClone(now), sourceHash: 'a' }, scene = { objects: [{ assetId: 'x' }] };
  assert.equal(spatialAssetsDiffer(scene, old, now), false, '번호만 다르면 권하지 않는다');
  old.assets[1].size = [2, 1, 1]; assert.equal(spatialAssetsDiffer(scene, old, now), false, '이 조감도에 없는 물건은 상관없다');
  old.assets[0].size = [2, 1, 1]; assert.equal(spatialAssetsDiffer(scene, old, now), true);
}

// 스튜디오 화면은 changed 값이 참일 때만 새 장면을 받아들인다 — 빠지면 「추가했어요」라고만 하고 바뀌지 않는다
{
  const { applySpatialCommand } = await import('../web/src/domain/spatial/command-apply.js'), fs = await import('node:fs');
  const read = name => JSON.parse(fs.readFileSync(new URL('../data/spatial/' + name, import.meta.url)));
  const library = read('library.json'), scene = Object.values(read('scenes.json'))[0];
  const { studioFormFromScene } = await import('../web/src/domain/spatial/studio-form.js'), state = { scene, form: studioFormFromScene(scene) };
  const same = applySpatialCommand(state, { operations: [{ type: 'style', style: scene.style }] }, library);
  assert.equal(same.changed, false, '달라진 것이 없으면 거짓');
  const styled = applySpatialCommand(state, { operations: [{ type: 'style', style: Object.keys((await import('../web/src/domain/spatial/geometry.js')).STYLES).find(k => k !== scene.style) }] }, library);
  assert.equal(styled.changed, true, '달라지면 참');
  console.log('PASS 명령 결과가 실제로 달라졌는지 알려 준다');
}
