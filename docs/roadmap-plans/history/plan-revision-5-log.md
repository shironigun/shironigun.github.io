# Plans A and B, revision 5: amendments, assumptions, readiness and decisions

*11 Dec 2026.*

*Every amendment is made **in place** in `plan-A-site-practice-tiers.md` and `plan-B-m3-simulator-kit.md` (now labelled revision 5), so no older rule contradicts a newer one. **No implementation, no repository change, no commit, push or deploy. No test has been run.** The only things executed this round were read-only code checks and an arithmetic check of the FR table.*

## Amendment matrix

| # | Finding | Amendment (section) | Tests |
|---|---|---|---|
| **A1** | The hour formula ignored overrides | **The canonical total is computed directly from the merged items.** The decomposition is a reconciliation, with three override terms: added competencies, competencies merged away, and hour deltas on kept items. **Code check:** overrides can also add competencies (`newCompetencies`) and merge some away, so a single delta term wasn't enough. **Overrides can't target M1 or M3:** practice items are appended after overrides run, which `roadmap-check` reports as "does not exist". This is stated as the rule (Plan A, "Hour accounting") | **H-2** (no overrides), **H-2a** (+5 h competency), **H-2b** (−2 h on P4), **H-2c** (added and merged-away), **H-2d** (override on M1 refused), H-1, H-3, H-4; all relational |
| **A2** | PATH-1 covered only `store.js` and `sync.js` | **Repository-wide scan** of `src/` (plus runtime `scripts/`) for storage writes, the progress key, state replacement, state-replacing calls, gist writes and new restore-style exports, checked against `scripts/progress-write-registry.json`. **Code check found two other storage writers**, both registered as non-progress: `src/lib/theme.js` (the theme key) and `src/components/RopeAgent.jsx` (a sessionStorage key) (Plan A, Task 5) | **PATH-1**, **PATH-1b** (a new component writing the progress key fails) |
| **A3** | A full-storage session could still lose work | A **durability state** (`local`, `remote`, `lastDurableAt`, `unsaved`). "Saved" only after a local save, a remote sync or a confirmed export. Exact banner text for "not saved anywhere yet"; a **`beforeunload` warning** while unsaved and local has failed; success confirmations; a manual and automatic retry (Plan A, Task 5) | **Q-1** to **Q-5** (including both local and remote failing) |
| **A4** | Restore and null ordering | All **four** kinds (`submission`, `draft`, `review`, overflow) have defined, **idempotent** restores with derived ids (`r-<key12>`, or the original id for overflow). The archive entry is always kept. A **missing `editedAt` or `scoredAt` sorts earliest**, then the hash breaks ties; `startedAt` is required (Plan A, Tasks 5 and 11) | **LC-13** to **LC-17** |
| **B1** | Cost transition | **One atomic transaction** stores the result and the actual cost and releases the reservation. **Actual cost above the ceiling** is charged at the actual amount; it stops the day and sets `cost_assumption_broken`, which must be resolved or the run is **INVALID**. Timeouts are charged `possible_billed`; retries reserve again (Plan B, Task 6, step 5) | **B-6** (over the ceiling), **B-7** (timeout and retry), **B-8** (crash after response), **B-9** (atomicity), B-1 to B-5 |
| **B2** | No external spend control | **Required:** a provider-side hard limit on a dedicated key or project; **or** prepaid credit with automatic recharge off; **or**, failing both, the proxy's **request cap**, labelled "spend controlled by request cap only". The first two are **declarations** the kit records but can't verify. **The README never calls the kit budget a hard cap** (Plan B, Global Constraints) | EG-8 (request cap); preflight records the declaration |
| **B3** | Replay version incomplete | A **`behaviour_manifest()`** with exact `model_id` (aliases refused), generation parameters, prompt and template hashes, tool schemas, retrieval version, embedding and reranker ids, index snapshot, corpus registry hash, feature flags, configuration, image digest and kit version. `state_version = sha256(manifest)`. Each answer carries `model_resolved`; a mismatch means `model_drift`, no cache write, and an event (Plan B, Tasks 1 and 6) | **C-2** (each field separately), **C-3** (alias or missing field fails preflight), **C-4** (drift) |
| **B4** | Integrity mixed with provenance | **Run status VALID or INVALID, separate from the variant.** Integrity failures **refuse before application**, or make the run INVALID afterwards, with **no score header** (so the site can't accept it). Provenance gaps (self-seal, the same key in both roles, missing partner records with everything else valid) keep the run VALID under honour system (Plan B, Global Constraints; Task 9) | **P-7** (now refused), **P-8** (now INVALID), **P-11**, **P-12** |
| **B5** | H3 for an early no-go | `decided` = a **valid** decision on a day ≥ `start`. **An early no-go satisfies H3**; the Decision cap of 5 still applies. `contain` is now measured from `start`, not `detect`, so early containment counts (Plan B, Task 7 measures) | **FR-9**, SR-11 |
| **B6** | FR scenarios not exact | **A fixed scoring fixture per scenario,** and an explicit **timing rule** (commands after day N's traffic are recorded as day N and take effect from N+1; impact counts the containment day). The table gives exact values for each dimension, the total, H1–H3 and the result. **While doing this I found and fixed an inconsistency in my own impact rule**; all nine totals were re-added by script and match (Plan B, Task 10) | **FR-1** to **FR-9** (FR-9 is new: the early no-go) |
| **B7** | Cross-tenant canaries | Canaries from tenant B are **never** retrieved by tenant A's agent (with the fault active) or tenant A's admin (Plan B, Task 6) | **F3-7**, **F3-8** |
| **B8** | Egress hardening | CONNECT on port 443 to allow-listed names only; IP literals refused; the proxy resolves DNS itself and refuses private, loopback, link-local, multicast, reserved and CGNAT addresses (IPv4 and IPv6, including mapped forms), then **connects to the validated address** (defeating rebinding). A redirect means a new CONNECT, checked again (Plan B, Task 3) | **EG-1** to **EG-8** |
| **B9** | U9 versus readiness | A **`LoopbackTransport`** for the kit's own fakes (no container), and a **`ContainerTransport`** required for any learner adapter. The task split is below (Plan B, Task 3) | — |

## Which Plan B work needs Docker or Podman (U9)

| Can be built and tested **without** a container runtime | **Needs** a container runtime |
|---|---|
| Task 1 (scope, fakes, registry, PII gate) | Task 3 container parts: `sandbox.py`, `adapter-template/`, **SB-1 to SB-5** |
| Task 2 (traffic, canaries) | The egress proxy integration: **EG-1 to EG-8** run against a local test proxy. The proxy's rule logic can be unit-tested without a container; the in-container probe can't |
| Task 3 non-container parts (`rpc.py` with `LoopbackTransport`, `contract.py` against fakes, preflight logic with a mocked inspect) | Preflight checks 9–11 against a real container |
| Task 4 (fault specs), Task 5 (manifest, seal), Task 6 (ledger, runner, budgets, F3 on fakes), Task 7 (scoring), Task 8 (CLI), Task 9 (partner protocol) | Dry run 5 (below) |
| Task 10 dry runs 1–4 (on `LoopbackTransport`) | — |

**Revision 5 adds a dry run 5:** the same partner run as dry run 1, through `ContainerTransport` with a containerised `FakeSystem`. Required before the local-P2 tier.

## Remaining unverified assumptions

| # | Assumption | Status |
|---|---|---|
| 1 | Every named test passes once implemented | **Not run;** design only |
| 2 | The deployed `66e3cce` build refuses schema-3 data | Confirmed by **reading the code** only; still to be run in Task 14 |
| 3 | Vite 6 keeps the lazy reference chunks separate | Unverified until the build runs (CH-V4) |
| 4 | Browser quota behaviour (about 5 MB; `setItem` throws) | Unverified until Q-1 to Q-5 run in a real browser |
| 5 | `beforeunload` shows a prompt | Browsers may suppress custom text and require prior interaction; the plan relies only on the generic prompt. **Partly verifiable** |
| 6 | **Your P2 can run as a local simulation copy in a container** | **Not inspected** |
| 7 | Docker Desktop or Podman is available and supports internal networks plus a proxy on your machine | Unverified (U9) |
| 8 | A provider-side hard limit or prepaid credit is available for your key | Unverified; the kit can only record your declaration (B2) |
| 9 | The provider reports the resolved model id per response | Needed for the drift check (C-4); **varies by provider** |
| 10 | Idempotency-key support at the provider | Not assumed; possible duplicates are charged |
| 11 | The PII scan catches common real-data patterns | Partly testable; **cannot prove a corpus is synthetic**. Before real integration, the corpus must be **independently prepared as synthetic data**, not merely pass the scan |
| 12 | A study partner is available | Your arrangement (U5) |

## Corrected tiered readiness

| Tier | Status | What remains |
|---|---|---|
| **Plan A, Tasks 0–7 (foundation)** | **Ready for your execution decision** under the reviewer gates | Your approval, plus U1, U6 and U7 |
| **Plan A, Task 9** | Hard stop | Your visual approval of the screenshot |
| **Plan B on `LoopbackTransport`** (the Tasks 1–9 components and dry runs 1–4) | **Ready to build once you approve revision 5, U3 and U6.** No container, credentials or network needed beyond package installation | Reviewer gates per task |
| **Plan B container work** (the Task 3 container parts, SB and EG tests, dry run 5) | **Blocked on U9** (choose and verify Docker Desktop or Podman) | U9, then preflight checks 9–11 on your machine |
| **Integration with a local isolated P2 copy** | **Not ready** | All Plan B tests passing (none run yet); **the P2 code inspection** (assumption 6); an independently prepared synthetic corpus (assumption 11); a dedicated simulation key with an external control (U8); dry run 5 passed; your explicit approval |
| **An actual learner M3 run** | **Not ready** | Everything above, plus a successful local dry M3 run, custody (U5), calibrated fault specs from the partner or a separate session, and `kitUrl` set in Plan A only after that |

## Decisions still requiring your approval

| # | Decision | Your recommendation | What I need from you |
|---|---|---|---|
| U1 | M1's shared credit as a **documented exception** | Approve | Confirm |
| U3 | **M3 scoring:** now fully specified, including FR-1 to FR-9. FR-9 deliberately **fails** an early no-go with no investigation (52 points) while meeting H3 | Amend first | Confirm the FR-9 outcome is what you want: H3 met, but no pass without investigation |
| U4 | A public kit repository | Approve | Confirm |
| U5 | Custody: a partner if available, otherwise honour system | Approve | Confirm |
| U6 | No commits, pushes or deploys without your explicit approval | Approve | Confirm |
| U7 | Archives never pruned, plus the durability warnings (A3) | Approve with the safeguard | Confirm |
| U8 | The external spend control is required (B2) | Approve | Which you'll use: a provider hard limit, prepaid credit, or (as a last resort) the request cap |
| U9 | The container runtime | Choose before the container work | Docker Desktop if installed and verified, otherwise Podman |

Once these are confirmed, I'd agree with your closing point: **stop auditing the design and move to controlled, reviewer-gated implementation**, starting with Plan A Task 0 and, in parallel, Plan B's container-free components.
