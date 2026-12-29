// Layout detail popup (Storyboard) — the shared sheet popup frame (sheetview.jsx): same big sheet as everywhere else, this page's editing panel on the right.
// Left: the slide — text is edited in place, a click selects its meaning unit (card · KPI tile · row …), an image click opens alternatives right there.
// Right: nothing selected → what to reference for this sheet (product key messages · images, web sources, customer files, cases);
//        a unit selected → the evidence behind that unit (web links · attached pptx/pdf · catalog).
//        Every reference / evidence section is a Disclosure (common.jsx) — collapsed until its header is pressed.
import React, { useState, useMemo, useRef, useEffect, useId } from "react";
import { getProposal, update, putImage, persistPhotoEdit } from "../repositories/proposals.js";
import { Icon, toast } from "./common.jsx";
import { partText } from "../domain/proposals/parts.js";
import { L, P, deckOrder, isCoverSheet, layoutHtml } from "../services/catalog.js";
import { reqText, inferIndustry } from '../services/search.js';
import { ctxSummary } from "../services/ai.js";
import { readBlocks, readImageSlots, Slide } from "../domain/slides/Slide.jsx";
import { isTocPhotoLayout } from "../domain/templates/section_covers.js";
import { SheetView } from './sheetview.jsx';
import { LayoutReviewActions } from "./layout-review-indicator.jsx";
import { ImagePicker } from './imagepick.jsx';
import { useRankedLayoutImages } from "../services/layout-image-recommendations.js";
import {SpatialLayoutPicker} from './spatial-layout-picker.jsx';
import {isSpatialStoryboardLayout,selectSpatialStoryboardLayout} from '../domain/spatial/storyboard-layout.js';
import { fileToStoredImage } from "../services/images.js";
import { ContextSlide, useBirdseyeLayoutLoading } from "./context-slide.jsx";
import { verticalOf } from "../services/market-research.js";
import { BirdseyeStage } from './birdseye-live.jsx';
import { birdseyeSheetInfo, birdseyeFrame } from '../domain/spatial/birdseye-sheet.js';
import { embedSpatial } from '../domain/spatial/slide-binding.js';
import { refreshSpatialLinks, saveLinkedSpatialScene, syncSpatialHistory } from "../services/spatial-sync.js";
import { routePath } from "../services/shared-path.js";
import { flushAccountSync } from "../repositories/account-sync.js";
import { onSpatialHistorySave, saveSpatialHistory } from "../services/spatial.js";
import { birdseyeSceneKey, loadBirdseyeScene } from "../services/birdseye-sheet.js";
import { layoutBirdseyeHistory, spatialProposalOverrides } from "../domain/spatial/proposal-context.js";
import { briefRunning, contextPending, sheetShowsSample } from "../domain/slides/context-policy.js";
import { layoutEditContext, readSlotContexts, recommendLayoutImages, reviewForLayout } from "../services/layout-context.js";
import { isIconSlot } from "../services/image-identity.js";
import { LOW_IMAGE_RESOLUTION, minimumPhotoSize } from "../services/image-resolution.js";
import { inspecting } from "../api/inspect.js";
import { LayoutEditor } from './mytpl.jsx';

/* =========================================================
   Layout detail
   ========================================================= */
export function LayoutDetail({ p, partId, uid: luid, onClose, onSheetSelect, pageNo, active = true, renderSheet }) {
  const part = p.parts.find((s) => s.id === partId);
  const x = part && part.layouts.find((y) => y.uid === luid);
  useEffect(() => { if (!x) onClose(); }, [!!x]);
  if (!x || !L[x.f]) return null;
  return <DetailBody p={p} part={part} x={x} l={L[x.f]} onClose={onClose} onSheetSelect={onSheetSelect} pageNo={pageNo} active={active} renderSheet={renderSheet} />;
}
export function ReadOnlyLayoutDetail({ p, sheet, pageNo, omittedSlots, ...view }) {
  const ov = useMemo(() => spatialProposalOverrides(p, sheet, P), [p, sheet]);
  const historyId = layoutBirdseyeHistory(p, sheet);
  return <SheetView {...view} bodyClass="detail ed-sheet" zoomKey={sheet.uid} stageTop={view.stageActions && <div className="ed-review-actions">{view.stageActions}</div>} stageActions={null} stage={(width) => <BirdseyeStage key={sheet.uid} f={sheet.f} ov={ov} width={width} historyId={historyId}>
    {(values) => <Slide f={sheet.f} ov={values} width={width} pageNo={pageNo} omittedSlots={omittedSlots} />}
  </BirdseyeStage>} />;
}

