// The same role and stage assignment drives library samples, live DSS slides and PPTX.
// Keep the original DSS slot index even when two products change their visual order.
import { productNames, productMessage, productSlots, productTextEnd, equipmentRole } from './solution_products.js';

export function equipmentPoints(set,context) {
  if (!context) return set.equipment.steps;
  return context.stages.map(([title,body])=>[title,body ?? context.deployment]);
}

export function equipmentGroups(set,context,products) {
  const rules=set.equipment.groups;
  const assignments=products.map(p=>equipmentRole(set,p));
  return rules.map(rule=>({
    id:rule.id,label:context?.groupLabels?.[rule.id] || rule.label,stage:rule.stage,support:!!rule.support,
    indices:assignments.flatMap((r,i)=>r===rule?[i]:[]),
  })).filter(group=>group.indices.length).sort((a,b)=>Number(a.support)-Number(b.support));
}

export const equipmentSignature=groups=>groups.map(g=>g.id+'='+g.indices.join(',')).join('|');
const frame=(x,y,w,h)=>({x,y,w,h});
// Give each occupied role room for its heading, then distribute the remainder
// in proportion to its device count.
function roleWidths(width,groups,gap) {
  const usable=width-gap*(groups.length-1), base=Math.min(218,usable/groups.length);
  const remainder=usable-base*groups.length;
  const count=groups.reduce((sum,g)=>sum+g.indices.length,0);
  return groups.map(g=>base+remainder*g.indices.length/count);
}

function feature(c,points,count,i,f,t,{solid=false,inline=false,size=24,detail=19}={}) {
  const [title,body]=points[i], ink=solid?t.white:t.accent, text=solid?t.white:t.body;
  if (inline) {
    const head=Math.min(215,f.w*.30);
    c.words(3+i,title,f.x,f.y,head,f.h,size,{color:ink,weight:750,centerY:true,line:1.22});
    c.words(productTextEnd(count)+i,body,f.x+head+12,f.y,f.w-head-12,f.h,detail,{color:text,line:1.35,centerY:true});
  } else {
    const head=size*1.43;
    c.words(3+i,title,f.x,f.y,f.w,head,size,{color:ink,weight:750,line:1.25});
    c.words(productTextEnd(count)+i,body,f.x,f.y+head+4,f.w,f.h-head-4,detail,{color:text,line:1.38});
  }
}

// Count the wrapped lines before assigning space. The same layout must be generated
// without a browser for the library, and with the actual DSS names for a live slide.
function textWidth(text,size) {
  let em=0;
  for (const ch of text) em+=/\s/.test(ch)?.27:/[A-Z0-9]/.test(ch)?.63:/[\u0000-\u00ff]/.test(ch)?.51:1;
  return em*size;
}

function lines(text,width,size) {
  let rows=1, used=0;
  for (const word of text.split(/\s+/)) {
    const wordWidth=textWidth(word,size);
    if (used && used+size*.27+wordWidth>width) { rows++; used=0; }
    if (wordWidth>width) {
      const parts=Math.ceil(wordWidth/width);
      rows+=parts-1; used=wordWidth/parts;
    } else used+=(used?size*.27:0)+wordWidth;
  }
  return rows;
}

function deviceLayout(device,w,env) {
  const single=env.samples.length===1, narrow=w<305, compact=env.compact;
  const horizontal=w>440 && env.samples.length>=3;
  const photo=!device.hasPicture?0:single?104:horizontal?42:narrow?44:w<380?54:72;
  const photoH=!device.hasPicture?0:single?84:horizontal?34:narrow?43:w<380?50:60;
  const gap=!device.hasPicture?0:narrow?8:single?18:12;
  const textW=w-photo-gap-4;
  const nameSize=single?17:compact?14:narrow?15:16;
  const roleSize=single?19:compact?15:narrow?16:17;
  const textHeights=nameW=>{
    const roleW=horizontal?textW-nameW-12:textW;
    const nh=lines(device.name,nameW,nameSize)*nameSize*1.29;
    const rh=lines(device.role,roleW,roleSize)*roleSize*1.35;
    return horizontal?Math.max(nh,rh):nh+4+rh;
  };
  let nameW=textW, textH;
  if (horizontal) {
    // A catalogue bundle can have a much longer name than its message. Give
    // each its natural measure before considering another line of text.
    const natural=textWidth(device.name,nameSize)*1.04+5;
    for (const ratio of [.38,.46,.54,.62,.70,.76]) {
      const width=Math.min(natural,textW*ratio), height=textHeights(width);
      if (textH===undefined || height<textH) {nameW=width;textH=height;}
    }
  } else textH=textHeights(nameW);
  const height=Math.ceil(Math.max(photoH,textH))+12;
  return {photo,photoH,gap,horizontal,nameW,nameSize,roleSize,height};
}

