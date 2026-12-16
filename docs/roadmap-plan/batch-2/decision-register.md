# Batch 2 decision register (r1, 15 Dec 2026)

**Authority:** decided by the external reviewer (ChatGPT) under the owner's delegation, 15 Dec 2026, in reply to `decision-packet.md` and `proposal.md` (commit bf8701e). **None of these is owner-approved.** The owner can veto any of them in the final consolidated review. Owner decisions 1 to 6 in `../spec/README.md` stay binding. Facts only the owner can know stay `deferred-to-owner`.

**Status:** the proposal is approved with required changes. Implementation starts only after the P0 items at the end are reflected in a revised proposal. Until then, do not freeze `unit-keys.lock.json` or set `specApplied: true`.

## a. Six cross-layer HARD links: accept all six, keep them HARD
| Link | Ruling | Rationale |
|---|---|---|
| AI-01 > SF-01 | Accept; cite DEC-002 (owner), no new decision | Already accepted by the owner |
| AI-06 > SF-03 | Delegated exception | HTTP/API trust boundaries are needed for the security work |
| EV-03 > PM-08 | Delegated exception | Requirements need evaluation methods and acceptance thresholds |
| GV-07 > PM-19 | Delegated exception | Adoption tiers and governance checkpoints need an operating model |
| GV-09 > AI-27 | Delegated exception | Enterprise architecture needs security and threat knowledge |
| GV-10 > PM-16 | Delegated exception | Enterprise AI product management needs privacy and data-governance controls |

- Add a new decision basis, `delegated-decision`: a distinct authority, never a disguised owner decision. Update V-REF, V-DEC and the schema so the two are told apart. A delegated decision must not satisfy a check that requires an owner decision for other decision types.
- Each of the five gets a rationale and a source reference. Confidence high.

## b. Forty downgrades: five benefit lines accepted, 35 stay unresolved
- Accept the REC lines for AI-10>SF-01, EV-03>PM-13, EV-13>PM-17, PM-02>PM-04, and EV-13>GV-08 (keep its conditional wording). Add them to their spec files.
- The other 35 keep `benefitStatus: unresolved`, with an explicit baseline classification. The validator must tell acknowledged missing rationale apart from malformed or inconsistent records. Do not suppress all 35.
- A reason to downgrade is not a benefit from doing it first. Never manufacture educational value to turn a check green.

## c. Unit boundaries: rule R3 approved; keys not yet frozen
- Rules: a resource is one unit when its placements cover the same learning scope. It is sectioned when placements cover different, independently completable scopes. Identical descriptions may share a key. Different descriptions share a key only with explicit evidence of the same content and activity. A key names the source content, never a competency or position. One placement maps to exactly one unit, and nothing is nested.
- The 4 identical merges are approved. The 31 non-identical merges are approved conditionally, one by one, after an audit table: the exact scope text of each placement, the source section or page, and why they are equivalent. **If equivalence is unclear, keep separate units** (false shared completion is worse than an extra tick).
- seeing-theory: EV-02 keeps its own section, not shared with SF-01's confidence-intervals section.
- anthropic-academy-intro-evals: separate course and lessons sections; document that course completion does not imply lesson completion.
- litellm-fallbacks: an optional section-level `url`, only the exact spec URL, HTTPS-validated, with the resource URL unchanged.
- 42 sectioned resources and 109 keys are the working target, not an invariant yet.

## d. Removals
- Accept: the 12 topic-verdict removals (subject to owner decision 5, StatQuest), the 5 global removals, and the 2 removals from owner decision 4.
- **The 7 placements with no REMOVED line:** dropped from the final Learn sequence, but each gets an explicit delegated disposition in the decision log. Never present an absence as a spec removal.
- AI-16 / 3b1b-neural-networks: correct the spec text; the final placement is in AI-14 only.
- REMOVED-versus-addendum conflicts: the addendum wins (AI-04 python-tutor, AI-25 aiatlas-llm-basics, EV-08 arena-ai).
- SF-03 topic links: keep google-saif and owasp-llm-top10-2026.
- The 9 empty topics stay empty in Batch 2 and go on the content follow-up list. Add AI-26 / Roots for renaming or removal.
- Ticks on the 17 retired resources move to `archived.resources` (the Batch 1 mechanism). Never delete them or move them to other resources.

## e. Ten NEW resources: type and metadata policy, with a live-check gate
- Type mapping: PDF to doc, Documentation to doc, Interactive guide to interactive, Knowledge base to doc. **MITRE ATLAS is doc**, not tool.
- vector-principles-in-action: leave cost unset until the live check shows it.
- Never invent verification dates. `verified` is the date the live page was actually fetched. `status: current` only when the page is confirmed available and usable. If a page fails, it is not added as current: record the failure and resolve its inclusion.
- `source` equals `url` where that is accurate. Resource-level visual flags only where the placement data supports them.
- Draft `why` from the actual resource: explain why it is useful, never a copy of the purpose.

