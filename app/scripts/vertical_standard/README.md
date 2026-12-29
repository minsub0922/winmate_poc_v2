# 업종별 표준 제안서 생성기 (샘플 버티컬 시나리오 · 표준 제안서 44종)

`app/data/vertical_space_product.json`(버티컬 44 · 공간 234 · 제품군)과 `app/data/vertical_space_solution.json`(솔루션 23)을 기준으로
버티컬마다 표준 제안서 한 벌(`bs_std_<버티컬 id>`)을 만든다. 목차는 6장으로 고정이고 장 구성도 같으며, 업종마다 내용 · 공간 수 · 솔루션 수만 다르다.

| 장 | 구성 |
|---|---|
| 표지 · 목차 | L_C01 표지(사진 한 장) · L_VS_TOC(6장 사진 카드) |
| 01 Overview | 간지 · Device · Solution · Service 도식 |
| 02 AI 업종 | 간지 · 니즈 · 기술 · 제안 3열(열 이름 줄 없음 · 고객 니즈 쪽 사진 없음, 제안마다 색 카드) · 핵심 제안 상세 3장(줄마다 [세부 제안 + 제품/솔루션 이미지] 한 칸 \| BEFORE → AFTER, 전 · 후에는 그 문장의 상황을 보여 주는 사람) — 아래 「가치 제안 (VP) 네 장」 |
| 03 공간별 제안 | 간지 · 조감도(공간 6개 이하 = 공간 조감도, 넘으면 표준 건물 조감도) · 공간마다 한 장(왼쪽 공간 사진 · 오른쪽 위에서 아래로 대표 제품 이름 → key message → 제품 특징 영역(제품 컷 + 특징 2)) · `{업종} Map` |
| 04 솔루션 | 간지 · 그 업종에 매칭된 솔루션마다 한 장 — 솔루션마다 레이아웃이 다르고(23종) 업종끼리는 같음 |
| 05 도입사례 | 간지 · 그 업종의 삼성 공식 도입사례 2건(같은 레이아웃) |
| 06 Why Samsung | 간지 · 5장(모든 업종 같은 내용) · SAMSUNG 마감 |

모든 장에서 페이지 번호 위 각주(*)는 쓰지 않는다.

카드 · 강조는 선이 아니라 면으로 만든다 — 테두리(border) · 왼쪽/위 강조선 · 제목 밑줄(언더바) · 항목 사이 구분선을 쓰지 않고, 흰 장에서는 연회색(`SURF`) 카드, 회색 카드 안에서는 흰 칸, 강조는 연한 파랑(`TINT`) · 제안별 색(`ACC`) 면으로 나눈다. 순서를 잇는 화살표 · 연결선(조감도 핀 · 흐름)은 선으로 둔다.

공간별 장(L_VS_SPACE) 칸: 글 0 장 표식 · 1 공간 이름 · 2 key message(이 공간에서 대표 제품이 하는 일 — `scene_match` 문장, 예전 머리 부제 자리) · 3 '대표 제품' · 4 제품 이름 · 5~8 특징 2개(제목 · 설명), 사진 0 제품 컷 · 1 공간 사진. 칸 번호는 바꾸지 않는다(저장된 제안서 · 목차 템플릿 제품 제안서가 번호로 읽음). 공간 사진은 목차 템플릿과 같은 표 `build/toc/space_photos.json`(공간 id → 사진)에서 고르고, 같은 덱의 표지 · 목차 · 간지 사진 후보에서는 빼며 도입사례 장에서는 사진이 모자랄 때만 뒤에서 쓴다.

## 파일

