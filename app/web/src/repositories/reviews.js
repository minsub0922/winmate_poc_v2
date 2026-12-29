
import { fetchResource } from '../api/client.js';
import { refreshProposalCover } from '../domain/templates/refresh_proposal_cover.js';
import { registerCollection, noteChange, accountSyncActive, putDocument, getDocument, deleteDocument, documentIds, putBlob, blobUrl } from './account-sync.js';
import { changeRecord } from './record-update.js';
import { recordsJson } from './record-json.js';
import { requireLogin } from '../api/session.js';
import { browserStorage, openDatabase } from './browser.js';
import { getBootstrap } from '../api/bootstrap.js';
import { mergeSampleReviews, sampleReviewDoc } from './sample-reviews.js';
// Review history (localStorage) + parsed documents (IndexedDB) + the evaluation runner.
// The evaluation is the server review (proposal_score, AI): the browser parses the file, reads the profile, picks the
// criteria that apply (criteria.js `when`) and measures the layout geometry — all deterministic — then submits one server
// job. The job routes and scores criteria 1 · 2 · 3; the report maps them onto the existing 0~100 scale (1→0 · 2→50 · 3→100)
// for the criteria the server actually scored. No local model call and no rule score: a failed job leaves the review in
// `error` with its parsed document kept for 다시 시도.
import { useSyncExternalStore } from 'react';
import { uid, getProposal, getProposals } from './proposals.js';
import { parseFiles, fileKind } from '../domain/review/parse.js';
import { sameReviewDocument } from '../domain/review/preview.js';
import { buildProfile, selectCriteria, aggregate } from '../domain/review/analyze.js';
import { isReviewExcluded, missingReviewScores } from "../domain/review/completeness.js";
import { CAT, CRITERIA, verdictOf, REVIEW_CRITERIA_VERSION, normalizeCriteriaIds, criteriaForReview } from '../domain/review/criteria.js';
import { planForFresh, submitPocJob, cancelPocJob, requestErrorText, modelFailed, MODEL_FAILED_TEXT } from '../services/poc-client.js';
import { trackJob, registerJobHandler, cancelJob, getJobRecord } from './jobs.js';
import { withRequirementSummary, taskRequirementContext } from '../services/requirement-summary.js';
import { documentError, isDocumentTooLarge } from "../services/document-errors.js";
import { proposalReviewDocument, proposalReviewRequirements, proposalReviewAvailability } from "../services/proposal-review.js";
import { externalReviewDocument, externalReviewPreview, reviewSourceKind } from "../services/external-review.js";
import { recordFailure } from "../services/telemetry.js";
import { reviewPixelImages } from "../services/review-image-analysis.js";

const KEY = 'winmate.v2.reviews';
const DRAFT_KEY = "winmate.v2.review-drafts";
const MAX = 20;
/** 1 · 2 · 3 rubric score → the report's 0~100 scale. */
export const RUBRIC_TO_100 = { 1: 0, 2: 50, 3: 100 };
// A server criterion score counts as AI only when the server says the model scored it.
const RULE_MODES = new Set(['rules', 'rules-fallback']);

