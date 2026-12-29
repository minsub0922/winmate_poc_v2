// Top projection uses the same normalized coordinates and rotation-before-scale
// convention as Three.js, without loading WebGL into the SVG renderer.
export function spatialPartFootprint(part,asset){
  const points=[],[w,h,d]=part.size;
  let outline=false; // 볼록 껍질로 뭉개지 않고 모양 그대로 그리는 것 — 평면 모양을 밀어 낸 판, 굽은 관
  if(part.shape==='extrude'){
    const half=part.depth/2,axis=part.axis||'x';outline=axis==='y';
    for(const [u,v]of part.profile)for(const t of outline?[0]:[-half,half])points.push(axis==='x'?[t,v,u]:axis==='y'?[u,t,v]:[u,v,t]);
  }else if(part.shape==='tube'){
    // 관이 지나는 길을 굵기만큼 벌려 한 바퀴 — 닫힌 관은 고리 모양 그대로 남는다
    const r=part.radius||.012,path=(part.closed?[...part.path,part.path[0]]:part.path).filter((p,i,all)=>!i||Math.hypot(p[0]-all[i-1][0],p[2]-all[i-1][2])>1e-4),left=[],right=[];
    for(let i=0;i<path.length;i++){const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*r,nz=dx/l*r;left.push([path[i][0]+nx,path[i][1],path[i][2]+nz]);right.push([path[i][0]-nx,path[i][1],path[i][2]-nz]);}
    if(path.length>1){outline=true;points.push(...left,...right.reverse());}
    else for(let i=0;i<12;i++){const t=i*Math.PI/6;points.push([(path[0]?.[0]||0)+Math.cos(t)*r,0,(path[0]?.[2]||0)+Math.sin(t)*r]);}
  }else if(part.shape==='lathe'){
    for(const [r,y]of part.profile)for(let i=0;i<48;i++){const angle=i*Math.PI/24;points.push([Math.cos(angle)*r*w,y*h,Math.sin(angle)*r*d]);}
  }else if(part.shape==='torus'){
    for(let i=0;i<48;i++)for(let j=0;j<12;j++){const angle=i*Math.PI/24,t=j*Math.PI/6,r=.8+.2*Math.cos(t);points.push([Math.cos(angle)*r*w,Math.sin(angle)*r*h,.2*Math.sin(t)*d]);}
  }else if(part.cornerRadius){
    const radius=Math.min(part.cornerRadius,w/2,h/2,d/2);
    for(const sx of [-1,1])for(const sz of [-1,1])for(const y of [-h/2,h/2])for(let i=0;i<=12;i++){const a=i*Math.PI/24;points.push([sx*(w/2-radius+Math.cos(a)*radius),y,sz*(d/2-radius+Math.sin(a)*radius)]);}
  }else if(part.shape==='cylinder'){
    // 각기둥(sides)은 그 각 수대로 — size 는 면까지의 거리다. 위가 넓은 것(top > 1)은 윗지름이 평면에 보인다
    const sides=part.sides||32,flat=(part.sides?1/Math.cos(Math.PI/sides):1)*Math.max(1,part.top??1),turn=sides===4?Math.PI/4:0;
    for(const y of [-h/2,h/2])for(let i=0;i<sides;i++){const t=turn+i*Math.PI*2/sides;points.push([Math.sin(t)*w*flat,y,Math.cos(t)*d*flat]);}
  }else if(part.shape==='sphere'){
    for(let i=0;i<32;i++){const t=i*Math.PI/16;points.push([Math.cos(t)*w,0,Math.sin(t)*d]);}
  }else if(part.shape==='curvedPanel'){
    for(let i=0;i<=40;i++){const x=i/40-.5,z=part.arc?(part.arc.radius-Math.sqrt(Math.max(0,part.arc.radius**2-(x*part.arc.width)**2)))/part.arc.depth:(part.curve||.12)*(1-4*x*x);points.push([x*w,0,z],[x*w,0,z-d]);}
  }else for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])for(const z of [-d/2,d/2])points.push([x,y,z]);
  const rotate=([x,y,z])=>{
    const [rx,ry,rz]=part.rotate||[0,0,0];
    [x,y]=[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz)];
    [x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];
    [y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];
    const t=asset.geometryTransform;
    return [(x+part.position[0]+(t?.offset[0]||0))*(t?.scale[0]||1)*asset.size[0],(z+part.position[2]+(t?.offset[2]||0))*(t?.scale[2]||1)*asset.size[2]];
  };
  if(outline)return points.map(rotate);
  const projected=points.map(rotate).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),FLAT_EDGE=1e-9; // 한 변 위의 점은 계산 환경에 따라 남거나 빠지지 않게 늘 뺀다
  const hull=[];
  for(const p of projected){while(hull.length>1&&cross(hull.at(-2),hull.at(-1),p)<=FLAT_EDGE)hull.pop();hull.push(p);}
  const lower=hull.length;
  for(const p of projected.slice(0,-1).reverse()){while(hull.length>lower&&cross(hull.at(-2),hull.at(-1),p)<=FLAT_EDGE)hull.pop();hull.push(p);}
  hull.pop();return hull;
}
