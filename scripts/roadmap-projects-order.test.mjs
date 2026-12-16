// Batch 5c: projects, mini-projects and challenges on the one order (practicalOrder). Every test calls the PRODUCTION code
// (sequence.js, logic.js, tabModel.js, the real line, board and Map layout). The hand-built world has a hand-written expected
// order and runs on shuffled copies; unordered groups are compared as sets. Run: npm test. In memory only.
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
const S = await import('../src/roadmap/sequence.js');
const T = await import('../src/roadmap/tabModel.js');
const P = await import('../src/roadmap/projectsLayout.js');
const { buildLayout } = await import('../src/roadmap/canvas/layout.js');

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(read(`../src/content/roadmap/${f}`));
const practice = rd('practice.json');
const cur = learnerCurriculum(mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice).curriculum, practice);
const layers = rd('evidence.json').layers;
const idx = L.indexCurriculum(cur, layers);
const empty = () => ({ projects: {}, comps: {}, challenges: {}, prefs: {}, focus: [], units: {}, sessions: [], ladder: { show: {} }, topics: {}, resources: {} });
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffled = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sorted = (a) => [...a].sort();

// ---------------------------------------------------------------- the hand-built world
// Competencies (sequence slots): A0 B1 C2 D3 | E4 F5 U1 U2 U3 (6..8) | G9 H10.  Projects: PA (phase 1, needs B), PM mini (phase 2, needs E),
// PB (phase 2, needs PA and E), PC (phase 3, needs PB and H). Challenges are listed in scrambled order.
const mk = (id, phase, rank, layer, pillar, prereqs = []) => ({ id, phase, rank, layer, pillar, prereqs, recommended: [], related: [], learn: [], tree: [], criteria: [], priority: 'E', target: 3, hours: 1, title: `Title ${id}`, group: 'g' });
const COMPS = [
  mk('A', 1, 1, 1, 'SF'), mk('B', 1, 2, 2, 'PM', ['A']), mk('C', 1, 3, 2, 'PM', ['A']), mk('D', 1, 4, 1, 'SF', ['C']),
  mk('E', 2, 1, 3, 'AI', ['B']), mk('F', 2, 2, 3, 'AI'),
  mk('G', 3, 1, 4, 'EV', ['E']), mk('H', 3, 2, 2, 'GV', ['E', 'B', 'A']),
];
const proj = (id, kind, phase, prereqs) => ({ id, kind, phase, prereqs, recommended: [], competencies: [], deliverables: [], criteria: [], hours: 1, name: `Project ${id}` });
const PROJECTS = [proj('PC', 'major', 3, ['H', 'PB']), proj('PB', 'major', 2, ['PA', 'E']), proj('PM', 'mini', 2, ['E']), proj('PA', 'major', 1, ['B'])];
const ch = (id, phase, bestAfter) => ({ id, phase, bestAfter, title: id });
const CHALLENGES = [
  ch('W', 3, ['G']), ch('N', 2, []), ch('V', 2, ['E', 'PB']), ch('Z', 1, ['PA']), ch('Y', 1, ['B']), ch('X', 1, ['A', 'B']),
];
const LAYERS = [{ id: 1, name: 'Foundations', parallelGroup: null }, { id: 2, name: 'Product ∥ Technical', parallelGroup: 'pt' }, { id: 3, name: 'Applied', parallelGroup: null }, { id: 4, name: 'Evaluation ∥ Governance', parallelGroup: 'eg' }];
const world = (comps, projects, challenges) => L.indexCurriculum({ competencies: comps, projects, resources: [], phases: [{ id: 1 }, { id: 2 }, { id: 3 }], challenges }, LAYERS);
// Hand-written. X and Y share their anchor (B): a group with no order among its members. Z follows PA (project-anchored).
// V's latest anchor is PB (the same slot as E, a project wins and ranks after PB). N has no anchor: last in its phase.
const EXPECT = ['PA', { unordered: ['X', 'Y'] }, 'Z', 'PM', 'PB', 'V', 'N', 'W', 'PC'];
const shape = (i) => {
  const out = []; const seen = new Set();
  for (const it of i.practSeq.list) {
    if (it.group) { if (!seen.has(it.group)) { seen.add(it.group); out.push({ unordered: sorted(i.practSeq.list.filter((x) => x.group === it.group).map((x) => x.id)) }); } } else out.push(it.id);
  }
  return out;
};
const worlds = () => {
  const r = rng(11);
  const copy = () => [shuffled(COMPS, r).map((c) => ({ ...c, prereqs: shuffled(c.prereqs, r) })), shuffled(PROJECTS, r).map((p) => ({ ...p, prereqs: shuffled(p.prereqs, r) })), shuffled(CHALLENGES, r).map((c) => ({ ...c, bestAfter: shuffled(c.bestAfter, r) }))];
  return [[COMPS, PROJECTS, CHALLENGES], ...Array.from({ length: 25 }, copy)].map((w) => world(...w));
};

