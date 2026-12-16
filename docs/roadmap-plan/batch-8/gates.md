# Batch 8b: release gate matrix

One row for each line of the cross-tab acceptance list in [roadmap-audit-2026-12-14-tabs-final.md](../roadmap-audit-2026-12-14-tabs-final.md) (section "Cross-tab acceptance checks (release gates)"): 4 order checks, 7 progress checks, 3 wording checks and 6 scenarios. The statement is copied word for word from the audit. A test is named by its file and its ID; test IDs are not unique across files, so the file always comes first. Rows marked `new` were added in Batch 8b to close a gap. The guard test `scripts/roadmap-release-gates.test.mjs` (ruling B8-7) fails if any named file is missing from the `npm test` list, if a named ID is not a registered `test(...)` call in that file, or if one of the 20 lines is missing here.

How to read the proof column: `file`: `ID`, `ID`; the next file after a semicolon.

## Order
| Statement | Proving tests | Existing or new | Notes |
|---|---|---|---|
| one sequence engine; | `scripts/roadmap-sequence-engine.test.mjs`: `S-REAL`, `S-DET`; `scripts/roadmap-tabs.test.mjs`: `TAB-NEXT`, `TAB-ENGINE`; `scripts/roadmap-tabs-guard.test.mjs`: `G-ORDER`; `scripts/roadmap-projects-order.test.mjs`: `PO-WIRING` | existing | `TAB-NEXT` proves Today reads one `nextUp` result and the old recommender is gone; `G-ORDER` proves the views use the shared model. |
| no view sorts by file order, A–Z, dependents, recency or its own priority; | `scripts/roadmap-tabs-guard.test.mjs`: `G-ORDER`; `scripts/roadmap-sequence-engine.test.mjs`: `S-TIE`; `scripts/roadmap-tabs.test.mjs`: `TAB-ORDER`, `TAB-FOCUS`, `TAB-DEPENDENTS`; `scripts/roadmap-projects-order.test.mjs`: `PO-ORDER`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-ORDER` | existing | Shuffled copies of the data give the same order; the source guard fails on a sort, a dependents rank, the old recommender or focus in insertion order. |
| filtering or switching layout never changes the relative order; | `scripts/roadmap-tabs.test.mjs`: `TAB-FILTER`, `TAB-LAYOUT`, `TAB-SPINE-Y`; `scripts/roadmap-sequence-engine.test.mjs`: `S-FILTER`; `scripts/roadmap-projects-order.test.mjs`: `PO-SPINE`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-FILTER`; `scripts/roadmap-gates.test.mjs`: `GATE-LAYOUT` | existing, plus one new | `GATE-LAYOUT` adds the real grid markup against the spine and the canvas layout's hubs. |
| "Needs X first" is identical everywhere. | `scripts/roadmap-tabs.test.mjs`: `TAB-NEEDS`, `TAB-READY`; `scripts/roadmap-sequence-engine.test.mjs`: `S-PREREQ`; `scripts/roadmap-projects-order.test.mjs`: `PO-NEEDS` | existing | One list (`needsFirst`) is read by `isLocked`, `lockReason`, the panels and Next up. |

