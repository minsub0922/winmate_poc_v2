// 제품 사용 연출 — 삼성 제품군마다, 상황(서서 · 의자 · 소파 · 침대 · 책상 · 바닥)별로 사람이 그 제품을 쓰는 모습.
//   제품은 제품군으로만 정한다(product-families.js). 어떤 모델이 들어와도 같은 연출을 쓰고, 서서 쓰는 연출은 공간에 이미 같은 제품군이
//   있으면 그 제품을 쓰는 사람만 더한다. 없으면 장면의 다른 공간에 쓴 제품 → 그 제품군의 대표 제품 순서로 고른다.
//   카탈로그에는 people:use-<제품군>-<연출> 로 올라가고, 놓는 순간 진짜 제품 · 가구 · 사람 오브젝트로 풀린다.
import {sameProduct} from './tile-forms.js';
import {PRODUCT_FAMILIES,familyMount,productFamily} from './product-families.js';
import {withObject} from './catalog.js';
import {POSES} from './people-poses.js';
import {peopleRoleName} from './people-scenes.js';
import {createComposer,groundBox,productPool} from './space-compose.js';
import {stageRoom} from './people-staging.js';
import {inspectSpacing} from './space-spacing.js';

// 제품군 | 연출 id | 이름 | 상황 | 자리 | 자세:직종(여러 명은 ,)
const ROWS=`
phone|bed-lie|침대에 누워 보기|침대|bed|lie-phone:customer
phone|bed-prone|침대에 엎드려 보기|침대|bed|prone-phone:student
phone|bed-recline|침대에 기대어 보기|침대|bed|recline-phone:customer
phone|bed-edge|침대 끝에 앉아 보기|침대|bed|edge-phone:customer
phone|bed-call|침대 끝에 앉아 통화|침대|bed|edge-call:customer
phone|sofa|소파에 기대어 보기|소파|sofa|lounge-phone:customer
phone|chair|의자에 앉아 보기|의자|chair|sit-phone:customer
phone|chair-call|의자에 앉아 통화|의자|chair|sit-call:office
phone|stand|서서 화면 보기|서서|stand|stand-phone:customer
phone|call|서서 통화|서서|stand|stand-call:office
phone|walk|걸으며 화면 보기|서서|stand|stand-walk-phone:student
phone|photo|화면을 들어 촬영|서서|stand|stand-photo:customer
phone|scan|작업대에서 물품 스캔|서서|pack|stand-scan:worker
tablet|desk|책상에서 필기|책상|study|sit-tablet:student
tablet|sofa|소파에서 보기|소파|sofa|lounge-tablet:customer
tablet|bed|침대에 기대어 보기|침대|bed|recline-tablet:customer
tablet|bed-lie|침대에 누워 보기|침대|bed|lie-tablet:student
tablet|chair|의자에 앉아 보기|의자|chair|sit-tablet-lap:customer
tablet|floor|바닥에 앉아 보기|바닥|rug|floor-tablet:student
tablet|consult|마주 앉아 화면을 보여 주며 상담|의자|meet|sit-tablet-show:banker,sit-listen:customer
tablet|stand|서서 입력|서서|stand|stand-tablet:nurse
tablet|show|서서 화면을 보여 주며 설명|서서|stand|stand-tablet-show:retailer
watch|stand|서서 확인|서서|stand|stand-watch:customer
watch|chair|의자에 앉아 확인|의자|chair|sit-watch:customer
watch|gym|운동하며 확인|서서|gym|stand-watch:trainer
earbuds|sofa|소파에서 듣기|소파|sofa|lounge-listen:customer
earbuds|chair|의자에 앉아 듣기|의자|chair|sit-earbuds:student
earbuds|stand|서서 듣기|서서|stand|stand-earbuds:customer
xr|stand|서서 체험|서서|stand|stand-xr:customer
xr|chair|의자에 앉아 체험|의자|chair|sit-xr:student
xr|sofa|소파에서 보기|소파|sofa|lounge-xr:customer
mobileacc|desk|책상에서 함께 쓰기|책상|desk|sit-tablet:office
mobileacc|table|진열대에서 살펴보기|서서|counter|stand-both-mid:customer
mobileacc|sofa|소파에서 태블릿과 함께 쓰기|소파|sofa-side|lounge-tablet:customer
mobileacc|scan|매장 재고 스캔|서서|pack|stand-scan:retailer
tag|bag|여행 가방에 달고 위치 확인|서서|luggage|stand-phone:customer
tag|sofa|소파에서 위치 확인|소파|sofa-side|lounge-phone:customer
tag|bed|침대 끝에 앉아 위치 확인|침대|top-bed|edge-phone:customer
tag|shelf|수납장 위 물건 찾기|서서|counter|stand-phone:shopper
laptop|desk|책상에서 작업|책상|desk|sit-laptop:office
laptop|sofa|소파에서 무릎에 올려 작업|소파|sofa|lounge-laptop:customer
laptop|bed|침대에 기대어 작업|침대|bed|recline-laptop:student
laptop|cafe|카페 테이블에서 작업|의자|cafe|sit-laptop:student
laptop|stand|높은 테이블에서 서서 작업|서서|bar|stand-touch-low:office
monitor|type|책상에서 문서 작업|책상|desk|sit-type:office
monitor|mouse|화면을 보며 디자인|책상|desk|sit-mouse:designer
monitor|review|화면을 가리키며 상의|책상|desk|sit-point:office
desktop|desk|책상에서 작업|책상|desk-pc|sit-type:office
desktop|check|본체를 옮겨 설치|서서|counter|stand-both-mid:technician
desktop|review|화면을 가리키며 상의|책상|desk-pc|sit-point:office
allinone|desk|책상에서 업무|책상|desk|sit-mouse:clerk
allinone|front|안내 데스크에서 조회|서서|front-desk|stand-touch-low:receptionist
allinone|call|통화하며 조회|책상|desk|sit-call:clerk
movingscreen|sofa|소파에서 보기|소파|view-sofa|lounge-remote:customer
movingscreen|bed|침대에 기대어 보기|침대|view-bed|recline-remote:customer
movingscreen|floor|화면을 보며 스트레칭|바닥|view-mat|floor-stretch:customer
movingscreen|stand|서서 화면 터치|서서|front|stand-touch-mid:customer
printer|paper|출력물 확인|서서|front|stand-paper:office
printer|panel|조작부 터치|서서|front|stand-touch-low:clerk
printer|tray|몸을 굽혀 용지 채우기|굽혀서|front|bend-load:office
consumable|change|소모품 교체 준비|서서|counter|stand-both-mid:office
consumable|check|태블릿으로 재고 확인|서서|counter|stand-tablet:office
consumable|scan|작업대에서 입고 스캔|서서|pack|stand-scan:worker
storage|desk|노트북에 연결해 쓰기|책상|desk-laptop|sit-laptop:designer
storage|table|제품 살펴보기|서서|counter|stand-both-mid:customer
storage|sofa|소파에서 노트북에 연결해 쓰기|소파|sofa-side|lounge-laptop:customer
storage|scan|매장 재고 스캔|서서|pack|stand-scan:retailer
tv|sofa|소파에서 리모컨으로 고르기|소파|view-sofa|lounge-remote:customer
tv|family|소파에서 함께 보기|소파|view-sofa|lounge-view:customer,lounge-talk:student
tv|bed|침대에 기대어 보기|침대|view-bed|recline-remote:customer
tv|chair|의자에 앉아 보기|의자|view-chair|sit-remote:customer
tv|stand|서서 채널 바꾸기|서서|front|stand-remote:customer
signage|look|서서 안내 확인|서서|front|stand-look:customer
signage|photo|화면 촬영|서서|front|stand-photo:shopper
signage|present|화면을 가리키며 안내|서서|front|stand-point:guide
signage|wait|벤치에서 안내 보기|의자|view-bench|sit-view:customer,sit-phone:shopper
board|write|판서하며 설명|서서|front|stand-write-board:teacher
board|point|화면을 가리키며 발표|서서|front|stand-point:presenter
board|class|책상에서 수업 듣기|책상|view-desk|sit-raise:student,sit-listen:student
board|meeting|둘러앉아 회의|의자|view-meet|sit-talk:office,sit-listen:office
videowall|control|관제석에서 모니터링|책상|view-desk|sit-listen:security,sit-listen:security
videowall|brief|화면을 가리키며 보고|서서|front|stand-point:security
videowall|look|로비에서 관람|서서|front|stand-look:customer
led|look|서서 관람|서서|front|stand-look:customer
led|photo|화면 앞에서 촬영|서서|front|stand-photo:student
led|bench|벤치에 앉아 관람|의자|view-bench|sit-view:customer,sit-drink:shopper
ledwall|present|대형 화면 앞 발표|서서|front|stand-clicker:presenter
ledwall|look|서서 관람|서서|front|stand-look:customer
ledwall|seats|객석에서 보기|의자|view-seats|sit-view:office,sit-listen:office
cinema|snack|팝콘을 먹으며 관람|의자|view-recliner|sit-snack:customer,sit-view:customer
cinema|drink|음료를 마시며 관람|의자|view-recliner|sit-drink:customer,sit-snack:student
cinema|before|상영 전 스마트폰 보기|의자|view-recliner|sit-phone:shopper,sit-view:customer
outsign|look|길에서 안내 확인|서서|post|stand-look:customer
outsign|walk|지나가며 보기|서서|post|stand-walk-phone:student
outsign|photo|안내 화면 촬영|서서|post|stand-photo:shopper
outled|look|외벽 화면 올려다보기|서서|facade|stand-look:customer
outled|photo|외벽 화면 촬영|서서|facade|stand-photo:shopper,stand-view:student
outled|bench|벤치에 앉아 보기|의자|facade-bench|sit-view:customer,sit-phone:student
winsign|look|쇼윈도 앞에서 보기|서서|front|stand-look:shopper
winsign|walk|지나가다 보기|서서|front|stand-view:customer
winsign|photo|쇼윈도 화면 촬영|서서|front|stand-photo:student
winsign|change|태블릿으로 화면 바꾸기|서서|front|stand-tablet:retailer
epaper|look|안내문 읽기|서서|front|stand-look:customer
epaper|scan|표시 내용 스캔|서서|front|stand-scan:retailer
epaper|change|태블릿으로 문구 바꾸기|서서|front|stand-tablet:retailer
epaper|wait|의자에 앉아 안내 보기|의자|view-chair|sit-view:customer
spatial|look|입체 화면 관람|서서|front|stand-look:customer
spatial|photo|입체 화면 촬영|서서|front|stand-photo:shopper
spatial|present|화면을 가리키며 소개|서서|front|stand-point:retailer
spatial|bench|벤치에 앉아 관람|의자|view-bench|sit-view:customer,sit-drink:shopper
kiosk|order|화면 터치로 주문|서서|kiosk|stand-touch-high:customer
kiosk|pay|기기를 대어 결제|서서|kiosk|stand-pay:shopper
kiosk|help|직원이 주문 방법 안내|서서|kiosk-pair|stand-touch-high:customer,stand-point:clerk
kiosk|check|태블릿으로 점검|서서|kiosk|stand-tablet:technician
projector|sofa|소파에서 영화 보기|소파|projector-sofa|lounge-view:customer
projector|present|투사 화면 앞 발표|서서|counter|stand-clicker:presenter
projector|bed|침대에 기대어 영화 보기|침대|projector-bed|recline-remote:customer
fridge|drink|문을 열고 음료 꺼내기|서서|front|stand-door:customer
fridge|stock|식재료 채우기|서서|front|stand-stock:chef
fridge|low|아래 칸에서 꺼내기|굽혀서|front|squat-load:customer
minifridge|take|쪼그려 앉아 꺼내기|굽혀서|front|squat-load:customer
minifridge|bend|몸을 굽혀 꺼내기|굽혀서|front|bend-load:customer
minifridge|sit|옆에 앉아 음료 마시기|의자|floor-chair|sit-drink:customer
dishwasher|load|몸을 굽혀 그릇 넣기|굽혀서|front|bend-load:customer
dishwasher|unload|쪼그려 앉아 꺼내기|굽혀서|front|squat-load:housekeeper
dishwasher|panel|코스 고르기|서서|front|stand-touch-mid:customer
induction|cook|팬으로 조리|서서|cook|stand-cook:chef
induction|taste|맛보며 간 맞추기|서서|cook|stand-taste:customer
induction|pair|둘이 함께 요리|서서|cook-pair|stand-cook:customer,stand-both-mid:customer
oven|panel|조리 시간 맞추기|서서|counter|stand-touch-mid:baker
oven|take|두 손으로 꺼내기|서서|counter|stand-both-mid:baker
oven|recipe|태블릿으로 레시피 확인|서서|counter|stand-tablet:barista
microwave|panel|시간을 눌러 데우기|서서|counter|stand-touch-mid:office
microwave|take|데운 음식 꺼내기|서서|counter|stand-both-mid:customer
microwave|wait|스마트폰을 보며 기다리기|서서|counter|stand-phone:student
water|fill|컵에 물 받기|서서|counter|stand-fill:customer
water|drink|옆에서 물 마시기|서서|counter|stand-drink:office
water|sit|의자에 앉아 물 마시기|의자|counter-chair|sit-drink:office
hood|cook|후드 아래에서 조리|서서|hood|stand-cook:chef
hood|panel|세기 조절|서서|hood|stand-touch-high:customer
hood|check|태블릿으로 필터 점검|서서|hood|stand-tablet:technician
washer|load|쪼그려 앉아 빨래 넣기|굽혀서|front|squat-load:customer
washer|panel|코스 고르기|서서|front|stand-touch-mid:customer
washer|basket|빨래 바구니 옮기기|서서|front|stand-basket:laundry
washer|wait|벤치에서 기다리기|의자|view-bench|sit-phone:customer
airdresser|hang|옷을 걸고 꺼내기|서서|front|stand-hang:customer
airdresser|panel|코스 고르기|서서|front|stand-touch-high:customer
airdresser|bed|침대 끝에 앉아 앱으로 시작|침대|floor-bed|edge-phone:customer
vacuum|floor|서서 바닥 청소|서서|stand|stand-vacuum:customer
vacuum|sofa|소파 위 청소|굽혀서|sofa-clean|bend-vacuum:customer
vacuum|bed|침대 위 청소|굽혀서|bed-clean|bend-vacuum:housekeeper
robotvacuum|sofa|소파에서 앱으로 청소 시작|소파|floor-sofa|lounge-phone:customer
robotvacuum|stand|서서 앱으로 청소 시작|서서|front|stand-phone:customer
robotvacuum|bed|침대에서 앱으로 청소 시작|침대|floor-bed|recline-phone:customer
robotvacuum|bin|쪼그려 앉아 먼지통 비우기|굽혀서|front|squat-load:customer
purifier|panel|세기 조절|서서|front|stand-touch-mid:customer
purifier|sofa|소파에서 앱으로 조절|소파|floor-sofa|lounge-phone:customer
purifier|bed|침대 옆에 켜 두고 쉬기|침대|floor-bed|lie-rest:customer
purifier|filter|쪼그려 앉아 필터 확인|굽혀서|front|squat-load:customer
floorac|sofa|소파에서 리모컨으로 조절|소파|floor-sofa|lounge-remote:customer
floorac|panel|조작부 터치|서서|front|stand-touch-high:customer
floorac|bed|침대에 기대어 조절|침대|floor-bed|recline-remote:customer
floorac|filter|쪼그려 앉아 필터 점검|굽혀서|front|squat-check:technician
wallac|bed|침대에 기대어 조절|침대|view-bed|recline-remote:customer
wallac|sofa|소파에서 조절|소파|view-sofa|lounge-remote:customer
wallac|stand|서서 조절|서서|front|stand-remote:customer
cassette|stand|서서 조절|서서|ceiling|stand-remote:office
cassette|chair|의자에 앉아 조절|의자|ceiling-chair|sit-remote:office
cassette|sofa|소파에서 조절|소파|ceiling-sofa|lounge-remote:customer
cassette|bed|침대에 기대어 조절|침대|ceiling-bed|recline-remote:customer
cassette|check|태블릿으로 점검|서서|ceiling|stand-tablet:technician
ventilation|check|태블릿으로 점검|서서|ceiling|stand-tablet:technician
ventilation|stand|리모컨으로 조절|서서|ceiling|stand-remote:customer
ventilation|sofa|소파에서 조절|소파|ceiling-sofa|lounge-remote:customer
ventilation|desk|켜 두고 공부|책상|ceiling-desk|sit-tablet:student
outdoor|check|쪼그려 앉아 점검|굽혀서|front|squat-check:technician
outdoor|tablet|태블릿으로 상태 확인|서서|front|stand-tablet:technician
outdoor|call|옆에서 통화하며 확인|서서|front|stand-call:worker
controller|panel|벽 조작부 터치|서서|front|stand-touch-high:technician
controller|tablet|태블릿으로 설정 확인|서서|front|stand-tablet:inspector
controller|chair|의자에 앉아 태블릿으로 조절|의자|view-chair|sit-tablet-lap:office
remote|sofa|소파에서 조절|소파|sofa|lounge-remote:customer
remote|bed|침대에 기대어 조절|침대|bed|recline-remote:customer
remote|stand|서서 조절|서서|stand|stand-remote:customer
light|stand|앱으로 밝기 조절|서서|ceiling|stand-phone:customer
light|desk|조명 아래에서 공부|책상|ceiling-desk|sit-tablet:student
light|sofa|소파에서 앱으로 밝기 조절|소파|ceiling-sofa|lounge-phone:customer
light|bed|침대에 누워 앱으로 끄기|침대|ceiling-bed|lie-phone:customer
desklight|desk|책상에서 공부|책상|desk|sit-tablet:student
desklight|work|책상에서 노트북 작업|책상|desk|sit-laptop:office
desklight|bed|머리맡에 켜고 태블릿 보기|침대|top-bed|recline-tablet:customer
desklight|sofa|소파 옆에 켜고 태블릿 보기|소파|sofa-side|lounge-tablet:customer
speaker|sing|옆에서 노래|서서|speaker|stand-mic:performer
speaker|check|연결 상태 점검|서서|speaker|stand-tablet:electrician
speaker|seats|객석에서 공연 듣기|의자|speaker-seats|sit-view:customer,sit-listen:student
smallspeaker|connect|기기 연결|서서|counter|stand-phone:customer
smallspeaker|mat|음악을 들으며 스트레칭|바닥|top-mat|floor-stretch:customer
smallspeaker|sofa|소파에서 음악 듣기|소파|sofa-side|lounge-view:customer
smallspeaker|bed|침대에 누워 음악 듣기|침대|top-bed|lie-rest:customer
headphone|desk|책상에서 듣기|책상|desk|sit-headphone:student
headphone|sofa|소파에서 듣기|소파|sofa|lounge-headphone:customer
headphone|stand|서서 듣기|서서|stand|stand-headphone:customer
headphone|try|진열대에서 살펴보기|서서|counter|stand-both-mid:customer
microphone|speech|들고 말하기|서서|stand|stand-mic:presenter
microphone|desk|책상에서 방송|책상|desk|sit-mic:presenter
microphone|talk|마주 앉아 대담|의자|meet-top|sit-mic:presenter,sit-listen:customer
microphone|sing|서서 노래|서서|stand|stand-mic:performer
mixer|mix|음향 조절|서서|counter|stand-mix:electrician
mixer|desk|앉아서 음향 조절|책상|desk|sit-mouse:electrician
mixer|check|태블릿으로 연결 점검|서서|counter|stand-tablet:electrician
amplifier|panel|음량 조절|서서|counter|stand-touch-mid:electrician
amplifier|check|연결 점검|서서|counter|stand-tablet:electrician
amplifier|chair|의자에 앉아 리모컨으로 조절|의자|counter-chair|sit-remote:customer
turntable|play|음반 올리기|서서|counter|stand-both-mid:customer
turntable|choose|음악 고르기|서서|counter|stand-phone:customer
turntable|sofa|소파에서 음악 감상|소파|sofa-side|lounge-view:student
part|check|부속 확인|굽혀서|front|squat-check:technician
part|tablet|태블릿으로 수량 확인|서서|front|stand-tablet:technician
part|call|통화하며 규격 확인|서서|front|stand-call:worker
`.trim().split('\n').map(line=>{const [family,key,name,situation,set,cast]=line.split('|');return {id:family+'-'+key,family,key,name,situation,set,cast:cast.split(',').map(c=>{const [pose,role]=c.split(':');return {pose,role};})};});
export const PRODUCT_USAGE=ROWS;
export const USAGE_SITUATIONS=['서서','의자','소파','침대','책상','바닥','굽혀서'];
export const usageOf=family=>ROWS.filter(u=>u.family===family);

