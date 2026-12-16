# Carried to Batch 8 from Batch 7b

## G-7B-VISUAL: the Topic panel's "Visual" box and the placement meaning disagree
- **Now:** the competency panel's "Visual" badge and the Resources "Visual" filter read the placement-level flag (129 visual placements across 93 resources). The Topic panel's "Visual" box still reads the resource-level flag (104 resources). The two meanings disagree for 45 resources: 28 flagged resources have no visual placement, and 17 resources with a visual placement are not flagged. So the same resource can be described as visual in one place and not in another.
- **Required in Batch 8:** resolve the Topic panel's display against the approved placement-level meaning, without adding, removing or rewriting any curriculum flag. Add a regression test on a real resource whose resource-level flag and placement-level flags disagree, showing every surface gives the same answer.
- **Not done in 7b:** the Topic panel is left as it is, by ruling (7b code review, 16 Dec 2026). It is also on the owner register.
- **Authority:** the external reviewer, 7b code review, 16 Dec 2026.
- **Done in 8b (uncommitted):** Rule A (external reviewer, 16 Dec 2026). The Topic panel follows the competency's own learn line and falls back to "visual in any placement" only when the competency has no line for the resource. Regression test: `scripts/roadmap-visual-placement.test.mjs`. The fallback pairs are listed in [visual-fallback.md](visual-fallback.md). See [pr-8b.md](pr-8b.md).

Decided by the external reviewer under the owner's delegation, 15 Dec 2026; not owner-approved; subject to the owner's consolidated veto.
