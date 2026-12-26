import { DEFAULT_AVOID_LAST_DRAWS } from "./draw-history.js";
import { normalizeName } from "./restriction-validator.js";

const ID_RADIX = 36;
export const DEFAULT_AVOID_SWAPS = true;

export function generateId() {
  return Date.now().toString(ID_RADIX) + Math.random().toString(ID_RADIX).slice(2);
}

export function createGroup(name) {
  return {
    id: generateId(),
    name: name.trim(),
    participants: [],
    restrictions: {},
    avoidLastDraws: DEFAULT_AVOID_LAST_DRAWS,
    avoidSwaps: DEFAULT_AVOID_SWAPS,
    giftValue: "",
    history: [],
  };
}

export function setGiftValue(group, giftValue) {
  return { ...group, giftValue: giftValue.trim() };
}

export function hasParticipant(group, name) {
  return group.participants.some((participant) => normalizeName(participant) === normalizeName(name));
}

export function addParticipant(group, name) {
  const trimmed = name.trim();
  if (!trimmed || hasParticipant(group, trimmed)) return group;
  return { ...group, participants: [...group.participants, trimmed] };
}

export function removeParticipant(group, name) {
  const restrictions = Object.fromEntries(
    Object.entries(group.restrictions)
      .filter(([giver]) => giver !== name)
      .map(([giver, receivers]) => [giver, receivers.filter((receiver) => receiver !== name)]),
  );
  return {
    ...group,
    participants: group.participants.filter((participant) => participant !== name),
    restrictions: dropEmptyEntries(restrictions),
  };
}

export function addRestriction(group, { giver, receiver, mutual = false }) {
  if (giver === receiver) return group;
  let restrictions = withRestriction(group.restrictions, giver, receiver);
  if (mutual) restrictions = withRestriction(restrictions, receiver, giver);
  return { ...group, restrictions };
}

function withRestriction(restrictions, giver, receiver) {
  const current = restrictions[giver] ?? [];
  if (current.includes(receiver)) return restrictions;
  return { ...restrictions, [giver]: [...current, receiver] };
}

export function removeRestriction(group, { giver, receiver }) {
  const restrictions = {
    ...group.restrictions,
    [giver]: (group.restrictions[giver] ?? []).filter((name) => name !== receiver),
  };
  return { ...group, restrictions: dropEmptyEntries(restrictions) };
}

export function hasRestriction(group, { giver, receiver }) {
  return (group.restrictions[giver] ?? []).includes(receiver);
}

export function toggleRestriction(group, { giver, receiver, mutual = false }) {
  if (!hasRestriction(group, { giver, receiver })) return addRestriction(group, { giver, receiver, mutual });
  const updated = removeRestriction(group, { giver, receiver });
  if (!mutual) return updated;
  return removeRestriction(updated, { giver: receiver, receiver: giver });
}

function dropEmptyEntries(restrictions) {
  return Object.fromEntries(Object.entries(restrictions).filter(([, receivers]) => receivers.length > 0));
}
