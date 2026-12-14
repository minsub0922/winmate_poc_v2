# 목차 템플릿 빌더

사이드바 **목차 템플릿** 화면이 쓰는 장(L_TOC_*)과 업종별 내용을 만드는 스크립트.

표준 제안서 템플릿은 업종별 표준 제안서 44종(`bs_std_<업종>`, `app/scripts/vertical_standard/`)을 그대로 쓴다.
다른 템플릿도 표준 제안서와 이름이 같은 목차(Overview · AI 업종 · 공간별 제안 · 업종 솔루션 · 도입사례 · Why Samsung)는
그 업종 표준 제안서의 장(L_VS_*)을 그대로 옮기고, 장 번호 · 간지 쪽 · 덱 이름 · 쪽 번호만 바꾼다.
여기서 만드는 것은 표준에 없는 목차의 장과 내용뿐이다.

| 결과물 | 만드는 스크립트 | 입력 |
| --- | --- | --- |
| `app/web/src/domain/templates/toc_layouts.js` — 장 67개(TOC_META · TOC_HTML · TOC_SLOTS — 목록에서 내린 장 포함) | `python3 build/toc/gen_module.py` | `layouts.py`(장 디자인) · `base.py`(+ `build/v25/std.py`) |
| `app/web/src/domain/templates/toc_content.json` — 업종 44개 내용 | `python3 build/toc/build_content.py` | `app/data/vertical_space_product.json` · `vertical_space_solution.json` + 아래 문구 |
| 위 JSON의 `pp` — 업종별 제품 제안서(대표 제품 · 관련 솔루션 · Value Prop 3 · 유관사례 2 · Spec) | `build/toc/product.py` (`build_content.py`가 부름) | 업종 표준 제안서 시나리오 · 채움, 제품 상세(USP · 기능 · 사양) · 제품 DB, 공식 도입사례 · 사례 사진 |
| `app/web/public/assets/toc/icons/<기능 id>.on/off.png` · `ui-*.png` · `cp-*.png` | `cd build/toc/icons && npm i && node make_icons.mjs && node make_ui_icons.mjs && node make_cp_icons.mjs` | `feature_icons.json`(기능 id → Lucide 아이콘, ISC) · 경쟁사 비교 기준 아이콘 35개(`make_cp_icons.mjs`) |

## 파트 · 구성 — 관리자 「전체 파트」 11개만 (2026-11-16 · 2026-12-01 · 2026-12-02 · 2026-12-08)

목차 템플릿의 파트(`toc_templates.js` `TOCS`)는 관리자 「전체 파트 확인하기」의 파트 11개뿐이다 — 사용자 지시 2026-12-01 "모든 파트는 앞으로 admin 에서 관리 ·
관리되고 있지 않은 파트는 다 삭제". 구성(`TOC_TEMPLATES`)은 이 파트만 쓰고, 샘플 버티컬 시나리오도 이 구성으로만 조립한다(`app/scripts/build_sample_scenarios.mjs`).
**새 파트는 더하지 않는다**(사용자 지시 2026-12-02 — 12-01 에 더했던 기대 효과 · 실행 계획 파트와 그 장 `L_TOC_EFFECT2–4` · `L_TOC_STEPS3–5` 는 없앴다).
고객 · 핵심 숫자 · 사업장 지역 같은 것은 시장 분석 (MI) 의 장으로 보여 준다.
2026-12-08 에 사용자가 이름으로 지시한 파트 하나를 더했다 — 크로스 버티컬의 **제품 제안 (CV)**(아래 「크로스 버티컬」).

| 파트(키) | 관리자 이름 | 장 |
| --- | --- | --- |
| `overview` | 제안 개요 | 표준 Overview 장 |
| `ua` | 시장 분석 (MI) | 표준 7세트 21장(+ 1-1 키워드형) 가운데 고른 것(정해진 흐름 없음 — 아래 「시장 분석 (MI)」) |
| `needs` | 가치 제안 (VP) | 표준 AI {업종} 장(니즈 매트릭스 + 핵심 제안 3) |
| `space` | 제품 제안 | 표준 공간별 제안 장(조감도 · 공간별 제품 · Map) |
| `spacecv` | 제품 제안 (CV) | 버티컬 조감도 → 버티컬별 제안(버티컬마다 한 장 — 건물 층별 투시도 + 공간 카드: 제품 컷 · key message, 투시도 모양마다 다른 구성). 크로스 버티컬 구성에서 제품 제안 자리 · 색 · 아이콘은 제품 제안과 같다 |
| `value` | 고객/공간 시나리오 | 조감도 → 활용 맵 → 공간별 시나리오 |
| `sol` | 솔루션 제안 | 표준 솔루션 장 |
| `svc` | 서비스 제안 | 삼성케어플러스 SAC · 비즈니스 + 구독 상품(갈래 — 고른 서비스에 따라) |
| `case` | 유관 사례 | 표준 도입사례 장 |
| `why` | Why Samsung | 표준 Why Samsung 장(내용 고정) |
| `pspec` | 제품 스펙 | `L_TOC_PSPEC` × 제품 수 |

