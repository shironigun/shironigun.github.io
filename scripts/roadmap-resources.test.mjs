// Batch 5b: Resources (table, map), Resource detail and Topic detail on the ONE first-encounter order (idx.resSeq) and progress.units.
// Every test calls the PRODUCTION view-model (tabModel.js, logic.js, the real buildResourceLayout). A hand-built world has a
// hand-written expected order and runs on shuffled copies; unordered groups are compared as sets. Project-only resources are
// covered by the FIXTURE only (the real data has none): this file never claims real-data validation of them. Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { learnUnitsOf, unitsOfResource } = await import('../src/roadmap/model.js');
const { buildResourceLayout } = await import('../src/roadmap/canvas/layout.js');

const rd = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = rd('practice.json');
const cur = learnerCurriculum(mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice).curriculum, practice);
const layers = rd('evidence.json').layers;
const idx = L.indexCurriculum(cur, layers);
const src = (f) => fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const emptyProgress = () => ({ comps: {}, projects: {}, focus: [], units: {}, sessions: [], ladder: { show: {} }, topics: {}, resources: {} });
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffled = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sorted = (a) => [...a].sort();

// ---------------------------------------------------------------- the hand-built world
// Slots: A(0) B(1) {U1,U2}(2, unordered) G(3).
//  A: R1 START (sectioned), R2 PRACTISE (free alternative R13), R6 no position; topic-only R7.
//  B: R3 START; R2 DEEPEN and R6 PRACTISE are used again; R15 has no position anywhere.
//  U1: R4 START; topic-only R8.   U2: R5 START; R4 PRACTISE (used again).   G: R9 START.
//  Projects: P1 (after A) sources R10; P2 and P3 (both after U1, so they share an unordered unlock slot) source R11/R10 and R12.
const res = (id, extra = {}) => ({ id, title: `Resource ${id}`, provider: 'Prov', type: 'course', cost: 'free', url: `https://x.test/${id}`, why: 'w', ...extra });
const RES = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13', 'R15'].map((id) => res(id, id === 'R1' ? { sections: [{ key: 'a', title: 'Part A' }, { key: 'b', title: 'Part B' }] } : {}));
const lrn = (r, position, order, extra = {}) => ({ res: r, position, order, use: `use ${r}`, tier: 'core', ...extra });
const mk = (id, phase, rank, learn, tree = [], prereqs = []) => ({ id, phase, rank, layer: rank ? 1 : undefined, pillar: 'SF', prereqs, recommended: [], related: [], learn, tree, criteria: [], priority: 'E', target: 3, hours: 1, title: `Title ${id}`, group: 'g' });
const topic = (id, t, rs) => ({ id, t, type: 'skill', res: rs.map((x) => ({ id: x })) });
const COMPS = [
  mk('A', 1, 1, [lrn('R1', 'START', 1, { section: 'a' }), { ...lrn('R2', 'PRACTISE', 2), free: 'R13' }, lrn('R6', undefined, 3)], [topic('A/t1', 'Shared', ['R7'])]),
  mk('B', 1, 2, [lrn('R3', 'START', 1), lrn('R2', 'DEEPEN', 2), lrn('R6', 'PRACTISE', 3), lrn('R15', undefined, 4)], [topic('B/t1', 'Shared', [])], ['A']),
  mk('U1', 2, undefined, [lrn('R4', 'START', 1)], [topic('U1/t1', 'Shared', ['R8'])]),
  mk('U2', 2, undefined, [lrn('R5', 'START', 1), lrn('R4', 'PRACTISE', 2)], [topic('U2/t1', 'Shared', [])]),
  mk('G', 3, 1, [lrn('R9', 'START', 1)], [topic('G/t1', 'Shared', [])], ['B']),
];
const PROJECTS = [
  { id: 'P1', phase: 1, prereqs: ['A'], competencies: ['A'], sources: ['https://x.test/R10'] },
  { id: 'P2', phase: 2, prereqs: ['U1'], competencies: ['U1'], sources: ['https://x.test/R11', 'https://x.test/R10'] },
  { id: 'P3', phase: 2, prereqs: ['U1'], competencies: ['U1'], sources: ['https://x.test/R12'] },
];
const LAYERS = [{ id: 1, name: 'Foundations', parallelGroup: null }];
const world = (comps = COMPS, projects = PROJECTS, resources = RES) => L.indexCurriculum({ competencies: comps, projects, resources, phases: [{ id: 1 }, { id: 2 }, { id: 3 }], challenges: [] }, LAYERS);
const worlds = () => { const r = rng(11); return [world(), ...Array.from({ length: 25 }, () => world(shuffled(COMPS, r).map((c) => ({ ...c, learn: shuffled(c.learn, r) })), shuffled(PROJECTS, r), shuffled(RES, r)))]; };
// The hand-written expected shape: unordered blocks of one kind collapse to a set.
const EXPECT = ['R1', 'R2', 'R6', 'R7', 'R10', 'R3', 'R15', { unordered: ['R4', 'R5'] }, 'R8', { unordered: ['R11', 'R12'] }, 'R9', { unordered: ['R13'] }];
// R13 is only ever a free alternative: attached to nothing, so it is last and unordered
// R15 (B, no position) is a competency row at slot 1 after R3 (band START before no-position).
const shape = (rows) => {
  const out = [];
  for (const row of rows) {
    const tail = out.at(-1);
    if (row.group && row.kind !== 'topic' && tail?.group === row.group && tail?.kind === row.kind) tail.ids.push(row.res);
    else out.push({ group: row.group && row.kind !== 'topic' ? row.group : null, kind: row.kind, ids: [row.res] });
  }
  return out.map((x) => (x.group ? { unordered: sorted(x.ids) } : x.ids[0]));
};

