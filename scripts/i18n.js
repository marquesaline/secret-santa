import { MESSAGES } from "./messages.js";

export const LOCALE_STORAGE_KEY = "secret-santa:locale";
export const SUPPORTED_LOCALES = ["en", "pt"];

const DEFAULT_LOCALE = "en";
const DATE_LOCALES = { en: "en-US", pt: "pt-BR" };
const HTML_LANGS = { en: "en", pt: "pt-BR" };
const SINGULAR_COUNT = 1;
let currentLocale = DEFAULT_LOCALE;

// A saved choice wins; otherwise the first browser language we support, so pt-BR and pt-PT both get Portuguese.
export function detectLocale({ saved, languages = [] }) {
  if (SUPPORTED_LOCALES.includes(saved)) return saved;
  const bases = languages.map((language) => language.toLowerCase().split("-")[0]);
  return bases.find((base) => SUPPORTED_LOCALES.includes(base)) ?? DEFAULT_LOCALE;
}

export function setLocale(locale) {
  currentLocale = SUPPORTED_LOCALES.includes(locale) ? locale : DEFAULT_LOCALE;
}

export function getLocale() {
  return currentLocale;
}

export function dateLocale() {
  return DATE_LOCALES[currentLocale];
}

export function htmlLang() {
  return HTML_LANGS[currentLocale];
}

export function t(key, params = {}) {
  const template = MESSAGES[currentLocale][key] ?? MESSAGES[DEFAULT_LOCALE][key] ?? key;
  return template.replace(/\{(\w+)\}/g, (placeholder, name) => String(params[name] ?? placeholder));
}

export function tCount(key, count) {
  const form = count === SINGULAR_COUNT ? "one" : "other";
  return t(`${key}.${form}`, { count });
}
