# ChatGPT's review of revision 12

*11 Dec 2026, chat "Career Direction Audit (8)". This is a summary; ChatGPT also wrote a revision 13 brief.*

**Verdict:** "R12 is the strongest revision so far."
- **Plan A:** conditionally approved at specification level.
- **Plan B:** architecture conditionally approved, with four blockers left.
- **Implementation:** not approved.

ChatGPT recommends that **revision 13 be the last focused specification round.** After that, the milestone is an implementation-readiness review against the real repository, then a separately authorised test plan: "Do not let a long sequence of increasingly polished specifications substitute for runtime evidence."

## Revision 11 findings resolved by revision 12

- **Resolved:**
  - the torn tail versus corruption;
  - multi-call capabilities;
  - container identity (dedicated listeners);
  - rerun from VOIDED;
  - empty groups;
  - the `mergeInto` schema;
  - title keys.
- **Substantially resolved:** the safe-copy race (stop, then copy, plus `openat` and `fstat`); build attempts and spend.
- **Mostly resolved:** the digests (B2 below) and the kit digest (B1 below).

## Revision 13 blockers

1. **The kit digest's completeness:** a `RECORD`-based digest misses unlisted files and a tampered `RECORD`. It must check the installed inventory against the clean release's file set, rejecting unexpected, missing or unlisted package files, including metadata and startup files.
2. **The manifest's `"t"` (my inconsistency):** the manifest has `format` but no `"t"`, yet I said every digest object carries `"t"`. Add `"t"`, or define a typed hashing wrapper.
3. **Build retries (my inconsistency):** I wrote "at most 3 retries", but the test shows 3 attempts in total, and the resumable `build_failed` might reset the count. **ChatGPT recommends:** 3 attempts in total per group per day attempt, counted from durable records, never reset on resume; after that, an explicit recovery policy.
4. **Sequence numbers:** concurrent calls, atomic validation and reservation; whether a rejected, timed-out or failed call uses up its number; a lost response (the call succeeded but the client didn't hear back); retries without duplicate provider execution or duplicate billing.

## Small checks

- In-flight calls when a query capability expires.
- Build spend for calls reserved but never forwarded.
- A crash between moving the torn tail aside and truncating it.
- Reject duplicate manifest paths and duplicate JSON keys.
- Validate both the keys and the values of `mergeInto.fold`.

**Nothing has been executed.** ST-14, ST-18, ST-20, B-17, B-18 and L-5 are specified, not passed.
