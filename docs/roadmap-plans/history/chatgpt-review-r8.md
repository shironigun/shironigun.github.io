# ChatGPT's review of revision 8

*11 Dec 2026, chat "Career Direction Audit (7)". This is a summary for revision 9, not a verbatim copy.*

**Verdict:** materially stronger than revision 7, but **not ready for implementation approval**. The overall architecture holds. What's weak now is the precision of the boundaries between parts: host and container, runner and gateway, ledger and refused journal, learner and partner, evidence and score.

## P0 blockers

1. **The container mounts a writable `/run`,** which may expose signing keys, day keys, partner and fault secrets, and the authoritative ledger. **Fix:** split storage into trust zones; signing and ledger writes happen on the host only; the adapter gets allowlisted read-only inputs and a controlled output path.
2. **Gateway durability.** Fix: a durable lifecycle of RECEIVED → RESERVED → FORWARDING (persisted before sending) → RESPONSE → USAGE_RECORDED (fsync) → RETURNED. Recovery must distinguish four cases:
   - definitely not forwarded;
   - forwarded with the response known;
   - forwarded with the response unknown;
   - returned, but the runner didn't commit.
3. **Two reservation ledgers** (the runner's and the gateway's). **Fix:** one authority. The gateway owns spend reservations; the runner owns workflow state; recovery reconciles them explicitly.
4. **The refused journal and the seal aren't proven atomic.** **Fix:** one serialisation boundary covering state validation, the ledger append, the journal append, the transition and the journal head in `day_sealed`.
5. **The final journal head and `verify` aren't anchored with the partner after SEALED(28).** Fix: commit them in the protocol (for example, through the reveal or a final record).
6. **The P-11 contradiction:** a missing intermediate partner record can't give a "VALID" run, because the next key couldn't have been issued. **Fix:**
   - a missing intermediate record breaks the external chain;
   - a missing final record follows a separately defined rule;
   - a self-sealed run is always honour system.

## P1

- **Separate identifiers:** `query_id`, `attempt_id`, `gateway_call_id` and `provider_request_id`, with `idem_key` only as the logical key. A query's cost is the sum of all its physical calls.
- **A formal aggregate reconciliation:**
  - bucket alignment and time zone;
  - the fields compared per provider;
  - tolerance;
  - a waiting period;
  - a final checkpoint **before the run is declared verified**;
  - missing exports;
  - late corrections.

  Use `external_spend_suspected` rather than calling a discrepancy proven external spend.
- **An over-ceiling breach is a permanent integrity event.** Raising the ceiling can't clear it retroactively.
- **Key custody:** who has access to the key, and how its revocation is confirmed.
- **Fault-specific containment:** `fault_id`, activation, the containment event, the effective day, the verification run and the scope. Impact is computed per fault.
- **Release-to-gate binding:** a release is tied to the state hash after the last change, the gate run, the suites, the tenant and the decision id. The same applies to containment verification.
- **Evidence relevance**, for both diagnoses and decisions: the evidence exists, falls in the window, and relates to the tenant, system or fault. Whether it actually supports the conclusion is scored by a human.
- **A complete event registry:** for every command, the state it's accepted in, the event kind, the payload schema, whether it changes state, whether it's scored, and whether it's in the signed head. Two specifics:
  - `verify_failed` is missing from the kinds;
  - learner-authored and kit-authored `remediation` events need separate names.
- **Threshold semantics, versioned and committed:** p95 and minimum sample size, window boundaries, missing data, slice aggregation, whether disclosure is cumulative, whether bounded costs count in cost per answer, and whether a missing access result fails closed.
- **A full preflight fingerprint:** runtime config, mounts, corpus and P2 digests, the gateway binary and config, the allowlist, pricing, the adapter and RPC versions, and the environment.
- **Egress:** use the IANA special-purpose registry; TLS and SNI checks; a strict host and API-route allowlist. The gateway must never become an open proxy.
- **A containerised end-to-end test** (the real image, RPC, mounts, proxy, a fake gateway and a fake P2) that proves the adapter can't read protected files or bypass the boundary.
- **Drift:** model identity comes only from the gateway; attempt ids go everywhere; the voided archive keeps its calls, costs and model ids.

## Plan A

- **The canonical calculation is approved** (1,794 + 325 + 76 + 27 = 2,222).
- **Define every override operation the schema allows.** Can overrides add or remove *projects*? Each operation needs a reconciliation term or an explicit prohibition.
- **Add H-2e** (a competency and a project changed together) **and H-2f** (an unsupported or nonexistent target fails without partially changing anything).

## Resource layer

- **The counts are wrong.** The project-bearing resources split **5 prepares** (4 new and 1 already in P3) **+ 12 optional + 2 excluded = 19**. I wrote 11 optional. The 73-row dataset must be the single source of every total.
- **Approve the architecture, not the data.** All five links stay candidates until the verification pass.
- **`extraHours: 0` alone doesn't prove inclusion.** Make `inclusion_evidence` structured: the competency use, the effort field, and the item.
- **Hours:** `delta_hours`, `delta_hours_floor` and `hours_status` (`verified`, `minimum-only` or `unverified`). Figure 2 is a lower-bound statement, and a null is never summed as 0.
- **Access is set per item:** free, free login, paid practical work, paid certificate or graded work, or enrolment only. The UI says what can be done without paying.
- **New validation rule:** every `prepares` entry must name at least one roadmap deliverable that is still independently required.
- **The appendix wasn't sent,** so ChatGPT couldn't verify the 73-row classification.

## Decisions (ChatGPT's recommendations, not approvals)

- **R1:** approve.
- **R2:** no tracking.
- **R3:** conditional, as candidates only.
- **R4: reject the wording as written.** "Unlisted" doesn't mean private, and the location is still disclosed to the provider. Verify the alternatives, or treat the final project as incompatible with the privacy rule.
- **R5:** decide separately from the ecosystem work; fix the authoritative source, not generated output.

**Next, per ChatGPT:** a targeted revision 9 on the blockers, with no broad redesign. No repository change, test, commit, push or deploy is authorised.
