// Batch 7b: the calmer competency panel. A UI collapse only: every exercise, criterion and outcome stays complete and reachable.
// Real data, real renders of the real components (scripts/lib/panel-entry.jsx). Run: npm test. In memory only.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { excerptOf, EXCERPT_WORDS } = await import('../src/roadmap/panelText.js');
const { sanitize } = await import('../src/roadmap/store.js');
const { displayPosition } = await import('../src/roadmap/model.js');

const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(text(`../src/content/roadmap/${f}`));
const raw = rd('curriculum.json');
const practice = rd('practice.json');
const merged = mergeLadder(raw, rd('ladder.json'), rd('overrides.json'), practice);
const cur = learnerCurriculum(merged.curriculum, practice);
const evidence = rd('evidence.json');
const idx = L.indexCurriculum(cur, evidence.layers);
const clean = () => sanitize(null, cur);
const sha = (s) => createHash('sha256').update(s).digest('hex');
const ctxFor = (progress) => ({ idx, ladder: merged.ladder, progress, openItem() {}, go() {} });
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const comps = idx.competencies; // 86 spec competencies and the 3 ladder ones

let B;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pnl-')), 'pnl.cjs');
  await esbuild.build({
    entryPoints: [fileURLToPath(new URL('./lib/panel-entry.jsx', import.meta.url))], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' })); } }],
  });
  B = createRequire(import.meta.url)(out);
});
const render = (id, tab, expanded) => B.renderCompetency(ctxFor(clean()), id, { initialTab: tab, expanded });

// ---------------------------------------------------------------- the excerpt (pure)
test('PN-EXCERPT the excerpt is a deterministic prefix of the source, ends at a sentence or a word, and never exceeds the word limit', () => {
  assert.equal(EXCERPT_WORDS, 60);
  let cuts = 0;
  for (const c of comps) {
    const a = excerptOf(c.exercise); const b = excerptOf(c.exercise);
    assert.deepEqual(a, b, `${c.id}: deterministic`);
    assert.ok(c.exercise.startsWith(a.text), `${c.id}: a prefix of the original`);
    if (!a.cut) { assert.equal(a.text, c.exercise, `${c.id}: not cut, so complete`); assert.ok(words(c.exercise) <= EXCERPT_WORDS); continue; }
    cuts += 1;
    assert.ok(words(a.text) <= EXCERPT_WORDS && a.text.length < c.exercise.length, c.id);
    assert.match(c.exercise.slice(a.text.length), /^(\s|$)/, `${c.id}: cut between words, never inside one`);
    if (!a.ellipsis) assert.match(a.text, /[.!?]$/, `${c.id}: ends on a whole sentence`);
  }
  assert.ok(cuts > 40, 'most exercises are longer than the excerpt, so the expander matters');
  const one = 'word '.repeat(80).trim() + '.';
  const e = excerptOf(one);
  assert.deepEqual([e.cut, e.ellipsis, words(e.text)], [true, true, 60], 'a single long sentence is cut at a space and flagged');
  assert.deepEqual(excerptOf('Short one. Another.'), { text: 'Short one. Another.', cut: false });
});

// ---------------------------------------------------------------- the exercise, collapsed and expanded, for all competencies
const detailsOf = (html, summary) => { const m = html.match(new RegExp(`<details class="expander"( open="")?><summary>${summary}</summary>(.*?)</details>`, 's')); return m ? { open: Boolean(m[1]), inner: decode(m[2]) } : null; };

test('PN-EXERCISE for every competency, collapsed and expanded, the complete exercise is in the panel, behind the expander when collapsed', () => {
  assert.equal(comps.length, 89);
  for (const c of comps) {
    const ex = excerptOf(c.exercise);
    const closed = render(c.id, 'prove', false); const open = render(c.id, 'prove', true);
    if (!ex.cut) {
      assert.ok(decode(closed).includes(`<p>${c.exercise}</p>`), `${c.id}: complete, no expander needed`);
      assert.ok(!closed.includes('Show the full exercise'), c.id);
      continue;
    }
    const d = detailsOf(closed, 'Show the full exercise');
    assert.ok(d && !d.open, `${c.id}: a closed expander`);
    assert.equal(d.inner, `<p>${c.exercise}</p>`, `${c.id}: the complete original text is behind it`);
    assert.ok(decode(closed).includes(`<p>${ex.text}${ex.ellipsis ? '…' : ''}</p>`), `${c.id}: the excerpt shows while collapsed`);
    assert.ok(!decode(closed.replace(/<details.*?<\/details>/gs, '')).includes(c.exercise), `${c.id}: the full text is not outside the expander when collapsed`);
    const e = detailsOf(open, 'Show less');
    assert.ok(e && e.open, `${c.id}: the expanded panel has the expander open`);
    assert.equal(e.inner, `<p>${c.exercise}</p>`, `${c.id}: the complete text, expanded`);
  }
});

