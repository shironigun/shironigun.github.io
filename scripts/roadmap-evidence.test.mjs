// Batch 6a: the evidence surfaces. Every test calls the PRODUCTION model (src/roadmap/evidenceModel.js) or renders the real
// components; expected counts are read straight from the JSON files, never from the model. Run: npm test. In memory only.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const E = await import('../src/roadmap/evidenceModel.js');

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(read(`../src/content/roadmap/${f}`));
const practice = rd('practice.json');
const cur = learnerCurriculum(mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice).curriculum, practice);
const evidence = rd('evidence.json');
const records = rd('prerequisites.json').records;
const ev = { evidence, records };
const idx = L.indexCurriculum(cur, evidence.layers);
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffled = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const { LABELS } = E;

// ---------------------------------------------------------------- coverage on real data (expected numbers come from the files)
test('EV-COVER every required link of every competency shows its recorded type and what breaks; counts equal the file', () => {
  const rows = idx.competencies.flatMap((c) => E.competencyWhy(ev, idx, c).required);
  const hard = records.filter((r) => r.population === 'spec' && r.target === 'hard');
  assert.equal(rows.length, idx.competencies.reduce((n, c) => n + c.prereqs.length, 0));
  // The 175 recorded hard links are all documented. The extra rows belong to the ladder competencies (no layer, no spec records):
  // they have no recorded reason and say so.
  const documented = rows.filter((r) => r.state === 'documented');
  assert.equal(documented.length, hard.length);
  const ladderIds = new Set(idx.competencies.filter((c) => c.layer === undefined).map((c) => c.id));
  assert.ok(rows.filter((r) => r.state === 'none').every((r) => ladderIds.has(r.to) && r.empty === LABELS.noReason));
  for (const r of documented) {
    const rec = records.find((x) => x.id === `${r.id}>${r.to}`);
    assert.equal(r.state, 'documented', `${r.id} > ${r.to}`);
    assert.equal(r.whatBreaks, rec.whatBreaks);
    assert.equal(r.type, rec.type);
    assert.ok(['Knowledge', 'Capability', 'Artifact'].includes(r.typeLabel));
  }
});

test('EV-COVER recommended links show the recorded benefit, or "No benefit recorded." for the unresolved ones', () => {
  const rows = idx.competencies.flatMap((c) => E.competencyWhy(ev, idx, c).recommended);
  const rec = records.filter((r) => r.population === 'spec' && r.target === 'recommended');
  assert.equal(rows.length, idx.competencies.reduce((n, c) => n + c.recommended.length, 0));
  assert.equal(rows.filter((r) => r.state === 'documented').length, rec.filter((r) => r.benefit).length);
  const none = rows.filter((r) => r.state === 'none');
  assert.ok(none.every((r) => r.empty === LABELS.noBenefit));
  // the 35 unresolved spec links, plus the ladder competencies' links that have no spec record
  assert.equal(none.filter((r) => records.find((x) => x.id === `${r.id}>${r.to}`)?.population === 'spec').length, rec.filter((r) => !r.benefit).length);
  for (const r of rows.filter((x) => x.state === 'documented')) assert.equal(r.benefit, records.find((x) => x.id === `${r.id}>${r.to}`).benefit);
});

test('EV-COVER every project prerequisite shows "No recorded reason." (the file has no project records), distinct from a documented one', () => {
  const rows = idx.projects.flatMap((p) => E.projectWhy(ev, idx, p).required);
  assert.equal(rows.length, rd('curriculum.json').projects.reduce((n, p) => n + p.prereqs.length, 0) + (idx.projects.length > 5 ? idx.projects.filter((p) => p.kind === 'mini').reduce((n, p) => n + p.prereqs.length, 0) : 0));
  assert.ok(rows.every((r) => r.state === 'none' && r.empty === LABELS.noReason));
  assert.equal(records.filter((r) => /^(P|M)\d/.test(r.to)).length, 0);
});

