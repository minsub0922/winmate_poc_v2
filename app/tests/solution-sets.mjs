import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { configureBootstrap, getBootstrap } from '../web/src/api/bootstrap.js';

const names = {catalog: 'catalog', products: 'products_db', images: 'images', subscriptions: 'subscriptions'};
configureBootstrap(Object.fromEntries(Object.entries(names).map(([key, name]) => [
  key, JSON.parse(fs.readFileSync(new URL('../data/' + name + '.json', import.meta.url))),
])));
const { S, L, IND, SOLUTIONS, ACTIVE_PRODUCTS } = await import('../web/src/services/catalog.js');
const { SOLUTION_SETS, solutionId, solutionTypes } = await import('../web/src/domain/templates/solution_layouts.js');
const { slotModes } = await import('../web/src/domain/templates/layout_slot_modes.js');
const { stagedPhoto }=await import('../web/src/domain/templates/solution_photos.js');
const { solutionSheets, syncSolutionPart, removeSolutionScenarios } = await import('../web/src/services/solution-sets.js');
const { mediaCount, mediaPhotos } = await import('../web/src/services/media.js');
const media = JSON.parse(fs.readFileSync(new URL('../data/solution_media.json', import.meta.url)));

test('Every selectable solution has an authored set and only its DSS product slots can change', () => {
  for (const row of SOLUTIONS.filter(s => s.cat !== '서비스' && (!s.dssKind || s.dssKind === 'solution'))) {
    assert.ok(solutionSheets({ctx: {solutions: [row.id]}}).length > 2, row.name);
  }
  for (const set of SOLUTION_SETS) {
    for (const id of set.ids) assert.ok(S[id], id);
    const photos = mediaPhotos('solution', set.ids[0]);
    const sources = new Set(photos.map(image => image.src));
    assert.equal(sources.size, mediaCount('solution', set.ids[0]));
    for (const image of media[set.key].images) assert.ok(sources.has(image.local), set.name + ' ' + image.local);
    const products = set.samples.map(p => p.id);
    const pages = solutionSheets({ctx: {solutions: set.ids, products}});
    assert.deepEqual(pages.flatMap(page => page.productIds || []), products, set.key);
    assert.equal(pages.filter(page => page.f.endsWith('_INTRO')).length, 1, set.key);
    for (const type of solutionTypes(set)) {
      const modes = slotModes(solutionId(set, type));
      assert.equal(modes.lock, type.startsWith('P') ? 'data' : 'fixed');
      assert.ok(Object.values(modes.t).every(mode => ['fixed', 'product'].includes(mode)));
      assert.deepEqual(Object.values(modes.img),[...Array(type.startsWith('P')?Number(type.slice(1)):0).fill('product'),'fixed']);
    }
  }
});

test('Product removal reflows cards, preserves introductory edits and drops empty pages', () => {
  const products = ACTIVE_PRODUCTS.filter(p => p.sc === '스마트 LCD 사이니지').slice(0, 5).map(p => p.id);
  const part = { id: 's', name: '솔루션 제안', agent: {toc: 'sol'}, layouts: [] };
  const proposal = { ctx: { solutions: ['vxt'], products }, parts: [part] };
  let id = 0;
  const sync = () => syncSolutionPart(proposal, part, () => String(++id));
  sync();
  const cards = () => part.layouts.filter(s => s.productIds);
  assert.deepEqual(cards().map(s => s.productIds.length), [3,2]);
  const first = cards()[0].uid;
  cards()[0].ov.t[3] = '고객사 기능 설명';
  const intro = part.layouts.find(s => s.f.endsWith('_INTRO'));
  intro.ov.t[1] = '고객사 편집';
  proposal.ctx.products = ['purifier', products[4]];
  sync();
  assert.deepEqual(cards().map(s => s.productIds), [[products[4]]]);
  assert.equal(cards()[0].uid, first);
  assert.equal(cards()[0].ov.t[3], '고객사 기능 설명');
  assert.equal(part.layouts.find(s => s.f.endsWith('_INTRO')).ov.t[1], '고객사 편집');
  proposal.ctx.products = [];
  sync();
  assert.equal(cards().length, 0);
  assert.ok(part.layouts.some(s => s.f.endsWith('_MAP')));
  proposal.ctx.solutions = [];
  sync();
  assert.equal(part.layouts.length, 0);
});

