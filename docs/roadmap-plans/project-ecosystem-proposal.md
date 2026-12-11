# Practical project ecosystem: research and proposal for discussion

*Roadmap v1.3.0 (frozen 9 Dec 2026), read from `src/content/roadmap/curriculum.json`; 11 Dec 2026. Research only: no file, data, project, prerequisite or UI change was made.*

## The short version

The roadmap's practical problem is not that it lacks practice. **Every one of the 89 competencies already has a concrete, scenario-based exercise**, most of them small projects in their own right: interviews, prototypes tested with users, eval sets, threat models, a churn model, an A/B analysis, a tabletop. About 1,794 of the 2,124 hours sit in competencies, and their exercises are where most of that time goes. The five projects add 325 hours (15%).

What is actually missing, from the data:

1. **No AI-product portfolio piece until phase 3.** P1 (phase 2) is a currency-conversion tool, not an AI feature. The first AI product the learner can show is P2, after roughly 900 hours. Meanwhile phase 2 already contains a coherent AI build that five exercises reuse (the AI-20 refund-extraction app), but it is not recognised as a project.
2. **Phase 5 practice is real but unbound.** EV-15, GV-14, AI-28, AI-29, GV-08 and PM-17 all operate on the P2 system, yet no project credits them. Four of them (EV-15, GV-14, AI-28, AI-29) appear in no project at all, so their evidence is scattered.
3. **Everything is simulated.** Real people appear only in discovery and testing (PM-05 interviews, PM-06 prototype tests, PM-09 think-alouds, EV-17 study, GV-14 tabletop, PM-11 demo). There is no point where the learner ships something, real people use it, and the learner operates, measures and improves it. That loop is the core of the target identity ("lead AI product initiatives from discovery through deployment and continuous improvement").
4. **One domain throughout.** Almost every exercise uses the same fictional customer-support platform. That is deliberate and valuable, since artefacts carry forward, but transfer to an unfamiliar domain is never practised until P5 (and only if the learner picks another market).
5. **No fast-judgement practice.** Every practical item is a multi-hour build or document. Nothing trains the quick diagnosis an AI PM does daily and is tested on in interviews: reading ten failing outputs, spotting a flawed eval set, calling ship or hold from a results table.
6. **Some practical work is duplicated.** Model comparison happens in AI-18 and again in PM-20 (and in P5). Model retirement happens in the P4 deprecation regression, PM-17 and the EV-15 canary.

The smallest credible response: **one new practical layer (a short challenge bank), crediting two existing chains as named mini-projects, one phase-5 integration, consolidating the duplicates, and one optional real-world pilot.** No new major project is justified by coverage alone. The pilot is justified by capability, and it is your call.

---

## Part 1: Existing practical coverage audit

