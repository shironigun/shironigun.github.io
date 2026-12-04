// Draws the README pictures from the site's own content, in the site's light and dark themes:
// assets/readme/light/*.svg and assets/readme/dark/*.svg (the README picks one per reader's theme).
//   node assets/readme/generate.mjs
// Facts come from src/content (roles, projects, journey), so the pictures say what the site says.
// Re-run after changing a role proof, a project's name, number or status, or a role in the journey.
// Picture first: icons and short labels; the README text carries the explanation. Icons are Material
// Icons (Apache-2.0), stored in icons.json. The README's hero is a screenshot made by screens.mjs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { roleMap } from '../../src/content/site.js';
import { projects, STATUS } from '../../src/content/projects.js';
import { journey, chapters } from '../../src/content/journey.js';

const here = dirname(fileURLToPath(import.meta.url));
const ICONS = JSON.parse(readFileSync(join(here, 'icons.json'), 'utf8'));

// The site's tokens (src/styles/base.css), light and dark.
const THEMES = {
  light: {
    paper: '#FAFAF7', surface: '#FFFFFF', sunken: '#F2F2EE', ink: '#14161B', graphite: '#4E525A', quiet: '#63676F',
    hairline: '#E3E3DD', strong: '#CFCFC8', dot: 'rgba(20,22,27,0.06)', cobalt: '#2446DB', ok: '#0B7A55',
    area: { Product: '#2446DB', Design: '#7A3FD1', AI: '#0B7A6E', Quality: '#A35C00', Delivery: '#A35C00', Personal: '#5B6070' },
    wash: 0.08,
  },
  dark: {
    paper: '#0F1115', surface: '#161920', sunken: '#0B0D11', ink: '#ECEDEF', graphite: '#B4B8C0', quiet: '#8E939C',
    hairline: '#262A32', strong: '#363B45', dot: 'rgba(255,255,255,0.06)', cobalt: '#8FA3FF', ok: '#43C48E',
    area: { Product: '#8FA3FF', Design: '#C3A2FF', AI: '#4FD1C0', Quality: '#E8A84E', Delivery: '#E8A84E', Personal: '#B4B8C0' },
    wash: 0.14,
  },
};
const BODY = `font-family="Inter, 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif"`;
const DISPLAY = `font-family="'Schibsted Grotesk', Inter, 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif"`;
const MONO = `font-family="Consolas, 'Cascadia Mono', Menlo, monospace"`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const icon = (name, x, y, size, fill) => `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="${fill}">${ICONS[name].map((d) => `<path d="${d}"/>`).join('')}</g>`;
const wrap = (text, max) => String(text).split(' ').reduce((lines, w) => {
  const last = lines[lines.length - 1];
  if (last && (last + ' ' + w).length <= max) lines[lines.length - 1] = last + ' ' + w; else lines.push(w);
  return lines;
}, []);
const lines = (rows, x, y, gap, attrs) => rows.map((r, i) => `<text x="${x}" y="${y + i * gap}" ${attrs}>${esc(r)}</text>`).join('\n');
const svg = (w, h, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" ${BODY}>
<title>${esc(title)}</title>
${body}
</svg>
`;
// Paper with a faint dot grid and a hairline, as the site's bands.
const frame = (t, id, w, h) => `<defs><pattern id="${id}-dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${t.dot}"/></pattern></defs>
<rect width="${w}" height="${h}" rx="18" fill="${t.paper}"/>
<rect width="${w}" height="${h}" rx="18" fill="url(#${id}-dots)"/>
<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="18" fill="none" stroke="${t.hairline}"/>`;
const badge = (t, x, y, size, ic, color) => `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.28}" fill="${color}" fill-opacity="${t.wash * 1.6}" stroke="${color}" stroke-opacity=".35"/>
${icon(ic, x + size * 0.2, y + size * 0.2, size * 0.6, color)}`;
const eyebrow = (t, x, y, text, color = t.quiet, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12.5" font-weight="700" letter-spacing="1.6" fill="${color}">${esc(text.toUpperCase())}</text>`;
const arrow = (t, x1, y, x2) => `<path d="M${x1} ${y}H${x2}m-7 -6 7 6-7 6" fill="none" stroke="${t.strong}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

// Brand marks of his own products, as their READMEs and films draw them.
const redline = (x, y, d) => `<g transform="translate(${x} ${y}) scale(${d / 64})">
<rect x="1" y="1" width="62" height="62" rx="13" fill="#0b0e16" stroke="#3a4670" stroke-width="2"/>
<rect x="12" y="14" width="30" height="6" rx="3" fill="#e7e9f0"/><rect x="12" y="29" width="34" height="6" rx="3" fill="#ff3b4e"/>
<circle cx="53" cy="32" r="4" fill="#ff3b4e"/><rect x="12" y="44" width="22" height="6" rx="3" fill="#e7e9f0"/></g>`;
// Beacon's lighthouse in Beacon blue on a white tile (the app's own mark, frontend/src/components/BeaconMark.tsx).
const beacon = (t, x, y, d) => `<g transform="translate(${x} ${y}) scale(${d / 200})">
<rect width="200" height="200" rx="48" fill="#ffffff" stroke="${t.hairline}" stroke-width="${200 / d}"/><g transform="translate(12 12) scale(0.88)">
<circle cx="100" cy="66" r="46" fill="#4c9be8" opacity="0.12"/>
<path d="M100 66 L24 40 M100 66 L20 86 M100 66 L176 40 M100 66 L180 86" fill="none" stroke="#4c9be8" stroke-width="7" stroke-linecap="round" opacity="0.5"/>
<path d="M82 178 L89 86 H111 L118 178 Z" fill="#4c9be8"/><path d="M86 118 H114 M84 150 H116" fill="none" stroke="#ffffff" stroke-width="9"/>
<rect x="84" y="56" width="32" height="30" rx="5" fill="#1e4f86"/><rect x="91" y="62" width="18" height="18" rx="3" fill="#ffe8a3"/>
<path d="M80 56 L100 36 L120 56 Z" fill="#1e4f86"/><rect x="66" y="174" width="68" height="10" rx="5" fill="#1e4f86"/></g></g>`;

// ---- One title, six roles: each role with its area and its proof (roleMap in site.js) ----
const ROLE_ICON = { layers: 'Layers', trend: 'TrendingUp', pen: 'Draw', chip: 'Memory', shield: 'Shield', users: 'Groups' };
function roles(t) {
  const W = 1280, H = 282, pad = 40, gap = 14, tw = (W - pad * 2 - gap * 5) / 6;
  const tiles = roleMap.map((r, i) => {
    const x = pad + i * (tw + gap), y = 62, c = t.area[r.area] || t.cobalt;
    return `<rect x="${x}" y="${y}" width="${tw}" height="184" rx="14" fill="${t.surface}" stroke="${t.hairline}"/>