// ---------------------------------------------------------------- PO-ORDER
test('PO-ORDER the hand-written order holds on 26 shuffles (array order, id and prerequisite order never leak); a tied group is a set', () => {
  for (const w of worlds()) assert.deepEqual(shape(w), EXPECT);
});

test('PO-ORDER real data: CH2 P1 CH1 M1 P2 CH3 P3 CH4 P4 CH6 CH5 M3 P5, no ties, and phase never goes backwards', () => {
  assert.deepEqual(idx.practSeq.list.map((x) => x.id), ['CH2', 'P1', 'CH1', 'M1', 'P2', 'CH3', 'P3', 'CH4', 'P4', 'CH6', 'CH5', 'M3', 'P5']);
  assert.ok(idx.practSeq.list.every((x) => x.group === null));
  const phases = idx.practSeq.list.map((x) => x.phase);
  assert.deepEqual(phases, [...phases].sort((a, b) => a - b));
  const r = rng(5);
  for (let k = 0; k < 10; k++) {
    const sh = L.indexCurriculum({ ...cur, projects: shuffled(cur.projects, r), challenges: shuffled(cur.challenges, r), competencies: shuffled(cur.competencies, r) }, layers);
    assert.deepEqual(sh.practSeq.list.map((x) => x.id), idx.practSeq.list.map((x) => x.id));
  }
});

// ---------------------------------------------------------------- PO-CHALLENGE
test('PO-CHALLENGE the latest anchor wins; a project anchor ranks after its project; no anchor goes last in its phase', () => {
  const w = world(COMPS, PROJECTS, CHALLENGES);
  const at = (id) => w.practSeq.rankOf(id);
  assert.ok(at('V') > at('PB'), 'V (best after E and PB) follows PB');
  assert.ok(at('Z') > at('PA'), 'Z (best after PA) follows PA');
  assert.ok(at('X') > at('PA') - 0 && at('X') < at('Z'), 'X anchored at B, before Z');
  assert.ok(at('N') > at('V') && at('N') < at('W'), 'N has no anchor: last in phase 2');
  // CH2 before P1 and CH6 before CH5 follow from the same rule on real data.
  const r = (id) => idx.practSeq.rankOf(id);
  assert.ok(r('CH2') < r('P1') && r('CH6') < r('CH5') && r('CH6') > r('P4'));
});

test('PO-CHALLENGE a challenge is never a prerequisite, never in a needs list, and never changes a project or competency state', () => {
  for (const p of cur.projects) assert.ok(!(p.prereqs || []).some((x) => idx.chById.has(x)), `${p.id} lists a challenge as a prerequisite`);
  const without = L.indexCurriculum({ ...cur, challenges: [] }, layers);
  const done = empty();
  for (const c of cur.competencies.slice(0, 40)) done.comps[c.id] = { status: 'validated' };
  done.challenges = Object.fromEntries(cur.challenges.map((c) => [c.id, { attempts: [{ id: 'a1', startedAt: '2026-01-01T00:00:00.000Z', submittedAt: '2026-01-02T00:00:00.000Z' }] }]));
  for (const p of cur.projects) {
    assert.deepEqual(L.missingPrereqs(idx, done, p.id), L.missingPrereqs(without, done, p.id));
    assert.equal(L.projectState(idx, done, p.id), L.projectState(without, done, p.id));
  }
  for (const c of cur.competencies) assert.equal(L.stateOf(idx, done, c.id), L.stateOf(without, done, c.id));
  assert.deepEqual(L.nextProject(idx, done), L.nextProject(without, done));
});

