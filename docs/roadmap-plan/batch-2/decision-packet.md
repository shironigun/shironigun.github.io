# Batch 2 decision packet: apply the spec content

Prepared 15 Dec 2026 on branch `feat/roadmap-batch-2-content` (off dev at 5b1925e, which contains Batch 1). Companion: [proposal.md](proposal.md) (the implementation plan). Nothing in this packet changes data. Every claim quotes the spec as `file:line`; spec files are in `docs/roadmap-plan/spec/` unless a path is given. Confidence tags: **[Certain]** read from a file or computed by a script on the current data, **[Likely]** a strong inference, **[Guessing]** a gap filled by judgement (always listed as such).

## How decisions are recorded

The owner delegated the remaining owner decisions to the external reviewer (ChatGPT). Each item below ends in a recommendation. Once the reviewer rules, the Batch 2 build records it in `evidence.json` as: `decided by the external reviewer under the owner's delegation, <date>`. It is never recorded as owner-approved. The date is the day the reviewer rules, which this packet cannot know. Facts only the owner can know are marked `deferred-to-owner` and never block the build: **this packet found none.** The existing owner decisions (README:40 to :44, decisions 2 to 6; decision 1, README:39, is milestone-card work for a later batch) bind and are not reopened here.

| Item | What it covers | Decisions needed | Blocks the build? |
|---|---|---|---|
| a | 6 cross-layer HARD links | 6 link rulings + 1 recording mechanism | Yes (specApplied cannot go true without them) |
| b | 40 downgrades, benefit lines | 1 policy; 5 lines drafted, 35 unresolved | No (stays `unresolved`, schema allows it) |
| c | Unit boundaries and section keys | 1 rule, 109 keys, 31 merges, 1 title policy | Yes (keys freeze at merge) |
| d | Removals | 17 retired resources, 7 silent drops, 3 conflicts, 9 emptied topics | Partly (3 conflicts and 7 drops need a ruling) |
| e | 10 NEW resources | 4 type mappings, 1 blank cost, `verified` and `why` policy | No (filled by a live check afterwards) |
| f | Spec corrections | 18 corrections | No (documentation) |
| g | Ladder and projects | Ladder: none. Projects: 1 (P4 and EV-13) | Yes for P4 (the build fails without a ruling) |
| h | Layer and rank | 0 missing; 3 ambiguities | No |

---

## a. The six cross-layer HARD links (DEC-024 to DEC-029, D-CROSS-LAYER)

**What the spec says.** Map-final states the rule: "The layer is a classification, not a guarantee of order. Where a real prerequisite crosses layers, the card shows 'Needs X first'" (`../roadmap-audit-2026-12-14-map-final.md:12`). It names three exceptions "kept on purpose" (`:14-19`): SF-03 needs AI-06 (`:17`), SF-01 needs AI-10 (`:18`), PM-08 needs EV-03 (`:19`), and adds "No competency moves to another layer or phase for these, and no link is weakened" (`:21`). Owner decision 2 changed the second one: "SF-01 requires AI-01 (Python) only. The Map's 'Needs X first' exception for SF-01 now points to AI-01" (`README.md:40`). Map-final still says AI-10 at `:18` and `:27`. **[Certain]**

**What the data computes.** Exactly six final HARD links put the prerequisite in a later layer stage than its dependent (`scripts/fixtures/spec-baseline.json`, D-CROSS-LAYER; DEC-023 to DEC-029 in `evidence.json`). Layer and rank are read from the Map-final rows (`layers.json` in the dry run, see section h). **[Certain]**

| Link | Prerequisite (layer, phase, rank) | Dependent (layer, phase, rank) | Record type, confidence | What breaks without it (spec text) | Spec line | Named in Map-final? |
|---|---|---|---|---|---|---|
| AI-01>SF-01 | AI-01 Python fundamentals (2, 1, 7) | SF-01 Statistics and probability for decisions (1, 2, 9) | capability, high | "The Python notebook must calculate confidence intervals, conditional probabilities and expected values reproducibly." | prereqs-A-SF-PM.txt:9 | Yes, re-pointed by owner decision 2 (`README.md:40`, `prereqs-A-SF-PM.txt:3-4`) |
| AI-06>SF-03 | AI-06 HTTP and APIs (2, 1, 9) | SF-03 Security fundamentals (1, 1, 10) | knowledge, high | "The threat model and API vulnerability review require understanding HTTP requests, APIs and their trust boundaries." | prereqs-A-SF-PM.txt:10 | Yes (`map-final.md:17`) |
| EV-03>PM-08 | EV-03 Evaluation strategy and design (4, 3, 12) | PM-08 AI product requirements (2, 3, 13) | capability, high | "The PRD must define evaluation methods, acceptance thresholds and behaviour rules that become test cases." | prereqs-A-SF-PM.txt:22 | Yes (`map-final.md:19`) |
| GV-07>PM-19 | GV-07 Governance operating model (4, 3, 19) | PM-19 AI transformation and adoption leadership (2, 6, 3) | knowledge, high | "The transformation plan must align adoption tiers and governance checkpoints with an operating model and decision rights." | prereqs-D-gapfill.txt:6 | No |
| GV-09>AI-27 | GV-09 AI security and threat management (4, 3, 20) | AI-27 Enterprise AI architecture (3, 5, 3) | knowledge, high | "The enterprise architecture must apply threat and control knowledge to trust boundaries and identity flows." | prereqs-B-AI.txt:34 | No |
| GV-10>PM-16 | GV-10 Privacy and data governance (4, 3, 21) | PM-16 Enterprise AI product management (2, 5, 1) | knowledge, high | "The architecture and questionnaire must specify personal-data flows, retention, deletion, residency and access controls." | prereqs-D-gapfill.txt:5 | No |

Only two of the six are in the same phase (AI-06>SF-03, EV-03>PM-08); the other four put the prerequisite in an earlier phase than the dependent, so the phase order already respects them. All six are currently hard in the arrays and stay hard (`target: hard`). **[Certain]**

