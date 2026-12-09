# Roadmap depth re-audit: overkill and gaps (10 Dec 2026)

Independent second pass, built the same day; what changed and where it departs from this text is in [roadmap-depth-audit.md](roadmap-depth-audit.md), section "Second pass".

Scope: the 90 competencies in `roadmap-map.md` (2,634 h), checked against 2025-2026 postings, hiring commentary and vendor guidance. All URLs accessed 9-10 Dec 2026. **[Inf]** marks my inference. Postings marked *(mirror)* were read on an aggregator, not the employer's site. Secondary sources (blogs, prep sites) are flagged; treat them as weaker than postings.

## Key evidence used throughout
- **E1. Prototyping is now part of the PM job.** Anthropic, PM Claude Science: "Prototype ideas yourself with Claude to validate them before committing engineering time" *(mirror)* https://www.indexventures.com/startup-jobs/anthropic/product-manager-claude-science/ . Liquid AI PM: "use AI & coding tools to prototype and test hypotheses yourself" https://jobs.dukecapitalpartners.duke.edu/companies/liquid-ai-2/jobs/73805945-product-manager . Faros AI PM: "You prototype. You write. You ship." https://jobs.signalfire.com/companies/faros-ai/jobs/79492128-product-manager-ai-native-initiatives . Anthropic PM Jess Yan (29 Apr 2026): "A spec that reads elegantly in a doc can fall apart the first time you try to build against it" https://claude.com/resources/articles/product-management-on-the-ai-exponential
- **E2. AI product sense is assessed directly.** Lenny's Newsletter (Marily Nika, 10 Feb 2026): Meta "added a new PM interview, the first major change to its PM loop in over five years". In it, candidates "work through a product problem with the help of AI, in real time", and evaluators watch whether they "notice when the model is guessing" https://www.lennysnewsletter.com/p/building-ai-product-sense-part-2 . Prep sites describe it as 30 min of classic product sense, then vibe-coding a prototype (secondary) https://igotanoffer.com/en/advice/meta-product-sense-ai-interview
- **E3. Evals are a core PM skill.** Lenny's Podcast (25 Sep 2025): evals are "the most important new skill for AI product builders" https://www.lennysnewsletter.com/p/why-ai-evals-are-the-hottest-new-skill . Faros: "You have built and run eval frameworks for an agentic or LLM-powered product in production". Anthropic Claude Science, preferred: "Have personally built evals or benchmarks".
- **E4. What gets candidates rejected** (secondary, unnamed debriefs): "Can't describe a specific eval they ran. Can't estimate inference costs. Treats model outputs as deterministic." Institute of AI PM, 29 Jul 2026 https://www.institutepm.com/knowledge-hub/ai-pm-skills-gap-2026
- **E5. Technical depth means discussing, not building.** OpenAI PM, ChatGPT Sites: "comfortable discussing system design, APIs, authentication, storage, deployment, observability…" and "strong product judgement and can turn technically complex systems into simple useful user experiences" https://openai.com/careers/product-manager-chatgpt-sites-san-francisco/ . Libra AI APM: "how modern LLM systems work, including prompts, context management, retrieval, tool calling, structured outputs, and evaluation" (from `roadmap-ladder-postings.md`). Both describe the system level; neither asks for architecture maths or building infrastructure.
- **E6. Governance standards rarely appear in mainstream PM postings.** The earlier research found that none of the big-tech PM postings it read named a standard, and it found no governance postings at Group PM level (`roadmap-ladder-postings.md`, sections 2 and 4).

---

## 1. Overkill

Current and suggested values are given as level / hours.

