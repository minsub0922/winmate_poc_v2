// 건물 템플릿 — 업종마다 외벽 변형 하나에 건물 하나씩(외벽 × 공간 조합 · 층 수 · 셋백을 미리 맞춘 건물) + 복합 건물
// + 버티컬 건물 템플릿(presets-verticals.js, 버티컬마다 하나 — 규모에 맞춘 층 크기 · 층 수)
import { VERTICAL_PRESETS } from './presets-verticals.js';
// 공간 크기는 하나라 층 크기는 공간 수로 달라진다(6곳 · 5곳 21×13m, 4곳 14×13m, 3곳 21×6m) — 위층으로 갈수록 작아지게 고른다.
// floors: 아래층부터. 문자열이면 그 템플릿의 외벽 번호 = 이 템플릿의 fv, [id, fv]면 따로 지정(다른 업종 층)
const T = (ind, fv, title, floors, id = `${ind.toLowerCase()}-${fv}`) => ({
  id, ind, fv, title,
  floors: floors.map((x) => (Array.isArray(x) ? { tpl: x[0], fv: x[1] } : { tpl: x, fv })),
});

const SCENARIO_PRESETS = [
  T('FB', 0, '테라스 카페 하우스', ['fb-full-compact', 'fb-five']),
  T('FB', 1, '우드 비스트로 빌딩', ['fb-full-compact', 'fb-full-compact', 'fb-front4']),
  T('FB', 2, '브릭 베이커리 하우스', ['fb-full-compact', 'fb-mid4-c', 'fb-pair-x4']),

  T('RT', 0, '블랙 플래그십 스토어', ['rt-full-compact', 'rt-mix-x6', 'rt-five']),
  T('RT', 1, '화이트 갤러리 플래그십', ['rt-full-compact', 'rt-full-compact', 'rt-front4']),
  T('RT', 2, '패턴 백화점', ['rt-full-compact', 'rt-full-compact', 'rt-mix-x6', 'rt-front4']),

  T('SV', 0, '그린 무인 매장 빌딩', ['sv-full-compact', 'sv-five']),
  T('SV', 1, '24시 무인 스토어', ['sv-bar3', 'sv-bar3-back']),
  T('SV', 2, '라이트 우드 스터디카페', ['sv-full-compact', 'sv-mid4-c', 'sv-pair-x4']),

  T('HT', 0, '브라운 핀 호텔', ['ht-full-compact', 'ht-five', 'ht-mix-x6', 'ht-five', 'ht-front4']),
  T('HT', 1, '화이트 리조트', ['ht-full-compact', 'ht-full-compact', 'ht-front4']),
  T('HT', 2, '클래식 그랜드 호텔', ['ht-full-compact', 'ht-full-compact', 'ht-mix-x6', 'ht-five', 'ht-back4']),

  T('TP', 0, '컬러 핀 테마 체험관', ['tp-full-compact', 'tp-front4']),
  T('TP', 1, '팝 컬러 키즈파크', ['tp-full-compact', 'tp-five', 'tp-front4']),
  T('TP', 2, '미디어 아트 큐브', ['tp-front4', 'tp-front4', 'tp-back4']),

  T('VN', 0, '아레나 LED 경기장', ['vn-full-compact', 'vn-full-compact', 'vn-front4']),
  T('VN', 1, '스타디움 루버', ['vn-full-compact', 'vn-mix-x6', 'vn-five']),
  T('VN', 2, '시네마 콤플렉스', ['vn-full-compact', 'vn-mid4-c', 'vn-pair-x4']),

  T('AD', 0, '코너 랩 미디어 빌딩', ['ad-full-compact', 'ad-five', 'ad-mix-x6']),
  T('AD', 1, '풀 파사드 LED 타워', ['ad-front4', 'ad-front4', 'ad-back4', 'ad-front4']),
  T('AD', 2, '빌보드 타워', ['ad-full-compact', 'ad-mid4-c', 'ad-pair-x4']),

  T('OF', 0, '블루 글라스 오피스', ['of-full-compact', 'of-five', 'of-mix-x6', 'of-full-compact']),
  T('OF', 1, '알루미늄 핀 오피스', ['of-full-compact', 'of-front4', 'of-front4', 'of-front4', 'of-front4']),
  T('OF', 2, '수평 차양 비즈니스 센터', ['of-full-compact', 'of-back4', 'of-front4']),
  T('OF', 3, '다크 오피스 타워', ['cowork-full-compact', 'of-full-compact', 'of-five', 'of-mix-x6', 'of-full-compact', 'of-five']),

  T('RS', 0, '화이트 발코니 레지던스', ['rs-full-compact', 'rs-five', 'rs-five', 'rs-mix-x6']),
  T('RS', 1, '브릭 타운하우스', ['rs-bar3', 'rs-bar3-back', 'rs-bar3']),
  T('RS', 2, '우드 패널 분양 홍보관', ['rs-full-compact', 'rs-front4']),

  T('ID', 0, '웜 인테리어 쇼룸', ['id-full-compact', 'id-five']),
  T('ID', 1, '블랙 프레임 리빙 갤러리', ['id-full-compact', 'id-five', 'id-front4']),
  T('ID', 2, '스톤 & 우드 디자인 쇼룸', ['id-full-compact', 'id-mid4-c']),

  T('ED', 0, '붉은 벽돌 캠퍼스', ['ed-full-compact', 'ed-five', 'ed-mix-x6', 'ed-five']),
  T('ED', 1, '컬러 패널 미래 학교', ['ed-full-compact', 'ed-full-compact', 'ed-mid4-c']),
  T('ED', 2, '화이트 그리드 러닝센터', ['ed-full-compact', 'ed-front4', 'ed-front4']),

  T('PB', 0, '석재 기둥 공공 청사', ['pb-full-compact', 'pb-five', 'pb-mix-x6']),
  T('PB', 1, '시민 행정센터', ['pb-full-compact', 'pb-full-compact', 'pb-five', 'pb-front4']),
  T('PB', 2, '교통 환승센터', ['pb-full-compact', 'pb-front4']),

  T('MD', 0, '화이트 메디컬 센터', ['md-full-compact', 'md-five', 'md-mix-x6', 'md-five']),
  T('MD', 1, '그린 케어 하우스', ['md-full-compact', 'md-mid4-c', 'md-pair-x4']),
  T('MD', 2, '블루 글라스 클리닉', ['md-front4', 'md-back4', 'md-front4']),

  T('MF', 0, '골강판 스마트 팩토리', ['mf-full-compact', 'mf-full-compact']),
  T('MF', 1, '프리캐스트 정밀 제조센터', ['mf-full-compact', 'mf-five']),
  T('MF', 2, '물류센터', ['mf-full-compact', 'mf-mix-x6']),

  T('FN', 0, '석재 핀 금융센터', ['fn-full-compact', 'fn-five', 'fn-mix-x6', 'fn-full-compact']),
  T('FN', 1, '브론즈 프라이빗 뱅킹', ['fn-front4', 'fn-back4', 'fn-front4']),
  T('FN', 2, '그라니트 은행 본점', ['fn-full-compact', 'fn-full-compact', 'fn-five', 'fn-mix-x6', 'fn-front4']),

  T('OE', 0, '모바일 스토어', ['oe-full-compact', 'oe-five']),
  T('OE', 1, '블루 글로우 디바이스 쇼룸', ['oe-full-compact', 'oe-front4']),
  T('OE', 2, '컬러 피어 팝업 스토어', ['oe-full-compact', 'oe-pair-x4']),

  // 복합 — 근린생활 상가 · 주상복합 · 복합몰 + 업종을 섞은 건물
  T('MX', 0, '근린생활 상가 빌딩', ['mx-neighborhood', 'mx-neighborhood', ['of-front4', 0], ['of-back4', 0]]),
  T('MX', 1, '주상복합 타워', ['mx-retail-dining', 'mx-community', ['rs-front4', 0], ['rs-back4', 0], ['rs-front4', 0], ['rs-back4', 0]]),
  T('MX', 2, '석재 복합몰', ['mx-retail-dining', 'mx-wellness', 'mx-work-learn', 'mx-showroom']),
  T('MX', 0, '호텔 · 리테일 복합', [['rt-full-compact', 0], ['fb-full-compact', 1], ['ht-mix-x6', 2], ['ht-five', 2], ['ht-five', 2]], 'mx-hotel'),
  T('MX', 1, '오피스 · 컨퍼런스 타워', ['mx-lobby', ['of-front4', 3], ['of-back4', 3], ['of-front4', 3], ['mx-control', 1]], 'mx-office'),
];
export const PRESETS = [...SCENARIO_PRESETS, ...VERTICAL_PRESETS];
export const presetOf = (id) => PRESETS.find((p) => p.id === id) || null;

export function presetFloors(preset, templateOf, makeKey) {
  return preset.floors.map((floor, i) => {
    const t = templateOf(floor.tpl);
    return { key: makeKey(i), tpl: preset.std || preset.vertical ? floor.tpl : null, fv: floor.fv || 0,
      ...(floor.name ? { name: floor.name } : {}), shell: { ind: preset.std ? preset.ind : t.ind, w: t.w, d: t.d } };
  });
}
