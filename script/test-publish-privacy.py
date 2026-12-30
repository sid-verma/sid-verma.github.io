#!/usr/bin/env python3
"""Verify published crawler policy and accidental build-artifact exposure."""
import argparse
from html.parser import HTMLParser
from pathlib import Path


class Policy(HTMLParser):
    def __init__(self):
        super().__init__()
        self.robots = set()
        self.feeds = []
        self.social_image = False
        self.image_bots = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta' and (attrs.get('name') or '').lower() == 'robots':
            self.robots.update(v.strip().lower() for v in (attrs.get('content') or '').split(','))
        if tag == 'meta' and attrs.get('property') == 'og:image':
            self.social_image = '/assets/images/social/' in (attrs.get('content') or '')
        if tag == 'meta' and (attrs.get('name') or '').lower() in ('googlebot', 'bingbot'):
            rules = {v.strip().lower() for v in (attrs.get('content') or '').split(',')}
            if {'noindex', 'nofollow', 'noimageindex'}.issubset(rules):
                self.image_bots.add(attrs['name'].lower())
        if tag == 'link' and attrs.get('type') == 'application/atom+xml':
            self.feeds.append(attrs.get('href'))


def verify(dest):
    problems = []
    robots = dest / 'robots.txt'
    rules = [s.split('#', 1)[0].strip().lower() for s in robots.read_text().splitlines()] if robots.is_file() else []
    if [s for s in rules if s] != [
        'user-agent: linkedinbot', 'allow: /posts/', 'allow: /assets/images/social/', 'disallow: /',
        'user-agent: *', 'disallow: /',
    ]:
        problems.append('robots.txt must block all crawlers except LinkedIn previews of public essays and share images')
    for name in ('feed.xml', 'sitemap.xml', 'sitemap.xml.gz', 'llms.txt', 'llms-full.txt', '_site', '_research', '.generated', 'fixtures', 'preview', 'content.json', 'qa', 'script', 'agent-feature-development', 'BUILD_AND_AUDIT.md', 'Gemfile.lock'):
        if (dest / name).exists():
            problems.append(f'Unexpected public build output: {name}')
    files = sorted(dest.rglob('*.html'))
    for name in ('index.html', 'contact/index.html', 'sequences/index.html', 'posts/difference-in-differences/index.html', 'random-deviations/trivia/index.html'):
        if not (dest / name).is_file():
            problems.append(f'Expected public HTML is missing: {name}')
    for entry in dest.iterdir():
        if entry.is_file() and entry.suffix.lower() in ('.md', '.gemspec', '.lock'):
            problems.append(f'Unexpected root source file: {entry.name}')
    for file in files:
        page = Policy()
        page.feed(file.read_text(encoding='utf-8'))
        required = {'noindex', 'nofollow', 'noai', 'noimageai'}
        if 'noimageindex' not in page.robots:
            if not page.social_image or page.image_bots != {'googlebot', 'bingbot'} or 'max-image-preview:large' not in page.robots:
                problems.append(f'Unscoped image-preview policy on {file.relative_to(dest)}')
        if not required.issubset(page.robots) or page.feeds:
            problems.append(f'Missing robots restrictions or unexpected feed on {file.relative_to(dest)}')
    return files, problems


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    files, problems = verify(args.destination)
    if problems:
        raise SystemExit('\n'.join(problems))
    print(f'Verified crawler policy on {len(files)} HTML files, root robots.txt, and no published feed, sitemap or listed development artifacts.')
