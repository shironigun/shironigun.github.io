# Revision 6: amendment matrix, readiness and decisions

*11 Dec 2026. Plans amended in place:*
- *`plan-A-site-practice-tiers.md`, revision 6;*
- *`plan-B-m3-simulator-kit.md`, revision 6.*

*New: `resource-practical-audit.md`, the resource-practice layer. No implementation, no repository change, no commit, push or deploy. **No test has run.** The only things executed: read-only data scripts, a script check of the FR-9 total, and web research on 73 course pages (raw results in `research/`).*

## Amendment matrix

| # | Finding (reviewer) | Amendment | Section | Tests |
|---|---|---|---|---|
| **B1** | Ledger sealing contradiction | **A daily state machine:** KEYED → RUNNING → OPEN → SEALED. `day_completed` no longer signs anything. Learner events are accepted only in OPEN(N). **`ops seal N`** writes `day_sealed(N)` and emits the signed head, and the partner records **only sealed heads**. Events for a sealed day are refused; `ops day N+1` needs SEALED(N); day 0 is sealed after genesis; after SEALED(28), only `reveal`, `verify` and `score` run. The head artefact row changes to "after `day_sealed(N)`, `sealed: true`" | Plan B, Task 6 ("The daily state machine", step 9); Task 9, row 6 | **SEAL-1** (diagnosis, incident, containment, decision and release on day 10, then seal; the day-11 key verifies), **SEAL-2** to **SEAL-6** |
| **B2** | Cost reported by untrusted code | **A host-side model gateway** (kit code, trusted). The container has **no key and no route to providers**; all model, embedding and reranker calls go to `gateway:8080`. The gateway records the **provider-reported model and usage** in its own log, and prices it with the committed, versioned `pricing.json`. The runner reads cost only from the gateway; the adapter's `cost_usd` is ignored. **Three evidence classes:** `verified-usage`, `estimated`, `unknown`. "Verified" means provider-reported usage times the committed price table, **not the invoice**. **Reconciliation:** `cost reconcile` (a provider usage export, hashed) or `cost accept-ceiling` (with a reason). The run is INVALID if anything is left unreconciled. The external spend control (U8) still applies | Plan B: Global Constraints; Task 3 ("Model gateway", the Network and Credentials rows, preflight checks 10–11, SB-4); Task 6, step 5 | **GW-1** (the adapter says $0, the gateway logs $0.03: $0.03 is recorded), **GW-2**, **GW-3**, **GW-4** |
| **A1** | Archive kind `scores` against `review` | **`review` everywhere,** holding the whole mutable part (scores, notes, `scoredAt`). MG-4 is corrected, and a static test asserts the kinds are exactly `submission`, `draft` and `review` | Plan A, Task 5 (MG-4) | **MG-4**, LC-16 |
| **A2** | Exemptions too broad; IndexedDB writes missed | Exemptions are **specific to the file, operation and key** (the theme key in `theme.js`; `ROAM_KEY` in `RopeAgent.jsx`); a key that can't be resolved fails. The scan adds IndexedDB and Cache mutation methods (`put`, `add`, `delete`, `clear`, `addAll`) | Plan A, Task 5 (PATH-1 table and registry) | **PATH-1c** (a progress write in `theme.js` fails), **PATH-1d**, **PATH-1e** |
| **B3** | Tolerating nine drift events | **Fail-closed:** the provider-reported model comes from the gateway, and the **first** mismatch voids the day. Nothing is cached or scored; the results are kept in `voided/`. To resume: update `model_id`, rerun preflight, rerun the day with the same key (valid, because the day isn't sealed). **A second drift event makes the run INVALID** | Plan B, Task 1 (model identity) | **DR-1**, **DR-2** |
| **B4** | FR-9 early no-go cap | **The automatic cap of 5 is removed.** Decision is scored on a rubric: evidence 4, risk 3, proportionality 3, containment 3, rationale 2. The missing diagnosis is penalised only in Detection and Investigation. The cap of 10 for an uncorrected wrong diagnosis stays. **FR-9 recalculated:** 0 + 2 + 12 + 20 + 12 + 9 + 4 = **59**, a fail (rechecked by script). **Why that's appropriate:** the decision earns 12 of 15, but M3 is meant to show the full lifecycle, and the 35 points for Detection and Investigation reward diagnosis. A safe stop **with** later diagnosis passes (FR-2, 83) | Plan B, Task 7 (Decision row, SR-11); Task 10 (FR-9) | **SR-11** (no cap), **FR-9** |
| **New** | The resource-practice layer (your question) | **An evidence-based audit of 73 resources:** 19 project-bearing, 29 exercise-only, 8 quiz-only, 13 reading-only, 4 unverified. **No new roadmap project is justified.** 5 resource projects become **recommended preparation**, and 1 (Ambient Agents) is already integrated in P3. 11 are optional extensions; 2 are excluded (one paid at $4,500, one for enrolled students only). A proposed data model, `resource-practice.json` (never a prerequisite, never credit, never counted in hours, never replacing an exercise), plus findings on privacy (CS50 location disclosure), paywalls (DeepLearning.AI graded labs behind "free"), and 6 incorrect `full` summaries | `resource-practical-audit.md` | Validation rules listed there; **not yet tasked in Plan A (R1)** |

## Remaining contradictions found during this revision

None known. Checks made:
- every reference to the container's provider key or egress was aligned with the gateway (`OPSKIT_MODEL_KEY` no longer appears);
- the head artefact definition matches the sealing state machine;
- MG-4 matches the archive schema.

## Remaining unverified assumptions

The revision 5 list still applies: none of the tests have run; the deployed build's schema refusal has only been read in the code; Vite chunking; quota behaviour; P2 architecture; the container runtime; provider limits; PII scanning.

New in revision 6:
1. **The provider SDKs can be pointed at a custom base URL**, so the gateway works. This is true for the OpenAI and Anthropic SDKs, but must be verified for the embedding and reranker libraries P2 uses.
2. **Provider responses include usage and the model id**, including in streaming. Usually true; when usage is missing, the class is `unknown`, which fails closed.
3. **Provider usage exports can be matched to a call** for reconciliation. This varies by provider.
4. **The CS50P and CS50x video location requirement:** not verified.
5. **4 resources unverified**, and 2 capstones with unverified contents.

## Tiered readiness

| Tier | Status |
|---|---|
| **Plan A, Tasks 0–4** | Ready for your execution decision (U1, U6) |
| **Plan A, Tasks 5–7** | **Ready after this revision** (the archive kind and guard exemptions are resolved), subject to the reviewer's acceptance |
| **Plan A, the resource-practice task** | Not planned until R1 |
| **Plan B on `LoopbackTransport`** | Pure components ready to build. **The runner and protocol (Tasks 6, 9, 10) are now specified with sealing, the gateway and drift rules**, and need the reviewer's acceptance of this revision |
| **Plan B container work, and the gateway's network integration** | Blocked on U9 |
| **Local isolated P2, or an actual M3 run** | Not approved, with the same conditions as revision 5, plus the gateway verified against P2's SDKs (assumption 1) |

## Decisions still requiring your approval

- **U1, U4, U5, U6, U7:** the reviewer recommends approving. Please confirm.
- **U3:** approve the revised Decision rubric and the FR-9 outcome (59, a fail, with the decision itself rewarded).
- **U8:** which external spend control you'll use.
- **U9:** your container runtime (Docker Desktop or Podman), when the container work starts.
- **R1 to R5:** the resource layer (see the audit, section 7).
