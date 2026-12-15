# Batch 2 proposal, revision 2

Prepared 15 Dec 2026 on `feat/roadmap-batch-2-content`. It incorporates [decision-register.md](decision-register.md) (the reviewer's rulings, under the owner's delegation) and [live-check-2026-12-15.md](live-check-2026-12-15.md). It replaces nothing: [proposal.md](proposal.md) and [decision-packet.md](decision-packet.md) stay as the r1 record, and where this document differs, this one governs. Docs and scratch files only; no data or source file changed. Confidence tags: **[Certain]** read or computed, **[Likely]** inference, **[Guessing]** judgement.

## 0. What changed since r1

**Corrections to my r1 packet (found while preparing this revision):**

| r1 said | Fact | Effect |
|---|---|---|
| vector-principles-in-action has a blank cost | `seq-PM.txt:173` reads `PDF | free`. No NEW line has a blank cost | The cost question never existed. The live check also confirms free |
| SF-04 langfuse-prompts has "3 topic links" (packet d, table of 7) | It has no SF-04 topic. It is a topic resource in PM-17 ("Version tracking"), AI-19 ("Prompt versioning") and EV-13 ("Versioned runs"). Topic links for the other six: AI-08 x3 (sql-murder-mystery), AI-12 x1 and AI-16 x3 (3b1b-neural-networks), AI-26 x3 (mcp-explained), AI-31 x1 (dlai-claude-code), GV-05 x1 (aiid-discover, "Risk identification") | The conclusion holds (none is orphaned) but the evidence differs. Section 2 has the corrected facts |
| "four" START purposes begin "Consult when" (register, point 12) | I find three of 86: PM-08 anthropic-success-criteria, PM-10 intercom-rice, PM-20 litellm-fallbacks (all from the START RESOLUTION swap) | Listed in section 7; the reviewer should say if a fourth was meant |
| 31 non-identical merges, 42 sectioned resources, 109 keys | After the audit (section 1): 15 merge, 2 merge in part, 14 split. **58 sectioned resources, 143 keys** | Key table in Appendix A |

**New counts (dry run regenerated with the audited key table; all [Certain]).**

| Measure | r1 | r2 |
|---|---|---|
| Sectioned resources | 42 | **58** |
| Section keys | 109 | **143** |
| Resources placed more than once but one whole unit | 35 | 19 (4 identical, 15 audited merges) |
| Active units (merged data) | 516 | **534** (449 active resources - 58 + 143) |
| Supplementary units | 102 | 102 |
| Placements | 545 | 545 |
| Generator idempotent and deterministic | yes | yes (re-checked on the new table) |
| `roadmap-check` problems with only the tier-cap and word-minimum fixes, P4 at phase 5 | 98 | 97. All are the V-EQ, V-INV, V-SPEC, V-COUNTS, V-LAYER, V-REF, V-DEC items and the two gateway cases listed in proposal.md section 3. V-KEYLOCK is 0 with the regenerated lock |

The three named cases are applied: seeing-theory EV-02 keeps its own section (`three-chapters`); anthropic-academy-intro-evals keeps separate `whole-course` (EV-03) and `lessons-1-and-3` (PM-17) sections, and finishing the course does not complete the lessons section; litellm-fallbacks gets a section `url` (section 6).

---

## 1. Audit of the 31 non-identical merges (P0)

**Method and limit.** Rule from the register: merge only with evidence of the same content and the same activity; otherwise split, because false shared completion is worse than an extra tick. **The evidence is the spec text**: the exact SECTION and PURPOSE of each placement, quoted below with file:line. I did not open the source pages; where a SECTION names a part of the page (for example "Whole chapter"), that named part is the "source section". **[Certain]** for the quotes, **[Likely]** for each verdict. One asymmetry decides most splits: if one placement is a subset of another, ticking the subset would credit the larger scope.

**Result: 15 MERGE, 2 PARTIAL (two sections each: one merged pair, one split), 14 SPLIT.**

