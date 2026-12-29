import { alnum, EXTRACT_VERSION } from "./match-extract.js";
import { dssRefs } from "./requirement-form.js";
const keyOf = (value) => alnum(value).toLowerCase();
const splitChoices = /([◼■☑☒✅✓□☐])/u;
const wrappedChoice = /([◼■☑☒✅✓□☐])[ \t]*\r?\n\s*/gu;
const unchecked = /^[□☐]$/;
const outOfScope = (status) => ["excluded", "reference"].includes(status);
const textOf = (segments) => (segments || []).map((segment) => segment.t || "").join("");
const cellText = (html) => html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").trim();
const dssHeading = /^\s*(?:※\s*)?(?:주요\s*)?DSS\s*$/i;
const outsideCatalog = /^(?:3rd\s*party|third[ -]*party|타사)$/i;
function checklistOptions(value) {
  const lines = value.replace(wrappedChoice, "$1 ").replace(/(SmartThings?)[ \t]*\r?\n\s*(Pro\b)/gi, "$1 $2").replace(/(SmartThings?\s+Pro\s*-)[ \t]*\r?\n\s*(NBS\b)/gi, "$1 $2").replace(/\([^()]*\)/g, (option) => option.replace(/\s+/g, " "));
  return lines.split(/\r?\n/).flatMap((line) => {
    const parts = line.split(splitChoices);
    const options = [{ name: parts[0].trim(), excluded: false }];
    for (let i = 1; i < parts.length; i += 2) options.push({ name: parts[i + 1].trim(), excluded: unchecked.test(parts[i]) });
    return options.filter((row) => row.name);
  });
}
function checklistRows(text) {
  const rows = [];
  for (const table of text.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    let remaining = 0;
    for (const tr of table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi)];
      const heading = cells.findIndex((cell) => dssHeading.test(cellText(cell[2])));
      if (heading >= 0) remaining = Number(cells[heading][1].match(/\browspan\s*=\s*["']?(\d+)/i)?.[1] || 1);
      if (remaining <= 0) continue;
      remaining--;
      const values = cells.slice(heading + 1).map((cell) => cellText(cell[2]));
      if (values.some((value) => outsideCatalog.test(value))) continue;
      rows.push(...checklistOptions(values.join("\n")));
    }
  }
  let inDss = false;
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) {
      inDss = false;
      continue;
    }
    const cells = trimmed.slice(1).replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map(cellText);
    if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
    if (cells[0]) inDss = dssHeading.test(cells[0]);
    if (!inDss || cells.length < 2 || cells.some((value) => outsideCatalog.test(value))) continue;
    rows.push(...checklistOptions(cells.at(-1)));
  }
  return rows;
}
const categoryKeys = (product) => [product.cat, product.sc].map(keyOf);
const categories = (...names) => {
  const keys = names.map(keyOf);
  return (product) => categoryKeys(product).some((key) => keys.includes(key));
};
const commercialTv = categories("호텔 TV", "비즈니스 TV", "상업용 TV");
const normalTv = categories("TV");
const tv = (product) => commercialTv(product) || normalTv(product) && !/^SP-/i.test(product.model || "");
const signage = categories("LCD 사이니지", "스마트 LCD 사이니지");
const laundry = categories("세탁기", "건조기", "상업용 세탁 · 건조");
const families = [["냉장고|Refrigerator|Fridge", categories("냉장고")], ["식기세척기|Dishwasher", categories("식기세척기")], ["오븐|Oven", categories("오븐/큐커"), /오븐/], ["후드|Hood|Range Hood", categories("후드"), /Bespoke/i], ["세탁|Laundry|Washer / Dryer / Combo", (product) => laundry(product) && !/^WE/i.test(product.model || ""), /상업용 세탁 · 건조기|AI 콤보/], ["세탁기|Washer|Washing Machine", categories("세탁기"), /AI 세탁기/], ["건조기|Dryer", categories("건조기"), /AI 건조기/], ["시스템에어컨|SAC|System Air Conditioner", categories("시스템에어컨", "대형건물용"), /DVM S2/i], ["공기청정기|Air Purifier", categories("공기청정기")], ["청소기|Vacuum|Vacuum Cleaner", categories("청소기"), /^제트 핏$|^청소기$/i], ["사이니지|Signage|Digital Signage|LCD 사이니지|LCD Signage", (product) => signage(product) && !/전자칠판|마운트|스탠드/.test(product.cat), /QM55C/i], ["LED 사이니지|LED Signage", categories("LED 사이니지", "스마트 LED 사이니지")], ["TV|텔레비전", tv, /호텔 TV 55|비즈니스 TV|상업용 TV/], ["Commercial TV|Business TV|상업용 TV|비즈니스 TV", commercialTv, /호텔 TV 55|비즈니스 TV|상업용 TV/], ["Normal TV|일반 TV", (product) => tv(product) && !commercialTv(product), /Crystal UHD/i], ["호텔 TV|Hotel TV", categories("호텔 TV"), /호텔 TV 55/], ["Sound Device|Soundbar|Sound Bar|사운드바", categories("사운드바 · AV", "AV"), /soundbar|사운드바/i, /soundbar|사운드바/i], ["Harman Device|Harman Audio|하만 오디오", categories("하만 프로 오디오", "하만 오디오"), /JBL 프로 오디오/], ["Kiosk|키오스크", categories("키오스크")], ["Monitor|모니터", categories("모니터"), /스마트 모니터 M8/], ["Smartphone|스마트폰", categories("스마트폰", "갤럭시 스마트폰"), /갤럭시 A 시리즈/], ["Tablet|태블릿", categories("갤럭시 탭"), /갤럭시 탭 S11/], ["Note PC|Laptop|노트북", categories("노트북")], ["Wearable|웨어러블", (product) => categories("갤럭시 워치", "갤럭시 버즈", "갤럭시 링")(product) && !/스마트태그/i.test(product.name)], ["Galaxy Watch|갤럭시 워치", (product) => categories("갤럭시 워치")(product) && !/스마트태그/i.test(product.name)], ["Galaxy Buds|갤럭시 버즈", categories("갤럭시 버즈")]];
const familyLabels = new Map(families.flatMap(([labels, ...rules]) => {
  const family = { key: keyOf(labels.split("|")[0]), rules };
  return labels.split("|").map((label) => [keyOf(label), family]);
}));
const shorthandInGroup = /* @__PURE__ */ new Map([["ref", "Refrigerator"]]);
const optionParts = /^(.*?)\s*[（(]([^()（）]*)[)）]$/;
const groups = /* @__PURE__ */ new Set(["kitchen", "주방가전", "airsolution", "공조가전"]);
const broadLabels = /* @__PURE__ */ new Set(["제품", "디바이스", "장비", "가전", "가전제품", "모바일", "디스플레이", "공조", "기타", "device", "etc", "service", "solution"]);
function productFamilies(name, products) {
  const parts = name.match(optionParts);
  const label = parts?.[1] || name;
  const key = keyOf(label);
  if (parts && groups.has(key)) {
    return parts[2].split("/").flatMap((item) => productFamilies(shorthandInGroup.get(keyOf(item)) || item.trim(), products));
  }
  if (/^kiosk\s*-\s*harman device$/i.test(label)) {
    return ["Kiosk", "Harman Device"].flatMap((item) => productFamilies(item, products));
  }
  const variant = parts && { signage: { led: "LED Signage" }, tv: { commercial: "Commercial TV", normal: "Normal TV" }, laundry: { washer: "Washer", dryer: "Dryer" } }[key]?.[keyOf(parts[2])];
  if (variant) return productFamilies(variant, products);
  if (parts && !/^(?:lcd|led|etc\.?|commercial|normal|washer|dryer|combo|s-series|rugged|sound|light|buds|watch|ring)(?:\s*\/\s*(?:lcd|led|etc\.?|commercial|normal|washer|dryer|combo|s-series|rugged|sound|light|buds|watch|ring))*$/i.test(parts[2].trim())) return [];
  const known = familyLabels.get(key);
  if (known) return [known];
  if (!key || broadLabels.has(key) || !products.some((product) => categoryKeys(product).includes(key))) return [];
  return [{ key, rules: [categories(label)] }];
}
const solutionAliases = /* @__PURE__ */ new Map([["smartthingpro", "smartthingspro"], ["smartthingpronbs", "smartthingspro"], ["smartthingspronbs", "smartthingspro"], ["스마트싱스프로", "smartthingspro"], ["스마트씽스프로", "smartthingspro"], ["녹스", "knox"]]);
const solutionKey = (value) => {
  const key = keyOf(value).replace(/^(?:samsung|삼성전자|삼성)/, "");
  return solutionAliases.get(key) || key;
};
const scopedSolutionNames = (name) => /^dex\s+vxt$/i.test(name) ? ["DeX", "VXT"] : [name];
export function planDssFamilyMatches(p, { products, solutions, text = [], explicitProductIds = [] }) {
  const form = p.req?.freeMode === "free" ? null : p.req?.form;
  const checklist = [.../* @__PURE__ */ new Set([textOf(p.req?.free), ...text])].flatMap(checklistRows);
  const productsByFamily = /* @__PURE__ */ new Map();
  const allowed = /* @__PURE__ */ new Set(), blocked = /* @__PURE__ */ new Set();
  const selected = /* @__PURE__ */ new Set();
  const previouslyMatched = new Set(p.matchExtract?.refs || []);
  const explicitProducts = explicitProductIds.map((id) => "product:" + id);
  const keys = { product: "products", solution: "solutions" };
  const linked = (kind, id) => (p.ctx?.[keys[kind]] || []).includes(id);
  const pick = (kind, refs, explicit = []) => explicit.find((ref) => refs.includes(ref)) || kind === "product" && explicitProducts.find((ref) => refs.includes(ref)) || refs.find((ref) => linked(kind, ref.slice(kind.length + 1))) || refs.find((ref) => previouslyMatched.has(ref)) || refs[0];
  const productOptions = (family) => {
    const [same, preferred, required] = family.rules;
    return products.filter((product) => same(product) && (!required || required.test(product.name))).sort((a, b) => Number(!!preferred?.test(b.name)) - Number(!!preferred?.test(a.name)) || Number(!!b.cur) - Number(!!a.cur) || Number(!!b.model) - Number(!!a.model));
  };
  const remember = (kind, options, excluded, explicit = []) => {
    if (!options.length) return;
    const refs = options.map((item) => kind + ":" + item.id);
    for (const ref of refs) (excluded ? blocked : allowed).add(ref);
    if (!excluded) selected.add(pick(kind, refs, explicit));
  };
  const uniqueOptions = /* @__PURE__ */ new Map();
  for (const { name, excluded } of checklist) {
    const key = keyOf(name);
    if (!uniqueOptions.has(key) || !excluded) uniqueOptions.set(key, { name, excluded });
  }
  const resolve = (name, excluded, explicit, kind) => {
    for (const family of kind === "solution" ? [] : productFamilies(name, products)) {
      const options = productOptions(family);
      if (!options.length) continue;
      if (!excluded) productsByFamily.set(family.key, options.map((item) => item.id));
      remember("product", options, excluded, explicit);
    }
    if (kind === "product") return;
    for (const label of scopedSolutionNames(name)) {
      const key = solutionKey(label);
      if (key && !broadLabels.has(key)) remember("solution", solutions.filter((item) => solutionKey(item.name) === key), excluded, explicit);
    }
  };
  for (const { name, excluded } of uniqueOptions.values()) resolve(name, excluded, []);
  for (const [kind, rows] of [["product", form?.dss?.products], ["solution", form?.dss?.solutions]]) {
    for (const row of rows || []) {
      if (uniqueOptions.has(keyOf(row.name))) continue;
      const status = outOfScope(row.status);
      const name = String(row.name || "").trim();
      const explicit = [...dssRefs(row), ...(row.segs || []).map((segment) => segment.ref).filter(Boolean)];
      if (!status && explicit.length) {
        for (const ref of explicit) allowed.add(ref);
        continue;
      }
      resolve(name, status, explicit, kind);
    }
  }
  const productsOf = /* @__PURE__ */ new Map();
  for (const ids of productsByFamily.values()) {
    const chosen = ids.find((id) => selected.has("product:" + id));
    if (chosen) {
      for (const id of ids) if (!selected.has("product:" + id)) productsOf.set(id, chosen);
    }
  }
  const excludedRefs = new Set([...blocked].filter((ref) => !allowed.has(ref)));
  const representatives = (name, exactIds = []) => {
    const groups2 = productFamilies(name, products).map(productOptions).filter((options) => options.length);
    if (!groups2.length) return null;
    const exact = exactIds.map((id) => "product:" + id);
    return [...new Set(groups2.map((options) => pick("product", options.map(({ id }) => "product:" + id).filter((ref) => !excludedRefs.has(ref)), exact)).filter(Boolean).map((ref) => ref.slice("product:".length)))];
  };
  return { selected: [...selected], blocked: excludedRefs, productsOf, representatives };
}
export function applyDssFamilyMatches(draft, plan) {
  const before = draft.matchExtract || {};
  const previous = new Set(before.refs || []);
  let changed = false;
  for (const [kind, bucket] of [["product", "products"], ["solution", "solutions"]]) {
    const original = draft.ctx[bucket] || [];
    const kept = original.filter((id) => {
      const ref = kind + ":" + id;
      if (!plan.blocked.has(ref) || !previous.has(ref)) return true;
      previous.delete(ref);
      return false;
    });
    for (const ref of plan.selected) {
      const [type, id] = ref.split(":");
      if (type !== kind || previous.has(ref) || kept.includes(id)) continue;
      kept.push(id);
      previous.add(ref);
    }
    if (kept.length === original.length && kept.every((id, index) => id === original[index])) continue;
    draft.ctx[bucket] = kept;
    changed = true;
  }
  if (changed) draft.matchExtract = { ...before, v: before.v ?? (before.refs?.length ? void 0 : EXTRACT_VERSION), refs: [...previous] };
  return changed;
}
