# Random Deviations tiles

The existing fifteen-cell grid now contains Trivia, Pixels and Are.na, followed by twelve empty cells. Tiles are rendered from `_data/deviations.yml`. Internal links retain normal navigation; HTTPS links open in a new tab with `noopener noreferrer` and an accessible label identifying that behavior. The existing hover, focus, dark theme and responsive layout apply to all three tiles.

Pixels links to `/pixels/`. At the owner's request, its content area is empty; only the shared site header and footer remain. The Astro route and retained Jekyll page both provide that URL. No photographs, introduction or placeholder message have been added.

Are.na links to the owner's verified signed-in profile, `https://www.are.na/siddharth-verma`, which the owner also supplied explicitly. Its icon is the unchanged vector mark extracted from the official Are.na homepage's header (`https://www.are.na/`), saved as `assets/images/deviations/arena-logo.svg`. It uses the header mark instead of the theme-switching favicon so the same original shape remains visible on the page's sepia tile and inverted hover treatment. It is served locally; readers do not contact Are.na until they follow the link.

The original Jekyll Trivia icon and game URL remain in the data for the retained renderer. Optional `art` and `landing_url` fields select the current engraved image and guide in Astro. New entries need only their destination, image and provenance. External destinations are restricted to HTTPS by content validation.

## Background movement

The bottom-left globe has a vector surface aligned with the original engraving. Twelve meridians sweep across its visible hemisphere around fixed poles on a tilted axis, completing a rotation every 144 seconds. This replaces the previous flat-image rocking. The three feathered wave bands drift independently on 47-, 61- and 73-second cycles, with different directions and phase offsets. They reuse the existing local wallpaper; no animation library or client JavaScript is loaded.

The pause checkbox has been removed. The shared background automatically stays static for reduced-motion preferences and at mobile widths. Browser regression coverage advances the animations deterministically, checks that the globe's poles remain fixed while its meridians move, verifies the independent wave speeds and unchanged foreground geometry, and checks the static fallbacks.

## Pixels artwork

`assets/images/deviations/pixels-camera.webp` is a transparent 1536 × 1024 camera illustration generated with the built-in image tool and encoded as WebP without changing its dimensions or alpha channel. The existing Trivia engraving was a style reference only. The original generated PNG remains under the generator's normal output directory.

Final generation prompt:

> Use case: stylized-concept. Asset type: a single transparent cutout icon for the 'Pixels' photography tile in an existing sepia curiosity grid. Input image is STYLE REFERENCE ONLY: match its warm brown antique engraved line work and tactile print quality, not its objects or composition. Primary request: an abstract, recognizable camera icon—front-facing camera body simplified into clean interlocking geometric planes and a large circular lens whose shutter/aperture reads clearly at small size. Refined copperplate engraving with selective crosshatching; warm dark umber ink and restrained aged-gold highlights. Center one camera with generous transparent margins, balanced wide 3:2 composition. Bold silhouette and readable lens, restrained detail. No cards, bells, coins, scenery, background paper, typography, brand marks, logos, letters, borders, watermark or drop shadow. Genuine transparent background. Generate a new camera asset; do not edit or reproduce the reference trivia icon.
