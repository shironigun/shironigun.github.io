# /roadmap sequence re-audit (11 Dec 2026)

A second, independent check that the learning order holds after the first sequence audit (10 Dec, 89 link and order changes; see [decisions](../decisions.md)). **Status: applied 11 Dec.**

## Method
- One written rubric, four independent reviewers, one per slice: Foundations and Applied AI (36 competencies), Evaluation (16), Governance (14), Product and leadership (23).
- Each reviewer worked from a merged snapshot of exactly what learners see and was read-only.
- Rules:
  - **R1 required first:** everything an exercise, criterion, outcome or topic needs is in the strict prerequisite chain.
  - **R2 nothing ahead of its phase.**
  - **R3 topic order follows the core course.**
  - **R4 resources in the order to take them, with each course's stated prerequisites met.**
  - **R5 strict only when the exercise cannot be done without it.**
- Every proposed change needed internal evidence (the quoted text and where the concept is taught) or a primary source the reviewer opened. Anything not opened is marked unverified.

## Results
- 30 of 89 competencies were fine. 63 findings across the other 59.
- 103 edits applied. One was reverted: LD-03 keeps LD-01 as recommended, because the Staff rung on the individual track asks for LD-03 but not for managing managers.
- After the changes, a new learner is offered only true starting points: Python, SQL, product, measurement, responsible AI, the lifecycle, how LLMs work, human oversight and data foundations.

### Prerequisites added (strict)
| Competency | Now requires | Why |
|---|---|---|
| AI-18 | AI-22 | Recommends RAG or fine-tuning |
| AI-06 | AI-03 | Tokens in environment variables, kept out of Git |
| SF-01 | AI-10 | Notebook and pandas exercise |
| GV-11 | AI-19 | Counterfactual tests run an LLM prompt |
| GV-14 | AI-22 | Runbook and index rollback act on P2 |
| PM-02 | PM-18 | PR/FAQ reuses PM-18's method |
| PM-06, PM-09, PM-21 | SF-08 | Agents and coding agents in the exercise |
| PM-11 | PM-08 | Pilot exit criteria need quality targets |
| PM-13 | EV-03 | Experiments on offline evaluation gains |
| PM-16 | GV-10 | Data processing terms and data lifecycle |
| PM-19 | GV-07 | Adoption tiers gated by governance |
| LD-03 | PM-12, PM-14 | Input metrics, AI cost and margin |

### Other changes
- **Recommended links added:**
  - AI-01, AI-08, SF-05, EV-01 and PM-10 recommend SF-08.
  - AI-11 recommends AI-13, AI-29 recommends AI-09, and AI-30 recommends GV-10.
  - EV-03 recommends AI-22, EV-12 recommends EV-16, and EV-14 recommends AI-19.
  - GV-12 recommends AI-13, and GV-14 recommends GV-09.
  - PM-04 recommends AI-18. PM-08 recommends AI-31 and SF-03. PM-14 recommends AI-13. PM-16 and PM-17 recommend PM-11. PM-19 recommends PM-07 and PM-13. PM-20 recommends PM-17. PM-21 recommends AI-31. LD-01 recommends PM-12.
- **Topic order now follows the core course** in:
  - Applied AI: AI-01 (CS50P weeks), AI-14, AI-16 (DLAI transformers course), AI-19 and AI-20 (Building with the Claude API), and AI-21 (DLAI RAG Module 2 before 3).
  - Governance: GV-03 (NIST AI 100-1 contents), GV-11 (Fairlearn user guide) and GV-12 (Molnar's Interpretable ML).
  - Product and leadership: PM-13 (Udacity A/B testing) and LD-02 (Larson's planning).
  - Internal order fixes: GV-02's timeline, GV-06, GV-07, GV-14 and GV-15 (the DLAI course's lesson 2 first), PM-09 and PM-16.
- **Planning moved from AI-24 to AI-25:** it is Module 5 of the agentic AI course, which AI-25 takes.
- **Resources reordered:** AI-10, AI-26, EV-11, EV-15, PM-02, PM-16, PM-18, PM-20 and LD-01 now list resources in the order to take them. AI-14's 3Blue1Brown chapter numbers and SF-01's OpenIntro sections are corrected.
- **Topics using later material were rescoped:**
  - EV-07's embedding grader moved to EV-09 as Ragas Semantic Similarity.
  - AI-20's OpenTelemetry spans moved to SF-07.
  - Phase-1 and phase-2 resources that assume later material were removed: SF-02 no longer cites the Pinecone page, and AI-06 no longer cites the FastAPI security tutorial.
- **Leftovers from the old dealership framing were fixed:** EV-07 now names the refund app that AI-20 builds, and EV-10 and AI-25 name the ticket agent that P3 is. The P2 roles are one set everywhere: support agent, team lead and tenant admin.

## Locked in by a build check
`scripts/roadmap-sequence.mjs`, run by `roadmap-check`, fails the build if a competency uses a gateway concept before a competency that teaches it is in its chain. The gateway concepts are Python, SQL, embeddings, RAG, agents and tool calling, MCP, and observability. A strict prerequisite is required for exercise, criterion and outcome use; a prerequisite or recommended link is enough for a topic mention. Approved exceptions are listed with their reason:
- GV-10's level-2 vector index: RAG stays recommended so the Associate PM rung stays valid.
- AI-31's "usage only" MCP setting.
- AI-24 naming MCP as one source of tools, with AI-26 teaching the protocol in the same phase.

## Not applied (unverified or judgement calls)
- **Course pages that render only with JavaScript were not checked:**
  - PM-08's order against the PAIR Guidebook chapters.
  - PM-21's order against the GitLab leadership handbook.
  - GV-15's order against the IMDA framework.
- **Abstraction-trap order in GV-11:** the guide's order or the original paper's.
- **GV-08's ISO/IEC 42001 clause order:** the standard is paid, so it needs the public preview.
- **Possible LLM-judge dependency:** whether EV-10 (DLAI Module 4) depends on EV-08 (Module 3), and whether Ragas Noise Sensitivity is LLM-based.
- **Low-confidence findings:**
  - PM-04's Wardley chapter note.
  - PM-05's interview sub-topics.
  - AI-22's agentic-search stretch.
  - The duplicate "Launch messaging" topic in PM-11, kept because topics are never cut without his say.
- **Level-3 parts of GV-03 and GV-05** name systems from later phases. The app does not gate levels by phase, so the chain cannot enforce them.
