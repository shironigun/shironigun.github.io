# Consolidated veto register (verified 16 Dec 2026)

Scope: the external reviewer's delegated decisions, Batches 2 to 8b. None is owner-approved; each stands unless the owner vetoes it. Citations are `path:line`, relative to `docs/roadmap-plan/`, as of the Batch 8b PR. "register" means `batch-2/decision-register.md`.

Types: RULING, DEVIATION, RISK, DEFERRED, NOTE.

## Release gates
- NOTE RG-1 (an older open tab drops unit ticks) is fixed in Batch 8a (B8-1 to B8-6). Disposition: mitigated and tested, residual risk until older tabs are reloaded. `release-gates.md:10-28`
- RULING RG-1 came from the external reviewer under delegation, 15 Dec 2026, and is not owner-approved. `release-gates.md:8`
- RISK An older tab that is never reloaded keeps writing copies without units; each is repaired on the next read by a new tab. `release-gates.md:22`
- RISK Backups exported by older apps have no units; restoring one clears the ticks (with a warning and Undo). `release-gates.md:23`
- RISK A fresh load of an older build after a newer one wrote is not guarded; this release cannot cause it. `release-gates.md:25`
- NOTE Release instruction for the owner: after the deploy, reload every open roadmap tab on every device. `release-gates.md:26`
- RULING No dev to main until 5c is merged, the full cross-tab suite passes and the Batch 8 gates are resolved. `batch-5/design.md:130`
- NOTE Status of that rule: 5c is merged (PR #41, 43afadb); the cross-tab suite and gate matrix pass in 8b (598 of 598, built-app runs 8 of 8 in all four runs). `batch-8/pr-8b.md:5-6`, `batch-8/gates.md:36-58`
- RULING No dev to main without the owner's explicit go-ahead after the audit and this veto register, then live verification including older-tab recovery. `batch-8/design.md:101`

Still open before release:
- NOTE 8b was approved for PR creation by the external reviewer at ee595fa (16 Dec 2026); this register is part of that PR.
- NOTE The owner's go-ahead, the dev to main merge and the live-site check (including that reloading picks up the new app, and older-tab recovery) are not done. `batch-8/design.md:74`, `batch-8/design.md:101`
- NOTE RG-1 stays open until older tabs are reloaded after deploy. `release-gates.md:28`

## Batch 2 (content)
- RULING 6 cross-layer HARD links kept as exceptions. AI-01>SF-01 cites DEC-002 (owner); the other five (AI-06>SF-03, EV-03>PM-08, GV-07>PM-19, GV-09>AI-27, GV-10>PM-16) are delegated, recorded as DEC-030 to DEC-034, not owner-approved. `batch-2/decision-register.md:7-16`, `batch-2/decision-register.md:134`, `batch-2/delegated-decisions.json:5-9`
- RULING A delegated decision never satisfies a check that requires an owner decision. `batch-2/decision-register.md:17`
- RULING AI-01>AI-10 added as a HARD link (reviewer's wording); HARD links go from 174 to 175. `batch-2/decision-register.md:127-131`, `batch-2/proposal-r2.md:119`
- RULING EV-13 / Langfuse gets a narrow ALLOWED entry, not a HARD link. `batch-2/decision-register.md:78`, `batch-2/decision-register.md:131`
- RULING Project P4 moves from phase 4 to phase 5 (a project data edit). `batch-2/decision-register.md:69`
- RULING 7 placements were dropped with no REMOVED line in the spec; ruled intentional and recorded as DEC-035 to DEC-041. `batch-2/decision-register.md:35`, `batch-2/delegated-decisions.json:10-16`
- RULING The visual addendum beats REMOVED lines (python-tutor, aiatlas-llm-basics, arena-ai). `batch-2/decision-register.md:37`
- RULING Unit rule R3 final targets: 59 sectioned resources, 145 keys, 535 active units (14 MERGE, 2 PARTIAL, 15 SPLIT). `batch-2/decision-register.md:164-165`
- RULING rpsychologist-confidence-intervals is MERGE (overturning the r2 SPLIT) after the source-page check. `batch-2/decision-register.md:157`
- RISK online-wardley-maps is MERGE on spec text only (the page never rendered); honeycomb-sandbox is SPLIT, with the slow-checkout detail unconfirmed. `batch-2/unit-spot-check-2026-12-15.md:9`, `batch-2/unit-spot-check-2026-12-15.md:12`
- RISK 35 of 40 downgrades have no benefit line (kept as acknowledged records). `batch-2/decision-register.md:20-22`, `batch-2/before-after.md:44`
- DEFERRED 9 topics have no resource of their own (AI-06, AI-09, AI-19, AI-25, AI-26 Roots, AI-30, AI-31, GV-07, PM-22); they stay empty and go on the content follow-up list. `batch-2/decision-register.md:39`, `batch-2/before-after.md:45`
- RULING 17 retired resources; their ticks move to `archived.resources`. `batch-2/decision-register.md:40`
- NOTE 10 NEW resources: all free and current, verified 2026-12-15 in a browser check by Claude; the "why" sentences were drafted by Claude. `batch-2/decision-register.md:141`, `batch-2/live-check-2026-12-15.md:3`
- DEVIATION Purpose minimum lowered from 10 to 6 words (a floor, no padding). 67 placements have purposes under 10 words and are pinned. `batch-2/decision-register.md:55`, `batch-7/design.md:7`, `batch-7/design.md:16`
- RISK The spec's verdict count (81 KEEP, 26 REMOVE in the header) does not reproduce (75 and 33 when parsed); left unresolved. `batch-2/decision-register.md:52`, `batch-2/before-after.md:46`, `batch-3/before-after.md:29`
- RISK 31 competencies change their START; Learn can reopen for a learner who ticked only the old core resource. Disclosed, not migrated. `batch-2/decision-register.md:82-87`, `batch-2/before-after.md:37`
- RISK A new learner is offered 11 starting points, not 9. `batch-2/before-after.md:39`
- RULING NIST draft-successor note on 9 placements; re-verify after Feb 2027. `batch-2/decision-register.md:64`, `batch-2/decision-packet.md:325`
- RISK The reference tier cap is 5 with no headroom. `batch-2/before-after.md:51`

## Batch 3 (sequence)
- RULING Order is (phase, rank) with HARD prerequisites first; layer is a label only (this overrides the written rule "prerequisites, layer, phase, rank"). `batch-3/design.md:103`, `batch-3/design.md:116`
- RULING LD-01 to LD-03 are one unordered group after the ranked phase-6 items. `batch-3/design.md:116-117`
- RULING Recommended links never order or block. `batch-3/design.md:116`
- RISK 9 topic-only resources are outside the spec list and unexplained; the spec says 107 resources but parses to 108 ids. `batch-3/before-after.md:29-36`

## Batch 4 (units)
- RULING Learn = START plus every PRACTISE unit (about 3.3 ticks per competency). `batch-4/design.md:72`, `batch-4/design.md:83`
- RULING Read-time fallback, no migration; an old whole-resource tick on a sectioned resource completes nothing. `batch-4/design.md:30`, `batch-4/design.md:83`
- RISK Same-version last-writer-wins can lose a tick across devices; accepted and out of scope (a sync redesign). `batch-4/design.md:83`, `batch-4/design.md:89`, `release-gates.md:27`
- RISK No browser check was done for Batch 4 at the time. `batch-4/before-after.md:36`

## Batch 5 (tabs)
- RULING Next up is one item plus up to two "Then"; focus, priority, hours and dependents never change order. `batch-5/design.md:132`
- RULING The career readiness gauge is removed; "Target rung progress" replaces it. `batch-5/design.md:136`
- RULING "Importance" filter becomes "Where it fits"; the 24 resources with no mapped topic stay off the map (they stay in the table). `batch-5/design.md:138-139`, `batch-5/design.md:11`
- RULING Projects order is CH2 P1 CH1 M1 P2 CH3 P3 CH4 P4 CH6 CH5 M3 P5. `batch-5/design.md:274`, `batch-5/design.md:318`, `batch-5/pr-5c.md:14`
- DEVIATION The Projects line is 1888 px wide at 100% (was 1816). The Fit-zoom check was left to Batch 8 and is now done: at 1920 px wide Fit picks 97% and shows all 13 items; at 1280 px Fit stops at its 70% floor and the line end scrolls. `batch-5/pr-5c.md:17`, `batch-5/pr-5c.md:49`, `batch-8/gates.md:54`
- DEVIATION The Ladder rung bar is the share Demonstrated, not a weighted score. `batch-5/pr-5a.md:21`
- RISK A filtered Map can look lopsided because cards sit by sequence-index parity. `batch-5/pr-5a.md:22`
- NOTE The earlier risk "continuation hub for a run starting with a tie slot is untested" is closed: a synthetic fixture test was added afterwards (pr-5c.md:55 still says untested; line 58 supersedes it). `batch-5/pr-5c.md:55`, `batch-5/pr-5c.md:58`
- NOTE The P2 and P4 continuation hubs were checked by eye in 8b (pass). `batch-8/gates.md:55`

## Batch 6 (evidence)
- DEFERRED 6b (decision log and placement "Why here?"): the log needs an owner audit before any public release; its entries name ChatGPT or the owner and carry repo paths, and the repo is public. `batch-6/design.md:25`, `batch-6/design.md:61`, `batch-6/design.md:65`
- RULING 37 project prerequisites show "No recorded reason." (the ruling said 29; the data has 37: 29 on P1 to P5 and 8 on M1 and M3). `batch-6/pr-6a.md:8`, `batch-6/pr-6a.md:51`, `batch-6/design.md:65`
- RISK The method page shows the data gaps as "Where the record stops": 35 of 153 recommended links with no benefit, 0 of 86 rank reasons, no reasons for project prerequisites. `batch-6/design.md:16`, `batch-6/design.md:45`, `batch-6/design.md:53`, `batch-6/pr-6a.md:11`
- DEVIATION The Map "Needs X first" has no reason text; the reason is in the panel the card opens. `batch-6/pr-6a.md:47`
- DEVIATION The RoadmapRoute bundle grows 7.1% raw (+158,203 bytes, +27,187 gzip), mostly `prerequisites.json`; loading it on first "Why?" open is an option. `batch-6/pr-6a.md:27-33`
- NOTE The decision log (DEC-001 to DEC-050, 44 entries, six retired) sits in `evidence.json`, which the design describes as already bundled, so 6a adds no new exposure of that text. `batch-6/design.md:22-25`, `batch-6/design.md:49`

## Batch 7 (calmer panels)
- RULING Q1 to Q8: UI collapse only; the 67 short purposes pinned; 10 visual placements are not applicable (the audit said 5); non-START "Consult" purposes kept; no topic change; 6b deferred. `batch-7/design.md:7`, `batch-7/design.md:64`
- RULING The Today funnel is cumulative; Validated is a subset of Demonstrated; subtitle "Not a job-readiness measure." `batch-7/design.md:41-45`
- DEVIATION (approved by the reviewer, 7a code review) 7a Ladder line reads "Competencies demonstrated: N of M", not the ruled "Learn units completed". The number is competencies demonstrated, so the ruled label would misstate it. `batch-7/pr-7a.md:16`, `batch-7/pr-7a.md` "Review rulings"
- DEVIATION (approved by the reviewer, 7a code review) 7a funnel counts a stored Demonstrated status as having reached the earlier stages, so the funnel, header, matrix and Ladder agree. `batch-7/pr-7a.md:18`, `batch-7/pr-7a.md` "Review rulings"
- DEVIATION (disclosed, merged after review; no separate ruling recorded) 7a rewrote 10 purposes, not 17 (the plan double-counted); 4 stay unchanged (PM-07, PM-16, PM-17, PM-18); PM-08 START stays at 9 words. `batch-7/pr-7a.md:14-15`
- DEVIATION (accepted by the reviewer in the 7a re-review) 7a Learn tile copy reads "Learn recorded complete. On its own, this is not Demonstrated.", not the reviewer's proposed "Not yet demonstrated", because the Learn stage is cumulative. `batch-7/pr-7a.md:45`, `batch-7/pr-7a.md` "Review rulings"
- DEVIATION (approved by the reviewer, 7a code review) 7a topic empty state "No resources currently mapped to this topic." is unreachable on today's data (the nine unmapped topics inherit the competency's resources). `batch-7/pr-7a.md:17`, `batch-7/pr-7a.md` "Review rulings"
- DEVIATION 7b breakpoint is 640 px, not 767. `batch-7/pr-7b.md:27`
- DEVIATION 7b panel has four tabs (Overview, Learn, Prove it, Connections), not the three the ruling named. `batch-7/pr-7b.md:28`
- DEVIATION 7b criteria are collapsed by default (one extra tap before ticking; a one-line change to open them). `batch-7/pr-7b.md:30`, `batch-7/pr-7b.md:54`
- DEVIATION 7b shows each placement's purpose on every row for the first time, so the 7a purpose rewrites are now what a learner reads. Each row says its section once (fixed in verification, test PN-ONCE). `batch-7/pr-7b.md:29`, `batch-7/pr-7b.md:55`
- DEVIATION 7b Resources filter option reads "Has a visual placement (free)"; all 93 such resources are free, 3 with paid extras. `batch-7/pr-7b.md:34`, `batch-7/pr-7b.md:50`
- DEVIATION 7b project panel tabs wrap on a phone (CSS only), which the ruling did not name. `batch-7/pr-7b.md:35`
- DEVIATION 7b repeats a compact title inside the sticky tab bar (hidden from assistive technology) and adds test-only props `expanded` and `initialTab`. `batch-7/pr-7b.md:32-33`
- RISK 104 resources carry `visual: true` but only 93 have a visual placement (28 flagged with none, 17 with one but unflagged, 45 in all). 7b's badge and filter follow placements; the Topic panel was left reading the flag. Resolved in 8b (G-7B-VISUAL below). `batch-7/pr-7b.md:31`, `batch-7/pr-7b.md:48`, `batch-8/carried-from-7b.md:4-6`
- RISK 7b screen-reader behaviour of the expanders and a real phone are unverified (an emulated 375 px viewport only). `batch-7/pr-7b.md:45`
- NOTE 7b bundle: RoadmapRoute JS +2.0 kB raw, +0.7 kB gzip against the 7a first build. `batch-7/pr-7b.md:39`
- NOTE 7b Claude fixes in verification: 44 px targets the implementer missed on the phone sheet, repeated section text, competency IDs breaking across lines. `batch-7/pr-7b.md:44`

## Batch 8a (RG-1 fix)
- RULING B8-1 The reset guard compares active tombstone sets, not timestamps. The shadow stores a cleaned snapshot of `challengeReset`; units clear only if the older copy has an active reset absent from that snapshot. `batch-8/design.md:87`
- RULING B8-2 If the shadow write fails while the main write succeeds, the save is reported as not fully durable. `batch-8/design.md:88`
- RULING B8-3 Recovery saves the repaired schema-4 state and shadow, marks the change for sync, avoids any storage-event loop, and notifies once. `batch-8/design.md:89`
- RULING B8-4 The raw incoming schema is captured before `sanitize`; missing and schema 3 recover; schema 4 with `units: {}` clears; a future schema keeps the existing rejection. `batch-8/design.md:90`
- RULING B8-5 Tests cover corrupt shadow, failed shadow write, old copy with no new reset, new reset, undone reset, and no loop; paths A, B and C run against the real store. `batch-8/design.md:91`
- RULING B8-6 The backup warning applies only to a backup with no `units` field; the count is computed at confirmation; `applyBackup` still lets the backup win; Undo is tested. `batch-8/design.md:92`
- RULING Q2 backup wins with a summary line and Undo; Q6 same-version last-writer-wins stays accepted and out of scope; Q7 8a merges into dev, then 8b branches from it. `batch-8/design.md:97-98`
- RULING A gate failure needing a change to curriculum structure, sequence semantics or proof-model meaning stops for a separate ruling. `batch-8/design.md:99`
- DEVIATION A failed shadow-only write reports the whole save as failed ("not saved anywhere yet" banner) although the main key saved; the durability state has no partial level. `batch-8/pr-8a.md:44`
- DEVIATION On a sync pull with recovery, the recovery toast replaces the "Loaded your progress from GitHub" toast, so that toast's Undo button is gone (Undo still works through the stack). `batch-8/pr-8a.md:45`
- DEVIATION The restore line's count is live while the dialog is open, not frozen at the confirm click. `batch-8/pr-8a.md:46`
- DEVIATION `inspectBackup` gained `fromOlder` and `summary.noUnits`, and the PATH-1 registry needed three line edits; neither was named in the ruling. `batch-8/pr-8a.md:47`
- DEVIATION Schema 0, a missing schema and non-numeric schemas all count as older (the ruling names missing and 3). `batch-8/pr-8a.md:48`
- RULING (8a review fix) When a tab that is already running receives a storage event carrying a newer-schema copy, it keeps its in-memory state, shows one toast, does not overwrite the newer local copy (it writes nothing to this browser), and blocks progress-sync reads and writes until reloaded. Connection setup may still make the token check and gist discovery requests (the precision note below). A fresh load of an older build after a newer app has written is not covered by this; it stays a separate residual risk (below). `batch-8/pr-8a.md:58-62`
- NOTE Precision (external reviewer, 16 Dec 2026): `connect()` checks the token (`/user`) and finds the gist (`/gists` list) before `syncNow`, so those two requests happen before the stale-tab guard; neither reads nor writes progress. `batch-8/pr-8a.md:64`
- RISK Not checked in 8a: real browsers (two real tabs, a real `storage` event, a real older build); the React `UnitsNote` was never rendered; the two-tab loop was reasoned, not run; a browser with no shadow yet was reasoned, not run. The built-app check was left to 8b. `batch-8/pr-8a.md:53-55`
- NOTE Closed in 8b: two real tabs with a real `storage` event in both directions (older copy repaired with the ticks kept; newer copy left byte-identical and the tab stops saving), and the rendered restore line. Still not run: a real older build. `batch-8/pr-8a.md:56`, `batch-8/gates.md` (RG-1 row)
- RISK Not covered: a fresh load of this app after a newer app wrote (a stale cached page opened later) still sanitises the newer copy. `batch-8/pr-8a.md:63`

## Batch 8b (gates, simulation, G-7B-VISUAL)
- RULING B8-7 The existence guard checks each named test ID is a registered `test(...)` in a file in the `npm test` list. `batch-8/design.md:93`
- RULING B8-8 The gate matrix gives every tabs-final line its statement, test IDs, file, existing or new, and browser scenario and result; no silent omissions. `batch-8/design.md:94`
- RULING B8-9 Built-app checks record build commit, browser, viewport, action sequence, expected and observed DOM values and pass or fail, including the recovery toast appearing once and repaired ticks persisting after a reload. `batch-8/design.md:95`
- RULING B8-10 In the simulation, Next up is the first ready (unlocked) not-done item; a unit tick may reach resources-done and no further; export/import compares meaningful progress. `batch-8/design.md:96`
- RULING Rule A for G-7B-VISUAL (external reviewer, 16 Dec 2026): if the topic's competency has a learn line for the resource, that line's `visual` decides; only with no line does "visual in any placement" apply. No curriculum flag or data file was touched. `batch-8/pr-8b.md:9`, `batch-8/carried-from-7b.md:8`
- NOTE G-7B-VISUAL numbers: 8404 (topic, resource) pairs; 6338 decided by a learn line; 2066 use the fallback, in 408 (competency, resource) groups (346 pairs in 63 groups to visual, 1720 pairs in 345 groups to not visual; 91 groups have the resource flag set). `batch-8/pr-8b.md:21`
- NOTE Against the old behaviour (resource-level flag), 535 pairs change: 289 become Visual and 246 stop being Visual; the Visual box holds 1514 pairs now (1471 before). No competency has two lines for one resource that disagree. `batch-8/pr-8b.md:22-23`
- DEVIATION Next up in the simulation includes the shipped resume rule (TAB-NEXT: first ready in-progress item among ready slots, else first ready), not plain "first ready". Accepted by the reviewer (16 Dec 2026). `batch-8/pr-8b.md:48`
- DEVIATION Gate failure found and fixed in the same change: `TX-TOPIC-NINE` failed after G-7B-VISUAL (the "Taught as part of ..." note was lost); the Visual box now carries it when it is the only box. `batch-8/pr-8b.md:10`, `batch-8/pr-8b.md:49`
- DEVIATION Guard exception: `progress-write-scan` (PATH-1) skips `qa-roadmap-gates.browser.js` by name, because that hand-pasted browser script saves, seeds and restores the learner's keys on purpose. The registry is unchanged. Accepted by the reviewer (16 Dec 2026) on the condition it stays an exact file name, never a pattern. `batch-8/pr-8b.md:18`, `batch-8/pr-8b.md:50`
- DEVIATION GATE-CALC has no single "Ladder sum": it compares each rung page and `targetRungProgress` to an independent count. Header and sidebar are not rendered in the test; their source is checked to call the same `pillarProgress`. Accepted by the reviewer (16 Dec 2026), the header and sidebar with the limitation kept on record. `batch-8/pr-8b.md:51-52`
- DEVIATION For two lines of one resource in one competency the Visual-box fallback uses "any is visual" (the data has none that disagree). `batch-8/pr-8b.md:53`
- DEVIATION Partial proof, stated in the matrix: "parallel stages look parallel" (flags proved, the look by eye) and "each Why? opens the right decision record" (rows rendered, the click not in the browser script). No real resource has a section keyed `faq`. `batch-8/pr-8b.md:45`, `batch-8/gates.md:29-30`
- NOTE Test counts: 598 of 598 (dev baseline 586, 12 added); built-app runs 8 of 8 at 1280 and 375 px, light and dark, plus a two-tab check; 300-action simulations on seeds 20261216, 7 and 424242. `batch-8/pr-8b.md:5-6`, `batch-8/pr-8b.md:25-28`
- NOTE Privacy fix: `batch-2/proposal.md` named a local scratchpad path with a user name; replaced with a neutral description. `batch-8/pr-8b.md:63`
- RISK Not checked in 8b: the Toolbar and Sidebar were not rendered in Node (source checked instead); a React `NaN` height warning from the Ladder under `renderToStaticMarkup` was not investigated; the "Why?" click is not in the browser script; no real older build was run. `batch-8/pr-8b.md:65-69`
- NOTE Observations for the owner: under about 1400 px wide, Map Fit cannot show the whole Projects line; toolbar icons and map zoom buttons are 32 by 32 px (meets WCAG 2.5.8 AA at 24 px, under the 44 px the panels use); "Whole roadmap" stops at the 10% minimum zoom and does not show the whole spine. The reviewer asked that these stay on record; none is fixed. `batch-8/gates.md:54`, `batch-8/gates.md:56`, `batch-8/gates.md` (run record)
- NOTE The browser runs used a fresh origin with no GitHub sync, and the 1280 light run was resized mid-run (scenarios 5 to RG-1 ran at 1381 px). `batch-8/gates.md:62-63`

## Docs that disagree (historic counts; the later doc wins)
- NOTE Unit counts across Batch 2 drafts: 42 sectioned and 109 keys, then 58 and 143 and 534, then 60 and 147 and 536, against the current 59, 145 and 535. `batch-2/decision-register.md:31`, `batch-2/proposal-r2.md:14`, `batch-2/proposal-r2.md:23`, `batch-2/decision-register.md:124`, `batch-2/decision-register.md:165`
- NOTE "Consult when" START count: four in r1, three is correct (PM-08, PM-10, PM-20). `batch-2/decision-register.md:89`, `batch-2/decision-register.md:140`
- NOTE rpsychologist: r2 SPLIT, r3 MERGE wins. `batch-2/decision-register.md:121`, `batch-2/decision-register.md:157`
- NOTE MITRE ATLAS type: the doc ruling is "doc", not "tool". `batch-2/decision-register.md:43`
- NOTE Phase 5 hours: 221 to 287 in the packet against 203 to 269 in the final before and after. `batch-2/decision-packet.md:337`, `batch-2/before-after.md:18`
- NOTE Seeing Theory has 4 sections, not 3 (SF-01 places three). `batch-4/design.md:91`
- NOTE Topic-only resources: 103 of 434 earlier, 102 of 449 final. `batch-3/design.md:39`, `batch-3/before-after.md:11`, `batch-3/before-after.md:36`
- NOTE Project prerequisites: 29 in the 6a plan, 37 is correct and fixed in 6a. `batch-6/design.md:65`, `batch-6/pr-6a.md:51`
- NOTE Ladder wording, 17 against 14 purposes, three against four tabs and the funnel rule were changed by the disclosed 7a and 7b deviations (merged after review, with no separate ruling line for the 7a ones). `batch-7/pr-7a.md:14-18`, `batch-7/pr-7b.md:27-28`

## How this register was checked
Every line was checked against its cited doc on 16 Dec 2026: 34 draft lines confirmed, 24 corrected, none missing. The four 7a deviations were then checked against the 7a review itself: the reviewer approved three and accepted the Learn tile wording, now recorded in `batch-7/pr-7a.md` "Review rulings".

CORRECTED:
1. Release gate RG-1 line: the draft said "fix in 8a". Now stated as done, with the disposition, residual risks and "open until older tabs are reloaded" at `release-gates.md:10-28`. The draft's `5-8` is the risk statement only.
2. Batch 2, six HARD links: citation `register:7-16` is right, but DEC-030 to DEC-034 are at `register:134` and `delegated-decisions.json:5-9`. Added.
3. Batch 2, AI-01>AI-10: "174 to 175" is not at `register:127-131`; it is at `batch-2/proposal-r2.md:119`. Added.
4. Batch 2, 7 dropped placements: DEC-035 to DEC-041 are at `delegated-decisions.json:10-16`, not `register:35`. Added.
5. Batch 2, visual addendum: only `register:37` applies; line 38 is the SF-03 topic links.
6. Batch 2, nine empty topics: `register:39` gives the count and AI-26 only; the nine names are at `before-after.md:45`. Added.
7. Batch 2, purposes: the draft said "67 purposes are 6-9 words". The docs say 67 are under 10 words (`batch-7/design.md:7,16`); "6-9" is an inference from the 6-word floor, so reworded.
8. Batch 2, 81/26 against 75/33: `register:53` says only that the discrepancy stays unresolved; the numbers are at `before-after.md:46` and `batch-3/before-after.md:29`.
9. Batch 2, NIST note: `register:64` gives the 9 placements; "re-verify after Feb 2027" is at `decision-packet.md:325`.
10. Batch 3, LD-01 to LD-03: the draft cited `design.md:105`, which is the open question; the ruling is at `design.md:116-117`.
11. Batch 3, recommended links: draft cited `design.md:106` (the question); ruling is `design.md:116`.
12. Batch 4, Learn rule: draft cited `design.md:72` (the question); ruling is `design.md:83`.
13. Batch 4, read-time fallback: draft cited `design.md:76` (the question); ruling is `design.md:83`; "old ticks complete nothing" is at `design.md:30`.
14. Batch 4, last-writer-wins: draft cited `design.md:75` (the question); ruling and documentation are `design.md:83` and `design.md:89`.
15. Batch 5, Projects order: draft cited `design.md:318`, which only says the Q5 examples were not exhaustive; the literal order is at `design.md:274`, `design.md:289` and `pr-5c.md:14`.
16. Batch 5, 1888 px: draft cited `pr-5c.md:17`; the carried Fit-zoom check is at `pr-5c.md:49`. It is now done (`gates.md:54`: passes at 1920 px, Fit floors at 70% under about 1400 px).
17. Batch 5, tie-slot continuation hub: the draft RISK is out of date. `pr-5c.md:55` says untested, but `pr-5c.md:58` records the synthetic fixture test. Moved to a NOTE.
18. Batch 6, data gaps: draft cited `pr-6a.md:15`, which is the "Not built, as ruled" line. Figures are at `design.md:16,45,53` and `pr-6a.md:11`. Also "35/153": 153 is 118 benefits plus 35 without (`design.md:53`).
19. Batch 6, decision-log note: it is 44 entries (DEC-001 to DEC-050, six retired), and "already bundled" rests on `design.md:49` (evidence data described as already bundled). The draft had no citation.
20. Batch 7, four 7a deviations marked "(approved)": no ruling line says so. `pr-7a.md:16` says "Needs a ruling"; the PR was approved for creation and merged (`pr-7a.md:3`). Relabelled "disclosed, merged after review". Line cites added: 7a ladder `:16`, funnel `:18`, purposes `:14-15`, Learn tile `:45`.
21. Docs that disagree, last line: "superseded by approved 7a/7b deviations" relabelled as above.
22. The "7b items: see pr-7b.md" line is replaced by the Batch 7 DEVIATION, RISK and NOTE lines above.
23. Draft Batch 2 line 5 ("10 NEW resources verified by Claude browser check"): wording kept; the browser check is at `live-check-2026-12-15.md:3`, added (CONFIRMED, not counted as corrected).
24. The draft's Batch 3 and Batch 4 risk lines ("9 unexplained topic-only", "no browser check") were CONFIRMED unchanged.

Totals: 58 draft claim lines. CONFIRMED 34, CORRECTED 24, NOT FOUND 0. (Items 22 to 24 are notes, not additional counts.)
