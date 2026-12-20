const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..", "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("Cloudflare Pages sends defense-in-depth browser security headers", () => {
  const headers = read("public/_headers");
  for (const expected of [
    "X-Content-Type-Options: nosniff",
    "X-Frame-Options: DENY",
    "Referrer-Policy: strict-origin-when-cross-origin",
    "Permissions-Policy: camera=(self), microphone=(), geolocation=()",
    "Strict-Transport-Security: max-age=31536000; includeSubDomains",
    "Cross-Origin-Opener-Policy: same-origin",
    "Content-Security-Policy-Report-Only:"
  ]) assert.ok(headers.includes(expected), "missing " + expected);
});

test("setup documentation never instructs users to share privileged Supabase secrets", () => {
  const setup = read("SETUP.md");
  assert.match(setup, /Never send, paste into chat, or commit a Secret key/i);
  assert.match(setup, /GitHub Actions secret named `SUPABASE_SERVICE_KEY`/);
  assert.doesNotMatch(setup, /Send it in our private chat/);
});

test("Wave 6 card library polish improves density, keyboard focus and motion accessibility", () => {
  const css = read("public/app.css");
  assert.match(css, /#panel-cards #cardGrid \.suit-grid[\s\S]*minmax\(104px, 1fr\)/);
  assert.match(css, /focus-visible[\s\S]*outline: 2px solid var\(--gold-soft\)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("deployed app cache versions are aligned after the visual update", () => {
  const html = read("public/index.html");
  const sw = read("public/sw.js");
  assert.match(html, /app\.css\?v=39/);
  assert.match(sw, /tarot-shell-v43/);
  assert.ok(sw.includes('"/app.css?v=39"'));
});
