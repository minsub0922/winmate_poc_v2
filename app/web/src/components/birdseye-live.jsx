// 조감도 시트의 조감도 칸을 3D로 살린다 — 시트 팝업 전용.
//   읽기 전용: 돌려 보기만 (아무것도 저장하지 않는다)
//   편집: 돌리기 · 오브젝트 선택 · 끌어 옮기기 · 번호 핀을 끌어 빈 칸에 놓으면 공간을 그 자리로 옮기고(배치가 바뀐다), 다른 공간 위에 놓으면 두 공간의 자리를 바꾼다.
//         조작이 멎으면 onCommit 으로 시트 사본(ov.spatial)을 저장하게 한다.
//         가운데 형태에서는 설명 버블을 끌어 옮긴다(onBubbles — 3D가 없는 조감도 시트에서도 된다).
// Slide 는 값이 바뀔 때마다 innerHTML 을 다시 쓰므로 캔버스는 시트 DOM 밖, 시트 위에 얹는다.
// 번호 핀 · 꺽쇠 화살표는 돌리는 동안 여기서 그리고(시트의 정적인 핀 · 선은 가린다), 버블 자리는 조작이 멎을 때 시트가 다시 잡는다.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { birdseyeSheetInfo, birdseyeRows, birdseyeLayoutFrame, centerGeometry, centerLink, clampBubble, fitFrame, legendRoomIds, CENTER_STAGE, SIDE_BOX } from "../domain/spatial/birdseye-sheet.js";
import { spatialLegendGeometry } from "../domain/templates/spatial-layouts.js";
import { moveObject, sceneHash } from "../domain/spatial/scene.js";
import { detachSpatialPerson, rotateObject } from "../domain/spatial/object-ops.js";
import { findAttachedPerson, peopleSource, spatialObjectAsset } from "../domain/spatial/people-placement-geometry.js";
import { roomDropSlots, sceneRoomCells } from '../domain/spatial/room-arrangement.js';
import { captureSpatial, loadSpatialLibrary, computeSpatial, computeSpatialRoom } from "../services/spatial.js";
import { planLayoutAnchors, spatialLayoutTargets } from "../domain/spatial/layout.js";
import { SpatialRoomMenu } from "./spatial-room-menu.jsx";
import { SpatialPointerMode } from "./spatial-pointer-mode.jsx";
import { SpatialRotationButtons } from "./spatial-object-details.jsx";
import { RoomMenu } from "./spatial-view.jsx";
import { loadSpatialRenderer } from '../services/spatial-renderer.js';
import { birdseyeSceneKey, loadBirdseyeScene } from '../services/birdseye-sheet.js';
import '../styles/birdseye-live.css';

const IDLE_MS = 600;
const liveBox = (info, mode) => (mode === 'center' ? fitFrame({ width: SIDE_BOX[info.kind].w, height: SIDE_BOX[info.kind].h }, CENTER_STAGE, 872) : SIDE_BOX[info.kind]);

/** 지금 화면 좌표(anchors) → 시트의 공간 행 순서 좌표 */
const rowRoomIds = (info, rows, scene, order) => info.kind === "vstd" && !rows.some((r) => r.spaceId) ? legendRoomIds(scene, rows.length, order) : rows.map((r) => r.roomId || scene.rooms.find((room) => room.id === r.spaceId || room.sourceSpaceId === r.spaceId || room.name === r.name)?.id);
function frameFromAnchors(info, rows, scene, anchors, order) {
  if (!anchors?.rooms) return null;
  const ids = rowRoomIds(info, rows, scene, order);
  return { width: anchors.width, height: anchors.height, points: ids.map((id) => anchors.rooms[id] || { x: 0, y: 0, visible: false }) };
}
function SheetPersonTargets({ targets, width, selected, onSelect }) {
  if (!targets.length) return null;
  return <svg className="birdseye-live-marks" viewBox="0 0 1280 720" width={width} height={width * 9 / 16}>
    {targets.map(({ id, label, x, y }) => <g key={id} role="button" tabIndex={0} aria-label={label + " 선택"} aria-pressed={id === selected} data-sheet-person={id} className="birdseye-person-target" onPointerDown={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => {
    e.stopPropagation();
    onSelect(id);
  }} onKeyDown={(e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      onSelect(id);
    }
  }}>
      <circle cx={x} cy={y} r="11" fill="transparent" />
      {selected === id && <>
        <circle cx={x} cy={y} r="8" fill="none" stroke="#1428a0" strokeWidth="2" />
        <text x={x} y={y - 14} textAnchor="middle" className="birdseye-person-label">{label}</text>
      </>}
    </g>)}
  </svg>;
}

/**
 * @param children (ov) => 시트 — 3D가 떠 있는 동안에는 지금 보는 각도의 좌표(ov.spatialFrame)를 얹어 준다
 * @param onCommit ({ scene, library, snapshot, roomIds }) — 편집에서만. 저장할 스냅샷(image · anchors · camera). roomIds: 표준 범례 시트의 번호 순서
 * @param onBubbles (자리 | null) — 편집에서만. 가운데 형태에서 끌어 옮긴 버블 자리(ov.spatialBubbles), null 이면 처음 자리로
 * @param liveRef  { ready, commit() } — 부모가 지금 화면을 바로 저장시키고 싶을 때
 */
