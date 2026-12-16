# Phase, layer and milestone explanations, plus source registry (build spec)

ChatGPT chat (17), 14 Dec 2026, dev SHA a82a7dd. This is the content for the "Why this phase?" and "How this roadmap is ordered" panels, and for the milestone cards.

**Wording guardrail:** never write that Stanford, Google, CMU, FSDL, NIST or ISO "validate this roadmap". They support selected concepts and practices. The sequence, grouping, phase boundaries and role mapping are the roadmap's own design decisions (E4), supported by its prerequisite graph (SRC-00).

**Phase numbers describe the learning architecture, not calendar blocks.** Phases 2–4 may overlap wherever the prerequisite graph allows.

## Prerequisite records completed in this pass (append to the prereqs files)
```
PM-01>PM-16 | HARD | knowledge | Enterprise product management requires product lifecycle, value, feasibility and viability reasoning. | high
GV-10>PM-16 | HARD | knowledge | The architecture and questionnaire must specify personal-data flows, retention, deletion, residency and access controls. | high
GV-07>PM-19 | HARD | knowledge | The transformation plan must align adoption tiers and governance checkpoints with an operating model and decision rights. | high
AI-03>AI-02 | HARD | capability | The fresh-clone, pull-request and CI exercise requires Git and terminal collaboration skills. | high
SF-02>AI-11 | HARD | knowledge | The pipeline design must identify source ownership, data quality, lineage, retention and where personal data enters. | high
AI-06>AI-17 | HARD | knowledge | The inference exercise compares provider API behaviour and parameters, requiring request/response understanding. | med
AI-20>AI-18 | HARD | artifact | Model selection compares candidates in an application context with routing, validation and measured behaviour. | high
AI-22>AI-18 | HARD | knowledge | The adaptation decision compares prompting, RAG and fine-tuning using an actual retrieval design. | high
AI-12>AI-21 | HARD | knowledge | Embedding similarity and vector search require dot-product, cosine similarity and vector-shape intuition. | high
AI-21>AI-22 | HARD | capability | The RAG build requires working knowledge of keyword, dense and hybrid retrieval and their failure modes. | high
SF-02>AI-22 | HARD | knowledge | The RAG architecture must enforce source fitness, provenance, tenant boundaries and data-access rules. | high
SF-03>AI-22 | HARD | knowledge | The RAG design must enforce role and tenant permissions across retrievers, indexes and document sources. | high
AI-19>AI-22 | HARD | capability | The RAG assistant must control instructions and context, including token budgets and context failure modes. | high
AI-22>AI-23 | HARD | knowledge | Advanced retrieval decisions require understanding where plain RAG succeeds and fails. | high
AI-24>AI-23 | HARD | knowledge | Comparing with agentic retrieval requires understanding agent loops, tool use, state and stop conditions. | med
AI-24>AI-25 | HARD | artifact | The multi-agent exercise explicitly extends the AI-24 agent into an orchestrator-worker implementation. | high
AI-26>PM-04 | REC | Adds MCP and agent-channel context to build-buy-partner choices.
AI-18>PM-04 | REC | Adds model adaptation and provider-selection context to capability sourcing.
AI-17>PM-08 | REC | Improves requirements for model variability, effort settings and failure behaviour.
AI-19>PM-08 | REC | Adds prompt and context constraints to testable behaviour requirements.
AI-31>PM-08 | REC | Adds structured agent-assisted specification and review practices.
EV-02>PM-13 | REC | Adds interval and repeated-run reasoning to experiment interpretation.
AI-13>PM-14 | REC | Adds classical ML feasibility and model-cost comparison context.
EV-16>PM-17 | REC | Adds release-gate and residual-risk evidence to lifecycle decisions.
EV-14>PM-17 | REC | Adds failure taxonomy and root-cause evidence to model-change reviews.
GV-08>PM-17 | REC | Adds lifecycle-control and evidence requirements to model operations.
GV-13>PM-20 | REC | Adds vendor assurance and contractual risk context to provider strategy.
EV-04>PM-20 | REC | Adds dataset provenance and evaluation-set integrity to model comparisons.
AI-01>AI-08 | REC | Adds programming context for understanding database scripts and application data.
AI-08>AI-10 | REC | Adds SQL and relational concepts for joining and validating tabular data.
EV-02>AI-18 | REC | Adds statistical confidence to candidate-model comparisons.
AI-19>AI-20 | REC | Adds prompt and context practices to application behaviour and failure handling.
SF-08>AI-20 | REC | Adds LLM and agent fundamentals to application architecture decisions.
```

