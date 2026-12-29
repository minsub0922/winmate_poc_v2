// 첨부 · 검토 파일을 읽기 전의 확인과 오류 문장 — 읽는 일은 이 브라우저의 파서(services/file-parser · domain/review/parse-document.js)가 한다.
export const MAX_DOCUMENT_BYTES = 60 * 1048576;
const failure = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

/** 문서 보안(DRM)이 걸린 파일인가 — 원래 형식 대신 보안 머리말로 시작한다 */
export async function isProtectedFile(file) {
  const header = await file.slice(0, 32).arrayBuffer();
  return /^<## \S+ DRM FILE/.test(new TextDecoder().decode(header));
}
/** 이 브라우저에서 읽을 수 없는 파일이면 까닭을 담아 던진다 */
export async function assertReadable(file) {
  if (await isProtectedFile(file)) throw failure('document_protected_input', '문서 보안이 걸린 파일이라 읽지 못했어요. 보안을 해제한 파일로 다시 올려 주세요.', { requiresNewFile: true });
  if (/\.ppt$/i.test(file.name || '')) throw failure('document_unsupported', '예전 PowerPoint 형식(.ppt)은 읽을 수 없어요. PPTX로 저장해 다시 올려 주세요.', { requiresNewFile: true });
}
export function isDocumentTooLarge(error) {
  return Number(error?.status) === 413 || error?.code === 'document_too_large' || /(?:HTTP\s*413|요청 실패\s*\(413\))/.test(error?.message || '');
}
/** 화면에 보일 오류로 — 용량 초과는 무엇을 하면 되는지까지 적는다 */
export function documentError(error) {
  if (error?.code === 'cancelled' || error?.name === 'AbortError' || !isDocumentTooLarge(error)) return error;
  const limit = error?.code === 'document_too_large' && error?.message && !/^요청 실패/.test(error.message) ? error.message : '파일이 업로드 한도를 넘었습니다.';
  return failure('document_too_large', limit.includes('다시 올려 주세요') ? limit : `${limit} 파일 용량을 줄이거나 문서를 나누어 다시 올려 주세요.`, { status: 413, retryable: false, requiresNewFile: true });
}
