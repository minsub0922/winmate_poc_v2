// 제안서 옮기기 모듈 — 올린 제안서(PPTX · PDF)를 우리 레이아웃의 구성으로 옮기는 첫 단계.
//   readDeck(file)          파일 → { doc, slides }                       (파일 파서: services/file-parser — 모델 없음)
//   planDeck(slides)        장 → 관리자 「전체 파트」의 파트 | skip        (서버 작업 chat.deck_plan — Decision 모델이 있으면 Decision, 없으면 LLM)
//   importDeck(file)        위 둘 + 구성 고르기 + 요구사항에 넣을 글       → DeckImport
// DeckImport = {
//   file: { name, size, type }, slides: [{ n, title, text, pics, tables, charts }],
//   plan: { parts: [{ key, slides: [n] }], skipped: [n], over },         파트는 원본에 처음 나온 순서
//   composition: { base, drop, missing } | null,                         관리자 구성과 그 구성에서 뺄 파트(domain/proposals/deck-plan.js pickComposition)
//   record, segs,                                                        고객 요구사항에 넣을 첨부 기록과 글(파트별로 묶은 원본 내용)
//   summary: { parts: [{ key, n }], slides, skipped, over }, branch, model
// }
// 이 모듈은 제안서를 바꾸지 않는다 — 결과를 받아 요구사항으로 저장하고(같은 요약 · 매칭) 그 구성으로 레이아웃 자동 구성을 시작하는 것은
// 부르는 쪽(services/proposal-chat/engine.js)이다. 장은 원본의 그림을 옮기지 않고, 원본의 내용으로 우리 파트의 레이아웃을 다시 구성한다.
import { postJson } from '../../api/client.js';
import { uid } from '../../repositories/proposals.js';
import { fileKind } from '../../domain/review/parse.js';
import { readUnits } from '../file-parser/index.js';
import { sourceDigest } from '../../domain/proposals/requirement-summary.js';
import { sourceSeg, segsText } from '../../domain/proposals/table-seg.js';
import { blocksToSegs, extensionOf } from '../attachment-extract.js';
import { TOCS, loadTocContent } from '../../domain/templates/toc_templates.js';
import { CATALOG_PARTS, partLabel } from '../../domain/templates/part_catalog.js';
import { allTemplates } from '../layout-compose.js';
import { deckSlides, planRequest, groupPlan, pickComposition, deckBlocks, deckSummary, DECK_MAX_SLIDES } from '../../domain/proposals/deck-plan.js';

/** 장으로 이루어진 파일인가(제안서로 옮길 수 있는 형식) */
export const isDeckFile = (file) => ['pptx', 'pdf'].includes(fileKind(file && file.name));

/** 파일을 읽어 장으로 — doc 를 주면 다시 읽지 않는다 */
export async function readDeck(file, { onStep, doc } = {}) {
  if (!isDeckFile(file)) throw new Error('PPTX · PDF 제안서만 옮길 수 있어요.');
  const parsed = doc || await readUnits(file, { onStep });
  const slides = deckSlides(parsed);
  if (!slides.length) throw new Error('파일에서 옮길 장을 찾지 못했어요.');
  return { doc: parsed, slides };
}

/** 파트 목록 — 관리자 「전체 파트」(목록 순서 · 목록 이름 · 그 파트가 하는 일) */
export const deckParts = () => CATALOG_PARTS.filter((key) => TOCS[key]).map((key) => ({ key, name: partLabel(key), goal: TOCS[key].goal || '' }));

/** 장 → 파트. 서버가 모든 장에 답하지 않으면 오류(일부만 옮기지 않는다) */
export async function planDeck(slides, { signal } = {}) {
  const parts = deckParts();
  const body = planRequest(slides, parts);
  const result = await postJson('/api/proposal-chat/deck-plan', body, signal);
  const rows = result && result.mode === 'real' && result.data && Array.isArray(result.data.slides) ? result.data.slides : null;
  const keys = new Set([...parts.map((p) => p.key), 'skip']);
  if (!rows || rows.length !== body.slides.length || rows.some((r) => !r || !keys.has(r.part)) || new Set(rows.map((r) => r.n)).size !== rows.length
    || body.slides.some((s) => !rows.some((r) => r.n === s.n))) {
    throw Object.assign(new Error('제안서의 장을 파트로 나누지 못했어요. 다시 시도해 주세요.'), { code: 'invalid_output' });
  }
  return { rows, parts, branch: result.branch || '', model: result.model || '' };
}

/** 파일 하나를 옮길 준비 — 읽기 → 파트 나누기 → 구성 고르기 → 요구사항 글 */
export async function importDeck(file, { signal, onStep, doc } = {}) {
  const read = await readDeck(file, { onStep, doc });
  onStep && onStep('장을 우리 파트로 나누는 중');
  const planned = await planDeck(read.slides, { signal });
  const plan = groupPlan(planned.rows, read.slides, planned.parts.map((p) => p.key));
  if (!plan.parts.length) throw new Error('이 파일에서 제안서의 파트에 들어갈 내용을 찾지 못했어요.');
  await loadTocContent();
  const composition = pickComposition(plan.parts.map((p) => p.key), allTemplates().map((t) => ({ id: t.id, tocs: t.tocs })));
  const blocks = deckBlocks(plan, read.slides, (key) => partLabel(key));
  const body = blocksToSegs(blocks);
  const record = { id: uid('f'), name: file.name, size: file.size, type: extensionOf(file.name), text: '', memo: '',
    note: `제안서 ${read.slides.length}장 → 파트 ${plan.parts.length}개` + (plan.over ? ` · ${DECK_MAX_SLIDES}장까지만 읽었어요` : '') };
  if (body.length) { body[0] = { t: '\n' + body[0].t }; body[body.length - 1] = { t: body[body.length - 1].t + '\n' }; }
  const segs = body.length ? [sourceSeg(record.id, file.name), ...body] : [];
  if (segs.length) Object.assign(record, { inlined: true, inlineChars: segsText(body).length, inlineKey: sourceDigest(segsText(segs).trimEnd()) });
  return { file: { name: file.name, size: file.size, type: record.type }, slides: read.slides, plan, composition, record, segs,
    summary: deckSummary(plan, read.slides), branch: planned.branch, model: planned.model };
}
