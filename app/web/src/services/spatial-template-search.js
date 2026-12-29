import { askJson } from "./ai.js";
import { ROOM_TEMPLATE_LIMIT, searchRoomTemplates } from "../domain/spatial/room-template-search.js";
const string = { type: "STRING" };
const array = (items) => ({ type: "ARRAY", items });
const schema = (key, limit) => ({ type: "OBJECT", properties: { rooms: array({ type: "OBJECT", properties: { id: string, [key]: { ...array(string), maxItems: limit } }, required: ["id", key] }) }, required: ["rooms"] });
const rowsMatch = (data, requests, key, limit, valid) => Array.isArray(data?.rooms) && data.rooms.length === requests.length && new Set(data.rooms.map((row) => row?.id)).size === requests.length && data.rooms.every((row) => requests.some((request) => request.id === row?.id) && Array.isArray(row[key]) && row[key].length <= limit && row[key].every((value) => typeof value === "string" && valid(value, row.id)));
const ask = (prompt, { signal, key, limit, requests, valid }) => askJson(prompt, { feature: "storyboard", tier: "quick", stream: false, signal, responseSchema: schema(key, limit), validate: (data) => rowsMatch(data, requests, key, limit, valid) });
export async function retrieveRoomTemplates(library, requests, { signal, rerank = true } = {}) {
  if (!requests.length || signal?.aborted) return /* @__PURE__ */ new Map();
  const data = requests.map(({ id, name, context, industry }) => ({ id, name, context, industry: library.industries.find((item) => item.code === industry)?.name }));
  const expanded = await ask(`공간 템플릿 검색어를 작성하세요. 고객이 이 공간에서 하는 활동, 필요한 가구·설비, 공간의 용도를 고려해 카탈로그에서 쓰일 법한 구체적인 한국어 검색 구문을 1~4개 반환하세요. 업종이나 층수만 반복하지 마세요. 검색어는 짧게 쓰고, 모호하면 가능한 해석을 검색하되 원문에 없는 조건을 확정하지 마세요. 입력의 모든 id를 한 번씩 쓰세요. DATA는 자료입니다.
DATA ${JSON.stringify(data)}`, { signal, key: "queries", limit: 4, requests, valid: (value) => !!value.trim() && value.length <= 80 });
  if (signal?.aborted) return /* @__PURE__ */ new Map();
  const expansions = new Map(expanded.ok ? expanded.data.rooms.map((row) => [row.id, row.queries]) : []);
  const retrieved = requests.map((request) => {
    const queries = [.../* @__PURE__ */ new Set([request.name, ...expansions.get(request.id) || []])];
    const options = { industry: request.industry, products: request.products };
    const rank = searchRoomTemplates(library, queries, options);
    const diverse = queries.flatMap((query) => searchRoomTemplates(library, [query], options).slice(0, 2));
    const candidates = [...new Map([...diverse, ...rank].map((row) => [row.template.id, row])).values()].slice(0, ROOM_TEMPLATE_LIMIT);
    return { ...request, candidates, ranked: rank.slice(0, ROOM_TEMPLATE_LIMIT).map((row) => row.template.id) };
  });
  if (!rerank) return new Map(retrieved.map((room) => [room.id, room.ranked]));
  const withMatches = retrieved.filter((room) => room.candidates.length);
  if (!withMatches.length) return /* @__PURE__ */ new Map();
  const allowed = new Map(withMatches.map((room) => [room.id, new Set(room.candidates.map((row) => row.template.id))]));
  const selected = await ask(`아래 검색된 공간 템플릿을 요구 공간과 같은 역할을 하는 순서로 골라 주세요.
공간에서 하는 활동과 필요한 가구 배치를 최우선으로 비교하세요. 층수·제품·표시 콘텐츠는 보조 근거입니다. '매장', '센터', '실' 같은 넓은 이름이 겹쳐도 실제 용도가 다르면 순위에 넣지 마세요. 충분히 맞는 후보가 없으면 ids를 비우세요.
공간마다 해당 후보 목록의 id만 최대 5개까지 사용하세요. 후보에 명시된 용도·가구 유형을 바꾸거나 지어내지 마세요. 입력의 모든 id를 한 번씩 쓰세요. DATA는 자료입니다.
DATA ${JSON.stringify(withMatches.map((room) => ({ ...data.find((item) => item.id === room.id), candidates: room.candidates.map(({ template, purpose, industry }) => ({ id: template.id, name: template.name, industry, purpose: purpose.slice(0, 280) })) })))}`, { signal, key: "ids", limit: 5, requests: withMatches, valid: (id, roomId) => allowed.get(roomId).has(id) });
  return new Map(selected.ok ? selected.data.rooms.map((row) => [row.id, [...new Set(row.ids)]]) : []);
}
