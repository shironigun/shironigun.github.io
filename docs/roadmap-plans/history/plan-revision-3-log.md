# Plans A and B, revision 3: correction log and readiness

*11 Dec 2026. Plans only. No code, no repository change, no commit, push or deploy. Both plans are **self-contained**: nothing depends on revisions 1 or 2.*

## Correction log

### Plan A

| Finding | Amendment | Section | Tests |
|---|---|---|---|
| **A1** GV-08 credit | M3 credits only EV-15, GV-14 and AI-28. GV-08 stays a prerequisite and keeps its P5 credit. New D8. **History:** the GV-08 credit was in my own final-decision §3.5 ("and GV-08 (already P5)"); D8 supersedes it | Decisions D8; Task 4 table | **CR-1** (M3's credit is exact; GV-08 gains no M3). **CR-2** (each mini-project's credit equals its approved list) |
| A1, knock-on | A general "no duplicate credit" test would remove **all** of M1's credit: AI-20, EV-07 and EV-14 are already credited to P2 and P4. So CR-2 enforces the **approved lists**, not a general rule, and the general policy is raised as **U1** | Task 4, CR-2 note | — |
| **A2** hour measures | Three named measures: `rawContentHours` 2,119; `rawMetaHours` (2,124 now, 2,119 after the separate generator fix, **not asserted**); `mergedAppHours` 2,195, then 2,222. No raw-versus-merged comparison | "The three hour measures" table; Task 1; Task 4 | **H-1**, **H-2**, **H-3** |
| **A3** submitted conflicts and scores | Nothing is discarded on an earlier `submittedAt`. A differing submission goes to `archived.challengeConflicts` (kind `submission`) and can be restored as a separate attempt. Differing scores: the later `scoredAt` is kept, and the other goes to the archive (kind `scores`) | Task 5, `mergeChallengeState` rules 1–4 | **MG-3**, **MG-4**, **MG-5**, **LC-13** |
| A3/A6 archive survival | Archives are unioned by content key in every merge, including import. Merges are idempotent and order-independent | Task 5 rules 1 and 4; "Import" rule | **MG-6** (overflow survives a second sync), **MG-7** (archives survive export, import and sync), **MG-8** (idempotent, commutative), **MG-9** (import keeps local submitted attempts) |
| **A4** CH6 model | The `qa10` format. **Unseen questions are loaded from a file**, never pasted, so the learner doesn't see them while entering them. They are revealed one at a time; each answer is locked on "Next"; the whole is immutable on submission; a per-question review and the rubric scores stay editable | Task 6 "qa10 format"; Task 11 | **LC-11**, **LC-12**, **PV-12** |
| **A5** pasted report wording | Verbatim: "Pasted simulator report states: {variant} (run {runId}, kit {kitVersion}). This site does not verify the report or its signatures." Validated by shape only | Global Constraints; Task 10 | **S3-5**, plus a static check that no copy or code says "verified" or "authentic" about it |
| **A6** additional layers | Archive survival, idempotency, recoverable conflicts and scores (above). **The limit is per challenge** | Task 6 lifecycle "Limit" row | **LC-9** (10 attempts on CH1 don't block CH2) |
| Review §4 | M3 is not presented as executable before the kit is ready: "not ready" state, disabled ticks, a "Not ready" halt | Task 4; Task 7; Task 9 | **PC-3**, **E-4** |

### Plan B

| Finding | Amendment | Section | Tests |
|---|---|---|---|
| **B1** seed contradiction | A commit and reveal: the partner commits `sha256(partner_seed)` in `ack.json`; the learner makes the nonce **after** the ack; the partner **reveals the seed in `commitment.json` before the run**; `accept` verifies it; both inputs are bound in the public manifest. **Stated limit:** this stops the partner choosing the *traffic* after seeing the nonce. The partner still chooses the fault *schedule* (the examiner's role) | Task 9 rows 2–4; Task 2; Task 5 | **P-4**, **P-5**, **T-5** |
| **B2** genesis and ordering | `head-00` follows the genesis entry. Each `day-NN.key.json` signs `after_head` and `after_record_sha256`. The partner's `release-day` refuses without the previous record. Partner-signed records are included in the reveal and checked by `verify` | Task 9 rows 5–9 | **P-2**, **P-3**, **P-6** |
| **B3** real-P2 safety | Operations act only on a **simulation instance**. The kit-side `ScopedMutable` allows registry ids only (imported simulation documents plus canaries), patterns that resolve only inside the registry, and allow-listed configuration keys in the namespace `opskit-sim-<run>`. The adapter enforces the same scope, checked by a **contract suite**. **Preflight** checks the environment kind, the index prefix, the data directory, tenants, a **required denylist containing the deployed P2 URL**, `OPSKIT_ENV`, the spend cap and the contract. It must pass before `accept` and after any adapter code change. Real P2 is connected only after the dry runs and his approval, and only as a local copy | Task 1; Task 3; Global Constraints; Task 10 | **SC-1** to **SC-6** (refused with 0 adapter calls, including `UnsafeFake`), **PF-1** to **PF-5** |
| **B4** no-go versus inactivity | `ops decide go|go-with-conditions|no-go`, with evidence hashes, a risk file and a reason; a no-go is refused without them. A release requires a recorded go. Hard condition **H3**: a decision is recorded, so **inactivity cannot pass**. A justified no-go is eligible for full Decision credit | Task 7 | **SR-2**, **SR-4**, **SR-5**, **SR-6** |
| **B5** verify before apply | A six-step pipeline before any operation: the ciphertext hash against the public manifest; the day key's signature and `after_head`; AES-GCM with AAD `run‖day`; each spec hash against the manifest; the schema; the scope. The **public manifest is available during the run**, holding only the spec hashes of the whole catalogue, so the scheduled fault isn't revealed. The schedule is a separate secret commitment checked at the reveal. The ledger records only an operation **digest**, so it doesn't leak the fault | Task 5; Task 6 step 3; Task 9 | **V-1** to **V-5** (refused with 0 adapter calls), **S-7** |
| **B6** trust boundaries | An explicit table (kit, site, portfolio wording), carried into the README, Plan A's wording and the docs | "Trust boundaries" | K-3, K-5; Plan A S3-5 |
| **B7** consolidation | All normative rules stated in revision 3: day order and idempotency, resume after a crash, mid-day change abort, the per-query timeout and the abort threshold, the replay-cache key (state version, code hash and fault digest), reset as a **new run** (the old ledger archived), simulated time only, the full scoring calculation (automatic measures, H1–H3, dimension methods) | Tasks 6 and 7 | **R-1** to **R-9**, **C-1**, **C-2**, **SR-1** to **SR-6** |
| B7.7 every stated artefact defined | The request, the acknowledgement (merged with the seed commit), the nonce, the commitment, the learner heads, the partner records, the day keys, the reveal: each with its signer, body and verifier, and a test | Task 9 table | **P-1** to **P-10** |

## Readiness assessment

### Resolved (internally consistent in the plans)

- The ids M1 and M3; M2 reserved.
- M3's credit (D8); GV-08 as a prerequisite only.
- The three hour measures, each asserted at its own layer.
- No recorded challenge work is discarded by merge, import or sync. Archives are unioned and idempotent. The limit is per challenge and refuses rather than deletes.
- CH6 records ten individual answers, with unseen questions loaded from a file.
- The site claims shape validation only, in verbatim wording.
- M3 can't be started or shown as complete before the kit is ready.
- Plan B: no code is executed from data; the seed commit and reveal; genesis and head-bound day keys; partner-signed records; scoped mutation with kit-side and adapter-side enforcement and preflight; an explicit no-go, with inactivity failing; verify-before-apply; a computed variant; a consolidated runtime specification.

### Unresolved (decisions below)

U1, U3, U4, U5, U6 and U7.

### Unverified (true in the plans, not yet demonstrated)

- **Everything is design until it is implemented and tested.** The test ids define the proof, and none has run.
- **Deployed-app schema refusal:** confirmed by **reading** `store.js:215` and the sync paths at `66e3cce`, not by running an old build against schema-3 data. SY-5 and SY-6 simulate it with a schema parameter, and Task 14 rehearses it in the browser.
- **Whether your P2 can run as a simulation instance** (a separate index, configuration overlay, tenants and data directory). That depends on your P2's architecture, which these plans haven't inspected. Plan B's preflight will refuse if it can't.
- **The reference-chunk check (CH-V4)** depends on Vite keeping lazy-glob modules in their own chunks. That holds in Vite 6 as configured, but it is unverified until built.
- **Archive growth:** archives are never pruned. Typical sizes are small, but localStorage capacity under heavy conflict use is unmeasured (see U7).
- **Partner availability** for the sealed variant.
- **Scoring bands** in Plan B Task 7 are a proposal (U3).

## Decisions that genuinely require your approval

1. **U1, credit shared with existing projects.**
   - **Today:** M1 credits AI-20, EV-07 and EV-14, which are already credited to P2 and P4.
   - **The question:** allow shared credit in general (the current approved M1), or adopt "no duplicate credit", which would leave M1 crediting nothing?
   - **Default in the plan:** allowed for M1 as approved. CR-2 enforces the approved lists only.
2. **U3, M3 scoring method.**
   - Automatic Detection bands (TTD ≤ 1 / ≤ 3 / ≤ 7 days gives 15 / 10 / 5).
   - Automatic Outcome: `10 − impact_days − 2 × disclosures`.
   - Change safety is all or nothing.
   - The judgement dimensions are scored by you or a partner, with up to 8 Investigation points tied to the revealed cause.
3. **U4, the kit's repository:** public or private. Default: public; faults are sealed per run.
4. **U5, custody and cadence for your own M3 run:**
   - a study partner, which enables the "Externally sealed" variant, with **daily** key release only; or
   - self-seal, which is honour system.
5. **U6, commit authorisation** during execution: per task or at the end.
6. **U7, archive retention.** Archives are never pruned, which avoids data loss. Accept, or set a size warning (never automatic deletion)?

## Recommendation

**Plan A:** ready for your execution decision, subject to U1, U6 and U7. Every review finding has a defined behaviour and a named test, and none of its requirements, as I read them, leaves room to lose data, change P1–P5 or overstate evidence. What isn't proven yet is in "Unverified" above.

**Plan B:** the design is now internally consistent, and the seed, genesis, mutation-scope, no-go and verify-before-apply gaps are closed. I'd still treat it as **ready only for building and testing against `FakeSystem`** (Tasks 1–10). **Connecting it to your P2 should stay unapproved** until the three dry runs pass and the "can your P2 run as a simulation instance" question is answered against the real code.

**Implementation remains unauthorised** until you approve.
