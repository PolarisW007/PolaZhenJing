"""Convert the authored 911 DOCX into static PolaZhenjing reading pages.

Usage: python scripts/build_autoindustry_911.py path/to/book.docx
Requires Pillow with WebP encoding support.
"""

import argparse
import hashlib
import io
import posixpath
import re
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from PIL import Image, features

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "Porsche911"
MEDIA = ROOT / "AutoIndustry" / "assets" / "media"
NS = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
}
TITLE = "保时捷 911 整车构造与原理图解"
AUTHOR = "熾駒 Polaris"
MODEL = "2020 Carrera S Coupé · 992.1"
CHAPTERS = (
    ("", "index.html", "整车总览"),
    ("chapter1", "body.html", "车身与承载结构"),
    ("chapter2", "engine.html", "发动机本体"),
    ("chapter3", "transmission.html", "传动系统"),
    ("chapter4", "suspension.html", "悬架、车轮与轮胎"),
    ("chapter5", "control.html", "转向、制动与车辆运动控制"),
    ("chapter6", "electronics.html", "电气电子系统"),
    ("chapter7", "thermal.html", "发动机辅助系统与座舱暖通"),
    ("cabin", "cabin.html", "座舱与用车体验"),
    ("appendixA", "appendix.html", "附录与视频出处"),
)
CAPTION = re.compile(r"^图\s+(\d+)\s")


def ns_attr(node, name, default=""):
    prefix, key = name.split(":")
    return node.get("{" + NS[prefix] + "}" + key, default)


def tag(node):
    return node.tag.rsplit("}", 1)[-1]


def text(node):
    return "".join(el.text or "" for el in node.findall(".//w:t", NS))


def bookmarks(node):
    return [
        ns_attr(el, "w:name")
        for el in node.findall("w:bookmarkStart", NS)
        if ns_attr(el, "w:name")
    ]


def style(node):
    child = node.find("w:pPr/w:pStyle", NS)
    return "" if child is None else ns_attr(child, "w:val")


def images(node):
    return node.findall(".//a:blip", NS)


def with_id(name):
    return f' id="{escape(name)}"' if name else ""


def first_bookmark(node):
    return next(iter(bookmarks(node)), "")


