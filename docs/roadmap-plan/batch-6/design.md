# Batch 6 design: the evidence surfaces (plan only, no source changes)

Branch `feat/roadmap-batch-6-evidence`, off 43afadb. **Scope: 6a only, as ruled (see section 8).** Sources read: `roadmap-audit-2026-12-14-evidence.md` (the spec), `batch-2/decision-register.md`, `AUDIT-INDEX.md`, the tabs-final audit, `batch-2/decision-packet.md` (ambiguity 2), the Batch 5 design notes, and the real data (counts below were measured from `src/content/roadmap/*.json`, not assumed).

## 1. Biggest gap
The spec's data model is mostly NOT in the data. Its own rule ("data before the interface") was only half met by Batches 1 and 2. [Certain] Building every surface in the spec would mean showing empty or invented fields. Batch 6 should build the surfaces the data supports and show an honest "no recorded reason" for the rest. It must not add data.

## 2. Real-data facts (measured)
| Spec item | In the data | Count |
|---|---|---|
| Hard prerequisite: type, "what breaks" | `prerequisites.json` records, `target: hard`, population `spec`: all have `type` (knowledge 76, artifact 50, capability 49) and `whatBreaks`, plus `confidence` (high or med) | 175 of 175 |
| Recommended link: benefit | `benefit` with `benefitStatus: documented` | 118 of 153; **35 `unresolved`** (no benefit text, by decision) |
| Downgrades | `downgradeReason` | 40 |
| Project prerequisites | **no records at all** (29 prerequisites) | 0 of 29 |
| Prerequisite evidence refs, reviewed date | none | 0 |
| Rank reasons | no `rankReason` field. Four phase-level orderings have a written reason only in `map-final.md`, not in data | **0 of 86** |
| Layer: why, doesNotClaim, evidence | all present, evidence = SRC ids | 4 of 4 |
| Phase: objective, exits, whyHere, decisionType, confidence, wouldChangeIf, evidence | all present. decisionType: 5 `mixed`, 1 `judgement`; confidence high x5, medium-high x1 | 6 of 6 |
| Source registry | id, title, url, level E1-E3, verification, checkedOn, scope. No E4 source. 3 have no URL/date (2 internal, 1 `blocked`); 2 not re-verified; confidence field null on all | 11 |
| Resource inclusion tests (4) | **not in the data** | 0 |
| Placement ratings (6) | **not in the data**. A placement has `position`, `order`, `scope`, `purpose`, `tier` (545 each). Exactly one START per competency (86 of 86) | 0 of 545 |
| Resource: why, source, verified, status | all present (status: current 534, dated 2, draft 1) | 537 |
| Decision log | `evidence.json` `decisions` DEC-001..DEC-050 (six retired). Kinds: design 18, visual-not-applicable 10, link 7, owner 6, derived 3. Dated 27; rationale 21; confidence 0; change trigger 0; evidence refs 0 | 44 |

Decision-log risk: all 44 carry an internal `sourceRef` (a repo path), and text names "ChatGPT" or "the owner". The repo is public, so this is not a secret, but it is not learner-facing prose. 21 are "delegated-recorded" decisions that are not owner-approved and must say so.

## 3. Surfaces (6a)
Each is a pure model function (section 5) feeding a small component, with an explicit empty state. No state generates text.
| Surface | Where | Shows | Empty state |
|---|---|---|---|
| **Why required?** (hard prerequisite) | CompetencyDetail Connections tab "Required first" chips; Map "Needs X first" | type (knowledge, capability, artifact), the recorded `whatBreaks`, confidence | none needed (175 of 175 recorded) |
| **Recommended link** | same places, visibly different from "Required first" | the recorded `benefit` | "No benefit recorded." (35 unresolved) |
| **Project prerequisite** | ProjectDetail "Required first" | nothing but the label | "No recorded reason." Visibly distinct from a documented hard prerequisite (29 of 29) |
| **Why this phase?** | phase node (Map), Overview phase header | objective, exit capabilities, whyHere, the recorded decisionType (evidence-supported, judgement or mixed; a judgement label is not a citation), confidence, wouldChangeIf, sources with level | none (6 of 6 recorded) |
| **Layer** | layer chip | why, doesNotClaim, sources | none (4 of 4) |
| **Why included?** (resource level) | Resource detail | the recorded `why`, source link, verified date, status | missing verified date: "Not verified." Resource-level only: this is not the placement "Why here?" |

