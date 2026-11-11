export const DEFAULT_AVOID_LAST_YEARS = 1;

export function getBlockedPairs({ history, year, avoidLastYears = DEFAULT_AVOID_LAST_YEARS }) {
  return history
    .filter((entry) => entry.year < year)
    .sort((a, b) => b.year - a.year)
    .slice(0, avoidLastYears)
    .reduce((blocked, entry) => mergePairs(blocked, entry.pairs), {});
}

function mergePairs(blocked, pairs) {
  Object.entries(pairs).forEach(([giver, receiver]) => {
    blocked[giver] = [...(blocked[giver] ?? []), receiver];
  });
  return blocked;
}

export function findDraw(history, year) {
  return history.find((entry) => entry.year === year);
}

export function upsertDraw(history, { year, pairs, createdAt = new Date().toISOString() }) {
  const others = history.filter((entry) => entry.year !== year);
  return [...others, { year, pairs, createdAt }].sort((a, b) => b.year - a.year);
}

export function removeDraw(history, year) {
  return history.filter((entry) => entry.year !== year);
}
