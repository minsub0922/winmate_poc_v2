// 자세(people-poses.js) × 직종 → 사람 자산. 공간의 사람은 이 자산을 참조로만 쓰고(people-staging.js), 카탈로그에는 보이지 않는다.
// 자산 하나가 자세 하나이고, 그 자세를 쓰는 직종 · 모습이 배우(actor)로 들어 있다. 제품은 넣지 않는다 — 손의 자리(grip · hand)만 적는다.
import {figure} from './people-figures.js';
import {POSES} from './people-poses.js';
import {peopleRoleName,peopleRoleCues} from './people-scenes.js';

const PUBLIC='customer*3 shopper*2 student*2 office*2',GUESTS='customer*3 student*2 office shopper';
// 자세 → 직종. 뒤의 *n 은 모습(머리 · 피부 · 옷 색)이 다른 사람 수
const ROLES={
 'stand-phone':PUBLIC+' soldier*2 courier worker security concierge guide technician nurse trainer retailer inspector parkcrew*2 crew*2 operator barista senior athlete','stand-call':'soldier*2 customer*2 office*2 shopper clerk retailer courier worker security receptionist concierge nurse technician operator*2 parkcrew crew',
 'stand-photo':'customer*3 shopper*2 student*2 worker parkcrew senior office*2','stand-pay':'customer*3 shopper*2 student*2 office',
 'stand-tablet':'soldier*2 nurse*2 doctor technician*2 electrician inspector*2 worker*2 retailer*2 receptionist waiter*2 barista housekeeper coldstore trainer*2 guide*2 office*2 designer researcher*2 security courier clerk banker caregiver teacher customer student operator*2 parkcrew*2 surgeon cleanroom*2 crew*2 presenter performer',
 'stand-tablet-show':'retailer*2 banker designer guide concierge receptionist doctor nurse teacher trainer waiter clerk office presenter',
 'stand-touch-high':PUBLIC+' soldier*2 technician*2 electrician inspector clerk security retailer trainer worker nurse patient operator cleanroom crew parkcrew senior athlete','stand-touch-mid':PUBLIC+' barista laundry housekeeper nurse technician chef retailer receptionist baker clerk banker trainer caregiver teacher cleanroom crew*2 surgeon operator soldier',
 'stand-touch-low':'customer student office barista retailer receptionist clerk laundry worker technician researcher waiter housekeeper security concierge trainer banker designer electrician guide cleanroom crew parkcrew surgeon operator*2 shopper performer nurse',
 'stand-both-mid':'chef*2 baker*2 barista waiter laundry housekeeper worker*2 researcher*2 retailer customer student artist designer courier coatkeeper dentist nurse cleanroom*3 crew*3 surgeon*2 shopper pharmacist caregiver senior performer*2',
 'bend-load':'chef customer waiter housekeeper laundry student baker caregiver worker office','squat-load':'soldier*2 customer*2 student*2 laundry housekeeper shopper trainer office caregiver designer barista crew',
 'squat-check':'technician*2 electrician mechanic worker cleanroom crew parkcrew caregiver','stand-door':'soldier*2 customer*2 student office shopper chef waiter barista retailer caregiver trainer coldstore crew nurse','stand-stock':'retailer chef coldstore worker courier waiter barista baker crew',
 'stand-fill':'customer*2 student*2 office*2 shopper barista trainer caregiver nurse crew senior','stand-drink':'customer*2 student office shopper crew*2 senior','stand-cook':'chef*2 customer*2 student baker barista','stand-taste':'chef customer student',
 'stand-write-board':'teacher office presenter student lecturer trainer doctor','stand-point':'soldier*2 teacher lecturer presenter office guide*2 doctor security inspector retailer designer worker banker trainer clerk electrician chef operator*2 parkcrew crew caregiver performer',
 'stand-clicker':'presenter lecturer teacher office trainer','stand-remote':'soldier*2 customer*2 office student housekeeper technician','stand-watch':'customer*2 office student nurse trainer worker guide caregiver shopper parkcrew crew*2 soldier cleanroom',
 'stand-look':PUBLIC+' doctor surgeon operator cleanroom senior*2 parkcrew','stand-view':PUBLIC+' security guide worker operator parkcrew crew senior surgeon','stand-xr':'customer*2 student shopper worker office crew','stand-earbuds':'customer*2 student shopper guide',
 'stand-headphone':'customer*2 student shopper','sit-headphone':'student*2 customer office designer','lounge-headphone':'customer*2 student',
 'stand-mic':'presenter performer lecturer teacher guide customer parkcrew caregiver','stand-mix':'performer designer office electrician','stand-vacuum':'customer*2 housekeeper cleaner','bend-vacuum':'customer housekeeper',
 'stand-hang':'customer*2 coatkeeper housekeeper shopper student office performer retailer soldier athlete','stand-basket':'soldier*2 customer laundry housekeeper student','stand-fold':'laundry housekeeper customer caregiver',
 'stand-paper':'office*2 student clerk banker customer teacher nurse doctor researcher operator crew soldier*2','stand-carry':'worker courier*2 coldstore retailer crew*2 cleanroom parkcrew baker','stand-tray':'waiter*2 barista concierge caregiver customer crew student','stand-meal':'soldier*3 customer*2 student*3 office*3 worker*3 nurse*3 trainer clerk*3 shopper crew*3 doctor*2 caregiver',
 'stand-greet':'receptionist*2 concierge guide*2 retailer*2 banker clerk waiter barista trainer security caregiver nurse housekeeper pharmacist coatkeeper parkcrew*2 operator baker performer','stand-examine':'doctor nurse dentist caregiver trainer pharmacist researcher surgeon*3',
 'stand-push':'caregiver shopper*2 concierge housekeeper courier worker nurse crew parkcrew','stand-rest':PUBLIC+' security guide crew parkcrew senior','stand-talk':'customer*2 office*2 student doctor nurse retailer banker designer shopper guide worker concierge presenter performer operator parkcrew caregiver crew senior',
 'stand-swing':'customer trainer','stand-lift':'soldier*2 customer*2 trainer','stand-stretch':'soldier*2 customer*2 trainer student patient senior performer*2 caregiver athlete',
 'stand-walk':PUBLIC+' worker courier senior soldier parkcrew crew athlete*2','stand-walk-phone':PUBLIC+' worker parkcrew crew soldier','stand-scan':'worker*2 courier*2 retailer*2 coldstore technician laundry nurse inspector crew*3 parkcrew cleanroom*2','stand-style':'retailer*2 designer performer',
 'stand-shoot':'student*2 customer performer trainer soldier','stand-cheer':'customer*3 student*2 shopper performer senior soldier athlete','sit-cheer':'customer*3 student*2 shopper senior','ride-bars':'patient*2 customer',
 'sit-type':'soldier*2 office*3 student*3 clerk*2 banker*2 nurse*2 doctor security*2 researcher*2 receptionist teacher*2 retailer inspector customer designer electrician operator*3 crew*2','sit-mouse':'soldier*2 office*2 student*2 security*2 doctor nurse inspector designer customer*2 clerk electrician researcher teacher banker operator*3 crew',
 'sit-laptop':'office*2 student*2 customer*2 teacher researcher designer inspector clerk doctor technician worker operator cleanroom soldier*2 security crew','sit-point':'soldier*2 office student doctor banker designer teacher security clerk presenter operator*2','sit-tablet':'student*4 customer*2 office designer doctor senior presenter crew',
 'sit-tablet-lap':'customer*2 student office patient shopper doctor senior caregiver','sit-tablet-show':'banker*2 doctor retailer*2 designer clerk office teacher','sit-phone-row':'customer*3 student*2 office*2 shopper doctor senior*2 crew','sit-phone':'soldier*2 customer*3 student*2 office shopper*2 patient courier worker senior clerk nurse performer crew*2 parkcrew operator caregiver athlete*2',
 'sit-call':'soldier*2 customer office shopper clerk banker retailer security operator*2 crew','sit-remote':'customer*2 office patient senior','sit-view':'soldier*2 customer*4 student*3 office*3 patient*2 shopper worker performer senior*2 doctor crew*2 caregiver athlete','sit-snack':'customer*3 student*2 senior',
 'sit-drink':'customer*3 student office*2 shopper nurse worker senior*2 banker clerk patient crew*2 doctor caregiver athlete','sit-raise':'student*2 office doctor worker crew*2 senior','sit-listen':'soldier*2 student*3 office*3 customer*3 patient banker clerk doctor worker*2 teacher senior shopper operator crew*3','sit-talk':'customer*2 office*2 banker doctor teacher clerk retailer designer student nurse presenter shopper worker crew*2 operator senior*2 caregiver',
 'sit-xr':'customer student worker office','sit-earbuds':'customer student office clerk*2 shopper','sit-watch':'customer patient office senior athlete','sit-eat':'soldier*2 customer*4 student*3 office*3 worker*2 patient*2 nurse*2 senior*2 clerk*2 shopper crew*4 doctor*2 caregiver operator','sit-mic':'presenter performer','sit-treat':'customer*2 performer',
 'lounge-phone':GUESTS+' senior','lounge-tablet':'customer*2 student office shopper','lounge-remote':'customer*3 office student senior','lounge-view':GUESTS+' performer senior*2','lounge-laptop':'customer*2 student office','lounge-xr':'customer*2 student','lounge-listen':'customer*2 student','lounge-talk':'customer*2 office*2 student banker retailer shopper senior',
 'edge-phone':'customer*2 student*2 patient','edge-call':'customer*2 student','recline-phone':'soldier*2 customer*2 student patient senior','recline-tablet':'customer*2 student patient*2','recline-laptop':'customer*2 student','recline-remote':'customer*2 patient*2 senior',
 'lie-phone':'soldier*2 customer*3 student*2 patient doctor','lie-tablet':'customer student patient','lie-rest':'patient*2 customer*2 athlete','prone-phone':'customer*2 student*3',
 'ride-run':'soldier*2 customer*2 trainer student','ride-cycle':'customer*3 student','ride-press':'soldier*2 customer*2 student','floor-tablet':'student*2 customer','floor-play':'student*3','floor-stretch':'customer*2 trainer patient',
};
const MODE={stand:'stand',sit:'sit',lounge:'sit',edge:'sit',recline:'lie',lie:'lie',ride:'ride',floor:'floor'};
/** 손에 드는 기기의 제품군 — 자세 이름으로 정한다 */
export function poseDevice(id){
 if(!POSES[id]?.grip)return null;
 return /tablet/.test(id)?'tablet':/laptop/.test(id)?'laptop':/remote/.test(id)?'remote':/watch/.test(id)?'watch':/xr/.test(id)?'xr':/headphone/.test(id)?'headphone':/earbuds|listen/.test(id)?'earbuds':/vacuum/.test(id)?'vacuum':/mic$/.test(id)?'microphone':'phone';
}
const tidy=n=>Math.round(n*1000)/1000+0;
const compact=part=>{const out={...part,position:part.position.map(tidy),size:part.size.map(tidy)};
 if(part.rotate?.some(n=>Math.abs(n)>.0005))out.rotate=part.rotate.map(n=>Math.round(n*1e4)/1e4+0);else delete out.rotate;
 if(out.cornerRadius)out.cornerRadius=tidy(out.cornerRadius);delete out.clothingType;delete out.accessoryType;delete out.role;return out;};
