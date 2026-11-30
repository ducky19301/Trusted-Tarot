const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const app = fs.readFileSync(path.join(root, "public/app.js"), "utf8");
const settings = fs.readFileSync(path.join(root, "public/settings.js"), "utf8");
const css = fs.readFileSync(path.join(root, "public/app.css"), "utf8");

test("Personal reading deletion is managed from Settings, not the journal page", () => {
  const journal = app.slice(app.indexOf("function renderJournal()"), app.indexOf("function showDay("));
  assert.doesNotMatch(journal, /data-delete-personal-reading/);
  assert.match(settings, /data-delete-reading/);
});

test("Settings exposes a confirmed account deletion action", () => {
  assert.match(settings, /delete_my_account/);
  assert.match(settings, /Type DELETE/);
});

test("Journal has a dedicated touch scroll surface on mobile", () => {
  assert.match(css, /#panel-journal[^{}]*overflow-y:\s*auto|#panel-journal[\s\S]{0,700}overflow-y:\s*auto/);
});
