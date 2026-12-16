# Batch 4 before and after (15 Dec 2026)

Decisions are in `design.md` (Rulings), decided by the external reviewer under the owner's delegation, not owner-approved.

## What changes for a learner
- **Competency Learn tab:** every placement has its own checkbox (one per section for sectioned resources), grouped Start here, Practise, Deepen, Reference. Only Start here and Practise count for the Learn step. The tab shows `done/total` units. Before, one checkbox on the resource id served every row of a sectioned resource.
- **Learn step:** done when every START and PRACTISE unit of that competency is ticked (or "I learned this another way", or a status that already reached Learn). Before: the one START resource ticked. About 3.3 units per competency now (265 units over 86), 1 for the three competencies with no PRACTISE.
- **Resource detail:** a resource with sections lists them with checkboxes and "N of M done"; there is no whole-resource tick for it. A resource without sections keeps its one checkbox (its single unit).
- **Old ticks:** a whole-resource tick on a resource that is now sectioned is kept in the file and shown as a one-line note; it completes no section and no Learn step. Nothing is copied, moved or deleted by import or sync. (Known migration effect: with the 31 START changes and the PRACTISE units, a learner with old ticks may see Learn open where it looked finished; `learned` is not set to hide it.)
- **When the Learn step is complete but units remain** (old status or "learned another way"): "Previously recorded as complete; N of M learning units remain unticked." The count never reads full in that case.

## Every read and write of `progress.resources` (grep of `src/`)
| Where | Before | Now |
|---|---|---|
| `CompetencyDetail.jsx` Learn row (read and write) | one tick on the resource id | `unitDoneFor` to read, `tickUnit` to write the unit (`units`), statuses of every competency using the unit re-derived |
| `ResourceDetail.jsx` header checkbox | whole-resource tick | only for a resource with no sections, through `unitDoneFor` and `tickUnit`; sectioned resources show per-section checkboxes and `legacyWholeTick` note |
| `ResourcesView.jsx` Done filter (2 reads), table tick, memo dependency | `progress.resources[id]` | `resourceDone` (all units done); the memo depends on `progress` |
| `canvas/nodes.jsx` resource node "completed" | `progress.resources[id]` | `resourceDone` |
| `TopicDetail.jsx` row done | `progress.resources[id]` | `resourceDone` |
| `logic.js` `stepsOf` (Learn step, counts), `nextAction`, `derivedStatus` "touched" | core resources by `progress.resources` | `learnUnitsOf` with `unitDoneFor`; `learnDone/learnTotal`; next action is the first undone START then PRACTISE unit |
| `logic.js` `enforceWrite` | key-sanitised `resources` | also `units` |
| `model.js` (the helpers) | none | the only reads: the fallback for a **non-sectioned** resource (`unitDoneFor`), `legacyWholeTick` (reports a tick, never counts it), and the un-tick that clears both records of a non-sectioned unit (`setUnitTick`) |
| `store.js` `sanitize`, `inspectBackup` | load, archive unlisted ticks | unchanged (no migration, idempotent) |

`U-GUARD` in `scripts/roadmap-units.test.mjs` fails if any file under `src/` other than `model.js` and `store.js` reads or writes a resource tick.

## Sync and tabs: last writer wins
Unit ticks follow the same whole-state rule as every other key: a second tab or device that saves later replaces the earlier copy. If two writes compete (for example two devices each tick a different section before syncing), the later one wins and the other tick is lost. Not merged on purpose (design Q4). An older app that does not know `units` and saves over a newer copy would drop them; not tested.

## Tests
- `scripts/roadmap-units.test.mjs` (new, 16 tests): independence of sections, Learn from START and PRACTISE only, shared and mixed-position units, the explanation line, next action, legacy ticks never spreading, idempotent import and export (3 passes on 4 sources), status limits and `enforceWrite`, the read guard, store round trips (update, second tab, sync, restore), last-writer-wins.
- `scripts/roadmap-batch2.test.mjs`: A, B, C, F, G unchanged; D and E rewritten (the START tick alone no longer completes Learn; START plus every PRACTISE unit does).
- Mutation proofs (rule removed, test fails): legacy tick completing a sectioned whole unit (1), counting all positions (5), spreading a tick to sibling sections (5), a unit tick setting `exercise` (3), inflating `learnDone` (1), removing the note (1), un-tick clearing the legacy tick of a sectioned resource (2), and a direct `progress.resources` read in a screen (U-GUARD).

## Not done
- No browser check (the coordinator does it). No reordering, Today or Next-up change (Batch 5). `recommendations()` untouched. The Resources "3 of 8" totals and first-encounter default sort wait for Batch 5.
- Unverified: whether an older app overwriting a newer copy drops `units`.

## Code-review correction (15 Dec 2026)
- **Learn tab grouping:** was the legacy `tier` (core, visual, recommended, optional, reference); now position bands START, PRACTISE, DEEPEN, REFERENCE (`learnGroups` in `model.js`), each sorted by `order`. Headings come from the position only. An entry marked visual shows "◈ visual" on its row; there is no Visual group. Entries from before Batch 2 (the three leadership competencies, no `position`, no `order`) are placed by tier (core START, reference REFERENCE, the rest DEEPEN: shown, never counted) and keep their authored array order.
- **Order is explicit:** `learnUnitsOf` and `learnGroups` both sort with `byBandOrder` (the one comparator and `POSITION_BAND` in `sequence.js`); `nextAction` follows `learnUnitsOf`.
- **Tests:** `U-ORDER` (shuffled `learn` arrays, synthetic and the whole real curriculum, for units, groups and the visual marker) and `U-NEXT` (rewritten against SF-05's hand-written sequence, also on shuffled data). Both fail without the sorts (removed one at a time) and on the previous `model.js`, and pass now.
