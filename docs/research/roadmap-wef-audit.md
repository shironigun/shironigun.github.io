# /roadmap audit against the WEF Future of Jobs Report 2027 (10 Dec 2026)

The whole roadmap and ladder, checked against the report (read from the PDF; page numbers are the report's own). **Status: built 10 Dec** (see the last section). It lists the findings and the changes made.

**Caveat first.** The report surveys employers across all jobs and 28 industries. It says which skills grow in general, not what an AI product manager needs. It can confirm or challenge the direction; it cannot replace the job-posting research behind the ladder ([levels](roadmap-ladder-levels.md), [postings](roadmap-ladder-postings.md)).

## What the report says (the parts that matter here)
| Finding | Page |
|---|---|
| Core skills 2027: AI literacy 53%, AI, automation and data application 52%, agility and resilience 46%, analytical and systems thinking 45%, creative thinking 42%, leadership 39%, curiosity 39%, collaboration 39% ... programming 13% | 37 (Fig. 3.3) |
| Fastest-rising skills to 2032 (net): AI literacy +77, AI and data application +75, cybersecurity and networks +63, technological literacy +58, agility +57, creative thinking +55, analytical and systems thinking +53 ... programming +12, the lowest technology skill; 24% of employers expect programming use to fall | 43 (Fig. 3.6), 7 |
| Seven of the ten leading core skills are non-technical | 7 |
| Growing roles combine three or more skill groups (over half of them, against 14% of declining roles) | 7 |
| Employers already hire "agent product managers" and "evaluation writers" | 93 |
| Software testers -16% by 2032, and the computer role employers see furthest towards AI automation | 22, 96 |
| Testers sit close to fast-growing roles today (related roles grow 18% on average; four in ten are close and fast-growing), but have fewer close pathways by 2032 than now | 70-75 |
| University degrees as a skills signal fell to 23% of employers, about half the 2023 level; non-traditional pathways 35% | 7 |
| Product managers: modest growth, mid-table | 23 (Fig. 2.2) |

## Findings against the roadmap
1. **The direction holds.** AI literacy and applying AI lead every list, and the report names agent product managers and evaluation writers as roles employers already hire. The roadmap's centre (AI product management with evaluation as the specialism) matches.
2. **Applied AI is the largest pillar (939 h, 35%) and about 520 h of it is hand-coding and ML building** (Python 133 h, SQL 55 h, APIs, classical and deep ML). The report rates programming the slowest-rising technology skill, and his own rule is product voice: he decides and AI agents write the code. Directing and verifying coding agents (AI-31) has only 25 h. This is the biggest imbalance.
3. **Security is under-weighted for its trend** (cybersecurity third-fastest-rising, the largest net-jobs technology trend, paired with AI by 46% of AI-led employers). See the [security brainstorm](../roadmap-security-brainstorm.md).
4. **Human skills are implicit, not taught.** Creative thinking, analytical and systems thinking, and curiosity appear in no competency's title, outcomes or topics. Leadership and influence appear in three (PM-18, PM-20, PM-21). They are among the hardest to hire.
5. **Evidence over credentials is confirmed.** Degrees matter less, portfolios and demonstrated skill more: the roadmap's "Demonstrated" rule and projects fit.
6. **Timing matters.** The move out of testing is easier now than in 2032. The first two ladder rungs (Associate PM, AI PM) are the urgent ones; Director-level material can wait.
7. **Statistics (SF-01, 76 h) is not a contradiction.** Mathematical and statistical thinking ranks low overall (+28), but evaluation work depends on it (EV-02). Keep it, scoped to evaluation.
8. **Governance (432 h, 16%) fits "business ethics and governance" (+38) and "quality and risk management" (+41)**, both mid-table. No case from this report to grow it beyond security.

## Proposed changes (for his decision)
- Cut hand-coding depth in Applied AI, for example Python fundamentals from 91 h to about 40 h, aiming at reading code and prototyping with agents. Move the saved hours to AI-31 (directing and verifying coding agents) and to security.
- Make security a thread across pillars (EV-11, GV-09, SF-03 practice), per the security brainstorm.
- Add creative and systems thinking as topics and criteria inside existing competencies (PM-06 problem framing, PM-07 opportunity assessment, EV-14 failure analysis), not as new competencies.
- On the ladder: mark Associate PM and AI PM as the near-term targets, and note the WEF tester pathway finding on those rungs.

## What was built (10 Dec)
- Python fundamentals 91 h to 65 h, not 40 h: the Applied AI pillar promises work without a coding agent, so the course stays and the problem-set load drops. AI-31 25 h to 40 h, up to Lead.
- Security thread (revised the same day, see [the depth audit](roadmap-depth-audit.md)): GV-09 to Lead (36 h) with HTB AI Red Teamer, reverted; HTB AI Red Teamer optional in EV-11; CPTS web modules optional in SF-03.
- Creative and systems thinking in PM-06 and PM-07. EV-14 was left alone: failure analysis already asks for root causes across a pipeline.
- Ladder: Near term tag and WEF note on Associate PM and AI PM; AI security title variants; the report added to the sources.
- 11 Dec: every ladder rung now shows three or four of the report's skills with their core, rising and hard-to-hire figures (pp. 37, 43, 50), matched to what the rung owns. The matching is the roadmap's; the report does not rank skills by level.
