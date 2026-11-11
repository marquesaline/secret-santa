export const DEFAULT_AVOID_LAST_DRAWS = 1;

const ID_RADIX = 36;
const DRAW_DATE_FORMAT = { month: "short", day: "numeric", year: "numeric" };
const DEFAULT_DATE_LOCALE = "en-US";

// History is always kept newest first.
export function getBlockedPairs({ history, avoidLastDraws = DEFAULT_AVOID_LAST_DRAWS }) {
  return history.slice(0, avoidLastDraws).reduce((blocked, entry) => mergePairs(blocked, entry.pairs), {});
}

function mergePairs(blocked, pairs) {
  Object.entries(pairs).forEach(([giver, receiver]) => {
    blocked[giver] = [...(blocked[giver] ?? []), receiver];
  });
  return blocked;
}

export function createDraw({ pairs, now = new Date() }) {
  const id = `draw-${now.getTime().toString(ID_RADIX)}-${Math.random().toString(ID_RADIX).slice(2)}`;
  return { id, createdAt: now.toISOString(), pairs };
}

// A draw is shown by the date it was made, e.g. "Nov 11, 2026" or "11 de nov. de 2026".
export function drawLabel(draw, locale = DEFAULT_DATE_LOCALE) {
  const date = new Date(draw.createdAt);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale, DRAW_DATE_FORMAT);
}

export function addDraw(history, draw) {
  return [draw, ...history];
}

export function replaceDraw(history, draw) {
  return history.map((entry) => (entry.id === draw.id ? draw : entry));
}

export function removeDraw(history, id) {
  return history.filter((entry) => entry.id !== id);
}

// Draws used to be stored once per year ({ year, pairs }); they become regular dated draws.
export function migrateLegacyDraw(entry) {
  if (!Number.isInteger(entry?.year)) return entry;
  const { year, ...rest } = entry;
  return { id: `draw-${year}`, createdAt: rest.createdAt ?? `${year}-12-01T12:00:00.000Z`, ...rest };
}
