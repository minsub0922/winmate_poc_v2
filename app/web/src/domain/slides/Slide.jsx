import { restoreEditedLayoutImages } from "./edited-layout.js";
import { LayoutOmissionBorders } from "./layout-omissions.jsx";
import { readRuns, writeRuns } from "../../utils/richTextCodec.js";
import React, { useLayoutEffect, useRef, useEffect, useState, useMemo } from 'react';
import { redrawChart } from './charts.js';
import { applySampleLayout } from "./sample-layout.js";
import { fitSlideText } from "./text-fit.js";
import { layoutHtml, renderLayout, C, P } from "../../services/catalog.js";
import { SOLUTION_SETS, SOLUTION_CONTEXTS, reflowSolutionEquipment } from '../templates/solution_layouts.js';
import { solutionPhotoBackup, stagedPhoto } from "../templates/solution_photos.js";
import { savedProductText } from '../templates/solution_products.js';
import { resolveImg } from '../../repositories/proposals.js';
import { bgUrl, loadBg } from '../../services/packs.js';
import { hydrateFill } from '../../services/fill.js';
import { legacySrc } from '../templates/legacy_img.js';
import { personSrcFor } from '../templates/mi_people.js';
import { isUnavailableSectionPhoto, sectionCoverImage } from "../templates/section_covers.js";
import { applySpatialBinding, spatialSlideRows, resetSpatialStage } from "../spatial/slide-binding.js";
import { applySpatialLegend } from "../spatial/legend.js";
import { applyBirdseyeSheet, birdseyeRootInfo } from "../spatial/birdseye-sheet.js";
import { createBirdseyeShimmer } from "../spatial/birdseye-shimmer.js";
import { birdseyeProductOverrides } from "../spatial/product-groups.js";
import { applyStandardLegend } from "../spatial/standard-legend.js";
import { useNearViewport } from '../../hooks/useNearViewport.js';
import { isSamsungLogoSource, LOGO_SLOT, samsungLogoSourceColor } from "./samsung-lettermark.js";
import { applyLogoOverrides, markEditedLogoText, plainLogoText, replaceSamsungLogoImage, restoreLegacyLogoSlots } from "../templates/layout_logos.js";
import { isIconAsset, isIconSlot } from "../../services/image-identity.js";
import { layoutImageSize, measurePhoto } from "../../services/image-resolution.js";

const ALLOWED_TAGS = new Set(['SPAN', 'B', 'STRONG', 'EM', 'I', 'BR', 'SUP', 'SUB', 'SMALL']);
const CASE_SOURCE = "[data-case-source]";
function sourceUrl(value) {
  const url = typeof value === "string" ? value.trim() : "";
  return /^https?:\/\/[^\s]+$/i.test(url) && URL.canParse(url) ? url : "";
}
function applyCaseSource(link, ov, customer) {
  const references = (ov?.r || []).filter(([label]) => typeof label === "string" && label.startsWith("도입사례 · "));
  let url = sourceUrl(ov?.t?.[link.dataset.tb]) || references.map(([, value]) => sourceUrl(value)).find(Boolean) || sourceUrl(ov?.notes);
  if (!url && customer) {
    const matches = new Set(Object.values(C).filter((c) => c.cust === customer).map((c) => sourceUrl(c.url)));
    if (matches.size === 1) [url] = matches;
  }
  link.textContent = url || "";
  link.hidden = !url;
  if (url) link.setAttribute("href", url);
  else link.removeAttribute("href");
}
export function sanitizeInline(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const walk = (n) => {
    for (const c of Array.from(n.childNodes)) {
      if (c.nodeType === 1) {
        if (!ALLOWED_TAGS.has(c.tagName)) { c.replaceWith(document.createTextNode(c.textContent)); continue; }
        for (const a of Array.from(c.attributes)) if (a.name !== 'style') c.removeAttribute(a.name);
        walk(c);
      } else if (c.nodeType !== 3) c.remove();
    }
  };
  walk(t.content);
  return t.innerHTML;
}

/** Fixed (non-editable) element whose own text is exactly `label` — a picture placeholder box. */
function fixedBox(root, label) {
  // a box the layout already filled with a sample photo keeps its label as data-label
  for (const e of root.querySelectorAll('[data-label]')) if (!e.hasAttribute('data-tb') && e.getAttribute('data-label') === label) return e;
  for (const e of root.querySelectorAll("div, span")) {
    if (e.closest("[data-tb],[data-img],[data-logo-slot],[data-logo-legacy-text]")) continue;
    const own = Array.from(e.childNodes).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join("").trim();
    if (own === label) return e;
  }
  return null;
}

