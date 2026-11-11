import { decodeReveal } from "./share-link.js";

const HASH_PREFIX_LENGTH = 1;

function showReveal(payload) {
  const context = [payload.groupName, payload.year].filter(Boolean).join(" · ");
  document.getElementById("reveal-context").textContent = context;
  document.getElementById("reveal-greeting").textContent = `Hi, ${payload.giver}! 🎄`;
  document.getElementById("reveal-receiver").textContent = payload.receiver;
  document.getElementById("reveal-hidden").hidden = false;
  document.getElementById("reveal-button").addEventListener("click", () => {
    document.getElementById("reveal-hidden").hidden = true;
    document.getElementById("reveal-shown").hidden = false;
    document.getElementById("reveal-result").focus();
  });
}

const payload = decodeReveal(window.location.hash.slice(HASH_PREFIX_LENGTH));
if (payload) {
  showReveal(payload);
} else {
  document.getElementById("reveal-error").hidden = false;
}
