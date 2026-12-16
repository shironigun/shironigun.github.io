# Batch 8 plan: release gates, RG-1 and a learner simulation

## Biggest gap first
RG-1 is a real, silent data loss on the day of the deploy, not a theoretical one. The live site (main) runs store schema 3, which has no `units` field. A probe ran the real schema-4 store with a stand-in localStorage and a copy shaped exactly as the schema-3 app writes it (its own state, no `units` key, `schema: 3`). The unit tick was lost on all three paths:
- A. An older tab saves while a new tab is open: the new tab's storage listener takes the copy, so units become {}, and the stored copy has none.
- B. Fresh load after an older tab saved: units become {}.
- C. The older app pushed its copy to the GitHub gist, and the new app pulls it (`replaceFromSync`): units become {}.

Nothing warns the learner. An older tab writes when he acts in it, and also when its storage listener merges challenge state and the result differs, which saves.

This is different from the Batch 4 "last writer wins" (U-STORE). That applies to every key between two copies of the same version, was ruled documented, and stays out of scope (Q6). RG-1 is an older version erasing a field it cannot see, even when that tab never touched units.

## 1. RG-1 mitigation (8a, code)
**Rule:** a copy written by an older app (no `schema` of 4 or more) is treated as having no opinion on units. Detection is by schema only, never by an empty `units`, because an empty `units` from a schema-4 copy is a real "no ticks".
- When the new app takes such a copy in, it keeps the unit ticks this browser already holds:
  - **storage event:** keeps the in-memory units;
  - **sync pull:** keeps the in-memory units; `inspectBackup` passes `fromOlder` with `next`;
  - **fresh load:** reads a shadow key, `roadmap-progress:units` = `{ units, savedAt }`, which `save()` writes after the main key. The older app never touches that key.
- **Reset guard:** if the older copy records a challenge reset later than `savedAt`, the learner reset everything in the older tab, so units are not restored.
- After keeping them, the app saves, which marks the change so sync pushes the units back to GitHub. It shows one toast: "An older version of the roadmap saved your progress in another tab or device. Your learning-unit ticks were kept here. Reload any other open roadmap tabs."
- **Explicit restore of an older backup** (`applyBackup`) is unchanged: a restore replaces, and Undo exists. The restore summary adds one line when the backup has no unit ticks and this browser has some: "This backup has no learning-unit ticks; restoring clears the N here. Undo brings them back."
- **Tests (real store, stand-in storage):**
  - A, B and C each keep the tick;
  - the reset-after case clears them;
  - a schema-4 copy with an empty `units` still clears them;
  - the shadow key is written on every save and only read for an older copy;
  - the toast appears once;
  - the summary line is shown.
- **Mutations:** remove the shadow read; remove the schema check (treat empty `units` as older); remove the reset guard. Each must be caught.
- **Release restriction** on top: the owner report tells the owner to reload every open roadmap tab, on every device, after the deploy.
- **Recorded disposition** in `release-gates.md`: the finding, the probe, the fix, the tests and the remaining risk. The remaining risk: an older tab that is never reloaded keeps writing copies without units, and each one is repaired on the next read; a backup exported from an older tab has no units.

## 2. Cross-tab acceptance checks as gates (8b, tests and docs)
- **Gate matrix** `docs/roadmap-plan/batch-8/gates.md`: one row per line of the tabs-final acceptance list. That's 4 order checks, 7 progress checks, 3 wording checks and 6 scenarios. Each row names the executable test(s) that prove it (file and test ID; for example PO-SPINE, TAB-RES-FILTER, TAB-RES-UNITS, P9, EV-WIRING and TX-FUNNEL-AGREES already exist) or a new test.
- **Guard test** `roadmap-release-gates.test.mjs`: every test ID named in the matrix exists in a file in the `npm test` list, so a gate cannot be deleted silently. New tests are added only for gaps. Expected gaps, to be confirmed by the matrix:
  - "every count, bar, funnel and matrix uses the same calculation": one test comparing the header, the Today tiles, the funnel, the layer × phase matrix total and the Ladder sum on random progress;
  - "no view claims career or job readiness": a render scan of every view for readiness or job wording outside the disclaimers;
  - "switch Map layouts: order, status and exceptions match": spine versus grid on real data.
- **Built-app checks** (the audit warns that checks must run against the built app): `npm run build`, then `vite preview`, then a scripted check in the browser at 1280 and 375 px, light and dark, covering the 6 scenarios:
  - tick a shared unit, and every view updates;
  - one FAQ section, and its siblings stay open;
  - all units done, exercise skipped: Learn is done, Demonstrated isn't;
  - a pillar filter, and the order is unchanged;
  - switching Map layouts;
  - importing an old backup, and no spread.
  The results (pass or fail per scenario, with the DOM figures read) go in `gates.md`.
- **Carried checks** from earlier batches: Map fit zoom at 1888 px; the P2 and P4 hubs by eye; the Map at phone width.

