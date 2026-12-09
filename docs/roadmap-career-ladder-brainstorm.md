# /roadmap: career ladder (built, 10 Dec 2026)

Hand-off note for continuing this design in a new session. Nothing here is built yet. Shape decided, research done ([levels](research/roadmap-ladder-levels.md), [postings](research/roadmap-ladder-postings.md), all sources accessed 9 Dec 2026). The draft ladder below waits for his approval.

## Context
- The hidden `/roadmap` route (see `src/roadmap/` and `src/content/roadmap/curriculum.json`, v1.3) is a learning roadmap for becoming an AI Product Manager with four pillars: AI Product Management (Lead), Applied AI (Apply to Evaluate), AI Evaluation & Reliability (Lead), AI Governance (implementation lead). Shared Foundations sit under them.
- It is organised by six dependency phases, and each competency rises through Understand, Apply, Evaluate, Lead (L1 to L4).
- Decision on 10 Dec 2026: all five governance competencies stay at Lead (GV-05, GV-07, GV-08, GV-15, GV-16). No change needed; they already are.
- The audit material (`docs/private/roadmap/audit3/`, research reports and the data fragments) is git-ignored and exists only on the main machine.

## The request (his words, 10 Dec 2026)

> keep all at lead, and man there will be different stages to this, right, after a specfic set of skills tools, experience, or in sjprt completing the roadmap, i will be applicable for next designations matching to each other, so this has to go at director level from absolutely nothing then trainee, then associate, then lead, and keep going
>
> you know what I mean right?
>
> so we have to research against that first everything should be factual based, and every new designation or levle you can say, should be according to industry level standrards, tech giants follow and ask for in their related positions,
>
> in this way, i will be able to analyaze that how much and what exactyl i have to learn to start seeing myself at a different deisgnation
>
> dont jumpt to implementation straight forward, brainstorm this idea, emphasize improvise it more and more, make ut concrete and concise, and only keep what's necessory, complimentory, rather then building a library, but courses wont change that much but as we are going to add direcotr or head level as well so some things can be added,
>
> its not a 3 or 5 year plan anymore, its going to atleast dirctor level
>
> and every level will have clear topics, tools, or basially roadmap section, so current section will have clear distribution based on designation
>
> and at any next level, ther ecan be multiple titles that can be achieveable, like the job remain the same but there are multiple top matching designation titles, so keep that in mind and show multiple under a main title

## The response so far (Claude, brainstorming stage)

Understanding: turn the roadmap into a career ladder from zero to at least Director. Each rung is a real job level, defined from what tech giants publish in levelling guides and job postings, with several equivalent titles under one main title (for example Senior AI PM / Senior PM, Generative AI / AI Product Lead). Each rung owns a clear slice of the roadmap (topics, tools, resources), so he can see exactly what stands between him and any rung. Courses stay mostly the same; Director and Head levels add some leadership, organisation and portfolio material, not a library.

Two findings that shape it:
1. The roadmap already climbs, but by skill, not by job. Phases are dependency layers; phase 3 is not "Associate PM". Rungs must be built from job-level evidence, not relabelled phases.
2. Learning alone cannot carry anyone past the middle rungs. Real ladders gate seniority on scope and track record (years, shipped products, size of decisions, people led). So each rung needs two halves: what to learn (from the roadmap) and what to show at work (experience and evidence).

## Open question: the ladder's shape above Senior

Tech giants fork above Senior PM:
- Management: Group PM, then Director, then VP or Head of AI Product.
- Individual contributor: Staff or Principal PM, with Director-level pay and influence but no reports. His evaluation and governance depth fits this lane unusually well.

Options:
- **A. One spine to Director through management.** The Principal lane appears only as alternative titles. Simpler, but blurs two different jobs.
- **B. The spine to Director plus a visible Principal lane from Senior up**, each with its own gate. A little more to build, but it is how the companies he will be measured against actually level people. **Claude's recommendation.**

