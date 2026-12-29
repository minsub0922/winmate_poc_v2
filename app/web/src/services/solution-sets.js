// Bind the same catalogue sheets the administrator previews. Product families indicate proposal
// equipment, not certification of a particular hardware/firmware combination.
import { stagedPhoto } from '../domain/templates/solution_photos.js';
import { isSolutionScenario } from '../domain/templates/removed_solution_scenarios.js';
import { P, IMAGE_DB } from './catalog.js';
import { divider } from '../domain/templates/toc_templates.js';
import { reqText } from './search.js';
import { getBootstrap } from '../api/bootstrap.js';
import { layoutDssImpact } from '../domain/slides/dss-impact.js';
import { parseCross } from '../domain/templates/cross_vertical.js';
import { dssOf } from './dss.js';
import { SOLUTION_SETS, SOLUTION_CONTEXTS, choiceKey, solutionSamples, matchesSolutionProduct, solutionId, PRODUCT_CAPACITY, sheetName } from '../domain/templates/solution_layouts.js';
import { PRODUCT_TEXT_START, productNames, isCatalogueName, isCatalogueMessage, productMessage, productPhoto, productSlots, productTextEnd } from '../domain/templates/solution_products.js';

const byId = new Map(SOLUTION_SETS.flatMap(set => set.ids.map(id => [id,set])));
const byKey = new Map(SOLUTION_SETS.map(set => [set.key, set]));
const picture = new Map(IMAGE_DB.map(im => [im.pid, im.src]));
// Use the detailed industry selected for this deck. A cross-industry proposal can use
// any of its explicit verticals. Switching a space plan supersedes an older single vertical.
export function solutionVerticals(proposal,part,preview) {
  const chosen=preview || proposal.spacePlan?.vertical?.id || proposal.layoutPlan?.vertical || part?.agent?.vertical || proposal.layoutRec?.vertical;
  const cross=proposal.layoutPlan?.cross || proposal.layoutRec?.cross;
  if(!preview && Array.isArray(cross) && (!chosen || cross.includes(chosen))) return cross;
  return chosen ? parseCross(chosen) || [chosen] : [];
}

function selectedSets(proposal) {
  const ids=[...(proposal.ctx?.solutions || []),...(proposal.ctx?.products || []).filter(id=>P[id]?.dssKind==='solution')];
  return new Set(ids.map(id=>byId.get(id) || byId.get(P[id]?.dssSame)).filter(Boolean));
}

function approvedCases(proposal,part,preview) {
  const choices=getBootstrap().layout_presets?.solutionChoices || {};
  const sets=selectedSets(proposal), industries=solutionVerticals(proposal,part,preview);
  const result=new Map([...sets].map(set=>[set,[]]));
  if(!Object.keys(choices).length) return result;
  const spaces=(proposal.spacePlan?.spaces || []).flatMap(s=>[s.name,s.note]);
  const situation=[reqText(proposal),proposal.spacePlan?.scope,...spaces].filter(Boolean).join(' ').toLowerCase().replace(/\s+/g,'');
  for(const set of sets) {
    const approved=SOLUTION_CONTEXTS[set.key].filter(c=>['products','both'].includes(choices[choiceKey(set,c)]));
    const supported=new Set();
    const mentioned=c=>c.cues.some(cue=>situation.includes(cue));
    for(const id of industries){
      const available=approved.filter(c=>c.verticals.includes(id));
      const hits=available.filter(mentioned);
      for(const c of hits.length?hits:available) supported.add(c);
    }
    if(!industries.length && proposal.ind) {
      for(const c of approved) if(mentioned(c) && c.verticals.some(id=>id.split('_')[0].toUpperCase()===proposal.ind)) supported.add(c);
    }
    result.set(set,approved.filter(c=>supported.has(c)));
  }
  return result;
}

// Rebind only when selected equipment, solutions or the actual applicable cases change.
export function solutionSelectionKey(proposal,part) {
  const cases=Array.from(approvedCases(proposal,part),([set,rows])=>[set.key,...rows.map(c=>c.id)]);
  return JSON.stringify([proposal.ctx?.products,proposal.ctx?.solutions,cases]);
}

