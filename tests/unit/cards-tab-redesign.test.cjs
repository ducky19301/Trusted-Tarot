const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("Cards tab uses one full-width suit list instead of theme-dependent nested columns", () => {
  for (const file of ["public/app.css", "web/app.css"]) {
    const css = read(file);
    assert.match(css, /#panel-cards #cardGrid\s*\{[^}]*display:block !important/s);
    assert.match(css, /#panel-cards #cardGrid \.suit-grid\s*\{[^}]*grid-template-columns:repeat\(auto-fill/s);
    assert.match(css, /#panel-cards #cardGrid \.tile img\s*\{[^}]*aspect-ratio:\s*\.68/s);
  }
});

test("mobile Cards toolbar keeps search and sort visible while suit filters scroll horizontally", () => {
  const css = read("public/app.css");
  assert.match(css, /#panel-cards \.library-bar\s*\{[^}]*display:grid/s);
  assert.match(css, /#panel-cards \.library-bar \.chips\s*\{[^}]*overflow-x:auto/s);
  assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test("Cards redesign preserves accessible focus and compact two-line card labels", () => {
  const css = read("public/app.css");
  assert.match(css, /#panel-cards #cardGrid \.tile:focus-visible img/);
  assert.match(css, /-webkit-line-clamp:2/);
});
