#!/usr/bin/env python3
"""Verify that the published articles contain every authored TeX expression."""

import argparse
from collections import Counter
from html import unescape
from pathlib import Path
import re

CODE = re.compile(
    r"^ {0,3}(?P<fence>`{3,}|~{3,})[^\n]*\n.*?^ {0,3}(?P=fence)[ \t]*$"
    r"|(?P<ticks>`+)[^`\n].*?(?P=ticks)|<!--.*?-->",
    re.MULTILINE | re.DOTALL,
)
TEX = re.compile(r"(?<!\\)\$\$(.*?)(?<!\\)\$\$", re.DOTALL)
ANNOTATION = re.compile(r'<annotation encoding="application/x-tex">(.*?)</annotation>', re.DOTALL)


def normalize(expression):
    return " ".join(expression.split())


def verify(destination):
    checked = math_posts = expression_count = 0
    problems = []
    for source in sorted(Path("_posts").glob("*.md")):
        _, front_matter, body = source.read_text(encoding="utf-8").split("---\n", 2)
        permalink = re.search(r"^permalink:\s*['\"]?(/[^\s'\"]+)", front_matter, re.MULTILINE)
        slug = source.stem[11:]
        route = permalink[1].strip("/") if permalink else f"posts/{slug}"
        page = destination / route / "index.html"
        if not page.is_file():
            problems.append(f"{source.name}: no compiled article at {route}")
            continue

        checked += 1
        prose = CODE.sub("", body)
        expected = Counter(normalize(tex) for tex in TEX.findall(prose))
        remaining = TEX.sub("", prose)
        if re.search(r"(?<!\\)\$(?!\d)|\\(?:\(|\[|begin\{)", remaining):
            problems.append(f"{source.name}: possible LaTeX outside the supported $$ delimiters")

        html = page.read_text(encoding="utf-8")
        actual = Counter(normalize(unescape(tex)) for tex in ANNOTATION.findall(html))
        for expression, count in (expected - actual).items():
            problems.append(f"{source.name}: missing {count} rendering(s) of {expression}")
        for expression, count in (actual - expected).items():
            problems.append(f"{source.name}: unexpected {count} rendering(s) of {expression}")
        if bool(actual) != ("/assets/vendor/katex/katex.min.css" in html):
            problems.append(f"{source.name}: incorrect KaTeX stylesheet inclusion")
        math_posts += bool(actual)
        expression_count += sum(actual.values())

    if math_posts:
        vendor = destination / "assets/vendor/katex"
        if not (vendor / "katex.min.css").is_file() or not list((vendor / "fonts").glob("*.woff2")):
            problems.append("Missing published KaTeX stylesheet or fonts")
    if problems:
        raise SystemExit("\n".join(problems))
    print(f"Verified {expression_count} TeX expressions across {math_posts} math posts and checked {checked} total posts.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    verify(parser.parse_args().destination)
