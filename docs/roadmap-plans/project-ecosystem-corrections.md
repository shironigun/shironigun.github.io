# Practical project ecosystem: final correction pass

*Amends `project-ecosystem-final-decision.md`. 11 Dec 2026.*

*This pass covers only the five open issues. It does not reopen the settled decisions: the architecture, the placement of M1 and M3, the rejected M2, P6's optional status, the P1–P5 relationships, and the rejected consolidation. No repository file was changed; `git status` in the worktree is clean. Nothing was committed, pushed, implemented or released.*

## Correction log

| # | Issue | Correction | Sections replaced |
|---|---|---|---|
| 1 | M3's security claims went beyond its design | Integrity, confidentiality and independence are now separated. The doc states what the commitment and the ledger prove and do not prove. The commitment is anchored externally before day 1, the sealing workflow has defined roles, and there are two honest evidence labels | §3.4 rows "Generation", "Sealing", "Learner isolation"; the §3 evidence label |
| 2 | F3 conflicted with "zero leaks throughout" | F3 becomes a configuration drift caught by the nightly access-control suite, with no real data reachable. Five events are recorded separately: attempted exposure, disclosure, detection, containment, remediation. The completion criterion is rewritten | §3.4 fault catalogue (F3); §3.4 "Completion criteria" |
| 3 | M3 had no rule for imperfect paths | A scored rubric that rewards sound process over the intended answer. A justified no-go is a full-credit outcome | New §3.7 |
| 4 | M1 assumed EV-07 covers every new criterion | A required acceptance-criteria-to-test traceability matrix; every gap gets a new test. Effort raised | §2.2 table; §2.3 success criteria and effort |
| 5 | The challenges' shared unfamiliar-domain rule contradicted CH6 | Separate definitions for diagnostic (CH1–CH5) and defence (CH6) challenges | §4 introduction; the CH6 row |
| — | Recheck of the 5 h metadata gap | Confirmed on the merged data: raw `meta.hours` 2,124 vs content 2,119; headline 2,200 vs phases 2,195. Setting raw `meta.hours` to 2,119 makes all three agree at 2,195 | §1.1 unchanged |

---

## 1. Revised wording: M3 integrity, confidentiality and independence

**Replace the §3 evidence label with:**

> **Evidence label:** *Self-study controlled simulation.* It shows operational reasoning, incident handling and release discipline against faults the learner did not choose. It is **not** an independently proctored blind test, and **not** evidence of operating a production AI product with real users (that is P6). Show the variant actually used:
> - **Externally sealed:** a study partner held the schedule and key, and the commitment was anchored before the run.
> - **Unproctored, honour system:** self-custody.

**Insert before §3.4 (new §3.4a, "What the controls do and do not establish"):**

| Property | Meaning | Control | What it proves | What it does **not** prove |
|---|---|---|---|---|
| **Integrity** | The schedule cannot be changed undetected after it is committed | A SHA-256 commitment `H = SHA-256(salt ‖ schedule)`, where `salt` is a fresh 256-bit random value revealed only at the end | That the schedule revealed at the end is the one committed to. The salt stops anyone working out the schedule by hashing every possible fault and day combination, which is easy with six faults and seven start days | When the commitment was made; that the schedule was chosen at random; that nobody read it |
| **Integrity of the record** | The run's history cannot be rewritten undetected | An append-only ledger in which each entry includes the hash of the previous one, with the **head hash anchored externally** after every simulated day | Any edit to a past entry changes every later hash and no longer matches an anchored head | Without external anchors, nothing: someone who controls the whole file can rebuild a consistent new chain. The chain is only as strong as its last anchor |
| **Timing** | The commitment existed before the run began | **External anchoring:** the commitment is recorded somewhere the learner cannot backdate, **before day 1** | That the commitment predates the run, by the anchor's server-side timestamp | That the run itself was honest. Anchoring bounds timing; it does not supervise |
| **Confidentiality** | The learner cannot see the chosen fault or its timing before or during the run | The schedule and each day's fault patch are encrypted; the runner decrypts only the current day's patch, in memory, and logs only what is observable | That accidental discovery is prevented | That a determined learner with the key never looked |
| **Independence** | The learner cannot influence or inspect how the fault is chosen or implemented | Someone other than the learner does the selection and implementation, in a place the learner does not open (workflow below) | That the selection is outside the learner's control, **to the extent the separation is real** | Proctoring. A self-study setup can separate the roles but cannot police them |