test('Solution diagrams retain addressable content, source callouts and distinct operating flows', async () => {
  const { SOLUTION_HTML, SOLUTION_META } = await import('../web/src/domain/templates/solution_layouts.js');
  const forms = new Set();
  for (const set of SOLUTION_SETS) {
    forms.add(set.architecture.form);
    const map = SOLUTION_HTML[solutionId(set, 'MAP')];
    assert.doesNotMatch(map,/aria-label="undefined"|NaN/,set.key);
    assert.doesNotMatch(map, /<svg|data-solution-drawing/, set.key);
    assert.ok(map.includes(stagedPhoto(set,'MAP').src));
    assert.ok(map.includes(set.architecture.headline), set.key);
    assert.equal(set.featureDetails.length, set.features.length);
    const intro = SOLUTION_HTML[solutionId(set, 'INTRO')];
    assert.ok(!intro.includes('data-tb="9"'),set.key);
    if (set.diagram) {
      const system = SOLUTION_HTML[solutionId(set, 'SYSTEM')];
      assert.ok(!system.includes('data-tb="2"'),set.key);
      assert.equal(set.diagram.callouts.length, 3);
      set.diagram.callouts.forEach(([label,description]) => {
        assert.ok(system.includes(label) && system.includes(description), set.key);
      });
    }
    for (const type of solutionTypes(set)) {
      const f = solutionId(set,type);
      const ids = [...SOLUTION_HTML[f].matchAll(/data-tb="(\d+)"/g)].map(m=>Number(m[1]));
      const modes = slotModes(f);
      assert.equal(ids.length,SOLUTION_META.find(x=>x.f===f).nT);
      assert.deepEqual(ids.sort((a,b)=>a-b), Object.keys(modes.t).map(Number).sort((a,b)=>a-b));
      const count=Number(/^P(\d)$/.exec(type)?.[1] || 0);
      assert.equal(Object.values(modes.t).filter(m=>m==='product').length,count*2,f);
      assert.ok(Object.keys(modes.t).length===ids.length,f);
    }
  }
  assert.deepEqual([...forms].sort(), ['broadcast','exchange','facility','parallel','sequence']);
});

test('Photos have rounded clipping without visible captions and each device shares a card with its editable use', async () => {
  const { SOLUTION_HTML } = await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  const { productSlots } = await import('../web/src/domain/templates/solution_products.js');
  for (const [id,html] of Object.entries(SOLUTION_HTML)) {
    const {nodes}=parseLayout(html);
    const slots=nodes.filter(n=>n.img!=null);
    const scene=slots.find(n=>n.tag.includes('data-kind="scene"'));
    const alt=scene.children[0].tag.match(/\balt="([^"]+)"/)[1];
    assert.ok(!nodes.some(n=>n.tb!=null && html.slice(n.openEnd,n.closeStart)===alt),id);
    const count=slots.length-1;
    for (const slot of slots) {
      assert.ok(parseFloat(slot.prop('border-radius'))>0,id);
      assert.equal(slot.prop('overflow'),'hidden',id);
      if (slot===scene) continue;
      let card=slot.parent;
      while (card && !card.attrs.includes('data-solution-product=')) card=card.parent;
      assert.ok(card,id);
      const {role,name,spec,model}=productSlots(count,Number(slot.img));
      const content=html.slice(card.openEnd,card.closeStart);
      assert.ok(content.includes('data-tb="'+role+'"') && content.includes('data-tb="'+name+'"'),id);
      assert.equal((content.match(/data-tb=/g) || []).length,2,id);
      assert.ok(!html.includes('data-tb="'+model+'"') && !html.includes('data-tb="'+spec+'"'),id);
    }
  }
});

test('Solution workflows and industry product choices have distinct rendered arrangements', async () => {
  const { SOLUTION_CONTEXTS, SOLUTION_HTML } = await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  const styles=new Map();
  function geometry(id,slots) {
    const {nodes}=parseLayout(SOLUTION_HTML[id]);
    const boxes=[nodes.find(n=>n.attrs.includes('data-kind="scene"')),...slots.map(i=>nodes.find(n=>n.tb===String(i)))];
    return boxes.map(node=>['left','top','width','height'].map(p=>node.prop(p)).join(',')).join('|');
  }
  for(const s of SOLUTION_SETS){
    for(const [type,slots] of [['INTRO',[3,4,5]],['MAP',[5,7,11]]]){
      if(!styles.has(type))styles.set(type,new Set());
      styles.get(type).add(geometry(solutionId(s,type),slots));
    }
    for(const c of SOLUTION_CONTEXTS[s.key]){
      const id=solutionId(s,'P2',c);
      if(!SOLUTION_HTML[id])continue;
      if(!styles.has('products'))styles.set('products',new Set());
      styles.get('products').add(geometry(id,[3,4,5]));
    }
  }
  assert.ok(styles.get('INTRO').size>=12);
  assert.ok(styles.get('MAP').size>=18);
  assert.ok(styles.get('products').size>=6);
  const map=key=>SOLUTION_HTML['L_SSET_'+key+'_MAP'];
  assert.match(map('SAFETY'),/data-solution-arrow="left"/);
  assert.match(map('SAFETY'),/data-solution-arrow="right"/);
  for(const key of ['VXT','MAGIC','CAPTURE','POS','HVAC']){
    const other=key==='VXT'?'MAGIC':'VXT';
    assert.notEqual(geometry('L_SSET_'+key+'_MAP',[5,7,11]),geometry('L_SSET_'+other+'_MAP',[5,7,11]));
  }
});

