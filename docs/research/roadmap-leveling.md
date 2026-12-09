> **Applied 10 Dec 2026.** The matrix in section (c) is now `matrix` in `src/content/roadmap/ladder.json`, read by `requiredLevel` in `src/roadmap/ladder.js`, with two deliberate departures: Security fundamentals (SF-03) stays at Understand for APM (his rule that every PM recognises vulnerability classes), and six prerequisites were raised from 0 to Understand where a rung required a competency without them (AI-02 at VP; AI-07 at APM and VP; AI-12 at APM, Director and VP). `roadmap-check.mjs` now fails if a rung requires a competency but not its prerequisites, if a row is missing, or if a level exceeds the target. The APM "show" item became "One AI feature or project whose test set and failure analysis you built, with guidance".

# AI PM leveling research: which competency at which rung

Research date: 9 Dec 2026. Scale: 0 not needed, 1 Understand, 2 Apply, 3 Evaluate, 4 Lead. Rungs: apm, pm, senior, group (mgmt), staff (IC), director (mgmt), principal (IC), vp (mgmt).

Caveats on the evidence: public ladders mostly describe scope, strategy and people, and say little about technical depth per level. Job postings close fast: several listed below returned 404 or 403 when fetched, so their wording comes from search-engine extracts of the posting (marked "extract"). Blind and levels.fyi data are self-reported and disagree on level mapping. Treat the per-company points as illustrations, not a survey.

## (a) Evidence by rung

