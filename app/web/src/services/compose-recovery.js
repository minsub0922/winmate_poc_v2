import { VP_CORE, VP_CORE_SLOTS, pickVpPeople, vpPersonOf } from "../domain/templates/vp_people.js";
import { backgroundGroups } from "./backgrounds.js";
import { offSet } from "../api/resource-switches.js";
const generated = (x) => x.adaptation?.origin === "compose" && ["ready", "review"].includes(x.adaptation.phase);
const automatic = (x, key) => x.ov?.img?.[key]?.hidden && x.ov.img[key].selectedBy !== "user" && x.ev?.["i" + key]?.by !== "user";
export function vpRecoveryRequest(p) {
  const sheets = [], used = [];
  for (const part of p.parts || []) for (const x of part.layouts || []) {
    if (!VP_CORE.test(x.f)) continue;
    const skip = Object.keys(VP_CORE_SLOTS).filter((key) => {
      const meta = x.composition?.img?.[key], src = x.ov?.img?.[key]?.src;
      if (vpPersonOf(src)) used.push(src);
      return !generated(x) || !automatic(x, key) || meta?.why !== "vp_people" || meta.fit !== "none";
    });
    if (skip.length < Object.keys(VP_CORE_SLOTS).length) sheets.push({ uid: x.uid, f: x.f, t: x.ov.t, skip });
  }
  return sheets.length ? { vertical: p.layoutPlan?.vertical, ind: p.ind, sheets, used } : null;
}
export async function recoverPeople(request, signal) {
  const picks = await pickVpPeople(request, { signal });
  return new Map(request.sheets.map((sheet, i) => [sheet.uid, picks?.[i]]));
}
function repairSpaceCopy(x, t, products) {
  const count = Number(x.f.match(/^L_VS_SPACE_P([2-8])$/)?.[1]);
  if (!count) return;
  const stride = count <= 4 ? 5 : 3;
  const invalid = (i) => x.ev?.["t" + i]?.by !== "user" && /^(?:E|\[?(?:product|solution|requirement|case):[\w.-]+\]?)$/i.test(t[i]);
  if (invalid(2)) {
    const names = Array.from({ length: count }, (_, j) => t[3 + stride * j]).filter(Boolean);
    t[2] = t[1] && names.length ? t[1] + "에 " + names.join(" · ") + " 배치" : "";
  }
  for (let row = 0; row < count; row++) {
    const product = products[x.composition?.bind?.products?.[row]];
    const specs = String(product?.spec || "").split(/\s*·\s*/).filter(Boolean);
    for (let j = 0; j < (stride - 1) / 2; j++) {
      const title = 4 + stride * row + j * 2;
      if (invalid(title)) t[title] = specs[j] || "";
      if (invalid(title + 1)) t[title + 1] = specs[j + 2] || product?.model || "";
    }
  }
}
function repairNeeds(layouts, labels) {
  const matrix = layouts.find((x) => generated(x) && /^L_VS_NEEDS(?:_2)?$/.test(x.f));
  if (!matrix?.ov?.t) return layouts;
  const t = { ...matrix.ov.t }, seen = /* @__PURE__ */ new Set(), changed = /* @__PURE__ */ new Map();
  for (let row = 0; row < (matrix.f === "L_VS_NEEDS" ? 3 : 2); row++) {
    const i = 7 + row * 7, note = i + 2, original = t[i];
    if (!matrix.ev?.["t" + note] && /^※\s/.test(t[note])) t[note] = "";
    const detail = layouts.find((x) => x.f === "L_VS_CORE_" + (row + 1) && generated(x));
    if ((!original || seen.has(original)) && !matrix.ev?.["t" + i] && detail?.ov?.t && detail.ov.t[2] === original && !detail.ev?.t2) {
      const label = detail.composition?.focus?.points?.map((id) => labels.get(id)).find((s) => s && !seen.has(s));
      if (label) {
        t[i] = label;
        changed.set(detail, { ...detail, ov: { ...detail.ov, t: { ...detail.ov.t, 2: label } } });
      }
    }
    seen.add(t[i]);
  }
  if (Object.keys(t).some((i) => t[i] !== matrix.ov.t[i])) changed.set(matrix, { ...matrix, ov: { ...matrix.ov, t } });
  return changed.size ? layouts.map((x) => changed.get(x) || x) : layouts;
}
function mapUses(req) {
  const uses = /* @__PURE__ */ new Map();
  const text = Array.isArray(req?.free) ? req.free.map((item) => item?.t || "").join("") : "";
  for (const line of text.split(/\r?\n/)) {
    const fields = line.trim().replace(/^[-•* |]+|\|$/g, "").split("|").map((v) => v.trim());
    const [name, allocation, usage] = fields;
    if (fields.length !== 3 || !/\d+\s*대/.test(allocation) || !usage || usage.length > 60 || /[<>]/.test(usage)) continue;
    uses.set(name, uses.has(name) && uses.get(name) !== usage ? "" : usage);
  }
  return uses;
}
function recoverMap(x, p, products, spaces, allowed) {
  const { bind, unfilled = [] } = x.composition;
  if (!bind?.spaces?.length) return x;
  const t = { ...x.ov.t }, img = { ...x.ov.img }, meta = { ...x.composition.img };
  const bound = [...bind.products || []];
  const occupied = new Set(Object.values(img).filter((im) => !im?.hidden).map((im) => im?.src).filter(Boolean));
  const used = new Set(Object.values(img).filter((im) => !im?.hidden).map((im) => im?.pid).filter(Boolean));
  const uses = /^L_VS_MAP_[234]$/.test(x.f) && unfilled.length ? mapUses(p.req) : null;
  let changed = false;
  bind.spaces.forEach((sid, row) => {
    const space = spaces.get(sid);
    if (!space) return;
    const key = 5 + row * 3;
    if (uses?.get(space.name) && t[key - 2] === space.name && !t[key] && unfilled.some((i) => Number(i) === key) && x.ev?.["t" + key]?.by !== "user") {
      t[key] = uses.get(space.name);
      changed = true;
    }
    if (!automatic(x, row) || img[row].intentional || meta[row]?.type !== "PRODUCT" || !["missing_authoritative_image", "image_generation_failed"].includes(meta[row].why)) return;
    const ids = (space.products || []).filter((id2) => products[id2] && p.ctx?.products?.includes(id2) && !offSet("product").has(id2));
    const options = ids.map((id2) => ({ id: id2, src: products[id2].representativeImage }));
    const fresh = (src2) => typeof src2 === "string" && allowed(src2) && !occupied.has(src2);
    const gallery = (id2) => (products[id2].gal || []).find(fresh);
    const choice = options.find((o) => fresh(o.src)) || ids.sort((a, b) => Number(used.has(a)) - Number(used.has(b))).map((id2) => ({ id: id2, src: gallery(id2) })).find((o) => o.src) || options.find(({ id: id2, src: src2 }) => allowed(src2) && Object.values(img).some((im) => im?.pid === id2 && im.src === src2 && !im.hidden && !im.intentional && im.selectedBy !== "user"));
    if (!choice) return;
    const { id, src } = choice;
    img[row] = { src, name: products[id].name, fit: "contain", keep: true, imageType: "PRODUCT", pid: id, products: [id] };
    bound[row] = id;
    meta[row] = { ...meta[row], product: id, why: "product_exact" };
    used.add(id);
    occupied.add(src);
    changed = true;
  });
  if (!changed) return x;
  const composition = { ...x.composition, bind: { ...bind, products: bound }, img: meta, unfilled: unfilled.filter((i) => !t[i]) };
  return { ...x, ov: { ...x.ov, t, img }, composition };
}
export function recoverComposedSlides(p, products, people) {
  if (!p.parts?.length) return p;
  const requirements = p.layoutPlan?.grounding?.requirements;
  const labels = new Map((Array.isArray(requirements) ? requirements : []).map((r) => [r.id, r.label]));
  const spaces = new Map((p.spacePlan?.spaces || []).map((s) => [s.id, s]));
  const disabled = offSet("image");
  const allowed = (src) => src && !disabled.has(src) && !disabled.has("app/" + src);
  function recover(x) {
    if (!generated(x) || !x.ov || !x.composition) return x;
    const baseline = x.dssImpact?.baseline;
    const selection = baseline?.items.product || p.ctx?.products || [];
    if (/^L_VS_MAP_(?:[2-9]|10)$/.test(x.f)) {
      const context = baseline ? { ...p, ctx: { ...p.ctx, products: selection } } : p;
      const map = baseline ? new Map(baseline.spaces.map((space) => [space.id, space])) : spaces;
      return recoverMap(x, context, products, map, allowed);
    }
    const img = { ...x.ov.img }, t = { ...x.ov.t };
    const occupied = new Set(Object.values(img).map((im) => im?.src).filter(Boolean));
    repairSpaceCopy(x, t, products);
    for (const [key, meta] of Object.entries(x.composition.img || {})) {
      if (!automatic(x, key)) continue;
      if (meta.why === "vp_people" && meta.fit === "none") {
        const person = people?.get(x.uid)?.[key];
        if (person?.src) img[key] = person;
        continue;
      }
      if (img[key].intentional || !["missing_authoritative_image", "image_generation_failed"].includes(meta.why)) continue;
      if (meta.type === "COVER" && p.ind && /^L_C\d+$/.test(x.f)) {
        const { recommended } = backgroundGroups({ industry: p.ind, part: "cover", text: p.title });
        const cover = recommended.find((im) => im.industry === p.ind && allowed(im.src));
        if (cover) img[key] = { src: cover.src, name: cover.title, fit: "cover", keep: true, imageType: "COVER" };
      }
      if (meta.type !== "PRODUCT") continue;
      const id = meta.product, product = products[id];
      if (!product || !selection.includes(id)) continue;
      const primary = product.representativeImage;
      const candidates = occupied.has(primary) ? product.gal || [] : [primary];
      const src = candidates.find((s) => typeof s === "string" && allowed(s) && !occupied.has(s));
      if (!src) continue;
      img[key] = { src, name: product.name, fit: "contain", keep: true, imageType: "PRODUCT", pid: id, products: [id] };
      occupied.add(src);
    }
    if (Object.keys(t).every((i) => x.ov.t[i] === t[i]) && Object.keys(img).every((i) => x.ov.img[i] === img[i])) return x;
    return { ...x, ov: { ...x.ov, t, img } };
  }
  const parts = p.parts.map((part) => {
    if (!part.layouts?.length) return part;
    const layouts = repairNeeds(part.layouts.map(recover), labels);
    return layouts.some((x, i) => x !== part.layouts[i]) ? { ...part, layouts } : part;
  });
  return parts.some((part, i) => part !== p.parts[i]) ? { ...p, parts } : p;
}
