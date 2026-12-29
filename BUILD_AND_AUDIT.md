# Build And Audit Guide

This repo is a Jekyll site built on Minimal Mistakes with custom LessWrong-style includes, Sass, and client-side behavior.

The [research site migration blueprint](docs/migration/architecture.md) covers the framework decision, public route baseline, local parity checks and proposed PR sequence.

## Local Commands

Use Node.js 24 and install the pinned build dependencies with `npm ci` before running Jekyll.

Use the Homebrew Ruby on this machine; the system Ruby is too old for the lockfile's Bundler version.

```bash
/opt/homebrew/opt/ruby/bin/bundle exec jekyll build
/opt/homebrew/opt/ruby/bin/ruby script/site_audit.rb
/opt/homebrew/opt/ruby/bin/bundle exec jekyll serve --host 127.0.0.1 --port 4000
```

The audit checks:

- home collection, sequence, and spotlight slugs resolve to real posts
- each `_data/sequences.yml` entry has a matching `_sequences/*.md` page
- the built Lunr store and homepage atlas delivery asset stay within budget
- parked Sass enhancement partials remain intentional
- built HTML internal links resolve inside `_site`

## Delivery Policy

- GitHub Pages must use **Settings → Pages → Source → GitHub Actions**. The
  workflow in `.github/workflows/site.yml` builds using the locked Ruby gems,
  including `jekyll-drawio`. The legacy branch-based Pages builder rejects
  the custom `drawio` Liquid tag and cannot deploy this source tree.
- Pull requests run the same build without deploying. Only `main` deploys.
- Curated-data audit failures for unpublished posts must be resolved before
  declaring the full content audit clean; a successful build alone is insufficient.

- `assets/js/custom.js` is loaded through `_config.yml` `after_footer_scripts`.
- `particles.js` is lazy-loaded by `assets/js/custom.js` only when a `#particles-js` container exists.
- `_site/` is treated as generated deployment output in the current worktree; rebuild it after source changes if committed output is expected.
- The PNG atlas remains as source artwork. The delivered homepage atlas is `assets/images/home/renaissance-topic-sheet.jpg`.

## Known Non-Blocking Build Noise

The site currently builds with Sass deprecation warnings from the Minimal Mistakes/vendor Sass stack. They do not block the build, but they are the next modernization track if the project moves toward Dart Sass 3 compatibility.


## Article math

All posts use [Kramdown math delimiters](https://kramdown.gettalong.org/syntax.html#math-blocks).
Use `$$x_i$$` for inline TeX. For display math, put the expression on a line
by itself with a blank line on either side. Use `\mid` for a conditioning bar
and `\lvert … \rvert` for absolute values or cardinality so Markdown never
mistakes mathematical bars for table separators. Use regular dollar signs
with prices, for example `$10`, and write `\$` for a dollar sign inside TeX.

[Terence Tao’s blog](https://terrytao.wordpress.com/category/expository/tricks/)
delivers equations as pre-rendered WordPress LaTeX images. This site uses the
same approach with local SVG vectors typeset with [Tectonic](https://tectonic-typesetting.github.io/en-US/)
and Computer Modern. Each post loads a single sprite. At build time,
[KaTeX](https://katex.org/docs/api) supplies the MathML for assistive technology.
It also supplies a local visual preview for any formula awaiting regeneration.

After editing a formula, build the site and refresh the sprites. The generator
requires Tectonic and Python 3.10+ with `pymupdf==1.26.7`.

```bash
bundle exec jekyll build
python3 script/render-article-math-vectors.py _site
bundle exec jekyll build
python3 script/test-article-math.py _site
```

Commit the changed sprites in `assets/math` and the metrics in
`_data/article_math_vectors.json` alongside the source edits. CI checks that
every source expression has matching MathML and a published SVG symbol.
Unsupported syntax fails the build with the post filename and expression.
