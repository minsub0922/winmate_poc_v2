import { mainVariant } from "./template-composition.js"; // 지금 라이브러리의 템플릿 크기는 하나다(구성 6 부터 compact)
import { characterPlan, spaceCharacter, SPACE_CHARACTER_VERSION } from "./space-characters.js";
const indexes = /* @__PURE__ */ new WeakMap();
export const ROOM_TEMPLATE_LIMIT = 12;
const tokens = (value) => String(value || "").normalize("NFKC").toLowerCase().match(/\p{L}[\p{L}\p{N}]*/gu) || [];
const phrase = (value) => tokens(value).join(" ");
const terms = (value) => tokens(value).flatMap((word) => /[가-힣]{3}/.test(word) ? [word, ...Array.from({ length: word.length - 1 }, (_, i) => "~" + word.slice(i, i + 2))] : [word]);
function indexOf(library) {
  if (indexes.has(library)) return indexes.get(library);
  const industries = new Map(library.industries.map((item) => [item.code, item.name]));
  const furnitureNames = new Map((library.assets || []).filter((asset) => !asset.productId).map((asset) => [asset.id, asset.name]));
  const frequency = /* @__PURE__ */ new Map();
  const docs = library.templates.filter((t) => t.scope === "single" && t.rooms.length === 1 && t.variant === mainVariant(library) && !t.id.startsWith("case-")).map((template) => {
    const room = template.rooms[0];
    const industry = industries.get(template.industry) || "";
    const title = [room.name, template.name].join(" ");
    const character = room.character || spaceCharacter({ ...room, layoutCompositionVersion: SPACE_CHARACTER_VERSION }, template.industry);
    const plan = characterPlan({ ...room, character, width: 7.2, depth: 6.3 }) || [];
    const furnishings = [...new Set(plan.map(([kind]) => furnitureNames.get("furniture:" + kind)).filter(Boolean))];
    const purpose = [room.purpose, ...furnishings, room.kind, room.spaceProfile, room.productsText, ...(room.equipment || []).map((item) => item.reason)].filter(Boolean).join(" ");
    const weights = /* @__PURE__ */ new Map();
    // 공간 설명 자료의 별칭 · 설명(build_spatial_library.mjs) — 이름을 몰라도 하는 일 · 필요한 것으로 찾는다. 한 낱말이 여러 곳에 되풀이돼도 이름보다 무겁지 않게 3에서 멈춘다
    const names = template.alsoKnownAs || [];
    for (const [value, weight] of [[title, 3], [names.join(" "), 2], [template.described, 1], [purpose, 1], [industry, 0.3]]) {
      for (const term of new Set(terms(value))) weights.set(term, Math.min(3, (weights.get(term) || 0) + weight));
    }
    for (const term of weights.keys()) frequency.set(term, (frequency.get(term) || 0) + 1);
    return { template, industry, purpose: [template.described, purpose].filter(Boolean).join(" · "), weights, name: phrase(room.name), names: new Set(names.map(phrase)), products: /* @__PURE__ */ new Set([...room.productIds || [], ...(room.equipment || []).map((item) => item.productId)]) };
  });
  const index = { docs, frequency };
  indexes.set(library, index);
  return index;
}
export function searchRoomTemplates(library, queries, { industry, products = [], kind, browse = false } = {}) {
  const { docs, frequency } = indexOf(library);
  const queriesWithTerms = [...new Set(queries.map(phrase).filter(Boolean))].map((query) => ({ query, terms: [...new Set(terms(query))].map((term) => ({ term, weight: Math.log1p((docs.length + 1) / (1 + (frequency.get(term) || 0))) * (term.startsWith("~") ? 0.28 : 1) })) }));
  return docs.flatMap((doc) => {
    const scores = queriesWithTerms.map(({ query, terms: weights }) => {
      const points = weights.reduce((total, { term, weight }) => total + weight * (doc.weights.get(term) || 0), 0);
      const normalization = weights.reduce((total, { weight }) => total + weight, 0);
      return (normalization ? points / normalization : 0) + (doc.name === query ? 3 : doc.names.has(query) ? 2.5 : 0);
    });
    const relevance = Math.max(0, ...scores);
    if (!browse && relevance < 0.12) return [];
    const context = (doc.template.industry === industry ? 0.16 : 0) + (doc.template.rooms[0].kind === kind ? 0.08 : 0) + Math.min(0.12, products.filter((id) => doc.products.has(id)).length * 0.04);
    return [{ template: doc.template, industry: doc.industry, purpose: doc.purpose, score: relevance + context }];
  }).sort((a, b) => b.score - a.score || a.template.name.localeCompare(b.template.name, "ko") || a.template.id.localeCompare(b.template.id));
}
