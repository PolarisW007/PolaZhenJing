"""Build the vehicle guide, M5 chapters and legacy links from versioned local input."""
from html import escape
import json
from pathlib import Path
import re

from auto_atlas.catalogue import MODELS, SYSTEMS, M, P
from auto_atlas.m5 import CHAPTERS


ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / 'AutoIndustry'
ASSETS = '../AutoIndustry/assets'
PHOTOS = json.loads((Path(__file__).parent / 'auto_atlas/plates.json').read_text())
PRESS = 'https://newsroom.bmwgroup.com/global/'
BMW_INFO = PRESS + 'the-new-bmw-m5_20260722114152244'
BMW_SPEC = PRESS + 'download/532fbfa8-3331-4692-abda-1b9e4ec6cdd0/20260722114123374-696.pdf'
BMW_KIT = PRESS + 'download/c12295cd-e38a-483d-a584-a1cfa07138a8/20260722114123264-776.pdf'
BMW_BRAKES = 'https://newsroom.bmwgroup.com/americas/the-all-new-2018-bmw-m5-the-quintessential-high-performance-sedan'
BMW_HISTORY = 'https://www.bmw-m.com/en/topics/magazine-article-pool/der-bmw-m5-f90-von-2017.html.html'
PORSCHE_SPEC = 'https://newsroom.porsche.com/dam/jcr%3Ac96d5ec7-0422-48c9-941a-216511da809c/2020_911_Carrera_S_and_911_Carrera_4S_PDK_and_manual_transmission_US_specifications.pdf'
PORSCHE_ARTIST = 'https://sketchfab.com/3d-models/porsche-911-c4s-2020-aerokit-ee69c474a1cc4085944cde4cb7ae87db'
M5_ARTIST = 'https://sketchfab.com/3d-models/2018-bmw-m5-f90-5478e978bd634337adc8e3dc413fbfa3'
PORSCHE_LAB = 'https://porsche-911-lab.mesird.chatgpt.site/'
ARROW = '<span aria-hidden="true">↗</span>'
DOWN = '<span aria-hidden="true">↓</span>'
CUBE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/></svg>'


def put(path, source):
    text = '\n'.join(line.rstrip() for line in source.strip().splitlines()) + '\n'
    if not path.exists() or path.read_text() != text:
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_text(text, encoding='utf-8')


def bi(zh, en):
    return (f'<span data-ai-lang="zh" lang="zh-CN">{escape(zh)}</span>'
            f'<span data-ai-lang="en" lang="en">{escape(en)}</span>')


def pair(text):
    return bi(*text)


def ext(url, label):
    return f'<a href="{escape(url)}" target="_blank" rel="noopener noreferrer">{label} {ARROW}</a>'


def a(file, label, cls=''):
    return f'<a class="{cls}" href="{escape(file)}">{label}</a>'


def art(name, alt='', eager=False, prefix=ASSETS):
    w, h = {'p-cut': (1824, 1080), 'p-expanded': (1824, 1080),
            'p-front': (1440, 810), 'm-front': (1440, 810)}.get(name, (1000, 636))
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return f'<img src="{prefix}/atlas/{name}.webp" width="{w}" height="{h}" alt="{escape(alt)}" {load} decoding="async">'


def head(title, desc, kind, vehicle=None):
    portal = vehicle is None
    base = 'assets' if portal else ASSETS
    css = ['reader','language'] + ([] if portal else ['workshop']) + ['atlas']
    if portal:
        css.append('gallery')
    scripts = ['language','atlas']
    if vehicle == P:
        scripts.insert(0,'i18n/index.en')
    if vehicle:
        scripts += ['reader','/reading-map','workshop']
    styles = '\n  '.join(f'<link rel="stylesheet" href="{base}/{name}.css">' for name in css)
    files = '\n  '.join(f'<script defer src="{name[1:] if name.startswith("/") else base+"/"+name}.js"></script>' for name in scripts)
    if portal:
        styles = styles.replace('atlas.css"', 'atlas.css?v=gallery1"')
        files = files.replace('atlas.js"', 'atlas.js?v=gallery2"')
        # Wait for the deferred router before native lazy loading measures the images.
        # The listener also restores the original markup if either external script fails.
        files = """<script>
    document.documentElement.classList.add('atlas-start');
    document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.remove('atlas-start'));
  </script>
  <style>.atlas-start .portal main img {display:none}</style>
  """ + files
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="dark">
  <meta name="author" content="熾駒 Polaris">
  <meta name="description" content="{escape(desc)}">
  <title>{escape(title[0])} · PolaZhenjing</title>
  {styles}
  <script>window.atlasEnglishTitle = {json.dumps(title[1]+" · PolaZhenjing", ensure_ascii=False)};</script>
  {files}
</head>
<body class="atlas {kind}">
<a class="skip-link" href="#main-content">跳到正文</a>
{top(vehicle, kind)}
<main id="main-content" class="layout">"""


def top(vehicle, kind):
    brand = a('https://aipd.me/articles', 'PolaZhenjing', 'brand')
    back = a('../AutoIndustry/index.html' if vehicle else '#overview', bi('汽车工业','Auto Industry'), 'collection')
    if not vehicle:
        choices = (('#overview','汽车原理','How it works'),('#models','车型详解','Models'))
        links = ''.join(a(url,bi(zh,en)) for url,zh,en in choices)
    else:
        links = ''.join(f'<a href="../{v.folder}/index.html"' +
                        (' aria-current="page"' if v is vehicle and kind != 'chapter' else '') +
                        f'>{v.name[1]}</a>' for v in MODELS)
        links += a(('index.html' if kind == 'chapter' else '')+'#book-catalog',bi('系统目录','Contents'))
    return f"""<header class="topbar"><div class="topbar-inner">
  {brand}{back}
  <nav class="atlas-nav" aria-label="页面导航">{links}</nav>
