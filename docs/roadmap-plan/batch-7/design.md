# Batch 7 plan: Calmer panels (plan only, nothing built)

Branch `feat/roadmap-batch-7-calmer-panels`, off dev 7d3ef49 (6a merged as PR #42). Sources: panel-visuals audit, tabs-final Today rows, pr-5a item 4, Batch 2 follow-ups. Amended after the external review (see Rulings).

## Rulings
Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
- Q1 UI collapse only; no proof-model text or data change. Q2 leave the 67 short purposes and pin them. Q3 10 not-applicable visuals is truth. Q4 keep non-START "Consult" purposes. Q5 no topic merge, remove, rename or reparent. Q6 7a then 7b, two PRs. Q7 approved with the funnel amendments below. Q8 6b deferred: no 6b scope in 7a or 7b.
- Owner steps cannot run in this pass; anything touching the proof model or curriculum structure goes to the owner veto register, not into code. Topic ticks live in `store.js` (`raw.topics`), and import drops ticks for removed topics (`store.js:403`), which is why topics stay as they are.

## Biggest gap first
The audit's headline is stale. [Certain] Batch 2 already shrank the resource "use" text (`use` is a copy of `scope`, median 10 words, max 31). The overruns are exercise, criteria and outcomes, which ARE the proof model. So Batch 7 restructures and expands on demand; it never shortens that text in the data.

## 1. Measured (86 spec competencies + 3 ladder; curriculum.json)
- Panel text median 470 words, max 813.
- In budget (of 86): summary 44; why 73; outcomes 24 (median 74, 3-8 bullets); exercise <=90: 12 (median 124, max 246); criteria 45-75: 16 (median 95, 3-8 items); evidence 42; industry 67.
- Placements 545; purposes median 12, max 19, none over 20, 67 under 10 words.
- Consult purposes (coordinator-verified): 55 start "Consult when/for": 3 START (PM-08/anthropic-success-criteria, PM-10/intercom-rice, PM-20/litellm-fallbacks) and 52 non-START. 64 start with the broader "Consult". Two separate categories; the test pins both lists by exact placement.
- START RESOLUTION: 14 placements (proposal-r2.md:243; the other rows are the 7 keep / 7 revert pairs in decision-packet F5).
- Nine topic nodes have no mapped resource (before-after.md:45): AI-06, AI-09, AI-19, AI-25, AI-26 (Roots), AI-30, AI-31, GV-07, PM-22. Recount by probe in 7a.
- Visuals applied: 129 flagged placements, 76 of 86 competencies; the 10 without are DEC-007..016.
- Today: funnel `FUNNEL_STEPS` (logic.js:659) includes Unlocked; no separate Learn complete / Validated tiles. Ladder reads "Learn {met} of {n} demonstrated" (LadderView.jsx:361, 483, 526).

## 2. Fact-inventory method (7a rewrites only: the START and resolution purposes)
1. Freeze before-text in `docs/roadmap-plan/batch-7/frozen.json` (key, field, text, sha256).
2. Inventory: per item a `facts` list (entity, number, threshold, deliverable, condition, standard), script-extracted, then confirmed by the reviewer.
3. Every identified fact is retained. Nothing is dropped in this delegated pass; a proposed deletion goes to the owner veto register, not into data. If a rewrite needs a new factual assertion, stop and ask.
4. Report per item: before/after, word counts, fact coverage, rollback from the frozen file.
5. Unique resolution inventory keyed by (competency, resource, position). A placement in two categories (START-Consult and resolution) is counted once with both reasons and rewritten once, never twice.
6. The 67 short purposes: pin the exact placement IDs with before-text hashes. Unchanged unless a recorded fact supports an approved extension; any change gets frozen before-text and a fact-coverage record. Nothing is lengthened to hit a word target.

## 3. Split
- **7a, text and wording (PR 1):** 14 resolution plus 3 START purposes (one unique list); topic empty state (text only); Today and Ladder wording and the funnel view; no change to exercise, criteria, outcomes, topics, order or prerequisites.
- **7b, panel redesign (PR 2, after 7a):** keep tabs Overview / Learn / Prove it.
  - Exercise: a short deterministic excerpt (first sentences up to a fixed word count, not an AI summary) plus an explicit expander to the complete text.
  - Criteria: show the count, with access to every complete criterion. Outcomes: all shown.
  - Never delete, rewrite, paraphrase or silently truncate source text.
  - Resource row: title, position, type, purpose. Visual badge and filter. Phone full-screen sheet (fixed title, close, tabs; 16 px text; 44 px targets; no horizontal chip carousels; reduced motion). One "Why?" link per panel as in 6a.
- Sequence rules, prerequisite meaning and 6a evidence copy are untouched in both.

## 4. Today and Ladder (7a)
- Funnel is cumulative. Stages in order: Learn complete, Exercise done, Criteria met, Evidence added, Demonstrated, Validated. Each stage counts only competencies that reached it and every preceding stage. Unlocked is removed. Subtitle "Not a job-readiness measure."
- Validated is a subset of Demonstrated (actual `validated` status: Demonstrated plus a named reviewer). Labels or copy say "of which validated" and never invite adding the two.
- The underlying progress model is unchanged; the funnel is a view. The three tiles (Learn complete, Demonstrated, Validated) use the same semantics and the same calculation as the funnel and matrix.
- Recent activity names the real event; Weekly pace is labelled as activity, not progress; "Next move" keeps reading `nextUp`.
- Ladder: "Learn units completed: 3 of 5" (replaces "Learn requirements demonstrated"), at all three sites.

## 5. 7b specifics
- Visual flag belongs to a placement, not a resource. Badge shows only on actual visual placements. The Resources filter returns resources with at least one visual placement, no duplicates, first-encounter order unchanged. No new visual flags.
- Topics: keep IDs and structure for the 9. A topic with no mapped resource shows exactly "No resources currently mapped to this topic." (text may land in 7a with the topic node; no data change). Listed in the owner report.

## 6. Tests and guards (5a to 6a style, real data)
- Text: purposes of the 17 rewritten placements are 10-20 words, keep every inventoried fact, add no entity or number absent from the frozen text or the resource record; the 67 pinned by id and before-hash, all unchanged unless an approved record exists; START-NO-CONSULT; the 55 and 52 Consult lists pinned exactly; a placement in two categories appears once. No change in placement order, prerequisites, counts, or any exercise, criteria, outcomes or topic field (hash of those fields equals dev).
- Em dashes: guard covers changed and new copy only (the diff of copy and new files), not existing roadmap text.
- Today, real data: stage counts, Validated <= Demonstrated <= ... <= Learn complete (monotonically non-increasing), each stage equals the count of competencies satisfying it and all prior stages, tiles equal the matching funnel stages, no Unlocked.
- Ladder: all three sites use the new wording.
- 7b: the complete original text of every exercise, criterion and outcome is present in the DOM or behind the expander (assert by rendering and comparing the full string for all 89 competencies, collapsed and expanded, not merely that an expander exists); the excerpt is a deterministic prefix; criterion count shown equals the data; all 10 not-applicable decisions remain; badges match visual placements; the filter has no duplicates and keeps order; 44 px target CSS check; chunk size note; browser check at 375 and 1280 px, light and dark.
- Mutation proofs, each caught: invented number in a purpose; dropped entity; 9 and 21 words; "Consult" on START; swapped placement order; edited a pinned short purpose; truncated exercise text in the expander; removed a criterion from the expanded view; added a visual flag; duplicated a resource in the filter; funnel stage increasing; Validated counted outside Demonstrated; em dash in new copy.
- Guards: GUARDED stays; no `.sort(`, `localeCompare` in new code; existing order rules untouched.

## 7. Copy rules
No location or personal data, nothing from `docs/private/`, no em dashes, plain words, no overclaiming verbs. Product-name and SaaS rules do not apply to /roadmap.

## 8. For the owner report (veto register)
Nine unmapped topics (list, no change made); the 67 short purposes (pinned, unchanged); any fact a rewrite would have dropped; 6b (placement "Why here?" and the decision log) deferred; audit note that 10, not 5, visual placements are not applicable.
