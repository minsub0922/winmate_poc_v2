// 화면에 띄우는 그림 — 디스플레이 제품은 제품 사진 속 시연 화면(패션 광고 · 풍경)을 그대로 띄운다.
//   그 화면이 공간과 어긋나는 곳만 공간에 맞는 화면으로 바꾼다: 관제실의 비디오월에 패션 광고가 떠 있으면 방이 매장으로 읽힌다.
//   여기 없는 공간(매장 · 로비 · 객실 …)은 제품 사진 그대로다. 글자는 쓰지 않는다 — 막대와 도형만으로 무엇인지 읽히게 한다.
//   monitor 관제 화면(지도 · 지표 / 카메라 격자) · vitals 환자 감시 · status 생산 현황 · queue 순번 안내 · notice 안내판 · slides 발표 장표 ·
//   menu 메뉴판 · departures 출발 안내 · movie 상영 화면 · score 점수판 · advert 광고 · lesson 수업 · poster 영화 · 공연 포스터 · food 음식 · sports 경기 중계 · tactic 전술판 ·
//   exercise 운동 동작 · scan 의료 영상 · brand 잔잔한 회사 화면 · price 시세 · guide 층 안내도 · cameras 여러 카메라(송출) · photo 풍경 ·
//   (screen-pictures.js) sports 중계 · blocks 블록 코딩 · science 과학 · bowling · flightplan 비행 계획 · road 도로 · cases 환자 현황 · cars 차 견적 · wedding · ink 먹그림 · shoe · lyrics 노랫말 · network 망 · range 사격 표적 · app 업무 앱 · language 외국어 · sketch 제품 스케치 · lane 차로 표시 · feeds 취재 화면
//   game 게임 · xray 수하물 투시 · radar 레이더 · timeline 영상 편집 · cad 도면 · ultrasound 초음파 · endoscopy 내시경 · record 진료 기록 · call 화상 통화
import {PACK_SCREENS,PACK_DESKS} from './plans/packs.js';
import {PICTURES} from './screen-pictures.js';
const group=(kind,names)=>names.split(' ').map(name=>[name,kind]);
// 'queue+price' 는 첫 화면에 순번, 나머지 화면에 시세를 띄운다. 하나만 적으면 모든 화면이 같은 종류다(그림은 화면마다 조금씩 다르다)
const BY_CHARACTER=Object.fromEntries([
 ...group('monitor','control-room command-room plant-room rooftop-plant telecom-room'),...group('monitor+status','plant-control'),...group('price','dealing-room pb-lounge'),...group('cameras','sub-control broadcast-room'),
 ...group('vitals','operating-room'),
 ...group('status','assembly-line cleanroom shipping-dock cold-warehouse lab call-center ops-office'),
 ...group('queue','civil-service bank-teller atm-zone hospital-front clinic-wait telco-counter'),...group('queue+price','bank-hall bank-wait bank-branch'),
 ...group('notice','library study-room print-corner care-dining nursing-station docent-desk clinic treatment-room dorm classroom k12-class digital-class computer-lab teachers-room academy-front office-lounge office-cafe study-lounge community-lounge coin-laundry laundromat-wait laundry-pay kiosk-zone unmanned-entry elevator-hall model-house golf-play exhibition'),
 ...group('guide','info-desk flagship-lobby'),...group('exercise','community-hall rehab-room gx-studio spa-fitness locker-gym mess-gym gym-front'),...group('brand','office-lobby'),...group('photo','hotel-front vip-lounge care-room worship home-living suite-lounge checkup-lounge salon-front'),
 ...group('poster','ticket-lobby'),...group('score','gym-hall'),...group('tactic','locker-room'),...group('food','food-hall mart-entrance fresh-market'),
 ...group('menu','restaurant private-dining pub-bar cafe-hall'),
 ...group('slides','auditorium banquet lecture-hall training-room briefing-room press-room consult-room exec-office ceo-office director-office open-office'),
 ...group('menu','cafe-terrace cafe-counter bakery-display unmanned-cafe food-court canteen concession breakfast-buffet snack-zone fellowship'),
 ...group('departures','platform ticket-hall airport-arrival bus-stop transit-hall'),
 ...group('movie','cinema'),
 ...group('score','stadium-board stadium-stand sports-field'),
 ...group('advert','ride-queue outdoor-stage gate-plaza'),
 ...group('sports','golf-front'),
 ...group('slides+brand','meeting-room boardroom'),
 ...Object.entries(PACK_SCREENS).flatMap(([kind,names])=>group(kind,names)), // 2026-12-28 에 더한 공간들
]);
// 책상 위 모니터 — 무엇을 보는지가 곧 그 공간인 곳만(관제 · 판독 · 편집 · 게임) 그 일의 화면을 띄운다. 나머지 사무실의 모니터는 제품 사진 그대로다
const DESKS=Object.fromEntries([
 ...group('monitor','control-room command-room'),...group('status','plant-control call-center'),...group('price','dealing-room'),...group('cameras','sub-control broadcast-room'),...group('record','clinic medical-office nursing-station lab'),...group('game','pc-cafe'),...group('cad','design-consult'),
 ...Object.entries(PACK_DESKS).flatMap(([kind,names])=>group(kind,names)),
]);
export const SCREEN_KINDS=()=>[...new Set([...Object.values(BY_CHARACTER),...Object.values(DESKS)].flatMap(kind=>kind.split('+')))];
// 같은 공간이라도 제품군마다 다른 그림 — 은행 본점의 큰 LED 는 환율 · 시세, 비디오월은 은행의 소식(번호표 화면은 창구가 있는 로비의 사이니지)
const BY_FAMILY={'bank-hall':{led:'price',ledwall:'price',videowall:'brand'}};
// 화면을 바꾸는 제품군 — 키오스크 · 태블릿은 그대로 둔다
const FAMILIES=new Set(['videowall','led','ledwall','signage','outsign','tv','cinema','epaper']);
// 전자칠판 — 회의 공간에서는 장표, 배우는 곳에서는 수업 그림. 그 밖의 곳에서는 제품 사진 그대로
const BOARD_ROOMS=new Set('boardroom meeting-room training-room briefing-room press-room consult-room exec-office ceo-office director-office'.split(' '));
const LESSON_ROOMS=new Set('classroom k12-class digital-class computer-lab lecture-hall academy-front library'.split(' '));
const ON_BOARDS=new Set(['slides','lesson','tactic','exercise','scan','guide','photo','blocks','science','language','ink','sketch','road']); // 더한 공간의 전자칠판이 그 공간의 그림을 그대로 띄우는 종류
// 식당 · 휴게 공간의 TV 는 TV 화면 그대로 — 광고가 뜨는 사이니지만 바꾼다
const SIGNS_ONLY=new Set('restaurant private-dining pub-bar cafe-hall office-lounge office-cafe study-lounge community-lounge golf-play model-house dorm'.split(' '));
const PACK_CHARACTERS=new Set(Object.values(PACK_SCREENS).flatMap(names=>names.split(' ')));
// 태블릿 — 제품 사진의 분홍 배경 그림은 작은 그림에서 분홍 공책으로 읽힌다. 일하는 곳에서는 업무 앱을, 배우는 곳에서는 수업을, 진료하는 곳에서는 기록을 띄운다. 제품을 보여 주는 매장과 집은 제품 사진 그대로다
const SHOWN_AS_IS=/^(telco-store|telco-counter|tv-showroom|kitchen-zone|exhibition|expo-booth|home-|dress-bedroom|studio-apt|kids-bedroom|hotel-room|suite-lounge|fireplace-living|game-room)/;
const TABLET=new Set(['record','lesson','blocks','science','language','ultrasound','endoscopy','vitals','cad','timeline','sketch','cars']);
function tabletContent(character){if(!character||SHOWN_AS_IS.test(character))return null;const kind=[DESKS[character],BY_CHARACTER[character]?.split('+')[0]].find(k=>TABLET.has(k));return kind||(LESSON_ROOMS.has(character)?'lesson':'app');}
/**
 * 이 화면에 띄울 그림의 종류. 제품 사진을 그대로 둘 화면이면 null.
 * @param order 같은 공간의 화면들 가운데 몇 번째인지(0부터, 큰 화면이 먼저) — 출발 안내는 하나만 바꾸고 나머지는 광고로 둔다
 * @param width 화면 전체의 가로(m) — 이어 붙인 화면은 합친 너비
 */
export function screenContent(character,family,{order=0,width=0}={}){
 if(family==='monitor'||family==='allinone')return DESKS[character]||null;
 if(family==='tablet')return tabletContent(character);
 const words=BY_FAMILY[character]?.[family]||BY_CHARACTER[character];
 if(family==='board'){
  if(LESSON_ROOMS.has(character))return 'lesson';if(!words)return null;const kind=words.split('+')[0];
  return kind==='slides'&&BOARD_ROOMS.has(character)||PACK_CHARACTERS.has(character)&&ON_BOARDS.has(kind)?kind:null;
 }
 if(!words)return null;const list=words.split('+'),kind=list[Math.min(order,list.length-1)];
 if(family==='spatial')return character==='exhibition'?'movie':null; // 전시실의 입체 사이니지는 작품
 if(!FAMILIES.has(family)||family==='tv'&&SIGNS_ONLY.has(character))return null;
 if(kind==='departures')return order===0||list.length>1?kind:null;
 if(kind==='movie')return width>=3||PACK_CHARACTERS.has(character)?kind:null; // 상영관은 스크린만
 if(kind==='advert')return width>=2||character==='outdoor-stage'?kind:null; // 무대 화면과 대기열 · 광장의 큰 화면만
 if(character==='exhibition'&&width>=2.5)return 'movie'; // 전시실의 큰 화면은 작품 한 점
 return kind;
}
/** 이어 붙인 실외 LED 에 띄울 그림 — 경기장은 점수판, 더한 공간은 제 그림, 그 밖(광장 · 외벽 · 정류장)은 광고 */
export const outdoorContent=character=>{const kind=BY_CHARACTER[character]?.split('+')[0];return kind==='score'||kind&&PACK_CHARACTERS.has(character)?kind:'advert';};

