# Article sharing and preview audit

The sidebar's LinkedIn link correctly uses `https://www.linkedin.com/sharing/share-offsite/?url=…` with the encoded canonical article URL. The sharing endpoint opens LinkedIn's composer; LinkedIn retrieves the URL itself to create a link card. Browser JavaScript, a visual screenshot of the article, and extra title/image query parameters do not supply that preview.

The audit found two missing pieces: no `og:image` metadata, and a blanket robots exclusion that also denied LinkedIn's preview crawler. Articles now include server-rendered Open Graph image URLs, MIME type, dimensions, alt text, title, normalized description, publication date and canonical URL. Matching Twitter card metadata is present, but the crawler exception is intentionally limited to LinkedIn; other platforms' fetches remain subject to the existing blanket exclusion.

`_research/scripts/share-cards.mjs` renders a 1200 × 630 PNG per essay at build time. The card uses the existing sequence illustration, warm paper background, a bounded serif title, topic, author, publication month and reading time. Satori embeds vector glyphs from fonts bundled by the existing KaTeX dependency; Sharp rasterizes the result. Both are pinned build-only dependencies, so rendering does not depend on installed OS fonts or add browser JavaScript. The build fails if a title cannot fit its safe area or the image exceeds 5 MB. The image's content hash changes its URL when the card changes. Source images, titles, authors and dates come from the same content snapshot as the article. No third-party widget, script, account or API key is loaded on a reader's page.

The Share section includes a keyboard-accessible, JavaScript-independent **Preview link card** disclosure and a full-size image link. This is a local preview of the supplied image and metadata, not a live LinkedIn embed. LinkedIn controls its final layout and caching.

For a more useful description than an opening quotation, add `description: "A concise, factual summary…"` to a post's YAML front matter. It defaults to the existing excerpt. Metadata collapses whitespace and truncates at a word boundary within 200 characters. This does not alter the article body or the search excerpt.

The precise LinkedInBot exception and retained restrictions are documented in [publication policy](../publication-privacy.md) and checked in CI. To re-scrape an older URL after deployment, use [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). Refreshes apply to future shares; LinkedIn says previews on existing published posts do not change.

## Resolution verification

Checking the source file dimensions is insufficient. A production audit found LinkedIn displaying a 160 × 84 derivative at 520 × 270 even though the source PNG was 1200 × 630; the Claude Conjectures reference used a 1200-pixel derivative in the same Inspector. Inspect the actual preview image's `naturalWidth` and rendered width after a fresh scrape, and check sharpness visually. A thumbnail stretched beyond its intrinsic size fails this check. A thumbnail merely appearing in the composer is not proof of a sharp large preview.

The export uses an opaque indexed PNG with a 256-color palette, high-quality quantization and dithering, retaining 1200 × 630 pixels while reducing transfer size. The initial encoding comparison reduced the Deep Research Agents source from 641,976 to 145,983 bytes locally. Articles request `max-image-preview:large` while retaining `noindex`, `nofollow`, `noai`, `noimageai` and the existing crawler exclusion; Googlebot and Bingbot separately retain `noimageindex`. New image content produces a new URL rather than overwriting LinkedIn's previously cached image.

References: [LinkedIn sharing requirements](https://www.linkedin.com/help/linkedin/answer/a521928), [LinkedIn preview caching](https://www.linkedin.com/help/linkedin/answer/a6269011).

The smaller PNG and large-preview hint alone still produced a 160-pixel LinkedIn derivative on a fresh scrape. The subsequent policy correction removes generic `noimageindex` on pages with a generated share image and retains it specifically for Googlebot and Bingbot. All generic no-indexing/no-AI restrictions and the robots.txt crawler exclusions remain. Verify this change against LinkedIn itself before declaring the resolution problem resolved.

Citation authors, publication bylines, author metadata and share-card attribution derive from the site name and author name in `_config.yml`. Both use **Siddharth Verma**. The browser suite verifies the complete author name in plain-text citations, BibTeX and citation metadata for every essay.
