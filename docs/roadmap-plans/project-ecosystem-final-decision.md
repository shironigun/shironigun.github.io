# Practical project ecosystem: final validated proposal for decision

*Third and final document, after `project-ecosystem-proposal.md` and `project-ecosystem-review-response.md`. 11 Dec 2026.*

*Validation and audit only. `curriculum.json`, the competencies, exercises, prerequisites, project definitions, UI and code are unchanged. Nothing was committed, pushed or deployed. Every figure below is computed from the source files. Where a figure is a stated value rather than a computed one, it says so.*

## 0. A source correction that affects everything

**The earlier documents read the wrong layer of the data.** The app does not display raw `src/content/roadmap/curriculum.json`. It shows a **merged curriculum**: `src/roadmap/ladder.js` (`mergeLadder`) combines it with `ladder.json` and `overrides.json`. The merge:

1. **adds three phase-6 leadership competencies** from `ladder.json`, LD-01, LD-02 and LD-03 (76 h); no other competency or project changes;
2. **recomputes each phase's hours** as its competency hours plus its project hours;
3. **recomputes the headline total** as raw `meta.hours` plus the hours the merge adds.

The earlier documents used the raw file's 86 competencies and 1,794 h while also saying "89 competencies". They missed LD-01 to LD-03 and miscounted the uncredited competencies (27, not the true 30).

**Everything below uses the merged curriculum**: 89 competencies, which is what the roadmap shows.

---

## 1. Corrected numerical audit

### 1.1 What each figure is

| Figure | Exactly what it is | Type |
|---|---|---|
| **1,794 h** | Hours of the **86** competencies in raw `curriculum.json` | Computed (raw) |
| **76 h** | LD-01 (24), LD-02 (28), LD-03 (24), added by `ladder.json` | Computed |
| **1,870 h** | Hours of the **89** merged competencies (1,794 + 76) | Computed |
| **325 h** | P1 25 + P2 90 + P3 90 + P4 50 + P5 70 | Computed |
| **2,119 h** | 1,794 + 325: the raw file's true content total | Computed (raw) |
| **2,124 h** | Raw `meta.hours`, typed in. **5 h above its own content (2,119)** | Stated, stale |
| **2,200 h (raw phases)** | Raw `phases[].hours`, typed in: 216 / 505 / 550 / 492 / 203 / 234. These equal 2,124 + 76, so they were authored after the leadership competencies were planned | Stated, stale |
| **2,200 h (app headline)** | `ladder.js` computes raw `meta.hours` (2,124) + 76, so it **inherits the 5 h error** | Computed from a stale input |
| **2,195 h** | Sum of the app's six phase figures as `ladder.js` computes them: **211 / 505 / 550 / 498 / 203 / 228**. Equals 1,870 + 325 | **Computed, correct** |

**Finding: the live roadmap is internally inconsistent by 5 h.** The headline says about 2,200 h, while its six phases add to 2,195 h. The cause is raw `meta.hours` (2,124) being 5 h above the raw content (2,119).

The raw phase figures are also off by phase:

| Phase | Raw stated | Computed |
|---|---|---|
| 1 | 216 | 211 |
| 4 | 492 | 498 |
| 6 (without leadership) | 234 | 158 |

The app ignores the raw phase figures and computes its own, so they only mislead people who read the raw file.

- **Correct total: 2,195 h.**
- **Fix:** a one-line metadata correction (raw `meta.hours` 2,124 → 2,119), separate from this proposal, and your decision.

### 1.2 Overlap rule for totals

Competency hours **include** their exercise time. Project hours are **separate** integration time. So the total is competencies plus projects, with no double count.

The proposed mini-project and challenge hours below are **only the additional work on top of the exercises they reuse**. They never re-count exercise hours.

### 1.3 Additional workload

Measured against 2,195 h:

| Item | Learner hours added | Share of 2,195 h | One-time authoring |
|---|---|---|---|
| M1 refund-request extraction | 5 to 8 | 0.2–0.4% | about 2 h |
| M3 operations lifecycle | 14 to 20 | 0.6–0.9% | **20 to 30 h** (revised up: the simulation is real software; see §3.4) |
| Six challenges | 5 to 6 | 0.2–0.3% | 12 to 18 h |
| **Core total** | **24 to 34 h** | **1.1–1.5%** | **34 to 50 h** |
| P6 live pilot (optional extension, not core) | 40 to 60, replacing M3's simulated run if done | — | about 4 h (the entry test) |