/** 인물 고르기가 어울리는 연출부터 보이게 — 이 제안서의 업종 · 그 장의 글(mi_people.js rankMiPeople). 인물 칸은 사진 후보 창을 거치지 않고 바로 인물 고르기를 연다 */
const personPlace = (p, x, i) => ({ vertical: verticalOf(p)?.id || p.layoutPlan?.vertical || p.spacePlan?.vertical?.id || '', ind: p.ind || '', seed: [p.customer, p.title].filter(Boolean).join(' '), f: x.f, i,
  t: Object.fromEntries(readBlocks(x.f, x.ov, true).map((b) => [b.i, b.s])) });
function DetailImagePicker({ proposal, part, sheet, reference, ...props }) {
  const ranked = useRankedLayoutImages(proposal, part, sheet, reference);
  return <ImagePicker {...props} ranked={reference ? ranked : void 0} />;
}

function DetailBody({ p, part, x, l, onClose, onSheetSelect, pageNo, active, renderSheet }) {
  const birdModeTipId = useId();
  const [sheetUid, setSheetUid] = useState(x.uid);
  const [spatialPick,setSpatialPick]=useState(false);
  const [openingStudio, setOpeningStudio] = useState(false);
  if (sheetUid !== x.uid) {
    setSheetUid(x.uid);
    setSpatialPick(false);
  }
  const mut = (fn) => update(p.id, (d) => { const s = d.parts.find((q) => q.id === part.id); const y = s && s.layouts.find((q) => q.uid === x.uid); if (y) { y.ov = y.ov || { t: {}, img: {} }; y.ov.t = y.ov.t || {}; y.ov.img = y.ov.img || {}; y.ev = y.ev || {}; fn(y, s, d); } });
  const slots = useMemo(() => readImageSlots(x.f, x.ov), [x.f, x.ov]);
  const assignment = useMemo(() => layoutEditContext(p, part, x, slots), [p, part, x, slots]);
  const spatialEligible=useMemo(()=>isSpatialStoryboardLayout(l,layoutHtml(x.f)),[l,x.f]);
  const models = p.ctx.products.map((id) => P[id]?.model.toUpperCase()).filter(Boolean);
  const setImg = (i, v, ev) => {
    const saved = mut((y) => {
      const by = ev?.by || "user";
      const recommendations = y.ov.img[i]?.recommendations;
      if (v) y.ov.img[i] = { ...Array.isArray(recommendations) ? { recommendations } : {}, ...v, selectedBy: by === "user" ? by : v.selectedBy };
      else if (isTocPhotoLayout(y.f)) {
        y.ov.img[i] = { hidden: true, intentional: true, selectedBy: by };
      } else delete y.ov.img[i];
      y.ev["i" + i] = { by, at: Date.now(), src: ev ? [ev] : [], ...!v ? { cleared: true } : {} };
      if (y.composition?.img?.[i] && by === "user") {
        const { kind, space, product, solution, type, types } = y.composition.img[i];
        y.composition.img[i] = { kind, space, product, solution, type, types, why: v ? "user_selected" : "user_cleared" };
      }
      if (y.status === "empty") y.status = "partial";
    });
    if (saved) persistPhotoEdit(p.id, part.id, x.uid, i);
  };
  const uploadTo = async (i, file) => {
    const slot = slots.find((slot2) => slot2.i === i);
 const r = await fileToStoredImage(file, slot);
    if (!r) {
      toast(minimumPhotoSize(slot) && file?.type.startsWith("image/") ? LOW_IMAGE_RESOLUTION : "이미지 파일만 넣을 수 있어요", "warn");
      return false;
    }
    setImg(i, { ...r, fit: "cover" }, { k: "upload", title: r.name || file.name, sub: "직접 올린 이미지 · 이 브라우저에 보관", by: "user" });
    toast("이미지를 넣었어요");
    return true;
};
  const openSpatialPicker = () => {
    if (!spatialEligible) return;
    void withBirdseyeSaved(() => {
      setSpatialPick(true);
    });
};
  // 조감도 시트: 좌우 ↔ 가운데 형태 · 3D로 돌리고 옮긴 조감도를 이 시트의 사본으로 저장 (원본 조감도 히스토리는 그대로)
  const bird = useMemo(() => birdseyeSheetInfo(x.f), [x.f]);
  const generatingBirdseye = useBirdseyeLayoutLoading(p, x);
  const birdOv = useMemo(() => spatialProposalOverrides(p, x, P), [p, x]);
  const canPickSpatialLayout = spatialEligible && bird?.kind !== "vstd";
  const birdLive = useRef(null);
  const leavingBirdseye = useRef(false);
  const withBirdseyeSaved = async (leave) => {
    if (leavingBirdseye.current) return;
    leavingBirdseye.current = true;
    try {
      if (await birdLive.current?.flush() !== false) await leave();
    } finally {
      leavingBirdseye.current = false;
    }
  };
  const closeBirdseye = () => {
    void withBirdseyeSaved(onClose);
  };
  const birdHistory = layoutBirdseyeHistory(p, x);
  const manualBirdImage = x.ov?.img?.[0]?.selectedBy === "user" || x.ev?.i0?.by === "user";
  const canOpenStudio = !/^L_MY_/.test(x.f) && !manualBirdImage && (birdHistory || x.ov?.spatial?.scene || birdseyeSceneKey(birdOv)?.startsWith("standard:"));
  useEffect(() => {
    if (!active || !birdHistory) return;
    const refresh = () => {
      void refreshSpatialLinks(p.id);
    };
    const unsubscribe = onSpatialHistorySave((id) => {
      if (id === birdHistory) refresh();
    });
    window.addEventListener("focus", refresh);
    return () => {
      unsubscribe();
      window.removeEventListener("focus", refresh);
    };
  }, [active, birdHistory, p.id]);
  const studioHistory = async () => {
    const currentSheet = () => getProposal(p.id)?.parts.find((s) => s.id === part.id)?.layouts.find((y) => y.uid === x.uid);
    const current = currentSheet();
    if (!current || current.f !== x.f) throw new Error("레이아웃이 바뀌었어요. 다시 열어 주세요.");
    const historyId = layoutBirdseyeHistory(getProposal(p.id) || p, current);
    if (historyId) return historyId;
    const binding = current.ov?.spatial;
    const scene = binding?.scene || (await loadBirdseyeScene(current.ov))?.scene;
    if (!scene) throw new Error("조감도 장면을 찾지 못했어요.");
    const record = await saveSpatialHistory(scene, binding?.view || "3d");
    if (currentSheet() !== current) throw new Error("레이아웃의 조감도가 바뀌었어요. 다시 열어 주세요.");
    if (!mut((y) => {
      y.spatialHistoryId = record.id;
    })) throw new Error("이 제안서를 수정할 수 없어요.");
    if (!binding) await syncSpatialHistory(record);
    return record.id;
  };
  const openStudio = async (editor) => {
    const studioWindow = window.open("about:blank", "_blank", "popup");
    if (!studioWindow) {
      toast("브라우저에서 조감도 스튜디오 창 열기를 차단했어요.", "warn");
      return;
    }
    studioWindow.opener = null;
    setOpeningStudio(true);
    let opened = false;
    try {
      await editor.confirmLeave(() => withBirdseyeSaved(async () => {
        if (studioWindow.closed) return;
        const historyId = await studioHistory();
        await flushAccountSync("proposals");
        if (studioWindow.closed) return;
        studioWindow.location.replace(new URL(routePath({ name: "spatial", id: historyId }), window.location.origin).href);
        opened = true;
      }));
    } catch (error) {
      toast(error.message, "warn");
    } finally {
      if (!opened && !studioWindow.closed) studioWindow.close();
      setOpeningStudio(false);
    }
  };
  const birdCenter = x.ov?.spatialMode === 'center';
  const commitBirdseye = async ({ scene, library, snapshot, roomIds, baseScene, isCurrent = () => true }) => {
    try {
      if (!isCurrent()) return;
      if (scene.building) {
        const src2 = await putImage(snapshot.image);
        if (!isCurrent()) return;
        const { width, height, rooms } = snapshot.anchors;
        mut((y) => {
          y.ov.spatialBuilding = { ...scene.building, camera: snapshot.camera };
          y.ov.spatialFrame = { width, height, points: roomIds.map((id) => rooms[id] || { x: 0, y: 0, visible: false }) };
          y.ov.img[0] = { ...y.ov.img[0], src: src2, fit: "contain", keep: true, selectedBy: "user" };
        });
        return;
      }
      if (birdHistory) return await saveLinkedSpatialScene(birdHistory, { scene, library, snapshot, baseScene, isCurrent });
      const src = bird.kind === "vstd" ? await putImage(snapshot.image) : null;
      if (!isCurrent()) return;
      mut((y) => {
        y.ov.spatial = embedSpatial(scene, library, { view: "3d", snapshot, roomIds: roomIds || y.ov.spatial?.roomIds });
        if (src) y.ov.img[0] = { ...y.ov.img[0] || {}, src, fit: "contain", keep: true };
        if (y.status === "empty") y.status = "partial";
      });
    } catch (e) {
      console.error(e);
      toast("조감도를 시트에 저장하지 못했어요: " + (e?.message || e), "warn");
      throw e;
    }
};
  // 가운데 형태에서 끌어 옮긴 버블 자리 (null = 처음 자리로)
  const placeBubbles = (next) => mut((y) => {
    y.ov.spatialBubbles = next;
  });
  const toggleBirdseye = () => {
    mut((y) => { if (y.ov.spatialMode === 'center') delete y.ov.spatialMode; else y.ov.spatialMode = 'center'; });
    if (!birdCenter && !birdseyeFrame(bird, birdOv)) birdLive.current?.commit();
};
  const birdModeLabel = birdCenter ? "좌우 배치로 바꾸기" : "중앙 조감도로 바꾸기";
  const selectSpatial = (meta) => {
    const changed=mut(y=>Object.assign(y,selectSpatialStoryboardLayout(y,L[y.f],meta,layoutHtml(y.f))));
    if(!changed)throw new Error('이 제안서를 수정할 수 없어요.');
    setSpatialPick(false);
toast('조감도 레이아웃을 적용했어요');
};
  const saveLayout = ({ html, images, edits }) => {
    let applied = false;
    if (!mut((y) => {
      if (y.f !== x.f) throw new Error("레이아웃이 바뀌었어요. 다시 열어 주세요.");
      y.ov.editedLayout = { html, images };
      for (const { key, changed, present } of edits) {
        const i = key.slice(1);
        if (key.startsWith("t")) {
          delete y.ov.t[i];
          if (present && (bird || l.my?.spatialLayout)) y.ov.t[i] = changed.text;
        } else if (key.startsWith("i")) {
          delete y.ov.img[i];
          if (y.composition?.img?.[i]) {
            const { kind, space, product, solution, type, types, case: caseId, part: part2 } = y.composition.img[i];
            if (present) y.composition.img[i] = { kind, space, product, solution, type, types, case: caseId, part: part2, why: "user_selected" };
            else delete y.composition.img[i];
          }
        } else if (y.ov.logo) delete y.ov.logo[i];
        if (present) y.ev[key] = { by: "user", at: Date.now(), src: [], edited: true };
        else delete y.ev[key];
      }
      if (y.ov.bg) y.ov.bg.embedded = true;
      if (y.status === "empty") y.status = "partial";
      applied = true;
    }) || !applied) throw new Error("이 제안서를 수정할 수 없어요.");
  };

  const flat = deckOrder(p);
  const at = flat.findIndex(({ x: sheet }) => sheet.uid === x.uid);
  const go = (index) => {
    if (flat[index] && onSheetSelect) void withBirdseyeSaved(() => onSheetSelect(flat[index].x.uid));
};
  const generationFor = (slot, anchor) => {
    if (!slot || inspecting() || p._share && (!p._share.isOwner || !p._share.canEdit)) return null;
    if (isIconSlot(slot.kind)) return null;
    if (spatialEligible || ["plan", "aerial", "person"].includes(slot.kind) || x.composition?.img?.[slot.i]?.type === "SPATIAL_PLAN") return null;
    const spaceProduct = /^L_VS_SPACE(?:_P[2-8]|_[1-4])?$/.test(x.f);
    if (spaceProduct && slot.kind !== "space") return null;
    const chapterPhoto = /^L_(?:VS_DIV_|TOC_INDEX)/.test(x.f) && ["space", "photo", "scene"].includes(slot.kind);
    return { editablePrompt: !spaceProduct && !chapterPhoto, scope: { proposal: p.id, part: part.id, layout_uid: x.uid, layout: x.f, slot: slot.i }, context: () => {
      const layout = readSlotContexts(x.f, x.ov);
      const nearby = layout.slots.find((row) => row.i === slot.i);
      const meta = x.composition?.img?.[slot.i];
      const space = p.spacePlan?.spaces?.find((row) => row.id === (meta?.space || x.composition?.bind?.space));
      const cover = isCoverSheet(x.f) || l.name?.startsWith("표지");
      const localText = nearby?.near?.join(" · ") || slot.itemText;
      const singleSpace = x.f === "L_VS_SPACE" || x.f.startsWith("L_VS_SPACE_P");
      const spaceTitle = singleSpace && layout.title !== "공간 이름" ? layout.title : "";
      const subject = cover ? layout.title || p.title || part.name : spaceTitle || space?.name || (slot.kind === "space" ? localText || layout.title : slot.hint) || part.name || slot.hint;
      const context = cover ? [part.goal, localText, reqText(p)] : [localText, part.goal || layout.title];
      return { width: Math.min(4096, slot.w || nearby?.box?.w || anchor?.offsetWidth || 4), height: Math.min(4096, slot.h || nearby?.box?.h || anchor?.offsetHeight || 3), kind: slot.kind.slice(0, 32), part_type: (cover ? "cover" : part.type || "").slice(0, 32), role: (meta?.kind || "").slice(0, 32), industry: p.ind || "", vertical: p.spacePlan?.vertical?.id || "", subject: (subject || "").slice(0, 150), brief: spaceProduct ? "" : [...new Set(context.filter(Boolean))].join(" · ").slice(0, 440) };
    } };
  };
  const adapting = contextPending(x);
  const spatialLoading = generatingBirdseye || !!bird && (adapting || briefRunning(x));
  const review = reviewForLayout(x, p.layoutPlan, part.id);
  const renderDetail = (editor) => <SheetView onClose={editor.close} index={at} total={flat.length} onNav={(n) => editor.confirmLeave(() => go(n))} active={active && !editor.improving} mountStage renderSheet={renderSheet && ((sheet) => renderSheet({ ...sheet, withBirdseyeSaved: (next) => editor.confirmLeave(() => withBirdseyeSaved(next)) }))} title={<span style={{ display: "flex", alignItems: "baseline", gap: "var(--space-8px)", flexWrap: "wrap" }}>{l.name}</span>} sub={<>{isCoverSheet(x.f) ? "표지" : part.name} · <span className="num">{pageNo}</span>쪽</>} bodyClass="detail ed-sheet" stageClass="detail-left" zoomKey={x.uid} sample={sheetShowsSample(x)} onStageMouseDown={(e) => {
    if (!e.target.closest(".slide,.ed-box,.sv-stage-toolbar,.ed-sheet-floating,.ed-palette-popup,.birdseye-stage")) editor.clearSelection();
  }} stageTop={active && (review.missing.length || review.suggestions.length) ? <div className="ed-review-actions"><LayoutReviewActions key={x.uid} {...review} /></div> : null} stageActions={<div className="ed-sheet-actions">
      {canPickSpatialLayout && <button type="button" className="btn detail-spatial-pick" disabled={adapting || editor.busy} onClick={() => editor.confirmLeave(openSpatialPicker)}>조감도 레이아웃 선택</button>}
      {editor.menu}
      {editor.actions}
    </div>} stageBottom={<div className="ed-sheet-floating">{editor.agent}</div>} stage={(w) => <BirdseyeStage key={x.uid} f={x.f} ov={birdOv} width={w} spatialLayout={manualBirdImage ? null : l.my?.spatialLayout} editingSheet={editor.showCanvas} editable={!adapting && !spatialLoading && !editor.showCanvas && !editor.improving} historyId={birdHistory} onCommit={commitBirdseye} onBubbles={placeBubbles} liveRef={birdLive} studioControl={canOpenStudio && <button type="button" className="btn birdseye-studio-edit" aria-label="조감도 스튜디오" title="조감도 스튜디오" disabled={adapting || editor.busy || openingStudio} onClick={() => void openStudio(editor)}>
        <Icon name="cube" size={16} />
        <span>조감도 스튜디오</span>
      </button>} modeControl={bird && <>
        <button type="button" className="btn birdseye-mode-toggle" aria-label={birdModeLabel} aria-pressed={birdCenter} aria-describedby={birdModeTipId} disabled={editor.busy} onClick={() => editor.confirmLeave(toggleBirdseye)}>
          <Icon name="swap" size={15} />
          <span>{birdModeLabel}</span>
        </button>
        <span className="birdseye-mode-tip" id={birdModeTipId} role="tooltip">조감도와 공간 설명을 중앙·좌우 배치로 전환합니다. 이 버튼은 PPT 시트에 포함되지 않습니다.</span>
      </>}>
      {(o) => editor.canvas(w, <ContextSlide p={p} x={o === birdOv ? x : { ...x, ov: o }} pageNo={pageNo} width={w} focusSlots={!adapting && !spatialLoading} omittedSlots={review.omittedSlots} onImageDrop={!adapting && !spatialLoading ? uploadTo : void 0} />, true, false, !!bird || spatialEligible)}
    </BirdseyeStage>}>
    {editor.overlays}
    {spatialPick && canPickSpatialLayout && <SpatialLayoutPicker target={l} html={layoutHtml(x.f)} industry={p.ind || l.ind || inferIndustry(reqText(p))} products={p.ctx.products} view={x.ov?.spatial?.view || l.my?.spatialLayout?.view || (/^L_SPATIAL_(2D|3D)$/.exec(x.f)?.[1] || "").toLowerCase()} onPick={selectSpatial} onClose={() => setSpatialPick(false)} />}
  </SheetView>;
  return <LayoutEditor identity={x.uid} f={x.f} pageNo={pageNo} ov={birdOv} active={active && !spatialPick} disabled={adapting || spatialLoading || !active} findAgentImages={(node, query, signal) => {
    const slot = slots.find((slot2) => String(slot2.i) === node.slot);
    return slot ? recommendLayoutImages(p, part, x, { ...slot, agentQuery: query, agentNear: node.near, agentContext: assignment }, signal) : Promise.resolve([]);
  }} autoSave requireAccount omittedSlots={review.omittedSlots} prepare={() => birdLive.current?.flush()} onClose={closeBirdseye} onSaveLayout={saveLayout} renderEditor={renderDetail} renderImagePicker={(props, anchor) => {
    const savedSlot = slots.find((slot) => slot.i === props.slot.i);
    const reference = savedSlot ? { ...savedSlot, w: props.slot.w || savedSlot.w, h: props.slot.h || savedSlot.h } : props.anchor ? props.slot : void 0;
    return <DetailImagePicker {...props} proposal={p} part={part} sheet={x} reference={reference} models={models} context={p.ctx} contextText={reqText(p)} place={reference ? personPlace(p, x, reference.i) : void 0} generation={generationFor(reference, anchor)} />;
  }} context={{ assignment, industry: p.ind || inferIndustry(reqText(p)), partType: part.type, partName: part.name, requirements: reqText(p), proposal: ctxSummary(p, "layout"), sheet: partText(part), products: p.ctx.products, solutions: p.ctx.solutions, cases: p.ctx.cases }} />;
}