let assets;
export function actorAssets(){
 return assets||=Object.entries(POSES).map(([id,def],index)=>{
  const wanted=(ROLES[id]||'customer').split(' ').flatMap(token=>{const [role,n='1']=token.split('*');return Array.from({length:+n},(_,i)=>[role,i]);}),actors=[],parts=[];
  if(new Set(wanted.map(([role,look])=>role+look)).size!==wanted.length)throw new Error(id+': 같은 직종이 두 번 적혀 있습니다.');
  for(const [n,[role,look]]of wanted.entries()){
   const actorId=role+(look?'-'+(look+1):''),variant=index*5+n*7+look*11+1,{parts:body,look:style,hands}=figure(role,def.pose,{variant}),x=n*3;
   actors.push({id:actorId,role:peopleRoleName(role),roleId:role,pose:MODE[def.kind],kind:def.kind,action:id,cues:peopleRoleCues(role),wardrobe:style.wardrobe,accessories:style.accessoryLabels,appearance:{skin:style.skin,hair:style.hair,shirt:style.shirt,pants:style.pants},
    scale:1,anchor:[x,0,0],rotation:0,hand:hands[1].map(tidy),...(def.grip?{grip:def.grip}:{}),...(def.reach?{reach:def.reach}:{})});
   // 팔과 손에 든 도구는 limb 로 표시한다 — 제품 · 상판 위로 뻗은 손은 겹침으로 보지 않는다
   parts.push(...body.map((part,i)=>compact({...part,position:[part.position[0]+x,part.position[1],part.position[2]],actorId})));
  }
  return {id:'people:act-'+id,name:def.name,kind:'people-scene',assetGroup:'people',recipe:'people-act-'+id,actorLibrary:true,catalogVisible:false,size:[3,1.8,2],compositionSpace:'metres',parts,category:'사용 자세',industries:[],spaces:[],keywords:[],
   description:def.name+' — 공간의 사람 배치가 참조하는 자세',roles:[...new Set(actors.map(a=>a.role))],actors,composition:{type:'actor-library',peopleCount:actors.length,objects:[],poweredProducts:false},frontAxis:[0,0,1],physical:true,powered:false,license:'CC0-1.0',dimensionSource:'designed'};
 });
}