- The review response's "+18 to 27 h, about 1%" is superseded. It used the wrong base (2,124) and under-counted M3 and the challenges.
- At the stated 13 to 20 h a week, the core adds about 1.5 to 2.5 weeks.
- The authoring hours fall on the roadmap's author, who is also its learner. That has a consequence for M3, covered in §3.6.

---

## 2. Final M1: refund-request extraction app (phase 2, mini-project)

**Objective:** own one small AI feature end to end: framed, specified, built through a coding agent, evaluated on representative cases, improved by measurement, and explained with its limits.

### 2.1 Dependencies (resolved)

| Item | Status | Why |
|---|---|---|
| **EV-07** | **Strict prerequisite** | M1's final evaluation runs EV-07's 40-email suite and graders. EV-07's own strict prerequisites are **AI-20, EV-14 and AI-19**, so requiring EV-07 guarantees the app (AI-20), the measured fix (EV-14) and the dataset format (AI-19) all exist. The prerequisite closure is 11 competencies, all in phase 2 or earlier, with no project. No M1 deliverable depends on a competency the learner may not have completed |
| AI-31 | Recommended | M1 defines its own requirements format (below), so it does not depend on AI-31's artefact |
| SF-07 | Already guaranteed | It is a strict prerequisite of EV-14, so it is inside EV-07's chain |

**AI-19's role:** a transitive prerequisite only. EV-07 stores its test set "in the same dataset format as your AI-19 eval set". AI-19's own eval set covers a *different* feature (reply drafting), so M1 uses AI-19's format, not its artefact. **M1 does not credit AI-19.** The earlier claim that M1 demonstrates AI-19 and AI-17 is withdrawn.

### 2.2 Deliverables, each checked against its source

| Deliverable | Source | Classification |
|---|---|---|
| Problem framing, half a page: user, job, today's cost, one success metric with a target | P1's problem-statement pattern | **New learner work** |
| Requirements and acceptance criteria: behaviour rules, needs-a-human cases, the blocked-reply rule, criteria written as test cases (format defined inside M1) | Formalises the spec AI-20 is built "from" | **New learner work** (formalising) |
| Design decision record, one page: schema, tool boundaries, retry and fallback, provider choice, redaction, cost and latency logging, each with the rejected alternative | AI-20's built features | **New learner work** |
| Working prototype | AI-20 | **Reuse** |
| Evaluation on representative cases | EV-07: 40 emails including out-of-scope, malformed, five injections, five out-of-policy; graders | **Reuse** |
| One measured improvement | EV-14: "make one fix, and measure the change on the same set" | **Reuse** |
| Final regression rerun of the EV-07 suite after the EV-14 fix | — | **New learner work** (about 0.5 h) |
| A 15-minute recorded walkthrough: what it does, trade-offs, failure categories, limits, next steps | — | **New learner work** |

### 2.3 Other properties

- **Credits (demonstrates):** AI-20, EV-07, EV-14. All three are already credited to P2, and EV-07 and EV-14 to P4 as well. **M1 adds no first-time credit**; its value is an earlier, coherent AI-feature artefact (phase 2 rather than phase 3), not coverage. **Metadata change:** add M1 to each one's project list.
- **Success criteria:**
  - every acceptance criterion maps to at least one EV-07 case or test;
  - the final rerun reports pass rates per grader against the pre-fix run, with no regression unexplained;
  - the walkthrough names at least two limits the evaluation does not cover;
  - a fresh clone runs from the README.
- **Added learner effort:** 5 to 8 h. **Authoring:** about 2 h (definition and rubric).

---

## 3. Final M3: operations lifecycle (phase 5, mini-project)

**Objective:** practise operating an AI product as one connected lifecycle in a **controlled simulation**, where each decision has consequences in the next step.

> **Evidence label, to be shown wherever M3 appears:** *Demonstrates operational readiness in a controlled simulation. It is not evidence of having operated a production AI product with real users; that is P6.*

### 3.1 Dependencies (P4 contradiction resolved)

The "P4 harness" is **built in EV-13**. EV-13's exercise is "Specify the P4 harness and have a coding agent build it. One command must evaluate a new prompt or model version of P2…", and its criteria require a one-command run and a CI gate. M3 therefore needs EV-13, **not P4**.

