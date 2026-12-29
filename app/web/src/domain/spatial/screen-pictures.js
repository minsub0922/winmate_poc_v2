// 화면에 띄우는 그림 둘째 묶음(2026-12-28) — 이름을 가리고 맞히는 시험에서 "화면이 공간과 상관없다"고 지적된 곳의 그림들.
//   각 함수는 (캔버스, 너비, 높이, 난수, 변형 번호). 글자는 쓰지 않는다. 고르는 규칙은 screen-content.js
const rr=(c,x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,Math.max(0,r));else c.rect(x,y,w,h);c.fill();};
const bars=(c,x,y,widths,h,gap,color)=>{c.fillStyle=color;widths.forEach((w,i)=>rr(c,x,y+i*(h+gap),w,h,h/2));};
const disc=(c,x,y,r,m)=>{c.fillStyle=m;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
const oval=(c,x,y,a,b,m,t=0)=>{c.fillStyle=m;c.beginPath();c.ellipse(x,y,a,b,t,0,7);c.fill();};
const line=(c,points,w,m,close=false)=>{c.strokeStyle=m;c.lineWidth=w;c.lineJoin=c.lineCap='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();c.stroke();};
const shape=(c,points,m)=>{c.fillStyle=m;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const fade=(c,y0,y1,...stops)=>{const g=c.createLinearGradient(0,y0,0,y1);stops.forEach((m,i)=>g.addColorStop(i/(stops.length-1),m));return g;};
const paper=(c,W,H,m)=>{c.fillStyle=m;c.fillRect(0,0,W,H);};

/** 스포츠 중계 — 관중석 앞을 달리는 선수 둘과 공, 골대, 점수 자막. 위에서 내려다본 운동장(전술판)과 헷갈리지 않게 선수를 크게 */
function sports(c,W,H,r,variant){
 const M=variant%2?['#f2c230','#f4f1e6']:['#d9473a','#f4f1e6'],N=variant%2?['#2f8a5f','#1d3a2c']:['#2f5fae','#1d2f52'];
 paper(c,W,H,'#27364a');for(let y=0;y<9;y++)for(let x=0;x<W/(H*.045);x++)disc(c,x*H*.045+(y%2)*H*.022,H*(.03+y*.038),H*.014,['#d9b59a','#7f95ab','#c9674f','#e6ddc6','#4f647d'][Math.floor(r()*5)]);
 c.fillStyle='#e9ecee';c.fillRect(0,H*.37,W,H*.07);for(let k=0;k<6;k++){c.fillStyle=['#2f6fb0','#e2a13f','#3f8f6a'][k%3];rr(c,W*(.03+k*.165),H*.385,W*.11,H*.04,H*.01);}
 c.fillStyle=fade(c,H*.44,H,'#4a9a55','#5fb065');c.fillRect(0,H*.44,W,H*.56);for(let k=0;k<6;k+=2)shape(c,[[W*(.5+(k-3)*.17),H*.44],[W*(.5+(k-2)*.17),H*.44],[W*(.5+(k-2)*.32),H],[W*(.5+(k-3)*.32),H]],'#ffffff18');line(c,[[0,H*.62],[W,H*.56]],H*.012,'#ffffffcc');
 line(c,[[W*.8,H*.52],[W*.8,H*.24],[W*.99,H*.2],[W*.99,H*.5]],H*.018,'#ffffff');for(let k=1;k<7;k++)line(c,[[W*(.8+k*.027),H*(.24-k*.006)],[W*(.8+k*.027),H*.51]],H*.004,'#ffffff77');
 const man=(x,y,s,[shirt,pants],lean)=>{const p=(u,v)=>[x+(u+v*lean)*s,y-v*s];oval(c,x+s*.1,y+s*.02,s*.42,s*.09,'#00000033');line(c,[p(0,.62),p(.2,.34),p(.05,.02)],s*.13,'#c98f6b');line(c,[p(0,.62),p(-.2,.4),p(-.42,.2)],s*.13,'#c98f6b');line(c,[p(0,.66),p(.14,.44)],s*.19,pants);line(c,[p(0,.66),p(-.14,.48)],s*.19,pants);
  line(c,[p(0,.72),p(.04,1.08)],s*.28,shirt);line(c,[p(.06,1.12),p(.32,.92),p(.44,1.06)],s*.09,shirt);line(c,[p(.02,1.12),p(-.26,1.0),p(-.36,.78)],s*.09,shirt);disc(c,...p(.08,1.36),s*.125,'#c98f6b');disc(c,...p(.06,1.42),s*.115,'#2b2623');};
 man(W*.34,H*.93,H*.44,M,.12);man(W*.6,H*.84,H*.36,N,-.08);disc(c,W*.47,H*.9,H*.038,'#ffffff');disc(c,W*.472,H*.898,H*.014,'#23282c');
 c.fillStyle='#101c2ce6';rr(c,W*.03,H*.05,W*.24,H*.1,H*.02);c.fillStyle=M[0];c.fillRect(W*.045,H*.07,W*.04,H*.06);c.fillStyle=N[0];c.fillRect(W*.215,H*.07,W*.04,H*.06);c.fillStyle='#ffffff';rr(c,W*.115,H*.075,W*.03,H*.05,H*.008);rr(c,W*.16,H*.075,W*.03,H*.05,H*.008);
}
/** 블록 코딩 — 왼쪽 블록 꾸러미, 가운데 끼워 맞춘 블록, 오른쪽 로봇 */
function blocks(c,W,H,r){
 paper(c,W,H,'#f3f6fa');c.fillStyle='#4c7fd9';c.fillRect(0,0,W,H*.09);c.fillStyle='#ffffff';c.fillRect(0,H*.09,W*.17,H);['#4c97ff','#9966ff','#ffab19','#59c059','#ff6680'].forEach((m,i)=>disc(c,W*.085,H*(.2+i*.15),H*.045,m));
 const block=(x,y,w,m,chip)=>{const h=H*.105;c.fillStyle='#00000018';rr(c,x+H*.008,y+H*.012,w,h,H*.02);c.fillStyle=m;rr(c,x,y,w,h,H*.02);rr(c,x+w*.12,y+h*.85,w*.16,h*.3,H*.01);c.fillStyle='#ffffffdd';rr(c,x+w*.08,y+h*.36,w*.3,h*.26,h*.13);if(chip){c.fillStyle='#ffffff';rr(c,x+w*.5,y+h*.22,w*.28,h*.56,h*.28);}};
 block(W*.23,H*.16,W*.27,'#ffbf00');block(W*.23,H*.27,W*.31,'#4c97ff',1);block(W*.23,H*.38,W*.34,'#ffab19',1);c.fillStyle='#ffab19';c.fillRect(W*.23,H*.4,W*.022,H*.36);block(W*.252,H*.49,W*.27,'#59c059',1);block(W*.252,H*.6,W*.25,'#9966ff');block(W*.23,H*.73,W*.34,'#ffab19');
 c.fillStyle='#ffffff';rr(c,W*.64,H*.16,W*.32,H*.74,H*.03);for(let k=1;k<5;k++){line(c,[[W*(.64+k*.064),H*.18],[W*(.64+k*.064),H*.88]],H*.003,'#dbe3ee');line(c,[[W*.65,H*(.16+k*.148)],[W*.95,H*(.16+k*.148)]],H*.003,'#dbe3ee');}
 line(c,[[W*.69,H*.8],[W*.69,H*.5],[W*.8,H*.5],[W*.8,H*.32]],H*.014,'#ff6680');const x=W*.83,y=H*.42;c.fillStyle='#3f4f60';rr(c,x-H*.1,y-H*.05,H*.2,H*.17,H*.03);c.fillStyle='#f6c453';rr(c,x-H*.08,y-H*.17,H*.16,H*.12,H*.03);disc(c,x-H*.035,y-H*.11,H*.018,'#23303a');disc(c,x+H*.035,y-H*.11,H*.018,'#23303a');disc(c,x-H*.07,y+H*.13,H*.035,'#23282c');disc(c,x+H*.07,y+H*.13,H*.035,'#23282c');void r;
}
/** 과학 — 원자 모형과 색이 든 비커, 온도 곡선 */
function science(c,W,H,r){
 paper(c,W,H,'#eef6f4');const x=W*.27,y=H*.46,q=H*.3;for(const t of [0,1.05,2.1]){c.strokeStyle=['#2f8a8f','#4c7fd9','#d9694a'][Math.round(t/1.05)];c.lineWidth=H*.014;c.beginPath();c.ellipse(x,y,q,q*.36,t,0,7);c.stroke();disc(c,x+Math.cos(t+.6)*q*.93,y+Math.sin(t+.6)*q*.8,H*.026,'#23303a');}
 for(const [dx,dy,m]of [[-.03,-.02,'#e2574c'],[.03,.01,'#f6c453'],[0,.045,'#e2574c'],[.01,-.045,'#f6c453']])disc(c,x+H*dx,y+H*dy,H*.042,m);
 const flask=(fx,m,k)=>{line(c,[[fx-H*.035,H*.2],[fx-H*.035,H*.36],[fx-H*.12,H*.62],[fx+H*.12,H*.62],[fx+H*.035,H*.36],[fx+H*.035,H*.2]],H*.012,'#5b6c78');shape(c,[[fx-H*.08,H*.5],[fx-H*.112,H*.612],[fx+H*.112,H*.612],[fx+H*.08,H*.5]],m);for(let i=0;i<4;i++)disc(c,fx+H*(r()-.5)*.1,H*(.47-i*.05),H*(.008+k*.002),m);};
 flask(W*.62,'#4fb3a5',1);flask(W*.76,'#e88fb0',2);flask(W*.9,'#7fb7e6',3);line(c,[[W*.56,H*.72],[W*.56,H*.92],[W*.95,H*.92]],H*.008,'#5b6c78');line(c,[[W*.57,H*.9],[W*.66,H*.88],[W*.74,H*.79],[W*.84,H*.755],[W*.94,H*.75]],H*.014,'#d9694a');bars(c,W*.08,H*.85,[W*.3,W*.2],H*.025,H*.03,'#9db8b4');
}
/** 볼링 점수판 — 레인마다 열 칸의 표와 쓰러뜨린 핀 */
function bowling(c,W,H,r,variant){
 paper(c,W,H,'#101a33');for(let row=0;row<4;row++){const y=H*(.06+row*.17),on=row===variant%4;c.fillStyle=on?'#25407a':'#182648';rr(c,W*.03,y,W*.94,H*.145,H*.015);disc(c,W*.065,y+H*.072,H*.032,['#e2574c','#f6c453','#4fd1c5','#8e7cc3'][row]);
  for(let k=0;k<10;k++){const x=W*(.11+k*.078);c.fillStyle='#e9eef6';rr(c,x,y+H*.018,W*.07,H*.11,H*.008);if(k<7-row){const q=H*.018;if((k+row)%3===0){line(c,[[x+W*.05-q,y+H*.045-q],[x+W*.05+q,y+H*.045+q]],H*.008,'#d9473a');line(c,[[x+W*.05+q,y+H*.045-q],[x+W*.05-q,y+H*.045+q]],H*.008,'#d9473a');}else if((k+row)%3===1)shape(c,[[x+W*.065,y+H*.025],[x+W*.065,y+H*.065],[x+W*.036,y+H*.065]],'#2f5fae');else disc(c,x+W*.05,y+H*.045,H*.01,'#5b6c78');c.fillStyle='#27364f';rr(c,x+W*.014,y+H*.085,W*(.018+.012*r()),H*.022,H*.004);}}
  c.fillStyle='#f6c453';rr(c,W*.905,y+H*.035,W*.05,H*.075,H*.01);}
 const pin=(x,y,s,m)=>{oval(c,x,y,s*.3,s*.5,m);oval(c,x,y-s*.62,s*.17,s*.28,m);c.fillStyle='#d9473a';c.fillRect(x-s*.15,y-s*.42,s*.3,s*.07);};for(let row=0;row<4;row++)for(let k=0;k<=row;k++)pin(W*.5+(k-row/2)*H*.085,H*(.94-row*.02)-H*.02,H*.075,row===0||(row+k)%3?'#f7f4ec':'#f7f4ec44');
}
/** 비행 계획 — 기압선과 비구름이 놓인 바다와 땅, 항로와 비행기 */
function flightplan(c,W,H,r){
 paper(c,W,H,'#cfe3ee');shape(c,[[0,H*.1],[W*.16,H*.02],[W*.27,H*.2],[W*.22,H*.42],[W*.3,H*.62],[W*.18,H*.86],[0,H*.95]],'#e6e0c4');shape(c,[[W*.72,H*.02],[W,0],[W,H*.75],[W*.88,H*.7],[W*.8,H*.46],[W*.86,H*.28]],'#e6e0c4');shape(c,[[W*.5,H*.78],[W*.6,H*.72],[W*.66,H*.84],[W*.56,H*.92]],'#e6e0c4');
 for(let k=0;k<5;k++){c.strokeStyle='#7f9db0';c.lineWidth=H*.005;c.beginPath();c.ellipse(W*.52,H*.38,W*(.05+k*.05),H*(.07+k*.07),.3,0,7);c.stroke();}
 for(const [x,y,m]of [[.45,.3,'#5fb37a'],[.5,.36,'#f6c453'],[.53,.4,'#e2574c'],[.57,.46,'#f6c453'],[.42,.24,'#5fb37a'],[.6,.52,'#5fb37a']])oval(c,W*x,H*y,W*.045,H*.055,m+'aa',.5);
 line(c,[[W*.36,H*.05],[W*.42,H*.2],[W*.4,H*.38],[W*.32,H*.55]],H*.013,'#2f6fd0');for(let k=0;k<5;k++)shape(c,[[W*(.37+k*.008),H*(.1+k*.09)],[W*(.4+k*.004),H*(.12+k*.09)],[W*(.37+k*.006),H*(.15+k*.09)]],'#2f6fd0');
 c.setLineDash?.([H*.03,H*.02]);c.strokeStyle='#8a3f9c';c.lineWidth=H*.013;c.beginPath();c.moveTo(W*.14,H*.64);c.quadraticCurveTo(W*.46,H*.98,W*.9,H*.3);c.stroke();c.setLineDash?.([]);disc(c,W*.14,H*.64,H*.024,'#8a3f9c');disc(c,W*.9,H*.3,H*.024,'#8a3f9c');
 c.save();c.translate(W*.5,H*.735);c.rotate(-.36);oval(c,0,0,H*.075,H*.017,'#23303a');shape(c,[[H*.02,0],[-H*.03,-H*.075],[-H*.045,-H*.075],[-H*.015,0],[-H*.045,H*.075],[-H*.03,H*.075]],'#23303a');shape(c,[[-H*.055,0],[-H*.08,-H*.03],[-H*.08,H*.03]],'#23303a');c.restore();void r;
}
/** 운전석에서 본 도로 — 멀어지는 차로와 앞차, 신호등 */
function road(c,W,H,r,variant){
 c.fillStyle=fade(c,0,H*.46,'#7fb7df','#dcecf2');c.fillRect(0,0,W,H*.46);for(let k=0;k<8;k++){const h=H*(.09+r()*.13);c.fillStyle=k%2?'#9fb4c0':'#b7c6cc';c.fillRect(W*(k*.13),H*.46-h,W*.1,h);}
 c.fillStyle='#7fae6a';c.fillRect(0,H*.46,W,H*.54);const f=W*.5;shape(c,[[f-W*.03,H*.46],[f+W*.03,H*.46],[W*1.02,H],[-W*.02,H]],'#59636c');for(const s of [-1,1])shape(c,[[f+s*W*.028,H*.46],[f+s*W*.031,H*.46],[f+s*W*.49,H],[f+s*W*.46,H]],'#f4f1e6');
 for(let k=0;k<6;k++){const a=(k/6)**2,b=((k+.55)/6)**2,y=t=>H*(.47+t*.53),w=t=>W*(.002+t*.012);shape(c,[[f-w(a),y(a)],[f+w(a),y(a)],[f+w(b),y(b)],[f-w(b),y(b)]],'#f6d365');}
 const car=(x,y,s,m)=>{oval(c,x,y+s*.03,s*.62,s*.1,'#00000044');c.fillStyle=m;rr(c,x-s*.5,y-s*.42,s,s*.4,s*.08);rr(c,x-s*.38,y-s*.74,s*.76,s*.38,s*.12);c.fillStyle='#22313c';rr(c,x-s*.31,y-s*.69,s*.62,s*.25,s*.06);c.fillStyle='#e2453c';rr(c,x-s*.46,y-s*.32,s*.18,s*.1,s*.03);rr(c,x+s*.28,y-s*.32,s*.18,s*.1,s*.03);};car(W*(variant%2?.4:.6),H*.64,H*.17,variant%2?'#3f6fb0':'#e6e8ea');car(W*(variant%2?.66:.31),H*.86,H*.3,variant%2?'#d9d4c6':'#c9473a');
 c.fillStyle='#4a545c';c.fillRect(W*.83,H*.12,W*.008,H*.42);c.fillRect(W*.66,H*.12,W*.178,H*.014);c.fillStyle='#23282c';rr(c,W*.67,H*.09,W*.1,H*.075,H*.02);['#5a2b28','#5a5028','#48e07a'].forEach((m,i)=>disc(c,W*(.69+i*.03),H*.1275,H*.023,m));
}
/** 환자 현황판 — 줄마다 사람, 진행 막대, 색 표식(수술 중 · 회복 중 …). 번호표가 아니다 */
function cases(c,W,H,r,variant){
 paper(c,W,H,'#0f2436');c.fillStyle='#17384f';c.fillRect(0,0,W,H*.15);disc(c,W*.06,H*.075,H*.042,'#4fd1c5');line(c,[[W*.06-H*.02,H*.075],[W*.06+H*.02,H*.075]],H*.012,'#0f2436');line(c,[[W*.06,H*.055],[W*.06,H*.095]],H*.012,'#0f2436');bars(c,W*.12,H*.06,[W*.24],H*.03,0,'#cfe6ee');
 const T=['#e2574c','#f6a93f','#f6c453','#48c774','#6fb3e0'];for(let k=0;k<5;k++){const y=H*(.19+k*.16);c.fillStyle=k%2?'#13304a':'#173a57';rr(c,W*.02,y,W*.96,H*.14,H*.02);disc(c,W*.07,y+H*.05,H*.026,'#cfdbe4');c.fillStyle='#cfdbe4';c.beginPath();c.ellipse(W*.07,y+H*.118,H*.045,H*.036,0,Math.PI,0);c.fill();bars(c,W*.13,y+H*.045,[W*(.12+r()*.06),W*(.08+r()*.05)],H*.022,H*.018,'#a9c4d6');
  const p=[.92,.68,.45,1,.2][(k+variant)%5],m=T[[1,1,2,3,0][(k+variant)%5]];c.fillStyle='#0c1c2b';rr(c,W*.36,y+H*.055,W*.36,H*.034,H*.017);c.fillStyle=m;rr(c,W*.36,y+H*.055,W*.36*p,H*.034,H*.017);c.fillStyle=m;rr(c,W*.77,y+H*.03,W*.18,H*.08,H*.04);c.fillStyle='#ffffff';rr(c,W*.81,y+H*.059,W*.1,H*.022,H*.011);}
}
/** 견적 화면 — 차 한 대와 고를 색, 바퀴 */
function cars(c,W,H,r,variant){
 const m=['#c9473a','#2f5fae','#e6e8ea'][variant%3];c.fillStyle=fade(c,0,H,'#eef2f5','#cdd6dd');c.fillRect(0,0,W,H);c.fillStyle=fade(c,H*.55,H*.8,'#aab6bf','#dfe5e9');c.fillRect(0,H*.6,W,H*.18);const x=W*.45,y=H*.62,s=Math.min(W*.33,H*.62);oval(c,x,y+s*.03,s*1.02,s*.07,'#00000040');
 c.fillStyle=m;c.beginPath();c.moveTo(x-s,y-s*.08);c.quadraticCurveTo(x-s*1.02,y-s*.3,x-s*.74,y-s*.33);c.lineTo(x-s*.42,y-s*.37);c.quadraticCurveTo(x-s*.16,y-s*.66,x+s*.14,y-s*.66);c.quadraticCurveTo(x+s*.52,y-s*.66,x+s*.68,y-s*.38);c.quadraticCurveTo(x+s*1.02,y-s*.34,x+s,y-s*.08);c.closePath();c.fill();
 c.fillStyle='#2b3a46';c.beginPath();c.moveTo(x-s*.32,y-s*.37);c.quadraticCurveTo(x-s*.12,y-s*.59,x+s*.08,y-s*.59);c.lineTo(x+s*.1,y-s*.37);c.fill();c.beginPath();c.moveTo(x+s*.15,y-s*.37);c.lineTo(x+s*.14,y-s*.59);c.quadraticCurveTo(x+s*.42,y-s*.58,x+s*.56,y-s*.37);c.fill();for(const u of [-.6,.6]){disc(c,x+u*s,y-s*.05,s*.19,'#23282c');disc(c,x+u*s,y-s*.05,s*.11,'#c3ccd2');}c.fillStyle='#fff1c4';rr(c,x-s*.98,y-s*.27,s*.13,s*.07,s*.03);
 c.fillStyle='#ffffff';rr(c,W*.82,H*.1,W*.15,H*.66,H*.02);['#c9473a','#2f5fae','#e6e8ea','#23282c','#3f7a5c'].forEach((q,i)=>{disc(c,W*.895,H*(.18+i*.125),H*.044,'#cfd6db');disc(c,W*.895,H*(.18+i*.125),H*.036,q);});bars(c,W*.06,H*.1,[W*.22,W*.14],H*.034,H*.028,'#7f8c97');c.fillStyle='#2f6fd0';rr(c,W*.32,H*.86,W*.26,H*.08,H*.04);void r;
}
/** 예식 — 꽃 테두리 안의 두 반지와 하트 */
function wedding(c,W,H,r){
 c.fillStyle=fade(c,0,H,'#fbf3ee','#f6e3e4');c.fillRect(0,0,W,H);for(let k=0;k<Math.round(W/H*26);k++){const top=k%2,x=W*r(),y=top?H*r()*.16:H*(1-r()*.16),q=H*(.03+r()*.035),m=['#e9a9b8','#f3cdd4','#ffffff','#d98a9e'][k%4];c.fillStyle='#8fae86';c.beginPath();c.ellipse(x+q,y+q*.6,q*1.1,q*.4,r()*3,0,7);c.fill();for(let p=0;p<5;p++)disc(c,x+Math.cos(p*1.257)*q*.6,y+Math.sin(p*1.257)*q*.6,q*.5,m);disc(c,x,y,q*.32,'#f6d98f');}
 for(const s of [-1,1]){c.strokeStyle='#d9ac4f';c.lineWidth=H*.03;c.beginPath();c.arc(W*.5+s*H*.075,H*.47,H*.13,0,7);c.stroke();}shape(c,[[W*.5-H*.075,H*.285],[W*.5-H*.045,H*.315],[W*.5-H*.105,H*.315]],'#dff0f7');const h=(x,y,q)=>{c.fillStyle='#d9728c';c.beginPath();c.moveTo(x,y+q);c.bezierCurveTo(x-q*1.7,y-q*.2,x-q*.8,y-q*1.3,x,y-q*.35);c.bezierCurveTo(x+q*.8,y-q*1.3,x+q*1.7,y-q*.2,x,y+q);c.fill();};h(W*.5,H*.7,H*.045);for(const s of [-1,1])line(c,[[W*.5+s*H*.1,H*.7],[W*.5+s*H*.34,H*.7]],H*.007,'#d9ac4f');
}
/** 먹그림 — 한지 위의 대나무와 난초, 붉은 낙관 */
function ink(c,W,H,r){
 paper(c,W,H,'#f4efe1');const x=W*.3;for(let k=0;k<4;k++)line(c,[[x+k*W*.006,H*(.95-k*.23)],[x+(k+1)*W*.006,H*(.74-k*.23)]],H*.034,'#2f3133');line(c,[[x+W*.08,H*.98],[x+W*.11,H*.42]],H*.018,'#6f7274');
 const leaf=(px,py,a,l,w,m)=>{c.save();c.translate(px,py);c.rotate(a);c.fillStyle=m;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.4,-w,l,0);c.quadraticCurveTo(l*.4,w,0,0);c.fill();c.restore();};for(const [u,v]of [[.012,.27],[.018,.5],[.11,.44]])for(let k=0;k<5;k++)leaf(x+W*u,H*v,-.5+k*.62,H*(.16+r()*.08),H*.022,k%2?'#2f3133':'#55585a');
 for(let k=0;k<7;k++){c.strokeStyle='#3a3d3f';c.lineWidth=H*(.012-k*.0008);c.beginPath();c.moveTo(W*.7,H*.86);c.quadraticCurveTo(W*(.62+k*.03),H*(.45+r()*.1),W*(.5+k*.075),H*(.38+r()*.3));c.stroke();}for(const [u,v]of [[.78,.45],[.74,.52]])for(let k=0;k<4;k++)leaf(W*u,H*v,k*1.5,H*.05,H*.014,'#7a5f7f');
 c.fillStyle='#b8402f';rr(c,W*.9,H*.78,H*.09,H*.09,H*.008);c.fillStyle='#f4efe1';c.fillRect(W*.9+H*.02,H*.8,H*.012,H*.05);c.fillRect(W*.9+H*.045,H*.8,H*.025,H*.012);c.fillRect(W*.9+H*.045,H*.835,H*.025,H*.012);
}
/** 새 운동화 — 크게 띄운 신발 한 켤레와 힘 있는 빛줄기 */
function shoe(c,W,H,r,variant){
 const T=[['#f6b23c','#e2574c','#ffffff'],['#3fb3c4','#2f5fae','#f6e27a'],['#e88fb0','#8e5fb5','#ffffff']][variant%3];paper(c,W,H,T[0]);for(let k=0;k<9;k+=1)if(k%2)shape(c,[[W*.5,H*.55],[W*.5+Math.cos(k*.7)*W,H*.55+Math.sin(k*.7)*W],[W*.5+Math.cos(k*.7+.35)*W,H*.55+Math.sin(k*.7+.35)*W]],'#ffffff30');
 const s=Math.min(W*.42,H*.62),x=W*.5,y=H*.72;c.save();c.translate(x,y);c.rotate(-.16);oval(c,0,s*.16,s*.95,s*.08,'#00000030');c.fillStyle=T[1];c.beginPath();c.moveTo(-s*.78,-s*.02);c.lineTo(-s*.74,-s*.62);c.quadraticCurveTo(-s*.5,-s*.5,-s*.3,-s*.62);c.quadraticCurveTo(-s*.02,-s*.3,s*.36,-s*.22);c.quadraticCurveTo(s*.86,-s*.16,s*.86,s*.0);c.closePath();c.fill();
 c.fillStyle='#ffffff';c.beginPath();c.moveTo(-s*.84,-s*.02);c.lineTo(s*.92,-s*.02);c.quadraticCurveTo(s*.96,s*.14,s*.8,s*.14);c.lineTo(-s*.74,s*.14);c.quadraticCurveTo(-s*.88,s*.12,-s*.84,-s*.02);c.fill();line(c,[[-s*.66,-s*.12],[-s*.2,-s*.18],[s*.22,-s*.1]],s*.075,T[2]);for(let k=0;k<4;k++)line(c,[[-s*(.2-k*.11),-s*(.5-k*.075)],[-s*(.05-k*.11),-s*(.55-k*.085)]],s*.035,'#ffffff');c.restore();
 c.fillStyle='#ffffff';rr(c,W*.06,H*.08,W*.2,H*.05,H*.025);rr(c,W*.06,H*.16,W*.12,H*.03,H*.015);void r;
}
/** 노래방 — 저녁 풍경 위로 흐르는 가사 두 줄, 부른 데까지 색이 찬다 */
function lyrics(c,W,H,r,variant){
 const T=[['#3a2f6a','#c9678f'],['#1f3f6a','#5fb3b0'],['#5a2f5f','#f0a35f']][variant%3];c.fillStyle=fade(c,0,H,T[0],T[1]);c.fillRect(0,0,W,H);disc(c,W*.76,H*.3,H*.11,'#fff1cf');shape(c,[[0,H*.62],[W*.2,H*.44],[W*.4,H*.6],[W*.6,H*.48],[W*.85,H*.62],[W,H*.52],[W,H],[0,H]],'#1a1f3acc');for(let k=0;k<26;k++)disc(c,W*r(),H*r()*.4,H*.004,'#ffffff');
 c.fillStyle='#00000055';c.fillRect(0,H*.6,W,H*.4);for(const [k,[a,q]]of [[.16,1],[.3,.45]].entries()){const y=H*(.67+k*.15);for(let w=0;w<5;w++){const x=W*(a+w*.115),done=(w+1)/5<=q+.01;c.fillStyle='#ffffff';rr(c,x-H*.006,y-H*.006,W*.095+H*.012,H*.092,H*.02);c.fillStyle=done?'#2f7fe0':'#f4f1e6';rr(c,x,y,W*.095,H*.08,H*.016);if(!done&&w/5<q){c.fillStyle='#2f7fe0';rr(c,x,y,W*.05,H*.08,H*.016);}}}
 const note=(x,y,s)=>{disc(c,x,y,s,'#ffffffcc');line(c,[[x+s*.9,y],[x+s*.9,y-s*3.4],[x+s*2.4,y-s*2.8]],s*.45,'#ffffffcc');};note(W*.14,H*.3,H*.026);note(W*.3,H*.2,H*.02);
}
/** 망 관제 — 이어진 마디들과 흐르는 줄, 옆에는 장비 상태등 */
function network(c,W,H,r){
 paper(c,W,H,'#081523');const w=W*.74,P=Array.from({length:19},(_,k)=>[w*(.07+.86*((k*.7549)%1)),H*(.1+.8*((k*.5698+.2)%1))]);for(let i=0;i<P.length;i++)for(const j of [i+1,i+3,i+7])if(P[j]){const hot=(i*3+j)%11===0;c.strokeStyle=hot?'#f6a93f':'#2f8fbf88';c.lineWidth=H*(hot?.009:.005);c.beginPath();c.moveTo(...P[i]);c.quadraticCurveTo((P[i][0]+P[j][0])/2,(P[i][1]+P[j][1])/2-H*.07,...P[j]);c.stroke();}
 P.forEach(([x,y],k)=>{const big=k%5===0;disc(c,x,y,H*(big?.034:.018),k===7?'#e2453c':big?'#4fd1c5':'#7fb7e6');if(big){c.strokeStyle='#4fd1c577';c.lineWidth=H*.005;c.beginPath();c.arc(x,y,H*.058,0,7);c.stroke();}});
 for(let row=0;row<9;row++)for(let k=0;k<5;k++){const x=W*(.775+k*.042),y=H*(.08+row*.095),bad=(row*5+k)%17===6;c.fillStyle=bad?'#e2453c':(row+k)%7===3?'#f6c453':'#2fae6f';rr(c,x,y,W*.034,H*.07,H*.01);}void r;
}
/** 사격 훈련 — 어두운 들판에 선 사람 모양 표적과 조준점 */
function range(c,W,H,r){
 c.fillStyle=fade(c,0,H*.5,'#4a5a4a','#8a9678');c.fillRect(0,0,W,H*.5);shape(c,[[0,H*.42],[W*.25,H*.3],[W*.5,H*.4],[W*.8,H*.27],[W,H*.4],[W,H*.56],[0,H*.56]],'#3a4a38');c.fillStyle=fade(c,H*.5,H,'#5f6f45','#3f4c30');c.fillRect(0,H*.5,W,H*.5);const n=Math.max(3,Math.round(W/H*1.5));
 for(let k=0;k<n;k++){const x=W*(k+.5)/n,s=H*(k%3===1?.3:.21),y=H*(k%3===1?.86:.7);line(c,[[x,y],[x,y+s*.22]],s*.05,'#2b2f26');c.fillStyle='#efe9d6';rr(c,x-s*.42,y-s*1.12,s*.84,s*1.14,s*.04);c.fillStyle='#2b3029';disc(c,x,y-s*.88,s*.15,'#2b3029');rr(c,x-s*.27,y-s*.72,s*.54,s*.7,s*.12);for(const [q,m]of [[.2,'#efe9d6'],[.13,'#2b3029'],[.06,'#e2453c']]){c.strokeStyle=m;c.lineWidth=s*.03;c.beginPath();c.arc(x,y-s*.4,s*q,0,7);c.stroke();}}
 const x=W*(.5+Math.floor(n/2)/n*.0),y=H*.6;c.strokeStyle='#ff5a48';c.lineWidth=H*.008;c.beginPath();c.arc(x,y,H*.06,0,7);c.moveTo(x-H*.09,y);c.lineTo(x+H*.09,y);c.moveTo(x,y-H*.09);c.lineTo(x,y+H*.09);c.stroke();void r;
}
/** 업무 앱 — 태블릿에 뜨는 목록과 확인 표시. 제품 사진의 배경 그림 대신 "일하는 화면"으로 읽히게 */
function app(c,W,H,r,variant){
 const m=['#2f6fd0','#2f8a7a','#c9673f'][variant%3];paper(c,W,H,'#f5f7f9');c.fillStyle=m;c.fillRect(0,0,W,H*.15);c.fillStyle='#ffffff';rr(c,W*.05,H*.055,W*.3,H*.045,H*.022);disc(c,W*.93,H*.077,H*.032,'#ffffffcc');
 for(let k=0;k<5;k++){const y=H*(.19+k*.158);c.fillStyle='#ffffff';rr(c,W*.04,y,W*.92,H*.135,H*.02);c.fillStyle=k<3?m:'#c9d2d9';rr(c,W*.07,y+H*.035,H*.066,H*.066,H*.014);if(k<3)line(c,[[W*.07+H*.015,y+H*.068],[W*.07+H*.029,y+H*.083],[W*.07+H*.052,y+H*.05]],H*.011,'#ffffff');bars(c,W*.17,y+H*.038,[W*(.3+r()*.22),W*(.18+r()*.2)],H*.024,H*.018,'#5b6975');c.fillStyle=['#48c774','#48c774','#48c774','#f6c453','#dfe5ea'][k];rr(c,W*.82,y+H*.048,W*.1,H*.04,H*.02);}
}
/** 외국어 수업 — 마주 보고 이야기하는 두 사람과 말풍선, 소리 물결 */
function language(c,W,H,r,variant){
 paper(c,W,H,'#eef4fb');const head=(x,skin,hair,shirt)=>{oval(c,x,H*1.0,H*.2,H*.24,shirt);c.fillStyle=skin;c.fillRect(x-H*.035,H*.7,H*.07,H*.1);oval(c,x,H*.6,H*.095,H*.12,skin);oval(c,x,H*.52,H*.105,H*.07,hair);disc(c,x-H*.035,H*.6,H*.01,'#23282c');disc(c,x+H*.035,H*.6,H*.01,'#23282c');c.strokeStyle='#8a4a42';c.lineWidth=H*.01;c.beginPath();c.arc(x,H*.635,H*.03,.3,2.8);c.stroke();};head(W*.24,'#e2bea3','#6a4a38','#d9694a');head(W*.76,'#c08b69','#242c2d','#2f8a8f');
 const say=(x,y,w,m,s)=>{c.fillStyle=m;rr(c,x,y,w,H*.19,H*.05);shape(c,[[x+w*(s>0?.24:.62),y+H*.17],[x+w*(s>0?.38:.76),y+H*.17],[x+w*(s>0?.22:.8),y+H*.26]],m);bars(c,x+w*.12,y+H*.05,[w*.72,w*.5],H*.028,H*.03,'#ffffff');};say(W*.1,H*.13,W*.36,'#4c7fd9',1);say(W*.54,H*.2,W*.36,'#e09a3f',-1);
 for(let k=0;k<13;k++){const h=H*(.03+.09*Math.abs(Math.sin(k*1.1+variant)));c.fillStyle='#4c7fd9';rr(c,W*.5+(k-6)*H*.022-H*.006,H*.8-h/2,H*.012,h,H*.006);}void r;
}
/** 제품 디자인 — 의자의 정면 · 측면 · 입체 스케치와 색 견본 */
function sketch(c,W,H,r){
 paper(c,W,H,'#fbfaf6');for(let k=1;k<12;k++)line(c,[[W*k/12,0],[W*k/12,H]],H*.002,'#e4e2da');for(let k=1;k<8;k++)line(c,[[0,H*k/8],[W,H*k/8]],H*.002,'#e4e2da');const L=H*.011,m='#2b3a4a';
 line(c,[[W*.09,H*.2],[W*.09,H*.5],[W*.25,H*.5],[W*.25,H*.2]],L,m,true);line(c,[[W*.1,H*.5],[W*.095,H*.76]],L,m);line(c,[[W*.24,H*.5],[W*.245,H*.76]],L,m);line(c,[[W*.36,H*.18],[W*.375,H*.5],[W*.5,H*.52]],L,m);line(c,[[W*.385,H*.5],[W*.365,H*.76]],L,m);line(c,[[W*.485,H*.52],[W*.5,H*.76]],L,m);line(c,[[W*.09,H*.84],[W*.25,H*.84]],H*.005,'#c9473a');line(c,[[W*.55,H*.18],[W*.55,H*.76]],H*.005,'#c9473a');
 shape(c,[[W*.66,H*.18],[W*.8,H*.13],[W*.82,H*.44],[W*.68,H*.5]],'#e8863f');shape(c,[[W*.68,H*.5],[W*.82,H*.44],[W*.9,H*.55],[W*.75,H*.62]],'#d9742f');for(const [x0,y0,x1,y1]of [[.69,.52,.68,.8],[.76,.62,.76,.9],[.89,.56,.9,.83]])line(c,[[W*x0,H*y0],[W*x1,H*y1]],H*.016,'#7a5a3a');['#e8863f','#2f5fae','#3f7a5c','#d9c9a0'].forEach((q,i)=>{c.fillStyle=q;rr(c,W*(.62+i*.07),H*.93,W*.05,H*.05,H*.008);});void r;
}
/** 요금소 차로 표시 — 초록 화살표와 제한 속도판 자리의 둥근 표지 */
function lane(c,W,H,r,variant){
 paper(c,W,H,'#0b1510');const n=Math.max(1,Math.round(W/H/.9));for(let k=0;k<n;k++){const x=W*(k+.5)/n,s=H*.34,go=(k+variant)%3!==2;c.fillStyle='#132a1e';rr(c,x-W/n*.44,H*.06,W/n*.88,H*.88,H*.04);if(go){line(c,[[x,H*.22],[x,H*.68]],s*.3,'#48e07a');shape(c,[[x-s*.52,H*.58],[x+s*.52,H*.58],[x,H*.86]],'#48e07a');}else{line(c,[[x-s*.42,H*.5-s*.42],[x+s*.42,H*.5+s*.42]],s*.24,'#ff4f42');line(c,[[x+s*.42,H*.5-s*.42],[x-s*.42,H*.5+s*.42]],s*.24,'#ff4f42');}}void r;
}
/** 들어오는 취재 화면 — 앵커 · 현장 기자 · 시위대 앞 도로 · 바다의 배 · 국회 · 경기장. 칸마다 무엇인지 알아보게 */
function feeds(c,W,H,r,variant){
 paper(c,W,H,'#0a0d10');const g=H*.018,cols=Math.max(3,Math.round(W/H*1.7)),rows=2,w=(W-g*(cols+1))/cols,h=(H-g*(rows+1))/rows;
 const bust=(x,y,q,skin,hair,shirt)=>{oval(c,x,y+q*2.35,q*1.45,q*1.25,shirt);c.fillStyle=skin;c.fillRect(x-q*.24,y+q*.7,q*.48,q*.6);oval(c,x,y,q*.66,q*.82,skin);oval(c,x,y-q*.55,q*.74,q*.45,hair);};
 const D=[(x,y)=>{c.fillStyle='#1f3f7a';c.fillRect(x,y,w,h);c.fillStyle='#4f7fc4';c.fillRect(x+w*.55,y+h*.12,w*.38,h*.4);bust(x+w*.32,y+h*.42,h*.17,'#e2bea3','#2b2623','#27303c');c.fillStyle='#c9473a';c.fillRect(x,y+h*.84,w,h*.16);c.fillStyle='#ffffff';c.fillRect(x+w*.06,y+h*.9,w*.5,h*.04);},
  (x,y)=>{c.fillStyle='#9fc4d9';c.fillRect(x,y,w,h);for(let k=0;k<6;k++){c.fillStyle=k%2?'#7f95a3':'#95a8b3';c.fillRect(x+w*k/6,y+h*(.2+(k*7%5)*.06),w/6.4,h);}bust(x+w*.5,y+h*.45,h*.17,'#c08b69','#3a302b','#e2a13f');line(c,[[x+w*.5+h*.14,y+h*.98],[x+w*.5+h*.05,y+h*.68]],h*.05,'#23282c');disc(c,x+w*.5+h*.045,y+h*.66,h*.05,'#d9473a');},
  (x,y)=>{c.fillStyle='#8fc4e6';c.fillRect(x,y,w,h*.55);c.fillStyle='#2f7fae';c.fillRect(x,y+h*.55,w,h*.45);shape(c,[[x+w*.2,y+h*.52],[x+w*.82,y+h*.52],[x+w*.74,y+h*.72],[x+w*.28,y+h*.72]],'#c9473a');c.fillStyle='#f4f1e6';c.fillRect(x+w*.6,y+h*.3,w*.12,h*.22);for(let k=0;k<4;k++){c.fillStyle=['#e2a13f','#3f8f6a','#d9d4c6','#4f7fc4'][k];c.fillRect(x+w*(.26+k*.08),y+h*.4,w*.07,h*.12);}},
  (x,y)=>{c.fillStyle='#cfe3ee';c.fillRect(x,y,w,h);c.fillStyle='#7fae6a';c.fillRect(x,y+h*.72,w,h*.28);c.fillStyle='#d9dcdc';c.fillRect(x+w*.14,y+h*.42,w*.72,h*.32);oval(c,x+w*.5,y+h*.42,w*.2,h*.2,'#6fae9f');for(let k=0;k<8;k++){c.fillStyle='#aab3b8';c.fillRect(x+w*(.18+k*.085),y+h*.48,w*.03,h*.26);}},
  (x,y)=>{c.fillStyle='#59636c';c.fillRect(x,y,w,h);shape(c,[[x+w*.42,y],[x+w*.58,y],[x+w*1.02,y+h],[x-w*.02,y+h]],'#6f7a83');for(let k=0;k<5;k++)rr2(x+w*(.3+(k%2)*.26+k*.02),y+h*(.1+k*.17),w*(.07+k*.02),h*(.07+k*.025),['#f4f1e6','#c9473a','#2f5fae','#23282c','#e2a13f'][k]);},
  (x,y)=>{c.fillStyle='#4a9a55';c.fillRect(x,y,w,h);c.fillStyle='#3a4a58';c.fillRect(x,y,w,h*.32);for(let k=0;k<22;k++)disc(c,x+w*(k%11+.5)/11,y+h*(.08+Math.floor(k/11)*.12),h*.025,['#e6ddc6','#c9674f','#7f95ab'][k%3]);line(c,[[x,y+h*.62],[x+w,y+h*.55]],h*.02,'#ffffff');disc(c,x+w*.4,y+h*.7,h*.035,'#ffffff');}];
 function rr2(x,y,a,b,m){c.fillStyle=m;rr(c,x,y,a,b,b*.2);}
 for(let k=0;k<cols*rows;k++){const x=g+(k%cols)*(w+g),y=g+Math.floor(k/cols)*(h+g);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();D[(k+Math.floor(k/cols)+variant)%D.length](x,y);c.restore();if(k===variant%cols){c.strokeStyle='#ef4b3f';c.lineWidth=H*.012;c.strokeRect(x,y,w,h);}}void r;
}
export const PICTURES={sports,blocks,science,bowling,flightplan,road,cases,cars,wedding,ink,shoe,lyrics,network,range,app,language,sketch,lane,feeds};
