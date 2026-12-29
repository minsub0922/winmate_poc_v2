import { useSyncExternalStore } from "react";
import { browserStorage } from "./browser.js";
import { COLLECTIONS, noteChange, registerCollection } from "./account-sync.js";
const collection = "simulation-examples";
const { key } = COLLECTIONS[collection];
const valid = (item) => item?.id && item.setup?.source === "free" && Array.isArray(item.setup.req) && item.setup.refs;
function load() {
  try {
    const records = JSON.parse(browserStorage.getItem(key) || "[]");
    return Array.isArray(records) ? records.filter(valid) : [];
  } catch {
    return [];
  }
}
let examples = load();
const subscribers = /* @__PURE__ */ new Set();
function persist(records) {
  examples = records.sort((a, b) => b.updatedAt - a.updatedAt);
  try {
    browserStorage.setItem(key, JSON.stringify(examples));
  } catch {
  }
  noteChange(collection);
  for (const notify of subscribers) notify();
}
registerCollection(collection, { list: () => examples, apply(records, removed) {
  const next = new Map(examples.map((item) => [item.id, item]));
  for (const id of removed) next.delete(id);
  for (const item of records.filter(valid)) next.set(item.id, item);
  persist([...next.values()]);
} });
function subscribe(notify) {
  subscribers.add(notify);
  return () => subscribers.delete(notify);
}
export function useSimulationExamples() {
  return useSyncExternalStore(subscribe, () => examples);
}
export function saveSimulationExample(setup, profiles, level) {
  const id = setup.exampleId;
  const updatedAt = Date.now();
  const createdAt = examples.find((item) => item.id === id)?.createdAt || updatedAt;
  const record = { id, setup: structuredClone(setup), profiles: structuredClone(profiles), level, createdAt, updatedAt };
  persist([record, ...examples.filter((item) => item.id !== id)]);
}