// For at most four devices, compare the real space needed by a row, a list, and
// two rows. An incomplete row distributes its whole width among the remaining items.
function rowsOf(items,columns) {
  const rows=[];
  for (let i=0;i<items.length;i+=columns) rows.push(items.slice(i,i+columns));
  return rows;
}

function rolePlan(group,width,env) {
  const inset=env.compact?10:12, rowGap=env.compact?2:5, titleSize=15;
  // Several different roles can share a publishing lane. Beside a single
  // device, the role label can use the margin instead of adding another row.
  const sideLabel=env.compact && group.indices.length===1 && width>=510 && env.samples.length>=3
    ?Math.min(122,Math.max(88,Math.ceil(textWidth(group.label,titleSize)))):0;
  const cellX=inset+(sideLabel?sideLabel+10:0);
  const headingH=sideLabel?5:(env.compact?6:10)+Math.ceil(lines(group.label,width-2*inset,titleSize)*titleSize*1.25);
  const innerW=width-inset-cellX;
  let best;
  const columns=env.kind==='publish'?1:Math.min(2,group.indices.length,Math.max(1,Math.floor(innerW/235)));
  for (let cols=1;cols<=columns;cols++) {
    const rows=rowsOf(group.indices,cols).map(indices=>{
      const cellW=(innerW-(indices.length-1)*12)/indices.length;
      const cells=indices.map(i=>({i,layout:deviceLayout(env.devices[i],cellW,env)}));
      return {cells,cellW,height:Math.max(...cells.map(cell=>cell.layout.height))};
    });
    const content=rows.reduce((sum,row)=>sum+row.height,0)+rowGap*(rows.length-1);
    const labelH=sideLabel?lines(group.label,sideLabel,titleSize)*titleSize*1.25:0;
    const height=headingH+Math.max(content,labelH)+10;
    if (!best || height<best.height) best={group,width,inset,cellX,sideLabel,headingH,rowGap,rows,height};
  }
  return best;
}

function layoutRoles(groups,area,env) {
  const bridge=['desk','process'].includes(env.kind);
  const gap=bridge?25:10, rowGap=env.compact?4:8;
  let best;
  const columns=env.kind==='publish'?1:Math.min(groups.length,Math.max(1,Math.floor(area.w/230)));
  for (let cols=1;cols<=columns;cols++) {
    const rows=rowsOf(groups,cols).map(groupsInRow=>{
      const widths=roleWidths(area.w,groupsInRow,gap);
      let x=0;
      const plans=groupsInRow.map((g,i)=>{
        const plan={...rolePlan(g,widths[i],env),x};
        x+=widths[i]+gap;
        return plan;
      });
      return {plans,height:Math.max(...plans.map(p=>p.height))};
    });
    const height=rows.reduce((sum,row)=>sum+row.height,0)+rowGap*(rows.length-1);
    // Side by side makes the link between workflow stages visible when it fits.
    const score=height+Math.max(0,height-area.h)*10+(bridge || env.kind==='plant'?Math.max(0,rows.length-1)*40:0);
    if (!best || score<best.score) best={rows,height,score};
  }
  if (best.height>area.h && !env.compact) return layoutRoles(groups,area,{...env,compact:true});
  const scale=Math.min(1,(area.h-rowGap*(best.rows.length-1))/(best.height-rowGap*(best.rows.length-1)));
  const used=Math.min(area.h,best.height);
  let y=area.y+(area.h-used)/2;
  return best.rows.map(row=>{
    const height=row.height*scale;
    const plans=row.plans.map(plan=>({...plan,f:frame(area.x+plan.x,y,plan.width,height)}));
    y+=height+rowGap;
    return plans;
  });
}

