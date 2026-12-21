#!/usr/bin/env python3
"""Mobile browser smoke/acceptance checks for all nine Trusted Tarot feature routes.

Uses only the in-browser Supabase test double and synthetic test data. It never
contacts the production Supabase project or reads migration/export personal data.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MOCK = (ROOT / "tests" / "mock-supabase.js").read_text()
BASE = "http://127.0.0.1:8097"
SEED = {
    "profile": {"display": "Browser Test", "birth": {"y": 1997, "m": 3, "d": 7}},
    "docs": {
        "entries": [
            {"date": "2026-12-16", "cards": [{"name": "The Star", "orientation": "upright", "source": "digital"}], "spread": "One card"},
            {"date": "2026-12-17", "cards": [{"name": "The Moon", "orientation": "reversed", "source": "digital"}], "spread": "One card"},
            {"date": "2026-12-18", "cards": [{"name": "The Sun", "orientation": "upright", "source": "digital"}], "spread": "One card"}
        ]
    }
}
TABS = ["today", "journal", "compat", "guests", "cards", "practice", "astro", "meditate", "friends"]


def check(condition, message, failures):
    print(("PASS " if condition else "FAIL ") + message)
    if not condition:
        failures.append(message)


def dismiss_habit_sheet(page):
    # The app may show its once-daily reminders sheet during route navigation.
    # Dismiss it through the same visible close control a person would tap.
    close = page.locator('#hbSheet:not([hidden]) button[aria-label="Close"]')
    if close.count() and close.first.is_visible():
        close.first.click()
        page.wait_for_function(
            "() => { const sheet = document.getElementById('hbSheet'); return !sheet || sheet.hidden; }",
            timeout=3000,
        )


def main():
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            service_workers="block",
        )
        context.add_init_script("window.MOCK_SEED = " + json.dumps(SEED) + ";")
        context.add_init_script("try { localStorage.setItem('tt.habits.v1', JSON.stringify({ popup: { on: false }, awardPopups: false })); } catch (e) {}")
        context.route("**/vendor/supabase.js*", lambda route: route.fulfill(
            status=200, content_type="text/javascript", body=MOCK
        ))
        context.route("https://fonts.googleapis.com/**", lambda route: route.abort())
        context.route("https://fonts.gstatic.com/**", lambda route: route.abort())
        page = context.new_page()
        page_errors = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept())
        page.goto(BASE + "/#today")
        page.wait_for_url("**/login**", timeout=8000)
        page.fill("#un", "natalie")
        page.fill("#pw", "test-password-1")
        page.click("#go")
        page.wait_for_url("**/#today", timeout=8000)
        page.wait_for_selector("#panel-today", state="visible", timeout=8000)
        check(page.locator("#panel-today").is_visible(), "synthetic account reaches Today", failures)

        # Visit every existing feature route and verify its actual tab/panel state.
        for tab in TABS:
            dismiss_habit_sheet(page)
            tab_button = page.locator(f'[data-tab="{tab}"]')
            if tab in {"compat", "guests", "astro", "meditate", "friends"}:
                page.locator("#moreBtn").click()
                menu_item = page.locator(f'[data-goto="{tab}"]')
                check(menu_item.is_visible(), f"{tab}: reachable from the mobile More menu", failures)
                menu_item.click()
            else:
                tab_button.click()
            dismiss_habit_sheet(page)
            panel = page.locator(f"#panel-{tab}")
            page.wait_for_function(
                "(id) => { const p = document.getElementById(id); return p && !p.hidden; }",
                arg=f"panel-{tab}",
                timeout=5000,
            )
            selected = page.locator(f'[data-tab="{tab}"]').get_attribute("aria-selected")
            dims = page.evaluate("""() => ({
              viewport: document.documentElement.clientWidth,
              content: document.documentElement.scrollWidth,
              panel: [...document.querySelectorAll('.panel')].find(p => !p.hidden)?.id || null
            })""")
            check(panel.is_visible(), f"{tab}: panel becomes visible", failures)
            check(selected == "true", f"{tab}: navigation exposes selected state", failures)
            check(dims["content"] <= dims["viewport"], f"{tab}: no horizontal overflow at 390px", failures)
            check(dims["panel"] == f"panel-{tab}", f"{tab}: only the requested feature panel is active", failures)

        # Settings must apply every customization on tap, preview without saving, and persist only on Save.
        gear = page.locator("#tjGear")
        check(gear.is_visible(), "Settings gear is available after sign-in", failures)
        gear.click()
        page.wait_for_selector(".tj-modal", state="visible", timeout=5000)
        for selector in [
            '[data-ap="accent"][data-v="emerald"]',
            '[data-ap="palette"][data-v="forest"]',
            '[data-ap="background"][data-v="nebula"]',
            '[data-ap="cardback"][data-v="constellation"]',
            '[data-ap="typeface"][data-v="mono"]',
            '[data-ap="size"][data-v="xl"]',
            '[data-ap="density"][data-v="compact"]',
            '[data-ap="corners"][data-v="rounded"]',
            '[data-ap="contrast"][data-v="high"]',
            '[data-ap="lineSpacing"][data-v="relaxed"]',
            '[data-design-theme="botanical"]'
        ]:
            page.locator(selector).click()
        preview = page.evaluate("""() => ({
          accent: document.documentElement.dataset.accent,
          palette: document.documentElement.dataset.palette,
          background: document.documentElement.dataset.background,
          cardback: document.documentElement.dataset.cardback,
          typeface: document.documentElement.dataset.typeface,
          size: document.documentElement.dataset.size,
          density: document.documentElement.dataset.density,
          corners: document.documentElement.dataset.corners,
          contrast: document.documentElement.dataset.contrast,
          lineSpacing: document.documentElement.dataset.lineSpacing,
          designTheme: document.documentElement.dataset.designTheme,
          screenLayout: document.documentElement.dataset.screenLayout
        })""")
        check(preview["accent"] == "emerald" and preview["typeface"] == "mono",
              "accent color and typeface buttons immediately update the live preview", failures)
        check(preview["designTheme"] == "botanical" and preview["screenLayout"] == "editorial",
              "new design themes apply their palette and supported screen composition", failures)
        check(all(preview[k] == v for k, v in {
            "palette": "forest", "background": "nebula", "cardback": "constellation",
            "size": "xl", "density": "compact", "corners": "rounded",
            "contrast": "high", "lineSpacing": "relaxed"
        }.items()), "palette, background, card back, size, spacing and readability controls all respond", failures)
        save = page.locator("[data-save-theme]").first
        check(not save.is_disabled(), "Save theme enables after appearance changes", failures)
        save.click()
        persisted = page.evaluate("() => JSON.parse(localStorage.getItem('tt-appearance') || '{}')")
        check(persisted.get("accent") == "emerald" and persisted.get("typeface") == "mono"
              and persisted.get("designTheme") == "botanical",
              "Save theme persists the selected appearance preferences", failures)
        page.locator('[data-ap="accent"][data-v="plum"]').click()
        page.locator("[data-discard-theme]").click()
        restored = page.evaluate("() => document.documentElement.dataset.accent")
        check(restored == "emerald", "Discard changes restores the last saved appearance", failures)
        page.locator("#st-close").click()
        page.wait_for_selector(".tj-modal", state="detached", timeout=5000)

        # Past-reading tie-in choices must identify each reading, not just expose an unlabeled toggle.
        page.locator('[data-tab="journal"]').click()
        page.wait_for_function("() => document.querySelectorAll('#jDates .date-chip').length >= 3", timeout=5000)
        page.locator("#jDates .date-chip").first.click()
        page.wait_for_function("() => document.querySelectorAll('#cohJournal [data-coh-ex]').length >= 2", timeout=5000)
        tiein_rows = page.locator("#cohJournal .coh-pk")
        check(tiein_rows.count() >= 2, "Journal offers earlier synthetic readings for tie-in", failures)
        tiein_text = " ".join(tiein_rows.all_text_contents())
        check("Dec 16" in tiein_text and "The Star" in tiein_text and "Dec 17" in tiein_text and "The Moon" in tiein_text,
              "each past-reading toggle visibly identifies its date and cards", failures)
        check(all(tiein_rows.nth(i).inner_text().strip() for i in range(tiein_rows.count())),
              "no past-reading toggle is visually blank", failures)
        check(tiein_rows.locator(".coh-pk-details").count() == tiein_rows.count(),
              "each past-reading toggle has a separate visible reading description", failures)
        check(tiein_rows.locator(".coh-pk-state").count() == tiein_rows.count(),
              "each past-reading toggle states whether that reading is included", failures)
        tiein_rows.first.locator("input").uncheck()
        page.wait_for_timeout(100)
        toggle_state = page.evaluate("() => document.querySelector('#cohJournal .coh-pk-state')?.textContent.trim()")
        check(toggle_state == "Excluded",
              "changing a past-reading toggle updates its visible state", failures)
        page.reload()
        page.wait_for_function("() => !!document.querySelector('#cohJournal .coh-pk-state')", timeout=5000)
        page.wait_for_timeout(100)
        persisted_state = page.evaluate("() => document.querySelector('#cohJournal .coh-pk-state')?.textContent.trim()")
        check(persisted_state == "Excluded",
              "past-reading inclusion choice persists after reload", failures)

        # Check the narrow layout at a smaller phone width too.
        page.set_viewport_size({"width": 320, "height": 740})
        page.locator('[data-tab="today"]').click()
        page.wait_for_timeout(150)
        narrow = page.evaluate("() => ({w: document.documentElement.clientWidth, s: document.documentElement.scrollWidth})")
        check(narrow["s"] <= narrow["w"], "Today remains within a 320px phone viewport", failures)

        # Verify the app can return to a saved route after a reload without losing auth.
        page.locator('[data-tab="journal"]').click()
        page.wait_for_timeout(150)
        page.reload()
        page.wait_for_timeout(700)
        check(page.locator("#panel-journal").is_visible(), "authenticated Journal route survives reload", failures)
        check("/login" not in page.url, "reload retains the synthetic signed-in session", failures)
        check(not page_errors, "no uncaught browser exceptions: " + "; ".join(page_errors[:3]), failures)
        context.close()
        browser.close()

    print(f"\n{len(failures)} FAILED: {failures}" if failures else "\nall nine feature-route browser checks passed")
    raise SystemExit(1 if failures else 0)


if __name__ == "__main__":
    main()
