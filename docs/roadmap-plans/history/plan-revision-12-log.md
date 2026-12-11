# Revision 12: final focused corrections after the revision 11 review

*11 Dec 2026. Specification only. **No implementation, no test run, no repository change, no commit, push or deploy.***

**What was executed this round (read-only):**
- the traceability check: 33 registry kinds, each with a writer and referenced outside the registry; every referenced test id defined; no stale revision 11 wording left;
- the FR totals re-added (10 of 10);
- a check that all 4,868 topic titles in the curriculum match the new title-key pattern;
- re-reading `applyOverrides` for the `mergeInto` shape.

## Amendments

| # | Brief item | Amendment | Section | Tests |
|---|---|---|---|---|
| 1 | Torn tail (my error in revision 11) | **Only a final line with no `\n` is an incomplete append**, which is quarantined to `ledger.torn-<n>` and truncated. A complete, newline-terminated final line that fails its JSON parse, hash or `prev` check is **corruption: INVALID, never removed.** The same applies to `refused.jsonl` | Task 6, ledger | SEAL-16 (kept), **L-5** |
| 2 | Token semantics | **One capability per logical attempt** (query or build), authorising **many calls**. Replay protection: each call carries `X-Opskit-Attempt-Token` and a strictly increasing `X-Opskit-Seq`. **Container identity:** each container has its own internal network and a **dedicated gateway listener**, so identity comes from the listener a request arrives on, never the source IP. Expiry: queries 120 s; builds `max_build_seconds` (default 1800), with no renewal. Secret handling and leak scanning are as before | Task 3, gateway | B-17, B-18, B-19 |
| 3 | Safe-copy race | **The host stops and removes the build container before copying,** then makes its own `/out/build` read-only. Defence in depth: `openat`/`openat2` (`RESOLVE_BENEATH`, `RESOLVE_NO_SYMLINKS`) with an `fstat` check against `lstat`. **The manifest excludes itself,** its schema is validated, the host's recomputed list is authoritative, and permissions are normalised (0444 files, 0555 directories) and left out of the manifest | Task 1, derived artefacts | ST-14, ST-15 |
| 4 | Canonical digests | **One digest contract:** SHA-256, lowercase hex, over the UTF-8 bytes of **typed JCS objects** with a `"t"` field for domain separation. Defines `sim_state_digest`, `manifest_digest`, `inputs_digest`, `derived_digest` (= `manifest_digest`) and `state_version` (which includes the parent and the behaviour-manifest digest). No string concatenation | Task 1 | ST-1, ST-11 (reproducibility) |
| 5 | Rerun state machine | A void can happen during a build or a query (any call's drift). **`day N` is accepted in VOIDED(N);** `day_attempt` is monotonic per day, derived from the ledger. **At most one void per run** (a second drift makes the run INVALID), so the attempts are 1 and 2. Spend from a voided attempt stays charged and is included in the final reconciliation. The registry's `day_started` row and the acceptance rule are updated | Task 1; Task 6 | ST-18, ST-19 |
| 6 | Empty groups | A group's operation list is **computed deterministically** from the ledger, the day slice and the latent schedule. Its status is empty (complete, no event), committed, or pending, and recovery resumes at the **first pending** group. If nothing is pending, `traffic_started` is written once | Task 1 | ST-16, ST-17 |
| 7 | Build attempts | One gateway attempt per build: `query_id = build:<group>:<inputs_digest>`; opened before the container starts, closed after it stops (before the safe copy). A **new fifth limit, `max_cost_per_build_usd`.** Build spend counts toward the day and run totals. A failed build commits nothing and its calls stay charged; at most 3 retries per group, then `build_failed`, which is resumable. A bounded call or drift during a build follows the normal rules | Task 1; Task 3 (limits) | ST-20, B-19 |
| 8 | Plan A `mergeInto` | Checked against the code: **a map keyed by the merged-away competency id**, whose value is `oneOf` a string id or a fixed `{to, fold}` object, where `fold` is a title-to-title map. Revisions 10 and 11 were describing the same shape. **Topic-title keys** must match `^\S(.*\S)?$`; all 4,868 current titles do | Plan A | H-2i (extended), **H-2j** |
| 9 | Kit digest | **Exactly:** re-hash from disk every file listed in the installed distribution's `RECORD` (excluding `RECORD`, `*.pyc` and `__pycache__`). Build sorted `[path, sha256]` pairs (POSIX paths relative to site-packages), and hash `JCS({"t": "opskit/kit/1", "version", "files"})`. The published release digest is this value from a clean install | Task 3, preflight | PL-8 |

## Assumptions and open questions

1. **Per-container networks and listeners** assume the runtime allows one internal network per container, with the gateway listening on each. That's standard in Docker and Podman, but it's confirmed under U9.
2. **`openat2`** is Linux 5.6 or later. Elsewhere, the stop-then-read-only copy is the primary protection, and `openat` with `fstat` is the fallback.
3. **The limits** (`max_build_seconds` 1800, 3 build retries, 2 GB of build output) are proposed defaults.
4. **The release digest** must be published (U4).

## Unchanged

- The resource verification pass.
- The provider compatibility checks.
- U1, U3–U9 and R1–R5.
- **No implementation without explicit approval.**
