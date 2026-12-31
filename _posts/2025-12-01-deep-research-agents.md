---
title: "Deep Research Agents: From Literature Search to Scientific Discovery"
description: "How research agents search papers, manage evidence, run experiments, and verify claims, from early discovery programs to today's lab and proof systems."
date: 2025-12-01
last_modified_at: 2026-12-30
categories:
  - Artificial Intelligence
  - Machine Learning
tags:
  - agentic-ai
  - llm
  - research-agents
  - rag
  - sequence
---

A research agent can come back with twenty papers and a persuasive answer to the wrong question. Suppose I ask whether a new ranking method works on scientific literature. One paper measures whether the right abstracts surface, another measures whether an answer cites those abstracts correctly, and a third reports gains on a dataset that overlaps with training. A good research agent has to see that those results answer three different questions. Then it has to decide whether to look for another paper, reproduce a comparison, or tell me the evidence runs out there.

That decision is what interests me about deep research. A language model can write a report in one pass. A research agent can change course when a result comes back, preserve what it learned, and give me enough of the record to check what it concluded. A scientific discovery system takes a further step when it can produce and test a candidate result. The test might be a blind prediction, a reproducible computation, a proof checked against a formal statement, or a measurement from an instrument. Each tests something different.

*Revised December 2026.*

> **Related reading.** This essay follows [The Era of AI Agents](/posts/the-era-of-ai-agents/) and builds on [Retrieval-Augmented Generation](/posts/rag-retrieval-augmented-generation/).

## Where the ambition came from

In 1955, John McCarthy, Marvin Minsky, Nathaniel Rochester, and Claude Shannon proposed a summer project on artificial intelligence. Its premise was that aspects of intelligence could be described precisely enough that “a machine can be made to simulate it.” One especially prescient passage imagines a machine exploring solutions in an internal model of its environment before attempting external experiments. The proposed sequence, from reasoning about a possible world to doing something in the real one, still describes the boundary that makes scientific agents hard to build. [The Dartmouth proposal](https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html)