test('Authored photo crops retain the publisher source and focal point in the visible layout', async () => {
  const { SOLUTION_HTML }=await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout }=await import('../web/src/domain/templates/layout_cleanup.js');
  const { repairLayoutHtml }=await import('../web/src/domain/templates/layout_repairs.js');
  const sceneFrame=html=>parseLayout(html).nodes.find(node=>node.tag.includes('data-kind="scene"'));
  for(const [id,html] of Object.entries(SOLUTION_HTML)){
    const frame=sceneFrame(html),rendered=sceneFrame(repairLayoutHtml(id,html));
    for(const prop of ['left','top','width','height'])assert.equal(rendered.prop(prop),frame.prop(prop),id+' '+prop);
  }
  for(const group of Object.values(media))for(const shot of group.images.filter(pic=>pic.crop)){
    const [l,t,r,b]=shot.crop;
    assert.ok(l>=0 && t>=0 && r<=1 && b<=1 && l<r && t<b,shot.key);
    assert.ok(shot.width>0 && shot.height>0 && shot.focus.length===2,shot.key);
    assert.match(shot.page,/^https:\/\//);
    assert.match(shot.url,/^https:\/\//);
  }
  for(const s of SOLUTION_SETS){
    for(const type of ['INTRO','MAP']){
      const shot=stagedPhoto(s,type);
      const page=solutionSheets({ctx:{solutions:[s.ids[0]]}}).find(p=>p.f===solutionId(s,type));
      assert.ok(page.ov.notes.split('\n').includes(shot.source),s.key);
      if(shot.focus)assert.ok(SOLUTION_HTML[page.f].includes('object-position:'+shot.focus[0]+'% '+shot.focus[1]+'%'),s.key);
    }
  }
});

test('VXT presents the cloud, its publishing topology and the actual scheduling interface', async () => {
  const { SOLUTION_HTML } = await import('../web/src/domain/templates/solution_layouts.js');
  const set = SOLUTION_SETS.find(s => s.key === 'vxt');
  const assets = Object.fromEntries(media.vxt.images.map(image => [image.key, image]));
  const hero = assets[set.photos.intro], map = assets[set.photos.map], schedule = assets[set.photos.system];
  assert.match(hero.url, /VXT_CMS_Cloud_PC\.jpg/i);
  assert.equal(new URL(hero.page).hostname,'www.samsung.com');
  assert.match(new URL(hero.page).pathname,/^\/sec\/business\/.*vxt/i);
  assert.equal(map.kind, 'diagram');
  assert.equal(map.crop, undefined);
  assert.equal(schedule.kind, 'screen');
  const slides = solutionSheets({ctx: {solutions: set.ids}});
  for (const [type,asset] of [['INTRO',hero],['MAP',map],['SYSTEM',schedule]]) {
    const page = slides.find(p => p.f === solutionId(set,type));
    assert.ok(SOLUTION_HTML[page.f].includes(asset.local));
    assert.ok(page.ov.notes.split('\n').includes(asset.page));
  }
  const diagram = SOLUTION_HTML[solutionId(set,'MAP')];
  for (const name of ['VXT Canvas','VXT 클라우드','VXT Player']) assert.ok(diagram.includes(name));
  assert.ok(slides.find(p => p.f === solutionId(set,'SYSTEM')).role.includes(set.diagram.title));
});

test('Official interfaces and diagrams retain their source proportions in fixed and DSS layouts', async () => {
  const { SOLUTION_CONTEXTS, SOLUTION_HTML, contextTypes } = await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  for (const set of SOLUTION_SETS) {
    for (const context of [null,...SOLUTION_CONTEXTS[set.key]]) {
      for (const type of context ? contextTypes(set,context) : solutionTypes(set)) {
        const source = stagedPhoto(set,type,context);
        if (source.fit !== 'contain') continue;
        const id = solutionId(set,type,context);
        const frame = parseLayout(SOLUTION_HTML[id]).nodes.find(node => node.tag.includes('data-kind="scene"'));
        const ratio = parseFloat(frame.prop('width')) / parseFloat(frame.prop('height'));
        assert.ok(Math.abs(ratio - source.width / source.height) < 0.00001,id);
        assert.equal(frame.children[0].prop('object-fit'),'contain',id);
      }
    }
  }
});

test('Changing industry updates a saved default device use while keeping a custom message', async () => {
  const { SOLUTION_CONTEXTS } = await import('../web/src/domain/templates/solution_layouts.js');
  const { productMessage, productSlots, savedProductText } = await import('../web/src/domain/templates/solution_products.js');
  const set=SOLUTION_SETS.find(s=>s.key==='vxt'), product=set.samples[0];
  const slot=productSlots(1,0),catalog={[product.id]:product};
  const saved={t:{[slot.role]:productMessage(set,product)},img:{0:{products:[product.id]}}};
  const roles=['menu','waiting'].map(id=>{
    const context=SOLUTION_CONTEXTS.vxt.find(c=>c.id===id);
    const result=savedProductText(set,1,saved,catalog,context)[slot.role];
    assert.equal(result,productMessage(set,product,context));
    assert.equal(savedProductText(set,1,{...saved,t:{[slot.role]:'고객사 지정 용도'}},catalog,context)[slot.role],'고객사 지정 용도');
    return result;
  });
  assert.notEqual(roles[0],roles[1]);
});

test('Solution sheets use WinMate presentation blue for equipment distribution and map connections', async () => {
  const { SOLUTION_HTML } = await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  for (const [id, html] of Object.entries(SOLUTION_HTML)) {
    const { nodes, top } = parseLayout(html);
    const areas = nodes.filter(node => node !== top && node.prop('background')).map(node => ({
      width: parseFloat(node.prop('width')),
      height: parseFloat(node.prop('height')),
      fill: node.prop('background'),
      connector: node.attrs.includes('data-equipment-connector='),
    }));
    assert.ok(areas.some(a => a.width >= 100 && a.height >= 100 && a.fill !== top.prop('background')), id);
    assert.doesNotMatch(html, /\bborder(?:-(?:top|right|bottom|left))?\s*:\s*[1-9]/i, id);
    const lines = areas.filter(a => Math.min(a.width, a.height) <= 3 && Math.max(a.width, a.height) > 16);
    for (const line of lines) {
      assert.equal(line.fill.toUpperCase(),'#006EFF',id);
      assert.ok(id.endsWith('_MAP') || (line.connector && html.includes('data-solution-composition="publish"')),id);
    }
    if (id.endsWith('_MAP')) assert.ok(lines.length,id);
    assert.match(html,/#006EFF/i,id);
    assert.doesNotMatch(html,/#(?:1428A0|142645|6283C8)/i,id);
  }
});

test('Selected products populate their actual operating roles in the original DSS slots', async () => {
  const { equipmentGroups, equipmentSignature } = await import('../web/src/domain/templates/solution_equipment.js');
  const { reflowSolutionEquipment, SOLUTION_CONTEXTS, SOLUTION_HTML } = await import('../web/src/domain/templates/solution_layouts.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  const { productMessage } = await import('../web/src/domain/templates/solution_products.js');
  const { P } = await import('../web/src/services/catalog.js');
  const set = key => SOLUTION_SETS.find(s=>s.key===key);
  const dex=set('dex'), context=SOLUTION_CONTEXTS.dex.find(c=>c.id==='desk');
  const classify = (s,ctx,ids) => equipmentGroups(s,ctx,ids.map(id=>P[id]));
  const layout = SOLUTION_HTML[solutionId(dex,'P2',context)];
  const section={dataset:{equipmentAssignment:'initial'},innerHTML:layout};
  const root={querySelector:()=>section};
  function select(ids) {
    const img=Object.fromEntries(ids.map((id,i)=>[i,{products:[id]}]));
    reflowSolutionEquipment(root,dex,context,2,{img},P);
    assert.equal(section.dataset.equipmentAssignment,equipmentSignature(classify(dex,context,ids)));
    return parseLayout('<div>'+section.innerHTML+'</div>').nodes;
  }
  function devices(nodes) {
    return nodes.filter(n=>n.attrs.includes('data-solution-product=')).map(n=>[
      n.tag.match(/data-solution-product="(\d+)"/)[1],n.parent.tag.match(/data-equipment-role="([^"]+)"/)[1],
    ]);
  }
  assert.deepEqual(devices(select(['smartmonitor','tabs11'])),[['1','mobile'],['0','screen']]);
  const onlyMobile=select(['tabactive5','tabs11']);
  assert.deepEqual(devices(onlyMobile),[['0','mobile'],['1','mobile']]);
  assert.match(onlyMobile.find(n=>n.tb==='6').tag,/data-fix="product"/);
  assert.ok(!onlyMobile.some(n=>n.img==='2' || n.attrs.includes('data-fix="fixed"')));
  assert.equal(onlyMobile.filter(n=>n.attrs.includes('data-equipment-label=')).length,1);
  const cloud=set('vxt');
  for (const [ids,connections] of [[['ec_169_002','qm55c'],1],[['ec_169_002'],0]]) {
    const img=Object.fromEntries(ids.map((id,i)=>[i,{products:[id]}]));
    reflowSolutionEquipment(root,cloud,null,ids.length,{img},P);
    assert.match(section.innerHTML,/data-equipment-role="mount"/);
    assert.equal((section.innerHTML.match(/data-solution-arrow="right"/g)||[]).length,connections);
  }
  assert.deepEqual(classify(set('pos'),null,['qm43c','kiosk','tabs11']).map(g=>g.id),['sign','kiosk','tablet']);
  const door={name:'저장고 도어 전동 슬라이딩 도어',sc:'콜드체인 시스템'};
  assert.equal(equipmentGroups(set('cold'),null,[door])[0].id,'enclosure');
  assert.match(productMessage(set('cold'),door,SOLUTION_CONTEXTS.cold[0]),/출입구/);
  for (const s of SOLUTION_SETS) for (const c of SOLUTION_CONTEXTS[s.key]) {
    const keys=s.equipment.groups.map(g=>g.id);
    assert.ok(Object.keys(c.groupLabels).every(key=>keys.includes(key)),s.key+' '+c.id);
  }
});

test('Every product-count variant keeps the same fixed frame and gives its own rectangle to DSS', async () => {
  const { SOLUTION_CONTEXTS, SOLUTION_HTML, solutionSamples } = await import('../web/src/domain/templates/solution_layouts.js');
  const { markSlotModes } = await import('../web/src/domain/templates/layout_slot_modes.js');
  const { parseLayout } = await import('../web/src/domain/templates/layout_cleanup.js');
  const { productTextEnd } = await import('../web/src/domain/templates/solution_products.js');
  const inside=(n,parent)=>n.start>parent.start && n.end<=parent.closeStart;
  for (const set of SOLUTION_SETS) for (const context of [null,...SOLUTION_CONTEXTS[set.key]]) {
    let original;
    for (let count=1;count<=solutionSamples(set,context).length;count++) {
      const f=solutionId(set,'P'+count,context), html=markSlotModes(f,SOLUTION_HTML[f]);
      const {nodes}=parseLayout(html);
      const fixed=nodes.find(n=>n.attrs.includes('data-solution-fixed='));
      const field=nodes.find(n=>n.attrs.includes('data-equipment-area='));
      assert.ok(fixed && field && fixed.parent===field.parent,f);
      assert.ok(parseFloat(field.prop('width'))*parseFloat(field.prop('height')) <= 1168*482*.37,f);
      if (count===1) {
        const panel=nodes.find(n=>n.attrs.includes('data-equipment-role='));
        assert.ok(parseFloat(panel.prop('width'))<=557 && parseFloat(panel.prop('height'))<190,f);
      }

      const cells=nodes.filter(n=>n.tb!=null || n.img!=null);
      const fixedCells=cells.filter(n=>inside(n,fixed));
      const products=cells.filter(n=>inside(n,field));
      assert.equal(fixedCells.length,10,f); // heading, three feature pairs and the reference image
      assert.equal(products.length,3*count,f);
      assert.ok(fixedCells.every(n=>n.attrs.includes('data-fix="fixed"')),f);
      assert.ok(products.every(n=>n.attrs.includes('data-fix="product"')),f);
      const canonical=html.slice(fixed.openEnd,fixed.closeStart)
        .replace(/data-img="\d+"/g,'data-img="scene"')
        .replace(/data-tb="(\d+)"/g,(tag,i)=>+i>=productTextEnd(count)?'data-detail="'+(+i-productTextEnd(count))+'"':tag);
      const signature=[canonical,field.css];
      if (original) assert.deepEqual(signature,original,f);
      else original=signature;
    }
  }
});

test('Legacy product identity restores its current message and preserves handwritten copy after reflow', async () => {
  const { P } = await import('../web/src/services/catalog.js');
  const { productSlots, productTextEnd, savedProductText, productMessage } = await import('../web/src/domain/templates/solution_products.js');
  const set=SOLUTION_SETS.find(s=>s.key==='vxt'), slot=productSlots(1,0);
  const product=P.qm43c, legacy={t:{6:product.name,7:product.model},img:{0:{products:[product.id]}}};
  assert.equal(savedProductText(set,1,legacy,P)[slot.role],productMessage(set,product));
  assert.match(savedProductText(set,1,{t:{7:product.model}},P)[slot.role],/43형/);
  assert.equal(savedProductText(set,1,{...legacy,t:{...legacy.t,[slot.role]:''}},P)[slot.role],'');
  assert.equal(savedProductText(set,1,{t:{6:P.qm55c.name,7:P.qm55c.model,9:'55형 화면에 지정한 재생 목록을 띄웁니다.'}},P)[slot.role],productMessage(set,P.qm55c));
  const part={id:'s',name:'솔루션 제안',agent:{toc:'sol'},layouts:[]};
  const proposal={ctx:{solutions:['vxt'],products:['qm55c','qm43c']},parts:[part]};
  let id=0;
  const sync=()=>syncSolutionPart(proposal,part,()=>String(++id));
  sync();
  part.layouts.at(-1).ov.t[productTextEnd(2)+1]='고객사가 편집한 기능 설명';
  const retained=part.layouts.at(-1);
  retained.ov.t[productSlots(2,1).role]='창가 화면에 매장별 행사를 표시합니다.';
  retained.ov.img[1]={...retained.ov.img[1],src:'/custom/window-display.jpg'};
  proposal.ctx.products=['qm43c'];
  sync();
  const page=part.layouts.at(-1);
  assert.equal(page.ov.t[productTextEnd(1)+1],'고객사가 편집한 기능 설명');
  assert.ok(!Object.hasOwn(page.ov.t,slot.spec) && !Object.hasOwn(page.ov.t,slot.model));
  assert.equal(page.ov.t[slot.role],'창가 화면에 매장별 행사를 표시합니다.');
  assert.equal(page.ov.img[0].src,'/custom/window-display.jpg');
  assert.deepEqual(page.ov.img[0].products,['qm43c']);
  proposal.ctx.products=['kiosk','qm43c'];
  sync();
  const pair=part.layouts.at(-1);
  assert.equal(pair.ov.t[productSlots(2,1).role],page.ov.t[slot.role]);
  assert.equal(pair.ov.t[productSlots(2,0).role],productMessage(set,P.kiosk));
  assert.deepEqual(pair.ov.img[0].products,['kiosk']);
});

test('Removing a device photograph gives the message its space, and restoring the photo on the same device restores its slot',async()=>{
  const {SOLUTION_HTML,reflowSolutionEquipment}=await import('../web/src/domain/templates/solution_layouts.js');
  const {parseLayout}=await import('../web/src/domain/templates/layout_cleanup.js');
  const {P}=await import('../web/src/services/catalog.js');
  const set=SOLUTION_SETS.find(s=>s.key==='vxt'), section={dataset:{equipmentSelection:'qm55c'},innerHTML:SOLUTION_HTML[solutionId(set,'P1')]};
  const root={querySelector:()=>section};
  const read=()=>parseLayout('<div>'+section.innerHTML+'</div>').nodes;
  reflowSolutionEquipment(root,set,null,1,{img:{0:{products:['qm55c'],hidden:true}}},P);
  assert.equal(read().find(n=>n.img==='0').prop('display'),'none');
  assert.equal(read().find(n=>n.tb==='9').parent.prop('left'),'0px');
  reflowSolutionEquipment(root,set,null,1,{img:{0:{products:['qm55c'],src:P.qm55c.th}}},P);
  assert.ok(parseFloat(read().find(n=>n.tb==='9').parent.prop('left'))>0);
  assert.notEqual(read().find(n=>n.img==='0').prop('display'),'none');
});

test('Identically named DSS models stay identifiable while a handwritten name survives removing the other model', async () => {
  const {P}=await import('../web/src/services/catalog.js');
  const {productSlots,boundProduct}=await import('../web/src/domain/templates/solution_products.js');
  const cold=SOLUTION_SETS.find(s=>s.key==='cold'), first=P.sg_g000182050, second=P.sg_g000182053;
  const proposal={ctx:{solutions:cold.ids,products:[first.id,second.id]}};
  const part={id:'cooling',agent:{toc:'sol'},layouts:[]}; proposal.parts=[part];
  const sync=()=>syncSolutionPart(proposal,part,()=>String(part.layouts.length));
  sync();
  const pair=part.layouts.at(-1), selected=productSlots(2,1);
  assert.equal(first.name,second.name);
  assert.equal(pair.ov.t[selected.name],second.name+' ('+second.model+')');
  assert.equal(boundProduct(P,{6:second.name,7:second.model},null,productSlots(1,0)).id,second.id);
  proposal.ctx.products=[second.id]; sync();
  assert.equal(part.layouts.at(-1).ov.t[6],second.name);
  part.layouts.at(-1).ov.t[6]='후방 저장고용 유닛';
  proposal.ctx.products=[first.id,second.id]; sync();
  assert.equal(part.layouts.at(-1).ov.t[selected.name],'후방 저장고용 유닛');
});

test('A product characteristic is included only when it describes the device’s job in this context', async () => {
  const {P}=await import('../web/src/services/catalog.js');
  const {productMessage}=await import('../web/src/domain/templates/solution_products.js');
  const {SOLUTION_CONTEXTS}=await import('../web/src/domain/templates/solution_layouts.js');
  const message=(key,p,id)=>productMessage(SOLUTION_SETS.find(s=>s.key===key),p,SOLUTION_CONTEXTS[key].find(c=>c.id===id));
  assert.match(message('vxt',P.qm55c,'menu'),/55형 화면에 시간대별 메뉴와 가격/);
  assert.match(message('vxt',P.qm55c),/24시간.*본사 안내.*55형/);
  assert.doesNotMatch(message('vxt',{...P.qm55c,spec:''}),/24시간|55형/);
  assert.match(message('field',P.tabactive5,'service'),/장갑.*점검표/);
  assert.doesNotMatch(message('field',{...P.tabactive5,spec:''},'service'),/장갑/);
  assert.match(message('unmanned',P.sg_g000181555,'printshop'),/결제.*A4 기준 분당 최대 25매/);
  assert.doesNotMatch(message('unmanned',P.sg_g000181555,'campus'),/분당|ppm/);
});

test('The edited fixed picture and feature follow their page when a DSS change moves slots or adds a continuation', async () => {
  const { productTextEnd }=await import('../web/src/domain/templates/solution_products.js');
  const part={id:'chapter',agent:{toc:'sol'},layouts:[]};
  const p={ctx:{solutions:['vxt'],products:['qm55c']},parts:[part]};
  let seq=0;
  const sync=()=>syncSolutionPart(p,part,()=>String(++seq));
  const pages=()=>part.layouts.filter(sheet=>sheet.productIds);
  sync();
  const first=pages()[0];
  const scene={src:'/assets/custom-source.jpg',fit:'contain',keep:true};
  first.ov.img[1]=scene;
  first.ov.t[productTextEnd(1)]={html:'<b>승인된 편성 절차</b>'};
  p.ctx.products.push('qm43c','qm65c','qb55c','kiosk');
  sync();
  assert.deepEqual(pages().map(s=>s.productIds.length),[3,2]);
  for (const sheet of pages()) {
    const count=sheet.productIds.length;
    assert.deepEqual(sheet.ov.img[count],scene);
    assert.deepEqual(sheet.ov.t[productTextEnd(count)],{html:'<b>승인된 편성 절차</b>'});
    for (const [i,id] of sheet.productIds.entries()) assert.deepEqual(sheet.ov.img[i].products,[id]);
  }
  pages()[1].ov.img[2]={hidden:true,intentional:true};
  p.ctx.products.push('qm85c');
  sync();
  assert.deepEqual(pages()[0].ov.img[3],scene);
  assert.deepEqual(pages()[1].ov.img[3],{hidden:true,intentional:true});
  p.ctx.products=['kiosk'];
  sync();
  assert.deepEqual(pages()[0].ov.img[1],scene);
  assert.deepEqual(pages()[0].ov.img[0].products,['kiosk']);
});

test('Industry product configurations have a fixed installation photograph, three explanations and count-aware DSS slots', async () => {
  const { SOLUTION_CONTEXTS, SOLUTION_HTML, contextTypes, solutionSamples, equipmentPoints } = await import('../web/src/domain/templates/solution_layouts.js');
  const verticals=new Set(JSON.parse(fs.readFileSync(new URL('../data/vertical_space_solution.json',import.meta.url))).verticals.map(v=>v.id));
  const { isFixedSheet } = await import('../web/src/domain/templates/fixed_content.js');
  const used=new Set();
  for(const set of SOLUTION_SETS) {
    assert.ok(SOLUTION_CONTEXTS[set.key].length>=3);
    for(const c of SOLUTION_CONTEXTS[set.key]){
      assert.ok(c.verticals.length && c.verticals.every(v=>verticals.has(v)));
      assert.equal(equipmentPoints(set,c).length,3);
      assert.ok(!('points' in c) && !('scene' in c));
      assert.ok(solutionSamples(set,c).length>0);
      for(const type of contextTypes(set,c)){
        const f=solutionId(set,type,c), html=SOLUTION_HTML[f], modes=slotModes(f);
        assert.deepEqual(L[f].verticals,c.verticals);
        assert.ok(!L[f].ind || IND[L[f].ind],f);
        assert.ok(L[f].inds.every(code=>IND[code]),f);
        assert.ok(!used.has(f),f); used.add(f);
        assert.doesNotMatch(html,/aria-label="undefined"|NaN/);
        assert.match(type,/^P[1-4]$/);
        for(const [title,body] of equipmentPoints(set,c)) assert.ok(html.includes(title) && html.includes(body),f);
        const indices=Array.from(html.matchAll(/data-tb="(\d+)"/g),m=>+m[1]).sort((a,b)=>a-b);
        assert.deepEqual(indices,Object.keys(modes.t).map(Number).sort((a,b)=>a-b),f);
        const count=Number(type.slice(1));
        assert.equal(Object.values(modes.t).filter(x=>x==='product').length,count*2,f);
        assert.equal(modes.lock,count?'data':'fixed',f);
        assert.equal(isFixedSheet(f),!count,f);
        const photo=stagedPhoto(set,type,c);
        assert.match(photo.source,/^https:\/\//);
        assert.ok(html.includes(photo.src) && fs.existsSync(new URL('../web/public'+photo.src,import.meta.url)));
        assert.deepEqual(Object.values(modes.img),[...Array(count).fill('product'),'fixed']);
        assert.doesNotMatch(html,/<svg|data-solution-drawing/);
      }
    }
  }
});

test('Admin choices follow the industry, mode, selected devices and saved caption on reflow', async () => {
  const { productTextEnd } = await import('../web/src/domain/templates/solution_products.js');
  const boot=getBootstrap();
  const p={layoutPlan:{vertical:'md_clinic'},ctx:{solutions:['s_hospital'],products:['tabs11','tabactive5','qm55c']}};
  const part={id:'sol',agent:{toc:'sol'},layouts:[]};p.parts=[part];
  let next=0;
  const sync=()=>syncSolutionPart(p,part,()=>String(++next));
  const cases=()=>part.layouts.filter(s=>s.f.includes('_CONSENT_'));
  try {
    sync();assert.equal(cases().length,0);
    configureBootstrap({...boot,layout_presets:{solutionChoices:{hospital_consent:'both',hospital_visit:'brief',vxt_menu:'products'}}});
    sync();assert.deepEqual(cases().map(s=>s.f),['L_SSET_HOSPITAL_CONSENT_P2']);
    assert.deepEqual(cases()[0].productIds,['tabs11','tabactive5']);
    const pageId=cases()[0].uid;
    cases()[0].ov.t[productTextEnd(2)+1]='서명 장비의 설치 위치를 확인합니다.';
    p.ctx.products=['tabactive5','qm55c'];sync();
    assert.equal(cases()[0].uid,pageId);assert.equal(cases()[0].f,'L_SSET_HOSPITAL_CONSENT_P1');
    assert.equal(cases()[0].ov.t[productTextEnd(1)+1],'서명 장비의 설치 위치를 확인합니다.');
    p.ctx.products=['qm55c'];sync();assert.equal(cases().length,0);
    p.spacePlan={vertical:{id:'md_hospital'},spaces:[{name:'외래 접수창구'}]};sync();
    assert.ok(!part.layouts.some(s=>s.f.includes('_VISIT_')));
    configureBootstrap({...boot,layout_presets:{solutionChoices:{hospital_consent:'products',hospital_visit:'products',vxt_menu:'products'}}});
    sync();assert.ok(part.layouts.some(s=>s.f==='L_SSET_HOSPITAL_VISIT_P1'));
    const cross=solutionSheets({...p,ctx:{solutions:['vxt','s_hospital'],products:['qm55c','tabs11']}},null,'md_clinic-fb_qsr');
    assert.ok(cross.some(s=>s.f==='L_SSET_VXT_MENU_P1') && cross.some(s=>s.f==='L_SSET_HOSPITAL_CONSENT_P1'));
    assert.ok(!cross.some(s=>s.f.endsWith('_USE')));
  } finally {configureBootstrap(boot);}
});

test('Retired solution scenarios leave saved solution chapters while customer/space scenarios keep their pages', async () => {
  const {LAYOUTS}=await import('../web/src/services/catalog.js');
  const {isSolutionScenario}=await import('../web/src/domain/templates/removed_solution_scenarios.js');
  assert.ok(!LAYOUTS.some(l=>isSolutionScenario(l.f)));
  const kept={uid:'manual',f:'L_SSET_VXT_MAP',ov:{t:{1:'편집한 구성도'}}};
  const other={id:'v',agent:{toc:'value'},layouts:[{f:'L_TOC_SCN_S2'},{f:'L_TOC_SCN_MAP3'}]};
  const snapshot=structuredClone(other);
  const part={id:'s',agent:{toc:'sol'},layouts:[{f:'L_PH_SO_B'},kept,{f:'L_SSET_VXT_MENU_USE'},{f:'L_VXT_S_RT'}]};
  const p={parts:[other,part]};
  assert.equal(removeSolutionScenarios(p),true);
  assert.deepEqual(part.layouts,[kept]);assert.deepEqual(other,snapshot);
  assert.equal(removeSolutionScenarios(p),false);
  const orphan={id:'copy',agent:{toc:'sol'},layouts:[{solutionKey:'divider'},{f:'L_SSET_VXT_MENU_USE'}]};
  const manual={id:'appendix',type:'free',layouts:[{f:'L_SSET_HOSPITAL_VISIT_USE'},kept]};
  const saved={parts:[orphan,manual],layoutPlan:{parts:{copy:'done'}}};
  assert.equal(removeSolutionScenarios(saved),true);
  assert.deepEqual(orphan.layouts,[]);assert.equal(saved.layoutPlan.parts.copy,'empty');
  assert.deepEqual(manual.layouts,[kept]);
});
