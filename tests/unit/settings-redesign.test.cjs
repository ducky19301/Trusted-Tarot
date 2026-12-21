const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");

test("appearance settings expose a richer validated theme and customization catalog", () => {
  const js = read("public/appearance.js");
  assert.match(js, /\[\["celestial"/);
  for (const theme of ["botanical", "nocturne", "solar", "ocean", "rosewater"]) assert.ok(js.includes(theme), "missing design theme " + theme);
  for (const option of ["palette", "background", "corners", "contrast", "lineSpacing"]) assert.ok(js.includes(option), "missing customization " + option);
});

test("settings use a draft preview and explicit save or discard instead of persisting every tap", () => {
  const js = read("public/settings.js");
  assert.match(js, /AP\.preview\(/);
  assert.match(js, /Save theme/);
  assert.match(js, /Discard changes/);
  assert.match(js, /draft/);\n  assert.match(js, /data-save-theme/);\n  assert.match(js, /data-discard-theme/);
  assert.match(js, /data-ap/);
});

test("settings controls are wired through delegated handlers and remain keyboard accessible", () => {
  const js = read("public/settings.js");
  assert.match(js, /addEventListener\(["']click["']/);
  assert.match(js, /addEventListener\(["']change["']/);
  assert.match(js, /aria-checked/);
  assert.match(js, /keydown/);\n  assert.match(js, /ArrowRight/);
});

test("web and public appearance assets remain in parity", () => {
  for (const name of ["appearance.js", "settings.js"]) assert.equal(read("web/" + name), read("public/" + name), name + " copies must match");
});