class Book:
    def __init__(self, archive):
        self.archive = archive
        relationships = ET.fromstring(archive.read("word/_rels/document.xml.rels"))
        self.targets = {entry.attrib["Id"]: entry.attrib["Target"] for entry in relationships}
        document = ET.fromstring(archive.read("word/document.xml"))
        self.nodes = list(document.find("w:body", NS))
        self.figure_numbers = set()
        self.image_files = {}
        self.anchor_pages = {}
        self.cover = next(node for node in self.nodes if images(node))
        intro = next(i for i, n in enumerate(self.nodes) if text(n) == "阅读导览")
        divisions = [intro]
        for name, _, _ in CHAPTERS[1:]:
            start = next(i for i, n in enumerate(self.nodes) if name in bookmarks(n))
            divisions.append(start - 1)
        divisions.append(len(self.nodes))
        self.pages = [
            self.nodes[start:end] for start, end in zip(divisions, divisions[1:])
        ]
        for (_, filename, _), nodes in zip(CHAPTERS, self.pages):
            for node in nodes:
                for item in node.iter("{" + NS["w"] + "}bookmarkStart"):
                    name = ns_attr(item, "w:name")
                    if name:
                        self.anchor_pages[name] = filename

    def link(self, node, filename):
        label = self.inline(node, filename)
        anchor = ns_attr(node, "w:anchor")
        if anchor:
            target = self.anchor_pages[anchor]
            href = f"{'' if filename == target else target}#{anchor}"
            return f'<a href="{escape(href)}">{label}</a>'
        href = self.targets.get(ns_attr(node, "r:id"), "")
        if urlsplit(href).scheme in {"http", "https"}:
            return f'<a href="{escape(href)}" target="_blank" rel="noopener noreferrer">{label}</a>'
        return label

    def inline(self, node, filename):
        rendered = []
        for child in node:
            local = tag(child)
            if local == "hyperlink":
                rendered.append(self.link(child, filename))
            elif local == "t":
                value = re.sub(r" {2,}", "　", child.text or "")
                rendered.append(escape(value))
            elif local == "r":
                value = self.inline(child, filename)
                bold = child.find("w:rPr/w:b", NS)
                if value and bold is not None and ns_attr(bold, "w:val", "1") != "0":
                    value = f"<strong>{value}</strong>"
                rendered.append(value)
            elif local in {"br", "cr"}:
                rendered.append("<br>")
            elif local == "tab":
                rendered.append("　")
        return "".join(rendered)

    def save_image(self, blip, *, cover=False):
        key = ns_attr(blip, "r:embed")
        if key in self.image_files:
            return self.image_files[key]
        target = posixpath.normpath(posixpath.join("word", self.targets[key]))
        data = self.archive.read(target)
        name = "cover.webp" if cover else f"{hashlib.sha256(data).hexdigest()[:16]}.webp"
        path = MEDIA / name
        with Image.open(io.BytesIO(data)) as raw:
            raw.load()
            if cover:
                raw = raw.crop((0, 0, raw.width, round(raw.height * 720 / 1448)))
            img = raw.convert("RGB")
            img.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            img.save(path, "WEBP", quality=87 if cover else 85, method=4)
        self.image_files[key] = (f"assets/media/{name}", *img.size)
        return self.image_files[key]

    def figure(self, nodes, filename):
        labels = [text(p).strip() for p in nodes if text(p).strip()]
        caption = labels[0] if labels else "技术图解"
        match = CAPTION.match(caption)
        if match:
            self.figure_numbers.add(int(match.group(1)))
        figure_id = f"fig-{match.group(1)}" if match else ""
        visual = []
        description = []
        for n in nodes:
            for blip in images(n):
                path, width, height = self.save_image(blip)
                visual.append(
                    f'<a class="figure-media" href="{path}" data-zoom aria-label="放大图像：{escape(caption)}">'
                    f'<img src="{path}" width="{width}" height="{height}" '
                    f'loading="lazy" decoding="async" alt="{escape(caption)}"></a>'
                )
            if text(n).strip():
                cls = "figure-title" if not description else "figure-credit"
                description.append(f'<p class="{cls}">{self.inline(n, filename)}</p>')
        notes = f'<figcaption>{"".join(description)}</figcaption>' if description else ""
        return f'<figure{with_id(figure_id)}>{"".join(visual)}{notes}</figure>'

    def table(self, node, filename):
        rows = node.findall("w:tr", NS)
        if images(node):
            figures = [
                self.figure(cell.findall("w:p", NS), filename)
                for row in rows
                for cell in row.findall("w:tc", NS)
                if images(cell)
            ]
            return '<div class="figure-grid">' + "\n".join(figures) + '</div>'

        def render_row(row, cell_tag):
            cells = []
            for cell in row.findall("w:tc", NS):
                span = cell.find("w:tcPr/w:gridSpan", NS)
                cols = "" if span is None else f' colspan="{int(ns_attr(span, "w:val"))}"'
                scope = ' scope="col"' if cell_tag == "th" else ""
                parts = [self.paragraph(p, filename) for p in cell.findall("w:p", NS)]
                cells.append(f'<{cell_tag}{scope}{cols}>{"".join(parts)}</{cell_tag}>')
            return f'<tr>{"".join(cells)}</tr>'

        if not rows:
            return ""
        header = render_row(rows[0], "th")
        body = "\n".join(render_row(row, "td") for row in rows[1:])
        return (
            '<div class="table-scroll" tabindex="0" role="region" aria-label="结构与配置表格">'
            f'<table><thead>{header}</thead><tbody>{body}</tbody></table></div>'
        )

    def paragraph(self, node, filename):
        value = self.inline(node, filename)
        identifier = with_id(first_bookmark(node))
        if not value.strip():
            return f'<span{identifier}></span>' if identifier else ""
        if node.findall("w:hyperlink", NS):
            css = ' class="reference-line"' if "目录" in text(node) or len(text(node)) < 110 else ""
        else:
            css = ""
        return f'<p{identifier}{css}>{value}</p>'

    def chapter(self, nodes, filename):
        parts = []
        section_list = []
        first_heading = True
        i = 0
        while i < len(nodes):
            node = nodes[i]
            val = text(node).strip()
            node_style = style(node)
            if tag(node) == "tbl":
                parts.append(self.table(node, filename))
            elif images(node):
                group = [node]
                if i + 1 < len(nodes) and CAPTION.match(text(nodes[i + 1])):
                    i += 1
                    group.append(nodes[i])
                    while i + 1 < len(nodes) and len(group) < 4:
                        nxt = nodes[i + 1]
                        size = nxt.find("w:r/w:rPr/w:sz", NS)
                        if tag(nxt) != "p" or style(nxt) or images(nxt) or not text(nxt).strip():
                            break
                        small_text = size is not None and int(ns_attr(size, "w:val")) <= 19
                        if not small_text and not nxt.findall("w:hyperlink", NS):
                            break
                        i += 1
                        group.append(nxt)
                parts.append(self.figure(group, filename))
            elif node_style in {"Heading1", "Heading2", "Heading3"}:
                level = 2 if filename == "index.html" else 1 if first_heading else 2
                if not first_heading and node_style == "Heading3":
                    level = 3
                own_anchor = first_bookmark(node)
                prev_anchor = first_bookmark(nodes[i - 1]) if i else ""
                nav_id = own_anchor or prev_anchor or f"section-{i + 1}"
                element_id = own_anchor or (nav_id if not prev_anchor else "")
                rendered = f'<h{level}{with_id(element_id)}>{self.inline(node, filename)}</h{level}>'
                parts.append(rendered)
                section_list.append((nav_id, re.sub(r" +", " ", val), level))
                first_heading = False
            elif tag(node) == "p":
                parts.append(self.paragraph(node, filename))
            i += 1
        return "\n".join(parts), section_list


