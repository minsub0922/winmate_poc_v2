import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STYLES,roomCorners } from './geometry.js';
import { roomShell,SLAB } from './room-shell.js';
import { spatialMoveGroup } from './edit.js';
import { spatialPartGeometry,spatialPartPosition,spatialDisplayFaceGeometry,spatialMetreUv } from './part-geometry.js';
import {createSpatialMaterials} from './render-materials.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {attachedPersonId,attachedPersonPoints,peopleRenderGroups,spatialObjectAsset} from './people-placement-geometry.js';
import {productFamily} from './product-families.js';
import {stateParts,pickedId,inUse} from './object-state.js';
import {screenContent,screenCanvas,outdoorContent,pictureVariant,deviceCanvas,feedWall} from './screen-content.js';

/** 화면에 띄우는 그림 — 제품 사진이 없는 화면(screen)과 쓰는 중인 화면(screenOn). 가구 · 벽 · 바닥의 무늬는 render-materials.js 가 만든다 */
function texture(kind) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
  if(kind==='screen'){
    const g=c.createLinearGradient(0,0,256,256);g.addColorStop(0,'#143d6a');g.addColorStop(.6,'#317b98');g.addColorStop(1,'#80bca9');c.fillStyle=g;c.fillRect(0,0,256,256);
    c.fillStyle='#ffffffdd';c.font='bold 18px sans-serif';c.fillText('SAMSUNG',18,38);c.fillStyle='#ffffff33';c.fillRect(18,62,220,112);
    c.fillStyle='#ffffffbb';for(let i=0;i<3;i++)c.fillRect(18,192+i*15,140-i*23,5);
  }else{ // 쓰는 중인 화면 — 특정 앱이 아니라 켜져 있다는 것만 보인다
    c.fillStyle='#eaf3f8';c.fillRect(0,0,256,256);c.fillStyle='#2d78a8';c.fillRect(0,0,256,46);c.fillStyle='#9fcbe2';for(const [x,y]of [[18,66],[138,66],[18,146],[138,146]])c.fillRect(x,y,100,64);c.fillStyle='#2d78a8';c.fillRect(18,226,220,16);
  }
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

