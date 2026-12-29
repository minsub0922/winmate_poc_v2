import { getBootstrap } from "../api/bootstrap.js";
import { requirementSourceKey } from "../domain/proposals/requirement-summary.js";
import { retrieveSourceChunks } from "../domain/proposals/source-context.js";
import { adoptJob, cancelJob, getJobRecord, isTerminal, registerJobHandler, trackJob } from "../repositories/jobs.js";
import { getProposal, onProposalChange, update } from "../repositories/proposals.js";
import { hydrateAttachmentSources, visibleRequirementSources } from "./attachment-sources.js";
import { C, P, S } from "./catalog.js";
import { requestErrorText, submitPocJob } from "./poc-client.js";
const PURPOSE = "industry-inference";
const TITLE = "업종 추론";
const submitting = /* @__PURE__ */ new Map();
const writable = (p) => p && !getBootstrap().user?.guest && p._share?.canEdit !== false;
const metadata = (id, sourceKey) => ({ purpose: PURPOSE, owner: { type: "proposal", id }, title: TITLE, meta: { sourceKey } });
export function currentIndustryInference(p) {
  const state = p?.industryInference;
  return state && state.sourceKey === requirementSourceKey(p) ? state : null;
}
export const industryCandidates = (p) => currentIndustryInference(p)?.result?.candidates || [];
export const industryPending = (p) => currentIndustryInference(p)?.status === "pending";
export const proposalVertical = (p) => p?.industrySelection?.id || !p?.spacePlan?.auto && p?.spacePlan?.vertical?.id || industryCandidates(p)[0]?.id || p?.spacePlan?.vertical?.id || null;
function applyIndustry(d, vertical) {
  if (d.industryRequirementContext === void 0) d.industryRequirementContext = d.indName || d.ind || null;
  d.ind = vertical.group;
  d.indName = vertical.name;
}
export function selectProposalIndustry(id, { id: verticalId, name, group }) {
  return update(id, (d) => {
    d.industrySelection = { id: verticalId, name, group };
    applyIndustry(d, d.industrySelection);
  });
}
const ownsJob = (p, record) => {
  const state = currentIndustryInference(p);
  return state?.status === "pending" && state.jobId === record.id && state.sourceKey === record.meta.sourceKey;
};
const setError = (id, error) => update(id, (d) => {
  d.industryInference = { ...d.industryInference, status: "error", error };
}, { touch: false });
registerJobHandler(PURPOSE, { trim: (result) => result, onDone(record) {
  const p = getProposal(record.owner.id), result = record.result;
  if (!ownsJob(p, record)) return "superseded";
  const rows = result?.candidates;
  if (result?.source_key !== record.meta.sourceKey || !Array.isArray(rows) || rows.length !== 3 || !rows.every((row) => row?.id && row.name && row.group) || new Set(rows.map((row) => row.id)).size !== 3) {
    setError(p.id, "업종 후보 세 개를 받지 못했어요.");
    return "failed";
  }
  update(p.id, (d) => {
    d.industryInference = { ...d.industryInference, status: "ready", result };
    if (!d.industrySelection && (d.spacePlan?.auto || !d.spacePlan?.vertical)) applyIndustry(d, rows[0]);
  }, { touch: false });
  return "applied";
}, onFail(record) {
  const p = getProposal(record.owner.id);
  if (!ownsJob(p, record)) return "superseded";
  setError(p.id, record.error?.message || "업종 추론이 중단됐어요.");
  return "failed";
} });
export function resumeIndustryInference(p) {
  const state = currentIndustryInference(p);
  if (!writable(p) || state?.status !== "pending") return;
  if (!state.jobId) {
    void ensureIndustryInference(p.id, { retry: true });
    return;
  }
  const record = getJobRecord(state.jobId);
  if (isTerminal(record?.status) && (record.outcome === "failed" || record.status !== "done" && record.outcome)) {
    setError(p.id, record.error?.message || "업종 추론이 중단됐어요.");
  } else adoptJob(state.jobId, metadata(p.id, state.sourceKey), { replayDone: true });
}
function evidenceOf(p) {
  const title = "제안서: " + (p.title || "").slice(0, 200);
  const sources = visibleRequirementSources(p);
  const rows = sources.map((s) => s.label + ": " + s.text);
  const evidence = [title, ...rows].join("\n");
  if (evidence.length <= 8e3) return evidence;
  const { originals } = retrieveSourceChunks(sources, [], title + " 사업 형태 업종 시설 운영 설치 대상 매장 점포 지점 병원 병상 호텔 객실 면적 학생 공장 물류");
  const excerpts = originals.map((row) => row.label + ": " + row.text);
  return [title, ...rows.filter((_, i) => sources[i].kind === "context").map((row) => row.slice(0, 160)), ...excerpts, ...rows].join("\n").slice(0, 8e3);
}
function linkedEvidence(p) {
  const ctx = p.ctx || {};
  const products = (ctx.products || []).map((id) => P[id]).filter(Boolean).map((row) => [row.name, row.cat, (row.spaces || []).slice(0, 5).join(", ")].filter(Boolean).join(" · "));
  const solutions = (ctx.solutions || []).map((id) => S[id]?.name).filter(Boolean);
  const cases = (ctx.cases || []).map((id) => C[id]).filter(Boolean).map((row) => [row.cust, row.sub || row.title, row.indRaw].filter(Boolean).join(" · "));
  return [["제품", products], ["솔루션", solutions], ["유관 사례", cases]].map(([label, rows]) => label + ": " + rows.join("\n").slice(0, 630)).join("\n");
}
export function ensureIndustryInference(id, { retry = false, sourcesReady } = {}) {
  const p = getProposal(id);
  if (!writable(p)) return Promise.resolve(null);
  const key = requirementSourceKey(p), state = currentIndustryInference(p);
  const flight = submitting.get(id);
  if (flight?.key === key) return flight.promise;
  if (state && (state.status === "ready" || !retry || state.status === "pending" && state.jobId)) {
    resumeIndustryInference(p);
    return Promise.resolve(state);
  }
  const entry = { key };
  const stillCurrent = () => {
    const state2 = currentIndustryInference(getProposal(id));
    return submitting.get(id) === entry && state2?.status === "pending" && state2.sourceKey === key;
  };
  entry.promise = Promise.resolve().then(async () => {
    if (!stillCurrent()) return;
    await (sourcesReady || hydrateAttachmentSources(p));
    if (!stillCurrent()) return;
    const snap = await submitPocJob({ kind: "industry", proposal_id: id, source_key: key, evidence: evidenceOf(p), linked: linkedEvidence(p) });
    if (!stillCurrent() || !update(id, (d) => {
      d.industryInference.jobId = snap.id;
    }, { touch: false })) {
      if (!isTerminal(snap.status)) void cancelJob(snap.id).catch(() => {
      });
      return;
    }
    trackJob(snap, metadata(id, key));
  }).catch((error) => {
    if (stillCurrent()) setError(id, requestErrorText(error));
  }).finally(() => {
    if (submitting.get(id) === entry) submitting.delete(id);
  });
  submitting.set(id, entry);
  update(id, (d) => {
    d.industryInference = { sourceKey: key, status: "pending" };
  }, { touch: false });
  const oldJob = p.industryInference?.jobId;
  if (oldJob && p.industryInference.status === "pending" && !isTerminal(getJobRecord(oldJob)?.status)) void cancelJob(oldJob).catch(() => {
  });
  return entry.promise;
}
export function waitForProposalIndustry(p, { signal, retry = false } = {}) {
  if (signal?.aborted) return Promise.resolve({ ok: false, err: "cancelled" });
  const vertical = proposalVertical(p);
  if (vertical) return Promise.resolve({ ok: true, vertical });
  const { id } = p, key = requirementSourceKey(p);
  void ensureIndustryInference(id, { retry });
  return new Promise((resolve) => {
    let off;
    const finish = (result) => {
      off?.();
      signal?.removeEventListener("abort", stop);
      resolve(result);
    };
    const stop = () => finish({ ok: false, err: "cancelled" });
    const check = () => {
      const now = getProposal(id);
      if (!now || requirementSourceKey(now) !== key) return finish({ ok: false, err: "context_changed" });
      const vertical2 = proposalVertical(now);
      if (vertical2) return finish({ ok: true, vertical: vertical2 });
      if (!industryPending(now)) finish({ ok: false, err: "industry_failed", detail: currentIndustryInference(now)?.error });
    };
    off = onProposalChange((d) => {
      if (d.id === id) check();
    });
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    else check();
  });
}