/** layout root painted dark (#rrggbb with low luminance) */
function darkRoot(root) {
  const m = /background(?:-color)?:\s*#([0-9a-f]{6})/i.exec(root.getAttribute('style') || '');
  if (!m) return false;
  const n = parseInt(m[1], 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.35;
}

function paintBg(root, url) {
  root.style.backgroundImage = `url("${url}")`;
  root.style.backgroundSize = 'cover';
  root.style.backgroundPosition = 'center';
  root.setAttribute('data-bg', url);
}
const backgroundChecks = /* @__PURE__ */ new Map();
const pendingBackgrounds = /* @__PURE__ */ new WeakMap();
export function guardEmbeddedBackground(root) {
  const src = root.getAttribute("data-bg");
  if (!root.isConnected || !src) return;
  const address = resolveImg(src) || src;
  if (pendingBackgrounds.get(root) === address) return;
  const style = root.style.backgroundImage;
  const restore = (valid) => {
    if (root.getAttribute("data-bg") !== src) return;
    if (valid) root.style.backgroundImage = style;
    else {
      root.style.backgroundImage = "none";
      root.removeAttribute("data-bg");
      root.removeAttribute("data-bg-rendered");
    }
  };
  let checked = backgroundChecks.get(address);
  if (typeof checked === "boolean") {
    restore(checked);
    return;
  }
  if (!checked) {
    checked = measurePhoto(address).then((size) => {
      const valid = !!size; // 읽을 수 있으면 그린다 — 크기로는 숨기지 않는다
      if (backgroundChecks.get(address) === checked) {
        if (size) backgroundChecks.set(address, valid);
        else backgroundChecks.delete(address);
      }
      return valid;
    });
    backgroundChecks.set(address, checked);
    if (backgroundChecks.size > 64) backgroundChecks.delete(backgroundChecks.keys().next().value);
  }
  pendingBackgrounds.set(root, address);
  root.style.backgroundImage = "none";
  root.__backgroundResolution = checked.then((valid) => {
    if (pendingBackgrounds.get(root) === address) pendingBackgrounds.delete(root);
    restore(valid);
  });
}

const PACKED = /\.json#\d+$/;
const withLegacy = (v) => { const s = legacySrc(v.src); return s === v.src ? v : { ...v, src: s }; };
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export const SPATIAL_SLOTS = '[data-spatial-slot],[data-kind="aerial"],[data-birdseye-sheet] [data-img="0"],[data-kind="plan"][data-hint*="조감도"]';
const spatialTarget = (target) => target?.closest?.(SPATIAL_SLOTS);
const SECTION_PHOTO = "[data-section-photo]";
const DIVIDER_PHOTO = "[data-section-cover] " + SECTION_PHOTO;
const readOnlyImageTarget = (target) => spatialTarget(target) || target?.closest?.(DIVIDER_PHOTO);
const slotImage = (slot) => slot.matches("img") ? slot : slot.querySelector("img");
const slotKind = (slot) => slot.getAttribute("data-kind") || slotImage(slot)?.getAttribute("data-kind") || "";
const FIXED_SOLUTION_PHOTO = '[data-fix="fixed"][data-kind="scene"]';
const solutionPhotos = import.meta.env?.MODE ? import.meta.glob("/public/assets/solution-sets/{official,staged,library}/*.{jpg,jpeg,png,webp}", { query: "?inline", import: "default" }) : {};
export async function loadFixedSolutionPhotos(root) {
  if (!root.isConnected || !root.hasAttribute("data-solution-set")) return;
  await Promise.all([...root.querySelectorAll(FIXED_SOLUTION_PHOTO)].map(async (slot) => {
    const image = slotImage(slot);
    const src = image?.getAttribute("src") || image?.dataset.solutionSrc;
    const backup = solutionPhotoBackup(src);
    if (!backup) return;
    const load = solutionPhotos["/public" + src];
    let data;
    if (load) {
      image.dataset.solutionSrc = src;
      image.removeAttribute("src");
      data = await load().catch(() => null);
      if (!image.isConnected || image.hasAttribute("src") || image.dataset.solutionSrc !== src) return;
    }
    for (const address of data ? [data, src, backup] : [src, backup]) {
      if (image.getAttribute("src") !== address) {
        image.dataset.solutionSrc = src;
        image.setAttribute("src", address);
      }
      try {
        await image.decode();
        return;
      } catch {
        if (!image.isConnected || image.getAttribute("src") !== address) return;
      }
    }
  }));
}
function hideEmptyChip(el, empty) {
  const chip = empty && parseFloat(el.style.borderRadius) > 0 && !el.querySelector("img,svg") && !/^(|none|transparent)$/.test(el.style.backgroundColor || el.style.background);
  if (chip) {
    el.style.visibility = "hidden";
    el.setAttribute("data-empty-chip", "");
  } else if (el.hasAttribute("data-empty-chip")) {
    el.style.visibility = "";
    el.removeAttribute("data-empty-chip");
  }
}

/** Apply text/image overrides to a mounted slide root. */
export function applyOverrides(root, ov, pageNo, { captureSideStyles = false } = {}) {
  if (!root) return;
  const edited = !!ov?.editedLayout?.html;
  if (edited) restoreEditedLayoutImages(root, ov.editedLayout.images, resolveImg);
  ov = birdseyeProductOverrides(birdseyeRootInfo(root), ov, P);
  resetSpatialStage(root);
  applyStandardLegend(root, ov?.spatialRows, ov?.t);
  applySpatialLegend(root, ov?.spatial?.version === 1 ? spatialSlideRows(ov.spatial) : ov?.spatialRows || [], ov?.t);
  restoreLegacyLogoSlots(root, ov);
  if (ov?.notes != null) root.querySelectorAll('[data-proposal-note="source"]').forEach(el => { el.textContent = String(ov.notes); });
  const count=Number(root.dataset.solutionProducts);
  const setKey=root.dataset.solutionSet;
  const context=root.dataset.solutionContext && SOLUTION_CONTEXTS[setKey]?.find(c=>c.id===root.dataset.solutionContext);
  const set=count && SOLUTION_SETS.find(s=>s.key===setKey);
  const t = set && ov && !edited ? savedProductText(set, count, ov, P, context) : ov?.t || {};
  if (set && !edited) reflowSolutionEquipment(root, set, context, count, ov, P, t);
  if (set && !edited && ov?.solutionContinuation) {
    const photo = stagedPhoto(set, "products", context, ov.solutionContinuation);
    const image = root.querySelector(`[data-img="${count}"][data-kind="scene"] img`);
    if (image && photo) {
      image.setAttribute("src", photo.src);
      image.alt = photo.alt;
      image.style.objectFit = photo.fit || "cover";
      image.style.objectPosition = photo.focus ? photo.focus.join("% ") + "%" : "50% 50%";
    }
  }
  for (const slot of root.querySelectorAll("[data-img]")) {
    if (isIconSlot(slotKind(slot))) continue;
    const image = slotImage(slot);
    if (image && isIconAsset({ src: image.getAttribute("data-fill") || image.getAttribute("src"), name: image.alt })) {
      if (image === slot) {
        image.removeAttribute("src");
        image.removeAttribute("data-fill");
      } else image.remove();
    }
  }
  hydrateFill(root); // sample photos the layout carries in packs (img/fill/*.json)
  for (const [i, v] of Object.entries(t)) {
    const el = root.querySelector(`[data-tb="${i}"]`);
    if (!el || v == null || el.matches(CASE_SOURCE)) continue;
    if (v === "" && /고객사\s*로고|CUSTOMER\s*LOGO/i.test(el.textContent)) el.style.visibility = "hidden";
    hideEmptyChip(el, v === "" && !ov?.img?.["t" + i]);
    if (typeof v === "object" && Array.isArray(v.runs)) writeRuns(el, v.runs);
    else if (typeof v === "object" && v.html != null) el.innerHTML = sanitizeInline(v.html);
    else el.textContent = String(v);
    if (!ov?.img?.["t" + i]) markEditedLogoText(el);
  }
  const caseSource = root.querySelector(CASE_SOURCE);
  if (caseSource) applyCaseSource(caseSource, ov, root.querySelector('[data-tb="1"]')?.textContent.trim());
  if (root.hasAttribute("data-product-spec")) {
    const eyebrow = root.querySelector('[data-tb="0"]');
    const title = root.querySelector('[data-tb="1"]');
    const product = root.querySelector('[data-tb="2"]')?.textContent.trim();
    if (/^(?:\d+\s*·\s*)?(?:Spec|제품 스펙)$/i.test(eyebrow?.textContent.trim() || "")) eyebrow.textContent = "별첨";
    if (product && [product + ", 사양", product + " · 제품 사양"].includes(title?.textContent.trim())) title.textContent = product;
  }
  const coverSlot = root.getAttribute("data-section-cover");
  const coverPhoto = !edited && coverSlot === "0" && sectionCoverImage(ov?.sectionCover);
  if (coverPhoto) root.querySelector(`[data-img="${coverSlot}"]`)?.setAttribute("data-section-photo", "");
  const im = coverPhoto ? { ...ov?.img, [coverSlot]: coverPhoto } : ov?.img || {};
  for (const [i, v0] of Object.entries(im)) {
    const v1 = isUnavailableSectionPhoto(v0?.src) ? { hidden: true, intentional: true, hideFrame: true } : v0 && withLegacy(v0);
    const el = /^t\d+$/.test(i) ? root.querySelector(`[data-tb="${i.slice(1)}"]`) : i.startsWith("s:") ? fixedBox(root, i.slice(2)) : root.querySelector(`[data-img="${i}"]`);
    if (el?.closest("[data-spatial-slot]")) continue;
    const person = el?.getAttribute("data-kind") === "person";
    const v = person && v1?.src ? { ...v1, src: personSrcFor(v1.src, el.getAttribute("data-body")) } : v1;
    if (v?.sectionCover === true) el?.setAttribute("data-section-photo", "");
    if (v?.hidden && el) {
      if (setKey && el.matches(FIXED_SOLUTION_PHOTO) && !v.intentional && v.selectedBy !== "user" && solutionPhotoBackup(slotImage(el)?.getAttribute("src"))) continue;
      el.replaceChildren();
      el.removeAttribute("src");
      el.removeAttribute("data-fill");
      if (el.dataset.kind === "icon") {
        el.style.visibility = "hidden";
        continue;
      }
      if (v.hideFrame) el.style.visibility = "hidden";
      if (el.tagName !== "IMG") {
        el.textContent = v.intentional ? v.name || "" : v.name || "이미지 확인 필요";
        el.style.fontSize = "14px";
      }
      continue;
    }
    if (el && v?.src && isSamsungLogoSource(v.name, v.src)) {
      replaceSamsungLogoImage(el, i, samsungLogoSourceColor(v.name, v.src));
      continue;
    }
    if (el && v?.src && isIconAsset(v) && !isIconSlot(slotKind(el))) continue;
    const packed = !!(v && PACKED.test(v.src || ""));
    const src = v && (packed ? bgUrl(v.src) || BLANK : resolveImg(v.src));
    if (!el || !src) continue;
    const original = slotImage(el);
    const originalSrc = original?.getAttribute("data-fill") || original?.getAttribute("src");
    const fixedFit = ["contain", "cover"].includes(el.dataset.imageFit) ? el.dataset.imageFit : null;
    const fit = fixedFit || v.fit;
    const pos = fixedFit ? "50% 50%" : v.pos;
    el.style.visibility = "visible";
    if (src !== v1.src || i.startsWith("t")) el.setAttribute("data-wm-image-source", v1.src);
    else el.removeAttribute("data-wm-image-source");
    const identity = (node) => {
      if (v.pid) node.setAttribute("data-pid", v.pid);
      else node.removeAttribute("data-pid");
      if (v.products?.length) node.setAttribute("data-products", v.products.join(","));
      else node.removeAttribute("data-products");
      if (v.name && node.hasAttribute("data-img")) node.setAttribute("data-hint", v.name);
    };
    const put = (im2) => {
      im2.setAttribute("src", src);
      if (packed) im2.setAttribute("data-fill", v.src);
      else im2.removeAttribute("data-fill");
      identity(im2);
      if (v.name) im2.alt = v.name;
    };
    identity(el);
    if (el.tagName === "IMG") {
      put(el);
      el.style.objectFit = fit || "cover";
      if (fixedFit) el.style.objectPosition = pos;
      continue;
    }
    const own = v.keep || person || setKey ? original : null;
    if (own) {
      put(own);
      if (v.name) own.alt = v.name;
      if (fit || person) own.style.objectFit = person ? "contain" : fit;
      if (pos || person) own.style.objectPosition = person ? "center bottom" : pos;
      continue;
    }
    el.innerHTML = "";
    if (!v.keep) {
      el.style.padding = "0px";
      if (fixedFit !== "contain") el.style.background = "transparent";
    }
    if (!/^\d+$/.test(i)) el.style.overflow = "hidden";
    const img = document.createElement("img");
    put(img);
    img.alt = v.name || "";
    img.setAttribute("style", `display:block;width:100%;height:100%;object-fit:${fit || "cover"};${pos ? "object-position:" + pos + ";" : ""}`);
    el.appendChild(img);
  }
  if (Object.keys(im).length) hydrateFill(root); // packed pictures the overrides just placed
  // bg: { src } — a background photo behind the whole layout (the layout itself stays as it is).
  // embedded: the layout editor already saved this background in its own HTML.
  // Light layouts only: a dark layout (full-bleed photo cover …) already is its own background.
  const bg = ov && ov.bg;
  guardEmbeddedBackground(root);
  if (root.isConnected && bg?.src && !bg.embedded && !darkRoot(root)) {
    const src = resolveImg(bg.src) || bg.src;
    root.setAttribute("data-bg-wait", src);
    const previous = root.__backgroundResolution;
    root.__backgroundResolution = measurePhoto(src).then(async (size) => {
      await previous;
      const url = size && await loadBg(src);
      if (root.getAttribute("data-bg-wait") !== src) return;
      root.removeAttribute("data-bg-wait");
      if (!url) return;
      for (const e of root.querySelectorAll("div")) {
        const st = e.getAttribute("style") || "";
        if (/(^|;)\s*width:\s*1280px/.test(st) && /(^|;)\s*height:\s*720px/.test(st) && /background(-color)?:\s*#/.test(st) && !/url\(/.test(st)) e.style.backgroundColor = "transparent";
      }
      paintBg(root, url);
    });
  }
  redrawChart(root); // 차트 장: 값 칸의 숫자대로 막대 · 도넛을 다시 그린다 (charts.js)
  // r: [[from, to]] — replace words in the layout's fixed text (outside editable blocks)
  const rep = (ov && ov.r) || null;
  if (!edited && rep && rep.length) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) {
      if (n.parentElement?.closest("[data-tb],[data-logo-slot]")) continue;
      let s = n.nodeValue;
      for (const [a, b] of rep) if (a) s = s.split(a).join(b);
      if (s !== n.nodeValue) n.nodeValue = s;
    }
  }
  applySpatialBinding(root, ov?.spatial, ov?.t);
  applyBirdseyeSheet(root, ov, captureSideStyles);
  applyLogoOverrides(root, ov?.logo);
  if (!edited) applySampleLayout(root, ov);
  if (setKey) root.__fixedSolutionPhotos = loadFixedSolutionPhotos(root);
  // 쪽 번호 — 기본 레이아웃은 하단 바닥글을 지우고 쪽 번호만 [data-pgno]로 남깁니다(layout_cleanup.js).
  // 저장된 칸 값(ov.t)이 무엇이든 [data-pgno]에는 숫자만 들어갑니다. 사용자가 만든 My 템플릿의 'CONFIDENTIAL · N' 칸은 그대로 둡니다.
  root.querySelectorAll('[data-pgno]').forEach((e) => {
    const n = pageNo != null ? String(pageNo) : (/\d+/.exec(e.textContent) || [e.textContent.trim()])[0];
    if (e.textContent !== n) e.textContent = n;
  });
  if (pageNo != null) {
    root.querySelectorAll('[data-tb]').forEach((e) => {
      if (/^CONFIDENTIAL · \d+$/.test(e.textContent.trim())) e.textContent = 'CONFIDENTIAL · ' + pageNo;
    });
  }
  fitSlideText(root, ov);
}

