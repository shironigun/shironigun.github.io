# Batch 7a: calmer wording (PR draft)

Status: committed on `feat/roadmap-batch-7-calmer-panels` (af486c3; review fix f9b0a03). PR #43 open into dev; approved for PR creation at f9b0a03; merge review pending. Plan: `design.md` (rulings and amendments). Before/after: `purposes-7a.md`, `before-after.md`. Frozen before-text and pins: `frozen.json`. 7b (the panel) is a separate PR.

## What it does
- **START and resolution purposes.** The 14 resolution placements (7 new STARTs and 7 displaced resources) form one unique list. 10 purposes are rewritten for the position they now sit in; 4 already read as START purposes and are untouched. The three START purposes that began "Consult" (PM-08, PM-10, PM-20) are in the 14 and were rewritten once. Every identified fact is kept; no fact, number or entity was added; nothing was lengthened to reach a word count. The change is made in `docs/roadmap-plan/spec/seq-PM.txt` (the PURPOSE column) and `curriculum.json` is regenerated with `scripts/roadmap-apply-spec.mjs --write`; `--check` reports unchanged.
- **Today funnel.** Cumulative, six stages: Learn complete, Exercise done, Criteria met, Evidence added, Demonstrated, Validated. Unlocked is gone. Each stage counts only competencies that reached it and every earlier stage, so no stage is larger than the one before. Validated needs the real `validated` status and is shown as "(of Demonstrated)"; it never adds to Demonstrated. Subtitle: "Not a job-readiness measure." The progress model is unchanged (this is a view).
- **Tiles.** Learn complete, Demonstrated and Validated read the same funnel counts. Validated reads "N of M demonstrated" and says it is already counted in Demonstrated.
- **Wording.** Weekly pace says time logged is activity, not progress. A logged session reads "Session logged: ...". Demonstrated and Validated events were already named.
- **Ladder.** The rung line reads "Competencies demonstrated: N of M" at the three visible sites and the aria-label.
- **Topic empty state.** A topic with no mapped resource shows exactly "No resources currently mapped to this topic."

## Disclosures
- **14, not 17.** The plan's 17 double-counted the three START "Consult" purposes. Unique list: 14; rewritten 10, unchanged 4 (PM-07, PM-16, PM-17, PM-18 STARTs, which already read as START purposes).
- **PM-08 START stays at 9 words.** It was already one of the 67 short purposes. The only 10-to-20 exception, pinned.
- **Ladder wording is not the ruled string.** The ruling asked for "Learn units completed: N of M". The number is competencies demonstrated (`readiness().met`), not Learn units, so that label would misstate it. I used "Competencies demonstrated: N of M". Changing the label to the ruled string is one line per site, but the number would then need to change to units completed, which is a metric change outside 7a. Needs a ruling.
- **Topic empty state does not reach the nine.** The nine topics with no resource of their own inherit the competency's core resources and list them under "Taught as part of ...". No topic of 4,868 resolves empty, so the new sentence is unreachable on today's data (the render test makes one empty on purpose). Showing it on the nine would contradict the resources listed under them, so I stopped there. Their ids and structure are unchanged.
- **Tile versus matrix (fixed by Claude in verification).** The implementer's first build counted a Demonstrated competency only if its criteria ticks and evidence were still complete, so a criterion reworded after demonstration dropped it from the Today tile while the header, matrix and ladder still counted it (shown by a probe on SF-08: header 1, funnel 0). A stored Demonstrated status was only grantable after the exercise, every criterion and evidence (`CompetencyDetail.jsx` `canDemonstrate`), so the funnel now counts it as having reached those stages, the way `stepsOf` already counts Learn and Exercise from the status. The Demonstrated stage now equals the figure used elsewhere (test asserts equality, not "never above"); new test TX-FUNNEL-AGREES covers the reworded-criterion case. Mutation: dropping the status implication fails 2 tests.
- **Layout touch.** Two new tiles broke the row fill, so Next move is `c6` (new class) and Weekly pace is full width. 7b owns the real layout.
- **Recent activity.** Only the session line gained an event name. There is no exercise-done or project-milestone event in the data (the stored date is a status stamp), so none was invented.
- **Updated on purpose.** `scripts/fixtures/batch2-protected-hashes.json` (curriculum hash and learn-entries hash; note updated), `T-PROGRESS` in `roadmap-batch2.test.mjs` (no START purpose reads "Consult"), and `P9` in `roadmap-progress.test.mjs` (the new funnel).
- Not done, as ruled: no exercise, criteria, outcome, topic, order, prerequisite or layout change; no 6b.

