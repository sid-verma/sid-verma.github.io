# Site optimization: removing Jekyll from the build

Status: specification, not yet implemented.
Baseline: `origin/main` at `6ace1a1` (2027-01-02). Every file and line reference below is to that commit.

## 0. Goal and ground rules

Goal: `npm run build` produces `_research/dist` with Node only. No `bundle`, Ruby, Jekyll, Liquid, Kramdown, Rouge or `jekyll-sass-converter` in the build path.

Ground rules:

1. Authoring doesn't change. Posts stay Markdown files with YAML front matter. TeX stays between `$$…$$`. Mermaid stays in fenced blocks. Editorial figures stay in `_data/article_figures.json`, and supplements stay in `_data/article_supplements.yml`.
2. The Astro components and `src/lib/content.ts` keep consuming the same content shape. The Ruby exporter is replaced by a Node exporter that writes an equivalent `content.json`. Components change only where this document says so.
3. Every phase ships as its own PR, and a PR merges only when its parity gate (section 6) passes. The acceptance bar is that visitors see no change, apart from the differences listed under "Accepted differences".
4. Known quirks of the current build are listed in section 8. Each one is either preserved on purpose or fixed, and no quirk changes by accident.

---

## 1. What Jekyll does today

`npm run build` runs `node _research/scripts/build.mjs`. Step 1 (build.mjs:19) runs `bundle exec ruby script/export-research-content.rb`. That script runs a full `Jekyll::Site#process` (export-research-content.rb:16-21) into `_research/.generated/legacy`, then reads results out of the in-memory site object and the rendered files.

Responsibilities, each with its replacement section:

