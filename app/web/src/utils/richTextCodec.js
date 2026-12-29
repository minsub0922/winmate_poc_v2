const allowed = /* @__PURE__ */ new Set(["SPAN", "B", "STRONG", "EM", "I", "U", "BR", "DIV", "P", "SUP", "SUB", "SMALL", "A"]);
const fields = ["bold", "italic", "underline", "color", "fontSize", "fontFamily", "baseline", "bullet"];
export function readRuns(root, { computed = false } = {}) {
  const runs = [];
  const push = (text, style) => {
    if (!text) return;
    const last = runs.at(-1);
    if (last && fields.every((key) => last[key] === style[key])) last.text += text;
    else runs.push({ text, ...style });
  };
  const walk = (node, parent) => {
    if (node.nodeType === 3) {
      push(node.data, parent);
      return;
    }
    if (node.nodeType !== 1 || node !== root && !allowed.has(node.tagName)) return;
    const tag = node.tagName;
    if (tag === "BR") {
      push("\n", parent);
      return;
    }
    const css = computed ? getComputedStyle(node) : node.style;
    const style = { ...parent };
    const weight = css.fontWeight;
    if (weight || tag === "B" || tag === "STRONG") style.bold = weight ? weight === "bold" || Number(weight) >= 600 : true;
    if (css.fontStyle || tag === "EM" || tag === "I") style.italic = css.fontStyle ? /italic|oblique/.test(css.fontStyle) : true;
    if (css.textDecorationLine || tag === "U") style.underline = /underline/.test(css.textDecorationLine) || tag === "U" || !!parent.underline;
    if (node.dataset?.slideBullet != null) {
      const offset = parseFloat(node.style.left);
      style.bullet = Number.isFinite(offset) ? offset : 0;
    }
    if (css.color) style.color = css.color;
    if (/^[\d.]+px$/.test(css.fontSize)) style.fontSize = parseFloat(css.fontSize);
    if (css.fontFamily) style.fontFamily = css.fontFamily;
    if (tag === "SUP" || tag === "SUB" || /^(super|sub)$/.test(css.verticalAlign)) style.baseline = tag === "SUB" || css.verticalAlign === "sub" ? "sub" : "super";
    [...node.childNodes].forEach((child, index) => {
      const block = child.nodeType === 1 && /^(DIV|P)$/.test(child.tagName);
      if (index && (block || /^(DIV|P)$/.test(child.previousSibling?.tagName || "")) && !runs.at(-1)?.text.endsWith("\n")) push("\n", style);
      walk(child, style);
    });
  };
  walk(root, {});
  return runs;
}
export function writeRuns(node, runs) {
  node.replaceChildren();
  for (const run of runs) {
    if (typeof run?.text !== "string") continue;
    const span = node.ownerDocument.createElement("span");
    if (run.bold != null) span.style.fontWeight = run.bold ? "700" : "400";
    if (run.italic != null) span.style.fontStyle = run.italic ? "italic" : "normal";
    if (run.underline != null) span.style.textDecoration = run.underline ? "underline" : "none";
    if (run.color) span.style.color = run.color;
    if (run.fontSize) span.style.fontSize = run.fontSize + "px";
    if (run.fontFamily) span.style.fontFamily = run.fontFamily;
    if (run.baseline) span.style.verticalAlign = run.baseline;
    if (Number.isFinite(run.bullet)) {
      span.dataset.slideBullet = "";
      Object.assign(span.style, { position: "absolute", left: run.bullet + "px", top: "0", whiteSpace: "nowrap" });
    }
    run.text.split("\n").forEach((line, i) => {
      if (i) span.append(node.ownerDocument.createElement("br"));
      span.append(line);
    });
    node.append(span);
  }
  return node;
}
export const plainRuns = (runs) => runs.map((run) => run.text).join("");