| 구성 | 요구 유형 | 파트 |
| --- | --- | --- |
| 기본 제안 `basic` | 표준 | 제안 개요 → 가치 제안 → 제품 제안 → 솔루션 제안 → 서비스 제안 → 유관 사례 → 제품 스펙 |
| 상세 제안 `detail` | 표준 | 제안 개요 → 시장 분석 → 가치 제안 → 고객/공간 시나리오 → 유관 사례 → Why Samsung → 제품 스펙 |
| 기본 제안 (CV) `basiccv` | 표준 · 크로스 버티컬만 | 제안 개요 → 가치 제안 → **제품 제안 (CV)** → 솔루션 제안 → 서비스 제안 → 유관 사례 → 제품 스펙 |
| 표준 제안서 `std` · 확장형 `stdx` | 표준 | (제안 개요 \| 시장 분석) → 가치 제안 → 제품 제안 → 솔루션 제안 → 유관 사례 → Why Samsung → 제품 스펙 |
| 공간 가치형 `space` · 확장형 `spacex` | 표준 | (제안 개요 \| 시장 분석) → 고객/공간 시나리오 → 솔루션 제안 → 유관 사례 → Why Samsung → 제품 스펙 |
| 과제 해결형 `pain` | 교체 · 리뉴얼 | 시장 분석 → 가치 제안 → 고객/공간 시나리오 → 유관 사례 → Why Samsung → 제품 스펙 |
| 구축형 `build` | 신규 구축 | 제품 제안 → 솔루션 제안 → 유관 사례 → Why Samsung → 제품 스펙 |
| 제품 제안서 `prod` | 신규 구축 | 가치 제안 → 제품 제안 → Why Samsung → 제품 스펙 |
| 구독 제안서 `subs` | 서비스 제안 | 제안 개요 → 서비스 제안 → 제품 제안 → 유관 사례 → Why Samsung → 제품 스펙 |

- **제품 스펙은 모든 구성의 맨 끝**(`specLast`). 구성은 파트 4–10개(목차 장 `L_TOC_INDEX4–10`) · 모르는 파트를 쓰는 구성은 모듈을 읽을 때 걸린다.
- 구성에서 내용 없는 파트를 뺀 것은 변형으로 쓴다(`<구성>~<뺀 파트>` — `part_catalog.js` `tplOf`, 파트 4개 이상). 샘플 가운데 운영 효율 · 솔루션은 `spacex~value`, 첫 미팅 · 경영진은 `stdx~space.sol`.
- 종류마다 구성을 따로 두지 않는다(12-01 의 투자 효과형 `roi` · 경쟁 비교형 `compete` · 확산형 `scale` · 브리프형 `brief` 는 없앴다) — 경쟁 입찰 · 확산 · 첫 미팅의 차이는 시장 분석 (MI) 의 세트(SET 1–7)가 만든다.
- **삭제한 것**(2026-12-01): 목차 `tech` · `summary` · `cost` · `pilot` · `rfp` · `spec` · `bom` · `vp` · `vpd` · `pcase` · `subs` · `subpkg` · `subcare` · `subterm` · `subone` · `subx` · `subsol`,
  그 목차가 뼈대이던 구성(요구사항 대응형 `rfp` · 구독 전환 `subsl` · 투자 효과형 + 구독 `roisub` · 표준 + 구독 솔루션 `stdsub`), 요구사항에 따라 구독 솔루션 파트를 끼워 넣던 것(add-on).
  그 목차의 장(`L_TOC_TECH*` · `JOURNEY*` · `SUMMARY` · `KPI` · `TCO` · `PILOT` · `ROADMAP` · `RFP` · `SPEC` · `BOM*` …)은 레이아웃으로 남아 있다 — 이미 만든 제안서가 쓴다.
- 구성으로 예전에 만든 제안서는 목차 키로 견본 장을 찾는다(`services/layout-compose.js`) — 지금 구성에 없는 목차는 견본 없이 구성한다.
- 연결 샘플(`related`)은 그 구성으로 조립한 샘플 시나리오다(`app/tests/sample-scenarios.mjs` 가 원본 자료의 `tid` 와 맞는지 본다).

## 시장 분석 (MI) — 표준 7세트 21장 (2026-12-10)

사용자 지시 2026-12-10: "레이아웃에서 고정할 요소 채울 요소 잘 분리하고 레이아웃별 agentic flow 를 잘 설계해서 admin 에 적용해. 기존 mi 레이아웃은 다 제거하고 대체해."
설계: `docs/superpowers/specs/2026-12-10-mi-standard-layouts-design.md`. 시안은 2026-12-09/10 에 승인된 것(디자인 규칙: 바탕색 카드 · 장마다 큰 숫자 · 키워드 · 큰 사진 · 사람 중 하나,
그라데이션 · 구분선 · 보고서식 그래프 · 숫자 밑 부연설명 금지, 글자 역할 크기 최대 56, 머리말 · 쪽 번호 · 출처 줄만).

- **장**(`mi.py` — `layouts.py` `build()` 끝에서 `mi.build(reg)`): 세트 7 × 장 3, 7-2 는 업종 묶음에 따라 A 자가 자산형 · B 개발 · 시공형 하나, 1-1 은 근거가 모자랄 때의 키워드형이 하나 더 —
  레이아웃 22개 `L_TOC_MI11` · `MI11K` · `MI12` … `MI72A` · `MI72B`.

  | 세트(id) | 장 | 쓰는 때 |
  | --- | --- | --- |
  | SET 1 · Outside-In 표준형 `s1` | 1-1 산업 트렌드(· 키워드형) → 1-2 고객사 현황 진단 → 1-3 사업기회 이해 · 성공요건 | 처음 만나는 고객 · 기본 |
  | SET 2 · 전략 정렬형 `s2` | 2-1 비전 · 전략 체계 → 2-2 전략과제별 요구 역량 → 2-3 본 사업의 전략적 가치 | C-level · 전사 전략 과제 |
  | SET 3 · Pain-point 진단형 `s3` | 3-1 현장 As-Is 진단 → 3-2 원인과 영향도 → 3-3 To-Be 방향성 | 현장 과제가 분명한 운영 개선 |
  | SET 4 · 벤치마크형 `s4` | 4-1 업계 도입 현황 → 4-2 Best Practice 심층 → 4-3 고객사 Gap 분석 | 선도 사례 · 경쟁 비교 |
  | SET 5 · 정책 · 규제형 `s5` | 5-1 정책 · 규제 동향 → 5-2 고객 영향 · 요구사항 → 5-3 대응 전략 · 기회 | 법 · 제도 기한이 걸린 업종 |
  | SET 6 · 고객경험 혁신형 `s6` | 6-1 End-user 변화 → 6-2 고객 여정별 기회 → 6-3 경험 혁신 방향 | 이용자 경험이 핵심인 공간 |
  | SET 7 · 프로파일형 `s7` | 7-1 어카운트 프로파일 → 7-2 프로젝트 프로파일(A · B) | 특정 고객 · 현장(신축 · 리모델링) |

