---
title: "Information Retrieval Key Concepts: From Inverted Indexes and BM25 to Learning to Rank"
date: 2017-02-01
categories:
  - Artificial Intelligence
  - Machine Learning
tags:
  - information-retrieval
  - search
  - nlp
  - text-processing
  - learning-to-rank
  - sequence
---

> *"The problem of storing and retrieving information is not new. It is as old as civilization itself."*
> — **Gerard Salton**

Almost every ML problem I have looked at so far assumes you already have a clean matrix of features waiting to be fed into a model. Information retrieval (IR) flips that around: you start with a pile of unstructured text, a short ambiguous query like `"neural network search"`, and milliseconds to decide which few documents actually matter.

This post pulls together my notes from going through classic IR lectures and papers—from Vannevar Bush and Gerard Salton's SMART system, through inverted indexes, TF-IDF, and BM25, up to latent semantics, early neural matching, and Learning to Rank.

> **Related reading**: For the broader AI context behind learned representations and neural ranking, see [An Overview of Artificial Intelligence](/posts/overview-of-artificial-intelligence/).

---

## 1. The Roots of Information Retrieval

In 1945, Vannevar Bush published *"As We May Think"* in *The Atlantic*, imagining a **memex**—a desk-like device for storing, linking, and retrieving books and records. Library classification schemes like Dewey Decimal worked for static collections, but manual cataloging could not keep up once scientific and technical literature exploded.

Two foundations turned search into an engineering discipline:

- **The SMART System (1960s–1990s)**: Gerard Salton's lab at Harvard and Cornell built the *System for the Mechanical Analysis and Retrieval of Text*, giving us the **Vector Space Model**, **TF-IDF weighting**, **relevance feedback**, and **Rocchio's algorithm**. The core insight was geometric: if documents and queries are vectors, relevance becomes measurable.
- **The Cranfield Paradigm & TREC**: The Cranfield experiments (1960s) established offline IR evaluation—fixed document collections, test queries, and human relevance judgments. NIST's **Text REtrieval Conference (TREC)**, launched in 1992, scaled that approach into shared benchmarks where probabilistic models like BM25 could be tested head-to-head.

---

## 2. Representing Text and Scoring Relevance

### TF-IDF: Balancing Frequency Against Rarity

The intuition behind **TF-IDF** is simple: a term matters most when it appears often inside one document, yet rarely across the rest of the corpus.

- **Term Frequency (TF)**:

$$\text{TF}(t, d) = \frac{f_{t,d}}{\sum_{t' \in d} f_{t',d}}$$

- **Inverse Document Frequency (IDF)**:

$$\text{IDF}(t, D) = \log \frac{\lvert D \rvert}{\lvert \{d \in D : t \in d\} \rvert}$$

- **TF-IDF**:

$$\text{TF-IDF}(t, d, D) = \text{TF}(t, d) \times \text{IDF}(t, D)$$

Stop words like `"the"` or `"and"` occur in nearly every document, pushing their IDF close to zero. Specific terms like `"bm25"` or `"eigenvalue"` show up in far fewer documents and carry much more weight.

### The Vector Space Model

In Salton's Vector Space Model, each document and query becomes a weighted term vector $$\vec{d}, \vec{q} \in \mathbb{R}^{\lvert V \rvert}$$. Similarity is measured by the cosine of the angle between them:

$$\text{sim}(q, d) = \frac{\vec{q} \cdot \vec{d}}{\lVert \vec{q} \rVert \cdot \lVert \vec{d} \rVert} = \cos(\theta)$$

Cosine similarity naturally normalizes out document length so a long article does not beat a short, focused page purely by having more words.

### BM25: Saturation and Length Normalization

**BM25** (Best Match 25), developed by Stephen Robertson, Karen Spärck Jones, and colleagues in the 1990s, refines TF-IDF using the probabilistic relevance framework. It remains the default baseline in search engines like Elasticsearch and Apache Solr:

$$\text{score}(d, Q) = \sum_{i=1}^{n} \text{IDF}(q_i) \cdot \frac{f(q_i, d) \cdot (k_1 + 1)}{f(q_i, d) + k_1 \cdot \left(1 - b + b \cdot \frac{\lvert d \rvert}{\text{avgdl}}\right)}$$

Notice how standard BM25 pairs with a **Robertson–Spärck Jones IDF** variant (often with a `+ 1` smoothing term inside the log, as in Lucene/Elasticsearch, to keep IDF non-negative even for very common terms):

$$\text{IDF}_{\text{RSJ+1}}(t) = \log\!\left(\frac{N - \text{df}(t) + 0.5}{\text{df}(t) + 0.5} + 1\right)$$

Two parameters control BM25's behavior:

