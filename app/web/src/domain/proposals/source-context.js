export const SOURCE_CONTEXT_LIMITS = Object.freeze({ chars: 8e3, chunk: 800, perSource: 2400, chunks: 12, keywords: 32 });
const STOP = new Set("그리고 하지만 대한 위한 관련 고객 요구 요구사항 제안 제안서 원문 확인 필요 해야 합니다 합니다 입니다 있습니다 합니다 내용을 경우 적용 제공 통해 사용 구성 검토".split(" "));
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function referenceKeywords(items, query = "") {
  const terms = /* @__PURE__ */ new Map();
  const add = (text, weight) => {
    for (const word of String(text || "").match(/[가-힣]{2,}|[a-z0-9][a-z0-9._%+-]*/gi) || []) {
      const term = word.replace(/(?:에서는|으로는|에서|으로|까지|부터|해야|한다|합니다|입니다|은|는|이|가|을|를|의|에|와|과)$/, "");
      const key = term.toLowerCase();
      if (term.length < 2 || term.length > 60 || STOP.has(term)) continue;
      const old = terms.get(key);
      terms.set(key, { term: old?.term || term, weight: Math.max(old?.weight || 0, weight) });
    }
  };
  add(query, 4);
  for (const item of items) {
    add(item.text, 2);
    for (const ref of item.refs || []) add(ref.quote, 1);
  }
  return [...terms.values()].sort((a, b) => b.weight - a.weight || b.term.length - a.term.length).slice(0, SOURCE_CONTEXT_LIMITS.keywords).map((row) => row.term);
}
function occurrences(text, keyword) {
  const pattern = [...keyword.replace(/\s/g, "")].map(escape).join("\\s*");
  if (!pattern) return { count: 0, hits: [] };
  const re = new RegExp(pattern, "giu"), first = [], last = [];
  let match, count = 0;
  while (match = re.exec(text)) {
    const hit = { start: match.index, end: re.lastIndex };
    if (first.length < 8) first.push(hit);
    else {
      last.push(hit);
      if (last.length > 8) last.shift();
    }
    count++;
  }
  return { count, hits: [...first, ...last] };
}
export function retrieveSourceChunks(sources, items, query = "") {
  const keywords = referenceKeywords(items, query), candidates = [], matched = /* @__PURE__ */ new Set();
  const refs = items.flatMap((item) => item.refs || []);
  sources.forEach((source, sourceIndex) => {
    const text = source.text || "", cap = Math.min(SOURCE_CONTEXT_LIMITS.chunk, Math.floor(text.length * (text.length <= 80 ? 0.6 : 0.3)));
    if (cap < 2) return;
    const hits = [];
    for (const keyword of keywords) {
      const found = occurrences(text, keyword);
      for (const hit of found.hits) hits.push({ ...hit, keyword, score: 2 + 8 / found.count + (query.toLowerCase().includes(keyword.toLowerCase()) ? 20 : 0) });
    }
    for (const ref of refs.filter((ref2) => ref2.source_id === source.id && ref2.quote)) {
      for (const hit of occurrences(text, ref.quote).hits) hits.push({ ...hit, keyword: "", score: 24 });
    }
    const windows = hits.filter((hit) => hit.end - hit.start <= cap).map((hit) => {
      let start = Math.max(0, Math.min(text.length - cap, hit.start - Math.floor((cap - hit.end + hit.start) / 2)));
      let end = start + cap;
      if (text.charCodeAt(start) >= 56320 && text.charCodeAt(start) <= 57343) start++;
      if (text.charCodeAt(end) >= 56320 && text.charCodeAt(end) <= 57343) end--;
      const inside = hits.filter((other) => other.start >= start && other.end <= end);
      return { sourceIndex, start, end, score: hit.score + new Set(inside.map((x) => x.keyword).filter(Boolean)).size * 3, keywords: [...new Set(inside.map((x) => x.keyword).filter(Boolean))] };
    }).sort((a, b) => b.score - a.score || a.start - b.start);
    const selected = [];
    for (const window of windows) {
      const overlap = selected.find((x) => x.start <= window.end && window.start <= x.end);
      if (overlap) {
        const start = Math.min(overlap.start, window.start), end = Math.max(overlap.end, window.end);
        const mergeCap = Math.min(SOURCE_CONTEXT_LIMITS.chunk, Math.max(cap, Math.floor(text.length * 0.35)));
        if (end - start <= mergeCap) {
          Object.assign(overlap, { start, end, keywords: [.../* @__PURE__ */ new Set([...overlap.keywords, ...window.keywords])] });
        }
      } else selected.push(window);
      if (selected.length >= 12) break;
    }
    candidates.push(...selected);
  });
  candidates.sort((a, b) => b.score - a.score || a.sourceIndex - b.sourceIndex || a.start - b.start);
  const groups = /* @__PURE__ */ new Map();
  let budget = SOURCE_CONTEXT_LIMITS.chars, count = 0;
  for (const hit of candidates) {
    const source = sources[hit.sourceIndex], group = groups.get(hit.sourceIndex) || { chunks: [], chars: 0 };
    const length = hit.end - hit.start, separator = group.chunks.length ? 5 : 0;
    if (count >= SOURCE_CONTEXT_LIMITS.chunks || length + separator > budget || group.chars + length > Math.min(SOURCE_CONTEXT_LIMITS.perSource, Math.floor(source.text.length * 0.7))) continue;
    group.chunks.push({ start: hit.start, end: hit.end, text: source.text.slice(hit.start, hit.end), keywords: hit.keywords });
    group.chars += length;
    budget -= length + separator;
    count++;
    matched.add(source.id);
    groups.set(hit.sourceIndex, group);
  }
  const originals = [...groups].map(([i, group]) => {
    const source = sources[i], chunks = group.chunks.sort((a, b) => a.start - b.start);
    const quotes = refs.filter((ref) => ref.source_id === source.id);
    return { source_id: source.id, label: source.label, kind: source.kind, source_length: source.text.length, text: chunks.map((chunk) => chunk.text).join("\n[…]\n"), chunks, excerpt: true, partial: !!source.partial || quotes.some((ref) => !occurrences(source.text, ref.quote).count) };
  });
  return { originals, retrieval: { version: 1, keywords, used_chars: SOURCE_CONTEXT_LIMITS.chars - budget, unmatched_source_ids: [...new Set(refs.map((ref) => ref.source_id))].filter((id) => !matched.has(id)) } };
}
export function projectReferenceProposal(proposal, context) {
  const lines = context ? [context.overview, ...Object.values(context.sections).flat()].map((item) => `[${item.kind}] ${item.text}`).join("\n") : "";
  const form = proposal.req?.form || {};
  const document = Object.fromEntries(["id", "title", "customer", "ind", "indName", "ctx", "parts"].filter((key) => key in proposal).map((key) => [key, proposal[key]]));
  return { ...document, req: { free: lines ? [{ t: lines }] : [], files: [], form: { project: String(form.project || proposal.title || "").slice(0, 200), customer: String(form.customer || proposal.customer || "").slice(0, 200), target: String(form.target || "").slice(0, 200), keymen: [], note: "" } } };
}
