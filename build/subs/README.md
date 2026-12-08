# 구독 장 · 구독 목차 (B2B 삼성 AI 구독)

DSS 의 네 번째 종류 **구독(subscription)** 을 제안서에 쓰는 장과 조립. 사실은 구독 레지스트리(`app/data/subscriptions.json`)에서만 온다 —
레지스트리는 `proddb/build/subs/build.py` 가 원문(samsung.com/sec/business 구독 페이지 · 혜택 이벤트 · 뉴스룸 공식 기사)으로 만들고
DSS DB 업데이트 skill(`.agents/skills/winmate-update-dss-db` 8-S)이 run 마다 갱신한다.

| 결과물 | 만드는 것 | 입력 |
| --- | --- | --- |
| `app/web/src/domain/templates/subs_layouts.js` — 장 21(SUBS_META · SUBS_HTML · SUBS_SLOTS, 장표 구분 SU · 파트 `subscription`) | `python3 build/subs/gen_module.py` | `layouts.py`(장 디자인) · `build/toc/base.py` + `typed.py`(글자 역할) · 레지스트리 |
| `toc_content.json` 의 `v.<업종>.sub` · `subs`(업종별 구독 구성 · 납부안 순서 · 혜택 기간) | `python3 build/toc/build_content.py` | 레지스트리 `verticals` · `items` |
| 구독 장 조립 확인(구독 제안서 × 업종 44) | `node build/subs/compose.mjs [check] [--render list.json]` | 앱 목차 조립기 `toc_templates.js` |
| 샘플 시나리오 '서비스 제안' 9(구독 제안서 5 · 기본 제안 + 구독 4) — 다른 샘플과 함께 `sample_scenarios.json` 에 | `node app/scripts/build_sample_scenarios.mjs` | 원본 자료 `app/data/sample_scenarios.json`(`req: subs` · `auto`) — 관리자 구성에서 삼성케어플러스 갈래를 뺀 변형(`subs~svc-sac.svc-mobile` · `basic~svc-sac.svc-mobile`) |
| `slot_modes.json` 의 L_SUB_* — 칸 구분(앱 · Agent가 다시 쓰지 않는 칸) | `node app/scripts/layout_slot_modes.mjs` | 칸 이름(SUBS_SLOTS): 눈썹 = 목차 번호, 제목 · 현장 고민 · 예산 금액([00]) = AI, 나머지(가치 · 품목 · 패키지 · 케어 · 조건 · 납부 · 혜택 · 절차 · FAQ) = 고정. 구독 샘플은 다른 장의 칸 구분 근거로 세지 않음 |
| 렌더 확인(넘침 · 잘림 · 빈 사진, PNG · contact sheet) | `python3 build/subs/render_check.py <layouts.js \| list.json> <out> [f …] [--sheet]` | 앱 글꼴 · 사진 묶음 |

## 장 (L_SUB_*)
- 개요 HERO · 고민 4 PAIN · 가치 3 VALUE3 · 일시불 vs 구독 COMPARE · 구독 품목 ITEMS · 전문 케어 4단계 CARE4 · B2B 블루패스 BLUEPASS · 패키지 4 PACKS
- 업종 패키지 PKG4 · PKG3(품목 수 변형) · 구독 조건 TERMS · 관리 옵션 CAREOPT · 납부 방법 5 PAY5 · 이 고객 납부안 3 PAY3(번호 01–03)
- 예산 흐름 BUDGET · 혜택 PROMO(기간 지나면 retired) · 도입 절차 FLOW · FAQ · 업종별 가치 IND4 · 한 장 요약 ONE · 계약 전 확인 CHECK

## 구독 — 서비스 제안 파트의 갈래 (2026-11-17 · 2026-12-01)

구독은 관리자 파트 **서비스 제안(`svc`)** 의 한 갈래다 — 삼성케어플러스 SAC · 삼성케어플러스 비즈니스 · 구독 상품. 고른 서비스(DSS)에 따라 갈래가 정해지고(`services/dss.js` `serviceBranches`),
구독 상품만 골랐으면 서비스 제안이 곧 구독 상품 제안의 흐름이다.
- 구독 갈래의 장: 고민 `PAIN` → 효과 `VALUE3` → 비교 `COMPARE` → 제품 묶음 `PKG4/3` → 케어 1 `CARE4` → 케어 2 `BLUEPASS` → 구독 조건 `TERMS` → 결제 `PAY3`. 구독 품목 · 관리 옵션 · 도입 혜택 · 도입 절차 · 한 장 요약은 쓰지 않는다.
- **케어 2 · 구독 조건 · 결제의 숫자는 `00`** — 계약마다 다른 값이라 제안서 작성자가 직접 넣는다(`zeroSheet` — 장의 기본 글과 채운 글에서 숫자를 찾아 바꾼다. 장 번호 눈썹 · 01–03 차례 번호 · 쪽 번호는 그대로).
- 한 파트에 같은 사진을 두 번 쓰지 않는다 — 패키지 사진은 제품 묶음에만, 고민 · 효과 · 구독 조건의 사진 칸은 이 업종의 서로 다른 공간 사진, 간지 사진도 이 파트의 사진과 겹치지 않게 고른다.
- 쓰는 구성: 기본 제안 `basic`(솔루션 제안 다음) · 구독 제안서 `subs`(제안 개요 → 서비스 제안 → 제품 제안 → 유관 사례 → Why Samsung → 제품 스펙).
- **없앤 것**(2026-12-01 — 사용자 지시 "관리되고 있지 않은 파트는 다 삭제"): 구독만 담던 목차(구독 솔루션 `subx` · B2B 삼성 AI 구독 · 구독 패키지 · 구독 케어 · 구독 조건 · 결제 · 구독 요약 · 구독 솔루션 제안),
  그 구성(구독 전환 `subsl` · 표준 + 구독 솔루션 `stdsub` · 투자 효과형 + 구독 `roisub`), 요구사항에 따라 다른 구성에 구독 솔루션 파트를 끼워 넣던 것(앱 조립기의 add-on).
  구독 요구 판정 규칙(레지스트리 `addon` — `app/web/src/domain/proposals/addons.js` `subscriptionNeed`)은 남아 있다 — Storyboard 의 다음 목차 후보와
  서버의 예전 목차 추천 · 이어 구성(`app/api/poc/subscription_addon.py`)이 읽는다(후자는 지금 화면에서 부르지 않는 흐름이다).

## 규칙
- 눈썹 + 제목 한 줄, 사진 · 아이콘 · 숫자 중심, 부제 · 각주 없음, 카드 왼쪽 색 띠 없음. 글 칸은 모두 글자 역할 크기(`typed.py`).
- 원문 사실만 쓴다. 결제 추론안(basis inferred)은 '협의안' 칩과 '확인할 것'으로만, 금액 · 할인율 · 비율은 쓰지 않는다.
- 패키지 품목은 공식 모델코드 → B2B 제품 DB 행(exact · series · 같은 분류 대표 행). 업종 44 은 공식 패키지 · 비슷한 패키지 · 업종 공간 기준 구성 · 오피스 패키지 순.
- 레지스트리가 바뀌면 `gen_module.py` → `build_content.py` → `compose.mjs check --render` → `render_check.py` → `node app/scripts/build_sample_scenarios.mjs`(샘플) → `node app/scripts/dedupe_scenario_images.mjs` → `app/scripts/layout_variants.mjs` → `app/scripts/layout_slot_modes.mjs` → `export_agent_data.mjs` 순서로 다시 만들고 `app/tests/subscriptions.mjs` · `app/tests/sample-scenarios.mjs` 로 확인한다.