test('TAB-RES-ORDER the first-encounter order holds on 26 shuffles: topic-only after its competency, project-only at its unlock slot, unordered blocks as sets', () => {
  for (const w of worlds()) assert.deepEqual(shape(T.resourceRows(w)), EXPECT);
});

test('TAB-RES-GROUPS tied resources stay one unordered group; topic-only and project-only never sit between its members; each resource appears once', () => {
  for (const w of worlds()) {
    const rows = T.resourceRows(w); const at = new Map(rows.map((x, i) => [x.res, i]));
    assert.equal(rows.length, new Set(rows.map((x) => x.res)).size, 'no resource twice');
    assert.equal(rows.length, RES.length, 'every resource is in the table');
    const g = (k) => sorted(rows.filter((x) => x.group === k).map((x) => x.res));
    const tie = rows.find((x) => x.res === 'R4').group;
    assert.ok(tie, 'R4 is in a group'); assert.equal(rows.find((x) => x.res === 'R5').group, tie);
    assert.deepEqual(g(tie), ['R4', 'R5', 'R8'], 'the unordered slot holds its two tied rows and the topic-only resource of that slot');
    const mem = [at.get('R4'), at.get('R5')];
    assert.ok(Math.max(...mem) - Math.min(...mem) === 1, 'the tied rows are adjacent');
    assert.ok(at.get('R8') > Math.max(...mem), 'topic-only R8 follows the COMPLETE unordered slot');
    const pg = rows.find((x) => x.res === 'R11').group;
    assert.ok(pg && pg !== tie); assert.deepEqual(g(pg), ['R11', 'R12'], 'projects sharing an unordered unlock slot form one group');
    assert.equal(rows.find((x) => x.res === 'R10').group, null, 'P1 is alone in its slot: ordered');
    assert.ok(at.get('R10') > at.get('R7') && at.get('R10') < at.get('R3'), 'project-only R10 sits at P1\'s unlock slot (after A)');
    assert.equal(rows.filter((x) => x.res === 'R10').length, 1, 'a resource two projects source appears once');
    assert.equal(rows.find((x) => x.res === 'R3').group, null);
    // filters keep membership: hiding a member leaves the others in the same group, and adds no order
    const hidden = rows.filter((x) => x.res !== 'R4');
    assert.deepEqual(sorted(hidden.filter((x) => x.group === tie).map((x) => x.res)), ['R5', 'R8']);
  }
});

