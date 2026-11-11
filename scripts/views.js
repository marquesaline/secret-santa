import { drawLabel } from "./draw-history.js";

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
      attributes: { type: "button", "data-remove-participant": name, "aria-label": `Remove ${name}` },
    }),
  ]);
}

export function restrictionPanel({ giver, participants, blocked, open }) {
  const toggles = participants
    .filter((receiver) => receiver !== giver)
    .map((receiver) => restrictionToggle({ giver, receiver, pressed: blocked.includes(receiver) }));
  const summaryText = blocked.length > 0 ? `can't get ${blocked.join(", ")}` : "can get anyone";
  const panel = createElement("details", { className: "restriction-panel", attributes: { "data-giver": giver } }, [
    createElement("summary", {}, [
      createElement("strong", { text: giver }),
      createElement("span", { className: "muted", text: ` — ${summaryText}` }),
    ]),
    createElement("p", { className: "hint", text: `${giver} can't get:` }),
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
      "aria-label": `${giver} can't get ${receiver}`,
    },
  });
}

export function resultItem({ giver, link }) {
  return createElement("li", { className: "list-row result-row" }, [
    createElement("strong", { text: giver }),
    createElement("input", {
      className: "link-input",
      attributes: { type: "text", readonly: "", value: link, "aria-label": `Private link for ${giver}` },
    }),
    createElement("button", {
      text: "Copy link",
      attributes: { type: "button", "data-copy-link": link, "data-giver": giver, "aria-label": `Copy link for ${giver}` },
    }),
  ]);
}

export function groupItem(group) {
  const drawCount = group.history.length;
  const draws = drawCount === 1 ? "1 draw" : `${drawCount} draws`;
  const details = `${group.participants.length} people${drawCount > 0 ? ` · ${draws}` : ""}`;
  return createElement("li", { className: "list-row" }, [
    createElement("span", {}, [
      createElement("strong", { text: group.name }),
      createElement("span", { className: "muted", text: ` — ${details}` }),
    ]),
    createElement("span", { className: "row" }, [
      createElement("button", {
        text: "Open",
        attributes: { type: "button", "data-open-group": group.id, "aria-label": `Open ${group.name}` },
      }),
      createElement("button", {
        className: "danger",
        text: "Delete",
        attributes: { type: "button", "data-delete-group": group.id, "aria-label": `Delete ${group.name}` },
      }),
    ]),
  ]);
}

export function historyItem(entry) {

  const pairs = Object.entries(entry.pairs).map(([giver, receiver]) =>
    createElement("li", { text: `${giver} → ${receiver}` }),
  );
  const pairList = createElement("ul", { className: "pair-list", attributes: { id: `pairs-${entry.id}`, hidden: "" } }, pairs);
  return createElement("li", { className: "history-item" }, [
    createElement("div", { className: "list-row" }, [
      createElement("strong", { text: `${drawLabel(entry)} · ${pairs.length} people` }),
      createElement("span", { className: "row" }, [
        createElement("button", {
          text: "Show matches",
          attributes: { type: "button", "data-show-draw": entry.id, "aria-controls": pairList.id, "aria-expanded": "false" },
        }),
        createElement("button", {
          className: "danger",
          text: "Delete",
          attributes: { type: "button", "data-delete-draw": entry.id, "aria-label": `Delete the ${drawLabel(entry)} draw` },
        }),
      ]),
    ]),
    pairList,
  ]);
}
