# Batch 4 design note: learning-unit completion (15 Dec 2026, phase 1, no code yet)

Branch `feat/roadmap-batch-4-units`, off dev at 12b54b3. Spec line: "section-level ticks; Learn = START + PRACTISE; done is not demonstrated; old ticks never spread to new sections" (`spec/README.md`, build order 4). Also read: `roadmap-audit-2026-12-14-tabs-final.md` (progress rules, acceptance scenarios), `batch-2/before-after.md` (31 START changes, tests A-G, "known migration effect"), `store.js`, `model.js`, `logic.js`, `CompetencyDetail.jsx`, `ResourceDetail.jsx`. Facts below were read from the code and data on this branch; nothing was run in a browser. **[Unverified]** marks anything inferred.

## 1. Inventory

**Writes of a resource tick** (all write `progress.resources[id]`, a whole-resource boolean):
| Where | What |
|---|---|
| `CompetencyDetail.jsx:233-236` | Learn tab checkbox per Learn entry: `d.resources[r.id] = true` / delete, inside `edit()` (so the status is re-derived, `CompetencyDetail.jsx:81-89`, `logic.js:409-416` `statusAfterEdit`). Entries are grouped by legacy `tier` (`:105`). **A sectioned resource appears once per section (key `${l.res}-${i}`) but every row shares one checkbox on the one resource id.** [Certain from code; not run] |
| `ResourceDetail.jsx:12,30` | "Completed (the parts the roadmap uses)": one whole-resource tick via plain `update()`; no status re-derivation. Toast names the core uses |
| `store.js:104-110` (`sanitize`) | Live ticks only for catalogue ids; unlisted ids go to `archived.resources`; `units` keeps `UNIT_ID`-valid `true` values (`:111`), unknown units included |
| `store.js:282-296` `update` -> `logic.js:331` `enforceWrite` | Authoritative write rule (a locked competency cannot rise above `resources-done`). `'resources'` is only key-sanitised (`logic.js:359`); `units` is not in that list |

**Reads of a resource tick:**
`logic.js:502` (`stepsOf`: `coreDone`), `:542` (`nextAction`: first unticked core), `TopicDetail.jsx:38` (row done), `ResourcesView.jsx:47-48,52,152` (Done filter and the table tick), `canvas/nodes.jsx:173` (resource node "completed"), `CompetencyDetail.jsx:233`, `ResourceDetail.jsx:12`. `progress.units` is read only by `unitDone` (`model.js:11`) and tests; **no screen reads it yet**.

