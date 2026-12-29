// 자세로 만드는 사람 — 관절 목표(골반 · 손 · 발)를 주면 팔다리는 두 마디 역운동학으로 풀고, 옷 · 머리 · 모자는 몸통을 따라간다.
// 앉기 · 서기뿐 아니라 눕기 · 기대앉기 · 쪼그리기 · 굽히기 · 달리기까지 같은 몸과 옷으로 만든다(people-costumes.js).
// 좌표는 미터, +Z 가 사람의 앞, +Y 가 위. 서거나 앉은 자세의 바닥은 y=0, 침대 · 매트 자세(bed)의 바닥은 그 상판이다.
import {peopleAppearance,peopleCostumeParts} from './people-costumes.js';
import {transformPeopleParts} from './people-scenes.js';

const B=(x,y,z,w,h,d,material,extra={})=>({shape:'box',position:[x,y,z],size:[w,h,d],material,cornerRadius:.012,...extra});
const S=(x,y,z,rx,ry,rz,material,extra={})=>({shape:'sphere',position:[x,y,z],size:[rx,ry,rz],material,...extra});
const C=(x,y,z,r,h,material,extra={})=>({shape:'cylinder',position:[x,y,z],size:[r,h,r],material,...extra});
const add=(a,b)=>a.map((n,i)=>n+b[i]),sub=(a,b)=>a.map((n,i)=>n-b[i]),mul=(a,k)=>a.map(n=>n*k),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len=a=>Math.hypot(...a);
const norm=a=>{const l=len(a)||1;return mul(a,1/l);};
const rad=n=>n*Math.PI/180;
const turn=([x,y,z],[rx=0,ry=0]=[])=>{ // 몸통 회전: 먼저 좌우(ry), 다음 앞뒤(rx) — transformPeopleParts 의 [tilt, angle] 과 같은 순서
 [x,z]=[x*Math.cos(ry)+z*Math.sin(ry),-x*Math.sin(ry)+z*Math.cos(ry)];
 return [x,y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];
};
function segment(from,to,r,material,extra={}){
 const [dx,dy,dz]=sub(to,from),length=Math.max(.001,Math.hypot(dx,dy,dz));
 return C(...from.map((n,i)=>(n+to[i])/2),r,length,material,{rotate:[Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz))],...extra});
}
// 두 마디 역운동학 — 가운데 관절(팔꿈치 · 무릎)은 pole 쪽으로 굽는다. 닿지 않는 목표는 팔 · 다리 길이 끝까지만 뻗는다.
function joint(start,target,upper,lower,pole){
 const line=sub(target,start),reach=Math.min(len(line),upper+lower-.004),u=norm(line),end=add(start,mul(u,reach));
 const along=(upper*upper-lower*lower+reach*reach)/(2*reach),out=Math.sqrt(Math.max(0,upper*upper-along*along)),side=norm(sub(pole,mul(u,dot(pole,u))));
 return {mid:add(add(start,mul(u,along)),mul(side,out)),end};
}
/** 어린이 — 몸을 통째로 줄여 세우므로(scale) 머리만 그만큼 키운다 */
const KID_HEAD=1.3;
export const BODY={chest:.29,shoulder:.45,neck:.54,head:.71,shoulderX:.2,hipX:.1,upper:.285,fore:.27,thigh:.42,shank:.41};
const HEADWEAR=new Set(['fireHelmet','captainCap','veil','towelHat','swimCap','hair','glasses','goggles','mask','hardhat','toque','bakerCap','nurseCap','cap','peakedCap','bellCap','beret','sunhat','headband','pencil','headset','hood','beanie']);

/**
 * 한 사람. pose: { hip:[x,y,z], lean, twist, head:[숙임, 돌림], hands:[왼, 오른], elbows?, feet:[왼, 오른], knees?, toes?, bed? , props? }
 *   hands 는 몸 좌표(m), feet 는 발목 좌표. 배열의 첫째가 -X 쪽이다.
 *   whole:{tilt} 이면 다 만든 몸을 통째로 눕힌다(눕기 · 벤치프레스).
 * @returns {parts, look, hands} — parts 의 앞 다섯은 몸통 · 골반 · 목 · 머리 · 머리카락(건물 층 굽기가 이 순서로 색을 읽는다)
 */
