# Research framework preview

This foundation implements the Astro and Svelte proposal from the [migration blueprint](../docs/migration/architecture.md). It has a plain reading page at `/` and a synthetic causal-inference experiment at `/fixtures/causal/`.

The content adapter reads the existing source with the locked Ruby renderers and exports validated article bodies, metadata, heading fragments and route references to the ignored `.generated/` directory. Run `npm run prepare:content` followed by `npm run check:content` to verify all 51 articles and their 639 equations before changing page templates.

Use a standard Node.js 24 installation with npm. Direct dependencies are pinned in this directory's lockfile.

```sh
cd _research
npm ci
npm run build
npx playwright install chromium
npm test
npm run preview -- --host 127.0.0.1
```

Open the URL printed by Astro. If a background preview is running, use `npm run preview -- stop` before restarting it. The tests run their own foreground server on port 4329. Set `CHROME_PATH` to an installed Chrome executable to use it in local tests.

The reading page contains HTML and CSS. The figure renders its initial SVG, estimate and data table on the server and loads Svelte when it enters the viewport. The slider updates an assumed trend, while observed values stay fixed. Controls activate after hydration. With JavaScript disabled, the default chart and disclosure table remain readable.

The preview uses system fonts and local assets. Its five browser checks cover script-free reading, disabled-JavaScript output, synchronized keyboard interaction, light/dark layouts from 320 to 1440 px, same-origin requests and a 60 KiB gzip ceiling for all generated figure JS.

`research-preview.yml` runs a separate build and browser check with read-only repository permissions. Jekyll skips the underscored source directory. The publication check rejects preview source, preview chunks and fixture routes in the production artifact. Generated output, dependencies and browser reports are ignored by Git.

During local verification in Codex, the application-bundled Node runtime rejected native build bindings. The standard Node binary under the Codex runtime cache worked. `ASTRO_TELEMETRY_DISABLED=1` also avoids writing Astro's telemetry preferences outside the workspace. These are local environment choices.