</div></header>"""


def footer(label, viewer=False):
    dialog = """<dialog class="image-viewer" aria-label="大图预览">
  <button class="close-viewer" type="button" aria-label="关闭大图">×</button>
  <img alt="">
  <p class="viewer-caption"></p>
</dialog>""" if viewer else ''
    return f"""</main>
<footer class="page-footer"><span class="byline">熾駒 Polaris</span><span>{label}</span><a href="#main-content">回到顶部 ↑</a></footer>
{dialog}
</body>
</html>"""


def tabs(name, rows, chosen=0, icons=None):
    """Links and content remain readable without scripting. JS upgrades these to ARIA tabs."""
    links, content = [], []
    for i, (slug, label, html) in enumerate(rows):
        icon = icons[i] if icons else ''
        links.append(f'<a id="tab-{slug}" href="#{slug}" data-tab="{slug}">{icon}<span>{label}</span></a>')
        content.append(f'<div id="{slug}" class="switch-panel" data-pane="{slug}">{html}</div>')
    return (f'<div class="switch switch-{name}" data-switch="{name}" data-selected="{rows[chosen][0]}">'
            f'<div class="switch-nav">{"".join(links)}</div>\n' + '\n'.join(content) + '</div>')


def energy():
    policies = (
        ('ice','燃油','Combustion',('油箱','Fuel tank'),('发动机','Engine'),('变速箱','Gearbox'),
         '汽油在气缸内燃烧，燃气推动活塞，曲轴把往复运动变成旋转。变速箱调节转速与扭矩，轮胎推动路面，路面对轮胎的反作用力使车加速。',
         'Fuel burns in the cylinders. Pistons turn the crankshaft through connecting rods. The gearbox changes speed and torque. The tires push against the road and the road pushes the car forward.'),
        ('hybrid','混动','Hybrid',('燃油与电池','Fuel and battery'),('发动机与电机','Engine and motor'),('动力耦合机构','Power coupling'),
         '以并联混动为例，发动机与电机都能驱动车轮。电机可以起步、助力，也能在减速时发电。普通混动主要靠发动机和制动回收补电，插电式混动还能连接外部电源。',
         'In a parallel hybrid, the engine and motor can both drive the wheels. The motor can assist at launch and generate electricity on deceleration. A plug-in hybrid also accepts energy from an external supply.'),
        ('bev','纯电','Electric',('动力电池','Traction battery'),('逆变器与电机','Inverter and motor'),('减速器','Reduction gear'),
         '动力电池提供直流电，逆变器调节送往交流电机的电流，电机经减速器带动车轮。减速时电机可以回收一部分能量。当电池可接受的功率有限时，摩擦制动补足所需制动力。',
         'A battery supplies DC power. The inverter controls current to an AC motor, which drives a reduction gear. The motor can regenerate during deceleration. Friction brakes provide additional braking when the battery cannot accept all available power.'),
    )
    items = []
    for key,zh,en,first,second,third,desc,copy in policies:
        route = ''.join(f'<li>{pair(item)}</li>' for item in (first,second,third,('驱动轮','Driven wheels')))
        items.append((key,bi(zh,en),f'<ol class="flow">{route}</ol><p>{bi(desc,copy)}</p>'))
    return f"""<section id="power" class="power block">
    <div class="power-intro">
      <p class="kicker">01 &nbsp; / &nbsp; POWERTRAIN</p>
      <h2>{bi('动力从哪里来','Where power comes from')}</h2>
    </div>
    {tabs('power',items)}
  </section>"""


MODEL_LIMIT = 9


def model_card(v):
    """A card selects a vehicle. Its paired panel owns all navigation links."""
    slug = v.folder.lower()
    label = escape(v.label)
    art_id = escape(v.art)
    title = escape(v.name[1])
    return f"""<a id="tab-{slug}" href="#{slug}" data-tab="{slug}" class="car-tile tone-{art_id}">
        <span class="tile-id"><span>{title}</span><small>{escape(v.code)}</small></span>
        <span class="tile-selection" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m5 10 3.5 3.5L15 7"/></svg></span>
        <span class="type-shadow" aria-hidden="true">{label}</span>
        <span class="tile-photo">
          <img src="assets/atlas/{art_id}-show.webp" data-show="assets/atlas/{art_id}-show.webp" data-side="assets/atlas/{art_id}-side.webp" data-rear="assets/atlas/{art_id}-rear.webp" width="1280" height="604" decoding="async" loading="lazy" alt="">
        </span>
        <span class="tile-spec"><span>{pair(v.engine)}</span><span>{pair(v.driven)}</span></span>
      </a>"""


def model_panel(v):
    slug = v.folder.lower()
    facts = (('最大功率','Power',(v.power,)*2), ('峰值扭矩','Torque',(v.torque,)*2),
             ('轴距','Wheelbase',(v.wheelbase,)*2), ('变速箱','Transmission',v.gearbox))
    row = ''.join(f'<div><dt>{bi(zh,en)}</dt><dd>{pair(x) if x[0]!=x[1] else escape(x[0])}</dd></div>' for zh,en,x in facts)
    base = '../'+v.folder+'/'
    compare = a(base+'index.html#compare',bi('三款 911 对照','Compare three 911s')+ARROW,'text-cta') if v is P else ''
    extra_link = '\n              ' + compare if compare else ''
    shortcuts = ''.join(f'<a href="{base}{s.file}.html">{art(v.art+"-"+s.key, prefix="assets")}'
                        f'<span>{pair(s.name)}</span>{ARROW}</a>' for s in SYSTEMS)
    return f"""<div id="{slug}" class="model-panel switch-panel" data-pane="{slug}">
        <div class="selected-vehicle">
          <div class="car-notes">
            <p class="edition">{pair(v.edition)}</p>
            <h2>{pair(v.name)}</h2>
            <p>{pair(v.layout)}</p>
          </div>
          <div class="vehicle-options">
            <dl class="mechanical">{row}</dl>
            <div class="atlas-actions">
              {a(base+'index.html',CUBE+bi('进入 '+v.label+' 专题','Explore '+v.label)+ARROW,'cta')}
              {a(base+'index.html#book-catalog',bi('查看系统目录','Browse systems')+ARROW,'text-cta')}{extra_link}
            </div>
          </div>
        </div>
        <div class="vehicle-systems">
          <h3>{bi('系统直达','Explore a system')}</h3>
          <div class="vehicle-links">{shortcuts}</div>
        </div>
      </div>"""


def model_gallery(vehicles):
    slugs = [v.folder.lower() for v in vehicles]
    if not 1 <= len(slugs) <= MODEL_LIMIT:
        raise ValueError(f'车型数量必须在 1 到 {MODEL_LIMIT} 之间')
    if len(set(slugs)) != len(slugs) or not all(re.fullmatch('[a-z][a-z0-9-]*', s) for s in slugs):
        raise ValueError('车型标识须为不重复的 URL 短名')
    tiles = '\n      '.join(model_card(v) for v in vehicles)
    panels = '\n      '.join(model_panel(v) for v in vehicles)
    options = ''.join(f'<option value="{slug}">{escape(v.name[1])} · {escape(v.code)}</option>'
                      for v, slug in zip(vehicles, slugs, strict=True))
    angle = ''.join(f'<button type="button" data-angle="{key}" aria-pressed="{str(key=="show").lower()}">'
                    f'{bi(zh,en)}</button>' for key,zh,en in (
                        ('show','前侧','Front'), ('side','正侧','Side'), ('rear','后侧','Rear')))
    dots = ''.join(f'<i aria-hidden="true"></i>' for _ in vehicles)
    arrow = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
    return f"""<section class="models" id="models" aria-labelledby="gallery-title">
    <div class="gallery-head">
      <h1 id="gallery-title" tabindex="-1">{bi('车型详解','Explore models')}</h1>
      <div class="camera-bar js-only" role="group" data-label-zh="车身视角" data-label-en="Viewing angle">{angle}</div>
    </div>
    <div class="switch switch-model" data-switch="model" data-selected="{slugs[0]}" data-count="{len(vehicles)}">
      <div class="switch-nav car-rail">{tiles}</div>
      <div class="garage-control js-only"{' hidden' if len(vehicles)==1 else ''}>
        <button type="button" data-dir="-1" data-label-zh="上一款车型" data-label-en="Previous model">{arrow}</button>
        <span class="model-position" aria-hidden="true"><b>01</b><span class="model-marks">{dots}</span>{len(vehicles):02}</span>
        <button type="button" data-dir="1" data-label-zh="下一款车型" data-label-en="Next model">{arrow}</button>
        <label class="model-picker"><span>{bi('选择车型','Select model')}</span><svg viewBox="0 0 16 16" aria-hidden="true" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 6 5 5 5-5"/></svg>
          <select data-model-picker data-label-zh="选择车型" data-label-en="Select a model">{options}</select>
        </label>
      </div>
      <span class="model-announcement" aria-live="polite" aria-atomic="true"></span>
      {panels}
    </div>
  </section>"""


def systems():
    parts = []
    for i,s in enumerate(SYSTEMS,1):
        entries = ''.join(a('../'+v.folder+'/'+s.file+'.html',v.name[1]+' '+ARROW) for v in MODELS)
        parts.append(f"""<details name="overview" class="index-row" id="system-{s.key}"{' open' if i==1 else ''}>
        <summary><span class="sec-no">{i:02}</span><span>{pair(s.name)}</span><span class="sec-intro">{pair(s.brief)}</span><i aria-hidden="true"></i></summary>
        <div class="index-body">
          {art('p-'+s.key,prefix='assets')}
          <div><h3>{pair(s.brief)}</h3><p>{pair(s.principle)}</p>
            <p class="path">{pair(s.path)}</p>
            <div class="inline-links">{bi('车型图解','See in')}{entries}</div>
          </div>
        </div>
      </details>""")
    return '\n'.join(parts)


def portal():
    views = [('exploded',bi('拆解','Exploded'),art('p-expanded','Porsche 911 Carrera S · 992.1',False,'assets')),
             ('transparent',bi('透视','X-ray'),art('p-cut','Porsche 911 Carrera S · 992.1',False,'assets')),
             ('exterior',bi('整车','Exterior'),art('p-front','Porsche 911 Carrera S · 992.1',False,'assets'))]
    ref = 'https://afdc.energy.gov/vehicles/how-do-'
    power_links = ' '.join(ext(ref+suffix+'-work',name) for name,suffix in [('ICE','gasoline-cars'),('HEV','hybrid-electric-cars'),('PHEV','plug-in-hybrid-electric-cars'),('BEV','all-electric-cars')])
    return head(('汽车工业 · 整车构造与原理','Auto Industry · How a car works'),
                '从燃油、混动和纯电的动力原理出发，按系统拆解汽车，进入保时捷 911 和宝马 M5 的三维互动专题。','portal') + f"""
  <div id="principles">
  <section id="overview" class="atlas-cover">
    <div class="cover-copy">
      <p class="kicker">{bi('整车构造与原理','Automotive engineering')}</p>
      <h1 tabindex="-1">{bi('汽车如何运转','How a car works')}</h1>
      <p class="deck">{bi('从踏板到轮胎，动力怎样传到路面？打开车身，看发动机、传动和底盘怎样配合，让车加速、转弯和停下。','From pedal to pavement, follow the powertrain, chassis and controls that make a car accelerate, turn and stop.')}</p>
      <div class="atlas-actions">
        {a('#models', CUBE+bi('车型详解','Explore models') + ARROW,'cta')}
        {a('#power',bi('动力与系统','Power & systems')+DOWN,'text-cta')}
      </div>
    </div>
    <div class="cover-visual">
      {tabs('plate',views)}
      <a class="plate-label" href="../Porsche911/index.html">911 Carrera S &nbsp; / &nbsp; 992.1 {ARROW}</a>
    </div>
  </section>
  {energy()}
  <section class="systems block" id="systems">
    <div class="block-title">
      <p class="kicker">02 &nbsp; / &nbsp; SYSTEM INDEX</p>
      <h2>{bi('整车系统','Vehicle systems')}</h2>
    </div>
    {systems()}
  </section>
  </div>
  {model_gallery(MODELS)}
  <aside class="credits">
    <p>{bi('动力原理','Powertrains')} · U.S. Department of Energy &nbsp; {power_links}</p>
    <p>{bi('车型资料','Technical data')} &nbsp; {ext(PORSCHE_SPEC,'Porsche 911')} {ext(BMW_SPEC,'BMW M5')}</p>
    <p>{bi('插图由本站工坊渲染，车身模型经过分组、几何与材质调整。','Workshop renders use adapted body geometry, grouping and materials.')}
       {ext(PORSCHE_ARTIST,'911 · JK3Dstudios')} {ext(M5_ARTIST,'M5 · RES1N')} {ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} {ext(PORSCHE_LAB,bi('911 工坊原作','Original 911 workshop'))}</p>
  </aside>
