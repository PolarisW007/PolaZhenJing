"""Export transparent WebP plates from the two local workshops. No web assets are fetched.

Run with a Python environment containing Playwright and Chromium.
    python scripts/auto_atlas/render_gallery.py --output /tmp/plates
"""
import argparse
import base64
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]
LABS = {'p': 'Porsche911/911-lab', 'm': 'BMWM5/m5-lab'}
VIEWS = {
    'p-expanded': dict(mode='expanded', direction=[-1.04, .80, 1.71], spread=1.07, width=1824, height=1080),
    'p-cut': dict(mode='cut', direction=[-.9, .81, 1.58], width=1824, height=1080),
}
for model in LABS:
    for view, direction in [('show', [-1.25, .20, 1.65]), ('side', [0, .145, 1.7]),
                            ('rear', [1.14, .29, 1.59])]:
        VIEWS[f'{model}-{view}'] = dict(mode='show', direction=direction, width=1280, height=604, exposure=1.05)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def export(browser, url, vehicle, views, out):
    page = browser.new_page()
    folder = LABS[vehicle]
    studio = (SITE / folder / 'studio.js').read_text()
    # Expose the studio lights for this build only, without editing either workshop.
    page.route('**/studio.js', lambda route: route.fulfill(
        body=studio + '\nexport {room}\n', content_type='text/javascript'))
    page.route('**/plate.html', lambda route: route.fulfill(
        body='<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script>',
        content_type='text/html'))
    page.goto(f'{url}/{folder}/plate.html')
    page.evaluate((HERE / 'gallery_camera.js').read_text(), vehicle)
    for name, opts in views.items():
        if name.split('-')[0] != vehicle:
            continue
        plate = page.evaluate('opts=>window.plate(opts)', opts)
        assert plate.startswith('data:image/webp;base64,')
        data = base64.b64decode(plate.split(',', 1)[1])
        (out / (name + '.webp')).write_bytes(data)
        print(name, len(data), 'bytes')
    page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--views', type=Path, help='Optional camera settings for proofing')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    views = json.loads(args.views.read_text()) if args.views else VIEWS
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(SITE))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
            for key in LABS:
                if any(n.startswith(key + '-') for n in views):
                    export(browser, f'http://127.0.0.1:{server.server_port}', key, views, args.output)
            browser.close()
        server.shutdown()


if __name__ == '__main__':
    main()
