// 공간의 핵심 인물 — 공간 성격마다 몇 명이, 누가 나오는지 정한다.
//   설계(plans/*.js)는 그 공간에 있을 법한 사람을 넉넉히 적어 둔다(제품이 빠지면 그 제품을 쓰는 사람도 빠진다). 여기서 그 가운데 핵심 인물만 고른다.
//   원칙: 그 공간이 무엇을 하는 곳인지 보여 주는 사람(직원과 손님 한 쌍, 제품을 쓰는 사람)만 남긴다. 지나가는 사람 · 같은 행동을 되풀이하는 사람 · 객석을 채우는 사람은 뺀다.
//   인원: 혼자 쓰는 곳 1, 보통 2~3, 무대와 객석이 있는 곳만 4.
//   같은 말에 여럿이 맞으면: 이미 고른 사람과 같은 묶음(짝 — 미용사와 그 의자의 손님)인 사람 → 제품 · 가구를 쓰고 있는 사람 → 설계에 적힌 순서.
//   고르는 말: '직종 자세 @딸린것 #묶음' 가운데 필요한 것만 적는다(@*kiosk 처럼 * 는 제품군). 앞에서부터 하나씩 찾고, 없으면(그 제품이 없는 공간) 설계에 적힌 순서로 채운다.
export const CAST_DEFAULT=2,CAST_MAX=4;
export const CAST={
 // 머무는 방
 'hotel-room':[2,'lie-phone','lounge-remote'],'home-bedroom':[2,'prone-phone','student'],'dress-bedroom':[2,'recline-phone','stand-hang'],'studio-apt':[1],'senior-room':[2,'recline-remote','sit-watch'],
 dorm:[2,'prone-phone','sit-tablet'],barracks:[3,'lie-phone','sit-view','squat-load'],'care-room':[2,'recline-remote','caregiver'],'ward-room':[2,'recline-remote','nurse'],'suite-lounge':[2,'lounge-remote','stand-hang'],
 'home-living':[2,'lounge-remote','lounge-phone'],'home-study':[1,'student sit-tablet'],'home-kitchen':[2,'stand-cook','stand-door'],'dining-kitchen':[2,'stand-cook','sit-eat'],'home-laundry':[2,'squat-load','stand-hang'],
 'home-entry':[2,'@front-door','lounge-phone'],'home-unit':[1,'technician'],pantry:[2,'stand-fill','sit-drink'],
 // 일하는 곳
 'open-office':[2,'sit-type','sit-call'],'private-office':[2,'sit-type','sit-call'],'back-office':[2,'sit-laptop','stand-paper'],'admin-office':[2,'sit-type','stand-paper'],'owner-office':[1,'sit-laptop'],
 'exec-office':[2,'sit-type','sit-tablet-show'],'ceo-office':[2,'sit-laptop','lounge-tablet'],'director-office':[2,'sit-type','sit-tablet-show'],'teachers-room':[2,'sit-laptop','stand-paper'],'medical-office':[2,'sit-laptop','lie-phone'],
 'meeting-room':[3,'stand-write-board','sit-laptop','sit-listen'],boardroom:[3,'presenter','sit-listen','sit-tablet-lap'],'briefing-room':[3,'inspector','sit-laptop','sit-raise'],'training-room':[3,'lecturer','sit-laptop','sit-raise'],
 'call-center':[3,'sit-earbuds','sit-type','stand-tablet'],'control-room':[2,'stand-point','sit-type'],'command-room':[3,'stand-point','sit-type','sit-call'],'dealing-room':[3,'stand-point','sit-type','sit-call'],
 'plant-control':[2,'sit-type','stand-tablet'],'sub-control':[2,'sit-mouse','presenter'],'broadcast-room':[2,'sit-mouse','sit-listen'],'studio-onair':[2,'sit-mic','operator'],'press-room':[3,'presenter','sit-laptop','sit-raise'],
 'station-office':[3,'guide','stand-talk','sit-laptop'],'telecom-room':[1,'stand-tablet'],'plant-room':[1,'technician'],'rooftop-plant':[2,'technician','electrician'],lab:[2,'sit-type','stand-both-mid'],
 cleanroom:[2,'@machine-cell','@conveyor-parts'],'assembly-line':[3,'@machine-cell','stand-tablet','stand-scan'],'art-storage':[1,'stand-tablet'],
 'cold-storage':[1,'stand-door'],'cold-warehouse':[2,'stand-scan','stand-carry'],'shipping-dock':[2,'stand-scan','courier'],'logistics-yard':[2,'stand-carry','stand-scan'],'work-yard':[2,'inspector','squat-check'],'river-site':[2,'inspector','stand-call'],
 'focus-room':[1,'sit-laptop'],'study-room':[2,'sit-tablet','sit-laptop'],'study-lounge':[2,'lounge-laptop','sit-tablet'],'office-lounge':[2,'lounge-laptop','sit-tablet-lap'],'print-corner':[2,'@*printer','sit-mouse'],'pc-cafe':[2,'sit-mouse','sit-earbuds'],
 // 배우고 모이는 곳
 classroom:[3,'teacher','sit-tablet','sit-raise'],'k12-class':[3,'teacher','sit-tablet','sit-raise'],'digital-class':[3,'teacher','sit-tablet #group-0','sit-tablet #group-1'],'computer-lab':[3,'teacher','sit-type','sit-mouse'],
 'lecture-hall':[4,'lecturer','sit-tablet','sit-raise','sit-laptop'],auditorium:[4,'presenter','sit-listen','sit-tablet-lap','sit-raise'],library:[3,'stand-touch-low','sit-laptop','lounge-tablet'],
 worship:[3,'lecturer','sit-listen','sit-tablet-lap'],'community-hall':[3,'trainer','sit-view','sit-cheer'],fellowship:[3,'stand-fill','sit-eat','sit-talk'],'live-studio':[3,'presenter','operator','sit-view'],
 'show-hall':[4,'stand-mic','sit-cheer','sit-view','sit-snack'],'outdoor-stage':[4,'stand-mic','sit-view','stand-photo','customer stand-cheer'],cinema:[3,'sit-view','sit-snack','sit-drink'],
 'stadium-board':[4,'athlete stand-cheer','sit-cheer','sit-view','sit-snack'],'stadium-stand':[4,'athlete stand-cheer','sit-cheer','sit-view','sit-snack'],skybox:[2,'lounge-view','stand-photo'],
 'gym-hall':[3,'stand-shoot','trainer','sit-drink'],'kids-zone':[3,'floor-play','stand-photo','parkcrew'],'dressing-room':[3,'stand-style','sit-treat','stand-hang'],
 // 먹고 마시는 곳
 'cafe-counter':[3,'stand-touch-low','stand-pay','sit-drink'],'cafe-hall':[3,'sit-laptop','sit-eat','@sofa-booth'],'cafe-terrace':[3,'waiter','stand-look','sit-drink'],'office-cafe':[3,'barista','stand-pay','lounge-laptop'],
 restaurant:[3,'waiter stand-tablet','sit-eat','sit-drink'],'private-dining':[3,'waiter','sit-eat','sit-drink'],'pub-bar':[3,'waiter','sit-drink','sit-talk'],banquet:[4,'presenter','waiter','sit-drink','sit-view'],
 canteen:[3,'chef','stand-meal','sit-eat'],'food-court':[3,'chef','stand-pay','sit-eat'],'breakfast-buffet':[3,'stand-meal','sit-eat','sit-drink'],'care-dining':[3,'caregiver stand-tablet','sit-eat #b','lounge-view'],
 'commercial-kitchen':[2,'stand-cook','stand-door'],'bakery-kitchen':[2,'@*oven','@prep-steel'],'bakery-display':[3,'barista','stand-tray','stand-door'],'snack-zone':[2,'@*microwave','sit-eat'],
 'unmanned-cafe':[2,'stand-touch-high','stand-door'],concession:[3,'stand-touch-low','stand-pay','sit-snack'],'mess-gym':[3,'ride-run','stand-door','sit-eat'],
 // 사고파는 곳
 'fashion-store':[3,'@rail-clothes-loaded','retailer','stand-photo'],'fitting-room':[2,'stand-hang','shopper stand-look'],'flagship-lobby':[3,'receptionist','stand-talk','stand-photo'],'shop-window':[2,'stand-look','stand-photo'],
 'appliance-zone':[3,'stand-door','retailer','stand-look'],'telco-counter':[3,'sit-tablet-show','sit-listen','@demo-table'],'telco-store':[3,'retailer','stand-tablet','stand-look'],'model-house':[2,'retailer','customer stand-photo'],
 'design-consult':[3,'designer','sit-listen','@sample-table'],'convenience-hall':[3,'stand-door','stand-touch-low','stand-pay'],'cold-display':[2,'stand-door','stand-scan'],'store-counter':[3,'stand-touch-low','stand-pay','@*kiosk'],
 'self-checkout':[2,'stand-pay','retailer'],'mart-aisle':[2,'stand-push','stand-scan'],'mart-entrance':[2,'stand-push','stand-greet'],'fresh-market':[3,'stand-both-mid @fresh-case','stand-stock','stand-push'],
 'food-hall':[3,'chef','stand-talk','stand-push'],'souvenir-shop':[3,'barista','stand-pay','stand-look'],atrium:[3,'stand-look','@*spatial','retailer'],'garment-care':[2,'stand-hang','stand-touch-high'],
 // 맞이하고 기다리는 곳
 'hotel-front':[3,'receptionist','stand-talk','concierge'],'office-lobby':[3,'receptionist','stand-talk','stand-phone @turnstile-gate'],'hospital-front':[3,'clerk','stand-talk','patient @wheelchair-manual','patient'],'bank-hall':[3,'banker','stand-talk','lounge-view'],
 'bank-branch':[3,'stand-greet','sit-tablet-show','sit-listen'],'bank-teller':[2,'sit-tablet-show','sit-listen'],'bank-wait':[2,'sit-view','banker'],'pb-lounge':[2,'banker','sit-listen'],'consult-room':[2,'banker','lounge-talk'],
 'atm-zone':[2,'@atm-booth','@*kiosk'],'civil-service':[3,'clerk sit-type','customer sit-listen','@*kiosk'],'academy-front':[2,'teacher','sit-listen'],'info-desk':[3,'guide','stand-talk','@*kiosk'],'salon-front':[2,'retailer','stand-pay'],
 'golf-front':[3,'trainer','@*kiosk','lounge-talk'],'gym-front':[3,'trainer','stand-pay','stand-fill'],'ticket-hall':[3,'stand-touch-low','stand-pay @reception','@*kiosk'],'ticket-lobby':[3,'guide','stand-pay','@*kiosk'],
 'gate-plaza':[3,'stand-touch-low','stand-pay @desk-reception-small','@*kiosk'],'kiosk-zone':[2,'stand-touch-high','@*tablet'],'unmanned-entry':[2,'stand-pay','stand-phone @turnstile-gate'],
 'laundromat-wait':[2,'stand-touch-high','lounge-view'],'laundry-pay':[2,'stand-touch-high','stand-fold'],'coin-laundry':[2,'squat-load','stand-fold'],'linen-room':[1,'squat-load'],
 'elevator-hall':[2,'stand-view','courier'],'clinic-wait':[3,'sit-view','sit-phone','nurse'],'vip-lounge':[2,'lounge-tablet','waiter'],'docent-desk':[3,'guide','stand-earbuds','receptionist'],
 // 돌보고 운동하는 곳
 clinic:[2,'doctor','patient'],'treatment-room':[2,'patient','nurse'],'operating-room':[3,'patient','surgeon','nurse'],'nursing-station':[2,'sit-type','nurse stand-tablet'],'rehab-room':[2,'ride-bars','trainer'],
 'hair-salon':[3,'stand-style','sit-treat','lounge-tablet'],'spa-fitness':[3,'ride-run','lie-rest','caregiver'],'gx-studio':[3,'ride-run','ride-cycle','trainer'],'locker-gym':[3,'ride-press','trainer','ride-run'],
 'locker-room':[2,'@*airdresser','sit-phone'],'golf-play':[2,'stand-swing','trainer'],'sports-field':[2,'stand-swing','trainer'],'community-lounge':[3,'lounge-remote','ride-run','sit-laptop'],
 // 거리와 바깥
 'bus-stop':[2,'stand-look','sit-phone'],platform:[2,'sit-phone','stand-call'],'subway-passage':[2,'stand-look','stand-walk-phone'],'transit-hall':[2,'sit-view','stand-look @suitcase-pair'],'airport-arrival':[3,'stand-push','guide','stand-cheer'],
 plaza:[2,'stand-photo','stand-look'],'media-pole':[2,'stand-photo','stand-look'],park:[2,'sit-phone','stand-walk-phone'],'park-ops':[2,'stand-tablet','stand-watch'],'ride-queue':[3,'parkcrew','stand-view','stand-phone'],
 'school-route':[2,'security','stand-walk'],'remote-owner':[2,'@shop-front','sit-call'],'immersive-room':[2,'stand-xr','stand-photo'],exhibition:[3,'guide','@*spatial','stand-xr'],
};
const POSE=/^(stand|sit|lounge|lie|recline|prone|squat|ride|floor)-/;
const wants=word=>{const want={};for(const token of word.split(' ')){if(token[0]==='@')want.host=token.slice(1);else if(token[0]==='#')want.zone=token.slice(1);else if(POSE.test(token))want.pose=token;else want.role=token;}return want;};
/**
 * 핵심 인물만 남긴다 — staging 은 설계가 예약한 사람들(space-compose.js), hostOf(entry) 는 그 사람이 딸린 것의 이름(가구 id · '*제품군')
 * @returns 남길 사람들(설계에 적힌 순서 그대로)
 */
export function keyCast(staging,character,hostOf){
 const [count=CAST_DEFAULT,...words]=CAST[character]||[],limit=Math.min(count,CAST_MAX),chosen=new Set();
 for(const word of words){
  if(chosen.size>=limit)break;const want=wants(word);
  const zones=new Set([...chosen].map(c=>c.zone));
  const found=staging.filter(s=>!chosen.has(s)&&(!want.role||s.role===want.role)&&(!want.pose||s.pose===want.pose)&&(!want.zone||s.zone===want.zone)&&(!want.host||hostOf(s)===want.host))
   .map((s,i)=>({s,i,score:(zones.has(s.zone)?2:0)+(s.uses?.length?1:0)})).sort((a,b)=>b.score-a.score||a.i-b.i)[0];
  if(found)chosen.add(found.s);
 }
 // 고르는 말로 못 채운 자리 — 다른 묶음의 사람부터(한 책상에 둘이 몰리지 않게), 그다음 적힌 순서대로
 for(const pass of [s=>![...chosen].some(c=>c.zone===s.zone),()=>true])for(const s of staging){if(chosen.size>=limit)break;if(!chosen.has(s)&&pass(s))chosen.add(s);}
 return staging.filter(s=>chosen.has(s));
}
