// Runs after `vite build`. GitHub Pages only knows the files in dist/, so a deep link like
// /case-studies/promise-tracker used to be answered by 404.html: the page still rendered, but with a
// 404 status and the home page's preview tags, so LinkedIn and other sites showed a broken card.
// This writes a real page for each route, each with its own title, description, canonical address,
// preview image (public/images/previews/<slug>.png, made by scripts/og-images.mjs) and structured data,
// then the files search engines and AI assistants read: sitemap.xml, feed.xml and llms.txt.
// scripts/prerender.mjs then fills each page with its rendered content, and scripts/seo-check.mjs
// checks the result. See docs/seo/ for the why.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const SITE = 'https://shironigun.github.io';
const VERSION = '2026-12-03'; // bump when the preview images change, so LinkedIn fetches them again
const dist = path.resolve('dist');
const shell = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const { projectPages, projects } = await vite.ssrLoadModule('/src/content/projects.js');
const { articles } = await vite.ssrLoadModule('/src/content/writing.js');
const { areas, areasFor } = await vite.ssrLoadModule('/src/content/expertise.js');
const { pageMeta, caseStudyDescriptions, knowsAbout } = await vite.ssrLoadModule('/src/content/seo.js');
const { person, contact } = await vite.ssrLoadModule('/src/content/site.js');
const { achievements } = await vite.ssrLoadModule('/src/content/achievements.js');
await vite.close();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const write = (rel, body) => {
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
};

// ── When each page last changed: the newest commit touching its sources ──
// Needs full history (the deploy checks out with fetch-depth 0). In a shallow clone every file
// looks changed at once, so dates are left out rather than made up.
const shallow = (() => {
  try { return execFileSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).trim() === 'true'; } catch { return true; }
})();
if (shallow) console.warn('! shallow or missing git history: sitemap and structured data go out without dates');
function lastmod(...files) {
  if (shallow) return null;
  try {
    // Unix time, written out in UTC: a commit's own offset would say where it was made.
    const out = execFileSync('git', ['log', '-1', '--format=%ct', '--', ...files], { encoding: 'utf8' }).trim();
    return out ? new Date(Number(out) * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z') : null;
  } catch { return null; }
}

// ── The person and the site, the same on every page ──
const PERSON = `${SITE}/#person`;
const WEBSITE = `${SITE}/#website`;
// One plain sentence about him, used in structured data and llms.txt.
const product = person.product.charAt(0).toLowerCase() + person.product.slice(1); // 'enterprise dealership CRM'
const employer = person.company.replace(', ', ', part of ');
const summary = `${person.name} is an ${person.title} on an ${product} at ${employer}. He leads AI feature definition, prototyping and evaluation, alongside the QA team.`;
const awards = achievements.filter((a) => ['trophy', 'award', 'spark'].includes(a.icon)).map((a) => (a.year ? `${a.title} (${a.year})` : a.title));
const personNode = {
  '@type': 'Person',
  '@id': PERSON,
  name: person.name,
  alternateName: 'shironigun',
  url: `${SITE}/`,
  image: `${SITE}/images/portrait/mahmood-presenting.webp`,
  jobTitle: person.title,
  description: summary,
  worksFor: { '@type': 'Organization', name: 'Perseus Group', parentOrganization: { '@type': 'Organization', name: 'Constellation Software' } },
  knowsAbout,
  award: awards,
  sameAs: [contact.linkedin, contact.github],
};
const websiteNode = {
  '@type': 'WebSite',
  '@id': WEBSITE,
  url: `${SITE}/`,
  name: person.name,
  alternateName: ['shironigun', 'shironigun.github.io'],
  description: pageMeta['/'].description,
  inLanguage: 'en',
  publisher: { '@id': PERSON },
  author: { '@id': PERSON },
};
const crumbs = (url, list) => ({
  '@type': 'BreadcrumbList',
  '@id': `${url}#breadcrumb`,
  itemListElement: [{ name: 'Home', url: `${SITE}/` }, ...list].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.url ? { item: c.url } : {}) })),
});
const graph = (...nodes) => JSON.stringify({ '@context': 'https://schema.org', '@graph': [websiteNode, personNode, ...nodes.filter(Boolean)] });

