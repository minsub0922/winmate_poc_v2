// 화면에 띄우는 그림 — 디스플레이 제품은 제품 사진 속 시연 화면(패션 광고 · 풍경)을 그대로 띄운다.
//   그 화면이 공간과 어긋나는 곳만 공간에 맞는 화면으로 바꾼다: 관제실의 비디오월에 패션 광고가 떠 있으면 방이 매장으로 읽힌다.
//   여기 없는 공간(매장 · 로비 · 객실 …)은 제품 사진 그대로다. 글자는 쓰지 않는다 — 막대와 도형만으로 무엇인지 읽히게 한다.
//   monitor 관제 화면(지도 · 지표 / 카메라 격자) · vitals 환자 감시 · status 생산 현황 · queue 순번 안내 · notice 안내판 · slides 발표 장표 ·
//   menu 메뉴판 · departures 출발 안내 · movie 상영 화면 · score 점수판 · advert 광고
const group=(kind,names)=>names.split(' ').map(name=>[name,kind]);
const BY_CHARACTER=Object.fromEntries([
 ...group('monitor','control-room plant-control command-room dealing-room sub-control broadcast-room plant-room rooftop-plant telecom-room'),
 ...group('vitals','operating-room'),
 ...group('status','assembly-line cleanroom shipping-dock cold-warehouse lab'),
 ...group('queue','civil-service bank-hall bank-wait bank-teller bank-branch atm-zone hospital-front clinic-wait telco-counter'),
 ...group('notice','library study-room print-corner care-dining community-hall care-room nursing-station exhibition docent-desk clinic treatment-room rehab-room dorm classroom k12-class digital-class computer-lab teachers-room academy-front office-lounge office-cafe study-lounge community-lounge coin-laundry laundromat-wait laundry-pay info-desk kiosk-zone unmanned-entry elevator-hall model-house golf-play'),
 ...group('menu','restaurant private-dining pub-bar cafe-hall'),
 ...group('slides','auditorium banquet lecture-hall boardroom meeting-room training-room briefing-room press-room consult-room exec-office ceo-office director-office open-office'),
 ...group('menu','cafe-terrace cafe-counter bakery-display unmanned-cafe food-court canteen concession breakfast-buffet snack-zone fellowship mess-gym'),
 ...group('departures','platform ticket-hall airport-arrival bus-stop'),
 ...group('movie','cinema'),
 ...group('score','stadium-board stadium-stand sports-field'),
 ...group('advert','ride-queue outdoor-stage gate-plaza'),
]);
// 화면을 바꾸는 제품군 — 키오스크 · 태블릿 · 모니터는 그대로 둔다. 전자칠판은 회의 공간에서만 장표를 띄운다(교실의 칠판은 제 수업 화면 그대로)
const FAMILIES=new Set(['videowall','led','ledwall','signage','outsign','tv','cinema','epaper']);
const BOARD_ROOMS=new Set('boardroom meeting-room training-room briefing-room press-room consult-room exec-office ceo-office director-office'.split(' '));
// 식당 · 휴게 공간의 TV 는 TV 화면 그대로 — 광고가 뜨는 사이니지만 바꾼다
const SIGNS_ONLY=new Set('restaurant private-dining pub-bar cafe-hall office-lounge office-cafe study-lounge community-lounge golf-play model-house dorm'.split(' '));
/**
 * 이 화면에 띄울 그림의 종류. 제품 사진을 그대로 둘 화면이면 null.
 * @param order 같은 공간의 화면들 가운데 몇 번째인지(0부터, 큰 화면이 먼저) — 출발 안내는 하나만 바꾸고 나머지는 광고로 둔다
 * @param width 화면 전체의 가로(m) — 이어 붙인 화면은 합친 너비
 */
export function screenContent(character,family,{order=0,width=0}={}){
 const kind=BY_CHARACTER[character];if(!kind)return null;
 if(family==='board')return kind==='slides'&&BOARD_ROOMS.has(character)?kind:null;
 if(family==='spatial')return character==='exhibition'?'movie':null; // 전시실의 입체 사이니지는 작품
 if(!FAMILIES.has(family)||family==='tv'&&SIGNS_ONLY.has(character))return null;
 if(kind==='departures')return order===0?kind:null;
 if(kind==='movie')return width>=3?kind:null; // 상영관은 스크린만
 if(kind==='advert')return width>=2||character==='outdoor-stage'?kind:null; // 무대 화면과 대기열 · 광장의 큰 화면만
 if(character==='exhibition'&&width>=2.5)return 'movie'; // 전시실의 큰 화면은 작품 한 점
 return kind;
}
/** 이어 붙인 실외 LED 에 띄울 그림 — 경기장은 점수판, 그 밖(광장 · 외벽 · 정류장)은 광고 */
export const outdoorContent=character=>BY_CHARACTER[character]==='score'?'score':'advert';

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
 c.fillStyle='#ffffffaa';rr(c,W*.05,H*.1,W*.2,H*.05,H*.025);number(c,W*.06,H*.26,H*.42,[1+variant%8,2,7],'#ffffff');c.fillStyle='#ffffff55';rr(c,W*.05,H*.8,W*.3,H*.05,H*.025);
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
const DRAW={monitor:(c,W,H,r,v,wall)=>wall?monitorWall(c,W,H,r):monitorGrid(c,W,H,r,v),slides,menu,departures,movie,vitals,status,queue,notice,score,advert};
/**
 * 화면 그림 한 장(캔버스). 브라우저에서만 쓴다.
 * @param aspect 가로 ÷ 세로   @param variant 같은 공간의 화면끼리 다르게   @param wall 이어 붙인 화면(비디오월)인가
 */
export function screenCanvas(kind,{aspect=16/9,variant=0,wall=false}={}){
 const H=540,W=Math.round(H*Math.min(12,Math.max(.5,aspect))),canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 DRAW[kind](canvas.getContext('2d'),W,H,rnd(kind.length*977+variant*131+7),variant,wall);return canvas;
}
