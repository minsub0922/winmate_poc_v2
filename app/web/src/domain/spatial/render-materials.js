// 3D 화면의 재질 — 부품의 재질 이름(wood · fabric · metal …)이나 색(#hex)에 마감(finish)과 밝기(tone)를 입힌다.
//   무늬는 미터 단위로 되풀이된다(부품 좌표가 미터: part-geometry.js spatialMetreUv). 같은 나뭇결 · 천 짜임이 큰 가구와 작은 가구에서 같은 크기로 보인다.
//   finish: wood · fabric · leather · steel(헤어라인) · chrome · paint(분체 도장) · gloss · satin · matte · rubber · ceramic · glass · glow (색만 준 부품은 보통 광택 plain)
//   tone: -1(어둡게) ~ 1(밝게). 2D 평면도와 건물 화면은 finish · tone 을 모르고 바탕색만 쓴다.
import * as THREE from 'three';

export const MATERIAL_COLORS={body:'#f5f5f1',black:'#172b34',metal:'#606c72',silver:'#b3bfc5',screen:'#ffffff',screenOn:'#ffffff',screenOff:'#090c10',paper:'#e8e5db',leaf:'#4e7958',grille:'#b2b7b2',linen:'#f9f5eb',stone:'#dfdacd',rug:'#bdbeb1',pot:'#c9bda7',cardboard:'#b19474',glass:'#748c91',light:'#fff8d4',window:'#91bec7'};
// 이름 붙은 재질의 기본 마감
const NAMED={wood:'wood',fabric:'fabric',cushion:'fabric',linen:'linen',metal:'paint',silver:'steel',black:'satin',body:'satin',stone:'stone',rug:'rug',pot:'ceramic',cardboard:'card',paper:'matte',leaf:'leaf',glass:'glass',window:'glass',light:'glow',grille:'grille'};
// 마감 → [거칠기, 금속성, 무늬, 무늬 한 장의 크기(m)]
const FINISH={plain:[.62,.03],wood:[.58,0,'wood',[1.2,.45]],fabric:[.96,0,'fabric',[.14,.14]],leather:[.5,0,'leather',[.32,.32]],linen:[1,0,'fabric',[.1,.1]],steel:[.4,.55,'steel',[.5,.5]],chrome:[.16,.88],paint:[.46,.12],
 gloss:[.16,0],satin:[.4,0],matte:[.9,0],rubber:[.88,0],ceramic:[.3,0],stone:[.3,0,'stone',[1.2,1.2]],rug:[1,0,'rug',[.22,.22]],card:[.9,0,'card',[.3,.3]],leaf:[.55,0],grille:[.6,.1,'grille',[.2,.2]],glass:[.05,0],glow:[.6,0]};

