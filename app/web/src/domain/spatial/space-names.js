// 공간 이름 → 공간 성격. 이름만 있는 공간(요구사항에서 읽은 공간 · 스튜디오에 직접 쓴 이름)도 템플릿의 같은 공간과 같은 모습이 되게 한다.
//   "객실"이면 침대가 있는 객실, "진료실"이면 의사와 환자가 마주 앉은 진료실이다 — 용도(kind)만 보면 침실 · 병실로 뭉뚱그려진다.
//   규칙은 위에서부터 먼저 맞는 것 하나다. 좁은 이름을 앞에, 라운지 · 로비처럼 넓은 이름을 뒤에 둔다.
//   업종이 있으면 그 업종에서만 맞는다(같은 "카운터"도 카페와 매장이 다르다). 맞는 것이 없으면 용도로 정한다(space-characters.js).
const R=(character,name,industries)=>({character,name,industries:industries?.split(' ')});
export const NAME_RULES=[
 // 임원 · 개인 방
 R('ceo-office',/대표실|대표이사|사장실|회장실|이사장실|총장실|원장실|(시장|군수|구청장|청장|도지사)실|CEO/i),R('exec-office',/임원실|이사실|전무실|상무실|본부장실|학장실/),R('director-office',/실장실|팀장실|부장실|센터장실|소장실|국장실|지점장실|교장실|과장실/),
 // 자는 곳 · 집
 R('suite-lounge',/객실.*거실|스위트 ?룸|스위트·|스위트 라운지/),R('home-kitchen',/객실.*(주방|키친)/),R('hotel-room',/객실|게스트 ?(룸|하우스)/),R('hotel-room',/침실|스위트|디럭스|스탠[다더]드|슈페리어|프리미어|트윈|더블|온돌/,'HT'),
 R('dorm',/^(?!.*식당).*(기숙사|사생실)/),R('barracks',/생활관|내무반|막사|병영 ?(생활|침실)/),R('studio-apt',/원룸|스튜디오 ?타입/),R('studio-apt',/^스튜디오$/,'RS'),
 R('dress-bedroom',/(침실|안방).*드레스|드레스.*(침실|안방)|^안방$/),R('home-bedroom',/침실|안방|자녀방|아이방/),
 R('home-entry',/현관/,'RS ID'),R('elevator-hall',/엘리베이터|승강기 ?(홀|로비)|공동 ?현관|택배|우편/),R('care-dining',/식당.*(거실|휴게|프로그램)|프로그램.*식당/),
 R('home-living',/거실|리빙|홈 ?시네마|홈 ?씨어터|노래방|파티 ?룸/),R('home-study',/가정 ?학습|서재|홈 ?오피스|재택/),
 R('coin-laundry',/코인 ?(세탁|빨래|런드리|워시)|빨래방|투숙객.*세탁|(공용|무인|셀프).*세탁|세탁 ?[·,] ?건조/),R('home-laundry',/다용도실|세탁.*드레스|^세탁 공간/),R('home-laundry',/세탁|드레스룸/,'RS ID'),
 R('dining-kitchen',/다이닝.*(키친|주방)|(키친|주방).*다이닝/),R('home-kitchen',/주방|키친|부엌/,'RS ID'),
 // 먹고 마시는 곳
 R('kids-zone',/키즈|놀이|어린이|유아/), R('mess-gym',/체력 ?단련.*식당/),R('fellowship',/친교/),R('commercial-kitchen',/급식 ?주방|테스트 ?키친|BOH|조리실|조리장|센트럴 ?키친/i),
 R('canteen',/구내 ?식당|급식|(학생|직원|사원|사내|병영|교직원) ?식당/),R('bakery-kitchen',/베이킹|제조실|제빵|제과|반죽/),R('food-hall',/식품관|델리/),R('food-court',/푸드 ?(코트|홀)|F&B ?존/i),
 R('private-dining',/프라이빗 ?(룸|다이닝)|별실|^룸$|개별 ?룸/,'FB HT'),R('breakfast-buffet',/조식|뷔페/),R('pub-bar',/펍|주점|(와인|루프탑|칵테일|스카이|라운지) ?바( |$|·)|[·&] ?바$|^바$/),
 R('care-dining',/식당/,'RS MD'),R('concession',/매점|콘코스|컨코스|스낵 ?바/,'VN TP SF'),R('pantry',/탕비|팬트리|캔틴/),R('snack-zone',/스낵|간식|매점/),
 R('study-room',/스터디 ?카페/),R('cafe-terrace',/테라스|야외 ?좌석|매장 외부/,'FB HT'),R('bakery-display',/쇼윈도|쇼케이스/,'FB'),R('kiosk-zone',/무인 ?(운영|주문|결제|체크인|발권|접수|민원)|키오스크|셀프 ?(체크인|발권|주문)|출입.*결제|매표.*발권/),
 R('cafe-counter',/주문|메뉴 ?보드|픽업|카운터|계산대|카페 ?바/,'FB'),R('restaurant',/레스토랑|홀 ?테이블|^홀$|(매장|메인) ?홀|식당|고깃집|구이/,'FB HT VN TP'),R('cold-storage',/냉장|냉동|워크인|식자재/,'FB HT'),
 R('canteen',/식당/),R('cafe-hall',/^(?!.*라운지).*(카페|커피)|객석.*식음|좌석 ?홀/),R('commercial-kitchen',/주방|키친/),
 // 의료 · 돌봄
 R('operating-room',/수술/),R('rehab-room',/재활|물리 ?치료|작업 ?치료/),R('nursing-station',/간호|너스|(케어|요양) ?스테이션/),R('clinic-wait',/대기/,'MD'),
 R('care-room',/생활실|요양실|요양 ?병실/),R('ward-room',/병실|병동|입원|회복실|중환자/),R('treatment-room',/처치|주사실|수액|케어 ?룸/),R('clinic',/진료|진찰|문진|상담|검진|영상|내시경|채혈|(내|외|안|치|피부|정신|소아|산부인|비뇨|이비인후)과/,'MD'),R('clinic',/보건실|의무실/),
 R('hospital-front',/원무|접수|외래|수납|로비|안내/,'MD'),R('medical-office',/의국|당직실|의사실/),R('lab',/약국|약제|조제/,'MD'),R('hair-salon',/헤어|미용실|네일|시술/,'SV'),R('salon-front',/리셉션/,'SV'),
 // 사는 곳의 공용 공간 · 시니어
 R('community-hall',/커뮤니티 ?홀|경로당|노인정/),R('community-lounge',/커뮤니티/),R('senior-room',/(시니어|어르신|요양).*(세대|방)/),
 // 설비 — "기계실·FMS 관제"는 관제실이 아니라 기계실이다
 R('rooftop-plant',/옥상|실외기|천장/),R('plant-room',/^(기계실|전기실|보일러실)/),
 // 감시 · 운영
 R('sub-control',/부조정|주조정|부조실/),R('command-room',/상황실|지휘/),R('dealing-room',/딜링|트레이딩/),R('plant-control',/방재|MES|중앙 ?(통제|감시)|경비실|보안실/),R('work-yard',/(현장|야외) ?(운영|유지|작업|점검)|^유지 ?보수|공사|재난|매장 밖/),
 R('control-room',/관제|통제실|컨트롤 ?룸|모니터링 ?(룸|실|센터)|운영실|운영 ?(데스크|센터)|NOC|SOC|관리자 ?공간|기록실|본사 ?(운영|· ?유지)|운영 ?·/i),
 R('info-desk',/고객 ?(센터|서비스|만족)/,'RT TP VN HT'),R('call-center',/콜 ?센터|컨택 ?센터|(상담|고객) ?센터/),R('press-room',/기자실|미디어 ?센터|프레스/),R('live-studio',/라이브 ?(스튜디오|커머스|방송|존|룸)|문화 ?센터|쇼핑 ?방송/),R('broadcast-room',/방송실|음향실|AV ?실/i),
 R('locker-room',/선수/),R('dressing-room',/분장|의상실/),R('dressing-room',/출연자|대기실/,'MB VN'),R('studio-onair',/On-?Air|온에어|(방송|촬영|뉴스|녹화) ?스튜디오|^스튜디오/i),
 // 배우는 곳
 R('gym-hall',/체육관|실내 ?운동장|농구/),R('auditorium',/강당|오디토리움|타운홀|대강의장|컨퍼런스 ?홀|콘퍼런스 ?홀/),R('computer-lab',/컴퓨터 ?실|PC ?실|코딩/i),R('computer-lab',/전산실|고사장/,'ED'),
 R('digital-class',/(미래|스마트|디지털) ?교실|모둠/),R('teachers-room',/교무실|교사실|교수실|강사실|교직원실/),R('library',/도서관|도서실|서고|자료실/),R('academy-front',/상담|로비|안내/,'ED'),
 R('lab',/실험실|연구실|검사실|검사 ?·|분석실|시험실|R&D/i),R('school-route',/등하교|통학|스쿨 ?존/),R('k12-class',/^교실$|학급|^학교|초등|중학|고등/),R('classroom',/강의실|교실/),
 R('study-lounge',/(스터디|학생) ?라운지/),R('training-room',/교육장|교육관|교육 ?센터|교육실|세미나|연수|워크숍|트레이닝 ?룸/),R('study-room',/스터디|독서실|자습|열람|학습실/),
 // 일하는 곳
 R('banquet',/연회|컨벤션|예식|웨딩|볼룸/), R('boardroom',/대회의실|이사회|임원 ?회의/),R('briefing-room',/브리핑|교대실/),R('meeting-room',/회의|미팅|협업|화상|(컨퍼런스|콘퍼런스) ?룸/),R('private-office',/(프라이빗|1인|독립) ?오피스/),R('focus-room',/1인|집중|포커스|폰 ?부스/),
 R('print-corner',/출력|복사|프린트/),R('admin-office',/행정|관리 ?사무소|지점 ?사무|총무|서무|사무처/),R('owner-office',/점주|역무실|점장|매니저|관리 공간|^사무$/),
 R('open-office',/업무|오픈 ?오피스|워크 ?스테이션|사무 ?공간|업무층/),R('back-office',/백 ?오피스|사무/),
 R('vip-lounge',/(고객|VIP|멤버십) ?라운지/i),
 // 금융
 R('atm-zone',/ATM|무인 ?점포|365|자동화 ?코너/i),R('pb-lounge',/PB|VIP|자산 ?관리/i,'FN'),R('bank-wait',/대기/,'FN'),R('bank-teller',/창구/,'FN'),R('bank-hall',/영업점|객장|로비|입구/,'FN'),
 // 파는 곳 · 보여 주는 곳
 R('self-checkout',/무인 ?(매장|점포|편의점|상점)/,'RT SV FB'),R('exhibition',/쇼룸|홍보관/,'OF MF PB AD'), R('fitting-room',/피팅/),R('garment-care',/겉옷|외투|의류 ?보관|코트 ?룸|수선/),R('fresh-market',/신선|청과|정육|수산|냉장.*(진열|쇼케이스)/),R('telco-counter',/개통|상담/,'OE'),R('telco-store',/매장|체험|제휴|쇼룸/,'OE'),
 R('design-consult',/상담/,'ID'),R('model-house',/모델 ?하우스|견본 ?주택|분양|홍보관/),R('appliance-zone',/가전/),R('souvenir-shop',/기념품|굿즈|(뮤지엄|아트) ?숍/),R('self-checkout',/계산대|셀프 ?계산/),
 R('mart-aisle',/진열 ?통로|엔드캡|프로모션|행사 ?(장|매대)|매대/),R('mart-aisle',/매장 ?홀/,'RT'),R('fashion-store',/쇼윈도/,'RT'),R('store-counter',/카운터|결제/,'RT'),R('consult-room',/상담/),
 // 노는 곳 · 보는 곳
 R('art-storage',/수장고/),R('info-desk',/도슨트|안내 ?데스크|길 ?찾기|안내소|인포|정문|로비.*안내|안내.*로비/),R('plaza',/^(건물|빌딩)? ?외벽/),R('stadium-board',/전광판|빅보드|리본보드|스코어보드/),R('stadium-stand',/관중석|관람석/),R('skybox',/스카이 ?박스|VIP석|프리미엄관/),
 R('cinema',/상영관|영화관|시네마/),R('gate-plaza',/게이트|입장구/),R('ticket-lobby',/매표|티켓/),R('outdoor-stage',/야외 ?(공연|무대)|광장 ?무대/),R('worship',/예배|법당|성당|본당|기도실/),
 R('ride-queue',/대기열|대기 ?동선|프리쇼|어트랙션/),R('immersive-room',/몰입|이머시브|체험관|미디어 ?아트/),R('exhibition',/전시|갤러리|박물관|미술관/),
 R('golf-play',/타석|스크린 ?골프|플레이 ?룸/),R('golf-front',/카운터/,'SV'),R('sports-field',/경기장|골프장|운동장|축구장|야구장|테니스장|풋살장|족구장/),R('park',/공원|탐방로|산책|캠핑/),
 R('spa-fitness',/피트니스.*스파|스파.*피트니스/),R('locker-gym',/(라커|락커).*(체력|단련|운동)|체력 ?단련/),R('locker-room',/라커|락커|탈의|파우더|샤워/),R('gx-studio',/GX|웨이트|운동 ?공간|헬스|필라테스|요가|스피닝/i),R('spa-fitness',/스파( |$|·)|피트니스|사우나/),R('gym-front',/리셉션|안내|입구|라운지/,'SF'),
 R('pc-cafe',/PC ?(방|좌석)|게임 ?존|e스포츠/i),R('laundromat-wait',/대기/,'SV'),
 // 만드는 곳 · 쌓는 곳 · 설비
 R('linen-room',/리넨|린넨|하우스키핑|수건|세탁실/),R('coin-laundry',/세탁/),R('telecom-room',/통신|국사|서버|MDF|IDC|데이터 ?센터|전산|장비실|네트워크/i),
 R('plant-room',/기계실|전기실|보일러|난방|급탕|펌프|공조|설비|열원/),R('assembly-line',/생산|조립|제조|공정/),R('cleanroom',/클린 ?룸|항온 ?항습|무균/),R('cold-warehouse',/저온|냉장|냉동|콜드/),
 R('logistics-yard',/야드|배송 ?차량|물류 ?차량/),R('shipping-dock',/창고|출하|입하|상하차|도크|피킹|물류|적재|자재/),
 // 길 · 광장 · 교통
 R('office-lobby',/^로비/,'OF MF PB AD'), R('civil-service',/민원/),R('airport-arrival',/입국|공항|수하물/),R('subway-passage',/환승|지하철|지하 ?통로/),R('transit-hall',/대합실|승강장|터미널|플랫폼|실내 ?미디어|역사\(/),R('bus-stop',/정류장|정류소|스트리트 ?퍼니처/),
 R('atrium',/아트리움|중앙 ?광장|메인 ?체험존/),R('plaza',/외벽|파사드|랜드마크|빌보드|미디어 ?폴|거리|광장|옥외|창문|외관/),R('work-yard',/현장|야외 ?작업/),
 // 넓은 이름
 R('vip-lounge',/VIP|귀빈|멤버십|고객 ?라운지/i),R('hotel-front',/프런트|프론트|체크인|로비|리셉션/,'HT'),R('fashion-store',/매장|VMD|쇼룸|패션|의류/,'RT ID'),R('office-lobby',/로비|리셉션|안내|프런트|프론트/),R('office-lounge',/라운지|휴게/),
];
const found=new Map();
/** 이름으로 정한 성격 — 맞는 규칙이 없으면 null */
export function namedCharacter(name,industry){
 const text=String(name||'').trim();if(!text)return null;const key=industry+'|'+text;
 if(!found.has(key))found.set(key,NAME_RULES.find(r=>(!r.industries||r.industries.includes(industry))&&r.name.test(text))?.character||null);
 return found.get(key);
}