""" + footer(bi('汽车工业','Auto Industry'))


def topic_top(v):
    action = (a('911-specs.html',bi('双语参数手册','Specs & audio')+ARROW,'specs-link') if v is P
              else a('#data',bi('原厂参数','Specifications')+DOWN,'specs-link'))
    return f"""
  <header class="topic-head">
    <h1>{pair(v.name)}</h1>
    <div class="topic-variant"><strong>{v.code}</strong> <span>{pair(v.edition)}</span></div>
    <div class="topic-actions">
      {a('#book-catalog',bi('系统图解','Systems')+DOWN)}{a('#compare',bi('车型对照','Compare')+DOWN) if v is P else ''}{action}
    </div>
  </header>
  <section class="workshop" id="workshop" aria-labelledby="workshop-title">
    <nav class="workshop-bar" aria-label="互动工坊工具栏">
      <h2 id="workshop-title">{CUBE}{bi('三维拆车','3D workshop')}</h2>
      <div class="workshop-lessons"></div>
      <div class="workshop-tools">
        <a class="workshop-open" href="{v.lab}/index.html" target="_blank" rel="noopener">{bi('独立打开','Open separately')}</a>
      </div>
    </nav>
    <div class="workshop-stage"><noscript>{a(v.lab+'/index.html',bi('单独打开三维工坊','Open the workshop'))}</noscript></div>
    <nav class="workshop-foot" aria-label="图解与章节"></nav>
  </section>"""


def compare_911():
    views = [('front','前侧','Front'), ('back','后侧','Rear'), ('open','座舱','Cabin'), ('separate','拆轮','Wheels')]
    cars = [
        ('carrera', 'Carrera S', '2020', [
            ('从圆灯沿翼子板看到车门，后轮拱前的侧面平滑连贯。','Trace the front fender past the door. The flank flows smoothly into the rear arch.'),
            ('尾部看升降式扰流板收起后，如何与后盖连成一体。','The retractable spoiler sits flush with the rear deck when stowed.'),
            ('前排两张独立座椅之间是中央通道，后方还有两张小座椅。','A console separates the front seats. Two smaller seats sit behind them.'),
            ('看轮圈中心周围的五颗螺栓。制动机构可在上方工坊单独拆看。','Look for five bolts around the hub. Explore the brakes in the main workshop above.')]),
        ('turbo', 'Turbo S', '2021', [
            ('后轮拱前多了侧进气口。再看前保险杠两侧的进气开口。','An intake appears just ahead of each rear wheel. Compare the openings in the front bumper.'),
            ('从车尾看宽大的后翼子板，再看尾翼和后盖之间的空隙。','Notice the broad rear fenders and the gap between the spoiler and rear deck.'),
            ('保留前后两排座椅。沿座舱两侧向后看，能找到侧进气口的位置。','Two rows of seats remain. Follow the outer edges of the cabin back to the side intakes.'),
            ('金色卡钳夹在制动盘边缘。旋转下方的轮组，观察它与轮辐之间的间距。','The gold caliper straddles the disc. Rotate the 3D wheel to inspect the clearance behind the spokes.')]),
        ('cup', 'GT3 Cup', '2021', [
            ('前盖开孔，车头下沿的前唇向前伸出。尾翼在这个角度也很醒目。','Look for the front lid vents, the projecting splitter and the high rear wing.'),
            ('高位尾翼通过支架固定。对照另外两辆车，看翼面离后盖有多高。','Brackets hold the fixed wing well above the rear deck. Compare its height with both road cars.'),
            ('沿交叉的防滚架钢管看向驾驶位，后排空间也被纳入防护结构。','Follow the roll cage around the driver and back through the space occupied by rear seats in the road cars.'),
            ('观察轮圈中心的红色锁紧件，再与 Carrera S 的五颗螺栓对照。','Compare the red center lock with the five wheel bolts on the Carrera S.')])
    ]
    topics = [
        ('all','全轮组','Assembly','沿车轴从内向外看，制动盘藏在轮圈内，轮胎包住轮圈。','The brake disc fits inside the rim. The tire wraps around the rim.'),
        ('caliper','制动卡钳','Caliper','卡钳固定在轮架一侧。踩下制动踏板时，活塞推动摩擦片夹紧旋转的制动盘。','The caliper stays with the wheel carrier. Its pistons press the pads against the spinning disc.'),
        ('disc','制动盘与轮心','Disc & hub','制动盘随车轮旋转。摩擦片夹住盘面，车轮减速，动能转化为热。','The disc turns with the wheel. Friction at the pads slows it down and converts kinetic energy to heat.'),
        ('rim','轮圈','Rim','轮辐把轮心与外圈连在一起。换到内侧观察轮圈给卡钳留出的空间。','The spokes connect the hub to the rim. Rotate to the inside to see the space for the caliper.'),
        ('tire','轮胎','Tire','胎面接触路面，胎侧在负载下弯曲。切换两车，比较胎面花纹。','The tread meets the road and the sidewall flexes under load. Switch cars to compare tread patterns.')
    ]
    def toggle(key, value, title, active=False):
        return f'<button type="button" data-{key}="{value}" aria-pressed="{str(active).lower()}">{title}</button>'

    selectors = ''.join(toggle('angle', key, bi(zh,en), key=='front') for key, zh, en in views)
    targets = ''.join(toggle('sample',key,label,key=='turbo') for key,label,_,_ in cars[1:])
    parts = ''.join(toggle('piece', key, bi(zh,en), key=='all') for key, zh, en, *_ in topics)
    notes = ''.join(f'<p data-info="{k}"{" hidden" if k!="all" else ""}>{bi(zh,en)}</p>' for k, _, _, zh, en in topics)
    cards = []
    for key,model,year,captions in cars:
        desc = ''.join(f'<span data-caption="{v}"{" hidden" if v!="front" else ""}>{pair(text)}</span>'
                       for (v,_,_),text in zip(views,captions,strict=True))
        cards.append(f"""<article class="detail-card">
        <header><h3>911 {model}</h3><small>{year}</small></header>
        <button type="button" data-car="{key}" aria-haspopup="dialog">
          <img src="compare/{key}-front.webp" width="1280" height="760" loading="lazy" decoding="async" alt="911 {model}">
          <span class="expand-icon" aria-hidden="true">⤢</span>
        </button>
        <p>{desc}</p>
      </article>""")
    close = f'<button type="button" class="close-detail" data-close>{bi("关闭","Close")} <span aria-hidden="true">×</span></button>'
    return f"""
  <section id="compare" aria-labelledby="compare-title">
    <div class="detail-head">
      <div><p class="kicker">992 &nbsp; / &nbsp; {bi('车型对照','Model comparison')}</p>
        <h2 id="compare-title">{bi('三款 911 并排看','Three takes on the 911')}</h2>
      </div>
      <div class="detail-switch" role="group" aria-label="视角 / View">{selectors}</div>
    </div>
    <div class="detail-grid">{''.join(cards)}</div>
    <div class="detail-wheel">
      <div><h3>{bi('拆开左后轮','Inside the left rear wheel')}</h3>
        <p>{bi('选择一辆车，旋转轮组，分离轮胎、轮圈和制动部件。','Choose a car, rotate its wheel and separate the tire, rim and brakes.')}</p>
      </div>
      <div class="detail-launch">
        <button type="button" data-load="turbo" aria-haspopup="dialog">{CUBE} Turbo S <span>3D ↗</span></button>
        <button type="button" data-load="cup" aria-haspopup="dialog">{CUBE} GT3 Cup <span>3D ↗</span></button>
      </div>
    </div>
    <div class="detail-focus">
      <strong>{bi('Carrera S 局部特写','Carrera S close-ups')}</strong>
      {a('911-lab/index.html#part=tire&detail=solo',bi('胎纹与规格','Tread and markings')+ARROW)}
      {a('911-lab/index.html#part=seatBack&detail=solo',bi('座椅靠背','Seat backrest')+ARROW)}
    </div>
    <p class="detail-credit">{bi('点击车图可放大。三车按同一视角渲染，配色为示意，画面比例和拆分间距已调整。','Select an image to enlarge it. The views share a camera angle. Colors are illustrative and scale and spacing vary.')}</p>
    <dialog id="detail-photo" aria-labelledby="detail-name">
      <div class="detail-bar"><h3 id="detail-name"></h3>{close}</div>
      <img width="1280" height="760" alt="">
      <div class="detail-bar"><button type="button" data-prev>← {bi('上一辆','Previous')}</button>
        <button type="button" data-next>{bi('下一辆','Next')} →</button></div>
    </dialog>
    <dialog id="detail-viewer" aria-labelledby="wheel-title">
      <div class="detail-bar">
        <h3 id="wheel-title">{bi('左后轮拆解','Left rear wheel')}</h3>
        <div class="detail-switch">{targets}</div>{close}
      </div>
      <div class="wheel-display">
        <div class="wheel-stage">
          <div class="wheel-canvas" tabindex="0" role="group" aria-label="方向键旋转，加减键缩放 / Arrow keys rotate, plus and minus zoom"></div>
          <p role="status" data-wait>{bi('正在加载轮组…','Loading wheel…')}</p>
          <div data-failed hidden role="status"><img alt="">
            <p>{bi('三维暂不可用，先看拆分图。','3D is unavailable. Showing the exploded view.')}</p>
            <button type="button" data-retry>{bi('重试','Retry')}</button>
          </div>
        </div>
        <aside>
          <div class="detail-switch">{parts}</div>
          <div class="wheel-notes" aria-live="polite">{notes}</div>
        </aside>
      </div>
      <div class="detail-bar wheel-control">
        <button type="button" data-fit>{bi('合拢','Assemble')}</button>
        <label><span>{bi('拆分','Spread')}</span><input type="range" min="0" max="100" value="100"><output>100%</output></label>
        <button type="button" data-reset>{bi('复位','Reset')}</button>
      </div>
      <p class="wheel-tips">{bi('拖动旋转，滚轮或双指缩放。选择「全轮组」调节拆分距离。','Drag to rotate. Scroll or pinch to zoom. Select Assembly to adjust the spacing.')}</p>
    </dialog>
  </section>"""


def chapter_cards(v):
    title = ('911 的七大系统与座舱','Seven systems and the 911 cabin') if v is P else ('M5 的七大系统与座舱','Seven systems and the M5 cabin')
    cards = []
    for i,(s,entry,scene) in enumerate(zip(SYSTEMS,v.chapters,v.lessons,strict=True),1):
        cards.append(f"""<li id="read-{s.key}" class="system-card">
          <a class="system-photo" href="{s.file}.html" tabindex="-1" aria-hidden="true">{art(v.art+'-'+s.key)}</a>
          <div class="system-copy">
            <p class="sec-no">{i:02} &nbsp; / &nbsp; {s.key.upper()}</p>
            <h3><a href="{s.file}.html">{pair(s.name)} {ARROW}</a></h3>
            <p>{pair(entry)}</p>
            <div class="inline-links">
              <a href="index.html?system={s.key}#workshop" data-system="{s.key}">{CUBE}{bi('定位系统','Isolate')}</a>
              <a href="index.html?lesson={scene}#workshop" data-replay="{scene}">{bi('观看演示','Play lesson')} <span aria-hidden="true">▷</span></a>
            </div>
          </div>
        </li>""")
    extras = (a('appendix.html',bi('附录与视频出处','Appendix and videos')+ARROW) + a('911-specs.html',bi('五款 911 参数与点读','Specs and audio for five models')+ARROW)
              if v is P else a('#data',bi('原厂规格与资料','Technical references')+DOWN))
    notes = (bi('图解以美规后驱 Carrera S、八挡 PDK 为主。互动模型用于认识位置和动作，选装件与其他版本另作说明。',
                'The illustrated case is the US rear-drive Carrera S with eight-speed PDK. The workshop illustrates location and motion. Options and other variants are identified separately.')
             if v is P else
             bi('以 F90 首发标准版为例。三维模型说明部件位置和运动，十种车漆为屏幕模拟，默认宝石青 475。原厂照片可能展示选装件。',
                'This is the original standard F90. The model illustrates component layout and motion. The ten simulated finishes default to Black Sapphire 475. Press photos may show options.'))
    body = '\n'.join(cards)
    return f"""
  <section class="catalog-block" aria-labelledby="book-catalog">
    <div class="chart-head" id="book-catalog">
      <div><p class="kicker">{v.code} &nbsp; / &nbsp; SYSTEM GUIDE</p><h2>{pair(title)}</h2></div>
      <p>{pair(v.layout)}</p>
    </div>
    <div class="fact-strip">
      {facts(((v.power,'最大功率','Peak power'),(v.torque,'峰值扭矩','Peak torque'),(v.wheelbase,'轴距','Wheelbase')))}
      <p>{notes}</p>
    </div>
    <ol class="catalog atlas-catalog">
      {body}
    </ol>
    <div class="catalog-end inline-links">{extras}</div>
  </section>"""


def facts(items):
    return '<dl class="facts">' + ''.join(f'<div><dt>{bi(z,e)}</dt><dd>{escape(k)}</dd></div>' for k,z,e in items) + '</dl>'


def more_models(v):
    items = [a('../AutoIndustry/index.html#models', bi('车型详解','Model studies'))]
    items += [a('../'+car.folder+'/index.html',car.name[1]+' '+ARROW) for car in MODELS if car is not v]
    return '<nav class="more-cars inline-links">'+' '.join(items)+'</nav>'


def normalize_porsche(file, source):
    # Only local media move up a level. Leave original external links and inline English intact.
    source = re.sub(r'((?:src|href)=")assets/', r'\1../AutoIndustry/assets/', source)
    if file == '911-specs.html':
        return source
    source = source.replace('<a class="collection" href="index.html">','<a class="collection" href="../AutoIndustry/index.html">')
    if 'src="reading-map.js"' not in source:
        source = source.replace('<script src="../AutoIndustry/assets/workshop.js"', '<script src="reading-map.js" defer></script>\n  <script src="../AutoIndustry/assets/workshop.js"')
    if 'assets/language.css' not in source:
        source = source.replace('<script src="../AutoIndustry/assets/reader.js"', f"""<link rel="stylesheet" href="{ASSETS}/language.css">
  <script src="{ASSETS}/i18n/{Path(file).stem}.en.js" defer></script>
  <script src="{ASSETS}/language.js" defer></script>
  <script src="{ASSETS}/reader.js?v=2" """.rstrip())
    return source


def porsche():
    folder = ROOT/P.folder
    for file in sorted(folder.glob('*.html')):
        existing = normalize_porsche(file.name,file.read_text())
        if file.name == 'index.html':
            # Keep all the numbered illustrations, article anchors and chapter links from the reader.
            start = existing.index('  <div class="reading-shell">')
            article = existing[start:existing.index('</main>',start)]
            article = article.split('<nav class="more-cars')[0].rstrip()
            if 'class="reading-cover"' not in article:
                art = ASSETS + '/media/cover.webp'
                cover_link = f'<a class="reading-cover" data-zoom href="{art}"><img width="1086" height="720" loading="lazy" src="{art}" alt="深绿色保时捷 911 的前轮、翼子板和前灯"></a>'
                article = article.replace('<aside class="sidebar">', '<aside class="sidebar">\n      '+cover_link)
            intro = head(('保时捷 911 整车构造与原理图解','Porsche 911 · Engineering and components'),
                '以北美 2020 年款 911 Carrera S Coupé 为案例，图解七大系统、水平对置发动机与座舱。','topic porsche',P)
            intro = intro.replace('</head>', """  <link rel="stylesheet" href="compare/detail.css">
  <script type="importmap">{"imports":{"three":"./911-lab/vendor/three.module.min.js"}}</script>
  <script defer src="compare/detail.js"></script>