| Item | Status | Artefact M3 uses |
|---|---|---|
| P2 | **Strict** | The system being operated, its golden set (EV-04) and its access-control tests |
| EV-13 | **Strict** | The one-command evaluation and the CI regression gate |
| EV-15 | **Strict** | Monitoring design, online graders, drift checks |
| GV-14 | **Strict** | Incident runbook and templates |
| AI-28 | **Strict** | CI eval gate, prompt versioning and rollback |
| EV-11 | **Strict** | The adversarial suite rerun in step 5 |
| GV-08 | **Strict** | The release gate's control matrix used in step 6 |
| P4, AI-29, PM-17, EV-16 | Recommended | M3 defines its own thresholds sheet and short change-decision record, so none of these artefacts is required |

**Verified:** the prerequisite closure of the strict set has 46 items, all in phase 5 or earlier. It contains P2 and **does not contain P4 or P3**.

### 3.2 The seven steps

| Step | Learner action | Reused artefact |
|---|---|---|
| 1 Detect | Thresholds are committed (hashed into the ledger) before day 1; an alert must come from a threshold firing | EV-15 graders and drift checks |
| 2 Investigate | Slice by tenant, role, topic and version; read traces; record the diagnosis with evidence and confidence **before** any change | SF-07 traces, EV-14 method |
| 3 Incident | Severity, live state document, containment, client communication | GV-14 runbook |
| 4 Fix | Change one thing; run the EV-13 command | EV-13 |
| 5 Regression and safety | Full suite with per-tenant slices, plus the EV-11 adversarial suite; the access-control tests must stay at zero leaks | EV-13, EV-11, P2 tests |
| 6 Release | Go, go with conditions, or no-go through the GV-08 gate; rollback trigger first; canary | GV-08, AI-28 |
| 7 Verify | The post-change window confirms or refutes the fix; the post-incident review explains the outcome | EV-15, GV-14 |

### 3.3 No duplication of the exercises

- **EV-15** has its own planned traffic event, which the learner designs and therefore knows. M3's fault is **unknown to the learner**: the difference is investigating an unknown cause.
- **GV-14's tabletop** is a discussion exercise. M3's incident is handled live against the system's data.
- M3 **reuses** each artefact rather than recreating it.

### 3.4 Simulation specification (reproducible)

| Concern | Specification |
|---|---|
| **Components** | (a) A traffic generator, deterministic from a seed: 28 simulated days, about 150 questions a day across two tenants and three roles, run day by day with one command each. (b) A fault catalogue of six types, each with a defined injection and remediation (below). (c) A runner that applies the scheduled fault, executes the day's traffic through P2, and writes only observable outputs: answers, traces, latency, cost, grader results. (d) An append-only, hash-chained run ledger |
| **Fault catalogue** | **F1** stale index: pricing documents updated, not re-indexed. **F2** behaviour change behind a model alias: citations weaken. **F3** a tenant filter misconfiguration that widens one role's retrieval scope, caught by access tests. **F4** a traffic-mix shift: a surge of an intent the golden set lacks. **F5** cost spike: retrieval depth doubled by configuration. **F6** an output-format regression after a dependency update |
| **Generation** | A separate coding-agent session picks the fault, its start day (8 to 14), its parameters and one **latent secondary fault** from the catalogue, using a random seed. The learner does not read that session's output, the same pattern AI-04 uses to plant bugs |
| **Sealing** | The schedule is written **encrypted**. A SHA-256 hash of its plaintext is written to the ledger's first entry, a commitment that proves it was not changed later. No plaintext ever touches disk. The key is held outside the repository. A study partner can hold it for stronger isolation, or a file the learner agrees not to open |
| **Learner isolation** | The runner decrypts only the current day's injection into memory and logs no fault labels. Accidental discovery is prevented. **Deliberate peeking cannot be prevented in self-study.** This is an honour-system limit, stated openly |
| **Detection** | Faults change only real system behaviour, so detection depends on the learner's committed thresholds. Authoring calibrates each fault so that a reasonable EV-15 monitoring design detects it within three simulated days |
| **Incorrect diagnosis** | The scenario never reads the diagnosis. Each fault persists until its **remediation condition** holds in the system state (for example, the index contains the current pricing documents). A wrong fix leaves the signal in place, and the ledger records the extra degraded days as user impact. The learner simply iterates; nothing is scripted to "punish" |
| **Consequence rule** | State-based and stated openly: *a release without an attached full-suite gate record (EV-13 run ID passing per-tenant thresholds) activates the sealed latent fault three days later.* The rule is known; **which** fault, and where, is sealed. Whether a gate record was attached is read from the ledger, not self-reported. During authoring, each latent fault is checked to be caught by the full suite and missed by a smoke test |
| **Reset and repeatability** | `reset` restores P2 to a tagged baseline (code, prompt, configuration and index snapshot) and clears the ledger. The same seed reproduces identical traffic and fault timing. LLM output variation is controlled by a **record-and-replay cache** keyed by input and system version, so unchanged system versions replay identical outputs. A new seed gives a different fault for a repeat run |
| **Evidence captured** | The ledger: the threshold hash, daily metrics, alerts, diagnosis entries with timestamps, the incident state document, releases with gate run IDs, the canary result, and the final **reveal** (the schedule decrypted and checked against the committed hash) |
| **Completion criteria** | All seven step records exist, each dated with an owner. The diagnosis is compared with the reveal, and any miss explained. Leaks stay at zero throughout. The release decision cites intervals. Time to detect, time to mitigate and impact days are reported. The post-incident review names one control change |