| ID | Now | Suggest | Why | Evidence |
|---|---|---|---|---|
| AI-02 Working Python | L2/20 | L1-L2/10 | Decorators, generators, async, packaging and Docker Compose are engineering topics. Keep: running a project from a clone, reading pytest output, reading CI, secrets hygiene | E5 |
| AI-06 HTTP and APIs | L2/20 | L2/10 | "Integrate…with backoff and jitter" and "verify a webhook signature" are implementation tasks. Keep: reading an exchange, status codes, auth concepts, rate limits as a product constraint | E5 ("discussing … APIs, authentication") |
| AI-08 SQL | L2/40 | L2/25 | Keep querying (joins, aggregations, CTEs, windows; PM-12 depends on it). Move schema design, indexes, query plans, transactions and scaling to L1 | E5; Google APM lists "data analysis" among options (ladder research) **[Inf]** |
| AI-04 Reviewing code | L3/31 | L3/24 | Keep the review and diff verdicts. Drop profiling and doing the refactoring yourself | E5 **[Inf]** |
| AI-12 Maths / AI-14 Deep learning / AI-16 Transformers | 14+10+14 (AI-16 at L2) | 6+6+8, all L1 | "Explain scaled dot-product attention with a worked example" is engineer depth. Postings ask about model *behaviour*, which AI-17 already covers | E5; Anthropic Claude Science asks for "model behavior, prompting, and evaluation methodology" (E1 link) |
| AI-13 Classical ML | L2/22 | L2/14 | Keep confusion matrix, thresholds from error costs, leakage, and "when not an LLM". Drop training pipelines and the tour of algorithms | E5 **[Inf]** |
| AI-20 LLM app engineering | L2/35 | L2/25 | Provider abstraction, fallback and routing repeat AI-18, AI-29 and PM-20. Keep structured output, tool calling, cost logging and the deployed prototype (that last one serves E1) | Duplication in the map |
| AI-21 Embeddings | L2/18 | L1/8 | Building BM25, hybrid fusion and HNSW/IVF trade-offs is search-engineer work | E5 |
| AI-22 RAG | L3/40 | L3/24 | Change from "build a pipeline" to "specify and review": permission-aware retrieval, failure decomposition, design choices. EV-09 already covers measurement | E5 |
| AI-24 Agent fundamentals | L3/40 | L3/28 | Build-the-loop outcomes (persisted state, idempotency, recovery) become specify-and-review. Move the saved effort to agent *product* design (gap 6) | E5; Anthropic, "Building effective agents" (start simple) https://www.anthropic.com/engineering/building-effective-agents |
| AI-25 Multi-agent | L2/12 | L1/6 | Building an orchestrator is engineering. Knowing when one agent is enough is the product call | same |
| AI-26 MCP, A2A | L2/24 | L1-L2/10 | "Protect a remote MCP server with OAuth: protected resource metadata, audience-bound tokens" is security-engineer work. Keep: what MCP is, scopes, delegated vs service identity, dry-run and audit as requirements | E5 |
| AI-27 Enterprise architecture | L2/22 | L1/12 | RFC 8693 token exchange is architect depth. Keep trust boundaries, tenant flow and what data leaves for the provider | E5 |
| AI-28 / AI-29 Deployment, reliability | 18 + 25 | 12 + 12, AI-29 at L1 | Load testing, circuit breakers and idempotency keys are SRE work. Keep SLOs, eval gates in CI, canary and rollback | E5 |
| SF-06 + PM-14 economics | L3/20 + L4/42 | merged, L3 now / L4 later, 45 h total | "Cost per successful task" and failure economics appear in both. Pricing-model design is a specialist track (OpenAI hires "Pricing Strategist" roles separately). Keep cost estimation front and centre (E4) | https://openai.com/careers/pricing-strategist-san-francisco/ ; E4 |
| SF-01 Statistics | L3/60 | L3/48 | Intervals, tests and power are taught again in EV-02, PM-13 and AI-18. Keep the levels and remove the repeats | Duplication in the map **[Inf]** |
| GV-07 Governance operating model | L3/26 | L2/12 | Committees, maturity assessment and governance tooling are officer work. Keep the inventory, tiering, decision rights and acceptable-use policy | E6 |
| GV-08 Lifecycle controls | L3/30 | L2/15 | Multi-framework control mapping, continuous assurance and the CSA matrix are assurance-officer work. Keep gates, control types and the customer evidence pack | E6 |
| GV-16 Governance transformation | L3/22 | L1/6, or fold into PM-19 | A programme roll-out is a governance-officer career, and PM-19 and PM-21 already teach change | E6 |
| GV-13 Vendor governance | L3/26 | L2/14 | The AI-CAIQ, IP indemnity and the GPAI Code are procurement and legal work. Keep provider data terms and exit planning (PM-20 overlaps) | E6 |
| GV-03 / GV-05 NIST and risk | 16 + 40 (L4) | 10 + 30, GV-05 stays L4 | NIST AI RMF is taught in GV-01, GV-03, GV-05, SF-04 and GV-07. Drop the ISO 23894 process topic | Duplication in the map |
| GV-14 Incidents | L3/28 | L3/20 | Running incident command and notification regimes sits with SRE and legal. Keep severity, the containment runbook and the post-incident review | **[Inf]** |
| PM-19 AI transformation | L4/38 | L3/22 | Kotter here, ADKAR in PM-21 and GV-16 again: three change models. This is Director work in phase 6 | Ladder: Director needs 10+ years (`roadmap-ladder-postings.md` section 6) |

