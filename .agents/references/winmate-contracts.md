# Winmate 공통 데이터·통합 계약

확인일: 2026-10-20 KST. 아래는 현재 저장소를 읽어 확인한 시작점이다. 실행 시 작업 트리·코드·실제 등록 데이터가 우선한다. 이 문서의 건수를 영구 상수로 삼지 않는다.

## 현재 앱과 이전 제작 자료

| 경로 | 역할과 사용 원칙 |
|---|---|
| `app/web/src/` | 현재 React 앱. `services/catalog.js`가 레이아웃·제품·솔루션·사례 레지스트리를 합친다. |
| `app/data/{catalog,products_db,images,media}.json`, `layouts.b64` | 현재 앱 입력. 루트 `data/`와 별개이므로 자동 동기화를 가정하지 않는다. |
| `app/data/product-details/dNN.json` | 검토된 앱 소유 상세 overlay. `prepare_data.py`가 동결 pack 다음에 같은 ID·pack 주소만 덮어쓰며 제품/팩 불일치는 거부한다. `proddb.product_spec_review`가 재생성 시 스펙을 보존하고 KB exporter도 동일한 사양·출처를 읽는다. |
| `app/api/`, `app/scripts/` | API·제품 projection·Agent KB 생성 및 점검. |
| `proddb/` | 삼성 원문·추출·원본 SQLite·사진/이미지 라이브러리와 재현 코드. DB 갱신 요청에는 이 범위의 필요한 변경이 포함된다. |
| `build/`, `src/`, 루트 `data/`, 루트 `dist/` | 이전 아티팩트 제작 이력·생성기·산출물. 규칙을 분석하는 근거이며 현재 앱 반영 경로는 따로 확인한다. |
| `reference/live/` | 동결 기준본. 비교용으로 보존한다. 현재 `app/data/static -> ../../reference/live`이므로 이 링크 아래에 쓰면 기준본이 바뀐다. |
| `poc/test/` | 현재 API가 읽기 전용으로 import하는 과거 에이전트·평가 규칙. `sync_source.py`나 과거 bundle patch로 원본/게시본을 수정하지 않는다. |
| `app/data/runtime/` | SQLite projection·정본 KB·인증 등 생성/운영 자료. 콘텐츠 갱신 때 인증·사용자 자료를 지우지 않는다. |

`app/README.md`의 원본 불변 방침은 이전 마이그레이션의 경계다. 사용자에게 명시적으로 요청받은 DB 갱신 등 필요한 원본 변경을 무조건 차단하는 규칙으로 해석하지 않는다. 다만 동결 기준본과 다른 작업의 변경은 보존한다. 과거 스크립트에 `/home/claude/...`, `/tmp/claude-0/...`가 있으면 실제 입력·출력 경로와 의존 파일을 읽고 app 소유 경로로 이식/매개변수화한 뒤 사용한다.

## 정본 흐름

```text
삼성 공식 소스 → proddb 원문/추출/사진 → proddb/winmate_products.sqlite
                                      ↓ 앱용 export + 이미지 pack
                     app/data JSON + 앱이 실제 제공하는 정적 파일
                         ↓ prepare_data.py --force
                app/data/runtime/winmate_products.sqlite
                         ↓ /api/bootstrap, /api/products, /api/product-packs/*
                         현재 프런트

app/data + app/web/src/domain/templates + services/catalog.js
                         ↓ export_agent_data.mjs
                   app/data/runtime/kb → app/api/poc/knowledge.py
```

이 흐름은 한 명령으로 모두 수행되지 않는다. `prepare_data.py`는 원본 DB를 복사하고 UI JSON·상세 pack을 materialize할 뿐 수집·제품 JSON 생성·파일 동기화는 하지 않는다. 기존 runtime DB가 있으면 `--force` 없이 반환한다. `export_agent_data.mjs`는 현재 앱 레지스트리를 묶는 별도 과정이다.

제품 사양만 갱신할 때는 검증된 기존 KB가 있으면 `node app/scripts/export_agent_data.mjs --products-only`를 사용할 수 있다. 제품 ID 추가·삭제와 기존 KB 해시 불일치는 거부한다. 사양 overlay 및 products_db 입력 해시만 갱신하고, 병행 작업 중인 레이아웃의 메타·HTML·검증 상태와 원천 해시는 그대로 유지한다.

## 현황과 알려진 함정

