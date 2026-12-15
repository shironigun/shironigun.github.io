# Draft PR body: Batch 5b, Resources, Resource detail and Topic detail on the one resource order (into `dev`)

**Not deployed.** Only `main` deploys. This PR moves the resource surfaces only; 5c (projects and challenges) is still to come, so the tabs are not yet fully consistent.

## What it does
Resources (map and table), Resource detail and Topic detail read ONE first-encounter order (`idx.resSeq`, merged in `tabModel.resourceRows`) and ONE unit record (`progress.units`). Filters only hide. The default A-Z/tier ordering is gone.
- Table and map come from the same list; the map draws the rows that teach a mapped topic, so its ids are a subsequence of the table's.
- "Importance" becomes "Where it fits" (Start here, Practise, Deepen, Reference). A resource matches every band it has a placement in, first or used again. No position is ever derived from the legacy tier.
- Unit ticks (one per section, or one for the resource) in expanded table rows and in Resource detail, through `tickUnit`; the map shows the same "3 of 8", read-only.
- Resource detail: "Used for" lists the first encounter, then every other placement in the Map order; free alternatives are under "Also offered as a free alternative" (`idx.altFor`, from the competency sequence). `idx.usedBy` is deleted.
- Topic detail: "Also appears in" in the Map order (the cap never cuts inside an unordered slot, the rest is counted); resources keep their free/paid/visual groups, ordered by the resource sequence inside each. The topic status is still only yours to set.
- Map summary: "N resources teach no mapped topic; they are available in the table." (N from data, on the filtered list).

## Disclosures
1. **Scope change (R5).** Topic-only resources (102) had no phase and no competency, so "For my focus" and "Current phase" excluded them. They now belong to their competency and appear in both.
2. **Project-only resources are fixture-tested only (R6).** The real data has none (0 of 551). The fixture covers the unlock slot, projects sharing an unordered unlock slot, a resource two projects source (shown once), and no order invented among unordered placements. This PR does not claim real-data validation.
3. **Unordered groups.** Resources first met in the leadership competencies (no order) are shown as one labelled block "No order among these" in the table and, on the map, are not chained by a spine edge and carry a flag. Their order inside the block is deterministic but means nothing.
4. **Unit ticks and competency status (R1).** `tickUnit` is unchanged: a tick can move a competency to resources-done (Batch 4), never to exercise-done, criteria, demonstrated or validated, and never writes a topic.
5. **Resources with no positioned placement** (and topic-only ones) match no "Where it fits" band; they show under "Anywhere".
6. `logic.js` still reads `l.tier` once, to pick the inherited resources of an untagged topic (`walk(tree, ... l.tier === 'core')`). It is not an ordering and not touched here.

## Temporary inconsistencies this PR leaves on dev (for 5c)
- Projects line, board and the Map's project placement still use the old project order; project prerequisites stay in array order.
- A project's "sources" order, and where project-only resources sit relative to project placement on screen, are not yet unified with the 5c project order.
- Today tile wording (Batch 7) is unchanged.

## Fixes after the browser check (15 Dec 2026)
1. **Filters are one tested function.** `tabModel.filterResourceRows(rows, filters, ctx)` holds every Resources filter (scope, platform, format, cost, where it fits, completed, search); `ResourcesView` only calls it. TAB-RES-FILTER runs over 1,000+ combinations on real data: the result is always a subsequence of the table, the very same row objects (so each keeps its group), and group membership is kept as a set. `platformOf`, `FORMATS` and `POSITION_NAME` moved to `model.js` (re-exported from `ui.jsx`) so tests can reach them.
2. **No raw section keys.** `describePlacement` and `placementLine` give a section TITLE (never the key; an unknown key shows nothing) in the table, the detail and the section "where" text. The map does not describe placements.
3. **Map fan-out in the Map order.** `buildResourceLayout` built each hub's competency rows in `resTopics` insertion order; it now filters `idx.seq.list`. TAB-RES-MAP-ROWS reads the real layout: every hub's rows run top to bottom in sequence order. The stale comment ("ordered by the phase it is first used in") is fixed. Inside the unordered leadership slot the rows follow the engine's list order, which carries no meaning.
4. **Sections in first-encounter order.** `orderedSections` lists a resource's sections by their first placement in the Map order, then unplaced ones in authored order; Resource detail and the table's expanded rows use it. The "N of M" count is unchanged.
5. **No duplicated text in "Used for".** A note equal to, or part of, the section title is dropped; a note that already contains the title carries it and the title is not repeated.

