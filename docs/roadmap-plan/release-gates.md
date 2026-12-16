# Release gates carried to Batch 8

Items the external reviewer ruled must be real acceptance gates before `dev` goes to `main`. Each needs an explicit disposition before deployment.

## RG-1: an older open tab writing after a newer one (from Batch 4, 15 Dec 2026)
- **Risk:** a tab still running the previous app version (schema 3) saves after the new version has stored unit ticks, and its whole-state write drops `units`. The newer app refusing a higher schema protects the other direction only.
- **Required:** a test of an older instance writing over a newer copy, a finding on whether `units` can be lost, a defined mitigation or release restriction, and a recorded disposition.
- **Authority:** the external reviewer under the owner's delegation, 15 Dec 2026. Not owner-approved.

### RG-1 disposition (Batch 8a, 16 Dec 2026): mitigated and tested, with residual risk until older tabs are reloaded
- **Finding:** yes, `units` can be lost. The live site runs store schema 3, which has no `units` field and writes its whole state without one. The schema-4 store then dropped every unit tick on three paths: a storage event in an open new tab, a fresh load, and a sync pull of a copy the older app had pushed. Nothing warned the learner. An older tab writes when he acts in it, and also when its own storage listener merges challenge state and the result differs.
- **Probe:** the real schema-4 store, a stand-in localStorage, and a copy built as `structuredClone(newState)` with `units` deleted and `schema` set to 3. Each of the three paths ended with `units` equal to `{}`.
- **Fix (Batch 8a):**
  - A copy is "older" by its raw schema only: missing, or below 4. It has no opinion on units, so this browser keeps the units it holds. An empty `units` is never the test: schema 4 with `units: {}` is a real "no ticks" and clears them. A future schema keeps its existing rejection.
  - Storage event and sync pull keep the in-memory units. A fresh load reads a shadow key, `roadmap-progress:units`, which every save writes after the main key and the older app never touches. It holds the units and a cleaned snapshot of the reset record.
  - Reset guard: the units are cleared only if the older copy has an active reset (in `resets`, not in `undone`) that the snapshot being compared against does not have. That snapshot is the shadow's on a fresh load and the in-memory state's on the other two paths. Sets are compared, not timestamps.
  - Recovery is a real change: the repaired state and the shadow are saved, the change is marked so sync pushes the units back to GitHub, and one toast is shown. The repaired copy is schema 4, so a tab hearing it does not repair again.
  - A shadow write that fails while the main write succeeds is reported as a failed local save, never as a full success.
  - Restoring a backup that has no `units` field still lets the backup win. The confirmation adds one line, with the count read when he confirms, and Undo brings the ticks back.
- **Tests:** `scripts/roadmap-rg1.test.mjs`, in `npm test`, against the real store. Three mutation proofs (shadow read removed, schema check replaced by "units is empty", reset guard removed) plus two more (shadow failure ignored, warning count taken from the preview) each fail the intended test. Details in [batch-8/pr-8a.md](batch-8/pr-8a.md).
- **Residual risk:**
  - An older tab that is never reloaded keeps writing copies without units. Each is repaired on the next read by a new tab, but while it stays open and writing, the repair repeats.
  - Backups exported by older apps have no units. Restoring one clears the ticks here (with the warning and Undo).
  - A browser that has never run the new app has no shadow, so a fresh load there has nothing to restore. It cannot hold ticks either, as only the new app makes them.
  - The reverse direction is guarded in an open tab: a copy saved by a newer app in another tab is not taken, and that tab stops writing, to this browser and to GitHub, until it is reloaded (8a review fixes). A fresh load of an older build after a newer one wrote is not guarded; this release cannot cause it.
  - Release instruction for the owner: after the deploy, reload every open roadmap tab on every device.
- **Not the same as same-version last-writer-wins.** The Batch 4 finding (U-STORE) is two copies of the same version overwriting each other, key by key. It was ruled documented and accepted and stays out of scope; per-key merging across devices is a sync redesign. RG-1 is an older version erasing a field it cannot see, even when that tab never touched units. The first is a limit of the design, the second was a defect, and only the second is fixed here.
- **Status:** mitigated and tested; open until older tabs are reloaded after deploy.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