## Progress
| Statement | Proving tests | Existing or new | Notes |
|---|---|---|---|
| a learning unit has one identity; | `scripts/roadmap-model.test.mjs`: `T-UNITS`; `scripts/roadmap-units.test.mjs`: `U-LEARN`; `scripts/roadmap-sequence-engine.test.mjs`: `S-RES` | existing | Shared placements are one unit; one resource has one place in the first-encounter order. |
| ticking it updates every view that shows it; | `scripts/roadmap-units.test.mjs`: `U-LEARN`, `U-STORE`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-UNITS`, `TAB-RES-STATUS` | existing | The shared unit updates both competencies and their stored status; the table, map and detail counts read one reader. The browser run (scenario 1 below) covers the live screens. |
| one section never completes its siblings; | `scripts/roadmap-units.test.mjs`: `U-INDEP`, `U-LEGACY`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-UNITS` | existing | A whole-resource tick on a sectioned resource completes no section. |
| Learn = all Start here and Practise units; | `scripts/roadmap-units.test.mjs`: `U-LEARN`, `U-NOTE`, `U-ORDER` | existing | Also re-derived from the raw learn lines after every simulated action (`scripts/roadmap-sim.test.mjs`: `SIM-20261216`). |
| Deepen and Reference never block anything; | `scripts/roadmap-units.test.mjs`: `U-LEARN`; `scripts/roadmap-sim.test.mjs`: `SIM-20261216`, `SIM-7`, `SIM-424242` | existing, plus new | `U-LEARN` shows all four positions and only two count. The simulation ticks Deepen and Reference units and asserts that nothing locked or ready changes. |
| a resource tick never completes a topic, exercise, competency or project; | `scripts/roadmap-units.test.mjs`: `U-STATUS`, `U-LEGACY`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-STATUS`; `scripts/roadmap-sim.test.mjs`: `SIM-20261216`, `SIM-7`, `SIM-424242` | existing, plus new | A unit tick may complete Learn and raise the status to resources-done, never more. The simulation asserts this after every unit tick. |
| every count, bar, funnel and matrix uses the same calculation. | `scripts/roadmap-gates.test.mjs`: `GATE-CALC`; `scripts/roadmap-text.test.mjs`: `TX-FUNNEL-CUMULATIVE`, `TX-FUNNEL-AGREES`, `TX-TODAY`; `scripts/roadmap-tabs.test.mjs`: `TAB-MATRIX`; `scripts/roadmap-progress.test.mjs`: `P9`; `scripts/roadmap-sim.test.mjs`: `SIM-20261216` | new, plus existing | Gap confirmed: no earlier test compared the header, tile, funnel, matrix and Ladder to each other. `GATE-CALC` does, on 8 random progresses and in the real markup, against an independent count (`scripts/lib/independent.mjs`). The Toolbar and Sidebar are not rendered; their source is checked to call the same `pillarProgress`. |

## Wording
| Statement | Proving tests | Existing or new | Notes |
|---|---|---|---|
| parallel stages look parallel; | `scripts/roadmap-sequence-engine.test.mjs`: `S-REAL`, `S-TIE`; `scripts/roadmap-tabs.test.mjs`: `TAB-RUNS`; `scripts/roadmap-projects-order.test.mjs`: `PO-HUBS`, `PO-BOARD`; `scripts/roadmap-gates.test.mjs`: `GATE-LAYOUT` | existing, partial | These prove the parallel and "no order among these" flags reach each hub and card. How it looks on screen is not automated: it is the carried "P2 and P4 hubs by eye" check below. |
| each "Why?" opens the right decision record; | `scripts/roadmap-evidence.test.mjs`: `EV-WIRING`, `EV-COVER`, `EV-ANCHOR` | existing | `EV-WIRING` renders each "Why?" row and checks it shows the record of the item it is listed under. Opening it by click is not in the built-app script. |
| no view claims career or job readiness from learning alone. | `scripts/roadmap-gates.test.mjs`: `GATE-NOCLAIM`; `scripts/roadmap-text.test.mjs`: `TX-TODAY` | new, plus existing | Gap confirmed. `GATE-NOCLAIM` renders every screen (more than 600 pages, several progress states) and scans for readiness claims outside the disclaimers, and checks the disclaimers are still there. |

## Scenarios
Each scenario has automated tests and a built-app run. The built-app result is recorded by running `scripts/qa-roadmap-gates.browser.js` against `npm run build` and `vite preview`, at 1280 and 375 px, light and dark (ruling B8-9). The record for each run holds the build commit, browser, viewport, the action sequence, the expected and observed DOM values, and pass or fail.

| Statement | Proving tests | Existing or new | Built-app result |
|---|---|---|---|
| tick a shared unit, and every view updates; | `scripts/roadmap-units.test.mjs`: `U-LEARN`, `U-STORE`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-UNITS`; `scripts/roadmap-sim.test.mjs`: `SIM-20261216` | existing, plus new | PASS in all 4 runs. The shared section (`zp-agent-tool-call`, full tool call) ticked in the resource panel: sections 0 → 1 of 2; AI-24 and SF-08 Learn 0/4 → 1/4, both boxes ticked; Resources table Done 1/2; header and Today tiles unchanged (one unit of four completes no Learn step). |
| tick one FAQ section, and the others stay open; | `scripts/roadmap-units.test.mjs`: `U-INDEP`; `scripts/roadmap-sequence-engine.test.mjs`: `S-RES`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-UNITS` | existing | PASS in all 4 runs. Seeing Theory: one section ticked, the other 3 unchanged, the resource not done. |
| finish all units, skip the exercise: Learn is done, Demonstrated isn't; | `scripts/roadmap-tabs.test.mjs`: `TAB-MATRIX`; `scripts/roadmap-resources.test.mjs`: `TAB-RES-STATUS`; `scripts/roadmap-units.test.mjs`: `U-STATUS`; `scripts/roadmap-text.test.mjs`: `TX-TODAY-LEARN-TILE` | existing | PASS in all 4 runs. SF-01's 6 Start here and Practise units ticked: the steps read Learn done; Exercise, Criteria, Evidence and Demonstrated to do. Learn complete tile +1; Demonstrated tile and header unchanged. |
| filter to one pillar, and the order is unchanged; | `scripts/roadmap-tabs.test.mjs`: `TAB-FILTER`, `TAB-SPINE-Y`; `scripts/roadmap-sequence-engine.test.mjs`: `S-FILTER`; `scripts/roadmap-projects-order.test.mjs`: `PO-SPINE`; `scripts/roadmap-sim.test.mjs`: `SIM-20261216` | existing, plus new | PASS in all 4 runs. Product shows 23 (20 PM plus LD-01 to LD-03, which carry pillar PM; the sidebar says 0/23), in the same order as unfiltered. |
| switch Map layouts, and order, status and exceptions match; | `scripts/roadmap-gates.test.mjs`: `GATE-LAYOUT`; `scripts/roadmap-tabs.test.mjs`: `TAB-LAYOUT` | new, plus existing | PASS in all 4 runs. All 89 competencies read from both layouts (the canvas swept top to bottom, as React Flow draws only what is in view): order equal in every pillar, every status equal, exceptions equal (77 locked, 1 held). Back to the grid through Display, "the list layout" (on a phone through Show navigator first): grid unchanged. |
| import an old backup, and old whole-resource ticks are **not** spread across new sections. | `scripts/roadmap-units.test.mjs`: `U-LEGACY`, `U-IDEMPOTENT`; `scripts/roadmap-migration.test.mjs`: `T-M3c`, `MIG-UNITS`; `scripts/roadmap-rg1.test.mjs`: `RG1-RESTORE` | existing | PASS in all 4 runs. A schema 3 backup with Seeing Theory ticked whole: 0 of 4 sections ticked, the legacy tick kept, no unit keys written, the note "You ticked this whole resource before it was split into sections..." shown, header 0. |

Notes on the scenarios:
- "FAQ section" is the audit's example. No real resource has a section keyed `faq`, so the automated tests use real sectioned resources (Seeing Theory in `U-INDEP`) and a hand-written `faq` section (`S-RES`). The built-app script picks the first real sectioned resource.
- Scenario 3 has two parts in the tests: the matrix cell reads learned 1, demonstrated 0 (`TAB-MATRIX`), and a unit tick never reaches exercise-done (`TAB-RES-STATUS`).

## Carried and other built-app checks
These are not on the 20-line list. They are carried from earlier batches (design.md section 2) or required by ruling B8-9. None can be proved by a test in Node.

| Check | Why it cannot be a test | Result |
|---|---|---|
| Projects line at Fit zoom: the live line is 1888 px wide at 100% (carried from 5c as "Map fit zoom at 1888 px") | It is a judgement of how a wide line looks at the Fit zoom | PASS. 1920 x 1000: Fit picks 97%, all 13 items CH2 to P5 on screen, no scroll arrow, no overlapping labels, phases 1 to 6 labelled. 1280 x 800: Fit stops at its 70% readable floor (`ZOOM.fitMin`, by design), so the end of the line scrolls behind a visible arrow; order kept, no overlaps. Observation for the owner: under about 1400 px wide, Fit cannot show the whole line. |
| P2 and P4 continuation hubs, by eye | `PO-HUBS` measures that no connector crosses a station; whether it reads well is by eye | PASS (1280 x 800, light, 80%). P2: the checkpoint band sits on the spine; "Applied · continued after P2" sits below and feeds AI-18. P4: the band sits on the spine; the dashed "Evaluation ∥ Governance · continued after P4" hub feeds both parallel sides (EV-15 right, a Governance card left). No connector runs behind a band other than the spine. |
| Map at phone width (375 px) | Geometry is measured by `TL-18` to `TL-30` in `scripts/roadmap-transit-p0.test.mjs`; the look is by eye | PASS, light and dark. Fits at 29% with the bottom tab bar and the collapsed "Focus, phases and filters" drawer; page width 375; no console errors. Observation for the owner: the toolbar icons and map zoom buttons are 32 x 32 px (meets WCAG 2.5.8 AA, 24 px; under the 44 px the panels use; not in 7b's scope). |
| Follow Next up for 15 real clicks, recording the DOM figures after each | A real click path through the built app | PASS in all 4 runs. 1280 light, per click (step, action, header Demonstrated, funnel): SF-04 s0 unit 0 [1,0,0,0,0,0]; s1 exercise 0 [1,1,0,0,0,0]; s2 criterion x5 0, the 5th [1,1,1,0,0,0]; s3 evidence 0 [1,1,1,1,0,0]; s4 Mark as Demonstrated 1 [1,1,1,1,1,0]; SF-08 s0 unit x4 1, the 4th [2,1,1,1,1,0]; s1 exercise 1 [2,2,1,1,1,0]; s2 criterion 1 [2,2,1,1,1,0]. The header, the Today tile, funnel stage 5 and the matrix total agreed after every click; only Mark as Demonstrated moved them. |
| RG-1 recovery in the built app: an older (schema 3, no units) copy plus a units shadow, reload: the recovery toast appears once and the ticks persist after a second reload | Needs a real reload and real storage; the store paths are in `scripts/roadmap-rg1.test.mjs` | PASS in all 4 runs. After the first load: the recovery toast seen once, the copy repaired to schema 4, both ticks kept (and in the shadow). After a second load: no toast, both ticks still there. Two real tabs (Claude, after the four runs, on the same build): tab A on /roadmap holding 2 unit ticks, tab B on /about. B writes a schema 3 copy with no units: A shows the recovery toast once and stores schema 4 with both ticks (and in the shadow). B then writes a schema 5 copy: A shows the newer toast, a later change in A leaves the schema 5 copy byte-identical, and the banner reads "Your latest changes are not saved anywhere yet." |

## Built-app run record (Claude, 16 Dec 2026)
- **Build:** 8b on dev 5c71ca9 (uncommitted at the time), `rm -rf dist && npm run build` 598 of 598, `vite preview` on port 4174, bundle `index-B87doLqH.js`. Carried checks: dev 5c71ca9 built the same way (586 of 586); 8b changes only the Topic panel.
- **Browser:** the in-app browser (Chromium 156), device pixel ratio 1, a fresh origin with no GitHub sync. Script: `scripts/qa-roadmap-gates.browser.js`, loaded with `begin`, `runAll`, `finish`.
- **Runs, all 8 checks passing in each:** 1280 x 800 light (the pane was resized during the run, so scenarios 5 to RG-1 ran at 1381 px wide, still light); 1280 x 800 dark; 375 x 812 light; 375 x 812 dark. The theme was set explicitly, because with no saved theme the pane re-synced the page to dark mid-run once.
- **Script corrections by Claude against the live DOM** (the agent wrote it from the JSX):
  - S1 read the Resources row with a text pattern the table does not use; it now reads the Done button's label, and a check it cannot read fails instead of passing.
  - S1 now also records Today before and after.
  - S4 counted only PM-xx as Product; LD-01 to LD-03 carry pillar PM.
  - S5 compared 1 node; it now sweeps the whole canvas and compares all 89.
  - S5 now opens Display, and Show navigator on a phone, to reach the list layout.
- **Observation, not fixed:** "Whole roadmap" zooms the canvas to its 10% minimum, which does not show the whole spine at once; S5 had to pan from top to bottom to read every competency.
- **Restore line (8a's `UnitsNote`), rendered:** S6's confirmation reads "This backup has no learning-unit ticks; restoring clears the 7 here. Undo brings them back." (seen in the dialog text, not asserted by the script).

## Test counts added in 8b
- `scripts/roadmap-visual-placement.test.mjs`: 3 tests (G-7B-VISUAL).
- `scripts/roadmap-gates.test.mjs`: 4 tests (`GATE-CALC`, `GATE-NOCLAIM` twice, `GATE-LAYOUT`).
- `scripts/roadmap-sim.test.mjs`: 3 tests (300 actions each, three seeds).
- `scripts/roadmap-release-gates.test.mjs`: the guard.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
