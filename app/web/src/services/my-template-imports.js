// PPTX → My 템플릿 가져오기 — 이 브라우저가 뒤에서 변환한다. 다른 화면으로 가도 이어지고, 새로 고쳐도 대기열에서 다시 이어 간다.
//   작업: { id, fileName, state(queued · running · done · error), st: { phase(read · slide · image · done · error), n, total, err? }, warn[], count, revision }
//   원본 파일과 변환한 장은 저장(또는 취소)할 때까지 IndexedDB(winmate-imports)에 계정별로 둔다.
import { useEffect, useSyncExternalStore } from "react";
import { getBootstrap } from "../api/bootstrap.js";
import { openDatabase } from "../repositories/browser.js";
import { uid } from "../domain/proposals/id.js";
import { classifyPart } from "../domain/proposals/parts.js";
import { dropImages, imgUrl, myMeta, newF, putImages, rawHtml, saveTemplates } from "../repositories/templates.js";
import { unregisterLayout } from "./catalog.js";
import { MAX_DOCUMENT_BYTES, assertReadable } from "./document-errors.js";

export const MY_TEMPLATE_ACCEPT = ".pptx";
export const UNSUPPORTED_TEMPLATE_FORMAT = "지원하지 않는 파일 형식입니다. PPTX(.pptx)만 업로드할 수 있어요.";
export const isMyTemplateFile = (file) => /^.+\.pptx$/i.test(file.name);

const PAGE = 24; // 한 번에 넘기는 장 수
const owner = () => getBootstrap().user?.username || "";
const records = new Map(); // id → { id, owner, at, file, pages, images, warn }
let jobs = [], restoring, chain = Promise.resolve(), database;
const subs = new Set();
const emit = () => { for (const f of subs) f(); };
const patch = (id, value) => {
  jobs = jobs.map((job) => (job.id === id ? { ...job, ...value, revision: job.revision + 1 } : job));
  emit();
};

function db() {
  return database ||= new Promise((resolve) => {
    try {
      const request = openDatabase("winmate-imports", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("jobs", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}
/** 저장 공간이 없거나 모자라면 이번 방문 동안만 남는다 */
async function store(mode, run) {
  const handle = await db();
  if (!handle) return null;
  return new Promise((resolve) => {
    const tx = handle.transaction("jobs", mode), request = run(tx.objectStore("jobs"));
    tx.oncomplete = () => resolve(request?.result ?? null);
    tx.onerror = tx.onabort = () => resolve(null);
  });
}

async function convert(id) {
  const record = records.get(id);
  if (!record) return;
  patch(id, { state: "running", st: { phase: "read", n: 0, total: 0 } });
  try {
    await assertReadable(record.file);
    const [buffer, { convertPptx }] = await Promise.all([record.file.arrayBuffer(), import("../domain/slides/import/pptx2html.js")]);
    let last = 0;
    const result = await convertPptx(buffer, { prefix: id, signal: record.controller.signal, onProgress: (n, total, phase) => {
      if (Date.now() - last < 200 && n < total) return;
      last = Date.now();
      if (records.has(id)) patch(id, { st: { phase: phase === "image" ? "image" : "slide", n, total, note: phase === "image" ? "사진을 정리하는 중…" : "" } });
    } });
    if (!records.has(id)) return;
    if (!result.slides.length) throw new Error("슬라이드가 없는 파일이에요");
    const base = record.file.name.replace(/\.pptx$/i, "");
    record.images = [...result.images];
    record.warn = result.warnings || [];
    record.pages = result.slides.map((s) => ({
      meta: myMeta({ f: newF(), name: (s.title || (result.mode === "layouts" ? s.layoutName : "") || base + " " + s.n + "쪽").slice(0, 40), p: classifyPart(s.title) || "", when: base + " · " + s.n + "쪽",
        kind: "pptx", file: record.file.name, page: s.n, batch: id, text: s.text, title: s.title, nT: s.nT, nI: s.nI, pf: s.pf }),
      html: s.html, on: !s.hidden, hidden: !!s.hidden, restored: true,
    }));
    await putImages(new Map(record.images));
    await store("readwrite", (s) => s.put(saved(record)));
    if (records.has(id)) finished(record);
  } catch (error) {
    if (!records.has(id)) return;
    console.error(error);
    patch(id, { state: "error", st: { phase: "error", err: error?.message || String(error) } });
    void store("readwrite", (s) => s.delete(id)); // 다시 열어도 같은 오류다 — 대기열에는 이번 방문에만 보인다
  }
}
const saved = ({ controller, ...record }) => record;
const finished = (record) => patch(record.id, { state: "done", warn: record.warn, count: record.pages.length, st: { phase: "done", n: record.pages.length, total: record.pages.length } });
const add = (record) => {
  record.controller = new AbortController();
  records.set(record.id, record);
  jobs = [{ id: record.id, fileName: record.file.name, state: "queued", st: { phase: "read", n: 0, total: 0 }, warn: [], count: 0, revision: 0 }, ...jobs];
  emit();
};
/** 한 번에 한 파일씩 변환한다 */
const enqueue = (id) => { chain = chain.then(() => convert(id)); };

function restore() {
  return restoring ||= (async () => {
    const mine = ((await store("readonly", (s) => s.getAll())) || []).filter((record) => record.owner === owner() && !records.has(record.id));
    for (const record of mine.sort((a, b) => a.at - b.at)) {
      add(record);
      if (!record.pages) { enqueue(record.id); continue; }
      await putImages(new Map(record.images));
      finished(record);
    }
  })();
}
const NONE = [];
export function useMyImports(enabled) {
  useEffect(() => { if (enabled) void restore(); }, [enabled]);
  const list = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => jobs);
  return { jobs: enabled ? list : NONE, refresh: emit };
}
export async function enqueueMyImport(file, onCreated) {
  if (!isMyTemplateFile(file)) throw new Error(UNSUPPORTED_TEMPLATE_FORMAT);
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("파일당 업로드 한도는 60MB입니다.");
  await restore();
  const record = { id: uid("p"), owner: owner(), at: Date.now(), file };
  add(record);
  onCreated();
  await store("readwrite", (s) => s.put(saved(record)));
  enqueue(record.id);
}
const need = (id) => {
  const record = records.get(id);
  if (!record) throw new Error("가져온 파일을 찾지 못했어요. 다시 올려 주세요.");
  return record;
};
/** after 뒤의 장들 — { pages, cursor, more } */
export async function getMyImportPages(id, after) {
  const pages = (need(id).pages || []).slice(after, after + PAGE), cursor = after + pages.length;
  return { pages, cursor, more: cursor < (records.get(id)?.pages?.length || 0) };
}
export const myImportImage = (id, token) => imgUrl(token) || "about:blank#" + token;

async function forget(id) {
  const record = records.get(id);
  records.delete(id);
  jobs = jobs.filter((job) => job.id !== id);
  emit();
  record?.controller.abort();
  await store("readwrite", (s) => s.delete(id));
  for (const { meta } of record?.pages || []) if (!rawHtml(meta.f)) unregisterLayout(meta.f);
  if (record?.images) await dropImages(record.images.map(([token]) => token));
}
export const removeMyImport = forget;
export async function saveMyImport(id, pages) {
  need(id);
  const metas = await saveTemplates(pages.filter((page) => page.on).map(({ meta, html, editedHtml }) => ({ meta, html: editedHtml || html })));
  await forget(id);
  return metas;
}
