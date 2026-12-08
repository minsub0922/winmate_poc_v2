// 샘플 버티컬 시나리오 — 관리자 파트만으로 짠 덱 한 벌씩(사용자 지시 2026-12-01: "모든 파트는 앞으로 admin 에서 관리").
// Each scenario answers three questions: which requirement it fits (req), which strategy it argues with (strategy),
// and how the deck flows from opening to the ask (flow → ending). Slides reference layout files (`f`).
//   업종 표준 제안서 44종(bs_std_<업종>)          standard_vertical_scenarios.json — app/scripts/vertical_standard/
//   그 밖의 샘플(구축 · 교체 · 경쟁 · 운영 효율 · 확산 · 브리프 · 구독 · 실제 고객)   sample_scenarios.json — 관리자 구성 × 업종 × 고객 자료로 조립
//     (원본 자료 app/data/sample_scenarios.json · 조립 app/scripts/build_sample_scenarios.mjs · 조립기 toc_templates.js composeSample)
// 단계(flow[])마다 toc = 관리자 파트 키(overview · ua · needs · space · value · sol · svc · case · why · pspec) — 표지 묶음만 toc 가 없다.
import SAMPLES from './sample_scenarios.json' with { type: 'json' };
import STANDARD from './standard_vertical_scenarios.json' with { type: 'json' };
import { offSet } from '../../api/resource-switches.js';
// icon = 샘플 버티컬 시나리오 목록(검색 전) 카드의 상징 아이콘 — common.jsx Icon 이름
export const REQ_TYPES = {
  std: { label: '버티컬 표준제안서', desc: '업종별 표준 제안서 양식 그대로. 표지부터 Why Samsung까지 빠짐없는 기본 구성에서 출발할 때', hue: 'slate', icon: 'stack' },
  new: { label: '신규 구축 · RFP', desc: '새 공간 · 첫 도입. 범위와 사양을 처음부터 함께 정해야 할 때', hue: 'blue', icon: 'buildPlus' },
  renew: { label: '교체 · 리뉴얼', desc: '쓰던 장비 · 공간을 바꿀 때. 영업 중단 최소화와 전후 비교가 핵심', hue: 'teal', icon: 'renew' },
  compete: { label: '경쟁 입찰 · 공급사 전환', desc: '다른 공급사와 나란히 평가받을 때. 비교 기준을 먼저 잡는 쪽이 이김', hue: 'amber', icon: 'medal' },
  ops: { label: '운영 효율 · 솔루션', desc: '기기보다 운영 방식(원격 관리 · 에너지 · 현장 단말)을 바꿀 때. 숫자로 증명', hue: 'violet', icon: 'gauge' },
  subs: { label: '서비스 제안', desc: '초기 비용 부담 없이 B2B 삼성 AI 구독으로 들일 때. 업종 패키지 · 케어 · 납부 방법이 핵심', hue: 'green', icon: 'p-subs' },
  scale: { label: '파일럿 · 확산 · 공동 개발', desc: '검증한 것을 넓히거나 파트너와 함께 만들 때. 성공 기준과 단계가 핵심', hue: 'green', icon: 'rocket' },
  brief: { label: '첫 미팅 · 경영진 · 투자 심의', desc: '짧은 시간, 결정권자 앞. 한 줄 메시지와 다음 단계 합의가 목표', hue: 'slate', icon: 'easel' },
};
export const REQ_ORDER = ['brief', 'std', 'compete', 'ops', 'subs', 'scale', 'new', 'renew'];

export const STRATEGIES = {
  value: { label: '가치 선도형', desc: '가치 기둥을 먼저 세우고 제품 · 효과로 받친다' },
  pain: { label: '문제 해결형', desc: '고객이 겪는 문제와 그 비용에서 출발해 해법 · 전후로 닫는다' },
  space: { label: '공간 경험형', desc: '이용자의 하루와 공간 장면으로 도입 후 모습을 먼저 보여 준다' },
  roi: { label: '투자 회수형', desc: '비용 구조 → 절감 → 회수 기간 → 작은 실측으로 결정을 쉽게' },
  rfp: { label: '요구 대응형', desc: '평가표 순서대로 빠짐없이 대응해 점수를 확보한다' },
  compete: { label: '경쟁 우위형', desc: '비교 기준을 우리 쪽으로 옮기고, 열위는 정직하게 보완한다' },
  land: { label: '단계 확산형', desc: '검증된 결과에서 출발해 확산 단계 · 물량 · 운영 이관까지' },
};

