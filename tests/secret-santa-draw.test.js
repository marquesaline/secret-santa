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

function hasSwap(pairs) {
  return Object.entries(pairs).some(([giver, receiver]) => pairs[receiver] === giver);
}

test("draw with avoidSwaps never pairs two people with each other", () => {
  for (let run = 0; run < REPEATED_RUNS; run += 1) {
    const result = drawSecretSanta({ participants: FAMILY, avoidSwaps: true, random: seededRandom(run + 1) });
    assert(result.ok, result.reason);
    assertValidDraw({ participants: FAMILY, pairs: result.pairs });
    assert(!hasSwap(result.pairs), `swap found in ${JSON.stringify(result.pairs)}`);
  }
});

test("draw with avoidSwaps still respects restrictions for two couples", () => {
  const restrictions = { A: ["B"], B: ["A"], C: ["D"], D: ["C"] };
  for (let run = 0; run < REPEATED_RUNS; run += 1) {
    const result = drawSecretSanta({ participants: ["A", "B", "C", "D"], restrictions, avoidSwaps: true, random: seededRandom(run + 1) });
    assert(result.ok, result.reason);
    assertValidDraw({ participants: ["A", "B", "C", "D"], pairs: result.pairs, forbidden: restrictions });
    assert(!hasSwap(result.pairs), `swap found in ${JSON.stringify(result.pairs)}`);
  }
});

test("draw allows swaps when avoidSwaps is off", () => {
  const restrictions = { A: ["C", "D"], B: ["C", "D"] };
  const result = drawSecretSanta({ participants: ["A", "B", "C", "D"], restrictions, random: seededRandom(5) });
  assertEqual(result.pairs.A, "B");
  assertEqual(result.pairs.B, "A");
});

test("draw reports when only swaps would work", () => {
  const restrictions = { A: ["C", "D"], B: ["C", "D"] };
  const result = drawSecretSanta({ participants: ["A", "B", "C", "D"], restrictions, avoidSwaps: true });
  assertEqual(result.reason, { key: "impossibleWithoutSwaps", params: {} });
});