<rect x="${x}" y="${y}" width="${tw}" height="4" rx="2" fill="${c}"/>
${badge(t, x + 18, y + 22, 40, ROLE_ICON[r.icon], c)}
${eyebrow(t, x + 68, y + 47, r.area, c)}
${lines(wrap(r.role, 16), x + 18, y + 98, 21, `font-size="17" font-weight="700" fill="${t.ink}" ${DISPLAY}`)}
${lines(wrap(r.proof, 22), x + 18, y + 146, 19, `font-size="14" fill="${t.quiet}"`)}`;
  }).join('\n');
  return svg(W, H, 'One title, six roles: business analyst, operator and strategist, design collaborator, AI prototyper, QA lead and Scrum master, each with its proof', `${frame(t, 'roles', W, H)}
${eyebrow(t, pad, 40, 'One title, six roles')}
${tiles}`);
}

// ---- Project cards: mark, name, status, and the project's own headline number (projects.js) ----
const CARD_ICON = {
  'promise-tracker': 'Forum', 'design-phase': 'DesignServices', 'ai-prototyping': 'AdsClick', 'ai-evaluation': 'FactCheck',
  'claude-marketplace': 'Extension', 'quality-gates': 'VerifiedUser', 'ai-foundations-hackathon': 'MenuBook', 'hackathon-2025': 'EmojiEvents',
};
export const CARDS = ['promise-tracker', 'design-phase', 'ai-prototyping', 'ai-evaluation', 'claude-marketplace', 'quality-gates',
  'ai-foundations-hackathon', 'hackathon-2025', 'ai-qa-workbench', 'beacon'];
const TONE = (t) => ({ progress: t.cobalt, ok: t.ok, neutral: t.quiet });
function card(t, p) {
  const W = 600, H = 252, c = t.area[p.tags[0]] || t.cobalt, st = STATUS[p.status];
  const tone = TONE(t)[st.tone];
  const mark = p.slug === 'ai-qa-workbench' ? redline(32, 30, 56) : p.slug === 'beacon' ? beacon(t, 32, 30, 56) : badge(t, 32, 30, 56, CARD_ICON[p.slug], c);
  const pw = st.label.length * 7.6 + 36;
  const [value, label] = p.kpi;
  return svg(W, H, `${p.name}: ${value} ${label}. ${st.label}`, `${frame(t, p.slug, W, H)}
