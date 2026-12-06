# Search and AI discoverability

How the portfolio is built to be found, and how to keep it that way. Started 6 Dec 2026.

- [Crawlers and platforms](crawlers.md): who crawls what, what runs JavaScript, why robots.txt allows everyone.
- [Search Console and Bing setup](setup.md): the steps only Mahmood can do, and the checks to run after.
- [Baseline and measurement](measurement.md): the numbers before this work, and what to track.

## Positioning (his decisions, 6 Dec 2026)

- **Name:** Mahmood Ahmad is the main identity; **shironigun** is the alternate name that ties the site, GitHub and LinkedIn together. "Shiro Oni" is not used.
- **Title:** AI Product Analyst, everywhere, including structured data. AI product management, AI evaluation, AI agents and quality engineering are **topics he shows evidence in, not titles**. No page, tag or file says he is a product manager or an engineer.
- **Evidence over claims:** every page that targets a topic links to the case studies that prove it, and every case study separates what he decided, what AI built and what the team delivered.

## How it works

`npm run build` does all of it, locally and in the deploy:

1. `vite build`, then `404.html` (a copy of the shell, marked `noindex`).
2. `scripts/route-pages.mjs` writes a page per route with its own title, description, canonical address, preview tags and JSON-LD; then `sitemap.xml`, `feed.xml` and `llms.txt`. Titles and descriptions live in `src/content/seo.js`; the four areas of practice in `src/content/expertise.js`.
3. `scripts/prerender.mjs` opens every page in headless Chrome (reduced motion, so counters show final figures) and saves the rendered content into its HTML, so crawlers that don't run JavaScript read the real page.
4. `scripts/seo-check.mjs` fails the build on a missing or duplicate title or description, a wrong canonical, invalid structured data, a page without exactly one `<h1>`, a broken internal link, a sitemap, feed or llms.txt address with no page, a blocking robots.txt, an indexable 404, an expired security.txt, a timestamp not in UTC, or a blocked term (from `docs/private/blocked-words.txt` when present).

The deploy (`.github/workflows/deploy.yml`) checks out full history without file contents (so `lastmod` dates are real), requires the prerender, then sends the changed pages to IndexNow after the new version is live.

## Files the site publishes

| File | Purpose | Source |
|---|---|---|
| `robots.txt` | Everything open; sitemap address | `public/robots.txt` |
| `sitemap.xml` | 38 pages and 5 public PDFs, each with its last real change (UTC) | generated |
| `feed.xml` | Atom feed of case studies and articles | generated |
| `llms.txt` | Plain map of the site for AI assistants | generated from content |
| `manifest.webmanifest`, `icons/` | Install metadata and icons | `public/` |
| `humans.txt` | Who made the site and how | `public/humans.txt` |
| `.well-known/security.txt` | Contact for security reports; renew `Expires` within a year | `public/.well-known/` |
| `<key>.txt` | IndexNow key (public by design) | `public/` |

## Structured data

Every page carries one JSON-LD graph: the `WebSite`, the `Person` (name, `alternateName` shironigun, job title, employer, `knowsAbout` topics, awards, `sameAs` LinkedIn and GitHub only), and the page itself. About is the `ProfilePage` (Google's own example of one is an "About me" page); Home is a `WebPage` about him; Projects, Case studies, Writing and the areas are `CollectionPage`s; Contact is a `ContactPage`; case studies are `Article`s (plus `SoftwareSourceCode` where the project links a public repository); articles are `BlogPosting`s; every inner page has a `BreadcrumbList`. No `FAQPage`: Google stopped showing those results on 7 May 2026, and the quick answers are plain, visible text either way. No address or location property, ever.

## Keyword-to-page map

One page owns each cluster, so pages don't compete with each other.

| Query cluster (intent) | Owning page | Supporting pages | Notes |
|---|---|---|---|
| Mahmood Ahmad; shironigun; shironigun portfolio, projects, GitHub (navigational) | Home | About (ProfilePage), GitHub profile | "shironigun" is in the home title and the Person `alternateName` |
| Who is Mahmood Ahmad / shironigun; is he an AI product manager (informational) | About, quick answers | Areas of practice | Answers say his title plainly |
| AI product management, AI product strategy, AI product development, technical product management | `/ai-product-management` | Promise Tracker, AI prototyping, design phase, product decisions, How I work | |
| AI evaluation, LLM evaluation, LLM testing, model evaluation, human-in-the-loop evaluation | `/ai-evaluation` | `/case-studies/ai-evaluation` (Skills Evals Lab), test-suite audit | Hub title "AI evaluation and LLM testing"; the case study owns "Skills Evals Lab" |
| AI agents, agentic AI systems, MCP, Claude Code plugins and skills | `/ai-agents` | Claude Code marketplace, QA Engineering plugin, Redline | "Applied AI engineer" is covered here as work he directs, not a title |
| AI quality engineering, software and product quality engineering, QA leadership, Quality Gates | `/ai-quality-engineering` | Quality Gates, API and UI testing, Postman evaluation | |
| Writing, talks, handbooks by him | `/writing` | the two articles, the PDFs | |

Not targeted, on purpose: job titles he doesn't hold (AI product manager, AI engineer); "Shiro Oni"; AI governance, reliability and transformation as standalone topics until there is evidence to show (the release gate and human approval are mentioned where they apply).

## 90-day roadmap

**Days 1–30: get measured.**
1. Verify Search Console and Bing Webmaster Tools ([setup](setup.md)); submit the sitemap; inspect Home, About and the four areas.
2. Make the identity consistent off-site: LinkedIn website field and Featured link to the site; GitHub profile README naming him as Mahmood Ahmad, AI Product Analyst, linking the site and the areas; the marketplace README's author line linking the site.
3. Run LinkedIn's Post Inspector on the new pages so their previews are fresh.
4. Record the first Search Console numbers in [measurement](measurement.md).

**Days 31–60: add evidence, not pages.**
1. Two articles from work already done, each linking its area: how a case is counted only when three runs pass; what an AI-built suite that passed with the backend switched off taught him.
2. Republish each on Dev.to or Hashnode with its canonical URL pointing at the site, so the site stays the original.
3. Offer a talk already given (The Lift; AI Foundations) to a meetup or conference that publishes speaker pages.

**Days 61–90: tune on data.**
1. In Search Console, rewrite titles and descriptions for pages with impressions but low click-through.
2. Convert the preview cards used on the site to WebP (about 280 KB each as PNG; the case-studies page shows 16).
3. Decide on analytics (none today, by choice) and on a custom domain; both are his calls, with trade-offs in [measurement](measurement.md).

No ranking is promised. Success is measured by indexed pages, branded and topic impressions, click-through, Core Web Vitals and contact clicks.

## Maintaining it

- New page or route: add it to `src/content/seo.js` (and `route-pages.mjs` if it is a new kind of page); the build fails until it has a unique title and description.
- New case study: nothing extra; its record and study file are enough. Add it to an area's `evidence` in `expertise.js` if it proves that area.
- Changed preview image: re-run `scripts/og-images.mjs` and bump `VERSION` in `route-pages.mjs` and `previewOf` in `ProjectCard.jsx`.
- Every December: renew `Expires` in `security.txt` (the check warns 45 days ahead).
