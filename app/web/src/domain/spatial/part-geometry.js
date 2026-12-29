import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// 부품 형상 — box · cylinder · sphere · lathe · torus · curvedPanel 에 더해, 가구를 실물처럼 만드는 세 가지(미터 좌표 자산에서 쓴다):
//   soft    푹신한 상자. radius 모서리 둥글기 · crown 윗면이 가운데로 부푸는 높이 · belly 옆면 부풂 · quilt{face,a,b,depth} 누빔
//   tube    굽은 관. path 가운데 선의 점들(부품 위치 기준) · radius 굵기 · bend 꺾이는 곳의 굽힘 반경 · closed
//   extrude 옆모습(또는 평면 모양)을 밀어 낸 것. profile 다각형 · axis 미는 방향(x·y·z) · depth 두께 · bevel 모서리 둥글기
//   cylinder 에는 top(윗지름 비율, 0 이면 뿔) · sides(각기둥) 를 줄 수 있다.
// 새 형상도 position 은 가운데, size 는 차지하는 크기다 — 형상을 모르는 곳(건물 화면 · 평면도)은 상자로 다룬다.

const HALF_PI=Math.PI/2;
/** 푹신한 상자 — 모서리 띠에만 분할을 모아 둥글리고, 윗면(또는 앞면)을 부풀리거나 누빈다 */
function softGeometry(part){
  const [w,h,d]=part.size,half=[w/2,h/2,d/2],r=Math.max(.002,Math.min(part.radius??.03,w/2-.0005,h/2-.0005,d/2-.0005)),crown=part.crown||0,belly=part.belly||0,quilt=part.quilt,band=part.round??3;
  const face=quilt?.face==='front'?2:1,cells=[0,0,0];
  if(quilt){const [a,b]=face===1?[0,2]:[0,1];cells[a]=quilt.a||0;cells[b]=quilt.b||0;}
  // 축마다 분할 — 가운데는 부풂 · 누빔이 있을 때만 잘게, 양 끝 띠(band)는 모서리를 둥글린다
  const inner=i=>{const length=2*(half[i]-r);if(length<=.001)return 1;if(cells[i])return Math.min(48,cells[i]*4);return (crown&&i!==1)||(belly&&i===1)?Math.max(2,Math.min(12,Math.ceil(length/.09))):1;};
  const table=[0,1,2].map(i=>{const n=inner(i),total=n+2*band,H=half[i]-r,out=[];
    for(let k=0;k<=total;k++)out.push(k<band?{q:-H,a:(band-k)/band,s:-1}:k>total-band?{q:H,a:(k-(total-band))/band,s:1}:{q:-H+(k-band)/n*2*H,a:0,s:0});
    return out;});
  const seg=table.map(t=>t.length-1),g=new THREE.BoxGeometry(1,1,1,seg[0],seg[1],seg[2]),pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,v=[0,0,0],n=[0,0,0],q=[0,0,0];
  // 윗면(앞면)의 높이 변화(미터) — 가운데로 부푸는 것과 누빔의 골. 기울기는 양옆을 조금씩 재어 얻는다(골의 음영이 살아야 누빔이 보인다)
  const fa=cells[0],fb=cells[face===1?2:1],groove=quilt?quilt.depth??.012:0,wave=(t,c)=>c?Math.pow(Math.abs(Math.sin(Math.PI*c*(t+1)/2)),.55):1;
  const rise=(tx,tz)=>crown*(1-tx*tx)*(1-tz*tz)-(quilt?groove*(1-wave(tx,fa)*wave(tz,fb)):0),EPS=.004;
  const bump=(x,z,hx,hz)=>{const tx=hx>0?Math.max(-1,Math.min(1,x/hx)):0,tz=hz>0?Math.max(-1,Math.min(1,z/hz)):0;
    return [rise(tx,tz),hx>0?(rise(Math.min(1,tx+EPS),tz)-rise(Math.max(-1,tx-EPS),tz))/(2*EPS*hx):0,hz>0?(rise(tx,Math.min(1,tz+EPS))-rise(tx,Math.max(-1,tz-EPS)))/(2*EPS*hz):0];};
  for(let i=0;i<pos.count;i++){
    const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],fn=[nor.getX(i),nor.getY(i),nor.getZ(i)],m=Math.abs(fn[0])>.5?0:Math.abs(fn[1])>.5?1:2;
    for(let j=0;j<3;j++){const e=table[j][Math.round((p[j]+.5)*seg[j])];if(j===m){q[j]=Math.sign(fn[j])*(half[j]-r);n[j]=Math.sign(fn[j]);}else{q[j]=e.q;n[j]=e.s*Math.tan(e.a*Math.PI/4);}}
    const length=Math.hypot(n[0],n[1],n[2]);for(let j=0;j<3;j++){n[j]/=length;v[j]=q[j]+n[j]*r;}
    // 윗면 부풂 · 누빔(앞면 누빔은 z 쪽으로)
    if((crown||quilt)&&(face===1?n[1]>0:n[2]>0)){
      if(face===1){const [dy,gx,gz]=bump(q[0],q[2],half[0]-r,half[2]-r),k=n[1];v[1]+=dy*k;n[0]-=gx*k;n[2]-=gz*k;}
      else{const [dz,gx,gy]=bump(q[0],q[1],half[0]-r,half[1]-r),k=n[2];v[2]+=dz*k;n[0]-=gx*k;n[1]-=gy*k;}
    }
    if(belly&&half[1]>r){const t=q[1]/(half[1]-r),side=Math.hypot(n[0],n[2]);if(side>.001){const push=belly*(1-t*t);v[0]+=n[0]*push;v[2]+=n[2]*push;}}
    const nl=Math.hypot(n[0],n[1],n[2])||1;pos.setXYZ(i,v[0],v[1],v[2]);nor.setXYZ(i,n[0]/nl,n[1]/nl,n[2]/nl);
    // 미터 단위 무늬 좌표 — 면마다 그 면에 펼친다(결은 긴 쪽으로)
    const [a,b]=m===0?[2,1]:m===1?[0,2]:[0,1],long=half[a]>=half[b];uv.setXY(i,long?v[a]:v[b],long?v[b]:v[a]);
  }
  g.userData.metreUv=true;pos.needsUpdate=nor.needsUpdate=uv.needsUpdate=true;return g;
}

