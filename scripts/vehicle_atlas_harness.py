"""Integration checks for the portal, both reading areas and old bookmarks.

Run after building both optional offline bundles, or pass --base http://127.0.0.1:8000/.
The public site uses --base https://aipd.me/PolaZhenjing/.
"""
import argparse
import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright

from auto_atlas.catalogue import SYSTEMS, MODELS, M, P
from auto_atlas.m5 import CHAPTERS

ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / 'AutoIndustry'


def check_links():
    chapters = {}
    for folder in [HOME] + [ROOT / model.folder for model in MODELS]:
        for path in folder.glob('*.html'):
            chapters[path] = BeautifulSoup(path.read_text(), 'html.parser')
    count = 0
    for path, soup in chapters.items():
        ids = [n['id'] for n in soup.select('[id]')]
        assert len(set(ids)) == len(ids), path
        for node in soup.select('a[href], img[src], script[src], link[href]'):
            address = urlsplit(node.get('href', node.get('src')))
            if address.scheme:
                assert address.scheme in ('http','https')
                continue
            dest = (path.parent / unquote(address.path)).resolve() if address.path else path
            assert dest.is_relative_to(ROOT) and dest.is_file(), (path, dest)
            if dest in chapters and address.fragment:
                assert chapters[dest].find(id=unquote(address.fragment)), (path.name, node.get('href'))
            count += 1
    for v in MODELS:
        doc = chapters[ROOT/v.folder/'index.html']
        middle = '#compare + ' if v is P else ''
        assert doc.select_one(f'main > #workshop + {middle}.catalog-block')
        assert doc.select_one('.workshop-open')['href'] == v.lab+'/index.html'
        assert [n['data-system'] for n in doc.select('[data-system]')] == [s.key for s in SYSTEMS]
    portal = chapters[HOME/'index.html']
    assert [n['href'] for n in portal.select('.atlas-nav a')] == ['#overview', '#models']
    assert portal.select_one('#principles > #power + #systems')
    assert portal.select_one('#principles + #models')
    assert len(portal.select('.car-rail [data-tab]')) == len(MODELS)
    for v in MODELS:
        tile = portal.select_one(f'#tab-{v.folder.lower()} img')
        for name in ('show', 'side', 'rear'):
            image = tile['data-'+name]
            assert image == f'assets/atlas/{v.art}-{name}.webp' and (HOME/image).is_file()
        panel = portal.find(id=v.folder.lower())
        assert [a['href'] for a in panel.select('.vehicle-links a')] == [
            f'../{v.folder}/{s.file}.html' for s in SYSTEMS]
    print('Static links OK:', count, 'in', len(chapters), 'pages')


def sized(page):
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), page.url


def goto(page, base, path):
    page.goto(urljoin(base, path), wait_until='domcontentloaded', timeout=120000)


def workshop(page):
    frame = page.frame_locator('iframe[data-workshop]')
    expect(frame.locator('#load[hidden]')).to_have_count(1, timeout=240000)
    expect(frame.locator('#webgl canvas')).to_be_visible()
    sized(page)
    return frame