### 3.5 Other properties

- **Credits (demonstrates):** EV-15, GV-14, AI-28 (**first project credit for all three**) and GV-08 (already P5). **Applied, not credited:** EV-13, EV-11, SF-07.
- **Added learner effort:** 14 to 20 h.
- **Authoring:** 20 to 30 h for the generator, runner, six faults, calibration, latent-fault validation and the replay cache. A coding agent builds it from a spec.

### 3.6 Unresolved assumption

The roadmap's author is also its learner. If you write the fault catalogue, you know the six fault types, though not which one, when, or with what parameters. That is comparable to a real on-call engineer knowing the runbook's incident categories, but it **does weaken** the "unknown cause" property.

**Option:** have the six faults' implementations written by an agent session from category names only, so the learner never sees them. This needs your decision.

---

## 4. Final six challenges

**Two categories, as the review asked:**
- **Diagnostic:** inspect unfamiliar evidence under time and make a decision.
- **Defence:** explain and defend an existing decision under questioning.

**What every challenge has:**
- a timebox;
- materials in an unfamiliar industry;
- a **reference answer**: the issues a strong answer finds, the acceptable range of judgement calls, and one trap;
- a **weighted rubric**.

The reference answer is revealed only after the timed attempt is saved. Challenges are **never progression prerequisites**: they are marked "best after" a competency and do not block anything.

| # | Type | Learning objective | Source competency (best after) | Phase | Time | Reference answer covers | Rubric | Overlap verified in the data |
|---|---|---|---|---|---|---|---|---|
| CH1 | Diagnostic | Diagnose unfamiliar AI output failures fast and prioritise the fix | EV-14 | 2 | 45 min | Four underlying failure types in ten insurance-claim extractions, which is costliest, and one output that is actually correct | Findings 40, prioritisation 30, reasoning 20, unknowns 10 | EV-14 does this over days on your own app; no timed or unfamiliar variant exists |
| CH2 | Diagnostic | Critique someone else's success metric before acting on it | PM-12 | 2 | 40 min | Telecom "deflection up 20%": deflection vs resolution, reopen and repeat-contact guardrails, mix shift, the question to ask first | Findings 40, decision 30, guardrail 20, unknowns 10 | PM-12 and PM-13 design your own metrics; none critique another team's |
| CH3 | Diagnostic | Audit an eval set you did not build before it gates a release | EV-04 | 3 | 45 min | HR-policy set of 25 items: leakage from the docs, no unanswerables, role skew, two ambiguous labels, no tenant split | Findings 50, severity order 30, fix plan 20 | **Partial overlap:** EV-04 already scores your *own* set against BetterBench and plants gameable cases. CH3 transfers that lens to someone else's set under time |
| CH4 | Diagnostic | Review another team's agent permissions | GV-15 | 4 | 40 min | Bank operations agent with eight tools: the dangerous combination (read customer data plus send email), two missing approval gates, the irreversible action, the missing audit field | Findings 40, risk rating 30, controls 20, unknowns 10 | **Partial overlap:** GV-15 writes your own policy and AI-26 answers the MCP security checklist for your own spec; neither reviews another's |
| CH5 | Diagnostic | Make a timed release call on ambiguous evidence | EV-16 | 5 | 30 min | Retail assistant with overlapping intervals, one open red-team finding, a cost overrun, a sales deadline. A conditional go or a no-go are both acceptable if argued; the reference names the condition and the risk owners | Decision clarity 30, evidence use 40, risk ownership 20, what would change it 10 | **Partial overlap:** PM-11 writes a go/no-go report on *self-authored* mixed results, untimed. CH5 is unseen and timed |
| CH6 | **Defence** | Defend a release decision live against questions you have not seen | **P4** (its release memo draft) | **5, before EV-16** (revised from phase 6) | 60 min (20 Q&A + 40 self-review) | Ten **unseen** questions, written by a study partner or a separate agent session you do not read. For each, what a strong answer cites, and when "I don't know, here is how we'd find out" is right | Accuracy 40, evidence cited 30, honesty about limits 20, brevity 10 | **Overlap is larger than first stated:** EV-16 writes answers to "the ten hardest questions" in advance, and LD-03 runs a live mock board review (phase 6). CH6 keeps only what neither has: unseen questions, live and timed, on evaluation evidence, before phase 6. Placing it before EV-16 lets EV-16's written section build on what CH6 exposed |