test('TAB-RES-FITS fitsBands reads the real position of the first AND every used-again placement; never the tier', () => {
  const w = world(); const row = (id) => T.resourceRows(w).find((x) => x.res === id);
  assert.deepEqual(sorted(T.fitsBands(row('R1'))), ['START']);
  assert.deepEqual(sorted(T.fitsBands(row('R2'))), ['DEEPEN', 'PRACTISE'], 'one resource matches several bands');
  assert.equal(row('R6').first.position, null, 'no first-placement label');
  assert.deepEqual(sorted(T.fitsBands(row('R6'))), ['PRACTISE'], 'a null-first resource with a later PRACTISE placement matches Practise');
  assert.deepEqual([...T.fitsBands(row('R15'))], [], 'no positioned placement anywhere: matches no band');
  assert.deepEqual([...T.fitsBands(row('R7'))], [], 'topic-only: no band');
  // legacy tier is irrelevant: the fixture gives every entry tier core and R15 still has no band
  assert.deepEqual(sorted(T.fitsBands(row('R4'))), ['PRACTISE', 'START']);
});

test('TAB-RES-AGAIN a later placement never moves a first-encounter position or the order of anything else', () => {
  const base = T.resourceRows(world()).map((x) => x.res);
  const more = COMPS.map((c) => (c.id === 'G' ? { ...c, learn: [...c.learn, lrn('R2', 'REFERENCE', 9), lrn('R1', 'DEEPEN', 8, { section: 'b' })] } : c));
  const rows = T.resourceRows(world(more));
  assert.deepEqual(rows.map((x) => x.res), base);
  assert.equal(rows.find((x) => x.res === 'R2').usedAgain.length, 2);
  const fewer = COMPS.map((c) => (c.id === 'B' ? { ...c, learn: c.learn.filter((l) => l.res !== 'R2') } : c));
  const rows2 = T.resourceRows(world(fewer));
  assert.equal(rows2.findIndex((x) => x.res === 'R2'), base.indexOf('R2'));
  assert.deepEqual(rows2.map((x) => x.res), base);
});

test('TAB-RES-PLACEMENTS Resource detail lists first encounter first, then every other placement in resSeq order, and keeps distinct sections', () => {
  const w = world();
  assert.deepEqual(T.resourcePlacements(w, 'R2').placements.map((p) => [p.comp, p.first]), [['A', true], ['B', false]]);
  assert.deepEqual(T.resourcePlacements(w, 'R7'), { kind: 'topic', after: 'A', placements: [] });
  assert.deepEqual(T.resourcePlacements(w, 'R10'), { kind: 'project', after: 'P1', placements: [] });
  const two = COMPS.map((c) => (c.id === 'G' ? { ...c, learn: [...c.learn, lrn('R1', 'DEEPEN', 8, { section: 'b' }), lrn('R1', 'REFERENCE', 9, { section: 'a' })] } : c));
  const p = T.resourcePlacements(world(two), 'R1').placements;
  assert.deepEqual(p.map((x) => [x.comp, x.section]), [['A', 'a'], ['G', 'b'], ['G', 'a']], 'the same resource in several sections keeps each placement');
  assert.equal(T.placementUse(w, 'A', 'R2', null), 'use R2');
});

test('TAB-RES-ALT idx.altFor keeps every free-alternative relationship the old usedBy held, with its competency, in the Map order', () => {
  const w = world(); assert.deepEqual(w.altFor.get('R13'), [{ comp: 'A', res: 'R2' }]);
  assert.equal(w.usedBy, undefined, 'the file-order usedBy is gone');
  const old = [];
  for (const c of cur.competencies) for (const l of c.learn) if (l.free && idx.resById.has(l.free)) old.push(`${l.free}|${c.id}|${l.res}`);
  const now = [...idx.altFor].flatMap(([free, list]) => list.map((a) => `${free}|${a.comp}|${a.res}`));
  assert.ok(old.length > 0, 'the real data has alternatives'); assert.deepEqual(sorted(now), sorted(old), 'no relationship lost, none invented');
  for (const [, list] of idx.altFor) for (let i = 1; i < list.length; i++) assert.ok(idx.seq.indexOf(list[i].comp) >= idx.seq.indexOf(list[i - 1].comp), 'competencies in sequence order');
});

