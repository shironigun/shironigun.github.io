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

## Status (11 Dec 2026)

| Plan A task | State |
|---|---|
| 0–4: P1–P5 guard, hour measures, practice merge, validation, content | **Done:** merged to `main` (PR #16) and deployed. The practice content sits behind the **release switch** (`practice.json` `"live": false`), so learners see 2,195 h and no mini-projects or challenges |
| 5–8: saved progress schema 3, challenge lifecycle, write rules, Map and Overview | **Done:** merged into `dev` (PR #19). Still behind the release switch |
| 9: transit line and board | **Done:** merged into `dev` (PR #20). Still behind the release switch |
| 10: mini-project detail, and the reset tombstone | **In progress** on branch `roadmap-practice-task-10`. Delivers the activation gate (the reset tombstone, with `scripts/roadmap-reset-tombstone.test.mjs`, enforced by RS-6) and the mini-project panel with the simulator report header. **Hard requirement before `"live": true`:** switching practice off must not silently destroy progress (`sanitize` currently drops project entries, such as a stored M3 with its `evidenceRun`, that are not in the learner curriculum; keep them aside instead). **Follow-up, not blocking:** after a reset is pushed, `updated` is null, so the next local change meets the sync conflict prompt. **Does not set `"live": true`:** the switch goes on only when the challenge screens (Task 11) and their materials (Task 12) also exist |
| 11–14: challenge detail, materials, version and docs, release verification | Not started. Task 12 also delivers PV-7, PV-8 and PV-11 |

**Plan B prerequisites still open:**
- U4: a public kit repository;
- U8: an external spend control on the provider account;
- U9: Docker Desktop through WSL2;
- provider compatibility;
- the P2 inspection.

**Known follow-ups, not urgent:**
- In `practiceFileErrors` and `practiceErrors`, a `null` entry gives a code error rather than a clean message. The build still fails.
- Check whether `.claude/settings.local.json` should be tracked in this public repository.

## How the work is done

The working agreement is in [../memory.md](../memory.md) ("How he works") and in `CLAUDE.md`:
1. A feature branch off `dev`.
2. A Sonnet 5.5 agent at medium effort implements it.
3. Local verification.
4. External review (ChatGPT) **before** any PR.
5. A PR into `dev`, which doesn't deploy.
6. Only a finished big feature goes `dev` → `main`, which deploys. Then the live site is verified.
