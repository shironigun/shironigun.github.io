# Batch 7 plan: Calmer panels (plan only, nothing built)

Branch `feat/roadmap-batch-7-calmer-panels`, off dev 7d3ef49 (6a merged as PR #42). Sources: panel-visuals audit, tabs-final Today rows, pr-5a item 4, Batch 2 follow-ups.

## Biggest gap first
The audit's headline number is stale. [Certain] Batch 2 already shrank the resource "use" text: the `use` field is now a copy of `scope` (median 10 words, max 31, same as scope), so the "167 words" target is met. The real overruns are the three authored fields: exercise, criteria and outcomes. Rewriting those is the risky part (they ARE the proof model), and the audit's own rule says never cut them. So Batch 7 is mostly "restructure and expand-on-demand", not "shorten".

## 1. Measured (86 spec competencies + 3 ladder; counts from curriculum.json)
- Panel text, authored fields plus resource lines: median 470 words, max 813 (audit said 566 / 1,113, before Batch 2).
- In budget now (of 86): summary 25-40: 44; why 20-35: 73; outcomes 40-65: 24 (median 74, 5 bullets, range 3-8); exercise <=90: 12 (median 124, max 246); criteria 45-75: 16 (median 95, 5 items, range 3-8); evidence 10-25: 42 (max 53); industry 15-30: 67.
- Placements 545. Purpose words: median 12, min 6, max 19, none over 20, but 67 are under 10 (spec says 10-20). Scope/use: median 10, 227 under 10, 4 over 20.
- "Consult when/for" purposes: 52 placements, not 3. The 3 flagged (PM-08 anthropic-success-criteria, PM-10 intercom-rice, PM-20 litellm-fallbacks) are START slots; the rest sit on PRACTISE/DEEPEN/REFERENCE where "Consult" is legitimate. [Certain]
- START RESOLUTION: 14 placements, listed in proposal-r2.md:243 (only 7 rows show there; the other 7 are the "7 keep/7 revert" pairs in decision-packet F5). Their purposes still describe the displaced resource's old role.
- Topics: no topic list is empty in `curriculum.json`; the "9 empty topics" are topic nodes whose `res` list is empty after Batch 2 (before-after.md:45): AI-06 Python HTTP clients, AI-09 Data models and storage, AI-19 Context files, AI-25 Tracing across agents, AI-26 Roots, AI-30 Synthetic data, AI-31 Skills and extensions, GV-07 Governance metrics, PM-22 Portfolio case. Need a measured recount (probe in 7a step 1).
- Visuals are already applied: 129 placements flagged, 76 of 86 competencies have one; the 10 without (PM-05, PM-10, PM-11, PM-17, AI-02, EV-07, EV-12, EV-13, EV-17, GV-13) are exactly DEC-007..016 "visual-not-applicable". Nothing to place. Gap: the audit's "Visual" badge and Resources filter do not exist (only a "◈ visual" text in CompetencyDetail.jsx:248). Note: the audit counted 5 not-applicable; the register has 10. Reconcile in the report.
- Today (TodayView.jsx): tiles "Demonstrated" (with Learn complete/Validated not separate), funnel names `FUNNEL_STEPS` = Unlocked, Learnt, Exercise, Criteria, Evidence, Demonstrated (logic.js:659; "resources done" wording no longer appears, so the rename is partly done), Recent activity already names Demonstrated/Validated but the session event reads "Xh on <title>", "Weekly pace" has no activity label.
- Ladder: `Learn {met} of {n} demonstrated` (LadderView.jsx:361, 483, 526). The word "demonstrated" is there; the risk is "Learn" reading as "Learn complete". Low severity.

## 2. Fact-inventory method (applies to every rewritten text)
1. Freeze: `docs/roadmap-plan/batch-7/frozen.json` = before text of every field to be changed (id, field, text, sha).
2. Inventory: per item a `facts` list (entity, number, threshold, deliverable, condition, standard), extracted by script (capitalised names, digits, quoted terms, `>=`, "within", "at least") then confirmed by the owner. Mark each fact CONFIRMED or UNCONFIRMED; unconfirmed facts block the rewrite.
3. Rewrite is data only; the new text may add nothing. Each fact has a status: KEPT (appears in new text), MOVED (appears in the expandable detail of the same item), DROPPED (needs owner approval, listed in the report).
4. Reviewer gets a before/after table per item with word counts and fact coverage, plus a rollback (the frozen file restores any field).

## 3. Split
- **7a, text and data (own PR):** (i) 14 START RESOLUTION purposes plus the three START "Consult" starts rewritten; (ii) the 67 purposes under 10 words brought to 10-20 (only where a recorded fact supports it, else left and listed); (iii) 9 empty topics: rename, merge or remove per owner decision, never invent resources; (iv) Today and Ladder wording (relabels below); (v) exercise/criteria/outcomes only if the owner approves each (see Q1).
- **7b, panel redesign (own PR, after 7a):** keep tabs Overview / Learn / Prove it; defaults vs expand table from the audit; exercise and criteria show a short summary plus the full text in an expander (no text deleted from data); resource row = title, position, type, purpose; "Visual" badge and Visual filter in Resources; phone full-screen sheet with fixed title, close and tabs, 16 px text, 44 px targets, no horizontal chip carousels, reduced motion respected. One "Why?" link per panel stays as 6a built it.
- Sequence rules, prerequisite meaning and 6a evidence copy are untouched in both.

## 4. Relabels in 7a (from pr-5a item 4)
- Tiles: Learn complete, Demonstrated, Validated as three counts; none implies capability from course completion.
- Funnel: rename stages to plain events ("Learn complete", "Exercise done", "Criteria met", "Evidence added", "Demonstrated", "Validated"), subtitle "Not a job-readiness measure". One calculation shared with tiles and matrix.
- Recent activity: real event names (session logged, exercise done, demonstrated, validated, project milestone).
- Weekly pace: label "Activity, not progress".
- Ladder: "Learn requirements demonstrated 3 of 5".
- "Next move" card keeps reading `nextUp`.

## 5. Tests and guards (5a-6a style)
- `scripts/roadmap-text.test.mjs` on real data: every purpose 10-20 words (except an explicit short-list pinned by id, to shrink only); no em dashes in any roadmap text or copy; for each rewritten item every capitalised entity and number in the new text exists in the frozen old text or the resource record (`ENTITY-SUBSET`); every old fact is KEPT or MOVED or listed in an approved DROPPED file; criteria count and exercise deliverable count unchanged (`CRIT-COUNT`); no new `learn` placement, order or prerequisite change (hash of the order fields equals dev).
- START purposes must not start "Consult" (START-NO-CONSULT); the three named ones pinned.
- Mutation proofs (each caught): add an invented number to a purpose; drop a named entity; make a purpose 9 and 21 words; put "Consult when" on a START; reorder two placements; add an em dash; delete a criterion.
- Today/Ladder render tests via the existing esbuild entries: three separate counts present, funnel names closed set, the 6a `LABELS` untouched, activity labels from a closed set.
- Guard files: GUARDED stays; the text test is added to the guard's file list; no `.sort(`/`localeCompare` in new code.
- 7b: render tests for tab content (summary shown, full text still in the DOM or behind a button), a CSS check for a 44 px min target, a build size note (RoadmapRoute chunk delta), browser check at 375 and 1280 px, light and dark.

## 6. Copy rules
No location, no personal data, nothing from `docs/private/`; no em dashes; plain words; product-name and SaaS rules do not apply to /roadmap; no verb that overclaims what he did; testimonials not involved. AI drafts, he approves each rewritten item.

## 7. Open questions (recommendation each)
1. Exercise, criteria and outcomes are the proof model and mostly over budget (12, 16 and 24 of 86 in budget). Rewrite the data or only collapse it in the UI? **Recommend UI collapse only (7b); no text change unless the owner approves a specific item.** [Likely]
2. Is the 10-20 word purpose rule binding for the 67 short ones? **Recommend extend only where a recorded fact supports it; otherwise pin the list and leave.** [Likely]
3. The audit named 5 visual-not-applicable, the register has 10. **Recommend treat 10 as truth; fix the audit note in the report.** [Certain on the data]
4. 52 "Consult" purposes exist beyond the 3 START ones. **Recommend change only START and the 14 resolution slots; keep Consult elsewhere.** [Likely]
5. The 9 empty topics: rename, merge or remove? Needs a content owner call; **recommend list per topic with a default of "merge into the topic that teaches it" and do not delete AI-26 / Roots without approval.** [Guessing]
6. Is a 7a/7b split acceptable (two PRs)? **Recommend yes; 7a is data and wording only, 7b is layout only.**
7. Reviewer sign-off on the funnel names (6 stages incl. Validated). **Recommend yes, if Validated stays a separate, rarer state.**

## 8. Coordinator's notes (Claude), added before review
- **Owner steps cannot run in this pass.** The plan's "owner confirms" steps (the fact inventory, DROPPED facts, rewrites of exercise, criteria or outcomes, topic merges) have no owner available until the end. Under the delegation the reviewer confirms; anything that changes the proof model or the curriculum structure goes to the owner's consolidated veto register instead of into code.
- **Topic merges lose saved progress.** Topics hold learner ticks (`store.js`, `raw.topics`), and an import drops ticks for topics no longer in the roadmap (`store.js:403`). The unit-key lock covers resources only. So merging or removing any of the 9 empty topics would silently discard saved ticks. Recommend: no topic merge or removal in 7a; show an honest empty state ("No resource yet") and list the 9 for the owner.
- **Short purposes:** extending the 67 purposes under 10 words invites invented text. Recommend: leave them unless a recorded fact supports a longer purpose; pin the list.
- **6b:** placement "Why here?" has no placement data beyond the position and purpose already shown, and the decision log waits for the owner audit. Recommend not building 6b in this pass; both go to the owner report.
