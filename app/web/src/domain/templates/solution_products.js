// Leave the historical model/spec addresses vacant so saved names, messages and fixed text keep their IDs.
export const PRODUCT_TEXT_START = 6;
export const productTextEnd = count => PRODUCT_TEXT_START + count * 4;

export function productSlots(count, index) {
  return {
    name: PRODUCT_TEXT_START + index * 2,
    model: PRODUCT_TEXT_START + index * 2 + 1,
    spec: PRODUCT_TEXT_START + count * 2 + index,
    role: PRODUCT_TEXT_START + count * 3 + index,
  };
}

const withModel=p=>p.model && !p.name.includes(p.model)?p.name+' ('+p.model+')':p.name;
export const isCatalogueName=(text,p)=>text===p.name || text===withModel(p);

// Some refrigeration and HVAC models share the exact catalogue name. Identify
// those choices in the name itself only when both occur on the same page.
export function productNames(products) {
  return products.map(p=>p && (products.some(other=>other && other.name===p.name && other.model!==p.model)
    ?withModel(p):p.name));
}

export function productPhoto(p, fallback) {
  const cuts = p.galKind;
  const index = cuts?.length ? cuts.indexOf('cut') : 0;
  return p.gal?.[index] || p.th || fallback || p.gal?.[0];
}

const patterns=new Map();
export function equipmentRole(set,p) {
  const rules=set.equipment.groups;
  if (p) {
    const id=rules.find(g=>g.ids?.includes(p.id));
    if (id) return id;
    for (const group of rules) {
      if (!group.pattern) continue;
      if (!patterns.has(group.pattern)) patterns.set(group.pattern,new RegExp(group.pattern,'i'));
      if (patterns.get(group.pattern).test(p.name || '')) return group;
    }
    const category=rules.find(g=>g.categories?.includes(p.sc));
    if (category) return category;
  }
  return rules.at(-1);
}

function deviceRole(roles, p) {
  return roles && ((p && (roles[p.id] || roles[p.sc] || roles[p.fam])) || roles.default);
}

function productUse(set, p, context) {
  const group=p && equipmentRole(set,p);
  const role=group?.message || deviceRole(context?.productRoles,p) || deviceRole(set.productMessages,p) || group?.use || deviceRole(set.productRoles,p);
  return withScreenSize(role,p);
}

function withScreenSize(message,p) {
  if (!message?.includes('{화면}')) return message;
  const size=screenSize(p);
  return message.replace('{화면}',size?size+'형 화면':'화면');
}

function screenSize(p) {
  return /(\d+(?:\.\d+)?)\s*(?:"|인치|형)(?=\s|·|,|$)/.exec(p?.spec || '')?.[1];
}

// Only weave a verified characteristic into a message when it explains this
// product's job in the selected solution and industry.
export function productMessage(set,p,context) {
  const use=productUse(set,p,context);
  if (!p || equipmentRole(set,p).support) return use;
  const spec=p.spec || '', place=context?.id;
  switch (set.key) {
    case 'vxt':
      if (!place && p.sc==='스마트 LCD 사이니지' && /24\s*\/\s*7|24시간\s*(?:연속|상시|운영|구동)/.test(spec))
        return withScreenSize('24시간 운영하는 지점에서 본사 안내를 {화면}에 재생합니다.',p);
      if (!place && p.sc==='키오스크')
        return '안내 데스크에서 VXT로 배포한 매장 안내를 보여줍니다.';
      break;
    case 'dex': {
      const screen=screenSize(p);
      if (p.sc==='모니터' && screen && place==='desk')
        return screen+'형 화면에 업무 앱과 참고 문서를 나란히 엽니다.';
      if (p.sc==='모니터' && screen && place==='review')
        return screen+'형 화면에 모바일 문서를 펼쳐 참석자와 함께 검토합니다.';
      break;
    }
    case 'pos':
      if (p.sc==='키오스크' && /터치/.test(spec) && !place)
        return '고객이 터치 화면에서 메뉴와 수량을 골라 주문을 보냅니다.';
      break;
    case 'field':
      if (/장갑\s*터치/.test(spec) && (!place || place==='service'))
        return '장갑을 낀 채 점검표를 넘기며 설비 앞에서 작업 결과를 기록합니다.';
      break;
    case 'unmanned': {
      const speed=/분당\s*최대\s*(\d+)\s*매\s*\(A4\s*기준\)/i.exec(spec);
      if (speed && (!place || place==='printshop'))
        return '결제한 문서를 A4 기준 분당 최대 '+speed[1]+'매로 출력해 현장에서 수령합니다.';
      break;
    }
  }
  return use;
}

export function boundProduct(catalog,text,image,slot) {
  const byId=catalog[image?.products?.[0]];
  if (byId) return byId;
  const model=text?.[slot.model], name=text?.[slot.name];
  if (!model && !name) return undefined;
  const products=Object.values(catalog);
  return (model && products.find(row=>row.model===model)) || (name && products.find(row=>isCatalogueName(name,row))) || undefined;
}

export function isCatalogueMessage(set,p,context,value) {
  if (!p || typeof value!=='string' || !value) return false;
  return value===productMessage(set,p,context) || value===productUse(set,p,context) || value===deviceRole(set.productRoles,p)
    || !!(context && (value===productUse(set,p) || value===productMessage(set,p)));
}

// A previously saved default follows the selected solution and industry. A
// handwritten message (including rich text or an intentional blank) stays put.
export function savedProductText(set, count, ov, catalog, context) {
  const t=ov?.t || {};
  if (!count || !set || !ov) return t;
  const result={...t};
  const devices=Array.from({length:count},(_,i)=>boundProduct(catalog,t,ov.img?.[i],productSlots(count,i)));
  const names=productNames(devices);
  for (let i=0;i<count;i++) {
    const slot=productSlots(count,i), image=ov.img?.[i];
    if (!image && !Object.hasOwn(t,slot.name) && !Object.hasOwn(t,slot.model)) continue;
    const p=devices[i];
    if (p && (!Object.hasOwn(t,slot.name) || isCatalogueName(t[slot.name],p))) result[slot.name]=names[i];
    const saved=t[slot.role];
    if (!Object.hasOwn(t,slot.role) || isCatalogueMessage(set,p,context,saved)) {
      result[slot.role]=productMessage(set,p,context);
    }
  }
  return result;
}
