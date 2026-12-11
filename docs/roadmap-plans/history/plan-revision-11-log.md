# Revision 11: focused corrections after the revision 10 review

*11 Dec 2026. Specification only. **No implementation, no test run, no repository change, no commit, push or deploy.***

**What was executed this round (read-only):**
- the traceability check: 33 registry kinds, each with a writer and referenced outside the registry; every referenced test id defined;
- the FR totals re-added (10 of 10);
- a check that the Plan A key patterns match every real id in the curriculum: 89 competencies, P1–P5 and 558 resources, with no mismatch.

## Amendments

| # | Brief item | Amendment | Section | Tests |
|---|---|---|---|---|
| 1 | Preflight trust and replay | **`accept` re-executes every check itself,** inside the run lock, in the same critical section as genesis. The bootstrap report is only a convenience and never trusted alone. **The L signature attests authorship, not honesty:** the learner controls L, made by `ops init` and kept in the keys zone, never mounted. Honesty comes from re-execution, plus the partner's check. **Binding:** the report and genesis carry `run_id` and `request_sha256`, so another run's report is refused. Swapping the report between check and genesis doesn't matter, because acceptance uses its own result | Task 3, preflight lifecycle step 2 | PL-6, PL-7 |
| 4 | Kit binding | `kit_version` **and the installed kit's code digest** are fingerprint inputs. `accept` refuses a different executing kit. In a partner run, the request carries the kit digest, and the partner checks it against the **published release digest** before `ack`. A self-sealed run can't detect a modified kit, so it's honour system | Task 3 (fingerprint; lifecycle) | PL-8 |
| 11 | Failed later preflight | It sets `preflight_ok = false` and blocks `ops day` until a passing preflight; it never replaces the last passing fingerprint | Task 3, lifecycle step 5 | PL-9 |
| 2 | State recovery | **Content-addressed versions** (`state/v-<digest>`), with JCS canonical hashing. **A group commit** is: tmp write → fsync → rename → fsync → **`state_committed` (the commit point)** → `run.db` update. **The day-start transaction:** `day_started(pre_version)` → learner group → fault group → [`latent_activated` + latent group, one logical step] → `traffic_started(version)`. **Recovery:** truncate a torn tail; delete `tmp-*`; keep verified uncommitted `v-*` for reuse; reconcile `run.db` from the ledger; resume at the first group without `state_committed`. **A committed group is never applied again.** After `traffic_started`, only `day_resumed(version)`. A rerun restores the same `pre_version`; content addressing reuses the directories; events carry `day_attempt` | Task 1 (simulation state) | ST-6..ST-11 |
| 3 | Decision support | `start ≤ signal_day ≤ decision_day` and `decision_day − signal_day ≤ 2`. **With an incident:** a cited signal must be the *establishing* (in-scope) signal, or overlap the scope on its own; belonging to the incident isn't enough | Task 7 (`decided`) | SR-27..SR-30 |
| 5 | Close: partial append | **Torn-tail rule for the ledger and the journal:** only the last line can be torn (no newline, a parse error, or a hash or prev failure). It's moved to `ledger.torn-<n>` and truncated. Any earlier invalid line is corruption, so the run is INVALID. A retried close appends exactly one `run_closed` | Task 6 (ledger) | SEAL-16, L-4 |
| 6 | Journal numbering | **`jseq` is zero-based;** a commitment of length `L` covers entries `0..L−1`; the owner is the first commitment with `len ≥ j+1` | Task 6 | SEAL-13 |
| 7 | Container and test profile | **Four classes of writable area:** no persistent writable mount; ephemeral `/out` and `/tmp`; the runtime's default device nodes only, with `mknod` removed by `cap-drop ALL` and the default device cgroup; `/proc` and `/sys` read-only. `--ipc none` (Docker API 1.32+, Podman `--ipc=none`); **preflight verifies `/dev/shm` is absent**, with no fallback. **The test profile** lives in a separate `opskit_testing` package with its own entry point, **not shipped in the release wheel**; `ops` never reads `OPSKIT_TEST`. **The token** is bound to `(run, container, attempt)`; expires on close or after 120 s; single use; stored and logged only as a hash; redacted from RPC logs; the answer and `/out` are scanned for a leak, which marks the attempt `lost` | Task 3 | SB-8, EG-11, B-15, B-16 |
| 8 | Artefact integrity | Derived `manifest.json` in canonical JSON (format, inputs, files sorted by path), **recomputed by the host.** **Safe copy:** `lstat` only; refuse symlinks, hard links, devices, FIFOs, sockets, absolute or `..` paths, non-UTF-8 names, depth over 16, files outside `manifest.json` and `index/`, more than 100k files, a file over 512 MB, or over 2 GB in total. Copy with `O_NOFOLLOW` into a temporary directory, verify, rename. **`latent_activated` and the latent commit are one logical step** (item 2) | Task 1 | ST-12, ST-13, ST-8 |
| 9 | Investigation | **A wrong-category diagnosis** is on or after `start` and before `detect`, names neither the primary category nor `unknown`, and **its scope overlaps the primary fault's scope.** The same definition is used for `false_alarms`. FR-4's wrong diagnosis is stated to be in scope (its totals are unchanged) | Task 7 | SR-31, FR-4 |
| 10 | Plan A schema | **Fixed-shape objects** use `additionalProperties: false`. **Target-keyed maps** use `propertyNames` patterns plus a value schema: competencies `^[A-Z]{2}-\d{2}$`, projects `^P\d+$`, topic titles any non-empty string, resources `^[a-z0-9-]+$` (checked against every real id). **Missing targets are a separate semantic check** with its own prefix (`overrides target:` versus `overrides schema:`) | Plan A, override operations | H-2f (extended), H-2i |

**Added while preparing part 2:** the **container lifetime** wasn't defined. It's now **one fresh container per day attempt** (in-day caches are allowed and are not state), plus **a separate short-lived build container** per `build`. `/out` and `/tmp` exist per day attempt. CT-3, ST-4 and SB-8 are reworded to match. Task 3, writable-areas row.

## Unresolved questions for you

1. **Release digests:** PL-8 needs the kit's release digest **published** somewhere the partner can check (for example, the release notes of the public kit repository). That depends on U4 (a public kit repository).
2. **`--ipc none` compatibility** can only be confirmed once the container runtime is chosen (U9).
3. **The size limits** (2 GB of build output, 120 s token expiry, 100k files) are proposed defaults. Tell me if P2's index could be larger.

## Unchanged

- The resource verification pass.
- The provider compatibility checks.
- Decisions U1, U3–U9 and R1–R5.
- **No implementation without explicit approval.**
