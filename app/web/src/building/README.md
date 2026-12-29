# 건물 조감도 (사이드바 「조감도」의 건물 스튜디오 · 3D · BETA)

> **2026-11-15** — 앱에서는 공간 조감도와 한 탭으로 합쳐졌다. 이 모듈의 자체 목록 화면(`listView`)은 앱 안에서 더 쓰지 않고(HTML 추출 · 아티팩트용으로 남음),
> 목록 · 시작은 앱의 통합 조감도 목록(`components/birdseye-home.jsx`) · 시작 팝업(`components/birdseye-start.jsx`)이 맡는다. 접점은 `services/building-bridge.js`:
> - 모듈이 내보내는 `app` — `list()` · `onChange(fn)` · `remove(id)` · `thumb(id)` · `create({ blank } | { title, floors:[{ name, pack }], vertical })` · `pickPreset()`
> - 앱이 주는 `window.__wmBldSpaceHook = { list(), bake(id) }` — 층 고르기 창의 「내 조감도」 묶음(내 공간 조감도를 층으로)
> - **내 공간을 층으로**: 앱이 공간 조감도 장면을 층 기록으로 바꾼 묶음(`domain/building/floor-bake.js`, 굽는 스크립트와 같은 규칙)을 `data.js`의 `registerFloors(pack)`가 데이터에 더한다.
>   층 id는 `my:<조감도 id>:<시각>`, 묶음은 건물 기록의 `spaces`에 함께 저장된다(원본을 지우거나 고쳐도 건물은 그대로 · HTML 추출에도 들어감). 묶음이 없는 `my:` 층은 빈 층으로 열린다.
> - **크기 제한 없음**: 어떤 공간이든 어떤 층에 넣을 수 있고 층 크기(`shell`)는 넣은 공간을 따른다. 「이 건물에 맞는 크기의 공간만」 필터는 없다.
> - 스튜디오의 「뒤로 가기」는 통합 조감도 목록(`{ name: 'spatial' }`)으로 간다. 건물 스튜디오에는 명령 입력창이 없다.

라이브 아티팩트 Winmate v2 **Version 138**의 건물 조감도 탭을 옮긴 모듈이다(건물 템플릿 먼저 → 빈 층 → 층마다 공간 채우기 · 모양 유지 층 추가 · 층 간판 = 넣은 공간, 간판을 누르면 층 이름 바꾸기). 공간 조감도(업종별 한 층 3D)를 층으로 쌓아 건물 외관 · 층 내부를 보는 화면으로, 서버 없이 브라우저에서만 동작한다.

2026-11-11부터 삼성 B2B 버티컬 분류(`app/data/vertical_space_product.json` — 업종 → 버티컬(규모) → 공간 → 제품군)를 따른다. 버티컬 44개마다 그 버티컬의 공간을 모두 담은 **버티컬 건물 템플릿**이 있고, 이름은 `버티컬 (규모)`(규모가 이름에 들어 있으면 이름만), 고르면 층이 그 버티컬 공간 조합으로 **채워진 채로** 열린다(샘플 버티컬 시나리오 건물 템플릿 54개는 예전처럼 빈 층). 규모는 층 수(상급종합병원 7층 · 대기업 사옥 7층 · 의원 1층 등)로 드러난다. 공간 크기는 하나다(2026-12-23 — 공간 템플릿의 소 · 중 · 대를 소로 통일).

## 파일
| 파일 | 내용 |
|---|---|
| `index.js` | 모듈 진입점 `{ mount, data, ready, thumbnail, viewer, FACADES, PRESETS }` |
| `ui.js` | 목록 · 시작 창 · 스튜디오(외관/펼쳐 보기, 층 띠, 층 카드, 외벽 고르기 팝업, 내려받기 메뉴) |
| `render.js` | three.js 무대(층 쌓기 · 외벽 클릭 판정 · 외벽만 다시 짓기 · 강조 테두리) |
| `facade.js` · `mesh.js` · `lib3.js` | 외벽 64종(21개 업종 — 새 업종 스포츠 SF · 종교 RG · 방송 MB · 군 MI 각 3종) · 지붕 · 대지 · 테라스, 재질 · 형상, three 0.186.1 |
| `data.js` · `bake.b64` | 층 248개(gzip + base64) = 샘플 버티컬 시나리오 154 + 버티컬 층 94(`lay: 'vt'`, `vt` 버티컬 id · `vl` 이름 · `sign` 간판) — `#wm-bld-data`에서 풀어 씀. 예전 크기의 층 id(`-standard` · `-spacious`)로 저장된 건물은 `floorId` 가 같은 공간 조합의 지금 층으로 읽는다 |
| `presets.js` · `presets-verticals.js` | 건물 템플릿 98 = 샘플 버티컬 시나리오 54 + 버티컬 44(생성 파일, 직접 고치지 않음) |
| `presets-standard.js` · `bake-standard.js` | 표준 건물 조감도 8(업종별 표준 제안서 중 공간 7개 이상 업종 — 공간 중복 없이 층마다 채운 건물) · 그 층 26개 데이터(gzip + base64, `data.js`가 기본 데이터 뒤에 붙임). 생성 파일 — `app/scripts/vertical_standard/` |
| `store.js` | IndexedDB `winmate-building`(예시 2개 포함) |
| `viewer.js` · `dom.js` | 「HTML 추출」 3D 보기 파일 · DOM 도우미 |
| `style.css` | 화면 CSS(`bd-` 접두사, 앱 토큰 사용) |

