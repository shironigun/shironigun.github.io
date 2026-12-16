# Batch 6 design: the evidence surfaces (plan only, no source changes)

Branch `feat/roadmap-batch-6-evidence`, off 43afadb. Sources read: `roadmap-audit-2026-12-14-evidence.md` (the spec), `batch-2/decision-register.md`, `AUDIT-INDEX.md`, the tabs-final audit, `batch-2/decision-packet.md` (ambiguity 2), the Batch 5 design notes, and the real data (counts below were measured from `src/content/roadmap/*.json`, not assumed).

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

## 3. Surfaces
Each one is a pure model function (section 5) feeding a small component. Every one has an explicit empty state; no state ever generates text.
| Surface | Where | Shows | Empty state |
|---|---|---|---|
| **Why required?** | CompetencyDetail Connections tab and Map "Needs X first": each "Required first" chip; ProjectDetail "Required first" | type (knowledge, capability, artifact), the exact `whatBreaks`, confidence. Recommended chips show `benefit` and look different | Recommended, unresolved: "No benefit recorded." Project prerequisite: "No recorded reason." Never a guess |
| **Why here?** (position) | Resource row/detail placement, competency Learn tab | position, scope, purpose (the recorded `purpose`), "first met here" or "used again", tier. No ratings, no score | none needed (all 545 have purpose); an unknown id shows "No recorded reason" |
| **Why in this order?** (rank) | competency Overview, beside layer and stage | layer name and why, "teaching choice, no written reason" for the 86 ranks (decision-packet ambiguity 2, map-final line 39) | this IS the empty state for all 86; it says "teaching choice" and nothing else |
| **Why this phase?** | phase node (Map), Overview phase header | objective, exit capabilities, whyHere, decision type (evidence-supported / judgement / mixed), confidence, wouldChangeIf, sources with level | none; all 6 recorded |
| **Why this resource?** | Resource detail | `why`, source link, verified date, status (the honest minimum "Resource" row). No inclusion tests | "Not re-verified" when verified is empty |
| **Layer** | layer chip | why, doesNotClaim, sources | none |

Not built (data absent, spec says do not fake): inclusion tests, the six placement ratings, a score, per-claim E-level on prerequisites, "what would change this" on prerequisites. Listed on the ordering page as "not yet recorded", not hidden.

## 4. "How this roadmap is ordered" page and the decision log
- **Route:** `/roadmap?view=method`. Not a toolbar tab (the five stay); linked from Help, the Overview, every "Why?" panel footer, and the Map layer chips. `readUrl` gains one allowed view id. It is a static, read-only page: no progress, no filters.
- **Content source:** only `evidence.json` and the prerequisite records. Sections in this real order: method summary (counts computed, not typed), layers in layer order (why, doesNotClaim, sources), phases 1 to 6 (whyHere, decisionType), sources registry in id order with level, verification and "what it does not prove" (`scope`), the limits list (judgement parts, 35 unresolved benefits, no project-prerequisite records, 0 rank reasons), then the decision log.
- **Decision log view:** a section of the same page, in the log's own order (DEC id). Each row: id, date or "undated", the decision, rationale or "No rationale recorded", authority label ("Owner decision", "Delegated, not owner-approved", "Design decision", "Derived fact"). The internal `sourceRef` path is NOT shown. Filter by kind only (a hide, never a reorder). Entries are shown as recorded; none are edited or rewritten.
- Honest-state rules: confidence and change trigger are absent on all 44, so the columns say "not recorded", never a default.

## 5. Files and functions
- New `src/roadmap/evidenceModel.js` (pure, no React): `prereqWhy(idx, from, to)`, `projectPrereqWhy` (always the empty state today), `placementWhy`, `rankWhy`, `phaseWhy`, `layerWhy`, `sourceList`, `methodPage(idx)`, `decisionLog(evidence, filter)`. Reads records through lookups by id, never by position. Lists inherit order from `seq`/`prereqsInOrder`/`projSeq`, the layer and phase ids, or the log's own order.
- `data.js`: expose `evidence` and the prerequisite records (already bundled; `evidence.json` is 31 KB, prerequisites record file is the larger one, **[Unverified]** bundle effect, measure in the build).
- New `EvidencePanel.jsx` (drawer body), `MethodView.jsx`; small edits to `CompetencyDetail.jsx`, `ProjectDetail.jsx`, `ResourceDetail.jsx`, `canvas/nodes.jsx` (phase "Why this phase?"), `RoadmapRoute.jsx` (view id, one `Why?` open kind `e`), `Toolbar`/Help (link).
- Batch 7 owns word budgets and the panel redesign: panels get a single "Why?" link each; no layout rework.

## 6. Tests
- **Real-data coverage:** every hard prerequisite renders type and whatBreaks (175); every recommended link renders benefit or the unresolved state (118 + 35); every project prerequisite renders the empty state (29); every phase and layer renders its record; the log has 44 rows in id order.
- **No invented text:** every string the model returns is one of: a field copied from the data, a fixed label from a closed list, or a count computed from the data. Test: rebuild the model on a fixture with every optional field removed and assert only fixed labels remain; mutation: a default string for a missing reason fails.
- **Empty states**, **order** (shuffled fixtures, sets for unordered groups), and **PO-WIRING style** checks that each view hands the data to its panel (the Batch 5c lesson). A "Why?" opens the matching record (acceptance item in tabs-final).
- **Guard:** add `EvidencePanel.jsx`, `MethodView.jsx`, `evidenceModel.js` to GUARDED. Per the 5c lesson, ban the inputs that create hidden order: `Object.keys(`/`Object.entries(` on records and `.filter(...).concat` per-kind lists in those files, not just `.sort`. Ban any "default reason" literal.

## 7. Honest minimum, and what I would cut
Full spec is too big for one reviewable batch and half of it has no data. Recommendation, Batch 6a then 6b:
- **6a (do now):** prerequisite "Why required?" and recommended "Benefit", "Why this phase?", layer "Why?", the "How this roadmap is ordered" page with the source registry and the limits list, resource "Why included" (existing `why`/source/verified).
- **6b (after 6a review):** the decision log and "Why here?" for placements.
- **Cut:** inclusion tests, six ratings, numeric scores, rank reasons, per-claim E-levels on prerequisites, learner-facing re-check dates. They need data first.

## 8. Open questions (recommendation each)
1. **Decision log text is internal** (mentions ChatGPT, the owner, repo paths). Show verbatim minus `sourceRef`, filter to learner-relevant kinds, or hold the log until the text is curated? **Recommend:** hold the log to 6b; show only kinds `link-decision` and `design-decision` with rationale, labelled by authority, `sourceRef` hidden. The owner should see this before it ships.
2. **Delegated decisions** (21) are not owner-approved. Label them on screen? **Recommend:** yes, "Delegated, not owner-approved".
3. **Project prerequisites have no records.** Ship the empty state, or add records first (data batch)? **Recommend:** ship the empty state; a data batch can fill it later, the UI needs no change.
4. **Rank reasons:** show "teaching choice, no written reason" on all 86? **Recommend:** yes, plus the four written phase reasons from `map-final.md` only if moved into data first (not read from docs).
5. **E4 judgement:** no source is E4; phase `decisionType` carries the judgement label instead. **Recommend:** use decisionType, do not invent E4 sources.
6. **Unverified source freshness** (SRC-05 not re-verified, SRC-10 blocked): show verification state as recorded. **Recommend:** yes, verbatim, with the page limit line.

Stop here for review. No source files were changed.
