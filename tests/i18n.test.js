import { detectLocale, setLocale, t, tCount } from "../scripts/i18n.js";
import { MESSAGES } from "../scripts/messages.js";
import { test, assertEqual } from "./test-runner.js";

test("detectLocale picks Portuguese for Brazilian and Portuguese browsers", () => {
  assertEqual(detectLocale({ languages: ["pt-BR", "en-US"] }), "pt");
  assertEqual(detectLocale({ languages: ["pt-PT"] }), "pt");
});

test("detectLocale uses the first supported browser language", () => {
  assertEqual(detectLocale({ languages: ["fr-FR", "en-US", "pt-BR"] }), "en");
});

test("detectLocale falls back to English", () => {
  assertEqual(detectLocale({ languages: ["ja-JP"] }), "en");
  assertEqual(detectLocale({}), "en");
});

test("detectLocale prefers a saved choice over the browser", () => {
  assertEqual(detectLocale({ saved: "en", languages: ["pt-BR"] }), "en");
  assertEqual(detectLocale({ saved: "xx", languages: ["pt-BR"] }), "pt");
});

test("t fills placeholders in the current language", () => {
  setLocale("pt");
  assertEqual(t("revealGreeting", { name: "Ana" }), "Oi, Ana! 🎄");
  setLocale("en");
  assertEqual(t("revealGreeting", { name: "Ana" }), "Hi, Ana! 🎄");
});

test("tCount picks singular and plural forms", () => {
  setLocale("pt");
  assertEqual(tCount("people", 1), "1 pessoa");
  assertEqual(tCount("people", 4), "4 pessoas");
  setLocale("en");
});

test("every English message has a Portuguese translation and vice versa", () => {
  const englishKeys = Object.keys(MESSAGES.en).sort();
  assertEqual(Object.keys(MESSAGES.pt).sort(), englishKeys);
});

test("translations use the same placeholders in both languages", () => {
  const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
  Object.keys(MESSAGES.en).forEach((key) => {
    assertEqual(placeholders(MESSAGES.pt[key]), placeholders(MESSAGES.en[key]), `placeholders differ in "${key}"`);
  });
});