| 파일 | 내용 |
|---|---|
| `paths.py` | 저장소 루트 · 중간 산출물 폴더 `output/vertical-standard/`(git 제외) |
| `layouts.py` · `sol_layouts.py` · `why_layouts.py` · `gen_layouts.py` | 레이아웃 59종(L_VS_*) → `app/web/src/domain/templates/vertical_std_layouts.js` + 칸 스키마 `schema.json` |
| `content_a.txt` ~ `content_e.txt` | 업종별 문구(AI 업종 이름 · 니즈 3 · 기술 · 제안 · 상세 2×3). 줄 형식은 `build.py`의 `parse_content` — 상세 줄(`S`)의 마지막 칸이 장에 싣는 메시지(설명과 단계 2를 합친 한 문장), 단계 1 = BEFORE · 단계 3 = AFTER |
| `vp_people_import.mjs` · `vp_people_rows.json` | 상세 장의 BEFORE · AFTER 사람 — 연출 컷(`app/web/public/assets/vp/people/upper/`) · 표(`app/data/vp_people.json` · 화면용 요약 `templates/vp_people.json`) · 업종 × 제품/솔루션 사례(`templates/vp_cases.json`) · 표준 덱 44종의 줄마다 고른 컷. 저장소 밖 작업 폴더의 결과를 들여온다(`--check` 는 저장소 파일끼리만 본다) |
| `prod.py` · `sols.py` · `polite.py` | 제품군 → 대표 제품 · 사진 · 특징 / 솔루션 문구 · 이미지 / 문장 끝 합니다체 |
| `scene_match.py` | 공간마다 대표 제품과 그 아래 한 문장을 함께 고름 — 공간 시나리오 문장이 실제로 말하는 기기(호텔 TV · E-Paper · 태블릿 · 냉난방 …)를 대표 제품으로 삼아 제품과 문장이 어긋나지 않게 하고, 맞는 문장이 없는 공간(234곳 중 15곳)만 제품 기준 문장으로 채움. 업종 · 공간에 따라 특징 설명의 대상(객실 · 병실 · 호실, 회의 · 수업)도 맞춤 |
| `build.py` | 덱 44종 → `app/web/src/domain/templates/standard_vertical_scenarios.json`(scenarios · fills · story · customers) |
| `bird_forms.py` · `bird_render.mjs` | 공간 조감도(공간 6개 이하 36종): 공간마다 방 하나 · 그 공간 제품군의 3D 제품 → `app/web/public/assets/vertical-std/<버티컬>.webp`(번호 핀) + 같은 폴더 `<버티컬>.scene.json`(시트 팝업에서 3D로 돌려 볼 장면) + 핀 좌표 표 `app/web/src/domain/templates/vertical_std_bird.json`(시트의 가운데 형태 · 화살표 — `bld_render.mjs`도 같은 표에 씀). `OUT=<폴더>`를 주면 셋 다 그 폴더에만 쓴다 |
| `bld_forms.py` | 표준 건물 조감도(공간 7개 이상 8종)의 층 배분 — 공간마다 6.8×5.78m 한 칸(공간 템플릿과 같은 크기), 공간 중복 없음, 층당 2~5공간, 위층은 아래층보다 크지 않게 |
| `studio_scene.mjs` · `bake_std.mjs` · `gen_std_presets.py` | 덱의 방 배치 → 공간 조감도 장면(`studioScene` — 그 버티컬 공간 템플릿과 같은 성격 · 용도로 조립, 2026-12-23) · 층 굽기 → 건물 조감도 모듈의 `bake-standard.js`(층 데이터, 스크립트가 바로 쓴다) · `presets-standard.js`(시작 창 「표준 건물 조감도」) |
| `bld_render.mjs` | 표준 건물 조감도 이미지(층을 띄워 펼친 보기 · 층 이름표 · 번호 핀) → `public/assets/vertical-std/<버티컬>.webp` |
| `space_sheets.py` | 공간별 대표 제품 장 4종(`L_VS_SPACE_1` · `2` · `3` · `4` — 한 장에 제품 1 · 2 · 3 · 4개) · 업종 Map 7종(`L_VS_MAP_2` … `8` — 공간 2~8곳)과 key message · 특징과 이어지는 스펙 고르기(`related_specs`) → 관리자 '전체 파트' 팝업용 예시 `admin/web/src/space-sheets.json`. **레이아웃 라이브러리 · 덱 44종에는 아직 넣지 않는다(실제 덱 반영 전)** — 아래 「공간별 대표 제품 — 제품 수에 따라 나누기」 |
| `overview_industry.py` | 업종별 고정 Overview 시트 20장(`L_VS_DSS_<업종 묶음>` — 업종 묶음마다 레이아웃 · 내용이 정해진 Device · Solution · Service 장) → 관리자 '전체 파트' 팝업용 `admin/web/src/overview-sheets.json`. **레이아웃 라이브러리 · 덱 44종에는 아직 넣지 않는다(실제 덱 반영 전)** — 아래 「업종별 고정 Overview 시트」 |

## 가치 제안 (VP) 네 장 (실제 덱에 반영 · 2026-12-14)

사용자 지시(2026-12-10 · 12-14): 내용 흐름은 그대로 두고 배치를 고친다 — 첫 장은 위쪽 열 이름 줄을 없애고, 상세 장은 줄마다 [세부 제안 + 제품 · 솔루션 이미지]를 한 칸으로 묶고 그 오른쪽에 BEFORE(흑백 · 연한 글) → AFTER(컬러). BEFORE · AFTER 에는 배경 없는 실사 사람을 두되, "표정이 아니라 각 워딩에 맞는 상황 연출"로 고른다.

| 장 | 글 칸 | 그림 칸 |
|---|---|---|
| `L_VS_NEEDS` | 0 장 표식 · 1 제목 · 2 부제 · 줄마다(6 + 7r) Q 번호 · 고객 목소리 · 기술 이름 · 기술 설명 · 제안 · 세부 제안 둘 · 27–29 바닥글. **3 · 4 · 5(열 이름)는 번호만 남는다** | 0–2 기술 대표 제품 · 솔루션 |
| `L_VS_CORE_1` · `2` · `3` | 0 장 표식 · 1 제목 · **2 고객 요구사항(첫 장에서 이 제안이 답하는 니즈의 목소리 그대로)** · 줄마다(3 + 7r) 세부 제안(+1) · 대표 제품(+2, 이미지 밑) · **메시지(+3, 그 제품이 하는 일 한 문장)** · **BEFORE(+4)** · **AFTER(+6)** · 17–19 바닥글. **3 · 10(줄 번호) · 8 · 15(단계 2)는 번호만 남는다** | 0 · 1 제품 · 솔루션 이미지, **2 · 3 줄 1 의 전 · 후 사람, 4 · 5 줄 2 의 전 · 후 사람(인물 칸)** |

