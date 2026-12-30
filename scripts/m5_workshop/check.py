"""Exercise the M5 browser UI and actual 3D transforms in headless Chromium.
No shared browser profile, no external API and no application test endpoints.
"""
import argparse
import functools
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
LAB = HERE.parents[1] / 'BMWM5' / 'm5-lab'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


def page_for(browser, url, phone=False, disconnected=False, motion=False):
    page = browser.new_page(
        viewport={'width': 390, 'height': 844} if phone else {'width': 1440, 'height': 900},
        is_mobile=phone, has_touch=phone, device_scale_factor=1, accept_downloads=True,
        reduced_motion='no-preference' if motion else 'reduce')
    page.set_default_timeout(14000)
    errors, external = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:250]) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(f'{r.status} {r.url[:180]}') if r.status >= 400 else None)
    page.on('request', lambda r: external.append(r.url[:160])
            if r.url.startswith(('https:', 'http:')) and not r.url.startswith('http://127.0.0.1:') else None)
    if disconnected:
        page.context.set_offline(True)
    return page, errors, external


def start(page, url):
    page.goto(url, wait_until='domcontentloaded')
    ready(page)


def ready(page):
    page.wait_for_selector('#load', state='hidden', timeout=29000)
    page.wait_for_selector('#webgl canvas')
    assert page.locator('iframe').count() == 0
    assert 'M5' in page.title()
    assert page.evaluate("document.querySelector('#webgl canvas').width>100")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')


def finish(page, errors, external):
    assert not errors, errors[:4]
    assert not external, external[:3]
    page.context.close()


def audit(browser, site, level):
    page, errors, external = page_for(browser, site)
    # Expose references in intercepted responses only. Shipped application files stay untouched.
    def instrument(name, marker, insert):
        text = (LAB / name).read_text(encoding='utf-8')
        assert text.count(marker) == 1, marker
        page.route('**/' + name, lambda route: route.fulfill(
            content_type='application/javascript', body=text.replace(marker, insert)))
    instrument('studio.js', 'return {measures:', 'return {model,cam,sceneAdd,measures:')
    instrument('app.js', 'route();busy=false;', 'window.labTest={stage,ui,scenes,by,parts,systems,'
               'action,goPart,home,model:stage.model,cam:stage.cam,sceneAdd:stage.sceneAdd};route();busy=false;')
    start(page, site + '#quality=' + level)
    assert page.evaluate('labTest.ui.detail') == int(level == 'fine')
    data = page.evaluate((HERE / 'verify.js').read_text(encoding='utf-8'))
    finish(page, errors, external)
    return data


def interact(page, evidence):
    def click(action):
        page.locator(f'[data-act="{action}"]:visible').first.click()
    def go(fragment):
        page.evaluate('(v)=>location.hash=v', fragment)
        page.wait_for_timeout(270)
    def slide(id_, value):
        page.locator('#' + id_).evaluate("""(el,v)=>{
          el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))}""", str(value))
        page.wait_for_timeout(130)
    def capture(name, pause=350):
        page.wait_for_timeout(pause)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if evidence:
            page.screenshot(path=evidence / (name + '.png'), timeout=25000)
    return click, go, slide, capture


