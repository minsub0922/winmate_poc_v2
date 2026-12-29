// 가구를 실물처럼 짓는 부품 도구 — 좌표는 미터, 바닥 가운데가 원점(y 위 · 앞이 +Z), position 은 부품의 가운데다.
//   재질은 이름(wood · fabric · cushion · linen · metal · silver · black · body · stone · glass · leaf · pot …)이나 색(#hex),
//   {finish} 로 마감(wood · fabric · leather · steel · chrome · paint · gloss · satin · matte · rubber · ceramic · glass · glow), {tone} 으로 밝기(-1~1)를 준다.
//   wood · fabric · cushion 은 공간 스타일에 따라 색이 바뀐다 — 가구의 주된 나무와 천에는 이 이름을 쓴다.
const R=n=>Math.round(n*1e5)/1e5;
const span=list=>{const lo=Math.min(...list),hi=Math.max(...list);return [R((lo+hi)/2),R(hi-lo)];};

// ── 기본 형상 ──
export const box=(x,y,z,w,h,d,material='wood',o={})=>({shape:'box',position:[x,y,z],size:[w,h,d],material,...o});
export const cyl=(x,y,z,r,h,material='metal',o={})=>({shape:'cylinder',position:[x,y,z],size:[r,h,r],material,...o});
export const ball=(x,y,z,rx,ry,rz,material='leaf',o={})=>({shape:'sphere',position:[x,y,z],size:[rx,ry??rx,rz??rx],material,...o});
/** 회전체 — profile [[반지름, 높이], …] 를 y 축으로 돌린다(화분 · 갓 · 원판 · 받침). 바깥면은 아래에서 위로 적는다(거꾸로 적으면 면이 뒤집혀 안쪽이 보인다) */
export const lathe=(x,y,z,profile,material='body',o={})=>({shape:'lathe',position:[x,y,z],size:[1,1,1],profile:profile.map(p=>p.map(R)),material,...o});
/** 푹신한 상자 — radius 모서리 · crown 윗면이 부푸는 높이 · belly 옆면 부풂 · quilt{face:'top'|'front',a,b,depth} 누빔 */
export const soft=(x,y,z,w,h,d,material='fabric',o={})=>({shape:'soft',position:[x,y,z],size:[w,h,d],material,radius:R(Math.min(o.radius??.03,w/2,h/2,d/2)),cornerRadius:R(Math.min(o.radius??.03,w/2,d/2)),...o});
/** 굽은 관 — points 는 가구 좌표의 점들. bend 는 꺾이는 곳의 굽힘 반경 */
export function tube(points,radius,material='metal',o={}){
  const axes=[0,1,2].map(i=>span(points.map(p=>p[i]))),mid=axes.map(a=>a[0]);
  return {shape:'tube',position:mid,size:axes.map(a=>R(a[1]+radius*2)),path:points.map(p=>p.map((n,i)=>R(n-mid[i]))),radius,material,...o};
}
/** 옆모습을 밀어 낸 것 — axis 'x': profile 은 [z, y] · 'z': [x, y] · 'y': [x, z](평면 모양). at 은 미는 축의 가운데. 구멍(holes)은 옆모습의 가운데에서 잰 좌표로 준다 */
export function ext(axis,profile,depth,material='wood',o={}){
  const {at=0,...rest}=o,[cu,du]=span(profile.map(p=>p[0])),[cv,dv]=span(profile.map(p=>p[1]));
  return {shape:'extrude',position:axis==='x'?[at,cv,cu]:axis==='y'?[cu,at,cv]:[cu,cv,at],size:axis==='x'?[depth,dv,du]:axis==='y'?[du,depth,dv]:[du,dv,depth],profile:profile.map(([u,v])=>[R(u-cu),R(v-cv)]),axis,depth,material,...rest};
}

// ── 옆모습 · 평면 모양 ──
export const arc=(cx,cy,r,from,to,n=6)=>Array.from({length:n+1},(_,i)=>{const a=(from+(to-from)*i/n)*Math.PI/180;return [R(cx+Math.cos(a)*r),R(cy+Math.sin(a)*r)];});
export const roundRect=(w,h,r,cx=0,cy=0,n=5)=>{r=Math.min(r,w/2,h/2);return [...arc(cx+w/2-r,cy+h/2-r,r,0,90,n),...arc(cx-w/2+r,cy+h/2-r,r,90,180,n),...arc(cx-w/2+r,cy-h/2+r,r,180,270,n),...arc(cx+w/2-r,cy-h/2+r,r,270,360,n)];};
export const oval=(rx,ry,cx=0,cy=0,n=32)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return [R(cx+Math.cos(a)*rx),R(cy+Math.sin(a)*ry)];});

