import {FeedbackPopup} from './feedback-popup.jsx';
import React,{forwardRef,useEffect,useLayoutEffect,useImperativeHandle,useMemo,useRef,useState} from 'react';
import { createPortal } from "react-dom";
import { planSvg } from '../domain/spatial/plan-svg.js';
import { planAnchors } from '../domain/spatial/scene.js';
import { roomCorners } from "../domain/spatial/geometry.js";
import { spatialMoveGroup } from '../domain/spatial/edit.js';
import { pickedId } from '../domain/spatial/object-state.js';
import { attachedPersonPoints, findAttachedPerson } from "../domain/spatial/people-placement-geometry.js";
import { roomDropSlots } from '../domain/spatial/room-arrangement.js';
import { loadSpatialRenderer } from '../services/spatial-renderer.js';
import { captureSpatial } from '../services/spatial.js';

// 공간 이름표(3D · 2D 모두 HTML) — 누르면 onRoomClick(roomId), 다른 공간 위로 끌어 놓으면 onRoomDrop(roomId, targetId), 빈 칸(끄는 동안 보이는 점선 자리)에 놓으면 onRoomPlace(roomId, {row, col}). roomMenu는 activeRoom 이름표 바로 아래에 뜬다.
// pointerMode: 3D에서 빈 곳을 끌 때 회전(rotate) · 이동(pan).
export const SpatialView = forwardRef(function SpatialView2({ scene, library, view = "3d", selected, highlighted = [], commandRooms = [], onSelect, onMove, onCameraEdit, onInteractiveChange, labels = true, selectionContent, selectPeople = false, disabled = false, pointerMode = "rotate", onRoomClick, onRoomDrop, onRoomPlace, activeRoom = null, roomMenu = null, roomMenuPlacement = "below", busyRoom = null }, ref) {
  const host = useRef(null), engine = useRef(null), drag = useRef(null), sceneKey = useRef(null), callbacks = useRef({});
  callbacks.current = { onSelect, onMove, onCameraEdit, disabled, highlighted, pointerMode };
  const source = useRef({ scene, library });
  source.current = { scene, library };
  const [error, setError] = useState(""), [anchors, setAnchors] = useState(null), [ready, setReady] = useState(false), [dragging, setDragging] = useState(false), [size, setSize] = useState({ width: 1, height: 1 });
  const [moduleUnavailable, setModuleUnavailable] = useState(false);
  const [fallbackLibrary, setFallbackLibrary] = useState(null), [serverPreview, setServerPreview] = useState(null);
  const useServerPreview = fallbackLibrary === library;
  useImperativeHandle(ref, () => ({ snapshot: async (options) => {
    const renderer = engine.current;
    if (!renderer) return null;
    const { scene: scene2, library: library2 } = source.current;
    const camera = renderer.cameraState();
    const snapshot2 = await captureSpatial(scene2, library2, { ...options, camera });
    if (renderer !== engine.current || source.current.scene !== scene2) throw new Error("보기가 변경되었습니다. 다시 내보내 주세요.");
    return snapshot2;
  }, cameraState: () => engine.current?.cameraState(), exportGlb: () => engine.current?.exportGlb(), anchors: () => engine.current?.anchors() }), []);
  useLayoutEffect(() => {
    const element = host.current, resize = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize((old) => old.width === width && old.height === height ? old : { width, height });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element.parentElement);
    window.addEventListener("resize", resize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);
  const key = scene.templateId + "-" + scene.scope + "-" + scene.rooms.map((r) => r.id).join(",") + "-" + scene.width + "x" + scene.depth;
  useEffect(() => {
    setError("");
    setModuleUnavailable(false);
    setFallbackLibrary(null);
    setServerPreview(null);
    setAnchors(null);
    if (view !== "3d") {
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    loadSpatialRenderer().then(({ createSpatialRenderer }) => {
      if (!active) return;
      engine.current = createSpatialRenderer(host.current, { selectPeople, onSelect: (id) => callbacks.current.onSelect?.(id), onMove: (id, patch) => callbacks.current.onMove?.(id, patch), onDrag: setDragging, onCameraEdit: onCameraEdit ? () => callbacks.current.onCameraEdit?.() : void 0, onChange: () => {
        if (active) setAnchors(engine.current?.anchors());
      }, onError: (e) => setError(e.message), onRestore: () => {
        if (active) setError("");
      } });
      engine.current.setScene(scene, library, { selectedId: selected });
      engine.current.setEditable(!callbacks.current.disabled);
      engine.current.setPointerMode?.(callbacks.current.pointerMode);
      sceneKey.current = key;
      setAnchors(engine.current.anchors());
      engine.current.setHighlighted(callbacks.current.highlighted);
      return engine.current.ready().then(() => {
        if (active) setReady(true);
      });
    }).catch((e) => {
      if (!active) return;
      if (e.code === "spatial_webgl_unavailable") {
        setFallbackLibrary(library);
        return;
      }
      setError(e.message);
      setModuleUnavailable(e.code === "spatial_module_unavailable");
    });
    return () => {
      active = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [view, library, selectPeople]);
  useEffect(() => {
    onInteractiveChange?.(view === "3d" && ready && !error && !!engine.current);
  }, [view, ready, error, onInteractiveChange]);
  useEffect(() => {
    if (view !== "3d" || !useServerPreview) return;
    let active = true;
    setError("");
    captureSpatial(scene, library, { w: 1280, h: 820, type: "image/webp", quality: 0.9 }).then((snapshot2) => {
      if (active) setServerPreview({ scene, library, snapshot: snapshot2 });
    }).catch((e) => {
      if (active) setError(e.message);
    });
    return () => {
      active = false;
    };
  }, [scene, library, view, useServerPreview]);
  useEffect(() => {
    let active = true;
    if (engine.current) {
      const renderer = engine.current;
      setReady(false);
      renderer.setScene(scene, library, { reset: sceneKey.current !== key, selectedId: selected });
      sceneKey.current = key;
      setAnchors(renderer.anchors());
      renderer.ready().then(() => {
        if (active && renderer === engine.current) setReady(true);
      }).catch((e) => {
        if (active) setError(e.message);
      });
    }
    return () => {
      active = false;
    };
  }, [scene, selected]);
  useEffect(() => engine.current?.setEditable(!disabled), [disabled]);
  useEffect(() => engine.current?.setPointerMode?.(pointerMode), [pointerMode]);
  useEffect(() => engine.current?.setHighlighted(highlighted), [highlighted]);
  useEffect(() => {
    if (!selected) return;
    const escape = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".delete-confirmation")) {
        onSelect?.(null);
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [selected, onSelect]);
  const svg = useMemo(() => view === "2d" ? planSvg(scene, library, { selected, highlighted, labels: false, interactive: !disabled, selectPeople }) : "", [scene, library, selected, highlighted, view, disabled, selectPeople]);
  const projection = planAnchors(scene), scale = Math.min(size.width / 1280, size.height / 820), ox = (size.width - 1280 * scale) / 2, oy = (size.height - 820 * scale) / 2;
  const coords = (event) => {
    const r = host.current.getBoundingClientRect(), k = Math.min(r.width / 1280, r.height / 820), offsetX = (r.width - 1280 * k) / 2, offsetY = (r.height - 820 * k) / 2;
    return { x: ((event.clientX - r.left - offsetX) / k - projection.origin[0]) / projection.scale, z: ((event.clientY - r.top - offsetY) / k - projection.origin[1]) / projection.scale };
  };
  const down = (event) => {
    if (view !== "2d" || disabled || event.button !== 0) return;
    const personId = event.target.closest("[data-attached-person]")?.getAttribute("data-attached-person");
    const id = event.target.closest("[data-object-id]")?.getAttribute("data-object-id") || event.target.closest("[data-product-pin]")?.getAttribute("data-product-pin");
    if (id) {
      drag.current = { id, personId, start: coords(event), client: { x: event.clientX, y: event.clientY }, object: scene.objects.find((o) => o.id === id), ids: spatialMoveGroup(scene, id), pointerId: event.pointerId };
      host.current.setPointerCapture(event.pointerId);
    } else onSelect?.(null);
  };
  const updateDragPreview = (d, dx = 0, dz = 0) => {
    for (const node of host.current.querySelectorAll("[data-object-id],[data-product-pin]")) {
      const id = node.getAttribute("data-object-id") || node.getAttribute("data-product-pin");
      if (!d.ids.has(id)) continue;
      if (!node.hasAttribute("data-drag-transform")) node.setAttribute("data-drag-transform", node.getAttribute("transform") || "");
      node.setAttribute("transform", `translate(${dx * projection.scale} ${dz * projection.scale}) ` + node.getAttribute("data-drag-transform"));
    }
  };
  const move = (event) => {
    const d = drag.current;
    if (!d || d.pointerId !== event.pointerId || Math.hypot(event.clientX - d.client.x, event.clientY - d.client.y) <= 5) return;
    const p = coords(event);
    d.moved = true;
    d.dx = Math.round((p.x - d.start.x) * 20) / 20;
    d.dz = Math.round((p.z - d.start.z) * 20) / 20;
    setDragging(true);
    updateDragPreview(d, d.dx, d.dz);
  };
  const finish = (event, cancel = false) => {
    const d = drag.current;
    if (!d || d.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    updateDragPreview(d);
    if (host.current.hasPointerCapture(event.pointerId)) host.current.releasePointerCapture(event.pointerId);
    if (cancel) {
      if (d.moved) onSelect?.(null);
      return;
    }
    if (d.dx || d.dz) onMove?.(d.id, { x: Math.round((d.object.x + d.dx) * 20) / 20, z: Math.round((d.object.z + d.dz) * 20) / 20 });
    onSelect?.(d.moved ? null : d.personId || pickedId(scene, d.id));
  };
  const snapshot = view === "3d" && useServerPreview && serverPreview?.scene === scene && serverPreview?.library === library ? serverPreview.snapshot : null;
  const sceneAnchors = useServerPreview ? snapshot?.anchors : anchors;
  const previewScale = snapshot ? Math.min(size.width / sceneAnchors.width, size.height / sceneAnchors.height) : 0;
  const screenPoint = (point2) => snapshot ? { x: (size.width - sceneAnchors.width * previewScale) / 2 + point2.x * previewScale, y: (size.height - sceneAnchors.height * previewScale) / 2 + point2.y * previewScale } : { x: point2.x / (sceneAnchors.width || 1) * size.width, y: point2.y / (sceneAnchors.height || 1) * size.height };
  const object = scene.objects.find((o) => o.id === selected);
  const planPoint = ([x, , z]) => ({ x: ox + (projection.origin[0] + x * projection.scale) * scale, y: oy + (projection.origin[1] + z * projection.scale) * scale });
  const point = view === "3d" ? sceneAnchors?.objects?.[selected] || sceneAnchors?.people?.[selected] : object ? planPoint([object.x, 0, object.z]) : findAttachedPerson(scene, selected) ? attachedPersonPoints(scene, Object.fromEntries(library.assets.map((a) => [a.id, a])), planPoint)[selected] : null;
  const roomPoints = view === "3d" ? sceneAnchors && Object.fromEntries(scene.rooms.flatMap((r) => {
    const p = sceneAnchors.rooms?.[r.id];
    return p ? [[r.id, screenPoint(p)]] : [];
  })) : Object.fromEntries(scene.rooms.map((r) => [r.id, { x: ox + (projection.origin[0] + r.x * projection.scale) * scale + 8, y: oy + (projection.origin[1] + r.z * projection.scale) * scale + 8 }]));
  const menuRoom = roomMenuPlacement === "side" && scene.rooms.find((r) => r.id === activeRoom);
  let menuPoint = null;
  if (menuRoom) {
    if (view === "2d") menuPoint = { x: ox + (projection.origin[0] + (menuRoom.x + menuRoom.width / 2) * projection.scale) * scale, y: oy + (projection.origin[1] + (menuRoom.z + menuRoom.depth / 2) * projection.scale) * scale, width: menuRoom.width * projection.scale * scale };
    else if (anchors && engine.current?.projectGround) {
      const corners = engine.current.projectGround(roomCorners(menuRoom));
      const xs = corners.map((p) => p.x / anchors.width * size.width), ys = corners.map((p) => p.y / anchors.height * size.height);
      menuPoint = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, width: Math.max(...xs) - Math.min(...xs) };
    }
  }
  const anchor = point && view === "3d" ? screenPoint(point) : point;
  const roomShimmers = commandRooms.flatMap((id) => {
    const room = scene.rooms.find((room2) => room2.id === id);
    if (!room) return [];
    const points = view === "2d" ? roomCorners(room).map(({ x, z }) => planPoint([x, 0, z])) : sceneAnchors?.roomFootprints?.[id]?.map(screenPoint);
    if (!points) return [];
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y), left = Math.min(...xs), top = Math.min(...ys);
    const clipPath = `polygon(${points.map((p) => `${p.x - left}px ${p.y - top}px`).join(",")})`;
    return <div key={id} className="sp-command-shimmer sp-command-room" data-command-room={id} aria-hidden="true" style={{ left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top, clipPath }} />;
  });
  const roomSlots = () => {
    if (!onRoomPlace) return [];
    const slots = roomDropSlots(scene);
    if (view !== "3d") return slots.map((s) => ({ row: s.row, col: s.col, x: ox + (projection.origin[0] + s.x * projection.scale) * scale, y: oy + (projection.origin[1] + s.z * projection.scale) * scale }));
    const projected = engine.current?.projectGround?.(slots);
    if (!projected || !anchors) return [];
    return slots.map((s, i) => ({ row: s.row, col: s.col, x: projected[i].x / (anchors.width || 1) * size.width, y: projected[i].y / (anchors.height || 1) * size.height }));
  };
  return <div className={"sp-view sp-view-" + view + (dragging ? " is-dragging" : "")} data-ready={ready || !!snapshot} data-view={view} data-highlighted-object-ids={highlighted.join(" ")}>
    <div className="sp-render-host" ref={host} onPointerDown={down} onPointerMove={move} onPointerUp={(e) => finish(e)} onPointerCancel={(e) => finish(e, true)} onLostPointerCapture={(e) => finish(e, true)}>
      {view === "2d" && <div className="sp-plan-image" dangerouslySetInnerHTML={{ __html: svg }} />}
      {snapshot && <img className="sp-render-image" src={snapshot.image} alt="3D 공간 조감도" draggable={false} />}
    </div>
    {roomShimmers}
    {labels && roomPoints && <RoomLabels corner={view === "2d"} scene={scene} points={roomPoints} shimmerLabels={snapshot && !sceneAnchors.roomFootprints ? commandRooms : []} disabled={disabled} activeRoom={activeRoom} menu={roomMenu} placement={roomMenuPlacement} menuPoint={menuPoint} onClick={onRoomClick} onDrop={onRoomDrop} onPlace={onRoomPlace} slots={roomSlots} size={size} />}
    {busyRoom && roomPoints?.[busyRoom] && <div className="sp-room-loading" role="status" aria-label={scene.rooms.find((r) => r.id === busyRoom)?.name + " 템플릿 변경 중"} style={{ left: roomPoints[busyRoom].x, top: roomPoints[busyRoom].y }}>
      <span className="spin" />배치 중…</div>}
    {selectionContent && anchor && !dragging && point?.visible !== false && <SelectionPopover key={selected} anchor={anchor} size={size}>{selectionContent}</SelectionPopover>}
    <FeedbackPopup message={view === "3d" && !ready && !snapshot && !error ? "3D 오브젝트를 배치하는 중…" : ""} kind="progress" />
    <FeedbackPopup message={view === "3d" ? error : ""} actionLabel={moduleUnavailable ? "최신 화면으로 새로고침" : void 0} onAction={() => window.location.reload()} />
  </div>;
});

function SelectionPopover({anchor,size,children}){
  const popup=useRef(null),[height,setHeight]=useState(320),[area,setArea]=useState(size);
  useLayoutEffect(()=>{
    const parent=popup.current.parentElement;
    const measure=()=>{setHeight(popup.current.offsetHeight);setArea({width:parent.clientWidth,height:parent.clientHeight});};
    measure();const observer=new ResizeObserver(measure);observer.observe(parent);observer.observe(popup.current);return()=>observer.disconnect();
  },[]);
  const width=Math.min(360,area.width-20),right=anchor.x+18,left=right+width<=area.width-10?right:Math.max(10,anchor.x-width-18),top=Math.max(10,Math.min(area.height-height-10,anchor.y+12));
  return <div ref={popup} className={'sp-object-popover dpk lim'+(width<560?' narrow':'')} role="dialog" aria-label="선택한 오브젝트 상세" aria-modal="false" style={{left,top,width,maxHeight:Math.min(480,area.height-20)}} onPointerDown={e=>e.stopPropagation()}>{children}</div>;
}

// 공간 이름표 — 누르면 메뉴, 5px 넘게 끌면 끌어 옮기기. 놓일 자리는 가장 가까운 다른 공간 이름표(자리 바꾸기) 또는 빈 칸(그 자리로 옮기기 — 배치가 바뀐다).
function RoomLabels({ scene, points, corner = false, shimmerLabels, disabled, activeRoom, menu, placement, menuPoint, onClick, onDrop, onPlace, slots, size }) {
  const [drag,setDrag]=useState(null),[anchor,setAnchor]=useState(null),start=useRef(null),layer=useRef(null);
  useLayoutEffect(() => {
    const button = activeRoom && layer.current?.querySelector(`[data-room-label="${CSS.escape(activeRoom)}"]`);
    if (!button) {
      setAnchor(null);
      return;
    }
    const r = button.getBoundingClientRect(), l = layer.current.getBoundingClientRect(), next = { x: r.left - l.left + r.width / 2, y: r.top - l.top + r.height / 2, width: r.width };
    setAnchor((old) => old && Math.abs(old.x - next.x) < 0.5 && Math.abs(old.y - next.y) < 0.5 && Math.abs(old.width - next.width) < 0.5 ? old : next);
  });
  const local=event=>{const r=layer.current.getBoundingClientRect();return {x:event.clientX-r.left,y:event.clientY-r.top};};
  const nearest=(id,p)=>{let best=null,distance=Infinity;for(const r of scene.rooms){if(r.id===id||!points[r.id])continue;const d=Math.hypot(points[r.id].x-p.x,points[r.id].y-p.y);if(d<distance){distance=d;best=r.id;}}return best;};
  const down=(event,id)=>{if(disabled||event.button!==0)return;event.stopPropagation();start.current={id,x:event.clientX,y:event.clientY,pointerId:event.pointerId,moved:false};event.currentTarget.setPointerCapture(event.pointerId);};
  const move=event=>{
    const s=start.current;if(!s||s.pointerId!==event.pointerId)return;
    if(!s.moved&&Math.hypot(event.clientX-s.x,event.clientY-s.y)<=5)return;
    s.moved=true;if(!s.slots)s.slots=scene.rooms.length>1&&onPlace?slots?.()||[]:[];
    const p=local(event),room=scene.rooms.length>1?nearest(s.id,p):null,distance=room?Math.hypot(points[room].x-p.x,points[room].y-p.y):Infinity;
    const slot=s.slots.reduce((best,item)=>{const d=Math.hypot(item.x-p.x,item.y-p.y);return d<distance&&(!best||d<best.d)?{...item,d}:best;},null);
    setDrag({id:s.id,...p,target:slot?null:room,slot,slots:s.slots});
  };
  const up=(event,cancel=false)=>{
    const s=start.current;if(!s||s.pointerId!==event.pointerId)return;start.current=null;
    if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
    if(!s.moved){if(!cancel)onClick?.(s.id);return;}
    const target=drag?.target,slot=drag?.slot;setDrag(null);if(cancel)return;
    if(slot)onPlace?.(s.id,{row:slot.row,col:slot.col});else if(target)onDrop?.(s.id,target);
  };
  const index=Object.fromEntries(scene.rooms.map((r,i)=>[r.id,i]));
  const label=r=><><b>{String(index[r.id]+1).padStart(2,'0')}</b>{r.name}</>;
  const active=activeRoom&&points[activeRoom]&&!drag?anchor:null;
  return <>
    <div className={"sp-room-labels" + (drag ? " is-room-dragging" : "")} ref={layer}>
      {scene.rooms.map((r) => {
    const p = points[r.id];
    return p && <button key={r.id} type="button" disabled={disabled} data-room-label={r.id} aria-haspopup="menu" aria-expanded={activeRoom === r.id} title={onPlace ? "눌러서 공간 메뉴 · 끌어서 빈 자리로 옮기거나 다른 공간과 자리 바꾸기" : "눌러서 공간 메뉴 · 끌어서 다른 공간과 자리 바꾸기"} className={(corner ? "is-corner " : "") + (drag?.id === r.id ? "is-dragged " : "") + (drag?.target === r.id ? "is-drop-target " : "") + (activeRoom === r.id ? "is-active " : "") + (shimmerLabels.includes(r.id) ? "sp-command-shimmer" : "")} style={{ left: p.x, top: p.y }} onPointerDown={(e) => down(e, r.id)} onPointerMove={move} onPointerUp={(e) => up(e)} onPointerCancel={(e) => up(e, true)} onClick={(e) => {
      if (e.detail === 0 && !disabled) onClick?.(r.id);
    }}>
          {label(r)}
        </button>;
  })}
      {drag?.slots.map((slot) => <span key={slot.row + ":" + slot.col} className={"sp-room-slot" + (drag.slot && drag.slot.row === slot.row && drag.slot.col === slot.col ? " is-drop-target" : "")} data-room-slot={slot.row + ":" + slot.col} aria-hidden="true" style={{ left: slot.x, top: slot.y }}>여기로</span>)}
      {drag && <div className="sp-room-drag-ghost" aria-hidden="true" style={{ left: drag.x, top: drag.y }}>
        {label(scene.rooms.find((r) => r.id === drag.id))}
      </div>}
    </div>
    {active && menu && <div className="sp-room-menu-layer">
      <RoomMenu point={menuPoint || active} size={size} placement={placement}>{menu}</RoomMenu>
    </div>}
  </>;
}
export function RoomMenu(props) {
  return props.placement === "side" ? <SideRoomMenu {...props} /> : <BelowRoomMenu {...props} />;
}
function BelowRoomMenu({ point, size, children }) {
  const box = useRef(null), [measured, setMeasured] = useState({ width: 240, height: 120 });
  useLayoutEffect(() => {
    const element = box.current, measure = () => setMeasured((old) => old.width === element.offsetWidth && old.height === element.offsetHeight ? old : { width: element.offsetWidth, height: element.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const left = Math.max(10 + measured.width / 2, Math.min(size.width - 10 - measured.width / 2, point.x)), below = point.y + 24;
  const top = below + 150 <= size.height - 8 ? below : Math.max(8, point.y - 174);
  return <div ref={box} className="sp-room-menu" role="menu" style={{ left, top, maxWidth: Math.max(180, size.width - 20), maxHeight: Math.max(80, size.height - top - 8) }} onPointerDown={(e) => e.stopPropagation()}>
    {children}
  </div>;
}
function SideRoomMenu({ point, size, children }) {
  const anchor = useRef(null), [bounds, setBounds] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      const r = anchor.current?.parentElement.getBoundingClientRect();
      if (!r) return;
      const viewport = window.visualViewport;
      const next = { x: r.left, y: r.top, sourceWidth: r.width, sourceHeight: r.height, left: viewport?.offsetLeft || 0, top: viewport?.offsetTop || 0, width: viewport?.width || window.innerWidth, height: viewport?.height || window.innerHeight };
      setBounds((old) => old && Object.keys(next).every((key) => Math.abs(old[key] - next[key]) < 0.5) ? old : next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(anchor.current.parentElement);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    window.visualViewport?.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.visualViewport?.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("scroll", measure);
    };
  }, []);
  let popup = null;
  if (bounds) {
    const scaleX = bounds.sourceWidth / size.width, scaleY = bounds.sourceHeight / size.height;
    const margin = 16, gap = 16, x = bounds.x + point.x * scaleX, y = bounds.y + point.y * scaleY, half = (point.width || 32) * scaleX / 2;
    const leftSpace = x - half - gap - bounds.left - margin, rightSpace = bounds.left + bounds.width - margin - x - half - gap;
    const right = rightSpace >= leftSpace, available = Math.max(leftSpace, rightSpace);
    const width = Math.min(500, Math.max(0, bounds.width - margin * 2), available >= 280 ? available : bounds.width - margin * 2);
    const height = Math.max(0, Math.min(760, bounds.height - margin * 2));
    const left = Math.max(bounds.left + margin, Math.min(bounds.left + bounds.width - margin - width, right ? x + half + gap : x - half - gap - width));
    const top = Math.max(bounds.top + margin, Math.min(bounds.top + bounds.height - margin - height, y - height / 2));
    popup = createPortal(<div className="sp-room-menu sp-room-menu-side" role="menu" data-placement={right ? "right" : "left"} style={{ left, top, width, height }} onPointerDown={(e) => e.stopPropagation()}>
      {children}
    </div>, document.body);
  }
  return <><span ref={anchor} aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }} />{popup}</>;
}