- **BEFORE · AFTER 문장(2026-12-14 밤 다시 씀)**: 사용자 — "여전히 너무 맞지 않아. before/after 메시지부터 이미지까지 적절하지않아" · "필요하면 인물 이미지는 더 생성해! 메시지랑 맞아야해". 예전 문장은 3단계 흐름(상황 → 동작 → 결과)의 첫 · 끝 단계라 BEFORE 가 "도입 전의 불편"이 아니라 "장면의 시작"이었다(본사가 시즌 음료를 출시합니다 …). 지금은 **BEFORE = 그 제품 · 솔루션이 없을 때 사람이 겪는 수고 · 불편**(줄 · 기다림 · 직원에게 묻기 · 수기 · 교체 · 순찰 · 출동), **AFTER = 도입 뒤 같은 일이 달라진 모습**이고, 둘 다 **그 자리의 인물 그림에 보이는 동작**을 말한다(줄 → 줄 선 사람들, 수기 → 점검표를 든 사람, 태블릿 → 태블릿을 든 사람). 그림에 없는 것을 말하지 않는다. 글 칸은 폭 128px(BEFORE 18px · AFTER 20px) — 세 줄 이내로, 한 낱말이 한 줄에 들어가게 쓴다(아래 2026-12-20 항목). 264줄의 문장과 그 자리의 컷은 작업 폴더 `lib/pairs.txt` 한 파일에 같이 적혀 있고(`node tools/pairs.mjs` 가 길이를 재고 `picks.txt` · `rows.json` 으로 나눈다), 문장은 `content_*.txt` 의 `S|` 줄 step1 · step3 에 옮겨져 있다. 자동 구성이 새로 쓰는 문장도 같은 뜻으로 쓰게 칸 설계(`layout_cells.json` 7 · 9 · 14 · 16) · `compose_grounding.slot_intent` · `layout_flows.ELEMENT_PROMPTS['core']` 를 고쳤다.
- **칸 번호는 예전 장 그대로다.** 없앤 칸은 요소 없이 번호만 남긴다(`layouts.B.skip` · `schema.json` 의 `gaps`) — 저장된 제안서 · 자동 구성 · 목차 템플릿이 번호로 읽는다. 예전 장으로 만든 제안서는 새 장에서 부제가 요구사항 자리에, 단계 1 · 3 이 BEFORE · AFTER 로 보이고 사람 칸은 비어 있다.
- **인물 칸**: `data-slot="Person" data-kind="person" data-body="upper"` + `data-phase="before|after"` + `data-of="<그 문장의 글 칸>"`(`layouts.B.person`). 도입 전 칸은 레이아웃이 흑백 · 연하게 그린다(`filter: grayscale(1); opacity: .76` — PPT 내보내기는 화소를 그렇게 바꿔 넣는다, `export-pptx.js`). 인물 칸은 글 칸 밖에서 시작한다(폭 124 — 넓은 그림이 글을 가리지 않게). 칸 모드는 `img.person`(AI 사진 채우기가 건드리지 않는다).
- **한 사람 컷과 함께 있는 두 사람 컷(2026-12-28 · 29)**: 사용자 — "어색하게 서로 다른 asset 을 합쳐서 표현하는게 있는데 다빼"(28일) → "사람이 꼭 하나여야 하는게 아니라 서로다른 asset 을 단순 합성한 느낌이 나는것만 정리해야해"(29일). 두 컷을 겹쳐 세운 예전 장면(`sc-*`) · 다른 사람 얼굴을 옮긴 역할(`dv-*`) · 물건 · 화면 · 판을 세운 장면은 없다. 지금의 컷 428 = 한 사람(또는 함께 찍힌 사진 `couple` · `baby` · `selfie`) × 차림 391 + 함께 있는 두 사람 37. 두 사람 컷은 마주 보며 이야기하는 동료(`lmlw`) · 부부와 손님(`gmgw`) · 휴대폰을 함께 보는 친구 · 직원(`phgw` · `phlw`) · 엄마와 아이(`drboy`) · 아빠와 아들(`pcboy`) · 관람 온 커플(`pcdr`) · 어르신 부부(`gfhq`) · 여행 친구(`ttph`) · 여행객과 직원(`ttlw`)뿐이다 — 눈가림 시험(진짜 단체 사진과 섞어 새 검토자가 「붙인 느낌」 점수)에서 걸리지 않은 유형이고, 도입 뒤(AFTER)에만, 한 벌에 둘까지 세운다. 각자 카메라를 보고 나란히 선 짝은 만들지 않는다(같은 조 작업자 둘은 4차 시험에서 걸려 뺐다). 만드는 곳은 작업 폴더 `r15/pairs15.mjs`(구성) · `upgrade17.mjs`(어느 줄에 세울지) · `rules15.mjs`(짝은 두 사람의 규칙을 모두 따른다). 이름은 `<자세>-<차림>`(예: `pz-camel`), 컷마다 세울 수 있는 업종(`only`)과 흔한 업종(`inds`)이 적혀 있다. 컷마다의 설명(누구 · 하는 일 · 든 것 · 입은 것 · 상황)과 말로 찾기는 시장 분석 인물과 함께 `app/data/people/`(README) · `app/api/people_search.py` 에 있다. 그림 생성 서비스 · 내려받은 모델 · 사진에서 오린 사람은 쓰지 않는다(사용자 지시).
- **한 가지 틀 · 비슷한 사람 크기(2026-12-20)**: 사용자 — "상세에서 여전히 before/after 설명과 인물 사진의 매치가 잘 안돼. 그리고 이미지 사이즈가 극단적으로 작은 것들이 있는데 유사하게 맞춰야해. 업종별로 전면 개선해봐." **크기의 원인** — 인물 칸(124×220)은 그림을 통째로(contain) 넣는데 컷의 가로세로가 91가지(0.49~1.33)였다. 넓은 컷(여러 사람 · 벤치 · 팔을 벌린 사람)일수록 사람이 작아져 칸에서 잰 얼굴 높이가 12.7~47.3px(3.7배), 528칸 가운데 131칸이 27px 아래였다. → 모든 컷을 칸과 같은 비율의 한 틀(372×660 = 칸의 3배)에 다시 뽑는다(작업 폴더 `lib/slot.mjs` · `lib/slotspec.mjs` · `lib/frames.mjs`). 사람 크기는 얼굴 상자가 아니라 키(정수리~발)로 맞춘다 — 고개를 숙인 사람 · 옆얼굴 · 안전모를 쓴 사람은 얼굴 상자가 키의 6.9~10.4%로 달라 얼굴로 맞추면 몸 크기가 어긋난다. 눈높이를 맞추고, 오른쪽 · 아래는 카드 끝이라 넘쳐도 되지만 왼쪽 · 위는 잘리지 않게 한다. 여러 사람 장면은 옆으로 늘어놓지 않고 틀 안에서 가까이 겹쳐 세운다(앞사람 28px · 뒷사람 27px, 줄 선 세 사람 29 · 25 · 22px). 표는 컷마다 `face`(칸에서 앞사람 얼굴 높이, 26~32px) · `faceMin` 과 `frame: [124, 220]` 을 싣고, `test_vp_people.py` 가 한 틀 · 크기 범위(가장 큰 사람 / 가장 작은 사람 ≤ 1.25)를 지킨다. 인물 칸의 오른쪽 아래 모서리는 카드처럼 둥글다(`layouts.B.person(corner=16)` — 그림이 모서리까지 닿는다).
- **업종 × 제품/솔루션 사례(2026-12-28)**: 사용자 — "업종별 제품,솔루션 별 더 다양하게 케이스 나눠서 최대한 만들어내봐." → 업종 44 × 그 업종의 공간에 놓는 제품/솔루션 948조합 전부에 전 · 후 문장과 그 문장에 세운 컷이 있다(1,997건 — 표준 덱 264줄 · 핵심 메시지 127줄 포함, 한 조합에 보통 둘: 손님의 눈 · 직원의 눈). 같은 사람이 전 · 후에 함께 서지 않고, 한 업종 안에서 같은 차림이 되풀이되지 않으며, 같은 문장을 나눠 쓰는 업종끼리는 다른 차림이 선다. 관리자 「전체 파트」 → 가치 제안 (VP) → 「제품 · 솔루션별 사례」에서 본다. 문장은 제품의 전 · 후를 먼저 말하고(무엇을 켜고 끄는지까지), 세 줄 안에서 어색하게 끊기지 않게 쓴다(작업 폴더 `tools/breaks.mjs` 가 앱 글꼴로 잰다).
- **그림의 판(rev, 2026-12-20)**: 컷 파일은 이름이 같은 채 내용이 바뀐다. 서버는 `/assets` 에 캐시 지시를 주지 않아 브라우저가 Last-Modified 뒤로 지난 시간의 10% 동안(엿새 된 그림이면 14시간) 예전 그림을 그대로 쓴다 → 문장은 새것 · 그림은 예전 것으로 보인다. 들여오기가 컷 id + 그림 내용으로 여덟 글자 판(`rev`)을 만들어 두 표에 싣고, 화면은 그릴 때만 주소 뒤에 붙인다(`vp_people.js vpFresh` ← `resolveImg` · 인물 고르기 · 관리자 「전체 파트」 미리보기). 저장하는 주소는 그대로다(`vpPersonOf` · `person_of` 는 `?` 뒤를 떼고 찾는다). `--check` 는 그림과 판이 어긋나면 알린다.
- **문장과 부딪치는 자세(rules, 2026-12-28)**: 독립 검토 넷이 사례를 모두 보고 짚은 것을 낱말 규칙으로 적었다 — 더위 · 시원함에 겨울옷, 큰 화면 문장에 휴대폰을 보는 사람, 카페가 아닌 곳의 바리스타, 상자 · 서류 가방을 든 채 손일, 고생하는 문장에 환히 웃는 앞치마, 위급한 때 · 병실 · 수장고 · 주방에서 커피, 노트북 제품에 태블릿, 원룸 · 어르신 세대에 아기 가족, 휴대폰 수리에 안전모, 종이로 적는다는 문장에 태블릿, 차가운 음료에 뜨거운 컵, 커피만 든 채 기기를 켜고 끄는 사람, 운동 공간에 커피 · 배낭 …. 표(`vp_people.json` 의 `rules`: [단계, 자세, 업종, ban | only, 낱말, 빼는 낱말, 까닭, 제품]) 하나를 사례를 만드는 작업 폴더(`r15/rules15.mjs`)와 서버(`vp_people.py clash`)가 함께 쓴다. 새 문장에도 같은 규칙이 걸리고, 남는 컷이 없을 때만 푼다. 2026-12-29 에 그림이 문장의 상황을 보여 주는지 새 검토자들에게 다시 재어 규칙을 더했다 — 병원 · 학교 · 공장의 안쪽 일에 서류 가방 든 회사원, 종이를 든 사람이 땀 · PC 이야기에, 안내하는 손짓(`us`)은 말로 안내 · 설명하는 문장에만, 웃으며 휴대폰을 보는 사람이 답답하다는 문장에. 걸린 줄은 문장이 말하는 물건 · 일을 하는 사람으로 다시 골랐다(278자리 · 문장과 표준 덱은 그대로 — 작업 폴더 `r15/fix18.mjs` · `fix19.mjs` · `fix20.mjs`). 예전 그림과 새 그림을 섞어 보인 눈가림 비교에서 96줄 가운데 70줄은 새 그림이, 26줄은 예전 그림이 나았고, 예전 그림이 나았던 줄은 다시 고쳤다.
- **사람 고르기**(`app/api/vp_people.py` — 덱 빌더 · 자동 구성 `app/api/poc/vp_flow.py` · 화면 `POST /api/vp-people` 이 같이 쓴다): ① 사례에 있는 문장 · 아주 가까운 문장이면 그 문장에 세워 둔 컷 ② 새 문장이면 비슷한 사례 12줄(말이 닮은 문장 · 같은 업종 × 같은 제품/솔루션)이 「설 수 있는 자세」에 던진 표(`votes`)에, 문장에 적힌 사람 · 동작 · 소품을 읽은 점수를 더해 그 업종에 세울 수 있는 컷 — 사례 문장을 하나씩 지우고 재면 어울리는 자세가 51% → 75%(작업 폴더 `r15/loo.py`) ③ 또렷이 읽지 못하면(seamless — 2026-12-24 "exact match 가 아니라 seamless match 면 돼") 같은 업종 × 같은 제품의 사례에 세운 사람을 먼저. 칸을 비우지 않는다. 한 제안서(상세 3장 · 12칸)에 같은 사람은 한 번 — 옷 색만 다른 같은 사람도 되풀이로 본다. 인물 고르기 팝업은 그 업종에 세울 수 있는 차림만, 그 칸의 문장에 어울리는 차례로 보인다.
- **표준 덱 44종**: 528자리 모두 줄마다 보고 정한 컷 · 빈 자리 0 · 한 벌 12칸은 모두 다른 사람. `build.py` 는 `vp_people_rows.json` 의 배치를 그대로 넣고, 문장을 고친 덱만 다시 고른다(조금 고친 줄은 놓여 있던 컷 그대로). 주의 — 서버는 `app/data/vp_people.json` 을 바뀌면 바로 다시 읽는다: 들여오기(`vp_people_import.mjs`)는 서버 다시 시작 직전에 한다(예전 코드가 새 표를 읽으면 고르기가 실패한다).
- **칸 모드 · 칸 설계는 손으로 고쳤다**(`slot_modes.json` — 상세 장 `fixed [2]` · `img.person [2,3,4,5]`, 니즈 장 `fixed [6,13,20]` · `app/data/layout_cells.json` 네 장): 생성기를 다시 돌리면 다른 장의 손 고침까지 바뀐다.
- 검사: `pytest app/tests/test_vp_people.py app/tests/test_vp_flow.py admin/tests/test_layout_images.py` · `node --test app/tests/vp-people.mjs` · `node app/tests/vp-people-ui.mjs`(고르기 · 그리기 · PPT) · `node admin/tests/vp-industry-ui.mjs`(격리 서버) · `node app/tests/vertical-proposals.mjs`(넘침 · 겹침).

