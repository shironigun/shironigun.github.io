# Plans A and B, revision 4: correction matrix, decisions, assumptions and readiness

*11 Dec 2026.*

*This revision is targeted: the revision 3 architecture and approved decisions are unchanged. No code, no repository change (`git status` clean), no commit, push or deploy. **No test named here has been run.** "Resolved" below means "specified consistently in the plan", nothing more.*

## Correction matrix

### Plan A

| Finding | Amendment | Section | Tests |
|---|---|---|---|
| **A1 / R4-A1** the 76 h | **There is no data discrepancy.** The 76 h are LD-01 (24), LD-02 (28) and LD-03 (24), merged in from `ladder.json`. Revision 3's table omitted that term. Now: one canonical calculation, `mergedAppHours = rawContentHours (2,119) + ladderCompetencyHours (76) + practiceProjectHours (0, then 27)`, with each phase total equal to its competency hours plus its project hours | "Hour accounting" | **H-1** to **H-4**, all relational with no hard-coded totals. `roadmap-check` prints the reconciliation line |
| **A2 / R4-A2** every sync path | **A repository inventory** of every place the whole state is replaced or published (P1–P10). It found **two loss paths revision 3 missed: another tab saving (`storage` event) and Undo.** Each path now has a normative rule | Task 5, "Paths" | **PATH-1** (a static guard against new unlisted paths), **PATH-2** to **PATH-6**, SY-4 to SY-6 |
| **R4-A3** merge determinism | A total order with hash tie-breaks; immutable and mutable parts defined. Concurrent drafts (by `editedAt`), a draft against a submission, equal `submittedAt`, and **review-note conflicts** (the whole mutable part archived as `review`). Proven independent of order across three devices | Task 5, merge rules 1–4 | **MG-10** to **MG-14**, MG-3 to MG-9 |
| **R4-A4** guard | **The whole** P1–P5 objects, with only `kind: 'major'` allowed. All 89 competencies' relationship arrays, with only the listed appends allowed. Progress structures, with only the schema-3 keys allowed. The baseline is generated **from the git objects of `66e3cce`**, not the working tree | Task 0, with the allowed-differences table | **G-1** to **G-4** |
| **R4-A5** D6 | The Map tab is unchanged. In the transit line, every P1–P5 station, position, branch and dependency is unchanged, and the halts move nothing. The Task 9 hard stop is kept | Decisions D6 | **L-2** |
| **R4-A6** validation contract | Required fields and types for mini-projects and challenges, no extra fields, unique ids across every namespace, reference resolution, phase and hour ranges, rubric structure, closure, evidence labels, an append-only competency mutation, and the material files | Task 3, content contract table | **PV-13** to **PV-17**, PV-1 to PV-12 |
| **R4-A7** call-site inventory | Done, read-only: `store.js` state assignments at lines 142, 145, 158, 169, 198, 265, 277 and 284; `sync.js` at lines 126–134 and `writeGist`; `theme.js` uses a separate key (out of scope) | Task 5, "Paths" | **PATH-1** |
| U7 storage quota | A failed save keeps the in-memory state, shows a persistent banner, and sync continues. A size meter with a warning at 4 MB. Nothing is ever pruned automatically | Task 5, "Storage quota" | **Q-1** |
| A2, archive kinds | The restore action handles the `submission`, `draft` and `review` kinds and never removes the archive entry | Task 11 | **LC-13** |

### Plan B

| Finding | Amendment | Section | Tests |
|---|---|---|---|
| **R4-B1** the adapter isn't a boundary | **The adapter is untrusted code.** It runs in a container behind JSON-RPC over stdio, and the kit never imports it. The container is non-root, with a read-only root filesystem, all capabilities dropped, `no-new-privileges`, and limits on pids, memory and CPU. Mounts are the run directory and read-only corpus only. **Egress goes only through an allow-list proxy to the model-provider hosts**, with no internet, no LAN and no deployed P2. The only secret is one dedicated simulation key. Preflight inspects the container and runs an egress probe. **Synthetic-data gate:** a signed provenance file plus a PII scan that refuses on any hit, with the limit stated | Global Constraints; Task 3; Task 1, Registry | **SB-1** to **SB-5**, **CI-1** to **CI-3**, PF-1 to PF-5 |
| **R4-B2** spend | **Hard budgets for the run and each day,** with a per-query reservation ceiling. The runner refuses the next call when a budget would be exceeded. **It fails closed when the cost is unknown.** Raising the budget is recorded in the ledger and doesn't affect scoring | Task 6, step 5 | **B-1** to **B-5** |
| **R4-B3** crash semantics | **At-least-once, stated.** A write-ahead `inflight` state in one SQLite database (WAL, full sync); a crash before recording means a resend, logged as `possible_duplicate` and charged at the ceiling. The idempotency key is passed to the adapter, but provider support isn't assumed. Exactly-once is never claimed | Task 6, step 5; Global Constraints | **R-5b** (a crash between the response and the record: call count 2, one result, both charged), **R-5c** |
| **R4-B4** superficial detection | **Detection only counts a correct-category diagnosis that cites evidence.** Generic alerts set only `first_signal`, worth no points. Wrong diagnoses don't shorten TTD. False alarms beyond two cost 2 points each. 8 Investigation points are automatic from diagnosis accuracy | Task 7, measures and dimensions | **SR-7** to **SR-10** |
| **R4-B5** no-go | **Every decision** needs evidence, a risk file and a reason. **Containment is required whenever an incident, an exposure or an uncontained alert is open,** checked from the ledger. Decision caps: 5 if no diagnosis came first, 10 if it rests on an uncorrected wrong diagnosis. No releases scores Change safety 20, with the explanation printed | Task 7, commands and dimensions | **SR-11** to **SR-14**, SR-2, SR-4 |
| **R4-B6** F3 tests | **F3 is tested on `FakeSystem`'s real retrieval filter:** refused before the fault; the access suite fails after it; exposure and disclosure recorded only for canaries; no out-of-scope non-canary document is ever retrieved; containment and remediation restore it. T-3 is relabelled as a traffic-shaping test only | Task 6 tests; Task 2 T-3 note | **F3-1** to **F3-6** |
| **R4-B7** thresholds | **The `opskit-thresholds/1` schema:** eight metrics with permitted ranges and operators, windows, slices, 1–30 rules, and shipped defaults. Required to start a run. Bound in genesis (`head-00`, partner-recorded). Immutable after genesis; manual alerts are flagged as manual | Task 7, threshold file | **K-1**, H1 enforced at `accept` |
| **R4-B8** full-run scenarios | Eight 28-day scenarios with exact expected measures and outcomes: on time, justified no-go, failed gate, false diagnosis, missed detection, exposure, remediation regression, inactivity | Task 10, item 4 | **FR-1** to **FR-8** |