**Learn step today** (`logic.js:500-509`): `learned` (manual) **or** (>=1 core and every core entry's resource ticked) **or** stored status >= `resources-done`. "Core" is the legacy tier that Batch 2 sets to START only: 86 core entries, one per competency, so today Learn = the START resource tick. Feeds `derivedStatus` (`:516-531`), `stepFunnel` "Learnt" (`:620-631`), `nextAction` (`:536-545`), "touched" check (`coreDone > 0`, `:526`).

**Counts shown to the learner:** Learn tab label `coreDone/coreTotal` (`CompetencyDetail.jsx:157`); Learn box title "needed for the Learn step" (`:222-224`, core tier only); funnel bar "Learnt" (`TodayView.jsx:80` via `stepFunnel`); the Today/Map phase and pillar progress use competency status (`pillarProgress`, `logic.js:444-457`, weight 0.3 for `resources-done`), not unit counts. No "3 of 8" count exists yet. [Certain: grepped `resources done|of N` strings; none found]

**Sync and backup:** `store.js:350-427` `inspectBackup` -> `sanitize`; schema newer than 4 is refused (`:352`, `:460`). Cross-tab: `store.js:269-278` takes the other tab's whole saved copy (only challenges are merged). GitHub sync: `replaceFromSync` (`:444`) takes the remote file wholesale except challenge attempts; `sync.js` has no per-key merge of ticks. So unit ticks follow the same last-writer-wins rule as every other key. [Certain]

**Data facts:** 59 resources have sections (145 keys); 150 Learn placements carry a section; 0 placements are a whole-resource entry of a sectioned resource; all 145 section keys are placed. Learn-relevant units (START + PRACTISE) number 265 across 86 competencies (1 to 6 per competency, average 3.3); 3 competencies have no PRACTISE; 14 of the 265 units are shared by two or more competencies; 8 units hold different positions in different competencies (e.g. `docker-get-started` is START in one, PRACTISE in another; `sre-slo#whole-chapter` START and REFERENCE). 27 competencies have a sectioned START. SF-01 has START `statquest-video-index` and PRACTISE `seeing-theory#probability-and-large-numbers`, `#sampling-and-clt`, `#confidence-intervals`, plus `rpsychologist-confidence-intervals` and `rpsychologist-power-significance`. [Certain: computed from `curriculum.json`]

## 2. The model

**One identity per unit** (`unitId`, `model.js:8`): `res` for a whole resource, `res#section` for a section. **Storage:** `progress.units[unit] = true` (schema 4, already sanitised). No new schema number.

**Reading a unit** (`unitDone`, extended): `units[u] === true`, **or** (u has no `#`, the resource has no `sections`, and `resources[u] === true`). So a legacy tick on a non-sectioned resource is the tick of its single unit; **a legacy tick on a sectioned resource completes nothing** (the invariant `model.js:10` and the V-UNITS probe at `model.js:163` already assert).

**Writing:** every screen ticks `units[u]` only; un-ticking deletes `units[u]` and, for a non-sectioned unit, also the legacy `resources[u]` so the tick actually clears. No whole-resource tick exists for a sectioned resource (tabs-final). `sanitize` is unchanged: no migration copies anything, so T-M3c ("units stays empty") and re-save idempotence hold.

**Learn = START + PRACTISE.** A competency's Learn step is done when: `learned` (manual, unchanged), **or** every unit placed as START or PRACTISE in that competency is done, **or** stored status >= `resources-done` (kept so a recompute never lowers a stored status; `statusAfterEdit` already guards falling). DEEPEN and REFERENCE never count and never block anything. `stepsOf` gains `learnDone` / `learnTotal` (units) next to the old fields; `coreDone`/`coreTotal` keep meaning START-only for the "touched" and `nextAction` paths (next action = first undone START, then first undone PRACTISE, in the shared sequence order from `resourceOrder`/Learn `order`).

**Shared units:** one tick updates every competency that places the unit, each judging it by its own position there (the 8 mixed-position units count as required only where START or PRACTISE).

**Done is not demonstrated:** unchanged. `stepsOf` returns `done[0]` (Learn) separately from `done[4]` (Demonstrated); a unit tick can only move `not-started`/`in-progress` to `resources-done` (`derivedStatus`), never past it, and `enforceWrite` still caps locked competencies. No unit tick touches exercise, criteria, evidence, topics, projects or challenges.

## 3. Migration, import, sync

- **Whole-resource ticks on a now-sectioned resource:** kept exactly as stored in `progress.resources` (never moved, deleted or copied to sections). They complete no section and no Learn step. Resource detail shows one plain line, e.g. "You ticked this whole resource before it was split into sections. Tick the sections you finished." (no bulk button; see Q3).
- **Non-sectioned resource:** its tick maps to its single unit by the read rule above; nothing is rewritten.
- **Backups:** schema 2/3 files load with `units = {}` (already tested, `roadmap-migration.test.mjs` T-M2, T-M3a); schema 4 keeps `units` (T-M4); well-formed unknown unit ticks are kept inert (MIG-UNITS), so a removed section key never destroys a tick. The unit-key lock (`unit-keys.lock.json`) stops accidental renames.
- **Sync and tabs:** unit ticks ride the existing whole-state last-writer-wins rule; I propose no new merge (Q4). **[Unverified]:** an older (schema 3) app that saves over a newer gist would drop `units` because it does not know the key. The refusal at `store.js:352/460` only protects the other direction.
- **The 31 START changes (tests A-G):** their meaning changes, see section 5. Ticks are still never moved or deleted.

## 4. UI scope

**Batch 4 (minimum that makes per-unit ticks real):**
1. Competency Learn tab: one row per START/PRACTISE/DEEPEN/REFERENCE placement in the engine's order (position bands, then `order`), each with its **own unit checkbox** (section titles from `resource.sections`); the tab count becomes `learnDone/learnTotal`; the box title text changes from "core" to "Start here and Practise". Placement order comes from `Learn.order`, not the legacy tier grouping, because that grouping would mix START with the rest.
2. Resource detail: a list of this resource's units with per-unit checkboxes and "N of M sections"; no whole-resource checkbox for a sectioned resource; the legacy-tick line from section 3.
3. `stepsOf`/`nextAction`/`derivedStatus` read units; funnel "Learnt" follows automatically.
4. Resources table tick, resources-map node and topic row show "all units done" for their resource (read-only, derived), so none still reads `progress.resources` directly.

**Left for Batch 5:** moving every tab onto the sequence engine, the Resources "3 of 8" totals and first-encounter default sort, Today wording ("Learn complete / Demonstrated" tiles, funnel rename, Next up per unit), layer x phase matrix, Ladder/Projects, topic and project panels. **Left for Batch 6/7:** "Why?" links and word budgets.

## 5. Tests (new `scripts/roadmap-units.test.mjs`, in `npm test`; Batch 2 tests A-G updated)

1. **Independence:** SF-01: tick `seeing-theory#sampling-and-clt` only; the other two Seeing Theory sections stay open; the resource shows "1 of 3"; Learn not done.
2. **No spreading on import:** schema 3 file with a whole tick on a sectioned resource -> `units` empty, `resources` kept, every section false, Learn step unchanged (extends T-M3c); a schema 4 file with that tick plus one unit keeps both; re-import is identical.
3. **Learn from START + PRACTISE only:** all START+PRACTISE units ticked -> Learn done; leave one PRACTISE out -> not done; tick every DEEPEN and REFERENCE with a PRACTISE missing -> not done; a competency with no PRACTISE completes on START.
4. **Done is not Demonstrated:** Learn done, no exercise -> status `resources-done`, `done[4]` false; unit ticks cannot raise a locked competency (enforceWrite).
5. **Shared and mixed-position units:** tick a shared unit -> both competencies move; a unit that is REFERENCE in one place does not block there.
6. **Round trips:** export -> `inspectBackup` -> `sanitize` is identical (T-M4 style) with unit ticks; `replaceFromSync` keeps `units`; two-tab `storage` event keeps units.
7. **Batch 2 learners A-G:** A (old core tick only) still no Learn; B/C unchanged; D now needs the new START **and** the competency's PRACTISE units (the test is rewritten, not deleted); E likewise; F, G unchanged.
8. **Mutation tests:** let a legacy resource tick complete a sectioned unit -> test 2 fails; count DEEPEN/REFERENCE into Learn -> test 3 fails; let a section tick set sibling sections -> test 1 fails; let a unit tick set `exercise` -> test 4 fails. Each proven by removing the rule temporarily.
9. **Existing:** `roadmap-migration` T-M3c and V-UNITS probe must still pass; the browser pass (desktop and phone, light and dark) is done by the coordinator, not by tests.

## 6. Open questions

1. **Does Learn really jump from "START ticked" to "START + all PRACTISE ticked"?** Today Learn is the one core (START) tick; the spec line makes PRACTISE required, so most competencies need about 3.3 ticks instead of 1 (265 units over 86). **Recommend:** yes, as specified, disclosed as a migration effect on top of the 31 START changes (no users yet). **Alternative:** Learn = START only until Batch 5, PRACTISE shown but optional (contradicts the spec line).
2. **Keep the clause "stored status >= resources-done" in the Learn derivation?** **Recommend:** keep (it stops a recompute from un-completing a competency whose Learn was reached under the old rule, so no learner sees lost work). **Alternative:** drop it so Learn is purely derived (honest but regresses existing statuses and held competencies).
3. **Offer an explicit "Mark all N sections done" for a legacy whole tick?** **Recommend:** no in Batch 4 (never convert a tick the learner cannot verify; the line only explains). **Alternative:** a deliberate button on resource detail; it is not spreading on import, but it creates exactly the fabricated completion the audit warns about.
4. **Merge unit ticks across devices/tabs (union) instead of last-writer-wins?** **Recommend:** no, keep the existing whole-state rule so ticks and un-ticks behave like every other key; document it. **Alternative:** union-merge `units` (never loses a tick, but un-ticks resurrect). Needs its own conflict tests.
5. **Read-time fallback or a real migration for non-sectioned ticks?** **Recommend:** read-time fallback (no data rewritten, schema stays 4, older app still reads `resources`). **Alternative:** copy `resources[id]` to `units[id]` for non-sectioned resources in `sanitize` (one record per unit, but writes data on load and needs schema 5 to be safe with older devices).
6. **Where does a unit tick's status effect stop?** **Recommend:** only up to `resources-done` (as today). **Alternative:** none; ignore status and derive everything from units (a larger change that belongs to Batch 5's Today logic).

