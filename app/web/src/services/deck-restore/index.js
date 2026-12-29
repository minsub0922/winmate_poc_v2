// 올린 제안서를 우리 레이아웃으로 복원한다 — 실제 PPT 의 장과 최대한 같은 모양으로(사용자 지시 2026-11-27).
// 파일을 장으로 되살리는 일은 파일 파서(services/file-parser restoreSlides)가 한다 — 기본 파서는:
//   PPTX  domain/slides/import/pptx2html.js convertPptx — 꾸러미를 직접 읽어(테마 색 · 글꼴, 마스터 → 레이아웃 → 장의 상속, 도형 · 선 · 그림 · 표 · 차트 · 그룹)
//         1280×720 레이아웃 HTML 로 되살린다. 글은 문단마다 고칠 수 있는 칸(data-tb), 장 위의 그림은 그림 칸(data-img)이 된다. 「내 템플릿」의 PPTX 올리기와 같은 변환이다.
//   PDF   쪽을 그림으로 그려 한 장을 채운다(글은 그림 안에 있어 고칠 수 없다 — 글은 따로 읽은 것을 쓴다).
// 백그라운드로 돈다 — 한 장씩 바꾸며 사이사이 화면에 차례를 넘기므로(변환기가 장마다 양보한다) 그동안에도 대화는 이어진다.
// 결과는 서버에 데이터로만 보관한다(repositories/chat-decks.js) — 화면의 라이브러리에는 넣지 않는다. 제안서에 놓는 일은 services/proposal-chat/engine.js.
import { fileKind } from '../../domain/review/parse.js';
import { takes, restoreSlides } from '../file-parser/index.js';
import { restoredLayoutId, RESTORE_MAX_SLIDES, RESTORE_VERSION } from '../../domain/proposals/deck-restore.js';
import { newDeckId, saveDeck } from '../../repositories/chat-decks.js';

/** 복원할 수 있는 파일인가 — 장(쪽)으로 이루어진 제안서 */
export const canRestore = (file) => !!file && ['pptx', 'pdf'].includes(fileKind(file.name)) && takes(file).restore;

/**
 * 파일을 복원해 보관한다. onProgress({ phase: 'slide' | 'image' | 'save', n, total }).
 * → deck = { v, id, name, size, type, kind, at, ratio, editable, slides: [{ n, f, html, title, text, nT, nI, pf }], images: [그림 id], warnings }
 */
export async function restoreDeck(file, { id = newDeckId(), onProgress, signal } = {}) {
  const stopped = () => { if (signal?.aborted) throw Object.assign(new Error('복원을 멈췄어요.'), { code: 'cancelled', name: 'AbortError' }); };
  stopped();
  if (!canRestore(file)) throw new Error('PPTX · PDF 제안서만 복원할 수 있어요.');
  const read = await restoreSlides(file, { id, maxSlides: RESTORE_MAX_SLIDES, onProgress });
  stopped();
  const slides = read.slides.filter((s) => !s.hidden).map((s) => ({ n: s.n, f: restoredLayoutId(id, s.n), html: s.html, title: s.title, text: s.text, nT: s.nT, nI: s.nI, pf: s.pf }));
  if (!slides.length) throw new Error('파일에서 복원할 장을 찾지 못했어요.');
  const deck = { v: RESTORE_VERSION, id, name: file.name, size: file.size, type: fileKind(file.name), kind: read.kind, at: Date.now(), ratio: read.ratio, editable: read.editable,
    slides, images: [...read.images.keys()], warnings: read.warnings.slice(0, 40) };
  const saved = await saveDeck(deck, read.images, { onProgress: (n, total) => onProgress && onProgress({ phase: 'save', n, total }) });
  return { deck, saved };
}
