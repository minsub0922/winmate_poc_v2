// 크로스 버티컬(CV) — 요구사항 하나가 서로 다른 업종의 시설 여러 곳을 한꺼번에 다루는 제안(복합단지: 백화점 · 병원 · 호텔 …).
// 사용자 지시 2026-12-08:
//   "요구사항을 기반으로 추출되는 업종이 하나 이상인 경우야. 이는 매우 보수적으로 접근해야해. 비슷한거 여러개는 안돼.
//    복합단지 라던지 백화점,병원,호텔 이런 업종이 한번에 있는 경우야. 이에 대해서는 먼저 기본 제안만 제공할건데, admin 에 제품 제안(CV) 파트를 새로 만들어.
//    … 먼저 버티컬 조감도 — 버티컬 관련 건물 여러개를 하나의 조감도로 … 우측에는 버티컬 별 공간 리스트업.
//    그리고 공간별 제안이 아닌 버티컬별 제안 — 각 건물 조감도를 하나씩 따고 이 내부가 비치게(층마다 공간조감도) 왼쪽에, 우측에 공간별 제품과 공간별 key message 만."
// 이 파일은 규칙만 둔다(화면 · 모델 호출 없음 — node 테스트 · 스크립트 · 관리자 화면이 그대로 부른다):
//   · 조합 키: 버티컬 id 를 '-' 로 이은 글('rt_mall-ht_large-md_tertiary', 첫 id 가 대표 버티컬) — 버티컬 id 에는 '-' 가 없다
//   · 보수적 판정(verifyCross): 모델이 고른 후보를 코드가 다시 거른다 — 원문에 그대로 있는 근거 · 그 업종의 시설 이름 · 부속 시설 제외 · 비슷한 업종은 하나로
//   · 장 나누기(crossSheets): 버티컬마다 한 장(공간 6곳까지) — 넘으면 층 묶음 둘로 나눠 두 장
// 실제 그림 · 층 묶음 표: vertical_cv.json (app/scripts/vertical_cross/render.mjs)

/** 한 제안에 싣는 버티컬 수 · 버티컬별 제안 한 장의 공간 줄 수 · 줄마다 제품 칸 수 */
export const CROSS = { min: 2, max: 4, rows: 6, tiles: 4 };
export const CROSS_SEP = '-';
/** 버티컬 id 목록 → 조합 키(대표 버티컬이 첫째) */
export const crossKey = (vids) => [...new Set((vids || []).filter(Boolean))].slice(0, CROSS.max).join(CROSS_SEP);
/** 조합 키 → 버티컬 id 목록 · 조합 키가 아니면(버티컬 하나) null */
export function parseCross(key) {
  const s = String(key || '');
  if (!s.includes(CROSS_SEP)) return null;
  const ids = [...new Set(s.split(CROSS_SEP).filter(Boolean))];
  return ids.length >= CROSS.min ? ids.slice(0, CROSS.max) : null;
}
/** 조합 키 또는 버티컬 id → 대표 버티컬 id */
export const leadVertical = (key) => { const ids = parseCross(key); return ids ? ids[0] : String(key || '') || null; };

/* ---------------- 비슷한 업종 묶음 ----------------
   서로 다른 묶음의 시설이 함께 있을 때만 크로스 버티컬이다("비슷한거 여러개는 안돼" — 중소 병원과 종합병원 · 카페와 레스토랑 · 마트와 편의점은 한 업종으로 본다).
   묶음은 관리자 시장 분석(MI)의 업종 묶음(admin/web/src/ua-sectors.js MI_CLUSTERS — "업종은 크게크게 클러스터링")을 따르되,
   외식 · 카페는 매장 묶음에 넣는다(상가 한 곳에 카페 · 편의점 · 미용실이 있는 것은 크로스 버티컬이 아니다).
   words: 그 묶음의 시설을 가리키는 낱말 — 근거 구절에 이 가운데 하나가 있어야 한다('매장 · 로비 · 현장'처럼 어느 시설에나 있는 말은 넣지 않는다) */
