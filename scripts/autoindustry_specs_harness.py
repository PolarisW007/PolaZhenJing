"""Check the published bilingual guide via the same browser and mount as the illustrated 911 reader."""
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urljoin

from playwright.sync_api import expect


ASSETS = Path(__file__).resolve().parents[1] / "AutoIndustry" / "assets" / "911-specs"


def check_recordings():
    source = (ASSETS / "guide.js").read_text(encoding="utf-8")
    data = json.loads(source.removeprefix("window.polaris911 = ").strip().removesuffix(";"))
    audio = data["speech"]
    assert audio["voices"] == ["female", "male"] and audio["count"] == 1071
    assert set(audio["lookup"].values()) == set(range(audio["count"]))
    stems = set()
    for voice in audio["voices"]:
        clips = audio["clips"][voice]
        assert len(clips) == audio["count"]
        assert set(clips) == {x.stem for x in (ASSETS / voice).glob("*.mp3")}
        for stem in clips:
            path = ASSETS / voice / f"{stem}.mp3"
            assert stem not in stems and hashlib.sha256(path.read_bytes()).hexdigest()[:20] == stem
            stems.add(stem)
    print(f"Specs files OK: {len(audio['lookup'])} labels, {len(stems)} verified MP3s")


def check_specs(browser, base, screenshots):
    guide = urljoin(base, "911-specs.html")
    errors, downloads = [], []
    page = browser.new_page(viewport={"width": 1366, "height": 920}, accept_downloads=True)
    page.set_default_timeout(60000)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.on("request", lambda req: downloads.append(req.url)
            if req.url.endswith((".mp3", ".docx", ".pdf")) else None)

    def audible(voice):
        page.wait_for_function("""v=>narrator===v && player.currentTime>.06 && !player.paused &&
            player.currentSrc === new URL(getRecording(v,audioDB.lookup[playing.key]),document.baseURI).href""",
                               arg=voice)

    def snap(key):
        if screenshots:
            page.screenshot(path=screenshots / (key + ".png"))

    page.goto(base, wait_until="domcontentloaded")
    page.locator("a.specs-link").click()
    expect(page).to_have_url(guide)
    expect(page.locator("#quick tbody tr")).to_have_count(5, timeout=60000)
    expect(page.locator("#art img")).to_be_visible()
    assert not downloads, "Audio or documents downloaded before user action"
    assert page.evaluate("sections.length===15&&rows.length===117&&Object.keys(D.links).length===25")
    size = page.evaluate("""performance.getEntriesByType('navigation')[0].decodedBodySize +
        performance.getEntriesByType('resource').reduce((n,r)=>n+r.decodedBodySize,0)""")
    assert size < 600_000, size
    snap("specs-desktop")
    page.locator("[data-audition=female]").click()
    audible("female")
    assert page.evaluate("playing.key.startsWith('The GT3 can rev')")
    page.locator("[data-voice=male]").click()
    audible("male")
    page.wait_for_function("player.ended&&player.currentTime>3.2")
    page.locator("#close").click()
    # The December language selector hides the English column in Chinese mode.
    page.locator("button[data-ai-language=bilingual]").click()
    page.locator("nav a[href='#guide']").click()
    page.locator("#item-01-02 .ren [data-say=torque]").click()
    audible("male")
    page.locator("#rate").select_option("0.85")
    page.locator("#keepword").click()
    page.locator("#close").click()
    page.locator("#item-01-01 [data-fav]").click()
    page.reload()
    expect(page.locator(".vocab-card")).to_have_count(2)
    assert page.evaluate("narrator==='male' && $('rate').value==='0.85'")
    page.locator("#playgroup").click()
    page.wait_for_function("groupN===2&&queue.length===1")
    page.locator("[data-voice=female]").click()
    audible("female")
    page.wait_for_function("playing.key==='torque' && groupN===0 && player.ended")
    page.locator("#close").click()
    page.locator("#search").fill("涡轮")
    expect(page.locator("#item-14-01")).to_have_count(1)
    page.locator("#reset").click()
    page.locator("[data-model='2']").click()
    page.locator("[data-model='3']").click()
    page.locator("[data-model='4']").click()
    page.locator("#diff").click()
    expect(page.locator("#item-01-02")).to_have_count(0)
    expect(page.locator("#item-01-04 td.values")).to_have_count(2)
    page.locator("#reset").click()
    coverage = page.evaluate("""()=>{
        const keys=new Set(), collect=()=>all('[data-say]').forEach(x=>keys.add(x.dataset.say));
        changePart(0,false);
        for(let i=0;i<4;i++){setPhoto(i);collect()}
        unit='si';renderQuick();collect();
        return [all('#specs td.values').length,keys.size,
            [...keys].filter(k=>audioDB.voices.some(v=>!getRecording(v,audioDB.lookup[k])))];
    }""")
    assert coverage == [585, 1215, []], coverage
    with TemporaryDirectory() as stage:
        for ext in ("pdf", "docx"):
            page.locator("#getfiles").click()
            with page.expect_download(timeout=90000) as event:
                page.locator(f"[data-save={ext}]").click()
            dest = Path(stage) / f"911-specs.{ext}"
            event.value.save_as(dest)
            assert dest.read_bytes() == (ASSETS / dest.name).read_bytes()
    page.locator("a.back-link").click()
    expect(page.locator("a.specs-link")).to_be_visible()
    page.close()

    phone = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    phone.on("pageerror", lambda exc: errors.append(str(exc)))
    phone.set_default_timeout(60000)
    phone.goto(base, wait_until="domcontentloaded")
    phone.locator("a.specs-link").tap()
    expect(phone).to_have_url(guide, timeout=60000)
    phone.locator("[data-audition=male]").tap()
    phone.wait_for_function("narrator==='male' && player.currentTime>.15")
    for width in (390, 320, 360, 430, 768, 820, 1024, 1280, 1440):
        phone.set_viewport_size({"width": width, "height": 844})
        assert phone.evaluate("""document.documentElement.scrollWidth<=innerWidth+1 &&
            $('player').scrollWidth<=$('player').clientWidth+1"""), width
        if width == 390 and screenshots:
            phone.screenshot(path=screenshots / "specs-mobile.png")
    phone.set_viewport_size({"width": 390, "height": 844})
    phone.locator("#close").tap()
    phone.locator("button[data-ai-language=bilingual]").tap()
    phone.locator("#jump").select_option("14")
    phone.locator("#item-14-04 .ren [data-say=Boost]").tap()
    phone.wait_for_function("playing.key==='Boost' && player.currentTime>.06")
    phone.locator("[data-voice=female]").tap()
    phone.wait_for_function("narrator==='female' && player.currentTime>.06")
    phone.close()
    basic = browser.new_page(java_script_enabled=False)
    basic.goto(guide, wait_until="domcontentloaded", timeout=60000)
    expect(basic.locator(".basic a")).to_have_count(3)
    basic.close()
    assert not errors, errors
    print(f"Specs browser OK: {size} initial bytes, no eager media, both voices, bookmarks, "
          "review, search, filters, 585 cells, nine widths, both matching downloads, back link.")
