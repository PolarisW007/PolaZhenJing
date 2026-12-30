"""Build the two local-file entry points for the BMW F90 workshop."""
import argparse
import base64
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
LAB = ROOT / "AutoIndustry/m5-lab"

def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')

def replace_file(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as temp:
        stage = Path(temp) / path.name
        stage.write_text(payload, encoding='utf-8')
        stage.replace(path)

def build(tool, output):
    script = subprocess.check_output([
        str(Path(tool).resolve()), 'app.js', '--bundle', '--format=esm',
        '--target=es2022', '--minify', '--legal-comments=inline', '--charset=utf8',
        '--alias:three=./vendor/three.module.min.js'
    ], cwd=LAB).decode('utf-8')
    models = {name: encoded(LAB / name) for name in ('m5.glb','m5-lite.glb')}
    maps = {p.name: 'data:image/jpeg;base64,' + encoded(p)
            for p in sorted((LAB / 'maps').glob('*.jpg'))}
    assert len(maps)==8
    libraries = '\n'.join(p.read_text(encoding='utf-8')
                          for p in sorted((LAB/'vendor').glob('*LICENSE.txt')))
    assets = 'const assets=' + json.dumps(models) + ';\n'
    loader = '''globalThis.m5Offline={
      maps:FULL_MAPS,
      model(file){
        const value=atob(assets[file]),bytes=new Uint8Array(value.length);
        for(let i=0;i<value.length;i++)bytes[i]=value.charCodeAt(i);
        for(const id of Object.keys(assets))delete assets[id];
        return bytes.buffer
      }
    };\n'''.replace('FULL_MAPS',json.dumps(maps))
    prefix = '/*\n' + libraries.replace('*/','* /') + '\n*/\n(async()=>{"use strict";\n'
    code = prefix + assets + loader + script + '\n})();\n'
    replace_file(LAB/'dist/workshop.js',code)
    html = (LAB/'index.html').read_text(encoding='utf-8')
    for sheet in ('style.css','theme.css'):
        source='<link rel="stylesheet" href="./'+sheet+'">'
        assert source in html
        html = html.replace(source,'<style>\n'+(LAB/sheet).read_text(encoding='utf-8')+'\n</style>')
    html = re.sub(r'<script type="importmap">.*?</script>','',html)
    html = html.replace('./start.webp','data:image/webp;base64,'+encoded(LAB/'start.webp'))
    html = html.replace('./mark.svg','data:image/svg+xml;base64,'+encoded(LAB/'mark.svg'))
    code = code.replace('./cutaway.webp','data:image/webp;base64,'+encoded(LAB/'cutaway.webp'))
    code = re.sub(r'</script',r'<\\/script',code,flags=re.I)
    placeholder = '<script src="./launch.js"></script>'
    assert placeholder in html
    html = html.replace(placeholder,'<script>\n'+code+'\n</script>')
    assert '<iframe' not in html and '<script src=' not in html
    replace_file(Path(output),html)
    print('Ready',output,Path(output).stat().st_size,'bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--esbuild',default=os.environ.get('ESBUILD') or shutil.which('esbuild'))
    parser.add_argument('--output',type=Path,default=LAB/'dist/BMW-M5-F90.html')
    args=parser.parse_args()
    if not args.esbuild:parser.error('esbuild is required. Provide --esbuild PATH.')
    build(args.esbuild,args.output)