// ---------------------------------------------------------------- PO-NEEDS
test('PO-NEEDS one list: needsFirst, lockReason, isLocked, the view, the project panel and the board card all read projectPrereqsInOrder', () => {
  const r = rng(9);
  const progs = [empty()];
  for (let k = 0; k < 6; k++) { const p = empty(); for (const c of shuffled(cur.competencies, r).slice(0, 20 + 12 * k)) p.comps[c.id] = { status: 'validated' }; progs.push(p); }
  for (const progress of progs) {
    const views = L.projectViews(idx, progress);
    for (const p of cur.projects) {
      const ordered = S.projectPrereqsInOrder(idx.seq, idx.projSeq, p);
      assert.deepEqual(sorted(ordered), sorted(p.prereqs));
      const need = ordered.filter((x) => !L.satisfied(idx, progress, x));
      assert.deepEqual(L.needsFirst(idx, progress, p.id), need);
      assert.equal(L.isLocked(idx, progress, p.id), need.length > 0);
      assert.equal(L.projectLockReason(idx, progress, p.id), need.length ? `Locked until ${need.join(', ')} ${need.length === 1 ? 'is' : 'are'} done, with ${need.length === 1 ? 'its' : 'their'} own prerequisites. You can still read ahead and draft your evidence.` : null);
      const v = views.find((x) => x.id === p.id);
      assert.deepEqual(v.required.map((q) => q.id), ordered);
      assert.deepEqual([...v.missingCompetencies, ...v.missingProjects].sort(), sorted(need));
      assert.deepEqual(T.projectLists(idx, p).required, ordered);
    }
  }
});

test('PO-NEEDS the hand-built order of a mixed prerequisite list: competencies by slot, a project at its unlock, a project after a competency at the same slot', () => {
  const w = world(COMPS, PROJECTS, CHALLENGES);
  const PC = w.projById.get('PC');
  assert.deepEqual(S.projectPrereqsInOrder(w.seq, w.projSeq, PC), ['PB', 'H']);
  assert.deepEqual(S.projectPrereqsInOrder(w.seq, w.projSeq, w.projById.get('PB')), ['PA', 'E']);
  // PA unlocks at B's slot (1), E is slot 4: PA first. A scrambled prereq array gives the same answer.
  assert.deepEqual(S.projectPrereqsInOrder(w.seq, w.projSeq, { ...w.projById.get('PB'), prereqs: ['E', 'PA'] }), ['PA', 'E']);
});

// ---------------------------------------------------------------- PO-READY
test('PO-READY simulated learners: a project is never ready, active or next-and-ready while a prerequisite is unmet; next is the first open major in project order', () => {
  const r = rng(21);
  for (let k = 0; k < 40; k++) {
    const progress = empty();
    for (const c of shuffled(cur.competencies, r).slice(0, Math.floor(r() * cur.competencies.length))) progress.comps[c.id] = { status: ['validated', 'demonstrated', 'in-progress'][Math.floor(r() * 3)] };
    for (const p of cur.projects) if (r() < 0.3) progress.projects[p.id] = { status: ['delivered', 'validated', 'in-progress'][Math.floor(r() * 3)], deliverables: {}, link: '', validatedBy: '' };
    for (const v of L.projectViews(idx, progress)) {
      const unmet = L.needsFirst(idx, progress, v.id).length;
      if (v.state === 'ready') assert.equal(unmet, 0, `${v.id} is ready with ${unmet} unmet`);
      if (v.state === 'locked') assert.ok(unmet > 0, `${v.id} is locked with nothing unmet`);
    }
    const next = L.nextProject(idx, progress);
    const open = idx.projSeq.slots.flatMap((s) => s.ids).filter((id) => idx.projById.get(id).kind !== 'mini' && !L.satisfied(idx, progress, id));
    if (!open.length) assert.equal(next, null);
    else {
      assert.equal(next.ready, open.some((id) => !L.isLocked(idx, progress, id)));
      assert.equal(next.id, next.ready ? open.find((id) => !L.isLocked(idx, progress, id)) : open[0]);
      if (next.ready) assert.equal(L.needsFirst(idx, progress, next.id).length, 0);
    }
  }
});

// ---------------------------------------------------------------- the real line and board
let bundle;
const filePath = (rel) => decodeURIComponent(new URL(rel, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'order-')), 'order.cjs');
  await esbuild.build({
    entryPoints: [filePath('./lib/order-entry.jsx')], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' })); } }],
  });
  bundle = createRequire(import.meta.url)(out);
});
const modelOf = (i, progress = empty()) => {
  const views = L.projectViews(i, progress);
  const items = L.practicalItems(i, progress, views);
  return { views, items, ctx: { idx: i, progress, openItem() {} }, stateOf: (id) => (i.byId.has(id) ? L.stateOf(i, progress, id) : null) };
};
const lineIds = (html) => [...html.matchAll(/<button[^>]*data-station="([^"]+)"/g)].map((m) => m[1]);
const boardIds = (html) => [...html.matchAll(/class="cardId">([^<]+)</g)].map((m) => m[1]);
const REAL = ['CH2', 'P1', 'CH1', 'M1', 'P2', 'CH3', 'P3', 'CH4', 'P4', 'CH6', 'CH5', 'M3', 'P5'];