// 이어 붙인 화면(비디오월 · LED) — 패널마다 같은 그림을 되풀이하지 않고 한 장면을 나눠 띄운다.
function screenArrays(scene){
  const groups=new Map(),out=new Map(),byId=new Map(scene.objects.map(o=>[o.id,o]));
  for(const o of scene.objects)if(o.facing?.activity==='array'&&byId.has(o.facing.targetId)){const id=o.facing.targetId;if(!groups.has(id))groups.set(id,[byId.get(id)]);groups.get(id).push(o);}
  for(const list of groups.values()){
    const t=(list[0].rotation||0)*Math.PI/180,along=o=>Math.round((o.x*Math.cos(t)+o.z*Math.sin(t))*200)/200,steps=values=>[...new Set(values)].sort((a,b)=>a-b).filter((v,i,all)=>!i||v-all[i-1]>.02);
    const xs=steps(list.map(along)),ys=steps(list.map(o=>Math.round(o.elevation*200)/200)),at=(all,v)=>all.reduce((best,n,i)=>Math.abs(n-v)<Math.abs(all[best]-v)?i:best,0);
    for(const o of list)out.set(o.id,{col:at(xs,along(o)),row:at(ys,Math.round(o.elevation*200)/200),cols:xs.length,rows:ys.length,group:list[0].id});
  }
  return out;
}
/** 패널이 맡은 조각만 보이게 UV 를 좁힌다 — 전체 비율에 맞춰 가운데를 잘라 늘어나지 않게 한다 */
function arrayUv(geometry,{col,row,cols,rows},shape=1){
  // shape: 패널 하나의 비율 ÷ 사진의 비율 — 타일을 이어 붙인 오브젝트(asset.tile)는 낱장 사진을 넓은 면에 띄우므로 1 이 아니다
  const uv=geometry.getAttribute('uv'),wall=cols/rows*shape,cropX=Math.min(1,wall),cropY=Math.min(1,1/wall);
  for(let i=0;i<uv.count;i++)uv.setXY(i,(1-cropX)/2+(col+uv.getX(i))/cols*cropX,(1-cropY)/2+(row+uv.getY(i))/rows*cropY);
  uv.needsUpdate=true;
}
/** 이어 붙인 화면에 그 비율로 그린 그림 한 장을 나눠 띄운다(자르지 않는다) */
function arraySlice(geometry,{col,row,cols,rows}){
  const uv=geometry.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,(col+uv.getX(i))/cols,(row+uv.getY(i))/rows);uv.needsUpdate=true;
}
/** 공간에 맞는 화면을 띄우는 순서 — 공간마다 화면(이어 붙인 것은 한 묶음)을 왼쪽부터 센다 */
function screenOrders(scene,assets,arrays){
  const out=new Map(),rooms=new Map();
  for(const o of scene.objects){const a=assets[o.assetId];if(!a?.appearance?.displayFaces?.length||o.mount==='held')continue;const key=arrays.get(o.id)?.group||o.id;if(!rooms.has(o.roomId))rooms.set(o.roomId,new Map());const seen=rooms.get(o.roomId);if(!seen.has(key))seen.set(key,{key,x:o.x,z:o.z,size:(arrays.has(o.id)||a.tile?9:0)+a.size[0]});}
  // 큰 화면이 먼저(주 화면), 같은 크기는 왼쪽부터
  for(const seen of rooms.values())[...seen.values()].sort((a,b)=>b.size-a.size||a.x-b.x||a.z-b.z).forEach((s,i)=>out.set(s.key,i));
  return out;
}
// 빛의 세기 — 해(그림자) · 하늘(위아래로 고른 빛) · 반대쪽 보조광 · 방 안처럼 둘러싼 빛
const LIGHT=globalThis.__SPATIAL_LIGHT||{sun:2.15,sky:.36,fill:1.05,room:.34};
/** selectPeople: 가구에 앉거나 선 사람을 한 사람씩 고른다(고른 것의 id 는 attachedPersonId) · selectPeopleWhileReadOnly: 배치를 바꿀 수 없는 화면에서도 사람은 고를 수 있다 */
export function createSpatialRenderer(host,{selectPeople=false,selectPeopleWhileReadOnly=false,onSelect,onMove,onDrag,onChange,onCameraEdit,onError,onRestore,objectOnly=false,transparentBackground=false,pixelRatio=Math.min(window.devicePixelRatio||1,2)}={}) {
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});}
  catch(error){onError?.(error);throw new Error('이 브라우저에서 WebGL을 사용할 수 없습니다. 2D 평면도로 전환해 주세요.');}
  renderer.setPixelRatio(pixelRatio);renderer.shadowMap.enabled=!objectOnly;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
  host.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','3D 공간 조감도 · 오브젝트 드래그로 이동, 빈 공간 드래그로 회전, 휠로 확대');renderer.domElement.setAttribute('role','img');
  const world=new THREE.Scene();world.background=transparentBackground?null:new THREE.Color('#f3f5f3');
  const camera=new THREE.OrthographicCamera(-10,10,10,-10,.1,500);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minPolarAngle=.15;controls.maxPolarAngle=objectOnly?Math.PI/2:Math.PI*.47;controls.minZoom=.4;controls.maxZoom=4;
  let ground=[],current=null,library=null,model=null,resources=[],materialResources=[],selected=null,disposed=false,fit=18,width=1,height=1,pendingTextures=[],textureErrors=[],sceneGeneration=0;
  let highlightedIds=[];
  const highlightLayer=new THREE.Group();highlightLayer.userData.selectionHelper=true;world.add(highlightLayer);
  const clearHighlights=()=>{highlightLayer.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});highlightLayer.clear();};
  function setHighlighted(ids=[]){
    highlightedIds=[...new Set(ids)];clearHighlights();
    for(const object of current?.objects||[]){
      if(!highlightedIds.includes(object.id))continue;
      const source=library.assets.find(a=>a.id===object.assetId),asset=source&&spatialObjectAsset(object,source);if(!asset)continue;
      const group=new THREE.Group(),box=new THREE.BoxGeometry(...asset.size.map(n=>n+.08)),edges=new THREE.EdgesGeometry(box);
      const fill=new THREE.Mesh(box,new THREE.MeshBasicMaterial({color:'#2563eb',transparent:true,opacity:.16,depthTest:false,depthWrite:false}));
      const line=new THREE.LineSegments(edges,new THREE.LineBasicMaterial({color:'#2563eb',transparent:true,opacity:1,depthTest:false,depthWrite:false}));
      fill.renderOrder=1000;line.renderOrder=1001;group.add(fill,line);group.position.set(object.x,object.elevation+asset.size[1]/2,object.z);group.rotation.y=-(object.rotation||0)*Math.PI/180;highlightLayer.add(group);
    }
    render();
  }
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const render=()=>{if(!disposed)renderer.render(world,camera);};
  const changed=()=>{render();onChange?.();};controls.addEventListener('change',changed);
  if(onCameraEdit){
    let start;
    const pose=()=>[...camera.position.toArray(),...controls.target.toArray(),camera.zoom].join(',');
    controls.addEventListener('start',()=>{start=pose();});
    controls.addEventListener('end',()=>{if(start!==pose())onCameraEdit();});
  }
  world.add(new THREE.HemisphereLight('#ffffff','#cfcfca',LIGHT.sky));
  const sun=new THREE.DirectionalLight('#fff9ee',LIGHT.sun);sun.position.set(-14,26,18);sun.castShadow=!objectOnly;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;sun.shadow.radius=3;world.add(sun);
  const fillLight=new THREE.DirectionalLight('#dcecff',LIGHT.fill);fillLight.position.set(20,15,-12);world.add(fillLight);
  // 공간마다 스타일이 다를 수 있다 — 재질은 (재질 키 · 마감 · 스타일)로 나눠 둔다(render-materials.js).
  let environment=null,ambient=null;
  const library3=createSpatialMaterials({environment:()=>environment?.texture,screenTexture:(key,style)=>{const t=texture(key,style);materialResources.push(t);return t;}});
  const mat=(key,style,part)=>library3.get(key,style,part);
  // 둘레의 빛 둘 — 하나는 방 안처럼 사방에서 들어오는 부드러운 빛(모든 재질), 하나는 금속 · 유리에 비치는 밝은 스튜디오다.
  // 스튜디오는 밝은 천장 · 벽 · 바닥에 넓은 조명판 둘을 둔 것이다. 어두운 방을 그대로 비추면 스테인리스 · 크롬이 검게 죽는다(밝기는 1 을 넘는 값 — 조명판은 흰 벽보다 몇 배 밝다)
  function lightRoom(){
    const pmrem=new THREE.PMREMGenerator(renderer),roomLight=new RoomEnvironment();ambient=pmrem.fromScene(roomLight,.04);roomLight.dispose?.();
    world.environment=ambient.texture;world.environmentIntensity=LIGHT.room;
    const studio=new THREE.Scene(),dome=new THREE.SphereGeometry(10,24,16),p=dome.attributes.position,colors=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){const up=p.getY(i)/10,level=up>0?1.15+up*.85:1.15+up*.3;colors[i*3]=level;colors[i*3+1]=level;colors[i*3+2]=level*1.02;}
    dome.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const shell=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,toneMapped:false}),lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.2,3.15),side:THREE.DoubleSide,toneMapped:false}),panel=new THREE.PlaneGeometry(6,3.5);
    studio.add(new THREE.Mesh(dome,shell));
    for(const [x,y,z]of [[-5,6.5,4],[5.5,6,-3.5]]){const m=new THREE.Mesh(panel,lamp);m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m);}
    environment=pmrem.fromScene(studio,.03);dome.dispose();panel.dispose();shell.dispose();lamp.dispose();pmrem.dispose();
  }
  lightRoom();
  // 바닥에 닿은 자리의 옅은 그늘 — 다리 사이와 밑이 살짝 어두워야 물건이 바닥에 놓여 보인다
  const contacts=new Map();
  const grounded=(object,asset)=>!objectOnly&&(object.elevation||0)<.03&&!object.supportId&&!['wall','ceiling','surface','held'].includes(object.mount)&&asset.kind!=='rug'&&asset.size[1]>.06&&asset.assetGroup!=='people';
  function contactMaterial(w,d,pad){
    const W=w+pad*2,D=d+pad*2,key=[Math.round(w/W*20),Math.round(d/D*20)].join();
    if(!contacts.has(key)){const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d'),mx=(1-w/W)*64,mz=(1-d/D)*64;c.filter=`blur(${Math.max(4,Math.min(mx,mz)*.85)}px)`;c.fillStyle='#000';c.beginPath();c.roundRect(mx*1.15,mz*1.15,128-mx*2.3,128-mz*2.3,10);c.fill();
      const map=new THREE.CanvasTexture(canvas);contacts.set(key,new THREE.MeshBasicMaterial({color:'#20262a',alphaMap:map,transparent:true,opacity:.3,depthWrite:false}));materialResources.push(map);}
    return contacts.get(key);
  }
  const geometry=(shape,size,rotate)=>{
    let g;if(shape==='sphere')g=new THREE.SphereGeometry(size[0],10,8);
    else if(shape==='cylinder')g=new THREE.CylinderGeometry(size[0],size[2],size[1],24);
    else {const radius=Math.min(...size)*.12;g=radius>.003?new RoundedBoxGeometry(...size,1,Math.min(.025,radius)):new THREE.BoxGeometry(...size);}
    resources.push(g);return g;
  };
  const clearModel=(all=false)=>{clearHighlights();if(model){world.remove(model);model=null;}for(const r of resources)r.dispose();resources=[];if(all||!objectOnly){library3.dispose();for(const m of contacts.values())m.dispose();contacts.clear();for(const t of materialResources)t.dispose();materialResources=[];}};
  const resize=()=>{width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);renderer.setSize(width,height,false);const aspect=width/height;camera.left=-fit*aspect/2;camera.right=fit*aspect/2;camera.top=fit/2;camera.bottom=-fit/2;camera.updateProjectionMatrix();render();onChange?.();};
  const observer=new ResizeObserver(resize);observer.observe(host);
  function setScene(scene,lib,{reset=true,selectedId=null}={}) {
    current=scene;library=lib;selected=selectedId;clearModel();pendingTextures=[];textureErrors=[];const generation=++sceneGeneration;model=new THREE.Group();world.add(model);
    const style=STYLES[scene.style],assets=Object.fromEntries(lib.assets.map(a=>[a.id,a])),roomStyles=Object.fromEntries(scene.rooms.map(r=>[r.id,STYLES[r.style]||style]));
    // 무늬 좌표를 미터로 — 바닥은 가로 · 세로, 벽은 길이 · 높이(바닥에서부터)
    const flat=(x,z,w,d,material,y)=>{const g=new THREE.PlaneGeometry(w,d),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w,uv.getY(i)*d);const m=new THREE.Mesh(g,material);resources.push(g);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;model.add(m);return m;};
    const block=(b,material)=>{const g=new THREE.BoxGeometry(b.w,b.h,b.d),uv=g.attributes.uv,faces=[[b.d,b.h],[b.d,b.h],[b.w,b.d],[b.w,b.d],[b.w,b.h],[b.w,b.h]];for(let i=0;i<uv.count;i++){const [u,v]=faces[Math.floor(i/4)];uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);}
      const m=new THREE.Mesh(g,material);resources.push(g);m.position.set(b.x,b.y,b.z);m.receiveShadow=true;model.add(m);return m;};
    const span=Math.max(scene.width,scene.depth);
    if(!objectOnly&&!transparentBackground){ // 판 바깥에는 그림자를 받지 않는다 — 가장자리 가구의 그림자가 판 밖으로 삐져나오면 바닥이 한 겹 더 있거나 물건이 떨어진 것처럼 보인다
      const around=flat(scene.width/2,scene.depth/2,scene.width+span*12,scene.depth+span*12,mat('#d5dad5',style),-SLAB-.004);around.userData.outsideGround=true;around.receiveShadow=false;}
    const arrays=screenArrays(scene),used=inUse(scene),shell=objectOnly?null:roomShell(scene,assets);
    ground=(shell?.slabs||[]).map(p=>({x0:p.x-p.w/2,x1:p.x+p.w/2,z0:p.z-p.d/2,z1:p.z+p.d/2}));
    const roomCharacter=Object.fromEntries(scene.rooms.map(r=>[r.id,r.character])),orders=objectOnly?new Map():screenOrders(scene,assets,arrays),drawn=new Map();
    // 같은 성격의 방이 한 지도에 둘이면(회의실 둘) 화면 그림이 서로 다르게
    const roomVariant=id=>{const room=scene.rooms.find(r=>r.id===id),same=scene.rooms.filter(r=>r.character===room?.character);return Math.max(0,same.indexOf(room))*2;};
    if(shell){
      // 바닥은 판 한 겹 — 옆면이 보이는 두께의 판 위에 공간마다 바닥재를 깐다
      for(const slab of shell.slabs)block(slab,mat('#d9dbd6',style)).castShadow=true;
      for(const f of shell.floors)flat(f.x,f.z,f.w,f.d,library3.surface('floor',f.surface,roomStyles[f.roomId]||style),f.y);
      // 벽은 그림자를 드리우지 않는다 — 방 안과 바깥 바닥에 큰 그늘이 지면 가구가 묻힌다
      // 방 사이의 낮은 칸막이는 그림자를 드리운다 — 그러지 않으면 옆방 물건의 그림자만 칸막이를 뚫고 나와 얼룩처럼 떨어진다
      for(const w of shell.walls)block(w,library3.surface('wall',w.surface,roomStyles[w.roomId]||style)).castShadow=w.partition===true;
      for(const t of shell.trims)block(t,library3.surface('wall',t.surface,roomStyles[t.roomId]||style,{tone:t.part==='base'?-.1:t.part==='rail'?-.12:0}));
    }
    for(const object of scene.objects){
      const asset=assets[object.assetId]&&spatialObjectAsset(object,assets[object.assetId]);if(!asset)continue;
      const group=new THREE.Group();group.position.set(object.x,object.elevation,object.z);group.rotation.order='YXZ';group.rotation.set((object.tilt||0)*Math.PI/180,-(object.rotation||0)*Math.PI/180,(object.roll||0)*Math.PI/180);group.userData={objectId:object.id,roomId:object.roomId,...(asset.assetGroup==='people'?{assetId:asset.id,title:asset.name,roles:asset.roles,actors:asset.actors,composition:asset.composition,assetRevision:scene.assetRevision||lib.sourceHash}: {})};
      const recipe=asset.recipe===null?asset.parts:lib.recipes[asset.recipe||asset.kind]||asset.parts||[];
      const screens=[];
      // Unit recipes are scaled only once by the stored catalogue dimensions.
      for(const part of recipe){
        const pos=(lib.geometryVersion||1)>=2?spatialPartPosition(part,asset):part.position.map((n,i)=>n*asset.size[i]);
        // Versioned scenes retain their original geometry semantics.
        const modern=(lib.geometryVersion||1)>=2;
        const shape=modern?spatialPartGeometry(part,asset.size,asset.geometryTransform):geometry(part.shape,part.size.map((n,i)=>Math.max(.001,n*asset.size[i])));
        if(modern){spatialMetreUv(shape,part);resources.push(shape);}
        const material=asset.productId&&part.material==='screen'&&lib.geometryVersion>=6?used.has(object.id)||used.size&&asset.kind==='kiosk'?'screenOn':'screenOff':asset.productId&&part.material==='body'&&asset.appearance?.bodyColor?asset.appearance.bodyColor:part.material;
        const mesh=new THREE.Mesh(shape,mat(material,roomStyles[object.roomId]||style,part));mesh.position.set(...pos);if(!modern&&part.rotate)mesh.rotation.set(...part.rotate);
        mesh.castShadow=object.mount!=='ceiling'&&(object.mount!=='wall'||!!object.supportId);mesh.receiveShadow=true;mesh.userData={objectId:object.id};group.add(mesh);
        if(part.material==='screen')screens.push(mesh);
      }
      for(const part of stateParts(object,asset)){const shape=spatialMetreUv(spatialPartGeometry(part,[1,1,1]),part),mesh=new THREE.Mesh(shape,mat(part.material,roomStyles[object.roomId]||style,part));mesh.position.set(...part.position);mesh.castShadow=mesh.receiveShadow=true;mesh.userData={objectId:object.id};group.add(mesh);resources.push(shape);}
      for(const face of asset.appearance?.displayFaces||[]){
        const family=productFamily(asset),joined=face.face==='back'?null:arrays.get(object.id),live=(!!joined||!!asset.tile)&&family==='outled',order=orders.get(joined?.group||object.id)??0;
        // 제품 사진의 시연 화면이 공간과 어긋나는 곳(관제실의 패션 광고)은 공간에 맞는 화면을 그려 띄운다 — screen-content.js
        const shown=face.face!=='back'&&!live&&!objectOnly&&screenContent(roomCharacter[object.roomId],family,{order,width:(joined?.cols||1)*face.size[0]});
        // 실외 LED 를 이어 붙인 화면은 제품 사진이 꺼진 패널이라 늘 그려 띄운다 — 경기장은 점수판, 그 밖은 광고
        const kind=shown||(live?outdoorContent(roomCharacter[object.roomId]):null);
        const drawing=()=>{const wall=!!joined||!!asset.tile||asset.size[0]>2.4,aspect=joined?joined.cols*face.size[0]/(joined.rows*face.size[1]):face.size[0]/face.size[1],variant=order+roomVariant(object.roomId)+pictureVariant(roomCharacter[object.roomId],kind),
          // 카메라를 지켜보는 방의 이어 붙인 화면 — 낱장마다 카메라 격자(screen-content.js feedWall)
          tiles=asset.tile&&feedWall(roomCharacter[object.roomId])?[(joined?.cols||1)*asset.tile.cols,(joined?.rows||1)*asset.tile.rows]:null,id=[object.roomId,kind,order,wall,aspect.toFixed(2),tiles?.join('x')||''].join('|');if(!drawn.has(id))drawn.set(id,new THREE.CanvasTexture(screenCanvas(kind,{aspect,variant,wall,tiles})));return drawn.get(id);};
        // 타일을 이어 붙인 면 — 낱장 사이의 이음 줄을 화면 그림 위에 긋는다. 부품으로 둔 줄(꺼진 화면용)은 그림에 덮인다: 그림은 비스듬히 보이는 면에서 앞으로 당겨 그리기 때문이다.
        //   옆 · 아래에 이어 놓은 덩어리가 있으면 그 경계에도 긋는다(4 × 2 = 2 × 2 둘의 가운데 줄)
        if(asset.tile&&face.face!=='back'){
          const {cols,rows,drawnSeam:line}=asset.tile,[fw,fh]=face.size,material=new THREE.MeshBasicMaterial({color:'#15171c',toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});resources.push(material);
          const seam=(w,h,x,y)=>{const geometry=new THREE.PlaneGeometry(w,h),mesh=new THREE.Mesh(geometry,material);mesh.name='tile-seam';mesh.position.set(face.position[0]+x,face.position[1]+y,face.position[2]);mesh.userData={objectId:object.id};group.add(mesh);resources.push(geometry);};
          for(let c=joined?.col?0:1;c<cols;c++)seam(line,fh,-fw/2+c*fw/cols,0);
          for(let r=joined?.row?0:1;r<rows;r++)seam(fw,line,0,-fh/2+r*fh/rows);
        }
        const task=(kind?Promise.resolve(drawing()):new THREE.TextureLoader().loadAsync(face.image)).then(map=>{
          if(disposed||generation!==sceneGeneration){map.dispose();return;}
          map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
          const geometry=spatialDisplayFaceGeometry(face),part=joined;if(part)kind?arraySlice(geometry,part):arrayUv(geometry,part,face.photoShape);else if(!kind&&face.photoShape)arrayUv(geometry,{col:0,row:0,cols:1,rows:1},face.photoShape);
          const material=new THREE.MeshBasicMaterial({map,toneMapped:false,transparent:true,alphaTest:.02,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
          const mesh=new THREE.Mesh(geometry,material);mesh.name='product-photo-'+face.face;mesh.position.fromArray(face.position);if(face.face==='back')mesh.rotation.y=Math.PI;
          mesh.userData={objectId:object.id,displayPhoto:face.face};group.add(mesh);resources.push(map,geometry,material);render();
        }).catch(error=>{if(generation===sceneGeneration)textureErrors.push(error);});pendingTextures.push(task);
      }
      if(asset.appearance?.screenImage&&screens.length){
        const task=new THREE.TextureLoader().loadAsync(asset.appearance.screenImage).then(map=>{
          if(disposed||generation!==sceneGeneration){map.dispose();return;}
          map.colorSpace=THREE.SRGBColorSpace;
          const material=new THREE.MeshBasicMaterial({map,toneMapped:false});
          for(const screen of screens)screen.material=material;
          resources.push(map,material);render();
        }).catch(error=>{if(generation===sceneGeneration)textureErrors.push(error);});pendingTextures.push(task);
      }
      if(asset.appearance?.facade){
        // 태블릿은 앞면 전체가 제품 사진 한 장이다 — 일하는 공간에서는 배경 그림 대신 그 일의 화면을 띄운다(screen-content.js 의 tabletContent)
        const working=!objectOnly&&asset.appearance.surface!=='top'&&productFamily(asset)==='tablet'?screenContent(roomCharacter[object.roomId],'tablet'):null;
        const task=(working?Promise.resolve(new THREE.CanvasTexture(deviceCanvas(working,{aspect:asset.size[0]/asset.size[1],variant:roomVariant(object.roomId)}))):new THREE.TextureLoader().loadAsync(asset.appearance.facade)).then(map=>{
          if(disposed||generation!==sceneGeneration){map.dispose();return;}
          map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
          const top=asset.appearance.surface==='top',offset=asset.appearance.facadeOffset,geometry=new THREE.PlaneGeometry(asset.size[0],asset.size[top?2:1]),material=new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.08,side:THREE.FrontSide,toneMapped:false,...(offset!==undefined?{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}:{})});
          const face=new THREE.Mesh(geometry,material);
          if(top){face.rotation.x=-Math.PI/2;face.position.set(0,offset!==undefined?asset.size[1]+offset:asset.size[1]*1.005,0);}else face.position.set(0,asset.size[1]/2,offset!==undefined?asset.size[2]/2+offset:asset.size[2]*.505);
          face.userData={objectId:object.id};group.add(face);resources.push(map,geometry,material);render();
        }).catch(error=>{if(generation===sceneGeneration)textureErrors.push(error);});pendingTextures.push(task);
      }
      for(const occupant of peopleRenderGroups(object,scene,assets)){
        const personId=attachedPersonId(object.id,occupant.index),person=new THREE.Group();person.userData={objectId:object.id,personId,occupantRole:occupant.actor.role,roleId:occupant.actor.roleId,sourceAssetId:occupant.person.sourceAssetId,actorId:occupant.person.actorId,peopleLayoutVersion:occupant.person.version};
        for(const part of occupant.parts){
          const shape=spatialPartGeometry(part,[1,1,1]),mesh=new THREE.Mesh(shape,mat(part.material,roomStyles[object.roomId]||style,part));
          mesh.position.set(...part.position);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={objectId:object.id,personId};person.add(mesh);resources.push(shape);
        }
        if(selectPeople&&selectedId===personId){
          const bounds=new THREE.Box3();for(const mesh of person.children){mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox.clone().translate(mesh.position));}
          const line=new THREE.Box3Helper(bounds,'#267fc4');line.userData.selectionHelper=true;person.add(line);resources.push(line.geometry,line.material);
        }
        group.add(person);
      }
      if(grounded(object,asset)){const [w,,d]=asset.size,pad=Math.min(.16,Math.max(w,d)*.2),shade=new THREE.Mesh(new THREE.PlaneGeometry(w+pad*2,d+pad*2),contactMaterial(w,d,pad));resources.push(shade.geometry);shade.rotation.x=-Math.PI/2;shade.position.y=.004-object.elevation;shade.renderOrder=-1;shade.userData.contact=true;group.add(shade);}
      if(object.mount==='ceiling'){
        // 벽 위에 떠 있는 천장 제품(예전 구성)은 아래 가구를 가리지 않게 비쳐 보인다. 천장 선(벽 윗선)에 단 것은 그대로 그린다
        const wallTop=shell?.walls.find(w=>w.roomId===object.roomId&&w.side==='back')?.h;
        if(wallTop!==undefined&&(object.elevation||0)>wallTop+.15)for(const m of group.children){m.material=m.material.clone();resources.push(m.material);m.material.transparent=true;m.material.opacity=.65;}
      }
      if(selectedId===object.id){
        const edge=new THREE.EdgesGeometry(new THREE.BoxGeometry(...asset.size)),material=new THREE.LineBasicMaterial({color:'#267fc4'}),line=new THREE.LineSegments(edge,material);
        line.position.y=asset.size[1]/2;line.userData.selectionHelper=true;group.add(line);resources.push(edge,material);
      }
      model.add(group);
    }
    const extent=Math.max(scene.width,scene.depth);sun.position.set(-extent*.4,extent,extent*.65);sun.target.position.set(scene.width/2,0,scene.depth/2);world.add(sun.target);
    Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:extent*4});sun.shadow.camera.updateProjectionMatrix();
    if(reset){
      const az=(scene.camera?.azimuth??40)*Math.PI/180,el=(scene.camera?.elevation??48)*Math.PI/180;
      controls.target.set(scene.width/2,.2,scene.depth/2);camera.position.set(scene.width/2+extent*Math.sin(az)*Math.cos(el),.2+extent*Math.sin(el),scene.depth/2+extent*Math.cos(az)*Math.cos(el));
      camera.zoom=scene.camera?.zoom||1;controls.update();frameScene(el);
      if (scene.camera?.position?.length===3 && scene.camera?.target?.length===3) {
        camera.position.fromArray(scene.camera.position);controls.target.fromArray(scene.camera.target);fit=scene.camera.fit||fit;controls.update();
      }
      if(objectOnly){
        const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());
        const extent=bounds.getSize(new THREE.Vector3()).length();controls.target.copy(center);
        camera.position.copy(center).add(new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(extent*3));controls.update();camera.updateMatrixWorld();
        const corners=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
        const xs=corners.map(v=>v.x),ys=corners.map(v=>v.y),aspect=host.clientWidth/host.clientHeight;
        fit=Math.max(Math.max(...ys)-Math.min(...ys),(Math.max(...xs)-Math.min(...xs))/aspect)*1.2;camera.zoom=1;
      }
    }
    setHighlighted(highlightedIds);resize();
  }
  /** 보이는 것(바닥 · 뒤와 왼쪽 벽 · 물건)이 화면 가운데에 꽉 차게 — 앞쪽 빈 공중까지 재면 아래가 비고 위가 잘린다 */
  function frameScene(el){
    camera.updateMatrixWorld();
    const assets=new Map(library.assets.map(a=>[a.id,a])),points=[],add=(x,y,z)=>points.push(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
    // 바닥은 실제로 깐 판의 모서리로 잰다 — 빈 칸을 걷어 낸 지도가 위로 치우쳐 보이지 않게
    for(const g of ground.length?ground:[{x0:0,x1:current.width,z0:0,z1:current.depth}])for(const x of [g.x0,g.x1])for(const z of [g.z0,g.z1]){add(x,0,z);if(!objectOnly)add(x,-SLAB,z);}
    for(const r of current.rooms)if(!r.outdoor){const top=Math.max(2.4,...current.objects.filter(o=>o.roomId===r.id&&o.mount==='wall'&&assets.has(o.assetId)).map(o=>o.elevation+assets.get(o.assetId).size[1]));for(const [x,z]of [[r.x,r.z],[r.x+r.width,r.z],[r.x,r.z+r.depth]])add(x,top,z);}
    for(const o of current.objects){const a=assets.get(o.assetId);if(!a)continue;const t=(o.rotation||0)*Math.PI/180;for(const sx of [-.5,.5])for(const sz of [-.5,.5]){const x=sx*a.size[0],z=sz*a.size[2];add(o.x+x*Math.cos(t)-z*Math.sin(t),(o.elevation||0)+a.size[1],o.z+x*Math.sin(t)+z*Math.cos(t));}}
    const xs=points.map(v=>v.x),ys=points.map(v=>v.y),aspect=Math.max(1,host.clientWidth)/Math.max(1,host.clientHeight),middle=(Math.max(...ys)+Math.min(...ys))/2,lift=middle/Math.max(.2,Math.cos(el));
    fit=Math.max(Math.max(...ys)-Math.min(...ys),(Math.max(...xs)-Math.min(...xs))/aspect)*1.08;
    controls.target.y+=lift;camera.position.y+=lift;controls.update();camera.updateMatrixWorld();
  }
  const project=v=>{const p=v.clone().project(camera);return {x:(p.x+1)/2*width,y:(1-p.y)/2*height,visible:p.z>=-1&&p.z<=1};};
  function anchors(){
    if(!current)return null;camera.updateMatrixWorld();const assets=Object.fromEntries(library.assets.map(a=>[a.id,a]));
    const point=v=>project(new THREE.Vector3(...v));
    return {width,height,people:attachedPersonPoints(current,assets,point),
      roomFootprints:Object.fromEntries(current.rooms.map(r=>[r.id,roomCorners(r).map(({x,z})=>point([x,.08,z]))])),
      rooms:Object.fromEntries(current.rooms.map(r=>[r.id,project(new THREE.Vector3(r.x+r.width/2,.08,r.z+r.depth/2))])),
      objects:Object.fromEntries(current.objects.map(o=>[o.id,project(new THREE.Vector3(o.x,o.elevation+spatialObjectAsset(o,assets[o.assetId]).size[1]/2,o.z))]))};
  }
  const picked=hit=>selectPeople&&hit.object.userData.personId||pickedId(current,hit.object.userData.objectId);
  let start,drag=null,editable=true;
  const ray=e=>{const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);};
  const down=e=>{
    if(e.button!==0)return;
    // Capture before OrbitControls sees an object gesture, so the camera stays still.
    start={x:e.clientX,y:e.clientY};ray(e);
    const hit=raycaster.intersectObjects(model?.children||[],true).find(h=>h.object.userData.objectId);
    if(!editable||!hit||!onMove)return;
    e.stopImmediatePropagation();controls.enabled=false;renderer.domElement.setPointerCapture(e.pointerId);
    const object=current.objects.find(o=>o.id===hit.object.userData.objectId),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y),point=raycaster.ray.intersectPlane(plane,new THREE.Vector3());
    const ids=spatialMoveGroup(current,object.id);
    drag={object,selection:picked(hit),plane,point,dx:0,dz:0,pointerId:e.pointerId,groups:model.children.filter(g=>ids.has(g.userData.objectId)).map(g=>({group:g,position:g.position.clone()}))};
  };
  const move=e=>{
    if(!drag||e.pointerId!==drag.pointerId)return;e.stopImmediatePropagation();
    if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<=5)return;
    drag.moved=true;
    ray(e);const p=raycaster.ray.intersectPlane(drag.plane,new THREE.Vector3());if(!p||!drag.point)return;
    drag.dx=Math.round((p.x-drag.point.x)*20)/20;drag.dz=Math.round((p.z-drag.point.z)*20)/20;
    for(const {group,position} of drag.groups)group.position.set(position.x+drag.dx,position.y,position.z+drag.dz);
    onDrag?.(true);renderer.domElement.style.cursor='grabbing';render();
  };
  const finish=(e,cancel=false)=>{
    if(drag){
      if(e.pointerId!==drag.pointerId)return;
      e.stopImmediatePropagation();const d=drag;drag=null;
      for(const {group,position} of d.groups)group.position.copy(position);
      if(renderer.domElement.hasPointerCapture(e.pointerId))renderer.domElement.releasePointerCapture(e.pointerId);
      controls.enabled=true;renderer.domElement.style.cursor='';onDrag?.(false);render();
      if(!cancel){if(d.dx||d.dz)onMove?.(d.object.id,{x:Math.round((d.object.x+d.dx)*20)/20,z:Math.round((d.object.z+d.dz)*20)/20});onSelect?.(d.moved?null:d.selection);}else if(d.moved)onSelect?.(null);
    }else if(!cancel&&(editable||selectPeopleWhileReadOnly)&&start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=5){
      ray(e);const hit=raycaster.intersectObjects(model?.children||[],true).find(h=>h.object.userData.objectId);
      onSelect?.(hit&&(editable||hit.object.userData.personId)?picked(hit):null);
    }
    start=null;
  };
  const up=e=>finish(e),cancel=e=>finish(e,true);
  renderer.domElement.addEventListener('pointerdown',down,true);renderer.domElement.addEventListener('pointermove',move,true);renderer.domElement.addEventListener('pointerup',up,true);renderer.domElement.addEventListener('pointercancel',cancel,true);renderer.domElement.addEventListener('lostpointercapture',cancel,true);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();if(!disposed)onError?.(new Error('3D 그래픽 연결이 끊어졌습니다. 2D로 전환하거나 다시 열어 주세요.'));});
  // 끊겼던 연결이 돌아오면(잠자기에서 깨어남 · 화면이 16개를 넘어 오래된 것부터 끊김) 형상과 그림은 three.js 가 다시 올리지만, 그려서 만든 둘레의 빛은 비어 있다 — 다시 만들지 않으면 방이 통째로 어두워진다
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    if(disposed)return;lightRoom();library3.relight(environment.texture);
    model?.traverse(node=>{for(const m of [node.material].flat())if(m?.envMap&&m.envMap!==environment.texture){m.envMap=environment.texture;m.needsUpdate=true;}});render();onRestore?.();
  });
  const ready=async()=>{let generation;do{generation=sceneGeneration;await Promise.all(pendingTextures);}while(generation!==sceneGeneration);if(textureErrors.length)throw new AggregateError(textureErrors,'제품 이미지를 불러오지 못했습니다.');};
  const setCameraAngles=({azimuth,elevation,zoom=camera.zoom})=>{
    if(!current||![azimuth,elevation,zoom].every(Number.isFinite))return;
    const az=azimuth*Math.PI/180,el=Math.max(10,Math.min(80,elevation))*Math.PI/180,radius=Math.max(1,camera.position.distanceTo(controls.target));
    controls.target.set(current.width/2,.2,current.depth/2);
    camera.position.copy(controls.target).add(new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(radius));
    camera.zoom=Math.max(.4,Math.min(3,zoom));controls.update();frameScene(el);resize();
  };
  const setCameraState=state=>{if(!state?.position||!state?.target)return;camera.position.fromArray(state.position);controls.target.fromArray(state.target);camera.zoom=state.zoom||1;fit=state.fit||fit;controls.update();resize();};
  // 마우스 왼쪽 끌기 = 회전(rotate) 또는 이동(pan). 오른쪽 끌기는 그 반대, 휠은 확대 · 축소다. 오브젝트를 끌면 어느 쪽이든 오브젝트를 옮긴다.
  const setPointerMode=mode=>{const pan=mode==='pan';controls.mouseButtons.LEFT=pan?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;controls.mouseButtons.RIGHT=pan?THREE.MOUSE.ROTATE:THREE.MOUSE.PAN;controls.touches.ONE=pan?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;};
  return {setScene,setHighlighted,setCameraAngles,setCameraState,setPointerMode,render,anchors,ready,setEditable:value=>{editable=value;},
    // 바닥 위 점들(장면 좌표 x · z)의 화면 좌표 — 공간을 끌어 놓을 빈 칸 표시에 쓴다
    projectGround:points=>{camera.updateMatrixWorld();return points.map(p=>project(new THREE.Vector3(p.x,.08,p.z)));},
    cameraState:()=>({position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,fit}),
    async exportGlb(){
      await ready();const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
      // 화면 바탕으로 깐 넓은 바닥과 바닥에 닿은 자리의 그늘은 파일에 담지 않는다(물건만 담긴다)
      const grounds=[];model.traverse(o=>{if((o.userData.outsideGround||o.userData.contact)&&o.visible){grounds.push(o);o.visible=false;}});
      try{return await new GLTFExporter().parseAsync(model,{binary:true});}finally{for(const o of grounds)o.visible=true;}
    },
    snapshot({w=1600,h=1025,type='image/png',quality,transparentBackground:clearBackground=false,encode=true,onRender,pixelRatio=renderer.getPixelRatio()}={}){
      const helpers=[highlightLayer];highlightLayer.visible=false;model.traverse(o=>{if(o.userData.selectionHelper){helpers.push(o);o.visible=false;}});
      const background=world.background;if(clearBackground){world.background=null;model.traverse(o=>{if(o.userData.outsideGround){helpers.push(o);o.visible=false;}});}
      const old={width,height,pixelRatio:renderer.getPixelRatio()};width=w;height=h;renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);const aspect=w/h;camera.left=-fit*aspect/2;camera.right=fit*aspect/2;camera.updateProjectionMatrix();render();
      try{
        onRender?.(renderer.domElement);
        return {image:encode?renderer.domElement.toDataURL(type,quality):null,anchors:anchors(),camera:{position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom,fit}};
      }finally{world.background=background;for(const helper of helpers)helper.visible=true;width=old.width;height=old.height;renderer.setPixelRatio(old.pixelRatio);resize();}
    },
    dispose(){disposed=true;observer.disconnect();controls.removeEventListener('change',changed);controls.dispose();clearModel(true);environment.dispose();ambient.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}, // 연결을 바로 돌려준다 — 브라우저는 16개까지만 두고 그 뒤로는 쓰고 있는 화면을 끊는다
  };
}
