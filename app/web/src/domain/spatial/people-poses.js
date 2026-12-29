// 제품을 쓰는 자세 — 서기 · 의자 · 소파 · 침대 · 운동 기구 · 바닥. 제품 하나가 아니라 "손을 어디에 두는가"로 정의하므로
// 제품이 바뀌어도 같은 자세를 쓴다(어떤 제품군이 어떤 자세를 쓰는지는 product-usage.js).
//   kind  : 몸이 놓이는 곳 — stand 바닥 · sit 의자 · lounge 소파 · edge 침대 끝 · recline 침대에 기대앉음 · lie 누움 · ride 운동 기구 · floor 바닥에 앉음
//   grip  : 손에 든 기기의 가운데(몸 좌표 m) · yaw(사람이 보는 쪽 기준 도) · tilt(화면이 위로 눕는 각은 음수, 아래로는 양수)
//   reach : 앞의 제품에 닿는 손 높이(m) — 제품의 조작부 높이에 가장 가까운 자세를 고른다
const STAND={hip:[0,.9,0],feet:[[-.11,.095,-.01],[.12,.095,.06]]};
const STEP={hip:[0,.89,0],feet:[[-.12,.095,.1],[.12,.095,-.1]]};
const SIT={hip:[0,.585,-.03],feet:[[-.11,.095,.33],[.12,.095,.3]],knees:[[-.15,1,.7],[.15,1,.7]]};
const CROSS={hip:[0,.585,-.03],feet:[[-.1,.095,.34],[.02,.3,.52]],knees:[[-.15,1,.7],[-.1,1,.8]]};
const LOUNGE={hip:[0,.575,.02],lean:-17,feet:[[-.1,.095,.6],[.13,.095,.52]],knees:[[-.15,1,.4],[.15,1,.4]]};
const RECLINE={socks:true,hip:[0,.1,0],lean:-30,feet:[[-.09,.055,.8],[.12,.055,.74]],knees:[[-.1,1,.1],[.1,1,.1]],toes:'up'};
const LIE={socks:true,hip:[0,.9,0],feet:[[-.1,.095,.0],[.1,.36,-.03]],knees:[[-.1,.1,1],[.1,.1,1]],toes:'front',whole:{tilt:-Math.PI/2,y:.125,z:.86}};
const SQUAT={hip:[0,.4,-.16],lean:26,feet:[[-.17,.095,.02],[.17,.095,.05]],knees:[[-.35,.5,1],[.35,.5,1]]};
const FLOOR={socks:true,hip:[0,.14,0],feet:[[.12,.07,.26],[-.12,.07,.32]],knees:[[-1,.12,.4],[1,.12,.4]],toes:'front'}; // 책상다리
const KNEEL={socks:true,hip:[0,.32,-.14],feet:[[-.09,.07,-.21],[.09,.07,-.21]],knees:[[-.12,-.1,1],[.12,-.1,1]],toes:'back'}; // 무릎 꿇고 앉기 — 발은 엉덩이 밑에. 뒤로 빼면 무릎이 바닥 밑으로 내려간다
const BEND={hip:[0,.84,-.16],lean:42,feet:[[-.12,.095,-.04],[.13,.095,.08]]};
const down=(s,y=.86,z=.03)=>[s*.27,y,z];

const tool=(h,items)=>items;
const cup=(hand,{B,C},color='#f1eee4')=>[C(hand[0],hand[1]+.045,hand[2]+.02,.034,.095,color)];
const sheet=([x,y,z],{B},tilt=.5)=>[B(x,y,z,.22,.008,.29,'#f4f1e8',{rotate:[tilt,0,0]}),B(x,y+.007,z,.15,.003,.012,'#8b9aa0',{rotate:[tilt,0,0]})];

