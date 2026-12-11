# Plans A and B, revision 2: correction log and readiness

*11 Dec 2026. Plans only: no implementation, no repository change (`git status` clean), no commit, push or deploy.*

**Files:**
- `plan-A-site-practice-tiers.md` (revision 2)
- `plan-B-m3-simulator-kit.md` (revision 2)

## Correction log

| # | Review item | What changed | Where |
|---|---|---|---|
| 1 | Project identity | **M1 and M3 kept; M2 reserved and never used.** D1 reversed. Every reference to the operations mini-project updated: ids, the evidence label, the hours (M3 = 18 h), the tests (PR-6 and PV-1 reject `M2`), the kit naming and the docs. Edit tests renamed E-1 to E-3 so no test name resembles M2 | Plan A: Global Constraints, D1, Tasks 2–4, 7, 9, 10, 13. Plan B: throughout |
| 2 | Challenge references | Classified as **public honour-system material**, with a label shown wherever a challenge appears. "Hidden until submission" is described as preventing *accidental* exposure, not as access control. **No backend.** The CH-V checks cover the app's own routes, and their limit is stated | Plan A: Global Constraints, Tasks 3 (PV-9, PV-10), 11 (CH-V1 to CH-V5), 12 |
| 3 | Progress safety | **Seven scenarios tested.** S3-1/S3-1b (schema-2 import, including a device that already has attempts), S3-2 (P1–P5 preserved exactly), S3-3 (schema-3 round trip), SY-4 (two current devices), SY-5 (old app meets schema 3: no write), SY-6 (old device with stale data: no write; the push case shown to be safe by construction), SY-7 (conflicting attempts: nothing lost), SY-8 (over the limit: archived, not deleted). **Two real loss paths closed:** a schema-2 import now keeps current attempts, and conflict resolution merges attempts | Plan A, Task 5 |
| 4 | Challenge lifecycle | A normative rule for each question: close and resume, a single draft, overtime submission, empty submission (with confirmation), immutable submitted fields with editable self-scores, retry marked `afterReveal`, a ten-attempt limit that includes drafts and **refuses** instead of deleting. Tests CH-3 to CH-9. Reference visibility tested through the drawer, search, export, the bundle and the Overview card | Plan A, Tasks 6 and 11 |
| 5 | Fault execution | **The `exec` loading is removed entirely.** Faults are **declarative JSON specifications** over an allow-list of typed operations and remediation predicates, validated by a strict schema (size, depth, patterns, no extra properties). No path turns data into code; a static guard (F-7) fails the build if `exec`, `eval`, `pickle`, `importlib`, `__import__` or `marshal` appears. **A process sandbox is unnecessary** because no third-party code runs. It would be required (a separate process or container, no network, read-only filesystem, JSON-RPC with the same allow-list) only if a future fault needed code, and that is out of scope | Plan B: Architecture, Global Constraints, Task 3 |
| 6 | External sealing | **A real partner protocol:** Ed25519 partner key; signed commitment, day keys, partner record and reveal; day keys released only after the learner's signed head for the previous day; `verify-ledger`. **The variant is computed** by `score` from checks it actually performs, never chosen. Self-sealed runs always report honour system. The site shows the variant "as reported by the simulator kit" and does not claim to verify it | Plan B, Task 5 (P-1 to P-6) and Task 7 (K-5, K-6). Plan A, Task 10 |
| 7 | Commitment integrity | **A canonical manifest** (`opskit-manifest/1`) binding the run id, kit and catalogue versions, the learner request hash, the adapter version, the seed inputs (partner seed hash plus learner nonce), the schedule, each fault specification's hash, the traffic configuration, the crypto suite and **every day ciphertext's hash**. `H = SHA-256(salt ‖ canonical(manifest))`. What it proves and doesn't prove is written into the plan and the README. Equal-size padded day slices. A seed jointly derived from the partner seed and the learner nonce | Plan B, Tasks 2 and 4 (S-1 to S-6, T-5) |
| 8 | Regression protection | **New Task 0, the P1–P5 guard,** with a baseline snapshot taken before any change (G-1 to G-4). **Mandatory pass at the end of Tasks 1–7 and 10.** A reviewer gate after every foundational task. Task 9 is a hard stop for visual approval. Implementers may not expand scope | Plan A: header, Task 0, every task's end |

## Revised decisions D1–D7

| # | Decision |
|---|---|
| D1 | **Ids M1 and M3. M2 stays rejected and is never reused.** |
| D2 | Mini-project hours count in the totals: M1 = 9 h, M3 = 18 h. The merged total becomes 2,222 h (2,195 + 27). |
| D3 | Challenge time is excluded from the totals and shown separately. |
| D4 | "Next project" is major projects only. |
| D5 | Challenges appear on the Overview card, competency pages and search, plus a drawer detail. No new tab; not in the Projects tab. |
| D6 | The main map is unchanged. |
| D7 | The headline is derived from the merged content; raw `meta.hours` is fixed separately at the generator source. |

## Acceptance criteria for execution sign-off

**Plan A:**
- every test named in Tasks 0–14 passes;
- the P1–P5 guard passes after each foundational task;
- `npm run build` passes, including the reference-chunk check;
- the migration and sync rehearsals on a copy of his real export show zero diff in P1–P5 entries;
- the Task 9 visual is approved by him.

**Plan B:**
- every test passes;
- the F-7 static guard passes;
- the two dry runs (partner and self-seal) report the correct variants with verified reveals;
- connected to his real P2 only after both dry runs pass.

## Unresolved decisions (genuinely yours)

1. **The kit's repository:** public or private (K1). Default: public; the faults are sealed per run.
2. **When to build the kit:** after Plan A (K2, the default) or in parallel.
3. **Custody for your own M3 run:** a study partner (which enables "Externally sealed") or self-seal (honour system) (K3).
4. **Partner day-key cadence:** daily release after each head (the protocol's default), or a batch release. A batch release would mean the "previous head first" rule can't be met, so the run would report honour system. **The plan supports only the daily cadence for the sealed variant.**
5. **Commit authorisation** during execution, task by task or at the end.

**Not a decision; for awareness:** P1–P5 conflict behaviour is unchanged (choose a copy, Undo available locally). Only challenge attempts are merged. Extending the merge to project progress was not requested and would be a separate change.

## Readiness recommendation

**Both plans are ready for your approval review.** By the review's own standard:

- **No unresolved architectural contradictions:**
  - ids M1 and M3;
  - M3 depends on EV-13, not P4;
  - challenges are separate and non-blocking;
  - the variant is computed, not claimed.
- **No hidden data-loss paths found:**
  - the deployed app's schema check blocks old-device writes (confirmed in `store.js:215` and the `sync.js` pull and conflict paths at `66e3cce`);
  - the two remaining loss paths (a schema-2 import, a conflict resolution) are closed by merging;
  - the attempt limit refuses rather than deletes.
- **No security claims stronger than the implementation:**
  - challenges are labelled honour system;
  - M3's variant comes only from verified signatures and head exchange, with its limits printed;
  - no code from a partner ever executes.

**Implementation stays unauthorised until you approve.** The recommended execution is subagent-driven, with the gates above.
