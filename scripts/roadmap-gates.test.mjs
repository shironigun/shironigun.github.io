// Batch 8b: the gap tests of the cross-tab release gates (docs/roadmap-plan/batch-8/gates.md). Three lines of the acceptance list had
// no automated proof, so each gets one here, on real data and the real screens:
//   GATE-CALC    "every count, bar, funnel and matrix uses the same calculation"
//   GATE-NOCLAIM "no view claims career or job readiness from learning alone"
//   GATE-LAYOUT  "switch Map layouts: order, status and exceptions match"
// Run: npm test. In memory only.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { independent } from './lib/independent.mjs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }), location: { search: '', hash: '' } };
globalThis.document = { addEventListener() {}, createElement: () => ({}) };

const { mergeLadder, learnerCurriculum, rungRequirements } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { sanitize } = await import('../src/roadmap/store.js');

const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(text(`../src/content/roadmap/${f}`));
const practice = rd('practice.json');
const merged = mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice);
const cur = learnerCurriculum(merged.curriculum, practice);
const idx = L.indexCurriculum(cur, rd('evidence.json').layers);
const clean = () => sanitize(null, cur);
const PILLARS = ['SF', 'PM', 'AI', 'EV', 'GV'];

let B;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gates-')), 'gates.cjs');
  await esbuild.build({
    entryPoints: [fileURLToPath(new URL('./lib/gates-entry.jsx', import.meta.url))], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'stubs', setup(b) {
      b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' }));
      b.onResolve({ filter: /^\.\/sync$/ }, () => ({ path: 'sync-stub', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useSync = () => ({ state: "off" });', loader: 'js' }));
    } }],
  });
  B = createRequire(import.meta.url)(out).views;
});
const ctxFor = (progress) => ({ idx, ladder: merged.ladder, progress, openItem() {}, go() {}, filters: { q: '', pillars: [], priority: '', target: '', state: '', phase: '' }, setFilters() {}, openSearch() {} });
const plain = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const gridCtx = (p) => ctxFor({ ...p, prefs: { ...p.prefs, layout: 'grid' } });

// A progress where each competency reaches a random stage regardless of its prerequisites (so some are held), plus random unit ticks.
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
function randomProgress(seed) {
  const r = rng(seed); const p = clean();
  for (const c of idx.competencies) {
    const stage = Math.floor(r() * 7);
    const e = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false };
    if (stage >= 1) e.status = 'in-progress';
    if (stage >= 2) e.status = 'resources-done';
    if (stage >= 3) { e.status = 'exercise-done'; e.exercise = true; }
    if (stage >= 4) { e.criteria = Object.fromEntries(c.criteria.map((t) => [L.textKey(t), true])); e.evidence = 'work'; e.status = 'demonstrated'; }
    if (stage >= 6) { e.status = 'validated'; e.validatedBy = 'Reviewer'; }
    p.comps[c.id] = e;
  }
  return p;
}
const SEEDS = [1, 2, 3, 7, 42, 99, 2026, 31337];

