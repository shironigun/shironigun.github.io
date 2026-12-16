# Roadmap practice tiers: plans and where the work stands

These are the working plans for the roadmap's practice layer: mini-projects, practice challenges, and the M3 simulator kit. They were written and reviewed over 13 revisions before implementation began. Any machine can pick up the work from here.

## The documents

| File | What it is |
|---|---|
| [plan-A-site-practice-tiers.md](plan-A-site-practice-tiers.md) | **Plan A** (revision 13, with readiness amendments): the site work, Tasks 0–14. Tasks are normative, test ids included |
| [plan-B-m3-simulator-kit.md](plan-B-m3-simulator-kit.md) | **Plan B** (revision 13.1): the M3 simulator kit, a separate public kit repository. Approved in principle; prerequisites open (below) |
| [project-ecosystem-final-decision.md](project-ecosystem-final-decision.md) | The decision these plans implement. Earlier rounds: [proposal](project-ecosystem-proposal.md), [review response](project-ecosystem-review-response.md), [corrections](project-ecosystem-corrections.md) |
| [resource-practical-audit.md](resource-practical-audit.md), [audit-appendix.md](audit-appendix.md) | The audit of the official projects and exercises in the roadmap's resources, with decisions R1–R4 |
| [matrix.md](matrix.md) | Competency-by-project credit matrix |
| [readiness-review.md](readiness-review.md) | The implementation-readiness review against the repository (closed) |
| [history/](history/) | Revision logs 2–13 and the external reviewer's summaries for revisions 8–13. The plans cite logs by bare file name; they are all in this folder |

## Status (15 Dec 2026)

**Plan A is finished and released** (roadmap v1.4.0, PR #26, 12 Dec 2026). The next roadmap work is the audit and build spec in [../roadmap-plan/](../roadmap-plan/AUDIT-INDEX.md).

| Plan A task | State |
|---|---|
| 0–4: P1–P5 guard, hour measures, practice merge, validation, content | **Done:** merged to `main` (PR #16) and deployed. The practice content sits behind the **release switch** (`practice.json` `"live": false`), so learners see 2,195 h and no mini-projects or challenges |
| 5–8: saved progress schema 3, challenge lifecycle, write rules, Map and Overview | **Done:** merged into `dev` (PR #19). Still behind the release switch |
| 9: transit line and board | **Done:** merged into `dev` (PR #20). Still behind the release switch |
| 10: mini-project detail, and the reset tombstone | **Done:** merged into `dev` (PR #21). Delivers the activation gate (the reset tombstone, `scripts/roadmap-reset-tombstone.test.mjs`, enforced by RS-6) and the mini-project panel with the simulator report header. **Hard requirement before `"live": true`** (done in Task 14): switching practice off must not silently destroy progress (`sanitize` drops project entries, such as a stored M3 with its `evidenceRun`, that are not in the learner curriculum; keep them aside instead). **Follow-up, not blocking:** after a reset is pushed, `updated` is null, so the next local change meets the sync conflict prompt. Still behind the release switch |
| 11: challenge detail (drawer) | **Done:** merged into `dev` (PR #22). The `h` route and drawer, search (moved to `src/roadmap/searchIndex.js`), the Overview card button, "Practise" chips, the lazy `ChallengeReference.jsx`, the conflict archive section with the four restores, and the visibility tests CH-V1 to CH-V4 (`scripts/roadmap-challenge-visibility.test.mjs`, `scripts/check-reference-chunks.mjs` in `npm run build`). CH-V5 is a browser check for the reviewer. Still behind the release switch |
| 12: challenge materials and references | **Done:** merged into `dev` (PR #23). The materials contract (`ChallengeMaterials.jsx`, shown once an attempt starts), the CH1 to CH6 materials and references written by a separate session the learner does not read, and tests PV-7, PV-8, PV-11 and M12-1 to M12-5 (`scripts/roadmap-challenge-content.test.mjs`). Still behind the release switch |
| 13: version and docs | **Done:** merged into `dev` (PR #24). `overrides.json` sets the version to 1.4.0 (test PC-2), the decisions log has a consolidated v1.4.0 row, and the site guide and memory describe the practice layer. U1 (credit shared with an existing project, in general) is undecided |
| 14: release verification | **Done:** merged into `dev` (PR #25) and released to `main` (PR #26, v1.4.0, 12 Dec 2026) with `"live": true`. `sanitize` keeps project entries aside when the curriculum lacks them (RL-1), the migration and sync rehearsals are tests (RL-2, RL-3), and RS-0 asserts the gates. The reset follow-up (a spurious sync conflict after a reset) was fixed on 15 Dec 2026 |
| Projects tab: every practical item (12 Dec 2026) | **Done:** merged (PR #30) and released with v1.4.0. One view model (`practicalItems`) for the transit line, the board and the header; challenge diamonds, zoom, content-driven phase widths. Tests in `scripts/roadmap-projects-all-items.test.mjs` |

**Plan B prerequisites still open:**
- U4: a public kit repository;
- U8: an external spend control on the provider account;
- U9: Docker Desktop through WSL2;
- provider compatibility;
- the P2 inspection.

**Known follow-ups, not urgent:**
- Resolved 15 Dec 2026: a `null` entry in `practiceErrors` now gives a clean message instead of a code error.
- Resolved 15 Dec 2026: `.claude/settings.local.json` is personal, so it is no longer tracked (`.gitignore`).

## How the work is done

The working agreement is in [../memory.md](../memory.md) ("How he works") and in `CLAUDE.md`:
1. A feature branch off `dev`.
2. A Sonnet 5.5 agent at medium effort implements it.
3. Local verification.
4. External review (ChatGPT) **before** any PR.
5. A PR into `dev`, which doesn't deploy.
6. Only a finished big feature goes `dev` → `main`, which deploys. Then the live site is verified.
