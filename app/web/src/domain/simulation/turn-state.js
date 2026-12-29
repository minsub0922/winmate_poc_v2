export function applyTurnEvaluation(sim, messageId, result) {
  const index = sim.msgs.findIndex((m) => m.id === messageId && m.who === "cust");
  if (index < 0) return;
  const message = sim.msgs[index], ev = result.ev;
  message.evaluationStatus = "done";
  message.ev = { satisfaction: ev.satisfaction, delta: ev.delta || 0, why: ev.why || "", mood: ev.mood, stage: ev.stage, revealed: ev.revealedNow || [], resolved: ev.resolvedNow || [], ai: !!result.ai };
  sim.trend = [sim.trend[0], ...sim.msgs.filter((m) => m.who === "cust" && m.ev).map((m) => ({ v: m.ev.satisfaction }))];
  if (ev.concerns) sim.profile.concerns = ev.concerns.map((c) => {
    const previous = sim.profile.concerns.find((p) => p.id === c.id);
    return { ...c, revealed: c.revealed || !!previous?.revealed, resolved: c.resolved || !!previous?.resolved };
  });
  if (index + 1 < (sim.cur.evalAt || 0)) return;
  const latest = index === sim.msgs.length - 1;
  sim.cur = { ...sim.cur, satisfaction: ev.satisfaction, trust: ev.trust, interest: ev.interest, mood: ev.mood, why: ev.why || "", stage: ev.stage, scores: ev.scores || sim.cur.scores, notes: ev.scores ? ev.notes : sim.cur.notes, src: "ai", evalAt: index + 1 };
  if (latest && sim.status === "active") {
    if (ev.end === "win") sim.status = "won";
    else if (ev.end === "lose") sim.status = "lost";
  }
  sim.aiOff = false;
}
export function applyTurnSuggestions(sim, messageId, suggestions, reply) {
  const last = sim.msgs.at(-1);
  if (sim.status !== "active" || last?.id !== messageId || last.who !== "cust" || reply != null && last.text !== reply) return;
  sim.cur.suggest = suggestions;
  sim.cur.suggestFor = messageId;
}