export function BirdseyeStage({ f, ov, width, spatialLayout, editable = false, editingSheet = false, historyId = null, onCommit, onBubbles, liveRef, modeControl = null, studioControl = null, children }) {
  const info = useMemo(() => birdseyeSheetInfo(f), [f]);
  const mode = ov?.spatialMode === 'center' ? 'center' : 'side';
  const sourceKey = info ? birdseyeSceneKey(ov, historyId) : null;
  const hasPreview = !!(ov?.img?.[0]?.src && !ov.img[0].hidden || ov?.spatial?.image);
  const host = useRef(null), stage = useRef(null), engine = useRef(null), timer = useRef(null), raf = useRef(0), latest = useRef({});
  const [source, setSource] = useState(null); // { scene, library, camera, roomIds }
  const [library, setLibrary] = useState(null); // 공간 자리를 바꾸면 전체 라이브러리로 바뀐다 (다시 배치하는 데 필요)
  const [roomDrag, setRoomDrag] = useState(null); // { i, x, y, over } — 번호 핀을 끄는 중
  const [bubbleDrag, setBubbleDrag] = useState(null); // { index, x, y } — 버블을 끄는 중
  const [note, setNote] = useState('');
  const [scene, setScene] = useState(null);
  const [ready, setReady] = useState(false);
  const [pointerMode, setPointerMode] = useState("rotate");
  const [legendHeight, setLegendHeight] = useState(void 0);
  const [imageBox, setImageBox] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [anchors, setAnchors] = useState(null);
  const [frame, setFrame] = useState(null); // 조작이 멎었을 때의 좌표 — 시트의 버블 자리가 이걸 따른다
  const [selected, setSelected] = useState(null);
  const [legacyPeople, setLegacyPeople] = useState(null);
  const storedPeople = useMemo(() => spatialLayout?.targets?.filter((t) => t.kind === "person") || [], [spatialLayout]);
  useEffect(() => {
    const scene2 = spatialLayout?.sourceScene;
    if (!scene2 || storedPeople.length || !scene2.objects.some((o) => o.people?.length || o.assetId.startsWith("people:"))) return;
    let active = true;
    (async () => {
      const library2 = await loadSpatialLibrary(scene2.assetRevision), box2 = spatialLayout.imageBox;
      const anchors2 = spatialLayout.view === "2d" ? planLayoutAnchors(scene2, library2) : (await captureSpatial(scene2, library2, { w: 1280, h: Math.round(1280 * box2.h / box2.w), camera: spatialLayout.camera || scene2.camera })).anchors;
      if (active) setLegacyPeople({ layout: spatialLayout, targets: spatialLayoutTargets(scene2, library2, anchors2, box2).filter((t) => t.kind === "person") });
    })().catch((error) => {
      if (active) console.warn("조감도 사람 위치를 불러오지 못했어요", error);
    });
    return () => {
      active = false;
    };
  }, [spatialLayout, storedPeople]);
  const [roomMenu, setRoomMenu] = useState(null), [busyRoom, setBusyRoom] = useState(null), [menuLibrary, setMenuLibrary] = useState(null);
  const operation = useRef(false), session = useRef(0), baseScene = useRef(null), appliedBinding = useRef(null);
  const rows = useMemo(() => info ? birdseyeRows(info, ov) : [], [info, ov?.spatial, ov?.spatialRows]);
  // 표준 범례 시트의 번호 순서 — 처음 불러온 순서를 끝까지 쓴다 (공간 자리를 바꿔도 번호 · 글은 공간을 따라간다)
  const order = useMemo(() => (source ? source.roomIds || source.scene.rooms.map((r) => r.id) : null), [source]);
  latest.current = { ...latest.current, info, rows, scene, source, library, order, editable, onCommit, onBubbles, mode, ov, width, busyRoom, pointerMode };
  useLayoutEffect(() => {
    const height = mode === "center" ? stage.current?.querySelector('[data-birdseye-mode="center"]')?.__birdseyeBubbleHeight : void 0;
    if (height !== legendHeight) setLegendHeight(height);
  });
  const hasStudioControl = !!studioControl;
  useLayoutEffect(() => {
    if (info || !hasStudioControl) return;
    const root = stage.current;
    const image = root?.querySelector('[data-img="0"]');
    if (!image) {
      setImageBox(null);
      return;
    }
    const rect = image.getBoundingClientRect(), origin = root.getBoundingClientRect();
    setImageBox({ left: rect.left - origin.left, top: rect.top - origin.top, width: rect.width, height: rect.height });
  }, [f, ov, width, info, hasStudioControl]);

  // 장면 불러오기 — 시트가 바뀔 때 한 번 (저장으로 ov.spatial 이 바뀌어도 지금 보고 있는 장면을 그대로 쓴다)
  const loadKey = sourceKey ? sourceKey === "own" ? "own:" + (historyId || "") : sourceKey : "";
  const savedCamera = useRef(null);
  useEffect(() => {
    const binding = ov?.spatial;
    if (source && savedCamera.current && binding?.camera === savedCamera.current && loadKey.startsWith("own:")) {
      appliedBinding.current = binding;
      baseScene.current = binding.scene;
      return;
    }
    savedCamera.current = null;
    session.current++;
    setRoomMenu(null);
    setBusyRoom(null);
    setMenuLibrary(null);
    operation.current = false;
    dirty.current = false;
    captureVersion.current++;
    setSource(null);
    setLibrary(null);
    setScene(null);
    setReady(false);
    setLoadError(false);
    setAnchors(null);
    setFrame(null);
    setSelected(null);
    setRoomDrag(null);
    setNote("");
    if (!loadKey) return void 0;
    let active = true;
    appliedBinding.current = ov?.spatial;
    baseScene.current = null;
    dirty.current = false;
    loadBirdseyeScene(ov, historyId).then((s) => {
      if (active && s) {
        baseScene.current = s.scene;
        setSource(s);
        setLibrary(s.library);
        setScene(s.scene);
      }
    }).catch((e) => {
      if (active) setLoadError(true);
      console.warn("조감도 3D를 열지 못했어요", e);
    });
    return () => {
      active = false;
      session.current++;
    };
  }, [f, loadKey]);
  const dirty = useRef(false), captureVersion = useRef(0), capturing = useRef(false), pendingSave = useRef(null), committingHash = useRef(null);
  useEffect(() => {
    const binding = ov?.spatial;
    if (!source || !binding || binding === appliedBinding.current) return;
    appliedBinding.current = binding;
    if (binding.scene.contentHash === baseScene.current?.contentHash) return;
    if (binding.scene.contentHash === committingHash.current) {
      baseScene.current = binding.scene;
      return;
    }
    clearTimeout(timer.current);
    captureVersion.current++;
    dirty.current = false;
    baseScene.current = binding.scene;
    const next = { scene: binding.scene, library: binding.library, camera: binding.camera || binding.scene.camera, roomIds: binding.roomIds };
    setSource(next);
    setLibrary(next.library);
    setScene(next.scene);
    setSelected(null);
    setFrame(null);
    setReady(false);
  }, [ov?.spatial, source]);
  const settle = () => {
    clearTimeout(timer.current);
    const renderer = engine.current, now = latest.current, version = captureVersion.current;
    if (!renderer || !now.scene) return Promise.resolve(true);
    const pending = pendingSave.current;
    if (pending?.renderer === renderer && pending.scene === now.scene && pending.version === version) return pending.promise;
    const current = () => engine.current === renderer && latest.current.scene === now.scene && captureVersion.current === version;
    const task = { renderer, scene: now.scene, version };
    task.promise = (async () => {
      try {
        if (pending?.renderer === renderer) await pending.promise;
        await renderer.ready();
        if (!current()) return true;
        setFrame(frameFromAnchors(now.info, now.rows, now.scene, renderer.anchors(), now.order));
        if (!now.editable || !now.onCommit || !dirty.current) return true;
        const cameraKey = JSON.stringify(renderer.cameraState());
        const isCurrent = () => current() && JSON.stringify(renderer.cameraState()) === cameraKey;
        const box2 = SIDE_BOX[now.info.kind], w = 1640, h = Math.round(w * box2.h / box2.w);
        let snapshot;
        capturing.current = true;
        try {
          snapshot = renderer.snapshot({ w, h, pixelRatio: 1, transparentBackground: true });
        } finally {
          capturing.current = false;
        }
        if (!isCurrent()) return true;
        savedCamera.current = snapshot.camera;
        committingHash.current = sceneHash({ ...now.scene, camera: snapshot.camera });
        let saved;
        try {
          saved = await now.onCommit({ scene: now.scene, library: now.library, snapshot, baseScene: baseScene.current, roomIds: now.info.kind === "vstd" ? now.order : void 0, isCurrent });
        } finally {
          committingHash.current = null;
        }
        if (saved?.scene) baseScene.current = saved.scene;
        if (isCurrent()) dirty.current = false;
        return true;
      } catch (e) {
        if (current()) {
          console.warn(e);
          setNote("조감도를 저장하지 못했어요. 다시 조작하면 재시도합니다.");
        }
        return false;
      } finally {
        if (pendingSave.current === task) pendingSave.current = null;
      }
    })();
    pendingSave.current = task;
    return task.promise;
};
  const flush = async () => {
    clearTimeout(timer.current);
    while (dirty.current && engine.current && latest.current.editable && latest.current.onCommit) {
      if (!await settle()) return false;
    }
    return true;
  };
  const touch = (changed) => { if (changed) { dirty.current = true; captureVersion.current++; } clearTimeout(timer.current); timer.current = setTimeout(settle, IDLE_MS); };
  const changeObject = (id, patch, angle) => {
    const now = latest.current;
    if (!now.editable || operation.current) return;
    try {
      let next;
      if (now.source.moveObject) {
        const object2 = now.scene.objects.find((o) => o.id === id);
        next = now.source.moveObject(now.scene, id, angle == null ? patch : { rotation: (object2.rotation + angle + 360) % 360 }, now.library);
      } else {
        next = angle == null ? moveObject(now.scene, id, patch, now.library) : rotateObject(now.scene, id, { angle }, now.library);
      }
      latest.current = { ...now, scene: next };
      setScene(next);
      touch(true);
    } catch (error) {
      setNote(error.message);
    }
  };
  const detachPerson = ({ owner, index }) => {
    const now = latest.current;
    if (!now.editable || operation.current || now.source.moveObject) return;
    try {
      const { scene: next, objectId } = detachSpatialPerson(now.scene, owner.id, index, now.library);
      latest.current = { ...now, scene: next };
      setScene(next);
      setSelected(objectId);
      touch(true);
    } catch (error) {
      setNote(error.message);
    }
  };
  useEffect(() => {
    if (!source || !host.current) return void 0;
    let active = true, renderer = null;
    const rendererFactory = source.createRenderer ? Promise.resolve(source.createRenderer) : loadSpatialRenderer().then((m) => m.createSpatialRenderer);
    rendererFactory.then(async (createRenderer) => {
      if (!active) return;
      renderer = createRenderer(host.current, { transparentBackground: true, selectPeople: true, selectPeopleWhileReadOnly: !onCommit, onSelect: (id) => {
        if ((latest.current.editable || !latest.current.onCommit) && !operation.current) {
          setSelected(id);
          setRoomMenu(null);
        }
      }, onMove: (id, patch) => changeObject(id, patch), onChange: () => {
        if (!active || !renderer || capturing.current) return;
        cancelAnimationFrame(raf.current);
        raf.current = requestAnimationFrame(() => {
          if (active) setAnchors(renderer.anchors());
        });
        if (started.current) touch(true);
      }, onCameraEdit: () => {
        if (active && started.current) void settle();
      }, onError: (e) => {
        if (active) {
          setReady(false);
          setLoadError(true);
        }
        console.warn("조감도 3D", e);
      } });
      engine.current = renderer;
      renderer.setScene(source.scene, source.library);
      if (source.camera) renderer.setCameraState(source.camera);
      renderer.setEditable(!!latest.current.editable);
      renderer.setPointerMode(latest.current.pointerMode);
      await renderer.ready();
      if (!active) return;
      setAnchors(renderer.anchors());
      setFrame(frameFromAnchors(latest.current.info, latest.current.rows, source.scene, renderer.anchors(), latest.current.order));
      setReady(true);
      started.current = true;
    }).catch((e) => {
      if (active) setLoadError(true);
      console.warn("조감도 3D를 열지 못했어요", e);
    });
    return () => {
      active = false;
      started.current = false;
      clearTimeout(timer.current);
      cancelAnimationFrame(raf.current);
      renderer?.dispose();
      engine.current = null;
    };
  }, [source]);
  const started = useRef(false), footprint = useRef('');
  useEffect(() => {
    engine.current?.setEditable(!!editable && !busyRoom);
  }, [editable, busyRoom]);
  useEffect(() => {
    engine.current?.setPointerMode(pointerMode);
  }, [pointerMode]);
  // 옮긴 장면 · 선택 반영 (카메라는 그대로)
  useEffect(() => {
    const renderer = engine.current; if (!renderer || !scene || !ready) return;
    // 배치가 바뀌어 전체 크기가 달라졌으면 시점을 다시 맞춘다 (옮긴 공간이 화면 밖으로 나가지 않게)
    const extent = scene.width + 'x' + scene.depth, reset = !!footprint.current && footprint.current !== extent; footprint.current = extent;
    renderer.setScene(scene, library, { reset, selectedId: selected });
    setAnchors(renderer.anchors());
  }, [scene, selected]);
  // 형태를 바꾸면 캔버스 크기가 달라진다 — 다음 프레임에 좌표를 다시 잡는다
  useLayoutEffect(() => {
    if (!ready) return undefined;
    const id = requestAnimationFrame(() => { const renderer = engine.current; if (!renderer) return; setAnchors(renderer.anchors()); setFrame(frameFromAnchors(latest.current.info, latest.current.rows, latest.current.scene, renderer.anchors(), latest.current.order)); });
    return () => cancelAnimationFrame(id);
  }, [mode, width, ready]);
  useEffect(() => {
    if (!selected) return void 0;
    const key = (e) => {
      if (e.defaultPrevented || e.target?.closest?.('input, textarea, select, [contenteditable="true"]') || e.target?.closest?.('[aria-modal="true"]') !== stage.current?.closest('[aria-modal="true"]')) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        setSelected(null);
      }
      if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && latest.current.scene?.objects.some((o) => o.id === selected)) {
        e.preventDefault();
        changeObject(selected, null, 90);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [selected]);
  useEffect(() => {
    if (!liveRef) return void 0;
    liveRef.current = { ready, flush, commit: () => {
      const now = latest.current;
      if (!ready || !engine.current || !now.onCommit) return false;
      clearTimeout(timer.current);
      dirty.current = true;
      captureVersion.current++;
      void settle();
      return true;
    } };
    return () => {
      liveRef.current = null;
    };
  }, [ready, liveRef]);

  // 시트 좌표(1280 기준)
  const toSheet = (e) => { const r = stage.current.getBoundingClientRect(); return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 1280 / r.width }; };
  useEffect(() => { if (!note) return undefined; const id = setTimeout(() => setNote(''), 2600); return () => clearTimeout(id); }, [note]);

  // 공간 옮기기 — 번호 핀을 끌어 빈 칸(점선 자리)이나 다른 공간 위에 놓는다 (조감도 스튜디오의 「공간 이름표 끌어 놓기」와 같은 동작)
  const place = async (roomId, cell, swapping) => {
    if (operation.current || !latest.current.editable) return;
    operation.current = true;
    try {
      const now = latest.current, renderer = engine.current;
      const full = await loadSpatialLibrary(now.scene.assetRevision);
      const result = await computeSpatial({ kind: "room", action: "move", state: { scene: now.scene, form: { title: now.scene.title || "" } }, roomId, cell }, full);
      if (engine.current !== renderer || latest.current.scene !== now.scene) return;
      setLibrary(full);
      setSelected(null);
      setScene(result.scene);
      touch(true);
      setNote(swapping ? "두 공간의 자리를 바꿨어요" : "공간을 옮겼어요");
    } catch (e) {
      console.warn(e);
      setNote("공간을 그 자리로 옮길 수 없어요");
    } finally {
      operation.current = false;
    }
};
  const openRoomMenu = async (roomId) => {
    if (operation.current || !latest.current.editable) return;
    setSelected(null);
    setRoomMenu((previous) => previous?.roomId === roomId ? null : { roomId, step: "root" });
    const stamp = session.current;
    try {
      const full = await loadSpatialLibrary(latest.current.scene.assetRevision);
      if (session.current === stamp) setMenuLibrary(full);
    } catch (e) {
      if (session.current === stamp) setNote(e.message);
    }
  };
  const changeRoom = async (action) => {
    if (operation.current || !latest.current.editable) return;
    operation.current = true;
    setBusyRoom(action.roomId);
    setRoomMenu(null);
    setSelected(null);
    const now = latest.current, stamp = session.current, renderer = engine.current;
    renderer?.setEditable(false);
    clearTimeout(timer.current);
    try {
      const full = await loadSpatialLibrary(now.scene.assetRevision);
      const result = await computeSpatialRoom({ scene: now.scene, form: { title: now.scene.title } }, action, full);
      if (stamp !== session.current || latest.current.scene !== now.scene || !latest.current.editable) return;
      latest.current = { ...latest.current, scene: result.scene, library: full };
      setLibrary(full);
      setScene(result.scene);
      touch(true);
    } catch (e) {
      if (stamp === session.current) setNote(e.message);
    } finally {
      if (stamp === session.current) {
        operation.current = false;
        setBusyRoom(null);
        renderer?.setEditable(!!latest.current.editable);
      }
    }
  };
  useEffect(() => {
    if (!roomMenu) return;
    const outside = (e) => {
      if (!e.target.closest?.(".sp-room-menu,.be-style-confirm,[data-birdseye-pin]")) setRoomMenu(null);
    };
    const escape = (e) => {
      if (e.key === "Escape" && !document.querySelector(".be-style-confirm")) {
        e.stopPropagation();
        setRoomMenu(null);
      }
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [roomMenu]);
  // 끌어 놓을 수 있는 빈 칸 (시트 좌표)
  const dropSlots = () => {
    const now = latest.current, renderer = engine.current;
 if (!renderer?.projectGround || !now.scene || !now.liveBox) return [];
    const slots = roomDropSlots(now.scene), size = renderer.anchors(), points = renderer.projectGround(slots), box2 = now.liveBox;
    return slots.map((s, i) => ({ row: s.row, col: s.col, x: box2.x + points[i].x / size.width * box2.w, y: box2.y + points[i].y / size.height * box2.h }));
};
  const pinDown = (i) => (e) => {
    if (e.button !== 0 || !latest.current.editable || operation.current) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toSheet(e);
    setRoomMenu(null);
    setRoomDrag({ i, ...p, start: p, moved: false, over: null, slot: null, slots: dropSlots(), id: e.pointerId });
  };
  const pinMove = (e) => {
    const now = latest.current.pins;
 if (!roomDrag || e.pointerId !== roomDrag.id || !now) return;
    const p = toSheet(e);
    if (!roomDrag.moved && Math.hypot(p.x - roomDrag.start.x, p.y - roomDrag.start.y) * latest.current.width / 1280 <= 5) return;
 let over = null, best = 90;
    now.forEach((t, j) => { if (!t.visible) return; const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < best) { best = d; over = j; } });
    let slot = null;
 for (const s of roomDrag.slots) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < best) { best = d; slot = s; } }
    setRoomDrag({ ...roomDrag, ...p, moved: true, over: slot || over === roomDrag.i ? null : over, slot });
};
  const pinUp = (e) => {
    if (!roomDrag || e.pointerId !== roomDrag.id) return;
    const { i, over, slot } = roomDrag, now = latest.current;
 setRoomDrag(null);
    const ids = rowRoomIds(now.info, now.rows, now.scene, now.order);
    if (!ids[i]) return;
    if (e.type === "pointercancel") return;
    if (!roomDrag.moved) {
      void openRoomMenu(ids[i]);
      return;
    }
    if (over == null && !slot) return;
    if (slot) place(ids[i], { row: slot.row, col: slot.col }, false);
    else if (ids[over]) place(ids[i], sceneRoomCells(now.scene)[now.scene.rooms.findIndex((r) => r.id === ids[over])], true);
};

  // 버블 끌어 옮기기 — 5px 넘게 끌 때만 가로챈다 (그냥 누르면 평소처럼 글을 고른다)
  const canPlace = !!info && editable && !busyRoom && mode === "center" && !!onBubbles;
  useEffect(() => {
    const el = stage.current;
    if (!el || !canPlace) return void 0;
    let grab = null;
    const down = (e) => {
      if (e.button !== 0 || e.target.closest?.('[contenteditable="true"],input,textarea,button,.birdseye-live-pin')) return;
      const p = toSheet(e), i = (latest.current.bubbles || []).findIndex((b) => b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (i >= 0) grab = { i, id: e.pointerId, start: p, origin: latest.current.bubbles[i], moved: false };
    };
    const at = (e) => {
      const p = toSheet(e);
      return clampBubble({ x: grab.origin.x + p.x - grab.start.x, y: grab.origin.y + p.y - grab.start.y }, grab.origin);
    };
    const move = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const p = toSheet(e);
      if (!grab.moved) {
        if (Math.hypot(p.x - grab.start.x, p.y - grab.start.y) * latest.current.width / 1280 <= 5) return;
        grab.moved = true;
        window.getSelection()?.removeAllRanges();
      }
      e.preventDefault();
      e.stopPropagation();
      setBubbleDrag({ index: grab.i, ...at(e) });
    };
    const up = (e) => {
      if (!grab || e.pointerId !== grab.id) return;
      const g = grab, spot = g.moved && e.type !== "pointercancel" ? at(e) : null;
      grab = null;
      setBubbleDrag(null);
      if (!g.moved) return;
      const swallow = (c) => {
        c.stopPropagation();
        c.preventDefault();
      };
      window.addEventListener("click", swallow, true);
      setTimeout(() => window.removeEventListener("click", swallow, true), 0);
      if (spot) latest.current.onBubbles({ ...latest.current.ov?.spatialBubbles || {}, [g.i]: { x: Math.round(spot.x), y: Math.round(spot.y) } });
    };
    el.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      el.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, [canPlace]);

  const sheetOv = ready && frame ? { ...(ov || {}), spatialFrame: frame } : ov;
  if (!info) return studioControl || spatialLayout ? <div ref={stage} className="birdseye-stage">
    {children(ov)}
    <SheetPersonTargets targets={legacyPeople && legacyPeople.layout === spatialLayout ? legacyPeople.targets : storedPeople} width={width} selected={selected} onSelect={setSelected} />
    {imageBox && <div className="birdseye-canvas-controls" style={imageBox}><div className="birdseye-canvas-bottom">{studioControl}</div></div>}
  </div> : children(ov);
  const k = width / 1280, box = liveBox(info, mode);
  latest.current.liveBox = box;
  // 가운데 형태의 버블 자리 (시트가 그린 것과 같은 계산) — 끌기 · 3D 캔버스 오려 내기에 쓴다
  const stable = mode === "center" ? birdseyeLayoutFrame(info, sheetOv) : null;
  const centered = stable ? centerGeometry(stable, rows.length, ov?.spatialBubbles, legendHeight) : null;
  const bubbles = centered?.bubbles || [];
  const controlBox = mode === "center" ? CENTER_STAGE : box;
  latest.current.bubbles = bubbles;
  // 버블이 조감도와 겹치는 자리는 3D 캔버스를 오려 내 버블이 위에 보이고 눌리게 한다 (PPT · 썸네일과 같은 겹침 순서)
  const holes = bubbles.filter((b) => b && b.x < box.x + box.w && b.x + b.w > box.x && b.y < box.y + box.h && b.y + b.h > box.y)
    .map((b) => `M${(b.x - box.x) * k} ${(b.y - box.y) * k}h${b.w * k}v${b.h * k}h${-b.w * k}Z`).join('');
  const clip = holes ? `path(evenodd, "M0 0H${box.w * k}V${box.h * k}H0Z${holes}")` : undefined;
  // 살아 있는 핀 · 화살표: 버블 자리는 시트가 마지막으로 잡은 좌표(frame)를, 선 끝은 지금 좌표를 따른다
  let marks = null;
  if (ready && anchors && scene) {
    const live = frameFromAnchors(info, rows, scene, anchors, order);
    const at = (p) => ({ x: box.x + p.x / live.width * box.w, y: box.y + p.y / live.height * box.h, visible: p.visible !== false });
    const targets = live.points.map(at);
    const legend = spatialLegendGeometry(rows.length);
    const straight = mode === "side" && info.kind === "spatial" ? targets.map((t, i) => t.visible && { i, x1: t.x, y1: t.y, x2: legend[i].x - 10, y2: legend[i].y + 17 }).filter(Boolean) : [];
    marks = { targets, straight, links: bubbles.map((b, i) => centerLink(b, targets[i])).filter(Boolean) };
  }
  latest.current.pins = marks?.targets || null;
  const building = !!source?.scene?.building;
  const movable = editable && !busyRoom && !!marks && !building;
  const menuRoom = roomMenu && scene?.rooms.find((r) => r.id === roomMenu.roomId);
  const menuIndex = menuRoom ? rowRoomIds(info, rows, scene, order).indexOf(menuRoom.id) : -1;
  const menuPoint = marks?.targets[menuIndex];
  let menuAnchor = menuPoint && { x: menuPoint.x * k, y: menuPoint.y * k, width: 32 * k };
  if (menuRoom && roomMenu.step === "template" && anchors && engine.current?.projectGround) {
    const corners = engine.current.projectGround([0, 1].flatMap((x) => [0, 1].map((z) => ({ x: menuRoom.x + x * menuRoom.width, z: menuRoom.z + z * menuRoom.depth }))));
    const xs = corners.map((p) => (box.x + p.x / anchors.width * box.w) * k), ys = corners.map((p) => (box.y + p.y / anchors.height * box.h) * k);
    menuAnchor = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, width: Math.max(...xs) - Math.min(...xs) };
  }
  const busyIndex = busyRoom && scene ? rowRoomIds(info, rows, scene, order).indexOf(busyRoom) : -1;
  const busyPoint = marks?.targets[busyIndex];
  const hint = pointerMode === "pan" ? "끌어서 이동" : "끌어서 회전";
  const object = selected && scene?.objects.find((o) => o.id === selected);
  const asset = object && spatialObjectAsset(object, library?.assets.find((a) => a.id === object.assetId));
  const attachment = scene && !object ? findAttachedPerson(scene, selected) : null;
  const role = attachment && peopleSource(attachment.person, { [attachment.person.sourceAssetId]: library?.assets.find((a) => a.id === attachment.person.sourceAssetId) })?.actor.role;
  const point = anchors?.objects?.[selected] || anchors?.people?.[selected];
  const planBinding = ov?.spatial?.view === "2d" ? ov.spatial : null;
  const planTargets = planBinding ? (() => {
    const anchors2 = planLayoutAnchors(planBinding.scene, planBinding.library);
    const image = centered?.image || fitFrame(anchors2, box);
    return spatialLayoutTargets(planBinding.scene, planBinding.library, anchors2, image).filter((t) => t.kind === "person" && !bubbles.some((b) => t.x >= b.x && t.x <= b.x + b.w && t.y >= b.y && t.y <= b.y + b.h));
  })() : [];
  return <div ref={stage} className={"birdseye-stage" + (ready && !editingSheet ? " birdseye-live-on" : "") + (editable ? " birdseye-editable" : "") + (canPlace ? " birdseye-placeable" : "") + (bubbleDrag || roomDrag ? " birdseye-dragging" : "")} data-birdseye-live={ready ? "ready" : loadError ? "error" : loadKey ? "loading" : "off"} style={{ position: "relative", width, height: Math.round(width * 9 / 16) }}>
    {children(sheetOv)}
    <SheetPersonTargets targets={planTargets} width={width} selected={selected} onSelect={setSelected} />
    {loadKey && <div className="birdseye-live-host" ref={host} style={{ left: box.x * k, top: box.y * k, width: box.w * k, height: box.h * k, visibility: ready ? "visible" : "hidden", clipPath: clip }} onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} />}
    {marks && <svg className="birdseye-live-marks" viewBox="0 0 1280 720" width={width} height={Math.round(width * 9 / 16)}>
      {marks.links.map((l) => {
    const [a, b, c, d] = l.path, dir = l.side === "left" ? 1 : -1;
    return <g key={l.index}>
          <polyline points={[{ x: a.x + dir * 9, y: a.y }, b, c, d].map((p) => p.x + "," + p.y).join(" ")} />
          <path d={dir > 0 ? `M${a.x + 1} ${a.y} l9 -6 v12 Z` : `M${a.x - 1} ${a.y} l-9 -6 v12 Z`} />
        </g>;
  })}
      {marks.straight.map((l) => <line key={"s" + l.i} className="birdseye-live-straight" x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
      {marks.targets.map((t, i) => t.visible && <g key={i} className={"birdseye-live-pin" + (movable ? " movable" : "") + (roomDrag?.i === i ? " dragging" : "") + (roomDrag?.over === i ? " over" : "")} data-birdseye-pin={rows[i]?.number} transform={`translate(${t.x} ${t.y})`} role={movable ? "button" : void 0} tabIndex={movable ? 0 : -1} aria-label={movable ? scene.rooms.find((r) => r.id === rowRoomIds(info, rows, scene, order)[i])?.name + " 공간 메뉴" : void 0} onKeyDown={(e) => {
    if (movable && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      void openRoomMenu(rowRoomIds(info, rows, scene, order)[i]);
    }
  }} onPointerDown={movable ? pinDown(i) : void 0} onPointerMove={movable ? pinMove : void 0} onPointerUp={movable ? pinUp : void 0} onPointerCancel={movable ? pinUp : void 0} onClick={(e) => e.stopPropagation()}>
        {movable && <circle className="birdseye-live-grab" r="23" />}
        <circle r="16" />
        <text y="5">{rows[i]?.number}</text>
        {movable && <title>눌러서 공간 메뉴 · 끌어서 공간 옮기기</title>}
      </g>)}
      {roomDrag && roomDrag.slots.map((s) => <g key={s.row + ":" + s.col} className={"birdseye-live-slot" + (roomDrag.slot === s ? " over" : "")} data-birdseye-slot={s.row + ":" + s.col} transform={`translate(${s.x} ${s.y})`}>
        <rect x="-22" y="-12" width="44" height="24" rx="6" />
        <text y="4">여기로</text>
      </g>)}
      {roomDrag && marks.targets[roomDrag.i] && <g className="birdseye-live-roomdrag">
        <line x1={marks.targets[roomDrag.i].x} y1={marks.targets[roomDrag.i].y} x2={roomDrag.x} y2={roomDrag.y} />
        <g transform={`translate(${roomDrag.x} ${roomDrag.y})`}><circle r="13" /><text y="4">{rows[roomDrag.i]?.number}</text></g>
      </g>}
    </svg>}
    {menuRoom && menuAnchor && menuLibrary && editable && !busyRoom && <div className="sp-room-menu-layer">
      <RoomMenu point={menuAnchor} size={{ width, height: width * 9 / 16 }} placement={roomMenu.step === "template" ? "side" : "below"}>
        <SpatialRoomMenu key={menuRoom.id} scene={scene} room={menuRoom} library={menuLibrary} step={roomMenu.step} onStep={(step) => setRoomMenu({ ...roomMenu, step })} onClose={() => setRoomMenu(null)} onAction={changeRoom} />
      </RoomMenu>
    </div>}
    {busyPoint && <div className="sp-room-loading" role="status" aria-label="공간 템플릿 변경 중" style={{ left: busyPoint.x * k, top: busyPoint.y * k }}>
      <span className="spin" />배치 중…</div>}
    {bubbleDrag && <div className="birdseye-live-ghost" style={{ left: bubbleDrag.x * k, top: bubbleDrag.y * k, width: bubbles[bubbleDrag.index].w * k, height: bubbles[bubbleDrag.index].h * k }}>
      <b>{rows[bubbleDrag.index]?.number}</b>
    </div>}
    {note && <span className="birdseye-live-chip birdseye-live-note" role="status" style={{ left: box.x * k + box.w * k / 2, top: box.y * k + 10 }}>
      {note}
    </span>}
    {loadKey && !ready && !loadError && !hasPreview && <div className="birdseye-live-loading shimmer" role="status" aria-busy="true" aria-label="조감도 불러오는 중" style={{ position: "absolute", zIndex: 2, left: box.x * k, top: box.y * k, width: box.w * k, height: box.h * k, clipPath: clip }} onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
  }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => {
    e.preventDefault();
    e.stopPropagation();
  }} />}
    {modeControl && <div className="birdseye-mode-control" onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      {modeControl}
    </div>}
    {(ready || studioControl) && <div className="birdseye-canvas-controls" style={{ left: controlBox.x * k, top: controlBox.y * k, width: controlBox.w * k, height: controlBox.h * k }} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      {ready && modeControl && <div className="birdseye-canvas-top"><SpatialPointerMode mode={pointerMode} onChange={setPointerMode} /></div>}
      <div className="birdseye-canvas-bottom">
        {ready && <span className="birdseye-live-hint">{hint}</span>}
        {(asset || role) && point && point.visible !== false && <div className="birdseye-live-chip birdseye-live-selected" role="group" aria-label="오브젝트 조작">
          <span>{role || asset.name || asset.model || "오브젝트"}</span>
          {editable && (role ? <button type="button" className="btn btn-sm" disabled={!!busyRoom} onClick={() => detachPerson(attachment)}>가구에서 분리</button> : <SpatialRotationButtons onRotate={(angle) => changeObject(object.id, null, angle)} disabled={!!busyRoom} />)}
        </div>}
        {studioControl}
      </div>
    </div>}
  </div>;
}
