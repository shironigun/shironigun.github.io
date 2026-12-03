// Makes assets/readme/light/hero.png and dark/hero.png: the Home page's first screen in each theme,
// framed in a browser window, for the top of the README. Run by hand after a visible change to the
// Home page's first screen, with the dev server up or against the live site:
//   node assets/readme/screens.mjs [url]     (defaults to https://shironigun.github.io/; needs Chrome or Edge)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.argv[2] || 'https://shironigun.github.io/';
const here = path.dirname(fileURLToPath(import.meta.url));
const browser = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found; set CHROME_PATH.');

// VIEW is how much of the page shows: the first screen down to the Now line, above Recognition.
const W = 1280, H = 720, VIEW = 640, SCALE = 1.5;
const shoot = (target, out, w, h, scheme, extra = []) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-'));
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-sandbox', '--force-prefers-reduced-motion',
    `--blink-settings=preferredColorScheme=${scheme === 'dark' ? 0 : 1}`, `--force-device-scale-factor=${SCALE}`,
    `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--virtual-time-budget=8000', ...extra,
    `--screenshot=${out}`, target,
  ], { stdio: 'ignore' });
  fs.rmSync(profile, { recursive: true, force: true });
};

// The window around the page: the site's own paper and night colours, a title bar and the address.
const frame = (shot, dark) => {
  const c = dark
    ? { bar: '#161920', line: '#262A32', pill: '#0F1115', text: '#8E939C', dot: '#363B45' }
    : { bar: '#FFFFFF', line: '#E3E3DD', pill: '#F2F2EE', text: '#63676F', dot: '#CFCFC8' };
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:transparent}
.win{position:absolute;left:32px;top:24px;width:${W}px;border-radius:14px;overflow:hidden;border:1px solid ${c.line};
box-shadow:0 1px 2px rgba(0,0,0,${dark ? '.4' : '.06'}),0 24px 48px -16px rgba(0,0,0,${dark ? '.55' : '.18'})}
.bar{height:40px;background:${c.bar};border-bottom:1px solid ${c.line};display:flex;align-items:center;gap:8px;padding:0 16px}
.bar i{width:11px;height:11px;border-radius:50%;background:${c.dot}}
.url{margin-left:20px;flex:0 0 360px;height:24px;border-radius:12px;background:${c.pill};color:${c.text};
font:500 12.5px 'Segoe UI',-apple-system,'Helvetica Neue',Arial,sans-serif;display:flex;align-items:center;padding-left:14px}

.page{height:${VIEW}px;overflow:hidden}
img{display:block;width:${W}px;height:${H}px}
</style></head><body><div class="win"><div class="bar"><i></i><i></i><i></i><div class="url">shironigun.github.io</div></div>
<div class="page"><img src="file://${shot}"></div></div></body></html>`;
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-shots-'));
for (const scheme of ['light', 'dark']) {
  const shot = path.join(tmp, `home-${scheme}.png`);
  shoot(url, shot, W, H, scheme);
  const html = path.join(tmp, `frame-${scheme}.html`);
  fs.writeFileSync(html, frame(shot, scheme === 'dark'));
  const out = path.join(here, scheme, 'hero.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  shoot(`file://${html}`, out, W + 64, VIEW + 40 + 24 + 48, scheme, ['--default-background-color=00000000', '--allow-file-access-from-files']);
  console.log(`✓ ${path.relative(process.cwd(), out)} from ${url}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
