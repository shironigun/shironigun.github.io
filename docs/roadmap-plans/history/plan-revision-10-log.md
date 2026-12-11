# Revision 10: consistency and execution-readiness fixes after the revision 9 review

*11 Dec 2026. Specification only. Nothing is implemented, no repository file is changed, and nothing is committed, pushed or deployed. **No test in these documents has been executed.***

**What was executed this round:**
- two scripts, one that re-adds the 10 FR totals (10 of 10 match), and one traceability check: every registry kind appears outside the registry with a writer, and every referenced test id is defined. It found 3 gaps (`latent_activated` had no writer; EG-11 and SEAL-15 were mentioned but not defined); all are fixed;
- read-only reading of the plans.

All amendments are **in place** in `plan-B-m3-simulator-kit.md` (now revision 10) and `plan-A-site-practice-tiers.md` (revision 10).

## Critical blockers

| # | Finding | Amendment | Where | Tests |
|---|---|---|---|---|
| B1 | Preflight versus genesis order | **Bootstrap preflight outside the ledger:** a `preflight-report.json` signed with L. `accept` verifies its signature and results, **recomputes the fingerprint**, and records the report digest in genesis. Later preflights are ledger events (OPEN(0), OPEN(N), VOIDED(N)). `ops day` checks the stable fingerprint | Task 3, preflight lifecycle | PL-1..PL-5 |
| B2 | No state persistence | **Host-owned simulation state.** `sim_state.json` (config namespace, index versions and withheld flags, role scopes) is the only mutable state. Faults, containment, remediation and release are host-applied `ScopedMutable` operations on it. Derived artefacts (the index) are built by the container's `build` RPC into `/out/build`, then content-addressed and committed by the host; they're never evidence. Versions `state/<k>` have a parent link and a `state_committed` ledger event, written after an fsync. **State changes only at the start of `ops day N`** (the learner's OPEN(N−1) operations, then the faults, then the latent operations); never during traffic. Each attempt gets the committed version read-only at `/in/state`. Crash: uncommitted versions are deleted and the operations re-applied deterministically. Void and rerun: restore the pre-day version recorded in `day_started`. **The adapter's mutators and `snapshot`/`restore` are removed;** the adapter gets `load_state` and `build` | Task 1 (new section); `ScopedMutable` now host-side; Task 6 step 3.7 | ST-1..ST-5 |
| B3 | Loopback versus container | **A test-category table.** Unit tests on loopback; **contract tests (CT-1..CT-5, PF-1, PF-2) through `ContainerTransport` with the fakes packaged as images**; sandbox; egress; end-to-end. The contract suite now checks that the adapter **honours** the loaded state (role scope, withheld documents, no hidden persistence, deterministic build, token required). `UnsafeFake` is redefined to violate CT-1 and CT-3. `FakeSystem` on loopback never counts as passing the contract | Task 3 | CT-1..CT-5, PF-1, PF-2 |
| B4 | Fake provider versus egress | **The production egress rules are never relaxed.** A separate test profile (`OPSKIT_TEST=1` only) runs the fake provider in an isolated network at a documentation-range address (198.51.100.0/24), which only the test profile makes routable, with a stub resolver for `provider.opskit.test`. A **per-run test CA** is trusted only by the gateway started with that profile. The profile is in the fingerprint; **`accept` for a real run refuses it**; a static check shows no production path reads it | Task 3 | EG-11 |
| B5 | Over-ceiling blocks sealing | Two flags: **`cost_assumption_broken`** (permanent; INVALID at `score`) and **`cost_stop_active`** (operational; lifted by `ceiling_set`). `seal` checks only the stop | Task 6 step 5; sealing step 1 | B-6, B-13 |
| B6 | `decide` had no association | **Exactly one** of `--incident-ref` or `--fault-scope` is required, validated by the CLI. **One canonical support algorithm:** a cited signal is current (≥ start, ≤ 2 days old); the association relates to the revealed fault (an incident opened after start with a linked in-scope signal, or an overlapping scope); and a cited signal is in scope or belongs to the named incident. There's no precedence question, because only one association can exist | Task 7 | SR-21..SR-24 |

## Protocol gaps

| # | Amendment | Where |
|---|---|---|
| P1 | Day 1 requires SEALED(0) | Task 6 step 1 |
| P2 | `close` is append-first: append `run_closed`, fsync, set CLOSED, release, write `head-29`, with crash recovery | Task 6 (SEAL-15) |
| P3 | Cumulative journal commitments; **ownership** is the first commitment whose length includes the entry; `verify` checks lengths never decrease and every entry has exactly one owner | Task 6; Task 9 |
| P4 | The trust-zone text enumerates the four mounts; none of the four protected zones is mounted | Task 3 |
| P5 | Writable areas: only `/out` and a noexec 64 MB `/tmp` tmpfs; `--ipc none` (no `/dev/shm`); no devices | Task 3 (SB-6, SB-7) |
| P6 | **An attempt capability:** a random 256-bit token from `open_attempt`, passed only inside that attempt's `answer` RPC and revoked on close. The gateway ignores caller-supplied ids. At most one open attempt per container | Task 3; Task 6 (B-14) |
| P7 | FORWARDING means "may have been forwarded, may be billable" | Task 3 |
| P8 | The fingerprint covers **stable** inputs only. The state version and `/in` contents are volatile and recorded per attempt | Task 3 |
| P9 | One acceptance rule lists every exception (VOIDED, OPEN(0), after SEALED(28), after CLOSED) | Task 6 |
| P10 | `head-29` declares `final: true`; the partner refuses it before `record-28` | Task 9 row 6 |
| P11 | `ops day N` also checks `after_record_sha256` against the stored `record-(N−1)` | Task 6 step 3.2 |
| P12 | **REG-1:** a static test that cross-checks the registry, the commands, the acceptance rule and the state machine | Task 6 |

## Scoring

- **Multiple unsafe releases:** the latent fault activates **once**, at `r+3` of the earliest non-`gated` release (SR-25). `latent_activated` is written then.
- **The automatic Investigation part:** 4 if any wrong-category diagnosis precedes `detect`, else 8, else 0 (SR-26).
- Task 6 step 8 and Task 7 now use the same gate-status rule.

## Plan A

- **Strict override validation is recursive:** `overrides.schema.json` with `additionalProperties: false` at every level, covering every operation's shape.
- **H-2f** covers an unknown top-level key, an unknown nested key and a malformed shape, and **asserts that `dist/` is absent** after `npm run build` from a clean checkout. (The build runs `roadmap-check` before `vite build`, so a failure stops it before any output.)

## Unchanged and still open

- The resource verification pass.
- The provider compatibility checks.
- U1, U3–U9, and R1–R5 (R4 is the CS50 exclusion rule).
- **No real P2 run until Task 10's containerised end-to-end run passes, along with the approvals.**