test('PO-LINE the real line draws the items in the practical order, and the keyboard order is the same list', () => {
  const m = modelOf(idx);
  assert.deepEqual(m.items.map((i) => i.id), REAL);
  assert.deepEqual(lineIds(bundle.renderLine({ ...m, selectedProject: null, selectedChallenge: null })), REAL);
  assert.ok(read('../src/roadmap/ProjectsLine.jsx').includes('const order = items.map((it) => it.id)'));
});

test('PO-BOARD the real board keeps its four state columns and orders each column, then the challenges, by the practical order', () => {
  const m = modelOf(idx);
  const html = bundle.renderBoard({ ctx: m.ctx, items: m.items });
  const heads = [...html.matchAll(/class="colHead">([^<]+)</g)].map((x) => x[1]);
  assert.deepEqual(heads.slice(0, 4).length, 4, 'four state columns, then the challenges section');
  assert.equal(heads.length, 5);
  const ids = boardIds(html);
  assert.deepEqual(sorted(ids), sorted(REAL));
  const projectsShown = ids.filter((id) => !id.startsWith('CH'));
  const byColumn = (col) => m.items.filter((it) => it.kind !== 'challenge' && it.v.column === col).map((it) => it.id);
  assert.deepEqual(projectsShown, ['locked', 'ready', 'active', 'delivered'].flatMap(byColumn));
  assert.deepEqual(ids.filter((id) => id.startsWith('CH')), REAL.filter((id) => id.startsWith('CH')));
});