// ── 자주 쓰는 부품 ──
/** 모서리를 둥글린 상판 · 선반(평면이 둥근 사각형) */
export const slab=(x,y,z,w,h,d,material='wood',o={})=>ext('y',roundRect(w,d,o.r??.02,x,z),h,material,{at:y,bevel:o.bevel??Math.min(.004,h/4),...o,r:undefined});
/** 가장자리를 굴린 원판 — 원형 상판 · 받침 */
export const disc=(x,y,z,r,h,material='wood',o={})=>{const {edge,...rest}=o,e=Math.min(edge??.006,h/2,r/2);return lathe(x,y,z,[[0,-h/2],[r-e,-h/2],[r,-h/2+e],[r,h/2-e],[r-e,h/2],[0,h/2]],material,rest);};
/** 다리 하나 — 머리(위)는 (x, z), 발은 lean 만큼 벌어진다. r 은 머리 반지름, foot 은 발 반지름의 비율(가늘어지는 다리) */
export function leg(x,z,h,material='wood',{r=.02,foot=.7,lean=[0,0],y0=0,sides,finish,tone}={}){
  const [dx,dz]=lean,L=Math.hypot(dx,h,dz),extra={...(foot!==1?{top:R(1/foot)}:{}),...(sides?{sides}:{}),...(finish?{finish}:{}),...(tone?{tone}:{})};
  if(dx||dz)extra.rotate=[R(Math.atan2(-dz,h)),0,R(Math.asin(dx/L))];
  return {shape:'cylinder',position:[R(x+dx/2),R(y0+h/2),R(z+dz/2)],size:[R(r*foot),R(L),R(r*foot)],material,...extra};
}
/** 네 다리 — 상판 w × d 의 모서리에서 inset 만큼 들어온 자리. splay 는 발이 바깥으로 벌어지는 거리 */
export const legs4=(w,d,h,material='wood',{inset=.05,splay=0,...o}={})=>[-1,1].flatMap(sx=>[-1,1].map(sz=>leg(sx*(w/2-inset),sz*(d/2-inset),h,material,{...o,lean:[sx*splay,sz*splay]})));
/** 바퀴 — 포크와 바퀴 한 개 */
export const castor=(x,z,{r=.026,material='black'}={})=>[cyl(x,r,z,r,.022,material,{rotate:[0,0,Math.PI/2],finish:'rubber'}),box(x,r*2+.008,z,.03,.016,.03,'metal')];
/** 사무용 의자의 별 모양 받침 — 가운데 기둥 자리에서 다리 다섯이 내려가고 끝마다 바퀴 */
export function starBase(radius=.29,{arms=5,hub=.1,material='black',finish='satin'}={}){
  const out=[cyl(0,hub,0,.034,.06,material,{finish})];
  for(let i=0;i<arms;i++){const a=i/arms*Math.PI*2+Math.PI/arms,x=Math.sin(a)*radius,z=Math.cos(a)*radius;
    out.push(tube([[0,hub,0],[x*.96,.064,z*.96]],.016,material,{finish}),...castor(R(x),R(z)));}
  return out;
}
/** 손잡이 — 두 받침으로 띄운 가는 봉(앞면 z 에 붙는다). vertical 이면 세로 */
export const handle=(x,y,z,length=.12,{vertical=false,material='silver',finish='steel',out=.022,r=.005}={})=>
  tube(vertical?[[x,y-length/2,z],[x,y-length/2,z+out],[x,y+length/2,z+out],[x,y+length/2,z]]:[[x-length/2,y,z],[x-length/2,y,z+out],[x+length/2,y,z+out],[x+length/2,y,z]],r,material,{finish,bend:.008});
