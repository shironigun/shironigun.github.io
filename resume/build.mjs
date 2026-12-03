// Builds the resumes from the site's own content, so they never drift from it.
//
//   node resume/build.mjs
//
// Writes:
//   resume/Mahmood_Ahmad.tex                  the full resume on Jake's Resume template, for Overleaf
//   public/resumes/Mahmood_Ahmad.pdf          that .tex compiled: the resume every button opens
//   public/resumes/dark/Mahmood_Ahmad.pdf     A4, dark, printed from HTML (no Jake's equivalent)
//   public/resumes/Mahmood_Ahmad_Resume.pdf, _Resume_Light.pdf, _Resume_Dark.pdf   copies under the old names, so
//                                             links shared before 2 Dec 2026 keep working
// Every file a reader saves is named after him only, light or dark (his call, 2 Dec 2026), so the two
// themes live in separate folders.
//
// The main resume is the Jake's-template .tex compiled with Tectonic (scoop install tectonic), the
// same output Overleaf gives. The dark PDF is printed by Chrome (or Edge) in headless mode; no dev
// server is needed. The experience,
// skills, tools, certifications and recognition come from src/content; only the short summary and
// the one-page LaTeX bullets are written here. Never add a phone number or a location: the site
// doesn't say where he is based, and neither may the resume.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