const rnd=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const rr=(c,x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,r));else c.rect(x,y,w,h);c.fill();};
const bars=(c,x,y,widths,h,gap,color)=>{c.fillStyle=color;widths.forEach((w,i)=>rr(c,x,y+i*(h+gap),w,h,h/2));};

function monitorWall(c,W,H,r){
 c.fillStyle='#0b1a2b';c.fillRect(0,0,W,H);
 const m=H*.045,mapW=W*.6;
 // 지도 — 구역 · 도로 · 강조한 경로 · 표식
 c.fillStyle='#10293f';rr(c,m,m,mapW-m,H-m*2,H*.02);c.save();c.beginPath();c.rect(m,m,mapW-m,H-m*2);c.clip();
 for(let i=0;i<9;i++){c.fillStyle=i%3?'#143650':'#173f57';const x=m+r()*mapW,y=m+r()*H,w=W*(.06+r()*.12),h=H*(.1+r()*.2);rr(c,x-w/2,y-h/2,w,h,H*.015);}
 c.strokeStyle='#2c6686';c.lineWidth=H*.012;for(let i=0;i<6;i++){c.beginPath();const y=m+H*(.1+i*.16);c.moveTo(m,y+r()*H*.1);c.bezierCurveTo(mapW*.3,y-H*.12,mapW*.6,y+H*.14,mapW,y-H*.05+r()*H*.1);c.stroke();}
 for(let i=0;i<5;i++){c.beginPath();const x=m+mapW*(.1+i*.2);c.moveTo(x+r()*W*.03,m);c.bezierCurveTo(x-W*.05,H*.35,x+W*.06,H*.65,x-W*.02+r()*W*.04,H-m);c.stroke();}
 c.strokeStyle='#4fd1c5';c.lineWidth=H*.018;c.beginPath();c.moveTo(m+mapW*.08,H*.78);c.bezierCurveTo(mapW*.3,H*.7,mapW*.36,H*.36,mapW*.58,H*.4);c.bezierCurveTo(mapW*.74,H*.43,mapW*.8,H*.2,mapW*.95,H*.17);c.stroke();
 for(const [x,y,color]of [[.08,.78,'#4fd1c5'],[.58,.4,'#f6c453'],[.95,.17,'#4fd1c5'],[.3,.25,'#ef6b6b'],[.72,.7,'#f6c453'],[.45,.62,'#7fb7e6'],[.2,.52,'#7fb7e6']]){c.fillStyle=color+'44';c.beginPath();c.arc(m+mapW*x,H*y,H*.045,0,7);c.fill();c.fillStyle=color;c.beginPath();c.arc(m+mapW*x,H*y,H*.02,0,7);c.fill();}
 c.restore();
 // 오른쪽 — 추이 · 막대 · 상태 목록
 const px=mapW+m,pw=W-px-m,ph=(H-m*4)/3;
 for(let i=0;i<3;i++){const py=m+i*(ph+m);c.fillStyle='#10293f';rr(c,px,py,pw,ph,H*.02);c.fillStyle='#7fb7e6';rr(c,px+pw*.05,py+ph*.1,pw*.3,ph*.07,ph*.035);
  if(i===0){c.strokeStyle='#4fd1c5';c.lineWidth=H*.012;c.beginPath();for(let k=0;k<=10;k++){const x=px+pw*(.06+k*.088),y=py+ph*(.78-.5*Math.abs(Math.sin(k*.9+1))*(.5+r()*.5));k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();c.strokeStyle='#f6c453';c.lineWidth=H*.008;c.beginPath();for(let k=0;k<=10;k++){const x=px+pw*(.06+k*.088),y=py+ph*(.82-.3*Math.abs(Math.cos(k*.7))*(.5+r()*.5));k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
  else if(i===1){for(let k=0;k<9;k++){const h=ph*(.18+r()*.5);c.fillStyle=k===6?'#f6c453':'#3f9fd0';rr(c,px+pw*(.07+k*.1),py+ph*.88-h,pw*.065,h,pw*.012);}}
  else for(let k=0;k<4;k++){const y=py+ph*(.3+k*.16);c.fillStyle=['#4fd1c5','#4fd1c5','#f6c453','#ef6b6b'][k];c.beginPath();c.arc(px+pw*.08,y+ph*.035,ph*.035,0,7);c.fill();c.fillStyle='#c9dcea';rr(c,px+pw*.15,y,pw*(.35+r()*.3),ph*.07,ph*.035);c.fillStyle='#5d8fb0';rr(c,px+pw*.8,y,pw*.13,ph*.07,ph*.035);}
 }
}
function monitorGrid(c,W,H,r,variant){
 c.fillStyle='#0b1a2b';c.fillRect(0,0,W,H);const cols=3,rows=2,g=H*.03,cw=(W-g*(cols+1))/cols,ch=(H-g*(rows+1))/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=g+i*(cw+g),y=g+j*(ch+g),k=(i+j*cols+variant)%4,sky=c.createLinearGradient(0,y,0,y+ch);
  sky.addColorStop(0,['#5a7f9c','#7a8f9f','#4c6a84','#8a9aa6'][k]);sky.addColorStop(1,['#9fb7c7','#b9c4ca','#8fa9bb','#c3ccd1'][k]);c.fillStyle=sky;rr(c,x,y,cw,ch,H*.012);
  c.save();c.beginPath();c.rect(x,y,cw,ch);c.clip();
  // 카메라마다 다른 장면 — 길 · 다리 · 건물 · 마당
  c.fillStyle='#4d5a63';c.beginPath();if(k===0){c.moveTo(x+cw*.38,y+ch*.42);c.lineTo(x+cw*.62,y+ch*.42);c.lineTo(x+cw*1.05,y+ch);c.lineTo(x-cw*.05,y+ch);}else if(k===1){c.rect(x,y+ch*.6,cw,ch*.16);}else if(k===2){c.moveTo(x,y+ch*.55);c.lineTo(x+cw,y+ch*.4);c.lineTo(x+cw,y+ch);c.lineTo(x,y+ch);}else c.rect(x,y+ch*.66,cw,ch*.34);c.fill();
  c.fillStyle='#37434b';if(k===1)for(let p=0;p<4;p++)c.fillRect(x+cw*(.1+p*.26),y+ch*.76,cw*.05,ch*.24);if(k===3)for(let p=0;p<4;p++)rr(c,x+cw*(.06+p*.24),y+ch*(.26+r()*.14),cw*.17,ch*.42,2);
  c.fillStyle='#e9eef1';if(k===0)for(let p=0;p<4;p++)c.fillRect(x+cw*.495,y+ch*(.48+p*.14),cw*.012,ch*.07);
  c.fillStyle='#f6c453';for(let p=0;p<2;p++)rr(c,x+cw*(.25+r()*.5),y+ch*(.62+r()*.25),cw*.07,ch*.07,2);
  c.restore();c.fillStyle='#0b1a2bcc';rr(c,x+cw*.04,y+ch*.06,cw*.3,ch*.1,ch*.05);c.fillStyle='#ef6b6b';c.beginPath();c.arc(x+cw*.09,y+ch*.11,ch*.03,0,7);c.fill();c.fillStyle='#e9eef1';rr(c,x+cw*.14,y+ch*.09,cw*.16,ch*.04,ch*.02);
 }
}
function slides(c,W,H,r,variant){
 c.fillStyle='#f6f7f9';c.fillRect(0,0,W,H);c.fillStyle=['#1f4e79','#2a6f6b','#3b4a8a'][variant%3];c.fillRect(0,0,W,H*.16);
 c.fillStyle='#ffffff';rr(c,W*.05,H*.055,W*.34,H*.05,H*.025);c.fillStyle='#ffffff88';rr(c,W*.78,H*.06,W*.17,H*.04,H*.02);
 // 왼쪽 막대 그래프
 c.fillStyle='#d9dee5';c.fillRect(W*.07,H*.82,W*.42,H*.006);const tone=['#2f77b5','#4a97cf','#7fb7e6','#2f77b5','#f0a53a'];
 for(let k=0;k<5;k++){const h=H*(.18+r()*.36);c.fillStyle=tone[(k+variant)%5];rr(c,W*(.09+k*.08),H*.82-h,W*.05,h,W*.006);}
 // 오른쪽 — 도넛과 요점 줄
 c.strokeStyle='#e3e7ec';c.lineWidth=H*.07;c.beginPath();c.arc(W*.66,H*.44,H*.15,0,7);c.stroke();c.strokeStyle='#2f77b5';c.beginPath();c.arc(W*.66,H*.44,H*.15,-1.57,1.2+variant*.5);c.stroke();
 bars(c,W*.78,H*.3,[W*.15,W*.12,W*.16],H*.03,H*.045,'#8794a3');bars(c,W*.56,H*.72,[W*.36,W*.3],H*.028,H*.04,'#b3bcc7');
 c.fillStyle='#e9ecf0';c.fillRect(0,H*.93,W,H*.07);
}
function menu(c,W,H,r,variant){
 c.fillStyle='#23272b';c.fillRect(0,0,W,H);const cols=3,g=W*.03,cw=(W-g*(cols+1))/cols,food=['#e58a4f','#c9573f','#8fb56a','#b98556','#e5b84f','#d9697a'];
 for(let i=0;i<cols;i++){const x=g+i*(cw+g);c.fillStyle=['#f0a53a','#e58a4f','#8fb56a'][(i+variant)%3];rr(c,x,H*.07,cw*.5,H*.07,H*.035);
  for(let k=0;k<4;k++){const y=H*(.22+k*.185);c.fillStyle='#2d3338';rr(c,x,y,cw,H*.155,H*.02);
   c.fillStyle=food[Math.floor(r()*food.length)];c.beginPath();c.arc(x+cw*.14,y+H*.078,H*.052,0,7);c.fill();c.fillStyle='#ffffff33';c.beginPath();c.arc(x+cw*.12,y+H*.064,H*.02,0,7);c.fill();
   c.fillStyle='#f2f0ea';rr(c,x+cw*.3,y+H*.04,cw*(.3+r()*.2),H*.03,H*.015);c.fillStyle='#8d959c';rr(c,x+cw*.3,y+H*.09,cw*(.2+r()*.15),H*.022,H*.011);c.fillStyle='#f6c453';rr(c,x+cw*.8,y+H*.062,cw*.14,H*.034,H*.017);}}
}
function departures(c,W,H,r){
 c.fillStyle='#0f2440';c.fillRect(0,0,W,H);c.fillStyle='#17335a';c.fillRect(0,0,W,H*.15);c.fillStyle='#f6c453';rr(c,W*.04,H*.05,W*.2,H*.055,H*.02);c.fillStyle='#c9dcea';rr(c,W*.8,H*.055,W*.16,H*.045,H*.02);
 for(let k=0;k<6;k++){const y=H*(.19+k*.13);c.fillStyle=k%2?'#132c4f':'#17335a';c.fillRect(0,y,W,H*.115);
  c.fillStyle='#ffffff';rr(c,W*.04,y+H*.035,W*.1,H*.045,H*.012);rr(c,W*.2,y+H*.035,W*(.22+r()*.16),H*.045,H*.012);
  c.fillStyle='#f6c453';rr(c,W*.66,y+H*.03,W*.05,H*.055,H*.012);c.fillStyle=k===2?'#f0a53a':k===4?'#ef6b6b':'#5fd08a';rr(c,W*.78,y+H*.035,W*.16,H*.045,H*.022);}
}
function movie(c,W,H,r,variant){
 // 노을 산 · 새벽 바다빛 · 가을 — 한 공간의 두 화면이 같은 그림이 되지 않게
 const tone=[['#2b4a8c','#e98a5b','#f8d28a'],['#1f5f7a','#7cc3c0','#f3e9c6'],['#5b3a6e','#d9705a','#f3b562']][variant%3],sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,tone[0]);sky.addColorStop(.42,tone[1]);sky.addColorStop(.6,tone[2]);c.fillStyle=sky;c.fillRect(0,0,W,H);
 c.fillStyle='#fff1c4';c.beginPath();c.arc(W*.62,H*.52,H*.11,0,7);c.fill();c.fillStyle='#fff1c444';c.beginPath();c.arc(W*.62,H*.52,H*.2,0,7);c.fill();
 const ridge=(base,amp,color,seed)=>{const r=rnd(seed);c.fillStyle=color;c.beginPath();c.moveTo(0,H);c.lineTo(0,H*base);for(let x=0;x<=12;x++)c.lineTo(W*x/12,H*(base-amp*(.3+r()*.7)*(x%2?.4:1)));c.lineTo(W,H);c.fill();};
 ridge(.62,.2,'#8c6f9c',3);ridge(.7,.16,'#5b4b7d',11);ridge(.8,.12,'#2f2d52',29);
 c.fillStyle='#1d1c38';c.fillRect(0,H*.86,W,H*.14);c.fillStyle='#f8d28a66';for(let k=0;k<5;k++)c.fillRect(W*(.56+k*.01),H*(.88+k*.022),W*(.12-k*.02),H*.008);
}
/** 글꼴 없이 그리는 숫자 — 일곱 토막 */
const SEG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
function digit(c,x,y,w,h,n,color){
 const t=Math.max(2,w*.2),on=SEG[n%10];c.fillStyle=color;
 const bar={a:[x+t*.5,y,w-t,t],g:[x+t*.5,y+h/2-t/2,w-t,t],d:[x+t*.5,y+h-t,w-t,t],f:[x,y+t*.5,t,h/2-t],b:[x+w-t,y+t*.5,t,h/2-t],e:[x,y+h/2+t*.5,t,h/2-t],c:[x+w-t,y+h/2+t*.5,t,h/2-t]};
 for(const k of on)rr(c,...bar[k],t*.35);
}
const number=(c,x,y,h,digits,color)=>{const w=h*.52;digits.forEach((n,i)=>digit(c,x+i*w*1.3,y,w,h,n,color));return digits.length*w*1.3;};
function vitals(c,W,H,r){
 c.fillStyle='#06090c';c.fillRect(0,0,W,H);const rows=[['#48e07a',.9],['#f1d44a',.5],['#4fd1e5',.35],['#f2f4f5',.6]],lw=W*.7,rh=H/rows.length;
 rows.forEach(([color,amp],i)=>{const y0=rh*(i+.55);c.strokeStyle=color;c.lineWidth=H*.008;c.beginPath();
  for(let x=0;x<=lw;x+=2){const t=x/lw*9+i,beat=t%1;const y=i===0?(beat<.08?-Math.sin(beat/.08*Math.PI)*amp:beat<.14?Math.sin((beat-.08)/.06*Math.PI)*amp*.35:0):Math.sin(t*(i===2?3:6.28))*amp*.5-(i===1&&beat<.2?amp*.4:0);x?c.lineTo(x+W*.02,y0-y*rh*.42):c.moveTo(W*.02,y0-y*rh*.42);}
  c.stroke();number(c,lw+W*.05,rh*(i+.22),rh*.5,[[7,2],[9,8],[1,6],[3,6]][i],color);c.fillStyle=color+'88';rr(c,lw+W*.05,rh*(i+.8),W*.12,rh*.07,rh*.03);});
 c.fillStyle='#1b232a';c.fillRect(lw+W*.02,0,W*.004,H);void r;
}
function status(c,W,H,r){
 c.fillStyle='#16222c';c.fillRect(0,0,W,H);const m=H*.05,tw=(W-m*5)/4;
 ['#4fd1c5','#7fb7e6','#f6c453','#ef8b6b'].forEach((color,i)=>{const x=m+i*(tw+m);c.fillStyle='#1f303d';rr(c,x,m,tw,H*.28,H*.02);c.fillStyle=color;rr(c,x+tw*.08,m+H*.05,tw*.3,H*.03,H*.015);number(c,x+tw*.08,m+H*.11,H*.13,[[9,6],[1,2,8],[4,7],[0,3]][i],color);});
 for(let k=0;k<4;k++){const y=H*(.4+k*.11),v=.45+r()*.5;c.fillStyle='#c9dcea';rr(c,m,y,W*.14,H*.04,H*.02);c.fillStyle='#263a49';rr(c,m+W*.17,y,W*.46,H*.04,H*.02);c.fillStyle=v>.8?'#4fd1c5':v>.6?'#f6c453':'#ef8b6b';rr(c,m+W*.17,y,W*.46*v,H*.04,H*.02);}
 c.fillStyle='#1f303d';rr(c,W*.68,H*.38,W*.32-m,H*.57-m,H*.02);for(let k=0;k<7;k++){const h=H*(.12+r()*.3);c.fillStyle=k===4?'#f6c453':'#3f9fd0';rr(c,W*(.705+k*.038),H*.9-h,W*.024,h,W*.004);}
 c.fillStyle='#263a49';rr(c,m,H*.86,W*.63,H*.08,H*.02);for(let k=0;k<9;k++){c.fillStyle=k%4===3?'#f6c453':'#4fd1c5';c.beginPath();c.arc(m+W*(.035+k*.07),H*.9,H*.02,0,7);c.fill();}
}
function queue(c,W,H,r,variant){
 c.fillStyle='#f4f6f8';c.fillRect(0,0,W,H);const tone=['#1f5fa8','#1f7a72','#3b4a8a'][variant%3];c.fillStyle=tone;c.fillRect(0,0,W*.46,H);
 c.fillStyle='#ffffffaa';rr(c,W*.05,H*.1,W*.2,H*.05,H*.025);{const digits=[1+variant%8,2,7],h=Math.min(H*.42,W*.36/(digits.length*.52*1.3));number(c,W*.05,H*.46-h/2,h,digits,'#ffffff');}c.fillStyle='#ffffff55';rr(c,W*.05,H*.8,W*.3,H*.05,H*.025);
 for(let k=0;k<5;k++){const y=H*(.08+k*.175);c.fillStyle=k%2?'#e9edf1':'#ffffff';rr(c,W*.5,y,W*.46,H*.145,H*.02);number(c,W*.53,y+H*.035,H*.075,[1,(k*3+variant)%10,(k*7+2)%10],'#2c3e50');c.fillStyle=tone;rr(c,W*.74,y+H*.045,W*.08,H*.055,H*.02);c.fillStyle='#9aa7b3';rr(c,W*.85,y+H*.055,W*.08,H*.035,H*.017);}
 void r;
}
function notice(c,W,H,r,variant){
 c.fillStyle='#f7f6f1';c.fillRect(0,0,W,H);const tone=['#2f7a78','#3f6fa8','#8a6a3f'][variant%3];c.fillStyle=tone;c.fillRect(0,0,W,H*.15);c.fillStyle='#ffffff';rr(c,W*.04,H*.05,W*.3,H*.05,H*.025);c.fillStyle='#ffffff88';rr(c,W*.82,H*.055,W*.14,H*.04,H*.02);
 // 왼쪽 그림 — 하늘과 언덕
 const x=W*.04,y=H*.21,w=W*.5,h=H*.5,sky=c.createLinearGradient(0,y,0,y+h);sky.addColorStop(0,'#bfe0ee');sky.addColorStop(1,'#f3e7c9');c.save();c.beginPath();c.roundRect?c.roundRect(x,y,w,h,H*.02):c.rect(x,y,w,h);c.clip();c.fillStyle=sky;c.fillRect(x,y,w,h);
 c.fillStyle='#fff6d6';c.beginPath();c.arc(x+w*.72,y+h*.3,h*.11,0,7);c.fill();for(const [base,color]of [[.62,'#9cc4a4'],[.76,'#6fa585'],[.9,'#4f8a6f']]){c.fillStyle=color;c.beginPath();c.moveTo(x,y+h);c.lineTo(x,y+h*base);for(let k=0;k<=8;k++)c.lineTo(x+w*k/8,y+h*(base-.1*(.4+r())*(k%2?1:.3)));c.lineTo(x+w,y+h);c.fill();}
 c.restore();
 bars(c,W*.58,H*.23,[W*.34,W*.3,W*.36,W*.24],H*.035,H*.05,'#5d6b78');bars(c,W*.58,H*.6,[W*.28,W*.2],H*.028,H*.04,'#a7b1ba');
 for(let k=0;k<3;k++){c.fillStyle='#ffffff';rr(c,W*(.04+k*.32),H*.76,W*.29,H*.18,H*.02);c.fillStyle=tone+'cc';rr(c,W*(.06+k*.32),H*.8,W*.06,H*.1,H*.02);c.fillStyle='#8794a3';rr(c,W*(.14+k*.32),H*.815,W*.15,H*.03,H*.015);c.fillStyle='#c3cad1';rr(c,W*(.14+k*.32),H*.87,W*.1,H*.025,H*.012);}
}
function score(c,W,H,r){
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0f2247');g.addColorStop(1,'#17375f');c.fillStyle=g;c.fillRect(0,0,W,H);
 if(W/H>5){ // 띠 전광판 — 색 띠와 글 막대가 흐른다
  for(let x=0,k=0;x<W;k++){const w=H*(1.4+r()*2.2);c.fillStyle=['#f6c453','#ffffff','#4fd1c5','#ef6b6b'][k%4];rr(c,x+H*.25,H*.3,w-H*.5,H*.4,H*.2);x+=w;}
  return;
 }
 for(const [x,color,n]of [[.2,'#e2574c',[0,3]],[.8,'#3f8fd0',[0,1]]]){c.fillStyle=color;c.beginPath();c.arc(W*x,H*.3,H*.15,0,7);c.fill();c.fillStyle='#ffffff33';c.beginPath();c.arc(W*x-H*.04,H*.26,H*.06,0,7);c.fill();c.fillStyle='#ffffffcc';rr(c,W*x-W*.09,H*.52,W*.18,H*.05,H*.025);const w=H*.3*.52*1.3*2;number(c,W*x-w/2,H*.62,H*.3,n,'#ffffff');}
 const cw=H*.16*.52*1.3;number(c,W*.5-cw*2.2,H*.2,H*.16,[7,8],'#f6c453');number(c,W*.5+cw*.2,H*.2,H*.16,[4,5],'#f6c453');c.fillStyle='#f6c453';for(const y of [.25,.31])rr(c,W*.5-H*.012,H*y,H*.024,H*.024,H*.006);
 c.fillStyle='#ffffff22';rr(c,W*.36,H*.5,W*.28,H*.36,H*.03);for(let k=0;k<4;k++){c.fillStyle=k%2?'#4fd1c5':'#ffffffaa';rr(c,W*.39,H*(.55+k*.075),W*(.1+r()*.12),H*.035,H*.017);}
}
function advert(c,W,H,r,variant){
 const P=[['#ff8a5b','#ffd27a','#2b6e8f','#12344a'],['#5bc8c0','#f6f0d8','#e2574c','#1d3557'],['#7a6ff0','#ffd9a0','#f0768a','#231942']][variant%3],g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,P[0]);g.addColorStop(1,P[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
 c.fillStyle=P[2];c.beginPath();c.moveTo(W*.52,0);c.lineTo(W,0);c.lineTo(W,H);c.lineTo(W*.34,H);c.fill();c.fillStyle=P[3]+'cc';c.beginPath();c.moveTo(W*.74,0);c.lineTo(W,0);c.lineTo(W,H);c.lineTo(W*.6,H);c.fill();
 c.fillStyle='#ffffff33';c.beginPath();c.arc(W*.24,H*.52,H*.34,0,7);c.fill();c.fillStyle='#ffffff';c.beginPath();c.arc(W*.24,H*.52,H*.22,0,7);c.fill();c.fillStyle=P[0];c.beginPath();c.arc(W*.24,H*.52,H*.13,0,7);c.fill();
 c.fillStyle='#ffffff';rr(c,W*.62,H*.3,W*.28,H*.09,H*.045);c.fillStyle='#ffffffbb';rr(c,W*.62,H*.46,W*.2,H*.05,H*.025);rr(c,W*.62,H*.56,W*.24,H*.05,H*.025);c.fillStyle=P[1];rr(c,W*.62,H*.72,W*.14,H*.09,H*.045);void r;
}
function lesson(c,W,H,r,variant){
 c.fillStyle='#fbfbf7';c.fillRect(0,0,W,H);c.fillStyle='#eef1ec';c.fillRect(0,H*.94,W,H*.06);
 bars(c,W*.05,H*.07,[W*.26,W*.18],H*.035,H*.03,'#33424d');
 if(variant%3===0){ // 직각삼각형과 좌표 위의 곡선
  c.strokeStyle='#2f6fb0';c.lineWidth=H*.012;c.beginPath();c.moveTo(W*.08,H*.8);c.lineTo(W*.36,H*.8);c.lineTo(W*.08,H*.36);c.closePath();c.stroke();c.fillStyle='#2f6fb022';c.fill();c.strokeRect(W*.08,H*.74,W*.03,H*.06);
  c.strokeStyle='#8b97a1';c.lineWidth=H*.007;c.beginPath();c.moveTo(W*.5,H*.84);c.lineTo(W*.93,H*.84);c.moveTo(W*.55,H*.88);c.lineTo(W*.55,H*.2);c.stroke();c.strokeStyle='#d2543f';c.lineWidth=H*.014;c.beginPath();for(let k=0;k<=24;k++){const u=k/24,x=W*(.57+u*.33),y=H*(.8-.55*(1-(2*u-1)*(2*u-1)));k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  c.fillStyle='#e0a63f';for(const u of [.2,.5,.8]){c.beginPath();c.arc(W*(.57+u*.33),H*(.8-.55*(1-(2*u-1)*(2*u-1))),H*.018,0,7);c.fill();}
 }else if(variant%3===1){ // 식물 — 잎 · 줄기 · 뿌리와 설명 줄
  c.fillStyle='#cfe3c0';rr(c,W*.05,H*.24,W*.44,H*.64,H*.03);c.strokeStyle='#5a8a4a';c.lineWidth=H*.02;c.beginPath();c.moveTo(W*.27,H*.74);c.quadraticCurveTo(W*.25,H*.5,W*.27,H*.34);c.stroke();for(const [x,y,a]of [[.2,.52,-.6],[.34,.46,.6],[.21,.4,-.4],[.33,.34,.5]]){c.save();c.translate(W*x,H*y);c.rotate(a);c.fillStyle='#6fae5a';c.beginPath();c.ellipse(0,0,W*.06,H*.045,0,0,7);c.fill();c.restore();}
  c.fillStyle='#b98a5b';c.fillRect(W*.05,H*.74,W*.44,H*.14);c.strokeStyle='#f1e3cb';c.lineWidth=H*.008;for(const d of [-.07,-.03,.02,.06]){c.beginPath();c.moveTo(W*.27,H*.74);c.lineTo(W*(.27+d),H*.86);c.stroke();}
  for(let k=0;k<3;k++){const y=H*(.34+k*.19);c.strokeStyle='#8b97a1';c.lineWidth=H*.005;c.beginPath();c.moveTo(W*.36,y);c.lineTo(W*.55,y);c.stroke();c.fillStyle='#33424d';rr(c,W*.57,y-H*.02,W*(.16+r()*.1),H*.038,H*.019);c.fillStyle='#a7b1ba';rr(c,W*.57,y+H*.04,W*(.24+r()*.1),H*.026,H*.013);}
 }else{ // 지구 · 달 · 해
  c.fillStyle='#1c2f52';rr(c,W*.05,H*.22,W*.6,H*.66,H*.03);c.fillStyle='#f6c453';c.beginPath();c.arc(W*.12,H*.55,H*.11,0,7);c.fill();c.strokeStyle='#ffffff44';c.lineWidth=H*.005;for(const q of [.2,.31,.43]){c.beginPath();c.ellipse(W*.12,H*.55,W*q,H*q*.62,0,-1.2,1.2);c.stroke();}
  for(const [x,y,q,m]of [[.31,.47,.03,'#d98a5b'],[.42,.64,.05,'#4f9fd0'],[.54,.42,.042,'#c9573f']]){c.fillStyle=m;c.beginPath();c.arc(W*x,H*y,H*q,0,7);c.fill();}bars(c,W*.7,H*.28,[W*.24,W*.2,W*.22,W*.15],H*.035,H*.06,'#33424d');bars(c,W*.7,H*.7,[W*.18,W*.22],H*.026,H*.05,'#a7b1ba');
 }
}
function poster(c,W,H,r,variant){
 c.fillStyle='#14171c';c.fillRect(0,0,W,H);const n=Math.max(1,Math.round(W/H/.72)),g=H*.05,w=(W-g*(n+1))/n;
 const T=[['#1f2f5c','#e2574c','#f6c453'],['#5b2a4f','#f0a53a','#f2e3c6'],['#0f4a4a','#7cc3c0','#f3e9c6'],['#2b2b33','#c9473a','#e9e3d3'],['#3a5a2f','#d9b94c','#f2efe0']];
 for(let k=0;k<n;k++){const x=g+k*(w+g),y=g,h=H-g*2,[a,b,d]=T[(k+variant*2)%T.length],s=c.createLinearGradient(0,y,0,y+h);s.addColorStop(0,a);s.addColorStop(1,b);c.fillStyle=s;c.fillRect(x,y,w,h);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  if((k+variant)%3===0){c.fillStyle=d;c.beginPath();c.arc(x+w*.5,y+h*.34,w*.26,0,7);c.fill();c.fillStyle=a;c.beginPath();c.moveTo(x,y+h*.72);c.lineTo(x+w*.32,y+h*.4);c.lineTo(x+w*.55,y+h*.62);c.lineTo(x+w*.78,y+h*.36);c.lineTo(x+w,y+h*.66);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.fill();}
  else if((k+variant)%3===1){c.fillStyle=d;c.beginPath();c.arc(x+w*.5,y+h*.3,w*.17,0,7);c.fill();c.beginPath();c.moveTo(x+w*.16,y+h*.78);c.quadraticCurveTo(x+w*.5,y+h*.3,x+w*.84,y+h*.78);c.fill();}
  else{c.strokeStyle=d;c.lineWidth=w*.04;for(let q=1;q<5;q++){c.beginPath();c.arc(x+w*.5,y+h*.42,w*.1*q,0,7);c.stroke();}}
  c.fillStyle='#ffffff';rr(c,x+w*.12,y+h*.8,w*.76,h*.055,h*.02);c.fillStyle='#ffffffaa';rr(c,x+w*.22,y+h*.88,w*.56,h*.03,h*.015);c.restore();}
}
function food(c,W,H,r,variant){
 const bg=[['#f6d9a8','#e58a4f'],['#dfe9c9','#8fb56a'],['#f3d3c3','#c9573f']][variant%3],g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
 const x=W*.36,y=H*.54,q=H*.36;c.fillStyle='#00000022';c.beginPath();c.ellipse(x+H*.03,y+H*.05,q*1.06,q*1.02,0,0,7);c.fill();c.fillStyle='#fbf8f0';c.beginPath();c.arc(x,y,q,0,7);c.fill();c.fillStyle='#efe7d6';c.beginPath();c.arc(x,y,q*.8,0,7);c.fill();
 for(let k=0;k<26;k++){const a=k*2.4,d=q*.68*Math.sqrt(k/26);c.fillStyle=['#7fb069','#c9473a','#f0b23a','#e8dfc4','#8a5a3a','#5f9a4f'][(k+variant)%6];c.beginPath();c.ellipse(x+Math.cos(a)*d,y+Math.sin(a)*d,q*(.12+r()*.07),q*(.08+r()*.05),a,0,7);c.fill();}
 c.fillStyle='#ffffff';rr(c,W*.64,H*.26,W*.28,H*.09,H*.045);c.fillStyle='#ffffffcc';rr(c,W*.64,H*.41,W*.2,H*.05,H*.025);c.fillStyle='#c9473a';rr(c,W*.64,H*.58,W*.17,H*.15,H*.03);number(c,W*.665,H*.61,H*.09,[3,0],'#ffffff');
}
function tactic(c,W,H,r,variant){
 c.fillStyle='#2f7a4b';c.fillRect(0,0,W,H);for(let k=0;k<10;k++)if(k%2){c.fillStyle='#2b7146';c.fillRect(W*k/10,0,W/10,H);}
 c.strokeStyle='#ffffffdd';c.lineWidth=H*.008;c.strokeRect(W*.05,H*.08,W*.9,H*.84);c.beginPath();c.moveTo(W*.5,H*.08);c.lineTo(W*.5,H*.92);c.stroke();c.beginPath();c.arc(W*.5,H*.5,H*.14,0,7);c.stroke();c.strokeRect(W*.05,H*.28,W*.12,H*.44);c.strokeRect(W*.83,H*.28,W*.12,H*.44);
 const A=[[.13,.5],[.27,.25],[.27,.5],[.27,.75],[.42,.35],[.42,.65],[.56,.5]],B=[[.87,.5],[.74,.28],[.74,.52],[.74,.76],[.62,.34],[.61,.68]];
 for(const [list,m]of [[A,'#f6c453'],[B,'#e2574c']])for(const [x,y]of list){c.fillStyle=m;c.beginPath();c.arc(W*x,H*y,H*.035,0,7);c.fill();c.strokeStyle='#ffffff';c.lineWidth=H*.006;c.stroke();}
 c.strokeStyle='#ffffff';c.lineWidth=H*.012;for(const [x0,y0,x1,y1]of [[.44,.33,.58,.2],[.58,.48,.7,.4],[.44,.67,.6,.82]]){c.beginPath();c.moveTo(W*x0,H*y0);c.quadraticCurveTo(W*(x0+x1)/2,H*(y0-.1),W*x1,H*y1);c.stroke();const a=Math.atan2(H*(y1-y0+.1),W*(x1-x0)/2);c.fillStyle='#ffffff';c.beginPath();c.moveTo(W*x1+Math.cos(a)*H*.035,H*y1+Math.sin(a)*H*.035);c.lineTo(W*x1+Math.cos(a+2.4)*H*.03,H*y1+Math.sin(a+2.4)*H*.03);c.lineTo(W*x1+Math.cos(a-2.4)*H*.03,H*y1+Math.sin(a-2.4)*H*.03);c.fill();}void r;void variant;
}
const figure=(c,x,y,s,arms,legs,color)=>{c.strokeStyle=color;c.fillStyle=color;c.lineCap='round';c.lineWidth=s*.13;c.beginPath();c.arc(x,y-s*.86,s*.12,0,7);c.fill();const line=pts=>{c.beginPath();pts.forEach(([u,v],i)=>i?c.lineTo(x+u*s,y+v*s):c.moveTo(x+u*s,y+v*s));c.stroke();};line([[0,-.62],[0,-.18]]);for(const a of arms)line([[0,-.58],...a]);for(const l of legs)line([[0,-.18],...l]);c.lineCap='butt';};
function exercise(c,W,H,r,variant){
 const bg=['#dcecf2','#f3e6d3','#e3edd8'][variant%3];c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle='#ffffff88';c.beginPath();c.arc(W*.34,H*.5,H*.4,0,7);c.fill();c.fillStyle='#00000012';c.beginPath();c.ellipse(W*.34,H*.86,H*.3,H*.05,0,0,7);c.fill();
 const P=[[[[-.3,-.86],[-.12,-1.12]],[[.3,-.86],[.12,-1.12]]],[[[-.16,.2],[-.18,.6]],[[.16,.2],[.18,.6]]]],Q=[[[[-.34,-.56],[-.64,-.6]],[[.34,-.56],[.64,-.6]]],[[[-.3,.16],[-.34,.6]],[[.26,.2],[.5,.58]]]];const [arms,legs]=variant%2?Q:P;figure(c,W*.34,H*.58,H*.42,arms,legs,['#2f77b5','#c9573f','#4f8a5a'][variant%3]);
 c.strokeStyle='#ffffff';c.lineWidth=H*.03;c.beginPath();c.arc(W*.78,H*.36,H*.15,0,7);c.stroke();c.strokeStyle='#f0a53a';c.beginPath();c.arc(W*.78,H*.36,H*.15,-1.57,1.9);c.stroke();number(c,W*.735,H*.31,H*.1,[2,4],'#33424d');for(let k=0;k<4;k++){c.fillStyle=k<2?'#4f8a5a':'#ffffff';rr(c,W*(.64+k*.075),H*.68,W*.055,H*.05,H*.025);}bars(c,W*.64,H*.79,[W*.28],H*.03,0,'#8794a3');void r;
}
function scan(c,W,H,r,variant){
 c.fillStyle='#07090b';c.fillRect(0,0,W,H);const n=W/H>1.2?2:1;
 for(let k=0;k<n;k++){const x=W*(n>1?.27+k*.46:.5),y=H*.5,q=H*.38;
  if((k+variant)%2===0){const g=c.createRadialGradient(x,y,q*.1,x,y,q);g.addColorStop(0,'#5a6268');g.addColorStop(.75,'#8f989d');g.addColorStop(.9,'#dfe4e6');g.addColorStop(1,'#1a1e21');c.fillStyle=g;c.beginPath();c.ellipse(x,y,q*.82,q,0,0,7);c.fill();c.fillStyle='#2b3034';for(const s of [-1,1]){c.beginPath();c.ellipse(x+s*q*.16,y-q*.05,q*.09,q*.28,s*.25,0,7);c.fill();}c.strokeStyle='#3a4045';c.lineWidth=H*.008;for(let i=0;i<9;i++)for(const s of [-1,1]){c.beginPath();c.arc(x+s*q*.46,y-q*.62+i*q*.155,q*.13,s>0?1.6:-1.4,s>0?4.4:1.4);c.stroke();}c.strokeStyle='#20262a';c.beginPath();c.moveTo(x,y-q*.92);c.lineTo(x,y+q*.92);c.stroke();}
  else{c.fillStyle='#23282b';rr(c,x-q*.7,y-q,q*1.4,q*2,q*.3);c.strokeStyle='#c9d0d3';c.lineWidth=H*.016;for(let i=0;i<7;i++)for(const s of [-1,1]){c.beginPath();c.ellipse(x+s*q*.3,y-q*.56+i*q*.2,q*.32,q*.13,s*-.18,s>0?-1.5:1.6,s>0?1.3:4.7);c.stroke();}c.fillStyle='#dfe4e6';for(let i=0;i<10;i++)rr(c,x-q*.05,y-q*.86+i*q*.18,q*.1,q*.13,q*.03);}
 }
 c.fillStyle='#4fd1c5';rr(c,W*.02,H*.04,W*.1,H*.03,H*.015);c.fillStyle='#7fb7e6';rr(c,W*.86,H*.93,W*.12,H*.03,H*.015);void r;
}
function brand(c,W,H,r,variant){
 const T=[['#0f2f66','#2f77c4','#8fc4ea'],['#123f4a','#2f8a8f','#a9dcd3'],['#2a2f5c','#5b6fc4','#c3cdf0']][variant%3],g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,T[0]);g.addColorStop(1,T[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
 for(let k=0;k<4;k++){c.fillStyle=T[2]+['22','2c','38','4c'][k];c.beginPath();c.moveTo(0,H);const y=H*(.46+k*.13);c.lineTo(0,y);c.bezierCurveTo(W*.3,y-H*(.22-k*.03),W*.55,y+H*.18,W,y-H*(.16-k*.05));c.lineTo(W,H);c.fill();}
 c.fillStyle='#ffffff';rr(c,W*.08,H*.24,W*.3,H*.075,H*.037);c.fillStyle='#ffffffaa';rr(c,W*.08,H*.37,W*.2,H*.04,H*.02);void r;
}
function price(c,W,H,r,variant){
 c.fillStyle='#0d141c';c.fillRect(0,0,W,H);const split=W*.58;c.strokeStyle='#1f2c39';c.lineWidth=H*.004;for(let k=1;k<6;k++){c.beginPath();c.moveTo(W*.03,H*k/6);c.lineTo(split,H*k/6);c.stroke();}
 let y=H*(.6-variant%2*.1);const n=22,w=(split-W*.06)/n;for(let k=0;k<n;k++){const next=Math.max(H*.14,Math.min(H*.84,y+(r()-.53)*H*.16)),up=next<y;c.fillStyle=c.strokeStyle=up?'#e2574c':'#3f8fd0';const x=W*.04+k*w;c.fillRect(x+w*.42,Math.min(y,next)-H*.04,w*.12,Math.abs(next-y)+H*.08);rr(c,x+w*.14,Math.min(y,next),w*.68,Math.max(H*.012,Math.abs(next-y)),1);y=next;}
 for(let k=0;k<7;k++){const y=H*(.07+k*.128);c.fillStyle=k%2?'#121c26':'#16222e';c.fillRect(split+W*.02,y,W*.38,H*.11);c.fillStyle='#dfe7ee';rr(c,split+W*.035,y+H*.035,W*(.07+r()*.04),H*.04,H*.012);const up=(k*3+variant)%5<3,m=up?'#e2574c':'#3f8fd0';number(c,split+W*.16,y+H*.028,H*.055,[1+(k*7+variant)%9,(k*3)%10,(k*5+2)%10],m);c.fillStyle=m;c.beginPath();const tx=split+W*.33,ty=y+H*.055;c.moveTo(tx-H*.02,ty+(up?H*.016:-H*.016));c.lineTo(tx+H*.02,ty+(up?H*.016:-H*.016));c.lineTo(tx,ty+(up?-H*.02:H*.02));c.fill();}
}
function guide(c,W,H,r,variant){
 c.fillStyle='#f4f5f3';c.fillRect(0,0,W,H);const tone=['#2f77b5','#7a5aa8','#2f8a7a'][variant%3];c.fillStyle=tone;c.fillRect(0,0,W*.2,H);for(let k=0;k<6;k++){const on=k===2;if(on){c.fillStyle='#ffffff';rr(c,W*.02,H*(.12+k*.13),W*.18,H*.1,H*.02);}number(c,W*.045,H*(.14+k*.13),H*.06,[6-k],on?tone:'#ffffffcc');c.fillStyle=on?tone:'#ffffff99';rr(c,W*.09,H*(.155+k*.13),W*.08,H*.03,H*.015);}
 c.fillStyle='#ffffff';rr(c,W*.24,H*.08,W*.72,H*.84,H*.03);const blocks=[[.27,.13,.18,.24,'#f3d9b8'],[.47,.13,.2,.16,'#cfe0ee'],[.69,.13,.24,.24,'#d9e8cf'],[.27,.56,.14,.3,'#e6d3e6'],[.43,.62,.24,.24,'#f3d3c9'],[.7,.52,.23,.34,'#dcdff0']];for(const [x,y,w,h,m]of blocks){c.fillStyle=m;rr(c,W*x,H*y,W*w,H*h,H*.015);c.fillStyle='#ffffffcc';rr(c,W*(x+.02),H*(y+h/2-.012),W*w*.5,H*.026,H*.013);}
 c.strokeStyle='#f0a53a';c.lineWidth=H*.014;c.setLineDash?.([H*.03,H*.02]);c.beginPath();c.moveTo(W*.34,H*.47);c.lineTo(W*.6,H*.47);c.lineTo(W*.6,H*.36);c.stroke();c.setLineDash?.([]);c.fillStyle='#e2574c';c.beginPath();c.arc(W*.34,H*.47,H*.026,0,7);c.fill();c.beginPath();c.arc(W*.6,H*.33,H*.03,0,7);c.fill();c.fillStyle='#ffffff';c.beginPath();c.arc(W*.6,H*.33,H*.012,0,7);c.fill();void r;
}
function cameras(c,W,H,r,variant){
 c.fillStyle='#0a0d10';c.fillRect(0,0,W,H);const g=H*.02,scene=(x,y,w,h,k,tally)=>{const T=[['#3a5f8a','#8fb3d6','#d8ad8d','#2b3b52'],['#6a3f5a','#d99aa8','#ad775b','#2f2433'],['#2f6a5f','#a3d1c0','#e2bea3','#1f3a35'],['#6a5a3a','#e6c98f','#c08b69','#3a3020']][k%4],s=c.createLinearGradient(0,y,0,y+h);s.addColorStop(0,T[0]);s.addColorStop(1,T[1]);c.fillStyle=s;c.fillRect(x,y,w,h);
   c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const people=k%3===0?[.5]:k%3===1?[.34,.66]:[.22,.5,.78];for(const u of people){const q=h*(people.length===1?.3:.2);c.fillStyle=T[3];c.beginPath();c.ellipse(x+w*u,y+h*1.02,q*1.1,q*1.25,0,0,7);c.fill();c.fillStyle=T[2];c.beginPath();c.arc(x+w*u,y+h*.95-q*1.45,q*.55,0,7);c.fill();}c.restore();
   c.strokeStyle=tally;c.lineWidth=h*.03;c.strokeRect(x+h*.015,y+h*.015,w-h*.03,h-h*.03);c.fillStyle='#000000aa';rr(c,x+w*.3,y+h*.86,w*.4,h*.1,h*.02);c.fillStyle='#ffffff';rr(c,x+w*.36,y+h*.895,w*.28,h*.03,h*.015);};
 const bw=(W-g*3)/2,bh=H*.52;scene(g,g,bw,bh,variant,'#ef4b3f');scene(g*2+bw,g,bw,bh,variant+1,'#48c774');const n=5,sw=(W-g*(n+1))/n,sh=H-bh-g*3;for(let k=0;k<n;k++)scene(g+k*(sw+g),bh+g*2,sw,sh,variant+k+2,'#39424a');void r;
}
function photo(c,W,H,r,variant){
 const v=variant%6,T=[['#6fb3e0','#d9eef6','#2f7fae','#f0dfb8'],['#8fc4e6','#f3f1e4','#5f9a5a','#8fbf6f'],['#f0b48a','#f9e3c3','#5a7fae','#c9b28f'],['#a9d3c4','#eef3e2','#3f7a5c','#6fa06a'],['#1f2f5c','#8f7fb0','#1c2440','#2a3358'],['#9fd0ea','#fbeef0','#7fae6a','#e3a9c0']][v],s=c.createLinearGradient(0,0,0,H*.6);s.addColorStop(0,T[0]);s.addColorStop(1,T[1]);c.fillStyle=s;c.fillRect(0,0,W,H);
 const hill=(base,amp,m,seed)=>{const q=rnd(seed);c.fillStyle=m;c.beginPath();c.moveTo(0,H);c.lineTo(0,H*base);for(let x=0;x<=10;x++)c.quadraticCurveTo(W*(x-.5)/10,H*(base-amp*q()),W*x/10,H*(base-amp*q()*.5));c.lineTo(W,H);c.fill();};
 if(v===4){ // 강 건너 도시의 밤
  c.fillStyle='#f6e7b0';c.beginPath();c.arc(W*.78,H*.2,H*.07,0,7);c.fill();for(let k=0;k<15;k++){const x=W*(k*.067),w=W*.058,h=H*(.16+r()*.34);c.fillStyle=k%2?'#1c2440':'#2a3358';c.fillRect(x,H*.72-h,w,h);c.fillStyle='#f6cf7a';for(let y=0;y<h/H/.055-1;y++)for(let q=0;q<3;q++)if(r()>.45)c.fillRect(x+w*(.16+q*.27),H*.72-h+H*(.025+y*.055),w*.13,H*.022);}
  const g=c.createLinearGradient(0,H*.72,0,H);g.addColorStop(0,'#33406e');g.addColorStop(1,'#151b33');c.fillStyle=g;c.fillRect(0,H*.72,W,H*.28);c.fillStyle='#f6cf7a66';for(let k=0;k<16;k++)rr(c,W*r()*.96,H*(.75+r()*.2),W*.03,H*.008,H*.004);return;
 }
 if(v!==2){c.fillStyle='#ffffffcc';for(const [x,y,q]of [[.2,.18,.07],[.27,.2,.09],[.34,.19,.06],[.7,.27,.05],[.76,.26,.07]]){c.beginPath();c.ellipse(W*x,H*y,H*q*1.6,H*q*.6,0,0,7);c.fill();}}else{c.fillStyle='#fff1cf';c.beginPath();c.arc(W*.62,H*.4,H*.1,0,7);c.fill();}
 hill(.58,.16,T[2]+'66',5);hill(.62,.08,T[2],17);c.fillStyle=T[3];c.beginPath();c.moveTo(0,H);c.lineTo(0,H*.86);c.quadraticCurveTo(W*.4,H*.7,W,H*.9);c.lineTo(W,H);c.fill();
 if(v===0||v===2){c.fillStyle='#ffffff55';for(let k=0;k<6;k++)rr(c,W*(.1+r()*.75),H*(.66+k*.03),W*(.06+r()*.1),H*.006,H*.003);}
 if(v===1||v===3)for(let k=0;k<(v===3?13:6);k++){const x=W*(.04+(k+.5*r())*(v===3?.075:.165)),y=H*(.8+r()*.1),q=H*(.1+r()*.08);c.fillStyle=k%2?'#2f5f46':'#457a55';c.beginPath();c.moveTo(x,y-q*1.9);c.lineTo(x+q*.52,y);c.lineTo(x-q*.52,y);c.fill();}
 if(v===5)for(let k=0;k<90;k++){c.fillStyle=['#e88fb0','#f7d9e2','#d96f95','#ffffff'][k%4];c.beginPath();c.arc(W*r(),H*(.8+r()*.2),H*(.007+r()*.009),0,7);c.fill();}
}
/** 같은 풍경이 모든 방의 TV 에 뜨지 않게 — 공간 성격마다 다른 풍경에서 시작한다 */
export const pictureVariant=(character,kind)=>kind==='photo'?[...(character||'')].reduce((n,ch)=>(n*31+ch.charCodeAt(0))%9973,7)%6:0;
/** 화상 통화 — 화면 가득한 상대방, 구석의 내 모습, 아래의 둥근 단추들 */
function call(c,W,H,r,variant){
 const person=(x,y,w,h,k)=>{const [bg,skin,hair,shirt]=[['#cfdde6','#d8ad8d','#3a302b','#f1f3f2'],['#dfe6d6','#e2bea3','#493e3b','#4f7f9c'],['#e6dccb','#c08b69','#242c2d','#8f6f9c']][k%3];c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=bg;c.fillRect(x,y,w,h);c.fillStyle='#ffffff55';c.fillRect(x+w*.08,y,w*.2,h*.6);
  const cx=x+w*.5,q=h*.2;c.fillStyle=hair;c.beginPath();c.ellipse(cx,y+h*.4,q*1.12,q*1.25,0,0,7);c.fill();if(k%3===1)c.fillRect(cx-q*1.12,y+h*.4,q*2.24,q*1.7);c.fillStyle=shirt;c.beginPath();c.ellipse(cx,y+h*1.06,q*2.3,q*1.75,0,0,7);c.fill();c.fillStyle=skin;c.fillRect(cx-q*.32,y+h*.55,q*.64,h*.2);c.beginPath();c.ellipse(cx,y+h*.45,q*.86,q*1.05,0,0,7);c.fill();
  c.fillStyle=hair;c.beginPath();c.ellipse(cx,y+h*.31,q*.9,q*.42,0,Math.PI,0);c.fill();c.fillStyle='#2b3036';for(const s of [-1,1]){c.beginPath();c.arc(cx+s*q*.34,y+h*.44,q*.075,0,7);c.fill();}c.strokeStyle='#8a4a42';c.lineWidth=q*.08;c.beginPath();c.arc(cx,y+h*.5,q*.27,.35,2.8);c.stroke();c.restore();};
 person(0,0,W,H,variant);person(W*.74,H*.05,W*.22,H*.26,variant+1);c.strokeStyle='#ffffff';c.lineWidth=H*.012;c.strokeRect(W*.74,H*.05,W*.22,H*.26);
 for(const [k,m]of ['#3a4650','#3a4650','#e2453c','#3a4650'].entries()){c.fillStyle=m;c.beginPath();c.arc(W*(.38+k*.08),H*.9,H*.05,0,7);c.fill();c.fillStyle='#ffffff';rr(c,W*(.38+k*.08)-H*.02,H*.89,H*.04,H*.02,H*.01);}void r;
}
/** 게임 — 넓은 들판과 상대, 조준점, 작은 지도와 체력 막대 */
function game(c,W,H,r,variant){
 const T=[['#6f8fc4','#d9c9a0','#7a9a5a'],['#3a2f5a','#a35f7a','#4a4668'],['#7fb8c4','#e6dcb4','#b99a5f']][variant%3],s=c.createLinearGradient(0,0,0,H*.55);s.addColorStop(0,T[0]);s.addColorStop(1,T[1]);c.fillStyle=s;c.fillRect(0,0,W,H*.55);c.fillStyle=T[2];c.fillRect(0,H*.5,W,H*.5);
 for(let k=0;k<7;k++){const w=W*(.06+r()*.09),h=H*(.1+r()*.22),x=W*(.02+k*.14);c.fillStyle=k%2?'#00000040':'#0000002a';rr(c,x,H*.52-h,w,h,3);}
 for(const [x,q,m]of [[.3,.12,'#d9473a'],[.62,.2,'#2f6fd0'],[.8,.09,'#d9473a']]){const y=H*(.56+q*.9);c.fillStyle='#00000040';c.beginPath();c.ellipse(W*x,y,H*q*.4,H*q*.1,0,0,7);c.fill();c.fillStyle=m;rr(c,W*x-H*q*.2,y-H*q*.95,H*q*.4,H*q*.9,H*q*.12);c.fillStyle='#e8c9a5';c.beginPath();c.arc(W*x,y-H*q*1.1,H*q*.17,0,7);c.fill();c.fillStyle='#00000066';rr(c,W*x-H*q*.3,y-H*q*1.5,H*q*.6,H*.018,3);c.fillStyle='#5fd08a';rr(c,W*x-H*q*.3,y-H*q*1.5,H*q*.42,H*.018,3);}
 c.strokeStyle='#ffffff';c.lineWidth=H*.007;c.beginPath();c.arc(W*.5,H*.5,H*.035,0,7);c.moveTo(W*.5-H*.06,H*.5);c.lineTo(W*.5+H*.06,H*.5);c.moveTo(W*.5,H*.44);c.lineTo(W*.5,H*.56);c.stroke();
 c.fillStyle='#0b1420cc';rr(c,W*.8,H*.05,W*.17,H*.27,H*.02);c.fillStyle='#4f8a6f';rr(c,W*.82,H*.08,W*.13,H*.21,H*.01);for(const [x,y,m]of [[.85,.14,'#f6c453'],[.9,.21,'#d9473a'],[.88,.12,'#7fb7e6']]){c.fillStyle=m;c.beginPath();c.arc(W*x,H*y,H*.014,0,7);c.fill();}
 c.fillStyle='#0b1420cc';rr(c,W*.3,H*.88,W*.4,H*.09,H*.02);for(let k=0;k<5;k++){c.fillStyle=['#e2574c','#4fd1c5','#f6c453','#8e7cc3','#5fd08a'][k];rr(c,W*(.32+k*.075),H*.9,W*.05,H*.05,H*.01);}c.fillStyle='#0b1420cc';rr(c,W*.03,H*.88,W*.2,H*.045,H*.02);c.fillStyle='#e2574c';rr(c,W*.035,H*.888,W*.14,H*.029,H*.012);
}
/** 수하물 투시 — 여행 가방 윤곽과 겹친 물건들 */
function xray(c,W,H,r,variant){
 c.fillStyle='#f3f6f4';c.fillRect(0,0,W,H);c.fillStyle='#dfe6e6';c.fillRect(0,H*.82,W,H*.05);
 for(const [x,k]of [[.29,0],[.72,1]]){const w=W*.34,h=H*.56,x0=W*x-w/2,y0=H*.22;c.fillStyle='#f0a53a55';rr(c,x0,y0,w,h,H*.04);c.strokeStyle='#c9772f';c.lineWidth=H*.012;c.strokeRect(x0+H*.02,y0+H*.02,w-H*.04,h-H*.04);c.beginPath();c.moveTo(x0+w*.36,y0);c.lineTo(x0+w*.36,y0-H*.07);c.lineTo(x0+w*.64,y0-H*.07);c.lineTo(x0+w*.64,y0);c.stroke();
  c.fillStyle='#2f6fb0aa';if((k+variant)%2){rr(c,x0+w*.12,y0+h*.14,w*.44,h*.3,4);c.fillStyle='#4f9a5aaa';c.beginPath();c.arc(x0+w*.74,y0+h*.36,h*.16,0,7);c.fill();c.fillStyle='#2f6fb0aa';rr(c,x0+w*.2,y0+h*.6,w*.6,h*.1,4);}
  else{c.beginPath();c.arc(x0+w*.3,y0+h*.36,h*.18,0,7);c.fill();c.fillStyle='#4f9a5aaa';rr(c,x0+w*.52,y0+h*.18,w*.34,h*.22,4);c.fillStyle='#2f6fb0cc';rr(c,x0+w*.16,y0+h*.66,w*.12,h*.2,4);rr(c,x0+w*.34,y0+h*.6,w*.1,h*.28,4);}
 }
 c.strokeStyle='#d9473a';c.lineWidth=H*.01;c.strokeRect(W*.58,H*.5,W*.16,H*.2);bars(c,W*.03,H*.05,[W*.18],H*.04,0,'#5d6b78');void r;
}
/** 레이더 — 동심원과 훑는 빛, 표적 */
function radar(c,W,H,r,variant){
 c.fillStyle='#04120e';c.fillRect(0,0,W,H);const x=W*.4,y=H*.5,q=H*.44;c.strokeStyle='#1f6f52';c.lineWidth=H*.005;for(let k=1;k<5;k++){c.beginPath();c.arc(x,y,q*k/4,0,7);c.stroke();}for(let k=0;k<6;k++){const a=k*Math.PI/6;c.beginPath();c.moveTo(x-Math.cos(a)*q,y-Math.sin(a)*q);c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);c.stroke();}
 const a0=.6+variant;for(let k=0;k<14;k++){c.fillStyle='#48e07a'+(k<4?'30':'14');c.beginPath();c.moveTo(x,y);c.arc(x,y,q,a0-k*.06,a0-(k-1)*.06);c.fill();}
 for(let k=0;k<9;k++){const a=r()*6.28,d=q*(.2+r()*.7),u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;c.fillStyle=k%4===0?'#f6c453':'#7ff0a8';c.beginPath();c.arc(u,v,H*.013,0,7);c.fill();c.fillStyle='#7ff0a899';rr(c,u+H*.025,v-H*.02,H*.08,H*.014,3);rr(c,u+H*.025,v+H*.004,H*.05,H*.012,3);}
 for(let k=0;k<6;k++){const yy=H*(.1+k*.14);c.fillStyle='#0c2a20';rr(c,W*.7,yy,W*.27,H*.1,H*.012);c.fillStyle='#7ff0a8';rr(c,W*.72,yy+H*.03,W*.09,H*.035,H*.01);c.fillStyle=k===2?'#f6c453':'#2f8a63';rr(c,W*.84,yy+H*.03,W*.1,H*.035,H*.01);}
}
/** 영상 편집 — 미리 보기와 여러 줄의 시간 막대 */
function timeline(c,W,H,r,variant){
 c.fillStyle='#1b1d22';c.fillRect(0,0,W,H);const s=c.createLinearGradient(0,H*.05,0,H*.52);s.addColorStop(0,['#3f77b5','#c9573f','#2f8a7a'][variant%3]);s.addColorStop(1,'#f3d9a5');c.fillStyle=s;c.fillRect(W*.36,H*.05,W*.6,H*.47);c.fillStyle='#2b2320';c.beginPath();c.ellipse(W*.62,H*.54,H*.17,H*.2,0,Math.PI,0);c.fill();c.fillStyle='#d8ad8d';c.beginPath();c.arc(W*.62,H*.29,H*.08,0,7);c.fill();
 for(let j=0;j<3;j++)for(let i=0;i<3;i++){c.fillStyle=['#4a5f7a','#7a5f4a','#4f7a63'][(i+j)%3];c.fillRect(W*(.03+i*.105),H*(.07+j*.155),W*.095,H*.13);}
 c.fillStyle='#26292f';c.fillRect(0,H*.56,W,H*.44);const C=['#5b8fd6','#8e7cc3','#4fb58a','#e0a63f'];for(let j=0;j<4;j++){let x=W*.05;const y=H*(.6+j*.095);while(x<W*.96){const w=W*(.05+r()*.14);c.fillStyle=C[j];rr(c,x,y,Math.min(w,W*.97-x),H*.075,H*.01);if(j===2){c.fillStyle='#ffffff55';for(let u=x+3;u<Math.min(x+w,W*.97)-3;u+=5){const a=H*(.008+r()*.024);c.fillRect(u,y+H*.0375-a,2,a*2);}}x+=w+W*.008;}}
 c.fillStyle='#ef4b3f';c.fillRect(W*(.42+variant*.07),H*.56,W*.004,H*.44);
}
/** 도면 — 평면도와 치수선 */
function cad(c,W,H,r,variant){
 c.fillStyle='#fbfcfc';c.fillRect(0,0,W,H);c.strokeStyle='#e4ebee';c.lineWidth=1;for(let x=0;x<W;x+=H*.06){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=0;y<H;y+=H*.06){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
 c.fillStyle='#2d3b46';c.fillRect(0,0,W,H*.07);c.fillRect(W*.86,H*.07,W*.14,H*.93);for(let k=0;k<7;k++){c.fillStyle=['#5b8fd6','#e0a63f','#4fb58a'][k%3];rr(c,W*.88,H*(.12+k*.115),W*.1,H*.07,H*.01);}
 c.strokeStyle='#2b4a63';c.lineWidth=H*.016;c.strokeRect(W*.1,H*.2,W*.66,H*.62);c.lineWidth=H*.011;c.beginPath();const v=variant%2?.42:.5;c.moveTo(W*v,H*.2);c.lineTo(W*v,H*.5);c.moveTo(W*.1,H*.5);c.lineTo(W*.32,H*.5);c.moveTo(W*v,H*.5);c.lineTo(W*.76,H*.5);c.moveTo(W*.6,H*.5);c.lineTo(W*.6,H*.82);c.stroke();
 c.lineWidth=H*.005;c.strokeStyle='#d9473a';c.beginPath();c.arc(W*.32,H*.5,H*.14,0,1.57);c.moveTo(W*.1,H*.13);c.lineTo(W*.76,H*.13);c.moveTo(W*.05,H*.2);c.lineTo(W*.05,H*.82);c.stroke();c.fillStyle='#5b8fd644';c.fillRect(W*.13,H*.24,W*.14,H*.16);c.fillRect(W*.64,H*.58,W*.09,H*.18);c.fillStyle='#e0a63f55';c.beginPath();c.arc(W*.62,H*.35,H*.07,0,7);c.fill();void r;
}
/** 초음파 — 부채꼴 안의 결 */
function ultrasound(c,W,H,r){
 c.fillStyle='#05070a';c.fillRect(0,0,W,H);const x=W*.44,y=H*.02,q=H*.9;c.save();c.beginPath();c.moveTo(x,y);c.arc(x,y,q,.85,2.29);c.closePath();c.clip();c.fillStyle='#2b3033';c.fillRect(0,0,W,H);
 for(let k=0;k<260;k++){const a=.85+r()*1.44,d=q*(.12+r()*.88),g=70+Math.floor(r()*120);c.strokeStyle=`rgba(${g},${g+4},${g+8},.5)`;c.lineWidth=H*.008;c.beginPath();c.arc(x,y,d,a,a+.05+r()*.09);c.stroke();}
 c.fillStyle='#0a0c0e';c.beginPath();c.ellipse(x-H*.04,H*.52,H*.19,H*.13,-.2,0,7);c.fill();c.fillStyle='#aeb6ba';c.beginPath();c.ellipse(x-H*.02,H*.56,H*.08,H*.055,-.3,0,7);c.fill();c.beginPath();c.arc(x+H*.07,H*.51,H*.045,0,7);c.fill();c.restore();
 c.strokeStyle='#f6c453';c.lineWidth=H*.006;c.setLineDash?.([H*.02,H*.015]);c.beginPath();c.moveTo(x-H*.2,H*.5);c.lineTo(x+H*.13,H*.53);c.stroke();c.setLineDash?.([]);bars(c,W*.8,H*.1,[W*.15,W*.11,W*.13,W*.09],H*.03,H*.04,'#7fb7e6');
}
/** 내시경 — 둥근 시야 안의 붉은 주름 */
function endoscopy(c,W,H,r){
 c.fillStyle='#06070a';c.fillRect(0,0,W,H);const x=W*.42,y=H*.5,q=H*.46,g=c.createRadialGradient(x+q*.1,y-q*.05,q*.08,x,y,q);g.addColorStop(0,'#3a0f0c');g.addColorStop(.3,'#a84638');g.addColorStop(.75,'#e08a76');g.addColorStop(1,'#c9604f');c.fillStyle=g;c.beginPath();c.arc(x,y,q,0,7);c.fill();
 for(let k=1;k<6;k++){c.strokeStyle='#f4b5a266';c.lineWidth=H*.02;c.beginPath();c.ellipse(x+q*.1*(1-k/6),y-q*.05,q*(.12+k*.15),q*(.1+k*.14),r()*.6,.3+r(),5.4+r());c.stroke();}c.fillStyle='#ffe9e0aa';for(const [a,b,s]of [[-.4,-.35,.06],[.45,.3,.04],[-.2,.5,.03]]){c.beginPath();c.ellipse(x+q*a,y+q*b,q*s*1.6,q*s,.5,0,7);c.fill();}
 bars(c,W*.76,H*.12,[W*.18,W*.12],H*.035,H*.04,'#c9dcea');c.fillStyle='#1b2530';rr(c,W*.76,H*.4,W*.2,H*.24,H*.02);c.fillStyle='#e08a76';c.beginPath();c.arc(W*.86,H*.52,H*.09,0,7);c.fill();bars(c,W*.76,H*.74,[W*.16,W*.2,W*.1],H*.03,H*.04,'#5d8fb0');
}
/** 진료 기록 — 환자 목록과 추이 그래프, 처방 표 */
function record(c,W,H,r,variant){
 c.fillStyle='#f3f7f8';c.fillRect(0,0,W,H);const tone=['#2f7f8a','#3b6fa8','#4a7a5f'][variant%3];c.fillStyle=tone;c.fillRect(0,0,W,H*.1);c.fillStyle='#ffffff';rr(c,W*.03,H*.035,W*.18,H*.035,H*.017);
 for(let k=0;k<7;k++){const y=H*(.14+k*.118);c.fillStyle=k===1?tone+'33':'#ffffff';rr(c,W*.02,y,W*.24,H*.1,H*.012);c.fillStyle=k===1?tone:'#c3d0d6';c.beginPath();c.arc(W*.05,y+H*.05,H*.028,0,7);c.fill();c.fillStyle='#4a5b66';rr(c,W*.08,y+H*.025,W*(.08+r()*.05),H*.022,H*.01);c.fillStyle='#b3c0c7';rr(c,W*.08,y+H*.06,W*(.1+r()*.05),H*.018,H*.009);}
 c.fillStyle='#ffffff';rr(c,W*.29,H*.14,W*.68,H*.36,H*.015);c.strokeStyle='#e3eaed';c.lineWidth=H*.004;for(let k=1;k<4;k++){c.beginPath();c.moveTo(W*.31,H*(.14+k*.09));c.lineTo(W*.95,H*(.14+k*.09));c.stroke();}
 for(const [m,b]of [['#d9574a',.26],['#2f77b5',.37]]){c.strokeStyle=m;c.lineWidth=H*.009;c.beginPath();for(let k=0;k<=12;k++){const x=W*(.32+k*.052),y=H*(b+(r()-.5)*.09);k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
 for(let k=0;k<5;k++){const y=H*(.54+k*.085);c.fillStyle=k%2?'#ffffff':'#e9f0f2';c.fillRect(W*.29,y,W*.68,H*.078);c.fillStyle='#4a5b66';rr(c,W*.31,y+H*.028,W*(.12+r()*.1),H*.022,H*.01);c.fillStyle='#9fb0b9';rr(c,W*.6,y+H*.028,W*.1,H*.022,H*.01);c.fillStyle=k===2?'#e0a63f':'#5fb37a';rr(c,W*.86,y+H*.02,W*.08,H*.036,H*.018);}
}
/** 카메라를 지켜보는 방 — 이어 붙인 화면도 지도 · 지표가 아니라 낱장마다 카메라 격자를 띄운다(CCTV 관제센터 · 통합경비실) */
const FEED_WALLS=new Set(['city-cctv','guard-office']);
export const feedWall=character=>FEED_WALLS.has(character);
function monitorFeeds(c,W,H,r,variant,[cols,rows]){for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){c.save();c.translate(i*W/cols,j*H/rows);c.beginPath();c.rect(0,0,W/cols,H/rows);c.clip();monitorGrid(c,W/cols,H/rows,r,variant+i+j*3);c.restore();}}
const DRAW={...PICTURES,call,ultrasound,endoscopy,record,game,xray,radar,timeline,cad,lesson,poster,food,tactic,exercise,scan,brand,price,guide,cameras,photo,monitor:(c,W,H,r,v,wall,tiles)=>wall&&tiles?monitorFeeds(c,W,H,r,v,tiles):wall?monitorWall(c,W,H,r):monitorGrid(c,W,H,r,v),slides,menu,departures,movie,vitals,status,queue,notice,score,advert};
/**
 * 화면 그림 한 장(캔버스). 브라우저에서만 쓴다.
 * @param aspect 가로 ÷ 세로   @param variant 같은 공간의 화면끼리 다르게   @param wall 이어 붙인 화면(비디오월)인가
 * @param tiles 낱장마다 따로 그릴 때의 [가로 장 수, 세로 장 수](카메라 격자)
 */
export function screenCanvas(kind,{aspect=16/9,variant=0,wall=false,tiles=null}={}){
 const H=540,W=Math.round(H*Math.min(12,Math.max(.5,aspect))),canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 DRAW[kind](canvas.getContext('2d'),W,H,rnd(kind.length*977+variant*131+7),variant,wall,tiles);return canvas;
}
/** 태블릿 앞면 — 검은 테두리 안에 위의 그림을 띄운다(제품 사진 한 장이 앞면 전체인 기기) */
export function deviceCanvas(kind,{aspect=1.56,variant=0}={}){
 const H=420,W=Math.round(H*aspect),b=H*.055,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
 c.fillStyle='#1b2024';rr(c,0,0,W,H,H*.05);c.drawImage(screenCanvas(kind,{aspect:(W-b*2)/(H-b*2),variant}),b,b,W-b*2,H-b*2);return canvas;
}
