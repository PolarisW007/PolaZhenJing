"""Build the optional local file: version of the workshop. No account or service needed."""
import argparse
import base64
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

LAB = Path(__file__).resolve().parents[1] / "Porsche911" / "911-lab"


def encoded(file):
    return base64.b64encode(file.read_bytes()).decode("ascii")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--esbuild", default=shutil.which("esbuild"), help="Path to the esbuild executable")
    args = parser.parse_args()
    if not args.esbuild:
        parser.error("Pass --esbuild /path/to/esbuild or put esbuild on PATH")
    code = subprocess.check_output([
        str(Path(args.esbuild).resolve()), "app.js", "--bundle", "--format=esm", "--target=es2022",
        "--minify", "--legal-comments=inline", "--alias:three=./vendor/three.module.min.js",
    ], cwd=LAB)
    models = {key: encoded(LAB / key) for key in ("911.glb", "911-lite.glb")}
    maps = {file.name: "data:image/jpeg;base64," + encoded(file)
            for file in sorted((LAB / "maps").glob("*.jpg"))}
    info = json.loads((LAB / "911.json").read_text(encoding="utf-8"))
    assert len(maps) == 8 and len(info) == 433
    output = LAB / "dist" / "workshop.js"
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as directory:
        stage = Path(directory) / output.name
        with stage.open("wb") as stream:
            stream.write(b'(async()=>{"use strict";\n')
            stream.write(b"const encodedModels=" + json.dumps(models).encode() + b";\n")
            stream.write(b"globalThis.pola911Offline={info:" + json.dumps(info).encode() +
                         b",maps:" + json.dumps(maps).encode() + b""",
                model(name){
                  const binary = atob(encodedModels[name])
                  const bytes = new Uint8Array(binary.length)
                  for (let i=0; i<binary.length; i++) bytes[i]=binary.charCodeAt(i)
                  for (const key of Object.keys(encodedModels)) delete encodedModels[key]
                  return bytes.buffer
                }
              };
            """)
            stream.write(code)
            stream.write(b"\n})();\n")
        wheel = Path(directory) / 'wheel.js'
        subprocess.run([
            str(Path(args.esbuild).resolve()), '../compare/wheel.js', '--bundle', '--format=iife',
            '--global-name=polaWheel', '--target=es2022', '--minify', '--legal-comments=inline',
            '--alias:three=./vendor/three.module.min.js', '--outfile='+str(wheel)
        ], cwd=LAB, check=True)
        wheel.replace(output.parent / wheel.name)
        stage.replace(output)
    print(f"Local workshop ready, {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
