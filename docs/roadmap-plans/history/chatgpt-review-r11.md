# ChatGPT's review of revision 11

*11 Dec 2026, chat "Career Direction Audit (8)". This is a summary; ChatGPT also wrote a revision 12 brief.*

**Verdict:** conditionally approved **as a specification direction**; implementation is **not** approved. "R11 is close."

## Approved in principle

- **Preflight trust:** re-execution at accept, binding to the run, the release-digest anchor.
- Host-owned simulation state.
- Container isolation and lifetime (day-attempt and build containers).
- Test-package separation.
- Decision support (signal dates, incident evidence).
- Investigation scoring.
- Journal numbering.
- Latent-activation recovery.
- **Plan A:** fixed-shape objects versus dynamic maps.

## Revision 12 must fix

1. **Torn tail (my error):** only a **missing trailing newline** is an incomplete append, to be quarantined and truncated. A **complete, newline-terminated** final line that fails its JSON parse, hash or `prev` check is **corruption, so the run is INVALID** and the line is never silently removed. Keep SEAL-16 and add a test that corrupts the final line.
2. **Attempt token:** "single use" contradicts the many calls one query or build makes. **The fix:** one capability per logical attempt, allowing many calls; optional per-request nonces or replay protection; expiry and renewal for long builds (the 120 s limit); **container identity not based on a spoofable source IP**; how a build attempt's model and embedding calls are charged; failed and retried builds.
3. **Safe-copy race:** `lstat` followed by `O_NOFOLLOW` is still racy. **Preferred:** stop the build container and make its output immutable before copying (or use `openat2`, descriptor-relative traversal and `fstat`). **The manifest excludes itself** from its file list, its schema is validated, the host recomputes the list, and permissions are normalised. **Tests:** a file replaced during traversal, hard links, invalid UTF-8 names, special files.
4. **Canonical digests:** define `derived_digest`, `manifest_digest` and `inputs_digest`. Use a JCS object with a schema version and domain separation (including the parent), hashed over its exact UTF-8 bytes; the digest encoding (hex or raw) must be explicit.
5. **The day-attempt state machine:** a rerun starts from VOIDED(N). Specify `day_attempt` as monotonic, persisted; multiple voids; a rerun before `traffic_started`; spend from voided attempts kept and included in the final reconciliation. Update the acceptance rules, registry and tests (ST-11 with several voids and calls).
6. **Empty groups:** an explicit skip rule, or a group-completion event, so recovery doesn't loop on an empty group. **Tests:** all groups empty; learner and fault empty with a latent group due.
7. **Build-container attempts:** creation and closure, multiple calls, budget, failure and retry accounting, and the link to the state group.
8. **Plan A:** check that the `mergeInto` schema matches its data shape. In the code it's a map keyed by competency id, whose value is either an id or `{to, fold}`. Topic-title keys must reject empty or whitespace-only titles.
9. **Kit digest:** define exactly how it's computed from the wheel's files.

## Readiness

- **Not ready:** derived-artefact integrity, the gateway capability model, the ledger tail rule.
- **Near-ready:** state-group recovery.
- **Full implementation handoff:** not approved.
