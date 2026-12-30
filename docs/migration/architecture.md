# Migrating sidv.log to an interactive research site

Decision proposal for the 2027 migration, researched 29 December 2026. The baseline is Git commit `f92b02e` on the site's main branch. The release unit is one static directory on GitHub Pages.

**Use Astro for the publication, Svelte for interactive figures, and a separate build step for research computation.** Most visits begin with an essay. Its text, equations, figures, captions and links should arrive in the first HTML response. A visitor who opens a simulation can then load its controls and compute engine. This also gives a notebook author, a graphics developer and the maintainer of the existing Ruby renderers independent places to work. [Astro islands](https://docs.astro.build/en/concepts/islands/) · [Svelte integration](https://docs.astro.build/en/guides/integrations-guide/svelte/)

## What is moving

| Surface | Current contract | Destination and check |
| --- | --- | --- |
| Home and navigation | `/`, latest banner, feed filters, tag links, previews, search, shared theme preference | An Astro layout, real links and HTML feed. Enhance filters, preview and search individually. Exercise direct query URLs and browser Back. Keep Random Deviations out of the latest research banner. |
| Essays and category archive | 51 post sources, including one custom permalink. 50 live under `/posts/`. Categories, dates, tags, excerpts, heading fragments, copy-code controls, read-aloud, contents rail and full-width banners | Keep Markdown and original metadata. Snapshot heading IDs and internal targets per article before moving it. Preserve speech controls when available, native scrolling and the existing article design rubric. |
| Equations and diagrams | 639 typeset expressions across 43 posts. Kramdown double-dollar syntax can be inline or display. Local Tectonic sprites, KaTeX MathML, five draw.io Liquid tags and pre-rendered Mermaid SVGs | Reuse source TeX, accessible output, sprite IDs, intrinsic dimensions, diagram source disclosures and assets. Test identical expression counts and rendering in inline prose, tables, fences and display blocks. |
| Sequences | Six ordered collections, their six landing pages, mosaic on `/sequences/`, topic art and fallback compositions | Load sequence membership and tile variants from existing data. Check ordering, links, missing art fallbacks and touch, keyboard and pointer behavior. |
| About and contact | Data-driven résumé, themed artwork, contact ticker, Cal.com booking link and modal | Keep the direct booking link functional without JS. Load the optional embed on intent. Provide a static phrase and reduced-motion behavior for the ticker. |
| Random Deviations and trivia | The collection uses `/random-deviations/`. Its standalone game contains roughly 9.3 MiB of HTML and embedded assets | Serve the game and its companion files only under `/random-deviations/trivia/`. Keep its license, origin, storage key `curiosity-club-v1`, export/import, reveal flow and scoring tests. Do not preload game bytes on other pages. |
| Discovery and publication | 63 HTML routes, excerpt-based Lunr search, blanket crawler exclusion, no feed or sitemap. The repo contains a historical tracked `_site/` and a separate theme example under `docs/` | Use a clean output directory and an asset allowlist. Preserve robots, HTML meta, referrer and CSP behavior on all new routes, including a future custom 404. Index only approved title, excerpt, tags and path locally. |
| Delivery | GitHub Actions runs Node and Ruby with the custom plugins. Only a main-branch deployment publishes | Both generators build into separate destinations. Keep production on Jekyll throughout foundation review. Later publish one verified artifact and retain a tested rollback commit. |

The baseline build is about 36 MiB on disk. Its homepage atlas is 733 KiB and the generated search store is 38 KiB. These are local artifact sizes. The first audit also identified a Liquid parameter named `size` resolving to the number of include arguments. Correcting the shared helper restores the fallback image URL on 25 articles. Inventory and policy are in the [route manifest](public-routes.txt), [article design rubric](../../ARTICLE_DESIGN_RUBRIC.md) and [publication policy](../publication-privacy.md).

## Framework choice

The comparison uses released software and public project documentation. Recheck stable versions, Node support and adapter compatibility at each upgrade. Community examples below establish what named teams use. They do not establish market share or predict 2027 adoption.

| Candidate | What it buys this site | Decision and cost |
| --- | --- | --- |
| **Astro + Svelte** | Static HTML by default, build-time collection schemas, Markdown/MDX and per-component hydration. A reading page can ship zero framework JS. | Use as the site owner. One routing system and one UI component runtime. The custom Liquid and math semantics need a deliberate bridge. [Collections](https://docs.astro.build/en/guides/content-collections/) · [MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) · [Hydration directives](https://docs.astro.build/en/reference/directives-reference/) |
| **SvelteKit + MDSveX** | Compiled reactive components, Markdown components and a static adapter. Attractive for persistent multi-view instruments with complex shared state. | Strong runner-up. An instrument that grows its own navigation can live under a dedicated prefix. Another router and hydration policy add little value to the essay shell. Pages requires fully prerenderable routes. [Static adapter](https://svelte.dev/docs/kit/adapter-static) · [MDSveX and Svelte releases](https://svelte.dev/blog/whats-new-in-svelte-december-2026) |
| **Quarto** | Jupyter/Python, R or Julia execution, bibliography and cross-references. Freeze expensive notebook output. OJS cells can update in the browser. | Preferred authoring path for a computational paper. Export reviewed figures, citation metadata and data, or build a self-contained notebook at its own route. A dependency or input-data change must invalidate frozen outputs explicitly. A server-backed Shiny document needs a separate host. [Execution](https://quarto.org/docs/projects/code-execution.html) · [Citations](https://quarto.org/docs/authoring/citations.html) · [Interactivity](https://quarto.org/docs/interactive/index.html) |
| **Observable Framework / Notebook Kit** | Reactive cells, Plot/D3 and build-time data loaders that can write JSON or Parquet. Notebook Kit is also available for static notebook publishing. | Use Plot directly in ordinary figures. Choose a standalone Observable build when linked data views dominate a dashboard. Self-host its compiled assets at a reserved path. Budget the actual datasets and browser memory. [Framework](https://observablehq.github.io/framework/) · [Data loaders](https://observablehq.github.io/framework/data-loaders) · [Notebook Kit](https://github.com/observablehq/notebook-kit) |
| **Hugo (Go), Zola (Rust)** | Single-binary static generators with templates and fast content builds. | Good alternatives for a predominantly static publication. Neither removes the need to design component hydration, math parity or browser graphics. Our baseline Jekyll build already takes seconds locally. Reserve Go and Rust for the workloads described below. [Hugo](https://gohugo.io/about/introduction/) · [Zola](https://www.getzola.org/) |
| **Next.js static export** | An option for a React-heavy team or an indispensable React-only tool. | The existing site has little React investment. Per-request server features need a different host, and introducing React for ordinary pages adds another component model. An isolated editor or visualization can still be embedded later. [Static export support](https://nextjs.org/docs/app/guides/static-exports) |

## What to borrow from working research sites

| Reference | Observable practice | Application here |
| --- | --- | --- |
| **The Pudding**, Society for News Design Best in Show | Its team publishes a Svelte starter, uses D3 and designs each story around its subject. | Keep the site navigation consistent and give each essay control over its figure layout. Use direct labels, responsive scales and one question per interaction. Introduce scroll-linked animation only when the order of reveals explains the data. [Team resources](https://pudding.cool/resources/) · [Starter](https://github.com/the-pudding/svelte-starter) · [Award jury](https://snd.org/snd-2026-awards-best-in-show/) |
| **Georgia Tech's CNN Explainer**, selected for SIGGRAPH | Its authors identify Svelte, D3 and TensorFlow.js. A reader can follow one input through a pretrained network and connect the overview to an individual operation. | Link selected examples across views. In a ranking essay, selecting an item should highlight its score contribution and rank. Load the model only after the reader opens the experiment. [Implementation](https://github.com/poloclub/cnn-explainer/blob/master/src/article/Article.svelte) · [Recognition](https://poloclub.github.io/polochau/) |
| **Distill** and **Google PAIR Explorables** | Explanations pair a concrete example with a manipulable visual. Distill's interpretability work lets readers inspect examples alongside the claim. | For a causal estimate, let readers change the counterfactual assumption while the observed series stays fixed. Include units, assumptions, a useful default and a printable explanation. This is the first foundation fixture. [Distill article](https://distill.pub/2018/building-blocks/) · [Interactive article design](https://distill.pub/2020/communicating-with-interactive-articles/) · [PAIR Explorables](https://pair.withgoogle.com/explorables/) |

## How the pieces fit

```mermaid
flowchart TD
  legacy["Markdown, YAML, Liquid and Ruby plugins"] --> bridge["Jekyll compatibility build"]
  bridge --> parity["Reference routes, article fragments and assets"]
  author["Markdown / MDX and curated YAML"] --> schema["Validate content, public paths and references"]
  notebook["Quarto notebooks or build-time data loaders"] --> snapshots["Versioned figures, references and datasets"]
  schema --> astro["Astro static build"]
  snapshots --> astro
  parity --> compare["Compare per-route output"]
  astro --> compare
  compare --> artifact["Assemble and verify one Pages directory"]
  artifact --> html["Browser reads HTML, MathML, SVG and CSS"]
  html --> island["Load Svelte figure on visibility or intent"]
  island --> worker["Optional Web Worker / WASM / GPU renderer"]
  island --> api["Optional external service for live or credentialed requests"]
```

**Content and paths.** Start by reading `_posts/`, `_sequences/`, `_pages/` and `_data/` in place. Give each document an immutable ID, source path, title, effective publication date, explicit public path, tags, categories, excerpt, references and ordered sequence memberships. Derive the default post path from the date-stripped filename, accept a front-matter permalink override, and detect duplicates. Normalize YAML scalars and arrays at the importer. Keep draft/future visibility aligned with Jekyll's build date. The URL owns navigation, including tag queries, heading hashes and Back/Forward. Pages serves directory indexes. Review the legacy `_redirects` separately and produce actual HTML alias pages where historical URLs need them. [GitHub Pages hosting model](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

**Rendering bridge.** While Ruby still owns a post, run its existing Kramdown and Liquid converters once. Export only the rendered article body plus metadata to a private intermediate directory. A representative fixture set must include inline/display TeX, currency, fenced code, a pipe in TeX, Mermaid, draw.io, footnotes, raw HTML, duplicate heading text and a permalink override. Start with archived HTML fragments as reference and port one construct at a time. New MDX essays may import explicitly reviewed local figures. Read plain Markdown as content. Execute notebook or component code only from trusted sources. Native Markdown takes over a legacy post when link targets, heading IDs, math annotations, visual output and excerpt parity pass.

**Build and ownership.** Keep the new project and its dependency lock under `_research/`, which Jekyll skips. Use separate `legacy/`, `candidate/` and `release/` build destinations outside the source tree. During mixed builds produce a route-owner table (path → renderer) and an asset map (path → content digest). Copy owned HTML and its declared dependencies into a fresh release directory. Fail on unowned routes, duplicate ownership, conflicting asset bytes, missing fragment targets or leaked fixtures. Use a dedicated prefix for Astro's hashed chunks and a prefix per notebook/dashboard. Feed only the verified release directory to the existing Pages upload step.

**Browser and graphics.** Use CSS custom properties for type, spacing, light/dark palettes, focus, chart strokes and motion. Keep the existing serif reading face, sans controls, code face and full-width article grid. Self-host licensed font subsets when introduced. Use intrinsic image dimensions, responsive WebP/AVIF variants and a single appropriately sized priority image. Render explanatory line charts as SVG with a viewBox, explicit units, line styles, labels, a caption and an accessible text or table equivalent. Adopt Plot for common statistical charts and modular D3 for bespoke scales/layout. Switch dense point clouds to Canvas or deck.gl after profiling zoom and brushing. Reserve Threlte/Three.js for genuinely spatial questions. Feature-detect GPU support and adapter creation, handle device loss and keep a 2D/static representation. Cap device-pixel ratio for expensive raster scenes and pause animation when hidden. [Observable Plot](https://observablehq.com/plot/) · [deck.gl](https://github.com/visgl/deck.gl) · [Threlte](https://threlte.xyz/) · [WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) · [W3C complex figures](https://www.w3.org/WAI/tutorials/images/complex/)

**Compute and data.** Use a small JS/TypeScript function for inexpensive controls. For repeated numerical work, pass typed arrays to a module worker, cancel stale requests and return results keyed by request ID. Consider Rust + wasm-bindgen only when a trace identifies a CPU bottleneck and an identical numerical fixture verifies the JS fallback. Load Pyodide on explicit “Run Python” for an essay that really needs reader execution, in a disposable worker with time/memory limits appropriate to the example. Large aggregate dashboards can query partitioned Parquet with DuckDB-Wasm after interaction. Begin with filtered datasets and measured transfer sizes. Go is an option for scheduled ingestion or a separately hosted streaming service when the freshness target requires one. Publish schema version, units, source, license, generated-at and data-as-of with every dataset. [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API) · [Rust bindings](https://rustwasm.github.io/docs/wasm-bindgen/) · [Pyodide workers](https://pyodide.org/en/stable/usage/webworker.html) · [DuckDB-Wasm](https://duckdb.org/docs/stable/clients/wasm/overview)

## Widget and service contracts

Each widget declares a stable kind, a versioned input schema, its local loader, an activation rule, a static fallback, any external origin and its transfer budget. Keep a build-time allowlist of local imports. Version input adapters independently and test a previous-version fixture when upgrading. Theme through CSS variables. Own and dispose of observers, subscriptions, workers and graphics contexts when the widget leaves the page.

| Feature | Initial implementation | Failure and privacy behavior |
| --- | --- | --- |
| Comments | Opt-in giscus widget on selected essays. Map each discussion to a stable term derived from the post ID. Configure the public repo/category IDs, install the app and agree on moderation before enabling. | “Load discussion” initiates the third-party request. Provide a direct discussion link where one exists. Keep reading and keyboard focus intact if unavailable. [giscus](https://giscus.app/) |
| Tickers | Site updates come from approved timestamped records. Link every entry to its source, show update time, support pause and present a readable static list. | Honor reduced motion, avoid announcing every tick, and retain the last successful snapshot on refresh failure. |
| Dashboards | Start with a scheduled public-data build, validation and atomic snapshot publication. Render a summary and a table before loading filters, charts or SQL. Partition larger datasets by the filter users select first. | Display “as of”, source and stale/error status. For true live data, a separately hosted read-only endpoint can stream SSE with reconnection and polling fallback. Stop subscriptions in hidden tabs. Pages hosts the shell. [Server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) |
| AI reader tools | Begin with local excerpt search and links to passages. For an explicitly enabled model demo, try ONNX Runtime Web in a worker, with an ordinary example result and a declared download size. For hosted inference, the browser calls a scoped backend. | Keep provider keys at the service, limit request size/rate/cost, apply timeouts, permit cancellation and identify model/version and sources on generated answers. Send only user-selected public material after explicit action. Keep full-text indexes and crawler feeds out of public artifacts. [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/) |
| AI tool providers | A future backend may act as an MCP client for approved read-only tools such as a benchmark lookup. Adapt the result to the same typed data contract used by the dashboard. | Explicit tool allowlist, scoped credentials, validated inputs/results, bounded execution and an off switch. A provider outage leaves the cached or static result available. [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture) |

## Pull request sequence

Each row can be reviewed and reverted independently, subject to the listed dependency. The first two changes establish the reference site and an independent preview. Page-specific work starts after the publishing contracts are ready.

| PR | Depends on | Deliverable and acceptance evidence |
| --- | --- | --- |
| 1 · Baseline | Current main | Record the built route manifest, fix shared artwork URL resolution and run the audit against CI's actual destination. Jekyll, all paths, privacy, math, internal links, feed tags and trivia policy tests pass locally. |
| 2 · Framework preview | 1 | Isolated locked Astro/Svelte build and read-only CI check. One plain reading fixture and one original interactive SVG fixture demonstrate HTML-only reading, hydration, responsive layout, keyboard control and reduced motion. Verify preview files cannot enter the Pages artifact. |
| 3 · Content adapters | 2 | Read existing sources through typed schemas. Export legacy article bodies/assets; create route, anchor and reference inventories. Compare every current route. Reject duplicate paths, unknown sequence members, leaked Liquid and missing math assets. |
| 4 · UI and figure primitives | 2–3 | Ship shared theme, navigation, typography, reader grid, captioned figure, code/copy, equation, input and table components in fixture galleries. Record mobile/desktop, light/dark, no-JS and keyboard baselines plus bundle sizes. |
| 5 · Dual build and rehearsal | 3–4 | Assemble both artifacts using ownership maps. Zero migrated production routes initially. Test unknown URLs, real aliases, local assets, privacy policy, abort and clean rollback with a local static server. |
| 6 · Essay pilot | 5 | Move one math/diagram-heavy causal essay and one mostly-prose essay. Preserve fragments, math/MathML, banners, copy, speech, sequence links and excerpt search. Compare screenshots and timing. |
| 7 · Essay collection and sequences | 6 | Migrate remaining articles in batches, then mosaic, individual sequence pages and categories. Run existing article/sequence suites and old-to-new fragment checks after each batch. |
| 8 · Home, search and profile | 7 | Migrate home, feed/search, About and Contact in reviewable slices. Verify tag URLs, keyboard search, theme persistence, résumé assets, booking fallback and ticker. Move the deviations landing and copy the standalone game with the same origin/path. Test a saved game and backup round-trip. |
| 9 · Notebook and data pilots | 4–6 | Publish one reproducible notebook with references and one snapshot dashboard. Record seed, input version, environment, schema, refresh schedule and a stale/offline screenshot. Add browser compute only where measurements justify it. |
| 10 · Service integrations | 9 | Introduce comments, live feeds and AI as independently disabled features. Demonstrate moderation, stale data, offline, timeout, cancellation and spending limits with fixtures before enabling any external service. |
| 11 · Cutover | 7–9; 10 optional | Compare full artifacts, exercise rollback, review on an actual phone and approve one workflow change that deploys the candidate from main. Verify representative live URLs and direct assets. Retain the tagged Jekyll source, lockfiles and rebuild procedure through the first subsequent release. |

## Verification and operations

**Local baseline.** Use Node 24, the repository's locked Bundler dependencies and an empty destination. Run from the repository root. Review any intentional URL retirement as a separate manifest diff. `--list` prints paths for comparison.

```sh
npm ci --ignore-scripts
bundle install
legacy_dir="$(mktemp -d)"
JEKYLL_ENV=production bundle exec jekyll build --destination "$legacy_dir"
bundle exec ruby script/site_audit.rb . "$legacy_dir"
python3 script/test-migration-routes.py "$legacy_dir"
python3 script/test-article-math.py "$legacy_dir"
python3 script/test-publish-privacy.py "$legacy_dir"
node script/test-trivia-balance.cjs
node script/test-trivia-scoring.cjs
```

**Performance targets.** For an ordinary essay choose zero hydration for prose and ≤35 KiB gzip of initial first-party JS when reading controls are included. Target ≤60 KiB gzip of JS for the first small figure. Count HTML, CSS, chart data, fonts and WASM separately and report deferred downloads. A model or SQL engine needs an explicit per-widget budget. Record five cold mobile runs under a fixed device/network profile and one warm run on the same revision. Track mobile p75 LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 if privacy-compatible field data becomes available. Local input traces and lab measurements have their own labels. Measure point counts, pan/zoom frame times, peak memory and redraw cost before selecting a GPU renderer. [Core Web Vitals](https://web.dev/articles/vitals)

**Interaction and accessibility.** Run the existing route-specific tests against an HTTP-served build. Check widths of 320, 390, 768 and 1440 px, both themes, 200% zoom, keyboard, touch, print, reduced motion, reader focus, and a browser without JS or GPU. Include a screen-reader pass on a chart and an equation. Test direct hash navigation after fonts load, long axis labels, clipboard failure and horizontal scrolling confined to code or figures. Screenshot diffs need human review where a design change is intentional.

**Release and upgrades.** Keep PR checks read-only. Use clean installs, exact direct dependencies, a lockfile per toolchain and a supported Node LTS. Group framework/integration upgrades together. Rebuild representative fixtures and compare output sizes, browser traces and public paths before accepting a new major. Keep dynamic services independently deployable with versioned endpoints. A failed upstream refresh retains the last valid snapshot. A bad site release is recoverable by redeploying the previous approved commit through the Pages workflow. Rehearse that rebuild and check homepage, article, math sprite, sequence, contact and saved trivia state before cutover.


## Implementation record

The foundations shipped through PRs [#100](https://github.com/sid-verma/sid-verma.github.io/pull/100) and [#101](https://github.com/sid-verma/sid-verma.github.io/pull/101). The validated content bridge shipped in [#102](https://github.com/sid-verma/sid-verma.github.io/pull/102). Native Astro templates, MDX/Svelte authoring and full-site comparisons shipped in [#103](https://github.com/sid-verma/sid-verma.github.io/pull/103).

Astro renders every existing publication page and 51 historical HTML aliases. The standalone game is copied byte-for-byte. The published article bodies and their 639 equations retain the locked Ruby converter, existing vector assets and shared Sass. New MDX notebook math uses build-time KaTeX and matching local styles. The causal notebook supplies an original interactive research example at `/lab/causal/`.

The deployment cutover selects the Astro artifact after type, article, route, policy and browser checks. The workflow supports a manual Jekyll renderer for rollback, with source reference tag `pre-astro-cutover-20261229`. Build and authoring commands are documented in `BUILD_AND_AUDIT.md` and `_research/README.md`.

The optional notebook/data-service and external-integration stages apply when a specific dataset, provider or model is selected. Quarto execution, large-data SQL, Rust/WASM acceleration, Go services, hosted AI, live feeds and giscus each retain the activation criteria described above.