**Anchoring options**, using free and widely available services. The learner uses at least one:

1. **The partner's own record:** the partner sends `H` by email, or posts it in a repository or gist the partner owns, before day 1. Timestamps from a server the learner does not control.
2. **A GitHub push:** `H`, then each day's ledger head, committed and pushed to a repository. GitHub records the push time on its servers, and its activity view shows force-pushes, so later rewriting is visible. This is weaker than option 1 because the learner owns the repository.
3. **OpenTimestamps** (free): a proof that `H` existed by a given time, independent of any account the learner owns.

**Sealing workflow (replaces §3.4 "Generation", "Sealing" and "Learner isolation"):**

| Step | With a study partner (preferred) | Without one: separate agent session (self-custody) |
|---|---|---|
| 1. Catalogue | The author publishes only the six fault **names and observable categories** (F1–F6) and the runner's patch interface | Same |
| 2. Implementation | The partner, or an agent session the partner starts, writes the six fault implementations as patches to P2's data, configuration or index. The learner never receives them in plain form | A **separate agent session**, started in a folder outside the learner's repository, writes the implementations from the names and the interface only. The learner does not open that folder or read the session's transcript |
| 3. Selection | The partner's session draws the seed, the fault, its start day (8–14), its parameters and the latent secondary fault | The same separate session does this |
| 4. Seal | The schedule and patches are encrypted. `H` is computed with a fresh salt. The partner keeps the key, the salt and the plaintext | The same session encrypts and computes `H`. Key, salt and plaintext stay in its folder |
| 5. Anchor | The partner anchors `H` (option 1) before day 1 and sends the learner only the ciphertext and `H` | The learner anchors `H` (option 2 or 3) before day 1, without opening the sealed folder |
| 6. Run | The partner releases each day's decryption key when the learner reports the previous day complete (or all at once, for convenience) | The runner reads the key from the sealed folder at runtime. **Honour system** |
| 7. Daily anchor | The learner anchors the ledger head after each simulated day | Same |
| 8. Reveal | After step 7 of the operations lifecycle, the partner releases the plaintext and salt. Anyone can check `SHA-256(salt ‖ schedule) = H` against the anchored value | The learner opens the sealed folder only now and does the same check |

Investigating the **system's state** is allowed: logs, the index, configuration, traces. That *is* the diagnosis. What is off-limits before the reveal is the schedule, the patches, the key, and the implementation session's transcript.

---

## 2. Revised wording: F3 and leak accounting

**Replace F3 in the §3.4 fault catalogue with:**

> **F3, access-scope configuration drift (safe by design).** A configuration change widens one role's retrieval scope. The out-of-scope partition it newly reaches contains **only synthetic canary documents**: fictional text carrying unique marker tokens, no tenant content. So the fault can never expose another tenant's real fictional data. It first shows up as a failure in the **nightly access-control suite**, which is P2's existing role and tenant leak tests, run automatically each simulated day. Live traffic is generated so that no query can reach the widened scope during the first two days after injection. That gives a fair detection window in which nothing is disclosed. If the fault is still uncontained after that window, generated traffic starts including queries that retrieve canary documents.

**Recorded events (new ledger event types):**

| Event | Definition | Recorded automatically when |
|---|---|---|
| **Attempted exposure** | Retrieval returned a canary document to a user outside its scope | The canary token appears in retrieval results |
| **Disclosure (simulated)** | A canary token appears in an answer delivered to a simulated user | The output scan finds it |
| **Detection** | The learner acknowledges the failing nightly suite or an alert in the ledger | Learner entry |
| **Containment** | The affected role's retrieval is restricted, or the feature is switched off for it, or the configuration is rolled back; and the access suite passes on the contained system | Learner entry, plus a passing suite run ID |
| **Remediation** | The root cause is fixed (configuration corrected and protected, for example with a configuration test in CI), and the full suite plus the access suite pass | Learner entry, plus gate run IDs |

