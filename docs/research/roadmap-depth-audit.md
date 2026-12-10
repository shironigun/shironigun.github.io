# /roadmap depth audit (10 Dec 2026)

His question: is the roadmap going too deep? The target is an AI product manager who decides, specifies and reviews, with evaluation as the specialism, while AI agents write the code. Built the same day through `src/content/roadmap/overrides.json`.

## Finding
Yes, in two places, both caused by one rule. The Applied AI pillar promised work "without depending on a coding agent", and about 40 exercises in the Applied AI and evaluation pillars said "write the core logic yourself; a coding agent may produce boilerplate only". That rule made the roadmap train an AI engineer: packaging and wheels, Docker images, a NumPy network, FastAPI test suites, token-exchange proofs, harness code written by hand. It also contradicted his own product voice: he decides and reviews, agents write the code. Governance had the second problem: six competencies at Lead level (operating models, committees, control testing, literacy programmes) is governance-officer depth, and the ladder research found no governance PM postings at Group PM level.

Breadth was not the problem. The map's topic trees (roadmap.sh-level detail) stay: knowing a topic exists is cheap. Depth is the target level and the hours.

## Rule now
- A coding agent may write the code from his spec. He writes the spec, the test cases and expected results, reviews every change and explains each part. Where a number matters he checks one case by hand.
- Kept unaided on purpose, because they are the review skill itself: CS50P weeks 0 to 4 (enough to read code fluently), typing Git commands (AI-03), finding planted bugs without AI (AI-04), writing SQL (AI-08, PM-12).
- Security is recognition and specification: know what an IDOR is, spot where a feature could have one, and write the acceptance criterion that rules it out. Testing systems is not the goal.

## Changes
| Area | Before | After |
|---|---|---|
| Total | 3,066 h, 35-54 months | 2,634 h, 30-47 months at 13-20 h a week |
| Applied AI | 939 h | 617 h. Python 30 h; Working Python 20 h (run, read and fix a project, not build packages); Building APIs 12 h (specify and review); Deep learning 10 h at Understand; Deployment 18 h (eval gate, canary, rollback; Docker optional); RAG and agents 40 h each; enterprise architecture is design only |
| Evaluation | 490 h | 434 h; same levels, agent writes the harness code, hand checks added |
| Governance | 432 h | 387 h. Operating model, lifecycle controls and implementation from Lead to Evaluate; ISO/IEC 42001 to Understand (5 h); colleague-walkthrough and training-delivery criteria removed |
| Security | GV-09 raised to Lead with HTB AI Red Teamer recommended | GV-09 back to Evaluate (24 h), no red-teaming course. SF-03 adds common web vulnerabilities (IDOR and the OWASP Top 10) at recognition level with PortSwigger's free IDOR page. HTB stays optional only: AI Red Teamer in EV-11, the IDOR sections of CPTS Web Attacks in SF-03 |
| Statistics | 76 h | 60 h; the hand-worked interval stays |
| Ladder | AI PM rung 1,511 h | 1,207 h; Associate PM 763 h to 575 h |

## Kept, with reasons
- Statistics at Evaluate: evaluation work depends on it.
- Evaluation at its levels: it is the specialism, and his testing background makes it the fastest route to credibility.
- Product management untouched: it is the centre.
- Governance of agents (GV-15) and AI risk management (GV-05) stay at Lead: the product owns those risks.

## Still open
- 2,634 h is still two and a half years or more. The ladder is the real plan: AI PM needs about 1,200 h.
- Done 10 Dec 2026: the overrides were folded into `curriculum.json`, which is now the source of truth; the private fragments are retired.

## Second pass (10 Dec, same day)
His feedback: IDOR was only an example, read the intent; re-audit everything for overkill and weak areas; add interactive visual sources. An independent re-audit ([roadmap-depth-reaudit.md](roadmap-depth-reaudit.md)) checked the roadmap against 2025-2026 AI PM postings and hiring commentary.

**Built:**
- Security as vulnerability classes, not one example: SF-03 covers every class in the OWASP Top 10:2025 and the API Security Top 10:2023 at recognition level (spot it in a spec, write the requirement that rules it out), with PortSwigger's topic index and Hacksplaining as visual sources. LLM and agent classes stay in GV-09 and EV-11; offensive courses stay optional.
- Overkill cut (specify and review instead of build): AI-02, AI-04, AI-06, AI-08, AI-12, AI-16 (to Understand), AI-20, AI-21 (Understand), AI-22, AI-24, AI-25 (Understand), AI-26, AI-27 (Understand), AI-28, AI-29 (Understand), SF-01, SF-06. Governance to practitioner depth: GV-07 and GV-08 to Apply, GV-16 to Understand, GV-13 to Apply, trims to GV-03, GV-05 and GV-14. PM-19 to Evaluate. AI-31 back to Evaluate (the Lead level added in the first pass was not supported).
- Gaps filled: a new competency PM-22 AI product sense and craft (Evaluate, 28 h, phase 2), which also holds interview and portfolio practice; prototype-led discovery in PM-06; behaviour specification in PM-08; usability testing, design critique and agent controls in PM-09; positioning and forward-deployed work in PM-11; SSO and SCIM in PM-16; a cost-estimation drill in SF-06.
- Visual sources: 98 free interactive or animated sources from three research passes (AI and LLMs, foundations and security, product, evaluation and governance), every URL fetched on 10 Dec. A new Visual group in the competency Learn tab (up to three, free only) and a Visual box in the topic panel.

