# CodeQL dispositions

A record of how each CodeQL alert on this repository was assessed, and why it was dismissed. Related: [site guide](../design/site-guide.md), [decision log](../decisions.md).

## About this record

- **Tool:** CodeQL, run by GitHub's default setup. It scans pull requests into `main` and the default branch.
- **Triage date:** 12 December 2026.
- **Baseline reviewed:** `main` at `1a3f7fc` and `dev` at `b02014d`. Line numbers are as the alerts reported them on those commits.
- **Review support:** ChatGPT provided an advisory code-path assessment; this was not an independent security audit.
- **Approver:** Mahmood approved the dispositions (12 Dec 2026).
- **Result:** 20 alerts, none exploitable. 14 are false positives and 6 are won't fix.

## Alerts

| Alert # | Rule | File:line (as reported) | Root cause | Source → sink and exploitability | Disposition | Reason / evidence | Revisit if |
|---|---|---|---|---|---|---|---|
| 41, 42, 43 | `js/prototype-polluting-assignment` | `src/roadmap/logic.js:149` and `:155` (dev) | `guardProjectWrite` writes fixed properties on `next`: `next.status = before.status`, `delete next.evidenceRun`, `next.evidenceRun = before.evidenceRun`. CodeQL cannot see that `next` is never `Object.prototype`. | A project id reaches a write on `next`. Not exploitable: the property names are fixed and `next` is a project object. | False positive | `guardProjectWrite` rejects `__proto__`, `constructor` and `prototype` ids at entry. Callers keep the invariant: `enforceWrite` strips unsafe keys from `next.projects` and skips unsafe ids, and `projectAfterEdit` rejects them first. Tests PS-2a to PS-2f. | A new caller invokes `guardProjectWrite` with an independently supplied `next`. |
| 40, 39 | `js/prototype-polluting-assignment` | `ProjectDetail.jsx:154` (main) | `dd.projects[id].validatedBy = …; dd.projects[id].status = …` inside an update callback, with `id` from the URL. | URL parameter `?p=` → id → keyed write. Not exploitable: `id` is always a curriculum id. | False positive | `readUrl()` in `RoadmapRoute.jsx` returns an open target only if the id is in a Map built from curriculum constants (`idx.byId`, `projById`, `resById`, `topicById`, and `chById` on dev), so the id is never `__proto__` or `constructor`. State is the visitor's own localStorage, with no third-party path. | A screen is opened with an id not taken from a curriculum Map. |
| 23, 22, 21 | `js/prototype-polluting-assignment` | `CompetencyDetail.jsx:276` (main) | Keyed write into `dd` inside an update callback, with `id` from the URL. | URL parameter `?c=` → id → keyed write. Not exploitable, as above. | False positive | As #40 and #39. The `?c=` lookup through `curriculum.merged` returns an object, not a string, for those names, so it is rejected. | As above. |
| 20, 19 | `js/prototype-polluting-assignment` | `CompetencyDetail.jsx:89` and `:88` (main) | Keyed write into `dd` with a caller-supplied id. | `openItem` callers pass curriculum ids. Not exploitable. | False positive | As #40 and #39. The other `openItem` callers pass curriculum ids. | As above. |
| 18 | `js/prototype-polluting-assignment` | `SessionLog.jsx:26` (main) | Keyed write using a session's reference as the key. | Session refs are kept by `sanitize` only if they are curriculum ids. Imports and gists go through `sanitize` (and `safeEntries` on dev). Not exploitable. | False positive | As #40 and #39. State is the visitor's own localStorage. | A session ref is accepted without `sanitize`. |
| 28, 27 | `js/prototype-polluting-assignment` | `src/roadmap/logic.js:253` and `:252` (main; `projectAfterEdit` status writes) | Status writes keyed by a project id. | Same curriculum-id invariant. Not exploitable. | False positive | On dev these functions also return early for unsafe ids. | A caller passes an id not taken from the curriculum. |
| 26 | `js/prototype-polluting-assignment` | `src/roadmap/logic.js:133` (main; `guardProjectWrite`) | As #41 to #43, before the entry check was added. | Same invariant. Not exploitable. | False positive | As #41 to #43. Dev rejects unsafe ids at entry. | As #41 to #43. |
| 7, 6 | `js/incomplete-url-substring-sanitization` | `scripts/seo-check.mjs:137`, `:27` | `startsWith(SITE)` on a URL string. | Our own generated `feed.xml` and `llms.txt` → a build-time lint. No untrusted input and no security boundary. | Won't fix | The check only selects which URLs to compare against `dist/`. | The script starts to read input we do not generate. |
| 5, 4, 2 | `js/incomplete-html-attribute-sanitization` | `resume/build.mjs:175`, `:174`, `:335` | `esc()` does not escape `"`. | Repo-constant hrefs → a local HTML file rendered to PDF on the owner's machine, never served. Not exploitable. | Won't fix | The hrefs are repo constants and the output is never served. Optional quality fix: add quote escaping to `esc()`. | The output is served, or an href comes from outside the repo. |
| 1 | `js/incomplete-sanitization` | `resume/build.mjs:409` | `tex()` replaces `\` with `\textbackslash{}`, and a later step then escapes those braces. | Repo-authored text → local LaTeX. A latent, cosmetic bug that only shows if content contained a backslash, and none does. | Won't fix | The text is repo-authored and compiled locally. Optional quality fix: single-pass escaping. | Content gains a backslash, or the input comes from outside the repo. |

**Note on the prototype-pollution alerts.** `enforceWrite`'s stripping after the callback does not by itself prevent a write inside the callback. The safety rests on the URL gate (curriculum Maps) and on sanitised state.

## Optional hardening (implemented 12 Dec 2026)

Done in the follow-up branch `hardening-ids-resume-escaping`; the dispositions above are unchanged. Tests are in `scripts/hardening.test.mjs`: HD-1 (`esc`), HD-2 (`tex`) and HD-3 (the guards). Behaviour is unchanged for normal ids, and the résumé `.tex` is byte-identical before and after.

- At the top of the update callbacks in `ProjectDetail`, `CompetencyDetail` and `SessionLog`, add `if (id === '__proto__' || id === 'constructor' || id === 'prototype') return;`, inline because that is the form CodeQL follows (HD-3).
- In `resume/escape.mjs` (imported by `resume/build.mjs`), `esc()` also escapes the double quote (HD-1).
- In `resume/escape.mjs`, `tex()` escapes every special character in a single pass (HD-2).

## Process

- A new CodeQL finding is assessed on its own and never dismissed by analogy with an earlier one.
- A dismissal carries a reason of at most 280 characters on GitHub, and a row in the table above.
- The owner approves the dismissals.
