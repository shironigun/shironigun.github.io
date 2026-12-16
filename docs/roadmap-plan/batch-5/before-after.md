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

---

# Batch 5b: Resources, Resource detail and Topic detail

## What changes for a learner
- **Resources, default order:** first-encounter order (where you first meet each resource in the Map order), not first phase then tier then A-Z. Topic-only resources sit right after their competency; resources first met in the leadership group are one labelled "No order among these" block.
- **Resources, columns:** "Importance" and the tier label are gone. "First used" shows the competency and position of the first placement (no label when none is recorded). "Used again in ..." shows later placements (two, then "+N more").
- **Resources, filter:** "Importance" is now "Where it fits": Start here, Practise, Deepen, Reference; a resource matches every band it is placed in. Filters only hide.
- **Resources, ticks:** each row opens to its sections with a checkbox each (one tick for an unsectioned resource); the "done" count is "3/8". The map shows "3 of 8 done", read-only.
- **Resources, map:** one node per resource, in the table's order; members of an unordered block are not joined by a spine line. The side panel says how many resources teach no mapped topic and are only in the table.
- **Resource detail:** "Used for" lists first encounter then every other placement in the Map order; free alternatives are listed separately.
- **Resources, filters:** all filters are one pure function (`filterResourceRows`) and only hide.
- **Section names:** a placement says "Part title", never the internal key; a note that repeats the title is shown once. A resource's sections are listed in the order you first meet them.
- **Resources, map:** each resource's competency rows run in the Map order, top to bottom.
- **Topic detail:** "Also appears in" in the Map order; resources in the resource sequence inside the free/paid/visual groups; "N of M supporting units done" (display only).

## Code that changed
| Where | Before | Now |
|---|---|---|
| `logic.js` | `idx.usedBy` (file order, legacy tier) | `idx.altFor` (free alternatives, sequence order); placements come from `idx.resSeq` |
| `tabModel.js` | n/a | `resourceRows`, `fitsBands`, `mapRows`, `unmappedCount`, `groupNote`, `resourcePlacements`, `placementUse`, `resourceUnits`, `elsewhereTopics`, `topicResources`; `MIGRATED = ['5a', '5b']` |
| `ResourcesView.jsx` | sort by phase, tier, A-Z | `filterResourceRows(resourceRows)`, no sort; unit ticks; group banners |
| `canvas/layout.js` `buildResourceLayout` | one node per id | de-duplicates ids, takes `groups`, no spine edge inside a group, room for the progress and group lines |
| `ResourceDetail.jsx`, `TopicDetail.jsx` | file-order usedBy / elsewhere / tree-order resources | read the shared view-model |

## Tests
`scripts/roadmap-resources.test.mjs` (15) and the extended guard. See `pr-5b.md`.

# Batch 5c: Projects, challenges and the Map spine

## What changes for a learner
- **Projects line, board and keyboard:** one order for projects, mini-projects and challenges: by phase, then by the point where each unlocks (a challenge: after its latest "best after" item). A project comes before a challenge at the same point. Before: mini-projects, then majors, then challenges, in each phase. Today: CH2, P1, CH1, M1, P2, CH3, P3, CH4, P4, CH6, CH5, M3, P5 (was M1, P1, CH1, CH2, P2, CH3, P3, CH4, M3, P4, CH5, CH6, P5).
- **Ties:** challenges that unlock at the same point sit side by side and say "No order among these" (board note, line label and accessible name). The keyboard steps through them one by one but the label says there is no order.
- **Board:** the four state columns stay; inside each column the cards follow the practical order. Challenges follow, in the same order.
- **"Needs first" and "Required first":** one list in the order you meet the prerequisites (competencies by Map position, projects at the point they unlock). The lock message, the board card, the project panel and Next up all read it.
- **Project panel:** Required first, Helpful preparation, Demonstrates and Unlocks are all in sequence order.
- **Map spine:** each project station sits right after the competency card that unlocks it, as a full-width band; cards on both sides continue below it. Filters hide stations, never move them. Rung maps still show no projects.
- **Map spine, continued runs:** a layer run interrupted by a project station restarts below the station with a hub saying "continued after P1"; no connector runs behind a station. A filter that hides the station draws the run in one piece.
- **Layout width:** the live Projects line is 1888 px wide at 100% (was 1816) because different marker kinds now sit next to each other. No overlap check changed.

## Code that changed
`sequence.js` (`challengeOrder`, `practicalOrder`, `projectPrereqsInOrder`), `logic.js` (`practSeq`, rank on views and challenge items, `missingPrereqs`, `nextProject`, no sort), `projectsLayout.js` (one rank loop), `canvas/layout.js` and `MapView.jsx` (`mapProjects`, spine stations), `ProjectsBoard.jsx`, `ProjectDetail.jsx`, `ProjectsLine.jsx`, `lineModel.js`, `tabModel.js` (`projectLists`, `mapProjects`, `MIGRATED` includes 5c, PENDING empty).

## Tests
`scripts/roadmap-projects-order.test.mjs` (17) and the extended guard. See `pr-5c.md`.
