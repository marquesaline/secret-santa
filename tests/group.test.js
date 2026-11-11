import {
  addParticipant,
  addRestriction,
  createGroup,
  removeParticipant,
  removeRestriction,
  setGiftValue,
  toggleRestriction,
} from "../scripts/group.js";
import { test, assertEqual } from "./test-runner.js";

function familyGroup() {
  return ["Ana", "Pedro", "Maria"].reduce(addParticipant, createGroup("Family"));
}

test("addParticipant trims names and ignores duplicates", () => {
  const group = addParticipant(addParticipant(familyGroup(), "  Lucas "), "lucas");
  assertEqual(group.participants, ["Ana", "Pedro", "Maria", "Lucas"]);
});

test("addRestriction with mutual adds both directions once", () => {
  let group = addRestriction(familyGroup(), { giver: "Ana", receiver: "Pedro", mutual: true });
  group = addRestriction(group, { giver: "Ana", receiver: "Pedro" });
  assertEqual(group.restrictions, { Ana: ["Pedro"], Pedro: ["Ana"] });
});

test("addRestriction ignores self restrictions", () => {
  assertEqual(addRestriction(familyGroup(), { giver: "Ana", receiver: "Ana" }).restrictions, {});
});

test("removeRestriction removes a single direction", () => {
  let group = addRestriction(familyGroup(), { giver: "Ana", receiver: "Pedro", mutual: true });
  group = removeRestriction(group, { giver: "Ana", receiver: "Pedro" });
  assertEqual(group.restrictions, { Pedro: ["Ana"] });
});

test("toggleRestriction adds a missing rule and removes an existing one", () => {
  let group = toggleRestriction(familyGroup(), { giver: "Ana", receiver: "Pedro" });
  assertEqual(group.restrictions, { Ana: ["Pedro"] });
  group = toggleRestriction(group, { giver: "Ana", receiver: "Pedro" });
  assertEqual(group.restrictions, {});
});

test("toggleRestriction with mutual adds and removes both directions", () => {
  let group = toggleRestriction(familyGroup(), { giver: "Ana", receiver: "Pedro", mutual: true });
  assertEqual(group.restrictions, { Ana: ["Pedro"], Pedro: ["Ana"] });
  group = toggleRestriction(group, { giver: "Pedro", receiver: "Ana", mutual: true });
  assertEqual(group.restrictions, {});
});

test("removeParticipant also removes their restrictions", () => {
  let group = addRestriction(familyGroup(), { giver: "Ana", receiver: "Pedro", mutual: true });
  group = addRestriction(group, { giver: "Maria", receiver: "Ana" });
  group = removeParticipant(group, "Pedro");
  assertEqual(group.participants, ["Ana", "Maria"]);
  assertEqual(group.restrictions, { Maria: ["Ana"] });
});

test("setGiftValue trims the value", () => {
  assertEqual(setGiftValue(familyGroup(), "  R$ 50 ").giftValue, "R$ 50");
});
