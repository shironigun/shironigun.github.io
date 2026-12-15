# Batch 3 design note: the sequence engine (15 Dec 2026, phase 1, no code yet)

Branch `feat/roadmap-batch-3-sequence`. Sources: `spec/README.md` (build order item 3), `roadmap-audit-2026-12-14-sequence.md` ("ChatGPT's plan", "The rollout order"), `roadmap-audit-2026-12-14-tabs-final.md`, `batch-2/decision-register.md` section h, `batch-2/decision-packet.md` section h. Facts below were checked against `curriculum.json`, `evidence.json`, `prerequisites.json` and `src/roadmap` on this branch.

## 1. Inventory: where ordering lives today

| # | Place | Current rule |
|---|---|---|
| 1 | `logic.js:462-477` `recommendations()` (feeds `TodayView.jsx:61` "Next up") | In progress first, then phase, then priority E/I/S, then **most dependents** (`logic.js:469`). Forbidden by tabs-final. Final tie falls to file order (stable sort) |
| 2 | `logic.js:32-33` `dependents` | File order of `competencies`. Used by Competency "Unlocks" (`CompetencyDetail.jsx:100,294`), Next up "unlocks N" (`TodayView.jsx:216`), map focus (`MapView.jsx:24`, `RungMap.jsx:49`, `CanvasView.jsx:71`, `canvas/layout.js:262`) |
| 3 | `logic.js:45` `projectsOf` | `list.sort()`: project id A-Z |
| 4 | `logic.js:310` `practicalItems()` (Projects line, board, keyboard order) | Phase, then kind (mini, major, challenge), then array order |
| 5 | `ProjectsBoard.jsx:84-85`; `projectsLayout.js:58-61`, `:70` | Majors in P1-P5 array order, minis after; per phase, array order |
| 6 | `MapView.jsx:73,94,104` (spine jump, grid cells) | `idx.competencies.filter(phase[, pillar])`: **file order**; columns by pillar |
| 7 | `canvas/layout.js:167-191` (Map spine) | Per phase: pillars in `PILLAR_ORDER` (`ui.jsx:4`: SF, PM, AI, EV, GV); in a single-pillar path, skill groups by first appearance in file order, then `sections.sort` puts the path's own pillar **last** (Foundations first). Competencies inside a section: file order |
| 8 | `canvas/layout.js:90-99` single-pillar filter | Keeps file order; adds SF prerequisites |
| 9 | `canvas/Sidebar.jsx:110`, `canvas/nodes.jsx:39` | phase filter, file order |
| 10 | `ResourcesView.jsx:51` (map and table) | `firstPhase` (earliest phase in any competency), then best tier, then **title A-Z**. Map reuses this list (`canvas/layout.js:267+`) |
| 11 | `ResourcesView.jsx:66` platform chips | count desc, then A-Z (a filter list, not a learning order; leave) |
| 12 | `ResourceDetail.jsx:11`, `logic.js:35-38` `usedBy` | file order of competencies; legacy `tier`/`use`, not `position` |
| 13 | `CompetencyDetail.jsx:105` Learn list | Grouped by legacy `tier` (core, visual, recommended, optional, reference), then file order. Ignores `position`/`order`/`section` |
| 14 | `TodayView.jsx:75,309` (phase progress, coverage matrix) | pillar x phase, file order |
| 15 | `TodayView.jsx:88-90` "closest focus" | steps done, desc (an action pick, not a list order) |
| 16 | `LadderView.jsx:21,84`, `ladder.js:468-470` `rungRequirements` | file order of competencies. Open rungs: `n`, then target track (`LadderView.jsx:47`) |
| 17 | `searchIndex.js:27` | group order, then match order (search, out of scope) |
| 18 | `scripts/roadmap-sequence.mjs` `sequenceErrors`, `projectPhaseErrors` | Build checks only: gateway teachers and "project may not need a later phase". No ordering. `model.js:297-309` `vLayer` already rejects duplicate ranks per phase and HARD links against rank within a phase |

Nothing in `src/` reads `layer` or `rank` yet (grep: only `model.js`). **[Certain]**

## 2. Data that exists, and what it can and cannot support

