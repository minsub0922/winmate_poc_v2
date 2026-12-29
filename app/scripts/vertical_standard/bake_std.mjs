#!/usr/bin/env node
// Bake the floors of the 표준 건물 조감도 as their own data module (app/web/src/building/bake-standard.js),
// with the same composer as the space templates and the same reduction rule as every other floor
// (domain/building/floor-bake.js). data.js appends them after the base table, so bake.b64 stays as it is.
// usage: node app/scripts/vertical_standard/bake_std.mjs   (floors: output/vertical-standard/bld_floors.json ← bld_forms.py)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {floorBaker} from '../../web/src/domain/building/floor-bake.js';
import {TEMPLATE_VARIANT} from '../../web/src/domain/spatial/template-composition.js';
import {studioScene} from './studio_scene.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const library = JSON.parse(fs.readFileSync(ROOT + '/app/data/spatial/library.json'));
const spec = JSON.parse(fs.readFileSync(process.argv[2] || ROOT + '/output/vertical-standard/bld_floors.json'));
const OUT = process.argv[3] || ROOT + '/app/web/src/building/bake-standard.js';

const baker = floorBaker(library), tpl = [];
for (const fl of spec.floors) {
  const {scene, dropped} = studioScene({id: 'std-' + fl.id, title: fl.name, vertical: fl.vid, industry: fl.ind, style: fl.style, storey: true, width: fl.w, depth: fl.d,
    rooms: fl.rooms.map(r => ({...r, geometry: r.geo}))}, library);
  const floor = baker.scene(scene, {id: fl.id, ind: fl.ind, name: `표준 · ${fl.name}`, lay: 'std', v: TEMPLATE_VARIANT, sign: fl.sign});
  tpl.push(floor);
  const count = id => scene.objects.filter(o => o.roomId === id && o.assetId.startsWith('product:')).length;
  console.log(fl.id, fl.rooms.map(r => `${r.name}:${count(r.id)}`).join(' | '), `objs ${floor.objs.length} ppl ${floor.ppl.length}`, dropped.length ? 'dropped: ' + dropped.join(', ') : '');
}
const {assets, recipes, poses} = baker;
const raw = JSON.stringify({v: 4, src: `winmate-spatial-1 · library ${library.sourceHash} · geometry v${library.geometryVersion} · 표준 건물 조감도`, assets, recipes, poses, tpl});
const b64 = zlib.gzipSync(Buffer.from(raw), {level: 9}).toString('base64');
fs.writeFileSync(OUT, `// 생성 파일 — 표준 건물 조감도 층(lay 'std'). 샘플 버티컬 시나리오의 업종별 표준 제안서 중 공간이 6개를 넘는 업종 8개의
// 공간을 층마다 나눠(공간 중복 없음) 공간 조감도 엔진으로 조립해 구운 것. 직접 고치지 않는다 — app/scripts/vertical_standard/README.md.
// 형식은 bake.b64와 같고(자산 번호는 이 데이터 안에서), data.js가 기본 데이터 뒤에 붙인다. gzip + base64.
export const STANDARD_BAKE = '${b64}';
`);
console.log(JSON.stringify({floors: tpl.length, assets: assets.length, recipes: Object.keys(recipes).length, poses: Object.keys(poses).length, json: raw.length, b64: b64.length}));
