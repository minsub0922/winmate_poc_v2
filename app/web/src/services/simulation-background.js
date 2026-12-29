import { flushAccountSync, accountSyncReady } from "../repositories/account-sync.js";
import { registerBackgroundOperation, resumeBackgroundOperations } from "./background-operations.js";
registerBackgroundOperation("simulation-skill", async ({ simId, runId, request, run: initial }, options) => {
  const { getSim, patchSim, flushSims } = await import("../repositories/simulations.js");
  await accountSyncReady();
  if (!getSim(simId)) throw Object.assign(new Error("미팅이 삭제되었습니다."), { code: "cancelled" });
  const change = (fn) => patchSim(simId, (sim) => {
    sim.skillRuns = sim.skillRuns || [];
    let run = sim.skillRuns.find((run2) => run2.id === runId);
    if (!run) {
      run = { ...initial, id: runId };
      sim.skillRuns.push(run);
    }
    fn(run);
  });
  change((run) => {
    run.status = "running";
  });
  try {
    const result = await (await import("../domain/simulation/skills.js")).runSimulationSkill(request, { ...options, onProgress: (progress) => change((run) => {
      run.progress = progress;
    }), onEvent: (event) => change((run) => {
      const { type, stage, text, ...details } = event;
      run.stages = { ...run.stages, [stage]: { ...run.stages?.[stage], ...details } };
      if (text != null) run.analysis = text.slice(0, 16e3);
    }) });
    change((run) => {
      run.status = "done";
      run.result = result;
      run.finishedAt = Date.now();
    });
    flushSims();
    await flushAccountSync();
    return { applied: true };
  } catch (error) {
    change((run) => {
      run.status = options.signal.aborted || error.code === "cancelled" ? "cancelled" : "error";
      run.error = error.message;
    });
    throw error;
  }
});
registerBackgroundOperation("simulation-debrief", async ({ sim }, options) => {
  const { getSim, patchSim, flushSims } = await import("../repositories/simulations.js");
  await accountSyncReady();
  if (!getSim(sim.id)) throw Object.assign(new Error("미팅이 삭제되었습니다."), { code: "cancelled" });
  try {
    const result = await (await import("../domain/simulation/engine.js")).debrief(sim, options);
    patchSim(sim.id, (current) => {
      current.debrief = result;
      current.debriefError = null;
    });
    flushSims();
    await flushAccountSync();
    return { applied: true };
  } catch (error) {
    patchSim(sim.id, (current) => {
      current.debriefError = error.message;
    });
    throw error;
  }
});
queueMicrotask(resumeBackgroundOperations);
