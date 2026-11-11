import { addDraw, createDraw, drawLabel, getBlockedPairs, removeDraw, replaceDraw } from "./draw-history.js";
import {
  addParticipant,
  createGroup,
  setGiftValue,
  hasParticipant,
  removeParticipant,
  hasRestriction,
  toggleRestriction,
} from "./group.js";
import { validateParticipants } from "./restriction-validator.js";
import { drawSecretSanta } from "./secret-santa-draw.js";
import { buildRevealUrl } from "./share-link.js";
import { getBrowserStorage, loadData, parseData, saveData, serializeData } from "./storage.js";
import { groupItem, historyItem, participantItem, restrictionPanel, resultItem } from "./views.js";

const FEEDBACK_MS = 1500;
const EXPORT_FILE_PREFIX = "secret-santa-backup";
const storage = getBrowserStorage();
const byId = (id) => document.getElementById(id);
// Always open on the home screen; the user picks a group from there.
let data = { ...loadData(storage), activeGroupId: null };

function activeGroup() {
  return data.groups.find((group) => group.id === data.activeGroupId) ?? null;
}

function persist() {
  if (saveData(storage, data)) return;
  showNotice("Could not save to this browser. Download a backup so you don't lose your data.");
}

function announce(message) {
  byId("announcer").textContent = message;
}

function showNotice(message) {
  byId("notice").textContent = message;
  byId("notice").hidden = !message;
}

function commit({ data: nextData = data, message = "" } = {}) {
  data = nextData;
  setDrawMessage(message);
  persist();
  render();
}

function updateActiveGroup(transform, options = {}) {
  const groups = data.groups.map((group) => (group.id === data.activeGroupId ? transform(group) : group));
  commit({ ...options, data: { ...data, groups } });
}

function setDrawMessage(message) {
  byId("draw-message").textContent = message;
}

function render() {
  const group = activeGroup();
  byId("home").hidden = Boolean(group);
  byId("group-content").hidden = !group;
  byId("start-over-section").hidden = !group;
  if (!group) {
    renderHome();
    return;
  }
  byId("group-name").textContent = group.name;
  byId("gift-value").value = group.giftValue ?? "";
  renderParticipants(group);
  renderRestrictions(group);
  renderDrawForm(group);
  renderDrawResult(group);
  renderHistory(group);
}

function renderHome() {
  byId("saved-groups").hidden = data.groups.length === 0;
  byId("group-list").replaceChildren(...data.groups.map(groupItem));
}

function renderParticipants(group) {
  byId("participant-count").textContent = String(group.participants.length);
  byId("participant-list").replaceChildren(...group.participants.map(participantItem));
}

function renderRestrictions(group) {
  const list = byId("restriction-list");
  const openGivers = new Set(Array.from(list.querySelectorAll("details[open]"), (panel) => panel.dataset.giver));
  const panels = group.participants.map((giver) =>
    restrictionPanel({ giver, participants: group.participants, blocked: group.restrictions[giver] ?? [], open: openGivers.has(giver) }),
  );
  list.replaceChildren(...panels);
  const ruleCount = Object.values(group.restrictions).flat().length;
  byId("restriction-count").hidden = ruleCount === 0;
  byId("restriction-count").textContent = `${ruleCount} ${ruleCount === 1 ? "rule" : "rules"}`;
}

function renderDrawForm(group) {
  byId("avoid-draws").value = String(group.avoidLastDraws);
  byId("draw-summary").textContent = describeAvoidedDraws(group.avoidLastDraws);
  byId("avoid-badge").textContent = group.avoidLastDraws === 1 ? "last draw" : `last ${group.avoidLastDraws} draws`;
}

function describeAvoidedDraws(avoidLastDraws) {
  if (avoidLastDraws === 1) {
    return "Nobody gets the same person they got in the last draw. Raise the number below to also avoid earlier draws.";
  }
  return `Nobody gets anyone they got in the last ${avoidLastDraws} draws.`;
}

function renderDrawResult(group) {
  const [latestDraw] = group.history;
  byId("draw-submit").textContent = latestDraw ? "🎁 New draw" : "🎁 Draw names";
  byId("draw-result").hidden = !latestDraw;
  if (!latestDraw) return;
  byId("draw-result-heading").textContent = `Send the links · ${drawLabel(latestDraw)}`;
  const items = Object.entries(latestDraw.pairs).map(([giver, receiver]) => {
    const payload = { giver, receiver, groupName: group.name, drawName: drawLabel(latestDraw), giftValue: group.giftValue };
    return resultItem({ giver, link: buildRevealUrl(window.location.href, payload) });
  });
  byId("result-list").replaceChildren(...items);
}