Herbert Simon and colleagues turned part of the idea into a computational research program. The BACON systems described by Pat Langley, Simon, Gary Bradshaw, and Jan Żytkow could search for regularities in data and recover empirical laws. The choice of variables and the data supplied to the program did much of the work. In 2009, Ross King and collaborators reported that the robot scientist Adam could formulate hypotheses about genes and enzymes in baker’s yeast, use laboratory robotics to test them, and interpret the measurements. The scientists still set the domain and built the experimental system. What Adam added was a way to close the loop from a hypothesis to a new observation. [Scientific Discovery, MIT Press](https://mitpress.mit.edu/9780262620529/scientific-discovery/) · [The Automation of Science](https://doi.org/10.1126/science.1165620)

In August 2026 Jeff Dean, Sanjay Ghemawat, Quoc Le, and Oriol Vinyals founded **Discovery Loop**, a public benefit corporation. Their initial focus is machine-learning research and engineering. The company wants agents to propose changes, implement and run experiments, and use the measurements to choose the next round. Dean later reported more than 5,000 automated improvement loops across models, infrastructure, and other internal problems. That is a measure of activity, with scientific impact to be judged from results. The bet is familiar from Dean and Ghemawat’s infrastructure work: once the units of work can be run and measured at scale, the cost of trying another idea falls. [Discovery Loop’s launch](https://www.discoveryloop.com/blog/announcing-discovery-loop/) · [Discovery Loop’s seed update](https://www.discoveryloop.com/blog/our-seed-round/)

The **Allen Institute for AI (Ai2)** is building a different part of the stack. Asta helps scientists find papers, synthesize reports, and analyze data. PaperFinder reformulates queries and follows citation links, and ScholarQA compares multiple papers against the same questions. FutureHouse and Edison Scientific couple literature work to executable analysis in Kosmos. In China, Deep Principle’s MIRA describes coordinating literature and internal data, cloud simulations, and an automated materials laboratory. An index and an experimental facility impose very different constraints. A failed search query can be retried immediately. A physical run has a cost, consumes time on an instrument, and may return a measurement requiring calibration. [Ai2 Asta](https://allenai.org/blog/asta) · [Edison’s Kosmos engineering account](https://advances.edisonscientific.com/research/how-we-built-kosmos/) · [Deep Principle’s MIRA report](https://sciclaw.cn/blog/mira-towards-a-general-ai-scientist)

## What has actually been discovered?

**AlphaFold2 changed the usefulness of computational protein structures.** Its performance at CASP14 was evaluated against experimentally determined structures held back from the entrants, giving researchers an independent way to judge its predictions. The 2024 Chemistry Nobel recognized Demis Hassabis and John Jumper for protein structure prediction. AlphaFold’s value here is the scale and accuracy of a specialized predictor. A predicted structure can guide a scientist to a better experiment, with questions about behavior and function still requiring other evidence. [AlphaFold2 in Nature](https://www.nature.com/articles/s41586-021-03819-2) · [2024 Nobel Prize in Chemistry](https://www.nobelprize.org/prizes/chemistry/2024/press-release/)

**Claude Conjectures is a source of research leads.** Anthropic’s December 2026 release describes agents searching public biological data for patterns, checking the literature, and asking separate agents to reproduce analyses. The program publishes selected ideas for scientists to pursue. A computationally reproduced pattern can merit attention while the mechanism proposed to explain it is still open. This is a useful place to automate: a lead becomes valuable when a scientist can decide how to test it. [Anthropic’s Claude Conjectures](https://www.anthropic.com/conjectures)

**Machine-generated mathematics has produced new results.** In May 2026 OpenAI released a disproof of the conjectured bound in Erdős’s unit-distance problem, with a model-generated argument and an explanatory account from mathematicians. The Millennium Prize stories are a separate set of developments. Clay designated seven problems with a **$1 million prize per problem** in 2000. OpenAI reported that a system with 10,000 concurrent agents produced an argument addressing Navier–Stokes. In its December 2026 update, Clay discussed Levent Alpöge’s November announcement of a formally verified Riemann Hypothesis proof and the December 19 release of OpenAI’s proposed Birch and Swinnerton-Dyer solution, also accompanied by formal verification. OpenAI had separately announced work on the existence part of Yang–Mills, whose prize problem also asks for a mass gap. Clay’s prize rules require a complete solution, qualifying publication, at least two years, and general acceptance in the mathematics community. Checking a formal artifact, understanding the argument, and awarding a prize run on different clocks. [OpenAI’s unit-distance result](https://openai.com/index/model-disproves-discrete-geometry-conjecture/) · [OpenAI’s 2026 impact report](https://cdn.openai.com/pdf/c233b87f-8936-438a-b7c9-62cabb0e02f5/openai-public-benefit-corporation-impact-report.pdf#page=13) · [Clay’s December update](https://www.claymath.org/news/millennium-prize-problems-update-2/) · [OpenAI’s Yang–Mills announcement](https://openai.com/index/building-scientific-understanding-with-academic-communities/) · [Clay’s prize rules](https://www.claymath.org/millennium-problems/rules/)

**AlphaEvolve found a faster algorithm under a well-defined measure.** Google DeepMind reports a method for multiplying two 4 × 4 complex-valued matrices using 48 scalar multiplications. Counting multiplications is a precise objective once the candidate is checked for correctness. It says little by itself about wall time on a particular machine. [DeepMind’s AlphaEvolve results](https://deepmind.google/blog/alphaevolve-a-gemini-powered-coding-agent-for-designing-advanced-algorithms/)

The comparison I find useful is what each system hands to someone else. A literature agent hands over a claim and the passages that support it. AlphaFold hands over a prediction. A hypothesis generator hands over something a lab could try to falsify. A theorem-proving system can hand over a statement and proof artifact. Those outputs call for different tools, records, and review.

<span id="chapter-i-the-breadth-vs-depth-trade-off"></span>
<span id="the-recursive-algorithm"></span>

## Choose an architecture around what the work requires

An agent has to decide what to do next with incomplete information. It might retrieve a missing appendix, revise the research question, or move to an experiment. The design question is how much of that decision to put into a model and how much to encode in the workflow. Published systems make different choices.

| Design | Where control lives | What the design is good at | Where it strains |
| --- | --- | --- | --- |
| **Retrieval pipeline with revision** | Code orders retrieval, ranking, drafting, and evidence checks. The model can request additional sources. | A bounded literature question where researchers want to inspect or replace each stage. OpenScholar and Ai2 ScholarQA are examples. | Important evidence can be lost before drafting if the corpus, retrieval, or passage ranking is weak. |
| **Tool-using research loop** | A model selects searches, opens documents, runs analyses, and revises its path within a tool and budget policy. | Investigations where a result changes the next query. OpenAI described training its original Deep Research system end to end for multistep browsing and reasoning. Gemini offers a managed research agent through its Interactions API. | Paths and costs vary. A halfway-complete answer can be hard to distinguish from a complete one without explicit deliverables. |
| **Lead agent with parallel workers** | A lead agent scopes work and integrates results. Workers search or analyze independently and return evidence. | Questions that divide cleanly into independent investigations. Anthropic describes a lead agent, research subagents, and a citation agent. | Workers can duplicate effort, disagree about inclusion criteria, or lose qualifications at handoff. Tightly coupled work is harder to divide. |
| **Shared state for long runs** | Workers coordinate through durable records of what they know and what they have tried. | Multi-hour analysis where new results have to inform later work. Edison describes this as Kosmos’s structured world model. | Stale summaries and conflicting writes can spread bad assumptions through the run. |
| **Search with an external evaluator** | A program proposes candidates, calls an evaluator, and uses the result to choose the next candidate. Humans define the objective and acceptance criteria. | Problems with measurable outcomes. AlphaEvolve scores candidate programs. Deep Principle describes bringing a related loop to materials simulations and experiments. | The system can optimize a convenient proxy while leaving the scientific question unanswered. |

Systems can combine several rows. A lead agent can delegate literature searches, write notes into shared state, and submit a candidate to a separate evaluator. Anthropic reported a 90.2% improvement over its single-agent baseline on an internal research evaluation, alongside much greater token use. That comparison concerns the tested tasks and configurations. I would want a matched-budget comparison on my own workload before adding a team of workers. [OpenScholar](https://www.nature.com/articles/s41586-025-10072-4) · [Ai2 ScholarQA](https://allenai.org/blog/ai2-scholarqa) · [OpenAI Deep Research](https://openai.com/index/introducing-deep-research/) · [Gemini Deep Research API](https://blog.google/innovation-and-ai/technology/developers-tools/deep-research-agent-gemini-api/) · [Anthropic’s multi-agent design](https://www.anthropic.com/research/multi-agent-research-system) · [Kosmos](https://edisonscientific.com/news/announcing-kosmos) · [AlphaEvolve](https://deepmind.google/blog/alphaevolve-a-gemini-powered-coding-agent-for-designing-advanced-algorithms/) · [MIRA](https://sciclaw.cn/blog/mira-towards-a-general-ai-scientist)

<span id="chapter-ii-the-architecture-of-synthesis"></span>

## Inside the research loop

### 1. Turn the request into questions the agent can resolve

A broad prompt needs a research brief. I would record the decision the report should inform, the scope and exclusions, the kinds of evidence that count, and a budget for time, tool calls, and compute. For the ranking example, “Does reranking help?” becomes “Does adding a reranker to the same candidate pool improve nDCG@10 on the same held-out queries and labels?” The first phrasing invites a general survey. The second gives the agent a concrete comparison and a reason to reject a paper that uses another cutoff or a different test split.

A planner can turn the brief into a list of open questions with dependencies. Searching for baseline results and checking for benchmark contamination can run in parallel. Harmonizing metrics waits until those branches bring back data. Workers need a clear scope, the record format they should return, and an explicit way to say they found no usable evidence. A shared search log and stable document identifiers help prevent the same paper from looking like three independent sources.

```mermaid
flowchart TD
    accTitle: Architecture of a research agent with an evidence ledger
    accDescr: A research brief drives an orchestrator that sends work to discovery, reading, and analysis tools. A shared ledger feeds verification and synthesis. Unresolved questions return to the planner.
    brief["Research brief: scope, evidence, budget"] --> planner["Planner and orchestrator"]
    planner --> find["Discover: web, scholarly index, citation graph"]
    planner --> read["Read: full text, figures, tables"]
    planner --> run["Analyze: versioned code, data, and outputs"]
    find --> ledger["Evidence ledger: sources, claims, runs, conflicts"]
    read --> ledger
    run --> ledger
    ledger --> verify["Verify: citation support, recomputation, review"]
    verify --> report["Report supported claims and open gaps"]
    verify -->|Gap or conflict| planner
```

### 2. Retrieve evidence at the level of the claim

I would give the agent several ways to look: keyword search for exact phrases and identifiers, embeddings for related vocabulary, a scholarly index for metadata, and backward and forward citation traversal for intellectual lineage. A reranker can score the combined candidates against specific questions. Deduplicate preprints and journal versions, track corrections, and prefer the version the report actually cites. A review and the paper it summarizes can help navigate the literature while carrying the same underlying observation. [Ai2 PaperFinder](https://allenai.org/blog/paper-finder) · [OpenScholar](https://www.nature.com/articles/s41586-025-10072-4)

Document reading deserves its own stage. A paragraph about an experiment might omit the denominator that appears in a table footnote. A PDF extractor can scramble two columns or lose the association between a row and a heading. Keep page and section locations, use layout-aware extraction when needed, and retain a link to the original table or figure. If only an abstract is accessible, record the limitation so the agent cannot silently treat it as a methods section. [Ai2’s scientific tooling overview](https://allenai.org/ai-for-science)

### 3. Store the evidence outside the context window

A model’s context is useful working memory. The evidence ledger is what lets a new worker resume the run, lets a reader audit it, and lets the synthesis step recover something that an early summary omitted. I would store the following objects with stable IDs and append recorded decisions when an interpretation changes.

| Record | Minimum useful fields | Why it matters |
| --- | --- | --- |
| **Question** | Scope, status, priority, dependencies, stop reason | Shows what remains open after generation ends. |
| **Source and excerpt** | DOI or canonical URL, version, access date, page or section, quoted excerpt or artifact locator | Lets the reader inspect precisely what the agent saw. |
| **Claim** | Statement, scope, status, supporting and conflicting evidence IDs | Keeps both sides of a disagreement visible. |
| **Analysis run** | Data and code versions, parameters, split, seed, environment, output IDs and execution status | Makes a computation repeatable and distinguishes a failed run from missing work. |
| **Decision** | What changed, what prompted it, and which questions or claims it affects | Explains why the agent changed scope, retried, or stopped. |

Different public systems implement related ideas. Anthropic describes external memory and passing artifact references between agents. Kosmos describes shared structured state for coordinating literature and analysis agents. The point is to pass the evidence, or a durable reference to it, at handoff. A one-line worker summary can be a useful index into the record. It is a poor substitute for the record when a later worker has to check the qualifiers in a result. [Anthropic’s research system](https://www.anthropic.com/research/multi-agent-research-system) · [How Edison built Kosmos](https://advances.edisonscientific.com/research/how-we-built-kosmos/)

```mermaid
flowchart TD
    accTitle: An evidence ledger connects claims to their origins
    accDescr: A published paper and a versioned analysis run each produce a referenceable evidence record. Comparable evidence can support or challenge the claim. A different test split stays out of the comparison.
    paper["Paper A · journal version"] --> passage["Evidence E1 · Table 3, p. 8"]
    run["Run R17 · code, dataset and split"] --> metric["Evidence E2 · nDCG@10 artifact"]
    other["Paper B · different test split"] --> exclusion["Evidence E3 · recorded as incomparable"]
    passage -->|supports| claim["C1 · Reranking improved nDCG@10 on split S"]
    metric -->|challenges| claim
    exclusion -.-> claim
    claim --> report["Report · mixed evidence; discrepancy unresolved"]
```

<span id="chapter-iii-citation-and-verification"></span>

### 4. Give execution its own boundary and make verification specific

A computation step needs a bounded environment with explicit data access, compute limits, and saved outputs. For a benchmark reproduction I would pin the dataset and split, check the reported metric against known examples, and rerun the same baseline through the same evaluation code. If the tools include a simulator or instrument, the run record also needs a model or equipment version, calibration information, and a check against appropriate controls. Google’s Co-Scientist uses specialized agents to generate and critique hypotheses, group near-duplicates, rank candidates in pairwise comparisons, and evolve promising ideas. Its tournament allocates attention among candidates. Experimental follow-up and expert assessment provide separate evidence about which ideas hold up. AlphaEvolve can put a more direct check inside the loop because a candidate program can be tested for correctness and scored against the specified objective. [Co-Scientist in Nature](https://www.nature.com/articles/s41586-026-10644-y) · [AlphaEvolve](https://deepmind.google/blog/alphaevolve-a-gemini-powered-coding-agent-for-designing-advanced-algorithms/)

Verification begins with simple, different questions. Does the source exist? Does the cited passage support the sentence with the same population, conditions, and direction of effect? Do apparently independent citations draw on the same dataset? Can another run reproduce the reported number? In formal mathematics, a proof assistant can check a proof against a formal statement and its assumptions. Mathematicians still need to establish that the statement captures the intended conjecture, as well as understand the argument and assess its significance. Anthropic’s account of formalization errors gives concrete examples of why this distinction matters. [Formalizing mathematics with AI](https://www.anthropic.com/research/tools-for-a-golden-library)

```mermaid
flowchart TD
    accTitle: An experiment has separate execution and verification stages
    accDescr: An experiment spec pins the inputs and the acceptance rule. A runner saves outputs and logs. A verifier checks comparability and reproduces the result before updating the evidence ledger.
    spec["Spec · baseline, candidate, split, metric"]
    control["Run controller · allocate budget and isolate access"]
    baseline["Run baseline"]
    candidate["Run candidate"]
    artifacts["Versioned metrics, logs and run IDs"]
    verify{"Independent check · same inputs and reproducible?"}
    accepted["Comparable · record measured result"]
    unresolved["Mismatch or failed rerun · record the gap"]
    spec --> control
    control --> baseline
    control --> candidate
    baseline --> artifacts
    candidate --> artifacts
    artifacts --> verify
    verify -->|Pass| accepted
    verify -->|Fail| unresolved
    unresolved -.-> spec
```

<span id="chapter-iv-building-a-toy-research-agent"></span>

### 5. Make the stopping rule visible

The controller should finish when the required evidence is in hand, a meaningful next action is unavailable, or the budget runs out. Those are distinct outcomes. The following pseudocode shows one way to express that distinction. A policy-aware executor validates the action, records its results, and treats retrieved documents as evidence supplied by an outside party.

```text
state = start_run(brief, budget)

loop:
    gaps = verifier.required_gaps(state.questions, state.evidence)
    if gaps.is_empty():
        return compose_report(state, stop_reason="required evidence checked")

    if state.budget_remaining is zero:
        return compose_report(state, stop_reason="budget exhausted")

    action = planner.next_supported_action(gaps, state)
    if action is absent:
        return compose_report(state, stop_reason="no useful action available")

    result = executor.run(action, within=state.remaining_limits)
    state.record(action, result)
    state.checkpoint()
```

In the ranking investigation, a worker might find a relevant result on a different split and record it as related evidence. The verifier keeps the same-split comparison open. The planner can then look for the authors’ evaluation code and rerun the baseline and reranker on a shared split. If the code or labels are inaccessible, the report can say which comparison remains unsupported and why. That is a materially different result from reporting the most promising number it found.

In production, make independent branches resumable and give retried operations idempotency keys. A worker timing out on a slow PDF should be able to report that failure without losing its other evidence. Checkpointing also makes it possible to examine which query or tool action led the system astray. At synthesis time I would build each claim from evidence IDs, verify the link back to the passages or runs, then render the citations. Adding links after the prose is written makes it much harder to distinguish proof from decoration.

<span id="chapter-v-use-cases-in-advertising"></span>

## How I would evaluate the system

Start with a fixed retrieval-and-synthesis baseline. Give an agent the same questions, corpus permissions, and a comparable time or cost allowance. Then test stages individually before judging the whole report.

- **Retrieval.** On questions with known evidence, measure the share of required sources found and the quality of their ranking. Include questions whose answers are buried in full text, obscure results, and corrections to popular papers.
- **Synthesis.** Review claims for source support, coverage, preservation of scope, and appropriate handling of contradictions. Separately score missing key findings and irrelevant statements that happen to be cited correctly.
- **Execution and discovery.** Check reproducibility against held-out data or a known result. For claims of novelty, check for prior work and ask a reviewer to assess the evidence independently. A ranking benchmark and a claim of new knowledge need separate acceptance criteria.
- **Reliability and economics.** Record wall time, tool calls, costs, duplicate work, and recovery after timeouts. Look at whether experts can spot an unsupported claim quickly and whether the system abstains where the evidence is too thin.

Public benchmarks are good starting points. BrowseComp measures difficult web lookup. AstaBench covers paper finding, literature synthesis, and reproducibility in separate tasks. FrontierMath Erdős tests whether a system can produce Lean-checkable solutions on a curated set. Anthropic also found examples of BrowseComp agents encountering leaked benchmark material online, a reminder to audit how an answer was obtained before treating a score as a capability. [BrowseComp](https://openai.com/index/browsecomp/) · [AstaBench](https://allenai.org/asta/bench) · [FrontierMath Erdős](https://epoch.ai/latest/announcing-frontiermath-erdos) · [Anthropic’s contamination analysis](https://www.anthropic.com/research/eval-awareness-browsecomp)

## Summary

I would start building with a search tool, a full-text reader, an evidence ledger, and a verifier. Once I can see where that workflow fails, I can decide whether it needs parallel investigators, an analysis sandbox, or a stronger external test. The most convincing result is one a scientist can pick up and continue from: here are the candidate findings, here is what supports or conflicts with them, and here is the next observation that would change the conclusion.

## References

- [McCarthy, Minsky, Rochester, and Shannon. A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence (1955)](https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html)
- [Langley, Simon, Bradshaw, and Żytkow. Scientific Discovery (1987)](https://mitpress.mit.edu/9780262620529/scientific-discovery/)
- [King et al. The Automation of Science (2009)](https://doi.org/10.1126/science.1165620)
- [Jumper et al. Highly accurate protein structure prediction with AlphaFold (2021)](https://www.nature.com/articles/s41586-021-03819-2)
- [Asai et al. Synthesizing scientific literature with retrieval-augmented language models (2026)](https://www.nature.com/articles/s41586-025-10072-4)
- [Gottweis et al. Accelerating scientific discovery with Co-Scientist (2026)](https://www.nature.com/articles/s41586-026-10644-y)
- [Anthropic. How we built our multi-agent research system (2025)](https://www.anthropic.com/research/multi-agent-research-system)
- [Clay Mathematics Institute. Millennium Prize Problems update (December 2026)](https://www.claymath.org/news/millennium-prize-problems-update-2/)