</head>""")
            existing = (intro + topic_top(P) + compare_911() + chapter_cards(P) + '\n' + article + '\n' +
                        more_models(P) + '\n' + footer(bi('保时捷 911 整车图解','Porsche 911 illustrated'),True))
        put(file,existing)


def references(page, extra=False):
    links = [ext(BMW_SPEC,bi('原厂规格表','Technical data')),
             ext(BMW_KIT+f'#page={page}',bi('技术说明 · 第 '+str(page)+' 页','Press kit · p. '+str(page))),
             ext(BMW_INFO,bi('发布资料与图片','Press materials'))]
    if extra:
        links.append(ext(BMW_BRAKES,bi('北美制动规格','US brake specifications')))
    return '<div class="references inline-links"><strong>BMW Group</strong>'+''.join(links)+'</div>'


def bmw_index():
    rows = (
        ('车型','Variant','F90 标准版，2017 年 8 月首发，四门五座。','Standard F90, introduced in August 2017, four doors and five seats.'),
        ('发动机','Engine','S63 V8，4,395 cm³。缸径 89.0 mm，行程 88.3 mm，每缸四气门。','S63 V8, 4,395 cm³. Bore 89.0 mm, stroke 88.3 mm, four valves per cylinder.'),
        ('功率与扭矩','Output','441 kW（约 600 PS） / 5,600–6,700 r/min。750 N·m / 1,800–5,600 r/min。','441 kW (about 600 PS) at 5,600–6,700 rpm. 750 N·m at 1,800–5,600 rpm.'),
        ('传动','Drivetrain','八挡 M Steptronic，带 Drivelogic。M xDrive 可变四驱，主动式 M 后桥差速器。','Eight-speed M Steptronic with Drivelogic. Variable M xDrive and an Active M Differential at the rear.'),
        ('悬架与制动','Chassis','前双叉臂、后五连杆。标准 M 复合制动器，M 碳陶瓷制动器为选装。','Double wishbones up front, five links at the rear. M compound brakes as standard, M carbon ceramics optional.'),
        ('标准轮胎','Standard tires','前 275/40 ZR 19，后 285/40 ZR 19。20 英寸轮圈为选装。','275/40 ZR 19 front and 285/40 ZR 19 rear. Optional 20-inch wheels.'),
        ('尺寸与质量','Dimensions and mass','4,965 × 1,903 × 1,473 mm。空载质量 1,855 kg，按原厂欧洲规格计入驾驶者后为 1,930 kg。','4,965 × 1,903 × 1,473 mm. Unladen weight is 1,855 kg or 1,930 kg including the driver under the EU convention.'),
        ('性能','Performance','0–100 km/h 用时 3.4 s。限速 250 km/h，选装 M 驾驶者套装后为 305 km/h。','0–100 km/h in 3.4 s. Governed at 250 km/h, or 305 km/h with the M Driver’s Package.'),
    )
    table = ''.join(f'<tr><th scope="row">{bi(k,n)}</th><td>{bi(z,e)}</td></tr>' for k,n,z,e in rows)
    return head(('宝马 M5 · F90 三维拆车与系统图解','BMW M5 F90 · Interactive workshop'),
                '宝马 M5 F90 首发标准版的三维拆车、V8 双涡轮、M xDrive 与整车系统图解。','topic bmw',M) + topic_top(M) + chapter_cards(M) + f"""
  <section class="data-sheet" id="contents">
    <p class="kicker">F90 &nbsp; / &nbsp; TECHNICAL DATA</p>
    <h2 id="data">{bi('首发标准版参数','Launch specifications')}</h2>
    <p>{bi('主表采用 BMW 2017 年 8 月欧洲首发数据。Competition、CS 及后续混动车型另有各自的规格。','Figures follow BMW’s August 2017 European launch data. The Competition, CS and subsequent hybrid models have separate specifications.')}</p>
    <table><tbody>{table}</tbody></table>
    {references(4)}
    <aside class="credits">
      <p>{bi('官方车型沿革','Model history')} · {ext(BMW_HISTORY,'BMW M · F90')}</p>
      <p>{bi('实拍图片由 BMW Group 发布，图注标明原图编号。三维结构按原理简化，示意管路和间距仅用于理解工作关系。',
            'Press photographs are identified by BMW Group image numbers. Workshop geometry, routing and spacing are simplified to explain operation.')}</p>
      <p>{bi('三维车身基于 RES1N 的 2018 BMW M5 模型，调整分组、机盖曲面、材质与活动部件。','Body adapted from RES1N’s 2018 BMW M5 with new grouping, hood geometry, materials and moving parts.')}
         {ext(M5_ARTIST,'RES1N')} · {ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}</p>
    </aside>
  </section>
  {more_models(M)}
