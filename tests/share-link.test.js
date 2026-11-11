import { decodeReveal, encodeReveal } from "../scripts/share-link.js";
import { test, assert, assertEqual } from "./test-runner.js";

test("reveal payload round-trips, including accented names", () => {
  const payload = { giver: "João", receiver: "Conceição", groupName: "Família 🎄", drawDate: "2026-12-24T12:00:00.000Z" };
  assertEqual(decodeReveal(encodeReveal(payload)), payload);
});

test("encoded reveal does not expose names in plain text", () => {
  const encoded = encodeReveal({ giver: "Ana", receiver: "Pedro", groupName: "Family", drawDate: "2026-12-24T12:00:00.000Z" });
  assert(!encoded.includes("Pedro"));
  assert(/^[A-Za-z0-9_-]+$/.test(encoded), "must be URL safe");
});

test("decodeReveal returns null for garbage", () => {
  assertEqual(decodeReveal("not-a-valid-link!!"), null);
});

test("reveal payload carries the gift value only when it is set", () => {
  const base = { giver: "Ana", receiver: "Pedro", groupName: "Family", drawDate: "2026-12-24T12:00:00.000Z" };
  assertEqual(decodeReveal(encodeReveal({ ...base, giftValue: "R$ 50" })).giftValue, "R$ 50");
  assertEqual(decodeReveal(encodeReveal({ ...base, giftValue: "" })), base);
});
