import { KNOWLEDGE_SECTIONS } from "./deck-knowledge.js";
const REFERENCE_SECTIONS = new Set(KNOWLEDGE_SECTIONS.filter(([key]) => ["case", "effect"].includes(key)).map(([, label]) => label));
const EXCLUDED = /^\s*(?:[-*]\s*)?(?:\[(?:제외·미선택|기존·참고)\]|(?:제외|미선택|(?:과거|기존|참고|비교)\s*사례|기존 설비|타사|out of scope|reference only)\s*[:：])/i;
const REFERENCE_SLIDE = /^(?:\[\d+쪽\]\s*)?(?:\[별첨\]|\[부록\]|(?:도입|구축|적용)\s*사례|case study\b)/i;
const EXCLUDED_CLAUSE = /(?:제외(?:합니다|한다|됨|함)?|미도입|미사용|미선택|도입하지\s*않[가-힣]*|필요\s*없[가-힣]*|out of scope|not (?:required|included))\s*[.!?。]?$/i;
const TARGET = /[■◼☑]|도입|설치|제안|배치|배포|지급|구축|적용|필요|제공|포함|\b(?:install|deploy|include|provide|propose|required)\b/i;
export function matchingEvidence(text, deck) {
  const kb = deck?.use === "content" ? deck.kb : null;
  const referenceLines = new Set((kb?.sections || []).filter((s) => REFERENCE_SECTIONS.has(s.label) || ["case", "effect"].includes(s.key)).flatMap((s) => (s.entries || []).flatMap((e) => [`[${e.n}쪽] ${e.title}`.trim(), ...(e.facts || []).map((fact) => "- " + fact)])));
  const inventory = kb?.items?.join(", ");
  let section = "", referenceSlide = false;
  return String(text || "").split("\n").map((line) => {
    const trimmed = line.trim();
    const heading = trimmed.match(/^#{1,6}\s+(.+)/)?.[1];
    if (heading) {
      section = heading;
      referenceSlide = false;
    }
    if (/^\[\d+쪽\]/.test(trimmed)) referenceSlide = REFERENCE_SLIDE.test(trimmed);
    if (EXCLUDED.test(line) || referenceSlide) return "";
    if (REFERENCE_SECTIONS.has(section) && (heading || !kb || referenceLines.has(trimmed))) return "";
    if (section === "제품 · 솔루션" && (heading || trimmed && inventory?.startsWith(trimmed))) return "";
    return line.replace(/[□☐][^□☐■◼☑☒✅✓|\n]*/gu, "").split(/(?<=[.!?。,;])(?=\s)/).filter((clause) => !EXCLUDED_CLAUSE.test(clause.trim().replace(/[,;]$/, ""))).join("");
  }).join("\n");
}
const tokens = (text) => [...String(text || "").normalize("NFKC").matchAll(/[a-z0-9]+|[가-힣]+/gi)];
const term = (words) => words.map((word) => word[0].toLowerCase()).join("");
const ignored = /* @__PURE__ */ new Set(["기기", "설비", "공조", "가전", "장비", "디스플레이", "모바일", "서비스", "솔루션", "시스템", "플랫폼", "에너지", "실내", "실외", "오피스", "제품", "시설", "삼성", "삼성전자", "samsung", "device", "system", "service", "solution", "other"]);
const particle = /(?:에서는|에서도|에서|으로|에는|에도|까지|은|는|을|를|이|가|의|에|와|과|도|만)$/;
export function indexDssEvidence(products, solutions) {
  const terms = /* @__PURE__ */ new Map(), initialisms = /* @__PURE__ */ new Map();
  const add = (value, kind, item, identity = false) => {
    const key = term(tokens(value));
    if (key.length < 2 || ignored.has(key) || /^\d+$/.test(key)) return;
    const rows = terms.get(key) || /* @__PURE__ */ new Map();
    const ref = kind + ":" + item.id;
    const before = rows.get(ref);
    rows.set(ref, { kind, item, identity: identity || !!before?.identity });
    terms.set(key, rows);
  };
  for (const [kind, items] of [["product", products], ["solution", solutions]]) {
    for (const item of items) {
      const name = String(item.name || "").replace(/^(?:삼성전자|삼성|Samsung)\s+/i, "");
      add(item.name, kind, item, true);
      add(name, kind, item, true);
      for (const label of [item.cat, item.sc]) add(label, kind, item);
      for (const value of (item.kw || []).flatMap((label) => String(label).split(/[,;›]/))) {
        add(value, kind, item);
        const words = value.trim().split(/\s+/);
        if (words.length < 3 || words.length > 6 || !words.every((word) => /^[A-Z][a-z]{2,}$/.test(word))) continue;
        const key = words.map((word) => word[0]).join("");
        const rows = initialisms.get(key) || /* @__PURE__ */ new Map();
        rows.set(kind + ":" + item.id, { kind, item, identity: true });
        initialisms.set(key, rows);
      }
    }
  }
  const shortTerms = [...terms].filter(([key]) => /^[a-z]{3,6}$/.test(key));
  return { terms, initialisms, shortTerms };
}
export function nearbyAcronyms(name, index, kind) {
  if (!/^[A-Z]{3,6}$/.test(name)) return [];
  const key = name.toLowerCase();
  return index.shortTerms.flatMap(([alias, rows]) => {
    const [longer, shorter] = key.length > alias.length ? [key, alias] : [alias, key];
    return longer.length === shorter.length + 1 && Array.from(longer).some((_, i) => longer.slice(0, i) + longer.slice(i + 1) === shorter) ? [...rows.values()].filter((row) => row.kind === kind).map((row) => row.item) : [];
  }).slice(0, 2);
}
export function catalogDssEvidence(text, index) {
  const hits = /* @__PURE__ */ new Map();
  for (const line of text.split("\n")) {
    if (/^\s*(?:#{1,6}\s|\[첨부\]|\[(?:자유형식 요구사항|사업 배경·상세 정보)\])/.test(line)) continue;
    const normalized = line.normalize("NFKC");
    const words = tokens(normalized);
    for (let start = 0; start < words.length; start++) {
      for (let end = Math.min(words.length, start + 6); end > start; end--) {
        const phrase = words.slice(start, end);
        const last = phrase.at(-1), tail = last[0];
        const short = /^[가-힣]{3,}$/.test(tail) ? tail.replace(particle, "") : tail;
        const key = term(phrase);
        const shortened = key.slice(0, key.length - tail.length) + short.toLowerCase();
        const initialism = end === start + 1 ? index.initialisms.get(tail) : null;
        const exact = index.terms.get(key), rows = initialism?.size === 1 ? initialism : exact || index.terms.get(shortened);
        if (!rows || rows.size > 45) {
          if (end === start + 1 && /^[A-Z]{3,6}$/.test(tail) && !ignored.has(tail.toLowerCase())) {
            if (!hits.has(tail.toLowerCase())) hits.set(tail.toLowerCase(), { name: tail, matches: [], verified: null });
          }
          continue;
        }
        const name = normalized.slice(phrase[0].index, last.index + (initialism?.size === 1 || exact ? tail.length : short.length));
        const record = hits.get(term(tokens(name)));
        const matches = [...rows.values()];
        const identity = matches.filter((row) => row.identity);
        const verified = TARGET.test(line) && identity.length === 1 && (initialism?.size === 1 || identity[0].kind === "solution") ? identity[0] : null;
        if (!record || verified) hits.set(term(tokens(name)), { name, matches, verified });
        start = end - 1;
        break;
      }
    }
  }
  return [...hits.values()];
}