function renderHistory(group) {
  byId("history-section").hidden = group.history.length === 0;
  byId("history-list").replaceChildren(...group.history.map(historyItem));
}

function handleCreateGroup(event) {
  event.preventDefault();
  const group = createGroup(byId("new-group-name").value);
  if (!group.name) return;
  byId("new-group-name").value = "";
  commit({ data: { ...data, groups: [...data.groups, group], activeGroupId: group.id } });
  byId("participant-name").focus();
}

function handleGroupListClick(event) {
  const { openGroup: groupId, deleteGroup } = event.target.dataset;
  if (deleteGroup) handleDeleteGroup(deleteGroup);
  if (!groupId) return;
  commit({ data: { ...data, activeGroupId: groupId } });
  window.scrollTo({ top: 0 });
  byId("participant-name").focus();
}

function handleHomeClick(event) {
  event.preventDefault();
  goHome();
}

function handleGiftValueChange(event) {
  updateActiveGroup((group) => setGiftValue(group, event.target.value));
}

function handleRenameGroup() {
  const name = window.prompt("New group name:", activeGroup()?.name ?? "");
  if (!name?.trim()) return;
  updateActiveGroup((group) => ({ ...group, name: name.trim() }));
}

function goHome() {
  commit({ data: { ...data, activeGroupId: null } });
  window.scrollTo({ top: 0 });
  byId("new-group-name").focus();
}

function handleDeleteGroup(groupId) {
  const group = data.groups.find((candidate) => candidate.id === groupId);
  const message = `Delete "${group.name}" with all its people, rules and past draws? Download a backup first if you want to keep it.`;
  if (!window.confirm(message)) return;
  commit({ data: { ...data, groups: data.groups.filter((candidate) => candidate.id !== groupId) } });
  announce(`Group ${group.name} deleted.`);
  byId("new-group-name").focus();
}

function handleAddParticipant(event) {
  event.preventDefault();
  const input = byId("participant-name");
  const duplicate = hasParticipant(activeGroup(), input.value);
  showNotice(duplicate ? `${input.value.trim()} is already in the group.` : "");
  updateActiveGroup((group) => addParticipant(group, input.value));
  input.value = "";
  input.focus();
}

function handleParticipantListClick(event) {
  const name = event.target.dataset.removeParticipant;
  if (!name) return;
  updateActiveGroup((group) => removeParticipant(group, name));
  announce(`${name} removed.`);
  byId("participant-name").focus();
}

function handleRestrictionToggle(event) {
  const { giver, receiver } = event.target.dataset;
  if (!giver || !receiver) return;
  const mutual = byId("restriction-mutual").checked;
  updateActiveGroup((group) => toggleRestriction(group, { giver, receiver, mutual }));
  const blocked = hasRestriction(activeGroup(), { giver, receiver });
  announce(blocked ? `${giver} can't get ${receiver}.` : `${giver} can get ${receiver} again.`);
  focusRestrictionToggle({ giver, receiver });
}

// The list is re-rendered on every change, so focus has to be put back on the same toggle.
function focusRestrictionToggle({ giver, receiver }) {
  const toggles = byId("restriction-list").querySelectorAll(".toggle-chip");
  const match = Array.from(toggles).find((toggle) => toggle.dataset.giver === giver && toggle.dataset.receiver === receiver);
  match?.focus();
}

function handleAvoidDrawsChange(event) {
  const avoidLastDraws = Number.parseInt(event.target.value, 10);
  if (!Number.isInteger(avoidLastDraws) || avoidLastDraws < 1) return;
  updateActiveGroup((group) => ({ ...group, avoidLastDraws }));
}

function drawPairs(group, previousDraws) {
  const errors = validateParticipants(group.participants);
  if (errors.length > 0) return { ok: false, reason: errors.join(" ") };
  const blockedPairs = getBlockedPairs({ history: previousDraws, avoidLastDraws: group.avoidLastDraws });
  return drawSecretSanta({ participants: group.participants, restrictions: group.restrictions, blockedPairs });
}

function handleNewDraw() {
  const group = activeGroup();
  const question = "Start a new draw? The current one moves to Past draws, and nobody will get the same person again.";
  if (group.history.length > 0 && !window.confirm(question)) return;
  const result = drawPairs(group, group.history);
  if (!result.ok) {
    commit({ message: result.reason });
    return;
  }
  const draw = createDraw({ pairs: result.pairs });
  updateActiveGroup((current) => ({ ...current, history: addDraw(current.history, draw) }), {
    message: "Names drawn and saved! Copy each person's link below.",
  });
}