export function figure(role,pose,options={}){
 const look=peopleAppearance(role,{palette:'wide',...options}),{shirt,skin,pants,hair}=look,long=['coat','jacket','coveralls','hoodie','surgical','cleansuit','parka','robe','turnout','dobok','waistcoat'].includes(look.style)&&!look.bare||look.style==='cardigan'&&role==='mother';
 const lean=rad(pose.lean||0),twist=rad(pose.twist||0),hip=pose.hip,torso={x:hip[0],y:hip[1],z:hip[2],angle:twist,tilt:lean};
 const [nod=0,look2=0]=pose.head||[],neck=[0,.565,0];
 const headGroup=parts=>transformPeopleParts(parts.map(p=>({...p,position:sub(p.position,neck)})),{x:neck[0],y:neck[1],z:neck[2],angle:rad(look2),tilt:rad(nod),...(look.kid?{scale:KID_HEAD}:{})}); // 어린이는 머리가 크다
 const base=[B(0,BODY.chest,0,.36,.45,.23,shirt,{cornerRadius:.055,clothingType:look.style}),B(0,0,0,.33,.17,.26,look.style==='coat'?shirt:pants,{cornerRadius:.04}),C(0,BODY.neck,0,.045,.1,skin)];
 const face=[S(0,.71,0,.095,.125,.09,skin),S(0,.787,-.02,.096,.06,.086,hair),S(0,.728,-.026,.0968,.1,.08,hair),S(0,.7,.093,.017,.025,.022,skin),...[-1,1].map(s=>S(s*.033,.726,.083,.008,.007,.007,'#26312d'))];
 const costume=peopleCostumeParts(look,{neat:true,B,S,C,segment,head:.71,chest:BODY.chest,hip:0,right:[[0,0,0],[0,0,0]],upright:hip[1]>.8&&!pose.whole&&Math.abs(pose.lean||0)<20}).filter(p=>p.accessoryType!=='watch'&&p.accessoryType!=='wristband');
 const wear=costume.filter(p=>HEADWEAR.has(p.accessoryType)),clothes=costume.filter(p=>!HEADWEAR.has(p.accessoryType)&&!(pose.noApron&&p.clothingType==='apron')&&!(p.accessoryType==='lanyard'&&['cardigan','waistcoat','jacket'].includes(look.style))); // 셔츠 앞섶 위에 명찰 줄까지 겹치면 작은 그림에서 가슴의 트로피 무늬로 읽힌다
 const parts=transformPeopleParts([...base,...headGroup(face),...headGroup(wear),...clothes],torso);
 const place=p=>add(turn(p,[lean,twist]),hip),shoe=look.bare||role==='lifeguard'?skin:look.shorts?'#e6e8e4':pose.socks||role==='patient'?'#d4e1df':role==='cleanroom'?'#dfe6e8':'#303937',hands=[],arms=[],legs=[];
 for(const i of [0,1]){
  const s=i?1:-1,joinedLeg=place([s*BODY.hipX,-.02,0]),foot=pose.feet[i];
  // 서 있는 다리는 곧게 — 다리가 골반과 발 사이보다 길면 무릎이 앞으로 꺾여 엉거주춤 걷는 것처럼 보인다. 일부러 굽힌 다리(무릎 꿇기 · 발 올리기)는 그대로 둔다
  const span=Math.hypot(...sub(foot,joinedLeg)),k=hip[1]>.8&&span>.76?Math.min(1,(span+.007)/(BODY.thigh+BODY.shank)):1;
  const knee=joint(joinedLeg,foot,BODY.thigh*k,BODY.shank*k,pose.knees?.[i]||[s*.12,.1,1]);
  legs.push(segment(joinedLeg,knee.mid,look.shorts?.068:.063,pants),segment(knee.mid,knee.end,look.shorts?.046:.051,look.shorts?skin:pants)); // 반바지 아래는 맨다리
  const toe=pose.toes?.[i]||pose.toes||'front',[ax,ay,az]=knee.end;
  legs.push(toe==='up'?B(ax,ay+.055,az+.03,.095,.21,.1,shoe,{cornerRadius:.025}):toe==='down'?B(ax,ay-.05,az-.02,.095,.21,.1,shoe,{cornerRadius:.025})
   :toe==='back'?B(ax,ay-.015,az-.06,.1,.09,.2,shoe,{cornerRadius:.025}):B(ax,ay-.04,az+.065,.115,.095,.22,shoe,{cornerRadius:.025}));
  const shoulder=place([s*BODY.shoulderX,BODY.shoulder,0]),target=pose.hands[i];
  const elbow=joint(shoulder,target,BODY.upper,BODY.fore,pose.elbows?.[i]||[s*.55,-1,-.25]);
  arms.push(segment(shoulder,elbow.mid,.048,look.bare?skin:shirt),segment(elbow.mid,elbow.end,.037,long?shirt:skin),!i&&look.accessories.includes('mitt')?S(...elbow.end,.085,.1,.06,'#8a5632'):S(...elbow.end,.042,.045,.038,look.accessories.includes('gloves')?role==='cleanroom'?'#3d78a3':'#d8ded0':skin));
  hands.push(elbow.end);
  if(i===1&&(look.accessories.includes('watch')||look.accessories.includes('wristband')||pose.watch)){
   const at=add(elbow.mid,mul(sub(elbow.end,elbow.mid),.86));arms.push(S(...at,.043,.02,.043,role==='patient'?'#f3eee2':'#39464f',{accessoryType:'watch'}));
  }
 }
 const limb=p=>({...p,limb:'arm'}); // 뻗은 팔 · 손에 든 도구
 let out=[...parts,...legs,...arms.map(limb),...(pose.props?.({hands,S,B,C,segment,place})||[]).map(limb)].map(p=>({...p,component:'person',role}));
 if(pose.whole)out=transformPeopleParts(out,pose.whole);
 return {parts:out,look,hands};
}