// ── One page: the shell with its own head ──
const pagesOut = []; // every indexable page, for the sitemap and the checks
function page({ route, file, title, description, image, alt, type = 'website', nodes = [], sources, preload }) {
  const url = route === '/' ? `${SITE}/` : `${SITE}${route}`;
  const modified = lastmod(...sources);
  let html = shell;
  const meta = (attr, key, value) => {
    const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`, 's');
    if (!re.test(html)) throw new Error(`index.html has no ${attr}="${key}" tag`);
    html = html.replace(re, `$1${esc(value)}$2`);
  };
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  meta('name', 'description', description);
  meta('property', 'og:title', title);
  meta('property', 'og:description', description);
  meta('property', 'og:url', url);
  meta('property', 'og:type', type);
  if (image) meta('property', 'og:image', image);
  if (alt) meta('property', 'og:image:alt', alt);
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  const withDates = nodes.map((n) => (n && modified && n.dateModified === undefined && /Page|Article|Posting/.test([].concat(n['@type']).join()) ? { ...n, dateModified: modified } : n));
  if (preload) html = html.replace('</head>', `  <link rel="modulepreload" crossorigin href="/${preload}" />\n</head>`);
  html = html.replace('</head>', `  <script type="application/ld+json">${graph(...withDates).replace(/</g, '\\u003c')}</script>\n</head>`);
  write(file, html);
  pagesOut.push({ route, url, file, title, description, modified });
}

const webPage = (route, type, extra = {}) => {
  const url = route === '/' ? `${SITE}/` : `${SITE}${route}`;
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: pageMeta[route]?.title,
    description: pageMeta[route]?.description,
    isPartOf: { '@id': WEBSITE },
    inLanguage: 'en',
    ...(route !== '/' ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    ...extra,
  };
};

// ── Home and the top-level pages ──
const top = [
  { route: '/', file: 'index.html', type: 'WebPage', extra: { about: { '@id': PERSON }, mainEntity: { '@id': PERSON } }, sources: ['src/pages/Home.jsx', 'src/content/site.js', 'src/components/HomeDash.jsx'] },
  { route: '/projects', file: 'projects.html', type: 'CollectionPage', name: 'Projects', sources: ['src/pages/Projects.jsx', 'src/content/projects.js', 'src/components/ProjectBoard.jsx'] },
  { route: '/case-studies', file: 'case-studies.html', type: 'CollectionPage', name: 'Case studies', sources: ['src/pages/CaseStudies.jsx', 'src/content/projects.js'] },
  { route: '/about', file: 'about.html', type: 'ProfilePage', name: 'About', extra: { mainEntity: { '@id': PERSON } }, sources: ['src/pages/About.jsx', 'src/content/profile.js', 'src/content/site.js', 'src/content/expertise.js'] },
  { route: '/journey', file: 'journey.html', type: 'WebPage', name: 'Career journey', extra: { about: { '@id': PERSON } }, sources: ['src/pages/Journey.jsx', 'src/content/journey.js'] },
  { route: '/how-i-work', file: 'how-i-work.html', type: 'WebPage', name: 'How I work', extra: { about: { '@id': PERSON } }, sources: ['src/pages/HowIWork.jsx', 'src/content/method.js'] },
  { route: '/contact', file: 'contact.html', type: 'ContactPage', name: 'Contact', extra: { about: { '@id': PERSON } }, sources: ['src/pages/Contact.jsx', 'src/content/site.js'] },
  { route: '/writing', file: 'writing.html', type: 'CollectionPage', name: 'Writing and talks', extra: { hasPart: articles.map((a) => ({ '@id': `${SITE}/writing/${a.slug}#article` })) }, sources: ['src/pages/Writing.jsx', 'src/content/writing.js', 'src/content/achievements.js'] },
];
for (const t of top) {
  const { title, description } = pageMeta[t.route];
  const url = t.route === '/' ? `${SITE}/` : `${SITE}${t.route}`;
  page({
    route: t.route, file: t.file, title, description, sources: t.sources,
    nodes: [webPage(t.route, t.type, t.extra), t.route !== '/' && crumbs(url, [{ name: t.name }])],
  });
}
// GitHub Pages may answer /case-studies with a redirect to /case-studies/ while that folder exists;
// prerender.mjs copies the finished page to case-studies/index.html too, with the same canonical
// address, so either way search engines see one page.

// ── Areas of practice ──
for (const a of areas) {
  const route = `/${a.slug}`;
  const url = `${SITE}${route}`;
  pageMeta[route] = { title: a.title, description: a.description };
  page({
    route, file: `${a.slug}.html`, title: a.title, description: a.description,
    sources: ['src/content/expertise.js', 'src/pages/Expertise.jsx'],
    nodes: [
      webPage(route, 'CollectionPage', {
        about: { '@type': 'Thing', name: a.name },
        author: { '@id': PERSON },
        hasPart: a.evidence.map((s) => ({ '@id': `${SITE}/case-studies/${s}#article` })),
      }),
      crumbs(url, [{ name: a.name }]),
    ],
  });
}

// ── Case studies ──
// Each story is its own chunk; a modulepreload link lets the browser fetch it alongside the app.
const manifestFile = path.join(dist, '.vite/manifest.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {};
const storyChunk = (slug) => manifest[`src/content/case-studies/${slug}.js`]?.file;
let n = 0;
for (const p of projectPages) {
  const route = `/case-studies/${p.slug}`;
  const url = `${SITE}${route}`;
  const image = `${SITE}/images/previews/${p.slug}.png?v=${VERSION}`;
  if (!fs.existsSync(path.resolve('public/images/previews', `${p.slug}.png`))) {
    console.warn(`! no preview image for ${p.slug}; run scripts/og-images.mjs`);
  }
  const full = `${p.name}: Mahmood Ahmad`;
  const title = full.length > 60 ? p.name : full;
  const description = caseStudyDescriptions[p.slug] || p.summary;
  pageMeta[route] = { title, description };
  const repo = p.href && /^https:\/\/github\.com\//.test(p.href) ? p.href : null;
  const parent = p.parent ? projects.find((x) => x.slug === p.parent) : null;
  page({
    route, file: `case-studies/${p.slug}.html`, title, description, image, alt: `${p.name}: ${p.summary}`, type: 'article',
    preload: storyChunk(p.slug),
    sources: [`src/content/case-studies/${p.slug}.js`],
    nodes: [
      webPage(route, 'WebPage', { primaryImageOfPage: { '@type': 'ImageObject', url: image }, mainEntity: { '@id': `${url}#article` } }),
      {
        '@type': 'Article',
        '@id': `${url}#article`,
        headline: `${p.name}: ${p.question}`.slice(0, 110),
        description,
        url,
        image,
        author: { '@id': PERSON },
        publisher: { '@id': PERSON },
        mainEntityOfPage: { '@id': `${url}#webpage` },
        inLanguage: 'en',
        about: [...areasFor(p.slug).map((a) => ({ '@type': 'Thing', name: a.name })), ...(repo ? [{ '@id': `${url}#code` }] : [])],
      },
      repo && {
        '@type': 'SoftwareSourceCode',
        '@id': `${url}#code`,
        name: p.name,
        description: p.summary,
        codeRepository: repo,
        author: { '@id': PERSON },
        ...(p.demo ? { url: p.demo } : {}),
      },
      crumbs(url, [{ name: 'Case studies', url: `${SITE}/case-studies` }, ...(parent ? [{ name: parent.name, url: `${SITE}/case-studies/${parent.slug}` }] : []), { name: p.name }]),
    ],
  });
  n += 1;
}

// ── Articles ──
for (const a of articles) {
  const route = `/writing/${a.slug}`;
  const url = `${SITE}${route}`;
  const full = `${a.title}: Mahmood Ahmad`;
  const title = full.length > 70 ? a.title : full;
  pageMeta[route] = { title, description: a.excerpt };
  page({
    route, file: `writing/${a.slug}.html`, title, description: a.excerpt, type: 'article',
    sources: ['src/content/writing.js'],
    nodes: [
      webPage(route, 'WebPage', { mainEntity: { '@id': `${url}#article` } }),
      { '@type': 'BlogPosting', '@id': `${url}#article`, headline: a.title.slice(0, 110), description: a.excerpt, url, author: { '@id': PERSON }, publisher: { '@id': PERSON }, mainEntityOfPage: { '@id': `${url}#webpage` }, inLanguage: 'en' },
      crumbs(url, [{ name: 'Writing and talks', url: `${SITE}/writing` }, { name: a.title }]),
    ],
  });
}
console.log(`✓ ${top.length} pages, ${areas.length} areas, ${n} case studies and ${articles.length} articles, each with its own head and structured data`);

// ── The 404 page: never indexed ──
{
  const f = path.join(dist, '404.html');
  let html = fs.readFileSync(f, 'utf8');
  html = html.replace('</head>', '  <meta name="robots" content="noindex" />\n</head>').replace(/<link rel="canonical" href="[^"]*" \/>\n?\s*/, '');
  fs.writeFileSync(f, html);
}

// ── /roadmap: a personal page reached only by its address. It gets its own file so the address
// returns 200, but it is noindex, has no canonical, and stays out of the sitemap, the feed and llms.txt. ──
{
  const html = fs.readFileSync(path.join(dist, '404.html'), 'utf8')
    .replace(/<title>[^<]*<\/title>/, '<title>Roadmap</title>')
    .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  fs.writeFileSync(path.join(dist, 'roadmap.html'), html);
  console.log('✓ roadmap.html (noindex, not in the sitemap)');
}

// ── sitemap.xml: every indexable page, with the date its content last changed ──
// The public documents open in the site's viewer, so no page links to the file itself; listing them
// here is how search engines find them.
const docs = fs.readdirSync(path.resolve('public/documents')).filter((f) => f.endsWith('.pdf'))
  .map((f) => ({ url: `${SITE}/documents/${f}`, modified: lastmod(`public/documents/${f}`) }));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pagesOut, ...docs].map((p) => `  <url><loc>${xml(p.url)}</loc>${p.modified ? `<lastmod>${p.modified}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
console.log(`✓ sitemap.xml with ${pagesOut.length} pages and ${docs.length} documents${shallow ? ' (no dates)' : ''}`);

// ── feed.xml: the case studies and articles, newest change first ──
{
  const entries = pagesOut
    .filter((p) => p.route.startsWith('/case-studies/') || p.route.startsWith('/writing/'))
    .sort((a, b) => (b.modified || '').localeCompare(a.modified || ''));
  const updated = (d) => d || new Date().toISOString();
  write('feed.xml', `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
  <title>Mahmood Ahmad: case studies and writing</title>
  <subtitle>${xml(pageMeta['/'].description)}</subtitle>
  <link href="${SITE}/feed.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE}/" rel="alternate" type="text/html"/>
  <id>${SITE}/</id>
  <updated>${updated(entries[0]?.modified)}</updated>
  <author><name>${xml(person.name)}</name><uri>${SITE}/</uri></author>
${entries.map((e) => `  <entry>
    <title>${xml(e.title)}</title>
    <link href="${e.url}" rel="alternate" type="text/html"/>
    <id>${e.url}</id>
    <updated>${updated(e.modified)}</updated>
    <summary>${xml(e.description)}</summary>
  </entry>`).join('\n')}
</feed>
`);
  console.log(`✓ feed.xml with ${entries.length} entries`);
}

// ── llms.txt: a plain-text map of the site for AI assistants, written from the same content ──
{
  const lines = [
    `# ${person.name} (shironigun)`,
    '',
    `> ${summary} He builds tools by directing AI agents: he decides, specifies and reviews, and Claude Code writes the code.`,
    '',
    `His title is ${person.title}. AI product management, AI evaluation, AI agents and quality engineering are areas he works in and shows evidence for on this site; they are not job titles he holds. Every claim on the site separates what he decided, what AI built and what the team delivered.`,
    '',
    '## Areas of practice',
    '',
    ...areas.map((a) => `- [${a.name}](${SITE}/${a.slug}): ${a.description}`),
    '',
    '## Case studies',
    '',
    ...projectPages.map((p) => `- [${p.name}](${SITE}/case-studies/${p.slug}): ${caseStudyDescriptions[p.slug] || p.summary}`),
    '',
    '## Writing and talks',
    '',
    ...articles.map((a) => `- [${a.title}](${SITE}/writing/${a.slug}): ${a.excerpt}`),
    `- [Writing and talks](${SITE}/writing): talks, courses, handbooks and public documents.`,
    '',
    '## About him',
    '',
    `- [About](${SITE}/about): experience, certifications, skills, recognition and quick answers.`,
    `- [Career journey](${SITE}/journey): roles, promotions, projects, talks and awards since 2021.`,
    `- [How I work](${SITE}/how-i-work): his operating model, requirements, design review and AI practice.`,
    `- [Projects](${SITE}/projects): every project as a board, with status.`,
    `- [Resume (PDF)](${SITE}${contact.resumeLight})`,
    '',
    '## Profiles and code',
    '',
    `- [GitHub: shironigun](${contact.github})`,
    `- [LinkedIn: shironigun](${contact.linkedin})`,
    `- [Claude Code marketplace (public repository)](${contact.pluginRepo})`,
    '',
    '## Optional',
    '',
    `- [Sitemap](${SITE}/sitemap.xml)`,
    `- [Feed](${SITE}/feed.xml)`,
    `- Contact: ${contact.email}`,
    '',
  ];
  write('llms.txt', lines.join('\n'));
  console.log('✓ llms.txt');
}

// The build manifest was only needed for the preload links above; it is not published.
fs.rmSync(path.join(dist, '.vite'), { recursive: true, force: true });

// The index the prerender and the checks work from (kept out of dist, so it is never published).
fs.mkdirSync(path.resolve('.cache/seo'), { recursive: true });
fs.writeFileSync(path.resolve('.cache/seo/pages.json'), JSON.stringify(pagesOut, null, 2));

// Share pages for things LinkedIn can only link to as a file (a certificate image, a PDF): each is a
// small page with its own preview tags that opens the file, so the link shows a real preview
// instead of a blank card. Linked from his LinkedIn experience media.
const shares = [
  { id: 'manager-essentials', title: 'Manager Essentials Training certificate', description: 'Six-month leadership programme at Perseus Group, built on DDI’s frontline-leader curriculum: coaching, delegation and developing people.', image: '/certifications/manager-essentials-certificate.jpg', to: '/certifications/manager-essentials-certificate.jpg' },
  { id: 'employee-of-the-month', title: 'Employee of the Month, December 2026', description: 'For mentoring and sharing knowledge across the team, and for turning AI concepts such as Promise Tracker into practical features.', image: '/images/recognition/employee-of-the-month-dec-2026.jpg', to: '/images/recognition/employee-of-the-month-dec-2026.jpg' },
  { id: 'csm', title: 'Certified ScrumMaster® (CSM®)', description: 'Scrum Alliance certification, December 2024.', image: '/certifications/CSM.jpeg', to: '/certifications/CSM.jpeg' },
  { id: 'istqb-ctfl', title: 'ISTQB® Certified Tester Foundation Level', description: 'ISTQB® foundation certification in software testing, July 2024.', image: '/certifications/ISTQB-Certificate.jpeg', to: '/certifications/ISTQB-Certificate.jpeg' },
  { id: 'selenium-csharp-notes', title: 'Selenium WebDriver notes in C#', description: 'A 13-page guide to browser automation with Selenium WebDriver in C#, written for other automation testers.', image: `/images/previews/selenium-csharp-notes.png?v=${VERSION}`, to: '/documents/selenium-csharp-notes.pdf' },
  { id: 'hackathon-first-prize', title: 'First prize, division-wide AI hackathon', description: 'The winning team with the First Prize card: 1st of 11 teams, 2025.', image: '/images/events/hackathon-first-prize.jpg', to: '/images/events/hackathon-first-prize.jpg' },
  { id: 'hackathon-final-pitch', title: 'Presenting the final pitch', description: 'Presenting the team’s AI solution to the judges at the division-wide AI hackathon, 2025.', image: '/images/events/hackathon-final-presentation.jpg', to: '/images/events/hackathon-final-presentation.jpg' },
  { id: 'ai-foundations-organiser', title: 'Certificate of appreciation: AI Foundations', description: 'For organising and delivering AI Foundations: Powering Work with AI Orchestration, August 2026.', image: '/certifications/ai-foundations-organiser-certificate.jpg', to: '/certifications/ai-foundations-organiser-certificate.jpg' },
  { id: 'dis-ai-foundations', title: 'AI Foundations: From Developer to Orchestrator', description: 'Certificate of completion for the five-day cross-division AI hackathon, July 2026.', image: '/certifications/dis-ai-foundations-certificate.jpg', to: '/certifications/dis-ai-foundations-certificate.jpg' },
  { id: 'postman-evaluation-doc', title: 'Postman API testing evaluation (10 pages)', description: 'The written evaluation: features, plans, strengths, limits and the recommendation.', image: `/images/previews/doc-postman-evaluation.png?v=${VERSION}`, to: '/documents/postman-api-testing-evaluation.pdf' },
  { id: 'postman-presentation', title: 'Postman proof of concept (35 slides)', description: 'The presentation given to the whole division in May 2025.', image: `/images/previews/doc-postman-presentation.png?v=${VERSION}`, to: '/documents/postman-poc-presentation.pdf' },
  { id: 'claude-handbook', title: 'Working with Claude: The Eleven Building Blocks (183 pages)', description: 'A practical handbook created for the AI Foundations hackathon, so the learning continues across the division.', image: `/images/previews/doc-handbook.png?v=${VERSION}`, to: '/documents/working-with-claude-eleven-building-blocks.pdf' },
  { id: 'how-to-standard', title: 'How-to guide standard (8 pages)', description: 'A public copy of the standard for writing a feature how-to guide for dealers.', image: `/images/previews/doc-how-to-standard.png?v=${VERSION}`, to: '/documents/how-to-guide-standard.pdf' },
];
for (const s of shares) {
  const url = `${SITE}/share/${s.id}`;
  write(`share/${s.id}.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.title)}: Mahmood Ahmad</title>
<meta name="description" content="${esc(s.description)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${s.image}">
<meta property="og:image:alt" content="${esc(s.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url=${s.to}">
<link rel="canonical" href="${url}">
</head>
<body style="font-family: system-ui, sans-serif; padding: 2rem;">
<p>Opening <a href="${s.to}">${esc(s.title)}</a>…</p>
</body>
</html>
`);
}
console.log(`✓ ${shares.length} share pages`);