## f. Eighteen spec corrections: approved, with qualifications
- F1: 545 placements, with the two dropped lines annotated.
- F2: 40 real downgrades, with the three anomalies identified.
- F3: the verdict-count discrepancy stays unresolved; explain the decision 5 override.
- F4: the SF-01 label changes from AI-10 to AI-01.
- F5 and F12: covered by b and point 12.
- F6: the purpose minimum drops from 10 to 6 words. It is a floor, not a target, and meaningless six-word fragments are not acceptable. No padding.
- F7 and F8: band-sort, keeping file order within a band, and renumber after sorting.
- F9: as in d. F10: the AI-20 cross-reference becomes AI-17.
- F11: the live check in e.
- F13: grouped REMOVED lines are parsed, with tests.
- F14: the gateway rulings below.
- F15: the exact-application check is approved, with validators run against a copy of the spec.
- F16: the section URL, as in c.
- F17: D-CROSS-LAYER becomes `explained` once the exceptions are recorded, keeping its history.
- F18: the later addendum supersedes the earlier NIST statement. The draft note goes on the nine placements in the packet, not on nist-ai-600-1.
- Visual addendum merge: for the two "section updated" lines, replace scope and purpose. For the other four, keep the existing purpose and make the visual scope explicit.

## g. Ladder and projects
- LD-01 to LD-03: no Batch 2 change. Keep the legacy relationships and compatibility fields, and invent no phase, layer or rank.
- **P4 moves from phase 4 to phase 5** and keeps its EV-13 relationship. Update the phase, dependent ordering and phase-hour totals. Add a regression test: a project cannot require a competency from a later phase.

## h. Layer and rank
- The 86 layer and rank assignments are approved as data. Layer is a classification, not a prerequisite. Rank is a reviewed ordering choice, not a HARD dependency. Prerequisites always win, and parallel groups stay parallel.
- Infer no missing reasons; where none is written, the UI says so.
- Store rank and parallelGroup only. Batch 3 defines how prerequisites, layer, phase and rank combine.

## 10. Gateway guard
- **AI-10 / pandas:** no generic ALLOWED exception. Check AI-10's actual outcomes and exercise. If they need independent Python data-analysis fluency, add AI-01 > AI-10 as HARD and update the spec. If not, add a narrow, evidence-backed allowance for the optional pandas example.
- **EV-13 / Langfuse:** a narrow ALLOWED entry. Langfuse is optional (Promptfoo is the primary tool), and the entry must not hide a real dependency on observability fundamentals.
- One test per allowance, proving it applies only to that competency and tool and cannot bypass other gateway checks.

## 11. Learner progress
- Accept the 31 START changes. Never call it "no learner impact": the derived Learn completion can change.
- Never move or delete ticks. Never set `learned` to mask the difference, and keep existing explicit values.
- Record the 31 competencies and disclose the changed automatic rule.
- Test learners with old core ticks, without them, and with manually completed Learn.
- Batch 3 and 4 define the new completion semantics, and Batch 2 invents none. If the UI makes it look like work was lost, report it as a known migration consequence.

## 12. Fourteen START RESOLUTION purposes
- The text travels with the resource. Record the 14 placements, flag the four "Consult when..." purposes for priority, and rewrite all 14 in Batch 7.

## Required before implementation
| Priority | Change |
|---|---|
| P0 | The delegated-decision basis, without weakening owner-decision validation |
| P0 | Scope evidence for the 31 non-identical unit merges, before keys freeze |
| P0 | The 7 silent placement drops as explicit delegated dispositions |
| P0 | Resolve AI-10 / Python from the competency's actual outcomes |
| P0 | Narrow tests for both gateway cases |
| P1 | MITRE ATLAS as doc |
| P1 | The 35 unresolved benefits visible as acknowledged records, not suppressed |
| P1 | Tests for grouped REMOVED lines, START swaps, addendum merging and retired resources |
| P1 | The 31 START-change disclosure, with derived-Learn tests |
| P1 | P4 to phase 5, keeping EV-13 |
| P1 | The 14 purpose rewrites listed as a Batch 7 follow-up |
| P1 | T-APPLY validates all 545 placements, sections, arrays and retirements exactly |

**Safeguards:**
- No unverified resource becomes current.
- The generator is deterministic and reviewable, and the PR carries a before/after report: placements, units, arrays, resources, phases, projects and progress.
- Browser checks at desktop and phone widths, in light and dark, including React key collisions on repeated resources and section labels and URLs.
- CI still fails on broken references, invalid data, inconsistent arrays, wrong retirements or generator drift. Known unresolved content must be told apart precisely from integrity failures.