## Tests
`scripts/roadmap-text.test.mjs` (20 tests: 18 from the implementer, TX-FUNNEL-AGREES added in verification, TX-TODAY-LEARN-TILE added in review; in the `npm test` list) with `scripts/lib/text-entry.jsx` (real Today, Ladder and Topic renders): frozen file intact; unique 14 inventory with the three double-reason entries; 10 to 20 words (one pinned short); every fact kept and no content word added beyond the listed position verbs; the four untouched STARTs; no START "Consult"; the 52 + 9 non-START Consult purposes and the 67 short purposes pinned by placement and hash; order, proof-model, structure and resource hashes unchanged; no dash in changed and new copy only; funnel names, cumulative counts on seven seeded random progresses, subset and non-increasing, Validated only from the real status; real renders of tiles, funnel, activity, Ladder and topic; the nine topics keep their ids.

## Mutation proofs (each applied, tests run, file restored; all 19 caught)
Invented number in a purpose; dropped entity (RICE); dropped fact; 9-word purpose; 21-word purpose; "Consult when" on a START; an edited pinned short purpose; an edited non-START Consult purpose; an exercise word changed; a placement order swapped; funnel stage that rises; Validated counted outside Demonstrated; Validated from a reviewer name alone; Unlocked back in; em dash in new Today copy; em dash in a rewritten purpose; old Ladder wording at one site; changed topic sentence; Validated tile missing the subset note.

## Verification
- **Implementer (run):** the new test file 3 times; `npm run build` (dist removed first, one build): `npm run build` passed at the first build, before the verification and review fixes (550/550 tests, vite build, prerender, SEO check; RoadmapRoute chunk 2,404.00 kB raw and 615.79 kB gzip against 2,401.39 kB and 616.34 kB after 6a, so about +2.6 kB raw and no gzip growth); browser at 1400 px and 375 px, dark mode (Today tiles, funnel, weekly pace); `roadmap-apply-spec --check` unchanged.
- **Claude (16 Dec 2026):** `rm -rf dist; npm run build` 551 of 551 (552 after the review fix). Browser, desktop light: the Today tiles read Learn complete, Demonstrated, Validated ("of 0 demonstrated ... Already counted in Demonstrated."); the funnel shows the six stages, "Validated (of Demonstrated)" and "Not a job-readiness measure."; Weekly pace reads "Time logged is activity, not progress."; the layout fills its rows. The Ladder cards carry "Competencies demonstrated: N of M" in their accessible names (8 rungs), no old wording left. AI-26 "Roots" shows "Taught as part of 'Client features'" with its inherited resources, so the empty-state sentence correctly does not appear. Phone light: nothing past 375 px except the 5a matrix filter, which is a deliberate horizontal scroller (carried to 7b, where the audit rules out chip carousels on phones). Probe of the funnel on real logic found the tile-versus-header gap above, fixed.
- **Claude (not run):** progress states with real ticks in the browser (only fresh state was viewed); the Ladder rung detail opened by hand.
- **Unverified:** light mode; the Ladder and topic pages in a real browser (covered by render tests); the reviewer's confirmation of the fact inventory; the owner's approval.

## For the owner report
- The four STARTs left unchanged (PM-07, PM-16, PM-17, PM-18).
- The nine topics (AI-06, AI-09, AI-19, AI-25, AI-26 Roots, AI-30, AI-31, GV-07 Governance metrics, PM-22): unchanged, inherit the competency's resources.
- The 67 short purposes: pinned, unchanged.
- The Ladder wording ruling above, and the topic-sentence ruling above.
- No fact was dropped; nothing is on the veto register for deletion.
- 6b deferred.

## Review fix
- **Learn complete tile.** The subtitle read "Reading and units done. Not yet shown.", but Learn complete also counts a Learn recorded by the `learned` flag or a stored status with units still unticked. It now reads "Learn recorded complete. On its own, this is not Demonstrated." The reviewer proposed "Not yet demonstrated"; it was not used because the tile counts every Learn-complete competency, including Demonstrated ones (the funnel is cumulative), so that sentence would misdescribe them. New test TX-TODAY-LEARN-TILE renders a learner with Learn recorded and units unticked: counted, no claim that units are done, no claim that the counted ones are undemonstrated. Mutation: restoring the old sentence fails 2 tests. Build 552 of 552.

## Review rulings (7a code review, external reviewer, 16 Dec 2026)
Recorded in 8b; they were given in the review but not written here at the time.
- **Ladder wording:** "Competencies demonstrated: N of M" approved, as a correction to the earlier "Learn units completed" ruling.
- **Topic empty state:** approved. The nine topics with no resource of their own show their competency's resources, not "No resources currently mapped".
- **Funnel:** counting a stored Demonstrated status at the earlier stages approved.
- **Learn tile:** the reviewer required a change and proposed "Not yet demonstrated". The re-review accepted "Learn recorded complete. On its own, this is not Demonstrated." instead, because the Learn stage is cumulative and includes competencies already Demonstrated.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
