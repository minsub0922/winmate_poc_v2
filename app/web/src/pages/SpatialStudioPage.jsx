import { browserStorage } from '../repositories/browser.js';
import { FeedbackPopup, StatusSlot } from "../components/feedback-popup.jsx";
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { confirmDelete, Icon,Modal,toast } from '../components/common.jsx';
import { SpatialView } from '../components/spatial-view.jsx';
import { SpatialPrompt } from '../components/spatial-prompt.jsx';
import { BirdseyeHome } from '../components/birdseye-home.jsx';
import { SpatialAttachedPersonDetails, SpatialObjectDetails } from "../components/spatial-object-details.jsx";
import { SpatialObjectDrawer } from '../components/spatial-object-drawer.jsx';
import { spatialAssetsDiffer, upgradeSpatialAssets } from '../domain/spatial/asset-upgrade.js';
import { applySpatialEdit,mergeSpatialEditForm } from '../domain/spatial/edit.js';
import { directionBasis, copyObject, rotateObject, nudgeObject, moveDraggedObject, detachSpatialPerson } from "../domain/spatial/object-ops.js";
import { findAttachedPerson } from "../domain/spatial/people-placement-geometry.js";
import { interpretSmallMove, plannedRoomIds, promptRoomIds, revisesSpatialPlacement, spatialVectorDirection } from "../domain/spatial/command-interpret.js";
import { getBootstrap } from '../api/bootstrap.js';
import { useWorkContext } from '../services/customer-voice-context.js';
import { spatialAssetLabel } from '../domain/spatial/catalog.js';
import { emptyStudioForm,studioFormFromScene,studioFormKey,validateStudioForm } from '../domain/spatial/studio-form.js';
import { validateScene,moveObject,sceneHash,focusScene,NATURAL_LAYOUT_VERSION } from '../domain/spatial/scene.js';
import { validSpatialLayout } from '../domain/spatial/layout.js';
import { SPACE_TYPES } from '../domain/spatial/studio-form.js';
import { SpatialRoomMenu } from "../components/spatial-room-menu.jsx";
import { loadSpatialLibrary, getSpatialHistory, saveSpatialForm, saveSpatialHistory, commandSpatial, computeSpatial, computeSpatialRoom } from "../services/spatial.js";
import '../styles/spatial.css';
import { SpatialPointerMode } from "../components/spatial-pointer-mode.jsx";
import '../styles/birdseye-studio.css';

const inputKey=(form,view)=>JSON.stringify([form,view]);
const popupSaves = /* @__PURE__ */ new Map();
function writeBackup(key, revision, draft) {
  try {
    const value = JSON.stringify({ baseRevision: revision, ...draft });
    browserStorage.setItem(key, value);
    return value;
  } catch {
    return null;
  }
}
function saveStudioForm(form, view, record, generatedKey) {
  const title = form.title.trim() || record.scene?.title;
  if (record.scene && title !== record.scene.title) {
    const next = { ...record.scene, title };
    next.contentHash = sceneHash(next);
    return saveSpatialHistory(next, view, record, { form });
  }
  return saveSpatialForm(form, view, record, { sceneFormKey: generatedKey });
}
const labels=true;
// 오른쪽 오브젝트 목록의 열 수(1~3) — 이 브라우저에만 저장한다(계정 동기화 대상 아님).
const PANEL_COLUMNS_KEY = "winmate.v3.spatial-studio.object-columns";
const PANEL_WIDTHS = [176, 334, 492];
const PANEL_MAX_VIEWPORT_PERCENT = 52;
const readPanelColumns = () => {
  try {
    const n = Number(window.localStorage.getItem(PANEL_COLUMNS_KEY));
    return n === 2 || n === 3 ? n : 1;
  } catch {
    return 1;
  }
};
const savePanelColumns=n=>{try{window.localStorage.setItem(PANEL_COLUMNS_KEY,String(n));}catch{/* 저장소를 못 쓰면 이번 화면에서만 유지 */}};