## 데이터 굽기
`node app/scripts/build_building_bake.mjs` — 현재 공간 조감도 라이브러리(`app/data/spatial/library.json`)를 같은 조립 엔진(`createScene`)으로 배치해 `bake.b64`와 `presets-verticals.js`를 다시 만든다.
- 샘플 버티컬 시나리오 층 154개는 지금 `bake.b64`에 적힌 공간 조합(전체 · 5 · 핵심 4 · 지원 4 · 혼합 4 · 확장 4 · 일자형 3 · 확장 6 · 복합 MX)을 그대로 다시 조립한다(크기만 다르던 층 52개는 하나로 합쳤다). `--check`는 다시 조립한 층이 지금 데이터와 같은지 비교한다.
- 층 하나를 줄이는 규칙은 `domain/building/floor-bake.js` 의 `floorBaker(library)` 하나다 — 앱의 「내 공간을 층으로」와 굽는 스크립트 둘(`build_building_bake.mjs` · `vertical_standard/bake_std.mjs`)이 같이 쓴다. 바닥은 평평하고(테두리 턱 · 단상 없음), 손에 든 기기와 펼친 노트북도 층에 들어간다. 자산의 `f` 는 켜진 화면이다(1 낱장 · 2 이어 붙인 면). 굽는 장면은 `storey:true` 로 만들어 외벽이 한 층 높이를 넘지 않는다.
- 버티컬 층은 `app/data/spatial/vertical-layouts.json`의 `building.floors`(공간 id 목록, 같은 공간 반복 가능 — 객실층 · 병동층 · 교실층)를 조립하고, `building.stack`이 아래층부터의 층 순서다. 모든 공간이 한 번 이상 들어간다.
- 자산 · 레시피 표는 처음 쓰인 순서대로 번호를 매긴다. 사람은 동작(`poses` 표 — 공간 조감도의 `people-acts.js` 와 같은 부품)과 옷 · 피부 · 머리 색, 자리 · 방향을 남긴다. 동작이 없는 예전 묶음(내 공간을 옮긴 층)은 bbox 높이 · 폭으로 그린 사람으로 열린다.

## 앱에 붙는 방식 (아티팩트와 같음)
- `vite.config.js`의 `winmate-building` 플러그인이 `virtual:wm-building`으로 이 폴더를 **아티팩트와 같은 esbuild 설정**(IIFE · `__wmBldMod` · minify · charset utf8 · es2020 · legal comments 없음)으로 묶는다.
- `pages/BuildingPage.jsx`가 탭을 처음 열 때 `<style id="wm-bld-css">` · `<script id="wm-bld-data" type="text/plain" data-enc="gzip-base64">` · `<script id="wm-bld-js">window.__wmBldBoot=function(){…;return __wmBldMod};</script>`를 넣고 `mount(root, { go, toast })` → `route(id)`. 「HTML 추출」은 `#wm-bld-js` 원문을 그대로 담는다.
- 경로 `{ name: 'building' }` = 목록, `{ name: 'building', id }` = 스튜디오. 새로 고침하면 UI 상태(`loadUi().route`)에서 되살린다. 사이드바 버튼은 샘플 버티컬 시나리오 바로 아래.
- 고르기 창 썸네일 캐시 판 `CACHE_V`(`ui.js`)는 외관 · 데이터가 바뀌면 올린다(지금 `r7`), 목록 썸네일은 `THUMB_V`(지금 5)를 올린다.

## 고치기
- 이 폴더의 소스를 고치면 개발 서버 · `npm run build` 모두 다시 묶는다. 아티팩트와 맞추려면 같은 소스를 프로젝트 문서 `claude/building-birdseye-src.txt`에도 반영한다.
- 검사: `npm --prefix app/web run test:building`(`building-floor-bake.mjs` · `building-compose-ui.mjs`). `building-birdseye-ui.mjs` · `building-standard-ui.mjs`는 예전 건물 목록으로 들어가는 테스트라 새 시작 팝업에 맞게 다시 써야 한다.

## 표준 건물 조감도 (2026-11-11)
- 시작 창 맨 위 「표준 건물 조감도」 묶음(건물 템플릿 98 — 샘플 버티컬 시나리오 54 · 버티컬 44 — 과 따로). 고르면 층마다 공간 · 층 이름이 **채워진 채로** 스튜디오가 열린다(샘플 버티컬 시나리오 건물 템플릿은 예전처럼 빈 층, 버티컬 건물 템플릿은 버티컬 층으로 채움). 버티컬 건물 템플릿과 달리 공간이 겹치지 않는다(한 공간 = 한 칸).
- 층 id `std-<버티컬>-<n>f` · `lay: 'std'` · `sign`(층 간판), 공간 id `<버티컬>-<n>f-s<공간 번호>`(버티컬 공간 순번). 공간 한 칸은 6.8×5.78m, 층은 두세 칸씩 한두 줄이다.
- `bake.b64`는 그대로 두고 표준 층만 `bake-standard.js`에 따로 둔다 — 기본 데이터를 다시 구워도(다른 판) 같은 자산 id는 기본 표의 것을 쓰고 없는 자산 · 레시피만 더한다.
