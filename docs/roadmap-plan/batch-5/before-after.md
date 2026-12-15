# Batch 5a before and after (15 Dec 2026)

Decisions are in `design.md` (Rulings and the 5a plan), decided by the external reviewer under the owner's delegation, not owner-approved. 5a covers the surfaces that order **competencies**: Map, Today, the competency panel, the Ladder. Resources (5b) and Projects (5c) are not changed.

## What changes for a learner
- **Map, canvas:** the spine's hubs are now consecutive **layer runs** (26 in total), in sequence order, instead of one hub per pillar (or per skill group). A run ends when the layer changes, so SF-03, SF-01 and PM-08 sit where the order puts them. Layers 2 and 4 say "side by side"; LD-01..03 form one hub, "Leadership (no layer) · no order among these". Cards sit left or right by their place in the sequence, so a filter never moves a card across. A single-pillar path shows foundations at their real position, not at the end.
- **Map, grid:** the same phase rows and pillar columns; each cell is in the Map order (10 of 25 cells changed order), each card shows its layer.
- **Map "next" marker:** the one next ready item. If the next ready slot is the leadership group, every ready member is marked "Ready, any order", never one.
- **Today, Next up:** the first ready item in the Map order, or the first ready item you have started; then up to two more ready items. Not ranked by "unlocks N", priority or hours. In your focus is a label. Items you started that are waiting on a prerequisite are listed with what they need first.
- **Today, Next move:** the same item as Next up (one result). With nothing ready it falls back to the next project.
- **Today, Your focus:** the three cards in the Map order, not the order you added them.
- **Today, Career readiness gauge and percentage:** removed. "Target rung progress" shows competencies demonstrated out of the total, Show-at-work items met, and what remains in the Map order with what each needs first. It says it does not claim readiness.
- **Today, coverage:** layer x phase with a fifth row, "Leadership (no layer)", so all 89 competencies are counted. Each cell shows demonstrated, then how many have the Learn step done; a pillar filter narrows it.
- **Competency panel:** layer (and "runs alongside its layer-mates") beside the title; a locked panel says "Needs X, Y first" in the Map order; Required first, Helps and Related are in the Map order.
- **Ladder:** a rung's competencies in one flat Map-ordered list with a layer tag (no pillar grouping); "New since the previous rung" only when it is a real subset, otherwise "What to learn". The rung node's bar is the share Demonstrated (no longer a weighted score).
- **Onboarding:** the three suggested competencies are Next up's.

## One readiness rule
A prerequisite is met when `satisfied()` says so (exercise done or more, the whole chain satisfied). `needsFirst` (= `missingPrereqs`), `isLocked`, `lockReason`, the Map state and Next up all read it. An item whose prerequisite is at exercise-done but not Demonstrated is **ready**; one whose prerequisite is only at resources-done is not.

## Code that changed
| Where | Before | Now |
|---|---|---|
| `sequence.js` | `nextReady(seq, isDone)` | `readyInOrder(seq, isDone, isMet = isDone)`; `nextReady` is its first slot, same return shape |
| `logic.js` `indexCurriculum(cur, layers)` | no sequence | `idx.seq`; `idx.projSeq` and `idx.resSeq` built on first use (unused until 5b/5c); `idx.dependents` in sequence order |
| `logic.js` `missingPrereqs` | prerequisites in file order | in the Map order for a competency (projects: array order, until 5c); `needsFirst` is an alias |
| `logic.js` `recommendations()` | most dependents, priority, hours | deleted; every caller (Today, Onboarding, the Map and rung markers, 4 test assertions) uses `tabModel.nextUp` |
| `tabModel.js` (new) | none | `nextUp`, `nextMarker`, `focusInOrder`, `pathItems`, `mapSpine`, `spineSide`, `mapGrid`, `layerMatrix`, `targetRungProgress`, `ladderList`, `inOrder`, `MIGRATED` |
| `canvas/layout.js` | `pathCompetencies`, pillar sections, file order | `pathItems` + `mapSpine` runs |

## Tests
`scripts/roadmap-tabs.test.mjs` (22, including TAB-SPINE-Y and the unordered-first-slot regression added after review) and `scripts/roadmap-tabs-guard.test.mjs` (6) are new; `npm test` runs 476 tests (448 before). Mutation proofs are in the PR body draft.
