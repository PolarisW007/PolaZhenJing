"""Hold the full 911 model until the reader has selected and separated a part."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

LAB = Path(__file__).resolve().parents[2] / "Porsche911" / "911-lab"


def run(browser, url, output):
    page = browser.new_page(viewport={"width": 1240, "height": 780}, reduced_motion="reduce")
    errors, files = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: files.append(Path(urlsplit(r.url).path).name))
    # The hook exists only in the test browser. Check the camera at the instant of the swap.
    source = (LAB / "studio.js").read_text()
    needle = "   await model.refine()"
    assert source.count(needle) == 1
    source = source.replace(needle, """
   window.probe={model,ui,cam,controls}
   await new Promise(resolve=>{window.releaseGeometry=resolve})
   const selected=cur(),mesh=selected.parts[0],camera=cam,center=controls.target
   const geometry=mesh.geometry,paint=model.paints[0].color.getHex(),state=location.hash
   await model.refine()
   window.probe.checks={
    object:cur()===selected,geometry:geometry!==mesh.geometry,location:location.hash===state,
    camera:cam===camera&&center===controls.target,paint:model.paints[0].color.getHex()===paint,
    selected:ui.id==='hood'&&ui.kit&&ui.mode==='explode',
    boxes:model.units.every(u=>!u.box.isEmpty()&&isFinite(u.size.length()))
   }
""")
    page.route("**/911-lab/studio.js", lambda route: route.fulfill(
        body=source, content_type="text/javascript"))
    page.goto(url + "#paint=2", wait_until="domcontentloaded")
    page.wait_for_function("typeof window.releaseGeometry==='function'", timeout=90000)
    canvas = page.locator("#webgl canvas")
    expect(canvas).to_have_attribute("data-model", "start")
    assert "911.glb" not in files
    if output:
        page.screenshot(path=output / "first.png")
    page.locator('[data-act="mode:explode"]:visible').first.click()
    page.locator("#gap").press("End")
    expect(page.locator("#gap")).to_have_value("120")
    if output:
        page.screenshot(path=output / "split.png")
    page.evaluate("location.hash='part=hood&detail=kit&paint=2'")
    page.wait_for_function("probe.ui.kit && probe.ui.id==='hood'")
    if output:
        page.screenshot(path=output / "selected.png")
    page.evaluate("window.releaseGeometry()")
    expect(canvas).to_have_attribute("data-model", "fine", timeout=90000)
    checks = page.evaluate("probe.checks")
    assert all(checks.values()), checks
    if output:
        page.screenshot(path=output / "refined.png")
    page.wait_for_function("""async()=> (await (await caches.open('pola-911-shell')).keys())
                               .some(key=>key.url.includes('/911.glb?'))""")
    page.reload(wait_until="domcontentloaded")
    expect(canvas).to_have_attribute("data-model", "fine", timeout=90000)
    assert "part=hood" in page.url and "paint=2" in page.url
    assert files.count("911.glb") == files.count("911-start.bin") == 1, files
    assert not errors, errors
    page.close()
    print("Visible before upgrade, all checks passed, warm reload without model requests", checks)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8000/Porsche911/911-lab/")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        try:
            run(browser, args.url, args.screenshots)
        finally:
            browser.close()