// popup: { onClose } — 팝업으로 열렸을 때(Storyboard 매칭 카드의 3D 조감도 · components/spatial-studio-popup.jsx): '뒤로 가기' 대신 '닫기' — 저장 대기 중인 변경을 저장하고 닫는다
export function SpatialPage({ id, go, popup = null, managed = null }) {
  const assetLibraries=useRef(new Map());
  const account=getBootstrap().user?.username||'local-dev',backupPrefix='winmate.v2.spatial-document.'+account+'.';
  const [baseLibrary,setBaseLibrary]=useState(null),[library,setLibrary]=useState(null),[record,setRecord]=useState(null),[form,setForm]=useState(emptyStudioForm),[scene,setScene]=useState(null);
  const [loading,setLoading]=useState(!!id),[busy,setBusy]=useState(''),[autosaving,setAutosaving]=useState(false),[error,setError]=useState(''),[sceneDirty,setSceneDirty]=useState(false),[generatedKey,setGeneratedKey]=useState(null);
  const [view,setView]=useState('3d'),[focus,setFocus]=useState(''),[selected,setSelected]=useState(null),[generation,setGeneration]=useState(0),[undo,setUndo]=useState([]),[redo,setRedo]=useState([]),[notice,setNotice]=useState('');
  const [highlighted,setHighlighted]=useState([]);
  const [commandReply, setCommandReply] = useState(null), [commandRooms, setCommandRooms] = useState([]);
  const [confirmSave,setConfirmSave]=useState(false);
  const [panel,setPanel]=useState(null);
  const [addingRoom,setAddingRoom]=useState('');
  const [pointerMode, setPointerMode] = useState("rotate"), [roomMenu, setRoomMenu] = useState(null), [busyRoom, setBusyRoom] = useState(null), [addMenu, setAddMenu] = useState(false), [panelColumns, setPanelColumns] = useState(readPanelColumns);
  const [interactive3d, setInteractive3d] = useState(false);
  const [cameraChange, setCameraChange] = useState(0);
  const closing = useRef(false), selectionSave = useRef(null);
  const recentCommand = useRef(null);
  const panelDrag = useRef(null), objectPanelId = useId(), assetUpdateTipId = useId();
  const edited=useRef(false); // 이 화면에서 장면을 바꿨는가 — 바꾼 뒤에만 자동 저장한다
  const root=useRef(null),viewer=useRef(null),recordRef=useRef(null),queue=useRef(Promise.resolve()),saveTimer=useRef(null),savedInput=useRef(''),activeId=useRef(id),mounted=useRef(true),planner=useRef(null),promptInput=useRef(null),latestScene=useRef(null);
  activeId.current=id;
latestScene.current=scene;
  useWorkContext('spatial',()=>({id,status:busy||record?.status||'browsing',state:{record,form,scene,view,focus,selected,highlighted,sceneDirty,autosaving,generatedKey,panel,error,camera:viewer.current?.cameraState?.()}}));
  const refreshHistory=()=>{}; // 히스토리 목록은 통합 조감도 목록(components/birdseye-home.jsx)이 읽는다
  useEffect(()=>{
    mounted.current=true;
    loadSpatialLibrary().then(lib=>{if(mounted.current){setBaseLibrary(lib);setLibrary(lib);}}).catch(e=>{if(mounted.current)setError(e.message);});
    return()=>{mounted.current=false;clearTimeout(saveTimer.current);planner.current?.abort();};
  },[]);
  useEffect(() => {
    if (commandReply?.kind !== "info") return;
    const timer = setTimeout(() => setCommandReply((current2) => current2 === commandReply ? null : current2), 4500);
    return () => clearTimeout(timer);
  }, [commandReply]);

  const install = async (document2, lib, local = null, active = () => true) => {
      let next = local?.scene ?? document2.scene, inputs = local?.form || document2.form || (next ? studioFormFromScene(next) : emptyStudioForm()), mode = local?.view || document2.view || "3d", changed = false, message = "", built = false;
    if (next) inputs = { ...studioFormFromScene(next), title: typeof inputs.title === "string" ? inputs.title : next.title, templateId: inputs.templateId || null };
    else if (inputs.rooms?.length) {
      if (validateStudioForm(inputs, lib, { complete: true }).length) {
        inputs = { ...inputs, rooms: [] };
        message = "예전에 입력해 둔 공간 정보로는 조감도를 만들 수 없어 빈 스튜디오로 열었어요. 입력창에서 공간을 새로 추가해 주세요.";
      } else {
        next = (await computeSpatial({ kind: "form", form: inputs, documentId: document2.id }, lib)).scene;
        built = true;
        message = "예전에 입력해 둔 공간으로 조감도를 만들었어요.";
      }
    }
    const original=next;
    const baseline = next ? { ...studioFormFromScene(next), ...document2.form?.templateId ? { templateId: document2.form.templateId } : {} } : null;
    if(next?.presentation?.layout&&!validSpatialLayout(next.presentation.layout))throw new Error('저장된 레이아웃 데이터가 올바르지 않습니다.');
    if(next&&(next.layoutPolicy?.version||0)<NATURAL_LAYOUT_VERSION){try{const fixed=await computeSpatial({kind:'repair',scene:next},lib);next=fixed.scene;changed=!!fixed.report.corrected;if(changed)message=`기존 장면의 가구 ${fixed.report.corrected}개 방향·간격을 정리했어요. 실행 취소로 이전 배치를 볼 수 있어요.`;}catch{message='기존 장면의 가구 방향·간격을 확인해 주세요.';}}
    if(!active())return;
    recordRef.current = document2;
    setRecord(document2);
setLibrary(lib);
setForm(inputs);
setScene(next||null);
setView(mode);
setFocus('');
setSelected(null);
setUndo(changed?[{scene:original,form:inputs}]:[]);
setRedo([]);
setNotice(message);
setSceneDirty(changed||built||!!local?.sceneDirty);
    setGeneratedKey(next?.formKey || document2.generatedFormKey || (baseline ? studioFormKey(baseline) : null));
setGeneration(n=>n+1);
setPanel(null);
    savedInput.current = inputKey(next && !built && !local ? inputs : document2.form || (document2.scene ? studioFormFromScene(document2.scene) : emptyStudioForm()), document2.view || "3d");
    edited.current = !!local?.sceneDirty;
};
  useEffect(() => {
    if (!baseLibrary) return;
    clearTimeout(saveTimer.current);
    planner.current?.abort();
    setCommandReply(null);
    setCommandRooms([]);
    let active = true;
    if (!id) {
      recordRef.current = null;
      setRecord(null);
      setScene(null);
      setForm(emptyStudioForm());
      setLibrary(baseLibrary);
      setLoading(false);
      setPanel(null);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    const documentRequest = managed ? managed.load(id) : Promise.resolve(popupSaves.get(backupPrefix + id)).then(() => active ? getSpatialHistory(id) : null);
    documentRequest.then(async (document2) => {
      if (!active) return;
      let backup;
      if (!managed) try {
        const value = JSON.parse(browserStorage.getItem(backupPrefix + id) || "null");
        if (value?.pending && value.baseRevision === document2.revision) backup = value;
      } catch {
      }
      const desired = backup?.scene || document2.scene, revision = desired?.assetRevision;
      const lib = revision && revision !== baseLibrary.sourceHash ? await loadSpatialLibrary(revision) : baseLibrary;
      if (backup?.scene && validateScene(backup.scene, lib).errors.length || backup?.form && validateStudioForm(backup.form, lib).length) backup = null;
      if (active) {
        await install(document2, lib, backup, () => active);
        if (active) root.current?.scrollTo({ top: 0 });
      }
    }).catch((e) => {
      if (active) setError(e.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      clearTimeout(saveTimer.current);
    };
  }, [id, baseLibrary, managed]);

  const enqueue = (operation, target = id) => {
      const task = queue.current.catch(() => {
    }).then(async () => {
      const latest = recordRef.current;
      if (!latest || latest.id !== target) return null;
      const result = await operation(latest);
      if (result && recordRef.current?.id === target) {
        recordRef.current = result;
        if (mounted.current && activeId.current === target) setRecord(result);
      }
      return result;
    });
queue.current=task.catch(()=>{});
return task;
};
  const persistForm = async (inputs = form, mode = view) => {
    if(!recordRef.current||inputKey(inputs,mode)===savedInput.current)return;
    const key=inputKey(inputs,mode);
setAutosaving(true);
    try {
      const result = await enqueue((r) => saveStudioForm(inputs, mode, r, generatedKey));
      if (result) savedInput.current = key;
    } finally {
      if (mounted.current) setAutosaving(false);
    }
};
  useEffect(()=>{
    if(managed||!id||loading||!record||record.id!==id)return;
    clearTimeout(saveTimer.current);if(inputKey(form,view)===savedInput.current)return;
    saveTimer.current=setTimeout(()=>{void persistForm(form,view).catch(e=>{if(activeId.current===id)setError(e.message);});},700);
    return()=>clearTimeout(saveTimer.current);
  },[form,view,id,loading]);
  useEffect(() => {
    if (managed || !id || loading || record?.id !== id || popup && closing.current) return;
    writeBackup(backupPrefix + id, record.revision, { form, scene, view, sceneDirty, pending: sceneDirty || inputKey(form, view) !== savedInput.current });
  }, [id, loading, record, form, scene, view, sceneDirty]);

  const visibleFocus = focus && (commandRooms.some((id2) => id2 !== focus) || highlighted.some((id2) => scene?.objects.some((o) => o.id === id2 && o.roomId !== focus))) ? "" : focus;
  const current=useMemo(()=>scene&&visibleFocus?focusScene(scene,visibleFocus):scene,[scene,visibleFocus]);
  const assets=useMemo(()=>Object.fromEntries((library?.assets||[]).map(a=>[a.id,a])),[library]);
  const activeObject=scene?.objects.find(o=>o.id===selected);
  const activePerson = scene && !activeObject ? findAttachedPerson(scene, selected) : null;
  const placementRoomId=form.rooms.some(r=>r.id===addingRoom)?addingRoom:form.rooms.some(r=>r.id===focus)?focus:form.rooms[0]?.id||'';
  const canSelectObjects=!!id&&record?.id===id&&!loading;
  const selectInView=value=>{setRoomMenu(null);setSelected(value);};

  const persistScene = async (next, inputs = form) => {
    const source = latestScene.current, camera = JSON.stringify(viewer.current?.cameraState());
    const result=await enqueue(r=>saveSpatialHistory(next,view,r,{form:inputs}));
    if (result) {
      savedInput.current = inputKey(inputs, view);
      if (mounted.current && latestScene.current === source && JSON.stringify(viewer.current?.cameraState()) === camera) setSceneDirty(false);
      void refreshHistory();
    }
return result;
};
  const savedScene=()=>{if(!scene)return null;const camera=!focus?viewer.current?.cameraState():null,title=form.title.trim()||scene.title;const next={...scene,...(camera?{camera}:{}),presentation:{...scene.presentation,focusRoomId:focus,...(scene.presentation?.layout?{layout:{...scene.presentation.layout,title}}:{})},title};next.contentHash=sceneHash(next);return next;};
  const templateDirty=!!managed&&record?.id===id&&(sceneDirty||form.title.trim()!==record.scene.title);
  useEffect(()=>{managed?.dirty(id,templateDirty);},[managed,id,templateDirty]);
  const publishTemplate=async()=>{
    setConfirmSave(false);setBusy('조감도를 저장하는 중');setError('');
    try{
      const next={...savedScene(),templateId:id};next.contentHash=sceneHash(next);
      const result=await managed.save(id,next,record.revision);
      recordRef.current=result;setRecord(result);setScene(result.scene);setForm({...form,title:result.scene.title});
      setSceneDirty(false);setNotice('조감도를 저장했어요.');
    }catch(e){setError(e.message);}finally{setBusy('');}
  };
  const backToList = async () => {
    if (busy || closing.current) return;
    closing.current = true;
clearTimeout(saveTimer.current);
    try {
      await queue.current;
      if (sceneDirty && scene) await persistScene(savedScene());
      else await persistForm();
      go({ name: "spatial" });
    } catch (e) {
      setError(e.message);
    } finally {
      closing.current = false;
    }
};
  const closePopup = () => {
    if (closing.current) return;
    closing.current = true;
    clearTimeout(saveTimer.current);
    const record2 = recordRef.current;
    if (record2?.id === id && !loading) {
      const selection = selectionSave.current;
      const inputs = selection?.form || form;
      const next = selection ? selection.scene : sceneDirty ? savedScene() : null;
      const key = backupPrefix + id, desiredInput = inputKey(inputs, view);
      const draft = { form: inputs, scene: selection ? next : next || scene, view, sceneDirty: !!next, pending: true };
      let backup = selection || next || desiredInput !== savedInput.current ? writeBackup(key, record2.revision, draft) : null;
      const task = enqueue(async (latest) => {
        const selected2 = selection && await selection.task.catch(() => null);
        if (selected2?.revision === latest.revision && latest.view === view) return latest;
        if (!selection && desiredInput === savedInput.current && (!next || next.contentHash === latest.scene?.contentHash)) return latest;
        backup = writeBackup(key, latest.revision, draft);
        return next ? saveSpatialHistory(next, view, latest, { form: inputs }) : saveStudioForm(inputs, view, latest, generatedKey);
      }).then((saved) => {
        if (saved && backup) try {
          if (browserStorage.getItem(key) === backup) browserStorage.removeItem(key);
        } catch {
        }
      }).catch((error2) => toast(error2.message, "error")).finally(() => {
        if (popupSaves.get(key) === task) popupSaves.delete(key);
      });
      popupSaves.set(key, task);
    }
    popup.onClose();
  };
  const popupKeyDown = (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing) return;
    if ([...document.querySelectorAll(".mback")].at(-1) !== root.current?.closest(".mback")) return;
    event.preventDefault();
    event.stopPropagation();
    closePopup();
  };
  if(library)assetLibraries.current.set(library.sourceHash,library);
  if(baseLibrary)assetLibraries.current.set(baseLibrary.sourceHash,baseLibrary);
  const commitScene=next=>{
    const restoredLibrary=assetLibraries.current.get(next.assetRevision);if(restoredLibrary)setLibrary(restoredLibrary);
    if(scene){const inputs=mergeSpatialEditForm(form,scene,next,library);if(inputs!==form){setForm(inputs);if(generatedKey===studioFormKey(form)){const key=studioFormKey(inputs);next={...next,formKey:key};next.contentHash=sceneHash(next);setGeneratedKey(key);}}}
    setScene(next);setSceneDirty(true);setError('');
  };
  // 실행 취소 한 단계 = {scene, form}. 연속된 화살표 이동(merge)은 한 단계로 묶는다.
  const lastNudge=useRef({id:null,at:0});
  const remember=(merge=null)=>{
    edited.current=true;
    const stamp=Date.now(),joined=!!merge&&lastNudge.current.id===merge&&stamp-lastNudge.current.at<1200;
    lastNudge.current=merge?{id:merge,at:stamp}:{id:null,at:0};
    if(!joined)setUndo(a=>[...a.slice(-24),{scene,form}]);setRedo([]);
  };
  const mutate=(next,{merge=null}={})=>{remember(merge);commitScene(next);};
  // 명령 결과(장면 + 폼)를 한 번에 반영한다.
  const adopt = (next, inputs, lib = library) => {
    remember();
if(lib!==library)setLibrary(lib);
    if(next){next={...next,formKey:studioFormKey(inputs)};next.contentHash=sceneHash(next);}
    setForm(inputs);
setScene(next);
setSceneDirty(true);
setError('');
setGeneratedKey(next?studioFormKey(inputs):null);
    setSelected(value=>next?.objects.some(o=>o.id===value)?value:null);
setFocus(value=>next?.rooms.some(r=>r.id===value)?value:'');
    return next;
};
  const restore=snapshot=>{
    const restoredLibrary=snapshot.scene&&assetLibraries.current.get(snapshot.scene.assetRevision);if(restoredLibrary)setLibrary(restoredLibrary);
    lastNudge.current={id:null,at:0};edited.current=true;
    setForm(snapshot.form);setScene(snapshot.scene);setSceneDirty(true);setError('');setGeneratedKey(snapshot.scene?studioFormKey(snapshot.form):null);
    setSelected(value=>snapshot.scene?.objects.some(o=>o.id===value)?value:null);setFocus(value=>snapshot.scene?.rooms.some(r=>r.id===value)?value:'');
  };
  const updateAssets=()=>{try{mutate(upgradeSpatialAssets(scene,baseLibrary,library));setSelected(null);toast('실측 크기와 제품 이미지를 업데이트했어요.');}catch(e){setError(e.message);}};
  const onViewMove = (oid, point) => {
    try {
      const room = visibleFocus && scene.rooms.find((r) => r.id === visibleFocus);
      const next = room ? moveObject(scene, oid, { x: point.x + room.x, z: point.z + room.z }, library, { allowOverlap: true }) : moveDraggedObject(scene, oid, point, library);
      if (next.objects.find((o) => o.id === oid).roomId !== scene.objects.find((o) => o.id === oid).roomId) {
        const errors = validateStudioForm(mergeSpatialEditForm(form, scene, next, library), library);
        if (errors.length) throw new Error(errors[0]);
      }
      mutate(next);
    } catch (e) {
      setError(e.message);
    }
};
  const remove=oid=>{try{mutate(applySpatialEdit(scene,{operations:[{type:'remove',objectId:oid}]},library));setSelected(null);}catch(e){setError(e.message);}};
  // 직접 조작 — 선택한 오브젝트 회전 · 복제 · 한 걸음 이동(말풍선 버튼 · 단축키)
  const rotate=(oid,angle)=>{try{mutate(rotateObject(scene,oid,{angle},library));}catch(e){setError(e.message);}};
  const duplicate=oid=>{try{const result=copyObject(scene,oid,null,library);mutate(result.scene);setSelected(result.objectId);}catch(e){setError(e.message);}};
  const detach = (ownerId, index) => {
    try {
      const { scene: next, objectId } = detachSpatialPerson(scene, ownerId, index, library);
      mutate(next);
      setSelected(objectId);
    } catch (e) {
      setError(e.message);
    }
  };
  const nudge=(oid,delta)=>{try{mutate(nudgeObject(scene,oid,delta,library).scene,{merge:oid});}catch{setNotice('그 방향으로는 더 옮길 자리가 없어요.');}};
  const viewBasis=()=>directionBasis(view,view==='3d'?viewer.current?.cameraState?.():null);
  // 명령 — 문장 + @ 태그를 서버가 조작 목록으로 바꾸고(app/api/spatial_command.py), 장면 · 폼 사본에 모두 적용된 뒤에만 한 번에 반영한다.
  const command = async (prompt, mentions) => {
    if (busy || planner.current && !planner.current.signal.aborted || !recordRef.current) return false;
    const base = scene, basis = viewBasis(), controller = new AbortController();
planner.current=controller;
setBusy('명령을 해석하는 중');
setError('');
setNotice('');
    setCommandReply({ kind: "progress", text: "명령을 해석하는 중" });
    try {
      const selection = base?.objects.find((o) => o.id === selected);
      const recent = base && recentCommand.current?.scene === base ? recentCommand.current : null;
      const roomId = focus || roomMenu?.roomId || selection?.roomId;
      const localPlan = interpretSmallMove(prompt, mentions, base, library, { selectedId: selection?.id, roomId, recentId: recent?.objectId, recentVector: recent?.vector, basis });
      const working = base, lib = library;
      setCommandRooms(promptRoomIds(working, prompt, mentions, assets, { roomId: roomId || activePerson?.owner.roomId, recentId: recent?.objectId, localPlan }));
      let feedback, previousPlan, firstError;
      for (let attempt = 0; attempt < 2; attempt++) {
        let plan;
        try {
          const result = await commandSpatial({ prompt, mentions, scene: working, industry: form.industry || void 0, roomId: working ? roomId : void 0, selectedObjectId: selection?.id, recentObjectId: recent?.objectId, recentDirection: spatialVectorDirection(recent?.vector, basis), view, basis, feedback }, controller.signal);
          plan = result.plan;
          if (localPlan && !feedback) {
            const expected = localPlan.operations[0], planned = plan.operations[0];
            if (!expected || plan.operations.length !== 1 || planned.type !== "move" || planned.objectId !== expected.objectId || planned.roomId || planned.patch || planned.distance !== void 0 || planned.amount !== "slight" || expected.direction && planned.direction !== expected.direction) plan = localPlan;
          }
        } catch (error2) {
          if (!localPlan || feedback || ![502, 503].includes(error2.status)) throw error2;
          plan = localPlan;
        }
        if (controller.signal.aborted) return false;
        if (latestScene.current !== base) throw new Error("명령을 해석하는 동안 장면이 바뀌었어요. 지금 배치에서 다시 요청해 주세요.");
        const operations = plan.operations;
        if (previousPlan && !revisesSpatialPlacement(previousPlan, operations)) throw firstError;
        if (!operations.length) {
          setCommandReply({ kind: "info", text: plan.explanation });
          return false;
        }
        const targets = plannedRoomIds(working, operations);
        if (targets.length) setCommandRooms(targets);
        const only = operations.length === 1 ? operations[0] : null;
        let applied;
        try {
          if (only?.type === "rotate" || only?.type === "move" && !only.roomId && !only.patch) {
            const { applySpatialCommand } = await import("../domain/spatial/command-apply.js");
            if (controller.signal.aborted) return false;
            applied = applySpatialCommand({ scene: working, form }, plan, lib, { basis, documentId: id });
          } else {
            const reviewFurniture = only?.type === "add" && !only.patch && only.assetId?.startsWith("furniture:");
            if (reviewFurniture) setCommandReply({ kind: "progress", text: "배치 후보와 동선을 검토하는 중" });
            applied = await computeSpatial({ kind: "command", state: { scene: working, form }, plan, basis, documentId: id, ...reviewFurniture ? { placementPrompt: prompt } : {} }, lib, { signal: controller.signal });
          }
        } catch (error2) {
          const canReposition = operations.length > 1 && operations.some((op) => op.type === "add" && !op.patch);
          if (attempt || !working || !canReposition || !/(경계|여유 공간|받침 가구|상판|겹칩)/u.test(error2.message)) throw error2;
          firstError = error2;
          previousPlan = operations;
          feedback = `${error2.message}
직전 조작 ${JSON.stringify(operations)}`;
          setCommandReply({ kind: "progress", text: "적용 결과를 바탕으로 배치를 조정하는 중" });
          continue;
        }
        if (controller.signal.aborted || activeId.current !== id) return false;
        if (latestScene.current !== base) throw new Error("명령을 적용하는 동안 장면이 바뀌었어요. 다시 요청해 주세요.");
        if (!applied.changed) {
          setCommandReply({ kind: "info", text: applied.lines.join(" ") });
          return true;
        }
        if (working && !applied.scene) throw new Error("마지막 공간은 지울 수 없어요. 조감도를 없애려면 목록에서 삭제해 주세요.");
        const gone = [...applied.removedRooms.map((roomId2) => working.rooms.find((r) => r.id === roomId2)?.name + " (공간과 그 안의 오브젝트)"), ...applied.removed.map((oid) => {
          const o = working.objects.find((o2) => o2.id === oid);
          return o ? spatialAssetLabel(assets[o.assetId]) : "오브젝트";
        })];
        if (gone.length) {
          const accepted = await confirmDelete({ title: "삭제할까요?", message: "명령에 삭제가 들어 있어요.", items: gone });
          if (!accepted || controller.signal.aborted) return false;
          if (latestScene.current !== base) throw new Error("장면이 바뀌었어요. 다시 요청해 주세요.");
        }
        const next = adopt(applied.scene, applied.form, lib);
        recentCommand.current = null;
        if (only?.type === "move") {
          const before = working?.objects.find((o) => o.id === only.objectId), after = next?.objects.find((o) => o.id === only.objectId);
          const vector = before && after && before.roomId === after.roomId && (before.x !== after.x || before.z !== after.z) ? [after.x - before.x, after.z - before.z] : null;
          recentCommand.current = { scene: next, objectId: only.objectId, vector };
        }
        setCommandReply({ kind: "info", text: applied.lines.join(" ") });
        return true;
      }
    } catch (e) {
      if (!controller.signal.aborted) setCommandReply({ kind: "error", text: e.message });
      return false;
    } finally {
      if (planner.current === controller) {
        planner.current = null;
        if (mounted.current) {
          setBusy("");
          setCommandRooms([]);
          setCommandReply((reply) => reply?.kind === "progress" ? null : reply);
        }
      }
    }
};
  useEffect(() => {
    if (managed || !id || loading || !sceneDirty || !scene || busy || record?.id !== id || !edited.current) return;
    const timer = setTimeout(() => {
      void persistScene(savedScene()).catch((e) => {
        if (activeId.current === id) setError(e.message);
      });
    }, 1500);
    return () => clearTimeout(timer);
  }, [scene, sceneDirty, cameraChange, id, loading, busy]);
  // 단축키 — 오브젝트를 고른 상태에서만: R 90° 회전 · Ctrl/⌘+D 복제 · Delete 삭제 · 화살표 5cm(Shift 50cm) 이동(화면 기준).
  // 글자를 입력하는 중이거나 다른 창이 위에 떠 있으면 동작하지 않고, 처리한 키는 뒤에 깔린 화면으로 넘기지 않는다.
  const shortcut=useRef(null),lastArrow=useRef(0);
  shortcut.current = (event) => {
    const movementId = activeObject?.id || activePerson?.owner.id;
    if (!canSelectObjects || busy || !movementId) return;
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && (target.isContentEditable || target.closest("input,textarea,select,.sp-prompt,.sp-mention-menu,.be-panel-divider,.delete-confirmation"))) return;
    const top = [...document.querySelectorAll(".mback")].at(-1);
    if (top && !top.contains(root.current)) return;
    const basis = viewBasis(), step = event.shiftKey ? 0.5 : 0.05, plain = !event.metaKey && !event.ctrlKey && !event.altKey;
    const arrows = { ArrowRight: [basis.right[0], basis.right[1]], ArrowLeft: [-basis.right[0], -basis.right[1]], ArrowDown: [basis.forward[0], basis.forward[1]], ArrowUp: [-basis.forward[0], -basis.forward[1]] };
    if (arrows[event.key] && plain) {
      const now = Date.now();
      if (!event.repeat || now - lastArrow.current >= 90) {
        lastArrow.current = now;
        nudge(movementId, [arrows[event.key][0] * step || 0, arrows[event.key][1] * step || 0]);
      }
    } else if (!activeObject) return;
    else if (event.code === "KeyR" && plain) rotate(selected, 90);
    else if (event.code === "KeyD" && (event.metaKey || event.ctrlKey) && !event.altKey) duplicate(selected);
    else if ((event.key === "Delete" || event.key === "Backspace") && plain) remove(selected);
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  useEffect(()=>{const key=event=>shortcut.current?.(event);document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true);},[]);
  const addSelectedAssets = async (assetIds, roomId) => {
    if(!canSelectObjects||busy)throw new Error('현재 스튜디오에서만 오브젝트를 추가할 수 있어요.');
    clearTimeout(saveTimer.current);
setBusy('선택한 오브젝트를 추가하는 중');
    try {
      const targetScene = scene && library.sourceHash !== baseLibrary.sourceHash ? upgradeSpatialAssets(scene, baseLibrary, library) : scene;
      const result = await computeSpatial({ kind: "selection", state: { form, scene: targetScene }, assetIds, roomId, supportId: selected }, baseLibrary);
      if (!mounted.current) return;
      if (activeId.current !== id || latestScene.current !== scene) throw new Error("장면이 바뀌었어요. 다시 추가해 주세요.");
      const changed = !!result.scene, synced = scene && generatedKey === studioFormKey(form), key = studioFormKey(result.form);
      let next = result.scene;
      if (next) {
        const camera = !focus ? viewer.current?.cameraState() : null;
        next = { ...next, ...camera ? { camera } : {}, ...changed && synced ? { formKey: key } : {} };
        next.contentHash = sceneHash(next);
      }
      if (managed) {
        adopt(next, result.form, baseLibrary);
        return;
      }
      const task = enqueue((r) => next ? saveSpatialHistory(next, view, r, { form: result.form }) : saveSpatialForm(result.form, view, r, { sceneFormKey: generatedKey }));
      selectionSave.current = { task, scene: next, form: result.form };
      const saved = await task;
      if (!mounted.current) return;
      if (!saved) throw new Error("현재 스튜디오를 다시 열어 주세요.");
      if (changed) {
        setUndo((values) => [...values.slice(-24), { scene, form }]);
        setRedo([]);
      }
      setLibrary(baseLibrary);
      setForm(result.form);
      setScene(next);
      setSceneDirty(false);
      if (changed && synced) setGeneratedKey(key);
      savedInput.current = inputKey(result.form, view);
      setError("");
      void refreshHistory();
      toast(`선택한 ${assetIds.length}개를 공간에 추가했어요`);
    } finally {
      selectionSave.current = null;
      if (mounted.current) setBusy("");
    }
};
  // 공간 조작(이름표 메뉴 · 끌어 옮기기 · 공간 추가) — 명령과 같이 예전 자산 버전 장면은 지금 카탈로그로 올린 뒤 바꾸고, 실행 취소 한 단계로 남긴다.
  const editRooms = async (operation, message) => {
    if(busy||!recordRef.current)return;
    setBusy('공간 배치를 정리하는 중');
    if (operation.action === "template") setBusyRoom(operation.roomId);
    try {
      const upgraded = !!scene && library.sourceHash !== baseLibrary.sourceHash, working = upgraded ? upgradeSpatialAssets(scene, baseLibrary, library) : scene, lib = upgraded ? baseLibrary : library;
      const result = await computeSpatialRoom({ scene: working, form }, operation, lib, { documentId: id });
      if (!mounted.current || activeId.current !== id) return;
      if (latestScene.current !== scene) throw new Error("공간을 정리하는 동안 장면이 바뀌었어요. 다시 요청해 주세요.");
      adopt(result.scene, result.form, lib);
      setRoomMenu(null);
      const relaid = (result.relaid || []).map((roomId) => result.scene?.rooms.find((r) => r.id === roomId)?.name).filter(Boolean);
      setNotice([message(result), relaid.length ? `${relaid.join(" · ")} 공간은 배치를 다시 정리했어요.` : ""].filter(Boolean).join(" "));
    } catch (e) {
      setError(e.message);
    } finally {
      if (mounted.current) {
        setBusy("");
        setBusyRoom(null);
      }
    }
};
  const roomName=roomId=>scene?.rooms.find(r=>r.id===roomId)?.name||'공간';
  const openRoomMenu=roomId=>{if(busy)return;setSelected(null);setAddMenu(false);setRoomMenu(menu=>menu?.roomId===roomId?null:{roomId,step:'root'});};
  const dropRoom=(roomId,targetId)=>editRooms({action:'swap',roomId,targetId},()=>`${roomName(roomId)} · ${roomName(targetId)} 공간의 자리를 바꿨어요.`);
  // 공간 이름표를 빈 칸에 놓으면 그 자리로 옮긴다 — 배치(몇 줄 · 몇 칸) 자체가 바뀐다
  const placeRoom=(roomId,cell)=>editRooms({action:'move',roomId,cell},()=>`${roomName(roomId)} 공간을 옮겼어요.`);
  const deleteRoom=async roomId=>{
    const room=scene?.rooms.find(r=>r.id===roomId);if(!room||busy)return;setRoomMenu(null);
    if(scene.rooms.length<2){setNotice('마지막 공간은 지울 수 없어요. 조감도를 없애려면 목록에서 삭제해 주세요.');return;}
    const count=scene.objects.filter(o=>o.roomId===roomId).length;
    if(!await confirmDelete({title:'공간을 삭제할까요?',message:`${room.name} 공간과 그 안의 오브젝트 ${count}개를 삭제합니다. 실행 취소로 되돌릴 수 있어요.`,confirmLabel:'공간 삭제'}))return;
    editRooms({action:'remove',roomId},()=>`${room.name} 공간을 삭제했어요.`);
  };
  const addRoomOfKind=kind=>{setAddMenu(false);editRooms({action:'add',room:{kind}},result=>`${result.scene.rooms.find(r=>r.id===result.roomId)?.name||'새'} 공간을 추가했어요.`);};
  useEffect(() => {
    if (!roomMenu && !addMenu) return;
    const outside = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest(".sp-room-menu,.be-style-confirm,[data-room-label],.be-add-room")) setRoomMenu(null), setAddMenu(false);
    };
    const escape = (event) => {
      if (event.key === "Escape" && !document.querySelector(".delete-confirmation,.be-style-confirm")) {
        setRoomMenu(null);
        setAddMenu(false);
      }
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [roomMenu, addMenu]);
  useEffect(()=>{if(roomMenu&&!scene?.rooms.some(r=>r.id===roomMenu.roomId))setRoomMenu(null);},[scene,roomMenu]);
  const changePanelColumns = (columns) => {
    setPanelColumns(columns);
    savePanelColumns(columns);
  };
  const startPanelDrag = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    const divider = event.currentTarget;
    const width = divider.nextElementSibling.getBoundingClientRect().width;
    panelDrag.current = { right: event.clientX + width, pointerId: event.pointerId };
    divider.setPointerCapture(event.pointerId);
  };
  const resizePanel = (event) => {
    const drag = panelDrag.current;
    if (drag?.pointerId !== event.pointerId) return;
    const width = drag.right - event.clientX;
    const maxWidth = window.innerWidth * PANEL_MAX_VIEWPORT_PERCENT / 100;
    const widths = PANEL_WIDTHS.map((value) => Math.min(value, maxWidth));
    const columns = 1 + widths.slice(1).filter((value, index) => width >= (widths[index] + value) / 2).length;
    if (columns !== panelColumns) changePanelColumns(columns);
  };
  const resizePanelWithKey = (event) => {
    const columns = { ArrowLeft: Math.min(3, panelColumns + 1), ArrowRight: Math.max(1, panelColumns - 1), Home: 1, End: 3 }[event.key];
    if (typeof columns !== "number") return;
    event.preventDefault();
    if (columns !== panelColumns) changePanelColumns(columns);
  };
  const assetsDiffer=useMemo(()=>spatialAssetsDiffer(scene,library,baseLibrary),[scene?.objects,library,baseLibrary]);
  const historyActions=<><button type="button" className="be-icon-tab" aria-label="실행 취소" title="실행 취소" disabled={!!busy||!undo.length} onClick={()=>{setRedo(a=>[...a,{scene,form}]);restore(undo.at(-1));setUndo(a=>a.slice(0,-1));}}><Icon name="undo" size={15}/></button><button type="button" className="be-icon-tab" aria-label="다시 실행" title="다시 실행" disabled={!!busy||!redo.length} onClick={()=>{setUndo(a=>[...a,{scene,form}]);restore(redo.at(-1));setRedo(a=>a.slice(0,-1));}}><Icon name="redo" size={15}/></button></>;
  const menuRoom=roomMenu&&scene?.rooms.find(r=>r.id===roomMenu.roomId);
  const roomMenuContent = menuRoom && <SpatialRoomMenu key={menuRoom.id} scene={scene} room={menuRoom} library={baseLibrary} step={roomMenu.step} onStep={(step) => setRoomMenu({ ...roomMenu, step })} onClose={() => setRoomMenu(null)} disabled={!!busy} onDelete={() => deleteRoom(menuRoom.id)} onAction={(operation) => editRooms(operation, () => null)} />;
  const canAddRoom=!!form.industry&&!busy&&canSelectObjects;
  const commandProgress = commandReply?.kind === "progress" ? commandReply.text : null;
  const panelWidth = `min(${PANEL_MAX_VIEWPORT_PERCENT}vw,${PANEL_WIDTHS[panelColumns - 1]}px)`;


  // 목록(id 없음)은 통합 조감도 목록이다 — 공간 · 건물 히스토리와 시작 팝업(components/birdseye-home.jsx).
  if(!id)return <BirdseyeHome go={go}/>;
  return <div className="sp-page sp-studio-page be-studio-page" ref={root} tabIndex={popup ? -1 : void 0} onKeyDown={popup ? popupKeyDown : void 0}>
    <div className="sp-page-in">
      <div className="sp-topbar">
        <header className="tl-head sp-header sp-studio-header">
          <div className="sp-header-heading">
            {!managed && <>
              {!popup && <button type="button" className="sp-back-button" title="조감도 목록으로 돌아가기" onClick={backToList} disabled={!!busy}>
                <Icon name="arrowL" size={20} />
                <span>뒤로 가기</span>
              </button>}
              <span className="sp-beta">BETA</span>
            </>}
            {record?.id === id && <input className="be-studio-title" disabled={!!busy} aria-label="조감도 이름" value={form.title} maxLength={150} placeholder={scene?.title || "조감도 이름 (선택)"} onChange={(e) => setForm({ ...form, title: e.target.value })} />}
          </div>
          {managed && <button className="btn btn-primary btn-sm" disabled={!!busy || !templateDirty} onClick={() => setConfirmSave(true)}>변경 사항 저장</button>}
          {popup && <StatusSlot className="be-studio-status" />}
          {popup && !managed && <button type="button" className="btn btn-ghost btn-icon x sp-studio-close" aria-label="닫기" title="조감도 스튜디오 닫기" onClick={closePopup}>
            <Icon name="x" size={20} />
          </button>}
        </header>
      </div>
      <FeedbackPopup message={error} />
      <FeedbackPopup message={notice} kind="info" />
      {!baseLibrary && !error && <div className="boot" role="status" aria-live="polite"><span className="spin" />공간 오브젝트를 준비하는 중…</div>}
      <FeedbackPopup message={busyRoom || planner.current ? "" : busy} kind="progress" />
      {baseLibrary && id && (loading ? <div className="boot"><span className="spin" />조감도를 불러오는 중…</div> : record?.id === id && <div className="sp-studio sp-sim-studio be-studio" data-spatial-id={id} style={{ "--be-panel-width": panelWidth }}>
        <section className="sp-workspace" aria-label="조감도 편집">
          <div className="be-canvas">
            {scene ? <SpatialView key={generation + "-" + visibleFocus} ref={viewer} scene={current} library={library} view={view} selected={selected} highlighted={highlighted} commandRooms={commandRooms} onSelect={selectInView} onMove={onViewMove} labels={labels} selectPeople disabled={!!busy} pointerMode={pointerMode} onCameraEdit={() => {
    edited.current = true;
    setSceneDirty(true);
    setCameraChange((n) => n + 1);
  }} onInteractiveChange={setInteractive3d} onRoomClick={openRoomMenu} onRoomDrop={dropRoom} onRoomPlace={placeRoom} activeRoom={roomMenu?.roomId || null} roomMenu={roomMenuContent} roomMenuPlacement={roomMenu?.step === "template" ? "side" : "below"} busyRoom={busyRoom} selectionContent={activePerson ? <SpatialAttachedPersonDetails attachment={activePerson} library={library} onDetach={detach} onClose={() => setSelected(null)} disabled={!!busy} /> : activeObject && <SpatialObjectDetails object={activeObject} scene={scene} library={library} onRemove={remove} onRotate={rotate} onDuplicate={duplicate} onMention={(oid) => promptInput.current?.mention(oid)} onClose={() => setSelected(null)} disabled={!!busy} />} /> : <div className="sp-blank-canvas" role="status" aria-label="빈 조감도">
              <Icon name="plus" size={24} />
              <h2>아직 배치된 공간이 없어요</h2>
              {form.industry ? <p>오른쪽 위 <strong>공간 추가</strong>를 누르거나, 하단 입력창에 <strong>@회의실 추가해</strong>처럼 입력해 첫 공간을 만들어 보세요.</p> : <label className="sp-blank-industry">먼저 업종을 골라 주세요<select aria-label="업종" value="" disabled={!!busy} onChange={(e) => setForm({ ...form, industry: e.target.value })}>
                  <option value="" disabled>업종 선택</option>
                  {baseLibrary.industries.map((i) => <option key={i.code} value={i.code}>{i.name}</option>)}
                </select>
              </label>}
            </div>}
            <div className="be-canvas-tools be-canvas-left">
              <div className="be-view-tools">
                <div className="be-tabs" role="tablist" aria-label="보기">
                  {["2d", "3d"].map((mode) => <button key={mode} type="button" role="tab" aria-selected={view === mode} onClick={() => setView(mode)}>
                    {mode.toUpperCase()}
                  </button>)}
                </div>
                <div className="be-tabs be-history">{historyActions}</div>
              </div>
              {assetsDiffer && <div className="be-assets-update">
                <button type="button" className="btn btn-sm" aria-describedby={assetUpdateTipId} disabled={!!busy} onClick={updateAssets}>제품 형상 업데이트</button>
                <span id={assetUpdateTipId} role="tooltip">이 조감도에 저장된 제품 형상을 최신 실측 크기와 제품 이미지로 업데이트해요.</span>
              </div>}
            </div>
            <div className="be-canvas-tools be-canvas-right">
              {scene && view === "3d" && <SpatialPointerMode mode={pointerMode} onChange={setPointerMode} disabled={!interactive3d} />}
              <div className="be-add-room">
                <button type="button" className="btn btn-primary btn-sm" aria-haspopup="menu" aria-expanded={addMenu} disabled={!canAddRoom} title={form.industry ? void 0 : "업종을 먼저 골라 주세요"} onClick={() => {
    setRoomMenu(null);
    setAddMenu((open) => !open);
  }}>
                  <Icon name="plus" size={14} />
                  <span>공간 추가</span>
                </button>
                {addMenu && <div className="be-add-room-menu" role="menu" aria-label="추가할 공간 용도">
                  {SPACE_TYPES.map(([kind, label]) => <button key={kind} type="button" role="menuitem" onClick={() => addRoomOfKind(kind)}>{label}</button>)}
                </div>}
              </div>
            </div>
            <SpatialPrompt ref={promptInput} scene={scene} library={scene ? library : baseLibrary} roomId={focus} busy={busy || (!scene && !form.industry ? "업종을 먼저 골라 주세요" : "")} progress={commandProgress} reply={commandProgress ? null : commandReply} onDismissReply={() => setCommandReply(null)} onCancel={() => planner.current?.abort()} onMention={() => setSelected(null)} onHighlight={setHighlighted} onSubmit={command} />
          </div>
        </section>
        <div className="be-panel-divider" role="separator" tabIndex={0} aria-label="오브젝트 목록 너비 조절" aria-orientation="vertical" aria-controls={objectPanelId} aria-valuemin={1} aria-valuemax={3} aria-valuenow={panelColumns} aria-valuetext={`${panelColumns}열`} title="끌어서 오브젝트 목록 너비 조절" onPointerDown={startPanelDrag} onPointerMove={resizePanel} onLostPointerCapture={() => {
    panelDrag.current = null;
  }} onKeyDown={resizePanelWithKey} />
        <SpatialObjectDrawer inline panelId={objectPanelId} library={baseLibrary} canSelect={canSelectObjects} rooms={form.rooms} roomId={placementRoomId} onRoomChange={setAddingRoom} onAdd={addSelectedAssets} busy={!!busy} columns={panelColumns} onColumnsChange={changePanelColumns} />
      </div>)}
      {confirmSave && <Modal title="조감도 변경 사항을 저장할까요?" size="narrow" onClose={() => setConfirmSave(false)} footer={<>
          <button type="button" className="btn" data-autofocus onClick={() => setConfirmSave(false)}>취소</button>
          <button type="button" className="btn btn-primary" onClick={publishTemplate}>저장</button>
        </>}>
        <p>저장하면 이 템플릿의 3D 썸네일과 새로 시작하는 조감도에 반영됩니다.</p>
      </Modal>}
    </div>
  </div>;
}