## 공간별 대표 제품 — 제품 수에 따라 나누기 (정해 둔 구성 · 실제 덱 반영 전)

2026-11-16 사용자 지시로 정한 구성이다. 지금 덱은 공간(제품)마다 `L_VS_SPACE` 한 장을 쓰고, 아래 구성은 관리자 「레이아웃 구성 관리」 '전체 파트' 팝업의 공간별 제안 카드에만 보인다.

| 제품 수 | 장 나눔 | 쓰는 시트 |
|---|---|---|
| 1 · 2 · 3 | 제품마다 한 장 | `L_VS_SPACE_1` — 지금 장 + 주요 스펙 4(key message · 특징 2와 이어지는 사양). '대표 제품' 표식은 제품 이름 위에서 오른쪽으로 옮겼다. 글 0~11 · 사진 0~1 칸 번호는 `L_VS_SPACE` 와 같고 스펙만 글 12~20 |
| 4 · 5 · 6 · 7 · 8 | 2/2 · 3/2 · 3/3 · 4/3 · 4/4 | `L_VS_SPACE_2`(공간 사진 위 제품 컷 · 특징 2 · 스펙 3, key message 없음) · `L_VS_SPACE_3` · `L_VS_SPACE_4`(공간 사진 위 제품 컷 · 특징 2까지만) |
| 9 이상 | 조감도부터 다시 — 공간을 고르게 나눈 묶음마다 [조감도 → 제품 장 → Map] (9 → 3/2 + 2/2) | 위와 같음 |

