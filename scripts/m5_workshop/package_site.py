"""Package the M5 workshop, guide and portable source tree, using an accepted check.py run."""
from pathlib import Path
from base64 import b64encode
import argparse
import hashlib
import html
import json
import re
import shutil
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LAB = ROOT / 'BMWM5/m5-lab'
SINGLE = 'BMW-M5-F90.html'
ARCHIVE = 'BMW-M5-F90-source.zip'


def guide(check, pictures, href):
    def image(key):
        return 'data:image/png;base64,' + b64encode((pictures / (key+'.png')).read_bytes()).decode()
    source = (LAB/'lessons.js').read_text(encoding='utf-8')
    lessons = re.findall(r"^lesson\('([^']+)','([^']+)','[^']+','([^']+)'",source,re.M)
    assert len(lessons) == check['desktop']['lessons'] == 18
    links = ''.join(f'<a href="{href}#scene={key}"><small>{i:02}　{short}</small>{html.escape(title)}<i>↗</i></a>'
                    for i, (key,short,title) in enumerate(lessons,1))
    scenes = [
        ('04-exploded','mode=explode&gap=82','整车拆解','先按总成观察车身与动力系统，再切到逐件模式。'),
        ('08-v8','scene=v8&at=3750','V8 点火顺序','点击下一次点火，观察做功起点如何在两列气缸之间切换。'),
        ('09-boost','scene=boost&at=4800&turbo=1&rotors=1','双涡管增压','顺着银色轴看热端涡轮与压气机叶轮怎样共同旋转。'),
        ('10-shift','scene=shift&gear=8&rpm=4800&at=4700','八挡传动比','输入 4,800 rpm，八挡速比 0.640，输出轴为 7,500 rpm。'),
        ('11-drive','scene=drive&axles=2WD&at=7867','M xDrive','从 2WD 切回四驱，观察分动箱通向前桥的支路。'),
        ('12-brake','scene=brake&wheel=rear&at=4900','前后制动','比较前六活塞固定钳与后单活塞浮动钳。'),
        ('13-suspension','scene=bump&wheel=rear&at=6860','五连杆后桥','拖动时间轴，观察五根连杆怎样引导后轮越过减速带。'),
        ('14-night','env=night&open=lights&high=1','夜间灯光','比较近光、远光和车尾制动灯。')
    ]
    gallery=''.join(f'<a class="plate" href="{href}#{html.escape(fragment)}">'
                    f'<img loading="lazy" width="1440" height="900" alt="{title}实测画面" src="{image(key)}">'
                    f'<b>{title}　↗</b><p>{caption}</p></a>' for key,fragment,title,caption in scenes)
    n = check['fine']['inventory']
    table=''.join(f'<a href="{href}#system={key}"><b>{item["name"]}</b>'
                  f'<span>{item["kinds"]} 类　{item["positions"]} 处</span></a>'
                  for key,item in n['totals'].items())
    return f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BMW M5 F90 · 互动导览</title>