export const POSES={
 // ── 서서 ──
 'stand-phone':{kind:'stand',name:'서서 화면 보기',pose:{...STAND,head:[26,0],hands:[[-.045,1.16,.27],[.05,1.17,.28]]},grip:{p:[0,1.215,.315],yaw:180,tilt:-52}},
 'stand-call':{kind:'stand',name:'서서 통화',pose:{...STEP,head:[4,-6],hands:[down(-1,.9,.1),[.155,1.56,.1]],elbows:[null,[.45,-1,.55]]},grip:{p:[.13,1.62,.07],yaw:-82,tilt:0}},
 'stand-photo':{kind:'stand',name:'화면을 들어 촬영',pose:{...STAND,head:[-2,0],hands:[[-.09,1.43,.46],[.09,1.43,.46]]},grip:{p:[0,1.48,.48],yaw:180,tilt:0,roll:90}},
 'stand-pay':{kind:'stand',name:'기기를 대어 결제',reach:1.08,pose:{...STAND,lean:6,head:[16,0],hands:[down(-1),[.09,1.1,.44]]},grip:{p:[.085,1.13,.5],yaw:180,tilt:-60}},
 'stand-tablet':{kind:'stand',name:'태블릿을 들고 입력',pose:{...STAND,head:[24,0],hands:[[-.13,1.07,.27],[.07,1.17,.32]]},grip:{p:[-.02,1.145,.34],yaw:180,tilt:-56}},
 'stand-tablet-show':{kind:'stand',name:'태블릿 화면을 보여 주며 설명',pose:{...STAND,head:[6,0],hands:[[-.14,1.12,.33],[.14,1.12,.33]]},grip:{p:[0,1.19,.37],yaw:0,tilt:-8}},
 'stand-touch-high':{kind:'stand',name:'눈높이 화면 터치',reach:1.42,pose:{...STAND,head:[0,0],hands:[down(-1),[.09,1.42,.46]]}},
 'stand-touch-mid':{kind:'stand',name:'가슴 높이 조작',reach:1.14,pose:{...STAND,lean:4,head:[17,0],hands:[down(-1,.88,.08),[.1,1.14,.46]]}},
 'stand-touch-low':{kind:'stand',name:'허리 높이 조작',reach:.94,pose:{...STAND,lean:9,head:[11,0],hands:[[-.18,.9,.3],[.1,.96,.47]]}},
 'stand-both-mid':{kind:'stand',name:'두 손으로 작업',reach:1.0,pose:{...STAND,lean:8,head:[24,0],hands:[[-.16,1.0,.42],[.16,1.0,.44]]}},
 'bend-load':{kind:'stand',name:'몸을 굽혀 넣고 꺼내기',reach:.62,pose:{...BEND,head:[-6,0],hands:[[-.14,.6,.46],[.14,.62,.48]]}},
 'squat-load':{kind:'stand',name:'쪼그려 앉아 넣고 꺼내기',reach:.46,pose:{...SQUAT,head:[-4,0],hands:[[-.13,.47,.44],[.13,.5,.46]]}},
 'squat-check':{kind:'stand',name:'쪼그려 앉아 점검',reach:.5,pose:{...SQUAT,head:[2,0],hands:[[-.15,.58,.26],[.12,.55,.46]],props:({hands,segment,B})=>[segment(hands[1],[hands[1][0],hands[1][1],hands[1][2]+.14],.011,'#91a1a3'),B(hands[1][0],hands[1][1],hands[1][2]+.15,.05,.022,.045,'#91a1a3')]}},
 'stand-door':{kind:'stand',name:'문을 열고 꺼내기',reach:1.15,pose:{...STAND,head:[8,0],hands:[[-.13,1.05,.27],[.2,1.18,.42]],props:({hands,C})=>[C(hands[0][0],hands[0][1]+.09,hands[0][2]+.03,.034,.2,'#8fb1bd'),C(hands[0][0],hands[0][1]+.2,hands[0][2]+.03,.014,.05,'#e9e6dc')]}},
 'stand-stock':{kind:'stand',name:'상자를 들어 채우기',reach:1.1,pose:{...STAND,head:[8,0],hands:[[-.2,1.08,.34],[.2,1.08,.34]],props:({B})=>[B(0,1.12,.42,.38,.22,.28,'#b39162'),B(0,1.234,.42,.045,.006,.28,'#e2d5ba')]}},
 'stand-fill':{kind:'stand',name:'컵을 대고 받기',reach:1.12,pose:{...STAND,lean:4,head:[20,0],hands:[down(-1,.9,.1),[.06,1.06,.4]],props:({hands,...m})=>cup(hands[1],m)}},
 'stand-drink':{kind:'stand',name:'컵을 들고 마시기',pose:{...STEP,head:[-4,0],hands:[down(-1,.9,.08),[.075,1.5,.17]],elbows:[null,[1,-.8,.3]],props:({hands,...m})=>cup([hands[1][0]-.03,hands[1][1]-.02,hands[1][2]-.01],m)}},
 'stand-cook':{kind:'stand',name:'팬과 국자를 쥐고 조리',reach:1.0,pose:{...STAND,lean:7,head:[25,0],hands:[[-.17,1.04,.36],[.13,1.1,.36]],props:({hands,segment,C})=>[segment(hands[1],[.03,.985,.53],.008,'#a38a60'),segment(hands[0],[-.1,.985,.46],.011,'#2f3a40'),C(-.02,.98,.56,.13,.05,'#39444b'),C(-.02,1.003,.56,.115,.012,'#d6a35c')]}},
 'stand-taste':{kind:'stand',name:'맛을 보며 간 맞추기',reach:1.0,pose:{...STAND,head:[8,0],hands:[[-.17,1.03,.34],[.06,1.52,.17]],elbows:[null,[1,-.7,.3]],props:({hands,segment,S})=>[segment(hands[1],[.02,1.55,.13],.006,'#a38a60'),S(.015,1.55,.125,.02,.01,.016,'#d3b974')]}},
 'stand-write-board':{kind:'stand',name:'화면에 판서',reach:1.5,pose:{...STEP,head:[-3,6],hands:[[-.18,1.08,.16],[.12,1.5,.44]],props:({hands,segment})=>[segment(hands[1],[hands[1][0],hands[1][1]+.02,hands[1][2]+.09],.008,'#f2f2ee')]}},
 'stand-point':{kind:'stand',name:'화면을 가리키며 설명',reach:1.45,pose:{...STEP,twist:-14,head:[0,-10],hands:[[-.22,1.08,.2],[.55,1.46,.16]],elbows:[null,[.4,-1,.2]]}},
 'stand-clicker':{kind:'stand',name:'리모트를 쥐고 발표',pose:{...STEP,head:[0,0],hands:[[-.36,1.22,.26],[.2,1.12,.27]],elbows:[[-1,-.8,0],null],props:({hands,B})=>[B(hands[1][0],hands[1][1]+.02,hands[1][2]+.04,.026,.02,.11,'#2f3a40')]}},
 'stand-remote':{kind:'stand',name:'리모컨으로 조절',pose:{...STAND,head:[-14,0],hands:[down(-1,.9,.05),[.12,1.4,.42]]},grip:{p:[.12,1.45,.47],yaw:0,tilt:-62}},
 'stand-watch':{kind:'stand',name:'손목 화면 확인',pose:{...STAND,head:[24,8],hands:[[-.02,1.19,.27],[.06,1.21,.25]],elbows:[[-1,-.4,.1],[1,-.7,.1]],watch:true},grip:{p:[-.075,1.225,.275],yaw:180,tilt:-72,wrist:true}},
 'stand-look':{kind:'stand',name:'화면을 올려다보기',pose:{...STAND,head:[-12,0],hands:[[-.06,1.13,.2],[.09,1.36,.15]],elbows:[[-1,-.6,.2],[.7,-1,.2]]}},
 'stand-view':{kind:'stand',name:'화면을 보며 서 있기',pose:{...STEP,head:[-7,0],hands:[down(-1,.86,.05),down(1,.9,.08)]}},
 'stand-xr':{kind:'stand',name:'헤드셋을 쓰고 손으로 조작',pose:{...STEP,head:[0,0],hands:[[-.22,1.24,.4],[.2,1.4,.42]]},grip:{p:[0,1.628,.055],yaw:0,tilt:0,face:true}},
 'stand-earbuds':{kind:'stand',name:'귀에 손을 대고 듣기',pose:{...STAND,head:[6,-8],hands:[down(-1,.9,.05),[.155,1.6,.03]],elbows:[null,[1,-.7,.15]]},grip:{p:[.1,1.615,.012],yaw:90,tilt:0,ear:true}},
 'stand-headphone':{kind:'stand',name:'헤드폰을 쓰고 듣기',pose:{...STEP,head:[4,0],hands:[down(-1,.9,.05),[.165,1.6,.04]],elbows:[null,[1,-.7,.15]]},grip:{p:[0,1.66,.0],yaw:0,tilt:0,head:true}},
 'stand-mic':{kind:'stand',name:'마이크를 들고 말하기',pose:{...STEP,head:[-2,0],hands:[[-.4,1.26,.22],[.05,1.47,.16]],elbows:[[-1,-.7,0],[1,-.8,.2]]},grip:{p:[.03,1.5,.18],yaw:0,tilt:28}},
 'stand-mix':{kind:'stand',name:'음향 기기를 조절',reach:.95,pose:{...STAND,lean:10,head:[24,0],hands:[[-.2,.98,.42],[.17,.99,.44]]}},
 'stand-vacuum':{kind:'stand',name:'청소기를 밀기',reach:1.0,pose:{hip:[0,.88,-.02],lean:10,feet:[[-.12,.095,.16],[.13,.095,-.18]],head:[18,0],hands:[[.02,.98,.32],[.1,1.06,.24]]},grip:{p:[.05,.56,.5],yaw:0,tilt:-16,floor:true}},
 'bend-vacuum':{kind:'stand',name:'침대 · 소파 위를 청소하기',reach:.62,pose:{...BEND,lean:30,head:[0,0],hands:[[-.02,.72,.54],[.05,.84,.36]]},grip:{p:[.03,.735,.525],yaw:0,tilt:-58}},
 'stand-hang':{kind:'stand',name:'옷을 걸고 꺼내기',reach:1.5,clear:.2,pose:{...STAND,head:[-6,0],hands:[[-.13,1.47,.36],[.13,1.47,.36]],props:({segment,B})=>[segment([-.17,1.44,.38],[0,1.52,.38],.008,'#b5976b'),segment([0,1.52,.38],[.17,1.44,.38],.008,'#b5976b'),B(0,1.2,.39,.34,.46,.05,'#5f7d94',{cornerRadius:.02}),B(0,1.2,.417,.06,.44,.008,'#e9e6dc')]}},
 'stand-basket':{kind:'stand',name:'세탁 바구니 나르기',pose:{...STEP,head:[8,0],hands:[[-.25,.98,.3],[.25,.98,.3]],props:({B})=>[B(0,.98,.34,.46,.24,.32,'#c4a67a'),B(-.05,1.12,.34,.3,.08,.26,'#a8bcc0',{cornerRadius:.03}),B(.08,1.15,.35,.24,.07,.22,'#efe9dc',{cornerRadius:.03})]}},
 'stand-fold':{kind:'stand',name:'빨래 개기',reach:.92,pose:{...STAND,lean:7,head:[24,0],hands:[[-.2,.97,.38],[.2,.97,.38]],props:({B})=>[B(0,.965,.42,.36,.05,.28,'#dbe5e4',{cornerRadius:.02}),B(0,1.0,.42,.34,.03,.26,'#a8bcc0',{cornerRadius:.012})]}},
 'stand-paper':{kind:'stand',name:'출력물 확인',reach:1.0,pose:{...STAND,head:[26,0],hands:[[-.12,1.13,.27],[.12,1.13,.27]],props:({hands,...m})=>sheet([0,1.17,.3],m,.9)}},
 'stand-carry':{kind:'stand',name:'상자 나르기',pose:{...STEP,head:[4,0],hands:[[-.21,1.0,.32],[.21,1.0,.32]],props:({B})=>[B(0,1.08,.4,.4,.3,.3,'#b39162'),B(0,1.233,.4,.05,.006,.3,'#ddd3b5')]}},
 'stand-tray':{kind:'stand',name:'쟁반 서빙',pose:{...STEP,head:[4,0],hands:[[-.18,1.08,.32],[.18,1.08,.32]],props:({B,C})=>[B(0,1.11,.38,.42,.022,.3,'#8a6a4c'),C(-.1,1.165,.38,.036,.09,'#f2eee3'),C(.09,1.14,.42,.06,.035,'#f2eee3'),C(.1,1.155,.33,.036,.07,'#e8d9b8')]}},
 'stand-meal':{kind:'stand',name:'식판을 들고 배식 받기',reach:1.0,pose:{...STAND,head:[14,0],hands:[[-.21,1.0,.3],[.21,1.0,.3]],props:({B,C,S})=>[B(0,1.02,.36,.46,.024,.32,'#8d9f9c'),C(-.1,1.045,.38,.09,.03,'#f2eee3'),S(-.1,1.065,.38,.065,.02,.06,'#d6a35c'),C(.12,1.05,.32,.055,.04,'#f2eee3'),S(.12,1.075,.32,.045,.015,.045,'#efe6cc'),C(.13,1.06,.44,.03,.07,'#cfe0e6')]}},
 'stand-greet':{kind:'stand',name:'맞이하며 안내',pose:{...STAND,head:[2,0],hands:[[-.16,1.05,.2],[.34,1.14,.32]],elbows:[null,[.8,-1,-.1]]}},
 'stand-examine':{kind:'stand',name:'환자를 살피며 진료',reach:.95,pose:{...STAND,lean:16,head:[18,0],hands:[[-.16,.98,.38],[.1,.96,.5]]}},
 'stand-push':{kind:'stand',name:'카트 · 휠체어 밀기',reach:.95,pose:{hip:[0,.885,-.02],lean:8,feet:[[-.12,.095,.14],[.12,.095,-.16]],head:[4,0],hands:[[-.21,.98,.36],[.21,.98,.36]]}},
 'stand-rest':{kind:'stand',name:'서서 기다리기',pose:{...STAND,head:[0,0],hands:[[-.1,.98,.17],[.08,.99,.18]]}},
 'stand-talk':{kind:'stand',name:'이야기 나누기',pose:{...STAND,head:[2,0],hands:[[-.22,.93,.14],[.15,1.08,.32]],elbows:[null,[.7,-1,-.2]]}},
 // 공을 친 뒤의 마무리 — 두 손은 왼쪽 어깨 위, 채는 등 뒤로 넘어간다
 'stand-swing':{kind:'stand',name:'스윙 자세',pose:{hip:[0,.89,0],lean:-3,twist:-22,feet:[[-.17,.095,.04],[.18,.12,-.1]],head:[2,-18],hands:[[-.27,1.5,.16],[-.2,1.56,.14]],elbows:[[-.8,-.5,.4],[.1,-.6,1]],props:({segment,B})=>[segment([-.24,1.52,.16],[.52,1.32,-.42],.011,'#c3ccce'),segment([-.27,1.525,.18],[-.13,1.49,.075],.017,'#2e3438'),B(.55,1.31,-.44,.1,.06,.08,'#39464d')]}},
 'stand-lift':{kind:'stand',name:'덤벨 운동',pose:{hip:[0,.88,0],feet:[[-.17,.095,0],[.17,.095,0]],head:[0,0],hands:[[-.26,1.2,.2],[.26,1.2,.2]],elbows:[[-1,-1,-.2],[1,-1,-.2]],props:({hands,C})=>hands.flatMap(h=>[C(h[0],h[1],h[2],.014,.22,'#77868a',{rotate:[0,0,Math.PI/2]}),...[-.1,.1].map(d=>C(h[0]+d,h[1],h[2],.052,.05,'#44525a',{rotate:[0,0,Math.PI/2]}))])}},
 'stand-stretch':{kind:'stand',name:'스트레칭',pose:{hip:[0,.9,0],feet:[[-.16,.095,0],[.16,.095,0]],head:[-4,0],hands:[[-.12,1.86,.04],[.12,1.86,.04]],elbows:[[-1,.1,0],[1,.1,0]]}},
 'stand-walk':{kind:'stand',name:'걸어가기',pose:{hip:[0,.89,0],lean:4,feet:[[-.1,.095,.27],[.11,.15,-.28]],head:[-2,0],hands:[[-.24,.94,-.14],[.24,.98,.2]]}},
 'stand-walk-phone':{kind:'stand',name:'걸으며 화면 보기',pose:{hip:[0,.89,0],lean:3,feet:[[-.1,.095,.25],[.11,.14,-.26]],head:[24,0],hands:[[-.25,.93,-.1],[.06,1.17,.28]]},grip:{p:[.045,1.215,.315],yaw:180,tilt:-52}},
 'stand-scan':{kind:'stand',name:'화면으로 물품 스캔',reach:1.05,pose:{...STAND,lean:7,head:[20,0],hands:[[-.18,.96,.38],[.11,1.12,.36]]},grip:{p:[.1,1.155,.42],yaw:0,tilt:52}},
 'stand-style':{kind:'stand',name:'앉은 손님 머리 손질',pose:{...STAND,lean:6,head:[14,0],hands:[[-.15,1.3,.38],[.14,1.4,.36]],elbows:[[-1,-.5,0],[1,-.5,0]],props:({hands,segment,B})=>[segment(hands[1],[hands[1][0]-.05,hands[1][1]+.02,hands[1][2]+.13],.008,'#c3ccd0'),B(hands[0][0]+.02,hands[0][1],hands[0][2]+.07,.02,.03,.14,'#3a3230')]}},
 'stand-shoot':{kind:'stand',name:'공 던지기',pose:{hip:[0,.88,0],feet:[[-.14,.095,.04],[.14,.095,-.04]],head:[-14,0],hands:[[-.1,1.76,.18],[.11,1.78,.16]],elbows:[[-1,-.2,.5],[1,-.2,.5]],props:({S})=>[S(0,1.86,.2,.12,.12,.12,'#d0713a')]}},
 'stand-cheer':{kind:'stand',name:'일어나 응원하기',pose:{...STAND,head:[-10,0],hands:[[-.34,1.78,.1],[.34,1.8,.1]],elbows:[[-1,-.2,0],[1,-.2,0]]}},
 // ── 의자 ──
 'sit-type':{kind:'sit',name:'앉아서 키보드 입력',pose:{...SIT,lean:10,head:[2,0],hands:[[-.1,.795,.52],[.11,.795,.52]]}},
 'sit-mouse':{kind:'sit',name:'앉아서 화면 작업',pose:{...SIT,lean:9,head:[1,0],hands:[[-.1,.795,.5],[.23,.795,.52]]}},
 'sit-laptop':{kind:'sit',name:'앉아서 노트북 작업',pose:{...SIT,lean:10,head:[14,0],hands:[[-.09,.795,.5],[.09,.795,.5]]}},
 'sit-point':{kind:'sit',name:'화면을 가리키며 상의',pose:{...SIT,lean:7,head:[2,0],hands:[[-.14,.785,.34],[.1,1.02,.5]]}},
 'sit-tablet':{kind:'sit',name:'책상에서 태블릿에 필기',pose:{...SIT,lean:12,head:[24,0],hands:[[-.15,.795,.44],[.07,.8,.45]],props:({hands,segment})=>[segment(hands[1],[hands[1][0]-.03,hands[1][1]-.01,hands[1][2]+.09],.006,'#f2f2ee')]}},
 'sit-tablet-lap':{kind:'sit',name:'태블릿을 들고 보기',pose:{...CROSS,head:[26,0],hands:[[-.12,.86,.27],[.12,.86,.27]]},grip:{p:[0,.9,.3],yaw:180,tilt:-52}},
 'sit-tablet-show':{kind:'sit',name:'태블릿 화면을 보여 주며 상담',pose:{...SIT,lean:6,head:[10,0],hands:[[-.13,.83,.36],[.13,.83,.36]]},grip:{p:[0,.89,.41],yaw:0,tilt:-22}},
 'sit-phone':{kind:'sit',name:'앉아서 화면 보기',pose:{...CROSS,head:[27,0],hands:[[-.045,.9,.25],[.05,.91,.26]]},grip:{p:[0,.955,.295],yaw:180,tilt:-50}},
 'sit-phone-row':{kind:'sit',name:'좌석에서 화면 보기',pose:{...SIT,feet:[[-.11,.095,.24],[.12,.095,.2]],head:[27,0],hands:[[-.045,.9,.25],[.05,.91,.26]]},grip:{p:[0,.955,.295],yaw:180,tilt:-50}},
 'sit-call':{kind:'sit',name:'앉아서 통화',pose:{...CROSS,head:[4,-6],hands:[[-.13,.68,.2],[.155,1.24,.07]],elbows:[null,[.45,-1,.55]]},grip:{p:[.13,1.3,.04],yaw:-82,tilt:0}},
 'sit-remote':{kind:'sit',name:'앉아서 리모컨으로 고르기',pose:{...CROSS,head:[-3,0],hands:[[-.13,.67,.22],[.14,.92,.34]]},grip:{p:[.14,.95,.4],yaw:0,tilt:-78}},
 'sit-view':{kind:'sit',name:'앉아서 화면 보기(관람)',pose:{...SIT,lean:-5,head:[-3,0],hands:[[-.12,.68,.22],[.12,.68,.21]]}},
 'sit-snack':{kind:'sit',name:'팝콘을 먹으며 관람',pose:{...SIT,lean:-8,head:[-3,0],hands:[[-.05,.78,.2],[.06,1.17,.15]],elbows:[null,[1,-.8,.2]],props:({C,S})=>[C(-.02,.79,.23,.065,.17,'#c9573f'),...[[-.05,.02],[.02,-.02],[.0,.04],[-.03,-.04]].map(([x,z])=>S(-.02+x,.885,.23+z,.028,.022,.028,'#f3e6bd'))]}},
 'sit-drink':{kind:'sit',name:'앉아서 음료 마시기',pose:{...SIT,lean:-2,head:[-4,0],hands:[[-.13,.72,.24],[.07,1.17,.15]],elbows:[null,[1,-.8,.3]],props:({hands,...m})=>cup([hands[1][0]-.03,hands[1][1]-.02,hands[1][2]-.01],m)}},
 'sit-raise':{kind:'sit',name:'손을 들고 질문',pose:{...SIT,lean:2,head:[-4,0],hands:[[-.13,.785,.34],[.24,1.5,.06]],elbows:[null,[1,.1,.1]]}},
 'sit-headphone':{kind:'sit',name:'앉아서 헤드폰으로 듣기',pose:{...SIT,lean:2,head:[6,0],hands:[[-.11,.79,.43],[.22,.79,.44]]},grip:{p:[0,1.335,.03],yaw:0,tilt:4,head:true}},
 'sit-watch':{kind:'sit',name:'앉아서 손목 화면 확인',pose:{...CROSS,head:[26,8],hands:[[-.02,.92,.24],[.06,.94,.22]],elbows:[[-1,-.5,.1],[1,-.8,.1]],watch:true},grip:{p:[-.075,.955,.245],yaw:180,tilt:-72,wrist:true}},
 'sit-listen':{kind:'sit',name:'앉아서 듣기',pose:{...SIT,lean:3,head:[-2,0],hands:[[-.12,.785,.33],[.1,.785,.34]]}},
 'sit-talk':{kind:'sit',name:'앉아서 이야기',pose:{...SIT,lean:4,head:[2,0],hands:[[-.15,.785,.33],[.22,.96,.32]],elbows:[null,[.8,-1,-.1]]}},
 'sit-xr':{kind:'sit',name:'앉아서 헤드셋 체험',pose:{...SIT,lean:-4,head:[0,0],hands:[[-.2,.92,.4],[.2,1.04,.4]]},grip:{p:[0,1.313,.02],yaw:0,tilt:0,face:true}},
 'sit-earbuds':{kind:'sit',name:'앉아서 음악 듣기',pose:{...CROSS,lean:-6,head:[8,-4],hands:[[-.13,.67,.2],[.155,1.27,-.02]],elbows:[null,[1,-.7,.1]]},grip:{p:[.1,1.285,-.055],yaw:90,tilt:0,ear:true}},
 'sit-eat':{kind:'sit',name:'식사하기',pose:{...SIT,lean:7,head:[12,0],hands:[[-.14,.79,.34],[.08,1.1,.27]],elbows:[null,[1,-.8,.2]],props:({hands,segment,S})=>[segment(hands[1],[.03,1.15,.2],.006,'#a6b1b0'),S(.025,1.155,.195,.02,.008,.014,'#d6a35c')]}},
 'sit-mic':{kind:'sit',name:'앉아서 방송 진행',pose:{...SIT,lean:4,head:[0,0],hands:[[-.16,.785,.34],[.16,.785,.34]],props:({B})=>[B(0,.79,.42,.24,.01,.3,'#f4f1e8')]}},
 'sit-cheer':{kind:'sit',name:'앉아서 응원하기',pose:{...SIT,lean:4,head:[-8,0],hands:[[-.3,1.42,.14],[.3,1.46,.14]],elbows:[[-1,-.2,.2],[1,-.2,.2]]}},
 'sit-treat':{kind:'sit',name:'의자에 앉아 관리 받기',pose:{...SIT,lean:-8,head:[0,0],hands:[[-.21,.72,.18],[.21,.72,.18]]}},
 // ── 소파 ──
 'lounge-phone':{kind:'lounge',name:'소파에 기대어 보기',pose:{...LOUNGE,head:[24,0],hands:[[-.045,.87,.21],[.05,.88,.22]]},grip:{p:[0,.93,.25],yaw:180,tilt:-42}},
 'lounge-tablet':{kind:'lounge',name:'소파에서 태블릿 보기',pose:{...LOUNGE,head:[26,0],hands:[[-.13,.8,.25],[.13,.8,.25]]},grip:{p:[0,.86,.29],yaw:180,tilt:-46}},
 'lounge-remote':{kind:'lounge',name:'소파에서 리모컨으로 고르기',pose:{...LOUNGE,head:[10,0],hands:[[-.28,.66,.12],[.16,.86,.3]],elbows:[[-1,-.6,0],null]},grip:{p:[.16,.89,.36],yaw:0,tilt:-78}},
 'lounge-view':{kind:'lounge',name:'소파에 기대어 관람',pose:{...LOUNGE,head:[11,0],hands:[[-.12,.68,.2],[.12,.68,.18]]}},
 'lounge-laptop':{kind:'lounge',name:'무릎 위에서 노트북 작업',pose:{...LOUNGE,lean:-9,head:[24,0],feet:[[-.1,.095,.46],[.12,.095,.44]],hands:[[-.09,.72,.3],[.09,.72,.3]]},grip:{p:[0,.665,.36],yaw:180,tilt:0,lap:true}},
 'lounge-xr':{kind:'lounge',name:'소파에서 헤드셋으로 보기',pose:{...LOUNGE,head:[8,0],hands:[[-.18,.82,.32],[.2,.96,.32]]},grip:{p:[0,1.26,-.1],yaw:0,tilt:0,face:true}},
 'lounge-listen':{kind:'lounge',name:'소파에서 음악 듣기',pose:{...LOUNGE,head:[10,-6],hands:[[-.13,.67,.17],[.17,1.2,-.2]],elbows:[null,[1,.2,0]]},grip:{p:[.1,1.24,-.2],yaw:90,tilt:0,ear:true}},
 'lounge-headphone':{kind:'lounge',name:'소파에서 헤드폰으로 듣기',pose:{...LOUNGE,head:[8,0],hands:[[-.2,.68,.18],[.2,.68,.18]]},grip:{p:[0,1.265,-.2],yaw:0,tilt:-10,head:true}},
 'lounge-talk':{kind:'lounge',name:'소파에서 이야기',pose:{...LOUNGE,lean:-8,head:[4,0],hands:[[-.15,.68,.22],[.24,.94,.26]],elbows:[null,[.8,-1,-.1]]}},
 // ── 침대 ──
 'edge-phone':{kind:'edge',name:'침대 끝에 앉아 보기',pose:{...SIT,lean:8,head:[28,0],hands:[[-.045,.87,.27],[.05,.88,.28]]},grip:{p:[0,.925,.31],yaw:180,tilt:-52}},
 'edge-call':{kind:'edge',name:'침대 끝에 앉아 통화',pose:{...SIT,lean:2,head:[6,-6],hands:[[-.12,.68,.2],[.15,1.28,.03]],elbows:[null,[1,-.6,.2]]},grip:{p:[.128,1.325,.01],yaw:-82,tilt:0}},
 'recline-phone':{kind:'recline',name:'침대에 기대어 보기',pose:{...RECLINE,head:[30,0],hands:[[-.045,.4,.18],[.05,.41,.19]]},grip:{p:[0,.455,.225],yaw:180,tilt:-34}},
 'recline-tablet':{kind:'recline',name:'침대에 기대어 태블릿 보기',pose:{...RECLINE,feet:[[-.09,.055,.8],[.11,.055,.5]],head:[30,0],hands:[[-.13,.34,.24],[.13,.34,.24]]},grip:{p:[0,.4,.28],yaw:180,tilt:-38}},
 'recline-laptop':{kind:'recline',name:'침대에서 노트북 작업',pose:{...RECLINE,lean:-24,head:[30,0],hands:[[-.09,.27,.33],[.09,.27,.33]]},grip:{p:[0,.215,.42],yaw:180,tilt:0,lap:true}},
 'recline-remote':{kind:'recline',name:'침대에 기대어 리모컨으로 고르기',pose:{...RECLINE,head:[22,0],hands:[[-.26,.14,.08],[.15,.38,.26]],elbows:[[-1,-.4,0],null]},grip:{p:[.15,.41,.32],yaw:0,tilt:-78}},
 'lie-phone':{kind:'lie',name:'침대에 누워 화면 보기',pose:{...LIE,head:[20,0],hands:[[-.05,1.46,.36],[.055,1.47,.36]],elbows:[[-1,-.4,.1],[1,-.4,.1]]},grip:{p:[0,.535,-.66],yaw:180,tilt:72}},
 'lie-tablet':{kind:'lie',name:'침대에 누워 태블릿 보기',pose:{...LIE,head:[20,0],hands:[[-.14,1.42,.36],[.14,1.42,.36]],elbows:[[-1,-.4,.1],[1,-.4,.1]]},grip:{p:[0,.53,-.6],yaw:180,tilt:72}},
 'lie-rest':{kind:'lie',name:'침대에 누워 쉬기',pose:{...LIE,feet:[[-.1,.095,0],[.1,.095,0]],head:[12,0],hands:[[-.22,.86,.08],[.12,1.05,.16]]}},
 'prone-phone':{kind:'lie',name:'엎드려 화면 보기',pose:{socks:true,hip:[0,.9,0],lean:-26,head:[-26,0],feet:[[-.1,.095,-.02],[.1,.42,-.34]],knees:[[-.1,0,1],[.1,0,1]],toes:'back',hands:[[-.06,1.52,.02],[.07,1.53,.03]],elbows:[[-.8,-.1,1],[.8,-.1,1]],whole:{tilt:-Math.PI/2,angle:Math.PI,y:.12,z:.86}},grip:{p:[-.005,.12,-.72],yaw:0,tilt:-38}},
 // ── 운동 기구 ──
 'ride-run':{kind:'ride',name:'러닝머신에서 달리기',pose:{hip:[0,.93,0],lean:9,feet:[[-.09,.2,.3],[.1,.33,-.36]],knees:[[-.1,.3,1],[.1,.1,1]],head:[-4,0],hands:[[-.22,1.12,-.14],[.2,1.25,.28]],elbows:[[-.5,-.4,-1],[.6,-1,-.6]]}},
 'ride-cycle':{kind:'ride',name:'실내 자전거 타기',pose:{hip:[0,1.04,-.3],lean:34,feet:[[-.13,.3,.1],[.13,.5,-.06]],knees:[[-.15,.5,1],[.15,.5,1]],head:[-20,0],hands:[[-.2,1.13,.4],[.2,1.13,.4]]}},
 'ride-press':{kind:'ride',name:'벤치에 누워 바벨 들기',pose:{hip:[0,.9,0],feet:[[-.24,.5,-.46],[.24,.5,-.46]],knees:[[-.6,0,1],[.6,0,1]],toes:'front',head:[0,0],hands:[[-.32,1.32,.5],[.32,1.32,.5]],elbows:[[-1,-.4,-.1],[1,-.4,-.1]],whole:{tilt:-Math.PI/2,y:.655,z:.8}}},
 'ride-bars':{kind:'ride',name:'평행봉을 잡고 걷기',pose:{hip:[0,.93,0],lean:5,feet:[[-.09,.13,.2],[.1,.13,-.18]],head:[10,0],hands:[[-.44,.99,.12],[.44,.99,.12]],elbows:[[-1,-.4,-.6],[1,-.4,-.6]]}},
 // ── 바닥 ──
 'floor-tablet':{kind:'floor',name:'바닥에 앉아 태블릿 보기',pose:{socks:true,hip:[0,.14,0],lean:6,feet:[[.12,.07,.26],[-.12,.07,.32]],knees:[[-1,.12,.4],[1,.12,.4]],toes:'front',head:[26,0],hands:[[-.12,.4,.27],[.12,.4,.27]]},grip:{p:[0,.44,.3],yaw:180,tilt:-50}},
 'floor-play':{kind:'floor',name:'바닥에 앉아 놀기',pose:{socks:true,hip:[0,.14,0],lean:12,feet:[[.12,.07,.26],[-.12,.07,.32]],knees:[[-1,.12,.4],[1,.12,.4]],toes:'front',head:[22,0],hands:[[-.18,.2,.42],[.16,.26,.44]],props:({hands,B})=>[B(hands[1][0],hands[1][1]-.02,hands[1][2]+.06,.09,.09,.09,'#d9694a'),B(-.05,.05,.52,.1,.1,.1,'#4f8fb0'),B(.09,.05,.56,.1,.1,.1,'#e0a63f')]}},
 'floor-stretch':{kind:'floor',name:'매트에서 스트레칭',pose:{socks:true,hip:[0,.13,0],lean:30,feet:[[-.12,.06,.8],[.12,.06,.8]],knees:[[-.1,1,.1],[.1,1,.1]],toes:'up',head:[4,0],hands:[[-.12,.17,.62],[.12,.17,.62]]}},
 // ── 2026-12-28 새 공간의 자세 ──
 // 서서
 'stand-draw':{kind:'stand',name:'이젤 앞에서 그리기',reach:1.25,pose:{...STEP,head:[4,0],hands:[[-.26,1.08,.24],[.12,1.3,.42]],elbows:[[-1,-.6,0],null],props:({hands,segment,C,S})=>[segment(hands[1],[hands[1][0]-.01,hands[1][1]+.05,hands[1][2]+.11],.006,'#a98058'),C(hands[0][0]-.02,hands[0][1]+.03,hands[0][2]+.06,.12,.012,'#d9c3a0'),...[['#c9573f',-.07,.02],['#4f8fb0',-.02,.08],['#e0a63f',.05,.05]].map(([m,x,z])=>S(hands[0][0]+x,hands[0][1]+.04,hands[0][2]+.06+z-.04,.02,.008,.02,m))]}},
 'stand-guitar':{kind:'stand',name:'기타 연주',pose:{...STEP,head:[10,-14],hands:[[-.42,1.32,.2],[.1,1.02,.22]],elbows:[[-1,-.6,.1],[1,-.5,-.1]],props:({segment,B,S})=>[B(.1,1.03,.17,.34,.26,.075,'#b0703f',{rotate:[0,0,.2],cornerRadius:.03}),B(.25,1.1,.17,.16,.32,.075,'#b0703f',{rotate:[0,0,.2],cornerRadius:.03}),S(.09,1.04,.21,.05,.05,.008,'#3a2f28'),segment([0,1.06,.2],[-.5,1.34,.2],.02,'#4a3a30'),B(-.54,1.365,.2,.12,.055,.03,'#4a3a30',{rotate:[0,0,-.5]})]}},
 'stand-baby':{kind:'stand',name:'아기를 안고 어르기',pose:{...STEP,head:[20,14],hands:[[-.17,1.16,.24],[.16,1.08,.25]],elbows:[[-1,-.6,.2],[1,-.6,.2]],props:({S})=>[S(.03,1.17,.25,.17,.075,.085,'#ffdf8a',{rotate:[0,0,-.22]}),S(-.145,1.24,.25,.07,.068,.066,'#e2bea3'),S(-.158,1.282,.24,.056,.034,.054,'#4a3a30')]}},
 'stand-salute':{kind:'stand',name:'경례하기',pose:{...STAND,head:[-2,0],hands:[down(-1,.86,.02),[.13,1.635,.12]],elbows:[null,[1,-.1,.15]]}},
 'stand-clap':{kind:'stand',name:'손뼉 치기',pose:{...STAND,head:[-4,0],hands:[[-.045,1.3,.3],[.045,1.3,.3]],elbows:[[-1,-.7,0],[1,-.7,0]]}},
 'stand-scope':{kind:'stand',name:'망원경으로 보기',reach:1.5,pose:{...STAND,lean:6,head:[6,0],hands:[[-.12,1.45,.36],[.12,1.45,.36]],elbows:[[-1,-.8,0],[1,-.8,0]]}},
 'stand-spray':{kind:'stand',name:'분사기로 씻기',reach:1.0,pose:{...STEP,lean:6,head:[10,0],hands:[[-.06,1.02,.42],[.14,.98,.2]],elbows:[null,[1,-.6,-.2]],props:({segment,B})=>[segment([.16,.98,.14],[-.02,1.06,.66],.013,'#4a5358'),segment([-.02,1.06,.66],[-.08,1.02,1.02],.009,'#aab3b7'),B(.15,.94,.19,.04,.12,.05,'#c9573f',{cornerRadius:.012})]}},
 'stand-aim':{kind:'stand',name:'훈련 장비로 조준',pose:{...STEP,twist:-8,head:[2,-6],hands:[[-.05,1.36,.52],[.11,1.33,.26]],elbows:[[-.6,-1,.1],[1,-.5,0]],props:({segment,B})=>[segment([.08,1.42,.04],[-.06,1.42,.86],.018,'#3a4046'),B(.03,1.39,.3,.05,.09,.26,'#3f463f',{rotate:[0,-.17,0],cornerRadius:.01}),B(.045,1.31,.27,.035,.11,.05,'#2f353a',{cornerRadius:.008}),B(.09,1.395,-.01,.05,.11,.17,'#3f463f',{rotate:[0,-.17,0],cornerRadius:.015})]}},
 'kick-high':{kind:'stand',name:'발차기',pose:{hip:[0,.88,-.04],lean:-16,feet:[[-.1,.095,-.04],[.1,1.18,.66]],knees:[[-.15,.2,1],[.1,1,.4]],head:[10,0],hands:[[-.2,1.18,.22],[.22,1.1,.16]],elbows:[[-1,-.6,0],[1,-.6,0]]}},
 'bowl-roll':{kind:'stand',name:'볼링공 굴리기',pose:{hip:[0,.7,-.08],lean:40,feet:[[-.1,.095,.32],[.24,.14,-.62]],knees:[[-.2,.4,1],[.3,-.2,1]],toes:['front','front'],head:[-24,0],hands:[[-.44,.86,-.12],[.17,.36,.42]],elbows:[[-1,-.2,-.4],[.4,-.4,-1]],props:({S})=>[S(.17,.27,.48,.108,.108,.108,'#3f5fa8')]}},
 'cue-shot':{kind:'stand',name:'당구 큐로 치기',reach:.86,pose:{hip:[.02,.87,-.3],lean:58,feet:[[-.16,.095,-.02],[.14,.095,-.42]],knees:[[-.2,.4,1],[.2,.3,1]],head:[-34,0],hands:[[-.05,.885,.54],[.16,.98,-.16]],elbows:[[-.6,-.6,.2],[.6,.9,-.4]],props:({segment})=>[segment([.19,1.0,-.34],[-.07,.905,.74],.012,'#c99a5e'),segment([.21,1.01,-.46],[.17,.995,-.2],.016,'#3a2f28')]}},
 'stand-catch':{kind:'stand',name:'글러브로 뜬공 잡기',pose:{...STEP,lean:-5,head:[-24,-8],hands:[[-.24,1.83,.2],[.26,1.42,.26]],elbows:[[-1,-.1,.2],[1,-.7,.1]],props:({S})=>[S(-.24,1.955,.235,.038,.038,.038,'#fbfbf6')]}},
 'climb-wall':{kind:'stand',name:'벽을 타고 오르기',pose:{hip:[0,.9,.02],lean:-2,feet:[[-.24,.42,.2],[.2,.12,.18]],knees:[[-1,.3,.5],[1,.2,.5]],head:[-18,0],hands:[[-.26,1.62,.3],[.24,1.88,.28]],elbows:[[-1,-.2,-.2],[1,-.2,-.2]]}},
 'slide-curling':{kind:'stand',name:'스톤을 놓으며 미끄러지기',pose:{hip:[0,.36,-.1],lean:46,feet:[[-.08,.095,.14],[.16,.12,-.78]],knees:[[-.3,.6,1],[.2,-.1,1]],toes:['front','back'],head:[-30,0],hands:[[-.42,.34,.24],[.1,.3,.6]],elbows:[[-1,.2,0],[.6,-.2,-.6]],props:({segment,C,B})=>[C(.1,.075,.66,.145,.13,'#8f979c'),C(.1,.142,.66,.11,.018,'#c9473a'),segment([.1,.15,.62],[.1,.22,.62],.014,'#c9473a'),segment([.1,.22,.62],[.1,.23,.72],.014,'#c9473a'),segment([-.42,.33,.2],[-.5,.05,.74],.012,'#d9b94c'),B(-.5,.03,.76,.2,.05,.08,'#3a4348')]}},
 // 앉아서
 'sit-wheel':{kind:'sit',name:'운전대를 잡고 운전',pose:{...SIT,lean:-6,feet:[[-.12,.095,.4],[.13,.095,.42]],head:[2,0],hands:[[-.16,.98,.42],[.16,.98,.42]]}},
 'sit-keys':{kind:'sit',name:'건반 연주',pose:{...SIT,lean:5,head:[16,0],hands:[[-.2,.785,.42],[.2,.785,.42]]}},
 'sit-drum':{kind:'sit',name:'드럼 연주',pose:{...SIT,lean:2,head:[4,0],feet:[[-.2,.095,.34],[.2,.095,.34]],hands:[[-.2,.92,.36],[.24,1.06,.34]],elbows:[[-1,-.6,0],[1,-.6,0]],props:({hands,segment})=>[segment(hands[0],[-.12,.86,.66],.007,'#d9b27a'),segment(hands[1],[.3,1.02,.64],.007,'#d9b27a')]}},
 'sit-draw':{kind:'sit',name:'앉아서 그리고 만들기',pose:{...SIT,lean:9,head:[26,0],hands:[[-.15,.785,.32],[.08,.8,.36]],props:({hands,segment,B})=>[B(-.02,.772,.42,.3,.006,.22,'#f6f2e6',{cornerRadius:.002}),segment(hands[1],[hands[1][0]-.05,hands[1][1]+.1,hands[1][2]-.01],.005,'#c9573f'),B(-.07,.777,.43,.09,.003,.06,'#7fb069'),B(.05,.777,.45,.06,.003,.07,'#e0a63f')]}},
 'sit-baby':{kind:'sit',name:'앉아서 아기 안기',pose:{...SIT,lean:-4,head:[22,12],hands:[[-.17,.9,.22],[.15,.82,.24]],elbows:[[-1,-.6,.1],[1,-.6,.1]],props:({S})=>[S(.02,.91,.23,.17,.075,.085,'#ffdf8a',{rotate:[0,0,-.22]}),S(-.155,.98,.23,.07,.068,.066,'#e2bea3'),S(-.168,1.022,.22,.056,.034,.054,'#4a3a30')]}},
 'lounge-rest':{kind:'lounge',name:'의자에 기대어 쉬기',pose:{...LOUNGE,head:[-4,0],hands:[[-.3,.68,.2],[.3,.68,.2]]}},
 // 바닥에
 'floor-sit':{kind:'floor',name:'바닥에 앉아 이야기',pose:{...FLOOR,lean:2,head:[0,0],hands:[[-.2,.27,.32],[.24,.5,.3]],elbows:[null,[.8,-1,-.1]]}},
 'floor-eat':{kind:'floor',name:'바닥에 앉아 식사',pose:{...FLOOR,lean:8,head:[14,0],hands:[[-.15,.4,.36],[.08,.66,.27]],elbows:[null,[1,-.8,.2]],props:({hands,segment,S})=>[segment(hands[1],[.03,.71,.2],.006,'#a6b1b0'),S(.025,.715,.195,.02,.008,.014,'#d6a35c')]}},
 'floor-read':{kind:'floor',name:'바닥에 앉아 책 읽기',pose:{...FLOOR,lean:10,head:[28,0],hands:[[-.15,.34,.32],[.15,.34,.32]],props:({B})=>[B(-.075,.37,.35,.15,.012,.21,'#f4efe2',{rotate:[.5,0,.12]}),B(.075,.37,.35,.15,.012,.21,'#f4efe2',{rotate:[.5,0,-.12]}),B(0,.355,.352,.32,.012,.23,'#c9573f',{rotate:[.5,0,0]})]}},
 'floor-pray':{kind:'floor',name:'무릎 꿇고 합장',pose:{...KNEEL,lean:3,head:[16,0],hands:[[-.02,.71,.25],[.02,.71,.25]],elbows:[[-1,-.8,.1],[1,-.8,.1]]}},
 'floor-bow':{kind:'floor',name:'엎드려 절하기',pose:{socks:true,hip:[0,.335,-.3],lean:80,feet:[[-.1,.07,-.42],[.1,.07,-.42]],knees:[[-.1,-.4,1],[.1,-.4,1]],toes:'back',head:[-4,0],hands:[[-.17,.06,.46],[.17,.06,.46]],elbows:[[-1,-.1,-.2],[1,-.1,-.2]]}},
 'floor-swim':{kind:'floor',name:'물 위에서 헤엄치기',pose:{socks:true,hip:[0,.12,-.28],lean:84,feet:[[-.1,.09,-1.1],[.1,.12,-1.09]],knees:[[-.1,-1,0],[.1,-1,0]],toes:'back',head:[-44,18],hands:[[-.16,.08,.62],[.24,.34,.3]],elbows:[[-.4,.4,0],[.5,1,0]],props:({S})=>[S(-.16,.02,.7,.13,.02,.09,'#f2f8fa'),S(.02,.02,-1.2,.2,.02,.13,'#f2f8fa'),S(-.2,.015,.1,.08,.015,.16,'#e3f0f4')]}},
};
export const POSE_IDS=Object.keys(POSES);