| Phase (hours) | Core capabilities by the end | Existing practical experiences (from the data) | Major gaps | Project coverage | Practical work needed |
|---|---|---|---|---|---|
| **1 Foundations** (216 h) | How LLMs and agents behave; Python, Git, APIs, SQL; first discovery, planning, measurement and principles habits | SF-08 run log across assistants; PM-05 five real interviews and readout; PM-10 quarter plan with RICE; PM-01 product assessment; EV-01 hand-grading 30 drafts; GV-01 principles to requirements; SF-04 lifecycle map; SF-05 automation table; AI-01, AI-03, AI-06, AI-08 small builds | No AI artefact the learner builds and judges end to end; all PM work is paper except interviews | None | **Little.** Exercises already mix doing and judging. A couple of short challenges help; a project here would be premature (no build skills yet) |
| **2 Data, ML literacy, first LLM apps** (505 h) | Data and statistics for decisions; ML literacy; first LLM apps via coding agents; first error analysis; problem framing, opportunity scoring, metrics | AI-20 extraction app (tools, schema, retries), reused by EV-07 graders and EV-14 failure taxonomy; AI-19 40-case prompt eval; AI-17 variance runs; SF-07 tracing; AI-13 churn model; SF-01 CSAT inference; PM-06 opportunity tree, **prototype tested with 3 users**; PM-07 scored portfolio; PM-12 metric tree + SQL; PM-18 decision memo; PM-22 teardowns and timed cases; GV-03, GV-05 risk register | The AI-20 chain is the phase's real AI project but is invisible as one; P1 is not an AI product; the PM chain (PM-05 to PM-18) is also unnamed | P1 (25 h, AI pillar only, plus PM-06) | **Recognise what exists** (two named mini-projects, no new build); a few challenges for diagnosis speed |
| **3 Deep learning, retrieval, RAG** (550 h) | Retrieval and RAG, evaluation design and datasets, security, privacy, regulation, PRDs, AI UX, economics | AI-21 search comparison; AI-22 RAG with permissions; AI-18 three-model comparison with router; EV-03 eval plan, EV-04 golden set, EV-02 statistics, EV-09 RAG eval, EV-05 annotation; GV-09 threat model, GV-10 privacy, GV-02 classification; PM-08 PRD, PM-09 redesign with five think-alouds, PM-14 cost model; GV-07 inventory | Few: dense and well integrated through P2 | P2 (90 h, 17 competencies) | **None new.** P2 is the strongest-integrated block in the roadmap |
| **4 Agents and evaluation depth** (492 h) | Agents and MCP, judges, adversarial testing, eval operations, agent governance, pilots, experiments, team leadership | AI-24 agent, AI-26 MCP spec, EV-08 judge calibration, EV-10 agent eval, EV-11 red teaming, EV-13 harness and CI gate, EV-17 human-AI study, GV-15 authority policy in code, GV-12 system card, GV-06 impact assessment, GV-11 fairness, PM-11 pilot plan and demo, PM-13 A/B analysis, PM-21 operating note | Heavy but integrated through P3 and P4; overlap of model-change work with phase 5 | P3 (90 h), P4 (50 h) | **None new.** Consolidate the model-retirement duplication |
| **5 Production and governance in practice** (203 h) | Architecture, operations, monitoring, release decisions, governance controls | EV-15 two-week simulated monitoring + canary; GV-14 runbook + tabletop; AI-28 CI eval gate + rollback; AI-29 SLOs + caching + runbook; GV-08 lifecycle controls; PM-17 model retirement record; EV-16 release recommendation; PM-16 enterprise readiness; GV-13 vendor assessment; AI-27 architecture | Practice is good but **unbound**: no project ties operations into one story or credits EV-15, GV-14, AI-28, AI-29. And it is all simulated traffic | None | **One integration** (operations pack on P2), with an **optional real pilot** as the stronger form |
| **6 Strategy, leadership, capstone** (234 h) | Strategy, build-buy-partner, provider strategy, adoption leadership, the proposal | PM-04 three-option costing; PM-19 adoption plan; PM-20 provider comparison (repeats AI-18); AI-30 emerging capability test; EV-12 eval delta | Duplication (PM-20 vs AI-18); no practice defending decisions live | P5 (70 h, 22 competencies) | **None new.** Consolidate PM-20; add a defend-it challenge |

**Competencies with no project credit (27):** PM-01, PM-10, SF-08, GV-01 (phase 1); AI-10, AI-12, AI-13, AI-17, AI-19, GV-03, PM-22 (phase 2); AI-09, AI-11, AI-14, AI-16, GV-02, GV-07 (phase 3); PM-21, AI-23, AI-25, GV-11 (phase 4); AI-28, AI-29, EV-15, GV-14 (phase 5); AI-30, EV-12 (phase 6). Most are fine standalone (literacy items with a small exercise). The ones that matter are **AI-19, AI-17 and GV-03** (feeding the unnamed phase-2 chain) and **EV-15, GV-14, AI-28, AI-29** (the unbound phase-5 work).

---

## Part 2: Practical learning architecture

Four layers, each with one job and no overlap:

| Layer | Job | Size | Evidence | Exists today? |
|---|---|---|---|---|
| **Competency exercise** | Learn one capability by doing it once, properly | 4 to 30 h inside the competency | The exercise artefact | Yes, all 89 |
| **Practical challenge** | Apply a capability fast, in an unfamiliar domain, under time | 30 to 60 min | A dated, self-scored answer | **No** (proposed) |
| **Mini-project** | Bind a chain of exercises that already build on one artefact into one named, showable piece | 3 to 15 h *on top* of the exercises | A repository or pack with a walkthrough | **No** (proposed, mostly by crediting what exists) |
| **Major project** | Integrate many capabilities into a portfolio-grade product with real trade-offs | 25 to 90 h | P1 to P5 deliverables | Yes, P1 to P5 |

