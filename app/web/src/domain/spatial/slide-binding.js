import { planSvg,svgData } from './plan-svg.js';
import { planAnchors } from './scene.js';
import { STYLES,pavedGround } from './geometry.js';
import { peopleRenderGroups, servingRenderParts, spatialObjectAsset } from "./people-placement-geometry.js";
import {spatialPartFootprint} from './part-plan.js';
import { spatialLegendGeometry, SPATIAL_HTML } from "../templates/spatial-layouts.js";
import { applySpatialLegend } from "./legend.js";
import { productGroupSummary } from "./product-groups.js";
import { SAMSUNG_BODY, exportFontStyle } from "../slides/proposal-fonts.js";
import {stateParts} from './object-state.js';

// 자세 묶음(actorLibrary)에는 직종마다 한 사람씩 들어 있다 — 장면에 나오는 사람만 담는다
const usedActors=(asset,scene)=>{
  if(!asset.actorLibrary)return asset;
  const used=new Set(scene.objects.flatMap(o=>(o.people||[]).filter(p=>p.sourceAssetId===asset.id).map(p=>p.actorId)));
  return {...asset,actors:asset.actors.filter(a=>used.has(a.id)),parts:asset.parts.filter(p=>used.has(p.actorId))};
};

export function embedSpatial(scene, library, { view = "2d", snapshot, roomIds, legendRows } = {}) {
    const ids = new Set(scene.objects.flatMap((o) => [o.assetId, ...(o.servings || []).map((s) => s.sourceAssetId), ...(o.people || []).flatMap((p) => [p.sourceAssetId, p.meal?.sourceAssetId].filter(Boolean))])), assets = library.assets.filter((a) => ids.has(a.id)).map((a) => usedActors(a, scene)), kinds = new Set(assets.map((a) => a.recipe || a.kind));
  return { version: 1, nativePlanVersion: scene.rooms.some((r) => r.layoutCompositionVersion >= 4) ? 2 : 1, scene: structuredClone(scene), view, library: { version: library.version, geometryVersion: library.geometryVersion, peopleLayoutVersion: library.peopleLayoutVersion, sourceHash: library.sourceHash, assets, recipes: Object.fromEntries(Object.entries(library.recipes).filter(([k]) => kinds.has(k))) }, ...snapshot ? { image: snapshot.image, anchors: snapshot.anchors, camera: snapshot.camera, renderVersion: snapshot.renderVersion } : {}, roomIds: roomIds || scene.rooms.map((r) => r.id), ...legendRows?.length ? { legendRows } : {} };
}
export function spatialSlideRows(binding) {
  const byid=Object.fromEntries(binding.library.assets.map(a=>[a.id,a]));
  if (binding.legendRows?.length) return binding.legendRows.map((row, i) => ({ ...row, number: i + 1, room: binding.scene.rooms.find((r) => r.id === row.id || r.sourceSpaceId === row.id) || binding.scene.rooms.find((r) => r.name === row.name), products: row.products || [] }));
  return (binding.roomIds || binding.scene.rooms.map((r) => r.id)).map((id) => binding.scene.rooms.find((r) => r.id === id)).filter(Boolean).map((room) => {
    const products = binding.scene.objects.filter((o) => o.roomId === room.id && byid[o.assetId]?.productId);
    return { room, products, number: binding.scene.rooms.indexOf(room) + 1, summary: productGroupSummary(products.map((o) => byid[o.assetId])) };
  });
}
// Coordinates use the exact same projection and image fit as the preview and PPT exporter.
export function spatialConnectors(binding, stage = { x: 64, y: 160, w: 820, h: 490 }, geometry = spatialLegendGeometry(spatialSlideRows(binding).length)) {
  const anchors=binding.view==='3d'?binding.anchors:{width:1280,height:820,...planAnchors(binding.scene)};
  if(!anchors?.rooms)throw new Error('조감도 투영 좌표가 없습니다. 다시 생성해 주세요.');
  const width=anchors.width||1280,height=anchors.height||820,k=Math.min(stage.w/width,stage.h/height),ox=stage.x+(stage.w-width*k)/2,oy=stage.y+(stage.h-height*k)/2;
  return spatialSlideRows(binding).map(({ room, number }, i) => {
    if (!room) return null;
    const point = anchors.rooms[room.id];
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new Error("공간 연결 좌표가 올바르지 않습니다.");
    if (point.visible === false) return null;
    const row = geometry[i];
    return { roomId: room.id, number, x1: ox + point.x * k, y1: oy + point.y * k, x2: row.x - 10, y2: row.y + 17 };
  }).filter(Boolean);
}
export function resetSpatialStage(root) {
  if (!root?.hasAttribute("data-spatial-template")) return;
  const slot = root.querySelector("[data-spatial-slot]");
  if (!slot) return;
  const template = root.ownerDocument.createElement("template");
  template.innerHTML = SPATIAL_HTML["L_SPATIAL_" + root.getAttribute("data-spatial-template").toUpperCase()] || SPATIAL_HTML.L_SPATIAL_2D;
  slot.replaceChildren(...template.content.querySelector("[data-spatial-slot]").childNodes);
  slot.removeAttribute("data-fill");
  slot.removeAttribute("data-pid");
  slot.style.removeProperty("background-image");
}
export function applySpatialBinding(root, binding, textOverrides = {}) {
  if(!binding||binding.version!==1||!root?.hasAttribute('data-spatial-template'))return;
  const slot=root.querySelector('[data-spatial-slot]');
if(!slot)return;
  slot.title='공간·제품의 위치는 공간 조감도에서 수정하세요';
  root.querySelectorAll('[data-spatial-overlay]').forEach(el=>el.remove());
  if(binding.view==='3d'&&!binding.image)throw new Error('3D 렌더 이미지가 없습니다. 3D 화면에서 다시 연결해 주세요.');
  const image=document.createElement('img');
image.src=binding.view==='3d'?binding.image:svgData(planSvg(binding.scene,binding.library,{productPins:false}));
  image.alt=binding.scene.title;
image.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
slot.replaceChildren(image);
  if(binding.view==='2d')image.setAttribute('data-spatial-plan','1');
root.__spatialBinding=binding;
  const rows=spatialSlideRows(binding),title=root.querySelector('[data-tb="1"]'),subtitle=root.querySelector('[data-tb="2"]');
  const geometry = applySpatialLegend(root, rows, textOverrides);
  if(title&&!Object.hasOwn(textOverrides,'1'))title.textContent=binding.scene.title;
  if (title) {
    const canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    c.font = "700 30px " + getComputedStyle(title).fontFamily;
    const measured = c.measureText(title.textContent).width;
    const font = measured <= 1152 ? 30 : Math.min(20, Math.max(14, Math.floor(30 * 2200 / measured)));
    title.style.fontSize = font + "px";
    title.style.lineHeight = "1.1";
    title.style.maxHeight = "44px";
    title.style.overflow = "hidden";
    title.style.whiteSpace = measured <= 1152 ? "nowrap" : "normal";
  }
  if(subtitle&&!Object.hasOwn(textOverrides,'2'))subtitle.textContent=`${binding.scene.width.toFixed(1)} × ${binding.scene.depth.toFixed(1)} m · ${binding.scene.rooms.length}개 공간 · ${binding.scene.objects.filter(o=>o.assetId.startsWith('product:')).length}개 제품 · ${binding.view.toUpperCase()}`;
  const stage = { x: parseFloat(slot.style.left), y: parseFloat(slot.style.top), w: parseFloat(slot.style.width), h: parseFloat(slot.style.height) };
  for (const c of spatialConnectors(binding, stage, geometry)) {
    const line = document.createElement("div");
    line.setAttribute("data-spatial-overlay", "1");
    line.setAttribute("data-spatial-connector", JSON.stringify(c));
    const dx = c.x2 - c.x1, dy = c.y2 - c.y1;
    line.style.cssText = `position:absolute;left:${c.x1}px;top:${c.y1}px;width:${Math.hypot(dx, dy)}px;height:0;border-top:1.5px solid #446f96;transform-origin:0 0;transform:rotate(${Math.atan2(dy, dx)}rad);pointer-events:none`;
    root.appendChild(line);
    const pin = document.createElement("div");
    pin.setAttribute("data-spatial-overlay", "1");
    pin.textContent = String(c.number);
    pin.style.cssText = `position:absolute;left:${c.x1 - 16}px;top:${c.y1 - 16}px;width:32px;height:32px;border-radius:50%;background:#1428a0;color:white;text-align:center;line-height:32px;font-size:15px;font-weight:700;box-shadow:0 0 0 2px #fff;pointer-events:none`;
    root.appendChild(pin);
  }
}
export function addNativePlan(slide, binding, stage, shapeType, fontStyle = exportFontStyle(SAMSUNG_BODY, 700)) {
  const scene=binding.scene,assets=Object.fromEntries(binding.library.assets.map(a=>[a.id,a])),anchors=planAnchors(scene),k=Math.min(stage.w/1280,stage.h/820),ox=stage.x+(stage.w-1280*k)/2,oy=stage.y+(stage.h-820*k)/2,scale=anchors.scale*k,px=1/96;
  const box=(x,z,w,d)=>({x:(ox+anchors.origin[0]*k+x*scale)*px,y:(oy+anchors.origin[1]*k+z*scale)*px,w:Math.max(.005,w*scale*px),h:Math.max(.005,d*scale*px)});
  const colors={warm:'E6DCCB',modern:'E4E8EA',premium:'D8D1C7',clinical:'E6EFEF',industrial:'BFC4C7'};
  const style=STYLES[scene.style],materials={wood:style.wood,fabric:style.fabric,cushion:style.cushion,body:'#f7f8f7',black:'#2c3a41',metal:'#8a969b',silver:'#b6c0c3',screen:'#1c6a9e',screenOff:'#090c10',paper:'#e8e5db',leaf:'#4c8061',grille:'#a4b1ad',linen:'#f6f1e5',stone:'#d4d2c6',rug:'#d2d8cd',pot:'#c6b89f',cardboard:'#bf9d75',glass:'#b8ced3',light:'#fcf9ec'};
  const polygon=(part,asset,object,name,width=.2)=>{
    const angle=(object.rotation||0)*Math.PI/180,points=spatialPartFootprint(part,asset).map(([x,z])=>[object.x+x*Math.cos(angle)-z*Math.sin(angle),object.z+x*Math.sin(angle)+z*Math.cos(angle)]);
    if(points.length<3)return;
    const x=Math.min(...points.map(p=>p[0])),z=Math.min(...points.map(p=>p[1])),w=Math.max(...points.map(p=>p[0]))-x,d=Math.max(...points.map(p=>p[1]))-z;
    const color=part.material==='body'&&asset.appearance?.bodyColor?asset.appearance.bodyColor:materials[part.material]||part.material;
    slide.addShape(shapeType.custGeom||'custGeom',{...box(x,z,w,d),points:[...points.map(p=>({x:(p[0]-x)*scale*px,y:(p[1]-z)*scale*px})),{close:true}],fill:{color:color.replace('#',''),...(object.mount==='ceiling'?{transparency:35}:{})},line:{color:'788B83',width},objectName:name});
  };
  for (const room of scene.rooms) {
    slide.addShape(shapeType.rect, { ...box(room.x, room.z, room.width, room.depth), fill: { color: room.outdoor ? pavedGround(room) ? "DFDFDA" : "DCE4D2" : colors[STYLES[room.style] ? room.style : scene.style] }, line: { color: "647877", width: 1.5 }, objectName: "space:" + room.id });
    slide.addText(room.name, { ...box(room.x + 0.16, room.z + 0.18, room.width - 0.32, 0.45), fontSize: 8, ...fontStyle, color: "254B48", margin: 0, objectName: "room-label:" + room.id });
    slide.addShape(shapeType.rect, { ...box(room.x + room.width / 2 - 0.6, room.z + room.depth - 0.04, 1.2, 0.08), fill: { color: colors[scene.style] }, line: { transparency: 100 } });
  }
  for (const o of [...scene.objects].sort((a, b) => a.elevation - b.elevation)) {
    const asset = spatialObjectAsset(o, assets[o.assetId]), [w, h, d] = asset.size, polygons = binding.nativePlanVersion === 2 || !!o.actor;
    if (!polygons) slide.addShape(["plant", "roundtable", "cassette360"].includes(asset.kind) ? shapeType.ellipse : shapeType.rect, { ...box(o.x - w / 2, o.z - d / 2, w, d), rotate: o.rotation || 0, fill: { color: asset.productId ? "B9D6E8" : asset.kind === "plant" ? "568467" : asset.kind === "rug" ? "D2D8CD" : "C3AC8F", transparency: o.mount === "ceiling" ? 35 : 0 }, line: { color: asset.productId ? "306A8B" : "7E877B", width: 0.5, dashType: o.mount === "ceiling" ? "dash" : void 0 }, objectName: o.id });
    const recipe = binding.library.recipes[asset.recipe || asset.kind] || asset.parts || [], angle = (o.rotation || 0) * Math.PI / 180;
    for (const [index, p] of [...recipe].sort((a, b) => a.position[1] - b.position[1]).entries()) {
      if (polygons) {
        polygon(p, asset, o, o.id + ":part-" + index);
        continue;
      }
      const circular = p.shape === "sphere" || p.shape === "cylinder" && !p.rotate;
      if (p.shape === "cylinder" && !circular) continue;
      const x = p.position[0] * w, z = p.position[2] * d, cx = o.x + x * Math.cos(angle) - z * Math.sin(angle), cz = o.z + x * Math.sin(angle) + z * Math.cos(angle);
      const pw = p.size[0] * w * (circular ? 2 : 1), pd = Math.max(0.012, p.size[2] * d * (circular ? 2 : 1)), color = (materials[p.material] || p.material).replace("#", "");
      slide.addShape(circular ? shapeType.ellipse : shapeType.rect, { ...box(cx - pw / 2, cz - pd / 2, pw, pd), rotate: o.rotation || 0, fill: { color }, line: { color: "788B83", width: 0.2 }, objectName: o.id + ":part-" + index });
    }
    for (const [index, p] of stateParts(o, asset).entries()) polygon(p, { size: [1, 1, 1] }, o, o.id + ":state-" + index);
    for (const occupant of peopleRenderGroups(o, scene, assets)) for (const [index, p] of occupant.parts.filter((p2) => Math.max(...p2.size) > 0.03).sort((a, b) => a.position[1] - b.position[1]).entries()) polygon(p, { size: [1, 1, 1] }, o, `${o.id}:occupant-${occupant.index}-${occupant.actor.roleId}:part-${index}`, 0.15);
    for (const [index, p] of servingRenderParts(o, assets).sort((a, b) => a.position[1] - b.position[1]).entries()) polygon(p, { size: [1, 1, 1] }, o, `${o.id}:serving-${index}`, 0.15);
  }
}
