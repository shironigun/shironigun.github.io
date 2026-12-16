# Batch 2 before and after (15 Dec 2026)

What the generator (`scripts/roadmap-apply-spec.mjs --write`) changed. "Before" is the Batch 1 `curriculum.json` (`origin/dev`), "after" is this branch. Decisions are in `decision-register.md`, recorded as decided by the external reviewer under the owner's delegation, not owner-approved.

## Counts

| Item | Before | After |
|---|---|---|
| Placements in Learn lists (86 spec competencies) | 569 | 545 (START 86, PRACTISE 194, DEEPEN 108, REFERENCE 157) |
| Learn entries after merging the ladder and practice content | 584 | 560 |
| Resources in `curriculum.json` | 544 | 537 (17 retired, 10 added); 551 once the 14 ladder and practice resources are merged |
| Resources with sections | 0 | 59 resources, 145 section keys (locked in `unit-keys.lock.json`) |
| Learning units | not defined | 535 active, 102 supplementary |
| Hard prerequisite links (86 spec competencies) | 215 | 175 |
| Recommended links | 113 | 153 |
| Topic links to resources | 1,835 | 1,810 (25 removed with the retired resources) |
| Competencies per phase 1 to 6 | 12, 22, 21, 16, 10, 5 | 13, 22, 21, 14, 11, 5 |
| Phase hours 1 to 6 (competencies plus projects) | 211, 505, 550, 498, 203, 152 | 229, 505, 562, 402, 269, 152 (merged total with practice and ladder: 2,222) |

Arrays: 40 hard links downgraded to recommended, the pair AI-18>PM-17 removed, and AI-01>AI-10 added as hard (capability, high confidence, the wording in the register). AI-02>AI-10 stays recommended. 215 - 40 - 1 + 1 = 175; 113 + 40 = 153.

## Phases and projects

- Phase moves: SF-03 3 to 1, PM-13 4 to 3, EV-13 4 to 5 (its `levels` key 4 becomes 5).
- **P4 moves from phase 4 to phase 5** and keeps its EV-13 relationship. P1, P2, P3 and P5 are unchanged. Consequence: no phase holds two parallel projects, so the projects line has no branch, P4 follows M3's halt in phase 5, and the line is 1,816 wide with practice on (it was 1,778). The projects-layout baseline fixture and nine layout tests were updated for this; the rule "a project cannot require, recommend or demonstrate a competency from a later phase" is now one function with its own regression test.
- Layer and rank are set for all 86 competencies (layers 6, 36, 14, 30 across the four stages). `visualDecision` is set on the 10 competencies with no visual placement.

## Resources

- Retired (17), ticks archived by the Batch 1 mechanism: ab-test-simulator-cuth, aced-ai-pm-interview-questions, aced-product-sense-interview, learnui-portfolio-case-study, prepfully-meta-product-sense-with-ai, and the 12 topic-verdict removals (including book-ddia and microsoft-rai-transparency-report-2026 under owner decision 4). The full list is `evidence.json` `meta.retiredResourceIds`.
- Added (10, all `status: current`, `verified: 2026-12-15`, `cost: free`, `why` verbatim from `new-resource-why.md`, mitre-atlas is `doc`): graphrag-visualization-guide, temporal-docs, owasp-genai-red-teaming-manual-v1, mlflow-agent-tracing, uk-public-sector-ai-governance-operating-model, nist-privacy-framework-11, mitre-atlas, svpg-product-management-introduction, vector-principles-in-action, govuk-ai-ready-data-guidance.
- Unit rule R3 audit: 14 whole merges, 2 partial, 15 splits (proposal-r2.md section 1, unit-spot-check-2026-12-15.md). online-wardley-maps is merged on the spec text only: its source check is incomplete (recorded in `section-keys.json`).
- Nine placements carry the NIST draft-successor note. The litellm-fallbacks section has the spec's own section URL.

## What changes for a learner (progress implications)

- **31 competencies change their START**, which is the resource the app treats as core. The Learn step is derived as: marked learned, or every core resource ticked, or status at least resources-done. A learner who ticked only the old core resource keeps the tick (nothing is moved or deleted) but no longer gets the Learn step from it; `learned` is not set to hide this. Ticking the new START completes it. The 31 are listed with old and new resource in `scripts/fixtures/start-changes.json` and covered by tests A to G in `scripts/roadmap-batch2.test.mjs`. Batch 3 and 4 define the new completion rule; if the UI makes this look like lost work, treat it as a known migration effect.
- Ticks on the 17 retired resources move to `archived.resources` and come back if a resource returns.
- A new learner is now offered 11 starting points, not 9: GV-03 and PM-05 have no hard prerequisite after the downgrades.
- Three START purposes read "Consult when" or "Consult for" (PM-08, PM-10, PM-20) and 14 START RESOLUTION placements keep text that explains the swap; they are rewritten in Batch 7.

## Known gaps, kept visible

- 35 downgrades have no benefit line. They are acknowledged records in `scripts/fixtures/acknowledged-benefits.json`; a new, changed or stale entry fails the build. Five have a benefit line from the spec reason.
- Nine topics have no resource left (AI-06 Python HTTP clients, AI-09 Data models and storage, AI-19 Context files, AI-25 Tracing across agents, AI-26 Roots, AI-30 Synthetic data, AI-31 Skills and extensions, GV-07 Governance metrics, PM-22 Portfolio case study). They stay empty in Batch 2 and go on the content follow-up list.
- D-VERDICT-SPLIT (the 81/26 header against 75/33 expanded) stays unresolved.

## Notes from code review (15 Dec 2026)

- `migrateLegacyException` is a tested helper, not a migration that ran: dev had no legacy `ownerAcceptance` records, so nothing was migrated in this batch. The legacy field is rejected by V-REF and V-PREREQ from now on.
- The reference tier cap is 5, the largest list in the reviewed curriculum, with no headroom.