/** 공간 템플릿에 자주 쓰는 제품 — 대표 제품을 고를 때 먼저 본다 */
export function templatePopularity(templates=[]){
 const n=new Map();for(const t of templates)for(const r of t.rooms||[])for(const e of r.equipment||[])n.set(e.productId,(n.get(e.productId)||0)+1);return n;
}
/** 제품군의 대표 제품 — 템플릿에 자주 쓰는 것, 사진으로 형상을 맞춘 것, 실측 치수, 보통 크기 순. 제품 DB가 바뀌면 그때 있는 것에서 다시 고른다 */
export function representative(family,assets,popular){
 const list=assets.filter(a=>a.productId&&!a.formOf&&a.physical&&a.catalogVisible!==false&&productFamily(a)===family);if(!list.length)return null; // 타일형 제품은 기본 형태만 견준다
 const area=a=>a.size[0]*a.size[1]+a.size[2]*a.size[0],mid=[...list].sort((a,b)=>area(a)-area(b))[list.length>>1],size=area(mid)||1;
 const score=a=>(popular?.get(a.productId)?-4-Math.min(3,Math.log(popular.get(a.productId))):0)+(a.appearance?.status==='image-and-spec'?0:2)+(a.dimensionSource==='catalog-spec'?0:1)+Math.min(2,Math.abs(Math.log(area(a)/size)));
 return [...list].sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id))[0];
}
/** 카탈로그 항목 — 모양 대신 연출 정의만 갖는다. 썸네일은 usageScene 을 렌더링한 것이다 */
export function usageAssets(assets,templates){
 const popular=templatePopularity(templates);
 return ROWS.flatMap(u=>{
  const product=representative(u.family,assets,popular);if(!product)return [];
  const family=PRODUCT_FAMILIES[u.family],roles=[...new Set(u.cast.map(c=>peopleRoleName(c.role)))];
  return [{id:'people:use-'+u.id,name:`${family.name} · ${u.name}`,kind:'people-scene',assetGroup:'people',category:'제품 사용 연출 · '+family.group,usage:{family:u.family,set:u.set,situation:u.situation,productId:product.productId},size:[1,1,1],industries:[],spaces:[],
   keywords:[family.name,family.group,u.situation,u.name,'제품 사용','사용 연출',...roles],description:`${family.name} 제품을 ${u.name.replace(/기$/,'는')} 모습`.replace(/ 는 /,' '),roles,
   actors:u.cast.map((c,i)=>({id:'actor-'+(i+1),role:peopleRoleName(c.role),roleId:c.role,pose:'stand',wardrobe:[],accessories:[]})),composition:{type:'product-usage',variant:u.situation,peopleCount:u.cast.length,objects:[family.name],poweredProducts:true},
   frontAxis:[0,0,1],physical:true,powered:true,license:'CC0-1.0',dimensionSource:'designed'}];
 });
}

