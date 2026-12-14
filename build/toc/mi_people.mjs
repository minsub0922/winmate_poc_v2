// 시장 분석 (MI) 인물 누끼 자산 — 전신 · 상반신을 폴더 · 표 · 칸 종류에서 모두 따로 둔다 (사용자 지시 2026-12-14:
//   "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해").
//
//   app/web/public/assets/mi/people/full/<id>.webp    전신 — 머리부터 발까지(소품 포함). 전신 칸(data-body="full")에만.
//   app/web/public/assets/mi/people/upper/<id>.webp   상반신 — 머리부터 허리께까지, 아래는 반듯하게 잘린다(칸 아래 끝에 붙여 쓴다). 상반신 칸(data-body="upper")에만.
//   app/web/public/assets/mi/objects/<id>.webp        사물 누끼(키오스크 · 외벽 화면 …) — 인물이 아니다. 인물 칸에 쓰지 않는다.
//
//   node build/toc/mi_people.mjs            상반신 파일을 전신에서 다시 자르고 표(app/data/mi_people.json · app/web/src/domain/templates/mi_people.json)를 쓴다
//   node build/toc/mi_people.mjs --check    파일 · 표가 맞는지만 본다(바꾸지 않는다)
//
// 상반신은 전신 원본에서 코드로 자른다(새 그림을 만들지 않는다 — 사용자 지시 2026-12-10 "다른 API 쓰지 마"): 불투명 화소의 위에서 cut(전신 키의 비율)까지,
// 그 띠의 좌우 투명 여백을 걷는다. x: [왼, 오](전신 폭의 비율)는 옆에 선 소품(카운터 · 연단)을 빼거나 남길 때.
// 새 인물을 더할 때: 전신 파일을 people/full/ 에 넣고 아래 표에 한 줄 → 이 스크립트 → build/toc/mi_content.json 에서 칸 종류에 맞는 주소로 쓴다.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sharp = createRequire(path.join(ROOT, 'package.json'))('sharp');
const PUB = path.join(ROOT, 'app/web/public');
const DIR = '/assets/mi/people', OBJ = '/assets/mi/objects';
export const BODIES = { full: '전신', upper: '상반신' };

// id · 역할(차림 · 소품) · 사람 수 · 찾는 말 · 상반신(cut = 전신 키에서 자르는 높이 비율 · false = 상반신으로 쓰지 않음: 앉은 사람 · 아이가 낀 가족 · 큰 소품을 함께 든 사람)
const PEOPLE = [
  ['barista', '바리스타 — 앞치마 · 커피 잔', 1, '카페 매장 직원 외식', { cut: .445, x: [.18, .6] }],
  ['courier', '택배 기사 — 상자 둘', 1, '물류 배송 기사', { cut: .5 }],
  ['cu_family', '가족 관람객 — 부모와 아이 · 팝콘', 3, '극장 가족 관객 문화', false],
  ['cu_fan', '응원하는 팬 — 수건 · 유니폼', 1, '경기장 관객 팬', { cut: .5 }],
  ['cu_usher', '안내 직원 — 모자 · 폴로 · 안내 손짓', 1, '시설 안내 운영 직원', { cut: .47 }],
  ['ed_prof', '강연하는 교수 — 연단', 1, '학교 교수 강연 임원', { cut: .47 }],
  ['fn_banker', '금융 · 사무 직원 — 정장 · 태블릿', 1, '은행 창구 직원 영업', { cut: .47 }],
  ['home', '장 본 주민 — 카디건 · 장바구니', 1, '주민 입주민 손님 주거', { cut: .47 }],
  ['hq', '본사 임원 — 회색 정장 · 노트북', 1, '임원 본사 발주 경영', { cut: .47 }],
  ['ht_couple', '여행 커플 — 휴대폰을 함께 봄', 2, '호텔 여행 커플 투숙객', { cut: .47 }],
  ['ht_family', '가족 여행객 — 캐리어', 4, '호텔 가족 여행 투숙객', false],
  ['ht_guest', '투숙객 — 가운 · 머그', 1, '호텔 객실 투숙객', { cut: .47 }],
  ['ht_traveler', '출장객 — 코트 · 캐리어', 1, '호텔 출장 비즈니스 투숙객', { cut: .47 }],
  ['kiosk', '키오스크를 쓰는 이용자 — 트렌치코트', 1, '셀프 주문 무인 이용자', false],
  ['ma_commuter', '휴대폰을 보며 걷는 통근자 — 패딩', 1, '통근 유동 인구 이용자', { cut: .47 }],
  ['ma_lunch', '커피를 든 직장인 둘', 2, '직장인 점심 오피스', { cut: .47 }],
  ['ma_night', '셀카를 찍는 커플 — 정장 · 드레스', 2, '저녁 유동 인구 관객', { cut: .5 }],
  ['md_nurse', '간호사 — 수술복 · 태블릿', 1, '병원 의료진 간호', { cut: .47 }],
  ['md_visitors', '병문안 온 보호자 둘 — 과일 바구니', 2, '병원 보호자 방문객', { cut: .5 }],
  ['mf_lead', '현장 반장 — 안전 조끼 · 클립보드', 1, '제조 물류 현장 관리 시공', { cut: .47 }],
  ['mf_worker', '설비 기사 — 안전모 · 작업복', 1, '제조 시설 설비 생산직', { cut: .47 }],
  ['of_worker', '사무직 직원 — 셔츠 · 커피 · 노트북', 1, '오피스 직원 사용 조직', { cut: .47 }],
  ['owner', '매장 점주 — 앞치마 · 클립보드', 1, '점주 매장 자영업 운영', { cut: .47 }],
  ['pb_tech', '설치 · 관제 기사 — 안전모 · 가방 · 태블릿', 1, '설치 서비스 기사 유지보수', { cut: .47 }],
  ['poster', '매장 직원 — 검은 앞치마 · 안내판', 1, '매장 직원 리테일', { cut: .47 }],
  ['puzzled', '영수증을 보며 갸웃하는 손님 — 커피', 1, '손님 고객 불편 대기', { cut: .47 }],
  ['rs_family', '아기를 안은 부부', 3, '주거 입주민 신혼 가족', false],
  ['rs_movers', '소파를 나르는 설치 기사 둘', 2, '설치 배송 물류 입주', false],
  ['rt_shopper', '쇼핑객 — 코트 · 쇼핑백', 1, '리테일 쇼핑 손님', { cut: .47 }],
  ['rt_waiting', '벤치에서 기다리는 두 사람', 2, '대기 손님 이용자', false],
  ['supervisor', '운영 책임자 — 재킷 · 사원증 · 태블릿', 1, '운영 관리자 키맨 본부', { cut: .47 }],
  ['tour', '배낭을 멘 여행객 — 휴대폰', 1, '관광 여행 방문객 손님', { cut: .47 }],
  ['work', '정장 입은 직장인 — 서류 가방', 1, '직장인 발주 시행 영업', { cut: .47 }],
];
const OBJECTS = [
  ['pb_display', '세로형 안내 키오스크'], ['ma_screen', '건물 외벽 LED 화면'], ['ht_bed', '객실 침대'], ['of_blueprint', '안전모와 도면'],
];
const ALPHA = 40;

