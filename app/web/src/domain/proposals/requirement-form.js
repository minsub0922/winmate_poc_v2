export const FORM_FIELDS = [["project", "프로젝트명"], ["customer", "고객사"], ["space", "제안 공간"], ["target", "최종 제안대상"]];
export const DSS_STATUS = { included: "제안 범위", conditional: "조건부", reference: "기존·참고", excluded: "제외·미선택" };
export const emptyDss = () => ({ products: [], solutions: [] });
const text = (value) => Array.isArray(value) ? value.map((s) => s.t ?? (s.ref ? "@" + s.ref : "")).join("") : String(value || "");
const has = (value) => !!text(value).trim();
const keymanInput = (person, form) => has(person.name) || (person.reqs || []).some(has) || Number(person.weight || 0) > 0 && (Number(person.weight) !== 100 || form.dss != null);
export const inventoryOf = (form) => [...form?.dss?.products || [], ...form?.dss?.solutions || []];
export const dssRefs = (row) => [...new Set([...row.refs || [], row.ref].filter(Boolean))];
export const inputKey = (p) => JSON.stringify([p.req?.free, p.req?.form]);
export function hasRequirementInput(p) {
  const f = p.req?.form || {};
  return has(p.req?.free) || FORM_FIELDS.some(([key]) => has(f[key])) || has(f.details) || has(f.note) || inventoryOf(f).length > 0 || (f.keymen || []).some((k) => keymanInput(k, f));
}
export function dssSegments(row, validRef = () => true) {
  if (Array.isArray(row.segs)) return row.segs;
  const line = [row.name, row.detail].filter(Boolean).join(" — ");
  return [{ t: line }, ...dssRefs(row).filter(validRef).flatMap((ref) => [{ t: " " }, { ref }])];
}
export function formSegments(form, validRef = () => true, { includeAuthor = true } = {}) {
  const out = [];
  const add = (label, segments) => {
    if (!has(segments)) return;
    if (out.length) out.push({ t: "\n\n" });
    out.push({ t: label + "\n" }, ...Array.isArray(segments) ? segments : [{ t: segments }]);
  };
  for (const [key, label] of FORM_FIELDS) add(label, form[key] || "");
  add("사업 배경·상세 정보", form.detailsSegs || form.details || "");
  for (const [index, keyman] of (form.keymen || []).entries()) {
    const rows = (keyman.reqs || []).filter(has).flatMap((r, i) => [...i ? [{ t: "\n" }] : [], ...Array.isArray(r) ? r : [{ t: String(r) }]]);
    const heading = (keyman.name || "미배정") + (keyman.weight > 0 ? ` · 가중치 ${keyman.weight}%` : "") + " 요구사항";
    if (rows.length) add(heading, rows);
    else if (keymanInput(keyman, form)) add("키맨", (keyman.name || "이름 미입력") + (keyman.weight > 0 ? ` · 가중치 ${keyman.weight}%` : ""));
  }
  for (const [key, label] of [["products", "DSS · 제품·디바이스"], ["solutions", "DSS · 솔루션·서비스"]]) {
    const rows = (form.dss?.[key] || []).flatMap((row, i) => [...i ? [{ t: "\n" }] : [], { t: `• [${DSS_STATUS[row.status] || DSS_STATUS.included}] ` }, ...dssSegments(row, validRef)]);
    add(label, rows);
  }
  if (includeAuthor) add("제작자 의견", form.noteSegs && has(form.noteSegs) ? form.noteSegs : form.note || "");
  return out;
}
export function requirementReuseProjection(req, validRef = () => true) {
  req = req || {};
  const form = structuredClone(req.form || {});
  form.keymen ||= [];
  form.dss ||= emptyDss();
  form.dss.products ||= [];
  form.dss.solutions ||= [];
  const legacyFree = Array.isArray(req.free) ? structuredClone(req.free).map((segment) => typeof segment === "string" ? { t: segment } : segment) : req.free ? [{ t: String(req.free) }] : [];
  const alreadyProjected = req.freeMode === "form" || req.freeProjectionVersion === 1 || JSON.stringify(legacyFree) === JSON.stringify(formSegments(form));
  if (!alreadyProjected && legacyFree.some((segment) => segment?.t?.trim() || segment?.ref || segment?.link)) {
    const details = form.detailsSegs || (form.details ? [{ t: form.details }] : []);
    form.detailsSegs = [...details, ...details.length ? [{ t: "\n\n" }] : [], { t: "기존 자유형식 요구사항\n" }, ...legacyFree];
  }
  return { form, free: formSegments(form, validRef) };
}
export function customerSourceText(value, proposal) {
  let result = String(value || "");
  for (const file of proposal.req?.files || []) if (file.memo) result = result.split("작성자 메모: " + file.memo).join("");
  return result;
}
export function customerRequirementText(proposal, refText = (ref) => "@" + ref) {
  const req = proposal.req || {};
  const segments = req.freeMode === "form" ? formSegments(req.form || {}, () => true, { includeAuthor: false }) : req.free || [];
  return customerSourceText(segments.map((segment) => segment.t ?? (segment.ref ? refText(segment.ref) : "")).join(""), proposal);
}
export function editableFreeSegments(req) {
  if (req.freeMode || !req.form) return req.free || [];
  if (!formSegments(req.form).length) return req.free || [];
  const form = { ...req.form };
  if (has(req.free)) {
    form.detailsSegs = [...form.detailsSegs || (form.details ? [{ t: form.details }] : []), { t: "\n\n기존 자유형식 원문\n" }, ...req.free];
    form.details = text(form.detailsSegs);
  }
  const projected = formSegments(form);
  if (!projected.length) return req.free || [];
  return projected;
}
export function syncFormText(draft, original, validRef) {
  if (JSON.stringify(draft.req?.form) === JSON.stringify(original?.req?.form)) return;
  const form = draft.req?.form;
  if (Array.isArray(form?.unverifiedFields)) form.unverifiedFields = form.unverifiedFields.filter((key) => key === "keymen" ? !(form.keymen || []).some((person) => has(person.name) && person.name !== "미배정") : !has(form[key]));
  if (!draft.req.freeMode && has(draft.req.free)) {
    form.detailsSegs = [...form.detailsSegs || (form.details ? [{ t: form.details }] : []), { t: "\n\n기존 자유형식 원문\n" }, ...structuredClone(draft.req.free)];
    form.details = text(form.detailsSegs);
  }
  if (draft.req?.freeMode !== "free") {
    draft.req.free = formSegments(draft.req.form, validRef);
    draft.req.freeMode = "form";
    draft.req.freeProjectionVersion = 1;
  }
}
export function applyExtractedForm(draft, choice, { overwrite = false, uid, validRef = () => true, preserveIds = false, mentionSegments = draft.req.free } = {}) {
  const form = draft.req.form;
  const tagged = [...new Set((mentionSegments || []).filter((segment) => segment?.ref).map((segment) => segment.ref))].map((ref) => ({ ref, info: validRef(ref) })).filter((item) => item.info && ["product", "solution"].includes(item.info.type));
  const identity = (value) => String(value || "").toLocaleLowerCase().replace(/[^a-z0-9가-힣]/g, "");
  const closeIdentity = (a, b) => {
    if (!a || !b) return false;
    if (a === b || a.startsWith(b) || b.startsWith(a)) return true;
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return edits + (i < a.length || j < b.length ? 1 : 0) <= 1;
  };
  const taggedMatch = (row) => {
    const name = identity(row.name);
    return tagged.find(({ ref, info }) => closeIdentity(name, identity(info.label)) || closeIdentity(name, identity(ref.split(":")[1])));
  };
  form.unverifiedFields = [...choice.unverifiedFields || []];
  const manual = !overwrite && draft.req.freeMode !== "form" && has(draft.req.free) ? structuredClone(draft.req.free) : null;
  for (const key of [...FORM_FIELDS.map(([key2]) => key2), "details", "note"]) {
    if (overwrite || !has(form[key])) form[key] = String(choice[key] || "");
  }
  if (overwrite || form.customer) draft.customer = form.customer || "";
  if (form.project && (!draft.title || draft.title === "새 제안서")) draft.title = form.project;
  form.noteSegs = choice.noteSegs ? structuredClone(choice.noteSegs) : form.note ? [{ t: form.note }] : [];
  const keymen = (choice.keymen || []).map((k) => ({ id: preserveIds && k.id || uid("k"), name: k.name || (preserveIds ? "" : "미배정"), weight: Number(k.weight || 0), weight_basis: k.weight_basis || "", reqs: (k.reqs || []).filter(has).map((r) => Array.isArray(r) ? r : [{ t: String(r) }]) }));
  form.keymen = overwrite ? keymen : [...(form.keymen || []).filter((k) => keymanInput(k, form)), ...keymen];
  form.dss ||= emptyDss();
  const routed = { products: [], solutions: [] };
  for (const kind of ["products", "solutions"]) {
    const existing = overwrite ? [] : form.dss[kind] || [];
    for (const [source, keepId] of [...existing.map((row) => [row, true]), ...(choice.dss?.[kind] || []).map((row) => [row, false])]) {
      const row = { ...structuredClone(source), id: keepId ? source.id || uid("dss") : preserveIds && source.id || uid("dss"), segs: dssSegments(source, validRef) };
      const rowRefs = [.../* @__PURE__ */ new Set([...dssRefs(row), ...row.segs.filter((segment) => segment?.ref).map((segment) => segment.ref)])];
      const mentioned = taggedMatch(row);
      const catalogRef = rowRefs.map((ref) => ({ ref, info: validRef(ref) })).find((item) => item.info && ["product", "solution"].includes(item.info.type));
      const authoritative = mentioned || catalogRef;
      const target = authoritative?.info.type === "solution" ? "solutions" : authoritative?.info.type === "product" ? "products" : kind;
      const canonicalRef = authoritative?.ref;
      if (canonicalRef) {
        row.ref = canonicalRef;
        row.refs = [canonicalRef];
        row.segs = [...row.segs.filter((segment) => !segment?.ref || segment.ref === canonicalRef), ...!row.segs.some((segment) => segment?.ref === canonicalRef) ? [{ ref: canonicalRef }] : []];
      }
      routed[target].push(row);
    }
  }
  for (const kind of ["products", "solutions"]) {
    const rows = routed[kind];
    const seen = /* @__PURE__ */ new Set();
    form.dss[kind] = rows.filter((row) => {
      const key = JSON.stringify([row.name, row.detail, row.status]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    for (const row of rows) {
      if (["excluded", "reference"].includes(row.status)) continue;
      for (const ref of dssRefs(row).filter(validRef)) {
        const [type, id] = ref.split(":"), key = type === "product" ? "products" : type === "solution" ? "solutions" : "";
        if (key && !draft.ctx[key].includes(id)) draft.ctx[key].push(id);
      }
    }
  }
  if (!choice.details && choice.summary && !form.details) form.details = choice.summary;
  if (choice.detailsSegs) form.detailsSegs = structuredClone(choice.detailsSegs);
  if (manual) {
    form.detailsSegs = [...form.detailsSegs || (form.details ? [{ t: form.details }] : []), { t: "\n\n기존 자유형식 원문\n" }, ...manual];
    form.details = text(form.detailsSegs);
  } else if (!choice.detailsSegs) delete form.detailsSegs;
  draft.req.freeMode = "form";
  draft.req.freeProjectionVersion = 1;
  draft.req.free = formSegments(form, validRef);
  draft.reqTab = "form";
}
export function formToChoice(f) {
  return { project: String(f.project || ""), customer: String(f.customer || ""), space: String(f.space || ""), target: String(f.target || ""), details: String(f.details || ""), dss: structuredClone(f.dss || { products: [], solutions: [] }), unverifiedFields: [...f.unverifiedFields || []], keymen: (f.keymen || []).map((k) => ({ name: String(k.name || "담당자"), weight: Number(k.weight || 0), weight_basis: String(k.weight_basis || ""), reqs: (k.reqs || []).map(String).filter((x) => x.trim()) })), summary: String(f.free || ""), note: String(f.note || ""), stats: f.stats ? { items: f.stats.items || 0, merged: f.stats.merged || 0, unassigned: f.stats.unassigned || 0 } : null };
}
export const usefulForm = (d) => !!d && (!!(d.project || d.customer || d.space || d.target || d.details || (d.summary || "").trim()) || inventoryOf(d).length || (d.keymen || []).some((k) => k && (k.reqs || []).some(Boolean)));