// 여러 장을 이어 붙여야 제 모습인 화면
const ARRAY={led:[3,2],videowall:[2,2]};
// ── 자리 만들기 — 앞(+Z)을 보는 좌표로 짜고, 놓을 때 통째로 돌려 옮긴다 ──
const HAND=new Set(['phone','tablet','watch','earbuds','xr','headphone','laptop','remote','vacuum','microphone']);
function build(q,u){
 const fam=u.family,cast=u.cast,first=cast[0],second=cast[1],lie=/^(lie|prone|recline)/.test(first.pose);
 const seated=(seat,o={})=>seat&&q.sit(seat,first.pose,first.role,{...o,...(q.held?{device:q.held}:{})});
 const watching=(seats,screen)=>cast.forEach((c,i)=>q.sit(seats[i%seats.length],c.pose,c.role,{dx:seats.length<cast.length?(i?-.42:.42):0,uses:screen?[screen.id]:[]}));
 const person=(host,o={})=>q.front(host,first.pose,first.role,{...o,...(q.held?{device:q.held}:{})});
 switch(u.set){
  case 'bed':{const b=q.f('bed-single',0,1.05);q.f('table-bedside',.8,.25,0,{quiet:true});if(!b)return;q.hold(b);const o=q.held?{device:q.held}:{};return lie?q.bed(b,first.pose,first.role,o):q.sit(b,first.pose,first.role,{side:-1,...o});}
  case 'sofa':{const s=q.f('sofa-single',0,.45);q.f('table-side',.8,.45,0,{quiet:true});q.hold(s);return seated(s);}
  case 'sofa-side':{const s=q.f('sofa-single',0,.45),t=q.f('table-side',.8,.45),p=q.top(t);return seated(s,p?{uses:[p.id]}:{});}
  case 'chair':{const s=q.f('dining-arm',0,.35);q.f('table-side',.7,.4,0,{quiet:true});q.hold(s);return seated(s);}
  case 'top-bed':{const b=q.f('bed-single',0,1.05),p=q.top(q.f('table-bedside',.8,.25));return b&&p&&(lie?q.bed(b,first.pose,first.role,{uses:[p.id]}):q.sit(b,first.pose,first.role,{side:1,uses:[p.id]}));}
  case 'floor-bed':{const b=q.f('bed-single',0,1.05),p=q.beside(1.3);q.f('table-bedside',-.8,.25,0,{quiet:true});return b&&p&&(lie?q.bed(b,first.pose,first.role,{uses:[p.id]}):q.sit(b,first.pose,first.role,{side:1,uses:[p.id]}));}
  case 'bed-clean':{const b=q.f('bed-single',0,1.05);q.f('table-bedside',.8,.25,0,{quiet:true});q.hold(b);return b&&q.front(b,first.pose,first.role,{turn:0,...(q.held?{device:q.held}:{})});}
  case 'bench':{const s=q.f('bench-upholstered',0,.3);q.hold(s);return seated(s);}
  case 'rug':{const g=q.f('rug-round',0,1);q.hold(g);return q.floor(g,0,.95,20,first.pose,first.role,{scale:.8,...(q.held?{device:q.held}:{})});}
  case 'stand':{const t=q.f('table-bar-high',0,.35);q.hold(t);return t&&q.stand(t,.1,1.05,8,first.pose,first.role,q.held?{device:q.held}:{});}
  case 'bar':{const t=q.f('table-bar-high',0,.35);const l=q.top(t,0,.08,{state:'open'});return person(l,{turn:0});}
  case 'pack':{const t=q.f('table-packing',0,.5);q.prop('paper-tray',t,.6,-.15);q.hold(t);const p=q.held?null:q.top(t,-.1,.12);return (q.held||p)&&person(t,{tx:-.1,...(p?{uses:[p.id]}:{})});}
  case 'gym':{const t=q.f('gym-dumbbell-rack',0,.3);q.hold(t);return t&&q.stand(t,.1,1.05,15,first.pose,first.role,q.held?{device:q.held}:{});}
  case 'luggage':{const t=q.f('table-hotel-luggage',0,.3),p=q.top(t);q.f('suitcase-pair',.95,.3,0,{quiet:true});return t&&q.stand(t,0,1.05,185,first.pose,first.role,p?{uses:[p.id]}:{});}
  case 'study':{const d=q.desk('desk-student','school-chair');const p=q.top(d?.desk,0,-.02);return d&&q.sit(d.chair,first.pose,first.role,{uses:p?[p.id]:[]});}
  case 'desk':case 'desk-laptop':case 'desk-pc':{
   const d=q.desk('desk-office','office-mesh');if(!d)return;const screen=['monitor','allinone'].includes(fam)?q.r.screen(d,[fam]):null;
   if(fam==='headphone')q.hold(d.chair);const p=screen||(q.held?null:q.top(d.desk,fam==='desktop'?-.55:fam==='laptop'?0:.42,fam==='laptop'?.05:-.05,fam==='laptop'?{state:'open'}:{}));
   if(u.set==='desk-pc'||fam==='headphone'||fam==='mixer')q.other(d.desk,'monitor',0,-.2);if(u.set==='desk-laptop'||first.pose==='sit-laptop'&&fam!=='laptop')q.other(d.desk,'laptop',0,.05,{state:'open'});if(first.pose==='sit-tablet')q.other(d.desk,'tablet',0,.05);
   return q.sit(d.chair,first.pose,first.role,{uses:p?[p.id]:[],...(q.held?{device:q.held}:{})});}
  case 'cafe':{const t=q.f('table-cafe-round',0,.4),c=q.f('cafe-bentwood',0,1.12,180);q.face(c,t);const p=q.top(t,0,0,{rot:0,state:'open'});q.prop('cup-mug',t,.2,-.15);return q.sit(c,first.pose,first.role,{uses:p?[p.id]:[]});}
  case 'meet':{const t=q.f('table-cafe-round',0,1.05),a=q.f('visitor-cantilever',0,.35),b=q.f('visitor-cantilever',0,1.76,180);q.face(a,t);q.face(b,t);q.hold(a);q.sit(a,first.pose,first.role,q.held?{device:q.held}:{});return q.sit(b,second.pose,second.role);}
  case 'meet-top':{const t=q.f('table-cafe-round',0,1.05),a=q.f('visitor-cantilever',0,.35),b=q.f('visitor-cantilever',0,1.76,180),p=q.top(t);q.face(a,t);q.face(b,t);if(!p)return;q.sit(a,first.pose,first.role,{uses:[p.id]});return q.sit(b,second.pose,second.role);}
  case 'counter':case 'projector-sofa':{const s=q.size,wide=Math.max(s[0],s[2]*1.6),t=q.f(wide>1.1?'worktop-180':wide>.8?'worktop-120':'worktop-90',0,.35),p=q.top(t,wide<.5?.14:0,.02,fam==='laptop'?{state:'open'}:{});
   if(u.set==='projector-sofa'){const sofa=q.f('sofa-single',0,1.75);return q.sit(sofa,first.pose,first.role,{uses:p?[p.id]:[]});}
   if(!p)return;return /clicker|drink|phone|tablet/.test(first.pose)?q.stand(t,.62,.98,12,first.pose,first.role,{uses:[p.id]}):person(p,/both/.test(first.pose)?{turn:0,tx:wide<.4?-.3:0}:{});}
  case 'counter-chair':{const t=q.f('worktop-90',-.12,.35),p=q.top(t),s=q.f('dining-arm',.95,.5);return p&&q.sit(s,first.pose,first.role,{uses:[p.id]});}
  case 'projector-bed':{const t=q.f('worktop-90',0,.35),p=q.top(t),b=q.f('bed-single',0,1.85);return p&&b&&q.bed(b,first.pose,first.role,{uses:[p.id]});}
  case 'cook-pair':{const t=q.f('worktop-180',0,.35),p=q.top(t,-.38,.02);if(!p)return;q.prop('food-prep-board',t,.42,.08);person(p);return q.stand(t,.46,.99,180,second.pose,second.role,{uses:[p.id]});}
  case 'cook':{const t=q.f('worktop-120',0,.35),p=q.top(t,0,.02);return person(p);}
  case 'hood':{const t=q.f('worktop-120',0,.35),c=q.other(t,'induction',0,.02),h=q.wall(0,{e:1.5});return first.pose==='stand-cook'?q.front(c||h,first.pose,first.role,{uses:h?[h.id]:[]}):person(h);}
  case 'front-desk':{const t=q.f('desk-reception-small',0,.95),p=q.top(t,0,-.05,{rot:180});return p&&q.stand(t,0,.25,0,first.pose,first.role,{uses:[p.id]});}
  case 'kiosk':{const t=q.f('kiosk-stand',0,.3),p=q.top(t);return person(p);}
  case 'kiosk-pair':{const t=q.f('kiosk-stand',0,.3),p=q.top(t);if(!p)return;person(p);return q.stand(t,.86,.72,115,second.pose,second.role,{uses:[p.id]});}
  case 'speaker-seats':{const t=q.f('speaker-stand',0,.35),p=q.top(t),s=[-.32,.32].map(x=>q.f('auditorium-chair',x,2,180));return p&&watching(s,p);}
  case 'speaker':{const t=q.f('speaker-stand',0,.35),p=q.top(t);return p&&q.stand(t,.75,.85,12,first.pose,first.role,{uses:[p.id]});}
  case 'front':{const p=q.product();return person(p);}
  case 'ceiling':{const c=q.ceiling(),t=q.f('table-side',-.6,.5);return c&&t&&q.stand(t,.1,.95,180,first.pose,first.role,{uses:[c.id]});}
  case 'ceiling-chair':{const c=q.ceiling(),s=q.f('visitor-cantilever',0,1.2,180);return c&&q.sit(s,first.pose,first.role,{uses:[c.id]});}
  case 'ceiling-sofa':{const s=q.f('sofa-single',0,.45),c=q.ceiling(1.9);q.f('table-side',.8,.45,0,{quiet:true});return c&&q.sit(s,first.pose,first.role,{uses:[c.id]});}
  case 'ceiling-bed':{const b=q.f('bed-single',0,1.05),c=q.ceiling(2.3);q.f('table-bedside',.8,.25,0,{quiet:true});return b&&c&&q.bed(b,first.pose,first.role,{uses:[c.id]});}
  case 'ceiling-desk':{const c=q.ceiling(),d=q.desk('desk-student','school-chair',.75);if(!c||!d)return;q.other(d.desk,'tablet',0,-.02);return q.sit(d.chair,first.pose,first.role,{uses:[c.id]});}
  case 'floor-sofa':{const s=q.f('sofa-single',0,.45),p=q.beside(1.15);return p&&q.sit(s,first.pose,first.role,{uses:[p.id]});}
  case 'floor-chair':{const s=q.f('dining-arm',0,.45),p=q.beside(.95);return p&&q.sit(s,first.pose,first.role,{uses:[p.id]});}
  case 'sofa-clean':{const s=q.f('sofa-modular',0,.45);q.hold(s);return s&&q.front(s,first.pose,first.role,{turn:0,...(q.held?{device:q.held}:{})});}
  case 'view-sofa':{const p=q.product(),s=q.f(cast.length>1?'sofa':'sofa-single',0,q.back(1.75),180);return p&&watching([s],p);}
  case 'view-bed':{const p=q.product(),b=q.f('bed-single',0,q.back(2.1),180);return p&&b&&q.bed(b,first.pose,first.role,{uses:[p.id]});}
  case 'view-chair':{const p=q.product(),s=q.f('dining-arm',0,q.back(1.55),180);return p&&watching([s],p);}
  case 'view-bench':{const p=q.product(),s=q.f('bench-upholstered',0,q.back(1.45),180);return p&&watching([s],p);}
  case 'view-recliner':{const p=q.product(),s=[-.46,.46].map(x=>q.f('cinema-recliner',x,q.back(1.7),180));return p&&watching(s,p);}
  case 'view-seats':{const p=q.product(),s=[-.32,.32].map(x=>q.f('auditorium-chair',x,q.back(1.55),180));return p&&watching(s,p);}
  case 'view-desk':{const p=q.product(),s=[-.62,.62].map(x=>q.desk('desk-student','school-chair',q.back(1.35),x));return p&&watching(s.map(x=>x?.chair),p);}
  case 'view-meet':{const p=q.product(),t=q.f('table-cafe-round',0,q.back(1.55)),a=q.f('meeting-sled',-.72,q.back(1.55),270),b=q.f('meeting-sled',.72,q.back(1.55),90);q.face(a,t);q.face(b,t);return p&&watching([a,b],p);}
  case 'view-mat':{const p=q.product(),m=q.f('mat-yoga',0,q.back(1.75));return p&&q.floor(m,0,q.back(2.1),180,first.pose,first.role,{uses:[p.id]});}
  case 'top-mat':{const t=q.f('table-side',0,.3),p=q.top(t),m=q.f('mat-yoga',0,1.6);return p&&q.floor(m,0,1.95,180,first.pose,first.role,{uses:[p.id]});}
  case 'post':{const t=q.f('screen-post',0,.3),p=t&&q.r.mountOn(t,[fam],{dz:-.01,e:Math.max(.9,1.55-q.size[1]/2)});return p&&(first.pose.includes('walk')?q.stand(t,.2,1.25,100,first.pose,first.role,{uses:[p.id]}):person(p,{dist:.95}));}
  case 'facade-bench':{const t=q.f('facade-wall',0,.2),p=t&&q.r.mountOn(t,[fam],{cols:6,rows:2,e:.58,dz:.13}),s=q.f('park-bench',0,2.4,180);return p&&watching([s],p);}
  case 'facade':{const t=q.f('facade-wall',0,.2),p=t&&q.r.mountOn(t,[fam],{cols:6,rows:2,e:.58,dz:.13});if(!p)return;q.stand(t,-.6,1.9,170,first.pose,first.role,{uses:[p.id]});return second&&q.stand(t,.8,1.85,195,second.pose,second.role,{uses:[p.id]});}
 }
}

