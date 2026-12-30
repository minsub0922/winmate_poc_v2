import { allProposals, getProposal, update, putImage } from "../repositories/proposals.js";
import { embedSpatial } from "../domain/spatial/slide-binding.js";
import { layoutBirdseyeHistory } from "../domain/spatial/proposal-context.js";
import { sceneHash } from "../domain/spatial/scene.js";
import { baseAssetId } from "../domain/spatial/tile-forms.js";
import { studioFormFromScene } from "../domain/spatial/studio-form.js";
import { getSpatialHistory, loadSpatialLibrary, captureSpatial, saveSpatialHistory } from "./spatial.js";
import { SPATIAL_PREVIEW_RENDER_VERSION } from "./spatial-renderer.js";
const editable = (p) => !p._share || p._share.canEdit;
const manualImage = (x, i) => x.ov?.img?.[i]?.selectedBy === "user" || x.ev?.["i" + i]?.by === "user";
const linkedImages = (x, id) => Object.entries(x.ov?.img || {}).filter(([i, image]) => image?.birdseye === id && !manualImage(x, i));
const linkedScene = (p, x, id) => (x.birdseye === id || x.spatialHistoryId === id || linkedImages(x, id).length > 0 || layoutBirdseyeHistory(p, x) === id) && !/^L_MY_/.test(x.f) && !manualImage(x, 0);
const layouts = (p) => (p.parts || []).flatMap((part) => part.layouts || []);
const linked = (p, id) => p.spacePlan?.birdseye?.historyId === id || layouts(p).some((x) => linkedScene(p, x, id));
const staleImage = (image) => image.renderVersion !== SPATIAL_PREVIEW_RENDER_VERSION;
function staleLayout(p, x, id, hash) {
  if (!linkedScene(p, x, id)) return false;
  const binding = x.ov?.spatial, images = linkedImages(x, id);
  return (binding ? binding.scene?.contentHash !== hash || binding.view === "3d" && staleImage(binding) : !images.length) || images.some(([, image]) => staleImage(image));
}
const pending = /* @__PURE__ */ new Map();
export async function syncSpatialHistory(record, { library, snapshot } = {}) {
  const id = record.id, scene = record.scene;
  if (!scene || !allProposals().some((p) => editable(p) && linked(p, id))) return;
  const token = {};
  pending.set(id, token);
  try {
    library ||= await loadSpatialLibrary(scene.assetRevision);
    const proposals = allProposals().filter((p) => editable(p) && linked(p, id));
    const hasImages = proposals.some((p) => layouts(p).some((x) => linkedScene(p, x, id) && (linkedImages(x, id).length || /^L_VS_BIRD_[SB]\d+$/.test(x.f))));
    const needsImage = hasImages || proposals.some((p) => p.spacePlan?.birdseye?.historyId === id || layouts(p).some((x) => linkedScene(p, x, id) && x.ov?.spatial?.view !== "2d"));
    if (needsImage) snapshot ||= await captureSpatial(scene, library, { w: 1280, h: 820, camera: scene.camera, preview: true, pixelRatio: 1 });
    if (snapshot) snapshot = { ...snapshot, renderVersion: SPATIAL_PREVIEW_RENDER_VERSION };
    const src = hasImages ? await putImage(snapshot.image) : null;
    if (pending.get(id) !== token) return;
    for (const p of proposals) {
      if (!editable(getProposal(p.id) || p)) continue;
      update(p.id, (d) => {
        const be = d.spacePlan?.birdseye;
        if (be?.historyId === id) Object.assign(be, { title: scene.title, rooms: scene.rooms.length, products: new Set(scene.objects.filter((o) => o.assetId.startsWith("product:")).map((o) => baseAssetId(o.assetId))).size, image: snapshot?.preview || snapshot?.image || be.image, renderVersion: snapshot?.renderVersion, contentHash: scene.contentHash, at: record.updated_at || Date.now() });
        for (const x of layouts(d)) {
          if (!linkedScene(d, x, id)) continue;
          const images = linkedImages(x, id), binding = x.ov?.spatial;
          x.ov ||= { t: {}, img: {} };
          if (binding || /^L_SPATIAL_(2D|3D)$/.test(x.f) || /^L_VS_BIRD_[SB]\d+$/.test(x.f)) {
            const view = /2D$/.test(x.f) || binding?.view === "2d" ? "2d" : "3d";
            const ids = new Set(scene.rooms.map((r) => r.id));
            const roomIds = [...(binding?.roomIds || []).filter((id2) => ids.has(id2)), ...scene.rooms.map((r) => r.id).filter((id2) => !binding?.roomIds?.includes(id2))];
            const sameScene = binding?.scene?.contentHash === scene.contentHash;
            x.ov.spatial = embedSpatial(scene, library, { view, snapshot: view === "3d" ? snapshot : void 0, roomIds, legendRows: sameScene ? binding.legendRows : void 0 });
            if (!sameScene) delete x.ov.spatialFrame;
            x.source = { ...x.source, type: "spatial", contentHash: scene.contentHash, sceneVersion: scene.version };
          }
          for (const [i, image] of images) x.ov.img[i] = { ...image, src, name: "공간 조감도 · " + scene.title, renderVersion: snapshot.renderVersion };
          if (src && /^L_VS_BIRD_[SB]\d+$/.test(x.f) && !images.some(([i]) => i === "0")) {
            x.ov.img ||= {};
            x.ov.img[0] = { ...x.ov.img[0], hidden: false, src, fit: "contain", keep: true, birdseye: id, renderVersion: snapshot.renderVersion };
          }
        }
      }, { touch: false });
    }
  } finally {
    if (pending.get(id) === token) pending.delete(id);
  }
}
export async function saveLinkedSpatialScene(historyId, { scene, library, snapshot, baseScene, isCurrent = () => true }) {
  const record = await getSpatialHistory(historyId);
  if (!isCurrent()) return null;
  if (baseScene && record.scene?.contentHash !== baseScene.contentHash) throw new Error("다른 화면에서 수정되었습니다. 조감도를 다시 열어 주세요.");
  const next = { ...scene, camera: snapshot.camera };
  next.contentHash = sceneHash(next);
  const form = { ...studioFormFromScene(next), templateId: record.form?.templateId || null };
  return saveSpatialHistory(next, record.view || "3d", record, { form }, { library, snapshot });
}
export async function refreshSpatialLinks(pid) {
  const p = getProposal(pid);
  if (!p || !editable(p)) return;
  const ids = new Set([p.spacePlan?.birdseye?.historyId, ...layouts(p).flatMap((x) => [x.birdseye, x.spatialHistoryId, ...Object.values(x.ov?.img || {}).map((image) => image?.birdseye)])].filter(Boolean));
  await Promise.all([...ids].map(async (id) => {
    try {
      const record = await getSpatialHistory(id), now = getProposal(pid);
      if (!record.scene || !now) return;
      const hash = record.scene.contentHash;
      const be = now.spacePlan?.birdseye;
      if (be?.historyId === id && (be.contentHash !== hash || staleImage(be)) || layouts(now).some((x) => staleLayout(now, x, id, hash))) await syncSpatialHistory(record);
    } catch (error) {
      console.warn("저장된 조감도를 확인하지 못했어요", error);
    }
  }));
}
