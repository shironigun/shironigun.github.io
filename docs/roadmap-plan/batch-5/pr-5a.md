# Draft PR body: Batch 5a, the competency tabs on the one sequence (into `dev`)

**Not deployed.** Only `main` deploys. This PR does not make the tabs fully consistent: it moves the surfaces that order competencies. 5b (resources) and 5c (projects) follow. No dev to main until 5c is merged, the cross-tab suite passes and the Batch 8 gates are resolved.

## What it does
Moves Map (canvas spine and grid), Today (Next up, Next move, Your focus, Target rung progress, layer x phase matrix), the competency panel, the Ladder, the Map's "next" markers and Onboarding onto `idx.seq` through a pure module, `src/roadmap/tabModel.js`. Removes `recommendations()` entirely (no shim). Details and the learner-facing list: `docs/roadmap-plan/batch-5/before-after.md`. Rulings: `design.md`.

## Temporary inconsistencies this PR leaves on dev
1. **Resource order and "used again":** Resources (map and table), Resource detail and Topic detail still sort by first phase, legacy tier, then A-Z, and list a resource's uses in file order. They do not yet follow first-encounter order (5b).
2. **Project prerequisite order:** a project's "Needs" and "Required first" are still in array order; competencies are in the Map order (5c).
3. **Projects and project placement unchanged:** the Projects line and board still use `practicalItems` order (phase, kind, array order); mini-projects are not at their unlock point; major projects still sit at the end of their phase on the Map spine and grid; "Applied in projects" is in project id order (5c).
4. **Today tile wording (Batch 7):** the tiles, funnel names, recent-activity wording and pace label are unchanged.
Each pending site is listed in `scripts/roadmap-tabs-guard.test.mjs` (`PENDING`) with its file, the text, its batch and its removal condition; the test fails if a site vanishes without its entry being removed, or if `tabModel.MIGRATED` lists a batch whose entries remain.

## Rulings applied (decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto)
Q1 `nextReady(seq, isDone, isMet = isDone)` with `isMet` wired to `satisfied`; Q2 one primary plus two "Then", focus a label; Q3 leadership as an "Any order" group, never one picked; Q4 fifth matrix row; Q6 Today limited to Next up, Target rung progress, the matrix (plus the focus order, see below); Q10 layer-run hubs.

## Points to confirm
- **Focus order** (`focusInOrder`) is in this PR although Q6 lists three Today items: it is an ordering, so the cross-cutting rule applies (ruled P1).
- **`readyInOrder`** is a new additive engine function (ruled).
- The Ladder rung node's progress bar is now the share Demonstrated (it was a weighted score), so no screen shows a weighted readiness figure.
- Cards sit on the spine by sequence-index parity (so a filter cannot move one across), which can leave a filtered map lopsided.

## Verification
**Checked by the implementer:** `npm test` 476 pass, 0 fail (448 before; the rest are new 5a tests, including the spine y-order test and the Q3 unordered-first regression). `npm run build` exit 0. The new test files were run 3 times, 28 pass each time. Mutation proofs are in the table below. The implementer opened the Map, the Today matrix and a phone-width view in the browser, in one theme only.

**Checked by the reviewer (Claude) in the browser:** desktop light and dark, and phone dark. Next up is SF-04, then SF-08 and SF-05, matching idx.seq, with the Map flag on SF-04. The in-progress, locked SF-01 shows under waiting. EV-02's Needs list is in sequence order. Spine y is strictly sequence-ordered after the fix. The matrix rows total 89. No gauge, no overflow, and 0 console errors on a fresh load.

**Not independently verified:** phone light mode, the Map after the y-stagger fix on every filter combination (the test covers six option sets, not by eye), the Ladder bar wording after the last change, and any run by the external reviewer.
Mutation proofs (each change made temporarily, tests run, change reverted):
| Rule removed | Tests that fail |
|---|---|
| `isMet` wiring (nextUp passes no `isMet`) | TAB-READY (exercise-done case), TAB-READY real data |
| a `.sort(` added to a view (MapView grid cell) | G-ORDER guard |
| a primary picked from the leadership group | TAB-NEXT (group case) |
| focus in insertion order | TAB-FOCUS |
| the fifth matrix row dropped | TAB-MATRIX (both) |
| a pending site migrated, entry left | G-PENDING (stale list) |
| `MIGRATED` lists 5c with entries left | G-PENDING (migrated) |

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Fixes after the browser check (15 Dec 2026)

- Map spine: cards are now placed in sequence order and each sits at least 56px below the previous card, whichever side it is on (`canvas/layout.js`, `STAGGER`). Test TAB-SPINE-Y runs the real `buildLayout` and asserts strictly increasing y per phase for six option sets. It failed before the fix (SF-08 at y 241, level with SF-04) and passes after.
- Today matrix on a phone: headers show P1..P6 with "Phase N" kept for screen readers, "learned" is hidden under 640px, and the pillar filter sits on its own row and scrolls sideways instead of squeezing its buttons together. The filter is new in 5a, so the overlap was not on dev; the shared Segmented control squeezes its buttons by design, and only this use is changed.
