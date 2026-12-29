import CONCEPTS from "../domain/slides/image-concepts.json" with { type: "json" };
const patterns = CONCEPTS.aliases.map((aliases) => new RegExp(aliases.map((alias) => {
  const phrase = alias.replace(/ /g, "[\\s-]*");
  return /^[a-z]/.test(alias) ? "\\b" + phrase + "\\b" : phrase;
}).join("|"), "iu"));
const rooms = CONCEPTS.aliases.flatMap((aliases, i) => CONCEPTS.rooms.includes(aliases[0]) ? [i] : []);
export function imageConcepts(text) {
  const matched = /* @__PURE__ */ new Set();
  for (const [i, pattern] of patterns.entries()) if (pattern.test(text)) matched.add(i);
  return matched;
}
export function conceptCoverage(query, document) {
  if (!query.size) return 0;
  let matches = 0;
  for (const id of query) if (document.has(id)) matches++;
  return matches / query.size;
}
export function otherRoom(expected, observed) {
  const wanted = imageConcepts(expected), seen = imageConcepts(observed);
  return rooms.some((i) => wanted.has(i)) && rooms.some((i) => seen.has(i)) && !rooms.some((i) => wanted.has(i) && seen.has(i));
}