def desktop(browser, url, evidence):
    page, errors, external = page_for(browser, url)
    start(page, url)
    c, go, slide, snap = interact(page, evidence)
    text = page.inner_text
    page.wait_for_selector('canvas[data-model=fine]',timeout=29000)
    page.wait_for_timeout(480)
    snap('01-home')
    cv = page.locator('#webgl canvas')
    pos = cv.bounding_box()
    mouse = page.mouse
    x, y = pos['x'] + pos['width']*.48, pos['y'] + pos['height']*.52
    mouse.move(x, y)
    mouse.down()
    mouse.move(x+92, y-45, steps=7)
    mouse.up()
    assert page.locator('.partTitle').count() == 0
    mouse.wheel(0,-136)
    c('fit')
    page.wait_for_timeout(320)
    mouse.click(x,y)
    page.wait_for_selector('.partTitle')
    c('home')
    page.locator('.pin:visible').first.click()
    page.wait_for_selector('.partTitle')
    c('back')
    c('colors')
    finishes = ['475', 'C1K', 'C28', '300', 'B41', 'C17', 'C2Y', 'C3Z', 'C47', 'P80']
    assert page.locator('[data-paint]').evaluate_all('(els) => els.map(el => el.dataset.paint)') == finishes
    selected = page.locator('[data-paint][aria-pressed="true"]')
    assert '宝石青' in selected.get_attribute('title') and selected.get_attribute('data-paint') == '475'
    for code in finishes[1:] + finishes[:1]:
        c('color:' + code)
        assert selected.get_attribute('data-paint') == code
        assert ('paint=' not in page.url) if code == '475' else (f'paint={code}' in page.url)
    c('collapse')
    c('parts')
    for name in ('hood','door','rearDoor','trunk','window','flap','park','lights'):
        c('toggle:'+name)
        assert 'selected' in page.locator('[data-act="toggle:'+name+'"]').get_attribute('class')
        if name == 'hood':
            snap('02-open')
    c('reset')
    c('collapse')
    for view in ('side','rear','top','under','seat','front'):
        c('view:'+view)
        if view=='seat':
            snap('03-cockpit')
    for mode in ('xray','explode','whole'):
        c('mode:'+mode)
        if mode=='explode':
            slide('gap',82)
            assert '82%' in text('.spread output')
            snap('04-exploded')
            c('layers:parts')
            assert 'pieces=1' in page.url and 'gap=82' in page.url
            c('layers:group')
            assert 'pieces=1' not in page.url
    for name in ('cut','pins','auto','expand'):
        c(name)
        page.wait_for_timeout(110)
        c(name)
    c('in')
    c('out')
    c('fit')
    with page.expect_download() as download:
        c('photo')
    assert download.value.suggested_filename.endswith('.png')
    assert download.value.path().read_bytes().startswith(b'\x89PNG')
    c('info')
    assert page.locator('#modal a').count() >= 10
    c('close')
    c('quality')
    assert '精细模型' in text('#modal')
    c('close')
    c('library')
    page.wait_for_selector('.thumb img')
    count=page.locator('.cards button').count()
    assert count>=400
    snap('05-library',1400)
    c('filter:engine')
    page.fill('#kw','piston')
    assert page.locator('[data-act="part:piston"]').count() >= 1
    page.fill('#kw','活塞')
    page.locator('#modal [data-act="part:piston"]').click()
    assert '活塞' in text('.partTitle')
    page.select_option('#slots','5')
    assert 'slot=5' in page.url
    c('focus')
    c('single')
    c('kit')
    assert 'detail=kit' in page.url
    c('star')
    c('near')
    c('remove')
    c('undo')
    c('saved')
    assert page.locator('#modal .cards button').count()==1
    page.locator('#modal .cards button').first.click()
    c('home')
    page.keyboard.press('/')
    assert page.locator('#kw').is_visible()
    page.keyboard.press('Escape')
    go('part=rod&slot=6&detail=kit')
    assert page.input_value('#slots')=='6'
    snap('06-rod')
    page.locator('#panel [data-act="part:rodCap"]').click()
    assert page.input_value('#slots')=='6'
    c('kit')
    assert 'part=rod&slot=6' in page.url
    c('home')
    c('lessons')
    assert page.locator('.courses button').count()==18
    page.locator('#modal [data-act="scene:v8"]').click()
    c('play')
    c('rate')
    c('replay')
    c('step:1')
    assert '排气' in text('.explain strong')
    slide('scrub',250)
    page.wait_for_function("document.querySelector('#pistonGauge').textContent.includes('上止点 88.3 mm')")
    c('cylinders')
    page.wait_for_function("document.querySelector('#readout')?.textContent.includes('1 号缸排气')")
    snap('07-cylinder')
    c('fire:2')
    page.wait_for_function("document.querySelector('#readout').textContent.includes('4 号缸')")
    assert '180°' in text('#readout')
    c('spark')
    snap('08-v8')
    assert '8 号缸' in text('#readout')
    go('scene=boost&at=4800')
    c('unitTurbo')
    c('rotors')
    snap('09-boost')
    assert 'turbo=1' in page.url and 'rotors=1' in page.url
    go('scene=shift&at=4700')
    for n in range(1,9):
        c('gear:'+str(n))
        page.wait_for_function(f"document.querySelector('#readout').textContent.includes('D{n}')")
    assert '4,688' in text('#ratioGauge')
    slide('rev',4800)
    page.wait_for_function("document.querySelector('#ratioGauge')?.textContent.includes('7,500')")
    snap('10-shift')
    page.reload()
    ready(page)
    assert page.input_value('#rev') == '4800'
    page.wait_for_function("document.querySelector('#ratioGauge')?.textContent.includes('7,500')")
    c('gear:auto')
    go('scene=drive&at=2900')
    for n,k in enumerate(('4WD','4WD Sport','2WD')):
        c('power:'+str(n))
        page.wait_for_function("k=>document.querySelector('#readout').textContent.startsWith(k+'  ·')",arg=k)
    assert '前桥无驱动扭矩' in text('#readout')
    snap('11-drive')
    c('power:auto')
    go('scene=brake&at=4900')
    c('wheelAxis:R')
    assert '钳体' in text('.explain')
    snap('12-brake')
    c('part:caliper')
    assert '左后轮' in page.locator('#slots option:checked').inner_text()
    c('back')
    c('wheelAxis:F')
    assert '六个活塞' in text('.explain')
    go('scene=bump&at=3200')
    c('wheelAxis:R')
    c('height')
    snap('13-suspension')
    assert '五根连杆' in text('.explain')
    c('wheelAxis:F')
    c('locate')
    go('scene=steer&at=5000')
    slide('steer',-60)
    assert '0.0°' not in text('#readout')
    c('steer')
    go('scene=lights&at=4400')
    c('lightsview')
    go('scene=seat&at=4300')
    c('seatview')
    c('seatview')
    scene_info=page.evaluate("async()=>Object.values((await import('./lessons.js')).scenes)")
    for i,lesson in enumerate(scene_info):
        key=lesson['id']
        go('scene='+key+'&at=5350')
        assert text('.sceneRead h2')==lesson['title'],key
        c('test:'+key)
        if i==0:
            c('answer:'+str((lesson['right']+1)%3))
            assert page.locator('.answers .incorrect').count()==1
            c('close')
            c('test:'+key)
        c('answer:'+str(lesson['right']))
        assert page.locator('.answers .correct').count()==1
        assert lesson['why'] in text('#feedback')
        c('close')
        assert int(text('.progress b'))==i+1
    page.reload()
    ready(page)
    assert text('.progress b')=='18'
    c('saved')
    assert page.locator('#modal .cards button').count()==1
    c('close')
    c('home')
    c('world:night')
    for beam in (0,1,2):
        c(f'beam:{beam}')
    page.wait_for_timeout(470)
    snap('14-night')
    c('testBrake')
    c('world:rough')
    c('height')
    c('skeleton')
    c('slower')
    c('course')
    snap('15-road')
    c('world:coast')
    c('road')
    c('run:gas')
    page.wait_for_function('Number(document.querySelector("#speed").textContent)>6')
    c('run:left')
    c('mode:xray')
    c('run:right')
    c('run:light')
    c('run:stop')
    page.wait_for_function('Number(document.querySelector("#speed").textContent)===0')
    c('run:park')
    page.wait_for_function('document.querySelector("#gear").textContent==="P"')
    c('road')
    finish(page,errors,external)
    return {'lessons':len(scene_info),'quiz':len(scene_info),'library':count,'views':6,'environments':4,
            'pointer':True,'screenshot':True,'bookmarks':True,'progress':True,'testDrive':True}

