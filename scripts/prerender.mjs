// Runs after route-pages.mjs. Opens every page of the built site in headless Chrome and saves what
// it renders into that page's HTML file, so a crawler that doesn't run JavaScript (most AI search
// crawlers, and every link preview) reads the real content: the headings, the text and the links.
// The app then starts as usual and draws the same page over it.
//
// Pages are rendered with reduced motion, so counters show their final figures and nothing is held
// back for a scroll animation. Needs Chrome or Edge (CHROME_PATH, or the usual install paths). With
// PRERENDER_REQUIRED=1 (the deploy sets it) a missing browser or an empty page fails the build.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const dist = path.resolve('dist');
const required = process.env.PRERENDER_REQUIRED === '1';
const pages = JSON.parse(fs.readFileSync(path.resolve('.cache/seo/pages.json'), 'utf8'));

const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!browser) {
  const msg = 'no Chrome or Edge found (set CHROME_PATH): pages ship without prerendered content';
  if (required) throw new Error(msg);
  console.warn(`! ${msg}`);
  process.exit(0);
}

// A small static server over dist/, answering the way GitHub Pages does.
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };
function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]).replace(/\/+$/, '') || '/';
  const candidates = clean === '/' ? ['index.html'] : [clean.slice(1), `${clean.slice(1)}.html`, `${clean.slice(1)}/index.html`];
  for (const c of candidates) {
    const f = path.join(dist, c);
    if (f.startsWith(dist) && fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
}
const server = http.createServer((req, res) => {
  const f = resolveFile(req.url);
  const file = f || path.join(dist, '404.html');
  res.writeHead(f ? 200 : 404, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// The content of <div id="root">: from its opening tag to the matching </div>.
function rootContent(dom) {
  const open = dom.indexOf('<div id="root">');
  if (open < 0) return '';
  const start = open + '<div id="root">'.length;
  const tag = /<(\/?)div\b[^>]*>/g;
  tag.lastIndex = start;
  let depth = 1;
  let m;
  while ((m = tag.exec(dom))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return dom.slice(start, m.index);
  }
  return '';
}

const asRoot = process.getuid?.() === 0; // a sandbox running as root needs --no-sandbox
async function render(p) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'prerender-'));
  try {
    const { stdout } = await run(browser, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--mute-audio',
      '--force-prefers-reduced-motion', '--blink-settings=preferredColorScheme=1', '--window-size=1280,900',
      ...(asRoot ? ['--no-sandbox'] : []),
      `--user-data-dir=${profile}`, '--virtual-time-budget=15000', '--dump-dom', base + p.route,
    ], { maxBuffer: 64 * 1024 * 1024, timeout: 90000 });
    return rootContent(stdout);
  } finally {
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

const problems = [];
let done = 0;
const queue = [...pages];
async function worker() {
  for (let p = queue.shift(); p; p = queue.shift()) {
    let html = '';
    for (let attempt = 0; attempt < 2 && !html.includes('<h1'); attempt += 1) html = await render(p);
    if (!html.includes('<h1') || html.length < 2000 || html.includes('Loading the story')) {
      problems.push(`${p.route}: rendered ${html.length} characters${html.includes('<h1') ? '' : ', no <h1>'}`);
      continue;
    }
    const file = path.join(dist, p.file);
    const page = fs.readFileSync(file, 'utf8');
    if (!page.includes('<div id="root"></div>')) { problems.push(`${p.file}: no empty root to fill`); continue; }
    const filled = page.replace('<div id="root"></div>', `<div id="root">${html}</div>`);
    fs.writeFileSync(file, filled);
    if (p.route === '/case-studies') {
      fs.mkdirSync(path.join(dist, 'case-studies'), { recursive: true });
      fs.writeFileSync(path.join(dist, 'case-studies/index.html'), filled);
    }
    done += 1;
  }
}
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length || 2) }, worker));
server.close();

if (problems.length) {
  const msg = `prerender failed on ${problems.length} page(s):\n  ${problems.join('\n  ')}`;
  if (required) throw new Error(msg);
  console.warn(`! ${msg}`);
}
console.log(`✓ prerendered ${done} of ${pages.length} pages`);
