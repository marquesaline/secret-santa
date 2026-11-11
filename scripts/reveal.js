import { drawLabel } from "./draw-history.js";
import { dateLocale, t } from "./i18n.js";
import { initPageLocale } from "./page-locale.js";
import { decodeReveal } from "./share-link.js";
import { getBrowserStorage } from "./storage.js";

const HASH_PREFIX_LENGTH = 1;
const byId = (id) => document.getElementById(id);
const payload = decodeReveal(window.location.hash.slice(HASH_PREFIX_LENGTH));

// Older links carry a preformatted `drawName` or a `year` instead of the ISO `drawDate`.
function describeDraw() {
  if (payload.drawDate) return drawLabel({ createdAt: payload.drawDate }, dateLocale());
  return payload.drawName ?? payload.year;
}

function renderReveal() {
  if (!payload) {
    byId("reveal-greeting").textContent = t("siteTitle");
    return;
  }
  byId("reveal-context").textContent = [payload.groupName, describeDraw()].filter(Boolean).join(" · ");
  byId("reveal-greeting").textContent = t("revealGreeting", { name: payload.giver });
  byId("reveal-receiver").textContent = payload.receiver;
  renderGiftValue();
}

function renderGiftValue() {
  const element = byId("reveal-gift-value");
  element.hidden = !payload.giftValue;
  if (payload.giftValue) element.textContent = t("revealGiftValue", { value: payload.giftValue });
}

function start() {
  byId("reveal-error").hidden = Boolean(payload);
  byId("reveal-hidden").hidden = !payload;
  byId("reveal-button").addEventListener("click", () => {
    byId("reveal-hidden").hidden = true;
    byId("reveal-shown").hidden = false;
    byId("reveal-result").focus();
  });
  renderReveal();
}

initPageLocale({ storage: getBrowserStorage(), onChange: renderReveal });
start();