**Options.**
1. Record all six as exceptions: each gets a one-line rationale (the record's own `whatBreaks` text) and an acceptance. The link stays HARD; the card shows "Needs X first".
2. Record only the three named exceptions; leave the other three as plain cross-layer links covered by the general rule at `map-final.md:12`.
3. Downgrade or move something. Rejected: `map-final.md:21` says no link is weakened and nothing moves for these.

**Recommendation: option 1.** Reason: V-LAYER turns every cross-layer HARD link without an accepted exception into an error once `specApplied` is true (`src/roadmap/model.js` vLayer), so option 2 fails the build. The rationale text already exists for all six. **[Certain]** about the validator; **[Likely]** that the reviewer agrees.

**Acceptance wording.**
- AI-01>SF-01: `ownerAcceptance` can point at DEC-002, the existing owner decision 2, whose text names this exact exception (`README.md:40`). **[Certain]**
- The other five: "decided by the external reviewer under the owner's delegation, `<date>`". Batch 1's validator only accepts an `owner-decision` as acceptance (`model.js` vRef: "ownerAcceptance ... is not an owner-decision"), so this needs one new decision basis, `delegated-decision`, in `evidence.schema.json` and `model.js` (see proposal, section 2). Recording it as an owner decision would be false and is not proposed.

---

## b. The 40 real downgrades (kind hard, target recommended)

**Spec instruction.** "Note: each DOWNGRADE line also needs a REC benefit line when built (use the downgrade reason's first clause)" (`prereqs-A-SF-PM.txt:98`). **[Certain]** No REC line exists for any of the 40, so all 40 records are `benefitStatus: unresolved` today (prerequisites.json; checked: 0 documented).

**Problem with the instruction.** A benefit line should say what the learner gains by doing the prerequisite first. A downgrade reason says why the prerequisite is not required, so its first clause is usually a statement of non-dependence ("API request and response inspection does not depend on Git collaboration"), not a gain. Batch 1 also refuses a benefit equal to its reason (`model.js` vPrereq: "benefit is a copy of downgradeReason"). **[Certain]**

**Classification** (S = the first clause itself states a gain, usable as written; C = conditional gain; U = unresolved, no spec text supports a benefit): 4 S, 1 C, 35 U. The S and C lines below are the spec's own words, trimmed, never extended. All five are under the 10 to 20 word guideline; **do not pad them**. **[Certain]** for the quoted text, **[Guessing]** that a reviewer accepts a 4 to 6 word line.

| # | Pair | Spec line | Downgrade reason (spec text) | Benefit |
|---|---|---|---|---|
| 1 | AI-02>AI-10 | prereqs-B-AI.txt:50 | Pandas cleaning and reproducible scripts don't require Docker, pre-commit or GitHub Actions; basic Python is sufficient. | U |
| 2 | AI-03>AI-06 | prereqs-B-AI.txt:49 | API request and response inspection does not depend on Git collaboration or merge-conflict resolution. | U |
| 3 | AI-04>AI-28 | prereqs-B-AI.txt:59 | CI and deployment extend AI-20; debugging an unfamiliar repo and manual code review aren't prerequisites. | U |
| 4 | AI-04>EV-13 | prereqs-C-EV-GV.txt:98 | The harness can be reviewed through tests and targeted diff inspection without the full debugging competency. | U |
| 5 | AI-06>AI-19 | prereqs-B-AI.txt:54 | Prompt iteration can use an SDK; detailed HTTP status, pagination and webhook knowledge isn't required. | U |
| 6 | AI-07>AI-28 | prereqs-B-AI.txt:60 | Deployment concepts apply to the AI-20 app without building the separate FastAPI project. | U |
| 7 | AI-08>AI-24 | prereqs-B-AI.txt:56 | SQLite persistence can be implemented and reviewed with a coding agent; independent SQL isn't required. | U |
| 8 | AI-10>AI-13 | prereqs-B-AI.txt:51 | Classical ML can use NumPy, scikit-learn and agent-assisted data preparation; pandas fluency is not a blocker. | U |
| 9 | AI-10>PM-13 | prereqs-A-SF-PM.txt:53 | (decided earlier) The exercise permits agent-written code and does not require pandas specifically. | U |
| 10 | AI-10>SF-01 | prereqs-A-SF-PM.txt:47 | Pandas helps analyse the ticket dataset, but Python or agent-written standard-library code can produce every required statistic. | **S** "Pandas helps analyse the ticket dataset." (6 words) |
| 11 | AI-12>AI-13 | prereqs-B-AI.txt:52 | The classical ML exercise relies on statistical reasoning and scikit-learn, not linear algebra or gradient calculus. | U |
| 12 | AI-13>AI-14 | prereqs-B-AI.txt:53 | Neural-network forward passes, loss curves and overfitting can be learned without classical ML first. | U |
| 13 | AI-17>EV-14 | prereqs-C-EV-GV.txt:99 | Failure categories can be identified from traces and outputs without the LLM architecture deep dive. | U |
| 14 | AI-18>PM-20 | prereqs-A-SF-PM.txt:59 | (decided earlier) The provider comparison, cost, data terms and exit analysis do not require it. | U |
| 15 | AI-19>AI-24 | prereqs-B-AI.txt:55 | Agent loops, tool schemas, state and stop conditions can be specified without prompt-compaction techniques. | U |
| 16 | AI-20>AI-21 | prereqs-B-AI.txt:58 | BM25, dense and hybrid retrieval can be built as a standalone search exercise. | U |
| 17 | AI-20>AI-30 | prereqs-B-AI.txt:61 | A small capability test can use a hosted interface or prepared harness. | U |
| 18 | AI-31>GV-07 | prereqs-C-EV-GV.txt:104 | An acceptable-use policy can govern coding-agent use without proficiency in directing coding agents. | U |
| 19 | EV-03>EV-05 | prereqs-C-EV-GV.txt:94 | Annotation guidelines and rater calibration can be designed independently of a full evaluation plan. | U |
| 20 | EV-03>EV-17 | prereqs-C-EV-GV.txt:100 | The study can define its own task and outcomes using PM-13 and EV-02 methods. | U |
| 21 | EV-03>GV-12 | prereqs-C-EV-GV.txt:105 | A system card can cite completed evaluation results without the separate evaluation-strategy competency. | U |
| 22 | EV-03>PM-13 | prereqs-A-SF-PM.txt:52 | (decided earlier) Offline evaluation context helps, but the experiment can be designed and analysed independently. | **S** "Offline evaluation context helps." (4 words) |
| 23 | EV-03>PM-17 | prereqs-A-SF-PM.txt:57 | PM-17 can specify the model-change gate using its own stated evaluation evidence and thresholds. | U |
| 24 | EV-07>EV-03 | prereqs-C-EV-GV.txt:93 | An evaluation plan can select a grader category without first mastering deterministic graders. | U |
| 25 | EV-07>EV-11 | prereqs-C-EV-GV.txt:96 | Red-team attack success can be recorded without the separate deterministic-grader competency. | U |
| 26 | EV-13>GV-08 | prereqs-C-EV-GV.txt:92 | (OVERRIDE, decided earlier from the full-definition re-check) GV-08's control test may use any lifecycle control; EV-13 helps only if you pick the automated evaluation gate. | **C** "EV-13 helps if you pick the automated evaluation gate as the lifecycle control." (13 words) |
| 27 | EV-13>PM-17 | prereqs-A-SF-PM.txt:58 | (decided earlier) Tooling knowledge helps operationalise lifecycle gates but isn't needed to define them. | **S** "Tooling knowledge helps operationalise lifecycle gates." (6 words) |
| 28 | EV-14>EV-07 | prereqs-C-EV-GV.txt:95 | Known-case grader specifications can be created without prior production error analysis. | U |
| 29 | EV-16>EV-12 | prereqs-C-EV-GV.txt:97 | High-stakes evaluation can be learned from risk and validation principles without release-governance decisions. | U |
| 30 | GV-01>GV-03 | prereqs-C-EV-GV.txt:102 | The NIST RMF mapping can be learned directly without the broader responsible-AI principles exercise. | U |
| 31 | GV-03>GV-07 | prereqs-C-EV-GV.txt:103 | An operating model can define inventory, tiering and decision rights without a full NIST risk mapping. | U |
| 32 | PM-01>PM-05 | prereqs-A-SF-PM.txt:50 | Interviewing, workflow observation and evidence synthesis are independently teachable research capabilities. | U |
| 33 | PM-01>PM-18 | prereqs-A-SF-PM.txt:54 | Decision memos, stakeholder maps and budget requests can be practised without completing general product foundations. | U |
| 34 | PM-02>PM-04 | prereqs-A-SF-PM.txt:49 | Product strategy improves build-buy-partner alignment, but the three-option cost, control and exit comparison can be completed without PM-02. | **S** "Product strategy improves build-buy-partner alignment." (5 words) |
| 35 | PM-05>PM-22 | prereqs-A-SF-PM.txt:56 | Teardowns, failure-mode mapping and timed product-sense cases do not depend on interview research. | U |
| 36 | PM-09>EV-17 | prereqs-C-EV-GV.txt:101 | The study measures task performance and reliance; the separate AI UX competency isn't necessary. | U |
| 37 | PM-10>PM-21 | prereqs-A-SF-PM.txt:55 | Team design, coaching, delegation and ADKAR can be practised without first completing quarterly product planning. | U |
| 38 | PM-12>PM-11 | prereqs-A-SF-PM.txt:51 | A pilot needs measurable success and exit criteria, but a complete product metric tree is not necessary to define them. | U |
| 39 | PM-14>AI-18 | prereqs-B-AI.txt:62 | (decided earlier) Cost is one comparison dimension, not a prerequisite. | U |
| 40 | PM-18>PM-02 | prereqs-A-SF-PM.txt:48 | The strategy exercise requires a peer review and decision record, not the full executive communication and correction-of-errors capability. | U |


**Options.** (1) Leave all 40 `unresolved` (the schema and V-PREREQ allow it; nothing in Batch 2 displays a benefit). (2) Record the 5 drafted lines and leave 35 unresolved. (3) Have the reviewer write all 40.

**Recommendation: option 2, and record the lines as REC lines in the spec files** (the channel the spec itself designates, `prereqs-A-SF-PM.txt:98`). Then `deriveRecords` picks them up as `documented` and `validate-prereqs.mjs` stops reporting them. For the 35 U rows: keep `unresolved`; the Batch 6 "Why recommended" panel must show nothing rather than invent a benefit. Writing 35 benefit lines now would be inventing rationale. The dry run confirms the consequence: pointed at the new data, `validate-prereqs.mjs` reports 40 "recommended link with no benefit line" issues until REC lines exist (35 remain after option 2). Decision: whether to accept that the spec validator keeps 35 known issues (recommended: yes, listed in the baseline as `unresolved`, like D-VERDICT-SPLIT).

---

## c. Unit boundaries and section keys

**What the spec actually contains.** The brief assumed a SECTION column that is sometimes empty. It never is: every one of the 545 final placements has a non-empty SECTION text (the header defines it as "COMP / ORDER / POSITION / RES-ID / SECTION / PURPOSE / VISUAL / CHANGE", `seq-SF.txt:2`), and it is a scope description, not a key. The only marker of section-level use is the CHANGE value "section-scoped" (25 placements on 20 resources). That marker is unreliable: the resource the owner's own text names as sectioned has none. Map-final says "Hamel's FAQ has 8" sections (`map-final.md:79`); its 8 placements (EV-01, 03, 04, 05, 09, 10, 13, 14) are marked `keep`, `NEW PLACEMENT`, `KEEP` and `MOVED FROM FORMER START SLOT`, never "section-scoped". **[Certain]**

**Rules the model forces.** A unit id is `resource` or `resource#key` (`model.js` UNIT_ID). A sectioned resource may not also have a whole-resource Learn entry ("a sectioned resource has a whole-resource learn entry", vRef). Section keys are frozen in `unit-keys.lock.json` and never reused or renamed (vKeylock). Map-final: "When two competencies use exactly the same unit for the same purpose, they share the tick" (`map-final.md:80`). **[Certain]**

**Options.**
1. **R1, flag only:** a section exists only where CHANGE says "section-scoped". Rejected: contradicts "Hamel's FAQ has 8".
2. **R2, strict text:** unit identity is the resource plus the normalised SECTION text; a resource whose placements have more than one distinct text is sectioned. Mechanical and spec-faithful, but over-splits: 73 resources and 180 sections, many of them the same interactive tool described in different words (for example arena-ai, hax-playbook, rpsychologist-power-significance: 3 sections each).
3. **R3, R2 plus an explicit merge table (recommended):** R2, then the reviewer-approved merges below, where placements describe the same content or tool. Result: 42 sectioned resources with **109 sections**, 35 resources placed more than once but treated as one whole-resource unit, 357 resources placed once (whole). A resource placed once stays whole even when marked "section-scoped" (cs50-cybersecurity, hacksplaining), because a single competency uses it and a key would freeze for no gain. **[Likely]**

**Recommendation: R3.** Reason: it keeps R2's guarantee that a learner is never credited for work not done, avoids asking a learner to tick one visual tool three times, and every merge is visible in one reviewable table. The risk: each merge is my judgement (**[Guessing]** on the 31 non-identical ones); a wrong merge shares a tick between two scopes that differ, a wrong non-merge asks for a second tick. Keys freeze at merge, so the reviewer should read the two tables below before the build.

**Counts under R3.** Active learning units 516 (449 whole resources and sections-less units, minus the 42 sectioned resources, plus 109 sections); supplementary 102. These match the committed target fixture (`spec-target-partition.json`: ACTIVE 449, SUPPLEMENTARY 102). Placements that carry a `section` field: 112 (three keys are shared by two placements: PM-07 and SF-08 `workflow-patterns`, AI-24 and SF-08 `full-tool-call`, GV-03 and GV-05 `twelve-genai-risks`). **[Certain]** (computed by the dry run on the real model code).

**Proposed section keys (frozen once merged).** Grammar: lower-case letters, digits and single hyphens, at most 40 characters (checked: longest is 34). Keys name the part of the source, never a competency, so they survive competency renumbering. `#2` and `#3` mean the second and third placement of that resource in the same competency (SF-01). The section title in `curriculum.json` is the spec's SECTION text verbatim; titles are not frozen and Batch 4 can shorten them.

| Resource | Type | Sections (placement : key) |
|---|---|---|
| 3b1b-probability-lessons | video | SF-01 DEEPEN: `medical-test-paradox`; SF-01 DEEPEN: `bayes-theorem` |
| aiatlas-llm-basics | explorable | AI-24 DEEPEN: `four-agent-modules`; AI-25 DEEPEN: `multi-agent-systems` |
| anthropic-academy-claude-api | course | AI-19 PRACTISE: `prompt-evaluation-and-engineering`; AI-20 PRACTISE: `tool-use-and-features`; AI-17 PRACTISE: `accessing-the-api` |
| anthropic-academy-intro-evals | course | EV-03 PRACTISE: `whole-course`; PM-17 START: `lessons-1-and-3` |
| anthropic-building-effective-agents | article | AI-24 PRACTISE: `whole-article`; PM-07 REFERENCE: `workflow-patterns`; SF-08 PRACTISE: `workflow-patterns` |
| anthropic-demystifying-agent-evals | article | EV-02 DEEPEN: `trials-and-pass-at-k`; EV-10 START: `whole-article` |
| anthropic-model-deprecations | doc | AI-17 REFERENCE: `deprecation-table`; PM-17 REFERENCE: `lifecycle-and-policy` |
| anthropic-success-criteria | doc | EV-03 REFERENCE: `success-criteria-and-design`; EV-07 REFERENCE: `example-evals`; PM-08 START: `quality-targets-to-criteria` |
| csa-ai-controls-matrix | standard | GV-07 REFERENCE: `governance-domain`; GV-08 PRACTISE: `control-objectives-and-mappings`; GV-13 PRACTISE: `supply-chain-controls` |
| dlai-agentic-ai | course | AI-24 START: `modules-1-to-4`; AI-25 PRACTISE: `module-5-planning-and-multi-agent` |
| dlai-context-engineering | course | AI-23 START: `agentic-search-module`; AI-24 PRACTISE: `context-management-modules` |
| dlai-deep-learning-specialization | specialization | AI-14 DEEPEN: `courses-1-to-3-selected`; AI-16 REFERENCE: `rnns-and-embeddings` |
| dlai-generative-ai-for-everyone | course | PM-07 PRACTISE: `weeks-2-and-3`; SF-08 START: `week-1` |
| dlai-math-for-ml | specialization | AI-12 DEEPEN: `linear-algebra-and-gradients`; SF-01 DEEPEN: `probability-and-statistics` |
| dlai-rag | course | AI-21 PRACTISE: `retrieval-modules`; AI-22 START: `rag-overview-and-production` |
| eu-ai-act-service-desk | interactive | GV-02 START: `timeline-and-core-articles`; GV-06 REFERENCE: `deployer-duties`; GV-12 REFERENCE: `transparency-article-50` |
| gdpr | law | GV-06 REFERENCE: `dpia-articles-35-36`; GV-10 REFERENCE: `data-subject-and-transfer-articles`; SF-02 REFERENCE: `article-5-principles` |
| gitlab-pm-competencies | doc | PM-01 REFERENCE: `competency-table`; PM-21 REFERENCE: `leadership-cdf` |
| google-mlcc | course | AI-11 PRACTISE: `production-ml-systems`; AI-13 START: `classification-and-thresholds`; AI-14 PRACTISE: `overfitting-loss-curves` |
| google-pair-guidebook | doc | PM-08 REFERENCE: `data-and-model-evolution`; PM-09 PRACTISE: `feedback-controls-and-patterns`; SF-05 START: `core-chapters` |
| hamel-evals-faq | article | EV-01 PRACTISE: `binary-versus-ratings`; EV-03 PRACTISE: `fundamentals-and-design`; EV-04 START: `error-analysis-data-collection`; EV-05 REFERENCE: `human-annotation`; EV-09 REFERENCE: `rag-evaluation`; EV-10 REFERENCE: `multi-turn-and-agents`; EV-13 REFERENCE: `tools-and-infrastructure`; EV-14 START: `error-analysis-coding-cadence` |
| hamel-field-guide | article | EV-14 PRACTISE: `error-analysis-and-viewer`; EV-16 PRACTISE: `maintaining-trust` |
| karpathy-deep-dive-llms | video | AI-17 START: `tokens-inference-hallucination`; SF-08 DEEPEN: `full-lecture` |
| langchain-academy-improving-agents-evals | course | EV-10 DEEPEN: `eval-fundamentals-and-sandboxes`; EV-15 PRACTISE: `online-evaluators` |
| langchain-academy-intro-langsmith | course | EV-13 DEEPEN: `datasets-and-experiments`; SF-07 PRACTISE: `tracing` |
| litellm-fallbacks | doc | AI-29 DEEPEN: `retries-fallbacks-cooldowns`; PM-20 START: `fallback-concepts` |
| microsoft-rai-standard | doc | GV-01 START: `standard-goals`; GV-07 REFERENCE: `accountability-goals` |
| missing-semester | lecture-series | AI-02 START: `packaging-and-code-quality`; AI-03 PRACTISE: `shell-and-git`; AI-04 START: `debugging-and-reviewing`; AI-31 DEEPEN: `agentic-coding` |
| ms-obo | doc | AI-26 REFERENCE: `protocol-diagram`; AI-27 REFERENCE: `full-flow` |
| nist-ai-600-1 | standard | EV-16 PRACTISE: `pre-deployment-testing-limits`; GV-03 PRACTISE: `twelve-genai-risks`; GV-05 PRACTISE: `twelve-genai-risks`; GV-14 PRACTISE: `post-deployment-monitoring` |
| nist-ai-rmf | standard | GV-01 PRACTISE: `trustworthy-characteristics`; GV-03 START: `core-functions`; GV-05 START: `risk-management-challenges`; GV-08 DEEPEN: `lifecycle-figure`; SF-04 START: `lifecycle-and-actors` |
| nist-ai-rmf-playbook | doc | EV-16 START: `measure-and-manage-actions`; GV-03 REFERENCE: `map-and-measure-actions`; GV-07 PRACTISE: `govern-actions`; GV-08 REFERENCE: `testing-and-assurance` |
| owasp-agentic-top10-2026 | doc | EV-11 REFERENCE: `goal-hijack-and-misuse`; GV-15 PRACTISE: `all-entries-and-mitigations` |
| owasp-llm-top10-2026 | standard | EV-11 REFERENCE: `attack-catalogue`; GV-05 PRACTISE: `secondary-risk-catalogue`; GV-09 START: `all-ten-entries` |
| paper-passi-overreliance | paper | EV-17 PRACTISE: `measuring-and-mitigating`; SF-05 DEEPEN: `full-review` |
| promptfoo-docs | tool | EV-07 START: `assertions-and-metrics`; EV-11 PRACTISE: `red-team-quickstart`; EV-13 PRACTISE: `ci-integration` |
| py-tut | doc | AI-01 REFERENCE: `chapters-3-to-9`; AI-02 REFERENCE: `chapter-12-and-json` |
| python-tutor | interactive | AI-01 PRACTISE: `step-through-scripts`; AI-04 DEEPEN: `buggy-function` |
| rfc8693 | standard | AI-26 REFERENCE: `delegation-and-exchange-request`; AI-27 REFERENCE: `request-response-and-claims` |
| seeing-theory | interactive | EV-02 DEEPEN: `three-chapters`; SF-01 PRACTISE: `probability-and-large-numbers`; SF-01 PRACTISE: `sampling-and-clt`; SF-01 PRACTISE: `confidence-intervals` |
| system-design-primer | doc | AI-09 START: `database-and-caching`; AI-11 PRACTISE: `asynchronism` |
| zp-agent-tool-call | interactive | AI-24 PRACTISE: `full-tool-call`; GV-15 DEEPEN: `permissions-and-execution`; SF-08 PRACTISE: `full-tool-call` |


**Resources treated as one whole-resource unit although placed more than once (35).** Four have identical SECTION text (shared automatically); 31 are recommended merges.

| Resource | Placements | Why one unit |
|---|---|---|
| ant-thinking-effort | AI-18 REFERENCE, AI-17 REFERENCE | recommended merge (same content, wording differs) |
| anthropic-pricing | AI-18 REFERENCE, PM-14 REFERENCE, PM-20 REFERENCE | recommended merge (same content, wording differs) |
| anthropic-prompt-caching | AI-29 REFERENCE, PM-14 REFERENCE | recommended merge (same content, wording differs) |
| arena-ai | EV-05 DEEPEN, EV-08 DEEPEN, PM-20 PRACTISE | recommended merge (same content, wording differs) |
| artificial-analysis | PM-14 PRACTISE, PM-20 PRACTISE | recommended merge (same content, wording differs) |
| bvp-ai-pricing-playbook | PM-04 REFERENCE, PM-14 START | recommended merge (same content, wording differs) |
| clearer-thinking-calibration | EV-16 DEEPEN, PM-18 PRACTISE | recommended merge (same content, wording differs) |
| csa-ai-caiq | GV-13 START, PM-16 START | recommended merge (same content, wording differs) |
| docker-get-started | AI-28 START, AI-02 PRACTISE | scope text identical in every placement |
| encore-retries | AI-29 PRACTISE, AI-06 PRACTISE | recommended merge (same content, wording differs) |
| github-actions-python | AI-28 REFERENCE, AI-02 REFERENCE | recommended merge (same content, wording differs) |
| hax-design-library | PM-09 PRACTISE, SF-05 PRACTISE | recommended merge (same content, wording differs) |
| hax-playbook | EV-14 PRACTISE, PM-08 PRACTISE, SF-05 PRACTISE | recommended merge (same content, wording differs) |
| honeycomb-sandbox | AI-28 REFERENCE, SF-07 PRACTISE | recommended merge (same content, wording differs) |
| identiflows | AI-27 PRACTISE, PM-16 REFERENCE | recommended merge (same content, wording differs) |
| jwt-io-debugger | AI-27 PRACTISE, AI-06 PRACTISE | scope text identical in every placement |
| lakera-agent-breaker | EV-11 DEEPEN, GV-09 DEEPEN | recommended merge (same content, wording differs) |
| langfuse-eval-overview | AI-29 DEEPEN, EV-15 START | recommended merge (same content, wording differs) |
| mcp-security-best-practices | AI-26 REFERENCE, GV-15 REFERENCE | recommended merge (same content, wording differs) |
| mit-ai-risk-repository | GV-05 DEEPEN, GV-14 DEEPEN | recommended merge (same content, wording differs) |
| mlu-precision-recall | AI-13 PRACTISE, EV-01 PRACTISE | recommended merge (same content, wording differs) |
| mlu-train-test-validation | AI-13 PRACTISE, EV-04 PRACTISE | recommended merge (same content, wording differs) |
| nb-rag | AI-22 PRACTISE, EV-09 DEEPEN | recommended merge (same content, wording differs) |
| oauth-playground | AI-27 PRACTISE, SF-03 PRACTISE | scope text identical in every placement |
| online-wardley-maps | PM-02 PRACTISE, PM-04 PRACTISE | recommended merge (same content, wording differs) |
| openai-pricing | AI-18 REFERENCE, PM-14 REFERENCE, PM-20 REFERENCE | recommended merge (same content, wording differs) |
| owasp-threat-modeling-cheatsheet | GV-09 PRACTISE, SF-03 PRACTISE | recommended merge (same content, wording differs) |
| pair-calibration | EV-03 DEEPEN, SF-05 DEEPEN | recommended merge (same content, wording differs) |
| pair-dataset-worldviews | EV-04 PRACTISE, EV-05 PRACTISE | scope text identical in every placement |
| rpsychologist-confidence-intervals | EV-02 DEEPEN, SF-01 PRACTISE | recommended merge (same content, wording differs) |
| rpsychologist-power-significance | EV-02 DEEPEN, PM-13 PRACTISE, SF-01 PRACTISE | recommended merge (same content, wording differs) |
| shape-of-ai | PM-09 PRACTISE, SF-05 DEEPEN | recommended merge (same content, wording differs) |
| sre-slo | AI-29 START, EV-15 REFERENCE, PM-08 REFERENCE | recommended merge (same content, wording differs) |
| transformer-explainer | AI-16 PRACTISE, SF-08 PRACTISE | recommended merge (same content, wording differs) |
| ud-lost-in-the-middle | AI-19 PRACTISE, AI-17 PRACTISE | recommended merge (same content, wording differs) |


**Open cases for the reviewer (3).**
- `seeing-theory`, EV-02 (`key three-chapters`) reads the same three chapters that SF-01 splits into three sections. A placement can map to only one unit, so EV-02 gets its own section and its tick is independent. Alternative: place EV-02 on the SF-01 `confidence-intervals` section. Recommended: keep as proposed. **[Guessing]**
- `anthropic-academy-intro-evals`, EV-03 "Whole course" versus PM-17 "Lessons 1 and 3": the lessons sit inside the course but the model has no nesting, so finishing the course does not tick the lessons section. Accepted limitation; the learner ticks both.
- `litellm-fallbacks` AI-29 points at a different page from the stored URL: "scoped to the 'Retries, fallbacks and cooldowns' page ... a different URL from the resource's stored one ... Add it as a section URL" (`seq-AI-applied.txt:6`). Batch 1's section contract has `key` and `title` only. Recommended: add an optional `url` to the section object (additive; V-SCHEMA for curriculum.json is not strict) and set it for `retries-fallbacks-cooldowns` to `https://docs.litellm.ai/docs/router/learn/reliability` (the URL in the spec line, not invented).

---

## d. Removals

**Counts.** 17 resources leave the catalogue; 25 topic links and 6 current Learn entries (all in PM-13, EV-17, PM-22, all from the 5 global removals) go with them; 50 current placements are dropped; 9 topic nodes end up with no resource. **[Certain]** (dry run).

| Group | Count | Source | Notes |
|---|---|---|---|
| Verdict removals (non-StatQuest) | 12 | `topic-project-resources.txt` REMOVE lines :16, :17, :18, :21, :22, :26, :27, :31, :48, :58, :88, :96 | anthropic-academy-mcp-advanced, book-ddia, dlai-evaluating-ai-agents, hf-context-course, hf-smol-course, microsoft-rai-transparency-report-2026, ms-learn-rai-principles, py4e, mess-with-dns, 3b1b-medical-test-paradox, oai-agents-guide, anthropic-academy-agent-skills. The 21 `sq-*` REMOVE lines (:55-57) are overridden by owner decision 5 (`README.md:43`) and stay. |
| Global removals | 5 | `seq-PM.txt:163` (ab-test-simulator-cuth), `seq-PM.txt:169` (aced-product-sense-interview, aced-ai-pm-interview-questions, prepfully-meta-product-sense-with-ai, learnui-portfolio-case-study); `seq-EV.txt:117` repeats ab-test-simulator-cuth | 12 + 5 = 17 = the RETIRED class in `spec-target-partition.json`. |
| Dropped placements by owner decision 4 | 2 | `README.md:42`: book-ddia AI-09 DEEPEN (`seq-AI-applied.txt:10`), microsoft-rai-transparency-report-2026 GV-01 REFERENCE (`seq-GV.txt:9`) | Both lines are still in the spec files; the build drops them (final placements 545, not 547). Neither was in a current Learn list. |
| Placements dropped, covered by a REMOVED line | 43 | 34 REMOVED lines expand to 48 (competency, resource) pairs | 43 are current placements that disappear. |
| Placements dropped with no REMOVED line | 7 | spec comments only | See below. |
| REMOVED pairs re-placed by the visual addendum | 3 | see below | The addendum wins. |
| REMOVED pairs that were never Learn placements | 2 | `seq-SF.txt:62-63` (SF-03 google-saif, owasp-llm-top10-2026) | They are SF-03 topic links, not placements; see below. |

43 + 7 = 50 dropped placements; 569 - 50 + 23 added = 542 distinct pairs, and 545 placements because SF-01 repeats seeing-theory three times and 3b1b-probability-lessons twice. **[Certain]**

**The 7 placements dropped with no REMOVED line** (decision: confirm they are intentional). Four carry a spec note asking exactly that; the three others have none.

| Placement dropped | Note in the spec | Still used elsewhere |
|---|---|---|
| AI-08 sql-murder-mystery | "isn't listed by ChatGPT for AI-08. Check at build time whether this is an intentional removal." (`seq-AI-technical.txt:49`) | 3 AI-08 topic links; supplementary |
| AI-12 3b1b-neural-networks | "isn't listed for AI-12; it stays in AI-14 and AI-16." (`seq-AI-technical.txt:63`) | AI-14 START; topics |
| AI-16 3b1b-neural-networks | "isn't listed for AI-16 ... Check at build time." (`seq-AI-technical.txt:92`), which contradicts :63 | AI-14 START; AI-16 topics |
| AI-26 mcp-explained | "Check at build time whether this is an intentional removal." (`seq-AI-applied.txt:91`) | 3 AI-26 topic links; supplementary |
| AI-31 dlai-claude-code | "Check at build time whether it was meant to be removed." (`seq-AI-technical.txt:113`) | 1 topic link; supplementary |
| SF-04 langfuse-prompts | none | 3 topic links; supplementary |
| GV-05 aiid-discover | none (the REMOVED line names GV-01, `seq-GV.txt` "GV-01 | aiid-discover, ai-incident-database") | GV-14 PRACTISE |

**Recommendation: treat all 7 as intentional.** Reason: the sequences are declared final and the validator counts them (547); each resource stays reachable (topic link or another placement), so nothing becomes orphaned (UNREFERENCED stays 0). Risk: a note such as `seq-AI-technical.txt:92` suggests AI-16 might want the 3b1b transformer chapters as a visual; AI-16 has a visual anyway (checked: no competency lacks a visual or a recorded not-applicable decision). **[Likely]**

**The 3 conflicts between a REMOVED line and the visual addendum.**

| Pair | REMOVED line | Addendum line | Proposed |
|---|---|---|---|
| AI-04 python-tutor | `seq-AI-technical.txt:116` "Duplicate visual practice retained in AI-01." | `seq-visuals-addendum.txt:10` new DEEPEN, "distinct purpose from AI-01" | Keep (addendum), which states it applies "on top of the seq-*.txt files" (:1) |
| AI-25 aiatlas-llm-basics | `seq-AI-applied.txt:135` (grouped line, with "but see the AI-24 note") | `seq-visuals-addendum.txt:13` new DEEPEN, section-scoped | Keep (addendum) |
| EV-08 arena-ai | `seq-EV.txt:117` "Kept only in EV-05." | `seq-visuals-addendum.txt:14` new DEEPEN | Keep (addendum) |

**Recommendation: addendum wins in all three.** It is the later document (chat 17 against chat 16, `seq-visuals-addendum.txt:1`) and it resolves the aiatlas conflict the applied file left pending (`seq-AI-applied.txt:5`, `:73`). **[Likely]**

**SF-03's two REMOVED lines** (google-saif, owasp-llm-top10-2026, `seq-SF.txt:62-63`, worded "Move ... to GV-09") are not Learn placements today; they are SF-03 topic links, and both resources are placed in GV-09 by the spec. The seq files do not govern topic links, and the verdict file keeps both (not in its REMOVE lines). **Recommendation: leave the SF-03 topic links; Batch 2 touches topic links only for the 17 retired resources.** Both resources are also placed in GV-09 (and others), so teaching them there is unaffected. **[Likely]**

**Topics left with no resource (9).** After removing the 25 links, these topic nodes have an empty `res` list: AI-06/Python HTTP clients, AI-09/Data models and storage, AI-19/Context files (taught in AI-31), AI-25/Tracing across agents, AI-26/Roots (deprecated 2026-07-28), AI-30/Synthetic data, AI-31/Skills and extensions, GV-07/Governance metrics, PM-22/Portfolio case study. Eight other topics were already empty before (the check has no rule against it). The verdict file asks for one content fix: "topic AI-26 / Roots (deprecated 2026-07-28) is outdated. Rename or remove it" (`topic-project-resources.txt:14`). **Recommendation: leave all 9 empty in Batch 2 (no data invented), and list them in the proposal as the content follow-up; rename or remove AI-26/Roots in the same follow-up.**

**Learner ticks.** Batch 1 keeps a tick wherever its resource is: live if the id is in the catalogue, archived (`archived.resources`) if not. A learner who ticked any of the 17 retired resources has that tick moved to `archived.resources`, not deleted; it comes back if the resource returns. At most 17 ticks per learner move. Ticks on the other resources stay as they are. **[Certain]** (Batch 1 `store.js:49`, `:102-110`.)

---

## e. The 10 NEW resources

**What a catalogue resource needs.** Every one of the 544 existing resources has `id, title, provider, url, type, cost, why, status, source, verified`. Optional: `note` (371), `gaps` (291), `visual` (106), `duration` (44), `full`, `extras`, `pro`, `price`, `prereqs`. The build check requires only an `https` URL, no Coursera, and that the resource is used (`scripts/roadmap-check.mjs`); `cost` is `free` or `paid`, `status` is `current`, `dated` or `draft`, `verified` is `2026-12-09` or `2026-12-10` today, and `source` equals `url` on 505 of 544. **[Certain]**

| Resource | Placement | Spec line | Supplied | Missing or doubtful |
|---|---|---|---|---|
| govuk-ai-ready-data-guidance | SF-02 PRACTISE, visual | `seq-SF.txt:69` | title, provider "UK Government (GOV.UK)", url, type doc, cost free, note | `why`, `verified`; "(still to verify in the browser)" at :68 |
| svpg-product-management-introduction | PM-01 START | `seq-PM.txt:172` | title, provider SVPG, url, type article, cost free | `why`, `verified`; "(still to verify)" at :171 |
| vector-principles-in-action | PM-12 PRACTISE | `seq-PM.txt:173` | title, provider, url (a PDF), type "PDF" | **cost is blank** (`PDF | `); `why`, `verified` |
| graphrag-visualization-guide | AI-23 PRACTISE, visual | `seq-AI-applied.txt:138` | title, provider Microsoft, url, type "interactive guide", cost free | type mapping; `why`; verified live 13 Dec 2026 per :137 |
| temporal-docs | AI-29 DEEPEN | `seq-AI-applied.txt:139` | title, provider, url, type "documentation", cost free | type mapping; `why`; verified live 13 Dec 2026 per :137 |
| mlflow-agent-tracing | EV-10 PRACTISE, visual | `seq-EV.txt:122` | title, provider MLflow, url, type doc, cost free, note "updated 26 Nov 2026" | `why`; "(both already verified live)" at :120, no date |
| owasp-genai-red-teaming-manual-v1 | EV-11 START | `seq-EV.txt:121` | title, provider, url, type doc, cost free, note "dated 20 Oct 2026" | `why`; verified, no date |
| uk-public-sector-ai-governance-operating-model | GV-07 START, visual | `seq-GV.txt:118` | title, provider "UK Government CDDO", url, type interactive, cost free | `why`; verified, no date. `seq-GV.txt:5`: a public-sector EXAMPLE to adapt, not a universal standard |
| nist-privacy-framework-11 | GV-10 START | `seq-GV.txt:119` | title, provider NIST, url, type standard, cost free, note "final, 8 Dec 2026" | `why`; verified, no date |
| mitre-atlas | GV-09 PRACTISE | `seq-GV.txt:120` | title, provider MITRE, url, type "knowledge base", cost free, note "v2026.11 (27 Nov 2026)" | type mapping; `why`; verified, no date |

Fields no NEW resource has anywhere in the spec: `why` (all 10), `status`, `source`, a trusted `verified` date, `duration`, `gaps`. **[Certain]**

**Decisions.**
1. **Type mapping** (the catalogue vocabulary has no "PDF", "documentation", "interactive guide" or "knowledge base"; its types are video, article, standard, tool, book, doc, course, law, lecture-series, specialization, interactive, paper, explorable, game, pattern-library, simulation): PDF to `doc`, documentation to `doc`, interactive guide to `interactive`, knowledge base to `tool`. The `tool` choice follows mit-ai-risk-repository (a browsable risk database, type `tool`). **[Guessing]**; the dry run uses these.
2. **vector-principles-in-action cost.** Blank in the spec. Do not assume free: check the live page, then set it. Until checked, the resource has no `cost`, and a Learn placement on a resource with unknown cost is a risk for the "free core" rule (it is PRACTISE, not START, so the core-free rule is not at stake).
3. **`verified` and `status`.** Do not copy the spec's "verified live" claims into a date. README.md:26 says "all URLs verified live by me" without a day; the AI-applied file gives 13 Dec 2026 for two; the PM and SF files say "still to verify". **Recommendation: the build leaves `verified: null` in the dry run and a separate pass (Claude, in the browser) fetches each of the 10 live pages, then writes `verified` as that day and sets `status: current` only if the page loads.** That also supplies `why` drafts from the page, each marked for review. Never a URL, duration, author or date from memory.
4. **`why` text.** Required by the app (shown in every resource row). Draft one sentence per resource from the placement PURPOSE already in the spec (for example SF-02: "Map technical, quality, governance and compliance requirements across an AI dataset's lifecycle") after the live check; the reviewer approves the 10 lines in the Batch 2 PR review. **[Likely]**
5. **`source`**: set equal to `url`, as 505 of 544 records do. **[Likely]**
6. **Resource `visual` flag**: set `true` where the placement is marked visual (govuk, graphrag, mlflow, uk-public-sector). The Learn-placement flag is separate and comes from the spec. **[Likely]**

---

## f. Spec corrections: what the spec states against what the data shows

| # | Spec statement | What the data or another spec line shows | Proposed correction |
|---|---|---|---|
| F1 | 547 placements (`README.md:24`) | Decision 4 drops two of them (`README.md:42`), but their lines are still in `seq-AI-applied.txt:10` and `seq-GV.txt:9`. After the build `validate-spec.mjs` reports 2 "unknown resource id" problems | Final placements are 545. Annotate the two lines as dropped (comment), and note the 2 expected validator problems until then |
| F2 | "43 downgraded" (`README.md:18`) | 40 real downgrades plus 3 DEC-022 anomalies (AI-02>AI-06, AI-20>AI-25 on non-links, EV-13>AI-28 already recommended). Baseline `D-DOWNGRADE-COUNT` | Change the README to "40 downgraded (3 more DOWNGRADE lines name pairs that are not hard)" |
| F3 | "81 KEEP (25 visual), 26 REMOVE" (`topic-project-resources.txt:3`) | The file holds 75 KEEP and 33 REMOVE by every method (baseline D-VERDICT-SPLIT, `unresolved`). With decision 5 the effective split is 96 KEEP and 12 REMOVE over 108 ids (the header counts 107) | Keep D-VERDICT-SPLIT `unresolved` (the header cannot be reproduced) and add a note that decision 5 supersedes the REMOVE count |
| F4 | SF-01 "needs AI-10", "Foundations (needs AI-10)" (`map-final.md:18`, `:27`) | Owner decision 2 re-points it to AI-01 (`README.md:40`) | Edit both lines to AI-01 |
| F5 | START RESOLUTION lines carry the new START's SECTION and a sentence in the PURPOSE column | For the 7 reverted lines (`seq-PM.txt:178-179`, `:181`, `:183-185`, `:187`) the sentence is a reason ("The exercise requires ...", 9 to 17 words), not a learner purpose; resolution SECTION text differs slightly from the slot's (for example "vs" against "versus"). The displaced resource's own line was written for the other position (PM-08 "Consult when ..." now sits on a START) | See "Open point on the START RESOLUTION" below |
| F6 | PURPOSE is "10 to 20 words" (`README.md:15`) | 67 of 545 final purposes have 6 to 9 words; none exceeds 20. Batch 1's V-LEARN rejects them | Lower the validator minimum to 6 (the shortest in the spec), and record it in the baseline. Padding 67 purposes would invent text. Alternative: the reviewer rewrites them (not recommended) |
| F7 | "Order = slot in the current list; a new placement takes the next free slot within its position band" (`seq-visuals-addendum.txt:3`) | Addendum order numbers do not match final slots (for example PM-16 REFERENCE order 7 on a six-line competency; AI-25 order 6 on five) | The build renumbers `order` 1..n per competency after band sorting; the spec's order numbers are advisory |
| F8 | SF-01 order (`seq-SF.txt:4`), AI-24 aiatlas line (`seq-EV.txt:110-111`) are out of band order | Two competencies fail strict band order as written (SF-01, AI-24) | Band sort, stable on file order; already what `validate-spec.mjs` does (`:38`) |
| F9 | "3b1b-neural-networks ... stays in AI-14 and AI-16" (`seq-AI-technical.txt:63`) | Not listed for AI-16 (`seq-AI-technical.txt:92`; none of the AI-16 lines) | Treat :92 as correct (only AI-14 holds it) |
| F10 | AI-19: "skip the API-access section completed in AI-17"; AI-20: "skip API access if completed in AI-19" (`seq-AI-applied.txt:27`, `:36`) | AI-17 holds the API-access section (`seq-AI-technical.txt:95`); AI-20's cross-reference names AI-19 | Section keys make this precise: AI-20 `tool-use-and-features` (the API-access part is AI-17's `accessing-the-api`). Fix the AI-20 wording to "AI-17" when the scope text is edited |
| F11 | NEW blocks "(still to verify in the browser)" (`seq-SF.txt:68`, `seq-PM.txt:171`) | `README.md:26`: "all URLs verified live by me" | Unreconciled; the Batch 2 live check settles it (section e) |
| F12 | `prereqs-A-SF-PM.txt:98`: each DOWNGRADE needs a REC benefit line | None of the 40 has one | Section b |
| F13 | `scripts/lib/spec-parse.mjs:32` matches REMOVED lines that begin `XX-NN | ` | 4 of the 34 REMOVED lines name several competencies ("EV-03, EV-04, ..."), so Batch 1's parser skips them (30 parsed). No current effect (global removals are single-competency lines) | The Batch 2 parser accepts grouped competency lists; test it |
| F14 | The final HARD graph (spec) and the gateway guard (`scripts/roadmap-sequence.mjs`) | After the downgrades, AI-10 uses "pandas" with no AI-01 in its strict chain, and EV-13 uses "Langfuse" with no SF-07 in its strict chain; `roadmap-check` fails (dry run). The spec reason for AI-02>AI-10 says "basic Python is sufficient" (`prereqs-B-AI.txt:50`), which implies Python is still required | Decision (2 cases): add a record-justified `ALLOWED` entry in `roadmap-sequence.mjs` for each (recommended, no spec link invented), or add HARD records AI-01>AI-10 and SF-07>EV-13 to the spec (changes the final graph, not recommended without the reviewer) |
| F15 | `docs/roadmap-plan/spec/VALIDATION*.txt`, both validators | `validate-spec.mjs` reads only competency and resource ids from the data, never the Learn lists: it cannot confirm the spec was applied. Both validators rewrite files in the spec folder when run | A new exact-equality check (proposal, section 4) is the real "applied in full" test; the two validators stay as cross-checks, run against a copy of the spec folder |
| F16 | `seq-AI-applied.txt:6`: litellm-fallbacks has a section URL | The section contract has no URL field | Section c, open case 3 |
| F17 | `spec-baseline.json` D-KEEP-PLACED, D-CROSS-LAYER (`awaiting-owner`) | After Batch 2 the 6 links are accepted | D-CROSS-LAYER becomes `explained`; D-DOWNGRADE-COUNT and others are recomputed from the pre-Batch-2 snapshot (proposal, section 3) |
| F18 | `seq-GV.txt:23`: "That NIST draft is STILL UNVERIFIED" | `seq-visuals-addendum.txt:34-37` (14 Dec 2026): verified on nist.gov | The addendum supersedes; ignore :23 |

