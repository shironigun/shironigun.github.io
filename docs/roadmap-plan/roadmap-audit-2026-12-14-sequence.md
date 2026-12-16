# One roadmap and the learning sequence (14 Dec 2026)

This follows on from `roadmap-audit-2026-12-13.md`. **Nothing has been implemented.**

## ⭐ Current answer: the order decided on a factual basis (read this first)

You said the order must be decided on facts, and that Product → Governance was only an illustration. I went back through it with ChatGPT using three kinds of evidence:
1. **the roadmap's own hard-prerequisite graph** (computed from `curriculum.json` on dev: 89 competencies);
2. **learning science:** prerequisite-first and mastery learning, worked examples, the expertise-reversal effect, and a meta-analysis of 242 studies on retrieval and spacing;
3. **how credible programmes and standards actually order the material:** Stanford MS&E 203 (Fall 2026), Google ML Crash Course, Full Stack Deep Learning, CMU, the NIST AI RMF and ISO/IEC 5338.

### The key fact that changed the answer
At first the graph seemed to say "Technical first": Technical had 17 links into Product, and Product fed almost nothing. But **15 of those 17 links come from the Shared Foundations,** which are concepts (how LLMs work, human-AI interaction, statistics, data governance, the AI lifecycle, security basics), not coding. **Only 2 need code:** SQL → PM-12 metrics and pandas → PM-13 experimentation, and both are only "helpful", not truly required. So what's genuinely first is **conceptual foundations**, not programming.

### The evidence-based order (ChatGPT's current best hypothesis)
**Shared Foundations → (Product ∥ Technical) → Applied → (Evaluation ∥ Governance)**

| Stage | Layer | Why it sits here (evidence) | Confidence |
|---|---|---|---|
| 1 | **Shared Foundations** (concepts) | The most upstream layer in the graph; it feeds Product, Technical, Evaluation and Governance without needing code | High |
| 2 | **Product ∥ Technical** (side by side) | Product frames what's worth building, Technical what can be built. Neither truly gates the other (only 2 weak code→PM links). Stanford MS&E 203 begins with product discovery while onboarding technical skills | High |
| 3 | **Applied** | Needs both a defined problem and technical skill. The graph has 21 Technical → Applied links and 0 roots in Applied | High |
| 4 | **Evaluation ∥ Governance** (side by side) | Evaluation is the deepest layer (median prerequisite depth 11). The NIST AI RMF says Govern is cross-cutting and its functions aren't ordered steps. Real dependencies run both ways (GV-09 → EV-11, GV-05 → EV-16) | Medium |

**What "∥" (side by side) means:** both appear in the same stage with a fixed left-to-right reading order. They're taught as planned parts of the same single sequence, not optional routes. **Everyone still follows one sequence (LRN-01 stays withdrawn).**

**What the evidence does not support:** any universal "finish all of layer X before layer Y" rule. Learning science backs prerequisite-aware ordering, not a fixed order of whole disciplines. So **the display order shows the structure, and the competency-level prerequisites decide what can actually be learned next.**

**Foundations of later layers stay early:** EV-01 (measurement) and GV-01 (responsible-AI principles) **stay in phase 1** as introductions to those disciplines. ChatGPT withdrew its earlier suggestion to move them.

### Prerequisite audit: all 37 cross-layer links checked
| Verdict | Count | Meaning |
|---|---|---|
| Essential | 3 | Truly required: SF-01 → PM-13, GV-09 → EV-11, GV-05 → EV-16 |
| Literacy | 16 | Concept needed, not hands-on skill |
| Helpful only | 12 | Useful, but shouldn't block progress, so turn into "recommended" |
| **Incorrect** | **6** | Remove or reverse (below) |

**The six that look wrong:**
1. **EV-03 → PM-08:** requirements should come *before* evaluation design.
2. **EV-13 → PM-17:** lifecycle management should shape the evaluation gates, not depend on them.
3. **EV-13 → GV-08:** backwards; governance controls set what evaluation must check.
4. **AI-20 → SF-07:** backwards; observability concepts come before building apps. Possibly split SF-07 into concepts (early) and hands-on instrumentation (later).
5. **EV-03 → PM-13:** experiment design is upstream of AI evaluation, not downstream.
6. **EV-09 → GV-13:** RAG evaluation is too narrow to gate vendor governance.

