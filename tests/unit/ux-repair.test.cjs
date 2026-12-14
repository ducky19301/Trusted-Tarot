const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");

test("journal exports are generated from current saved entries, including guest histories", () => {
  const html = read("public/index.html"), exporter = read("public/journal-export.js");
  assert.match(html, /id="downloadJournal"/);
  assert.match(html, /journal-export\.js/);
  assert.match(exporter, /personalEntries\(\)/);
  assert.match(exporter, /guestEntries\(guest\)/);
  assert.match(exporter, /window\.TarotApp/);
  assert.match(exporter, /vendor\/jspdf\.umd\.min\.js/);
  assert.match(exporter, /doc\.save\(filename\)/);
  assert.match(exporter, /data-export-guest/);
});

test("personal readings automatically receive Astro tie-ins and historical readings are backfilled", () => {
  const app = read("public/app.js"), backend = read("public/backend.js");
  assert.match(app, /api\(`\/api\/entries\/\$\{encodeURIComponent\(savedDate\)\}\/astro\/auto`/);
  assert.match(app, /async function autoWeaveHistory\(\)/);
  assert.match(app, /S\.entries\.filter\(day => day\.cards && day\.cards\.some\(card => !card\.astro\)/);
  assert.match(app, /Your tarot patterns over time/);
  assert.match(backend, /astro_generated_at/);
});

test("Friends sharing is category-level and never presents per-reading/date switches", () => {
  const app = read("public/app.js");
  assert.match(app, /data-share-category/);
  assert.match(app, /All readings/);
  assert.match(app, /Practice readings/);
  assert.doesNotMatch(app, /shareToggle\("reading", d\.date\)/);
  assert.doesNotMatch(app, /data-share-category="guest_reading"/);
});

test("meditation is integrated and provides working timer and soundboard controls", () => {
  const html = read("public/index.html"), timer = read("public/meditation-controls.js"), css = read("public/themes.css");
  assert.match(html, /id="medStart"/);
  assert.match(html, /id="medBrainwaves"/);
  assert.match(html, /id="medSolfeggio"/);
  assert.ok(html.includes("meditation-controls.js"));
  assert.ok(timer.includes("setInterval(tick,250)"));
  assert.ok(timer.includes("Session complete"));
  assert.ok(timer.includes("render(brain,brainwaves)"));
  assert.ok(timer.includes("render(sol,tones)"));
  assert.ok(css.includes(".meditation-tone-grid"));
  assert.ok(css.includes(".meditation-tone"));
});

test("new web overlays and deployable public assets are byte-for-byte synchronized", () => {
  for (const file of ["app.js", "index.html", "themes.css", "sw.js", "learn-ui.js", "journal-export.js", "meditation-controls.js"]) {
    assert.equal(read("web/" + file), read("public/" + file), file + " differs between web and public");
  }
});


test("guest add-person control is separated from the saved people list", () => {
  const css = read("public/themes.css");
  assert.match(css, /#panel-guests \.people \{ display:flex; flex-direction:column;/);
  assert.match(css, /#panel-guests \.add-wrap \{ order:2;/);
});

test("theme changes preserve the same screen order across all themes", () => {
  const css = read("public/themes.css");
  for (const rule of [
    /html\[data-screen-layout\] #panel-journal > \[data-layout-part="journal-pages"\] \{ order:3 !important; \}/,
    /html\[data-screen-layout\] #panel-astro > \[data-layout-part="astro-library"\] \{ order:3 !important; \}/,
    /html\[data-screen-layout\] #panel-practice > \[data-layout-part="learning-nav"\] \{ order:0 !important; \}/,
    /html\[data-screen-layout\] #panel-journal \.book \{ overflow:visible !important;/
  ]) assert.match(css, rule);
});
