# /roadmap strict sequence validation (11 Dec 2026)

**Status: findings only. Nothing in the roadmap has been changed by this audit; every change below waits for his approval.**

## How it was run
- **Fact-check of what was already changed.** Four reviewers checked all 438 change lines from the two earlier sequence audits:
  - audit 1 (10 Dec), which is live;
  - audit 2 (11 Dec), which is in the working copy and not live.
  Each line was checked against official sources opened in the run, or against the roadmap's own quoted text.
- **Fresh scan.** Four new reviewers audited the current roadmap from scratch, without seeing earlier reports. One slice each: Foundations and Applied AI, Evaluation, Governance, Product and leadership.
- **Brief.** His strict brief: sequence and dependencies only, no curriculum expansion, official sources only. Anything not confirmed on an official page is marked UNVERIFIED.
- **Ladder dry run.** Every proposed strict prerequisite was dry-run against the career ladder before being proposed.

## Fact-check of applied changes
| Slice | Lines | Verified | Wrong | Unverified |
|---|---|---|---|---|
| Foundations and Applied AI | 172 | 157 | 9 | 6 |
| Evaluation | 111 | 100 | 7 | 4 |
| Governance | 68 | 50 | 17 | 1 |
| Product and leadership | 87 | 82 | 3 | 2 |
| **Total** | **438** | **389 (89%)** | **36** | **13** |

### Wrong: proposed fixes
| # | Change (audit) | What the evidence shows | Fix |
|---|---|---|---|
| W1 | AI-06 webhook signing and replay moved to AI-07 (audit 1) | AI-06's outcome, exercise and criterion still test signing and replay. AI-07 comes after AI-06 and never uses them | Revert: signing and replay back to AI-06 at concept level |
| W2 | AI-24 "Task decomposition" moved to AI-25 (audit 2) | The Agentic AI course has task decomposition in Module 1, which AI-24 takes; AI-25 already has its own | Keep it in AI-24; only planner-executor and replanning go to AI-25 |
| W3 | EV-07 hidden-instruction topics and emails removed (audit 1) | EV-07's exercise, criteria and outcome still grade hidden-instruction emails; AI-19 (a strict prerequisite) teaches injection | Revert: restore the topics and the five hidden-instruction emails |
| W4 | EV-09 Ragas note (both audits) | Ragas builds Noise Sensitivity with an LLM; the note omits it | Add Noise Sensitivity to the LLM-based list |
| W5 | GV-09 injection design patterns moved to GV-15 (audit 1) | GV-09's learn note and criterion still ask the learner to choose a pattern; GV-15 is a phase later | Revert to GV-09 (GV-15 still has it through its chain) |
| W6 | GV-15 recommends SF-07 (audit 1) | The exercise uses P3, which requires SF-07, and needs audit logging | Make SF-07 strict |
| W7 | PM-16 reading order (audit 2) | Follows neither the topics nor core-first | Order the readings to follow the topics |
| W8 | PM-14 business models after ROI (audit 1) | The BVP playbook puts business models first | Business models before unit economics and ROI |
| W9 | LD-02 cost attribution before the financial plan (audit 1) | Larson's article has the plan first | Already fixed by audit 2 |

### Unverified: proposed handling
- **AI-06 receiver topics in AI-07** (duplicates, fast 2xx): no AI-07 exercise uses them. Return them to AI-06 together with W1.
- **AI-21 strictly requires AI-08:** the exercise needs no SQL. Make it recommended.
- **EV-03 recommends AI-10 and AI-03:** nothing in EV-03 uses them. Remove.
- **EV-08 and EV-10 recommend EV-04, and the EV-08 "Module 2 lab" note:** the course lab pages need a login. Keep as recommended, pending the lab.
- **GV-08 "Management system cycle" first:** ISO/IEC 42001 is paid. Pending the public preview.
- **PM-11 strictly requires PM-08:** the metrics come from PM-12. Return it to recommended.

## Fresh scan: issues found (summary)
The per-slice tables, with official URLs, are in the reviewers' reports. The issues below are the ones backed by official sources or by quoted roadmap text.

**Foundations and Applied AI**
- **SF-01:**
  - The StatQuest reading note puts p-values before hypothesis testing. statquest.org lists hypothesis testing first.
  - The core resource is listed third, so its readings should be reordered.
- **AI-13:** Google's Classification module states linear and logistic regression as its prerequisites. Read the DLAI Course 1 week 3 material before it.
- **AI-07:** the FastAPI reading note skips Dependencies, but Security is built on `Depends`.
- **AI-17:**
  - The note still assigns the KV-cache lesson, although KV cache moved to AI-16.
  - The exercise calls the Claude API before "Accessing Claude with the API" is assigned. Move that existing section into AI-17.