// 손에 든 기기까지 방 안에 있어야 한다 — 벽 옆에 선 사람의 손이 벽을 넘지 않게
const inside=(room,assets)=>o=>{const b=groundBox(o,assets[o.assetId]);return b.x0>=room.x-.005&&b.z0>=room.z-.005&&b.x1<=room.x+room.width+.005&&b.z1<=room.z+room.depth+.005&&(o.elevation||0)+assets[o.assetId].size[1]<=room.height+.005;};
// 되돌리기 — 더한 오브젝트와 사람을 모두 걷는다
const checkpoint=scene=>{const n=scene.objects.length,held=scene.objects.map(o=>[o,o.people,o.zone]);return()=>{scene.objects.length=n;for(const [o,people,zone]of held){if(people)o.people=people;else delete o.people;if(zone===undefined)delete o.zone;else o.zone=zone;}};};
/** 한 자리에 연출을 짜 본다 — 하나라도 빠지면 전부 되돌리고 false */
function attempt(ctx,u,product,anchor,{panel=false}={}){
 const {scene,room,library,assets,fits,sound}=ctx,before=scene.objects.length,misses=[],undo=checkpoint(scene);
 const pool=productPool([{productId:product.productId,quantity:1}],assets),r=createComposer({scene,room,assets,pool,fits,misses,keep:true});
 const zone='use-'+u.id+'-'+before,rot=anchor.rot||0,t=rot*Math.PI/180,at=(x,z)=>[anchor.x+x*Math.cos(t)-z*Math.sin(t),anchor.z+x*Math.sin(t)+z*Math.cos(t)];r.zone(zone);
 const mount=familyMount(product),others=family=>library.assets.find(a=>a.usage?.family===family&&assets['product:'+a.usage.productId])?assets['product:'+library.assets.find(a=>a.usage?.family===family).usage.productId]:representative(family,library.assets,templatePopularity(library.templates));let screenDepth=0;
 // 타일형 제품(product.tile)의 크기는 이어 붙인 한 면이다 — 받침 · 높이 · 사람이 서는 거리는 낱장의 크기로 셈한다(이어 붙이는 수는 ARRAY)
 const unit=product.tile?.unit||product.size;
 const q={r,size:unit,held:null,sit:r.sit,bed:r.bed,front:r.front,prop:r.prop,face:(c,t)=>r.face(c,t,'dine'),
  f:(name,x,z,turn=0,o={})=>r.f(name,...at(x,z),rot+turn,o),
  stand:(by,x,z,turn,pose,role,o)=>r.stand(by,...at(x,z),rot+turn,pose,role,o),floor:(by,x,z,turn,pose,role,o)=>r.floor(by,...at(x,z),rot+turn,pose,role,o),
  top:(host,dx=0,dz=0,o={})=>r.on(host,[u.family],dx,dz,o),
  other:(host,family,dx,dz,o={})=>{const a=others(family);if(!host||!a)return null;const c=createComposer({scene,room,assets,pool:productPool([{productId:a.productId,quantity:1}],assets),fits,keep:true});c.zone(zone);return c.on(host,[family],dx,dz,o);},
  hold:host=>{if(!host||!HAND.has(u.family))return;const o={id:`${room.id}-p${scene.objects.length}-${product.productId}`,assetId:product.id,roomId:room.id,x:host.x,z:host.z,rotation:0,elevation:.5,mount:'held',supportId:host.id,zone};scene.objects.push(o);q.held=o.id;},
  // 벽 · 바닥 · 천장 제품 하나 — 카드 그림에서는 벽 대신 세워 둔 판에 건다
  product:()=>{let o=null;if(mount==='wall'){if(panel){const p=q.f(unit[0]>2.6?'display-wall-wide':'display-wall',0,.1);const [cols,rows]=ARRAY[u.family]||[1,1];o=p&&r.mountOn(p,[u.family],{cols,rows,e:u.family==='cinema'?.1:u.family==='controller'?1.3:u.family==='wallac'?1.9:Math.max(.2,1.5-unit[1]*rows/2),dz:.05});screenDepth=.12;}
    else if(anchor.side)o=ARRAY[u.family]?r.tile([u.family],anchor.side,anchor.at,...ARRAY[u.family],{y:1.5}):r.wall([u.family],anchor.side,anchor.at,{y:u.family==='wallac'?2.05:1.5});}
   else{o=r.p([u.family],...at(0,product.size[2]/2+.02),rot);screenDepth=product.size[2];}return o;},
  wall:(x,o={})=>panel?(()=>{const p=q.f('display-wall',0,-.06,0);return p&&r.mountOn(p,[u.family],{e:o.e??1.5,dz:.05});})():anchor.side?r.wall([u.family],anchor.side,anchor.at,o):null,
  back:d=>d+Math.max(0,screenDepth-.12)+Math.max(0,unit[0]-1.4)*.35,
  beside:x=>r.p([u.family],...at(x,product.size[2]/2+.02),rot),
  ceiling:(z=.35)=>{const e=product,o={id:`${room.id}-p${scene.objects.length}-${e.productId}`,assetId:e.id,roomId:room.id,x:room.x+at(0,z)[0],z:room.z+at(0,z)[1],rotation:rot,elevation:Math.max(0,room.height-e.size[1]-.1),mount:'ceiling',zone:'ceiling'};if(!fits(o))return null;scene.objects.push(o);pool[0].left=0;return o;},
  desk:(name,chair,z=0,x=0)=>{const d=r.size(name)[2],c=r.size(chair)[2],desk=q.f(name,x,z+d/2+.02);if(!desk)return null;const s=q.f(chair,x,z+d+.12+c/2,180);if(!s)return null;return {desk,chair:r.face(s,desk,'work')};},
 };
 build(q,u);
 const wanted=r.staging.length;room.staging=r.staging;stageRoom(scene,room,library,assets,{misses});
 const made=scene.objects.slice(before),people=made.reduce((n,o)=>n+(o.people?.length||0),0);
 if(misses.length||!wanted||people<wanted||!made.some(o=>sameProduct(o.assetId,product.id))||!made.every(inside(room,assets))||sound&&!sound()||ctx.crowded&&ctx.crowded()){undo();return null;}
 return made;
}