/** 굽은 관 — 곧은 구간은 고리 두 개, 꺾이는 곳만 잘게 나눈다 */
function tubeGeometry(part){
  const r=part.radius??.012,points=part.path.map(p=>new THREE.Vector3(...p)),closed=!!part.closed,bend=part.bend??r*3.2,radial=part.radial??(r>=.018?12:8),count=points.length,line=[];
  const corner=(prev,cur,next)=>{
    const a=prev.clone().sub(cur),b=next.clone().sub(cur),la=a.length(),lb=b.length();if(la<1e-6||lb<1e-6){line.push(cur.clone());return;}
    const t=Math.min(bend,la/2,lb/2),turn=Math.PI-a.angleTo(b);if(turn<.02||t<1e-5){line.push(cur.clone());return;}
    const p0=cur.clone().addScaledVector(a.normalize(),t),p2=cur.clone().addScaledVector(b.normalize(),t),steps=Math.max(2,Math.ceil(turn/(Math.PI/9)));
    for(let i=0;i<=steps;i++){const u=i/steps,k=1-u;line.push(new THREE.Vector3().addScaledVector(p0,k*k).addScaledVector(cur,2*k*u).addScaledVector(p2,u*u));}
  };
  if(closed)for(let i=0;i<count;i++)corner(points[(i-1+count)%count],points[i],points[(i+1)%count]);
  else{line.push(points[0].clone());for(let i=1;i<count-1;i++)corner(points[i-1],points[i],points[i+1]);line.push(points[count-1].clone());}
  const centre=line.filter((p,i)=>!i||p.distanceTo(line[i-1])>1e-5);if(closed&&centre.length>2&&centre[0].distanceTo(centre.at(-1))<1e-5)centre.pop();
  const m=centre.length,tangent=i=>{const a=centre[closed?(i-1+m)%m:Math.max(0,i-1)],b=centre[closed?(i+1)%m:Math.min(m-1,i+1)];return b.clone().sub(a).normalize();};
  const tangents=centre.map((_,i)=>tangent(i)),axis=Math.abs(tangents[0].y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0),normals=[new THREE.Vector3().crossVectors(tangents[0],axis).normalize()],spin=new THREE.Quaternion();
  for(let i=1;i<m;i++){const next=normals[i-1].clone().applyQuaternion(spin.setFromUnitVectors(tangents[i-1],tangents[i]));normals.push(next.addScaledVector(tangents[i],-next.dot(tangents[i])).normalize());}
  if(closed&&m>2){ // 한 바퀴 돌아온 틀이 처음과 어긋난 만큼을 고르게 나눠 푼다
    const back=normals[m-1].clone().applyQuaternion(spin.setFromUnitVectors(tangents[m-1],tangents[0])),twist=Math.atan2(new THREE.Vector3().crossVectors(back,normals[0]).dot(tangents[0]),back.dot(normals[0]));
    for(let i=1;i<m;i++)normals[i].applyQuaternion(spin.setFromAxisAngle(tangents[i],twist*i/m));
  }
  const position=[],normal=[],uv=[],index=[],rings=closed?m+1:m;let along=0;
  for(let k=0;k<rings;k++){const i=k%m;if(k)along+=centre[i].distanceTo(centre[(k-1)%m]);const N=normals[i],B=new THREE.Vector3().crossVectors(tangents[i],N);
    for(let j=0;j<=radial;j++){const t=j/radial*Math.PI*2,c=Math.cos(t),s=Math.sin(t),nx=N.x*c+B.x*s,ny=N.y*c+B.y*s,nz=N.z*c+B.z*s;position.push(centre[i].x+nx*r,centre[i].y+ny*r,centre[i].z+nz*r);normal.push(nx,ny,nz);uv.push(along,j/radial*Math.PI*2*r);}}
  for(let k=0;k<rings-1;k++)for(let j=0;j<radial;j++){const a=k*(radial+1)+j,b=a+radial+1;index.push(a,a+1,b,b,a+1,b+1);}
  if(!closed)for(const [i,sign]of [[0,-1],[m-1,1]]){ // 양 끝 마개
    const base=position.length/3,t=tangents[i],N=normals[i],B=new THREE.Vector3().crossVectors(t,N);position.push(centre[i].x,centre[i].y,centre[i].z);normal.push(t.x*sign,t.y*sign,t.z*sign);uv.push(0,0);
    for(let j=0;j<=radial;j++){const a=j/radial*Math.PI*2,c=Math.cos(a),s=Math.sin(a);position.push(centre[i].x+(N.x*c+B.x*s)*r,centre[i].y+(N.y*c+B.y*s)*r,centre[i].z+(N.z*c+B.z*s)*r);normal.push(t.x*sign,t.y*sign,t.z*sign);uv.push(c*r,s*r);}
    for(let j=0;j<radial;j++)sign>0?index.push(base,base+1+j,base+2+j):index.push(base,base+2+j,base+1+j);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);
  g.userData.metreUv=true;return g;
}

