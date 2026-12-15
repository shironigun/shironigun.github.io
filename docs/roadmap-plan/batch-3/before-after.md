# Batch 3 before and after (15 Dec 2026)

**What changed:** the shared sequence engine exists, is tested and is part of the build check. **No screen changes.** No tab reads it yet (Batch 5). `recommendations()` in `src/roadmap/logic.js` is untouched.

## Before and after
| | Before | After |
|---|---|---|
| Competency order | Each view sorted by its own rule (file order, pillar, A-Z, most dependents) | `competencyOrder` in `src/roadmap/sequence.js`: HARD prerequisites first, then phase, then reviewed rank. 86 ordered slots, then LD-01 to LD-03 as one unordered group |
| Layer and rank | Stored as data only | Layer is a stage label and a checked value; rank orders inside a phase. 3 items sit in a lower layer than their neighbours by rank (SF-03, SF-01, PM-08), each with a HARD prerequisite that requires it |
| "Needs X first" | Computed per view | `prereqsInOrder` is the one source (not yet used by the views) |
| Resources order | Earliest phase, best tier, title A-Z | `resourceOrder`: first encounter. 449 resources have a placement (more than 70 also appear again as `usedAgain`), 102 are topic-only, 0 project-only, 0 unattached |
| Build gate | `vLayer` and `sequenceErrors` | Both kept, plus `conflictCheck` in `roadmap-check.mjs` (cycle, later phase, against rank, duplicate rank, cross-layer without exception, project needing a later phase fail; a missing rank or layer warns) |

## Real-data order (pinned in `scripts/fixtures/sequence-order.json`)
- Phase 1 starts SF-04, SF-08, SF-05, PM-01 and ends EV-01, GV-01; phase 6 is PM-04, PM-20, PM-19, AI-30, EV-12, then LD-01 to LD-03 as an unordered group.
- The ranked part equals the (phase, rank) order exactly; no HARD prerequisite is against it.
- SF-01 (phase 2) comes after AI-01 (its HARD prerequisite) and, by reviewed rank, after AI-10. A layer-first sort would have moved 8 phase-2 items; the engine does not.
- Projects sit at their unlock points: P1, M1, P2, P3, P4, M3, P5.

## Resource and project inventory reconciliation (103 vs 107)
Verified with `unitsOf` and `useIds` (`model.js`) on the merged learner curriculum, 551 resources (no retired id remains in the catalogue).
| Class | Count |
|---|---|
| Placed in a Learn entry (active) | 449 (535 active units) |
| Topic-only (supplementary) | **102** |
| Project-only | 0 (only 1 project source matches the catalogue by URL, and it is placed in a Learn entry) |
| Unattached | 0 |

The spec file `spec/topic-project-resources.txt` says "107" in its header. Parsing it gives **108 ids** (75 KEEP and 33 REMOVE, not 81 and 26). Against today's data:
- 3 KEEP ids are now placed in Learn entries (Batch 2), so no longer topic-only;
- 72 KEEP ids are topic-only;
- 21 REMOVE ids are the StatQuest videos, kept as topic links by owner decision 5 (README), so topic-only;
- 12 REMOVE ids are retired and gone from the catalogue;
- 9 topic-only resources are not in the spec file at all: otel-python-getting-started, tiktokenizer, atlassian-ai-monetization, sklearn-cost-sensitive, langfuse-prompts, sql-murder-mystery, mcp-explained, dlai-claude-code, owasp-llm-top10-2025.

72 + 21 + 9 = 102. The earlier "103" was my count on the raw `curriculum.json` before the ladder resources were merged. The "107" is a header total that the rows do not match. Not reconciled: why the 9 extra resources are outside the spec list (they predate or sit outside it; each is a real topic link in `curriculum.json`).

## Tests
`scripts/roadmap-sequence-engine.test.mjs` (36 tests, added to the `npm test` script): real-data pins, determinism under shuffles, ties, filtering, simulated learners, mutation tests for each conflict code, resources, projects and the reconciliation above. Mutation proof: removing the C-PHASE rule fails 1 test, removing C-CYCLE fails 1, and sorting by id instead of rank fails 10.

## Not done
- No view reads the engine (Batch 5); no "Why?" UI (Batch 6); no completion model (Batch 4).
- Rank reasons exist in the docs for only four orderings (map-final.md) and are not in the data; none were invented (`rankReason` is null).
- A tie in resource first encounter inside the unordered leadership group is flagged `tie: true`, not resolved.
