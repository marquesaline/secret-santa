import { buildAllowedRecipients, validateParticipants } from "../scripts/restriction-validator.js";
import { test, assert, assertEqual } from "./test-runner.js";

test("validateParticipants requires a minimum number of people", () => {
  assertEqual(validateParticipants(["Ana", "Pedro"]).length, 1);
  assertEqual(validateParticipants(["Ana", "Pedro", "Maria"]), []);
});

test("validateParticipants flags duplicates ignoring case and spaces", () => {
  const errors = validateParticipants(["Ana", "Pedro", " ana "]);
  assertEqual(errors, [{ key: "duplicateNames", params: { names: " ana " } }]);
});

test("buildAllowedRecipients excludes self, restrictions and blocked pairs", () => {
  const allowed = buildAllowedRecipients({
    participants: ["Ana", "Pedro", "Maria", "Lucas"],
    restrictions: { Ana: ["Pedro"] },
    blockedPairs: { Ana: ["Maria"] },
  });
  assertEqual(allowed.Ana, ["Lucas"]);
  assertEqual(allowed.Pedro, ["Ana", "Maria", "Lucas"]);
});
