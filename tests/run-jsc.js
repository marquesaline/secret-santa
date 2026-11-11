// Entry point for macOS's built-in JavaScriptCore shell (see README).
import "./secret-santa-draw.test.js";
import "./restriction-validator.test.js";
import "./draw-history.test.js";
import "./group.test.js";
import "./storage.test.js";
import "./share-link.test.js";
import "./i18n.test.js";
import { runTests } from "./test-runner.js";

globalThis.console = globalThis.console ?? { log: print, warn: () => {} };
const failures = runTests(print);
if (failures > 0) throw new Error(`${failures} test(s) failed`);
