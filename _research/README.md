# Astro research site

Astro renders the homepage, all articles, sequences, category archive, About, Contact, Random Deviations, historical URL aliases and the custom 404. The causal notebook at `/lab/causal/` is authored in MDX and loads its Svelte figure when visible.

The [architecture blueprint](../docs/migration/architecture.md) documents the staged migration and optional future compute and service integrations.

## Build and inspect

Use a standard Node.js 24 installation with npm and the locked Ruby dependencies. From the repository root, install both toolchains.

```sh
npm ci --ignore-scripts
bundle install
npm --prefix _research ci
npm --prefix _research run build
npm --prefix _research run check
npm --prefix _research run preview -- --host 127.0.0.1
```

Open the URL printed by Astro. Stop a background preview with `npm --prefix _research run preview -- stop`.

The build generates an ignored `.generated/` directory with the reference Jekyll artifact and the content contract. Astro writes the candidate site to `dist/`. Its public input allows only compiled styles, artwork, math, diagrams, vendor math assets, robots policy, the excerpt search index and the standalone trivia release.

## Authoring

The [article template and illustration guide](../docs/design/article-template.md) covers typography, citations, original SVG figures and per-essay evidence, questions and references.

Keep legacy articles in `_posts/` and collection/profile data in `_data/`. The locked Ruby converter supplies their existing Kramdown, Liquid, draw.io and LaTeX behavior. Astro owns their page templates and public paths. Rebuild after editing legacy content or shared Sass.

New interactive notebooks can use MDX under `src/content/notebooks/`. The causal notebook demonstrates a local Svelte component with a server-rendered figure, exact values and visibility-triggered hydration. Use single-dollar delimiters for inline LaTeX and double-dollar blocks for display equations. KaTeX renders them during the build with MathML and matching local styles and fonts. Add a typed route in `src/lib/routes.ts` and its component import in `src/pages/[...path].astro` to publish another notebook. Native Astro and MDX edits support the usual Astro development server.

Public article URLs and heading fragments are checked against the reference artifact. Historical category URLs receive HTML alias pages because GitHub Pages serves static files. The game keeps its existing origin, path, storage key and export format.

## Verify

Run from the repository root after the build.

```sh
bundle exec ruby script/test-research-site.rb
bundle exec ruby script/site_audit.rb . _research/dist
python3 script/test-migration-routes.py _research/dist
python3 script/test-article-math.py _research/dist
python3 script/test-publish-privacy.py _research/dist
npm --prefix _research exec playwright install chromium
npm --prefix _research run test:site
npm --prefix _research run build:fixtures
npm --prefix _research test
```

Set `CHROME_PATH` to an installed Chrome executable for local browser tests. The site tests use port 4330. The fixture tests use port 4329 and a separate `dist-fixtures/` build. Fixtures stay outside production routing.

The browser checks exercise the entire article collection, mobile layout, JavaScript-disabled reading, search, filters, history, theme persistence, profile sections and the interactive figure. Static checks compare all article bodies, heading IDs, equations, SVG symbols and local links. Existing scripts under `script/` continue to accept `BLOG_URL` for deeper visual and game regression checks.

Codex's application-bundled Node rejected native build bindings during local verification. The standard Node binary in its runtime cache worked. `ASTRO_TELEMETRY_DISABLED=1` avoids writing telemetry preferences outside the workspace.
