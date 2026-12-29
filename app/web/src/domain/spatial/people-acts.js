// 자세(people-poses.js) × 직종 → 사람 자산. 공간의 사람은 이 자산을 참조로만 쓰고(people-staging.js), 카탈로그에는 보이지 않는다.
// 자산 하나가 자세 하나이고, 그 자세를 쓰는 직종 · 모습이 배우(actor)로 들어 있다. 제품은 넣지 않는다 — 손의 자리(grip · hand)만 적는다.
import {figure} from './people-figures.js';
import {POSES} from './people-poses.js';
import {peopleRoleName,peopleRoleCues} from './people-scenes.js';
import {PACK_ACTORS} from './plans/packs.js';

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
// 2026-12-28 새 공간의 직종 · 자세. 위의 표에 이어 붙인다 — 앞에 적힌 사람의 모습(옷 색)은 그대로 있어야 하므로 위 표의 순서를 바꾸지 않는다
const MORE={
 'stand-draw':'student*2 artist customer senior','stand-guitar':'performer*2 student customer','stand-baby':'nurse*2 mother customer','stand-salute':'soldier*2','stand-clap':'customer*2 teacher trainer student child senior martial presenter office',
 'stand-scope':'customer*2 child student senior guide','stand-spray':'customer*2 worker crew firefighter shopper','stand-aim':'soldier*3','kick-high':'martial*3 child','bowl-roll':'customer*2 student shopper','cue-shot':'customer*2 student office',
 'stand-catch':'ballplayer*2','climb-wall':'customer*2 student trainer','slide-curling':'athlete*3','sit-wheel':'customer*2 student driver pilot caddie worker office shopper','sit-keys':'performer student*2 customer teacher child','sit-drum':'performer*2 student',
 'sit-draw':'child*3 senior*3 student*2 customer*2 designer','sit-baby':'mother*2 customer nurse','lounge-rest':'customer*3 office*2 senior swimmer patient mother bather','floor-sit':'customer*3 student*2 child*2 senior*2 soldier monk bather*2 teacher mother trainer caregiver shopper mourner',
 'floor-eat':'customer*2 senior bather child student mourner office','floor-read':'child*3 customer*2 student teacher','floor-pray':'customer*2 senior monk mourner','floor-bow':'mourner customer*2 senior monk','floor-swim':'swimmer*3',
 'stand-look':'child*2 firefighter pilot skier farmer mother bride groom swimmer','stand-view':'child*2 swimmer lifeguard police','stand-photo':'child bride','stand-touch-mid':'child pilot driver','stand-touch-high':'child skier bather','stand-touch-low':'pilot','stand-walk':'child swimmer','stand-cheer':'child gamer',
 'stand-xr':'child','stand-point':'child police firefighter pilot vet therapist caddie croupier lifeguard','stand-stretch':'child martial swimmer mother','stand-drink':'child bather','stand-tablet':'paramedic vet therapist police firefighter pilot cabincrew lifeguard caddie farmer driver postman','stand-tablet-show':'therapist vet',
 'stand-push':'paramedic cabincrew postman caddie customer*2 mother','stand-examine':'paramedic vet*2 therapist*2','stand-call':'paramedic police firefighter pilot','stand-carry':'paramedic firefighter postman farmer skier','stand-talk':'paramedic vet therapist police firefighter cabincrew groom mourner monk caddie driver','stand-both-mid':'vet postman itamae farmer croupier therapist',
 'stand-greet':'therapist police cabincrew itamae groom mourner monk priest caddie croupier','stand-watch':'therapist firefighter lifeguard caddie','stand-rest':'police firefighter bride groom mourner*2 monk priest swimmer lifeguard skier croupier child','stand-paper':'police','stand-hang':'firefighter skier','stand-tray':'cabincrew itamae','stand-stock':'postman farmer',
 'stand-scan':'postman farmer','stand-phone':'postman farmer driver','stand-cook':'itamae','stand-taste':'itamae','stand-mic':'priest','stand-pay':'skier bather','squat-check':'paramedic firefighter farmer',
 'sit-type':'vet police*2 judge pilot gamer farmer driver child*2','sit-mouse':'gamer*3 child*2','sit-call':'police driver','sit-tablet':'child*3 judge pilot','sit-raise':'child*2','sit-listen':'child*2 mother judge monk priest cabincrew mourner bride','sit-view':'child*2 judge pilot lifeguard bride','sit-eat':'child*3','sit-drink':'child bather skier','sit-watch':'child','sit-headphone':'child*2',
 'sit-talk':'judge gamer','sit-point':'gamer','sit-cheer':'gamer child','sit-earbuds':'gamer','sit-treat':'bride','sit-phone':'bride bather skier','sit-tablet-lap':'mother',
 'lounge-phone':'mother swimmer','lounge-tablet':'child mother','lounge-view':'bather','lounge-talk':'bride','recline-phone':'mother bather','recline-remote':'mother','recline-tablet':'child','lie-phone':'mother bather*2','lie-rest':'child*3 mother bather*2','prone-phone':'child',
 'floor-tablet':'child*2 bather','floor-play':'child*4','floor-stretch':'mother child',
};
for(const [pose,looks]of Object.entries({'stand-walk':4,'stand-watch':2,'stand-talk':2,'stand-phone':2,'stand-rest':2,'stand-view':2,'stand-look':2,'stand-greet':1,'stand-cheer':2}))MORE[pose]=(MORE[pose]?MORE[pose]+' ':'')+'pupil*'+looks; // 책가방을 멘 등하굣길 학생
// 운동하는 회원 — 반바지에 운동화 차림. 헬스장 · 러닝머신 · 매트의 사람은 평상복이 아니라 이 차림이다
for(const [pose,looks]of Object.entries({'ride-run':5,'ride-cycle':5,'ride-press':3,'stand-lift':4,'stand-stretch':3,'floor-stretch':4,'stand-fill':2,'stand-drink':2,'stand-phone':2,'stand-view':2,'stand-hang':2,'stand-touch-high':2,'stand-pay':2,'stand-watch':2,'stand-clap':2,'stand-talk':2,'stand-walk':2,'sit-phone':2,'sit-drink':2,'sit-watch':2,'sit-view':2,'lounge-phone':2}))MORE[pose]=(MORE[pose]?MORE[pose]+' ':'')+'runner*'+looks;
/** 자세 하나를 쓰는 직종들 — 위 표 · 새 표 · 공간 묶음(plans/*.js 의 ACTORS) 순서로 잇고, 같은 직종은 한 번만(가장 많은 모습 수) */
function rolesOf(id){
 const looks=new Map();for(const text of [ROLES[id],MORE[id],PACK_ACTORS[id]])for(const token of (text||'').split(' ').filter(Boolean)){const [role,n='1']=token.split('*');looks.set(role,Math.max(looks.get(role)||0,+n));}
 return looks.size?[...looks].map(([role,n])=>n>1?role+'*'+n:role).join(' '):'customer';
}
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
  const wanted=rolesOf(id).split(' ').flatMap(token=>{const [role,n='1']=token.split('*');return Array.from({length:+n},(_,i)=>[role,i]);}),actors=[],parts=[];
  if(new Set(wanted.map(([role,look])=>role+look)).size!==wanted.length)throw new Error(id+': 같은 직종이 두 번 적혀 있습니다.');
  for(const [n,[role,look]]of wanted.entries()){
   const actorId=role+(look?'-'+(look+1):''),variant=index*5+n*7+look*11+1,{parts:body,look:style,hands}=figure(role,def.pose,{variant,look}),x=n*3;
   actors.push({id:actorId,role:peopleRoleName(role),roleId:role,pose:MODE[def.kind],kind:def.kind,action:id,cues:peopleRoleCues(role),wardrobe:style.wardrobe,accessories:style.accessoryLabels,appearance:{skin:style.skin,hair:style.hair,shirt:style.shirt,pants:style.pants},
    scale:1,anchor:[x,0,0],rotation:0,hand:hands[1].map(tidy),...(def.grip?{grip:def.grip}:{}),...(def.reach?{reach:def.reach}:{})});
   // 팔과 손에 든 도구는 limb 로 표시한다 — 제품 · 상판 위로 뻗은 손은 겹침으로 보지 않는다
   parts.push(...body.map((part,i)=>compact({...part,position:[part.position[0]+x,part.position[1],part.position[2]],actorId})));
  }
  return {id:'people:act-'+id,name:def.name,kind:'people-scene',assetGroup:'people',recipe:'people-act-'+id,actorLibrary:true,catalogVisible:false,size:[3,1.8,2],compositionSpace:'metres',parts,category:'사용 자세',industries:[],spaces:[],keywords:[],
   description:def.name+' — 공간의 사람 배치가 참조하는 자세',roles:[...new Set(actors.map(a=>a.role))],actors,composition:{type:'actor-library',peopleCount:actors.length,objects:[],poweredProducts:false},frontAxis:[0,0,1],physical:true,powered:false,license:'CC0-1.0',dimensionSource:'designed'};
 });
}