**Net:** about 290 h out, mostly from phases 1-3. Those phases feed the near-term Associate PM and AI PM rungs.

## 2. Weak or missing

| # | Gap | Where | Level / h | Evidence |
|---|---|---|---|---|
| 1 | **AI product sense and product craft**: product critique and teardowns, judging what is impactful and feasible with AI, noticing when the model guesses, practice with product-sense cases. No competency teaches product sense by name | New PM competency, phase 1-2 | L3 / 25 | E2; Lenny (Raviv and Khan, 3 Feb 2026) define AI product sense as anticipating "what will be truly impactful for users and also feasible with AI" https://www.lennysnewsletter.com/p/how-to-build-ai-product-sense ; the OpenAI loop includes product-sense rounds (prep site, secondary) https://www.aced.io/guides/openai-product-manager-interview |
| 2 | **Prototype-led discovery**: turning an idea into a working prototype with a coding agent in hours and testing it with users. Today it is one topic in PM-06, while AI-31 leans towards engineering-team standards | Expand PM-06 (+12 h). Refocus AI-31 on spec, prototype and review, and move "team standard for agentic work" to Evaluate (40 to 30 h) | PM-06 L4 / 39; AI-31 L3 / 30 | E1; E2 (vibe-coding round) |
| 3 | **UX fundamentals and usability testing**. PM-09 covers AI UX only. Nothing teaches usability testing, interaction design basics, design critique or working with a designer and a Figma file, although his order is product, then design | Expand PM-09 (+18 h) or add a new competency | L3 / 43 | Figma PM AI: "working with Product and Design teams to envision how interacting with these models will look and feel" https://jobs.thrivecap.com/companies/figma-2/jobs/53399764-product-manager-ai ; OpenAI: "Care deeply about craft" (E5) |
| 4 | **Model-behaviour specification**: tone, refusals, persona and policy written as a spec that becomes evals ("evals are the new PRDs"). Behaviour is the PRD for LLM features, and this links his eval specialism to the product role | PM-08 (+8 h): new topic and outcome | L4 / 38 | OpenAI PM Model Behavior: "Define strategic priorities and roadmap for improving model behavior … Establish … metrics that accurately reflect model quality" *(mirror, closed)* https://jobs.khoslaventures.com/companies/openai/jobs/61588038-product-manager-model-behavior ; E3 |
| 5 | **Go-to-market and customer-facing work**: messaging, demos, sales calls, enablement and forward-deployed work with enterprise customers. Today this is thin, spread across PM-11, PM-02 and PM-04 | PM-11 (+10 h) | L3-L4 / 34 | Intercom (Fin) runs a Forward Deployed PM role, "customer-obsessed" (search extract) https://job-boards.greenhouse.io/intercom/jobs/7464291 ; Anthropic: "align research, engineering, and go-to-market stakeholders" (E1 link) |
| 6 | **Agent product design**: which tasks to delegate, plan and progress UX, interruptibility, undo, permission prompts and async hand-back. The pieces are scattered across SF-05, PM-08, PM-09 and AI-24 | Add as a block of outcomes in PM-09 (+10 h, funded from the AI-24 cut) | as in 3 | Agents named in 73% of 286 AI-native PM postings (a secondary analysis shared on LinkedIn; source and method unverified, so not relied on); HAX design library https://www.microsoft.com/en-us/haxtoolkit/design-patterns/ |
| 7 | **Interview and portfolio readiness**: product-sense, execution, analytical and AI-technical rounds, an eval case study, and a portfolio write-up. The near-term rungs are reached through interviews | New, small, phase 2 | L2 / 12 | E2; Mind the Product: candidates "talk about the work they've done rather than the impact" https://www.mindtheproduct.com/why-it-is-so-hard-to-hire-product-managers/ |
| 8 | **Enterprise identity asks**: SSO/SAML, SCIM provisioning, audit-log export, data residency. Enterprise buyers ask for these, and PM-16 omits them | PM-16 (+3 h) | L3 / 33 | OpenAI Sites: "building products for both individual users and enterprise customers" (E5) **[Inf]** on the specific items |
| 9 | **Fast inference-cost estimation as a drill**, not only a model. Covered, but should be practised to interview speed | SF-06/PM-14 merged | — | E4 |

