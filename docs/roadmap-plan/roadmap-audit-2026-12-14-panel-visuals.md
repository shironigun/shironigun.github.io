# Calmer detail panels and free visual resources (14 Dec 2026)

ChatGPT, chat "Career Direction Audit (16)". **Discussion only. Nothing has been implemented.**

## The facts behind it
- **Our competency panel** has three tabs: Overview, Learn, Prove it. Across the 89 competencies it holds a median of **566 words** (minimum 241, maximum **1,113** for PM-14).
- **The biggest fields:**
  - the resource "use" instructions: median 167, maximum 470;
  - the exercise: median 124, maximum 246;
  - the criteria: median 95, maximum 186.
- **roadmap.sh** (I opened AI Engineer → Prompt Engineering): one description of about **70 words**, Learning / Done / Skip buttons, Resources and AI Tutor tabs, and a short resource list with type badges (roadmap, article, video). **No exercise, criteria or evidence.**
- **19 of 89 competencies have no visual resource** (counting video, interactive, explorable, simulation, game and lecture series): SF-02, SF-04, PM-05, PM-09, PM-11, PM-16, PM-17, AI-09, AI-11, AI-23, EV-09, EV-10, EV-12, EV-13, GV-03, GV-07, GV-08, GV-13, GV-15.

## Topic 1: a calmer panel
**Keep the three tabs, each answering one question:**
- **Overview:** what am I learning, and why is it here?
- **Learn:** what do I use, in what order?
- **Prove it:** what must I show?

**Never cut the exercise, criteria or proof** to look like roadmap.sh. They're the roadmap's value.

**What shows by default vs on demand:**
| Shown by default | Behind "more" / expand |
|---|---|
| Title, pillar, phase, effort | Full metadata |
| One short description | — |
| 3–5 outcomes | Extra detail |
| Topic names, grouped and collapsed | Full topic tree and tools |
| Sequence position plus one-line reason | Full "Why here?" evidence |
| **Required** prerequisites | Helps-to-know, unlocks, related, projects |
| Each resource: title, position, type, **one-line purpose** | Section instructions, "Why this resource here?" |
| Exercise summary, criteria count | The full exercise, criteria, evidence, sessions |

**Word targets** (editorial targets, not hard cuts):

| Field | Median now | Target |
|---|---|---|
| Summary | 30 | 25–40 |
| Why it matters | 29 | 20–35 |
| Outcomes | 74 | 40–65 (3–5 bullets) |
| Exercise | 124 | 60–90 summary, full brief expandable |
| Criteria | 95 | 4–6 testable bullets (about 45–75 words) |
| Evidence | 11 | 10–25 |
| Industry | 27 | 15–30, expandable |
| **Resource "use" line** | **167** | **10–20 words per resource,** plus a section link |

Example: *"Practise · Video: apply the method to a small evaluation dataset. Open: 'Sampling production traces'"*

**What to borrow from roadmap.sh:** a short description, clear resource grouping with type labels, a simple status control, a focused resource list.

**What not to borrow:**
- having no proof model;
- a "Done" button that looks like demonstrated skill;
- its grouping in place of our Start here / Practise / Deepen / Reference positions;
- a plain description in place of our sequencing and prerequisite explanations.

**Phone and accessibility:**
- a **full-screen sheet on phones** rather than a narrow drawer;
- the title, close button and tabs stay fixed, and the content scrolls;
- 16 px text and 44 px touch targets;
- labels never rely on colour alone;
- no horizontal chip carousels;
- captions and transcripts for videos, keyboard alternatives for interactives;
- no autoplay; reduced motion respected.

**How to shorten the text without losing facts (data first, then the UI):**
1. **Freeze** the current text of all 89 competencies.
2. **List every fact in each field:** claims, thresholds, deliverables, conditions, named standards.
3. **Rewrite the data, not the screens:** shorter sentences, bullets, secondary detail moved behind "more".
4. **Check that every fact survived:** each original fact stays or has an approved new home.
5. **Have a subject reviewer check accuracy.**
6. **Publish a before/after report** (word counts, fact coverage, any changed meaning) with a rollback path.
7. **Only then redesign the panel.**

**Acceptance:** zero unapproved fact loss, zero weakened criteria, zero changed prerequisite meaning. AI can draft the shorter versions, but **you approve them**.