- 현재 앱(2026-11-15 전체 run dss-20261115-1657 · 삭제 deletions-20261115-1736 이후): 전체 레이아웃 960, 활성 717(목차 템플릿 L_TOC_* · 구독 장 L_SUB_* 21 포함), 제품 1,067(큐레이션 40 포함 · 대체 표시 1 · 2026-11-15 에 판매 종료 17개를 확인받아 삭제 — 제품 수의 정본은 `app/data/products_db.json` `counts.total`), 솔루션 17, 사례 218, 구독 항목 16(`app/data/subscriptions.json` — 공식 12 · 추론 결제안 4), 샘플 버티컬 시나리오 74(2026-12-01 — 업종별 표준 제안서 44 + 관리자 구성으로 조립한 샘플 30: 고객 제안 bs01~bs20 가운데 18 · 어카운트 3 · 서비스 제안 bs_sub_* 9(구독 제안서 5 · 기본 제안 + 구독 4). 원본 자료 `app/data/sample_scenarios.json` · 조립 `app/scripts/build_sample_scenarios.mjs`)(없어진 손작업 덱에만 쓰이던 사진 244장은 `app/data/sample_photo_library.json` — 서버 구성기의 사진 풀에 그대로 남는다), 목차 템플릿 14(표준 + 구독 솔루션 · 투자 효과형 + 구독 솔루션 포함). 사진 메타/HTML 334쌍, 예전 표준 메타/HTML(L_AIS_* · L_SOL_*) 55쌍, 업종별 표준 레이아웃(L_VS_*, `vertical_std_layouts.js`) 59쌍, 구독 장(L_SUB_*, `subs_layouts.js`, 장표 구분 SU · 파트 subscription) 21쌍이다.
- 파트는 관리자 「전체 파트」 10개뿐이다(사용자 지시 2026-12-01 — "모든 파트는 앞으로 admin 에서 관리 · 관리되고 있지 않은 파트는 다 삭제"): 제안 개요 · 시장 분석 (MI) · 가치 제안 (VP) · 제품 제안 · 고객/공간 시나리오 · 솔루션 제안 · 서비스 제안 · 유관 사례 · Why Samsung · 제품 스펙(`toc_templates.js` `TOCS` = `part_catalog.js` `CATALOG_PARTS` = 관리자 `part-flows.js` 목록). 구성(`TOC_TEMPLATES` 10종)과 샘플 버티컬 시나리오는 이 파트만 쓴다 — 새 이야기에 맞는 파트가 없으면 파트를 손으로 짓지 않는다. **새 파트도 더하지 않는다**(사용자 지시 2026-12-02 — 12-01 에 더했던 기대 효과 · 실행 계획 파트는 없앴다): 고객 · 핵심 숫자 · 지표 · 사업장 지역 분석은 시장 분석 (MI) 의 장으로 보여 준다. 시장 분석 (MI) 은 정해진 흐름 없이 장 10종(`toc_templates.js` `UA` — 고객사 분석: 현황 지표 · 사업장 지역 분석 · 과제 / 업종 트렌드 4 / 경쟁사 비교 3)에서 골라 쓰고, 흐름이 필요한 샘플 시나리오는 흐름 셋(`UA_SETS` — 여러 사업장 · 확산 · 한 사업장 · 경쟁 입찰 · 한 장 · 업종 트렌드)을 고른다. MI 장은 핵심 이미지 하나 + 핵심 숫자 몇 개로 그리고(요소를 늘리지 않는다), 숫자 칸은 고객이 준 수치만(없으면 빈다). 관리자 「전체 파트」의 시장 분석 카드는 실제 덱이 쓰는 이 장 그대로를 보여 준다(`build/toc/README.md` 「시장 분석 (MI)」). 요구사항에 따라 파트를 끼워 넣지 않는다 — 구독은 서비스 제안의 갈래다. 구독 요구 판정 규칙(레지스트리 `addon`, `proddb/subs/mapping.json`)은 Storyboard 다음 목차 후보(`domain/proposals/addons.js`)와 서버의 예전 목차 추천 · 이어 구성(`app/api/poc/subscription_addon.py`)만 읽는다.
- 샘플 시나리오에 쓰이는 장은 모든 글 칸이 글자 역할(`data-type-role`, `proposal_typography.js` PROPOSAL_TYPE 크기)을 가져야 한다(`vertical-proposals.mjs`). 새로 만드는 장은 역할을 구워 넣는다 — L_VS_*(`app/scripts/vertical_standard/layouts.py`), L_SUB_* · L_TOC_*(목차 사진 카드 · 당사의 이해 · 기대 효과 · 실행 계획 · Spec — `build/toc/typed.py` `TT`).
- 현재 표준 제안서는 업종별 표준 제안서 44종(`bs_std_<버티컬 id>` — `app/data/vertical_space_product.json`의 버티컬마다 하나, 목차 6장 고정, `standard_vertical_scenarios.json`, 생성기 `app/scripts/vertical_standard/`)이다. 예전 표준 `bs21`(AI 스테이) · `bs22`(공유오피스 Lite)와 이전 업종 표준 20종(`description_standard_scenarios.json`)은 2026-11-11에 지웠고, 그 레이아웃(L_AIS_* · L_SOL_*)은 저장본 호환을 위해 남겨 두었다. 루트 `build/v25/README.md`의 bs23~25는 제작 이력이며 현재 앱에 등록됐다는 뜻이 아니다.
- 제품 수는 `app/data/products_db.json` `counts.total` 하나가 정본이다(2026-11-15). `prepare_data.py`는 실제 행 수가 이 값과 다르면 거절하고, `export_agent_data.mjs` · `app/api/poc/knowledge.py` EXPECTED · API `limit` 상한 · `smoke.py` · 테스트(`strict_contracts.py` · `test_stage1_api.py` · `functional-contracts.mjs` C01)는 이 값을 읽는다. 이 값은 업데이트(`apply_run.py`)와 삭제(`proddb/build/dss/deletions.py`) 도구만 바꾼다 — 손으로 맞추지 않는다. 레이아웃 · 시나리오 · 큐레이션 40 같은 다른 건수는 여전히 고정 계약이므로, 내용 변경으로 바뀌면 실제 새 인벤토리로 정당화해 함께 갱신한다. `--allow-count-drift`만으로 최종 검증을 통과시킨 것으로 보고하지 않는다.
- 판매 종료(deprecated) 표시는 삭제 후보다. 삭제는 관리자 「소스 점검 · 업데이트」에서 대상을 확인한 것만 `deletions.py apply`로 하며, 지운 제품은 `products_db.json` `removed`(이름 · 모델 · 대체 제품)와 원장 `status: deleted`에 흔적이 남는다. 앱은 `REMOVED_PRODUCTS`(`services/catalog.js` · `domain/products/removed.js`)로 저장된 제안서의 지워진 제품을 대체 제품으로 잇고, 내보낼 때 확인을 띄운다. 연관 자료 검사는 `python3 proddb/build/dss/refcheck.py`.
- `export_agent_data.mjs --out`은 `app/data/runtime/` 하위만 허용한다. 시험 KB도 그 아래 별도 디렉터리를 쓴다. 기대 건수 옵션은 스크립트 본문을 확인한다.
- KB manifest의 입력 목록에 모든 시나리오 fills/story/bg 의존성이 포함됐다고 가정하지 않는다. 콘텐츠 파일과 묶음 주소는 별도로 검증한다.
- 정적 자산 갱신이 필요하면 동결 링크를 직접 쓰지 않는다. 기존 제공 경로를 유지하는 app 전용 static snapshot을 기본으로 한다. 기준본을 staging의 실제 디렉터리로 복사한 뒤 새 자산을 반영·검증하고, `app/data/static` 링크를 그 app 소유 snapshot으로 바꾸거나 실제 디렉터리로 교체한다. 기존 API/prepare_data가 새 경로를 읽는지 확인하고 preflight에는 기준본 검증과 활성 앱 자산 검증을 분리한다. overlay를 택한다면 우선순위·동일 주소 처리·상세 pack 중복 키 정책과 서버/prepare_data 읽기 경로를 구현하는 것이 자산 반영의 선행 조건이다. 어느 경로도 준비되지 않았으면 기존 제공 자산만 재사용할 수 있으며 새 자산을 반영했다고 보고하지 않는다. 기준본 manifest는 다시 쓰지 않는다.
- 511개 파일·16MB 같은 과거 아티팩트 제약은 과거 배포 맥락이다. 현재 대상의 제약을 확인해 pack 전략을 결정하며 과거 숫자를 새 요구사항으로 강요하지 않는다.

