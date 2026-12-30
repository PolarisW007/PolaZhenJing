"""Check the complete 911 reader and its desktop and mobile browser flows."""

import argparse
import re
import tempfile
from collections import Counter
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright

from autoindustry_specs_harness import check_recordings, check_specs

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "Porsche911"


def check_documents():
    check_recordings()
    documents = {
        p.name: BeautifulSoup(p.read_text(encoding="utf-8"), "html.parser")
        for p in SITE.glob("*.html")
    }
    assert len(documents) == 11 and "911-specs.html" in documents, documents.keys()
    assert documents["index.html"].select_one('.topic-head a[href="911-specs.html"]')
    assert documents["911-specs.html"].select_one('a[href="index.html"]')
    fragments = {}
    for name, doc in documents.items():
        ids = [tag["id"] for tag in doc.select("[id]")]
        assert len(ids) == len(set(ids)), (name, [k for k, v in Counter(ids).items() if v > 1])
        assert len(doc.select("h1")) == 1, name
        assert doc.find("meta", attrs={"name": "author"})["content"] == "熾駒 Polaris"
        fragments[name] = set(ids)
    figures = set()
    references = 0
    for name, doc in documents.items():
        figures.update(int(tag["id"].split("-")[1]) for tag in doc.select("figure[id^=fig-]"))
        if name == "911-specs.html":
            assert doc.select_one('#art img[src="../AutoIndustry/assets/911-specs/turbo.jpg"]')
        else:
            references += len(doc.select('img[src]:not([src*="/atlas/"])'))
        for tag in doc.select("a[href], img[src], link[href], script[src]"):
            value = tag.get("href", tag.get("src", ""))
            url = urlsplit(value)
            if url.scheme:
                assert url.scheme == "https" or url.scheme == "http", (name, value)
                continue
            assert not url.netloc, value
            path = unquote(url.path) or name
            assert (SITE / path).is_file(), (name, value)
            if path in fragments and url.fragment:
                assert unquote(url.fragment) in fragments[path], (name, value)
    assert figures == set(range(1, 372)), set(range(1, 372)) - figures
    assert references == 379, references
    assert sum(p.stat().st_size for p in (ROOT / "AutoIndustry" / "assets" / "media").glob("*.webp")) < 16_000_000
    print(f"Files OK: {len(documents)} pages, {len(figures)} numbered figures, {references} image placements")


def assert_no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), page.url