// ── Content, loaded through Vite so the site's own modules resolve as they do in the browser ──
const vite = await createServer({ root, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const { experience, education, certifications } = await vite.ssrLoadModule('/src/content/profile.js');
const { person, contact, recognition, tools } = await vite.ssrLoadModule('/src/content/site.js');
// The resume lists only the keywords product-manager and AI product roles search for (his call, 2 Dec 2026), none repeating a
// word from the experience above, then one line of tools. The site keeps the full LinkedIn list.
const resumeSkills = [
  { group: 'Product', items: ['Discovery', 'Go-to-market', 'Business analysis', 'Product analytics (SQL)', 'Stakeholder alignment', 'UX'] },
  { group: 'AI', items: ['Generative AI', 'Prompt design', 'LLM workflows'] },
];
const resumeToolLine = ['Jira', 'Azure DevOps', 'Figma Make', 'Claude Code', 'MCP', 'Postman'];
const skillGroups = [...resumeSkills, { group: 'Tools', items: resumeToolLine }];
const { recentEvents } = await vite.ssrLoadModule('/src/content/achievements.js');
await vite.close();

// ── Resume rules (his, Nov 2026) ──
//   - The summary says why a company should hire him: no "I", no current company, no official title
//     (the official title is the first role under Experience). Action words and adverbs.
//   - Experience is plain bullets: no bold label before each one. One or two lines each, a strong
//     verb first, past tense throughout, a number wherever the facts have one. Every bullet, project and
//     summary sentence opens with a different word from his 100 action words list (Interviewology); no repeats.
//   - Every date sits right-aligned, in one format: "Mon YYYY" or "Mon YYYY - Present" (a plain hyphen: some viewers and ATS mangle the en dash).
//   - Nothing repeats across sections: a fact lives in Experience, Projects or Awards, not two.
// The bullets live in src/content/profile.js (`bullets`), shared with the About page and LinkedIn.
// The resume starts at SQA Trainee (Dec 2023): only the Perseus Group roles. The site's Journey and
// About still show the earlier design roles. The two-month trainee stint is folded into the Junior SQA
// role (2 Dec 2026, after an external review flagged a role under a year): one QA role, Dec 2023 to Dec 2025,
// keeping the trainee's style-guide bullet and leaving its two testing bullets to the site.
const RESUME_PICK = {
  // AI work is described by its kind (conversation intelligence, generative campaign AI, evaluation), never by feature name (his call, 2 Dec 2026).
  // Evaluation reads as owning the release decision, never as testing: "API tests" and "regression suites" pulled Relevance
  // down to 55 to 65 ("framed through a QA lens"). Keep the whole resume under about 920 words; ~950 drew "about 3 pages".
  'Product Quality Analyst': ['Headed definition', 'Prototyped 3 AI concepts', 'Assembled the dealer pilot', 'Set the release gate', 'Spearheaded design and review', 'Helped win partnerships', 'Influenced roadmap priorities', 'Specified subscription entitlements', 'Steered the mobile app redesign', 'Took charge of QA', 'Organised the AI Foundations'],
  // The hackathon win moved to Awards and the trainee's Selenium cheat sheet came in (his call, 2 Dec 2026).
  // At most five one-line bullets for the earlier role (his call, 2 Dec 2026); training hires and the interface conventions stay on the site.
  'Junior SQA Analyst': ['Identified acceptance', 'Quantified about 40%', 'Founded a product-knowledge', 'Originated a design phase', 'Compiled a Selenium'],
};
// The private resume (2 Dec 2026, his call): the copy he sends with applications carries business figures the public
// site never shows (revenue, onboarding share, pilot sign-ups). RESUME_PRIVATE=1 reads them from the git-ignored
// docs/private/resume-private.json ({ summary, bullets: { "<opening words>": "<full bullet>" } }) and writes every
// output to docs/private/resume/, so no private figure reaches public/ or the committed .tex.
const PRIVATE = process.env.RESUME_PRIVATE === '1';
const priv = PRIVATE ? JSON.parse(fs.readFileSync('docs/private/resume-private.json', 'utf8')) : null;
const OUT = PRIVATE ? 'docs/private/resume' : 'public/resumes';
// Resume-only wording for a site bullet whose words the summary already uses (the 40% result moved into the summary).
// Resume-only wording: the 40% result moved into the summary, and the earlier role's bullets fit on one line each.
const RESUME_WORDING = {
  'Helped win partnerships': 'Helped win partnerships with multiple sister units; the revamp made the CRM their client dealers’ choice, with 10% of Dealer Information Systems’ dealers moved over so far and further integrations opening.',
  'Set the release gate': 'Set the release gate for LLM features, from commitment extraction to campaign copywriting: 137 assertions over 10 AI functions audit each instruction against observed outputs and benchmark 3 model endpoints on speed and compliance.',
  'Quantified about 40%': 'Kept critical escapes at zero for 6 straight iterations after rollout.',
  'Identified acceptance': 'Traced 68% of production bugs to acceptance-criteria gaps and designed Quality Gates, adopted by 3 other teams.',
  'Founded a product-knowledge': 'Founded a product-knowledge programme of 120+ classes for developers, QA and BA staff, with 60+ SOPs.',
  'Compiled a Selenium': 'Compiled a public Selenium WebDriver cheat sheet in C# on locators, waits and browser drivers.',
};
const swap = (b) => {
  const key = priv && Object.keys(priv.bullets || {}).find((k) => b.startsWith(k));
  if (key) return priv.bullets[key];
  const own = Object.keys(RESUME_WORDING).find((k) => b.startsWith(k));
  return own ? RESUME_WORDING[own] : b;
};
// Resume-only links inside bullets, so a recruiter can open the work.
const BULLET_LINKS = { 'Selenium WebDriver cheat sheet': 'https://shironigun.github.io/documents/selenium-csharp-notes.pdf' };
const perseusRoles = experience.filter((r) => r.start >= '2023-12');
const trainee = perseusRoles.find((r) => r.role === 'SQA Trainee');
const resumeRoles = perseusRoles
  .filter((r) => r !== trainee)
  .map((r) => (r.role === 'Junior SQA Analyst' && trainee
    ? { ...r, role: 'Junior SQA Analyst (joined as SQA Trainee)', period: trainee.period.replace(/ to .*/, '') + r.period.replace(/^.* to /, ' to '), bullets: [...r.bullets, ...trainee.bullets] }
    : r))
  // Three to seven bullets per role, product work first (2 Dec 2026, after the underpaid.cv review: recruiters read 3 to 5
  // bullets a role). The wording is the shared set in profile.js; the resume only picks and orders it. The rest stay on the site.
  // The same employer line on both roles: a shorter line on the earlier role read to the scorer as "no employer named" (2 Dec 2026).
  .map((r) => ({ ...r, company: `${r.company}, CRM for automotive, agricultural and equipment dealerships`, bullets: pick(r) }));
function pick(r) {
  const order = RESUME_PICK[r.role.replace(/ \(.*\)$/, '')];
  if (!order) return r.bullets;
  return order.map((start) => {
    const b = r.bullets.find((x) => x.startsWith(start));
    if (!b) throw new Error(`Resume pick not found in profile.js: ${start}`);
    return swap(b);
  });
}

// Certifications: the professional ones, newest first, each with its month. The introductory courses
// stay on the site, and the organiser's certificate of appreciation is listed under Awards.
const CERT_DATES = { 'Manager Essentials Training': 'Nov 2026', 'AI Foundations: From Developer to Orchestrator': 'Jul 2026', 'Business Analysis Fundamentals': 'Feb 2026', 'Certified ScrumMaster® (CSM®)': 'Dec 2024', 'Certified Tester Foundation Level': 'Jul 2024' };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sortKey = (d) => `${d.slice(-4)}-${String(MONTHS.indexOf(d.slice(0, 3)) + 1).padStart(2, '0')}`;
const newestFirst = (a, b) => sortKey(b.when).localeCompare(sortKey(a.when));
// Issuers a recruiter recognises (the review flagged in-house certificates as having no issuer).
const CERT_ISSUERS = { 'Manager Essentials Training': 'Perseus Group (DDI frontline curriculum)' };
const resumeCerts = certifications
  .filter((c) => CERT_DATES[c.title])
  // Each certificate links to its file on the site, so a recruiter can open the real certificate (his call, 2 Dec 2026).
  .map((c) => ({ ...c, issuer: CERT_ISSUERS[c.title] || c.issuer, when: CERT_DATES[c.title], href: c.file ? `https://shironigun.github.io${c.file}` : '' }))
  .sort(newestFirst);
// Awards with their dates, newest first. The 2025 hackathon win is listed here, not in Experience (his call, 2 Dec 2026).
const AWARD_DATES = { 'VP Award': 'Jan 2025', 'AI Innovator of the Month': 'Jun 2026', 'Division All-Hands Recognition': 'Jan 2025', 'Annual Special Thanks': 'Jun 2025' };
const AWARD_DETAILS = { 'VP Award': 'Contributions to multimillion-dollar targets', 'AI Innovator of the Month': 'For remaking the product with AI', 'Division All-Hands Recognition': 'Continuous improvement', 'Annual Special Thanks': 'In consecutive years' };
const awards = [
  ...recognition.filter((r) => AWARD_DATES[r.title]).map((r) => ({ title: r.title, detail: AWARD_DETAILS[r.title] || r.detail, when: AWARD_DATES[r.title] })),
  { title: 'Certificate of Appreciation', detail: 'For hosting the AI cohort', when: 'Aug 2026' },
  { title: 'First Place, Division-wide AI Hackathon', detail: '1st of 11 entries', when: 'May 2025' },
].sort(newestFirst);

const links = [
  { text: contact.email, href: `mailto:${contact.email}` },
  { text: 'linkedin.com/in/shironigun', href: contact.linkedin },
  { text: 'github.com/shironigun', href: contact.github },
  { text: 'shironigun.github.io', href: 'https://shironigun.github.io' },
];
// The headline is the searchable title only (2 Dec 2026, after an external review flagged a list of duties
// recruiters can't search). Update the LinkedIn headline to match.
const headline = person.title;
// The summary sells results (his call, 22 Nov 2026): implied first person in the past tense ("Earned", not
// "Consistently delivers"), opening with the most eye-catching result of his work (no awards or competitions). It never
// names a title, years of experience, the sector, the company, certifications or "I".
// Two to three lines with the strongest numbers first (2 Dec 2026, after the underpaid.cv review).
// His call (2 Dec 2026): the resume the site serves carries his business figures (28% product revenue rise, about 10 dealers in
// the AI trial, 10% of Dealer Information Systems dealers moved over, 137 assertions over 10 AI functions), as the application copy did.
const summary = priv?.summary ?? `Led a UI overhaul serving 100% of dealers, part of a 28% rise in product revenue that met annual goals. Brought AI from idea to a trial about 10 dealers entered at once, accountable for requirements and the launch kit. Strengthened delivery with Quality Gates: about 40% less defect leakage within 6 months.`;
// Projects, newest first by start date; one line each (under about 18 words), a verb first. No product name.
// Eight projects, each linking to the work itself (2 Dec 2026: an external review flagged unverifiable work, and he asked
// for more of the portfolio, product work first). Subsystem documentation and the plugin pages stay on the site.
// Redline was first called the AI QA Workbench (renamed by him, Dec 2026).
const projects = [
  // Each project's name links to the work itself, with no URL shown, and carries two result bullets (his calls, 2 Dec 2026). Beacon's repo is private, so it
  // links to the live demo; Redline's repo still names an internal host, so it links to its case study. Both are framed as he
  // uses them (2 Dec 2026): Beacon for operations, the service desk and Product Owners; Redline for feature analysis, then QA. Product decisions and
  // AI prototyping moved into Experience. Newest first.
  { name: 'Product Promo Films', note: '', when: 'Nov 2026', href: 'https://shironigun.github.io/case-studies/promo-films', points: ['Scripted and art-directed 3 promo films (enterprise, store and AI narrative) from genuine screens with fictional records.', 'Debuted 2 at an industry expo, where dealers joined the sign-up queue on the spot.'] },
  { name: 'Dealer Feature Guides', note: '', when: 'Nov 2026', href: 'https://shironigun.github.io/case-studies/feature-guides', points: ['Drafted a how-to standard from global documentation norms and our house voice; a linter enforces it on every guide.', 'Wrote a complete AI explainer, verified with the source and cut by a third in edits.'] },
  { name: 'Claude Code Marketplace', note: '', when: 'Oct 2026', href: 'https://github.com/shironigun/marketplace', points: ['Shipped 11 plugins and 41 skills, each built for one actual job and installable with a single command.', 'Picked up by our QA colleagues for their own products.'] },
  { name: 'Skills Evals Lab', note: '', when: 'Oct 2026', href: 'https://shironigun.github.io/labs/skills-evals-lab.html', points: ['Taught an LLM evaluation method (each rule isolated, 3 passes apiece) in a 17-lesson beginner course with 6 labs.', 'Graded a QA add-on at 83.3% across 9 assessments with it.'] },
  { name: 'Redline', note: '', when: 'Jul 2026', href: 'https://shironigun.github.io/case-studies/ai-qa-workbench', points: ['Orchestrated 19 specialised agents that dissect a user story’s intent, then carry it through test cases, automation, pipeline executions and issue tickets for QA.', 'Started during a five-day Perseus-wide AI challenge, then became the AI Foundations template.'] },
  { name: 'Beacon', note: '', when: '2026', href: 'https://beacon-demo-2f8e.onrender.com', points: ['Created a dashboard where operations, the service desk and Product Owners follow pending items by platform, module and connected system.', 'Recalculates every number as filters change and exports any view as an offline report; transferred to its long-term maintainers.'] },
];
// No two bullets, projects or summary sentences may open with the same word.
{
  const openers = [...resumeRoles.flatMap((r) => r.bullets), ...projects.flatMap((p) => p.points), ...summary.split(/(?<=\.) /)].map((t) => t.split(' ')[0].toLowerCase());
  const repeats = openers.filter((w, i) => openers.indexOf(w) !== i);
  if (repeats.length) throw new Error(`Repeated opening words: ${[...new Set(repeats)].join(', ')}`);
}
const dates = (period) => period.replace(' to present', ' - Present').replace(' to ', ' - ');
const row = (title, when, sub, href, sep = ', ') => `<li><span><b>${href ? `<a href="${esc(href)}">${esc(title)}</a>` : esc(title)}</b>${sub ? `${sep}${esc(sub)}` : ''}</span><span class="period">${esc(when)}</span></li>`;
const headed = (name, href, note, when, points) => `<div class="proj"><div class="roleHead"><span><b>${href ? `<a href="${esc(href)}">${esc(name)}</a>` : esc(name)}</b>${note ? ` | <em>${esc(note)}</em>` : ''}</span><span class="period">${esc(when)}</span></div><ul class="points">${points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
const linkify = (s, wrap) => Object.entries(BULLET_LINKS).reduce((acc, [t, u]) => acc.replace(t, wrap(t, u)), s);
// Talks and events from the site, newest first, with his role in each. Participation, and the sessions
// already in Experience (domain training, Quality Gates), are left off.
const ROLE = { Talk: 'Speaker', Workshop: 'Presenter', Organised: 'Organiser' };
const TALK_DATES = { 'Postman API testing: proof of concept': 'May 2025' };
// His role in a talk, where "Speaker" alone undersells it (2 Dec 2026).
const TALK_ROLES = { 'The Lift: Why AI isn’t about 10x': 'Co-presenter' };
// What each talk changed, in one result line (his call, 2 Dec 2026), and a link where the material is public.
const TALK_POINTS = {
  'The Lift: Why AI isn’t about 10x': 'Argued at Perseus Group’s AI Pulse, with the R&D Director and Initiative Manager, that AI lifts productivity rather than multiplying it and that context is the limit.',
  'AI Foundations: From Doing to Directing': 'Keynoted the event for the entire division with a tour of the Claude ecosystem and MCP servers, exercises for each discipline and an Azure DevOps showcase.',
  'AI workshop on Claude skills': 'Covered the QA and product half alongside the R&D Director, walking the room through my QA Engineering plugin.',
  'Postman API testing: proof of concept': 'Compared 15 capabilities across 35 slides; 5+ squads switched to Postman for API validation.',
};
const TALK_LINKS = {
  'AI Foundations: From Doing to Directing': 'https://shironigun.github.io/case-studies/ai-foundations-hackathon',
  'AI workshop on Claude skills': 'https://shironigun.github.io/case-studies/qa-plugin',
  'Postman API testing: proof of concept': 'https://shironigun.github.io/documents/postman-poc-presentation.pdf',
};
const TALK_TITLES = { 'AI Foundations: Powering Work with AI Orchestration': 'AI Foundations Hackathon: 9 Briefs, 10 Participants, 10 Working Demos', 'AI workshop on Claude skills': 'AI Workshop on Claude Skills', 'The Lift: Why AI isn’t about 10x': 'The Lift: Why AI Isn’t About 10x', 'Postman API testing: proof of concept': 'Postman API Testing: Proof of Concept' };
// The talks people heard (his call, 2 Dec 2026: the Postman proof of concept and the skills workshop are back). The organised
// hackathon, domain training and Quality Gates sessions are results in Experience, so they are left off here.
const talks = recentEvents
  .filter((e) => TALK_POINTS[e.title])
  .map((e) => ({ title: TALK_TITLES[e.title] || e.title, role: TALK_ROLES[e.title] || ROLE[e.label], when: TALK_DATES[e.title] || e.when, point: TALK_POINTS[e.title], href: TALK_LINKS[e.title] }))
  .sort((a, b) => sortKey(b.when).localeCompare(sortKey(a.when)));
if (talks.length !== Object.keys(TALK_POINTS).length) throw new Error('A talk in TALK_POINTS is missing from achievements.js');
for (const t of talks) if (!/^[A-Z][a-z]{2} \d{4}$/.test(t.when)) throw new Error(`Talk date not "Mon YYYY": ${t.title} (${t.when})`);

// No word is used twice across the resume's own wording (his rule, 2 Dec 2026): every verb, and every describing word,
// appears once, so the page covers more ground. Words are grouped by family (lead, led, leadership; direct, director).
// Allowed to repeat: the core keywords recruiters search for, names (people's titles, products, tools, the employer), and
// short function words. Official titles (roles, certificates, awards, talks, projects) are names and are not checked.
{
  const ALLOW = new Set(['ai', 'product', 'dealer', 'dealership', 'crm', 'qa', 'design']);
  const NAMES = ['MCP servers', 'QA Engineering plugin', 'API', 'Perseus Group', 'Product Owner', 'Scrum Master', 'Initiative Manager', 'R&D Director', 'Dealer Information Systems', 'Quality Gates',
    'Claude Code', 'Claude', 'Figma Make', 'AI Foundations', 'Selenium WebDriver', 'Selenium', 'Messenger', 'Deals', 'Payments', 'C#', 'CSM®', 'CSM',
    'SQL', 'DMS', 'UX', 'LLM', 'MCP', 'Azure DevOps', 'Jira', 'Aha!', 'Playwright', 'Postman', 'TestRail'];
  const STOP = new Set(('a an the and or of to in on at by for with from as into its their his her our every each all any that this these those than ' +
    'then so but nor not no is are was were be been being has have had it them they we he she you via per up out over under about after before ' +
    'within without across through between while which who what when where how also more most other others one').split(' '));
  const IRREGULAR = { led: 'lead', leading: 'lead', leadership: 'lead', leader: 'lead', director: 'direct', direction: 'direct', wrote: 'write',
    written: 'write', built: 'build', taught: 'teach', ran: 'run', won: 'win', grew: 'grow', made: 'make', brought: 'bring', took: 'take',
    drove: 'drive', held: 'hold', met: 'meet', kept: 'keep', gave: 'give', shown: 'show', chose: 'choose', went: 'go', sent: 'send',
    found: 'find', began: 'begin', analysis: 'analys', analyst: 'analyst', analysts: 'analyst', owner: 'own', ownership: 'own',
    management: 'manag', manager: 'manag', tester: 'test', testers: 'test', testing: 'test', designer: 'design', designers: 'design' };
  const family = (word) => {
    let w = word.toLowerCase().replace(/[’']s$/, '').replace(/[’']/g, '');
    if (IRREGULAR[w]) return IRREGULAR[w];
    for (const end of ['izations', 'ization', 'ational', 'ations', 'ation', 'ements', 'ement', 'ments', 'ment', 'ership', 'ities', 'ity', 'ness',
      'ings', 'ing', 'ions', 'ion', 'ated', 'ates', 'ate', 'ers', 'er', 'ies', 'ied', 'ed', 'es', 's', 'ly', 'al', 'ive']) {
      if (w.length - end.length >= 3 && w.endsWith(end)) { w = w.slice(0, -end.length); break; }
    }
    return w.replace(/([b-df-hj-np-tv-z])\1$/, '$1').replace(/e$/, '');
  };
  const segments = [
    ...summary.split(/(?<=\.) /),
    ...resumeRoles.flatMap((r) => r.bullets),
    ...projects.flatMap((p) => p.points),
    ...talks.map((t) => t.point),
    ...skillGroups.flatMap((g) => [g.group, ...g.items]),
    ...awards.map((a) => a.detail || ''),
    ...Object.values(CERT_ISSUERS),
  ];
  const seen = new Map();
  for (const seg of segments) {
    let text = seg;
    for (const n of [...NAMES].sort((a, b) => b.length - a.length)) text = text.split(n).join(' ');
    for (const w of text.match(/[A-Za-z][A-Za-z’']*/g) || []) {
      if (w.length < 2 || STOP.has(w.toLowerCase())) continue;
      const plain = w.toLowerCase().replace(/[’']s?$/, '');
      if (ALLOW.has(plain) || ALLOW.has(plain.replace(/s$/, ''))) continue;
      const f = family(w);
      if (ALLOW.has(f)) continue;
      seen.set(f, [...(seen.get(f) || []), w]);
    }
  }
  const repeated = [...seen].filter(([, ws]) => ws.length > 1).map(([, ws]) => ws.join('/'));
  if (repeated.length) throw new Error(`Words used more than once in the resume: ${repeated.join(', ')}`);
}

// ── The PDFs ──
// Straight apostrophes in the PDFs: some applicant-tracking systems misread the curly one.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[‘’]/g, "'");
const THEMES = {
  light: { bg: '#FFFFFF', ink: '#15171C', body: '#3F4552', quiet: '#6B7281', accent: '#2446DB', soft: '#EEF1FD', line: '#E2E5EB' },
  dark: { bg: '#0E1015', ink: '#EEF0F4', body: '#B9BFCB', quiet: '#8B92A0', accent: '#9FB0FF', soft: '#1A1F33', line: '#272B36' },
};

function html(theme) {
  const t = THEMES[theme];
  const role = (r) => `
    <article class="role">
      <div class="roleHead">
        <h3>${esc(r.role)}</h3>
        <span class="period">${esc(dates(r.period))}</span>
      </div>
      <p class="company">${esc(r.company)}</p>
      <ul class="points">${r.bullets.map((b) => `<li>${linkify(esc(b), (t, u) => `<a href="${u}">${t}</a>`)}</li>`).join('')}</ul>
    </article>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Mahmood Ahmad</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=block" rel="stylesheet">
<style>
@page { size: A4; margin: 10mm 0 9mm; background: ${t.bg}; }
* { box-sizing: border-box; }
html, body { margin: 0; background: ${t.bg}; color: ${t.body}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font: 400 8.9pt/1.3 Inter, system-ui, sans-serif; }
.sheet { padding: 0 12mm; }
a { color: inherit; text-decoration: none; }
h1, h2, h3 { margin: 0; color: ${t.ink}; font-family: 'Schibsted Grotesk', Inter, sans-serif; }
header { display: grid; grid-template-columns: 1fr auto; gap: 6mm; align-items: end; padding-bottom: 4.5mm; border-bottom: 1.5pt solid ${t.accent}; }
h1 { font-size: 25pt; font-weight: 700; line-height: 1.02; letter-spacing: -0.02em; }
.title { margin: 2.2mm 0 0; font: 600 12pt/1.25 'Schibsted Grotesk', sans-serif; color: ${t.accent}; }
.where { margin: 0.8mm 0 0; color: ${t.body}; }
.links { margin: 0; padding: 0; list-style: none; text-align: right; font-size: 8.8pt; line-height: 1.62; }
.links a { color: ${t.ink}; }
.summary { margin: 4.2mm 0 0; font-size: 9.8pt; line-height: 1.55; color: ${t.ink}; }
section { margin-top: 2mm; }
h2 { break-after: avoid; display: flex; align-items: center; gap: 3mm; margin-bottom: 1.2mm; font-size: 11.5pt; font-weight: 650; letter-spacing: -0.005em; }
h2::after { content: ''; flex: 1; border-top: 0.75pt solid ${t.line}; }
.role { margin-top: 2mm; }
.roleHead { display: flex; justify-content: space-between; align-items: baseline; gap: 6mm; break-after: avoid; }
h3 { font-size: 10.6pt; font-weight: 650; }
.period { flex: none; font-size: 8.8pt; color: ${t.quiet}; font-variant-numeric: tabular-nums; }
.company { margin: 0.3mm 0 0; font-size: 9pt; font-weight: 500; color: ${t.accent}; break-after: avoid; }
.points { margin: 1.2mm 0 0; padding-left: 4mm; }
.points li { margin: 0.4mm 0; padding-left: 0.6mm; break-inside: avoid; }
.points li::marker { color: ${t.accent}; }
.points strong { font-weight: 600; color: ${t.ink}; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 9mm; margin-top: 1.4mm; }
.group { break-inside: avoid; }
/* Skills flow down two balanced columns, so a short group never sits beside a tall one's empty space. */
.cols { column-count: 2; column-gap: 9mm; margin-top: 1.4mm; }
.cols .group { margin-bottom: 1.4mm; }
.group b { display: block; font-weight: 600; color: ${t.ink}; }
.list { margin: 1.2mm 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.5mm 7mm; }
.list.wide { grid-template-columns: 1fr 1fr; }
.list li { display: grid; gap: 0.2mm; padding-top: 0.7mm; border-top: 0.5pt solid ${t.line}; break-inside: avoid; }
.rows { margin: 1.2mm 0 0; padding: 0; list-style: none; }
.rows li { display: flex; justify-content: space-between; gap: 6mm; padding: 0.2mm 0; break-inside: avoid; }
.rows li b { color: ${t.ink}; font-weight: 600; }
.rows .period { flex: none; }
.proj { margin-top: 1.4mm; break-inside: avoid; }
.proj .roleHead b { color: ${t.ink}; font-weight: 600; }
.proj p { margin: 0.3mm 0 0; }
.list li span:first-child { color: ${t.ink}; font-weight: 500; line-height: 1.35; }
.list li span:last-child { color: ${t.quiet}; font-size: 8.4pt; line-height: 1.35; }
.edu { display: flex; justify-content: space-between; align-items: baseline; margin-top: 1.4mm; }
.edu b { color: ${t.ink}; font-weight: 600; }
</style></head>
<body><div class="sheet">
<header>
  <div>
    <h1>${esc(person.name)}</h1>
    <p class="title">${esc(person.title)}</p>
  </div>
  <ul class="links">${links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.text)}</a></li>`).join('')}</ul>
</header>
<p class="summary">${esc(summary)}</p>

<section><h2>Experience</h2>${resumeRoles.map(role).join('')}</section>

<section><h2>Projects</h2>
  ${projects.map((p) => headed(p.name, p.href, p.note, p.when, p.points)).join('')}
</section>

<section><h2>Skills</h2>
  <div class="cols">${skillGroups.map((g) => `<div class="group"><b>${esc(g.group)}</b>${esc(g.items.join(', '))}</div>`).join('')}</div>
</section>

<section><h2>Certifications</h2>
  <ul class="rows">${resumeCerts.map((c) => row(c.title, c.when, c.issuer, c.href)).join('')}</ul>
</section>

<section><h2>Awards</h2>
  <ul class="rows">${awards.map((r) => row(r.title, r.when, r.detail, '', ': ')).join('')}</ul>
</section>

<section><h2>Talks and Events</h2>
  ${talks.map((e) => headed(e.title, e.href, e.role, e.when, [e.point])).join('')}
</section>

<section><h2>Education</h2>
  <div class="edu"><span><b>${esc(education.degree)}</b>, ${esc(education.school)}</span><span class="period">${esc(dates(education.period))}</span></div>
</section>
</div></body></html>`;
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Chrome or Edge not found; set CHROME_PATH.');
  return found;
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'resume-'));
const browser = findBrowser();
fs.mkdirSync(OUT, { recursive: true });
// The light resume is compiled from the LaTeX further down; only the dark one is printed here.
for (const theme of ['dark']) {
  const page = path.join(tmp, `${theme}.html`);
  fs.writeFileSync(page, html(theme));
  fs.mkdirSync(path.resolve(OUT, 'dark'), { recursive: true });
  const out = path.resolve(OUT, 'dark', 'Mahmood_Ahmad.pdf');
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--disable-extensions', '--no-first-run', '--no-pdf-header-footer',
    `--user-data-dir=${path.join(tmp, 'profile')}`, '--virtual-time-budget=10000',
    `--print-to-pdf=${out}`, pathToFileURL(page).href,
  ], { stdio: 'ignore' });
  if (!PRIVATE) fs.copyFileSync(out, path.resolve(OUT, 'Mahmood_Ahmad_Resume_Dark.pdf'));
  console.log(`✓ ${path.relative(root, out)}`);
}

