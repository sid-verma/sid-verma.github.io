#!/usr/bin/env python3
"""Author the site's original vector explanations without a browser renderer.

Every drawing has a dedicated composition. Geometry is deterministic, labels are
real SVG text, and the manifest maps an existing source diagram to its artwork.
Run from the repository root; no third-party illustration assets are used.
"""
import hashlib
import html
import json
import math
import pathlib
import re
import sys
import textwrap

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/diagrams/editorial'
PAPER, INK, MUTED, LINE = '#faf9f5', '#292e2c', '#6c716d', '#d9d8ce'
BLUE, CORAL, GOLD, GREEN = '#577c91', '#bf775d', '#c1a153', '#738b72'
PALE = ['#e5edf0', '#f2e5dd', '#f1ecd9', '#e8ede3']
CHECK = '--check' in sys.argv


class Drawing:
    def __init__(self, title, subtitle='', height=470):
        self.height = height
        self.parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 {height}" role="img" aria-labelledby="title desc">',
                      f'<title id="title">{html.escape(title)}</title><desc id="desc">{html.escape(subtitle)}</desc>',
                      '<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 9 5 1 9" fill="none" stroke="#6c716d" stroke-width="1.5"/></marker></defs>',
                      '<style>text{font-family:Arial,Helvetica,sans-serif;font-variant-numeric:tabular-nums}path,line,polyline,circle,rect,ellipse{vector-effect:non-scaling-stroke}text{fill:#292e2c}</style>',
                      f'<rect width="900" height="{height}" fill="{PAPER}"/>']
        self.text(28, 34, title, 23, weight=600)
        if subtitle:
            self.text(28, 61, subtitle, 14, color=MUTED)

    def add(self, item):
        self.parts.append(item)

    def text(self, x, y, value, size=17, color=INK, anchor='start', weight=400, wrap=0):
        lines = textwrap.wrap(str(value), wrap) if wrap else str(value).split('\n')
        spans = ''.join(f'<tspan x="{x}" dy="{0 if i == 0 else size * 1.35}">{html.escape(line)}</tspan>' for i, line in enumerate(lines))
        self.add(f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}" style="fill:{color}">{spans}</text>')

    def rect(self, x, y, w, h, fill='none', stroke=LINE, radius=0, dash=False):
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="1"' + (' stroke-dasharray="5 4"' if dash else '') + '/>')

    def line(self, x1, y1, x2, y2, color=LINE, width=1, arrow=False, dash=False):
        self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{width}"' + (' marker-end="url(#arrow)"' if arrow else '') + (' stroke-dasharray="5 4"' if dash else '') + '/>')

    def path(self, d, color=BLUE, width=2, fill='none', dash=False, arrow=False):
        self.add(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"' + (' stroke-dasharray="5 4"' if dash else '') + (' marker-end="url(#arrow)"' if arrow else '') + '/>')

    def circle(self, x, y, r=5, fill=BLUE, stroke='none'):
        self.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}" stroke="{stroke}"/>')

    def panel(self, x, y, letter, title):
        self.text(x, y, letter, 21, weight=700)
        self.text(x + 27, y, title, 18, weight=600)

    def note(self, value):
        self.line(28, self.height - 40, 872, self.height - 40)
        self.text(28, self.height - 18, value, 13, color=MUTED)

    def doc(self, x, y, color=BLUE, w=58, h=72, label=''):
        self.rect(x + 6, y - 5, w, h, PAPER, LINE)
        self.rect(x, y, w, h, PAPER, color)
        for j in range(4):
            self.line(x + 10, y + 18 + j * 10, x + w - (12 if j < 3 else 25), y + 18 + j * 10, color)
        if label:
            self.text(x + w / 2, y + h + 23, label, 15, anchor='middle')

    def database(self, x, y, w=94, h=86, color=BLUE):
        self.rect(x, y + 12, w, h - 24, PALE[0], color)
        self.add(f'<ellipse cx="{x + w/2}" cy="{y+12}" rx="{w/2}" ry="12" fill="{PALE[0]}" stroke="{color}"/>')
        self.path(f'M{x} {y+h-12} a{w/2} 12 0 0 0 {w} 0', color, 1)
        self.path(f'M{x} {y+40} a{w/2} 12 0 0 0 {w} 0', color, 1)

    def network(self, x, y, color=BLUE, width=130, height=100):
        layers = [3, 4, 3]
        for k in range(2):
            for i in range(layers[k]):
                for j in range(layers[k + 1]):
                    self.line(x + k * width/2, y + (i+.5)*height/layers[k], x + (k+1)*width/2, y + (j+.5)*height/layers[k+1], LINE)
        for k, count in enumerate(layers):
            for i in range(count):
                self.circle(x + k*width/2, y + (i+.5)*height/count, 7, PAPER, color)

    def tree(self, x, y, color=GREEN, step=1, asymmetric=False):
        self.line(x, y, x-42, y+45, color, 1.4)
        self.line(x, y, x+42, y+45, color, 1.4)
        self.circle(x, y, 7, color)
        for dx in [-42, 42]:
            self.circle(x+dx, y+45, 7, color if step > 1 else PAPER, color)
            if step > 1 and (not asymmetric or dx == 42):
                for off in [-21, 21]:
                    self.line(x+dx, y+45, x+dx+off, y+90, color, 1.4)
                    self.circle(x+dx+off, y+90, 6, PAPER, color)
        if asymmetric and step > 2:
            self.line(x+63, y+90, x+42, y+135, color, 1.4)
            self.line(x+63, y+90, x+84, y+135, color, 1.4)
            self.circle(x+42, y+135, 6, color)
            self.circle(x+84, y+135, 6, color)

    def matrix(self, x, y, rows=4, columns=4, cell=23, color=BLUE, missing=False):
        for r in range(rows):
            for c in range(columns):
                opacity = [.18, .4, .72, 1][(r*3+c*2) % 4]
                self.add(f'<rect x="{x+c*cell}" y="{y+r*cell}" width="{cell-3}" height="{cell-3}" fill="{color}" opacity="{opacity}"/>')
                if missing and (r+c)%3 == 0:
                    self.text(x+c*cell+(cell-3)/2, y+r*cell+cell*.65, '?', 16, anchor='middle')

    def save(self, name):
        path = OUT / f'{name}.svg'
        source = '\n'.join(self.parts + ['</svg>'])
        if CHECK:
            assert path.exists() and path.read_text() == source, f'Regenerate {path.relative_to(ROOT)}'
        else:
            path.write_text(source)
        return f'/assets/diagrams/editorial/{name}.svg'


def rag(title='Retrieval connects an answer to its evidence'):
    d = Drawing(title, 'Index documents, retrieve relevant passages, then condition generation on the retrieved context.', 490)
    d.panel(28, 103, 'a', 'Build the evidence index')
    d.doc(62, 142, label='Document chunks')
    d.line(150, 178, 235, 178, arrow=True)
    d.matrix(262, 143, 3, 4, 21)
    d.text(304, 241, 'Embeddings', 16, anchor='middle')
    d.line(362, 178, 440, 178, arrow=True)
    d.database(466, 138)
    d.text(513, 241, 'Vector database', 16, anchor='middle')
    d.text(660, 165, 'Document store', 17, weight=600)
    d.text(660, 193, 'Keeps the original text', 15, color=MUTED)
    d.path('M126 192 V267 H640 V188', MUTED, 1, dash=True, arrow=True)
    d.panel(28, 307, 'b', 'Retrieve and generate')
    for x, title, sub in [(35, 'Query', 'Encode query'), (235, 'Top-K passages', 'Similarity search'), (455, 'Context + query', 'Format evidence'), (685, 'Grounded answer', 'Generate with LLM')]:
        d.text(x, 348, title, 18, weight=600)
        d.text(x, 376, sub, 14, color=MUTED)
    for x in [165, 395, 625]:
        d.line(x, 351, x+48, 351, arrow=True)
    d.note('Retrieval supplies evidence; the language model still needs source and answer validation.')
    return d


def bias(title='The same observations can support very different fits'):
    d = Drawing(title, 'Schematic fits to one dataset. Complexity changes what the model can represent.', 410)
    for col, (label, color) in enumerate([('Underfitting', CORAL), ('Balanced complexity', GREEN), ('Overfitting', BLUE)]):
        x = 36 + col*290
        d.panel(x, 108, chr(97+col), label)
        d.line(x+20, 300, x+240, 300, MUTED)
        d.line(x+20, 300, x+20, 140, MUTED)
        for i in range(10):
            px = 30+i*21
            py = 275 - .011*(px-125)**2 + [4,-7,5,-4,8,-5,6,-8,2,-2][i]
            d.circle(x+px, py, 4, MUTED)
        if col == 0:
            d.path(f'M{x+26} 239 L{x+230} 239', color, 2.5)
        elif col == 1:
            d.path(f'M{x+26} 170 Q{x+128} 367 {x+230} 170', color, 2.5)
        else:
            points = [(x+30+i*21, 275 - .011*(30+i*21-125)**2 + [4,-7,5,-4,8,-5,6,-8,2,-2][i]) for i in range(10)]
            d.path('M'+' L'.join(f'{a:.1f} {b:.1f}' for a,b in points), color, 2.5)
        d.text(x+125, 333, ['High bias · low variance', 'Captures the pattern', 'Low bias · high variance'][col], 15, anchor='middle')
    d.note('Illustrative geometry, not an empirical benchmark. The target is performance on unseen observations.')
    return d


def compose(kind):
    if kind == 'latency-tiers':
        d = Drawing('Bottlenecks shift across orders of magnitude in latency', 'Finance, ad tech, and search operate in distinct SLA envelopes with different dominant constraints.', 430)
        d.line(48, 126, 852, 126, MUTED, 1.5, arrow=True)
        for x, label in [(60, '100 ns'), (260, '10 µs'), (460, '1 ms'), (660, '10 ms'), (820, '100 ms')]:
            d.line(x, 118, x, 134, MUTED, 1.2)
            d.text(x, 108, label, 13, anchor='middle', color=MUTED)
        lanes = [
            (48, 160, 290, 'Finance / HFT', 'Kernel bypass · lock-free rings · FPGA\nBottleneck: wire, OS jitter, cache', PALE[1], CORAL),
            (318, 224, 300, 'Ad Tech (CTR / RTB)', 'FTRL · GBDT+LR · DLRM · hashing\nBottleneck: sparse memory bandwidth', PALE[0], BLUE),
            (500, 288, 350, 'Search & Recs', 'HNSW / ScaNN · Treelite · TensorRT INT8\nBottleneck: fan-out RPCs & ANN recall', PALE[3], GREEN),
        ]
        for x, y, w, title, detail, fill, color in lanes:
            d.rect(x, y, w, 54, fill, color, 5)
            d.text(x + 12, y + 22, title, 16, weight=600)
            d.text(x + 12, y + 42, detail, 12, color=MUTED)
        d.note('Latency bands are representative hot-path budgets; end-to-end user SLAs include network round trips.')
    elif kind == 'rt-cascade':
        d = Drawing('Multi-stage cascades trade expressiveness against candidate volume', 'Each stage discards orders of magnitude more items so expensive scorers run only on top candidates.', 410)
        stages = [
            (28, 160, '10M items', 'Full catalog /\nindex pool', PAPER, MUTED),
            (238, 195, 'Stage 1: Retrieve', 'HNSW / ScaNN / Index\n~1–2 ms → Top 1,000', PALE[0], BLUE),
            (483, 195, 'Stage 2: Fast filter', 'FTRL / QuickScorer / Treelite\n~0.5–1 ms → Top 100', PALE[2], GOLD),
            (728, 145, 'Stage 3: Rerank', 'DLRM / TensorRT INT8\n~2–5 ms → Top 10', PALE[3], GREEN),
        ]
        for x, w, title, detail, fill, color in stages:
            d.rect(x, 146, w, 114, fill, color, 5)
            d.text(x + w/2, 184, title, 16, anchor='middle', weight=600)
            d.text(x + w/2, 214, detail, 13, anchor='middle', color=MUTED)
        for x1, x2 in [(188, 238), (433, 483), (678, 728)]:
            d.line(x1, 203, x2, 203, MUTED, 1.5, arrow=True)
        d.line(238, 304, 873, 304, BLUE, 1.4, arrow=True)
        d.text(555, 326, 'Higher model expressiveness & per-item cost  →  smaller candidate set', 14, anchor='middle', color=MUTED)
        d.note('Stage budgets sum to low single-digit milliseconds by bounding expensive scoring to the final ~10–100 candidates.')
    elif kind == 'hot-cold-path':
        d = Drawing('Separating offline training from the online scoring path', 'Precomputation, stateless hashing, and compiled artifacts keep heavy joins and runtime overhead off the hot path.', 460)
        d.panel(28, 102, 'a', 'Cold / offline path')
        for x, w, title, detail in [
            (44, 210, 'Event log', 'Impressions · clicks\ntrades · queries'),
            (304, 240, 'Batch training', 'Spark / Hive feature\njobs & offline eval'),
            (594, 260, 'Model compiler', 'Treelite · TensorRT INT8\nhls4ml FPGA firmware'),
        ]:
            d.rect(x, 132, w, 72, PALE[0], BLUE, 5)
            d.text(x + w/2, 160, title, 16, anchor='middle', weight=600)
            d.text(x + w/2, 184, detail, 12, anchor='middle', color=MUTED)
        d.line(254, 168, 304, 168, MUTED, 1.4, arrow=True)
        d.line(544, 168, 594, 168, MUTED, 1.4, arrow=True)
        d.panel(28, 250, 'b', 'Hot / online path')
        d.rect(44, 282, 160, 74, PALE[2], GOLD, 5)
        d.text(124, 312, 'Request', 16, anchor='middle', weight=600)
        d.text(124, 336, 'Query / bid / tick', 12, anchor='middle', color=MUTED)
        d.rect(254, 282, 230, 74, PALE[1], CORAL, 5)
        d.text(369, 310, 'Stateless hashing + KV', 15, anchor='middle', weight=600)
        d.text(369, 334, 'Sketches · stream counters', 12, anchor='middle', color=MUTED)
        d.rect(534, 282, 190, 74, PALE[3], GREEN, 5)
        d.text(629, 310, 'Zero-copy scorer', 16, anchor='middle', weight=600)
        d.text(629, 334, 'Compiled artifact', 12, anchor='middle', color=MUTED)
        d.rect(764, 282, 92, 74, PAPER, GREEN, 5)
        d.text(810, 314, 'Resp.', 15, anchor='middle', weight=600)
        d.text(810, 336, 'p95 hedge', 11, anchor='middle', color=MUTED)
        for x1, x2 in [(204, 254), (484, 534), (724, 764)]:
            d.line(x1, 319, x2, 319, MUTED, 1.4, arrow=True)
        d.path('M724 204 V240 H629 V282', BLUE, 1.4, dash=True, arrow=True)
        d.text(740, 234, 'Immutable artifact deploy', 12, color=BLUE)
        d.note('Dashed arrow deploys compiled, immutable model artifacts into the online scorer with zero training-serving skew.')
    elif kind == 'research':
        d = Drawing(
            'Inside a deep research agent',
            'A controller coordinates tools, stores the evidence and returns to open questions.',
            670,
        )
        d.rect(230, 88, 440, 76, PALE[2], GOLD, 5)
        d.text(450, 117, 'Research brief and planner', 22, anchor='middle', weight=600)
        d.text(450, 144, 'Scope · open questions · evidence requirements · budget', 15, anchor='middle')
        d.line(450, 164, 450, 187, MUTED, 1.5)
        d.line(155, 187, 745, 187, MUTED, 1.5)
        for x in (155, 450, 745):
            d.line(x, 187, x, 211, MUTED, 1.5, arrow=True)
        for x, title, lines, fill, color in [
            (28, 'Discover', 'Web and scholarly indexes\nCitation trails · deduplication', PALE[0], BLUE),
            (323, 'Read', 'Full text · tables · figures\nSource versions and locators', PALE[2], GOLD),
            (618, 'Execute', 'Data · code · simulations\nVersioned inputs and outputs', PALE[3], GREEN),
        ]:
            d.rect(x, 216, 254, 102, fill, color, 5)
            d.text(x+16, 244, title, 20, weight=600)
            d.text(x+16, 270, lines, 15)
            d.line(x+127, 318, x+127, 344, color, 1.5, arrow=True)
        d.rect(80, 350, 740, 129, PAPER, BLUE, 5)
        d.text(450, 380, 'Shared evidence ledger', 22, anchor='middle', weight=600)
        d.line(106, 397, 794, 397, LINE)
        for x, label, detail in [
            (112, 'Sources', 'Excerpts and page IDs'),
            (285, 'Claims', 'Support and conflict'),
            (458, 'Runs', 'Parameters and artifacts'),
            (631, 'Gaps', 'Open questions and decisions'),
        ]:
            d.text(x, 426, label, 17, weight=600)
            d.text(x, 450, detail, 13, color=MUTED)
        d.line(306, 479, 306, 515, MUTED, 1.5, arrow=True)
        d.rect(115, 521, 360, 76, PALE[1], CORAL, 5)
        d.text(135, 550, 'Verify', 20, weight=600)
        d.text(135, 577, 'Check support · recompute · seek review', 15)
        d.line(475, 559, 530, 559, MUTED, 1.5, arrow=True)
        d.rect(536, 521, 284, 76, PALE[3], GREEN, 5)
        d.text(556, 550, 'Synthesize and report', 19, weight=600)
        d.text(556, 577, 'Cited findings and stated limits', 15)
        d.path('M115 559 H18 V128 H225', CORAL, 1.5, dash=True, arrow=True)
        d.note('The dashed path returns unresolved questions to the planner while the budget permits.')
    elif kind == 'research-provenance':
        d = Drawing(
            'An evidence ledger connects claims to their origins',
            'Evidence can support a claim, challenge it, or fall outside the comparison.',
            570,
        )
        columns = [
            (28, BLUE, PALE[0], 'Paper A', 'Journal version · DOI', 'E1 · Published result',
             'Table 3, p. 8 · split S', 'Supports'),
            (325, CORAL, PALE[1], 'Analysis run R17', 'Code and dataset versions', 'E2 · Reproduced result',
             'Metric artifact · split S', 'Challenges'),
            (622, GOLD, PALE[2], 'Paper B', 'Alternative evaluation', 'E3 · Related result',
             'Same metric · different split', 'Excluded'),
        ]
        for x, color, fill, source, locator, evidence, detail, relation in columns:
            center = x + 124
            d.rect(x, 94, 248, 70, PAPER, color, 5)
            d.text(x + 15, 123, source, 20, weight=600)
            d.text(x + 15, 146, locator, 15)
            d.line(center, 164, center, 190, color, 1.5, arrow=True)
            d.rect(x, 196, 248, 77, fill, color, 5)
            d.text(x + 15, 225, evidence, 18, weight=600)
            d.text(x + 15, 251, detail, 15)
            d.text(center, 300, relation, 15, color=color, anchor='middle', weight=600)
        d.path('M152 311 V330 H376 V350', BLUE, 1.5, arrow=True)
        d.line(449, 311, 449, 350, CORAL, 1.5, arrow=True)
        d.path('M746 311 V330 H530 V350', GOLD, 1.5, dash=True, arrow=True)
        d.rect(135, 356, 630, 68, PAPER, BLUE, 5)
        d.text(450, 382, 'C1 · Reranking improved nDCG@10 on split S', 20, anchor='middle', weight=600)
        d.text(450, 407, 'Status: mixed evidence', 16, anchor='middle')
        d.line(450, 424, 450, 451, MUTED, 1.5, arrow=True)
        d.rect(135, 457, 630, 48, PALE[3], GREEN, 5)
        d.text(450, 487, 'Report · show E1 and E2 and state the unresolved discrepancy', 17, anchor='middle')
        d.note('Illustrative records. E3 is retained in the ledger and excluded from the claim comparison.')
    elif kind == 'research-experiment':
        d = Drawing(
            'An experiment has separate execution and verification stages',
            'A reranker benchmark from a pinned specification to an independently checked run.',
            650,
        )
        d.rect(147, 86, 606, 64, PALE[2], GOLD, 5)
        d.text(450, 112, 'Experiment specification', 21, anchor='middle', weight=600)
        d.text(450, 135, 'Fix candidate pool, split, relevance labels and nDCG@10', 15, anchor='middle')
        d.line(450, 150, 450, 174, MUTED, 1.5, arrow=True)
        d.rect(147, 180, 606, 60, PAPER, BLUE, 5)
        d.text(450, 205, 'Run controller', 19, anchor='middle', weight=600)
        d.text(450, 227, 'Pin code and data · enforce access and compute limits', 15, anchor='middle')
        d.path('M450 240 V256 H273 V273', BLUE, 1.5, arrow=True)
        d.path('M450 256 H627 V273', BLUE, 1.5, arrow=True)
        for x, label, detail in [
            (123, 'Run baseline', 'Score the original ranking'),
            (477, 'Run candidate', 'Score the reranked list'),
        ]:
            d.rect(x, 279, 300, 60, PALE[0], BLUE, 5)
            d.text(x + 150, 303, label, 18, anchor='middle', weight=600)
            d.text(x + 150, 326, detail, 14, anchor='middle')
        d.path('M273 339 V353 H450 V371 M627 339 V353 H450', MUTED, 1.5)
        d.line(450, 353, 450, 371, MUTED, 1.5, arrow=True)
        d.rect(147, 377, 606, 54, PAPER, BLUE, 5)
        d.text(450, 410, 'Artifact store · metrics, logs and run IDs', 18, anchor='middle', weight=600)
        d.line(450, 431, 450, 452, MUTED, 1.5, arrow=True)
        d.rect(147, 458, 606, 52, PALE[1], CORAL, 5)
        d.text(450, 491, 'Independent verifier · compare inputs and reproduce the scores', 17, anchor='middle', weight=600)
        d.path('M450 510 V523 H273 V540', GREEN, 1.5, arrow=True)
        d.path('M450 523 H627 V540', CORAL, 1.5, arrow=True)
        d.rect(123, 546, 300, 48, PALE[3], GREEN, 5)
        d.text(273, 575, 'Pass · record measured result', 16, anchor='middle', weight=600)
        d.rect(477, 546, 300, 48, PALE[1], CORAL, 5)
        d.text(627, 575, 'Fail · log and revisit the gap', 16, anchor='middle', weight=600)
        d.path('M777 570 H860 V118 H759', CORAL, 1.5, dash=True, arrow=True)
        d.note('A verified comparison may favor either ranking. A failed check sends the question back for investigation.')
    elif kind in ('rag', 'rag-drawio'):
        return rag()
    elif kind == 'hybrid':
        d = Drawing('Two retrieval signals, one ranked result', 'Sparse and dense search find different candidates before fusion and a more expensive re-ranker.', 430)
        d.text(32, 224, 'Query', 21, weight=600)
        for y, title, color in [(144,'BM25 index',CORAL),(272,'Dense index · FAISS',BLUE)]:
            d.path(f'M112 217 H150 V{y+14} H206', MUTED, 1, arrow=True)
            if color == CORAL:
                d.doc(218,y-24,color,w=44,h=56)
            else:
                for j in range(8):d.circle(226+(j%4)*14,y+(j//4)*17,4,color)
            d.text(285,y+7,title,17)
            d.text(285,y+33,'Top-1,000',14,color=MUTED)
            d.line(462,y+13,502,y+13,arrow=True)
        d.path('M502 157 H523 V285 H502', MUTED, 1)
        d.text(550,194,'Merge & deduplicate',18,weight=600)
        d.text(550,223,'α BM25 + (1 − α) dense',16,color=MUTED)
        d.line(667,248,667,285,arrow=True)
        d.text(551,319,'Cross-encoder',18,weight=600)
        d.text(551,346,'Top-100 in → Top-10 out',15,color=MUTED)
        d.note('Candidate counts are the illustrative settings used in this essay.')
    elif kind == 'ltr-pipeline':
        d = Drawing('Multi-stage search pairs fast retrieval with learned ranking', 'An inverted index narrows the corpus before feature extraction and a LambdaMART ranker order the top results.', 410)
        steps = [
            (28, 'Query', 'User query\ntokens', PALE[0], BLUE, 140),
            (218, 'Candidate gen.', 'Inverted index\n+ BM25 (Top-1,000)', PALE[2], GOLD, 195),
            (463, 'Features', 'BM25 · PageRank\nphrase & click signals', PALE[1], CORAL, 205),
            (718, 'LTR ranker', 'LambdaMART\nTop-10 output', PALE[3], GREEN, 155),
        ]
        for x, title, detail, fill, color, w in steps:
            d.rect(x, 146, w, 118, fill, color, 5)
            d.text(x + w/2, 184, title, 18, anchor='middle', weight=600)
            d.text(x + w/2, 214, detail, 14, anchor='middle', color=MUTED)
        for x1, x2 in [(168, 218), (413, 463), (668, 718)]:
            d.line(x1, 205, x2, 205, MUTED, 1.5, arrow=True)
        d.note('Expensive ranking features and models only evaluate the top-1,000 candidates rather than the full index.')
    elif kind == 'ir-eval':
        d = Drawing('Offline IR evaluation forms an iterative feedback loop', 'Fixed queries, documents, and human relevance judgments guide parameter and feature tuning.', 420)
        steps = [
            (28, 'Test collection', 'Queries +\ndocument corpus', PALE[0], BLUE, 180),
            (256, 'Retrieval system', 'BM25 / LTR\nranked lists', PALE[2], GOLD, 180),
            (484, 'Judgments', 'Human relevance\nlabels (0, 1, 2)', PALE[1], CORAL, 180),
            (712, 'Metrics', 'P@k · R@k\nMRR · nDCG@k', PALE[3], GREEN, 160),
        ]
        for x, title, detail, fill, color, w in steps:
            d.rect(x, 134, w, 110, fill, color, 5)
            d.text(x + w/2, 170, title, 17, anchor='middle', weight=600)
            d.text(x + w/2, 200, detail, 14, anchor='middle', color=MUTED)
        for x1, x2 in [(208, 256), (436, 484), (664, 712)]:
            d.line(x1, 189, x2, 189, MUTED, 1.5, arrow=True)
        d.path('M792 244 V308 H346 V249', MUTED, 1.4, dash=True, arrow=True)
        d.text(569, 330, 'Tune k₁, b, preprocessing, and ranking features', 15, anchor='middle', color=MUTED)
        d.note('Cranfield/TREC offline checks catch regressions; online A/B tests and interleaving measure user satisfaction.')
    elif kind == 'ir':
        d = Drawing('From a query to a small set of useful documents', 'Text normalization and index lookup narrow the search before a neural model re-ranks candidates.', 460)
        d.text(30,110,'“machine learning frameworks python”',21,weight=600)
        for i,(label,sub) in enumerate([('Tokenize','Split into tokens'),('Normalize','Lowercase · clean'),('Stem / lemmatize','machin · learn · framework')]):
            x=32+i*287
            d.panel(x,164,chr(97+i),label)
            d.rect(x,188,257,60,PALE[i],stroke='none')
            d.text(x+14,225,sub,16)
        for x in [292,580]:d.line(x,214,x+20,214,arrow=True)
        d.doc(64,294,label='Inverted index')
        d.line(148,330,265,330,arrow=True)
        for i in range(4):d.rect(302,296+i*18,125-i*23,10,CORAL,stroke='none')
        d.text(305,394,'BM25 · Top-100',16)
        d.line(445,330,555,330,arrow=True)
        d.network(586,284,GREEN,100,88)
        d.text(582,394,'Neural re-ranking',16)
        d.line(715,330,772,330,arrow=True)
        d.text(787,333,'Top-K',18,weight=600)
        d.note('Each stage keeps a different representation: tokens, indexed documents, scores, then a ranked list.')
    elif kind == 'logistic':
        d = Drawing('A linear score becomes a probability', 'The sigmoid compresses any real-valued score into the interval from zero to one.', 430)
        d.panel(28,105,'a','Compute the score')
        d.matrix(55,148,4,1,28)
        d.text(120,204,'wᵀx + b = z',23)
        d.line(282,197,356,197,arrow=True)
        d.panel(385,105,'b','Apply the sigmoid')
        d.line(405,299,647,299,MUTED)
        d.line(405,299,405,136,MUTED)
        d.line(405,218,647,218,LINE,dash=True)
        d.text(395,223,'0.5',14,anchor='end',color=MUTED)
        d.text(395,144,'1',14,anchor='end',color=MUTED)
        pts=[(415+i*2.2,291-148/(1+math.exp(-(i-50)/10))) for i in range(101)]
        d.path('M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts),BLUE,3)
        d.text(525,331,'σ(z) = 1 / (1 + e⁻ᶻ)',18,anchor='middle')
        d.panel(694,105,'c','Classify')
        d.text(705,182,'P(y = 1)',20,weight=600)
        d.text(705,218,'> 0.5 → class 1',17,color=GREEN)
        d.text(705,250,'≤ 0.5 → class 0',17,color=CORAL)
        d.note('The 0.5 decision rule is the example threshold; applications may choose a different operating point.')
    elif kind in ('bias','bias-theory'):
        return bias()
    elif kind == 'chooser':
        d = Drawing('Choose a first model, then test the choice', 'A starting heuristic for structured and unstructured data—not a substitute for evaluation.', 480)
        d.text(450,110,'What kind of data?',22,anchor='middle',weight=600)
        d.path('M425 128 H200 V172',MUTED,1,arrow=True)
        d.path('M475 128 H650 V172',MUTED,1,arrow=True)
        d.text(200,194,'Images · text · audio',18,anchor='middle')
        d.network(135,214,BLUE,130,100)
        d.text(200,345,'Deep learning',20,anchor='middle',color=BLUE)
        d.text(650,194,'Tabular data',18,anchor='middle')
        for i,(size,label,color) in enumerate([('Interpretable','Linear / logistic regression',BLUE),('< 10K rows','GBDT / RF vs TabPFN',GREEN),('10K–1M rows','Gradient boosting',GOLD),('> 1M rows','GBDT vs neural models',CORAL)]):
            y=232+i*52
            d.text(480,y,size,16,color=MUTED)
            d.line(601,y-5,628,y-5,arrow=True)
            d.text(647,y,label,17,color=color)
        d.text(480,436,'Size rows apply when interpretability is not a hard constraint.',15,color=MUTED)
        d.note('Dataset-size cutoffs are the essay’s illustrative heuristic, shared with its selection matrix—not universal model-selection rules.')
    elif kind == 'loan':
        d = Drawing('A decision tree partitions the feature space', 'The path is a sequence of explicit conditions. These are the essay’s fictional rules.', 450)
        d.rect(348,96,204,51,PALE[2],GOLD,4)
        d.text(450,128,'Age < 35?',20,anchor='middle')
        for x,title,label in [(240,'Income < 50K?','Yes'),(660,'Credit score < 650?','No')]:
            d.path(f'M450 147 V173 H{x} V207',MUTED,1.2,arrow=True)
            d.text((x+450)/2,166,label,14,color=MUTED)
            d.rect(x-126,210,252,48,PALE[0],BLUE,4)
            d.text(x,240,title,18,anchor='middle')
            for dx,result,color,branch in [(-110,'Deny',CORAL,'Yes'),(110,'Approve',GREEN,'No')]:
                d.path(f'M{x} 258 V283 H{x+dx} V322',MUTED,1.2,arrow=True)
                d.text(x+dx,306,branch,14,anchor='middle',color=MUTED)
                d.circle(x+dx,345,26,PALE[1] if color==CORAL else PALE[3],color)
                d.text(x+dx,389,result,18,anchor='middle')
        d.note('Educational example only. The diagram describes a toy classifier, not a lending policy.')
    elif kind == 'scaling':
        d = Drawing('Distance-based models need comparable feature scales', 'Transform features using training-set statistics, then apply the same transform to held-out data.', 430)
        for x,letter,title,color in [(30,'a','Scale-sensitive models',CORAL),(480,'b','Tree-based models',GREEN)]:
            d.panel(x,108,letter,title)
            if x==30:
                d.line(x+25,285,x+180,285,MUTED)
                d.line(x+25,285,x+25,145,MUTED)
                for i in range(10):d.circle(x+48+i*11,210+math.sin(i)*16,4,color)
                d.text(x+100,313,'Rescale each feature',15,anchor='middle')
            else:d.tree(x+95,160,color,2)
            d.text(x+220,177,'Logistic regression\nSVM\nk-nearest neighbors\nNeural networks' if x==30 else 'Decision trees\nRandom forests\nXGBoost / LightGBM\nCatBoost',17)
        d.note('Tree split order is preserved by monotonic rescaling. Distances and optimization geometry can change.')
    elif kind == 'generalization':
        d = Drawing('Training error is an estimate of population risk', 'A generalization bound connects what is observed to what remains unobserved.', 430)
        d.panel(28,110,'a','Population · D')
        for i in range(42):d.circle(56+(i%7)*26,159+(i//7)*25,3+(i%3),BLUE if i%4 else CORAL)
        d.text(135,344,'True risk R(h)',19,anchor='middle')
        d.line(268,232,347,232,arrow=True)
        d.text(309,213,'sample',14,anchor='middle',color=MUTED)
        d.panel(374,110,'b','Training set')
        for i in range(10):d.circle(400+(i%4)*33,178+(i//4)*35,5,BLUE)
        d.text(453,344,'Empirical risk R̂(h)',19,anchor='middle')
        d.line(565,232,632,232,arrow=True)
        d.panel(651,110,'c','Uncertainty')
        d.text(653,221,'R(h) ≤ R̂(h) + ε',23,weight=600)
        d.text(653,262,'ε accounts for the gap',16,color=MUTED)
        d.note('Schematic bound. The error term and probability guarantee depend on the hypothesis class and assumptions.')
    elif kind == 'vc':
        d = Drawing('Three points can be shattered; an XOR labeling cannot', 'Affine linear decision boundaries in two dimensions have VC dimension three.', 420)
        d.panel(28,108,'a','All eight labelings of three non-collinear points')
        for k in range(8):
            x=55+(k%4)*99;y=153+(k//4)*99
            for j,(dx,dy) in enumerate([(0,46),(30,0),(60,46)]):d.circle(x+dx,y+dy,6,BLUE if k&(1<<j) else CORAL)
        d.text(247,371,'2³ = 8 labelings',18,anchor='middle')
        d.panel(515,108,'b','A counterexample with four points')
        for x,y,c in [(598,175,BLUE),(740,175,CORAL),(598,300,CORAL),(740,300,BLUE)]:d.circle(x,y,10,c)
        d.line(610,185,727,290,BLUE,1,dash=True)
        d.line(610,290,727,185,CORAL,1,dash=True)
        d.text(669,350,'No single line separates XOR',17,anchor='middle')
        d.note('Shattering requires every labeling to be representable, not merely one convenient labeling.')
    elif kind == 'srm':
        d = Drawing('Balance fit against the cost of model capacity', 'Structural risk minimization compares nested hypothesis classes using an error bound.', 450)
        d.line(92,330,755,330,MUTED)
        d.line(92,330,92,120,MUTED)
        d.path('M110 146 C270 260 450 294 735 303',BLUE,2.5)
        d.path('M110 303 C340 290 530 215 735 123',CORAL,2.5)
        d.path('M110 154 C300 316 420 225 735 130',GREEN,3)
        d.circle(330,241,6,GREEN)
        for i,label in enumerate(['H₁','H₂','H₃','H₄']):d.text(135+i*180,358,label,17,anchor='middle')
        d.text(416,393,'Increasing model complexity →',16,anchor='middle',color=MUTED)
        d.text(570,286,'Training error',15,color=BLUE)
        d.text(570,183,'Capacity penalty',15,color=CORAL)
        d.text(233,208,'Balanced bound',16,color=GREEN)
        d.note('Curves show a qualitative tradeoff; the selected class depends on data and the chosen bound.')
    elif kind == 'double':
        d = Drawing('Test error can descend again beyond interpolation', 'A schematic double-descent curve separates classical capacity control from overparameterization.', 430)
        d.line(90,329,830,329,MUTED)
        d.line(90,329,90,110,MUTED)
        d.path('M110 170 C200 300 285 309 355 258 C406 220 427 83 450 124 C478 250 556 288 815 305',BLUE,3)
        d.line(444,106,444,329,CORAL,1,dash=True)
        d.text(449,91,'Interpolation threshold',16,anchor='middle',color=CORAL)
        d.text(217,366,'Classical regime',17,anchor='middle')
        d.text(663,366,'Overparameterized regime',17,anchor='middle')
        d.text(42,222,'Error',15,color=MUTED)
        d.note('The shape is illustrative. Double descent is not guaranteed for every dataset, model or training procedure.')
    elif kind == 'ratings':
        d = Drawing('Recommendations begin with a sparse interaction matrix', 'Observed user–item ratings leave missing entries to estimate.', 440)
        d.panel(28,109,'a','Users and items')
        for i,name in enumerate(['Alice','Bob','Carol']):
            y=167+i*65
            d.circle(57,y-8,12,PALE[0],BLUE);d.path(f'M37 {y+24} Q57 {y-4} 77 {y+24}',BLUE,1.5)
            d.text(91,y+4,name,18)
        d.panel(277,109,'b','R[u, i]')
        for j,name in enumerate(['Inception','The Matrix','Titanic']):d.text(390+j*118,158,name,15,anchor='middle')
        values=[['5','4','?'],['?','5','2'],['2','?','5']]
        for i,row in enumerate(values):
            for j,value in enumerate(row):
                d.rect(338+j*118,180+i*58,105,48,PALE[2] if value=='?' else PALE[0],stroke=PAPER)
                d.text(390+j*118,212+i*58,value,21,anchor='middle',color=CORAL if value=='?' else BLUE)
        d.line(711,265,758,265,arrow=True)
        d.text(779,247,'Predict',19,weight=600)
        d.text(779,275,'missing',17)
        d.text(779,301,'entries',17)
        d.note('Synthetic ratings. “?” denotes an unobserved interaction, not a negative preference.')
    elif kind == 'feedback':
        d = Drawing('Missing feedback has more than one explanation', 'Explicit ratings are direct but sparse; implicit events are abundant but harder to interpret.', 430)
        d.panel(30,111,'a','Explicit signal')
        for i in range(5):
            pts=[]
            for j in range(10):
                angle=-math.pi/2+j*math.pi/5;r=15 if j%2==0 else 6
                pts.append((63+i*35+math.cos(angle)*r,181+math.sin(angle)*r))
            d.path('M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+' Z',GOLD,1,PALE[2])
        d.text(40,241,'1–5 star ratings',18)
        d.text(40,270,'Clear signal · relatively rare',15,color=MUTED)
        d.panel(467,111,'b','Implicit signal')
        for i,(label,w) in enumerate([('Clicks',224),('Views',280),('Purchases',116)]):
            d.text(478,163+i*48,label,16)
            d.rect(580,149+i*48,w,17,[BLUE,GREEN,CORAL][i],stroke='none')
        d.line(80,312,814,312)
        d.text(450,353,'Missing: not interested, or simply never shown?',22,anchor='middle',weight=600)
        d.note('Most systems combine signals. Bar lengths are illustrative, not observed event counts.')
    elif kind == 'funnel':
        d = Drawing('Retrieve broadly, then rank with richer information', 'Two stages trade the cost of scoring against recall and precision.', 450)
        d.panel(28,108,'a','Candidate generation')
        d.path('M50 143 H430 L339 264 H141 Z',BLUE,1.5,PALE[0])
        for i in range(35):d.circle(78+(i%10)*35,160+(i//10)*19,3,BLUE)
        d.text(240,290,'Billions → about 1,000',21,anchor='middle',weight=600)
        d.text(240,320,'Two-tower retrieval · high recall',16,anchor='middle')
        d.line(449,218,500,218,arrow=True)
        d.panel(530,108,'b','Ranking')
        d.network(558,143,GREEN,140,110)
        for i in range(5):d.rect(735,151+i*21,110-i*16,12,GREEN,stroke='none')
        d.text(688,290,'About 1,000 → about 10',21,anchor='middle',weight=600)
        d.text(688,320,'Rich features · deep ranker · high precision',15,anchor='middle')
        d.note('Candidate counts are examples. Retrieval and ranking optimize different stages of the same experience.')
    elif kind == 'towers':
        d = Drawing('Two towers place users and items in one vector space', 'Independent encoders produce embeddings whose dot product supplies a relevance score.', 490)
        for x,letter,title,color,inputs in [(35,'a','User tower',BLUE,'History · demographics · context'),(497,'b','Item tower',CORAL,'Title · metadata · category')]:
            d.panel(x,108,letter,title)
            d.text(x,146,inputs,16,color=MUTED)
            d.network(x+40,167,color,180,100)
            d.line(x+130,282,x+130,310,arrow=True)
            for i in range(8):d.rect(x+40+i*25,329,20,22,color,stroke='none')
            d.text(x+130,380,'128-dimensional embedding',16,anchor='middle')
        d.path('M294 341 H390 V416 H434',MUTED,1.3,arrow=True)
        d.path('M530 341 H492 V416 H466',MUTED,1.3,arrow=True)
        d.circle(450,416,15,PALE[2],GOLD)
        d.text(450,422,'·',24,anchor='middle')
        d.text(500,422,'Dot product → relevance score',18)
        d.note('Separate encoding enables item embeddings to be indexed before a user query arrives.')
    elif kind == 'history':
        d = Drawing('Boosting evolves from reweighting to gradient fitting', 'The modern implementations share an additive-model idea while changing optimization and systems design.', 400)
        d.line(81,179,818,179,MUTED,2)
        for x,y,title,sub,color in [(100,179,'1995 · AdaBoost','Reweight misclassified examples',CORAL),(388,179,'1999 · Gradient boosting','Fit gradients of a chosen loss',GOLD),(745,179,'Modern implementations','XGBoost · LightGBM · CatBoost',GREEN)]:
            d.circle(x,y,9,color)
            d.text(x if x<700 else x-60,131,title,19,anchor='middle',weight=600)
            d.text(x if x<700 else x-60,229,sub,15,anchor='middle',wrap=26)
        d.text(100,301,'Classification',16,anchor='middle',color=MUTED)
        d.text(388,301,'Differentiable objectives',16,anchor='middle',color=MUTED)
        d.text(685,301,'2014 · 2017 · 2017',16,anchor='middle',color=MUTED)
        d.note('Dates and model families follow the historical examples discussed in the essay.')
    elif kind == 'xgboost':
        d = Drawing('Organize columns, find splits, then regularize leaves', 'An illustrative view of the XGBoost training pipeline.', 450)
        d.panel(28,110,'a','Sorted column blocks')
        d.matrix(61,154,6,5,24)
        d.text(122,338,'Training features',16,anchor='middle')
        d.line(225,228,310,228,arrow=True)
        d.panel(336,110,'b','Parallel split search')
        for i in range(3):
            for j in range(5):d.rect(345+i*46,174+j*19,30,13,[BLUE,CORAL,GREEN][i],stroke='none')
        d.text(410,338,'Evaluate candidate splits',16,anchor='middle')
        d.line(514,228,601,228,arrow=True)
        d.panel(625,110,'c','Regularized tree')
        d.tree(733,170,GREEN,2)
        for x,label in [(674,'w₁'),(716,'w₂'),(758,'w₃'),(800,'w₄')]:d.text(x,300,label,16,anchor='middle')
        d.text(737,338,'Leaf weights',16,anchor='middle')
        d.note('The drawing explains data organization and tree structure, not a measured training trace.')
    elif kind == 'growth':
        d = Drawing('Trees can grow by depth or by the best available leaf', 'Growth strategy changes the shape and allocation of model capacity.', 470)
        d.panel(30,111,'a','Level-wise growth')
        d.panel(482,111,'b','Leaf-wise growth')
        d.tree(234,164,GOLD,2)
        d.tree(665,164,GREEN,3,True)
        d.rect(144,241,180,32,'none',GOLD,dash=True)
        d.text(234,346,'Split leaves at the same depth',17,anchor='middle')
        d.text(234,376,'XGBoost’s illustrated default',14,anchor='middle',color=MUTED)
        d.text(665,346,'Split the leaf with largest gain',17,anchor='middle')
        d.text(665,376,'LightGBM’s best-first strategy',14,anchor='middle',color=MUTED)
        d.note('Depth and leaf constraints still matter. Best-first growth can create deeper, asymmetric branches.')
    elif kind == 'controls':
        d = Drawing('Three groups of controls shape a boosting model', 'Capacity, regularization and sampling influence the fit–generalization tradeoff.', 470)
        for x,letter,title,color in [(28,'a','Capacity',BLUE),(322,'b','Regularization',CORAL),(615,'c','Sampling',GREEN)]:d.panel(x,105,letter,title)
        d.tree(154,145,BLUE,2)
        d.text(46,291,'max_depth · num_leaves',16)
        d.text(46,320,'n_estimators',16,color=MUTED)
        for i,h in enumerate([83,62,41,25]):d.rect(354+i*39,235-h,23,h,CORAL,stroke='none')
        d.text(335,291,'learning_rate · L1 · L2',16)
        d.text(335,320,'min_child_weight',16,color=MUTED)
        for i in range(30):d.circle(650+(i%6)*29,160+(i//6)*22,5,GREEN if i%3 else LINE)
        d.text(633,291,'subsample · colsample_bytree',15)
        d.text(633,320,'Rows and feature columns',16,color=MUTED)
        d.line(75,365,827,365)
        d.text(450,404,'Bias ← model complexity → variance',20,anchor='middle')
        d.note('Tune these controls together and assess the result with held-out data.')
    elif kind == 'switchback':
        d = Drawing('A switchback alternates treatment within the same unit', 'Short burn-in windows are excluded to reduce carryover after each switch.', 380)
        d.text(30,148,'City A',21,weight=600)
        segments=[(140,210,BLUE,'Treatment A'),(350,26,LINE,''),(376,210,CORAL,'Control B'),(586,26,LINE,''),(612,210,BLUE,'Treatment A')]
        for x,w,c,label in segments:
            d.rect(x,116,w,84,c,stroke=PAPER)
            if label:d.text(x+w/2,165,label,17,color=PAPER,anchor='middle')
        for x,label in [(140,'08:00'),(350,'10:00'),(376,'10:15'),(586,'12:15'),(612,'12:30'),(822,'14:30')]:
            d.line(x,206,x,219,MUTED)
            d.text(x,243 if x not in [350,586] else 271,label,14,anchor='middle',color=MUTED)
        d.text(450,317,'15-minute burn-in windows',17,anchor='middle')
        d.path('M356 309 V286',MUTED,1,arrow=True)
        d.path('M598 309 V286',MUTED,1,arrow=True)
        d.note('Illustrative sequential schedule. The same city experiences both conditions at different times.')
    elif kind == 'ads':
        d = Drawing('An ad request narrows a large market to one impression', 'The ad server coordinates retrieval, prediction and the auction before returning a creative.', 460)
        d.panel(28,110,'a','Request')
        d.text(46,160,'User opens app',20,weight=600)
        d.text(46,188,'User ID + context',16,color=MUTED)
        d.line(246,163,320,163,arrow=True)
        d.panel(347,110,'b','Select')
        for i,(title,sub,color) in enumerate([('Retrieve','1M+ → top 1,000',BLUE),('Predict','pCTR · pCVR → top 10',GREEN),('Auction','VCG / GSP → winner + price',CORAL)]):
            x=350+i*175
            d.rect(x,148,150,6,color,stroke='none')
            d.text(x,192,title,20,weight=600)
            d.text(x,225,sub,14,wrap=17,color=MUTED)
            if i<2:d.line(x+150,187,x+170,187,arrow=True)
        d.path('M849 275 V330 H124 V283',MUTED,1.5,arrow=True)
        d.panel(28,283,'c','Render')
        d.rect(63,320,117,72,PAPER,BLUE,5)
        d.rect(75,332,93,29,PALE[0],stroke='none')
        d.text(210,374,'Ad server → app → user sees the winning ad',19)
        d.note('The candidate counts and auction families are the example architecture described in the essay.')
    elif kind == 'auction':
        d = Drawing('A generalized second-price auction orders ads by rank', 'Bids enter the quality-adjusted ranking process; each winner pays the minimum needed to hold their slot.', 440)
        d.panel(28,110,'a','Submitted bids & QS')
        for i,(label,bid,qs) in enumerate([('Nike',5,0.9),('Adidas',4,1.0),('Puma',3,0.9)]):
            y=162+i*56
            d.text(38,y,label,17)
            d.rect(114,y-17,bid*25,22,BLUE,stroke='none')
            d.text(249,y,f'${bid:.2f} · {qs:.1f}',15)
        d.line(304,226,361,226,arrow=True)
        d.panel(384,110,'b','Auction engine')
        d.text(384,177,'Ad rank = bid × quality score',16)
        d.line(480,193,480,221,arrow=True)
        d.text(384,252,'Sort descending by ad rank',16)
        d.line(480,267,480,295,arrow=True)
        d.text(384,325,'Next rank / own QS + $0.01',16)
        d.line(592,226,649,226,arrow=True)
        d.panel(677,110,'c','Clearing prices')
        for i,(adv,price) in enumerate([('Nike','$4.45'),('Adidas','$2.71'),('Puma','$0.01')]):
            d.text(687,171+i*66,f'{i+1}. {adv}',16,color=MUTED)
            d.text(687,198+i*66,price,22,color=CORAL,weight=600)
        d.note('Clearing prices match the Python example: next ad rank divided by own quality score, plus $0.01 reserve.')
    elif kind == 'gan':
        d = Drawing('Generator and discriminator learn through opposing objectives', 'A generator turns noise into samples; a discriminator compares generated and real observations.', 490)
        d.panel(28,111,'a','Generate')
        d.text(35,169,'Noise z',17)
        for i in range(10):d.circle(44+(i%3)*18,202+(i//3)*20,3,BLUE)
        d.line(110,229,154,229,arrow=True)
        d.network(176,175,BLUE,110,100)
        d.text(230,317,'Generator G',19,anchor='middle')
        d.line(303,229,366,229,arrow=True)
        d.matrix(389,196,3,3,24,BLUE)
        d.text(424,317,'Fake samples',17,anchor='middle')
        d.line(477,229,541,229,arrow=True)
        d.panel(563,111,'b','Discriminate')
        d.network(579,175,CORAL,125,100)
        d.text(643,317,'Discriminator D',19,anchor='middle')
        d.text(624,152,'Real data ↓',17,color=GREEN)
        d.line(729,229,774,229,arrow=True)
        d.text(787,235,'Real / fake?',16)
        d.path('M648 343 V380 H230 V343',MUTED,1.3,dash=True,arrow=True)
        d.text(450,411,'G learns to fool D · D learns to detect fakes',18,anchor='middle')
        d.note('Dashed feedback indicates parameter updates in the minimax game; it is not another sample stream.')
    elif kind == 'dl-landscape':
        d = Drawing('Deep learning spread across AI from 2012 to 2016', 'Learned representations replaced hand-crafted features across vision, language, games, and generative modeling.', 480)
        d.panel(28,140,'a','Inputs')
        d.rect(38,188,185,112,PALE[0],BLUE,5)
        d.text(130,236,'Raw data',19,anchor='middle',weight=600)
        d.text(130,264,'Pixels · text · reward',15,anchor='middle',color=MUTED)
        d.line(223,244,274,244,arrow=True)
        d.panel(282,140,'b','Core shift')
        d.network(296,192,BLUE,155,108)
        d.text(373,330,'Learned representations',16,anchor='middle',weight=600)
        d.line(466,244,504,244,arrow=True)
        d.line(504,132,504,358,MUTED,1.2)
        domains = [
            ('Vision', 'AlexNet (2012) · ResNet (2015)', BLUE, PALE[0]),
            ('NLP', 'Word2Vec (2013) · Seq2Seq + Attention (2014–15)', CORAL, PALE[1]),
            ('RL & Games', 'DQN (2013/15) · AlphaGo (2016)', GOLD, PALE[2]),
            ('Generative', 'VAEs (2013) · GANs (2014)', GREEN, PALE[3]),
        ]
        for i,(title,detail,color,fill) in enumerate(domains):
            y = 104 + i * 76
            d.line(504,y+28,536,y+28,MUTED,1.2,arrow=True)
            d.rect(542,y,330,56,fill,color,5)
            d.text(558,y+24,title,17,weight=600)
            d.text(558,y+44,detail,13,color=MUTED)
        d.note('Shared ingredients across all four areas: end-to-end gradient training, large datasets, and GPU compute.')
    elif kind == 'attention':
        d = Drawing('Attention mixes values according to query–key similarity', 'A schematic transformer block links token embeddings to the next-token distribution.', 510)
        d.panel(28,108,'a','Represent tokens')
        d.matrix(54,146,4,4,24)
        d.text(105,280,'Tokens + positions',16,anchor='middle')
        d.line(172,193,225,193,arrow=True)
        for i,(label,color) in enumerate([('Q',BLUE),('K',CORAL),('V',GREEN)]):
            d.text(257,137+i*93,label,18,anchor='middle',color=color,weight=600)
            d.matrix(236,149+i*93,2,3,17,color)
        d.panel(345,108,'b','Attend')
        d.matrix(380,167,4,4,30)
        d.text(440,321,'softmax(QKᵀ / √d)',18,anchor='middle')
        d.path('M296 167 H351 V204 H373',MUTED,1,arrow=True)
        d.path('M296 259 H351 V246 H373',MUTED,1,arrow=True)
        d.path('M295 354 H544 V273',GREEN,1.4,arrow=True)
        d.line(510,224,566,224,arrow=True)
        d.text(587,220,'Weighted',17)
        d.text(587,244,'values',17)
        d.line(637,276,637,319,arrow=True)
        d.text(585,348,'Linear + ReLU',17)
        d.text(585,376,'Linear',17)
        d.line(706,354,745,354,arrow=True)
        for i,h in enumerate([17,52,92,35]):d.rect(772+i*22,401-h,14,h,BLUE,stroke='none')
        d.text(810,432,'Next token',16,anchor='middle')
        d.note('Matrix colors are illustrative. Multiple attention heads learn different query–key relationships.')
    elif kind == 'ab':
        d = Drawing('Randomization turns a comparison into an experiment', 'Plan the sample size, assign units, collect outcomes, then report an effect with uncertainty.', 470)
        d.panel(28,108,'a','Design and power')
        d.doc(62,148,GOLD,w=65,h=79)
        d.text(45,276,'Hypothesis\nSample size\nDecision rule',17)
        d.line(185,204,251,204,arrow=True)
        d.panel(278,108,'b','Randomize')
        for i in range(18):d.circle(298+(i%6)*19,153+(i//6)*19,5,MUTED)
        d.path('M344 215 V244 H290 V266',MUTED,1,arrow=True)
        d.path('M344 215 V244 H410 V266',MUTED,1,arrow=True)
        for x,color,label in [(277,BLUE,'Control'),(397,CORAL,'Treatment')]:
            for i in range(9):d.circle(x+(i%3)*17,284+(i//3)*20,5,color)
            d.text(x+15,358,label,15,anchor='middle')
        d.line(464,253,535,253,arrow=True)
        d.panel(559,108,'c','Analyze and interpret')
        d.line(578,230,837,230,MUTED)
        d.line(667,170,667,296,LINE,dash=True)
        d.line(638,219,784,219,GREEN,2)
        d.circle(721,219,6,GREEN)
        d.text(580,331,'Hypothesis test · confidence interval',16)
        d.text(580,359,'Effect size · practical significance',16)
        d.note('The interval is schematic. Random assignment and valid uncertainty estimates are separate requirements.')
    elif kind == 'ltv':
        d = Drawing('Lifetime value combines cash flow, retention and time', 'RFM scores summarize behavior; an LTV model estimates the value of future margins.', 480)
        d.panel(28,108,'a','Discount future contribution')
        for i,h in enumerate([104,83,63,49,36]):
            x=63+i*62;d.rect(x,274-h,30,h,GREEN,stroke='none');d.text(x+15,303,f't{i}',14,anchor='middle',color=MUTED)
        d.text(42,355,'Σ margin × retentionᵗ / (1 + discount)ᵗ',18)
        d.text(42,385,'Frequency · monetary value · retention',15,color=MUTED)
        d.panel(477,108,'b','Describe the customer with RFM')
        for i,(letter,label) in enumerate([('R','Recency'),('F','Frequency'),('M','Monetary')]):
            x=510+i*120
            d.rect(x,164,90,100,PALE[i],stroke='none')
            d.text(x+45,205,letter,24,anchor='middle',weight=600)
            d.text(x+45,243,'1–5',18,anchor='middle')
            d.text(x+45,300,label,16,anchor='middle')
        d.text(676,365,'555 → best-customer segment',19,anchor='middle')
        d.note('Cash-flow bars are illustrative. RFM segmentation is a behavioral summary, not itself a discounted LTV estimate.')
    elif kind == 'metrics':
        d = Drawing('Choose the ranking metric that matches the relevance question', 'The right measure depends on how many useful results exist and how relevance is judged.', 460)
        for i,(label,sub,color) in enumerate([('MRR','One target answer',BLUE),('MAP','Many binary-relevant documents',GREEN),('NDCG','Graded relevance',CORAL)]):
            x=34+i*293
            d.panel(x,108,chr(97+i),label)
            for j in range(5):
                d.text(x+7,163+j*29,str(j+1),14,color=MUTED)
                fill=color if (j==1 if i==0 else j in [0,2,4] if i==1 else True) else LINE
                d.rect(x+33,149+j*29,130 if i<2 else 150-j*25,17,fill,stroke='none')
            d.text(x,334,sub,16,wrap=25)
            d.text(x,394,['First correct result','Precision across relevant hits','Discount gains by rank'][i],14,color=MUTED)
        d.note('For e-commerce, pair relevance metrics with appropriate revenue and business-outcome measures.')
    elif kind == 'agent':
        d = Drawing('An agent closes the loop between reasoning and action', 'Observations inform a decision; tools produce a new state that can be observed again.', 490)
        centers=[(193,190,'Observe',BLUE),(450,190,'Think',GOLD),(708,190,'Act',CORAL)]
        for x,y,label,color in centers:
            d.circle(x,y,61,PALE[[BLUE,GOLD,CORAL].index(color)],color)
            if label=='Observe':
                d.path(f'M{x-36} {y} Q{x} {y-35} {x+36} {y} Q{x} {y+35} {x-36} {y}',color,1.6)
                d.circle(x,y,11,color)
            elif label=='Think':d.network(x-32,y-28,color,64,56)
            else:
                d.path(f'M{x-26} {y-19} L{x-5} {y} L{x-26} {y+19} M{x+4} {y+19} H{x+31}',color,2)
            d.text(x,y+103,label,22,anchor='middle',weight=600)
        d.line(259,190,382,190,arrow=True)
        d.line(517,190,640,190,arrow=True)
        d.path('M708 314 V365 H193 V314',MUTED,1.5,arrow=True)
        d.text(450,351,'Feedback from the environment',16,anchor='middle',color=MUTED)
        d.text(193,426,'Task · state · results',16,anchor='middle')
        d.text(450,426,'Reason about the next action',16,anchor='middle')
        d.text(708,426,'Code · search · APIs · files',16,anchor='middle')
        d.note('A loop may stop with an answer, request more information, or continue with another action.')
    else:
        raise ValueError(kind)
    return d


# Ordered entries correspond to the editable source diagrams within each essay.
DESIGNS = {
    'musings-on-game-theory': ['auction', 'gan'],
    'overview-of-artificial-intelligence': ['dl-landscape'],
    'information-retrieval-key-concepts': ['ir', 'ltr-pipeline', 'ir-eval'],
    'classical-machine-learning-algorithms': ['chooser', 'logistic', 'bias', 'loan', 'scaling'],
    'statistical-learning-theory': ['generalization', 'bias-theory', 'vc', 'srm', 'double'],
    'introduction-to-recommender-systems': ['ratings', 'feedback', 'funnel', 'towers'],
    'gradient-boosting-machines': ['history', 'xgboost', 'growth', 'controls'],
    'ab-testing-designs': ['switchback'],
    'simplifying-ml-systems': ['latency-tiers', 'rt-cascade', 'hot-cold-path'],
    'deep-dive-into-ad-systems': ['ads'],
    'deep-research-agents': ['research', 'research-provenance', 'research-experiment'],
}
DRAWIO = {
    'rag-architecture': ('rag-retrieval-augmented-generation', 'rag-drawio'),
    'ab-testing-workflow': ('ab-testing-statistics', 'ab'),
    'ltv-components': ('lifetime-value-estimation', 'ltv'),
    'evaluation-metrics-decision-tree': ('evaluation-metrics-for-ranking', 'metrics'),
    'agent-loop': ('agentic-ai', 'agent'),
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for post in sorted((ROOT / '_posts').glob('*.md')):
        slug = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', post.stem)
        blocks = re.findall(r'^```mermaid[^\S\n]*\n(.*?)^```[^\S\n]*$', post.read_text(), re.M | re.S)
        if not blocks:
            continue
        designs = DESIGNS[slug]
        assert len(blocks) == len(designs), f'Figure count changed in {slug}; review the compositions.'
        for index, (source, kind) in enumerate(zip(blocks, designs), 1):
            digest = hashlib.sha256(source.strip().encode()).hexdigest()[:16]
            drawing = compose(kind)
            title = re.search(r'<title id="title">(.*?)</title>', '\n'.join(drawing.parts)).group(1)
            description = re.search(r'<desc id="desc">(.*?)</desc>', '\n'.join(drawing.parts)).group(1)
            manifest[f'mermaid:{digest}'] = {'kind': 'mermaid', 'post': slug, 'path': drawing.save(f'{slug}-{index}'), 'title': html.unescape(title), 'alt': html.unescape(title + '. ' + description), 'caption': html.unescape(description), 'height': drawing.height}
    for name, (slug, kind) in DRAWIO.items():
        drawing = compose(kind)
        markup = '\n'.join(drawing.parts)
        title = html.unescape(re.search(r'<title id="title">(.*?)</title>', markup).group(1))
        description = html.unescape(re.search(r'<desc id="desc">(.*?)</desc>', markup).group(1))
        manifest[f'drawio:{name}'] = {'kind': 'drawio', 'post': slug, 'path': drawing.save(name), 'title': title, 'alt': title + '. ' + description, 'caption': description, 'height': drawing.height}
    target = ROOT / '_data/article_figures.json'
    source = json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'
    if CHECK:
        assert target.read_text() == source, 'Regenerate _data/article_figures.json'
    else:
        target.write_text(source)
    print(f'{"Verified" if CHECK else "Authored"} {len(manifest)} original SVG explanations and their source manifest.')


if __name__ == '__main__':
    main()
