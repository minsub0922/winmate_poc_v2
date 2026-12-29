import { TOC_SLOTS } from "../templates/toc_layout_meta.js";
function show(el, visible) {
  if (!el) return;
  if (!visible && !Object.hasOwn(el.dataset, "sampleDisplay")) {
    el.dataset.sampleDisplay = el.style.display;
    el.style.display = "none";
  } else if (visible && Object.hasOwn(el.dataset, "sampleDisplay")) {
    el.style.display = el.dataset.sampleDisplay;
    delete el.dataset.sampleDisplay;
  }
}
function moveDown(el, offset) {
  el.dataset.sampleTop ??= el.style.top;
  el.style.top = parseFloat(el.dataset.sampleTop) + offset + "px";
}
export function collapseSpecRows(root) {
  const rules = [...root.querySelectorAll("[data-spec-rule]")];
  const columns = rules.filter((el) => el.dataset.specRule.endsWith("_0")).length;
  if (!columns) return;
  const textAt = (index) => root.querySelector(`[data-tb="${index}"]`);
  const cells = [...root.querySelectorAll("[data-tb]")].filter((el) => Number(el.dataset.tb) >= 4).length;
  const capacity = Math.floor(cells / 2 / columns);
  for (let col = 0; col < columns; col++) {
    const lines = rules.filter((el) => el.dataset.specRule.startsWith(col + "_"));
    const rows = [];
    for (let i = 0; i < capacity; i++) {
      const index = col * capacity + i;
      const label = textAt(4 + 2 * index), value = textAt(5 + 2 * index);
      const filled = Boolean(label?.textContent.trim() && value?.textContent.trim());
      show(label, filled);
      show(value, filled);
      if (filled) rows.push({ i, label, value });
    }
    const top = (line) => parseFloat(line.dataset.sampleTop ?? line.style.top);
    const pitch = top(lines[1]) - top(lines[0]);
    const spacing = Math.min(80, Math.floor(capacity * pitch / Math.max(1, rows.length)));
    lines.forEach((line, i) => {
      show(line, i <= rows.length && rows.length > 0);
      moveDown(line, (spacing - pitch) * i);
    });
    rows.forEach(({ i, label, value }, position) => {
      const offset = spacing * position - pitch * i + (spacing - pitch) / 2;
      moveDown(label, offset);
      moveDown(value, offset);
    });
  }
}
export function applySampleLayout(root, ov) {
  const f = ov?.sampleLayout;
  if (!f) {
    if (ov?.t && root.hasAttribute?.("data-product-spec")) collapseSpecRows(root);
    return;
  }
  const slots = TOC_SLOTS[f];
  const textAt = (index) => root.querySelector(`[data-tb="${index}"]`);
  const text = (name) => textAt(slots?.t[name]);
  const image = (name) => root.querySelector(`[data-img="${slots?.img[name]}"]`);
  for (const [index, value] of Object.entries(ov.t || {})) {
    show(textAt(index), value !== "");
  }
  if (f.startsWith("L_TOC_SCN_MAP") && root.querySelector("[data-scn-map-column]")) {
    const rows = Object.keys(slots.t).filter((key) => /^rn\d+$/.test(key) && text(key).textContent.trim()).length;
    const spacing = Math.min(96, Math.floor(384 / Math.max(1, rows)));
    root.querySelectorAll("[data-scn-map-column]").forEach((el) => {
      el.style.height = 128 + rows * spacing + "px";
    });
    for (const key of Object.keys(slots.t)) {
      const match = /^r(?:k|n|t|c)(\d+)/.exec(key);
      if (match) {
        const el = text(key);
        moveDown(el, (spacing - 48) * Number(match[1]) + (spacing - 48) / 2);
        if (key.startsWith("rc")) {
          el.style.fontSize = "15px";
          el.style.whiteSpace = "nowrap";
          el.style.overflow = "hidden";
          el.style.textOverflow = "ellipsis";
          el.dataset.sampleColor ??= el.style.color;
          el.style.color = el.textContent === "미적용" ? "#667085" : el.dataset.sampleColor;
        }
      }
    }
  }
  if (/^L_TOC_SCN_S[23]$/.test(f) && root.querySelector("[data-scn-feature-panel]")) {
    root.querySelectorAll("[data-scn-product-tray]").forEach((tray) => {
      const i = tray.dataset.scnProductTray;
      let shown = 0;
      for (let j = 0; j < 3; j++) {
        const cut = image(`pc${i}_${j}`);
        const filled = Boolean(text(`pn${i}_${j}`).textContent.trim());
        show(cut.parentElement, filled);
        shown += Number(filled);
      }
      show(tray, shown > 0);
      if (shown) {
        const width = parseFloat(image(`pc${i}_0`).style.width);
        tray.style.width = shown * width + (shown - 1) * 8 + 12 + "px";
      }
    });
    const panels = Object.keys(slots.t).filter((key) => /^un\d+$/.test(key) && text(key).textContent.trim()).length;
    const panel = root.querySelector("[data-scn-feature-panel]");
    const rule = root.querySelector("[data-scn-feature-rule]");
    show(panel, panels > 0);
    show(rule, panels > 1);
    if (panels) {
      panel.style.height = 10 + Math.ceil(panels / 2) * 60 + "px";
      panel.style.width = panels === 1 ? "576px" : "1152px";
    }
    if (panels > 1) rule.style.height = Math.ceil(panels / 2) * 60 - 26 + "px";
    for (const key of Object.keys(slots.img)) {
      if (key.startsWith("ui")) show(image(key).parentElement, Boolean(text("ul" + key.slice(2)).textContent.trim()));
    }
  }
  if (f.startsWith("L_TOC_PSPEC_")) collapseSpecRows(root);
}