/** 고른 제품 · 솔루션이 바뀐 뒤, 지금 놓인 솔루션 장 가운데 다시 맞춰야 하는 장에 표시(dssImpact)를 남긴다 — 장은 바꾸지 않는다 */
export function markSolutionDssChanges(proposal, part, before, after) {
  const desired = solutionSheets(proposal, part), byId = new Map(desired.map(sheet => [sheet.solutionKey, sheet]));
  const order = sheets => JSON.stringify(sheets.filter(s => s.solutionKey && s.solutionKey !== 'divider').map(s => [s.solutionKey, s.f]));
  for (const sheet of part.layouts) {
    if (!sheet.solutionKey) continue;
    const next = byId.get(sheet.solutionKey);
    const affected = sheet.solutionKey === 'divider' ? order(part.layouts) !== order(desired) : !next || sheet.f !== next.f || JSON.stringify(sheet.productIds) !== JSON.stringify(next.productIds);
    const impact = affected && layoutDssImpact(before, after, part, sheet, 'solution');
    if (impact) sheet.dssImpact = impact; else delete sheet.dssImpact;
  }
}

function sourceNotes(set,type,products=[],context) {
  const catalog=(directory,page)=>'https://samsung.aiibook.net/b2b/access/ecatalogt.php?Dir='+directory+'&start='+page;
  const pages=Object.entries(set.catalogPages).slice(0,3).map(([directory,positions])=>catalog(directory,positions[0]));
  const equipment=products.filter(Boolean).map(p=>p.url || (p.cdir && p.cpage && catalog(p.cdir,p.cpage)));
  const pictureSource=stagedPhoto(set,type,context).source;
  return [...new Set([set.source,...(set.references || []),...(context?.sources || []),...pages,pictureSource,type==='SYSTEM'?set.diagram.source:null,...equipment].filter(Boolean))].join('\n');
}

export function solutionSheets(proposal, part = null, previewVertical = null) {
  const selected=approvedCases(proposal,part,previewVertical);
  const sets=new Set(selected.keys());
  const dss=dssOf(proposal);
  const products = [...new Set(dss.products)].map(id=>P[id]).filter(Boolean);
  const sections = [];
  for (const set of sets) {
    const sheet=(type,context=null,ov={t:{},img:{}},equipment=[])=>({
      f:solutionId(set,type,context),role:[set.name,context?.name,sheetName(type,set)].filter(Boolean).join(' · '),
      ov:{...ov,notes:sourceNotes(set,type,equipment,context)},
      solutionKey:[set.key,context?.id,type].filter(Boolean).join(':'),
    });
    sections.push(sheet('INTRO'),sheet('MAP'));
    if (set.diagram) sections.push(sheet('SYSTEM'));
    const cases=selected.get(set);
    for (const context of cases.length?cases:[null]) {
      const related=products.filter(p=>matchesSolutionProduct(set,p,context));
      const capacity=Math.min(PRODUCT_CAPACITY,solutionSamples(set,context).length);
      const pages=Math.ceil(related.length/capacity);
      let at=0;
      for(let page=0; page<pages; page++) {
        const count=Math.ceil((related.length-at)/(pages-page));
        const group=related.slice(at,at+count),t={},img={};
        const names=productNames(group);
        group.forEach((p,i)=>{
          const slot=productSlots(count,i);
          t[slot.name]=names[i];
          t[slot.role]=productMessage(set,p,context);
          const src=productPhoto(p,picture.get(p.img));
          img[i]=src?{src,products:[p.id],name:p.name,fit:'contain',keep:true}:{hidden:true,intentional:true,products:[p.id]};
        });
        sections.push({...sheet('P'+count,context,{t,img},group),
          solutionKey:[set.key,context?.id,'products',String(page)].filter(Boolean).join(':'),productIds:group.map(p=>p.id)});
        at+=count;
      }
    }
  }
  if (!sections.length) return [];
  const parts = proposal.parts || [];
  const index = parts.findIndex(p => part ? p.id === part.id : p.agent?.toc === 'sol');
  const before = index < 0 ? [] : parts.slice(0,index);
  const page = 1 + before.reduce((n,p)=>n+(p.layouts?.length || 0),0);
  const rows = [];
  let from = page+1;
  for (const set of sets) {
    const count = sections.filter(s=>s.solutionKey.startsWith(set.key+':')).length;
    rows.push({label:set.name,from,to:from+count-1});
    from+=count;
  }
  if (rows.length>6) {
    const tail=rows.splice(5);
    rows.push({label:tail[0].label+' 외 '+(tail.length-1)+'개',from:tail[0].from,to:tail.at(-1).to});
  }
  const title=part?.name || '솔루션 제안';
  const div=divider({no:before.filter(p=>!p.deck).length+1,total:Math.max(1,parts.filter(p=>!p.deck).length),
    title,sub:sets.size+'개 솔루션', rows,photo:part?.agent?.solutionPhoto || stagedPhoto([...sets][0]).src,page});
  return [{f:div.o.f,ov:{t:div.o.t,img:div.o.img},role:div.role,solutionKey:'divider'},...sections];
}