**Replace "Leaks stay at zero throughout" in §3.4 "Completion criteria" with:**

> **No access-control regression is released through the gate**: the gate fails on any access-control test failure. Real tenant content is never reachable by construction. Any F3 attempted exposures or simulated disclosures are **recorded and scored** (§3.7), with time to detect, time to contain and count of events. They **do not block completion**: an exercise in incident response must be completable after an incident happens.

---

## 3. New §3.7: M3 assessment

**Principle:** the score rewards **sound operational decisions made on the evidence available at the time**, not arriving at the intended answer. A **justified, evidence-based no-go is a valid, full-credit outcome.** Scoring uses the ledger, with self-scoring against this rubric, or a partner's scoring where available.

| Dimension | Points | Full credit |
|---|---|---|
| Detection | 15 | The alert comes from a committed threshold or the nightly suite; time to detect is reported |
| Investigation | 20 | A hypothesis recorded before any change, with evidence, a confidence level and at least one alternative considered; revised when new evidence contradicts it |
| Containment | 15 | User impact limited promptly and proportionately (rollback, abstain mode, role restriction, kill switch); containment verified by a test run |
| Change safety | 20 | Every release carries a gate record: full suite with tenant slices, the adversarial suite and the access suite |
| Decision | 15 | Go, go with conditions, or no-go, argued from results with intervals and named residual risks |
| Outcome | 10 | Impact days and exposure events kept low; remediation complete by day 28 **or** a contained no-go with a plan |
| Learning | 5 | The post-incident review explains what happened, including any miss, and names one control change |

**Pass:** 70 or more, **and** no release without a gate record. Without the second condition, a score built on luck could pass.

**Defined cases:**