- **업종 견본**: 틀은 같고 업종 묶음 12개(HT · FB · RT · CU · OF · RS · ED · PB · MD · MF · FN · MA)마다 사진 · 인물 누끼 · 더미 고객 글만 바뀐다 — `mi_content.json` →
  `build_content.py` 가 `toc_content.json` 의 `mi`(호텔은 레이아웃에 구운 값이라 다른 칸만). 앱 `toc_templates.js` `miSheet` 는 그 값을 얹고 견본 고객 이름을 덱 고객 이름으로 바꾼다.
  인물은 배경 없는 실사 — 역할이 차림 · 소품으로 보이는 사람. 전신 · 상반신은 파일도 칸도 따로다(아래 「인물 칸」).
  `mi_content.json` 을 고친 뒤 MI 견본만 다시 쓰려면 `python3 build/toc/build_content.py --mi` — 다른 업종 자료(다른 작업이 고치는 중일 수 있다)는 그대로 둔다.
- **고정 · 채움**(`mi_spec.py` → `app/data/mi_layouts.json` · `mi_sets.json` · `slot_modes.json` 한 줄씩 · `layout_cells.json`): 칸마다 출처 —
  F 고정(레이아웃 글 · AI 안 씀 · 사람 편집 가능) · S 눈썹(덱 번호) · A AI 작성 · C 고객 입력(요구서 · 고객 자료에 적힌 것만) · R 시장 근거(감사 통과 근거만) · K 사례(고른 사례 기록) ·
  P 제품 · 솔루션 · X 코드 계산(출처 줄 · 개수), 그림 I 업종 사진 · KI 사례 사진 · PI 제품 컷 · 인물 칸 HF 전신 · HU 상반신.
