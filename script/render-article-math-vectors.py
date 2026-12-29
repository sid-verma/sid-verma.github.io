#!/usr/bin/env python3
"""Typeset the compiled site's TeX expressions as one SVG sprite per post."""

import argparse
from hashlib import sha256
from html import unescape
import json
from pathlib import Path
import re
from subprocess import run
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as XML

import pymupdf


SVG = "http://www.w3.org/2000/svg"
XLINK = "http://www.w3.org/1999/xlink"
MATH = re.compile(r"<math\b([^>]*)>(.*?)</math>", re.DOTALL)
ANNOTATION = re.compile(r'<annotation encoding="application/x-tex">(.*?)</annotation>', re.DOTALL)
PREAMBLE = r"""
\documentclass[10pt]{article}
\usepackage{amsmath,amssymb}
\pagestyle{empty}
\hoffset=-1in
\voffset=-1in
\newsavebox{\mathbox}
\newwrite\metrics
\immediate\openout\metrics=math-metrics.txt
\newcommand{\emitmath}[1]{%
  \sbox{\mathbox}{\( #1 \)}%
  \dimen0=\dimexpr\wd\mathbox+.8pt\relax
  \dimen2=\dimexpr\ht\mathbox+\dp\mathbox+.8pt\relax
  \dimen4=\dimexpr\dp\mathbox+.4pt\relax
  \immediate\write\metrics{\number\dimen0,\number\dimen2,\number\dimen4}%
  \shipout\vbox{\special{papersize=\the\dimen0,\the\dimen2}%
  \offinterlineskip\kern.4pt\hbox{\kern.4pt\usebox{\mathbox}\kern.4pt}\kern.4pt}%
}
\begin{document}
"""
END = r"""
\immediate\closeout\metrics
\end{document}
"""


def expressions(destination):
    """Use the same TeX that survived Markdown and passed the site's audit."""
    posts = {}
    formulas = {}
    for page in sorted(destination.glob("posts/*/index.html")):
        slug = page.parent.name
        for attributes, math in MATH.findall(page.read_text(encoding="utf-8")):
            annotation = ANNOTATION.search(math)
            if not annotation:
                continue
            tex = unescape(annotation[1]).strip()
            mode = "display" if 'display="block"' in attributes else "inline"
            key = "m-" + sha256(f"{mode}:{tex}".encode()).hexdigest()[:16]
            posts.setdefault(slug, {})[key] = None
            formulas.setdefault(key, (slug, mode, tex))
    if not formulas:
        raise SystemExit("No TeX found. Build the Jekyll site before generating its math vectors.")
    return posts, formulas


def compile_formulas(formulas, scratch):
    source = scratch / "formulas.tex"
    blocks = [PREAMBLE]
    for key, (slug, mode, tex) in formulas.items():
        style = r"\displaystyle" if mode == "display" else r"\textstyle"
        blocks.append(f"% {slug} {key}\n\\emitmath{{{style}\n{tex}\n}}\n")
    source.write_text("".join(blocks) + END, encoding="utf-8")
    result = run(
        ["tectonic", "--untrusted", "--keep-intermediates", "--print", str(source)],
        cwd=scratch, text=True, capture_output=True,
    )
    if result.returncode or "Missing character:" in result.stdout + result.stderr:
        raise RuntimeError(result.stdout + result.stderr)
    return [
        [round(int(size) / 655360, 5) for size in line.split(",")]
        for line in (scratch / "math-metrics.txt").read_text().splitlines()
    ]


def add_symbol(root, definitions, glyphs, key, graphic):
    """Share outlines within a sprite and keep all formula ink themeable."""
    view = XML.fromstring(graphic)
    symbol = XML.SubElement(root, "symbol", id=key, viewBox=view.attrib["viewBox"])
    ids = {}
    page_definitions = view.find(f"{{{SVG}}}defs")
    for glyph in page_definitions if page_definitions is not None else ():
        if glyph.tag != f"{{{SVG}}}path":
            raise ValueError(f"{key}: unexpected definition {glyph.tag}")
        shape = glyph.attrib["d"]
        glyph_id = glyphs.get(shape)
        if glyph_id is None:
            glyph_id = glyphs[shape] = f"g{len(glyphs)}"
            XML.SubElement(definitions, "path", id=glyph_id, d=shape)
        ids[glyph.attrib["id"]] = glyph_id
    for element in view:
        if element.tag == f"{{{SVG}}}defs":
            continue
        for node in element.iter():
            node.tag = node.tag.removeprefix(f"{{{SVG}}}")
            if node.tag not in ("use", "path", "g"):
                raise ValueError(f"{key}: unexpected SVG element {node.tag}")
            node.attrib.pop("data-text", None)
            link = node.attrib.pop(f"{{{XLINK}}}href", None)
            if link:
                node.set("href", "#" + ids[link.removeprefix("#")])
            for paint in ("fill", "stroke"):
                if node.get(paint) in ("#000", "#000000"):
                    node.set(paint, "currentColor")
            node.tail = None
        symbol.append(element)
    if not len(symbol):
        raise ValueError(f"{key}: TeX generated an empty graphic")


def generate(destination, root):
    posts, formulas = expressions(destination)
    output = root / "assets/math"
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="article-tex-") as tmp:
        scratch = Path(tmp)
        dimensions = compile_formulas(formulas, scratch)
        with pymupdf.open(scratch / "formulas.pdf") as pdf:
            if len(pdf) != len(formulas) or len(dimensions) != len(formulas):
                raise ValueError("LaTeX page and metric counts must match the input expressions")
            indexes = {key: index for index, key in enumerate(formulas)}
            for slug, post in posts.items():
                sprite = XML.Element("svg", xmlns=SVG)
                definitions = XML.SubElement(sprite, "defs")
                glyphs = {}
                for key in post:
                    index = indexes[key]
                    add_symbol(sprite, definitions, glyphs, key, pdf[index].get_svg_image(text_as_path=True))
                    post[key] = dimensions[index]
                for child in sprite:
                    child.tail = "\n"
                (output / f"{slug}.svg").write_text(XML.tostring(sprite, encoding="unicode") + "\n", encoding="utf-8")
    lines = [f"  {json.dumps(slug)}: {json.dumps(values, separators=(',', ':'))}" for slug, values in posts.items()]
    (root / "_data/article_math_vectors.json").write_text("{\n" + ",\n".join(lines) + "\n}\n", encoding="utf-8")
    print(f"Typeset {len(formulas)} unique expressions in {len(posts)} article SVG sprites.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    generate(args.destination.resolve(), Path(__file__).resolve().parents[1])