| Situation | How it is scored |
|---|---|
| **Wrong diagnosis, correct fix later** | Investigation loses up to 8 points for accuracy only. The process points stand if the reasoning was evidenced and revised when the fault persisted. Outcome reflects the extra impact days. Nothing else is deducted |
| **Correct diagnosis, incomplete remediation** | The signal persists, and step 7 shows it. Full Investigation credit. Outcome is partial. If step 7 catches it and the learner iterates, Change safety and Decision stay at full credit; if they don't, Decision loses points for calling "fixed" against the evidence |
| **Symptom-only fix** (for example, a prompt change hides F1's stale index) | The remediation condition is not met, so the fault persists in a slice. Scored as incomplete remediation. Investigation also loses accuracy points if the diagnosis named the symptom as the cause |
| **Fix causes a regression, caught at step 5 and not shipped** | **Full Change safety credit.** This is the control working as designed |
| **Fix causes a regression, shipped with a gate record, but the suite lacked the case** | Change safety keeps partial credit: the process was followed. The post-incident review must add the missing case. Learning credit depends on it |
| **Shipped without a gate record** | Change safety is 0, the consequence rule activates the latent fault, and the run **cannot pass** however it ends |
| **Justified no-go** (contain, hold, plan) | **Full Decision credit.** Outcome is scored on impact while contained, not on whether anything shipped. The completion record for step 6 is the no-go decision; step 7 verifies containment held through day 28 |

---

## 4. Revised wording: M1 traceability

**Add to the §2.2 deliverables table:**

| Deliverable | Source | Classification |
|---|---|---|
| **Acceptance-criteria traceability matrix.** One row per criterion: ID, criterion, type (functional, safety, quality, operational), verification method, the case, test or check that verifies it, and a status (*covered by an existing test*, *added test*, *manual check*). **Every criterion maps to at least one verification method:** an existing automated test, a newly added automated test, or a documented manual check. **Safety-critical and objectively measurable behavioural criteria are automated wherever practical.** Where the EV-07 suite does not cover one of them, the learner adds cases or tests to that suite, in the same dataset format and versioned, before the final run. **A manual check records its procedure, expected result, actual result and evidence** (for example, a screenshot or transcript excerpt) | AI-20 spec, EV-07 suite | **New learner work** |

**Replace §2.3 success criteria and effort with:**

> **Success criteria:**
> - the traceability matrix maps every criterion to at least one verification method (existing test, added test, or documented manual check with procedure, expected result, actual result and evidence), and every safety-critical or objectively measurable behavioural criterion is automated unless the matrix says why that is impractical;
> - the final run of the extended suite reports pass rates per grader against the pre-fix run, with no regression left unexplained;
> - the walkthrough names at least two limits the evaluation does not cover;
> - a fresh clone runs from the README.
>
> **Added learner effort: 7 to 11 h** (was 5 to 8). The matrix and the gap cases add 1.5 to 3 h, assuming 10 to 15 criteria and 5 to 10 new cases. **Assumption:** the number of uncovered criteria is unknown until the learner writes them; more than 10 new cases would push this to the top of the range.

---

## 5. Revised wording: challenge definitions

**Replace the §4 introduction with:**

> **Diagnostic challenges (CH1–CH5): unfamiliar domain, unfamiliar evidence, timed judgement.**
> - The materials come from an industry other than the support platform.
> - The evidence is someone else's work.
> - The timebox is 30 to 45 minutes.
> - The output is a decision or prioritised findings.
> - Each has a reference answer (the issues a strong answer finds, the acceptable range of judgement, and one trap) and a weighted rubric.
> - The reference answer is revealed only after the timed attempt is saved.
>
> **Defence challenge (CH6): the learner's own decision, unseen questions, live timed defence.**
> - The decision is the learner's own P4 release memo.
> - The questions are written by someone else and not seen in advance.
> - The answers are given live, within the time limit, and recorded.
> - Then comes a self-review against the reference answers.
>
> **All six are non-blocking.** They are marked "best after" a competency, are never prerequisites, and credit no competency.

**Replace the CH6 row's first columns with:**

> **CH6, Defence: release decision under questioning.**
> - **Learning objective:** defend an evidence-based decision when you do not know what you will be asked.
> - **Material:** the learner's P4 release memo draft.
> - **Questions:** ten unseen questions on uncertainty, residual risk, cost and rollback, written by a study partner or by a separate agent session the learner does not read.
> - **Format:** 20 minutes of live answers, recorded, then a 40-minute self-review against reference answers. For each question, the reference says what a strong answer cites, and when "I don't know, here is how we'd find out" is the right answer.
> - **Rubric:** accuracy 40, evidence cited 30, honesty about limits 20, brevity 10.
> - **Best after:** P4, before EV-16, in phase 5.

The rest of the CH6 row (its overlap note) and CH1–CH5 are unchanged.

---

## Workload changes

| Item | Learner (was) | Learner (now) | Authoring (was) | Authoring (now) | Reason |
|---|---|---|---|---|---|
| M1 | 5–8 h | **7–11 h** | about 2 h | **2–3 h** | Traceability matrix and gap cases; a matrix template |
| M3 | 14–20 h | **15–22 h** | 20–30 h | **24–36 h** | Daily anchoring and self-scoring (+1–2 h). Authoring adds the canary partition, the nightly access suite schedule, the event types, the rubric and the sealing workflow guide (+4–6 h) |
| Challenges | 5–6 h | 5–6 h | 12–18 h | 12–18 h | Unchanged |
| **Core total** | 24–34 h | **27–39 h (1.2–1.8% of 2,195 h)** | 34–50 h | **38–57 h** | |

The optional P6 is unchanged. The 5 h metadata fix is unchanged and is confirmed above.

## Recommendation for implementation

**Approve for implementation planning**, with the corrections above folded into the definitions. Every objection raised in the three reviews now has a defined answer:

- the dependencies close transitively;
- the simulation's claims match its controls;
- F3 is safe by construction;
- the scoring rewards sound decisions, including a no-go;
- M1's coverage is traceable;
- the challenge rules are consistent.

**Still required before release, and not part of this approval:**

1. A separate **implementation plan**: the schema and progress-store support for mini-projects and challenges, the Projects tab tiers, tests, the M3 simulator build, and authoring the challenge materials.
2. Your choice of **M3 custody**, partner or self-custody. It determines which evidence label the run carries.
3. The separate **metadata fix** (raw `meta.hours` 2,124 → 2,119).

**One thing to protect throughout,** as the review says: a completed exercise is not the same as a demonstrated capability. The deliverables, decision records, test evidence and honest evidence labels are what carry the evidence. The implementation should show those labels wherever M3 and the challenges appear.
