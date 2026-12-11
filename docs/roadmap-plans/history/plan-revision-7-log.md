# Revision 7: amendments from ChatGPT's revision 6 review

*11 Dec 2026. Specification only; nothing is implemented, committed or published.*

## 0. Date correction

ChatGPT was right: the research ran today, **11 Dec 2026**, and I dated the documents "12 Dec 2026". Every scratchpad document and research file now says 11 Dec (0 occurrences of the wrong date remain).

The same wrong date is also in published files on main: comments in five source files and two `docs/decisions.md` entries. Correcting them needs a commit and push, which waits for Mahmood's go-ahead.

## 1. Plan B: sealing, recovery and immutability (B1 follow-up)

**New state.** The day lifecycle is now `KEYED → RUNNING → OPEN → SEALING → SEALED`.
- **OPEN:** every event type may be appended. The full list is `tick`, `fault_injected`, `fault_cleared`, `learner_action`, `gateway_call`, `gateway_rejected`, `incident_opened`, `incident_closed`, `decision`, `cost_report`, `cost_ceiling_accepted`, `model_mismatch` and `note`.
- **SEALING:** begins when `ops seal N` starts. Appends are refused, except the single `day_sealed` record. Any attempted event is written to day N+1's log as `late_event_rejected`, with the original payload and the reason.
- **SEALED:** the log is read-only. The kit never rewrites a record.

**A deterministic head.** The head is the hash chain over the ordered day-N records, ending with `day_sealed`. `day_sealed` carries only deterministic fields: day number, record count, previous day's head and the manifest commitment. It carries no wall-clock time; the seal time goes in a sidecar note outside the hash.

**Interrupted seal.** The seal writes `day_sealed` to `day-N.seal.tmp`, fsyncs it, renames it atomically into place, and only then emits the head.
- If the kit is interrupted before the rename, `ops seal N` recomputes. No appends were possible in SEALING, so the inputs are the same and the head is byte-identical.
- If it is interrupted after the rename, `ops seal N` reads the existing `day_sealed` and re-emits the same head.
- Either way, a retry cannot produce a second head.

**Equivocation.** The partner records only a head signed by the kit key for day N. If two different signed heads ever exist for the same day, the run is INVALID and both heads are kept as evidence.

**Retries and recovery** create new records that point at the original (`retry_of`). Nothing is overwritten. Recovery replays the append-only log; the replay must reproduce the same head, or the run stops with `recovery_mismatch`.

**New tests:**
- **SEAL-7:** kill the kit at each of three points (before the tmp write, after the fsync, after the rename). The retry yields a byte-identical head every time.
- **SEAL-8:** two different signed heads for one day make the run INVALID, and both are preserved.
- **SEAL-9:** every OPEN event type is accepted in OPEN and refused in SEALING and SEALED, and lands in the next day as `late_event_rejected`.
- **SEAL-10:** recovery replay reproduces each sealed head; one tampered byte gives `recovery_mismatch`.

## 2. Plan B: cost evidence (B2 follow-up; this is the safeguard that U8 waits on)

**Evidence classes, renamed:** `verified-usage | bounded | unknown`. "Estimated" becomes **"bounded"**, because it is a ceiling, not a guess.

**What counts as verified usage.** The gateway stores each call's provider request ID, the model requested, the model the provider reported, and the provider's usage block.
- `cost reconcile` joins the provider's usage export to the gateway records on the request ID, and checks the model and a timestamp window of ±60 s.
- Each export row must match exactly one gateway record, and each gateway record at most one export row.
- A hash of the export proves only that the file wasn't changed. It is recorded, but it never counts as matching by itself.
- An export row with no gateway record is **external spend**: it is flagged, counted against the budget, and points to a key used outside the kit.
- Each run therefore requires a dedicated, project-scoped key, so the export can be filtered to this run.