test('EV-COVER phases, layers, resources and sources render their recorded fields', () => {
  for (const p of evidence.phases) {
    const w = E.phaseWhy(ev, p.id);
    assert.equal(w.whyHere, p.whyHere); assert.equal(w.objective, p.objective); assert.equal(w.confidence, p.decisionConfidence);
    assert.equal(w.wouldChangeIf, p.wouldChangeIf);
    assert.deepEqual(w.sources.map((s) => s.id).sort(), [...p.evidence].sort());
  }
  assert.equal(evidence.phases.length, 6);
  assert.equal(E.phaseWhy(ev, 6).decisionLabel, LABELS.judgement);
  assert.equal(E.phaseWhy(ev, 1).decisionLabel, LABELS.mixed);
  for (const l of evidence.layers) { const w = E.layerWhy(ev, l.id); assert.equal(w.why, l.why); assert.deepEqual(w.doesNotClaim, l.doesNotClaim); }
  for (const r of cur.resources) { const w = E.resourceWhy(r); assert.equal(w.why, r.why); assert.equal(w.source, r.source); assert.equal(w.verifiedLabel, r.verified || LABELS.notVerified); }
  assert.equal(E.resourceWhy({ id: 'x' }).verifiedLabel, LABELS.notVerified);
  assert.equal(E.sourceList(ev).length, evidence.sources.length);
});

// ---------------------------------------------------------------- honesty
const LABEL_SET = new Set([...Object.values(LABELS), ...Object.values(E.TYPE_LABEL)]);
const leaves = (x, out = []) => { if (typeof x === 'string') out.push(x); else if (Array.isArray(x)) x.forEach((y) => leaves(y, out)); else if (x && typeof x === 'object') Object.values(x).forEach((y) => leaves(y, out)); return out; };
const BARE = { sources: [{ id: 'SRC-01' }], layers: [{ id: 1 }], phases: [{ id: 1 }], decisions: [] };
const BARE_RECORDS = [{ id: 'A>B', from: 'A', to: 'B', population: 'spec', target: 'hard' }, { id: 'A>C', from: 'A', to: 'C', population: 'spec', target: 'recommended' }];
test('EV-NOINVENT with every optional field removed, only fixed labels come back; no explanation is generated', () => {
  const bare = { evidence: BARE, records: BARE_RECORDS };
  const strings = [
    ...leaves(E.prereqWhy(bare, 'A', 'B', 'required')), ...leaves(E.prereqWhy(bare, 'A', 'C', 'recommended')), ...leaves(E.prereqWhy(bare, 'Z', 'B', 'required')),
    ...leaves(E.phaseWhy(bare, 1)), ...leaves(E.layerWhy(bare, 1)), ...leaves(E.resourceWhy({ id: 'r' })), ...leaves(E.sourceList(bare)),
  ];
  const allowed = new Set([...LABEL_SET, 'A', 'B', 'C', 'Z', 'SRC-01', 'required', 'recommended', 'none', 'r']);
  assert.deepEqual(strings.filter((s) => !allowed.has(s)), []);
  const row = E.prereqWhy(bare, 'A', 'B', 'required');
  assert.deepEqual([row.state, row.empty], ['none', LABELS.noReason]);
  assert.equal(E.prereqWhy(bare, 'A', 'C', 'recommended').empty, LABELS.noBenefit);
  assert.equal(E.phaseWhy(bare, 1).decisionLabel, LABELS.notRecorded);
});

test('EV-HONEST source verification is shown as recorded: blocked is never verified, not re-verified is never current, no date is inferred', () => {
  const MAP = { internal: LABELS.internal, 'doi-verified': 'DOI verified', 'verified-live': 'Verified live', 'verified-earlier': 'Verified earlier', 'not-reverified': 'Not re-verified', blocked: 'Blocked' };
  const list = E.sourceList(ev);
  for (const s of list) {
    const raw = evidence.sources.find((x) => x.id === s.id);
    assert.equal(s.verificationLabel, MAP[raw.verification], s.id);
    assert.equal(s.checked, raw.checkedOn || LABELS.noDate, `${s.id}: no date is inferred`);
    if (['blocked', 'not-reverified', 'internal'].includes(raw.verification)) assert.doesNotMatch(s.verificationLabel, /^(Verified|DOI verified)/, s.id);
  }
  assert.equal(list.find((s) => s.id === 'SRC-10').verificationLabel, 'Blocked');
  assert.match(LABELS.sourceNote, /does not prove every claim/);
});

