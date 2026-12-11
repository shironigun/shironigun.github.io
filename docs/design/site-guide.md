# Site guide

How the portfolio is built and how to change it. For why things are the way they are, see the [decision log](../decisions.md).

## Run, build, deploy

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/, 404.html, a page per route, prerendered, then the SEO check
```

The build also writes `sitemap.xml`, `feed.xml` and `llms.txt`, prerenders every route in headless Chrome (set `CHROME_PATH` if Chrome isn't in a standard place) and runs `scripts/seo-check.mjs`, which fails the build on a missing or duplicate title, a broken internal link and similar. How it all fits: [docs/seo/](../seo/README.md).

GitHub Pages serves the `main` branch: every push to `main` runs the **Deploy to GitHub Pages** workflow, and the site is live a minute or two later. Work locally on any branch and push it to `main` to publish.

Pushing as the `shironigun` GitHub account when the machine has several `gh` accounts:

```bash
GH_TOKEN="$(gh auth token --user shironigun)" git -c credential.helper= -c "credential.helper=!gh auth git-credential" push origin HEAD:main
```

`.claude/launch.json` holds the dev-server entry (`dev`, port 5173) for previewing in the Claude desktop app.

## Design tokens

Defined in `src/styles/base.css`.

| Token | Value | Use |
|---|---|---|
| `--paper` | `#FAFAF7` | Page background |
| `--ink` | `#14161B` | Text, outlines |
| `--cobalt` | `#2446DB` | The only brand colour: links, markers, accents |
| `--night` | `#14161B` | Dark bands: journey timeline, call to action, footer |
| `--cobalt-on-night` | `#A9B8F8` | Accent on dark |
| `--c-product`, `--c-design`, `--c-ai`, `--c-quality`, `--c-personal` | `#2446DB`, `#7A3FD1`, `#0B7A6E`, `#A35C00`, `#5B6070` | Discipline colours: project cards, tags, the project popup and the event tickets (`laneVar` in `board/model.js` picks one) |
| `--font-display` | Schibsted Grotesk | Headings |
| `--font-body` | Inter | Text |

Dark mode redefines the tokens under `:root[data-theme='dark']` in the same file. Use `--cobalt-text` for cobalt text (it lightens in dark mode), `--on-ink` for text on an ink-coloured chip, and `--dot` for dot grids. The theme helper is `src/lib/theme.js`; the toggle lives in `Nav`.

Layout: `.container` is 1240 px wide plus gutters (`clamp(20px, 3vw, 40px)`). Inner pages alternate band colours by section.

## Pages

| Route | Header illustration | What it holds |
|---|---|---|
| `/` | none (the rope agent is the visual) | Hero with his cut-out photo, recognition, highlights, Selected work (the diagram carousel with its slide list), talks and events band (event tickets that open their project in the project popup), six roles, journey timeline, featured case studies, achievements glance, operating model, testimonials |
| `/projects` (old `/work` links redirect) | Sprint board, one card moving | A full-width projects board: kanban columns by workflow state, cards with a headline number, owner, tags and a quarter strip; a Roadmap tab with lanes by discipline and quarters by year. Any card opens the project in a popup (arrow keys step through, `/projects#slug` links straight to one) |
| `/case-studies` | Case files under a magnifier | Long-form case studies, filterable |
| `/case-studies/:slug` | By first tag: AI neural network, Quality gates, Design wireframe, Product roadmap | An article: headline, standfirst, the documents it produced (first thing a reader can open), byline with role, period and reading time, then prose sections with figures, photos (open full size), tables and pull quotes. From 1,200 px the chapter list sticks beside the story; from 1,500 px it reads in three columns: every case study, the story, and the illustration with its chapters |
| `/journey` (old `/achievements` links redirect) | Winding path with milestones | Recognition (undated awards), then every typed node since 2021, filterable: roles, projects, achievements, certifications, talks, workshops, events and courses |
| `/about` | Skills radar | Quick answers (who he is, what he does, what he has made, where to find him) sit below the record. A profile record: a sticky panel (avatar, title, key fields, open-to-roles status, discipline tags, email, LinkedIn, resume) and tabs: Overview (summary, headline numbers, product, activity from the journey highlights), Experience (career bar, expandable role records), Roles and skills (four pillars, skill and tool chips), Recognition (awards, certifications, education). The tab is kept in the hash (`/about#experience`). Testimonials follow below |
| `/how-i-work` | Pipeline lighting stage by stage | Operating model, requirements example, design review, AI practice, principles, articles |
| `/contact` | Signal ripples | Contact options and a hiring-manager panel |
| `/ai-product-management`, `/ai-evaluation`, `/ai-agents`, `/ai-quality-engineering` | Per area (radar, pipeline, board, path) | Areas of practice: what he does in the area, the case studies that prove it, quick answers, links to the other areas. Copy in `src/content/expertise.js`; topics, never titles |
| `/writing` | Case files | Writing and talks: articles, talks and workshops, courses and handbooks, public documents (open in the viewer) |
| `/writing/:slug` | Lines of text | Articles |
| anything else | Disconnected nodes | Not found |

