// 공간 묶음(plans/packs.js)의 공간에만 있는 가구 · 장비 · 소품 — 정의와 모형(부품)을 한곳에 적는다. 모두 설계 자산이며 삼성 제품을 대신하지 않는다.
//   모형 짓는 도구는 furniture-kit.js, 정의 한 줄은 thing.js 의 thing(id, 이름, 종류, 분류, 업종, 공간, 설명, 부품, 더할 것).
import {OBJECTS as hospital} from './hospital.js';
import {OBJECTS as clinics} from './clinics.js';
import {OBJECTS as learning} from './learning.js';
import {OBJECTS as civic} from './civic.js';
import {OBJECTS as travel} from './travel.js';
import {OBJECTS as shops} from './shops.js';
import {OBJECTS as pastime} from './pastime.js';
import {OBJECTS as company} from './company.js';
import {OBJECTS as media} from './media.js';
import {OBJECTS as leisure} from './leisure.js';
import {OBJECTS as sports} from './sports.js';
import {OBJECTS as homes} from './homes.js';
import {OBJECTS as industry} from './industry.js';
import {OBJECTS as mixed} from './mixed.js';
import {OBJECTS as shared} from './shared.js';
import {OBJECTS as landmarks} from './landmarks.js';
export const PACK_ASSETS=[...shared,...landmarks,...hospital,...clinics,...learning,...civic,...travel,...shops,...pastime,...company,...media,...leisure,...sports,...homes,...industry,...mixed];
const seen=new Set();for(const a of PACK_ASSETS){if(seen.has(a.id))throw new Error('가구 id 가 두 번 적혀 있습니다: '+a.id);seen.add(a.id);}
export const PACK_RECIPES=Object.fromEntries(PACK_ASSETS.map(a=>[a.recipe,a.parts]));