/** 꺾인 곳만 각지게 두고 나머지는 매끈하게 — 굽은 옆모습을 밀어 낸 면이 면마다 끊겨 보이지 않게 한다 */
function creaseNormals(g,degrees=38){
  const p=g.attributes.position,count=p.count,faces=[],byPoint=new Map(),limit=Math.cos(degrees*Math.PI/180),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const key=i=>Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);
  for(let i=0;i<count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const n=b.clone().sub(a).cross(c.clone().sub(a));faces.push(n);
    for(let k=0;k<3;k++){const id=key(i+k);if(!byPoint.has(id))byPoint.set(id,[]);byPoint.get(id).push(i/3);}}
  const normal=new Float32Array(count*3),sum=new THREE.Vector3();
  for(let i=0;i<count;i++){const own=faces[Math.floor(i/3)],length=own.length();sum.set(0,0,0);
    if(length>0)for(const f of byPoint.get(key(i))){const other=faces[f],l=other.length();if(l>0&&own.dot(other)/(length*l)>=limit)sum.add(other);}
    if(sum.lengthSq()===0)sum.copy(own);sum.normalize();normal[i*3]=sum.x;normal[i*3+1]=sum.y;normal[i*3+2]=sum.z;}
  g.setAttribute('normal',new THREE.BufferAttribute(normal,3));return g;
}
function extrudeGeometry(part){
  const depth=part.depth,bevel=Math.max(0,Math.min(part.bevel||0,depth/2-.0005)),shape=new THREE.Shape(part.profile.map(([u,v])=>new THREE.Vector2(u,v)));
  for(const hole of part.holes||[])shape.holes.push(new THREE.Path(hole.map(([u,v])=>new THREE.Vector2(u,v))));
  let g=new THREE.ExtrudeGeometry(shape,{depth:depth-2*bevel,steps:1,curveSegments:6,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2});
  g.translate(0,0,-(depth-2*bevel)/2);
  if(part.axis==='y')g.rotateX(HALF_PI);else if((part.axis||'x')==='x')g.rotateY(-HALF_PI);
  if(g.index)g=g.toNonIndexed();
  return creaseNormals(g,part.crease??38);
}

