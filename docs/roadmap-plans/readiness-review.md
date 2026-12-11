# Implementation-readiness review

*11 Dec 2026. A read-only review against the actual repository. **Nothing was implemented, changed, committed or pushed.***

**What was executed:**
- `git` reads;
- `grep` and `sed` on source files;
- the existing test suite (`npm test`: **58 pass, 0 fail**);
- version probes for WSL, Docker, Podman and Python.

## Plan A (this repository: `shironigun.github.io`, worktree `.claude/worktrees/roadmap`)

**The baseline is sound.** The branch `roadmap` and `origin/main` are both at `66e3cce`, the commit Plan A's guard reads from. Its four guard inputs exist in that commit's git objects: `curriculum.json`, `ladder.json`, `overrides.json` and `store.js`.

### Files Plan A names

| File | Plan A says | Repository |
|---|---|---|
| `src/roadmap/ladder.js`, `data.js`, `store.js`, `sync.js`, `logic.js` | Modify | **Exist** |
| `src/lib/theme.js`, `src/components/RopeAgent.jsx` | Registered non-progress writers | **Exist** |
| `scripts/roadmap-check.mjs`, `roadmap-progress.test.mjs`, `roadmap-edits.test.mjs` | Modify | **Exist** |
| `docs/decisions.md`, `docs/content/content-rules.md` | Update | **Exist** |
| `practice.json`, `projectsLayout.js`, `searchIndex.js`, `ChallengeReference.jsx` | Create | Absent, as expected |
| `make-p1p5-baseline.mjs`, `roadmap-p1p5-guard.test.mjs`, `roadmap-practice.test.mjs`, `roadmap-sync-schema.test.mjs`, `check-reference-chunks.mjs`, `progress-write-registry.json`, fixtures | Create | Absent, as expected |

**No file Plan A expects to modify is missing.**

### Line and function references (all checked)