- **Learner effort:** about 4.5 h of attempts plus about 1 h of self-scoring, so 5 to 6 h. **Authoring:** 12 to 18 h.
- **Phase spread:** phases 2, 2, 3, 4, 5, 5; none in phases 1 or 6.
  - Phase 1 has no judgement base yet to test.
  - Phase 6 already has LD-03's live board review.

---

## 5. Corrected dependency matrix

| Item | Phase | Strict prerequisites | Recommended | Demonstrates | Status |
|---|---|---|---|---|---|
| P1 | 2 | AI-02, AI-03, AI-06, AI-31 | AI-07, AI-08, SF-07 | AI-01, AI-02, AI-03, AI-04, AI-06, AI-07, AI-08, SF-07, PM-06, AI-31 | Existing, unchanged |
| **M1** | 2 | **EV-07** (brings in AI-20, EV-14, AI-19, AI-17, SF-07…) | AI-31 | AI-20, EV-07, EV-14 | **Proposed** |
| P2 | 3 | AI-22, EV-07, SF-03 | EV-09, GV-10, PM-14, PM-12 | 17 competencies | Existing, unchanged |
| P3 | 4 | AI-24, AI-26, SF-07 | EV-10, GV-15, PM-09, PM-12, PM-13, PM-14, GV-12 | 15 competencies | Existing, unchanged |
| P4 | 4 | EV-08, EV-13, EV-02, P2 | P3, EV-14 | 11 competencies | Existing, unchanged |
| **M3** | 5 | **P2, EV-13, EV-15, GV-14, AI-28, EV-11, GV-08** | P4, AI-29, PM-17, EV-16 | EV-15, GV-14, AI-28, GV-08 | **Proposed** |
| P5 | 6 | PM-07, PM-08, PM-14, EV-16, GV-06, GV-08, AI-27, P2, P3, P4, PM-04, PM-16, PM-17, PM-19, PM-20 | PM-11 | 22 competencies | Existing, unchanged |
| CH1–CH6 | 2–5 | **None.** Best after EV-14, PM-12, EV-04, GV-15, EV-16, P4 respectively | — | None (fluency evidence, not competency credit) | **Proposed** |
| P6 | after phase 5 | **Entry test** (participants, consent, data, baseline, criteria first, oversight, cost cap, employer policy) plus P2, GV-10 | M3, P4, PM-11 | Same as M3, plus real-use evidence | **Optional extension, outside the core** |

**Nothing changes for the existing projects:**
- P1–P5 prerequisites, recommendations, demonstrated competencies and hours are untouched.
- M1 and M3 are prerequisites of nothing. In particular, M3 is **not** added to P5's prerequisites.

---

## 6. Competency coverage and relationship matrix

**Credit today:** 59 of 89 competencies are credited to at least one project. The links are consistent in both directions: every competency's project list matches every project's "demonstrates" list, with zero mismatches.

