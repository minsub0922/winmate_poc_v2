// 제품 → 제품군. 제품 id 가 아니라 종류 · 형상 · 이름으로 정한다 — 제품 DB가 갱신돼 모델이 바뀌어도 같은 제품군의
// 배치 규칙(space-compose.js)과 사용 연출(product-usage.js)을 그대로 쓴다.
//   mount: 놓이는 곳 — wall 벽 · ceiling 천장 · floor 바닥 · top 책상 · 카운터 위 · hand 사람이 드는 기기(쓰지 않을 때는 상판)
export const PRODUCT_FAMILIES={
 phone:{name:'스마트폰',group:'모바일',mount:'hand'},
 tablet:{name:'태블릿',group:'모바일',mount:'hand'},
 watch:{name:'워치',group:'모바일',mount:'hand'},
 earbuds:{name:'버즈',group:'모바일',mount:'hand'},
 xr:{name:'XR 헤드셋',group:'모바일',mount:'hand'},
 mobileacc:{name:'모바일 액세서리',group:'모바일',mount:'top'},
 tag:{name:'스마트태그',group:'모바일',mount:'top'},
 laptop:{name:'노트북 · 크롬북',group:'PC · 프린터',mount:'top'},
 monitor:{name:'모니터',group:'PC · 프린터',mount:'top'},
 desktop:{name:'데스크탑',group:'PC · 프린터',mount:'top'},
 allinone:{name:'올인원 PC',group:'PC · 프린터',mount:'top'},
 movingscreen:{name:'무빙스타일',group:'디스플레이',mount:'floor'},
 printer:{name:'프린터 · 복합기',group:'PC · 프린터',mount:'floor'},
 consumable:{name:'출력 소모품',group:'PC · 프린터',mount:'top'},
 storage:{name:'메모리 · 스토리지',group:'PC · 프린터',mount:'top'},
 tv:{name:'TV · 호텔TV',group:'디스플레이',mount:'wall'},
 signage:{name:'사이니지',group:'디스플레이',mount:'wall'},
 board:{name:'전자칠판',group:'디스플레이',mount:'wall'},
 videowall:{name:'비디오월',group:'디스플레이',mount:'wall'},
 led:{name:'실내 LED',group:'디스플레이',mount:'wall'},
 ledwall:{name:'대형 LED (The Wall)',group:'디스플레이',mount:'wall'},
 cinema:{name:'시네마 LED',group:'디스플레이',mount:'wall'},
 outsign:{name:'실외용 사이니지',group:'디스플레이',mount:'wall'},
 outled:{name:'실외 LED',group:'디스플레이',mount:'wall'},
 winsign:{name:'창문형 사이니지',group:'디스플레이',mount:'wall'},
 epaper:{name:'E-Paper',group:'디스플레이',mount:'wall'},
 spatial:{name:'스페이셜 사이니지',group:'디스플레이',mount:'floor'},
 kiosk:{name:'키오스크',group:'디스플레이',mount:'top'},
 projector:{name:'프로젝터',group:'디스플레이',mount:'top'},
 fridge:{name:'냉장고',group:'주방가전',mount:'floor'},
 minifridge:{name:'소형 냉장고',group:'주방가전',mount:'floor'},
 dishwasher:{name:'식기세척기',group:'주방가전',mount:'floor'},
 induction:{name:'인덕션',group:'주방가전',mount:'top'},
 oven:{name:'오븐',group:'주방가전',mount:'top'},
 microwave:{name:'전자레인지',group:'주방가전',mount:'top'},
 water:{name:'정수기',group:'주방가전',mount:'top'},
 hood:{name:'후드',group:'주방가전',mount:'wall'},
 washer:{name:'세탁기 · 건조기',group:'생활가전',mount:'floor'},
 airdresser:{name:'에어드레서',group:'생활가전',mount:'floor'},
 vacuum:{name:'청소기',group:'생활가전',mount:'hand'},
 robotvacuum:{name:'로봇청소기',group:'생활가전',mount:'floor'},
 purifier:{name:'공기청정기',group:'공조',mount:'floor'},
 floorac:{name:'스탠드 에어컨',group:'공조',mount:'floor'},
 wallac:{name:'벽걸이 에어컨',group:'공조',mount:'wall'},
 cassette:{name:'시스템에어컨 실내기',group:'공조',mount:'ceiling'},
 ventilation:{name:'환기 시스템',group:'공조',mount:'ceiling'},
 outdoor:{name:'실외기 · 열원',group:'공조',mount:'floor'},
 controller:{name:'공조 제어기 · 센서',group:'공조',mount:'wall'},
 remote:{name:'리모컨',group:'공조',mount:'top'},
 light:{name:'LED 조명',group:'공조',mount:'ceiling'},
 desklight:{name:'데스크 램프',group:'공조',mount:'top'},
 speaker:{name:'스피커',group:'오디오',mount:'floor'},
 smallspeaker:{name:'사운드바 · 휴대 스피커',group:'오디오',mount:'top'},
 headphone:{name:'헤드폰',group:'오디오',mount:'hand'},
 microphone:{name:'마이크',group:'오디오',mount:'hand'},
 mixer:{name:'믹서',group:'오디오',mount:'top'},
 amplifier:{name:'앰프',group:'오디오',mount:'top'},
 turntable:{name:'턴테이블',group:'오디오',mount:'top'},
 part:{name:'설치 부속',group:'공조',mount:'floor'},
};
const cache=new WeakMap();
export function productFamily(asset){
 if(!asset?.productId)return null;
 if(!cache.has(asset))cache.set(asset,resolve(asset));
 return cache.get(asset);
}
function resolve(a){
 const kind=a.kind,recipe=a.recipeFamily||a.recipe||'',text=[a.name,a.category].join(' ');
 if(kind==='display'){
  // 여러 장을 이어 붙이는 제품군(videowall · led · outled)은 타일형 제품이다 — 지금 판의 자산은 판정(a.tile — app/data/spatial/tile-displays.json)으로 정한다.
  //   그 아래의 이름 규칙(옥외 LED · 비디오월 · LED)은 판정이 실리기 전의 판(versions/<판>.json)으로 그리는 저장본을 위한 것이다: 그 판의 낱장 자산은
  //   이 이름으로 제품군이 정해졌고, 장면도 그렇게 놓였다(바꾸면 예전 저장본의 화면 내용 · 사람 연출 명령이 달라진다).
  //   지금 판에서 이름 규칙으로 이 세 제품군에 드는 타일 아닌 제품이 생기면 app/tests/spatial-tile-displays.mjs 가 막는다
  if(a.tile)return a.tile.kind;
  if(/전자칠판|Flip/i.test(text))return 'board';
  if(/시네마|Onyx/i.test(text))return 'cinema';
  if(/옥외|실외/.test(text))return /LED/i.test(text)?'outled':'outsign';
  if(/윈도|창문/.test(text))return 'winsign';
  if(/이페이퍼|e[- ]?paper/i.test(text))return 'epaper';
  if(/스페이셜/.test(text))return 'spatial';
  if(/비디오월/.test(text))return 'videowall';
  // Mini LED TV 의 LED 는 백라이트다 — 완성된 TV 한 대(예전에는 이름 때문에 led 여서 설계가 TV 를 이어 붙일 수 있었다)
  if(/The Wall|\bLED\b/i.test(text)&&!/QLED|OLED|비즈니스TV|Mini ?LED/i.test(text)||/LED 사이니지/.test(text))return a.size[0]>2.2?'ledwall':'led';
  if(/TV|QLED|OLED|HD \(|MICRO RGB/i.test(text))return 'tv';
  return 'signage';
 }
 if(kind==='monitor')return a.placementSurface==='floor'?'movingscreen':'monitor';
 if(kind==='desktop')return /allinone/i.test(recipe)?'allinone':'desktop';
 if(kind==='fridge')return a.size[1]<1.05?'minifridge':'fridge';
 if(kind==='oven')return /전자레인지/.test(text)?'microwave':'oven';
 if(kind==='cassette'||kind==='cassette360')return /duct/i.test(recipe)||/환기|전열교환/.test(text)?'ventilation':'cassette';
 if(kind==='purifier')return a.size[1]<.25?'ventilation':'purifier'; // 천장에 넣는 시스템 제습기
 if(kind==='light')return /deskLight/i.test(recipe)?'desklight':'light';
 if(kind==='speaker')return /ceilingSpeaker/i.test(recipe)?'light':/soundbar|portable|framed/i.test(recipe)?'smallspeaker':'speaker';
 if(kind==='sensor')return /smarttag/i.test(recipe)?'tag':/remote/i.test(recipe)?'remote':/워치/.test(text)?'watch':'controller';
 if(kind==='accessory')return /모바일|키보드/.test(text)?'mobileacc':/SSD|메모리/.test(text)?'storage':Math.max(...a.size)>.4?'part':'mobileacc';
 if(kind==='headset')return 'xr';
 return PRODUCT_FAMILIES[kind]?kind:'part';
}
export const familyName=family=>PRODUCT_FAMILIES[family]?.name||'제품';
export const familyMount=asset=>asset.placementSurface==='floor'?'floor':asset.placementSurface==='surface'?'top':PRODUCT_FAMILIES[productFamily(asset)]?.mount||'floor';