/** Read text blocks (index + current text) from a layout with overrides applied. */
export function readBlocks(f, ov, includeEmpty = false, html = layoutHtml(f, ov)) {
  const host = document.createElement('div');
  host.innerHTML = html;
  const root = host.firstElementChild;
  applyOverrides(root, ov);
  return Array.from(root?.querySelectorAll("[data-tb]") || []).map((e) => ({ i: Number(e.getAttribute("data-tb")), s: e.textContent.replace(/\s+/g, " ").trim(), fs: parseFloat(e.style.fontSize) || 0, fix: e.getAttribute("data-fix") || "", role: e.getAttribute("data-type-role") || "" })).filter((b) => includeEmpty || b.s);
}
export function readImageSlots(f, ov) {
  const host = document.createElement('div');
  host.innerHTML = layoutHtml(f, ov);
  if (ov) applyOverrides(host.firstElementChild, ov);
  const boxOf = el => {
    let x = 0, y = 0;
    for (let node = el; node && node !== host.firstElementChild; node = node.parentElement) {
      x += parseFloat(node.style?.left) || 0; y += parseFloat(node.style?.top) || 0;
    }
    return { x, y, w: parseFloat(el.style?.width) || parseFloat(el.parentElement?.style?.width) || 0, h: parseFloat(el.style?.height) || 24 };
  };
  const itemText = el => {
    let text = '';
    for (let parent = el.parentElement; parent && parent !== host.firstElementChild; parent = parent.parentElement) {
      const labels = [...parent.querySelectorAll('[data-tb]')];
      if (labels.length > 16 || parent.querySelectorAll('[data-img]').length > 4) break;
      if (labels.length) text = labels.map(label => label.textContent.trim()).filter(Boolean).join(' · ');
    }
    if (text) return text;
    // Standard PPT imports often put the whole slide in one flat absolute layer.
    // Use the clicked picture's row, not the slide title, other rows or footnotes.
    const image = boxOf(el);
    return [...host.querySelectorAll('[data-tb]')].map(label => ({ label, box: boxOf(label) }))
      .filter(({ box }) => box.y >= image.y - 40 && box.y <= image.y + image.h + 40)
      .sort((a, b) => {
        const distance = box => Math.abs(box.y - image.y) + Math.max(0, image.x - box.x - box.w, box.x - image.x - image.w) * 0.3;
        return distance(a.box) - distance(b.box);
      }).slice(0, 16).map(({ label }) => label.textContent.trim()).filter(Boolean).join(' · ');
  };
  return Array.from(host.querySelectorAll(`[data-img]:not(${DIVIDER_PHOTO})`)).map((e) => ({ ...layoutImageSize(e), i: Number(e.getAttribute("data-img")), kind: e.hasAttribute("data-spatial-slot") ? "aerial" : slotKind(e), body: e.getAttribute("data-body") || "", hint: e.getAttribute("data-hint") || e.getAttribute("alt") || (e.querySelector("span") ? e.querySelector("span").textContent : ""), phase: e.getAttribute("data-phase") || "", of: e.getAttribute("data-of") || "", pid: e.getAttribute("data-pid") || "", src: (e.matches("img") ? e : e.querySelector("img"))?.getAttribute("data-fill") || (e.matches("img") ? e : e.querySelector("img"))?.getAttribute("src") || "", name: (e.matches("img") ? e : e.querySelector("img"))?.getAttribute("alt") || "", products: (e.getAttribute("data-products") || "").split(",").filter(Boolean), itemText: itemText(e), fix: e.getAttribute("data-fix") || "" }));
}