test('EV-HONEST the limits are counted from the data: they follow a changed file and drop a limit that no longer applies', () => {
  const raw = (recs) => recs.filter((r) => r.population === 'spec' && r.target === 'recommended' && !r.benefit).length;
  const lim = (e) => Object.fromEntries(E.limits(e, idx).map((x) => [x.key, x]));
  const real = lim(ev);
  assert.equal(real.benefit.n, raw(records));
  assert.equal(real.benefit.text, `${raw(records)} of ${records.filter((r) => r.population === 'spec' && r.target === 'recommended').length} recommended links have no recorded benefit.`);
  assert.equal(real.projects.n, idx.projects.reduce((n, p) => n + p.prereqs.length, 0));
  assert.equal(real.ranks.text, 'Individual competency ranks have no recorded explanation in the data. The overall layer and phase ordering is documented separately.');
  assert.equal(real.notReverified.n, evidence.sources.filter((s) => s.verification === 'not-reverified').length);
  assert.equal(real.blocked.n, evidence.sources.filter((s) => s.verification === 'blocked').length);
  assert.equal(real.tests.n, cur.resources.length);
  assert.equal(real.ratings.n, idx.competencies.reduce((n, c) => n + c.learn.length, 0));
  // five unresolved links given a benefit: the number moves; all given one: the limit disappears
  const fewer = records.map((r, i) => r);
  let k = 0; const edited = fewer.map((r) => (r.population === 'spec' && r.target === 'recommended' && !r.benefit && k++ < 5 ? { ...r, benefit: 'x' } : r));
  assert.equal(lim({ evidence, records: edited }).benefit.n, raw(records) - 5);
  const all = records.map((r) => (r.target === 'recommended' && !r.benefit ? { ...r, benefit: 'x' } : r));
  assert.equal(lim({ evidence, records: all }).benefit, undefined);
});

// ---------------------------------------------------------------- order
test('EV-ORDER rows follow the shared sequence models and sources, layers and phases come in id order, on shuffled copies', () => {
  const r = rng(17);
  for (let k = 0; k < 12; k++) {
    const sh = { evidence: { ...evidence, sources: shuffled(evidence.sources, r), layers: shuffled(evidence.layers, r), phases: shuffled(evidence.phases, r) }, records: shuffled(records, r) };
    assert.deepEqual(E.sourceList(sh).map((s) => s.id), E.sourceList(ev).map((s) => s.id));
    assert.deepEqual(E.methodPage(sh, idx).layers.map((l) => l.id), [1, 2, 3, 4]);
    assert.deepEqual(E.methodPage(sh, idx).phases.map((p) => p.id), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(E.methodPage(sh, idx).limits, E.methodPage(ev, idx).limits);
  }
  assert.deepEqual(E.sourceList(ev).map((s) => s.id), evidence.sources.map((s) => s.id).slice().sort());
  const c = idx.competencies.find((x) => x.prereqs.length >= 3);
  assert.deepEqual(E.competencyWhy(ev, idx, c).required.map((x) => x.id), L.missingPrereqs(idx, { comps: {}, projects: {}, challenges: {}, prefs: {} }, c.id));
  const p = idx.majors.find((x) => x.id === 'P5');
  assert.equal(E.projectWhy(ev, idx, p).required.map((x) => x.id).join(), L.missingPrereqs(idx, { comps: {}, projects: {}, challenges: {}, prefs: {} }, 'P5').join());
});

// ---------------------------------------------------------------- the real components
let bundle;
const filePath = (rel) => decodeURIComponent(new URL(rel, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'evid-')), 'evid.cjs');
  await esbuild.build({
    entryPoints: [filePath('./lib/evidence-entry.jsx')], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' })); } }],
  });
  bundle = createRequire(import.meta.url)(out);
});
const li = (html, id) => [...html.matchAll(/<li[^>]*data-why="([^"]+)"[^>]*>(.*?)<\/li>/g)].filter((m) => m[1] === id).map((m) => m[2]);
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