def check_browser(base, screenshots):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        desktop = browser.new_page(viewport={"width": 1440, "height": 1030})
        failures = []
        desktop.on("pageerror", lambda error: failures.append(str(error)))
        desktop.on("response", lambda response: failures.append(response.url)
                   if response.status >= 400 and response.url.startswith(base) else None)

        assert desktop.goto(base).status == 200
        expect(desktop.get_by_role("heading", level=1)).to_contain_text("保时捷 911")
        expect(desktop.locator(".byline")).to_have_text("熾駒 Polaris")
        assert desktop.locator("#workshop iframe").is_visible()
        expect(desktop.locator(".system-card")).to_have_count(8)
        assert desktop.locator(".reading-cover img").get_attribute("src").endswith("cover.webp")
        assert_no_overflow(desktop)
        if screenshots:
            desktop.screenshot(path=screenshots / "home-desktop.png")

        desktop.locator(".catalog").get_by_role("link", name="发动机本体").click()
        expect(desktop.get_by_role("heading", level=1)).to_contain_text("发动机本体")
        desktop.locator(".local-nav summary").click()
        desktop.locator(".local-nav").get_by_role("link", name=re.compile("气缸.*活塞")).first.click()
        expect(desktop).to_have_url(re.compile(r"engine\.html#section4$"))
        desktop.goto(base.rstrip("/") + "/engine.html#seriesFactory")
        factory = desktop.locator("#fig-064")
        expect(factory).to_contain_text("曲轴")
        expect(factory.locator("figcaption a")).to_have_attribute("href", re.compile(r"BV1fD421L7kQ/\?t=55"))
        factory.locator("[data-zoom]").click()
        expect(desktop.get_by_role("dialog", name="大图预览")).to_be_visible()
        expect(desktop.locator(".image-viewer img")).to_have_attribute("src", re.compile(r"\.webp$"))
        desktop.keyboard.press("Escape")
        expect(desktop.get_by_role("dialog", name="大图预览")).not_to_be_visible()
        expect(factory.locator("[data-zoom]")).to_be_focused()
        if screenshots:
            desktop.screenshot(path=screenshots / "assembly-desktop.png")
        assert not failures, failures

        phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        phone.goto(base)
        assert_no_overflow(phone)
        if screenshots:
            phone.screenshot(path=screenshots / "home-mobile.png")
        phone.locator(".catalog").get_by_role("link", name="座舱与用车体验").click()
        expect(phone.locator(".book-nav")).not_to_have_attribute("open", "")
        phone.locator(".local-nav summary").click()
        phone.locator(".local-nav").get_by_role("link", name="把 iPhone 接进 PCM").click()
        expect(phone).to_have_url(re.compile(r"cabin\.html#cabinCarPlay$"))
        expect(phone.get_by_role("heading", name="把 iPhone 接进 PCM")).to_be_visible()
        expect(phone.locator(".local-nav")).not_to_have_attribute("open", "")
        assert_no_overflow(phone)
        if screenshots:
            phone.screenshot(path=screenshots / "cabin-mobile.png")

        basic = browser.new_page(java_script_enabled=False)
        basic.goto(base.rstrip("/") + "/appendix.html#videos", wait_until="domcontentloaded",
                   timeout=60000)
        expect(basic.get_by_role("heading", name="视频与出处")).to_be_visible()
        expect(basic.get_by_text("保时捷 911 发动机生产 · 六缸水平对置装配线")).to_be_visible()
        check_specs(browser, base, screenshots)
        browser.close()
    print("Chromium desktop/mobile: cover, navigation, deep links, zoom, responsive width and no-JS reader OK")


def local_harness(screenshots):
    from app import create_app
    from werkzeug.middleware.dispatcher import DispatcherMiddleware
    from werkzeug.serving import make_server
    from werkzeug.wrappers import Response

    with tempfile.TemporaryDirectory() as temporary:
        app = create_app({
            "TESTING": True,
            "POLAUUH_DATABASE_PATH": str(Path(temporary) / "test.db"),
        })
        client = app.test_client()
        app_prefix = {"X-Script-Name": "/PolaZhenjing"}
        response = client.get("/AutoIndustry", headers=app_prefix)
        assert response.status_code == 308 and response.location.endswith("/PolaZhenjing/AutoIndustry/")
        for area in ("AutoIndustry", "Porsche911", "BMWM5"):
            assert client.get(f"/{area}/").status_code == 200
            assert client.get(f"/{area}/../AGENTS.md").status_code == 404
        assert client.get("/AutoIndustry/assets/media/cover.webp").mimetype == "image/webp"
        assert client.get("/AutoIndustry/missing.html").status_code == 404
        assert client.get("/AutoIndustry/../AGENTS.md").status_code == 404
        assert client.get("/healthz").status_code == 200
        assert client.get("/admin/login").status_code == 200
        assert client.get("/admin/workbench").status_code == 302
        assert client.get("/articles").status_code == 200
        application = DispatcherMiddleware(Response(status=404), {"/PolaZhenjing": app})
        server = make_server("127.0.0.1", 0, application, threaded=True)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            check_browser(f"http://127.0.0.1:{server.server_port}/PolaZhenjing/Porsche911/", screenshots)
        finally:
            server.shutdown()
            thread.join(timeout=5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="Published Porsche911 URL for browser regression")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    check_documents()
    if args.url:
        check_browser(args.url, args.screenshots)
    else:
        local_harness(args.screenshots)


if __name__ == "__main__":
    main()