def portable(browser, url, evidence, phone=False, name='portable'):
    page, errors, external = page_for(browser,url,phone=phone,disconnected=True)
    start(page,url)
    c,go,slide,snap=interact(page,evidence)
    snap(name+'-home',550)
    if phone:
        c('rail')
        page.locator('#rail [data-act="system:engine"]').click()
        assert '双涡轮' in page.inner_text('.sysRead')
        c('part:piston')
        c('single')
        page.select_option('#slots','3')
        assert 'slot=3' in page.url
        c('kit')
        snap(name+'-piston')
        c('home')
    c('library')
    page.fill('#kw','Turbocharger')
    page.locator('#modal [data-act="part:turbo"]').click()
    assert '增压器' in page.inner_text('.partTitle')
    c('kit')
    snap(name+'-turbo')
    go('scene=v8&at=3350')
    c('cylinders')
    page.wait_for_function("document.querySelector('#readout')?.textContent.includes('1 号缸')")
    snap(name+'-v8')
    go('scene=boost&rotors=1&turbo=1&at=4200')
    assert '压缩空气' in page.inner_text('.explain')
    go('scene=shift&gear=8&at=6720')
    page.wait_for_function("document.querySelector('#ratioGauge')?.textContent.includes('4,688')")
    c('test:shift')
    c('answer:1')
    assert page.inner_text('#feedback')
    c('close')
    go('scene=drive&axles=2WD&at=7381')
    page.wait_for_function("document.querySelector('#readout')?.textContent.includes('前桥无驱动扭矩')")
    go('mode=explode')
    slide('gap',75)
    snap(name+'-explode')
    c('layers:parts')
    assert 'pieces=1' in page.url
    c('layers:group')
    go('env=coast')
    snap(name+'-sunset',1550)
    go('env=night')
    snap(name+'-night',1150)
    go('env=rough')
    snap(name+'-rough',1450)
    assert page.evaluate('!!window.m5Offline')
    finish(page,errors,external)
    return {'offline':True,'phone':phone,'externalRequests':0,'consoleErrors':0}


