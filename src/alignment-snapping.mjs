export function nearestAlignment(candidates, threshold) {
  return candidates
    .filter(
      (candidate) =>
        Number.isFinite(candidate.delta) &&
        Math.abs(candidate.delta) <= threshold,
    )
    .sort(
      (a, b) =>
        (a.priority ?? 1) - (b.priority ?? 1) ||
        Math.abs(a.delta) - Math.abs(b.delta),
    )[0];
}