test('PO-BOARD a tied group is shown with "No order among these", on the board, and tagged on the line', () => {
  // Real data with one extra challenge that has the same best-after as CH2: the two tie.
  const ch2 = cur.challenges.find((c) => c.id === 'CH2');
  const w = L.indexCurriculum({ ...cur, challenges: [...cur.challenges, { ...ch2, id: 'CH2b' }] }, layers);
  const m = modelOf(w);
  const tied = m.items.filter((i) => i.group);
  assert.deepEqual(sorted(tied.map((i) => i.id)), ['CH2', 'CH2b']);
  assert.equal(new Set(tied.map((i) => i.group)).size, 1);
  assert.ok(tied.every((i) => i.kind === 'challenge'));
  assert.match(bundle.renderBoard({ ctx: m.ctx, items: m.items }), /No order among these/);
  const line = bundle.renderLine({ ...m, selectedProject: null, selectedChallenge: null });
  assert.equal([...line.matchAll(/data-group="/g)].length, 2, 'both tied items are tagged on the line');
  assert.equal([...line.matchAll(/No order among these\./g)].length, 2, 'and say so in their accessible names');
  const ids = lineIds(line);
  assert.equal(Math.abs(ids.indexOf('CH2') - ids.indexOf('CH2b')), 1, 'tied items are adjacent');
});

// ---------------------------------------------------------------- PO-SPINE (Map)
const spineOf = (i, opts = {}) => buildLayout(i, { path: 'all', detail: 'compact', pillars: [], narrow: false, currentPhase: 1, ...opts });
test('PO-SPINE (A1) a project station spans the full width, sits right after its unlock card, both side cursors continue below it, and nothing later overlaps it', () => {
  const out = spineOf(idx);
  const byId = new Map(out.nodes.map((n) => [n.id, n]));
  const stations = idx.majors.map((p) => byId.get(p.id));
  assert.ok(stations.every(Boolean), 'all five majors are on the spine');
  for (const p of idx.majors) {
    const n = byId.get(p.id);
    assert.equal(n.position.x, -n.width / 2, `${p.id} is centred on the spine`);
    assert.ok(n.width >= 400, `${p.id} spans the full width`);
    const unlock = idx.seq.list[idx.projSeq.unlockOf.get(p.id)]?.id;
    const card = byId.get(unlock);
    if (card) assert.ok(n.position.y > card.position.y, `${p.id} sits below its unlock card ${unlock}`);
    // every competency later in the sequence is below the station's bottom edge; none overlaps it
    for (const c of idx.seq.list) {
      const cn = byId.get(c.id);
      if (!cn || idx.seq.indexOf(c.id) <= idx.projSeq.unlockOf.get(p.id)) continue;
      assert.ok(cn.position.y >= n.position.y + n.height, `${c.id} (later in the sequence) is below ${p.id}`);
    }
  }
  // the next sequence item (spine order) follows a station vertically
  const spineIds = out.edges.filter((e) => e.id.startsWith('sp-')).map((e) => e.source);
  for (let i = 0; i + 1 < spineIds.length; i++) assert.ok(byId.get(spineIds[i + 1]).position.y >= byId.get(spineIds[i]).position.y, 'the spine never runs upward');
  // a project that unlocks inside a run is followed by the next unlock-slot card strictly below it
  const sorted2 = idx.majors.map((p) => ({ id: p.id, u: idx.projSeq.unlockOf.get(p.id) })).sort((a, b) => a.u - b.u).map((x) => x.id);
  const ys = sorted2.map((id) => byId.get(id).position.y);
  assert.deepEqual(ys, [...ys].sort((a, b) => a - b), 'stations are in project order down the spine');
});

test('PO-SPINE filtering a path keeps each shown station where it was in the order (never reorders), and rung maps show no projects', () => {
  const all = spineOf(idx);
  const order = (o) => o.nodes.filter((n) => n.type === 'project').map((n) => n.id);
  assert.deepEqual(order(all), idx.projSeq.slots.flatMap((s) => s.ids).filter((id) => idx.projById.get(id).kind !== 'mini'));
  for (const pillar of ['AI', 'PM', 'SF', 'EV', 'GV']) {
    const o = order(spineOf(idx, { path: pillar }));
    const want = order(all).filter((id) => o.includes(id));
    assert.deepEqual(o, want);
  }
  assert.deepEqual(order(spineOf(idx, { only: new Set(idx.competencies.slice(0, 5).map((c) => c.id)) })), []);
});

// ---------------------------------------------------------------- PO-WIRING
test('PO-WIRING every view hands the canvas what it needs: rank through the line layout, items through the board, the project lists through the panel, the project order through the Map', () => {
  const view = read('../src/roadmap/ProjectsView.jsx');
  assert.match(view, /practicalItems\(idx, progress, views\)/);
  assert.match(view, /<ProjectsBoard ctx=\{ctx\} items=\{items\}/);
  assert.match(view, /<ProjectsLine ctx=\{ctx\} views=\{views\} items=\{items\}/);
  const board = read('../src/roadmap/ProjectsBoard.jsx');
  assert.match(board, /items\.filter\(\(it\) => it\.kind !== 'challenge' && it\.v\.column === col\)/);
  assert.match(board, /withNotes\(chs,/);
  const line = read('../src/roadmap/ProjectsLine.jsx');
  assert.match(line, /layout\(views, phases, deps, chs, z\)/);
  assert.match(line, /layout\(views, phases, deps, chs, zz\)\.width/);
  const lay = read('../src/roadmap/projectsLayout.js');
  assert.match(lay, /rank = new Map\(\[\.\.\.views, \.\.\.challenges\]\.map\(\(x\) => \[x\.id, x\.rank\]\)\)/);
  assert.match(lay, /sequence\(views, challenges, ph, rank\)/);
  const detail = read('../src/roadmap/ProjectDetail.jsx');
  assert.match(detail, /const lists = projectLists\(idx, p\)/);
  assert.match(detail, /ids: lists\.required/);
  assert.match(detail, /reqList\(lists\.required\)/);
  const lg = read('../src/roadmap/logic.js');
  assert.match(lg, /projectPrereqsInOrder\(idx\.seq, idx\.projSeq, p\)\.map/);
  assert.match(lg, /idx\.practSeq\.rankOf\(p\.id\)/);
  assert.match(lg, /idx\.practSeq\.rankOf\(c\.id\)/);
  assert.match(lg, /idx\.byId\.has\(id\) && idx\.seq \? prereqsInOrder\(idx\.seq, id\) : idx\.projById\.has\(id\) \? projectPrereqsInOrder/);
  const cv = read('../src/roadmap/canvas/layout.js');
  assert.match(cv, /mapProjects\(idx, ph\.id, /);
  assert.match(cv, /flushBefore\(Infinity\)/);
  assert.match(read('../src/roadmap/MapView.jsx'), /mapProjects\(idx, ph\.id\)/);
});

test('PO-WIRING the data really reaches the canvases: the layout reads ranks that the views carry, and a layout without them is not the live line', () => {
  const m = modelOf(idx);
  const chs = m.items.filter((it) => it.kind === 'challenge');
  assert.ok([...m.views, ...chs].every((x) => Number.isInteger(x.rank)), 'every view and challenge carries its rank');
  const live = P.layout(m.views, idx.phases, L.projectDependencies(idx), chs, 1);
  const stripped = P.layout(m.views.map((v) => ({ ...v, rank: 1000 - v.rank })), idx.phases, L.projectDependencies(idx), chs.map((c) => ({ ...c, rank: 1000 - c.rank })), 1);
  assert.notDeepEqual(stripped, live, 'ranks drive the layout');
  const xs = (o) => Object.fromEntries([...Object.entries(o.at).map(([k, v]) => [k, v.x]), ...Object.entries(o.halts).map(([k, v]) => [k, v.x]), ...Object.entries(o.challenges).map(([k, v]) => [k, v.x])]);
  const x = xs(live);
  const byX = Object.keys(x).sort((a, b) => x[a] - x[b]);
  assert.deepEqual(byX.filter((id) => !live.branches.some((b) => b.id === id)), REAL, 'the line is laid left to right in rank order');
});

// ---------------------------------------------------------------- continuation hubs (no connector crosses a station)
const crossings = (out) => {
  const by = new Map(out.nodes.map((n) => [n.id, n]));
  const hubs = out.nodes.filter((n) => n.type === 'topic');
  const bad = [];
  for (const st of out.nodes.filter((n) => n.type === 'project')) for (const h of hubs) {
    if (h.position.y >= st.position.y) continue;
    for (const id of h.data.ids) if (by.get(id).position.y > st.position.y) bad.push(`${st.id}:${h.id}:${id}`);
  }
  return bad;
};
test('PO-HUBS no hub-to-card connector crosses a station on the five real stations; every card hangs from the hub nearest above it', () => {
  const out = spineOf(idx);
  assert.deepEqual(crossings(out), []);
  const by = new Map(out.nodes.map((n) => [n.id, n]));
  for (const e of out.edges.filter((x) => x.id.startsWith('br-'))) {
    const hub = by.get(e.source); const card = by.get(e.target);
    assert.ok(hub.position.y <= card.position.y, `${card.id} is not above its hub`);
    for (const st of out.nodes.filter((n) => n.type === 'project')) assert.ok(!(hub.position.y < st.position.y && card.position.y > st.position.y), `${e.id} crosses ${st.id}`);
  }
});

test('PO-HUBS unsplit runs keep one hub; an interrupted run has N+1 (here 2) hubs; the continuation says where, keeps the flags and adds no layer, slot or prerequisite', () => {
  const out = spineOf(idx);
  const hubs = out.nodes.filter((n) => n.type === 'topic');
  const cont = hubs.filter((h) => h.id.includes('-after-'));
  assert.deepEqual(cont.map((h) => h.data.label.split(' · continued after ')[1]).sort(), ['P1', 'P2', 'P4']);
  for (const c of cont) {
    const base = hubs.find((h) => c.id.startsWith(`${h.id}-after-`));
    assert.ok(base, 'the run has an original hub above');
    assert.ok(c.data.label.startsWith(base.data.label.split(' · continued')[0]));
    assert.deepEqual([c.data.layer, c.data.parallel, c.data.ordered], [base.data.layer, base.data.parallel, base.data.ordered]);
    assert.equal(hubs.filter((h) => c.id.startsWith(`${h.id}-after-`)).length, 1, 'exactly one original hub per continuation');
    assert.ok(c.position.y > by2(out, c.id.match(/after-(.+)$/)[1]).position.y, 'it sits below its station');
  }
  const cards = out.nodes.filter((n) => n.type === 'comp').length;
  assert.equal(hubs.flatMap((h) => h.data.ids).length, cards, 'each card hangs from exactly one hub');
  assert.equal(new Set(hubs.flatMap((h) => h.data.ids)).size, cards);
  // hubs per (phase, run): 1 for every run without a station inside, 2 for the three interrupted ones
  const runs = new Map();
  for (const h of hubs) { const k = h.id.replace(/-after-.*$/, ''); runs.set(k, (runs.get(k) || 0) + 1); }
  assert.deepEqual([...runs.values()].filter((n) => n === 2).length, 3);
  assert.ok([...runs.values()].every((n) => n === 1 || n === 2));
});
const by2 = (out, id) => out.nodes.find((n) => n.id === id);

test('PO-HUBS a filter that hides the station draws the run unsplit; a filter that keeps it keeps the split and the order', () => {
  const all = spineOf(idx);
  const hubCount = (o) => o.nodes.filter((n) => n.type === 'topic').length;
  for (const pillar of ['AI', 'PM', 'SF', 'EV', 'GV']) {
    const o = spineOf(idx, { path: pillar });
    assert.deepEqual(crossings(o), [], pillar);
    const shown = new Set(o.nodes.filter((n) => n.type === 'project').map((n) => n.id));
    const cont = o.nodes.filter((n) => n.type === 'topic' && n.id.includes('-after-')).map((n) => n.id.match(/after-(.+)$/)[1]);
    assert.ok(cont.every((id) => shown.has(id)), `${pillar}: a continuation only follows a station that is drawn`);
  }
  assert.ok(hubCount(all) >= 29);
  assert.deepEqual(crossings(spineOf(idx, { only: new Set(idx.competencies.slice(0, 40).map((c) => c.id)) })), []);
});

// A synthetic run: A and B tie (rank 1: an unordered first slot), then C, D, E, F in order, all one layer. P1 and P2 unlock at C
// (the same slot), P3 at E. Run through the real buildLayout.
test('PO-HUBS synthetic: an unordered-first run is split by stations; flags and disclosure carry, each card has one hub, nothing crosses, nothing new is created', () => {
  const real = rd('curriculum.json');
  const c = (id, rank) => ({ ...mk(id, 1, rank, 1, 'SF'), summary: 's', projects: [] });
  const comps = [c('A', 1), c('B', 1), c('C', 2), c('D', 3), c('E', 4), c('F', 5)];
  const projects = [proj('P1', 'major', 1, ['C']), proj('P2', 'major', 1, ['C']), proj('P3', 'major', 1, ['E'])];
  const w = L.indexCurriculum({ competencies: comps, projects, resources: [], phases: [real.phases[0]], challenges: [] }, [{ id: 1, name: 'Foundations', parallelGroup: null }]);
  const snap = () => JSON.stringify([w.seq.slots, w.projSeq.slots, [...w.projSeq.unlockOf], comps.map((x) => x.prereqs), projects.map((p) => p.prereqs)]);
  const before = snap();
  const out = spineOf(w);
  assert.equal(snap(), before, 'the layout creates no layer, slot or prerequisite');
  const hubs = out.nodes.filter((n) => n.type === 'topic');
  assert.equal(hubs.length, 3, 'two distinct unlock points: N+1 hubs');
  assert.ok(hubs.every((h) => h.data.ordered === false), 'ordered is false on the original and on every continuation');
  assert.ok(hubs.every((h) => h.data.label.includes('no order among these')), 'the disclosure is kept');
  const [h0, h1, h2] = hubs;
  assert.equal(h0.data.label.includes('continued'), false);
  // two projects at the same unlock slot: ONE continuation, labelled with both ids (an unordered pair: compare as a set)
  const both = h1.data.label.split('continued after ')[1].split(', ');
  assert.deepEqual(sorted(both), ['P1', 'P2']);
  assert.equal(h2.data.label.split('continued after ')[1], 'P3');
  // every competency belongs to exactly one hub, in sequence order
  assert.deepEqual(hubs.map((h) => h.data.ids), [['A', 'B', 'C'], ['D', 'E'], ['F']]);
  assert.deepEqual(crossings(out), []);
  const by = new Map(out.nodes.map((n) => [n.id, n]));
  const bottom = (id) => by.get(id).position.y + by.get(id).height;
  for (const [hub, st, ids] of [[h1, ['P1', 'P2'], ['D', 'E']], [h2, ['P3'], ['F']]]) {
    for (const p of st) assert.ok(hub.position.y >= bottom(p), `${hub.id} is below ${p}`);
    for (const id of ids) assert.ok(by.get(id).position.y >= hub.position.y, `${id} is not above its hub`);
  }
  assert.ok(by.get('P3').position.y >= by.get('E').position.y, 'P3 follows E');
});

// ---------------------------------------------------------------- PO-NEEDS-TIES
// Two prerequisites of the same kind in one slot have no order, and the Needs display has no way to say so. Until a grouped display
// exists, real data may not contain one. One competency and one project at the same slot is fine (S2: competency first).
const tieErrors = (i) => {
  const out = [];
  const check = (dep, ids) => {
    const seen = new Map();
    for (const id of ids) {
      const slot = i.seq.indexOf(id) !== undefined ? i.seq.indexOf(id) : i.projSeq.unlockOf.get(id);
      const kind = i.seq.indexOf(id) !== undefined ? 'c' : 'p';
      if (slot === undefined) continue;
      const k = `${kind}${slot}`;
      if (seen.has(k)) out.push(`${dep} needs ${seen.get(k)} and ${id}, which share slot ${slot} with no order; a grouped Needs display is required before this data can ship.`);
      else seen.set(k, id);
    }
  };
  for (const c of i.competencies) check(c.id, c.prereqs || []);
  for (const p of i.projects) check(p.id, p.prereqs || []);
  return out;
};
// hardPrereqs is the hard subset the engine sequences on; check both the engine list and the raw lists.
test('PO-NEEDS-TIES real data: no item has two prerequisites of the same kind in one slot (a competency and a project at one slot is allowed)', () => {
  assert.deepEqual(tieErrors(idx), []);
  for (const c of idx.competencies) {
    const slots = idx.seq.byId.get(c.id)?.hardPrereqs.map((p) => idx.seq.indexOf(p)) || [];
    assert.equal(new Set(slots).size, slots.length, `${c.id}: hard prerequisites share a slot`);
  }
});

test('PO-NEEDS-TIES an added same-slot competency pair or project pair fails with the exact message; a competency plus a project at one slot passes', () => {
  const [A, B, C] = [COMPS[0], COMPS[1], COMPS[2]];
  const tied = [mk('T1', 1, 5, 1, 'SF', []), mk('T2', 1, 5, 1, 'SF', [])]; // rank 5 twice: one slot
  const base = (extra, projects) => world([...COMPS, ...tied], projects, extra ? [] : []);
  // two competencies in one slot
  const w1 = base(false, [proj('Q', 'major', 1, ['T1', 'T2'])]);
  assert.deepEqual(tieErrors(w1), [`Q needs T1 and T2, which share slot ${w1.seq.indexOf('T1')} with no order; a grouped Needs display is required before this data can ship.`]);
  // two projects with the same unlock slot (both need A: same level, same slot)
  const w2 = base(false, [proj('R1', 'major', 1, ['A']), proj('R2', 'major', 1, ['A']), proj('Q', 'major', 1, ['R1', 'R2'])]);
  assert.equal(w2.projSeq.unlockOf.get('R1'), w2.projSeq.unlockOf.get('R2'));
  assert.deepEqual(tieErrors(w2), [`Q needs R1 and R2, which share slot ${w2.projSeq.unlockOf.get('R1')} with no order; a grouped Needs display is required before this data can ship.`]);
  // one competency and one project at the same slot: allowed, competency first (S2)
  const w3 = base(false, [proj('R1', 'major', 1, ['B']), proj('Q', 'major', 1, ['R1', 'B'])]);
  assert.equal(w3.projSeq.unlockOf.get('R1'), w3.seq.indexOf('B'));
  assert.deepEqual(tieErrors(w3), []);
  assert.deepEqual(S.projectPrereqsInOrder(w3.seq, w3.projSeq, w3.projById.get('Q')), ['B', 'R1']);
  assert.deepEqual(S.projectPrereqsInOrder(w3.seq, w3.projSeq, { ...w3.projById.get('Q'), prereqs: ['R1', 'B'] }), ['B', 'R1']);
  void A; void C;
});

test('PO-NEEDS-TIES with distinct slots the prerequisite order never depends on the authored array order', () => {
  const r = rng(31);
  const projects = [proj('Z1', 'major', 1, ['A']), proj('Q', 'major', 1, ['E', 'Z1', 'B', 'D', 'C'])];
  const w = world(COMPS, projects, []);
  assert.deepEqual(tieErrors(w), []);
  const want = S.projectPrereqsInOrder(w.seq, w.projSeq, w.projById.get('Q'));
  for (let k = 0; k < 30; k++) {
    const sh = { ...w.projById.get('Q'), prereqs: shuffled(['E', 'Z1', 'B', 'D', 'C'], r) };
    assert.deepEqual(S.projectPrereqsInOrder(w.seq, w.projSeq, sh), want);
    const comp = { ...w.byId.get('H'), prereqs: shuffled(w.byId.get('H').prereqs, r) };
    const w2 = world(COMPS.map((c) => (c.id === 'H' ? comp : c)), projects, []);
    assert.deepEqual(w2.seq.byId.get('H').hardPrereqs, w.seq.byId.get('H').hardPrereqs);
  }
});

test('PO-NEEDS-TIES a real item given two competencies from one real tie slot fails the invariant', () => {
  const slot = idx.seq.slots.find((sl) => sl.ids.length >= 2);
  assert.ok(slot, 'real data has an unordered slot to borrow');
  const [a, b] = slot.ids;
  const changed = L.indexCurriculum({ ...cur, projects: cur.projects.map((p) => (p.id === 'P1' ? { ...p, prereqs: [...p.prereqs, a, b] } : p)) }, layers);
  assert.deepEqual(tieErrors(changed), [`P1 needs ${a} and ${b}, which share slot ${changed.seq.indexOf(a)} with no order; a grouped Needs display is required before this data can ship.`]);
});
