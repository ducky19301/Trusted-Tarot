/* Trusted Tarot — Settings sheet (Appearance + My chart). Private app: no account settings here; nothing leaves this browser.
   Appearance values come from appearance.js (window.TAROT_APPEARANCE). */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const clone = (v) => ({ ...v });
  let saved = null, draft = null, back = null, previousFocus = null, statusTimer = null;
  const isDirty = () => !!saved && Object.keys(saved).some((k) => saved[k] !== draft[k]);
  const saveButtons = () => back && back.querySelectorAll("[data-save-theme]");
  function announce(message) {
    const live = $("#st-status", back);
    if (live) live.textContent = message;
  }
  function syncControls() {
    if (!back) return;
    back.querySelectorAll("[data-design-theme]").forEach((b) => {
      const on = draft.designTheme === b.dataset.designTheme;
      b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1;
      const check = b.querySelector(".tj-design-check"); if (check) check.textContent = on ? "✓" : "";
    });
    back.querySelectorAll("[data-ap]").forEach((b) => {
      const on = draft[b.dataset.ap] === b.dataset.v;
      b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1;
    });
    back.querySelectorAll("[data-apc]").forEach((el) => { el.checked = !!draft[el.dataset.apc]; });
    const dirty = isDirty();
    back.querySelectorAll("[data-save-theme]").forEach((b) => { b.disabled = !dirty; b.textContent = dirty ? "Save theme" : "Theme saved"; });
    const discard = $("[data-discard-theme]", back); if (discard) discard.disabled = !dirty;
    const preview = $("#st-preview", back); if (preview) preview.textContent = `Preview: ${draft.size === "xl" ? "extra-large" : draft.size} text · ${draft.density} spacing · ${draft.typeface === "readable" ? "easy-read" : draft.typeface === "modern" ? "modern sans" : "classic serif"}`;
    const unsaved = $("#st-unsaved", back); if (unsaved) unsaved.hidden = !dirty;
  }
  function appearanceHTML() {
    const AP = window.TAROT_APPEARANCE; if (!AP) return "";
    const O = AP.OPTIONS;
    const seg = (k, label) => `<div class="tj-setting"><div class="tj-setting-label">${label}</div><div class="tj-seg" role="radiogroup" aria-label="${label}">${O[k].map(([v, t]) =>
      `<button type="button" role="radio" aria-checked="${draft[k] === v}" tabindex="${draft[k] === v ? 0 : -1}" class="tj-opt${draft[k] === v ? " on" : ""}" data-ap="${k}" data-v="${v}">${k === "accent" ? `<i class="tj-sw sw-${v}" aria-hidden="true"></i>` : ""}${t}</button>`).join("")}</div></div>`;
    const tog = (k, label, help) => `<label class="tj-check"><input type="checkbox" data-apc="${k}" ${draft[k] ? "checked" : ""} aria-describedby="st-help-${k}"> <span>${label}<small id="st-help-${k}">${help}</small></span></label>`;
    const designThemes = [
      ["celestial","Celestial Luxe","Midnight velvet, antique gold and lunar engraving","✦","celestial"],
      ["editorial","Mystic Editorial","Warm parchment, ink and archival details","☾","editorial"],
      ["cosmic","Modern Cosmic","Jewel tones, vivid planets and zodiac geometry","☼","cosmic"],
      ["botanical","Botanical Grimoire","Deep evergreen, moss and illustrated botanicals","❧","botanical"],
      ["nocturne","Nocturne","Ink-black surfaces, silver light and quiet contrast","✧","nocturne"],
      ["solar","Solar Temple","Warm terracotta, sunlit amber and sacred geometry","☀","solar"],
      ["ocean","Moonlit Ocean","Deep blue, sea glass and luminous tides","≈","ocean"],
      ["rosewater","Rosewater Atelier","Dusty rose, soft mauve and delicate metallics","❀","rosewater"]
    ];
    const designPicker = `<div class="tj-design-picker" role="radiogroup" aria-label="Design style">${designThemes.map(([v, name, desc, glyph, cls]) =>
      `<button type="button" role="radio" aria-checked="${draft.designTheme === v}" tabindex="${draft.designTheme === v ? 0 : -1}" class="tj-design-card ${cls}${draft.designTheme === v ? " on" : ""}" data-design-theme="${v}">
        <span class="tj-design-art" aria-hidden="true">${glyph}<i></i><b></b></span>
        <span class="tj-design-copy"><strong>${name}</strong><small>${desc}</small></span>
        <span class="tj-design-check" aria-hidden="true">${draft.designTheme === v ? "✓" : ""}</span>
      </button>`).join("")}</div>`;
    return `<div class="tj-sec" id="st-look"><h3>Design style</h3><p class="tj-why">Choose a visual style. Your preview updates immediately, but changes are not saved until you select Save theme.</p>
      <div class="tj-save-row"><button class="tj-btn pri" id="save-theme-top" type="button" data-save-theme disabled>Theme saved</button><span class="tj-save-note">Available here and at the bottom.</span></div>
      ${designPicker}
      <div class="tj-subsettings"><h3>Personalize your display</h3>
      <div class="tj-setting-group"><h4>Color and atmosphere</h4>
      ${seg("theme","Color mode")} ${seg("palette","Color palette")} ${seg("accent","Accent color")} ${seg("background","Background style")}
      </div><div class="tj-setting-group"><h4>Cards and typography</h4>
      ${seg("cardback","Card back")} ${seg("typeface","Typeface")} ${seg("size","Text size")}
      </div><div class="tj-setting-group"><h4>Layout and readability</h4>
      ${seg("density","Content spacing")} ${seg("corners","Corner style")} ${seg("contrast","Contrast")} ${seg("lineSpacing","Line spacing")}
      </div>
      <div class="tj-live-preview" id="st-preview" aria-live="polite"></div>
      <div class="tj-access-group"><h4>Comfort and accessibility</h4>
      ${tog("stars", "Starfield background", "Turn decorative stars on or off.")}${tog("motion", "Reduce motion", "Minimizes animated transitions and movement throughout the app.")}</div>
      <div class="tj-btns"><button class="tj-btn" id="st-lookreset" type="button">Reset appearance</button><button class="tj-btn" type="button" data-discard-theme disabled>Discard changes</button></div>
      <div class="tj-save-row tj-save-bottom"><button class="tj-btn pri" id="save-theme-bottom" type="button" data-save-theme disabled>Theme saved</button><span class="tj-save-note">Saves this complete look on this device and syncs to your account when available.</span></div>
      <p class="tj-status" id="st-status" role="status" aria-live="polite"></p><p class="tj-unsaved" id="st-unsaved" hidden>You have unsaved appearance changes.</p></div></div>`;
  }
  function previewDraft() {
    const AP = window.TAROT_APPEARANCE; if (!AP) return;
    AP.preview(draft); syncControls();
  }
  function discardDraft() {
    draft = clone(saved); previewDraft(); announce("Unsaved changes discarded. Your saved theme is restored.");
  }
  function saveDraft() {
    const AP = window.TAROT_APPEARANCE; if (!AP || !isDirty()) return;
    saved = clone(AP.set(draft)); draft = clone(saved); syncControls();
    announce("Theme saved on this device. Account sync will happen when available.");
  }
  function showCloseChoice(close) {
    const old = $("#st-close-choice", back); if (old) old.remove();
    const panel = document.createElement("div"); panel.id = "st-close-choice"; panel.className = "tj-close-choice";
    panel.setAttribute("role", "alertdialog"); panel.setAttribute("aria-labelledby", "st-close-title");
    panel.innerHTML = `<h3 id="st-close-title">Save your changes?</h3><p>You have a theme preview that has not been saved.</p><div class="tj-btns"><button class="tj-btn pri" type="button" data-close-save>Save and close</button><button class="tj-btn" type="button" data-close-discard>Discard and close</button><button class="tj-btn" type="button" data-close-keep>Keep editing</button></div>`;
    $(".tj-modal", back).appendChild(panel);
    $("[data-close-save]", panel).onclick = () => { saveDraft(); close(); };
    $("[data-close-discard]", panel).onclick = () => { discardDraft(); close(); };
    $("[data-close-keep]", panel).onclick = () => panel.remove();
    $("[data-close-save]", panel).focus();
  }
  function wire(box, close) {
    const AP = window.TAROT_APPEARANCE; if (!AP) return;
    // Bind each control directly. These buttons are created once per Settings open,
    // so direct listeners are predictable on both desktop and mobile Safari.
    box.querySelectorAll("[data-design-theme]").forEach((button) => {
      button.addEventListener("click", () => {
        draft.designTheme = button.dataset.designTheme;
        previewDraft();
      });
    });
    box.querySelectorAll("[data-ap]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.ap, value = button.dataset.v;
        if (!AP.OPTIONS[key] || !AP.OPTIONS[key].some(([allowed]) => allowed === value)) return;
        draft[key] = value;
        previewDraft();
      });
    });
    box.querySelectorAll("[data-apc]").forEach((input) => {
      input.addEventListener("change", () => {
        draft[input.dataset.apc] = input.checked;
        previewDraft();
      });
    });
    box.querySelectorAll("[data-save-theme]").forEach((button) => button.addEventListener("click", saveDraft));
    box.querySelectorAll("[data-discard-theme]").forEach((button) => button.addEventListener("click", discardDraft));
    const reset = $("#st-lookreset", box);
    if (reset) {
      reset.setAttribute("aria-label", "Preview default appearance; save to apply");
      reset.addEventListener("click", () => {
        draft = clone(AP.DEFAULTS);
        previewDraft();
        announce("Default appearance previewed. Save theme to keep it.");
      });
    }
    box.addEventListener("keydown", (e) => {
      const target = e.target instanceof Element ? e.target : e.target && e.target.parentElement;
      const radio = target && target.closest('[role="radio"]');
      if (!radio || !["ArrowRight","ArrowDown","ArrowLeft","ArrowUp","Home","End"].includes(e.key)) return;
      const group = radio.closest('[role="radiogroup"]'); const radios = [...group.querySelectorAll('[role="radio"]')];
      let i = radios.indexOf(radio);
      if (e.key === "Home") i = 0; else if (e.key === "End") i = radios.length - 1;
      else i = (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + radios.length) % radios.length;
      e.preventDefault(); radios[i].focus(); radios[i].click();
    });
    box.querySelectorAll("[data-close-request]").forEach((button) => button.onclick = close);
  }
  async function myChart() {
    try { const r = await fetch("/api/profile/birth", { cache: "no-store" }); const j = r.ok ? await r.json() : null; const b = j && j.birth;
      if (!b || !b.y) return `<p class="tj-why">No birth details saved yet.</p>`;
      const t = b.hour != null ? ` · ${pad(b.hour % 12 || 12)}:${pad(b.minute || 0)} ${b.hour < 12 ? "AM" : "PM"}` : "";
      return `<p class="tj-me"><b>${esc(j.name || "")}</b> · ${esc(new Date(Date.UTC(b.y, b.m - 1, b.d)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }))}${t}${b.place ? " · " + esc(b.place) : ""} <span aria-label="locked">🔒</span></p>
        <p class="tj-why">Used as Person 1 in Compatibility and for your daily horoscope.</p>`;
    } catch (_) { return `<p class="tj-why">Couldn’t load your birth details right now.</p>`; }
  }
  async function journalSettings(box) {
    const host = $("#st-journal", box);
    if (!host) return;
    host.innerHTML = '<p class="tj-why">Loading your saved readings…</p>';
    try {
      const entries = await window.TarotApp.api("/api/entries");
      const rows = [...entries].sort((a,b) => b.date.localeCompare(a.date));
      host.innerHTML = rows.length ? rows.map(day => `
        <div class="tj-reading-row">
          <div><b>${esc(new Date(day.date + "T12:00:00").toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"}))}</b>
          <small>${(day.cards||[]).length} card${(day.cards||[]).length===1?"":"s"} · ${esc((day.cards||[]).map(c=>c.name).join(", "))}</small></div>
          <button type="button" class="tj-btn tj-danger" data-delete-entry="${esc(day.date)}">Delete</button>
        </div>`).join("") : '<p class="tj-why">No saved readings yet.</p>';
      host.querySelectorAll("[data-delete-entry]").forEach(btn => btn.onclick = async () => {
        const date = btn.dataset.deleteEntry;
        if (!confirm("Delete this journal reading and its saved photos? This cannot be undone.")) return;
        btn.disabled = true;
        try {
          await window.TarotApp.api("/api/entries/" + encodeURIComponent(date) + "/delete", {date});
          document.dispatchEvent(new CustomEvent("tarot:reading-deleted"));
          await journalSettings(box);
        } catch (e) { btn.disabled = false; alert("Could not delete reading: " + e.message); }
      });
    } catch (e) { host.innerHTML = '<p class="tj-why">Could not load readings: ' + esc(e.message) + '</p>'; }
  }
  async function deleteAccount(box) {
    const button = $("#st-delete-account", box);
    if (!confirm("Permanently delete your Trusted Tarot account, journal, profile and saved app data? This cannot be undone.")) return;
    const phrase = prompt('Type DELETE to confirm permanent account deletion.');
    if (phrase !== "DELETE") return;
    button.disabled = true; button.textContent = "Deleting…";
    try {
      const B = window.TAROT_BACKEND;
      if (!B || !B.sb) throw new Error("Account service is unavailable.");
      const {data:{user},error:userError} = await B.sb.auth.getUser();
      if (userError || !user) throw new Error("Please sign in again before deleting your account.");
      const bucket = B.sb.storage.from("uploads");
      const folder = user.id + "/uploads";
      const {data:files,error:listError} = await bucket.list(folder,{limit:1000});
      if (listError) throw listError;
      if (files && files.length) {
        const {error:removeError} = await bucket.remove(files.filter(f=>f.name).map(f=>folder+"/"+f.name));
        if (removeError) throw removeError;
      }
      const {error} = await B.sb.rpc("delete_my_account");
      if (error) throw error;
      await B.sb.auth.signOut();
      location.replace("/signup?account_deleted=1");
    } catch (e) {
      button.disabled = false; button.textContent = "Permanently delete account";
      alert("Account deletion could not be completed: " + e.message + (String(e.message||"").includes("delete_my_account") ? "\n\nThe latest database schema must be applied in Supabase first." : ""));
    }
  }
  async function open() {
    const AP = window.TAROT_APPEARANCE; if (!AP || back) return;
    previousFocus = document.activeElement; saved = clone(AP.get()); draft = clone(saved);
    back = document.createElement("div"); back.className = "tj-back";
    back.innerHTML = `<div class="tj-modal" role="dialog" aria-modal="true" aria-labelledby="st-h" tabindex="-1"><p class="tj-step">Settings</p><h2 id="st-h">Look and feel</h2>
      ${appearanceHTML()}
      <div class="tj-sec"><h3>My chart</h3><div id="st-chart"><p class="tj-why">Loading…</p></div></div>
      <div class="tj-sec tj-journal-settings"><h3>Journal readings</h3><p class="tj-why">Delete individual saved readings here. This also removes their saved spread photos.</p><div id="st-journal"><p class="tj-why">Loading…</p></div></div>
      <div class="tj-sec tj-account-danger"><h3>Account</h3><p class="tj-why">Permanently delete your account and its saved data. This action cannot be undone.</p><button class="tj-btn tj-danger" id="st-delete-account" type="button">Permanently delete account</button></div>
      <div class="tj-btns"><button class="tj-btn pri" id="st-close" type="button">Done</button></div></div>`;
    document.body.appendChild(back);
    const modal = $(".tj-modal", back);
    const close = () => {
      if (isDirty()) { showCloseChoice(close); return; }
      back.remove(); back = null; document.removeEventListener("keydown", key);
      if (previousFocus && previousFocus.focus) previousFocus.focus();
    };
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !back) return;
      const items = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    back.addEventListener("click", (e) => { if (e.target === back) close(); });
    $("#st-close", back).onclick = close;
    wire(back, close); syncControls(); AP.preview(draft);
    setTimeout(() => ($("#save-theme-top", back) || modal).focus(), 0);
    $("#st-chart", back).innerHTML = await myChart();
    await journalSettings(back);
    $("#st-delete-account", back).onclick = () => deleteAccount(back);
  }
  function addGear() {
    const h = document.querySelector(".header"); if (!h || document.getElementById("tjGear")) return;
    const g = document.createElement("button"); g.type = "button"; g.id = "tjGear"; g.className = "tj-gear"; g.setAttribute("aria-label", "Settings");
    g.innerHTML = `<span aria-hidden="true">⚙︎</span> Settings`; g.onclick = open; h.appendChild(g);
  }
  window.TAROT_SETTINGS = { open };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addGear); else addGear();
})();
