import role from "./seller-role.json" with { type: "json" };
const sellerStatement = new RegExp(role.sellerStatement);
const declarativeEnding = new RegExp(role.declarativeEnding);
const question = new RegExp(role.question);
const customerVoice = role.customerVoice.map((pattern) => new RegExp(pattern, "i"));
const customerRequests = role.customerRequests.map((group) => group.map((pattern) => new RegExp(pattern, "i")));
const sentences = (text) => text.split(/(?<=[.!?。！？])\s+(?=\S)|(?<=[.!?。！？])(?=[가-힣])|[\r\n]+/);
const words = (text) => text.toLowerCase().replace(/[^a-z0-9가-힣]/g, "");
export function sellerReplies(items, customerText = "") {
  if (!Array.isArray(items) || !items.length) return [];
  const spoken = new Set(sentences(customerText).map(words).filter((line) => line.length >= 12));
  return items.filter((item) => {
    if (!Array.isArray(item?.segs) || question.test(item.title || item.why || "")) return false;
    const text = item.segs.map((part) => part?.t ?? (part?.ref ? "@" + part.ref : "")).join("").trim();
    const lines = sentences(text).filter(Boolean);
    return sellerStatement.test(lines[0]) && lines.every((line) => declarativeEnding.test(line)) && !lines.some((line) => question.test(line) || spoken.has(words(line)) || customerVoice.some((pattern) => pattern.test(line)) || customerRequests.some((group) => group.every((pattern) => pattern.test(line))));
  });
}