async function pixels(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
function bbox(p, x0 = 0, x1 = p.w, y0 = 0, y1 = p.h) {
  let l = p.w, t = p.h, r = -1, b = -1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (p.data[(y * p.w + x) * 4 + 3] > ALPHA) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  return r < 0 ? null : { l, t, r, b, w: r - l + 1, h: b - t + 1 };
}
/** 전신 파일 → 상반신: 위에서 cut 까지 · 그 띠의 좌우 여백을 걷는다 */
async function upperOf(src, opt) {
  const p = await pixels(src); const all = bbox(p);
  const xa = Math.round(all.l + all.w * (opt.x ? opt.x[0] : 0)), xb = Math.round(all.l + all.w * (opt.x ? opt.x[1] : 1));
  const yb = Math.round(all.t + all.h * opt.cut);
  const band = bbox(p, xa, xb, all.t, yb);
  return sharp(src).extract({ left: band.l, top: band.t, width: band.w, height: yb - band.t }).webp({ quality: 90, alphaQuality: 95 }).toBuffer();
}
const size = async file => { const m = await sharp(file).metadata(); return { w: m.width, h: m.height }; };

const check = process.argv.includes('--check');
const problems = [];
const people = [];
for (const [id, role, n, words, up] of PEOPLE) {
  const full = path.join(PUB, DIR, 'full', id + '.webp'), upper = path.join(PUB, DIR, 'upper', id + '.webp');
  if (!fs.existsSync(full)) { problems.push(`전신 파일 없음: ${id}`); continue; }
  const row = { id, role, n, words: words.split(' '), full: { src: `${DIR}/full/${id}.webp`, ...(await size(full)) } };
  if (up) {
    if (!check) { fs.mkdirSync(path.dirname(upper), { recursive: true }); fs.writeFileSync(upper, await upperOf(full, up)); }
    if (!fs.existsSync(upper)) problems.push(`상반신 파일 없음: ${id}`);
    else row.upper = { src: `${DIR}/upper/${id}.webp`, ...(await size(upper)) };
  } else if (fs.existsSync(upper)) { if (check) problems.push(`표에는 상반신이 없는데 파일이 있음: ${id}`); else fs.rmSync(upper); }
  people.push(row);
}
const known = new Set(PEOPLE.map(p => p[0]));
for (const body of Object.keys(BODIES)) for (const f of fs.existsSync(path.join(PUB, DIR, body)) ? fs.readdirSync(path.join(PUB, DIR, body)) : []) {
  if (f.startsWith('.')) continue;
  if (!known.has(f.replace(/\.webp$/, ''))) problems.push(`표에 없는 ${BODIES[body]} 파일: ${body}/${f}`);
}
for (const f of fs.readdirSync(path.join(PUB, DIR))) if (!f.startsWith('.') && !Object.hasOwn(BODIES, f)) problems.push(`people/ 바로 아래에는 파일을 두지 않는다(full · upper 로 나눈다): ${f}`);
const objects = [];
for (const [id, name] of OBJECTS) {
  const file = path.join(PUB, OBJ, id + '.webp');
  if (!fs.existsSync(file)) { problems.push(`사물 파일 없음: ${id}`); continue; }
  objects.push({ id, name, src: `${OBJ}/${id}.webp`, ...(await size(file)) });
}
const doc = { note: 'build/toc/mi_people.mjs 가 만든다(손으로 고치지 않는다) — 시장 분석 (MI) 인물 누끼: 전신(full) · 상반신(upper)은 파일도 칸도 따로, 사물(objects)은 인물이 아니다',
  bodies: BODIES, dir: { full: `${DIR}/full/`, upper: `${DIR}/upper/`, objects: `${OBJ}/` }, people, objects };
const text = JSON.stringify(doc, null, 1) + '\n';
for (const out of ['app/data/mi_people.json', 'app/web/src/domain/templates/mi_people.json']) {
  const p = path.join(ROOT, out);
  if (check) { if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== text) problems.push(`표가 낡음: ${out} — node build/toc/mi_people.mjs`); }
  else fs.writeFileSync(p, text);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`인물 ${people.length} · 전신 ${people.length} · 상반신 ${people.filter(p => p.upper).length} · 사물 ${objects.length}` + (check ? ' — 맞음' : ''));
