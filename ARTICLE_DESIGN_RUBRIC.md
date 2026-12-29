# Article design rubric

The Deep Research Agents article is the reference page. In a 1,440px desktop viewport its old prose ran 1,179px wide at 18.7px with a 28.5px line height. Justification and hyphenation amplified the wide measure. The first diagram appeared as Mermaid source, and the Python block used an overlay copy control instead of a distinct header.

[Liveblocks](https://liveblocks.io/blog/how-crdts-and-sync-engines-keep-realtime-lists-ordered-with-fractional-indexing#regular-array-indexing) separates a 672px prose stream from demos and examples. Body text is 18px with about 29px leading, major headings have 48px above and 24px below, and captions and code use a 14px scale. Frames separate demos from prose, while captions explain what to notice or try.

[Sam Selikoff](https://samselikoff.com/blog/some-Javascript-constructor-patterns) puts explanations directly before or after the relevant code and alternates long examples with small snippets. Dedicated syntax colors distinguish code from prose. The full styled shell did not load in the inspection browser, so this comparison uses the content sequence and code treatment.

[Codrops](https://tympanus.net/codrops/2026/12/28/ffmpeg-history/) uses a headline and deck to establish hierarchy, then places captioned images at points where they support the story. Captions give context and credits. The browser received a challenge page, so this comparison uses the indexed article structure.

| Element | Design rule | Review check |
| --- | --- | --- |
| Reading measure | Use a full-width banner and a desktop grid with 20% for contents, 75% for the article and 5% right margin. Align prose, rules, and code in the article column. Keep at least 18px of mobile gutter. | At 320px, 390px, 768px and desktop, code and paragraph edges line up, the banner spans the viewport, and the document never scrolls horizontally. |
| Prose | Use the site's serif at 18–20px, 1.68 line height, left aligned with a natural right edge. Set lists on the same rhythm. | Scan the opening paragraph, a long paragraph, and a list in both themes. Words and list markers stay easy to follow. |
| Headings and dividers | Give the title a balanced serif setting and use a clear sans hierarchy below it. Leave 40–61px before major sections and about 16–22px after headings. Use a hairline where the author marked a section break. | A heading feels attached to the text it introduces. A rule and its heading read as one break. |
| Inline code and links | Make identifiers distinct at reading size. Keep the site's underline-free treatment and give inline links weight, color, and visible keyboard focus. | Inline tokens wrap within narrow prose. Links remain discernible in text, on hover, and from the keyboard. |
| Code examples | Use a warm, [Gruvbox-inspired](https://github.com/morhetz/gruvbox) panel matched to each site theme, one border, a dedicated language and copy row, and roughly 14px monospace on 1.6 line height. Preserve indentation. | Wide lines scroll within the panel. Copy remains reachable and returns only source. |
| Figures and captions | Use a consistent frame and a separate muted caption at 13–14px. Write captions that explain the takeaway or credit the source. | A diagram is readable on a narrow phone and enlarges or pans locally when necessary. Captions remain legible in both themes. |
| Reading navigation | Show the current section in a quiet contents list on wide screens and a compact control elsewhere. Use native page scrolling, honor reduced motion, and keep anchors clear of the header. | Test ordinary scrolling, section jumps, direct fragments, Back and Forward, keyboard dismissal, and a long contents list. |

Mermaid fences remain the editable source. Use an `accTitle` and a one-line `accDescr` to supply a useful figure label and caption. After editing a diagram, run `node script/render-article-diagrams.cjs` with Mermaid CLI 11.12.0 on PATH and commit the generated SVG. The SVGs reserve their space on load and work without browser scripting. The optional source disclosure preserves the editable text on the page.
