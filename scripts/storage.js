export const STORAGE_KEY = "secret-santa:data";
export const UNREADABLE_BACKUP_KEY = "secret-santa:unreadable-backup";
export const SCHEMA_VERSION = 1;

export function getBrowserStorage() {
  try {
    return window.localStorage;
  } catch (error) {
    console.warn("localStorage is unavailable; data will be lost when the page closes.", error);
    return createMemoryStorage();
  }
}

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

export function createEmptyData() {
  return { version: SCHEMA_VERSION, activeGroupId: null, groups: [] };
}

export function loadData(storage) {
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    return parseData(raw);
  } catch (error) {
    console.warn("Could not read saved data; starting with an empty workspace.", error);
    preserveUnreadableData(storage, raw);
    return createEmptyData();
  }
}

// Keeps a copy so a corrupted save is never silently overwritten by the next write.
function preserveUnreadableData(storage, raw) {
  if (!raw) return;
  try {
    storage.setItem(UNREADABLE_BACKUP_KEY, raw);
  } catch (error) {
    console.warn("Could not back up unreadable data.", error);
  }
}

export function saveData(storage, data) {
  try {
    storage.setItem(STORAGE_KEY, serializeData(data));
    return true;
  } catch (error) {
    console.warn("Could not save data to this browser.", error);
    return false;
  }
}

export function serializeData(data) {
  return JSON.stringify({ ...data, version: SCHEMA_VERSION }, null, 2);
}

export function parseData(text) {
  const data = JSON.parse(text);
  if (!isPlainObject(data) || !Array.isArray(data.groups)) {
    throw new Error("This file is not a Secret Santa backup.");
  }
  data.groups.forEach(assertValidGroup);
  const activeGroupId = data.groups.some((group) => group.id === data.activeGroupId) ? data.activeGroupId : null;
  return { version: SCHEMA_VERSION, activeGroupId, groups: data.groups };
}

function assertValidGroup(group) {
  const valid =
    isPlainObject(group) &&
    typeof group.id === "string" &&
    typeof group.name === "string" &&
    (group.giftValue === undefined || typeof group.giftValue === "string") &&
    isStringArray(group.participants) &&
    isPlainObject(group.restrictions) &&
    Object.values(group.restrictions).every(isStringArray) &&
    Number.isInteger(group.avoidLastYears) &&
    Array.isArray(group.history) &&
    group.history.every(isValidHistoryEntry);
  if (!valid) throw new Error(`Group "${group?.name ?? "unknown"}" has an invalid format.`);
}

function isValidHistoryEntry(entry) {
  return isPlainObject(entry) && Number.isInteger(entry.year) && isPlainObject(entry.pairs);
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