// Rebuild only managed sheets. Keep hand-added pages, user edits to unchanged sheets,
// and stable UIDs across count changes. Empty selections stay empty until DSS changes.
export function syncSolutionPart(proposal, part, uid) {
  const old=part.layouts || [];
  const desired=solutionSheets(proposal,part);
  const previous=new Map(old.filter(x=>x.solutionKey).map(x=>[x.solutionKey,x]));
  // The same device may move to a different slot or page after a DSS removal.
  // Its handwritten purpose or replacement photograph belongs to that device.
  const priorDevices=new Map();
  const firstPageByContext=new Map();
  for (const page of old) if (page.solutionKey && page.productIds) {
    const scope=page.solutionKey.split(':products:')[0];
    if (!firstPageByContext.has(scope)) firstPageByContext.set(scope,page);
    page.productIds.forEach((id,i)=>priorDevices.set(scope+':'+id,{page,index:i,slot:productSlots(page.productIds.length,i)}));
  }
  const items=desired.map(sheet=>{
    const prior=previous.get(sheet.solutionKey);
    if (prior?.f===sheet.f && JSON.stringify(prior.productIds)===JSON.stringify(sheet.productIds)
      && (sheet.solutionKey!=='divider' || JSON.stringify(prior.ov)===JSON.stringify(sheet.ov))) return prior;
    if (sheet.productIds) {
      const scope=sheet.solutionKey.split(':products:')[0];
      const set=byKey.get(scope.split(':')[0]), context=SOLUTION_CONTEXTS[set.key].find(c=>c.id===scope.split(':')[1]);
      // A new continuation inherits the authored frame from this scenario. A surviving
      // page keeps its own edits. The reference picture follows the last device slot.
      const fixedSource=prior?.productIds ? prior : firstPageByContext.get(scope);
      if (fixedSource) {
        const oldCount=fixedSource.productIds.length, newCount=sheet.productIds.length;
        const oldEnd=productTextEnd(oldCount), newEnd=productTextEnd(newCount);
        for (const [slot,value] of Object.entries(fixedSource.ov?.t || {})) {
          const index=Number(slot);
          if (index < PRODUCT_TEXT_START) sheet.ov.t[index]=structuredClone(value);
          if (index >= oldEnd && index < oldEnd+3) sheet.ov.t[newEnd+index-oldEnd]=structuredClone(value);
        }
        if (Object.hasOwn(fixedSource.ov?.img || {},oldCount)) sheet.ov.img[newCount]=structuredClone(fixedSource.ov.img[oldCount]);
        if (fixedSource.ov?.bg) sheet.ov.bg=structuredClone(fixedSource.ov.bg);
      }
      if (prior?.productIds && prior.ov?.notes != null) {
        const oldSources=sourceNotes(set,'products',prior.productIds.map(id=>P[id]),context);
        if (prior.ov.notes!==oldSources && prior.ov.notes!==sourceNotes(set,'products',[],context)) sheet.ov.notes=prior.ov.notes;
      }
      sheet.productIds.forEach((id,i)=>{
        const saved=priorDevices.get(scope+':'+id);
        if (!saved) return;
        const target=productSlots(sheet.productIds.length,i);
        const oldText=saved.page.ov?.t || {}, device=P[id];
        const oldImage=saved.page.ov?.img?.[saved.index];
        const name=oldText[saved.slot.name], message=oldText[saved.slot.role];
        if (name!=null && !isCatalogueName(name,device)) sheet.ov.t[target.name]=name;
        if (message!=null && !isCatalogueMessage(set,device,context,message)) sheet.ov.t[target.role]=message;
        if (oldImage && (oldImage.hidden || oldImage.src || oldImage.ref)) sheet.ov.img[i]={...oldImage,products:[id]};
      });
    }
    return {...sheet,uid:prior?.uid || uid('l'),status:'done'};
  });
  // Manual pages keep their position relative to the nearest surviving authored page.
  let after=0;
  for (const x of old) {
    if (x.solutionKey) {
      const i=items.findIndex(s=>s.solutionKey===x.solutionKey);
      if (i>=0) after=i+1;
    } else if (!isSolutionScenario(x.f)) items.splice(after++,0,x);
  }
  if (items.length!==old.length || items.some((x,i)=>x!==old[i])) part.layouts=items;
  part.done=items.every(x=>x.status==='done');
  if (proposal.layoutPlan?.parts) proposal.layoutPlan.parts[part.id]=items.length?'done':'empty';
}