## 식별자와 저장 문서

- 제품 `id`, 사이트 `goodsId`·`pf_<goodsId>`, 모델 SKU, e-카탈로그 `Dir/page`·추출 ID, 앱 `ec_*`는 서로 다른 키다. 같은 숫자나 이름만으로 합치지 않는다.
- `P/S/C/IND`에 없는 참조는 오류다. 사례 ID는 문자열로 정규화한다. 큐레이션 ID는 템플릿·시나리오의 장기 참조이므로 신모델의 ID로 재사용하지 않는다.
- `ALL_LAYOUTS = catalog.layouts + PHOTO_META + STD_META + VSTD_META + SPATIAL_META + ACCOUNT_META + TOC_META + SUBS_META`; `LAYOUTS`는 retired 제외; `L`에는 숨긴 업종 표지도 있다. `layoutHtml()`은 base gzip/base64 HTML + COVERS + PHOTO_HTML + STD_HTML + VSTD_HTML + SPATIAL_HTML + ACCOUNT_HTML + TOC_HTML + SUBS_HTML을 처음 그릴 때 `repairLayoutHtml`(칸 크기 · 글자 역할 → `layout_cleanup.js` 바닥글 · 각주 · 작성자 안내 정리 → `layout_redesign.js` 사진 칸 정리 → `layout_slot_modes.js` 칸 구분 `data-fix`)로 고쳐 쓴다. KB export도 같은 HTML을 쓴다. 구독 레지스트리는 bootstrap `subscriptions`(`services/catalog.js` SUBSCRIPTIONS · SUB · subscriptionFor, refInfo `subscription:<id>`).
- 칸 구분 `data-fix`(fixed · section · pick · product · solution · case, 없으면 AI 작성)는 `app/scripts/layout_slot_modes.mjs`가 만든 `slot_modes.json`에서 온다. AI 채우기(`services/ai.js` · `layout-context.js`)와 레이아웃 Agent(`poc/test/.../slots.py` · `fill.py`)는 fixed · section · pick 칸을 다시 쓰지 않고, product · solution · case 칸은 선택한 항목의 공식 정보로만 바꾼다.
- 같은 레이아웃 · 다른 내용(`layout_variants.json` · `layout_variant_pieces.json`, `app/scripts/layout_variants.mjs`): 정리된 HTML의 틀(`layout_variants.js` layoutHoles)이 같은 장은 대표 장 하나만 `LAYOUTS`에 둔다. 나머지 장(주로 업종판)은 `l.variantOf`로 목록 · 검색 · 개수에서 빠지고, `layoutHtml()`이 대표 장의 틀 + 자기 내용 조각으로 그린다(원래 HTML과 같음 — 생성기가 확인). 대표 장은 `l.variants` · `l.inds` · 묶음 이름. 제안서에 넣을 때는 `variantFor(f, 업종)`, 같은 레이아웃 판정은 `libraryOf(f)` / Agent `layout_group`. 후보마다 업종별로 정해진 칸은 `pick`(후보 선택). 순서: `layout_variants.mjs` → `layout_slot_modes.mjs` → KB export(`layout_variants.json` · `sheet_slots.json` = 장 id별 고정 대상 · 변경 대상).
- retired는 선택·추천에서 제외하는 방식이다. 기존 문서가 참조하는 HTML을 물리 삭제하는 방식이 아니다. 신규 등록은 메타와 HTML 양쪽에 필요하다.
- `f`, `data-tb`, `data-img`, `data-sp`, `data-pid`, `img/*.json#k`는 사용자 overrides·찜·My 템플릿·PPTX가 참조할 수 있다. 주소/키의 의미를 바꾸면 저장 자료와의 이관이 필요하다.
- `app/web/src/repositories/`의 제안서·찜·템플릿·시뮬레이션·페르소나·백업과 `sample-history.js`를 영향 확인에 포함한다. 사용자 브라우저 자료는 일반 `rg`로 전부 찾을 수 없다. 내보내기/백업을 이용한 이관 또는 과거 참조 보존을 설계한다.