// ---------------------------------------------------------------- criteria and outcomes
test('PN-CRITERIA every criterion is complete in the panel, collapsed (inside the closed expander) and expanded; the count shown equals the data', () => {
  const key = (c) => c.criteria.length;
  for (const c of comps) {
    const closed = render(c.id, 'prove', false); const open = render(c.id, 'prove', true);
    const d = closed.match(/<details class="expander"><summary>(\d+) criteria: tick each one when you meet it<\/summary>(.*?)<\/details>/s);
    assert.ok(d, `${c.id}: a closed criteria expander`);
    assert.equal(Number(d[1]), key(c), `${c.id}: the count equals the data`);
    const dec = decode(d[2]);
    for (const t of c.criteria) assert.ok(dec.includes(`<span class="checkText">${t}</span>`), `${c.id}: criterion "${t.slice(0, 30)}" complete behind the expander`);
    assert.equal([...d[2].matchAll(/<li>/g)].length, key(c), `${c.id}: one list item per criterion`);
    assert.ok(/<details class="expander" open="">/.test(open), `${c.id}: open when expanded`);
    for (const t of c.criteria) assert.ok(decode(open).includes(`<span class="checkText">${t}</span>`), `${c.id}: criterion complete, expanded`);
    assert.ok(!decode(closed.replace(/<details.*?<\/details>/gs, '')).includes(c.criteria[0]) || c.criteria[0].length < 12, `${c.id}: criteria live only in the expander`);
  }
});

test('PN-CRITERIA-TICKS ticking is unchanged: the ticks are keyed by textKey, and Mark as Demonstrated opens only when the exercise, every criterion and evidence are done', () => {
  const free = comps.find((c) => c.criteria.length >= 3 && !L.isLocked(idx, clean(), c.id));
  const p = clean();
  p.comps[free.id] = { status: 'not-started', criteria: { [L.textKey(free.criteria[0])]: true, [L.textKey(free.criteria[2])]: true }, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false };
  const html = B.renderCompetency(ctxFor(p), free.id, { initialTab: 'prove', expanded: true });
  const inputs = [...html.matchAll(/<li><label[^>]*>(<input type="checkbox"[^>]*>)/g)].map((m) => [m[0], m[1].includes('checked=""')]);
  assert.equal(inputs.length, free.criteria.length);
  assert.deepEqual(inputs.map((m) => m[1]), free.criteria.map((_, i) => i === 0 || i === 2), 'the same criteria are ticked');
  const ready = clean();
  ready.comps[free.id] = { status: 'exercise-done', criteria: Object.fromEntries(free.criteria.map((t) => [L.textKey(t), true])), evidence: 'work', notes: '', validatedBy: '', exercise: true, learned: true };
  const done = B.renderCompetency(ctxFor(ready), free.id, { initialTab: 'prove' });
  assert.doesNotMatch(done, /<button[^>]*disabled=""[^>]*>Mark as Demonstrated<\/button>/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Mark as Demonstrated<\/button>/, 'and not before');
});

test('PN-OUTCOMES every outcome is shown, complete, on the Overview tab, collapsed or expanded', () => {
  for (const c of comps) for (const exp of [false, true]) {
    const html = decode(render(c.id, 'overview', exp));
    for (const o of c.outcomes) assert.ok(html.includes(`<li>${o}</li>`), `${c.id}: "${o.slice(0, 30)}"`);
  }
});

test('PN-WHY the panel keeps its one "Why?" control for the phase (6a)', () => {
  for (const c of comps.filter((x) => x.layer !== undefined).slice(0, 12)) assert.equal([...render(c.id, 'overview', false).matchAll(/Why this phase/g)].length >= 1, true, c.id);
});