// 마감 색을 공간 스타일의 벽 · 바닥 색 쪽으로 당기는 정도
const STYLE_PULL=.22;
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mix=(color,tone)=>{const c=new THREE.Color(color);return tone<0?c.multiplyScalar(1+tone*.75):c.lerp(new THREE.Color('#ffffff'),tone*.75);};
const channelGap=(a,b)=>Math.max(...[1,3,5].map(i=>Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16))));
const css=(c,a=1)=>`rgba(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)},${a})`;
/** 무늬 그림 — 색은 sRGB 그대로 칠한다(가운데 색이 바탕색과 같게) */
function pattern(kind,color){
  const wide=kind==='wood',W=wide?512:256,H=256,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),r=random(kind.length*7919+17),base=new THREE.Color(color);
  // Color 는 선형값을 담는다 — 캔버스에는 sRGB 로 되돌려 칠한다
  const srgb=k=>{const s=base.clone().multiplyScalar(k);s.r=Math.min(1,s.r);s.g=Math.min(1,s.g);s.b=Math.min(1,s.b);return s.convertLinearToSRGB();};
  const fill=(k,a)=>css(srgb(k),a);c.fillStyle=fill(1,1);c.fillRect(0,0,W,H);
  if(kind==='wood'){ // 결은 가로(U)로 흐른다 — 넓은 띠, 가는 결, 짧은 물관
    for(let y=0;y<H;y++){const band=Math.sin(y/H*Math.PI*2*3+1.3)*.5+Math.sin(y/H*Math.PI*2*7+.4)*.3+Math.sin(y/H*Math.PI*2*17)*.2;c.fillStyle=band>0?fill(.62,band*.11):fill(1.5,-band*.07);c.fillRect(0,y,W,1);}
    for(let i=0;i<150;i++){const y=r()*H,amp=.6+r()*2.6,waves=1+Math.floor(r()*2),phase=r()*6.28,dark=r()<.78;c.strokeStyle=dark?fill(.5,.05+r()*.13):fill(1.6,.04+r()*.08);c.lineWidth=.6+r()*1.3;
      for(const dy of [-H,0,H]){c.beginPath();for(let x=0;x<=W;x+=16){const yy=y+dy+Math.sin(x/W*Math.PI*2*waves+phase)*amp;x?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();}}
    c.strokeStyle=fill(.45,.16);c.lineWidth=.7;for(let i=0;i<420;i++){const x=r()*W,y=r()*H,l=4+r()*14;c.beginPath();c.moveTo(x,y);c.lineTo(x+l,y+(r()-.5));c.stroke();}
  }else if(kind==='fabric'){ // 씨실 · 날실 짜임과 실마다 다른 밝기
    const image=c.getImageData(0,0,W,H),d=image.data;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,weave=((x>>1)+(y>>1))%2?1.035:.955,k=weave*(.96+r()*.08);d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);}
    c.putImageData(image,0,0);
  }else if(kind==='leather'){
    for(let i=0;i<260;i++){const x=r()*W,y=r()*H,s=6+r()*26,g=c.createRadialGradient(x,y,0,x,y,s),dark=r()<.5;g.addColorStop(0,dark?fill(.7,.09):fill(1.35,.07));g.addColorStop(1,fill(1,0));c.fillStyle=g;for(const [dx,dy]of [[0,0],[W,0],[-W,0],[0,H],[0,-H]])c.fillRect(x-s+dx,y-s+dy,s*2,s*2);}
    c.strokeStyle=fill(.6,.1);c.lineWidth=.6;for(let i=0;i<700;i++){const x=r()*W,y=r()*H,a=r()*6.28,l=2+r()*5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();}
  }else if(kind==='stone'){
    for(let i=0;i<2600;i++){const x=r()*W,y=r()*H,s=.4+r()*1.3;c.fillStyle=r()<.55?fill(.72,.1+r()*.16):fill(1.3,.12+r()*.2);c.fillRect(x,y,s,s);}
    c.lineWidth=.9;for(let i=0;i<5;i++){const y=r()*H,bend=(r()-.5)*90;c.strokeStyle=fill(.6,.05+r()*.05);for(const dy of [-H,0,H]){c.beginPath();c.moveTo(0,y+dy);c.bezierCurveTo(W*.3,y+dy+bend,W*.7,y+dy-bend,W,y+dy);c.stroke();}}
  }else if(kind==='steel'){ // 헤어라인
    for(let i=0;i<620;i++){const y=r()*H,x=r()*W,l=30+r()*160;c.strokeStyle=r()<.5?fill(.72,.05+r()*.07):fill(1.3,.05+r()*.08);c.lineWidth=.5+r()*.6;for(const dx of [-W,0,W]){c.beginPath();c.moveTo(x+dx,y);c.lineTo(x+dx+l,y);c.stroke();}}
  }else if(kind==='rug'){
    const image=c.getImageData(0,0,W,H),d=image.data;for(let i=0;i<d.length;i+=4){const k=.9+r()*.2;d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);}c.putImageData(image,0,0);
  }else if(kind==='card'){
    c.strokeStyle=fill(.7,.1);c.lineWidth=1;for(let y=3;y<H;y+=8){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
  }else if(kind==='grille'){c.fillStyle='#152b3128';for(let x=0;x<W;x+=8)for(let y=0;y<H;y+=8)c.fillRect(x,y,3,3);}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;return texture;
}

