import { marked } from "marked";
function cellsOf(value) {
  const cells = [];
  let cell = "", ticks = 0;
  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    if (char === "\\" && i + 1 < value.length) {
      cell += char + value[++i];
      continue;
    }
    if (char === "`") {
      let end = i;
      while (value[end] === "`") end++;
      const count = end - i;
      ticks = ticks === count ? 0 : ticks || count;
      cell += value.slice(i, end);
      i = end - 1;
      continue;
    }
    if (char === "|" && !ticks) {
      cells.push(cell.trim());
      cell = "";
    } else cell += char;
  }
  cells.push(cell.trim());
  if (value.trimStart().startsWith("|")) cells.shift();
  if (value.trimEnd().endsWith("|")) cells.pop();
  return cells;
}
const separator = (line) => /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
const candidate = (block) => !/^\s*(?:#{1,6}\s|<)/.test(block) && (cellsOf(block).length > 1 || /^\s*\|[\s\S]*\|\s*$/.test(block));
function rowsOf(block) {
  const lines = block.split("\n");
  if (lines.length > 1 && lines.every((line) => cellsOf(line).length > 1)) return lines.map(cellsOf);
  const rows = [];
  let row = "";
  for (const line of lines) {
    if (row && cellsOf(line).length > 1 && (row.trimEnd().endsWith("|") || line.trimStart().startsWith("|"))) {
      rows.push(cellsOf(row));
      row = "";
    }
    row += (row ? "\n" : "") + line.trim();
  }
  if (row) rows.push(cellsOf(row));
  return rows;
}
function repairText(text) {
  const blocks = text.split(/\n(?:[ \t]*\n)+/), out = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!candidate(block) || block.split("\n").some(separator)) {
      out.push(block);
      continue;
    }
    const group = [block];
    while (i + 1 < blocks.length && candidate(blocks[i + 1]) && !blocks[i + 1].split("\n").some(separator)) group.push(blocks[++i]);
    const rows = group.flatMap(rowsOf).filter((row) => row.some((cell) => cell.trim()));
    if (!rows.length) continue;
    if (rows.length < 2 && !block.trimEnd().endsWith("|")) {
      out.push(block);
      continue;
    }
    const columns = Math.max(...rows.map((row) => row.length));
    const html = rows.map((row) => "<tr>" + row.map((cell, index) => {
      const span = index === row.length - 1 ? columns - row.length + 1 : 1;
      const content = marked.parseInline(cell, { gfm: true, breaks: true, async: false }).replace(/\n/g, "<br>");
      return `<td${span > 1 ? ` colspan="${span}"` : ""}>${content}</td>`;
    }).join("") + "</tr>").join("");
    out.push("<table><tbody>" + html + "</tbody></table>");
  }
  return out.join("\n\n");
}
export function normalizeRequirementTables(value) {
  const source = String(value || "").replace(/\r\n?/g, "\n");
  const protectedBlock = /(^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\2[ \t]*(?=\n|$)|<table\b[\s\S]*?<\/table>)/gim;
  let out = "", start = 0;
  for (const match of source.matchAll(protectedBlock)) {
    out += repairText(source.slice(start, match.index)) + match[0];
    start = match.index + match[0].length;
  }
  return out + repairText(source.slice(start));
}