| Parameter | Purpose | Typical Value |
| :--- | :--- | :---: |
| $$k_1$$ | Term-frequency saturation (higher = less saturation) | `1.2` – `2.0` |
| $$b$$ | Document length normalization (`0` = off, `1` = full) | `0.75` |
| $$\text{avgdl}$$ | Average document length across the corpus | Corpus-dependent |

The key difference from raw TF-IDF is **diminishing returns**: seeing a query term once instead of zero times matters far more than seeing it eleven times instead of ten.

---

## 3. Inverted Indexes and the Query Pipeline

Scanning every document at query time does not scale. Search engines flip the mapping with an **inverted index**:

```text
Forward index:
  doc1 -> [machine, learning, algorithms, neural]
  doc2 -> [neural, networks, deep, learning]

Inverted index:
  machine  -> [(doc1, pos:1)]
  learning -> [(doc1, pos:2), (doc2, pos:4)]
  neural   -> [(doc1, pos:4), (doc2, pos:1)]
```

Each term points to a **posting list** of document IDs (and often term positions for phrase queries). In real engines, those posting lists use **skip pointers** for faster intersections, **variable-byte or delta compression** to save memory, and **tiered indexes** so common queries stay fast.

```mermaid
flowchart TB
    Query["User Query: 'machine learning frameworks python'"]

    subgraph Processing["Text Processing"]
        Token["Tokenization"]
        Norm["Normalization"]
        Stem["Stemming/Lemmatization"]
    end

    subgraph Retrieval["Retrieval Stage"]
        Index["Inverted Index Lookup"]
        BM25["BM25 Scoring"]
    end

    subgraph Ranking["Ranking Stage"]
        Rerank["Learned Re-ranking (LTR)"]
        Results["Top-K Results"]
    end

    Query --> Token
    Token --> Norm
    Norm --> Stem
    Stem --> Index
    Index --> BM25
    BM25 --> Rerank
    Rerank --> Results
```

### A Minimal BM25 Index in Python

Here is a self-contained Python implementation that strips punctuation, applies lightweight suffix normalization (so `"network"` matches `"networks"`), and uses the smoothed Robertson–Spärck Jones IDF shown above:

```python
import math
import re
from collections import Counter, defaultdict


class BM25Index(object):
    """Minimal BM25 inverted index with basic normalization and RSJ+1 IDF."""

    def __init__(self, k1=1.5, b=0.75):
        self.k1 = k1
        self.b = b
        self.corpus_size = 0
        self.avg_doc_len = 0.0
        self.doc_lengths = {}
        self.doc_term_freqs = {}
        self.inverted_index = defaultdict(set)
        self.idf_cache = {}

    def tokenize(self, text):
        """Lowercase, strip punctuation, and apply light plural normalization."""
        tokens = re.findall(r"[a-z0-9]+", text.lower())
        normalized = []
        for tok in tokens:
            if len(tok) > 3 and tok.endswith("s") and not tok.endswith("ss"):
                tok = tok[:-1]
            normalized.append(tok)
        return normalized

    def add_document(self, doc_id, text):
        tokens = self.tokenize(text)
        self.doc_term_freqs[doc_id] = Counter(tokens)
        self.doc_lengths[doc_id] = len(tokens)
        for term in set(tokens):
            self.inverted_index[term].add(doc_id)

    def build(self):
        self.corpus_size = len(self.doc_lengths)
        self.avg_doc_len = sum(self.doc_lengths.values()) / float(max(1, self.corpus_size))
        for term, doc_set in self.inverted_index.items():
            df = len(doc_set)
            # Smoothed Robertson-Sparck Jones IDF (non-negative)
            self.idf_cache[term] = math.log(
                (self.corpus_size - df + 0.5) / (df + 0.5) + 1.0
            )

    def score(self, query, doc_id):
        query_terms = self.tokenize(query)
        doc_freqs = self.doc_term_freqs.get(doc_id, Counter())
        doc_len = self.doc_lengths.get(doc_id, 0)
        if doc_len == 0:
            return 0.0

        total = 0.0
        for term in query_terms:
            if term not in self.idf_cache:
                continue
            tf = doc_freqs.get(term, 0)
            if tf == 0:
                continue
            idf = self.idf_cache[term]
            num = tf * (self.k1 + 1.0)
            den = tf + self.k1 * (1.0 - self.b + self.b * (doc_len / self.avg_doc_len))
            total += idf * (num / den)
        return total

    def search(self, query, k=10):
        candidates = set()
        for term in self.tokenize(query):
            candidates.update(self.inverted_index.get(term, set()))
        ranked = [(doc_id, self.score(query, doc_id)) for doc_id in candidates]
        ranked.sort(key=lambda pair: pair[1], reverse=True)
        return ranked[:k]


corpus = [
    ("doc1", "Machine learning is a subset of artificial intelligence."),
    ("doc2", "Deep learning uses neural networks with many layers."),
    ("doc3", "Information retrieval finds relevant documents in a corpus."),
    ("doc4", "BM25 is a probabilistic ranking function for text search."),
    ("doc5", "Neural ranking models combine deep learning with retrieval."),
]

index = BM25Index(k1=1.5, b=0.75)
for doc_id, text in corpus:
    index.add_document(doc_id, text)
index.build()

for doc_id, score in index.search("neural network search", k=3):
    print("{}: {:.4f}".format(doc_id, score))
```

