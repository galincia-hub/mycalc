"""Local QA only. No live network, no deployment. Run with existing Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = Path(__file__).with_name("prototype.html").read_text(encoding="utf-8")
IDS = [f"P{i:02d}" for i in range(1,11)] + ["SYS"]

def go(page, pid):
    page.evaluate("(id) => {location.hash = id}", pid)
    page.locator(f'main > [data-page-id="{pid}"]').wait_for()

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for width,height in [(390,844),(1440,900)]:
        page = browser.new_page(viewport={"width":width,"height":height})
        errors, external = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: external.append(r.url) if r.url.startswith(("http:", "https:")) else None)
        page.set_content(HTML, wait_until="load")
        for pid in IDS:
            go(page,pid)
            assert page.locator("main h1").count() == 1
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,pid,"overflow")
        go(page,"P03")
        page.locator('button[data-key="weight"][data-value="2"]').click()
        assert "7.5g" in page.locator("#result").inner_text()
        go(page,"P04")
        page.locator("#qty").fill("3")
        assert "1,800,000" in page.locator("#result").inner_text()
        page.locator("#qty").fill("0")
        assert page.locator("#result .price").count() == 0
        page.locator("#qty").fill("1")
        page.locator("details summary").click()
        page.locator("#status").select_option("unavailable")
        assert page.locator("#result .price").count() == 0
        page.locator("#status").select_option("stale")
        assert page.locator("#result").get_attribute("data-state") == "stale"
        go(page,"P06")
        page.locator("#status").select_option("theoretical")
        assert "351,000" in page.locator("#result").inner_text()
        assert "이론" in page.locator("#result").inner_text()
        go(page,"P10")
        assert page.locator("#email").get_attribute("readonly") is not None
        assert page.locator("#submit").is_disabled()
        page.locator("#attempt").select_option("success")
        page.locator("#consent").check()
        page.locator("#submit").click()
        page.get_by_text("시연이 완료됐어요. 실제 신청은 접수되지 않았습니다.").wait_for()
        page.locator("#attempt").select_option("error")
        page.locator("#submit").click()
        page.get_by_text("신청이 완료되지 않았어요.",exact=False).wait_for()
        page.locator("#attempt").select_option("disabled")
        assert page.locator("#submit").is_disabled()
        assert not errors,errors
        assert not external,external
        assert "waitlist_submit_success" not in page.locator("#log").text_content()
        print(f"{width}x{height}: PASS")
        page.close()
    browser.close()