## The six phases
| Phase | Objective | Exit capabilities | Why its competencies sit here | Decision type · confidence | What would change it | Evidence |
|---|---|---|---|---|---|---|
| **1 Foundations** | Build enough programming, software, product and AI literacy to reason about an AI feature and direct simple technical work. Entry: no programming assumed. | Write, read, run and explain a small Python program · Git and terminal for collaboration and review · HTTP/API and relational database concepts · explain software vs ML vs LLMs vs agents · frame a product problem with basic quality and responsible-AI requirements | Shared prerequisites for later work, not a claim of being an engineer or PM. Measurement and responsible-AI principles come early so learners ask "does it work?" and "is it acceptable?" before building consequential systems. | Mixed · high | A later competency proves completable without one of these; tools change; learner data shows overload (then split) | SRC-00, 01, 02, 04, 05, 06 |
| **2 Data, ML literacy, first LLM apps** | Move from literacy to building and analysing small AI applications with measurable behaviour. | Assess data quality, provenance and fitness · basic statistics and ML reasoning about performance · an LLM app with structured outputs, tools, error handling and logging · improve prompts against a fixed evaluation set · basic failure analysis | A complete but bounded workflow (data, model, app, evaluation, product). ML is literacy-level, not an ML degree. | Mixed · high | Learners can't build the first app without more backend skills; ML is too deep for the target roles; model APIs change materially | SRC-00, 03, 04, 05, 07 |
| **3 Deep learning, retrieval, RAG** | Understand modern neural model foundations; build retrieval-grounded systems with measured quality and controls. | Neural-net, transformer and embedding concepts at product-technical level · compare keyword, dense and hybrid retrieval · RAG with citations, permissions and deletion · evaluation plan plus versioned dataset · requirements, privacy, security and outcomes for an AI feature | Architectural depth after a working app exists. Evaluation design, security, privacy and regulation deepen alongside RAG because the system now handles real documents and tenants. Culminates in the knowledge-assistant project. | Mixed · high | The RAG project proves completable without a foundation; retrieval architectures change; projects show privacy or security must come earlier | SRC-00, 03, 04, 05, 06, 07 |
| **4 Agents and evaluation depth** | Build controlled agents; prove behaviour through deeper evaluation, adversarial testing and human-AI collaboration evidence. | Agent loops with tools, state, limits and recovery · when multi-agent is (not) justified · MCP integrations with scoped permissions · evaluate end states, trajectories, tool calls, multi-turn and handoffs · calibrated judging, adversarial tests, evaluation ops | Agents add tool misuse, loops, state errors and unintended actions, so application skills combine with oversight, security and deeper evaluation. Evaluation isn't postponed; it gets harder. | Mixed · high | An agent competency proves learnable without the foundations; architectures or standards shift; learners can't evaluate agents reliably | SRC-00, 03, 05, 06, 07 |
| **5 Production and governance** | From working prototypes to systems that can be operated, monitored, changed, governed and supported. | Enterprise AI architecture and controls · track model, prompt, config and data versions · monitor quality, drift, reliability, latency and cost · evidence-based release, rollback and incident decisions · vendor assessment and lifecycle governance | From "can it work?" to "can an organisation run and control it over time?". Reflects the lifecycle orientation of the NIST AI RMF and ISO/IEC 5338. Governance doesn't *start* here; principles and early risk work come earlier. | Mixed · high | Production controls are needed earlier; the target role's ownership changes; lifecycle standards change | SRC-00, 05, 06, 08 |
| **6 Strategy, leadership, capstone** | Integrate product, technical, evaluation, commercial and governance evidence into organisation-level AI decisions. | Defend build-buy-partner and provider strategy · transformation plans with measurable outcomes · judge emerging capabilities without novelty bias · connect needs, strategy, feasibility, unit economics and residual risk · an evidence-backed enterprise proposal | Integration, not a final specialisation. Recommendations must trace to project evidence or labelled assumptions, and the learner must be able to recommend *against* AI. | Primarily judgement · medium-high | The capstone needs competencies not represented; target roles change; reviewers keep finding evidence gaps | SRC-00, 01, 02, 05, 06, 08 |