// ── LaTeX, on Jake's Resume template (github.com/jakegut/resume, MIT), for Overleaf ──
// The full resume (two pages is fine). Facts match src/content. Tuned for applicant tracking systems (Nov 2026 research):
//   - single column, standard headings in the usual order: Summary, Experience, Projects, Skills,
//     Certifications, Awards, Talks and Events, Education;
//   - no tables for alignment (title and dates sit on one line with \hfill), no small caps, no icons;
//   - Unicode mapping on pdfLaTeX (glyphtounicode), so the text layer reads back as written;
//   - bullets lead with an action and an outcome backed by a real number;
//   - the summary uses the public title only; the official title is the role name in Experience.
// Check the text layer after a change:  pdftotext -layout public/resumes/Mahmood_Ahmad.pdf -
const tex = (s) => String(s)
  .replace(/\\/g, '\\textbackslash{}')
  .replace(/([&%$#_{}])/g, '\\$1')
  .replace(/~/g, '\\textasciitilde{}')
  .replace(/\^/g, '\\textasciicircum{}')
  .replace(/®/g, '\\textsuperscript{\\textregistered}')
  .replace(/[‘’]/g, "'")
  .replace(/“/g, '``')
  .replace(/”/g, "''")
  .replace(/ – /g, ' -- ')
  .replace(/–/g, '--');
const range = (period) => tex(dates(period));

// The full lists from src/content: every skill group, every tool group, every certification and award.
const skillTex = skillGroups
  .map((g) => `     \\textbf{${tex(g.group)}}{: ${tex(g.items.join(', '))}}`).join(' \\\\\n');
// Certifications, awards and talks: the name and date on the first line, the issuer, reason or role on the next
// (his call, 2 Dec 2026: a long description pushed the date onto its own line).
const rowTex = (title, when, sub, href, sep = ', ') => `      \\resumeItem{\\textbf{${href ? `\\href{${href}}{${tex(title)}}` : tex(title)}}${sub ? `${sep}${tex(sub)}` : ''} \\hfill ${tex(when)}}`;
const certTex = resumeCerts.map((c) => rowTex(c.title, c.when, c.issuer, c.href)).join('\n');
const awardTex = awards.map((r) => rowTex(r.title, r.when, r.detail, '', ': ')).join('\n');
const headedTex = (name, href, note, when, points) => `      \\resumeProjectHeading
          {\\textbf{${href ? `\\href{${href}}{${tex(name)}}` : tex(name)}}${note ? ` $|$ \\emph{${tex(note)}}` : ''}}{${tex(when)}}
          \\resumeItemListStart
${points.map((x) => `            \\resumeItem{${tex(x)}}`).join('\n')}
          \\resumeItemListEnd`;

const latex = String.raw`%-------------------------
% Resume in Latex
% Author : Jake Gutierrez
% Based off of: https://github.com/sb2nov/resume
% License : MIT
%------------------------
% Mahmood Ahmad's full resume on Jake's template, tuned for applicant tracking systems (single column,
% standard headings, no tables or small caps). Generated by resume/build.mjs from the portfolio's
% content: edit the content there and rebuild, rather than editing this file by hand.
% Open it in Overleaf (New Project, Upload Project) and compile with pdfLaTeX.

\documentclass[letterpaper,11pt]{article}

\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage[usenames,dvipsnames]{color}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\hypersetup{pdftitle={Mahmood Ahmad}, pdfauthor={Mahmood Ahmad}}
\usepackage{fancyhdr}
\usepackage[english]{babel}
% Unicode mapping so the text layer reads back as written. pdfLaTeX only (Overleaf); XeTeX, which
% Tectonic uses, maps Unicode itself.
\ifdefined\pdfgentounicode\input{glyphtounicode}\pdfgentounicode=1\fi
% On XeTeX (Tectonic): the same Latin Modern look, with ligatures off, so words such as
% official extract letter by letter and match a keyword search.
\ifdefined\XeTeXrevision\usepackage{fontspec}\setmainfont{lmroman10-regular.otf}[BoldFont=lmroman10-bold.otf, ItalicFont=lmroman10-italic.otf, BoldItalicFont=lmroman10-bolditalic.otf, Ligatures={NoCommon}]\fi

\pagestyle{fancy}
\fancyhf{}
\fancyfoot{}
\renewcommand{\headrulewidth}{0pt}
\renewcommand{\footrulewidth}{0pt}

% Adjust margins
\addtolength{\oddsidemargin}{-0.5in}
\addtolength{\evensidemargin}{-0.5in}
\addtolength{\textwidth}{1in}
\addtolength{\topmargin}{-.55in}
\addtolength{\textheight}{1.1in}

\urlstyle{same}
\raggedbottom
\raggedright

% Sections: plain bold headings (no small caps), with Jake's rule underneath.
\titleformat{\section}{\vspace{-5pt}\bfseries\raggedright\large}{}{0em}{}[\color{black}\titlerule \vspace{-6pt}]

%-------------------------
% Custom commands. Title and dates share one line with \hfill instead of a table, so parsers read
% title, dates, organisation, then the bullets, in that order.
\newcommand{\resumeItem}[1]{\item\small{#1 \vspace{-3.5pt}}}
\newcommand{\resumeSubheading}[4]{%
  \vspace{-2pt}\item \textbf{#1} \hfill #2 \\
  \textit{\small #3} \hfill \textit{\small #4} \vspace{-6pt}}
\newcommand{\resumeProjectHeading}[2]{\item \small #1 \hfill #2 \vspace{-6pt}}
\renewcommand\labelitemii{$\vcenter{\hbox{\tiny$\bullet$}}$}
\newcommand{\resumeSubHeadingListStart}{\begin{itemize}[leftmargin=0.15in, label={}]}
\newcommand{\resumeSubHeadingListEnd}{\end{itemize}}
\newcommand{\resumeItemListStart}{\begin{itemize}[topsep=3pt]}
\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-4pt}}

%-------------------------------------------
\begin{document}

%----------HEADING----------
\begin{center}
    {\Huge \textbf{${tex(person.name)}}} \\ \vspace{3pt}
    \small ${tex(headline)} \\ \vspace{2pt}
    \small ${links.map((l) => `\\href{${l.href}}{${tex(l.text)}}`).join(' $|$ ')}
\end{center}

%-----------SUMMARY-----------
\section{Summary}
\small{${tex(summary)}}

%-----------EXPERIENCE-----------
\section{Experience}
  \resumeSubHeadingListStart
${resumeRoles.map((r) => `
    \\resumeSubheading
      {${tex(r.role)}}{${range(r.period)}}
      {${tex(r.company)}}{}
      \\resumeItemListStart
${r.bullets.map((b) => `        \\resumeItem{${linkify(tex(b), (t, u) => `\\href{${u}}{${t}}`)}}`).join('\n')}
      \\resumeItemListEnd`).join('\n')}
  \resumeSubHeadingListEnd

%-----------PROJECTS-----------
\section{Projects}
    \resumeSubHeadingListStart
${projects.map((p) => headedTex(p.name, p.href, p.note, p.when, p.points)).join('\n')}
    \resumeSubHeadingListEnd

%-----------SKILLS-----------
\section{Skills}
 \begin{itemize}[leftmargin=0.15in, label={}]
    \small{\item{
${skillTex}
    }}
 \end{itemize}

%-----------CERTIFICATIONS-----------
\section{Certifications}
  \resumeSubHeadingListStart
    \item
    \resumeItemListStart
${certTex}
    \resumeItemListEnd
  \resumeSubHeadingListEnd

%-----------AWARDS-----------
\section{Awards}
  \resumeSubHeadingListStart
    \item
    \resumeItemListStart
${awardTex}
    \resumeItemListEnd
  \resumeSubHeadingListEnd

%-----------TALKS AND EVENTS-----------
\section{Talks and Events}
    \resumeSubHeadingListStart
${talks.map((e) => headedTex(e.title, e.href, e.role, e.when, [e.point])).join('\n')}
    \resumeSubHeadingListEnd

%-----------EDUCATION-----------
\section{Education}
  \resumeSubHeadingListStart
    \resumeSubheading
      {${tex(education.school)}}{${range(education.period)}}
      {${tex(education.degree)}}{}
  \resumeSubHeadingListEnd

\end{document}
`;
const texFile = PRIVATE ? path.join(OUT, 'Mahmood_Ahmad.tex') : 'resume/Mahmood_Ahmad.tex';
fs.writeFileSync(texFile, latex);
console.log(`✓ ${texFile}`);

// ── The main resume: that .tex compiled with Tectonic, so the site serves Jake's template ──
const texOut = path.join(tmp, 'tex');
fs.mkdirSync(texOut, { recursive: true });
execFileSync('tectonic', ['-X', 'compile', '--outdir', texOut, texFile], { stdio: 'inherit' });
fs.copyFileSync(path.join(texOut, 'Mahmood_Ahmad.pdf'), path.join(OUT, 'Mahmood_Ahmad.pdf'));
if (!PRIVATE) for (const old of ['Mahmood_Ahmad_Resume_Light.pdf', 'Mahmood_Ahmad_Resume.pdf']) fs.copyFileSync(path.join(texOut, 'Mahmood_Ahmad.pdf'), path.join(OUT, old));
console.log(`✓ ${OUT}/Mahmood_Ahmad.pdf (Jake's template)`);
fs.rmSync(tmp, { recursive: true, force: true });