**`cost accept-ceiling` is no longer a bypass.** It applies only to a call the gateway did record, where only the provider's usage is missing. It needs all of the following:
1. **A conservative bound:** the input tokens the gateway counted itself, plus the call's `max_tokens` cap as output, priced at the highest rate in the pinned `pricing.json` version for that model, times a 1.25 safety factor.
2. **Evidence:** the gateway's record of the request (request ID, byte counts, model, timestamps).
3. **Authorisation:** an explicit `--reason`, written as a `cost_ceiling_accepted` event and signed by the learner key.
4. **A continuation rule:** at most 3 bounded calls per day, and bounded spend no more than 10% of the daily budget. Past either limit, the gateway refuses new calls until a reconcile turns them into verified usage.

**Scoring:** a bounded call is charged at its ceiling value.

**"Unknown"** (a provider charge with no gateway record) can't be accepted at all. The container has no key and no route to the provider, so an unknown call means containment failed, and the run is INVALID.

**New tests:**
- **COST-1:** export matching is one-to-one and handles duplicates.
- **COST-2:** an unmatched export row becomes external spend, charged.
- **COST-3:** accept-ceiling is refused without a gateway record, a reason or a signature.
- **COST-4:** the fourth bounded call, or crossing 10% of the budget, freezes calls.
- **COST-5:** a bounded call is charged at its ceiling.
- **COST-6:** a hash-only export never counts as verified.

## 3. Plan B: model drift (B3 follow-up)

Four things are now kept apart:

| Case | How it's detected | Outcome |
|---|---|---|
| **The expected model** | The manifest pins a dated snapshot ID, committed in the manifest commitment. An alias is refused at `ops key`. | — |
| **A learner config change** | The adapter requests a model other than the pinned one. | The gateway refuses with `gateway_rejected` (`model_not_pinned`). It's the learner's error, not drift. Changing the model properly is a declared `ops model change`: a new manifest version, applied from the next day, scored as its own segment. |
| **Alias resolution** | Can't happen: aliases are refused at keying. If a provider maps a dated ID to a different reported snapshot, that is the next case. | — |
| **Provider drift** | The reported model differs from the pinned snapshot on a call the gateway allowed. | `model_mismatch`. The first one voids the day; a second makes the run INVALID (unchanged). |

**A voided day keeps all its evidence.** It is sealed normally, with `status: VOID` and the reason, and stays in the head chain. A retry is a new day, `N.r1`, with `retry_of: N`; nothing is overwritten.

**New tests:**
- **DR-3:** a learner model change is refused by the gateway and isn't counted as drift.
- **DR-4:** an alias is refused at `ops key`.
- **DR-5:** a voided day is sealed in the chain, and its retry links back to it.
- **DR-6:** a declared model change scores a separate segment from the next day.

## 4. Plan B: the early no-go scenario (B4)

**No change from revision 6:** FR-9 = 0 + 2 + 12 + 20 + 12 + 9 + 4 = **59, fail**, and there's no automatic cap. The full scenario table goes in when the documents can be attached (see section 7).

## 5. The resource-practice layer

### 5.1 Honest workload: three figures, with no double counting

The roadmap will show three figures:

1. **Core:** competency hours plus P1–P5, M1 and M3. That's **2,222 h** after M1 and M3, as reconciled in Plan A H-1..H-4.
2. **Recommended resource practice:** only the time **not already inside a competency's budget**.
3. **Optional extensions:** shown separately, never added to 1 or 2.

**The dedupe rule.** A course's practical item adds time to figure 2 only if no competency's `learn.use` text or exercise already names it. What I found when I checked the five "prepares" links:

| Link | Already in a competency's budget? | Time added to figure 2 |
|---|---|---|
| Anthropic intro to evals → EV-03 | Yes: EV-03 recommends the whole course | 0 h |
| MCP intro → AI-26 | Yes: AI-26 recommends all lessons | 0 h |
| DLAI Governing AI Agents labs → GV-15 | Yes: GV-15 names all lessons and the three labs | 0 h |
| LangChain "Build a Benchmark" → EV-10 | **No:** EV-10 names only Module 1 and 2.3 | **unverified, to measure** |
| Ambient Agents → P3 | Yes: named in the P3 brief, and optional in AI-25 | 0 h |

