// 공간 성격별 설계(구성 6) — 가구 · 제품의 자리와 그 공간에 있을 법한 사람의 수 · 행동을 한곳에서 정한다.
//   좌표는 방의 뒤 왼쪽 모서리에서 잰 미터(기본 6.8 × 5.78m), 문은 앞쪽 가운데다. 도구는 space-compose.js 의 r.*
//   규칙: 사람은 그 공간의 제품을 쓴다 · 인원은 공간 특성대로(기계실 1명, 강당 열 명 남짓) · 함께 쓰는 것만 붙인다(r.zone).
//   제품은 제품군으로만 부른다 — 어떤 모델이 들어와도 같은 자리에 놓이고, 그 공간에 없는 제품군은 건너뛴다.
import {BEDROOM_PLANS} from './plans/rooms.js';
import {WORK_PLANS} from './plans/work.js';
import {PUBLIC_PLANS} from './plans/public.js';
import {DINING_PLANS} from './plans/dining.js';
import {STAGE_PLANS} from './plans/stage.js';
import {CARE_PLANS} from './plans/care.js';
import {RETAIL_PLANS} from './plans/retail.js';
import {FIELD_PLANS} from './plans/field.js';
import {PACK_PLANS} from './plans/packs.js';
const PLANS={...BEDROOM_PLANS,...WORK_PLANS,...PUBLIC_PLANS,...DINING_PLANS,...STAGE_PLANS,...CARE_PLANS,...RETAIL_PLANS,...FIELD_PLANS,...PACK_PLANS};
export const STAGED_CHARACTERS=Object.keys(PLANS);
/** 좌석 수를 정한 방이 성격 설계로는 모자랄 때 쓰는 기본 설계 */
export const SEATING_PLAN={office:'open-office',study:'study-room',classroom:'classroom',meeting:'meeting-room'};
export function composeSpace(r,{character}={}){
 const plan=PLANS[character||r.room.character]||PLANS['office-lounge'];
 plan(r);
 if(r.capacity){
  const seats=r.inRoom().filter(o=>['chair','taskchair'].includes(r.assets[o.assetId].kind)).length;
  if(['office','study','classroom','meeting'].includes(r.room.kind)&&seats<r.capacity)throw Object.assign(new Error(`${r.room.name}: ${seats}석만 들어가요. ${r.capacity}석이 필요하면 면적을 늘려 주세요.`),{shortSeats:true});
 }
 r.rest();
}
