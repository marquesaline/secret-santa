import { decodeReveal } from "./share-link.js";

const HASH_PREFIX_LENGTH = 1;

function showReveal(payload) {
  // Links sent before draws were named carry `year` instead of `drawName`.
  const context = [payload.groupName, payload.drawName ?? payload.year].filter(Boolean).join(" · ");
  document.getElementById("reveal-context").textContent = context;
  document.getElementById("reveal-greeting").textContent = `Hi, ${payload.giver}! 🎄`;
  document.getElementById("reveal-receiver").textContent = payload.receiver;
  showGiftValue(payload.giftValue);
  document.getElementById("reveal-hidden").hidden = false;
  document.getElementById("reveal-button").addEventListener("click", () => {
    document.getElementById("reveal-hidden").hidden = true;
    document.getElementById("reveal-shown").hidden = false;
    document.getElementById("reveal-result").focus();
  });
}

function showGiftValue(giftValue) {
  if (!giftValue) return;
  const element = document.getElementById("reveal-gift-value");
  element.textContent = `Minimum gift value: ${giftValue}`;
  element.hidden = false;
}

const payload = decodeReveal(window.location.hash.slice(HASH_PREFIX_LENGTH));
if (payload) {
  showReveal(payload);
} else {
  document.getElementById("reveal-error").hidden = false;
}