def portal(page, base, urls):
    # Use distinct cold caches. Chromium can resolve a previously seen lazy image
    # in memory during parsing even when its containing view is hidden.
    cold = page.context.browser.new_page(viewport=page.viewport_size, reduced_motion='reduce')
    first = []
    cold.on('request',lambda req: first.append(req.url))
    try:
        goto(cold,base,'AutoIndustry/index.html?lang=zh#models')
        cold.locator('#tab-porsche911 img').evaluate('img => img.decode()')
        expect(cold.locator('#principles')).to_be_hidden()
        assert not any(re.search(r'/p-(expanded|cut|front)\.webp',u) for u in first)
    finally:
        cold.close()
    goto(page,base,'AutoIndustry/index.html')
    page.locator('#exploded img').evaluate('img => img.decode()')
    assert not any(re.search(r'/(p-(cut|front)|[mp]-show)\.webp',u) for u in urls)
    print('Only the chosen landing view fetched its plates')
    expect(page.locator('#models')).to_be_hidden()
    expect(page.locator('#principles')).to_be_visible()
    for pane, art in [('exploded','p-expanded'),('transparent','p-cut'),('exterior','p-front')]:
        expect(page.locator(f'#{pane} img')).to_have_attribute('src', f'assets/atlas/{art}.webp')
    for t in ('exterior','transparent','exploded','hybrid','bev','ice'):
        page.locator('#tab-'+t).click()
        expect(page.locator('#'+t)).to_be_visible()
    for key in ('en','bilingual','zh'):
        page.locator(f'[data-ai-language={key}]').click()
        expect(page.locator("html")).to_have_attribute('data-ai-mode',key)
        sized(page)
    page.locator(".cover-copy a.cta").click()
    expect(page.locator("#models")).to_be_visible()
    expect(page.locator("#principles")).to_be_hidden()
    expect(page.locator('a[aria-current=page]')).to_have_attribute('href', '#models')
    for angle in ('side', 'rear', 'show'):
        page.locator(f'[data-angle="{angle}"]').click()
        for v in MODELS:
            expect(page.locator(f'#tab-{v.folder.lower()} img')).to_have_attribute(
                'src',f'assets/atlas/{v.art}-{angle}.webp',timeout=20000)
    page.locator('[data-dir="-1"]').click()
    expect(page.locator('#bmwm5')).to_be_visible()
    page.locator('[data-model-picker]').select_option('porsche911')
    page.locator("#tab-porsche911").click()
    page.locator("#tab-porsche911").press('ArrowRight')
    expect(page.locator("#bmwm5")).to_be_visible()
    expect(page.locator("#porsche911")).to_be_hidden()
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#bmwm5")).to_be_visible()
    expect(page.locator('[data-model-picker]')).to_have_value("bmwm5")
    page.locator('.atlas-nav a[href="#overview"]').click()
    expect(page.locator("#models")).to_be_hidden()
    goto(page, base, 'AutoIndustry/index.html?model=porsche911#systems')
    expect(page.locator('#systems h2')).to_be_in_viewport()
    expect(page.locator('#principles')).to_be_visible()
    for sys in SYSTEMS:
        row = page.locator('#system-'+sys.key)
        if not row.evaluate('n=>n.open'):
            row.locator('summary').click()
        expect(row.locator('.index-body')).to_be_visible()
        for v in MODELS:
            expect(row.locator(f'a[href*="/{v.folder}/{sys.file}.html"]')).to_have_count(1)
    assert not any(re.search(r'\.glb|workshop-frame|m5-start\.bin|/[\w-]+-lab/',u) for u in urls)
    page.locator('.atlas-nav a[href="#models"]').click()
    expect(page.locator('#porsche911')).to_be_visible()
    page.locator('[data-dir="1"]').click()
    page.locator('#bmwm5 a.cta').click()
    page.wait_for_url('**/BMWM5/**')
    print('Portal tabs, keyboard, reload, cross-links and deferred model loading OK')