test('TAB-RES-MAP real data: map ids are a subsequence of the table, none twice, the unmapped stay in the table, and the summary count comes from data', () => {
  const rows = T.resourceRows(idx); const table = rows.map((x) => x.res);
  assert.equal(table.length, idx.resources.length); assert.equal(new Set(table).size, table.length);
  const groups = Object.fromEntries(T.mapRows(rows).filter((x) => x.group).map((x) => [x.res, x.group]));
  const lay = buildResourceLayout(idx, { ids: T.mapRows(rows).map((x) => x.res), groups });
  const onMap = lay.nodes.filter((n) => n.type === 'resource').map((n) => n.data.res);
  assert.equal(new Set(onMap).size, onMap.length, 'no resource twice on the map');
  let at = -1; for (const id of onMap) { const k = table.indexOf(id, at + 1); assert.ok(k > at, `${id} is out of table order`); at = k; }
  const dupe = buildResourceLayout(idx, { ids: [...onMap.slice(0, 3), ...onMap.slice(0, 3)] }); assert.equal(dupe.nodes.filter((n) => n.type === 'resource').length, 3);
  const none = idx.resources.filter((r) => !(idx.resTopics.get(r.id) || []).length).map((r) => r.id);
  assert.equal(T.unmappedCount(rows), none.length); assert.ok(none.length > 0);
  for (const id of none) { assert.ok(table.includes(id)); assert.ok(!onMap.includes(id)); }
  assert.equal(onMap.length + none.length, table.length);
  // an unordered group is never chained by a spine edge, and its members carry the flag
  const grouped = lay.nodes.filter((n) => n.type === 'resource' && n.data.group);
  const edges = lay.edges.filter((e) => e.id.startsWith('rs-'));
  for (const e of edges) { const a = groups[e.source.slice(4)]; const b = groups[e.target.slice(4)]; assert.ok(!(a && a === b), `spine edge inside a group: ${e.source} -> ${e.target}`); }
  assert.ok(grouped.length === Object.keys(groups).length);
});

test('TAB-RES-REAL real data: the table is the engine order (rows are resSeq merged, not re-sorted); topic-only resources now have a phase and belong to their competency', () => {
  const rows = T.resourceRows(idx);
  assert.deepEqual(rows.filter((x) => x.kind === 'competency').map((x) => x.res), idx.resSeq.list.map((x) => x.res));
  assert.deepEqual(rows.filter((x) => x.kind === 'topic').map((x) => x.res), idx.resSeq.topicOnly.map((x) => x.res));
  assert.ok(rows.filter((x) => x.kind === 'topic').every((x) => x.phase >= 1 && x.comps.length === 1));
  const slots = rows.map((x) => x.slot); for (let i = 1; i < slots.length; i++) assert.ok(slots[i] >= slots[i - 1], 'slots never go backwards');
  // a topic-only row never precedes a competency row of its own slot
  for (const t of rows.filter((x) => x.kind === 'topic')) assert.ok(rows.findLastIndex((x) => x.kind === 'competency' && x.slot <= t.slot) < rows.indexOf(t));
  assert.ok(rows.filter((x) => x.group).length > 0 && rows.every((x) => x.group === null || typeof x.group === 'string'));
});

// ---------------------------------------------------------------- unit ticks (R1)
const tick = (p, unit, on = true) => { const d = structuredClone(p); L.tickUnit(idx, d, unit, on); return d; };
const statusOf = (p, id) => p.comps[id]?.status || 'not-started';
const ABOVE = ['exercise-done', 'demonstrated', 'validated'];