<rect x="0" y="0" width="${W}" height="${H}" rx="18" fill="none"/>
${mark}
<rect x="${W - 32 - pw}" y="40" width="${pw}" height="28" rx="14" fill="${tone}" fill-opacity="${t.wash * 1.4}" stroke="${tone}" stroke-opacity=".4"/>
<circle cx="${W - 32 - pw + 15}" cy="54" r="3.5" fill="${tone}"/>
<text x="${W - 32 - pw + 25}" y="58.5" font-size="12.5" font-weight="600" fill="${tone}">${esc(st.label)}</text>
${lines(wrap(p.name, 30).slice(0, 2), 32, 122, 30, `font-size="25" font-weight="700" fill="${t.ink}" ${DISPLAY}`)}
<text x="32" y="${H - 34}"><tspan font-size="38" font-weight="700" fill="${c}" ${DISPLAY}>${esc(value)}</tspan><tspan dx="12" font-size="14.5" fill="${t.quiet}">${esc(label)}</tspan></text>`);
}

// ---- Journey: the three chapters and every role and promotion in them (journey.js) ----
const CHAPTER_ICON = ['Brush', 'VerifiedUser', 'AutoAwesome'];
function career(t) {
  const W = 1280, H = 256, pad = 40, cw = (W - pad * 2) / 3, trackY = 146;
  const steps = journey.filter((n) => n.type === 'role' || n.type === 'promotion').sort((a, b) => a.date.localeCompare(b.date));
  const colours = [t.area.Design, t.area.Quality, t.cobalt];
  const bands = chapters.map((ch, i) => {
    const x = pad + i * cw, c = colours[i];
    const mine = steps.filter((n) => chapters.findIndex((k) => n.date <= k.until) === i);
    const nodes = mine.map((n, j) => {
      const nx = x + 34 + j * (cw / Math.max(mine.length, 2)), now = i === chapters.length - 1 && j === mine.length - 1;
      return `<circle cx="${nx}" cy="${trackY}" r="${now ? 9 : 7}" fill="${now ? c : t.paper}" stroke="${c}" stroke-width="3"/>
<text x="${nx - 8}" y="${trackY + 36}" font-size="13" fill="${t.quiet}">${esc(n.when)}</text>
${lines(wrap(n.title, 22), nx - 8, trackY + 58, 19, `font-size="15.5" font-weight="700" fill="${t.ink}" ${DISPLAY}`)}`;
    }).join('\n');
    return `${badge(t, x, 52, 44, CHAPTER_ICON[i], c)}