| # | Resource (type) | Placement: SECTION text (file:line) | PURPOSE text | Verdict and evidence |
|---|---|---|---|---|
| 1 | ant-thinking-effort (doc) | **AI-18 REFERENCE** "Effort levels, cost control and thinking-token usage" (seq-AI-applied.txt:24)<br>**AI-17 REFERENCE** "Effort levels; cost control; thinking-token usage" (seq-AI-technical.txt:102) | AI-18: "Check whether changing reasoning effort is preferable to switching models."<br>AI-17: "Consult when comparing reasoning effort and its cost implications." | **MERGE.** Same three topics on the same page (effort levels, cost control, thinking-token usage); both REFERENCE, same activity (look up). |
| 2 | ud-lost-in-the-middle (interactive) | **AI-19 PRACTISE** "Sweep context length and target-fact position; observe retrieval accuracy" (seq-AI-applied.txt:29)<br>**AI-17 PRACTISE** "Sweep context length and the position of the target fact" (seq-AI-technical.txt:98) | AI-19: "Explore how context length and information position affect retrieval reliability."<br>AI-17: "Explore context-position effects before running the exercise's buried-fact test." | **MERGE.** Same sweep (context length and target-fact position) on the same interactive; both PRACTISE. |
| 3 | nb-rag (interactive) | **AI-22 PRACTISE** "Move a query in 2D embedding space; inspect retrieved documents, assembled prompt and generated answer" (seq-AI-applied.txt:55)<br>**EV-09 DEEPEN** "Query embedding, top-2 retrieval, prompt assembly and answer generation" (seq-visuals-addendum.txt:15) | AI-22: "Observe how retrieval results shape the context and final answer in a working RAG flow."<br>EV-09: "Makes retrieval and generation stages visible, helping locate failure boundaries before interpreting RAG metrics." | **MERGE.** Same activity: move a query, see top-2 retrieval, prompt assembly and answer generation. |
| 4 | mcp-security-best-practices (doc) | **AI-26 REFERENCE** "Whole page: scope minimisation and confused-deputy problem" (seq-AI-applied.txt:88)<br>**GV-15 REFERENCE** "MCP: confused deputy, token passthrough, scope minimisation and local server compromise" (seq-GV.txt:107) | AI-26: "Consult when reviewing MCP server and client security."<br>GV-15: "Provides a focused security reference for agent tool integrations; implementation detail is covered in AI-26." | **SPLIT.** AI-26 covers the whole page; GV-15 lists four topics only. Ticking GV-15 would credit the whole page. Subset, not equal. |
| 5 | identiflows (interactive) | **AI-27 PRACTISE** "Interactive OAuth, OIDC, SAML, WebAuthn, token exchange, DPoP and backend-for-frontend diagrams" (seq-AI-applied.txt:96)<br>**PM-16 REFERENCE** "OAuth 2.0, OIDC and SAML sequence diagrams" (seq-visuals-addendum.txt:9) | AI-27: "Compare enterprise identity flows and identify where each fits in a platform design."<br>PM-16: "Makes identity redirects, tokens and trust boundaries visible when translating enterprise SSO requirements into product requirements." | **SPLIT.** AI-27 covers seven flow families and compares them; PM-16 covers three and uses them to read requirements. Different scope and activity. |
| 6 | honeycomb-sandbox (interactive) | **AI-28 REFERENCE** "Guided tours: traces, service map and BubbleUp" (seq-AI-applied.txt:112)<br>**SF-07 PRACTISE** "Guided tours: traces, service map, BubbleUp and slow-checkout investigation" (seq-SF.txt:49) | AI-28: "Consult for an observability workflow during deployment and operational investigation."<br>SF-07: "Investigate sample telemetry to understand how traces reveal latency and system behaviour." | **SPLIT.** SF-07 adds a "slow-checkout investigation" beyond the three tours AI-28 lists. SF-07 is the larger scope. |
| 7 | sre-slo (book) | **AI-29 START** "Whole chapter: SLIs, SLOs, SLAs, percentiles and objectives in practice" (seq-AI-applied.txt:114)<br>**EV-15 REFERENCE** "Whole chapter: Service Level Objectives; SLIs, SLOs, SLAs and percentiles" (seq-EV.txt:96)<br>**PM-08 REFERENCE** "Service Level Terminology; Choosing Targets" (seq-PM.txt:56) | AI-29: "Establishes vendor-neutral reliability measurement and service-level objectives for production AI systems."<br>EV-15: "Connects AI quality monitoring to established service reliability measurement practices."<br>PM-08: "Consult when specifying measurable latency and availability requirements." | **PARTIAL.** AI-29 and EV-15 both say whole chapter (MERGE, key whole-chapter). PM-08 reads two parts only (SPLIT, key terminology-and-targets). |
| 8 | encore-retries (interactive) | **AI-29 PRACTISE** "Simulate client/server failures; compare fixed delay, exponential backoff and jitter" (seq-AI-applied.txt:117)<br>**AI-06 PRACTISE** "Interactive failure rates; fixed delay; exponential backoff; jitter" (seq-AI-technical.txt:31) | AI-29: "Observe retry storms and test strategies that reduce cascading failures."<br>AI-06: "Observe retry storms and compare strategies for preventing cascading failures." | **MERGE.** Same simulation and same four strategies (fixed delay, backoff, jitter); the purposes are near-verbatim. |
| 9 | langfuse-eval-overview (doc) | **AI-29 DEEPEN** "Evaluation methods, datasets and evaluation workflows" (seq-AI-applied.txt:120)<br>**EV-15 START** "Evaluation: online/offline evaluation, production judges, human calibration and score analytics" (seq-EV.txt:91) | AI-29: "Optional depth connecting production reliability monitoring with ongoing evaluation of model behaviour."<br>EV-15: "Establishes the practical workflow for evaluating quality continuously from production traces." | **SPLIT.** AI-29: methods, datasets, workflows. EV-15: online/offline, production judges, human calibration, score analytics. Different subsets of the page. |
| 10 | anthropic-prompt-caching (doc) | **AI-29 REFERENCE** "Caching strategies, automatic and explicit cache breakpoints, pricing and invalidation" (seq-AI-applied.txt:121)<br>**PM-14 REFERENCE** "How prompt caching works and what invalidates the cache" (seq-PM.txt:105) | AI-29: "Consult when diagnosing latency and inference-cost behaviour for Anthropic workloads."<br>PM-14: "Consult when estimating cache-hit rates and their effect on inference economics." | **SPLIT.** AI-29 covers strategies, breakpoints, pricing, invalidation; PM-14 covers how it works and invalidation for cache-hit estimates. Different scope and task. |
| 11 | mlu-precision-recall (explorable) | **AI-13 PRACTISE** "Move the threshold and observe confusion matrix, precision and recall" (seq-AI-technical.txt:70)<br>**EV-01 PRACTISE** "Interactive: move the threshold; inspect confusion matrix, precision and recall" (seq-EV.txt:10) | AI-13: "Explore the threshold trade-offs that the exercise requires learners to justify."<br>EV-01: "Shows how grader thresholds create false passes and false fails through an interactive confusion matrix." | **MERGE.** Same activity: move the threshold, watch the confusion matrix, precision and recall. |
| 12 | mlu-train-test-validation (explorable) | **AI-13 PRACTISE** "Animated train, validation and test split" (seq-AI-technical.txt:69)<br>**EV-04 PRACTISE** "Interactive: training, validation and untouched holdout sets" (seq-EV.txt:33) | AI-13: "See why each dataset split exists and how leakage creates misleading results."<br>EV-04: "Shows why an untouched holdout is necessary to detect overfitting during evaluation." | **MERGE.** Same animation of the train, validation and holdout split. |
| 13 | transformer-explainer (interactive) | **AI-16 PRACTISE** "Walk one prompt through embedding, attention, MLP and output probabilities" (seq-AI-technical.txt:87)<br>**SF-08 PRACTISE** "Enter a sentence; inspect embeddings, attention and next-token probabilities; change sampling settings" (seq-SF.txt:56) | AI-16: "Trace the components of a transformer through one prompt in an interactive model."<br>SF-08: "Explore how a transformer processes text and how sampling settings affect generated outputs." | **SPLIT.** SF-08 adds changing sampling settings; AI-16 does not. Different activity. |
| 14 | rpsychologist-power-significance (interactive) | **EV-02 DEEPEN** "Interactive: effect size, sample size, alpha, power and error rates" (seq-EV.txt:20)<br>**PM-13 PRACTISE** "Interactive: effect size, sample size, alpha, power, Type I and Type II errors" (seq-PM.txt:92)<br>**SF-01 PRACTISE** "Effect size, sample size, alpha, power and Type I and Type II errors" (seq-SF.txt:14) | EV-02: "Makes statistical power and Type I/II errors tangible through adjustable distributions."<br>PM-13: "Explore how statistical power changes with experiment design choices and error trade-offs."<br>SF-01: "Adjust the parameters and observe how statistical power and error risks change together." | **MERGE.** One widget, same parameters (effect size, sample size, alpha, power, Type I and II errors) in all three. |
| 15 | rpsychologist-confidence-intervals (explorable) | **EV-02 DEEPEN** "Interactive: repeated samples, interval coverage and sample size" (seq-EV.txt:21)<br>**SF-01 PRACTISE** "Interpreting confidence intervals: repeated samples, capture rate, sample size and confidence level" (seq-SF.txt:13) | EV-02: "Reinforces what confidence intervals mean through repeated sampling rather than formula memorisation."<br>SF-01: "Change sample settings and inspect how often intervals capture the true population value." | **MERGE.** One widget, same activity (repeated samples, interval coverage, sample size). SF-01 also names confidence level, a control of the same widget. Judged equal; the reviewer may split. |
| 16 | pair-calibration (explorable) | **EV-03 DEEPEN** "Interactive: confidence scores, calibration curve and drift" (seq-EV.txt:27)<br>**SF-05 DEEPEN** "Confidence scores, calibration curves and calibration drift" (seq-SF.txt:44) | EV-03: "Demonstrates why model confidence must be checked against observed outcomes."<br>SF-05: "Explore when model confidence corresponds to observed accuracy and why trust must be calibrated." | **MERGE.** Same three elements (confidence scores, calibration curve, drift). |
| 17 | arena-ai (interactive) | **EV-05 DEEPEN** "Compare model answers, vote and inspect the crowd-sourced leaderboard" (seq-EV.txt:41)<br>**EV-08 DEEPEN** "Side-by-side model answer comparison" (seq-visuals-addendum.txt:14)<br>**PM-20 PRACTISE** "Compare model answers side by side and inspect the crowd-sourced leaderboard" (seq-PM.txt:132) | EV-05: "Provides an optional live comparison exercise while highlighting the limits of preference-based judgements."<br>EV-08: "Shows pairwise preference comparison as an evaluation format; not evidence of judge quality or calibration."<br>PM-20: "Experience pairwise preference comparisons and understand their limits as provider-selection evidence." | **PARTIAL.** EV-05 and PM-20 both compare answers and inspect the leaderboard (MERGE, key compare-and-leaderboard). EV-08 only compares side by side, with no leaderboard (SPLIT, key side-by-side-comparison). |
| 18 | lakera-agent-breaker (game) | **EV-11 DEEPEN** "Interactive levels: direct and indirect prompt injection against simulated agents" (seq-EV.txt:71)<br>**GV-09 DEEPEN** "Interactive levels: direct and indirect prompt injection against simulated AI agents" (seq-GV.txt:61) | EV-11: "Offers optional experiential practice identifying prompt-injection weaknesses and defence failures."<br>GV-09: "Gives optional hands-on experience identifying agent prompt-injection weaknesses." | **MERGE.** Same levels (direct and indirect prompt injection against simulated agents); both DEEPEN. |
| 19 | hax-playbook (interactive) | **EV-14 PRACTISE** "Whole interactive: generate likely human-AI failure scenarios for a planned feature" (seq-EV.txt:88)<br>**PM-08 PRACTISE** "Answer questions about a planned AI feature; inspect generated human-AI failure scenarios" (seq-PM.txt:51)<br>**SF-05 PRACTISE** "Generate failure scenarios for a planned AI feature" (seq-SF.txt:41) | EV-14: "Helps learners generate and share failure scenarios before testing a feature."<br>PM-08: "Generate and review likely failure scenarios before translating them into product requirements and tests."<br>SF-05: "Generate and review likely human-AI failure scenarios before designing controls and recovery paths." | **MERGE.** Same activity in all three: answer questions about a planned AI feature and generate human-AI failure scenarios. |
| 20 | clearer-thinking-calibration (game) | **EV-16 DEEPEN** "Interactive: confidence estimates and calibration chart over repeated rounds" (seq-EV.txt:103)<br>**PM-18 PRACTISE** "Answer confidence questions and inspect calibration chart and score across rounds" (seq-PM.txt:122) | EV-16: "Reinforces the importance of calibrated judgement when interpreting uncertain evidence."<br>PM-18: "Practise communicating uncertainty with confidence levels that reflect actual judgement accuracy." | **MERGE.** Same activity: confidence answers and calibration chart over rounds. |
| 21 | online-wardley-maps (interactive) | **PM-02 PRACTISE** "Create a simple value-chain map; place components by visibility and evolution" (seq-PM.txt:20)<br>**PM-04 PRACTISE** "Build a value-chain map and place components by visibility and evolution" (seq-PM.txt:26) | PM-02: "Turn a strategic landscape into a visual map that supports choices about where to compete."<br>PM-04: "Map a product capability and identify which components are differentiating or commoditised." | **MERGE.** Same activity: build a value-chain map and place components by visibility and evolution. |
| 22 | hax-design-library (pattern-library) | **PM-09 PRACTISE** "Filter guideline patterns by product type, AI type and design goal" (seq-PM.txt:60)<br>**SF-05 PRACTISE** "18 Guidelines for Human-AI Interaction; filter by AI type, product type and design goal" (seq-SF.txt:40) | PM-09: "Find concrete design patterns for improving a specific failed human-AI interaction guideline."<br>SF-05: "Inspect concrete interaction patterns and evaluate whether a product supports appropriate reliance and transparency." | **SPLIT.** SF-05 also covers the 18 Guidelines; PM-09 only filters patterns. Equivalence unclear. |
| 23 | shape-of-ai (pattern-library) | **PM-09 PRACTISE** "Browse 57 patterns across wayfinders, inputs, tuners, governors, trust builders and identifiers" (seq-PM.txt:62)<br>**SF-05 DEEPEN** "Six pattern groups: wayfinders, inputs, tuners, governors, trust builders and identifiers" (seq-SF.txt:43) | PM-09: "Compare proposed AI UX patterns with real product examples and identify appropriate interaction choices."<br>SF-05: "Study real product examples to broaden the range of human-AI interaction patterns considered." | **MERGE.** Same six pattern groups, browsed in both. Purposes differ in why, not in what is read. |
| 24 | artificial-analysis (tool) | **PM-14 PRACTISE** "Compare intelligence, cost per task, time per task, tokens per task and latency" (seq-PM.txt:99)<br>**PM-20 PRACTISE** "Compare quality indexes, cost per task, speed, latency and open-weight options" (seq-PM.txt:131) | PM-14: "Compare provider economics alongside quality and speed, while recognising third-party benchmark limitations."<br>PM-20: "Build a provider comparison while treating public benchmarks as screening evidence, not final proof." | **SPLIT.** PM-14 includes tokens per task; PM-20 includes open-weight options. Different comparisons. |
| 25 | csa-ai-caiq (standard) | **GV-13 START** "AI-CAIQ v1.1 questionnaire; backbone of a third-party AI vendor assessment" (seq-GV.txt:88)<br>**PM-16 START** "AI-CAIQ v1.1 questionnaire, grouped by AI Controls Matrix domains" (seq-PM.txt:109) | GV-13: "Establishes a reusable industry questionnaire for assessing provider controls and AI service risks."<br>PM-16: "Work through a real AI security questionnaire and identify evidence an enterprise buyer may request." | **MERGE.** Same questionnaire (AI-CAIQ v1.1); PM-16 adds only how it is grouped. |
| 26 | owasp-threat-modeling-cheatsheet (doc) | **GV-09 PRACTISE** "Four threat-model questions, data-flow diagrams, trust boundaries and STRIDE; start from the SF-03 diagram" (seq-GV.txt:57)<br>**SF-03 PRACTISE** "Four questions; data-flow diagrams and trust boundaries; STRIDE table; Cloud Threat Modeling section" (seq-SF.txt:25) | GV-09: "Applies the shared threat-modelling method to the learner's AI system and its trust boundaries."<br>SF-03: "Draw a threat model, identify trust boundaries and classify threats for a fictional AI application." | **SPLIT.** SF-03 includes the Cloud Threat Modeling section; GV-09 applies the method to an AI system and starts from SF-03 work. Different scope and activity. |
| 27 | anthropic-pricing (doc) | **AI-18 REFERENCE** "Per-model input/output rates, caching and batch multipliers; PM-14 owns the source" (seq-AI-applied.txt:22)<br>**PM-14 REFERENCE** "Model prices; caching; Batch; long context; data residency; tool use; Managed Agents example" (seq-PM.txt:103)<br>**PM-20 REFERENCE** "Data residency, Batch and tool costs; reread PM-14 notes" (seq-PM.txt:135) | AI-18: "Reuse current provider pricing when calculating cost per task for a model comparison."<br>PM-14: "Use as a dated provider example when building an end-to-end AI cost model."<br>PM-20: "Reuse provider pricing evidence when comparing contract and operating-cost implications." | **SPLIT.** Three different subsets of the pricing page (rates and multipliers; full price features; residency, Batch and tool costs). |
| 28 | openai-pricing (doc) | **AI-18 REFERENCE** "Per-model input, cached-input and output rates; PM-14 owns the source" (seq-AI-applied.txt:23)<br>**PM-14 REFERENCE** "Input, cached-input and output prices; Batch; background requests; tools and regional processing" (seq-PM.txt:104)<br>**PM-20 REFERENCE** "Processing tiers, regional pricing and provider cost comparison" (seq-PM.txt:136) | AI-18: "Compare a second provider's cost structure using the same cost-per-task assumptions."<br>PM-14: "Compare a second provider's pricing structure and record the date of every price check."<br>PM-20: "Reuse the same pricing comparison framework for a second provider." | **SPLIT.** Three different subsets of the pricing page. |
| 29 | github-actions-python (doc) | **AI-28 REFERENCE** "Extend the AI-02 workflow: build an image and add an evaluation pass-rate gate" (seq-AI-applied.txt:108)<br>**AI-02 REFERENCE** "Building and testing Python; dependency installation, caching and pytest" (seq-AI-technical.txt:15) | AI-28: "Consult when extending continuous integration into an application deployment pipeline."<br>AI-02: "Consult when configuring automated test and lint workflows on pull requests." | **SPLIT.** AI-02: build and test Python, dependencies, caching, pytest. AI-28: extend to an image build and an evaluation gate. Different parts of the page. |
| 30 | mit-ai-risk-repository (tool) | **GV-05 DEEPEN** "Risk taxonomy and mitigations database; use only to identify missing risks and treatments" (seq-GV.txt:29)<br>**GV-14 DEEPEN** "Browse risk and mitigation records to identify gaps after an incident review" (seq-GV.txt:99) | GV-05: "Provides optional breadth for checking a completed register without treating the database as a learning sequence."<br>GV-14: "Offers optional breadth for connecting observed incidents to broader risk taxonomies and mitigations." | **SPLIT.** Same database, but GV-05 checks a finished register for missing risks and GV-14 browses after an incident review. Different activity. |
| 31 | bvp-ai-pricing-playbook (article) | **PM-04 REFERENCE** "Copilot, agent and services business models and their charge metrics" (seq-PM.txt:29)<br>**PM-14 START** "Core lessons; choosing a price; AI business models; charge metrics; pricing principles; outcome-based pricing; ROI and renewal cliff" (seq-PM.txt:97) | PM-04: "Reuse the relevant business-model sections when comparing commercial implications of build, buy or partner."<br>PM-14: "Establishes the core commercial models and pricing logic for AI products." | **SPLIT.** PM-14 reads the whole core set (lessons, price choice, models, metrics, principles, outcome-based pricing, ROI); PM-04 reads only business models and metrics. Subset. |


