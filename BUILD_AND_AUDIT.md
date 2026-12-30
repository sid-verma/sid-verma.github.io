# Build and audit the research site

Astro owns the public pages, routing, metadata and browser bundles. MDX supports new interactive notebooks, Svelte supplies figure controls, and the locked Ruby converter preserves the existing Markdown, Liquid, draw.io and LaTeX pipeline.

## Local workflow

Use Node.js 24 and the Ruby version supported by the lockfile. On this machine, Homebrew Ruby supplies the required Bundler.

```sh
npm ci --ignore-scripts
bundle install
npm --prefix _research ci
npm run build
npm run check
npm run preview -- --host 127.0.0.1
```

Astro writes the release to `_research/dist/`. The ignored `_research/.generated/` directory holds the reference Jekyll artifact, source metadata and the asset allowlist input. The reference build runs first, followed by schema validation, asset preparation and Astro rendering.

Edit existing essays in `_posts/`, sequence/profile data in `_data/`, page components in `_research/src/components/site/` and new notebooks in `_research/src/content/notebooks/`. Rebuild after changing legacy sources or Sass. Native Astro and MDX files support the development server started with `npm run dev`.

## Release checks

```sh
bundle exec ruby script/test-research-site.rb
bundle exec ruby script/site_audit.rb . _research/dist
python3 script/test-migration-routes.py _research/dist
python3 script/test-article-math.py _research/dist
python3 script/test-publish-privacy.py _research/dist
npm --prefix _research exec playwright install chromium
npm run test:site
npm --prefix _research run build:fixtures
npm --prefix _research test
```

The checks compare rendered article bodies, heading fragments, equation annotations, SVG symbols and internal asset links. They verify original routes, curated data, home filter tags, excerpt index size and publication exclusions. Browser suites cover all research articles and the primary pages, search/filter history, theme preferences, mobile navigation, the interactive notebook and JavaScript-disabled reading.

Existing visual and trivia scripts accept `BLOG_URL` and `QUIZ_URL`. Use `REA_ENTRY` pointing to `_research/package.json` for scripts that locate Playwright through `createRequire`, and `CHROME_PATH` for the new suites when using installed Chrome. The standalone game retains `curiosity-club-v1` and its original path.

## Deployment and rollback

GitHub Pages uses GitHub Actions. Pull requests build and test without deploying. A successful main-branch build publishes `_research/dist/`. The fixture workflow builds a separate `dist-fixtures/` directory.

The manual **Build and deploy research site** workflow has a `renderer` choice. Select `jekyll` on `main` to build and publish the retained Jekyll layouts. Select `astro` to restore the Astro renderer. Both paths run the math, route, link and publication checks before uploading the artifact. A normal push to main selects Astro.

The tag `pre-astro-cutover-20261229` records the verified Jekyll source at commit `57859dd`. It provides a source reference for reconstructing the earlier release. The retained `_site/` directory is historical generated output. CI builds from source into a clean destination.

## Article math

Legacy posts keep Kramdown's double-dollar delimiters for inline and display TeX. The Ruby converter uses local Tectonic/Computer Modern SVG sprites for visible equations and KaTeX for MathML. After changing legacy formulas, regenerate the vectors with Tectonic and Python 3.10+ with `pymupdf==1.26.7`.

```sh
bundle exec jekyll build
python3 script/render-article-math-vectors.py _site
bundle exec jekyll build
python3 script/test-article-math.py _site
npm run build
```

Commit the updated sprites in `assets/math/` and metrics in `_data/article_math_vectors.json`. New MDX notebooks use remark-math and build-time KaTeX with local version-matched styles/fonts. The example notebook uses single-dollar inline math and double-dollar display blocks.

The compatibility Sass build emits deprecation warnings from the retained theme/vendor stack. Astro type checking and the build currently pass. The [architecture blueprint](docs/migration/architecture.md) describes the remaining optional service and compute integrations.
