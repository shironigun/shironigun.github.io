// Checks the built site the way a crawler will see it, and fails the build on anything that would
// cost the site its search visibility. Runs at the end of `npm run build` (and as `npm run seo:check`).
//
// Errors: a page in the sitemap without its file, title, description or canonical address; a title
// or description another page already uses; structured data that isn't valid JSON or doesn't name
// the person; a prerendered page without exactly one <h1>; an internal link, sitemap, feed or
// llms.txt address that leads nowhere; robots.txt blocking the site or missing the sitemap; a 404
// page that can be indexed; an expired security.txt. Warnings: lengths past what results show.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://shironigun.github.io';
const dist = path.resolve('dist');
const errors = [];
const warnings = [];
const read = (rel) => (fs.existsSync(path.join(dist, rel)) ? fs.readFileSync(path.join(dist, rel), 'utf8') : null);

// A site path resolves the way GitHub Pages resolves it.
function resolves(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0]).replace(/\/+$/, '') || '/';
  if (clean === '/') return true;
  return [clean.slice(1), `${clean.slice(1)}.html`, `${clean.slice(1)}/index.html`].some((c) => {
    const f = path.join(dist, c);
    return fs.existsSync(f) && fs.statSync(f).isFile();
  });
}
const local = (url) => (url.startsWith(SITE) ? url.slice(SITE.length) || '/' : url);

// ── robots.txt ──
const robots = read('robots.txt');
if (!robots) errors.push('robots.txt is missing');
else {
  if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) errors.push('robots.txt does not point to the sitemap');
  if (/^Disallow:\s*\/\s*$/m.test(robots)) errors.push('robots.txt blocks the whole site');
}

// ── 404 page ──
if (!/<meta name="robots" content="noindex"/.test(read('404.html') || '')) errors.push('404.html can be indexed (no noindex)');

// ── security.txt ──
const security = read('.well-known/security.txt');
if (!security) errors.push('.well-known/security.txt is missing');
else {
  const expires = new Date((security.match(/^Expires:\s*(.+)$/m) || [])[1]);
  const days = (expires - Date.now()) / 86400000;
  if (!(days > 0)) errors.push('security.txt has expired: set a new Expires date (under a year ahead)');
  else if (days < 45) warnings.push(`security.txt expires in ${Math.floor(days)} days`);
}

// ── IndexNow key ──
const keyFile = fs.readdirSync(dist).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile || read(keyFile).trim() !== keyFile.replace('.txt', '')) errors.push('IndexNow key file is missing or does not match its name');