- **AI-24:** LangGraph Modules 2, 3 and 5 are cited before any LangGraph introduction. Move "Agent frameworks" before "State and persistence".
- **AI-16:** "How MLPs store facts" (3Blue1Brown chapter 7) should come after Attention (chapter 6).
- **AI-02:** virtual environments should come before uv.
- **SF-02:** GDPR Article 5 is cited by a topic that comes before it.
- **SF-07:** OpenTelemetry concepts should come before the Langfuse guide.
- **Dependencies:**
  - AI-20 should strictly require AI-17; its own note says "see AI-17".
  - SF-04 should recommend SF-08.
  - Flag only: coding-agent use starts before AI-31.

**Evaluation**
- **EV-07:**
  - Promptfoo assertions are used before its install and configuration pages. Read those first.
  - The tree still cites cosine similarity.
- **EV-02 and EV-04:** the golden set's size is fixed before power analysis is taught. Lighter fix: EV-04's "Set size" points to EV-02.
- **EV-03:** put the Anthropic intro course first in its reading list.
- **Dependencies:**
  - EV-10 should strictly require EV-08; the reviewer cited three official course orders.
  - EV-12 should strictly require EV-16.
  - EV-03 → AI-22 breaks the Associate PM rung, so it stays recommended.
  - Not a loop: EV-01's phase-3 extension is self-reported, and the app does not block on it.

**Governance**
- **GV-15:** risk assessment and the IMDA framework should come before the authority policy. IMDA's first step is "assess and bound the risks upfront".
- **GV-02:** deployer duties belong to the phase-5 block.
- **GV-08:** key AI controls should come before control mapping and testing.
- **GV-14:** the tabletop should come last.
- **GV-07:** operating-model patterns should come before decision rights.
- **Reading lists:** GV-09, GV-10 and GV-12 should follow their trees.
- **Dependencies:**
  - GV-07 should strictly require GV-02.
  - GV-14 should recommend GV-15, GV-10 and GV-08.
  - GV-01 should recommend SF-08.
  - GV-10 → AI-22 breaks the Associate PM rung. Reword part 2 as "once P2 is built", as GV-07 already does.
- **Accuracy:** "contestability" does not appear in AI RMF 1.0, so GV-01's citation for it is wrong.

**Product and leadership**
- **Project gating:**
  - P5 opens before PM-04, PM-16, PM-17, PM-19 and PM-20, which it draws on.
  - P1 opens before AI-31, which teaches the coding agent its build relies on.
- **PM-11:**
  - The go or no-go report should come straight after pilot monitoring; GitHub's pilot guide has that order.
  - Its second "Launch messaging" belongs inside go-to-market.
- **PM-14:**
  - Business models come before ROI (the same as W8).
  - Input and output tokens come before discounts.
- **PM-06:** several solutions come before assumption mapping, as in Torres' opportunity solution tree.
- **PM-08:** behaviour specification should come before the design review.
- **PM-09:** usability testing should come before the design audit, and agent controls next to agent UX.
- **PM-10:** delivery methods come first, as in Shape Up's table of contents.
- **PM-05:** interview snapshots belong under synthesis, as in Torres' customer interviews article.
- **PM-16:** SOC 2 and ISO should come before the security questionnaire, and tenant lifecycle before onboarding.
- **PM-17:** deprecation and migration should come before regression evaluation.
- **PM-20:** open-weight should come first, and price trends before negotiation.
- **PM-13:** sample size before test design. Logic only; the Udacity outline does not settle it.
- **Citations:**
  - PM-04: the Wardley chapter citation is wrong.
  - PM-07: should cite Generative AI for Everyone Week 3, not Week 2.
  - PM-02: uses the Wardley map tool before its method.
- **Dependencies:**
  - PM-17 should strictly require EV-13.
  - PM-05 should recommend SF-05.
  - PM-18 should recommend GV-03.
  - LD-03 → LD-01 breaks the Staff rung, so it stays recommended.

## Scores (1 to 10, average of the four slices)
| Area | Score | Why |
|---|---|---|
| Overall learning sequence | 7 | Phase architecture and the main chains are right; the defects are local |
| Prerequisite correctness | 7 | Strict links that should exist: AI-20 → AI-17, EV-10 → EV-08, GV-07 → GV-02, GV-15 → SF-07, PM-17 → EV-13; P1 and P5 under-gated |
| Resource ordering | 6.5 | Several reading lists do not follow their own trees or the official module order |
| Topic ordering | 7 | Decisions and reviews placed after what they gate (PM-11, GV-08, GV-14, GV-15) |
| Skill progression | 8 | Concept, build, operate, govern progression is coherent in every pillar |
| Tool introduction | 7 | Promptfoo, Langfuse, LangGraph and uv each appear before their concept or setup |
| Practical project placement | 7 | P2 to P4 are well placed; P1 and P5 open too early |
| Cross-pillar dependencies | 7.5 | Mostly right; a few links are only soft |

**Verdict: partially correct.** The structure is sound, not flawed. About 60 local ordering and dependency fixes are needed, plus 36 corrections to earlier audit changes.