function onLoad(r) {
  if (r?.sourceKind === "external_file" && ["pending", "loading"].includes(r.previewStatus)) {
    r = { ...r, previewStatus: "unavailable", previewStep: "" };
  }
  if (r && isDocumentTooLarge({ message: r.error, status: r.errorStatus, code: r.errorCode })) {
    r = { ...r, error: documentError({ message: r.error, status: 413, code: r.errorCode }).message, errorStatus: 413, errorCode: "document_too_large", requiresNewFile: true };
  }
  if (!r || r.status !== 'running') return pocOnLoad(r);
  // a server job keeps running across reloads (repositories/jobs.js follows it); anything else was cut off in the browser
  if (r.poc && r.poc.jobId && r.poc.status === 'running') return r;
  return pocOnLoad({ ...r, status: 'interrupted' });
}
function inHistory(r) {
  if (typeof r.documentParsed === "boolean") return r.documentParsed;
  if (r.status === "done" || r.units?.length || r.profile || r.poc?.jobId) return true;
  return r.stage !== "parse";
}
function reviewState(records) {
  let historyCount = 0, draftCount = 0;
  const reviews = records.filter((r) => inHistory(r) ? historyCount++ < MAX + 5 : draftCount++ < MAX);
  return { reviews, history: reviews.filter(inHistory) };
}
function readRecords(key) {
  try {
    const v = JSON.parse(browserStorage.getItem(key) || "[]");
    if (!Array.isArray(v)) return [];
    return v.filter((r) => r && r.id).map(onLoad);
  } catch {
    return [];
  }
}
function load() {
  if (!browserStorage.accountHistory) return reviewState([]);
  const records = readRecords(KEY);
  const history = mergeSampleReviews(records.filter(inHistory), getBootstrap().user, browserStorage, getProposals(), refreshProposalCover);
  const ids = new Set(history.map((r) => r.id));
  const drafts = [...records.filter((r) => !inHistory(r)), ...readRecords(DRAFT_KEY)].filter((r) => {
    if (ids.has(r.id)) return false;
    ids.add(r.id);
    return true;
  });
  return reviewState([...history, ...drafts]);
}
let state = load();
const subs = new Set();
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(persistNow, 300);
  noteChange('reviews');
}
function persistNow() {
  clearTimeout(saveT);
  try {
    browserStorage.setItem(DRAFT_KEY, recordsJson(state.reviews.filter((r) => !inHistory(r))));
  } catch {
  }
  let list = state.history.slice(0, MAX);
  for (let k = 0; k < 6; k++) {
    try {
      browserStorage.setItem(KEY, recordsJson(list));
      return;
    } catch (e) {
      if (list.length > 3) list = list.slice(0, list.length - 2);
      else list = list.map((r) => ({ ...r, rules: void 0 }));
    }
  }
}
persist();
function emit() { for (const f of subs) f(); }
registerCollection("reviews", { list: () => state.history, apply(records, removed) {
  const gone = new Set(removed), incoming = new Map(records.map((r) => [r.id, onLoad(r)])), known = new Set(state.reviews.map((r) => r.id));
  const reviews = state.reviews.filter((r) => !gone.has(r.id)).map((r) => incoming.get(r.id) || r);
  for (const r of incoming.values()) if (!known.has(r.id)) reviews.push(r);
  reviews.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  for (const id of gone) {
    RUNNING.get(id)?.abort();
    PREVIEWS.get(id)?.abort();
    void delDoc(id);
    void delDoc("source:" + id);
  }
  state = reviewState(reviews);
  persist();
  emit();
} });
export function useReviews(sel) {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
}
export function getReview(id) { return state.reviews.find((r) => r.id === id); }
function put(r) {
  state = reviewState([r, ...state.reviews.filter((x) => x.id !== r.id)]);
 persist();
 emit();
}
export function patch(id, fn) {
  const i = state.reviews.findIndex((r) => r.id === id);
 if (i < 0) return;
  const previous = state.reviews[i], d = changeRecord(previous, fn);
  if (d === previous) return;
  const list = state.reviews.slice();
 list[i] = d;
  if (!inHistory(state.reviews[i]) && inHistory(d)) {
    list.splice(i, 1);
    list.unshift(d);
  }
  state = reviewState(list);
  const checkpoint = d.sourceKind === "external_file" && (!previous.documentParsed && d.documentParsed || d.poc?.jobId && d.poc.jobId !== previous.poc?.jobId || d.status !== previous.status && ["done", "error"].includes(d.status));
  if (checkpoint) {
    persistNow();
    noteChange("reviews");
  } else persist();
 emit();
}
export function connectReviewProposal(id, proposalId) {
  if (!getReview(id)) throw new Error('검토 기록을 찾지 못했습니다.');
  if (!getProposal(proposalId)) throw new Error('연결할 제안서를 찾지 못했습니다.');
  patch(id, r => { r.settings = { ...r.settings, previewProposalId: proposalId }; });
}
export function deleteReview(id) {
   if (!requireLogin()) return false;
  RUNNING.get(id)?.abort();
  PREVIEWS.get(id)?.abort();
  PREVIEWS.delete(id);
  const r = getReview(id);
  if (r && r.poc && r.poc.jobId && r.poc.status === 'running') cancelPocJob(r.poc.jobId).catch(() => {}); // nobody will read it any more
  state = reviewState(state.reviews.filter((x) => x.id !== id));
 persist();
 emit();
 delDoc(id);
  delDoc("source:" + id);
}