test('EV-WIRING each "Why?" row shows the record of the item it is listed under (real render)', () => {
  const c = idx.competencies.find((x) => x.prereqs.length >= 3 && x.recommended.length >= 2);
  const why = E.competencyWhy(ev, idx, c);
  const html = bundle.renderToStaticMarkup(bundle.PrereqWhy({ rows: why.required, title: 'Why required?', kind: 'required', titleOf: (x) => idx.byId.get(x)?.title || x }));
  assert.equal([...html.matchAll(/data-why="/g)].length, c.prereqs.length);
  for (const row of why.required) {
    const rec = records.find((r) => r.id === `${row.id}>${c.id}`);
    const body = decode(li(html, row.id).join(''));
    assert.ok(body.includes(rec.whatBreaks), `${row.id} shows its own record`);
    for (const other of why.required.filter((o) => o.id !== row.id)) assert.ok(!body.includes(records.find((r) => r.id === `${other.id}>${c.id}`).whatBreaks), `${row.id} does not show ${other.id}'s record`);
  }
  const rec = bundle.renderToStaticMarkup(bundle.PrereqWhy({ rows: why.recommended, title: 'Why recommended?', kind: 'recommended', titleOf: (x) => x }));
  for (const row of why.recommended) assert.ok(decode(li(rec, row.id).join('')).includes(records.find((r) => r.id === `${row.id}>${c.id}`).benefit || LABELS.noBenefit));
  const proj = bundle.renderToStaticMarkup(bundle.PrereqWhy({ rows: E.projectWhy(ev, idx, idx.projById.get('P5')).required, title: 'Why required?', kind: 'required', titleOf: (x) => x }));
  assert.equal([...proj.matchAll(/No recorded reason\./g)].length, idx.projById.get('P5').prereqs.length);
  assert.match(proj, /whyNone/, 'distinct from a documented row');
});

test('EV-WIRING each view hands the model its data: panels, the method route and the page', () => {
  const comp = read('../src/roadmap/CompetencyDetail.jsx');
  assert.match(comp, /<PrereqWhy rows=\{competencyWhy\(evidenceData, idx, c\)\.required\} title="Why required\?" kind="required"/);
  assert.match(comp, /<PrereqWhy rows=\{competencyWhy\(evidenceData, idx, c\)\.recommended\} title="Why recommended\?" kind="recommended"/);
  assert.match(comp, /<PhaseWhy phase=\{phaseWhy\(evidenceData, c\.phase\)\} layer=\{layerWhy\(evidenceData, c\.layer\)\} go=\{go\}/);
  assert.match(read('../src/roadmap/ProjectDetail.jsx'), /<PrereqWhy rows=\{projectWhy\(evidenceData, idx, p\)\.required\} title="Why required\?" kind="required"/);
  assert.match(read('../src/roadmap/ResourceDetail.jsx'), /<ResourceWhy why=\{resourceWhy\(r\)\} \/>/);
  const route = read('../src/roadmap/RoadmapRoute.jsx');
  assert.match(route, /const ROUTES = \[\.\.\.VIEWS, \{ id: 'method'/);
  assert.match(route, /ROUTES\.some\(\(x\) => x\.id === q\.get\('view'\)\)/);
  assert.match(route, /loc\.view === 'method' && <MethodView ctx=\{ctx\} anchor=\{loc\.anchor\} \/>/);
  assert.match(read('../src/roadmap/MethodView.jsx'), /methodPage\(evidenceData, idx\)/);
  assert.match(read('../src/roadmap/data.js'), /evidenceData = \{ evidence, records: prerequisites\.records \}/);
});

test('EV-METHOD the real page lists layers, phases and every source in order, the exact rank line, and never calls the record complete', () => {
  const html = decode(bundle.renderMethod({ ctx: { idx, go() {} } }));
  assert.ok(html.includes('Individual competency ranks have no recorded explanation in the data. The overall layer and phase ordering is documented separately.'));
  const at = (s) => html.indexOf(s);
  const srcOrder = evidence.sources.map((s) => s.id).sort().map((id) => at(`data-why="${id}"`));
  assert.ok(srcOrder.every((n) => n > 0) && srcOrder.every((n, i) => !i || n > srcOrder[i - 1]), 'sources in id order');
  assert.ok([1, 2, 3, 4, 5, 6].every((n, i, a) => at(`data-why="phase-${n}"`) > (i ? at(`data-why="phase-${a[i - 1]}"`) : 0)));
  assert.ok(html.includes('Blocked') && html.includes('Not re-verified'));
  const fixed = [...Object.values(LABELS), ...E.methodPage(ev, idx).summary.map((x) => x.text), ...E.methodPage(ev, idx).limits.map((x) => x.text), 'What is recorded, what backs it, and where the records stop.'].join(' ');
  assert.doesNotMatch(fixed, /\bcomplete\b|\bfully\b|\bproven\b|\bguaranteed\b/i, 'fixed copy never presents the record as complete');
  assert.ok(html.includes(LABELS.sourceNote));
  assert.ok(html.includes(`${E.limits(ev, idx).find((x) => x.key === 'benefit').text}`));
});

test('EV-SCOPE nothing in 6a links or mentions the decision log, and no copy uses an em dash', () => {
  for (const f of ['evidenceModel.js', 'EvidencePanel.jsx', 'MethodView.jsx']) {
    const t = read(`../src/roadmap/${f}`);
    assert.doesNotMatch(t, /\bdecisions\b|DEC-\d|decision log|view=decisions/i, f);
    assert.ok(!t.includes('—'), `${f}: no em dash`);
  }
  const html = bundle.renderMethod({ ctx: { idx, go() {} } });
  assert.doesNotMatch(html, /decision log|DEC-\d/i);
});

// ---------------------------------------------------------------- 6a review changes
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
test('EV-EXIT the recorded exit capabilities of all 6 phases appear on the phase panel and on the method page', () => {
  const page = bundle.renderMethod({ ctx: { idx, go() {} } });
  for (const p of evidence.phases) {
    const panel = bundle.renderToStaticMarkup(bundle.PhaseWhy({ phase: E.phaseWhy(ev, p.id), layer: null, go() {} }));
    assert.ok(p.exitCapabilities.length > 0);
    for (const cap of p.exitCapabilities) {
      assert.ok(panel.includes(esc(cap)), `phase ${p.id} panel shows "${cap}"`);
      assert.ok(page.includes(esc(cap)), `phase ${p.id} page shows "${cap}"`);
    }
    assert.ok(panel.includes(E.EXIT_TITLE));
  }
  assert.ok(page.includes(E.EXIT_TITLE));
});

test('EV-EXIT the layer boundaries ("does not claim") appear in the competency disclosure and on the page, in the recorded wording', () => {
  const page = bundle.renderMethod({ ctx: { idx, go() {} } });
  for (const l of evidence.layers) {
    const panel = bundle.renderToStaticMarkup(bundle.PhaseWhy({ phase: null, layer: E.layerWhy(ev, l.id), go() {} }));
    assert.ok(l.doesNotClaim.length > 0);
    for (const t of l.doesNotClaim) { assert.ok(panel.includes(esc(t)), `layer ${l.id} panel: ${t}`); assert.ok(page.includes(esc(t)), `layer ${l.id} page: ${t}`); }
  }
});

test('EV-PHASE the Map phase control, the route and the page agree on the phase anchor; Help links to the page', () => {
  for (const p of evidence.phases) assert.equal(E.phaseAnchor(p.id), `phase-${p.id}`);
  const page = bundle.renderMethod({ ctx: { idx, go() {} } });
  for (const p of evidence.phases) {
    const m = page.match(new RegExp(`<div id="phase-${p.id}"[^>]*data-why="phase-${p.id}"[^>]*>(.*?)</div>`));
    assert.ok(m, `phase ${p.id} has its anchor`);
    assert.ok(m[1].includes(esc(p.whyHere)), `the anchor phase-${p.id} holds phase ${p.id}'s record`);
  }
  const nodes = read('../src/roadmap/canvas/nodes.jsx');
  assert.match(nodes, /go\(\{ view: 'method', open: null, anchor: phaseAnchor\(ph\.id\) \}, true\)\} aria-label=\{`Why this phase\? Phase \$\{ph\.id\}, \$\{ph\.name\}`\}>Why this phase\?/);
  const route = read('../src/roadmap/RoadmapRoute.jsx');
  assert.match(route, /<MethodView ctx=\{ctx\} anchor=\{loc\.anchor\} \/>/);
  assert.match(route, /const anchor = view === 'method' \? anchorFor\(window\.location\.hash\.slice\(1\), idx\.phases\) : null;/);
  assert.match(route, /import \{ writeUrl \} from '\.\/routeUrl';/);
  assert.match(read('../src/roadmap/routeUrl.js'), /view === 'method' && anchor \? `#\$\{anchor\}`/);
  assert.match(read('../src/roadmap/canvas/CanvasView.jsx'), /onFocusNode, go \}\)/);
  assert.match(read('../src/roadmap/Onboarding.jsx'), /finish\(false\); ctx\.go\(\{ view: 'method', open: null \}, true\); \}\}>How this roadmap is ordered/);
  assert.match(read('../src/roadmap/EvidencePanel.jsx'), /anchor=\{phase \? phaseAnchor\(phase\.id\) : null\}/);
});