**To downgrade to "recommended":** AI-08 → PM-12, AI-10 → PM-13, AI-18 → PM-17, AI-18 → PM-20, PM-14 → AI-18.

**The rule ChatGPT proposes for every hard prerequisite:** "What specifically becomes impossible, or clearly below standard, without this earlier skill?" If there's no answer, it isn't a hard prerequisite.


### ✅ Re-check of the six suspect links against the full competency descriptions (replaces the "six that look wrong" list)
Checked against each competency's summary, outcomes, exercise and criteria, not just titles. **Four of the six title-only verdicts changed.**

| Link | Final verdict | What backs it | Text change needed | Phase effect |
|---|---|---|---|---|
| EV-03 → PM-08 | **Keep as required** | PM-08 asks for an evaluation-plan outline, a named evaluation method per quality target, per-slice pass thresholds, and 10+ behaviour rules each turned into evaluation cases. That's EV-03's skill | None | Both phase 3, EV-03 first. **The earlier "PM-08 to phase 2" is withdrawn** |
| EV-13 → PM-17 | **Downgrade to recommended** | PM-17 uses the gates owned by EV-16 and GV-08 and allows "reuse a golden set or build a small one". It never needs the EV-13 harness | Clarify the gate ownership; the EV-13 harness is optional | EV-13 moves 4 → 5 |
| EV-13 → GV-08 | **Downgrade to recommended** | GV-08's control test says "for example" an evaluation gate; tenant isolation or another control works too | Say any lifecycle control may be tested; EV-13 helps only if you pick the automated evaluation gate | Both phase 5, EV-13 first |
| AI-20 → SF-07 | **Keep as required** | SF-07 is hands-on: instrument an LLM app, export traces, answer questions from spans. It needs the app built in AI-20 | Say "instrument your AI-20 app (or an equivalent you built and reviewed)" | Both phase 2. **Reclassify SF-07 from Shared Foundations to Applied** (it's hands-on, not a concept) |
| EV-03 → PM-13 | **Downgrade to recommended** | PM-13 starts from a prompt that "scored better offline" and asks whether that carries over online; it doesn't design the offline evaluation | Supply the offline evaluation report as an input; add a criterion comparing offline vs online measures | PM-13 moves 4 → **3** (not 2: too much statistics for phase 2) |
| EV-09 → GV-13 | **Keep as required** | GV-13's exercise and criteria require running the P2 evaluation set on a second model and reporting the difference, which is EV-09's output | State that it reuses EV-09's dataset, metrics and failure categories | Forward-moving, no change |

**Totals:** 3 kept as required, 3 downgraded, 0 reversed, 0 splits. No new cycles.

**ChatGPT's useful new idea:** a prerequisite exists for one of three reasons: **knowledge** (you need to understand it), **capability** (you need to be able to do it) or **artifact** (you need something it produced). It suggests recording the type, plus a one-line "what becomes impossible without it", on every prerequisite, so the reason is visible and auditable.

**Updated phase moves** (these replace the earlier table): SF-03 3 → 1 · PM-13 4 → 3 · EV-13 4 → 5. PM-08 and PM-09 stay in phase 3 (the PM-09 move would need re-checking the same way). EV-01, GV-01 and SF-07 stay where they are. SF-07 changes layer to Applied.

### Phase moves from the title-only pass (superseded by the re-check above)
| Competency | Now | Proposed |
|---|---|---|
| SF-03 Security fundamentals | 3 | 1 |
| PM-08 AI product requirements | 3 | 2 |
| PM-09 AI UX design | 3 | 2 |
| PM-13 Experimentation and causal reasoning | 4 | 2 or 3 (it underpins evaluation) |
| EV-13 Evaluation operations and release gates | 4 | Consider 5 (beside release and lifecycle controls) |
| SF-07 Observability | 2 | Keep the concepts early; hands-on instrumentation later (maybe a split) |
| EV-01, GV-01 | 1 | **Stay in 1** |

### Resource order inside a competency: a repeatable rubric, not taste
- **First, inclusion:** your four-part bar (credible, current, useful, in demand). Fail one and it's out.
- **Then, a 100-point position score:**
  - prerequisite fit: 25;
  - teaching fit (intro, exercise, advanced or reference): 20;
  - covers the competency's actual outcome: 20;
  - evidence it teaches well (assessments, outcome studies, structured practice): 15;
  - accuracy and freshness: 10;
  - public access (cost, language, account): 10.
  - **Rough bands:** 85+ is strong for its slot; 70–84 supporting; 55–69 reference only; under 55 out. These thresholds still need calibrating on a sample before they're used at scale.
- **Then, position:** Start here (exactly one) → Practise → Deepen → Reference, decided by learning purpose and prerequisite fit, not by format or fame. Popularity, stars and brand are not evidence.
- **Later:** measure whether the order works (completion without gaps, before-and-after assessment, retention, transfer, drop-off points).

### Decisions for you
1. Adopt **Shared Foundations → (Product ∥ Technical) → Applied → (Evaluation ∥ Governance)** as the order shown everywhere, while prerequisites still control actual progress.
2. Approve auditing the six wrong prerequisite links against the competency descriptions before changing anything. ChatGPT's verdicts above are from titles only.
3. Approve the phase moves (this means editing `curriculum.json`, which earlier sessions treated as never to be edited).

---

# Superseded: the first proposal, before the factual check

(Kept for the record. Its five-layer order and phase moves are replaced by the section above. The single-roadmap milestone design and the view rules still stand.)



**Your direction:**
- one combined roadmap, not separate career roadmaps;
- keep both the separate (per-pillar) and Combined views;
- always show the order **Product → Technical → Applied → Evaluation → Governance**;
- resource sequence matters most.

**ChatGPT's verdict:** it agrees. It withdraws its own "multiple career routes" idea (STR-01 and STR-02): separate roadmaps would duplicate content and force a career choice too early. Its one pushback: the five-step order should be the **organising principle shown everywhere**, not a hard lock where every Product competency must be finished before any Technical one.

## 1. One roadmap: capability milestones instead of career routes
At every phase boundary, a milestone card shows three things:
- **capability reached** (what you can now demonstrate);
- **the area you're expanding into**;
- **roles worth exploring**, worded as "explore", "build evidence for" or "demonstrated", never "qualified for".

A milestone appears after passing that phase's evidence gate, not after ticking off resources.

| Phase | Capability reached | Expanding into | Roles to explore | Rungs |
|---|---|---|---|---|
| 1 Foundations | Product basics, problem framing, programming, Git, basic data and API literacy, how AI systems work | Technically informed product work | Associate PM, Product Analyst, Product Ops Analyst, Junior BA | 1–2 |
| 2 Data, ML literacy, first LLM apps | Frame AI opportunities, ML and data foundations, a first LLM app, basic success measures, initial risk duties | AI product and AI application work | AI Product Analyst, Associate AI PM, AI BA, Junior AI App Developer, AI Evaluation Analyst | 2–3 |
| 3 Deep learning, retrieval, RAG | Model behaviour, RAG design, data access, retrieval evaluation, AI risks | Specialised AI systems and product architecture | AI Product Specialist, Applied AI Developer, RAG Developer, AI Solutions Analyst, AI Evaluation Specialist | 3–4 |
| 4 Agents and evaluation depth | Agent workflows, multi-turn evaluation, graders, adversarial testing, human-AI collaboration | Engineering and assuring more autonomous systems | AI Evaluation Engineer, Agent Engineer, AI Reliability Analyst, AI PM (agentic) | 4–5 |
| 5 Production and governance | Deploy, operate, monitor, cost, release decisions, risk and controls | Production ownership and organisational responsibility | Applied AI Engineer, AI Evaluation and Reliability Engineer, AI Governance Analyst, AI PM, AI Transformation Specialist | 5–7 |
| 6 Strategy, leadership, capstone | Connect all five layers into an organisation-level capability | Portfolio and strategic leadership | AI Product Lead, Applied AI Lead, Evaluation/Assurance Lead, Governance Lead, Transformation Lead, then senior leadership | 7–8 |

**The ladder stays as it is** (8 rungs, Associate PM → VP); each rung only gains a capability-scope note. The ladder measures scope, accountability and impact. The roadmap measures capability. The milestones connect the two. A phase-to-rung match is a guide, not an equivalence.

## 2. The five layers, as ChatGPT defines them
| Layer | Contents |
|---|---|
| **Product** | All PM competencies |
| **Technical** | Shared Foundations + Working code + APIs and data + ML foundations + **AI-17 (LLM inference)**, which moves here from LLM apps |
| **Applied** | AI-19 and AI-20 (prompt/context, LLM app engineering), AI-18, **AI-21 (embeddings, a bridge, counted as Applied)**, RAG, agents, MCP, enterprise architecture, deployment, production |
| **Evaluation** | All EV competencies |
| **Governance** | All GV competencies |

Every Shared Foundations competency gets an explicit layer; SF never becomes a hidden sixth pillar.

### How the order shows in every view
| View | What it shows |
|---|---|
| Combined | Five sections in that exact order in every phase. A layer that hasn't started yet stays visible, marked "not introduced yet" |
| Each single-pillar view | A five-step sequence bar with the current layer highlighted, plus what came before and what comes next. A filter on one roadmap, not a separate curriculum |
| Competency detail | Its position in the sequence, its upstream prerequisites, and what it unlocks next |
| Projects | The five steps as the project's flow, with any parallel parts marked |
| Resources | The order within each competency, plus cross-competency dependencies |
| Ladder | The same five layers at every rung, with depth growing |

### Proposed phase moves (these need your decision)
| Competency | From | To | Why |
|---|---|---|---|
| EV-01 Measurement foundations | 1 | 2 | Measure once there's a first app to measure |
| GV-01 Responsible AI principles | 1 | 2 | Formal governance after the first applied work |
| SF-03 Security fundamentals | 3 | 1 | A technical foundation, not advanced |
| SF-07 Observability | 2 | 3 | Comes when there are real workflows to instrument |
| PM-08 AI product requirements | 3 | 2 | Requirements should shape the first app, not arrive after it |
| PM-09 AI UX design | 3 | 2 | Same reason |

**Unchanged:** EV-02 stays in phase 3; GV-03 and GV-05 stay in phase 2.

**The new phase 1:**
- Product: PM-01, PM-05, PM-10.
- Technical: SF-03, SF-04, SF-05, SF-08, AI-01, AI-03, AI-06, AI-08.
- Applied, Evaluation and Governance: "not introduced yet".

**Early awareness, not formal competencies:** phase 1 product exercises still ask "what does success look like?", "who could be harmed?" and "what data shouldn't it touch?". That builds the habit without counting as EV-01 or GV-01.

⚠️ **Implementation note from me (Claude):** these moves mean editing `curriculum.json`, which earlier sessions treated as never to be edited. Implementing them needs your explicit go-ahead.

## 3. Resource sequencing (ChatGPT agrees it's the most important part)

### Within a competency, four fixed positions, always in this order
1. **Start here:** exactly one, the best entry to the core mental model.
2. **Practise:** exercises, labs, tools or worked examples where you produce something.
3. **Deepen:** extends, adds complexity, exposes limits; not needed for the core.
4. **Reference:** standards, docs and papers to consult when needed; not reading assignments.

**Two rules:**
- A resource earns its position. Fame doesn't make it "Start here".
- Never pad: if there's no good practice resource, leave the slot empty.

**Proposed fields per resource:** position, exact order number, learning purpose, required or optional, language, access (free, paid, account), last verified, version status.

**Every competency ends in a deliverable** that its resource sequence leads to. A sequence isn't complete until you can produce that evidence.

### Competencies within a phase and group
Order by:
1. hard prerequisites;
2. conceptual dependency;
3. practical readiness;
4. evidence-building order;
5. optional enrichment.

**Never by ID.**

Each competency states: what you should already know; why now; what you'll be able to do; what to build; what it unlocks next.

### Across pillars in a phase
Always Product → Technical → Applied → Evaluation → Governance, with a phase-level dependency graph behind it. Where real work overlaps (for example, designing the evaluation dataset while building the app), a small **"Parallel thread"** marker explains it without changing the displayed order.

### Worked examples (existing resources only, after batches 1–3)
**PM-07, AI opportunity assessment (phase 2, Product).** Deliverable: an opportunity assessment with a build or no-build decision.
1. Start here: Google, Intro to ML Problem Framing.
2. Practise: Google PAIR Guidebook patterns.
3. Practise: LOOPY (Nicky Case).
4. Deepen: DeepLearning.AI, Generative AI for Everyone.
5. Deepen: Anthropic, Building effective agents.
6. Reference: Donella Meadows, Leverage Points.

**AI-22, RAG architecture (phase 3, Applied).** Deliverable: a working RAG app with retrieval tests, access-control notes and documented failures.
1. Start here: DeepLearning.AI RAG.
2. Practise: RAG From Scratch.
3. Deepen: OWASP LLM09:2026 Vector and Embedding Weaknesses.
4. Reference: Microsoft Learn, document-level access control.
5. Reference: Pinecone multitenancy.

**EV-08, LLM-as-a-judge (phase 4, Evaluation).** Deliverable: an LLM judge with criteria, calibration examples, a human comparison and documented limits.
1. Start here: Hamel Husain, LLM-as-a-Judge guide.
2. Practise and inspect: Arena.
3. Deepen: Eugene Yan, Evaluating LLM-Evaluators.
4. Deepen: the ARES paper.
5. Deepen: the MT-Bench paper.
6. Deepen: Who Validates the Validators?

## 4. Risks of being too rigid, and the fixes
- **Display order mistaken for prerequisite order.** Separate the sequence position, the real prerequisite (the only hard gate) and the recommended order.
- **Evaluation arriving too late.** Ask about success measures in product requirements, then formal measurement in phase 2.
- **Governance as an end-stage checkbox.** Early awareness, with formal governance in its layer.
- **Misleading role signals.** Use the three levels (explore, build evidence, demonstrated); never "qualified for".
- **ChatGPT briefly suggested letting people skip content they already know.** I flagged it as LRN-01, and ChatGPT confirmed it's withdrawn: **everyone follows the same sequence.**

## 5. ChatGPT's suggested order for the design work
1. **Settle the five-layer classification and the six phase moves.** This is first; everything else depends on it.
2. Write the six milestone cards (capability, expansion area, roles).
3. Set the four resource positions and order every competency.
4. Update the Combined and single-pillar views to the same five-step order.
5. Connect Projects and the Ladder to the five steps.
6. Simulate a public learner going from phase 1 to phase 6.

---

# Every tab follows one sequence (14 Dec 2026)

**ChatGPT has been told:** we're still discussing. **Nothing has been implemented,** and when it is, the other tabs must change to match the Map's sequence.

## Your finding, confirmed in the code: each tab sorts by its own rule
| Tab | How it orders today (dev) |
|---|---|
| Map, Combined | Phase → pillar [Foundations, Product, Applied AI, Evaluation, Governance] → the file's array order |
| Map, single pillar | Phase → that pillar's skill groups → "Foundations" groups at the end |
| **Resources** (map and table) | Earliest phase in *any* competency → best tier in *any* competency → **title A–Z** |
| Today, "Next up" | In-progress first → phase → priority → most dependents. No layer order, no resource sequence |
| Competency detail | The order of the file's `learn` list |
| Projects, Ladder | By phase |

**Why Hamel's FAQ is first in Resources:**
- It takes "phase 1" from EV-01, where it's actually the last of six resources.
- It takes "core" from EV-04 and EV-14, where it is core.
- Then alphabetical order puts "**AI** Evals…" before "**AI** for Everyone" and "**Ar**tificial Intelligence RMF".

It's an accident of mixing data from different competencies and sorting A–Z, not a learning order. The current first 12: AI Evals FAQ, AI for Everyone, NIST AI RMF, CS50 SQL, CS50 Python, Torres Customer Interviews, Karpathy, MDN HTTP, Microsoft RAI Standard, PAIR Guidebook, Wallach et al., Shape Up.

## ChatGPT's plan: one sequence engine, many views
**The rule:** "One curriculum, one sequence engine, multiple views. No tab gets to invent its own learning order." A tab may change the layout or filter items out, but never the relative order.

**How the sequence is computed:**
1. **Hard prerequisites come first and can't be broken:** a competency never appears before something it truly requires.
2. Then the **layer stage:** Shared Foundations → Product ∥ Technical → Applied → Evaluation ∥ Governance.
3. Then the **phase.**
4. Then a **reviewed teaching-order rank with a written reason:** foundational before specialised, broad before narrow, understanding before application. **Never A–Z, never ID order, never the number of dependents.** If there's no defensible reason to order two things, they stay side by side ("parallel"); no ranking is invented.
5. **A conflict check before publishing:** cycles, or a prerequisite that contradicts the layer or phase order, get flagged for a person to decide, never silently resolved.

**Resources tab: order by "first encounter"** (my suggestion, which ChatGPT agreed with):
- A resource appears where a learner **first meets it** in the shared sequence: the earliest competency that uses it, at its position there (Start here → Practise → Deepen → Reference).
- Later uses show as **"Used again in EV-04 (Error analysis section)…"** and don't move it up. One resource keeps one identity with several section-level placements.
- **The 107 resources used only in topics or projects:**
  - topic-only resources sit right after their competency or topic;
  - project-only resources sit at the project's unlock point;
  - truly unattached ones go in a separate "Supplemental / Reference" section;
  - each is labelled "Topic resource" or "Project resource". None is promoted into a competency just to make the sorting work.

**Each tab:**

| Tab | Change | Its "Why?" link |
|---|---|---|
| Map, Combined | Shared sequence, with layer stages and parallel markers | "Why this position?" on each competency |
| Map, single pillar | **Filter** the shared sequence; no separate skill-group order; Foundations sit at their real position, not at the end | Same |
| Resources map and table | The same first-encounter order in both; other sorts stay optional, but this is the default | "Why included?" and "Why here?" |
| Today, "Next up" | Picks the next item **that's ready** in the shared sequence; resumes something in progress only if it's still ready | "Why next?" |
| Competency detail | Start here → Practise → Deepen → Reference, made explicit; section-level links; "used again in…" | "Why this resource here?" on each |
| Projects line and board | Projects at their real unlock point, after the competencies that prepare for them; the board never shows a project as ready before its prerequisites | "Why this project here?" |
| Ladder | The 8 rungs stay; each links to the competencies and projects that build it | "Why this rung?" |

**"Next up" gets three separate ideas:**
- **display order:** where a competency sits on the map;
- **readiness:** whether its real prerequisites are met;
- **recommendation:** the next ready item in sequence.

Today, an in-progress item can jump the queue even when it isn't ready. That changes.

**Risks are covered:**
- in-progress items resume only if they're still ready;
- parallel stages stay parallel;
- a real prerequisite always beats the display order;
- simulated learners are tested (none, partial, in-progress downstream). No saved-progress migration is needed, since there are no users yet.

## The rollout order (revised: the sequence engine comes first)
1. Evidence foundation **plus the sequence rules** (layers, algorithm, tie-break, evidence registry, decision log).
2. The prerequisite graph: audit links, fix conflicts and the six challenged links, generate the order.
3. Resource inclusion and placement: section-level placements, the four positions, first-encounter order, topic- and project-only resources.
4. Phase and layer evidence.
5. **Make every tab follow the same sequence,** with "Why?" links. Check that filtering never changes the order.
6. Learner simulation, plus a public decision log.

**One change from before:** keeping the tabs consistent is designed into batch 1 and checked in every batch, not left as polish at the end.