Additions come to about 105 h. **Net change about -185 h, to roughly 2,450 h** **[Inf]**.

## 3. Security literacy

The target is Apply: spot the class in a spec or design, and write the acceptance criterion that rules it out. LLM and agent classes go to Evaluate, because they overlap his evaluation specialism. Category lists: OWASP Top 10:2025 https://top10.owasp.org/2025 ; API Security Top 10:2023 https://api-security.owasp.org/editions/2023/en/0x11-t10 ; LLM Top 10 2026 (Aug 2026), with prompt injection still first and excessive agency up to third https://www.helpnetsecurity.com/2026/08/06/owasp-2026-llm-top-10-released/

| Area | Classes a PM should recognise | Level | Covered? |
|---|---|---|---|
| Web | Broken access control (IDOR/BOLA, function-level, property-level/mass assignment); injection; XSS; SSRF; **CSRF**; **security misconfiguration** (CORS, defaults, public storage, verbose errors); cryptographic failures; **insecure design / business-logic abuse**; **mishandling exceptional conditions (fail-open)** (A10:2025) | L2 | SF-03 has IDOR, injection, XSS and SSRF. **Add** the items in bold plus function- and property-level authorisation |
| API | All ten API:2023 classes, especially unrestricted resource consumption, sensitive business flows and unsafe consumption of third-party APIs | L2 | **Missing as a list.** Add API:2023 as a reference in SF-03 (+2 h) |
| Auth | AuthN vs AuthZ; RBAC/ABAC/ReBAC; **sessions and account recovery**; OAuth/OIDC scopes and consent; delegated vs service identity; **SSO/SCIM** | L2 | Mostly covered (SF-03, AI-26, AI-27). Sessions in SF-03, SSO/SCIM in PM-16 |
| LLM | Direct and indirect prompt injection; sensitive information disclosure; excessive agency; improper output handling (for example rendered-markdown exfiltration); hidden context exposure (system prompt leakage); poisoning; vector/embedding leaks; misinformation; unbounded consumption (denial of wallet) | L3 | Covered by GV-09, EV-11 and AI-19. **Duplicated:** the OWASP LLM list is taught in SF-03, GV-09 and EV-11. Teach it once in GV-09 and reference it elsewhere |
| Agent | Lethal trifecta; tool misuse; identity and privilege abuse; memory poisoning; MCP confused deputy and token passthrough; cascading failures; human-agent trust exploitation | L3 | Covered well by GV-15 and AI-26. After the AI-26 cut, keep its MCP security topic as a recognition topic |
| Supply chain | Vulnerable or hallucinated packages; model and dataset provenance; open-weight model risk | L2 | Covered (SF-03, GV-09, GV-13) |
| Privacy | Personal data in prompts, logs, traces and eval sets; retention; deletion including vector indexes; provider training terms; consent | L3 | Covered well (GV-10, SF-02, EV-04, AI-22) |

