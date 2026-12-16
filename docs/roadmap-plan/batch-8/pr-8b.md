# Batch 8b: release gates, learner simulation and G-7B-VISUAL

## Status
On `feat/roadmap-batch-8b-gates` (off `dev` at 5c71ca9, after 8a merged). Built by Claude's implementer agent, then verified and corrected by Claude; the external code review comes next.
- `rm -rf dist; npm run build` passes: roadmap-check, `ℹ tests 598`, `ℹ pass 598`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`, vite, prerender, SEO check (39 pages, 2 title warnings, normal). The dev baseline is 586, so 12 tests were added.
- The built-app runs are done: `qa-roadmap-gates.browser.js` against `vite preview` of this build, at 1280 and 375 px, light and dark, 8 of 8 checks passing in each run. The results and the run record are in `gates.md`, with the carried checks (run on the dev 5c71ca9 build).

## What changed
- **G-7B-VISUAL (the only product change).** `src/roadmap/tabModel.js` gains `topicShowsVisual(idx, topic, resId)`; `src/roadmap/TopicDetail.jsx` uses it instead of the resource-level `r.visual`. Rule A (external reviewer, 16 Dec 2026): if the topic's competency has a learn line for the resource, that line's `visual` decides (false means not visual); only with no line does the resource count as visual when any placement is (`visualResources`). Two lines of the same resource in one competency use "any is visual" (the data has none that disagree). The Resources filter stays global and the competency row badge stays placement-specific. No curriculum flag or data file was touched.
  - The Visual box carries the "Taught as part of ..." note when it is the only box shown (found by `TX-TOPIC-NINE`, see Deviations).
- **Gate matrix** `docs/roadmap-plan/batch-8/gates.md`: 20 rows (statement, proving tests, existing or new, notes; the 6 scenarios have a built-app result column), plus the carried checks (Projects line at Fit zoom for the 1888 px line, P2 and P4 hubs by eye, Map at phone width), the 15-click run and the RG-1 browser check, each with its built-app result.
- **Fallback list** `docs/roadmap-plan/batch-8/visual-fallback.md`: every (competency, resource) group that uses the fallback.
- **Guard** `scripts/roadmap-release-gates.test.mjs` (B8-7).
- **Gap tests** `scripts/roadmap-gates.test.mjs`, **simulation** `scripts/roadmap-sim.test.mjs` (B8-10), **regression** `scripts/roadmap-visual-placement.test.mjs`.
- **Helpers** (not tests): `scripts/lib/independent.mjs` (an independent statement of "satisfied", "locked", "Demonstrated" and Next up that reads only raw progress, the prerequisite lists and the sequence slots), `scripts/lib/gates-entry.jsx` (every roadmap screen, bundled for rendering), `scripts/lib/visual-entry.jsx`.
- **Built-app script** `scripts/qa-roadmap-gates.browser.js` (B8-9). How to run it is at the top of the file.
- `package.json`: the four new test files are in the `test` list. `docs/roadmap-plan/batch-8/pr-8a.md`: the `connect()` precision line.
- `scripts/lib/progress-write-scan.mjs`: the PATH-1 scan skips `qa-roadmap-gates.browser.js` by name (see Deviations).

## G-7B-VISUAL numbers (real data)
- 8404 distinct (topic, resource) pairs in the Topic panel. 6338 have a learn line in the topic's competency and are decided by it. **2066 use the fallback**, in 408 (competency, resource) groups; listed in `visual-fallback.md`. Of those, 346 pairs (63 groups) fall back to visual and 1720 pairs (345 groups) to not visual. 91 of the groups have the resource-level flag set, which the panel no longer reads.
- Against the old behaviour (resource-level flag): 535 pairs change, 289 become Visual and 246 stop being Visual. The Visual box holds 1514 pairs now (1471 before).
- No competency has two lines for one resource that disagree on `visual`.

## Tests added: 12 (586 to 598)
- `roadmap-visual-placement.test.mjs`, 3: `VIS-MODEL` (every pair: the line decides, even when it says false; the fallback only without a line), `VIS-SURFACES` (real resources whose flags disagree, in both directions, plus the 28 flag-only resources: the Topic panel and the competency row badge agree in the real markup, the Resources filter is global, and a resource visual in one competency and not another follows each), `VIS-NO-DATA-CHANGE` (129 placements, 104 resource-level flags, the panel does not read `r.visual`).
- `roadmap-gates.test.mjs`, 4: `GATE-CALC` (8 random progresses with held competencies: header, pillar sums, funnel, tile, matrix totals and cells, the Map's pillar cards and every Ladder rung page all equal an independent count), `GATE-NOCLAIM` twice (the scan catches a planted claim and passes a denial; more than 600 rendered screens in several states have no readiness claim outside the three disclaimers, which are still shown, and no source file has one), `GATE-LAYOUT` (the real grid markup against the spine and the canvas layout's hubs: same competencies, same order, same status, layer, locked, held and unordered flags, on 4 progresses).
- `roadmap-sim.test.mjs`, 3 (seeds 20261216, 7, 424242): 300 actions each, 6 runs counting the reproducibility rerun. Each reaches 18 or 19 Demonstrated, 8 or 9 reviewed, about 60 to 70 unit ticks. After every action: all Demonstrated figures agree; the funnel does not rise; Validated is inside Demonstrated and equals the independent count; every competency's locked and Demonstrated state equals the independent rule; Learn needs exactly the raw START and PRACTISE units; Next up equals the independent computation; a unit tick changes only units and never raises a status above resources-done; ticking Deepen or Reference units changes nothing locked or ready; a pillar filter keeps the order and Next up. At step 150 the backup is exported and imported and the meaningful progress, Next up and funnel are unchanged. On a failure the seed, the initial state and the action log are printed. The first seed also renders Today every 100 steps and checks the tile, the funnel bar and the matrix cells.
- `roadmap-release-gates.test.mjs`, 2: the guard on the real files (20 lines present, every named file in `npm test`, every named ID a registered `test('ID ...)` call, six scenario cells, three carried checks), and its own proof on in-memory copies (renamed ID, commented-out test, `test.skip`, a file dropped from the list, a missing file, a deleted row, a row with no proof, an emptied cell, a dropped carried check).

## Mutation proofs (each applied, the named tests run, then restored)
1. Topic panel reads `x.r.visual` again: `VIS-SURFACES` and `VIS-NO-DATA-CHANGE` fail.
2. Line flag ignored in `topicShowsVisual` (uses the global set): `VIS-MODEL` and `VIS-SURFACES` fail.
3. `nextUp` ignores readiness: all three SIM tests fail ("Next up primary AI-06 != independent SF-05").
4. A unit tick raises a status to exercise-done: all three SIM tests fail ("a unit tick raised not-started to exercise-done").
5. `pillarProgress` counts exercise-done as Demonstrated: `GATE-CALC` and all SIM tests fail.
6. `learnUnitsOf` counts DEEPEN: all SIM tests fail ("Learn needs 9 units, the raw START and PRACTISE lines give 6").
7. "You are ready for the role." replaces the Today disclaimer: `GATE-NOCLAIM` fails.
8. The grid cell order reversed: `GATE-LAYOUT` fails.
9. A referenced test ID renamed in `roadmap-tabs.test.mjs`: `GATES-GUARD` fails (checked on the real file, then restored).

## Gaps confirmed against the matrix, and lines ruled out
- Confirmed gaps: "every count, bar, funnel and matrix uses the same calculation" (no earlier test compared the header, tile, funnel, matrix and Ladder), "no view claims career or job readiness" (only individual strings were asserted), "switch Map layouts: order, status and exceptions match" (`TAB-LAYOUT` covered order and layer only). Each has a new test.
- Not duplicated: the other 17 lines are proved by existing tests (named in `gates.md`).
- Partial proof, said in the row: "parallel stages look parallel" (the flags are proved, the look is by eye) and "each Why? opens the right decision record" (`EV-WIRING` renders the rows; the click is not in the browser script). No real resource has a section keyed `faq`, so scenario 2 uses real sectioned resources.

## Deviations, each with its reason
- **Next up and "first ready".** The brief says Next up is the first ready, not-done item. The product has a documented resume rule (TAB-NEXT): in an ordered slot the primary is the first ready in-progress item among the ready slots, else the first ready. The simulation's independent computation includes that rule; it does not assert "first ready" without it. Reason: the rule is the shipped behaviour and is ruled; this is not a gate failure.
- **Gate failure found and fixed in the same change.** `TX-TOPIC-NINE` failed after the G-7B-VISUAL change: a topic whose resources are all in the Visual box lost its "Taught as part of ..." note (the note sat on the Free or Paid box). The Visual box now carries it when it is the only box. The fix is in the same file as the product change.
- **PATH-1 scan.** The progress-write guard flagged the browser script, which saves, seeds and restores the learner's keys on purpose. It is pasted by hand and never bundled. The scan skips that one file by name (not a pattern) in `scripts/lib/progress-write-scan.mjs`. The registry and its pinned exemptions are unchanged. This touches a guard; the reviewer may prefer registry entries instead.
- **GATE-CALC "Ladder sum".** The Ladder has no single sum. The test compares each rung page's "Competencies demonstrated: M of N" and `targetRungProgress` to the independent count for that rung's requirements, and the Today target card.
- **Header and sidebar** are not rendered in `GATE-CALC`; their source is checked to call the same `pillarProgress(idx, progress)`.
- **The Visual-box fallback for two lines** of one resource in one competency uses "any is visual" (none disagree in the data).

## Verification and corrections by Claude
- **Build:** `rm -rf dist && npm run build`: 598 of 598, exit 0.
- **Browser script, corrected against the live DOM** (the implementer wrote it from the JSX):
  - S1 read the Resources row with a pattern the table does not use, and a check it could not read counted as a pass. It now reads the Done button's label and fails when it cannot. It also records Today before and after.
  - S4 counted only PM-xx as Product, but LD-01 to LD-03 carry pillar PM (23 in all, as the sidebar says).
  - S5 compared 1 canvas node. It now sweeps the canvas and compares all 89, then returns through Display, "the list layout" (Show navigator first on a phone).
- **Two real tabs (RG-1's storage path, both directions) and the rendered restore line:** both pass; details in `gates.md` (RG-1 row and the run record). These were the two browser items 8a left to 8b.
- **Guard self-test:** its "emptied built-app cell" mutation matched the literal `pending (Claude runs it)`, so it went inert once the results were filled. It now blanks whatever the cell holds and asserts the mutation changed the text.
- **Privacy:** `docs/roadmap-plan/batch-2/proposal.md` named a local scratchpad path with the user name; replaced with a neutral description.

## Not checked
- The Toolbar and Sidebar were not rendered in Node; their source is checked instead.
- The `NaN` height warning React prints when the Ladder renders under `renderToStaticMarkup` appears in the new tests' output. It also appears in existing renders; it was not investigated.
- The "each Why? opens the right decision record" click is not in the browser script.
- A real older build: the older and newer copies were written by hand in their shapes, not by a running older or newer app.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
