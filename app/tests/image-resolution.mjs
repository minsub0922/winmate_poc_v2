// 큰 칸에 새로 넣는 사진의 크기 규칙 — 칸의 절반이면 받고, 크기를 모르면 거르지 않는다. 이미 놓인 사진을 크기 때문에 숨기지 않는다. node app/tests/image-resolution.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { imageMeetsResolution as ok, minimumPhotoSize } from '../web/src/services/image-resolution.js';
const cover = { w: 640, h: 720, kind: 'space' };
assert.deepEqual(minimumPhotoSize(cover), { w: 320, h: 360 });
assert.equal(minimumPhotoSize({ w: 300, h: 200 }), null); assert.equal(minimumPhotoSize({ ...cover, kind: 'logo' }), null);
assert(ok({ w: 1180, h: 664 }, cover)); assert(ok({ w: 375, h: 500 }, cover)); assert(!ok({ w: 300, h: 500 }, cover));
assert(ok({ src: '크기를 모르는 사진' }, cover)); assert(!ok(null, cover), '읽지 못한 사진은 넣지 않는다');
const slide = fs.readFileSync(new URL('../web/src/domain/slides/Slide.jsx', import.meta.url), 'utf8');
assert(!/photo-visibility/.test(slide), '장을 그릴 때 사진을 숨기지 않는다');
console.log('PASS 사진 크기 규칙은 새로 고를 때만 쓰고, 놓인 사진은 숨기지 않는다');
