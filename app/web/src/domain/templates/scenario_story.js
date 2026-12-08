// 샘플 버티컬 시나리오 · Storyboard — 시나리오마다 고객 요구사항(키맨별 요구) · 목차(= Storyboard 버블)의 유형과 내용.
// 목차 이름은 scenarios.js flow 의 단계 이름과 같다(단계 하나 = 버블 하나). 표지만 든 단계는 숨은 표지 목차(버블 없음).
//   업종 표준 제안서는 standard_vertical_scenarios.json, 그 밖의 샘플은 sample_scenarios.json(app/scripts/build_sample_scenarios.mjs) 의 story.
// 여기에 없는 시나리오는 scenario_storyboard.js 가 flow 에서 만들어 쓴다.
import SAMPLES from './sample_scenarios.json' with { type: 'json' };
import STANDARD from './standard_vertical_scenarios.json' with { type: 'json' };
export const STORY = { ...SAMPLES.story, ...STANDARD.story };