// ---------------------------------------------------------------- resource rows and visuals
const visualSet = (compo) => compo.learn.filter((l) => l.visual);
test('PN-ROWS every resource row shows its title, its position, its type and its purpose', () => {
  const TAG = { START: 'Start here', PRACTISE: 'Practise', DEEPEN: 'Deepen', REFERENCE: 'Reference' };
  const TYPE = { video: 'Video', 'lecture-series': 'Video', article: 'Article', paper: 'Paper', doc: 'Docs', course: 'Course', specialization: 'Course', interactive: 'Interactive', explorable: 'Explorable', simulation: 'Simulation', game: 'Game', 'pattern-library': 'Patterns', book: 'Book', standard: 'Standard', law: 'Law', tool: 'Tool' };
  for (const c of comps) {
    const html = decode(render(c.id, 'learn', false));
    const rows = html.split('<li class="row').slice(1);
    assert.equal(rows.length, c.learn.length, `${c.id}: one row per placement`);
    for (const l of c.learn) {
      const r = idx.resById.get(l.res);
      const hit = rows.some((row) => row.includes(`>${r.title}</a>`) && row.includes(`>${TYPE[r.type] || 'Link'}</span>`) && row.includes(TAG[displayPosition(l)]) && (l.purpose ? row.includes(`<p class="purpose">${l.purpose}</p>`) : true));
      assert.ok(hit, `${c.id}: ${l.res} shows title, type, position and purpose`);
    }
  }
});

test('PN-ONCE a row says its section once: a note that repeats the section title is dropped, as in Resource detail (describePlacement)', () => {
  const count = (hay, needle) => hay.split(needle).length - 1;
  let deduped = 0;
  for (const c of comps) {
    const rows = decode(render(c.id, 'learn', true)).split('<li class="row').slice(1).map((row) => row.replace(/<[^>]+>/g, ' '));
    for (const l of c.learn) {
      const r = idx.resById.get(l.res); const t = l.section && r.sections?.find((x) => x.key === l.section)?.title;
      if (!t || !l.use) continue;
      const mine = rows.filter((row) => row.includes(r.title) && (row.includes(t) || row.includes(l.use)));
      assert.ok(mine.length >= 1, `${c.id}: ${l.res} has its row`);
      const d = T.describePlacement(idx, l.res, { comp: c.id, section: l.section });
      if (!d.note || !d.section) deduped += 1;
      for (const row of mine) {
        if (d.section) assert.equal(count(row, t), 1, `${c.id}: ${l.res} says "${t}" once`);
        if (d.note && !d.section) assert.equal(count(row, l.use), 1, `${c.id}: ${l.res} says its note once`);
      }
    }
  }
  assert.ok(deduped > 0, 'the rule had repeats to drop in the real data');
});

test('PN-BADGES the Visual badge appears on exactly the visual placements, never on others, and nothing was added', () => {
  let total = 0;
  for (const c of comps) {
    const html = render(c.id, 'learn', false);
    const rows = html.split('<li class="row').slice(1);
    const badges = rows.filter((row) => row.includes('data-visual-placement')).length;
    assert.equal(badges, visualSet(c).length, `${c.id}: badges equal the visual placements`);
    total += badges;
    for (const l of c.learn) {
      const r = idx.resById.get(l.res); const rowsOf = rows.filter((row) => decode(row).includes(`>${r.title}</a>`) && (!l.purpose || decode(row).includes(`<p class="purpose">${l.purpose}</p>`)));
      assert.ok(rowsOf.some((row) => row.includes('data-visual-placement') === Boolean(l.visual)), `${c.id}: ${l.res} badge follows its own placement`);
    }
  }
  assert.equal(total, 129, 'the 129 visual placements of dev, none added');
  assert.equal(raw.competencies.reduce((n, c) => n + c.learn.filter((l) => l.visual).length, 0), 129);
});

test('PN-NOT-APPLICABLE all 10 recorded "visual not applicable" decisions remain, and those competencies have no visual placement and no badge', () => {
  const dec = evidence.decisions.filter((d) => d.kind === 'visual-not-applicable');
  assert.deepEqual(dec.map((d) => d.id), ['DEC-007', 'DEC-008', 'DEC-009', 'DEC-010', 'DEC-011', 'DEC-012', 'DEC-013', 'DEC-014', 'DEC-015', 'DEC-016']);
  for (const d of dec) {
    const c = comps.find((x) => x.id === d.subject);
    assert.equal(visualSet(c).length, 0, `${d.subject}: no visual placement`);
    assert.equal(c.visualDecision, d.id, `${d.subject}: still points at ${d.id}`);
    assert.ok(!render(c.id, 'learn', false).includes('data-visual-placement'), d.subject);
  }
  assert.equal(comps.filter((c) => !visualSet(c).length && c.leadership !== true).length, 10, 'and no other spec competency lacks a visual');
});

