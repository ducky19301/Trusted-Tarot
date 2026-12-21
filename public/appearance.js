/* Trusted Tarot — appearance settings (complete design theme plus accessibility preferences).
   Loaded in <head> so the page paints in the right theme. Saved in this browser (localStorage) only.
   The defaults are the app's original look (dark, gold, moon back, medium text, classic serif, stars on). */
(function (root) {
  "use strict";
  const KEY = "tt-appearance";
  const OPTIONS = {
    designTheme: [["celestial","Celestial Luxe"],["editorial","Mystic Editorial"],["cosmic","Modern Cosmic"],["botanical","Botanical Grimoire"],["nocturne","Nocturne"],["solar","Solar Temple"],["ocean","Moonlit Ocean"],["rosewater","Rosewater Atelier"]],
    theme: [["system","Match device"],["dark","Dark"],["light","Light"]],
    accent: [["theme","Use theme colors"],["gold","Gold"],["rose","Rose"],["teal","Teal"],["violet","Violet"],["silver","Silver"],["emerald","Emerald"],["plum","Plum"],["cobalt","Cobalt"],["coral","Coral"],["mint","Mint"]],
    palette: [["theme","Theme palette"],["classic","Classic"],["twilight","Twilight"],["forest","Forest"],["ember","Ember"],["ocean","Ocean"],["monochrome","Monochrome"]],
    background: [["stars","Starfield"],["nebula","Nebula"],["parchment","Parchment"],["gradient","Soft gradient"],["plain","Minimal"]],
    cardback: [["moon","Moon"],["sun","Sun"],["star","Star"],["botanical","Botanical"],["galaxy","Galaxy"],["constellation","Constellation"],["geometry","Geometry"],["plain","Plain"]],
    size: [["s","Small"],["m","Medium"],["l","Large"],["xl","Extra large"]],
    typeface: [["classic","Classic serif"],["modern","Modern sans"],["readable","Easy-read"],["elegant","Elegant serif"],["mono","Monospace"]],
    density: [["comfortable","Comfortable"],["balanced","Balanced"],["compact","Compact"]],
    corners: [["soft","Soft"],["rounded","Rounded"],["sharp","Square"]],
    contrast: [["standard","Standard"],["high","High contrast"],["soft","Soft contrast"]],
    lineSpacing: [["compact","Compact"],["normal","Normal"],["relaxed","Relaxed"]],
  };
  const DEFAULTS = { appearanceVersion:2, designTheme:"celestial",theme:"dark",accent:"theme",palette:"theme",background:"stars",cardback:"moon",size:"m",typeface:"classic",stars:true,motion:false,density:"comfortable",corners:"soft",contrast:"standard",lineSpacing:"normal" };
  const valid = (k,v) => k === "stars" || k === "motion" ? typeof v === "boolean" : (OPTIONS[k] || []).some(([x]) => x === v);
  function clean(p) {
    // Version 2 replaces the old implicit Gold + Classic defaults with each design theme's native palette.
    if (p && p.appearanceVersion !== 2 && p.accent === "gold" && p.palette === "classic") p = { ...p, accent: "theme", palette: "theme" };
    const o = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS)) {
      if (k === "appearanceVersion") continue;
      if (p && valid(k,p[k])) o[k] = p[k];
    }
    o.appearanceVersion = 2;
    return o;
  }
  function load() { try { return clean(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (_) { return { ...DEFAULTS }; } }
  const mq = root.matchMedia ? root.matchMedia("(prefers-color-scheme: light)") : null;
  function apply(p) {
    p = clean(p); const h = document.documentElement;
    const theme = p.theme === "system" ? (mq && mq.matches ? "light" : "dark") : p.theme;
    Object.assign(h.dataset, { designTheme: p.designTheme, screenLayout: p.designTheme, theme, accent: p.accent, palette: p.palette, background: p.background, cardback: p.cardback, size: p.size, typeface: p.typeface, stars: p.stars ? "on" : "off", motion: p.motion ? "reduce" : "full", density: p.density, corners: p.corners, contrast: p.contrast, lineSpacing: p.lineSpacing });
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = theme === "light" ? "#f6f1e7" : "#07060f";
    return p;
  }
  let cur = apply(load());
  if (mq && mq.addEventListener) mq.addEventListener("change", () => { if (cur.theme === "system") apply(cur); });
  async function syncUp(p) {
    const B = root.TAROT_BACKEND; if (!B || !root.TAROT_APPEARANCE_SYNC) return;
    try { const id = await B.uid(); if (!id) return; await B.sb.from("profiles").update({ prefs: p }).eq("id", id); B.resetProfile(); } catch (_) { /* stays saved on this device */ }
  }
  function preview(draft) {
    cur = apply(clean(draft));
    if (root.TAROT_THEME_LAYOUTS && typeof root.TAROT_THEME_LAYOUTS.apply === "function") root.TAROT_THEME_LAYOUTS.apply();
    return { ...cur };
  }
  function set(patch, opts = {}) {
    cur = apply({ ...cur, ...patch });
    if (root.TAROT_THEME_LAYOUTS && typeof root.TAROT_THEME_LAYOUTS.apply === "function") root.TAROT_THEME_LAYOUTS.apply();
    try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch (_) {}
    if (!opts.local) syncUp(cur);
    return { ...cur };
  }
  // pull from the profile once signed in (profile wins over this device if it has anything saved)
  async function syncDown() {
    const B = root.TAROT_BACKEND; if (!B || !root.TAROT_APPEARANCE_SYNC) return;
    try { const p = await B.profile(); if (p && p.prefs && Object.keys(p.prefs).length) set(clean(p.prefs), { local: true }); } catch (_) {}
  }
  root.TAROT_APPEARANCE = { OPTIONS, DEFAULTS, get: () => ({ ...cur }), set, preview, apply, clean, syncDown, reset: () => set({ ...DEFAULTS }) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(syncDown, 0)); else setTimeout(syncDown, 0);
})(window);
