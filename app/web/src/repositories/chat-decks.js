// 대화에 올린 파일을 서버에 데이터로 보관한다 — 화면의 라이브러리(「내 템플릿」 · 레이아웃 목록)에는 넣지 않는다.
//   1) 복원한 제안서: 올린 제안서(PPTX · PDF)를 우리 레이아웃으로 되살린 것(services/deck-restore/index.js). 장마다의 레이아웃 HTML · 글과 그림.
//      deck = { v, id, name, size, type, kind: 'pptx' | 'pdf', at, ratio, slides: [{ n, f, html, title, text, nT, nI, pf, hidden }], images: [그림 id], warnings }
//      html 안의 그림은 'wmimg:<그림 id>' 로 적혀 있고, 그릴 때(registerDeck) 주소로 바뀐다.
//   2) 원본 파일: 올린 파일 그대로(요구서의 「상세」에서 보고, 새로 고친 뒤에도 이어서 읽는다).
// 저장하는 곳: 로그인 계정이면 서버(계정 저장소 — 기록은 chat-decks 묶음, 그림 · 원본은 blob) + 이 브라우저의 사본(IndexedDB).
//              계정이 없으면(로그인 없이 쓰는 환경) 이 브라우저에만.
import { openDatabase } from './browser.js';
import { accountSyncActive, putDocument, getDocument, putBlob, blobUrl } from './account-sync.js';
import { fetchResource } from '../api/client.js';
import { registerLayout } from '../services/catalog.js';
import { myMeta } from './templates.js';
import { isRestoredLayout, deckOfLayout } from '../domain/proposals/deck-restore.js';

const COLLECTION = 'chat-decks';
const MAX_BLOB = 24 * 1024 * 1024;            // 서버가 받는 파일 하나의 크기(app/api/account_data.py MAX_BLOB)
const SERVER_IMAGE = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']);
const decks = new Map();                       // id → deck (이 탭)
const urls = new Map();                        // blob id → 이 탭의 object URL(이 브라우저에만 있는 그림)
const registered = new Set();                  // 레이아웃으로 등록한 deck id

export const newDeckId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const newFileId = () => 'cf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const imageBlobId = (deckId, imageId) => 'dk-' + deckId + '-' + imageId;

let database;
function db() {
  if (!database) database = new Promise((resolve) => {
    try {
      const request = openDatabase('winmate-chat-decks', 1);
      request.onupgradeneeded = () => { request.result.createObjectStore('decks'); request.result.createObjectStore('blobs'); };
      request.onsuccess = () => resolve(request.result); request.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
  return database;
}
async function localPut(store, key, value) {
  try {
    const base = await db();
    if (base) await new Promise((resolve) => { const tx = base.transaction(store, 'readwrite'); tx.objectStore(store).put(value, key); tx.oncomplete = tx.onerror = tx.onabort = resolve; });
  } catch { /* 이 탭의 메모리에는 있다 */ }
}
async function localGet(store, key) {
  try {
    const base = await db();
    if (!base) return null;
    return await new Promise((resolve) => { const request = base.transaction(store).objectStore(store).get(key); request.onsuccess = () => resolve(request.result ?? null); request.onerror = () => resolve(null); });
  } catch { return null; }
}

/** 서버가 받는 그림 형식이 아니면(BMP · AVIF …) PNG 로 바꾼다 — 바꾸지 못하면 그대로 */
async function serverImage(blob) {
  if (SERVER_IMAGE.has(blob.type)) return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    const png = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    return png || blob;
  } catch { return blob; }
}

/**
 * 복원한 제안서를 보관한다 — images: Map<그림 id, Blob>. 계정이 있으면 서버에 올리고(그림 먼저, 그다음 기록), 이 브라우저에도 사본을 둔다.
 * → { where: 'account' | 'local', images: 올린 그림 수, failed: 올리지 못한 그림 수 }
 */
export async function saveDeck(deck, images = new Map(), { onProgress } = {}) {
  decks.set(deck.id, deck);
  let failed = 0, n = 0;
  const total = images.size;
  for (const [imageId, raw] of images) {
    const id = imageBlobId(deck.id, imageId);
    const blob = await serverImage(raw);
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob));
    await localPut('blobs', id, blob);
    if (accountSyncActive()) {
      try { if (blob.size > MAX_BLOB || !(await putBlob(id, blob))) failed += 1; } catch { failed += 1; }
    }
    n += 1;
    if (onProgress) onProgress(n, total);
  }
  await localPut('decks', deck.id, deck);
  if (!accountSyncActive()) return { where: 'local', images: total, failed: 0 };
  const stored = await putDocument(COLLECTION, deck.id, deck).catch(() => false);
  if (!stored) throw new Error('복원한 제안서를 서버에 저장하지 못했어요.');
  return { where: 'account', images: total - failed, failed };
}

