import { drawLabel } from "./draw-history.js";
import { dateLocale, t, tCount } from "./i18n.js";

export function createElement(tag, { className, text, attributes = {} } = {}, children = []) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  element.append(...children);
  return element;
}

export function participantItem(name) {
  return createElement("li", { className: "chip" }, [
    createElement("span", { text: name }),
    createElement("button", {
      className: "chip-remove",
      text: "×",
      attributes: { type: "button", "data-remove-participant": name, "aria-label": t("removeParticipant", { name }) },
    }),
  ]);
}

export function restrictionPanel({ giver, participants, blocked, open }) {
  const toggles = participants
    .filter((receiver) => receiver !== giver)
    .map((receiver) => restrictionToggle({ giver, receiver, pressed: blocked.includes(receiver) }));
  const summaryText = blocked.length > 0 ? t("cantGetList", { names: blocked.join(", ") }) : t("canGetAnyone");
  const panel = createElement("details", { className: "restriction-panel", attributes: { "data-giver": giver } }, [
    createElement("summary", {}, [
      createElement("strong", { text: giver }),
      createElement("span", { className: "muted", text: ` — ${summaryText}` }),
    ]),
    createElement("p", { className: "hint", text: t("cantGetPrompt", { name: giver }) }),
    createElement("div", { className: "chip-list" }, toggles),
  ]);
  panel.open = open;
  return createElement("li", {}, [panel]);
}

function restrictionToggle({ giver, receiver, pressed }) {
  return createElement("button", {
    className: "toggle-chip",
    text: receiver,
    attributes: {
      type: "button",
      "data-giver": giver,
      "data-receiver": receiver,
      "aria-pressed": String(pressed),
      "aria-label": t("ruleToggleLabel", { giver, receiver }),
    },
  });
}

export function resultItem({ giver, link }) {
  return createElement("li", { className: "list-row result-row" }, [
    createElement("strong", { text: giver }),
    createElement("input", {
      className: "link-input",
      attributes: { type: "text", readonly: "", value: link, "aria-label": t("privateLinkFor", { name: giver }) },
    }),
    createElement("button", {
      text: t("copyLink"),
      attributes: { type: "button", "data-copy-link": link, "data-giver": giver, "aria-label": t("copyLinkFor", { name: giver }) },
    }),
  ]);
}

export function groupItem(group) {
  const drawCount = group.history.length;
  const people = tCount("people", group.participants.length);
  const details = drawCount > 0 ? `${people} · ${tCount("draws", drawCount)}` : people;
  return createElement("li", { className: "list-row" }, [
    createElement("span", {}, [
      createElement("strong", { text: group.name }),
      createElement("span", { className: "muted", text: ` — ${details}` }),
    ]),
    createElement("span", { className: "row" }, [
      createElement("button", {
        text: t("open"),
        attributes: { type: "button", "data-open-group": group.id, "aria-label": t("openGroup", { name: group.name }) },
      }),
      createElement("button", {
        className: "danger",
        text: t("delete"),
        attributes: { type: "button", "data-delete-group": group.id, "aria-label": t("deleteGroupLabel", { name: group.name }) },
      }),
    ]),
  ]);
}

export function historyItem(entry) {
  const date = drawLabel(entry, dateLocale());
  const pairs = Object.entries(entry.pairs).map(([giver, receiver]) =>
    createElement("li", { text: `${giver} → ${receiver}` }),
  );
  const pairList = createElement("ul", { className: "pair-list", attributes: { id: `pairs-${entry.id}`, hidden: "" } }, pairs);
  return createElement("li", { className: "history-item" }, [
    createElement("div", { className: "list-row" }, [
      createElement("strong", { text: `${date} · ${tCount("people", pairs.length)}` }),
      createElement("span", { className: "row" }, [
        createElement("button", {
          text: t("showMatches"),
          attributes: { type: "button", "data-show-draw": entry.id, "aria-controls": pairList.id, "aria-expanded": "false" },
        }),
        createElement("button", {
          className: "danger",
          text: t("delete"),
          attributes: { type: "button", "data-delete-draw": entry.id, "aria-label": t("deleteDrawLabel", { date }) },
        }),
      ]),
    ]),
    pairList,
  ]);
}
