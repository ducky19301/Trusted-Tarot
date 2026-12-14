const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("mobile tabs share a fixed shell while long Astro and meditation screens can scroll", () => {
  const css = read("public/themes.css");
  assert.match(css, /\.app\s*\{[^}]*height:\s*100dvh/s);
  const fit = css.slice(css.lastIndexOf("All-tab viewport fit"));
  assert.match(fit, /\.app > \.panel:not\(\[hidden\]\)\s*\{[^}]*overflow:\s*hidden/s);
  assert.match(fit, /\.app > #panel-cards:not\(\[hidden\]\)\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(fit, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /#panel-astro \{ overflow-x:hidden !important; overflow-y:auto !important;/);
  assert.match(css, /#panel-meditate \{ overflow-x:hidden !important; overflow-y:auto !important;/);
});

test("card library groups the complete deck into clickable, non-collapsible suits", () => {
  const js = read("public/app.js");
  assert.match(js, /data-suit-jump/);
  assert.match(js, /suit-heading/);
  assert.match(js, /cardSort/);
  assert.doesNotMatch(js, /<details class="suit-group"/);
  assert.match(js, /groupOrder/);
});

test("mobile tabs retain touch-sized controls and safe-area spacing", () => {
  const css = read("public/themes.css");
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});


test("mobile viewport contract has a stable fallback and keeps the bottom navigation inside the safe area", () => {
  const css = read("public/themes.css");
  const fit = css.slice(css.lastIndexOf("All-tab viewport fit"));
  assert.match(fit, /height:\s*100vh[\s\S]*height:\s*100dvh/);
  assert.match(fit, /position:\s*fixed[\s\S]*bottom:\s*0/);
  assert.match(fit, /env\(safe-area-inset-left\)/);
  assert.match(fit, /env\(safe-area-inset-right\)/);
  assert.match(fit, /touch-action:\s*pan-y/);
});


test("the service worker caches the active mobile layout stylesheet", () => {
  const sw = read("public/sw.js"), html = read("public/index.html");
  const themeVersion = html.match(/themes[.]css[?]v=([0-9]+)/)?.[1];
  assert.ok(themeVersion, "index.html must declare a versioned themes.css asset");
  assert.ok(sw.includes('"/themes.css?v=' + themeVersion + '"'));
  assert.ok(sw.includes("themes" + String.fromCharCode(92) + ".css"));
});


test("Fool journey navigation resets the app internal learning scroller", () => {
  const learn = read("public/learn-ui.js");
  assert.ok(learn.includes('id="lnJourney"'));
  assert.ok(learn.includes("journeyButton.addEventListener"));
  assert.ok(learn.includes("function resetLearningScroll"));
  assert.ok(learn.includes("resetLearningScroll(el)"));
  assert.ok(!learn.includes("window.scrollTo({ top: 0 });"));
});

test("Practice lesson content has its own touch-scrollable mobile viewport", () => {
  const css = read("public/app.css");
  assert.ok(css.includes("#panel-practice:not([hidden]) > #practiceRoot"));
  assert.ok(css.includes("overflow-y: auto"));
  assert.ok(css.includes("-webkit-overflow-scrolling: touch"));
});
