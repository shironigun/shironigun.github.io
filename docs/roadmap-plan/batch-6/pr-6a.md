# Batch 6a: the evidence surfaces (PR draft)

Status: committed on `feat/roadmap-batch-6-evidence` (08ae9df; first review fixes 9cc1472 and e5c9782; second review fixes e51d284). PR #42 open into dev; merge review pending. Plan: `design.md` (confirmed at 8785e8a).

## What it does
- **Why required?** (competency Connections tab, project "Related work"): the recorded type (knowledge, capability, artifact), what breaks without it, confidence. Native `details` widgets, so they work from the keyboard and at phone width, with existing tokens.
- **Why recommended?**: the recorded benefit, or "No benefit recorded." (35 links).
- **Project prerequisites:** "No recorded reason." for all 37 (29 on the five main projects, 8 on the two mini-projects; the data has no project records), drawn apart from a documented row (dashed edge, grey text).
- **Why this phase and layer?** (competency Overview): phase objective, why here, the recorded decision type (evidence-supported, judgement or mixed), confidence, "would change if", sources with level; layer why and sources. Ladder competencies have no layer, so only the phase shows.
- **Why it is here** (resource detail): the recorded reason, source, verified date or "Not verified.", status. Resource level only; placement "Why here?" is 6b.
- **How this roadmap is ordered** (`/roadmap?view=method`, not a toolbar tab; linked from Overview and from the phase "Why?" panel): what is recorded (counts computed), layers, phases, the source registry in id order with level, verification state and scope exactly as recorded, the "verifying a source does not prove every claim" note, and "Where the record stops".
- Model: `src/roadmap/evidenceModel.js` (pure). Every string is a field from the data, a label from the closed `LABELS` list, or a count computed from the data. Lists inherit the shared sequence models; ids are bucketed, never sorted, and never read from key order.

## Disclosures
- Not built, as ruled: the decision log, placement "Why here?", per-rank explanations, inclusion tests, ratings and scores, any new evidence data. The method page links to none of them and says the record stops there.
- 7 required and 4 recommended rows belong to the ladder competencies (no spec records). They show "No recorded reason." or "No benefit recorded." The method page counts only spec records.
- The method page counts the 89 competencies in the curriculum (86 spec plus 3 ladder).
- Each Map phase card has a "Why this phase?" control in its existing badge row (node height unchanged), and the Help dialog links to the method page. Both were missing from the first build and were added in review (see "Changes from the approved plan").
- The "Why?" rows state the data's own words; a recorded text that says "complete" (a phase reason) is shown as recorded.

