# Roadmap "berserk" audit: 13 Dec 2026

**Auditor:** ChatGPT, in chats "Career Direction Audit (14)" and "(15)". It audited the `dev` branch read-only. **Nothing has been changed.** This is for Mahmood's review.

**Judged against his stated purpose:** future-proof, in-demand skills; a high-value, diverse career; financial freedom; job security; industry capability.

**Caveats from me (Claude):**
- Parts 1 and 2 were written from ChatGPT's recovered research notes (its first long reply never rendered). They cite files and structures, not line numbers.
- Part 3 is a source-and-test review, not a fresh browser pass.
- ChatGPT's claim of a NIST draft "RMF 2.0" dated 9 Dec 2026 (RES-03) is **unverified**.
- ChatGPT did not inspect or quote the challenge reference answers.

---

## The bottom line (ChatGPT's Part 4)

> The roadmap does not need another expansion cycle. It needs a consolidation and proof cycle.

Its strengths are real: the four pillars, prerequisite-aware sequencing, practical projects and careful engineering. Its biggest weakness: it rewards **curriculum coverage** more clearly than it proves **independent, commercially valuable capability**. The recommendation is to evolve it into an **"AI Systems & Product Leadership" capability system** with several career routes, rather than one Associate PM → VP ladder.

### The ranked top 15
| # | Change | Findings | Effort | Type |
|---|---|---|---|---|
| 1 | Build one demonstrable production-grade AI system (the flagship project) | LRN-04, LRN-06, HM-02, TECH-01–06 | L | Content + product |
| 2 | Make evaluation and AI reliability the flagship specialisation (it builds on his QA background) | TECH-04, LRN-05, LRN-06, HM-03 | L | Content |
| 3 | Rebuild around mastery and evidence (Studied, Practised, Demonstrated, Reviewed) | CUR-01, CUR-02, ASM-01–05, HM-01, HM-05 | L | Content + product |
| 4 | Commercial AI economics and value realisation | STR-03, HM-02, LRN-07 | M | Content |
| 5 | Several career routes instead of one PM → VP ladder | STR-01, STR-02, HM-04 | M | Content + product |
| 6 | Make project delivery first-class in "Next up" | LRN-03, CUR-03, CUR-04, ASM-02 | M | Product + content |
| 7 | Independent technical judgement, not just directing agents | LRN-05, TECH-01, TECH-03, HON-02 | L | Content |
| 8 | Operational AI governance and assurance | TECH-05, STR-06, HON-07 | M | Content |
| 9 | Domain specialisation and industry validation | STR-04, HM-03, HM-05 | M | Content |
| 10 | Fix breadth vs depth (Core, Supporting and Reference tiers) | LRN-02, CUR-01, CUR-02, CUR-06 | M | Content |
| 11 | Credible workload estimates and milestones | HRS-01–05 | M | Content + product |
| 12 | Real-browser, accessibility and sync assurance | A11Y-01, A11Y-04, ENG-04, ENG-05, TEST-02, TEST-04 | L | Engineering |
| 13 | Career conversion workstream (portfolio, interviews, promotion, consulting) | LRN-07, STR-05, HM-01, HM-05 | M | Content + product |
| 14 | Clearer sync security and privacy communication | SEC-02, SEC-03, SEC-08 | M | Product + engineering |
| 15 | Resource quality and maintenance governance | RES-01–07, CUR-06 | M | Content + engineering |

### The cut list
- **Delete:**
  - duplicate resources at the same level;
  - topics with no competency, project, assessment or decision attached;
  - any job- or seniority-readiness claims;
  - accidental repeated intros;
  - stale or superseded links (archive the ones that teach enduring concepts).
- **Merge:**
  - prompting, context engineering and LLM apps into one LLM-application track;
  - agent frameworks into framework-independent agent architecture first;
  - generic testing into a software-testing foundation, then AI evaluation on top;
  - the repeated governance, ethics and safety intros into one operational foundation;
  - project-prep material into one preparation map;
  - competencies repeated across rungs: define each once, then describe how scope grows.
- **Demote (keep, at a lower tier):**
  - memorising frameworks and vendor APIs;
  - maths beyond what the work needs;
  - exhaustive model architectures;
  - many small demos;
  - quickly-obsolete tool tutorials;
  - multi-agent before reliable single-agent;
  - every cloud, vector DB and framework;
  - leadership titles as a proxy for competence.
- **The principle:** keep the concept if it transfers; cut duplication, not fundamentals.

### Future-proof gaps (by expected 5–10-year career value)
1. AI evaluation, reliability and assurance engineering (very high).
2. Applied AI systems engineering (very high).
3. AI product economics and commercial strategy (very high).
4. Data engineering and data quality for AI (very high).
5. AI governance, risk and security operations (very high).
6. AI platform engineering and operations economics (high).
7. Enterprise workflow transformation and domain expertise (high).
8. Human-AI interaction and adoption design (high).
9. AI security and adversarial testing (high).
10. AI strategy, investment and portfolio governance (high).
11. Technical leadership and architecture judgement (high).
12. Independent consulting and productised AI services (high but variable).

Each gap comes with a proof project in ChatGPT's full reply. For example, for #1: build an evaluation system that compares versions and blocks a release when the criteria fail.

### Suggested sequencing
1. **Batch 1, the learning and proof model** (large):
   - the destination reframe and career routes;
   - Core, Supporting and Reference tiers;
   - mastery statements and evidence levels;
   - projects first-class in the journey;
   - the flagship project rework;
   - ladder ≠ readiness.
2. **Batch 2, career value and technical depth** (large):
   - the evaluation specialisation;
   - the engineering, data and deployment core;
   - production agents;
   - governance and AI security;
   - economics;
   - domain;
   - career conversion;
   - resource consolidation and metadata.
3. **Batch 3, assurance and credibility** (medium to large):
   - a WCAG 2.2 AA assessment;
   - Playwright end-to-end tests;
   - sync concurrency and failure tests;
   - token and gist warnings;
   - bundle budgets;
   - a mobile and theme audit;
   - a data-flow inventory;
   - a time-model validation;
   - a claims audit.

**Rule:** never mix curriculum restructuring, state migrations and a major UI redesign in one release.

