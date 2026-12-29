export const STANDARD_BIRD = "L_VS_BIRD_S3";
export const standardRowSlots = (i) => ({ nameTb: i < 3 ? 4 + 2 * i : 32 + 2 * (i - 3), descTb: i < 3 ? 5 + 2 * i : 33 + 2 * (i - 3) });
export function standardBirdseyeSheet(o) {
  if (!/^L_VS_BIRD_[SB]\d+$/.test(o.f || "")) return o;
  const count = Number(o.f.match(/\d+$/)[0]);
  return { ...o, f: STANDARD_BIRD, t: Object.fromEntries(Object.entries(o.t || {}).filter(([k]) => Number(k) < 4)), spatialRows: Array.from({ length: count }, (_, i) => ({ name: o.t?.[4 + 2 * i] || "", summary: o.t?.[5 + 2 * i] || "" })) };
}
const prototypes = /* @__PURE__ */ new WeakMap();
export function applyStandardLegend(root, rows, textOverrides = {}) {
  if (!Array.isArray(rows) || !root?.querySelector('[data-img="0"][data-kind="plan"]')) return;
  let base = prototypes.get(root);
  if (!base) {
    const circles = [...root.querySelectorAll('[data-layout-shape="circle"]')].filter((el) => parseFloat(el.style.left) >= 900);
    const name = root.querySelector('[data-tb="4"]'), desc = root.querySelector('[data-tb="5"]');
    if (!circles.length || !name || !desc) return;
    const texts = circles.flatMap((_, i) => [root.querySelector(`[data-tb="${4 + 2 * i}"]`), root.querySelector(`[data-tb="${5 + 2 * i}"]`)]).filter(Boolean);
    base = { circle: circles[0].cloneNode(true), name: name.cloneNode(true), desc: desc.cloneNode(true) };
    prototypes.set(root, base);
    [...circles, ...texts].forEach((el) => el.remove());
    root.querySelector('[data-tb="10"]')?.remove();
  }
  root.querySelectorAll("[data-standard-space]").forEach((el) => el.remove());
  const cols = rows.length > 12 ? 2 : 1, per = Math.ceil(rows.length / cols), step = Math.min(84, 448 / Math.max(1, per)), width = cols === 1 ? 238 : 102;
  rows.forEach((row, i) => {
    const x = Math.floor(i / per) * 142, y = 200 + i % per * step, slots = standardRowSlots(i);
    const circle = base.circle.cloneNode(true), name = base.name.cloneNode(true), desc = base.desc.cloneNode(true);
    for (const el of [circle, name, desc]) el.setAttribute("data-standard-space", String(i));
    circle.textContent = String(row.number || i + 1);
    Object.assign(circle.style, { left: 924 + x + "px", top: y + 2 + "px" });
    name.setAttribute("data-tb", String(slots.nameTb));
    desc.setAttribute("data-tb", String(slots.descTb));
    Object.assign(name.style, { left: 958 + x + "px", top: y + "px", width: width + "px", minHeight: "0px", maxHeight: "none", whiteSpace: "normal", overflowWrap: "anywhere", overflow: "visible", textOverflow: "clip" });
    const compact = step < 40 || cols > 1, descY = compact ? 16 : 24;
    Object.assign(desc.style, { left: 958 + x + "px", top: y + descY + "px", width: width + "px", minHeight: "0px", maxHeight: "none", whiteSpace: "normal", overflowWrap: "anywhere", overflow: "visible", textOverflow: "clip" });
    if (step < 60) {
      name.style.fontSize = compact ? "11px" : "13px";
      desc.style.fontSize = compact ? "9px" : "11px";
    }
    if (compact) {
      for (const key of ["width", "height", "minWidth", "minHeight", "maxWidth", "maxHeight"]) circle.style[key] = "16px";
      circle.style.fontSize = "10px";
    }
    name.textContent = row.name || row.room?.name || "";
    desc.textContent = row.summary || "";
    for (const [el, id] of [[name, slots.nameTb], [desc, slots.descTb]]) {
      const value = textOverrides[id];
      if (typeof value === "string") el.textContent = value;
    }
    root.append(circle, name, desc);
  });
  root.__standardLegendRows = rows;
}