- **Competency fields** (86 spec competencies): `phase` 1-6, `layer` 1-4, `rank` positive int, `prereqs` (HARD, 175), `recommended`. The three ladder competencies LD-01..03 are merged in at runtime (`ladder.js:201`), phase 6, **no layer, no rank**. **[Certain]**
- **Layers** (`evidence.json` `layers[]`): 1 foundations, 2 product-technical (`parallelGroup: "product-technical"`), 3 applied, 4 evaluation-governance (`parallelGroup: "evaluation-governance"`). Layers 1 and 3 have `parallelGroup: null`. **[Certain]**
- **Rank is a total order per phase, not per layer.** It is unique within a phase (1..13, 1..22, 1..21, 1..14, 1..11, 1..5) and interleaves layers. So no two ranked competencies tie. Parallelism exists only as the layer's `parallelGroup` (a stage whose members read side by side). **[Certain]**
- **Reviewed rank with written reasons: it does not exist.** Rank has no reason field. Four orderings have a written reason in `map-final.md:34-37` (EV-14 before EV-07, GV-08 before EV-13, business models then provider strategy then transformation, phase 1 lifecycle then technology then humans). Everything else is "teaching choice, no written reason" (`decision-packet.md` h.2). The engine must expose `rankReason: null` for those and invent nothing. **[Certain]**
- **Rank against layer.** In rank order, three items regress in layer: SF-03 (L1 after L2 items, phase 1), SF-01 (L1, phase 2), PM-08 (L2 after EV-03 at L4, phase 3). Each has a HARD prerequisite in a later layer (AI-06>SF-03, AI-01>SF-01, EV-03>PM-08); these are three of the six accepted cross-layer exceptions (the other three: GV-10>PM-16, GV-07>PM-19, GV-09>AI-27, all across phases). **[Certain]**
- **Prerequisites vs phase and rank today:** 0 HARD links go to a later phase; 0 HARD links go against rank inside a phase. **[Certain]** 19 `recommended` links do (not errors; recommended never blocks).
- **Experiment [Certain]:** a topological pick with key (phase, layer, rank) gives a different order from (phase, rank): 8 positions differ in phase 2 (SF-01 jumps ahead of PM-06 as soon as AI-01 is done). Key (phase, rank) with prerequisites first gives no HARD violations. The reviewed Map-final lists SF-01 after AI-10, so layer-first contradicts the reviewed order.
- **Resources:** 434 resources have a Learn placement (`learn[].res/position/order/section`); 76 of them appear in more than one competency. 103 resources are used only by topics (my count; the spec says 107, difference **not reconciled**). Project-only: 0 by my URL match against `projects[].sources`, unattached: 0 (**[Guessing]** on the project count: the URL matching is my own; verify with `useIds` in `model.js:15`). Sections live on `resources[].sections[]` (`key`, `title`).

## 3. Engine API

New pure module `src/roadmap/sequence.js` (no React, no I/O, same style as `model.js`, importable by scripts and tests). Input is the merged curriculum plus the evidence layer table; output is plain data.

```js
// Reads c.prereqs (HARD) only. recommended never orders or blocks.
competencyOrder(cur, layers) -> {
  list: [{ id, index, phase, layer, rank|null, stage: { phase, layer, parallelGroup|null },
           rankReason: string|null, hardPrereqs: [id...] /* in sequence order */ }],
  byId: Map, indexOf(id),
}
prereqsInOrder(seq, id)      // direct HARD prerequisites sorted by sequence index: the one "Needs X first" source
nextReady(seq, isDone)       // first item in sequence whose HARD prerequisites all satisfy isDone; null if none.
                             // Readiness is injected, so the engine never sees progress; Batch 5 wires it
resourceOrder(cur, seq) -> {
  list: [{ res, firstPlacement: { comp, position, order, section|null },
           usedAgain: [{ comp, position, section|null }], placement: 'competency' }],
  topicOnly:  [{ res, after: compId, placement: 'topic' }],     // right after its first competency
  projectOnly:[{ res, after: projectId, placement: 'project' }], // at the project's unlock point
  unattached: [{ res }]                                           // separate "Supplemental" group
}
projectOrder(cur, seq)       // each project at its unlock point: index of its last HARD prerequisite in seq
conflictCheck(cur, layers) -> [{ code, subject, problem }]
```

**Algorithm (competencyOrder).** Kahn's algorithm on HARD links; among ready nodes pick the smallest key `(phase, rank)`. Layer is carried as data (stage, band label) and used by `conflictCheck`, not as a sort key (see Q1). No A-Z, no id order, no dependents, no file order anywhere: the key is total on the 86 ranked items, so no fallback is needed. Items without a rank (LD-01..03) sort after the ranked items of their phase, as one unranked group with no order among them: the output keeps them adjacent and flags `unranked: true`; the engine breaks the internal tie **only** by walking the prerequisite graph, and otherwise reports a `parallel` group (never id order) (see Q3). Deterministic: same input gives the same list.

**Filtering never reorders.** `filterSequence(seq, predicate)` returns a subsequence by `index`; views are told to use it instead of re-sorting. A single-pillar view includes the pillar plus the SF (and any) HARD prerequisites of its members, in sequence order, at their real position (not "Foundations last").