""" + footer('BMW M5 &nbsp; / &nbsp; F90',True)


def figure(item, index):
    code = item.figure
    if code in PHOTOS:
        src = f'media/P902{code}.jpg'
        w,h = PHOTOS[code]['size']
        credit = ext(PHOTOS[code]['url'],'BMW Group · P902'+code)
        photo = 'photograph'
    else:
        name = 'm-'+code+'.webp'
        shared = (HOME/'assets/atlas'/name).exists()
        src = (ASSETS+'/atlas/' if shared else 'media/')+name
        w,h = (1640,1060) if code == 'expanded' else ((1000,636) if shared else (1010,652))
        credit = bi('三维结构示意','Workshop illustration')
        photo = 'rendering'
    loading = 'loading="lazy"' if index else 'fetchpriority="high"'
    return f"""<figure class="chapter-figure {photo}">
      <a class="figure-media" href="{src}" data-zoom>
        <img src="{src}" width="{w}" height="{h}" alt="{escape(item.caption[0])}" data-alt-en="{escape(item.caption[1])}" {loading}>
      </a>
      <figcaption>{pair(item.caption)} <small>{credit}</small></figcaption>
    </figure>"""


def bmw_chapter(pos, system, chapter):
    nav = ''.join(f'<li><a href="{s.file}.html"' + (' aria-current="page"' if i==pos else '') +
                  f'><span class="chapter-no">{i+1:02}</span><span>{pair(s.name)}</span></a></li>' for i,s in enumerate(SYSTEMS))
    local = ''.join(f'<li><a href="#{t.anchor}">{pair(t.title)}</a></li>' for t in chapter.sections)
    sections = []
    for j,t in enumerate(chapter.sections):
        sections.append(f"""<section class="m5-unit">
        <h2 id="{t.anchor}"><span class="sec-no">{pos+1:02}.{j+1:02}</span> {pair(t.title)}</h2>
        <p>{pair(t.copy)}</p>
        {figure(t,j)}
      </section>""")
    def turn(i):
        title = bi('上一章','Previous') if i<pos else bi('下一章','Next')
        if i < 0 or i >= len(SYSTEMS):
            return a('index.html#book-catalog',bi('系统目录','Contents'))
        return a(SYSTEMS[i].file+'.html','<small>'+title+'</small>'+pair(SYSTEMS[i].name))
    title = tuple('BMW M5 F90 · '+x for x in system.name)
    units = '\n'.join(sections)
    return head(title,M.chapters[pos][0],'chapter',M)+f"""
  <div class="reading-shell">
    <aside class="sidebar">
      <details class="book-nav" open>
        <summary>{bi('系统目录','Contents')}</summary>
        <nav><ul>{nav}</ul></nav>
      </details>
      <details class="local-nav">
        <summary>{bi('本章目录','In this chapter')}</summary>
        <nav><ul>{local}</ul></nav>
      </details>
    </aside>
    <article class="reader m5-reader">
      <header>
        <p class="kicker">BMW M5 &nbsp; / &nbsp; F90 &nbsp; / &nbsp; {pos+1:02}</p>
        <h1>{pair(system.name)}</h1>
        <p class="m5-question">{pair(chapter.question)}</p>
        <p class="path">{pair(chapter.path)}</p>
        {facts(chapter.spec)}
        <a class="text-cta" href="index.html?system={system.key}#workshop">{CUBE}{bi('在三维车上定位本系统','Locate this system in 3D')}{ARROW}</a>
      </header>
      {units}
      {references(chapter.pages, pos==4)}
      <nav class="chapter-pagination" aria-label="前后章节">{turn(pos-1)}{turn(pos+1)}</nav>
    </article>
  </div>