export const CROSS_CLUSTERS = [
  { id: 'ST', name: '매장 · 상업시설', groups: ['FB', 'RT', 'SV', 'OE'],
    words: ['백화점', '쇼핑몰', '복합몰', '복합쇼핑', '쇼핑센터', '아울렛', '아웃렛', '면세점', '대형마트', '마트', '판매시설', '상업시설', '리테일', '플래그십', '스트리트몰', '상가'] },
  { id: 'HT', name: '호텔 · 숙박', groups: ['HT'], words: ['호텔', '리조트', '숙박시설', '숙박', '콘도', '풀빌라', '생활형숙박', '레지던스 호텔'] },
  { id: 'CU', name: '문화 · 여가 · 집회 시설', groups: ['TP', 'VN', 'SF', 'RG'],
    words: ['테마파크', '워터파크', '박물관', '미술관', '전시관', '전시장', '갤러리', '경기장', '아레나', '스타디움', '공연장', '콘서트홀', '영화관', '극장', '멀티플렉스', '스포츠센터', '피트니스센터', '체육관', '교회', '성당', '사찰', '종교시설', '문화시설', '컨벤션센터'] },
  { id: 'OF', name: '오피스', groups: ['OF'], words: ['오피스', '사옥', '업무시설', '업무동', '본사', '사무동', '공유오피스', '지식산업센터', '오피스 타워', '업무 타워'] },
  { id: 'RS', name: '주거', groups: ['RS', 'ID'], words: ['아파트', '주거시설', '주거동', '주거 단지', '주거단지', '오피스텔', '주택', '실버타운', '시니어 레지던스', '도시형생활주택', '주상복합'] },
  { id: 'ED', name: '학교 · 교육', groups: ['ED'], words: ['학교', '대학', '캠퍼스', '학원', '교육시설', '유치원', '초등', '중학', '고등', '교육센터', '연수원'] },
  { id: 'PB', name: '공공 · 교통 · 국방', groups: ['PB', 'MI'], words: ['청사', '공공기관', '관공서', '시청', '구청', '군청', '도청', '주민센터', '공항', '터미널', '역사', '철도', '지하철', '환승센터', '군부대', '부대', '병영'] },
  { id: 'MD', name: '병의원', groups: ['MD'], words: ['병원', '의원', '클리닉', '메디컬', '의료시설', '의료원', '요양원', '검진센터', '의료센터'] },
  { id: 'MF', name: '제조 · 물류', groups: ['MF'], words: ['공장', '물류센터', '물류창고', '창고', '생산시설', '제조시설', '플랜트', '콜드체인'] },
  { id: 'FN', name: '금융', groups: ['FN'], words: ['은행', '영업점', '금융센터', '증권사', '보험사', '트레이딩룸', '금융 본점', '콜센터'] },
  { id: 'MA', name: '미디어 · 광고', groups: ['AD', 'MB'], words: ['방송국', '방송센터', '스튜디오', '미디어센터', '옥외광고', '전광판'] },
];
const CLUSTER_OF = Object.fromEntries(CROSS_CLUSTERS.flatMap((c) => c.groups.map((g) => [g, c])));
/** 업종 묶음 코드(FB · RT …) → 비슷한 업종 묶음 */
export const crossCluster = (group) => CLUSTER_OF[group] || null;

