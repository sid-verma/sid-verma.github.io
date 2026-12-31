# Random Deviations liquid wallpaper

Replace the engraved corner illustration and its SVG animation with an original, slowly moving sepia liquid/particle surface based on the reviewed mockup. The visual reference was the general flowing-fold/particle style of the supplied Shutterstock preview; its video, frames, watermark and audio are not included. The renderer has no external media or library dependencies.

The shader is scoped to `DeviationsStage`, used by Random Deviations and its Trivia guide. Its warm parchment/bronze colors follow the current light/dark theme. Motion advances at 0.28 shader seconds per elapsed second, retaining the reviewed slow speed. The grid, destinations and blank Pixels page remain intact. No pause checkbox or preview controls are added to the website.

Desktop rendering is capped at 30 frames per second and about 1.4 million pixels; compact displays use 20 frames per second and a 650,000-pixel budget. Rendering stops while the page is hidden or the canvas is offscreen. Reduced motion uses a static CSS gradient without allocating a graphics context. The same gradient remains available without JavaScript, when WebGL is unavailable or after a lost context; a restored context rebuilds the surface. Observers, event listeners and graphics resources are released when leaving the page.

## Addendum — header and footer palette

The owner's browser comment requested: “Change the color of header from pure white to something lighter beige that matches the overall gruvbox color palette, and do the same for the footer.”

The shared header and footer now use `--site-chrome-background`: `#f9f5d7` (pale Gruvbox beige) in light mode and the existing `#3c3836` in dark mode. This applies consistently across the site, including essays and Pixels. Other white card surfaces retain their existing colors. The footer's existing high-priority background override now uses this token too, and its text uses the theme's secondary text color. Copyright remains “© 2027 Siddharth Verma.”

## Validation

The latest main-branch article revision changed two Mermaid fingerprints and introduced equations without pre-existing vector glyphs. Refresh the two manifest keys and let Jekyll use the already-authored editorial SVG directly when available. Normalize its 69 single-dollar inline math delimiters to the site's supported double-dollar syntax and regenerate its equation sprite/metrics. This preserves the revised article's prose, formulas and existing illustrations while restoring figure coverage, native equation rendering and mobile layout. These compatibility repairs are separate from the wallpaper renderer.

Browser coverage checks that rendered pixels change over time at the slower time rate, foreground geometry remains fixed, theme changes reach the shader and both shared surfaces, the mobile pixel budget is respected, reduced motion avoids context allocation, missing WebGL falls back cleanly, and the old wallpaper is not requested. Existing article, navigation, sharing, no-JavaScript and route checks remain part of the full suite.
