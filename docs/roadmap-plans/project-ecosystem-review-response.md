# Response to the review of the practical project ecosystem proposal

*Companion to `project-ecosystem-proposal.md` (the original proposal, unchanged). 11 Dec 2026. Research only: no curriculum, project, prerequisite, code or UI change was made. Every claim below was re-checked against `src/content/roadmap/curriculum.json` v1.3.0.*

## Where the review is right, and the proposal changes

| Review point | Re-checked against the data | Revised position |
|---|---|---|
| **Consolidate only when the learning outcome is duplicated** | AI-18's outcomes are model selection on your own labelled data, a cheap-to-strong router, prompting vs RAG vs fine-tuning, and a revisit trigger. PM-20's are vendor strategy, open vs closed trade-offs, multi-provider failover, negotiation inputs and a model watch. **Different outcomes.** The model-retirement trio also differs: P4 runs the regression (evaluation), PM-17 makes the decision and tells clients (product lifecycle), EV-15 rolls it out as a canary (operations). PM-17 already says "reuse a golden set or build a small one". | **Withdrawn as consolidation.** What remains is artefact reuse: PM-20 may run its quality comparison on the AI-18 labelled set, since its model-watch outcome already asks for "your own evaluation set". That is a one-line option in an exercise, not a merge. Saving: about 3 to 4 h, not 12. |
| **M1 must be more than "it works"** | AI-20 builds the app. EV-07 adds a 40-email test set and graders. **EV-14 already requires "make one fix, and measure the change on the same set"**, so the measured improvement the proposal counted as new work already exists. | M1 is redefined below. Its genuinely new parts are framing, written requirements and acceptance criteria, a design decision record, a final evaluation run and the walkthrough. |
| **M2: investigate overlap** | P5 already requires "customer problem and discovery evidence (at least five interviews or a documented substitute)" plus strategy. PM-22 already ends with "one portfolio case study from your own work or a project here". | **M2 dropped.** Its only addition (a narrative) is covered by P5's evidence pack and PM-22's case study. |
| **Twelve challenges is arbitrary** | Seven of the twelve repeat what an existing exercise already practises, in a different setting. | **Six challenges**, placed only where a gap exists. Each has a reference answer and a rubric (below). |
| **P6 needs a feasibility study before any status** | The roadmap has no participant or data assumptions to lean on. | P6 is framed as a professional extension with an entry test, not a roadmap requirement (below). |
| **Mini-project vs challenge vs exercise; an exercise can stay an exercise** | Agreed. It is the same layer model as the proposal's Part 2, minus the urge to promote exercises. | Only two items are promoted: M1 and M3. Everything else stays a competency exercise. |

---

## M1: Refund-request extraction app (phase 2). Full definition.

**Objective:** own a small AI feature end to end: framed, specified, built through a coding agent, evaluated on representative cases, improved by measurement, and explained with its limits.

**Scenario:** a fictional support platform's two client companies receive refund and return requests by email and chat. Support agents re-key them into the billing system. The feature extracts each request, checks eligibility through two tools, and drafts a reply for an agent to approve.

| Element the review asks for | Where it comes from | New or reused |
|---|---|---|
| Problem framing | Half a page: user, job, today's cost, one success metric with a target (the P1 problem-statement pattern) | **New** (about 1 h) |
| Requirements and acceptance criteria | AI-20 is built "from your spec". M1 makes that spec a deliverable: behaviour rules, the needs-a-human cases, the blocked-reply rule, and acceptance criteria written as tests, in the AI-31 agent-ready format | **Formalised** (about 1 to 2 h) |
| Technical design decisions | A one-page decision record: schema, tool boundaries, retry and fallback, provider choice, redaction, cost and latency logging, each with the alternative rejected | **New** (about 1 to 2 h) |
| Working prototype | AI-20 | Reused |
| Evaluation on representative cases | EV-07's 40-email set (out-of-scope, malformed, five injections, five out-of-policy) and graders, plus the AI-19 dataset format | Reused |
| One measured improvement | EV-14: taxonomy from 100 traced emails, one fix, measured on the same set | Reused. M1 adds a final rerun of the EV-07 suite to show the fix broke nothing (about 0.5 h) |
| Walkthrough | 15 minutes, recorded: what it does, the design trade-offs, the failure categories, the limits, what you would do next | **New** (about 1 to 2 h) |

- **Strict prerequisites:** AI-20 and EV-14.
- **Recommended:** EV-07, SF-07, AI-31.
- **Demonstrates:** AI-19, AI-20, EV-07, EV-14, AI-31 (applied: SF-07, AI-17).
- **Added effort:** about 5 to 8 h on top of the exercises.
- **Success criteria:**
  - every acceptance criterion maps to at least one test or eval case;
  - the improvement is measured on the same set, and the final rerun shows no regression;
  - the walkthrough names at least two limits the evaluation does not cover;
  - a fresh clone runs from the README.
