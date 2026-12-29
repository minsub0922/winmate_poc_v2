// Shared display grouping for admin, library, search and picker. Physical layouts
// keep their own ids, slot numbers and AI fill policies (unlike content variants).
import DATA from './layout_count_groups.json' with { type: 'json' };
import { SHEET_LAYOUT_GROUPS } from "./sheet_layout_groups.js";
export const COUNT_GROUPS = DATA.groups;
const BY_F = new Map(COUNT_GROUPS.flatMap(g => g.members.map(([f]) => [f, g])));
const SHEET_BY_F = new Map(SHEET_LAYOUT_GROUPS.flatMap((g) => g.members.map(([f]) => [f, g])));
export const countGroupOf = f => BY_F.get(f) || null;
export const countVariantLabel = (l) => groupVariantLabel(l, BY_F.get(l.f));
export function groupVariantLabel(l, group = BY_F.get(l.f)) {
  const label = group?.members.find(([f]) => f === l.f)?.[1] || l.name;
  return group?.by === "industry" && l.variants?.length > 1 ? `${label} 외 ${l.variants.length - 1}개 업종` : label;
}
export const groupVariantKind = (l) => l.countGroup?.by === "industry" ? "업종별" : l.countGroup?.by === "content" ? "내용별" : "수량별";
export const ungroupCountLayouts = items => (items || []).flatMap(l => l.countVariants || [l]);

export function groupCountLayouts(items, { preferFirst = false, bucket = () => "", sheetLibrary = false } = {}) {
  const entries = [], groups = new Map();
  for (const l of ungroupCountLayouts(items)) {
    const g = !l.my && !l.searchId && (BY_F.get(l.f) || sheetLibrary && SHEET_BY_F.get(l.f));
    if (!g) {
      entries.push({ members: [l] });
      continue;
    }
    const key = g.id + ":" + bucket(l);
    if (!groups.has(key)) {
      const entry2 = { group: g, members: [] };
      groups.set(key, entry2);
      entries.push(entry2);
    }
    const entry = groups.get(key);
    if (!entry.members.some((x) => x.f === l.f)) entry.members.push(l);
  }
  return entries.map(({ group, members }) => {
    if (!group || members.length < 2) return members[0];
    const representative = preferFirst ? members[0] : members.find(l => l.f === group.preferred) || members[0];
    const order = new Map(group.members.map(([f], i) => [f, i]));
    return { ...representative, name: group.name, countGroup: group, countVariants: members.sort((a, b) => order.get(a.f) - order.get(b.f)),
      ...(members.some(l => Object.hasOwn(l, 'edited')) ? { edited: members.some(l => l.edited) } : {}) };
  });
}

export const filterCountLayouts = (items, predicate, options) => groupCountLayouts(ungroupCountLayouts(items).filter(predicate), options);

export function groupCountResults(rows, itemKey = 'item') {
  const layouts = groupCountLayouts(rows.map(row => row[itemKey]), { preferFirst: true });
  const byF = new Map(rows.map(row => [row[itemKey].f, row]));
  return layouts.map(l => ({ ...byF.get(l.f), [itemKey]: l }));
}