// ── 벽 · 바닥의 마감 무늬(space-interiors.js 의 이름) — [캔버스 크기, 한 장의 크기(m: 가로 · 세로), 거칠기, 그리기]. 벽은 세로가 위쪽이다 ──
const noise=(c,W,H,r,amount)=>{const image=c.getImageData(0,0,W,H),d=image.data;for(let i=0;i<d.length;i+=4){const k=1-amount+r()*amount*2;d[i]=Math.min(255,d[i]*k);d[i+1]=Math.min(255,d[i+1]*k);d[i+2]=Math.min(255,d[i+2]*k);}c.putImageData(image,0,0);};
const blobs=(c,W,H,r,fill,count,size,alpha)=>{for(let i=0;i<count;i++){const x=r()*W,y=r()*H,s=size*(.5+r()),g=c.createRadialGradient(x,y,0,x,y,s),dark=r()<.5;g.addColorStop(0,dark?fill(.72,alpha):fill(1.3,alpha));g.addColorStop(1,fill(1,0));c.fillStyle=g;for(const [dx,dy]of [[0,0],[W,0],[-W,0],[0,H],[0,-H]])c.fillRect(x-s+dx,y-s+dy,s*2,s*2);}};
/** 이어 붙여도 줄눈이 한 줄로 서지 않는 널 — 줄마다 이음 자리를 다르게 두고 끝은 반대쪽으로 넘겨 그린다 */
const boards=(c,W,H,r,fill,rows,{vertical=false,gap=.5,grain=6,spread=.07}={})=>{
  const size=(vertical?W:H)/rows,length=vertical?H:W,rect=(a,b,l,t)=>vertical?c.fillRect(b,a,t,l):c.fillRect(a,b,l,t);
  for(let i=0;i<rows;i++){const joints=[r()*length*.5,length*(.5+r()*.4)].sort((a,b)=>a-b);
    joints.forEach((start,k)=>{const end=k?joints[0]+length:joints[1],tone=1-spread+r()*spread*2;
      for(const shift of [0,-length]){c.fillStyle=fill(tone,1);rect(start+shift,i*size,end-start,size);
        c.strokeStyle=fill(tone*.78,.2);c.lineWidth=.7;for(let g=0;g<grain;g++){const at=i*size+2+r()*(size-4),bend=(r()-.5)*4;c.beginPath();if(vertical){c.moveTo(at,start+shift);c.bezierCurveTo(at+bend,start+shift+(end-start)*.3,at-bend,start+shift+(end-start)*.7,at,end+shift);}else{c.moveTo(start+shift,at);c.bezierCurveTo(start+shift+(end-start)*.3,at+bend,start+shift+(end-start)*.7,at-bend,end+shift,at);}c.stroke();}
        c.fillStyle=fill(.5,gap);rect(start+shift,i*size,1.3,size);}});
    c.fillStyle=fill(.5,gap);rect(0,i*size,length,1.3);}
};
const grid=(c,W,H,r,fill,nx,ny,{spread=.02,line=.86,width=2,offset=false}={})=>{const w=W/nx,h=H/ny;
  for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){const x=i*w+(offset&&j%2?w/2:0);c.fillStyle=fill(1-spread+r()*spread*2,1);c.fillRect(x,j*h,w,h);if(x+w>W)c.fillRect(x-W,j*h,w,h);}
  c.fillStyle=fill(line,1);for(let j=0;j<ny;j++){c.fillRect(0,j*h,W,width);for(let i=0;i<nx;i++)c.fillRect(i*w+(offset&&j%2?w/2:0),j*h,width,h);}
};
const veins=(c,W,H,r,fill,count,alpha)=>{for(let i=0;i<count;i++){const y=r()*H,bend=(r()-.5)*H*.5;c.strokeStyle=fill(.62,alpha*(.5+r()));c.lineWidth=.6+r()*1.4;for(const dy of [-H,0,H]){c.beginPath();c.moveTo(0,y+dy);c.bezierCurveTo(W*.3,y+dy+bend,W*.7,y+dy-bend,W,y+dy);c.stroke();}}};
const SURFACES={
  // 바닥재
  plank:[[512,512],[1.92,1.2],.5,(c,W,H,r,f)=>boards(c,W,H,r,f,8)],
  deck:[[512,512],[2.4,.96],.75,(c,W,H,r,f)=>boards(c,W,H,r,f,8,{gap:.9,spread:.05})],
  tile:[[256,256],[1.2,1.2],.24,(c,W,H,r,f)=>grid(c,W,H,r,f,2,2)],
  'tile-small':[[256,256],[.6,.6],.3,(c,W,H,r,f)=>grid(c,W,H,r,f,2,2,{line:.8,spread:.03})],
  carpet:[[256,256],[.6,.6],1,(c,W,H,r)=>noise(c,W,H,r,.06)],
  'carpet-tile':[[256,256],[1,1],1,(c,W,H,r,f)=>{for(let j=0;j<2;j++)for(let i=0;i<2;i++){c.fillStyle=f((i+j)%2?1.012:.988,1);c.fillRect(i*W/2,j*H/2,W/2,H/2);}noise(c,W,H,r,.05);c.fillStyle=f(.82,.3);c.fillRect(0,0,W,1);c.fillRect(0,H/2,W,1);c.fillRect(0,0,1,H);c.fillRect(W/2,0,1,H);}],
  terrazzo:[[256,256],[1.2,1.2],.34,(c,W,H,r,f)=>{for(let i=0;i<1100;i++){const x=r()*W,y=r()*H,s=1+r()*3.2,t=r();c.fillStyle=t<.4?f(.78,.38):t<.75?f(1.2,.55):t<.9?'rgba(170,140,110,.3)':'rgba(120,130,135,.28)';c.beginPath();c.ellipse(x,y,s,s*(.5+r()*.5),r()*3.14,0,6.29);c.fill();}}],
  vinyl:[[256,256],[2.4,2.4],.42,(c,W,H,r,f)=>blobs(c,W,H,r,f,46,44,.05)],
  concrete:[[256,256],[3,3],.72,(c,W,H,r,f)=>{blobs(c,W,H,r,f,130,26,.06);noise(c,W,H,r,.03);c.fillStyle=f(.72,.4);c.fillRect(0,0,W,1.4);c.fillRect(0,0,1.4,H);}],
  epoxy:[[256,256],[3,3],.26,(c,W,H,r,f)=>blobs(c,W,H,r,f,30,60,.035)],
  rubber:[[256,256],[.8,.8],.86,(c,W,H,r,f)=>{for(let i=0;i<1700;i++){c.fillStyle=r()<.6?f(1.5,.5):f(.6,.5);c.fillRect(r()*W,r()*H,1.2,1.2);}}],
  raised:[[256,256],[.6,.6],.5,(c,W,H,r,f)=>{noise(c,W,H,r,.02);c.fillStyle=f(.62,.9);c.fillRect(0,0,W,2.5);c.fillRect(0,0,2.5,H);c.fillStyle=f(1.25,.5);c.fillRect(0,2.5,W,1);c.fillRect(2.5,0,1,H);}],
  marble:[[512,512],[1.6,1.6],.2,(c,W,H,r,f)=>{grid(c,W,H,r,f,2,2,{line:.9,width:1.5,spread:.015});blobs(c,W,H,r,f,40,70,.04);veins(c,W,H,r,f,12,.12);}],
  paver:[[256,256],[.8,.8],.82,(c,W,H,r,f)=>{grid(c,W,H,r,f,4,8,{offset:true,line:.72,width:1.3,spread:.05});noise(c,W,H,r,.03);}],
  asphalt:[[256,256],[1.5,1.5],.92,(c,W,H,r,f)=>{noise(c,W,H,r,.09);for(let i=0;i<500;i++){c.fillStyle=f(1.5,.4);c.fillRect(r()*W,r()*H,1.3,1.3);}}],
  grass:[[256,256],[2,2],1,(c,W,H,r,f)=>{blobs(c,W,H,r,f,60,30,.07);noise(c,W,H,r,.06);for(let i=0;i<1800;i++){const x=r()*W,y=r()*H;c.strokeStyle=r()<.5?f(.78,.35):f(1.22,.35);c.lineWidth=.8;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*3,y-2-r()*3);c.stroke();}}],
  // 벽 마감
  'wall-tile':[[256,256],[.6,.6],.26,(c,W,H,r,f)=>grid(c,W,H,r,f,4,4,{line:.88,width:1.5,spread:.012})],
  subway:[[256,128],[.4,.2],.24,(c,W,H,r,f)=>grid(c,W,H,r,f,2,2,{offset:true,line:.87,width:1.6,spread:.012})],
  slat:[[256,16],[.24,1],.6,(c,W,H,r,f)=>{for(let i=0;i<4;i++){c.fillStyle=f(.96+r()*.08,1);c.fillRect(i*64,0,64,H);c.fillStyle=f(.5,1);c.fillRect(i*64,0,7,H);c.fillStyle=f(1.25,.5);c.fillRect(i*64+7,0,2,H);}}],
  panel:[[256,16],[1,1],.5,(c,W,H,r,f)=>{c.fillStyle=f(.78,1);c.fillRect(0,0,2.2,H);c.fillStyle=f(1.2,.6);c.fillRect(2.2,0,1.2,H);}],
  'wall-concrete':[[256,256],[1.2,1.2],.82,(c,W,H,r,f)=>{blobs(c,W,H,r,f,90,30,.05);noise(c,W,H,r,.025);c.fillStyle=f(.78,.5);c.fillRect(0,0,W,1.4);c.fillRect(0,0,1.4,H);c.fillStyle=f(.6,.55);for(const [x,y]of [[64,64],[192,64],[64,192],[192,192]]){c.beginPath();c.arc(x,y,3,0,6.29);c.fill();}}],
  brick:[[256,256],[.9,.6],.9,(c,W,H,r,f)=>{grid(c,W,H,r,f,4,8,{offset:true,line:.9,width:2,spread:.045});noise(c,W,H,r,.02);}],
  acoustic:[[256,256],[.6,1.2],1,(c,W,H,r,f)=>{noise(c,W,H,r,.035);c.fillStyle=f(.9,.25);for(let x=0;x<W;x+=8)c.fillRect(x,0,1,H);c.fillStyle=f(.74,1);c.fillRect(0,0,2.5,H);c.fillStyle=f(.8,.8);c.fillRect(0,0,W,2);}],
  stripe:[[256,16],[.32,1],.9,(c,W,H,r,f)=>{const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,f(.955,1));g.addColorStop(.44,f(.955,1));g.addColorStop(.5,f(1.02,1));g.addColorStop(.94,f(1.02,1));g.addColorStop(1,f(.955,1));c.fillStyle=g;c.fillRect(0,0,W,H);}],
  stone:[[512,256],[1.2,1.2],.4,(c,W,H,r,f)=>{grid(c,W,H,r,f,1,2,{offset:true,line:.86,width:1.6,spread:.02});blobs(c,W,H,r,f,30,60,.035);veins(c,W,H,r,f,7,.07);}],
  mirror:[[256,256],[1.2,2.4],.12,(c,W,H,r,f)=>{const g=c.createLinearGradient(0,H,W,0);for(const [at,k]of [[0,.97],[.2,1.05],[.28,1.14],[.34,1.05],[.58,.98],[.66,1.1],[.7,1.02],[1,.97]])g.addColorStop(at,f(k,1));c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle=f(.7,.8);c.fillRect(0,0,1.6,H);c.fillStyle=f(1.3,.5);c.fillRect(1.6,0,1,H);}],
  wainscot:[[256,64],[.48,1],.55,(c,W,H,r,f)=>{for(let i=0;i<4;i++){const tone=.96+r()*.08;c.fillStyle=f(tone,1);c.fillRect(i*64,0,64,H);c.strokeStyle=f(tone*.8,.2);c.lineWidth=.7;for(let g=0;g<5;g++){const x=i*64+4+r()*56;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}c.fillStyle=f(.55,.6);c.fillRect(i*64,0,1.6,H);c.fillStyle=f(1.2,.35);c.fillRect(i*64+1.6,0,1,H);}}],
};
const WALL_PATTERN={paint:null,trim:null,mirror:'mirror',tile:'wall-tile',subway:'subway',slat:'slat',panel:'panel',concrete:'wall-concrete',brick:'brick',acoustic:'acoustic',stripe:'stripe',stone:'stone',wood:'wainscot'};
const PLAIN_ROUGH={paint:.9,trim:.6};
function surfaceTexture(name,color){
  const [[W,H],,,draw]=SURFACES[name],canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),r=random(name.length*104729+name.charCodeAt(0)),base=new THREE.Color(color);
  const fill=(k,a)=>{const s=base.clone().multiplyScalar(k);s.r=Math.min(1,s.r);s.g=Math.min(1,s.g);s.b=Math.min(1,s.b);return css(s.convertLinearToSRGB(),a);};
  c.fillStyle=fill(1,1);c.fillRect(0,0,W,H);draw(c,W,H,r,fill);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=8;return texture;
}

