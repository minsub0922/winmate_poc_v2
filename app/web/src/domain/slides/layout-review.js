import { briefRunning, briefWaiting, contextPending } from "./context-policy.js";
import { hasPlaceholder } from "./placeholders.js";
import { jobForPart } from "../proposals/compose-progress.js";
const textOmission = /^최종 점검 · (?:이 레이아웃에서 맡은 내용이 비었음|레이아웃에 내용이 있는 칸이 비었음) \(칸 ([\d, ]+)\)$/;
const imageOmission = /^최종 점검 · (?:공간 이미지가 비었음|공간에 배치한 제품의 사진이 필요함|선택한 항목의 이미지가 비었음) \(사진 (\d+)\)$/;
const generic = /* @__PURE__ */ new Set(["최종 내용 검토가 필요해요.", "레이아웃 채움이 완료되지 않았어요."]);
const requirementIssue = /^(요구 답변 누락|요구 대응 위치 없음|요구 대응 인용이 최종 문구에 없음|배정되지 않은 요구 대응):\s*(R\d+(?:\s*[,·]\s*R\d+)*)$/;
const missingRequirementWithText = /^요구(?:사항)?\s+(R\d+)\s+답이 없음(?:\s*[—–·:-]\s*(.*))?$/s;
const finalLocation = /\s*\((칸|사진) ([\d, ]+)\)\s*$/;
const internalLocation = /(?:칸|슬롯|요소|카드)\s*(?:#?\d+|번호)|(?:이|해당|다른|각|빈)\s*(?:칸|슬롯|요소)|(?:제목|사진|이미지|텍스트|문구|레이아웃)\s*(?:칸|슬롯|요소)/;
const textValue = (value) => String(value?.html ?? value ?? "").replace(/<[^>]*>|&nbsp;|&#160;/gi, " ").trim();
const notFilled = (value) => {
  const text = textValue(value);
  return !text || hasPlaceholder(text);
};
const notSelectedImage = (value) => !value?.intentional && value?.selectedBy !== "user" && (value?.hidden || !value?.src);
const list = (values) => Array.isArray(values) ? values : [];
export function reviewTopic(value) {
  const text = textValue(value).replace(/\s+/g, " ");
  if (!/\p{L}/u.test(text) || hasPlaceholder(text) || internalLocation.test(text)) return "";
  return text.length > 70 ? text.slice(0, 69).trimEnd() + "…" : text;
}
function reviewRequirementText(id, x, plan, partId) {
  const saved = x.quality?.reviewRequirements?.[id];
  if (typeof saved === "string" && saved.trim()) return saved.trim();
  const grounding = plan?.grounding;
  if (!plan?.jobId || jobForPart({ layoutPlan: plan }, partId) !== plan.jobId || !["done", "review", "partial"].includes(plan.parts?.[partId]) || !list(grounding?.parts).some((part) => part.id === partId)) return "";
  const requirement = list(grounding.requirements).find((row) => row.id === id);
  const source = list(grounding.source_rows).find((row) => row.id === id);
  const label = typeof requirement?.label === "string" ? requirement.label.trim() : "";
  const sourceText = typeof source?.text === "string" ? source.text.trim() : "";
  const description = label && label !== id ? label : sourceText;
  return description.replace(/\s+/g, " ").slice(0, 200);
}
function readableReviewReason(reason, x, plan, partId, context) {
  const noted = reason.match(requirementIssue);
  const quoted = reason.match(missingRequirementWithText);
  if (noted || quoted) {
    const ids = noted?.[2].match(/R\d+/g) || [quoted[1]];
    const description = ids.map((id) => reviewRequirementText(id, x, plan, partId)).filter(Boolean).join(" · ") || quoted?.[2]?.trim();
    if (noted?.[1] === "배정되지 않은 요구 대응") {
      return description ? `담당 파트 확인 · ${description}` : "이 내용이 들어갈 파트를 확인해 주세요.";
    }
    if (noted && noted[1] !== "요구 답변 누락") {
      return description ? `본문에서 답변 확인 · ${description}` : "고객 요구사항에 답하는 문구가 본문에 있는지 확인해 주세요.";
    }
    return description ? `답변 보완 · ${description}` : "이 레이아웃이 맡은 고객 요구사항에 답하는 문구를 보완해 주세요.";
  }
  const location = reason.match(finalLocation);
  const clean = reason.replace(finalLocation, "").replace(/^최종 점검 · /, "").replace(/\s*\(Decision \d+%\)/g, "");
  const quote = (id) => {
    const topic = reviewTopic(x.ov?.t?.[id]);
    return topic ? `‘${topic}’` : "";
  };
  const cell = location?.[1] === "칸" ? location[2].split(",")[0].trim() : "";
  const image = location?.[1] === "사진" ? context?.image(location[2].trim()) : "";
  const compared = clean.match(/^(?:칸|슬롯)\s*(\d+)[과와] 같은 (?:말|항목 이름)$/);
  if (compared) {
    const repeated = quote(compared[1]) || quote(cell);
    return `${repeated ? `${repeated} 내용이 반복돼요.` : "같은 내용이 반복돼요."} 서로 다른 적용 방법이나 확인 기준을 설명해 주세요.`;
  }
  const earlier = clean.match(/^앞(?:선 문구| 장의 문구) “(.+?)”와 같은 내용/);
  if (earlier) {
    const repeated = reviewTopic(earlier[1]);
    return `${repeated ? `앞에서 설명한 ‘${repeated}’ 내용이` : "앞에서 설명한 내용이"} 반복돼요. 새로운 적용 방법이나 확인 기준을 설명해 주세요.`;
  }
  if (/같은 사진|같은 이미지/.test(clean) && (image || internalLocation.test(clean))) {
    return image ? `‘${image}’의 적용을 설명할 수 있는 다른 이미지를 골라 주세요.` : "같은 이미지가 반복돼요. 서로 다른 적용 모습을 보여 주세요.";
  }
  const mismatch = clean.match(/카드 이름\(칸 (\d+)\)/);
  if (mismatch) {
    const subject = quote(mismatch[1]);
    return subject ? `${subject}에 맞는 ${image ? "적용 이미지" : "설명"}를 사용해 주세요.` : "제안한 제품·솔루션과 설명이나 이미지가 일치하는지 확인해 주세요.";
  }
  const unselected = clean.match(/^고르지 않은 항목 이름:\s*(.+)$/);
  if (unselected) {
    const subject = reviewTopic(unselected[1]);
    return subject ? `본문에서 언급한 ‘${subject}’이 이번 제안에 포함되는지 확인해 주세요.` : "본문에서 언급한 제품·솔루션이 이번 제안에 포함되는지 확인해 주세요.";
  }
  if (/칸 폭을 넘음/.test(clean)) {
    const passage2 = quote(cell);
    return `${passage2 ? `${passage2} 내용을` : "본문을"} 핵심 메시지 위주로 줄여 주세요.`;
  }
  if (/^(숫자|기호|짧은 라벨|문장) 칸/.test(clean)) {
    const passage2 = quote(cell);
    const topic = passage2 ? `${passage2} 내용을 ` : "";
    if (clean.startsWith("숫자")) return `${topic}확인된 수치로 설명해 주세요.`;
    if (clean.startsWith("기호")) return `${topic}평가 기준에 맞는 표시로 정리해 주세요.`;
    if (clean.startsWith("짧은 라벨")) return `${topic}핵심만 짧게 적어 주세요.`;
    return `${topic}고객이 적용 방법을 이해할 수 있도록 구체적으로 설명해 주세요.`;
  }
  const readable = clean.replace(/요구(?:사항)?\s+(R\d+)\b/g, (_, id) => {
    const description = reviewRequirementText(id, x, plan, partId);
    return description ? `요구사항 ‘${description}’` : "해당 요구사항";
  });
  if (!internalLocation.test(readable)) return readable;
  if (location?.[1] === "사진") return image ? `이미지가 ‘${image}’의 적용 상황을 보여 주는지 확인해 주세요.` : "이미지가 고객의 적용 상황에 맞는지 확인해 주세요.";
  const passage = quote(cell);
  return passage ? `${passage} 내용이 고객의 요구와 적용 상황을 설명하는지 확인해 주세요.` : "설명이 고객의 요구와 제안의 적용 상황을 구체적으로 다루는지 확인해 주세요.";
}
function evidenceReviewReason(key, warning, context) {
  const match = warning.action?.match(/^입력 항목\s*[—–·]\s*(.*?)\.\s+(?=확인된|공식 자료에서)/);
  const action = (match ? warning.action.slice(match[0].length) : warning.action || "").replace(/\s*단위\s*—.*$/s, "");
  const source = reviewTopic(match?.[1]?.split(/\s+[—–]\s+|\s*\(/)[0]);
  const topic = source || (key.startsWith("i") ? context?.image(key.slice(1)) : context?.text(key.slice(1)));
  const prefix = topic ? `‘${topic}’에 대해 ` : "";
  const reason = warning.reason.replace("자료에서 이 칸에 해당하는 수치를", "수치를 뒷받침할 자료를").replace("선택한 항목의 자료에서 이 내용을", "공식 자료에서 제안 내용을").replace("이 칸에 사용할 공식 이미지 근거를", "사용할 수 있는 공식 이미지를").replace("이 칸의 내용에 맞는 이미지를", "제안한 적용 상황에 맞는 이미지를");
  const explanation = internalLocation.test(reason) ? "제안 내용을 뒷받침할 자료를 확인하지 못했어요." : reason;
  const nextStep = action.replace("해당 항목의 공식 이미지나", "공식 이미지나");
  return [prefix + explanation, internalLocation.test(nextStep) ? "" : nextStep].filter(Boolean).join(" ");
}
export function pendingComposeImageSlots(x) {
  const metadata = x.composition?.img || x.agent?.img || {};
  return Object.entries(x.ov?.img || {}).filter(([key, value]) => value?.hidden && notSelectedImage(value) && (["image_generation_failed", "image_selection_failed"].includes(metadata[key]?.why) || x.composeRetry && !metadata[key]?.why)).map(([key]) => key);
}
export function layoutReviewDetails(x, plan, partId, context) {
  const missing = [], suggestions = [], omittedSlots = /* @__PURE__ */ new Set();
  if (x.composeFailure || contextPending(x) || briefRunning(x) || briefWaiting(x) || x.adaptation?.phase === "error" || ["empty", "error"].includes(x.status)) return { missing, suggestions, omittedSlots: [] };
  const agent = x.composition || x.agent || {};
  const evidence = agent.missingEvidence;
  const evidenceSlots = evidence && evidence.layout === x.f ? evidence.slots || {} : {};
  const texts = x.ov?.t || {}, images = x.ov?.img || {};
  const textSlots = new Set(list(agent.unfilled).map(String));
  const imageSlots = new Set(pendingComposeImageSlots(x));
  for (const [slot, value] of Object.entries(texts)) {
    const key = "t" + slot, text = textValue(value);
    if (hasPlaceholder(text) || value != null && !text && x.ev?.[key]?.by !== "user") omittedSlots.add(key);
  }
  for (const [slot, value] of Object.entries(images)) {
    if (value?.hidden && !value.hideFrame && notSelectedImage(value)) omittedSlots.add("i" + slot);
  }
  const reasons = new Set([...list(x.quality?.issues), ...list(x.adaptation?.missing)].filter((issue) => typeof issue === "string" && issue.trim()).map((issue) => issue.trim()));
  const findings = x.final?.remaining;
  for (const finding of list(findings)) {
    if (!finding) continue;
    const emptyText = finding.kind === "form" && finding.sub === "empty";
    const emptyImage = finding.sub === "image" && ["missing", "mismatch"].includes(finding.kind);
    if (emptyText) list(finding.cells).forEach((slot) => textSlots.add(String(slot)));
    if (emptyImage && finding.img != null) imageSlots.add(String(finding.img));
    if (!emptyText && !(emptyImage && notSelectedImage(images[finding.img])) && typeof finding.why === "string" && finding.why.trim()) {
      const cells = list(finding.cells);
      const subject = cells.length ? ` (칸 ${cells.slice(0, 3).join(", ")})` : finding.img != null ? ` (사진 ${finding.img})` : "";
      reasons.add(`최종 점검 · ${finding.why}${subject}`);
    }
  }
  for (const reason of reasons) {
    const text = reason.match(textOmission), image = reason.match(imageOmission);
    if (text && !Array.isArray(findings)) text[1].split(",").forEach((slot) => textSlots.add(slot.trim()));
    if (image && !Array.isArray(findings)) imageSlots.add(image[1]);
    if (text || image || generic.has(reason)) reasons.delete(reason);
  }
  for (const [key, warning] of Object.entries(evidenceSlots)) {
    if (!warning?.reason) continue;
    const valueMissing = key.startsWith("t") ? notFilled(texts[key.slice(1)]) : notSelectedImage(images[key.slice(1)]);
    reasons.delete(warning.reason);
    if (valueMissing) {
      omittedSlots.add(key);
      suggestions.push(evidenceReviewReason(key, warning, context));
    }
  }
  for (const slot of textSlots) {
    if (!evidenceSlots["t" + slot] && notFilled(texts[slot])) {
      omittedSlots.add("t" + slot);
      const topic = context?.text(slot);
      missing.push(topic ? `‘${topic}’ 내용이 빠져 있어요.` : "제안의 핵심 설명을 보완해 주세요.");
    }
  }
  for (const slot of imageSlots) {
    if (!evidenceSlots["i" + slot] && notSelectedImage(images[slot])) {
      omittedSlots.add("i" + slot);
      const topic = context?.image(slot);
      missing.push(topic ? `‘${topic}’의 적용 모습을 보여 줄 이미지가 빠져 있어요.` : "제안의 적용 모습을 보여 줄 이미지가 빠져 있어요.");
    }
  }
  suggestions.push(...[...reasons].map((reason) => readableReviewReason(reason, x, plan, partId, context)));
  const slots = [...omittedSlots].map((key) => ({ key, checkContent: x.ev?.[key]?.by === "user" || Object.hasOwn(key.startsWith("i") ? images : texts, key.slice(1)) }));
  return { missing: [...new Set(missing)], suggestions: [...new Set(suggestions)], omittedSlots: slots };
}
export function completedComposePartStatus(layouts) {
  if (layouts.some((x) => x.composeFailure)) return "partial";
  return layouts.some((x) => layoutReviewDetails(x).missing.length) ? "review" : "done";
}