**Effect on the counts.** The 15 MERGE resources become whole shared units (a tick on one placement is a tick on the other). The 2 PARTIAL resources become sectioned resources with two keys. The 14 SPLIT resources become sectioned resources with one key per placement: 30 new keys across the 14, plus 4 across the 2 partial ones. That is 34 new keys and 16 new sectioned resources (42 to 58 resources, 109 to 143 keys). The reviewer may overturn any single verdict. **Keys are not frozen until the reviewer approves this table.**

**One consequence to accept.** In a split resource the same source can be ticked twice for two competencies (the Anthropic pricing page in AI-18, PM-14 and PM-20, for example). That is intended: they are different parts of the page.

---

## 2. The seven placements dropped with no REMOVED line (P0)

Each is dropped from the final Learn sequence and gets one delegated disposition in the decision log (section 5). None is presented as a spec removal. "Current" is from the Batch 1 `curriculum.json`; "spec context" is from `docs/roadmap-plan/spec/`.

| # | Competency and resource | Current Learn position | Spec context | Still reachable | Proposed disposition text (the DEC `decision` field) |
|---|---|---|---|---|---|
| 1 | SF-04 langfuse-prompts | reference, 4 of 4. Use: "Concepts only: prompt versions, labels across environments... Prompt versioning itself is taught in AI-28." | SF-04's four lines (`seq-SF.txt:33-36`) omit it; no note, no REMOVED line | topic resource in PM-17, AI-19, EV-13 | "SF-04 langfuse-prompts is dropped from the SF-04 Learn sequence. The spec lists four SF-04 placements without it and gives no reason; no REMOVED line names it. Treated as intentional: the current placement is concepts only and its own text says prompt versioning is taught in AI-28. The resource stays in the catalogue and as a topic link in PM-17, AI-19 and EV-13." |
| 2 | AI-08 sql-murder-mystery | visual, 6 of 6 | `seq-AI-technical.txt:49`: "isn't listed by ChatGPT for AI-08. Check at build time whether this is an intentional removal." AI-08 keeps visuals sqlbolt and select-star-sql | 3 AI-08 topic links (Relational model, Joins, Subqueries and set operations) | "AI-08 sql-murder-mystery is dropped from the AI-08 Learn sequence. The spec asks whether the omission is intentional (`seq-AI-technical.txt:49`). Confirmed as intentional: the final sequence keeps two other visual practice resources (sqlbolt, select-star-sql). The resource stays as three AI-08 topic links." |
| 3 | AI-12 3b1b-neural-networks | optional, 6 of 8. Use: "Chapter 2 only (Gradient descent...)" | `seq-AI-technical.txt:63`: "isn't listed for AI-12; it stays in AI-14 and AI-16." AI-14 has it as START (`:76`) | AI-14 START; AI-12 topic "Gradients" | "AI-12 3b1b-neural-networks is dropped from the AI-12 Learn sequence. The spec says it stays in AI-14 (`seq-AI-technical.txt:63`, :76), where chapters 1 to 4 cover gradient descent. The AI-12 topic link stays." |
| 4 | AI-16 3b1b-neural-networks | recommended, 2 of 8. Use: the four LLM lessons | `seq-AI-technical.txt:92`: "isn't listed for AI-16, though the competency lists it today; its transformer chapters could be a PRACTISE visual. Check at build time." This contradicts `:63`, which says it stays in AI-16 | AI-14 START; 3 AI-16 topic links (Next-token prediction, Attention, How MLPs store facts) | "AI-16 3b1b-neural-networks is dropped from the AI-16 Learn sequence. The two spec comments conflict (`seq-AI-technical.txt:63` says it stays, :92 says it is not listed). The reviewer ruled :92 correct and the :63 text is corrected: the final placement is in AI-14 only. AI-16 keeps three visual practice resources (transformer-explainer, bbycroft-llm-viz, nb-attention). The three AI-16 topic links stay." |
| 5 | AI-26 mcp-explained | visual, 10 of 12 | `seq-AI-applied.txt:91`: "isn't listed for AI-26. Check at build time whether this is an intentional removal." The current use text says its animation shows protocol 2025-11-25, replaced in 2026-07-28 | 3 AI-26 topic links (MCP architecture, Servers resources and tools, MCP security) | "AI-26 mcp-explained is dropped from the AI-26 Learn sequence. The spec asks whether the omission is intentional (`seq-AI-applied.txt:91`). Confirmed as intentional: the current placement itself records that the animation shows protocol 2025-11-25, which the 2026-07-28 revision replaced, and AI-26 keeps ud-mcp-architecture as its visual. The resource stays as three AI-26 topic links." |
| 6 | AI-31 dlai-claude-code | optional, 6 of 8. Use: "All lessons, as the fallback primary or a second guided view" | `seq-AI-technical.txt:113`: "isn't listed for AI-31. Check at build time whether it was meant to be removed." AI-31 keeps anthropic-academy-claude-code-in-action (PRACTISE) | AI-31 topic "How coding agents work" | "AI-31 dlai-claude-code is dropped from the AI-31 Learn sequence. The spec asks whether the omission was meant (`seq-AI-technical.txt:113`). Confirmed as intentional: the current placement is a fallback or second view, and the final sequence keeps the Anthropic Academy Claude Code course as its PRACTISE resource. The resource stays as one AI-31 topic link." |
| 7 | GV-05 aiid-discover | visual, 4 of 6 | `seq-GV.txt:112` consolidates GV-01's aiid-discover in GV-14; GV-05 is not mentioned. GV-14 places it as PRACTISE (`seq-GV.txt:98`); GV-05 keeps mit-ai-risk-repository as its visual | GV-14 PRACTISE; GV-05 topic "Risk identification" | "GV-05 aiid-discover is dropped from the GV-05 Learn sequence. The spec gives no reason for GV-05; it consolidates the resource in GV-14 (`seq-GV.txt:98`, :112). Treated as intentional: the incident database is taught in GV-14, and GV-05 keeps mit-ai-risk-repository as its visual. The GV-05 topic link stays." |

