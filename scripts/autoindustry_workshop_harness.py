"""Exercise the 911 lab in the book, including offline/local rendering and study progress."""
import argparse
import json
import re
import struct
from pathlib import Path
from urllib.parse import urlsplit

from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright


SITE = Path(__file__).resolve().parents[1] / "Porsche911"
LAB = SITE / "911-lab"


def check_models():
    keys = set(json.loads((LAB / "911.json").read_text()))
    import gzip
    for name in ("911.glb", "911-lite.glb", "911-start.bin"):
        model = (LAB / name).read_bytes()
        if name.endswith(".bin"):
            assert len(model) < 2_000_000
            model = gzip.decompress(model)
        magic, version, size, length, kind = struct.unpack("<4sIII4s", model[:20])
        assert (magic, version, size, kind) == (b"glTF", 2, len(model), b"JSON")
        data = json.loads(model[20:20 + length])
        assert {x["name"] for x in data["nodes"]} == keys
        assert "JK3Dstudios" in data["asset"]["extras"]["attribution"]
        assert all("uri" not in image for image in data["images"])
        print(name, len(keys), "mapped nodes", len(data["materials"]), "materials")


def check_reading_map(page, frame):
    ids = frame.locator("#results .cards [data-act]").evaluate_all(
        "cards => cards.map(card => card.dataset.act.split(':')[1])")
    assert len(ids) == len(set(ids)) == 346
    # Exercise the book's side of the bridge for every ID actually present in the library.
    # Omit system and scene, so a missing mapping cannot pass via a generic chapter.
    links = page.locator("iframe[data-workshop]").evaluate("""(host, ids) => {
        const routes = {}
        for (const part of ids) {
            const detail = {part, hash:'part='+part}
            host.dispatchEvent(new CustomEvent('lab:state', {detail}))
            const dest = new URL(document.querySelector('.workshop-read').href)
            routes[part] = dest.pathname.split('/').pop() + dest.hash
        }
        return routes
    }""", ids)
    assert links["turboShaft"] == "thermal.html#visual6"
    assert links["turboFeed"] == "thermal.html#oil-circuit"
    assert links["pdkFilter"] == "transmission.html#section15"
    assert links["tire"] == "suspension.html#section16"
    files = {}
    for destination in set(links.values()):
        filename, anchor = destination.split("#")
        assert filename != "index.html", destination
        if filename not in files:
            files[filename] = BeautifulSoup((SITE / filename).read_text(), "html.parser")
        assert files[filename].find(id=anchor), destination
    print("All", len(links), "components mapped to", len(set(links.values())), "reading sections")


