import { proposalContextKey } from "../slides/context-policy.js";
import { sourceDigest } from "./requirement-summary.js";
export function draftRefreshSource(p) {
  return sourceDigest([proposalContextKey(p), p.layoutPlan?.at, p.layoutPlan?.tpl, p.layoutPlan?.vertical, p.layoutPlan?.cross, p.parts.map((part) => [part.id, part.name, part.type, part.items, part.text, part.layouts.map((sheet) => [sheet.uid, sheet.f])])]);
}
const authored = (evidence) => evidence?.by === "user" || evidence?.edited;
const manual = (sheet) => !sheet.composition && !sheet.agent && !sheet.composeFailure && !["compose", "fixed", "sample"].includes(sheet.adaptation?.origin);
export const keepEditedSheet = (sheet) => !sheet.composeFailure && (manual(sheet) || Object.values(sheet.ev || {}).some(authored) || Object.values(sheet.ov?.img || {}).some((image) => image?.selectedBy === "user") || !!sheet.ov?.spatial || Object.keys(sheet.ov?.logo || {}).length > 0);
const bindingKey = (sheet) => {
  const bind = (sheet.composition || sheet.agent)?.bind || {};
  const one = (id, ids) => id != null ? [id] : [...Array.isArray(ids) ? ids : []].sort();
  return JSON.stringify([sheet.f, one(bind.product, bind.products), one(bind.solution, bind.solutions), one(bind.case, bind.cases), one(bind.space, bind.spaces)]);
};
function retainEdits(old, sheet) {
  const ov = { ...sheet.ov, t: { ...sheet.ov?.t }, img: { ...sheet.ov?.img } };
  const ev = { ...sheet.ev };
  for (const [key, evidence] of Object.entries(old.ev || {})) {
    if (!authored(evidence)) continue;
    ev[key] = evidence;
    if (!/^[ti]\d+$/.test(key)) continue;
    const slot = key.slice(1);
    const field = key[0] === "t" ? "t" : "img";
    if (Object.hasOwn(old.ov?.[field] || {}, slot)) ov[field][slot] = old.ov[field][slot];
    else delete ov[field][slot];
  }
  for (const [slot, image] of Object.entries(old.ov?.img || {})) {
    if (image?.selectedBy === "user") ov.img[slot] = image;
  }
  for (const field of ["bg", "logo", "spatial", "spatialMode", "spatialBubbles"]) {
    if (Object.hasOwn(old.ov || {}, field)) ov[field] = old.ov[field];
  }
  return { ...sheet, uid: old.uid, ov, ev };
}
export function mergeRefreshedSheets(before, generated, fixed) {
  const used = /* @__PURE__ */ new Set();
  const byBinding = /* @__PURE__ */ new Map();
  for (const sheet of before) {
    if (manual(sheet) && !fixed(sheet)) continue;
    const key = bindingKey(sheet);
    if (!byBinding.has(key)) byBinding.set(key, []);
    byBinding.get(key).push(sheet);
  }
  const next = generated.map((sheet) => {
    const old = byBinding.get(bindingKey(sheet))?.shift();
    if (!old) return sheet;
    used.add(old.uid);
    return fixed(old) ? old : retainEdits(old, sheet);
  });
  for (let i = before.length - 1; i >= 0; i--) {
    const sheet = before[i];
    if (used.has(sheet.uid) || !keepEditedSheet(sheet)) continue;
    const anchor = next.findIndex((item) => item.uid === before[i + 1]?.uid);
    next.splice(anchor >= 0 ? anchor : next.length, 0, sheet);
  }
  return next;
}
