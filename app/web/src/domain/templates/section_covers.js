import sources from "../../../../data/section_cover_sources.json" with { type: "json" };
import { CATALOG_PARTS } from "./part_labels.js";
export const SECTION_COVER_COUNT = 3;
export const CROSS_SECTION_COVER_GROUP = "cross";
const EMPTY_COVER = Object.freeze({ hidden: true, intentional: true, hideFrame: true });
export const isSectionDivider = (f) => /^L_VS_DIV_R[1-6]$/.test(f || "");
export const isTocPhotoLayout = (f) => /^(?:L_VS_TOC|L_TOC_INDEX\d+)$/.test(f || "");
export function markSectionCoverRule(f, html) {
  if (!isSectionDivider(f) || !html || html.includes('data-section-cover="0"')) return html;
  return html.replace(/^(\s*<[a-z][\w-]*)\b/i, '$1 data-section-cover="0"');
}
export function sectionCoverContext(vertical, part, rotation = 0) {
  if (!CATALOG_PARTS.includes(part)) return null;
  if (part !== "spacecv" && !/^[a-z]{2}_[a-z0-9]+$/.test(vertical || "")) return null;
  if (!Number.isInteger(rotation) || rotation < 0 || rotation >= SECTION_COVER_COUNT) return null;
  return { vertical: part === "spacecv" ? CROSS_SECTION_COVER_GROUP : vertical, part, rotation };
}
export function sectionCoverImage(context) {
  const cover = sectionCoverContext(context?.vertical, context?.part, context?.rotation);
  if (!cover) return null;
  const { vertical, part, rotation } = cover;
  const variants = sectionCoverVariants(vertical, part);
  if (variants?.length !== SECTION_COVER_COUNT) return null; // 이 업종의 간지 사진이 없으면 템플릿이 넣은 사진을 그대로 쓴다
  return { src: `/assets/section-covers/${vertical}/${part}-${rotation + 1}.webp`, name: variants[rotation].name, fit: "cover", keep: true };
}
export function sectionCoverVariants(vertical, part) {
  return part === "spacecv" ? sources.crossVertical : sources.verticals[vertical]?.[part] || [];
}
/** 업종과 상관없이 쓸 수 있는 첫 간지 사진(없으면 null) */
export function firstSectionCover(part) {
  const vertical = part === "spacecv" ? CROSS_SECTION_COVER_GROUP : Object.keys(sources.verticals).find((id) => sectionCoverVariants(id, part).length === SECTION_COVER_COUNT);
  return sectionCoverImage({ vertical, part, rotation: 0 });
}
export function isUnavailableSectionPhoto(src) {
  const match = /^\/assets\/section-covers\/([^/]+)\/([a-z]+)-([1-3])\.webp$/.exec(src || "");
  return !!match && !sectionCoverImage({ vertical: match[1], part: match[2], rotation: Number(match[3]) - 1 })?.src;
}
export function sectionDividerImage(ov) {
  const image = sectionCoverImage(ov?.sectionCover) || ov?.img?.[0];
  return isUnavailableSectionPhoto(image?.src) ? EMPTY_COVER : image;
}
export function attachTocSectionImages(ov, covers) {
  const img = { ...ov.img };
  for (const key of Object.keys(img)) {
    if (img[key]?.selectedBy === "user" || img[key]?.hidden && img[key]?.intentional && !img[key]?.sectionCover) continue;
    const cover = covers[(ov.tocOffset || 0) + Number(key)];
    if (cover?.hidden && cover.intentional) img[key] = { ...EMPTY_COVER, sectionCover: true };
    else if (cover?.src && !cover.hidden) img[key] = { src: cover.src, name: cover.name, fit: "cover", keep: true, sectionCover: true };
  }
  return { ...ov, img };
}
export function withTocSectionImages(pages) {
  const covers = pages.filter((page) => isSectionDivider(page.f)).map(sectionDividerImage);
  return pages.map((page) => isTocPhotoLayout(page.f) ? attachTocSectionImages(page, covers) : page);
}
export function syncProposalTocImages(proposal) {
  const deck = proposal.parts?.find((part) => part.deck);
  if (!deck?.layouts?.some((layout) => /^L_TOC_INDEX\d+$/.test(layout.f))) return proposal;
  const body = proposal.parts.filter((part) => !part.deck);
  const covers = new Map(body.map((part) => [part.id, sectionDividerImage(part.layouts?.find((layout) => isSectionDivider(layout.f) && !layout.composeFailure)?.ov)]));
  const layouts = deck.layouts.map((layout) => {
    const count = Number(/^L_TOC_INDEX(\d+)$/.exec(layout.f)?.[1]);
    if (!count) return layout;
    const ov = layout.ov || {};
    let img;
    for (let i = 0; i < count; i++) {
      const current = ov.img?.[i];
      if (current?.selectedBy === "user" || layout.ev?.["i" + i]?.by === "user") continue;
      const partId = layout.composition?.img?.[i]?.part || body[(ov.tocOffset || 0) + i]?.id;
      const cover = covers.get(partId);
      const next = cover?.src && !cover.hidden ? { src: cover.src, name: cover.name, fit: "cover", keep: true, sectionCover: true } : cover?.hidden && cover.intentional ? { hidden: true, intentional: true, sectionCover: true } : null;
      if (!next || current?.sectionCover && current.src === next.src && current.hidden === next.hidden && !current.hideFrame) continue;
      img ??= { ...ov.img };
      img[i] = next;
    }
    return img ? { ...layout, ov: { ...ov, img } } : layout;
  });
  return layouts.every((layout, i) => layout === deck.layouts[i]) ? proposal : { ...proposal, parts: proposal.parts.map((part) => part === deck ? { ...part, layouts } : part) };
}
export function sectionCoverRotation(id) {
  let hash = 0;
  for (const char of String(id || "")) hash = Math.imul(hash, 31) + char.codePointAt(0) >>> 0;
  return hash % SECTION_COVER_COUNT;
}
export function rotateSectionCover(ov, rotation) {
  return ov?.sectionCover ? { ...ov, sectionCover: { ...ov.sectionCover, rotation } } : ov;
}
