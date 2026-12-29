const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const identity = x => object(x) ? x.uid || x.id : null;
export const isPhotoPath = (path) => path[0] === "parts" && path[2] === "layouts" && (path.length === 7 && path[4] === "ov" && path[5] === "img" || path.length === 6 && path[4] === "ev" && /^i\d+$/.test(path[5]));
function equalPhoto(a, b) {
  if (object(a) && object(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && equalPhoto(a[key], b[key]));
  }
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => equalPhoto(value, b[i]));
  return equal(a, b);
}
function photoChange(layout, key) {
  const image = layout.ov?.img?.[key], evidence = layout.ev?.["i" + key];
  return { image, evidence, meta: layout.composition?.img?.[key] };
}
const manualTime = ({ image, evidence }) => evidence?.by === "user" && (evidence.cleared || image?.src && !image.hidden) ? evidence.at || 0 : 0;
const verifiedTime = ({ image, evidence }) => (evidence?.verified || evidence?.generated && image?.generated) && image?.src && !image.hidden ? evidence.at || 0 : 0;
const binding = (meta) => ["kind", "product", "solution", "case", "space", "part"].map((k) => meta?.[k]);
function preferVerified(own, candidate) {
  const checkedAt = verifiedTime(candidate);
  if (!checkedAt || checkedAt < verifiedTime(own) || manualTime(own) >= checkedAt) return false;
  return (own.evidence?.at || 0) <= checkedAt || !own.image?.intentional && (!own.image?.src || own.image.hidden) && equal(binding(own.meta), binding(candidate.meta));
}
function copyPhotos(document, source, select) {
  if (!Array.isArray(document.parts) || !Array.isArray(source?.parts)) return document;
  const sourceParts = new Map(source.parts.map((part) => [part.id, part]));
  const parts = document.parts.map((part) => {
    const sourceLayouts = new Map((sourceParts.get(part.id)?.layouts || []).map((layout) => [layout.uid, layout]));
    if (!sourceLayouts.size) return part;
    const layouts = (part.layouts || []).map((layout) => {
      const from = sourceLayouts.get(layout.uid);
      if (!from || from.f !== layout.f) return layout;
      const keys = /* @__PURE__ */ new Set([...Object.keys(from.ov?.img || {}), ...Object.keys(layout.ov?.img || {}), ...[from, layout].flatMap((x) => Object.keys(x.ev || {}).filter((k) => /^i\d+$/.test(k)).map((k) => k.slice(1)))]);
      const changes = [...keys].map((key) => [key, photoChange(layout, key), photoChange(from, key)]).filter(([key, own, candidate]) => !equalPhoto(own, candidate) && select(own, candidate, part.id, layout.uid, key));
      if (!changes.length) return layout;
      const img = { ...layout.ov?.img }, ev = { ...layout.ev };
      const meta = { ...layout.composition?.img };
      for (const [key, , photo] of changes) {
        if (photo.image != null) img[key] = photo.image;
        else delete img[key];
        if (photo.evidence != null) ev["i" + key] = photo.evidence;
        else delete ev["i" + key];
        if (photo.meta != null) meta[key] = photo.meta;
        else delete meta[key];
      }
      const next = { ...layout, ov: { ...layout.ov, img }, ev };
      if (!from.ev && !Object.keys(ev).length) delete next.ev;
      if (layout.composition || Object.keys(meta).length) {
        next.composition = { ...layout.composition, img: meta };
        if (!from.composition?.img && !Object.keys(meta).length) delete next.composition.img;
      }
      return next;
    });
    return layouts.some((layout, i) => layout !== part.layouts[i]) ? { ...part, layouts } : part;
  });
  return parts.some((part, i) => part !== document.parts[i]) ? { ...document, parts } : document;
}
export function recoverPhotoEdits(document, source) {
  return copyPhotos(document, source, (own, candidate) => manualTime(candidate) > Math.max(manualTime(own), verifiedTime(own)) || preferVerified(own, candidate));
}
export function restoreUnchangedPhotos(draft, base, latest) {
  const layouts = new Map((base?.parts || []).flatMap((part) => (part.layouts || []).map((x) => [x.uid, x])));
  return copyPhotos(draft, latest, (own, candidate, _part, uid, key) => layouts.has(uid) && equalPhoto(own, photoChange(layouts.get(uid), key)) && manualTime(candidate) >= manualTime(own));
}
export function withoutNewPhotoSelections(draft, base) {
  return copyPhotos(draft, base, (own, candidate) => manualTime(own) > manualTime(candidate));
}

/** Stable entity paths let edits to different parts/layouts merge across revisions. */
export function documentChanges(before, after, path = []) {
  if (equal(before, after)) return [];
  if (isPhotoPath(path)) return equalPhoto(before, after) ? [] : [{ path, exists: true, before, value: after }];
  if (Array.isArray(before) && Array.isArray(after) && before.length && before.length === after.length
      && before.every((x, i) => identity(x) && identity(x) === identity(after[i]))
      && new Set(before.map(identity)).size === before.length) {
    return before.flatMap((x, i) => documentChanges(x, after[i], [...path, '@' + identity(x)]));
  }
  if (object(before) && object(after)) {
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap(key => {
      if (!path.length && ['id', '_share', 'share', 'sample', 'updatedAt', 'exportedAt'].includes(key)) return [];
      if (!(key in after)) return [{ path: [...path, key], exists: true, before: before[key], delete: true }];
      if (!(key in before)) return [{ path: [...path, key], exists: false, value: after[key] }];
      return documentChanges(before[key], after[key], [...path, key]);
    });
  }
  return [{ path, exists: true, before, value: after }];
}

export function applyDocumentChanges(document, operations, { force = false } = {}) {
  const copy = structuredClone(document);
  for (const op of operations) {
    let parent = copy;
    for (const key2 of op.path.slice(0, -1)) {
      parent = Array.isArray(parent) ? parent.find((x) => String(identity(x)) === key2.slice(1)) : parent?.[key2];
      if (!parent) throw new Error("다른 참여자가 수정한 항목과 변경이 겹칩니다.");
    }
    const key = op.path.at(-1);
    const matches = isPhotoPath(op.path) ? equalPhoto : equal;
    const forced = typeof force === "function" ? force(op.path) : force;
    if (!forced && (key in parent !== op.exists || op.exists && !matches(parent[key], op.before))) {
      if (!op.delete && matches(parent[key], op.value) || op.delete && !(key in parent)) continue;
      throw new Error("같은 항목을 다른 참여자가 수정했습니다.");
    }
    if (op.delete) delete parent[key];
    else parent[key] = structuredClone(op.value);
  }
  return copy;
}
