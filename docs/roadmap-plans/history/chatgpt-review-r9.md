# ChatGPT's review of revision 9

*11 Dec 2026, chat "Career Direction Audit (7)". Its context window is now full; the next round needs a new chat. This is a summary for revision 10, not a verbatim copy.*

**Verdict:**
- **Plan B:** not ready for implementation as a real P2 simulator.
- **Plan A, Tasks 0–4:** conditionally ready.
- **Resolved in design:** a single spend authority, the durable gateway lifecycle, refused-event and seal concurrency, final partner anchoring, unsafe releases recorded, per-fault containment.
- **New contradictions found.**

## Critical (B1–B6)

1. **Preflight versus genesis order:** preflight is recorded in the ledger *before* `accept`, but genesis is entry 0. **Fix:** a bootstrap preflight report outside the ledger; `accept` verifies it and puts its digest in genesis; later preflights are ledger events. **Tests:** no report; a tampered report; a fingerprint mismatch; a change between days.
2. **Simulation state has no persistence:** `/out` is per-attempt, but P2's state must survive queries, days, faults, containment, remediation and reruns. **Fix:** host-owned, versioned state snapshots.
   - The snapshot is given to the container through `/in`; the container proposes an update; the host validates and commits it.
   - Define the digest, parent version, commit and rollback, crash behaviour, the void and rerun snapshot, and where fault operations apply.
3. **Loopback versus container test split:** PF-1 and PF-2 on loopback don't prove the container contract. **Fix:** a test-category table (unit and loopback; contract and container; sandbox; egress; end-to-end).
4. **The fake provider conflicts with egress:** a local fake provider resolves to a private address, which the proxy refuses. **Fix:** an isolated, fingerprinted, test-only routing, plus trust for the test certificate, with no production bypass.
5. **Over-ceiling blocks sealing:** separate the permanent `cost_assumption_broken` (INVALID) from an operational `cost_stop_active` (lifted by `ceiling_set`). `seal` checks only the stop.
6. **`decide` has no `--incident-ref` or `--fault-scope`.** Add them, with validation, a single canonical decision-support algorithm, and a precedence rule. **Tests:** a wrong incident; an unrelated incident; a stale signal; a signal before `start`.

## Protocol (P1–P12)

1. Day 1 must require SEALED(0).
2. `close` must follow append-first, as the lock protocol does (it currently sets CLOSED before appending), with crash recovery.
3. **Journal coverage:** cumulative heads repeat, so an entry belongs to the *first* commitment that includes it.
4. The trust-zone text says "the last two zones", but four mounts are listed.
5. Writable runtime areas (`/dev/shm`, tmpfs, devices) must be specified and tested.
6. **Attempt binding:** the adapter could spoof another open `attempt_id`. Use a gateway-verified capability instead.
7. FORWARDING means "may have been forwarded", not "forwarded".
8. **`/in` in the fingerprint:** separate stable preflight inputs from volatile per-attempt inputs.
9. Write the post-SEALED(28) exceptions (`cost check`, `close`) into the acceptance rule itself.
10. Define what `sealed: true` means for `head-29`.
11. `ops day N` must also verify `after_record_sha256`.
12. Add a registry-to-command-to-state validation test.

## Scoring

- **S1:** Task 6 step 8 must say "any status other than `gated`". **Already fixed in the file:** part 3 was sent before the fix. Still open: **define multiple unsafe releases** (one activation, or one per release).
- **S2:** one canonical decision-support algorithm (with the incident and scope precedence).
- **The automatic part of Investigation:** the "4 after wrong diagnoses" rule takes precedence over "8".

## Gateway

- Attempt binding (as P6).
- The FORWARDING wording (as P7).
- An unreconciled run must be distinguishable in every display and export.
- The compatibility "believed" values are research leads only.

## Plan A

- **Strict validation, recursively:** unknown nested keys and malformed operation shapes.
- **H-2f must assert that no build artefact is produced,** not only a non-zero exit.

## Resource layer

- Architecture approved in principle; the data is provisional until the verification pass.

## Recommendation

**A targeted revision 10, in four passes:**
1. B1–B6;
2. P1–P12;
3. deterministic scoring;
4. a traceability audit: command → event → state → test, and each security claim → a boundary test.

**Task 10's containerised end-to-end run is a mandatory release gate.** Live providers stay disabled. Nothing is authorised.
