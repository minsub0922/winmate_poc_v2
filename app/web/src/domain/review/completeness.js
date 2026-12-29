export function isReviewExcluded(result) {
  return result?.na === true || result?.score === 0;
}
export function missingReviewScores(criteria, scores = {}) {
  return criteria.filter((c) => {
    const score = scores?.[c.id]?.score;
    return !Number.isFinite(score) || score < 0 || score > 100;
  }).map((c) => c.id);
}
