import sets from './solution_sets.json' with { type: 'json' };
import contexts from './solution_contexts.json' with { type: 'json' };
import { stagedPhoto } from './solution_photos.js';
import { LEGACY_IMG } from './legacy_img.js';
import { drawSolutionMap } from './solution_maps.js';
import { drawEditorial } from './solution_editorial.js';
import { drawEquipment, drawEquipmentFixed, equipmentArea, equipmentGroups, equipmentSignature } from './solution_equipment.js';
import { productSlots, productPhoto, boundProduct, equipmentRole, productNames, productMessage } from './solution_products.js';
import { SOLUTION_THEME } from './solution_palette.js';
import { markSlotModes } from './layout_slot_modes.js';
import { applyLibraryHtml, layoutLibraryEntry } from './layout_library.js';

export { equipmentPoints } from './solution_equipment.js';

export { PRODUCT_TEXT_START, productTextEnd } from './solution_products.js';
export const SOLUTION_SETS = sets;
export const SOLUTION_CONTEXTS = contexts;
export const choiceKey = (set,context) => set.key+'_'+context.id;
export function matchesSolutionProduct(set,p,context) {
  const related=context?.categories ? context.categories.includes(p.sc) : set.products.includes(p.id) || set.categories.includes(p.sc);
  return related && (!set.devicePattern || new RegExp(set.devicePattern,'i').test(p.name));
}
const samplePool=sets.flatMap(s=>s.samples), productExamples=new Map();
for (const set of sets) for (const context of [null,...contexts[set.key]]) {
  const eligible=context?[...(context.samples || []),...set.samples,...samplePool].filter(p=>matchesSolutionProduct(set,p,context)):set.samples;
  const examples=[...new Map(eligible.map(p=>[p.id,p])).values()];
  const firstByRole=new Map();
  for (const p of examples) {
    const role=equipmentRole(set,p).id;
    if (!firstByRole.has(role)) firstByRole.set(role,p);
  }
  const order=[...new Map([...(context?.samples || []),...firstByRole.values(),...examples].map(p=>[p.id,p])).values()];
  productExamples.set(context?choiceKey(set,context):set.key,order.slice(0,4));
}
export const solutionSamples = (set,context) => productExamples.get(context?choiceKey(set,context):set.key);
export const solutionId = (set,type,context) => 'L_SSET_'+set.key.toUpperCase()+'_'+(context?context.id.toUpperCase()+'_':'')+type;
export const PRODUCT_CAPACITY = 4;
const {ink:INK,body:BODY,muted:MUTED,white:WHITE}=SOLUTION_THEME;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const rect = (x,y,w,h) => `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;`;
const names = { INTRO:'솔루션 소개', MAP:'운영 구성도', SYSTEM:'시스템 연결 구성' };
export function sheetName(type,set) {
  if (type==='SYSTEM' && set?.diagram?.title) return set.diagram.title;
  return names[type] || '솔루션 특장점 · 제품 ' + type.slice(1) + '개';
}

function canvas() {
  const text=[], images=[], fragments=[];
  const box=(x,y,w,h,color,r=0)=>fragments.push(`<div style="${rect(x,y,w,h)}background:${color};border-radius:${r}px"></div>`);
  const arrow=(x,y,direction,color)=>{
    const tips={right:'0 0,100% 50%,0 100%',left:'100% 0,0 50%,100% 100%',up:'0 100%,50% 0,100% 100%',down:'0 0,50% 100%,100% 0'};
    fragments.push(`<div data-solution-arrow="${direction}" style="${rect(x-4,y-4,8,8)}background:${color};clip-path:polygon(${tips[direction]})"></div>`);
  };
  function words(i,value,x,y,w,h,size,{weight=500,color=INK,align='left',line=1.35,tracking=0,flow=false,centerY=false}={}) {
    text[i]=value;
    const role=size>=38?'title':size>=23?'heading':size<=16?'label':'body';
    const place=flow?'position:relative;min-width:0;max-width:100%;flex-shrink:0;':rect(x,y,w,h);
    fragments.push(`<div data-tb="${i}" data-type-role="${role}" style="${place}${centerY?'display:grid;align-content:center;':''}font-size:${size}px;font-weight:${weight};color:${color};text-align:${align};line-height:${line};letter-spacing:${tracking}px">${esc(value)}</div>`);
  }
  function picture(pic,x,y,w,h,kind,index=images.length,flowStyle='') {
    const file=pic.detailSrc || pic.src, src=LEGACY_IMG[file] || file, hint=pic.alt || pic.name;
    const i=index;
    const cut=kind==='cut', whole=!cut && pic.fit==='contain';
    // The actual picture, including its round corners, follows the publisher's aspect ratio.
    if (whole && pic.width && pic.height) {
      const scale=Math.min(w/pic.width,h/pic.height);
      const iw=pic.width*scale, ih=pic.height*scale;
      x+=(w-iw)/2; y+=(h-ih)/2; w=iw; h=ih;
    }
    images[i]={kind,hint,area:w*h};
    const address=src?.includes('.json#')?`data-fill="${esc(src)}"`:`src="${esc(src)}"`;
    const position=!cut && pic.focus?`object-position:${pic.focus[0]}% ${pic.focus[1]}%; `:'';
    const image=src?`<img ${address} alt="${esc(hint)}" style="width:100%;height:100%;display:block;border-radius:inherit;${position}object-fit:${cut||whole?'contain':'cover'}">`:'';
    fragments.push(`<div data-img="${i}" data-slot="Photo" data-kind="${kind}" data-hint="${esc(hint)}" style="${flowStyle || rect(x,y,w,h)}overflow:hidden;border-radius:${cut?12:16}px;${cut?'background:'+WHITE:''}">${image}</div>`);
  }
  function open(attributes,f,style='') {
    fragments.push(`<div ${attributes} style="${rect(f.x,f.y,f.w,f.h)}${style}">`);
  }
  const close=()=>fragments.push('</div>');
  function label(value,x,y,w,h,size,color) {
    fragments.push(`<div data-equipment-label="" style="${rect(x,y,w,h)}display:grid;align-content:center;font-size:${size}px;line-height:1.2;font-weight:720;color:${color}">${esc(value)}</div>`);
  }
  return {text,images,fragments,box,words,picture,arrow,open,close,label};
}

