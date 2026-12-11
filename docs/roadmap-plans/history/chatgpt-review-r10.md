# ChatGPT's review of revision 10

*11 Dec 2026, new chat "Career Direction Audit (8)" (continued from (7)). This is a summary; ChatGPT also wrote a revision 11 brief.*

## What it resolved

- **B3** (the loopback versus container test split) and **B5** (the two cost flags) are resolved.
- **Resolved:**
  - P1 (day 1 needs SEALED(0));
  - P4 (the trust zones and mounts);
  - P7 (the FORWARDING wording);
  - P10 (`final: true`);
  - P11 (`after_record_sha256`);
  - the latent fault activating once;
  - Investigation precedence;
  - Plan A's recursive validation direction.
- **Resolved in principle:**
  - B1 (the preflight before genesis, structurally);
  - P2 (append-first close);
  - P8 (the stable fingerprint);
  - P12 (the registry check; it doesn't replace runtime tests).

## Still open: revision 11 brief

1. **Preflight trust:** who controls key L, what its signature attests, the report's binding to the run, kit version and fingerprint, and anti-replay (a report reused across runs, or swapped between verification and genesis). Whether the executing kit version must match the report's.
2. **State recovery for every crash boundary:**
   - before the version directory is created;
   - during its creation;
   - after the fsync but before `state_committed`;
   - after `state_committed` but before the `run.db` update;
   - after the `run.db` update;
   - between the learner, fault and latent groups.

   **The ledger is authoritative;** `run.db` is reconciled to it. Resume from the last committed version and **never re-apply committed operations.** Define the exact order of `day_started`, the state commits, `day_resumed` and `day_voided`, and which version each records. Add crash tests for a partly applied multi-step day.
3. **Decision support:**
   - the signal must satisfy `start ≤ signal_day ≤ decision_day` and `decision_day − signal_day ≤ 2`;
   - **with an incident:** at least one *cited* signal must be the incident's in-scope linked signal, or overlap the scope independently;
   - **tests:** a future-dated signal; a signal more than two days old; an unrelated signal in a relevant incident; a cited signal that overlaps on its own.
4. **The kit version is an explicit fingerprint input,** and the report is bound to the run (no reuse across runs).
5. **Close recovery from a partial append:** truncate an incomplete trailing record; never duplicate one; exactly one `run_closed`; a deterministic `head-29`. Add a partial-append test.
6. **Journal:** define the base of `jseq` (0 or 1) and the matching ownership equation.
7. **Container and test profile:**
   - `/tmp` is an ephemeral tmpfs exception, not a persistent volume;
   - which device nodes are expected, and which device access is denied;
   - the actual runtime behaviour of `--ipc none`, with the runtime version;
   - who controls `OPSKIT_TEST`, and how a learner is prevented from setting it in a real run;
   - **attempt token:** bound to the run, container and attempt; expiry and revocation; treated as a secret (never logged or shown in output). Tests: reuse across runs, and leakage through adapter output.
8. **State and derived-artefact integrity:**
   - a canonical manifest schema and serialisation;
   - safe-copy rules for `/out/build` (reject symlinks, path traversal, special files, unexpected files, oversize output);
   - whether `latent_activated` and the latent state commit form one transaction.
9. **Investigation:** what exactly counts as a wrong-category diagnosis (must it be related to the fault?).
10. **Plan A schema:** dynamic map keys (target ids under `treeEdit` and the like) must use `patternProperties`, not `additionalProperties: false`. Extend H-2f to accept valid dynamic keys and reject invalid ones. Keep unknown targets separate from schema errors.
11. **A failed later preflight** blocks the next day until a passing one is recorded.

**Deliverables asked for:**
- a concise log mapping each correction to its section and tests;
- the verbatim excerpts;
- unresolved questions;
- a traceability check;
- a statement that nothing was implemented.

**Then stop for review and explicit approval.**

**Gates ChatGPT set:**
1. Specification corrections (the list above).
2. Static and unit tests.
3. Container and security tests.
4. The full-stack end-to-end run.

None has been demonstrated, because no test has run.