""" + footer('BMW M5 &nbsp; / &nbsp; F90',True)


def reading_map():
    lesson_names = {
        'open':('开舱','Open panels'), 'v8':('V8 做功','V8 cycle'), 'boost':('双涡轮','Twin turbos'),
        'drive':('M xDrive','M xDrive'), 'oil':('机油循环','Oil flow'), 'aero':('外部气流','Airflow'),
        'start':('起动与供电','Starting'), 'shift':('八挡换挡','Shifting'), 'diff':('后桥差速','Rear differential'),
        'brake':('液压制动','Braking'), 'steer':('转向','Steering'), 'wet':('稳定控制','Stability'),
        'bump':('悬架行程','Suspension travel'), 'ac':('空调制冷','Cabin cooling'),
        'heat':('冷却液','Coolant'), 'exhaust':('排气','Exhaust'), 'lights':('灯光','Lights'), 'seat':('驾驶位','Cockpit'),
    }
    groups, systems, lessons, ids = [], {}, {}, set()
    for sys,chapter in zip(SYSTEMS, CHAPTERS, strict=True):
        systems[sys.key] = [sys.file, chapter.sections[0].anchor, *sys.name]
        for unit in chapter.sections:
            parts = unit.parts.split()
            if not ids.isdisjoint(parts):
                raise ValueError(f'Duplicate part IDs in {unit.anchor}')
            ids.update(parts)
            groups.append(([sys.file,unit.anchor,*unit.title],unit.parts))
            if unit.lesson:
                lessons[unit.lesson] = [sys.file,unit.anchor,*lesson_names[unit.lesson]]
    assert len(ids) == 449 and set(lesson_names)==set(lessons)
    def js(obj):
        return json.dumps(obj,ensure_ascii=False)
    records = ',\n'.join('    '+js(item) for item in groups)
    return f"""// Generated from scripts/auto_atlas/m5.py by build_vehicle_atlas.py