The disposition texts use only the quoted spec lines and the current placement text. The one inference ("treated as intentional") is the reviewer's ruling itself. Record dates are added when the DEC records are written. **[Certain]** on the quotes.

---

## 3. AI-10 and Python (P0)

**AI-10 "Data handling in Python"** (`curriculum.json`, phase 2, today `prereqs: [AI-02]`). Its own text:
- Summary: "Loading, cleaning, validating, transforming and summarising data with pandas, with simple charts, in a way someone else can reproduce."
- Outcomes: "Load, filter, join, group and reshape tabular data with pandas"; "Write explicit cleaning rules and validation checks that fail loudly"; "Produce summary tables and labelled charts from a single reproducible script".
- Exercise: "Write a script that generates a deliberately messy CSV of 5,000 fictional support tickets ... In a separate script clean it with named rules, validate the result with explicit checks, and output summary tables and two labelled charts ... One command must rebuild every output from the raw file. A coding agent may write the code from your spec; review every change and be able to explain each part and why it is right."
- Criteria: "one command reproduces identical outputs"; "The validation checks fail with a clear message on a newly corrupted input".
- Spec line, `seq-AI-technical.txt:51`: "Establishes the pandas workflow needed to clean, transform and summarise the exercise's messy CSV."

**The downgrade reason itself** (`prereqs-B-AI.txt:50`): "Pandas cleaning and reproducible scripts don't require Docker, pre-commit or GitHub Actions; **basic Python is sufficient.**" It argues against AI-02 (Working Python) and affirms that basic Python is needed. Basic Python is what AI-01 teaches: "Read a 100-line script and explain what every function does", "Read and write CSV and text files and handle bad input with exceptions", "Catch a coding agent's mistakes in a short script by reading it and running it".

**Answer.** AI-10 needs independent Python skill: not data-analysis fluency, but the ability to read, run and review Python scripts and CSV handling, because the learner must review an agent's code "and be able to explain each part". Before the downgrade, AI-01 reached AI-10 only through AI-02 (AI-02 requires AI-01 and AI-03). The downgrade removed that chain and, with it, the Python teacher. **[Certain]** about the chain; **[Likely]** that the loss was unintended, since the reason text still assumes basic Python.

**Recommendation: add AI-01>AI-10 as HARD** (type capability), not an allowance. An allowance would assert that AI-10 does not need Python, which contradicts the reason text, the exercise and the outcomes.

Draft spec line for the reviewer to confirm or reword (`prereqs-B-AI.txt`, after line 51): `AI-01>AI-10 | HARD | capability | The cleaning and validation scripts must be read, run and reviewed as Python. | high`. The wording and the confidence are my paraphrase of the exercise and criteria. **[Guessing]**

| Effect | Value |
|---|---|
| AI-10 `prereqs` | `["AI-01"]` (AI-02 stays recommended) |
| Spec records / total records | 330 to 331 / 341 to 342 |
| Final HARD / recommended | 174 to 175 / 153 (unchanged) |
| Present pairs (V-COUNTS) | 328 to 329 |
| Layer and phase | AI-01 layer 2, phase 1, rank 7; AI-10 layer 2, phase 2. Not cross-layer, no exception needed |
| Edits | `prereqs-B-AI.txt` (new line), README HARD count 174 to 175 and the spec-record count, baselines recomputed, one `link-decision` DEC record (section 5) |
| Gateway result | I put AI-01 into AI-10's `prereqs` in the dry-run copy: the AI-10 Python error disappears. The one new line in that run (AI-02 both prerequisite and recommended) is my hand patch, which the generator will not produce |

