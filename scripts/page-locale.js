import { LOCALE_STORAGE_KEY, detectLocale, getLocale, htmlLang, setLocale, t } from "./i18n.js";

export function translatePage() {
  document.documentElement.lang = htmlLang();
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  });
  document.querySelectorAll("[data-locale]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.locale === getLocale()));
  });
}

export function initPageLocale({ storage, onChange = () => {} }) {
  const languages = navigator.languages ?? [navigator.language];
  setLocale(detectLocale({ saved: storage.getItem(LOCALE_STORAGE_KEY), languages: [...languages] }));
  translatePage();
  document.querySelectorAll("[data-locale]").forEach((button) => {
    button.addEventListener("click", () => {
      setLocale(button.dataset.locale);
      saveLocale(storage);
      translatePage();
      onChange();
    });
  });
}

function saveLocale(storage) {
  try {
    storage.setItem(LOCALE_STORAGE_KEY, getLocale());
  } catch (error) {
    console.warn("Could not remember the language choice.", error);
  }
}