**After the proposal:**
- **62 of 89.** EV-15, GV-14 and AI-28 gain first credit through M3. M1 adds no first-time credit.

**Still uncredited (27), and why that is acceptable:**

| Group | Competencies | Reason |
|---|---|---|
| Phase-1 habits | SF-08, PM-01, PM-10, GV-01 | Their exercises feed later projects' inputs |
| Literacy and decision notes | AI-09, AI-11, AI-12, AI-14, AI-16, AI-23, AI-25, AI-30, EV-12, GV-02 | A note or small notebook is the right depth for a PM |
| Applied inside proposed or existing work, not credited | AI-17, AI-19 (inside M1's chain), AI-29 (recommended for M3) | Their artefacts are not required deliverables |
| Standalone analytical exercises | AI-10, AI-13, GV-03, GV-07, GV-11, PM-21, PM-22 | Complete as exercises |
| Leadership | LD-01, LD-02, LD-03 | Phase-6 paper and mock-review exercises; P5 does not list them |

**Whether to credit the LD competencies to P5 is a separate question** that this proposal does not take up.

The full 89-row matrix is in the appendix.

---

## 7. Every proposed change, classified

| Change | New learner work | Reuse | Metadata or relationship | New authoring | Optional extension |
|---|---|---|---|---|---|
| M1 | Framing, requirements, design record, regression rerun, walkthrough (5–8 h) | AI-20 app, EV-07 suite, EV-14 fix | New mini-project entity; M1 added to the project lists of AI-20, EV-07 and EV-14 | Definition and rubric (about 2 h) | — |
| M3 | Seven-step run, ledger, operations pack (14–20 h) | P2, EV-13, EV-15, GV-14, AI-28, EV-11, GV-08 artefacts | New mini-project entity; M3 added to EV-15, GV-14, AI-28 and GV-08 | Simulator, six faults, calibration, replay (20–30 h) | — |
| Challenges CH1–CH6 | Attempts and self-scoring (5–6 h) | CH6 reuses the P4 memo | New challenge entity type with "best after" links (non-blocking) | Materials, reference answers, rubrics (12–18 h) | — |
| P6 | — | — | — | Entry test (about 4 h) | Yes, outside the core |
| Raw `meta.hours` 2,124 → 2,119 | — | — | Metadata correction (fixes the 2,200 vs 2,195 inconsistency) | — | — |
| PM-20 "may reuse the AI-18 set" note | — | Reuse | Exercise wording change | — | **Optional; low value. Recommend leaving it out** |
| Schema, UI and progress-store support for mini-projects and challenges | — | — | Implementation consequence of approving the tiers (data model, Projects tab, saved progress, tests) | — | Not part of this approval; a separate implementation plan |

**Confirmed against the architecture the review set:**
- major projects remain P1–P5;
- M1 and M3 are the only mini-projects;
- P6 is an optional extension outside the core;
- M2 stays rejected, and exercise consolidation stays rejected;
- exercises remain the primary learning units;
- challenges are a separate, non-blocking type that credits no competency.

---

## 8. Workload summary

| | Hours |
|---|---|
| Roadmap today (computed, merged) | **2,195** (headline shows 2,200 because of the stale 5 h) |
| Core addition: learner | 24–34 (1.1–1.5%) |
| Core addition: one-time authoring | 34–50 (falls on the author) |
| Roadmap with the core addition | about 2,219–2,229 |
| Optional P6 | 40–60, replacing M3's simulated run if pursued |

---

## 9. Decisions that genuinely require your input

1. **Approve M1** as defined (EV-07 strict; credits AI-20, EV-07, EV-14)?
2. **Approve M3** as defined (strict P2, EV-13, EV-15, GV-14, AI-28, EV-11, GV-08; not P4; simulation spec in §3.4), and accept 20–30 h of authoring?
3. **M3 fault authorship (§3.6):** write the six faults yourself (you know the categories), or have an agent session implement them from names only?
4. **M3 key custody:** a study partner, or self-custody on the honour system?
5. **Approve the six challenges** (five diagnostic, one defence; CH6 moved to phase 5, before EV-16)?
6. **Correct the 5 h data inconsistency** (raw `meta.hours` 2,124 → 2,119) as a separate metadata fix?
7. **Release as v1.4.0** once approved, with schema and UI support for mini-projects and challenges planned separately?

**Not decided here and not invented:**
- whether pilot participants are available (P6 stays gated);
- whether the challenge domains (insurance, telecom, HR, banking, retail) suit you;
- whether LD-01 to LD-03 should be credited to P5.

---

## Appendix: competency relationship matrix (merged v1.3.0, 89 competencies)

**Columns:**
- **Demonstrated by (today):** from the projects' "demonstrates" lists, verified both ways.
- **Proposed credit:** the metadata change this proposal makes.
- **Applied in / challenge:** where a competency is used without being credited.

| ID | Competency | Phase | h | Demonstrated by (today) | Proposed credit | Applied in / challenge |
|---|---|---|---|---|---|---|
| AI-01 | Python fundamentals | 1 | 22 | P1 | — | — |
| AI-03 | Git, terminal and collaboration | 1 | 14 | P1 | — | — |
| AI-06 | HTTP and APIs | 1 | 8 | P1 | — | — |
| AI-08 | SQL and relational databases | 1 | 20 | P1 | — | — |
| EV-01 | Measurement foundations | 1 | 14 | P4 | — | — |
| GV-01 | Responsible AI principles | 1 | 18 | — | — | — |
| PM-01 | Product management foundations | 1 | 20 | — | — | — |
| PM-05 | Customer discovery and research | 1 | 32 | P5 | — | — |
| PM-10 | Planning, prioritisation and delivery | 1 | 25 | — | — | — |
| SF-04 | The AI system lifecycle | 1 | 10 | P5 | — | — |
| SF-05 | Human-AI interaction and oversight | 1 | 16 | P3 | — | — |
| SF-08 | How LLMs and agents work | 1 | 12 | — | — | — |
| AI-02 | Working Python | 2 | 12 | P1 | — | — |
| AI-04 | Reading, reviewing and debugging code | 2 | 20 | P1 | — | — |
| AI-07 | Building APIs | 2 | 8 | P1 | — | — |
| AI-10 | Data handling in Python | 2 | 15 | — | — | — |
| AI-12 | Maths for ML (just in time) | 2 | 4 | — | — | — |
| AI-13 | Classical machine learning | 2 | 14 | — | — | — |
| AI-17 | LLM inference and behaviour | 2 | 16 | — | — | M1 (via EV-07) |
| AI-19 | Prompt and context engineering | 2 | 26 | — | — | M1 (via EV-07) |
| AI-20 | LLM application engineering | 2 | 25 | P2 | M1 | — |
| AI-31 | Directing and verifying coding agents | 2 | 30 | P1, P2 | — | M1 (rec.) |
| EV-07 | Deterministic and reference graders | 2 | 14 | P2, P4 | M1 | — |
| EV-14 | Failure analysis and error taxonomy | 2 | 30 | P2, P4 | M1 | CH1 |
| GV-03 | NIST AI RMF and Generative AI Profile | 2 | 13 | — | — | — |
| GV-05 | AI risk management | 2 | 33 | P5 | — | — |
| PM-06 | Problem framing and opportunity assessment | 2 | 36 | P1, P5 | — | — |
| PM-07 | AI opportunity assessment | 2 | 35 | P3, P5 | — | — |
| PM-12 | AI product metrics and analytics | 2 | 32 | P2, P3 | — | CH2 |
| PM-18 | Stakeholder and executive communication | 2 | 31 | P4, P5 | — | CH6 |
| PM-22 | AI product sense and craft | 2 | 28 | — | — | — |
| SF-01 | Statistics and probability for decisions | 2 | 24 | P3, P4 | — | — |
| SF-02 | Data foundations and data governance | 2 | 20 | P2 | — | — |
| SF-07 | Observability | 2 | 14 | P1, P3 | — | M1, M3 |
| AI-09 | NoSQL, caching and data access | 3 | 8 | — | — | — |
| AI-11 | Data pipelines and platforms | 3 | 9 | — | — | — |
| AI-14 | Deep learning foundations | 3 | 5 | — | — | — |
| AI-16 | NLP and transformers | 3 | 8 | — | — | — |
| AI-18 | Model selection and adaptation choice | 3 | 20 | P5 | — | — |
| AI-21 | Embeddings and vector search | 3 | 8 | P2 | — | — |
| AI-22 | RAG architecture | 3 | 24 | P2 | — | — |
| EV-02 | Statistical analysis of evaluations | 3 | 14 | P2, P4 | — | — |
| EV-03 | Evaluation strategy and design | 3 | 36 | P2, P4, P5 | — | — |
| EV-04 | Evaluation datasets and benchmark integrity | 3 | 20 | P2, P4 | — | CH3 |
| EV-05 | Human evaluation and annotation | 3 | 20 | P4 | — | — |
| EV-09 | RAG evaluation | 3 | 24 | P2 | — | — |
| GV-02 | Regulation, guidance and standards | 3 | 24 | — | — | — |
| GV-07 | Governance operating model | 3 | 15 | — | — | — |
| GV-09 | AI security and threat management | 3 | 18 | P2 | — | M3 |
| GV-10 | Privacy and data governance | 3 | 27 | P2 | — | — |
| PM-02 | Product vision, strategy, positioning and market analysis | 3 | 46 | P5 | — | — |
| PM-08 | AI product requirements | 3 | 36 | P2, P5 | — | — |
| PM-09 | AI UX design | 3 | 36 | P3 | — | — |
| PM-14 | AI product economics and pricing | 3 | 44 | P2, P3, P5 | — | — |
| SF-03 | Security fundamentals | 3 | 18 | P2 | — | — |
| AI-23 | Advanced retrieval | 4 | 6 | — | — | — |
| AI-24 | Agent fundamentals | 4 | 28 | P3 | — | — |
| AI-25 | Agent orchestration and multi-agent systems | 4 | 6 | — | — | — |
| AI-26 | MCP, A2A and enterprise integrations | 4 | 10 | P3 | — | CH4 |
| EV-08 | LLM-as-a-judge | 4 | 22 | P4 | — | — |
| EV-10 | Agent and multi-turn evaluation | 4 | 36 | P3 | — | — |
| EV-11 | Adversarial, robustness and security evaluation | 4 | 20 | P3 | — | M3 |
| EV-13 | Evaluation operations and release gates | 4 | 16 | P4 | — | M3 |
| EV-17 | Human-AI collaboration evaluation | 4 | 14 | P3 | — | — |
| GV-06 | AI impact assessments | 4 | 22 | P5 | — | — |
| GV-11 | Fairness and bias | 4 | 22 | — | — | — |
| GV-12 | Transparency, explainability and documentation | 4 | 24 | P3 | — | — |
| GV-15 | Governance of agents | 4 | 42 | P3 | — | CH4 |
| PM-11 | Pilots, betas and enterprise rollout | 4 | 28 | P5 | — | — |
| PM-13 | Experimentation and causal reasoning | 4 | 30 | P3 | — | — |
| PM-21 | Product team leadership and change management | 4 | 32 | — | — | — |
| AI-27 | Enterprise AI architecture | 5 | 12 | P5 | — | — |
| AI-28 | Deployment and LLMOps literacy | 5 | 12 | — | M3 | — |
| AI-29 | Reliability, performance and cost in production | 5 | 12 | — | — | M3 (rec.) |
| EV-15 | Production monitoring and online evaluation | 5 | 30 | — | M3 | — |
| EV-16 | Release decisions and evaluation governance | 5 | 30 | P5 | — | M3 (rec.), CH5 |
| GV-08 | Lifecycle governance and controls | 5 | 18 | P5 | M3 | — |
| GV-13 | Third-party and vendor AI governance | 5 | 14 | P5 | — | — |
| GV-14 | AI incident and change management | 5 | 20 | — | M3 | — |
| PM-16 | Enterprise AI product management | 5 | 33 | P5 | — | — |
| PM-17 | AI product and model lifecycle management | 5 | 22 | P5 | — | M3 (rec.) |
| AI-30 | Emerging capabilities | 6 | 8 | — | — | — |
| EV-12 | Multimodal and high-stakes evaluation | 6 | 6 | — | — | — |
| LD-01 | Managing managers and product org design | 6 | 24 | — | — | — |
| LD-02 | Portfolio investment and P&L | 6 | 28 | — | — | — |
| LD-03 | Company AI product strategy and board communication | 6 | 24 | — | — | — |
| PM-04 | Business models and build, buy or partner | 6 | 22 | P5 | — | — |
| PM-19 | AI transformation and adoption leadership | 6 | 26 | P5 | — | — |
| PM-20 | Vendor and model-provider strategy | 6 | 20 | P5 | — | — |