<style>
*{{box-sizing:border-box}}body{{margin:0;color:#132641;background:#f4f7fb;font:16px/1.65 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}}main{{width:min(1200px,91%);margin:auto}}
header,footer,section{{padding:32px 0;border-bottom:1px solid #d8e1ec}}header,footer{{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;letter-spacing:1px}}
.logo{{width:44px;height:17px;transform:skewX(-30deg);display:inline-block;vertical-align:middle;margin:0 13px 0 6px;background:linear-gradient(to right,#1399ed 31%,transparent 31% 35%,#10316c 35% 66%,transparent 66% 70%,#da2037 70%)}}
a{{text-decoration:none;color:inherit}}a:hover,a:focus-visible{{color:#0750a5}}a:focus-visible{{outline:3px solid #498eed}}
.hero{{display:grid;grid-template-columns:31% 1fr;gap:5%;align-items:center}}small{{color:#185aa9;font:600 12px/1.6 ui-monospace,monospace;letter-spacing:1.2px}}
h1{{font:bold italic clamp(38px,5vw,70px)/1.05 Arial,sans-serif;letter-spacing:-2px;margin:15px 0 20px}}
h2{{font-size:24px;margin:0 0 19px}}p{{margin:8px 0;color:#536882}}.start{{display:inline-block;background:#064b9e;color:white;margin-top:17px;padding:13px 24px;border-radius:8px;font-weight:600}}.start:hover,.start:focus-visible{{color:white;background:#0c3671}}
img{{width:100%;height:auto;display:block;border:1px solid #dee8f1;border-radius:10px;box-shadow:0 7px 31px #14213a0a}}.hero img{{border-radius:14px}}
.tiles,.lessons,.systems{{display:grid;gap:25px 20px;grid-template-columns:repeat(2,minmax(0,1fr))}}
.plate b{{display:block;font-size:19px;margin-top:13px}}.plate p{{font-size:14px;margin:2px 0}}
.plate:hover img{{border-color:#3272ba}}.lessons{{grid-template-columns:repeat(3,minmax(0,1fr));gap:0 26px}}
.lessons small{{display:block;margin-bottom:4px}}.lessons a,.systems a{{position:relative;display:block;border-top:1px solid #dae4ee;padding:13px 24px 14px 0;font-size:15px}}i{{position:absolute;top:13px;right:5px;color:#115ea4}}.systems{{gap:0 32px}}.systems a{{display:flex;justify-content:space-between;padding-right:0}}.systems span{{color:#61728b}}.line{{font-size:14px;color:#526582}}footer{{border-bottom:0}}
@media(max-width:800px){{.hero,.tiles,.systems,.lessons{{grid-template-columns:1fr}}.hero{{gap:28px}}.hero img{{box-shadow:none}}header,footer{{padding:18px 0;font-size:12px;flex-wrap:wrap}}section{{padding:23px 0}}}}
</style></head>
<body><main><header><b><span class="logo"></span>拆开 M5</b><span>熾駒 Polaris　/　互动导览</span></header>
<section class="hero"><div><small>2018　·　F90　/　M xDrive</small>
<h1>BMW M5</h1><p>从打开机盖开始，看八个活塞怎样驱动曲轴，再沿变速箱和分动箱追踪动力，直到四个车轮。</p>
<p>8 个系统　·　{n['kinds']} 类部件　·　18 节课</p>
<a class="start" href="{href}">进入三维工坊　→</a></div>
<a href="{href}"><img alt="拆开 M5 整车探索首页" width="1440" height="900" src="{image('01-home')}"></a></section>
<section><h2>从实测画面进入现场</h2><p>点击任一画面进入相应视角。课程停在特写位置，点击播放或拖动进度条即可继续。</p><div class="tiles">{gallery}</div></section>
<section><h2>全部课程</h2><div class="lessons">{links}</div></section>
<section><h2>按系统找零件</h2><div class="systems">{table}</div></section>
<section class="line"><h2>使用与验证</h2>
<p>在浏览器里拖动旋转，用双指或滚轮缩放，点击标注或实体查看说明。按 / 搜索中英文零件名称。将导览与工坊保存在同一目录，或直接打开主站文件。</p>
<p>Chromium {html.escape(check['browser'])} 已验证精细与轻量模型、18 节课及测验、收藏与进度、试车、截图和离线运行。手机使用 390 × 844 触控视口模拟。外部资料和视频需要网络。</p>
<p>模型有 {n['positions']:,} 个可选位置，含总成、子件与分组。内部结构按 F90 原理重建，运动速度和局部间隙经过教学调整。原始车身及座舱由 RES1N 制作，按 CC BY 4.0 使用并改编。完整来源见工坊右上角「资料与模型说明」。</p></section>
<footer><span>BMW M5　/　F90</span><a href="{href}">返回整车探索　↑</a></footer></main></body></html>'''


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--evidence',type=Path,required=True)
    args=parser.parse_args()
    out, qa=args.output,args.evidence
    check=json.loads((qa/'check.json').read_text(encoding='utf-8'))
    assert check['portable']['offline'] and check['phone']['offline'] and check['recovery']
    assert (out/SINGLE).is_file()
    doc=guide(check,qa,SINGLE)
    (out/'M5-guide.html').write_text(doc,encoding='utf-8')
    shutil.copyfile(qa/'01-home.png',out/'M5-preview.png')
    shutil.copyfile(qa/'check.json',out/'M5-check.json')
    with zipfile.ZipFile(out/ARCHIVE,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        archive.writestr('M5-guide.html',doc.replace(SINGLE,'BMWM5/m5-lab/index.html'))
        archive.write(qa/'check.json','M5-check.json')
        archive.write(HERE/'README.md','README.md')
        for asset in ('workshop-frame.js','model-stream.js'):
            shared='AutoIndustry/assets/'+asset
            archive.write(ROOT/shared,shared)
        for path in sorted(LAB.rglob('*')):
            relative=path.relative_to(LAB)
            if not path.is_file() or any(p.startswith('.') for p in relative.parts):
                continue
            if relative.parts[0]=='dist' and relative.as_posix()!='dist/workshop.js':
                continue
            if path.suffix in {'.js','.html','.glb','.bin','.svg','.webp','.jpg','.css','.txt'}:
                archive.write(path,path.relative_to(ROOT).as_posix())
        for name in ('build.py','check.py','prepare_shell.py','factory_hood.py','startup.py','simplify.cjs','README.md','verify.js','package_site.py'):
            archive.write(HERE/name,(HERE/name).relative_to(ROOT).as_posix())
    with zipfile.ZipFile(out/ARCHIVE) as archive:
        assert archive.testzip() is None
        assert 'BMWM5/m5-lab/dist/workshop.js' in archive.namelist()
    files=[SINGLE,'M5-guide.html',ARCHIVE,'M5-preview.png','M5-check.json']
    (out/'SHA256SUMS.txt').write_text(''.join(hashlib.sha256((out/name).read_bytes()).hexdigest()+'  '+name+'\n'
                                            for name in files),encoding='utf-8')
    print('Verified',len(files),'deliverables')


if __name__=='__main__':
    main()