## 3. Learner simulation (8b)
- **Deterministic scripted learner** (a seeded generator) over the real store and logic. It runs 300 actions, mostly following Next up, with some random detours:
  - tick units;
  - mark the exercise;
  - tick criteria;
  - add evidence;
  - demonstrate when allowed;
  - validate some;
  - log sessions;
  - change the pillar filter;
  - export and import a backup halfway.
- **After every action, assert the invariants:**
  - every Demonstrated figure agrees (header, tile, funnel, matrix, Ladder);
  - the funnel is non-increasing;
  - Validated is no more than Demonstrated;
  - no locked competency is ever Demonstrated;
  - a resource tick never completes a topic, exercise, competency or project;
  - Next up is the first item not yet done in the shared sequence;
  - Deepen and Reference never block anything;
  - the export/import round trip changes nothing.
- **A short run in the built app:** 15 real clicks following Next up, reading the DOM figures after each, recorded in `gates.md`.

## 4. Split and release
- **8a:** RG-1 fix (code, its own PR).
- **8b:** gates, simulation and the carried checks (tests and docs, no product change unless a gate fails; a failing gate is fixed in 8b with your ruling).
- **Release:** after 8b merges, dev → main only with the owner's go-ahead. I send him the audit and the consolidated veto register. Then the live site is verified, including that reloading picks up the new app.

## Questions for your ruling
1. RG-1: the code mitigation above plus the reload instruction (recommended), or the release restriction alone? The restriction alone can't be enforced across devices: a tab left open on another device keeps writing.
2. Restoring an older backup: keep "backup wins" with the new summary line and Undo (recommended), or keep current units?
3. Gate form: matrix + existence guard + tests for the gaps (recommended), or one self-contained file re-asserting every gate?
4. Built-app checks: scripted DOM checks in the browser pane on `vite preview` at 1280 and 375 px, light and dark, recorded in `gates.md` (recommended)?
5. Simulation: 300 seeded actions with the invariants above after each, plus a 15-click run in the built app (recommended)?
6. Same-version last-writer-wins (U-STORE, documented in Batch 4) stays accepted and out of scope (recommended)? Per-key merging across devices is a sync redesign.
7. Two PRs, 8a then 8b (recommended)?

## Rulings (external reviewer, 16 Dec 2026, Roadmap Batch Review (4))
Q1 to Q7 approved with amendments. Plan approval only: not code, PR, merge or deployment approval.
- **B8-1** The reset guard compares active tombstone sets, not cross-device timestamps alone. The shadow stores a cleaned snapshot of `challengeReset` (`resets`, `undone`) with `units` and `savedAt`. Units are cleared only if the older copy has an active reset (in `resets`, not in `undone`) that is absent from the shadow's snapshot. A reset already present when the shadow was written, or an undone reset, does not clear them. `savedAt` is for diagnostics only.
- **B8-2** If the shadow write fails while the main write succeeds, save is not fully durable. It is reported through the existing durability mechanism, never as a full success.
- **B8-3** On all three paths, recovery saves the repaired schema-4 state and its shadow, marks the change so sync pushes it, and avoids any storage-event loop. One notification per recovery event.
- **B8-4** The raw incoming schema is captured before `sanitize`. Missing schema and schema 3 both trigger recovery; schema 4 with `units: {}` clears; a future schema keeps the existing rejection.
- **B8-5** Tests also cover: an invalid or corrupted shadow introduces no malformed unit IDs; a failed shadow write is reported; an old copy with no new active reset keeps units; a new active reset clears them; an undone reset does not; recovery saves and schedules sync without a loop. A, B and C each run against the actual store.
- **B8-6** The backup warning applies only to a backup with no `units` field, not to a schema-4 backup with an empty `units`. The count is computed at confirmation, not from a stale preview. The real preview and confirmation path and the resulting Undo are tested. `applyBackup` still lets the backup win.
- **B8-7** The existence guard checks that each named test ID is a registered `test(...)` in a file in the `npm test` list, not just a string.
- **B8-8** The gate matrix gives every tabs-final acceptance line its statement, test IDs, file, whether existing or new, and, for browser checks, the scenario and recorded result. No silent omissions.
- **B8-9** The built-app checks record the build commit, browser and viewport, action sequence, expected and observed DOM values, and pass or fail. They include: the recovery toast appears once, and repaired ticks persist after a reload.
- **B8-10** In the simulation, Next up is the first *ready* (unlocked), not-done item under the shared sequence and prerequisite rules. A unit tick may complete Learn and raise the status to resources-done, never more. Export/import compares meaningful progress, not raw JSON. The seed, action log and initial state are reproducible, with invariants asserted after every action. The 15 built-app clicks record the DOM figures after each click.
- Q2 backup wins with summary line and Undo. Q6 last-writer-wins stays accepted and out of scope, and the RG-1 record distinguishes the two.
- Q7: 8a merges into dev, then 8b branches from the updated dev.
- A gate failure that needs a change to curriculum structure, sequence semantics or proof-model meaning stops for a separate ruling.
- The release record says RG-1 is mitigated and tested, with residual risk until older tabs are reloaded.
- No dev → main without the owner's explicit go-ahead after the audit and veto register, then live verification including older-tab recovery.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
