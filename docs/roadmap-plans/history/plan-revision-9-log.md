# Revision 9: targeted fixes after the revision 8 review

*11 Dec 2026. Specification only. Nothing is implemented, no repository file is changed, and nothing is committed, pushed or deployed. **No test in these documents has been executed.***

**What was executed this round:**
- read-only reads of `src/roadmap/ladder.js`, `scripts/roadmap-check.mjs` and `package.json`, to establish the override operations and the build behaviour;
- one script that recounts the 19 resource decisions and the 73 kinds from the audit tables;
- one script that re-adds the 10 FR totals (all match);
- text scans for stale terms.

All amendments are **in place** in `plan-A-site-practice-tiers.md` (now revision 9), `plan-B-m3-simulator-kit.md` (revision 9) and `resource-practical-audit.md` (revision 9).

## P0 blockers

| # | Finding | Amendment | Where | Tests |
|---|---|---|---|---|
| 1 | Writable `/run` mount | **No run-directory mount.** Six trust zones: keys (host signer only), partner and fault material, evidence (host runner only), gateway, adapter inputs `/in` (read-only, allowlisted, per attempt), adapter scratch `/out` (never evidence). Signing, ledger writes and state changes happen on the host only | Task 3, container table and trust zones | SB-2, the containerised end-to-end run (Task 10, item 4) |
| 2 | Gateway durability | A durable call lifecycle, RECEIVED → RESERVED → **FORWARDING committed before the first byte** → RESPONDED (usage committed before returning) → RETURNED, plus REFUSED and NOT_SENT. A recovery table for each state; no possible spend without a row | Task 3, gateway | B-8, B-10 |
| 3 | Two reservation ledgers | **`gateway.db` is the single spend authority.** The runner keeps workflow state only and reads cost per `gateway_call_id` | Task 3; Task 6 step 5 (rewritten) | B-12, GW-6 |
| 4 | Journal and seal not atomic | **One serialisation boundary:** the accept-or-refuse decision is made *inside* the run lock, and each operation appends to exactly one of the ledger or the journal. A command waiting during a seal is decided afterwards and covered by the **next** commitment. Journal entries carry `jseq`; every `day_sealed` and `run_closed` records the journal's head and length | Task 6 | SEAL-11, SEAL-13 |
| 5 | Final state not anchored | **`ops close`** after SEALED(28), the final reconciliation and `export_wait_hours`: appends `run_closed` (journal head and length, final reconciliation digest, `gateway.db` digest, totals) and emits **`head-29`**. The partner records `record-29` **before releasing the reveal**. `verify` becomes a derived `verify-report.json` outside the ledger. After the close, the journal is frozen | Task 6; Task 9 rows 6 and 9 (30 record hashes) | SEAL-14, P-11c |
| 6 | P-11 contradiction | A missing intermediate record: **INVALID** (incomplete if only the learner's copy is lost, and restorable; broken if no record exists but a later key does). A missing `record-29`: **INCOMPLETE** (no reveal, no score). Self-seal: always honour system | Task 9 | P-11, P-11b, P-11c |

## P1 items

| Finding | Amendment | Where | Tests |
|---|---|---|---|
| Logical vs physical ids | `query_id`, `attempt_id` (including the day attempt), `gateway_call_id`, `provider_request_id`, `idem_key` (logical only). Attempts are opened and closed at the gateway, and calls without an open attempt are refused. A query's cost is the sum of all its physical calls | Task 3; Task 6 | R-5b, R-5c, B-7, B-11 |
| Aggregate reconciliation | UTC, assigned by FORWARDING time; 15-minute windows; per-provider field map `export-map.json` (committed); tolerance (zero for counts); results `consistent`, `export_lag` or **`external_spend_suspected`**; a **final reconciliation** required by `close`. Suspected external spend makes the run INVALID (fail closed, worded as suspected); no export makes the cost variant "unreconciled"; late corrections are annotations only | Task 3 | CK-1..CK-6 |
| Over-ceiling | A **permanent integrity event.** `ceiling_set` allows practice only, and the run is INVALID | Task 6 step 5 | B-6 |
| Key custody | Created per run, held only in the gateway's environment, entered by Mahmood; revocation confirmed by a refused test call; "not confirmed revoked" reported | Task 3 | — |
| Fault-specific containment | `contain[f]` per fault, with scope coverage and a verified state hash; `impact = Σ impact[f]` | Task 7 | SR-18 |
| Release-to-gate binding | Each `release` records the released state hash and a kit-computed gate status: `gated` (a passing gate on exactly that state), `stale_gate`, `failing_gate` or `ungated`. **Only `gated` satisfies H2** and avoids the latent consequence. Unsafe releases are recorded, not refused, so FR-3, FR-7 and R-3 stay possible (I caught my own first draft refusing them). The same state-hash rule applies to containment verification | Task 7; Task 6 step 8 | SR-19 |
| Evidence relevance | For `detect` and supported decisions, the evidence must be in the time window **and** its slice must overlap the fault's scope (or match the named incident). Support for the conclusion stays a human judgement | Task 7 | SR-17, SR-20 |
| Event registry | A complete table: writer, accepted state, payload, state change, scored. Adds `verify_failed`, `run_closed`, `over_ceiling`, `attempt_lost`, `budget_raised` and `ceiling_set`; splits `remediation_claimed` and `remediation_evaluated`; removes `verify` and `key_revoked` from the ledger | Task 6 | SEAL-9 (all kinds) |
| Threshold semantics | A committed `metrics-spec.json`: p95 nearest-rank, minimum samples (30), whole-day windows, slice aggregation, a windowed disclosure count, bounded costs included at their bound, a missing access result fails closed, and other missing data isn't evaluated | Task 7 | — (spec) |
| Preflight fingerprint | The image, launch spec, mounts and their content digests, P2 code, gateway binary and config, egress config, pricing, export map, metrics spec, adapter and RPC versions, and the allowlisted environment | Task 3 | PF-5 |
| Egress and gateway | IANA special-purpose registries (vendored, fingerprinted); TLS chain, hostname and SNI checks; a per-provider API-path allowlist; **the gateway takes no destination from the request** | Task 3 | EG-9, EG-10, GW-10 |
| Containerised end-to-end run | A real image, RPC, mounts, proxy and gateway, a fake provider, a hostile adapter script; required for "ready" | Task 10, item 4 | — (acceptance) |
| Drift | Model identity **only from gateway rows**, exact-string comparison with the pinned snapshot; the voided archive keeps every call row; voided spend stays in the totals; `day_attempt` in every id, cache key and result | Task 6 | C-4, DR-1..DR-7 |

## Plan A

- **Every override operation is listed with its hours term.** It's read from `applyOverrides`:
  - projects can only be **patched** (hours and phase); they can't be added or removed, and that is now explicitly prohibited;
  - competencies can be added, patched (including their **phase**, a new per-phase move term) or merged away. **A merged competency's hours are dropped, not transferred.**
- **New tests:** H-2e (a competency and a project together), H-2f (a bad target or unknown key fails the build), H-2g (a phase move), H-2h (a merge removes hours).
- **No partial application:** `applyOverrides` collects errors and continues, but `npm run build` runs `roadmap-check` first, which exits 1 on any error (checked in the code). **Correction to my own draft:** unknown top-level override keys are silently ignored today, so refusing them is new work for Task 3, not an existing guarantee.

## Resource layer

- **Counts, recomputed by script:** 5 prepares (4 new and 1 already in P3) + **12** optional + 2 excluded = 19. Revision 8 said 11. A single-source rule is added: totals come only from `resource-practice.json`.
- **A stricter `included_in_core_hours`:** structured evidence (use, effort, budget). **Competency hours aren't broken down per resource, so no link can be `true` yet.** Governing AI Agents moves from `true` to `unverified`. **Figure 2 now reads "at least 4 h, plus 4 items not yet measured".**
- **`hours_status`** (`verified`, `minimum-only`, `unverified`); a null is never summed as 0.
- **Per-item `access`:** `free`, `free-login`, `paid-practical`, `paid-assessment`, `enrolled-only`. The UI says what can be done without paying.
- **New validation rule:** every `prepares` entry names a roadmap deliverable that stays independently required.
- **R4 is rewritten:** "unlisted" is withdrawn. A final project that mandates stating your location is marked `excluded`, as incompatible with your privacy rule, unless an accepted alternative exists. **This is your decision.**

## Not done this round

- **The verification pass** (opening the actual labs, assignments, rubrics and submission pages for the five links, and the CS50P and CS50x location rules) is still needed before R3. It's research, not specification.
- **The provider compatibility checks** (count endpoints and output-cap semantics) are still unverified, so the providers stay disabled.

## Tiered readiness

- **Plan A, Tasks 0–4:** ready conditionally, now including H-2e..H-2h and the unknown-key check.
- **Plan A, Tasks 5–7:** awaiting acceptance.
- **The resource-practice task:** architecture approved in principle; data not final until the verification pass.
- **Plan B, loopback components:** conditional.
- **Plan B runner, gateway and protocol:** specified as above; awaiting review.
- **Live providers, containers, a real P2:** blocked (on the compatibility checks, U8, U9, the containerised end-to-end run, and approval).

## Decisions still needing Mahmood's explicit approval

U1, U3, U4, U5, U6, U7, U8, U9, and R1–R5 (R4 is now the exclusion rule above; R3 is conditional on the verification pass).