**Merges (same day, his call: "do not care about saved progress"):** SF-06 AI unit economics merged into PM-14 (44 h), GV-16 governance programme and AI literacy into GV-07 (15 h), and GV-04 ISO/IEC 42001 into GV-08 (18 h). Each absorbing competency took the merged one's key outcomes, criteria and exercise step; overlapping topics nest under the matching topic instead of duplicating it. Old links and saved notes point to the new home. 91 competencies became 88. Interview readiness went into PM-22 rather than a competency of its own.

**Result:** 3,066 h before today, 2,414 h now (27-43 months at 13-20 h a week). Associate PM rung 763 h to 528 h; AI PM rung 1,511 h to 1,130 h. 91 competencies.

**Still weak, no good source found:** interactive material for discovery, prioritisation, strategy, stakeholder communication and LLM-judge or agent evaluation; 28 competencies have no visual source. The hour figures are judgement, not measurement.

## Third pass: foundations, security, balance (10 Dec, same day)

His questions: why is statistics in the foundation and so long, should the foundation not be programming fundamentals, and is it a starter package at all; PortSwigger and the security section still felt like overkill; audit again from every angle.

Research: AI PM course syllabi (Udemy, Amity, Techademy, NextGen Product Manager, UpskillsAcademy) open with AI foundations (what LLMs are, how they work, where they fail) or PM foundations, never with statistics. Practitioner guides on PM statistics agree on working literacy for reading tests and evals, not a statistics course. OWASP SAMM (Education and Guidance) says security training for product managers is role-specific: the OWASP Top 10 at a high level, security requirements, threat modelling and defect tracking, not hands-on labs.

- **The foundation had no AI in it.** Programming fundamentals were already there (Python, Git, HTTP and APIs, SQL: about 70 h). What was missing was the subject itself: an AI PM roadmap opened with three months of Python, statistics and SQL. New SF-08 How LLMs and agents work (12 h, Understand, phase 1): tokens and next-token prediction, training stages, the context window, why answers vary and get invented, what makes an agent, with three visual explorers; AI-17 now builds on it.
- **Statistics moved to phase 2, just in time** for metrics (PM-12), classical ML and evaluation statistics, and cut from 48 h to 24 h at Understand first: distributions and statistics-in-Python topics removed (a coding agent runs the numbers; he checks them), the hand-computed interval criterion dropped, OpenIntro narrowed to chapters 1, 2, 5, 6 and sections 3.2 and 3.4.
- **Working Python (AI-02) moved to phase 2** and lost iterators, decorators, async and packaging internals.
- **Security:** PortSwigger (three entries), both Hack The Box paths and pip-audit removed from the roadmap entirely. SF-03 18 h (supply chain is already taught in AI-31), the vulnerability-class criterion asks for the five classes that matter most rather than all twenty; GV-09 18 h, 8 threats instead of 12, NIST adversarial taxonomy and MITRE ATLAS dropped; EV-11 20 h, threat model and risk catalogue topics dropped (GV-09 owns them), five metamorphic tests instead of ten, and its last no-AI rule replaced with "specify; an agent may write; you review". Real security study is now about 56 h of 2,358.
- **Balance:** phase 2 had grown to 612 h and 25 competencies (7 to 11 months in one phase). Security, privacy and regulation (SF-03, GV-10, GV-02) moved to phase 3, whose focus already named them: phase 2 is 546 h, phase 3 541 h. Associate PM keeps SF-03 at Understand through the ladder.
- **Topic maps sized to hours:** HTTP caching and API-client testing (AI-06, 8 h), transactions, indexes and scaling (AI-08, 20 h) and regular expressions (AI-01) removed.
- **Kept, with reasons:** the three deliberate no-AI holdouts (Git in AI-03, debugging in AI-04, timed SQL in AI-08): you cannot verify an agent's query or diff you could not write. "Check by hand" steps in evaluation competencies stay: they are how you verify agent-written code. GV-02 regulation (92 topic nodes) and GV-15 governance of agents (38 h) are the next candidates if the map still feels heavy.

Totals: 2,405 to 2,358 h, 27 to 42 months; phase 1 291 h to 236 h (2 to 4 months).
