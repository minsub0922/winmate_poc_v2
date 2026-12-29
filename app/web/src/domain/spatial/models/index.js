// 실물처럼 다시 지은 가구 모형 — 가구 id → 부품(미터). geometry.js 가 같은 id 의 예전 부품 대신 쓴다.
import {MODELS as seats} from './seats.js';
import {MODELS as lounge} from './lounge.js';
import {MODELS as desks} from './desks.js';
import {MODELS as tables} from './tables.js';
import {MODELS as storage} from './storage.js';
import {MODELS as carts} from './carts.js';
import {MODELS as kitchen} from './kitchen.js';
import {MODELS as fixtures} from './fixtures.js';
import {MODELS as venue} from './venue.js';
import {MODELS as structures} from './structures.js';
/** 크기를 일부러 바꾼 모형 — 나머지는 다시 지어도 원래 치수(±2cm)를 지킨다. surgical-light: 천장 선까지 닿는 내림 봉(+0.10m) · booth-canopy: 아래 줄 참고 */
export const RESIZED_MODELS=new Set(['surgical-light','booth-canopy']); // booth-canopy: 직원을 가리던 앞 띠를 낮은 처마로, 깊이는 창구 직원 위까지만(높이 −0.18m · 깊이 −0.65m)
export const FURNITURE_MODELS={...seats,...lounge,...desks,...tables,...storage,...carts,...kitchen,...fixtures,...venue,...structures};
