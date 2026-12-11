# Revision 8: targeted corrections after the revision 7 review

*11 Dec 2026. Specification only. Nothing is implemented, no repository file is changed, and nothing is committed, pushed or deployed. **No test has run.***

**What was executed this round:**
- read-only reads of the curriculum data (the `full.extraHours` fields, the P3 brief);
- one script that re-adds every FR scenario total (all 10 match);
- two web searches of provider usage-API documentation.

**Everything else is specification text.** The amendments are made **in place** in `plan-B-m3-simulator-kit.md` (now labelled revision 8) and `resource-practical-audit.md` (revision 8). No old rule is left beside a new one.

## Corrections to my own revision 7 (found when re-reading the plan text)

1. **Revision 7 listed ledger event kinds that don't exist** (`tick`, `fault_injected`, …). The real kinds are those in Plan B Task 6. The complete list of OPEN-day learner kinds is now stated there.
2. **Revision 7 said the "kit key" signs heads.** The **learner key L** signs `head-NN.json`, and the partner P records it (Task 9, row 6).
3. **Revision 7's drift retry** ("seal the voided day; retry as day `N.r1` with a separate retry key") **contradicted revision 6's DR-1**, which reruns the same day with the same key. Revision 8 sets one rule (section C).
4. **Task 6 step 3.2 compared the day key's `after_head` with the *current* ledger head.** That would refuse every resume and every rerun after a void. It now compares with the **sealed head of N−1**.
5. **Task 7's `decided` row still said "the Decision cap of 5 still applies"**, which contradicted revision 6's removal of the cap. Fixed.
6. **Revision 7 said four of the five preparation links add 0 h.** Wrong on the evidence: see section E.

## Amendment matrix