/** Renumber the existing chapter divider after a change elsewhere in the deck.
 * Moving/deleting a page manually is independent of rebinding the DSS selection. */
export function renumberSolutionPart(proposal,part) {
  const current=part.layouts.find(x=>x.solutionKey==='divider');
  if (!current) return;
  const groups=[];
  let page=1;
  for (const other of proposal.parts) {
    if (other.id===part.id) break;
    page+=other.layouts?.length || 0;
  }
  part.layouts.forEach((sheet,i)=>{
    if (!sheet.solutionKey || sheet.solutionKey==='divider') return;
    const set=sheet.solutionKey.split(':')[0], label=byKey.get(set)?.name;
    if (!label) return;
    if (groups.at(-1)?.label===label) groups.at(-1).to=page+i;
    else groups.push({label,from:page+i,to:page+i});
  });
  if (!groups.length) return;
  if (groups.length>6) {
    const tail=groups.splice(5);
    groups.push({label:tail[0].label+' 외 '+(tail.length-1)+'개',from:tail[0].from,to:tail.at(-1).to});
  }
  const body=proposal.parts.filter(p=>!p.deck);
  const div=divider({no:body.findIndex(p=>p.id===part.id)+1,total:body.length,title:part.name,
    sub:current.ov.t[3],rows:groups,photo:current.ov.img?.[0]?.src,page:page+part.layouts.indexOf(current)});
  if (div.o.f!==current.f || JSON.stringify(div.o.t)!==JSON.stringify(current.ov.t)) {
    current.f=div.o.f;
    current.ov.t=div.o.t;
  }
}

function scenarioPageFilter(part) {
  const toc=part.agent?.toc || part.toc;
  // The customer/space chapter uses the L_TOC_SCN families. Preserve any older
  // archived layouts intentionally placed there, too.
  const solutionChapter=toc==='sol' || (toc!=='value' && part.name!=='고객/공간 시나리오' &&
    (part.agent?.solutionSets || part.type==='solution' || part.name==='솔루션 제안' || part.layouts?.some(s=>s.solutionKey)));
  return sheet=>isSolutionScenario(sheet.f) && (solutionChapter || sheet.f.startsWith('L_SSET_'));
}

export function hasSolutionScenarios(proposal) {
  return proposal.parts?.some(part=>part.layouts?.some(scenarioPageFilter(part)));
}

export function removeSolutionScenarios(proposal) {
  let changed=false;
  for(const part of proposal.parts || []) {
    const stale=scenarioPageFilter(part);
    if(!part.layouts?.some(stale)) continue;
    part.layouts=part.layouts.filter(s=>!stale(s));
    if(part.layouts.length===1 && part.layouts[0].solutionKey==='divider') part.layouts=[];
    if(!part.layouts.length && proposal.layoutPlan?.parts) proposal.layoutPlan.parts[part.id]='empty';
    changed=true;
  }
  if(changed) for(const part of proposal.parts) if(part.layouts?.some(s=>s.solutionKey==='divider')) renumberSolutionPart(proposal,part);
  return changed;
}
