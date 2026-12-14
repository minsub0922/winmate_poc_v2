import React from 'react';
import { stagedPhoto } from '../../../app/web/src/domain/templates/solution_photos.js';
import { divider } from '../../../app/web/src/domain/templates/toc_templates.js';
import { SOLUTION_SETS, SOLUTION_CONTEXTS, choiceKey, solutionSamples, solutionTypes, solutionId, sheetName } from '../../../app/web/src/domain/templates/solution_layouts.js';

export function SolutionSelect({ set,choose,count,setCount,vertical,chooseVertical,context,chooseContext,verticals,choices,onChoice }) {
  const cases=SOLUTION_CONTEXTS[set.key];
  const allowed=cases.filter(c=>!vertical || c.verticals.includes(vertical));
  const industries=new Set(cases.flatMap(c=>c.verticals));
  return <div className="lpx-sol-controls">
    <label className="lpx-ind"><span>솔루션</span><select aria-label="솔루션 제안 솔루션 선택" value={set.key}
      onChange={e=>choose(SOLUTION_SETS.find(s=>s.key===e.target.value))}>
      {SOLUTION_SETS.map(s=><option key={s.key} value={s.key}>{s.name}</option>)}
    </select></label>
    <label className="lpx-ind"><span>업종</span><select aria-label="솔루션 적용 업종" value={vertical} onChange={e=>chooseVertical(e.target.value)}>
      <option value="">전체 업종</option>
      {verticals.filter(v=>industries.has(v.id)).map(v=><option key={v.id} value={v.id}>{v.short || v.nm}</option>)}
    </select></label>
    <label className="lpx-ind"><span>적용 구성</span><select aria-label="솔루션 적용 구성" value={context?.id || ''} onChange={e=>chooseContext(e.target.value)}>
      <option value="">공통 제품 구성</option>
      {allowed.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select></label>
    <label className="lpx-ind"><span>제품</span><select aria-label="솔루션 장표 제품 수" value={count} onChange={e=>setCount(Number(e.target.value))}>
      {Array.from({length:solutionSamples(set,context).length+1},(_,n)=><option key={n} value={n}>{n}개</option>)}
    </select></label>
    {context && <label className="lpx-ind"><span>제안서 적용</span><select aria-label="업종별 제품 구성 사용" value={['products','both'].includes(choices[choiceKey(set,context)])?'products':''}
      onChange={e=>onChoice(choiceKey(set,context),e.target.value)}>
      <option value="">미사용</option><option value="products">부분고정셋</option>
    </select></label>}
  </div>;
}

export function solutionPreview(part,set,count,context) {
  const types=solutionTypes(set).filter(type=>!type.startsWith('P'));
  if(count) types.push('P'+count);
  const cover=divider({no:1,total:1,title:'솔루션 제안',sub:set.name,rows:[{label:set.name,from:2,to:types.length+1}],photo:part.coverPhoto || stagedPhoto(set).src,page:1});
  const slots=[{...part.slots.find(s=>s.fam==='L_VS_DIV'),f:cover.o.f,fs:[cover.o.f],ov:cover.o}];
  for (const type of types) {
    const fixed=!type.startsWith('P'), f=solutionId(set,type,fixed?null:context);
    slots.push({f,fam:f,fs:[f],step:slots.length+1,n:{min:1,max:1},tpls:part.tpls,role:sheetName(type,set),
      count:fixed?'고정셋':'부분고정셋 · DSS 제품 교체',fixed,content:fixed?'솔루션 원문':'제목·특장점·솔루션 이미지는 고정되고, 선택한 제품의 사진·이름·역할 설명은 제품 영역 안에서 재배치됩니다.'});
  }
  return {...part,slots,sheets:{min:slots.length,max:slots.length},solutionSet:true};
}
