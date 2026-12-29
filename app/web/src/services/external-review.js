// 검토할 바깥 파일 → 검토 문서. 구조(글 · 표 · 노트 · 쪽 번호)와 원본 화면을 한 번에 읽는다(domain/review/parse-document.js).
import { fileKind, parseFiles, prepareFilePreviews } from "../domain/review/parse.js";
import { assertReadable } from "./document-errors.js";

export function reviewSourceKind(doc) {
  return doc?.source?.type === "proposal" || doc?.parsing?.provider === "winmate" ? "native_proposal" : "external_file";
}
const hasScreens = (doc) => !!(doc.images?.length || doc.units.some((unit) => unit.previewHtml || unit.pageImage?.src || unit.thumb));

export async function externalReviewDocument(files, onStep, { signal } = {}) {
  const list = Array.from(files);
  for (const file of list) await assertReadable(file);
  const doc = await parseFiles(list, onStep, { signal });
  signal?.throwIfAborted();
  if (doc.kind === "pdf") doc.unitLabel = "쪽";
  doc.reviewSource = "external_file";
  doc.previewStatus = hasScreens(doc) ? "ready" : ["pdf", "pptx"].includes(doc.kind) ? "pending" : "unavailable";
  return doc;
}
/** 본문만 남은 검토에 원본 화면을 다시 붙인다(원래 문서는 바꾸지 않는다) */
export async function externalReviewPreview(doc, files, onStep, { signal } = {}) {
  const preview = { ...doc, files: [...doc.files || []], units: doc.units.map((unit) => ({ ...unit })) };
  if (!hasScreens(preview) && files.some((file) => ["pptx", "pdf"].includes(fileKind(file.name)))) await prepareFilePreviews(preview, files, onStep, { signal });
  preview.previewStatus = hasScreens(preview) ? "ready" : "unavailable";
  return preview;
}
