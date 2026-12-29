export function productSeriesName(product) {
  const name = product?.name || "";
  const model = product?.model || "";
  const withoutModel = model && name.endsWith(model) ? name.slice(0, -model.length).trim() : name;
  const category = product?.sc || product?.cat || "";
  const namedSeries = !category.includes("액세서리") && withoutModel.match(/^(?:갤럭시 (?:탭 )?S\d+|DVM S2)\b/i)?.[0];
  if (namedSeries) return namedSeries;
  if (/^HG\d{2,3}BU$/i.test(model)) return "호텔 TV HBU 시리즈";
  const withoutVariant = withoutModel.replace(/\s*\(\d+(?:\.\d+)?\s*cm\).*/i, "").replace(/\s+\([A-Z]{1,4}\d[A-Z\d-]*\)$/, "").replace(/\s*\(\s*(?:Wi-Fi|5G)\s*\)$|\s+(?:자급제|5G)$/, "").replace(/\s*\d+(?:\.\d+)?\s*(?:kg|L|형|인치|")$/i, "").trim();
  const seriesCode = model.split("-")[0].replace(/\d+/g, "").replace(/[^A-Za-z]/g, "");
  const series = (product?.kw || []).find((keyword) => keyword === seriesCode);
  return series && !withoutVariant.includes(series) ? withoutVariant + " " + series + " 시리즈" : withoutVariant || name;
}
export function indexProductSeries(products) {
  const key = (value) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const cards = /* @__PURE__ */ new Map();
  return new Map(products.map((product) => {
    const label = productSeriesName(product);
    const displaySeries = /사이니지|호텔\s*TV/.test(product.sc || product.cat) && /^(?:LH\d{2,3})?(Q[BHM])(?:\d{2,3})?([A-Z])|^(HG)\d{2,3}(BU)$/i.exec(product.model || "");
    const series = displaySeries ? displaySeries.slice(1).join("") : label;
    const category = label === "DVM S2" ? product.fam : product.sc || product.cat;
    const seriesKey = JSON.stringify([key(category || ""), key(series) || product.id]);
    if (product.gid && !cards.has(product.gid)) cards.set(product.gid, seriesKey);
    return [product.id, product.gid ? cards.get(product.gid) : seriesKey];
  }));
}