업종 Map 도 공간 수에 맞는 시트를 골라 쓴다 — 공간 2곳부터 8곳까지 7종(`L_VS_MAP_2` … `8`: 4곳 이하는 한 줄, 5곳부터 두 줄 3/2 · 3/3 · 4/3 · 4/4). 공간이 1곳이면 Map 을 두지 않고, 8곳을 넘으면 조감도 묶음마다 한 장(9 → 5곳 Map + 4곳 Map).

Map 의 공간 칸에는 제품을 하나 이상 놓는다 — 제품 수에 따라 제품 카드(제품 컷 + 이름)의 크기 · 배치가 달라지므로 이 장은 여기(`layouts.py`)가 아니라 앱 모듈 `app/web/src/domain/templates/space_map_sheet.js` 가 그때그때 조립한다(`spaceMapSheet` — 표준 장과 같은 틀 · 글자 역할 · 색). 칸의 제품 자리에서 줄 · 열을 바꿔 가며 카드 안 그림이 가장 크게 보이는 배치를 고르고(`arrangeCards`), 최소 카드 크기(96 × 78)보다 작아져야 하거나 자리가 9개를 넘으면 마지막 자리를 '외 N종'으로 쓴다(`placeProducts`). 장 이름은 칸마다 놓은 카드 수가 붙는다 — `L_VS_MAP_6_4-5-6-5x-4-5x`(x = '외 N종'). 지금 덱의 `L_VS_MAP_3` … `10`(공간마다 대표 제품 컷 하나 + 제품 목록 글)은 그대로다.