/** 보관한 복원본 — 이 탭 → 이 브라우저 → 서버 순으로 찾는다. 없으면 null */
export async function loadDeck(id) {
  if (!id) return null;
  if (decks.has(id)) return decks.get(id);
  let deck = await localGet('decks', id);
  if (!deck && accountSyncActive()) {
    try { deck = await getDocument(COLLECTION, id); } catch { deck = null; }
    if (deck) void localPut('decks', id, deck);
  }
  if (deck) decks.set(id, deck);
  return deck || null;
}
export const cachedDeck = (id) => decks.get(id) || null;

/** 그림의 주소 — 이 브라우저에 있으면 그 사본, 아니면 서버의 blob */
async function imageUrl(deckId, imageId) {
  const id = imageBlobId(deckId, imageId);
  if (urls.has(id)) return urls.get(id);
  const local = await localGet('blobs', id);
  if (local) { urls.set(id, URL.createObjectURL(local)); return urls.get(id); }
  return accountSyncActive() ? blobUrl(id) : '';
}

/**
 * 복원본의 장을 레이아웃으로 등록한다(layoutHtml(f) 가 그 장을 돌려준다 — 장 카드 · 팝업 · PPTX 내보내기가 그대로 쓴다).
 * 첫 장이 표지(cover)면 표지 레이아웃으로 등록한다(제안서의 맨 앞에 놓이고 목차 버블이 되지 않는다). 한 번만 등록한다.
 */
export async function registerDeck(deck, { cover = null, partOf = {} } = {}) {
  if (!deck || registered.has(deck.id)) return !!deck;
  const base = String(deck.name || '').replace(/\.[^.]+$/, '');
  for (const slide of deck.slides) {
    const ids = [...new Set([...String(slide.html || '').matchAll(/wmimg:([\w-]+)/g)].map((m) => m[1]))];
    const map = new Map(await Promise.all(ids.map(async (imageId) => [imageId, await imageUrl(deck.id, imageId)])));
    const html = String(slide.html || '').replace(/wmimg:([\w-]+)/g, (token, imageId) => map.get(imageId) || token);
    const isCover = cover != null && slide.n === cover;
    const meta = myMeta({ f: slide.f, name: isCover ? '표지' : (slide.title || base + ' ' + slide.n + '쪽').slice(0, 40), p: isCover ? 'cover' : (partOf[slide.n] || ''),
      when: base + ' · ' + slide.n + '쪽', kind: 'pptx', file: deck.name, page: slide.n, batch: deck.id, text: slide.text, title: slide.title, nT: slide.nT, nI: slide.nI, pf: slide.pf, at: deck.at });
    registerLayout({ ...meta, g: '올린 제안서', restored: deck.id }, html);
  }
  registered.add(deck.id);
  return true;
}

/** 제안서가 쓰는 복원본을 모두 등록한다(화면을 열 때) — 장의 레이아웃 id 에서 복원본을 찾는다. → 등록한 복원본 수 */
export async function ensureProposalDecks(p) {
  const ids = new Set();
  for (const part of (p && p.parts) || []) for (const x of part.layouts || []) if (isRestoredLayout(x.f)) ids.add(deckOfLayout(x.f));
  let done = 0;
  for (const id of ids) {
    if (registered.has(id)) { done += 1; continue; }
    const deck = await loadDeck(id);
    const cover = (p.chat && p.chat.deck && p.chat.deck.id === id && p.chat.deck.cover) || null;
    if (deck && await registerDeck(deck, { cover })) done += 1;
  }
  return done;
}
export const deckRegistered = (id) => registered.has(id);

// ---------------------------------------------------------------- 원본 파일
const files = new Map(); // 파일 id → File (이 탭)
/** 올린 파일을 보관한다 — 이 탭 · 이 브라우저, 그리고 계정이 있으면 서버(24MB 까지). → 서버에 올렸는가 */
export async function saveSourceFile(id, file) {
  files.set(id, file);
  await localPut('blobs', id, file);
  if (!accountSyncActive() || file.size > MAX_BLOB) return false;
  try { return await putBlob(id, new Blob([file], { type: 'application/octet-stream' })); } catch { return false; }
}
/** 보관한 원본 파일 — { id, name, type } 으로 찾는다. 없으면 null */
export async function loadSourceFile({ id, name = 'file', mime = '' }) {
  if (!id) return null;
  if (files.has(id)) return files.get(id);
  let blob = await localGet('blobs', id);
  if (!blob && accountSyncActive()) {
    try { const response = await fetchResource(blobUrl(id)); if (response.ok) blob = await response.blob(); } catch { blob = null; }
    if (blob) void localPut('blobs', id, blob);
  }
  if (!blob) return null;
  const file = new File([blob], name, { type: mime || (blob.type !== 'application/octet-stream' ? blob.type : '') });
  files.set(id, file);
  return file;
}
export const heldSourceFile = (id) => files.get(id) || null;