**Verdict:** SF-03 at L2 (30 h), GV-09 at L3 (24 h) and EV-11 at L3 (26 h) are the right levels. EV-11's automated red teaming fits an eval specialist, since a Google YouTube GenAI PM posting prefers red-teaming experience (`roadmap-ladder-postings.md`). Fill the web, API and auth gaps in SF-03 (+4 h) and remove the triple teaching of the OWASP LLM list (-4 h). Keep CPTS and AI Red Teamer optional. Security PM postings ask for "adversarial thinking" and red-team *partnership*, not attack skill (`roadmap-security.md` section 2).

## 4. Right; do not change
- **Evaluation as the specialism, at its levels.** Supported by E3 and E4, and by dedicated eval PM roles at ServiceNow, Dropbox, Google and LSEG (`roadmap-ladder-postings.md`).
- **AI-17 output variability and EV-02 pass^k.** They answer the hiring-manager complaint "Treats model outputs as deterministic" (E4).
- **AI-31 directing coding agents, and the unaided basics** (CS50P weeks 0-4, Git, SQL querying). They match E1 and keep review skill real.
- **PM-07 "does it need AI", workflows vs agents, and non-AI baselines.** These match Anthropic's "find the simplest solution possible".
- **SF-05 and PM-09 human-AI oversight** (HAX, PAIR).
- **GV-15 governance of agents at Lead.** Agent safety and guardrail PM roles exist (OpenAI Agent Safety, Salesforce Agentforce Trust & Guardrails; `roadmap-security.md`).
- **Cost per successful task and inference-cost estimation** (E4). Merge the two competencies; do not drop the skill.
- **GV-04 ISO 42001 at 5 h; leadership competencies (LD-01 to LD-03) deferred to phase 6.**
- **PM-05 discovery and PM-18 writing at Lead.** Writing is named in postings: "Communicate clearly in writing" (Anthropic) and "You prototype. You write." (Faros).

## 5. Ten most valuable changes (ranked)
1. **Add "AI product sense and craft" (L3, 25 h, phase 1-2).** Meta added a "Product Sense with AI" round, its first loop change in five years (E2).
2. **Make prototype-led discovery explicit (PM-06 +12 h). Refocus AI-31 on spec, prototype and review (L3, 30 h).** Anthropic: "Prototype ideas yourself with Claude…" (E1).
3. **Cut the build depth in the RAG, agent and integration competencies (AI-21, 22, 24, 25, 26, 27, 29) by about 120 h.** OpenAI asks PMs to be "comfortable discussing" systems, not building them (E5).
4. **Trim phase-1 engineering (AI-02, AI-06, AI-08, AI-04) by about 40 h, which brings the Associate PM rung closer.** Postings ask for querying data and talking about APIs, not implementing retries (E5).
5. **Cut governance-officer work (GV-07, GV-08, GV-16, GV-13, GV-03, GV-05, GV-14) by about 80 h.** None of the big-tech PM postings read name a standard, and there are no Group-level governance PM postings (E6).
6. **Add UX fundamentals and usability testing to PM-09 (+18 h).** Figma: "envision how interacting with these models will look and feel".
7. **Add model-behaviour specification to PM-08 and agent product design to PM-09.** OpenAI Model Behavior PM: "roadmap for improving model behavior"; evals are "the new PRDs" (E3).
8. **Merge SF-06 into PM-14 (45 h, L3 now, L4 later) and drill cost estimation.** Rejection reason: "Can't estimate inference costs" (E4).
9. **Complete SF-03 security recognition (CSRF, misconfiguration, business logic, fail-open, API:2023, sessions; SSO/SCIM in PM-16) and teach the OWASP LLM list once.** OWASP Top 10:2025 and API:2023 category lists.
10. **Strengthen GTM and customer-facing work (PM-11 +10 h) and add interview and portfolio readiness (12 h).** Faros: "put it in front of customers"; Intercom's Forward Deployed PM role.