// ------------------------------------------------------------------ same calculation
test('GATE-CALC the header, pillar cards, Today tiles, funnel, layer x phase matrix and every Ladder rung agree on Demonstrated, on 8 random progresses and in the real markup', () => {
  let sawHeld = false;
  for (const seed of SEEDS) {
    const p = randomProgress(seed);
    const ind = independent(idx, p);
    const want = ind.demonstratedCount();
    sawHeld = sawHeld || idx.competencies.some((c) => L.isHeld(idx, p, c.id));
    // the model
    assert.equal(L.pillarProgress(idx, p).demonstrated, want, `seed ${seed}: header`);
    assert.equal(PILLARS.reduce((n, pl) => n + L.pillarProgress(idx, p, pl).demonstrated, 0), want, `seed ${seed}: pillars add up`);
    assert.equal(L.stepFunnel(idx, p)[4].count, want, `seed ${seed}: funnel`);
    const m = T.layerMatrix(idx, p);
    assert.equal(m.grand.demonstrated, want, `seed ${seed}: matrix grand total`);
    assert.equal(Object.values(m.rowTotals).reduce((n, x) => n + x.demonstrated, 0), want, `seed ${seed}: matrix rows`);
    assert.equal(Object.values(m.colTotals).reduce((n, x) => n + x.demonstrated, 0), want, `seed ${seed}: matrix columns`);
    assert.equal(PILLARS.reduce((n, pl) => n + T.layerMatrix(idx, p, pl).grand.demonstrated, 0), want, `seed ${seed}: matrix by pillar`);
    assert.equal(m.grand.total, idx.competencies.length, 'every competency is in the matrix');
    // the real Today screen: tile, funnel bar, matrix cells and row totals
    const html = B.today(ctxFor(p));
    const tile = html.match(/<section[^>]*aria-label="Demonstrated"[^>]*>(.*?)<\/section>/);
    assert.ok(tile, 'the Demonstrated tile'); assert.match(plain(tile[1]), new RegExp(`\\|${want}\\|/${idx.competencies.length}`), `seed ${seed}: tile`);
    assert.equal([...html.matchAll(/<span class="fCount">(\d+)<\/span>/g)].map((x) => Number(x[1]))[4], want, `seed ${seed}: funnel bar`);
    assert.equal([...html.matchAll(/aria-label="[^"]*phase \d+: (\d+) of \d+ demonstrated/g)].reduce((n, x) => n + Number(x[1]), 0), want, `seed ${seed}: matrix cells`);
    // the real Map (grid): each pillar card
    const grid = B.map(gridCtx(p));
    for (const pl of idx.pillars) {
      const pp = L.pillarProgress(idx, p, pl.id);
      assert.equal(pp.demonstrated, idx.competencies.filter((c) => c.pillar === pl.id && ind.demonstrated(c.id)).length, `seed ${seed}: pillar ${pl.id} (independent)`);
      assert.ok(plain(grid).includes(`|${pp.demonstrated} / ${pp.total} demonstrated|`), `seed ${seed}: the Map's ${pl.id} card reads ${pp.demonstrated} / ${pp.total}`);
    }
    // the Ladder: every rung, in its own page, and the Today target card
    for (const rung of merged.ladder.rungs) {
      const reqs = rungRequirements(idx.competencies, rung).map((x) => x.c.id);
      const mine = reqs.filter((id) => ind.demonstrated(id)).length;
      assert.equal(T.targetRungProgress(idx, p, rung).demonstrated, mine, `seed ${seed}: ${rung.id} model`);
      const page = plain(B.ladder(ctxFor(p), { rungId: rung.id }));
      assert.match(page, new RegExp(`Competencies demonstrated: ${mine} of ${reqs.length} `), `seed ${seed}: the ${rung.id} page`);
    }
    const target = merged.ladder.rungs[2]; const pt = structuredClone(p); pt.ladder.target = target.id;
    const reqs = rungRequirements(idx.competencies, target).map((x) => x.c.id);
    assert.match(plain(B.today(ctxFor(pt))), new RegExp(`\\|${reqs.filter((id) => ind.demonstrated(id)).length}/${reqs.length}\\|competencies demonstrated`), `seed ${seed}: the Today target card`);
  }
  assert.ok(sawHeld, 'the random progress includes a held competency, so a naive count would disagree');
  // The header and the sidebar read the same function as the model (a wiring check on the two screens that are not rendered here).
  for (const f of ['Toolbar.jsx', 'canvas/Sidebar.jsx']) assert.match(text(`../src/roadmap/${f}`), /pillarProgress\(idx, progress\)/, f);
});