## The four layer stages
| Stage | Why it sits here | What it does NOT claim | Evidence |
|---|---|---|---|
| **1 Foundations** | Programming, software, data, quantitative reasoning and AI literacy are tools for understanding and reviewing later work. Product, measurement and responsible-AI principles come in early, connecting technical capability to product decisions from the start. | That everyone must become a professional engineer · that all ML maths must be mastered · that product, evaluation or governance must wait · that finishing courses proves competence | SRC-00 (graph), SRC-08 (CMU lifecycle), SRC-06 (Google MLCC), SRC-02/03/04 (learning methods, not sequence) |
| **2 Product ∥ Technical** | They run in parallel: product sets problem, users, value and acceptance; technical sets what can be built, how, its limits and costs. Each informs the other repeatedly. | That either must finish first · that an AI PM must implement everything · that product judgement replaces technical understanding | SRC-05 (Stanford MS&E 203 integrates discovery, prototyping and evaluation), SRC-06 (problem framing alongside ML), SRC-00 (two-way links) |
| **3 Applied** | Concepts become systems with observable behaviour: programs → LLM apps → retrieval → agents → enterprise architecture. Projects are integration checkpoints. | That every technology is mastered before a project · that coding agents remove the need to review · that a prototype is production-ready · that a project alone is a qualification | SRC-07 (FSDL), SRC-08 (CMU project integration), SRC-00 (project specs) |
| **4 Evaluation ∥ Governance** | Both grow more demanding as systems grow more capable. Evaluation asks "does it meet quality and reliability expectations?"; governance asks "are use, risks, controls, responsibilities and evidence acceptable?". Parallel across the lifecycle; introduced in phase 1 and deepened alongside complex systems. | That evaluation is end-stage testing · that governance is only legal compliance · that passing an evaluation proves safety for every use · that NIST or ISO prescribe this phase order | SRC-09 (NIST AI RMF), SRC-10 (ISO/IEC 5338), SRC-07 (FSDL), SRC-00 |

## The six milestone cards (final text from ChatGPT)
✅ **Decided 14 Dec 2026: (b) broader roles.** Merge the Applied AI, AI Evaluation, AI Governance and Transformation roles from `../roadmap-audit-2026-12-14-sequence.md` §1 under "explore" on each card. Original note: these cards now list **only Product Manager titles**, matching the PM-only ladder. The earlier agreed design ("one roadmap, several directions") also listed Applied AI, AI Evaluation, AI Governance and Transformation roles, labelled explore / build evidence for / demonstrated. Choose: **(a)** keep PM-only, or **(b)** add the broader roles under "explore", as earlier agreed.

| # | Capability reached | Expanding into | Roles (explore · build evidence for · demonstrated) | Ladder |
|---|---|---|---|---|
| 1 Foundations | Explain basic AI behaviour, write and review small Python, use Git and APIs, reason about product value, set basic quality and responsible-use expectations | Owning a bounded AI feature and its delivery evidence | Explore: Associate PM, Product Analyst, AI Product Analyst · Build: AI PM · Demonstrated: programming, product framing, basic API and data work, reviewing small agent-assisted builds | 1 (early evidence toward 2) |
| 2 First AI apps | Direct and review a small LLM app; define behaviour; assess data fitness; measure prompt quality; explain failures | Owning a bounded AI feature from discovery to launch | Explore: AI Product Analyst, Associate AI PM, AI Application Analyst · Build: AI PM; AI PM (Quality/Evaluations) · Demonstrated: a working app, measured behaviour, failure analysis, requirements | 2 (toward 3) |
| 3 RAG | Specify and review a retrieval system; compare approaches; enforce permissions; design evaluation datasets; link tech choices to requirements | Complex AI features or a technical product domain | Explore: AI PM, AI Solutions/Product Analyst, AI Product Architect (product-facing) · Build: Senior AI PM; AI PM (Quality/Evaluation) · Demonstrated: a RAG system with measured retrieval and answer quality, access tests, a brief, failure analysis | 3 (toward 4/5) |
| 4 Agents and evaluation | Specify and review agent workflows, permissions, approvals and recovery; evaluate trajectories and multi-turn behaviour | Cross-functional agentic products, evaluation standards, quality systems | Explore: AI PM (Agentic), AI Evaluation PM, AI Quality Product Lead · Build: Senior AI PM, GPM AI, Staff AI PM · Demonstrated: an agent with enforced approvals, MCP, adversarial tests, an evaluation report | 4, 5 |
| 5 Production and governance | Connect architecture, monitoring, lifecycle controls, vendor risk, release and incidents into an operating approach | Multi-team, domain or portfolio leadership | Explore: AI Product Lead, AI Product Ops Lead, Responsible AI Product Lead, AI Platform Product Lead · Build: Director AI Product, Principal AI PM · Demonstrated: production decisions backed by monitoring, release, rollback, vendor and governance evidence | 6, 7 |
| 6 Strategy and capstone | Integrate customer evidence, strategy, architecture, evaluation, governance, economics and adoption into an investment proposal | Company-level AI strategy and portfolio accountability | Explore: Head of AI Product, VP Product (AI), AI Product and Transformation leadership · Build: VP / Head of AI Product · Demonstrated: an evidence-backed enterprise proposal (decision, provider strategy, financial model, governance, pilot, adoption) | 7, 8 |