def check_lab(browser, base, mobile, output):
    width, height = (390, 844) if mobile else (1440, 960)
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=mobile,
                            is_mobile=mobile, locale="zh-CN", reduced_motion="reduce")
    page.set_default_timeout(30000)
    errors, requests = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: requests.append(req.url))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.on("console", lambda msg: errors.append(msg.text[:140]) if msg.type == "error" else None)
    page.goto(base + "?lang=zh#workshop", wait_until="domcontentloaded")
    frame = page.frame_locator("iframe[data-workshop]")
    expect(frame.locator("#load[hidden]")).to_have_count(1, timeout=90000)
    expect(frame.locator("#webgl canvas")).to_be_visible()
    assert frame.locator("canvas").first.evaluate("c=>c.width>200 && c.height>120")
    assert page.locator("#workshop").evaluate("s=>s.nextElementSibling.matches('.catalog-block')")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    if not base.startswith("file:"):
        expected = "911-lite.glb" if mobile else "911.glb"
        level = "lite" if mobile else "fine"
        expect(frame.locator("#webgl canvas")).to_have_attribute("data-model", level, timeout=150000)
        models = [u.split("?")[0].split("/")[-1] for u in requests]
        assert models.count("911-start.bin") == 1
        assert [n for n in models if n.endswith(".glb")] == [expected]
    print("Loaded", width, base.split(":")[0])

    def snap(name):
        if output:
            page.screenshot(path=output / f"{width}-{name}.png")

    def press(action, root=""):
        frame.locator(f'{root} [data-act="{action}"]:visible'.strip()).first.click()

    def check_chapter(action):
        # An offline iframe sends its new route to the book asynchronously.
        key, value = action.split(":", 1)
        route = re.compile(r"[#&]" + re.escape(key + "=" + value) + r"(?:&|$)")
        expect(page.locator(".workshop-open")).to_have_attribute("href", route, timeout=10000)
        dest = urlsplit(page.locator(".workshop-read").get_attribute("href"))
        assert dest.path and dest.fragment, dest
        soup = BeautifulSoup((SITE / dest.path).read_text(), "html.parser")
        assert soup.find(id=dest.fragment), dest
        return (dest.path, dest.fragment)

    snap("overview")
    page.locator('[data-lesson="boost"]').click()
    expect(frame.locator("#scrub")).to_be_visible()
    assert check_chapter("scene:boost") == ("thermal.html", "section6")
    press("play", "#panel")
    frame.locator("#scrub").press("Home")
    frame.locator("#scrub").press("ArrowRight")
    snap("turbo")
    page.locator(".workshop-enlarge").click()
    expect(page.locator("#workshop")).to_have_class("workshop is-large")
    expect(frame.locator("#scrub")).to_be_visible()
    page.locator(".workshop-enlarge").click()
    expect(page.locator(".workshop-enlarge")).to_have_attribute("aria-pressed", "false")
    page.locator("[data-ai-language=bilingual]").click()
    page.locator(".workshop-read").click()
    expect(page.locator("html")).to_have_attribute("data-ai-mode", "bilingual")
    page.locator("#section6 + .lesson-return a").click()
    expect(frame.locator("#scrub")).to_be_visible(timeout=90000)
    expect(page.locator('[data-lesson="boost"]')).to_have_attribute("aria-pressed", "true")
    assert check_chapter("scene:boost") == ("thermal.html", "section6")
    page.locator("[data-ai-language=zh]").click()
    press("home", "#head")
    if not mobile:
        # Check live model and navigation states, rather than counting buttons alone.
        for act in ("mode:xray", "mode:explode"):
            press(act)
            expect(frame.locator(f'[data-act="{act}"].selected')).to_be_visible()
        frame.locator("#gap").press("End")
        expect(frame.locator("#gap")).to_have_value("120")
        snap("explode")
        press("mode:whole")
        for view in ("side", "rear", "top", "under", "seat", "front"):
            press("view:" + view)
            expect(frame.locator(f'[data-act="view:{view}"].selected')).to_be_visible()
        print("Three modes and six views OK")
        for scene, image in (("coast", "victoria_sunset"), ("night", "shanghai_bund"),
                             ("rough", "sunny_country_road"), ("studio", None)):
            press("world:" + scene)
            if image and not base.startswith("file:"):
                frame.locator("body").evaluate("""async (body,name) => {
                    for(let n=0;n<180;n++){
                      if(performance.getEntriesByType('resource').some(r=>r.name.endsWith(name)))return
                      await new Promise(resolve=>requestAnimationFrame(resolve))
                    }
                    throw Error('Missing environment '+name)
                }""", image + ".jpg")
            if scene == "night":
                press("beam:2")
                press("testBrake")
                snap("night")
            if scene == "rough":
                press("skeleton")
                press("height")
        press("road")
        press("run:gas")
        expect(frame.locator("#speed")).not_to_have_text("0", timeout=20000)
        press("run:stop")
        press("road")
        print("Four environments and driving controls OK")
        systems = frame.locator("#rail .sys").evaluate_all("els=>els.map(e=>e.dataset.act)")
        assert len(systems) == 8
        for action in systems:
            press(action, "#rail")
            expect(frame.locator("#panel h2")).to_be_visible()
            check_chapter(action)
            press("home", "#head")
        press("lessons", "#head")
        courses = frame.locator(".courses button").evaluate_all("els=>els.map(e=>e.dataset.act)")
        assert len(courses) == len(set(courses)) == 15
        anchors = set()
        for n, action in enumerate(courses):
            if n:
                press("lessons", "#head")
            frame.locator(f'.courses [data-act="{action}"]').evaluate(
                "button => button.scrollIntoView({block:'center',behavior:'instant'})")
            press(action, ".courses")
            expect(frame.locator("#scrub")).to_be_visible()
            expect(frame.locator("#panel h2")).not_to_be_empty()
            dest = check_chapter(action)
            assert dest not in anchors, (action, dest)
            anchors.add(dest)
            frame.locator("#scrub").press("End")
            if action == "scene:boxer":
                snap("boxer")
        assert len(anchors) == 15
        print("Eight systems and all fifteen linked lessons OK")
        press("home", "#head")
    press("library", "#head")
    count = frame.locator("#results .cards button").count()
    assert count >= 300
    print("Library", count, frame.locator("#modal .sub").inner_text())
    if not mobile:
        check_reading_map(page, frame)
    frame.locator("#kw").fill("曲轴")
    frame.locator('#results [data-act="part:crank"]').scroll_into_view_if_needed()
    press("part:crank", "#results")
    expect(frame.locator("#panel .partTitle h2")).to_have_text("曲轴")
    press("star", "#panel")
    press("single", "#modes")
    assert check_chapter("part:crank") == ("engine.html", "section4")
    snap("crank")
    press("quiz", "#head")
    press("answer:2", "#modal")
    expect(frame.locator("#feedback strong")).to_have_text("答对了！")
    press("close", "#modal")
    page.reload(wait_until="domcontentloaded")
    expect(frame.locator("#load[hidden]")).to_have_count(1, timeout=90000)
    press("library", "#head")
    press("filter:saved", "#modal")
    expect(frame.locator('#results [data-act="part:crank"]')).to_be_visible()
    press("close", "#modal")
    press("quiz", "#head")
    expect(frame.locator("#modal .sub")).to_contain_text("1 / 15")
    press("close", "#modal")
    press("info", "#head")
    expect(frame.locator("#modal .guide")).to_contain_text("JK3Dstudios")
    assert not errors, errors
    foreign = {urlsplit(u).hostname for u in requests if u.startswith("http") and
               urlsplit(u).hostname != urlsplit(base).hostname}
    assert not foreign, foreign
    print("Chapter roundtrip, search, favorites, quiz, persistence and sources OK", width)
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=(SITE / "index.html").as_uri())
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--viewport", choices=["mobile", "desktop", "both"], default="both")
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    check_models()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
        try:
            for mobile in (False, True):
                if args.viewport == "both" or mobile == (args.viewport == "mobile"):
                    check_lab(browser, args.url, mobile, args.screenshots)
        finally:
            browser.close()
