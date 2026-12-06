# Search Console and Bing setup

Steps only Mahmood can do, because they need his Google and Microsoft accounts. A `github.io` address has no DNS of its own, so use URL-prefix properties and file or meta-tag verification.

## Google Search Console

1. Go to search.google.com/search-console, **Add property**, choose **URL prefix**, enter `https://shironigun.github.io/`.
2. Choose **HTML file**. Download `google<token>.html`, put it in `public/` unchanged, push to main, wait for the deploy, then press **Verify**. Keep the file there for good; removing it unverifies the site. (The meta-tag method also works: add the tag to `index.html` inside `<head>`.)
3. **Sitemaps:** submit `sitemap.xml`.
4. **URL inspection:** inspect `/`, `/about` and the four areas (`/ai-product-management`, `/ai-evaluation`, `/ai-agents`, `/ai-quality-engineering`). For each, **Test live URL** and check the rendered HTML has the page text, then **Request indexing**.
5. **Settings → Search generative AI control:** leave the site included.
6. After a week: **Pages** report (indexed vs not, with reasons) and **Performance** (queries, impressions, clicks). Record the first numbers in [measurement](measurement.md).

## Bing Webmaster Tools

1. Go to bing.com/webmasters and choose **Import from Google Search Console**. Imported sites need no separate verification, and the sitemap comes across. (Otherwise: `BingSiteAuth.xml` in `public/`, or the meta tag.)
2. Check **Sitemaps** lists `https://shironigun.github.io/sitemap.xml`.
3. **IndexNow** is already wired: the deploy sends changed pages after each release, with the key file at the site root. Bing's IndexNow page shows what arrived.
4. **URL inspection** for Home and About.

## After each significant change

- The deploy's **indexnow** job should answer 200 or 202 (a warning, never a failure, otherwise).
- LinkedIn's Post Inspector (linkedin.com/post-inspector) on any page whose preview changed.
- Optional validators: Google's Rich Results Test and validator.schema.org on Home, About, one area and one case study.
