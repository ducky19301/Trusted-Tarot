const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const html = fs.readFileSync(path.join(__dirname, "../../public/index.html"), "utf8");

test("the main app keeps its tiny appearance bootstrap synchronous", () => {
  const match = html.match(/<script\s+src="appearance\.js[^"]*"[^>]*><\/script>/i);
  assert.ok(match, "appearance.js should remain in the head for early theme setup");
  assert.doesNotMatch(match[0], /\bdefer\b|\basync\b/i);
});

test("all footer application scripts are deferred without changing their order", () => {
  const footer = html.slice(html.indexOf('<datalist id="cardNames">'));
  const tags = [...footer.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/gi)].map(m => ({
    tag: m[0],
    src: m[1].split("?")[0]
  }));
  assert.ok(tags.length > 15, "expected the full application script bundle");
  for (const script of tags) {
    assert.match(script.tag, /\bdefer\b/i, `${script.src} should not block HTML parsing`);
  }
  const sources = tags.map(x => x.src);
  assert.equal(new Set(sources).size, sources.length, "a script should only be loaded once");
  assert.ok(sources.indexOf("backend.js") < sources.indexOf("app.js"), "backend must load before app.js");
  assert.ok(sources.indexOf("app.js") < sources.indexOf("practice.js"), "app.js must load before practice.js");
  assert.ok(sources.indexOf("compat.js") < sources.indexOf("compat-ui.js"), "compatibility dependencies must keep their order");
});

test("the first screen is revealed before journal and guest data finish loading", () => {
  const app = fs.readFileSync(path.join(__dirname, "../../public/app.js"), "utf8");
  const start = app.indexOf("async function init()");
  const end = app.indexOf("\n  }\n  init().catch", start);
  assert.ok(start >= 0 && end > start, "could find the app initialization function");
  const init = app.slice(start, end);
  const reveal = init.indexOf('showTab("today")');
  const journalWait = init.indexOf("await loadAll(pre)");
  const restoreDeepLink = init.indexOf("showTab(location.hash.slice(1)", journalWait);
  assert.ok(reveal >= 0 && journalWait >= 0 && restoreDeepLink >= 0, "startup should reveal the deck, hydrate saved data, and restore deep links");
  assert.ok(reveal < journalWait && restoreDeepLink > journalWait, "show the deck first, then restore the requested tab after hydration");
});

test("the service worker cache version and shell URLs match the current app assets", () => {
  const sw = fs.readFileSync(path.join(__dirname, "../../public/sw.js"), "utf8");
  assert.match(sw, /const VERSION = "tarot-shell-v40"/);
  assert.match(html, /app\.js\?v=42/);
  assert.match(sw, /"\/app\.js\?v=42"/);
  assert.match(html, /themes\.css\?v=14/);
  assert.match(sw, /"\/themes\.css\?v=14"/);
});
