# Batch 7b: calmer panels (PR draft)

Status: committed on `feat/roadmap-batch-7b-panels` (off 7a's head ab52044; 7a merged into dev as 1364448). Code review approved for PR creation at 573d5eb; PR into dev opened; merge review pending. Plan: `design.md` sections 3 (7b), 5 and 6, approved with amendments at db06a71.

## What changed
- **Exercise.** The Prove tab shows the leading whole sentences (up to 60 words) and a native expander, "Show the full exercise", to the complete original text. `excerptOf` (`src/roadmap/panelText.js`) is a pure function: the excerpt is always a prefix of the source, ends on a sentence or at a space (an ellipsis marks a cut inside a very long first sentence), and returns `cut: false` when the text is short enough to show whole. The complete text is always in the page (inside the closed `details` when collapsed). Open, the excerpt gives way to the full text and the control reads "Show less".
- **Criteria.** A native expander, "N criteria: tick each one when you meet it", holds the complete list. The ticks, their `textKey` keys and the Mark as Demonstrated rule are untouched. The heading keeps its "ticked / total" count.
- **Outcomes.** All shown, as before.
- **Resource rows.** Title, position ("Start here", "Practise", "Deepen", "Reference"), type badge and the placement's purpose line (purposes were stored but never shown). A "Visual" badge (text, not colour) appears only on a visual placement.
- **Resources filter.** A new "Visual" select: resources with at least one visual placement, derived from the placements (`visualResources`), each once, in the existing first-encounter order. No new flags.
- **Phone (the app's existing 640 px step).** The detail panel is a full-screen sheet. The title and the tabs stay fixed at the top of the sheet (a compact copy of the title sits in the sticky tab bar; the real heading is unchanged); the close button is 44 px. Body text is 16 px; tabs, expanders, criterion and exercise tick boxes and the "What it teaches" button are at least 44 px. The tabs wrap; they never scroll sideways. The project panel's tabs wrap too. The layer-matrix filter on Overview wraps onto a second line (it scrolled sideways before). The existing reduced-motion rule keeps the slide-in off.
- **Kept as is.** The four tabs (Overview, Learn, Prove it, Connections), the single "Why?" control, Escape to close, focus returning to the opener, the Drawer file.

## Tests
`scripts/roadmap-panels.test.mjs` (15 tests: 14 from the implementer and PN-ONCE added in verification; in the `npm test` list) with `scripts/lib/panel-entry.jsx` (real `CompetencyDetail` and `Excerpt` renders), on all 89 competencies: the excerpt is a deterministic prefix (pure tests, including a long single sentence); every exercise, criterion and outcome is complete in the rendered page, collapsed (behind the closed expander) and expanded; the criteria count equals the data; ticks and the Demonstrated rule unchanged; rows show title, position, type and purpose; badges equal the 129 visual placements row by row; the 10 "visual not applicable" decisions remain and those competencies have no badge; the filter has no duplicates and keeps order, and a resource flag without a visual placement does not count; the curriculum data hashes equal dev's; the phone CSS (44 px, 16 px, sticky bar, wrapping, reduced motion, matrix filter); the Drawer focus handling is unchanged; no dash in the new copy only. The guard test now also covers `panelText.js` and `Excerpt.jsx` (no sort or localeCompare).

## Mutation proofs (each applied, tests run, file restored)
| Mutation | Caught by (panels test) | Other files that also failed |
|---|---|---|
| exercise text truncated in the expander | PN-EXERCISE | none |
| a criterion removed from the expanded view | PN-CRITERIA, PN-CRITERIA-TICKS | none |
| a visual flag added (data) | PN-BADGES, PN-DATA | T-APPLY, T-MODEL, T-LOCK, T-BUILD, T-NOCHANGE, TX-NO-DRIFT (the data pins) |
| a duplicated resource in the filter | PN-FILTER | none |
| an em dash in new copy | PN-NO-DASH, and PN-EXERCISE (the string no longer matches) | none |

## Deviations from the ruled plan (and why)
- **Breakpoint 640 px, not 767.** The sheet already goes full width at 640 and the app's other phone rules use it; one step avoids a second breakpoint. A 375 px phone is covered either way.
- **Four tabs, not three.** The panel has Overview, Learn, Prove it and Connections; the ruling named three. Connections is untouched.
- **Purpose shown for the first time; each row says its section once (fixed by Claude in verification).** Row purposes were never displayed; the row now shows them, as the ruling asked. The implementer kept the old scope line under the purpose, so a row repeated its section text (for example "Enter a sentence; inspect embeddings, ..." twice). The panel now uses the existing `describePlacement` rule from Resource detail: a note that only repeats the section title is dropped, and a note that contains the title drops the title. New test PN-ONCE; restoring the old note line fails it.
- **Criteria are collapsed by default.** The ruling said "show the count with access to every complete criterion"; the list sits in an expander that is closed until opened. One extra tap before ticking. The test only needs the text in the page, so this is a one-line change (`open={expanded}`) if the reviewer wants it open.
- **Resource-level `visual` flag disagrees with placements.** 104 resources carry `visual: true` but only 93 have a visual placement: 28 flagged resources have none, and 17 with a visual placement are not flagged. The new badge and filter follow placements, as ruled. The Topic panel's "Visual" box still reads the resource flag (not touched: topic and data changes are out of scope). For the owner report.
- **Tab bar markup.** A compact title is repeated inside the sticky tab bar (hidden from assistive technology; hidden on desktop) so the title stays fixed with the tabs without restructuring the header.
- **Test hooks.** `CompetencyDetail` takes optional `expanded` and `initialTab` props, used only by the tests.
- **Filter option text.** "Has a visual placement (free)": all 93 resources with a visual placement are free, some with paid extras.
- **Project panel tabs wrap on a phone** (CSS only), which the ruling did not name; it removes a second sideways scroller.
- Not done, as ruled: no sequence, prerequisite, 6a evidence copy, 7a wording, curriculum data, topic or 6b change.

## Bundle (vite build, RoadmapRoute chunk)
`npm run build` passed at the implementer's build (566/566 tests, vite build, prerender, SEO check). RoadmapRoute JS: 2,406.03 kB raw and 616.46 kB gzip, against 2,404.00 kB and 615.79 kB at the 7a first build (about +2.0 kB raw, +0.7 kB gzip). CSS: 206.72 kB raw and 36.71 kB gzip, against 204.65 kB and 36.32 kB. The 7a numbers are from my 7a build; the 7a review commits were not re-measured separately.

## Verification
- **Implementer (run):** `npm test` and `npm run build` with `dist/` removed first, one build (results above and in the report); the new test file 3 times; the mutation proofs; the browser at 375 px (sheet, sticky title and tabs, 44 px targets, 16 px text, no sideways scroll, matrix filter wrapping) and at desktop width (expander opens and closes), dark mode.
- **Claude (16 Dec 2026):** `rm -rf dist; npm run build` 566 of 566 on the implementer's code, then the fixes below (panels file 15 of 15; `rm -rf dist; npm run build` 567 of 567). Browser: desktop light (Prove it: excerpt, "Show the full exercise" swaps in the complete text with no repeat, "Show less"; criteria expander with all 4 full criteria; Learn rows with purpose and a bordered "Visual" badge); Resources table "Visual" filter by hand (551 shown, then 93, no duplicates, table order kept; the one apparent order break was two different resources titled "Neural Networks"); phone 375 px light (sheet 375 by 812, nothing past the edge, every button, tab, summary, link and tick label on all four tabs at least 44 by 44 px after the fixes); desktop dark (Learn tab).
- **Fixed by Claude in verification:** the repeated section text (above); 44 px targets the implementer missed on the phone sheet (tick labels were 20 px wide; Add to focus 32 px, Open resource 36 px, resource title links 22 px, rung and connection chips 23 to 32 px, the 6a "Why this phase and layer?" summary 24 px, topic tree items 30 px), now set in the sheet's phone rules and pinned in PN-PHONE-CSS; competency IDs in chips no longer break across lines ("PM-" / "06").
- **Unverified:** screen-reader behaviour of the expanders; a real phone (an emulated 375 px viewport only). Not changed and out of scope: the Next step card repeats its section text in its title and subline (pre-existing, not a panel row).

## Review changes (7b code review, 16 Dec 2026)
- **D4 made a Batch 8 item.** `docs/roadmap-plan/batch-8/carried-from-7b.md` (G-7B-VISUAL): the Topic panel's "Visual" box reads the resource-level flag while the badge and filter read placements, and they disagree for 45 resources (28 flagged with no visual placement, 17 with one but unflagged). Batch 8 resolves the Topic panel against the placement meaning, with no flag change, and adds a regression test on a disagreeing resource. The Topic panel is not changed in 7b.
- **Phone dark after the fixes (Claude):** 375 by 812 sheet in dark mode, all four tabs with every details open: 0 targets under 44 by 44 px (14, 21, 22 and 18 targets measured), nothing past the right edge, page width 375.
- **PN-FILTER asserts the label's claim:** every resource the Visual filter returns has `cost: "free"` (93 of 93; 3 of them also carry paid extras, shown as "Free · paid extras"), and the option text is pinned.

## For the owner report
- The 28 and 17 resource-flag mismatches above.
- Criteria collapsed by default (one-line change if unwanted).
- The purpose line is now visible on every row, so the 7a purpose rewrites are now what a learner reads.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