def capacity(page):
    """Exercise the real generator and rail with throwaway data, entirely offline."""
    from dataclasses import replace
    from build_vehicle_atlas import model_gallery

    extra = tuple(replace((P, M)[i % 2], folder=f'Preview{i}', code=f'T{i}', label=f'{i:02}',
                          name=(f'测试车型 {i}', f'Preview {i}')) for i in range(3, 10))
    cars = (P, M) + extra
    for invalid in ((), (M, M), cars + (replace(M, folder='Tenth'),)):
        try:
            model_gallery(invalid)
        except ValueError:
            pass
        else:
            raise AssertionError('Invalid model list accepted')
    source = (HOME/'index.html').read_text()
    original = model_gallery(MODELS)
    assert source.count(original) == 1, 'Regenerate the portal first'
    doc = ''

    def preview(route):
        path = urlsplit(route.request.url).path
        if path == '/AutoIndustry/':
            return route.fulfill(content_type='text/html; charset=utf-8',body=doc)
        file = (ROOT/path.lstrip('/')).resolve()
        if file.is_relative_to(HOME/'assets') and file.is_file():
            return route.fulfill(path=file)
        route.abort()

    page.route('**/*', preview)
    for num in (1, 9):
        doc = source.replace(original,model_gallery(cars[:num]))
        page.goto(f'https://preview.invalid/AutoIndustry/?n={num}&lang=bilingual#models')
        expect(page.locator('.car-tile')).to_have_count(num)
        sized(page)
        if num == 1:
            expect(page.locator('.garage-control')).to_be_hidden()
            expect(page.locator('#porsche911')).to_be_visible()
            continue
        picker = page.locator('[data-model-picker]')
        rail = page.locator('.car-rail')
        def active(i):
            name = cars[i].folder.lower()
            expect(picker).to_have_value(name)
            expect(page.locator('.model-panel:visible')).to_have_attribute('id',name)
            expect(page.locator('.car-tile[aria-selected=true]')).to_have_attribute('data-tab',name)
            expect(page.locator('.model-position b')).to_have_text(f'{i+1:02}')
            page.wait_for_function("""() => {
                const rail = document.querySelector('.car-rail').getBoundingClientRect();
                const rect = document.querySelector('.car-tile[aria-selected=true]').getBoundingClientRect();
                return rect.left >= rail.left - 2 && rect.right <= rail.right + 2
            }""",timeout=3000)
            sized(page)
        active(0)
        page.locator('#tab-porsche911').press('End')
        active(8)
        page.locator('[data-dir="1"]').click()
        active(0)
        page.locator('[data-dir="-1"]').click()
        active(8)
        for i in (4, 7, 2, 6, 3, 5, 8, 0, 1):
            picker.select_option(index=i)
            active(i)
        page.reload()
        active(1)
        assert rail.evaluate('r => r.scrollWidth > r.clientWidth')
    print('Single and nine-model previews, invalid counts, keyboard, picker and wraparound OK')


def paint(frame):
    frame.locator('[data-act=colors]:visible').first.click()
    expect(frame.locator('[aria-pressed=true][data-paint]')).to_have_attribute('data-paint','475')
    expect(frame.locator('[data-paint]')).to_have_count(10)
    for code in ('C1K','P80','475'):
        frame.locator('[data-paint="'+code+'"]').click()
        expect(frame.locator('[aria-pressed=true][data-paint]')).to_have_attribute('data-paint',code)
    frame.locator('#paintPanel [data-act=collapse]').click()