test('TAB-RES-UNITS one tick shows in the table, map and detail counts, completes no sibling section, and writes no topic', () => {
  const r = idx.resources.find((x) => x.sections?.length >= 2 && T.resourceRows(idx).some((row) => row.res === x.id));
  const [u1, u2] = unitsOfResource(r);
  const p = tick(emptyProgress(), u1);
  const u = T.resourceUnits(idx, p, r);
  assert.deepEqual([u.done, u.total], [1, r.sections.length]); assert.equal(u.units.find((x) => x.unit === u1).done, true); assert.equal(u.units.find((x) => x.unit === u2).done, false);
  assert.deepEqual(p.topics, {}, 'a unit tick never writes a topic status');
  for (const f of ['ResourcesView.jsx', 'canvas/nodes.jsx']) assert.match(src(f), /resourceUnits\(/, `${f} reads the one unit reader`);
  assert.match(src('ResourceDetail.jsx'), /resourceProgress\(progress, r\)/); assert.match(src('ResourceDetail.jsx'), /tickUnit\(/); assert.match(src('ResourcesView.jsx'), /tickUnit\(/);
  assert.doesNotMatch(src('canvas/nodes.jsx').split('const ResourceNode')[1].split('const PROJECT_NAMES')[0], /tickUnit|onChange|checkbox/i, 'the map is read-only');
  assert.doesNotMatch(src('ResourceDetail.jsx'), /!sectioned && !hasSections/);
});

test('TAB-RES-STATUS a unit tick may reach resources-done and never exercise-done, criteria, demonstrated or validated; other incomplete units keep the competency in progress', () => {
  const counted = (c) => learnUnitsOf(c).map((x) => x.unit);
  // a competency with other incomplete units: one tick leaves it in progress, the last one reaches resources-done
  const multi = idx.competencies.find((c) => counted(c).length >= 2 && !c.prereqs.length);
  const us = counted(multi); let p = emptyProgress();
  p = tick(p, us[0]); assert.equal(statusOf(p, multi.id), 'in-progress', 'other units are incomplete');
  for (const x of us.slice(1)) p = tick(p, x);
  assert.equal(statusOf(p, multi.id), 'resources-done');
  assert.ok(!ABOVE.includes(statusOf(p, multi.id)));
  assert.equal(p.comps[multi.id].exercise, false); assert.deepEqual(p.comps[multi.id].criteria, {}); assert.deepEqual(p.topics, {});
  // a SHARED unit: every competency that counts it ends in the status its own other units dictate
  const owners = new Map(); for (const c of idx.competencies) for (const x of counted(c)) (owners.get(x) || owners.set(x, []).get(x)).push(c);
  const [sharedUnit, sharers] = [...owners].find(([, cs]) => cs.length >= 2 && cs.some((c) => counted(c).length >= 2) && cs.some((c) => counted(c).length === 1)) || [...owners].find(([, cs]) => cs.length >= 2);
  const q = tick(emptyProgress(), sharedUnit);
  for (const c of sharers) assert.equal(statusOf(q, c.id), counted(c).length > 1 ? 'in-progress' : 'resources-done', `${c.id}: status after the shared unit ${sharedUnit}`);
  for (const c of idx.competencies) assert.ok(!ABOVE.includes(statusOf(q, c.id)));
  assert.deepEqual(q.topics, {});
  // ticking a unit off again never leaves a stale higher status
  const back = tick(q, sharedUnit, false); for (const c of sharers) assert.ok(['not-started', 'in-progress'].includes(statusOf(back, c.id)));
});

// ---------------------------------------------------------------- topic detail
test('TAB-TOPIC elsewhere is in the Map order and the cap never cuts inside an unordered slot; resources follow resSeq; supporting units never set the status', () => {
  const w = world();
  const g = [...w.topicById.values()].find((t) => t.comp === 'G');
  const all = T.elsewhereTopics(w, g.id).shown.map((x) => x.comp); assert.deepEqual(all.slice(0, 2), ['A', 'B']); assert.deepEqual(sorted(all.slice(2)), ['U1', 'U2']);
  const capped = T.elsewhereTopics(w, g.id, 3); // A, B, then the unordered slot {U1, U2} whole
  assert.deepEqual(capped.shown.map((x) => x.comp).slice(0, 2), ['A', 'B']); assert.deepEqual(sorted(capped.shown.map((x) => x.comp).slice(2)), ['U1', 'U2']); assert.equal(capped.more, 0);
  const cut = T.elsewhereTopics(w, g.id, 2); assert.deepEqual(cut.shown.map((x) => x.comp), ['A', 'B']); assert.equal(cut.more, 2, 'the rest is counted, not hidden');
  // real data: same-title topics by sequence index; topic resources by resource index
  const dup = [...idx.topicById.values()].find((t) => T.elsewhereTopics(idx, t.id).shown.length >= 2);
  const e = T.elsewhereTopics(idx, dup.id).shown.map((x) => idx.seq.indexOf(x.comp)); for (let i = 1; i < e.length; i++) assert.ok(e[i] >= e[i - 1]);
  const rowAt = new Map(T.resourceRows(idx).map((x, i) => [x.res, i]));
  const rich = [...idx.topicById.values()].find((t) => new Set((t.resolvedRes || []).map((x) => x.id)).size >= 3);
  const ri = T.topicResources(idx, rich).map((x) => rowAt.get(x.id)); for (let i = 1; i < ri.length; i++) assert.ok(ri[i] >= ri[i - 1], 'topic resources in the resource sequence order');
  assert.deepEqual(sorted(T.topicResources(idx, rich).map((x) => x.id)), sorted((rich.resolvedRes || []).filter((x) => idx.resById.has(x.id)).map((x) => x.id)), 'nothing dropped');
});

// ---------------------------------------------------------------- fixes after the browser check
const subseq = (all, part) => { let at = -1; for (const x of part) { const k = all.indexOf(x, at + 1); if (k < 0) return false; at = k; } return true; };

test('TAB-RES-FILTER real data: for a matrix of filter combinations the result is a subsequence of the table (same rows, same groups); filtering never reorders', () => {
  const rows = T.resourceRows(idx); const all = rows.map((x) => x.res);
  const done = emptyProgress(); const ticked = idx.resources.find((r) => rows.some((x) => x.res === r.id) && r.sections?.length);
  const prog = structuredClone(done); for (const u of unitsOfResource(ticked)) L.tickUnit(idx, prog, u, true);
  const ctx = { focus: ['SF-04', 'EV-02', 'LD-01'], phase: 2, progress: prog };
  const platforms = ['', ...new Set(rows.map((x) => (x.r.provider || '').split(' ')[0]))].slice(0, 1).concat(['', 'DeepLearning.AI']);
  let n = 0; let sawGroup = false; let sawEmpty = false; let sawAll = false;
  for (const scope of ['all', 'phase', 'focus']) for (const cost of ['', 'free', 'paid', 'extras']) for (const fits of ['', ...T.BANDS]) for (const format of ['', 'course', 'doc'])
    for (const platform of platforms.slice(1)) for (const done2 of ['', 'no', 'yes']) for (const q of ['', 'ai', 'zzz-none']) {
      const out = T.filterResourceRows(rows, { scope, cost, fits, format, platform, done: done2, q }, ctx);
      assert.ok(subseq(all, out.map((x) => x.res)), JSON.stringify({ scope, cost, fits, format, platform, done2, q }));
      assert.ok(out.every((x) => rows.includes(x)), 'the very same rows (so each keeps its group)');
      n += 1; sawGroup ||= out.some((x) => x.group); sawEmpty ||= out.length === 0; sawAll ||= out.length === rows.length;
    }
  assert.ok(n > 1000 && sawGroup && sawEmpty && sawAll);
  // unordered group membership is preserved as a set: a filter keeps exactly the members that pass, never moves one out of its group
  for (const g of new Set(rows.filter((x) => x.group).map((x) => x.group))) {
    const members = rows.filter((x) => x.group === g);
    const kept = T.filterResourceRows(rows, { scope: 'all', fits: 'START' }, ctx).filter((x) => x.group === g);
    assert.deepEqual(sorted(kept.map((x) => x.res)), sorted(members.filter((x) => T.fitsBands(x).has('START')).map((x) => x.res)));
  }
  assert.equal(T.filterResourceRows(rows, { scope: 'all' }, ctx).length, rows.length, 'no filter hides nothing');
  // fixture: hiding a member of the tied group leaves the rest in the same group
  const w = world(); const fr = T.resourceRows(w); const fo = { focus: [], phase: 1, progress: emptyProgress() };
  const hiddenOne = T.filterResourceRows(fr, { scope: 'all', q: 'Resource R5' }, fo); assert.deepEqual(hiddenOne.map((x) => x.res), ['R5']); assert.equal(hiddenOne[0].group, fr.find((x) => x.res === 'R5').group);
  assert.deepEqual(T.filterResourceRows(fr, { scope: 'phase' }, { ...fo, phase: 2 }).map((x) => x.res).filter((x) => ['R4', 'R5', 'R8'].includes(x)).length, 3, 'topic-only R8 belongs to its competency\'s phase');
  assert.match(src('ResourcesView.jsx'), /filterResourceRows\(/); assert.doesNotMatch(src('ResourcesView.jsx'), /rows\.filter\(/);
});

test('TAB-RES-TEXT a placement is described with the section TITLE, never its raw key; a note that only repeats the title is shown once', () => {
  let withSection = 0;
  for (const row of T.resourceRows(idx)) for (const p of [...(row.first ? [row.first] : []), ...row.usedAgain]) {
    if (!p.section) continue; withSection += 1;
    const title = row.r.sections.find((s) => s.key === p.section)?.title; assert.ok(title, `${row.res}: section ${p.section} exists`);
    const d = T.describePlacement(idx, row.res, p); const line = T.placementLine(idx, row.res, p);
    const use = T.placementUse(idx, p.comp, row.res, p.section)?.trim().toLowerCase();
    if (!(use && use.length && title.toLowerCase().includes(use) === false && use.includes(title.toLowerCase()))) assert.equal(d.section, title); else assert.equal(d.section, null, 'the note already carries the title');
    if (!title.toLowerCase().includes(p.section.toLowerCase())) assert.ok(!line.includes(p.section) && !(d.note || '').includes(p.section), `${line}: shows the raw key ${p.section}`);
    if (d.note) assert.ok(!title.toLowerCase().includes(d.note.trim().toLowerCase()), 'the note is not (part of) the title again');
    const said = [d.section, d.note].filter(Boolean); assert.ok(said.every((x, i) => said.every((y, j) => i === j || !x.toLowerCase().includes(y.toLowerCase()))), `said twice: ${JSON.stringify(said)}`);
  }
  assert.ok(withSection > 50, 'the real data has many sectioned placements');
  const w = world(); const same = COMPS.map((c) => (c.id === 'A' ? { ...c, learn: c.learn.map((l) => (l.res === 'R1' ? { ...l, use: 'covers the basics' } : l)) } : c));
  assert.equal(T.describePlacement(world(same), 'R1', { comp: 'A', section: 'a', position: 'START' }).note, 'covers the basics', 'a different note stays');
  assert.equal(T.describePlacement(w, 'R1', { comp: 'A', section: 'a', position: 'START' }).note, 'use R1');
  const dup = COMPS.map((c) => (c.id === 'A' ? { ...c, learn: c.learn.map((l) => (l.res === 'R1' ? { ...l, use: ' PART A ' } : l)) } : c));
  assert.equal(T.describePlacement(world(dup), 'R1', { comp: 'A', section: 'a', position: 'START' }).note, null, 'identical to the title: not repeated');
  assert.equal(T.describePlacement(w, 'R1', { comp: 'A', section: 'zzz', position: null }).section, null, 'an unknown key is never shown');
  assert.doesNotMatch(src('ResourceDetail.jsx'), /\|\| u\.section/);
});

test('TAB-RES-MAP-ROWS real buildResourceLayout: each hub\'s competency rows run in the Map order, top to bottom', () => {
  const rows = T.resourceRows(idx); const ids = T.mapRows(rows).map((x) => x.res);
  const lay = buildResourceLayout(idx, { ids });
  const at = new Map(idx.seq.list.map((i, k) => [i.id, k]));
  const byHub = new Map(); for (const n of lay.nodes) if (n.id.startsWith('rg-')) { const res = n.id.slice(3, n.id.length - n.data.comp.length - 1); /* rg-<resource>-<competency> */ (byHub.get(res) || byHub.set(res, []).get(res)).push(n); }
  let multi = 0;
  for (const [res, nodes] of byHub) {
    const order = [...nodes].sort((a, b) => a.position.y - b.position.y).map((n) => n.data.comp);
    for (let i = 1; i < order.length; i++) assert.ok(at.get(order[i]) > at.get(order[i - 1]), `${res}: ${order[i]} is drawn below ${order[i - 1]} but is earlier in the Map order`);
    if (nodes.length > 1) multi += 1;
    assert.equal(new Set(nodes.map((n) => n.position.y)).size, nodes.length, 'rows do not share a y');
  }
  assert.ok(multi > 20, 'many hubs fan out into several competencies');
});

test('TAB-RES-SECTIONS sections are listed in first-encounter order (by their first placement), unplaced ones last in authored order; the unit list follows', () => {
  // fixture: authored a, b, c; G places b first? no: A (slot 0) places b, G (slot 3) places a; c is placed nowhere
  const R1 = res('R1', { sections: [{ key: 'a', title: 'Part A' }, { key: 'b', title: 'Part B' }, { key: 'c', title: 'Part C' }] });
  const comps = COMPS.map((c) => (c.id === 'A' ? { ...c, learn: c.learn.map((l) => (l.res === 'R1' ? { ...l, section: 'b' } : l)) } : c.id === 'G' ? { ...c, learn: [...c.learn, lrn('R1', 'DEEPEN', 5, { section: 'a' })] } : c));
  for (const w of [world(comps, PROJECTS, [R1, ...RES.slice(1)]), world(shuffled(comps, rng(5)), PROJECTS, [R1, ...RES.slice(1)])]) {
    assert.deepEqual(T.orderedSections(w, w.resById.get('R1')).map((s) => s.key), ['b', 'a', 'c']);
    assert.deepEqual(T.resourceUnits(w, emptyProgress(), w.resById.get('R1')).units.map((u) => u.unit), ['R1#b', 'R1#a', 'R1#c']);
    assert.deepEqual(T.resourceUnits(w, emptyProgress(), w.resById.get('R1')).total, 3, 'the count is unchanged by the order');
  }
  // real data: sections with placements are in nondecreasing order of their earliest slot; the unplaced come last in authored order
  let reordered = 0;
  for (const r of idx.resources.filter((x) => x.sections?.length > 1)) {
    const slotOf = new Map(); for (const p of T.resourcePlacements(idx, r.id).placements) if (p.section) slotOf.set(p.section, Math.min(slotOf.get(p.section) ?? Infinity, idx.seq.indexOf(p.comp)));
    const out = T.orderedSections(idx, r); assert.deepEqual(sorted(out.map((s) => s.key)), sorted(r.sections.map((s) => s.key)), 'no section lost');
    const placed = out.filter((s) => slotOf.has(s.key)); const rest = out.filter((s) => !slotOf.has(s.key));
    assert.deepEqual(out.slice(0, placed.length), placed, 'placed sections first');
    for (let i = 1; i < placed.length; i++) assert.ok(slotOf.get(placed[i].key) >= slotOf.get(placed[i - 1].key), `${r.id}: ${placed[i].key} is met before ${placed[i - 1].key}`);
    assert.deepEqual(rest.map((s) => s.key), r.sections.filter((s) => !slotOf.has(s.key)).map((s) => s.key), 'unplaced sections keep the authored order');
    if (out.some((s, i) => s.key !== r.sections[i].key)) reordered += 1;
  }
  assert.ok(reordered > 0, 'the real data has resources whose authored section order differs from first encounter');
  assert.match(src('ResourceDetail.jsx'), /orderedSections\(idx, r\)/); assert.doesNotMatch(src('ResourceDetail.jsx'), /r\.sections\.map/);
});
