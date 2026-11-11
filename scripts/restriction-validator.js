export const MINIMUM_PARTICIPANTS = 3;

export function normalizeName(name) {
  return name.trim().toLocaleLowerCase();
}

export function validateParticipants(participants) {
  const errors = [];
  if (participants.length < MINIMUM_PARTICIPANTS) {
    errors.push({ key: "tooFewPeople", params: { count: MINIMUM_PARTICIPANTS } });
  }
  const duplicates = findDuplicateNames(participants);
  if (duplicates.length > 0) {
    errors.push({ key: "duplicateNames", params: { names: duplicates.join(", ") } });
  }
  return errors;
}

function findDuplicateNames(names) {
  const seen = new Set();
  const duplicates = new Set();
  names.forEach((name) => {
    const key = normalizeName(name);
    if (seen.has(key)) duplicates.add(name);
    seen.add(key);
  });
  return [...duplicates];
}

export function buildAllowedRecipients({ participants, restrictions = {}, blockedPairs = {} }) {
  const rules = { restrictions, blockedPairs };
  return Object.fromEntries(
    participants.map((giver) => [
      giver,
      participants.filter((receiver) => isAllowed({ giver, receiver, rules })),
    ]),
  );
}

function isAllowed({ giver, receiver, rules }) {
  if (giver === receiver) return false;
  if ((rules.restrictions[giver] ?? []).includes(receiver)) return false;
  return !(rules.blockedPairs[giver] ?? []).includes(receiver);
}

export function findGiversWithoutOptions(allowedRecipients) {
  return Object.keys(allowedRecipients).filter((giver) => allowedRecipients[giver].length === 0);
}

export function findUnreachableReceivers(allowedRecipients) {
  const reachable = new Set(Object.values(allowedRecipients).flat());
  return Object.keys(allowedRecipients).filter((receiver) => !reachable.has(receiver));
}
