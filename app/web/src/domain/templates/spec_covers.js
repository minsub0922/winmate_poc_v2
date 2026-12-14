import labels from './spec_cover_labels.json' with { type: 'json' };

export function specCoverSet(group) {
  return (labels[group] || []).map((name, i) => ({
    name, src: `/assets/spec-covers/${group.toLowerCase()}-${i + 1}.webp`,
  }));
}

// 같은 구성과 세부 업종으로 덱을 다시 열면 같은 간지를 쓴다.
export function specCoverFor(vertical, templateId) {
  const covers = specCoverSet(vertical.g);
  if (!covers.length) return null;
  const key = `${vertical.id}/${templateId}`;
  const index = Array.from(key).reduce((sum, ch) => sum + ch.codePointAt(0), 0) % covers.length;
  return covers[index].src;
}