def progressive(browser, evidence):
    """Cut the first response short, then hold the refinement until the user interacts."""
    from threading import Event
    from urllib.parse import urlsplit
    allow=Event()
    prefix_seen=Event()
    requested=[]
    start=(LAB/'m5-start.bin').read_bytes()
    class Interrupted(Quiet):
        def do_GET(self):
            file=Path(urlsplit(self.path).path).name
            if file in ('m5-start.bin','m5.glb'):
                requested.append((file,self.headers.get('Range')))
            if file=='m5.glb':
                allow.wait(timeout=45)
            if file!='m5-start.bin':
                return super().do_GET()
            offset=int((self.headers.get('Range') or 'bytes=0-')[6:-1])
            self.send_response(206 if offset else 200)
            self.send_header('Content-Type','application/octet-stream')
            self.send_header('Content-Length',str(len(start)-offset))
            if offset:
                self.send_header('Content-Range',f'bytes {offset}-{len(start)-1}/{len(start)}')
            self.end_headers()
            self.wfile.write(start[offset:] if offset else start[:196608])
            if not offset:
                # Chromium can discard a partial response if the TCP close beats the first read.
                # Cut the connection after the browser has actually consumed the prefix.
                self.wfile.flush()
                prefix_seen.wait(timeout=20)
            self.close_connection=True
    with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Interrupted,directory=str(LAB.parents[1]))) as web:
        Thread(target=web.serve_forever,daemon=True).start()
        site=f'http://127.0.0.1:{web.server_port}/BMWM5/m5-lab/'
        p,errors,external=page_for(browser,site)
        try:
            p.goto(site,wait_until='domcontentloaded')
            p.wait_for_function("document.querySelector('#load progress').value>0")
            prefix_seen.set()
            c,go,slide,snap=interact(p,evidence)
            snap('startup',40)
            ready(p)
            p.wait_for_selector('canvas[data-model=start]')
            assert requested[1][0]=='m5-start.bin' and requested[1][1].startswith('bytes=')
            offset=int(requested[1][1][6:-1])
            assert 0<offset<=196608,requested
            snap('fast')
            c('colors')
            c('color:C1K')
            c('collapse')
            c('parts')
            c('toggle:hood')
            c('collapse')
            assert 'paint=C1K' in p.url and 'open=hood' in p.url
            snap('fast-hood')
            allow.set()
            p.wait_for_selector('canvas[data-model=fine]',timeout=25000)
            assert 'paint=C1K' in p.url and 'open=hood' in p.url
            snap('refined-hood')
            assert len(requested)==3,requested
            p.wait_for_function("""async()=>!!(await (await caches.open('pola-m5-shell')).keys())
                                .find(key=>key.url.includes('/m5.glb?'))""")
            p.reload(wait_until='domcontentloaded')
            ready(p)
            p.wait_for_selector('canvas[data-model=fine]')
            assert len(requested)==3,requested
            assert 'open=hood' in p.url and 'paint=C1K' in p.url
            return {'resumedFrom':offset,'startupBytes':len(start),'preservedView':True,'cachedReload':True}
        finally:
            prefix_seen.set()
            allow.set()
            web.shutdown()
            finish(p,[e for e in errors if 'ERR_CONTENT_LENGTH_MISMATCH' not in e],external)


