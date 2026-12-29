// 공간 묶음(2026-12-28) — 새로 더한 공간들의 설계. 묶음 파일 하나가 그 분야 공간의 모든 것을 갖는다:
//   PLANS      공간 성격 → 가구 · 제품 · 사람의 배치(space-compose.js 의 도구 r.*)
//   CAST       공간 성격 → 핵심 인물(space-cast.js 와 같은 말)
//   INTERIORS  공간 성격 → 벽과 바닥의 마감(space-interiors.js 와 같은 말). wall 이 null 이면 벽이 없는 바깥이다
//   SCREENS    그림 종류 → 공간 성격들(screen-content.js 와 같은 말) — 디스플레이에 공간과 어긋나는 시연 화면이 뜨지 않게
//   DESKS      그림 종류 → 공간 성격들 — 책상 위 모니터에 띄울 그림(레이더 · 편집 화면 …)
//   ACTORS     자세 → 직종들(people-acts.js 와 같은 말) — 이 묶음에서만 더 필요한 사람
// 어떤 공간이 어떤 성격인지는 자료(app/data/spatial/space-additions.json)에 있다. 이 공간들만의 가구는 models/packs.js.
import * as hospital from './hospital.js';
import * as clinics from './clinics.js';
import * as learning from './learning.js';
import * as civic from './civic.js';
import * as travel from './travel.js';
import * as shops from './shops.js';
import * as pastime from './pastime.js';
import * as company from './company.js';
import * as media from './media.js';
import * as leisure from './leisure.js';
import * as sports from './sports.js';
import * as homes from './homes.js';
import * as industry from './industry.js';
import * as mixed from './mixed.js';
export const PACKS={hospital,clinics,learning,civic,travel,shops,pastime,company,media,leisure,sports,homes,industry,mixed};
const merge=key=>{const out={};for(const [pack,module]of Object.entries(PACKS))for(const [name,value]of Object.entries(module[key]||{})){if(out[name])throw new Error(`${pack}: ${key} ${name} 은(는) 다른 묶음에도 있습니다.`);out[name]=value;}return out;};
export const PACK_PLANS=merge('PLANS'),PACK_CAST=merge('CAST'),PACK_INTERIORS=merge('INTERIORS');
/** 벽이 없는 곳 — 인테리어에 벽이 없는 공간 성격 */
export const PACK_OUTDOORS=new Set(Object.keys(PACK_INTERIORS).filter(name=>!PACK_INTERIORS[name].wall));
/** 그 가운데 잔디 · 흙이 아닌 포장면 */
export const PACK_PAVED=new Set([...PACK_OUTDOORS].filter(name=>PACK_INTERIORS[name].floor[0]!=='grass'));
const join=key=>{const out={};for(const module of Object.values(PACKS))for(const [name,words]of Object.entries(module[key]||{}))out[name]=out[name]?out[name]+' '+words:words;return out;};
export const PACK_SCREENS=join('SCREENS'),PACK_ACTORS=join('ACTORS'),PACK_DESKS=join('DESKS');
