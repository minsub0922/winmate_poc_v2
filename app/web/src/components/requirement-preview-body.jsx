import React, { useMemo } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { marked } from "marked";
import { normalizeRequirementTables } from "../domain/proposals/requirement-tables.js";
const BODY_TAGS = /* @__PURE__ */ new Set(["P", "DIV", "SPAN", "BR", "B", "STRONG", "EM", "I", "U", "S", "DEL", "MARK", "SUP", "SUB", "SMALL", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TH", "TD", "HR"]);
const OMIT_TAGS = /* @__PURE__ */ new Set(["HEAD", "TITLE", "STYLE", "SCRIPT", "NOSCRIPT", "TEMPLATE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "FORM", "INPUT", "BUTTON", "SELECT", "TEXTAREA", "VIDEO", "AUDIO"]);
const HAS_HTML = /<\/?[a-z][^>]*>/i;
function parsedBody(value) {
  const template = document.createElement("template");
  template.innerHTML = String(value || "");
  if (!template.content.querySelector("*") && HAS_HTML.test(template.content.textContent)) template.innerHTML = template.content.textContent;
  template.content.querySelectorAll([...OMIT_TAGS].map((tag) => tag.toLowerCase()).join(",")).forEach((node) => node.remove());
  return template.content;
}
export function requirementPreviewText(value) {
  return parsedBody(value).textContent.replace(/\s+/g, " ").trim();
}
export function editableRequirementText(value) {
  const source = String(value || "");
  if (!HAS_HTML.test(source) && !/&lt;\/?[a-z]/i.test(source)) return source;
  const body = parsedBody(source);
  body.querySelectorAll("br, p, div, h1, h2, h3, h4, h5, h6, li, tr, blockquote").forEach((node) => node.after("\n"));
  body.querySelectorAll("th, td").forEach((node) => {
    if (node.nextElementSibling) node.after(" | ");
  });
  return body.textContent.replace(/ *\n(?:\s*\n){2,}/g, "\n\n").trim();
}
function renderBody(node, key, renderText) {
  if (node.nodeType === 3) return renderText ? <React.Fragment key={key}>{renderText(node.textContent)}</React.Fragment> : node.textContent;
  if (node.nodeType !== 1 || OMIT_TAGS.has(node.tagName)) return null;
  const children = Array.from(node.childNodes, (child, i) => renderBody(child, i, renderText));
  if (!BODY_TAGS.has(node.tagName)) return <React.Fragment key={key}>{children}</React.Fragment>;
  const props = { key };
  const style = {};
  if (/^(normal|bold|bolder|lighter|[1-9]00)$/.test(node.style.fontWeight)) style.fontWeight = node.style.fontWeight;
  if (/^(normal|italic|oblique)$/.test(node.style.fontStyle)) style.fontStyle = node.style.fontStyle;
  if (/^(none|underline|line-through|overline)( (underline|line-through|overline))*$/.test(node.style.textDecorationLine)) style.textDecorationLine = node.style.textDecorationLine;
  if (Object.keys(style).length) props.style = style;
  if (["TH", "TD"].includes(node.tagName)) {
    for (const [attribute, prop] of [["colspan", "colSpan"], ["rowspan", "rowSpan"]]) {
      const count = Number(node.getAttribute(attribute));
      if (Number.isInteger(count) && count > 0 && count <= 20) props[prop] = count;
    }
  }
  return React.createElement(node.tagName.toLowerCase(), props, ...children);
}
export function sanitizeRequirementMarkup(value) {
  return renderToStaticMarkup(<>{Array.from(parsedBody(value).childNodes, (node, i) => renderBody(node, i))}</>);
}
export function requirementPreviewMarkup(value) {
  return sanitizeRequirementMarkup(marked.parse(normalizeRequirementTables(value), { gfm: true, breaks: true, async: false }));
}
export function RequirementPreviewBody({ text, markdown = false, renderText }) {
  const body = useMemo(() => {
    const content = markdown ? marked.parse(normalizeRequirementTables(text), { gfm: true, breaks: true, async: false }) : String(text || "");
    if (!HAS_HTML.test(content) && !/&lt;\/?[a-z]/i.test(content)) return { plain: true, nodes: content };
    return { plain: false, nodes: Array.from(parsedBody(content).childNodes, (node, i) => renderBody(node, i, renderText)) };
  }, [text, markdown, renderText]);
  return <div className={"srm-preview-body" + (body.plain ? " plain" : "")}>{body.nodes || "아직 입력된 요구사항이 없어요."}</div>;
}