- 규칙: `app/web/src/domain/templates/space_sheet_plan.js`(`spaceSheetPlan` · `spaceMapPlan`) · Map 조립 `space_map_sheet.js` · 검사 `node --test app/tests/space-sheet-plan.mjs app/tests/space-map-sheet.mjs`
- 시트 · 예시: `PYTHONPATH=admin/runtime/python app/.venv/bin/python -B app/scripts/vertical_standard/space_sheets.py`(Pillow 필요) → `admin/web/src/space-sheets.json`. `OUT=<폴더>` 를 주면 그 폴더에만 쓰고 `sheet-<f>.html` 도 함께 남긴다. 예시는 공간이 10곳인 덱(`bs_std_md_tertiary`)의 공간을 1 · 2 · 3 · 4곳씩 나눠 써서 제품 장 네 장에 같은 사진이 두 번 나오지 않는다. Map 예시는 장이 아니라 자료(`maps`)로 낸다 — 공간 수마다 실제 업종 하나(`MAP_EXAMPLES`: 공간 · 하는 일 · 공간에 놓이는 제품군마다 대표 제품 이름과 컷), 관리자 화면이 `spaceMapSheet` 로 조립한다.
- 덱에 반영할 때 할 일: Map 은 덱마다 조립한 장을 쓰도록(레이아웃 이름 `L_VS_MAP_<n>_<칸마다 카드 수>` 를 받으면 `space_map_sheet.js` 로 만드는 길을 앱 레이아웃 목록 · Agent KB · PPT 내보내기에) 이어야 한다. `gen_layouts.build()` 가 `space_one()` · `space_multi(n)` 을 레이아웃으로 올리고, `build.py` 가 묶음 · 장 나눔대로 채운다(스펙은 `related_specs`). 9곳 이상인 업종 5곳은 묶음마다 조감도 그림을 따로 구워야 하고(한 제안서에 같은 그림을 두 번 쓰지 않는다), `L_VS_SPACE` 를 장 번호로 읽는 곳(목차 템플릿 제품 제안서 · `migrate_space_sheet.js` · 자동 구성)도 함께 고친다.

