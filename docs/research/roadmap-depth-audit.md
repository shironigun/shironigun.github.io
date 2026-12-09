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
- The private fragments still hold the old depth; fold the overrides in on the main machine.