So recommended practice currently adds **one unmeasured item**. Its hours are shown as "to verify" until the verification pass measures them. They won't be shown as zero.

### 5.2 The schema: `required` becomes `officially_required`

`officially_required` records whether **the course** requires the item for its own certificate. It never means the roadmap requires it. The roadmap's own position is the separate `roadmap_status: recommended | optional | excluded`.

### 5.3 Outcome-level mapping, and no repeated work

Each link now names the outcomes it prepares. The audit had only named the competency.

| Link | Outcomes it prepares | Outcomes it does not prepare |
|---|---|---|
| Intro to evals | EV-03 O2 (dimensions and graders) and O3 (acceptance criteria before results) | O4–O6 |
| MCP intro | AI-26 O1 (what a server exposes; connecting one) | O2–O4: the security and scope outcomes stay with the roadmap exercise |
| Governing Agents labs | GV-15 O2 (identity, least privilege) and O4 (audit trails and catalogue governance) | O1, O3, O5, O6 |
| Build a Benchmark | EV-10 O1 (end-state grading) and O5 (what a benchmark score shows), **pending verification** | O2–O4, O6 |
| Ambient Agents | P3 O3 (human approval on writes) and O4 (tracing) | P3 O1, O2, O5 |

**The repetition rule.** Where a course project covers the same outcome as a roadmap exercise, the exercise brief says "extend, don't rebuild": the learner may start from their course artefact, and the exercise grades only what goes beyond it. A course project is never a second identical build, and never a substitute for the exercise.

### 5.4 Verification metadata, per item

Each item records:
- `source_url`
- `checked_on`
- `offering` (version, session or course edition)
- `access`: `free | free-login | paid-graded | paid | enrolled-only`
- `deliverable`: what the learner actually hands in or builds
- `deliverable_verified`:
  - `inspected`: I opened the lab, notebook or assignment itself;
  - `described`: from the syllabus or description only;
  - `unverified`.
- `relation`
- `outcome_ids`
- `delta_hours` and `hours_source`

**Honest status:** the 5-agent audit worked mostly from syllabi and descriptions. Until a verification pass opens each item, all five "prepares" links are **`described`, not `inspected`**. That's why R3 stays conditional.

### 5.5 Decisions after the review

- **R1:** approved in principle.
- **R2:** no tracking (adopted).
- **R3:** conditional on the verification pass in 5.4.
- **R4:** approved.
- **R5:** fix the generated source, not overrides.
- **U8:** waits on Mahmood; the safeguard it needed is now specified in section 2.
- **U3:** conditional.
- **U9:** deferred.

## 6. What I ask you to review

1. Does the SEALING state and the deterministic head close the interrupted-seal and equivocation gap?
2. Is the accept-ceiling safeguard (bound, evidence, signed authorisation, 3 calls and 10%, then freeze) enough to unblock U8? Or should accept-ceiling be dropped altogether?
3. Is request-ID matching, with a dedicated project-scoped key, sufficient reconciliation?
4. Does the drift table cover the cases you raised?
5. On the resource layer: the dedupe finding (four of the five links add 0 h, because the competency already budgets them), the `officially_required` split, the outcome mapping and the metadata.

## 7. Attachments

I tried to attach the three complete revision 6 documents. ChatGPT's attachment limit for this account was reached, and it resets at **12 Dec, 08:17**.

When it resets, I'll attach `plan-A-site-practice-tiers.md`, `plan-B-m3-simulator-kit.md` and `resource-practical-audit.md`, with revision 7 folded in. Until then, I can paste any section you want to inspect as text.