**resourceOrder.** Key per resource: `(index of the earliest competency using it in seq, position band START<PRACTISE<DEEPEN<REFERENCE, order)`. Later placements go to `usedAgain` (and name the section). A resource keeps one identity; a section is `res#key` via `unitId` (`model.js:8`). The legacy `tier`/`use`/`free` fields are not read. Topic-only resources sit after the placements of their first competency in the sequence (the topic's own competency, so a resource used by topics of two competencies goes with the earlier one); project-only at the project's unlock point; the rest in a trailing `unattached` group. No resource is promoted into a competency.

**conflictCheck** (returns problems, never fixes them silently):
1. `C-CYCLE`: a cycle in HARD links (names the loop).
2. `C-PHASE`: a HARD link whose prerequisite is in a later phase.
3. `C-RANK`: a HARD link against rank inside one phase (overlaps `vLayer`, `model.js:307`; engine version also covers the merged ladder competencies).
4. `C-LAYER`: a HARD link whose prerequisite has a later layer and carries no `exception` (the six accepted ones carry `exception`, `model.js:303`; matches `vLayer`).
5. `C-RANK-DUP` and `C-UNRANKED`: duplicate rank in a phase; a spec competency without layer or rank.
6. `C-PROJECT`: a project placed before its last HARD prerequisite, or needing a later phase (reuse of `projectPhaseErrors`).
To avoid two rule sets, `vLayer` keeps its codes; `conflictCheck` calls shared helpers and `vLayer` stays the build gate for data. **Wiring:** `scripts/roadmap-check.mjs` calls `conflictCheck` on the merged curriculum next to `sequenceErrors` (`roadmap-check.mjs:162`).

## 4. What Batch 3 changes in the UI

Recommended: **no visible UI change.** Batch 3 ships the module, its tests and the build gate. Reasons: (a) the tabs are Batch 5 and the acceptance gates (same order everywhere) can only pass when all tabs move together; (b) "Next up" needs the next *unit* (Batch 4) and "Needs X first" wording (Batch 5/6); (c) Batch 4 changes what "done" means, so `nextReady` would be re-wired anyway.

One candidate to take earlier is replacing the **most-dependents** rule in `recommendations()` (`logic.js:469`), the only forbidden rule named in tabs-final. I recommend against it in Batch 3 (Q4): it would give Today a new order while the Map still uses file order, which is the very mismatch the audit set out to remove.

Left for Batch 5: rows 1-16 of the inventory (every list above), the Resources default sort and its `usedAgain` labels, the Map grid and layer bands, layer x phase matrix, Ladder gap lists, Projects line and board order, Competency Learn list by `position`. Left for Batch 6: the "Why?" links (the engine only exposes `rankReason`, `stage`, `hardPrereqs`).

## 5. Tests to add (`scripts/roadmap-sequence-engine.test.mjs`, added to `npm test`)

1. **Determinism:** same curriculum twice gives identical lists; shuffling `competencies` array order and `prereqs` order does not change the result (proves file order never leaks).
2. **Prerequisites never broken:** on the real data, every HARD prerequisite has a smaller index; also on 200 random DAGs with random ranks/phases.
3. **Filtering never reorders:** for pillar, phase, status and text filters, the filtered list equals the full list restricted to the same ids (relative order unchanged).
4. **No A-Z or id fallback:** give two competencies the same key with ids in opposite order; output must follow the declared parallel rule, not the id. Rename ids: order unchanged.
5. **Ties stay parallel:** unranked items (LD-01..03 and synthetic ties) come out in one `parallel` group with no order claimed; `rankReason` is `null` where none is written; the four written reasons are present only if the data carries them.
6. **First-encounter correctness:** hand-built fixture: a resource used in two competencies keeps the earlier one, lists the later as `usedAgain` with the section; position bands order START, PRACTISE, DEEPEN, REFERENCE; a resource placed twice in one competency; topic-only follows its competency; project-only at the unlock point; unattached last; a section does not move its siblings. On the real data: every placed resource appears once; counts add up to 537 (or 520 after retirements, **verify against `resources.length` and `retiredResourceIds`**).
7. **Conflict check (mutation tests):** (a) add `A>B` and `B>A`: `C-CYCLE` names both; (b) make a prerequisite later in phase: `C-PHASE`; (c) set a prerequisite's layer later with no exception: `C-LAYER`; remove an existing `exception`: fails; (d) duplicate a rank; (e) delete a rank: `C-UNRANKED`. The real data returns `[]`.
8. **Regression pins:** the real-data order of the 86 ranked competencies equals the (phase, rank) order, so a rank edit is a visible diff; SF-01 sits after AI-10 in phase 2.
9. **Simulated learners (in scope, small):** none / partial / in-progress downstream, running `nextReady` with an injected `isDone`: never returns a competency with an unmet HARD prerequisite; an in-progress downstream item that is not ready is skipped; returns the same item regardless of filter state.

## 6. Open questions (need a ruling)

1. **Does layer decide order, or only label it?** The written rule says prerequisites, then layer, then phase, then rank. Layer-first inside a phase moves 8 items in phases 1-3 and contradicts the reviewed Map-final order (SF-01 would precede PM-06). **Recommend:** key is (phase, rank) with prerequisites first; layer is the band label, the parallel marker and a conflict-check input; "layer then phase" cannot be literal anyway (a layer-major order would put phase 6 Product before phase 1 Applied). **Alternative:** (phase, layer, rank), re-ranking the 8 items; the stored ranks then mean less than approved.
2. **Rank is a total order, so what does "parallel" mean at competency level?** **Recommend:** members of a layer with a `parallelGroup` (layers 2 and 4) are drawn as one parallel stage within their phase, in rank order for reading, with the engine stating "no written reason" for any rank without one. **Alternative:** treat rank-adjacent items without a reason as true ties and drop the order among them (needs a per-item reason review, which does not exist).
3. **LD-01..03 (no layer, no rank).** **Recommend:** after the ranked items of phase 6, one unranked group, no order among them, no invented layer. **Alternative:** give them layer/rank now in a data change (breaks Batch 2's "invent none").
4. **Replace "most dependents" in Next up now?** **Recommend:** no, wait for Batch 5 (above). **Alternative:** swap only the sort key in `recommendations()` to engine order now; small, but Today and Map would disagree for one release.
5. **Where topic-only resources go.** **Recommend:** right after the placements of the first competency in sequence that has a topic using it. **Alternative:** after the topic's own position inside the competency's Learn list (needs the topic tree order in the engine).
6. **Do `recommended` links influence order?** **Recommend:** no (never orders, never blocks; 19 violate rank today and are fine). **Alternative:** use them as a soft tie-break; not needed because rank is already total.
7. **Conflict check strictness.** **Recommend:** `C-CYCLE`, `C-PHASE`, `C-RANK`, `C-LAYER`-without-exception fail the build; unranked/unexplained items warn. **Alternative:** all warnings until Batch 5 (weaker gate, since `vLayer` already fails on most of these).
8. **Reconcile 103 vs 107 topic-only resources** and the 0 project-only count with the spec figure before the "Supplemental" group is built. **Recommend:** the engine takes the real data as truth and Phase 2 reports the reconciliation; no ruling needed unless the numbers show a missing placement.

## Rulings (15 Dec 2026)

**Authority:** decided by the external reviewer (ChatGPT) under the owner's delegation, 15 Dec 2026. **Not owner-approved**; the owner can veto any of them in the final review.

- **Q1 to Q8: option (a) on all eight**, as recommended above: (phase, rank) with prerequisites first and layer as data only; layers 2 and 4 are parallel stages that keep rank reading order; LD-01 to LD-03 are one unordered group after the ranked phase-6 items; "most dependents" stays until Batch 5 (`recommendations()` in `logic.js` is untouched); topic-only resources follow their first competency; `recommended` links never order or block; the conflict check fails the build on the hard errors and warns on the rest; the 103 vs 107 count is reconciled in `before-after.md`.
- **Genuine parallel group vs missing decision.** LD-01 to LD-03 are one group with deterministic membership and an explicitly unspecified internal order: the engine returns them as one slot with `ordered: false` (items carry `group`), with no id or file-order fallback. Determinism tests compare unordered slots as sets. Ranked competencies are a strict sequence. A parallel stage (layers 2 and 4) does not erase rank.
- **Build failures:** a duplicate rank, a HARD link against rank, a later-phase HARD link, a cycle, a project needing a later phase, an unexplained cross-layer HARD link (allowed only with a valid `exception`: non-empty `rationale` and `acceptedBy`). **Warnings:** a missing rank or layer, except the three accounted-for leadership competencies. The existing `vLayer` gate in `model.js` is not weakened and stays in place.
- **Correction to the reviewer's regression pin:** SF-01's HARD prerequisite is **AI-01**, not AI-10 (AI-10 > SF-01 was downgraded to recommended on 14 Dec 2026). The pin is "SF-01 comes after AI-01". The 8 phase-2 items layer-first would move keep their rank order, which puts SF-01 after AI-10 by rank, not by prerequisite.
- **Constraints kept:** `competencyOrder` reads HARD links only; `nextReady` is pure (takes `isDone`); `prereqsInOrder` is the single "Needs X first" source; `filterSequence` preserves order, with an optional `pullIn` so a pillar view keeps foundations at their real position; a resource keeps one identity and its later placements go in `usedAgain` with their section; no visible UI change.
- **Verification of the resource inventory** uses `unitsOf` and `useIds` in `model.js` (the real resource-use model). Note that `useIds` itself matches project sources to the catalogue by URL; that is the existing model, not a new one.
