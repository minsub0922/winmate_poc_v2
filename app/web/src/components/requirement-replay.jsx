import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { dssOf } from "../services/dss.js";
import { planGroups } from "../domain/proposals/space-plan.js";
import "../styles/requirement-replay.css";
const idle = { active: false, ready: () => true, current: () => false, reached: () => true };
const ReplayContext = createContext(idle);
export const useRequirementReplay = () => useContext(ReplayContext);
export const replayItemKey = (ref, room = "") => "item:" + room + ":" + ref;
function stepsOf(p) {
  const dss = dssOf(p), groups = planGroups(p.spacePlan, dss.products);
  const products = groups ? [...groups.groups.flatMap((g) => g.products.map((id) => replayItemKey("product:" + id, g.id))), ...groups.rest.map((id) => replayItemKey("product:" + id))] : dss.products.map((id) => replayItemKey("product:" + id));
  const sections = [["products", products], ["solutions", dss.solutions.map((id) => replayItemKey("solution:" + id))], ["services", [...dss.services.map((id) => replayItemKey("solution:" + id)), ...dss.subscriptions.map((id) => replayItemKey("subscription:" + id))]], ["cases", (p.ctx.cases || []).map((id) => replayItemKey("case:" + id))]];
  return ["summary", ...sections.flatMap(([kind, items]) => kind === "cases" && !items.length ? [] : ["section:" + kind, ...items]), "spaces", ...p.spacePlan?.birdseye ? ["birdseye"] : [], "layout"];
}
export function RequirementReplay({ proposal, token, children }) {
  const steps = useMemo(() => token ? stepsOf(proposal) : [], [token, proposal.ctx, proposal.spacePlan]);
  const [progress, setProgress] = useState({ token: null, count: 0, done: true });
  const count = progress.token === token ? progress.count : 0;
  const active = !!token && !(progress.token === token && progress.done);
  useEffect(() => {
    if (!active) return void 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delay = reduced ? 0 : steps[count]?.startsWith("item:") ? steps.length > 30 ? 16 : 45 : 140;
    let frame;
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(() => setProgress({ token, count: count + 1, done: count + 1 >= steps.length }));
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [active, token, count, steps]);
  const value = useMemo(() => {
    if (!active) return idle;
    const completed = new Set(steps.slice(0, count));
    return { active, ready: (key) => completed.has(key), current: (key) => steps[count] === key, reached: (key) => completed.has(key) || steps[count] === key };
  }, [active, steps, count]);
  return <ReplayContext.Provider value={value}>{children}</ReplayContext.Provider>;
}
export function ReplaySkeleton({ kind = "line" }) {
  return <span className={"rq-replay-skeleton " + kind} aria-hidden="true">
    <i className="shimmer" />
    {kind !== "line" && <i className="shimmer" />}
  </span>;
}
export function RequirementReplayLayout({ children }) {
  const replay = useRequirementReplay();
  if (replay.ready("layout")) return children;
  return replay.current("layout") ? <div className="layout-node rq-replay-layout" aria-busy="true"><ReplaySkeleton kind="card" /></div> : null;
}