- **Portfolio value:** the learner's first AI-feature evidence, about 600 hours earlier than P2.

---

## M3: Operations lifecycle (phase 5). Full definition.

**Objective:** experience operating an AI product as one connected lifecycle, where each decision has consequences in the next step.

**System:** the P2 help-centre assistant, serving scripted simulated traffic for two client companies over a compressed four-week period.

**The continuity problem, and the fix.** If the learner writes the scenario, they know the cause. M3 reuses the roadmap's own pattern from AI-04, where bugs are planted by "a second agent session whose output you do not read":

1. Before the run, a separate coding-agent session generates the traffic and **seals** a hidden fault schedule the learner does not read. Candidate faults:
   - a provider-side model update that weakens citations;
   - a stale index after a pricing change;
   - a tenant-specific prompt regression;
   - a cost spike from longer contexts.
2. The schedule also seals one **consequence rule**. A fix shipped without the full regression suite reveals a second problem, in another tenant or another question type, in the following week.

| Step (the review's seven) | What the learner does | Competency the step draws on |
|---|---|---|
| 1. Monitoring identifies a shift | Thresholds set **before** the run. Detection must come from a threshold firing, not from foreknowledge | EV-15 |
| 2. Investigation | Traces, slices by tenant, role and topic, error-analysis method; name the likely cause with evidence and confidence | SF-07, EV-14 method |
| 3. Incident declared and managed | Severity, roles, a live state document, containment, client-company communication | GV-14 |
| 4. Fix proposed and evaluated | Change one thing (prompt, index or model setting) and run it through the P4 harness against the current dataset version | EV-13, P4 |
| 5. Regression and safety checks | Full suite plus the EV-11 adversarial set; the access-control tests must stay at zero leaks | EV-13, EV-11, GV-09 |
| 6. Release decision | Go, go with conditions, or no-go, through the GV-08 gate with the rollback trigger written first; canary per AI-28 | EV-16, GV-08, AI-28 |
| 7. Monitoring confirms | The post-change window shows whether it worked. The sealed consequence rule fires if step 5 was skipped or partial, and the post-incident review must explain it | EV-15, GV-14 |

- **Deliverables:** an operations pack with
  - the threshold sheet, dated before the run;
  - the investigation log;
  - the incident record and post-incident review;
  - the change record with eval results;
  - the release decision;
  - the post-change monitoring report;
  - a one-page "what I would change in our controls".
- **Strict prerequisites:** P2, EV-13, AI-28.
- **Recommended:** P4, EV-15, GV-14.
- **Demonstrates:** EV-15, GV-14, AI-28, AI-29, GV-08, EV-16 (applied: EV-11, EV-13, SF-07, PM-17).
- **Added effort:** about 12 to 18 h on top of the exercises (the scenario script is a one-time authoring cost, below).
- **Success criteria:**
  - the cause named in step 2 matches the sealed schedule, or the miss is explained;
  - no step lacks a dated record with an owner;
  - the release decision cites intervals;
  - the step-7 outcome is explained, including any consequence that fired.

---

## Challenges: six, placed by gap

**Selection test:** a challenge exists only where the roadmap has no practice in **reviewing someone else's work quickly, in an unfamiliar domain, under ambiguity**. Each one has:

- a 30 to 60 minute timebox;
- a scenario in another industry;
- materials that are deliberately incomplete;
- a **reference answer** naming the issues a strong answer finds and the judgement calls where reasonable answers differ;
- a **rubric**: what it found, how it prioritised, the reasoning it gave, and what it said it did not know.

| # | Phase (best after) | Challenge | Domain | The gap it fills | Reference answer contains | Rubric weight |
|---|---|---|---|---|---|---|
| CH1 | 2 (EV-14) | **Ten failing outputs in 45 minutes:** open-code ten failed extractions, group them, say which to fix first and why | Insurance claims | EV-14 takes days on your own app; nothing practises fast diagnosis of unfamiliar output | The four underlying failure types, which is costliest, and one output that is actually correct (a trap) | Findings 40, prioritisation 30, reasoning 20, unknowns 10 |
| CH2 | 2 (PM-12) | **The metric that lies:** a dashboard shows AI deflection up 20% and the team wants to expand | Telecom support | Every metric exercise designs your own tree; none critiques someone else's | Deflection vs resolution, reopen and repeat-contact guardrails, the mix shift, and the question to ask before deciding | Findings 40, decision 30, guardrail proposed 20, unknowns 10 |
| CH3 | 3 (EV-04) | **Broken golden set:** review a 25-item eval set before it gates a release | HR policy assistant | EV-04 builds a set; nothing practises auditing one | Leakage from the docs, no unanswerables, a role skew, two ambiguous labels, and no tenant split | Findings 50, severity order 30, fix plan 20 |
| CH4 | 4 (GV-15) | **Agent permission review:** an agent with eight tools and a two-line policy | Bank operations | GV-15 writes your own policy; nothing reviews another team's | The dangerous combination (read customer data plus send email), two missing approval gates, the irreversible action and the missing audit field | Findings 40, risk rating 30, controls 20, unknowns 10 |
| CH5 | 5 (EV-16) | **Ship or hold in 30 minutes:** eval results with overlapping intervals, one open red-team finding, a cost overrun, a sales deadline | Retail assistant | EV-16 writes a considered recommendation; nothing practises the timed call | A defensible conditional go or a no-go (both acceptable if argued), the condition that must hold, and the owner of each residual risk | Decision clarity 30, use of evidence 40, risk ownership 20, what would change it 10 |
| CH6 | 6 (P4, PM-18) | **Hostile Q&A:** defend your own P4 release memo against ten pre-written executive questions, recorded | Your P4 | Nothing practises live defence | For each question, what a strong answer cites, and when "I don't know, here is how we'd find out" is the right answer | Accuracy 40, evidence cited 30, honesty about limits 20, brevity 10 |

**Dropped, with the reason:**

- **C1 (hype check):** SF-08 and EV-01 cover it.
- **C2 (automation levels):** SF-05 and PM-09 cover it.
- **C6 (retrieval vs generation):** EV-09 already classifies every failure.
- **C7 (trust the judge):** EV-08's calibration ends in that decision.
- **C10 (incident first 15 minutes):** GV-14's tabletop already uses timed injects.
- **C11 (build or buy):** PM-04 covers it.
- **C13 (three ways it was built):** interesting, not essential.

**Phase 1 gets none.** There is no judgement base yet to test.

**Requirement level:** recommended, not required. Learner effort is about 4 to 5 h. **Authoring cost:** about 2 to 3 h each for materials, reference answer and rubric, so about 15 h of content work.

---

## P6: Live pilot. Feasibility, not yet a proposal.

**Recommended status: a professional extension outside the core roadmap, entered only through a feasibility gate.**

- Mandatory is rejected: participant access cannot be assumed.
- "Optional advanced" inside the roadmap is possible later, once one pilot has run.
- M3 stays the core path either way, so no learner is blocked.

**Entry test (all must pass before starting):**

| Condition | Minimum |
|---|---|
| Participants | At least 10 people who will use it weekly for four weeks, recruited with informed consent |
| Data | A corpus you may use publicly (for example an open-source project's docs with the maintainers' written agreement); no employer, customer or personal data in the corpus |
| Personal data in use | A privacy notice, retention limit, deletion path and no raw logs in the public repository (GV-10) |
| Baseline | How participants answer these questions today, measured before launch (time, success, satisfaction) |
| Success criteria | Written and dated before launch, with a stop rule |
| Oversight and support | A named way to report a wrong answer, a response time you can keep, and a kill switch |
| Cost | A provider spend cap |
| Your context | Employer policy allows a public side project in your name |

- **If it runs**, it replaces M3's simulated traffic with real traffic. The seven M3 steps and the deliverables stay the same, with a final impact assessment (baseline vs pilot, with intervals) and a go, iterate or stop memo.
- **Effort:** 40 to 60 h over four to six weeks of calendar time.

---

## Revised workload

| Item | Learner hours (net) | Authoring (one-time) |
|---|---|---|
| M1 | +5 to 8 | about 2 h (definition, rubric) |
| M3 | +12 to 18 | about 6 to 8 h (scenario generator brief, sealed faults, consequence rule) |
| Six challenges | +4 to 5 | about 15 h |
| Artefact reuse (PM-20 on the AI-18 set) | −3 to 4 | under 1 h |
| **Core total** | **about +18 to 27 h (about 1% of 2,124 h)** | **about 25 h** |
| P6 extension (if it passes the gate) | +40 to 60, replacing M3's simulated run | about 4 h |

---

## Corrections to the original proposal

- **Consolidation savings:** about 3 to 4 h, not 12. Both duplicates were outcome-distinct.
- **M1's "measured improvement":** EV-14 already includes it. It is not new work.
- **M2:** overlaps P5 and PM-22.

## Decisions still needed

1. Approve M1 and M3 as the only two promoted mini-projects?
2. Approve the six challenges, and are reference answers acceptable given the anchoring risk? (A mitigation: reveal the answer only after the timed attempt is saved.)
3. P6 as a professional extension behind the entry test: yes, or park it?
4. The Projects tab: show mini-projects and challenges as separate tiers, or keep the tab to major projects and surface the rest on the phase and competency pages?
5. Is reopening frozen v1.3.0 acceptable for the M1 and M3 definitions and the PM-20 reuse note? It would be a v1.4.0.