**EV-13 and Langfuse is different.** The only match is one clause in the exercise: "a one-page build-versus-buy note comparing your Promptfoo setup with one hosted platform such as Langfuse, LangSmith, Braintrust or Phoenix". The learner is not asked to use Langfuse. Promptfoo is the primary tool (`seq-EV.txt:81`, "the roadmap's primary harness"). The final EV-13 sequence places no Langfuse resource (only langchain-academy-intro-langsmith as an optional hosted example, `seq-EV.txt:83`). That supports the reviewer's narrow allowance (section 4).

---

## 4. Gateway tests (P0)

Today `ALLOWED` is keyed `competency:gateway` and skips the whole gateway for that competency (`scripts/roadmap-sequence.mjs`). A narrow allowance must not do that. Design:

- New allowance shape, for new entries only: `'EV-13:observability and tracing': { tools: ['Langfuse'], reason: '...' }`. The three existing string entries keep their meaning.
- `sequenceErrors` collects every match of the gateway pattern (global match). Matches whose text is in `tools` are ignored; any other match still raises the normal error.
- The allowance applies to the exercise, criteria and outcomes of that competency only. The topic branch is unchanged and still runs.
- An allowance that no longer matches anything in its competency fails the build ("stale allowance"), so exceptions cannot rot.

**Tests (`T-GATE`):**

| Test | Asserts |
|---|---|
| T-GATE-1 | Real data: EV-13 passes with the allowance; without it, exactly the one Langfuse error appears |
| T-GATE-2 | EV-13 text with an extra "OpenTelemetry" or "observability" phrase still fails: the allowance names Langfuse only |
| T-GATE-3 | A different competency (synthetic) that mentions Langfuse and has no SF-07 teacher still fails: the allowance is not global |
| T-GATE-4 | EV-13 with an unrelated gateway term added (for example "SQL") still fails: the allowance covers one gateway only |
| T-GATE-5 | An allowance for a tool that EV-13's text no longer contains fails as stale |
| T-GATE-6 | AI-10 passes only with AI-01 in its strict chain: removing AI-01 from `prereqs` raises the Python error again. This proves the AI-10 fix is the HARD link, not an allowance |
| T-GATE-7 | The three legacy string allowances behave exactly as before |

---

## 5. Decision basis and the decision log (P0)

### 5.1 The `delegated-decision` basis

Today the basis enum is `owner-decision`, `design-decision`, `derived-fact`, `awaiting-owner` (`evidence.schema.json`). Owner-only rules found in the code:
- `model.js:129-130` (V-REF): an exception's `ownerAcceptance` must point at a decision whose basis is `owner-decision`.
- `model.js:298` `BASIS_STATUS` maps each basis to one status; `:308` allows a date only on an owner decision.
- `roadmap-model-check.mjs:88` (V-DEC): for an owner decision, its text must appear on its `sourceRef` line.
- `roadmap-model.test.mjs:253-256`: exactly 6 owner decisions; no date is invented elsewhere.

Design (additive; the owner-decision rules are untouched):

| Change | Detail |
|---|---|
| `evidence.schema.json` | `basis` gains `delegated-decision`; `status` gains `delegated-recorded`. `prerequisites.schema.json`: the exception field `ownerAcceptance` is renamed `acceptedBy` (nullable until accepted), because the old name would be false for delegated acceptances |
| `BASIS_STATUS` | `delegated-decision` maps to `delegated-recorded` |
| Date rule | A delegated decision carries the date of its register entry (15 Dec 2026), which `decision-register.md` documents. Every other non-owner basis keeps `date: null` |
| `sourceRef` | Points at a line of `docs/roadmap-plan/batch-2/decision-register.md`. V-DEC checks, as for owner decisions, that the line exists and contains the decision's key words |
| V-REF | An exception's `acceptedBy` must resolve to a decision with basis `owner-decision` (AI-01>SF-01 only, DEC-002) or basis `delegated-decision` with kind `link-decision`. A delegated decision of any other kind cannot be an acceptance |
| What a delegated decision can never satisfy | (1) the owner-decision count test; (2) any check whose subject is an owner decision (DEC-001 to DEC-006); (3) the `documented-confirmed` status, reserved for the owner; (4) V-DEC's owner text check (a parallel delegated check applies) |
| Display rule for later UI | Always "decided by the external reviewer under the owner's delegation, 15 Dec 2026", never as owner-approved |
| Tests (`T-DELEGATED`) | A delegated decision cannot be cited where an owner decision is required; an exception accepted by a delegated decision of another kind fails; the owner count stays 6; a delegated decision with no date or a missing register line fails; an exception accepted by an `awaiting-owner` record fails once `specApplied` is true |

### 5.2 The decision records Batch 2 adds or changes (21)

Minimal and traceable: one record per ruling that changes data or a rule, each with a `sourceRef` into the register.

| DEC | Kind | Subject | What it records | Register ref |
|---|---|---|---|---|
| 024 | removed | AI-01>SF-01 | The open record is removed; the exception cites DEC-002 (owner decision 2, `README.md:40`). The number is retired, not reused | a |
| 025 to 029 | link-decision (ids reused) | AI-06>SF-03, EV-03>PM-08, GV-07>PM-19, GV-09>AI-27, GV-10>PM-16 | The five delegated cross-layer exceptions: the record's own `whatBreaks` text as rationale, confidence high. They replace the five `awaiting-owner` records with the same ids; the earlier text stays in git history. Alternative: new DEC-030 to 034 and retire 025 to 029, which costs five more numbers for no gain | a |
| 030 to 036 | design-decision | the seven dispositions of section 2, one record each | The disposition texts | d |
| 037 | design-decision | Unit rule R3 and the audited key table | The rule; 4 identical and 15 audited merges, 2 partial, 14 splits; the three named cases; `section-keys.json` is the data | c |
| 038 | link-decision | AI-01>AI-10 | The added HARD link and its basis (section 3) | 10 |
| 039 | design-decision | EV-13 Langfuse allowance | The narrow allowance and its reason (section 4) | 10 |
| 040 | design-decision | P4 to phase 5 | P4 moves to phase 5 and keeps EV-13; phase hours follow | g |
| 041 | design-decision | Purpose minimum 6 words | A floor, never a target; 67 purposes are 6 to 9 words today | f |
| 042 | design-decision | Addendum precedence | The three REMOVED-versus-addendum conflicts (AI-04 python-tutor, AI-25 aiatlas-llm-basics, EV-08 arena-ai); SF-03's two topic links kept | d |
| 043 | design-decision | START RESOLUTION text policy | Text travels with the resource; the 14 placements recorded; rewrite in Batch 7 (section 7) | 12 |
| 044 | design-decision | NEW resource metadata policy | Type mapping, live-check gate, field rules (section 6) | e |
| 045 | design-decision | Benefit lines | 5 accepted lines; 35 acknowledged unresolved (section 8) | b |

DEC-004 (owner) keeps its subject, so V-REF and `subjectResolves` must accept retired ids. Everything not listed (the 9 empty topics, spec corrections F1 to F18, the NIST note, layer and rank data) is traced by the spec edits and the PR report, not by a DEC record. **[Likely]** this is the minimum that still lets a reader trace each data change to a ruling.

---

## 6. NEW resources: metadata under ruling e, after the live check (P1)

The live check ([live-check-2026-12-15.md](live-check-2026-12-15.md)) loaded all 10 pages on 15 Dec 2026, read each heading and fetched the PDF header. I did not repeat it. Its URLs equal the spec NEW lines (compared one by one).

