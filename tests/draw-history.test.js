import { getBlockedPairs, removeDraw, upsertDraw } from "../scripts/draw-history.js";
import { test, assertEqual } from "./test-runner.js";

const HISTORY = [
  { year: 2025, pairs: { Ana: "Pedro", Pedro: "Ana" } },
  { year: 2024, pairs: { Ana: "Maria", Pedro: "Lucas" } },
  { year: 2023, pairs: { Ana: "Lucas" } },
];

test("getBlockedPairs uses only the most recent year by default", () => {
  assertEqual(getBlockedPairs({ history: HISTORY, year: 2026 }), { Ana: ["Pedro"], Pedro: ["Ana"] });
});

test("getBlockedPairs combines several previous years", () => {
  const blocked = getBlockedPairs({ history: HISTORY, year: 2026, avoidLastYears: 2 });
  assertEqual(blocked, { Ana: ["Pedro", "Maria"], Pedro: ["Ana", "Lucas"] });
});

test("getBlockedPairs ignores the year being redrawn and later years", () => {
  assertEqual(getBlockedPairs({ history: HISTORY, year: 2024 }), { Ana: ["Lucas"] });
});

test("getBlockedPairs with zero years blocks nothing", () => {
  assertEqual(getBlockedPairs({ history: HISTORY, year: 2026, avoidLastYears: 0 }), {});
});

test("upsertDraw replaces an existing year and keeps newest first", () => {
  const history = upsertDraw(HISTORY, { year: 2024, pairs: { Ana: "Rui" }, createdAt: "x" });
  assertEqual(history.map((entry) => entry.year), [2025, 2024, 2023]);
  assertEqual(history[1].pairs, { Ana: "Rui" });
});

test("removeDraw deletes the given year", () => {
  assertEqual(removeDraw(HISTORY, 2024).map((entry) => entry.year), [2025, 2023]);
});
