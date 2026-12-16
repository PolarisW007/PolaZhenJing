"""Import the checked offline 992.1 reader assets. Run with the folder containing Harness.json."""
import argparse
import base64
import hashlib
import json
from pathlib import Path

OUTPUT = Path(__file__).resolve().parents[1] / "AutoIndustry" / "assets" / "911-specs"


def require(ok, label):
    if not ok:
        raise ValueError(label)


def digest(content):
    return hashlib.sha256(content).hexdigest()


def build(folder):
    report = json.loads((folder / "Harness.json").read_text(encoding="utf-8"))
    require(report["status"] == "PASS", "Use a verified offline release")

    def get_file(ext, limit):
        filename, = [k for k in report["files"] if k.endswith("." + ext)]
        path = folder / filename
        require(path.resolve().parent == folder and 0 < path.stat().st_size <= limit, ext)
        content = path.read_bytes()
        require(digest(content) == report["files"][filename]["sha256"], filename)
        return content

    html = get_file("html", 70_000_000).decode("utf-8")

    def payload(key):
        tag = f'<script id="{key}" type="application/json">'
        start = html.index(tag) + len(tag)
        return json.loads(html[start:html.index("</script>", start)])

    guide = payload("guide-data")
    index = payload("sounds")
    exports = payload("exports")
    require(len(guide["models"]) == 5 and len(guide["sections"]) == 15, "model or section count")
    require(sum(len(s["rows"]) for s in guide["sections"]) == 117, "row count")
    require(index["voices"] == ["female", "male"] and 0 < index["count"] <= 1800, "voice bank")
    require(index["count"] * 2 == report["audio"]["decodedMP3"], "unverified audio")
    require(set(index["lookup"].values()) == set(range(index["count"])), "speech mapping")
    require(len(index["lookup"]) == report["audio"]["playbackTargets"], "missing phrase")
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for ext in ("pdf", "docx"):
        content = get_file(ext, 6_000_000)
        require(content == base64.b64decode(exports[ext], validate=True), ext)
        (OUTPUT / f"911-specs.{ext}").write_bytes(content)
    images = guide["images"]
    require(set(images) == {"assets/" + n + ".jpg" for n in ("carrera", "heroF", "heroG", "turbo")}, "car images")
    for key, uri in images.items():
        name = Path(key).name
        raw = base64.b64decode(uri.removeprefix("data:image/jpeg;base64,"), validate=True)
        require(raw.startswith(b"\xff\xd8") and len(raw) < 2_000_000, name)
        (OUTPUT / name).write_bytes(raw)
        images[key] = "assets/911-specs/" + name
    block = index.pop("block")
    require(0 < block <= 64, "audio block size")
    index["clips"] = {}
    unique = set()
    total = 0
    for voice in index["voices"]:
        directory = OUTPUT / voice
        directory.mkdir(exist_ok=True)
        filenames = []
        for i in range(0, index["count"], block):
            batch = payload(f"clips-{voice}-{i // block}")
            require(len(batch) == min(block, index["count"] - i), "incomplete block")
            for item in batch:
                clip = base64.b64decode(item, validate=True)
                require(1200 < len(clip) < 320_000 and clip[0] == 255, "invalid MP3")
                total += len(clip)
                require(total < 55_000_000, "voice data too large")
                stem = digest(clip)[:20]
                require(stem not in unique, "duplicate voice or clip")
                unique.add(stem)
                target = directory / (stem + ".mp3")
                if not target.exists() or target.read_bytes() != clip:
                    target.write_bytes(clip)
                filenames.append(stem)
        index["clips"][voice] = filenames
    data = json.dumps({"guide": guide, "speech": index}, indent=1, ensure_ascii=False)
    (OUTPUT / "guide.js").write_text("window.polaris911 = " + data + ";\n", encoding="utf-8")
    print(f"{len(index['lookup'])} labels, {len(unique)} recordings, {total} MP3 bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    build(parser.parse_args().folder.resolve(strict=True))
