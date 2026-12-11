# Revision 13: final focused corrections after the revision 12 review

*11 Dec 2026. Specification only. **No implementation, no test run, no repository change, no commit, push or deploy.***

**What was executed this round (read-only):**
- the traceability check: 34 registry kinds, each with a writer and referenced outside the registry; every referenced test id defined; none of the replaced wording left;
- the FR totals re-added (10 of 10).

## Mahmood's decision since revision 12

**R4 decided:** where a course requires a location (the CS50 final-project videos), **state an arbitrary location that isn't where he's based** (for example "Reykjavík, Iceland"). The CS50 final projects **stay optional extensions**. Revision 9's exclusion rule and revision 8's "keep unlisted" wording are withdrawn. (Resource audit, section 4 item 1, and the R4 row.)

## Amendments

| # | Brief item | Amendment | Tests |
|---|---|---|---|
| 1 | Kit integrity | **The inventory is the filesystem, not `RECORD`:** a dedicated venv, walked in full (every file under `site-packages`, including dependencies, `.dist-info`, `.pth`, plus the launcher and `pyvenv.cfg`), hashed from disk. Only `__pycache__` is excluded, which is safe because the launcher runs `python -I -S -X pycache_prefix=<kit-home>/pycache` with an explicit `sys.path`: **no `.pth` or `sitecustomize` runs, and no in-tree `.pyc` is ever read.** Each release publishes the **full expected inventory** per platform and Python version, as well as the digest. Preflight names every unexpected, missing or changed file. Digest type `opskit/kit/2` | PL-10 |
| 2 | Manifest `"t"` | The derived manifest now carries `"t": "opskit/derived-manifest/1"` instead of `"format"`. **Every hashed object has a `"t"` field, without exception** | (digest contract) |
| 3 | Build limit | **3 attempts in total** (the first try plus 2 retries) per `(day, day_attempt, group)`. The count comes from durable `gateway.db` rows (`query_id = build:<N>:<day_attempt>:<group>:<inputs_digest>`), so **a crash or a resume never resets it.** After the third failure, `build_failed` (a new registry kind) is written, `ops day N` refuses, and **there is no reset**: the run ends **INCOMPLETE**. Accepting a bounded build call only clears the stop; it doesn't change the count. A rerun after a void counts afresh under the new `day_attempt` | ST-21 |
| 4 | Sequence numbers | **Calls are serialised per attempt** (a concurrent call gets `busy`, which consumes nothing). The gateway accepts only `seq = last + 1`, **checking it and reserving in one transaction that writes the call row; the row consumes the number.** Rejections before the row consume nothing. **Lost response:** resending the last `seq` returns the **stored response** (RESPONDED or RETURNED) or `outcome_unknown` (FORWARDING, so the call stays bounded), and **never calls the provider again.** An older `seq` is refused | B-17 (revised), B-20..B-23 |
| 5a | In-flight call at expiry | It finishes and is recorded and charged; expiry only stops new calls | B-19 context |
| 5b | NOT_SENT spend | The reservation is released and the cost is **0**; the row is kept for audit and excluded from spend and reconciliation totals (builds included) | B-8 |
| 5c | Crash during quarantine | The order is quarantine (write and fsync), then truncate. On restart, byte-identical torn content already quarantined (compared by sha256) means truncating only, so recovery is idempotent | L-6 |
| 5d | Duplicates | The manifest parser **rejects duplicate JSON keys.** The schema has `uniqueItems` on `path`, and the walk refuses names equal after NFC normalisation | ST-22 |
| 5e | `mergeInto.fold` | **Both keys and values** are checked against the topic-title pattern; existence is a separate semantic check (`applyOverrides` already reports a missing fold topic) | H-2k (Plan A) |

## Assumptions

- Each supported platform and Python version gets its own published inventory.
- The `-S` launcher requires the kit to set its own `sys.path` (planned in Task 3).
- **U4** (a public kit repository, to publish inventories) and **U9** (the container runtime) are still open.

## Status

- Plan A: conditionally approved.
- Plan B: architecture conditionally approved; these were the four remaining blockers.
- **No implementation without explicit approval.**
- **Per your review, this is meant to be the last specification round.** The next step would be an implementation-readiness review against the real repository.
