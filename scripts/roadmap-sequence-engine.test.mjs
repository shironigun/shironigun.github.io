// Batch 3: the sequence engine (src/roadmap/sequence.js). Real-data pins, determinism, filtering, simulated learners, mutation tests for
// every conflict rule, first-encounter resource order and the resource/project inventory. Run: npm test. In memory only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const M = await import('../src/roadmap/model.js');
const S = await import('../src/roadmap/sequence.js');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const practice = rd('src/content/roadmap/practice.json');
const cur = learnerCurriculum(mergeLadder(rd('src/content/roadmap/curriculum.json'), rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/overrides.json'), practice).curriculum, practice);
const evidence = rd('src/content/roadmap/evidence.json');
const prereq = rd('src/content/roadmap/prerequisites.json');
const fixture = rd('scripts/fixtures/sequence-order.json');
const layers = evidence.layers;
const clone = (x) => structuredClone(x);
const real = S.competencyOrder(cur, layers);
const ctx = { prereq, layers };
const codes = (list, sev) => list.filter((x) => !sev || x.severity === sev).map((x) => x.code);

// seeded PRNG so the shuffles are repeatable
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffled = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// The order as comparable data: ordered slots as ids, unordered slots as sorted sets.
const shape = (seq) => seq.slots.map((s) => (s.ordered ? s.ids[0] : { unordered: [...s.ids].sort() }));

const mk = (id, phase, rank, prereqs = [], extra = {}) => ({ id, phase, rank, layer: 2, prereqs, recommended: [], learn: [], tree: [], ...extra });
const world = (comps, projects = [], resources = []) => ({ competencies: comps, projects, resources });

// ------------------------------------------------------------ real data
test('S-REAL the committed data gives the pinned sequence: 86 ordered slots, then the three leadership competencies as one unordered group', () => {
  assert.deepEqual(shape(real), fixture.slots);
  assert.equal(real.slots.length, 87);
  assert.deepEqual(real.slots.filter((s) => !s.ordered).map((s) => [...s.ids].sort()), [S.UNRANKED_ACCOUNTED]);
  assert.deepEqual(real.unplaced, []);
});

test('S-REAL the ranked part equals (phase, rank): prerequisites already agree with the reviewed order, and layer does not reorder it', () => {
  const byRank = cur.competencies.filter((c) => Number.isInteger(c.rank)).sort((a, b) => a.phase - b.phase || a.rank - b.rank).map((c) => c.id);
  assert.deepEqual(real.list.slice(0, 86).map((i) => i.id), byRank);
  const pos = (id) => real.indexOf(id);
  // SF-01's HARD prerequisite is AI-01 (AI-10 > SF-01 was downgraded to recommended on 14 Dec 2026)
  assert.ok(pos('AI-01') < pos('SF-01'));
  // the 8 phase-2 items that a layer-first sort would move keep their reviewed rank order
  const eight = ['PM-06', 'PM-07', 'PM-18', 'AI-02', 'AI-04', 'AI-07', 'AI-10', 'SF-01'];
  assert.deepEqual(eight.slice().sort((a, b) => pos(a) - pos(b)), eight);
  assert.ok(pos('PM-06') < pos('SF-01'), 'layer 1 does not jump ahead of layer 2 inside a phase');
});

test('S-REAL every item carries its stage and parallel marker; rankReason is null everywhere (none is written in the data)', () => {
  for (const i of real.list) assert.equal(i.rankReason, null, i.id);
  const sf = real.byId.get('SF-04'); assert.deepEqual(sf.stage, { phase: 1, layer: 1, parallelGroup: null });
  assert.equal(real.byId.get('PM-01').stage.parallelGroup, 'product-technical');
  assert.equal(real.byId.get('EV-01').stage.parallelGroup, 'evaluation-governance');
  assert.equal(real.byId.get('LD-01').layer, null);
  assert.equal(real.byId.get('LD-01').group, 'g86');
});

test('S-REAL the committed data has no conflicts and no warnings (the three leadership competencies are accounted for)', () => {
  assert.deepEqual(S.conflictCheck(cur, ctx), []);
});

// ------------------------------------------------------------ prerequisites
test('S-PREREQ no HARD prerequisite is ever after its dependent: real data, and 200 random DAGs', () => {
  for (const c of cur.competencies) for (const p of c.prereqs) if (real.indexOf(p) !== undefined) assert.ok(real.indexOf(p) < real.indexOf(c.id), `${p} before ${c.id}`);
  const r = rng(7);
  for (let t = 0; t < 200; t++) {
    const n = 12; const comps = [];
    for (let i = 0; i < n; i++) {
      const prereqs = []; for (let j = 0; j < i; j++) if (r() < 0.2) prereqs.push(`C${j}`);
      comps.push(mk(`C${i}`, 1 + Math.floor(r() * 3), r() < 0.8 ? 1 + Math.floor(r() * 30) : undefined, prereqs));
    }
    const seq = S.competencyOrder(world(shuffled(comps, r)));
    assert.deepEqual(seq.unplaced, []);
    for (const c of comps) for (const p of c.prereqs) assert.ok(seq.indexOf(p) < seq.indexOf(c.id), `${p} before ${c.id} in trial ${t}`);
  }
});

test('S-PREREQ recommended links have no effect on the order or on readiness', () => {
  const c2 = clone(cur); for (const c of c2.competencies) c.recommended = [];
  assert.deepEqual(shape(S.competencyOrder(c2, layers)), shape(real));
  const c3 = clone(cur); for (const c of c3.competencies) c.recommended = c3.competencies.map((x) => x.id).slice(-5);
  assert.deepEqual(shape(S.competencyOrder(c3, layers)), shape(real));
});

test('S-PREREQ prereqsInOrder is the one source of "Needs X first": direct HARD prerequisites, in sequence order', () => {
  for (const c of cur.competencies) {
    const got = S.prereqsInOrder(real, c.id);
    assert.deepEqual([...got].sort(), [...c.prereqs].sort(), c.id);
    got.forEach((p, i) => { if (i) assert.ok(real.indexOf(got[i - 1]) < real.indexOf(p)); });
  }
  assert.deepEqual(S.prereqsInOrder(real, 'NOPE'), []);
});

// ------------------------------------------------------------ determinism and no fallback
test('S-DET the same input gives the same result, and shuffling competencies and prerequisite arrays changes nothing (unordered groups compared as sets)', () => {
  const r = rng(42); const base = shape(real);
  for (let t = 0; t < 25; t++) {
    const c2 = clone(cur); c2.competencies = shuffled(c2.competencies, r); for (const c of c2.competencies) { c.prereqs = shuffled(c.prereqs, r); c.learn = c.learn.slice(); }
    const seq = S.competencyOrder(c2, shuffled(layers, r));
    assert.deepEqual(shape(seq), base);
    assert.deepEqual(seq.list.map((i) => i.hardPrereqs), seq.list.map((i) => S.prereqsInOrder(seq, i.id)));
    for (const i of seq.list) assert.deepEqual(i.hardPrereqs, real.byId.get(i.id).hardPrereqs);
  }
  assert.deepEqual(shape(S.competencyOrder(cur, layers)), base);
});

test('S-DET ranked competencies are a strict sequence (each in its own ordered slot); only genuine ties form an unordered slot', () => {
  for (const s of real.slots.slice(0, 86)) { assert.equal(s.ids.length, 1); assert.equal(s.ordered, true); }
  const seq = S.competencyOrder(world([mk('A', 1, 1), mk('B', 1, 1), mk('C', 1, 2)]));
  assert.deepEqual(shape(seq), [{ unordered: ['A', 'B'] }, 'C']); // a duplicate rank is a tie here, and a build failure in conflictCheck
});

test('S-TIE no A-Z, id or file-order fallback: unranked items stay one unordered group whatever their ids and input order', () => {
  const a = S.competencyOrder(world([mk('Z9', 1, undefined), mk('A1', 1, undefined), mk('M5', 1, 3)]));
  const b = S.competencyOrder(world([mk('M5', 1, 3), mk('A1', 1, undefined), mk('Z9', 1, undefined)]));
  assert.deepEqual(shape(a), ['M5', { unordered: ['A1', 'Z9'] }]);
  assert.deepEqual(shape(b), shape(a));
  const renamed = S.competencyOrder(world([mk('B', 1, undefined), mk('A', 1, undefined), mk('C', 1, 3)]));
  assert.deepEqual(renamed.slots.map((s) => [s.ordered, s.ids.length]), [[true, 1], [false, 2]]);
  assert.deepEqual(a.list.filter((i) => i.group).map((i) => i.group), ['g1', 'g1']);
  assert.ok(a.list.filter((i) => !i.group).every((i) => i.rank !== null));
});

test('S-TIE an unranked item still waits for its HARD prerequisite, and a ranked item in a later phase still comes after an unranked one in an earlier phase', () => {
  const seq = S.competencyOrder(world([mk('U', 1, undefined, ['R2']), mk('R2', 1, 2), mk('L', 2, 1)]));
  assert.deepEqual(shape(seq), ['R2', 'U', 'L']);
});

test('S-TIE rank decides inside a parallel stage: layers 2 and 4 keep their rank reading order', () => {
  const par = real.list.filter((i) => i.phase === 3 && i.stage.parallelGroup === 'product-technical').map((i) => i.rank);
  assert.ok(par.length > 3); assert.deepEqual(par, [...par].sort((x, y) => x - y));
  const ev = real.list.filter((i) => i.phase === 4 && i.stage.parallelGroup === 'evaluation-governance').map((i) => i.rank);
  assert.deepEqual(ev, [...ev].sort((x, y) => x - y));
});

// ------------------------------------------------------------ filtering
test('S-FILTER filtering never reorders: every filter is the full sequence restricted to the same ids', () => {
  const preds = [(i) => i.id.startsWith('AI-'), (i) => i.phase === 2, (i) => i.layer === 4, (i) => i.rank !== null && i.rank % 2 === 0, () => true, () => false];
  for (const p of preds) {
    const got = S.filterSequence(real, p).map((i) => i.id);
    assert.deepEqual(got, real.list.filter(p).map((i) => i.id));
  }
  assert.deepEqual(S.filterSequence(real, () => false), []);
});

test('S-FILTER a pillar view pulls its foundations in at their real position, never to the end', () => {
  const view = S.filterSequence(real, (i) => i.id.startsWith('EV-'), { pullIn: (i) => i.id.startsWith('SF-') });
  const ids = view.map((i) => i.id);
  assert.ok(ids.some((x) => x.startsWith('SF-')) && ids.some((x) => x.startsWith('EV-')));
  assert.deepEqual(ids, real.list.map((i) => i.id).filter((x) => ids.includes(x)), 'relative order is the sequence order');
  const lastSf = Math.max(...ids.map((x, i) => (x.startsWith('SF-') ? i : -1)));
  assert.ok(lastSf < ids.length - 1, 'foundations are not all at the end');
  for (const i of view) for (const p of i.hardPrereqs) if (p.startsWith('SF-')) assert.ok(ids.includes(p), `${i.id} needs ${p}`);
});

// ------------------------------------------------------------ simulated learners
const ready = (id, done) => real.byId.get(id).hardPrereqs.every((p) => done.has(p));
test('S-LEARNER a learner with nothing done is offered the first competency in the sequence', () => {
  const r = S.nextReady(real, () => false);
  assert.deepEqual(r, { ids: [real.list[0].id], ordered: true });
  assert.equal(real.list[0].id, 'SF-04');
});

test('S-LEARNER a partial learner (the first N done) is offered the next one, for every N; finished learners get null', () => {
  for (let n = 0; n < 86; n++) {
    const done = new Set(real.list.slice(0, n).map((i) => i.id));
    assert.deepEqual(S.nextReady(real, (id) => done.has(id)), { ids: [real.list[n].id], ordered: true }, `after ${n}`);
  }
  const done = new Set(real.list.slice(0, 86).map((i) => i.id));
  const last = S.nextReady(real, (id) => done.has(id));
  assert.equal(last.ordered, false); assert.deepEqual([...last.ids].sort(), S.UNRANKED_ACCOUNTED);
  assert.equal(S.nextReady(real, () => true), null);
});

test('S-LEARNER in-progress or ticked-out-of-order work downstream never makes something unready be offered', () => {
  const r = rng(99);
  for (let t = 0; t < 300; t++) {
    const done = new Set(real.list.filter(() => r() < 0.35).map((i) => i.id)); // random, often with gaps and downstream ticks
    const got = S.nextReady(real, (id) => done.has(id));
    if (!got) { assert.ok(real.list.every((i) => done.has(i.id) || !ready(i.id, done))); continue; }
    for (const id of got.ids) { assert.ok(!done.has(id)); assert.ok(ready(id, done), `${id} is ready`); }
    const first = real.slots.find((s) => s.ids.some((id) => !done.has(id) && ready(id, done)));
    assert.deepEqual([...got.ids].sort(), first.ids.filter((id) => !done.has(id) && ready(id, done)).sort());
  }
  // a downstream item ticked while its prerequisite is not done: the prerequisite is still offered first
  const done = new Set(['AI-03']); // AI-03 needs earlier work
  const got = S.nextReady(real, (id) => done.has(id));
  assert.equal(got.ids[0], 'SF-04');
});

test('S-LEARNER the answer does not depend on filters or layout: nextReady takes only isDone and reads nothing else', () => {
  const done = new Set(real.list.slice(0, 20).map((i) => i.id));
  const a = S.nextReady(real, (id) => done.has(id)); S.filterSequence(real, (i) => i.id.startsWith('PM-'));
  assert.deepEqual(S.nextReady(real, (id) => done.has(id)), a);
  assert.equal(S.nextReady.length, 2);
});

// ------------------------------------------------------------ conflicts (mutation tests)
const rule = (c, id, f) => { const x = clone(cur); f(x.competencies.find((k) => k.id === id)); return S.conflictCheck(x, ctx).filter((e) => e.code === c); };

test('S-CONFLICT C-CYCLE: a loop of HARD links is an error, naming the loop', () => {
  const loop = rule('C-CYCLE', 'SF-04', (c) => { c.prereqs.push('PM-01'); }); // PM-01 does not need SF-04 today; add both directions
  const x = clone(cur); x.competencies.find((k) => k.id === 'SF-04').prereqs.push('SF-08'); x.competencies.find((k) => k.id === 'SF-08').prereqs.push('SF-04');
  const e = S.conflictCheck(x, ctx).filter((k) => k.code === 'C-CYCLE');
  assert.equal(e.length, 1); assert.equal(e[0].severity, 'error'); assert.match(e[0].subject, /SF-04/); assert.match(e[0].subject, /SF-08/);
  assert.equal(S.conflictCheck(world([mk('A', 1, 1, ['A'])]), ctx).filter((k) => k.code === 'C-CYCLE').length, 1, 'a self-link is a loop');
  assert.equal(loop.length, 0);
  const seq = S.competencyOrder(x, layers); assert.ok(seq.unplaced.includes('SF-04') && seq.unplaced.includes('SF-08'), 'the engine leaves a loop unplaced instead of guessing');
});

test('S-CONFLICT C-PHASE: a HARD prerequisite in a later phase is an error', () => {
  const e = rule('C-PHASE', 'SF-04', (c) => { c.prereqs.push('PM-04'); }); // PM-04 is phase 6, SF-04 phase 1
  assert.equal(e.length, 1); assert.equal(e[0].severity, 'error'); assert.equal(e[0].subject, 'PM-04>SF-04');
});

test('S-CONFLICT C-RANK: a HARD prerequisite against rank inside a phase is an error', () => {
  const e = rule('C-RANK', 'SF-04', (c) => { c.prereqs.push('SF-05'); }); // SF-05 rank 3 after SF-04 rank 1, same phase
  assert.equal(e.length, 1); assert.equal(e[0].severity, 'error');
});

test('S-CONFLICT C-RANK-DUP: a duplicate rank in a phase is an error', () => {
  const e = rule('C-RANK-DUP', 'SF-05', (c) => { c.rank = 1; });
  assert.equal(e.length, 1); assert.equal(e[0].severity, 'error'); assert.match(e[0].problem, /SF-04/);
});

test('S-CONFLICT C-LAYER: a cross-layer HARD link is an error unless it has valid exception evidence', () => {
  const lacking = (f) => { const p = clone(prereq); f(p.records.find((r) => r.id === 'AI-06>SF-03')); return S.conflictCheck(cur, { prereq: p, layers }).filter((e) => e.code === 'C-LAYER'); };
  assert.deepEqual(lacking(() => {}), [], 'the six accepted exceptions pass today');
  for (const f of [(r) => { delete r.exception; }, (r) => { r.exception.rationale = ''; }, (r) => { r.exception.acceptedBy = '  '; }, (r) => { r.exception = {}; }]) {
    const e = lacking(f); assert.equal(e.length, 1); assert.equal(e[0].subject, 'AI-06>SF-03'); assert.equal(e[0].severity, 'error');
  }
  const x = clone(cur); x.competencies.find((k) => k.id === 'PM-01').prereqs.push('AI-01'); // layer 2 to layer 2: fine
  assert.deepEqual(S.conflictCheck(x, ctx).filter((e) => e.code === 'C-LAYER'), []);
  const y = clone(cur); y.competencies.find((k) => k.id === 'SF-04').prereqs.push('AI-01'); // a new layer-2 to layer-1 link with no exception record
  assert.equal(S.conflictCheck(y, ctx).filter((e) => e.code === 'C-LAYER').length, 1);
});

test('S-CONFLICT C-PROJECT: a project that needs a competency from a later phase is an error', () => {
  const x = clone(cur); x.projects.find((p) => p.id === 'P1').prereqs.push('PM-04');
  const e = S.conflictCheck(x, ctx).filter((k) => k.code === 'C-PROJECT'); assert.equal(e.length, 1); assert.equal(e[0].subject, 'P1');
});

test('S-CONFLICT a missing rank or layer is a warning, not an error; the three leadership competencies are accounted for', () => {
  const noRank = rule('C-NO-RANK', 'SF-04', (c) => { delete c.rank; });
  const noLayer = rule('C-NO-LAYER', 'SF-04', (c) => { delete c.layer; });
  assert.equal(noRank.length, 1); assert.equal(noRank[0].severity, 'warning'); assert.equal(noLayer[0].severity, 'warning');
  const x = clone(cur); const ld = x.competencies.filter((c) => c.leadership);
  assert.deepEqual(ld.map((c) => c.id).sort(), S.UNRANKED_ACCOUNTED);
  for (const c of ld) { assert.equal(c.rank, undefined); assert.equal(c.layer, undefined); }
  assert.deepEqual(S.conflictCheck(x, ctx), [], 'no warning for LD-01 to LD-03');
  x.competencies.push(mk('NEW-1', 6, undefined, [], { layer: undefined })); // an unaccounted unranked competency warns
  const w = S.conflictCheck(x, ctx).filter((e) => e.subject === 'NEW-1'); assert.deepEqual(w.map((e) => e.code).sort(), ['C-NO-LAYER', 'C-NO-RANK']);
});

test('S-CONFLICT conflictCheck never repairs data and never invents a rank reason', () => {
  const x = clone(cur); x.competencies.find((k) => k.id === 'SF-04').prereqs.push('PM-04'); x.competencies.find((k) => k.id === 'SF-05').rank = 1;
  const before = clone(x); S.conflictCheck(x, ctx);
  assert.deepEqual(x, before);
  assert.ok(x.competencies.every((c) => !('rankReason' in c)));
  assert.ok(S.competencyOrder(x, layers).list.every((i) => i.rankReason === null));
  const y = clone(cur); y.competencies.find((k) => k.id === 'SF-04').rankReason = 'a written reason';
  assert.equal(S.competencyOrder(y, layers).byId.get('SF-04').rankReason, 'a written reason', 'a written reason is passed through, never made up');
});

test('S-CONFLICT the existing vLayer gate in model.js is untouched and still catches the same HARD-against-rank mutation', () => {
  const x = clone(cur); const p = clone(prereq);
  x.competencies.find((k) => k.id === 'SF-04').prereqs.push('SF-05');
  p.records.push({ id: 'SF-05>SF-04', from: 'SF-05', to: 'SF-04', population: 'spec', kind: 'hard', target: 'hard', type: 'knowledge', whatBreaks: 'x', confidence: 'high' });
  assert.match(M.vLayer({ cur: x, prereq: p, evidence }).out.map(M.fmtProblem).join('\n'), /SF-05>SF-04.*HARD link against the reviewed order/);
});

// ------------------------------------------------------------ projects
test('S-PROJECT each project sits at its unlock point: at or after every prerequisite, and projects needing other projects come after them', () => {
  const po = S.projectOrder(cur, real);
  for (const p of cur.projects) {
    for (const q of p.prereqs) assert.ok(po.unlockOf.get(p.id) >= (cur.projects.some((x) => x.id === q) ? po.unlockOf.get(q) : real.indexOf(q)), `${p.id} after ${q}`);
  }
  const ids = po.slots.map((s) => s.ids).flat();
  assert.deepEqual(ids.filter((x) => /^P\d$/.test(x)), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.ok(po.slots.every((s) => s.ordered), 'no two projects tie on the real data');
});

test('S-PROJECT projects at the same unlock point and phase are one unordered slot, not ordered by id', () => {
  const seq = S.competencyOrder(world([mk('A', 1, 1)]));
  const po = S.projectOrder({ projects: [{ id: 'Q2', phase: 1, prereqs: ['A'] }, { id: 'Q1', phase: 1, prereqs: ['A'] }, { id: 'Q3', phase: 1, prereqs: ['Q1'] }] }, seq);
  assert.deepEqual(po.slots.map((s) => [s.ordered, [...s.ids].sort()]), [[false, ['Q1', 'Q2']], [true, ['Q3']]]);
});

// ------------------------------------------------------------ resources
const R = (id, url) => ({ id, url: url || `https://example.org/${id}` });
const L = (res, order, section, position = 'PRACTISE') => ({ res, order, position, ...(section ? { section } : {}) });
test('S-RES first-encounter: one identity per resource, at its earliest placement, with later placements (and their sections) as usedAgain', () => {
  const c = world([
    mk('B', 1, 2, [], { learn: [L('r2', 1), L('r1', 2, 'faq')] }),
    mk('A', 1, 1, [], { learn: [L('r1', 1, 'intro', 'START'), L('r1', 2, 'faq', 'PRACTISE'), L('r3', 3, undefined, 'DEEPEN')] }),
  ], [], [R('r1'), R('r2'), R('r3')]);
  const seq = S.competencyOrder(c); const ro = S.resourceOrder(c, seq);
  assert.deepEqual(ro.list.map((x) => x.res), ['r1', 'r3', 'r2']); // A first (slot 0): its entries by order; then B
  const r1 = ro.list[0];
  assert.deepEqual(r1.first, { comp: 'A', slot: 0, order: 1, position: 'START', section: 'intro', unit: 'r1#intro' });
  assert.deepEqual(r1.usedAgain.map((u) => [u.comp, u.unit]), [['A', 'r1#faq'], ['B', 'r1#faq']]);
  assert.equal(ro.list.filter((x) => x.res === 'r1').length, 1);
  assert.ok(ro.list.every((x) => x.tie === false));
});

test('S-RES position band beats order: START, PRACTISE, DEEPEN, REFERENCE even when order says otherwise', () => {
  const c = world([
    mk('A', 1, 1, [], { learn: [L('ref', 1, undefined, 'REFERENCE'), L('deep', 2, undefined, 'DEEPEN'), L('prac', 3), L('start', 4, undefined, 'START'), L('both', 5, 'b', 'START'), L('both', 0, 'a', 'REFERENCE')] }),
  ], [], [R('ref'), R('deep'), R('prac'), R('start'), R('both')]);
  const ro = S.resourceOrder(c, S.competencyOrder(c));
  assert.deepEqual(ro.list.map((x) => x.res), ['start', 'both', 'prac', 'deep', 'ref']);
  const both = ro.list.find((x) => x.res === 'both');
  assert.equal(both.first.section, 'b', 'first placement is the START one, not the lower order');
  assert.deepEqual(both.usedAgain.map((u) => u.section), ['a']);
});

test('S-PROJECT the real project sequence is pinned', () => {
  assert.deepEqual(S.projectOrder(cur, real).slots.map((s) => s.ids).flat(), ['P1', 'M1', 'P2', 'P3', 'P4', 'M3', 'P5']);
});

test('S-RES file order and A-Z never decide: shuffling competencies, learn entries and the catalogue gives the same list', () => {
  const c = world([
    mk('B', 1, 2, [], { learn: [L('zz', 1), L('aa', 2)] }),
    mk('A', 1, 1, [], { learn: [L('mm', 1), L('aa', 2)] }),
  ], [], [R('aa'), R('mm'), R('zz')]);
  const base = S.resourceOrder(c, S.competencyOrder(c)).list.map((x) => x.res);
  assert.deepEqual(base, ['mm', 'aa', 'zz']);
  const r = rng(5);
  for (let t = 0; t < 10; t++) { const d = clone(c); d.competencies = shuffled(d.competencies, r); d.resources = shuffled(d.resources, r); assert.deepEqual(S.resourceOrder(d, S.competencyOrder(d)).list.map((x) => x.res), base); }
});

test('S-RES topic-only resources follow their first competency; project-only sit at the project unlock point; the rest are an unordered unattached set', () => {
  const c = world([
    mk('A', 1, 1, [], { learn: [L('p1', 1)], tree: [{ t: 'x', res: [{ id: 't1' }], kids: [{ t: 'y', res: [{ id: 't2' }, { id: 'p1' }] }] }] }),
    mk('B', 1, 2, ['A'], { tree: [{ t: 'z', res: [{ id: 't2' }, { id: 't3' }] }] }),
  ], [{ id: 'PX', phase: 1, prereqs: ['B'], sources: ['https://example.org/j1', 'https://example.org/p1', 'https://nowhere'] }], [R('p1'), R('t1'), R('t2'), R('t3'), R('j1'), R('u2'), R('u1')]);
  const seq = S.competencyOrder(c); const ro = S.resourceOrder(c, seq);
  assert.deepEqual(ro.list.map((x) => x.res), ['p1']);
  assert.deepEqual(ro.topicOnly.map((x) => [x.res, x.after]), [['t1', 'A'], ['t2', 'A'], ['t3', 'B']]);
  assert.deepEqual(ro.projectOnly.map((x) => [x.res, x.after, x.unlock]), [['j1', 'PX', 1]]);
  assert.equal(ro.unattached.ordered, false); assert.deepEqual([...ro.unattached.ids].sort(), ['u1', 'u2']);
});

test('S-RES a resource first met in an unordered slot is flagged tie (its place among that slot\'s resources is unspecified)', () => {
  const c = world([mk('A', 1, undefined, [], { learn: [L('r1', 1)] }), mk('B', 1, undefined, [], { learn: [L('r2', 1)] }), mk('C', 1, 5, [], { learn: [L('r3', 1)] })], [], [R('r1'), R('r2'), R('r3')]);
  const ro = S.resourceOrder(c, S.competencyOrder(c));
  assert.equal(ro.list[0].res, 'r3'); assert.deepEqual(ro.list.map((x) => x.tie), [false, true, true]);
});

test('S-RES real data: each active resource appears once, no earlier use is hidden behind a later one, and every resource is classified exactly once', () => {
  const ro = S.resourceOrder(cur, real);
  const ids = ro.list.map((x) => x.res); assert.equal(new Set(ids).size, ids.length);
  for (const x of ro.list) for (const u of x.usedAgain) assert.ok(u.comp !== undefined && real.indexOf(u.comp) >= x.first.slot, `${x.res} usedAgain ${u.comp}`);
  for (let i = 1; i < ro.list.length; i++) assert.ok(ro.list[i - 1].first.slot <= ro.list[i].first.slot);
  const total = ro.list.length + ro.topicOnly.length + ro.projectOnly.length + ro.unattached.ids.length;
  assert.equal(total, cur.resources.length);
  const ever = new Set([...ids, ...ro.topicOnly.map((x) => x.res), ...ro.projectOnly.map((x) => x.res), ...ro.unattached.ids]); assert.equal(ever.size, total);
  // a resource with several placements keeps one row: the earliest competency in the sequence
  const multi = ro.list.filter((x) => x.usedAgain.length); assert.ok(multi.length >= 70);
  for (const x of multi) assert.ok(x.usedAgain.every((u) => u.section === null || /^[a-z0-9-]+$/.test(u.section)));
});

test('S-RES inventory reconciliation: the engine agrees with the use model in model.js (unitsOf, useIds) on the real data', () => {
  const retired = new Set(evidence.meta.retiredResourceIds);
  const u = M.unitsOf(cur, retired); const sets = M.resourceSets(u);
  const ro = S.resourceOrder(cur, real);
  assert.deepEqual([...ro.list.map((x) => x.res)].sort(), [...sets.active].sort());
  assert.deepEqual([...ro.topicOnly.map((x) => x.res)].sort(), [...sets.supplementary].sort());
  assert.equal(ro.list.length, 449); assert.equal(ro.topicOnly.length, 102); assert.equal(ro.projectOnly.length, 0); assert.equal(ro.unattached.ids.length, 0);
  assert.equal(M.useIds(cur).project.size, 1, 'one project source matches the catalogue, and it is already placed in a Learn entry');
  assert.equal(sets.retired.size, 0, 'retired resources are already gone from the catalogue');
});

test('S-RES inventory reconciliation: the 107-resource spec file against the data (108 ids listed, 102 topic-only today)', () => {
  const txt = fs.readFileSync(path.join(ROOT, 'docs/roadmap-plan/spec/topic-project-resources.txt'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
  const recs = []; let buf = '';
  for (const l of txt) { buf += (buf ? ' ' : '') + l; if (/\|\s*(KEEP|REMOVE|REPLACE)\s*\|/.test(buf)) { recs.push(buf); buf = ''; } }
  const listed = recs.flatMap((r) => { const [a, v] = r.split('|'); return a.split(',').map((s) => [s.trim(), v.trim()]).filter(([i]) => i); });
  assert.equal(listed.length, 108); assert.equal(new Set(listed.map((x) => x[0])).size, 108);
  const retired = new Set(evidence.meta.retiredResourceIds); const ro = S.resourceOrder(cur, real);
  const topic = new Set(ro.topicOnly.map((x) => x.res)); const placed = new Set(ro.list.map((x) => x.res));
  const tally = {}; for (const [id, v] of listed) { const k = `${retired.has(id) ? 'retired' : placed.has(id) ? 'placed' : topic.has(id) ? 'topic-only' : 'other'} (spec ${v})`; tally[k] = (tally[k] || 0) + 1; }
  assert.deepEqual(tally, { 'placed (spec KEEP)': 3, 'topic-only (spec KEEP)': 72, 'retired (spec REMOVE)': 12, 'topic-only (spec REMOVE)': 21 });
  const inSpec = new Set(listed.map((x) => x[0])); assert.equal([...topic].filter((i) => !inSpec.has(i)).length, 9);
});
