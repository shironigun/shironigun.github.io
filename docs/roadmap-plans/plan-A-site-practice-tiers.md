# Roadmap v1.4.0 practice tiers (site) Implementation Plan, revision 13

> **Revision 6** amends, in place:
> - one archive kind, `review`, for score and note conflicts (MG-4 corrected);
> - key- and operation-specific guard exemptions, plus IndexedDB and Cache Storage mutation methods;
> - the new resource-practical layer is in its own document (`resource-practical-audit.md`) and is **not yet** part of this plan's tasks (decision R1).
>
> **Revision 5** amended: the hour reconciliation (override terms), PATH-1 (repo-wide), durability under a storage failure, and restore and ordering rules. Every amendment is made in place; nothing older contradicts it.
>
> **Revision 4** was targeted. It changes the hour reconciliation, the progress-path inventory, the merge determinism and paths, the guard, D6, the validation contract and the storage-quota path. Everything else is unchanged from revision 3, and the plan stays self-contained.

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers:subagent-driven-development, task by task. Steps use checkbox (`- [ ]`) syntax.
>
> **Execution rules:**
> - **Before the next task starts:** a reviewer gates every foundational task (0–7), and the **P1–P5 guard** (Task 0) must pass at the end of Tasks 1–7 and 10.
> - **Task 9 is a hard stop** for his visual approval.
> - **Scope:** do not expand it. If the code differs from what this plan states, stop and report.
> - **No commit, push or deploy** without his authorisation.
>
> This revision is **self-contained**: nothing depends on revisions 1 or 2.

**Goal:** add mini-projects M1 and M3 and six non-blocking, honour-system practice challenges to /roadmap; derive the headline hours from content. Nothing changes for P1–P5, the generated curriculum, or any recorded progress.

**Architecture:**
- **Content:**
  - New content lives in a hand-edited `src/content/roadmap/practice.json`, merged in `ladder.js`.
  - Mini-projects join `curriculum.projects` with `kind: 'mini'`.
  - Challenges are separate: `curriculum.challenges` for content, `progress.challenges` for attempts.
- **Saved progress** moves to schema 3.
- **Merge rules for recorded work:**
  - imports and sync-conflict resolutions **union** challenge attempts;
  - submitted-attempt conflicts and score conflicts go to a **recoverable conflict archive**;
  - the archive itself is unioned and survives export, import and sync;
  - every merge is idempotent.

**Tech stack:** React 19, Vite 6, CSS Modules, Node test runner, Node 20 in CI.

**Spec:** `project-ecosystem-final-decision.md` and `project-ecosystem-corrections.md`, as amended, plus the decisions below. Where they differ, **this plan's decisions govern**. In particular, M3 credits only EV-15, GV-14 and AI-28 (A1 of the 12 Dec review), which supersedes final-decision §3.5.

## Global Constraints

- **Repo and copy:** the repo is public; no personal information, location or product name. Follow `docs/content/content-rules.md`. Use product voice.
- **Never edit `src/content/roadmap/curriculum.json`** (it is generated).
- **Ids are M1 and M3.** M2 is reserved (rejected) and never used.
- **P1–P5 are unchanged in every field and link.** No mini-project or challenge is in any `prereqs`.
- **M3 evidence label (verbatim):** "Self-study controlled simulation. It shows operational reasoning, incident handling and release discipline against faults you did not choose. It is not an independently proctored blind test, and not evidence of operating a production AI product with real users."
- **Challenge label (verbatim, wherever a challenge appears):** "Self-study, honour system. The reference answers are in this site's public source. The app shows them only after you submit, but it does not protect them."
- **Simulator report wording (verbatim):** "Pasted simulator report states: {variant} (run {runId}, kit {kitVersion}). This site does not verify the report or its signatures." The site validates the **shape** of the pasted metadata only, never its authenticity.
- **No operation silently removes recorded work.** Every path either keeps the work (by union or archive) or asks first and offers Undo.
- **No commit, push or deploy** without his authorisation.

## Hour accounting (one canonical calculation)

The app merges three sources, so the app total is **not** the raw file's total. The 76 h difference is the ladder's three leadership competencies.

| Term | Source | Current value |
|---|---|---|
| `rawCompetencyHours` | Σ hours of the 86 competencies in `curriculum.json` | 1,794 |
| `rawProjectHours` | Σ hours of P1–P5 in `curriculum.json` | 325 |
| `rawContentHours` | `rawCompetencyHours + rawProjectHours` | 2,119 |
| `ladderCompetencyHours` | Σ hours of the competencies in `ladder.json`: LD-01 (24) + LD-02 (28) + LD-03 (24), all phase 6 | 76 |
| `practiceProjectHours` | Σ hours of `practice.json` mini-projects: M1 (9, phase 2) + M3 (18, phase 5) | 0 before Task 4, then 27 |
| `rawMetaHours` | Raw `meta.hours`, typed into the generated file | 2,124 (stale) |

**Canonical calculation (Task 1), with no hard-coded total.** The **application total is computed directly** from the merged items. The decomposition is a **reconciliation** that must agree with it:

```text
mergedAppHours = Σ merged competency hours + Σ merged project hours          (canonical)
phase[p].hours = Σ merged competency hours in p + Σ merged project hours in p
Σ phase[p].hours = mergedAppHours

Reconciliation:
mergedAppHours = rawContentHours
               + ladderCompetencyHours            (ladder.json competencies)
               + practiceProjectHours             (practice.json mini-projects)
               + overrideAddedHours               (overrides.newCompetencies)
               − overrideRemovedHours             (raw competencies merged away by overrides)
               + overrideDeltaHours               (Σ over raw items kept: merged hours − raw hours)
```

- **Every override operation the schema allows, and its reconciliation term (revision 9; read from `applyOverrides` in `src/roadmap/ladder.js`):**

