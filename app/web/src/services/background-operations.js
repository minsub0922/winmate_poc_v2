import { getJobRecord, getJobsSnapshot, startLocalJob, finishLocalJob, patchJob } from "../repositories/jobs.js";
import { saveBackgroundResult, loadBackgroundResult, bindBackgroundSignal } from "./background-requests.js";
const handlers = /* @__PURE__ */ new Map(), running = /* @__PURE__ */ new Map(), creating = /* @__PURE__ */ new Map();
const cancelled = () => Object.assign(new Error("작업을 종료했습니다."), { code: "cancelled" });
function waitUntil(time, signal) {
  const delay = Math.max(0, (time || 0) - Date.now());
  if (!delay) return signal.aborted ? Promise.reject(cancelled()) : Promise.resolve();
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      reject(cancelled());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, delay);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  });
}
const inputKey = (input) => {
  const text = JSON.stringify(input);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return text.length + ":" + (hash >>> 0).toString(36);
};
export const registerBackgroundOperation = (type, handler) => handlers.set(type, handler);
export function operationOptions(job, signal) {
  const background = { operationId: job.id, internal: true, owner: job.owner, route: job.meta.route };
  bindBackgroundSignal(signal, background);
  return { signal, background };
}
function abortableOperation(work, signal) {
  return new Promise((resolve, reject) => {
    const finish = (error, result) => {
      signal.removeEventListener("abort", abort);
      error ? reject(error) : resolve(result);
    };
    const abort = () => finish(Object.assign(new Error("작업을 종료했습니다."), { code: "cancelled" }));
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) {
      abort();
      return;
    }
    Promise.resolve().then(() => {
      if (signal.aborted) throw Object.assign(new Error("작업을 종료했습니다."), { code: "cancelled" });
      return work();
    }).then((result) => finish(null, result), (error) => finish(error));
  });
}
async function execute(id, controller = new AbortController()) {
  if (running.has(id)) return running.get(id);
  const record = getJobRecord(id);
  if (!record || ["done", "error", "lost", "cancelled"].includes(record.status)) return Promise.reject(cancelled());
  startLocalJob({ id, purpose: record.purpose, title: record.title, owner: record.owner, controller, status: "queued", meta: record.meta });
  const promise = (async () => {
    const saved = await loadBackgroundResult("input:" + id);
    if (controller.signal.aborted || getJobRecord(id)?.status === "cancelled") throw Object.assign(new Error("작업을 종료했습니다."), { code: "cancelled" });
    if (!saved || !handlers.has(saved.type)) throw new Error("작업을 이어서 실행할 정보를 찾지 못했습니다.");
    await waitUntil(record.meta?.notBefore, controller.signal);
    if (controller.signal.aborted) throw cancelled();
    patchJob(id, (job) => {
      job.status = "running";
      job.updatedAt = Date.now();
    });
    const completed = await loadBackgroundResult("output:" + id);
    const result = completed !== void 0 ? completed : await abortableOperation(() => handlers.get(saved.type)(saved.input, operationOptions(record, controller.signal)), controller.signal);
    if (controller.signal.aborted) throw Object.assign(new Error("작업을 취소했습니다."), { code: "cancelled" });
    await saveBackgroundResult("output:" + id, result);
    for (const child of getJobsSnapshot().jobs) if (child.meta?.operationId === id) patchJob(child.id, (job) => {
      job.meta = { ...job.meta, consumed: true };
    });
    finishLocalJob(id, { outcome: "ready" });
    return result;
  })().catch((error) => {
    finishLocalJob(id, { status: controller.signal.aborted || error.code === "cancelled" || getJobRecord(id)?.status === "cancelled" ? "cancelled" : "error", error });
    throw error;
  }).finally(() => {
    running.delete(id);
  });
  running.set(id, promise);
  return promise;
}
export async function runBackgroundOperation(type, input, { title, owner, route, targetKey, internal = false, meta = {}, notBefore } = {}) {
  const key = inputKey(input), creationKey = JSON.stringify([type, targetKey, key]);
  if (creating.has(creationKey)) return creating.get(creationKey);
  const existing = getJobsSnapshot().jobs.find((job) => job.meta?.operation === type && job.meta.targetKey === targetKey && job.meta.inputKey === key && ["queued", "running"].includes(job.status));
  if (existing) return { id: existing.id, result: execute(existing.id) };
  const pending = (async () => {
    const id = "task-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const controller = new AbortController();
    startLocalJob({ id, purpose: type, title, owner, controller, status: "queued", meta: { ...meta, route, targetKey, inputKey: key, operation: type, resumable: true, internal, notBefore } });
    try {
      await abortableOperation(() => saveBackgroundResult("input:" + id, { type, input }), controller.signal);
      if (controller.signal.aborted) throw cancelled();
      return { id, result: execute(id, controller) };
    } catch (error) {
      finishLocalJob(id, { status: controller.signal.aborted || error.code === "cancelled" ? "cancelled" : "error", error });
      throw error;
    }
  })();
  creating.set(creationKey, pending);
  try {
    return await pending;
  } finally {
    creating.delete(creationKey);
  }
}
export function resumeBackgroundOperations() {
  const jobs = [...getJobsSnapshot().jobs].sort((a, b) => Number(b.status === "running") - Number(a.status === "running") || a.createdAt - b.createdAt);
  for (const job of jobs) if (job.transport === "client" && job.meta?.operation && ["queued", "running"].includes(job.status)) {
    if (handlers.has(job.meta.operation)) void execute(job.id).catch(() => {
    });
    else finishLocalJob(job.id, { status: "lost", error: Object.assign(new Error("작업 실행기를 찾지 못해 복원하지 못했습니다. 관련 화면에서 다시 시도해 주세요."), { code: "executor_missing" }) });
  }
}
export async function latestOperation(type, targetKey) {
  const job = getJobsSnapshot().jobs.find((job2) => job2.meta?.operation === type && job2.meta.targetKey === targetKey && job2.status === "done" && job2.outcome === "ready" && !job2.meta?.applied);
  return job ? { job, result: await loadBackgroundResult("output:" + job.id), input: (await loadBackgroundResult("input:" + job.id))?.input } : null;
}
export function consumeOperation(id) {
  patchJob(id, (job) => {
    job.meta = { ...job.meta, applied: true };
  });
}
