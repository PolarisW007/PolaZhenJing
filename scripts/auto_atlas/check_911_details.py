"""Check the 911 comparison, on-demand geometry, part isolation and fallback."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]


def run(browser, base, width, shots, fallback=False):
    mobile = width < 720
    page = browser.new_page(viewport=dict(width=width, height=844 if mobile else 910),
                            is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    errors, wheels = [], []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text[:160]) if msg.type=='error' and 'THREE.WebGLProgram' in msg.text else None)
    page.on('request', lambda req: wheels.append(Path(urlsplit(req.url).path).name) if '-wheel.js' in req.url else None)
    if fallback:
        page.route('**/turbo-wheel.js', lambda r: r.abort(), times=1)
    page.set_default_timeout(35000)
    find = page.locator
    def shot(name):
        if shots and not fallback:
            page.screenshot(path=shots / f'{name}-{width}.png')
    path = 'Porsche911/index.html' if base.startswith('file:') else 'Porsche911/'
    page.goto(base+path+'?lang=zh#compare',wait_until='domcontentloaded',timeout=75000)
    expect(find('#compare-title')).to_be_in_viewport(timeout=30000)
    for mode in ('en','bilingual','zh'):
        find('[data-ai-language='+mode+']').click()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    for angle in ['front','back','separate','open']:
        find('#compare [data-angle='+angle+']').click()
        page.wait_for_function("""arg => [...document.querySelectorAll('#compare [data-car] img')]
            .every(i => i.src.endsWith('-'+arg+'.webp') && i.complete && i.naturalWidth===1280)""",arg=angle)
        expect(find('#compare [data-caption='+angle+']:visible')).to_have_count(3)
        if angle in ['front','open']:
            shot(angle)
    assert not wheels, wheels
    find('[data-car=turbo]').click()
    expect(find('#detail-name')).to_have_text('911 Turbo S')
    page.keyboard.press('ArrowRight')
    expect(find('#detail-name')).to_have_text('911 GT3 Cup')
    page.keyboard.press('Escape')
    find('[data-load=turbo]').click()
    if fallback:
        expect(find('[data-failed]')).to_be_visible()
        find('[data-retry]').click()
    canvas = find('.wheel-canvas canvas')
    expect(canvas).to_be_visible(timeout=55000)
    assert set(wheels)=={'turbo-wheel.js'}, wheels
    shot('turbo')
    for model in ['turbo','cup']:
        if model=='cup':
            find('[data-sample=cup]').click()
            expect(find('[data-wait]')).to_be_hidden(timeout=55000)
            expect(find('[data-failed]')).to_be_hidden()
            expect(canvas).to_be_visible()
            shot('cup')
        area = find('#detail-viewer')
        assert area.evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        for key in ['caliper','disc','rim','tire']:
            find('[data-piece='+key+']').click()
            expect(find('[data-info='+key+']')).to_be_visible()
            expect(find('#compare input')).to_be_disabled()
            if key=='rim':
                before = canvas.screenshot()
                find('.wheel-canvas').press('ArrowRight')
                find('.wheel-canvas').press('+')
                assert canvas.screenshot()!=before
        find('[data-fit]').click()
        expect(find('#compare input')).to_have_value('0')
        find('#compare input').press('ArrowRight')
        expect(find('#compare output')).to_have_text('1%')
        find('[data-reset]').click()
        expect(find('#compare output')).to_have_text('100%')
    find('#detail-viewer [data-close]').click()
    expect(canvas).to_have_count(0)
    assert 'cup-wheel.js' in wheels
    assert not errors, errors[:4]
    print(base, width, 'fallback' if fallback else 'standard', wheels, 'OK', flush=True)
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default=ROOT.as_uri()+'/')
    parser.add_argument('--shots',type=Path)
    parser.add_argument('--fallback',action='store_true')
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        for size in (1366,390):
            run(browser,args.base,size,args.shots)
        if args.fallback:
            run(browser,args.base,360,None,True)
        browser.close()
