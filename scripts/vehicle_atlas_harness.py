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
        assert doc.select_one('main > #workshop + .catalog-block')
        assert doc.select_one('.workshop-open')['href'] == v.lab+'/index.html'
        assert [n['data-system'] for n in doc.select('[data-system]')] == [s.key for s in SYSTEMS]
    assert len(chapters[HOME/'index.html'].select('.switch-model [data-tab]')) == len(MODELS)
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
    goto(page,base,'AutoIndustry/index.html')
    for t in ('exterior','transparent','exploded','hybrid','bev','ice'):
        page.locator('#tab-'+t).click()
        expect(page.locator('#'+t)).to_be_visible()
    for key in ('en','bilingual','zh'):
        page.locator(f'[data-ai-language={key}]').click()
        expect(page.locator("html")).to_have_attribute('data-ai-mode',key)
        sized(page)
    page.locator("#tab-porsche911").click()
    page.locator("#tab-porsche911").press('ArrowRight')
    expect(page.locator("#bmwm5")).to_be_visible()
    expect(page.locator("#porsche911")).to_be_hidden()
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#bmwm5")).to_be_visible()
    for sys in SYSTEMS:
        row = page.locator('#system-'+sys.key)
        if not row.evaluate('n=>n.open'):
            row.locator('summary').click()
        expect(row.locator('.index-body')).to_be_visible()
        for v in MODELS:
            expect(row.locator(f'a[href*="/{v.folder}/{sys.file}.html"]')).to_have_count(1)
    assert not any(re.search(r'\.glb|workshop-frame|m5-start\.bin|/[\w-]+-lab/',u) for u in urls)
    page.locator('#bmwm5 a.cta').click()
    page.wait_for_url('**/BMWM5/**')
    print('Portal tabs, keyboard, reload, cross-links and deferred model loading OK')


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
        if args.legacy:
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
