import { attachmentsText, readAttachments, saveSourceText } from "./attachments.js";
import { formToChoice, usefulForm } from "../domain/proposals/requirement-form.js";
import { uid } from "../domain/proposals/id.js";
import { fileKind } from "../domain/review/file-kind.js";
import { recordRfpJobTiming, recordRfpTiming } from "./telemetry.js";
const newTraceId = () => globalThis.crypto?.randomUUID?.() || uid("rfp-");
export async function readRequirementAttachments(files, { traceId = newTraceId(), ...options } = {}) {
  const started = performance.now();
  let records;
  try {
    records = await readAttachments(files, { ...options, traceId, full: true, persistSource: false });
    return records;
  } finally {
    recordRfpTiming(traceId, "file_read", performance.now() - started, { count: files?.length || 0, status: records ? "finished" : "failed", attachments: records?.slice(0, 100).map(({ id, name, size, extractedChars, readError }) => ({ id, format: fileKind(name), bytes: size, chars: extractedChars, status: readError ? "failed" : "read" })) });
  }
}
export async function analyzeRequirementAttachments(read, { title = "", onStep, onAnalyze, saveSource = saveSourceText, jobs, signal, traceId = newTraceId() } = {}) {
  const records = read.map(({ fullText, ...record }) => record);
  const full = Object.fromEntries(read.map((record) => [record.id, record.fullText || ""]));
  const text = attachmentsText(records, full);
  if (!text.trim()) return { records, choices: [] };
  const saving = Promise.allSettled(read.filter(({ fullText }) => fullText).map(async ({ id, fullText }) => {
    const started = performance.now();
    let saved = false;
    try {
      saved = await saveSource(id, fullText, { traceId }) !== false;
    } finally {
      recordRfpTiming(traceId, "source_save", performance.now() - started, { attachment_id: id, chars: fullText.length, status: saved ? "saved" : "failed" });
    }
  }));
  try {
    onAnalyze?.();
    const choices = await extractRequirementForms(text, { title, onStep, jobs, signal, traceId });
    if (!choices.length) throw new Error("첨부에서 요구사항을 찾지 못했어요.");
    return { records, choices };
  } catch (error) {
    error.records = records;
    throw error;
  } finally {
    await saving;
  }
}
export async function extractRequirementForms(text, { title = "", onStep, signal, jobs, traceId } = {}) {
  const { planForFresh, submitPocJob, fetchPocJob, cancelPocJob, modelFailed } = jobs || await import("./poc-client.js");
  const plan = await planForFresh("rfp");
  signal?.throwIfAborted();
  if (!plan.job) throw new Error(plan.note);
  if (text.length > 4e5) throw new Error("RFP 원문은 400,000자 이하만 지원합니다. 원문을 나눠 입력하세요.");
  const started = performance.now();
  let snap;
  try {
    snap = await submitPocJob({ kind: "rfp", text, condition: "auto", extraction: "detailed", title: title.slice(0, 120) }, { traceId });
  } finally {
    if (traceId) recordRfpTiming(traceId, "rfp_submit", performance.now() - started, { job_id: snap?.id, chars: text.length, status: snap ? "submitted" : "failed" });
  }
  const id = snap.id;
  let cursor = 0;
  try {
    while (true) {
      signal?.throwIfAborted();
      for (const event of snap.events || []) {
        cursor = Math.max(cursor, event.seq || 0);
        if (event.text || event.message) onStep?.(event.text || event.message);
      }
      if (snap.status === "done") break;
      if (["error", "cancelled"].includes(snap.status)) throw Object.assign(new Error(snap.error?.message || "요구사항을 분석하지 못했습니다."), snap.error);
      await new Promise((resolve) => setTimeout(resolve, 700));
      signal?.throwIfAborted();
      snap = await fetchPocJob(id, cursor, signal);
    }
    if (modelFailed(snap.llm || snap.result?.llm)) throw new Error("서버가 AI 응답을 받지 못했습니다.");
    return (snap.result?.forms || []).map(formToChoice).filter(usefulForm);
  } finally {
    recordRfpJobTiming(traceId, "rfp", snap);
    if (signal?.aborted && !["done", "error", "cancelled"].includes(snap.status)) void cancelPocJob(id).catch(() => {
    });
  }
}
