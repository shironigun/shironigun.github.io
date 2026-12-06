# Baseline and measurement

## Baseline, 6 Dec 2026 (before this work)

Measured on the live site. Lab figures: Playwright on an emulated Pixel 5, CPU slowed 4x, 1.6 Mbps and 150 ms latency.

| Signal | Before |
|---|---|
| Content in the HTML a crawler receives | 1 word per page, no `<h1>`, no links (all 33 pages) |
| robots.txt, sitemap.xml | both 404 |
| Canonical tags | none; `/projects` and `/projects.html` both answered 200 |
| Structured data | none |
| Unique meta descriptions | 9 pages shared the home description; 8 ran past 160 characters |
| Articles (`/writing/…`) | HTTP 404 |
| Layout shift (CLS), case studies, slow phone | 0.23 to 0.31 (poor) |
| Largest paint (LCP), slow phone | Home 2.4 s, About 1.9 s, Redline case study 2.9 s |
| Indexed pages | unknown: Search Console not set up; one search engine had Home, with stale text |

## After (build of 6 Dec 2026)

| Signal | After |
|---|---|
| Content in the crawler's HTML | every page prerendered: 230 to 5,300 words, one `<h1>`, real links |
| robots.txt, sitemap.xml, feed.xml, llms.txt | published; sitemap lists 38 pages and 5 PDFs with real dates |
| Canonical, structured data | on every page; checked by the build |
| Descriptions | unique on every page, written per page in `src/content/seo.js` |
| Articles | real pages, HTTP 200 |
| CLS, case studies | 0 (the story is loaded before the first render) |
| LCP, same emulation, local server with compression | Home 1.4 s, Redline case study 2.3 s, area page 1.0 s |

Re-measure on the live site after each larger change; local and live figures are not directly comparable.

## What to track

| Metric | Where | How often |
|---|---|---|
| Indexed pages vs the 43 in the sitemap, with reasons | Search Console → Pages | Monthly |
| Branded impressions and clicks ("mahmood ahmad", "shironigun") | Search Console → Performance, query filter | Monthly |
| Topic impressions (AI evaluation, AI product management, AI agents, quality engineering) | Search Console → Performance, by page | Monthly |
| Click-through rate by page | Search Console | Monthly; rewrite titles where impressions are high and CTR low |
| Crawl errors, sitemap status | Search Console and Bing | After each deploy, then monthly |
| Referring domains and their quality | Search Console → Links; Bing → Backlinks | Quarterly |
| Core Web Vitals | Search Console (field data, once traffic is enough); lab runs as above | Quarterly, and after big changes |
| Build checks | `npm run build` (fails on SEO errors) | Every deploy |

## Decisions still his

- **Analytics.** The site has none, which keeps it free of trackers. Portfolio engagement, project-page visits and contact clicks can't be measured without some. A privacy-friendly, cookie-free counter (for example GoatCounter or Plausible) would answer them; Search Console covers search alone.
- **Custom domain.** A domain he owns (his name) would carry the site's authority to any future host and look stronger on a resume. It costs a yearly fee and a one-time move with redirects. The current `github.io` address works.