// ── Pages ──
const pagesFile = path.resolve('.cache/seo/pages.json');
const pages = fs.existsSync(pagesFile) ? JSON.parse(fs.readFileSync(pagesFile, 'utf8')) : [];
if (!pages.length) errors.push('no page index: run scripts/route-pages.mjs first');
const sitemap = read('sitemap.xml') || '';
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!locs.length) errors.push('sitemap.xml is missing or empty');
for (const loc of locs) if (!resolves(local(loc))) errors.push(`sitemap: ${loc} has no page`);
// Every published time is in UTC: an offset would say where a commit was made.
for (const f of ['sitemap.xml', 'feed.xml', ...pages.map((p) => p.file)]) {
  const text = read(f) || '';
  const stamps = [...text.matchAll(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?([^"<\s,]*)/g)];
  if (stamps.some((m) => m[1] !== 'Z')) errors.push(`${f}: a timestamp is not in UTC (must end in Z)`);
}
const prerendered = pages.length && read(pages[0].file)?.includes('<div id="root"><');
if (!prerendered) (process.env.PRERENDER_REQUIRED === '1' ? errors : warnings).push('pages are not prerendered: crawlers without JavaScript see empty pages');

const seenTitles = new Map();
const seenDescriptions = new Map();
const links = new Map();
for (const p of pages) {
  const html = read(p.file);
  if (!html) { errors.push(`${p.route}: ${p.file} is missing`); continue; }
  const get = (re) => (html.match(re) || [])[1];
  const title = get(/<title>([^<]*)<\/title>/);
  const description = get(/<meta name="description"\s+content="([^"]*)"/s);
  const canonical = get(/<link rel="canonical" href="([^"]*)"/);
  const ogUrl = get(/<meta property="og:url" content="([^"]*)"/);
  if (!title) errors.push(`${p.route}: no <title>`);
  else {
    if (seenTitles.has(title)) errors.push(`${p.route}: same title as ${seenTitles.get(title)}`);
    seenTitles.set(title, p.route);
    if (title.length > 70) warnings.push(`${p.route}: title is ${title.length} characters`);
  }
  if (!description) errors.push(`${p.route}: no meta description`);
  else {
    if (seenDescriptions.has(description)) errors.push(`${p.route}: same description as ${seenDescriptions.get(description)}`);
    seenDescriptions.set(description, p.route);
    if (description.length > 165 || description.length < 50) warnings.push(`${p.route}: description is ${description.length} characters`);
  }
  if (canonical !== p.url) errors.push(`${p.route}: canonical is ${canonical}, expected ${p.url}`);
  if (ogUrl !== p.url) errors.push(`${p.route}: og:url is ${ogUrl}`);
  if (!locs.includes(p.url)) errors.push(`${p.route}: not in the sitemap`);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!blocks.length) errors.push(`${p.route}: no structured data`);
  for (const b of blocks) {
    try {
      const data = JSON.parse(b);
      const nodes = data['@graph'] || [data];
      if (!nodes.some((n) => n['@type'] === 'Person' && n.name)) errors.push(`${p.route}: structured data has no Person`);
      if (!nodes.some((n) => n.url === p.url)) errors.push(`${p.route}: structured data has no node for this page`);
      for (const n of nodes) {
        if (n['@type'] === 'BreadcrumbList') n.itemListElement.forEach((it, i) => { if (!it.name || (i < n.itemListElement.length - 1 && !it.item)) errors.push(`${p.route}: breadcrumb item ${i + 1} incomplete`); });
      }
    } catch (e) { errors.push(`${p.route}: structured data is not valid JSON (${e.message})`); }
  }

  if (prerendered) {
    const root = html.slice(html.indexOf('<div id="root">'));
    const h1s = (root.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) errors.push(`${p.route}: ${h1s} <h1> elements in the prerendered page`);
    if (/\bSaaS\b/.test(root)) errors.push(`${p.route}: says "SaaS"`);
    for (const m of root.matchAll(/href="(\/[^"#?]*)[^"]*"/g)) if (!links.has(m[1])) links.set(m[1], p.route);
  }
}

// Private terms (location and internal names) live in a git-ignored list; check them when present.
const privateList = path.resolve('docs/private/blocked-words.txt');
if (fs.existsSync(privateList)) {
  const terms = fs.readFileSync(privateList, 'utf8').split('\n').map((t) => t.trim()).filter(Boolean);
  const files = [...pages.map((p) => p.file), 'llms.txt', 'feed.xml', 'humans.txt'];
  for (const f of files) {
    const text = read(f) || '';
    for (const t of terms) if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) errors.push(`${f}: contains a blocked term`);
  }
}

for (const [href, from] of links) if (!resolves(href)) errors.push(`broken internal link ${href} (on ${from})`);

// ── feed.xml and llms.txt ──
const feed = read('feed.xml');
if (!feed) errors.push('feed.xml is missing');
else for (const m of feed.matchAll(/<link href="([^"]+)" rel="alternate"/g)) if (m[1].startsWith(SITE) && !resolves(local(m[1]))) errors.push(`feed: ${m[1]} has no page`);
const llms = read('llms.txt');
if (!llms) errors.push('llms.txt is missing');
else for (const m of llms.matchAll(/\]\((https:\/\/shironigun\.github\.io[^)]*)\)/g)) if (!resolves(local(m[1]))) errors.push(`llms.txt: ${m[1]} has no page`);

for (const w of warnings) console.warn(`! ${w}`);
if (errors.length) {
  console.error(`✗ SEO check: ${errors.length} error(s)\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ SEO check: ${pages.length} pages, ${locs.length} sitemap entries, ${links.size} internal links${warnings.length ? `, ${warnings.length} warning(s)` : ''}`);