## 공간 수 · 공간마다 제품 수에 맞춘 장 (실제 제안서에 반영 · 2026-11-17)

사용자 지시(2026-11-17, 제안서 pn63a3to): "공간별 제품에 시트 갯수는 공간 갯수와 일치해야해 … 공간의 갯수와 그 공간에서의 제품 갯수가 다 맞아야해". 레이아웃 자동 구성(composer `auto.py` `compose_part`)이 고객의 공간 구성으로 공간별 제안 파트를 짤 때:

| 장 | 규칙 | 시트 |
|---|---|---|
| 조감도 | 범례 줄 수 = 공간 수 | `L_VS_BIRD_S1` · `S2`(새로) · `S3` ~ `S6` · `B7` ~ `B10`. 그림은 앱이 같은 공간 구성으로 만든 3D 조감도(`services/space-plan.js`) — 고객의 공간 구성이 있으면 업종 표준 그림(다른 방)은 두지 않는다 |
| 공간별 제품 | 제품이 놓인 공간마다 한 장(같은 제품이 여러 공간에 놓여도 공간마다), 장 안의 제품 = 그 공간의 제품 전부 | 제품 1개 `L_VS_SPACE` · 2 ~ 8개 `L_VS_SPACE_P2` ~ `P8`(새로 — 왼쪽 공간 사진 · key message · 제품마다 컷 · 이름 · 특징 2(제품 2 ~ 4) 또는 1(5 ~ 8)) |
| Map | 카드 수 = 제품이 놓인 공간 수, 1곳이면 두지 않는다 | `L_VS_MAP_2`(새로) ~ `L_VS_MAP_10` |

`gen_layouts.build()` 가 기존 59종 뒤에 10종을 붙인다(기존 장은 바이트 그대로). 칸 모드는 `slot_modes.json` 에 손으로 넣었다(생성기 `layout_slot_modes.mjs` 를 다시 돌리면 다른 세션의 입력 변화까지 함께 바뀌므로). KB 기대 수는 974 / 활성 680(`export_agent_data.mjs`). 검사: `app/tests/test_compose_space_sheets.py`.

## 업종별 고정 Overview 시트 (정해 둔 구성 · 실제 덱 반영 전)

2026-11-16 사용자 지시로 정한 구성이다. Overview 는 업종마다 쓰는 제품 · 솔루션이 크게 달라, **업종 묶음마다 레이아웃(서로 다르되 비슷하게)과 내용이 정해진 고정 시트** 한 장을 쓴다 — 내용은 덱을 만들 때 채우거나 고치지 않는다(꼬리말 · 쪽 번호만 덱마다 바뀜). 지금 덱은 세부 업종 44곳마다 `L_VS_DSS` 한 가지 레이아웃(디바이스 5 · 솔루션 5)에 내용을 채우고, 아래 시트는 관리자 「레이아웃 구성 관리」 '전체 파트' 팝업의 Overview 카드(파트 이름 오른쪽 업종 드롭다운)에만 보인다.