/**
 * Renders one 1280×720 layout scaled to `width`.
 * editable: text blocks become editable in place; image slots become clickable / droppable.
 */
export function Slide({ f, template, ov, width = 320, pageNo, editable = false, onText, onImage, onImageDrop, onLogo, focusSlots = false, spatialLoading = false, className = "", lazy = false, focusImg = null, selectedElement = null, onSelect, omittedSlots }) {
  const [libraryRevision, setLibraryRevision] = useState(0);
  useEffect(() => {
    const changed = e => setLibraryRevision(e.detail);
    window.addEventListener('winmate:layout-library', changed);
    return () => window.removeEventListener('winmate:layout-library', changed);
  }, []);
  const inner = useRef(null);
  const box = useRef(null);
  const spatialPreviews = useRef(/* @__PURE__ */ new Set());
  const visible = useNearViewport(box, lazy && !editable, true);
  const scale = width / 1280;
  const ovKey = useMemo(() => JSON.stringify(ov || {}), [ov]);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || !visible) return;
    el.innerHTML = renderLayout(f, template, ov);
    applyOverrides(el.firstElementChild, ov, pageNo);
    if (!editable) el.querySelectorAll("img").forEach((image) => {
      image.decoding = "async";
    });
    if (editable || onSelect || focusSlots) {
      el.querySelectorAll(`[data-tb]:not(${CASE_SOURCE})`).forEach((t) => {
        t.setAttribute("tabindex", "0");
        if (editable && !t.dataset.fullSpec) t.setAttribute("title", "클릭해서 수정");
      });
      el.querySelectorAll("[data-img]").forEach((t) => {
        if (!onSelect && t.matches(DIVIDER_PHOTO)) return;
        t.setAttribute("tabindex", "0");
        if (editable && !t.matches(DIVIDER_PHOTO)) t.setAttribute("title", onSelect ? "클릭해서 다른 이미지로 바꾸기 · 파일을 끌어다 놓아도 돼요" : "클릭해서 이미지 넣기 · 파일을 끌어다 놓아도 돼요");
      });
      if (editable && onLogo || focusSlots) el.querySelectorAll(LOGO_SLOT).forEach((slot) => {
        slot.setAttribute("tabindex", "0");
        slot.setAttribute("role", "button");
        slot.setAttribute("aria-label", "삼성 로고 편집");
      });
    }
    const cleanups = [];
    el.querySelectorAll(SPATIAL_SLOTS).forEach((slot) => {
      const sheet = slot.closest("[data-birdseye-sheet]");
      let shimmer;
      slot.setAttribute("data-spatial-readonly", "true");
      for (const node of [slot, ...slot.querySelectorAll("[tabindex],[title],[data-unit]")]) {
        node.removeAttribute("tabindex");
        node.removeAttribute("title");
        node.removeAttribute("data-unit");
        node.removeAttribute("data-spatial-picker");
      }
      const refresh = () => {
        const image = slotImage(slot);
        const src = image?.getAttribute("src");
        const placeholder = image?.hasAttribute("data-fill") && (!src || src === BLANK);
        const key = f + ":" + (image?.getAttribute("data-fill") || src);
        const previews = spatialPreviews.current;
        if (src && !placeholder && image.complete && image.naturalWidth) {
          if (previews.size >= 16 && !previews.has(key)) previews.delete(previews.values().next().value);
          previews.add(key);
        }
        const waiting = spatialLoading || !!(image && !previews.has(key) && (!image.complete || placeholder));
        slot.classList.toggle("birdseye-slot-loading", waiting);
        if (sheet) sheet.toggleAttribute("data-birdseye-loading", !!sheet.querySelector(".birdseye-slot-loading"));
        if (waiting) {
          slot.setAttribute("aria-busy", "true");
          slot.setAttribute("aria-label", "조감도 불러오는 중");
          shimmer ??= createBirdseyeShimmer(slot.ownerDocument);
          if (shimmer.parentNode !== slot) slot.appendChild(shimmer);
        } else {
          slot.removeAttribute("aria-busy");
          slot.removeAttribute("aria-label");
          shimmer?.remove();
        }
      };
      const observer = new MutationObserver(refresh);
      observer.observe(slot, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "data-fill"] });
      slot.addEventListener("load", refresh, true);
      slot.addEventListener("error", refresh, true);
      refresh();
      cleanups.push(() => {
        observer.disconnect();
        slot.removeEventListener("load", refresh, true);
        slot.removeEventListener("error", refresh, true);
      });
    });
    if (focusImg != null) {
      const t = el.querySelector(`[data-img="${focusImg}"]`);
      if (t) t.classList.add("wm-focus");
    }
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [f, template, ovKey, pageNo, editable, visible, focusImg, libraryRevision, spatialLoading, !!onLogo, !!onSelect, focusSlots]);
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || !visible || !onSelect) return;
    el.querySelector(".wm-sel")?.classList.remove("wm-sel");
    if (selectedElement) {
      const attr = selectedElement.startsWith("i") ? "data-img" : "data-tb";
      el.querySelector(`[${attr}="${selectedElement.slice(1)}"]`)?.classList.add("wm-sel");
    }
  }, [selectedElement, f, ovKey, visible, editable, libraryRevision]);
  const select = (target) => {
    if (!onSelect || !target.closest) return;
    const element = target.closest("[data-img],[data-tb]");
    if (!element || spatialTarget(target) || target.closest(LOGO_SLOT)) return onSelect(null);
    const image = element.hasAttribute("data-img");
    const key = image ? "i" + element.dataset.img : "t" + element.dataset.tb;
    if (image || element.hasAttribute("data-wm-image-source")) {
      const picture = slotImage(element);
      const src = element.dataset.wmImageSource || picture?.dataset.solutionSrc || picture?.getAttribute("data-fill") || picture?.getAttribute("src");
      return onSelect({ key, src, type: "image" });
    }
    return onSelect({ key, text: element.dataset.fullSpec || element.textContent });
  };

  const onClick = (e) => {
    if (e.target.closest(CASE_SOURCE)) {
      e.stopPropagation();
      return;
    }
    select(e.target);
    if (!editable) return;
    if (readOnlyImageTarget(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const logo = e.target.closest(LOGO_SLOT);
    if (logo) {
      e.preventDefault();
      onLogo?.(logo);
      return;
    }
    const img = e.target.closest('[data-img]');
    if (img && onImage) {
      e.preventDefault();
      onImage(Number(img.getAttribute("data-img")), img);
      return;
    }
    const tb = e.target.closest('[data-tb]');
    if (tb && tb.contentEditable !== "true") {
      const rendered = tb.innerHTML;
      if (tb.dataset.fullSpec) tb.textContent = tb.dataset.fullSpec;
      plainLogoText(tb);
      tb.contentEditable = "true";
      tb.focus();
      const range = document.createRange();
      range.selectNodeContents(tb);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      const before = tb.innerHTML;
      const keys = (ev) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          tb.innerHTML = before;
          tb.blur();
        } else if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          tb.blur();
        }
      };
      const done = () => {
        tb.contentEditable = "false";
        tb.removeEventListener("blur", done);
        tb.removeEventListener("keydown", keys);
        if (tb.innerHTML === before) {
          tb.innerHTML = rendered;
          return;
        }
        const hasEl = Array.from(tb.children).some((c) => c.tagName !== "BR");
        if (onText && tb.closest("[data-slide-schema]")) {
          const runs = readRuns(tb);
          const wrapper = document.createElement("div");
          onText(Number(tb.getAttribute("data-tb")), { runs, html: writeRuns(wrapper, runs).innerHTML });
        } else onText && onText(Number(tb.getAttribute("data-tb")), hasEl ? { html: sanitizeInline(tb.innerHTML) } : tb.innerText.replace(/\n$/, ""));
        if (tb.isConnected) markEditedLogoText(tb);
      };
      tb.addEventListener("blur", done);
      tb.addEventListener("keydown", keys);
    }
};
  const onKey = (e) => {
    if (e.key !== "Enter" || e.defaultPrevented) return;
    if (e.target.closest(CASE_SOURCE)) {
      e.stopPropagation();
      return;
    }
    if (!editable || e.target.closest(DIVIDER_PHOTO)) {
      if (onSelect && e.target.matches("[data-tb],[data-img]")) {
        e.preventDefault();
        select(e.target);
      }
      return;
    }
    if (readOnlyImageTarget(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.target.closest(LOGO_SLOT)) {
      onClick(e);
      return;
    }
    const img = e.target.closest && e.target.closest('[data-img]');
    if (img && onImage) {
      e.preventDefault();
      select(img);
      onImage(Number(img.getAttribute("data-img")), img);
      return;
    }
    const tb = e.target.closest && e.target.closest('[data-tb]');
    if (tb && tb.contentEditable !== 'true') { e.preventDefault(); onClick({ target: tb, preventDefault() {} }); }
};
  const onFocus = (e) => {
    if (onSelect && e.target.matches(`[data-tb]:not(${CASE_SOURCE}),[data-img]`)) select(e.target);
};
  const onDragOver = (e) => {
    if (!editable && !onImageDrop) return;
    if (readOnlyImageTarget(e.target) || e.target.closest(LOGO_SLOT)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
 const img = e.target.closest('[data-img]');
 if (img && e.dataTransfer.types.includes('Files')) { e.preventDefault(); img.classList.add('wm-drop'); }
};
  const onDragLeave = (e) => { const img = e.target.closest && e.target.closest('[data-img]'); if (img) img.classList.remove('wm-drop'); };
  const onDrop = (e) => {
    if (!editable && !onImageDrop) return;
    if (readOnlyImageTarget(e.target) || e.target.closest(LOGO_SLOT)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const img = e.target.closest('[data-img]');
    if (img && e.dataTransfer.files && e.dataTransfer.files[0]) { e.preventDefault(); img.classList.remove('wm-drop'); onImageDrop && onImageDrop(Number(img.getAttribute('data-img')), e.dataTransfer.files[0]); }
};
  return <div ref={box} className={"slide " + (editable ? "slide-edit " : "") + className} style={{ width, height: Math.round(width * 9 / 16), ...!editable ? { contain: "strict", ...lazy ? { contentVisibility: "auto" } : {} } : {} }} onClick={onClick} onKeyDown={onKey} onFocus={onFocus} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
    {visible ? <div ref={inner} className={"slide-inner" + (onSelect ? " slide-units" : "")} style={{ transform: `scale(${scale})`, "--k": scale }} /> : <div className="slide-wait" />}
    {visible && !!omittedSlots?.length && <LayoutOmissionBorders host={inner} slots={omittedSlots} />}
  </div>;
}

/** Measure available width for a fit-to-container slide. */
export function useWidth(ref, fallback = 640, enabled = true) {
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current; if (!el || !enabled) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, [enabled]);
  return w;
}

/** Slide that fills its container width. */
export function FitSlide({ max = 4000, ...props }) {
  const ref = useRef(null);
  const sleeping = props.lazy && !props.editable;
  const visible = useNearViewport(ref, sleeping, true);
  const w = useWidth(ref, 300, visible);
  return <div ref={ref} style={{ width: '100%', ...(sleeping ? { maxWidth: max, aspectRatio: '16 / 9', position: 'relative', contain: 'strict', contentVisibility: 'auto' } : {}) }}>{visible && w > 0 ? <Slide {...props} lazy={false} width={Math.min(max, w)} /> : <div className="slide-wait" />}</div>;
}