## Rulings (15 Dec 2026)

**Authority:** decided by the external reviewer (ChatGPT) under the owner's delegation, 15 Dec 2026. **Not owner-approved**; the owner can veto any of them in the final review.

- **Q1 to Q6: all six recommendations approved.** Learn is START plus every PRACTISE unit (so most competencies now need about 3.3 ticks, disclosed as a migration effect on top of the 31 START changes); the clause "stored status at least `resources-done`" stays; no "mark all sections" button; last-writer-wins sync stays; a read-time fallback (no migration, schema stays 4); a unit tick moves a status up to `resources-done` and no further.
- **Constraint 1.** Unit progress is separate from the Learn step. `learnDone/learnTotal` count completed START and PRACTISE units only and are never raised because `learned` or a stored status completes the step. When the step is complete but units remain, the panel says "Previously recorded as complete; N of M learning units remain unticked." (`learnNote` in `logic.js`).
- **Constraint 2.** A shared unit has one identity and one checkbox state, but counts for Learn only where it is START or PRACTISE in that competency. A unit that is REFERENCE or DEEPEN in one competency never blocks it, even if it is START elsewhere.
- **Constraint 3.** All four positions stay visible on the Learn tab; only START and PRACTISE count.
- **Constraint 4.** No unit tick sets exercise, criteria, evidence, topics, projects, challenges or Demonstrated. `enforceWrite` is not weakened (it only gains `units` in its list of key-sanitised maps).
- **Constraint 5.** No schema-migration side effects: legacy ticks stay where they are, the fallback is read-time only, and `sanitize`, import and export stay idempotent.
- **Constraint 6.** Last-writer-wins sync can lose a tick when two writes compete; documented in `before-after.md`.
- **One helper everywhere.** `unitDoneFor`, `resourceDone`, `resourceProgress`, `legacyWholeTick`, `setUnitTick` and `learnUnitsOf` in `model.js` are the only code that reads or writes a resource tick; `U-GUARD` fails if any other file under `src/` touches `progress.resources`.
- **Seeing Theory has 4 sections, not 3.** SF-01 places three of them; the fourth is used elsewhere. The design note's "three sections" refers to SF-01's placements.
- **Out of scope (Batch 8):** the old-tab overwrite risk in `docs/roadmap-plan/release-gates.md`.
- **Code-review correction (15 Dec 2026).** The Learn tab grouped by the legacy `tier`, against this note's own "position bands". It now groups by position (START, PRACTISE, DEEPEN, REFERENCE) using `POSITION_BAND` and one comparator (`byBandOrder`) exported from `sequence.js`, sorted by `order` explicitly; the visual flag is a marker on the row, not a group. `learnUnitsOf` orders START first, then PRACTISE, each by `order`, so `nextAction` no longer depends on array order.
