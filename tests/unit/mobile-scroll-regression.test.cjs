const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("Today reading uses one full-panel vertical scroll surface on mobile", () => {
  const css = read("public/themes.css");
  const mobile = css.slice(css.lastIndexOf("Mobile content scrollers"));
  assert.match(mobile, /\.app > #panel-today:not\(\[hidden\]\)\s*\{[^}]*overflow-y:\s*auto/s);
  assert.match(mobile, /#panel-today #todayDraw\s*\{[^}]*overflow:\s*visible/s);
  assert.doesNotMatch(mobile, /#panel-today #todayDraw\s*\{[^}]*overflow-y:\s*auto/s);
});

test("mobile shell keeps other long content in dedicated touch scrollers", () => {
  const css = read("public/themes.css");
  const mobile = css.slice(css.lastIndexOf("Mobile content scrollers"));
  assert.match(mobile, /html,\s*body[\s\S]*overflow:\s*hidden/);
  assert.match(mobile, /\.app > \.panel:not\(\[hidden\]\)[\s\S]*overflow:\s*hidden/);
  for (const selector of [
    "#panel-journal .book",
    "#panel-guests .profile",
    "#panel-practice #practiceRoot",
    "#panel-astro #astroList",
    "#panel-compat #compatBody",
    "#panel-friends #friendsBody",
    "#panel-meditate .med-frame"
  ]) {
    assert.ok(mobile.includes(selector), selector + " needs a dedicated mobile content area");
  }
  assert.match(mobile, /-webkit-overflow-scrolling:\s*touch/);
  assert.match(mobile, /touch-action:\s*pan-y/);
});

test("card library scrolls independently and uses non-collapsible suit filters with simple sorting", () => {
  const css = read("public/themes.css");
  const js = read("public/app.js");
  const mobile = css.slice(css.lastIndexOf("Mobile content scrollers"));
  assert.match(mobile, /#panel-cards[^}]*overflow-y:\s*auto/s);
  assert.match(js, /data-suit-jump/);
  assert.match(js, /suit-heading/);
  assert.match(js, /cardSort/);
  assert.doesNotMatch(js, /<details class="suit-group"/);
});

test("expanded Today readings and card stage do not become nested mobile scrollers", () => {
  const css = read("public/app.css");
  const mobile = css.slice(css.lastIndexOf("Today expanded reading layout"));
  assert.match(mobile, /#panel-today \.readings\s*\{[^}]*max-height:\s*none\s*!important/s);
  assert.match(mobile, /#panel-today \.readings\s*\{[^}]*overflow:\s*visible\s*!important/s);
  assert.match(mobile, /#panel-today \.quick,\s*#panel-today \.readings\s*\{[^}]*max-height:\s*none\s*!important/s);
  assert.match(mobile, /#panel-today \.stage\s*\{[^}]*max-height:\s*none\s*!important/s);
  assert.match(mobile, /#panel-today \.stage\s*\{[^}]*overflow:\s*visible\s*!important/s);
});

test("Today layout repair invalidates the installed mobile shell and CSS cache", () => {
  const html = read("public/index.html");
  const sw = read("public/sw.js");
  assert.match(html, /app\\.css\\?v=37/);
  assert.match(html, /themes\\.css\\?v=15/);
  assert.match(sw, /VERSION\\s*=\\s*"tarot-shell-v41"/);
  assert.match(sw, /"\\/app\\.css\\?v=37"/);
  assert.match(sw, /"\\/themes\\.css\\?v=15"/);
});