## Decisions (10 Dec 2026, his answers)
- **Shape: B.** One spine to Director through management, plus a visible Staff/Principal lane from Senior up. Each lane has its own gate.
- **Top rung: VP / Head of AI Product**, one rung above Director. Its learn half will be thin; the gate is mostly track record.
- **Bottom rung: Associate PM (APM).** No Trainee rung; everything before APM is Shared Foundations, not a job title.

## What the research changed
1. **No official map exists.** No company publishes PM levels; the equivalences come from levels.fyi, postings, practitioner write-ups and Blind, and they disagree at Senior (Google L5 or L6, Meta IC5 or IC6). The ladder shows level codes as "commonly mapped", never as fact.
2. **Years overlap; scope separates.** Postings ask 4 to 10 years for the same Group PM title. Each rung is therefore defined by what you own, with years as a range.
3. **Evaluation and governance are specialisms, not ladders.** Real postings exist for eval PMs from PM to Senior Staff and for responsible-AI PMs from PM to Director (mainly Salesforce and governance vendors). None for either at APM, no eval-titled Director, and at big tech governance leadership sits in legal or policy. So they appear as title variants on the AI PM ladder, not as separate ladders.
4. **Standards are rarely asked for.** No big-tech responsible-AI or safety PM posting found names the EU AI Act, NIST AI RMF or ISO/IEC 42001; vendors and fintech do. IAPP AIGP is only ever "a plus".
5. **"Principal" clashes.** Microsoft and Amazon call the Staff rung "Principal". The ladder notes it.
6. **The current roadmap tops out around Senior to Staff.** Its L4 "Lead" (set standards, guide others) is what Senior and Staff postings ask for. Group PM, Director and VP need a few new leadership competencies; most of their gate is experience.

## Draft ladder
Level codes: Google / Meta / Microsoft / Amazon. YoE is total years, from postings.

| # | Main title | Also titled | Commonly mapped | YoE | Owns |
|---|---|---|---|---|---|
| 0 | Foundations (not a job) | | | | Phase 1 |
| 1 | Associate PM | Associate AI PM, Rotational PM | L3 / IC3 / 59 / L4 | 0-2 | Features, under guidance |
| 2 | AI Product Manager | PM II; PM, GenAI; PM, AI Quality / Evaluations; PM, Responsible AI / Safeguards | L4 / IC4 / 59-62 / L5 | 2-5 | A feature area, end to end |
| 3 | Senior AI PM | Sr PM, GenAI; Sr PM, AI Evals / Eval Quality; Sr PM, Responsible AI / Model Safety | L5-6 / IC5-6 / 63-64 / L6 | 5-8 | A whole product or framework, multi-quarter |
| 4m | Group PM, AI | Lead PM, Product Lead, Principal Group PM (MS), Senior Manager PM (Amazon) | L6-7 / M1-M2 / 66-67 / L7 | 8-12 | A product area and a team of PMs |
| 4i | Staff AI PM | Staff PM, AI Evaluation; Principal PM (MS, Amazon) | L6 / IC6 / 65-66 / L7 | 7-10 | A domain across 3-5 teams, no reports |
| 5m | Director, AI Product | Director of PM, GenAI; Director PM, Responsible AI | L8 / D1 / 66-67 (eng band; sources conflict) / L8 | 10+, managing managers | A portfolio and its business outcome |
| 5i | Principal AI PM | Senior Staff PM, AI Evaluation & Quality; Principal PM, Responsible AI | L7 / IC7 / 67 / L7 top | 10-12+ | Company-level problems, multi-product platforms |
| 6 | VP / Head of AI Product | Head of AI Product, Head of Product (AI), Senior Director | L9? / VP / CVP / VP | 12+, 5+ managing people | Company AI product strategy and P&L |

Equivalence, from Meta's pairing (IC6 = M1, IC7 = M2, IC8 = D1): Staff = Group PM; Principal = a senior Group PM managing managers, one step short of Director. The research report rounds Principal to Director; Meta's own pairing does not. A Distinguished/Partner IC rung exists only at Microsoft (Partner PM, 68-69), so it is a note, not a rung.