def m5(page, full):
    frame = workshop(page)
    paint(frame)
    target = page.locator('.workshop-open')
    if full:
        for sys in SYSTEMS:
            page.locator(f'[data-system="{sys.key}"]').click()
            expect(target).to_have_attribute('href', re.compile(r'[?#&]system='+sys.key+r'(&|$)'),timeout=10000)
            expect(page.locator('.workshop-read')).to_have_attribute('href', re.compile(sys.file+r'\.html.*#'))
        print('All M5 systems opened in place')
        frame.locator('#head [data-act=library]').click()
        frame.locator('#results .cards [data-act]').first.wait_for()
        keys = frame.locator('#results .cards [data-act]').evaluate_all("els=>els.map(e=>e.dataset.act.split(':')[1])")
        targets = {k:sys.file+'.html#'+unit.anchor for sys,ch in zip(SYSTEMS,CHAPTERS,strict=True)
                   for unit in ch.sections for k in unit.parts.split()}
        assert len(keys)==len(set(keys))==len(targets)==449
        result = page.locator('iframe[data-workshop]').evaluate("""(node, keys) => Object.fromEntries(keys.map(part=>{
          node.dispatchEvent(new CustomEvent('lab:state',{detail:{part,hash:'part='+part}}))
          const url=new URL(document.querySelector('.workshop-read').href)
          return [part,url.pathname.split('/').pop()+url.hash]
        }))""", keys)
        assert result == targets
        frame.locator('#modal [data-act="part:turboShaft"]').click()
        expect(page.locator('.workshop-read')).to_have_attribute('href', re.compile('thermal.html.*#turbos'))
        print(len(keys),'library IDs ->',len(set(result.values())), 'M5 sections OK')
        scenes = {item.lesson:sys.file+r'\.html.*#'+item.anchor for sys,ch in zip(SYSTEMS,CHAPTERS,strict=True)
                  for item in ch.sections if item.lesson}
        for lesson,pattern in scenes.items():
            frame.locator('#head [data-act=lessons]:not(.progress)').click()
            frame.locator('.courses [data-act="scene:'+lesson+'"]').click()
            expect(frame.locator('#scrub')).to_be_visible()
            expect(page.locator('.workshop-read')).to_have_attribute('href',re.compile(pattern))
        print('M5 lessons and reading anchors OK:',len(scenes))

    page.locator('[data-lesson="boost"]').click()
    expect(frame.locator('#scrub')).to_be_visible()
    expect(page.locator('.workshop-read')).to_have_attribute('href',re.compile('thermal.html.*#turbos'))
    page.locator('.workshop-enlarge').click()
    expect(page.locator('.workshop-enlarge')).to_have_attribute('aria-pressed','true')
    page.locator('.workshop-enlarge').click()
    expect(page.locator('.workshop-enlarge')).to_have_attribute('aria-pressed','false')
    page.locator('[data-ai-language=bilingual]').click()
    page.locator('.workshop-read').click()
    expect(page.locator('html')).to_have_attribute('data-ai-mode','bilingual')
    page.locator('.m5-unit .figure-media').first.click()
    expect(page.locator('.image-viewer')).to_be_visible()
    page.keyboard.press('Escape')
    page.locator('#turbos + .lesson-return a').click()
    frame = workshop(page)
    expect(frame.locator('#scrub')).to_be_visible()
    expect(page.locator('[data-lesson=boost]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-ai-language=zh]').click()
    print('M5 color, lesson, full screen, zoom, bilingual round trip OK')


def old(page, base):
    goto(page,base,'AutoIndustry/engine.html?lang=en#section4')
    page.wait_for_url('**/Porsche911/engine.html?lang=en#section4')
    expect(page.locator('#section4')).to_be_visible()
    goto(page,base,'AutoIndustry/m5-lab/index.html#paint=C1K&open=hood')
    page.wait_for_url('**/BMWM5/m5-lab/index.html#paint=C1K&open=hood')
    expect(page.locator('#load[hidden]')).to_have_count(1,timeout=240000)
    assert 'open=hood' in page.url and 'paint=C1K' in page.url
    goto(page,base,'AutoIndustry/index.html?lesson=boxer&lang=zh#workshop')
    page.wait_for_url('**/Porsche911/index.html?lesson=boxer&lang=zh#workshop')
    frame=workshop(page)
    expect(frame.locator('#scrub')).to_be_visible()
    expect(page.locator('[data-lesson=boxer]')).to_have_attribute('aria-pressed','true')
    print('Legacy bookmarks, query strings and fragments OK')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default=ROOT.as_uri()+'/')
    parser.add_argument('--mobile',action='store_true')
    parser.add_argument('--capacity',action='store_true',help='Test 1–9 cards using local fixtures only')
    parser.add_argument('--full',action='store_true')
    parser.add_argument('--legacy',action='store_true')
    args=parser.parse_args()
    check_links()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
        w,h=(390,844) if args.mobile else (1366,885)
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=args.mobile,has_touch=args.mobile,reduced_motion='reduce')
        page.set_default_timeout(40000)
        urls,errors=[],[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('response',lambda r: errors.append((r.status,r.url)) if r.status>=400 else None)
        page.on('request',lambda r: urls.append(r.url))
        if args.capacity:
            capacity(page)
        elif args.legacy:
            old(page,args.base)
        else:
            portal(page,args.base,urls)
            m5(page,args.full)
            page.locator('.atlas-nav a').first.click()
            frame=workshop(page)
            page.locator('[data-lesson=boxer]').click()
            expect(frame.locator('#scrub')).to_be_visible()
            expect(page.locator('.workshop-read')).to_have_attribute('href',re.compile('engine.html.*#section4'))
            page.locator('.topbar .collection').click()
            expect(page.locator('#models')).to_be_attached()
            print('Cross-topic navigation OK')
        assert not errors,errors[:8]
        browser.close()


if __name__=='__main__':
    main()