The rules that keep them from duplicating each other:

- **Exercises stay the unit of learning.** Projects never re-teach; they reuse exercise artefacts (as P2 to P5 already do: the AI-20 graders become P2 graders become P4 graders).
- **Mini-projects add only what binds**: a walkthrough, a one-page product framing, the missing integration step. If a mini-project would redo an exercise, it is rejected.
- **Challenges never reuse the support-platform scenario.** Their whole value is transfer and speed, so they use other domains (healthcare scheduling, insurance claims, HR, retail, banking) and short timeboxes.
- **Credit follows the work.** A competency practised on a project's artefact should be credited to that project, so evidence is in one place.

---

## Part 3: Candidate portfolio

Each candidate below was challenged against the questions in the brief. Rejected ideas are in Part 5.

### Mini-project M1: Refund-request extraction app (phase 2). *Recommended. Credit an existing chain.*

- **Scenario:** the app from AI-20 (refund and return requests from fictional customer emails, two tools, schema validation, retries) that AI-19, EV-07 and EV-14 already build on, and that SF-07 traces.
- **Why phase 2:** it is the phase's real AI build and the learner's first AI product; today it only shows up as separate exercise artefacts.
- **Competencies applied:** AI-17, AI-19, AI-20, EV-07, EV-14, SF-07; AI-31 for directing the agent.
- **What the learner adds (new work only):**
  1. a one-page product framing: user, job, success metric, quality bar (borrowing PM-22's quality-bar step);
  2. a before-and-after note showing one improvement driven by the EV-14 taxonomy and measured with the EV-07 graders;
  3. a 15-minute recorded walkthrough.
- **Deliverables:** the existing repository, plus the framing page, the improvement note and the walkthrough.
- **Capability shown:** owning an AI feature from requirement to measured improvement, not only building it.
- **Effort:** about 4 to 6 h on top of the exercises.
- **Overlap:** none new; it is the binding layer.
- **Dependencies:** strict AI-20 and EV-14; recommended EV-07 and SF-07.
- **Success:** the improvement is measured on the same test set before and after; the walkthrough explains every failure category and the fix.

### Mini-project M2: Stalled-tickets discovery to decision (phases 1 to 2). *Optional. Credit an existing chain.*

- **Scenario:** the PM chain the data already threads: PM-05 interviews → PM-06 opportunity tree and tested prototype → PM-07 AI-fit scoring → PM-12 metric tree → PM-18 decision memo.
- **What the learner adds:** one 10-slide decision narrative linking the five artefacts, and a recorded five-minute pitch.
- **Why:** it gives the PM pillar an early, showable discovery-to-decision piece (the PM pillar's first integrated evidence is otherwise P5).
- **Effort:** 3 to 4 h. **Success:** a reviewer can trace each claim in the pitch to an interview quote or a number.
- **Why optional:** the value is mostly presentation; if you would rather keep projects as builds, skip it.

### Mini-project M3: Operations pack for the knowledge assistant (phase 5). *Recommended. A real integration.*

- **Scenario:** run P2 through one continuous, scripted two-week operating period instead of separate exercises: EV-15's mid-period event is detected by monitoring, it triggers a GV-14 incident, the fix ships through the AI-28 gate with a rollback, it is recorded under the GV-08 controls, and the period ends with the PM-17 model change and the EV-16 release decision.
- **Competencies applied:** EV-15, GV-14, AI-28, AI-29, GV-08, PM-17, EV-16.
- **What the learner adds:** the joined-up timeline and an operations pack (dashboard, incident record, change log, decision). The existing exercises still produce their pieces; the drill sequences them on one clock so one event flows through every control.
- **Capability shown:** operating an AI product, not only planning to.
- **Effort:** about 10 to 15 h on top of the exercises, partly offset by removing the duplicated model-change work (Part 5).
- **Dependencies:** strict P2, EV-13, AI-28; recommended P4.
- **Success:** the event is detected by a defined threshold rather than by the learner knowing it is coming; every step leaves a record with its owner and time; the post-incident review names a control change.

### Major project candidate P6: Live pilot with real users (phase 5). *Optional, your decision. The stronger form of M3.*

- **Scenario:** deploy a small AI assistant to real users for four weeks and operate it. The safest form reuses the P2 pipeline over a **public, consented corpus**: for example an open-source project's documentation, answering questions for its community with the maintainers' agreement, or a tool for a group you belong to. No employer data.
- **Why it earns a place:** it is the only candidate that adds a genuinely new capability, the full loop with real users (adoption, real failure modes, real feedback, measured impact, iteration). That loop is what the Lead-level PM identity claims. It also turns EV-15, GV-14, AI-29 and PM-11 from simulated into real.
- **Competencies applied:** EV-15, GV-14, AI-28, AI-29, GV-10 (real personal data now), GV-12 (real disclosure), PM-11 (a real pilot charter), PM-12 and PM-13 (real metrics; an A/B only if traffic allows), EV-16, PM-18.
- **Deliverables:**
  - pilot charter with go or no-go criteria written first;
  - privacy notice and data rules;
  - monitoring dashboard with real sampled grading;
  - at least one change shipped through the gate, with a before and after measure;
  - an incident or near-miss record (or a documented tabletop if none occurs);
  - a usage and outcome report;
  - a go, iterate or stop decision memo.
- **Effort:** 40 to 60 h over four to six weeks of calendar time. If it replaces the simulated parts of EV-15 and M3, the net addition is about 30 to 45 h.
- **Dependencies:** strict P2, EV-13, GV-10; recommended P4, PM-11.
- **Success:**
  - the charter's criteria predate the data;
  - no privacy incident;
  - real usage numbers with intervals;
  - a decision a reviewer would accept.
- **Risks:** finding willing users, privacy obligations for real questions, a public repository (logs must never be committed), cost caps, and calendar time.

### Practical challenge bank C1 to C12 (all phases). *Recommended: 12, two per phase.*

Each is 30 to 60 minutes, set in an unfamiliar domain, scored against a short rubric written with the challenge. Timeboxed and dated, so the score history shows growth.

| # | Phase | Challenge | Applies | Why it is not a duplicate |
|---|---|---|---|---|
| C1 | 1 | **Evidence or hype:** read a vendor's AI feature announcement; list each claim and the measurement you would demand | SF-08, EV-01 | EV-01 measures your own feature; this tests claims you did not design |
| C2 | 1 | **Automation level call:** a clinic's scheduling assistant has five actions; set each to suggest, draft, act-and-notify or act-silently, with the oversight control | SF-05 | SF-05 is one support scenario; this is transfer |
| C3 | 2 | **Ten failing outputs in 45 minutes:** open-code and group insurance-claim extraction failures | EV-14 | EV-14 takes days on your own app; this is speed and transfer |
| C4 | 2 | **The metric that lies:** a dashboard shows deflection up 20%; find why that might be bad news and the guardrail missing | PM-12, SF-01 | Diagnosis of someone else's metrics, not designing your own |
| C5 | 3 | **Broken golden set:** find the flaws in a given HR-policy eval set (leakage, no unanswerables, skew, ambiguous labels) | EV-04 | Reviewing, not building |
| C6 | 3 | **Retrieval or generation?** Classify ten RAG failures from a bank's assistant and name the fix layer | EV-09, AI-22 | Classification drill on unseen traces |
| C7 | 4 | **Can we trust the judge?** Given a judge-versus-human confusion table, decide whether to use it and how | EV-08 | Decision from evidence, not calibration work |
| C8 | 4 | **Permission review:** an HR agent's tool list; classify autonomy and find the dangerous combination | GV-15, AI-26 | Review of someone else's agent |
| C9 | 5 | **Ship or hold in 30 minutes:** results with intervals, one red-team finding, one cost overrun; write the call | EV-16 | Timed version of the release decision |
| C10 | 5 | **The first 15 minutes of an incident:** a retail assistant leaks another customer's address; write the first actions and messages | GV-14 | Timed and unseen, unlike the planned tabletop |
| C11 | 6 | **Build, buy or partner in 45 minutes:** a logistics firm's document extraction | PM-04 | Transfer and speed |
| C12 | 6 | **Hostile Q&A:** defend your P4 release memo against ten hard questions, recorded | PM-18, EV-16 | Live defence, which nothing else practises |

- **Prepares:** C3 before M1, C5 and C6 before P2's evaluation, C7 and C8 before P3 and P4, C9 and C10 before M3 or P6, C12 before P5.
- **Requirement level:** recommended, not required: they add fluency and interview readiness, not new competencies.
- **Authoring cost:** each needs a short scenario, its materials (ten outputs, a table, a dataset) and a rubric. About 1 to 2 h of content work each.

---

## Part 4: Recommended sequence

`existing` = unchanged; `new` = proposed. P1 to P5 and all their prerequisites stay exactly as they are.

| Phase | Practical sequence |
|---|---|
| 1 | Exercises as today → C1, C2 → (M2 starts: PM-05 interviews) |
| 2 | Exercises → **P1** `existing` → C3, C4 → **M1** `new` (after EV-14) → (M2 completes after PM-18) |
| 3 | Exercises → C5, C6 → **P2** `existing` |
| 4 | Exercises → C7, C8 → **P3** `existing` → **P4** `existing` |
| 5 | Exercises → C9, C10 → **M3** `new`, or **P6 live pilot** `new, optional` in its place |
| 6 | Exercises → C11, C12 → **P5** `existing` |

Prerequisites are kept light:

- **M1:** strict AI-20 and EV-14 only.
- **M3:** strict P2 and AI-28.
- **P6:** strict P2 and GV-10.
- **Challenges:** no prerequisites; they are marked "best after" a competency.

---

## Part 5: Coverage and overlap audit

**Gaining practical coverage or credit:** AI-17, AI-19 (M1); EV-15, GV-14, AI-28, AI-29 (M3 or P6); real-user practice for EV-15, GV-10, GV-12, PM-11, PM-12 (P6 only); fast diagnosis and transfer across EV-04, EV-08, EV-09, EV-14, EV-16, GV-14, GV-15, PM-04, PM-12, PM-18 (challenges).

**Remaining theory-light, on purpose:** AI-12, AI-14, AI-16 (just-in-time literacy, small notebooks already), AI-09, AI-11, AI-23 (decision notes are the right practice for a PM), AI-25 (intentionally light), GV-02 (classification memo is the practice), EV-12 (a one-page delta is enough at specialist level). Adding projects here would build engineering depth the identity does not need.

**Existing exercises that are sufficient:** discovery and prototyping (PM-05, PM-06 with three user tests), AI UX (PM-09 with five think-alouds), experiments (PM-13), fairness (GV-11), human-AI study (EV-17), agents (P3), evaluation operations (P4).

**Overlaps to consolidate (proposals, not changes):**

1. **Model comparison three times.** AI-18 (phase 3: 100 labelled items, three models, router), PM-20 (phase 6: a new set of 30 messages, three options) and P5's provider comparison. Proposal: PM-20 reuses the AI-18 set and adds only the open-weight option, terms and exit; P5 cites PM-20. Saves about 6 to 8 h and makes the numbers consistent.
2. **Model retirement three times.** The P4 deprecation regression (phase 4), PM-17's retirement decision record (phase 5) and EV-15's canary model swap. Proposal: P4 keeps the regression run; PM-17 becomes the decision and communication layer on top of P4's results; EV-15's canary is the rollout of that same change. M3 then strings them into one story. Saves about 6 h.
3. **Three canary plans** (AI-28 paragraph, EV-15 run, PM-17 staged rollout) are covered by consolidation 2.

**Rejected or deferred:**

- **A phase-1 major project:** no build skills yet; the exercises already do the job.
- **A separate AI UX mini-project:** PM-09 already prototypes and tests with five users.
- **A model-comparison mini-project:** AI-18 covers it; adding one deepens the duplication above.
- **A build-versus-buy mini-project:** PM-04 covers it; C11 adds speed and transfer at a fraction of the cost.
- **A RAG-experiments mini-project:** AI-21 and AI-22 already compare BM25, dense and hybrid retrieval with metrics.
- **A fine-tuning project:** the roadmap deliberately rests fine-tuning on reading and error analysis (AI-18); a trial would be engineering depth for little product judgement.
- **A multi-agent project:** AI-25 is intentionally light, and the industry guidance favours simple workflows first.
- **A second capstone, or splitting P5:** P5 already integrates 22 competencies.

---

## Part 6: Workload assessment

| Addition | Added hours | Offset | Net |
|---|---|---|---|
| Challenges C1 to C12 | 9 to 12 | none | +9 to 12 |
| M1 | 4 to 6 | none | +4 to 6 |
| M2 (optional) | 3 to 4 | none | +3 to 4 |
| M3 | 10 to 15 | about 12 (consolidations 1 and 2) | about 0 to +3 |
| **Minimum set** (challenges, M1, M3, consolidations) | | | **about +15 to 20 h (under 1% of 2,124 h)** |
| P6 live pilot instead of M3 (optional) | 40 to 60 | about 10 (simulated EV-15 parts) plus M3 not needed | +30 to 45 |

At the roadmap's 13 to 20 hours a week, the minimum set is about one extra week over a two-to-three-year plan. The pilot adds two to three weeks of effort but four to six weeks of calendar time, because real usage needs time to accumulate.

Practical work as a share of the roadmap barely moves. It is already the majority, because most competency hours are exercise time; the change is in **kind** (speed, transfer, operation, real users), not volume.

---

## Part 7: Final recommendations

**Minimum recommended additions:**

1. **Challenge bank C1 to C12** (recommended, two per phase, other domains, timeboxed).
2. **M1 refund-extraction app:** credit the existing phase-2 chain, adding a framing page, a measured improvement and a walkthrough.
3. **M3 operations pack on P2:** one continuous operating story in phase 5.
4. **Consolidate** model comparison (PM-20 reuses AI-18) and model retirement (P4 → PM-17 → EV-15).

**Optional additions:**

- **P6 live pilot with real users** (replaces M3 if chosen).
- **M2 discovery-to-decision pack.**

**Reject:** the ideas listed under "Rejected or deferred" above.

**Questions that need your decision:**

1. **Real users in phase 5?** Are you willing to run a four-week pilot with real people on a public, consented corpus, given the privacy duties and a public repository? This decides between M3 and P6.
2. **One domain or several?** Keep the support platform as the single thread for exercises and projects (with challenges as the only other domains), or let P2 or P3 run in a domain you choose?
3. **A new "mini-project" tier in the Projects tab?** This would be a data and UI change: M1 to M3 as tracked items, with the transit line and board showing them. Or keep them as notes on the competencies.
4. **Credit changes:** should EV-15, GV-14, AI-28 and AI-29 be credited to M3 (or P4), and AI-17 and AI-19 to M1, so their evidence lives in one place?
5. **Challenge answers:** should each challenge ship with a reference answer (more authoring, and a risk of anchoring), or with a rubric only?
6. **Consolidations:** accept the PM-20 and PM-17 changes? They edit competency exercises, which you froze in v1.3.0.

**Missing information (not inventable from the data):**

- whether you have access to willing pilot users or a community;
- how much calendar time you can give phase 5;
- whether your employer's policies allow a public pilot in your own name;
- your appetite for curriculum authoring (the challenge materials).

## External standards: what the research says and how it shaped this proposal

Sources were fetched on 11 Dec 2026; anything that could not be verified is marked.

**Sequencing and the practical method the roadmap already follows**

- **roadmap.sh has no AI Product Manager roadmap.** `/ai-product-manager` returns 404.
  - Its [AI Engineer roadmap](https://roadmap.sh/ai-engineer) orders applied topics as APIs, then prompts, then safety, then embeddings and RAG, then agents. Our phases 2 to 4 follow the same order.
  - Its [projects page](https://roadmap.sh/ai-engineer/projects) lists a single API project, so it is not a source of project design.
- **Error analysis is the core practical method.** Hamel Husain's [field guide](https://hamel.dev/blog/posts/field-guide/) and ["Your AI product needs evals"](https://hamel.dev/blog/posts/evals/) describe the loop: open-code the failures, build a taxonomy, count it, fix the top category, re-measure.
  - EV-14 already teaches this loop.
  - **M1** turns it into a measured improvement on the learner's own app.
  - **C3** practises it fast on someone else's outputs.
- **Anthropic's [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)** advises:
  - starting from 20 to 50 tasks drawn from real failures;
  - multiple trials, reporting pass@k against pass^k;
  - keeping capability suites separate from regression suites.

  Two consequences here:
  - P3 and EV-10 already run each task five times. Whether their reports should show pass^k is a refinement to the existing exercise, not a new project.
  - **M3** and **P6** are where capability cases "graduate" into the regression gate.
- **Anthropic's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)** favours the simplest pattern that works, and so does OpenAI's [practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf).
  - P3 already ends with "which steps a fixed workflow would have handled more safely".
  - OpenAI's low, medium and high tool-risk rating is the pattern behind **C8**.
- **OpenAI's [receipt-inspection cookbook](https://developers.openai.com/cookbook/examples/partners/eval_driven_system_design/receipt_inspection)** turns error rates into a dollar cost model. PM-14 already includes the cost of a wrong answer, so this is covered, not a gap.
  - OpenAI is deprecating its hosted Evals platform. No proposal here depends on it; P4 uses Promptfoo or Inspect.

**Hands-on course patterns**

- **DeepLearning.AI**:
  - [Building Systems with the ChatGPT API](https://www.deeplearning.ai/short-courses/building-systems-with-chatgpt/) builds one system in layers, with evaluation last.
  - [AI Agents in LangGraph](https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/) ends with a spec-first build.
  - [Evaluating AI Agents](https://www.deeplearning.ai/short-courses/evaluating-ai-agents/) runs tracing, then code checks and judges, then experiments, then production monitoring.

  These match the roadmap's own shape: one system grown across exercises, a spec before the code (AI-31), evaluation layered in. They are free during the platform beta; certificates are paid. The official wording of AI for Everyone's "Building AI Projects" week (technical and business diligence before committing) could not be verified; secondary summaries match PM-07.
- **Human-AI design and governance worksheets** are already the material of PM-09, GV-03 and GV-08:
  - the [PAIR Guidebook](https://pair.withgoogle.com/guidebook-v2/) (its worksheet pages could not be read);
  - the [HAX Toolkit](https://www.microsoft.com/en-us/haxtoolkit/) and its failure-generating Playbook;
  - the [NIST AI RMF Playbook](https://airc.nist.gov/airmf-resources/playbook/), downloadable as CSV.

  The HAX Playbook could supply the failure scenarios for **C2** and **C10**.
- **SVPG's [AI Product Management](https://www.svpg.com/ai-product-management/)** frames the AI PM as owner of four risks (value, usability, feasibility, viability). Every candidate here was checked against one of them.

**Hiring signals: the case for real use**

- **Anthropic's Product Manager posting** ([Claude Science](https://job-boards.greenhouse.io/anthropic/jobs/5394887008)) asks for people who:
  - have personally built evals;
  - prototype before engineering commits;
  - diagnose where a model underperforms;
  - own launch readiness and staged rollouts.

  The roadmap's exercises cover the first three. The fourth, launching and operating with real users, is exactly what only **P6** would add.
- **O'Reilly Radar's [five skills an AI PM uses every day](https://www.oreilly.com/radar/the-five-skills-i-actually-use-every-day-as-an-ai-pm-and-how-you-can-too/)** suggests micro-artefacts: a 20-example labelled eval, a trace-versus-guess write-up, and "reverse-engineer three ways a feature might have been built". The last is a strong extra challenge.
  - **C13 (optional), Three ways it was built:** pick a live AI feature and propose three plausible architectures, the evidence for each, and how to tell them apart. Best after AI-22 or AI-24; applies AI-27, PM-22.
  - It complements PM-22's teardowns, which look at the product, not the build.
- **Lenny's Newsletter** episodes with Kevin Weil and with Husain and Shankar treat eval writing as a core PM skill. These are mostly paywalled and were read through secondary summaries, so they are cited as context only.

**What the research did not change:** none of these sources argues for more projects. They argue for evaluation-driven iteration, the simplest working pattern, and real-user evidence. That supports keeping additions small and spending them on speed (challenges), binding (M1, M3) and real operation (P6).
