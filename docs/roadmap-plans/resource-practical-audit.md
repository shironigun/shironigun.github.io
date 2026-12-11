# Resource practical-work audit, and the resource-practice layer

*Revision 9. 11 Dec 2026.*

*Research only: no repository file, curriculum data or UI changed. Source data is the merged curriculum v1.3.0 (89 competencies, 558 resources). Five research agents checked each resource against its official pages on 11 Dec 2026; their raw results are in `research/batch-1..5-result.json`. Anything an official page didn't state is marked "unverified", not guessed.*

## 1. Scope and method

**Which resources were audited:** every course, specialization, lecture series and book that at least one competency's learning steps use. That is **73 resources**.

**What was checked for each:** the resource's own practical work, using the audit dimensions you set:
- the exercises, labs and graded assignments;
- the named official projects or capstones, with what each one builds;
- whether the practical work is behind a paywall;
- the effort, where stated;
- the competencies that use the resource, and the roadmap projects those competencies feed.

**What was not audited, and why:**
- **46 interactive resources** that the roadmap uses (explainers, playgrounds, visualisers, simulators, such as the transformer explainer, tiktokenizer, Python Tutor, oauth playground and HAX Playbook). They are hands-on tools in themselves, but none has deliverables or projects, so they're classified from the data as **interactive practice, not a project source**.
- **Resources that no competency uses** (for example the Hugging Face agents course, Anthropic Academy's MCP advanced course, and py4e). They aren't part of the learning path, so they don't affect project coverage.

**Already in the data:** 52 of the 148 course-like resources have a `full` block (the whole structure, `extraHours`, and a "worth" or "optional" verdict on doing the whole course). The roadmap mostly uses courses **selectively**, naming specific lectures or modules. **This audit adds what neither `full` nor the selective use captures: the named practical work, and how it relates to the roadmap's own projects.**

## 2. Results

| Kind | Count | Meaning |
|---|---|---|
| **Project-bearing** | **19** | At least one named project or capstone |
| Exercise-only | 29 | Labs, notebooks or assignments, but no project |
| Quiz-only | 8 | Graded quizzes only |
| Reading-only | 13 | No practical work (books, lecture playlists) |
| Unverified | 4 | Official pages didn't settle it: CS224N, Udacity A/B Testing, *Obviously Awesome*, *The Mom Test* |

The full 73-row table is in the appendix.

## 3. The 19 project-bearing resources: decisions

**Principle, as you set it:** no project per course just to look comprehensive. **Roadmap exercises stay the primary learning units. A resource's own project never replaces a roadmap exercise.**

For each, the decision is one of:
- **Prepares:** recommended, done before the named roadmap item;
- **Optional extension:** worthwhile, not needed for coverage;
- **Excluded:** not recommended in the roadmap.

| Resource (phase) | Its official project | Relation to the roadmap | Decision | Reason |
|---|---|---|---|---|
| Anthropic Academy, Intro to evals (EV-03, ph 3) | "Build your own small eval": a minimum viable eval on your own data, optional CI | Overlaps EV-01 and AI-19 at a smaller scale | **Prepares** EV-03 | About 1 h; a good warm-up before the EV-03 plan |
| Anthropic Academy, MCP intro (AI-26, ph 4) | A document-management MCP server and client | Precedes AI-26's spec and P3's MCP server | **Prepares** AI-26 | The roadmap already says "the guided first build"; P3 then builds its own |
| DLAI Governing AI Agents (GV-15, ph 4) | An HR analytics agent across 3 labs on Databricks Free | Precedes GV-15's authority policy and P3's governance | **Prepares** GV-15 | Already `verdict: worth`; the labs are the practice. The graded quiz may need a paid tier |
| LangChain, Improving agents with evals (EV-10, EV-15, ph 4–5) | Capstone "Build a Benchmark": tasks, environments and end-state tests | Directly precedes EV-10's 30-task agent eval in P3 | **Prepares** EV-10 | Same skill at a smaller scale; it shortens P3's evaluation set-up |
| LangChain, Ambient Agents (AI-25, ph 4) | A whole-course email agent with human-in-the-loop and LangSmith evals | **Already cited** in P3's scope as its worked reference | **Prepares** P3 (no change) | Already integrated |
| LangChain, Production monitoring (EV-15, ph 5) | A capstone; **contents unverified** | Possible preparation for EV-15 and M3 | **Optional extension, pending verification** | Recommend once its capstone is confirmed to cover online evaluation and alerting |
| CS50 SQL (AI-08, ph 1) | Final project: your own database (`DESIGN.md`, schema, queries, video) | Overlaps the AI-08 exercise (schema plus 10 queries) | **Optional extension** | The roadmap uses one problem per week; the AI-08 exercise stays. **Privacy flag (section 4)** |
| CS50P (AI-01, ph 1) | Final project: your own Python program with pytest tests, README and video | Overlaps the AI-01 exercise | **Optional extension** | The AI-01 exercise stays. **Privacy flag (section 4), to verify** |
| CS50x (AI-04, ph 2) | Final project: your own software, video and README | The roadmap uses only weeks 3 and 5 as reference | **Optional extension** | Large effort; engineering depth beyond the PM identity |
| CS50 Cybersecurity (SF-03, ph 3) | A 7–10 min video analysing a recent real security failure. **From 1 Jan 2027, the incident must be under 12 months old and have a CVE** | Complements GV-09 and GV-14 (incident analysis) | **Optional extension** | Useful incident-analysis practice; not needed for coverage |
| DLAI Claude Code (AI-31, ph 2) | 3 follow-along demo projects | Practice for AI-31's agent-directing exercise | **Optional extension** | Follow-along, not open-ended |
| DLAI Pydantic (AI-20, ph 2) | An optional 15-minute hands-on project | Practice for AI-20's schema work | **Optional extension** | Very small |
| LangChain, Intro to LangChain (AI-24, ph 4) | 4 named projects; **contents unverified** | Comparison after AI-24's framework-free build | **Optional extension** | The roadmap uses Module 3 only |
| LangChain, Deep Research (AI-23, ph 4) | A multi-agent research agent; **needs paid API keys** (OpenAI, Anthropic, Tavily) | AI-23 is a decision-note competency | **Optional extension** | Engineering depth; the cost of keys |
| LangChain, Deep Agents (AI-25, ph 4) | A sales assistant, then an advanced one | AI-25 is intentionally light | **Optional extension** | Not needed for coverage |
| Figma, Design for beginners (PM-09, ph 3) | A portfolio website prototype | PM-09 uses Figma for wireframes | **Optional extension** | You already have a portfolio site; only the Figma skills transfer |
| Made With ML (AI-11, ph 3) | A full MLOps system from fine-tuning to monitoring | The roadmap uses one lesson | **Optional extension (low priority)** | MLOps engineering depth beyond the PM identity |
| Maven AI Evals course (EV-03) | A course-long agent build with evaluations; **$4,500** | — | **Excluded from recommendations** | Paid; your rule is never a paid required dependency. It stays listed as optional |
| Stanford CS329Z (AI-24) | A quarter-long project with Demo Day | — | **Excluded** | Only for enrolled students; self-learners get no project or grading |

**Outcome: no new roadmap project is justified.** The 19 decisions, **counted by script from the table above** (revision 9 corrects revision 8, which said 11 optional):

| Decision | Count | Which |
|---|---|---|
| Prepares | **5** | **4 new links** (intro to evals, MCP intro, Governing AI Agents, Build a Benchmark) and **1 already integrated** (Ambient Agents, in P3's brief) |
| Optional extension | **12** | Production monitoring, CS50 SQL, CS50P, CS50x, CS50 Cybersecurity, DLAI Claude Code, DLAI Pydantic, Intro to LangChain, Deep Research, Deep Agents, Figma, Made With ML |
| Excluded | **2** | Maven ($4,500), Stanford CS329Z (enrolled only) |
| **Total** | **19** | |

**Single source of totals (revision 9):** when R1 is tasked, `resource-practice.json` is the only source. Every count in the UI and docs is computed from it, and Plan A's validation fails if a stated total disagrees with the data.

**What is missing is the link**, not projects. Today the roadmap doesn't tell the learner which course practice prepares which roadmap work, which course projects are worth doing as extensions, or where a course's practical work needs a paid tier.

## 4. Cross-cutting findings

1. **Privacy conflict with CS50 final-project videos.** CS50 SQL's final-project video **must state the learner's city and country** (confirmed from the official page). CS50P and CS50x likely have the same rule (**to verify**). This conflicts with your rule never to say where you're based.
   - **Decided (R4, 11 Dec 2026, Mahmood):** where a course requires a location, **state an arbitrary location that isn't where you're based** (for example, "Reykjavík, Iceland"; any unrelated city and country will do). Nothing true about your location is disclosed, so the CS50 final projects **stay optional extensions** and aren't excluded. The roadmap's note on these projects tells the learner to do this. **One distinction (from the revision 13 review):** this covers a location stated **inside the project or its video**. If a platform asks for your actual residence for eligibility, access, payment or identity verification, a placeholder isn't appropriate; answer that truthfully in a private form, or skip that step.
   - Revision 9's exclusion rule and revision 8's "keep unlisted" wording are both withdrawn.
2. **Paid practical work behind "free" labels.** Many DeepLearning.AI courses are listed `cost: free`, but their **graded labs and quizzes need the Pro tier**. Examples: Agentic AI, Deep Learning Specialization, Evaluating agentic apps, Transformers in Practice, and Generative AI with LLMs from week 2. Coursera graded work likewise needs the certificate.
   - **Recommendation:** record `practicePaywalled` per resource, and show "labs need a paid tier" wherever practice is suggested.
3. **Existing `full` summaries with wrong counts** (data corrections, separate from this audit):

| Resource | Recorded | Correction |
|---|---|---|
| `dlai-agentic-ai` | "8 graded assignments" | 3 graded code labs and 5 quizzes |
| `dlai-deep-learning-specialization` | "43 graded assignments" | The page's own total; its outline adds up to 14 programming assignments and 17 quizzes |
| `dlai-math-for-ml` | "20 graded assignments" | Unverified on both official pages |
| `dlai-context-engineering` | "6 graded assignments" | Only Module 1's graded items are listed |
| `dlai-ml-specialization` | "42 graded assignments" | Not shown on either official page |
| `langchain-academy-improving-agents-evals` | "23 lessons" | 27 lessons plus a capstone |

4. **Lecture numbering to check:** Stanford CS329Z's official lecture order differs from the roadmap's L12–L14 references (memory is L7; benchmark design L13; LLM-as-judge L15; safety L17).
5. **Effort conflicts:** Generative AI with LLMs labs are listed at 1 h each on DeepLearning.AI but 120 min on Coursera. Agentic AI is about 10 h on DeepLearning.AI but 23 h on Coursera.

## 5. The resource-practice layer: proposed data model (not yet in Plan A; decision R1)

**A hand-edited file, `src/content/roadmap/resource-practice.json`.** It isn't part of the generated curriculum and is merged like `practice.json`. One entry per audited resource:

```json
{ "id": "langchain-academy-improving-agents-evals",
  "kind": "project-bearing",
  "items": [ { "name": "Build a Benchmark", "type": "capstone",
               "deliverable": "...", "deliverable_verified": "described",
               "verification_scope": ["outline"],
               "officially_required": false,
               "outcome_ids": ["EV-10.O1", "EV-10.O5"],
               "included_in_core_hours": false,
               "inclusion_evidence": "EV-10 uses Module 1 and 2.3 only; full.extraHours 4",
               "delta_hours": null, "delta_hours_floor": 4, "hours_source": "curriculum full.extraHours; capstone to verify",
               "reuse": "...", "new_work": "...", "evidence_required": "...", "assessed_independently": ["EV-10.O2", "..."] } ],
  "access": "free-login",
  "offering": "...",
  "relation": "prepares",
  "roadmap_status": "recommended",
  "note": "...",
  "checked_on": "2026-12-11", "source_url": "..." }
```

*Revision 7: `required` became `officially_required` (the course's own certificate rule, never the roadmap's), `recommendation` became `roadmap_status`, and each item gained outcome IDs, deliverable verification and delta hours. See `plan-revision-7-log.md` section 5.*

**Field values (revision 8):**
- **`verification_scope`:** any of `outline`, `assignment-instructions`, `lab-or-notebook`, `rubric`, `submission-requirements`. It records what was actually opened. `deliverable_verified: inspected` requires at least `assignment-instructions` or `lab-or-notebook`. An outline or marketing page alone can only support `described`.
- **`included_in_core_hours`:** `true`, `false` or `unverified`. **Revision 9 makes `true` stricter.** It needs **structured** `inclusion_evidence`, with all three parts:
  - `use`: the competency or project and the exact `learn.use` text naming the practical item;
  - `effort`: the field showing the item's effort and that nothing is left outside (`full.extraHours`, or an equivalent);
  - `budget`: evidence that the **competency's own hour estimate** covers that effort.

  **Competency hours aren't broken down per resource anywhere in the curriculum today, so no link can meet the budget part yet. Every link is `unverified` or `false`** until a per-resource budget breakdown exists. Paid assessments (such as a graded quiz) are listed separately and are never inside core.
- **Hours:** `delta_hours` is a verified estimate or `null`; `delta_hours_floor` is a verified minimum or `null`; `hours_status` is `verified`, `minimum-only` or `unverified`. **A `null` is never summed as zero.** Figure 2 is printed as a lower-bound statement, for example "at least 4 h, plus 4 items not yet measured".
- **`access`, per item rather than per course:** `free`, `free-login`, `paid-practical` (the labs or assignment need payment), `paid-assessment` (only the grade or certificate needs payment), or `enrolled-only`. The UI states what can be completed **without paying.**
- **`officially_required`** (the course's own certificate rule) and **`roadmap_status`** (`recommended`, `optional` or `excluded`) are independent. A course may require work that the roadmap doesn't recommend.

**Other field values:**
- `relation`: `prepares`, `extends`, `none` or `excluded`.
- Course-level `access` (as in the example) is only a summary. **The per-item `access` above decides what the UI shows** (revision 9).

**Rules:**
- **Never a prerequisite.**
- **Never competency credit.**
- **Never counted in the core total (figure 1).** A recommended item's additional time appears only in figure 2, and an optional item's only in figure 3 (section 6). (Revision 8: this used to say "never counted in the hour totals", which contradicted the three-figure model.)
- **Never replaces a roadmap exercise.**

**UI (proposed):**
- **The resource detail** shows "Practical work in this course" (items, paywall, decision).
- **The competency page** shows "Course practice that prepares this" for the `prepares` entries.
- **The roadmap project or mini-project detail** lists its recommended preparation.

**Progress (decision R2):**
- **Default:** no progress tracking (links and guidance only), to avoid another tracked tier.
- **Alternative:** a single "done" tick per item, stored under `progress.resourcePractice`. That would be a schema-3 key, subject to the same merge and path rules as challenges.

**Validation (Plan A Task 3 style):** every `prepares` entry names at least one **roadmap deliverable or assessment that stays independently required** (`assessed_independently` is non-empty), so a preparation link can never become a hidden replacement (revision 9); ids exist; every `outcome_ids` entry names an existing competency or project outcome; no entry appears in any `prereqs`; `roadmap_status: excluded` requires a reason; `source_url` and `checked_on` are present; `access` is set; `deliverable_verified: inspected` requires a `verification_scope` beyond `outline`; `included_in_core_hours: true` requires `inclusion_evidence`; `delta_hours` is never 0 when `included_in_core_hours` is `unverified`.

## 6. Workload

*Revision 8. This replaces revision 7's text-matching rule. A competency's "use" text naming a course does **not** prove that its practical work is inside the competency's hours.*

**Three figures, never added together:**
1. **Core:** competency hours plus P1–P5, M1 and M3 (2,222 h, Plan A H-1..H-4).
2. **Additional recommended resource practice:** the sum of `delta_hours` for links where `included_in_core_hours` is `false`. A link that is `unverified` is shown as **"to verify"**, never as zero.
3. **Optional extensions:** listed separately.

**The evidence used:** the curriculum's own `full.extraHours` field, which records how much longer the whole course takes than the parts the roadmap uses. Where the course has no `full` block, nothing proves inclusion.

| Link | Roadmap use (from `learn.use` or the brief) | Curriculum evidence | `included_in_core_hours` | Additional hours |
|---|---|---|---|---|
| Anthropic intro to evals → EV-03 O2, O3 | EV-03 recommends the whole course (4 lessons) | `full.whole` "about 1 h"; **`extraHours: 1`**, which conflicts with "whole course used". The hour may be the graded quiz, or the field may be relative to PM-17's partial use | **unverified** | to verify (at most 1 h per the data) |
| MCP intro → AI-26 O1 | AI-26 recommends all lessons | **No `full` block, no stated effort** | **unverified** | to verify |
| DLAI Governing AI Agents → GV-15 O2, O4 | GV-15 names all lessons **and the three labs** | `full.whole` "9 lessons, 3 labs and a graded quiz, about 1h 30m"; **`extraHours: 0`** | **unverified** (revision 9; it was `true`). The use and effort parts are met, but GV-15's 42 h isn't broken down per resource, so the budget part can't be shown. The paid graded quiz is outside core and not recommended | to verify (at most about 1.5 h for the whole course, per the data) |
| LangChain Agent Evals, "Build a Benchmark" → EV-10 O1, O5 | EV-10 uses Module 1 and lesson 2.3 only | **`extraHours: 4`** for the rest of the course; the benchmark build is in Module 2 | **false** | **at least 4 h** (lesson time). The capstone's own build time is **to verify** |
| LangChain Ambient Agents → P3 O3, O4 | The P3 brief: "use it as a worked reference, not a template" | No `full` block, no stated effort. P3's 90 h covers building P3, not completing this course | **false** (the brief doesn't ask the learner to complete it) | to verify |

**Revision 7 was wrong** (it said four of the five links add 0 h), **and so was revision 8** (it said Governing AI Agents adds 0 h). On the stricter rule, **no link is proven to add 0 h.** Two links add time (Build a Benchmark: at least 4 h; Ambient Agents: unmeasured), and three are unverified. **Figure 2 reads "at least 4 h, plus 4 items not yet measured".**

**Reuse rules ("extend, don't rebuild", made operational).** For each link, the roadmap exercise states what can be reused, what's new, what evidence to produce, and what the evaluator checks independently:

| Link | Can be reused | New work the roadmap requires | Evidence | Assessed independently |
|---|---|---|---|---|
| Intro to evals → EV-03 | The course's minimal eval as a starting example | A full eval plan for the learner's own feature: 3–5 quality dimensions with pass and fail examples, acceptance criteria set **before** results, and scenario coverage (O2–O6) | The eval plan document, with criteria dated before the first results | O2–O6. The course example earns nothing on its own |
| MCP intro → AI-26 | The course's server and client as a reference | Scoped permissions, user-delegated access, a dry run, an audit record for each write tool, and the security review (O2–O4) | Server repo, permission spec, threat notes | O2–O4 |
| Governing Agents labs → GV-15 | The lab's agent identity and catalogue setup as a pattern | An authority policy, limits per agent, run, tenant and period, escalation and shutdown (O1, O3, O5, O6), applied to P3's agent | Policy document and enforcement evidence in P3 | O1, O3, O5, O6, and whether O2 and O4 carry over to P3 |
| Build a Benchmark → EV-10 | The course's benchmark tasks and end-state tests | pass^k over at least 5 trials with intervals; a transcript failure matrix separating model regressions from harness bugs; ported to the roadmap's Langfuse stack (O2–O4, O6) | Benchmark repo and report | O2–O4, O6; for O1 and O5, the evaluator checks that the learner's own tasks were added |
| Ambient Agents → P3 | Patterns only (the brief already says reference, not template) | P3 as specified: the learner's own design, at least 4 tools, MCP, approval gates, tracing, outcome metrics | P3's deliverables | All of P3's outcomes |

**Verification status of these five links:** all are `deliverable_verified: described`, `verification_scope: [outline]`. No lab, notebook, rubric or submission page has been opened. R3 stays conditional until a verification pass opens each one and records its `verification_scope`.

- **Optional extensions:** unbounded by design, shown separately, never counted.

## 7. Decisions for you

| # | Question |
|---|---|
| **R1** | Add the resource-practice layer to Plan A, as a new task after the challenges, with the data model above? Or keep it as a documented audit only, for now? |
| **R2** | Progress for resource practice: **no tracking** (the default), or a single "done" tick per item? |
| **R3** | The 5 **"prepares"** links: approve as recommended preparation, never required? |
| **R4** | **Decided 11 Dec 2026:** state an arbitrary location that isn't where you're based (for example, "Reykjavík, Iceland") wherever a course requires one. The CS50 final projects stay optional extensions |
| **R5** | The data corrections (section 4, items 3–5): fix them in the generated curriculum source or through overrides? That's a separate change from this ecosystem work |

## 8. Unverified

- **Not settled by official pages:** CS224N, Udacity A/B Testing, *Obviously Awesome*, *The Mom Test*.
- **Capstone contents not described:** LangChain Production Monitoring, and Intro to LangChain's four projects.
- **Whether DeepLearning.AI's ungraded labs are free to audit:** implied, not stated.
- **Whether CS50P and CS50x videos require a stated location:** likely, not verified.
- **Most practical-work effort figures:** not stated by the providers.

---

## Appendix: all 73 audited resources

The "Labs, assignments or exercises" column is a clipped summary; the full text and sources are in the result files.

| Resource | Type | Kind | Official projects | Labs, assignments or exercises | Practical paywalled | Used by |
|---|---|---|---|---|---|---|
| anthropic-academy-intro-evals | course | project-bearing | Build your own small eval | 1 graded course quiz; passing it earns the completion badge | partly | PM-17, EV-03 |
| anthropic-academy-mcp-intro | course | project-bearing | Document management system (course build) | 1 final assessment quiz ('Final assessment on MCP'). 10 lessons total. | unverified | AI-26 |
| cs50-cybersecurity | course | project-bearing | Final project | 5 assignments (one per week, 0-4), submitted through CS50 web forms; they are not coding l | no | SF-03 |
| cs50-sql | course | project-bearing | Final Project | Problem sets are SQL coding tasks submitted with submit50 and auto-graded via edX account; | no | AI-08 |
| cs50p | course | project-bearing | Final Project | Problem sets coded in a cs50.dev codespace via GitHub and submitted for automated feedback | no | AI-01 |
| cs50x | course | project-bearing | Final Project | Problem sets are auto-graded via submit50; no separate labs listed on the 2026 site. | no | AI-04 |
| dlai-claude-code | course | project-bearing | RAG chatbot codebase; E-commerce notebook to dashboard; Web app from a | 1 graded quiz (7 min), marked PRO; 2 readings (course notes; prompts and summaries). | partly | AI-31 |
| dlai-governing-ai-agents | course | project-bearing | HR Analytics Agent (built across Labs 1-3) | 1 graded quiz (10 min). | partly | GV-15 |
| dlai-pydantic-for-llm-workflows | course | project-bearing | [Optional] Hands-On Project | 1 graded quiz (7 min). Code examples are ungraded. | partly | AI-20 |
| figma-design-for-beginners-2025 | course | project-bearing | Portfolio website (course project) | none listed | no | PM-09 |
| langchain-academy-ambient-agents | course | project-bearing | Ambient email assistant | 6 modules, 28 lessons; no graded assignments listed | no | AI-25 |
| langchain-academy-deep-agents | course | project-bearing | Sales Assistant (Module 5: Putting It All Together) | unverified (page labels no labs or notebooks; Python and TypeScript setup lessons imply co | no | AI-25 |
| langchain-academy-deep-research | course | project-bearing | Deep Research with LangGraph | none graded; no quizzes listed | no | AI-23 |
| langchain-academy-improving-agents-evals | course | project-bearing | Capstone - Build a Benchmark | No quizzes listed; each module ends with a feedback item, not an assessment. | no | EV-10, EV-15 |
| langchain-academy-intro-langchain | course | project-bearing | Personal Chef (Module 1); Wedding Planner (Module 2); Email Assistant  | No graded assignments listed | no | AI-24 |
| langchain-academy-production-monitoring | course | project-bearing | Capstone Project | 4 labs, one per module: cost, product analytics, quality (latency/errors, user sentiment,  | no | EV-15 |
| madewithml | course | project-bearing | End-to-end ML content categorisation system (MLOps course running proj | None graded; companion GitHub repo GokuMohandas/Made-With-ML | no | AI-11 |
| maven-ai-evals-course | course | project-bearing | Build and instrument an AI agent (course-long build) | 6 optional coding assignments implementing evals from scratch, each with solutions and wal | yes | EV-03 |
| stanford-cs329z-2026 | lecture-series | project-bearing | Quarter-long course project | 2 homeworks; assignment repos are on GitHub; quizzes not mentioned on the site | no | AI-24 |
| amplitude-north-star | book | exercise-only | - | none | no | PM-12 |
| book-continuous-discovery | book | exercise-only | - | none | yes | PM-06 |
| dlai-a2a | course | exercise-only | - | 1 graded quiz (10 min) | partly | AI-26 |
| dlai-agentic-ai | course | exercise-only | - | 3 graded code assignments: M2 Graded Lab (reflection), M3 Graded Lab (tool use), M5 Graded | yes | AI-24, AI-25 |
| dlai-building-toward-computer-use | course | exercise-only | - | 1 graded quiz (10 min), marked as a PRO graded assignment | partly | AI-30 |
| dlai-context-engineering | course | exercise-only | - | Module 1 graded quiz (15 min) verified. The 'full' field's 6 graded assignments is unverif | partly | AI-23, AI-24 |
| dlai-deep-learning-specialization | specialization | exercise-only | - | 14 programming assignments (Jupyter notebooks): Course 1: 3, Course 2: 3, Course 3: 0, Cou | yes | AI-14, AI-16 |
| dlai-eval-agentic-apps | course | exercise-only | - | 6 ungraded code labs: M1 Lab 1 Trace an Agent with Python (30m), M1 Lab 2 Trace an Agent w | partly | EV-03, EV-04, EV-08, EV-10, EV-13, EV-15 |
| dlai-generative-ai-with-llms | course | exercise-only | - | 3 coding labs: Lab 1 summarise dialogue with prompt engineering on a generative model; Lab | partly | AI-18 |
| dlai-math-for-ml | specialization | exercise-only | - | Graded quiz per week (C1W1: 1 graded quiz). Graded notebooks and quizzes are part of the p | partly | SF-01, AI-12 |
| dlai-mcp-anthropic | course | exercise-only | - | 1 graded quiz (10 min) | partly | AI-26 |
| dlai-ml-specialization | specialization | exercise-only | - | Graded quizzes (Week 1 has 3) and graded programming notebooks; total count unverified (th | partly | AI-13 |
| dlai-open-source-models-hugging-face | course | exercise-only | - | 13 ungraded code-example notebooks (lessons 3-15: NLP, translation/summarization, sentence | partly | AI-30 |
| dlai-preprocessing-unstructured-data | course | exercise-only | - | 1 graded quiz (10 min) | partly | AI-11 |
| dlai-rag | course | exercise-only | - | 5 graded quizzes + 5 graded programming assignments (one per module, about 3 h each): intr | partly | AI-21, AI-22 |
| dlai-transformers-in-practice | course | exercise-only | - | 3 graded code assignments (Module 1 'Programming Assignment: Structured Output and RAG', M | yes | AI-17 |
| fairml-book | book | exercise-only | - | none | no | GV-11 |
| google-mlcc | course | exercise-only | - | 4 Colab programming exercises (Keras): Linear regression; Classification; Statistics and b | no | AI-11, AI-13, AI-14 |
| hf-llm-course | course | exercise-only | - | No graded coding assignments; quizzes are multiple choice | no | AI-16 |
| karpathy-zero-to-hero | lecture-series | exercise-only | - | No graded assignments. Lecture notebooks (Jupyter) are provided for Lectures 1-6; Lecture  | no | AI-14 |
| langchain-academy-agent-server | course | exercise-only | - | None listed; no quizzes listed. 37 items across 6 modules plus welcome and conclusion. | no | AI-28 |
| langchain-academy-intro-langgraph | course | exercise-only | - | Jupyter notebooks for every lesson in Modules 0-6 in the official langchain-academy GitHub | no | AI-25 |
| langchain-academy-intro-langsmith | course | exercise-only | - | No graded assignments, quizzes or named labs on the course page | no | SF-07, EV-13 |
| langchain-academy-langchain-essentials | course | exercise-only | - | none listed (no quizzes) | no | AI-20 |
| langchain-academy-langgraph-essentials | course | exercise-only | - | None listed; no quizzes. | no | AI-24 |
| langchain-academy-managed-agents | course | exercise-only | - | 3 labs: Module 1 Lab, Module 2 Lab, Module 3 Lab; contents not described | no | AI-28 |
| missing-semester | lecture-series | exercise-only | - | none graded | no | AI-02, AI-03, AI-04, AI-31 |
| openintro-stats | book | exercise-only | - | One lab per chapter (9 chapters): R (Base and Tidyverse), Python for most chapters (not Ch | no | SF-01 |
| scikit-learn-mooc | course | exercise-only | - | Per-section quizzes plus a wrap-up quiz at the end of each module; the quizzes are taken o | no | AI-13 |
| anthropic-academy-ai-fluency | course | quiz-only | - | One course quiz plus a final assessment that earns a completion badge; format and length n | no | GV-07, SF-08 |
| anthropic-academy-claude-api | course | quiz-only | - | No labs or graded coding assignments listed. Several lessons are code-along walkthroughs ( | no | AI-17, AI-19, AI-20 |
| anthropic-academy-claude-code-in-action | course | quiz-only | - | One course quiz; no labs or graded assignments listed | no | AI-31 |
| dlai-ai-for-everyone | course | quiz-only | - | 4 graded quizzes, one per week, about 30 min each | yes | PM-01 |
| dlai-generative-ai-for-everyone | course | quiz-only | - | 6 graded quizzes, 2 per week (e.g. 'What is Generative AI?', 'Generative AI applications', | partly | PM-07 |
| dlai-how-transformer-llms-work | course | quiz-only | - | 1 graded quiz (10 min) | unverified | AI-16 |
| dlai-spec-driven-development | course | quiz-only | - | 1 graded quiz (10 min) plus an optional quiz reading | partly | AI-31 |
| ms-learn-cloud-concepts | course | quiz-only | - | 3 module assessments; no sandbox exercises in this path | no | AI-28 |
| book-ai-engineering | book | reading-only | - | none | no | AI-18 |
| cs230-2025 | lecture-series | reading-only | - | The Stanford course's programming assignments and quizzes run on Coursera for enrolled stu | no | AI-14 |
| kohavi-book | book | reading-only | - | none | no | PM-13 |
| langchain-academy-dcode-essentials | course | reading-only | - | none listed | no | AI-31 |
| mckinney-pda3 | book | reading-only | - | none | no | AI-10 |
| molnar-iml | book | reading-only | - | None; an appendix lists R packages used, suggesting R-based examples, but no runnable note | no | GV-12 |
| pro-git | book | reading-only | - | none | no | AI-03 |
| shape-up | book | reading-only | - | none | no | PM-10 |
| sre-book | book | reading-only | - | none | no | GV-14 |
| sre-slo | book | reading-only | - | none | no | PM-08, AI-29, EV-15 |
| sre-workbook-canary | book | reading-only | - | None. | no | AI-28 |
| stanford-cs229-2026 | lecture-series | reading-only | - | The live course has problem sets, but the Spring 2026 course documents are shared only wit | yes | AI-13 |
| wardley-maps-book | book | reading-only | - | none | no | PM-04 |
| book-mom-test | book | unverified | - | none (book) | unverified | PM-05 |
| book-obviously-awesome | book | unverified | - | none (book) | partly | PM-02 |
| cs224n-2024 | lecture-series | unverified | - | unverified: the companion Stanford course site has weekly assignments (a public A4 handout | unverified | AI-16 |
| udacity-ab-testing | course | unverified | - | unverified | unverified | PM-13 |