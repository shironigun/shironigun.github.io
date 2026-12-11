# ChatGPT's review of revision 13, and revision 13.1

*11 Dec 2026, chat "Career Direction Audit (8)".*

**Verdict:** "Substantially approved."
- **Plan A:** conditionally approved.
- **Plan B:** architecture approved in principle.
- **No further broad specification revision.** The next milestone is **a repository implementation-readiness review**.
- **Implementation is not authorised.**

## Its three conditions, folded in as revision 13.1 (in place; not yet sent back)

1. **The build count key:** attempts are counted by `(run_id, day, day_attempt, group)`; `inputs_digest` is stored but **not** part of the key, so changing the inputs can't reset the limit. ST-21 is extended.
2. **Path uniqueness (my error):** JSON Schema `uniqueItems` compares whole elements, so it can't enforce unique paths. There's now an explicit semantic check: duplicate keys, then the schema, then exact duplicates, then NFC duplicates, then the comparison. The same rules apply to the host walk. ST-22 now includes two entries for the same path with different sizes and hashes.
3. **The runtime trust boundary:** the base interpreter and its standard library are **declared trusted host dependencies, outside the kit digest.** Preflight fingerprints the exact version, implementation, build info and interpreter binary hash. `sys.path` is the stdlib directories plus the venv's `site-packages`. The report states what the digest does and doesn't cover.

## R4 caveat, added to the audit and to memory

The placeholder location applies to a location stated **inside the project or video**. If a platform asks for actual residence (eligibility, access, payment, identity), don't give a false one.

## Already resolved per ChatGPT

- the kit inventory;
- the manifest `"t"` field;
- sequence semantics;
- expiry;
- NOT_SENT accounting;
- torn-tail quarantine;
- duplicate keys;
- `fold` validation.

## Next, per ChatGPT

**An implementation-readiness review against the actual repository:**
- map every normative requirement to a real module, function or test;
- list dependencies (U4, U9);
- keep resource verification separate;
- no implementation until that review is approved.

**Note:** Plan B's kit is a **new, separate repository** that doesn't exist yet. Only Plan A can be checked against existing code (this portfolio repo).