| Item | Amendment | Plan section | Tests |
|---|---|---|---|
| **A. Pending events** | Commands that arrive when their day isn't OPEN are **refused** and appended to a separate, hash-chained `runs/refused.jsonl`. They're never applied, imported or scored; the learner re-enters one in the next OPEN day if it still matters. The journal's head is written into each `day_sealed`, so it's anchored in the partner-recorded chain. A journal is used instead of day N+1's log because N+1 doesn't exist until its key is released | Task 6, state machine | SEAL-9, SEAL-12 |
| **A. Concurrency** | A single writer: an exclusive OS lock (`runs/ledger.lock`) covers the state check, the append, the fsync and the state update in one critical section. Sealing sets SEALING, appends a deterministic `day_sealed`, sets SEALED and releases the lock, then writes the head atomically. Crash recovery at each step gives one identical head | Task 6, ledger and sealing | SEAL-7 (crash at 4 points), SEAL-11 (8 concurrent writers plus a kill), SEAL-10 |
| **A. Equivocation threat model** | **Covered:** two different signed heads presented to the partner for one day make the run INVALID. **Not covered:** an alternative head never shown to the partner. **The guarantee:** the scored chain is exactly the partner-recorded chain, because only it can obtain the next key and pass `verify` | Task 6; Task 9 | SEAL-8, P-13 |
| **B. Cost bound** | No byte counts or local tokenisation, and no 1.25 multiplier. The bound is **the provider's own token count** of the full request (system prompt, messages, tool schemas) plus the **required output cap**, which must be documented to cover reasoning tokens. Input is priced at the highest of the base, cache-write and cache-read rates. Only **supported request types** are forwarded; images, audio, files, batch, fine-tuning, hosted tools billed per use, and unknown billing fields are **refused**. A model without an exact price row is refused (no fallback rate) | Task 3, gateway | GW-3, GW-5, GW-7 |
| **B. Reservations and limits** | The gateway reserves the bound **before** forwarding, in one serialised transaction, against four committed limits: per call, per query, per day and per run. Concurrent calls can't jointly exceed one | Task 3; Task 6 step 5 | GW-6, B-1, B-2 |
| **B. Classes** | `verified-usage` (usage in that call's own response), `bounded` (forwarded, no usage; charged at its bound), `unknown` (spend with no gateway record, i.e. external spend; INVALID). **A class is final once its day is sealed** | Task 3 | GW-2, GW-9 |
| **B. Continuing after a bounded call** | `ops cost accept-bounded QUERY --reason`. It needs the gateway record, and the call stays `bounded`, charged at its bound. At most 3 per day and 10% of the day budget; beyond that, the day can't continue. `accept-ceiling` and `reconcile --usage-file` are **removed** | Task 6 step 5 | GW-8, SEAL-5 |
| **B. Reconciliation** | **Per-call request-ID matching is withdrawn.** Anthropic's and OpenAI's usage exports are aggregated (buckets of at least 1 minute, by key and model; no per-request rows; checked today). `ops cost check` compares gateway and export totals per minute, key and model. An export above the gateway is external spend, which makes the run INVALID; below it is `export_lag`. **It never changes a class** | Task 3; Task 6 | CK-1..CK-4 |
| **B. Pricing** | USD only; a unit per price row; one pricing version per run; taxes and fees excluded and stated; a provider price change mid-run doesn't rewrite costs | Task 3 | — |
| **B. Keys** | A dedicated per-run key, restricted where the provider supports it, shared with nothing, **revoked after the run** (`key_revoked` event) | Task 3 | — |
| **C. Drift sequencing** | A void happens in RUNNING(N): `day_voided` is appended and the results are kept in `voided/N-k/`. **The rerun is inside the same day slot, with the same key** (it binds the sealed head of N−1, which hasn't changed), on a fresh traffic draw `sha256(traffic_seed ‖ N ‖ k)`. Day N+1 can't start before N is sealed. Between attempts only model fields may change; a changed model needs a learner-signed `manifest-NN-k.json` **recorded by the partner** before the rerun. Scoring uses only the completed attempt; the voided one is reported separately. A second drift makes the run INVALID | Task 6; Task 9 rows 8, 8a, 8b | DR-1, DR-2, DR-5, DR-6, P-14, P-15 |
| **C. Declared model change** | In OPEN(N), recorded in head-N, which the partner records before releasing day N+1's key. So it's anchored before use, and it's scored as its own segment | Task 6 | DR-7, P-15 |
| **D. FR-9** | Full criterion-by-criterion rubric anchors (Task 7). FR-9's Decision 12 = evidence 3 + risk 3 + proportionality 3 + containment 2 + rationale 1, set against the baseline 12 = 4 + 2 + 2 + 2 + 2 (Task 10). A **support rule** separates a justified stop from abandonment: every decision must cite a ledger signal (`--evidence-ref`), and at `score` it counts only if the signal is on or after `start` and no more than 2 days old. New **FR-10** (abandonment, citing a stale pre-start alert): Decision 0, H3 fails, 47 | Task 7 (`decided`, rubric anchors, the `decide` command); Task 10 | SR-15, SR-16, FR-9, FR-10 |
| **E. Workload** | The text-matching rule is replaced by `included_in_core_hours: true \| false \| unverified` with `inclusion_evidence`. Applied to all five links using the curriculum's own `full.extraHours` | Audit section 6 | — (data review) |
| **E. Schema** | Adds `verification_scope` (outline, assignment instructions, lab or notebook, rubric, submission requirements). `inspected` requires more than an outline. Adds `included_in_core_hours`, `inclusion_evidence`, `delta_hours_floor`, `reuse`, `new_work`, `evidence_required` and `assessed_independently`. `officially_required` and `roadmap_status` stay independent | Audit section 5 | Plan A validation (when R1 is tasked) |
| **E. Reuse rules** | For each link: what the course artefact may be reused for, the new work required, the evidence, and the outcomes the evaluator assesses independently | Audit section 6 | — |

## The five links: workload and outcomes

| Link | Prepares | Doesn't prepare | `included_in_core_hours` | Additional hours | Verification |
|---|---|---|---|---|---|
| Intro to evals | EV-03 O2, O3 | O4–O6 | unverified (`extraHours: 1` conflicts with "whole course used") | to verify (at most 1 h) | described; scope: outline |
| MCP intro | AI-26 O1 | O2–O4 | unverified (no effort data) | to verify | described; scope: outline |
| Governing AI Agents labs | GV-15 O2, O4 | O1, O3, O5, O6 | **true** (labs named; `extraHours: 0`) | 0 | described; scope: outline |
| LangChain "Build a Benchmark" | EV-10 O1, O5 | O2–O4, O6 | **false** (EV-10 uses Module 1 and 2.3 only) | at least 4 h, plus the capstone (to verify) | described; scope: outline |
| Ambient Agents | P3 O3, O4 | P3 O1, O2, O5 | **false** (the brief says reference, not template) | to verify | described; scope: outline |

**Figure 2 is therefore "at least 4 h, plus four items to verify".** It isn't a number yet, and it won't be shown as one.

## Provider reconciliation compatibility

| Provider | Per-request rows in the usage export | Aggregate granularity | Token-count endpoint | Output cap covers reasoning | Enabled? |
|---|---|---|---|---|---|
| Anthropic | **No** (checked) | At least 1 min, by key and model | Believed yes | Believed yes | Not until the last two columns are verified |
| OpenAI | **No** (checked) | At least 1 min, by key and model, with request counts | Believed yes (Responses API) | Believed yes | Not until the last two columns are verified |
| P2's embedding and reranker providers | Unknown | Unknown | Unknown | n/a | Not until P2 is inspected |

## Tiered readiness

- **Plan A, Tasks 0–4:** unchanged. Ready conditionally, subject to the user's decisions.
- **Plan A, Tasks 5–7:** unchanged since revision 6, awaiting your acceptance.
- **Plan A, the resource-practice task:** not yet tasked (R1 is approved in principle; this round fixes its schema). It needs the verification pass (opening each item) before R3.
- **Plan B, loopback components:** conditional, as before.
- **Plan B, runner and protocol (Tasks 6, 7, 9, 10):** specified as above; awaiting your review of the pasted sections.
- **Plan B, the gateway's live provider use:** **blocked.** It needs the provider compatibility checks above, U8 (an external spend control), and P2's provider list.
- **Container work:** blocked on U9.
- **A real P2 run:** not approved.

## Decisions still needing Mahmood's explicit approval

U1, U3 (now with the rubric anchors, the support rule and FR-10), U4, U5, U6, U7, **U8 (not unblocked; the internal limits never replace a provider-side spend limit or prepaid credit)**, U9, and R1–R5 (R3 is conditional on the verification pass).

## Unverified, carried forward

- The provider token-count endpoints and output-cap semantics.
- P2's SDKs and providers.
- Every effort figure marked "to verify".
- All of revision 5's open list.
- **No test in this document has been executed.**