### APM (0-2 yrs)
- Focus on execution, 1-3 month horizon (Google-style ladder, "Expectations by level", https://docs.superhuman.com/@seanhorgan/web/expectations-by-level-32).
- Turns solutions into engineering work "given some direction"; "Suggests metrics and goals with some guidance"; understands the technologies in the area (Sophia Perl's level guide, https://sophiaperl.substack.com/p/understanding-the-different-career).
- AI APM/junior scope is "tactical": works with ML engineers, "monitors model performance", follows AI governance and ethics guidelines (Marily Nika, https://marily.substack.com/p/ai-product-management-levels-tasks).
- "One feature or surface, with a senior PM watching"; to move up: "Ship something users keep, and learn the eval loop secondhand" (Product School AI PM ladder, https://productschool.com/blog/job-search/ai-product-management-careers).
- Google APM 2027 postings list applying AI/ML concepts in an internship or capstone as a preferred qualification, not a minimum (extract, https://google.com/about/careers/applications/jobs/results/134770032394543814-associate-product-manager-intern-summer-2027).
- AI APM postings ask for understanding of how LLM systems work (prompts, retrieval, tool calling, structured outputs, evaluation); building evaluation frameworks appears as a bonus, and partnering with DS/ML on "model evaluation frameworks (offline & online)" as a duty (extracts, e.g. https://www.foundit.in/job/associate-product-manager-phyllo-bengaluru-bangalore-40077613, https://jobera.com/job/libra-associate-product-manager-ai-2df61f64/).
- Amazon's technical PM bar is understanding technology and communicating with engineers, not coding (https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/product-manager-technical; Exponent: PM-Ts "aren't expected to code", https://www.tryexponent.com/guides/amazon-technical-product-manager-interview).

### AI PM (2-5 yrs)
- Owns a focused feature set, 1-2 quarter horizon; keeps the group strategy doc current; "uses data to drive decisions"; "seeks coaching" (GitLab PM job family, https://handbook.gitlab.com/job-families/product/product-manager/).
- Owns "a complex set of projects/features", "with supervision from peer or manager PMs", 3-12 month horizon (https://docs.superhuman.com/@seanhorgan/web/expectations-by-level-32).
- Knows the technical architecture; "Can set quarterly OKRs for the team" (https://sophiaperl.substack.com/p/understanding-the-different-career).
- AI PM owns "An ML-backed product area, the eval set, the vendor calls"; next rung needs: "Kill a feature that demoed well and failed in production, and explain why"; the career splits in years 3-5 when PMs start owning judgement on the model (https://productschool.com/blog/job-search/ai-product-management-careers).
- Anthropic, Product Manager, Claude Code Model Performance: designs agentic evals, has "personally built agentic evals (e.g. SWE-bench-style task suites)", 2+ years PM (extract, https://www.indexventures.com/startup-jobs/anthropic/product-manager-claude-code-model-performance/).
- Anthropic, PM Safeguards: "Ability to write safety evals"; "designing and building metrics to evaluate risks, system performance, user impact"; 5+ years preferred, minimum depends on level (https://www.indexventures.com/startup-jobs/anthropic/product-manager-safeguards-generalist/).
- Interview guides expect a path "from offline to online evaluation" (https://www.tryexponent.com/courses/google-pm-interview/analytical/evals).

### Senior AI PM
- Owns an area across 1-2 teams, 2-4 quarters; "Owns the north star and input metrics"; "Orchestrates delivery across teams"; "Mentors junior PMs informally" (GitLab, https://handbook.gitlab.com/job-families/product/product-manager/).
- Develops and "evangelizes" a strategy, wins resources from executives, runs a team independently (Lenny Rachitsky, https://www.lennysnewsletter.com/p/becoming-a-senior-product-manager).
- "Recognizes whether a technical design of a feature has limitations"; vision and strategy for product/features (https://sophiaperl.substack.com/p/understanding-the-different-career).
- Owns "A full product line and the bar for 'good enough to ship'" (https://productschool.com/blog/job-search/ai-product-management-careers); Senior/L5 defines the AI roadmap and strategy (https://marily.substack.com/p/ai-product-management-levels-tasks).
- OpenAI, PM Frontier Risks Safety (5+ yrs): owns risk assessments and safeguard plans for launches, defines readiness-review evidence, "Can assess what eval results do and do not establish", brings "clear recommendations to accountable safety and deployment decision-makers" (https://openai.com/careers/product-manager-frontier-risks-safety-san-francisco/).
- OpenAI, PM Agent Safety (6+ yrs): builds "scalable methodologies, tools, and processes for evaluating" safety systems; "clear, actionable metrics"; deployment-risk frameworks (https://openai.com/careers/product-manager-agent-safety-san-francisco/).

### Group PM (mgmt, ~L7 / M1-M2)
- GitLab GPM: coaches PMs as "decision-makers, not backlog groomers"; ensures each PM has an approved strategy; models detail "deep enough to uncover risks without drowning in noise"; no budget/P&L (https://handbook.gitlab.com/job-families/product/product-management-leadership/).
- "Group and Senior PMs might be expected to manage a small number of direct reports", and "Only at the Director-level would management comprise the majority of their responsibilities" (Ken Norton, https://www.bringthedonuts.com/newsletter/dual-track-product-manager-ladder.html).
- L7 "Key decision maker for the product"; "Begins to manage and mentor other PMs" (https://docs.superhuman.com/@seanhorgan/web/expectations-by-level-32).
- Group PM postings for AI: lead a team of PMs on an AI portfolio; technical asks are familiarity with LLM systems, not hands-on build (extracts, https://jobs.anitab.org/companies/google-24698/jobs/88530346-group-product-manager-generative-ai-google-cloud and Group PM search results).
- GPMs "focus on strategy and big-picture initiatives" and are "people managers in addition to product managers" (https://www.aced.io/blog/group-product-managers-vs-principal-product-managers).

### Staff AI PM (IC)
- GitLab Staff (P5): 3-5 teams, 12-18 month direction; "Shapes portfolio direction; identifies step-change opportunities with clear business cases"; defines portfolio leading indicators and "designs experiment programs"; "Coaches and mentors Senior PMs" (https://handbook.gitlab.com/job-families/product/product-manager/).
- Staff/Principal AI PM owns "Cross-product AI strategy and org-wide quality definition" (https://productschool.com/blog/job-search/ai-product-management-careers).
- ServiceNow Staff/Senior Staff TPM, AI evaluation: custom metrics, rubrics, datasets and evaluation strategies; end-to-end methodology incl. golden datasets, "LLM-as-judge calibration, failure taxonomy", coverage and quality thresholds in release workflows; 10-12+ yrs (extracts, https://careers.servicenow.com/jobs/744000145459381/staff-technical-product-manager-ai-evaluation/, https://careers.servicenow.com/jobs/744000139107863/senior-staff-product-manager-ai-evaluation-quality/).
- Workato Staff PM (Evals): has "personally written evals, including test suites and rubrics" (extract, https://www.workato.com/careers/staff-product-manager-evals-8392595002).
- Exponent/Aced: Principal-type ICs "do not manage other PMs" and take "the most challenging and significant product work" (https://www.aced.io/blog/group-product-managers-vs-principal-product-managers).

### Director, AI Product (mgmt)
- GitLab Director (M5): 4-6 reports incl. GPMs; "Owns section-level KPIs and business outcomes"; leads "build/buy/partner" decisions; translates company strategy into investment priorities; hands-on depth not addressed (https://handbook.gitlab.com/job-families/product/product-management-leadership/).
- L8: "Multi-team, multi-product leadership", "levels up the entire product team" (https://docs.superhuman.com/@seanhorgan/web/expectations-by-level-32).
- Level AI, Director AI Products: 8+ yrs PM, 4+ in AI/ML; hire and develop senior PMs; "defining quality benchmarks and building evaluation infrastructure", "fluency in evaluation design" (extract, https://www.theladders.com/job/director-ai-products-level-ai-mountain-view-ca_87106776).
- Salesforce/Airkit Director, Responsible AI: "Strong technical acumen with the ability to dive deep"; automated RAI testing, red teaming, scaled evaluation; leads by influence on "high-stakes, large-scale programs"; 12-18 month horizon (https://jobs.accel.com/companies/airkit-2/jobs/64157634-product-management-director-sr-director-responsible-ai-rai).
- Google Director, Enterprise AI Capabilities: leads ~15 PMs (extract, https://jobs.anitab.org/companies/google-24698/jobs/87273958-director-product-management-enterprise-ai-capabilities); Adobe Director AI: 10+ yrs PM and launched GenAI products (extract, https://joinrise.co/adobe/dir-product-management-qdw9).
- Monzo's analogous expectation for engineering managers: "review proposals, reason through trade-offs, and assess major technical decisions", tested on "problem-solving ability, not knowledge" (https://monzo.com/blog/what-are-monzos-technical-expectations-for-engineering-leaders).

### Principal AI PM (IC)
- GitLab Principal (P6): 5+ teams, 18-36 months; "Develops and communicates a 2-3 year strategic vision"; "Establishes company-level measurement standards"; "Trusted advisor to executives"; "Mentors and develops multiple Staff PMs" (https://handbook.gitlab.com/job-families/product/product-manager/).
- "Deconstructs complex product problems into straightforward technical propositions"; "Sets and drive 1-2 year vision and strategy for a product portfolio"; owns resourcing trade-offs (https://sophiaperl.substack.com/p/understanding-the-different-career).
- Principal/Group (L6/7): multi-year AI vision, executive buy-in, "shaping AI infrastructure and data strategy" (https://marily.substack.com/p/ai-product-management-levels-tasks).
- Microsoft Principal PM roles in AI security/RAI: 5-8+ yrs; AI Model Security asks "hands-on familiarity with LLM attacks such as prompt injection and jailbreaking" (extracts, https://microsoft.ai/job/principal-product-manager-ai-model-security/, https://jobs.khoslaventures.com/companies/yammer/jobs/91811887-principal-product-manager-responsible-ai-coreai).
- Amazon Principal PM-T loop: technical bar "higher than at other PM roles", architecture reasoning (Glassdoor reports summarised in https://www.tryexponent.com/guides/amazon-technical-product-manager-interview; anecdotal).

### VP / Head of AI Product (mgmt)
- Director/VP/CPO: sets company AI strategy, decides which AI businesses to bet on, directs investments, partnerships and acquisitions, influences board decisions (https://marily.substack.com/p/ai-product-management-levels-tasks).
- Director/VP owns "Product orgs, headcount, and a number the CEO repeats to the board"; next step "Hire and keep people better than you" (https://productschool.com/blog/job-search/ai-product-management-careers).
- "Product Leaders build products, people, and companies"; senior leaders work increasingly through people (Ravi Mehta, https://www.ravi-mehta.com/product-manager-roles/).
- Head of Product, AI postings: own end-to-end AI strategy and portfolio; translate "model capabilities, data limitations, and evaluation results into clear product decisions"; build and lead a team; defend a roadmap "in P&L terms" (extracts, https://www.dice.com/job-detail/df04a470-adfb-4e2a-8cd3-6413e41f5c1e, https://ixdf.org/jobs/head-of-product-ai-enablement-f-m-d-berlin, https://jobijoba.co.uk/detail/92/8db6d8f7a022ada4f9096266453a8589).
- NIST AI RMF GOVERN 2.3: "Executive leadership of the organization takes responsibility for decisions about risks associated with AI system development and deployment" (https://airc.nist.gov/airmf-resources/airmf/5-sec-core/).
- EU AI Act Art. 4 AI literacy applies to all staff dealing with AI, proportionate to their role, knowledge and the system's risk (Commission Q&A, https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers; note the Digital Omnibus amendment removing the "sufficient level" wording reported by https://bundesnetzagentur.de/EN/Areas/Digitalisation/AI/07_Literacy/start.html).

## (b) Principles derived from the evidence

1. **Scope and horizon drive the ladder, not the skill list.** Every ladder found grows scope (feature, area, domain, portfolio, company) and horizon (1-3 months to 2-3 years) by rung (GitLab, Sean Horgan, Sophia Perl). So levels should rise on strategy, metrics ownership, release judgement and communication first; hands-on skills rise only on the IC track.
2. **APM = Understand plus guided Apply on execution craft.** Entry ladders say "with guidance" and "focus on execution"; AI APM postings ask for LLM literacy, with eval building as a bonus. Keep Apply for specs, discovery, delivery, communication, SQL, product sense, prompting, failure analysis and prototyping with coding agents; Understand for most AI and governance topics; 0 for phase 4-6 depth.
3. **PM = Apply across the AI loop for one feature area, Evaluate almost nowhere.** "Evaluate" means judging others' work and setting the bar, which ladders assign from Senior (mentoring, "the bar for good enough to ship"). The PM owns "the eval set, the vendor calls" and kills features on evidence, so the whole loop (offline evals, online monitoring, release call, launch, model lifecycle) must be at Apply, even where the roadmap teaches it in a later phase.
4. **Senior = Evaluate on the core loop; Lead appears only above Senior.** Senior sets the ship bar for its product, owns north-star metrics, mentors, writes funded strategy. "Lead" (set direction and standards for others) belongs to Group/Staff and up (GitLab: Staff "frameworks adopted", Principal "company-level measurement standards").
5. **Management track: technical and evaluation-engineering depth plateaus at Senior for Group (player-coach), then falls to Apply/Understand at Director and VP, while judgement competencies stay high.** Evidence: management is the majority of the job only from Director (Norton); GitLab leadership pages do not address hands-on depth and stress KPIs, investment and operating model; Monzo's leader bar is "reason through trade-offs", not knowledge. Keep Evaluate/Lead at Director/VP for what executives decide on: measurement validity, eval strategy, failure taxonomy, release governance (EV-16), risk acceptance (GV-05), agent authority (GV-15) and NIST GOVERN 2.3 accountability. Domain directors (RAI, AI quality) need more; treat that as a specialisation overlay, not the core ladder.
6. **IC track: depth rises to the target level, including Lead in eval design, datasets, judges, failure analysis and measurement standards.** Staff "standard adopted across teams"; Principal "technical depth research and engineering leads trust"; Staff eval postings ask for judge calibration, golden datasets and taxonomies personally. Principal reaches every target except people-management.
7. **People and business competencies rise on the management track and stop at Evaluate on the IC track.** Staff/Principal mentor (Evaluate) but do not manage (no LD-01 beyond Understand); they write business cases (LD-02 Apply/Evaluate) but the P&L and board strategy are Lead only at VP.
8. **Governance rises with accountability, not with seniority alone.** Every AI PM needs principles, privacy and regulation at Apply-level awareness (AI literacy duty), PMs own risk items for their feature (OpenAI posting), Directors/VPs accept residual risk (NIST GOVERN 2.3). Control design and programme operations (GV-07, GV-08) cap at Apply because their targets are 2 and they usually sit in legal/policy at big tech.
9. **No rung should require a competency above its prerequisites** (e.g. LLM-as-judge before RAG faithfulness evaluation; token-cost tracking before economics). The table below was checked for that and for monotonic growth along each track (APM <= PM <= Senior <= Staff <= Principal; Senior <= Group). The only planned declines are Director/VP on hands-on build skills (principle 5).

## (c) Recommended required levels

Bold cells differ from the current level. Last column is the current value in the same rung order. Every value is at or below the competency's target (checked by script).

| id | title | target | apm | pm | senior | group | staff | director | principal | vp | current (same order) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SF-01 | Statistics and probability for decisions | 3 | 2 | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| SF-02 | Data foundations and data governance | 3 | **1** | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| SF-03 | Security fundamentals | 2 | **0** | 2 | 2 | 2 | 2 | 2 | 2 | **1** | 1,2,2,2,2,2,2,2 |
| SF-04 | The AI system lifecycle | 3 | 2 | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| SF-05 | Human-AI interaction and oversight | 3 | **1** | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| SF-07 | Observability | 2 | **1** | 2 | 2 | 2 | 2 | 2 | 2 | **1** | 2,2,2,2,2,2,2,2 |
| PM-01 | Product management foundations | 3 | 2 | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| PM-02 | Product vision, strategy, positioning and market analysis | 4 | **1** | **2** | **3** | 4 | 4 | 4 | 4 | 4 | 0,1,4,4,4,4,4,4 |
| PM-04 | Business models and build, buy or partner | 3 | 0 | **1** | **2** | 3 | 3 | 3 | 3 | 3 | 0,0,0,3,3,3,3,3 |
| PM-05 | Customer discovery and research | 4 | 2 | **2** | 3 | 4 | 4 | 4 | 4 | 4 | 2,3,3,4,4,4,4,4 |
| PM-06 | Problem framing and opportunity assessment | 4 | **1** | **2** | 3 | 4 | 4 | 4 | 4 | 4 | 2,3,3,4,4,4,4,4 |
| PM-07 | AI opportunity assessment | 4 | **1** | **2** | 3 | 4 | 4 | 4 | 4 | 4 | 2,3,3,4,4,4,4,4 |
| PM-08 | AI product requirements | 4 | **2** | **2** | **3** | 4 | 4 | 4 | 4 | 4 | 0,3,4,4,4,4,4,4 |
| PM-09 | AI UX design | 3 | **1** | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 0,3,3,3,3,3,3,3 |
| PM-10 | Planning, prioritisation and delivery | 4 | 2 | **2** | 3 | 4 | 4 | 4 | 4 | 4 | 2,3,3,4,4,4,4,4 |
| PM-11 | Pilots, betas and enterprise rollout | 4 | **1** | **2** | 3 | 4 | **3** | 4 | 4 | 4 | 0,1,3,4,4,4,4,4 |
| PM-12 | AI product metrics and analytics | 4 | 2 | **2** | **3** | 4 | 4 | 4 | 4 | 4 | 2,3,4,4,4,4,4,4 |
| PM-13 | Experimentation and causal reasoning | 3 | 0 | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 0,1,3,3,3,3,3,3 |
| PM-14 | AI product economics and pricing | 4 | 0 | **2** | 3 | **3** | **3** | 4 | 4 | 4 | 0,3,3,4,4,4,4,4 |
| PM-16 | Enterprise AI product management | 3 | 0 | **1** | **2** | 3 | 3 | 3 | 3 | 3 | 0,0,3,3,3,3,3,3 |
| PM-17 | AI product and model lifecycle management | 4 | 0 | **2** | 3 | **3** | 4 | **3** | 4 | **3** | 0,0,3,4,4,4,4,4 |
| PM-18 | Stakeholder and executive communication | 4 | 2 | **2** | 3 | 4 | 4 | 4 | 4 | 4 | 2,3,3,4,4,4,4,4 |
| PM-19 | AI transformation and adoption leadership | 3 | 0 | 0 | **1** | **2** | **2** | 3 | 3 | 3 | 0,0,0,3,3,3,3,3 |
| PM-20 | Vendor and model-provider strategy | 3 | 0 | **1** | **2** | **2** | 3 | 3 | 3 | 3 | 0,0,0,3,3,3,3,3 |
| PM-21 | Product team leadership and change management | 4 | **1** | **2** | 3 | 4 | **3** | 4 | **3** | 4 | 0,1,3,4,4,4,4,4 |
| AI-01 | Python fundamentals | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-02 | Working Python | 2 | **1** | **1** | **1** | **1** | 2 | **1** | 2 | **0** | 2,2,2,2,2,2,2,2 |
| AI-03 | Git, terminal and collaboration | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-04 | Reading, reviewing and debugging code | 3 | **1** | **2** | **2** | **2** | 3 | **1** | 3 | **1** | 2,3,3,3,3,3,3,3 |
| AI-06 | HTTP and APIs | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-07 | Building APIs | 2 | **0** | **1** | **1** | **1** | 2 | **1** | 2 | **0** | 2,2,2,2,2,2,2,2 |
| AI-08 | SQL and relational databases | 2 | 2 | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-09 | NoSQL, caching and data access | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | **0** | 0,1,1,1,1,1,1,1 |
| AI-10 | Data handling in Python | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-11 | Data pipelines and platforms | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0,1,1,1,1,1,1,1 |
| AI-12 | Maths for ML (just in time) | 1 | **0** | 1 | 1 | 1 | 1 | **0** | 1 | **0** | 1,1,1,1,1,1,1,1 |
| AI-13 | Classical machine learning | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-14 | Deep learning foundations | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0,1,1,1,1,1,1,1 |
| AI-16 | NLP and transformers | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0,1,1,1,1,1,1,1 |
| AI-17 | LLM inference and behaviour | 3 | **1** | **2** | 3 | 3 | 3 | **2** | 3 | **2** | 2,3,3,3,3,3,3,3 |
| AI-18 | Model selection and adaptation choice | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **2** | 0,3,3,3,3,3,3,3 |
| AI-19 | Prompt and context engineering | 3 | 2 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 2,3,3,3,3,3,3,3 |
| AI-20 | LLM application engineering | 2 | **1** | 2 | 2 | 2 | 2 | **1** | 2 | **1** | 2,2,2,2,2,2,2,2 |
| AI-21 | Embeddings and vector search | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0,1,1,1,1,1,1,1 |
| AI-22 | RAG architecture | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 0,3,3,3,3,3,3,3 |
| AI-23 | Advanced retrieval | 1 | 0 | 0 | 0 | **0** | 1 | **0** | 1 | **0** | 0,0,0,1,1,1,1,1 |
| AI-24 | Agent fundamentals | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **2** | 0,1,3,3,3,3,3,3 |
| AI-25 | Agent orchestration and multi-agent systems | 1 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0,1,1,1,1,1,1,1 |
| AI-26 | MCP, A2A and enterprise integrations | 2 | 0 | 1 | 2 | 2 | 2 | **1** | 2 | **1** | 0,1,2,2,2,2,2,2 |
| AI-27 | Enterprise AI architecture | 1 | 0 | 0 | 1 | 1 | 1 | 1 | 1 | 1 | 0,0,1,1,1,1,1,1 |
| AI-28 | Deployment and LLMOps literacy | 2 | 0 | **1** | 2 | 2 | 2 | **1** | 2 | **1** | 0,0,2,2,2,2,2,2 |
| AI-29 | Reliability, performance and cost in production | 1 | 0 | **1** | 1 | 1 | 1 | 1 | 1 | 1 | 0,0,1,1,1,1,1,1 |
| AI-30 | Emerging capabilities | 1 | 0 | 0 | **1** | 1 | 1 | 1 | 1 | 1 | 0,0,0,1,1,1,1,1 |
| AI-31 | Directing and verifying coding agents | 3 | 2 | **2** | **2** | **2** | 3 | **2** | 3 | **1** | 2,3,3,3,3,3,3,3 |
| EV-01 | Measurement foundations | 4 | **1** | **2** | 3 | **3** | 4 | **3** | 4 | **3** | 2,3,3,4,4,4,4,4 |
| EV-02 | Statistical analysis of evaluations | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 0,3,3,3,3,3,3,3 |
| EV-03 | Evaluation strategy and design | 4 | **1** | **2** | **3** | **3** | 4 | **3** | 4 | **2** | 0,3,4,4,4,4,4,4 |
| EV-04 | Dataset and benchmark engineering | 4 | 0 | **2** | 3 | **3** | 4 | **2** | 4 | **1** | 0,3,3,4,4,4,4,4 |
| EV-05 | Human evaluation and annotation | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 0,3,3,3,3,3,3,3 |
| EV-07 | Deterministic and reference graders | 3 | **1** | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 2,3,3,3,3,3,3,3 |
| EV-08 | LLM-as-a-judge | 4 | 0 | **2** | 3 | **3** | 4 | **2** | 4 | **1** | 0,1,3,4,4,4,4,4 |
| EV-09 | RAG evaluation | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 0,3,3,3,3,3,3,3 |
| EV-10 | Agent and multi-turn evaluation | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **1** | 0,1,3,3,3,3,3,3 |
| EV-11 | Adversarial, robustness and security evaluation | 3 | 0 | 1 | **2** | **2** | 3 | **2** | 3 | **1** | 0,1,3,3,3,3,3,3 |
| EV-12 | Multimodal and high-stakes evaluation | 1 | 0 | 0 | **1** | 1 | 1 | 1 | 1 | 1 | 0,0,0,1,1,1,1,1 |
| EV-13 | Evaluation engineering | 3 | 0 | 1 | **2** | **2** | 3 | **2** | 3 | **1** | 0,1,3,3,3,3,3,3 |
| EV-14 | Failure analysis and error taxonomy | 4 | 2 | **2** | 3 | **3** | 4 | **3** | 4 | **2** | 2,3,3,4,4,4,4,4 |
| EV-15 | Production monitoring and online evaluation | 3 | 0 | **2** | 3 | 3 | 3 | **2** | 3 | **2** | 0,0,3,3,3,3,3,3 |
| EV-16 | Release decisions and evaluation governance | 4 | 0 | **2** | **3** | 4 | 4 | 4 | 4 | 4 | 0,0,4,4,4,4,4,4 |
| EV-17 | Human-AI collaboration evaluation | 3 | 0 | 1 | **2** | **2** | 3 | **2** | 3 | **2** | 0,1,3,3,3,3,3,3 |
| GV-01 | Responsible AI principles | 3 | 1 | **2** | **3** | 3 | 3 | 3 | 3 | 3 | 1,1,2,3,3,3,3,3 |
| GV-02 | Regulation, guidance and standards | 3 | **1** | 1 | 2 | 3 | 3 | 3 | 3 | 3 | 0,1,2,3,3,3,3,3 |
| GV-03 | NIST AI RMF and Generative AI Profile | 3 | 0 | **1** | 2 | **2** | 3 | 3 | 3 | 3 | 0,0,2,3,3,3,3,3 |
| GV-05 | AI risk management | 4 | 0 | **2** | 3 | **3** | **3** | 4 | 4 | 4 | 0,1,3,4,4,4,4,4 |
| GV-06 | AI impact assessments | 3 | 0 | **1** | 2 | 3 | 3 | 3 | 3 | 3 | 0,0,2,3,3,3,3,3 |
| GV-07 | Governance operating model | 2 | 0 | **1** | 2 | 2 | 2 | 2 | 2 | 2 | 0,0,2,2,2,2,2,2 |
| GV-08 | Lifecycle governance and controls | 2 | 0 | **1** | 2 | 2 | 2 | 2 | 2 | 2 | 0,0,2,2,2,2,2,2 |
| GV-09 | AI security and threat management | 3 | 0 | **1** | 2 | **2** | 3 | **2** | 3 | **2** | 0,0,2,3,3,3,3,3 |
| GV-10 | Privacy and data governance | 3 | **1** | **2** | **3** | 3 | 3 | 3 | 3 | 3 | 0,1,2,3,3,3,3,3 |
| GV-11 | Fairness and bias | 2 | 0 | **1** | 2 | 2 | 2 | 2 | 2 | 2 | 0,0,2,2,2,2,2,2 |
| GV-12 | Transparency, explainability and documentation | 3 | 0 | **2** | 2 | 3 | 3 | 3 | 3 | 3 | 0,0,2,3,3,3,3,3 |
| GV-13 | Third-party and vendor AI governance | 2 | 0 | **1** | 2 | 2 | 2 | 2 | 2 | 2 | 0,0,2,2,2,2,2,2 |
| GV-14 | AI incident and change management | 3 | 0 | **1** | 2 | 3 | 3 | 3 | 3 | 3 | 0,0,2,3,3,3,3,3 |
| GV-15 | Governance of agents | 4 | 0 | **1** | 2 | **3** | 4 | 4 | 4 | 4 | 0,0,2,4,4,4,4,4 |
| PM-22 | AI product sense and craft | 3 | 2 | **2** | 3 | 3 | 3 | 3 | 3 | 3 | 2,3,3,3,3,3,3,3 |
| SF-08 | How LLMs and agents work | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1,1,1,1,1,1,1,1 |
| LD-01 | Managing managers and product org design | 4 | 0 | 0 | 0 | **1** | 0 | **3** | **1** | 4 | 0,0,0,0,0,4,0,4 |
| LD-02 | Portfolio investment and P&L | 4 | 0 | 0 | **1** | **2** | **2** | **3** | 3 | 4 | 0,0,0,0,0,4,3,4 |
| LD-03 | Company AI product strategy and board communication | 4 | 0 | 0 | 0 | **1** | **1** | 3 | 3 | 4 | 0,0,0,0,0,3,3,4 |

Effect in numbers (competencies required at Apply or above, current -> proposed): APM 29 -> 13, PM 40 -> 52, Senior 70 -> 70, Group 73 -> 72, Staff 73 -> 74, Director 76 -> 64, Principal 75 -> 75, VP 76 -> 50. Sum of levels: Director 246 -> 205, VP 247 -> 189, Principal unchanged at 241, so the two tracks now differ.

### Rationale by group

**Shared foundations (SF).** Statistics, data foundations, lifecycle and human-AI oversight are judgement tools every rung uses, so they rise to Evaluate at Senior and stay there on both tracks. APM gets Apply on statistics and lifecycle (phase 1-2, used daily) and Understand on the rest. Security fundamentals (SF-03) and observability (SF-07) are Apply from PM (security requirements in PM-08; reading traces for evals), dropping to Understand at VP. SF-08 is Understand everywhere (its target).

**Core PM craft (PM-01, 05, 06, 07, 08, 09, 10, 12, 18, 22).** Pattern APM 1-2, PM 2, Senior 3, Group/Staff and up 4 where the target is 4. Craft standards are what Group PMs coach and Staff PMs set (GitLab GPM, Staff "frameworks adopted by peers"), so Lead starts there, not at Senior. Exceptions: PM-08 requirements is Apply at APM because the APM "show" asks for "clear specs and written documents others act on"; PM-22 product sense is Apply at APM because it is the main entry hiring filter.

**Strategy and business (PM-02, PM-04, PM-14, PM-19, PM-20, LD-02, LD-03).** Strategy: Understand at APM (knows how work fits strategy), Apply at PM (keeps the area strategy, sets OKRs), Evaluate at Senior (writes and sells a funded strategy), Lead from Group/Staff. Business models and build-buy-partner (PM-04) start at PM 1 and Senior 2, because the Senior gate is "new bets pitched to executives that won resources", which needs a business case; GitLab puts build/buy/partner leadership at Director. Economics (PM-14) is Apply at PM (cost per successful task of your feature), Evaluate at Senior/Group/Staff, Lead at Director, Principal (new lines of business) and VP. Transformation (PM-19) and provider strategy (PM-20) are org-level and peak at Evaluate from Staff/Director. LD-02 portfolio and P&L: Understand at Senior, Apply at Group/Staff, Evaluate at Director and Principal, Lead only at VP (the Director gate names the P&L as the next step). LD-03 company strategy and board: Understand at Group/Staff, Evaluate at Director/Principal, Lead at VP.

**Delivery and lifecycle (PM-11, PM-17).** Launch (PM-11) is Apply at PM because the PM "show" is "a launch with your name on it"; Lead at Group, Director, Principal (GTM narratives) and VP, Evaluate at Staff (domain IC, not GTM owner). Model lifecycle (PM-17) is Apply at PM (owns "the vendor calls" and the model upgrade of the feature), Evaluate at Senior/Group/Director/VP, Lead only on the IC track (Staff/Principal set the regression and migration standard).

**People leadership (PM-21, LD-01).** PM-21: Apply at PM because the PM "show" is leading across design, data, legal and support; Evaluate at Senior (mentors), Lead for managers (Group, Director, VP); Staff and Principal stay at Evaluate (they mentor and grow PMs but have no reports). LD-01 managing managers: Understand at Group (its gate) and Principal (Meta pairs IC7 with managers of managers), Evaluate at Director (manages managers, runs calibration), Lead at VP (builds the organisation).

**Working code and data tooling (AI-01, 02, 03, 04, 06, 07, 08, 10, 31).** No public PM ladder or AI PM posting found asks APMs or PMs to build APIs or run CI; Amazon states PM-Ts do not code; AI PM postings do ask for prototyping and personally built evals. So: APM Understand, except SQL and directing coding agents at Apply (PM-12 needs SQL; PM-06 needs throwaway prototypes). PM to Staff at Apply on Python, Git, HTTP, SQL, pandas; Working Python and Building APIs (AI-02, AI-07) stay at Understand until the IC track (Staff/Principal Apply), because they are builder skills. Code review (AI-04) and directing coding agents (AI-31) reach Evaluate only on the IC track. Director and VP drop to Understand (VP 0 on AI-02/AI-07), except Director keeps Apply on AI-31 (2026 leaders are expected to prototype).

**ML foundations (AI-12, 13, 14, 16).** Understand from PM (AI-13 Apply from PM, because PM-07 decides rules vs classical ML vs LLM). Maths for ML is 0 for Director and VP.

**LLM applications, retrieval and agents (AI-17 to AI-26).** Judgement topics (inference behaviour, model choice, prompting, RAG architecture, agent fundamentals) are Apply at PM, Evaluate at Senior/Group/Staff/Principal, Apply at Director, Understand or Apply at VP (VP keeps Apply on behaviour, model choice and agents because PM-20 provider strategy and GV-15 agent authority depend on them). Agents move to Apply at PM (they are mainstream in 2026 postings, e.g. agentic evals for a 2+ year PM). Advanced retrieval (AI-23) is IC-only. MCP building (AI-26) is Apply from Senior, Understand for Director/VP.

**Production and frontier (AI-27 to AI-30).** PM gets Understand on LLMOps and on reliability and cost (AI-28, AI-29) because PM-14 and PM-17 at Apply depend on them. Emerging capabilities (AI-30) become Understand from Senior, including VP (horizon scanning for strategy).

**Evaluation (EV).** The biggest change. APM: Understand of measurement, eval design and deterministic graders, Apply on failure analysis (reading and coding traces needs no code). PM: Apply on the whole loop (measurement, statistics of evals, eval design, datasets, labels, graders, LLM judges, RAG and agent evaluation, online monitoring, release decision), because the PM owns "the eval set" and the "show" says offline and online metrics decided a feature's fate. Senior: Evaluate (sets the ship bar, owns the eval framework), except adversarial evaluation, eval engineering and human-AI collaboration evaluation at Apply (specialist depth). Group = Senior. Staff and Principal: Lead on measurement, eval design, datasets, LLM judges and failure analysis (Staff eval postings; GitLab Principal "company-level measurement standards"). Director: Evaluate only on measurement validity, eval strategy, failure taxonomy and release governance; Apply on the engineering topics. VP: Evaluate on measurement, Lead on release governance (EV-16, executive accountability), Apply on strategy, failure taxonomy, online monitoring and human-AI benefit, Understand on the rest.

**Governance (GV).** Principles, privacy and regulation: Understand at APM (AI-literacy duty), Apply at PM (principles and privacy; regulation stays Understand at PM because legal partners own interpretation), Evaluate from Senior or Group. Risk management (GV-05): Apply at PM (owns the feature's risk items), Evaluate at Senior/Group/Staff, Lead at Director, Principal and VP (residual-risk acceptance; NIST GOVERN 2.3). Impact assessments, transparency, incidents: Understand or Apply at PM, Apply at Senior, Evaluate from Group/Staff up. Agent governance (GV-15): Understand at PM, Apply at Senior, Evaluate at Group, Lead at Staff, Director, Principal, VP (authority limits are policy). AI security (GV-09): Understand at PM, Apply at Senior/Group/Director/VP, Evaluate on the IC track. Operating model, controls, fairness, vendor governance have target 2 and sit at Apply from Senior on every track.

**Specialisation note.** The rung "also" titles include AI Security, Responsible AI and AI Evaluation variants. Their postings ask for more than the core ladder (for example "hands-on familiarity with LLM attacks" for a Principal AI Model Security PM; red teaming and RAI testing for a Responsible AI Director). Recommend an overlay per specialisation that raises the relevant pillar by one level (capped at target), rather than raising the core ladder.

## (d) Contradictions, loopholes and sequence problems in the current levels

### "Show" or "gate" text vs current required levels
1. **APM show "One AI feature or project with an evaluation you designed"** while EV-03 eval design = 0, EV-04 datasets = 0, EV-08 judges = 0 at APM. Recommendation: change the show to "an AI feature whose test set and failure analysis you built with guidance" (matches Product School's "learn the eval loop secondhand"); with the proposed levels EV-14 = 2, EV-03/EV-07 = 1.
2. **APM show "Clear specs and written documents others act on"** while PM-08 AI requirements = 0 at APM. Fixed: PM-08 = 2.
3. **APM requires building tools no APM posting asks for**: AI-07 Building APIs (FastAPI, auth, tests) = 2 and AI-02 Working Python (uv, pytest, Docker Compose, CI) = 2, while product strategy (PM-02) = 0. Contradicts "product voice" and the evidence.
4. **PM show "Offline and online metrics that decided an AI feature's fate"** while EV-15 online evaluation = 0, EV-16 release decisions = 0, PM-13 experimentation = 1 at PM. Fixed: all three at 2.
5. **PM show "A launch with your name on it"** while PM-11 pilots and rollout = 1. Fixed: 2.
6. **PM show "Leading across functions beyond engineering: design, data, legal, support"** while PM-21 = 1, GV-02 regulation = 1, GV-12 transparency = 0, PM-16 enterprise (support, SLAs) = 0. Fixed: PM-21 = 2, GV-12 = 2, PM-16 = 1.
7. **PM rung titles include "Product Manager, AI Security" and "Responsible AI / Safeguards"** while GV-09 AI security = 0, GV-05 risk = 1 and GV-06 impact = 0 at PM. Needs the specialisation overlay; core PM now gets GV-05 = 2, GV-09 and GV-06 = 1.
8. **PM is asked to Evaluate (3) almost everything it has**, including judging others' code (AI-04), eval statistics (EV-02) and discovery (PM-05), although ladders reserve judging others' work and setting the bar for Senior. A 2-5 year PM rung with Evaluate on 29 competencies is a loophole that makes Senior look identical to PM (current PM and Senior differ mostly by phase cut-off, not by level).
9. **Senior gate "new bets pitched to executives that won resources" and show "a strategy executives funded"** while PM-04 business models and build/buy/partner = 0 and LD-02 business cases = 0 at Senior. Fixed: PM-04 = 2, LD-02 = 1.
10. **Senior already at Lead (4) on strategy, requirements, metrics, eval strategy and release governance**, so nothing distinguishes Staff ("a standard adopted across teams") or Group from Senior on those. Proposed: Senior at Evaluate, Lead from Group/Staff.
11. **Group show "Product managers who report to you, hired and grown by you" and "the planning cadence for the area"** while LD-01 (which holds hiring, ladders and operating cadence) = 0 at Group. Proposed LD-01 = 1; consider moving "hiring PMs" and "area planning cadence" into PM-21/PM-10 or splitting LD-01 so Group can be required to Apply them.
12. **Group show "a product area's outcomes"** while LD-02 portfolio investment = 0. Proposed: 2.
13. **Staff gate "Company-level strategy and a multi-year vision, with a business case"** while LD-02 and LD-03 = 0 at Staff and jump straight to 3 at Principal. Proposed Staff LD-02 = 2, LD-03 = 1.
14. **Director gate "Company AI product strategy and a P&L"** while Director already requires LD-02 (P&L) at 4 and LD-03 at 3. The gate asks for what is already required at Lead. Proposed Director LD-02 = 3, VP = 4.
15. **Director and VP require the same hands-on technical and evaluation-engineering depth as Staff/Principal**: Python and building APIs at Apply, code review at Evaluate (AI-04 = 3), eval engineering at Evaluate (EV-13 = 3), LLM-judge and dataset engineering at Lead (EV-08, EV-04 = 4). No director or VP evidence asks for this; the director postings ask for evaluation design fluency and quality benchmarks, not building harnesses.
16. **Group = Staff = Director = Principal = VP on all 86 non-LD competencies.** The two tracks differ only on LD-01 to LD-03, so the IC track has no "depth" signature and the management track no "breadth" signature. Also Principal "show" "technical depth the research and engineering leads trust" is not reflected: Principal's technical requirements equal the VP's.
17. **Principal note says Meta pairs it with a manager of managers** while LD-01 = 0 for Principal and 4 for Director. Proposed Principal LD-01 = 1.
18. **Staff and Principal require PM-21 at Lead (4)** although they have no reports; their show is mentoring and recruiting, which is Evaluate. Proposed 3.
19. **VP "show" includes "A product organisation you built"** (LD-01 = 4, fine) but VP is also required at Apply on 76 competencies including Docker Compose and CI; the rung note itself says "the gate is track record", supporting a thinner requirement set.

### Sequence problems (a rung needs X but not what X depends on)
20. **PM-14 economics at PM = 3 (cost per task, token economics)** while AI-29 reliability, performance and cost (token cost tracking, prompt caching) = 0 at PM. Fixed: AI-29 = 1, PM-14 = 2.
21. **EV-09 RAG evaluation at PM = 3 (faithfulness, context relevance)** while EV-08 LLM-as-judge = 1 at PM; most RAG faithfulness metrics are LLM-judged. Also EV-03 eval design at PM = 3 with EV-08 = 1. Fixed: EV-08, EV-09, EV-03 all 2 at PM.
22. **AI-19 prompt engineering at APM = 2 ("versioning prompts against an eval set")** while EV-03 and EV-04 = 0 at APM. Proposed EV-03 = 1; the prompt competency's eval-versioning part needs at least Understand of eval sets.
23. **PM-08 requirements at PM = 3 includes security and evaluation requirements** while GV-09 AI security = 0 and EV-15 = 0 at PM. Fixed: GV-09 = 1, EV-15 = 2, SF-03 = 2.
24. **PM-07 AI opportunity assessment at PM = 3 (rules vs ML vs LLM vs agent)** while AI-24 agents = 1 and AI-18 model choice = 3: judging whether an agent is needed at Evaluate requires more than Understand of agents. Proposed PM-07 = 2, AI-24 = 2.
25. **EV-16 release decisions at Senior = 4 (Lead)** while GV-05 risk (residual-risk acceptance, which EV-16 hands to GV-05) = 3 and GV-08 controls = 2. Release Lead without risk Lead inverts the hand-off described in the summaries. Proposed Senior EV-16 = 3, Director/VP GV-05 = 4.
26. **AI-31 directing coding agents at APM = 2 ("make the agent write and run tests")** is fine only if AI-02 (pytest) is at least Understand; the proposal keeps AI-02 at 1 for APM and PM.
27. **Phase order vs rung needs.** The evidence puts online evaluation, the release call, launch and model lifecycle at the PM rung, but the roadmap teaches EV-15, EV-16, PM-17 in phase 5 and PM-11, EV-08, EV-10 in phase 4. Either the PM rung's phase cut-off must reach phase 5 for these items, or (better) split them like GV-02 already is: a phase 2-3 "for one feature" slice at Apply, and the portfolio or governance depth in phase 5.
28. **PM-20 vendor and model-provider strategy needs "a standing model watch against your own evaluation set"**, so it depends on EV-04 datasets and EV-03 design; current Group/Director/VP require it at 3 together with EV at 4, fine, but after lowering Director/VP EV mechanics the dependency holds only because EV-03 stays at 3 (Director) and 2 (VP). Keep those floors.

## Sources consulted
- GitLab Product Manager job family: https://handbook.gitlab.com/job-families/product/product-manager/
- GitLab Product Management leadership job family: https://handbook.gitlab.com/job-families/product/product-management-leadership/
- Ravi Mehta, PM competency framework: https://www.ravi-mehta.com/product-manager-roles/
- Ken Norton, Dual-track PM ladders: https://www.bringthedonuts.com/newsletter/dual-track-product-manager-ladder.html
- Lenny Rachitsky, Becoming a senior PM: https://www.lennysnewsletter.com/p/becoming-a-senior-product-manager
- Expectations by level (Google-style): https://docs.superhuman.com/@seanhorgan/web/expectations-by-level-32
- Sophia Perl, PM career levels: https://sophiaperl.substack.com/p/understanding-the-different-career
- Aced/Exponent, Group PM vs Principal PM: https://www.aced.io/blog/group-product-managers-vs-principal-product-managers
- Aakash Gupta, PM career ladder (partly paywalled): https://www.news.aakashg.com/p/the-pm-career-ladder-your-unofficial
- Intercom PM career ladder post: https://www.intercom.com/blog/evolving-your-product-management-career-ladder/
- Marily Nika, AI PM levels and tasks: https://marily.substack.com/p/ai-product-management-levels-tasks
- Product School, AI PM careers ladder: https://productschool.com/blog/job-search/ai-product-management-careers
- The Skip, PM career framework for AI: https://theskip.substack.com/p/the-pm-career-framework-for-ai-how
- Amazon PM-T interview prep: https://atoz.amazon/en-us/jobs/hiring-process/interview-prep/product-manager-technical
- Monzo, technical expectations for engineering leaders: https://monzo.com/blog/what-are-monzos-technical-expectations-for-engineering-leaders
- OpenAI PM Frontier Risks Safety: https://openai.com/careers/product-manager-frontier-risks-safety-san-francisco/
- OpenAI PM Agent Safety: https://openai.com/careers/product-manager-agent-safety-san-francisco/
- Anthropic PM Safeguards: https://www.indexventures.com/startup-jobs/anthropic/product-manager-safeguards-generalist/
- Anthropic PM Claude Code Model Performance (extract): https://www.indexventures.com/startup-jobs/anthropic/product-manager-claude-code-model-performance/
- Salesforce/Airkit Director, Responsible AI: https://jobs.accel.com/companies/airkit-2/jobs/64157634-product-management-director-sr-director-responsible-ai-rai
- ServiceNow Staff / Senior Staff AI evaluation PM (extracts): https://careers.servicenow.com/jobs/744000145459381/staff-technical-product-manager-ai-evaluation/ and https://careers.servicenow.com/jobs/744000139107863/senior-staff-product-manager-ai-evaluation-quality/
- Workato Staff PM, Evals (extract): https://www.workato.com/careers/staff-product-manager-evals-8392595002
- Level AI Director, AI Products (extract): https://www.theladders.com/job/director-ai-products-level-ai-mountain-view-ca_87106776
- Google Director, Enterprise AI Capabilities (extract): https://jobs.anitab.org/companies/google-24698/jobs/87273958-director-product-management-enterprise-ai-capabilities
- Google Group PM, Generative AI, Google Cloud (extract): https://jobs.anitab.org/companies/google-24698/jobs/88530346-group-product-manager-generative-ai-google-cloud
- Google APM intern 2027 (extract): https://google.com/about/careers/applications/jobs/results/134770032394543814-associate-product-manager-intern-summer-2027
- Microsoft Principal PM, AI Model Security (extract): https://microsoft.ai/job/principal-product-manager-ai-model-security/
- Microsoft Principal PM, Responsible AI, CoreAI (extract): https://jobs.khoslaventures.com/companies/yammer/jobs/91811887-principal-product-manager-responsible-ai-coreai
- Head of Product, AI postings (extracts): https://www.dice.com/job-detail/df04a470-adfb-4e2a-8cd3-6413e41f5c1e, https://ixdf.org/jobs/head-of-product-ai-enablement-f-m-d-berlin
- APM AI postings (extracts): https://www.foundit.in/job/associate-product-manager-phyllo-bengaluru-bangalore-40077613, https://jobera.com/job/libra-associate-product-manager-ai-2df61f64/
- Exponent, evals in PM interviews: https://www.tryexponent.com/courses/google-pm-interview/analytical/evals
- NIST AI RMF Core (GOVERN 2.3): https://airc.nist.gov/airmf-resources/airmf/5-sec-core/
- EU AI Act Art. 4 Q&A: https://digital-strategy.ec.europa.eu/en/faqs/ai-literacy-questions-answers
- IAPP AI governance skills framework, product profiles (overview only, rest gated): https://iapp.org/resources/article/ai-governance-skills-framework-profiles-product