def menu_links(current):
    items = []
    for i, (_, filename, label) in enumerate(CHAPTERS):
        marker = f"{i:02d}" if i <= 7 else "座舱" if i == 8 else "附录"
        active = ' aria-current="page"' if filename == current else ""
        items.append(
            f'<li><a href="{filename}"{active}><span class="chapter-no">{marker}</span>'
            f'<span>{escape(label)}</span></a></li>'
        )
    return "\n".join(items)


def section_links(sections):
    return "\n".join(
        f'<li><a href="#{escape(identifier)}">{escape(label)}</a></li>'
        for identifier, label, level in sections if level < 3
    )


def chapter_catalog():
    items = []
    for i, (_, filename, title) in enumerate(CHAPTERS[1:], 1):
        marker = f"{i:02d}" if i <= 7 else "座舱" if i == 8 else "附录"
        items.append(
            f'<li><a href="{filename}"><span class="chapter-no">{marker}</span>'
            f'<span>{escape(title)}</span><span class="catalog-arrow" aria-hidden="true">↗</span></a></li>'
        )
    return '<ul class="catalog">\n' + "\n".join(items) + '\n</ul>'


def shell(filename, name, position, article, sections, cover):
    home = filename == "index.html"
    head = TITLE if home else f"{name} · {TITLE}"
    cover_path, width, height = cover
    hero = ""
    if home:
        hero = f'''
  <header class="hero">
    <div class="hero-content">
      <p class="model">{MODEL}</p>
      <h1>保时捷 <em>911</em><span>整车构造与原理图解</span></h1>
      <p class="hero-summary">从车身和动力总成到座舱，图解 911 的七大系统。</p>
      <p class="byline">{AUTHOR}</p>
      <div class="hero-actions">
        <a class="start-reading workshop-jump" href="#workshop">三维拆车 <span aria-hidden="true">↓</span></a>
        <a class="start-reading" href="#contents">查看七大系统 <span aria-hidden="true">↓</span></a>
        <a class="start-reading specs-link" href="911-specs.html">911 双语参数手册 <span aria-hidden="true">↗</span></a>
      </div>
    </div>
    <div class="hero-media"><img src="{cover_path}" alt="深绿色保时捷 911 的前轮、翼子板和前灯"
      width="{width}" height="{height}" fetchpriority="high"></div>
  </header>
  <section class="workshop" id="workshop" aria-labelledby="workshop-title">
    <nav class="workshop-bar" aria-label="互动工坊工具栏">
      <h2 id="workshop-title">三维互动工坊</h2>
      <div class="workshop-lessons"></div>
      <div class="workshop-tools">
        <a class="workshop-open" href="911-lab/index.html" target="_blank" rel="noopener">独立打开</a>
      </div>
    </nav>
    <div class="workshop-stage"></div>
    <nav class="workshop-foot" aria-label="图解与章节"></nav>
  </section>
  <section class="catalog-block" aria-labelledby="book-catalog">
    <h2 id="book-catalog">章节目录</h2>
    {chapter_catalog()}
  </section>'''
    nxt = CHAPTERS[position + 1] if position + 1 < len(CHAPTERS) else None
    prev = CHAPTERS[position - 1] if position else None
    prev_html = f'<a href="{prev[1]}"><small>上一章</small>{escape(prev[2])}</a>' if prev else ""
    next_html = f'<a href="{nxt[1]}"><small>下一章</small>{escape(nxt[2])}</a>' if nxt else ""
    return f'''<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="description" content="以北美 2020 年款 911 Carrera S Coupé 为案例，图解七大系统、水平对置发动机与座舱。">
  <meta name="author" content="{AUTHOR}">
  <title>{escape(head)} · PolaZhenjing</title>
  <link rel="stylesheet" href="assets/reader.css">
  <script src="assets/reader.js" defer></script>
  <link rel="stylesheet" href="assets/workshop.css">
  <script src="assets/workshop.js" defer></script>
</head>
<body class="{'landing' if home else 'chapter'}">
<a class="skip-link" href="#main-content">跳到正文</a>
<div class="topbar">
  <div class="topbar-inner">
    <a class="brand" href="https://aipd.me/articles">PolaZhenjing</a>
    <a class="collection" href="index.html">汽车工业</a>
    <a class="top-contents" href="{'#book-catalog' if home else 'index.html#book-catalog'}">全书目录</a>
  </div>
</div>
<main id="main-content" class="layout">
{hero}
  <div class="reading-shell">
    <aside class="sidebar">
      <details class="book-nav" {'open' if not home else ''}>
        <summary>章节导航</summary>
        <nav aria-label="全书章节"><ul>{menu_links(filename)}</ul></nav>
      </details>
      <details class="local-nav">
        <summary>{'总览索引' if home else '本章目录'}</summary>
        <nav aria-label="页内目录"><ul>{section_links(sections)}</ul></nav>
      </details>
    </aside>
    <article class="reader" aria-label="{escape(name)}">
      {article}
      <nav class="chapter-pagination" aria-label="前后章节">{prev_html}{next_html}</nav>
    </article>
  </div>
</main>
<footer class="page-footer"><span>{AUTHOR}</span><span>{TITLE}</span><a href="#main-content">回到顶部 ↑</a></footer>
<dialog class="image-viewer" aria-label="大图预览">
  <button class="close-viewer" type="button" aria-label="关闭大图">×</button>
  <img alt="">
  <p class="viewer-caption"></p>
</dialog>
</body>
</html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("docx", type=Path)
    args = parser.parse_args()
    if not features.check("webp"):
        parser.error("Pillow must support WebP encoding")
    (MEDIA).mkdir(parents=True, exist_ok=True)
    with ZipFile(args.docx) as archive:
        book = Book(archive)
        cover = book.save_image(images(book.cover)[0], cover=True)
        for pos, ((_, filename, name), nodes) in enumerate(zip(CHAPTERS, book.pages)):
            content, sections = book.chapter(nodes, filename)
            (SITE / filename).write_text(shell(filename, name, pos, content, sections, cover), encoding="utf-8")
    expected = set(range(1, 372))
    if book.figure_numbers != expected:
        raise SystemExit(f"Figure mismatch, missing: {sorted(expected - book.figure_numbers)}")
    from build_vehicle_atlas import porsche
    porsche()
    print(f"{len(CHAPTERS)} pages, {len(book.figure_numbers)} numbered figures, {len(book.image_files)} image references")


if __name__ == "__main__":
    main()
