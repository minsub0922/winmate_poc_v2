import { requestCompletion } from "../api/client.js";
import { openDatabase } from "../repositories/browser.js";
import { trackJob, registerJobHandler, getJobRecord, getJobsSnapshot, subscribeJobs, cancelJob, patchJob } from "../repositories/jobs.js";
import { loadUi } from "../repositories/proposals.js";
import { completionRetryable, waitForCompletionRetry } from "../api/retry.js";
const TITLES = { fill: "레이아웃 내용 채우기", part: "목차 내용 구성", layout: "레이아웃 구성", storyboard: "스토리보드 구성", rfp: "고객 요구사항 분석", rerank: "자료 검색", simulation: "미팅 분석", llm: "AI 작업" };
const memory = /* @__PURE__ */ new Map();
let database;
const signalContexts = /* @__PURE__ */ new WeakMap();
export const backgroundForSignal = (signal) => signal && signalContexts.get(signal);
export function bindBackgroundSignal(signal, context) {
  if (signal) signalContexts.set(signal, context);
}
function db() {
  return database ||= new Promise((resolve, reject) => {
    const request = openDatabase("winmate-background", 1);
    let failed = false;
    request.onupgradeneeded = () => request.result.createObjectStore("results");
    request.onsuccess = () => {
      if (failed) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      failed = true;
      reject(Object.assign(new Error("작업 저장소가 잠겨 자동 입력을 시작하지 못했습니다. 다시 시도해 주세요."), { code: "background_storage_blocked" }));
    };
  }).catch((error) => {
    database = null;
    throw error;
  });
}
export async function saveBackgroundResult(id, result) {
  memory.set(id, result);
  const database2 = await db();
  await new Promise((resolve, reject) => {
    const tx = database2.transaction("results", "readwrite");
    tx.objectStore("results").put(result, id);
    tx.oncomplete = resolve;
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
  if (memory.get(id) === result) memory.delete(id);
}
export async function loadBackgroundResult(id) {
  if (memory.has(id)) return memory.get(id);
  const database2 = await db();
  return new Promise((resolve, reject) => {
    const request = database2.transaction("results").objectStore("results").get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
registerJobHandler("llm-request", { trim: (result) => result, async onDone(record, full) {
  await saveBackgroundResult(record.id, full || record.result);
  return "ready";
}, onFail: (record) => record.status === "cancelled" ? "cancelled" : "failed" });
const fingerprint = (value) => {
  const text = JSON.stringify(value);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return text.length + ":" + (hash >>> 0).toString(36);
};
export function backgroundDestination(route = loadUi().route || { name: "home" }) {
  const type = { proposal: "proposal", chat: "proposal", review: "review", spatial: "spatial", sim: "simulation", my: "template" }[route.name];
  const id = route.layoutId || route.id;
  const destination = Object.fromEntries(["name", "id", "layoutId", "layoutUid", "partId", "token"].filter((key) => route[key]).map((key) => [key, route[key]]));
  return { route: destination, ...type && id ? { owner: { type, id } } : {} };
}
export async function requestBackgroundCompletion(body, { signal, background: supplied, onText, onProgress, onEvent, retryAttempt = 0, endpoint = "/api/llm/jobs" } = {}) {
  if (signal?.aborted) throw Object.assign(new Error("작업을 종료했습니다."), { code: "cancelled" });
  const background = supplied || backgroundForSignal(signal) || {};
  const destination = { ...backgroundDestination(), ...background };
  const identity = [endpoint, body, destination.owner, destination.route, background.operationId];
  if (background.requestScope) identity.push(background.requestScope);
  if (retryAttempt) identity.push({ retryAttempt });
  const key = fingerprint(identity);
  let record = getJobsSnapshot().jobs.find((job) => job.purpose === "llm-request" && job.meta?.requestKey === key && !job.meta?.consumed && !["error", "lost", "cancelled"].includes(job.status));
  if (!record) {
    const title = background.title || TITLES[body.feature] || "AI 작업";
    let snap;
    const jobKey = (background.operationId || "request-" + Date.now().toString(36) + Math.random().toString(36).slice(2)) + ":" + key;
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          snap = await requestCompletion({ ...body, ...endpoint === "/api/llm/jobs" ? { stream: false } : {}, job_title: title, job_key: jobKey }, { endpoint });
          break;
        } catch (error) {
          if (signal?.aborted || attempt === 2 || !completionRetryable(error)) throw error;
          onProgress?.("AI 연결을 복구하는 중");
          await waitForCompletionRetry(attempt + 1, signal);
        }
      }
    } catch (error) {
      error.submissionFailed = true;
      if (endpoint === "/api/llm/jobs" && [404, 405].includes(error.status) && error.code === "upstream_error") {
        error.code = "background_unavailable";
        error.message = "자동 입력 서버가 아직 갱신되지 않았어요. 잠시 후 다시 시도해 주세요.";
      }
      throw error;
    }
    record = trackJob(snap, { purpose: "llm-request", owner: destination.owner, title, meta: { route: destination.route, requestKey: key, internal: !!background.internal, operationId: background.operationId } });
  }
  const id = record.id;
  return new Promise((resolve, reject) => {
    let off, checking = false, lastEvent = 0;
    const stop = () => {
      void cancelJob(id, { reason: getJobRecord(background.operationId)?.meta?.stopReason }).catch(() => {
      });
      finish(Object.assign(new Error("작업을 취소했습니다."), { code: "cancelled" }));
    };
    const finish = (error, value) => {
      off?.();
      signal?.removeEventListener("abort", stop);
      error ? reject(error) : resolve(value);
    };
    const check = async () => {
      if (checking) return;
      const job = getJobRecord(id);
      if (!job) return finish(new Error("작업 기록을 찾지 못했습니다."));
      for (const event of job.events || []) if (event.seq > lastEvent) {
        lastEvent = event.seq;
        if (event.type === "text") onProgress?.(event.message);
        else if (event.type === "skill") onEvent?.(event.data);
      }
      if (["error", "lost", "cancelled"].includes(job.status) || job.outcome === "failed") return finish(Object.assign(new Error(job.error?.message || job.outcomeNote || "AI 작업을 완료하지 못했습니다."), { code: job.error?.code || job.status, detail: job.error?.detail, step: job.error?.step, status: job.error?.status, retryable: job.error?.retryable }));
      if (job.status !== "done" || job.outcome !== "ready") return;
      checking = true;
      try {
        const result = await loadBackgroundResult(id).catch(() => null) ?? job.result;
        if (!result) throw new Error("작업 결과를 찾지 못했습니다.");
        if (!background.operationId) patchJob(id, (d) => {
          d.meta = { ...d.meta, consumed: true };
        });
        onText?.({ text: result.data ? JSON.stringify(result.data) : result.text || "" });
        finish(null, result);
      } catch (error) {
        finish(error);
      }
    };
    off = subscribeJobs(() => void check());
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    else void check();
  });
}
