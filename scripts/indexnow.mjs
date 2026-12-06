// IndexNow: tells Bing (and through it Copilot and DuckDuckGo) and the other IndexNow engines which
// pages changed, so they recrawl them soon instead of whenever they next pass by. Google does not
// take part; it reads the sitemap.
//
// Runs in the deploy workflow, before the new site goes live: compares the new dist/sitemap.xml with
// the one currently published and writes the request body for the pages that are new or whose
// lastmod changed to $GITHUB_OUTPUT (payload=...). A later job sends it once the deploy is done.
// Locally, `node scripts/indexnow.mjs` just prints what would be sent.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://shironigun.github.io';
const dist = path.resolve('dist');
const entries = (xml) => new Map([...xml.matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [m[1], m[2] || '']));

const next = entries(fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8'));
let previous = new Map();
try {
  const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'Cache-Control': 'no-cache' } });
  if (res.ok) previous = entries(await res.text());
} catch { /* first deploy, or offline: every page counts as new */ }

const changed = [...next].filter(([url, mod]) => previous.get(url) !== mod).map(([url]) => url);
const key = fs.readdirSync(dist).find((f) => /^[a-f0-9]{32}\.txt$/.test(f))?.replace('.txt', '');
if (!key) throw new Error('no IndexNow key file in dist/');

const payload = changed.length
  ? JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList: changed })
  : '';
console.log(`IndexNow: ${changed.length} changed page(s)${changed.length ? `:\n  ${changed.join('\n  ')}` : ''}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `payload=${payload}\n`);
