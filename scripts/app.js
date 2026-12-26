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
import { dateLocale, t, tCount } from "./i18n.js";
import { initPageLocale } from "./page-locale.js";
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
  showNotice(t("saveFailed"));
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
  byId("restriction-count").textContent = tCount("ruleCount", ruleCount);
}

function renderDrawForm(group) {
  byId("avoid-draws").value = String(group.avoidLastDraws);
  byId("avoid-swaps").checked = group.avoidSwaps;
  byId("draw-summary").textContent = tCount("avoidSummary", group.avoidLastDraws);
  byId("avoid-badge").textContent = tCount("avoidBadge", group.avoidLastDraws);
}

function renderDrawResult(group) {
  const [latestDraw] = group.history;
  byId("draw-submit").textContent = latestDraw ? t("newDraw") : t("drawNames");
  byId("draw-result").hidden = !latestDraw;
  if (!latestDraw) return;
  byId("draw-result-heading").textContent = t("linksHeading", { date: drawLabel(latestDraw, dateLocale()) });
  const items = Object.entries(latestDraw.pairs).map(([giver, receiver]) => {
    const payload = { giver, receiver, groupName: group.name, drawDate: latestDraw.createdAt, giftValue: group.giftValue };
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
  const name = window.prompt(t("renamePrompt"), activeGroup()?.name ?? "");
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
  if (!window.confirm(t("deleteGroupConfirm", { name: group.name }))) return;
  commit({ data: { ...data, groups: data.groups.filter((candidate) => candidate.id !== groupId) } });
  announce(t("groupDeleted", { name: group.name }));
  byId("new-group-name").focus();
}

function handleAddParticipant(event) {
  event.preventDefault();
  const input = byId("participant-name");
  const duplicate = hasParticipant(activeGroup(), input.value);
  showNotice(duplicate ? t("duplicateParticipant", { name: input.value.trim() }) : "");
  updateActiveGroup((group) => addParticipant(group, input.value));
  input.value = "";
  input.focus();
}

function handleParticipantListClick(event) {
  const name = event.target.dataset.removeParticipant;
  if (!name) return;
  updateActiveGroup((group) => removeParticipant(group, name));
  announce(t("participantRemoved", { name }));
  byId("participant-name").focus();
}

function handleRestrictionToggle(event) {
  const { giver, receiver } = event.target.dataset;
  if (!giver || !receiver) return;
  const mutual = byId("restriction-mutual").checked;
  updateActiveGroup((group) => toggleRestriction(group, { giver, receiver, mutual }));
  const blocked = hasRestriction(activeGroup(), { giver, receiver });
  announce(t(blocked ? "ruleOn" : "ruleOff", { giver, receiver }));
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

function handleAvoidSwapsChange(event) {
  updateActiveGroup((group) => ({ ...group, avoidSwaps: event.target.checked }));
}

function drawPairs(group, previousDraws) {
  const errors = validateParticipants(group.participants);
  if (errors.length > 0) return { ok: false, message: errors.map(({ key, params }) => t(key, params)).join(" ") };
  const blockedPairs = getBlockedPairs({ history: previousDraws, avoidLastDraws: group.avoidLastDraws });
  const { participants, restrictions, avoidSwaps } = group;
  const result = drawSecretSanta({ participants, restrictions, blockedPairs, avoidSwaps });
  if (result.ok) return result;
  return { ok: false, message: t(result.reason.key, result.reason.params) };
}

function handleNewDraw() {
  const group = activeGroup();
  if (group.history.length > 0 && !window.confirm(t("newDrawConfirm"))) return;
  const result = drawPairs(group, group.history);
  if (!result.ok) {
    commit({ message: result.message });
    return;
  }
  const draw = createDraw({ pairs: result.pairs });
  updateActiveGroup((current) => ({ ...current, history: addDraw(current.history, draw) }), {
    message: t("drawSaved"),
  });
}

// Redoing replaces the latest draw, so it must not be blocked by its own pairs.
function handleRedoDraw() {
  const [latestDraw, ...previousDraws] = activeGroup().history;
  if (!window.confirm(t("redoConfirm", { date: drawLabel(latestDraw, dateLocale()) }))) return;
  const result = drawPairs(activeGroup(), previousDraws);
  if (!result.ok) {
    commit({ message: result.message });
    return;
  }
  updateActiveGroup((group) => ({ ...group, history: replaceDraw(group.history, { ...latestDraw, pairs: result.pairs }) }), {
    message: t("redoSaved"),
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
    button.textContent = t("showMatches");
    return;
  }
  if (!window.confirm(t("showMatchesConfirm"))) return;
  pairList.hidden = false;
  button.setAttribute("aria-expanded", "true");
  button.textContent = t("hideMatches");
}

function deleteDraw(drawId) {
  const draw = activeGroup().history.find((entry) => entry.id === drawId);
  const date = drawLabel(draw, dateLocale());
  if (!window.confirm(t("deleteDrawConfirm", { date }))) return;
  updateActiveGroup((group) => ({ ...group, history: removeDraw(group.history, drawId) }));
  announce(t("drawDeleted", { date }));
  byId(activeGroup().history.length > 0 ? "history-heading" : "draw-submit").focus();
}

async function handleCopyClick(event) {
  const { copyLink: link, giver } = event.target.dataset;
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
    flashCopied(event.target, t("linkCopied", { name: giver }));
  } catch (error) {
    console.warn("Clipboard unavailable; selecting the link for manual copy.", error);
    event.target.previousElementSibling.select();
  }
}

function flashCopied(button, message) {
  const original = button.textContent;
  button.textContent = t("copied");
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
    if (!window.confirm(t("restoreConfirm"))) return;
    showNotice("");
    commit({ data: imported });
  } catch (error) {
    console.warn("Backup restore failed.", error);
    showNotice(t("restoreFailed"));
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
  byId("avoid-swaps").addEventListener("change", handleAvoidSwapsChange);
  byId("draw-submit").addEventListener("click", handleNewDraw);
  byId("redo-draw").addEventListener("click", handleRedoDraw);
  byId("result-list").addEventListener("click", handleCopyClick);
  byId("history-list").addEventListener("click", handleHistoryClick);
  byId("export-data").addEventListener("click", handleExport);
  byId("import-data").addEventListener("click", () => byId("import-file").click());
  byId("import-file").addEventListener("change", handleImport);
}

// Messages already on screen were written in the previous language, so they are cleared on switch.
function handleLocaleChange() {
  setDrawMessage("");
  showNotice("");
  render();
}

initPageLocale({ storage, onChange: handleLocaleChange });
bindEvents();
render();