| Field | Rule | Source |
|---|---|---|
| `id`, `title`, `provider`, `url` | As in the spec NEW line | `seq-SF.txt:69`, `seq-PM.txt:172-173`, `seq-AI-applied.txt:138-139`, `seq-EV.txt:121-122`, `seq-GV.txt:118-120` |
| `type` | graphrag-visualization-guide `interactive`; temporal-docs `doc`; mlflow-agent-tracing and owasp-genai-red-teaming-manual-v1 `doc`; uk-public-sector-ai-governance-operating-model `interactive`; nist-privacy-framework-11 `standard`; **mitre-atlas `doc`**; svpg-product-management-introduction `article`; vector-principles-in-action `doc`; govuk-ai-ready-data-guidance `doc` | Register e and the spec types |
| `cost` | `free` for all 10 | Spec says free for all 10; the live check confirms the PDF needs no sign-in or payment |
| `verified` | `2026-12-15` for all 10 | Live check |
| `status` | `current` for all 10 | Live check: all loaded and usable |
| `source` | Equal to `url` | Register e; 505 of 544 existing records do the same |
| `visual` (resource flag) | `true` for govuk-ai-ready-data-guidance, graphrag-visualization-guide, mlflow-agent-tracing, uk-public-sector-ai-governance-operating-model, where the spec marks the placement visual | Placement data |
| `note` | The spec's dated notes: owasp "dated 20 Oct 2026" (the page shows October 20, 2026), nist-privacy-framework-11 "final, 8 Dec 2026" (the page shows published December 8, 2026), mlflow "updated 26 Nov 2026" and mitre-atlas "v2026.11 (27 Nov 2026)" (**not observed** in the live check; kept as spec notes and marked spec-sourced in the PR report) | Spec NEW lines; live check |
| **`why`** | **Unset in the generator. Filled in the same PR from the live pages, one sentence each, never a copy of the placement purpose, reviewer-approved.** The live-check file gives headings only, which is not enough to write 10 sentences honestly | Register e |
| `duration`, `gaps`, `full`, `extras`, `pro`, `price`, `prereqs` | Unset | No source |

**Gate.** The generator writes `status: current` for a NEW resource only if `verified` is a date and the live-check file lists the id as OK; `--check` fails otherwise. If a later re-check fails a page, the record is not removed silently: the build stops and the reviewer rules on inclusion (register e). Until the 10 `why` sentences exist, the generator emits a placeholder that fails the build, because the catalogue requires `why` (all 544 existing records have one). **[Certain]**

---

## 7. Learner progress: tests and the START disclosure (P1)

**What the app does today** (`src/roadmap/logic.js:503`): the Learn step is complete when `e.learned` is true, or every `tier === 'core'` resource is ticked (and there is at least one), or the status is at least `resources-done`. Batch 2 changes which resource is `core` in 31 competencies (the new START), so the automatic part can change for a learner. Ticks are never moved or deleted, except the 17 retired ones, which go to `archived.resources`. Nothing sets `learned`.

**Tests (`T-PROGRESS`)**, on fixtures of the old and new curriculum, through the real `stepsOf` and the Batch 1 migration:

| Learner | Setup | Expected after the data change |
|---|---|---|
| A: old core ticked | Ticked the old core of one of the 31 (SF-02 paper-datasheets, for example) and nothing else | Ticks identical; `learned` unchanged (absent); the derived Learn step is **not** complete while the new core (google-data-cards-playbook) is unticked. The test records this as the documented migration consequence |
| B: no ticks | Fresh progress | No change; no tick created, no step completed |
| C: manual Learn | `learned: true`, nothing ticked | Learn step still complete; value untouched |
| D: new core ticked | Ticked the new core only | Learn step complete |
| E: START unchanged | One of the 55 other competencies | Learn step identical before and after |
| F: retired tick | Ticked ab-test-simulator-cuth | Moves to `archived.resources`; no other tick or `learned` changes |
| G: schema | Schema-4 progress with no retired ticks | Loads and re-saves byte-identical |

Also asserted: the migration never writes `learned`, and ticks before equal live ticks plus archived ticks after.

**Disclosure text** (PR description, release note and, if the UI makes work look lost, a one-line in-app note):

> Batch 2 changes the first resource ("Start here") in 31 competencies. The Learn step completes automatically when every first resource is ticked. In those 31 competencies, a learner who ticked only the old first resource will see the Learn step open again until the new first resource is ticked. No tick is deleted and no step is marked complete on your behalf. Batches 3 and 4 replace this rule.

The 31 competencies are in the appendix of [decision-packet.md](decision-packet.md). It is never described as "no learner impact". **[Certain]**

**The 14 START RESOLUTION placements** (text travels with the resource; all 14 purposes are rewritten in Batch 7, register 12):

| Competency | New START | Displaced to | Purpose that travelled with the displaced resource |
|---|---|---|---|
| PM-07 | google-ml-problem-framing | PRACTISE dlai-generative-ai-for-everyone | "Builds the business-level understanding needed to assess where generative AI can create product value." |
| PM-08 | anthropic-success-criteria (**Consult when**) | REFERENCE google-pair-guidebook | "Connects AI product requirements to data, model behaviour, evaluation and ongoing change." |
| PM-10 | intercom-rice (**Consult when**) | REFERENCE shape-up | "Establishes a practical delivery method for shaping bounded work under uncertainty and fixed time constraints." |
| PM-16 | csa-ai-caiq | PRACTISE enterpriseready | "Establishes the enterprise-readiness capabilities product teams must account for in enterprise requirements." |
| PM-17 | anthropic-academy-intro-evals | REFERENCE anthropic-model-deprecations | "Establishes model lifecycle management through a concrete provider's deprecation and migration policies." |
| PM-18 | working-backwards-prfaq | PRACTISE amazon-2017-shareholder-letter | "Establishes narrative writing as a tool for communicating decisions, reasoning and standards." |
| PM-20 | litellm-fallbacks (**Consult when**) | REFERENCE a16z-enterprise-ai-2026 | "Provides current enterprise buying evidence for comparing model providers and commercial dependencies." |

Priority flag: PM-08, PM-10 and PM-20, the three START purposes that read as reference material. The displaced "Establishes" purposes now on a PRACTISE or REFERENCE slot are the other mismatches.

---

## 8. T-APPLY, and how CI still fails on real errors (P1)

**T-APPLY** (a unit test plus a build check in `scripts/roadmap-model-check.mjs`; it supersedes pinning the curriculum file hash). It builds the expected state from the spec text with the same parser as the generator, run independently in the test, and compares it with the committed data:

| Assertion | Exact check |
|---|---|
| Placements | The 86 spec competencies have exactly 545 Learn entries. Per competency the sequence equals the spec's final order: resource, position, order (1..n), scope, purpose, visual flag, `note`, `section`. None extra, none missing, same order |
| Counts | START 86 (one per competency), PRACTISE 194, DEEPEN 108, REFERENCE 157 |
| Sections | The 58 sectioned resources and 143 keys equal `section-keys.json`; every `section` on a placement exists on its resource; no sectioned resource has a whole-resource entry (V-REF); the lock file equals the keys; the litellm `retries-fallbacks-cooldowns` section carries the spec URL |
| Arrays | Each competency's `prereqs` equals its records with target hard, `recommended` equals target recommended; totals 175 and 153 |
| Retirements | None of the 17 retired ids appears in resources, learn, topics, projects, paths or the ladder; 25 topic links gone; the other topic links untouched (1,810) |
| New resources | The 10 exist with the section-6 fields; `status: current` only with a live-check OK |
| Phases and layers | The three moves, P4 at phase 5, `layer` and `rank` on all 86 (none on LD-01 to LD-03), 10 `visualDecision` |
| Untouched | `ladder.json`, `practice.json`, `overrides.json` hashes (kept from Batch 1) |
| Generator | `roadmap-apply-spec --check` produces zero diff |

Mutation tests prove it fails: change one purpose, drop one placement, add a retired id to a topic, swap two orders, edit an array by hand, delete a section key, change a NEW resource's status. Each must fail with its own message. **[Likely]** these cover the register's "exactly" requirement.

**The 35 unresolved benefits stay visible, never hidden to turn the build green.**
- Fixture `scripts/fixtures/acknowledged-benefits.json`: the exact 35 record ids (the 40 downgrades minus the 5 accepted), each with a hash of its `downgradeReason`.
- The build prints "35 acknowledged unresolved benefits" on every run, and `validate-prereqs.mjs` keeps listing them (unchanged).
- It **fails** when: a downgrade is `unresolved` and not in the fixture (a new gap); a fixture id is no longer unresolved or no longer exists (a stale entry); a `documented` benefit is empty, equals its `downgradeReason` or is shorter than 3 words; a record is `unresolved` and also has benefit text (inconsistent); a reason hash changed without a fixture update.
- In the spec baseline the group is classified `acknowledged` (a new status beside `unresolved`), with the same weight as D-VERDICT-SPLIT.
- The 35 alone do not fail the build, as the register requires.