/** 무늬 좌표를 미터로 — 면에 펼치고(결은 부품의 긴 쪽), 둥근 것은 둘레와 길이로 편다. 재질의 무늬가 물건 크기와 상관없이 같은 크기로 보인다 */
export function spatialMetreUv(geometry,part){
  if(geometry.userData.metreUv)return geometry;
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;if(!p||!n||!uv)return geometry;
  geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
  const flat=i=>{const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),m=ax>ay&&ax>az?0:ay>=az?1:2,[a,b]=m===0?[2,1]:m===1?[0,2]:[0,1],c=[p.getX(i),p.getY(i),p.getZ(i)],long=size[a]>=size[b];uv.setXY(i,long?c[a]:c[b],long?c[b]:c[a]);};
  if(['cylinder','lathe','sphere','torus'].includes(part?.shape)){ // 둥근 면 — 원래 좌표(둘레 0~1 · 높이 0~1)를 길이로 바꾸고 결을 축 쪽으로 돌린다. 평평한 윗면 · 밑면은 그대로 펼친다
    const axis=size.indexOf(Math.max(...size)),round=Math.PI*(size[0]+size[1]+size[2]-size[axis])/2,length=size[axis],axial=i=>Math.abs([n.getX(i),n.getY(i),n.getZ(i)][part.rotate?axis:1]);
    for(let i=0;i<uv.count;i++){if(axial(i)>.75){flat(i);continue;}const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,v*length,u*round);}
  }else for(let i=0;i<uv.count;i++)flat(i);
  uv.needsUpdate=true;geometry.userData.metreUv=true;return geometry;
}