test('EV-ANCHOR only a phase that exists is a valid anchor; each Map control has its own accessible name', () => {
  assert.equal(idx.phases.length, evidence.phases.length);
  for (const p of idx.phases) assert.equal(E.anchorFor(`phase-${p.id}`, idx.phases), `phase-${p.id}`);
  for (const bad of [`phase-${idx.phases.length + 1}`, 'phase-9', 'phase-0', 'phase-1x', 'phase-', '', 'm-src']) assert.equal(E.anchorFor(bad, idx.phases), null, bad);
  // The label template is asserted in EV-PHASE; it is distinct per phase because ids are.
  const names = idx.phases.map((ph) => `Why this phase? Phase ${ph.id}, ${ph.name}`);
  assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.ok(n.startsWith('Why this phase?'), 'the accessible name contains the visible label (WCAG 2.5.3)');
});

test('EV-HISTORY writing the same address twice adds one history entry, hash included', async () => {
  const { writeUrl } = await import('../src/roadmap/routeUrl.js');
  const w = { location: { pathname: '/roadmap', search: '', hash: '' }, entries: 0 };
  const go = (_s, _t, url) => { const u = new URL(url, 'https://x.test'); Object.assign(w.location, { pathname: u.pathname, search: u.search, hash: u.hash }); };
  w.history = { pushState: (...a) => { w.entries += 1; go(...a); }, replaceState: go };
  writeUrl({ view: 'method', open: null, anchor: 'phase-4' }, true, w);
  assert.equal(w.location.search + w.location.hash, '?view=method#phase-4');
  writeUrl({ view: 'method', open: null, anchor: 'phase-4' }, true, w);
  assert.equal(w.entries, 1, 'the same method address with an anchor is not pushed again');
  writeUrl({ view: 'method', open: null, anchor: 'phase-2' }, true, w);
  assert.equal(w.entries, 2, 'a different anchor is a new entry');
  writeUrl({ view: 'method', open: null, anchor: null }, true, w);
  writeUrl({ view: 'method', open: null, anchor: null }, true, w);
  assert.equal(w.entries, 3, 'the same address without an anchor is not pushed again');
});