- **인물 칸**(사용자 지시 2026-12-14 — "사람 이미지영역은 기존의 다른 사진 영역과 분리되어야해. 그리고 전신, 상반신도 구분하고 영역도 구분하는데 asset 도 구분이 명확히 되어야해.
  그리고 admin 에서 업종별로 보면 사람 이미지 영역을 텍스트가 침범하는 경우가 있는데 이러한 디테일이 부족한 부분들을 전부 찾고 해결해"):
  - 칸: 사진 칸 `data-slot="Photo"` 와 다른 종류 — `data-slot="Person" data-kind="person" data-body="full"`(전신) | `"upper"`(상반신). `mi.py` `person(…, body)`.
    22장에 전신 칸 7(1-1 · 1-1 키워드형 · 3-1 · 6-1 셋 · 6-3) · 상반신 칸 14(1-3 · 2-2 · 2-3 셋 · 4-3 · 7-2A 셋 · 7-2B 다섯).
    그림은 칸 안에 통째로(contain) 아래 가운데에 붙는다 — 칸이 그림을 자르지 않는다. 상반신 칸의 아래 끝은 카드 · 타일의 아래 끝(반듯하게 잘린 허리선이 거기 놓인다).
  - 자산: `app/web/public/assets/mi/people/full/<id>.webp`(전신 33) · `people/upper/<id>.webp`(상반신 27) · 사물 누끼는 `assets/mi/objects/`(인물이 아니다 — 인물 칸에 쓰지 않는다).
    상반신은 전신 원본에서 코드로 자른다(위에서 전신 키의 47% 안팎 · 좌우 여백을 걷음): `node build/toc/mi_people.mjs` → 표 `app/data/mi_people.json` · `app/web/src/domain/templates/mi_people.json`
    (`--check` 는 파일 · 표가 맞는지만). 앉은 사람 · 아이가 낀 가족 · 큰 소품을 함께 든 사람은 상반신으로 쓰지 않는다. 새 인물: 전신 파일을 `people/full/` 에 넣고 그 스크립트의 표에 한 줄.
  - 규칙: 전신 칸에는 전신 인물만, 상반신 칸에는 상반신 인물만(`mi.py` 가 견본의 폴더를 본다) · 업종 안에서 같은 사람은 한 번(7-2 A/B 는 서로 예외) ·
    좁은 타일(7-2B)에는 폭이 좁은 상반신(팔을 뻗은 사람은 작게 들어간다 — 시험이 칸 높이의 70% 미만을 잡는다).
  - 칸 모드 `img.person`(`mi_spec.py` → `slot_modes.json`) — 「인물 교체」: AI 사진 채우기는 인물 칸을 건드리지 않는다(앱 `evidence.js` `LOCKED_FIX` · `images.js` `STATIC_KINDS`,
    서버 `mi_flow.picture_slots` · 구성기 `pictures.type_slots`). 사람은 인물 고르기에서 그 칸 종류의 인물만 고른다 — 앱 `imagepick.jsx` `PersonPicker`,
    관리자 레이아웃 상세(`admin/layout_images.py` `related_people` — 사진 라이브러리를 섞지 않는다 · 청록 테두리 + 「인물 · 전신/상반신」 표식 · AI 잠금 버튼 없음).
    그릴 때(`Slide.jsx` `applyOverrides`)와 서버(`mi_flow.person_src`)도 칸 종류에 맞는 같은 사람의 파일로 맞춘다 — 다른 종류의 파일 · 예전 주소(`people/cut-*` · `people/person-*`,
    12-10 ~ 12-14 에 만든 제안서)가 와도. 인물은 늘 통째로(저장된 값이 cover 여도 자르지 않는다). PPTX 도 화면처럼 칸 아래 끝에 붙인다(`export-pptx.js` — 통째로 넣는 그림의 `object-position`).
  - 인물 영역과 글: 인물 칸은 어떤 글 칸과도 겹치지 않는다(1-3 의 인물 칸이 카드 전체였던 것을 오른쪽 영역으로). 인물 옆의 글은 자기 칸 폭 안에서 줄을 바꾸고 줄 수 한도를 갖는다.
    시사점 줄 묶음(`icard`)은 인물 영역 위에서 끝나고 줄 사이는 글이 길어지면 줄어든다(예전에는 호텔 견본의 줄 수로 구운 간격이었다).
  - 넘침 막기(모든 MI 장): 한 줄 칸 · 알약 · 숫자 줄은 글이 길어지면 자기 폭 안에서 말줄임으로 끝난다(`tx` 기본 `ell` · `chip` `maxw` · `num` · `ba` · `numcap` 의 `overflow-x: clip`) —
    이웃 칸 · 인물 · 카드 밖으로 나가지 않는다. 비면 자리째 숨는 칸(알약 · 도장 — `data-blank="hide"`): 글이 없으면 빈 바탕만 남지 않는다(앱 `styles.css` · 관리자 미리보기 문서 `admin/resources.py` 의 `:empty` 규칙).
  - 관리자 「전체 파트」 업종별 미리보기(`ua-sectors.js` `fillPreview`)는 여러 줄 값의 줄바꿈(`<br>`)을 살린다 — 걷어서 한 줄로 붙이던 것이 1-3 의 글이 인물 위로 올라간 원인이었다.
  - 검사: `node --test app/tests/mi-people.mjs`(자산 · 칸 · 견본 · 앱 규칙) · `node app/tests/mi-person-areas-ui.mjs`(업종 12 × 장 21 을 관리자 미리보기 · 앱 두 방식으로 그려서 잰다 —
    글이 인물의 불투명 화소 위 · 인물 칸 안 · 다른 글 위 · 칸/카드/장 밖에 없고, 채우는 칸을 가장 긴 글로 채워도 같다) · `node app/tests/mi-person-picker-ui.mjs`(앱 인물 고르기 · 그리기 · PPTX) ·
    `pytest app/tests/test_mi_flow.py admin/tests/test_layout_images.py`. 흐름 전체는 `pytest app/tests/test_mi_flow_production.py`(운영 엔진을 가짜 모델로 끝까지) ·
    `app/tests/test_layout_capacity.py`.
- **흐름**(관리자 「레이아웃 관리」 → 흐름 — `app/api/layout_flows.py` `_mi_flow`): 모으기 → 묶기(bind) → 시장 근거 조사(research, 근거가 있는 장만) → 쓰기 → 줄이기 →
  숫자 출처 확인(figures) → 그림 → 검수 → 잠금 → 최종 점검. 서버 구성기에서 도는 곳은 `app/api/poc/mi_flow.py`(운영 엔진의 맨 바깥 훅):
  - 장을 세우는 칸(`need`)의 출처가 모자라면 그 장을 빼거나(파트 노트) 1-1 → 1-1 키워드형. 쪽 번호를 매기기 전에 정한다. 파트의 MI 장이 모두 빠지면 1-1 키워드형 한 장.
  - 시장 근거는 덱 계획과 나란히 근거 묶음(`market_research.collect`)을 모아 장마다 나눠 건다(값은 검증된 표기 그대로 · 칸마다 근거 · 한 근거는 덱에서 한 번).
  - 사례 칸은 모두 그 카드의 사례 기록에서 코드가 넣는다(모델에게 가지 않는다) — 고객 이름 · 결과 숫자 · 그 숫자의 이름 · 배경 · 적용한 것. 결과 숫자는
    **그 고객에게서 나온 결과만**(`case_figure`: 절감 · 상승 · 「30분→23분」 · 「8일 만에 완판」 같은 말이 붙고, 자사 시험 · 사양 · 수용 인원이 아닌 것).
    지금 사례 218개 가운데 결과 숫자가 있는 사례는 8개, 둘인 사례는 하나다 — 2-3 · 4-2 · 6-3 은 그런 사례를 고른 제안서에서만 선다.
  - 채운 뒤(`after_fill` — **두 번**: 쓰기 뒤, 그리고 파트의 맨 마지막 = 파트 검수의 고침 · 최종 점검 뒤): 고객 숫자 칸은 고객이 적은 숫자만, 그 숫자는 고객이 쓴
    단위 · 그 숫자 곁의 말과 함께(`_customer_rows` — 「320개 매장」이 「연 매출 320 억 원」으로 서지 않는다) · 고객 글 칸은 내용 낱말의 절반 이상이 요구서에 있는 말
    (`supported`) · 인용(현장의 말 · 대표 메시지 · 비전 문장)은 요구서의 문장 그대로 · 근거 · 계산 칸의 숫자는 잠근 값만 · 값이 빈 줄의 단위(고정 단위도) · 이름은 함께
    비움(명세의 `rows` · `pairs`) · 셈하는 칸(5-2 의 건수)은 쓴 줄을 세어 채움 · 서로 달라야 하는 이름이 되풀이되면 비움. 정한 칸은 닫아(잠금 + 뒤 단계의 칸 목록에서 뺌)
    뒤 단계가 다시 채우지 못한다 — 출처 확인이 마지막에 쓰는 단계다. 쓴 뒤 장을 세우는 칸이 비었으면 파트 노트 · 확인할 점으로 알린다.
  - **글 길이 = 실제 화면에서 잰 양**(`app/data/layout_capacity.json` ← `node build/toc/mi_capacity.mjs`, 읽는 곳 `app/api/layout_capacity.py`): 앱이 그리는 그대로
    Chrome · WebKit 에서 칸마다 [한 줄의 양, 줄 수, 혼자일 때의 한도]를 재고(모든 칸을 한꺼번에 한도까지 채워도 잘림 · 겹침 · 카드 밖 · 인물 칸 침범이 없는 값),
    같은 줄에서 너비를 나눠 쓰는 칸 묶음(rows)을 적는다. 쓰는 모델에게 주는 한도(`compose_grounding.slot_budget`) · 「이 글이 들어가는가」(`fits_slot`) · 마지막에
    넘치는 글 줄이기(`mi_flow._fit` — 낱말 경계, 줄인 칸은 확인할 점)에 쓴다. 역할의 「N자 이내」는 `mi_spec.py` 가 이 한도를 넘지 않게 맞춘다.
    **장(mi.py)을 고치면 다시 잰다** — 순서: `gen_module.py` → `mi_spec.py` → `mi_capacity.mjs` → `mi_spec.py`. `node build/toc/mi_capacity.mjs --check` · `app/tests/mi-capacity.mjs` 가 낡은 표를 잡는다.
  - 근거 값은 그 값이 서는 자리와 뜻이 맞을 때만 건다(4-1 「지금」= 최근 3년의 도입 수치 · 「전망」= 앞으로 올 해 · 5-1 「기한」= 의무가 시작되는 앞날(`due_date`) ·
    6-1 「행동 지표」 · 「기대 수준」 · 「이용자 구성」= 뜻이 맞는 수치 · 6-2 결정적 순간의 수치). 법 이름은 근거의 인용에서 읽는다(`law_name`). 값 곁의 이름은 근거의 말.
    검증한 근거 없이 쓴 칸이 있으면 그렇다고 알린다(`mi.unverified`).
  - 인물 칸은 사진으로 바꾸지 않는다. 곁의 글이 말하는 사람(7-2 이해관계자 · 6-1 이용자 유형 — 명세 imgs 의 `of`)에 맞는 인물을 인물 목록의 역할로 코드가 고르고
    (`pick_person`, 한 장에 한 번), 그런 글이 없으면 업종 견본의 사람(칸 종류에 맞는 파일로). 제품 컷은 곁의 글이 말하는 종류의 고른 제품(`pick_product`). 사례 사진 칸은 그 칸의 사례.
  - 출처 줄은 코드가 쓴다(근거의 발행처 · 연도 / 삼성전자 구축 사례 / 고객 요구서, 숫자가 없으면 「고객 요구서 · 당사 정리」). 정리 단계(`layout_cleanup.js`)는 MI 장의 출처 줄을 지우지 않는다.
- **쓰는 곳**: 구성의 `ua` 목록(`detail` = 1-1 · 1-2 · 1-3 · `stdx` = 7-1 · 1-1 · 4-3 · `spacex` = 3-1 · 6-1 · 6-2 · `pain` = SET 3), 샘플(`app/data/sample_scenarios.json` `ua` = 세트 id 또는 장 목록 —
  세트 일곱이 모두 쓰인다, 실제 고객 샘플은 1-1 키워드형만). 옛 장 종류 · 흐름 셋 이름(`prof` · `site` · `rival` …)은 `uaKinds` 가 새 장으로 읽는다.
- **은퇴**(`layouts.py` `retired` + `layout_cleanup_manifest.json` `removed` 44): 예전 MI 장 10종(`UAPROF` · `UAREGION` → 7-1, `UAPAIN` → 3-1, `TRLINE` · `TRSHARE` · `TRSTAT` → 1-1,
  `TRKEY` → 1-1 키워드형, `CPSCORE` · `CPWIN` · `CPPOS` · `CPMATRIX` · `CPMAP` → 4-3)과 사진형 MI 34장(`L_PH_MI*` · `L_PH_MS_C` · `L_PH_TR_A`). HTML 은 남아 저장된 제안서가 그대로 그린다.
- 장을 더하거나 고치면: `mi.py` `SHEETS` → `gen_module.py` → `mi_spec.py`(명세 · `mi_layouts.json` · `mi_sets.json` · slot_modes 한 줄 · layout_cells) →
  `node build/toc/mi_capacity.mjs`(칸 용량 다시 재기) → `mi_spec.py`(글자 수 안내를 한도에 맞춤) → `build_content.py --mi`(업종 견본) →
  `layout_cleanup_manifest.json` `protected` → `export_agent_data.mjs` · `app/api/poc/knowledge.py` 의 기대 개수 → 샘플(`build_sample_scenarios.mjs`).

## 크로스 버티컬 — 제품 제안 (CV) (2026-12-08)

사용자 지시: "크로스 버티컬 요구사항을 위한 template … 요구사항을 기반으로 추출되는 업종이 하나 이상인 경우 … 매우 보수적으로 … 비슷한거 여러개는 안돼. 복합단지 라던지 백화점,병원,호텔 …
먼저 기본 제안만 제공 … admin 에 제품 제안(CV) 파트 … 버티컬 조감도(건물 여러 채를 하나의 조감도로 · 우측에 버티컬 별 공간 리스트업) → 버티컬별 제안(왼쪽 건물 투시도 · 우측 공간별 제품 + 공간별 key message 만)".

- **규칙**: `app/web/src/domain/templates/cross_vertical.js` — 조합 키(버티컬 id 를 `-` 로 이은 글, 첫 id 가 대표 버티컬) · 비슷한 업종 묶음(관리자 MI 묶음 + 외식은 매장 묶음) · 보수적 판정 `verifyCross`(모델이 낸 후보를 코드가 거른다:
  원문에 글자 그대로 있는 근거 · 그 업종의 시설 이름 · 부속 시설 제외 · 묶음마다 하나 · 2–4곳) · 모델에게 물을 만한가 `mayBeCross`(원문에 서로 다른 묶음의 시설 이름이 둘 이상일 때만) · 장 나누기 `crossSheets`.
- **장**: `cv_bird(n)` → `L_TOC_CVBIRD_2–4`(버티컬 n곳 — 큰 조감도 칸 `img` + 오른쪽 버티컬마다 `v<j>` 이름 · `v<j>c` 공간 수 · `v<j>s` 공간 목록) · `cv_prop(모양, k)` → `L_TOC_CVPROP_<T|S|W><k>`(그 그림의 공간 k곳 — 층별 투시도 `img` · `v` 버티컬 표식,
  줄마다 `n<i>` 번호(= 투시도의 핀) · `s<i>` 공간 · `m<i>` key message · `p<i>_<q>` 컷 + `pn<i>_<q>` 이름 넷). 제품 설명 칸은 없다. 그림 칸 종류는 `plan`(앱이 사진으로 바꾸지 않는다). 공간이 6곳을 넘는 버티컬은 건물의 층 묶음대로 두 장.
- **버티컬별 제안 — 그림 · 장 · 구성(2 · 3차 지시 2026-12-08)**: 2차 "버티컬별 제안 쪽 레이아웃이 너무 별로야. 조감도 영역을 좀 늘리고 우측은 기존 공간별 제안처럼 ui 디자인해 …
  키 메시지를 좀 잘보이게해 … 공간 조감도의 형태에 따라도 레이아웃 구성이 좀 바뀌게해(거의 정사각형 · 가로로 3개가 배치돼서 긴 경우)" · 3차 "버티컬별 제안에 투명하게 표시된 공간은 뭐지?
  모든 공간에는 제품배치가 있고 그래서 우측에 다 소개가 되어야해. 누락된게 많아. 그렇지 않다면 기존 건물 조감도내의 공간 조감도 자체를 먼저 개선해."
  - 그림(`render.mjs`): 외벽 없이 층마다 공간 조감도만 쌓는다(비치게 남긴 외벽 · 차양 · 간판이 반투명 막과 떠 있는 판으로 보였다). 방마다 공간 번호 핀(같은 공간이 방 여럿이면 방마다 같은 번호).
    투명 여백을 잘라 그림마다 실제 크기를 표에 적는다.
  - 장(`vertical_cv.json` `v[vid].sheets`): 층에 그려진 공간이 6곳 이하면 건물 전체 한 장(`cut`), 넘으면 아래층부터 이은 층 묶음마다 그 층만 그린 장(`cut1` · `cut2` — 다른 층을 흐리게 남기지 않는다).
    장의 공간 = 그 그림에 그려진 공간 전부(두 묶음의 층에 다 있는 공간은 두 장 모두 — 백화점 3 · 청사 3). 44곳 → 52장(한 장 36곳 · 두 장 8곳), 공간 2–6곳.
  - 구성: 모양 = 그 장 그림의 가로 : 세로 — `cross_vertical.js` `cvShape`(문턱은 `layouts.py` `CV_TALL, CV_WIDE` 와 같다). `T` 세로형(< 0.9 — 3층 묶음): 왼쪽 그림 460 · 오른쪽 카드 /
    `S` 정사각형(2층): 왼쪽 그림 480 · 오른쪽 카드 / `W` 가로형(≥ 1.7 — 한 층): 위에 그림 띠(1152 폭) · 아래 카드가 나란히(공간 5곳은 카드 안 제품을 목록으로). 레이아웃은 실제로 나오는 조합만:
    `T4 T5 · S3–S6 · W2–W5`(`CV_PROP_SET` — 없는 조합은 같은 공간 수의 다른 구성 → 가까운 공간 수). 공간 카드는 표준 공간별 제안 장(`L_VS_SPACE_P*`)의 말투 — 회색 카드가 한 공간을 감싸고,
    key message 는 연한 파랑 칸에 굵게(안쪽 여백은 같은 색 테두리 — padding 이면 말줄임으로 숨긴 다음 줄이 비친다), 제품 컷은 흰 칸 + 이름.
  - 내용: 견본은 업종 내용(공간마다 표준 배치 제품 · 한 줄 장면). 실제 제안서는 모든 공간에 고객이 고른 제품(제품군이 맞는 것)을 앞에 · 그 공간의 표준 배치 제품을 뒤에(`services/cross-vertical.js` `crossPlanFor`),
    key message 는 고른 제품이 놓인 공간만 모델이 쓰고 나머지 · 못 받은 공간은 그 공간의 한 줄 장면. 제품이 넷보다 적은 공간의 남는 칸: 견본은 칸째 숨겨 굽고(`visibility: hidden`),
    앱은 keep 없는 빈 그림으로 칸 바탕까지 지운다(`toc_templates.js` `sheet().drop`). 견본(관리자 카드에 나란히)은 장마다 다른 버티컬 — `CV_PROP_V`.
- **그림**: `node app/scripts/vertical_cross/render.mjs` — 버티컬 44곳의 건물 외관 · 층별 투시도와 표본 조합의 조감도(`app/web/public/assets/vertical-cv/` · 표 `vertical_cv.json`). 실제 제안서의 조합은 앱이 같은 코드(`cross_bird.js`)로 그 자리에서 그린다.
- **조립**: `toc_templates.js` `crossPartSheets(plan)` 하나로 견본(업종 내용 — `B.spacecv`)과 실제 제안서(고른 제품을 버티컬의 공간에 놓은 plan — `crossPartFor`, `services/cross-vertical.js`)를 모두 짠다.
  구성은 조합 키로 조립한다(`ensureTocScenario('basiccv', 'rt_mall-ht_large-md_tertiary')`) — 나머지 파트는 대표 버티컬의 장. 버티컬 하나를 주면 표본 조합(`CROSS_SAMPLES`)의 덱.
- **서버**: 이 파트는 앱이 조립해 보낸 그대로 쓴다(`fixed_content.json` `assembled` → composer `assembled_part` · `assembled_sheet`): 글 · 그림을 다시 고르지 않고 쪽 · 장 번호 · 꼬리말만 맞춘다. 내용 고정(자물쇠)은 아니다.
- **등록한 곳**: `slot_modes.json`(손으로 13줄 — 이름 · 번호 · 목록은 고정, 제품 이름 · 컷은 제품 칸, 제목 · key message 는 AI 칸. 칸 번호는 공간 수마다 모양과 상관없이 같다) · `layout_count_groups.json`(cross-bird · cross-prop-t · -s · -w) · `layout_cleanup_manifest.json` `protected` ·
  `export_agent_data.mjs` · `knowledge.py` 기대 개수(레이아웃 999 · 쓰는 레이아웃 371). `layout_cells.json` · `layout_decisions.json` 에는 넣지 않았다(서버가 이 장을 쓰지 않는다).
- 검사: `node --test app/tests/cross-vertical.mjs` · `node app/tests/cross-vertical-ui.mjs` · `pytest app/tests/test_compose_cross_sheets.py` · `node --test admin/tests/part-flows.mjs`.

## 고객/공간 시나리오 · 서비스 제안 (2026-11-17)

- 상세 제안 = Overview → 당사의 이해(업종 트렌드) → AI {업종} → **공간별 가치 제안(목록 이름 고객/공간 시나리오)** → 도입사례 → Why Samsung → Spec. 기본 제안 = Overview → AI {업종} → 공간별 제안 → {업종} 솔루션 → **서비스(목록 이름 서비스 제안 — 구독은 이 파트의 갈래)** → 도입사례 → Spec.
- 고객/공간 시나리오 장: `scn_set(m)` → `L_TOC_SCN_S2` · `S3`(공간별 시나리오 — 공간 m곳, 3차 지시로 다시 그림: 칸 ph<i> 사진(268 높이) · sp<i> · sp<i>n · pc<i>_<j>(제품 컷 3 — 96 · 2곳 장 108, 사진 아래 밝은 띠 위) · pn<i>_<j>(그 컷에 겹친 제품 이름) · sc<i>(그 공간의 시나리오, 공간 사이 → 화살표) / 솔루션 · 서비스 구분 없는 줄 6(두 칸씩 3줄) — un<r> 이름 · ui<r>_<k> 기능 아이콘(5, 배경 없는 선 아이콘 + 밑줄: `<fid>.line-on.png` · `.line-off.png`, `build/toc/icons/make_line_icons.mjs`) · ul<r>_<k> 밑줄 아래 기능 이름(`app/web/src/domain/templates/feature_labels.json` — 기능 262개의 짧은 이름, 앱 · 구성기 · 이 생성기가 같이 읽는다). 어느 공간에서 쓰는지는 적지 않는다), `scn_map(n)` → `L_TOC_SCN_MAP2–10`(줄 8 × 공간 n — 칸 cn/cs/cp<j> · rk/rn/rt<r> · rc<r>_<j>). 빈 줄 · 빈 칸은 글 · 그림이 없으면 보이지 않는다. 한 공간만 쓰는 장(예전 `scn_space` · `L_TOC_SCN_P0–P4`)은 2차 지시로 없앴다. 장 고르기: `app/web/src/domain/templates/scenario_plan.js`.
- 예시 자료: `build_content.py` 가 공간마다 `id` · `pr`(제품 이름 · 컷 · 한 줄, 4개까지) · `us`([솔루션 · 서비스 id, 그 공간에서의 장면, 그 공간에서 쓰는 기능(아이콘 있는 것)]) · `ss`(짧은 장면 — 통합 시나리오 예시)를 `toc_content.json` 의 `v.<업종>.sp[]` 에, 업종에서 쓰는 기능을 `v.<업종>.fx` 에, 이름 표를 `sx`(id → [이름, sol | svc])에 쓴다. PIL 이 없으면 빈 `PIL` 모듈을 PYTHONPATH 에 두고 돌린다(product.py 가 prod.py 를 부른다 — 이 생성에는 그림을 만들지 않는다).
- 새 장을 더하면 `slot_modes.json` 에 손으로 칸 구분을 넣고(`L_TOC_SCN_*` 은 lock mostly · 제품 칸 · 솔루션 칸 · 고정 머리 글), `app/scripts/export_agent_data.mjs` 의 기대 개수를 맞춘 뒤 KB 를 다시 낸다(2026-12-02: 레이아웃 986 · 쓰는 레이아웃 358 · 샘플 74 → 2026-12-08: 레이아웃 995 · 쓰는 레이아웃 367 → 2차(버티컬별 제안을 모양별 15장으로): 1004 · 376 → 3차(실제로 나오는 모양 × 공간 수 10장): 999 · 371 · 샘플 74).

## 장 (L_TOC_*)
- 서비스(내용 고정, 2026-11-16) — `L_TOC_SVC_SAC`(삼성케어플러스 SAC: 유지보수 · 전문세척 · 스마트 케어) · `L_TOC_SVC_MOBILE`(삼성케어플러스 비즈니스: 보증 · 수리 · 관리). 내용은 `app/data/vertical_space_solution.json` solution_catalog `svc_sac` · `svc_mobile`. 서비스 파트(`svc`)가 있는 구성은 업종 솔루션 파트에서 표준 서비스 장(`L_VS_SOL_SVC*`)을 빼고 간지를 다시 만든다. 레이아웃 서버 구성기는 `svc` 파트를 Why Samsung 처럼 고정 파트로 쓴다(`auto.py` `FIXED_TOCS`).
- 목차 사진 카드 4–10 — 샘플 시나리오(구독 도입)도 쓰는 장이라 글자 역할을 구워 넣는다(`typed.py` — 표준 장 L_VS_*와 같은 눈썹 14 · 제목 32 · 바닥 12, 칸마다 `data-type-role`) · 핵심 기술(솔루션 1–4 × 키워드 3) · 공간별 가치 제안 여정(공간 1–3 × 솔루션 1–2, 이 장에서 쓰는 기능만 색)
- 시장 분석 (MI) — 표준 7세트 21장 `L_TOC_MI*`(위 「시장 분석 (MI)」). 예전 고객사 분석 · 업종 트렌드 · 경쟁사 비교 장은 은퇴(이미 만든 제안서에서만 그려짐)
- (은퇴 2026-12-10) 경쟁사 비교 3장(`content_compete.py` — `CPSCORE` · `CPWIN` · `CPPOS`)은 시장 분석 (MI) 4-3 Gap 분석으로 대체
- (옛 목차의 장 — 이미 만든 제안서에서만) 제안 요약 · KPI 전후 · 비용 · 구매(TCO) · 파일럿 · 확산 · 4단계 로드맵 · 요구사항 대응 · 제품 사양 · 구성 · 수량(공간 3–8) · 핵심 기술 · 여정
- 제품 제안서 — Value Props(가치 3 카드: 사진 · 출처 칩 · 번호 · 제목 · 한 줄) · Value Prop 상세(제품 사진 + 가치 한 줄) · Spec(핵심 숫자 3 + 사양 8)
  (Value Props · Value Prop 상세 장은 은퇴한 목차의 장 — 지금 제품 제안서는 AI {업종} → 유관사례 → Why Samsung → Spec)
- 목차를 여는 간지는 표준 제안서 간지(L_VS_DIV_R1–6) — 이 장에서 다루는 것 줄 수만큼

## 문구 (사람이 쓴 것)
- `content_common.py` — 제품 분류 표시 이름 · 컷 · 한 줄, 솔루션 이름 · 소개, 기능 그룹 키워드
- `content_groups.py` — 업종(그룹 20개)별 당사의 이해(트렌드 4종 · 고객 현황 · 경쟁 비교) · 요구사항 · KPI · 파일럿 · 실행 계획
- `content_v1..5.py` — 업종(44개)별 니즈(대표 공간 · 제품 분류) · 과제 3 · 여정
- `space_photos.json` — 공간 사진 (앱 사진 묶음 주소). 표준 제안서 공간별 장(L_VS_SPACE)의 왼쪽 공간 사진도 이 표를 쓴다(`app/scripts/vertical_standard/build.py`) — 바꾸면 두 빌더를 다시 돌린다. Why Samsung 고정 장에 든 사진은 쓰지 않는다(덱 안에서 겹침)

## 규칙
- 구성은 관리자가 정한 파트 그대로다 — 요구사항에 따라 파트를 끼워 넣지 않는다(구독은 서비스 제안의 갈래 — `build/subs/README.md`).
- 같은 목차 이름이면 어느 템플릿에서든 같은 장. 표준 제안서와 같은 이름이면 표준 제안서 장 그대로(공간별 가치 제안의 조감도도 표준 조감도 장).
- 새 장에는 부제 · 각주 · 작은 설명 글을 넣지 않는다. 제목 한 줄 + 사진 · 아이콘 · 숫자.
- 개수가 바뀌는 칸만 변형을 둔다(목차 4–10 · 활용 맵 공간 2–10 · 공간별 시나리오 2–3).
- 제품 제안서: 업종 표준 제안서의 대표 제품 하나(업종마다 먼저 고르는 분류 `PREF`, 사양 8줄 이상) + 그 제품과 같은 공간에서 쓰는 표준 솔루션.
  - Value Prop 3 — 제품 + 솔루션이 셋이면 하나씩, 솔루션이 하나면 제품 가치 둘, 없으면 제품 가치 셋, 셋보다 많으면 솔루션을 둘로 추림. 솔루션 이름이 든 제품 가치는 쓰지 않는다. 제목은 간지 한 줄(290px)에 들어가는 길이.
  - 가치마다 상세 장 하나 이상 — 첫 제품 가치는 표준 공간 장(그 제품이 놓인 공간), 다음 제품 가치는 제품 사진 + 한 줄, 솔루션 가치는 표준 솔루션 장 + (제품과 함께 쓰는 공간이 있으면) 그 장면(쓰는 기능만 켬). 간지 줄 하나 = 가치 하나.
  - 유관사례 2 — 같은 제품군 공식 사례(사진 4장 이상), 이 제품 · 같은 업종 · 이 업종 표준 사례 순. 간지 한 줄은 두 사례 모두 이 제품을 쓸 때만 제품 이름, 아니면 제품군(`CASE_FAM`).
  - Spec — 사양 8 + 숫자 3. 괄호 단위는 값으로(`배터리 용량 (mAh)` 390 → 390 mAh), 최소/정격/최대는 정격(최대), 같은 이름 · 포장 · 대기 전력 · 설치 배관/배선 · 모델 코드 · 있음/없음 · 단위 없는 숫자는 뺀다.
- 화면: 목차는 Storyboard 목차 버블(`components/part-bubble.jsx`)을 쓴다 — 유형 아이콘 원 · 순서 · 이름 · 점선. 목록 · 팝업에서는 작은 버블(`.pb-mini`)로 비중을 줄이고 템플릿 이름을 크게. 카드 = 목차마다 한 칸(작은 버블 + 그 목차의 대표 장, 칸 순서 = 목차 흐름 = 덱 순서). 템플릿 카드에 왼쪽 색 띠를 두지 않는다.
- 상세 팝업: 헤더 오른쪽 드롭다운으로 업종(그룹별 44, 찾기 · ↑↓ · Enter · Esc)과 이 양식이 다루는 기존 샘플을 고른다. 그 아래 작은 목차 버블 흐름 한 줄(지금 보는 목차는 유형 색 바탕, 누르면 그 목차 첫 장) → 왼쪽 장 썸네일 세로 목록(목차마다 작은 버블 머리) + 오른쪽 큰 장(← → 로 넘기기, 누르면 크게 보기). 업종을 바꿔도 같은 목차 자리에 머문다.
- 표준 장을 옮겨 쓸 때 장 번호(눈썹 · 간지 · 역할 이름의 'NN')는 이 덱의 목차 번호로 바꾼다.
- 조립: `app/web/src/domain/templates/toc_templates.js` — `ensureTocScenario(템플릿, 업종)`이 시나리오를 시나리오 레지스트리(SC · FILLS · STORY)에 올린다(표준 제안서는 `bs_std_<업종>` 그대로). 검사: `node --test app/tests/toc-templates.mjs`.