// ---------- IndexedDB: parsed doc (units, boxes, thumbnails, page images) ----------
let dbp = null;
function idb() {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      const r = openDatabase('winmate-v2-review', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs');
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  return dbp;
}
const DOCS = new Map();
// The account keeps parsed documents too (collection review-docs): page images become account files, the rest is JSON.
const digest = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].slice(0, 12).map(n => n.toString(16).padStart(2, '0')).join('');
async function portableDoc(id, doc) {
  const result = { ...doc };
  for (const key of ["images", "previewImages"]) {
    result[key] = await Promise.all((doc[key] || []).map(async (image) => {
      if (!(image?.blob instanceof Blob)) return image;
      const blobId = "rdoc-" + id + "-" + await digest(image.blob);
      await putBlob(blobId, image.blob);
      const { blob, ...meta } = image;
      return { ...meta, blobId };
    }));
  }
  return result;
}
async function browserDoc(doc) {
  const result = { ...doc };
  for (const key of ["images", "previewImages"]) result[key] = await Promise.all((doc[key] || []).map(async (image) => {
    if (!image.blobId) return image;
    const response = await fetchResource(blobUrl(image.blobId));
    if (!response.ok) throw new Error("검토 원본 화면을 불러오지 못했습니다.");
    const { blobId, ...meta } = image;
    return { ...meta, blob: await response.blob() };
  }));
  return result;
}
const DOC_UPLOADS = /* @__PURE__ */ new Map();
async function uploadDoc(id, doc) {
  if (!accountSyncActive() || id.startsWith("source:") || !getReview(id)) return;
  const upload = (DOC_UPLOADS.get(id) || Promise.resolve()).then(async () => {
    if (!getReview(id)) return;
    const portable = await portableDoc(id, doc);
    if (getReview(id)) await putDocument("review-docs", id, portable);
  }).catch((error) => console.warn("검토 원본을 계정에 저장하지 못했어요", error));
  DOC_UPLOADS.set(id, upload);
  await upload;
  if (DOC_UPLOADS.get(id) === upload) DOC_UPLOADS.delete(id);
}
async function localDocIds() {
  const db = await idb(); if (!db) return [];
  return new Promise(res => { const rq = db.transaction('docs', 'readonly').objectStore('docs').getAllKeys(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]); });
}
/** Move parsed documents that only exist in this browser to the account (background, once per visit). */
export async function migrateReviewDocs() {
  if (!accountSyncActive()) return 0;
  const remote = await documentIds('review-docs'), local = (await localDocIds()).filter(id => typeof id === 'string' && !remote.has(id) && getReview(id));
  let moved = 0;
  for (const id of local) { const doc = await loadDoc(id); if (doc && !doc.sample) { await uploadDoc(id, doc); moved++; } }
  return moved;
}
const STORED_DOCS = /* @__PURE__ */ new Map();
function rememberStoredDoc(id, doc) {
  STORED_DOCS.delete(id);
  STORED_DOCS.set(id, new WeakRef(doc));
  if (STORED_DOCS.size > 8) STORED_DOCS.delete(STORED_DOCS.keys().next().value);
}
async function saveDoc(id, doc, { required = false, guard, signal } = {}) {
  if (guard && !guard()) return;
  let stored = false;
  try {
    const db = await idb();
    if (guard && !guard()) return;
    if (!db) throw new Error("문서 저장소를 열 수 없습니다.");
    await new Promise((resolve, reject) => {
      const tx = db.transaction("docs", "readwrite");
      const abort = () => {
        try {
          tx.abort();
        } catch {
        }
      };
      const cleanup = () => signal?.removeEventListener("abort", abort);
      signal?.addEventListener("abort", abort, { once: true });
      tx.objectStore("docs").put(doc, id);
      tx.oncomplete = () => {
        cleanup();
        resolve();
      };
      tx.onerror = tx.onabort = () => {
        cleanup();
        reject(tx.error);
      };
      if (signal?.aborted) abort();
    });
    stored = true;
  } catch (error) {
    if (required && !accountSyncActive()) throw new Error("원본 화면을 저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");
  }
  if (guard && !guard()) return;
  if (stored) {
    DOCS.delete(id);
    rememberStoredDoc(id, doc);
  } else DOCS.set(id, doc);
  if (required) await uploadDoc(id, doc); else void uploadDoc(id, doc);
}
export async function loadDoc(id) {
  const stored = await loadStoredDoc(id);
  if (stored) {
    return stored;
  }
  const sample = sampleReviewDoc(getReview(id), getBootstrap().user);
  if (sample) rememberStoredDoc(id, sample);
  return sample;
}
async function loadStoredDoc(id) {
  if (DOCS.has(id)) return DOCS.get(id);
  const cached = STORED_DOCS.get(id)?.deref();
  if (cached) return cached;
  try {
    const db = await idb();
    const v = db && await new Promise((res) => {
      const rq = db.transaction("docs", "readonly").objectStore("docs").get(id);
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => res(null);
    });
    if (v) {
      rememberStoredDoc(id, v);
      return v;
    }
  } catch (e) {
  }
  if (!id.startsWith("source:") && accountSyncActive() && getReview(id)) {
    try {
      const remote = await getDocument("review-docs", id);
      if (remote && getReview(id)) {
        const doc = await browserDoc(remote);
        rememberStoredDoc(id, doc);
        try {
          const db = await idb();
          if (db) db.transaction("docs", "readwrite").objectStore("docs").put(doc, id);
        } catch {
        }
        return doc;
      }
    } catch (error) {
      console.warn("계정의 검토 원본을 불러오지 못했어요", error);
    }
  }
  return null;
}
export async function attachReviewPreview(id, files) {
  const review = getReview(id);
  if (!review) throw new Error('검토 기록을 찾지 못했습니다.');
  PREVIEWS.get(id)?.abort();
  PREVIEWS.delete(id);
  const previous = await loadDoc(id);
  const pdf = (review.kind || previous?.kind) === "pdf";
  const original = pdf && files.find((file) => fileKind(file.name) === "pdf");
  if (pdf && !original) throw new Error("검토한 PDF 원본을 연결해 주세요.");
  const candidate = pdf ? await externalReviewDocument([original]) : await parseFiles(files, void 0, { pageImages: true });
  if (!sameReviewDocument(review, candidate, previous)) throw new Error('검토한 제안서와 장수 또는 본문이 다릅니다. 같은 원본 파일을 선택해 주세요.');
  if (!candidate.units.some((u) => u.thumb || u.pageImage?.src || !pdf && u.previewHtml) && !candidate.images?.length) throw new Error("원본 화면을 읽지 못했습니다. 검토한 원본을 연결해 주세요.");
  candidate.previewStatus = "ready";
  if (!getReview(id)) throw new Error('검토 기록이 삭제되어 원본을 연결하지 않았습니다.');
  await saveDoc(id, candidate, { required: true });
  patch(id, (d) => {
    d.previewAt = Date.now();
    d.previewStatus = "ready";
  });
  return candidate;
}
async function delDoc(id) {
  DOCS.delete(id);
  STORED_DOCS.delete(id);
  try {
    const db = await idb();
    if (db) db.transaction("docs", "readwrite").objectStore("docs").delete(id);
  } catch {
  }
  if (!id.startsWith("source:") && accountSyncActive()) (DOC_UPLOADS.get(id) || Promise.resolve()).then(() => deleteDocument("review-docs", id)).catch(() => {
  });
}

// ---------- runner ----------
const RUNNING = new Map(); // local phase only (parse · profile · submit)
const PREVIEWS = /* @__PURE__ */ new Map();
export function isRunning(id) {
  if (RUNNING.has(id)) return true;
  const r = getReview(id);
  return !!(r && r.status === 'running' && r.poc && r.poc.status === 'running');
}
/** 멈추기: stops the local phase and asks the server to cancel its job (the review then offers 다시 시도). */
export function stopReview(id) {
  const c = RUNNING.get(id);
 if (c) c.abort();
  PREVIEWS.get(id)?.abort();
  PREVIEWS.delete(id);
  if (getReview(id)?.previewStatus === "loading") patch(id, (r2) => {
    r2.previewStatus = "unavailable";
    r2.previewStep = "";
  });
  const r = getReview(id);
  if (r && r.poc && r.poc.jobId && r.poc.status === 'running') cancelJob(r.poc.jobId).catch(() => cancelPocJob(r.poc.jobId).catch(() => {}));
}

