# Batch 8a: RG-1 fix, unit ticks survive an older app's save

## Status
Committed on `feat/roadmap-batch-8a-rg1` (off `dev` at 1364448; dev with 7b, c7841b9, merged in, the only conflict the `npm test` file list). Re-review pending, no PR yet. On the merged head: `rm -rf dist; npm run build` 586 of 586 (dev's 567 plus 19 RG-1 tests). Claude reran it: `rm -rf dist; npm run build` 569 of 569, the new file 17 of 17, and the original RG-1 probe now keeps the tick on all three paths (A, B, and C with `fromOlder` passed as `sync.js` passes it).
- `npm run build` (roadmap-check, all tests, vite, prerender, SEO check): `ℹ tests 569`, `ℹ pass 569`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0`. SEO check: 39 pages, 2 title warnings (normal).
- New file `scripts/roadmap-rg1.test.mjs`: 17 tests at the implementer's build, run three times, 17 of 17 each time; 18 after the review fix (below).

## What changed
- `src/roadmap/store.js`
  - `isOlderCopy(raw)`: the raw schema is read before `sanitize`. Missing, or a number below 4, is older. Schema 4 and above is not.
  - `hasNewReset` and `keptUnits`: an older copy keeps the units held here, unless it has an active reset (in `resets`, not in `undone`) that the compared snapshot lacks. Sets are compared, not timestamps.
  - Shadow key `roadmap-progress:units` = `{ units, reset, savedAt }`, written by `save()` right after the main key. `loadShadow()` cleans it through `sanitize` (so malformed unit ids are dropped) and ignores a corrupt one. The reset snapshot goes through `cleanReset`.
  - Three paths: `initStore` (shadow, fresh load), the storage listener (in-memory units), `replaceFromSync(next, { fromOlder })` (in-memory units). `inspectBackup` now also returns `fromOlder`, and `summary.noUnits`.
  - `repaired()`: new `updated` stamp, `markChanged`, `save` (main key plus shadow), `saved()` listeners, one `showToast`. In `replaceFromSync` the existing `differs` pattern is used: a recovery counts as differing, so it is marked changed and the next sync pushes it.
  - `save()`: if the shadow write throws, `ok` is false, so `setDurability({ local: 'failed' })` and the change stays unsaved.
  - `backupUnitsWarning(summary)`: the restore line, with the count read from live state at the moment it is asked.
- `src/roadmap/sync.js`: passes `fromOlder` to `replaceFromSync`. The "Loaded your progress from GitHub" toast is now shown before the call, so the recovery toast is the one left on screen.
- `src/roadmap/Toolbar.jsx`: `UnitsNote` adds the restore line to the confirmation. It reads the live state while the dialog is open.
- `scripts/progress-write-registry.json`: three edits for the PATH-1 guard (the shadow `setItem`, the renamed initial-load line, the `replaceFromSync(next,` call). No new write path kind.
- `package.json`: the new test file is in the `test` list.
- `docs/roadmap-plan/release-gates.md`: RG-1 disposition.

## Tests (`scripts/roadmap-rg1.test.mjs`, real store, one new store instance per tab)
- RG1-A, RG1-B, RG1-C: each path keeps the ticks, saves schema 4 plus the shadow, bumps the change sequence, tells `saved()` listeners and shows the toast.
- RG1-C through the real `sync.js` and a mock gist: pull an older copy, then the next sync PATCHes the ticks back with schema 4.
- RG1-SCHEMA: missing schema, schema 3 and schema 0 recover; schema 4 with `units: {}` clears (paths A and B); a future schema is rejected by `inspectSynced` and gets no recovery.
- RG1-SHADOW: corrupt or wrongly shaped shadow is ignored; malformed ids are dropped and every kept id matches `UNIT_ID`.
- RG1-DURABLE: a failing shadow write gives `local: 'failed'` and `unsaved: true`; `retrySave` returns it to saved.
- RG1-SHADOW-EVERY-SAVE: the shadow follows every save, including a reset.
- RG1-GUARD (paths A, B and C each): no new active reset keeps units; a new active reset clears; an undone reset keeps; a reset already in the shadow does not clear units ticked after it, but a second unseen reset does.
- RG1-LOOP: a tab that hears its own save (echo on every main-key write) does one write, no second repair, no second toast. Two separate recoveries toast once each.
- RG1-NOTHING-HELD: an older copy and no ticks here: no toast, no write.
- RG1-RESTORE: a real `readBackup` preview, a tick made in between, the line shows the count at confirmation, `applyBackup` lets the backup win, `undo()` brings every tick back. No line for a schema-4 backup with empty units, nor when no ticks are held.
- The existing U-STORE tests are unchanged and pass.

## Mutations (each applied, `roadmap-rg1.test.mjs` run, then restored; the restored file passes 17 of 17)
1. Shadow read removed on load: 5 failed, including RG1-B and the three RG1-GUARD cases that use path B.
2. Schema check replaced by "units is empty": 1 failed, RG1-SCHEMA (schema 4 with empty units no longer clears).
3. Reset guard removed: 2 failed, "a new active reset clears" and "a reset already known".
4. Shadow write failure ignored: 1 failed, RG1-DURABLE.
5. Warning count taken from the preview (`summary.unitsHere`): 2 failed, both RG1-RESTORE tests (the tick made after the preview shows 2, not 3).

## Deviations from the ruling, each with its reason
- A failed shadow-only write: the whole save is reported as failed (`local: 'failed'`, unsaved), which shows the "not saved anywhere yet" banner although the main key did save. The ruling asks for "not a full success"; the existing durability state has no partial level, and adding one would be a larger change.
- Toast order on a sync pull: the "Loaded your progress from GitHub. You can undo straight after." toast is shown before `replaceFromSync`, so on a recovery the recovery toast replaces it and that Undo button is gone from the toast. Undo itself still works through the stack. Reason: one toast on screen at a time, and the ruling wants the recovery one visible.
- The restore line's count is live while the dialog is open (a component reading the store), not a number frozen at confirmation click. It is therefore at least as fresh as "computed at confirmation".
- `inspectBackup` gained `fromOlder` and `summary.noUnits`. The registry file for the PATH-1 guard needed three line edits (listed above). Neither was named in the ruling.
- Schema 0 and a missing schema both count as older, as do non-numeric schemas. The ruling names missing and 3.

## What I checked and what I did not
Checked: the 17 new tests (3 runs), five mutations, the full build with all 569 tests, and the PATH-1 write guard.
Not checked:
- Real browsers: two real tabs, a real `storage` event, a real older build. The storage event, the toast and the Toolbar line were exercised only through the stand-in harness and a source read; the React `UnitsNote` was not rendered. The built-app check belongs to 8b (B8-9).
- A real older tab that keeps writing. Each of its writes is repaired by the new tab on the next read; whether the two tabs could trade writes in a loop was reasoned from the code (the repaired copy is schema 4, so the new tab never repairs it again), not run against a real older build.
- A browser with no shadow yet (first load after deploy): nothing to restore, as no new-app ticks exist there. Reasoned, not run.
- Closed in 8b (Claude, 16 Dec 2026): two real tabs with a real `storage` event, in both directions, and the rendered restore line, on the built app (`batch-8/gates.md`). Still not run: a real older build; the older copy was written by hand in its shape.

## Review fix (8a code review, 16 Dec 2026): a newer app's copy
- **Finding (reviewer):** the storage listener took a copy written by a newer app (a schema above 4): it sanitised it to this version's shape, which drops fields it does not know, and could later save that over the newer data. The sync path already refused it; the storage path did not. This behaviour predates 8a, but 8a's own test encoded it.
- **Fix (Claude):** on a storage event whose raw schema is above this app's, the tab keeps its in-memory state, runs no recovery, writes nothing back and shows one toast: "A newer version of the roadmap saved your progress in another tab. Reload this page to use it. Changes made here are no longer saved." From then on `save()` in that tab writes nothing (each write would put the older schema over the newer copy) and reports `local: 'failed'`, so the unsaved state is shown honestly.
- **Test:** RG1-NEWER (state unchanged, the stored newer copy byte-identical, one toast, no `saved()` notification, a later change not written and reported unsaved). The old "no recovery for a future schema" lines in RG1-SCHEMA now only check the sync rejection. Mutations: removing the listener guard fails 1 test; removing the `save()` guard fails 1 test. `rm -rf dist; npm run build` 570 of 570; the file 18 of 18.
- **Second channel (8a re-review, 16 Dec 2026):** the reviewer found that a stale tab could still push to GitHub, because `update()` fires `saved()` even when `save()` refuses and sync schedules on `saved()`. Fix: `isStaleTab()` in the store; `syncNow` checks it before any request (no read, no conflict prompt) and again after its reads, before any write (a tab that turns stale mid-sync does not PATCH). It fails with "A newer version of the roadmap is open in another tab. Reload this page to sync." and the tab stays unsaved. Test RG1-NEWER-SYNC uses the real `sync.js` with `startSync` (the app's own save-to-sync hook) and a mock gist. Part 1: the newer copy arrives while the scheduled sync is reading, and nothing is PATCHed. Part 2: a later change makes no request at all, no PATCH and no POST; the newer local copy is byte-identical, and the tab is unsaved, not synced. Mutations: without the first check 1 test fails (a request is made); without the second 1 test fails (the mid-sync PATCH). `rm -rf dist; npm run build` 571 of 571; the file 19 of 19.
- **Not covered:** a fresh load of this app after a newer app wrote (a stale cached page opened later) still sanitises the newer copy. That needs an older build to be opened after a newer one, which this release cannot cause; recorded as residual risk.
- **Precision (external reviewer, 16 Dec 2026):** `connect()` checks the token (`/user`) and finds the gist (`/gists` list) before `syncNow`, so those two requests happen before the stale-tab guard; neither reads nor writes progress.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