def failure_and_recovery(browser,site):
    p=browser.new_page(viewport={'width':1000,'height':780})
    p.route('**/m5.glb*',lambda r:r.abort())
    p.goto(site+'#quality=fine&scene=v8&at=5000')
    p.wait_for_selector('#load .retry')
    p.locator('#load .retry').click()
    ready(p)
    assert 'quality=lite' in p.url
    p.wait_for_selector('#pistonGauge')
    p.context.close()
    return True


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline',type=Path,help='single self-contained HTML file')
    parser.add_argument('--evidence',type=Path,help='output folder for screenshots and check.json')
    parser.add_argument('--only',choices=['fine','lite','desktop','phone','file','portable','recovery','progressive'])
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    web=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(LAB.parents[1])))
    Thread(target=web.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{web.server_port}/BMWM5/m5-lab/'
    results={}
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
            results['browser']=browser.version
            tasks={
              'fine':lambda:audit(browser,url,'fine'),
              'lite':lambda:audit(browser,url,'lite'),
              'desktop':lambda:desktop(browser,url,args.evidence),
              'recovery':lambda:failure_and_recovery(browser,url),
              'progressive':lambda:progressive(browser,args.evidence),
              'file':lambda:portable(browser,(LAB/'index.html').as_uri(),None,name='file'),
            }
            if args.offline:
                single=args.offline.resolve().as_uri()
                tasks['portable']=lambda:portable(browser,single,args.evidence)
                tasks['phone']=lambda:portable(browser,single,args.evidence,phone=True,name='phone')
            if args.only and args.only not in tasks:
                parser.error('supply --offline for a portable or phone test')
            for name,test in tasks.items():
                if args.only and name!=args.only:continue
                print(name,flush=True)
                results[name]=test()
                print('pass',name,flush=True)
            if 'fine' in results and 'lite' in results:
                for field in ['kinds','positions','totals']:
                    assert results['fine']['inventory'][field]==results['lite']['inventory'][field]
            browser.close()
    finally:
        web.shutdown()
        web.server_close()
    if args.evidence:
        path=args.evidence/((args.only or 'check')+'.json')
        path.write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    else:
        print(json.dumps(results,ensure_ascii=False))


if __name__=='__main__':
    main()