test('PN-FILTER the Visual filter returns each resource with at least one visual placement once, in the first-encounter order, and filters nothing else', () => {
  const rows = T.resourceRows(idx);
  const ctx = { focus: [], phase: 1, progress: clean(), visual: T.visualResources(idx) };
  const base = T.filterResourceRows(rows, { scope: 'all' }, ctx);
  assert.deepEqual(base.map((r) => r.res), rows.map((r) => r.res), 'without the filter the rows are untouched');
  const hit = T.filterResourceRows(rows, { scope: 'all', visual: 'yes' }, ctx);
  const expected = new Set(raw.competencies.flatMap((c) => c.learn.filter((l) => l.visual).map((l) => l.res)));
  const ids = hit.map((r) => r.res);
  assert.equal(new Set(ids).size, ids.length, 'no duplicates');
  assert.equal(ids.length, expected.size, 'one row per resource with a visual placement');
  assert.deepEqual(new Set(ids), expected);
  assert.deepEqual(ids, rows.map((r) => r.res).filter((id) => expected.has(id)), 'first-encounter order unchanged');
  const flagOnly = raw.resources.filter((r) => r.visual && !expected.has(r.id));
  assert.ok(flagOnly.length > 0 && flagOnly.every((r) => !ids.includes(r.id)), 'a resource-level flag without a visual placement does not count');
  // The option label says "(free)": that is a claim, so it is checked here, not left to the data hash.
  assert.deepEqual(ids.filter((id) => idx.resById.get(id).cost !== 'free'), [], 'every resource the Visual filter returns is free, as its label says');
  assert.match(text('../src/roadmap/ResourcesView.jsx'), /Has a visual placement \(free\)/);
  const src = text('../src/roadmap/ResourcesView.jsx');
  assert.match(src, /label="Visual"/); assert.match(src, /visual: visualResources\(idx\)/);
});

test('PN-DATA the curriculum data is exactly dev: no text, flag, order or topic changed', () => {
  const h = (v) => sha(JSON.stringify(v)).slice(0, 16);
  const f = JSON.parse(text('../docs/roadmap-plan/batch-7/frozen.json')).fieldHashes;
  assert.equal(h(raw.competencies.map((k) => [k.id, k.learn.map((l) => [l.res, l.position, l.order, l.section || '', l.scope, l.use, l.visual, l.tier, l.note || ''])])), f.placements);
  assert.equal(h(raw.competencies.map((k) => [k.id, k.summary, k.why, k.outcomes, k.exercise, k.criteria, k.evidence, k.industry, k.topics, k.tree])), f.proofModel);
  assert.equal(h(raw.competencies.map((k) => [k.id, k.prereqs, k.recommended, k.related, k.phase, k.layer, k.rank, k.projects])), f.structure);
  assert.equal(h(raw.resources), f.resources);
});