// ------------------------------------------------------------------ no readiness claim
// A claim is a phrase that says or promises job or career readiness. Phrases that deny it are the disclaimers and are allowed; each one
// must still be there. Product words such as "launch readiness" or "data readiness" are about products, not the learner, and are not claims.
const CLAIM = /(?:job|career|work|role|hiring|interview|promotion|employment)[- ]?(?:ready|readiness)|ready for (?:a |an |the |your |that |this )?(?:job|role|career|hire|hiring|interview|promotion|next level|level|work|position)|\byou(?:'re| are) (?:now |already |fully )?ready\b|\bhireable\b|\bemployab|\bget hired\b|\bland (?:a |the )?job\b|\bwill (?:get|land|earn) (?:you )?(?:a |the )?(?:job|role|promotion|offer)|\bguarantee[sd]? (?:a |the )?(?:job|role|offer|promotion|hire|hiring)/gi;
const DENIAL = /\b(?:not|never|no|n't|nor|neither)\b/i;
const attrText = (html) => [...html.matchAll(/(?:aria-label|title|alt)="([^"]*)"/g)].map((m) => m[1]).join(' . ');
const flat = (html) => `${html.replace(/<[^>]+>/g, ' ')} . ${attrText(html)}`.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
export const claimsIn = (s) => [...s.matchAll(CLAIM)].filter((m) => !DENIAL.test(s.slice(Math.max(0, m.index - 80), m.index + m[0].length))).map((m) => s.slice(Math.max(0, m.index - 60), m.index + m[0].length + 40));
const DISCLAIMERS = ['Not a job-readiness measure.', 'It does not say you are ready for the role.', 'This is not a measure of career readiness.'];

test('GATE-NOCLAIM the scan itself: it catches a planted claim, and lets a denial through', () => {
  assert.equal(claimsIn('Great work. You are ready for the role of senior PM.').length, 1);
  assert.equal(claimsIn('Finish this and you will get the job.').length, 1);
  assert.equal(claimsIn('This is job-ready progress.').length, 1);
  assert.equal(claimsIn('It does not say you are ready for the role.').length, 0);
  assert.equal(claimsIn('Not a job-readiness measure.').length, 0);
  assert.equal(claimsIn('Assess data readiness and launch readiness.').length, 0, 'product readiness is not a learner claim');
});

test('GATE-NOCLAIM no view claims career or job readiness from learning alone: every screen, in several states, outside the disclaimers (which are still there)', () => {
  const pages = [];
  const add = (name, html) => pages.push([name, flat(html)]);
  for (const seed of [0, 5, 99]) {
    const p = seed === 0 ? clean() : randomProgress(seed);
    const c = ctxFor(p);
    add(`today ${seed}`, B.today(c)); add(`map ${seed}`, B.map(gridCtx(p))); add(`projects ${seed}`, B.projects(c)); add(`resources ${seed}`, B.resources(c)); add(`ladder ${seed}`, B.ladder(c));
    for (const rung of merged.ladder.rungs) {
      add(`ladder ${rung.id} ${seed}`, B.ladder(c, { rungId: rung.id }));
      const pt = structuredClone(p); pt.ladder.target = rung.id;
      add(`today target ${rung.id} ${seed}`, B.today(ctxFor(pt)));
    }
  }
  const c0 = ctxFor(clean());
  add('method', B.method(c0)); add('help', B.help(c0));
  for (const c of idx.competencies) for (const tab of ['overview', 'learn', 'prove', 'links']) add(`competency ${c.id} ${tab}`, B.competency(c0, c.id, { initialTab: tab, expanded: true }));
  for (const pr of idx.projects) add(`project ${pr.id}`, B.project(c0, pr.id));
  for (const r of cur.resources) add(`resource ${r.id}`, B.resource(c0, r.id));
  for (const t of [...idx.topicById.keys()].filter((_, i) => i % 40 === 0)) add(`topic ${t}`, B.topic(c0, t));
  assert.ok(pages.length > 600, `${pages.length} screens scanned`);
  const found = pages.flatMap(([name, t]) => claimsIn(t).map((x) => `${name}: ...${x}...`));
  assert.deepEqual(found, [], 'a screen claims readiness');
  const all = pages.map(([, t]) => t).join(' . ');
  for (const d of DISCLAIMERS) assert.ok(all.includes(d), `the disclaimer "${d}" is still shown`);
  // Where the learner's own progress is shown (Today, the Ladder), a disclaimer is on the same screen.
  assert.ok(flat(B.today(c0)).includes('Not a job-readiness measure.'), 'Today carries it');
  assert.ok(flat(B.ladder(c0)).includes('This is not a measure of career readiness.'), 'the Ladder carries it');
  const sources = fs.readdirSync(new URL('../src/roadmap/', import.meta.url)).filter((f) => f.endsWith('.jsx')).map((f) => [f, text(`../src/roadmap/${f}`)]);
  for (const [f, s] of sources) assert.deepEqual(claimsIn(s.replace(/\/\/.*$/gm, '').replace(/\{\/\*.*?\*\/\}/g, '')).filter((x) => !DISCLAIMERS.some((d) => x.includes(d.slice(0, 20)))), [], `${f} source has a readiness claim`);
});

// ------------------------------------------------------------------ Map layouts agree
test('GATE-LAYOUT the spine (canvas) and the grid hold the same competencies in the same order, with the same status, layer and exceptions, on real data and seeded progress', async () => {
  const { buildLayout } = await import('../src/roadmap/canvas/layout.js');
  let sawHeld = false; let sawLocked = false; let sawUnordered = false;
  for (const seed of [0, 3, 11, 2026]) {
    const p = seed === 0 ? clean() : randomProgress(seed);
    const html = B.map(gridCtx(p));
    // --- the grid, read from the real markup: per phase and pillar cell, each card's id, state and layer
    const grid = new Map();
    for (const phase of html.split('<section id="grid-phase-').slice(1)) {
      const ph = Number(phase.match(/^(\d+)"/)[1]);
      for (const cell of phase.split('<div class="cell p_').slice(1)) {
        const pl = cell.slice(0, 2);
        const cards = [...cell.matchAll(/<button type="button" class="node st_(\w+)[^"]*"[^>]*>.*?<span class="nodeId">([^<]+)<\/span>.*?<span class="nodeLayer"[^>]*>([^<]+)<\/span>/g)].map((m) => ({ id: m[2], state: m[1], layer: m[3] }));
        grid.set(`${ph}/${pl}`, cards);
      }
    }
    // --- the spine: the shared sequence in layer runs, and the canvas layout's own hubs and cards
    const runs = T.mapSpine(idx, T.pathItems(idx));
    const layout = buildLayout(idx, { currentPhase: 1 });
    const hubs = layout.nodes.filter((n) => n.type === 'topic' && n.id.startsWith('hub-'));
    const spineIds = runs.flatMap((ph) => ph.runs.flatMap((r) => r.ids));
    assert.deepEqual(hubs.flatMap((h) => h.data.ids), spineIds, `seed ${seed}: the canvas hubs hold the spine's competencies in the spine's order`);
    for (const ph of runs) for (const run of ph.runs) {
      const hub = hubs.find((h) => h.id === `hub-${ph.phase}-${run.key}`);
      assert.ok(hub, `${run.key} has a hub`);
      assert.deepEqual([hub.data.layer, hub.data.parallel, hub.data.ordered], [run.layer, run.parallel, run.ordered], `${run.key}: the hub says what the run says`);
      sawUnordered = sawUnordered || !run.ordered;
    }
    let total = 0;
    for (const [key, cards] of grid) {
      const [ph, pl] = key.split('/');
      const expected = spineIds.filter((id) => idx.byId.get(id).phase === Number(ph) && idx.byId.get(id).pillar === pl);
      assert.deepEqual(cards.map((c) => c.id), expected, `seed ${seed} ${key}: the grid order is the spine order`);
      for (const card of cards) {
        total += 1;
        const item = idx.seq.byId.get(card.id);
        const state = L.stateOf(idx, p, card.id); // the one function both layouts read (useMapData)
        assert.equal(card.state, state, `seed ${seed} ${card.id}: status`);
        assert.equal(card.layer, item.layer ? `Layer ${item.layer}` : 'No layer', `seed ${seed} ${card.id}: layer`);
        const run = runs.find((x) => x.phase === item.phase).runs.find((r) => r.ids.includes(card.id));
        assert.equal(run.layer, item.layer); assert.equal(run.ordered, item.group === null, `${card.id}: an unordered card sits in an unordered run`);
        sawHeld = sawHeld || state === 'held'; sawLocked = sawLocked || state === 'locked';
      }
    }
    assert.equal(total, idx.competencies.length, `seed ${seed}: every competency is in the grid once`);
  }
  assert.ok(sawHeld && sawLocked && sawUnordered, 'the data exercised held, locked and unordered exceptions');
  // Both layouts get their states from the one hook, in the one route.
  const route = text('../src/roadmap/RoadmapRoute.jsx'); const mapView = text('../src/roadmap/MapView.jsx');
  assert.match(route, /useMapData\(idx, progress, filters\)/); assert.match(route, /<CanvasView[^>]*states=\{states\}/); assert.match(mapView, /useMapData\(idx, progress, f\)/);
});
