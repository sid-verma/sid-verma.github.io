#!/usr/bin/env python3
"""Check a static artifact against the public HTML paths recorded before migration."""
import argparse
from pathlib import Path


MANIFEST = Path(__file__).resolve().parents[1] / "docs/migration/public-routes.txt"


def public_paths(destination):
    paths = set()
    for page in destination.rglob("*.html"):
        relative = "/" + page.relative_to(destination).as_posix()
        paths.add(relative.removesuffix("index.html") if page.name == "index.html" else relative)
    return paths


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--list", action="store_true", help="Print the artifact's paths for review")
    args = parser.parse_args()
    if not (args.destination / "index.html").is_file():
        parser.error("expected a built site with index.html")
    built = public_paths(args.destination)
    if args.list:
        print("\n".join(sorted(built)))
    else:
        expected = set(MANIFEST.read_text().splitlines())
        if "/" not in expected:
            raise SystemExit("Migration manifest is missing the home route")
        missing = expected - built
        if missing:
            raise SystemExit("Missing public HTML routes:\n" + "\n".join(sorted(missing)))
        print(f"Found all {len(expected)} migration routes in {len(built)} built HTML pages.")