Every page except Contact ends with the call-to-action band, then the footer.

## /roadmap (hidden)

A personal learning roadmap at `/roadmap`, reached only by its address (see the decision log, 9 Dec 2026).

- **Views:** Today (`TodayView.jsx`, the default), Map (canvas, or the list layout in `MapView.jsx`), Projects (`ProjectsView.jsx`, a timeline) and Resources (`ResourcesView.jsx`, a table). The inspector (`Drawer.jsx` with `CompetencyDetail.jsx`, `ProjectDetail.jsx`, `ResourceDetail.jsx`) docks beside the content from 1100 px and is a modal sheet below. `SearchPalette.jsx` (/ or Ctrl K), `Onboarding.jsx` (first run), `SessionLog.jsx`, custom controls in `controls.jsx`. Styles: `Views.module.css` (shell, views, inspector) and `canvas/Canvas.module.css` (canvas system).
- **Code:** `src/roadmap/`, lazy-loaded from `App.jsx` outside the site's router, with its own layout. The canvas is `src/roadmap/canvas/` (React Flow): `layout.js` places nodes and edges, `nodes.jsx` draws them, `Sidebar.jsx` holds progress, filters and phases. `logic.js` holds the progress rules (a prerequisite counts once its exercise is done; Demonstrated needs the exercise, every criterion and evidence; Validated needs a named reviewer). `store.js` keeps progress in localStorage and sanitises imports. On a phone the map is the same two-sided layout as on a wide screen (as roadmap.sh does: one drawing, scaled), without the topic trees (cards list their topics as chips), opened zoomed to fit the width; pinch to zoom. Dependency lines are drawn beneath the cards, so they never cover one.
- **Data:** `src/content/roadmap/curriculum.json` is the source of truth and is edited in this repo. It used to be generated from private fragments in `docs/private/roadmap/data/` with `merge.mjs`; on 10 Dec 2026 every override was folded into it (and the merged output proved identical), so that pipeline is retired: do not run it, because it would restore old, company-specific text (the build check would then fail). Topic descriptions live in `src/content/roadmap/descriptions.json`, which the topic panel loads only when a topic opens. `npm run build` runs `scripts/roadmap-check.mjs` first and fails on broken references, cycles or paid core resources. Learn lists use five tiers: exactly one `core` primary (never paid; a free course that sells certificates or graded work carries an `extras` line), up to two `recommended`, up to three `optional`, up to three `visual` and up to six `reference`; the check fails outside those caps.
- **Career ladder:** `src/content/roadmap/ladder.json` is edited by hand, never generated, so the private merge cannot overwrite it. It holds the eight rungs (Associate PM to VP, with a Staff/Principal track forking after Senior), the level matrix (`matrix`: one row per competency, one column per rung in `matrixRungs` order, set by hand from `docs/research/roadmap-leveling.md`), the three leadership competencies (LD-01 to LD-03) with their resources and topic descriptions, and the sources. `src/roadmap/data.js` merges it into the curriculum at load; `src/roadmap/ladder.js` holds `requiredLevel` (the matrix value, never above the roadmap target) and the checks `roadmap-check.mjs` runs: every competency needs a row, no level above its target, and no rung may require a competency without its prerequisites. A new competency fails the build until it gets a row. The Ladder view (`LadderView.jsx`, `?view=ladder&rung=<id>`, key L) shows each rung's titles, level codes, what it owns, what moves you up, a Show-at-work checklist, and what it adds over the rung below; competencies show the rungs that need them. His target rung and ticks live in the progress store (`ladder`). Research behind it: `docs/research/roadmap-ladder-*.md`.
- **Visual sources:** resources with `visual: true` (free only) appear in a Visual group after Core in a competency's Learn tab (tier `visual`, at most three) and in a Visual box in the topic panel. They never count towards the Learn step. The build check enforces both rules.
- **Curriculum overrides:** `src/content/roadmap/overrides.json` holds only `meta.set.version` (`1.4.0`, since 11 Dec 2026; the rest was folded into the curriculum on 10 Dec 2026); edit `curriculum.json` directly instead. The mechanism still works if a patch is ever needed: it patches competencies by hand (`set` fields, `replace` exact texts, `learnUse` per resource, `add` outcomes, criteria, topics, learn entries and tree nodes) and adds resources and topic descriptions. New competencies go in `newCompetencies`; existing resources are patched with `resourcePatch` (for example `visual: true`); `treeRes` attaches resources to a topic anywhere in a tree by its title. `mergeInto` removes a competency and moves it into another (`{"SF-06": {"to": "PM-14", "fold": {"Token pricing": "Token economics"}}}`): its tree joins the target, `fold` gives a moved topic's children and resources to the named target topic, so the same idea is never listed twice (a moved topic with no children becomes one child; children with the same title merge), every prereq, recommendation, related link and project reference is remapped, `?c=` links redirect, and `store.js` `MERGED` must list the same pair so saved notes and evidence carry over. `phases` (`{"1": {"set": {"focus": "..."}}}`) patches a phase's name or focus. `remove` on `tree` matches a topic by its title. `treeEdit` renames, retypes, drops, dedupes or adds children to a topic found by title; `treeRes` skips a resource the topic already has. `resourcePatch` with `retired: true` drops a resource from the generated layer. Patches cover competencies, projects and pillars (`set`, `replace` in arrays or text, `remove`, `learnPatch` for a resource's tier or use, `add`, which appends to text fields too) and `meta.set`; total and phase hours and months are recomputed from the result. `applyOverrides` in `ladder.js` applies it; `roadmap-check.mjs` fails if a competency id or a replaced text no longer exists, so a regenerated curriculum that drifted is caught. It also fails on content rules earlier audits kept catching by eye: a merged or unknown id in text, a level asked for before the competency's phase, a top level that is not the target, a recommendation that points later or repeats a prerequisite, "without AI" outside AI-03, AI-04 and AI-08, a topic listed twice at one level, a resource listed twice in a topic or in Learn, a resource nothing uses, and wording tied to one company or industry (dealer, dealership, VIN, rooftop, a "For you" note), because the roadmap is for any PM. `treeEdit` also takes `resNote` (`{"res-id": "new note"}`) to rewrite one resource note on a topic; `retiredPaths` lists course choosers (`curriculum.paths`) no longer offered. `curriculum.merged` keeps the redirects for merged competencies (EV-06, SF-06, GV-16, GV-04).
- **Practice tiers (v1.4.0):** two mini-projects (M1, M3; M2 is reserved) and six self-study challenges (CH1 to CH6). Content lives in `src/content/roadmap/practice.json` (mini-projects, challenges, rubrics, and the `live` switch) and `src/content/roadmap/challenges/` (`chN.materials.json`, shown when an attempt starts, and `chN.reference.json`, the answers). Plans and status: `docs/roadmap-plans/`.
  - **Release switch:** `"live": false` in `practice.json` until the release step. `learnerCurriculum` in `ladder.js` then removes the practice content, and every link to it, from the one curriculum the app uses (`data.js`), so learners see P1 to P5 and 2,195 h. `roadmap-check` and the tests still validate the full content (2,222 h). Setting it to `true` is the only thing that turns practice on.
  - **References:** `ChallengeReference.jsx` loads a reference with `import.meta.glob` (`eager: false`), only after `canRevealReference` for that challenge. Materials load separately through `ChallengeMaterials.jsx`. `scripts/check-reference-chunks.mjs` runs in `npm run build` after `vite build` and fails if a reference marker appears outside a lazy reference chunk.
  - **Progress (schema 3):** challenge work is merged by `challengeMerge.js`, never replaced; a reset leaves a tombstone. `scripts/progress-write-registry.json` lists every path that writes progress, and a guard test fails on a new one.
  - **Tests** (all in `npm test`): `roadmap-practice`, `-release-switch` (includes PC-2, the version), `-sync-schema`, `-challenges`, `-challenge-visibility`, `-challenge-content`, `-projects-layout`, `-reset-tombstone`, `-simulator-report`, `-p1p5-guard` and `-path-guard`.
  - **Add or edit a challenge:** edit its entry in `practice.json` (the fields are validated by `practiceFileErrors`), then its materials and reference files. Materials are public and must not contain any reference text; a different session from the one that will do the challenge should write the reference. Run `npm run roadmap:check` and `npm test`.
  - **Honour system:** the reference answers are public in the site's source. The app only holds them back until an attempt is submitted; that prevents accidents and is not access control, and the challenge label says so. A pasted simulator report is shown as a claim ("Pasted simulator report states…"); the site verifies nothing.
- **Hidden:** `scripts/route-pages.mjs` writes `dist/roadmap.html` with noindex, no canonical and no structured data, and leaves it out of the sitemap, feed and llms.txt. Never link to it from the site.
- **Privacy:** progress never enters the repository or the bundle.

## Components

| Component | Notes |
|---|---|
| `Nav` | Sticky header with a reading-progress bar; resume opens in the viewer |
| `PageHeader` | Breadcrumbs, title, lead, optional `art` illustration |
| `HeaderArt` | The per-page illustrations; paused off screen, still under reduced motion |
| `WorkCarousel` | Node diagrams, 3 s auto-advance, pause on hover, AI agents slide first (`src/content/workSlides.js`); takes `index`, `onIndexChange` and `hold` so the Selected work list on the home page can drive it |
| `Testimonials` | Every verbatim quote side by side from 1,440 px; below that, one per slide, 8 s, pause on hover |
| `CareerTimeline` | Journey highlights on Home |
| `OperatingModel` | The six-stage model on How I work |
| `ArticleBody` | Renders a case study article: sections at each h2, paragraphs, lists, figures, photos, tables, quotes |
| `ProjectBoard` + `board/` | The Projects page: kanban board and quarter roadmap (`board/model.js`), card parts and quarter strips (`board/parts.jsx`), the project popup (`board/ProjectDialog.jsx`, also opened by the home page's event tickets) |
| `DocumentViewer` + `PdfStage` | In-site viewer for every PDF and image document (`DocButton`) |
| `CtaBand`, `Footer` | Closing call to action and the dark footer |
| `RopeAgent` + `AgentFigure` | The rope agent (below) |

## Motion rules

- One scroll reveal for sections (`src/lib/reveal.js`); add `data-reveal="off"` to opt out.
- Illustrations pause when off screen.
- Everything respects `prefers-reduced-motion`.
- Text is not selectable anywhere (`user-select: none` on `body`); form fields are the exception.

## Document viewer

`DocButton` opens any PDF or image in a dialog. PDFs use react-pdf 11 (pdf.js 6.3):

- Reading mode scrolls every page and draws only those near the screen.
- Contents panel (from the PDF outline), page-number box, zoom from 50% to 200%, Present mode, and Download when `download` is set.
- Keys: arrows and Page Up/Down change page, Home/End jump, +/− zoom, Escape closes (or leaves Present).
- The worker, character maps, fonts and decoders are self-hosted. In development a Vite middleware serves them from `node_modules/pdfjs-dist`; at build they are copied to `dist/pdfjs/`.

## The rope agent

Lives in the app shell (`src/App.jsx`), so it appears on every page. Code: `src/components/RopeAgent.jsx` (behaviour), `AgentFigure.jsx` (drawing), `RopeAgent.module.css`. Lines: `src/content/agent.js`.

**Placement.** It hangs in the free strip left of the content. Its size comes from the strip width, and it is hidden when the strip is too narrow (below 1,100 px). The rope runs from under the header; its length follows scroll progress, from 24% to 60% of the window height.

**Always-on behaviour.**

| Trigger | Reaction |
|---|---|
| Page load | Drops in, waves, says “Hi!” |
| Scrolling | Rappels with the page; swings when the scroll speeds up or stops; “whee” on a fast scroll down, surprised on a fast scroll up |
| Pointer | Eyes follow it; star eyes over any button |
| Hover | Happy face, lets go with one hand to wave (in dark mode: a “Boo!”, at most every 12 s) |
| 15 s idle | Falls asleep (z’s); wakes with a start. In dark mode every other quiet spell is a scare instead |
| Theme switch | To dark: “Who turned off the lights?”, hides to just his eyes, jumps out with “BOO!”. To light: squints, “Ah! Too bright!” |
| Dark background | Outline, limbs and rope turn light over any dark section or in dark mode; eyes glow in dark mode |
| Scroll settles beside a section | Says that section’s line, once per section per visit, at most one line every 5 s |

**His break.** Left alone for 3 s (no pointer movement, scrolling or typing) while on his rope, he says he is off ("Stretch break!"), swings onto the left wall, climbs down hand over hand and hops to the floor at the bottom of the window. His rope stays hanging where he left it. Then he does 4 to 6 activities, each picked at random and never twice in a row, before climbing back up on his own; after that he stays on the rope for at least 25 s.

| Activity | What he does |
|---|---|
| Directing agents | Three mini AI agents pop up and trail behind him as he walks, then hop when he stops ("I direct. The agents build.") |
| Roadmap | Puts up three sticky notes above his head, left to right: Now, Next, Later ("Now, next, later. Sorted.") |
| Sketch | Reaches out and a wireframe draws itself beside him ("Sketch it before we build it.") |
| Promo film | Raises a clapperboard, claps it ("Action!"), walks a slow tracking shot ("Cut! That's the one.") |
| Handbook | Sits down with an open book whose pages turn ("Page 92 of 183. Good handbook.") |
| Trophy | Raises the hackathon trophy with star eyes and two hops ("First of eleven teams!") |
| Stroll | Walks 180 to 520 px towards the side with more room, sometimes with a line ("Walking the roadmap.") |
| Hop, dance | Two hops ("Promoted in under two years. Boing!"); a side-to-side dance with arms up ("Launch day dance!") |
| Sit, nap | Sits for a few seconds; after 30 s without pointer movement he may nap instead ("Five more minutes…") |
| Peek | Climbs the nearer wall to 42% of the window height for the big picture, then jumps down |
| Away | Walks off the right edge "to check the other screens" and comes back in from the left |

His games act out Mahmood's current work (directing AI agents, roadmaps, design first, the promo films, the Claude handbook, the hackathon win), never QA chores. In development, `window.__rope.play('crew')` runs any one of them on demand (`crew`, `roadmap`, `sketch`, `film`, `read`, `trophy`, `stroll`, `hop`, `dance`, `sit`, `peek`, `away`, `comment`).

| While on his break | Reaction |
|---|---|
| A fast swipe of the pointer near him (over 1.4 px/ms within 120 px) | Dodges 180 px, laughing ("Can't catch me!"); at most every 2.5 s |
| A slow approach, hovering him | Waves from the floor ("Hi down here!"), at most every 8 s |
| A click | "Break's over? Fine.", walks to the left wall, climbs up and grabs his rope again |
| Scrolling | Someone is reading: he walks into the nearest side lane, sits, and carries on 6 s after the scrolling stops |
| A page change | Carries on where he is ("New page! Let's look around."); the jump to the top of the new page doesn't count as scrolling |
| A reload in the same tab | Starts on the floor where he was ("Still down here. Hi again!"); his state is kept in `sessionStorage` for 30 minutes |

While walking, kicking or climbing a wall he is drawn side-on, a three-quarter view facing where he is going (his face screen turned that way, an ear bolt on the far side of his head, a near and a far arm and leg; mirrored to face left). Climbing, he faces the wall with his hands on it. Standing, sitting, waving, hopping and dancing he faces the viewer.

Reduced motion, or a window too narrow for him, keeps him on his rope.

**Clicks.** Every part of him is clickable. On the head, one unhurried click waits 300 ms and then he says a fact about Mahmood (`facts` in `src/content/agent.js`); clicks under 300 ms apart count towards the animations below. A pause of 3.5 s ends a streak.

| Part | Reaction |
|---|---|
| Hand | Lets go with that hand and shakes it, wincing; three quick clicks and he falls (“No hands? Bad idea!”) |
| Legs | Ticklish kicks and a swing; four quick clicks leave him dizzy |
| Belly | “Hehe!”, then “Haha, stop!”, then laughing so hard one hand slips; a fourth quick tickle and he falls laughing |

Head clicks:

| Click | Reaction |
|---|---|
| 1, unhurried | A short, funny fact about Mahmood |
| 2 quick | Heart eyes and a sweet line; a little hop |
| 3–5 quick | One hand slips off and flails, shaking, stressed brows and sweat; slides down the rope a bit each time; “Hey! Watch it!”, “I’m slipping!”, “Seriously, stop!”. After a pause: “Phew.” |
| 6 quick | Falls (“Waaah!”), catches the left wall (“Got the wall!”), climbs, regrabs the rope and climbs back up (“Made it. Please don’t do that again.”) |
| Click while on the wall | Drops to the floor (“Nooo!”), stunned for 2 s (X eyes, cracked flickering screen, circling stars), self-repair scan (“Running self-repair…”), then sits with arms crossed and a band-aid: “You’re not very nice.” |
| Clicks while sulking | “Not talking to you.”, “Hmph.”, “Still mad.”, “…” Each click restarts the 12 s sulk |
| 12 s without clicks | “Fine. I forgive you.”, walks under the rope, the rope lowers, he is pulled back up: “Back to work!” |

**Speech timing.** Lines type out at a talking pace while his mouth moves, then stay up for 50 ms per character (1.4 to 4.2 s). Section comments wait 2.5 s after his last line.

**Adding a section line.** In `src/content/agent.js`, add the section’s `aria-labelledby` id under its route in `PAGES` (`header` for a page header). Case studies and unlabelled sections match `HEADINGS`, a list of patterns tested against the section heading. Keep lines short, kind and true.

**Reduced motion.** It stays still at one height, never swings or falls; clicks still change its face and lines.

## Adding content

| What | Where |
|---|---|
| Name, title, headline, highlights, 2026 log, tools | `src/content/site.js` |
| Experience, certifications, education, testimonials | `src/content/profile.js` (each role has `start`/`end` months, a `track`, its `org` and `promoted`; About works out durations and the career bar from them) |
| Projects and case studies | `src/content/projects.js` for the record (add the slug to `ORDER`; give it `quarters`, a `kpi` and `delivered` for the board; a `page` with `lead` and `facts` makes it a case study), and the article itself in `src/content/case-studies/<slug>.js` |
| Journey nodes | `src/content/journey.js` (template in `docs/content/journey-inputs.md`) |
| Talks, events, achievements (Home and footer) | `src/content/achievements.js`; the Journey timeline is `src/content/journey.js` |
| Operating model, principles, AI practice | `src/content/method.js` |
| Agent lines | `src/content/agent.js` |
| Documents and images | `public/documents/`, `public/certifications/`, `public/images/` (event photos in `events/`, his hero cut-out in `portrait/`) |
| Interactive exhibits (open in the viewer) | `public/labs/`: self-contained HTML, scrubbed of product names before it is added |

## Resumes

`node resume/build.mjs` rebuilds every resume from `src/content` (experience, skills, tools, certifications, recognition and the live hours), so they never drift from the site:

- `resume/Mahmood_Ahmad.tex`: the full resume (two pages) on Jake's Resume template, tuned for applicant tracking systems: every experience highlight, skill and tool group, certification and award from `src/content`. Both resumes start at SQA Trainee (Dec 2023), with only the Perseus Group roles; the earlier WordPress and UX roles stay on the site (About and Journey). It also compiles in Overleaf (New Project, Upload Project) with pdfLaTeX.
- `public/resumes/Mahmood_Ahmad.pdf`: that `.tex` compiled with [Tectonic](https://tectonic-typesetting.github.io) (`scoop install tectonic`). Every Resume button opens it. `Mahmood_Ahmad_Resume.pdf`, `Mahmood_Ahmad_Resume_Light.pdf` and `Mahmood_Ahmad_Resume_Dark.pdf` are copies under the old names, for links shared before 2 Dec 2026. Every saved file is named after him only, so the dark one lives in its own folder. The build fails if any word in the resume's own wording is used twice (his rule, 2 Dec 2026); see the check in `resume/build.mjs`.
- `public/resumes/dark/Mahmood_Ahmad.pdf`: A4, printed from HTML by headless Chrome (or Edge; set `CHROME_PATH` if neither is found). It's the "dark version" link on Contact; Jake's template has no dark edition.

**ATS rules the LaTeX follows** (researched Nov 2026): one column; standard headings in the usual order (Summary, Experience, Projects, Skills, Certifications, Awards, Education); contact details in the body, not a header or footer; no tables for alignment (title and dates share a line with `\hfill`), no small caps, no icons; a Unicode text layer (`glyphtounicode` on pdfLaTeX, Latin Modern with ligatures off on XeTeX, so words like "official" extract letter by letter); bullets that lead with an action and an outcome backed by a real number; the official title next to the public one. After a change, check what a parser sees with `pdftotext -layout public/resumes/Mahmood_Ahmad_Resume.pdf -`.

Rebuild after changing the experience, and never add a phone number or a location.

## README

The repository's README is the portfolio's front page on GitHub. Its pictures live in `assets/readme/`, in a `light/` and a `dark/` version that the README swaps with the reader's theme (`<picture>`). Neither folder is part of the site build.

- `node assets/readme/generate.mjs` draws the six roles (`roleMap` in `site.js`), the ten project cards (name, status and headline number from `projects.js`; the list is `CARDS` in the script), the career journey (`journey.js`) and how the site is built. Re-run it after changing any of those, so the README says what the site says.
- `node assets/readme/screens.mjs [url]` retakes the hero: Home's first screen in each theme, framed as a browser window. It defaults to the live site and needs Chrome or Edge (`CHROME_PATH`). Re-run it after a visible change to Home's first screen.

## Quality checks

CodeQL alerts are triaged and recorded in [docs/security/codeql-dispositions.md](../security/codeql-dispositions.md).

`scripts/qa-sweep.browser.js` checks every route at five widths (360, 768, 1100, 1440 and 1920 px). With the dev server running, open the site, paste the script into the browser console, and wait for `QA sweep` to print. It reports page overflow, h1 count, heading order, duplicate ids, missing alt text, unnamed controls, text under 12 px, raw document links, and any word listed in `docs/private/blocked-words.txt` (kept out of the public repo, one per line).