export function startReview(files, settings = {}) {
  if (!requireLogin()) return null;
  const list = Array.from(files);
  const id = uid('r');
  put({ id, sourceKind: "external_file", documentParsed: false, criteriaVersion: REVIEW_CRITERIA_VERSION, createdAt: Date.now(), files: list.map((f) => ({ name: f.name, size: f.size, kind: fileKind(f.name) })), title: list[0] ? list[0].name.replace(/\.[^.]+$/, "") : "제안서", status: "running", stage: "parse", step: "파일을 여는 중", settings });
  run(id, { files: list }, settings);
  return id;
}
export function startProposalReview(proposalId) {
  if (!requireLogin()) return null;
  const source = getProposal(proposalId);
  if (!source) throw new Error("제안서 히스토리를 찾지 못했습니다.");
  const unavailable = proposalReviewAvailability(source);
  if (unavailable) throw new Error(unavailable + ". 제안서에서 레이아웃을 확인해 주세요.");
  const proposal = structuredClone(source), id = uid("r");
  const reqList = proposalReviewRequirements(proposal);
  const settings = { customer: proposal.customer, ind: proposal.ind, linkedId: proposal.id, previewProposalId: proposal.id, linkedTitle: proposal.title, reqText: reqList.join("\n"), reqList };
  put({ id, sourceKind: "native_proposal", documentParsed: false, criteriaVersion: REVIEW_CRITERIA_VERSION, createdAt: Date.now(), title: proposal.title || "내 제안서", files: [], status: "running", stage: "parse", step: "저장된 제안서를 준비하는 중", settings });
  run(id, { proposal }, settings);
  return id;
}
export async function rerunReview(fromId, settings = {}) {
  if (!requireLogin()) return null;
  const src = getReview(fromId);
 if (!src) return null;
  const source = settings.previewProposalId || settings.linkedId || src.settings?.previewProposalId || src.settings?.linkedId || src.proposalId;
  if (source) settings = { ...settings, previewProposalId: source };
  const doc = await loadDoc(fromId);
  if (!doc) return { err: '이 평가의 원본 내용을 이 브라우저에서 찾지 못했어요. 파일을 다시 올려 주세요.' };
  const id = uid('r');
  put({ id, documentParsed: true, criteriaVersion: REVIEW_CRITERIA_VERSION, createdAt: Date.now(), files: src.files, title: src.title, status: "running", stage: "profile", step: "", settings, from: fromId });
  run(id, { doc }, settings);
  return { id };
}
/** 다시 시도 / 이어서 평가 — the parsed document kept in IndexedDB goes to a new server job; nothing else is reset. */
export async function retryReview(id) {
   if (!requireLogin()) return false;
  const r = getReview(id);
 if (!r) return;
  if (r.requiresNewFile) return false;
  if (RUNNING.has(id)) return;
  if (r.poc && r.poc.status === 'running' && r.poc.jobId) return; // the server job is still going
  PREVIEWS.get(id)?.abort();
  PREVIEWS.delete(id);
  const ctl = new AbortController();
  const retryOf = r.poc?.jobId || r.poc?.retryOf;
  RUNNING.set(id, ctl);
  patch(id, (d) => {
    d.status = "running";
    d.error = null;
    d.cancelled = false;
    d.noDoc = false;
    d.stage = "parse";
    d.step = "보관한 원본을 준비하는 중";
    d.poc = retryOf ? { status: "starting", retryOf } : null;
    d.results = null;
    d.agg = null;
    d.summary = null;
  });
  try {
    const doc = await loadDoc(id);
    const source = doc ? null : await loadStoredDoc("source:" + id);
    if (!getReview(id)) return;
    if (ctl.signal.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
    if (!doc && !source?.files?.length && !source?.proposal) {
      patch(id, (d) => {
        d.status = "error";
        d.error = "원본 내용이 이 브라우저에 없어요. 파일을 다시 올려 주세요.";
        d.noDoc = true;
      });
      return;
    }
    await run(id, doc ? { doc, keep: true, retryOf } : source.proposal ? { proposal: source.proposal } : { files: source.files }, r.settings || {}, ctl);
  } catch (error) {
    patch(id, (d) => {
      d.status = "error";
      d.error = error.message;
      d.cancelled = error.code === "cancelled";
    });
  } finally {
    if (RUNNING.get(id) === ctl) RUNNING.delete(id);
  }
}

function slimProfile(x) {
  return {
    kind: x.kind, slides: x.slides, units: x.units, unitLabel: x.unitLabel, visual: x.visual, customer: x.customer, ind: x.ind, indName: x.indName,
    products: x.prodHits.map((h) => ({ model: h.model, name: h.name, count: h.count })), unknownModels: x.unknownModels.slice(0, 12), older: x.older,
    solutions: x.solutions, competitors: x.competitors, figures: x.figures, fontCount: x.fontCount, fonts: x.fonts.slice(0, 8), parts: x.parts,
    linkedReq: x.linkedReq, geomCount: x.geom.length,
  };
}
function unitIndex(doc) {
  return doc.units.map((u) => ({ n: u.n, title: u.title, part: u.part || null, words: u.words, hidden: !!u.hidden, pics: u.nPic, thumb: !!(u.thumb || u.pageImage?.src), minFont: u.minFont }));
}
function prepareExternalScreens(id, doc, knownFiles) {
  if (reviewSourceKind(doc) !== "external_file" || !["pdf", "pptx", "docx"].includes(doc.kind) || doc.previewStatus === "ready") return;
  PREVIEWS.get(id)?.abort();
  const controller = new AbortController();
  PREVIEWS.set(id, controller);
  const current = () => !controller.signal.aborted && PREVIEWS.get(id) === controller && !!getReview(id);
  void (async () => {
    const files = knownFiles || (await loadStoredDoc("source:" + id))?.files;
    if (!current()) return;
    if (!files?.length) {
      patch(id, (r) => {
        r.previewStatus = "unavailable";
      });
      return;
    }
    patch(id, (r) => {
      r.previewStatus = "loading";
      r.previewStep = "원본 화면을 별도로 준비하는 중";
    });
    const preview = await externalReviewPreview(doc, files, (step) => {
      if (current()) patch(id, (r) => {
        r.previewStep = step;
      });
    }, { signal: controller.signal });
    if (!current()) return;
    await saveDoc(id, preview, { guard: current, signal: controller.signal });
    if (current()) patch(id, (r) => {
      r.previewStatus = preview.previewStatus;
      r.previewStep = "";
      r.previewAt = Date.now();
    });
  })().catch((error) => {
    if (current()) {
      patch(id, (r) => {
        r.previewStatus = "unavailable";
        r.previewStep = "";
      });
      recordFailure(error, { feature: "review", source: "review.external.preview", review_id: id, phase: "preview", input_kind: "external_file" });
    }
  }).finally(() => {
    if (PREVIEWS.get(id) === controller) PREVIEWS.delete(id);
  });
}

async function run(id, src, settings, ctl = new AbortController()) {
  RUNNING.set(id, ctl);
  try {
    let doc = src.doc;
    if (!doc && src.proposal) {
      await saveDoc("source:" + id, { proposal: src.proposal });
      doc = await proposalReviewDocument(src.proposal, (step) => patch(id, (d) => {
        d.step = step;
      }), { signal: ctl.signal });
      await saveDoc(id, doc);
    } else if (!doc) {
      await saveDoc("source:" + id, { files: src.files });
      if (ctl.signal.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
      patch(id, (d) => {
        d.stage = "parse";
        d.step = "파일을 여는 중";
      });
      doc = await externalReviewDocument(src.files, (t) => patch(id, (d) => {
        d.step = t;
      }), { signal: ctl.signal });
      await saveDoc(id, doc);
    } else if (!src.keep) {
      await saveDoc(id, doc);
    }
    if (reviewSourceKind(doc) === "external_file") {
      doc.reviewSource = "external_file";
      doc.previewStatus ||= doc.images?.length || doc.units.some((unit) => unit.previewHtml || unit.thumb || unit.pageImage?.src) ? "ready" : ["pdf", "pptx"].includes(doc.kind) ? "pending" : "unavailable";
    }
    if (ctl.signal.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
    if (!getReview(id)) return;
    patch(id, (d) => {
      d.documentParsed = true;
      d.sourceKind = reviewSourceKind(doc);
      d.previewStatus = doc.previewStatus || null;
      d.stage = "profile";
      d.step = "업종 · 고객사 · 제품 · 장 구성을 파악하는 중";
      d.units = unitIndex(doc);
      d.unitLabel = doc.unitLabel;
      d.kind = doc.kind;
      d.pairWarn = doc.pairWarn || null;
      d.truncatedPages = doc.truncatedPages || 0;
    });
    const x = buildProfile(doc, settings);
    const sel = selectCriteria(x, settings.override);
    await saveDoc(id, doc);
    patch(id, (d) => {
      d.criteriaVersion = REVIEW_CRITERIA_VERSION;
      d.stage = "ai";
      d.step = "WinMate 에이전트가 기준을 고르고 채점하는 중";
      d.profile = slimProfile(x);
      d.sel = sel;
      d.units = unitIndex(doc);
      d.geom = x.geom.map((g) => ({ u: g.u, kind: g.kind, note: g.note }));
      d.results = null;
      d.agg = null;
      d.summary = null;
      d.poc = src.retryOf ? { status: "starting", retryOf: src.retryOf } : null;
      d.error = null;
      d.t0 = Date.now();
    });
    if (ctl.signal.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
    await startPoc(id, doc, x, settings, { signal: ctl.signal, retryOf: src.retryOf });
    if (!ctl.signal.aborted && getReview(id)?.poc?.jobId) prepareExternalScreens(id, doc, src.files);
  } catch (e) {
    const cancelled = ctl.signal.aborted || e?.code === "cancelled";
    if (!cancelled) console.error(e);
    if (!cancelled) recordFailure(e, { feature: "review", source: "review.pipeline", review_id: id, phase: getReview(id)?.stage || "parse", input_kind: getReview(id)?.sourceKind || "external_file" });
    patch(id, (d) => {
      d.status = "error";
      d.error = cancelled ? "평가를 멈췄어요." : String(e && e.message || e);
      d.cancelled = cancelled;
      d.errorCode = e?.code || null;
      d.errorStatus = e?.status || null;
      d.requiresNewFile = !!e?.requiresNewFile;
    });
  } finally {
    RUNNING.delete(id);
  }
}
// ---------- server review (proposal_score) — r.poc ----------
// r.poc = { status: starting | running | done | failed | cancelled, jobId, sheetMap (PoC sheet n → unit n),
//           llm (server llm block), result (trimmed evaluation), error }
function pocOnLoad(r) {
  if (r && r.poc && r.poc.status === 'starting') {
    return { ...r, status: r.status === 'running' || r.status === 'interrupted' ? 'interrupted' : r.status, poc: { ...r.poc, status: 'failed', error: '페이지를 새로 열면서 서버 평가 요청이 끊겼어요.' } };
  }
  return r;
}
/** The parsed document as the backend review adapter reads it (parse.js units; no thumbnails / page images). */
export function pocDoc(doc, visible) {
  return { kind: doc.kind, source_kind: reviewSourceKind(doc), parsing: doc.parsing, slides: !!doc.slides, slideWpt: doc.slideWpt || null, meta: { title: doc.meta && doc.meta.title || "" }, units: visible.map((u) => ({ n: u.n, title: u.title || "", text: String(u.text || ""), notes: String(u.notes || ""), hidden: false, footer: u.footer || "", nPic: u.nPic || 0, nTable: u.nTable || 0, nChart: u.nChart || 0, minFont: typeof u.minFont === "number" ? u.minFont : null, lineSizes: Array.isArray(u.lineSizes) ? u.lineSizes.slice(0, 400) : void 0, boxes: (u.boxes || []).slice(0, 800).map((b) => ({ kind: b.kind, text: b.text || "", x: b.x, y: b.y, w: b.w, h: b.h, max: b.max, min: b.min, name: b.name || "", font: b.font, color: b.color, overflow: b.overflow })) })) };
}
// 기준은 늘 모두 적어 보낸다 — 적지 않으면 서버가 관련 높은 기준만 골라 채점하는데, 이 화면은 24개가 모두 있어야 끝난 것으로 본다
async function startPoc(id, doc, x, settings, { signal, retryOf } = {}) {
  const r0 = getReview(id);
 if (!r0) return;
  const plan = await planForFresh('review');
  if (!plan.job) {
    patch(id, (d) => { d.status = 'error'; d.error = plan.note; d.poc = { status: 'failed', error: plan.note, reason: plan.reason }; });
    return;
  }
  const visible = doc.units.filter((u) => !u.hidden);
  const linked = doc.source?.proposal || settings.linkedId && getProposal(settings.linkedId);
  const proposal = linked ? doc.source?.proposal ? linked : await withRequirementSummary(linked) : null;
  const body = { kind: "review", doc: pocDoc(doc, visible), images: await reviewPixelImages(doc, visible, { signal, onStep: (n, total) => patch(id, (d) => {
    d.step = `${n}/${total}쪽 · 이미지 분석 입력을 준비하는 중`;
  }) }), ...retryOf ? { review_retry_of: retryOf } : {}, criteria: normalizeCriteriaIds(settings.selectedCriteria || CRITERIA.map((c) => c.id)), context: { title: r0.title || "", customer: settings.customer || x.customer || "", ind: settings.ind || x.ind || void 0, ind_name: x.indName || void 0, signals: (settings.reqList || []).map(String).filter((t) => t.trim()).slice(0, 100) } };
  const summary = proposal && taskRequirementContext(proposal, 'review');
  if (summary) body.requirement_context = summary;
  if (signal?.aborted) throw Object.assign(new Error("평가를 멈췄어요."), { code: "cancelled" });
  patch(id, (d) => {
    d.poc = { status: "starting", retryOf, at: Date.now(), sheetMap: visible.map((u) => u.n), truncated: doc.units.filter((u) => !u.hidden).length > visible.length };
  });
  try {
    const snap = await submitPocJob(body);
    trackJob(snap, { purpose: "review", owner: { type: "review", id }, title: "제안서 검토 (WinMate 에이전트)", meta: {} });
    patch(id, (d) => {
      d.poc = { ...d.poc || {}, jobId: snap.id, status: "running" };
    });
  } catch (e) {
    const sizeRejected = isDocumentTooLarge(e);
    const msg = sizeRejected ? "검토 요청의 크기가 서버 허용 한도를 초과했습니다 (HTTP 413). 문서를 나누어 다시 올려 주세요." : requestErrorText(e);
    patch(id, (d) => {
      d.status = "error";
      d.error = msg;
      d.errorCode = sizeRejected ? "document_too_large" : e?.code;
      d.errorStatus = e?.status;
      d.requiresNewFile = sizeRejected;
      d.poc = { ...d.poc || {}, status: "failed", error: msg };
    });
  }
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]]));
export function trimPoc(res) {
  const ev = (res && res.evaluation) || {};
  const detailed = ev.criteria_version >= 4;
  const route = ev.route || {};
  const scores = (ev.scores || []).map((s) => ({ id: String(s.id || ""), score: detailed ? typeof s.score === "number" && Number.isFinite(s.score) && s.score >= 0 && s.score <= 100 ? s.score : null : [1, 2, 3].includes(Number(s.score)) ? Number(s.score) : null, na: s.na === true, anchor: String(s.anchor || "").slice(0, 800), improve: String(s.improve || "").slice(0, 600), ...detailed ? { scoring: s.scoring, checkpoints: (s.checkpoints || []).slice(0, 4).map((c) => ({ id: c.id, name: c.name, requirement: c.requirement, kind: c.kind, level: c.level, ...typeof c.points === "number" ? { points: c.points, level_name: c.level_name } : {}, basis: c.basis, reason: String(c.reason || "").slice(0, 500), verification: String(c.verification || "").slice(0, 500), evidence: (c.evidence || []).slice(0, 3) })) } : {}, confidence: String(s.confidence || ""), mode: String(s.mode || ""), grounded: typeof s.grounded === "number" ? s.grounded : null, error: String(s.error || "").slice(0, 160), evidence: (Array.isArray(s.evidence) ? s.evidence : []).slice(0, detailed ? 12 : 4).map((e) => ({ sheet: Number(e && e.sheet) || 0, quote: String(e && e.quote || "").slice(0, detailed ? 100 : 80) })) })).filter((s) => s.id);
  const ids = new Set(scores.map((s) => s.id));
  return { aggregate: pick(ev.aggregate || {}, ["total", "band", "verdict", "rubric_mean", "categories", "n_all", "n_applicable", "n_selected", "n_scored", "n_excluded", "weight_coverage", "dist", "low", "scoring", "checkpoint_count"]), criteriaVersion: ev.criteria_version || 1, scores, route: { mode: String(route.mode || ""), error: String(route.error || "").slice(0, 200), selected: (route.selected || []).map(String) }, rule_pass: (ev.rule_pass || []).map(String), risk: (ev.risk || []).map(String), grounded_mean: typeof ev.grounded_mean === "number" ? ev.grounded_mean : null, auto: Object.fromEntries(Object.entries(ev.auto_checks || {}).filter(([k]) => ids.has(k)).map(([k, v]) => [k, (Array.isArray(v) ? v : []).slice(0, 3).map((t) => String(t).slice(0, 220))])), conversion: res && res.conversion ? pick(res.conversion, ["source", "input_source", "pipeline", "kind", "sheets", "skipped_hidden", "geometry", "font_sizes", "overflow_measured", "unreliable_criteria", "note", "visual", "criteria_source", "routing"]) : null };
}

/**
 * Server result → the existing report: criteria the server scored with the model become applied criteria with a 0~100
 * score (1→0 · 2→50 · 3→100) and their anchor / improve / evidence; criteria the original selection applied but the server
 * did not route are listed as excluded with that reason. Returns null when no criterion was scored by the model.
 */
export function reportFromServer(trimmed, sel, sheetMap = [], nUnits = 0) {
  const res = trimmed || {};
  const rubric = criteriaForReview({ criteriaVersion: res.criteriaVersion || 1 });
  const { CR: CR2, CRITERIA: CRITERIA2 } = rubric;
  const detailed = rubric.scoring?.id === 'checkpoints-4x4';
  const unitOf = (sheet) => { const u = sheetMap[(Number(sheet) || 0) - 1]; return u && u >= 1 && (!nUnits || u <= nUnits) ? u : null; };
  const routed = new Set(((res.route && res.route.selected) || []).map(String));
  const scored = new Map();
  for (const s of res.scores || []) if (CR2[s.id] && s.score != null && !RULE_MODES.has(s.mode)) scored.set(s.id, s);
  if (!scored.size) return null;
  const base = Array.isArray(sel) && sel.length ? sel : CRITERIA2.map((c) => ({ id: c.id, applied: false, why: "" }));
  const have = new Set(base.map((s) => s.id));
  const sel2 = base.map((s) => {
    if (scored.has(s.id)) return { ...s, applied: true, routed: true, why: s.applied ? s.why : "WinMate 에이전트가 채점한 기준이에요" };
    const ruleOnly = (res.scores || []).some((x) => x.id === s.id && RULE_MODES.has(x.mode));
    if (s.applied) return { ...s, applied: false, routed: false, why: ruleOnly ? "WinMate 에이전트가 채점하지 못한 기준이에요 · 다시 평가해 보세요" : routed.has(s.id) ? "채점 대상이었지만 점수를 받지 못했어요" : "이번 평가에서 채점하지 않은 기준이에요 (자동 선택: " + s.why + ")" };
    return { ...s, routed: false };
  });
  for (const id of scored.keys()) if (!have.has(id)) sel2.push({ id, applied: true, routed: true, why: "WinMate 에이전트가 채점한 기준이에요" });
  const results = {};
  for (const [id, s] of scored) {
    results[id] = { score: detailed ? s.score : RUBRIC_TO_100[s.score], rubric: detailed ? null : s.score, reason: s.anchor || "", fix: s.score < (detailed ? 100 : 3) ? s.improve || "" : "", na: isReviewExcluded(s) || !detailed && RUBRIC_TO_100[s.score] === 0, ...detailed ? { scoring: s.scoring, checkpoints: (s.checkpoints || []).map((c) => ({ ...c, evidence: (c.evidence || []).map((e) => ({ unit: unitOf(e.sheet), quote: e.quote })).filter((e) => e.unit && e.quote) })) } : {}, evidence: (s.evidence || []).map((e) => ({ unit: unitOf(e.sheet), quote: e.quote })).filter((e) => e.unit && e.quote), src: "server", mode: s.mode || "llm", confidence: s.confidence || "", grounded: s.grounded, notes: (res.auto || {})[id] || [] };
  }
  const selection = applyReviewExclusions(sel2, results);
  return { sel: selection, results, agg: aggregate(selection, results, rubric) };
}
function applyReviewExclusions(selection, results) {
  return selection.map((item) => isReviewExcluded(results[item.id]) ? { ...item, applied: false } : item);
}
export function reviewWithExclusions(review) {
  if (!review?.agg || !Object.values(review.results || {}).some(isReviewExcluded)) return review;
  const rubric = criteriaForReview(review);
  const sel = applyReviewExclusions(review.sel || rubric.CRITERIA.map((c) => ({ id: c.id, applied: !!review.results[c.id] })), review.results);
  const agg = aggregate(sel, review.results, rubric);
  const summary = review.scoring === "server" ? serverSummary({ ...review.poc?.result, criteriaVersion: rubric.version }, sel, review.results, agg) : { ...review.summary, verdict: verdictOf(agg.overall) };
  return { ...review, sel, agg, summary };
}
/** One-paragraph report header made from the server's scores (counts and names only — no new judgement). */
export function serverSummary(trimmed, sel, results, agg) {
    const { CR: CR2, CATS: CATS2 } = criteriaForReview({ criteriaVersion: trimmed?.criteriaVersion || 1 });
  const ag = (trimmed && trimmed.aggregate) || {};
  const best = CATS2.filter((c) => agg.cats[c.id] != null).sort((a, b) => agg.cats[b.id] - agg.cats[a.id]);
  const pr = agg.priorities.filter((id) => CR2[id]).slice(0, 3).map((id) => CR2[id].name);
  const n = agg.nApplied;
  const detailed = trimmed?.criteriaVersion >= 4;
  const parts = [trimmed?.criteriaVersion >= 6 ? `WinMate 에이전트가 고객 과제와 삼성 DSS의 연결, 도입·운영 조건, 경쟁력과 화면 완성도를 ${n}개 기준으로 검토했어요.` : trimmed?.criteriaVersion >= 5 ? `WinMate 에이전트가 ${n}개 기준의 ${n * 4}개 체크포인트를 영업 제안서 관점으로 검토했어요. 현재 결정 범위에서 충분한 수준은 85점, 특히 설득력 있는 수준은 100점으로 평가했어요.` : detailed ? `WinMate 에이전트가 ${n}개 기준의 ${n * 4}개 체크포인트를 0~4단계로 검토했어요. 근거의 충실도와 교차 검증 수준을 100점으로 환산한 결과예요.` : trimmed?.route?.mode === "forced" ? `선택한 기준 ${n}개를 WinMate 에이전트가 1 · 2 · 3점으로 채점했어요(0 · 50 · 100점으로 환산).` : `WinMate 에이전트가 이 제안서에 맞는 기준 ${n}개를 골라 1 · 2 · 3점으로 채점했어요(0 · 50 · 100점으로 환산).`];
  if (best.length > 1) parts.push(`${best[0].name}(${agg.cats[best[0].id]}점)이 가장 높고, ${best[best.length - 1].name}(${agg.cats[best[best.length - 1].id]}점)이 가장 낮아요.`);
  if (pr.length) parts.push(`먼저 ${pr.join(' · ')}부터 보완하세요.`);
  return { verdict: agg.overall == null ? verdictOf(null) : agg.nApplied === Object.keys(results).length && ag.verdict ? String(ag.verdict) : verdictOf(agg.overall), summary: parts.join(" "), strengths: Object.entries(results).filter(([id, v]) => CR2[id] && !isReviewExcluded(v) && (detailed ? v.score >= 85 : v.rubric === 3)).slice(0, 3).map(([id]) => CR2[id].name + " 양호"), ai: true, src: "server" };
}
function failReview(id, rec, message, extra = {}) {
  patch(id, (d) => {
    d.status = 'error'; d.stage = 'ai'; d.error = message; d.cancelled = !!extra.cancelled;
    d.poc = { ...(d.poc || {}), jobId: rec.id, status: extra.cancelled ? 'cancelled' : 'failed', llm: rec.llm || null, error: message };
  });
}
registerJobHandler("review", { trim: trimPoc, onDone(rec) {
  const id = rec.owner && rec.owner.id;
  const r = getReview(id);
  if (!r) return "orphan";
  if (r.poc?.jobId && r.poc.jobId !== rec.id) return "superseded";
  if (modelFailed(rec.llm)) {
    failReview(id, rec, MODEL_FAILED_TEXT);
    return { outcome: "failed", note: MODEL_FAILED_TEXT };
  }
  const sheetMap = r.poc && r.poc.sheetMap || [];
  const out = reportFromServer(rec.result, r.sel, sheetMap, (r.units || []).length);
  if (!out) {
    const msg = "WinMate 에이전트가 채점한 기준이 없어요. 다시 시도해 주세요.";
    failReview(id, rec, msg);
    return { outcome: "failed", note: msg };
  }
  const rubric = criteriaForReview({ criteriaVersion: rec.result?.criteriaVersion || r.criteriaVersion });
  const missing = rubric.version >= 5 ? missingReviewScores(rubric.CRITERIA, out.results) : [];
  if (missing.length) {
    const msg = `전체 평가 기준 중 ${missing.length}개 점수가 누락됐어요 (${missing.join(", ")}). 다시 시도해 주세요.`;
    failReview(id, rec, msg);
    return { outcome: "failed", note: msg };
  }
  const summary = serverSummary(rec.result, out.sel, out.results, out.agg);
  patch(id, (d) => {
    d.criteriaVersion = rec.result?.criteriaVersion || r.criteriaVersion || 1;
    d.status = "done";
    d.stage = "done";
    d.step = "";
    d.sel = out.sel;
    d.results = out.results;
    d.agg = out.agg;
    d.summary = summary;
    d.ai = true;
    d.scoring = "server";
    d.aiErrors = {};
    d.error = null;
    d.cancelled = false;
    d.ms = d.t0 ? Date.now() - d.t0 : null;
    d.finishedAt = Date.now();
    d.poc = { ...d.poc || {}, jobId: rec.id, status: "done", llm: rec.llm || null, result: rec.result, finishedAt: Date.now(), error: null };
  });
  return "applied";
}, onFail(rec) {
  const id = rec.owner && rec.owner.id;
  const current = getReview(id);
  if (!current) return "orphan";
  if (current.poc?.jobId && current.poc.jobId !== rec.id) return "superseded";
  const cancelled = rec.status === "cancelled";
  const detail = rec.error?.code === "invalid_output" && rec.error?.step?.startsWith("review:score_detail") ? "일부 평가 기준에서 근거 검증을 마치지 못했어요." : rec.error?.message;
  failReview(id, rec, cancelled ? "평가를 멈췄어요." : detail || "서버 평가가 실패했어요.", { cancelled });
  return cancelled ? "cancelled" : "failed";
} });
/** The job record of a review's server evaluation (null when this browser no longer follows it). */
export const reviewJob = (r) => (r && r.poc && r.poc.jobId ? getJobRecord(r.poc.jobId) : null);
export { CAT };