### What NOT to change
- the four-pillar foundation;
- the evidence-over-courses philosophy;
- the prerequisite-aware sequencing;
- the competency and project structure;
- the **transit line**;
- the resources map and table;
- local-first progress;
- the explicit saved, synced and exported states;
- sanitisation and safe keys;
- the migration and release tests;
- honest disclosure of limitations;
- the ambition to combine leadership with technical depth.

---

## Your decisions so far (13 Dec 2026)
- **LRN-01 is withdrawn.** You start at Associate PM on purpose. There will be no proof of prior experience and no bypass, and ChatGPT has removed it from its rankings.
- **The roadmap is public.** ChatGPT re-read its findings for public learners; see "Public-roadmap impact" below.
- **The strict resource bar:** nothing is added unless it is credible, up to date, useful and teaches an in-demand skill.
- **CampusX** is welcome where it clears that bar.

## Decisions only you can make (flagged by the audit)
- **HON-05:** the employer business figures published under your 2 Dec 2026 exception. ChatGPT says your approval isn't employer permission; it suggests getting authorisation or removing them.
- **STR-01 and #5:** whether to reframe the destination away from the Associate PM → VP ladder.
- **#7 and TECH-01:** how far toward hands-on engineering you want the roadmap to push you, beyond directing agents.
- **#9:** which domain to specialise in (dealership and enterprise CRM is the obvious starting point).

---


# Roadmap audit, Part 1: strategy, learner, hiring manager, technical currency

ChatGPT ("berserk mode"), 13 Dec 2026, chat "Career Direction Audit (14)". Audited `dev`.

**The purpose it judges against** (Mahmood): be future-proof; learn the skills most in demand; build a high-value, diverse career; financial freedom, job security, industry capability.

**Evidence caveat:** the first research reply never rendered, so ChatGPT wrote this part from recovered conclusions. It gives files and structures but no line numbers, and it labels its strategic judgements as such.

**The verdict:** strategically incomplete. The roadmap is directionally good but optimises for a title (an Associate PM to VP ladder) rather than for the stated economic goals.

## Strategy (STR)
| ID | Sev | Effort | Finding → fix |
|---|---|---|---|
| STR-01 | High | M | The destination is title-centric (ladder.json, PM to VP) → reframe around a capability identity, "AI Systems & Product Leader", with multiple outcomes (AI PM, Applied AI, Evaluation/Reliability, Governance/Risk, Transformation, Consulting) and routes between them |
| STR-02 | High | M | Optionality isn't a design goal; the four pillars aren't four employable capabilities → give each pillar its roles, the evidence employers expect, independent projects and cross-pillar routes |
| STR-03 | High | M | Earning power and commercial leverage are underweighted → a commercial track (ROI, inference cost, build vs buy, pricing, unit economics, adoption metrics, procurement, consulting economics); at least one project with a quantified business outcome |
| STR-04 | High | M | Domain specialisation is missing as a source of defensibility → a domain layer (workflow and economics mapping, data and regulation, domain experts, real validation); at least one deep industry case study |
| STR-05 | Med | M | Reputation and distribution aren't treated as assets → a reputation track (public case studies, technical writing, reusable tools and evaluation frameworks, talks, peer review), not a social-media checklist |
| STR-06 | High | S | Resistance to automation isn't a selection criterion → a durability rating per competency; prioritise judgement, architecture, evaluation design, risk ownership, commercial judgement, domain and organisational change over routine artefacts |
| STR-07 | Med | M | Its identity mixes a personal tool, a career curriculum and a public portfolio → separate the learning system, the capability record and the public portfolio; completion never implies demonstrated achievement |

## Learner (LRN)
| ID | Sev | Effort | Finding → fix |
|---|---|---|---|
| LRN-01 | High | M | It starts him at Associate PM, ignoring his QA/product-quality experience → a prior-experience diagnostic (demonstrated, partly, knowledge only, not yet), with bypass by evidence |
| LRN-02 | High | L | Breadth without depth (89 competencies, about 4,868 topics) → a small set of career-critical mastery outcomes (ship a production AI workflow; evaluate it; diagnose and improve; architecture and cost trade-offs; safety controls; adoption and business impact); the rest supports these |
| LRN-03 | High | M | "Next up" recommends competencies forever; a learner following it never reaches P4 and P5 → recommend the next project when its prerequisites are met; you can't end a phase without facing its deliverable |
| LRN-04 | High | M | Projects aren't tied to hiring evidence → each project names its target role capability, a real problem, artefacts, measurable acceptance, failure cases, inspectable evidence and the interview questions it answers |
| LRN-05 | High | L | No bridge from directing agents to independent technical judgement → progressive independence: read and explain code, trace flow, modify, debug without the agent, review security and performance, defend architecture, operate a deployed system |
| LRN-06 | High | L | Projects lack production realism → at least one major project with a production bar (real data and permissions, integrations, automated evaluation and regression, observability, cost and latency budgets, escalation, deploy and rollback, post-launch measurement) |
| LRN-07 | Med | M | No conversion into employment or income → a career-application layer (role CV and portfolio, interview prep tied to projects, promotion milestones, salary benchmarking, networking, consulting experiments) |

## Hiring manager (HM)
| ID | Sev | Effort | Finding → fix |
|---|---|---|---|
| HM-01 | High | M | Completion isn't a hiring signal → three states everywhere: Studied, Practised, Demonstrated; only Demonstrated counts, with inspectable artefacts, decision records, evaluation results and trade-offs |
| HM-02 | High | L | Projects prove construction, not business outcomes → every major project includes research, an opportunity assessment, non-AI alternatives, requirements and metrics, design, evaluation, risk, adoption or a pilot, and impact or a measurement plan |
| HM-03 | High | M | A generalist without a differentiator → require one public specialisation (evaluation and reliability, enterprise agents, AI quality engineering, governance and assurance, or a domain) to make him T-shaped |
| HM-04 | High | M | The ladder overstates leadership readiness → observable evidence per rung (outcome ownership, investment decisions, cross-functional and executive communication, risk accountability, team building, commercial results) |
| HM-05 | Med | M | Self-certification only → external review gates (peer, practitioner, stakeholder feedback, reproducible evaluation), labelled self-assessed or independently reviewed |