function heading(c,set,type,context) {
  const theme=SOLUTION_THEME;
  const count=type.startsWith('P')?Number(type.slice(1)):0;
  const section=count?'특장점과 제안 제품':sheetName(type,set);
  const subject=context?set.name+' · '+set.composition.subject:set.composition.subject;
  if(type==='INTRO' && set.composition.intro==='cloud'){
    c.words(0,subject+'  /  '+section,58,54,452,35,16,{color:theme.accent,weight:730});
    c.words(1,set.name,55,116,463,87,53,{weight:760,tracking:-1.7,line:1.18});
    c.words(2,set.summary,59,217,438,193,29,{color:BODY,weight:560,line:1.46,tracking:-.3});
    return;
  }
  c.words(0,subject+'  /  '+section,58,28,1120,29,16,{color:theme.accent,weight:730});
  c.words(1,context?.name || set.name,56,65,1168,65,45,{weight:760,tracking:-1.4,line:1.23});
  if(type==='SYSTEM') c.words(3,set.diagram.headline,59,131,1160,52,24,{weight:590,color:BODY});
  else {
    const line=context?context.headline:type==='MAP'?set.architecture.headline:count?set.productLead:set.summary;
    c.words(2,line,59,133,1162,count?50:56,type==='INTRO'?20:23,{weight:type==='INTRO'?480:590,color:BODY,line:1.3});
  }
}

function introduction(c,set,t,photo) {
  const points=set.features.map((title,i)=>({title,body:set.featureDetails[i],titleSlot:3+i,bodySlot:6+i}));
  drawEditorial(c,set.composition.intro,points,t,photo);
}

function system(c,set,t,photo) {
  const points=set.diagram.callouts.map(([title,body],i)=>({title,body,titleSlot:4+i*2,bodySlot:5+i*2}));
  drawEditorial(c,set.composition.system,points,t,photo);
}

function products(c,set,type,count,t,context,photo) {
  c.open('data-solution-fixed=""',{x:0,y:0,w:1280,h:720});
  heading(c,set,type,context);
  drawEquipmentFixed(c,set,context,count,photo,t);
  c.close();
  const samples=solutionSamples(set,context).slice(0,count);
  const groups=equipmentGroups(set,context,samples);
  c.open('data-solution-equipment="" data-equipment-area="'+(context?.placement || set.composition.equipment)+'" data-equipment-assignment="'+equipmentSignature(groups)+'" data-equipment-selection="'+esc(samples.map(p=>p.id).join('|'))+'"',equipmentArea(set,context));
  drawEquipment(c,set,context,samples,t,groups);
  c.close();
}

