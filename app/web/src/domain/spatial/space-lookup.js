// 이름으로 공간 찾기 — 2026-12-28 에 더한 공간들은 이름이 곧 공간 성격이다("응급실"이면 er-bay).
//   정식 이름은 템플릿이 쓰고, 다른 이름(별칭)은 이름만 있는 공간 — 시작 팝업 · 명령 · 제안서에서 온 이름 — 에만 쓴다.
//   그 업종에 없는 이름이라도 뜻이 하나뿐이면(응급실 · 관제탑) 다른 업종에서도 그 공간이다. 두 업종에서 뜻이 다르면(카운터) 고르지 않고 이름 규칙(space-names.js)에 맡긴다.
//   다른 업종의 별칭은 이름 규칙이 모를 때만 본다 — 회사의 「서버실」은 데이터센터의 서버 홀이 아니라 통신실이다.
import {SPACE_NAMES,SPACE_ALIASES} from './space-lexicon.js';
/** 비교용 이름 — 띄어쓰기 · 구분 기호 · 괄호 · 대소문자를 무시한다 */
export const lexiconKey=name=>String(name||'').toLocaleLowerCase().replace(/[\s·・/,.()\[\]\-_&'’|]+/g,'');
// 자료는 업종 → 공간 성격 → '이름|이름|…' 이다. 처음 찾을 때 업종 → 이름 → 성격으로 뒤집는다
const turn=table=>Object.fromEntries(Object.entries(table).map(([industry,characters])=>[industry,new Map(Object.entries(characters).flatMap(([character,names])=>names.split('|').map(name=>[lexiconKey(name),character])))]));
let names,aliases,otherNames,otherAliases;
const shared=table=>{const out=new Map();for(const map of Object.values(table))for(const [key,character]of map)out.set(key,out.has(key)&&out.get(key)!==character?null:character);return out;};
function open(){
 if(names)return;
 names=turn(SPACE_NAMES);aliases=turn(SPACE_ALIASES);otherNames=shared(names);otherAliases=shared(aliases);
}
/** @param loose 이름만 있는 공간인가 — 그 업종의 별칭과 다른 업종의 정식 이름까지 찾는다 */
export function lexiconCharacter(name,industry,loose=false){
 const key=lexiconKey(name);if(!key)return null;open();
 return names[industry]?.get(key)||(loose?aliases[industry]?.get(key)||otherNames.get(key)||null:null);
}
/** 다른 업종의 별칭 — 이름 규칙으로도 알 수 없을 때 */
export function lexiconElsewhere(name){const key=lexiconKey(name);if(!key)return null;open();return otherAliases.get(key)||null;}