**Ladder note:** after Senior AI PM the ladder splits into management and IC tracks (GPM ∥ Staff; Director ∥ Principal). The roadmap **does not** claim that phase 6 qualifies anyone for VP; the top rung needs an organisational track record and P&L accountability demonstrated on the job.

## Source registry (checked 14 Dec 2026)
| ID | Source | Level | URL | My check | Scope |
|---|---|---|---|---|---|
| SRC-00 | Roadmap curriculum and prerequisite graph | E1 (internal) | github.com/Shironigun/shironigun.github.io/blob/dev/src/content/roadmap/curriculum.json | — | Internal evidence, not external validation |
| SRC-01 | Roadmap career ladder | E1 (internal) | …/src/content/roadmap/ladder.json | — | Cross-company title mappings are approximate |
| SRC-02 | Dunlosky et al., "Improving Students' Learning With Effective Learning Techniques" (PSPI) | E2 | https://doi.org/10.1177/1529100612453266 | DOI | Supports practice testing and spacing; no curriculum sequence |
| SRC-03 | Cepeda et al., "Distributed Practice in Verbal Recall Tasks" (Psych. Bulletin) | E2 | https://doi.org/10.1037/0033-2909.132.3.354 | DOI | Spacing and retention; optimal spacing depends on retention interval |
| SRC-04 | Rowland, "The Effect of Testing Versus Restudy on Retention" (Psych. Bulletin) | E2 | https://doi.org/10.1037/a0037559 | DOI | Retrieval as a learning event; no topic order |
| SRC-05 | Stanford MS&E 203, Fall 2026 syllabus | E3 | https://web.stanford.edu/class/msande203/syllabus/ | ⚠️ **not re-verified**: server refused the connection from the browser pane | Integration of product, technical and evaluation work; not this sequence |
| SRC-06 | Google Machine Learning Crash Course | E3 | https://developers.google.com/machine-learning/crash-course | live (earlier) | ML foundations and framing; not deep ML for PMs |
| SRC-07 | Full Stack Deep Learning | E3 | https://fullstackdeeplearning.com/ | ✅ live | Integrated applied-AI practice |
| SRC-08 | CMU ECE, Software Engineering core courses | E3 | https://www.ece.cmu.edu/academics/ms-se/core-courses.html | ✅ live | Software lifecycle and engineering foundations |
| SRC-09 | NIST AI RMF 1.0 | E1 | https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10 | ✅ live. A **draft successor, SI RMF 2.0**, was released 9 Dec 2026 (comments to 8 Feb 2027) | Lifecycle-wide risk management; no phase order |
| SRC-10 | ISO/IEC 5338:2023 AI system life cycle processes | E1 | https://www.iso.org/standard/81118.html | ⚠️ **blocked** by the site's bot check (not bypassed) | Lifecycle processes; no curriculum sequence |

**Evidence by claim type:**
- **Hard prerequisites:** SRC-00 (the downstream outcome or exercise names the dependency).
- **Learning methods:** SRC-02, 03, 04.
- **ML foundations:** SRC-06.
- **Product, technical and evaluation integration:** SRC-05, 07.
- **Software lifecycle:** SRC-08.
- **Governance and operations across the lifecycle:** SRC-09, 10.
- **"These six phases and four layers are the best structure":** SRC-00 plus E4 judgement. **Not proven by the external sources.**
