const HEX_RADIX = 16;
const BYTE_HEX_LENGTH = 2;
const REVEAL_PAGE = "reveal.html";

// Base64 only hides the name from a casual glance at the URL; it is not encryption.
// The draw date travels as ISO so each participant sees it formatted in their own language.
export function encodeReveal({ giver, receiver, groupName, drawDate, giftValue }) {
  const json = JSON.stringify({ giver, receiver, groupName, drawDate, ...(giftValue ? { giftValue } : {}) });
  return toBase64Url(json);
}

export function decodeReveal(encoded) {
  try {
    const payload = JSON.parse(fromBase64Url(encoded));
    if (typeof payload.giver !== "string" || typeof payload.receiver !== "string") return null;
    return payload;
  } catch (error) {
    console.warn("Invalid reveal link.", error);
    return null;
  }
}

export function buildRevealUrl(pageUrl, payload) {
  const url = new URL(REVEAL_PAGE, pageUrl);
  url.hash = encodeReveal(payload);
  return url.toString();
}

function toBase64Url(text) {
  const binary = encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, HEX_RADIX)),
  );
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded) {
  const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
  const percentEncoded = Array.from(
    binary,
    (char) => `%${char.charCodeAt(0).toString(HEX_RADIX).padStart(BYTE_HEX_LENGTH, "0")}`,
  ).join("");
  return decodeURIComponent(percentEncoded);
}