function paintProduct(c,index,f,layout,env) {
  const {p,name:productName,role}=env.devices[index],slot=productSlots(env.samples.length,index);
  const {photo,photoH,gap,horizontal,nameW,nameSize,roleSize}=layout;
  const x=photo+gap;
  const center='display:flex;flex-direction:column;justify-content:center;gap:4px;';
  const name=()=>c.words(slot.name,productName,0,0,0,0,nameSize,{flow:true,color:env.t.muted,weight:530,line:1.26});
  const message=()=>c.words(slot.role,role,0,0,0,0,roleSize,{flow:true,color:env.t.ink,weight:680,line:1.32});
  c.open('data-solution-product="'+index+'"',f);
  const h=Math.min(f.h-4,photoH);
  if (photo) c.picture(p,0,(f.h-h)/2,photo,h,'cut',index);
  else c.picture({name:p.name},0,0,0,0,'cut',index,'display:none;');
  if (horizontal) {
    const roleW=Math.min(f.w-x-nameW-12,Math.ceil(textWidth(role,roleSize)*1.06)+5);
    c.open('',frame(x,0,roleW,f.h),center); message(); c.close();
    c.open('',frame(x+roleW+12,0,f.w-x-roleW-12,f.h),center); name(); c.close();
  } else {
    c.open('',frame(x,0,f.w-x,f.h),center); message(); name(); c.close();
  }
  c.close();
}

function paintRole(c,plan,env,ends) {
  const {group,f,inset,cellX,sideLabel,headingH,rows,rowGap}=plan;
  c.open('data-equipment-role="'+group.id+'" data-equipment-stage="'+group.stage+'"',f,'background:'+env.t.wash+';border-radius:16px;');
  c.label(group.label,inset+1,5,sideLabel || f.w-2*inset,sideLabel?f.h-10:headingH-4,15,env.t.muted);
  const available=f.h-headingH-8-rowGap*(rows.length-1);
  const total=rows.reduce((sum,row)=>sum+row.height,0);
  let y=headingH;
  for (const row of rows) {
    const height=available*row.height/total;
    row.cells.forEach(({i,layout},column)=>{
      paintProduct(c,i,frame(cellX+column*(row.cellW+12),y,row.cellW,height),layout,env);
      if (!group.support) ends.push(f.y+y+height/2);
    });
    y+=height+rowGap;
  }
  c.close();
}

// The product field is roughly a third of the 1168 × 482 content area. All fixed
// features and the official scene have the same coordinates at every DSS count.
const productAreas={
  publish:frame(560,413,664,256), wall:frame(528,414,696,255),
  zones:frame(466,418,758,251), room:frame(598,401,626,268),
  signal:frame(56,407,687,262), measure:frame(486,419,738,250),
  console:frame(56,400,686,269), ledger:frame(468,405,756,264),
  schedule:frame(514,412,710,257), desk:frame(418,435,806,234),
  process:frame(458,425,766,244), plant:frame(56,418,803,251),
};

export function equipmentArea(set,context) {
  return productAreas[context?.placement || set.composition.equipment];
}

