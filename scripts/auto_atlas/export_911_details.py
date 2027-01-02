"""Export the local 911 study's rendered views and packed wheel samples.

Usage: python scripts/auto_atlas/export_911_details.py path/to/911-model-study.html
No FBX, original materials, file paths or executable HTML are published.
"""
import argparse
import base64
import gzip
import io
import json
from pathlib import Path
import re
import struct

from PIL import Image

DEST = Path(__file__).resolve().parents[2] / 'Porsche911/compare'


def wheel(items):
    """Little-endian xyz, normals (i16), then triangle indices (u16) per mesh."""
    table, data = [], bytearray()
    for obj in items:
        vertices, indices = (base64.b64decode(obj[k], validate=True) for k in ('v', 'i'))
        count = len(vertices) // 12
        assert count and len(vertices) % 12 == 0 and len(indices) % 6 == 0
        assert all(i < count for i, in struct.iter_unpack('<H', indices))
        table.append([obj['group'], obj['material'], count, len(indices)//2])
        data.extend(vertices)
        data.extend(indices)
    assert {row[0] for row in table} == {'rim', 'disc', 'tire', 'caliper'}
    header = json.dumps(table, separators=(',', ':')).encode('ascii')
    packed = struct.pack('<I', len(header)) + header + data
    return base64.b64encode(gzip.compress(packed, compresslevel=9, mtime=0)).decode('ascii')


def export(source, dest):
    doc = source.read_text()
    dest.mkdir(parents=True, exist_ok=True)
    for key, name in [('site','carrera'), ('s','turbo'), ('gt','cup')]:
        for view in ['front','back','open','separate']:
            encoded = re.search(f'id="{key}-{view}" type="text/plain">data:image/png;base64,([^<]+)', doc)[1]
            with Image.open(io.BytesIO(base64.b64decode(encoded, validate=True))) as image:
                assert image.size == (1280,760)
                image.save(dest / f'{name}-{view}.webp', quality=91, method=6)
        if key != 'site':
            parts = json.loads(re.search(f'id="data-{key}" type="application/json">([^<]+)', doc)[1])
            # A plain script also works from local file: pages without a fetch server.
            (dest / f'{name}-wheel.js').write_text(
                f'globalThis.polaWheelData.{name}="{wheel(parts)}";\n', encoding='ascii')
            print(name, len(parts), 'meshes', sum(len(base64.b64decode(p['i']))//6 for p in parts), 'triangles')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--dest', type=Path, default=DEST)
    args = parser.parse_args()
    export(args.source, args.dest)
