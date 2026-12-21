const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const css = fs.readFileSync(path.join(root, "public/themes.css"), "utf8");
const mirror = fs.readFileSync(path.join(root, "web/themes.css"), "utf8");
const appearance = fs.readFileSync(path.join(root, "public/appearance.js"), "utf8");
const appearanceMirror = fs.readFileSync(path.join(root, "web/appearance.js"), "utf8");
// Semantic theme contract: every design theme must keep text and card surfaces legible.
const themes = ["celestial","editorial","cosmic","botanical","nocturne","solar","ocean","rosewater"];

function luminance(hex) {
  const rgb = hex.replace("#","").match(/.{2}/g).map(x => parseInt(x,16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(a,b) { const x=luminance(a), y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }

test("all eight design themes define a complete semantic color system", () => {
  for (const theme of themes) {
    const blocks = [...css.matchAll(new RegExp('html\\[data-design-theme="' + theme + '"\\] \\{([^}]+)\\}', "g"))];
    const block = blocks.at(-1);
    assert.ok(block, "missing theme token block: " + theme);
    for (const token of ["--tt-page","--tt-surface","--tt-surface-2","--tt-text","--tt-muted","--tt-accent","--tt-accent-contrast","--tt-border","--tt-card-face-bg","--tt-card-face-text","--tt-modal-bg"]) {
      assert.match(block[1], new RegExp(token + ":\\s*#[0-9a-fA-F]{6}"), theme + " missing " + token);
    }
  }
});

test("each theme's primary and secondary text meet WCAG AA on its page and surface", () => {
  for (const theme of themes) {
    const block = css.split('html[data-design-theme="' + theme + '"] {').slice(-1)[0].split("}")[0];
    const value = name => block.match(new RegExp(name + ":\\s*(#[0-9a-fA-F]{6})"))[1];
    assert.ok(contrast(value("--tt-text"),value("--tt-page")) >= 4.5, theme + " primary text on page");
    assert.ok(contrast(value("--tt-text"),value("--tt-surface")) >= 4.5, theme + " primary text on surface");
    assert.ok(contrast(value("--tt-muted"),value("--tt-page")) >= 4.5, theme + " muted text on page");
    assert.ok(contrast(value("--tt-muted"),value("--tt-surface")) >= 4.5, theme + " muted text on surface");
    assert.ok(contrast(value("--tt-card-face-text"),value("--tt-card-face-bg")) >= 4.5, theme + " card face text");
  }
});

test("all shared app surfaces and controls consume theme tokens instead of fixed legacy colors", () => {
  for (const selector of [".face.front",".face.back",".card",".tile",".modal-card",".tj-modal",".cx-sheet","input,textarea,select",".btn-gold",".btn-ghost",".tab.active",".seg-btn.active",".chip.active"]) {
    assert.ok(css.includes(selector), "missing shared theme rule " + selector);
  }
  assert.match(css,/--text:var\(--tt-text\)/);
  assert.match(css,/background:var\(--tt-card-face-bg\)/);
  assert.match(css,/color:var\(--tt-card-face-text\)/);
  assert.match(css,/data-contrast="high"/);
  assert.match(css,/data-typeface="readable"/);
  assert.match(css,/data-size="xl"/);
});

test("public and web theme stylesheets stay identical", () => assert.equal(css,mirror));

test("new installs inherit each design theme's own colors unless the user chooses an override", () => {
  assert.match(appearance,/accent:"theme",palette:"theme"/);\n  assert.match(appearance,/appearanceVersion !== 2/);\n  assert.match(appearance,/o\\.appearanceVersion = 2/);
  assert.match(appearance,/\["theme","Use theme colors"\]/);
  assert.match(appearance,/\["theme","Theme palette"\]/);
  assert.equal(appearance,appearanceMirror);
});

test("every user-selectable accent keeps white button text at WCAG AA contrast", () => {
  const colors = ["#8c641c","#68509f","#356b4b","#a94d36","#1e687f","#68717d","#8a641c","#98566c","#247f7b","#7056a6","#68717d","#356b4b","#75466f","#285ba5","#a94d36","#267b62"];
  for (const color of colors) assert.ok(contrast("#ffffff",color) >= 4.5, color + " accent button contrast");
});

test("light and dark color modes switch shared surfaces and header text as a unit", () => {
  assert.match(css,/html\\[data-design-theme\\]\\[data-theme="light"\\] \\{/);
  assert.match(css,/html\\[data-design-theme\\]\\[data-theme="dark"\\] \\{/);
  assert.match(css,/--tt-page:#f5f1e8/);
  assert.match(css,/--tt-page:#0d0c14/);
  assert.match(css,/html\\[data-design-theme\\]\\[data-theme\\] \\.header h1/);
  assert.match(css,/html\\[data-design-theme\\]\\[data-theme\\] \\.face\\.front/);
  assert.match(css,/background:var\\(--tt-surface\\)!important/);
});

test("light and dark mode semantic text and card pairs meet WCAG AA", () => {
  const modes = [
    {page:"#f5f1e8",surface:"#fffdf8",text:"#241f2a",muted:"#5b5360",card:"#fffdf8",cardText:"#241f2a"},
    {page:"#0d0c14",surface:"#191724",text:"#f4f0f8",muted:"#c5bdcf",card:"#f2ebdd",cardText:"#241f22"}
  ];
  for (const m of modes) {
    assert.ok(contrast(m.text,m.page)>=4.5);
    assert.ok(contrast(m.text,m.surface)>=4.5);
    assert.ok(contrast(m.muted,m.page)>=4.5);
    assert.ok(contrast(m.muted,m.surface)>=4.5);
    assert.ok(contrast(m.cardText,m.card)>=4.5);
  }
});

test("theme and appearance assets are cache-busted and service-worker mirrors stay synchronized", () => {
  const index = fs.readFileSync(path.join(root, "public/index.html"), "utf8");
  const indexMirror = fs.readFileSync(path.join(root, "web/index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
  const swMirror = fs.readFileSync(path.join(root, "web/sw.js"), "utf8");
  assert.match(index,/themes\\.css\\?v=16/);
  assert.match(index,/appearance\\.js\\?v=26/);
  assert.match(sw,/tarot-shell-v47/);
  assert.match(sw,/themes\\.css\\?v=16/);
  assert.match(sw,/appearance\\.js\\?v=26/);
  assert.equal(index,indexMirror);
  assert.equal(sw,swMirror);
});