// ---------------------------------------------------------------- the phone sheet (CSS)
const css = (f) => text(`../src/roadmap/${f}`).replace(/\r\n/g, '\n');
const phoneBlock = (src) => [...src.matchAll(/@media \(max-width: 640px\) \{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => m[1]).join('\n');
const esc2 = (s) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
const rule = (block, sel) => { const ms = [...block.matchAll(new RegExp('(?:^|\\n|\\s)' + esc2(sel) + '\\s*\\{([^}]*)\\}', 'g'))]; return ms.length ? ms.map((m) => m[1]).join(' ') : null; };
test('PN-PHONE-CSS the phone sheet: full screen, fixed title and tabs, 16 px text, 44 px targets, wrapping tabs, reduced motion', () => {
  const views = phoneBlock(css('Views.module.css')); const ctl = phoneBlock(css('Controls.module.css')); const pan = phoneBlock(css('Panel.module.css'));
  for (const sel of ['.tab', '.expander summary']) assert.match(rule(views, sel) || '', /min-height: 44px/, sel);
  assert.match(rule(views, '.close') || '', /width: 44px; height: 44px/);
  assert.match(rule(ctl, '.check') || '', /min-height: 44px; min-width: 44px/);
  assert.match(rule(pan, '.rowLink') || '', /min-height: 44px/);
  assert.match(rule(views, '.sheet .btnPrimary, .sheet .btnSecondary, .sheet .btnGhost, .sheet .btnSoft, .sheet .btnSoftOn') || '', /min-height: 44px/);
  for (const sel of ['.sheet .chips > button, .sheet .treeItem', '.sheet .why > summary']) assert.match(rule(views, sel) || '', /min-height: 44px/, sel);
  assert.match(rule(pan, '.rowMore') || '', /min-height: 44px/);
  assert.match(rule(views, '.sheet') || '', /inset: 0; width: 100%/);
  assert.match(rule(views, '.tabBar') || '', /position: sticky; top: 0/);
  assert.match(rule(views, '.tabBarTitle') || '', /display: block/);
  assert.match(rule(views, '.panel > p, .panel li, .panel dd, .checklist li, .expander p') || '', /font-size: 16px/);
  assert.match(rule(ctl, '.checkText') || '', /font-size: 16px/);
  assert.match(rule(views, '.detailHead') || '', /position: static/);
  const all = css('Views.module.css');
  assert.match(all, /\.tabs \{ display: flex; flex-wrap: wrap/, 'the tabs wrap; nothing scrolls sideways');
  assert.doesNotMatch(rule(all, '.tabBar') || '', /overflow-x/);
  assert.match(all, /@media \(prefers-reduced-motion: reduce\) \{ \.sheet, \.scrim \{ animation: none; \} \}/);
  assert.match(phoneBlock(css('ProjectDetail.module.css')), /\.tabs \{ overflow-x: visible; flex-wrap: wrap; \}/);
  const ov = css('Overview.module.css');
  assert.doesNotMatch(rule(ov, '.matrixFilter') || '', /overflow-x/, 'the layer-matrix filter no longer scrolls sideways');
  assert.match(rule(ov, ".matrixFilter [role='radiogroup']") || '', /flex-wrap: wrap/);
  assert.match(rule(ov, ".matrixFilter [role='radiogroup'] button") || '', /min-height: 44px/);
});

test('PN-DRAWER the sheet keeps its focus handling: Escape closes, focus returns, the tab trap stays (the Drawer is untouched)', () => {
  const d = text('../src/roadmap/Drawer.jsx');
  assert.match(d, /e\.key === 'Escape'/); assert.match(d, /returnTo\.current\.focus/); assert.match(d, /aria-modal=\{docked \? undefined : 'true'\}/);
  assert.match(text('../src/roadmap/CompetencyDetail.jsx'), /role="tablist" aria-label="Competency sections"/);
});

// ---------------------------------------------------------------- dashes in the new copy only
const NEW_COPY = {
  'Excerpt.jsx': ['Show less', 'Show the full'],
  'CompetencyDetail.jsx': ['criteria: tick each one when you meet it', '◈ Visual'],
  'ResourcesView.jsx': ['Has a visual placement (free)'],
  'panelText.js': ['Batch 7b'],
  'tabModel.js': ['Batch 7b: visual placements'],
  'Views.module.css': ['Batch 7b: a long text'],
  'Panel.module.css': ['Batch 7b: the purpose line'],
};
test('PN-NO-DASH the new copy has no em or en dash (new text only)', () => {
  for (const [file, marks] of Object.entries(NEW_COPY)) {
    const src = text(`../src/roadmap/${file}`).split(/\r?\n/);
    for (const m of marks) {
      const lines = src.filter((l) => l.includes(m));
      assert.ok(lines.length > 0, `${file}: "${m}"`);
      for (const l of lines) assert.doesNotMatch(l, /[—–]/, `${file}: ${m}`);
    }
  }
  for (const f of ['../src/roadmap/panelText.js', '../src/roadmap/Excerpt.jsx']) assert.doesNotMatch(text(f), /[—–]/, f);
  const doc = new URL('../docs/roadmap-plan/batch-7/pr-7b.md', import.meta.url);
  if (fs.existsSync(doc)) assert.doesNotMatch(fs.readFileSync(doc, 'utf8'), /[—–]/, 'pr-7b.md');
});
