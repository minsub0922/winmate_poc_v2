# 파일 파서 바꾸기

이 폴더에 `index.js` 를 두면, 빌드할 때 그 파일의 파서가 기본 파서(`../builtin.js`)를 대신합니다.
`index.js` 는 git 에 올라가지 않습니다(`.gitignore`) — 환경마다 다른 파서를 두어도 `git pull` 이 충돌하지 않습니다.

제안서를 만드는 흐름(대화형 제안서 · 요구사항 첨부 · 원본 미리보기)은 파일을 직접 읽지 않고 `services/file-parser/index.js` 의
`takes · readUnits · readBlocks · restoreSlides` 만 부릅니다. 결과의 모양은 `../contract.js` 맨 위에 적혀 있고, 어느 파서의 결과든
그 검사를 거칩니다.

```js
// app/web/src/services/file-parser/custom/index.js
export default {
  name: 'my-parser',
  // 이 파서가 맡는 파일인가 — 맡지 않는 읽기는 false (그 파일은 읽을 수 없는 것으로 다룹니다)
  takes: (file) => ({ units: /\.pptx$/i.test(file.name), blocks: false, restore: /\.pptx$/i.test(file.name) }),
  // 장마다의 글 — 이미 파싱된 결과를 돌려주는 곳이 있으면 그것을 이 모양으로 옮기면 됩니다
  async readUnits(file, { onStep } = {}) {
    const parsed = await myParse(file);
    return { kind: 'pptx', aspect: 16 / 9, units: parsed.pages.map((p, i) => ({ n: i + 1, title: p.title, text: p.text })) };
  },
  // 장마다 1280×720 HTML — 그림은 src="wmimg:<id>" 로 적고 images(Map<id, Blob>)에 담습니다
  async restoreSlides(file, { id, maxSlides, onProgress } = {}) {
    return { kind: 'pptx', editable: true, ratio: 16 / 9, warnings: [], images: new Map(), slides: [] };
  },
};
```

- 적지 않은 함수(위에서는 `readBlocks`)는 기본 파서가 맡습니다. `takes` 를 적지 않으면 기본 파서가 읽는 형식을 그대로 받습니다.
- 장 번호 `n` 은 `readUnits` 와 `restoreSlides` 가 같은 장을 가리켜야 합니다. 장표를 살려 쓸 때는 글이 읽힌 장만 그 번호의 복원한 장으로 놓입니다.
- 읽지 못하면 사람에게 보일 문장을 `message` 로 가진 `Error` 를 던집니다.
- 확인: `node app/tests/file-parser.mjs` (기본 파서 · 바꾼 파서 · 계약 검사, Chromium · WebKit).
