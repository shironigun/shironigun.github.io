# Other tabs: closed. Audit complete (14 Dec 2026)

ChatGPT, chat "Career Direction Audit (16)". **Decisions for your approval; nothing has been implemented.**

**The governing rule:** the Map owns the order of competencies. Every other view may keep its own grouping (status columns, rungs, phases) but **inside that grouping it uses the Map's order**. No view gets its own order.

**Progress, everywhere:** completion is tracked per learning unit. Learn means all Start here and Practise units are done. **Done never means Demonstrated.**

## Per tab
| View | Decision |
|---|---|
| **Today: tiles** | Show Learn complete, Demonstrated and Validated as separate counts. Remove any tile implying course completion = capability |
| **Today: Weekly pace** | Keep. Label time as activity, not progress |
| **Today: Your focus** | Keep the 3 learner-picked items, shown in Map order, each with Learn progress, Demonstrated and next action. **Not merged** with Next up (focus is your choice; Next up is the roadmap's suggestion) |
| **Today: Next up** | **New logic:** the next item you're ready for in the Map order. Its next required unit (Start here, then Practise), then "Prove it". Shows "Needs X first" when blocked. **Drop "most dependents"** as a ranking rule. One action, one reason |
| **Today: Learning funnel** | Separate stages: Learn complete, exercise, Demonstrated, Validated. Rename "resources done". Not a job-readiness measure |
| **Today: Career readiness** | **Remove the readiness gauge.** Rename to **"Target rung progress"**: competencies demonstrated, Show-at-work items met, what remains |
| **Today: Recent activity** | Name the real event (unit done, exercise done, demonstrated, project milestone…), not a generic "completed" |
| **Today: Practice challenge** | Challenge progress never auto-credits a competency |
| **Today: Coverage matrix** | **Switch from pillar × phase to layer × phase** (4 layer rows × 6 phases). Each cell separates "learned" from "demonstrated". Pillar view becomes a secondary filter |
| **Map: Grid layout** | Keep phase rows × pillar columns, but **sort inside each cell by the Map order** (not file order) and add layer bands. Same status as the spine |
| **Ladder** | Keep rungs and tracks. Gap lists use the Map order, with layer labels. A rung is reached only with competencies **Demonstrated**, Show items met and the previous rung done. "New since previous rung" stays only if it describes a real change in scope, otherwise use "What to learn". Cut duplicated explanations |
| **Projects: transit line** | Keep. Linked competencies listed in Map order. Reaching a station doesn't prove its competencies |
| **Projects: board** | Keep the status columns, but **sort by project order, not by recency** (recency becomes a small label) |
| **Resources: map and table** | **First-encounter order** (Start here → Practise → Deepen → Reference); **no alphabetical default**. Section-level ticks with "3 of 8" totals. Filters hide items but never reorder them. One progress record behind both views |
| **Competency detail** | Layer and stage beside the title; prominent "Needs X first"; three separate "Why?" links (position, prerequisite, resource); calmer-panel word budgets. Overview = what and why, Learn = how, Prove it = proof |
| **Resource detail** | Every placement in Map order; section ticks; **no whole-resource tick** that completes every section |
| **Topic detail** | Shows supporting units done, but **never auto-marks the topic learnt** |
| **Project and challenge detail** | Their own progress; **no automatic credit** to linked competencies |

## Cross-tab acceptance checks (release gates)
- **The same order everywhere:**
  - one sequence engine;
  - no view sorts by file order, A–Z, dependents, recency or its own priority;
  - filtering or switching layout never changes the relative order;
  - "Needs X first" is identical everywhere.
- **The same progress everywhere:**
  - a learning unit has one identity;
  - ticking it updates every view that shows it;
  - one section never completes its siblings;
  - Learn = all Start here and Practise units;
  - Deepen and Reference never block anything;
  - a resource tick never completes a topic, exercise, competency or project;
  - every count, bar, funnel and matrix uses the same calculation.
- **Honest wording:**
  - parallel stages look parallel;
  - each "Why?" opens the right decision record;
  - no view claims career or job readiness from learning alone.
- **Scenarios to test:**
  - tick a shared unit, and every view updates;
  - tick one FAQ section, and the others stay open;
  - finish all units, skip the exercise: Learn is done, Demonstrated isn't;
  - filter to one pillar, and the order is unchanged;
  - switch Map layouts, and order, status and exceptions match;
  - import an old backup, and old whole-resource ticks are **not** spread across new sections.

## Implementation warnings
- **Today's data model** stores one tick per resource (`progress.resources[id]`). The new model needs stable learning-unit IDs first.
- **Migration:** **never** turn one old whole-resource tick into ticks on every new section; that would fabricate completion. Map only the clear cases, and leave the rest for the learner. (No users yet, so this is low-risk, but the rule still applies.)
- **Test against real behaviour:** Today, Map, Ladder, Projects and Resources all contain old ordering logic today. The checks must be run against the built app, not just the design.

## Status
**ChatGPT's verdict: audit complete.** The decisions are closed for the Map, all other tabs, progress, layers, "Why?" links, text density, removals and acceptance checks.

**Still open:** your approval, then implementation, progress migration, automated tests, and visual and accessibility checks.
