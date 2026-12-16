# Batch 5c: projects and challenges on one order (PR draft)

Status: DRAFT. Implementation is in the working tree, uncommitted.

## A2 inventory: every existing assertion that changes

Method: I read the assertion bodies (not titles) of `roadmap-projects-all-items`, `roadmap-projects-layout`, `roadmap-transit-p0`, then ran the 5c source against the unedited tests to find every failure the inventory had missed. Honest disclosure: I ran the suite before editing any test, to find the real set. I edited no test until this list was written. Four entries below (G-4 x2, T8-3, TL-19 width) were NOT predicted by the reading; the run found them.

Classes: (a) expected order from `practicalOrder`, (b) keyboard/navigation from the new order, (c) geometry that must stay, (d) unrelated.

| Test | Assertion | Class | Reason | Change |
|---|---|---|---|---|
| all-items TL-01 | `chs.map(id)` equals CH1..CH6 | (a) | challenges now come in rank order | new literal `CH2,CH1,CH3,CH4,CH6,CH5` |
| all-items TL-11 | line/board order literal | (a)/(b) | the order itself | new literal `CH2,P1,CH1,M1,P2,CH3,P3,CH4,P4,CH6,CH5,M3,P5`; stale comment about P4 and M3 fixed |
| layout L-1 | M1 is before P1 | (a) | M1 unlocks after P1's station in phase 2 | M1 is after P1 and CH1, before the next phase stop |
| transit-p0 TL-23 | first item M1; Home goes to M1; ArrowLeft from P1 goes to M1 | (b) | first item is now CH2 | M1 becomes CH2 in those four literals; End, ArrowRight and the null cases unchanged |
| transit-p0 TL-19 | `live1.width === 1816` | (c) risk | the literal width follows the item order (kinds differ in width). No overlap failed: every overlap, inside-the-line and baseline assertion before it passed | width literal becomes 1888; DISCLOSED, see below |
| p1p5-guard G-4 (x2 fixtures) | view model deep-equals baseline | (a) | new `rank` field; `required`, `missingCompetencies` now in prerequisite order | `rank` stripped, lists compared as sets to the baseline and pinned to hand-written new order |
| challenges T8-3 | source needle `idx.majors.filter` in MapView and canvas/layout | (d) | the same "majors only" filter is now `mapProjects`, which excludes minis | needle replaced by `mapProjects`; majors-only behaviour asserted on the output |

Unchanged and passing as-is (c)/(d): TL-02..TL-10, TL-12..TL-17, TL-C, PT-09, L-2..L-7, TL-18, TL-20..TL-22, TL-24..TL-30, and every test in roadmap-progress, -edits, -practice, -release-switch, -tabs, -resources.

No assertion is weakened or removed. Expected values are hand-written, not derived from the code.

## What it does
- `sequence.js`: `challengeOrder` (latest anchor), `practicalOrder` (phase, anchor slot, project before challenge; ties share a group), `projectPrereqsInOrder`.
- `logic.js`: lazy `idx.practSeq`; views and challenge items carry `rank`; `missingPrereqs`, `required`, `nextProject`, `projectsOf` follow the new lists; `practicalItems` places by rank (no sort, `KIND_RANK` removed).
- Line, board, project panel, Map spine and Map grid read it. The Map spine places each major as a full-width station after the card that unlocks it (S1).
- Challenges never become prerequisites or affect status.

## Disclosures
- `projectsLayout.layout` keeps its signature; it reads `rank` from the items. A caller that omits ranks gets a broken line, which PO-WIRING covers.
- Live line width at 100% is 1888 (was 1816). Overlap, baseline (switch off) and geometry checks all pass unchanged.
- The Map grid project row now lists majors in project order (same result on real data).
- Not touched: the dev server was running during work; browser checks not run (below).

## Tests
New `scripts/roadmap-projects-order.test.mjs` (14): PO-ORDER (26 shuffles plus real data), PO-CHALLENGE, PO-NEEDS, PO-READY (40 simulated learners), PO-LINE and PO-BOARD (real components rendered), PO-SPINE (A1 geometry: full width, below the unlock card, later cards below, stations in order, filters keep order, rung maps none), PO-WIRING (source wiring plus a data-level check that ranks drive the layout). Guard: PENDING empty, `MIGRATED = ['5a','5b','5c']`, six project files guarded, kind-first order banned. `npm run build`: 506 of 506 pass. 5a/5b/5c files (tabs, tabs-guard, resources, projects-order) run 3 times: identical, all pass.

## Mutation proofs (each applied, tests run, file restored)
Caught: ties ordered; earliest instead of latest anchor; project not before challenge; project-anchored challenge not after its project; re-sort by id; needsFirst on array order; view.required on array order; a challenge added as a prerequisite; station cursor not moved below; station not after its unlock card; ranks reversed; line layout loses challenge items; board order reversed. One first attempt (an irrelevant tie-break edit) was not caught; I replaced it with the real "challenge as prerequisite" mutation, which was caught.

## Verification
- Implementer: unit and render tests, build, 3x runs, mutations (above).
- Claude browser check: NOT RUN. Still to do: Projects line and board at phone and desktop width, light and dark; Map spine stations; project panel.
- Unverified: visual quality of the full-width stations among side cards; whether 1888 px Fit zoom looks right.