**CI still fails on:** broken references, data invalid against the Ajv schemas, array drift (V-EQ), V-COUNTS, wrong retirements (V-INV), V-KEYLOCK breaks, generator drift (`--check`), a project that requires a later-phase competency (new regression test, section 9), a stale gateway allowance, and the acknowledged-benefit rules above.

---

## 9. Updated file list and the PR report

### 9.1 Files that change (replaces proposal.md section 1)

| File | Change |
|---|---|
| `src/content/roadmap/curriculum.json` | Generated: 545 Learn entries, 58 sectioned resources (143 sections, litellm section `url`), 3 phase moves, **P4 at phase 5**, layer and rank for 86, `visualDecision` for 10, 17 resources retired, 10 added, 25 topic links removed, arrays 175/153, compatibility `tier` and `use`, optional `note` on 9 placements |
| `src/content/roadmap/prerequisites.json` | One new record (AI-01>AI-10); exceptions use `acceptedBy`; spec records 331 |
| `src/content/roadmap/evidence.json` | `specApplied: true`; the DEC changes of section 5.2; baselines recomputed |
| `src/content/roadmap/unit-keys.lock.json` | 58 resources, 143 active keys |
| `src/content/roadmap/*.schema.json` | `delegated-decision`, `delegated-recorded`, `acceptedBy`, section `url`, learn `note` |
| `docs/roadmap-plan/batch-2/section-keys.json` | New: the reviewed table (Appendix A) |
| `docs/roadmap-plan/spec/*` | `prereqs-B-AI.txt` new HARD line; 5 REC lines in `prereqs-A-SF-PM.txt` and `prereqs-C-EV-GV.txt`; README counts (175 hard, 40 downgraded, 545 placements); SF-01 label in `map-final.md`; `seq-AI-technical.txt:63` corrected; the two dropped lines annotated; AI-20 cross-reference AI-17 |
| `scripts/roadmap-apply-spec.mjs` | New generator with `--check` and `--report` |
| `scripts/roadmap-sequence.mjs` | Narrow allowance shape, stale-allowance check, EV-13 entry |
| `scripts/roadmap-check.mjs` | Tier caps and the listed-twice rule replaced by position rules; the project check is unchanged (P4 is valid at phase 5) |
| `src/roadmap/model.js`, `scripts/roadmap-model-check.mjs`, `scripts/lib/spec-parse.mjs` | Effective kind, `delegated-decision`, retired-id subjects, grouped REMOVED lines, purpose minimum 6, T-APPLY, acknowledged-benefit rules, frozen pre-Batch-2 snapshot for derivation |
| `scripts/fixtures/` | New: `pre-batch2-pairs.json`, `acknowledged-benefits.json`, `batch2-protected-hashes.json`. Regenerated: `spec-target-partition.json`, `spec-baseline.json`. Kept as history: `batch1-protected-hashes.json` |
| `scripts/roadmap-model.test.mjs` | T-APPLY, T-GATE, T-PROGRESS, T-DELEGATED, grouped-REMOVED, START swap, addendum merge, retired-resource, project-phase regression, generator idempotence |
| `.jsx` | None required. One possible one-line key fix in `ResourceDetail.jsx:62` if the browser check shows React key collisions on repeated resources (SF-01 repeats seeing-theory three times and 3b1b-probability-lessons twice). The register requires that check, including section labels and URLs |

Not touched: `ladder.json`, `practice.json`, `overrides.json`; the sequence engine, section completion UI and all tabs (Batches 3 to 7). Phase hours with P4 at phase 5: 229 / 514 / 562 / 402 / 287 / 228, total 2,222 **[Certain]** (dry run).

### 9.2 The before/after report the PR carries

Generated by the generator (`--report`) and pasted in the PR description:

| Block | Content |
|---|---|
| Placements | 569 to 545 (86 spec competencies); merged 584 to 560; START 86, PRACTISE 194, DEEPEN 108, REFERENCE 157; kept 519, dropped 50 (43 under REMOVED lines, 7 by disposition), added 23 |
| Units | merged resources 558 to 551; active units 451 to 534; supplementary 107 to 102; sectioned resources 0 to 58; keys 0 to 143; whole shared 19 |
| Arrays | hard 215 to 175; recommended 113 to 153; per-competency changes listed |
| Resources | retired 17 (listed); added 10 (listed with `verified`, `status`, `type`); topic links 1,835 to 1,810; 9 topics left empty |
| Phases | SF-03 3 to 1, PM-13 4 to 3, EV-13 4 to 5, P4 4 to 5; phase hours before and after |
| Projects | P4 only; no other project relationship changes (project tests) |
| Progress | The 31 START changes (listed), the disclosure text, the 17 archivable resources, tick counts before and after on the test learners |
| Decisions | The 21 DEC records with register refs; the 35 acknowledged benefits; follow-ups: 14 purpose rewrites (Batch 7), 9 empty topics including AI-26 / Roots |
| Validators | Batch 1 checks, `validate-spec.mjs` (2 known unknown-id problems, or 0 once the two lines are annotated), `validate-prereqs.mjs` (35 acknowledged), T-APPLY, generator `--check`, `npm run build`, browser checks at desktop and phone widths in light and dark |

---

## 10. Still needing a ruling

1. **The audit table (section 1).** Approve or overturn each of the 31 verdicts before keys freeze. Weakest calls: rpsychologist-confidence-intervals, shape-of-ai, online-wardley-maps and csa-ai-caiq (merged); mcp-security-best-practices and honeycomb-sandbox (split on a near-subset).
2. **AI-01>AI-10 HARD** (section 3), including the "what breaks" wording and the confidence, which are my draft.
3. **DEC id reuse** for 025 to 029 versus new ids (section 5.2), and the rename of `ownerAcceptance` to `acceptedBy`.
4. **"Four" Consult-when STARTs** (section 0): I find three; which is the fourth?
5. **The `why` sentences** for the 10 NEW resources: written from the live pages in the build PR and approved there.
6. **Not run:** a full green build with every patch, `npm run build`, and the browser checks.

---

## Appendix A: the revised section-key table (58 resources, 143 keys)

Keys are lower-case letters, digits and single hyphens, at most 40 characters (longest 34). `#2` and `#3` mean the second and third placement in the same competency. A key shared by two placements means they are one unit (a shared tick). Section titles in `curriculum.json` are the spec SECTION text verbatim; Batch 4 may shorten them.