- **업종 묶음**: 너무 잘게 나누지 않는다 — `toc_content.json` 의 묶음 20곳(외식 · 리테일 · 호텔 · 오피스 · 교육 · 의료 …). 상급종합 · 중소 병원 · 의원 · 요양은 모두 '의료' 한 장을 쓰고, 교육과 오피스는 다른 장이다.
- **내용**: 디바이스 = 그 묶음 세부 업종의 과반이 공간에 놓는 제품 계열(`prod.families` — 덱의 Overview 와 같은 13계열), 공간 수가 많은 순 3–8개 · 계열마다 가장 많이 놓이는 제품의 컷. 솔루션 = 과반이 쓰는 솔루션(서비스 `svc_*` 제외) 2–8개. 서비스 3 = 업종 맞춤 컨설팅 · 공조 케어(과반이 에어컨 케어 서비스를 쓰면, 아니면 설치 · 시공) · 보증 연장(과반이 삼성케어플러스를 쓰면, 아니면 B2B A/S). 과반에 드는 것이 모자란 묶음(세부 업종끼리 많이 다른 금융)은 순위대로 채운다.
- **레이아웃**(2026-12-10 디자인): `L_VS_DSS` 와 같은 계열(왼쪽 디바이스 · 가운데 Device · Solution · Service · 오른쪽 솔루션 · 아래 서비스). 영역 이름(DEVICE · SOLUTION · SERVICE)은 쓰지 않고 세 영역 바탕색은 같다(`AREA_BG`). 항목이 5개까지면 한 줄씩(칸이 패널 높이를 나눠 채운다), 6–8개면 두 줄 격자 — 그 패널이 넓어지고(340 → 420) 가운데가 두 패널 사이 한가운데로 옮겨 가며, 양쪽이 다 넓으면 가운데를 줄인다. 그래서 옥외 광고(3 · 2) · 의료(6 · 5) · 교육(8 · 8)의 장 모양이 서로 다르다.
- **가운데 · 솔루션 아이콘**(`trio()` · `SOL_ICON`): 가운데 핵 없이 Device · Solution · Service 세 원(삼성 파랑 + 흰 글, 아이콘 없음)만 정삼각형으로 점선 궤도 위에 놓고(Device 왼쪽 위 · Solution 오른쪽 위 · Service 아래), 원마다 자기 영역으로 선이 이어진다(Device → 왼쪽 패널, Solution → 오른쪽 패널, Service → 아래 서비스 영역). 솔루션 이름 앞에는 구분 점 대신 그 솔루션을 가장 잘 보여 주는 아이콘을 둔다(SmartThings Pro = 연결된 기기, Knox = 방패, VXT CMS = 클라우드, 병원 안내 · 업무 = 십자, 회의실 예약 = 달력 …). 솔루션이 늘면 `SOL_ICON` 에 아이콘을 더해야 만들어진다.
- **서비스 사람 컷**(`SERVICE_PEOPLE` · `service_people/`): 서비스마다 그 일을 바로 보여 주는 배경 없는 사람 상체 그림 한 장 — 서비스 이름과 1:1(업종 맞춤 컨설팅 · 공조 케어 · 전문 세척 · 전문 설치 · 시공 · 업무 기기 보증 연장 · B2B 전문 A/S). 미리 만들어 둔 그림이고 AI 가 고르거나 채우는 칸이 아니다(그림 칸 `data-img` 은 제품 컷뿐). `content()` 가 새 서비스를 내면 `SERVICE_PEOPLE` 에 그림을 더해야 만들어진다(build 가 막는다). 지금 그림은 MI 시안 때 Gemini 로 만든 인물 컷에서 허리 위만 자른 것 — 컨설팅 · 공조 케어 · A/S 에 꼭 맞는 그림(세척 기사 · 수리 기사)은 이미지 크레딧이 생기면 바꾼다(파일만 바꾸면 된다).
- 다시 만들기: `PYTHONPATH=admin/runtime/python app/.venv/bin/python -B app/scripts/vertical_standard/overview_industry.py`(Pillow 필요) → `admin/web/src/overview-sheets.json`(장 HTML · 디바이스/솔루션/서비스 목록 · 제품 컷은 긴 변 240px, 서비스 사람 컷은 320px webp 로 파일 안에). `--check` 는 파일이 생성 결과와 같은지만 본다 — 업종 × 공간 × 제품 · 솔루션 DB 나 제품 대표 컷이 바뀌면 다시 만든다(`admin/tests/test_overview_sheets.py` 가 알려 준다).
- 덱에 반영할 때 할 일: `gen_layouts.build()` 가 `sheet()` 로 만든 장 20종을 레이아웃으로 올리고, `build.py` 가 Overview 장에 세부 업종의 묶음 장을 그대로 쓴다(채우는 칸은 꼬리말뿐). 자동 구성(선택한 DSS 항목만 싣는 규칙)과 어긋나므로 Overview 를 고정으로 둘지부터 정해야 한다.

## 다시 만들기 (저장소 루트에서)

```sh
python3 app/scripts/vertical_standard/gen_layouts.py      # 레이아웃 · schema.json
python3 app/scripts/vertical_standard/bld_forms.py        # 건물 층 배분 (build.py가 층 번호를 범례에 씀)
python3 app/scripts/vertical_standard/build.py            # 덱 44종
# 가치 제안 상세 장의 사람(연출 컷 · 표 · 사례 · 표준 덱 배치)을 다시 들여올 때만 — build.py 앞에 (작업 폴더가 있어야 한다). 작업 폴더의 tools/rollout15.sh <저장소> 가 이 차례를 한 번에 돈다(내보내기 → 들여오기 → 문장 → 덱 → 샘플 → 검사)
node app/scripts/vertical_standard/vp_people_import.mjs
# 조감도를 바꿀 때만 (Vite + Playwright, 수 분)
python3 app/scripts/vertical_standard/bird_forms.py && node app/scripts/vertical_standard/bird_render.mjs
node app/scripts/vertical_standard/bake_std.mjs
python3 app/scripts/vertical_standard/gen_std_presets.py && node app/scripts/vertical_standard/bld_render.mjs
```

- Python 3 + Pillow(`prod.py`가 제품 사진 후보를 고를 때 씀), Node는 `app/web/node_modules`(vite · playwright · sharp)를 쓴다.
- 같은 입력이면 결과가 같다(굽기 · 덱 JSON 모두 결정적).
- 검사: 장표 칸 · 이미지 채움과 겹침/넘침은 `node app/tests/vertical-proposals.mjs`(`PROPOSAL_ONLY=bs_std_` 로 표준만), 계약 수치(구독 밖 65 · 구독 9 · 전체 74)도 같은 검사에 있다. 표준 제안서를 다시 만들면 그 장을 옮겨 쓰는 샘플도 다시 조립한다(`node app/scripts/build_sample_scenarios.mjs` → `node app/scripts/dedupe_scenario_images.mjs`).