<text x="${x + 58}" y="70" font-size="13" font-weight="600" fill="${t.quiet}">${esc(ch.years)}</text>
<text x="${x + 58}" y="92" font-size="19" font-weight="700" fill="${t.ink}" ${DISPLAY}>${esc(ch.role)}</text>
<rect x="${x + 4}" y="${trackY - 2}" width="${cw - 16}" height="4" rx="2" fill="${c}" fill-opacity=".45"/>
${nodes}`;
  }).join('\n');
  return svg(W, H, `Career journey: ${chapters.map((c) => `${c.years}, ${c.role}`).join('; ')}`, `${frame(t, 'journey', W, H)}
${eyebrow(t, pad, 34, 'Career journey')}
${bands}`);
}

// ---- How the site is built and published ----
function howItWorks(t) {
  const W = 1280, H = 356;
  const box = (x, y, w, ic, title, sub, c) => `<rect x="${x}" y="${y}" width="${w}" height="74" rx="14" fill="${t.surface}" stroke="${t.hairline}"/>
${badge(t, x + 14, y + 15, 44, ic, c)}
<text x="${x + 72}" y="${y + 33}" font-size="17" font-weight="700" fill="${t.ink}" ${DISPLAY}>${esc(title)}</text>
<text x="${x + 72}" y="${y + 55}" font-size="12.5" fill="${t.quiet}" ${MONO}>${esc(sub)}</text>`;
  const curve = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2 - 2} ${y2}" fill="none" stroke="${t.strong}" stroke-width="2"/>
<path d="M${x2 - 9} ${y2 - 6}l7 6-7 6" fill="none" stroke="${t.strong}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cx = [40, 352, 704, 994], bw = [250, 290, 228, 246], mid = 210, ys = [118, 210, 302];
  const outs = [['Web', 'Site pages', 'React + Vite'], ['PictureAsPdf', 'Resume', 'resume/build.mjs'], ['Image', 'Preview cards', 'scripts/og-images.mjs']];
  return svg(W, H, 'How the site is built: one content folder feeds the site pages, the resume and the preview cards; the build bundles them and GitHub Pages publishes on every push to main. Mahmood directs and reviews; Claude Code writes the code', `${frame(t, 'how', W, H)}
<path d="M40 54V44H1240V54" fill="none" stroke="${t.cobalt}" stroke-opacity=".5" stroke-width="1.5"/>
${eyebrow(t, 640, 34, 'Mahmood decides, specifies and reviews · Claude Code writes the code', t.cobalt, 'middle')}
${box(cx[0], mid - 37, bw[0], 'Description', 'Content', 'src/content/*.js', t.cobalt)}
${outs.map(([ic, ti, sub], i) => box(cx[1], ys[i] - 37, bw[1], ic, ti, sub, [t.area.Product, t.area.Quality, t.area.AI][i])).join('\n')}
${box(cx[2], mid - 37, bw[2], 'Inventory2', 'Build', 'npm run build', t.graphite)}
${box(cx[3], mid - 37, bw[3], 'Public', 'GitHub Pages', 'push to main', t.ok)}
${ys.map((y) => curve(cx[0] + bw[0], mid, cx[1], y)).join('\n')}
${ys.map((y) => curve(cx[1] + bw[1], y, cx[2], mid)).join('\n')}
${arrow(t, cx[2] + bw[2] + 6, mid, cx[3] - 6)}`);
}

const out = (theme, name, body) => {
  const file = join(here, theme, `${name}.svg`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
};
for (const [name, t] of Object.entries(THEMES)) {
  out(name, 'roles', roles(t));
  out(name, 'journey', career(t));
  out(name, 'how-it-works', howItWorks(t));
  for (const slug of CARDS) {
    const p = projects.find((x) => x.slug === slug);
    if (!p) throw new Error(`No project ${slug} in projects.js`);
    out(name, `card-${slug}`, card(t, p));
  }
}
console.log(`Wrote roles, journey, how-it-works and ${CARDS.length} cards, light and dark.`);