## 검증을 선택하는 방법

변경 전부터 존재한 문제와 이번 변경의 실패를 구분하고, 실행한 검사의 결과만 보고한다. 사용자 자료와 분리된 임시 DB/브라우저 context에서 확인한다.

```sh
npm --prefix app/web run build
node app/scripts/export_agent_data.mjs
app/.venv/bin/python -B app/scripts/preflight.py --deep
node app/tests/functional-contracts.mjs catalog
node app/tests/functional-contracts.mjs pptx
node app/tests/functional-contracts.mjs repository
```

KB export는 기존 기본 기대값과 새 계약이 맞는 상태에서 실행한다. preflight는 동결 기준본과 신규 앱 자료를 구분해 점검하도록 유지한다. 브라우저 검사는 API와 격리된 Vite/인증 설정이 필요하므로 `app/tests/fixtures/strict/harness.mjs`와 해당 테스트의 실행 설명을 읽는다. 기존 테스트가 새 항목을 실제로 다루는지 확인하고 새 ID를 포함하는 의미 있는 검사를 추가/조정한다.

현재 AI 대화·판단·채움·평가는 실제 Gemini만 사용한다. 예전 `src/sim`·평가 harness의 offline/rule 모드는 현재 앱의 성공 증거가 아니다. 실모델 검증은 관련 표본으로 제한하고 오류를 성공 결과로 바꾸지 않는다. 자격 증명을 문서·로그·생성 데이터에 기록하지 않는다.
