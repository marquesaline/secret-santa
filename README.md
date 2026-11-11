# 🎁 Secret Santa

A static Secret Santa app, meant to be hosted on GitHub Pages. You can add custom rules (for example, couples can't get each other), and nobody gets the same person as in previous draws. There is no backend: everything runs in the browser and data is saved in `localStorage`, so anyone can open the site and manage their own groups.

## Features

- **Groups:** each browser can hold several groups (e.g. "Family", "Work"), and each group has its own participants, rules and past draws. The site always opens on the home screen, where you create a group or open one.
- **Rules:** custom rules ("Ana can't get Pedro"), set by tapping names per person. They can optionally apply both ways.
- **Draws:** history is kept per draw, not per year, so the same group can run several exchanges in a year (Christmas, Easter…).
  - **New draw** starts another draw and keeps the previous one.
  - **Redo this draw** replaces the latest draw, for example after someone joins or leaves.
- **No repeats:** matches from the last _N_ draws are avoided (configurable per group, default 1).
- **Draw algorithm:** backtracking with Fisher–Yates shuffling. It reports when no valid combination exists and **never** relaxes a rule to finish.
- **Private links:** each participant gets a private reveal link (copied with one click), so the organizer can take part too. The links for the latest draw are always available.
- **Gift value:** an optional minimum gift value is shown on every reveal page.
- **Past draws:** matches stay hidden unless the organizer explicitly chooses to see them.
- **Backup:** download a backup file and restore it on another browser or device.
- **Languages:** English and Brazilian Portuguese.
  - The language is picked from the browser automatically, and a switch in the footer lets anyone change it. The choice is remembered.
  - Each participant's reveal page follows *their* browser language, not the organizer's.
  - Dates are formatted for the chosen language ("Dec 24, 2026" / "24 de dez. de 2026").

## Draw rules

1. Each participant gets exactly one person.
2. Each participant is drawn exactly once.
3. Nobody gets themselves.
4. Custom rules are always respected.
5. Nobody gets someone they got in the last _N_ draws.

## Project structure

```
index.html                       Organizer page (home screen + group screen)
reveal.html                      Page each participant opens from their private link
styles/main.css
scripts/
  secret-santa-draw.js           Backtracking draw + Fisher–Yates shuffle
  restriction-validator.js       Participant validation and allowed recipients
  draw-history.js                Draw history: blocking previous pairs, adding/replacing/removing draws
  group.js                       Participants, rules and gift value
  storage.js                     localStorage persistence, backup validation and migration
  share-link.js                  Encodes/decodes reveal links
  messages.js                    All user-facing text, in English and Portuguese
  i18n.js                        Language detection and translation helpers (t, tCount)
  page-locale.js                 Translates the static HTML and runs the language switch
  views.js                       DOM helpers
  app.js                         Organizer page wiring
  reveal.js                      Reveal page wiring
tests/                           Dependency-free test suite
```

## Data format

Backups and `localStorage` use the same JSON format (schema version 2):

```json
{
  "version": 2,
  "activeGroupId": null,
  "groups": [
    {
      "id": "…",
      "name": "Family",
      "participants": ["Ana", "Pedro", "Maria"],
      "restrictions": { "Ana": ["Pedro"], "Pedro": ["Ana"] },
      "avoidLastDraws": 1,
      "giftValue": "R$ 50",
      "history": [
        { "id": "…", "createdAt": "2026-12-24T…", "pairs": { "Ana": "Maria" } }
      ]
    }
  ]
}
```

History is stored newest first, and each draw is shown by the date it was made (`createdAt`), e.g. "Dec 24, 2026".

Version 1 data, which kept one draw per year and used `avoidLastYears`, is migrated automatically when loaded or restored. Each yearly entry becomes a draw dated by when it was saved.

## Translations

All text lives in [scripts/messages.js](scripts/messages.js).

- **Static HTML:** elements mark their text with `data-i18n="key"`, or `data-i18n-placeholder` / `data-i18n-aria-label` for attributes.
- **Generated text:** the scripts call `t("key", { placeholder })`, or `tCount("key", count)` for words that change between singular and plural (keys ending in `.one` / `.other`).
- **Logic modules:** the draw and the validator return message keys, not sentences, so they stay language-independent.

To add a language, add a dictionary to `messages.js` and list it in `SUPPORTED_LOCALES`, `DATE_LOCALES` and `HTML_LANGS` in `i18n.js`. Then add a button to the footer switch on both pages.

The test suite fails if any key or `{placeholder}` is missing from a language.

## Running locally

ES modules don't load from `file://`, so serve the folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Tests

Run from the terminal on macOS (uses the built-in JavaScriptCore shell, no install needed):

```sh
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m tests/run-jsc.js
```

## Deploying to GitHub Pages

Push to the `secret-santa` repository, then in **Settings → Pages** choose "Deploy from a branch", branch `main`, folder `/ (root)`.

## Privacy notes

- Data never leaves the browser unless you download a backup. Clearing site data erases it, so download a backup regularly.
- Past draws are stored in plain form because the next draw needs them. The page hides them, but anyone with access to the browser's developer tools or a backup file can read them.
- Reveal links carry the match inside the URL, Base64-encoded. This hides the name from a casual glance but is not encryption: anyone who decodes a link can see that one match.