/** 좌석 · 작업면 표시 — 사람이 앉거나 눕는 높이, 물건을 올리는 높이가 이 부품의 윗면이 된다(의자 · 소파 · 침대 · 벤치 · 스툴은 꼭 하나 표시한다) */
export const surface=part=>({...part,surface:true});
/** 큰 바퀴 — 카트 · 휠체어 · 수레. axis 는 굴대 방향(x 좌우 · z 앞뒤) */
export const wheel=(x,y,z,r,{width=.03,material='black',hub='silver',axis='x'}={})=>{const rotate=axis==='x'?[0,0,Math.PI/2]:[Math.PI/2,0,0];return [cyl(x,y,z,r,width,material,{rotate,finish:'rubber'}),cyl(x,y,z,R(r*.45),R(width+.006),hub,{rotate,finish:'steel'})];};
/** 문 · 서랍 앞판 격자 — 폭 w · 높이 h 의 앞면(가운데 x, y · 앞판 가운데 z)을 cols × rows 로 나눠 틈을 두고 붙인다. kind: door(세로 손잡이) · drawer(가로 손잡이), handles: bar · knob · none */
export function fronts(x,y,z,w,h,{cols=1,rows=1,gap=.004,t=.018,material='body',kind='door',handles='bar',tone,finish,back='#2b3134'}={}){
  // 틈으로 보이는 어두운 속 — 몸통 앞면과 한 평면에 겹치지 않게 앞판 두께 안으로 3mm 나와 있다
  const out=[box(x,y,R(z-t/2+.001),R(w-.004),R(h-.004),.004,back,{finish:'matte'})],cw=(w-gap*(cols+1))/cols,ch=(h-gap*(rows+1))/rows,more={...(tone?{tone}:{}),...(finish?{finish}:{})};
  for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
    const cx=x-w/2+gap+cw/2+c*(cw+gap),cy=y-h/2+gap+ch/2+r*(ch+gap);out.push(box(R(cx),R(cy),z,R(cw),R(ch),t,material,more));
    if(handles==='bar'){if(kind==='drawer')out.push(handle(R(cx),R(cy+ch*.2),R(z+t/2),R(Math.min(.16,cw*.4))));else{const side=cols>1?(c%2?-1:1):1;out.push(handle(R(cx+side*(cw/2-.035)),R(cy),R(z+t/2),R(Math.min(.16,ch*.35)),{vertical:true}));}}
    else if(handles==='knob')out.push(ball(R(cx+(kind==='door'?(c%2?-1:1)*(cw/2-.04):0)),R(cy),R(z+t/2+.012),.012,.012,.012,'silver',{finish:'steel'}));
  }
  return out;
}
/** 베개 · 쿠션 */
export const pillow=(x,y,z,w,d,material='linen',{h=.13,rotate,tone,finish}={})=>soft(x,y,z,w,h,d,material,{radius:h*.48,crown:h*.22,...(rotate?{rotate}:{}),...(tone?{tone}:{}),...(finish?{finish}:{})});
/** 꽂힌 책 한 줄 — x0~x1 사이를 채운다. y 는 선반 윗면 */
export function books(x0,x1,y,z,{depth=.2,height=.24,seed=1,colors=['#7d4b3e','#3f5f7a','#b9a06a','#5d7a5a','#8a8f98','#c9c2b2','#a2584a','#2f4353']}={}){
  const out=[];let x=x0,s=seed;const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  while(x<x1-.02){const w=Math.min(x1-x,.022+rand()*.03),h=height*(.78+rand()*.22),d=depth*(.82+rand()*.18);out.push(box(R(x+w/2),R(y+h/2),R(z-(depth-d)/2),R(w-.002),R(h),R(d),colors[Math.floor(rand()*colors.length)],{finish:'matte'}));x+=w;}
  return out;
}
/** 먼저 숙이고(pitch, 앞 +Z 가 아래로) 그다음 돌린(yaw, +Z 에서 +X 쪽) 자세의 rotate 값(도) */
export function aim(yaw,pitch=0){const a=yaw*Math.PI/180,t=pitch*Math.PI/180,sa=Math.sin(a),ca=Math.cos(a),st=Math.sin(t),ct=Math.cos(t);return [R(Math.atan2(st,ca*ct)),R(Math.asin(Math.max(-1,Math.min(1,sa*ct)))),R(Math.atan2(-sa*st,ca))];}
/** 잎 — 납작한 타원. (x, y, z) 는 잎자루가 붙은 곳, dir 은 잎이 뻗는 방위(도), tilt 는 처지는 각(도) */
export const leaf=(x,y,z,length,width,dir,tilt=25,material='leaf',o={})=>{const a=dir*Math.PI/180,t=tilt*Math.PI/180;
  return {shape:'sphere',position:[R(x+Math.sin(a)*Math.cos(t)*length/2),R(y-Math.sin(t)*length/2),R(z+Math.cos(a)*Math.cos(t)*length/2)],size:[R(width/2),R(Math.max(.006,width*.06)),R(length/2)],material,rotate:aim(dir,tilt),segments:[8,5],...o};};