**Open point on the START RESOLUTION (F5).** The 12 lines: 5 keep the main-file change (PM-01, 09, 12, 19, 22) and 7 revert (`README.md:16`: "7 reverted, 5 kept"). For a revert, "the displaced resource takes the new START's former slot and position" (`seq-PM.txt:176`): a swap of the two placements. The swap is unambiguous; the text on each swapped placement is not. Options: (a) text travels with the resource (each resource keeps the SCOPE and PURPOSE of its own line; the new START takes the resolution line's SECTION); (b) text stays with the slot; (c) the reviewer writes 14 new purposes. **Recommendation (a) for the dry run and the first build, then (c) for the 14 affected purposes as a content follow-up** (the 7 new STARTs and 7 displaced resources, listed in `report.json` of the dry run). Risk of (a): a START whose purpose begins "Consult when..." (PM-08 anthropic-success-criteria, PM-10 intercom-rice, PM-17 anthropic-academy-intro-evals, PM-20 litellm-fallbacks). It is accurate for the resource but reads like reference material. Nothing in Batch 2 displays purposes (Batch 7), so this is not blocking. **[Likely]**

**Addendum merge rule.** Of the 13 addendum lines, 6 add the visual flag to an existing placement (PM-06, AI-09, AI-11, GV-01, GV-03, GV-12) and 7 add placements (PM-16, AI-04, AI-25, EV-08, EV-09, GV-08, GV-15). The validator only sets the visual flag (`validate-spec.mjs:30-35`). Two of the six say "section updated" (GV-01, GV-03; `seq-GV.txt:24` also says "Point the START section to Figure 5 at build time"). **Recommendation: for the two "section updated" lines replace SCOPE and PURPOSE with the addendum's; for the other four keep the placement's text and append "; visual: <addendum SECTION>" to its scope** so the learner can find the diagram. **[Guessing]**

**NIST SI RMF 2.0 draft notes.** The addendum asks for a note on "Every NIST AI RMF and Playbook placement (SF-04, GV-01, GV-03, GV-05, GV-07, GV-08, EV-16)": "Draft successor (SI RMF 2.0) out for comment; this roadmap uses the final 1.0 until 2.0 is final." Re-verify after Feb 2027 (`seq-visuals-addendum.txt:37`). In those seven competencies the placements of `nist-ai-rmf` and `nist-ai-rmf-playbook` number 9 (SF-04, GV-01, GV-03 x2, GV-05, GV-07, GV-08 x2, EV-16). `nist-ai-600-1` is not an "AI RMF or Playbook" placement and gets no note (**[Guessing]**; the reviewer may widen it). The three catalogue records already carry resource-level SI RMF 2.0 text in `note`. The placement-level note needs one new optional learn-entry field, `note`.

---

## g. Ladder (LD-01 to LD-03) and project relationships

**Ladder: Batch 2 does nothing, and says so.** The spec covers 86 competencies; the app holds 89 because `ladder.json` adds LD-01 to LD-03 (baseline D-COMPETENCY-COUNT, `explained`). No spec file has an LD sequence, record or layer. Their 11 relationships are typed `ladder-legacy` with `target: null` (7 hard, 4 recommended), their 15 Learn entries keep the old `tier` shape, and none of the 17 retired resources appears in `ladder.json`, `practice.json` or `overrides.json` (grep: 0 hits). The dry run adds no ladder error. `overrides.json` holds only `meta`, so no override touches a changed field. **[Certain]** One consequence: LD competencies keep `tier` and `use` only, so the app must keep reading `tier` (proposal, section 2, compatibility fields). **No decision needed.**

**Projects: one forced decision.** The EV-13 phase move 4 to 5 (`map-final.md:41`) breaks the project P4 under the existing build rule "P4: claims to demonstrate EV-13, which comes later" (P4 is phase 4 and lists EV-13 in `competencies` and `prereqs`; dry run). P4 is the only break; P2, P3, P5 and the SF-03 and PM-13 moves are clean. The spec says nothing about projects (searched `map-final.md`, `tabs-final.md`, `sequence.md`, `phases-layers-milestones.md`: no P4 line).

| Option | Effect | Cost |
|---|---|---|
| 1. Move P4 to phase 5 | Dry run: that error disappears, phase hours reconcile on their own (phase 4 hours 498 to 402, phase 5 221 to 287; total unchanged at 2,222) | Edits `curriculum.json` project data, which Batch 1 left alone; the project order in Batch 5 changes meaning |
| 2. Remove EV-13 from P4's `competencies` and `prereqs`, and P4 from EV-13's `projects` | Keeps P4 in phase 4 | Weakens what P4 proves |
| 3. Reverse the EV-13 move | Not allowed (decided earlier) | n/a |

**Recommendation: option 1.** The project is the integration of the evaluation chain EV-01 to EV-13 (`P4 competencies`), and its prerequisites include EV-13 (hard), so it cannot precede EV-13; phase 5 is where EV-13 now lives. It is the smaller, reversible edit. **[Likely]**; this is a design judgement for the reviewer.

---

## h. Layer and rank

**Source.** Both come from the Map-final phase table (`map-final.md:26-31`): each row lists, per phase, the competencies in teaching order, grouped by labels ("Foundations:", "Product ∥ Technical:", "Foundations (needs AI-06):", "Technical:", "Applied:", "Evaluation:", "Evaluation ∥ Governance:", "Product (needs EV-03):", "Product:"). Layer 1 = Foundations, 2 = Product or Technical, 3 = Applied, 4 = Evaluation or Governance (the four stages in `phases-layers-milestones.md` and `evidence.json` layers). Rank = the position in the phase's list, counted across the whole row (1..n per phase). Batch 1's `readSpec` already derives the layer this way (`spec-parse.mjs`, layerOf), and `validate-prereqs.mjs` hard-codes the same order; I confirmed the two are identical. **[Certain]**

**Coverage.** 86 of 86 competencies have a layer and a rank; none is listed twice or missing; the phase in the Map-final row equals the phase in the data after the three moves for all 86. Layer counts: 6, 36, 14, 30. Max rank per phase: 13, 22, 21, 14, 11, 5. SF-07 is under "Applied" in phase 2 (`map-final.md:27`), so its layer is 3 and nothing else about it changes. Ranks are unique within a phase. **[Certain]**

**Ambiguities (3).**
1. The rank is one total order per phase that interleaves layers (for example phase 1 puts SF-03, layer 1, at rank 10, after layer-2 items), while the stated rule is "hard prerequisites, then layer, then phase, then reviewed rank" and "Real parallels stay parallel" (`map-final.md:6-10`). A total rank does not record which items are parallel. The `parallelGroup` already exists on the layer records in `evidence.json`. Batch 2 stores the rank as listed; the sequence engine (Batch 3) decides how rank and layer combine. No decision needed now.
2. The rule says ranks come "with written ranks and reasons" (`map-final.md:9`); reasons exist for four orderings only (`map-final.md:34-37`). Not a blocker; the evidence UI (Batch 6) must show "teaching choice, no written reason" for the rest, consistent with `map-final.md:39` "These ranks are teaching choices, not hidden prerequisites".
3. Stale labels: "Foundations (needs AI-10)" (`map-final.md:27`) still says AI-10 (see F4). The label text is not data; layer and rank are unaffected.

**What goes in `curriculum.json`.** `layer` (integer 1 to 4) and `rank` (positive integer) on each of the 86 spec competencies, placed after `phase` (the optional fields Batch 1 already validates, `model.js` optionalFieldErrors). The three ladder competencies get neither (no spec). `visualDecision` (a DEC id) is set on the 10 competencies the addendum marks "visual not applicable" (`seq-visuals-addendum.txt:23-32`) and on no other.


## Appendix: competencies whose START changes (31)

The Learn step in the app counts the old `core` tier. Where the START resource differs, a learner who had ticked the old core resource no longer gets the Learn step from it (see proposal, section 5).

| Competency | Core today | START in the spec |
|---|---|---|
| SF-02 | paper-datasheets | google-data-cards-playbook |
| SF-07 | langfuse-get-started | opentelemetry-docs |
| PM-01 | dlai-ai-for-everyone | svpg-product-management-introduction |
| PM-07 | dlai-generative-ai-for-everyone | google-ml-problem-framing |
| PM-08 | google-pair-guidebook | anthropic-success-criteria |
| PM-10 | shape-up | intercom-rice |
| PM-16 | enterpriseready | csa-ai-caiq |
| PM-17 | anthropic-model-deprecations | anthropic-academy-intro-evals |
| PM-18 | amazon-2017-shareholder-letter | working-backwards-prfaq |
| PM-20 | a16z-enterprise-ai-2026 | litellm-fallbacks |
| AI-03 | missing-semester | pro-git |
| AI-11 | google-mlcc | madewithml |
| AI-18 | ant-choose-model | dlai-generative-ai-with-llms |
| AI-19 | anthropic-academy-claude-api | oai-prompt-engineering |
| AI-20 | anthropic-academy-claude-api | dlai-pydantic-for-llm-workflows |
| AI-21 | dlai-rag | sbert |
| AI-25 | dlai-agentic-ai | langchain-academy-intro-langgraph |
| AI-27 | azure-mt | huyen-genai-platform |
| AI-28 | sre-workbook-canary | docker-get-started |
| AI-30 | claude-vision | dlai-open-source-models-hugging-face |
| AI-31 | anthropic-academy-claude-code-in-action | dlai-spec-driven-development |
| EV-02 | anthropic-stat-evals | paper-error-bars-evals |
| EV-03 | hamel-evals-faq | openai-evaluation-best-practices |
| EV-11 | owasp-genai-red-teaming-guide | owasp-genai-red-teaming-manual-v1 |
| EV-13 | promptfoo-docs | inspect-docs |
| EV-17 | paper-metr-dev-productivity | paper-brynjolfsson-genai-at-work |
| GV-07 | nist-ai-rmf-playbook | uk-public-sector-ai-governance-operating-model |
| GV-08 | csa-ai-controls-matrix | owasp-ai-testing-guide |
| GV-10 | edpb-spe-llm-privacy | nist-privacy-framework-11 |
| GV-15 | owasp-agentic-top10-2026 | imda-agentic-framework |
| SF-08 | karpathy-deep-dive-llms | dlai-generative-ai-for-everyone |
