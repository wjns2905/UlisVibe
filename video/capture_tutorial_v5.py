import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

OUT_DIR = Path(__file__).resolve().parent / "assets" / "screens_v5"
OUT_DIR.mkdir(parents=True, exist_ok=True)
META_OUT = Path(__file__).resolve().parent / "tutorial_states.json"

BASE_URL = "http://127.0.0.1:8080/"
W, H = 1920, 1080


def save_webp(page, name: str, full_page: bool = False):
    tmp_png = OUT_DIR / f"{name}.png"
    out_webp = OUT_DIR / f"{name}.webp"
    page.screenshot(path=str(tmp_png), full_page=full_page)
    with Image.open(tmp_png) as im:
        im.save(out_webp, "WEBP", quality=92, method=4)
    tmp_png.unlink(missing_ok=True)
    return f"./assets/screens_v5/{name}.webp"


def get_rect(page, selector: str):
    return page.evaluate(
        """(sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            x: Math.round(r.left),
            y: Math.round(r.top),
            w: Math.round(r.width),
            h: Math.round(r.height),
            cx: Math.round(r.left + r.width / 2),
            cy: Math.round(r.top + r.height / 2)
          };
        }""",
        selector,
    )


def main():
    states = {}
    coords = {}

    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(headless=True, channel="chrome")
        except Exception:
            browser = p.chromium.launch(headless=True, channel="msedge")

        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_timeout(1200)

        # Hide floating chatbot button cleanly so tutorial cursor/zoom focuses cleanly on UI
        page.add_style_tag(content="""
          #vibe-chatbot-wrapper { display: none !important; }
          * { scroll-behavior: auto !important; }
        """)

        # -----------------------------------------------------
        # BEAT 0: HOME TAB
        # -----------------------------------------------------
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(400)
        coords["nav_events"] = get_rect(page, '#desktop-main-nav [data-tab-target="events"]')
        coords["nav_clubs"] = get_rect(page, '#desktop-main-nav [data-tab-target="clubs"]')
        coords["nav_cert"] = get_rect(page, '#desktop-main-nav [data-tab-target="cert"]')
        coords["header_search"] = get_rect(page, "#header-search-input")
        coords["hero_btn_events"] = get_rect(page, '#hero a[href="#event-hub"]')
        states["home_top"] = save_webp(page, "home_top")

        # Scroll down inside Home to show Project Intro + 6 Quick Tab Shortcuts
        page.evaluate("window.scrollTo(0, 560)")
        page.wait_for_timeout(500)
        coords["home_shortcut_events"] = get_rect(page, '#project-intro a[href="#event-hub"]')
        coords["home_shortcut_clubs"] = get_rect(page, '#project-intro a[href="#club-directory"]')
        coords["home_shortcut_cert"] = get_rect(page, '#project-intro a[href="#cert-hub"]')
        states["home_intro"] = save_webp(page, "home_intro")

        # -----------------------------------------------------
        # BEAT 1: EVENTS TAB (220+ Events, Filter/Search, Modal & QR)
        # -----------------------------------------------------
        page.click('#project-intro a[href="#event-hub"]')
        page.wait_for_timeout(500)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(350)
        states["events_top"] = save_webp(page, "events_top")

        # Scroll directly to search bar + first rows of 220 real event cards
        page.evaluate("""() => {
          const inp = document.getElementById('search-event-input');
          if (inp) {
            const top = inp.getBoundingClientRect().top + window.scrollY - 125;
            window.scrollTo(0, top);
          }
        }""")
        page.wait_for_timeout(600)
        coords["events_search_input"] = get_rect(page, "#search-event-input")
        coords["events_cert_select"] = get_rect(page, "#filter-event-cert")
        coords["events_month_select"] = get_rect(page, "#filter-event-month")
        states["events_grid"] = save_webp(page, "events_grid")

        # Live type "Hackathon" into search box!
        page.click("#search-event-input")
        page.fill("#search-event-input", "Hackathon")
        page.wait_for_timeout(450)
        coords["events_hackathon_card"] = get_rect(page, '[data-event-id="ev-06"]') or get_rect(page, ".event-card-item")
        states["events_typed"] = save_webp(page, "events_typed")

        # Open real Event Detail Modal (ev-06)
        if page.locator('[data-event-id="ev-06"]').count() > 0:
            page.click('[data-event-id="ev-06"]')
        else:
            page.locator(".event-card-item").first.click()
        page.wait_for_timeout(650)
        states["events_modal"] = save_webp(page, "events_modal")

        # Scroll modal smoothly down so QR Check-In + Save/Register buttons sit center-frame
        page.evaluate("""() => {
          const m = document.getElementById('app-modal');
          if (m) m.scrollTop = 300;
        }""")
        page.wait_for_timeout(350)
        coords["modal_save_btn"] = get_rect(page, '#modal-content button[onclick*="toggleSaveEvent"]')
        coords["modal_reg_btn"] = get_rect(page, '#modal-content button[onclick*="toggleRegisterEvent"]')
        states["events_modal_qr"] = save_webp(page, "events_modal_qr")

        # Click Save button inside modal to show real saved badge + toast!
        if coords["modal_save_btn"]:
            page.click('#modal-content button[onclick*="toggleSaveEvent"]')
            page.wait_for_timeout(450)
        states["events_saved"] = save_webp(page, "events_saved")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        # Clear event filter cleanly before leaving tab
        page.fill("#search-event-input", "")
        page.wait_for_timeout(150)

        # -----------------------------------------------------
        # BEAT 2: CLUBS TAB (23 Real FB-Photo Clubs)
        # -----------------------------------------------------
        page.click('#desktop-main-nav [data-tab-target="clubs"]')
        page.wait_for_timeout(550)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(350)
        states["clubs_top"] = save_webp(page, "clubs_top")

        page.evaluate("""() => {
          const tab = document.querySelector('.club-group-tab');
          if (tab) {
            const top = tab.getBoundingClientRect().top + window.scrollY - 125;
            window.scrollTo(0, top);
          }
        }""")
        page.wait_for_timeout(700)
        coords["clubs_tab_academic"] = get_rect(page, '.club-group-tab[data-category="academic"]')
        states["clubs_grid"] = save_webp(page, "clubs_grid")

        # Click "Học thuật (11)"
        page.click('.club-group-tab[data-category="academic"]')
        page.wait_for_timeout(500)
        coords["clubs_ec_card"] = get_rect(page, '[data-club-id="ec-ulis"]') or get_rect(page, ".club-card-item")
        states["clubs_filtered"] = save_webp(page, "clubs_filtered")

        # Open EC ULIS real photo modal
        if page.locator('[data-club-id="ec-ulis"]').count() > 0:
            page.click('[data-club-id="ec-ulis"]')
        else:
            page.locator(".club-card-item").first.click()
        page.wait_for_timeout(550)
        coords["clubs_apply_btn"] = get_rect(page, '#modal-content a[target="_blank"]')
        states["clubs_modal"] = save_webp(page, "clubs_modal")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)

        # -----------------------------------------------------
        # BEAT 3: CERT HUB & DRL SIMULATOR
        # -----------------------------------------------------
        page.click('#desktop-main-nav [data-tab-target="cert"]')
        page.wait_for_timeout(500)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(350)
        coords["cert_filter_a1"] = get_rect(page, '#cert-hub button[onclick*="filterEventsByCert"]')
        states["cert_top"] = save_webp(page, "cert_top")

        # Scroll directly to DRL Simulator Card (#drl-simulator-card)
        page.evaluate("""() => {
          const el = document.getElementById('drl-simulator-card');
          if (el) {
            const top = el.getBoundingClientRect().top + window.scrollY - 105;
            window.scrollTo(0, Math.max(0, top));
          }
        }""")
        page.wait_for_timeout(550)
        coords["cert_drl_a1"] = get_rect(page, "#drl-calc-a1")
        coords["cert_drl_a2"] = get_rect(page, "#drl-calc-a2")
        coords["cert_drl_btn"] = get_rect(page, '#drl-simulator-card button[onclick*="calculateDrlScore"]')
        states["cert_drl"] = save_webp(page, "cert_drl")

        # Adjust live sliders (#drl-calc-a1 -> 4, #drl-calc-a2 -> 4) to jump ĐRL score to Xuất sắc!
        page.evaluate("""() => {
          const a1 = document.getElementById('drl-calc-a1');
          const a2 = document.getElementById('drl-calc-a2');
          if (a1) {
            a1.value = '4';
            a1.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (a2) {
            a2.value = '4';
            a2.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (typeof calculateDrlScore === 'function') calculateDrlScore();
        }""")
        page.wait_for_timeout(500)
        states["cert_drl_active"] = save_webp(page, "cert_drl_active")

        browser.close()

    META_OUT.write_text(json.dumps({"states": states, "coords": coords}, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Captured states:", list(states.keys()))
    print("Coords:", list(coords.keys()))


if __name__ == "__main__":
    main()