In a real system you would swap that tiny plural rule for a proper stemmer (like Porter or Snowball) or lemmatizer—but even this makes clear why text preprocessing directly determines which documents enter the candidate pool.

---

## 4. Vocabulary Mismatch and Multi-Stage Ranking

### When Exact Terms Fail

Classical lexical matching runs into **vocabulary mismatch**. If a user searches `"car repair tutorial"` and a relevant document talks about `"automobile maintenance guide"`, exact term matching scores zero.

Over the past few decades, IR researchers tackled this gap in stages:

- **Query expansion & relevance feedback**: Rocchio's algorithm (1971) shifts the query vector toward terms appearing in known relevant documents, and **pseudo-relevance feedback** assumes the top-$$k$$ initial results are roughly relevant to expand the query automatically.
- **Latent Semantic Analysis (LSA)**: Deerwester et al. (1990) applied truncated SVD to the term-document matrix so synonyms appearing in similar contexts share latent dimensions.
- **Distributed embeddings**: **Word2Vec** (Mikolov et al., 2013) and **GloVe** (Pennington et al., 2014) moved that idea to large corpora. **Word Mover's Distance** (Kusner et al., 2015) even scores documents by the minimum "earth-mover" distance needed to transport query word embeddings to document word embeddings.
- **Early neural ranking**: Models like **DSSM** (Huang et al., 2013) learned deep semantic vector representations from click logs, while **DRMM** (Guo et al., 2016) emphasized that ad-hoc retrieval still cares about exact *interaction histograms* between query and document terms—not just compressing a whole document into one generic vector.

### Multi-Stage Search and Learning to Rank (LTR)

Web-scale search engines combine fast lexical retrieval with richer feature-based ranking in a cascade:

1. **Candidate generation**: Pull the top-1,000 documents quickly using the inverted index and BM25.
2. **Feature extraction**: Compute query-document signals (BM25, TF-IDF, phrase/title matches), document signals (**PageRank**, freshness, authority), and click/engagement features.
3. **Learning to Rank (LTR)**: Train a supervised model—such as **RankNet** (Burges et al., 2005), **LambdaRank** (Burges et al., 2006), or **LambdaMART** (Wu et al., 2010)—to optimize ranking metrics like nDCG over the top candidates.

```mermaid
flowchart LR
    Query["User Query"] --> Index["Inverted Index + BM25"]
    Index -->|"Top-1000"| Features["Feature Extraction (BM25, PageRank, clicks)"]
    Features --> LTR["Learning to Rank (LambdaMART)"]
    LTR -->|"Top-10"| Results["Ranked Results"]
```

Splitting retrieval from ranking solves the latency problem: an expensive gradient-boosted tree or neural scorer only runs on a few hundred candidates instead of millions of documents.

---

## 5. Evaluating Retrieval Quality

Building a ranking function is only half the problem; you also need metrics that reflect what users actually care about at the top of the page.

| Metric | Formula | What It Measures |
| :--- | :--- | :--- |
| **Precision@$$k$$** | $$\dfrac{\text{relevant in top-}k}{k}$$ | Fraction of top-$$k$$ results that are relevant |
| **Recall@$$k$$** | $$\dfrac{\text{relevant in top-}k}{\text{total relevant}}$$ | Fraction of all relevant docs recovered in top-$$k$$ |
| **MRR** | $$\dfrac{1}{\lvert Q \rvert} \sum_{i=1}^{\lvert Q \rvert} \dfrac{1}{\text{rank}_i}$$ | How high the *first* relevant result appears |
| **nDCG@$$k$$** | $$\dfrac{\text{DCG}@k}{\text{IDCG}@k}$$, where $$\text{DCG}@k = \sum_{i=1}^{k} \dfrac{2^{\text{rel}_i} - 1}{\log_2(i+1)}$$ | Graded relevance with a logarithmic position discount |