/** 화면 하나가 쓰는 재질 묶음 — get(재질, 스타일, 부품) 으로 꺼내고 dispose 로 치운다 */
export function createSpatialMaterials({screenTexture,environment}={}){
  const cache=new Map(),textures=new Map();
  const colorOf=(key,style)=>({wood:style.wood,fabric:style.fabric,cushion:style.cushion,floor:style.floor,wall:style.wall})[key]||MATERIAL_COLORS[key]||key;
  const map=(kind,color,tile)=>{const id=kind+color;if(!textures.has(id)){const t=pattern(kind,color);t.repeat.set(1/tile[0],1/tile[1]);textures.set(id,t);}return textures.get(id);};
  function get(key,style,part){
    const finish=part?.finish||NAMED[key]||'plain',tone=part?.tone||0,id=key+'|'+finish+'|'+tone+'@'+style.name;if(cache.has(id))return cache.get(id);
    const [roughness,metalness,kind,tile]=FINISH[finish]||FINISH.plain,color=mix(colorOf(key,style),tone),options={color,roughness,metalness};
    if(key==='screen'||key==='screenOn'){options.map=screenTexture(key,style);options.color=new THREE.Color('#ffffff');options.emissive=new THREE.Color(key==='screen'?'#3d7590':'#a9c9da');options.emissiveIntensity=key==='screen'?.18:.3;options.roughness=.3;}
    else if(key==='screenOff'){options.roughness=.14;}
    else if(kind){options.map=map(kind,'#'+color.getHexString(),tile);options.color=new THREE.Color('#ffffff');}
    // 금속 · 유리는 둘레가 비쳐야 제 모습이 난다 — 장면 전체의 둘레 빛(약함)보다 세게 비추도록 재질에 직접 건다
    const shine=strength=>{const map=environment?.();if(map){options.envMap=map;options.envMapIntensity=strength;}};
    if(finish==='glass'){options.transparent=true;options.opacity=key==='window'?.34:part?.finish==='glass'&&key.startsWith('#')?.42:.5;options.depthWrite=false;shine(.42);}
    if(finish==='glow'){options.emissive=new THREE.Color(key==='light'?'#fff1bf':colorOf(key,style));options.emissiveIntensity=key==='light'?.18:.55;}
    if(finish==='steel')shine(.36);
    if(finish==='chrome'){shine(.5);options.color=mix('#'+color.getHexString(),.25);}
    const material=new THREE.MeshStandardMaterial(options);cache.set(id,material);return material;
  }
  /**
   * 벽 · 바닥의 마감 — where 는 'floor' | 'wall', surface 는 [마감 이름, 색]. 색은 공간 스타일의 벽 · 바닥 색 쪽으로 조금 당긴다.
   * 무늬 좌표는 미터여야 한다(바닥은 평면의 가로 · 세로, 벽은 길이 · 높이).
   */
  function surface(where,[finish,color],style,{tone=0}={}){
    const name=where==='floor'?finish:WALL_PATTERN[finish],tint=new THREE.Color(color).lerp(new THREE.Color(where==='floor'?style.floor:style.wall),STYLE_PULL);
    // 나무 바닥이 그 공간 가구의 나무와 같은 색이면 상판이 바닥에 묻힌다 — 바닥을 밝은 원목으로
    if(where==='floor'&&(finish==='plank'||finish==='deck')&&channelGap('#'+tint.getHexString(),style.wood)<30)tint.lerp(new THREE.Color('#ffffff'),.45);
    const shade=mix('#'+tint.getHexString(),tone),hex='#'+shade.getHexString(),id=where+'|'+finish+'|'+hex;
    if(cache.has(id))return cache.get(id);
    const spec=name&&SURFACES[name],options={color:shade,roughness:spec?spec[2]:PLAIN_ROUGH[finish]??.8,metalness:0};
    if(spec){const texture=surfaceTexture(name,hex);texture.repeat.set(1/spec[1][0],1/spec[1][1]);textures.set(id,texture);options.map=texture;options.color=new THREE.Color('#ffffff');}
    const material=new THREE.MeshStandardMaterial(options);cache.set(id,material);return material;
  }
  /** 둘레의 빛을 다시 만들었을 때 — 금속 · 유리에 비치는 상을 새 것으로 바꾼다 */
  const relight=map=>{for(const m of cache.values())if(m.envMap&&m.envMap!==map){m.envMap=map;m.needsUpdate=true;}};
  return {get,surface,colorOf,relight,dispose(){for(const m of cache.values())m.dispose();cache.clear();for(const t of textures.values())t.dispose();textures.clear();}};
}