# r2 rulings (15 Dec 2026, on proposal-r2.md at 18a5ed0)

**Authority:** decided by the external reviewer under the owner's delegation, 15 Dec 2026. None is owner-approved. These rulings add to and correct r1 above. Where they conflict, r2 wins.

**Status:** implementation is authorized once the P0 amendments below are documented, with no further approval round for the decisions here. Merge approval still needs the reviewer's review of the actual PR.

## Unit boundaries: 13 MERGE, 2 PARTIAL, 16 SPLIT
- Approve r2's verdicts except two, which become SPLIT:
  - **rpsychologist-confidence-intervals:** SF-01 adds confidence level as an explicit learning dimension. EV-02's narrower activity must not credit it.
  - **shape-of-ai:** PM-09 covers browsing 57 patterns across six groups. SF-05 covers the six groups only. The narrower one must not credit the broader one.
- Kept as proposed: online-wardley-maps MERGE (same mapping activity and output), csa-ai-caiq MERGE (the same AI-CAIQ v1.1 questionnaire), mcp-security-best-practices SPLIT (whole page versus selected topics), honeycomb-sandbox SPLIT (the slow-checkout investigation).
- **Targets:** 60 sectioned resources, 147 keys, 536 active units, 102 supplementary, 545 placements. Each new split adds one sectioned resource, two keys in place of one whole unit, and one active unit. These are expected counts, not permission to freeze without validation.
- Before the lock freezes, spot-check the six disputed resources against their actual source pages.

## AI-01 > AI-10: HARD, capability, high confidence
- whatBreaks: "The learner must be able to read, run and review basic Python scripts, including CSV handling, before independently completing data-cleaning and validation exercises."
- AI-02 > AI-10 stays recommended.
- A gateway test proves that removing AI-01 brings the Python dependency error back.
- The EV-13 / Langfuse allowance and all seven gateway tests are approved as proposed. Promptfoo stays the primary harness.

## Decision IDs and authority fields
- **No reuse.** DEC-024 to DEC-029 stay retired in their original meaning. The five delegated cross-layer decisions get new ids from DEC-030 upward, and all later ids shift.
- `ownerAcceptance` becomes `acceptedBy`, with an explicit, validated migration of existing records. Legacy fields are rejected afterwards, and there is no permissive fallback.
- `owner-decision` and `delegated-decision` are separate authorities with separate rules, explicit delegated dates and a `delegated-recorded` status.
- One test per owner-only requirement, each trying to satisfy it with a delegated decision.

## Other rulings
- "Consult when" START purposes: **three**, not four (PM-08 anthropic-success-criteria, PM-10 intercom-rice, PM-20 litellm-fallbacks). The r1 text above saying four is corrected. All 14 are still rewritten in Batch 7.
- **NEW resources:** Claude drafts the 10 `why` sentences from the live pages, and they appear in full in the PR for review. They explain what the resource helps the learner do, are not a reworded purpose, claim nothing that was not verified, and say when a resource is reference material. MITRE ATLAS is doc. All 10 are free and current, verified 2026-12-15. An unverified resource never becomes current.
- **Reconfirmed:**
  - the 7 silent drops as explicit delegated dispositions;
  - archiving the 17 retired resources;
  - the 35 unresolved benefits kept visible;
  - the 5 benefit lines;
  - P4 to phase 5, with its regression test;
  - the 86 layer and rank assignments as data;
  - the 14 purpose rewrites in Batch 7;
  - the 9 empty topics left empty;
  - the 31 START changes, with disclosure and tests.

# r3 ruling (15 Dec 2026, after the source-page spot check)

**Authority:** decided by the external reviewer under the owner's delegation, 15 Dec 2026. Not owner-approved.

- **rpsychologist-confidence-intervals: MERGE.** This supersedes the r2 SPLIT. The page has only "Sample size" and "Speed" controls, with intervals fixed at 95%, so confidence level is not a separate learner activity. A competency mentioning a concept is not the resource teaching it (see `unit-spot-check-2026-12-15.md`).
- **Other verdicts confirmed:**
  - shape-of-ai: SPLIT.
  - csa-ai-caiq: MERGE.
  - mcp-security-best-practices: SPLIT.
  - honeycomb-sandbox: SPLIT, conservatively.
  - online-wardley-maps: MERGE on spec evidence only. Its source check is incomplete and is recorded as such.
- **Final verdicts:** 14 MERGE, 2 PARTIAL, 15 SPLIT.
- **Final targets:** 59 sectioned resources, 145 keys, 535 active units, 102 supplementary, 545 placements.
- **Implementation authorized.** No further approval round for decided items. Merge approval needs the reviewer's review of the actual PR.
