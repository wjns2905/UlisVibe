from pathlib import Path
from playwright.sync_api import sync_playwright

OUT_DIR = Path(__file__).resolve().parent / "assets" / "screens"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main():
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True, channel="chrome")
        except Exception:
            browser = p.chromium.launch(headless=True, channel="msedge")

        page = browser.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5)
        page.goto("http://127.0.0.1:8080/", wait_until="networkidle")
        page.wait_for_function("async () => { await document.fonts.ready; return typeof openEventModal === 'function'; }")
        page.wait_for_timeout(1200)

        # Hide floating chatbot widget during clean UI screen captures
        page.evaluate("""() => {
            const cb = document.getElementById('chatbot-container');
            if (cb) cb.style.display = 'none';
        }""")

        # 1. Project Intro + Survey stats section
        page.locator("#project-intro").scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        page.locator("#project-intro").screenshot(path=str(OUT_DIR / "site_survey.png"))
        print("Saved site_survey.png")

        # 2. Event Hub Top (Ticketbox Spotlight + Pill Bar)
        page.locator("#event-hub").scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT_DIR / "site_event_spotlight.png"))
        print("Saved site_event_spotlight.png")

        # 3. Event Hub Trending + 4-Col Real Events Grid
        page.locator("#filter-event-month").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.evaluate("window.scrollBy(0, -140)")
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT_DIR / "site_events_grid.png"))
        print("Saved site_events_grid.png")

        # 4. Open Event Modal for Real ULIS Hackathon / Chao Ngoai Ngu
        page.evaluate("openEventModal('ev-06')")
        page.wait_for_timeout(700)
        page.screenshot(path=str(OUT_DIR / "site_event_modal.png"))
        print("Saved site_event_modal.png")
        page.evaluate("closeModal()")
        page.wait_for_timeout(300)

        # 5. Club Directory
        page.locator("#club-directory").scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT_DIR / "site_clubs.png"))
        print("Saved site_clubs.png")

        # 6. Cert Hub A1-A2-A3 & DRL Simulator
        page.locator("#cert-hub").scroll_into_view_if_needed()
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT_DIR / "site_cert.png"))
        print("Saved site_cert.png")

        browser.close()
    print("All UI screenshots captured cleanly!")


if __name__ == "__main__":
    main()
