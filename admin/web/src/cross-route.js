// 「전체 파트」 팝업 — 제품 제안 (CV)의 시트(버티컬 조감도: 버티컬 2–4곳 · 버티컬별 제안: 그림 모양 × 공간 수, 버티컬 자료에 실제로 나오는 조합) 미리보기 자료 (사용자 지시 2026-12-08).
//   시트는 레이아웃 라이브러리에 있는 장(L_TOC_CVBIRD_* · L_TOC_CVPROP_*, build/toc/layouts.py)이라 서버 미리보기를 그대로 쓴다. RoutedSheets(space-route.jsx)의 load 로 넘긴다.
import { previewOf } from './layouts.jsx';
import { CROSS, CV_SHAPE, CV_PROP_SET, cvBirdId, cvPropId } from '../../../app/web/src/domain/templates/cross_vertical.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SHEETS = [
  ...range(CROSS.min, CROSS.max).map(n => ({ f: cvBirdId(n), per: n, name: `버티컬 조감도 · 버티컬 ${n}곳` })),
  ...['T', 'S', 'W'].flatMap(sh => CV_PROP_SET[sh].map(k => ({ f: cvPropId(k, sh), per: k, name: `버티컬별 제안 · ${CV_SHAPE.names[sh]} 건물 · 공간 ${k}곳` }))),
];
let promise = null;
/** f → { f, code, name, when, per, html } — 서버가 못 주면 html '' (미리보기 없음) */
export function loadCrossSheets() {
  if (!promise) {
    promise = Promise.all(SHEETS.map(x => previewOf(x.f).then(html => html, () => '').then(html => [x.f, { ...x, code: x.f.replace(/^L_/, '').replace(/_/g, '-'), when: '', html }])))
      .then(Object.fromEntries);
    promise.catch(() => { promise = null; });
  }
  return promise;
}