| Operation | Effect on hours | Term |
|---|---|---|
| `newCompetencies` (add a competency) | Adds its hours, in its phase | `overrideAddedHours` |
| `competencies[id].set.hours` | Changes a kept competency's hours | `overrideDeltaHours` |
| `competencies[id].set.phase` | **Moves hours between phases**; the total doesn't change | `overridePhaseMoves` (per-phase only) |
| `mergeInto` (merge a competency away) | **Removes its hours entirely.** They are **not** added to the absorbing competency; only its topics move | `overrideRemovedHours` |
| `projects[id].set.hours` | Changes P1–P5 hours | `overrideDeltaHours` |
| `projects[id].set.phase` | Moves project hours between phases | `overridePhaseMoves` |
| **Adding or removing a project** | **Not possible:** the schema has no `newProjects` and no project merge. **Prohibited.** **Validator (readiness amendment): `ajv`** (its draft 2020-12 build, strict mode) as a **dev dependency only**, used by `roadmap-check.mjs` at build time and never imported by `src/`, so it's never in the browser bundle. A static test asserts that no `src/` file imports `ajv`. *ChatGPT recommends it; adding the dependency awaits Mahmood's approval.* Today an unknown top-level key such as `newProjects` is **silently ignored**, so Task 3 adds a check: `roadmap-check` refuses any top-level override key outside this table. **Revision 10: the check is recursive.** A schema, `overrides.schema.json` (JSON Schema draft 2020-12), defines each operation's shape. **Revision 11 separates two kinds of object:**
  - **Fixed-shape objects** (an operation such as a `set` block, a `treeEdit` entry's operation object, or the object form of a `mergeInto` value) use `additionalProperties: false`, so an unknown property fails.
  - **Maps keyed by a target** use `propertyNames` plus `additionalProperties: {$ref: <the value's schema>}`. They accept any key matching the pattern, and validate every value:
    - `competencies`: competency ids, `^[A-Z]{2}-\d{2}$`;
    - **`mergeInto` (revision 12, checked against `applyOverrides` in `ladder.js`):** a **map keyed by the competency being merged away** (`^[A-Z]{2}-\d{2}$`). Each value is `oneOf`:
      - a string: the absorbing competency's id, with the same pattern;
      - a fixed-shape object `{to, fold}` (`additionalProperties: false`), where `to` is the absorbing id and `fold` is itself a map from moved-topic title to target-topic title. **Both the keys and the values of `fold` are validated by the topic-title rule below** (`propertyNames` for the keys, the same `pattern` for the values), and `applyOverrides` separately checks that each key exists in the merged competency and each value in the absorbing one (it already does: "has no topic … to fold", "no topic … to fold … into").

      So `mergeInto` is a target-keyed map whose values are an operation, and both readings in revisions 10 and 11 describe the same shape;
    - `projects`: `^P\d+$`;
    - `treeEdit` and `treeRes`: topic titles matching `^\S(.*\S)?$` (non-empty, not only whitespace, with no leading or trailing whitespace). All 4,868 topic titles in the current curriculum match it (checked in revision 12);
    - `learnPatch` and `learnUse`: resource ids, `^[a-z0-9-]+$`.

  **Whether a target actually exists is a separate, semantic check** made by `applyOverrides` after the schema passes. It reports with a different prefix (`overrides target:`) from schema errors (`overrides schema:`), so the two never mix.

  The shapes it defines: `set`'s allowed fields per item type, `replace` as arrays of `[from, to]` pairs, `remove`, `add`, `learnPatch`, `learnUse`, `treeRes`, `treeEdit` with its allowed keys (`drop`, `rename`, `type`, `dropRes`, `resNote`, `dedupe`, `kids`, `kidsFirst`), `mergeInto` as an id or `{to, fold}`, and so on. **An unknown nested key, or a malformed shape, fails `roadmap-check`** | — |
| `pillars`, `meta.set`, `resources`, `resourcePatch`, text `replace`/`add`/`remove`, `learnPatch`, `treeRes`, `treeEdit` | **No effect on hours.** `meta.set.hours` changes only the diagnostic `rawMetaHours` | — |

  - **Per phase, the reconciliation is** `phase[p] = raw[p] + ladder[p] + practice[p] + added[p] − removed[p] + delta[p] + movedIn[p] − movedOut[p]`. The phase moves sum to zero over all phases.
  - **No partial application:** `applyOverrides` collects errors and keeps going, so a merged result can be partly patched. **The guarantee is at build level, and it exists today:** `npm run build` runs `roadmap-check` first, and it exits 1 on any override error (checked in `package.json` and `scripts/roadmap-check.mjs`), so a partly patched curriculum can never be built or deployed. Task 1 adds a unit test for this.
- **Overrides cannot target M1 or M3.** Practice items are appended after overrides run, so an override naming one fails `roadmap-check` with "overrides: project M1 does not exist". Mini-project hours are changed only in `practice.json`.
- **Today** the three override terms are 0, because `overrides.json` is `{}`.

**Tests** compute every term from the files or fixtures, and assert the relations only:

| Test | What it checks |
|---|---|
| **H-1** | `rawContentHours` equals the raw file's sum |
| **H-2** | **No overrides:** the reconciliation equals the canonical total |
| **H-2a** | Fixture: **an existing competency gets +5 h** by override. `overrideDeltaHours = +5`, the canonical total rises by 5, the reconciliation agrees, and its phase rises by 5 |
| **H-2b** | Fixture: **an existing major project (P4) gets −2 h** by override. Delta −2; the total, reconciliation and phase 4 all agree |
| **H-2c** | Fixture: **a competency added** via `newCompetencies` and **one merged away**: the added and removed terms are correct, and they agree |
| **H-2d** | Fixture: **an override targeting `M1`** fails with "project M1 does not exist", and the totals are unchanged |
| **H-2e** | Fixture: **a competency gets +3 h and a project −4 h together.** Each delta is counted separately, the total changes by −1, and both phases reconcile |
| **H-2f** | Fixture: **an override for a nonexistent target, an unknown top-level key** (for example `newProjects`), **an unknown nested key inside a fixed-shape object** (for example `treeEdit["Some topic"].renme`), **a map key that breaks its pattern** (for example `competencies["ev03"]`), **or a malformed shape** (for example `replace` given a string). The schema cases report `overrides schema:` and the missing target reports `overrides target:`. For each: `roadmap-check` exits non-zero, and **no `dist/` exists afterwards, even if one was there before.** (Readiness amendment: the `&&` chain only prevents a **new** build; a stale `dist/` from an earlier build would survive.) So **Task 3 changes the `build` script to start with `node -e "require('fs').rmSync('dist',{recursive:true,force:true})"`, before `roadmap-check`.** The test runs **once per invalid fixture** (every failure category above): each time it creates `dist/` with a sentinel file, runs `npm run build`, and asserts that the build fails **and** `dist/` is absent |
| **H-2i (revision 11)** | Fixture: **valid dynamic keys are accepted:** a `treeEdit` keyed by a real topic title containing spaces and punctuation, a `competencies` entry for `EV-10`, a `learnUse` for a real resource id, and **both `mergeInto` forms** (a plain id, and `{to, fold}` with a real topic pair). `roadmap-check` passes, and the build succeeds |
| **H-2j (revision 12)** | Fixture: a `treeEdit` key that is empty, or only spaces, or has a trailing space, and a `mergeInto` object with an extra property (`{to, fold, why}`): each fails with `overrides schema:` |
| **H-2k (revision 13)** | Fixture: a `fold` with a whitespace-only **key**, and one with a trailing-space **value**, each fail with `overrides schema:`. A `fold` naming a topic that doesn't exist fails with `overrides target:` |
| **H-2g** | Fixture: **a competency moved from phase 2 to phase 3** with `set.phase`. The total is unchanged, phase 2 falls and phase 3 rises by its hours, and the per-phase reconciliation agrees |
| **H-2h** | Fixture: **a competency merged away.** Its hours leave the total (`overrideRemovedHours`), and the absorbing competency's hours are unchanged |
| **H-3** | `Σ phase hours = mergedAppHours`, and for each phase, its hours equal its competency hours plus its project hours (run on the real files and on every fixture above) |
| **H-4** | `roadmap-check` prints the reconciliation line with every term, and warns (not fails) when `rawMetaHours ≠ rawContentHours` |

No test compares `rawMetaHours` with `mergedAppHours`.

## Decisions

| # | Decision |
|---|---|
| D1 | Ids M1 and M3; M2 reserved. |
| D2 | Mini-project hours count in `mergedAppHours`: M1 = 9 h, M3 = 18 h. |
| D3 | Challenge time is excluded from all hour measures and shown separately. |
| D4 | "Next project" means major projects only. |
| D5 | **Amended 12 Dec 2026 (his decision): challenges now also appear in the Projects tab** (transit line, board and header); see the decisions log, "every practical item is on the line and the board". Original: Challenges appear on the Overview card, competency pages and search, plus a drawer. No new tab; not in Projects. |
| D6 | **Amended 12 Dec 2026 (his decision): P1–P5 keep their relative order, phase membership and branch topology, not their absolute x, and the transit line may add zoom and more horizontal scroll;** see the decisions log. Original: **The Map tab's canvas is unchanged:** it draws major projects only, as today. **The Projects tab's transit line keeps every P1–P5 station, position, branch and dependency exactly as today.** M1 and M3 may be added there only as **halts** that move no existing station (test L-2). The Task 9 screenshot is a hard stop for his approval. |
| D7 | `mergedAppHours` is derived from merged content. `rawMetaHours` is fixed separately at the private generator source. |
| D8 (new) | **M3 credits EV-15, GV-14 and AI-28 only.** GV-08 stays an M3 prerequisite and keeps its P5 credit. |

## Review Focus

1. **A submitted-attempt conflict,** including equal timestamps and three devices, keeps every version recoverable and merges the same way in any order (`MG-3`, `MG-10`, `MG-13`).
2. **Score or review edits on two devices** never silently overwrite each other (`MG-4`, `MG-12`); neither do concurrent drafts (`MG-11`, `MG-14`).
6. **Another tab, undo, pull and push** keep challenge work (`PATH-2` to `PATH-5`); a full storage quota keeps the session working (`Q-1`).
3. **The archive and overflow** survive sync, export and import cycles, and merges are idempotent (`MG-6`, `MG-7`, `MG-8`).
4. **The ten-attempt limit is per challenge** (`LC-9`).
5. **M1 in phase 2 with P1** stays off the branch track (`L-1`).

---

### Task 0: P1–P5 guard (baseline before any change)

**Files:**
- Create: `scripts/make-p1p5-baseline.mjs`. It reads `curriculum.json`, `ladder.json`, `overrides.json` and `store.js`'s `sanitize` **from the git objects of commit `66e3cce`** (`git show 66e3cce:<path>`), never from the working tree. It refuses to run if `git cat-file -e 66e3cce` fails.
- Create: `scripts/roadmap-p1p5-guard.test.mjs`, `scripts/fixtures/p1p5-progress.json`, `scripts/fixtures/p1p5-baseline.json` (the generated output, committed).
- Modify: `package.json`. Add `"test:guard"`, and include the guard in `"test"`.

**Approved differences:** the only differences allowed against the baseline are listed in this table. Anything else fails the guard.

| Object | Allowed difference |
|---|---|
| P1–P5 project objects | An added field `kind`, which must equal `'major'`. Nothing else |
| Competency `projects` arrays | **Only** `'M1'` appended to AI-20, EV-07 and EV-14, and `'M3'` appended to EV-15, GV-14 and AI-28. Order: the existing entries unchanged and first |
| Saved progress (schema 2 → 3) | `schema: 3`, plus the new keys `challenges`, `archived.challengeConflicts` and `archived.challengeOverflow`. Every other key byte-identical |

**Tests:**
- **G-1:** each **entire** P1–P5 object deep-equals its baseline object, apart from the allowed `kind`, which must be `'major'`.
- **G-2:** for **all 89 competencies**, the whole of `prereqs`, `recommended`, `related` and `projects` equals the baseline, apart from the allowed appends.
- **G-3:** progress structures. Two fixtures:
  - `p1p5-progress.json`: P1 validated with a link and reviewer; P2 delivered and held; P3 in progress with 3 deliverables; P4 not started; P5 locked.
  - `schema2-full.json`: a real-shaped v1.3 export.

  Each goes through `sanitize` → `inspectBackup` → JSON round trip → `sanitize`. Every key equals the baseline `sanitize` output apart from the allowed schema-3 additions, and every `projects.P*` entry is byte-identical.
- **G-4:** `projectState`, `satisfied`, `isLocked`, `isHeld` and `projectViews` (P1–P5 entries, with `kind` allowed) on the fixtures equal the baseline values.

**Steps:**
- [ ] Write `make-p1p5-baseline.mjs` and generate the baseline from `66e3cce`.
- [ ] `npm run test:guard`. Expected: PASS.
- [ ] Reviewer gate.

### Task 1: Hour measures

**Files:**
- Modify: `src/roadmap/ladder.js`. In `mergeLadder`, compute `hours` from the merged competency and project hours, instead of from `cur.meta.hours`.
- Modify: `scripts/roadmap-check.mjs`. Add a **warning, not an error**, when `rawMetaHours !== rawContentHours`.
- Test: `scripts/roadmap-practice.test.mjs` (new; add it to `"test"`).

**Tests:** H-1 to H-4 from "Hour accounting". They are relational, with no hard-coded total.

**Steps:**
- [ ] Write H-1 to H-4. H-3 fails today: the headline is `rawMetaHours` (2,124) plus 76, which gives 2,200, not the phase sum of 2,195.
- [ ] Implement.
- [ ] PASS.
- [ ] Add a line to `docs/decisions.md`: `rawMetaHours` should be fixed at the generator source.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 2: The practice merge

**Interfaces:**
- `mergeLadder(cur, lad, ov, practice = {})`.
- Generated projects get `kind: 'major'`; `practice.miniProjects[]` are appended with `kind: 'mini'`.
- Each mini-project's id is appended to the `projects` of exactly the competencies in its `competencies` list.
- `curriculum.challenges = practice.challenges || []`.
- Mini-project hours are added to their phase.

**Files:**
- Modify: `ladder.js`, `src/roadmap/data.js:9`, `scripts/roadmap-check.mjs:9`, `scripts/roadmap-progress.test.mjs:12`, `scripts/roadmap-edits.test.mjs:19`, so all four pass `practice.json`.
- Create: `src/content/roadmap/practice.json` (empty arrays for now).

**Tests:**
- **PR-2:** a fixture `M1` gets `kind 'mini'`, and its competencies list `M1`.
- **PR-3:** P1–P5 are unchanged; the guard covers this too.
- **PR-4:** a fixture of `{ M1 at 9 h in phase 2 }` raises phase 2 by exactly 9; `mergedAppHours === sum(phases)`; challenge minutes are not counted.
- **PR-5:** `curriculum.challenges` equals the fixture.
- **PR-6:** a fixture containing `M2` is rejected: "M2 is reserved (rejected candidate)".

**Steps:**
- [ ] Write the tests. FAIL.
- [ ] Implement. PASS.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 3: Validation

**Files:**
- Modify: `ladder.js` (export `practiceErrors(cur)`), `scripts/roadmap-check.mjs`.

**The content contract.** Every rule has a test that feeds one bad fixture and expects exactly one matching error.

| Rule | Test |
|---|---|
| **Mini-project fields, and their types:** `id` (string), `name` (string), `summary` (string), `phase` (integer 1–6), `hours` (integer 1–60), `prereqs` (string[]), `recommended` (string[]), `competencies` (string[], at least 1), `deliverables` (string[], at least 1), `criteria` (string[], at least 1), `independence` (string). **Optional:** `simulation` (boolean), `evidenceLabel` (string), `kitUrl` (string, empty or `https://`). No other fields | PV-13 |
| **Challenge fields, and their types:** `id`, `type`, `title`, `phase` (1–6), `bestAfter` (string[], at least 1), `minutes` (20–60), `domain`, `format` (`text` or `qa10`), `objective`, `brief`, `rubric` (array of `{key, label, weight}`, unique keys, integer weights summing to 100), `materials`, `reference` (filenames), `honourSystem: true`. No other fields | PV-14 |
| **No duplicate ids** within practice, or against competency, project, phase or resource ids | PV-15 |
| Every `prereqs`, `recommended`, `competencies` and `bestAfter` id resolves | PV-4, PV-16 |
| Prerequisite closure stays within the mini-project's phase (below) | PV-2 |
| No practice id appears in any `prereqs` | PV-5 |
| `simulation` requires the verbatim `evidenceLabel` | PV-6 |
| Practice merge **only appends** the mini-project id to the listed competencies' `projects`; no other competency field changes (compared with the merge without practice) | PV-17 |
| The challenge `materials` and `reference` files exist, parse, and have the required shape | PV-7, PV-8, PV-11 |

**Rules and tests (one bad fixture each):**
- **PV-1:** mini-project ids match `/^M(1|3)$/`; `M2` is reserved.
- **PV-2:** the prerequisite closure stays within the mini-project's phase. M1's closure is phase 2 or earlier with no project. M3's is phase 5 or earlier, containing `P2` but not `P3` or `P4`.
- **PV-3:** challenge rubric weights sum to 100.
- **PV-4:** `bestAfter` ids exist.
- **PV-5:** no challenge or mini-project id appears in any `prereqs`.
- **PV-6:** `simulation: true` requires `evidenceLabel`, equal to the verbatim label.
- **PV-9:** every challenge has `honourSystem: true`.
- **PV-10:** a static scan finds reference files imported only by `src/roadmap/ChallengeReference.jsx`.
- **PV-12:** challenge `type ∈ {diagnostic, defence}`; `defence` requires `domain === 'own'` and `format === 'qa10'`.

**Steps:**
- [ ] Write the tests. FAIL.
- [ ] Implement. PASS.
- [ ] `node scripts/roadmap-check.mjs`: 0 errors.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 4: Content for M1, M3 and the challenges

**File:** `src/content/roadmap/practice.json`

| Field | M1 | M3 |
|---|---|---|
| name | Refund-request extraction app | Operations lifecycle |
| phase | 2 | 5 |
| hours | 9 | 18 |
| prereqs | `EV-07` | `P2, EV-13, EV-15, GV-14, AI-28, EV-11, GV-08` |
| recommended | `AI-31` | `P4, AI-29, PM-17, EV-16` |
| competencies (credit) | `AI-20, EV-07, EV-14` | **`EV-15, GV-14, AI-28`** |
| other | — | `simulation: true`; `evidenceLabel` verbatim; `kitUrl: ""` until Plan B is accepted as ready |

**M1:**
- Deliverables are final-decision §2.2 plus the traceability matrix. **Every criterion maps to at least one verification method:** an existing automated test, a newly added automated test, or a documented manual check (procedure, expected result, actual result, evidence). Safety-critical and objectively measurable behavioural criteria are automated wherever practical.
- Criteria are those of corrections §4, as amended.

**M3:**
- Deliverables are the operations pack and ledger from final-decision §3.4, as amended by corrections §1–§3.
- The completion criteria and the pass rule (70 or more, a recorded decision, no release without a gate record) come from Plan B, revision 4, Task 7.
- **While `kitUrl` is empty**, the panel shows "The simulator kit is not ready yet. This mini-project can't be started." Its deliverable checkboxes are disabled with that reason. M3 is never shown as startable or completed.

**Challenges** (`honourSystem: true` on all):

| Id | type | bestAfter | phase | minutes | domain | format |
|---|---|---|---|---|---|---|
| CH1 | diagnostic | EV-14 | 2 | 45 | insurance claims | text |
| CH2 | diagnostic | PM-12 | 2 | 40 | telecom support | text |
| CH3 | diagnostic | EV-04 | 3 | 45 | HR policy assistant | text |
| CH4 | diagnostic | GV-15 | 4 | 40 | bank operations | text |
| CH5 | diagnostic | EV-16 | 5 | 30 | retail assistant | text |
| CH6 | defence | P4 | 5 | 60 | own | qa10 |

Rubrics come from final-decision §4.

**Tests:**
- **PC-1:** the mini-project ids are `['M1','M3']`; there are 6 challenges; `practiceErrors` is empty.
- **H-2 and H-3 rerun with the real `practice.json`:** the relations hold, and `practiceProjectHours` equals 9 + 18 computed from the file. The `roadmap-check` reconciliation line is expected to read `2,119 + 76 + 27 = 2,222`; it's shown in review, not asserted as a constant.
- **CR-1:** M3's `competencies` deep-equal `['EV-15','GV-14','AI-28']`; GV-08's `projects` equal its baseline P-ids (it gains no `M3`); GV-08 is in M3's `prereqs`.
- **CR-2:** for **every** mini-project, the credited ids equal the approved lists in this table, so no credit can be added by accident. Whether credit shared with an existing project is allowed in general remains undecided (**U1**). **CR-2 enforces the approved lists only; it does not establish a general rule about shared credit.**
- **PC-3:** while `kitUrl === ''`, M3's view reports `startable: false` with the reason above.

**Steps:**
- [ ] Write the tests. FAIL.
- [ ] Write the content, checked against the content rules. PASS.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 5: Saved progress, schema 3, and merge safety

**Files:**
- Modify: `src/roadmap/store.js`:
  - `SCHEMA = 3`;
  - `empty().challenges = {}` and `empty().archived.challengeConflicts = []` and `empty().archived.challengeOverflow = []`;
  - sanitising;
  - `inspectBackup` (counts, shape, notes);
  - `applyBackup`;
  - new `mergeChallengeState(a, b)`.
- Modify: `src/roadmap/sync.js`. Every sync outcome merges challenge state (see "Paths" below).
- Create: `scripts/roadmap-sync-schema.test.mjs`; `scripts/fixtures/schema2-full.json` (a real-shaped v1.3 export).

**Paths that replace or publish the whole saved state.** Taken from a repository inventory of `store.js` and `sync.js` at `66e3cce`; `src/lib/theme.js` uses its own key and is out of scope. Each path's rule is normative.

| # | Path (code) | Rule for challenge state |
|---|---|---|
| P1 | Initial load, `store.js:142` | Sanitize only; no merge needed |
| P2 | **Another tab saved**, `storage` event, `store.js:143-145` | `state = { ...incoming, ...mergeChallengeState(state, incoming) }`. If the merge differs from `incoming`, **save it back** so both tabs converge. *Not covered in revision 3* |
| P3 | Edit, `update`, `store.js:158` | The edit itself; the challenge rules are enforced in `enforceWrite` (Task 6) |
| P4 | **Undo**, `store.js:169` | Restore the snapshot for everything **except** challenges and the archives, which become `mergeChallengeState(current, snapshot)`, so attempts made after the snapshot survive. *Not covered in revision 3.* **Task 10:** the merge is `mergeForRestore`, which first lifts (adds to `undone`) every reset the current state holds and the snapshot lacks, so undoing a reset restores what it cleared |
| P5 | Export, `store.js:198` | Reads only; exports challenges and the archives as stored |
| P6 | Import, `applyBackup`, `store.js:265` | The backup wins except for challenges and archives: `mergeChallengeState(current, backup)`. **Task 10:** `mergeForRestore`, as P4: importing a backup that predates a reset lifts that reset |
| P7 | Sync **pull** and conflict **use GitHub's copy**, `sync.js:126-129` then `replaceFromSync`, `store.js:277` | `replaceFromSync` stores `{ ...remote, ...mergeChallengeState(local, remote) }`. If that differs from the remote, mark it changed, so the next sync pushes the merged state |
| P8 | Sync **push** and conflict **keep this browser's**, `sync.js:132-134`, `writeGist` | Before writing, `local = { ...local, ...mergeChallengeState(local, remoteRaw) }` whenever the remote was read, which it always is before a push. Store it locally too |
| P9 | Sync **none** | Already equal; no action |
| P10 | **Clear all progress**, `resetProgress`, `store.js:284` | **The one intended deletion.** It keeps its existing confirmation and Undo; Undo restores challenges and archives in full (the P4 rule applies). **Task 10:** it records a reset tombstone (`challengeReset.resets` gains an instant later than any earlier reset and any attempt held here); every merge (P2, P4, P6, P7, P8) unions the tombstones and drops attempts and archive entries that started at or before the latest reset not undone |

**Test PATH-1 is repository-wide.** It scans **every file under `src/`** (and `scripts/` for anything that writes progress fixtures at runtime) and fails on any occurrence that isn't registered in `scripts/progress-write-registry.json`. The registry maps each allowed `{file, pattern, line-context}` to its path number above, or marks it `non-progress`. The patterns it scans for:

| Mechanism | Pattern |
|---|---|
| Direct storage writes | `localStorage.setItem`, `localStorage.removeItem`, `localStorage.clear`, `sessionStorage.setItem`, `sessionStorage.removeItem`, `sessionStorage.clear` |
| IndexedDB and Cache Storage | Access: `indexedDB.open`, `indexedDB.deleteDatabase`, `caches.open`, `caches.delete`. **Mutations:** `.put(`, `.add(`, `.delete(` or `.clear(` on an `objectStore`/`IDBObjectStore` or a `Cache`, and `cache.addAll(`. None exist in `src/` today, so **any** occurrence fails until it is registered |
| The progress key | The literal `'roadmap-progress'` (or the `KEY` constant) anywhere outside `store.js` |
| State replacement in the store | Any assignment to `state` (`state =`) in `store.js` |
| State-replacing calls | `applyBackup(`, `replaceFromSync(`, `resetProgress(`, `undo(` |
| Sync writes | `writeGist(`, and any `fetch(` whose URL contains `api.github.com/gists` |
| New restore paths | Any new export from `store.js` whose name contains `restore`, `import`, `replace`, `reset` or `apply` |

- **Registered today** (from the 66e3cce inventory):
  - `store.js` save and P1–P10;
  - `sync.js` `writeGist` and the GitHub fetches;
  - `Toolbar.jsx` calls to `applyBackup` (import) and `resetProgress`;
  - `Drawer.jsx` `undo`.
- **Known non-progress writers, registered narrowly.** Each exemption names the file, the **exact operation** and the **exact key**. Nothing is exempted at the file level:

| File | Allowed operation | Allowed key |
|---|---|---|
| `src/lib/theme.js` | `localStorage.setItem` and `localStorage.getItem` | Only the theme key constant, which the guard resolves to its literal value |
| `src/components/RopeAgent.jsx` | `sessionStorage.setItem` and `sessionStorage.getItem` | Only `ROAM_KEY`, resolved to its literal |
| `src/roadmap/sync.js` (readiness review: missing from earlier revisions) | `localStorage.setItem`, `localStorage.removeItem` and `localStorage.getItem`, in `writeCfg` and `readCfg` | Only `CFG_KEY`, resolved to its literal `'roadmap-sync'` (the gist sync settings). Its progress writes go through `store.js` (`replaceFromSync`), never directly |

  A call in either file with any other key, any other storage operation, or the progress key fails PATH-1. If the key expression can't be resolved statically, it also fails, so the exemption can't be bypassed with a computed key.
- **To add a path**, an implementer must add a registry entry **and** a rule row in the table above. A reviewer gates both.
- **PATH-1b:** a fixture file that writes `localStorage.setItem('roadmap-progress', …)` from a new component fails PATH-1 with the file and line.
- **PATH-1c:** a fixture copy of `theme.js` with an added `localStorage.setItem('roadmap-progress', …)` **fails**, even though the theme write in the same file passes.
- **PATH-1d:** a fixture `RopeAgent.jsx` that writes `sessionStorage.setItem(someVariable, …)` with an unresolvable key fails.
- **PATH-1e:** a fixture new file calling `store.put(...)` on an IndexedDB object store fails, and one calling `cache.put(...)` fails.
- **PATH-1f (readiness review):** the real `sync.js` passes (its `roadmap-sync` writes are registered). A fixture copy of `sync.js` with an added `localStorage.setItem('roadmap-progress', …)` **fails**.

**Data shapes:**
- **Text-format attempt:**

```js
{ id, startedAt, editedAt, submittedAt: string|null, answer, scores, scoredAt?, afterReveal }
```

  `editedAt` is set on every draft change, and drives the draft merge rule.

- **`qa10` attempt (CH6):**

```js
{ id, startedAt, editedAt, submittedAt, questions, qa, review, scores, scoredAt?, afterReveal }
```

  - `questions`: 10 strings, hidden until reached;
  - `qa`: `[{ index, answer, answeredAt }]`;
  - `review`: `[{ index, note }]`.

  Details are in Task 6.
- **Conflict archive entry:**

```js
{ key, challengeId, kind: 'submission'|'review'|'draft', archivedAt, attempt }
```

  - `key = sha256(canonical({ challengeId, kind, attempt }))`. Entries deduplicate.
  - `archivedAt` is **excluded** from the key, so the same lost version archived on two devices dedupes to one entry.
- **Overflow entry:** `{ key, challengeId, archivedAt, attempt }`, keyed the same way.

**Definitions:**
- **Missing timestamps:** a missing or invalid `editedAt` or `scoredAt` sorts as **earliest** (−∞). Ties are then broken by the hash rule. `startedAt` is required; `sanitize` drops an attempt without a valid one and counts it in the import notes.
- `canonical()`: JSON with sorted keys and no whitespace.
- **Immutable part** of an attempt: `{ id, startedAt, submittedAt, answer, questions, qa }`.
- **Mutable part:** `{ scores, review, scoredAt }`.
- `imm(x) = sha256(canonical(immutable part))`; `mut(x) = sha256(canonical(mutable part))`; `all(x) = sha256(canonical(x))`.

**`mergeChallengeState(a, b) → { challenges, archived: { challengeConflicts, challengeOverflow } }`** (normative). It's a pure function of its inputs, and **deterministic, commutative and idempotent**. Attempts are fully order-independent; in one documented edge case (a losing version identical in content to the final winner) the archive can hold one redundant entry depending on merge order, with no data lost:

1. **Archives:** both archives are unioned by `key`. A merge never removes an entry.
2. **Attempts are unioned by `id`.** When both sides hold an attempt with the same `id`, the outcome follows the first matching row, with each tie broken by the smaller hash, so the result doesn't depend on argument order:

| Case | Winner | The other version |
|---|---|---|
| Identical (`all` equal) | Either (identical) | — |
| Both **drafts** (concurrent edits) | The later `editedAt`; if tied, the smaller `all` | **Archived as `draft`** if `all` differs |
| Draft against submitted | The submitted one | **Archived as `draft`** if the draft's answer content differs from the submitted immutable part (for example, edits after another device submitted) |
| Both submitted, `imm` differs | The earlier `submittedAt`; if tied, the smaller `imm` | **Archived as `submission`** (recoverable) |
| Both submitted, `imm` equal, `mut` differs | The later `scoredAt`; if tied, the smaller `mut` | **Archived as `review`**: the whole mutable part, scores **and** review notes |

3. **The limit:** after the union, a challenge with more than 10 attempts keeps the 10 latest by `(startedAt, then id)`. The rest go to `challengeOverflow`; they are never deleted.
4. **Three or more devices:** because the winner is chosen by a total order and every loser is archived by a content key, merging in any order gives the same attempts and the same archive set (tested with all orderings of three versions).

**Import (`applyBackup`), normative:** the backup wins for everything **except** challenges and the archives, which become `mergeChallengeState(current, backup)`. The import summary lists what was kept and what was archived. Undo remains available.

**Durability and storage failure (U7), normative:**

- **The durability state** is held in memory and shown in the UI:

```js
durability = {
  local:  'saved' | 'failed',
  remote: 'synced' | 'pending' | 'failed' | 'off',
  lastDurableAt,           // the latest of a local save, a remote sync, or a confirmed export
  unsaved: boolean         // true when the in-memory state changed after lastDurableAt
}
```

- **A change counts as saved only** when one of these succeeds after it: `save()` returns `true`, a sync PATCH returns 2xx with the new `updated`, or an export completes. Keeping the session working **never** counts as saved.
- **Banner text, chosen by state:**

| State | Banner |
|---|---|
| `local: 'failed'` and remote not `synced` since the change | **"Your latest changes are not saved anywhere yet. Export a backup now."** |
| `local: 'failed'` and `remote: 'synced'` | **"Saved to GitHub, but not in this browser (storage is full)."** |

- **Leaving the page:** while `unsaved` is true and `local === 'failed'`, a `beforeunload` handler asks the browser to confirm leaving.
- **Confirmation:** a toast confirms when a backup export completes ("Backup exported") or when a sync succeeds after a failure ("Saved to GitHub"). Each success clears `unsaved` if nothing changed since.
- **Retry:** the banner has **"Try saving again"**. Saving is also retried automatically on every later change. When it succeeds, `local` returns to `'saved'`.
- **Size:** the backup menu shows the approximate stored size, with a warning at 4 MB. **Nothing is ever pruned automatically.**

**Tests:**

| Id | Assertion |
|---|---|
| S3-1 | A schema-2 import yields `schema === 3`, `challenges === {}` and empty archives |
| S3-1b | A schema-2 import on a device with 3 attempts keeps all 3; the summary says "kept your 3 challenge attempts" |
| S3-2 | A schema-2 fixture after migration: every `projects.P*`, `comps`, `sessions`, `ladder` and `prefs` entry deep-equals its sanitized schema-2 value |
| S3-3 | A schema-3 export, import and export again is byte-identical in `challenges` and both archives |
| SY-4 | Two current devices: A records and syncs, B pulls (mock fetch), and B's challenges and archives equal A's |
| SY-5 | An old app (via `__setSchemaForTest(2)`) meets a schema-3 remote: `inspectSynced` throws; `syncNow` ends with status `error`, **no PATCH**, `cfg.synced` unchanged |
| SY-6 | An old device with local changes meets a remote that moved to schema 3: `'conflict'`, the throw, no PATCH, local data intact. The push case (remote unchanged since this device's last sync) is asserted to occur only when the remote holds this device's own last schema-2 write |
| MG-3 | Two submitted versions of the same id with different `answer`: one is kept under the id, the other is in `challengeConflicts` with `kind: 'submission'`, and the restore function recovers it as a new attempt |
| MG-4 | The same submitted attempt with different `scores` on A (`scoredAt` 10:00) and B (10:05): B's mutable part is kept. A's **whole mutable part** (`scores`, `review` notes and `scoredAt`) is in `challengeConflicts` with **`kind: 'review'`**, and the LC-16 restore recovers all three fields exactly. **The value `'scores'` is never written; a static test asserts the archive kinds are exactly `submission`, `draft` and `review`** |
| MG-5 | Draft versus submitted: the submitted version is kept, nothing is archived |
| MG-6 | Overflow survives a second sync: after a 7 + 6 merge (3 overflow), a further merge with a third device keeps the same 3 overflow entries, with no duplicates |
| MG-7 | Archives survive export, import and sync: a state with 2 conflicts and 3 overflow entries, exported, imported on a fresh device and synced, has the same 5 entries |
| MG-8 | Idempotency: `merge(merge(a, b), b)` equals `merge(a, b)`; `merge(a, b)` equals `merge(b, a)` |
| MG-9 | `applyBackup` with a schema-3 backup that lacks one of this device's submitted attempts keeps that attempt |
| MG-10 | **Equal `submittedAt`, different answers:** `merge(a, b)` deep-equals `merge(b, a)`; the winner has the smaller `imm`; the other is archived as `submission` |
| MG-11 | **Concurrent drafts** on two devices (different `editedAt`, and separately equal `editedAt`): the deterministic winner, the loser archived as `draft`; the order doesn't matter |
| MG-12 | **Different review notes, same scores:** the later `scoredAt` wins; the other's notes are archived as `review` |
| MG-13 | **Three devices**, all six merge orderings of versions A, B, C (different submissions): identical attempts and identical archive key sets |
| MG-14 | **Draft edited after another device submitted:** the submitted version wins; the draft's text is archived as `draft` |
| PATH-2 | **Another tab** (P2): tab B saves a state without tab A's new attempt; tab A's `storage` handler keeps the attempt and saves the merged state; the stored value then contains it |
| PATH-3 | **Undo** (P4): record an attempt, then undo an earlier undoable action; the attempt survives |
| PATH-4 | **Pull** (P7): a local, synced attempt absent from the remote stays after the pull, and the state is marked for the next push |
| PATH-5 | **Push** (P8): the pushed payload contains both the local and the remote attempts |
| PATH-6 | **Clear all progress** (P10), then Undo: challenges and archives are fully restored |
| Q-1 | **Quota:** a mocked `localStorage.setItem` that throws `QuotaExceededError` keeps the in-memory state unchanged, sets `local: 'failed'` and `unsaved: true`, shows "not saved anywhere yet", and still lets `syncNow` push |
| Q-2 | **Local and remote both fail** (quota error, plus a mock fetch returning 503): `unsaved` stays true; the banner says "not saved anywhere yet"; a `beforeunload` listener is registered and returns a confirmation |
| Q-3 | **Retry:** free the mocked quota, press "Try saving again": `local: 'saved'`, `unsaved: false`, the banner clears, the listener is removed |
| Q-4 | **Remote rescues:** local fails, sync succeeds: the banner says "Saved to GitHub, but not in this browser"; `unsaved: false` |
| Q-5 | **Export rescues:** local fails, the export completes: the "Backup exported" toast appears and `unsaved` is false until the next change |

**Steps:**
- [ ] Write the tests. FAIL.
- [ ] Implement. PASS.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 6: Challenge lifecycle and logic

**Files:**
- Modify: `src/roadmap/logic.js`: `challengeById`, `challengesAfter`, `nextProject` (majors only), `projectViews.kind`, the lifecycle functions, and the challenge rules in `enforceWrite`.

**Lifecycle (normative, both formats):**

| Situation | Rule |
|---|---|
| Closed browser or reload | The draft is saved on every change through `update`, and resumes on reopening. Elapsed time is wall-clock from `startedAt` |
| One draft | At most one draft per challenge; "Start" resumes an existing draft |
| Overtime | Submission is always allowed. `overtime` is computed (`submittedAt − startedAt > minutes`), never stored |
| Incomplete | Allowed. An empty `text` answer, or fewer than 10 answered `qa10` questions, needs confirmation. What was submitted is recorded exactly |
| After submission | The immutable part (`answer` / `questions` / `qa` / `startedAt` / `submittedAt`) is refused by `enforceWrite`. `scores` and `review` stay editable, and each edit sets `scoredAt` |
| Retry | A new attempt with `afterReveal: true` if any earlier attempt was submitted |
| Limit | **10 attempts per challenge**, drafts included. At 10, `startAttempt` refuses for **that challenge only**. Overflow from merges goes to the archive, not deleted |
| Reference | `canRevealReference(progress, id)` is true only if an attempt of **that** challenge has `submittedAt` |

**The `qa10` format (CH6), normative:**
- **Before starting:** the learner loads a **questions file** (JSON `{ "questions": [10 strings] }`) prepared by a study partner or a separate session the learner doesn't read. It is stored in the draft's `questions` and **never rendered before it is reached**. There is no paste box, so the learner never sees the questions while entering them. The honour-system label applies.
- **Answering:** one question is shown at a time.
  - The learner types an answer and presses "Next".
  - This records `{ index, answer, answeredAt }` and **locks that answer** (a live defence has no going back).
  - The next question is revealed.
  - The 20-minute answer clock runs from `startedAt`.
- **Submitting:** after question 10 (or earlier, with confirmation, if time is short), the attempt is submitted, and the whole of `qa` and `questions` becomes immutable.
- **Self-review:** after submission, the reference guidance is revealed per question. The learner writes a `review` note per question and scores the rubric. Both stay editable, with `scoredAt` updated.

**Interfaces:**
- `challengeState(progress, id) → 'new' | 'draft' | 'submitted'`
- `startAttempt(progress, ch, now) → { attemptId } | { refused: 'limit' | 'questions-missing' }`. `'questions-missing'` applies to `qa10` until a valid questions file is loaded.
- `answerNext(progress, ch, attemptId, text, now)`
- `submitAttempt(progress, ch, attemptId, now)`
- `restoreConflict(progress, key) → { attemptId } | { refused: 'limit' }`
- `canRevealReference(progress, id)`
- `nextChallenge(idx, progress)`

**Tests:**
- **CH-1:** `nextProject` never returns M1 or M3.
- **CH-2:** `projectViews` carries `kind`.
- **LC-3:** a draft gives `'draft'`, and the reference is hidden.
- **LC-4:** start, re-sanitize, start resumes the same id.
- **LC-5:** overtime submission is accepted, and `overtime` is true.
- **LC-6:** an empty or incomplete submission is accepted (the confirmation is UI-only).
- **LC-7:** `enforceWrite` refuses a change to `answer` or `qa[2].answer` after submission, and allows `scores` and `review`.
- **LC-8:** a retry has `afterReveal: true`.
- **LC-9:** 10 attempts on CH1 make `startAttempt(CH1)` refuse with `'limit'`, while `startAttempt(CH2)` succeeds.
- **LC-10:** challenge states never change any `isLocked` or `satisfied` result.
- **LC-11:** in `qa10`, `answerNext` locks answer `i` (a change is refused), and question `i+1` isn't returned by the "current question" accessor until `i` is answered.
- **LC-12:** `startAttempt(CH6)` without a valid questions file gives `'questions-missing'`; a file with 9 questions or a non-string entry is rejected.
- **LC-13:** `restoreConflict` restores each of the four kinds as in Task 11's table and **always keeps the archive entry**.
- **LC-14:** restoring the same `submission` entry twice, and on two devices followed by a sync, gives **one** attempt `r-<key12>`.
- **LC-15:** an overflow restore at 10 attempts is refused; at 9 it re-inserts with the original id; a second call is a no-op.
- **LC-16:** a `review` restore archives the current scores first; restoring the newly archived entry swaps back, with no values lost across the round trip.
- **LC-17:** attempts with a missing `editedAt` or `scoredAt` merge deterministically (missing sorts earliest, then the hash breaks ties), commutatively, in both orders.

**Steps:**
- [ ] Write the tests. FAIL.
- [ ] Implement. PASS.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 7: The write rules cover mini-projects

**Tests (`scripts/roadmap-edits.test.mjs`):**
- **E-1:** with EV-07 not done, ticking an M1 deliverable is refused.
- **E-2:** M1 delivered, then EV-07 unticked, makes M1 `held`.
- **E-3:** P5's state is identical whatever M1 and M3 are.
- **E-4:** while `kitUrl` is empty, an M3 deliverable tick is refused with the "kit not ready" reason.

**Steps:**
- [ ] Run. E-1 to E-3 are expected to pass unchanged; E-4 needs the Task 4 rule in `enforceWrite`.
- [ ] Guard: PASS.
- [ ] Reviewer gate.

### Task 8: Map and Overview

- The map and the "Next project" tile show majors only (D4, D6).
- The Overview's "Practice challenge" card uses `nextChallenge`. It shows the title, type, minutes, "best after" and the **challenge label verbatim**, and never any reference content.
- **Browser checks** on a seeded test tab (back up `roadmap-progress`, `roadmap-sync` and `theme` first; restore after): 1440 and 375 px, light and dark.

### Task 9: Transit line and board (**hard stop**)

- **Move the layout:** `layout()` moves unchanged from `ProjectsLine.jsx:34-59` to `src/roadmap/projectsLayout.js`. It returns `{ stops, at, halts, branches, width, height }`.
- **Halts:** mini-projects get halts on the main line between the phase stop and the phase's major station:
  - a 26 px rounded square labelled **M1** "Refund app" and **M3** "Ops lifecycle";
  - the same state colours, preview and click as stations;
  - a key entry.
- **M3's halt** shows "Not ready" while `kitUrl` is empty.
- **The board** gets a "Mini-project" chip.

**Tests:**
- **L-1:** `at.M1` is undefined, `halts.M1.y === Y`, and `at.P1` equals the layout without M1.
- **L-2:** `at` and `branches` for P1–P5 equal today's output.

**Step:** screenshot, then **STOP until he approves**.

### Task 10: Mini-project detail

- **Activation:** Task 10 delivers the gate and the mini-project screens but **does not set `"live": true`**. The switch goes on only once the challenge screens (Task 11) and their materials (Task 12) exist too, in the release step (Task 14). The tombstone design is recorded in `docs/decisions.md`.
- **Hard activation requirement:** switching practice off must not silently destroy progress. Today `sanitize` drops project entries that are not in the learner curriculum, so a stored M3 (including its `evidenceRun`) would be lost on the next save if `"live"` went back to false. Before `"live": true`, `sanitize` must keep unknown-but-well-formed project entries aside (as it does for archived competencies) and restore them when the project returns, with a test.
- **Activation gate (normative, delivered in Task 10):** a reset tombstone must exist before `"live": true`, because today "Clear all progress" followed by a sync brings the cleared challenge attempts back from GitHub's copy. `scripts/roadmap-reset-tombstone.test.mjs` must cover (1) a reset followed by a sync push and (2) a reset followed by a sync pull: cleared attempts must not come back, and an attempt made on another device after the reset must survive. Test RS-6 fails while `practice.json` is live and that file is missing.

- **The pill and links:** a "Mini-project" pill. M3 shows its evidence label verbatim and, while `kitUrl` is empty, the "not ready" state from Task 4.
- **The simulator report:** once the kit is ready, the learner can paste the report's **header block** (Plan B, Task 8):

```text
opskit-report/1
run: <runId>
kit: <kitVersion>
variant: <variant>
report_sha256: <64 hex>
```

  - The site checks the **shape only**:
    - the format line;
    - `runId` against `/^[a-z0-9-]{8,40}$/`;
    - `kitVersion` is semver;
    - `variant ∈ {Externally sealed, Unproctored, honour system}`;
    - the hash is 64 hex characters.
  - It shows exactly: **"Pasted simulator report states: {variant} (run {runId}, kit {kitVersion}). This site does not verify the report or its signatures."**
  - Stored as `progress.projects.M3.evidenceRun = { runId, kitVersion, variant, reportHash }`.
- **Test S3-5:** a malformed header (bad variant, bad hash, missing line) is rejected and nothing is stored; a valid one is stored. No code path or copy uses the words "verified" or "authentic" for it, checked by a static string test.
- **End:** guard: PASS.

### Task 11: Challenge detail (drawer)

- **Routing and surfaces:** URL param `h`, drawer kind `'h'`, search, and "Practise" chips on competency pages.
- **Shown on every challenge:** the challenge label verbatim.
- **Formats:**
  - `text`: an answer editor.
  - `qa10`: the Task 6 flow. Load the questions file, answer one question at a time, submit, then per-question review.
- **Reference:** loaded only through `ChallengeReference.jsx` (`import.meta.glob(..., { eager: false })`), and only when `canRevealReference` is true.
- **Earlier attempts:** listed with their dates and totals; `afterReveal` attempts are marked "after seeing the reference".
- **Conflict archive:** a section "Kept from a sync or import conflict" lists this challenge's `challengeConflicts` entries. Restoring **never removes the archive entry**, and each kind restores differently:

| Kind | Action | What happens | Idempotency |
|---|---|---|---|
| `submission` | "Restore as a separate attempt" | Creates a submitted attempt with id **`r-<first 12 chars of key>`**, subject to the limit. The archived content is copied unchanged | The id is derived from the entry, so restoring twice, or on two devices, gives the same attempt, and merges dedupe it |
| `draft` | "Continue this draft" | Allowed only if the challenge has no open draft. Creates a draft with id `r-<key12>` and `editedAt` = now | Same derived id; a second restore is a no-op |
| `review` | "Use these scores and notes" | First archives the current mutable part as `review` (a new key), then sets the archived scores and notes and `scoredAt` = now | Restoring the same entry again finds the values already in place and is a no-op |
| overflow | "Bring back" | Re-inserts the attempt **with its original id**, only if the challenge has fewer than 10 attempts; otherwise it refuses with the limit message | If that id is already present, it's a no-op |

  **In every case the archive entry is kept.** A restore never edits or deletes archive data, and a restored attempt obeys the normal lifecycle rules (Task 6).
- **Limit message:** "You've made 10 attempts at this challenge. Earlier ones are kept; no new attempt can start." Per challenge.

**Visibility tests:**
- **CH-V1:** `canRevealReference` is false with only drafts.
- **CH-V2:** the search index, moved **from the `results` memo in `SearchPalette.jsx` (lines 20–38 at `66e3cce`)** to `src/roadmap/searchIndex.js`, contains no `findings` string from any reference file.
- **CH-V3:** an exported backup contains no `findings` string.
- **CH-V4:** a post-build check, `scripts/check-reference-chunks.mjs` (in `npm run build`), finds no `REF-MARKER-<id>` in any chunk except the lazy reference chunks.
- **CH-V5:** a browser check: the Overview card and the "Practise" chips contain no marker.

**Honest limit,** in the label and in `docs/decisions.md`: the files are public. These checks prevent accidental exposure through the app; they are not access control.

**As built (Task 11):**
- **Route and surfaces:** `?h=<id>` opens drawer kind `'h'`; the Overview card has an "Open the challenge" button; search lists challenges (group "Practice challenges"; the searched text is id, title, domain and type only); a competency's Connections tab lists a "Practise" chip for each challenge whose `bestAfter` holds it (challenges have no other "related competencies" field). All read `idx.challenges`, which is empty while `"live": false`, so each surface is simply absent.
- **Scoring:** the rubric (keys, labels, weights) always comes from the challenge in `practice.json`, so scoring never waits for a reference file. Each criterion takes a whole number from 0 to its weight; the total is out of the weights' sum. The reference's own `rubric` entries are optional guidance shown after submission.
- **qa10:** the clock runs for the challenge's `minutes`. The answer being typed is not stored until Next (the attempt has no field for it); earlier locked answers and later questions are never shown while the attempt is open.
- **Restore** is `restoreConflict` plus `restoreOption` (logic.js), which tells the screen the button's label, whether it is already restored, and why it is blocked. A restore is not undoable through Undo: Undo merges attempts back in by design (P4), so the toast does not offer it.

### Task 12: Challenge materials (public honour-system material)

- **Who writes them:**
  - **CH1–CH5:** a separate agent session the learner doesn't read writes the materials and references.
  - **CH6:** reference guidance only (no questions).
- **No backend.**
- **Reference file contract (fixed in Task 11; `src/roadmap/ChallengeReference.jsx` loads it):**
  - **Path:** `src/content/roadmap/challenges/<reference>`, where `<reference>` is the challenge's `reference` field in `practice.json` (for example `ch1.reference.json` for CH1). One file per challenge, lower-case file names. The folder holds nothing else the app loads.
  - **Shape:**

```json
{ "id": "CH1", "marker": "REF-MARKER-CH1", "findings": ["…", "…"], "rubric": [{ "key": "findings", "guidance": "…" }] }
```

  - `id` equals the challenge id; `marker` is exactly `REF-MARKER-<id>` (PV-11); `findings` is a non-empty list of strings (PV-8). For CH6 (`qa10`) `findings[i]` is the guidance for question `i + 1`.
  - `rubric` is optional: guidance per criterion, by `key` from the challenge's own rubric in `practice.json`. The scoring keys and weights are not repeated here.
  - A file that does not match (wrong `id`, no findings) is treated as missing: the drawer says "The reference for this challenge isn't available yet."
  - Nothing outside `ChallengeReference.jsx` may import these files (PV-10), and the build (`scripts/check-reference-chunks.mjs`) fails if a `REF-MARKER-` string appears anywhere in `dist/` outside a lazy `*.reference-<hash>.js` chunk.
- **Materials contract (fixed in Task 12; `src/roadmap/ChallengeMaterials.jsx` loads it):**
  - **Path:** `src/content/roadmap/challenges/<materials>`, where `<materials>` is the challenge's `materials` field (for example `ch1.materials.json`). Materials are what the learner works from. They are **not secret**: plain lazy chunks, loaded by their own `import.meta.glob`, which never touches a reference file.
  - **Shape:**

```json
{ "id": "CH1", "intro": "…", "documents": [{ "title": "…", "text": "…" }],
  "items": [{ "n": 1, "label": "…", "parts": [{ "title": "…", "text": "…" }] }], "notes": ["…"] }
```

  - `id` equals the challenge id; `intro` is text; `items` is non-empty and numbered 1..n, each with a `label` and one or more titled text `parts`; `documents` (reference documents shown collapsed above the items) and `notes` are optional. Text keeps its line breaks. The drawer renders every challenge from this one shape. A file that does not match is treated as missing ("The materials for this challenge aren't available yet.").
  - **Counts fixed by the briefs:** CH1 has 10 items, CH3 has 25, CH4 has 8; the others have at least one.
  - **CH6** has a materials file of four numbered preparation steps and **no questions** (the questions come from the learner's own file). `practice.json` requires a `materials` field, so CH6 keeps a minimal instructions-only file.
  - **Where they show:** under the brief, once an attempt is open (the clock is running, so reading is part of the time) or after any submission (to review against). Before that the section says they appear when the attempt starts. CH6's steps show at once, because they hold nothing to read into.
  - **Safety:** no materials file holds a `REF-MARKER-` string or a reference finding (test M12-2, and the CH-V4 build check). The CH6 reference lists one entry per question by position, written for the topic order the materials ask the question writer to follow.
- **Validation tests (`scripts/roadmap-challenge-content.test.mjs`, in `npm test`):**
  - **PV-7:** each materials and reference file exists and parses, and the folder holds nothing else.
  - **PV-8:** `findings` is a non-empty list of non-empty strings (CH6: exactly ten); optional rubric keys belong to the challenge's own rubric.
  - **PV-11:** each reference has `id` equal to the challenge and exactly one `REF-MARKER-<id>`.
  - **M12-1:** the materials shape and the item counts above. **M12-2:** no reference string or marker inside any materials file. **M12-3:** the practice copy's banned-words rule (and no dashes) over every new file. **M12-4:** no real-looking email, phone number or link. **M12-5:** the materials loader uses its own glob and never a reference.
- **As built (Task 12):** written by a separate agent session the learner does not read; the learner has not read any reference. All data is fictional (example names, invented organisations, no real contact detail).

### Task 13: Version and docs

- **Version:** `overrides.json` → `meta.set.version` `"1.4.0"`.
- **`docs/decisions.md`:**
  - the ids M1 and M3, with M2 reserved;
  - credit (D8, and U1 if decided);
  - the three hour measures;
  - schema 3 and the merge rules;
  - the honour-system limits;
  - the site-versus-kit trust boundary ("the site displays what a pasted report states; it verifies nothing").
- **Also:** the site guide and the memory line.
- **Test PC-2:** the version is `1.4.0`.

### Task 14: Release verification

- **Hard activation requirement:** switching practice off must not silently destroy progress. Today `sanitize` drops project entries that are not in the learner curriculum, so a stored M3 (including its `evidenceRun`) would be lost on the next save if `"live"` went back to false. Before `"live": true`, `sanitize` must keep unknown-but-well-formed project entries aside (as it does for archived competencies) and restore them when the project returns, with a test.
- **Build:** `npm run build` passes everything, including the guard and the CH-V4 check. The roadmap check shows 89 competencies and 7 projects, and warns only about `rawMetaHours`.
- **Browser sweep** at both widths, both themes.
- **Migration rehearsal** on a copy of his schema-2 export (never the live tab): a JSON diff shows every P1–P5 entry unchanged; export again and diff.
- **Sync rehearsal** in two tabs with separate storage, using the mock fetch: SY-4, MG-3, MG-4, MG-6 and MG-7 end to end.
- **Hand-off:** publish only on "Push to main".

**As built (Task 14, code and tests; the browser sweep and the release are still to do):**
- **Switch-off preservation:** `sanitize` keeps a well-formed project entry whose id is not in the curriculum and looks like a project id (a letter and 1 to 3 digits: a shape heuristic, not proof the project exists; an unknown id like `P9` or `X999` is kept aside even if it was a typo, which is preferred to deleting work) in `archived.projects[id]`, `evidenceRun` included, and sessions logged against such a project in `archived.sessions`. Both keys exist only while something is set aside; they are reserved, so they never become archived competencies. They are restored automatically when the project is listed again (a live entry wins; restored sessions come back after the existing ones). The import summary says how many projects and sessions were kept aside; only non-project-shaped ids are still "ignored". Challenge attempts were already kept for unknown challenge ids and RL-1a asserts it. No new write path, so the PATH-1 registry is unchanged. Test RL-1a to RL-1e: `scripts/roadmap-switch-off.test.mjs` (on, off through the store and a save, on again deep-equal; export, import and a two-browser sync round trip while off).
- **Rehearsals as tests** (`scripts/roadmap-release-rehearsal.test.mjs`, live curriculum): RL-2 (the schema-2 fixture through load, the real `exportProgress`, import into a fresh browser and export again; P1 to P5 byte-identical to the baseline; identical apart from `exported`, `updated` and `meta.lastExported`) and RL-3 (SY-4, MG-3, MG-4, MG-6, MG-7 through `connect` and `syncNow`; each simulated browser has its own storage and its own sync module instance, the store is reloaded from that storage on each switch, and one mock gist is shared).
- **Activation:** `practice.json` `"live": true`. RS-0 now asserts it plus the gates (the tombstone, switch-off, rehearsal and content test files exist and are in the `test` script; RL-1 and the PV tests are present). RS-1 and RS-2 keep testing the `live:false` learner view from in-memory fixtures. `roadmap-check` and the build pass; the learner total is 2,222 h.
- **Found and fixed (MG-17):** pushing a newly scored attempt over GitHub's earlier unscored copy used to archive that unscored copy as an empty `review` entry. A losing version with an empty mutable part (no scores, no non-blank notes, no `scoredAt`) is no longer archived; a non-empty loser still is (see the decisions log).

---

## Self-review

- **A1:** CR-1 and CR-2, and D8; M3 credit is EV-15, GV-14, AI-28.
- **A2:** the three hour measures are named; H-1, H-2 and H-3 assert each at its layer; no raw-versus-merged comparison.
- **A3:** MG-3 and MG-4, the archive and restore (LC-13); nothing is discarded on an earlier `submittedAt`.
- **A4 (CH6):** the `qa10` model, file-loaded unseen questions, one at a time, locked answers, separate review (LC-11, LC-12).
- **A5:** the verbatim "Pasted simulator report states…" wording, shape-only validation, and a static check against "verified" (S3-5).
- **A6:** MG-6, MG-7, MG-8 and MG-9, and LC-9 (the limit per challenge).
- **M3 not presented as executable before the kit is ready:** PC-3 and E-4, and the "Not ready" halt.
