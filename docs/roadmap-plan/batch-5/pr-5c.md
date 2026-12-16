# Batch 5c: projects and challenges on one order (PR draft)

Status: committed on the branch `feat/roadmap-batch-5c-projects`, in code review, no PR yet.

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
- Browser checks by Claude are under Verification; the two issues they found are fixed (After the browser check).

## Tests
New `scripts/roadmap-projects-order.test.mjs` (14 at first, 17 with PO-HUBS, 22 with the synthetic hub fixture and PO-NEEDS-TIES): PO-ORDER (26 shuffles plus real data), PO-CHALLENGE, PO-NEEDS, PO-READY (40 simulated learners), PO-LINE and PO-BOARD (real components rendered), PO-SPINE (A1 geometry: full width, below the unlock card, later cards below, stations in order, filters keep order, rung maps none), PO-WIRING (source wiring plus a data-level check that ranks drive the layout). Guard: PENDING empty, `MIGRATED = ['5a','5b','5c']`, six project files guarded, kind-first order banned. `npm run build`: 506 of 506 at first; 509 of 509 after the continuation hubs; 514 of 514 at the final head (dev 492, plus 14 PO tests, plus 3 PO-HUBS, plus 1 synthetic hub fixture, plus 4 PO-NEEDS-TIES; G-4's new assertions sit inside existing tests). 5a/5b/5c files (tabs, tabs-guard, resources, projects-order) run 3 times: identical, all pass.

## Mutation proofs (each applied, tests run, file restored)
Caught: ties ordered; earliest instead of latest anchor; project not before challenge; project-anchored challenge not after its project; re-sort by id; needsFirst on array order; view.required on array order; a challenge added as a prerequisite; station cursor not moved below; station not after its unlock card; ranks reversed; line layout loses challenge items; board order reversed. One first attempt (an irrelevant tie-break edit) was not caught; I replaced it with the real "challenge as prerequisite" mutation, which was caught.

## Verification
- Implementer: unit and render tests, build, 3x runs, mutations (above).
- Claude, build: `npm run build` exit 0, 506 of 506 on the first implementation; 509 of 509 after the browser-check fixes; 514 of 514 at the final head (rerun by Claude).
- Claude, browser (desktop light): the line order is CH2, P1, CH1, M1, P2, CH3, P3, CH4, P4, CH6, CH5, M3, P5, x strictly increasing, 0 overlapping labels at 70%; keyboard ArrowLeft from P1 to CH2, End to P5, ArrowLeft to M3; board Locked column P1, M1, P2, P3, P4, M3, P5 and challenges CH2, CH1, CH3, CH4, CH6, CH5; P5's board line and panel "Locked until these are done" both start PM-07, PM-14, P2 (after fix 1); the real `buildLayout` puts P1 to P5 each below its unlock card with 0 node overlaps; after fix 2, 0 connectors cross a station and the P1 station reads station, then "Product ∥ Technical · continued after P1" with PM-22 hanging from it.
- Claude, browser (phone, dark): line and board, no page overflow (the line scrolls in its own region), same orders; no console errors on fresh loads.
- This check found the two issues fixed below.
- Unverified: whether the 1888 px line looks right at Fit zoom (left to Batch 8, as ruled); the P2 and P4 continuation hubs by eye (measured only); the Map at phone width.


## After the browser check (fixes)
1. Fix by Claude (coordinator), commit 46d760a: the project "Needs" lines were kind-first (four sites spread `missingProjects` before `missingCompetencies`, so P5 read "P2, P3, P4, PM-07"). `projectViews` now carries `missing` (the needsFirst list); lineModel, ProjectsBoard and ProjectsLine (two sites) read `v.missing`. The guard bans `missingProjects`/`missingCompetencies` in guarded views; G-4 asserts `v.missing` equals needsFirst. Mutation proofs (re-run, restored): restoring the board spread fails G-ORDER; kind-first `missing` fails G-4 twice (both fixtures).
2. Continuation hubs (ruled by ChatGPT): a station placed mid-run left the later cards connected to the hub above, so connectors ran behind the station (6 on real data: P1, P2, P4). `canvas/layout.js` now splits an interrupted run: the hub above keeps the cards before the station; a continuation hub sits 40 px below the station(s) with the label plus "continued after P1" (several consecutive stations: "P1, P2"), the same layer, parallel and ordered flags, and the original "no order among these" text. Layout only: no layer, slot or prerequisite. Real data: 3 continuation hubs (P1, P2, P4), 0 crossings, every other run keeps one hub. If a filter hides the station, the run is drawn unsplit (no station, no split). If two stations fall at the same card with no card between, there is one continuation hub, not an empty one (N stations at distinct cards give N+1 hubs).
   Tests (PO-HUBS, 3): no crossing on all real stations and every connector ends below its hub; hub counts and flags; filters (no crossing for any pillar path or rung map; continuations only follow drawn stations). Mutation proof: dropping the split fails all three. Limit: the fixture is the real parallel run (Product || Technical). No synthetic interrupted unordered run was built. A station cannot fall inside one tie slot, but a run's `ordered` flag comes from its first item, so a run that starts with a tie slot and continues into later slots of the same layer could be split; real data has none. In that case the continuation hub copies the `ordered` flag and the label, which carries the run's "no order among these" text, but no test covers it.
   A2: no existing assertion changed for this fix.

Synthetic split fixture (PO-HUBS, through the real buildLayout): a run that starts with a tie slot (A, B) and continues into ordered competencies, with P1 and P2 unlocking at the same slot and P3 at a later one. Asserts: ordered false on all three hubs, the "no order among these" disclosure kept, one continuation labelled with both P1 and P2 (as a set), N+1 = 3 hubs for 2 distinct unlock points, each competency in exactly one hub, no crossing, continuation hubs and later cards below the stations, and the sequence, project order and prerequisites unchanged by layout. Mutation proofs (each caught, files restored): continuation not copying `ordered`; label not carried; shared unlock not grouped. Test count: 18 in the file (510 in the suite). A2: no existing assertion changed.
3. Tied prerequisites (ruled by ChatGPT): no grouped Needs display is built. Instead PO-NEEDS-TIES (4 tests) is a real-data invariant: no item may have two prerequisites of the same kind in one slot (two competencies sharing a seq slot, or two projects sharing an unlock slot); a competency and a project at one slot is allowed (S2, competency first). The failure message is "X needs A and B, which share slot N with no order; a grouped Needs display is required before this data can ship." Real data has 0 ties. The implicit tie-breaks are gone: `projectPrereqsInOrder` orders by slot, then kind, nothing else (the `at.get` sequence-position tie-break is removed); `hardPrereqs` sorts by slot only. A grouped Needs display is deferred until a real tie exists, and the invariant blocks shipping one. Tests: real-data invariant; synthetic same-slot competency pair and project pair fail with the exact message; mixed kind passes with the competency first in either authored order; a real item given two competencies from a real tie slot fails; shuffled prerequisite arrays with distinct slots give identical output (30 shuffles, projects and competencies). Mutation proofs (each caught, files restored): projects left in authored order; kind order flipped; hardPrereqs left in authored order; the check blind to competencies. A2: no existing assertion changed. Test count: 22 in the file.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