Not built in 6a: placement "Why here?" (6b, not approved), the decision log (6b plus an owner audit), any per-competency rank surface, inclusion tests, six ratings, scores, per-claim E-levels on prerequisites.

## 4. "How this roadmap is ordered" page
- **Route:** `/roadmap?view=method`, not a toolbar tab. Linked from Help, the Overview, and the footer of the 6a "Why?" panels. `readUrl` gains one allowed view id. Static and read-only.
- **Self-contained:** it links to nothing unbuilt (no log, no placement Why). It holds only what 6a implements.
- **Content (only `evidence.json` and the prerequisite records), in a real order:** method summary (counts computed from data); layers in layer order; phases 1 to 6; the source registry in id order with level, verification state and `scope` exactly as recorded; the limits section.
- **Source verification:** states shown verbatim (internal, doi-verified, verified-live, verified-earlier, not-reverified, blocked). Never blocked shown as verified, not re-verified as current, or a date inferred. One fixed paragraph explains that verifying a source does not prove every claim that uses it.
- **Limits section (honest scope, never "complete"):** 35 recommended links with no recorded benefit; no recorded reasons for the 29 project prerequisites; the exact line "Individual competency ranks have no recorded explanation in the data. The overall layer and phase ordering is documented separately."; no resource inclusion tests; no placement ratings; sources not re-verified or blocked, counted from data. Phase reasons from `map-final.md` are not imported.

## 5. Files and functions
- New `src/roadmap/evidenceModel.js` (pure, no React): `prereqWhy(idx, from, to)`, `projectPrereqWhy` (empty state today), `phaseWhy`, `layerWhy`, `resourceWhy`, `sourceList`, `limits(idx)`, `methodPage(idx)`. Records are found by id lookup; lists inherit order from `seq`, `prereqsInOrder`, `projectPrereqsInOrder`, layer and phase ids, or the source id order. No `Object.keys/entries` order, no per-kind concatenation, no source-array order.
- `data.js`: expose `evidence` and the prerequisite records (already bundled; bundle effect **[Unverified]**, measure in the build).
- New `EvidencePanel.jsx`, `MethodView.jsx`; small edits to `CompetencyDetail.jsx`, `ProjectDetail.jsx`, `ResourceDetail.jsx`, `canvas/nodes.jsx`, `RoadmapRoute.jsx`, Help. Batch 7 owns word budgets and panel redesign: one "Why?" link per panel, no layout rework.

## 6. Tests
- **Real-data coverage:** 175 hard prerequisites render type and whatBreaks; 118 benefits render, 35 render "No benefit recorded."; 29 project prerequisites render "No recorded reason."; 6 phases and 4 layers render their records; every resource renders why, source, verified; all 11 sources render with their recorded verification state.
- **No invented text (kept):** a stripped-fields fixture (every optional field removed) must return only fixed labels from a closed list; mutation: a default explanation for a missing reason must fail.
- **Verification honesty:** blocked, not-reverified and internal sources never render as verified or current; the limit line is exact; the limits counts equal counts computed from the data.
- **Order:** shuffled fixtures for each list, sets for unordered groups; real-data order equals the sequence models.
- **Wiring (5c lesson):** each view hands the data to its panel; each "Why?" opens the record of the item it was clicked on.
- **Guard:** add `EvidencePanel.jsx`, `MethodView.jsx`, `evidenceModel.js` to GUARDED. Ban the inputs that create hidden order there (`Object.keys(`, `Object.entries(`, per-kind `.concat`/spreads of separate lists, `.sort(`), and any default-reason string literal. Test that nothing in 6a mentions or links the decision log.

## 7. Deferred, with owner
- **6b, not approved:** the decision log (deferred entirely, not even a filtered subset, never rewritten; needs an owner audit before any public release; if it ships, delegated entries read "Delegated, not owner-approved") and placement-level "Why here?".
- **Needs data first:** inclusion tests, placement ratings, rank reasons, project-prerequisite records.

## 8. Rulings recorded (reviewer, delegated; subject to the owner's veto)
Q1 log deferred. Q2 label if it ever ships. Q3 "No recorded reason" for 29 project prerequisites. Q4 one limit line on the method page, no per-rank surface. Q5 recorded decisionType, no invented E4. Q6 verification states exactly as recorded, with the "verifying a source does not prove every claim" paragraph.

No source files were changed.

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
