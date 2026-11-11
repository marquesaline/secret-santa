import {
  addDraw,
  createDraw,
  drawLabel,
  getBlockedPairs,
  migrateLegacyDraw,
  removeDraw,
  replaceDraw,
} from "../scripts/draw-history.js";
import { test, assert, assertEqual } from "./test-runner.js";

const HISTORY = [
  { id: "c", createdAt: "2026-12-24T12:00:00.000Z", pairs: { Ana: "Pedro", Pedro: "Ana" } },
  { id: "b", createdAt: "2026-04-05T12:00:00.000Z", pairs: { Ana: "Maria", Pedro: "Lucas" } },
  { id: "a", createdAt: "2025-12-24T12:00:00.000Z", pairs: { Ana: "Lucas" } },
];

test("getBlockedPairs uses only the most recent draw by default", () => {
  assertEqual(getBlockedPairs({ history: HISTORY }), { Ana: ["Pedro"], Pedro: ["Ana"] });
});

test("getBlockedPairs combines several previous draws", () => {
  const blocked = getBlockedPairs({ history: HISTORY, avoidLastDraws: 2 });
  assertEqual(blocked, { Ana: ["Pedro", "Maria"], Pedro: ["Ana", "Lucas"] });
});

test("getBlockedPairs with no history blocks nothing", () => {
  assertEqual(getBlockedPairs({ history: [] }), {});
});

test("createDraw records when it was made and gives it a unique id", () => {
  const now = new Date(2026, 10, 11);
  const first = createDraw({ pairs: { Ana: "Pedro" }, now });
  const second = createDraw({ pairs: { Ana: "Pedro" }, now });
  assertEqual(first.createdAt, now.toISOString());
  assert(first.id !== second.id, "ids must differ");
});

test("drawLabel shows the date the draw was made", () => {
  assertEqual(drawLabel(createDraw({ pairs: {}, now: new Date(2026, 10, 11) })), "Nov 11, 2026");
});

test("drawLabel formats the date for the given locale", () => {
  const draw = createDraw({ pairs: {}, now: new Date(2026, 10, 11) });
  assertEqual(drawLabel(draw, "pt-BR"), "11 de nov. de 2026");
});

test("drawLabel is empty when the date is unreadable", () => {
  assertEqual(drawLabel({ createdAt: "not a date" }), "");
});

test("addDraw puts the new draw first", () => {
  const history = addDraw(HISTORY, { id: "d", createdAt: "2027-01-01T12:00:00.000Z", pairs: {} });
  assertEqual(history.map((entry) => entry.id), ["d", "c", "b", "a"]);
});

test("replaceDraw swaps only the draw with the same id", () => {
  const history = replaceDraw(HISTORY, { id: "b", createdAt: "2026-04-05T12:00:00.000Z", pairs: { Ana: "Rui" } });
  assertEqual(history[1].pairs, { Ana: "Rui" });
  assertEqual(history[0], HISTORY[0]);
});

test("removeDraw deletes the given draw", () => {
  assertEqual(removeDraw(HISTORY, "b").map((entry) => entry.id), ["c", "a"]);
});

test("migrateLegacyDraw turns a yearly entry into a dated draw", () => {
  const migrated = migrateLegacyDraw({ year: 2025, pairs: { Ana: "Pedro" }, createdAt: "2025-12-01T10:00:00.000Z" });
  assertEqual(migrated, { id: "draw-2025", createdAt: "2025-12-01T10:00:00.000Z", pairs: { Ana: "Pedro" } });
});

test("migrateLegacyDraw leaves new draws untouched", () => {
  assertEqual(migrateLegacyDraw(HISTORY[0]), HISTORY[0]);
});