## Tests
New `scripts/roadmap-resources.test.mjs` (15): TAB-RES-ORDER (26 shuffles, hand-written order), -GROUPS, -FITS, -AGAIN, -PLACEMENTS, -ALT, -MAP (real `buildResourceLayout`), -REAL, -FILTER, -TEXT, -MAP-ROWS, -SECTIONS, -UNITS, -STATUS (shared unit and a competency with other incomplete units; asserts the status), TAB-TOPIC. The guard now covers `ResourcesView`, `ResourceDetail`, `TopicDetail` and `canvas/ResourceMap`, bans `usedBy`, `TIER_RANK` and `.tier` reads, pins one `order-ok` (the platform chips), has the 5 `5b` pending entries removed and `MIGRATED = ['5a', '5b']`.

Mutation proofs (each removal makes tests fail; files restored after): a sort inside the filter (also the guard); a raw section key; the map's Map-iteration row order; authored section order; a repeated note; tie-group handling; fitsBands used-again matching; an altFor relationship; the topic-only boundary; a re-sort in ResourcesView (guard); the R1 status cap.

## Verification
**Test counts:** `npm test` 492 pass, 0 fail: 476 before 5b, plus 15 in the new `roadmap-resources.test.mjs`, plus 1 wiring test (G-WIRING) in `roadmap-tabs-guard.test.mjs` added after code review. Separately, the three 5a/5b test files (`roadmap-tabs` 22, `roadmap-tabs-guard` 6 then 7, `roadmap-resources` 15) passed 43 of 43 on each of three runs before G-WIRING was added. `npm run build` exit 0 (the 2 SEO title-length warnings are pre-existing).

**Checked by the implementer:** the counts above and the mutation proofs above. Fail-then-pass for the browser-check fixes: (1) a `.sort` inside `filterResourceRows` fails TAB-RES-FILTER and the guard; (3) the old Map-iteration fan-out fails TAB-RES-MAP-ROWS; (4) authored section order fails TAB-RES-SECTIONS.

**Fix after code review (by Claude):** `ResourceMap` dropped the `groups` prop, so the real map never flagged unordered members or suppressed their spine edges; the unit test called `buildResourceLayout` directly and missed it. `ResourceMap` now accepts `groups` and passes it to the layout and its memo. While there, `mapIds` had stopped being memoised in 5b (on dev it was), so the map redrew and re-centred on every render; `mapIds` and the new `mapGroups` are now memoised on `mapList`. G-WIRING checks the wiring in the source (the node tests have no DOM); it fails when either the layout call drops `groups` or `mapIds` is unmemoised.

**Checked by Claude in the browser, first pass (pane about 600px wide, dark; build 487/487 then):** the table in first-encounter order (AI RMF first at SF-04, Start here), "All resources" shows 551; the LD "No order among these" banner in the table; the Q9 line "24 resources teach no mapped topic; they are available in the table." with 527 on the map; the map's read-only "0 of 5 done"; "Used for" in sequence order; "Also offered as a free alternative" (ant-choose-model to AI-18); phone width in dark mode: no overflow, the expanded row has 5 ticks, 0 console errors. That pass found the five fixes listed above.

**Checked by Claude in the browser, second pass (1280px, light, after the five fixes):** AI RMF sections run SF-04, GV-01, GV-03, GV-05, GV-08; "Used for" in sequence order with no repeated note; the table's "Used again in" shows section titles, 0 raw keys; the real `buildResourceLayout` for AI RMF gives rows SF-04, GV-01, PM-18, GV-03, GV-05, GV-02, GV-08, EV-16, GV-14, PM-19 (sequence 0 to 83, strictly increasing y); Topic detail shows "0 of 1 supporting units done" as display only; no overflow, 0 console errors.

**Checked by Claude in the browser, third pass (after the wiring fix, desktop light):** searching "Irrational Exuberance" leaves 5 resources on the map, all five LD-group hubs show "No order among these", and no spine edge joins them.

**Not independently verified:** a full desktop/phone by light/dark matrix after all fixes (the passes above cover desktop light, about 600px dark and phone dark, at different points); the five browser-check fixes at phone width; project-only resources on real data (none exist); any run by the external reviewer.
