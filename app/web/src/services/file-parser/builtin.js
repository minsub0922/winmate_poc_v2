// 기본 파서 — 이 브라우저 안에서 파일을 직접 읽는다(모델 · 서버 없음). 계약: contract.js.
//   readUnits      domain/review/parse-document.js (PPTX 꾸러미 · PDF 글 · DOCX · TXT)
//   readBlocks     services/attachment-extract.js  (PPTX · DOCX · XLSX · CSV · HTML · TXT)
//   restoreSlides  domain/slides/import/pptx2html.js convertPptx (PPTX) · PDF 는 쪽 그림 하나가 한 장
import { parseFiles, fileKind } from '../../domain/review/parse.js';
import { extractBlocks, readsHere } from '../attachment-extract.js';

const UNIT_KINDS = ['pptx', 'pdf', 'docx', 'txt'];
const DECK_KINDS = ['pptx', 'pdf'];
const PDF_PAGE_WIDTH = 1920; // 쪽 그림이 곧 장이다 — 큰 화면 · 내보낸 PPT 에서도 글이 또렷하게(검토 화면의 1100px 로는 흐리다)
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** PDF 의 한 쪽 — 쪽 그림 하나가 장을 채운다(비율이 다르면 가운데에 맞춘다) */
const pageHtml = (token, label) => '<div data-my="pdf" data-keep-font="1" style="width:1280px;height:720px;position:relative;overflow:hidden;background:#ffffff;">'
  + `<div data-sp="1" style="position:absolute;left:0;top:0;width:1280px;height:720px;display:flex;align-items:center;justify-content:center;"><img src="wmimg:${token}" alt="${esc(label)}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;"></div></div>`;

export function takes(file) {
  const kind = fileKind(file && file.name);
  return { units: UNIT_KINDS.includes(kind), blocks: !!file && readsHere(file), restore: DECK_KINDS.includes(kind) };
}

export function readUnits(file, { onStep } = {}) {
  return parseFiles([file], onStep, { textOnly: true });
}

export function readBlocks(file) {
  return extractBlocks(file);
}

async function restorePptx(file, id, maxSlides, onProgress) {
  const [buffer, { convertPptx }] = await Promise.all([file.arrayBuffer(), import('../../domain/slides/import/pptx2html.js')]);
  const result = await convertPptx(buffer, { prefix: id, maxSlides, onProgress: (n, total, phase) => onProgress && onProgress({ phase, n, total }) });
  return { kind: 'pptx', editable: true, ratio: result.ratio, warnings: result.warnings || [], images: result.images,
    slides: result.slides.map((s) => ({ n: s.n, html: s.html, title: s.title || '', text: s.text || '', nT: s.nT || 0, nI: s.nI || 0, pf: s.pf || 0, hidden: !!s.hidden })) };
}

async function restorePdf(file, id, maxSlides, onProgress) {
  const { parseFiles: parseFull } = await import('../../domain/review/parse-document.js');
  const doc = await parseFull([file], (note) => onProgress && onProgress({ phase: 'slide', n: 0, total: 0, note }), { pageWidth: PDF_PAGE_WIDTH, pageQuality: 0.86 });
  const pages = new Map((doc.images || []).map((x) => [x.n, x.blob]));
  const images = new Map(), slides = [];
  for (const unit of (doc.units || []).filter((u) => !u.hidden).slice(0, maxSlides)) {
    const blob = pages.get(unit.n);
    if (!blob) continue;
    const token = id + '-' + unit.n;
    images.set(token, blob);
    slides.push({ n: unit.n, html: pageHtml(token, unit.title || unit.n + '쪽'), title: String(unit.title || '').slice(0, 60), text: String(unit.text || ''), nT: 0, nI: 0, pf: 1 });
  }
  return { kind: 'pdf', editable: false, ratio: doc.aspect || 16 / 9, warnings: [], images, slides };
}

export function restoreSlides(file, { id, maxSlides = 200, onProgress } = {}) {
  return fileKind(file.name) === 'pptx' ? restorePptx(file, id, maxSlides, onProgress) : restorePdf(file, id, maxSlides, onProgress);
}
