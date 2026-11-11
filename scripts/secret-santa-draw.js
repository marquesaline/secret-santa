import {
  buildAllowedRecipients,
  findGiversWithoutOptions,
  findUnreachableReceivers,
} from "./restriction-validator.js";

// Guards the browser from freezing on huge, heavily constrained groups.
export const MAX_SEARCH_STEPS = 500_000;

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function drawSecretSanta({ participants, restrictions = {}, blockedPairs = {}, random = Math.random }) {
  const allowedRecipients = buildAllowedRecipients({ participants, restrictions, blockedPairs });
  const blocker = describeObviousBlocker(allowedRecipients);
  if (blocker) return { ok: false, reason: blocker };
  const state = createSearchState({ participants, allowedRecipients, random });
  const found = assign(state, 0);
  if (state.steps > MAX_SEARCH_STEPS) {
    return { ok: false, reason: { key: "tooComplex", params: {} } };
  }
  if (!found) return { ok: false, reason: { key: "impossible", params: {} } };
  const pairs = Object.fromEntries(participants.map((giver) => [giver, state.pairs[giver]]));
  return { ok: true, pairs };
}

function describeObviousBlocker(allowedRecipients) {
  const stuckGivers = findGiversWithoutOptions(allowedRecipients);
  if (stuckGivers.length > 0) return { key: "noOneLeft", params: { names: stuckGivers.join(", ") } };
  const unreachable = findUnreachableReceivers(allowedRecipients);
  if (unreachable.length > 0) return { key: "noOneCanGet", params: { names: unreachable.join(", ") } };
  return null;
}

function createSearchState({ participants, allowedRecipients, random }) {
  const givers = shuffle(participants, random).sort(
    (a, b) => allowedRecipients[a].length - allowedRecipients[b].length,
  );
  return { givers, allowedRecipients, random, taken: new Set(), pairs: {}, steps: 0 };
}

function assign(state, index) {
  if (index === state.givers.length) return true;
  const giver = state.givers[index];
  for (const receiver of shuffle(state.allowedRecipients[giver], state.random)) {
    state.steps += 1;
    if (state.steps > MAX_SEARCH_STEPS) return false;
    if (state.taken.has(receiver)) continue;
    state.taken.add(receiver);
    state.pairs[giver] = receiver;
    if (assign(state, index + 1)) return true;
    state.taken.delete(receiver);
    delete state.pairs[giver];
  }
  return false;
}
