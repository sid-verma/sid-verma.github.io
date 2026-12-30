# Editorial article template

## Reference inspection

The requested [Claude Conjectures example](https://conjectures.claude.com/genome-gazing/39) was inspected in Chrome at 1512 × 827. Its important distinctions are hierarchy and composition, rather than a particular web framework.

| Element | Measured reference | Previous sidv.log article at the same width | Implemented treatment |
| --- | --- | --- | --- |
| Reading column | 716px, starting at x=398 | 1134px, starting at x=302 | 716px maximum, centered at x=398 |
| Prose | Anthropic serif, 18px/27px | Georgia, 19.8px/33.264px | Existing Libertinus Serif, 18px/27.9px |
| Title | Serif, 40px/48px, light weight | Serif, 56.7px/60.669px | Serif, 40px/48px; 30px minimum on mobile |
| Side text | Contents 14px/21px; utilities 12px | Left contents only | Existing reading rail, 13px; separate 12–14px utility scale |
| Captions | Serif, 14px/21px | Short sans captions or embedded viewer text | Numbered serif captions, 14px/21px |
| Figures | Composed vector illustrations; labeled panels and muted semantic colors | Generic Mermaid layouts and remote draw.io viewers | 32 original local SVG illustrations |
| Figure inspection | Modal figure plus adjacent caption and navigation | SVG link or remote viewer | Modal, fit, 100–400% zoom, pan, previous/next, SVG link |
| End sections | Native disclosures with plus/minus affordances and counts | Bibliographies inline | Native disclosures; existing bibliography content retained |
| Utilities | Separately ruled citation, sharing and versions | Publication information in the footer | Cite, Share and Published on; real source publication date |

The reference uses a warm paper background, understated borders, restrained color and generous separation between functional groups. Its main figure combines a conceptual illustration with quantitative panels; dashed marks distinguish proposed relationships. Its citation sheet offers plain text and BibTeX. These observations inform the implementation. No reference-site code, proprietary fonts, illustrations or article text are included in this repository.

## Layout and behavior

The top artwork keeps its existing source, crop and full-width placement. The left contents rail retains its labels, current-section marker, scrolling, fragment links and compact mobile control. At widths of 1100px and above, the main column sits between that rail and a sticky utility panel. Side columns have 180px minimum widths and flexible outer space. Prose, equations, rules, code and figures share the central measure. Below that breakpoint, utilities follow the article. On phones, their sections stack.

The utility panel has separately ruled **Cite**, **Share** and **Published on** sections. Citations use the actual author, essay title, source date and canonical URL. They do not invent a DOI or version. Plain text and BibTeX can be copied; BibTeX can also be downloaded. Clipboard refusal exposes selectable text. Without JavaScript, a native details element provides both formats. LinkedIn, X and Bluesky use ordinary intent links and make no requests until the reader follows them. A copy-link control works locally. Citation metadata is included in the document head.

The figure viewer keeps captions beside the artwork on desktop and below it on mobile. Fit calculates the image size from both available dimensions. Zoom changes the rendered vector dimensions, rather than enlarging a raster screenshot. Readers can scroll or drag a magnified canvas, use +/−/0 keys, move among figures, and close with Escape. Native dialog behavior contains focus; closing returns focus to the activating link. The underlying SVG link remains useful without JavaScript.

## Original illustration system

`script/render-editorial-figures.py` authors the compositions in `assets/diagrams/editorial/` and their captions/source mappings in `_data/article_figures.json`. It uses Python's standard library. There is no browser rendering dependency and no added graphics runtime on article pages.

The 27 Mermaid sketches and five draw.io figures have been reinterpreted using actual explanatory geometry: sigmoid and generalization curves, VC labelings, sparse rating matrices, retrieval funnels, ranked lists, neural encoders, tree growth, timelines, randomization groups and an observe–think–act cycle. Related concepts share visual primitives and a blue, clay, ochre and sage palette. Panels use letter labels; figure captions explain what to notice. Synthetic data, schematic curves and toy examples are explicitly identified. The switchback drawing uses a sequential schedule with separate burn-in windows, resolving the old sketch's overlapping `after a1` assignments.

The existing source sketches remain editable references. If one changes, update the corresponding composition and regenerate the SVG and manifest. New sketches require a dedicated composition; CI rejects incomplete mappings and outdated generated artwork.

```sh
python3 script/render-editorial-figures.py
python3 script/render-editorial-figures.py --check
npm run build
npm run check
npm run test:site
```

## Per-essay end sections

Forty essays already contain a bibliography or further-reading list. The presentation adapter moves those actual nodes into a collapsed References & further reading section. Original section and subsection IDs survive. Following a contents link or loading an old fragment opens the necessary disclosures, and hidden headings do not take over the active contents marker.

Ten essays do not currently have bibliographies. Empty reference or evidence panels are omitted until authored. The same rule applies to questions. There are no invented references, evidence claims or empty public placeholders. Deep Research Agents includes two initial editorial discussion questions as an example.

Add reviewed material per essay in `_data/article_supplements.yml`:

```yaml
your-existing-post-slug:
  evidence:
    - title: A specific claim and the source that supports it
      body: |
        Explain the result, its limits, and link the actual source.
  questions:
    - title: A concrete question for further exploration?
      body: |
        Explain why the question matters and what would help answer it.
  references:
    - title: Author, work and publication year
      body: |
        Link the primary source and describe its relevance.
```

Only add fields that have material. Bodies use the existing Markdown converter. Unknown essay slugs fail the build. Added references merge with an existing bibliography when present. Questions and evidence entries have their own nested disclosures and stable fragment IDs. Authoring these additions is separate from changing the article's source prose.

## Validation

The release checks original prose/code/table blocks and all 639 equation annotations, original public routes and heading IDs, local asset links and the publication policy. Browser checks cover every essay, all 32 illustration replacements and their text bounds, citation formats/copy failure/download, zoom/fit/navigation/focus, fragment-driven disclosure opening, JavaScript-disabled use, narrow viewports and the existing JavaScript size budget. The standalone trivia game and other page layouts retain their existing behavior.