### The learn half: no new matrix
Each competency already has a target (L1-L4) and a phase. A rung's requirement is a rule, not 87 x 9 hand-set cells:
> Superseded on 10 Dec 2026: the phase-based rule below was replaced by a researched matrix (`docs/research/roadmap-leveling.md`).

- **APM:** phases 1-2 at Apply (L2), or the target if lower. **No governance** except GV-01 principles at Understand (L1): no APM posting in any family asks for it.
- **AI PM:** phases 1-3 at up to Evaluate (L3); phase 4 at Understand (L1). Governance only at Understand (GV-01, GV-02, GV-05, GV-10), deeper only for the Responsible AI title variant.
- **Senior:** phases 1-5 at up to L3, plus L4 on the anchors Senior postings name: PM-02 strategy, PM-08 requirements, PM-12 metrics, EV-03 eval strategy, EV-16 release decisions, GV-05 risk.
- **Staff / Group PM:** the whole current roadmap at its targets (it ends here).
- **Principal / Director / VP:** the whole roadmap, plus the new competencies below.
A handful of overrides where postings disagree with the rule. Each rung then shows "X of Y competencies at required level" against his progress.

### New material (only above Senior, four competencies, not a library)
- **LD-01 Hiring, coaching and growing PMs** (Group PM): first reports.
- **LD-02 Managing managers and org design** (Director): the gate every source names.
- **LD-03 Portfolio, investment and P&L** (Director, VP): budgets, business cases, owning the outcome.
- **LD-04 Board and executive narrative for AI** (VP): extends PM-18 and PM-19.
PM-04 build, buy or partner and PM-20 vendor strategy rise to L4 at Director. Resources: one or two each, picked during the build.

### The show half: per rung, three lines
Each rung lists the evidence promotions are decided on (from the research): APM, shipped features and one AI project with an eval. PM, a launch with your name on it, offline and online metrics. Senior, a strategy executives funded, impact across teams. Staff, a standard adopted across teams (for example eval-driven development). Group PM, PMs you hired and grew. Principal, a company-level platform or standard. Director, managers who report to you, a portfolio result. VP, the company's AI product strategy and P&L.

## Uncomfortable truths
- **Finishing the roadmap does not make anyone a Director.** It covers the learn half up to Staff. From Senior up, the gate is the show half: years, scope, people. The ladder will say so on each rung.
- **The roadmap overweights standards** relative to what product postings ask for (finding 4). On 10 Dec he chose to cut only what research does not support: the three paid ISO standards went (see decisions.md). Hours and Lead levels unchanged; governance depth is now placed by rung instead.
- **His likely fastest lane is IC (Staff, Principal) in evaluation.** Eval PM postings run all the way to Senior Staff, and his roadmap is deepest there. Governance tops out at Director, mostly outside big tech.

## Next steps
1. Done 10 Dec: he agreed lower rungs need not touch every area (governance starts thin), and approved evidence-based governance trims.
2. Then: add `ladder` (rungs, titles, codes, YoE, owns, show, rule) and four LD competencies to `curriculum.json`, a Ladder view in `src/roadmap/`, and a "required at rung" chip on each competency. Record the decision in `docs/decisions.md`.

## Built (10 Dec 2026)
Shipped to the session branch as the Ladder view. Changes from the draft above: three leadership competencies, not four (hiring and coaching is PM-21); Senior asks GV-05 at L3, not L4, and governance up to L2 otherwise; PM-04 and PM-20 do not rise above their L3 target at Director (LD-02 covers portfolio decisions). See the site guide and decisions.md.

## Earlier next steps (kept for history)
1. Research (factual, cited, dated): tech-giant PM levelling (Google, Meta, Microsoft, Amazon, Apple; levels.fyi equivalences), real job postings at each rung for AI PM, AI evaluation and AI governance roles, and the titles used at each rung.
2. Draft the ladder: rungs, equivalent titles, the learn half (roadmap slice) and the show half (experience and evidence), concise.
3. Write the design down for his approval before any change to the app or data.