// Rotate a normalized part BEFORE scaling x/y/z to physical dimensions.
// Cylinder radii on x and z are independent; rotating a metre-scaled cylinder
// would turn a shallow grille into a protruding drum on a tall appliance.
export function spatialPartGeometry(part,dimensions,transform){
  let geometry;
  if(part.shape==='box'&&part.physicalCornerRadius!==undefined&&!(part.rotate||[]).some(Boolean)){
    const size=part.size.map((n,i)=>n*dimensions[i]*(transform?.scale[i]??1)),radius=Math.min(part.physicalCornerRadius,...size.map(n=>n/2));
    return radius>0?new RoundedBoxGeometry(...size,3,radius):new THREE.BoxGeometry(...size);
  }
  if(part.shape==='lathe')geometry=new THREE.LatheGeometry(part.profile.map(([r,y])=>new THREE.Vector2(r,y)),48).scale(...part.size);
  else if(part.shape==='torus')geometry=new THREE.TorusGeometry(.8,.2,12,48).scale(...part.size);
  else if(part.shape==='sphere')geometry=new THREE.SphereGeometry(1,part.segments?.[0]??16,part.segments?.[1]??12).scale(...part.size); // segments: 잎처럼 납작하고 작은 것은 적게
  else if(part.shape==='cylinder'){
    if(part.top===undefined&&!part.sides)geometry=new THREE.CylinderGeometry(1,1,1,32).scale(...part.size);
    else{ // 위가 가는 다리 · 뿔 · 각기둥
      const sides=part.sides||32,flat=part.sides?1/Math.cos(Math.PI/sides):1;geometry=new THREE.CylinderGeometry((part.top??1)*flat,flat,1,sides,1,false,sides===4?Math.PI/4:0); // 각기둥은 size 가 면까지의 거리
      if(sides<=8){geometry=geometry.toNonIndexed();geometry.computeVertexNormals();}
      geometry.scale(...part.size);
    }
  }
  else if(part.shape==='soft')geometry=softGeometry(part);
  else if(part.shape==='tube')geometry=tubeGeometry(part);
  else if(part.shape==='extrude')geometry=extrudeGeometry(part);
  else if(part.shape==='curvedPanel'){
    const [w,h,d]=part.size,curve=part.curve||.12,points=[];
    const bend=x=>part.arc?(part.arc.radius-Math.sqrt(Math.max(0,part.arc.radius**2-(x*part.arc.width)**2)))/part.arc.depth:curve*(1-4*x*x);
    for(let i=0;i<=40;i++){const x=i/40-.5;points.push(new THREE.Vector2(x*w,bend(x)));}
    for(let i=40;i>=0;i--){const x=i/40-.5;points.push(new THREE.Vector2(x*w,bend(x)-d));}
    geometry=new THREE.ExtrudeGeometry(new THREE.Shape(points),{depth:h,bevelEnabled:false,steps:1});
    geometry.rotateX(Math.PI/2).translate(0,h/2,0);
  }else if(part.shape==='box'){
    const radius=Math.min(Math.min(...part.size)/2,part.cornerRadius??Math.min(.018,Math.min(...part.size)*.08));
    // 모서리 분할은 둥글기만큼만 — 몇 밀리미터의 굴림에 다섯 겹을 쓰면 문짝 하나가 삼각형 천 개를 넘는다.
    // 돌려 놓은 상자는 분할 수에 따라 차지하는 크기가 조금 달라지므로(자산 크기가 흔들린다) 예전 분할 그대로 둔다
    const turned=(part.rotate||[]).some(Boolean);
    geometry=new RoundedBoxGeometry(...part.size,!part.cornerRadius?2:turned?5:radius<=.008?2:radius<=.03?3:4,radius);
  }else throw new Error('지원하지 않는 공간 부품 형상: '+part.shape);
  if(part.rotate){const matrix=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...part.rotate));geometry.applyMatrix4(matrix);}
  geometry.scale(...dimensions.map((n,i)=>n*(transform?.scale[i]??1)));
  return geometry;
}

export function spatialDisplayFaceGeometry(face){
  if(!face.curvatureRadius)return new THREE.PlaneGeometry(...face.size);
  const [w,h]=face.size,r=face.curvatureRadius,positions=[],uv=[],indices=[],segments=48;
  for(let row=0;row<2;row++)for(let i=0;i<=segments;i++){
    const x=(i/segments-.5)*w,z=(r-Math.sqrt(Math.max(0,r*r-x*x)))*(face.bendSign||1);
    positions.push(x,(.5-row)*h,z);uv.push(i/segments,1-row);
  }
  for(let i=0;i<segments;i++){const a=i,b=i+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function spatialPartPosition(part,asset){
  return part.position.map((n,i)=>(n+(asset.geometryTransform?.offset[i]??0))*(asset.geometryTransform?.scale[i]??1)*asset.size[i]);
}

export function spatialRecipeTransform(parts){
  const bounds=new THREE.Box3();
  for(const part of parts){const g=spatialPartGeometry(part,[1,1,1]);g.computeBoundingBox();bounds.union(g.boundingBox.translate(new THREE.Vector3(...part.position)));g.dispose();}
  const size=bounds.getSize(new THREE.Vector3()).toArray(),center=bounds.getCenter(new THREE.Vector3()).toArray();
  return {scale:size.map(n=>1/n),offset:[-center[0],-bounds.min.y,-center[2]]};
}
