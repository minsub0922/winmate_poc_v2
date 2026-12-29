// 파트(목차) 이름 — 관리자 「전체 파트」 목록 · Storyboard · 라이브러리의 이름표가 같은 것을 쓴다.
// 첫 화면이 파트 이름만 쓰려고 목차 템플릿(toc_templates.js) 전체를 받지 않게 따로 둔다.
//   구독 상품 제안(subx)은 2026-11-17 서비스 제안의 갈래로 들어가 목록에서 빠졌다(이미 그 파트를 넣은 제안서는 그대로 열린다)
//   제품 제안 (CV)(spacecv)는 2026-12-08 에 더한 크로스 버티컬 파트 — 제품 제안 바로 뒤(색 · 아이콘도 제품 제안과 같다)
/** 관리자 목록의 파트 — 목록 순서(기 → 승 → 전 → 결) */
export const CATALOG_PARTS = ['overview', 'ua', 'needs', 'space', 'spacecv', 'value', 'sol', 'pspec', 'svc', 'case', 'why'];
/** 관리자 목록 이름 — 목록에 이름이 따로 없는 파트(Why Samsung)는 목차 이름 그대로. 2026-11-17: 공간별 제안 → 제품 제안 · 서비스 → 서비스 제안, 2026-12-28: 제품 스펙 → 별첨(장의 눈썹 글과 같다) */
export const PART_LABEL = { overview: '제안 개요', ua: '시장 분석 (MI)', needs: '가치 제안 (VP)', space: '제품 제안', spacecv: '제품 제안 (CV)', value: '고객/공간 시나리오', sol: '솔루션 제안', case: '유관 사례', pspec: '별첨', svc: '서비스 제안' };
/** 없어진 목차의 이름 — 그 파트를 넣어 둔 예전 제안서의 버블 이름으로만 쓴다(subx 구독 상품 제안: 2026-11-17 서비스 제안의 갈래가 되고 2026-12-01 목차에서 삭제) */
export const LEGACY_PART_LABEL = { subx: '구독 상품 제안' };
/** 이름표에 쓰는 이름 전부 */
export const PART_NAMES = { ...PART_LABEL, why: 'Why Samsung', ...LEGACY_PART_LABEL };