export const ENDINGS = {
  pilot: '파일럿 승인', design: '설계 반영 확정', scope: '범위 · 일정 확정', contract: '발주 · 계약 결정',
  shortlist: '우선협상 선정', workshop: '실사 · 워크숍 합의', codev: '공동 개발 착수', budget: '예산 승인',
};

// Stage keys colour the flow; names are written per scenario.
export const STAGES = {
  open: { label: '열기', hue: 'slate' }, context: { label: '맥락', hue: 'blue' }, problem: { label: '문제', hue: 'violet' },
  value: { label: '가치', hue: 'violet' }, space: { label: '장면', hue: 'teal' }, build: { label: '구성', hue: 'teal' },
  proof: { label: '근거', hue: 'amber' }, plan: { label: '실행', hue: 'green' }, close: { label: '결정', hue: 'slate' },
};

// 업종 표준 제안서의 단계 → 관리자 파트 키 (목차 장이 든 첫 묶음 '목차 · 01 Overview' 도 제안 개요)
const stdToc = (g) => (/Overview$/.test(g.name) ? 'overview' : g.key === 'value' ? 'needs' : g.key === 'space' ? 'space' : g.key === 'build' ? 'sol' : /도입사례$/.test(g.name) ? 'case' : /Why Samsung$/.test(g.name) ? 'why' : null);
for (const s of STANDARD.scenarios) for (const g of s.flow) { const k = stdToc(g); if (k) g.toc = k; }
// 순서: 손으로 쓴 이야기의 샘플(bs01 …) → 업종 표준 제안서 → 실제 고객 · 구독
const numbered = (s) => /^bs\d+$/.test(s.id);
export const SCENARIOS = [...SAMPLES.scenarios.filter(numbered), ...STANDARD.scenarios, ...SAMPLES.scenarios.filter((s) => !numbered(s))];
export const SC = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
// 관리자 데이터 소스에서 끈 Best Scenario — 목록 · 검색 · 추천에서 빠지고 SC(id 로 찾기)에는 남는다
for (let i = SCENARIOS.length - 1; i >= 0; i--) if (offSet('scenario').has(SCENARIOS[i].id)) SCENARIOS.splice(i, 1);

// Shown first on the template page — 실제 고객(공개 자료) 샘플 셋.
export const FEATURED = SCENARIOS.filter((s) => /^bs_account_/.test(s.id)).map((s) => s.id).slice(0, 3);
export const slidesOfScenario = (s) => s.flow.flatMap((g) => g.slides.map((x) => ({ ...x, stage: g })));
export const minutesOf = (s) => s.minutes || Math.max(10, Math.round((slidesOfScenario(s).length * 1.5) / 5) * 5);

// 목록 미리보기 메타데이터 — 첫 장부터 덱 순서대로 최대 PREVIEW_N장(3). 샘플 버티컬 시나리오 목록의 한 줄에 이 장들이 크게 보인다.
// { f: 레이아웃, role: 이 장의 역할, k: 0부터 장 번호(채운 값 · 배경 사진 조회용), page: 1부터, stage: 단계 키, stageName: 단계 이름 }
export const PREVIEW_N = 3;
export const previewOf = (s, n = PREVIEW_N) => slidesOfScenario(s).slice(0, n)
  .map((x, k) => ({ f: x.f, role: x.role, k, page: k + 1, stage: x.stage.key, stageName: x.stage.name }));
for (const s of SCENARIOS) s.preview = previewOf(s);

/** Four sheets that stand for the whole deck — one slide from four evenly spaced middle stages (간지 다음 장). */
export function repsOf(s) {
  const all = slidesOfScenario(s);
  const pageOf = (f) => all.findIndex((x) => x.f === f) + 1;
  const mid = s.flow.filter((g) => g.key !== 'open' && g.key !== 'close');
  const pick = [0, 1, 2, 3].map((i) => mid[Math.round((i * (mid.length - 1)) / 3)]).filter((g, i, a) => g && a.indexOf(g) === i);
  const lead = (g) => g.slides.find((x) => !/^L_VS_DIV_R\d$|^L_TOC_INDEX\d+$|^L_VS_TOC$/.test(x.f)) || g.slides[0]; // 간지 · 목차 장이 아닌 첫 장
  return pick.map((g) => { const x = lead(g); return { ...x, stage: g, page: pageOf(x.f) }; }).slice(0, 4);
}
