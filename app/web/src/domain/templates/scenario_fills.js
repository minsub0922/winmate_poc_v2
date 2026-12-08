// 샘플 버티컬 시나리오 · 실제 값 — 시나리오마다 모든 장의 채운 문구(t) · 이미지(img) · 고정 문구 치환(r).
// slidesOfScenario(s) 순서와 같은 배열. 이미지는 레이아웃 칸 그대로 두고 사진만 바꾸는 keep, 묶음 주소(img/…/<묶음>.json#k)는 slide.jsx가 data-fill로 받음.
//   업종 표준 제안서 44개(bs_std_<업종>)는 standard_vertical_scenarios.json, 그 밖의 샘플은 sample_scenarios.json(관리자 구성 × 업종 × 고객 자료로 조립 —
//   app/scripts/build_sample_scenarios.mjs). 2026-12-01 까지 여기에 손으로 적어 두던 채움(bs01–bs20)은 그 조립으로 옮겼다.
// 고객사 이름은 업종 예시용 익명 이름이에요(bs_account_* 는 공개 자료의 실제 고객).
import SAMPLES from './sample_scenarios.json' with { type: 'json' };
import STANDARD from './standard_vertical_scenarios.json' with { type: 'json' };
import IMAGE_SWAPS from './scenario_image_swaps.json' with { type: 'json' };
import IMAGE_FIXES from './scenario_image_fixes.json' with { type: 'json' };
export const FILL_CUSTOMER = { ...SAMPLES.customers, ...STANDARD.customers };
export const FILLS = { ...SAMPLES.fills, ...STANDARD.fills };
// 장을 보고 고른 사진 (scenario_image_fixes.json) — 글 · 제품 · 공간 · 고객사와 어긋난 사진, 같은 현장 사진이 없어 남은 반복을
// 맞는 사진으로 바꾼 것. 아래 반복 바꾸기(swaps)보다 먼저 — dedupe 스크립트는 이 값이 들어간 덱을 보고 반복을 센다.
// 장의 레이아웃(f)과 원래 주소(from, 레이아웃 자체 사진이면 null)가 그대로일 때만 바꾼다.
const swapIn = (table) => {
  for (const [id, pages] of Object.entries(table || {})) {
    for (const [k, slots] of Object.entries(pages)) {
      const page = FILLS[id] && FILLS[id][k];
      if (!page) continue;
      for (const [slot, x] of Object.entries(slots)) {
        const now = page.img && page.img[slot];
        if (x.f !== page.f || (now ? now.src : null) !== x.from) continue;
        page.img = { ...(page.img || {}), [slot]: { ...(now || { keep: true }), ...x.to } };
      }
    }
  }
};
// 어느 덱에서든 그 자리에 두면 안 되는 제품 컷(꺼진 화면 · 뒷면 · 치수 도면 · 옆면 띠)은 같은 제품의 다른 공식 컷으로 (replace: 원래 주소 → 바꾼 값).
// 고른 사진 · 반복 바꾸기 전에 한 번(그 둘이 바뀐 값을 보도록), 반복 바꾸기 뒤에 한 번 더(예전 swaps 가 그 컷을 가리켜도 남지 않게).
const replaceBad = () => {
  for (const pages of Object.values(FILLS)) for (const page of pages || []) for (const [slot, im] of Object.entries((page && page.img) || {})) {
    const to = im && IMAGE_FIXES.replace && IMAGE_FIXES.replace[im.src];
    if (to) page.img[slot] = { ...im, ...to };
  }
};
replaceBad();
swapIn(IMAGE_FIXES.fixes);
// 같은 그림이 한 시나리오 안에서 두 번 나오지 않게 바꾼 이미지 (scenario_image_swaps.json — app/scripts/dedupe_scenario_images.mjs가 만든다).
// 장의 레이아웃(f)과 원래 주소(from)가 그대로일 때만 바꾼다 — 시나리오를 다시 만들어 장이 달라지면 그 줄은 건너뛰고, 스크립트를 다시 돌려 맞춘다.
for (const [id, pages] of Object.entries(IMAGE_SWAPS.swaps || {})) {
  for (const [k, slots] of Object.entries(pages)) {
    const page = FILLS[id] && FILLS[id][k];
    if (!page) continue;
    for (const [slot, x] of Object.entries(slots)) {
      const now = page.img && page.img[slot];
      if (x.f !== page.f || (now ? now.src : null) !== x.from) continue;
      page.img = { ...(page.img || {}), [slot]: { ...(now || { keep: true }), ...x.to } };
    }
  }
}
replaceBad();
const EMPTY = () => ({ t: {}, img: {} });
/** k번째 장(0부터)의 채운 값 — 그 자리 레이아웃(f)이 바뀌었으면 빈 덮어쓰기 */
export function fillOf(id, k, f) {
  const x = FILLS[id] && FILLS[id][k];
  if (!x || (f && x.f !== f)) return EMPTY();
  const { f: _f, ...ov } = x;
  // A proposal copy must own its overrides; editing it cannot mutate the
  // scenario registry or another proposal created from the same scenario.
  return structuredClone({ t: ov.t || {}, img: ov.img || {}, ...(ov.r ? { r: ov.r } : {}), ...(ov.notes != null ? { notes: ov.notes } : {}) });
}
