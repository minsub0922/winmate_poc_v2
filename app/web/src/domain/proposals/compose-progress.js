export const jobForPart = (p, id) => Object.hasOwn(p?.layoutPlan?.partJobs || {}, id) ? p.layoutPlan.partJobs[id] : p?.layoutPlan?.jobId;
export const composeJobIds = (p) => [...new Set(Object.keys(p?.layoutPlan?.parts || {}).map((id) => jobForPart(p, id)).filter(Boolean))];
export const composeLayoutNeedsReview = (x) => x.status === "partial" || x.quality?.status === "review" || x.adaptation?.phase === "review" || !!x.adaptation?.needsReview;
const DECK_PHASE_TEXT = { planning: "요구사항과 제안 근거를 연결하는 중", layout_preparation: "파트별 레이아웃을 준비하는 중", layouts: "파트별 레이아웃을 구성하는 중" };
const PART_PHASE_TEXT = { layout_preparation: "레이아웃 준비 중", part_planning: "구성 추론 중", writing: "레이아웃 작성 중", visuals: "이미지 구성 중" };
export const COMPOSE_DONE_TEXT = "완료됨.";
export const composePhaseText = (phase) => DECK_PHASE_TEXT[phase] || "구성을 준비하는 중";
export function composePartText(progress2, id, status, phase = progress2?.phase) {
  switch (status) {
    case "queued":
      return PART_PHASE_TEXT[progress2?.parts?.[id]] || (phase === "planning" ? "요구사항 분석 중" : "구성 준비 중");
    case "running":
      return PART_PHASE_TEXT[progress2?.parts?.[id]] || "레이아웃 구성 중";
    case "done":
      return COMPOSE_DONE_TEXT;
    case "partial":
      return "부분 실패";
    case "review":
      return "검토 필요";
    default:
      return "";
  }
}
export function settleComposePlan(p) {
  const plan = p.layoutPlan, states = Object.values(plan.parts);
  const failed = states.filter((state) => state === "error").length;
  const partial = p.parts.flatMap((part) => part.layouts || []).filter((layout) => layout.status !== "done" || composeLayoutNeedsReview(layout)).length;
  const review = !!partial || composeJobIds(p).some((id) => plan.jobs?.[id]?.validation?.status === "review");
  plan.status = states.some((state) => state === "queued" || state === "running") ? "running" : failed ? "error" : review ? "review" : "done";
  plan.validation = { status: review ? "review" : "ready", partial, issues: [] };
  plan.error = plan.status === "running" ? "" : failed ? `목차 ${failed}개를 구성하지 못했어요.` : review ? "구성은 끝났지만 누락·내용 검토가 남아 있어요." : "";
  if (failed) plan.failureScope = "parts";
  else delete plan.failureScope;
}
const progress = { queued: 1, running: 2, error: 3, done: 4, empty: 4 };
const jobAt = (document, job) => document.agent?.jobs?.[job]?.at || 0;
export function recoverComposeProgress(shared, account) {
  const saved = shared?.layoutPlan, local = account?.layoutPlan;
  if (!saved?.at || !local?.parts || !Array.isArray(shared.parts) || !Array.isArray(account.parts) || saved.at !== local.at || saved.tpl !== local.tpl) return shared;
  const byPart = new Map(account.parts.map((part) => [part.id, part]));
  const plan = { ...saved, parts: { ...saved.parts }, notes: { ...saved.notes }, jobs: { ...saved.jobs }, partJobs: Object.fromEntries(Object.keys(saved.parts || {}).map((id) => [id, jobForPart(shared, id) || null])) };
  const jobs = { ...shared.agent?.jobs };
  let changed = false;
  const parts = shared.parts.map((part) => {
    const candidate = byPart.get(part.id), state = local.parts[part.id];
    if (!candidate || !Object.hasOwn(plan.parts, part.id) || part.layouts?.length || !progress[state] || state === "error") return part;
    const id = jobForPart(account, part.id), oldId = jobForPart(shared, part.id), job = local.jobs?.[id];
    const at = jobAt(account, id);
    if (!at || !job?.partIds?.includes(part.id) || state === "done" && !candidate.layouts?.length) return part;
    const previous = saved.parts[part.id];
    if (id === oldId) {
      if (progress[state] <= (progress[previous] || 0)) return part;
    } else if (jobAt(shared, oldId) >= at) return part;
    plan.parts[part.id] = state;
    plan.partJobs[part.id] = id;
    plan.jobs[id] = job;
    jobs[id] = account.agent.jobs[id];
    if (local.notes?.[part.id]) plan.notes[part.id] = local.notes[part.id];
    else delete plan.notes[part.id];
    if ((jobs[plan.jobId]?.at || 0) <= at) {
      plan.jobId = id;
      plan.requestedPartIds = job.partIds;
      if (local.jobId === id) {
        if (local.thesis) plan.thesis = local.thesis;
        if (local.grounding) plan.grounding = local.grounding;
      }
    }
    if (job.phase === "layouts") plan.phase = "layouts";
    changed = true;
    return state === "done" ? { ...part, layouts: candidate.layouts } : part;
  });
  if (!changed) return shared;
  const document = { ...shared, parts, layoutPlan: plan, agent: { ...shared.agent, jobs } };
  if (shared._share && account._share?.composeRecovery && account._share.token === shared._share.token) {
    document._share = { ...shared._share, composeRecovery: account._share.composeRecovery };
  }
  settleComposePlan(document);
  return document;
}
export function replaceComposeParts(target, source, ids, { project = false } = {}) {
  const current = target.layoutPlan, previous = source?.layoutPlan;
  if (!project && (!current?.at || current.at !== previous?.at || current.tpl !== previous?.tpl)) return target;
  const from = new Map(source.parts.map((part) => [part.id, part.layouts]));
  const affected = ids.filter((id) => (project || from.has(id)) && target.parts.some((part) => part.id === id));
  if (!affected.length) return target;
  const parts = target.parts.map((part) => affected.includes(part.id) ? { ...part, layouts: from.get(part.id) || [] } : part);
  if (!current || !previous) return { ...target, parts };
  const plan = { ...current, parts: { ...current.parts }, notes: { ...current.notes }, jobs: { ...current.jobs }, partJobs: Object.fromEntries(Object.keys(current.parts || {}).map((id) => [id, jobForPart(target, id) || null])) };
  const jobs = { ...target.agent?.jobs }, replaced = /* @__PURE__ */ new Set();
  for (const id of affected) {
    replaced.add(jobForPart(target, id));
    const job = jobForPart(source, id);
    plan.partJobs[id] = job || null;
    if (previous.parts?.[id]) plan.parts[id] = previous.parts[id];
    else delete plan.parts[id];
    if (previous.notes?.[id]) plan.notes[id] = previous.notes[id];
    else delete plan.notes[id];
    if (previous.jobs?.[job]) plan.jobs[job] = previous.jobs[job];
    if (source.agent?.jobs?.[job]) jobs[job] = source.agent.jobs[job];
  }
  for (const id of Object.values(plan.partJobs)) replaced.delete(id);
  for (const id of replaced) {
    delete plan.jobs[id];
    delete jobs[id];
  }
  if (replaced.has(current.jobId) || (jobs[previous.jobId]?.at || 0) > (jobs[current.jobId]?.at || 0)) {
    for (const key of ["jobId", "requestedPartIds", "phase", "thesis", "grounding"]) plan[key] = previous[key];
  }
  const result = { ...target, parts, layoutPlan: plan, agent: { ...target.agent, jobs } };
  settleComposePlan(result);
  return result;
}
