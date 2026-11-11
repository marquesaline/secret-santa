import { drawSecretSanta, shuffle } from "../scripts/secret-santa-draw.js";
import { test, assert, assertEqual } from "./test-runner.js";

const FAMILY = ["Ana", "Pedro", "Maria", "Lucas", "Joana", "Rui"];
const REPEATED_RUNS = 200;

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function assertValidDraw({ participants, pairs, forbidden = {} }) {
  assertEqual(Object.keys(pairs).sort(), [...participants].sort(), "every participant gives");
  assertEqual(Object.values(pairs).sort(), [...participants].sort(), "every participant receives once");
  Object.entries(pairs).forEach(([giver, receiver]) => {
    assert(giver !== receiver, `${giver} drew themselves`);
    assert(!(forbidden[giver] ?? []).includes(receiver), `${giver} drew forbidden ${receiver}`);
  });
}

test("shuffle keeps every item exactly once", () => {
  assertEqual(shuffle([1, 2, 3, 4, 5], seededRandom(7)).sort(), [1, 2, 3, 4, 5]);
});

test("shuffle does not mutate the input", () => {
  const items = [1, 2, 3];
  shuffle(items, seededRandom(3));
  assertEqual(items, [1, 2, 3]);
});

test("draw gives everyone one valid match and respects restrictions and blocked pairs", () => {
  const restrictions = { Ana: ["Pedro"], Pedro: ["Ana"], Maria: ["Lucas"], Lucas: ["Maria"] };
  const blockedPairs = { Joana: ["Rui"], Rui: ["Ana"] };
  const forbidden = { ...restrictions, ...blockedPairs };
  for (let run = 0; run < REPEATED_RUNS; run += 1) {
    const result = drawSecretSanta({ participants: FAMILY, restrictions, blockedPairs, random: seededRandom(run + 1) });
    assert(result.ok, result.reason);
    assertValidDraw({ participants: FAMILY, pairs: result.pairs, forbidden });
  }
});

test("draw finds the only valid combination when constraints are tight", () => {
  const participants = ["A", "B", "C"];
  const restrictions = { A: ["C"], B: ["A"], C: ["B"] };
  const result = drawSecretSanta({ participants, restrictions, random: seededRandom(42) });
  assertEqual(result.pairs, { A: "B", B: "C", C: "A" });
});

test("draw reports when a giver has no options", () => {
  const restrictions = { A: ["B", "C"] };
  const result = drawSecretSanta({ participants: ["A", "B", "C"], restrictions });
  assertEqual(result.reason, { key: "noOneLeft", params: { names: "A" } });
});

test("draw reports when nobody can draw a receiver", () => {
  const restrictions = { A: ["C"], B: ["C"] };
  const result = drawSecretSanta({ participants: ["A", "B", "C"], restrictions });
  assertEqual(result.reason, { key: "noOneCanGet", params: { names: "C" } });
});

test("draw reports impossible combinations that need backtracking to detect", () => {
  const restrictions = { A: ["B", "C"], B: ["A", "C"], C: ["A", "B"] };
  const result = drawSecretSanta({ participants: ["A", "B", "C", "D", "E"], restrictions });
  assertEqual(result.reason.key, "impossible", "A, B and C all compete for only D and E");
});