const squash = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
// 부속 시설 — '병원 내 편의점' · '호텔 안의 피트니스센터' · '사옥 구내 식당'처럼 다른 시설에 딸린 곳은 따로 세지 않는다
const ANNEX = /(내|안|안의|내의|내부|내부의|구내|부속|부대|지하|층)\s*$/;
const ALL_WORDS = [...new Set(CROSS_CLUSTERS.flatMap((c) => c.words))].sort((a, b) => b.length - a.length);
/** 원문에서 그 자리 앞 14자 안에 다른 시설 이름이 있고 '내 · 안 · 부속 …'으로 이어지면 부속 시설 */
function annexAt(text, at) {
  const before = text.slice(Math.max(0, at - 14), at);
  return ANNEX.test(before) && ALL_WORDS.some((w) => before.includes(w));
}
/** 원문에 있는 시설 낱말로 본 묶음 — [{ cluster, word, at }] (묶음마다 처음 나온 자리 하나 · 부속 시설은 뺀다) */
export function crossHints(text) {
  const src = squash(text); const out = [];
  for (const c of CROSS_CLUSTERS) {
    let best = null;
    for (const w of c.words) {
      for (let at = src.indexOf(w); at >= 0; at = src.indexOf(w, at + 1)) {
        if (annexAt(src, at)) continue;
        if (!best || at < best.at) best = { cluster: c.id, word: w, at };
        break;
      }
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => a.at - b.at);
}
/** 모델에게 물어볼 만한가 — 원문에 서로 다른 묶음의 시설 이름이 둘 이상 있을 때만(없으면 모델을 부르지 않고 버티컬 하나로 간다) */
export const mayBeCross = (text) => crossHints(text).length >= CROSS.min;

/**
 * 보수적 판정 — 모델이 낸 후보 [{ vertical, evidence }] 를 코드가 다시 거른다. → 버티컬 id 목록(둘 이상) 또는 [] (크로스 버티컬이 아니다)
 *   · vertical: 업종 목록에 있는 id (verticals: [{ id, g }])
 *   · evidence: 요구사항 원문에 글자 그대로 있는 구절(공백만 고르게) — 없으면 버린다
 *   · 그 구절에 그 업종 묶음의 시설 이름이 있어야 한다 · 다른 시설에 딸린 곳(부속)이면 버린다
 *   · 비슷한 업종 묶음마다 하나(먼저 나온 것) · 같은 구절을 두 업종의 근거로 쓰지 못한다
 *   · 남은 것이 둘보다 적으면 크로스 버티컬이 아니다 · 넷까지만
 */
export function verifyCross(candidates, text, verticals) {
  const src = squash(text); const byId = Object.fromEntries((verticals || []).map((v) => [v.id, v]));
  const picked = []; const clusters = new Set(); const quotes = new Set();
  for (const c of Array.isArray(candidates) ? candidates : []) {
    const v = c && byId[c.vertical]; const cl = v && crossCluster(v.g);
    const quote = squash(c && c.evidence);
    if (!v || !cl || quote.length < 2 || clusters.has(cl.id) || quotes.has(quote)) continue;
    const at = src.indexOf(quote);
    if (at < 0) continue;
    const word = cl.words.find((w) => quote.includes(w));
    if (!word || annexAt(src, at + quote.indexOf(word))) continue;
    clusters.add(cl.id); quotes.add(quote); picked.push(v.id);
    if (picked.length >= CROSS.max) break;
  }
  return picked.length >= CROSS.min ? picked : [];
}

/* ---------------- 표본 조합 ----------------
   조립 견본 · 관리자 미리보기에 쓰는 조합(버티컬 2 · 3 · 4곳). 첫 버티컬이 대표 — 나머지 파트(개요 · 가치 제안 · 솔루션 …)는 대표 버티컬의 장을 쓴다 */
export const CROSS_SAMPLES = [
  { id: 'complex', name: '복합단지', verticals: ['rt_mall', 'ht_large', 'md_tertiary'] },      // 백화점 · 호텔 · 병원 — 사용자가 든 예
  { id: 'tower', name: '복합 빌딩', verticals: ['of_hq', 'ht_mid'] },
  { id: 'town', name: '복합 개발 지구', verticals: ['rs_apt', 'rt_hyper', 'ed_k12', 'md_hospital'] },
];
/** 버티컬 하나로 CV 구성을 조립할 때(관리자의 업종 드롭다운 · 구성 × 업종을 도는 검사) 붙이는 짝 — 그 버티컬 + 묶음이 다른 대표 버티컬 둘 */
const COMPANIONS = ['rt_mall', 'ht_large', 'md_tertiary', 'of_hq'];
export function crossWith(vid, groupOf) {
  const own = crossCluster(groupOf(vid));
  const rest = COMPANIONS.filter((c) => c !== vid && (!own || crossCluster(groupOf(c)) !== own));
  return [vid, ...rest.slice(0, 2)];
}

/* ---------------- 장 나누기 ----------------
   버티컬 조감도: 버티컬 수(2–4)에 맞는 장 한 장.
   버티컬별 제안: 그 버티컬의 층별 투시도마다 한 장 — 그림에 그려진 공간은 모두 그 장에 소개한다(사용자 지시 2026-12-08 3차 "버티컬별 제안에 투명하게
     표시된 공간은 뭐지? 모든 공간에는 제품배치가 있고 그래서 우측에 다 소개가 되어야해. 누락된게 많아"). 장 = vertical_cv.json v[vid].sheets
     (render.mjs: 층에 그려진 공간이 6곳 이하면 건물 전체 한 장, 넘으면 층 묶음마다 그 층만 그린 한 장 — 묶음의 공간 = 그 층들에 그려진 공간 전부).
     장의 구성은 그 그림의 모양을 따른다(2차 지시 "공간 조감도의 형태에 따라도 레이아웃 구성이 좀 바뀌게 … 거의 정사각형 형태지만 가로로 3개가 배치돼서
     긴 경우도 있어. 이런걸 구분하도록해"): 모양 = 그 장 그림의 가로 : 세로
       T 세로형(< 0.9, 3층) — 왼쪽 세로로 긴 그림 · 오른쪽 공간 카드
       S 정사각형(그 사이, 2층) — 왼쪽 넓은 그림 · 오른쪽 공간 카드
       W 가로형(≥ 1.7, 한 층) — 위에 그림 띠 · 아래에 공간 카드가 나란히(공간 5곳까지)
     장: build/toc/layouts.py cv_prop(모양, 공간 수) → L_TOC_CVPROP_<T|S|W><공간 수> — 문턱 · 조합은 그쪽과 같다(44곳의 장에 실제로 나오는 조합만) */
export const cvBirdId = (n) => 'L_TOC_CVBIRD_' + Math.max(CROSS.min, Math.min(CROSS.max, n));
export const CV_SHAPE = { tall: 0.9, wide: 1.7, names: { T: '세로형', S: '정사각형', W: '가로형' } };
export const CV_PROP_SET = { T: [4, 5], S: [3, 4, 5, 6], W: [2, 3, 4, 5] };
/** 한 장 그림의 모양 — size: { w, h }(vertical_cv.json sheets[] · cut), k: 그 장의 공간 수 */
export function cvShape(size, k) {
  const ar = size && size.w > 0 && size.h > 0 ? size.w / size.h : 1;
  if (ar >= CV_SHAPE.wide && CV_PROP_SET.W.includes(k)) return 'W';
  return ar < CV_SHAPE.tall ? 'T' : 'S';
}
/** 그 모양 × 공간 수의 장 — 없는 조합(버티컬 자료가 바뀌어 새로 생긴 장)은 같은 공간 수의 다른 구성, 그것도 없으면 가장 가까운 공간 수 */
export function cvPropId(k, shape = 'S') {
  const n = Math.max(1, Math.min(CROSS.rows, k));
  const order = [shape, 'S', 'T', 'W'];
  for (const sh of order) if ((CV_PROP_SET[sh] || []).includes(n)) return `L_TOC_CVPROP_${sh}${n}`;
  const all = Object.entries(CV_PROP_SET).flatMap(([sh, ks]) => ks.map((x) => ({ sh, x })));
  const near = all.sort((a, b) => Math.abs(a.x - n) - Math.abs(b.x - n) || b.x - a.x || order.indexOf(a.sh) - order.indexOf(b.sh))[0];
  return `L_TOC_CVPROP_${near.sh}${near.x}`;
}
export const isCrossSheet = (f) => /^L_TOC_CV(BIRD_\d+|PROP_[STW]\d+)$/.test(String(f || ''));
export const CV_ASSETS = '/assets/vertical-cv/';
/**
 * 한 버티컬의 장 — meta: vertical_cv.json 의 그 버티컬({ sheets })
 * → [{ spaces: [그 그림에 그려진 공간 번호 전부], picture: 그림 주소, part: 0(한 장) | 1 | 2, w, h }]
 *   한 장 안에서는 공간 번호 순서(그림의 핀 번호와 맞춰 읽는다). 같은 공간이 두 묶음의 층에 다 있으면 두 장 모두에 싣는다
 */
export function crossSheets(vid, meta) {
  const sheets = (meta && meta.sheets) || [];
  return sheets.map((x, i) => ({ spaces: [...x.spaces].sort((a, b) => a - b).slice(0, CROSS.rows), picture: `${CV_ASSETS}${vid}.${x.pic}.webp`, part: sheets.length > 1 ? i + 1 : 0, w: x.w, h: x.h }));
}