| Plan A reference | Actual code | Result |
|---|---|---|
| `data.js:9`, `roadmap-check.mjs:9`, `roadmap-progress.test.mjs:12`, `roadmap-edits.test.mjs:19`: the four `mergeLadder` callers | Exactly these four calls exist, no others | ✓ |
| P1 `store.js:142` load; P2 `143–145` storage event; P3 `158` update; P4 `169` undo; P5 `198` export; P6 `265` `applyBackup`; P7 `277` `replaceFromSync`; P10 `284` `resetProgress` | Each line is the stated state assignment | ✓ (all 8) |
| P7 `sync.js:126–129` pull, then `replaceFromSync`; P8 `sync.js:132–134` push, `writeGist` | As stated | ✓ |
| `store.js` `SCHEMA = 2`, `sanitize`, `inspectBackup` refusing `schema > SCHEMA`, `applyBackup` | Lines 9, 34, 213–215, 263 | ✓ |
| `logic.js` `nextProject`, `projectViews`, `enforceWrite` | Lines 140, 165, 206 | ✓ |
| `ProjectsLine.jsx:34-58`, `layout()` to move | The function spans **34–59** | **Off by one;** correct to 34–59 |
| The search index "moved to `searchIndex.js`" | It's built **inline** in `SearchPalette.jsx`, in the `results` memo (lines 20–38), not in `logic.js` | **Name the source:** move from `SearchPalette.jsx` |
| The build runs `roadmap-check` first; a failure stops `vite build` | `package.json` `build` is `node scripts/roadmap-check.mjs && npm test && vite build && …` | ✓ (H-2f's "no `dist/`" claim holds) |
| `npm test` runs the existing suites | `roadmap-progress`, `roadmap-edits`, `roadmap-sync`, 58 tests passing | ✓ (Task 0 appends the guard) |

### Gaps found

**Status:** gaps 1, 3 and 4 are **already fixed in the Plan A text** (the `sync.js` writer is registered and PATH-1f added; the layout range is corrected; the search source is named). Gap 2 waits for Mahmood's decision.

1. **An unregistered storage writer: `src/roadmap/sync.js:34`.** It writes the localStorage key **`roadmap-sync`** (the gist sync settings: gist id and the user's token). Plan A's PATH-1 registry lists only `theme.js` (theme key) and `RopeAgent.jsx` (session `ROAM_KEY`). **As written, the guard would fail on existing code,** or would have to be loosened. **Fix:** register `sync.js` / `writeCfg` / key `roadmap-sync` (`setItem` and `removeItem`) as a known non-progress writer, with the same key-specific rule, and add PATH-1f: a progress write added inside `sync.js` still fails.
2. **No JSON Schema validator is installed.** The dependencies are `@xyflow/react`, `react`, `react-dom` and `react-pdf`; the dev dependencies are `@vitejs/plugin-react` and `vite`. Plan A's recursive `overrides.schema.json` (draft 2020-12, with `propertyNames`) needs either **`ajv` as a dev dependency** (build-time only; never shipped to the browser) or a hand-written validator. **This is a decision for Mahmood (a new dependency).**
3. **`ProjectsLine.jsx` line range:** correct 34–58 to 34–59.
4. **The search index source:** Task 11's CH-V2 should say the index moves from `SearchPalette.jsx`'s `results` memo.

### Requirement-to-module map (Plan A)

| Task | Module or test that implements it | Exists today |
|---|---|---|
| 0 Guard | `make-p1p5-baseline.mjs` (reads `66e3cce` objects), `roadmap-p1p5-guard.test.mjs` | New; inputs verified |
| 1 Hours | `ladder.js` `mergeLadder` (hours from items), `roadmap-check.mjs` warning, `roadmap-practice.test.mjs` H-1..H-4 and H-2a..k | `mergeLadder` exists (3 args today; a 4th, `practice`, is added) |
| 2 Merge | `ladder.js`, the 4 callers, `practice.json` | Callers verified |
| 3 Validation | `ladder.js` `practiceErrors`, `roadmap-check.mjs`, **the schema validator (gap 2)** | Partly |
| 4 Content | `practice.json` (M1, M3, CH1–CH6) | New |
| 5 Progress, schema 3 | `store.js` (`SCHEMA`, `empty`, `sanitize`, `inspectBackup`, `applyBackup`, new `mergeChallengeState`), `sync.js` P7 and P8, PATH-1 registry (now including `sync.js`) | Functions verified |
| 6 Lifecycle | `logic.js` (`enforceWrite` and the new challenge functions) | `enforceWrite` verified |
| 7 Write rules | `logic.js` `enforceWrite` | ✓ |
| 8–12 UI | `ProjectsLine.jsx` (34–59) → `projectsLayout.js`, `SearchPalette.jsx` (results memo) → `searchIndex.js`, new detail and drawer components, `ChallengeReference.jsx` | Sources verified |
| 13 Version and docs | `overrides.json` `meta.set.version`, `docs/decisions.md` | ✓ |
| 14 Release | `npm run build`, browser checks (CLAUDE.md) | ✓ |

**Plan A verdict (reconciled):** gaps 1, 3 and 4 are fixed in the plan text (PATH-1 registers `sync.js` / `writeCfg` / `roadmap-sync`; `layout()` spans 34–59; the search source is `SearchPalette.jsx`). Gap 2: `ajv` is recommended and awaits approval. H-2f now removes a stale `dist/` (amendment). **Only Tasks 0–4 are proposed for implementation approval;** Tasks 5–8 and 9–14 keep separate gates, and Task 9's visual hard stop stays. Task 9 keeps its hard stop for visual approval. **Pre-existing, not Plan A's scope:** the gist token is stored in localStorage in plain text. That's the user's own device and it's how the sync feature works today; noted only because the registry must name that key.

## Plan B (the M3 simulator kit)

**There's no repository for it yet,** so readiness is about prerequisites, not code mapping. Every Plan B module is new.

| Prerequisite | Finding on this machine | Status |
|---|---|---|
| **A POSIX host** (`openat2`, `O_NOFOLLOW`, directory fsync, atomic rename, POSIX file locks, `-X pycache_prefix`) | **The host OS is Windows.** WSL2 **Ubuntu** is installed (stopped) | **Plan B must say the kit runs inside WSL2 Ubuntu** (Linux kernel 5.15 or later, so `openat2` is available). Native Windows is unsupported |
| **U9, the container runtime** | **Docker Desktop is installed** (its WSL2 engine, currently stopped). **Podman is not installed** | Practical answer: **Docker Desktop, used from WSL2.** Confirm `--ipc none` and per-container networks on it (SB-7, B-18) |
| Python | 3.12.10 on Windows; WSL's Python not yet checked | Pin the kit to the Ubuntu Python, 3.12 |
| **U4, a public kit repository** | None exists | Needed to publish release inventories (PL-10) |
| U8, an external spend control | Not verifiable from here | Mahmood's provider account setting |
| Provider compatibility | Still "believed" | Disabled until verified |
| P2 inspection | Not done | Needed before any real run |

**Plan B verdict:** the architecture is approved in principle. **Implementation can start only on the loopback components** (ledger, state, scoring, partner protocol, gateway logic with a fake provider), inside WSL2. Containers wait for U9 confirmation; live providers and a real P2 run stay blocked.

## Decisions needed from Mahmood

1. **Gap 2:** may Plan A add `ajv` as a build-time dev dependency? (Or a hand-written validator.)
2. **U9:** Docker Desktop through WSL2 Ubuntu as the kit's runtime?
3. **U4:** create a public repository for the kit when Plan B starts?
4. **Approval to implement Plan A Tasks 0–4**, after the four plan fixes.