## Topic 2: free visual resources
**What counts as visual:**
- video with meaningful diagrams or demos;
- an interactive or explorable explainer;
- a simulation or game;
- an animated process or architecture diagram;
- a guide with substantial labelled diagrams;
- an infographic **only if** it teaches relationships or process.

**What doesn't:** talking-head video, a text article with a stock image, a decorative screenshot, a mostly-prose PDF.

**The evidence:** Mayer's multimedia-learning research says use words plus graphics when they build a mental model. The coherence principle says cut irrelevant extras; the redundancy principle says don't duplicate narration as on-screen text. **So: a visual where it genuinely helps, not a quota.** Where it doesn't help, record "visual not applicable" with a reason.

**The 19 gaps: ChatGPT's proposals** (I checked the new URLs live):

| Competency | Proposal | My check |
|---|---|---|
| SF-02 Data foundations | Google Cloud, "What is data lineage?" | ⚠️ **Live but essentially text** (one decorative image). Fails our own visual definition. Needs a different candidate |
| SF-04 AI lifecycle | NIST AI RMF 1.0, Figures 2 and 5 | Already in the roadmap (PDF); point to the figures |
| PM-05 Discovery | **Not applicable for now:** the skill is questioning and synthesis; no strong free demo found | — |
| PM-09 AI UX | The Shape of AI (already linked) | Reclassify as a visual pattern library; nothing to add |
| PM-11 Pilots and rollout | UK Public Sector AI Governance Operating Model (interactive) | ✅ Live (architecture.cddo.cabinetoffice.gov.uk) |
| PM-16 Enterprise readiness | Identity Flow Diagrams (SSO and OIDC portion only) | ✅ Live (identiflows.dev); already in the roadmap under AI-27 |
| PM-17 Model lifecycle | **Not applicable:** decision and process skill; a diagram would repeat SF-04 | — |
| AI-09 Storage and caching | System Design Primer diagrams (relevant sections only) | Already in the roadmap |
| AI-11 Data pipelines | Google ML Crash Course, selected modules | Already in the roadmap |
| AI-23 GraphRAG | Microsoft GraphRAG Visualization Guide (Deepen) | ✅ Live |
| EV-09 RAG evaluation | RAG From Scratch, interactive (Practise) | Already in the roadmap (AI-22) |
| EV-10 Agent evaluation | MLflow Agent Tracing, a visual trace walkthrough | ✅ Live (mlflow.org/agent-tracing) |
| EV-12 Multimodal | **Not applicable:** showing samples doesn't teach how to judge quality | — |
| EV-13 Eval ops | **Not applicable:** a generic CI diagram doesn't teach threshold or release judgement | — |
| GV-03 NIST AI RMF | NIST AI RMF Figure 5 | Already in the roadmap |
| GV-07 Operating model | UK Public Sector AI Governance Operating Model (Start here) | ✅ Live. A strong fit |
| GV-08 Lifecycle controls | NIST AI RMF Figure 2 (orientation only) | Already in the roadmap |
| GV-13 Vendor governance | **Not applicable:** the skill is reading terms and evidence | — |
| GV-15 Agent permissions | Zack Proser's tool-call explainer | Already in the roadmap (SF-08, AI-24) |

**Totals:** 14 visual placements proposed (most reuse resources already in the roadmap), 5 "not applicable". **3 new resources** passed my live check: the UK AI Governance Operating Model, the GraphRAG Visualization Guide and MLflow Agent Tracing. **1 failed** (Google data lineage).

⚠️ ChatGPT again mentioned a "draft successor to the NIST AI RMF, December 2026". **This is still unverified;** I'll check it before anything relies on it.

**A taxonomy fix:** the pattern-library type (for example, three in PM-09) should count as visual **only** when it shows real interface examples. After that change, recount the 19.

**Where visuals sit in the order:** by sequence, not by being visual. For example: NIST lifecycle figure as Start here (SF-04); the GraphRAG guide as Deepen; the RAG interactive as Practise; the UK operating model as Start here (GV-07).

**Badge:** a small "Visual" type label, plus a Visual filter in Resources. No "free" badge is needed, because the rule is that every visual recommended is free; say that once in the filter help.

**Every visual must also pass:** credible, current, teaches a named topic, durable skill, free (with any account or region limits stated), and accessible (captions or transcript, keyboard access, alt text).

**Not a coverage target:** the goal is better understanding. "Visual not applicable" must be a recorded decision, not a reason to stop looking.
