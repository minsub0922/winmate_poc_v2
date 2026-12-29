import { browserStorage } from "./browser.js";
import { getBootstrap } from "../api/bootstrap.js";
import { recoverPhotoEdits } from "../services/share-patch.js";
const PREFIX = "winmate.v2.photo-drafts.";
const owner = () => getBootstrap().user?.username || null;
function read(id) {
  if (!id) return {};
  try {
    const saved = JSON.parse(browserStorage.getItem(PREFIX + id) || "null");
    return saved?.owner === owner() ? saved.edits || {} : {};
  } catch {
    return {};
  }
}
function write(id, pending) {
  try {
    const values = Object.values(pending).sort((a, b) => b.evidence.at - a.evidence.at).slice(0, 64);
    if (values.length) browserStorage.setItem(PREFIX + id, JSON.stringify({ owner: owner(), edits: Object.fromEntries(values.map((edit) => [edit.uid + ":" + edit.slot, edit])) }));
    else browserStorage.removeItem(PREFIX + id);
  } catch {
  }
}
export function rememberPhotoDraft(proposal, partId, uid, slot) {
  const layout = proposal?.parts.find((part) => part.id === partId)?.layouts.find((layout2) => layout2.uid === uid);
  const evidence = layout?.ev?.["i" + slot];
  if (evidence?.by !== "user" || !evidence.at) return;
  const pending = read(proposal.id);
  pending[uid + ":" + slot] = { partId, uid, f: layout.f, slot, evidence, image: layout.ov?.img?.[slot], meta: layout.composition?.img?.[slot] };
  write(proposal.id, pending);
}
export function restorePhotoDrafts(document, id = document.id) {
  const edits = Object.values(read(id));
  if (!edits.length) return document;
  const parts = /* @__PURE__ */ new Map();
  for (const { partId, uid, f, slot, evidence, image, meta } of edits) {
    if (!parts.has(partId)) parts.set(partId, /* @__PURE__ */ new Map());
    const layouts = parts.get(partId);
    if (!layouts.has(uid)) layouts.set(uid, { uid, f, ov: { img: {} }, ev: {}, composition: { img: {} } });
    const layout = layouts.get(uid);
    layout.ov.img[slot] = image;
    layout.ev["i" + slot] = evidence;
    layout.composition.img[slot] = meta;
  }
  return recoverPhotoEdits(document, { parts: [...parts].map(([id2, layouts]) => ({ id: id2, layouts: [...layouts.values()] })) });
}
export function acknowledgePhotoDrafts(document, id = document.id) {
  const pending = read(id);
  let changed = false;
  for (const [key, edit] of Object.entries(pending)) {
    const layout = document.parts?.find((part) => part.id === edit.partId)?.layouts?.find((layout2) => layout2.uid === edit.uid && layout2.f === edit.f);
    const saved = layout?.ev?.["i" + edit.slot];
    if (saved?.by === "user" && saved.at >= edit.evidence.at && (saved.cleared || layout.ov?.img?.[edit.slot]?.src && !layout.ov.img[edit.slot].hidden)) {
      delete pending[key];
      changed = true;
    }
  }
  if (changed) write(id, pending);
}