## Technical (TECH)
| ID | Sev | Effort | Finding → fix |
|---|---|---|---|
| TECH-01 | High | L | No engineering-depth threshold in Applied AI → a mandatory engineering core (Python, Git, HTTP/APIs/auth, SQL, backend and async, testing and debugging, deploy and cloud, security and observability), enough to inspect, modify, debug and defend |
| TECH-02 | High | M | Data engineering and quality underweighted → competencies for pipelines, quality and validation, contracts and schemas, lineage, retrieval data prep, structured and unstructured data, access control, evaluation-dataset building |
| TECH-03 | High | L | Agents lack a production-systems view → least privilege, state and memory, orchestration, retries and idempotency, human approval, sandboxing, trace observability, multi-agent trade-offs, cost and latency budgets, failure containment; a bounded-agent project under realistic failure |
| TECH-04 | High | M | Evaluation should be continuous engineering → the full lifecycle (taxonomy, datasets, annotation and inter-rater agreement, graders, LLM-judge calibration, confidence intervals, regression, drift monitoring, trade-offs, release gates); one project where evaluation changed a real decision. **Best differentiator given his QA background** |
| TECH-05 | High | M | Governance stuck at frameworks → operational controls tied to lifecycle artefacts (inventory, risk and control mapping, provenance, oversight, security and privacy, vendor evaluation, audit trails, incidents, reassessment), inside the Applied AI projects |
| TECH-06 | High | M | AI platform and operations economics missing → serving, routing and fallback, caching and batching, cost modelling, latency and throughput, tracing, versioning and rollback, lock-in, SLOs, platform operating models |
| TECH-07 | Med | M | Model and system selection as a decision discipline → architecture decision exercises (model, retrieval, fine-tune vs prompt, hosted vs self-hosted, agent vs workflow, routing, the cost/latency/quality/privacy trade-off), graded on reasoning and outcome |

## Proposed target shape
"AI Systems & Product Leadership" over five capability tracks: Product & Strategy, Applied AI & Systems, Evaluation & Reliability, Governance & Risk, and **Domain and commercial**. Outcomes: AI Product Leader, Applied AI Lead, AI Reliability Lead, AI Governance Lead, AI Transformation Leader, Consultant. It's T-shaped: programming and systems, applied AI, **evaluation as the spike**, product and commercial, governance, domain, leadership and reputation.

**The key line:** if he ends as someone who writes AI requirements, coordinates developers and assembles agent demos, the roadmap has failed. The target is someone who decides what's worth building, understands how to build it, proves it works, controls its risks and moves the business.

---

# Roadmap audit, Part 2: curriculum, assessment, hours, resources, honesty

ChatGPT, 13 Dec 2026. **No reference answers were inspected or quoted** (ChatGPT confirmed). The resource findings are structural: ChatGPT says it cannot give dead-link or paywall counts without a fresh crawl.

**The verdict:** a useful foundation with a weak proof model. Strong at organising learning, weak at proving competence.

## Curriculum (CUR)
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| CUR-01 | High | M | It measures coverage, not mastery → a performance statement per career-critical competency, with novice, competent and independent levels |
| CUR-02 | High | L | 4,868 topics (about 55 per competency) overload the learner → tag topics Core, Supporting or Reference, defaulting to Core |
| CUR-03 | Med | M | Prerequisites mix dependency and recommended order → typed links (hard, recommended, related, project-specific); each hard one gets a rationale and a readiness check |
| CUR-04 | High | M | The four pillars are siloed → cross-pillar project gates that assess the trade-offs together |
| CUR-05 | Med | M | No retention or transfer → light spaced retrieval and transfer inside the project and practice flow (not a flashcard system) |
| CUR-06 | Med | M | Durable and volatile knowledge mixed → tag topics and resources durable, evolving or volatile, with last verified, version, canonical source and a review trigger |

