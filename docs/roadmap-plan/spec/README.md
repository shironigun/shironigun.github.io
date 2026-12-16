# Roadmap build spec: everything needed to implement (14 Dec 2026)

**Status:** the spec is complete and agreed with ChatGPT across chats (16) and (17), and checked by validators against `curriculum.json` on dev (SHA a82a7dd). **Nothing has been implemented.** Folder: `docs/roadmap-plan/spec/` (published in the repo at the owner's request, 14 Dec 2026).

## Read in this order
1. **`../AUDIT-INDEX.md`:** the audit history and why each decision was made.
2. **`../roadmap-audit-2026-12-14-map-final.md`** and **`../roadmap-audit-2026-12-14-tabs-final.md`:** the closed Map order (6 phases), the tab rules, the completion model, the acceptance checks.
3. **`../roadmap-audit-2026-12-14-evidence.md`:** the "show your working" evidence system (E1–E4, confidence, decision log, data model).
4. **`../roadmap-audit-2026-12-14-panel-visuals.md`:** calmer detail panels (word budgets) and visuals.
5. **This folder:** the per-item data.

## Files in this folder
| File | Contents | Lines |
|---|---|---|
| `seq-SF.txt`, `seq-PM.txt`, `seq-AI-technical.txt`, `seq-AI-applied.txt`, `seq-EV.txt`, `seq-GV.txt` | **Final resource sequence per competency:** `COMP / ORDER / POSITION (START, PRACTISE, DEEPEN, REFERENCE) / RES-ID / SECTION / PURPOSE (10–20 words) / VISUAL / CHANGE`, plus REMOVED and NEW blocks | 540 placements |
| `seq-PM.txt` → "START RESOLUTION" | Overrides 12 PM START lines (7 reverted, 5 kept with reasons). The displaced resource takes the new START's former slot | — |
| `seq-visuals-addendum.txt` | 13 extra visual placements, 10 "visual not applicable" decisions with reasons, the GV-05 START decision, the verified NIST SI RMF 2.0 draft note | — |
| `prereqs-A-SF-PM.txt`, `prereqs-B-AI.txt`, `prereqs-C-EV-GV.txt`, `prereqs-D-gapfill.txt` | **Reason record for every prerequisite link:** HARD (type knowledge/capability/artifact, what breaks without it, confidence), DOWNGRADE (to recommended, with reason), REC (benefit line) | 174 hard · 43 downgraded · 113 recommended · 1 removed |
| `phases-layers-milestones.md` | "Why this phase?" for all 6 phases, "How this roadmap is ordered" for the 4 layer stages, 6 milestone cards, source registry SRC-00…10 | — |
| `topic-project-resources.txt` | Verdicts for the 107 resources used only in topics and projects (anchor, label, keep/remove/replace) | 107 |
| `VALIDATION.txt`, `VALIDATION-prereqs.txt` | Validator output | — |

## What the validators confirm
- **Resources:** all 86 competencies covered, exactly one START each, every resource ID real or marked NEW, strict position order, no duplicates. 547 placements with the visual addendum (START 86 · PRACTISE 194 · DEEPEN 109 · REFERENCE 158); every competency has a visual or a recorded "not applicable". 280 count toward Learn.
- **Prerequisites:** every current link has a record; 0 issues. **Every final HARD link respects the closed Map order** (0 violations).
- **NEW resources (10, all URLs verified live by me):**
  - govuk-ai-ready-data-guidance;
  - svpg-product-management-introduction;
  - vector-principles-in-action;
  - graphrag-visualization-guide;
  - temporal-docs;
  - mlflow-agent-tracing;
  - owasp-genai-red-teaming-manual-v1;
  - uk-public-sector-ai-governance-operating-model;
  - mitre-atlas;
  - nist-privacy-framework-11.

## Your decisions (made 14 Dec 2026). The build follows these
1. **Milestone cards: broader roles.** Keep ChatGPT's PM ladder titles, and also list Applied AI, AI Evaluation, AI Governance and Transformation roles under "explore", using the earlier per-phase role lists in `../roadmap-audit-2026-12-14-sequence.md` section 1, merged with the PM titles in `phases-layers-milestones.md`. Labels stay explore / build evidence for / demonstrated; never "qualified".
2. **AI-10 → SF-01 downgraded** to recommended. SF-01 requires AI-01 (Python) only. The Map's "Needs X first" exception for SF-01 now points to AI-01.
3. **EV-11 keeps both:** the OWASP GenAI Red Teaming Manual v1.0 as START, and the older Guide as PRACTISE.
4. **Remove both:** `book-ddia` (drop the AI-09 DEEPEN placement and the topic link) and `microsoft-rai-transparency-report-2026` (drop the GV-01 REFERENCE and the topic link).
5. **StatQuest: keep the 21 individual videos** as topic links on their matching topics (SF-01, AI-13, AI-16). The statquest-video-index stays as the SF-01 START. This overrides the 21 REMOVE lines in `topic-project-resources.txt`.
6. **`curriculum.json` may be edited,** but only through the planned PRs into dev, each checked by the spec validators and reviewed (Sonnet → Claude → ChatGPT) before merge.

## Suggested build order (from the audit; each batch is its own PR into dev)
1. **Data model and schema:** learning-unit IDs, `learn` entries with position/order/section/purpose/visual, typed prerequisite records, phase and layer records, the source registry, the decision log. Validators in CI.
2. **Apply the content:** the resource sequences, the prerequisite records, the phase moves (SF-03 → 1, PM-13 → 3, EV-13 → 5), SF-07 to the Applied layer, NEW resources, removals, the NIST SI RMF 2.0 draft notes.
3. **The sequence engine:** one shared order for every tab (prerequisites → layer → phase → reviewed rank), plus first-encounter order for resources.
4. **Learning-unit completion:** section-level ticks; Learn = START + PRACTISE; done ≠ demonstrated; old ticks never spread to new sections.
5. **Tabs:** Map (spine and grid), Resources (map and table), Today (Next up, Target rung progress, layer × phase matrix), competency, resource and topic panels, Projects (line and board), Ladder.
6. **Evidence UI:** "Why here?", "Why required?", "Why this phase?", the "How this roadmap is ordered" page, the decision log.
7. **Calmer panels:** rewrite text to word budgets via a fact inventory, then redesign the panel.
8. **The cross-tab acceptance checks** (listed in tabs-final) as release gates, then a learner simulation.

Each batch follows the standing workflow: feature branch off dev → Sonnet implements → Claude verifies (tests, build, browser at widths and themes) → ChatGPT review → PR into dev → ChatGPT merge approval → merge. Only a finished big feature goes dev → main.

## Re-running the validators
From the roadmap worktree (or any checkout of dev):
```
node docs/roadmap-plan/spec/tools/validate-spec.mjs src/content/roadmap/curriculum.json docs/roadmap-plan/spec
node docs/roadmap-plan/spec/tools/validate-prereqs.mjs src/content/roadmap/curriculum.json docs/roadmap-plan/spec
```
They rewrite `VALIDATION.txt` and `VALIDATION-prereqs.txt`. After the build, point them at the new data model to confirm the spec was applied in full.

## Batch 2 amendments (15 Dec 2026)

These edits were made when the spec was applied to the data (decision-register.md in `../batch-2/` has the rulings). The counts on line 18 (174 hard, 43 downgraded, 547 placements) are the historical audit claims; the build computes the real ones and `scripts/fixtures/spec-baseline.json` records each difference.
- `AI-01>AI-10 | HARD | CAPABILITY` added to `prereqs-B-AI.txt`: AI-10's own text needs basic Python, which the downgraded AI-02 link no longer supplied. Final HARD links are 175, not 174.
- Five REC (benefit) lines added for the downgrades AI-10>SF-01, EV-03>PM-13, EV-13>PM-17, PM-02>PM-04 and EV-13>GV-08, using the first clause of their downgrade reasons. The other 35 downgrades have no benefit line and stay `unresolved` on purpose.
- The two placement lines dropped by owner decision 4 (book-ddia in AI-09, microsoft-rai-transparency-report-2026 in GV-01) are commented out in `seq-AI-applied.txt` and `seq-GV.txt`: 545 placements are built, not 547.
- `seq-AI-technical.txt`: the AI-12 note now says 3b1b-neural-networks stays in AI-14 only (the AI-16 placement is dropped). `seq-AI-applied.txt`: the AI-20 cross-reference now names AI-17.
- `roadmap-audit-2026-12-14-map-final.md`: the SF-01 labels now name AI-01 (owner decision 2), not AI-10.
