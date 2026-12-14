#!/usr/bin/env python3
"""Isolated browser regression checks for the login and signup pages.

Uses the repository's in-browser Supabase test double and synthetic accounts only.
No production credentials or Supabase project are contacted.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MOCK = (ROOT / "tests" / "mock-supabase.js").read_text()
BASE = "http://127.0.0.1:8097"
USER_ID = "22222222-2222-2222-2222-222222222222"
EMAIL = "browser_test@users.trustedtarot.app"
PASSWORD = "browser-test-password"

DB = {
    "users": [{"id": USER_ID, "email": EMAIL, "password": PASSWORD}],
    "profiles": [{"id": USER_ID, "username": "browser_test", "display": "Browser Test",
                  "birth": None, "is_owner": False, "invite_token": "inv-browser-test"}],
    "docs": [], "files": {}, "friendships": [], "requests": [], "shares": [], "session": None,
}

def check(condition, message, failures):
    print(("PASS " if condition else "FAIL ") + message)
    if not condition:
        failures.append(message)

def open_probe(page):
    page.route("**/__test__/signed-in", lambda route: route.fulfill(
        status=200, content_type="text/html",
        body="<main id='signed-in'>Synthetic test destination</main>"
    ))

def install_mock(context):
    context.add_init_script("if (!localStorage.getItem('mock-sb-db')) localStorage.setItem('mock-sb-db', " + json.dumps(json.dumps(DB)) + ");")
    context.route("**/vendor/supabase.js*", lambda route: route.fulfill(
        status=200, content_type="text/javascript", body=MOCK
    ))
    context.route("https://fonts.googleapis.com/**", lambda route: route.abort())
    context.route("https://fonts.gstatic.com/**", lambda route: route.abort())

def main():
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        mobile = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        install_mock(mobile)
        page = mobile.new_page()
        open_probe(page)
        page.goto(BASE + "/login?next=%2F__test__%2Fsigned-in")
        page.wait_for_selector("#f")

        dimensions = page.evaluate("""() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
          usernameHeight: document.querySelector('#un').getBoundingClientRect().height,
          passwordHeight: document.querySelector('#pw').getBoundingClientRect().height,
          buttonHeight: document.querySelector('#go').getBoundingClientRect().height
        })""")
        check(dimensions["content"] <= dimensions["viewport"], "mobile login has no horizontal overflow", failures)
        check(min(dimensions["usernameHeight"], dimensions["passwordHeight"], dimensions["buttonHeight"]) >= 48,
              "mobile login controls remain comfortably tappable", failures)

        page.fill("#un", "browser_test")
        page.fill("#pw", "incorrect-password")
        page.click("#go")
        page.wait_for_function("document.querySelector('#err').textContent.length > 0")
        check("don’t match" in page.inner_text("#err"), "invalid credentials show a clear error", failures)
        check(not page.locator("#go").is_disabled(), "sign-in button recovers after a failed attempt", failures)
        check(page.evaluate("JSON.parse(localStorage.getItem('mock-sb-db')).session") is None,
              "failed sign-in does not create a session", failures)

        page.fill("#pw", PASSWORD)
        page.click("#go")
        page.wait_for_url("**/__test__/signed-in")
        check(page.locator("#signed-in").is_visible(), "valid synthetic account reaches the requested destination", failures)
        session = page.evaluate("JSON.parse(localStorage.getItem('mock-sb-db')).session")
        check(session and session["user"]["email"] == EMAIL, "successful sign-in persists the synthetic session", failures)

        page.goto(BASE + "/login?next=%2F__test__%2Fsigned-in")
        page.wait_for_url("**/__test__/signed-in")
        check(page.locator("#signed-in").is_visible(), "existing session skips the login form and resumes the destination", failures)
        mobile.close()

        # Exercise the real static app shell with the same synthetic auth/storage boundary.
        app_context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block")
        install_mock(app_context)
        app_context.add_init_script("try { if (!localStorage.getItem('tt.habits.v1')) localStorage.setItem('tt.habits.v1', JSON.stringify({popup:{on:false}, awardPopups:false})); } catch (_) {}")
        app = app_context.new_page()
        app.goto(BASE + "/login?next=%2F%23today")
        app.fill("#un", "browser_test")
        app.fill("#pw", PASSWORD)
        app.click("#go")
        app.wait_for_url("**/#today", timeout=10000)
        app.wait_for_function('window.TarotApp && window.TarotApp.S && window.TarotApp.S.dataReady', timeout=20000)
        app.wait_for_timeout(300)
        draw_state = app.evaluate("""() => {
          const s = window.TarotApp.S;
          return {drawn:s.drawn.length, cards:s.cards.length, todayView:s.todayView, source:s.src,
            todayDrawHidden:document.querySelector('#todayDraw').hidden,
            digitalControlsHidden:document.querySelector('#digitalControls').hidden,
            drawHidden:document.querySelector('#drawBtn').hidden,
            redrawHidden:document.querySelector('#redrawBtn').hidden, hash:location.hash};
        }""")
        print("APP DRAW STATE", draw_state, flush=True)
        if draw_state["redrawHidden"] is False:
            app.click("#redrawBtn")
            app.wait_for_timeout(200)
        app.wait_for_function("!document.querySelector('#drawBtn').hidden && !document.querySelector('#drawBtn').disabled", timeout=10000)
        app_size = app.evaluate("() => ({width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth})")
        check(app_size["scroll"] <= app_size["width"], "authenticated app shell has no mobile horizontal overflow", failures)

        app.click("#drawBtn")
        app.wait_for_selector("#whoSheet", state="visible", timeout=5000)
        app.click("#whoSheet [data-me]")
        app.wait_for_timeout(900)
        app.click("button.flip[data-i='0']")
        app.wait_for_timeout(1000)
        check(app.locator("#modal").is_visible(), "first card flip opens its reading detail", failures)
        app.keyboard.press("Escape")
        app.wait_for_timeout(250)
        if app.locator("#modal").is_visible():
            app.evaluate("document.getElementById('modal').hidden = true")
        spread_option = app.locator("[data-count='3']")
        if spread_option.count():
            app.once("dialog", lambda dialog: dialog.accept())
            spread_option.first.click()
            app.wait_for_function("!document.querySelector('#drawBtn').hidden && !document.querySelector('#drawBtn').disabled", timeout=10000)
            app.click("#drawBtn")
            app.wait_for_selector("#whoSheet", state="visible", timeout=5000)
            app.click("#whoSheet [data-me]")
            app.wait_for_timeout(700)
            for card_index in (0, 1, 2):
                selector = f"button.flip[data-i='{card_index}']:not(.flipped)"
                if app.locator(selector).count():
                    app.click(selector)
                    app.wait_for_timeout(500)
                    if app.locator("#modal").is_visible():
                        app.keyboard.press("Escape")
                        app.wait_for_timeout(150)
            check(app.locator("button.flip.flipped").count() >= 3, "three-card spread supports flipping each card", failures)
        else:
            check(app.locator("button.flip.flipped").count() >= 1, "single-card draw supports flipping a card", failures)

        saved = app.evaluate("""async () => {
          const response = await fetch('/api/entries', {
            method: 'POST', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({
              cards: [{id:'ar00', orientation:'upright'}],
              spreadLabels: ['Past'], note: 'Browser persistence check'
            })
          });
          const payload = await response.json();
          const entries = await (await fetch('/api/entries')).json();
          return {status: response.status, payload, entries};
        }""")
        check(saved["status"] == 200 and any(
            (e.get("notes") or "").includes("Browser persistence check") and e.get("cards")
            for e in saved["entries"]
        ), "journal entry saves through the app backend", failures)
        app.reload()
        app.wait_for_function("window.TarotApp && window.TarotApp.S && window.TarotApp.S.dataReady", timeout=20000)
        app.wait_for_function("!document.querySelector('#todaySaved').hidden", timeout=15000)
        persisted = app.evaluate("""async () => {
          const entries = await (await fetch('/api/entries')).json();
          return entries.some(e => (e.notes || '').includes('Browser persistence check') &&
                                   (e.cards || []).some(c => c.name === 'The Fool'));
        }""")
        check(persisted, "journal entry remains after a full page reload", failures)
        app.evaluate("location.hash='journal'")
        app.wait_for_timeout(900)
        check(app.locator("#panel-journal").is_visible(), "Journal tab opens after saved data is reloaded", failures)
        app_context.close()

        signup_context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        install_mock(signup_context)
        signup = signup_context.new_page()
        open_probe(signup)
        signup.goto(BASE + "/signup?next=%2F__test__%2Fsigned-in")
        signup.fill("#dn", "New Test User")
        signup.fill("#un", "new_test_user")
        signup.fill("#pw", "new-browser-test-password")
        signup.fill("#pw2", "new-browser-test-password")
        signup.click("#go")
        signup.wait_for_url("**/__test__/signed-in")
        new_db = signup.evaluate("JSON.parse(localStorage.getItem('mock-sb-db'))")
        check(any(u["email"] == "new_test_user@users.trustedtarot.app" for u in new_db["users"]),
              "signup creates a new synthetic user", failures)
        check(new_db["session"] and new_db["session"]["user"]["email"] == "new_test_user@users.trustedtarot.app",
              "signup creates a persistent signed-in session", failures)
        signup_context.close()
        browser.close()

    print(f"\\n{len(failures)} FAILED" if failures else "\\nall isolated login browser checks passed")
    raise SystemExit(1 if failures else 0)

if __name__ == "__main__":
    main()
