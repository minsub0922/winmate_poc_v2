# 크로스 버티컬 — 버티컬 건물 그림

크로스 버티컬 제안(요구사항이 서로 다른 업종의 시설 여러 곳을 함께 다룰 때 — 복합단지: 백화점 · 병원 · 호텔)의 「제품 제안 (CV)」 파트가 쓰는 그림을 만든다
(사용자 지시 2026-12-08). 장 · 규칙 · 조립은 `build/toc/README.md` 「크로스 버티컬」.

```
node app/scripts/vertical_cross/render.mjs            # 버티컬 44곳 전부 + 표본 조합의 조감도 (약 1분)
node app/scripts/vertical_cross/render.mjs rt_mall    # 그 버티컬만
node app/scripts/vertical_cross/render.mjs --sites    # 표본 조합의 조감도만
OUT=<폴더> node app/scripts/vertical_cross/render.mjs  # 다른 곳에 써 보기(표도 그 폴더에)
```

설치된 Chrome 으로 돈다(`CHROME=<실행 파일>` 로 바꿀 수 있다). 건물 조감도 모듈(`app/web/src/building` — 무대 `Stage`)과 버티컬 건물 템플릿(`presets-verticals.js`)을 그대로 쓴다.

| 결과물 | 내용 |
| --- | --- |
| `app/web/public/assets/vertical-cv/<버티컬>.ext.webp` | 건물 외관 — 투명 배경, 모든 버티컬이 같은 시점(방위 32° · 고도 26°) · 같은 축척(m당 24px). 여러 채를 한 대지에 놓을 수 있다 |
| `…/<버티컬>.cut.webp` | 층별 투시도 — 외벽 없이 층을 띄워 층마다 공간 조감도가 보인다(3차 지시 — 비치게 남긴 외벽이 반투명 막처럼 보였다). 방마다 공간 번호 핀(그 버티컬의 공간 순서 — 같은 공간이 방 여럿이면 방마다 같은 번호) + 층 이름. 같은 층(객실층 × 4 …)은 한 번만. 투명 여백을 잘라 건물의 실제 모양만 남긴다 |
| `…/<버티컬>.cut1.webp` · `cut2.webp` | 층에 그려진 공간이 6곳을 넘는 버티컬 — 아래층부터 이은 층 묶음마다 그 층만 그린 투시도(다른 층은 그리지 않는다). 「버티컬별 제안」 한 장에 그 그림의 공간을 모두 싣는다(6곳까지) |
| `…/site-<표본>.webp` | 표본 조합(`cross_vertical.js` `CROSS_SAMPLES`)의 버티컬 조감도 — 앱이 실제 제안서에서 그리는 것과 같은 코드(`cross_bird.js`) |
| `app/web/src/domain/templates/vertical_cv.json` | 그림 크기(외관 `ext` · 건물 전체 투시도 `cut`) · 대지 기준점 · 층마다 그려진 공간 · 「버티컬별 제안」 장(`sheets` — 그림 · 층 · 그 층들의 공간 전부 · 그림 크기, 모양 = w / h) |

버티컬의 공간 · 건물 템플릿이 바뀌면(`toc_content.json` · `build_building_bake.mjs`) 다시 돌린다. 스크립트는 건물에 없는 공간 · 버티컬 공간이 아닌 방 · 공간 6곳 이하 묶음으로 나눌 수 없는 버티컬이 있으면 오류를 낸다
(`node --test app/tests/cross-vertical.mjs` 도 표와 그림을 견준다).