**Mean Average Precision (MAP)** averages precision across every rank where a relevant document appears (binary relevance), while **nDCG@$$k$$** handles graded judgments (e.g., irrelevant = `0`, partially relevant = `1`, highly relevant = `2`) and heavily rewards putting the best documents at ranks 1–3.

```mermaid
flowchart LR
    Queries["Test Queries + Docs"] --> System["Retrieval System"]
    System --> Judgments["Human Relevance Judgments"]
    Judgments --> Metrics["Precision@k · Recall@k · MRR · nDCG@k"]
    Metrics -.->|"Tune k1, b, features"| System
```

In practice, offline Cranfield/TREC evaluation catches big regressions before launch, while online **A/B tests** and **interleaving** measure whether users actually click, read, and stay satisfied.

---

## 6. Open Questions From My Notes

As much as classic IR feels battle-tested, a few tensions stand out:

- **Lexical precision vs. semantic recall**: Exact BM25 matching handles rare product codes and proper nouns effortlessly, whereas dense representations like Word2Vec or DSSM smooth over vocabulary mismatch. Finding clean ways to combine both without blowing up latency remains central.
- **Document length and structure**: Titles, anchors, passages, and body text carry very different signal strengths than a single flat bag of words.
- **Closing the feedback loop**: Real click logs are full of **position bias** (users click rank 1 even when rank 3 is better), so feeding raw clicks straight into Learning to Rank requires care.

---

## References

- Bush, V. (1945). ["As We May Think."](https://www.theatlantic.com/magazine/archive/1945/07/as-we-may-think/303881/) *The Atlantic Monthly*.
- Rocchio, J. J. (1971). "Relevance Feedback in Information Retrieval." In [*The SMART Retrieval System*](https://archive.org/details/smartretrievalsy0000salt).
- Salton, G., Wong, A., & Yang, C. S. (1975). ["A Vector Space Model for Automatic Indexing."](https://doi.org/10.1145/361219.361220) *Communications of the ACM*.
- Robertson, S. E., & Spärck Jones, K. (1976). ["Relevance Weighting of Search Terms."](https://doi.org/10.1002/asi.4630270302) *Journal of the American Society for Information Science*.
- Deerwester, S., et al. (1990). ["Indexing by Latent Semantic Analysis."](https://doi.org/10.1002/(SICI)1097-4571(199009)41:6%3C391::AID-ASI1%3E3.0.CO;2-9) *JASIS*.
- Page, L., Brin, S., Motwani, R., & Winograd, T. (1999). ["The PageRank Citation Ranking: Bringing Order to the Web."](http://ilpubs.stanford.edu:8090/422/) Stanford InfoLab.
- Burges, C., et al. (2005). ["Learning to Rank Using Gradient Descent"](https://doi.org/10.1145/1102351.1102363) (RankNet). *ICML*.
- Burges, C., Ragno, R., & Le, Q. (2006). ["Learning to Rank with Nonsmooth Cost Functions"](https://proceedings.neurips.cc/paper/2006/hash/af44c4c56f385c43f2529f9b1b018f6a-Abstract.html) (LambdaRank). *NIPS*.
- Manning, C. D., Raghavan, P., & Schütze, H. (2008). [*Introduction to Information Retrieval*](https://nlp.stanford.edu/IR-book/). Cambridge University Press.
- Croft, W. B., Metzler, D., & Strohman, T. (2009). [*Search Engines: Information Retrieval in Practice*](https://ciir.cs.umass.edu/irbook/). Addison-Wesley.
- Wu, Q., Burges, C. J. C., Svore, K. M., & Gao, J. (2010). ["Adapting Boosting for Information Retrieval Measures"](https://doi.org/10.1007/s10791-009-9112-1) (LambdaMART). *Information Retrieval*.
- Mikolov, T., Chen, K., Corrado, G., & Dean, J. (2013). ["Efficient Estimation of Word Representations in Vector Space"](https://arxiv.org/abs/1301.3781) (Word2Vec). arXiv:1301.3781.
- Huang, P.-S., et al. (2013). ["Learning Deep Structured Semantic Models for Web Search using Clickthrough Data"](https://doi.org/10.1145/2505515.2505665) (DSSM). *CIKM*.
- Pennington, J., Socher, R., & Manning, C. D. (2014). ["GloVe: Global Vectors for Word Representation."](https://aclanthology.org/D14-1162/) *EMNLP*.
- Kusner, M. J., et al. (2015). ["From Word Embeddings To Document Distances"](https://proceedings.mlr.press/v37/kusnerb15.html) (WMD). *ICML*.
- Guo, J., Fan, Y., Ai, Q., & Croft, W. B. (2016). ["A Deep Relevance Matching Model for Ad-hoc Retrieval"](https://doi.org/10.1145/2983323.2983769) (DRMM). *CIKM*.
