const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("appearance supports non-persistent previews separately from saved preferences", () => {
  const js = read("web/appearance.js");
  assert.match(js, /function preview\(draft\)/);
  assert.match(js, /preview, apply, clean, syncDown/);
  assert.match(js, /function set\(patch/);
  assert.match(js, /localStorage\.setItem\(KEY/);
});

test("Settings edits preview as a draft and only Save Theme commits them", () => {
  const js = read("web/settings.js");
  assert.match(js, /AP\.preview\(draft\)/);
  assert.match(js, /AP\.set\(draft\)/);
  assert.match(js, /data-save-theme/);
  assert.match(js, /data-discard-theme/);
  assert.match(js, /unsaved/);
});

test("Save Theme is available above and below the appearance controls", () => {
  const js = read("web/settings.js");
  assert.match(js, /save-theme-top/);
  assert.match(js, /save-theme-bottom/);
  assert.match(js, /aria-live="polite"/);
});

test("Settings controls expose accessible names, selected states and keyboard navigation", () => {
  const js = read("web/settings.js");
  assert.match(js, /aria-label="Design style"/);
  assert.match(js, /aria-checked=/);
  assert.match(js, /ArrowRight/);
  assert.match(read("web/app.css"), /tj-modal :focus-visible/);
  assert.match(js, /aria-describedby/);
});

test("closing Settings with unsaved changes offers save, discard or keep editing", () => {
  const js = read("web/settings.js");
  assert.match(js, /Save and close/);
  assert.match(js, /Discard and close/);
  assert.match(js, /Keep editing/);
});

test("both Settings and appearance bundles are valid JavaScript in public and web builds", () => {
  const vm = require("node:vm");
  for (const file of ["web/settings.js", "public/settings.js", "web/appearance.js", "public/appearance.js"]) {
    assert.doesNotThrow(() => new vm.Script(read(file), { filename: file }), file);
  }
});
test("production Settings retains journal and account management sections", () => {
  const js = read("public/settings.js");
  assert.match(js, /Journal readings/);
  assert.match(js, /Permanently delete account/);
  assert.match(js, /await journalSettings\(back\)/);
});