| #   | Jekyll responsibility | Where it lives today | Consumed by | Replacement |
|-----|-----------------------|----------------------|-------------|-------------|
| J1  | Discover posts, parse front matter, apply defaults (`layout: single`), derive `slug`, `url` and `date` | `_config.yml:215-219,248,305-316`; Jekyll core | exporter → `content.json.posts[]` | R1 |
| J2  | Markdown → HTML via Kramdown (GFM input, smart quotes, auto heading ids, table alignment styles, `mathjax` math engine) | `_config.yml:221-241` | every post body | R2 |
| J3  | Syntax highlighting of fenced and inline code via Rouge | `_config.yml:222` | code blocks, inline code | R2.6 |
| J4  | Math: swap each TeX expression for a LaTeX-vector `<svg><use>` plus visually hidden KaTeX MathML, and copy KaTeX CSS and fonts to `/assets/vendor/katex` | `_plugins/article_math.rb` (87 lines) → `script/render-post-math.cjs` (KaTeX 0.19.4, root `node_modules`) | post bodies, `assets/vendor/katex` | R3 |
| J5  | Mermaid: swap fenced `mermaid` blocks for pre-rendered figures | `_plugins/article_diagrams.rb` (41 lines) | post bodies | R4 |
| J6  | Liquid inside posts: `{% capture %}{% drawio %}{% endcapture %}` + `{{ diagram \| replace }}` in 5 posts, via the `jekyll-drawio` gem | `_posts/2020-01-01-lifetime-value-estimation.md:32-34` and 4 others | post bodies (the output is then discarded, see R5) | R5 |
| J7  | Presentation pass: wrap tables, number figures, extract references, merge supplements, split off the opening | `_research/scripts/article_presentation.rb` (110 lines; called at export-research-content.rb:38; uses Jekyll's Kramdown converter at line 83) | `post.article` | R6 |
| J8  | Derived post fields: excerpt, description, minutes, headings | export-research-content.rb:23-44 | `content.json` | R7 |
| J9  | Integrity validations | export-research-content.rb:46-55,66 | build failure | R8 |
| J10 | Data and site config: `site.data.*` from `_data/*.yml\|json`; `site.config` title, name, description, author, words_per_minute | export-research-content.rb:67-71 | `content.json.data`, `.site` | R9 |
| J11 | Liquid-rendered alias map `_redirects` | `_redirects` (5 lines of Liquid) → `.generated/legacy/_redirects` (52 lines) | `src/lib/routes.ts:2,25-33` | R10 |
| J12 | Sass → CSS: `assets/css/main.scss` (front matter + one Liquid skin import) + `_sass/**` (Dart Sass via `sass-embedded` 1.97.1, `style: compressed`) | `_config.yml:15,242-244`; `_sass/minimal-mistakes.scss` (69 lines) | `/assets/css/main.css` (Site.astro:7,70) | R11 |
| J13 | Static file copying: `assets/**` and `random-deviations/trivia/**` into `legacy/` | Jekyll core; then build.mjs:27-34 copies `legacy/assets/{css,images,diagrams,math,vendor}` and `legacy/random-deviations/trivia` into `.generated/public` | Astro `publicDir` | R13 |
| J14 | Parity oracle: full legacy HTML pages, used for route, id and equation comparison | `.generated/legacy/**/index.html`; export-research-content.rb:57-65 (`routes`); `_research/scripts/check-content.mjs:7-14` | CI gates | R14 |

Not Jekyll's job today, and unchanged by this project:

- `_research/scripts/sequence-tile-art.mjs`
- `_research/scripts/article-banner-art.mjs`
- `_research/scripts/share-cards.mjs`
- the search index (build.mjs:40-42)
- head CSS extraction (build.mjs:43-44). This reads the Jekyll include file as plain text; see R12.
- every Astro component

Facts checked while writing this spec. All counts are from `_research/.generated/content.json` built from main, or from `git grep` on `_posts`.

- 51 posts. One (`2026-11-25-random-deviations.md`) has `permalink: /random-deviations/` and `layout: deviations`. No post is `hidden`.
- Liquid in posts: only the 5 drawio blocks. No `{% include %}`, footnotes, `{:.class}` attribute lists, `{:toc}` or `markdown="1"` blocks. No Markdown image syntax and no HTML comments.
- Raw HTML at line start in posts: 5 `<figure` (drawio) and 6 `<span id="…"></span>` anchor lines.
- TeX: 238 single-line display blocks `$$…$$`, 4 bare `$$` fence lines (2 multi-line blocks), and 307 prose lines with inline `$$…$$`. 23 table rows and 110 list-item lines contain `$$`.
- 741 vector `<use>` elements in dist and 0 KaTeX HTML fallbacks. 44 sprite files in `assets/math/`, and 44 slugs in `_data/article_math_vectors.json`.
- Code:
  - 70 fenced blocks (python 57, plaintext 10, text 3).
  - 71 inline `<code class="language-plaintext highlighter-rouge">`.
  - 32 `<pre><code>` mermaid sources inside `details.article-figure__source`. These are present in `post.html` and removed in `post.article`.
  - Rouge token classes used: `p n o sh nf s mi k c1 si kn nc mf ow nb sa bp se nd`.
- Typography produced by Kramdown smart quotes and entities: 1008 curly quotes, 240 em dashes, 56 en dashes, 5 ellipses, 1 guillemet.
- Tables: 71 `<th|td style="text-align: …">`, 0 `align=` attributes.
- Headings: 903 with ids, none on `h1`, 10 with a `-N` suffix (duplicate or numeric ids).
- Figures: 37 records in `_data/article_figures.json` (32 mermaid, 5 drawio). All 5 drawio iframes are replaced by editorial SVGs in the presentation pass. `viewer.diagrams.net` occurs in 0 built pages; it appears only inside the raw `.drawio` files that get copied to dist. No `assets/diagrams/rendered/*.svg` is referenced by any page.
- References sections: 41 posts. Supplements: only `deep-research-agents` (questions + references).
- Dates: front matter is `date: YYYY-MM-DD` and `_config.yml:249` has an empty `timezone`, so Jekyll uses the build machine's zone. Locally (PST) the export gives `2016-12-01T00:00:00-08:00`; CI runs in UTC and gives `+00:00`.

---

## 2. The contract: `content.json`

The new exporter writes `_research/.generated/content.json` with exactly the structure validated by `_research/src/lib/content.ts:33-66`. Field derivations:

### 2.1 `posts[]`, sorted by `date` descending (export-research-content.rb:46)

| Field | Exact derivation |
|-------|------------------|
| `id`, `source` | `"_posts/" + filename`, e.g. `_posts/2016-12-01-musings-on-game-theory.md` |
| `slug` | front matter `slug` if present, else the filename without `YYYY-MM-DD-` and `.md` |
| `path` | front matter `permalink` if present (must match `^/(?:[a-z0-9-]+/)*$`), else `/posts/<slug>/` (the `_config.yml:248` pattern `/posts/:title/`, where `:title` is the filename slug) |
| `title` | front matter `title`, required and non-empty |
| `date` | front matter `date`, falling back to the filename date. Serialised as ISO-8601 with offset, midnight in a pinned zone (decision D1) |
| `layout` | front matter `layout`, else `"single"` (the `_config.yml:305-316` default) |
| `hidden` | `front matter hidden === true` |
| `tags`, `categories` | front matter value coerced to an array (a `null` or missing value becomes `[]`) |
| `excerpt` | `plainText(frontMatter.excerpt ?? renderedExcerpt)`. `renderedExcerpt` is the body source up to the first `"\n\n"` (`excerpt_separator`, `_config.yml:224`), rendered through the same Markdown pipeline (R2, without R3–R6) |
| `description` | `plainText(frontMatter.description ?? excerpt)` |
| `html` | body HTML after R2 + R3 + R4 + R5, before R6. This is the string `test-research-site.rb` compares blocks against |
| `article` | `{ opening, html, sections }` from R6 |
| `minutes` | `max(floor(words(plainText(html)) / 200), 1)`. `words` splits on whitespace. The text includes the visually hidden MathML. The constant 200 is hard-coded; `site.words_per_minute` is exported but not used here |
| `headings` | every `h1[id]…h6[id]` in `html`, in document order: `{ id, text: textContent, level }` |

`plainText(html)` means: parse as an HTML5 fragment, take `textContent`, collapse `\s+` to one space, and trim. This reproduces `Nokogiri::HTML5.fragment(html).text.gsub(/\s+/, " ").strip`.

### 2.2 Other keys

- `version`: `1`.
- `routes[]`: `{ path, ids, title }`. This stops being generated from legacy HTML and comes from a frozen baseline (R14).
- `data`: `navigation`, `sequences`, `about_resume`, `deviations`, `pixels` loaded from `_data/<key>.yml` (R9). `build.mjs` then adds `sequence_tile_art` and `article_banner_art` as it does today.
- `site`: `{ title, name, description, author, words_per_minute }` (R9).

---

## 3. Replacement specifications

New code lives in `_research/scripts/content/`:

```
_research/scripts/content/
  export.mjs          # entry point; replaces script/export-research-content.rb
  posts.mjs           # R1 discovery + front matter
  markdown.mjs        # R2 unified pipeline factory
  remark-display-math.mjs   # R2.4
  rehype-kramdown-compat.mjs # R2.3, R2.5, R2.6
  rehype-article-math.mjs   # R3
  rehype-article-diagrams.mjs # R4 + R5
  presentation.mjs    # R6 (port of article_presentation.rb)
  derived.mjs         # R7
  validate.mjs        # R8
  data.mjs            # R9
  redirects.mjs       # R10
  styles.mjs          # R11
```

Libraries, all pinned exactly in `_research/package.json`:

- `unified`, `remark-parse`, `remark-gfm`, `remark-math`, `remark-rehype`, `rehype-raw`, `rehype-stringify`
- `hast-util-to-text`, `hast-util-select`, `github-slugger`
- `yaml` (or Astro's bundled `js-yaml`), `gray-matter`
- `katex@0.19.4` (moved from the root package)
- `sass-embedded@1.97.1` (the same Dart Sass the Gemfile.lock uses, so the CSS output is byte-identical)
- a Python highlighter substitute (R2.6)

### R1. Post discovery and front matter

- Glob `_posts/*.md`. Reject files that don't match `^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$`; exit non-zero and name the file. Today Jekyll silently skips them.
- Split front matter with `gray-matter` using a YAML 1.2 parser.
  - Jekyll reads front matter as YAML 1.1 (Psych), where `date: 2016-12-01` becomes a Date. The parser must take `date` as the string form and never as a JS `Date` in local time.
- Unknown front-matter keys are allowed. The keys used today are `title tags categories date permalink layout excerpt description last_modified_at`.
- Posts with a future date: Jekyll's default `future: false` would skip them, and no post is future-dated today. Keep the skip, and log each skipped file.
- Output: `{ file, slug, path, frontMatter, body }[]`.

### R2. Markdown → HTML (replaces Kramdown + Rouge)

Pipeline, built once by `markdown.mjs` and shared by posts, excerpts and supplements:

```
remark-parse
→ remark-gfm                       (tables, strikethrough, autolinks; GFM like kramdown input: GFM)
→ remark-math { singleDollarTextMath: false }
→ remark-display-math              (R2.4)
→ remark-smartypants-compatible    (R2.2)
→ remark-rehype { allowDangerousHtml: true }
→ rehype-raw                       (raw <figure>, <span id> blocks pass through)
→ rehype-kramdown-compat           (R2.3 heading ids, R2.5 tables, R2.6 code markup)
→ rehype-article-diagrams          (R4, R5)
→ rehype-article-math              (R3)
→ rehype-stringify { allowDangerousHtml: true, characterReferences: { useNamedReferences: false } }
```

Kramdown options that must be reproduced (`_config.yml:229-241`):

- `hard_wrap: false`: single newlines stay spaces. This is the remark default.
- `entity_output: as_char`: characters are emitted as UTF-8, not as named entities. `&`, `<` and `>` in text are still escaped as `&amp; &lt; &gt;`.
- `auto_ids: true`: R2.3.
- `smart_quotes: lsquo,rsquo,ldquo,rdquo`: R2.2.
- `footnote_nr`, `toc_levels`, `enable_coderay`: no effect, since no post uses footnotes or a TOC.

#### R2.1 Block structure

The output must match Kramdown's for:

- paragraphs, `h2`–`h4`, `hr` (120)
- `blockquote` (46)
- nested lists, including `$$` inside list items
- GFM tables
- `strong`/`em`
- autolinks and inline links
- raw inline HTML

Known divergences, each handled by `rehype-kramdown-compat`:

- List tightness: Kramdown wraps list-item text in `<p>` only for loose lists, and remark does the same. Verify per post through the gate.
- Newline placement between block elements: Kramdown emits `\n` after each block. The parity test normalises whitespace (test-research-site.rb:52), so this difference is not gated. Emit `\n` after each block anyway, so diffs stay readable.

#### R2.2 Typography (Kramdown smart quotes)

Kramdown converts `'`→`‘’`, `"`→`“”`, `--`→`–`, `---`→`—`, `...`→`…` and `<<`/`>>`→`«`/`»`. It leaves code and raw HTML attributes alone.

Implement this as a remark plugin over `text` nodes only, excluding `inlineCode`, `code`, `math` and `inlineMath`. The Kramdown quote-direction rules:

- An opening quote follows the start of the text, whitespace, or `([{-–—`.
- Everything else is a closing quote; this covers apostrophes.
- `'` between two letters or digits becomes `’`.

Gate: the counts of `‘ ’ “ ” – — … «` in the new output must equal 1008 / 240 / 56 / 5 / 1 in total, with no per-block differences.

#### R2.3 Heading ids (Kramdown GFM `auto_ids`)

Kramdown's GFM parser builds the id like this:

1. lowercase the heading text;
2. drop every character that is not a letter, digit, space, `-` or `_`;
3. turn each space into `-`;
4. on a collision, append `-1`, `-2` and so on.

Examples from the current output: `2. Memory & State` becomes `2-memory--state`, and `Chapter I: Foundational Papers (Must Read)` becomes `chapter-i-foundational-papers-must-read`.

`github-slugger` follows the same rules, so use it with one slugger instance per document. The instance must also be seeded with the ids from raw `<span id="…">` anchors, so a collision suffix lands the same way Kramdown's would.

- `h1` headings get no id: there are 0 today, and the post title is the page `h1`.
- Gate: all 903 heading ids in `posts[].headings` must equal the baseline exactly, in order, per post.

#### R2.4 Display vs inline math

Kramdown (`math_engine: mathjax`) outputs `\[tex\]` when a paragraph consists only of one `$$…$$` and `\(tex\)` everywhere else: prose, lists and table cells. The remark math parser instead treats a one-line `$$x$$` as inline math, and only a `$$` fence on its own line opens a block. 238 of the 240 display equations are one-liners.

`remark-display-math` therefore does three things:

1. A `paragraph` whose only child, after trimming whitespace-only text nodes, is an `inlineMath` node becomes a `math` (display) node with the same `value`.
2. `math` nodes from fenced `$$\n…\n$$` stay display.
3. Everything else stays inline.

- The TeX value passed on is the source between the delimiters, with the leading and trailing whitespace stripped. Kramdown does the same before `CGI.unescapeHTML(...).strip` in article_math.rb:27.
- `$$` inside GFM table cells: Kramdown treats `|` inside `$$…$$` as a cell separator too. The 23 rows affected must produce identical cells. `test-article-math.py` catches any lost expression.
- Gate: the multiset of `(mode, tex)` pairs per post equals the baseline, where mode is taken from the vector key prefix. All 741 vector keys must resolve against `_data/article_math_vectors.json`.

#### R2.5 Tables

Kramdown emits alignment as `style="text-align: left|center|right"` on `th` and `td` (71 occurrences). The mdast→hast step emits `align="…"`. `rehype-kramdown-compat` rewrites `align` to Kramdown's `style` form, so the existing CSS and the byte-parity gate keep working. Tables stay `<table><thead><tr><th>…</th></tr></thead><tbody>…</tbody></table>`, with no `<colgroup>`.

#### R2.6 Code (replaces Rouge)

Markup that must be emitted, because `_sass/minimal-mistakes/_syntax.scss`, `_github-light-code.scss`, `_article-code-palette.scss`, `_article-media.scss` and `_lw-post.scss` target it:

- Fenced code (language `L`, default `plaintext`):
  `<div class="language-L highlighter-rouge"><div class="highlight"><pre class="highlight"><code>…</code></pre></div></div>`
- Inline code:
  `<code class="language-plaintext highlighter-rouge">…</code>`
- `mermaid` fences are consumed by R4 before this step, so they never get this markup.

Token spans inside Python blocks use the Rouge/Pygments short classes: `k kn nf nc nb bp n o ow p s sa se sh si c1 mi mf nd`.

Decision D2 picks one of two implementations:

- (a) Keep the exact markup. Tokenise Python with a small Pygments-class-compatible highlighter (for example `highlight.js` with a class-name map to Pygments short names), and emit plaintext and text blocks escaped but untokenised, as Rouge does. Only 57 Python blocks are affected. The existing CSS keeps working. The gate compares token class sequences for the 57 blocks, and a small number of tokenisation differences is accepted and listed.
- (b) Switch to Shiki (Astro's default) with a CSS-variables theme, and rewrite the three palette partials. The markup changes, so the byte-parity gate must exclude `div.highlighter-rouge` blocks and compare the code text only.

Recommendation: (a) for the cutover, because it keeps zero visible change, and revisit Shiki later.

### R3. Math (port of `_plugins/article_math.rb` + `script/render-post-math.cjs`)

`rehype-article-math(options: { slug, root })` runs on `math` and `inlineMath` hast output. It must run before `rehype-katex` would, and `rehype-katex` is **not** used for posts.

For each post:

1. `spritePath = assets/math/<slug>.svg`. `slug` is the last segment of `path`: `random-deviations` for the deviations post, otherwise the post slug.
2. `vectors = exists(spritePath) ? articleMathVectors[slug] ?? {} : {}`, where `articleMathVectors` comes from `_data/article_math_vectors.json`, shaped `{ slug: { key: [width, height, depth] } }`.
3. For each expression in document order (code is excluded because R2 never parses math inside code):
   - `tex` = the node value, trimmed. HTML entities are already decoded.
   - `mode = display ? "display" : "inline"`
   - `key = "m-" + sha256(mode + ":" + tex).hex.slice(0, 16)`
   - `vector = vectors[key]`
4. `math = katex.renderToString(tex, { displayMode: display, output: vector ? "mathml" : "htmlAndMathml", throwOnError: true, strict: "error", trust: false })`, using `katex@0.19.4`, the version pinned in the root package.json today. Any error fails the build with `Math in <source>: Expression <n>: <message>\n<tex>`.
5. If the post has vectors: `version = sha256(file bytes of spritePath).hex.slice(0, 12)` and `sprite = "/assets/math/<slug>.svg?v=<version>"` (`site.baseurl` is empty).
6. Replacement markup. This is an exact string; attribute order matters for the `VECTOR` regex in `script/test-article-math.py`.
   - Vector, inline:
     `<span class="article-math"><span class="visually-hidden">{math}</span><svg class="article-math__vector" aria-hidden="true" focusable="false" style="inline-size:{w}em;block-size:{h}em;vertical-align:-{d}em" fill="currentColor"><use href="{sprite}#{key}" width="100%" height="100%"></use></svg></span>`
   - Vector, display: wrap the inline form in
     `<span class="article-math-display"><span class="article-math-display__line">…</span></span>`
   - No vector: `{math}` (KaTeX HTML + MathML) as is.
   - `{w} {h} {d}` are printed the way Ruby's `Float#to_s` prints them. `String(Number)` gives the same shortest round-trip form for every value in use. The JSON holds 2025 values, all non-integer, positive and ≥ 1e-4 (checked). Ruby and JS would differ only for whole numbers (`1.0` vs `1`) and values below 1e-4 (`1.0e-05` vs `0.00001`), so the exporter must assert that neither case occurs.
7. Record `needsKatexStyles = expressions.some(e => !e.vector)`. Today this is false for every post. Add an optional `needsKatexStyles` field to the post schema and make `Site.astro:71` link `/assets/vendor/katex-mdx/katex.min.css` when it is true, instead of only when `math` is set. This fixes a latent gap: today a fallback expression would render without KaTeX CSS in Astro.
8. Emitting the replacement as raw HTML: either build hast with `hast-util-from-html` for the KaTeX string, or insert a `raw` node (`rehype-stringify` with `allowDangerousHtml`).
9. The KaTeX static assets (`article_math.rb:74-87` copied `katex.min.css`, `LICENSE` and fonts to `/assets/vendor/katex`) are no longer copied. Only legacy `_includes/head.html` referenced them. `script/test-article-math.py:56` asserts `/assets/vendor/katex/katex.min.css` is absent from pages, which stays true.
10. One KaTeX version only: `katex@0.19.4`, pinned in `_research/package.json`. `rehype-katex@7.0.1` for the MDX lab page must resolve the same version (npm `overrides`), and `build.mjs:30-33` copies that version's CSS and fonts to `assets/vendor/katex-mdx`. Verify the lab page visually; this removes the second 1.2 MB vendor copy.

The manual sprite generator `script/render-article-math-vectors.py` reads `<annotation encoding="application/x-tex">` from a built site (`posts/*/index.html`, lines 47-59) and computes the same key. It keeps working against `_research/dist`. Update `BUILD_AND_AUDIT.md` ("Article math") to `npm run build → python3 script/render-article-math-vectors.py _research/dist → npm run build`.

### R4. Mermaid figures (port of `_plugins/article_diagrams.rb`, collapsed with R6's figure rewrite)

Today a mermaid block is processed twice. `article_diagrams.rb` emits a figure with `<a><img width/height from SVG viewBox></a>`, a caption and a `<details class="article-figure__source">`. `article_presentation.rb:27-55` then overwrites the canvas and caption from the `_data/article_figures.json` record, numbers the figure and deletes the `<details>`.

- `post.html` must keep the first form, so the `test-research-site.rb` input stays identical. Figures are exempt from byte parity (test-research-site.rb:57), so a simpler intermediate form is acceptable. Decision: emit the same first form, because it is cheap and keeps diffs clean.
- `post.article` gets the second form from R6.

`rehype-article-diagrams`, applied to `code` elements with `className` `language-mermaid` before R2.6:

1. `source` = the code text with entities decoded, trimmed.
2. `hash = sha256(source).hex.slice(0, 16)`; `record = articleFigures["mermaid:" + hash]`.
3. `path = record?.path ?? "/assets/diagrams/rendered/<hash>.svg"`. If the file doesn't exist: warn `Mermaid: No rendered diagram in <source>.` and leave the code block as is.
4. `width` and `height` come from the SVG root `viewBox` (4th and 3rd numbers), each rounded up with `Math.ceil`.
5. `title = record?.title ?? /^\s*accTitle:\s*(.+)$/m match ?? "Mermaid diagram"`, `alt = record?.alt ?? title`, `caption = record?.caption ?? /^\s*accDescr:\s*(.+)$/m match`.
6. Emit, with text HTML-escaped:
   ```html
   <figure class="article-figure">
     <div class="article-figure__canvas">
       <a href="{path}" aria-label="Open full-size diagram: {title}">
         <img src="{path}" alt="{alt}" width="{w}" height="{h}" loading="lazy" decoding="async">
       </a>
     </div>
     <figcaption>{caption}</figcaption>        <!-- omitted when there is no caption -->
     <details class="article-figure__source">
       <summary>Diagram source</summary>
       <pre><code>{source}</code></pre>
     </details>
   </figure>
   ```

Every one of the 32 mermaid blocks has a record, so the `assets/diagrams/rendered/` fallback is dead code. Deleting the fallback and `script/render-article-diagrams.cjs` is a separate cleanup (question 2). After that, a missing record fails the build.

### R5. Draw.io figures (replaces Liquid + `jekyll-drawio`)

Today:
1. `{% drawio path=… page_number=0 height=… %}` renders a `viewer.diagrams.net` iframe.
2. `{{ diagram | replace: '<iframe ', '<iframe loading="lazy" title="Interactive diagram" ' }}` patches it.
3. `article_presentation.rb:31-33` replaces the iframe with the editorial SVG record of kind `drawio` for that post.

The iframe never reaches the live site. Confirmed: 0 pages contain `diagrams.net`.

Source change in the 5 posts:

- `2020-01-01-lifetime-value-estimation.md`
- `2024-01-01-evaluation-metrics-for-ranking.md`
- `2024-08-01-ab-testing-statistics.md`
- `2025-11-01-rag-retrieval-augmented-generation.md`
- `2026-02-01-agentic-ai.md`

Replace the capture block and its `<figure>` with a fenced block that names the record:

````markdown
```figure
drawio:ltv-components
```
````

`rehype-article-diagrams` handles `language-figure` blocks:

- Look up `articleFigures[key]`; a missing key fails the build.
- Emit `<figure class="article-figure"><div class="article-figure__canvas"></div><figcaption>{caption}</figcaption></figure>`, which R6 fills in.
- Keep the authored caption text. R6 overwrites it with `record.caption` anyway (article_presentation.rb:37-38).

This also fixes the one-drawio-figure-per-post limit: article_presentation.rb:32 takes the first drawio record for the slug, so a second figure would repeat the first. The `.drawio` files stay in `assets/diagrams/` as authoring sources but are no longer copied to `dist` (R13). Remove `jekyll-drawio` from the Gemfile.

### R6. Presentation pass (port of `_research/scripts/article_presentation.rb`)

`presentation.mjs: prepare(html, slug, { figures, supplements, renderMarkdown })` returns `{ opening, html, sections }`. Parse `html` as an HTML5 fragment with `parse5` (through `hast-util-from-html` with `fragment: true`) so the tree shape matches Nokogiri's HTML5 fragment parser. Serialise with `hast-util-to-html` using settings that match Nokogiri's `to_html`:

- double-quoted attributes
- no self-closing slash on void elements
- UTF-8 characters, not named entities

The current in-flight working-tree edit to `article_presentation.rb` must be merged to main (or dropped) before porting, so the port starts from one agreed version.

Steps, in order:

1. `wrapTables(fragment)`:
   - Select every `table` that has a `thead` child.
   - Skip tables with an ancestor `table`, `pre` or `code`, tables that have a `role` attribute, and tables with the class `rouge-table`.
   - Insert `<div class="markdown-table" role="region" tabindex="0" aria-label="{label}">` before the table and move the table into it.
   - `label` = the trimmed text of the table's direct `caption` child, or `"Data table"` when there isn't one.
2. Figures: for each `figure.article-figure` at index `i` (0-based, all figures counted):
   - `image = first img descendant`.
   - `record = image && figures["mermaid:" + basename(image.src, ".svg")]`, else the first record whose `path === image.src`.
   - If the figure contains an `iframe` or was emitted by R5: the record is the R5 key (today: the first `kind: "drawio"` record with `post === slug`).
   - If there is a record:
     - Set the canvas inner HTML to exactly
       `<a href="{path}" aria-label="Enlarge figure {i+1}: {esc(title)}"><img src="{path}" alt="{esc(alt)}" width="900" height="{height}" loading="lazy" decoding="async"></a>`.
     - Set the `figcaption` text to `record.caption`, appending a `figcaption` if there isn't one.
   - Skip the rest of this step when the figure has no `img`.
   - `figure.id ||= "figure-{i+1}"` and `data-article-figure="{i+1}"`; remove `.article-figure__source`.
   - If there is a caption: set `caption.id = "{figure.id}-caption"`, prepend `<strong class="figure-number">Fig. {i+1} </strong>` (note the trailing space), and set `figure[aria-describedby] = caption.id`.
3. References:
   - `reference` = the first top-level element that is an `h2`/`h3` whose text matches `/^References(?:\b|$)/i`. Failing that, the first top-level `p` whose trimmed text matches `/^Further Reading:?$/i`.
   - When found, collect `reference` and its following siblings, including text nodes, up to the first `h1`/`h2` element.
   - Produce the section `{ kind: "references", title: "References & further reading", id: reference is a heading ? reference.id : "article-references", count: number of li in all collected nodes, html: collected nodes minus the reference itself, serialised and joined }`.
   - Remove the collected nodes.
4. Supplements:
   - `supplements = articleSupplements[slug] ?? {}`.
   - For `kind` in the order `evidence`, `questions`, `references`, skipping empty lists, build
     `{ kind, title: { evidence: "Supporting evidence", questions: "Interesting questions", references: "References & further reading" }[kind], id: "article-" + kind, count: items.length, items: items.map(it => ({ title: it.title, html: serialise(wrapTables(fragment(renderMarkdown(it.body)))) })) }`.
   - `renderMarkdown` is the R2 pipeline **without** R3 and R4. This is deliberate parity: today the Kramdown converter runs without the post hooks, so TeX in a supplement would stay as `\(…\)`. No supplement contains TeX today. Decision D4: keep this behaviour, or run R3 (recommended, but then the supplement math needs vectors).
5. Merge: if there are supplemental references and a body references section exists, set `body.items = supplemental.items`, add their count to `body.count`, and drop the supplemental section. Then `sections = [...extras, ...bodySections]`.
6. Split: `children` = all top-level nodes, including text nodes. `k` = the index of the first `h1`–`h6`. `opening = serialise(children[0..k)).trim()` and `html = serialise(children[k..])`. If there is no heading, `opening` is `""` and `html` is everything.

### R7. Derived fields

These follow the rules in section 2.1. Excerpt detail: Jekyll's auto excerpt takes the raw body up to the first `\n\n`, then runs the converters, Liquid included. The Node version renders that slice with R2 only, and the `plainText` step removes markup. Today only `random-deviations` sets `excerpt` in front matter and only `deep-research-agents` sets `description`; the other 50 excerpts are derived, and none contains TeX. Gate: `excerpt` and `description` are byte-equal to the baseline for all 51 posts.

### R8. Validations

Each one throws and fails the build:

- duplicate `path` values (export-research-content.rb:48)
- a key in `article_supplements.yml` that doesn't match a post slug (:50-51)
- a `sequences[].posts` entry that isn't a post slug (:52-55)
- leftover Liquid, i.e. any post `html` matching `/\{%|\{\{\s*(?:site|page|include)\./` (:66)
- new: an unknown figure key (R5) and a math render error (R3)
- new: a missing editorial figure record for a mermaid block, once the rendered fallback is removed

`check-content.mjs` keeps the schema self-tests (lines 18-26).

### R9. Data and site config

- `data.navigation|sequences|about_resume|deviations|pixels` come from `yaml.parse(_data/<key>.yml)`, in YAML 1.1-compatible mode (`{ version: "1.1" }`) so values like `yes`, `no` and dates parse as Jekyll parsed them. Gate: `JSON.stringify(data)` deep-equals the baseline.
- `article_figures.json`, `article_math_vectors.json` and `article_supplements.yml` are read by R3, R4 and R6.
- `site` values move out of `_config.yml` into `_data/site.yml`:
  ```yaml
  title: "sidv.log"
  name: "Siddharth Verma"
  description: "Deep dives into machine learning, causal inference, ad tech, and AI systems."
  author: { name: "Siddharth Verma", … }   # copy the full _config.yml:104-… author block
  words_per_minute: 200
  ```
  Keep the full `author` object, because the schema is `looseObject`. Today components read only `author.name` (`PostRow.astro:13`, `Site.astro:65`, `lib/citation.ts:7`).
- `_data/quick_takes.yml`, `spotlight.yml` and `ui-text.yml` were only read by Liquid templates, so they aren't loaded. They are deleted in phase 5. `script/site_audit.rb:73-77` validates `spotlight.yml` and must drop that block.

### R10. Redirect aliases (replaces the Liquid `_redirects`)

Today the template emits `/{categories | join: "/" | slugify}/{slug}/ {url} 301` for each post with a non-empty `categories` list.

`redirects.mjs` computes the same list:

- `jekyllSlugify(s)` = lowercase; replace every run of characters outside `[a-z0-9]` with `-`; trim `-` from both ends. This is Jekyll's `slugify` default mode, which also treats `_`, `.` and `~` as separators.
- The joined string `categories.join("/")` is slugified as a whole, so the `/` becomes `-`, exactly as the Liquid pipeline does today.
- Change `routes.ts:2,25`: import the alias list from `content.json` (a new field `aliases: [{ path, target }]`) instead of `.generated/legacy/_redirects?raw`.
- Gate: the 52 alias pairs equal the baseline, including the self-referencing `/random-deviations/random-deviations/ → /random-deviations/`.

Delete `_redirects` from the repo in phase 5. It is not in `dist` today (checked); only the alias pages generated from it are.

### R11. Styles (replaces `jekyll-sass-converter`)

1. Move the entry point `assets/css/main.scss` to `_research/src/styles/main.scss` and remove its front matter. Replace line 7 (`@import "minimal-mistakes/skins/{{ site.minimal_mistakes_skin | default: 'default' }}";`) with `@import "minimal-mistakes/skins/lesswrong-hybrid";`. Keep lines 8-16 as they are.
2. `styles.mjs` compiles with `sass-embedded@1.97.1`:
   - `compile(entry, { loadPaths: ["<root>/_sass"], style: "compressed", sourceMap: false, silenceDeprecations: ["import", "global-builtin"] })`
   - Write the result to `.generated/public/assets/css/main.css`. Site.astro:7 imports this path raw for the cache hash, and Site.astro:70 links `/assets/css/main.css?v=…`, so neither line changes.
   - `sourceMap: false` stops publishing the 259 KB `main.css.map`. Jekyll emits the map by default.
3. Gate: the new `main.css` is byte-identical to the Jekyll-compiled file, apart from the trailing `/*# sourceMappingURL=main.css.map */` comment.
4. Follow-up, not part of the cutover:
   - migrate `@import` → `@use` and the global built-ins → `sass:math`/`sass:color`; there are 23 deprecation warnings today, and they become errors in Dart Sass 3;
   - remove the partials that match nothing (question 3);
   - replace compile-time `$border-color` and `$text-color` in `_tables.scss` and `_forms.scss` with CSS custom properties (the dark-mode contrast bugs).
5. `_sass/minimal-mistakes/vendor/breakpoint/_legacy-settings.scss:16` contains `{{setting}}`, but only inside an `@warn` string (checked), so no Liquid processing is needed. No other file under `_sass/` contains Liquid.

Alternative (decision D3): import `main.scss` from `Site.astro` through Vite so Astro bundles and hashes the CSS. That is cleaner, but it changes the CSS URL and load order, and breaks the byte gate. Do it after the cutover, if ever.

### R12. Head CSS

- `build.mjs:43-44` reads the first `<style>…</style>` block of `_includes/head/custom.html` with a regex.
- Move that block's contents verbatim to `_research/src/styles/head.css`, and import it in `Site.astro:5` as `../styles/head.css?raw`.
- Delete the build.mjs lines.
- The Liquid preload at custom.html:9-11 only affected the legacy home page; drop it.

### R13. Public directory (replaces Jekyll's static copy)

`build.mjs` builds `.generated/public` straight from the repo:

| Source | Destination | Notes |
|--------|-------------|-------|
| `assets/images/**` | `/assets/images/**` | unchanged |
| `assets/diagrams/editorial/**` | `/assets/diagrams/editorial/**` | the only diagrams any page references |
| `assets/math/*.svg` | `/assets/math/*.svg` | unchanged |
| R11 output | `/assets/css/main.css` | compiled, not copied |
| `_research/node_modules/katex/dist/{katex.min.css,fonts}`, `LICENSE` | `/assets/vendor/katex-mdx/**` | as build.mjs:30-33 |
| `random-deviations/trivia/**` except `README.md` | `/random-deviations/trivia/**` | Jekyll copies 10 of the 11 files verbatim (none has front matter); `README.md` is already kept out by the `README` entry in `_config.yml` `exclude`. `Fringe-license.txt` is the font's usage agreement ("personal use only"), so it keeps shipping with the font (D5) |
| `robots.txt` | `/robots.txt` | unchanged |

No longer copied:

- `assets/diagrams/*.drawio` (sources only)
- `assets/diagrams/rendered/`
- `assets/vendor/katex`
- `assets/js/**` (it never was copied)
- `assets/css/main.css.map`

Gate: the `dist` file list equals the baseline list minus exactly those paths. Every `src`, `href` and `srcset` still resolves; `test-research-site.rb:68-…` checks this already.

### R14. Parity oracle (replaces `.generated/legacy`)

Three things read the legacy render today:

1. `content.json.routes`: every legacy HTML page with its `ids` and `title` (export-research-content.rb:57-65). `test-research-site.rb:18-28` asserts each route exists in `dist` and keeps all of its ids.
2. `check-content.mjs:7-14`: every post heading id, and every TeX annotation, exists in the legacy page.
3. `routes.ts:2`: `_redirects`, covered by R10.

Replacement:

- Phase 0 freezes, from the last Jekyll-based build on main:
  - `_research/baseline/routes.json`: the current `routes` array with 64 entries;
  - `_research/baseline/posts.json`: per post `{ path, headings, tex: [[mode, tex]…], excerpt, description, minutes, html, article }`;
  - `_research/baseline/dist-files.txt`.
- `export.mjs` copies `routes` from `baseline/routes.json` into `content.json`, so `test-research-site.rb` runs unchanged.
- `check-content.mjs` compares each post against `baseline/posts.json` instead of the legacy HTML:
  - headings: exact;
  - TeX annotations: multiset;
  - `html` after whitespace normalisation: each block equal, or listed in `baseline/accepted-diffs.json` with a reason.
- After cutover, `baseline/posts.json` is regenerated only on purpose, with `npm run baseline:update` and a reviewed diff. Editing a post legitimately changes its record, so the gate compares only posts whose source didn't change since the baseline (the source hash is stored per post). New posts are exempt.

### R15. CI and workflow (`.github/workflows/site.yml`)

- Remove:
  - `ruby/setup-ruby` + `bundler-cache` (lines ~41-44)
  - the `renderer` `workflow_dispatch` input and `SITE_RENDERER` env (lines 8-16, 25)
  - every `if: env.SITE_RENDERER == …` condition
  - the "Build the Jekyll rollback artifact" step (57-61)
  - the root `npm ci --ignore-scripts`, once katex moves to `_research`
- Ruby-based checks: `script/test-research-site.rb` and `script/site_audit.rb` depend only on `nokogiri`, not Jekyll. Either
  - (a) keep Ruby in CI only for these two, with a Gemfile of just `nokogiri`; or
  - (b) port both to Node (`parse5`/`hast-util-select`) as `script/test-research-site.mjs` and `script/site-audit.mjs`, then remove Ruby entirely.
  Recommendation: (b), as phase 6.
- Python checks stay; they don't depend on Jekyll:
  - `render-editorial-figures.py --check`
  - `test-article-math.py` (reads `_posts` directly)
  - `test-publish-privacy.py`
  - `test-migration-routes.py`
- Rollback after cutover: revert the merge commit, or re-run the last green deploy (`gh run rerun <id>`). Tag `pre-jekyll-removal` on the last Jekyll-based main commit.

### R16. Local authoring loop

Today `npm run dev` runs the full export once, and edits to `_posts` or `_sass` are not picked up (BUILD_AND_AUDIT.md).

After cutover, phase 7 (optional):

- Replace `export.mjs`'s JSON snapshot with an Astro content-layer loader in `_research/src/content.config.ts`. It calls the same `posts.mjs`/`markdown.mjs`/`presentation.mjs` functions and `watcher.add("_posts", "_data")`, so `astro dev` re-renders a post on save.
- `content.ts` then reads from `getCollection("posts")` with the same schema.
- Sass: `astro dev` watches `_sass` through a small Vite plugin that recompiles `main.css` on change, or through D3.

Until then: `npm run build && npm run preview`. One build takes about 35 s, about 25 s of it share cards. Cache share cards by input hash (question 3).

---

## 4. Files removed at cutover (phase 5)

Jekyll configuration and Ruby:

- `_config.yml`: the `site` values move to `_data/site.yml`, and the Kramdown options are documented in R2.
- `Gemfile`, `Gemfile.lock`, `minimal-mistakes-jekyll.gemspec`, `Rakefile`. Keep a minimal Gemfile (`nokogiri`) only if R15(a) is chosen.
- `_plugins/article_math.rb`, `_plugins/article_diagrams.rb`
- `script/export-research-content.rb`, `_research/scripts/article_presentation.rb`, `script/render-post-math.cjs`
- `.jekyll-cache/` (local)

Templates that only fed the legacy render:

- `_layouts/**`
- `_includes/**`: the only live piece, the `head/custom.html` style, moves in R12.
- `_pages/**`, `_sequences/**`, `index.html`, `_redirects`, `assets/css/main.scss` (moved in R11)
- `_data/quick_takes.yml`, `_data/spotlight.yml`, `_data/ui-text.yml`

Legacy JavaScript (this needs the rollback retired, which this project does):

- `assets/js/main.min.js`, `assets/js/_main.js`, `assets/js/plugins/**`, `assets/js/vendor/**`, `assets/js/lunr/**`
- `banner.js`, and root `package.json` scripts `uglify`, `add-banner`, `watch:js`, `build:js` with devDependencies `npm-run-all`, `onchange`, `uglify-js`

Keep the seven `assets/js/*.js` files Astro imports (`custom.js`, `pixels.js`, `scroll-rail.js`, `sequence-mosaic.js`, `post-preview.js`, `about-resume.js`, `home-catalog.js`). Moving them to `_research/src/scripts/` is a follow-up.

Also:

- The root `package.json` keeps only passthrough scripts and drops `katex`; rename it from `minimal-mistakes`.
- Update docs: `BUILD_AND_AUDIT.md` (build, math and rollback sections), `README.md`, `docs/migration/architecture.md`.

Unrelated deletions (`_site/`, `test/`, theme `docs/`, unused images) are tracked under question 2, not here.

## 5. Dependency changes

| Add (`_research/package.json`, exact pins) | Remove |
|---|---|
| `unified remark-parse remark-gfm remark-rehype rehype-raw rehype-stringify hast-util-from-html hast-util-to-html hast-util-select hast-util-to-text github-slugger gray-matter yaml sass-embedded@1.97.1 katex@0.19.4` and a highlighter (R2.6) | gems: `jekyll`, `jekyll-sass-converter`, `kramdown`, `kramdown-parser-gfm`, `rouge`, `liquid`, `jekyll-drawio`, `jekyll-gist`, `jekyll-include-cache`, `jekyll-feed`, `jekyll-sitemap`, `jekyll-paginate` (and `nokogiri`, if R15(b)) |
| npm `overrides: { katex: "0.19.4" }` | root `katex@0.19.4` (moved), `npm-run-all`, `onchange`, `uglify-js` |

Most of the unified packages are already transitive dependencies of `@astrojs/markdown-remark@7.4.0`. Pin them to the same versions to avoid duplicates.

## 6. Phases and gates

Each phase is one PR off `origin/main`. Every PR must pass the full CI plus its own gate.

| Phase | Scope | Gate (all automated) |
|---|---|---|
| 0 | Add `_research/baseline/*` (R14), generated from the current Jekyll build; add `npm run baseline:update`; tag `pre-jekyll-removal` at merge | baseline files regenerate byte-identically twice in a row |
| 1 | R11 + R12: compile Sass in Node, move head CSS; Jekyll still runs for content | `main.css` byte-identical (minus the map comment); dist identical except `main.css.map` |
| 2 | R1, R2, R7, R9, R10 behind `CONTENT_PIPELINE=node` (default `ruby`); CI runs both and diffs the two `content.json` files | all section 2 fields equal for 51 posts, except R2.6 token differences if D2=(a), each listed |
| 3 | R3, R4, R6 in Node | `post.html` and `post.article` equal after whitespace normalisation; 741 vectors; `test-article-math.py` passes |
| 4 | R5: edit the 5 draw.io posts; remove the Liquid | the 5 posts' `article` output is byte-identical to the baseline |
| 5 | Switch the default to `node`; delete section 4 files; R13; R15 (remove the Jekyll steps) | dist file list = baseline minus the listed paths; all CI checks and the 12 Playwright tests green; `grep -ri jekyll .github _research/scripts package.json` empty |
| 6 | Port `test-research-site.rb` and `site_audit.rb` to Node; remove Ruby from CI | the same assertions fail on the same injected faults (mutation check: drop a heading id, break a link) |
| 7 (optional) | R16: content-layer loader and `astro dev` hot reload | editing a post in `astro dev` updates the page without a rebuild |

Accepted differences (user-visible): none if D2=(a). If D2=(b), code block colours and markup change.

## 7. Verification checklist per PR

- [ ] `npm run build` succeeds on a clean clone with only Node 24 (phase 5 and later: no Ruby on PATH).
- [ ] `npm run check` reports 0 errors.
- [ ] `check-content.mjs` baseline gate passes.
- [ ] `test-research-site` passes (routes, fragments, article blocks, local URLs).
- [ ] `render-editorial-figures.py --check`, `test-article-math.py`, `test-publish-privacy.py` and `test-migration-routes.py` all pass.
- [ ] Site audit reports 0 warnings.
- [ ] `npm --prefix _research run test:site` passes 12/12.
- [ ] Spot visual check, light and dark, at 1440 and 390 px, of one maths-heavy post (`musings-on-game-theory`), one code post (`ml-platform-engineering`), one table post, one draw.io post (`agentic-ai`), `/random-deviations/` with the trivia game, and `/lab/causal/`.

## 8. Known quirks: preserved or fixed

| Quirk today | Decision |
|---|---|
| Post dates use the build machine's time zone (`-08:00` locally, `+00:00` in CI) | D1: pin to UTC, the value production has always used |
| `words_per_minute` is in config but `minutes` hard-codes 200 | preserve; the values are equal |
| Only one draw.io figure per post (article_presentation.rb:32) | fixed by R5's explicit keys |
| Supplement Markdown skips the math and diagram hooks | D4 |
| A KaTeX fallback expression would render without KaTeX CSS in Astro | fixed (R3.7) |
| `main.css.map` is published | fixed (R11.2) |
| `.drawio` sources and `assets/vendor/katex` are published | fixed (R13) |
| Head CSS is extracted by regex from a Liquid include | fixed (R12) |
| Two KaTeX versions (0.19.4 posts, 0.16.47 lab) | fixed (R3.10); check the lab visually |

## 9. Open decisions for Sid

- D1: pin post dates to UTC. Recommended: yes.
- D2: code highlighting, either (a) keep Rouge-compatible markup or (b) move to Shiki and restyle. Recommended: (a) now, (b) later if wanted.
- D3: keep `main.css` as a standalone compiled file, or bundle it through Vite. Recommended: standalone for the cutover.
- D4: should supplement bodies get math and diagram processing? Recommended: yes, once any supplement needs it; until then keep parity.
- D5: keep shipping the trivia font licence (`Fringe-license.txt`) next to the font, and keep `README.md` out of dist as today. Recommended: yes.
- D6: after cutover, keep a Nokogiri-only Ruby for two tests, or port them to Node. Recommended: port (phase 6).
- D7: leave posts in `_posts/`, or move them to `_research/src/content/posts/`. Recommended: leave them, since nothing requires the move.
