/** 글 칸이 놓인 카드의 아래 끝까지 남은 높이 — 최소 높이만 정한 칸은 그만큼 늘어나도 된다. 카드가 없으면 null */
function roomBelow(root, el) {
  const base = root.getBoundingClientRect(), scale = base.width / 1280 || 1, at = el.getBoundingClientRect();
  let card = null;
  for (const node of root.querySelectorAll("div")) {
    if (node === el || node.contains(el) || el.contains(node) || node.hasAttribute("data-tb") || !/background/.test(node.getAttribute("style") || "")) continue;
    const box = node.getBoundingClientRect();
    if (box.left <= at.left + 1 && box.right >= at.right - 1 && box.top <= at.top + 1 && box.bottom > at.top && box.width < base.width * .98 && (!card || box.width * box.height < card.width * card.height)) card = box;
  }
  return card && (card.bottom - at.top) / scale - 8;
}
/** 고객 값이 들어가 칸을 넘치는 글만 줄인다. 눈에 보이지 않는 1~2px 차이로는 줄이지 않고, 낱말 가운데에서 끊지 않는다(사용자 지시 2026-11-17: 글 깨짐 금지) */
export function fitSlideText(root, ov) {
  if (!root?.isConnected || !ov?.t) return;
  const spec = root.hasAttribute("data-product-spec");
  const boxes = [];
  for (const el of root.querySelectorAll("[data-tb]")) {
    const value = ov.t[el.dataset.tb];
    if (!value || typeof value !== "string" || el.childElementCount || el.hasAttribute("data-img") || el.style.position !== "absolute" || !el.style.width.endsWith("px") || !el.clientWidth) continue;
    const size = parseFloat(el.style.fontSize);
    if (!size) continue;
    const h = [el.style.height, el.style.minHeight].find((s) => s.endsWith("px"));
    const fixed = el.style.height.endsWith("px");
    const height = !h ? Infinity : fixed ? parseFloat(h) : Math.max(parseFloat(h), roomBelow(root, el) ?? 0);
    const single = el.style.whiteSpace === "nowrap";
    if (!h && !single) continue;
    boxes.push({ el, size, height, single });
  }
  const slack = (el) => Math.max(2, parseFloat(el.style.fontSize) * .35);
  const over = ({ el, height }) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > height + slack(el);
  let pending = boxes.filter(over);
  for (let step = 0; pending.length && step < 8; step++) {
    const changes = pending.map(({ el, size, height, single }) => {
      const ratio = Math.min(el.clientWidth / el.scrollWidth, Math.sqrt(height / el.scrollHeight));
      const current = parseFloat(el.style.fontSize);
      const next = Math.max(Math.min(size, 10), Math.floor(current * Math.min(0.98, ratio) * 2) / 2);
      return () => {
        el.style.fontSize = next + "px";
        if (!single && step === 0) {
          el.style.lineHeight = "1.25";
          el.style.wordBreak = "keep-all";
          el.style.overflowWrap = "break-word";
        }
      };
    });
    changes.forEach((apply) => apply());
    pending = pending.filter(over);
  }
  // 나란한 카드의 같은 칸은 같은 크기로 — 하나를 줄였으면 옆 칸도 맞춘다
  const rows = new Map();
  for (const { el, size } of boxes) {
    const key = [el.style.top, el.style.width, size].join("|");
    rows.set(key, [...rows.get(key) || [], el]);
  }
  for (const row of rows.values()) {
    const least = row.reduce((a, b) => parseFloat(b.style.fontSize) < parseFloat(a.style.fontSize) ? b : a);
    for (const el of row) if (el.style.fontSize !== least.style.fontSize) Object.assign(el.style, { fontSize: least.style.fontSize, lineHeight: least.style.lineHeight });
  }
  if (spec) for (const { el, single } of pending) {
    if (!single) continue;
    const original = el.textContent;
    const items = original.split(/,\s+(?=[^\d])/);
    const index = Number(el.dataset.tb);
    const label = index >= 4 && index % 2 === 0 && (original.match(/^(.+?)\s+\([^()]+\s\/\s[^()]+\)$/)?.[1] || original.match(/^(.+?[가-힣])\s+\([a-zA-Z -]+\)$/)?.[1]);
    if (items.length < 2 && !label) continue;
    el.dataset.fullSpec = el.title = original;
    if (label) {
      el.textContent = label;
      continue;
    }
    for (let n = items.length - 1; n > 0; n--) {
      el.textContent = items.slice(0, n).join(", ") + " 외 " + (items.length - n) + "개";
      if (el.scrollWidth <= el.clientWidth) break;
    }
    if (el.scrollWidth > el.clientWidth) {
      const shortest = items.reduce((a, b) => a.length <= b.length ? a : b);
      el.textContent = shortest + " 외 " + (items.length - 1) + "개";
      if (el.scrollWidth > el.clientWidth) el.textContent = items.length + "개 항목";
    }
  }
}