| Resource | Type | Sections (placement : key) |
|---|---|---|
| 3b1b-probability-lessons | video | SF-01 DEEPEN: `medical-test-paradox`; SF-01 DEEPEN: `bayes-theorem` |
| aiatlas-llm-basics | explorable | AI-24 DEEPEN: `four-agent-modules`; AI-25 DEEPEN: `multi-agent-systems` |
| anthropic-academy-claude-api | course | AI-19 PRACTISE: `prompt-evaluation-and-engineering`; AI-20 PRACTISE: `tool-use-and-features`; AI-17 PRACTISE: `accessing-the-api` |
| anthropic-academy-intro-evals | course | EV-03 PRACTISE: `whole-course`; PM-17 START: `lessons-1-and-3` |
| anthropic-building-effective-agents | article | AI-24 PRACTISE: `whole-article`; PM-07 REFERENCE: `workflow-patterns`; SF-08 PRACTISE: `workflow-patterns` |
| anthropic-demystifying-agent-evals | article | EV-02 DEEPEN: `trials-and-pass-at-k`; EV-10 START: `whole-article` |
| anthropic-model-deprecations | doc | AI-17 REFERENCE: `deprecation-table`; PM-17 REFERENCE: `lifecycle-and-policy` |
| anthropic-pricing | doc | AI-18 REFERENCE: `rates-caching-batch`; PM-14 REFERENCE: `prices-and-cost-features`; PM-20 REFERENCE: `residency-batch-tool-costs` |
| anthropic-prompt-caching | doc | AI-29 REFERENCE: `strategies-breakpoints-pricing`; PM-14 REFERENCE: `how-caching-works-invalidation` |
| anthropic-success-criteria | doc | EV-03 REFERENCE: `success-criteria-and-design`; EV-07 REFERENCE: `example-evals`; PM-08 START: `quality-targets-to-criteria` |
| arena-ai | interactive | EV-05 DEEPEN: `compare-and-leaderboard`; EV-08 DEEPEN: `side-by-side-comparison`; PM-20 PRACTISE: `compare-and-leaderboard` |
| artificial-analysis | tool | PM-14 PRACTISE: `intelligence-cost-time-tokens`; PM-20 PRACTISE: `quality-speed-open-weight` |
| bvp-ai-pricing-playbook | article | PM-04 REFERENCE: `business-models-and-metrics`; PM-14 START: `core-lessons-and-pricing` |
| csa-ai-controls-matrix | standard | GV-07 REFERENCE: `governance-domain`; GV-08 PRACTISE: `control-objectives-and-mappings`; GV-13 PRACTISE: `supply-chain-controls` |
| dlai-agentic-ai | course | AI-24 START: `modules-1-to-4`; AI-25 PRACTISE: `module-5-planning-and-multi-agent` |
| dlai-context-engineering | course | AI-23 START: `agentic-search-module`; AI-24 PRACTISE: `context-management-modules` |
| dlai-deep-learning-specialization | specialization | AI-14 DEEPEN: `courses-1-to-3-selected`; AI-16 REFERENCE: `rnns-and-embeddings` |
| dlai-generative-ai-for-everyone | course | PM-07 PRACTISE: `weeks-2-and-3`; SF-08 START: `week-1` |
| dlai-math-for-ml | specialization | AI-12 DEEPEN: `linear-algebra-and-gradients`; SF-01 DEEPEN: `probability-and-statistics` |
| dlai-rag | course | AI-21 PRACTISE: `retrieval-modules`; AI-22 START: `rag-overview-and-production` |
| eu-ai-act-service-desk | interactive | GV-02 START: `timeline-and-core-articles`; GV-06 REFERENCE: `deployer-duties`; GV-12 REFERENCE: `transparency-article-50` |
| gdpr | law | GV-06 REFERENCE: `dpia-articles-35-36`; GV-10 REFERENCE: `data-subject-and-transfer-articles`; SF-02 REFERENCE: `article-5-principles` |
| github-actions-python | doc | AI-28 REFERENCE: `image-build-and-eval-gate`; AI-02 REFERENCE: `build-test-python` |
| gitlab-pm-competencies | doc | PM-01 REFERENCE: `competency-table`; PM-21 REFERENCE: `leadership-cdf` |
| google-mlcc | course | AI-11 PRACTISE: `production-ml-systems`; AI-13 START: `classification-and-thresholds`; AI-14 PRACTISE: `overfitting-loss-curves` |
| google-pair-guidebook | doc | PM-08 REFERENCE: `data-and-model-evolution`; PM-09 PRACTISE: `feedback-controls-and-patterns`; SF-05 START: `core-chapters` |
| hamel-evals-faq | article | EV-01 PRACTISE: `binary-versus-ratings`; EV-03 PRACTISE: `fundamentals-and-design`; EV-04 START: `error-analysis-data-collection`; EV-05 REFERENCE: `human-annotation`; EV-09 REFERENCE: `rag-evaluation`; EV-10 REFERENCE: `multi-turn-and-agents`; EV-13 REFERENCE: `tools-and-infrastructure`; EV-14 START: `error-analysis-coding-cadence` |
| hamel-field-guide | article | EV-14 PRACTISE: `error-analysis-and-viewer`; EV-16 PRACTISE: `maintaining-trust` |
| hax-design-library | pattern-library | PM-09 PRACTISE: `pattern-filters`; SF-05 PRACTISE: `guidelines-and-pattern-filters` |
| honeycomb-sandbox | interactive | AI-28 REFERENCE: `traces-service-map-bubbleup`; SF-07 PRACTISE: `tours-and-slow-checkout` |
| identiflows | interactive | AI-27 PRACTISE: `oauth-oidc-saml-and-more-flows`; PM-16 REFERENCE: `oauth-oidc-saml-diagrams` |
| karpathy-deep-dive-llms | video | AI-17 START: `tokens-inference-hallucination`; SF-08 DEEPEN: `full-lecture` |
| langchain-academy-improving-agents-evals | course | EV-10 DEEPEN: `eval-fundamentals-and-sandboxes`; EV-15 PRACTISE: `online-evaluators` |
| langchain-academy-intro-langsmith | course | EV-13 DEEPEN: `datasets-and-experiments`; SF-07 PRACTISE: `tracing` |
| langfuse-eval-overview | doc | AI-29 DEEPEN: `methods-datasets-workflows`; EV-15 START: `online-offline-production-judges` |
| litellm-fallbacks | doc | AI-29 DEEPEN: `retries-fallbacks-cooldowns`; PM-20 START: `fallback-concepts` |
| mcp-security-best-practices | doc | AI-26 REFERENCE: `whole-page`; GV-15 REFERENCE: `confused-deputy-and-passthrough` |
| microsoft-rai-standard | doc | GV-01 START: `standard-goals`; GV-07 REFERENCE: `accountability-goals` |
| missing-semester | lecture-series | AI-02 START: `packaging-and-code-quality`; AI-03 PRACTISE: `shell-and-git`; AI-04 START: `debugging-and-reviewing`; AI-31 DEEPEN: `agentic-coding` |
| mit-ai-risk-repository | tool | GV-05 DEEPEN: `missing-risk-check`; GV-14 DEEPEN: `incident-gap-browse` |
| ms-obo | doc | AI-26 REFERENCE: `protocol-diagram`; AI-27 REFERENCE: `full-flow` |
| nist-ai-600-1 | standard | EV-16 PRACTISE: `pre-deployment-testing-limits`; GV-03 PRACTISE: `twelve-genai-risks`; GV-05 PRACTISE: `twelve-genai-risks`; GV-14 PRACTISE: `post-deployment-monitoring` |
| nist-ai-rmf | standard | GV-01 PRACTISE: `trustworthy-characteristics`; GV-03 START: `core-functions`; GV-05 START: `risk-management-challenges`; GV-08 DEEPEN: `lifecycle-figure`; SF-04 START: `lifecycle-and-actors` |
| nist-ai-rmf-playbook | doc | EV-16 START: `measure-and-manage-actions`; GV-03 REFERENCE: `map-and-measure-actions`; GV-07 PRACTISE: `govern-actions`; GV-08 REFERENCE: `testing-and-assurance` |
| openai-pricing | doc | AI-18 REFERENCE: `input-cached-output-rates`; PM-14 REFERENCE: `rates-batch-tools-regional`; PM-20 REFERENCE: `tiers-regional-comparison` |
| owasp-agentic-top10-2026 | doc | EV-11 REFERENCE: `goal-hijack-and-misuse`; GV-15 PRACTISE: `all-entries-and-mitigations` |
| owasp-llm-top10-2026 | standard | EV-11 REFERENCE: `attack-catalogue`; GV-05 PRACTISE: `secondary-risk-catalogue`; GV-09 START: `all-ten-entries` |
| owasp-threat-modeling-cheatsheet | doc | GV-09 PRACTISE: `method-applied-to-ai-system`; SF-03 PRACTISE: `method-dfd-stride-cloud` |
| paper-passi-overreliance | paper | EV-17 PRACTISE: `measuring-and-mitigating`; SF-05 DEEPEN: `full-review` |
| promptfoo-docs | tool | EV-07 START: `assertions-and-metrics`; EV-11 PRACTISE: `red-team-quickstart`; EV-13 PRACTISE: `ci-integration` |
| py-tut | doc | AI-01 REFERENCE: `chapters-3-to-9`; AI-02 REFERENCE: `chapter-12-and-json` |
| python-tutor | interactive | AI-01 PRACTISE: `step-through-scripts`; AI-04 DEEPEN: `buggy-function` |
| rfc8693 | standard | AI-26 REFERENCE: `delegation-and-exchange-request`; AI-27 REFERENCE: `request-response-and-claims` |
| seeing-theory | interactive | EV-02 DEEPEN: `three-chapters`; SF-01 PRACTISE: `probability-and-large-numbers`; SF-01 PRACTISE: `sampling-and-clt`; SF-01 PRACTISE: `confidence-intervals` |
| sre-slo | book | AI-29 START: `whole-chapter`; EV-15 REFERENCE: `whole-chapter`; PM-08 REFERENCE: `terminology-and-targets` |
| system-design-primer | doc | AI-09 START: `database-and-caching`; AI-11 PRACTISE: `asynchronism` |
| transformer-explainer | interactive | AI-16 PRACTISE: `one-prompt-walkthrough`; SF-08 PRACTISE: `text-and-sampling-settings` |
| zp-agent-tool-call | interactive | AI-24 PRACTISE: `full-tool-call`; GV-15 DEEPEN: `permissions-and-execution`; SF-08 PRACTISE: `full-tool-call` |

