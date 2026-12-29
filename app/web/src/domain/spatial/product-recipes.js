// Product silhouettes are independent of catalogue IDs and interior style.
// Normalized bounds: x,z in [-.5,.5], y in [0,1]. Metres are applied once.
const b=(x,y,z,w,h,d,material='body',extra={})=>({shape:'box',position:[x,y,z],size:[w,h,d],material,...extra});
const c=(x,y,z,r,h,material='metal',extra={})=>({shape:'cylinder',position:[x,y,z],size:[r,h,r],material,...extra});
const front=(x,y,w,h,material='black',z=.495)=>b(x,y,z,w,h,.01,material);
const panel=(material='black')=>[b(0,.5,0,1,1,.98,material),front(0,.51,.96,.92,'screen')];
const door=(x,y,w,h,material='body')=>[b(x,y,.475,w,h,.05,material),b(x+w*.35,y,.497,.018,h*.36,.006,'metal')];
const cabinet=[b(0,.5,-.025,1,1,.95,'silver')];
const fan=(x,y,r)=>c(x,y,.48,r,.025,'grille',{rotate:[Math.PI/2,0,0]});
// 화구는 상판 위로 아주 조금 드러난다 — 위에서 찍은 사진이 없는 제품도 인덕션으로 읽힌다
const hob=n=>[b(0,.4925,0,1,.985,1,'body'),...Array.from({length:n},(_,i)=>{const pos=n===1?[0,0]:n===2?[i? .25:-.25,0]:i===0?[-.25,-.22]:i===1?[-.25,.23]:[.23,0];return c(pos[0],.99,pos[1],i===2?.22:.18,.02,'metal');})];
export const PRODUCT_RECIPES={
  kioskCountertop:[b(0,.13,.02,1,.26,.95,'body'),b(0,.635,-.34,1,.73,.206,'black'),b(0,.64,-.231,.92,.65,.012,'screen'),front(-.08,.14,.57,.035,'black',.498),b(.35,.32,.21,.27,.17,.3,'black')],
  smarttag:[b(0,.36,0,.95,.72,1,'body'),c(0,.79,0,.47,.36,'metal')],
  whiteDisplay:panel('body'),epaper:[...panel('body'),front(0,.5,.91,.87,'paper')],
  doubleDisplay:[...panel(),b(0,.5,-.495,.96,.92,.01,'screen')],
  // 천장 제품 — 천장을 걷어 내고 위에서 내려다보는 그림이라, 실내에서 올려다본 얼굴(패널 · 바람문 · 흡입 그릴)을 윗면에도 그린다(천장 평면도 방식).
  //   천장 속에 묻히는 몸통(철판 상자)은 그리지 않는다 — 위에서 보면 그것만 보여 무엇인지 알 수 없었다. 아랫면의 얼굴은 그대로 둔다.
  cassette1way:[b(0,.5,0,1,1,1),...[.001,1.004].flatMap(y=>[b(0,y,-.14,.9,.03,.56,'grille'),b(0,y,.33,.9,.03,.16,'black'),b(0,y+(y>.5?.012:-.012),.33,.86,.02,.07,'body')])],
  cassette2way:[b(0,.5,0,1,1,1),...[.001,1.004].flatMap(y=>[b(0,y,0,.68,.03,.6,'grille'),...[-.41,.41].flatMap(z=>[b(0,y,z,.86,.03,.1,'black'),b(0,y+(y>.5?.012:-.012),z,.82,.02,.045,'body')])])],
  // 4Way — 가운데 흡입 그릴(짙은 살), 네 변의 바람문은 모서리에서 끊긴다(이어지면 액자 테두리로 읽힌다)
  cassette:[b(0,.5,0,1,1,1),...[.001,1.004].flatMap(y=>[b(0,y,0,.5,.03,.5,'grille',{tone:-.35}),...[-.18,-.06,.06,.18].map(x=>b(x,y+(y>.5?.012:-.012),0,.035,.02,.46,'body')),...[-.385,.385].flatMap(v=>[b(0,y,v,.58,.03,.075,'black'),b(v,y,0,.075,.03,.58,'black'),b(0,y+(y>.5?.012:-.012),v,.54,.02,.03,'body'),b(v,y+(y>.5?.012:-.012),0,.03,.02,.54,'body')])])],
  // 360 — 둥근 바람길을 날개가 나누고(고리 조명으로 읽히지 않게), 가운데는 짙은 흡입 그릴
  cassette360:[c(0,.5,0,.5,1,'body'),...[.004,1.004].flatMap(y=>[c(0,y,0,.445,.03,'black'),c(0,y+(y>.5?.012:-.012),0,.37,.03,'body'),...Array.from({length:8},(_,i)=>b(Math.cos(i*Math.PI/4)*.408,y+(y>.5?.014:-.014),Math.sin(i*Math.PI/4)*.408,.03,.034,.09,'body',{rotate:[0,-i*Math.PI/4+Math.PI/2,0]})),c(0,y+(y>.5?.024:-.024),0,.26,.03,'grille',{tone:-.35}),c(0,y+(y>.5?.036:-.036),0,.07,.03,'body')])],
  ceilingConsole:[b(0,.5,0,1,1,1,'body'),...[.001,1.004].flatMap(y=>[b(0,y,.31,.93,.03,.26,'black'),b(0,y,-.13,.88,.03,.52,'grille')])],
  // 전열교환 환기 — 실내에서 보이는 것은 급 · 배기구다: 겹겹의 네모 디퓨저 둘을 윗면에 그린다(천장 평면도 방식). 몸통은 흰 상자
  duct:[b(0,.5,0,1,1,1),...[-.25,.25].flatMap(x=>[b(x,1.004,0,.42,.03,.8,'grille',{tone:-.3}),b(x,1.016,0,.32,.03,.62,'body'),b(x,1.028,0,.22,.03,.44,'grille',{tone:-.3}),b(x,1.04,0,.12,.03,.26,'body')]),b(0,.001,0,.9,.012,.8,'grille')],
  floorac:[b(0,.5,0,1,1,.96),front(0,.7,.8,.48,'grille'),front(0,.97,.6,.018,'black'),front(.31,.43,.12,.05,'screen')],
  flooracDual:[b(0,.5,0,1,1,.96),...[[.72,.32],[.39,.32]].map(([y,r])=>fan(0,y,r)),front(0,.12,.4,.06,'screen')],
  outdoor:[...cabinet,fan(0,.5,.38),front(.4,.5,.14,.86,'silver')],
  // 위로 바람을 내는 실외기 — 윗면의 팬 둘과 앞면 루버가 몸통 밖으로 드러나야 상자로 보이지 않는다
  outdoorTopFan:[b(0,.48,-.015,1,.96,.97,'silver'),...[-.24,.24].flatMap(x=>[c(x,.978,0,.225,.044,'grille'),c(x,.99,0,.07,.02,'metal')]),front(0,.43,.9,.76,'grille'),...[.14,.28,.42,.56,.7].map(y=>b(0,y,.4975,.86,.022,.005,'silver'))],
  hydroUnit:[...cabinet,front(0,.66,.65,.07,'black'),front(.18,.66,.19,.04,'screen'),front(0,.18,.8,.12,'grille')],
  // 칠러 — 앞면 사진과 같은 두 칸짜리 몸통과 윗면의 큰 팬 둘. 몸통이 사진보다 작으면 앞판만 떨어져 보인다
  chiller:[b(0,.04,-.005,.98,.08,.96,'metal'),b(0,.525,-.005,1,.89,.985,'silver'),b(0,.525,-.004,.07,.888,.988,'body'),...[-.25,.25].flatMap(x=>[{...c(x,.975,0,.184,.05,'grille'),size:[.184,.05,.431]},{...c(x,.992,0,.05,.016,'metal'),size:[.05,.016,.117]}])],
  centrifugalChiller:[b(0,.08,0,1,.16,1,'metal'),...[-.24,.24].map(z=>c(0,.39,z,.25,.94,'silver',{rotate:[0,0,Math.PI/2]})),c(.12,.76,0,.22,.34,'metal'),b(-.25,.71,-.2,.28,.4,.32,'body'),...[-.4,.4].map(x=>b(x,.7,.29,.07,.5,.07,'silver'))],
  absorptionChiller:[b(0,.04,0,1,.08,1,'metal'),...[-.25,.25].flatMap(x=>[-.24,.24].map(z=>c(x,.43,z,.22,.8,'silver'))),b(0,.8,0,.95,.4,.4,'metal'),...[-.37,.37].map(x=>b(x,.5,.45,.1,.94,.05,'silver'))],
  airHandler:[b(0,.5,0,1,1,1,'body'),...[-.32,0,.32].flatMap(x=>[b(x,.5,.499,.012,.96,.005,'metal'),front(x,.5,.22,.6,'grille')])],
  coolingTower:[b(0,.46,0,1,.92,1,'grille'),...[-.25,.25].map(x=>c(x,.94,0,.23,.12,'black')),b(0,.04,0,1,.08,1,'metal')],
  showcaseUpright:[b(0,.5,-.42,1,1,.16,'metal'),b(0,.06,0,1,.12,1,'body'),...[-.48,.48].map(x=>b(x,.5,0,.04,1,1,'silver')),...Array.from({length:5},(_,i)=>b(0,.12+i*.2,0,.94,.018,.88,'silver')),b(0,.96,0,1,.08,1,'body')],
  showcaseCounter:[b(0,.25,0,1,.5,1,'body'),b(0,.55,0,.95,.04,.9,'metal'),b(0,.78,-.46,1,.45,.05,'silver'),b(0,.77,.22,.98,.035,.65,'glass',{rotate:[-.6,0,0]})],
  singleFridge:[...cabinet,...door(0,.5,.98,.99)],
  twoDoorFridge:[...cabinet,...door(0,.81,.98,.36),...door(0,.305,.98,.61)],
  sideBySideFridge:[...cabinet,...door(-.27,.5,.45,.99),...door(.23,.5,.53,.99)],
  threeDoorFridge:[...cabinet,...door(0,.72,.98,.55),...door(0,.31,.98,.25),...door(0,.09,.98,.17)],
  fridge:[...cabinet,...[-.25,.25].flatMap(x=>[...door(x,.71,.49,.57),...door(x,.205,.49,.41)])],
  wineFridge:[...cabinet,...door(0,.5,.98,.99,'black'),front(0,.5,.83,.88,'glass'),...Array.from({length:6},(_,i)=>front(0,.12+i*.15,.8,.015,'wood'))],
  chestFridge:[b(0,.48,0,1,.96,1),b(0,.98,0,1,.04,1,'silver'),b(0,.99,0,.012,.02,.98,'black')],
  induction1:hob(1),induction2:hob(2),induction3:hob(3),
  dishwasher:[b(0,.5,0,1,1,1),front(0,.94,.95,.09,'black'),b(0,.87,.48,.76,.018,.04,'metal'),front(0,.04,.94,.065,'black')],
  laundryTower:[b(0,.5,0,1,1,1),...[[.25,.32],[.75,.32]].flatMap(([y,r])=>[fan(0,y,r),c(0,y,.495,r*.76,.01,'glass',{rotate:[Math.PI/2,0,0]})]),front(0,.5,.9,.045,'black')],
  mobileDisplay:[c(0,.015,0,.48,.03),c(0,.37,0,.025,.7,'silver'),b(0,.78,0,1,.44,.09,'black'),front(0,.78,.95,.4,'screen',.047)],
  allinone:[b(0,.025,0,.55,.05,.8,'silver'),b(0,.21,-.16,.06,.38,.1,'silver'),b(0,.63,0,1,.74,.14,'body'),front(0,.65,.95,.63,'screen',.075)],
  curvedMonitor:[b(0,.02,0,.8,.04,.85,'metal'),b(0,.24,-.2,.045,.46,.07,'metal'),{shape:'curvedPanel',position:[0,.66,-.1],size:[1,.68,.08],material:'black',curve:.22},{shape:'curvedPanel',position:[0,.66,-.05],size:[.97,.62,.008],material:'screen',curve:.22}],
  projector:[b(0,.5,0,1,1,1,'body'),c(0,.99,-.24,.14,.02,'glass'),front(0,.45,.86,.53,'grille')],
  soundbar:[b(0,.5,0,1,1,1,'black'),front(0,.5,.96,.86,'grille')],
  framedSpeaker:[b(0,.5,0,1,1,1,'black'),front(0,.5,.9,.9,'linen')],
  portableSpeaker:[c(0,.5,0,.5,1,'black'),c(0,.51,0,.495,.94,'grille')],
  ceilingSpeaker:[c(0,.5,0,.5,1,'body'),c(0,.001,0,.43,.002,'grille'),c(0,1.004,0,.43,.03,'grille')],
  amplifier:[b(0,.5,0,1,1,1,'black'),front(0,.5,.97,.9,'metal'),fan(.34,.5,.14),front(-.15,.5,.38,.24,'screen')],
  mixer:[b(0,.5,0,1,1,1,'black'),...Array.from({length:8},(_,i)=>[b(-.4+i*.114,1,0,.013,.01,.7,'silver'),b(-.4+i*.114,1.01,.2-i*.04,.04,.02,.08,'body')]).flat()],
  turntable:[b(0,.22,0,1,.44,1,'wood'),c(-.12,.49,0,.36,.1,'black'),b(.32,.65,0,.02,.1,.65,'silver')],
  microphone:[c(0,.38,0,.26,.76,'black'),c(0,.87,0,.5,.26,'grille')],
  headphone:[...[-.36,.36].map(x=>b(x,.28,0,.28,.5,1,'black')),b(0,.94,0,.72,.12,.55,'metal'),...[-.36,.36].map(x=>b(x,.65,0,.08,.5,.45,'metal'))],
  earbuds:[b(0,.3,0,1,.6,1),...[-.24,.24].map(x=>b(x,.77,0,.19,.46,.35,'body'))],
  earbudSingle:[{shape:'sphere',position:[0,.74,0],size:[.5,.26,.5],material:'body'},b(.1,.35,0,.26,.7,.3,'body')],
  keyboard:[b(0,.4,0,1,.8,1,'metal'),...Array.from({length:5},(_,r)=>Array.from({length:12},(_,i)=>b(-.44+i*.08,.9,-.37+r*.16,.065,.2,.12,'black'))).flat()],
  tabletCover:[b(0,.5,0,1,1,1,'fabric')],
  watchBand:[b(0,.5,0,.88,1,.9,'fabric'),b(0,.84,.4,.96,.21,.2,'metal')],
  pipeJoint:[c(0,.5,0,.075,1,'silver'),c(.2,.5,0,.075,.5,'silver',{rotate:[0,0,Math.PI/2]})],
  screenStand:[c(0,.02,0,.48,.04),c(0,.5,0,.035,.96,'silver'),b(0,.95,0,.7,.1,.1,'metal')],
  remote:[b(0,.5,0,1,1,1,'body'),front(0,.77,.75,.3,'black'),...[-.25,0,.25].flatMap(x=>[.2,.33,.46].map(y=>front(x,y,.14,.045,'metal')))],
  controller:[b(0,.5,0,1,1,1,'body'),front(0,.57,.8,.62,'screen'),front(0,.12,.55,.05,'metal')],
  controlBoard:[b(0,.5,0,1,1,1,'#286447'),...[-.25,.25].flatMap(x=>[-.22,.22].map(y=>front(x,y+.5,.25,.2,'black')))],
  headset:[b(0,.5,0,1,.8,1,'black'),front(0,.5,.9,.62,'glass')],
  watch:[c(0,.5,0,.5,.8,'metal',{rotate:[Math.PI/2,0,0]}),c(0,.5,.42,.44,.05,'black',{rotate:[Math.PI/2,0,0]})],
  robotvacuum:[c(0,.5,0,.5,1,'body'),c(0,.95,-.12,.14,.1,'metal')],
  vacuum:[b(0,.035,0,1,.07,1,'black'),c(0,.49,-.07,.045,.84,'silver'),c(0,.86,-.07,.22,.28,'body'),b(.12,.92,-.1,.12,.16,.5,'black')],
  hood:[b(0,.1,0,1,.2,1,'silver'),b(0,.59,-.13,.4,.82,.5,'silver'),b(0,.001,0,.82,.002,.7,'grille')],
  consumable:[b(0,.4,0,1,.8,.9,'black'),c(0,.5,0,.28,.85,'metal',{rotate:[0,0,Math.PI/2]})],
  // 조명 — 빛나는 면에 테와 칸을 둔다(빈 판으로 읽히지 않게)
  roundLight:[c(0,.5,0,.5,1,'silver'),c(0,.001,0,.46,.002,'light'),c(0,1.004,0,.4,.03,'light'),c(0,1.02,0,.12,.03,'body')],
  linearLight:[b(0,.5,0,1,1,1,'silver'),b(0,.001,0,.96,.002,.85,'light'),...[-.33,0,.33].map(x=>b(x,1.004,0,.29,.03,.78,'light'))],
  bulb:[c(0,.2,0,.23,.4,'metal'),{shape:'sphere',position:[0,.65,0],size:[.5,.35,.5],material:'light'}],
  deskLight:[c(0,.02,0,.46,.04),b(0,.5,-.25,.045,.95,.045,'metal'),b(0,.97,0,.5,.06,.9,'light')],
  streetLight:[c(0,.5,-.35,.05,1,'metal'),b(0,.98,0,.5,.04,1,'light')],
  streetLightHead:[b(0,.5,0,1,1,1,'metal'),b(0,.001,0,.82,.002,.8,'light')],
};
