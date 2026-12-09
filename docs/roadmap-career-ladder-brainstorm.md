# /roadmap: career ladder brainstorm (open, 10 Dec 2026)

Hand-off note for continuing this design in a new session. Nothing here is built yet; the next step is the open question at the end.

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

## Next steps after he answers
1. Research (factual, cited, dated): tech-giant PM levelling (Google, Meta, Microsoft, Amazon, Apple; levels.fyi equivalences), real job postings at each rung for AI PM, AI evaluation and AI governance roles, and the titles used at each rung.
2. Draft the ladder: rungs, equivalent titles, the learn half (roadmap slice) and the show half (experience and evidence), concise.
3. Write the design down for his approval before any change to the app or data.
