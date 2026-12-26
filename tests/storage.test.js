import { createGroup } from "../scripts/group.js";
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  createEmptyData,
  loadData,
  parseData,
  saveData,
} from "../scripts/storage.js";
import { test, assert, assertEqual, assertThrows } from "./test-runner.js";

function memoryStorage(initial = {}) {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value;
    },
  };
}

function sampleData() {
  const group = { ...createGroup("Family"), participants: ["Ana", "Pedro", "Maria"] };
  group.history = [{ id: "d1", createdAt: "2026-11-11T12:00:00.000Z", pairs: { Ana: "Pedro", Pedro: "Maria", Maria: "Ana" } }];
  return { ...createEmptyData(), activeGroupId: group.id, groups: [group] };
}

test("saveData and loadData round-trip", () => {
  const storage = memoryStorage();
  const data = sampleData();
  assert(saveData(storage, data));
  assertEqual(loadData(storage), data);
});

test("loadData returns empty data when nothing is stored", () => {
  assertEqual(loadData(memoryStorage()), createEmptyData());
});

test("loadData keeps a backup of unreadable data", () => {
  const storage = memoryStorage({ [STORAGE_KEY]: "{not json" });
  assertEqual(loadData(storage), createEmptyData());
  assertEqual(storage.values[UNREADABLE_BACKUP_KEY], "{not json");
});

test("saveData returns false when the browser refuses to store", () => {
  const storage = { setItem: () => { throw new Error("quota"); } };
  assert(!saveData(storage, sampleData()));
});

test("parseData rejects files with the wrong shape", () => {
  assertThrows(() => parseData(JSON.stringify({ hello: "world" })));
  assertThrows(() => parseData(JSON.stringify({ groups: [{ name: "Broken" }] })));
  const badGiftValue = { ...sampleData().groups[0], giftValue: 50 };
  assertThrows(() => parseData(JSON.stringify({ groups: [badGiftValue] })));
});

test("parseData migrates version 1 backups that counted repeats per year", () => {
  const { avoidLastDraws, ...legacyGroup } = sampleData().groups[0];
  legacyGroup.avoidLastYears = 2;
  legacyGroup.history = [{ year: 2025, createdAt: "x", pairs: { Ana: "Pedro" } }];
  const [group] = parseData(JSON.stringify({ version: 1, groups: [legacyGroup] })).groups;
  assertEqual(group.avoidLastDraws, 2);
  assertEqual(group.history, [{ id: "draw-2025", createdAt: "x", pairs: { Ana: "Pedro" } }]);
});

test("parseData opens the home screen when the active group id is unknown", () => {
  const data = { ...sampleData(), activeGroupId: "missing" };
  assertEqual(parseData(JSON.stringify(data)).activeGroupId, null);
});

test("parseData turns on avoidSwaps for groups saved before the setting existed", () => {
  const { avoidSwaps, ...olderGroup } = sampleData().groups[0];
  const [group] = parseData(JSON.stringify({ ...sampleData(), groups: [olderGroup] })).groups;
  assertEqual(group.avoidSwaps, true);
});

test("parseData keeps avoidSwaps turned off when saved that way", () => {
  const data = sampleData();
  data.groups[0].avoidSwaps = false;
  assertEqual(parseData(JSON.stringify(data)).groups[0].avoidSwaps, false);
});

test("parseData rejects a non-boolean avoidSwaps", () => {
  const data = sampleData();
  data.groups[0].avoidSwaps = "yes";
  assertThrows(() => parseData(JSON.stringify(data)));
});