## Assessment (ASM)
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| ASM-01 | High | M | Honour-system challenges aren't proof → evidence states: not attempted, in progress, self-submitted, self-reviewed, peer-reviewed, independently assessed; never "passed" or "verified" |
| ASM-02 | High | M | A weak submission record → artefact or repo, commit, criteria claimed, evidence per criterion, limitations, review status |
| ASM-03 | High | L | Rubrics check presence, not quality → behaviourally anchored levels, plus non-compensable failures (an unsafe design or invalid evaluation can't be rescued by polish) |
| ASM-04 | Med | M | No transfer test → one unfamiliar scenario per major capability assessment |
| ASM-05 | Med | S | Lazy-loaded references are presentation, not security → document the limitation plainly; server-side delivery only if an assessment ever needs integrity |
| ASM-06 | Med | S | Live ≠ assessment-ready → separate fields: visible, attemptable, spec complete, materials ready, review available |
| ASM-07 | Low | S | The attempt limit is a local history rule, not an exam control → word it that way |

## Hours (HRS)
2,222 h ÷ 20 h/wk ≈ 25.6 months; ÷ 13 h/wk ≈ 39.4 months, so the arithmetic is right. Components: curriculum and projects 2,119 h, minis 27 h, challenges 76 h.

| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| HRS-01 | High | M | Not validated → label it an estimate, publish the method, split the hours (instruction, practice, build, review, optional); re-estimate from his logs |
| HRS-02 | High | M | Undercounts portfolio evidence work → project hours cover the full lifecycle (test, evaluate, document, revise, package) |
| HRS-03 | High | M | One total hides "employable sooner" → milestones: core capability, first credible portfolio, strong independent practitioner, advanced specialisation |
| HRS-04 | Med | S | Assumes 2+ years of steady weekly study → elapsed-time scenarios with interruptions; track momentum, don't penalise missed weeks |
| HRS-05 | Med | S | Rewards speed over value → "next" goes to the biggest capability gap for the target role or project |

## Resources (RES), 558 records
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| RES-01 | High | M | No freshness model → metadata: lastVerified, type, access, version, canonical source, review interval, status |
| RES-02 | High | M | Canonical hierarchy → standards, specs and primary research, then vendor docs, then university or practitioner courses, then tutorials; link the canonical docs beside each course |
| RES-03 | High | S | Governance must be version-aware. ChatGPT claims NIST published a draft "RMF 2.0" on 9 Dec 2026 (**unverified, needs checking**) → status notes: current, draft, superseded, law vs voluntary guidance |
| RES-04 | Med | M | Duplicate paths → one primary purpose per resource (intro, deepen, reference, alternative); one "start here" per competency |
| RES-05 | Med | M | Cost and access hidden → show free, paid, audit or certificate cost, plus a free alternative |
| RES-06 | Med | S | A licensing boundary for local materials → link, don't copy; attribute adapted material |
| RES-07 | Med | M | No "best start" → Start here, Practise with, Consult, Go deeper, each with a reason |

## Honesty (HON)
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| HON-01 | High | S | The ladder could read as current readiness → label rungs as target roles; separate verified experience, developing, demonstrated and aspirational |
| HON-02 | High | S | Keep agent-directed work distinct from programming; the docs already do this correctly → keep the precise verbs; update with evidence as hands-on skill grows |
| HON-03 | Med | S | The 83.3% (9 evaluations) metric needs a definition → on the case study: unit, metric, the three-run rule, what the test set represents |
| HON-04 | Med | S | Keep "about 40% lower defect leakage (his own tracking)" qualified everywhere → a short method note |
| HON-05 | High | S | The employer business figures published under his 2 Dec 2026 exception are a publication risk → his approval isn't employer permission; get employer authorisation or remove them. **His decision** |
| HON-06 | Med | S | The product-name exceptions leak-risk → automated checks on rendered output (metadata, alt text, OG, filenames) with an allow-list |
| HON-07 | Med | M | Evidence class per public claim (public artefact, reproducible, internal-only, third party, self-reported) |
| HON-08 | High | S | The roadmap can't promise outcomes → say it builds capability and evidence, with no job, pay or seniority guarantee |
| HON-09 | Med | M | The location rule should apply to outputs → sweep built assets: PDF metadata, EXIF, structured data, OG, llms.txt, sitemap |

**Strengths to keep:** title vs HR title distinguished, AI-agent use disclosed, ownership verbs controlled, status wording controlled, product-name rule explicit, internals restricted, a source-of-truth record.

---

# Roadmap audit, Part 3: UX, accessibility, engineering, tests, performance, security

ChatGPT, 13 Dec 2026, chat "Career Direction Audit (15)". This was a source-and-test audit of `dev`, not a fresh browser pass.

**The verdict:** strong engineering discipline, incomplete assurance. The engineering is more mature than the roadmap's career-readiness claims.

## UX
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| UX-01 | High | M | Overview is a dashboard, not a decision system → answer three things: the next capability, the work that proves it, the next action that fits your time; show the next project alongside the next competency |
| UX-02 | Med | M | The map needs a full list or tree alternative with the same search, filter and actions |
| UX-03 | High | M | Ladder progress ≠ promotion → show curriculum progress, demonstrated, reviewed and real scope as separate things; a note that rungs are milestones, not titles |
| UX-04 | Med | S | The resource map shows a subset → say "X of Y mapped"; the table is the full inventory |
| UX-05 | Med | M | Transit line on phones → a vertical journey view at phone widths |
| UX-06 | Med | M | The board should show blockers, readiness and deliverables; test that both views stay in sync |
| UX-07 | Med | M | A component-level contrast audit in both themes, across all states, stored as an artefact |

## Accessibility
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| A11Y-01 | High | M | Transit-line P0 ≠ site-wide WCAG 2.2 AA → a roadmap-wide checklist per criterion |
| A11Y-02 | Med | M | Keyboard-only journeys across every view, filter, dialog and sync |
| A11Y-03 | Med | M | A shared dialog and drawer primitive (focus trap, Escape, focus restore, inert background); SyncDialog is the model |
| A11Y-04 | High | L | Canvas diagrams need a text equivalent (state, prerequisites, phase, next action) |
| A11Y-05 | Med | M | Non-colour state cues and non-text contrast everywhere |
| A11Y-06 | Med | S | Reduced motion across all views, not just the line |
| A11Y-07 | Med | M | A target-size audit of all mobile controls |

## Engineering
| ID | Sev | Eff | Finding → fix |
|---|---|---|---|
| ENG-01 | Med | M | store.js does too much → split it internally (persistence and migration, progress, sessions, challenges, undo, durability) behind one boundary |
| ENG-02 | Med | M | Sanitise doubles as migration → explicit sequential migrations (2→3→4) with their own tests |
| ENG-03 | Med | L | A consistency model per state domain, documented; cross-tab tests for simultaneous edits |
| ENG-04 | High | L | Gist sync decides by timestamp alone → use a gist revision or ETag, re-read before writing, a local revision or hash |
| ENG-05 | High | M | Sync failure tests: expired or revoked token, rate limits, network drops, malformed or deleted gist, multiple gists, a failed write |
| ENG-06 | Med | M | Property-based tests for the challenge merge (commutative, idempotent, associative) |
| ENG-07 | Med | M | Retention and compaction rules for tombstones and archives (without resurrecting deleted work) |
| ENG-08 | Med | M | A durability-state matrix of tests; precise wording for local save, sync and export |
| ENG-09 | Med | S | A declared supported-browser baseline |

## Tests
- **TEST-01 is a strength:** the suite is a real asset.
- **TEST-02 (High, L):** the tests are mostly simulated → a small Playwright end-to-end suite covering first visit, locks and project delivery, export and import, two tabs, sync conflict, reset and restore, keyboard, and mobile projects.
- **TEST-03 (Med, M):** a risk-based coverage matrix, not a test count.
- **TEST-04 (Med, M):** add accessibility, dependency, end-to-end and bundle-budget gates to the PR checks.
- **TEST-05 (Med, M):** a hostile-input corpus for sync and import, with no partial overwrite.

## Performance
- **PERF-01 (High, M):** no bundle or performance budgets → set budgets and fail CI when they're exceeded.
- **PERF-02:** lazy references are good, but analyse the whole bundle (React Flow, PDF).
- **PERF-03 (Med, M):** large-data canvas benchmarks on mobile.
- **PERF-04 (Med, S):** prioritise the active path; compute secondary detail lazily.

## Security and privacy
- **SEC-01 is a strength:** progress stays out of the repo; the route is noindex.
- **SEC-02 (High, S):** a secret gist is only unlisted → show the warning before connecting; no confidential notes.
- **SEC-03 (High, M):** the browser-held token → warn, make removal and revocation clear, and keep the Gists-only scope.
- **SEC-04 (Med, M):** one validation boundary for all external state, with size and depth limits and atomic apply.
- **SEC-05:** keep the safe-key rule as a tested invariant and a review-checklist item.
- **SEC-06 (Med, S):** each new CodeQL alert gets its own disposition; no blanket dismissals.
- **SEC-07 (Med, S):** noindex isn't access control; document it.
- **SEC-08 (Med, M):** an outbound data-flow inventory.
- **SEC-09 (Med, S):** a URL-param allow-list test.

**ChatGPT's own Part 3 priority order:** SEC-02, SEC-03, ENG-04, TEST-02, A11Y-01, ENG-05, PERF-01, A11Y-04, ENG-02, UX-03.

---

# Resource-by-resource verdicts (13 Dec 2026)

**What these cover:** every resource linked from a competency's learning list, sent to ChatGPT in three batches.
- **PROMOTE** means it becomes that competency's single "Start here".
- **DEMOTE** means it stays, as optional or "go deeper".
- **REMOVE** almost always means dropping a duplicate placement; the resource stays elsewhere.
- **Anything not listed stays as it is.**

**The 107 resources used only in topics and projects** weren't in the batches. Review them separately if you want.

## Totals across all three batches
| | Promote | Demote | Remove | Replace | Add |
|---|---|---|---|---|---|
| Batch 1, SF + PM | 27 | 18 | 6 | 0 | 7 → **2 truly new** (MITRE ATLAS, FinOps Unit Economics) |
| Batch 2, AI | 29 | 51 | 10 | 0 | 4 → **2 truly new** (Temporal, LiteLLM reliability) |
| Batch 3, EV + GV | 30 | 34 | 19 | 2 | 0 |
| **Total** | **86** | **103** | **35** | **2** | **4 new** |

**Truly removed from the roadmap entirely:**
- `otel-python-getting-started` (a duplicate);
- `ab-test-simulator-cuth` (a personal portfolio, in both PM-13 and EV-17);
- the three interview-prep articles in PM-22 (Aced ×2, Prepfully);
- `learnui-portfolio-case-study`;
- `owasp-llm-top10-2025` (superseded).

**Every other "remove" is a duplicate placement.**

**Verified live by me:** NIST Privacy Framework 1.1, the OWASP Red Teaming Manual v1.0, MITRE ATLAS, FinOps Unit Economics, LiteLLM reliability and the Temporal docs.

## Public-roadmap impact (what changes because anyone can learn from it)
- **Access becomes a selection criterion.**
  - Free, open resources are the "Start here".
  - Paid books, courses and ISO standards are demoted to optional, never a gate.
  - Label access precisely: free, free with an account, free to audit, paid.
- **Vendor neutrality.** Teach neutral foundations as the core (Karpathy, Hugging Face, MDN, OTel, the MCP spec, NIST, OWASP). Anthropic, OpenAI, LangChain and cloud resources stay, labelled as "provider examples". No paid API or cloud account as a hidden prerequisite.
- **Associate PM** is your chosen start. For public learners it's one valid entry route, not a universal rule.
- **Career routes and domain choice are learner-selected.** Dealership CRM is your domain, not the roadmap's assumed one.
- **Projects use public, synthetic or self-made data;** never employer data.
- **Progress privacy:** a public learner's progress is personal data. The roadmap should clearly explain local storage, sync (an unlisted gist), export and delete.
- **Law is jurisdiction-labelled:** EU, US federal, Colorado, California, UK.
- **Language:** if Hindi resources such as CampusX are ever added, label the language.

## Batch 1: Foundations (SF) and Product (PM)

### Start here (one PROMOTE per competency)
| Competency | Start-here resource |
|---|---|
| SF-01 Statistics | StatQuest video index |
| SF-02 Data governance | Google PAIR Data Cards Playbook |
| SF-03 Security | Harvard CS50 Cybersecurity |
| SF-04 AI lifecycle | NIST AI RMF 1.0 |
| SF-05 Human-AI oversight | Google PAIR People + AI Guidebook |
| SF-07 Observability | OpenTelemetry docs (Concepts + Python) |
| SF-08 How LLMs work | Karpathy, Deep Dive into LLMs |
| PM-01 PM foundations | SVPG, The Product Operating Model |
| PM-02 Strategy | Roger Martin, Strategy Choice Cascade |
| PM-04 Business models | Ben Mosior, Intro to Wardley Mapping |
| PM-05 Discovery | Teresa Torres, Customer Interviews |
| PM-06 Problem framing | Teresa Torres, Opportunity Solution Trees |
| PM-07 AI opportunity | Google, Intro to ML Problem Framing |
| PM-08 AI requirements | Anthropic, Define success criteria and build evaluations |
| PM-09 AI UX | Google PAIR People + AI Guidebook |
| PM-10 Planning | Intercom RICE |
| PM-11 Pilots and rollout | GitHub Docs, Pilot a Copilot feature in your enterprise |
| PM-12 Metrics | Google HEART paper |
| PM-13 Experimentation | Udacity A/B Testing by Google |
| PM-14 Economics and pricing | Bessemer AI pricing playbook |
| PM-16 Enterprise AI PM | CSA AI-CAIQ v1.1 |
| PM-17 Model lifecycle | Anthropic Academy, Intro to evals |
| PM-18 Exec communication | Amazon Working Backwards PR/FAQ |
| PM-19 Transformation | GitHub Docs, Measuring a Copilot trial |
| PM-20 Vendor strategy | LiteLLM Fallbacks |
| PM-21 Team leadership | GitLab Handbook, Leadership |
| PM-22 Product sense | Shreyas Doshi, Product Sense in the AI age |

### DEMOTE (keep as optional or "go deeper")
- **SF-01:** DeepLearning.AI Math for ML (a heavy specialization for a 24 h competency).
- **SF-04:** Azure GenAIOps; Google Cloud MLOps pipelines (vendor- or predictive-ML-specific).
- **SF-05:** Levels of Autonomy paper (research, not the first guide).
- **SF-07:**
  - Langfuse tracing and LangChain Academy LangSmith course (vendor, so they come after the neutral OTel material);
  - OTel GenAI semantic conventions (label as **draft**).
- **SF-08:** Anthropic AI Fluency (literacy, not internals); AI Atlas (Azure-leaning).
- **PM-02:** Obviously Awesome (paid; the free Quickstart is the entry).
- **PM-02, PM-04, PM-20:** a16z Enterprise AI 2026 (dated commentary). Keep one placement, in PM-20.
- **PM-05:** The Mom Test (paid).
- **PM-06:** Continuous Discovery Habits (paid).
- **PM-10:** Shape Up (one method, not universal).
- **PM-13:** Kohavi book (paid, advanced).
- **PM-20:** Artificial Analysis; Arena leaderboard (live signals, not truth).
- **PM-22:** Product Uncle (keep one placement, cross-link the rest).

### REMOVE
- **SF-07** `otel-python-getting-started`: duplicates the OTel docs entry.
- **PM-13** `ab-test-simulator-cuth`: a personal portfolio, not authoritative.
- **PM-22** `aced-product-sense-interview`, `aced-ai-pm-interview-questions`, `prepfully-meta-product-sense-with-ai`: interview prep, not product sense.
- **PM-22** `learnui-portfolio-case-study`: a career-conversion skill. Move it to a portfolio section if one is ever added.

### ADD (proposed; still to verify, and must pass the strict bar)
- **SF-02:** NIST Privacy Framework: https://www.nist.gov/privacy-framework
- **SF-03:** OWASP GenAI LLM Top 10 2026: https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/
  - *Note:* `owasp-llm-top10-2026` already exists in EV-11, GV-05 and GV-09, so this is a re-placement.
- **SF-03:** MITRE ATLAS: https://atlas.mitre.org/
- **SF-04:** NIST AI RMF Playbook: https://airc.nist.gov/airmf-resources/playbook/
  - *Re-placement:* it already exists as `nist-ai-rmf-playbook`.
- **SF-07:** OTel GenAI semantic conventions.
  - *Already present* (`opentelemetry-genai-semconv`); ChatGPT contradicted itself by demoting it too.
- **PM-08:** OpenAI Evaluation best practices: https://developers.openai.com/api/docs/guides/evaluation-best-practices
  - *Re-placement:* it already exists as `openai-evaluation-best-practices` in EV-03.
- **PM-14:** FinOps Foundation, Unit Economics: https://www.finops.org/framework/capabilities/unit-economics/

**Counts:** 27 promote, 18 demote, 6 remove, 0 replace, 7 add (4 of the 7 are re-placements of existing resources).

## Batch 2: Applied AI (AI)

### Start here
| Competency | Start-here resource |
|---|---|
| AI-01 Python | Harvard CS50P |
| AI-02 Working Python | MIT Missing Semester |
| AI-03 Git | Pro Git 2e |
| AI-04 Code review and debugging | Google Eng Practices: Code Review |
| AI-06 HTTP and APIs | MDN HTTP |
| AI-07 Building APIs | FastAPI Tutorial |
| AI-08 SQL | Harvard CS50 SQL |
| AI-09 NoSQL and caching | System Design Primer |
| AI-10 Data in Python | pandas Getting Started |
| AI-11 Data pipelines | Made With ML |
| AI-12 Maths for ML | 3Blue1Brown, Essence of Linear Algebra |
| AI-13 Classical ML | Google ML Crash Course |
| AI-14 Deep learning | Karpathy, Zero to Hero |
| AI-16 NLP and transformers | Hugging Face LLM Course |
| AI-17 LLM inference | Karpathy, Deep Dive into LLMs |
| AI-18 Model selection | DeepLearning.AI + AWS, Generative AI with LLMs |
| AI-19 Prompt and context | OpenAI Prompt engineering (adds a second vendor alongside Anthropic) |
| AI-20 LLM app engineering | DeepLearning.AI, Pydantic for LLM Workflows |
| AI-21 Embeddings | Sentence Transformers docs |
| AI-22 RAG | DeepLearning.AI RAG |
| AI-23 Advanced retrieval | DeepLearning.AI + Chroma, Context Engineering |
| AI-24 Agents | DeepLearning.AI, Agentic AI (Andrew Ng) |
| AI-25 Orchestration | LangChain Academy, Intro to LangGraph |
| AI-26 MCP and A2A | MCP documentation (the primary source) |
| AI-27 Enterprise architecture | Chip Huyen, Building a GenAI Platform |
| AI-28 Deployment | Docker Get Started |
| AI-29 Reliability and cost | Google SRE book ch. 4 SLOs |
| AI-30 Emerging | DeepLearning.AI, Open Source Models with Hugging Face |
| AI-31 Coding agents | DeepLearning.AI + JetBrains, Spec-Driven Development |

### DEMOTE (51 entries; the theme: vendor-specific, advanced or paid material moves to optional)
- **Anthropic:**
  - Claude API course (AI-17, AI-20);
  - API versions and Steering thinking (AI-17);
  - context engineering (AI-19);
  - Contextual Retrieval (AI-21);
  - Building effective agents and Writing tools for agents (AI-24);
  - Multi-agent research system (AI-25);
  - Academy MCP (AI-26);
  - Vision (AI-30);
  - Claude Code in Action, Claude Code best practices and Common workflows (AI-31).
- **LangChain Academy:**
  - LangChain Essentials (AI-20);
  - Deep Research (AI-23);
  - Deep Agents and Ambient Agents (AI-25);
  - Agent Server and Managed Agents (AI-28);
  - dcode Essentials (AI-31).
- **Big courses for small competencies:**
  - DeepLearning.AI Math for ML (AI-12);
  - Stanford CS229 (AI-13);
  - DeepLearning.AI Deep Learning Specialization and Stanford CS230 (AI-14);
  - Stanford CS224N (AI-16).
- **Vendor examples:**
  - AWS caching (AI-09);
  - Microsoft Foundry access control and Pinecone multitenancy (AI-22);
  - MS On-Behalf-Of (AI-26, AI-27);
  - Azure multitenant (AI-27);
  - NVIDIA NIM metrics (AI-29).
- **Other:**
  - Docker (AI-02, which belongs in deployment);
  - jwt.io (AI-06);
  - Swagger Petstore (AI-07);
  - PG window functions (AI-08);
  - Pandas Tutor (AI-10);
  - Immersive Math (AI-12);
  - Chip Huyen AI Engineering book (AI-18, paid);
  - LoRA playground (AI-18);
  - KV-cache explainer (AI-19);
  - HF Spaces (AI-20);
  - HNSW viz (AI-21);
  - GraphRAG paper (AI-23);
  - Kubernetes (AI-28);
  - ngrok prompt caching (AI-29);
  - DeepLearning.AI Computer Use (AI-30);
  - DeepLearning.AI Claude Code (AI-31);
  - A2A DeepLearning.AI course and MCP DeepLearning.AI course (AI-26).
- **Vendor-balance rule:** teach neutral foundations as the core; Anthropic, OpenAI, LangChain and cloud resources become labelled "provider examples". Never make a paid API or cloud account a hidden prerequisite.

### REMOVE (duplicate placements only; every resource stays somewhere)
- **AI-04** Python Tutor (keep in AI-01).
- **AI-11** Google MLCC (keep in AI-13).
- **AI-17** Transformer Explainer (keep in AI-16).
- **AI-17** Lost-in-the-middle interactive (keep in AI-19; the paper stays in AI-17).
- **AI-20** Zack Proser tool-call explainer (keep in AI-24).
- **AI Atlas** in AI-21, AI-22, AI-25, AI-26 and AI-30 (keep one optional placement in AI-24; it's also in SF-08).

### ADD (proposed; still to verify)
- **AI-24:** OWASP AI Agent Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html
  - *Re-placement:* it already exists in GV-15.
- **AI-29:** Langfuse, Evaluation overview: https://langfuse.com/docs/evaluation/overview
  - *Re-placement:* `langfuse-eval-overview` already exists in EV-15.
- **AI-29:** Temporal docs, Durable Execution: https://docs.temporal.io/ (new)
- **AI-29:** LiteLLM, Retries, Fallbacks and Cooldowns: https://docs.litellm.ai/docs/router/learn/reliability (new; overlaps `litellm-fallbacks` in PM-20)

**Counts:** 29 promote, 51 demote, 10 remove, 0 replace, 4 add (2 are re-placements).

**ChatGPT's interactive-explainer verdict:**
- **Keep:** Python Tutor, Learn Git Branching, Seeing Theory, SQLBolt, SQL Murder Mystery, Transformer Explainer, Bycroft LLM Viz, Attention Calculated, TF Playground, the MLU-Explain visuals, RAG From Scratch, the Sam Rose retry and load-balancing explainers.
- **Keep, optional:** AI Atlas (once), HNSW viz, LoRA playground, the MCP visualisations, KV-cache.
## Batch 3: Evaluation (EV) and Governance (GV)

**Applying the strict bar:** ChatGPT now treats "credible, up to date, genuinely useful, teaches an in-demand skill" as a permanent rule. Batch 3 has **0 net-new additions**, because nothing was needed enough to clear it.

### Start here
| Competency | Start-here resource |
|---|---|
| EV-01 Measurement | Wallach et al., GenAI evaluation as a measurement challenge (ICML 2025) |
| EV-02 Eval statistics | Evan Miller, Adding Error Bars to Evals |
| EV-03 Eval strategy | OpenAI, Evaluation best practices |
| EV-04 Datasets and benchmarks | BetterBench (NeurIPS 2024) |
| EV-05 Human annotation | Eugene Yan, Writing labeling guidelines |
| EV-07 Deterministic graders | Promptfoo docs |
| EV-08 LLM-as-judge | Hamel Husain, LLM-as-a-Judge guide |
| EV-09 RAG evaluation | Ragas docs |
| EV-10 Agent evaluation | Anthropic, Demystifying evals for AI agents |
| EV-11 Adversarial and security | **OWASP GenAI Red Teaming Manual v1.0** (replacement, below) |
| EV-12 Multimodal | VHELM paper |
| EV-13 Eval ops and release gates | Inspect (UK AI Security Institute) |
| EV-14 Failure analysis | Hamel Husain, Field Guide to Rapidly Improving AI Products |
| EV-15 Production monitoring | Langfuse, Evaluation overview |
| EV-16 Release decisions | NIST AI RMF Playbook (it'll be updated once the RMF revision lands) |
| EV-17 Human-AI collaboration | Brynjolfsson et al., Generative AI at Work |
| GV-01 Responsible AI principles | Microsoft Responsible AI Standard v2 |
| GV-02 Regulation | EU AI Act Single Information Platform |
| GV-03 NIST RMF | NIST AI RMF 1.0 |
| GV-05 Risk management | NIST AI 600-1 GenAI Profile |
| GV-06 Impact assessments | Microsoft RAI Impact Assessment Guide |
| GV-07 Operating model | CSA AI Controls Matrix |
| GV-08 Lifecycle controls | OWASP AI Testing Guide |
| GV-09 AI security | OWASP LLM Top 10 2026 |
| GV-10 Privacy | **NIST Privacy Framework 1.1** (replacement, below) |
| GV-11 Fairness | Fairlearn User Guide |
| GV-12 Transparency | Model Cards paper |
| GV-13 Vendor governance | CSA AI-CAIQ |
| GV-14 Incident management | PagerDuty Incident Response Guide |
| GV-15 Agent governance | IMDA (Singapore) Model AI Governance Framework for Agentic AI |

### DEMOTE (34)
- **EV-02:** Seeing Theory; R Psychologist power and confidence-interval explainers.
- **EV-03:** Anthropic Academy Intro to evals; Maven AI Evals course (paid).
- **EV-05:** Arena; the Artstein and Poesio paper.
- **EV-10:** LangChain Academy Agent Evals.
- **EV-11:** Lakera Agent Breaker; Wiz Prompt Airlines (games are practice, not method).
- **EV-13:** ISTQB CT-AI syllabus; LangChain Academy LangSmith intro.
- **EV-15:** LangChain Academy Production Monitoring; MLflow prompt drift.
- **EV-16:** Anthropic system cards; Arize Evals for PMs; Clearer Thinking calibration.
- **GV-02:** US EO 14365 (US-only); EU AI Act compliance checker; MIT AI Governance Map.
- **GV-05:** ISO/IEC 23894 (paid).
- **GV-06:** Survival of the Best Fit.
- **GV-07:** Anthropic RSP; Anthropic AI Fluency.
- **GV-08:** ISO/IEC 42001 (paid).
- **GV-10:** FTC CAN-SPAM guide (US email marketing, too narrow).
- **GV-11:** Reg B 1002.9 (US lending, kept as an industry example).
- **GV-13:** Microsoft Copyright Commitment; OpenAI usage policies.
- **GV-14:** MIT AI Risk Repository.
- **GV-15:** DeepLearning.AI Governing AI Agents; MCP security best practices; Willison's lethal trifecta.

### REMOVE (19; all duplicates or superseded)
- `hamel-evals-faq` from EV-01, EV-04, EV-05, EV-13 and EV-14 (keep in EV-03).
- `dlai-eval-agentic-apps` from EV-03, EV-04, EV-08, EV-13 and EV-15 (keep in EV-10).
- `mlu-precision-recall` from EV-07 and EV-08 (keep in EV-01).
- `google-mlcc-thresholding` from EV-07 and EV-16 (keep in EV-01).
- `aiid-discover` from GV-01 and GV-05, and `ai-incident-database` from GV-01 (keep in GV-14).
- `google-saif` from GV-15 (keep in GV-09).
- **GV-09** `owasp-llm-top10-2025`: superseded by the 2026 edition.

### REPLACE (2; verified live by me on 13 Dec 2026)
- **EV-11:** `owasp-genai-red-teaming-guide` (Jan 2025) → OWASP GenAI Red Teaming Manual v1.0: https://genai.owasp.org/resource/genai-red-teaming-manual-version-1-0/
- **GV-10 (and SF-02):** NIST Privacy Framework 1.0 → **1.1** (published 8 Dec 2026): https://csrc.nist.gov/pubs/cswp/40/nist-privacy-framework-11/final

### CampusX: considered, not added (yet)
- ChatGPT verified the official channel (https://www.youtube.com/@campusx-official), which has 100 Days of ML (134 videos), 100 Days of Deep Learning (84 videos), Probability Basics and Advanced Statistics (both labelled "ML Roadmap 2022"), Linear Algebra for ML, and ML Metrics.
- It didn't add any of them:
  - the statistics playlists are from 2022;
  - it couldn't verify a current, specific CampusX playlist for any EV or GV competency;
  - an AI-engineering roadmap overview isn't a competency resource.
- **This isn't a rejection of CampusX.** Candidates for later checking against the bar are AI-13 (100 Days of ML) and AI-14 (100 Days of Deep Learning), Hindi-labelled, as an optional alternative.

### Re-check of earlier ADDs against the strict bar
- **NIST Privacy Framework → replace with 1.1.**
- **OWASP LLM Top 10 2026: keep** (already in the roadmap).
- **MITRE ATLAS: keep** (2026.11 release).
- **NIST AI RMF Playbook: keep, but monitor** (the RMF is being revised).
- **OTel GenAI semantic conventions: update the link.** They've moved to a dedicated repository.
- **OpenAI eval best practices: keep.**
- **FinOps unit economics: keep.**
- **OWASP AI Agent Security Cheat Sheet: already present.**
- **Langfuse evaluation: keep.**
- **Temporal and LiteLLM reliability: keep as optional depth** (example implementations, not required platforms).

---

# Your challenges (14 Dec 2026): Hamel's AI Evals FAQ and AI for Everyone

**Result:** ChatGPT re-examined both against the actual resources and reversed its Hamel decision. I checked the key facts in the browser.

## Hamel Husain and Shreya Shankar, "AI Evals: Everything You Need to Know": **keep all 8 placements**
- **What I verified:** the page (https://hamel.dev/evals-faq/) is organised into sections and questions, each with its own link (for example `#getting-started-fundamentals`). So each competency can link to the exact part that teaches it.
- **ChatGPT's admission:** removing it as a "duplicate" was too aggressive. It had treated a seven-section FAQ as one undivided resource, and the removal would have taken away the start-here of EV-04 and EV-14.
- **Per competency, each pointing to its own section:**

| Competency | Role | Section or question it should link to |
|---|---|---|
| EV-01 Measurement | Recommended | Binary pass/fail vs 1–5 ratings; why error analysis matters |
| EV-03 Strategy | Core | Getting started; ready-made metrics; evaluating uncertainty |
| EV-04 Datasets | **Start here (kept)** | How many examples; synthetic data; sampling traces; stale gold sets; sensitive traces |
| EV-05 Annotation | Reference | How many annotators; PM and engineer collaboration; non-experts |
| EV-09 RAG | Reference | Evaluating RAG; chunk size |
| EV-10 Agents | Reference | Multi-turn traces; human handoffs; agentic workflows |
| EV-13 Eval ops | Reference | Annotation tools; internal platforms; prompt versioning; CI vs production monitoring |
| EV-14 Failure analysis | **Start here (kept)** | Error analysis: open coding; how many examples; how often to re-run |

- **The rule changes for every resource:** the old "one resource, one placement" becomes **"one placement per distinct section that teaches a distinct outcome"**, provided the section is specific and adds real value.

## DeepLearning.AI, "AI for Everyone": **valuable, but pre-ChatGPT, so it doesn't fit the LLM literacy slot**
- **What I verified on its official page:** 6 h 54 m, with no mention of generative AI, ChatGPT or LLMs.
- **What ChatGPT found:** it launched on 28 Feb 2019. A 2026 page-update date exists, but there's no evidence the syllabus was revised. It teaches AI and ML vocabulary, what AI can and can't do, ML project workflow, AI strategy in a company, and AI and society. It's free to watch; the certificate is paid.
- **"Generative AI for Everyone"** (Nov 2023; I saw about 5 h on its official page) is the modern, no-coding counterpart.

| Resource | Decision |
|---|---|
| AI for Everyone in PM-01 | **Move out of the start position.** It teaches AI literacy, not product management |
| AI for Everyone in **Shared Foundations** | **Yes, as reference in SF-04 (AI lifecycle):** Week 2 "Building AI projects" and Week 3 "Building AI in your company". Not the start-here; NIST stays |
| AI for Everyone in SF-08 (how LLMs and agents work) | No. It predates LLMs |
| **Generative AI for Everyone** | **The new start-here for SF-08 (Week 1),** and it keeps Weeks 2–3 in PM-07 |
| Karpathy, "Deep Dive into LLMs" (3.5 h, technical) | **From start-here to Deepen** in SF-08 |
| Anthropic AI Fluency | Move to SF-05 (human-AI interaction), where it fits better |

**The new SF-08 sequence:**
1. Start here: Generative AI for Everyone, Week 1.
2. Explore: AI Atlas (how an LLM works, the context window, the agent loop).
3. Explore: Transformer Explainer.
4. Explore: Zack Proser's tool-call explainer.
5. Deepen: Karpathy.
6. Deepen: Anthropic, Building effective agents.

**ChatGPT also noticed:** the dev data still has AI for Everyone first in PM-01 and SVPG as reference. That's expected, because none of the batch decisions have been implemented yet.

**The lesson ChatGPT took from this:** judge the actual learning material against the competency's outcome and the learner's starting point, not the title or how many times it's already linked.