export function drawEquipmentFixed(c,set,context,count,photo,t) {
  const points=equipmentPoints(set,context);
  const feat=(i,x,y,w,h,opts)=>feature(c,points,count,i,frame(x,y,w,h),t,opts);
  const art=(x,y,w,h)=>c.picture(photo,x,y,w,h,'scene',count);
  switch (context?.placement || set.composition.equipment) {
    case 'publish':
      art(56,187,482,253);
      c.box(560,187,664,216,t.neutral,17);
      feat(0,582,201,620,83,{inline:true,size:22});
      feat(2,582,306,620,83,{inline:true,size:22});
      c.box(56,465,504,156,t.accent,17);
      feat(1,79,482,458,123,{solid:true});
      break;
    case 'wall':
      art(56,187,444,482);
      feat(0,535,199,322,131); feat(1,886,199,331,131);
      c.box(524,339,700,70,t.accent,14);
      feat(2,540,345,666,58,{solid:true,inline:true,size:21,detail:18});
      break;
    case 'zones':
      art(56,187,386,224);
      c.box(460,187,764,224,t.neutral,17);
      feat(0,483,218,337,169); feat(1,855,218,341,169);
      c.box(56,438,386,231,t.accent,17); feat(2,78,466,342,176,{solid:true});
      break;
    case 'room':
      art(56,187,514,289);
      c.box(56,491,514,178,t.neutral,16); feat(0,78,520,470,125);
      feat(1,600,212,290,172); feat(2,924,212,292,172);
      break;
    case 'signal':
      c.box(56,187,687,102,t.accent,16); feat(0,74,199,650,78,{solid:true,inline:true});
      feat(1,66,307,660,86,{inline:true,size:22});
      art(770,187,454,249);
      c.box(770,455,454,214,t.neutral,16); feat(2,792,486,410,153);
      break;
    case 'measure':
      art(56,187,402,278);
      c.box(56,485,402,184,t.neutral,16); feat(0,77,510,361,137);
      c.box(484,187,354,213,t.accent,17); feat(1,505,213,312,160,{solid:true,size:23});
      feat(2,865,213,347,160);
      break;
    case 'console':
      art(56,187,686,204);
      c.box(766,187,458,482,t.neutral,17);
      for (let i=0;i<3;i++) feat(i,788,212+i*149,414,131);
      break;
    case 'ledger':
      art(56,187,388,252);
      c.box(56,458,388,211,t.accent,17); feat(2,78,485,344,160,{solid:true});
      c.box(468,187,756,216,t.neutral,16);
      feat(0,490,213,331,163); feat(1,860,213,340,163);
      break;
    case 'schedule':
      feat(0,62,215,312,171); art(394,187,443,211); feat(2,866,215,344,171);
      c.box(56,427,435,229,t.accent,17); feat(1,82,460,383,165,{solid:true});
      break;
    case 'desk':
      feat(0,62,216,310,179); art(391,187,455,231); feat(1,873,216,341,179);
      c.box(56,440,339,220,t.neutral,16); feat(2,77,469,298,162);
      break;
    case 'process':
      c.box(56,187,1168,217,t.neutral,17);
      for (let i=0;i<3;i++) {
        feat(i,80+i*389,215,330,166);
        if (i<2) c.arrow(430+i*389,294,'right',t.accent);
      }
      art(56,423,376,246);
      break;
    case 'plant':
      c.box(56,187,803,228,t.neutral,17);
      feat(0,80,217,347,172); feat(1,474,217,360,172);
      art(883,187,341,240);
      c.box(883,445,341,224,t.accent,16); feat(2,905,467,297,182,{solid:true,size:23});
      break;
    default: throw Error('Unknown solution equipment composition');
  }
}

export function drawEquipment(c,set,context,samples,t,groups,values=[]) {
  if (!groups.length) return;
  const kind=context?.placement || set.composition.equipment;
  const {w,h}=equipmentArea(set,context);
  const names=productNames(samples);
  const devices=samples.map((p,i)=>({p,name:values[i]?.name ?? names[i],role:values[i]?.role ?? productMessage(set,p,context),hasPicture:values[i]?.hasPicture ?? !!(p.detailSrc || p.src)}));
  const env={t,samples,devices,kind}, ends=[];
  const gutter=kind==='publish'?28:0;
  let width=w-gutter;
  if (samples.length===1 || (kind==='publish' && samples.length===2)) {
    const single=samples.length===1, pad=single?152:114;
    const measure=Math.max(...devices.map(d=>Math.max(textWidth(d.name,single?17:16),textWidth(d.role,single?19:17))));
    width=Math.min(width,Math.max(400,pad+Math.min(405,Math.ceil(measure))));
  }
  for (const row of layoutRoles(groups,frame(gutter,0,width,h),env)) {
    for (const [i,plan] of row.entries()) {
      paintRole(c,plan,env,ends);
      if (!i) continue;
      const previous=row[i-1].group, next=plan.group;
      if ((kind==='desk' || kind==='process') && !next.support && !previous.support && next.stage===previous.stage+1) {
        c.arrow(plan.f.x-12,plan.f.y+plan.f.h/2,'right',t.accent);
      }
    }
  }
  if (kind!=='publish' || !ends.length) return;
  const source=130,trunk=10;
  const link=(x,y,w,h)=>{c.open('data-equipment-connector=""',frame(x,y,w,h),'background:'+t.accent+';');c.close();};
  link(0,source-1,trunk,2);
  const top=Math.min(source,...ends),bottom=Math.max(source,...ends);
  if (bottom>top) link(trunk-1,top,2,bottom-top);
  for (const y of ends) {
    link(trunk,y-1,gutter-trunk-6,2);
    c.arrow(gutter-4,y,'right',t.accent);
  }
}