// Redoing replaces the latest draw, so it must not be blocked by its own pairs.
function handleRedoDraw() {
  const [latestDraw, ...previousDraws] = activeGroup().history;
  if (!window.confirm(`Redo the ${drawLabel(latestDraw)} draw? Links you already sent will stop matching.`)) return;
  const result = drawPairs(activeGroup(), previousDraws);
  if (!result.ok) {
    commit({ message: result.reason });
    return;
  }
  updateActiveGroup((group) => ({ ...group, history: replaceDraw(group.history, { ...latestDraw, pairs: result.pairs }) }), {
    message: "Draw redone and saved. Send everyone their new link below.",
  });
}

function handleHistoryClick(event) {
  const { showDraw, deleteDraw: drawId } = event.target.dataset;
  if (showDraw) revealMatches(event.target);
  if (drawId) deleteDraw(drawId);
}

function revealMatches(button) {
  const pairList = byId(button.getAttribute("aria-controls"));
  if (!pairList.hidden) {
    pairList.hidden = true;
    button.setAttribute("aria-expanded", "false");
    button.textContent = "Show matches";
    return;
  }
  if (!window.confirm("This shows who got whom. If you're taking part, it spoils your surprise. Show anyway?")) return;
  pairList.hidden = false;
  button.setAttribute("aria-expanded", "true");
  button.textContent = "Hide matches";
}

function deleteDraw(drawId) {
  const draw = activeGroup().history.find((entry) => entry.id === drawId);
  if (!window.confirm(`Delete the ${drawLabel(draw)} draw? The next draw won't know who got whom in it.`)) return;
  updateActiveGroup((group) => ({ ...group, history: removeDraw(group.history, drawId) }));
  announce(`The ${drawLabel(draw)} draw was deleted.`);
  byId(activeGroup().history.length > 0 ? "history-heading" : "draw-submit").focus();
}

async function handleCopyClick(event) {
  const { copyLink: link, giver } = event.target.dataset;
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
    flashCopied(event.target, `Link for ${giver} copied.`);
  } catch (error) {
    console.warn("Clipboard unavailable; selecting the link for manual copy.", error);
    event.target.previousElementSibling.select();
  }
}

function flashCopied(button, message) {
  const original = button.textContent;
  button.textContent = "Copied!";
  announce(message);
  setTimeout(() => {
    button.textContent = original;
  }, FEEDBACK_MS);
}

function handleExport() {
  const blob = new Blob([serializeData(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: `${EXPORT_FILE_PREFIX}-${new Date().toISOString().slice(0, 10)}.json`,
  });
  link.click();
  URL.revokeObjectURL(url);
}

async function handleImport(event) {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  try {
    const imported = parseData(await file.text());
    if (!window.confirm("Restoring replaces all groups and past draws in this browser. Continue?")) return;
    showNotice("");
    commit({ data: imported });
  } catch (error) {
    console.warn("Backup restore failed.", error);
    showNotice("Could not restore: this file is not a Secret Santa backup downloaded from this site.");
  }
}

function bindEvents() {
  byId("new-group-form").addEventListener("submit", handleCreateGroup);
  byId("home-link").addEventListener("click", handleHomeClick);
  byId("group-list").addEventListener("click", handleGroupListClick);
  byId("rename-group").addEventListener("click", handleRenameGroup);
  byId("gift-value").addEventListener("change", handleGiftValueChange);
  byId("start-over").addEventListener("click", goHome);
  byId("participant-form").addEventListener("submit", handleAddParticipant);
  byId("participant-list").addEventListener("click", handleParticipantListClick);
  byId("restriction-list").addEventListener("click", handleRestrictionToggle);
  byId("avoid-draws").addEventListener("change", handleAvoidDrawsChange);
  byId("draw-submit").addEventListener("click", handleNewDraw);
  byId("redo-draw").addEventListener("click", handleRedoDraw);
  byId("result-list").addEventListener("click", handleCopyClick);
  byId("history-list").addEventListener("click", handleHistoryClick);
  byId("export-data").addEventListener("click", handleExport);
  byId("import-data").addEventListener("click", () => byId("import-file").click());
  byId("import-file").addEventListener("change", handleImport);
}

bindEvents();
render();
