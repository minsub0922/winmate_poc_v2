import { P, S, PRODUCTS, ACTIVE_PRODUCTS, SOLUTIONS, SUBSCRIPTIONS, dssKindOf, refInfo } from "../catalog.js";
import { dssOf, dssRefs, isServiceSolution, unlinkSolution } from "../dss.js";
import { mentionSearch, recommendContext, reqText } from "../search.js";
import { aiErrorText, askJson } from "../ai.js";
import { taskRequirementContextText } from "../requirement-summary.js";
import { indexProductSeries, productSeriesName } from "../../domain/products/series.js";
const keys = { product: "products", solution: "solutions", subscription: "subscriptions" };
const string = { type: "STRING" };
const refArray = { type: "ARRAY", items: string };
const operations = ["add", "remove", "replace"];
const listSchema = (key, properties) => ({ type: "OBJECT", properties: { [key]: { type: "ARRAY", items: { type: "OBJECT", properties, required: Object.keys(properties) } } }, required: [key] });
const commandSchema = listSchema("commands", { operation: { ...string, enum: operations }, quote: string, targets: refArray });
const changeSchema = listSchema("changes", { command: { type: "INTEGER" }, add: refArray });
const series = indexProductSeries(PRODUCTS.filter((row) => dssKindOf(row) === "device"));
const productRef = (id) => "product:" + id;
const seriesOf = (ref) => series.get(ref.startsWith("product:") ? ref.slice(8) : "");
const compact = (value) => String(value || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const describe = (ref) => {
  const info = refInfo(ref);
  const aliases = S[ref.startsWith("solution:") ? ref.slice(9) : ""]?.kw;
  return { ref, name: info.label, detail: String(info.sub || "").slice(0, 150), ...aliases?.length ? { keywords: aliases.slice(0, 8) } : {} };
};
const unique = (list) => new Set(list).size === list.length;
const allowedRefs = (list, refs) => Array.isArray(list) && unique(list) && list.every((ref) => refs.has(ref));
async function askEdit(instruction, data, responseSchema, validate, signal) {
  const result = await askJson(instruction + "\n<<<DATA\n" + JSON.stringify(data) + "\nDATA>>>", { feature: "storyboard", tier: "quick", stream: false, signal, responseSchema, validate });
  if (!result.ok) throw new Error(result.detail || aiErrorText(result.err));
  return result.data;
}
function checkCommands({ commands }, request, current) {
  return Array.isArray(commands) && commands.every((command) => command && operations.includes(command.operation) && typeof command.quote === "string" && command.quote.trim() && request.includes(command.quote) && allowedRefs(command.targets, current) && (command.operation === "add" ? !command.targets.length : command.targets.length > 0)) && unique(commands.flatMap((command) => command.targets)) || "이번 요청의 원문 구절과 실제 대상이 있는 중복 없는 명령을 반환하세요.";
}
function editCandidates(p, request, tagged, requirements, current, replaceTargets) {
  const active = /* @__PURE__ */ new Set([...ACTIVE_PRODUCTS.map((item) => productRef(item.id)), ...SOLUTIONS.map((item) => "solution:" + item.id), ...SUBSCRIPTIONS.map((item) => "subscription:" + item.id)]);
  const text = compact(request);
  const explicitlyNamed = (item) => [item.id, item.name].some((value) => {
    const term = compact(value);
    return term.length >= 3 && text.includes(term);
  });
  const words = request.normalize("NFKC").match(/[a-z\d][a-z\d./_-]*/gi) || [];
  const modelCodes = new Set(words.map(compact).filter((word) => /[a-z]/.test(word) && /\d/.test(word)));
  const exact = new Set(tagged.filter((ref) => active.has(ref)));
  for (const code of modelCodes) {
    const product = ACTIVE_PRODUCTS.find((row) => compact(row.model) === code) || ACTIVE_PRODUCTS.find((row) => row.models?.some((model) => compact(model) === code));
    if (product) exact.add(productRef(product.id));
  }
  const additions = /* @__PURE__ */ new Map();
  const groups = new Set([...current].filter((ref) => !replaceTargets.has(ref)).map(seriesOf).filter(Boolean));
  function offer(ref, why) {
    if (current.has(ref) || additions.has(ref)) return false;
    const group = seriesOf(ref);
    if (group && groups.has(group) && !exact.has(ref)) return false;
    if (group) groups.add(group);
    const item = describe(ref);
    if (group && !exact.has(ref)) {
      const row = P[ref.slice(8)];
      item.name = productSeriesName(row);
      item.detail = [row.sc || row.cat, ...(row.spaces || []).slice(0, 3)].join(" · ");
    }
    additions.set(ref, why ? { ...item, why } : item);
    return true;
  }
  for (const ref of exact) offer(ref);
  for (const item of ACTIVE_PRODUCTS.filter(explicitlyNamed)) offer(productRef(item.id));
  for (const item of SOLUTIONS.filter(explicitlyNamed)) offer("solution:" + item.id);
  const exclude = () => [...current, ...additions.keys(), ...ACTIVE_PRODUCTS.filter((row) => groups.has(series.get(row.id))).map((row) => productRef(row.id))];
  const matches = mentionSearch(request, { types: ["product", "solution"], limit: Infinity, exclude: exclude() });
  for (const items of [matches.product, matches.solution]) {
    let count = 0;
    for (const { ref } of items) if (offer(ref) && ++count === 8) break;
  }
  for (const kind of ["products", "solutions"]) {
    for (const { ref, why } of recommendContext(p, p.ind, kind, 12, { query: requirements, exclude: exclude(), distinctBy: (id) => series.get(id) })) offer(ref, why);
  }
  for (const item of SUBSCRIPTIONS) offer("subscription:" + item.id);
  return { additions, exact };
}
function solutionCandidates(p, request, requirements, current) {
  const available = SOLUTIONS.filter((item) => !isServiceSolution(item.id) && !current.has("solution:" + item.id));
  const allowed = new Set(available.map((item) => "solution:" + item.id));
  const excluded = SOLUTIONS.map((item) => "solution:" + item.id).filter((ref) => !allowed.has(ref));
  const ranked = recommendContext(p, p.ind, "solutions", 12, { query: [request, requirements].join("\n"), exclude: excluded });
  const ordered = /* @__PURE__ */ new Set([...ranked.map((item) => item.ref), ...allowed]);
  return new Map([...ordered].map((ref) => [ref, describe(ref)]));
}
export async function planDssEdit(p, request, tagged, signal, { addSolutions = false } = {}) {
  const current = new Set(dssRefs(dssOf(p)));
  const source = { request, tagged, current: [...current].map(describe) };
  const commands = addSolutions ? [{ operation: "add", quote: request, targets: [] }] : (await askEdit("이번 발화에서 제안서 DSS에 대해 직접 수행을 요청한 명령을 추출하세요. operation은 add(추가·보강), remove(삭제), replace(교체)입니다. quote에는 동작과 범위의 근거가 되는 연속 구절을 원문 그대로 쓰세요. targets는 삭제·교체할 현재 DSS의 ref입니다. add의 targets는 비우세요. 추가할 항목명이 없어도 추가 동작과 범주가 분명하면 add를 반환하세요. 삭제·교체 대상이 불명확하거나 실행을 요청하지 않았다면 해당 명령을 생략하세요.", source, commandSchema, (value) => checkCommands(value, request, current), signal)).commands;
  if (!commands.length) return { add: [], remove: [] };
  const needsCandidates = commands.some((command) => command.operation !== "remove");
  const requirements = needsCandidates ? (taskRequirementContextText(p, "matching", request) || reqText(p)).slice(0, 3200) : "";
  const replaceTargets = new Set(commands.filter((command) => command.operation === "replace").flatMap((command) => command.targets));
  const { additions, exact } = addSolutions ? { additions: solutionCandidates(p, request, requirements, current), exact: /* @__PURE__ */ new Set() } : needsCandidates ? editCandidates(p, request, tagged, requirements, current, replaceTargets) : { additions: /* @__PURE__ */ new Map(), exact: /* @__PURE__ */ new Set() };
  if (addSolutions && !additions.size) return { add: [], remove: [] };
  const eligible = commands.map(({ operation, targets }) => {
    if (operation === "remove") return /* @__PURE__ */ new Set();
    const retained = new Set([...current].filter((ref) => !targets.includes(ref)).map(seriesOf).filter(Boolean));
    return new Set([...additions.keys()].filter((ref) => exact.has(ref) || !retained.has(seriesOf(ref))));
  });
  const { changes } = await askEdit("request 원문에서 각 명령의 동작과 대상이 직접 요청됐는지 검토하세요. 확인된 명령 번호만 changes에 넣으세요. add에는 해당 명령의 allowedAdd 중 요청을 충족하는 ref만 담으세요. 이름을 정하지 않은 추가 요청은 현재 제안의 요구사항과 연결된 DSS를 검토해 용도가 확인되는 항목을 고르세요. 같은 역할의 대안은 하나만 고르고 교체할 후보가 없는 replace 명령은 생략하세요.", { ...source, requirements, ...addSolutions ? { proposal: p.title } : {}, commands: commands.map(({ operation, quote, targets }, command) => ({ command, operation, quote, targets, allowedAdd: [...eligible[command]] })), candidates: [...additions.values()] }, changeSchema, (value) => Array.isArray(value.changes) && value.changes.every((change) => {
    const index = change?.command;
    return Number.isInteger(index) && !!commands[index] && allowedRefs(change.add, eligible[index]);
  }) && unique(value.changes.map((change) => change.command)) && unique(value.changes.flatMap((change) => change.add)) || "명령 번호에 맞는 중복 없는 후보만 반환하세요.", signal);
  const add = [], remove = [];
  for (const change of changes) {
    const command = commands[change.command];
    if (command.operation === "replace" && !change.add.length) continue;
    add.push(...change.add);
    remove.push(...command.targets);
  }
  return { add, remove };
}
export function applyDssEdit(ctx, { add, remove }) {
  for (const ref of remove) {
    const [type, id] = ref.split(":");
    const key = keys[type];
    if (type === "solution") unlinkSolution(ctx, id);
    else ctx[key] = (ctx[key] || []).filter((item) => item !== id);
  }
  for (const ref of add) {
    const [type, id] = ref.split(":");
    const items = ctx[keys[type]] ||= [];
    if (!items.includes(id)) items.push(id);
  }
}