## Tests
`scripts/roadmap-evidence.test.mjs` (17 at the PR head: 12 in the first build, 5 added in review; in the `npm test` list) and one guard test: coverage on real data (expected numbers read from the JSON files, never the model), stripped-fields fixture (only labels come back), verification honesty, limits counted from data (and following an edited file), order on 12 shuffles, real renders (a row shows its own record, not a neighbour's), wiring of every view and the route, the method page content, scope (no decision log, no em dash). Guard: three new files guarded; `Object.keys/entries/values`, `.concat(` and `.flatMap(` banned there; no decision-log text.

## Mutation proofs (each applied, tests run, file restored; all caught)
Default reason (no record, and no whatBreaks); blocked shown as verified; not re-verified shown as current; limits count hard-coded; order from the source array; order from `Object.keys`; a "Why?" reading the wrong record (from and to swapped); a panel wired to the wrong list; a decision-log link on the method page.

## Bundle (vite build, RoadmapRoute chunk, lazy: loaded only for /roadmap)
| | raw | gzip |
|---|---|---|
| before (43afadb + plan) | 2,243,185 | 589,156 |
| after | 2,401,388 | 616,343 |
| change | +158,203 (+7.1%) | +27,187 (+4.6%) |
The main site chunk (index) is unchanged (568,068 raw, 178,819 to 178,818 gzip). No other lazy chunk changed. Most of the increase is `prerequisites.json` (118,384 bytes, 16,404 gzip), which now ships with the roadmap. I kept it static: the roadmap route is already lazy, the panels would need loading states, and the cost is under 5%. If you want it smaller, the records can be loaded on first "Why?" open (about 16 KB gzip saved at load, one async state in four panels).

## Verification
- Implementer: `npm run build` 527 of 527 at the first build, 530 after the first review (dist removed first; 532 at the PR head, see below and CI run 49760218565); the 5a/5b/5c/6a files run 3 times; mutation proofs; real renders through esbuild.
- Claude (browser, 16 Dec 2026): EV-02 (Overview disclosure with phase, exit capabilities, layer and its "Does not claim"; Connections "Why required?"), P1 and P5 project rows, the NIST resource panel, the method page. Keyboard: Enter opens and closes the Overview disclosure with focus kept on its summary. The Map "Why this phase?" control is on all 6 phase cards; phase 4 opens `?view=method#phase-4` with focus on that section at the top, phase 1 likewise at phone width. The Help dialog's link closes the dialog and opens the method page. Phone width, dark mode: P1 panel, NIST panel and method page have nothing past 375 px; the no-reason rows read rgb(236,237,239) on near-black. At the phone fit zoom the canvas scales the phase badge row, so the control renders about 28 by 6 px until the learner zooms in, like all card content. **Not verified by Claude:** every other resource panel; keyboard on the other disclosures (all native `details`).
- Unverified: visual spacing of the new rows inside the panels; contrast of the dashed "no reason" rows in dark mode (existing tokens only).

## Review changes (ChatGPT, 08ae9df)
- The phase panel and the method page now show each phase's recorded exit capabilities under "By the end of this phase" (all 6 phases tested for the actual text).
- The competency Overview disclosure now shows the layer's recorded "Does not claim" boundaries (all 4 layers tested).
- Map phase entry point: the phase milestone card has a "Why this phase?" button in its badge row. It opens `/roadmap?view=method#phase-N`; the page scrolls to that phase and focuses it. The button sits in the existing badge row, so the node height is unchanged and no layout test moved.
- The Help dialog (first step) links to the method page. Following the link ends the dialog the same way "Skip setup" does (setup choices are not saved).

## Changes from the approved plan
- **Map "Needs X first" has no reason text.** On the Map that surface is a relation highlight and a card label ("Required first" in the key and the card's accessible name), not a list. I did not put reasons into it. The reason is in the panel the card opens (Connections tab, "Why required?").
- The first plan row put "Why this phase?" on the phase node; the first 6a build omitted it. It is now built (above).
- The first 6a build omitted the Help link; now built.
- Ladder competencies (no spec records) show the empty labels; the method page counts spec records only.
- Project prerequisites: 37 in total (29 on P1 to P5, 8 on M1 and M3); the page's 37 is right.

Tests now: 17 in `roadmap-evidence.test.mjs` (3 added in the first review: EV-EXIT x2, EV-PHASE; 2 in the second: EV-ANCHOR, EV-HISTORY). Mutation proofs added, each caught: exit capabilities removed (panel, method page); doesNotClaim removed; the Map control pointing at the wrong anchor; the page anchoring the wrong phase.

## Second review fixes
- **History:** `writeUrl` moved to `src/roadmap/routeUrl.js` and now compares the current address hash included, so the same `?view=method#phase-N` is not pushed twice. EV-HISTORY drives it with a stand-in window.
- **Anchors:** `anchorFor(hash, idx.phases)` keeps only an anchor that names a real phase (six today); `#phase-9`, `#phase-0` and others are dropped. EV-ANCHOR covers the six valid anchors and the rejects.
- **Accessible names:** each Map control is named "Why this phase? Phase N, <name>". The visible text is unchanged and starts the name (WCAG 2.5.3).
- **Mutation proofs (all caught, one failing test each):** the hash dropped from the comparison, a phase-1-to-9 pattern back in `anchorFor`, and the accessible name removed.
- **Claude, browser:** the six names read correctly; the phase 1 control opens `#phase-1` and Back returns to `?view=map`; a fresh load of `#phase-9` gets no focus and no scroll. Build 532 of 532.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