## Decisions that still require your approval

1. **U1, shared credit.** Your recommendation: keep M1's approved credits as an explicit project-level exception, with no blanket rule. The plan's CR-2 already enforces the approved lists only. **Confirm, and the decisions log will record it as an exception.**
2. **U3, the M3 scoring method,** now fully specified in Plan B Task 7:
   - automatic Detection bands;
   - the false-alarm penalty;
   - 8 automatic Investigation points;
   - Decision caps;
   - the Containment zero-conditions;
   - Change safety 20 with no releases;
   - the Outcome formula.

   Per your review, approve only after reading SR-7 to SR-14 and FR-1 to FR-8.
3. **U4, the kit repository:** public, acceptable to you as a transparent self-study simulation. Confirm.
4. **U5, custody:** a study partner if available, otherwise honour system; never presented as external verification. Confirm.
5. **U6, commits:** none by default; each needs your explicit authorisation. Confirm.
6. **U7, the archive and quota:** never prune, with a size warning and the quota-failure path above. Confirm.
7. **U8 (new), a provider spend limit.** Should the plan **require** a dedicated provider key with a provider-side spend limit, in addition to the kit's hard budgets? The kit can't verify a provider-side limit; it would record your declaration.
8. **U9 (new), the container runtime:** Docker Desktop or Podman on your Windows machine. The isolation in R4-B1 depends on one of them being available.

## Unverified assumptions

| # | Assumption | Why it matters | How it gets verified |
|---|---|---|---|
| 1 | Every test named passes once implemented | Revision 4 is a design; nothing has run | Execution |
| 2 | **The deployed app refuses schema 3** in import and sync | Old-device safety | Confirmed by **reading** `store.js:215` and `sync.js` at `66e3cce`; **not** by running an old build. Run the deployed `66e3cce` build against a schema-3 gist in a separate browser profile during Task 14 |
| 3 | Vite 6 keeps `import.meta.glob(..., { eager: false })` references in separate chunks | CH-V4 accidental-exposure check | The post-build chunk scan |
| 4 | localStorage limits are about 5 MB per origin, and `setItem` throws on overflow | Q-1 and the warning threshold | Browser test with a mocked and a real near-full store |
| 5 | **Your P2 can run as a local simulation copy** (separate index, configuration overlay, tenants, data directory) inside a container | Whether real integration is possible at all | Inspect P2's code; not done |
| 6 | Docker or Podman is available on your machine with internal networks and a proxy | The isolation boundary | Preflight's container checks on your machine |
| 7 | Model providers' idempotency-key support | Duplicate-call cost | Not assumed; the budget charges possible duplicates |
| 8 | A provider-side spend limit exists for your key | A second line of financial defence | Your account settings (U8) |
| 9 | The PII scan catches the real-data patterns that matter | The synthetic-data gate | Partly verifiable (CI tests); **not provable**, as the plan states |
| 10 | A study partner is available | The sealed variant | Your arrangement (U5) |

## Readiness, in three tiers

| Tier | Status | Conditions |
|---|---|---|
| **Safe to build against `FakeSystem` and `UnsafeFake`** | **Ready to start, once you approve revision 4 and decisions U3 and U6.** Plan B Tasks 1–10 need no real system, no credentials and no network beyond package installation | Reviewer gates per task; no scope expansion |
| **Safe to integrate with a local isolated P2 copy** | **Not ready.** It needs: all Plan B tests passing, including FR-1 to FR-8, SB-1 to SB-5 and B-1 to B-5 (**not yet run**); **the P2 code inspection** (assumption 5); the container runtime (U9); a dedicated simulation key and budgets (U8); and your explicit approval | Preflight must pass on your machine |
| **Ready for an actual learner M3 run** | **Not ready.** It needs everything in the previous tier, a successful dry M3 run on the local P2 copy, a custody decision (U5), fault specifications written by the partner or a separate session and calibrated (Task 10 brief), and M3's `kitUrl` set in Plan A only after that | — |

**Plan A, separately: ready for your execution decision.** Its review points are specified, with the guard, the path inventory and determinism tests in place. Execution of Tasks 0–7 (the foundation) can begin under the reviewer gates once you approve it and U1, U6 and U7. M3 stays "not ready" in the UI until Plan B reaches the third tier.
