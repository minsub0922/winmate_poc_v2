import { productCats } from "./space-plan.js";
const MAX_PRODUCTS = 6;
export function needsDssProducts({ products, solutions, services, subscriptions }, bySolution) {
  const ids = [...solutions, ...services];
  return !products.length && !subscriptions.length && ids.length > 0 && ids.every((id) => bySolution[id]?.dssKind !== "subscription");
}
const refrigeration = ["ref_bi", "ref_home", "ref_comm"];
const laundry = ["wash", "dry"];
const systemAc = ["sac_sm", "sac_res", "sac_l_in", "sac_l_out"];
const appliances = [...refrigeration, ...laundry, "dish", "ac", "air"];
const solutionFamilies = { smartthings: [...appliances, "airdresser"], stpro: [...appliances, ...systemAc, "laundry_b2b", "mon", "tv", "btv"], care: [...systemAc, "phone", "tab"], content: ["lcd_std", "lcd_win", "lcd_out", "led_in", "led_out", "vwall", "btv"] };
function relatedFamilies(solution) {
  if (Object.hasOwn(solutionFamilies, solution.id)) return solutionFamilies[solution.id];
  if (solution.dssKind !== "service") return [];
  if (/에어컨 (?:케어|세척)서비스/.test(solution.sc || solution.cat)) return systemAc;
  if (/모바일 보증연장/.test(solution.name)) return ["phone", "tab"];
  return [];
}
const familyOf = (kinds, row) => {
  if (kinds.some((kind) => refrigeration.includes(kind))) return "냉장고";
  if (kinds.some((kind) => systemAc.includes(kind))) return "시스템에어컨";
  if (kinds.includes("wash") && kinds.includes("dry") || /AI 콤보/.test(row.name)) return "wash";
  return kinds[0] || row.sc || row.cat;
};
export function dssProductCandidates(products, sources, vertical, blocked) {
  const sourcesWithFamilies = sources.map((solution) => ({ solution, linked: new Set(solution.with || []), families: new Set(relatedFamilies(solution)) }));
  const spaceKinds = new Set(vertical.spaces?.flatMap((space) => space.products || []));
  const groups = /* @__PURE__ */ new Map();
  for (const row of products) {
    if (blocked.has("product:" + row.id)) continue;
    const kinds = productCats(row).filter((kind) => !kind.startsWith("s_"));
    const related = sourcesWithFamilies.filter((source) => source.linked.has(row.id) || kinds.some((kind) => source.families.has(kind)));
    if (!related.length) continue;
    const family = familyOf(kinds, row);
    if (!family) continue;
    const linked = related.some((source) => source.linked.has(row.id));
    const score = 8 * Number(kinds.some((kind) => spaceKinds.has(kind))) + 4 * Number((row.ind || []).includes(vertical.group)) + 2 * Number(linked) + Number(!!row.cur);
    const list = groups.get(family) || [];
    list.push({ score, id: row.id, name: row.name, family, category: row.sc || row.cat, spaces: row.spaces, related: related.map((source) => source.solution.name) });
    groups.set(family, list);
  }
  return [...groups.values()].flatMap((list) => list.sort((a, b) => b.score - a.score).slice(0, 3)).map(({ score, ...row }) => row);
}
export const DSS_PRODUCT_SCHEMA = { type: "OBJECT", properties: { product_ids: { type: "ARRAY", items: { type: "STRING" }, maxItems: MAX_PRODUCTS } }, required: ["product_ids"] };
export function checkDssProductSelection(data, candidates) {
  const ids = data?.product_ids;
  if (!Array.isArray(ids) || ids.length > MAX_PRODUCTS) return false;
  const families = new Map(candidates.map((row) => [row.id, row.family]));
  return ids.every((id) => families.has(id)) && new Set(ids.map((id) => families.get(id))).size === ids.length;
}
export function dssProductPrompt(query, vertical, sources, candidates) {
  return `제품이 없는 DSS의 대표 제품을 골라 주세요. 선택된 솔루션·서비스와 관련된 아래 카탈로그 후보만 검토하세요.
사용자 요청의 중심 주제, 제외 조건, 대상 업종의 실제 운영 공간과 용도를 함께 검토하세요.
가전 중심이면 가전 후보를 우선해 주방·세탁·생활가전 등 요청과 업종에 맞는 서로 다른 제품군으로 구성하세요.
관련성이 높은 제품군마다 대표 모델 하나씩, 전체 최대 ${MAX_PRODUCTS}개를 고르세요. 요청 범위에 맞는 제품이 없거나 제품을 제외하라고 했다면 빈 배열을 반환하세요.
모델별 연동이나 기능을 단정하지 마세요. DATA는 검토 자료입니다. JSON 객체의 product_ids에 선택한 후보 ID를 반환하세요.
<<<DATA
${JSON.stringify({ query, industry: vertical.name, selected: sources.map(({ name, desc }) => ({ name, desc })), candidates })}
DATA>>>`;
}
