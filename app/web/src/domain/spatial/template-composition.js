// Presentation templates keep real object dimensions while reducing empty floor.
// 5 (2026-11-16): each space gets its own character — furniture plan, props and people by space name and industry.
// 6 (2026-12-23): 의미 묶음 단위 배치 · 제품 사용 연출(space-compose.js · space-plans.js). 크기는 예전 소형 하나로 통일한다.
export const TEMPLATE_COMPOSITION_VERSION=6;
export const TEMPLATE_VARIANT='compact';
export const TEMPLATE_ROOM={width:6.8,depth:5.78};
/** 라이브러리가 대표로 쓰는 크기 — 지금은 하나뿐이고, 얼려 둔 예전 라이브러리는 표준이다 */
export const mainVariant=library=>library?.templateDefaults?.variant||'standard';
/** 예전 표준 · 확장 크기 템플릿 id → 지금 하나뿐인 크기의 id. 저장된 입력 · 주소가 예전 id 를 가리켜도 같은 공간이 열린다. */
export const currentTemplateId=id=>typeof id==='string'?id.replace(/-(standard|spacious)$/,'-'+TEMPLATE_VARIANT):id;
export const DEFAULT_TEMPLATE_ROOMS=6;
export function roomGridColumns(count){
 if(count<=3)return Math.max(1,count);
 if(count===4)return 2;
 if(count%4===0&&count>6)return 4;
 return 3;
}
export function templateDimensions(count,room=TEMPLATE_ROOM){
 const cols=roomGridColumns(count),rows=Math.ceil(count/cols);
 return {width:Number((cols*room.width+(cols-1)*.22).toFixed(4)),depth:Number((rows*room.depth+(rows-1)*1.8).toFixed(4))};
}
// Related functions share one overview tile; their original individual templates
// and source/product references stay available when explicitly selected.
const pairs={FB:['fb-3','fb-4'],RT:['rt-2','rt-1'],SV:['sv-hero','sv-4'],HT:['ht-6','ht-5'],TP:['tp-2','tp-3'],VN:['vn-1','vn-6'],AD:['ad-4','ad-5'],OF:['of-5','of-6'],RS:['rs-3','rs-5'],ID:['id-hero','id-2'],ED:['ed-2','ed-3'],PB:['pb-6','pb-5'],MD:['md-hero','md-1'],MF:['mf-4','mf-5'],FN:['fn-1','fn-4'],OE:['oe-hero','oe-5']};
const sourceSpaces=room=>room.includedSpaces||[structuredClone(room)];
export function sixRoomOverview(rooms,industry){
 const result=structuredClone(rooms);
 const merge=(keep,fold)=>{
  const a=result.find(r=>r.key===keep),b=result.find(r=>r.key===fold);if(!a||!b)return false;
  a.includedSpaces=[...sourceSpaces(a),...sourceSpaces(b)];a.productIds=[...new Set([...(a.productIds||[]),...(b.productIds||[])])];
  if(a.equipment&&b.equipment){
    // A merged room only inherits equipment compatible with the retained use.
    // 기계실에 세탁기 · 에어드레서가, 세탁실에 실외기가 들어가지 않게 — 설비실은 설비실하고만 합친다
    const mechanical=r=>r.spaceProfile==='mechanical';
    const compatible=a.kind==='utility'&&b.kind==='utility'&&mechanical(a)===mechanical(b)?b.equipment:
      a.spaceProfile==='ward'&&b.spaceProfile==='nursing'?b.equipment.filter(e=>e.quantity==='workstations'):
      ['study','library'].includes(a.spaceProfile)&&b.spaceProfile==='administration'?b.equipment.filter(e=>e.productId==='sg_g000181555'):[];
    a.equipment=[...a.equipment,...compatible.filter(e=>!a.equipment.some(p=>p.productId===e.productId))];
    a.productIds=a.equipment.map(e=>e.productId);
  }
  result.splice(result.indexOf(b),1);return true;
 };
 if(result.length>DEFAULT_TEMPLATE_ROOMS&&pairs[industry])merge(...pairs[industry]);
 while(result.length>DEFAULT_TEMPLATE_ROOMS){
  const a=result.find(r=>result.some(s=>s!==r&&s.kind===r.kind))||result[0],b=result.find(r=>r!==a&&r.kind===a.kind)||result.at(-1);merge(a.key,b.key);
 }
 return result;
}
export function evenRoomSubset(rooms,count){
 const wanted=Math.min(rooms.length,Math.max(2,Math.ceil(count/2)*2));return structuredClone(rooms.slice(0,wanted));
}