(() => {{
  const partTopics = new Map([
{records}
  ].flatMap(([target, ids]) => ids.split(' ').map(id => [id,target])));
  window.autoWorkshop = {{
    model: 'BMW M5', quick: ['v8','boost','drive'], partTopics,
    systems: {js(systems)},
    lessons: {js(lessons)},
    credit: ['原厂资料','BMW Group'], source: '{BMW_INFO}'
  }};
}})();"""


def legacy(path, target, label):
    # A literal destination keeps query strings and fragments but never accepts a redirect URL.
    put(path,f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{label} · PolaZhenjing</title>
  <script>location.replace('{target}' + location.search + location.hash)</script>
  <noscript><meta http-equiv="refresh" content="0;url={target}"></noscript>
</head>
<body><a href="{target}">{label} ↗</a></body>
</html>""")


def build():
    porsche()
    for v in MODELS:
        assert len(v.chapters)==len(v.lessons)==len(SYSTEMS)
        legacy(HOME/v.lab/'index.html',f'../../{v.folder}/{v.lab}/index.html',v.name[0])
    for file in (ROOT/P.folder).glob('*.html'):
        if file.name != 'index.html':
            legacy(HOME/file.name,'../Porsche911/'+file.name,'保时捷 911')
    put(ROOT/M.folder/'reading-map.js', reading_map())
    for pos,(sys,chapter) in enumerate(zip(SYSTEMS, CHAPTERS, strict=True)):
        put(ROOT/M.folder/(sys.file+'.html'),bmw_chapter(pos,sys,chapter))
    put(ROOT/M.folder/'index.html', bmw_index())
    put(HOME/'index.html',portal())


if __name__ == '__main__':
    build()