// A DSS swap can change the physical role without changing the number of slots.
// Product edits are applied to the original slot numbers immediately after rendering.
export function reflowSolutionEquipment(root,set,context,count,ov,catalog,text=ov?.t) {
  const section=root.querySelector('[data-solution-equipment][data-equipment-area]');
  if (!section || !set) return;
  const samples=solutionSamples(set,context).slice(0,count);
  const bound=samples.map((sample,i)=>{
    const slot=productSlots(count,i);
    return boundProduct(catalog,ov?.t,ov?.img?.[i],slot) || sample;
  });
  const selection=bound.map(p=>p.id).join('|');
  // Edited names and messages can wrap differently even when the device IDs stay put.
  // Rich text is restored by applyOverrides after the layout has been sized.
  const plain=value=>typeof value==='string'?value:value?.html?.replace(/<[^>]*>/g,' ');
  const names=productNames(bound);
  const values=bound.map((p,i)=>{
    const slot=productSlots(count,i);
    const image=ov?.img?.[i];
    const hasPicture=!image?.hidden && !!(image?.src || image?.ref || p.detailSrc || p.src || productPhoto(p));
    return {name:plain(text?.[slot.name]) ?? names[i],role:plain(text?.[slot.role]) ?? productMessage(set,p,context),hasPicture};
  });
  const edited=values.some((v,i)=>v.name!==names[i] || v.role!==productMessage(set,bound[i],context) || !v.hasPicture);
  const copyKey=edited?JSON.stringify(values):'';
  if (section.dataset.equipmentSelection===selection && (section.dataset.equipmentCopy || '')===copyKey) return;
  const f=solutionId(set,'P'+count,context);
  if (layoutLibraryEntry(f).design?.html) return;
  const groups=equipmentGroups(set,context,bound);
  const products=bound.map((p,i)=>p.src?p:{...p,src:productPhoto(p,ov?.img?.[i]?.src)});
  const c=canvas();
  drawEquipment(c,set,context,products,SOLUTION_THEME,groups,values);
  section.innerHTML=applyLibraryHtml(f,markSlotModes(f,c.fragments.join('')));
  section.dataset.equipmentAssignment=equipmentSignature(groups);
  section.dataset.equipmentSelection=selection;
  section.dataset.equipmentCopy=copyKey;
}

function layout(set,type,context=null) {
  const count=type.startsWith('P')?Number(type.slice(1)):0;
  const theme=SOLUTION_THEME, c=canvas(), photo=stagedPhoto(set,type,context);
  if (count) products(c,set,type,count,theme,context,photo);
  else {
    heading(c,set,type,context);
    if(type==='MAP') drawSolutionMap(c,set,theme,photo);
    else if(type==='INTRO') introduction(c,set,theme,photo);
    else system(c,set,theme,photo);
  }
  const foot=`<div data-pgno="" style="${rect(1170,688,53,20)}text-align:right;font-size:13px;color:${MUTED}">1</div>`;
  const composition=count?(context?.placement||set.composition.equipment):set.composition[type==='INTRO'?'intro':type==='SYSTEM'?'system':'map'];
  // Legacy photo-strip expansion would push pictures past their deliberately inset panel edges.
  const html=`<div data-layout-redesign="1" data-solution-composition="${composition}" data-solution-set="${set.key}" data-solution-products="${count}"${context?' data-solution-context="'+context.id+'"':''} style="width:1280px;height:720px;position:relative;overflow:hidden;background:#FFFFFF;color:${INK};font-family:'Noto Sans KR',sans-serif;word-break:keep-all;overflow-wrap:anywhere">${c.fragments.join('')}${foot}</div>`;
  // Saved system slides still address their headline and callouts by the original slot IDs.
  const text=c.text.filter(value=>value!=null);
  const f=solutionId(set,type,context), section=sheetName(type,set), title=[set.name,context?.name,section].filter(Boolean).join(' · ');
  const meta={f,c:'ST',cv:'ST_VS',code:f.slice(2).replaceAll('_','-'),name:title,
    when:context?context.deployment:count?'솔루션의 특장점과 각 제품이 맡는 역할을 설명할 때':set.name+' · '+section,
    g:'솔루션 제안',p:'solution',p2:count?'products':null,ind:context?.verticals[0]?.split('_')[0].toUpperCase() || null,...(context?{inds:[...new Set(context.verticals.map(id=>id.split('_')[0].toUpperCase()))],verticals:context.verticals,solutionContext:choiceKey(set,context)}:{}),sol:set.ids[0],pc:count,req:count?['products','solutions']:['solutions'],
    prods:count?solutionSamples(set,context).slice(0,count).map(p=>p.id):[],sols:set.ids,phs:[],ph:0,hl:title,txt:text.join(' '),eb:'솔루션 제안',foot:'',sample:set.name,nT:text.length,nI:c.images.length,
    ik:c.images.map(i=>i.kind),ih:c.images.map(i=>i.hint),pv:[],pf:c.images.reduce((sum,i)=>sum+i.area,0)/(1280*720),
    sources:[...new Set([set.source,photo.source,...(set.references || []),type==='SYSTEM'?set.diagram.source:null,...(context?.sources || [])].filter(Boolean))]};
  return {meta,html};
}

export function solutionTypes(set) {
  return ['INTRO','MAP',...(set.diagram?['SYSTEM']:[]),...Array.from({length:Math.min(set.samples.length,PRODUCT_CAPACITY)},(_,i)=>'P'+(i+1))];
}
export function contextTypes(set,context) {
  return solutionSamples(set,context).map((_,i)=>'P'+(i+1));
}
const layouts=sets.flatMap(set=>[
  ...solutionTypes(set).map(type=>layout(set,type)),
  ...contexts[set.key].flatMap(context=>contextTypes(set,context).map(type=>layout(set,type,context))),
]);
export const SOLUTION_META=layouts.map(x=>x.meta);
export const SOLUTION_HTML=Object.fromEntries(layouts.map(x=>[x.meta.f,x.html]));
