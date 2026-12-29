import { deckOrder, layoutHtml, L, refInfo } from "./catalog.js";
import { segPlain } from "../repositories/proposals.js";
import { applyOverrides } from "../domain/slides/Slide.jsx";
function bodyText(value) {
  const template = document.createElement("template");
  template.innerHTML = String(value || "");
  if (!template.content.querySelector("*") && /<\/?[a-z][^>]*>/i.test(template.content.textContent)) template.innerHTML = template.content.textContent;
  template.content.querySelectorAll("script,style,iframe,object,embed,template,noscript").forEach((el) => el.remove());
  template.content.querySelectorAll("br").forEach((el) => el.replaceWith("\n"));
  template.content.querySelectorAll("p,div,li,tr,h1,h2,h3,h4,h5,h6,blockquote").forEach((el) => el.append("\n"));
  return template.content.textContent.split("\n").map((line) => line.replace(/[\t ]+/g, " ").trim()).filter(Boolean).join("\n");
}
const plain = (value) => bodyText(segPlain(value, (ref) => refInfo(ref)?.label || ref));
export function proposalReviewRequirements(p) {
  const req = p.req || {}, form = req.form || {};
  return [plain(req.free), plain(form.target), plain(form.noteSegs?.length ? form.noteSegs : form.note), ...(form.keymen || []).flatMap((person) => (person.reqs || []).map((value) => {
    const text = plain(value);
    return text ? `${plain(person.name) || "담당자"}: ${text}` : "";
  })), ...(req.files || []).map((file) => [plain(file.name), plain(file.memo), plain(file.text)].filter(Boolean).join("\n"))].filter(Boolean);
}
export function proposalReviewAvailability(p) {
  const layouts = (p.parts || []).flatMap((part) => part.layouts || []);
  if (!layouts.length) return "아직 레이아웃이 없어요";
  if (layouts.every((x) => x.hidden)) return "보이는 레이아웃이 없어요";
  if (layouts.some((x) => !L[x.f] || !layoutHtml(x.f))) return "불러올 수 없는 레이아웃이 있어요";
  return "";
}
export async function proposalReviewDocument(proposal, onStep, { signal } = {}) {
  const unavailable = proposalReviewAvailability(proposal);
  if (unavailable) throw new Error(unavailable + ". 제안서에서 레이아웃을 확인해 주세요.");
  const cancelled = () => {
    if (signal?.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
  };
  const host = document.createElement("div");
  host.className = "rv-proposal-reader";
  host.setAttribute("aria-hidden", "true");
  host.inert = true;
  host.style.cssText = "position:fixed;left:-20000px;top:0;width:1280px;height:720px;overflow:hidden;pointer-events:none;";
  document.body.appendChild(host);
  const units = [], fonts = {}, colors = {};
  try {
    const pages = deckOrder(proposal);
    for (const [index, { x, s }] of pages.entries()) {
      cancelled();
      onStep?.(`${index + 1}/${pages.length}장 · 저장된 레이아웃을 읽는 중`);
      host.innerHTML = layoutHtml(x.f, x.ov);
      const root = host.firstElementChild;
      if (!root) throw new Error(`${index + 1}장 화면을 읽지 못했습니다.`);
      applyOverrides(root, x.ov, index + 1);
      await document.fonts.ready;
      cancelled();
      const bounds = root.getBoundingClientRect();
      if (!bounds.width || !bounds.height) throw new Error(`${index + 1}장의 크기를 측정하지 못했습니다.`);
      const boxes = [...root.querySelectorAll("[data-tb],[data-img]")].flatMap((el, i) => {
        const r = el.getBoundingClientRect(), style = getComputedStyle(el);
        if (!r.width || !r.height || style.visibility === "hidden" || Number(style.opacity) === 0) return [];
        const text2 = el.hasAttribute("data-tb") ? el.innerText.trim() : "";
        const sizes2 = [el, ...el.querySelectorAll("span,b,strong,em,i,small,sup,sub")].map((node) => parseFloat(getComputedStyle(node).fontSize) * 0.75).filter(Number.isFinite);
        fonts[style.fontFamily] = (fonts[style.fontFamily] || 0) + 1;
        colors[style.color] = (colors[style.color] || 0) + 1;
        return [{ kind: el.hasAttribute("data-tb") ? "text" : "pic", text: text2, font: style.fontFamily, name: el.getAttribute("data-label") || "element " + i, x: (r.left - bounds.left) / bounds.width, y: (r.top - bounds.top) / bounds.height, w: r.width / bounds.width, h: r.height / bounds.height, min: Math.min(...sizes2), max: Math.max(...sizes2), chars: text2.length }];
      });
      const text = root.innerText.trim();
      const title = boxes.filter((b) => b.kind === "text" && b.text && b.y < 0.4).sort((a, b) => b.max - a.max)[0]?.text || s.name || L[x.f].name;
      const sizes = boxes.filter((b) => b.kind === "text" && b.text).map((b) => b.min);
      const notes = x.ov?.notes != null ? bodyText(x.ov.notes) : [...root.querySelectorAll("[data-proposal-note]")].map((el) => el.textContent).join("\n");
      units.push({ n: index + 1, title: title.slice(0, 160), text, words: text.split(/\s+/).filter(Boolean).length, chars: text.replace(/\s/g, "").length, boxes, notes, hidden: !!x.hidden, pageNum: true, footer: "", minFont: sizes.length ? Math.min(...sizes) : null, fonts: [...new Set(boxes.map((b) => b.font))], colors: [], nPic: root.querySelectorAll("img,[data-img]").length, nTable: root.querySelectorAll("table,[data-desc-table]").length, nChart: root.querySelectorAll("svg").length, part: s.type, f: x.f, uid: x.uid });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    cancelled();
    if (!units.some((u) => !u.hidden && u.text)) throw new Error("검토할 레이아웃 본문이 없습니다. 제안서 내용을 입력해 주세요.");
    return { kind: "pptx", unitLabel: "장", slides: true, aspect: 16 / 9, slideWpt: 960, units, files: [], meta: { title: proposal.title, fonts, colors }, source: { type: "proposal", id: proposal.id, proposal }, parsing: { provider: "winmate", format: "native_layout", geometry: "measured", pages: units.length } };
  } finally {
    host.remove();
  }
}