/** 이미 놓인 같은 제품군을 쓰게 한다 — 서서 쓰는 연출은 그 제품 앞에 사람만 더한다 */
function useExisting(ctx,u){
 const {scene,room,library,assets,sound}=ctx,first=u.cast[0];if(!['front','counter','cook','kiosk','hood'].includes(u.set)||/clicker|drink|phone|tablet/.test(first.pose))return null;
 const used=new Set(scene.objects.flatMap(o=>[...(o.people?.length&&assets[o.assetId]?.productId?[o.id]:[]),...(o.people||[]).flatMap(p=>p.uses||[])]));
 for(const target of scene.objects.filter(o=>o.roomId===room.id&&productFamily(assets[o.assetId])===u.family&&!used.has(o.id)&&o.facing?.activity!=='array')){
  const misses=[],before=scene.objects.length,undo=checkpoint(scene);if(!target.zone)target.zone='use-'+target.id;
  room.staging=u.cast.map(c=>({t:'front',host:target.id,pose:c.pose,role:c.role,zone:target.zone}));
  stageRoom(scene,room,library,assets,{misses});if(!misses.length&&scene.objects.slice(before).every(inside(room,assets))&&(!sound||sound()))return [target];undo();
 }
 return null;
}
/** 장면에 연출을 놓는다. 자리가 없으면 오류를 던진다. sound() 는 다 놓은 방이 온전한지 한 번에 보는 검사다 */
export function addUsage(scene,room,asset,library,assets,fits,sound){
 const u=ROWS.find(u=>'people:use-'+u.id===asset.id);if(!u)throw new Error('사용 연출을 찾지 못했습니다.');
 const ctx={scene,room,library,assets,fits,sound},reuse=useExisting(ctx,u);
 const mark=(objects,anchor)=>{const o=anchor||objects.find(o=>!assets[o.assetId].productId&&o.people?.length)||objects.find(o=>!assets[o.assetId].productId&&!o.supportId)||objects[0];o.usageId=asset.id;return o;};
 if(reuse)return mark(reuse,reuse[0]);
 const near=scene.objects.map(o=>assets[o.assetId]).find(a=>productFamily(a)===u.family),product=near||assets['product:'+asset.usage?.productId]||representative(u.family,library.assets);if(!product)throw new Error(asset.name+': 배치할 제품이 없습니다.');
 const w=room.width,d=room.depth,anchors=[];
 for(let c=.6;c<=w-.6;c+=.3)anchors.push({x:c,z:.02,rot:0,side:'back',at:c});
 for(let c=.6;c<=d-.6;c+=.3)anchors.push({x:.02,z:c,rot:270,side:'left',at:c});
 if(familyMount(product)!=='wall'){for(let c=.6;c<=d-.6;c+=.3)anchors.push({x:w-.02,z:c,rot:90});for(let z=1.4;z<d-1;z+=.5)for(let x=.8;x<w-.6;x+=.5)anchors.push({x,z,rot:0});}
 // 먼저 다른 묶음과 거리를 둔 자리를 찾고, 없으면 들어가는 자리에 놓는다
 const tight=()=>inspectSpacing({...scene,rooms:[room],objects:scene.objects.filter(o=>o.roomId===room.id)},library).length,before=tight();
 for(const crowded of [()=>tight()>before,null]){ctx.crowded=crowded;for(const anchor of anchors){const made=attempt(ctx,u,product,anchor);if(made)return mark(made);}}
 throw new Error(`${room.name}: ${withObject(asset.name)} 놓을 여유 공간이 부족해요.`);
}
/** 카드 그림용 장면 — 빈 바닥 위에 연출 하나 */
export function usageScene(asset,library,{canPlace}={}){
 const u=ROWS.find(u=>'people:use-'+u.id===asset.id),assets=Object.fromEntries(library.assets.map(a=>[a.id,a])),product=assets['product:'+asset.usage.productId];
 const W=8,D=8,room={id:'use',name:asset.name,kind:'lounge',x:0,z:0,width:W,depth:D,height:u.set.startsWith('ceiling')?2.55:3.1,outdoor:true,layoutCompositionVersion:6},scene={version:1,title:asset.name,industry:'OF',style:'modern',width:W,depth:D,height:3.1,rooms:[room],objects:[],camera:{azimuth:/^(view|floor-sofa|projector)/.test(u.set)?64:35,elevation:26,zoom:1}};
 const fits=o=>{const a=assets[o.assetId];return o.elevation+a.size[1]<=room.height+.01&&(!canPlace||canPlace(o,room,scene.objects,assets,false));};
 for(const rot of [0]){const made=attempt({scene,room,library,assets,fits},u,product,{x:W/2,z:1.4,rot},{panel:true});if(made)return scene;}
 return null;
}
export {POSES as USAGE_POSES};
